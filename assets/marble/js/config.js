/**
 * CREW MARBLE — 온라인 설정 (공개돼도 되는 값만)
 * online: 데이터베이스 규칙 게시 + 익명 로그인 켜기 + 함수 배포 뒤 true (README.md 「온라인 켜기」). false 이면 한 기기로 함께 하기만 보임
 * Firebase 값은 이미 쓰는 프로젝트(assets/js/game-config.js)를 그대로 — 데이터는 marble/ 아래에만
 */
window.CM = window.CM || {};
CM.config = {
  online: false,
  deck: undefined, // 찬스카드 덱(비우면 chance.js 의 DECK)
  region: "asia-southeast1",
  firebase: (window.JJ_GAME || {}).firebase || null,
};
// 개발용: 로컬 주소에서 ?cards=draft 를 붙이면 만들어 둔 새 찬스카드만 제안값으로 섞어 봄
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get("cards") === "draft") CM.config.deck = "draft";
// 개발용: 로컬 주소에서 ?emu 를 붙이면 Firebase 에뮬레이터로 연결
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("emu")) {
  CM.config = { online: true, emu: true, region: "asia-southeast1", firebase: { apiKey: "demo", projectId: "demo-marble", databaseURL: "http://127.0.0.1:9000?ns=demo-marble" } };
}
