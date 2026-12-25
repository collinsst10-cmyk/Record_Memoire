# CREW MARBLE 플레이어 현황판 (Claude · claude/project-thread-4j0uup)

- 그리는 곳은 `assets/marble/js/hud.js`(`CM.hud`) · 모양은 `css/plate.css` 하나. 판을 새로 만들지 않고 바뀐 칸만 고침(효과가 끊기지 않게). 예전 `hud.css` 는 삭제.
- 순위는 한 거래가 다 끝난 뒤(`HUD.settle`)에만 다시 매김. 견주는 차례는 `victory.js` 의 자산 승리 규칙을 그대로 씀. 1위가 바뀌면 window 에 `cm:rank` { seat, from, to }.
- 순위 배지 그림은 `rank/1~4.webp`(보드게임 스레드 패치 dice-title-chance.patch 에 들어 있음). 없으면 코드로 그린 배지가 대신 나옴.
- HOT CITY 불꽃 · 발표 문장은 사용자 그림(`effects/hot-flame.webp` · `hot-emblem.webp`, 굽기 `scripts/marble/hotart.py`)은 발표 때만 씀. 판 위 표시는 칸 테두리를 도는 불길(`scene.js` 의 `hotEdge`, 저사양 · 움직임 줄이기면 멈춘 테두리), 발표가 끝나면 불꽃이 날아가 붙음(`hot` · `hotHold`). 독점 노랑 테두리(`crown`)는 HOT CITY 와 겹치면 안쪽으로 들어감.
- 떠 있는 알림(차례 · 환급금 · 안내 줄 · 띠 · 레벨 업)의 모양은 `css/notice.css` 하나(맨 마지막에 읽힘). 환급금은 국세청 칸 안쪽 바다에 둠(`rules-ui.js` 의 `pot`).
- 공통 재질 값(남색 · 금색 선 · 그림자)은 `css/tokens.css` 에서만 고침. 금색으로 채우는 것은 지금 누를 단추 하나.
- 파산 위기 표시 = `G.risk().out > E.danger.out`(사용자 결정). 서버를 더 읽거나 쓰지 않음.
- 확인: 시험 5묶음 통과, 휴대폰 가로 · 태블릿 가로 크기 브라우저 화면. **실제 휴대폰에서는 아직 확인 안 함.**
- 올림픽 개최지도 칸 테두리(v7.4.3, `scene.js` 의 `olyEdge` · `relay` · `olyHold`): 파란 띠 + 금색 선 + 도는 금빛 두 줄기. 예전 성화 그림(`torch`)은 지움, 오륜 마크는 상표라 쓰지 않음. HOT CITY 와 겹치면 파란 띠 뒤로 불길이 솟음. 독점 테두리(`crown`)는 이제 건물보다 먼저 그림.
- 승리 직전 표시(`js/alert.js` · `css/feel.css` 5절): 그 사람 현황판에 붙는 작은 이름표(`.hp__v`)에 승리 종류만(「라인 승리 직전」). 막을 칸 이름 · 판 위 표지 · 판을 덮는 띠는 넣지 말 것(사용자). 현황판을 비추는 효과의 클래스는 `.lit`(`.star` 는 밤하늘 별과 겹침).
- HOT CITY · 올림픽 테두리 그림(사용자 제작 `hot-edge-v1` · `olympic-edge-v1`, 원본은 프로젝트 파일 `crew-marble/assets/originals/`)은 `scripts/marble/edgeart.py` 로 구움 → `effects/hot-edge.webp`(12장) · `olympic-edge.webp`, 두르는 코드는 `scene.js` 의 `wrap`. 이름 띠 위에서는 불길을 낮춤.
