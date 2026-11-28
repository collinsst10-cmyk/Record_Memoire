/**
 * 사이트 기본 설정
 * 이름, 시작일 등 두 사람에 대한 정보는 이 파일에서만 바꾸면 전체 화면에 반영됩니다.
 * (현재 값은 화면 확인용 예시입니다.)
 */
window.JJ = window.JJ || {};

JJ.config = {
  siteName: "Record JJ",
  tagline: "두 사람의 시간을 천천히 기록하는 곳",

  // 두 사람의 이름 — 홈 표지의 큰 제목과 탭 제목에 영문 이름이 들어갑니다.
  people: ["준호", "조안"],
  peopleEn: ["Junho", "Joan"],
  // 전체 이름 — 맛집탐방의 등록자 · 선호도 표시 (사용자 요청 2026-11-29)
  peopleFull: ["김준호", "김조안"],

  // 처음 함께하기 시작한 날 (예시) — "함께한 지 N일" 계산 기준
  togetherSince: "2023-04-08",

  // 기록 화면에서 선택하는 앨범 분류 — data.js 의 albums id 와 일치해야 합니다.
  defaultAlbum: "daily",
};
