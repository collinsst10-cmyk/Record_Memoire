# CREW MARBLE 선공 카드 고르기 (v7.4.6)

- 요청(2026-12-26): 선공을 정할 때 직접 던지거나 고르게. 저절로 굴러가던 주사위 대결을 카드 고르기로 바꿈.
- 규칙 `order.js` 의 `deal`, 화면 `draw.js` · `css/draw.css`, 온라인은 `room.js` 의 `draw`(고르는 중, status 는 lobby) → `pick`. 설명은 `docs/marble/ONLINE.md` 3번.
- 온라인은 서버 판정 코드에 두 화면을 붙여 로컬에서 확인. 진짜 서버 · 실제 휴대폰은 확인 전. 진행 중인 방이 없을 때 배포할 것.
- 발견(고치지 않음): `app.js` 의 `fit()` 이 단추 자리 값을 `--edge` 에 써서 `tokens.css` 의 금색 테두리 `--edge` 를 덮음. 판 테두리 · 그림자가 안 나오는 곳이 있음.
- 카드 그림: 뒷면 `board/order-back.webp`, 앞면 `board/order-1~6.webp`(금 숫자까지 구움). 둘 다 `scripts/marble/orderart.py 원본.png` 로 구움(원본 `/mnt/project-files/crew-marble/assets/originals/order-card-back-v1.png`). 번호를 동그란 딱지로 얹지 말 것(사용자 「숫자부분 조잡」).
