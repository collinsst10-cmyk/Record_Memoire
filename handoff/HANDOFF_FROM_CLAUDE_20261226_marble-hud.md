# CREW MARBLE 플레이어 현황판 (Claude · claude/project-thread-4j0uup)

- 그리는 곳은 `assets/marble/js/hud.js`(`CM.hud`) · 모양은 `css/plate.css` 하나. 판을 새로 만들지 않고 바뀐 칸만 고침(효과가 끊기지 않게). 예전 `hud.css` 는 삭제.
- 순위는 한 거래가 다 끝난 뒤(`HUD.settle`)에만 다시 매김. 견주는 차례는 `victory.js` 의 자산 승리 규칙을 그대로 씀. 1위가 바뀌면 window 에 `cm:rank` { seat, from, to }.
- 순위 배지 그림은 `rank/1~4.webp`(보드게임 스레드 패치 dice-title-chance.patch 에 들어 있음). 없으면 코드로 그린 배지가 대신 나옴.
- HOT CITY 불꽃 · 발표 문장은 사용자 그림(`effects/hot-flame.webp` · `hot-emblem.webp`, 굽기 `scripts/marble/hotart.py`), 일렁임은 `scene.js` 의 `fire`.
- 공통 재질 값(남색 · 금색 선 · 그림자)은 `css/tokens.css` 에서만 고침. 금색으로 채우는 것은 지금 누를 단추 하나.
- 파산 위기 표시 = `G.risk().out > E.danger.out`(사용자 결정). 서버를 더 읽거나 쓰지 않음.
- 확인: 시험 5묶음 통과, 휴대폰 가로 · 태블릿 가로 크기 브라우저 화면. **실제 휴대폰에서는 아직 확인 안 함.**
