# 전국 유명 카페 자료 (카페탐방 › 카페 지도)

지도에 골드 별 표식으로 보이는 「유명 카페」입니다. 시 · 도마다 한 파일(`famous-<시도>.json`), 지도에서 그 지역을 볼 때만 읽습니다.

- 파일 이름: seoul busan daegu incheon gwangju daejeon ulsan sejong gyeonggi gangwon chungbuk chungnam jeonbuk jeonnam gyeongbuk gyeongnam jeju
- 파일을 추가하면 `assets/js/views/cafe-map.js` 의 `FAMOUS_READY` 에 그 시 · 도를 적습니다 (없는 파일은 부르지 않음).
- 한 곳: `{ id, name, sido, sigungu, address, lat, lng, types[], feature, link, source, basis, updated }`
  - `id`: 출처의 식별자 (`wd-` Wikidata 번호 등) — 개인 컬렉션에 추가하면 카페의 `ext` 로 남아 중복 표식이 생기지 않음
  - `types`: `assets/js/cafe-quest.js` 의 유형 키. 확인된 것만
  - `source` · `basis` · `updated`: 자료 출처, 유명 카페로 넣은 근거, 확인한 날

## 지키는 것

- **확인할 수 있는 자료만** 넣습니다. 좌표 · 주소 · 평점 · 리뷰 수 · 순위를 지어내지 않습니다. 모르는 칸은 비워 둡니다.
- 검색 결과에 나왔다는 이유만으로 넣지 않습니다. 근거(`basis`)를 적을 수 있는 곳만.

## 경남 (2026-12-01, 사용자 요청)

- 256곳. 한국관광공사 여행 정보에 카페로 소개된 곳(`id` 는 `kto-` + 관광공사 콘텐츠 번호). 카페 찾기의 추천 카페 카드와 카페 지도가 같이 씀
- 더 있는 칸: `menu`(대표 메뉴) · `img`(관광공사 사진 주소, 「사진 한국관광공사」 표시). `feature` 는 소개 글에서 확인되는 특징만 골라 적음(글을 그대로 옮기지 않음), `updated` 는 관광공사 자료의 최종 수정일(없으면 확인한 날)

## 지금 (2026-11-30)

- Wikidata 에 좌표와 함께 카페로 등재된 국내 3곳뿐입니다 (서울 · 경기 · 제주 한 곳씩, CC0). 주소는 Wikidata 에 없어 비워 둠.
- 키 없이 쓸 수 있는 공개 자료로는 이 이상 채우기 어렵습니다. 넓히려면 한국관광공사 TourAPI(공공데이터포털, 무료 키 · 공공누리)의
  「카페/전통찻집」 분류를 받아 같은 모양으로 만드는 방법이 있습니다 — 키 발급은 사용자 승인 후.
