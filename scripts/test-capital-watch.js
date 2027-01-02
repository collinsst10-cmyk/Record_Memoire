// 캐피탈 딜 알림 구독(capital-net.js 의 watch): 경기 화면이 열려 있는 동안은 공개 판을 두 번 받지 않고, 나가면 다시 들음
//   node scripts/test-capital-watch.js
const fs = require("fs"), vm = require("vm"), path = require("path"), A = require("assert");
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), room = (status) => ({ id: "r1", status, host: "a", guest: "b", names: {} });
let heard = null, view = null;
const ref = { on: (_, f) => { heard = f; f({ val: () => JSON.stringify({ room: room("invited") }) }); }, off: (_, f) => { if (heard === f) heard = null; } };
const app = { name: "", auth: () => ({ signInWithCredential: async () => {} }), database: () => ({ ref: () => ref }) };
const w = {
  JJ: { config: {}, cloud: { enabled: true, api: async () => ({}) }, capitalFb: { create: () => ({ onView: (f) => { view = f; }, onStatus() {}, start: async () => ({ live: true }), view: () => null, close() { view = null; }, call: async () => {} }) } },
  JJ_CAPITAL: { enabled: true, functions: true }, JJ_GAME: { firebase: { apiKey: "k", databaseURL: "u" } },
  firebase: { apps: [], initializeApp: () => app, auth: { GoogleAuthProvider: { credential: () => ({}) } }, database: {} }, addEventListener() {},
};
const ctx = vm.createContext({ window: w, JJ: w.JJ, CapitalCore: {}, location: { hostname: "x", search: "" }, URLSearchParams, localStorage: { getItem: () => "t" }, sessionStorage: { getItem: () => null }, document: { hidden: false, querySelector: () => true }, setTimeout, clearTimeout, setInterval, clearInterval, console, Date, Math, JSON, Error, Set });
vm.runInContext(fs.readFileSync(path.join(__dirname, "../assets/js/capital-net.js"), "utf8"), ctx);
(async () => {
  const N = w.JJ.capitalNet, got = []; N.watch((r) => got.push(r && r.status)); await wait(20);
  A.ok(heard); A.deepEqual(got, ["invited"]);
  await N.call("state"); A.equal(heard, null, "경기 중에는 알림 구독이 쉼"); view({ room: room("active") }); A.equal(got.pop(), "active", "쉬는 동안에도 방 상태는 넘어옴");
  N.close(); A.ok(heard, "나가면 다시 들음"); N.close(); A.equal(N.mode(), "firebase");
  console.log("캐피탈 딜 알림 구독: 한 번만 받음 · 나가면 다시 들음"); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
