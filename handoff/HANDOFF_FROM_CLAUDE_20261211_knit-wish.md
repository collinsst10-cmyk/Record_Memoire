# HANDOFF · Claude · 2026-12-11 · 조안코안 뜨개 위시리스트 (v4.2)

- 요청: 「뜨개 wishlist 만들자」 → 조안코안 「위시리스트」 탭(#knit--wish).
- 파일: 새 `assets/js/views/knit-wish.js` · `assets/css/knit-wish.css`, `assets/js/knit.js`(wishes · wishState · PRIOS), `assets/js/views/knit.js`(탭 · editWip 의 seed · photoPicker label · 사진등록 쓰임), `apps-script/Code.gs`(wishes · knitVersion 5), `index.html`, `config.js`(4.2), AGENTS.md 한 줄.
- 서버 변경 있음 → 배포 때 deploy.yml 이 Apps Script 도 올림. 서버 갱신 전에는 위시가 기기에만 남고 갱신 뒤 올라감.
- 확인: 로컬 ?preview PC 1440 · iPad 가로 1080×810 · 휴대폰 390 — 담기 · 보기 · 수정 · 뜨기 시작(작품 연결) · 작품 삭제 시 위시로 복귀, check.sh 통과.
- 미검증: 실제 로그인 후 드라이브 저장(준호 담당), 실기기.
