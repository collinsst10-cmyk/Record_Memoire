# 캐피탈 딜 2 규칙 엔진 초안 (2026-12-24 · Claude)

- 사용자 「확장팩이긴 한데 새롭게 가는거야 사실상 캐피탈 딜 2」. 1편은 그대로 두고 따로 만드는 게임.
- 기획안: https://claude.ai/artifact/8LVJ8TfD5Tu9bNoqBr9tHZ · 견본 그림: 프로젝트 폴더 `capital2/`
- `capital2-core.js`: 도시 능력 · 신문 · 인물 특기 · 함정카드 6종(뒤집어 깔고 저절로 터짐) · 새 액션(금고털이 · 잠입). 돈은 금액으로만. 숫자는 `RULES` 에서만 바꿈.
- `capital2-bot.js`: 컴퓨터 상대. 시험 `scripts/test-capital2.js`(check.sh 에 포함) · 균형 `scripts/test-capital2-bot.js 500`(약 10초).
- 컨셉은 1960 첩보전, 도시는 1편에 없는 곳만(사용자 2026-12-24). 기획안을 확인받은 뒤에 만들기 시작.
- 남은 일: 기획안 확인 → 그림 → 화면(혼자 하기 먼저) → 방 · 서버 판정(1편 capital-core.js 의 방 부분을 따름). `index.html` 에는 아직 넣지 않아 사이트에는 변화 없음.
