# 맛집탐방 API 사용량 관리 · 상단 고정 검색

- 작업 AI: Claude
- 작업 일시: 2026-11-29
- 기준 커밋: feeb7a7
- 작업 브랜치: claude/food-usage
- 수정 파일: `apps-script/Code.gs`(gmapsUsage · gmapsUse · gmapsWarn, gmapsVersion 1), `assets/js/gplaces.js` · `maps.js` · `maps-config.js` · `cloud.js`(연결 한 줄) · `views/food.js`, `assets/css/food.css`, `index.html`
- 주요 변경사항 및 목적:
  - 모든 Google 요청(지도 열기 · 검색 · 상세 · 현지어 이름 · 사진 · 위치 찾기)은 보내기 전에 서버에서 예약(`JJ.gplaces.reserve`). 서버가 잠금 안에서 확인 · 집계하고 허용된 만큼만 보냄. 확인 실패 · 옛 서버 · 미리보기 · 기록 손상이면 막음. **새 Google 호출을 추가하면 반드시 reserve 를 거칠 것**
  - 한도는 Code.gs 의 `GMAPS_LIMITS_` (하루 · 월, 월은 무료 한도의 95%). 하루는 한국 자정, 월은 태평양 시간 월초. 두 사람 합산, 스크립트 속성 `GMAPS_USAGE` 에 저장
  - 경고 팝업은 사람별 · 종류별 하루(한 달)에 한 번 — 서버가 기억
  - 검색 + 사용량 줄을 여행계획 고정 메뉴 아래에 고정(실제 높이를 따라감)
- 테스트 결과: 서버는 실제 Code.gs 를 Node 에서 실행(한도 · 부분 허용 · 자정/월초 경계 · 잠금 실패 · 손상 · 1000회). 화면은 1440×900 로컬 + 모의 Google + 실제 Code.gs 로직(한도 도달 · 새로고침 · 다른 사용자 · 월 중단 · 복구 · 오프라인 · 45건 동시 요청). 모바일은 범위 밖
- 미완료 작업: 로그인 후 확인(준호 담당), Google Cloud 공식 사용량과 비교, 콘솔 할당량(체험 계정이라 수정 불가)
- 주의사항: 키가 브라우저에 있어 개발자 도구로 키를 직접 쓰면 앱 집계를 거치지 않음. 배포 전에 열어 둔 탭은 새로고침 전까지 집계되지 않음. Google 라이브러리 내부 재시도는 셀 수 없음. 배포 전 사용량은 0 부터 시작
- 서버(Apps Script) 재배포 필요: 예 (deploy.yml 이 자동으로)
- 인수인계 상태: PR 대기
