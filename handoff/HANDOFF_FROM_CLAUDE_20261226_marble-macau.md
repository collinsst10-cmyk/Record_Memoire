# CREW MARBLE 마카오 홀짝 (v7.4.10)
- 등불 맞히기 화면을 주사위 두 개의 홀짝으로 바꿈. 확률 1/2 · 금액 · 2/4/8배 · 온라인 서버 코드는 그대로(`pick` · `lit` 0 = 홀, 1 = 짝).
- 화면 `assets/marble/js/macau.js` · `css/macau.css`, 배경 `board/macau-stage.webp`(사용자 제작, 원본은 프로젝트 파일 `crew-marble/assets/originals/macau-stage-v1.png`).
- 주사위 눈은 `faces(경기 id, 기록 번호, lit)` 로 정함 → 서버가 눈을 보내지 않아도 두 화면이 같음. 시험 `scripts/test-marble-crew.js`.
- `engine.js` · `economy.js` 의 설명과 잘못된 요청 오류 문구에는 「등불」이 남아 있음(화면에 안 나옴). 서버 복사본을 바꾸지 않으려고 둔 것 — 다음에 규칙 파일을 고칠 때 함께 바꿀 것.
- 실제 휴대폰 두 대 확인은 사용자 몫.
- 사용자 2026-12-26: 홀 · 짝은 글자만 크게(숫자 예시 다시 넣지 말 것), 지나가기는 「패스」, 2 → 4 → 8배로 갈수록 더 대단하게(`macau.js` 의 `BOOM`: 글자 · 빛살 · 금화 · 흔들림 · 소리, 8배 = 잭팟).
