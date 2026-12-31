# HANDOFF — Claude · PLAY 「심야 승강기」 (v9.0.0)

- 새로: `assets/elevator/`(독립 페이지, 구조는 그 README) · `scripts/elevator/` · 놀이 공간 다섯째 카드.
- 함께 하기(`js/net.js`): 준호 · 조안은 사이트 구글 로그인으로 `memoire-game/elevator` 에 바로 같이 들어감(이미 게시된 농장 규칙, 새 설정 없음). 다른 사람은 초대 링크로 CREW MARBLE 데이터베이스의 `elevator` 칸 — 규칙은 `database.rules.json`, 기존 deploy.yml 이 함께 올림.
- 확인: `scripts/elevator/net-check.cjs`(잇기 · 규칙 · 저절로 시작, 에뮬레이터). 실제 Firebase 와 실제 아이폰은 확인 전.
- 게임을 고친 뒤 올리기 직전: `?v=` 를 올리고 `python3 scripts/elevator/release.py`(소리 묶음 + index.html 의 pack.js · net.js 줄). 새 판을 합칠 때 겹치는 곳은 `assets/elevator/index.html` 하나뿐 — 새 판 것을 고르고 release.py 를 돌리면 됨.
