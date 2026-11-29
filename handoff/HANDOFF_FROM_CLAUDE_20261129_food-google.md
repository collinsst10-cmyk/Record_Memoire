# 맛집탐방 UI·UX 개편 · Google Maps 연동

- 작업 AI: Claude
- 작업 일시: 2026-11-29
- 기준 커밋: 690bc53
- 작업 브랜치: claude/food-google
- 수정 파일: 새 `assets/js/gplaces.js` · `구글지도_설정_안내.md`, `assets/js/views/food.js` · `assets/css/food.css`(개편), `assets/js/maps.js`(google 어댑터), `assets/js/maps-config.js`(googleKey · googleLimits), `assets/js/views/honeymoon.js`(foodCtx 에 cityOn 한 줄), `index.html`, `AGENTS.md`(현재 상태 두 줄)
- 주요 변경사항 및 목적:
  - 위: 도시 탭 + 「맛집 추가」, 검색 한 줄 + 나라 · 도시별 빠른 검색. 본문 45% 목록 / 55% Google Maps. 검색 결과 · 상세는 왼쪽 열 위에 겹쳐 떠서 지도를 가리지 않음. 등록 · 수정은 dialog
  - Leaflet · OSM · Overpass · Nominatim → Google Maps JavaScript · Places (New) · Geocoding
  - 방문 상태 네 가지. 예전 값은 읽을 때 옮김(후보 · 검토 · 보류 → 미정, 확정 → 예정, 예약 완료 기록 → 예약 완료) — 저장값은 사용자가 바꿀 때만 바뀜
  - Place ID 중심 저장, 별점 · 사진 등은 저장하지 않음, 좌표 30일. 예전 매장은 상세의 「Google 매장 연결」로 별점 연결
  - 관광지(여행장소) · 숙소(일정 · 경비)는 기존 자료로 위치만 찾음, 도시가 섞이지 않게 그날 머무는 도시로 구분
  - 선호도 · 메뉴 · 예약 · 대체 맛집 · 방문 기록은 상세의 접기 구역으로 유지. 일정 추가 시 지도 링크도 함께
- 테스트 결과: 데스크톱 1440×900 로컬 `?preview` + **모의 Google API** — 검색 · 저장 · 중복 방지 · 별점 정렬 · 상태 · 필터 · 일정 · 예산(중복 없음) · 예전 매장 연결 · 한도 오류 · 결과 없음 · 사진/별점 없음 · 키 없음 · 직접 등록 · 삭제 · 세 가지 보기 확인. 모바일은 범위 밖(한 줄 배치만 유지)
- 추가(사용자 요청): Google 매장 사진은 끔(`googlePhotos: false`, 요청 필드에서도 제외). 직접 올린 사진만 표시, 사진이 없으면 사진 칸 없음
- 미완료 작업: 실제 Google 응답 확인은 준호 담당(로그인 필요). 무료 체험 계정이라 **콘솔 하루 할당량을 걸지 못함** — 업그레이드하면 바로 설정 (`구글지도_설정_안내.md`)
- 주의사항: 키는 웹사이트 · API 3개로 제한한 공개 브라우저 키. 무료 체험(90일)이 끝나면 지도 · 검색이 멈춤. 매장 이름은 일정 · 예산 표시를 위해 이름표로 저장. 한 번의 기기 한도는 localStorage 기준이라 콘솔 할당량이 최종 안전장치
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
