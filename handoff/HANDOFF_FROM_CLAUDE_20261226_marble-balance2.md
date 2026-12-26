# CREW MARBLE 밸런스 전반 조정 (v8.0.5)
- 바뀐 숫자는 `assets/marble/js/economy.js` 의 `startCash` · `salary` · `pair` · `price`(도시) · `build` · `toll` · `acquire.rate` · `unlockLap`. 1:1 은 `pair` 의 값(통행료 포함)을 먼저 씀(`engine.js` 의 `rule`). 서버 복사본은 `node scripts/sync-marble.mjs`.
- 규칙 시험 다섯 개는 `scripts/marble/fixed-numbers.js` 의 고정 숫자로 계산을 확인하므로, 밸런스 숫자를 바꿔도 깨지지 않음. 실제 숫자 확인은 `test-marble.js` 끝부분.
- 전후 비교: `docs/marble/RULES.md` 「자동 대전 7」. 진행 중이던 경기는 시작할 때의 숫자를 그대로 씀(`pack.js`).
