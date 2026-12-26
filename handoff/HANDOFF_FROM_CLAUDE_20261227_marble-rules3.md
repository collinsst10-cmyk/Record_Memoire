# CREW MARBLE 규칙 넷 · 1:1 통행료 (v8.0.6)
- 규칙 스위치는 `assets/marble/js/economy.js`: `landmarkAfter` · `startBuild` · `homeCure` · `resort.feeStep`. 없으면 예전 규칙이라 진행 중인 경기는 시작할 때의 규칙 그대로(`pack.js`).
- START 도착은 월급 뒤에 `pend { k: "develop", tiles, list }`, 답은 `{ k: "develop", t }` 또는 pass. 화면은 `app.js` 의 `grow()`(올림픽과 같은 고르기 창). 내 땅 해제 기록은 `cure`.
- 비교는 `docs/marble/RULES.md` 「자동 대전 8」, 시험은 `scripts/test-marble.js` 끝부분. 실제 온라인 두 기기 확인은 사용자 몫.
