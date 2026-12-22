# MÉMOIRE CAPITAL 카드 · 그림

카드 110장 = 앞면 고유 디자인 60종 + 뒷면 1종(모두 61). (v6.4.2 에서 경매 · 보험 · 철거 각 2장 추가 → v6.4.4 에서 경매는 덱에서 뺌, 그림 `actions/card/auction.webp` 은 다음을 위해 남김) 카드 번호 → 디자인 매핑은 `assets/js/capital-cards.js` 하나(`design` · `manifest`).
같은 디자인의 중복 카드는 같은 파일을 씀. 미리보기: `preview/capital-cards.html`(로컬 서버에서 열기).

| 종류 | 디자인 | 장수 | 그림 | 상태 |
| --- | --- | --- | --- | --- |
| 부동산 | 28 | 28 | 카드 앞면 통째 `art/card/{도시-번호}.webp` 600×900 + 랜드마크 그림 `art/{도시-번호}.webp` 619px(메달 · 와일드 반쪽) — 사용자 Property28-v2.zip(2026-12-20, v6.2.4). 글꼴(Cormorant Italic · Pretendard)은 그림 안에 있어 따로 불러오지 않음. 코드 앞면은 그림 실패 시만 | 확정 |
| 액션 | 10 | 34 | `actions/card/{동물}.webp` 카드 앞면 통째 600×900 (Memoire-Action10.png, v6.2.2) · `actions/{동물}.webp` 동물 그림(건물 표 · 실패 시 예전 앞면) | 확정 |
| 돈 $1~$10 | 6 | 20 | 사용자 그림 `money/money-{값}.webp`(410×590, 2026-12-20) — 못 불러오면 코드 은행권 | 완성(그림) |
| 와일드(두 색) | 7 | 9 | 카드 앞면 통째 `wild/card/wild-{도시}-{도시}.webp` 600×900 (Wild-V2.zip, 2026-12-20, v6.3.2) — 첫 색이 위 0°, 둘째 색이 위면 180° 돌림. 메달은 지금 색 도시 그림 + 와일드 금테. 코드 앞면은 그림 실패 시만 | 확정 |
| 만능 와일드 | 1 | 2 | 카드 앞면 통째 `wild/card/wild-all.webp`(돌리지 않음) · 가운데 그림 `wild/all-wild.webp`(실패 시 코드 앞면) | 확정 |
| 임대료(두 색) | 5 | 10 | 카드 앞면 통째 `rent/card/rent-{도시}-{도시}.webp` 600×900 (Memoire-Rent-Back.zip, 2026-12-20, v6.3.4) — 금액 · RENT 원 · 대상 · 설명이 그림 안. 코드 앞면은 그림 실패 시만 | 확정 |
| 만능 임대료 | 1 | 3 | 카드 앞면 통째 `rent/card/rent-all.webp` (같은 ZIP) — 코드 앞면은 그림 실패 시만 | 확정 |
| 새 액션(경매 · 보험 · 철거) | 3 | 6 | 카드 앞면 통째 `actions/card/{auction,guard,demolish}.webp` 600×900 + 동물 그림 `actions/{owl,hedgehog,rhino}.webp` 768px (사용자 Memoire-Capital.zip, 2026-12-20) — 통째 그림 이름은 `capital-cards.js` 의 `cardArt` | 확정 |
| 뒷면 | 1 | 110 | `card-back.webp` 600×900 (같은 ZIP, 딥 그린 · MC 모노그램) — 덱 · 상대 손패 · 선공 고르기 · 로딩 · 뽑기 연출(`.cap-back`). 예전 `card-back.svg` 는 보관만 | 확정 |

## 그림 요청 (ChatGPT 제작 → 이 이름으로 넣고 capital-cards.js 의 `ready: true`)
- 새 액션 3종(v6.4.2): 기존 액션 카드와 같은 틀 · 화풍 — 경매 부엉이($2 · #27624F) · 보험 고슴도치($3 · #344E72) · 철거 코뿔소($3 · #781C27). 요청서 원문은 프로젝트 파일 `capital/new-actions/ChatGPT-새액션카드-그림요청.md`.
- (선택) `table.webp` 2:1 — 경기 화면 바탕.

## 건물 모형 (2026-12-20, v6.4.2)
- 황동 핀 `buildings/pin-house.webp` · `pin-hotel.webp` (256 × 256, 사용자 ChatGPT 그림 Memoire-Brass-Pins.zip, 2026-12-20) — 메달 위 테두리에 꽂힘. 없으면 `views/capital.js` 의 BLD_SVG. (3D 모형 house/hotel.webp 는 「스타일에 안 맞다」로 뺌)
- `actions/card/bear.webp` 호텔 카드를 새 규칙 문장(주택 없이 바로 · +$4 · 함께면 +$7)으로 다시 받음.

## 혼자 하기 상대 얼굴 (2026-12-22, v6.8.0)
- `faces/{rabbit,raccoon,owl}.webp` 640 × 640 — 사용자 요청으로 Claude 가 Hugging Face(FLUX.1 Kontext dev)에서 `actions/{동물}.webp` 를 견본으로 만든 그림. 손에 든 카드는 뒷면만 보이게 고침. 바꾸려면 같은 이름으로 넣으면 됨.
