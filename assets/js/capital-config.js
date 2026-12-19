/**
 * MÉMOIRE CAPITAL — 실시간 서버(Firebase) 켜기 (Part 1.5, 2026-12-19 · 공개돼도 되는 값만)
 * enabled: Cloud Functions 배포(사용자 단계 · CAPITAL_설정_안내.md)가 끝난 뒤 true 로.
 *   false 이면 예전 Apps Script 서버(폴링)로 동작 — 지금 운영 그대로.
 * Firebase 설정값은 추억 부자와 같은 프로젝트(assets/js/game-config.js 의 JJ_GAME.firebase)를 그대로 씀.
 *   추억 부자 없이 쓸 때만 firebaseConfig 에 { apiKey, authDomain, databaseURL, projectId, appId } 를 적음.
 * 허용 이메일은 여기 적지 않음(Functions 환경 변수 CAPITAL_ALLOWED_EMAILS).
 */
window.JJ_CAPITAL = {
  enabled: false,
  region: "asia-southeast1",
  firebaseConfig: null,
};
