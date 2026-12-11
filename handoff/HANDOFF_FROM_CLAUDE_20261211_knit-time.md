# HANDOFF · Claude · 2026-12-11 · 뜨개질 시간 재기 (v4.1)

- 요청: 도안 보기에서 뜨개질하는 동안 시간을 재고, 하루 시간과 완성까지 걸린 시간을 보기.
- 변경: 새 `assets/js/knit-time.js`(JJ.knitTime) · `assets/css/knit-time.css`, `views/knit-patterns.js`(카드 시계 · 시간 기록 창), `knit.js`(marksOf), `knit-count.js`(`o.head`), `views/knit.js`(작품 상세 한 줄), `config.js` · `index.html`.
- 저장: 서버 변경 없음. `marks` 에 `{ id: tm-도안id-YYYYMMDD-사람, kind: "time", date, who, sec }`. 재는 중인 상태는 이 기기 localStorage `jj.knit.time`.
- 규칙: 뜨개질 시작 = 재기 시작, 화면 나가면 멈춤, 5분 넘게 떠나 있으면 그 사이 빼고 멈춤, 5분마다 · 멈출 때 드라이브로.
- 검증: 로컬 ?preview(1080×810)에서 재기 · 칸 세기 시계 · 고치기 · 5분 공백 멈춤 · 나가면 멈춤 확인. 실제 로그인 · 아이패드는 미검증(준호 담당).
- 한계: 같은 도안으로 작품을 겹쳐 만들면 작품별 시간이 겹쳐 셈. 도안을 지우면 시간도 지워짐.
