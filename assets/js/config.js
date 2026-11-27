/**
 * 사이트 기본 설정
 * 이름, 시작일 등 두 사람에 대한 정보는 이 파일에서만 바꾸면 전체 화면에 반영됩니다.
 * (현재 값은 화면 확인용 예시입니다.)
 */
window.JJ = window.JJ || {};

JJ.config = {
  siteName: "Record JJ",
  tagline: "두 사람의 시간을 천천히 기록하는 곳",

  // 두 사람의 호칭 — 실제 이름으로 바꿔 주세요.
  people: ["나", "조안"],

  // 처음 함께하기 시작한 날 (예시) — "함께한 지 N일" 계산 기준
  togetherSince: "2023-04-08",

  // 기록 화면에서 선택하는 앨범 분류 — data.js 의 albums id 와 일치해야 합니다.
  defaultAlbum: "daily",
};
