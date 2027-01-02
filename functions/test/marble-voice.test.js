// CREW MARBLE 팀 음성 허락 시험 — npm 설치 없이: node functions/test/marble-voice.test.js
const A = require("assert"), { handle } = require("../marble/room.js"), V = require("../marble/voice.js");
let node = null, now = 1.8e12, n = 1, lost = null; const ALL = { mode: "all" };
const run = (uid, p, pol) => { now += 100; const r = handle(node, uid, p, now, 31 + n++, pol); if (r.node !== undefined) { node = r.node; lost = r.lost; } return r; }, R = () => JSON.parse(node.j);
const pickAll = () => { JSON.parse(node.j).seats.forEach((x, k) => { if (x && x.uid) run(x.uid, { op: "pick", card: k }); }), JSON.parse(node.j).seats.forEach((x) => { if (x && x.uid && JSON.parse(node.j).load) run(x.uid, { op: "loaded" }); }); }; // 선공 카드
const fill = (pol, com) => { node = null; run("a", { op: "create", code: "123456", name: "가", opt: { team: true } }); ["b", "c", "d"].forEach((u, i) => (com && i === 2 ? run("a", { op: "com", seat: 3 }) : (run(u, { op: "join", name: u }), run("a", { op: "let", uid: u, yes: true }), 0))); ["b", "c", "d"].forEach((u, i) => { if (!(com && i === 2)) run(u, { op: "ready", on: true }); }); run("a", { op: "start" }, pol); pickAll(); };
fill(ALL); A.deepEqual(node.v, { a: "b", b: "r", c: "b", d: "r" });                                   // 자리 0 · 2 = BLUE, 1 · 3 = RED
A.ok(!JSON.parse(node.j).v);
fill({ mode: "off", who: { a: { ok: true }, c: { ok: true } } }); A.equal(node.v, undefined);          // 모두 끔
fill({ mode: "pick", who: { a: { ok: true }, c: { ok: true }, b: { ok: true } } }); A.deepEqual(node.v, { a: "b", c: "b" }); // 허락한 학생만, 팀에 혼자면 없음
fill({ mode: "all", who: { d: { ok: false } } }); A.deepEqual(node.v, { a: "b", c: "b" });              // 막은 학생
fill(ALL, true); A.deepEqual(node.v, { a: "b", c: "b" });                                              // 컴퓨터 팀원뿐인 팀
// 진행 중: 수를 둬도 그대로 · 파산해도 그대로 · 나가면 그 팀만 꺼짐
fill(ALL); const seat = R().game.turn, id = ["a", "b", "c", "d"][seat]; run(id, { op: "act", m: { k: "roll" }, rev: R().game.rev }); A.equal(Object.keys(node.v).length, 4); A.deepEqual(lost, []);
{ const r = R(); r.game.players[0].alive = false; const x = V.attach(node, Object.assign({}, node, { j: JSON.stringify(r) })); A.equal(x.node.v.a, "b"); }
run("b", { op: "leave" }); A.deepEqual(node.v, { a: "b", c: "b" }); A.deepEqual(lost.map((x) => x.join()).sort(), ["r,b", "r,d"]);
// 설정을 바꾸면 진행 중인 방에도: 막기 → 풀기
let x = V.attach(node, node, { mode: "all", who: { c: { ok: false } } }); A.equal(x.node.v, undefined); A.equal(x.lost.length, 2); A.deepEqual(V.attach(x.node, x.node, ALL).node.v, { a: "b", c: "b" });
// 신고: 음성을 쓰는 사람만, 두 사람은 이 판 동안 다시 안 켜짐, 다음 판에는 풀림
fill(ALL); A.throws(() => V.report(node, "zz", {}, now)); x = V.report(node, "a", { why: "<b>" }, now); A.deepEqual(x.report, { at: now, code: "123456", by: "a", byN: "가", who: "c", whoN: "c", why: "etc" }); node = x.node;
A.deepEqual(node.v, { b: "r", d: "r" }); A.deepEqual(V.attach(node, node, ALL).node.v, { b: "r", d: "r" }); A.throws(() => V.report(node, "c", {}, now));
run("a", { op: "act", m: { k: "quit" }, rev: R().game.rev }); A.deepEqual(node.vs, { "a|c": true });
run("b", { op: "leave" }); run("d", { op: "leave" }); if (R().status !== "end") run("c", { op: "leave" }); if (node) { A.equal(node.v, undefined); A.equal(node.vs, undefined); }
// 대기실: 팀전으로 정하면 자리 번호로 편 · 개인전이면 모두 함께 · 바꾸거나 나가면 바로 끊김
const room = (pol, team = true) => { node = null; run("a", { op: "create", code: "123456", name: "가", opt: { team } }, pol); ["b", "c", "d"].forEach((u) => { run(u, { op: "join", name: u }); A.ok(!(node.v || {})[u]); run("a", { op: "let", uid: u, yes: true }, pol); }); };
room(ALL, false); A.deepEqual(node.v, { a: "p", b: "p", c: "p", d: "p" }); // 사람 넷 개인전
 run("a", { op: "set", opt: { team: true } }, ALL); A.deepEqual(node.v, { a: "b", b: "r", c: "b", d: "r" }); run("a", { op: "set", opt: { team: false } }, ALL); A.deepEqual(node.v, { a: "p", b: "p", c: "p", d: "p" }); A.equal(lost.length, 4);
room({ mode: "off" }); A.equal(node.v, undefined); room({ mode: "pick", who: { b: { ok: true }, d: { ok: true } } }); A.deepEqual(node.v, { b: "r", d: "r" });
room(ALL); run("b", { op: "ready", on: true }); A.equal(Object.keys(node.v).length, 4); run("a", { op: "swap", a: 0, b: 1 }, ALL); A.deepEqual(node.v, { a: "r", b: "b", c: "b", d: "r" }); A.deepEqual(lost.map((x) => x.join()).sort(), ["b,a", "r,b"]);
run("d", { op: "leave" }); A.deepEqual(node.v, { b: "b", c: "b" }); A.deepEqual(lost.map((x) => x.join()).sort(), ["r,a", "r,d"]); run("a", { op: "kick", seat: 2 }); A.equal(node.v, undefined);
room(ALL); ["b", "c", "d"].forEach((u) => run(u, { op: "ready", on: true })); run("a", { op: "start" }, ALL); pickAll(); A.deepEqual(lost, []); A.equal(Object.keys(node.v).length, 4); // 시작해도 끊기지 않음
room(ALL); node = V.report(node, "a", {}, now).node; A.deepEqual(node.v, { b: "r", d: "r" }); run("a", { op: "swap", a: 0, b: 1 }, ALL); run("a", { op: "swap", a: 2, b: 3 }, ALL); A.ok(!node.v.a && !node.v.c && node.v.b && node.v.d); // 신고한 둘은 편을 바꿔도
["b", "c", "d"].forEach((u) => run(u, { op: "ready", on: true })); run("a", { op: "start" }, ALL); pickAll(); A.deepEqual(Object.keys(node.v).sort(), ["b", "d"]); // 시작해도 다시 안 켜짐
// 개인전: 사람이 둘에서 넷 모두 함께 · 컴퓨터는 세지 않음 · 셋째가 와도 둘은 그대로 · 시작해도 이어짐 · 끝나면 꺼짐
const duo = (pol) => { node = null; run("a", { op: "create", code: "123456", name: "가", opt: { team: false } }, pol); A.equal(node.v, undefined); run("b", { op: "join", name: "나" }); A.equal(node.v, undefined); run("a", { op: "let", uid: "b", yes: true }, pol); };
duo({ mode: "off" }); A.equal(node.v, undefined); duo({ mode: "all", who: { b: { ok: false } } }); A.equal(node.v, undefined);
duo(ALL); A.deepEqual(node.v, { a: "p", b: "p" }); run("a", { op: "com", seat: 2 }); A.deepEqual(node.v, { a: "p", b: "p" });
run("a", { op: "set", opt: { team: true } }, ALL); A.equal(node.v, undefined); A.equal(lost.length, 2); run("a", { op: "set", opt: { team: false } }, ALL); A.deepEqual(node.v, { a: "p", b: "p" }); // 편이 갈리면 상대 팀과는 안 됨
run("c", { op: "join", name: "다" }); A.deepEqual(node.v, { a: "p", b: "p" }); run("a", { op: "let", uid: "c", yes: true }, ALL); A.deepEqual(node.v, { a: "p", b: "p", c: "p" }); A.deepEqual(lost, []);
run("c", { op: "leave" }, ALL); A.deepEqual(node.v, { a: "p", b: "p" }); A.deepEqual(lost, [["p", "c"]]); // 다시 둘이 되면
duo(ALL); run("b", { op: "ready", on: true }); run("a", { op: "start" }, ALL); A.deepEqual(lost, []); pickAll(); A.equal(R().status, "play"); A.deepEqual(node.v, { a: "p", b: "p" });
x = V.report(node, "a", {}, now); A.equal(x.report.who, "b"); A.equal(x.node.v, undefined); run("b", { op: "leave" }); A.equal(R().status, "end"); A.equal(node.v, undefined);
// 셋 이상에서 신고: 누구인지 골라야 하고, 두 사람만 빠지고 나머지는 이어짐
room(ALL, false); A.throws(() => V.report(node, "a", {}, now)); A.throws(() => V.report(node, "a", { who: "a" }, now)); A.throws(() => V.report(node, "a", { who: "zz" }, now)); x = V.report(node, "a", { who: "c" }, now); A.equal(x.report.who, "c"); A.deepEqual(x.node.v, { b: "p", d: "p" }); A.deepEqual(V.attach(x.node, x.node, ALL).node.v, { b: "p", d: "p" });
room({ mode: "all", who: { d: { ok: false } } }, false); A.deepEqual(node.v, { a: "p", b: "p", c: "p" }); // 막힌 사람만 빠짐
// 선생님이 정하기 전의 처음 값: 운영 off · 시험 서버만 다르게, 선생님이 정하면 그 값
const db = (v) => ({ ref: () => ({ get: async () => ({ val: () => v }) }) });
(async () => {
  A.equal((await V.readPolicy(db(null))).mode, "off"); A.equal((await V.readPolicy(db(null), "all")).mode, "all"); A.equal((await V.readPolicy(db({ mode: "off" }), "all")).mode, "off"); A.equal((await V.readPolicy(db({ who: {} }), "x")).mode, "off");
  console.log("CREW MARBLE 팀 음성 허락 시험 통과");
})().catch((e) => { console.error(e); process.exit(1); });
