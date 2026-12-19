/**
 * MÉMOIRE CAPITAL — 실시간(무료 Firebase) 켜기 (2026-12-19 · 공개돼도 되는 값만)
 * enabled: 데이터베이스 규칙 게시 + Apps Script 스크립트 속성(CAPITAL_FB_URL · CAPITAL_FB_SECRET) 뒤 true 로 (CAPITAL_설정_안내.md).
 *   false 이면 Apps Script 서버(폴링)로 동작 — 지금 운영 그대로. true 여도 서버에 비밀값이 없으면 저절로 폴링으로 돌아감.
 * functions: 유료 판정 서버(Firebase Cloud Functions, 사용자 2026-12-20 「유료로 바꿔」) — Blaze 전환 + 함수 배포 뒤 true 로 (CAPITAL_유료_설정_안내.md).
 *   false 이면 지금처럼 Apps Script 가 판정(1~3초). true 여도 함수에 닿지 못하면 그 화면은 Apps Script 로 계속.
 * Firebase 설정값은 추억 부자와 같은 프로젝트(assets/js/game-config.js 의 JJ_GAME.firebase)를 그대로 씀.
 *   추억 부자 없이 쓸 때만 firebaseConfig 에 { apiKey, authDomain, databaseURL, projectId, appId } 를 적음.
 */
window.JJ_CAPITAL = {
  enabled: true,   // 2026-12-19 사용자 「연결 완료」(규칙 게시 · 스크립트 속성 추가)
  functions: false,   // 사용자가 Blaze 전환 · GitHub 비밀값을 넣고 함수가 배포된 뒤 true
  region: "asia-southeast1",
  firebaseConfig: null,
};
