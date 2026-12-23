// 게임 서버 연결 시험 (node scripts/test-game-boot.js)
//  - 캐피탈 딜이 이름 붙은 Firebase 앱을 먼저 만들어 둔 뒤에도 농장 · 추억 부자가 기본 앱을 만드는지
//    (2026-12-22 v6.11.0: apps.length 로 봐서 기본 앱을 건너뛰어 농장이 「No Firebase App '[DEFAULT]'」 로 안 열렸음)
const assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "../assets/js/game-sync.js"), "utf8");
function run(apps) {
  const made = [];
  const fb = {
    apps,
    initializeApp(c, name) { const a = { name: name || "[DEFAULT]" }; apps.push(a); made.push(a.name); return a; },
    auth() { if (!apps.some((a) => a.name === "[DEFAULT]")) throw new Error("Firebase: No Firebase App '[DEFAULT]' has been created"); return { currentUser: { email: "a@example.com" }, onAuthStateChanged(f) { setTimeout(f, 0); return () => {}; } }; },
    database() { return { ref: () => ({}) }; },
  };
  const w = { firebase: fb, JJ_GAME: { firebase: { apiKey: "k", databaseURL: "https://example.invalid" } }, JJ: { gameEngine: {}, cloud: { enabled: true, user: () => ({ email: "a@example.com" }) } } };
  const ctx = vm.createContext({ window: w, JJ: w.JJ, document: { querySelector: () => ({}) }, localStorage: { getItem: () => null }, setTimeout, Promise, Date, JSON, Error, atob });
  vm.runInContext(src, ctx);
  return w.JJ.gameSync.boot().then(() => made);
}
(async () => {
  assert.deepEqual(await run([]), ["[DEFAULT]"], "앱이 하나도 없으면 기본 앱을 만듦");
  assert.deepEqual(await run([{ name: "memoire-capital" }, { name: "memoire-push" }]), ["[DEFAULT]"], "이름 붙은 앱만 있어도 기본 앱을 만듦");
  assert.deepEqual(await run([{ name: "[DEFAULT]" }]), [], "기본 앱이 있으면 다시 만들지 않음");
  console.log("게임 서버 연결 시험 통과");
})().catch((e) => { console.error(e); process.exit(1); });
