/**
 * CREW MARBLE — 온라인 설정 (공개돼도 되는 값만)
 * online: false 이면 한 기기로 함께 하기만 보임. google: true 이면 사이트의 구글 로그인을 넘겨 씀(허용된 두 사람만 방을 만듦 — functions/marble 의 two, 초대 링크로 온 사람은 손님 로그인), 없으면 손님 로그인(시험 서버)
 * 데이터베이스는 다른 게임과 나눈 memoire-f8872-marble, 나머지 값은 이미 쓰는 프로젝트(assets/js/game-config.js) 그대로. 켜는 순서는 docs/marble/ONLINE.md
 */
window.CM = window.CM || {};
CM.config = {
  online: true,
  google: true,
  region: "asia-southeast1",
  firebase: window.JJ_GAME && JJ_GAME.firebase ? Object.assign({}, JJ_GAME.firebase, { databaseURL: "https://memoire-f8872-marble.asia-southeast1.firebasedatabase.app" }) : null,
};
// 개발용: 로컬 주소에서 ?emu 를 붙이면 Firebase 에뮬레이터로 연결
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("emu")) {
  CM.config = { online: true, emu: true, google: new URLSearchParams(location.search).has("two"), region: "asia-southeast1", firebase: { apiKey: "demo", projectId: "demo-marble", databaseURL: "http://127.0.0.1:9000?ns=demo-marble" } };
}
