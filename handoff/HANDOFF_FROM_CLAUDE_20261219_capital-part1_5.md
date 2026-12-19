# HANDOFF — MÉMOIRE CAPITAL Part 1.5 + 카드 그림 (Claude, 2026-12-19, claude/project-thread-9an0la · PR #191)

- 실시간 서버: Firebase(사용자 선택 Blaze + Cloud Functions, 추억 부자와 같은 프로젝트). `functions/` · `database.rules.json` · `firebase.json` · `capital-fb.js` · `capital-config.js`(enabled=false → 지금은 Apps Script 그대로). 설정 · 배포 순서 `CAPITAL_설정_안내.md`.
- 방어 5초: ACK(최대 2초) → 서버 startAt~endAt 5초 → 유예 300ms → 판정, 서버 수신 시각 기준 · Cloud Tasks 마감. 규격 · 이벤트는 `docs/CAPITAL_RULES.md`.
- 카드 그림: 부동산 28장 · 액션 10종(사용자 ZIP) → 768px WebP, 자료 `capital-cards.js`(엔진 값과 같은지 test-capital.js 확인). 리스본→빈 · 방콕→루체른, 금액 표기 $.
- 시험: `node scripts/test-capital.js`(24) · Firebase 에뮬레이터 통합 시험(functions/test, 10항목).
- 미검증: 실제 Firebase 배포 · 실기기 두 계정 · 실제 네트워크 지연(에뮬레이터는 한 기계), Cloud Tasks 실서비스 예약.
