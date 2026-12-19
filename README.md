# 서울에이전틱코딩스터디

서울 홍대입구역에서 모이는 인디게임 에이전틱 코딩(바이브코딩) 스터디 **서울에이전틱코딩스터디** 사이트입니다.
목표 한 줄에서 시작해 에이전트와 만들고, 플레이되는 빌드로 확인합니다.

- 공개 사이트: <https://emptypizza.github.io/seoulindies/>
- [처음 참여하는 분 안내](https://emptypizza.github.io/seoulindies/2026/07/22/member-recruit.html)
- [Discord 가입하기](https://discord.gg/AWsAzjJnT5) · [기존 회원 서버 열기](https://discord.com/channels/1254322371511324692)
- 카카오톡 오픈채팅: <https://open.kakao.com/o/pIxN9iFi>
- 문의: <plusalpha.top@gmail.com>

## 로컬 빌드

Jekyll이 PATH에 있다면 다음 명령을 사용합니다.

```bash
jekyll build --future --trace
```

이 저장소를 작업한 macOS 환경에서는 설치된 Ruby gem을 직접 불러와서도 빌드할 수 있습니다.

```bash
ruby -rjekyll -e 'Jekyll::Commands::Build.process({"source" => ".", "destination" => "/private/tmp/seoulindies-build", "future" => true, "trace" => true})'
```

## 디자인

- 일정과 핵심 문구는 이미지가 아닌 HTML로 제공해 접근성과 수정 가능성을 유지합니다.
- 헤더와 푸터 마크는 서울에이전틱코딩스터디 인장 이미지를 원형으로 사용합니다.
- 히어로 이미지는 그 인장의 남색·골드 저폴리 인물을 참고해 새로 생성했고, 왼쪽은 글자가 앉을 여백으로 두었습니다.
- 상세 시장·레퍼런스 조사와 설계 근거는 [docs/market-and-design-research.md](docs/market-and-design-research.md)에 정리했습니다.

## 배포

GitHub Pages에서 **Deploy from a branch → main → / (root)** 로 게시합니다.
`baseurl: /seoulindies`를 유지하고, 배포 후 [뉴스/새소식](https://emptypizza.github.io/seoulindies/#news)에서 최신 글과 이전 소식이 열리는지 확인합니다.
[세미나](https://emptypizza.github.io/seoulindies/study/)는 메뉴와 제목만 유지하고 본문을 비워 둡니다.
스터디 봇과 기획 문서는 저장소에서만 관리하며 Jekyll 배포 대상에서 제외합니다.
