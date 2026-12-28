// 우리 사이 시험 — 문항 · 점수 · 유형 · 짝 글과 서버 저장(Code.gs 를 가짜 드라이브에서 그대로 돌림)
const fs = require("fs"), vm = require("vm"), assert = require("assert"), path = require("path");
const { server } = require("./test-tradition.js");
const window = {}, store = {};
const ctx = vm.createContext({ window, console, CustomEvent: class {}, document: { dispatchEvent() {} }, localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } } });
ctx.JJ = window.JJ = { config: { people: ["준호", "조안"] }, diary: { me: () => -1 }, date: { today: () => 0, toISO: () => "2026-12-28" } };
["us16", "us", "us-deep", "us-talk"].forEach((f) => vm.runInContext(fs.readFileSync(path.join(__dirname, `../assets/js/${f}.js`), "utf8"), ctx));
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
assert.equal(call("settings", {}).usVersion, 2);

// 성격 유형 (OEJTS 1.2) — 채점식 · 네 글자 · 짝 글 · 서버 저장
const T = window.JJ.us16, all3 = Object.fromEntries(T.QUESTIONS.map((q) => [q.key, 3]));
assert.equal(T.QUESTIONS.length, 32);
assert.equal(T.AXES.flatMap((a) => a.plus.concat(a.minus)).sort((x, y) => x - y).join(), Array.from({ length: 32 }, (_, i) => i + 1).join(), "32문항이 한 번씩 쓰임");
T.score(all3).axes.forEach((a) => assert.deepEqual([a.n, a.pos, a.near], [24, 50, true]));
assert.equal(T.score(all3).flat, true);
// 원하는 유형 쪽으로 끝까지 답하기 (왼쪽 · 오른쪽 글이 채점 방향과 맞는지는 대표 문항으로)
const like = (type) => { const ans = {}; T.AXES.forEach((a, i) => { const hi = type[i] === a.high; a.plus.forEach((n) => (ans[`q${n}`] = hi ? 5 : 1)); a.minus.forEach((n) => (ans[`q${n}`] = hi ? 1 : 5)); }); return ans; };
const q = (n) => T.QUESTIONS[n - 1];
assert.ok(like("ESTJ").q19 === 1 && q(19).left.includes("말을 더 많이") && like("ESTJ").q15 === 5 && q(15).right.includes("신이"));
assert.ok(like("ENTJ").q24 === 1 && q(24).left.includes("큰 그림") && like("ENTJ").q12 === 5 && q(12).right.includes("미래"));
assert.ok(like("ESFJ").q30 === 5 && q(30).right.includes("소중") && like("ESFJ").q22 === 1 && q(22).left.includes("마음"));
assert.ok(like("ESTP").q21 === 5 && q(21).right.includes("미룬") && like("ESTP").q25 === 1 && q(25).left.includes("그때그때"));
assert.equal(Object.keys(T.TYPES).length, 16);
const every = Object.keys(T.TYPES).map((t) => { const s = T.score(like(t)); assert.deepEqual([s.type, s.near.length, s.flat], [t, 0, false]); assert.ok(s.axes.every((a) => a.d === 16 && a.pos === (a.letter === a.left ? 0 : 100))); assert.equal(T.care(s).dos.length, 3); return s; });
every.forEach((x) => every.forEach((y) => assert.ok(!/undefined|[{}]/.test(JSON.stringify([T.pair(x, y).title, T.pair(x, y).sum, T.pair(x, y).axes.map((a) => a.text)])), "짝 글")));
assert.match(T.pair(T.score(like("ISTJ")), T.score(like("ESTJ"))).axes[0].text, /^조안이는 어울리며, 준호는 혼자/);
const ty = { id: "ut-p0-2026-12-28", who: 0, date: "2026-12-28", ans: like("INFP") }, putT = (it) => call("usBulk", { ops: [{ coll: "types", item: it }] });
assert.equal(putT(ty).us.items.types.length, 1);
assert.equal(putT(ty).us.items.types[0].thanks, undefined);
for (const bad of [{ ...ty, ans: { q1: 6 } }, { ...ty, who: 3 }, { ...ty, id: "us-p0-2026-12-28" }]) assert.equal(putT(bad).code, "bad_request");
assert.equal(call("usGet", {}).us.items.results.length, 2, "애착 답은 그대로");

// 상담실 — 모든 유형 · 짝에서 빈칸 없이 이야기가 이어지는지
const K = window.JJ.usTalk, ends = [[1, 1], [6, 1], [1, 6], [6, 6], [3, 3], [2, 3]].map(([a, v]) => ({ ans: make(a, v, a) })), kinds = Object.keys(T.TYPES).map((t) => ({ ans: like(t) }));
const sound = (parts, min) => { assert.ok(parts.length >= min); parts.forEach((c) => assert.ok(c.name && c.ask && (c.say.length || c.points), c.name)); assert.ok(!/undefined|NaN|\{[A-Za-z]\}/.test(JSON.stringify(parts)), JSON.stringify(parts)); };
ends.forEach((x) => { [0, 1].forEach((w) => sound(K.heart(w, x), 9)); ends.forEach((y) => sound(K.heartBoth(x, y), 6)); });
kinds.concat({ ans: all3 }).forEach((x, i) => { sound(K.nature(i % 2, x, null), 9); ends.forEach((e) => sound(K.nature(1, x, e), 10)); kinds.forEach((y) => sound(K.natureBoth(x, y), 3)); });
console.log("우리 사이 시험 통과");
