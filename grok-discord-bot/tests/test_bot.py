import asyncio
import json
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import discord
import httpx2 as httpx
from openai import AsyncOpenAI

import bot


class SettingsTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "settings.json"
        settings = patch.object(bot, "SETTINGS_PATH", self.path)
        settings.start()
        self.addCleanup(settings.stop)

    def test_settings_require_permission_even_with_empty_admin_list(self):
        user = SimpleNamespace(id=1)
        with patch.dict(os.environ, {"BOT_ADMIN_IDS": ""}):
            self.assertFalse(bot.can_manage_settings(user, None))
            self.assertFalse(bot.can_manage_settings(None, None))
        for command in ("/model grok-4.3", "/effort low"):
            self.assertFalse(bot.apply_command(command)["ok"])
        self.assertFalse(self.path.exists())

    def test_owner_and_home_server_permissions(self):
        user = MagicMock(spec=discord.Member)
        user.id = 77
        user.guild.id = 99
        user.guild_permissions.administrator = False
        user.guild_permissions.manage_guild = True
        with patch.dict(os.environ, {"BOT_ADMIN_IDS": "2, 13", "DISCORD_GUILD_ID": "99"}):
            self.assertTrue(bot.can_manage_settings(SimpleNamespace(id=13), None))
            self.assertFalse(bot.can_manage_settings(user, None))
            self.assertTrue(bot.can_manage_settings(user, user.guild))
            user.guild.id = 98
            self.assertFalse(bot.can_manage_settings(user, user.guild))
            user.guild.id = 99
            user.guild_permissions.manage_guild = False
            self.assertFalse(bot.can_manage_settings(user, user.guild))

    def test_managers_cannot_change_another_servers_model(self):
        member = MagicMock(spec=discord.Member)
        member.id = 77
        member.guild.id = 99
        member.guild_permissions.administrator = True
        other = SimpleNamespace(id=101)
        with (
            patch.dict(os.environ, {"BOT_ADMIN_IDS": "", "DISCORD_GUILD_ID": ""}),
            patch.object(bot, "bot", SimpleNamespace(guilds=[member.guild])),
        ):
            self.assertTrue(bot.can_manage_settings(member, member.guild))
            for guilds in [[], [other], [other, member.guild]]:
                bot.bot.guilds = guilds
                self.assertFalse(bot.can_manage_settings(member, member.guild))

    def test_all_model_and_effort_combinations(self):
        for model, choices in bot.MODEL_EFFORTS.items():
            self.assertTrue(bot.apply_command(f"/model {model}", can_edit=True)["ok"])
            for level in ("none", "low", "medium", "high", "xhigh", "bogus"):
                before = bot.load_settings()
                result = bot.apply_command(f"/effort {level}", can_edit=True)
                self.assertEqual(result["ok"], level in choices)
                if result["ok"]:
                    self.assertEqual(bot.load_settings(), {"model": model, "effort": level})
                else:
                    self.assertEqual(bot.load_settings(), before)
        self.assertEqual(self.path.stat().st_mode & 0o777, 0o600)

    def test_supported_migrations_and_unknown_inputs(self):
        self.assertEqual(bot.load_settings(), bot.DEFAULTS)
        self.path.write_text('{"model":"grok-4","effort":"max"}', encoding="utf-8")
        self.assertEqual(bot.load_settings(), {"model": "grok-4.3", "effort": "low"})
        bot.apply_command("/model grok-4.7", can_edit=True)
        bot.apply_command("/effort max", can_edit=True)
        self.assertEqual(bot.load_settings(), bot.DEFAULTS)
        self.assertFalse(bot.apply_command("/model made-up", can_edit=True)["ok"])
        self.assertEqual(bot.load_settings(), bot.DEFAULTS)
        self.assertIsNone(bot.apply_command("hello"))
        self.assertIsNone(bot.apply_command("/unrelated"))
        self.path.write_text("invalid", encoding="utf-8")
        with self.assertLogs("grok_bot", "WARNING"):
            self.assertEqual(bot.load_settings(), bot.DEFAULTS)

    def test_command_write_error_is_reported(self):
        with (
            patch.object(bot, "save_settings", side_effect=PermissionError),
            self.assertLogs("grok_bot", "WARNING"),
        ):
            result = bot.apply_command("/model grok-4.5", can_edit=True)
        self.assertFalse(result["ok"])
        self.assertIn("grok-4.7", result["plain"])

    def test_limited_intents_and_mentions(self):
        self.assertFalse(bot.intents.message_content)
        self.assertTrue(bot.intents.dm_messages)
        self.assertTrue(bot.intents.guild_messages)
        self.assertEqual(bot.bot.allowed_mentions.to_dict(), {"parse": []})
        self.assertEqual(
            {c.name for c in bot.tree.get_commands()}, {"status", "help", "clear", "model", "effort"}
        )


class ConversationTests(unittest.TestCase):
    def test_last_six_turns_are_isolated_and_expire(self):
        store = bot.ConversationStore()
        with patch("bot.time.monotonic", return_value=1000):
            for i in range(8):
                store.append_turn(1, str(i), f"answer {i}")
            store.append_turn(2, "another", "channel")
            self.assertEqual(store.turn_count(1), 6)
            self.assertEqual(store.get(1)[0]["content"], "2")
            self.assertEqual(store.clear(1), 6)
            self.assertEqual(store.turn_count(1), 0)
            self.assertEqual(store.turn_count(2), 1)
        with patch("bot.time.monotonic", return_value=2800):
            self.assertEqual(store.turn_count(2), 0)

    def test_memory_bound(self):
        store = bot.ConversationStore()
        with patch.object(bot, "MAX_SCOPES", 2):
            for scope in (1, 2, 3):
                store.append_turn(scope, "hello", "world")
            self.assertEqual(store.get(1), [])
            self.assertEqual(store.turn_count(3), 1)

    def test_long_discord_messages(self):
        self.assertEqual(bot._chunks("한" * 2000), ["한" * 2000])
        self.assertTrue(bot._chunks("  ")[0].strip())
        for text in ("가" * 7001, "으" * 2001 + "\n" * 50, "word " * 3000):
            with self.subTest(size=len(text)):
                self.assertEqual("".join(bot._chunks(text)), text)
        code = "```python\n" + "    print(42)\n" * 900 + "```"
        parts = bot._chunks(code)
        self.assertGreater(len(parts), 1)
        for part in parts:
            self.assertTrue(part.startswith("```python\n"))
            self.assertTrue(part.endswith("```"))
            self.assertLessEqual(len(part), 2000)
        self.assertEqual("".join(parts).count("    print(42)"), 900)
        unusual = "```" + "a" * 12000 + "\n```"
        self.assertTrue(all(len(part) <= 2000 for part in bot._chunks(unusual)))

    def test_emoji_and_long_code_lines_fit_the_message_limit(self):
        plain = "한🚀" * 3200
        parts = bot._chunks(plain)
        self.assertEqual("".join(parts), plain)
        self.assertTrue(all(0 < len(p.encode("utf-16-le")) <= 4000 for p in parts))
        for size in [32, 63, 2000]:
            code = "```c++\n" + plain + "\n```"
            parts = bot._chunks(code, size)
            for part in parts:
                self.assertLessEqual(len(part.encode("utf-16-le")) // 2, size)
                self.assertTrue(part.startswith("```c++\n") and part.endswith("```"))
            self.assertEqual(sum(part.count("🚀") for part in parts), 3200)


class ApiTests(unittest.IsolatedAsyncioTestCase):
    async def test_real_sdk_request_and_response(self):
        def handler(request):
            self.assertEqual(str(request.url), "https://api.grok.com/v1/responses")
            body = json.loads(request.content)
            self.assertIs(body["store"], False)
            self.assertEqual(body["reasoning"], {"effort": "xhigh"})
            self.assertEqual(body["model"], "grok-4.7")
            self.assertEqual([m["role"] for m in body["input"]], ["system", "user", "assistant", "user"])
            self.assertEqual(body["input"][-1]["content"], "다음 실험은?")
            return httpx.Response(
                200,
                json={
                    "id": "resp_test",
                    "object": "response",
                    "created_at": 1,
                    "model": "grok-4.7",
                    "status": "completed",
                    "output": [
                        {
                            "type": "message",
                            "role": "assistant",
                            "status": "completed",
                            "id": "msg_test",
                            "content": [
                                {"type": "output_text", "text": "  점프 입력 재생  ", "annotations": []}
                            ],
                        }
                    ],
                },
            )

        history = [{"role": "user", "content": "점프 버그"}, {"role": "assistant", "content": "입력 확인"}]
        async with AsyncOpenAI(
            api_key="test-only",
            base_url=bot.XAI_BASE_URL,
            http_client=httpx.AsyncClient(transport=httpx.MockTransport(handler)),
        ) as client:
            reply = await bot.request_answer(client, bot.DEFAULTS, history, "다음 실험은?")
        self.assertEqual(reply, "점프 입력 재생")

    async def test_request_rejection_does_not_log_payload(self):
        def handler(request):
            return httpx.Response(429, json={"error": {"message": "private-text", "type": "rate_limit"}})

        async with AsyncOpenAI(
            api_key="test-only",
            base_url=bot.XAI_BASE_URL,
            max_retries=0,
            http_client=httpx.AsyncClient(transport=httpx.MockTransport(handler)),
        ) as client:
            with self.assertRaises(bot.APIError) as error:
                await bot.request_answer(client, bot.DEFAULTS, [], "private-text")
            with self.assertLogs("grok_bot", level="WARNING") as logs:
                message = bot._api_error_message(error.exception)
            self.assertIn("한도", message)
            self.assertNotIn("private-text", "".join(logs.output) + message)


def fake_dm(content, channel=42):
    return SimpleNamespace(
        content=content,
        author=SimpleNamespace(bot=False, id=100),
        guild=None,
        mentions=[],
        channel=SimpleNamespace(id=channel, typing=MagicMock(), send=AsyncMock()),
        reply=AsyncMock(),
    )


class DiscordTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        for mock_patch in [
            patch.dict(os.environ, {"XAI_API_KEY": "test-only", "BOT_ADMIN_IDS": ""}, clear=True),
            patch.object(bot, "conversations", bot.ConversationStore()),
            patch.object(bot, "load_settings", return_value=bot.DEFAULTS.copy()),
            patch.object(bot, "get_access_token", return_value=None),
            patch.object(bot, "AsyncOpenAI"),
        ]:
            mock_patch.start()
            self.addCleanup(mock_patch.stop)

    async def test_dm_and_unmentioned_guild_message(self):
        msg = fake_dm("질문")
        with patch.object(bot, "request_answer", return_value="응답" * 1200) as api:
            await bot.on_message(msg)
            msg.reply.assert_awaited_once()
            msg.channel.send.assert_awaited_once()
            self.assertEqual(bot.conversations.turn_count(42), 1)
            msg.guild = SimpleNamespace(id=55)
            await bot.on_message(msg)
            msg.author.bot = True
            msg.guild = None
            await bot.on_message(msg)
            api.assert_awaited_once()

    async def test_mentions_are_stripped(self):
        msg = fake_dm("<@!981>  목표 <@981>")
        msg.guild = SimpleNamespace(id=42)
        me = SimpleNamespace(id=981)
        msg.mentions = [me]
        with (
            patch.object(bot, "bot", SimpleNamespace(user=me)),
            patch.object(bot, "request_answer", return_value="목표 한 줄") as api,
        ):
            await bot.on_message(msg)
            self.assertEqual(api.await_args.args[-1], "목표")
            msg.reply.assert_awaited_once_with("목표 한 줄")

    async def test_untrusted_dm_and_commands_never_call_api(self):
        with patch.object(bot, "save_settings") as save:
            for cmd in ("/model grok-4.3", "/effort medium", "/clear", "/help", "/status"):
                msg = fake_dm(cmd)
                await bot.on_message(msg)
                msg.reply.assert_awaited_once()
            save.assert_not_called()
            bot.AsyncOpenAI.assert_not_called()

    async def test_slash_commands_check_dm_permissions(self):
        interaction = SimpleNamespace(
            user=SimpleNamespace(id=100), guild=None, channel_id=42, response=AsyncMock()
        )
        with patch.object(bot, "save_settings") as save:
            await bot.slash_model.callback(interaction, "grok-4.5")
            await bot.slash_effort.callback(interaction, "medium")
            save.assert_not_called()
            calls = interaction.response.send_message.await_args_list
            self.assertEqual(len(calls), 2)
            for call in calls:
                self.assertIn("관리자", call.kwargs["embed"].footer.text)
            with patch.dict(os.environ, {"BOT_ADMIN_IDS": "100"}):
                await bot.slash_model.callback(interaction, "grok-4.5")
                save.assert_called_once_with({"model": "grok-4.5", "effort": "high"})

    async def test_missing_key_and_effort_autocomplete(self):
        with patch.dict(os.environ, {}, clear=True):
            msg = fake_dm("hello")
            await bot.on_message(msg)
            self.assertIn("인증", msg.reply.await_args.args[0])
            bot.AsyncOpenAI.assert_not_called()
        self.assertEqual([c.value for c in await bot.suggest_effort(None, "xh")], ["xhigh"])

    async def test_same_channel_requests_are_serialized(self):
        started, resume = asyncio.Event(), asyncio.Event()
        histories = []

        async def answer(client, settings, history, content):
            histories.append(history)
            started.set()
            if content == "first":
                await resume.wait()
            return content + "-reply"

        with patch.object(bot, "request_answer", side_effect=answer):
            first = asyncio.create_task(bot.on_message(fake_dm("first")))
            await asyncio.wait_for(started.wait(), 2)
            second = asyncio.create_task(bot.on_message(fake_dm("second")))
            await asyncio.wait_for(bot.on_message(fake_dm("other", 88)), 2)
            resume.set()
            await asyncio.gather(first, second)
        self.assertEqual(histories[:2], [[], []])
        self.assertEqual([m["content"] for m in histories[2]], ["first", "first-reply"])

    async def test_clear_while_waiting_discards_stale_reply(self):
        msg = fake_dm("질문")

        async def answer(*args):
            await bot.on_message(fake_dm("/clear"))
            return "취소된 응답"

        with patch.object(bot, "request_answer", side_effect=answer):
            await bot.on_message(msg)
        msg.reply.assert_not_called()
        self.assertEqual(bot.conversations.turn_count(42), 0)
