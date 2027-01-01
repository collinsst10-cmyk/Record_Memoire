# HANDOFF — Claude · PLAY 「심야 승강기」 (v9.0.0)

- 새로: `assets/elevator/`(독립 페이지, 구조는 그 README) · `scripts/elevator/` · 놀이 공간 다섯째 카드.
- 함께 하기(`js/net.js`): 준호 · 조안은 사이트 구글 로그인으로 `memoire-game/elevator` 에 바로 같이 들어감(이미 게시된 농장 규칙, 새 설정 없음). 다른 사람은 초대 링크로 CREW MARBLE 데이터베이스의 `elevator` 칸 — 규칙은 `database.rules.json`, 기존 deploy.yml 이 함께 올림.
- 확인: `scripts/elevator/net-check.cjs`(잇기 · 규칙 · 저절로 시작, 에뮬레이터). 실제 Firebase 와 실제 아이폰은 확인 전.
- 게임을 고친 뒤 올리기 직전: `?v=` 를 올리고 `python3 scripts/elevator/release.py`(소리 묶음 + index.html 의 pack.js · net.js 줄). 새 판을 합칠 때 겹치는 곳은 `assets/elevator/index.html` 하나뿐 — 새 판 것을 고르고 release.py 를 돌리면 됨.
- v9.0.1: 화면 비율이 다른 두 휴대폰에서 한 층이 끝없이 되풀이되던 것을 고침(판 계산은 둘 다 방장의 값, 같은 층에서 또 어긋나면 빈 층으로). 원래 작업: Claude 화면팀 1, 53aba95e.
- v9.4.0(나이트메어와 함께 올림): 끊기며 기는 주민 · 비명 지르는 남자의 빠진 소리를 넣음(원래 작업: Claude 화면팀 1, ce44b46d). 소리 묶음 pack1 도 바뀜.
- v9.4.0 에 첫 화면 「노말」 → 「일반」과 「모드」 이름표도 함께(화면팀 1, f822378b). 저장값은 그대로.
- v9.7.1: 새 난이도 화면(`js/pick.js`, 층마다 뚫린 창 셋), 문이 닫힐 때 귀신이 창으로 튀던 것 고침(화면팀 1, 1ac008b9).
- v9.7.4: 1층에 도착할 때 처음부터 로비가 보이게 고침(화면팀 1, a23a8154). 심연(`js/abyss.js`)은 들어 있지만 아직 고를 수 없음.
- v9.10.0: 새 난이도 심연(60층, 헬을 깨면 열림. 화면팀 1 · 기획팀 15, e2699ba4).
- v9.12.0: 점수 · 최고 기록, 승강기 안 이벤트 다섯, 내려가는 동안의 귀신, 부수는 연출 · 나방 자주, 고친 호랑이(테스트판 108판, 98a601a4).
