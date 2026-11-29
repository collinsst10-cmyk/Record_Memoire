# 카페탐방 네이버 지도 교체 · 지도 공통 연동

- 작업 AI: Claude
- 작업 일시: 2026-11-29
- 기준 커밋: b983603
- 작업 브랜치: claude/naver-map
- 수정 파일: 새 `assets/js/maps.js`(공통 연동) · `assets/js/maps-config.js`(공개 Client ID) · `네이버지도_설정_안내.md`, `assets/js/views/cafes.js`, `assets/css/cafes.css`, `assets/js/motion.js`(Claude 작업 — 비교하지 않는 요소에 `.jj-map` 추가만), `index.html`, `AGENTS.md`
- 주요 변경사항 및 목적:
  - Leaflet + OSM · Nominatim → 네이버 지도(Maps JavaScript API v3, `oapi.map.naver.com` · `ncpKeyId`). 카페 화면은 `JJ.maps` 어댑터만 부름
  - `providerFor`: 카페 · 국내 여행 → naver, 해외 여행 → google(자리만, API 호출 없음). 여행계획 화면은 바꾸지 않음
  - 지도 화면: 남는 높이에 맞춤(푸터 숨김), 카페마다 표식 하나, 팝업(사진 · 이름 · 주소 · 방문 여부 · 최근 방문일 · 사람별 평균 평점 · 상세/네이버 지도/길찾기), 카페가 없으면 경남권
  - 등록 · 수정: 지도 클릭 · 핀 끌기 · 위도/경도 저장 · 위치 지우기 · 네이버 링크. 「주소로 찾기」와 저장 시 자동 위치는 Geocoding 을 선택했을 때만
  - 실패(키 없음 · 인증 실패 · 네트워크) 시 지도 자리에 카페 목록, 나머지 기능 유지. 인증 실패 후에는 새로고침 전까지 다시 호출하지 않음
- 데이터 구조: `cafes` 에 `naverLink` 추가(선택). 기존 `lat` · `lng` 등은 그대로. 서버(Code.gs) 변경 없음
- 테스트 결과: 로컬 `?preview` PC 1440×900 — 키 없음 · 잘못된 키(실제 네이버 스크립트의 인증 실패) · 모의 네이버 객체로 표식/필터/팝업/클릭/끌기/주소 찾기/저장 확인, 세로 스크롤 없음. **유효한 Client ID 로 실제 네이버 지도에서 지도 표시 · 표식 · 필터 · 팝업 · 지도 클릭 · 핀 끌기 · 주소로 찾기(Geocoding) · 저장 확인.** 길찾기 링크 도착지는 확인하지 못함
- 네이버 콘솔 설정(2026-11-29): Application `RecordMem`, Dynamic Map(일 1,000 · 월 10,000) · Geocoding(일 100 · 월 1,000), 한도 초과 사용 안 함, 대표 계정 확인됨, URL 은 운영 주소와 localhost
- 미완료 작업: 운영 사이트에서 로그인 후 확인(준호)
- 주의사항: 네이버 지도 웹 길찾기 주소는 공식 문서가 없는 형식
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
