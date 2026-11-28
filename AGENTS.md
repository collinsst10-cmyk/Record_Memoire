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

## 5. 디자인 규칙 (반드시 지킬 것)

- **색은 바꾸지 않음**: 사용자가 「색감을 바꾸자」고 말하기 전까지는, 어떤 레퍼런스 이미지를 받아도 **배치 · 분위기만** 참고하고 색은 아래 팔레트를 유지 (레퍼런스의 테라코타 · 초록 등 → 네이비 · 버터 · 하늘로 대응).
- **색**: tokens.css 의 공식 팔레트만 사용 — Cloud Puff `#FFF7D6`(배경), Buttercup Sky `#FFF2B2`, Sunwashed `#FFE08A`, Dewy Blue `#A8C6E7`, Morning Breeze `#7FA8D6`, Navy `#1F3A5F`(제목·테두리·버튼), 본문 `#2A3A50`. 핑크·하트 장식 금지.
- **글꼴**: 사이트 전체 **Paperlogy 하나**. 굵기는 `var(--fw-1)`~`var(--fw-9)` 토큰만 사용.
  - **유일한 예외**: 홈 표지의 두 사람 이름 — `--font-names`(Cormorant Garamond 500, 대문자) + `--font-script`(Great Vibes, 「and」). 사용자 요청(청첩장 느낌). 다른 곳에 쓰지 말 것.
  - **볼드를 덧씌우지 않음** (서체 자체가 두꺼움). 글자에는 최대 `--fw-6`, 보통 3(본문)·4(제목·버튼)·2(큰 숫자).
  - 기울임(italic) 금지 — Paperlogy 에 기울임꼴이 없음. `font-synthesis: none` 유지.
- **분위기**: 크림 배경 + 가는 네이비 + 차분한 「Calm」 UI (calm.css) — 딱딱한 테두리 대신 아이보리 면 · 큰 둥근 모서리(22px) · 흐린 그림자, 알약형 버튼/입력, 채워지는 탭, 토글 스위치. 새 컴포넌트는 `.calm-card`, `.icon-btn`, `.seg`, `.switch`, `.input--pill` 을 재사용. 스트라이프 · 스캘럽 · 반짝이 · 선 일러스트는 **주요 영역에만 절제해서**.
- **모바일 최적화는 필수** — 모든 변경을 375 · 390 · 430 · 768 · 900 · 1280px 에서 확인:
  가로 스크롤 없음, 터치 영역 44px 이상, 장식이 글·사진을 가리지 않음. 880px 이하에서는 상단 메뉴 대신 **하단 탭바(7칸: 홈 · 일정 · 추억 · 타임라인 · 앨범 · 여행 · 이야기)**.

- **장식 그림은 사용자가 만든 이미지를 씀**: 꽃 · 테이프 같은 그림 장식을 SVG 로 직접 그리지 말 것 (사용자 평가: 「형편없다」).
  `assets/img/decor/` 의 그림을 쓰고, 새 그림이 필요하면 사용자에게 요청(사용자가 ChatGPT 로 만들어 옴). 현재: `flora-bouquet.webp`(홈 사진 옆 꽃다발 + 테이프).

## 6. 배포

- **사이트**: `main` 에 푸시하면 1~2분 뒤 GitHub Pages 에 자동 반영.
- **Apps Script 서버** (`apps-script/Code.gs`): GitHub 에 올려도 **자동 반영되지 않습니다.**
  script.google.com 의 「Record JJ 서버」 프로젝트 편집기에 변경분을 반영 → 저장 →
  **배포 → 배포 관리 → ✏️ 수정 → 버전: 새 버전 → 배포** (새 배포를 만들면 URL 이 바뀌므로 금지).
  편집기 안의 `CONFIG`(실제 `CLIENT_ID`, `ALLOWED_EMAILS`)는 **절대 덮어쓰지 말 것.**
- **비밀 정보**: 실제 허용 이메일은 Apps Script 안에만 둡니다. 저장소의 Code.gs 는 예시 값 유지. 클라이언트 secret 은 어디에도 넣지 않음.

## 7. 현재 상태 (2026-11-28 기준)

완료: 디자인 시스템(Riviera) · Paperlogy · 추억/타임라인/앨범/이야기 · 기록하기(사진 드라이브 업로드) · 구글 로그인 · 관리자 › D-Day 관리 · 여행 계획
- **헤더 (2026-11-28 v5)**: 왼쪽 **로고 그림** `assets/img/brand/logo-junho-joan.webp`(사용자 제공 필기체 Junho & Joan · OUR LITTLE ARCHIVE, 투명 배경 — 글자로 다시 만들지 말 것, assets/img/brand/README.md), 가운데 한 줄 메뉴(홈 · 일정 · **추억 ▾**(우리의 추억 · 타임라인 · 앨범 드롭다운, `app.js`) · 우리의 이야기 · 여행 계획), 오른쪽 관리자 톱니 · **작은 프로필**(로그인 후에만: 동그라미 첫 글자 + 구글 계정 이름 + ▾ → 드롭다운에 이름 · 이메일 · 로그아웃, `index.html` 의 `#profile` · app.js · components.css). 헤더의 「기록하기」 버튼은 사용자 요청으로 삭제(2026-11-28) — 추억 추가는 「우리의 추억」 화면 머리의 「추억 기록하기」 버튼과 떠 있는 + 버튼. **JJ 스캘럽 배지(모노그램)는 사용자 요청으로 전부 삭제 — 다시 넣지 말 것.** 로그인 화면은 두 하트 선 그림(`JJ.decor.heartsMark()`).
- **배지(Badge)** `JJ.ui.badge("groom"|"bride")` (components.js, CSS 는 components.css 「배지」 · 클래스 `.role-badge` — decor.css 의 옛 `.badge` 와 이름이 겹치지 않게): 헤더 프로필의 동그라미 대신 신랑(딥 네이비 · 아이보리 글자) / 신부(블러시 핑크 · 로즈 와인 글자) 장식 프레임. 계정 이름에 `config.people[0]` 이 있으면 신랑, `[1]` 이면 신부. 2:1, PC 68×34 · 모바일 56×28, 글자는 Noto Serif KR(배지 전용 예외). **신부 배지의 핑크는 사용자가 지정한 예외** — 다른 곳에는 쓰지 말 것. 새 종류는 `BADGES` 에 한 줄 + `.role-badge--종류` 색 변수 3개.
- **홈은 표지만**: 이름은 사용자가 준 레퍼런스(EMMA / and / JULIAN) 구성 — 왼쪽 정렬 큰 대문자 세리프 JUNHO / 가는 필기체 and(살짝 안쪽, 네이비) / JOAN → 짧은 가로선(40px) → 「APRIL 8, 2023 · D+」 작은 대문자. 모든 화면 크기에서 같은 구성.
  데스크톱/태블릿은 `hero3`(왼쪽 이름 · 소개 · 알약 버튼 + 둥근 + · 이번 주 일정 알림 | 오른쪽 대표 사진 영역, CSS 는 riviera.css 의 「홈 표지 v5」). 모바일(≤640)은 대표 사진 영역(화면 너비에 맞춤) → 이름 블록 → 소개 → 버튼 → 알림.
- **대표 사진 영역 = 독립 컴포넌트 `JJ.ui.heroPhoto({ memory | src, href, label, focus, ratio, decor })`** (components.js, CSS 는 components.css 「대표 사진 영역」).
  **사진 비중은 크게** (사용자 요청 2026-11-28): 데스크톱은 글:사진 = 0.78fr : 1.22fr, 사진 영역 너비는 `min(100%, 720px, 100svh - 헤더 - 90px)` 라 첫 화면 높이 안에 들어옴. 태블릿 600px, 모바일 화면 너비 전체.
  레이어: ① 비대칭 아치 배경(`--hp-frame`, 팔레트 Sunwashed) ② 위가 둥근 아치 사진 ③ 꽃다발 + 테이프 그림 `flora-bouquet.webp`(사진 왼쪽 경계를 감쌈) ④ 오른쪽 작은 색 점 3개. 사진과 꽃 그림은 합성하지 않고 따로 둠 → 사진을 바꿔도 배치 유지.
  `focus`(예: `"50% 30%"`, 없으면 추억의 `coverFocus`)로 크롭 위치를 정해 얼굴이 잘리지 않게. 꽃은 사진 왼쪽 가장자리만 살짝 덮으므로(꽃송이는 사진 바깥) 얼굴은 가운데 위쪽에 오게 고르면 됨.
  앞으로 「대표 사진 고르기」(관리자)를 만들면 선택한 추억 id + `coverFocus` 를 저장해 이 컴포넌트에 넘기면 됨 (아직 없음 — 지금은 `featured` 추억). 홈에서는 푸터도 숨김(`views/home.js` 의 mount). 이름은 `config.js` 의 `peopleEn`.
  홈 탭 제목은 `fullTitle: true` 로 사이트 이름(Record JJ)을 붙이지 않음.
- **여행 계획**: 탑승권 카드, 준비물 체크리스트, 상세 계획 `plan`(일정 · 예상 예산 합계 · 짐 목록). 서버는 `settings` 응답에 `tripPlanVersion: 1` 을 주고, 클라이언트는 이를 확인한 뒤에만 `plan` 을 드라이브에 저장.

- **일정(#schedule)**: **월간이 기본**(주간은 탭으로 선택). 월간에서 날짜를 누르면 일정 있는 날은 달력 아래에 그날 세부 일정(`day=` 주소), 없는 날은 바로 등록 폼. 저장하면 그 날짜의 세부 일정으로 이동. 등록 · 수정 · 삭제, 누구의 일정(함께 / 준호 / 조안). 홈 표지 맨 위에 「11월 4주 일정」 같은 이번 주 알림(× 를 누르면 그 주 동안 숨김).
- **주의 (mount 정리)**: `#main`(root)은 화면이 바뀌어도 그대로라, `root.addEventListener` 로 붙인 이벤트는 mount 가 돌려주는 정리 함수에서 꼭 `removeEventListener` 할 것. 안 하면 다시 그릴 때마다 쌓여 한 번 눌러도 여러 번 처리됨 (일정 「두 번 눌러 삭제」가 한 번에 지워지던 버그, 여행 계획 항목이 여러 줄 추가되던 버그 — 2026-11-28 수정).
  두 사람이 동시에 써도 덮어쓰지 않도록 일정은 서버의 `eventSave` / `eventDelete` 로 **한 건씩** 저장 (`settings` 응답의 `eventsVersion: 1` 로 지원 여부 확인). 탭으로 돌아오면 최신 목록을 다시 불러옴.

**남은 일 (우선순위 순)**
1. ~~Apps Script 서버 배포~~ — **완료 (2026-11-28, 버전 6)**: 여행 계획 저장 + 일정(eventSave / eventDelete) 모두 반영. 앞으로 Code.gs 를 바꾸면 같은 방법(편집기 CONFIG 유지 → 기존 배포를 새 버전으로)으로 다시 배포.
2. **실제 로그인 후 확인** — 관리자 › D-Day 관리 · 여행 계획 · 일정에서 "구글 드라이브에 저장돼요"(초록 점) 표시, 두 사람 계정에서 같은 데이터가 보이는지.
3. 관리자 › **기본 정보**(이름 `peopleEn`/`people`, 소개 문구를 화면에서 수정·드라이브 저장) — 현재 「준비 중」.
4. 관리자 › 앨범 분류 · 데이터 백업 (준비 중), 기록 수정, 사진 크게 보기, 「우리의 이야기」 문장 편집.

## 8. 하지 말 것

- 로그인 잠금(cloud.js 의 gate) 우회 · 제거
- 예시 데이터(data.js, trips.js 의 sample)를 드라이브로 올리기
- Code.gs 에 실제 이메일 · ID 커밋
- 기술 스택 변경, 기존 동작 기능 임의 삭제

## 9. ChatGPT·Claude·Gemini 공통 협업 규칙

- 이 파일을 공통 개발 지침의 정본으로 사용한다. 모든 AI는 작업 전에 이 파일, README.md, 최신 `handoff/` 기록을 확인한다. `CLAUDE.md`와 `GEMINI.md`는 이 파일을 불러온다. 자동 읽기를 지원하지 않는 환경에서는 저장소에서 직접 읽는다.
- 요청 범위에서 작업하고 기존 기능, 저장 데이터와 스키마, 인증 흐름을 보호한다. `assets/js/cloud.js`의 로그인 게이트와 기존 보호 규칙을 유지한다. 인증정보, 실제 허용 계정, 토큰, 개인 사진과 일기를 Git, Drive 공유 자료, 인계 문서 및 테스트에 포함하지 않는다.
- 기존 디자인 토큰, 팔레트, Paperlogy, 글자 굵기 제한과 승인된 예외를 따른다. 기능 수정 시 데스크톱과 모바일에서 기존 동작과 변경 동작을 확인한다. 375·390·430·768·900·1280px 및 기존 데스크톱 환경에서 레이아웃, 가로 넘침과 터치 동작을 검증하고 가상 데이터와 예시 사진을 사용한다. JS 수정 시 §4의 캐시 버전 규칙을 적용한다.
- GitHub의 최신 원격 `main`을 소스 정본으로 사용한다. 시작할 때 원격 상태를 확인하고 작업 트리의 미커밋 변경을 검사한다. 기존 변경은 보존하고 필요하면 별도 작업 트리를 사용한다. 최신 원격 `main`에서 `chatgpt/<작업명>`, `claude/<작업명>`, `gemini/<작업명>` 중 작업 AI에 해당하는 브랜치를 만든다.
- `main` 직접 커밋, 강제 푸시, 기존 변경의 임의 삭제와 덮어쓰기를 금지한다. 완료 후 최신 main과 PR 변경분을 비교하고 관련 검증을 실행한다. 충돌이나 실패가 있으면 자동 머지를 중단한다. 검증을 통과한 PR의 머지와 배포에는 사용자 권한과 저장소 정책을 적용한다.
- 인수인계는 [handoff 가이드](handoff/README.md)를 따른다. 완료한 작업은 [CHANGELOG.md](CHANGELOG.md)에 날짜, AI·브랜치, 주요 변경, 커밋 또는 변경을 식별하는 PR, 검증 및 배포 상태를 누적한다. 기록과 작업을 같은 커밋에 넣는 경우 본문에 커밋 제목과 기준 SHA를 적고, 확정된 PR이나 커밋 링크는 확인 후 덧붙일 수 있다.
- 배포는 현재 [DEPLOY.md](DEPLOY.md)와 `.github/workflows/deploy.yml`을 적용한다. 아래 배포 판단은 §6의 과거 설명보다 우선한다. 배포 대상 경로를 포함한 main 변경은 기존 Actions 결과에서 서버와 Pages 성공 여부를 확인한다. `apps-script/Code.gs` 변경 시 서버 재배포 필요 여부를 보고하고 운영 설정 보존 및 기존 배포 ID 갱신 절차를 따른다. 문서만 변경한 경우 현행 경로 필터에 따라 배포가 실행되지 않는다.
- 완료 보고에는 브랜치, 주요 변경 3줄, 검증·배포 결과, 추가 조치를 적는다. 권한이나 환경 때문에 수행하지 못한 확인은 명시한다.
