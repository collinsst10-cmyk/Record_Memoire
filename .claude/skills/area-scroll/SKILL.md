---
name: area-scroll
description: 「영역별 스크롤」「영역별로 나눠」라고 하면 읽는 규칙 — 화면을 한 화면 = 한 영역으로 나누는 방법(page-deck), 아이패드 · 휴대폰 높이, 튕김 방지, 확인 방법.
---

# 영역별 스크롤 (page-deck) 적용하기

사용자가 「영역별 스크롤」「영역별로 나눠 줘」「영역별 스크롤 방식으로」라고 하면 묻지 말고 바로 이 방식으로 바꿉니다.
(사용자 요청 2026-12-05 v3.16 · 2026-12-08 「영역별 스크롤 방식은 skill 처럼 저장해둬. 내가 말하면 바로 그 방식 적용하게」)

## 무엇
- 긴 스크롤 한 장 대신 **한 화면 = 한 영역**. PC 는 휠 한 번 = 한 영역 + 오른쪽 점 메뉴, 휴대폰 · 아이패드는 스크롤 스냅.
- 엔진은 이미 있음: `assets/js/deck.js`(JJ.deck) + `assets/js/page-deck.js`(JJ.pageDeck, 라우터가 그린 뒤 저절로 켬) + `assets/css/page-deck.css`. **새 엔진 · 새 스크롤 코드를 만들지 말 것.**

## 적용 순서 (메뉴 화면)
1. 화면 위 탭 줄에 `data-pg-tabs` (헤더 아래에 붙음). 여러 줄이면 각각 붙이면 차례로 쌓임.
2. 영역마다 `class="pg-sec" data-pg-sec="영역 이름"` — 이름은 PC 점 메뉴 글자. 한 영역에는 한 가지 일만(예: ① 한눈에 · 숫자 칸 ② 목록).
3. 영역 안 긴 목록은 영역에 `pg-sec--fill`, 목록 상자에 `pg-fill` — 제목 · 검색 줄은 남고 목록만 영역 안에서 스크롤.
4. 영역을 감싸는 `one(...)` 같은 래퍼가 이미 영역 하나로 묶고 있으면 풀고, 화면이 스스로 영역을 나누게.
5. 메뉴별 모양은 그 메뉴 CSS 맨 아래 「영역별 화면」에. page-deck.css 는 공통만.
6. 다시 그리는 부분(`JJ.motion.swap`)이 있어도 엔진이 영역을 다시 찾음 — 따로 할 일 없음.

## 높이 규칙 (지킬 것)
- 휴대폰 · 태블릿(≤880px) **그리고 아이패드(`html[data-ipad]`, 가로 1080 포함)**: 영역 하나 = `height: var(--pg-h)` 딱 한 화면, 넘치면 영역 안에서만 스크롤.
  - 이유: 화면보다 긴 영역이 있으면 iPad Safari 의 `scroll-snap-type: y mandatory` 가 손을 뗄 때 영역 처음으로 되돌려 **위로 튕김**(2026-12-08 도안 목록 버그).
  - 영역을 `min-height` 로 늘어나게 되돌리지 말 것.
- PC(마우스): 영역은 적어도 한 화면, 길면 끝까지 본 뒤 다음 영역으로(엔진의 `roomInside`).
- 첫 영역이 비어 보이면 그 영역에 맞는 요약(숫자 칸 · 최근 항목 3개 등)으로 채움 — 사용자는 빈 첫 영역을 싫어함.

## 확인
- 로컬 `python3 -m http.server 8765` → `http://localhost:8765/?preview#/메뉴`.
- Playwright 로 1080×810 · 810×1080(아이패드는 `navigator.platform = "MacIntel"`, `maxTouchPoints = 5` 로 `html[data-ipad]` 켜기) · 390×844 캡처.
- 영역마다 `getBoundingClientRect().height` 가 `--pg-h` 와 같은지, 넘치는 목록이 `.pg-fill` 안에서만 스크롤되는지 확인.
- 실제 iPad Safari 튕김은 Chromium 에서 재현되지 않음 — 사용자 확인으로 남김.
- `scripts/check.sh` 통과, 고친 JS · CSS 의 `?v=` 갱신, `config.js` 버전 한 칸.
