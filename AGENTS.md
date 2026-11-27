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

## 6. 배포

- **사이트**: `main` 에 푸시하면 1~2분 뒤 GitHub Pages 에 자동 반영.
- **Apps Script 서버** (`apps-script/Code.gs`): GitHub 에 올려도 **자동 반영되지 않습니다.**
  script.google.com 의 「Record JJ 서버」 프로젝트 편집기에 변경분을 반영 → 저장 →
  **배포 → 배포 관리 → ✏️ 수정 → 버전: 새 버전 → 배포** (새 배포를 만들면 URL 이 바뀌므로 금지).
  편집기 안의 `CONFIG`(실제 `CLIENT_ID`, `ALLOWED_EMAILS`)는 **절대 덮어쓰지 말 것.**
- **비밀 정보**: 실제 허용 이메일은 Apps Script 안에만 둡니다. 저장소의 Code.gs 는 예시 값 유지. 클라이언트 secret 은 어디에도 넣지 않음.

## 7. 현재 상태 (2026-11-28 기준)

완료: 디자인 시스템(Riviera) · Paperlogy · 추억/타임라인/앨범/이야기 · 기록하기(사진 드라이브 업로드) · 구글 로그인 · 관리자 › D-Day 관리 · 여행 계획
- **홈은 표지만** (청첩장 구성): 모바일은 사진(꽉 차게) → 네이비 리본 → JUNHO / and / JOAN → ◇ 구분선 → APRIL 8, 2023 → D+ → 버튼 → 이번 주 일정 알림. 데스크톱은 글자(왼쪽) + 아치 사진 · 배지(오른쪽). 홈에서는 푸터도 숨김(`views/home.js` 의 mount). 이름은 `config.js` 의 `peopleEn`.
  홈 탭 제목은 `fullTitle: true` 로 사이트 이름(Record JJ)을 붙이지 않음.
- **여행 계획**: 탑승권 카드, 준비물 체크리스트, 상세 계획 `plan`(일정 · 예상 예산 합계 · 짐 목록). 서버는 `settings` 응답에 `tripPlanVersion: 1` 을 주고, 클라이언트는 이를 확인한 뒤에만 `plan` 을 드라이브에 저장.

- **일정(#schedule)**: 주간/월간 보기, 등록 · 수정 · 삭제, 누구의 일정(함께 / 준호 / 조안). 홈 표지 맨 위에 「11월 4주 일정」 같은 이번 주 알림(× 를 누르면 그 주 동안 숨김).
  두 사람이 동시에 써도 덮어쓰지 않도록 일정은 서버의 `eventSave` / `eventDelete` 로 **한 건씩** 저장 (`settings` 응답의 `eventsVersion: 1` 로 지원 여부 확인). 탭으로 돌아오면 최신 목록을 다시 불러옴.

**남은 일 (우선순위 순)**
1. **Apps Script 서버를 최신 Code.gs 로 배포** — 현재 배포된 서버(버전 4)에는 여행 계획 저장(`cleanTrips_`, `cleanTripPlan_`, `tripPlanVersion`)과 일정 저장(`eventSave`, `eventDelete`, `cleanEvents_`, `eventsVersion`)이 없습니다.
   그래서 지금 여행 계획과 일정은 각 기기에만 저장되고 화면에 그렇게 안내됩니다.
   편집기의 `CONFIG` 블록은 그대로 두고 나머지만 저장소 Code.gs 와 맞춘 뒤, 기존 배포를 「새 버전」으로 배포.
2. **실제 로그인 후 확인** — 관리자 › D-Day 관리와 여행 계획에서 "구글 드라이브에 저장돼요"(초록 점) 표시, 두 사람 계정에서 같은 데이터가 보이는지.
3. 관리자 › **기본 정보**(이름 `peopleEn`/`people`, 소개 문구를 화면에서 수정·드라이브 저장) — 현재 「준비 중」.
4. 관리자 › 앨범 분류 · 데이터 백업 (준비 중), 기록 수정, 사진 크게 보기, 「우리의 이야기」 문장 편집.

## 8. 하지 말 것

- 로그인 잠금(cloud.js 의 gate) 우회 · 제거
- 예시 데이터(data.js, trips.js 의 sample)를 드라이브로 올리기
- Code.gs 에 실제 이메일 · ID 커밋
- 기술 스택 변경, 기존 동작 기능 임의 삭제
