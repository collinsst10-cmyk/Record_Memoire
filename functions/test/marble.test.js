// CREW MARBLE 방 판정 시험 — npm 설치 없이: node functions/test/marble.test.js
const A = require("assert"), { handle } = require("../marble/room.js");
let node = null, now = 1.8e12, n = 1;
const run = (uid, p) => { now += 100; const r = handle(node, uid, p, now, 77 + n++); if (r.node !== undefined) node = r.node; return r; };
// 들어오기 = 신청 + 방장이 받기, 시작 = 모두 준비 + 방장이 시작
const join = (uid, x) => { run(uid, Object.assign({ op: "join" }, x)); run(R().host, { op: "let", uid, yes: true }); };
const start = () => { const r = R(); r.seats.forEach((x) => { if (x && x.uid && x.uid !== r.host) run(x.uid, { op: "ready", on: true }); }); run(r.host, { op: "start" }); };
const code = (f) => { try { f(); } catch (e) { return e.code; } return null; };
const R = () => JSON.parse(node.j), act = (uid, m, x) => run(uid, Object.assign({ op: "act", m, rev: R().game.rev }, x));
run("a", { op: "create", code: "123456", name: "가<b>", opt: { mode: "FOREVER", win: { tour: 1 } } });
A.equal(R().seats[0].name, "가b"); A.deepEqual(R().opt, { mode: "STANDARD", team: false });
A.equal(code(() => run("a", { op: "start" })), "rule");
// 들어오기: 방장이 받아야 자리에 앉고, 그 전에는 방을 볼 수 없음
A.equal(run("b", { op: "join", name: "나" }).wait, true); A.deepEqual(node.w, { b: "wait" }); A.deepEqual(Object.keys(node.m), ["a"]); A.equal(run("b", { op: "join", name: "나" }).node, undefined);
A.equal(code(() => run("b", { op: "let", uid: "b", yes: true })), "forbidden"); run("a", { op: "let", uid: "b", yes: true }); A.equal(node.w, undefined); A.equal(R().seats[1].name, "나"); A.equal(run("b", { op: "join" }).node, undefined);
for (let i = 0; i < 3; i++) { run("z", { op: "join" }); run("a", { op: "let", uid: "z", yes: false }); A.deepEqual(node.w, { z: "no" }); } A.equal(code(() => run("z", { op: "join" })), "refused");
run("y", { op: "join" }); run("y", { op: "leave" }); A.deepEqual(R().wait, []); join("c"); join("d"); A.equal(code(() => run("e", { op: "join" })), "full");
// 준비: 모두 준비해야 시작, 설정이나 참가자가 바뀌면 풀림
A.equal(code(() => run("a", { op: "start" })), "rule"); ["b", "c", "d"].forEach((u) => run(u, { op: "ready", on: true })); run("a", { op: "set", opt: { mode: "QUICK" } }); A.ok(R().seats.every((x) => !x.ready));
["b", "c", "d"].forEach((u) => run(u, { op: "ready", on: true })); run("c", { op: "ready", on: false }); A.equal(code(() => run("a", { op: "start" })), "rule");
A.equal(code(() => run("b", { op: "start" })), "forbidden"); run("a", { op: "kick", seat: 3 }); A.deepEqual(Object.keys(node.m), ["a", "b", "c"]); A.ok(R().seats.every((x) => !x || !x.ready));
start(); A.equal(R().status, "play"); A.deepEqual(R().ids, ["a", "b", "c"]); A.ok(R().ver); A.equal(code(() => run("e", { op: "join" })), "started");
const ids = ["a", "b", "c"], cur = () => ids[R().game.turn], other = ids.find((x) => x !== cur());
A.equal(code(() => act(other, { k: "roll" })), "turn"); A.equal(code(() => act("e", { k: "roll" })), "forbidden");
const rev = R().game.rev, me = cur(); act(me, { k: "roll" }, { cid: "x1" });
A.equal(code(() => run(me, { op: "act", m: { k: "roll" }, rev })), "stale");           // 늦은 요청
A.equal(run(me, { op: "act", m: { k: "roll" }, rev, cid: "x1" }).dup, true);             // 같은 요청 두 번
A.equal(code(() => act(other, { k: "timeout" })), "early"); now += 70000; act(other, { k: "timeout" }); // 시간이 지나면 누구나 넘길 수 있음
run("a", { op: "leave" }); A.equal(R().host, "b"); A.ok(!R().game.players[0].alive); run("b", { op: "leave" }); A.equal(R().status, "end"); A.deepEqual(R().game.win.seats, [2]);
run("c", { op: "again" }); A.equal(R().status, "lobby"); run("c", { op: "leave" }); A.equal(node, null);
// 컴퓨터 자리: 방장만 · 빈자리만, 성향은 비공개 자리에만, 서버가 이어서 두고 사람 차례에서 멈춤
run("a", { op: "create", code: "123456", name: "가" }); join("b", { name: "나" }); A.equal(code(() => run("b", { op: "com", seat: 2 })), "forbidden"); A.equal(code(() => run("a", { op: "com", seat: 1 })), "rule");
run("a", { op: "com", seat: 2, level: "smart" }); run("a", { op: "com", seat: 3, level: "easy" }); A.deepEqual(R().seats.map((x) => x.com), [undefined, undefined, "smart", "normal"]); A.deepEqual(Object.keys(node.m), ["a", "b"]);
A.equal(code(() => run("b", { op: "char", char: "wizard" })), "rule"); run("a", { op: "char", char: "traveler" }); run("b", { op: "char", char: "traveler" });
start(); { const c = R().game.players.map((x) => x.char); A.deepEqual(c.slice(0, 2), ["traveler", "traveler"]); A.ok(c.every(Boolean)); A.equal(code(() => run("a", { op: "char", char: "investor" })), "started"); } const G = require("../marble/engine.js"), W = require("../marble/com.js"); A.deepEqual(Object.keys(node.x), ["2", "3"]); Object.values(node.x).forEach((v) => { A.ok(W.STYLES[v]); A.ok(!node.j.replace(/"char":"\w+"/g, "").includes(v)); });
for (let i = 0; i < 1500 && R().status === "play"; i++) { const g = R().game, k = G.actor(g); if (G.isCom(g)) { A.equal(code(() => act("a", { k: "timeout" })), "early"); now += 60000; act("b", { k: "timeout" }); } else act(["a", "b"][k], G.fallback(g)); A.ok(R().game.seq > g.seq); A.ok(R().game.log[0].n <= g.seq + 1); }
A.equal(R().status, "end"); A.deepEqual(Object.keys(R().styles), ["2", "3"]); run("a", { op: "again" }); A.equal(R().seats[2].com, "smart"); A.equal(R().styles, undefined); A.equal(node.x, undefined); run("a", { op: "leave" }); A.equal(R().host, "b"); run("b", { op: "leave" }); A.equal(node, null);
// 팀전: 방장만 편을 바꾸고, 시작하면 누가 어느 편인지 t 에(대기실 · 나간 사람은 없음)
run("a", { op: "create", code: "123456", name: "가", opt: { team: true } }); ["b", "c", "d"].forEach((u) => join(u)); A.equal(node.t, undefined);
A.equal(code(() => run("b", { op: "swap", a: 0, b: 1 })), "forbidden"); A.equal(code(() => run("a", { op: "swap", a: 0, b: 7 })), "rule"); run("a", { op: "swap", a: 1, b: 2 });
start(); A.deepEqual(node.t, { a: "b", c: "r", b: "b", d: "r" }); A.equal(code(() => run("a", { op: "swap", a: 0, b: 1 })), "forbidden");
{ const r = R(), b = JSON.parse(JSON.stringify(node)); r.game.players[0].alive = false; r.game.turn = 1; b.j = JSON.stringify(r); const o = handle(b, "c", { op: "act", m: { k: "quit" }, rev: r.game.rev }, now, 5); A.equal(o.node.t.a, "b"); } // 파산한 팀원도 팀 신호 · 음성은 계속
run("d", { op: "leave" }); A.deepEqual(node.t, { a: "b", c: "r", b: "b" }); A.equal(R().status, "play"); run("c", { op: "leave" }); A.equal(R().status, "end"); A.deepEqual(R().game.win.teams, [0]); A.deepEqual(node.t, { a: "b", b: "b" });
run("a", { op: "again" }); A.equal(node.t, undefined); run("a", { op: "leave" }); run("b", { op: "leave" }); A.equal(node, null);
// 선공 대결: 높은 순서대로, 같은 합만 다시, 팀전은 번갈아
{ const { duel } = require("../marble/order.js"); let tie = 0; for (let i = 1; i < 400; i++) for (const [n, t] of [[2, false], [3, false], [4, false], [4, true]]) {
  const d = duel(n, t, G.rng(i * 7 + n)), one = d.rolls[0], sum = (k) => one[k][0] + one[k][1]; A.deepEqual(d.order.slice().sort(), [0, 1, 2, 3].slice(0, n)); if (d.rolls.length > 1) tie++;
  A.equal(sum(d.order[0]), Math.max(...Object.keys(one).map(sum))); if (t) A.ok(d.order.every((k, j) => k % 2 === d.order[j % 2] % 2) && d.order[0] % 2 !== d.order[1] % 2); else d.order.forEach((k, j) => { if (j) A.ok(sum(d.order[j - 1]) >= sum(k)); }); } A.ok(tie > 50); }
// 끝까지: 기록은 끝난 순간 한 번, 자리를 비우면 컴퓨터가 대신, 돌아오면 본인
run("a", { op: "create", code: "123456", name: "준호" }); join("b", { name: "조안" }); start(); A.deepEqual(R().game.log[0].order, R().game.order); A.equal(R().game.turn, R().game.order[0]);
{ const off = "ab"[G.actor(R().game)], on = off === "a" ? "b" : "a"; const skip = () => { now += 200000; return act(on, { k: "timeout" }); }; skip(); A.equal(R().game.players["ab".indexOf(off)].away, 1);
  run(off, { op: "back" }); A.equal(R().game.players["ab".indexOf(off)].away, 0); A.equal(run(off, { op: "back" }).node, undefined);
  let done = null; for (let i = 0; i < 4000 && R().status === "play"; i++) { const g = R().game, k = "ab"[G.actor(g)], o = k === on ? act(on, G.fallback(g)) : skip(); if (o.score) { A.equal(done, null); done = o.score; } } A.equal(R().status, "end"); A.ok(done); A.deepEqual(Object.keys(done.all), ["a", "b"]); const x = done.all.a; A.equal(x.me, 0); A.equal(x.odd, false); A.equal(x.p.filter((v) => v.win).length > 0, true); A.equal(x.p[1].u, "b"); A.ok(x.ops > 10 && x.out > 1000);
  run("b", { op: "again" }); A.equal(R().status, "lobby"); A.deepEqual(R().seats.map((v) => v && v.uid), ["a", "b", null, null]); A.equal(R().ids, undefined); }
// 다 함께 그만두기: 모두 좋다고 해야 하고 기록이 없음. 기권한 경기는 odd
start(); run("a", { op: "stop", yes: true }); A.equal(R().status, "play"); run("b", { op: "stop", yes: false }); A.equal(R().stop, undefined); run("a", { op: "stop", yes: true }); { const o = run("b", { op: "stop", yes: true }); A.equal(R().status, "lobby"); A.equal(o.score, undefined); }
start(); { const o = run("b", { op: "leave" }); A.equal(o.score.all.a.odd, true); A.equal(o.score.all.b.odd, true); }
// 방장이 끊기면 이어받기(서버가 끊김을 확인했을 때만)
run("a", { op: "again" }); join("b"); A.equal(code(() => run("b", { op: "claim" })), "rule"); run("b", { op: "claim", gone: true }); A.equal(R().host, "b");
// 규칙 버전: 진행 중인 경기는 시작할 때의 숫자로
{ const K = require("../marble/pack.js"), E = require("../marble/economy.js"); start(); const o = JSON.parse(K.base); o.economy.salary = [1, 1, 1, 1, 1]; const j = JSON.parse(node.j), t = JSON.stringify(o); const old = j.ver; let miss = null; j.ver = "rnew"; node.j = JSON.stringify(j); try { run("a", { op: "back" }); } catch (e) { miss = e; } A.equal(miss.code, "need"); A.equal(miss.ver, "rnew"); A.throws(() => K.learn("rnew", t));
  const crypt = (() => { const m = require("fs").readFileSync(require.resolve("../marble/pack.js"), "utf8").match(/function mark[^\n]+/)[0]; return new Function(m + "; return mark")(); })(); K.learn(crypt(t), t); K.use(crypt(t)); A.equal(E.salary[0], 1); A.equal(typeof E.at, "function"); K.use(old); A.notEqual(E.salary[0], 1); }
console.log("CREW MARBLE 방 판정 시험 통과");
