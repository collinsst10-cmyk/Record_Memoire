// CREW MARBLE 방 판정 시험 — npm 설치 없이: node functions/test/marble.test.js
const A = require("assert"), { handle } = require("../marble/room.js");
let node = null, now = 1.8e12, n = 1;
const run = (uid, p) => { now += 100; const r = handle(node, uid, p, now, 77 + n++); if (r.node !== undefined) node = r.node; return r; };
const code = (f) => { try { f(); } catch (e) { return e.code; } return null; };
const R = () => JSON.parse(node.j), act = (uid, m, x) => run(uid, Object.assign({ op: "act", m, rev: R().game.rev }, x));
run("a", { op: "create", code: "123456", name: "가<b>", opt: { mode: "FOREVER", win: { tour: 1 } } });
A.equal(R().seats[0].name, "가b"); A.deepEqual(R().opt, { mode: "STANDARD", team: false });
A.equal(code(() => run("a", { op: "start" })), "rule");
run("b", { op: "join", name: "나" }); A.equal(run("b", { op: "join" }).node, undefined); run("c", { op: "join" }); run("d", { op: "join" }); A.equal(code(() => run("e", { op: "join" })), "full");
A.equal(code(() => run("b", { op: "start" })), "forbidden"); run("a", { op: "kick", seat: 3 }); A.deepEqual(Object.keys(node.m), ["a", "b", "c"]);
run("a", { op: "start" }); A.equal(R().status, "play"); A.equal(code(() => run("e", { op: "join" })), "started");
const ids = ["a", "b", "c"], cur = () => ids[R().game.turn], other = ids.find((x) => x !== cur());
A.equal(code(() => act(other, { k: "roll" })), "turn"); A.equal(code(() => act("e", { k: "roll" })), "forbidden");
const rev = R().game.rev, me = cur(); act(me, { k: "roll" }, { cid: "x1" });
A.equal(code(() => run(me, { op: "act", m: { k: "roll" }, rev })), "stale");           // 늦은 요청
A.equal(run(me, { op: "act", m: { k: "roll" }, rev, cid: "x1" }).dup, true);             // 같은 요청 두 번
A.equal(code(() => act(other, { k: "timeout" })), "early"); now += 70000; act(other, { k: "timeout" }); // 시간이 지나면 누구나 넘길 수 있음
run("a", { op: "leave" }); A.equal(R().host, "b"); A.ok(!R().game.players[0].alive); run("b", { op: "leave" }); A.equal(R().status, "end"); A.deepEqual(R().game.win.seats, [2]);
run("c", { op: "again" }); A.equal(R().status, "lobby"); run("c", { op: "leave" }); A.equal(node, null);
// 컴퓨터 자리: 방장만 · 빈자리만, 성향은 비공개 자리에만, 서버가 이어서 두고 사람 차례에서 멈춤
run("a", { op: "create", code: "123456", name: "가" }); run("b", { op: "join", name: "나" }); A.equal(code(() => run("b", { op: "com", seat: 2 })), "forbidden"); A.equal(code(() => run("a", { op: "com", seat: 1 })), "rule");
run("a", { op: "com", seat: 2, level: "smart" }); run("a", { op: "com", seat: 3, level: "easy" }); A.deepEqual(R().seats.map((x) => x.com), [undefined, undefined, "smart", "normal"]); A.deepEqual(Object.keys(node.m), ["a", "b"]);
A.equal(code(() => run("b", { op: "char", char: "wizard" })), "rule"); run("a", { op: "char", char: "traveler" }); run("b", { op: "char", char: "traveler" });
run("a", { op: "start" }); { const c = R().game.players.map((x) => x.char); A.deepEqual(c.slice(0, 2), ["traveler", "traveler"]); A.ok(c.every(Boolean)); A.equal(code(() => run("a", { op: "char", char: "investor" })), "started"); } const G = require("../marble/engine.js"), W = require("../marble/com.js"); A.deepEqual(Object.keys(node.x), ["2", "3"]); Object.values(node.x).forEach((v) => { A.ok(W.STYLES[v]); A.ok(!node.j.replace(/"char":"\w+"/g, "").includes(v)); });
for (let i = 0; i < 1500 && R().status === "play"; i++) { const g = R().game, k = G.actor(g); if (G.isCom(g)) { A.equal(code(() => act("a", { k: "timeout" })), "early"); now += 60000; act("b", { k: "timeout" }); } else act(["a", "b"][k], G.fallback(g)); A.ok(R().game.seq > g.seq); A.ok(R().game.log[0].n <= g.seq + 1); }
A.equal(R().status, "end"); A.deepEqual(Object.keys(R().styles), ["2", "3"]); run("a", { op: "again" }); A.equal(R().seats[2].com, "smart"); A.equal(R().styles, undefined); A.equal(node.x, undefined); run("a", { op: "leave" }); A.equal(R().host, "b"); run("b", { op: "leave" }); A.equal(node, null);
// 팀전: 방장만 편을 바꾸고, 시작하면 누가 어느 편인지 t 에(대기실 · 나간 사람은 없음)
run("a", { op: "create", code: "123456", name: "가", opt: { team: true } }); ["b", "c", "d"].forEach((u) => run(u, { op: "join" })); A.equal(node.t, undefined);
A.equal(code(() => run("b", { op: "swap", a: 0, b: 1 })), "forbidden"); A.equal(code(() => run("a", { op: "swap", a: 0, b: 7 })), "rule"); run("a", { op: "swap", a: 1, b: 2 });
run("a", { op: "start" }); A.deepEqual(node.t, { a: "b", c: "r", b: "b", d: "r" }); A.equal(code(() => run("a", { op: "swap", a: 0, b: 1 })), "forbidden");
{ const r = R(), b = JSON.parse(JSON.stringify(node)); r.game.players[0].alive = false; r.game.turn = 1; b.j = JSON.stringify(r); const o = handle(b, "c", { op: "act", m: { k: "quit" }, rev: r.game.rev }, now, 5); A.equal(o.node.t.a, "b"); } // 파산한 팀원도 팀 신호 · 음성은 계속
run("d", { op: "leave" }); A.deepEqual(node.t, { a: "b", c: "r", b: "b" }); A.equal(R().status, "play"); run("c", { op: "leave" }); A.equal(R().status, "end"); A.deepEqual(R().game.win.teams, [0]); A.deepEqual(node.t, { a: "b", b: "b" });
run("a", { op: "again" }); A.equal(node.t, undefined); run("a", { op: "leave" }); run("b", { op: "leave" }); A.equal(node, null);
console.log("CREW MARBLE 방 판정 시험 통과");
