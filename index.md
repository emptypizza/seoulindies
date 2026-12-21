---
layout: home
title: 서울에이전틱코딩스터디
---

<section class="home-hero" aria-labelledby="hero-title">
  <picture class="home-hero__art" aria-hidden="true">
    <source srcset="{{ site.baseurl }}/images/seoul-indies-hero.avif" type="image/avif">
    <img src="{{ site.baseurl }}/images/seoul-indies-hero.jpg" alt="" width="1280" height="720" fetchpriority="high">
  </picture>
  <div class="home-hero__wash"></div>
  <div class="home-container home-hero__inner">
    <div class="hero-copy">
      <p class="eyebrow eyebrow--glow"><span></span> {{ site.meeting_area_en }} · INDIE GAME STUDY</p>
      <h1 id="hero-title">인디게임을,<br><em>에이전트와 같이.</em></h1>
      <p class="hero-lead">서울 {{ site.meeting_station }}에서 만나는 인디게임 개발 스터디입니다.<br>목표 한 줄을 정하고, 에이전트와 만든 게임을 함께 플레이합니다.</p>

      <div class="hero-actions">
        <a class="button button--primary" href="{{ site.join_url }}" target="_blank" rel="noopener noreferrer">
          Discord 가입하기 <span aria-hidden="true">↗</span>
        </a>
        <a class="button button--kakao" href="{{ site.kakao_url }}" target="_blank" rel="noopener noreferrer">카카오톡 오픈채팅 <span aria-hidden="true">↗</span></a>
      </div>

      <div class="hero-join">
        <a href="{{ site.member_guide | relative_url }}">첫 참여 안내 <span aria-hidden="true">→</span></a>
        <a href="{{ site.discord_member_url }}" target="_blank" rel="noopener noreferrer">기존 회원 서버 열기 <span aria-hidden="true">↗</span></a>
        <a href="#ai-lab">스터디 방식 보기 <span aria-hidden="true">↓</span></a>
      </div>
    </div>
  </div>
</section>

<div class="facts-strip">
  <dl class="hero-facts home-container" aria-label="스터디 정보">
    <div>
      <dt><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/></svg>모임 장소</dt>
      <dd>서울 {{ site.meeting_station }} <span>· 상세 장소는 신청자에게 안내</span></dd>
    </div>
    <div>
      <dt><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 5 3 3 6-5"/></svg>다음 일정</dt>
      <dd>회차별 공지 <span>· Discord 공지 채널과 카카오톡</span></dd>
    </div>
    <div>
      <dt><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="13" rx="2"/><path d="m8 9 2 2-2 2m5 0h3M2 20h20"/></svg>준비물</dt>
      <dd>노트북과 에이전트 IDE <span>· 게임 아이디어 한 줄</span></dd>
    </div>
  </dl>
</div>

<section class="section section--spirit" id="spirit" aria-labelledby="spirit-title">
  <div class="home-container">
    <div class="section-heading section-heading--split">
      <div>
        <p class="eyebrow">01 · STUDY SPIRIT</p>
        <h2 id="spirit-title">한 줄로 시작해<br><em>한 판을 만듭니다.</em></h2>
      </div>
      <p>{{ site.title }}에서는 각자 만들고 싶은 게임을 가져옵니다. 에이전트에게 무엇을 맡겼는지, 직접 조작해 보니 무엇이 달랐는지 함께 살펴봅니다.</p>
    </div>

    <div class="spirit-grid">
      <article class="spirit-card spirit-card--cyan">
        <span class="card-index">01</span>
        <div class="pixel-icon" aria-hidden="true">▦</div>
        <h3>한 줄로 시작</h3>
        <p>“점프 버튼을 놓으면 더 낮게 뛴다.” 오늘 확인할 수 있는 동작 하나를 적습니다.</p>
      </article>
      <article class="spirit-card spirit-card--violet">
        <span class="card-index">02</span>
        <div class="pixel-icon" aria-hidden="true">◆</div>
        <h3>에이전트와 구현</h3>
        <p>에이전트에게 맡길 범위를 정하고, 수정된 코드와 게임 화면을 함께 확인합니다.</p>
      </article>
      <article class="spirit-card spirit-card--pink">
        <span class="card-index">03</span>
        <div class="pixel-icon" aria-hidden="true">◫</div>
        <h3>빌드로 확인</h3>
        <p>공유하고 싶은 장면만 열어 서로 플레이합니다. 손에 느껴지는 차이를 다음 실험으로 가져갑니다.</p>
      </article>
    </div>
  </div>
</section>

<section class="section section--lab" id="ai-lab" aria-labelledby="lab-title">
  {% assign issues = site.posts | where_exp: "post", "post.stories" %}
  {% assign trial_count = 0 %}
  {% for issue in issues %}{% assign trial_count = trial_count | plus: issue.stories.size %}{% endfor %}
  <div class="home-container">
    <div class="section-heading">
      <p class="eyebrow">02 · VIBE CODING STUDY</p>
      <h2 id="lab-title">바이브코딩,<br><em>이렇게 연습합니다.</em></h2>
      <p>오늘 내 게임에서 확인하고 싶은 동작을 하나 정해 보세요.{% if trial_count > 0 %}<br>첫 주제가 고민이라면 <a class="trial-jump" href="#experiments">특집 실험 {{ trial_count }}개</a> 중 하나를 골라 시작해 보세요.{% endif %}</p>
    </div>

    <div class="lab-layout">
      <ol class="study-board">
        <li>
          <span class="study-label">GOAL</span>
          <div>
            <h3>오늘 만들 한 줄</h3>
            <p>이번 자리에 끝낼 가장 작은 목표를 적습니다. 게임 한 장면, 조작 하나, 깨진 빌드의 다음 수정도 목표가 됩니다.</p>
          </div>
        </li>
        <li>
          <span class="study-label">AGENT</span>
          <div>
            <h3>에이전트와 구현</h3>
            <p>에이전트 IDE에 일을 맡기고, 나온 코드와 씬을 그대로 믿지 않고 같이 읽습니다. 바이브로 시작해도 결과는 사람이 확인합니다.</p>
          </div>
        </li>
        <li>
          <span class="study-label">PLAY</span>
          <div>
            <h3>움직여 보는 빌드</h3>
            <p>설명 슬라이드 대신 실행되는 화면을 엽니다. 보여 주고 싶은 범위만 플레이하고, 다음 수정에 쓸 말을 남깁니다.</p>
          </div>
        </li>
        <li>
          <span class="study-label">TRACE</span>
          <div>
            <h3>남길 실험</h3>
            <p>어떤 프롬프트가 통했는지, 어디서 막혔는지, 다음에 시도할 한 가지를 적습니다. 완성이 아니라 다음 실험이 기록입니다.</p>
          </div>
        </li>
      </ol>

      {% include experiments.html issues=issues %}
    </div>

    <div class="meetup-note">
      <p><strong>처음이라면?</strong> 진행 중인 게임이 없어도 괜찮습니다. 작은 실험과 에이전트 IDE만 가져오세요. 일정은 Discord 공지와 카카오톡에서 안내합니다.</p>
      <div class="meetup-note__links">
        <a href="{{ site.join_url }}" target="_blank" rel="noopener noreferrer">Discord 가입하기 ↗</a>
        <a class="kakao-link" href="{{ site.kakao_url }}" target="_blank" rel="noopener noreferrer">카카오톡 오픈채팅 ↗</a>
      </div>
    </div>
  </div>
</section>

<section class="section section--projects" id="projects" aria-labelledby="projects-title">
  <div class="home-container">
    <div class="section-heading section-heading--split">
      <div>
        <p class="eyebrow">03 · MAKERS IN PROGRESS</p>
        <h2 id="projects-title">지금 이 테이블에서<br><em>만들고 있는 게임들</em></h2>
      </div>
      <p>아이디어가 화면이 되고, 화면이 플레이가 되는 중간 과정을 공개합니다. 링크와 실제 빌드는 준비되는 순서대로 연결합니다.</p>
    </div>

    <article class="project-feature">
      <div class="project-feature__visual project-feature__visual--magrous">
        <picture class="magrous-art">
          <source srcset="{{ site.baseurl }}/images/magrous-story.webp" type="image/webp">
          <img src="{{ site.baseurl }}/images/magrous-story.jpg" alt="복셀 숲길에서 성배마차가 빛나는 포털을 향하는 메그러스 스토리 외전 ~TT원정대~ 키아트" width="768" height="1376" loading="lazy">
        </picture>
        <span class="project-state">PLAYABLE BUILD · 10 STAGES IN DEVELOPMENT</span>
        <p>GRAIL WAGON ESCORT<br>PORTRAIT ACTION</p>
      </div>

      <div class="project-feature__copy">
        <p class="project-kicker">FEATURED MAKER PROJECT</p>
        <h3>메그러스 스토리 외전 ~TT원정대~</h3>
        <p class="project-tagline">자동 전진하는 성배마차를 용병들이 호위하는 <strong>모바일 세로형 액션</strong> 게임입니다.</p>
        <p>플레이어는 4방향 격자 위를 누비며 직접 전투하고 적을 요격합니다. 아이템과 석궁 탄약을 모으고, 이동 트레일로 닫힌 고리를 만들어 영역을 점령하며 마차가 스테이지 끝에 도달하도록 지켜야 합니다.</p>
        <ul class="project-tags" aria-label="메그러스 스토리 외전 ~TT원정대~ 핵심 시스템">
          <li>4방향 격자 이동</li>
          <li>성배마차 호위</li>
          <li>직접 전투·적 요격</li>
          <li>아이템·석궁</li>
          <li>트레일 포위 점령</li>
          <li>10개 스테이지</li>
        </ul>
        <p class="project-strength">자동 전진하는 호위 목표의 압박과 플레이어가 마차 주변을 직접 누비는 조작을 결합합니다. 마차 곁을 지킬지, 아이템을 찾아 위험을 감수할지 매 순간 판단하는 것이 핵심입니다.</p>

        <div class="build-focus">
          <div>
            <span>CURRENT BUILD · UNITY MOBILE</span>
            <strong>STAGE 1–10 · DATA-DRIVEN</strong>
          </div>
          <ul>
            <li><span>01</span> 전사·궁수·힐러 편성</li>
            <li><span>02</span> 고블린·슬라임·보스 역할 확장</li>
            <li><span>03</span> Game Designer 레벨 제작 도구</li>
          </ul>
        </div>
      </div>
    </article>

    <article class="project-concept">
      <div>
        <p class="project-kicker">EARLY CONCEPT · PUZZLE ACTION</p>
        <h3>공항 터미널 궤적 퍼즐 <span>가제</span></h3>
      </div>
      <p>한 소녀가 재미있는 궤적을 활용해 공항 터미널의 문제를 풀고, 다양한 사람과 가면을 만나며 살아남는 퍼즐 액션 게임입니다. 터미널의 아이템을 모으고 NPC와 상호작용해 장애물을 넘으며 탈출 방법을 찾아갑니다.</p>
      <ul class="concept-signals" aria-label="핵심 콘셉트">
        <li>FUN TRAJECTORIES</li>
        <li>NPC &amp; MASKS</li>
        <li>TERMINAL SURVIVAL</li>
        <li>ESCAPE PUZZLES</li>
      </ul>
    </article>
  </div>
</section>

<section class="section section--people" aria-labelledby="people-title">
  <div class="home-container people-layout">
    <div class="section-heading">
      <p class="eyebrow">04 · WHO'S IN THE STUDY?</p>
      <h2 id="people-title">엔진도, 경력도 달라도<br><em>에이전트와 만든다면.</em></h2>
      <p>인디게임을 에이전트와 같이 실험하는 개발자, 워크플로를 바꾸는 제작자, 작은 프로토타입부터 시작하는 사람을 환영합니다.</p>
      <a class="text-link" href="mailto:{{ site.email }}">참여 전 궁금한 점 묻기 →</a>
    </div>

    <div class="people-list">
      <article><span>01</span><div><h3>에이전트로 실험하는 개발자</h3><p>시킨 일과 나온 빌드를 같이 읽고 다음 실험까지.</p></div></article>
      <article><span>02</span><div><h3>워크플로를 바꾸는 제작자</h3><p>이미 만들던 게임에 에이전틱 코딩을 붙여 검증합니다.</p></div></article>
      <article><span>03</span><div><h3>기획 · 아트도 같이</h3><p>코드만의 자리가 아닙니다. 장면과 연출도 에이전트와 시도합니다.</p></div></article>
      <article><span>04</span><div><h3>작은 프로토타입부터</h3><p>진행 중인 게임이 없어도, 한 줄 목표와 IDE면 시작할 수 있습니다.</p></div></article>
    </div>
  </div>
</section>

{% include news.html %}

<section class="final-cta" aria-labelledby="cta-title">
  <div class="final-cta__grid" aria-hidden="true"></div>
  <div class="home-container">
    <p class="eyebrow eyebrow--glow">NEXT SESSION · DISCORD</p>
    <h2 id="cta-title">다음 스터디는<br><em>공지로 만납니다.</em></h2>
    <p>정해진 요일과 시각은 없습니다.<br>{{ site.meeting_station }} 모임 일정은 Discord와 카카오톡에서 안내합니다.</p>
    <div class="final-cta__actions">
      <a class="button button--primary button--large" href="{{ site.join_url }}" target="_blank" rel="noopener noreferrer">
        Discord 가입하기 <span aria-hidden="true">↗</span>
      </a>
      <a class="button button--kakao button--large" href="{{ site.kakao_url }}" target="_blank" rel="noopener noreferrer">
        카카오톡 오픈채팅 <span aria-hidden="true">↗</span>
      </a>
    </div>
  </div>
</section>
