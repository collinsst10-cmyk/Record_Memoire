# 캐피탈 딜 접속 안 되던 문제 (v6.15.1) — Claude

- 원인: PR #262(v6.14.5)가 `game-config.js` 를 `data-lazy` 로 바꿈. `capital-net.js` 는 시작할 때 이 값으로 접속 방식을 정하므로 옛 서버(Apps Script)로 정해졌고, 그 서버는 「넘겼음(moved)」으로 거절.
- 고침: `game-config.js` 한 줄만 처음부터 받음. 나머지 게임 파일은 열 때만 받는 그대로.
- 다시 생기지 않게 `scripts/test-game-boot.js` 에서 index.html 의 첫 화면 파일만으로 접속 방식을 확인.
- 사이트만 바뀜(서버 변경 없음). 실제 로그인 확인은 준호.
