# HANDOFF — MÉMOIRE CAPITAL Part 1 (Claude, 2026-12-19, claude/project-thread-9an0la)

- 무엇: PLAY(`#/play`) 준호 · 조안 2인 실시간 카드 대전 — 서버 판정 엔진 · 초대/수락/재접속 · 방어 5초 · 임시 가로 화면. 규칙 · 구조 · 미정 예외 · 이벤트 목록은 `docs/CAPITAL_RULES.md`.
- 판정 원본은 `assets/js/capital-core.js` 하나. 고치면 `node scripts/sync-capital.mjs` 로 Code.gs 복사본 갱신(check.sh 가 확인), `node scripts/test-capital.js` 통과 확인.
- 그림(ChatGPT): `assets/img/capital/card-back.webp`(2:3) · `table.webp`(2:1) 넣으면 바로 교체. 연출은 `JJ.capitalFx.on`.
- 추억 부자(PR #190, Firebase)는 재사용 안 함 — 손패가 DB 에 공개되어 「서버 비공개」 조건을 못 지킴. 두 PR 은 index.html 메뉴 몇 줄만 겹침.
- 버전 번호는 올리지 않음(#190 이 v5.0 을 잡고 있음 → 병합 순서 정해지면 그때).
- 미검증: Apps Script 실배포 · 실기기 두 계정(준호 담당), 응답 지연 체감.
