# CREW MARBLE 찬스카드 판 위 연출 (v7.4.34)

- 요청: 사용자 2026-12-26 「찬스카드의 효과는?」. 규칙 · 금액 · 확률은 그대로, 화면만.
- `assets/marble/js/chance-show.js` 가 그림을 그리고(scene.js 가 `card` 로 붙임), 순서 · 소리 · 화면 다가가기는 `app.js` 의 `fall` · `slump` · `block` · `swap` · `forcesell` · `seize` · `gain` · `hold` · `usecard`. 길이는 `tempo.js` 의 `chance`.
- 정전 · 황사 · 전염병은 `view.cuts` 를 보고 풀릴 때까지 칸에 머묾(따로 저장하지 않음).
- 그림 네 장(비행접시 · 방패 · 갈라진 땅 · 날개)은 사용자 제작. 원본은 프로젝트 폴더 `crew-marble/assets/originals/fx-*.png`, 굽기 `scripts/marble/chanceart.py`.
- 확인: 844×390 브라우저 캡처. 실제 휴대폰 · 온라인 두 대는 확인 전.
