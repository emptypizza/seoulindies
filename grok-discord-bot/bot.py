from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import sys
import time
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import discord
from discord import app_commands
from dotenv import load_dotenv
from openai import APIError, AsyncOpenAI

from oauth_xai import get_access_token
from storage import write_private_json

logger = logging.getLogger("grok_bot")

BASE_DIR = Path(__file__).resolve().parent
ENV_PATH = BASE_DIR / ".env"
SETTINGS_PATH = BASE_DIR / "settings.json"
XAI_BASE_URL = "https://api.grok.com/v1"
OAUTH_BASE_URL = "https://api.x.ai/v1"

# https://docs.grok.com/developers/model-capabilities/text/reasoning
MODEL_EFFORTS = {
    "grok-4.7": ("low", "medium", "high", "xhigh"),
    "grok-4.6": ("low", "medium", "high", "xhigh"),
    "grok-4.5": ("low", "medium", "high"),
    "grok-4.3": ("none", "low", "medium"),
    "grok-4.20-multi-agent": ("low", "medium", "high", "xhigh"),
}
MODELS = tuple(MODEL_EFFORTS)
LEGACY_EFFORT_MAP = {"minimal": "low", "max": "xhigh"}
LEGACY_MODEL_MAP = {"grok-4": "grok-4.3", "grok-4-0709": "grok-4.3"}
DEFAULTS = {"model": "grok-4.7", "effort": "xhigh"}
HELP_ITEMS = (
    ("/model", "모델 목록 조회 · 뒤에 id를 붙이면 변경(관리자)"),
    ("/effort", "추론 단계 조회 · 뒤에 단계를 붙이면 변경(관리자)"),
    ("/status", "현재 모델, effort 및 채널 대화 맥락 확인"),
    ("/clear", "현재 채널·DM의 단기 대화 맥락 초기화"),
    ("/help", "명령 목록 보기"),
)

MAX_HISTORY_MESSAGES = 12
MAX_SCOPES = 256
HISTORY_TTL_SECONDS = 30 * 60
DISCORD_MAX_CHARS = 2000

load_dotenv(ENV_PATH)


@dataclass
class ChannelState:
    messages: deque[dict[str, str]]
    updated_at: float = field(default_factory=time.monotonic)
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)


class ConversationStore:
    """Keep bounded, in-memory conversations separate by Discord channel / DM."""

    def __init__(self, max_messages: int = MAX_HISTORY_MESSAGES, ttl: float = HISTORY_TTL_SECONDS) -> None:
        self._max_messages = max_messages
        self._ttl = ttl
        self._entries: dict[int, ChannelState] = {}

    def prune(self) -> None:
        now = time.monotonic()
        for scope, state in list(self._entries.items()):
            if not state.lock.locked() and now - state.updated_at >= self._ttl:
                del self._entries[scope]

    def scope(self, scope_id: int) -> ChannelState:
        self.prune()
        if scope_id not in self._entries:
            if len(self._entries) >= MAX_SCOPES:
                idle = [key for key, value in self._entries.items() if not value.lock.locked()]
                if not idle:
                    raise RuntimeError("All conversation slots are busy")
                del self._entries[min(idle, key=lambda key: self._entries[key].updated_at)]
            self._entries[scope_id] = ChannelState(deque(maxlen=self._max_messages))
        return self._entries[scope_id]

    def is_current(self, scope_id: int, state: ChannelState) -> bool:
        return self._entries.get(scope_id) is state

    def get(self, scope_id: int) -> list[dict[str, str]]:
        self.prune()
        state = self._entries.get(scope_id)
        return list(state.messages) if state else []

    def append_turn(self, scope_id: int, user_text: str, assistant_text: str) -> None:
        state = self.scope(scope_id)
        state.messages.append({"role": "user", "content": user_text})
        state.messages.append({"role": "assistant", "content": assistant_text})
        state.updated_at = time.monotonic()

    def clear(self, scope_id: int) -> int:
        self.prune()
        state = self._entries.pop(scope_id, None)
        return len(state.messages) // 2 if state else 0

    def turn_count(self, scope_id: int) -> int:
        return len(self.get(scope_id)) // 2


conversations = ConversationStore()


def _admin_ids() -> set[int]:
    raw = os.getenv("BOT_ADMIN_IDS", "")
    result: set[int] = set()
    for token in raw.replace(",", " ").split():
        if token.isascii() and token.isdecimal() and len(token) <= 20:
            result.add(int(token))
    return result


def can_manage_settings(user: discord.abc.User | None, guild: discord.Guild | None) -> bool:
    if user is None:
        return False
    if user.id in _admin_ids():
        return True
    if guild is None or not isinstance(user, discord.Member) or user.guild.id != guild.id:
        return False
    # A manager of an unrelated server must not control the shared model.
    home_guild = (os.getenv("DISCORD_GUILD_ID") or "").strip()
    if home_guild and str(guild.id) != home_guild:
        return False
    if not home_guild and (len(bot.guilds) != 1 or bot.guilds[0].id != guild.id):
        return False
    perms = user.guild_permissions
    return bool(perms.administrator or perms.manage_guild)


def _chunks(text: str, size: int = DISCORD_MAX_CHARS) -> list[str]:
    """Preserve line breaks and indentation, balancing long Markdown code fences."""

    # Count emoji conservatively for clients that measure strings in UTF-16.
    def units(value: str) -> int:
        return len(value.encode("utf-16-le")) // 2

    if not text.strip():
        return ["(응답 내용이 비어 있습니다.)"]
    if size < 32:
        raise ValueError("size must be at least 32")
    if units(text) <= size:
        return [text]

    parts = []
    fence = ""
    current = ""

    def flush() -> None:
        nonlocal current
        suffix = ("```" if current.endswith("\n") else "\n```") if fence else ""
        if current.strip():
            parts.append(current + suffix)
        current = fence + "\n" if fence else ""

    for line in text.splitlines(keepends=True):
        marker = re.fullmatch(r" {0,3}```([a-zA-Z0-9_.+#-]{0,20})\s*", line)
        after = fence
        if marker and not fence and units(line) + 4 <= size:
            after = "```" + marker.group(1)
        elif marker and fence and not marker.group(1) and units(line) + len(fence) + 1 <= size:
            after = ""
        room = size - (4 if after else 0)
        if units(current) + units(line) > room:
            if current and current != fence + "\n":
                flush()
            # A single very long line can span messages. Never split a surrogate pair.
            while units(current) + units(line) > room:
                cut = room - units(current)
                part = line[:cut].encode("utf-16-le")[: cut * 2].decode("utf-16-le", "ignore")
                current += part
                line = line[len(part) :]
                flush()
        current += line
        fence = after
    if current.strip():
        parts.append(current)
    return parts


def _compatible_effort(model: str, requested: str) -> str:
    normalized = LEGACY_EFFORT_MAP.get(requested, requested)
    if normalized in MODEL_EFFORTS[model]:
        return normalized
    return "low" if model == "grok-4.3" else "high"


def load_settings() -> dict[str, str]:
    settings = dict(DEFAULTS)
    try:
        stored = json.loads(SETTINGS_PATH.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return settings
    except (OSError, ValueError):
        logger.warning("설정 파일을 읽을 수 없어 기본값을 사용합니다.")
        return settings
    if not isinstance(stored, dict):
        return settings
    model = str(stored.get("model", "")).strip()
    model = LEGACY_MODEL_MAP.get(model, model)
    if model in MODELS:
        settings["model"] = model
    settings["effort"] = _compatible_effort(
        settings["model"], str(stored.get("effort", settings["effort"]))
    )
    return settings


def save_settings(settings: dict[str, str]) -> None:
    write_private_json(SETTINGS_PATH, settings)


def system_prompt(settings: dict[str, str]) -> str:
    return (
        "You are Grok, assisting members of 서울에이전틱코딩스터디 (Seoul Agentic Coding Study). "
        f"The active API model id is {settings['model']} and the reasoning effort is {settings['effort']}. "
        f"If asked your model, version, or effort, state {settings['model']} with reasoning effort {settings['effort']}."
    )


def _catalog(items: tuple[str, ...], current: str) -> str:
    shown = list(items)
    if current not in shown:
        shown.insert(0, current)
    return "\n".join(f"▸ {item}" if item == current else f"▹ {item}" for item in shown)


def _command_view(title: str, body: str, color: int, note: str = "", *, ok: bool = True) -> dict[str, Any]:
    plain = f"{title}\n{body}"
    if note:
        plain += f"\n{note}"
    embed = discord.Embed(title=title, description=body, color=color)
    if note:
        embed.set_footer(text=note)
    return {"plain": plain, "embed": embed, "ok": ok}


def apply_command(
    text: str,
    *,
    scope_id: int = 0,
    can_edit: bool = False,
) -> dict[str, Any] | None:
    parts = text.split(maxsplit=1)
    if not parts or not parts[0].startswith("/"):
        return None
    name = parts[0][1:].lower()
    arg = parts[1].strip() if len(parts) > 1 else ""
    if name not in {"model", "effort", "help", "status", "clear"}:
        return None

    settings = load_settings()

    if name == "help":
        body = "\n".join(f"▸ {command}  {detail}" for command, detail in HELP_ITEMS)
        return _command_view("명령", body, 0x57F287)

    if name == "status":
        turns = conversations.turn_count(scope_id)
        body = (
            f"▸ model    {settings['model']}\n▸ effort   {settings['effort']}\n▸ context  {turns}턴 유지 중"
        )
        return _command_view("현재 설정", body, 0xFEE75C)

    if name == "clear":
        cleared = conversations.clear(scope_id)
        body = f"이전 대화 {cleared}턴을 비웠습니다." if cleared else "비울 이전 대화 맥락이 없습니다."
        return _command_view("대화 초기화", body, 0x36E7F0)

    choosing_model = name == "model"
    title = "모델" if choosing_model else "effort"
    options = MODELS if choosing_model else MODEL_EFFORTS[settings["model"]]
    note = ""

    def reject(reason: str) -> dict[str, Any]:
        return _command_view(title, _catalog(options, settings[name]), 0xED4245, reason, ok=False)

    if arg:
        if not can_edit:
            return reject("관리자만 봇의 공용 설정을 바꿀 수 있습니다.")
        aliases = LEGACY_MODEL_MAP if choosing_model else LEGACY_EFFORT_MAP
        value = aliases.get(arg, arg)
        if value not in options:
            return reject("현재 지원하는 목록에서 골라 주세요.")
        before = settings.copy()
        settings[name] = value
        note = f"{title} 설정을 변경했습니다. 현재 값은 {value}입니다."
        if choosing_model:
            settings["effort"] = _compatible_effort(value, before["effort"])
            if settings["effort"] != before["effort"]:
                note = f"모델은 {value}, 지원되는 추론 단계는 {settings['effort']}로 변경했습니다."
        try:
            save_settings(settings)
        except OSError:
            settings = before
            logger.warning("봇 설정을 저장하지 못했습니다.")
            return reject("설정 파일에 쓸 수 없습니다. 기존 값을 유지합니다.")
    if not choosing_model and settings["model"] == "grok-4.20-multi-agent":
        note = (note + " 이 모델에서 effort는 참여하는 에이전트 수를 조정합니다.").strip()
    return _command_view(title, _catalog(options, settings[name]), 0x5865F2, note)


def run_cli(argv: list[str]) -> int:
    command = argv[0].lstrip("/").lower()
    argument = " ".join(argv[1:]).strip()
    if command not in {"model", "effort", "help", "status", "clear"}:
        print("commands: model, effort, status, clear, help")
        return 2
    reply = apply_command(f"/{command} {argument}".strip(), can_edit=True)
    if reply is not None:
        print(reply["plain"])
        return 0 if reply["ok"] else 2
    return 2


# DMs and direct mentions are available without the privileged Message Content intent.
intents = discord.Intents(guilds=True, messages=True)
bot = discord.Client(intents=intents, allowed_mentions=discord.AllowedMentions.none())
tree = app_commands.CommandTree(bot)
_commands_synced = False


@tree.command(name="model", description="현재 모델을 보거나 바꿉니다")
@app_commands.describe(model_id="바꿀 모델 ID. 생략하면 현재 값")
@app_commands.choices(model_id=[app_commands.Choice(name=model, value=model) for model in MODELS])
async def slash_model(interaction: discord.Interaction, model_id: str | None = None) -> None:
    text = "/model" if not model_id else f"/model {model_id}"
    editable = can_manage_settings(interaction.user, interaction.guild)
    view = apply_command(text, scope_id=interaction.channel_id or 0, can_edit=editable)
    await interaction.response.send_message(embed=view["embed"])


@tree.command(name="effort", description="reasoning effort를 보거나 바꿉니다")
@app_commands.describe(level="현재 모델이 지원하는 단계. 생략하면 현재 값")
async def slash_effort(interaction: discord.Interaction, level: str | None = None) -> None:
    text = "/effort" if not level else f"/effort {level}"
    editable = can_manage_settings(interaction.user, interaction.guild)
    view = apply_command(text, scope_id=interaction.channel_id or 0, can_edit=editable)
    await interaction.response.send_message(embed=view["embed"])


@slash_effort.autocomplete("level")
async def suggest_effort(interaction: discord.Interaction, current: str) -> list[app_commands.Choice[str]]:
    options = MODEL_EFFORTS[load_settings()["model"]]
    return [app_commands.Choice(name=value, value=value) for value in options if current.lower() in value]


@tree.command(name="status", description="현재 모델과 effort, 대화 맥락 상태")
async def slash_status(interaction: discord.Interaction) -> None:
    view = apply_command("/status", scope_id=interaction.channel_id or 0)
    await interaction.response.send_message(embed=view["embed"])


@tree.command(name="clear", description="현재 채널·DM의 단기 대화 맥락을 비웁니다")
async def slash_clear(interaction: discord.Interaction) -> None:
    view = apply_command("/clear", scope_id=interaction.channel_id or 0)
    await interaction.response.send_message(embed=view["embed"])


@tree.command(name="help", description="명령 목록")
async def slash_help(interaction: discord.Interaction) -> None:
    view = apply_command("/help", scope_id=interaction.channel_id or 0)
    await interaction.response.send_message(embed=view["embed"])


@bot.event
async def on_ready() -> None:
    global _commands_synced
    logger.info("%s 온라인 (guilds=%d)", bot.user, len(bot.guilds))
    if _commands_synced:
        return

    guild_id = (os.getenv("DISCORD_GUILD_ID") or "").strip()
    if guild_id.isdigit():
        guild_obj = discord.Object(id=int(guild_id))
        tree.copy_global_to(guild=guild_obj)
        await tree.sync(guild=guild_obj)
        logger.info("슬래시 명령을 지정 길드(%s)에 동기화했습니다.", guild_id)
    else:
        await tree.sync()
        logger.info("전역 슬래시 명령을 동기화했습니다.")
    _commands_synced = True


async def request_answer(
    client: AsyncOpenAI,
    settings: dict[str, str],
    history: list[dict[str, str]],
    content: str,
) -> str:
    """Keep the short conversation locally and request only the assistant's text."""
    response = await client.responses.create(
        model=settings["model"],
        input=[
            {"role": "system", "content": system_prompt(settings)},
            *history,
            {"role": "user", "content": content},
        ],
        reasoning={"effort": settings["effort"]},
        store=False,
    )
    return response.output_text.strip()


def _api_error_message(error: APIError) -> str:
    status = getattr(error, "status_code", None)
    # Avoid logging request text, raw HTTP exceptions or authentication details.
    logger.warning("Grok request failed (%s, HTTP %s)", type(error).__name__, status)
    if status in {401, 403}:
        return "Grok 인증 또는 모델 권한을 확인해 주세요. 관리자에게 문의해 주세요."
    if status == 429:
        return "Grok 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요."
    if status in {400, 404}:
        return "Grok이 요청을 처리할 수 없습니다. /status에서 모델과 추론 단계를 확인해 주세요."
    return "Grok 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요."


@bot.event
async def on_message(message: discord.Message) -> None:
    if message.author.bot:
        return
    content = message.content
    if message.guild is not None:
        if bot.user is None or bot.user not in message.mentions:
            return
        content = content.replace(f"<@{bot.user.id}>", "").replace(f"<@!{bot.user.id}>", "")
    content = content.strip()
    if not content:
        await message.reply("무엇을 도와드릴까요? `/help`에서 명령을 확인하세요.")
        return

    scope_id = message.channel.id
    command = apply_command(
        content, scope_id=scope_id, can_edit=can_manage_settings(message.author, message.guild)
    )
    if command is not None:
        await message.reply(embed=command["embed"])
        return

    try:
        state = conversations.scope(scope_id)
    except RuntimeError:
        await message.reply("요청이 많습니다. 잠시 후 다시 시도해 주세요.")
        return

    # Serialize only this channel. /clear discards the old state even during a request.
    async with state.lock:
        if not conversations.is_current(scope_id, state):
            return
        async with message.channel.typing():
            settings = load_settings()
            try:
                oauth_token = await asyncio.to_thread(get_access_token)
            except OSError:
                logger.warning("OAuth 토큰을 저장하지 못했습니다.")
                await message.reply("관리자에게 OAuth 토큰 파일의 권한 확인을 요청해 주세요.")
                return
            if not conversations.is_current(scope_id, state):
                return
            key = (oauth_token or os.getenv("XAI_API_KEY") or os.getenv("GROK_API_KEY") or "").strip()
            if not key:
                await message.reply(
                    "Grok 인증 정보가 없습니다. 관리자에게 API 키 또는 OAuth 설정을 문의해 주세요."
                )
                return
            try:
                async with AsyncOpenAI(
                    api_key=key,
                    base_url=OAUTH_BASE_URL if oauth_token else XAI_BASE_URL,
                    timeout=120.0,
                    max_retries=0,
                ) as client:
                    reply = await request_answer(client, settings, list(state.messages), content)
            except APIError as error:
                if conversations.is_current(scope_id, state):
                    await message.reply(_api_error_message(error))
                return

        if not conversations.is_current(scope_id, state):
            return
        parts = _chunks(reply)
        await message.reply(parts[0])
        for part in parts[1:]:
            if not conversations.is_current(scope_id, state):
                return
            await message.channel.send(part)
        if reply and conversations.is_current(scope_id, state):
            conversations.append_turn(scope_id, content, reply)


def main() -> int:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )
    if len(sys.argv) > 1:
        return run_cli(sys.argv[1:])
    token = (os.getenv("DISCORD_TOKEN") or "").strip()
    if not token:
        logger.error("DISCORD_TOKEN 환경 변수가 없습니다. grok-discord-bot/.env 파일을 확인하세요.")
        return 1
    bot.run(token, log_handler=None)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
