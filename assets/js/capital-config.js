/**
 * MÉMOIRE CAPITAL — 실시간(무료 Firebase) 켜기 (2026-12-19 · 공개돼도 되는 값만)
 * enabled: 데이터베이스 규칙 게시 + Apps Script 스크립트 속성(CAPITAL_FB_URL · CAPITAL_FB_SECRET) 뒤 true 로 (CAPITAL_설정_안내.md).
 *   false 이면 Apps Script 서버(폴링)로 동작 — 지금 운영 그대로. true 여도 서버에 비밀값이 없으면 저절로 폴링으로 돌아감.
 * 결제 · Blaze · Cloud Functions 없음 — 판정은 Apps Script, Firebase 는 무료 Spark 의 Realtime Database 만.
 * Firebase 설정값은 추억 부자와 같은 프로젝트(assets/js/game-config.js 의 JJ_GAME.firebase)를 그대로 씀.
 *   추억 부자 없이 쓸 때만 firebaseConfig 에 { apiKey, authDomain, databaseURL, projectId, appId } 를 적음.
 */
window.JJ_CAPITAL = {
  enabled: true,   // 2026-12-19 사용자 「연결 완료」(규칙 게시 · 스크립트 속성 추가)
  firebaseConfig: null,
};
