# CREW MARBLE 플레이어 현황판 (Claude · claude/project-thread-4j0uup)

- 그리는 곳은 `assets/marble/js/hud.js`(`CM.hud`) · 모양은 `css/plate.css` 하나. 판을 새로 만들지 않고 바뀐 칸만 고침(효과가 끊기지 않게). 예전 `hud.css` 는 삭제.
- 순위는 한 거래가 다 끝난 뒤(`HUD.settle`)에만 다시 매김. 견주는 차례는 `victory.js` 의 자산 승리 규칙을 그대로 씀. 1위가 바뀌면 window 에 `cm:rank` { seat, from, to }.
- 순위 배지 그림은 `rank/1~4.webp`(보드게임 스레드 패치 dice-title-chance.patch 에 들어 있음). 없으면 코드로 그린 배지가 대신 나옴.
- HOT CITY 불꽃 · 발표 문장은 사용자 그림(`effects/hot-flame.webp` · `hot-emblem.webp`, 굽기 `scripts/marble/hotart.py`)은 발표 때만 씀. 판 위 표시는 칸 테두리를 도는 불길(`scene.js` 의 `hotEdge`, 저사양 · 움직임 줄이기면 멈춘 테두리), 발표가 끝나면 불꽃이 날아가 붙음(`hot` · `hotHold`). 독점 노랑 테두리(`crown`)는 HOT CITY 와 겹치면 안쪽으로 들어감.
- 떠 있는 알림(차례 · 환급금 · 안내 줄 · 띠 · 레벨 업)의 모양은 `css/notice.css` 하나(맨 마지막에 읽힘). 환급금은 아래 v7.4.14 처럼 지폐 더미로.
- 공통 재질 값(남색 · 금색 선 · 그림자)은 `css/tokens.css` 에서만 고침. 금색으로 채우는 것은 지금 누를 단추 하나.
- 파산 위기 표시 = `G.risk().out > E.danger.out`(사용자 결정). 서버를 더 읽거나 쓰지 않음.
- 확인: 시험 5묶음 통과, 휴대폰 가로 · 태블릿 가로 크기 브라우저 화면. **실제 휴대폰에서는 아직 확인 안 함.**
- 올림픽 개최지도 칸 테두리(v7.4.3, `scene.js` 의 `olyEdge` · `relay` · `olyHold`): 파란 띠 + 금색 선 + 도는 금빛 두 줄기. 예전 성화 그림(`torch`)은 지움, 오륜 마크는 상표라 쓰지 않음. HOT CITY 와 겹치면 파란 띠 뒤로 불길이 솟음. 독점 테두리(`crown`)는 이제 건물보다 먼저 그림.
- 승리 직전 표시(`js/alert.js` · `css/feel.css` 5절): 그 사람 현황판에 붙는 작은 이름표(`.hp__v`)에 승리 종류만(「라인 승리 직전」). 막을 칸 이름 · 판 위 표지 · 판을 덮는 띠는 넣지 말 것(사용자). 현황판을 비추는 효과의 클래스는 `.lit`(`.star` 는 밤하늘 별과 겹침).
- HOT CITY · 올림픽 테두리 그림(사용자 제작 `hot-edge-v1` · `olympic-edge-v1`, 원본은 프로젝트 파일 `crew-marble/assets/originals/`)은 `scripts/marble/edgeart.py` 로 구움 → `effects/hot-edge.webp`(12장) · `olympic-edge.webp`, 두르는 코드는 `scene.js` 의 `wrap`. 이름 띠 위에서는 불길을 낮춤.
- **v7.4.14 상태 알림**(`js/pop.js` · `css/pop.css`): 판을 가로지르는 띠와 설명 문장 대신 `shout`(가운데 바다 위 큰 글자 + 메달) · `stamp`(현황판에 찍히는 도장) · `coins`(날아가는 원화 뭉치). 새 알림은 두세 단어로, 이 셋 중 하나로. 띠(`banner`)를 되살리지 말 것(사용자). 레벨 업 · START 월급 줄은 연출 스레드 몫이라 안 고침.
- 돈은 실제로 가는 곳으로 날아감: 통행료 · 인수 = 받는 사람 현황판, 항공권 · 리조트 = 그 칸, 세금 = 국세청. 판 가운데를 피해 휘어 감.
- 국세청 환급금 = 칸 위에 쌓이는 지폐 뭉치(`scene.js` 의 `heap`, 약 35만에 한 뭉치 · 최대 16). 떠 있는 말풍선 금지. 금액은 도착했을 때(`#pot`)와 칸을 눌렀을 때(`cards.js` 의 `.potn`)만. 그림은 `scripts/marble/cash.py`(실제 지폐 도안 · 인물 없음).
- 배포 뒤 옛 화면이 남던 문제: `js/fresh.js` 가 서버의 index.html 파일 목록과 견주어 첫 화면에서만 새로 고침. 버전 글자(`--ver`)는 첫 화면 · 설정 창.
- 원화 뭉치 그림은 사용자 제작(won-stack-v1 · won-fly-v1) → `scripts/marble/cashart.py` 로 굽기. `cash.py`(임시 그림)를 다시 실행하면 덮어쓰니 주의.
- 큰 알림(`CM.pop.shout`) 글자: 그림이 있는 말은 `pop.js` 의 `ART` 한 줄. 없는 말은 글꼴 Black Han Sans — 새 말을 넣으면 `scripts/marble/showfont.py` 를 다시 실행(빠진 글자는 도현으로 보임).

- v7.4.23 큰 알림: 둥근 아이콘 · 빛살 없음(사용자 「조잡해」, 다시 넣지 말 것). 글자 하나 + 설명 한 줄, 모두 금색, 뒤만 은은하게 어둡게. 「컬러 독점!」은 `words/mono.webp`. 새 글자 그림이 오면 `pop.js` 의 `ART` 에 한 줄.
- 글자 그림 일곱 개 추가(원본 `originals/words-turn-v1.png` · `words-toll-v1.png`). 「통행료 폭탄!」 · 「인수!」는 현황판 도장에서 가운데 큰 글자로 옮김(폭탄일 때는 통행료 카드를 띄우지 않음). 「역전!」은 `cm:rank` 를 받아 3라운드부터, 다음 알림은 끝날 때까지 기다림(`overtake`).
- v8.0.17 부동산 모아 보기: 큰 카드 대신 작은 칸(44px), 가진 땅만 · 모자란 땅은 그룹 옆 점. `H.peek` 이 게임 창(#layer)과 따로 띄워 연출 · 상대 차례에도 열림. 내가 고를 창이 새로 뜨면 닫힘. 작은 그림은 `scripts/marble/landthumb.py`.
