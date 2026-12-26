# CREW MARBLE 마카오 홀짝 (v7.4.10)
- 등불 맞히기 화면을 주사위 두 개의 홀짝으로 바꿈. 확률 1/2 · 금액 · 2/4/8배 · 온라인 서버 코드는 그대로(`pick` · `lit` 0 = 홀, 1 = 짝).
- 화면 `assets/marble/js/macau.js` · `css/macau.css`, 배경 `board/macau-stage.webp`(사용자 제작, 원본은 프로젝트 파일 `crew-marble/assets/originals/macau-stage-v1.png`).
- 주사위 눈은 `faces(경기 id, 기록 번호, lit)` 로 정함 → 서버가 눈을 보내지 않아도 두 화면이 같음. 시험 `scripts/test-marble-crew.js`.
- `engine.js` · `economy.js` 의 설명과 잘못된 요청 오류 문구에는 「등불」이 남아 있음(화면에 안 나옴). 서버 복사본을 바꾸지 않으려고 둔 것 — 다음에 규칙 파일을 고칠 때 함께 바꿀 것.
- 실제 휴대폰 두 대 확인은 사용자 몫.
- 사용자 2026-12-26: 홀 · 짝은 글자만 크게(숫자 예시 다시 넣지 말 것), 지나가기는 「패스」, 2 → 4 → 8배로 갈수록 더 대단하게(글자 · 빛살 · 돈 · 흔들림 · 소리, 8배 = 잭팟).

## 던지기 · 돈 연출 (v7.4.19, PR #314)
- 사용자 2026-12-26 「돈 연출 조잡하고. 주사위 던져지는 연출은 충분하게 했나?」 「금화말고 원화니깐. 원화 뭉치가 쌓이면 좋겠는데」 → 새 `js/macau-fx.js`(canvas). 납작한 금화 · 제자리에서 튀는 주사위로 되돌리지 말 것.
- 주사위는 진짜 정육면체를 돌려 그림(`effects/dice-face.webp`, `scripts/marble/diceart.js` 셋째 인자). 끝 눈에서 거꾸로 셈하므로 결과와 두 화면은 그대로 같음. 걸린 돈이 클수록 마지막 모서리에서 오래 멈칫함.
- 돈은 게임 전체와 같은 `effects/cash.webp` · `cash-stack.webp`(`scripts/marble/cash.py`, 사용자 그림으로 바뀌어도 칸 배치는 그대로). 단계마다 탁자에 쌓이고 틀리면 쓸려 나감(`COUNT`).
- 화면을 누르면 그 장면만 넘어감. 닫힐 때 앞 질문 화면이 잠깐 비치던 것도 고침(`close`).

## 버튼 · 글자 그림 (v7.4.20, PR #314 위에 쌓음)
- 홀 · 짝 버튼(`board/macau-buttons.webp`)과 2 · 4 · 8배 글자(`board/macau-words.webp`)는 사용자가 만든 그림. `scripts/marble/macauart.py` 에 원본 폴더(프로젝트 파일 `crew-marble/assets/originals/`)를 주면 다시 구움. 그림 위에 코드 글자를 얹지 말 것.
- v7.4.22: 8배는 1초 뒤 옆으로 비켜서고 「잭팟!」(`board/macau-jackpot.webp`)이 떨어짐. 떨어지는 시각은 `macau.js` 의 `JACK` 과 `macau.css` 의 `mcjack` 을 같이 고칠 것.
- v7.4.25: 글자 뒤 빛살도 사용자 그림(`effects/rays.webp`). 단계별 크기 · 진하기는 `macau.css` 의 `--r` · `--o`(8배에서 더 진하게 하면 화면이 뿌예짐).

## v8.0.6 (2026-12-27) 어른 취향으로 개편
- 사용자 「도파민이 약함, 초등학생 용이 아니니깐 개편해봐」. 처음에 판돈을 고르고(`pend.bets`, 답은 `{ k: "casino", pick, bet }`), 확률 1/2 · 2/4/8배는 그대로.
- 첫 주사위는 빨리 보여 주고 둘째는 덮개를 밀어 들춰 봄(`macau.js` 의 `peek`). 앞뒤 장면은 짧게 유지할 것. 판돈 값은 [초기값].
