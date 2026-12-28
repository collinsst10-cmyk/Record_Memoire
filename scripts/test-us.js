// 우리 사이 시험 — 문항 · 점수 · 유형 · 짝 글과 서버 저장(Code.gs 를 가짜 드라이브에서 그대로 돌림)
const fs = require("fs"), vm = require("vm"), assert = require("assert"), path = require("path");
const { server } = require("./test-tradition.js");
const window = {}, store = {};
const ctx = vm.createContext({ window, console, CustomEvent: class {}, document: { dispatchEvent() {} }, localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } } });
ctx.JJ = window.JJ = { config: { people: ["준호", "조안"] }, diary: { me: () => -1 }, date: { today: () => 0, toISO: () => "2026-12-28" } };
vm.runInContext(fs.readFileSync(path.join(__dirname, "../assets/js/us.js"), "utf8"), ctx);
const U = window.JJ.us;
// 묶음별로 「마음의 정도」를 주면 거꾸로 세는 문항은 뒤집어 답함
const make = (a, v, us = 4) => Object.fromEntries(U.QUESTIONS.map((q) => { const n = q.set === "a" ? a : q.set === "v" ? v : us; return [q.key, q.flip ? 8 - n : n]; }));

const n = (s) => U.QUESTIONS.filter((q) => q.set === s).length;
assert.equal(new Set(U.QUESTIONS.map((q) => q.key)).size, U.QUESTIONS.length, "문항 키가 겹침");
assert.deepEqual([n("a"), n("v")], [18, 18]);
// 원문(ECR-R)에서 거꾸로 세는 문항 — 9 · 11 / 20 22 26~31 33~36 번
const flips = (s) => U.QUESTIONS.filter((q) => q.set === s && q.flip).map((q) => Number(q.key.slice(1))).sort((x, y) => x - y).join();
assert.equal(flips("a"), "9,11");
assert.equal(flips("v"), [20, 22, 26, 27, 28, 29, 30, 31, 33, 34, 35, 36].map((x) => x - 18).join());
assert.equal(U.FACETS.flatMap((f) => f.keys).sort().join(), U.QUESTIONS.filter((q) => "av".includes(q.set)).map((q) => q.key).sort().join(), "설명 묶음이 36문항을 한 번씩");
U.AREAS.forEach(([k]) => { assert.equal(n(k), 2); assert.ok(U.ACTS.some((x) => x.area === k)); });
for (const [a, v, t, maybe] of [[1, 1, "S", ""], [6, 1, "A", ""], [1, 6, "V", ""], [6, 6, "F", ""], [2, 3, "S", "V"], [3, 2, "A", "S"], [3, 3, "A", "F,S,V"], [2, 4, "V", "S"], [4, 5, "F", ""]]) {
  const s = U.score(make(a, v));
  assert.deepEqual([s.a, s.v, s.type, s.maybe.join(), s.flat], [a, v, t, maybe, false], `${a} ${v} ${s.type} ${s.maybe}`);
  assert.ok(!/undefined|NaN/.test(U.why(s)));
}
assert.equal(U.score(Object.fromEntries(U.QUESTIONS.map((q) => [q.key, 4]))).flat, true, "모두 같은 번호");
for (const x of "SAVF") for (const y of "SAVF") { const p = U.pair(x, y); assert.ok(p.title && p.talk && !/[{}]|undefined/.test(p.good + p.care), x + y); }
assert.ok(U.pair("V", "A").good.startsWith("조안이는 마음을 잇고 준호는"));
assert.equal(U.fill("{P}가", 0), "조안이가");
assert.equal(U.fill("{P}가", 1), "준호가");
const s0 = U.score({ ...make(1, 1), mend1: 1, mend2: 2 }), s1 = U.score(make(2, 2));
const list = U.areas(s0, s1);
assert.equal(list[4].key, "mend");
assert.equal(U.plan({ wish: "song" }, { wish: "song" }, list).map((x) => x.key).join(), "song,pause,sorry");

const S = server(), call = (action, payload, token = "login") => S.post({ action, token, payload });
const item = { id: "us-p0-2026-12-28", who: 0, date: "2026-12-28", ans: make(2, 3), thanks: "고마워", wish: "song" };
const put = (it, token) => call("usBulk", { ops: [{ coll: "results", item: it }] }, token);
assert.equal(call("usGet", {}, "").ok, false);
assert.equal(put(item).us.items.results.length, 1);
assert.equal(put({ ...item, thanks: "더 고마워" }).us.items.results.length, 1, "같은 날은 바뀜");
assert.equal(put({ ...item, id: "us-p1-2026-12-28", who: 1 }, "login2").us.items.results.length, 2);
for (const bad of [{ ...item, who: 2 }, { ...item, id: "us-p1-2026-12-28" }, { ...item, ans: { a1: 8 } }, { ...item, ans: {} }, { ...item, date: "x" }]) assert.equal(put(bad).code, "bad_request");
assert.equal(call("usBulk", { ops: [{ coll: "did", item: { id: "ud-hug", act: "hug", date: "2026-12-28" } }] }).us.items.did.length, 1);
assert.equal(call("usBulk", { ops: [{ coll: "did", id: "ud-hug", del: true }] }).us.items.did.length, 0);
assert.equal(call("usGet", {}).us.items.results[0].thanks, "더 고마워");
assert.equal(call("settings", {}).usVersion, 1);
console.log("우리 사이 시험 통과");
