# HANDOFF · Claude · 2026-12-20 · 놀이 공간 · 캐피탈 딜 (v6.4)

- 사용자: 「가족이나 친구랑 노는 공간」 「이 게임 이름을 캐피탈 딜이라고 하자」.
- PLAY 머리 메뉴 → `#/playroom`(새 `views/playroom.js` · `playroom.css`): 게임 카드 목록(캐피탈 딜 `#play` · 추억 부자 `#game`) + 「다음 게임 자리」. 새 게임은 `GAMES` 에 한 줄.
- 캐피탈 딜 주소는 그대로 `#play`(푸시 · 알림 띠가 이 주소를 씀). 머리의 추억 부자 칸은 빼고 PLAY 하나로(전체 시트 「놀이」엔 셋 다).
- 화면 글자만 「캐피탈 딜」/CAPITAL DEAL 로 — 코드 이름(capital-*, JJ.capital*)·주석·서버 속성 이름은 그대로. 카드 그림에 박힌 MÉMOIRE 글자는 사용자 그림이라 손대지 않음.
- Code.gs 는 알림 제목 3줄만 → 배포 때 서버 단계 돎. 검증: check.sh 통과, ?preview 캡처(PC · 휴대폰 · 경기판).
- 남은 일: 가족 · 친구가 들어오려면 로그인 허용 이메일(Apps Script · Firebase 규칙)을 늘려야 함 — 사용자 결정 전.
