# 서울에이전틱코딩스터디

서울 홍대입구역에서 인디게임을 만드는 사람들의 에이전틱 코딩 스터디입니다. 목표 한 줄을 정하고, 에이전트와 만든 게임을 함께 플레이합니다.

[공개 사이트](https://emptypizza.github.io/seoulindies/) · [첫 참여 안내](https://emptypizza.github.io/seoulindies/2026/07/22/member-recruit.html) · [실험 골라보기](https://emptypizza.github.io/seoulindies/#experiments) · [뉴스/새소식](https://emptypizza.github.io/seoulindies/#news) · [RSS](https://emptypizza.github.io/seoulindies/feed.xml)

[Discord 가입하기](https://discord.gg/AWsAzjJnT5) · [기존 회원 서버 열기](https://discord.com/channels/1254322371511324692) · [카카오톡 오픈채팅](https://open.kakao.com/o/pIxN9iFi) · [문의](mailto:plusalpha.top@gmail.com)

## 사이트 이용

- **실험 골라보기**에서 특집의 실습을 선택하면 과제와 그림이 함께 바뀝니다. 실험 제목, 진행 방법, 원문 링크를 한 번에 복사할 수 있습니다.
- **뉴스/새소식**에서 최신 글과 이전 글을 함께 검색합니다. 글 제목, 날짜, 설명, 저자, 태그와 특집의 주제·실험·진행 방법을 찾을 수 있습니다. `⌘ K` 또는 `Ctrl K`로 검색창을 열고 [검색 결과 링크](https://emptypizza.github.io/seoulindies/?kind=news&q=점프#news)를 공유할 수 있습니다.
- 자바스크립트를 꺼도 첫 실험, 최신 글, 이전 소식, 특집 목차, 가입 경로가 보입니다. 클립보드 접근이 차단되면 직접 복사할 수 있는 창을 엽니다.
- 모임 일시는 회차별로 공지합니다. [세미나](https://emptypizza.github.io/seoulindies/study/)는 메뉴와 제목을 유지하고 본문을 비워 둡니다.

## 로컬에서 실행하기

2026년 12월 21일에 Ruby 4.0.10과 Bundler 4.1.0으로 확인했습니다. 로컬 개발에는 [Jekyll 4.4.1](https://rubygems.org/gems/jekyll/versions/4.4.1)과 Dart Sass를 사용합니다. GitHub Pages의 배포용 Gemfile 검사와 개발 환경을 분리하기 위해 Bundler가 기본으로 인식하는 `gems.rb`와 `gems.locked`에 개발 의존성을 기록합니다. 아래 명령은 저장소 루트에서 실행합니다.

```sh
bundle config set --local path vendor/bundle
bundle install
bundle exec jekyll serve
```

[로컬 홈](http://127.0.0.1:4000/seoulindies/)에서 확인합니다. `_config.yml`을 바꾼 뒤에는 서버를 다시 시작합니다. 정적 파일만 만들려면 `bundle exec jekyll build --safe --trace`를 실행합니다.

## 브라우저 테스트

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

## 글과 이미지 관리

- 홈과 공통 링크는 `index.md`, `_includes/`, `_config.yml`에서 관리합니다. CSS와 자바스크립트를 바꿀 때 `asset_version`도 갱신합니다.
- 새 글은 `_posts/YYYY-MM-DD-제목.md`에 추가합니다. 특집은 [12월 19일 예시](_posts/2026-12-19-ai-game-engine-news.md)의 `stories`와 `issue-stories.html`을 사용합니다. 각 `id`는 해당 글에서 고유해야 합니다. 기존 `id`와 글 경로를 보존하면 공유된 실험 링크가 유지됩니다.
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

## 배포와 확인

GitHub Pages에서 **Deploy from a branch → main → / (root)** 로 게시합니다. `baseurl`은 `/seoulindies`입니다. [배포 작업](https://github.com/emptypizza/seoulindies/actions)이 성공한 뒤 실제 페이지를 검사할 수 있습니다.

```sh
SITE_URL=https://emptypizza.github.io/seoulindies/ npm test
```

[Discord 봇](grok-discord-bot/README.md), [설계 자료](docs/market-and-design-research.md), 빌드 도구와 테스트는 정적 사이트에서 제외합니다. 저장소는 공개되어 있으므로 토큰이나 운영 설정 파일을 커밋하지 않습니다.
