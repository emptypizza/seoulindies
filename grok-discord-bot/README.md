# 서울에이전틱코딩스터디 Discord 봇

서버에서 봇을 직접 멘션하거나 DM으로 질문하면 Grok으로 답하는 텍스트 봇입니다. GitHub Pages 게시와 별도로 실행합니다. 서버의 일반 메시지는 읽어 처리하지 않으며 [Message Content 인텐트의 예외](https://docs.discord.com/developers/events/gateway#message-content-intent)인 DM과 직접 멘션을 사용합니다.

## 설치와 확인

Python 3.10 이상을 사용합니다. 2026년 12월 21일에 Python 3.10.22, 3.14.11, 3.15.3에서 [discord.py 2.7.1](https://pypi.org/project/discord.py/2.7.1/), [openai 3.74.1](https://pypi.org/project/openai/3.74.1/), [python-dotenv 1.2.4](https://pypi.org/project/python-dotenv/1.2.4/)를 확인했습니다.

```sh
cd grok-discord-bot
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip check
python -m unittest discover -s tests -v
python bot.py status
```

테스트는 임시 설정 파일, 로컬 OAuth 콜백 서버, 모의 Discord 메시지와 SDK의 모의 HTTP 전송을 사용합니다. 인증 키가 필요 없으며 실제 메시지를 보내지 않습니다.

## 운영 설정

이 디렉터리의 `.env` 또는 실행 환경에 값을 설정합니다. [Grok API 시작 안내](https://docs.grok.com/developers/quickstart)에서 계정에 모델 사용 권한이 있는지 확인합니다. 봇의 초대 범위에 따라 DM 또는 멘션을 보낸 사용자의 질문이 운영 계정으로 과금될 수 있습니다.

```dotenv
DISCORD_TOKEN=
XAI_API_KEY=
DISCORD_GUILD_ID=
BOT_ADMIN_IDS=
```

- `DISCORD_TOKEN`은 Discord 봇 토큰입니다. 봇이 답할 채널에서 채널 보기와 메시지 보내기, 메시지 기록 읽기, 링크 임베드 권한을 확인하세요.
- `XAI_API_KEY` 또는 `GROK_API_KEY`로 `https://api.grok.com/v1/responses`를 사용합니다. 두 키가 모두 있으면 `XAI_API_KEY`가 우선입니다.
- `DISCORD_GUILD_ID`를 지정하면 해당 서버에 슬래시 명령을 동기화합니다. 비워 두면 전역으로 동기화합니다. 이 값은 봇을 사용할 수 있는 서버나 사용자를 제한하지 않습니다.
- `BOT_ADMIN_IDS`에는 공용 설정을 바꿀 수 있는 Discord **사용자 ID**를 쉼표로 구분해 넣습니다. DM에서는 이 목록만 사용합니다. 지정된 서버에서는 관리자와 서버 관리 권한자도 변경할 수 있습니다. 서버 ID가 비어 있고 연결된 서버가 여러 곳이면 명시한 사용자 ID만 허용합니다.
- 기존 OAuth 설치는 `python oauth_xai.py`로 로컬 브라우저 인증을 시도할 수 있습니다. 콜백 주소는 `http://127.0.0.1:56121/callback`입니다. 로그인과 모델 접근 권한은 계정에 따라 다릅니다. 저장된 OAuth 토큰이 유효하면 키보다 우선하며 기존 `https://api.x.ai/v1` 경로를 사용합니다. 만료까지 15분 이하일 때 요청이 들어오면 갱신을 시도합니다. 사용할 토큰을 얻지 못하면 설정된 API 키를 사용합니다.

`.env`, `settings.json`, `oauth/`는 Git에서 제외합니다. 새 설정과 토큰 파일은 POSIX에서 소유자만 읽고 쓸 수 있도록 저장합니다. `python bot.py`로 실행합니다.

## 명령과 대화 맥락

| 명령 | 동작 |
| --- | --- |
| `/model` | 지원 모델을 표시합니다. 관리자가 모델 ID를 지정하면 공용 모델을 바꿉니다. |
| `/effort` | 현재 모델이 제공하는 단계만 보여 줍니다. 단계 변경은 관리자만 가능합니다. |
| `/status` | 모델, 추론 단계와 현재 채널 또는 DM에 남은 대화 턴 수를 보여 줍니다. |
| `/clear` | 현재 대화 맥락을 비우고 이전 요청의 아직 보내지 않은 답변을 폐기합니다. |
| `/help` | 지원 명령을 나열합니다. |

채널별로 최근 **6턴**을 메모리에 보관합니다. 같은 채널의 대화는 참여자들이 공유합니다. 마지막 응답에서 30분이 지나면 다음 접근 시 정리하고, 최대 256개 대화를 관리합니다. 재시작하면 모두 비워집니다. 질문과 최근 대화는 Grok에 전송하며 [Responses API](https://docs.grok.com/developers/rest-api-reference/inference/responses)에 `store=false`를 지정합니다. `/clear`는 Discord에 게시된 메시지를 삭제하지 않습니다.

### 모델별 설정

새 설정의 기본값은 `grok-4.7`과 `xhigh`입니다. [공식 호환표](https://docs.grok.com/developers/model-capabilities/text/reasoning)를 기준으로 모델을 전환할 때 기존 단계를 지원하지 않으면 해당 모델의 기본 단계로 조정합니다.

| 모델 | 선택 가능한 단계 |
| --- | --- |
| `grok-4.7`, `grok-4.6` | low, medium, high, xhigh |
| `grok-4.5` | low, medium, high |
| `grok-4.3` | none, low, medium |
| `grok-4.20-multi-agent` | low, medium, high, xhigh · 참여 에이전트 수 조절 |

[이전 모델의 전환 안내](https://docs.grok.com/developers/migration/may-15-retirement)에 따라 `grok-4`와 `grok-4-0709`는 `grok-4.3`으로 읽습니다. 예전 단계 이름 `minimal`과 `max`는 각각 `low`와 `xhigh`로 해석한 뒤 호환성을 검사합니다.

서버를 시작하지 않고 로컬 설정을 확인하거나 바꿀 수도 있습니다. 실행 중인 봇은 다음 질문에서 변경한 설정을 읽습니다. CLI는 별도 프로세스이므로 실제 대화 턴 수 조회와 초기화는 Discord에서 실행하세요.

```sh
python bot.py status
python bot.py model grok-4.7
python bot.py effort high
```
