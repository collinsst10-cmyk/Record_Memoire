# MÉMOIRE CAPITAL 그림 슬롯 (최종 그림은 ChatGPT 제작)

파일을 이 이름으로 넣으면 바로 바뀝니다 (없으면 capital.css 의 임시 바탕).

| 파일 | 비율 | 쓰는 곳 |
| --- | --- | --- |
| `card-back.webp` | 2:3 (예: 600 × 900) | 카드 뒷면 — 덱 · 상대 손패 · 선공 카드 (`.cap-back`) |
| `table.webp` | 2:1 (예: 2400 × 1200) | 경기 화면 바탕, 화면에 맞춰 잘림(cover) (`.cap-play`) |

카드 앞면 · 연출은 아직 임시 글자 카드 — 연출은 `JJ.capitalFx.on((event, view) => …)` 로 붙이면 됩니다(이벤트 종류: docs/CAPITAL_RULES.md).
