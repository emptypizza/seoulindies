---
layout: post
title: "게임 개발자를 위한 AI와 게임 엔진 소식 11선"
description: "저장 버그 재현부터 대시 잔상 비교까지, 이번 주 AI 도구와 게임 엔진 소식에서 내 게임에 해 볼 실험을 골라 보세요."
news_label: "AI · GAME ENGINE NEWS"
image: /images/news/2026-12-12/cover.png
thumbnail: /images/news/2026-12-12/gamepad.jpg
stories:
  - id: grok
    topic: Grok 4.8 전망과 4.7의 코드 검토
    title: "Grok 4.8을 기다리며, 4.7에 맡겨 볼 일"
    image: bug
    alt: "로봇이 돋보기로 무당벌레를 들여다보는 모습"
    note: "Grok 4.8의 연내 출시를 기대하는 목소리가 있습니다. 12월 12일 기준으로 개발사가 정식 출시일을 확정했다는 발표는 확인되지 않았습니다."
    text: "9월 21일에 공개된 Grok 4.7은 긴 작업의 맥락을 유지하고 자신이 쓴 코드를 다시 검토하는 능력을 개선했다고 개발사는 설명합니다. Cursor나 Grok Build에서 수정안을 받은 뒤, 어떤 상황에서 그 코드가 또 실패할지 물어보세요."
    trial: "보상 상자를 두 번 열어 보기"
    action: "상자를 연 직후 저장하고 다시 접속해 같은 상자를 눌러 봅니다. 수정 전에는 같은 보상을 두 번 받고 수정 후에는 한 번만 받는지 확인하세요. 수정 전에도 테스트가 통과한다면 재현 절차에서 놓친 조건을 찾습니다."
    sources:
      - [Grok 4.7 공식 발표, https://spacexsi.com/news/grok-4-7]
      - [4.8 출시 전망 보도, https://www.testingcatalog.com/grok-4-8-teaser-hints-at-december-9-release-date/]
  - id: codex
    topic: Codex CLI의 기본 모델 변경
    title: "Codex CLI의 기본 모델이 GPT-6.3 Astra로 바뀌었습니다"
    image: save
    alt: "서로 다른 색의 저장 디스크 두 개"
    text: "Codex CLI 0.177.3에 내장된 모델 목록의 기본값은 GPT-6.3 Astra입니다. Amazon Bedrock과 Google Vertex AI에서도 이 모델을 지원합니다. 기존 세션과 프로젝트 설정에 따라 실제로 선택된 모델은 다를 수 있으니, 비교 전에 모델 이름부터 기록하세요."
    trial: "같은 세이브 파일로 두 수정안 비교하기"
    action: "게임을 다시 켜면 마지막 체크포인트 대신 첫 마을에서 시작하는 버그를 준비합니다. 같은 커밋과 저장 파일 복사본으로 이전 모델과 Astra에 각각 수정을 맡기세요. 같은 절차로 재접속해 위치와 인벤토리가 모두 복원되는지 확인합니다."
    sources:
      - [OpenAI · Codex CLI 0.177.3, https://github.com/openai/codex/releases/tag/rust-v0.177.3]
  - id: astra
    topic: GPT-6.3 Astra의 영상과 소리 분석
    title: "동전 소리가 난 뒤, 점수는 언제 올랐을까요?"
    image: reward
    alt: "열린 보물 상자에서 금화가 떠오르고 옆으로 소리의 파형이 퍼지는 장면"
    text: "OpenAI가 ChatGPT와 Codex에 GPT-6.3 Astra의 영상·소리 분석 기능을 순차적으로 제공하고 있습니다. 플레이 영상을 보며 소리와 동작의 순서를 함께 물어볼 수 있습니다. Codex와 Responses API에서는 긴 작업을 이어 가는 Persistent Mode도 지원합니다."
    trial: "보상 장면 20초를 로그와 대조하기"
    action: "영상을 보여 주고 동전 소리가 처음 난 시각과 점수 숫자가 바뀐 시각을 각각 짚어 달라고 하세요. 게임 안에서 보상 지급, 효과음 재생, 점수 표시 시각을 따로 기록한 뒤 영상과 맞춰 봅니다. 지연이 생긴 단계가 어디인지 좁힐 수 있습니다."
    sources:
      - [OpenAI · GPT-6.3 Astra, https://openai.com/index/introducing-gpt-6-3-astra/]
  - id: claude
    topic: Claude Code의 중단된 작업 재개
    title: "Claude Code에서 멈춘 테스트부터 이어가기"
    image: checkpoint
    alt: "깃발이 꽂힌 체크포인트에서 다시 달리기 시작한 캐릭터"
    text: "Claude Code v2.1.345에서는 실패했거나 사용자가 중지한 워크플로를 다시 시작할 수 있습니다. /workflows를 열고 p를 누르면 이미 일을 마친 에이전트는 다시 실행되지 않습니다."
    trial: "코드 검토는 한 번만 실행됐을까?"
    action: "코드 검토가 끝난 뒤 테스트 도중에 작업을 멈췄다가 재개하세요. 실행 기록에서 검토가 반복됐는지, 앞서 만든 임시 세이브 파일이 두 번째 테스트 결과에 영향을 줬는지 확인합니다."
    sources:
      - [Anthropic · Claude Code v2.1.345, https://github.com/anthropics/claude-code/releases/tag/v2.1.345]
  - id: hermes
    topic: Hermes Agent에서 쓰는 Gemini 4
    title: "Hermes Agent에서 Gemini 4로 오류 재현하기"
    image: hermes
    alt: "작업대 위에 작은 날개 달린 로봇과 깃펜이 놓인 모습"
    text: "Google AI Ultra 개인 구독자와 가족 요금제 관리자는 2027년 1월 9일까지 Hermes Agent 등에서 별도 월간 한도로 Gemini 4를 시험할 수 있습니다. 일반 가족 구성원은 대상에서 제외됩니다. Google은 업무용·상업용 코드에 유료 API 키를 권장합니다."
    trial: "오류 로그만 보고 같은 버그를 찾을 수 있을까?"
    action: "개인 학습 프로젝트의 오류 로그에서 키와 개인정보를 지운 뒤 여러 모델에 같은 로그를 보여 주세요. 각 모델이 제안한 순서대로 새 게임을 시작하고, 같은 오류를 재현하는 데 꼭 필요한 조작만 남깁니다."
    sources:
      - [Google · 코딩 에이전트 시범 지원과 이용 조건, https://blog.google/innovation-and-ai/technology/developers-tools/google-ai-ultra-eligible-coding-agents/]
  - id: banana
    topic: Nano Banana 3의 부분 편집
    title: "물약병은 그대로 두고 내용물만 바꿔 보기"
    image: potions
    alt: "같은 모양의 유리병에 담긴 빨강, 초록, 보라색 물약"
    text: "Gemini의 Nano Banana 3에서는 이미지에서 특정 물체를 골라 수정할 수 있습니다. 참조 이미지로 만든 스타일을 저장해 다른 아이콘에도 적용할 수 있습니다."
    trial: "인벤토리 크기에서 물약 세 종류 구별하기"
    action: "직접 그린 물약병에서 액체 색만 바꿔 달라고 요청합니다. 원본과 겹쳐 병의 외곽선과 반사광이 움직였는지 살펴보세요. 실제 인벤토리에서 헷갈린다면 병마다 다른 기호를 붙이고, 흑백 화면에서도 구별되는지 다시 확인합니다."
    sources:
      - [Google · Nano Banana 3, https://blog.google/innovation-and-ai/products/gemini-app/nano-banana-3-gemini-app/]
  - id: wild-jam
    topic: Godot Wild Jam 100회 참가 규칙
    title: "Godot Wild Jam 100회, 소개 페이지까지 직접 만듭니다"
    image: jam
    alt: "세 사람이 책상에 둘러앉아 게임 캐릭터와 레벨을 구상하는 장면"
    text: "12월 11일에 시작한 100회 대회는 9일 동안 열립니다. 혼자 또는 최대 6명까지 팀을 이뤄 참가할 수 있습니다. 주최 측은 게임과 itch.io 소개 페이지 양쪽에 바이브 코딩과 AI가 생성한 코드, 그림, 음악, 대사 등 모든 AI 생성물 사용을 금지합니다."
    trial: "게임과 소개 페이지를 따로 점검하기"
    action: "직접 구현할 조작 하나를 정하고, 소개 그림과 설명문을 직접 만들 시간도 일정에 넣으세요. 팀원과 게임 파일, 소개 페이지를 나눠 검토합니다. 이 특집의 픽셀아트도 AI로 만든 삽화이므로 출품에 사용하지 마세요."
    sources:
      - [주최 측 참가 규칙 4항·6항, https://itch.io/jam/godot-wild-jam-100]
      - [Godot · 100회 행사 소개, https://godotengine.org/article/godot-wild-jam-100/]
  - id: unreal
    topic: Unreal Engine 5.9의 코딩 에이전트
    title: "언리얼 에디터에서 캐릭터가 걸린 문턱 살펴보기"
    image: doorway
    alt: "격자 지형을 지나 계단과 문턱을 향해 달리는 캐릭터"
    text: "Unreal Engine 5.9의 Unreal Assistant 패널에서 Claude Code나 Codex를 연결할 수 있습니다. 실험 단계인 Unreal MCP를 통해 에이전트가 뷰포트 스크린샷과 에디터 도구를 활용해 플레이 테스트와 디버깅을 도울 수 있습니다."
    trial: "문턱 높이와 진입 각도를 나눠 시험하기"
    action: "복제한 레벨에서 캐릭터가 걸리는 지점을 찾아 출발 위치와 이동 방향을 기록합니다. 우선 문턱 높이를 고정하고 정면과 대각선으로 진입해 보세요. 그다음에는 방향을 고정하고 높이만 바꿔 봅니다. 문제가 반복되는 조건을 찾은 뒤에 수정을 시작하세요."
    sources:
      - [Epic Games · Unreal Assistant, https://dev.epicgames.com/documentation/unreal-engine/run-external-ai-agents-in-the-unreal-assistant-panel-in-unreal-engine]
      - [Epic Games · Unreal MCP, https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor]
  - id: trails
    topic: Godot 4.8의 이동 궤적
    title: "Godot 4.8의 Trail3D로 대시 방향 보여 주기"
    image: dash
    alt: "물 위를 가르는 빛나는 여우 뒤로 청록색 궤적이 길게 남은 장면"
    text: "Godot 4.8 정식판에 움직이는 물체의 궤적을 그리는 Trail3D 노드가 추가됐습니다. 궤적이 사라지는 시점을 시간이나 이동 거리로 설정할 수 있습니다. 대시가 빠른 캐릭터라면 이동을 멈춘 뒤 화면에 무엇이 남는지 살펴볼 만합니다."
    trial: "두 번째 대시가 보이는 길이 찾기"
    action: "속도와 경로를 고정하고 잔상이 짧게 남는 버전과 길게 남는 버전을 비교합니다. 좁은 복도에서 오른쪽으로 대시한 다음 곧바로 위로 방향을 꺾으세요. 처음 보는 사람이 두 번째 이동 방향을 맞히는지 확인합니다."
    sources:
      - [Godot 4.8 · Trail3D, 'https://godotengine.org/releases/4.8/#feature_trail_3d']
  - id: ui-sounds
    topic: Godot 4.8의 UI 효과음
    title: "탭을 옮긴 소리와 아이템을 사용한 소리 구분하기"
    text: "Godot 4.8에서는 Control 노드의 테마에 효과음을 지정할 수 있습니다. 버튼을 누르거나 탭을 전환할 때 재생할 소리를 테마 편집기에서 미리 듣고, 특정 버튼에만 별도의 소리를 지정할 수도 있습니다."
    trial: "소리만 듣고 어떤 조작을 했는지 알아맞히기"
    action: "인벤토리 탭 전환과 물약 사용에 같은 효과음을 붙인 버전, 서로 다른 소리를 붙인 버전을 만듭니다. 옆 사람이 화면을 보지 않고 두 조작을 구별할 수 있는지 비교하세요. 소리를 끈 상태에서도 같은 정보를 화면에서 읽을 수 있는지 확인합니다."
    sources:
      - [Godot 4.8 · UI 효과음, 'https://godotengine.org/releases/4.8/#feature_gui_theme_sounds']
  - id: unity
    topic: Unity 6.7 LTS와 저장 파일 호환성
    title: "Unity 7로 넘어가기 전에 열어 볼 저장 파일"
    image: chip
    alt: "저장 디스크 옆 회로 기판의 칩을 돋보기로 살펴보는 장면"
    text: "Unity 6.7 LTS의 Project Auditor에 Mono 동작에 의존하는 코드를 찾는 검사가 추가됐습니다. Unity 7의 CoreCLR 전환에 앞서 영향을 받을 코드를 살펴볼 수 있습니다. Unity는 6.7 LTS에 2년간 정기 버그 수정과 주요 플랫폼 업데이트를 제공합니다."
    trial: "예전 세이브를 불러오고 한 번 더 저장하기"
    action: "프로젝트와 저장 파일을 복제하고 Project Auditor에서 저장·불러오기와 관련된 경고를 먼저 봅니다. 예전 빌드의 세이브를 열어 진행도와 보유 아이템을 기록하세요. 새 슬롯에 저장하고 게임을 다시 실행해 두 값이 그대로인지 확인합니다."
    sources:
      - [Unity · 6.7 LTS와 Unity 7 전환 준비, https://unity.com/blog/unity-6.7-lts-is-now-available]
---

보상 상자가 한 번 열렸는데 동전 소리는 두 번 났습니다. 아이템도 두 번 들어갔을까요? 세이브 파일을 열어 볼지, 영상을 돌려 볼지에 따라 첫 실험이 달라집니다.

지금 만드는 게임에서 막힌 장면을 하나 떠올려 보세요. 아래 11가지 소식에서 그 장면에 써 볼 방법을 골라 직접 확인해 봅시다.

<div class="issue-opening" id="contents">
  <a class="issue-cover" href="{{ page.image | relative_url }}" aria-label="12월 12일 특집 표지 원본 보기">
    <img src="{{ page.image | relative_url }}" alt="게임패드 위에 펼쳐진 숲과 포털, 2026년 12월 12일 특집 표지" width="800" height="1000" fetchpriority="high">
  </a>
  <nav class="issue-toc" aria-label="11가지 소식 바로 가기">
    <h2>실험 골라보기</h2>
    <ol>
      {% for story in page.stories %}
      <li><a href="#{{ story.id }}"><span>{{ forloop.index | prepend: '0' | slice: -2, 2 }}</span>{{ story.topic | escape }}</a></li>
      {% endfor %}
    </ol>
  </nav>
</div>

{% assign issue_folder = page.image | split: '/' | pop | join: '/' %}
{% for story in page.stories %}
<section class="issue-story" id="{{ story.id }}" aria-labelledby="{{ story.id }}-title">
  <h2 id="{{ story.id }}-title"><span>{{ forloop.index | prepend: '0' | slice: -2, 2 }}</span>{{ story.title | escape }}</h2>
  {% if story.image %}
  <img src="{{ issue_folder | relative_url }}/{{ story.image }}.jpg" alt="{{ story.alt | escape }}" width="1100" height="462" loading="lazy">
  {% endif %}
  {% if story.note %}<p class="issue-forecast"><strong>출시 전망 · 일정 미확인</strong> {{ story.note | escape }}</p>{% endif %}
  <p>{{ story.text | escape }}</p>
  <div class="experiment">
    <h3>{{ story.trial | escape }}</h3>
    <p>{{ story.action | escape }}</p>
  </div>
  <div class="issue-links">
    <p>출처{% for source in story.sources %} <a href="{{ source[1] | escape }}">{{ source[0] | escape }}</a>{% endfor %}</p>
    <a href="#contents">목차로 ↑</a>
  </div>
</section>
{% endfor %}

<div class="issue-close">
  <h2>다음 모임에 가져갈 한 장면</h2>
  <p>바꾸기 전과 후를 같은 조작으로 녹화해 보세요. 두 영상을 나란히 놓고, 달라진 점 하나와 아직 설명하지 못한 점 하나를 적어 오시면 됩니다.</p>
  <a href="{{ site.baseurl }}{% post_url 2026-07-22-member-recruit %}">첫 참여 안내 →</a>
  <a href="{{ site.join_url }}" target="_blank" rel="noopener noreferrer">Discord 가입하기 ↗</a>
</div>
