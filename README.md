# 서울에이전틱코딩스터디

[**공식 노션 열기**](https://fair-scabiosa-e76.notion.site/443b336f2b7b809bbb64ed360dc0f959)

홍대입구역에서 인디게임을 만드는 사람들이 모입니다. 한 줄 목표를 정하고 에이전트와 함께 만든 장면을 서로 플레이합니다. Discord에서 사용하는 이름은 **서울바이브코딩스터디(인디게임)**입니다.

| 찾는 내용 | 공식 노션 |
| --- | --- |
| 자료 33건을 제목·주제·기고자로 검색 | [글과 실험 찾기](https://fair-scabiosa-e76.notion.site/443b336f2b7b806b95cce8e8996354f7?v=188c95e32f5840779029c3b85d98823d) |
| 모임 방식, 준비물과 신청 | [처음 오시는 분께](https://fair-scabiosa-e76.notion.site/01-443b336f2b7b81eea4ebc572f691e07f) |
| 회원이 만드는 인디게임 | [만들고 있는 게임들](https://fair-scabiosa-e76.notion.site/02-443b336f2b7b8158a637fd00d1b1dcd2) |
| AI·게임 엔진 소식과 실험 19개 | [뉴스 특집과 실험 목차](https://fair-scabiosa-e76.notion.site/03-443b336f2b7b81bfbb55e90c88060889) |
| 제작 방법과 경험담 | [개발 노트](https://fair-scabiosa-e76.notion.site/04-443b336f2b7b810292c7d7314169d2f1) |
| 종료된 행사 | [지난 모임과 해커톤](https://fair-scabiosa-e76.notion.site/05-443b336f2b7b81a7a197f67ec7d9b459) |

[Discord 가입](https://discord.gg/AWsAzjJnT5) · [기존 회원 접속](https://discord.com/channels/1254322371511324692) · [카카오톡 문의](https://open.kakao.com/o/pIxN9iFi)

일시와 신청 방법은 회차별 Discord 공지에서 확인해 주세요. 빠른 소식은 Discord에 올라옵니다. 운영자가 선별한 뉴스와 실험은 노션에서 함께 읽을 수 있습니다.

## 예전 주소로 찾아오기

2026년 12월 27일부터 새 글과 수정은 공식 노션에서 관리합니다. [기존 홈페이지](https://emptypizza.github.io/seoulindies/)는 저장된 주소를 연결합니다. 게시물 12개의 원래 경로와 특집의 실험 19개를 유지했습니다. [세미나](https://emptypizza.github.io/seoulindies/study/)는 개발 노트로 이어집니다.

- [점프 입력 재생](https://emptypizza.github.io/seoulindies/2026/12/19/ai-game-engine-news.html#engine-tools)처럼 실험 이름이 주소에 들어 있으면 해당 특집 본문으로 이동합니다. 자동 이동이 어려운 환경에서는 안내 화면의 링크를 눌러 주세요.
- [저장한 검색](https://emptypizza.github.io/seoulindies/?kind=news&q=점프#news)은 글 제목, 날짜, 저자, 실험 이름과 주제에서 하나로 좁혀지면 해당 글이나 실험으로 연결합니다. 같은 분류에서 여러 건이 일치하면 해당 목차를 엽니다. 여러 분류가 일치하거나 결과를 좁힐 수 없으면 [검색표](https://fair-scabiosa-e76.notion.site/443b336f2b7b806b95cce8e8996354f7?v=188c95e32f5840779029c3b85d98823d)에서 돋보기를 누르고 검색한 뒤 **바로가기**에서 원문을 열 수 있습니다. 이전 사이트의 검색 화면과 필터 상태는 유지되지 않습니다. 입력한 검색어는 새 주소에 전달하지 않습니다.
- [RSS](https://emptypizza.github.io/seoulindies/feed.xml)는 이전 안내로 갱신을 마쳤습니다.

## 주소 변경 및 복구

GitHub Pages의 게시 원본은 **notion-pages 브랜치의 루트**입니다. 이 브랜치에는 주소 안내 파일, 마지막 RSS, 사이트맵과 인장·대표 그림만 넣습니다. main에는 이전 Jekyll 원본과 [Discord 봇](grok-discord-bot/README.md)이 남아 있습니다. 공개할 수 있는 주소만 [연결 목록](docs/notion-links.json)에 기록합니다.

기존 글이나 실험 블록을 노션에서 새로 만들면 주소가 달라질 수 있습니다. 공개 링크를 비로그인 상태에서 확인하고, 실험 목차와 특집에 표시한 주소와 연결 목록을 함께 고칩니다. 카메라 실험은 진행 방법 바로 아래의 주소 행에 연결했습니다. 화면 폭이 600px 이하인 경우 보상 상자, 세이브 비교, 프로토타입, 저장 파일 실험은 제목이 화면 위로 밀리지 않도록 같은 꼭지의 삽화나 안내문에 연결합니다. 노션에서 긴 글의 그림과 표를 다시 그릴 때는 위치가 달라질 수 있습니다. 이때는 글 상단 목차에서 실험 제목을 선택합니다.

Node.js 22.12 이상이 있으면 별도 패키지 설치 없이 아래 명령으로 테스트와 빌드를 할 수 있습니다. 결과는 새 디렉터리에만 생성합니다.

```sh
npm run test:redirects
workdir="$(mktemp -d)"
npm run build:redirects -- "$workdir/site"
```

배포할 때는 별도 작업 디렉터리에서 최신 브랜치를 받아 변경분을 검토합니다.

```sh
git clone --single-branch --branch notion-pages https://github.com/emptypizza/seoulindies.git "$workdir/deploy"
cp -R "$workdir/site/." "$workdir/deploy/"
git -C "$workdir/deploy" add --all
git -C "$workdir/deploy" diff --cached --stat
git -C "$workdir/deploy" diff --cached --check
```

검토 후 해당 디렉터리에서 커밋해 notion-pages로 푸시합니다. [배포 기록](https://github.com/emptypizza/seoulindies/actions)을 확인한 뒤, 기존 홈과 글, 실험 링크를 로그인하지 않은 브라우저에서 열어 봅니다. 배포를 되돌릴 때는 문제가 생긴 커밋을 해당 브랜치에서 되돌립니다. 예전 사이트 전체가 필요하면 [이전 직전 버전](https://github.com/emptypizza/seoulindies/commit/62a63b7867bafcf81698a9ca7de3bf71397cb433)에서 복구 브랜치를 만들어 Pages 게시 원본을 그 브랜치의 루트로 지정합니다.

## 이전 사이트 보관 자료

[기존 설계 자료](docs/market-and-design-research.md)와 아래 명령은 2026년 12월 21일 버전의 재현과 점검에 사용합니다.

### 로컬에서 실행하기

2026년 12월 21일에 Ruby 4.0.10과 Bundler 4.1.0으로 확인했습니다. 로컬 개발에는 [Jekyll 4.4.1](https://rubygems.org/gems/jekyll/versions/4.4.1)과 Dart Sass를 사용합니다. GitHub Pages의 배포용 Gemfile 검사와 개발 환경을 분리하기 위해 Bundler가 기본으로 인식하는 `gems.rb`와 `gems.locked`에 개발 의존성을 기록합니다. 아래 명령은 저장소 루트에서 실행합니다.

```sh
bundle config set --local path vendor/bundle
bundle install
bundle exec jekyll serve
```

[로컬 홈](http://127.0.0.1:4000/seoulindies/)에서 확인합니다. `_config.yml`을 바꾼 뒤에는 서버를 다시 시작합니다. 정적 파일만 만들려면 `bundle exec jekyll build --safe --trace`를 실행합니다.

### 브라우저 테스트

Node.js 26.15.1 LTS와 Python 3의 로컬 HTTP 서버로 검증했습니다. Playwright가 빌드와 로컬 서버의 시작 및 종료를 처리합니다. 개발 서버와 함께 실행할 때는 빌드 출력이 겹치지 않도록 개발 서버를 먼저 종료합니다.

```sh
npm ci
npx playwright install chromium firefox webkit
npm test
BUNDLE_GEMFILE=Gemfile.pages bundle install
BUNDLE_GEMFILE=Gemfile.pages npm test
```

두 번째 빌드는 [GitHub Pages가 관리하는 버전](https://pages.github.com/versions/)에 맞춰 Jekyll 3.10.0, Liquid, Kramdown, Ruby Sass, 사이트맵 플러그인을 사용합니다. Ruby 4에서 설치가 제한되는 전체 `github-pages` 묶음 대신 이 사이트가 사용하는 렌더링 의존성을 `Gemfile.pages`에 지정했습니다. 각 빌드의 잠금 파일은 별도로 관리합니다.

세 브라우저에서 탐색, 반응형 화면, 검색과 복사, 실험, 자바스크립트 비활성화, 글·이미지·링크, RSS, 사이트맵, 웹 앱 매니페스트를 확인합니다. Chromium에서는 axe로 모바일과 데스크톱의 접근성 규칙도 검사합니다.

### 보관된 글과 이미지

- 홈과 공통 링크는 `index.md`, `_includes/`, `_config.yml`에서 관리합니다. CSS와 자바스크립트를 바꿀 때 `asset_version`도 갱신합니다.
- 이전 글은 `_posts/YYYY-MM-DD-제목.md` 형식으로 보관합니다. 특집은 [12월 19일 예시](_posts/2026-12-19-ai-game-engine-news.md)의 `stories`와 `issue-stories.html`을 사용합니다. 각 `id`는 해당 글에서 고유해야 합니다. 기존 `id`와 글 경로를 보존하면 공유된 실험 링크가 유지됩니다.
- `npm run media`는 원본을 유지하면서 히어로와 특집 이미지의 AVIF, 인장의 WebP와 PNG를 생성합니다. 원본과 생성 파일을 함께 커밋합니다.
- 본문용 가변 글꼴 **Seoul Study Sans**는 [Pretendard 1.3.9](https://github.com/orioncactus/pretendard/releases/tag/v1.3.9)의 글자를 추려 이름을 바꾼 파일입니다. [SIL OFL 1.1](fonts/OFL.txt)을 따릅니다. 추가된 글자는 시스템 글꼴로 표시되며 필요할 때 다음 명령으로 다시 생성합니다.

```sh
workdir="$(mktemp -d)"
npm pack pretendard@1.3.9 --pack-destination "$workdir"
tar -xOf "$workdir/pretendard-1.3.9.tgz" package/dist/web/variable/woff2/PretendardVariable.woff2 > "$workdir/source.woff2"
python3 -m venv "$workdir/font-env"
"$workdir/font-env/bin/python" -m pip install 'fonttools[woff]==4.69.1'
"$workdir/font-env/bin/python" scripts/subset_font.py "$workdir/source.woff2"
```
