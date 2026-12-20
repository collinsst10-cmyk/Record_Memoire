# HANDOFF · Claude · 2026-12-20 · CAPITAL 호텔 규칙 · 건물 연출 (v6.4.7)

- 규칙(사용자 「1번으로 하자」): 호텔은 주택 없이 완성 세트에 바로(+$4), 주택과 함께면 +$3 +$4 = +$7. `capital-core.js` 의 play(house/hotel) · tidy 두 곳 → `node scripts/sync-capital.mjs` 로 Code.gs · functions 복사. 시험 `scripts/test-capital.js` 「호텔: 주택 없이…」.
- 건물(사용자 「부루마블처럼」 → 3D 모형 그림을 넣어 봤으나 「스타일에 안 맞다」 → 「1번 황동 핀으로」): 금빛 황동 동전(CSS) + 새긴 집 · 호텔 실루엣(`views/capital.js` BLD_SVG), 맨 앞 메달 오른쪽 위에 가로로 나란히 · 작게, 주택 = 은 · 호텔 = 금(이미지에 CSS filter), 늘 은빛 윤슬 · 호텔은 금빛 후광 + 별 반짝(사용자 「실버 · 골드 · 이펙트」). 지을 때 위에서 탁 박힘 → 금빛 고리 → 윤슬. `assets/img/capital/buildings/pin-house.webp` · `pin-hotel.webp` = 사용자가 받아 온 그림(없으면 SVG). 호텔 카드 bear.webp 는 새 규칙 문장으로 교체됨.
- `.cap-field` 가 overflow hidden 이라 핀을 메달 위로 빼면 잘림.
- 남은 일: 서버(Apps Script · Functions) 배포 필요 — deploy.yml 이 처리.
