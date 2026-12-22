// 조안이네 농장 두 휴대폰 잇기 시험 (node scripts/test-farm-sync.js) — Firebase 를 흉내 낸 저장소로 두 기기를 동시에 돌림
//  - 트랜잭션이 처음에 빈 값으로 불리거나 다시 불려도, 둘이 같은 밭을 눌러도, 잠깐 끊겨도 한 번씩만 반영되는지
const assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "../assets/js/farm-sync.js"), "utf8");
const E = require("../assets/js/farm-engine.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = {}, subs = {};
let failNext = 0, writes = 0;
const put = (k, v) => { if (v == null) delete store[k]; else store[k] = JSON.parse(JSON.stringify(v)); (subs[k] || []).forEach((f) => setTimeout(() => f({ val: () => store[k] || null }), 3 + Math.random() * 8)); };
function ref(k) {
  return {
    child: (c) => ref(k + "/" + c),
    on(_, f) { (subs[k] = subs[k] || []).push(f); setTimeout(() => f({ val: () => (k === ".info/connected" ? true : k === ".info/serverTimeOffset" ? 0 : store[k] || null) }), 5); return f; },
    off(_, f) { subs[k] = (subs[k] || []).filter((x) => x !== f); },
    set: async (v) => put(k, v), remove: async () => put(k, null), onDisconnect: () => ({ remove: async () => {}, cancel() {} }),
    async transaction(fn) {
      fn(null);                                   // 실제 SDK 는 아는 값이 없으면 먼저 빈 값으로 불러 봄
      const seen = JSON.stringify(store[k] || null); fn(JSON.parse(seen));
      await wait(5 + Math.random() * 10);
      if (failNext > 0) { failNext--; throw new Error("network"); }
      const v = fn(store[k] ? JSON.parse(JSON.stringify(store[k])) : null);  // 그사이 바뀌었으면 새 값으로 다시
      if (v === undefined) return { committed: false, snapshot: { val: () => store[k] } };
      writes++; put(k, v); return { committed: true, snapshot: { val: () => JSON.parse(JSON.stringify(v)) } };
    },
  };
}
function phone(who) {
  const box = { s: null, remote: [], err: [], online: false };
  const w = { firebase: { database: () => ({ ref }) }, JJ: { farmEngine: E, gameSync: { local: false, ready: true, boot: async () => {} } } };
  const ctx = vm.createContext({ window: w, JJ: w.JJ, document: { hidden: false, addEventListener() {}, removeEventListener() {} }, setTimeout, clearTimeout, Date, Math, JSON, Error, console });
  vm.runInContext(src, ctx);
  box.net = w.JJ.farmSync.open({ who, onState(s) { box.s = s; }, onRemote(b, m) { box.remote.push([b, m.k]); }, onOnline(v) { box.online = v; }, onError(e) { box.err.push(e.message); } });
  return box;
}
(async () => {
  const a = phone(0), b = phone(1); await wait(120);
  assert(a.s && b.s); assert.equal(JSON.stringify(a.s), JSON.stringify(b.s), "첫 농장이 하나만 생김"); assert(a.online && b.online);
  a.net.send({ k: "plant", p: 0, c: "carrot" }); b.net.send({ k: "plant", p: 0, c: "wheat" }); b.net.send({ k: "plant", p: 1, c: "wheat" }); // 같은 밭을 동시에
  await wait(400);
  assert.equal(JSON.stringify(a.s), JSON.stringify(b.s)); assert.equal(a.s.coins, 46, "씨앗 값은 두 번만"); assert.equal(a.s.stat.plant, 2);
  const w0 = writes; for (let i = 0; i < 2; i++) a.net.send({ k: "water", p: i }); await wait(300); assert.equal(writes - w0, 1, "잇달아 누른 것은 한 번에 저장");
  assert(b.remote.filter((x) => x[1] === "water").length === 2); assert.deepEqual([...b.s.plots[0].w], [0]);
  failNext = 2; b.net.send({ k: "water", p: 0 }); await wait(5200); assert.equal(a.s.plots[0].w.length, 2, "끊겼다 이어지면 다시 저장"); assert.equal(b.err.length, 0);
  assert.throws(() => a.net.send({ k: "water", p: 0 }), /이미/);
  a.net.close(); await wait(50); assert.equal(b.online, false); b.net.close();
  console.log("농장 두 휴대폰 잇기 시험 통과");
})().catch((e) => { console.error(e); process.exit(1); });
