# HANDOFF · Claude · 2026-12-20 · CAPITAL 호텔 규칙 · 건물 연출 (v6.3.13)

- 규칙(사용자 「1번으로 하자」): 호텔은 주택 없이 완성 세트에 바로(+$4), 주택과 함께면 +$3 +$4 = +$7. `capital-core.js` 의 play(house/hotel) · tidy 두 곳 → `node scripts/sync-capital.mjs` 로 Code.gs · functions 복사. 시험 `scripts/test-capital.js` 「호텔: 주택 없이…」.
- 연출(사용자 「부루마블처럼 건물이 지어진 느낌」): 세트 메달 위 작은 건물 모형(`views/capital.js` 의 BLD_SVG 임시 그림) — 먼지 고리 → 층층이 솟음(호텔 4층 · 주택 2단) → 늘었다 앉음 → 금빛 윤슬. CSS 는 `capital.css` 「주택 · 호텔 = 세트 위에 선 작은 건물 모형」.
- 그림: `assets/img/capital/buildings/house.webp` · `hotel.webp` 를 넣으면 저절로 그림으로 바뀜(요청서 프로젝트 파일 capital/buildings/ChatGPT-그림요청.md). 호텔 액션 카드 그림(`actions/card/bear.webp`)의 설명 글이 옛 규칙이라 다시 그려야 함.
- `.cap-field` 가 overflow hidden 이라 건물은 메달 안쪽 위에 섬(위로 빼면 잘림).
- 남은 일: 서버(Apps Script · Functions) 배포 필요 — deploy.yml 이 처리.
