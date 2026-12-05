# HANDOFF — Claude · 2026-12-05 · 일정 화면 버벅임 · ① 달력부터 (v3.13)

- 브랜치: `claude/project-thread-qejizi` · 기준 커밋 b684865
- 요청: 「일정 버튼 누를 때마다 버벅거린다. 그리고 달력이 먼저 떠야 하는데 등록(②)부터 뜸」 (아이폰 캡처 2장)

## 원인
1. ② 부터 뜸: 일정 화면에서 ② 를 보다가 메뉴의 「일정」을 누르면 같은 화면이라 라우터가 스크롤 위치를 그대로 둠 → ② 에 남음.
2. 버벅임: 같은 화면인데도 매번 전체를 다시 그림(+전환 효과) / 수채화 번짐 SVG 필터가 달력 42칸 모두에 걸려 있었음(보이는 건 오늘 · 고른 날 두 칸뿐) / 종이 결에 `mix-blend-mode` · 일정 점마다 `blur` 필터 / `body:has(.sched-deck)` 는 DOM 이 바뀔 때마다 문서 전체를 다시 검사.

## 바뀐 것
- `views/schedule.js` mount: `onMenu`(캡처 단계 클릭) — 화면 밖 메뉴의 `#/schedule` 링크를 누르면 주소가 이미 `#schedule` 이면 다시 그리지 않고 맨 위(①)로만, 아니면 그린 뒤 ① 로(`jumpCal`). `jumpCal` 은 `scrollTo(0, instant)`.
- `sched-deck.css`: `#sd-wc` 필터는 `.is-today` · `.is-selected` 칸에만, 종이 결 `mix-blend-mode` 제거(투명도 .16→.1), 점 `blur` 제거, `:has()` 두 줄 → `html.is-sched-deck`.
- `config.js` v3.13 · `index.html` ?v= · `AGENTS.md` · `CHANGELOG.md` · `WORK_STATUS.md`

## 검증 (로컬 ?preview, iPhone 13 크기 · CPU 4배 느리게)
- ② 에서 일정 탭 → 지금: ② 그대로(scrollY 532) / 바뀐 뒤: ① (scrollY 0), 가장 긴 멈춤 133ms → 17ms(다시 그리지 않음)
- 다른 메뉴 → 일정: ① 에서 시작 그대로
- 전후 캡처: /mnt/project-files/schedule/smooth/

## 남은 일
- 다른 메뉴 → 일정으로 처음 들어올 때의 짧은 전환 비용은 공통 전환 엔진(motion.js)과 사이트 전체 CSS 양에서 옴 — 이번엔 건드리지 않음. 실제 아이폰 체감은 사용자 확인 필요.
