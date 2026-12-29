# CREW MARBLE 테이블 배경 · 쌓이는 돈과 땅 카드 (v8.7.0)

- 사용자 요청: 돈의 양만큼 돈이 쌓이고 부동산 카드도 쌓이게, 배경은 사용자가 만든 그림. 현황판은 땅 개수를 빼고 줄이기.
- 바뀐 곳: 새 `js/piles.js` · `css/table.css` · `board/table-walnut.webp`, `hud.js`(땅 개수 뺌 · `cm:plates` 에 상태를 실어 보냄), `scene.js`(판 그림자), `rules-ui.js`(쌓인 세금 글 자리).
- 배경을 요트 갑판으로 바꾸려면 `scripts/marble/tableart.py` 로 굽고 `css/table.css` 의 `--table` 한 줄만 바꿈.
- 확인: 휴대폰(874 · 667 너비, 높이 340, 노치 여백) · 아이패드 가로 · PC 캡처. 실제 휴대폰은 아직.
