# 도안 목록 작은 카드 · 영역별 스크롤 · 뜨개질 시작 흐름 (v3.41)

- 작업 AI: Claude
- 작업 일시: 2026-12-08
- 기준 커밋: 666e6ad (main, #171 병합 후)
- 작업 브랜치: claude/knit-patterns-deck
- 수정 파일: assets/js/views/knit-patterns.js, assets/js/views/knit.js, assets/css/knit-desk.css, assets/css/page-deck.css, assets/js/config.js, index.html, AGENTS.md, 새 .claude/skills/area-scroll/SKILL.md
- 주요 변경사항 및 목적:
  - 사용자 「도안 고르는 부분은 사진을 작게」 → 목록 카드를 가로형 작은 사진 카드로, 목록을 영역 둘(한눈에 · 도안 목록)로 나눔.
  - 「아래로 스크롤하면 튕기듯 위로 올라가」 → 아이패드 가로(1080px)가 PC 규칙을 받아 영역이 화면보다 길었고, Safari 의 `scroll-snap-type: y mandatory` 가 영역 처음으로 되돌림. `html[data-ipad]` 에서 영역 높이를 `--pg-h` 로 고정하고 안에서 스크롤.
  - 「이제 이 화면은 뜨개질 시작하는 단계 · 시작하면 칸 세기로」 → 열람 화면 오른쪽 패널 맨 위에 「오늘의 뜨개질」 카드(쪽 · 뜬 단수 + 뜨개질 시작/이어서 뜨기), 머리 줄 · 도구 바 버튼도 「뜨개질 시작」. 누르면 기존 `data-count` 처리로 칸 세기 창이 열림.
  - 「영역별 스크롤 방식은 skill 처럼 저장」 → `.claude/skills/area-scroll/SKILL.md`.
- 테스트 결과: scripts/check.sh 통과. Chromium 으로 아이패드(810 × 1080 가로 · 세로) 흉내 — 영역 높이 = --pg-h(가로 677 · 세로 941), 시작 카드 → 칸 세기 창 열림 확인. 실제 아이패드 Safari 의 튕김은 Chromium 으로 재현 불가 → 사용자 확인 필요.
- 미완료 작업: 실기기 확인.
- 주의사항: 칸 세기 창 안쪽(knit-count.js · joancoan-count.css)은 다른 스레드 담당이라 손대지 않음.
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
