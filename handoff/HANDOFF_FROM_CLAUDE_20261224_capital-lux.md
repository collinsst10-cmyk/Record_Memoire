# 캐피탈 딜 디자인 개편 (v6.16.0)

- 브랜치 claude/project-thread-wy0nvl · 기준 54ad6d0 · 상태 PR 대기 · 서버 배포 필요(아래 「덱 · 공항 · 인프라」)
- 새 `assets/css/capital-lux.css`(capital-map.css 뒤) + `assets/img/capital/lux/`. 도시 · 액션 카드 앞면은 그대로.
- 되돌리려면 index.html 의 capital-lux.css 한 줄과 로고 · 문장 `<img>`(views/capital.js · capital-juice.js)만 빼면 됨.
- 시험: check.sh · test-capital · test-capital-bot · test-game-boot 통과, 휴대폰 가로/세로 · 아이패드 가로 · PC 캡처. 실제 기기는 사용자 확인.

## 추가 요청 네 가지 (같은 PR)
- 카드 받기: `views/capital.js` `showIn`(기본전 · 크게 보여 준 뒤 손패로) · `draftIn`(장기전 고르기 자리로 한 번 뒤집히며) · `part`(손패가 비켜 줌).
- 공항 · 인프라: 새 그림 `art/*-night` · `*-snow`(카드 앞면 `art/card/` 포함), 색은 장기전도 검정 · 흰색. 청록 · 올리브 그림은 지움.
- 단계 전환 · 그 뒤 판: `stageFx` · `capital-fx.js`(불꽃, 판에서는 양 끝 가장자리만) · 틀 `rim-*`. 카드 뒤에는 그림 · 움직임 없음.
- 중앙은행 회수: `showReserve` 금고 장면. 서버가 정한 1.5초 · 2.5초 안에서 비율로 움직임(규칙 · 서버 변경 없음).


## 덱 · 공항 · 인프라 (같은 PR, **서버 배포 필요** — capital-core 가 바뀜: Apps Script + Functions)
- 인프라 카드만 덱에 한 장 더(기본형 3장 · 장기전 4장), 세트는 그대로 2장(`capital-core.js` `sizeOf` · `extra`). 전에 시작한 판(`infra3` 없음)은 예전 장수. 새 그림 `utility-03`(컨테이너 항만). 안 쓰는 그림: `art/utility-04-snow` · `art/card/utility-04-snow` · `lux/tray`(지워도 됨).
- 인천(가운데 관제탑 터미널) · 하네다(도쿄만 활주로에 내리는 비행기 — 붉은 달 그림은 「판타지」라 바꿈) 새 그림 — 둘이 비슷해 보인다는 사용자 의견.
- 덱: `lux/deck.webp` 여섯 칸, 남은 장수에 따라 두께를 고름(`--dk`). 기록: 왼쪽 세로 그림 타일 3장(`histPic`).
- 판 그림에 기록 · 턴종료 · 덱 · 완성 도시 칸을 파 넣음(자리 변수 `--z*`, 판 그림을 바꾸면 같이 고칠 것). 보험 = 우산 대신 얼굴의 면역 빛(`.cap-immune`), 건물 = `badge-house`(은) · `badge-hotel`(금).
- 마주 보는 판(`capital-hero.css`, 마지막에 로드): 얼굴 액자 = `.cap-stat` 그대로 모양만 바꿈 · 판 그림 `lux/board-*`. AGENTS.md 「CAPITAL 마주 보는 판」 참고.

## v6.17.1 · v6.17.2 (PR #272)
- v6.17.1: `capital-fx.js` 가 `JJ.capitalFx` 를 덮어써 `emit` 이 사라지던 오류(판이 다시 그려지지 않음) 수정.
- v6.17.2: 액션 카드 연출 층 `capital-act.js/.css`(그리기 전 `plan()` 으로 옛 자리를 재고, 그린 뒤 `run()`), 메달 크기 고정 · 배경 장식 피하기, 금고 · 도시 반응. 확인: 컴퓨터 상대로 두 판 끝까지, 오류 없음. 실기기 확인은 준호 담당.
