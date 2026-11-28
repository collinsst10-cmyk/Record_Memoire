# WORK_STATUS — AI 작업 현황

작업을 **시작하기 전에** 아래 표에 한 줄을 추가하고, 끝나면 상태를 바꿉니다. 같은 파일 · 기능을 다른 AI 가 「진행 중」이면 사용자에게 먼저 알립니다.
(이 표만으로 충돌이 완전히 막히지는 않으니, 시작 전 `git fetch` 와 열린 PR 확인도 함께 합니다. 자세한 규칙: AGENTS.md 「멀티 AI 협업 · 배포 안정화 규칙」)

| 담당 AI | 상태 | 브랜치 | 기능 · 대상 파일 | 기준 커밋 | 충돌 가능성 | 완료 / 미완료 · 인수인계 |
| --- | --- | --- | --- | --- | --- | --- |
| Claude | PR 대기 | claude/food-explore | 여행 계획 › 맛집탐방 메뉴 신설(검색 · 지도 · 저장 · 공동 선호도 · 메뉴 · 일정/예산 연동): 새 `assets/js/views/food.js` · `assets/css/food.css`, `assets/js/views/honeymoon.js`(메뉴 · 일정/예산 연결 표시), `assets/js/travel.js`(food · foodVotes 항목), `apps-script/Code.gs`(TRAVEL_COLLS_ · travelVersion 3), `assets/js/config.js`(전체 이름), `index.html` | 8fe9658 | 없음 (열린 PR #2 · #3 과 파일 겹치지 않음). 다른 세션의 예산 작업(Record_JJ-budget)과 honeymoon.js 예산 화면이 겹칠 수 있음 | handoff/HANDOFF_FROM_CLAUDE_20261129_food-explore.md |
| Claude | 완료 (PR #17 병합) | claude/schedule-calm-ui | 일정관리 UI·UX(달력 호버 · 선택/오늘 · 일정 칩 색 · 우측 카드 · 추가 버튼): `assets/js/views/schedule.js`(카드 · 칩 마크업), `assets/css/schedule.css`, `index.html`(?v=) | ec11ec4 | 없음 (일정 파일을 쓰는 열린 PR 없음) | handoff/HANDOFF_FROM_CLAUDE_20261129_schedule-calm-ui.md |
| Claude | PR 대기 | claude/honeymoon-multi | 신혼여행 여러 개 · 개요 메뉴 복원: `assets/js/views/honeymoon.js`, `assets/js/travel.js`, `assets/css/travel.css`, `index.html` | ec11ec4 | 없음 (열린 PR #2 · #3 과 파일 겹치지 않음) | handoff/HANDOFF_FROM_CLAUDE_20261129_honeymoon-multi.md |
| Claude | 완료 (PR #15, 배포됨) | claude/trips-menu-4 | 여행 계획 하위 메뉴 4개 · 여행 준비 단계 줄 삭제 · 시트 적용 버튼 숨김 · 메뉴 마우스 올림 효과: `assets/js/views/honeymoon.js`, `assets/css/travel.css`, `index.html` | b457ef5 | claude/places-polish(PR 대기)와 같은 파일 — 병합 시 충돌 확인 | handoff/HANDOFF_FROM_CLAUDE_20261129_trips-menu-4.md |
| Claude | 완료 (PR #13, 배포됨) | claude/trips-scrapbook-nav | 여행 계획 메뉴 스크랩북 스타일(상위 탭 · 하위 메뉴 패널 · 여행 준비 단계): `assets/css/travel.css`, `assets/js/views/honeymoon.js`(render · stepper), `assets/js/views/trips.js`(tabs), `index.html`(?v=) | 86c5582 | 없음 (열린 PR #2 · #3 과 파일 겹치지 않음) | handoff/HANDOFF_FROM_CLAUDE_20261129_trips-scrapbook-nav.md |
| Claude | 완료 (PR #14 병합) | claude/places-polish | 장소 탭 다듬기(기간 표기 · 입국/출국 막대 · 도시 색 · 목록 글자 · 손잡이 · 부드러운 드래그): `assets/js/views/honeymoon.js`, `assets/css/travel.css`, `index.html` | 86c5582 | 없음 | handoff/HANDOFF_FROM_CLAUDE_20261129_places-polish.md |
| Claude | 완료 (PR #11, 배포됨) | claude/places-layout | 신혼여행 장소 탭 레이아웃 · 여행 기간 달력 · 도시별 체류 막대(드래그 조정) · 방문 순서 드래그: `assets/js/views/honeymoon.js`, `assets/css/travel.css`, `index.html` | 689c56e | 없음 (열린 PR #2 · #3 과 파일 겹치지 않음) | handoff/HANDOFF_FROM_CLAUDE_20261128_places-layout.md |
| Claude | 완료 (PR #9, 배포됨) | claude/deploy-stabilize | 협업 · 배포 안정화: `.github/workflows/deploy.yml` · `check.yml`, `scripts/deploy-apps-script.sh` · `check.sh`, AGENTS.md · WORK_STATUS.md · GEMINI.md | df58f12 | 배포 워크플로(ChatGPT 작성) 수정 — 사용자 승인 받음 | handoff/HANDOFF_FROM_CLAUDE_20261128_deploy-stabilize.md |
| Claude | 완료 (PR #8, 배포됨) | (main 병합됨) | 신혼여행 계획 단계 · 국가/도시/장소 · 대표 이미지 (PR #8) | 0c321c8 | 없음 | PR #9 배포로 반영 |
| ChatGPT | 열림 | chatgpt/multi-ai-handoff | 협업 문서 (PR #2) | — | AGENTS.md · CLAUDE.md · CHANGELOG.md 와 겹침 | 사용자 결정 대기 (Claude 는 손대지 않음) |
