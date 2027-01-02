# 무한성 캡슐 큰 장면 (v9.12.23 · Claude · PR #449)
- 사용자 「더 그럴싸하게」 · 「조잡한 부분이 좀 있긴하다」 · 「좀 더 무한성 같은 느낌」 → 새 `assets/marble/js/castle.js`(약 4.5초). 규칙 · 능력은 그대로.
- 떨어지는 장면은 입체로 지은 성을 구운 64장 `assets/marble/effects/castle/00~63.webp`. 다시 굽기: `scripts/marble/castle/build.py`(Blender, 4코어에서 약 35분) → `pack.py`(빛 번짐 · 색). 카메라 길을 바꾸면 `castle.js` 의 `deep` 도 같은 식으로.
- 소리와 진동 시각은 `app.js` 의 `castle` 안 `cues`. 구멍으로 빨려 드는 확대도 거기(`CM.strike.aim`).
- 확인 못 한 것: 실제 아이폰의 소리 · 진동 · 끊김. 원작의 인물 · 화면 · 음악은 쓰지 않음.
