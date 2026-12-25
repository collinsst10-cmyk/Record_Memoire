# CREW MARBLE 2대2 팀전 (2026-12-26, Claude)
- 규칙 · 임시 처리 · 자동 대전 결과: `docs/marble/RULES.md`. 규칙 `team.js`, 화면 `team-ui.js` · `css/team.css`, 시험 `scripts/test-marble-team.js`, 서버의 편 표시 `t` · 편 바꾸기 `swap` 은 `functions/marble/room.js`.
- 온라인을 켤 때 `database.rules.json` 의 `marble` 부분(새 `team` 포함)을 다시 게시해야 빠른 신호가 됨.
- 팀 음성은 같은 자리 옆 `marble/team/{방}/{b|r}/voice` 를 쓰기로 함. `.read` 는 `{b|r}` 가 아니라 `sig` · `voice` 에 각각 걸 것.
- 병합 순서 283 → 284 → 285 → 286 → 이 PR. 지원 횟수 · 한도는 사용자 승인 없이 바꾸지 말 것.
