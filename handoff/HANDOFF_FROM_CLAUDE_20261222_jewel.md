# HANDOFF · Claude · 2026-12-22 · 주얼 컬렉터 새로 만들기 (v6.13.0)

- 사용자: 「주얼 컬렉터 부분 스플렌더 게임 규칙을 기반으로 게임성 있게 모두 바꿔 · 조안이랑 재밌게 · 3~4명까지」. 원래 작업: ChatGPT `assets/jewel/index.html`(한 기기 12라운드 판) — 파일은 지우지 않고 놀이 공간 링크만 새 화면 `#/jewel` 로 바꿈. 그 파일에 있던 보석 6개 · 카드 그림 15장은 `assets/jewel/img/` 로 꺼내 씀.
- 규칙 `jewel-engine.js`(카드 90장 · 귀빈 10명은 새로 만든 구성, 목표 15점 · 짧은 판 10점), 컴퓨터 `jewel-bot.js`(토끼 · 너구리 · 부엉이, 같은 상태면 같은 수), 저장 `jewel-sync.js`: 온라인은 Firebase `memoire-game/jewel`(새 설정 없음), 한 기기 · 혼자는 localStorage. 화면 `views/jewel.js` · `jewel.css`(카드 크기는 `fit()`).
- 시험 `node scripts/test-jewel.js`(check.sh 에 추가). 미리보기 `?preview#/jewel`, 진행된 판 `?preview&jw=demo&jn=4#/jewel`, 두 휴대폰 흉내 `?preview&as=0` · `as=1`.
- 남은 일: 두 휴대폰 실제 확인(준호). 가족 · 친구가 각자 휴대폰으로 들어오는 것은 로그인 허용 이메일이 두 개라 아직 안 됨(한 기기로 함께는 됨).
