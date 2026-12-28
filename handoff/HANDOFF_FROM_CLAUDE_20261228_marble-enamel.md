# CREW MARBLE 디자인 「황동과 에나멜」 (2026-12-28, claude/marble-enamel-design)

- 바탕: `claude/marble-comeback-sights`(추격전 · 올인 · 소리) 위에 쌓음. 버전 · `news.js` 는 아직 안 올림 — 배포할 때 함께.
- 재질은 `assets/marble/css/enamel.css` 한 파일. 규칙은 파일 머리와 README 「마감」 줄.
- 설정: `app.js` 의 `#gear` — 게임 중이면 `is-side`(옆에서 나옴), 첫 화면이면 가운데 창.
- 관광지 바닥: `scripts/marble/sightart.py` 로 다시 구움.
- 확인: `scripts/test-marble*.js` 6개 통과, `scripts/marble/text-check.cjs` 667x375 · 844x390. 실제 휴대폰 확인 전.
- 남은 일: 사용자 확인 → 배포.
