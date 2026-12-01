# 카페 찾기 › 경남 추천 카페

- 작업 AI: Claude
- 작업 일시: 2026-12-01
- 기준 커밋: 18ca2c7
- 작업 브랜치: claude/cafe-gn-reco
- 수정 파일: 새 `assets/data/cafes/famous-gyeongnam.json` · `assets/js/views/cafe-reco.js`, `views/cafe-find.js`(지역 연결) · `views/cafes.js`(높이 맞춤) · `views/cafe-map.js`(FAMOUS_READY 에 경남), `assets/css/cafe-quest.css`, `index.html`
- 주요 변경사항 및 목적: 카페 찾기에서 경남을 고르면 아래에 추천 카페 카드(여행장소 추천 관광지와 같은 카드 · 유형 · 시군 · 이름 찾기 · 더 보기). 「+ 추가」는 바로 가보고 싶은 카페에 저장. 같은 자료가 카페 지도의 유명 카페로도 보임
- 자료: 경남 18개 시 · 군 256곳
  - 한국관광공사 여행 정보(TourAPI)에 카페로 소개된 곳 — ktriptips.com(관광공사 자료를 보여 주는 곳)의 경남 음식 842곳에서 2026-12-01 에 읽음. 식당 · 놀이 공간으로 잘못 분류된 26곳은 뺌
  - 이름 · 주소 · 좌표 · 대표 메뉴 · 최종 수정일(`updated`, 대부분 2026년)은 자료 그대로. 특징 · 유형은 소개 글에 적힌 말에서만 골라 냄(소개 글 자체는 옮기지 않음). 평점 · 순위 없음
  - 사진은 관광공사 서버 주소(tong.visitkorea.or.kr)를 그대로 부르고 「사진 한국관광공사」 표시. 256장 모두 열리는 것 확인. 사진마다의 공공누리 유형은 확인하지 못함
- 테스트 결과: 로컬 `?preview` PC 1440×900 — 표시, 유형 · 시군 · 이름 찾기, 더 보기(256곳), 추가 · 중복 방지, 다른 지역에서 숨김, 가보고 싶은 카페 · 지도 연동, 오류 없음
- 미완료 작업: 한 곳씩 폐업 여부를 대조하지는 않음(안내 문구 표시). 특징 글이 없는 곳 10곳
- 주의사항: 지역을 늘릴 때는 `famous-<시도>.json` + `cafe-reco.js` FILES + `cafe-map.js` FAMOUS_READY
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
