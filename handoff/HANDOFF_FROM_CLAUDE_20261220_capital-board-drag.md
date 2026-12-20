# HANDOFF · Claude · 2026-12-20 · CAPITAL 판 위로 끌어 바로 쓰기 (v6.4.5)

- 요청: 「하스스톤처럼 카드를 판 위로 올리면 바로 건설 · 부동산 위치도 내가 정하게 · 와일드를 특정 부동산 위에 올리면 그 부동산에 적용(주택 · 호텔 포함) · 뺏어올 때 상대 부동산 선택」.
- `views/capital.js`: `myOrder`(내 부동산 순서, localStorage `jj.capital.ord`, 판 id 별 — 서버 순서는 그대로), `insIndex`/`insBar`(새 부동산 넣을 자리 금빛 막대), `autoPick`(와일드 = 모으는 중인 색, 임대료 = 가장 큰 금액 → 고르기 창 없이), `fieldStart/Move/End`(판의 부동산 묶음 끌어 순서 바꾸기 · 판의 와일드를 다른 묶음에 놓으면 `arrange`). 같은 색 묶음에 놓으면 `group` 지정. 주택 · 호텔은 놓은 완성 세트로(기존 fits). 강탈 · 맞교환은 v6.4.3 의 판에서 고르기 그대로.
- `capital-map.css` 「층 11」: 들린 묶음 · 넣을 자리 막대 · `is-measuring`(메달 크기 잴 때 애니메이션 · 장식 끔 — 놓은 직후 메달이 잠깐 작아지던 문제).
- 검증: check.sh · test-capital.js · 데모 판 Playwright(844×390 터치). 실제 두 기기 확인은 준호.
