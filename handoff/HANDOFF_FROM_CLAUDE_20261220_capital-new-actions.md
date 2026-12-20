# HANDOFF · Claude · 2026-12-20 · CAPITAL 새 액션 카드 3종 (v6.4.2)

- 요청: 「경매랑, 보험 그리고 시타델처럼 부동산을 부수는 카드도 있으면 좋겠다」 → 경매 · 보험 · 철거 각 2장(카드 106 → 112장).
- 규칙: `docs/CAPITAL_RULES.md` 「새 액션 3종」. 판정은 `capital-core.js`(복사본 Code.gs · functions 는 `node scripts/sync-capital.mjs`). 새 명령 `bid`, 새 pending `auction`, 상태 `guard`.
- 화면: `views/capital.js` — 고르기 창 선택(choices · token), 경매 창 `auctionHtml`(방어 화면 틀 재사용, 시간 고리는 tickTimer), 현황판 우산 `guardHtml`, 기록 문구 · 발동 효과 · 연습 판 손패. 소리 `capital-sound.js` 3개.
- 그림: 사용자 Memoire-Capital.zip — 카드 앞면 통째 `actions/card/{auction,guard,demolish}.webp` + 동물 `actions/{owl,hedgehog,rhino}.webp`(capital-cards.js `cardArt`). 같은 ZIP 의 bear · buildings/ 는 호텔 스레드 몫이라 넣지 않음.
- 검증: `node scripts/test-capital.js` 34개 통과(새 규칙 4개 · 모의 40판에 새 카드 포함). 로컬 `?preview#play--demo` 휴대폰 가로 · 아이패드 캡처. 실제 두 기기 대전은 준호 확인.
- 배포: 서버 판정이 바뀌므로 Apps Script · Functions 도 함께(deploy.yml 이 처리).

## v6.4.4 — 경매 빼기
- 사용자 「경매는 어렵다 · 다음에 넣자」: `capital-core.js` ACTIONS 의 경매 줄만 주석(110장). 규칙 · 화면 코드 · 그림 `actions/card/auction.webp` · `owl.webp` 는 남김, 경매 시험은 잠시 뺌.
