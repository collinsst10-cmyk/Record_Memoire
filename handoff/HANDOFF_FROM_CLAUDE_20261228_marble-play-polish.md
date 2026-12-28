# CREW MARBLE 플레이 화면 다듬기 (2026-12-28, claude/marble-play-polish)

- 바탕: `claude/marble-enamel-board`(fbb0d25)에서 시작해 배포 묶음 `claude/marble-comeback-sights`(게임판 · 컷신 · 소리)와 이미 합쳤음(66dd2d76). 묶음이 그 뒤로 안 바뀌었으면 그대로 앞으로 감기 가능. 버전 · `news.js` · CHANGELOG 는 안 올림(합칠 때 함께).
- 새 파일 `assets/marble/js/ahead.js`(index.html 에서 scene.js 바로 앞): 도착 예고 · 말의 기분. scene.js 에는 부르는 줄 넷만 더함.
- app.js: `foresee`(명패 글) · `goal`(말이 갈 길) · `pace`(상관없는 컴퓨터 차례 빠르게) · `tip`(「판을 누르면 빨리 넘어가요」, 기기마다 두 번) · 인수 알림 글 · 결과 순위표의 「나」 · 진 사람의 단추 「다시 붙기!」.
- tempo.js: `crowd` 1.35 · `out` 1.6.
- 규칙 · 확률 · 금액 · 소리는 그대로(engine.js 안 고침, 서버 복사본 그대로).
- 확인: `scripts/test-marble*.js` 6개, 844x390 에서 1:1 · 4명 경기를 끝까지(컴퓨터 상대). 브라우저가 아니라 jsdom + canvas 로 돌림 — 판은 게임 코드가 그린 그대로, 현황판 · 창은 실제 휴대폰에서 다시 볼 것(순위표의 「나」 모양 포함).
- 소식 초안: 「도착할 칸과 통행료가 말이 가기 전에 보여요」 「나와 상관없는 컴퓨터 차례가 빨라졌어요」
