# 접속 빠르게 (2026-12-26, Claude)

- 왜: 첫 화면이 Apps Script 응답(`list` + `settings`)을 다 받을 때까지 열리지 않았음(사용자 「접속이 점점 느려지는듯」).
- `cloud.js`: 추억 · 설정 사본을 localStorage `jj.saved` 에 두고 먼저 연 뒤 `catchUp` 이 새로 받아 바꿔 끼움. 유효한 로그인 + 같은 이메일일 때만 읽음. 로그아웃 · 다른 계정 · 권한 없음이면 지움.
- `anniversaries` · `trips`: 목록 전체를 올리는 저장이라, 새 기록이 오기 전에는 보내지 않고 고친 것만 새 기록 위에 얹어 보냄(`showSaved` · `JJ.mergeById`). 이 순서를 바꾸면 상대가 바꾼 것을 덮을 수 있음.
- `events.fresh`: 받는 사이 일정을 고쳤으면 다시 읽음.
- `Code.gs` `boot`: `list` + `settings` 한 번에. 예전 서버면 두 번에 나눠 받음. 시험 `scripts/test-boot.js`.
- `update-check.js`: 3초 뒤가 아니라 바로 확인.
- 남은 것: 버전 숫자는 배포 직전에 최신 main 기준으로 올림. 실제 로그인 · 실제 휴대폰 확인은 준호.
