// CREW MARBLE 방 판정 시험 — npm 설치 없이: node functions/test/marble.test.js
const A = require("assert"), { handle } = require("../marble/room.js");
let node = null, now = 1.8e12, n = 1;
const run = (uid, p) => { now += 100; const r = handle(node, uid, p, now, 77 + n++); if (r.node !== undefined) node = r.node; return r; };
const code = (f) => { try { f(); } catch (e) { return e.code; } return null; };
const R = () => JSON.parse(node.j), act = (uid, m, x) => run(uid, Object.assign({ op: "act", m, rev: R().game.rev }, x));
run("a", { op: "create", code: "123456", name: "가<b>", opt: { rounds: 7, win: { tour: 1, rounds: 1 } } });
A.equal(R().seats[0].name, "가b"); A.equal(R().opt.rounds, 30); A.deepEqual(R().opt.win, { color: false, line: false, tour: true });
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
console.log("CREW MARBLE 방 판정 시험 통과");
