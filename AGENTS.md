# AGENTS.md — Record JJ 작업 안내 (AI 에이전트용)

이 저장소에서 작업하는 AI(ChatGPT/Codex, Claude 등)는 **작업 전에 이 파일과 README.md 를 먼저 읽고** 아래 규칙을 지켜 주세요.

## 1. 프로젝트 한눈에

- **무엇**: 준호(Junho)와 조안(Joan) 두 사람의 추억을 기록하는 프라이빗 웹 아카이브
- **공개 주소**: https://collinsst10-cmyk.github.io/Record_Memoire/ (GitHub Pages, `main` 브랜치 루트를 그대로 게시)
- **저장소**: https://github.com/collinsst10-cmyk/Record_Memoire
- **기술**: HTML + CSS + 순수 JavaScript. **빌드 도구 · 프레임워크 · npm 없음.** 기술 스택을 바꾸지 마세요.
- **데이터**: 구글 로그인(Google Identity Services) → Apps Script 웹 앱 → 소유자 구글 드라이브 「Record JJ」 폴더 (`memories.json` + `photos/`)

## 2. 실행 · 확인

- 로컬 서버로 연 뒤(예: `python -m http.server 8765`) **`http://localhost:8765/?preview`** 로 접속하면 로그인 없이 `assets/js/data.js` 예시 데이터로 화면을 볼 수 있습니다. (`?preview` 는 localhost 에서만 동작)
- 공개 사이트는 항상 로그인이 필요하며, 허용된 두 이메일만 데이터에 접근합니다.

## 3. 파일 구조 (요약 — 자세한 건 README.md)

```
index.html               공통 레이아웃 · 스크립트 로드 순서(순서 중요)
assets/css/
  fonts.css              Paperlogy 1~9 (@font-face, jsDelivr)
  tokens.css             색 · 글꼴 · 굵기(--fw-1~9) · 간격 토큰  ← 디자인 값은 여기서만
  base / layout / components / pages / decor / riviera.css
  motion.css             공통 모션(팝업 · 접기 · 전환 잔상) — motion.js 와 한 쌍, 맨 마지막에 로드
  calm.css               차분한 UI 층(마지막에 로드): 부드러운 카드 · 알약 버튼/입력 · 스위치 · 탭 · 진행 막대
assets/js/
  config.js              이름(people, peopleEn) · 기준일 등
  cloud-config.js        구글 클라이언트 ID · Apps Script URL (공개돼도 되는 값)
  cloud.js               로그인 · 드라이브 API · 사진 불러오기
  anniversaries.js       기념일 · 경과 일수(D+) 저장소 + 드라이브 동기화
  trips.js               여행 계획 저장소 + 드라이브 동기화
  events.js              일정 저장소 · 주차 계산(월요일 시작, 목요일이 속한 달의 N주) · 드라이브 동기화
  utils.js               날짜 · 아이콘 · JJ.store(추억 데이터 접근)
  components.js / decor.js  공통 UI 조각 · 스캘럽 테두리 SVG
  motion.js              공통 전환 엔진 JJ.motion (swap · resize · slide)
  router.js / app.js     해시 라우터 · 초기화
  views/*.js             화면 (home, memories, memory-detail, timeline, albums,
                         album-detail, story, schedule, trips, record, admin, not-found)
assets/img/decor/        장식 그림 (사용자 제공 · 투명 배경) — 목록과 쓰는 곳은 그 폴더의 README.md
assets/img/brand/        로고 그림 (사용자 제공) — 그 폴더의 README.md
apps-script/Code.gs      드라이브 저장 서버 원본 (실제 이메일 · ID 는 넣지 않음)
scripts/build-artifact.sh  Claude 아티팩트 미리보기용 단일 파일 묶기 (GitHub 배포와 무관)
```

## 4. 코드 규칙

- 화면(view)은 `JJ.views.이름 = { title, nav, render(params) → HTML 문자열, mount?(root, params) → cleanup }` 형태.
  새 화면은 `views/` 에 파일 추가 → `index.html` 에 `<script>` 추가 → `router.js` 의 `routes` 에 한 줄 추가.
- 링크는 `href="#/memories/아이디"` 처럼 쓰면 라우터가 `#memories--아이디` 형식으로 바꿔 줍니다. 주소에 `/` `?` 를 직접 쓰지 마세요.
- 사용자 입력은 반드시 `JJ.esc()` 로 이스케이프해서 HTML 에 넣기.
- 추억 데이터는 `JJ.store` 를 통해서만 읽기. 기념일은 `JJ.anniv`, 여행 계획은 `JJ.trips`.
- 화면 문구는 한국어, 코드 주석도 한국어. 아직 안 되는 기능을 된 것처럼 쓰지 않기.
- **스크립트 버전 표시**: `index.html` 에서 고친 JS 파일은 `src="assets/js/파일.js?v=날짜-요약"` 처럼 `?v=` 값을 바꿔 브라우저 캐시를 피합니다.
  (`scripts/build-artifact.sh` 는 `?v=` 를 떼고 묶으므로 그대로 두면 됨)
- 브라우저 `alert/confirm/prompt` 사용 금지 → 삭제는 "두 번 눌러 삭제" 패턴, 알림은 `JJ.toast()`.

## 4-1. 사이트 버전 (사용자 요청 2026-12-04)

- 사이트 전체의 버전은 `config.js` 의 `version` 한 곳에만 적고, 관리자 화면의 관리 메뉴 아래에 「Record Mémoire v1.0」 처럼 표시됩니다.
- 로그인 화면에도 같은 값을 카드 아래쪽에 작게 「Record Mémoire · v3.4」 처럼 보여 줌(사용자 요청 2026-12-05, `cloud.js` 의 `gate__ver` · components.css). 숫자를 따로 적지 말 것.
- **큰 변화는 앞자리를 올림** (v1.x → v2.0): 새 메뉴 · 화면 구성 전체 변경 · 데이터 구조를 바꾸는 작업 등 쓰는 방법이 달라지는 변화.
- **작은 변화는 뒷자리를 올림** (v1.1 → v1.2): 기능 추가 · 개선 · 디자인 손질 · 버그 수정 등. 앞자리를 올리면 뒷자리는 0 부터 (v2.0).
- 문서만 바꾸는 작업(작업 현황 · 인수인계 · 안내 문서)은 버전을 올리지 않습니다.
- 버전을 올리는 PR 은 `config.js` 의 `version` 과 `?v=` 를 함께 바꾸고, `CHANGELOG.md` 한 줄과 인수인계 문서에 `v1.2` 처럼 버전을 적습니다. 큰 변화인지 애매하면 사용자에게 묻습니다.
- 여러 AI 가 동시에 올리면 같은 번호가 겹칠 수 있으니, 병합 직전 최신 main 의 버전보다 하나 큰 번호인지 확인합니다.
- 파일 캐시용 `?v=날짜-요약` 과는 별개입니다(그대로 유지).
- v1.0 = 2026-12-04, 조안코안 컬렉션(PR #114)까지 배포된 상태.

## 5. 디자인 규칙 (반드시 지킬 것)

- **색은 바꾸지 않음**: 사용자가 「색감을 바꾸자」고 말하기 전까지는, 어떤 레퍼런스 이미지를 받아도 **배치 · 분위기만** 참고하고 색은 아래 팔레트를 유지 (레퍼런스의 테라코타 · 초록 등 → 네이비 · 버터 · 하늘로 대응).
- **색**: tokens.css 의 공식 팔레트만 사용 — Cloud Puff `#FFF7D6`(배경), Buttercup Sky `#FFF2B2`, Sunwashed `#FFE08A`, Dewy Blue `#A8C6E7`, Morning Breeze `#7FA8D6`, Navy `#1F3A5F`(제목·테두리·버튼), 본문 `#2A3A50`. 핑크·하트 장식 금지.
- **글꼴**: 사이트 전체 **Paperlogy 하나**. 굵기는 `var(--fw-1)`~`var(--fw-9)` 토큰만 사용.
  - **유일한 예외**: 홈 표지의 두 사람 이름 — `--font-names`(Cormorant Garamond 500, 대문자) + `--font-script`(Great Vibes, 「and」). 사용자 요청(청첩장 느낌). 다른 곳에 쓰지 말 것.
  - 추가 예외(사용자 요청 2026-11-29): 전체개요의 D-day — 숫자 `--font-dday`(Cormorant Garamond), 「여행까지」 글자 `--font-date`. 다른 곳에 쓰지 말 것.
  - 추가 예외(사용자 요청 2026-11-29): 일별 일정 카드의 시간 — `--font-time`(Gowun Batang 700). 다른 곳에 쓰지 말 것.
  - **볼드를 덧씌우지 않음** (서체 자체가 두꺼움). 글자에는 최대 `--fw-6`, 보통 3(본문)·4(제목·버튼)·2(큰 숫자).
  - 기울임(italic) 금지 — Paperlogy 에 기울임꼴이 없음. `font-synthesis: none` 유지.
- **분위기**: 크림 배경 + 가는 네이비 + 차분한 「Calm」 UI (calm.css) — 딱딱한 테두리 대신 아이보리 면 · 큰 둥근 모서리(22px) · 흐린 그림자, 알약형 버튼/입력, 채워지는 탭, 토글 스위치. 새 컴포넌트는 `.calm-card`, `.icon-btn`, `.seg`, `.switch`, `.input--pill` 을 재사용. 스트라이프 · 스캘럽 · 반짝이 · 선 일러스트는 **주요 영역에만 절제해서**.
- **PC 우선 개발** — 앱 전체 PC 버전 완성까지 데스크톱 UI·UX 설계·최적화와 PC 검증을 우선합니다. 모바일 설계·반응형 최적화·테스트는 이후 별도 단계에서 진행합니다. 기존 모바일 대응 코드는 유지합니다. **예외(사용자 요청 2026-11-30): 조안코안만 아이폰 최적화** — `knit-mobile.css` · `knit-mobile.js` 에서만, 다른 메뉴에 영향을 주는 규칙을 넣지 말 것. 조안코안 사진등록(`photo-box.css`)도 PC · 모바일을 함께 만듦. **카페탐방도 모바일 최적화(사용자 요청 2026-12-01)** — `cafe-mobile.css` 에서만, 같은 규칙. **여행계획도 모바일 최적화(사용자 요청 2026-12-05)** — `trip-mobile.css` 에서만(여행 화면 `.hm` · 여행 화면에서 연 팝업), 같은 규칙. 폰에서 하루 일정 카드는 세로 목록이라 `honeymoon.js` 의 끌어서 정렬이 세로 방향도 인식함 — 가로 전용으로 되돌리지 말 것.

- **접속 화면 예외 (사용자 요청 2026-12-05)**: 파리 빈티지 전용 팔레트와 세리프·캘리그래피는 접속 화면에 적용. PC·모바일 배경과 레이아웃을 각각 사용하고 기존 Google 인증과 서버 권한 검증을 유지. 접속 화면의 브랜드는 사람 이름과 MÉMOIRE를 실제 텍스트로 렌더링.

- **장식 그림은 사용자가 만든 이미지를 씀**: 꽃 · 테이프 같은 그림 장식을 SVG 로 직접 그리지 말 것 (사용자 평가: 「형편없다」).
  `assets/img/decor/` 의 그림을 쓰고, 새 그림이 필요하면 사용자에게 요청(사용자가 ChatGPT 로 만들어 옴). 현재: `flora-bouquet.webp`(홈 사진 옆 꽃다발 + 테이프).

## 5-1. 모션 규칙 (모든 화면 · 새 메뉴 공통, 사용자 요청 2026-11-29)

- 목표: 애니메이션이 눈에 띄는 사이트가 아니라 **화면의 변화가 이어지는** 사이트. 바뀌지 않은 요소는 움직이지 않고, 조작은 바로 되며(전환을 기다리게 하지 않음), 마지막에 고른 화면이 항상 이긴다.
- 시간 · 곡선 · 거리는 tokens.css 의 `--motion-*` 만 사용 (JS 는 `JJ.motion.ms("popup")`). 화면 파일에 숫자를 새로 적지 않음.
- **라우터로 다시 그리는 화면은 할 일이 없음** — `JJ.router.render()` 가 `JJ.motion.swap` 을 거쳐 이전 · 새 화면을 비교하고 바뀐 것만 움직임(FLIP · 등장/퇴장 · 선택 배경 · 버튼 너비 · 높이와 푸터).
- 화면 안의 일부를 직접 다시 그리면 `JJ.motion.swap(요소, () => { 요소.innerHTML = … })`, `hidden` 으로 열고 닫으면 `JJ.motion.resize(부모, () => { … })` 로 감쌈.
- 선택된 항목은 `is-active` / `is-on` / `is-selected` 또는 `aria-current` · `aria-selected` · `aria-pressed="true"` 로 표시하면 배경이 저절로 미끄러짐. 선택 배경을 가상 요소로 그리면 motion.js 의 `MARKS` 에 한 줄 추가.
- 카드 · 줄에는 `data-…="아이디"` 를 붙여 같은 항목임을 알 수 있게 함 (재배치 · 추가 · 삭제가 자연스러워짐).
- 팝업은 `<dialog>`, 접기는 `<details>` 를 쓰면 공통 전환이 적용됨. 화면별 팝업 애니메이션 · `.view` 페이드를 따로 만들지 않음.
- 금지: `transition: all`, 바운스 · 회전 · 큰 확대/축소, 전환 때문에 스크롤을 옮기는 것. `prefers-reduced-motion` 이면 전환 없음(엔진이 처리).

## 6. 배포

- **사이트**: `main` 에 푸시하면 1~2분 뒤 GitHub Pages 에 자동 반영.
- **Apps Script 서버** (`apps-script/Code.gs`): GitHub 에 올려도 **자동 반영되지 않습니다.**
  script.google.com 의 「Record JJ 서버」 프로젝트 편집기에 변경분을 반영 → 저장 →
  **배포 → 배포 관리 → ✏️ 수정 → 버전: 새 버전 → 배포** (새 배포를 만들면 URL 이 바뀌므로 금지).
  편집기 안의 `CONFIG`(실제 `CLIENT_ID`, `ALLOWED_EMAILS`)는 **절대 덮어쓰지 말 것.**
- **비밀 정보**: 실제 허용 이메일은 Apps Script 안에만 둡니다. 저장소의 Code.gs 는 예시 값 유지. 클라이언트 secret 은 어디에도 넣지 않음.

## 7. 현재 상태 (2026-11-28 기준)

완료: 디자인 시스템(Riviera) · Paperlogy · 추억/타임라인/앨범/이야기 · 기록하기(사진 드라이브 업로드) · 구글 로그인 · 관리자 › D-Day 관리 · 여행 계획
- **헤더 (2026-11-28 v5)**: 왼쪽 **로고 그림** `assets/img/brand/logo-junho-joan.webp`(사용자 제공 필기체 Junho & Joan · OUR LITTLE ARCHIVE, 투명 배경 — 글자로 다시 만들지 말 것, assets/img/brand/README.md), 가운데 한 줄 메뉴(홈 · 일정 · **추억 ▾**(우리의 추억 · 타임라인 · 앨범 드롭다운, `app.js`) · 우리의 이야기 · 여행 계획), 오른쪽 관리자 톱니 · **작은 프로필**(로그인 후에만: 동그라미 첫 글자 + 구글 계정 이름 + ▾ → 드롭다운에 이름 · 이메일 · 로그아웃, `index.html` 의 `#profile` · app.js · components.css). 헤더의 「기록하기」 버튼은 사용자 요청으로 삭제(2026-11-28) — 추억 추가는 「우리의 추억」 화면 머리의 「추억 기록하기」 버튼과 떠 있는 + 버튼. **JJ 스캘럽 배지(모노그램)는 사용자 요청으로 전부 삭제 — 다시 넣지 말 것.** 로그인 화면은 파리 빈티지 사진 위 브랜드와 로그인 카드.
- **배지(Badge)** `JJ.ui.badge("groom"|"bride")` (components.js, CSS 는 components.css 「배지」 · 클래스 `.role-badge` — decor.css 의 옛 `.badge` 와 이름이 겹치지 않게): 헤더 프로필의 동그라미 대신 신랑(딥 네이비 · 아이보리 글자) / 신부(블러시 핑크 · 로즈 와인 글자) 장식 프레임. 계정 이름에 `config.people[0]` 이 있으면 신랑, `[1]` 이면 신부. 2:1, PC 68×34 · 모바일 56×28, 글자는 Noto Serif KR(배지 전용 예외). **신부 배지의 핑크는 사용자가 지정한 예외** — 다른 곳에는 쓰지 말 것. 새 종류는 `BADGES` 에 한 줄 + `.role-badge--종류` 색 변수 3개.
- **HOME = 영역별로 넘겨 보는 화면 (사용자 요청 2026-12-05)**: `views/home.js` · `home-deck.css`. 긴 스크롤 대신 한 화면 = 한 영역 — ① 표지 ② 우리의 날들(D+ · 다음 100일 · 주년 + 이번 주 일정) ③ 최근 추억 3개. (④ 둘러보기 — 메뉴 바로가기는 사용자 요청으로 뺌 2026-12-05, 다시 넣지 말 것.) 휠 · 트랙패드 한 번 = 한 영역, 키보드 ↑↓ · PageUp/Down · Space · Home/End, 휴대폰은 `html.is-home-deck` 의 스크롤 스냅, 오른쪽 점 메뉴 · 아래 화살표. 영역이 화면보다 길면 그 끝까지 평소처럼 스크롤한 뒤 넘어감. 다시 긴 스크롤 한 장으로 되돌리지 말 것. 예전 표지 안의 「이번 주 일정 알림」(닫기 ×)은 ② 영역으로 옮김.
- **표지(①) 감성 손질 (사용자 요청 2026-12-05, v3.2)**: 「HOME · 우리의 공간」 페이지 머리 대신 작은 머리글 OUR LITTLE ARCHIVE → 큰 이름 JUNHO / and / JOAN(PC 세 줄 · 모바일 가운데 한 줄) → 날짜 · D+ → 한 줄 글 → 밑줄 링크 + 둥근 +. 사진 뒤 옅은 햇살, 영역에 들어오면 글 · 카드가 차례로 살며시 나타남(`data-reveal`, 토큰 시간만). 모바일은 탭바 아래 · 뒤로 다음 영역이 비치지 않게 바닥을 바탕색으로 덮고, 영역 높이에 아이폰 홈 화면 앱의 위쪽 안전 영역을 넣음.
- **표지(①) 구성**: 이름은 사용자가 준 레퍼런스(EMMA / and / JULIAN) 구성 — 왼쪽 정렬 큰 대문자 세리프 JUNHO / 가는 필기체 and(살짝 안쪽, 네이비) / JOAN → 짧은 가로선(40px) → 「APRIL 8, 2023 · D+」 작은 대문자. 모든 화면 크기에서 같은 구성.
  데스크톱/태블릿은 `hero3`(왼쪽 이름 · 소개 · 알약 버튼 + 둥근 + · 이번 주 일정 알림 | 오른쪽 대표 사진 영역, CSS 는 riviera.css 의 「홈 표지 v5」). 모바일(≤640)은 대표 사진 영역(화면 너비에 맞춤) → 이름 블록 → 소개 → 버튼 → 알림.
- **대표 사진 영역 = 독립 컴포넌트 `JJ.ui.heroPhoto({ memory | src, href, label, focus, ratio, decor })`** (components.js, CSS 는 components.css 「대표 사진 영역」).
  **사진 비중은 크게** (사용자 요청 2026-11-28): 데스크톱은 글:사진 = 0.78fr : 1.22fr, 사진 영역 너비는 `min(100%, 720px, 100svh - 헤더 - 90px)` 라 첫 화면 높이 안에 들어옴. 태블릿 600px, 모바일 화면 너비 전체.
  레이어: ① 비대칭 아치 배경(`--hp-frame`, 팔레트 Sunwashed) ② 위가 둥근 아치 사진 ③ 꽃다발 + 테이프 그림 `flora-bouquet.webp`(사진 왼쪽 경계를 감쌈) ④ 오른쪽 작은 색 점 3개. 사진과 꽃 그림은 합성하지 않고 따로 둠 → 사진을 바꿔도 배치 유지.
  `focus`(예: `"50% 30%"`, 없으면 추억의 `coverFocus`)로 크롭 위치를 정해 얼굴이 잘리지 않게. 꽃은 사진 왼쪽 가장자리만 살짝 덮으므로(꽃송이는 사진 바깥) 얼굴은 가운데 위쪽에 오게 고르면 됨.
  앞으로 「대표 사진 고르기」(관리자)를 만들면 선택한 추억 id + `coverFocus` 를 저장해 이 컴포넌트에 넘기면 됨 (아직 없음 — 지금은 `featured` 추억). 홈에서는 푸터도 숨김(`views/home.js` 의 mount). 이름은 `config.js` 의 `peopleEn`.
  홈 탭 제목은 `fullTitle: true` 로 사이트 이름(Record JJ)을 붙이지 않음.
- **여행 계획**: 탑승권 카드, 준비물 체크리스트, 상세 계획 `plan`(일정 · 예상 예산 합계 · 짐 목록). 서버는 `settings` 응답에 `tripPlanVersion: 1` 을 주고, 클라이언트는 이를 확인한 뒤에만 `plan` 을 드라이브에 저장.

- **여행 종류 (2026-11-30)**: 신혼 · 해외 · 국내여행은 `views/honeymoon.js` 한 화면(`KIND`, id 앞부분으로 구분). 국내만 다른 점은 `isKR()` 에서 — 지역은 `kr-regions.js`(시 · 도 → 시 · 군 · 구). 예전 여행 목록(`JJ.trips`)은 지우지 말 것(`list=old` · 「가져오기」).
- **여행 계획 › 맛집탐방 (2026-11-29)**: `views/food.js` · `food.css`. 데이터는 `JJ.travel` 의 `food`(맛집 한 곳) · `foodVotes`(사람마다 한 건, id `맛집id--p0/p1`), 일정 · 경비는 `foodId` 로만 연결(중복 집계 금지). 서버 `travelVersion: 3` 부터 드라이브 저장. 지도 · 검색은 Google Maps(`maps.js` 의 google 어댑터 · `gplaces.js`). Place ID 만 저장하고 별점 · 리뷰 · 사진 · 소개는 저장하지 않음(좌표는 30일) · 만들어 내지 않음. **화면은 「개요 / 맛집 검색 / 가고 싶은 맛집 / 가고 싶은 카페」 네 탭 — 검색 말고는 자체 데이터만, Google 은 사용자가 검색을 실행할 때만 호출(지도도 첫 검색 때)**. 모든 Google 요청은 `JJ.gplaces.reserve` 로 서버(`gmapsUse`, gmapsVersion 1)에서 예약한 뒤에만. 한도 · 키 설정은 `구글지도_설정_안내.md`. 전체 이름은 `config.peopleFull`.
- **여행 계획 메뉴 (2026-11-30)**: 세 줄 메뉴(`.hm-nav`)는 PC 에서 고정하지 않음 — 다시 sticky 로 만들지 말 것. 지나간 뒤 위로 올리면 `trip-nav.js` 의 한 줄 메뉴(48px)만 나타남. 여행 계획 안에서 위쪽에 고정하는 요소는 `top: calc(var(--header-h) + var(--trip-slim, 0px))` 를 기준으로.
- **여행장소 화면 (2026-11-30)**: 여행지 찾기 → 일정 바 → 선택한 여행지(왼쪽 도시 정보 31 : 오른쪽 관광지 앨범 69) → 추천 관광지, 모두 전체 너비(`places.css`). 도시 한 칸 높이는 `--stop-h`(244px)로 고정 — 관광지 개수에 따라 길어지게 하거나 안에 세로 스크롤을 만들지 말 것(5개 × 2줄, 넘치면 쪽 넘기기). 좌우 분할로 되돌리지 말 것. 왼쪽 패널은 순서 이동 바 · 도시 정보 · 날짜(Paperlogy) · 삭제만 — 숙박 일수의 표시 · 조절은 일정 바에서만(패널에 다시 넣지 말 것, 2026-12-01 사용자 요청).
- **여행장소 › 추천 관광지 (2026-11-30)**: 일본은 `assets/data/spots/도시.json`, 국내는 `kr-시도.json`(줄 끝 숫자 = `kr-regions.js` 의 시 · 군 · 구 순서 — 순서를 바꾸지 말 것), 도시를 고를 때 한 번 읽음. 다른 나라는 `spots.js` 안. id 는 Wikidata 번호(없으면 `osm-번호`), 사진은 Wikimedia Commons(저작자 · 라이선스 표시). 화면의 공개 데이터 호출은 「추가 탐색」 · 이름 검색을 누를 때만(자료 10곳 미만인 일본 도시는 처음 한 번) — Wikivoyage · Wikidata · Commons · Nominatim, 키 · 결제 없음. 찾은 곳은 `JJ.travel` 의 `spots`(서버 travelVersion 4)에 쌓아 재사용. 도시를 늘릴 때는 실제 장소 · 사진 · 라이선스를 확인해 같은 모양으로 추가(지어내지 말 것). 등록한 관광지는 `places` 의 `source: "spot"`(id `sp-도시id-관광지id`). 프랑스 · 스위스는 `fr-도시.json` · `ch-도시.json`(2026-11-30, 일본과 같은 모양 · 현지어 이름).
- **예산관리 › 공동 잔액 (2026-12-04)**: `views/budget-fund.js`(`JJ.hmFund`) · `budget-fund.css`. 환불금을 서로 돌려주지 않고 여행 공동자금으로 모아 다음 결제에 씀. 거래(환불 · 사용 · 보관자 변경 · 조정)를 여행의 `fund` 항목에 한 건씩(서버 `travelVersion: 5`), **잔액 · 정산은 저장하지 않고 계산**. 지출 = 결제 − 완료된 환불, 공동 잔액 사용분은 지출에 그대로(재원만 나눔). 정산상 귀속은 원본 결제의 재원(결제자 `payer`) 비율 그대로 — 50:50 이나 보관자 전액으로 가정하지 말 것, 근거 없는 금액은 「미정」. 화면: 개요의 공동 잔액 띠 · 경비 계획 왼쪽 요약 → 내역 · 결제자별 정산 창, 결제 상태 메뉴의 「환불 처리」 · 「결제 정보 · 공동 잔액」.
- **예산관리 › 지출 분담 (2026-12-05)**: `views/budget-split.js`(`JJ.hmSplit`) · `budget-split.css`, 예산관리 세 번째 탭(`sub=split`). 예산 줄(경비 계획의 세부항목 · 경비에 넣은 준비물)마다 준호 · 조안 부담을 정함 — 예산 항목을 따로 등록하지 않음. 여행의 `split` 항목에 줄 하나 = 기록 하나(id `sp-줄id`, 서버 `travelVersion: 6`), 기록이 없으면 미배분. 방식: 전액(예산 변경을 따름) · 50:50 · 직접 비율(비율 유지) · 직접 금액(정할 때 예산 `base` 저장, 예산이 바뀌면 고치지 않고 「재확인」). 준호 = 반올림, 조안 = 예산 − 준호(합계 오차 없음). 분담 기준은 경비 계획의 예상 경비(완료된 환불을 뺀 금액). 실제 부담은 공동 잔액 정산의 「지출 부담 + 공동 잔액 몫」을 그대로 씀 — 공동 · 미정 결제자 · 준비물 구입은 「귀속 미정」으로 따로, 임의로 나누지 말 것. 합계는 저장하지 않고 계산. 사람 색은 준호 Dewy Blue · 조안 Sunwashed.
- **카페탐방(#cafes, 2026-11-29)**: `cafes.js`(저장소 `JJ.cafes`) · `views/cafes.js` · `cafes.css`. 카페 · 방문(visits) · 평가(reviews, 사람마다 한 건)를 나눠 드라이브 `cafes.json` 에 저장(서버 `cafeGet` / `cafeBulk`, `cafeVersion: 1`). 카페 정보는 한 번만 두고 방문은 `cafeId` 로 연결. 예시 데이터를 넣지 말 것.
- **카페탐방 개선(2026-11-30)**: 하위 메뉴는 전체개요 · 카페 찾기 · 가보고 싶은 카페 · 방문 기록 · 카페 지도. 화면 조각은 `views/cafe-find.js` · `cafe-map.js` · `cafe-home.js`, 규칙은 `cafe-quest.js`(지역 · 유형 · 레벨 · 챌린지 — 줄을 고치면 바뀜). 가보고 싶은 카페 = `wish` 인 카페(방문해도 남음), 「목록에서 삭제」는 방문 기록이 있으면 `wish` 만 끔. 성취(달성률 · 레벨 · 배지)는 저장하지 않고 계산, 처음 달성한 날만 `marks`(서버 `cafeVersion: 2`). 검색은 `JJ.cafeSearch` — 네이버 지역 검색(NAVER API HUB · 네이버 클라우드 플랫폼, 개발자센터 발급은 2026-07-31 종료 · 서버 `cafeSearch`, 키는 스크립트 속성 · `카페검색_설정_안내.md`) 또는 무료 대안(OpenStreetMap), 검색 버튼을 누를 때만. 지도는 시 · 도 경계 SVG(`kr-map-data.js`, 통계청 원본 — 손으로 그리지 말 것), 유명 카페는 `assets/data/cafes/`(확인된 자료만 · 지어내지 말 것). 세이지 · 골드 · 라벤더 · 브론즈 색은 사용자 요청으로 이 메뉴에서만. 유형 그림은 `assets/img/menu/` 의 사용자 수채화(없는 유형은 기본 커피). **카페 찾기(2026-12-01)**: 지역 · 검색어는 모두 선택 사항(전국이면 검색어에 지역명을 넣지 않음), 지역 순서는 사용자 지정(전국 · 경남 · 부산 · 울산 · 경북 · 대구 · 다른 지역, 경남은 창원시부터 — 행정구역 순서로 되돌리지 말 것), 추천 검색어는 검색창에 넣어 주기만. 검색 실패는 「결과 없음」과 구분해 안내. 카페 지도는 「탐험 지도 / 네이버 지도」 전환 — 네이버 지도 보기의 표식은 가보고 싶은 카페 머스터드 · 방문한 카페 네이비(사용자 지정).
- **카페 찾기 › 지역 추천 카페(2026-12-01)**: `views/cafe-reco.js` — 경남을 고르면 아래에 추천 카페 카드(여행장소 추천 관광지와 같은 `pl-*` 카드, 「+ 추가」는 바로 가보고 싶은 카페). 자료는 `assets/data/cafes/famous-gyeongnam.json`(한국관광공사 소개 카페 256곳, 카페 지도와 같은 파일) — 확인된 내용만, 소개 글을 그대로 옮기지 말 것.
- **맛집탐방(#eats, 2026-12-05)**: 평소 맛집 — 여행계획 › 맛집탐방(`JJ.travel` food)과 다른 저장소. `eats.js`(`JJ.eats`) · `views/eats.js` · `eats.css`. 맛집(places) · 방문(visits) · 사람별 평가(reviews, id `방문id--p0|p1`)를 드라이브 `eats.json`(서버 `eatGet` / `eatBulk`). 지원 여부는 settings 값이 아니라 `eatGet` 응답으로 판단, 연결은 `jj:auth` 에서 스스로(cloud.js 수정 없음). 통계는 계산만, 예시 데이터 넣지 말 것. 검색은 카페탐방의 서버 `cafeSearch`(같은 한도)를 검색 버튼을 누를 때만.
- **지도 (2026-11-29)**: 화면은 `JJ.maps`(maps.js) 어댑터만 사용 — 카페탐방 · 국내 여행은 네이버, 맛집탐방은 국내외 모두 Google. 네이버는 독립 상품 Maps 의 `ncpKeyId`(공개 Client ID, `maps-config.js`). Client Secret 은 저장소에 넣지 말 것. 설정 · 한도는 `네이버지도_설정_안내.md`. 지도 상자에는 `jj-map` 클래스(모션 엔진이 안을 비교하지 않음). 유료 활성화는 사용자 승인 후.
- **조안코안(#knit, 2026-11-29)**: `knit.js`(저장소 `JJ.knit`) · `views/knit.js` · `knit.css`. 작품 하나의 기록이 제작 중(`status: wip`) → 완성(`done`, 없으면 완성)으로 이어짐 — 완성할 때 새로 만들지 않고 `JJ.knit.commit` 으로 저장이 끝난 뒤에만 바꿈. 진행률 · 작업 시간 없음, 제작 기간은 한국 날짜 차이(`JJ.knit.span`). 전체개요는 보기 전용. 양식 조각은 `views/knit-parts.js`(작성 중 닫기 확인 `confirmLeave` · 바늘 · 참고 사진), 이동 전 확인은 `JJ.router.hold`. 오류 안내는 붉은 글자 대신 `JJ.knitParts.notice`(화면 가운데 알림). 시작일 `""` = 날짜 미상. 팝업의 영역 제목은 `kn-h`, 주요 항목명은 `kn-lab`(사용자 지정 600 굵기 · #1D3656 — 조안코안 팝업에서만). 날짜 칸은 그냥 `<input type="date">` 로 쓰면 팝업이 아이폰용으로 바꿔 줌. 모바일의 바늘 · 도안 고르기는 `knit-pick.js`(선택 화면), PC 는 검색 추천 목록. 도안 연계 참고 사진은 복사하지 않고 `patterns.cover`(없으면 첫 쪽)를 보여 줌. 작품(works) · 종류(cats, 기본 7개에서 바꾼 것만)를 드라이브 `knit.json` 에 저장(서버 `knitGet` / `knitBulk`, `knitVersion: 3`). 통계는 저장하지 않고 작품에서 계산. 베이지 · 세이지 보조 색은 사용자 요청으로 이 메뉴에서만. 예시 데이터를 넣지 말 것.
- **조안코안 › 전체개요 · 반복 제작(2026-12-01)**: `views/knit-home.js`(`JJ.knitHome`) · `knit-home.css`. 현황은 「지금까지 완성」「제작 중」 둘만, 월별 차트 · 평균을 다시 넣지 말 것. 장식은 사용자 시안에서 딴 `assets/img/knit/deco/`(그 폴더 README), 하트 · 코랄 · 레이스는 사용자 요청으로 이 화면에서만. 같은 작품 묶음은 `groupId` > `again` > 자기 id 로 계산(`JJ.knit.groupKey`), 이름으로 자동으로 묶지 말 것. 예전 ×n 배지는 사용자 요청(2026-12-04)으로 「n개 완성」(묶음 수량 합계)으로 바꿈 — ×n · 등급 이름 · 레벨 · 순위를 다시 넣지 말 것.
- **조안코안 › 완성 작품 컬렉션(2026-12-04)**: `views/knit-collect.js`(`JJ.knitCollect`) · `knit-collect.css` · 장식 `assets/img/knit/bloom/`(사용자 시안에서 딴 그림 — 그 폴더 README). 완성 작품 화면은 같은 작품 묶음 하나가 카드 하나(반복 · 추가 제작해도 카드가 늘지 않음). 등록 순서는 작품 → 대표 사진 → 제작 수량(0에서 시작, 0이면 목적 칸 없음 · 1이면 목적 하나 · 2 이상이면 목적별 배정 — 덜 · 더 배정하면 저장 막음, 수량을 바꿔도 배정을 저절로 지우지 않음). 기록 필드: `alloc {me, gift, junho}`(목적별 수량, 없으면 `purpose` 하나에 전부 — 옛 기록 호환), `purpose`(가장 많은 목적, 호환용), `gift.n`(실제로 전한 수량 — 선물용 수량과 따로), `run: true`(상세의 「추가 제작」으로 만든 기록: 대표 사진 · 작품 정보를 그대로 쓰고 `groupId` 로 묶음), `fav`(좋아하는 작품, 묶음의 모든 기록에). 합계 · 단계는 저장하지 않고 계산(`JJ.knit.sumAlloc` · `bloomOf`, 기준 `BLOOM = [1, 3, 5, 10]` 한 줄). 카드 문구는 「n개 완성」, 「세 번의 정성」 같은 문구는 축하 · 상세에서만. 블러시 · 라벤더 파스텔은 사용자 요청으로 이 컬렉션에서만. 서버 변경 없음.
- **조안코안 › 사진등록(#knit--photos, 2026-11-30)**: 사용자 요청으로 **조안코안 안에서만** 씀(상위 메뉴 · 다른 메뉴에 넣지 말 것, 예전 이름 「사진저장」). `photo-box.js`(저장소 `JJ.photoBox`) · `views/photos.js` · `views/photo-pick.js` · `photo-box.css`. 드라이브 `photobox.json` + photos/(원본 · 화면용 · 목록용), 서버 `photoBoxVersion: 1`. 기록은 파일을 복사하지 않고 `JJ.photoBox.ref` 를 그대로 저장. 쓰임은 저장하지 말고 `addSource` 로 실제 기록에서 찾음. 파일을 지우는 코드는 반드시 `trashFiles_` 를 거칠 것(보관함 원본 보호). 조안코안의 사진 칸에는 `JJ.photoPick.bar` · `open`.
- **조안코안 › 작품기록 · 뜨개 챌린지(#knit--challenges, 2026-11-30)**: `views/knit-challenges.js` · `knit-challenge.css` · `knit-art.js`. 제작 일지(journals) · 챌린지(challenges) · 기록(records)은 서버 `knitVersion: 4`. 달성 현황은 저장하지 않고 `JJ.knit.progress` 로 계산. 작품과 함께 등록한 기록은 연결(`lk-챌린지-작품`)만 두고 작품이 원본 — 복사해서 두 번 세지 말 것. 작품 수는 묶음 수량(`qty`)까지 셈. 순위 · 출석 · 불이익 없음. 그림은 사용자 제공(`assets/img/knit/README.md`), 없는 종류는 뜨개 스와치.
- **조안코안 › 도안 보기(#knit--patterns, 2026-11-29)**: `knit-doc.js`(파일 · PDF.js · 정리본 · AI) · `views/knit-patterns.js` · `knit-patterns.css`. 도안(patterns) · 정리본(notes) · 사용자 메모(memos) · 단수/마지막 쪽(marks)을 따로 저장(`knitVersion: 2`). 사용자가 고친 정리본은 다시 생성해도 덮어쓰지 않음(`draft`). AI 는 서버 `knitAi` 가 Gemini **무료 등급**만 부름 — 키는 스크립트 속성 `GEMINI_API_KEY`(저장소 · 화면 금지), 결제 연결은 사용자 승인 후(`도안AI_설정_안내.md`). 가짜 분석 결과를 만들지 말 것.
- **상단 메뉴 (2026-11-29, 사용자 요청)**: HOME · 일정관리 · 우리의 이야기 · 가족일기 · 마지 · 카페탐방 · 여행 계획 · 결혼준비 · 조안코안 · 관리자 (글자만). 「추억」 메뉴는 상단에서 삭제했지만 화면(#memories · #timeline · #albums)과 저장 데이터는 그대로 — 지우지 말 것. 톱니바퀴는 881px 미만에서만.
- **가족일기(#family, 2026-11-29)**: `family.js`(저장소 `JJ.family`) · `views/family.js` · `family.css`. 이야기(stories) · 분류(cats, 기본 6개에서 바꾼 것만)를 드라이브 `family.json` 에 저장(서버 `familyGet` / `familyBulk`, `familyVersion: 1`). 사진첩은 이야기의 사진을 모아 보여 줄 뿐 따로 저장하지 않음. 함께한 사람은 이름 그대로 저장, `family: "joan"` 은 어느 가족인지 표시(가족이 늘면 다른 값). 통계 · 예시 데이터를 넣지 말 것.
- **일기장(#diary, 2026-12-05)**: `diary.js`(저장소 `JJ.diary`) · `views/diary.js` · `diary.css`. 있었던 일을 하루 단위로 남기는 교환일기 — 같은 날 준호 · 조안이 각자 한 편(id `dy-날짜-p0/p1`, `who` 는 `config.people` 순서), 하루 페이지에 나란히. 하위 화면은 전체개요 · 달력(`calendar/2026-12`) · 모아보기 · 하루(`day/2026-12-05`). 기분 · 날씨 키는 저장되므로 이름만 바꿀 것. 통계(기록한 날 · 연속 기록)는 계산만, 사진 칸 · 확대는 가족일기의 `JJ.famKit`. 드라이브 `diary.json`(서버 `diaryGet` / `diaryBulk`, `diaryVersion: 1`). 예시 데이터를 넣지 말 것.
- **결혼준비(#wedding, 2026-11-29)**: 기본 화면만. 하위 기능은 사용자 설계 후에 — 임의로 만들지 말 것.
- **결혼준비(#wedding, 2026-12-04 사용자 요청으로 기획 · 구현)**: `wedding.js`(저장소 `JJ.wedding`) · `views/wedding.js` · `wedding.css`. 탭은 전체개요 · 할 일 · 예산 · 업체 · 하객(`#wedding--탭`). 드라이브 `wedding.json` { info(예식 정보 한 건), tasks, costs, vendors, guests } — 서버 `weddingGet` / `weddingBulk`, `weddingVersion: 1`. 합계 · 진행률 · D-day 는 저장하지 않고 계산. 시기 · 분류 · 결제자 등 고정 목록은 `wedding.js` 위쪽 한 줄씩. 기본 할 일(TEMPLATE)은 사용자가 「기본 할 일 넣기」를 누를 때만, 예시 데이터를 넣지 말 것. 업체를 「계약」+금액으로 저장하면 예산 줄 `wc-업체id` 에 계약 금액만 넣음. 하위 메뉴 · 버튼은 family.css 의 `.fam-*` 를 같이 씀.
- **일정관리 = 영역별로 넘겨 보는 화면 (사용자 요청 2026-12-05, v3.3)**: `views/schedule.js` · `sched-deck.css`. HOME 과 같은 공통 엔진 `JJ.deck`(assets/js/deck.js, 휠 한 번 = 한 영역 · 키보드 · 점 메뉴 · 모바일 스크롤 스냅). ① 달력 — 한 화면에 달력 전체(월간은 칸 높이가 화면에 맞춰짐) + 머리 한 줄(← 월 → · 월간/주간/목록 · 오늘 · + 일정) + 고른 날 미리보기 줄(누르면 ②) ② 고른 날 · 다가오는 일정 ③ 이번 달 한눈에(누구의 일정 몇 개, 계산만) · 일정 찾기(칸마다 이름표, 찾으면 ① 로 올라가 목록으로 · 「검색 중」 띠). 검색 · 필터를 달력 위로 되돌리지 말 것. 이 화면에서는 떠 있는 추억 기록 버튼(fab)을 숨김. **수채화 달력(사용자 요청 2026-12-05, v3.4)**: 격자선 없음 · 종이 위 옅은 하늘 · 버터 번짐 + 종이 결, 가는 숫자 가운데, 오늘 = 버터 물감 방울 · 고른 날 = 하늘 물감 방울(가장자리는 `#sd-wc` SVG 번짐 필터 — 그림이 아니라 효과), 일정 = 작은 물감 점(함께 골드 · 준호 블루 · 조안 로즈, PC 는 점 + 제목). 다시 굵은 격자 · 테두리 선택 표시로 되돌리지 말 것.
- **일정(#schedule)**: **월간이 기본**(주간은 탭으로 선택). 월간에서 날짜를 누르면 일정 있는 날은 달력 아래에 그날 세부 일정(`day=` 주소), 없는 날은 바로 등록 폼. 저장하면 그 날짜의 세부 일정으로 이동. 등록 · 수정 · 삭제, 누구의 일정(함께 / 준호 / 조안). 홈 표지 맨 위에 「11월 4주 일정」 같은 이번 주 알림(× 를 누르면 그 주 동안 숨김).
- **주의 (mount 정리)**: `#main`(root)은 화면이 바뀌어도 그대로라, `root.addEventListener` 로 붙인 이벤트는 mount 가 돌려주는 정리 함수에서 꼭 `removeEventListener` 할 것. 안 하면 다시 그릴 때마다 쌓여 한 번 눌러도 여러 번 처리됨 (일정 「두 번 눌러 삭제」가 한 번에 지워지던 버그, 여행 계획 항목이 여러 줄 추가되던 버그 — 2026-11-28 수정).
  두 사람이 동시에 써도 덮어쓰지 않도록 일정은 서버의 `eventSave` / `eventDelete` 로 **한 건씩** 저장 (`settings` 응답의 `eventsVersion: 1` 로 지원 여부 확인). 탭으로 돌아오면 최신 목록을 다시 불러옴.

**남은 일 (우선순위 순)**
1. ~~Apps Script 서버 배포~~ — **완료 (2026-11-28, 버전 6)**: 여행 계획 저장 + 일정(eventSave / eventDelete) 모두 반영. 앞으로 Code.gs 를 바꾸면 같은 방법(편집기 CONFIG 유지 → 기존 배포를 새 버전으로)으로 다시 배포.
2. **실제 로그인 후 확인 (준호 담당)** — 관리자 › D-Day 관리 · 여행 계획 · 일정에서 "구글 드라이브에 저장돼요"(초록 점) 표시, 두 사람 계정에서 같은 데이터가 보이는지.
3. 관리자 › **기본 정보**(이름 `peopleEn`/`people`, 소개 문구를 화면에서 수정·드라이브 저장) — 현재 「준비 중」.
4. 관리자 › 앨범 분류 · 데이터 백업 (준비 중), 기록 수정, 사진 크게 보기, 「우리의 이야기」 문장 편집.

## 8. 하지 말 것

- 로그인 잠금(cloud.js 의 gate) 우회 · 제거
- 예시 데이터(data.js, trips.js 의 sample)를 드라이브로 올리기
- Code.gs 에 실제 이메일 · ID 커밋
- 기술 스택 변경, 기존 동작 기능 임의 삭제

## 운영 사이트 검증 분담

- 운영 사이트에서 실제 계정으로 로그인한 뒤의 기능 검증은 준호가 직접 담당한다. AI는 운영 계정으로 로그인하거나 인증된 세션을 사용해 기능을 검증하지 않는다.
- AI는 빌드·배포 결과, 공개 응답, 로컬 미리보기와 모의 데이터 테스트를 확인한다. 로그인 후 검증은 준호 담당으로 표시한다.

## 작업자 구분 (Claude / ChatGPT) — 2026-11-28 사용자 요청

이 저장소는 **Claude** 와 **ChatGPT** 가 함께 작업합니다. 누가 한 작업인지 항상 구분되도록 아래를 지켜 주세요.

| 구분 | Claude | ChatGPT |
| --- | --- | --- |
| 브랜치 | `claude/작업명` | `chatgpt/작업명` (기존 `codex/…` 도 ChatGPT) |
| 커밋 메시지 첫 줄 | `[Claude] 내용` | `[ChatGPT] 내용` |
| PR 제목 · 라벨 | `[Claude] 제목` + 라벨 `by:claude` | `[ChatGPT] 제목` + 라벨 `by:chatgpt` |
| 인수인계 문서 | `handoff/HANDOFF_FROM_CLAUDE_YYYYMMDD_작업명.md` | `handoff/HANDOFF_FROM_CHATGPT_YYYYMMDD_작업명.md` |
| CHANGELOG 한 줄 | `날짜 · Claude · 브랜치 — 요약` | `날짜 · ChatGPT · 브랜치 — 요약` |

- 다른 AI 가 한 작업은 **임의로 되돌리거나 고치지 않습니다.** 고쳐야 할 문제가 보이면 사용자에게 먼저 알리고, 승인되면 자기 브랜치에서 고친 뒤 PR 에 「누구의 어떤 작업을 왜 고쳤는지」 적습니다.
- 다른 AI 의 작업을 이어받을 때는 인수인계 문서에 「원래 작업: ChatGPT(또는 Claude) · 커밋/PR」을 적습니다.
- 이 규칙 이전의 작업: Claude — PR #1 · #4 · #5 와 `claude/` 브랜치, 커밋의 `Co-Authored-By: Claude`. ChatGPT — PR #2 와 `codex/` · `chatgpt/` 브랜치. (PR #3 은 보관용 Gemini 초안)

## 멀티 AI 협업 · 배포 안정화 규칙 (2026-11-28)

**작업 전**
- `git fetch` 로 원격 최신 상태와 열린 PR · 브랜치(`claude/` · `chatgpt/` · `codex/` · `gemini/`)를 확인하고, **`WORK_STATUS.md` 에 작업 범위(기능 · 파일 · 기준 커밋)를 먼저 등록**한 뒤 시작합니다. 다른 AI 가 같은 파일 · 기능을 진행 중이면 사용자에게 알리고 기다립니다. (현황 문서만으로 충돌이 완전히 막힌다고 가정하지 않음)
- AI 별로 독립 브랜치 · 작업 폴더를 씁니다. 다른 AI 의 미완료 작업 · 변경사항을 지우거나 덮어쓰지 않습니다.

**병합**
- main 직접 push · 강제 push 금지. 모든 변경은 PR 로, 병합 직전 최신 main 을 반영해 충돌을 확인합니다.
- PR 은 **「Check」 워크플로(scripts/check.sh) 통과 후에만** 병합합니다 — JS · Apps Script 문법, index.html 참조 파일, 고친 JS/CSS 의 `?v=` 갱신, 워크플로 형식, 신혼여행 최초 자료 호환성, Code.gs 에 실제 이메일 · ID 없음.
- 기존 디자인 시스템 · 데이터 구조 · 기능 · cloud.js 보호 규칙을 유지합니다.

**배포 (일원화)**
- 운영 배포는 **`.github/workflows/deploy.yml`(Deploy Record Mémoire) 하나로만**. AI 별 배포 스크립트 · Apps Script 편집기 수동 배포 · 운영 서버 직접 수정 금지. 배포 워크플로 · 스크립트 변경은 **사용자 승인 후**.
- 서버 코드(`apps-script/Code.gs`)가 운영 중인 버전과 같으면 서버 단계는 건너뛰고 사이트만 배포합니다(운영 서버 정상 응답은 확인). 바뀌었으면 업로드 → **다시 받아 실제 반영 확인**(clasp 의 「already up to date」 메시지로 판단하지 않음) → 버전 생성 → 기존 배포 ID 에 적용 → 응답의 커밋 SHA 확인 → 사이트 배포. 서버가 실패하면 사이트는 배포하지 않고 이전 서버 버전으로 되돌립니다. 같은 시간에 배포가 겹치지 않고(concurrency), 진행 중 배포는 취소되지 않습니다.
- 성공한 배포는 `deploy-날짜-커밋` 태그와 실행 요약(Apps Script 버전)으로 남습니다. 복구는 Actions 에서 `ref`(마지막 정상 커밋) + `rollback_version` 으로 실행(DEPLOY.md). 사용자 데이터는 지우거나 초기화하지 않습니다.

**작업 후**
- `WORK_STATUS.md` 상태 갱신, `handoff/` 인수인계 문서(변경 파일 · 이유 · 검증 결과 · 미해결 사항), `CHANGELOG.md` 한 줄.
- 로그인 후 실제 동작 검증은 사용자가 직접 합니다(AI 는 로컬 `?preview` 와 공개 응답만 확인).
