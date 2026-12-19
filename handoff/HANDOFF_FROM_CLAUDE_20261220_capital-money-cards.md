# HANDOFF · Claude · 2026-12-20 · CAPITAL 돈 카드 6종 그림 (v6.2.2)

- 요청: 사용자 ZIP(Memoire-Money.zip) 의 돈 카드 6종($1 · 2 · 3 · 4 · 5 · 10)을 앞면으로. 규칙 · 다른 카드 · 서버는 그대로.
- 바꾼 곳: `assets/img/capital/money/money-{값}.webp`(새), `capital-cards.js`(moneyArt · MONEY_EDGE, design 의 money 가 final), `views/capital.js`(moneyFace 에 그림 한 장 · 접근성 이름 「돈 카드 N달러」 · 문서 전체 error 하나로 실패 시 `cap-bn--img` 떼기), `capital.css` 맨 아래 블록(contain · 위아래 틈은 테 색), `index.html`(?v=) · `config.js`(6.2.2).
- 모든 화면(손패 · 기록 · 확대 · 고르기 창 · 지불 창 · 방어 창)이 같은 face() 를 써서 한 번에 적용. 선공 고르기는 뒷면만 보여 주고 결과는 글자라 바뀌는 것 없음.
- 확인: check.sh · test-capital 30개 통과, `?preview#play--demo` 휴대폰 가로 — 6종 로드 · 손패 겹침 · 기록 $10 · 은행 넣기 $18→$22 · 채권 회수 지불 $4+부동산 → 준호 $22 / 조안 $0, 그림 막았을 때 예전 은행권. 캡처 `/mnt/project-files/capital/v6.2.2/`.
- 고르기 창(사용자 「앞으로 이런 느낌으로 카드 사용방식 선택」): 모든 선택 창에 붉은 「취소」 — 은행만 → 오른쪽, 쓰기만 → 왼쪽, 둘 다 → 카드 아래 작게(`cancel-*`). 열 때 카드가 손패에서 날아옴(`is-fly`), 취소는 손패로 돌아감(`is-back`), 은행에는 내 돈 판으로(`is-bank`), 선택에 손 올리면 카드가 그쪽으로 기욺, 금화 윤슬. 보기만 하는 창은 × 그대로. 쓰기 선택은 법랑 메달(노랑 테 없음), 은행 금화는 앤틱 금(톱니 테), 크게 띄운 카드는 손 따라 기울기 · 빛 · 두께(`tiltOn`, `.cap-pick__tilt`).
- 남은 일: 실제 두 휴대폰 확인은 사용자. #207(v6.2.1)과 겹치면 #207 먼저.
