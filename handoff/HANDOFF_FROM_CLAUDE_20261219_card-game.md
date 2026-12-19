# HANDOFF — Claude · 2026-12-19 · 추억 부자 카드 게임 (v5.0)

- 요청: 사진 속 카드 게임처럼 조안이와 둘이 하는 게임. 사용자 결정: 각자 휴대폰으로 대전, 게임판만 Firebase 실시간 저장소.
- 바뀐 파일: 새 `assets/js/game-engine.js`(규칙) · `game-sync.js`(Firebase / 미리보기 localStorage) · `game-config.js`(설정값 비어 있음) · `views/game.js` · `assets/css/game.css` · `scripts/test-game.js` · `게임_설정_안내.md`, `index.html` · `router.js` · `config.js`(5.0), AGENTS.md 한 줄.
- 검증: `node scripts/test-game.js`(400판 끝까지 · 카드 수 보존), 로컬 `?preview&as=0/1` 두 탭으로 임대료 · 막기 · 내기 · 세트 보기 확인. Firebase 실연결 · 휴대폰 실기기는 미검증(설정값 받은 뒤 준호 확인).
- 남은 일: 사용자가 Firebase 프로젝트를 만들어 `firebaseConfig` 를 주면 `game-config.js` 에 넣기.
