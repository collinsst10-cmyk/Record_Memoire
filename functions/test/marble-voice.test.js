// CREW MARBLE 팀 음성 허락 시험 — npm 설치 없이: node functions/test/marble-voice.test.js
const A = require("assert"), { handle } = require("../marble/room.js"), V = require("../marble/voice.js");
let node = null, now = 1.8e12, n = 1, lost = null; const ALL = { mode: "all" };
const run = (uid, p, pol) => { now += 100; const r = handle(node, uid, p, now, 31 + n++, pol); if (r.node !== undefined) { node = r.node; lost = r.lost; } return r; }, R = () => JSON.parse(node.j);
const fill = (pol, com) => { node = null; run("a", { op: "create", code: "123456", name: "가", opt: { team: true } }); ["b", "c", "d"].forEach((u, i) => (com && i === 2 ? run("a", { op: "com", seat: 3 }) : (run(u, { op: "join", name: u }), run("a", { op: "let", uid: u, yes: true }), 0))); ["b", "c", "d"].forEach((u, i) => { if (!(com && i === 2)) run(u, { op: "ready", on: true }); }); A.equal(node.v, undefined); run("a", { op: "start" }, pol); };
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
// 신고: 음성을 쓰는 사람만, 그 팀은 이 판 동안 다시 안 켜짐, 다음 판에는 풀림
fill(ALL); A.throws(() => V.report(node, "zz", {}, now)); x = V.report(node, "a", { why: "<b>" }, now); A.deepEqual(x.report, { at: now, code: "123456", by: "a", byN: "가", who: "c", whoN: "c", why: "etc" }); node = x.node;
A.deepEqual(node.v, { b: "r", d: "r" }); A.deepEqual(V.attach(node, node, ALL).node.v, { b: "r", d: "r" }); A.throws(() => V.report(node, "c", {}, now));
run("a", { op: "act", m: { k: "quit" }, rev: R().game.rev }); A.deepEqual(node.vs, { b: true });
run("b", { op: "leave" }); run("d", { op: "leave" }); if (R().status !== "end") run("c", { op: "leave" }); if (node) { A.equal(node.v, undefined); A.equal(node.vs, undefined); }
console.log("CREW MARBLE 팀 음성 허락 시험 통과");
