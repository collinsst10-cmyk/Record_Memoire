# HANDOFF · Claude · 2026-12-20 · CAPITAL 조준 화살표 · 차례 시작 · 한 방 강조 (v6.4.8)

- 요청: 코디네이터 제안 1~3번 — 사용자 「1, 2, 3번 넣어줘」.
- 조준 화살표 `views/capital.js` `aimArrow/aimArrowOff`(AIM_ACTS = steal · swap · demolish · buyout): 손패 위로 꺼내면 카드는 떠 있고 금빛 SVG 화살표가 손가락까지, 노릴 수 있는 메달 위면 붉게 + `.is-aimed` 과녁. CSS `capital-map.css` 층 12.
- 차례 시작: `dealIn` 이 뒷면으로 덱에서 휘어 날아와 공중에서 뒤집힘(`.cap-dealfly`, 층 13). `capital-juice.js` `myTurn`(가운데 금빛 문장 + 턴종료 명판 번쩍), 상대 차례 조용한 띠, `oppDraw`(상대 뽑기 = 뒷면이 상대 손패 표시로).
- 한 방: `slam`(가운데 큰 글자 · 흔들림 세기 k · 가장자리 붉게/금빛) — 청구 $5 이상(띠 대신), 세트 인수, 철거. 강탈당하면 흔들림만.
- 검증: check.sh · test-capital.js · 데모 판 Playwright(844×390 터치, 두 탭으로 차례 넘김). 실제 두 기기 확인은 준호.
