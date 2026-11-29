/**
 * 지도 서비스 설정 (설정 방법: 네이버지도_설정_안내.md)
 * ---------------------------------------------------------
 * naverKeyId : 네이버 클라우드 Maps → Application 의 「Client ID」. 브라우저에 보이는 공개 값이며,
 *              콘솔에 등록한 「Web 서비스 URL」에서만 동작합니다.
 * ⚠️ Client Secret 은 절대 여기에(저장소 어디에도) 적지 마세요. 이 사이트는 쓰지 않습니다.
 * 비어 있으면 지도 없이 목록으로 보이고, 나머지 기능은 그대로 동작합니다.
 */
window.JJ_MAPS = {
  naverKeyId: "vxfw8rlhjv",
  // Google Maps 브라우저 키 (여행 계획 › 맛집탐방). 설정 방법 · 요금: 구글지도_설정_안내.md
  // 「웹사이트 제한」과 「API 제한」을 반드시 건 키만 넣기. 비어 있으면 지도 · 검색 없이 목록과 직접 등록만 동작
  googleKey: "AIzaSyDVE0wNDNZvUR9ybbzRvTkeItJG7ika0eE",
  // Google 매장 사진 (Place Photos · 월 1,000장 무료). 사용자 요청(2026-11-29)으로 끔 — 직접 올린 사진만 보여 줌
  googlePhotos: false,
  // 사용 한도는 서버(apps-script/Code.gs 의 GMAPS_LIMITS_)에서 두 사람을 합쳐 관리
};
