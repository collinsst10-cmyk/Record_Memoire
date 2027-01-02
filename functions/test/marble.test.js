// CREW MARBLE 방 판정 시험 — npm 설치 없이: node functions/test/marble.test.js
const A = require("assert"), { handle } = require("../marble/room.js");
let node = null, now = 1.8e12, n = 1;
const run = (uid, p) => { now += 100; const r = handle(node, uid, p, now, 77 + n++); if (r.node !== undefined) node = r.node; return r; };
// 들어오기 = 신청 + 방장이 받기, 시작 = 모두 준비 + 방장이 시작(deal) + 저마다 선공 카드 고르기
const join = (uid, x) => { run(uid, Object.assign({ op: "join" }, x)); run(R().host, { op: "let", uid, yes: true }); };
const deal = () => { const r = R(); r.seats.forEach((x) => { if (x && x.uid && x.uid !== r.host) run(x.uid, { op: "ready", on: true }); }); run(r.host, { op: "start" }); };
const open = () => R().seats.forEach((x) => { if (x && x.uid && R().load) run(x.uid, { op: "loaded" }); }); // 저마다 판을 다 열었다고 알림
const start = () => { deal(); R().seats.forEach((x, k) => { if (x && x.uid) run(x.uid, { op: "pick", card: k }); }); open(); };
const code = (f) => { try { f(); } catch (e) { return e.code; } return null; };
const R = () => JSON.parse(node.j), act = (uid, m, x) => run(uid, Object.assign({ op: "act", m, rev: R().game.rev }, x));
run("a", { op: "create", code: "123456", name: "가<b>", opt: { mode: "FOREVER", win: { tour: 1 } } });
A.equal(R().seats[0].name, "가b"); A.deepEqual(R().opt, { mode: "STANDARD", team: false, map: "world" });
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
run("a", { op: "com", seat: 2, level: "master" }); A.equal(R().seats[2].com, "master"); run("a", { op: "com", seat: 2, level: "smart" }); run("a", { op: "com", seat: 3, level: "easy" }); A.deepEqual(R().seats.map((x) => x.com), [undefined, undefined, "smart", "normal"]); A.deepEqual(Object.keys(node.m), ["a", "b"]);
A.equal(code(() => run("b", { op: "char", char: "wizard" })), "rule"); run("a", { op: "char", char: "traveler" }); run("b", { op: "char", char: "traveler" });
run("b", { op: "char", char: "random" }); A.equal(R().seats[1].char, undefined); A.equal(R().seats[1].any, 1); run("b", { op: "char", char: "traveler" }); A.equal(R().seats[1].any, undefined); // 랜덤은 시작할 때까지 아무 직업도 적히지 않음
start(); { const c = R().game.players.map((x) => x.char); A.deepEqual(c.slice(0, 2), ["traveler", "traveler"]); A.ok(c.every(Boolean)); A.equal(code(() => run("a", { op: "char", char: "investor" })), "started"); } const G = require("../marble/engine.js"), W = require("../marble/com.js"); A.deepEqual(Object.keys(node.x), ["2", "3"]); Object.values(node.x).forEach((v) => { A.ok(W.STYLES[v]); A.ok(!node.j.replace(/"char":"\w+"/g, "").includes(v)); });
for (let i = 0; i < 1500 && R().status === "play"; i++) { const g = R().game, k = G.actor(g); if (G.isCom(g)) { A.equal(code(() => act("a", { k: "timeout" })), "early"); now = Math.max(now + 60000, g.due); act("b", { k: "timeout" }); } else act(["a", "b"][k], G.fallback(g)); A.ok(R().game.seq > g.seq || (g.pend && g.pend.k === "parity")); A.ok(R().game.log[0].n <= g.seq + 1); }
A.equal(R().status, "end"); A.deepEqual(Object.keys(R().styles), ["2", "3"]); run("a", { op: "again" }); A.equal(R().seats[2].com, "smart"); A.equal(R().styles, undefined); A.equal(node.x, undefined); run("a", { op: "leave" }); A.equal(R().host, "b"); run("b", { op: "leave" }); A.equal(node, null);
// 팀전: 방장만 편을 바꾸고, 시작하면 누가 어느 편인지 t 에(대기실 · 나간 사람은 없음)
run("a", { op: "create", code: "123456", name: "가", opt: { team: true } }); ["b", "c", "d"].forEach((u) => join(u)); A.equal(node.t, undefined);
A.equal(code(() => run("b", { op: "swap", a: 0, b: 1 })), "forbidden"); A.equal(code(() => run("a", { op: "swap", a: 0, b: 7 })), "rule"); run("a", { op: "swap", a: 1, b: 2 });
start(); A.deepEqual(node.t, { a: "b", c: "r", b: "b", d: "r" }); A.equal(code(() => run("a", { op: "swap", a: 0, b: 1 })), "forbidden");
{ const r = R(), b = JSON.parse(JSON.stringify(node)); r.game.players[0].alive = false; r.game.turn = 1; b.j = JSON.stringify(r); const o = handle(b, "c", { op: "act", m: { k: "quit" }, rev: r.game.rev }, now, 5); A.equal(o.node.t.a, "b"); } // 파산한 팀원도 팀 신호 · 음성은 계속
run("d", { op: "leave" }); A.deepEqual(node.t, { a: "b", c: "r", b: "b" }); A.equal(R().status, "play"); run("c", { op: "leave" }); A.equal(R().status, "end"); A.deepEqual(R().game.win.teams, [0]); A.deepEqual(node.t, { a: "b", b: "b" });
run("a", { op: "again" }); A.equal(node.t, undefined); run("a", { op: "leave" }); run("b", { op: "leave" }); A.equal(node, null);
// 선공 카드: 번호가 작은 사람부터, 겹치지 않음, 고른 카드 그대로, 팀전은 번갈아, 치우치지 않음
{ const { deal: D, SIZE } = require("../marble/order.js"), first = [0, 0, 0, 0]; for (let i = 1; i < 4000; i++) for (const [n, t] of [[2, false], [3, false], [4, false], [4, true]]) {
  const d = D(n, t, G.rng(i * 7919 + n), { 0: 5, 1: 2 }), num = (k) => d.deck[d.picks[k]]; A.equal(d.picks[0], 5); A.equal(d.picks[1], 2); A.equal(new Set(Object.values(d.picks)).size, n); A.deepEqual(d.deck.slice().sort(), [1, 2, 3, 4, 5, 6].slice(0, SIZE)); A.deepEqual(d.order.slice().sort(), [0, 1, 2, 3].slice(0, n));
  A.equal(num(d.order[0]), Math.min(...d.order.map(num))); if (t) A.ok(d.order.every((k, j) => k % 2 === d.order[j % 2] % 2) && d.order[0] % 2 !== d.order[1] % 2); else d.order.forEach((k, j) => { if (j) A.ok(num(d.order[j - 1]) < num(k)); }); if (n === 4 && !t) first[d.order[0]]++; } first.forEach((v) => A.ok(Math.abs(v / 3999 - .25) < .03, first)); }
// 온라인 선공 카드: 고르는 동안 번호는 방에 없음, 먼저 고른 사람이 가짐, 시간이 지나면 나머지는 무작위, 나가면 대기실로
run("a", { op: "create", code: "123456", name: "가" }); join("b"); run("a", { op: "com", seat: 2 }); deal(); { const r = R(); A.equal(r.status, "lobby"); A.equal(r.game, null); A.deepEqual(r.draw.picks, {}); A.ok(!/deck|order/.test(node.j)); }
A.equal(code(() => run("e", { op: "join" })), "started"); A.equal(code(() => run("a", { op: "kick", seat: 1 })), "started"); A.equal(code(() => run("a", { op: "pick", card: 6 })), "rule"); run("a", { op: "pick", card: 4 }); A.equal(code(() => run("b", { op: "pick", card: 4 })), "rule"); A.equal(run("a", { op: "pick", card: 1 }).node, undefined); A.equal(code(() => run("b", { op: "pick", auto: true })), "early");
now += 16000; run("b", { op: "pick", auto: true }); { const e = R().game.log.find((x) => x.k === "begin"); A.equal(R().status, "play"); A.equal(R().draw, undefined); A.equal(e.picks[0], 4); A.equal(Object.keys(e.picks).length, 3); A.deepEqual(R().game.order, e.order); } A.equal(run("a", { op: "pick", auto: true }).node, undefined);
open(); run("a", { op: "stop", yes: true }); run("b", { op: "stop", yes: true }); deal(); run("a", { op: "pick", card: 0 }); run("b", { op: "leave" }); A.equal(R().draw, undefined); A.equal(R().status, "lobby"); A.equal(R().seats[1], null); run("a", { op: "leave" }); A.equal(node, null);
// 모두의 화면이 준비된 뒤에 시작: 그 전에는 컴퓨터도 시계도 멈춰 있고, 늦거나 끊긴 사람은 끝없이 기다리지 않음
{ const room = () => { run("a", { op: "create", code: "123456", name: "가", opt: { mode: "QUICK" } }); join("b"); run("a", { op: "com", seat: 2 }); run("a", { op: "com", seat: 3 }); deal(); run("a", { op: "pick", card: 0 }); run("b", { op: "pick", card: 1 }); }, close = () => { run("a", { op: "leave" }); run("b", { op: "leave" }); A.equal(node, null); }, M = require("../marble/engine.js"); let com = 0;
  for (let i = 0; i < 30; i++) {
    room(); let r = R(), lim = r.game.limit, at = r.game.at; const c = M.isCom(r.game); com += c; A.equal(r.game.seq, 2); A.deepEqual(r.load.ok, []); A.ok(r.game.due > now + 25000);
    if (!c) A.equal(code(() => act("ab"[M.actor(r.game)], { k: "roll" })), "early"); now += 9000; run("a", { op: "loaded" }); A.deepEqual(R().load.ok, [0]); A.equal(R().game.seq, 2); A.equal(run("a", { op: "loaded" }).room.game.seq, 2);
    if (i % 3 === 0) run("b", { op: "loaded" }); else if (i % 3 === 1) { A.equal(run("b", { op: "back" }).node, undefined); now += 300000; run("a", { op: "loaded" }); A.ok(R().load); run("a", { op: "loaded", here: { a: true } }); A.ok(R().load); act("b", { k: "timeout" }); } /* 한도 없이 기다림 · 옛 화면의 시간 알림은 준비된 것으로 봄 */ else run("a", { op: "loaded", skip: true, here: { a: true } }); // b 는 끊겨 있음
    r = R(); A.equal(r.load, undefined); A.equal(r.t0, now); A.equal(r.game.limit - now, lim - at); A.ok(!M.isCom(r.game)); A.ok(r.game.due >= now + 20000); A.equal(r.game.seq > 2, !!c); A.equal(run("b", { op: "loaded" }).node, undefined); close();
  } A.ok(com > 5 && com < 25);
  room(); run("a", { op: "loaded" }); run("b", { op: "leave" }); A.equal(R().load, undefined); A.equal(R().status, "play"); run("a", { op: "leave" }); room(); run("b", { op: "leave" }); A.ok(R().load); run("a", { op: "leave" }); A.equal(node, null); } // 여는 동안 나가면 남은 사람만 기다림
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
// 두 사람만 쓰는 운영(free): 방장이 받지 않아도 바로 앉고, 첫 화면 목록에는 들어갈 수 있는 방만
{ const { listing: L } = require("../marble/room.js"); node = null; run("a", { op: "create", code: "123456", name: "준호" }); A.deepEqual(L(R()), { n: "준호", c: 1 }); run("b", { op: "join", name: "조안", free: true }); A.equal(R().seats[1].name, "조안"); A.equal(R().wait.length, 0); A.deepEqual(L(R()), { n: "준호", c: 2 });
  run("a", { op: "com", seat: 2 }); run("a", { op: "com", seat: 3 }); A.equal(L(R()), null); A.equal(code(() => run("c", { op: "join", free: true })), "full"); run("a", { op: "kick", seat: 3 }); A.ok(L(R())); deal(); A.equal(L(R()), null); A.equal(L(null), null); }
// 초대 링크(열쇠)와 손님: 열쇠가 맞으면 바로 앉고, 틀리면 방이 있는지도 모름. 손님은 방장이 되지 않고, 내보내면 열쇠가 바뀜
{ node = null; const g = (uid, op, x) => run(uid, Object.assign({ op, guest: true, mint: "NEWKEY" }, x)), bad = (uid, op, x) => code(() => g(uid, op, x)); A.equal(bad("g", "join", { key: "KEY1" }), "link");
  run("a", { op: "create", code: "123456", name: "준호", mint: "KEY1" }); A.equal(R().key, "KEY1"); ["join", "act", "again", "leave", "ready"].forEach((op) => A.equal(bad("g", op), "link")); A.equal(bad("g", "join", { key: "KEY2" }), "link"); A.equal(R().wait.length, 0);
  A.equal(g("g", "join", { key: "KEY1", name: "준호" }).wait, undefined); A.deepEqual(R().seats[1], { uid: "g", name: "준호 2", g: true }); g("h", "join", { key: "KEY1", name: "아주아주긴별명입니다요" }); A.equal(R().seats[2].name.length, 10); run("b", { op: "join", name: "조안", free: true }); A.equal(R().seats[3].g, undefined);
  A.equal(bad("i", "join", { key: "KEY1" }), "full"); A.equal(bad("g", "claim", { gone: true }), "forbidden"); ["set", "kick", "start", "com", "swap", "let"].forEach((op) => A.equal(bad("g", op, { seat: 0 }), "forbidden"));
  run("a", { op: "kick", seat: 2, mint: "KEY3" }); A.equal(R().key, "KEY3"); A.equal(bad("h", "join", { key: "KEY1" }), "link"); run("a", { op: "leave" }); A.equal(R().host, "b"); // 손님이 앞자리여도 방장은 조안
  run("b", { op: "leave" }); A.equal(node, null); // 대기실에 손님만 남으면 닫힘
  run("a", { op: "create", code: "123456", name: "준호", mint: "KEY1" }); g("g", "join", { key: "KEY1" }); g("h", "join", { key: "KEY1" }); start(); A.equal(bad("i", "join", { key: "KEY1" }), "started"); run("a", { op: "leave" }); A.equal(R().status, "play"); // 하던 판은 손님끼리 끝까지
  g("g", "leave"); A.equal(R().status, "end"); A.equal(bad("h", "again"), "rule"); A.ok(require("../marble/room.js").alone(R())); g("h", "leave"); A.equal(node, null); run("a", { op: "create", code: "123456" }); A.equal(code(() => run("b", { op: "join", key: undefined, free: true })), null); run("a", { op: "leave" }); run("b", { op: "leave" }); }
// 용원 맵: 방장이 고른 맵으로 시작하고, 어시장은 도착한 사람만. 다른 방(세계 여행)과 섞이지 않음
run("a", { op: "create", code: "123456", name: "가", opt: { map: "yongwon" } }); A.equal(R().opt.map, "yongwon"); run("a", { op: "set", opt: { map: "없음" } }); A.equal(R().opt.map, "world"); run("a", { op: "set", opt: { map: "yongwon" } }); join("b"); start(); A.equal(R().game.map, "yongwon");
{ let seen = 0; for (let i = 0; i < 3000 && R().status === "play" && seen < 3; i++) { const g = R().game, k = "ab"[G.actor(g)], q = g.pend; require("../marble/maps.js").use("world"); // 다른 방을 다룬 뒤라도
    if (q && q.k === "fish") { seen++; const o = k === "a" ? "b" : "a", m = { k: "fish", how: "trap", t: q.tiles[0] }; A.equal(code(() => act(o, m)), "turn"); A.equal(code(() => act(k, { ...m, t: 0 })), "rule"); act(k, m); A.ok(R().game.traps.length); } else act(k, G.fallback(g)); } A.ok(seen); run("a", { op: "leave" }); run("b", { op: "leave" }); }
{ // 수하물 초과 요금: 두 사람이 같은 순간에 골라도(같은 rev) 둘 다 받고, 다른 수는 여전히 늦은 요청
  const E = require("../marble/engine.js"), C = require("../marble/board.js"); run("a", { op: "create", code: "123456" }); join("b"); join("c"); start();
  const r = R(), g = r.game; g.pend = null; g.phase = "roll"; g.turn = 0; g.players.forEach((p) => { p.pos = 0; p.rest = 0; p.away = 0; }); g.own = {}; g.deck = { draw: ["payment"], used: [] };
  const at = C.TILES.find((x) => x.id === "chance").i; let s = null; for (let k = 0; !s && k < 4000; k++) { g.players[0].pos = (at - 7 + C.TILES.length) % C.TILES.length; const v = E.apply(g, 0, { k: "roll", aim: 7 }, { rnd: E.rng(k), now }); if (v.pend && v.pend.k === "parity") s = v; }
  r.game = s; node.j = JSON.stringify(r); const rev = s.rev, pick = (u, v) => run(u, { op: "act", m: { k: "parity", pick: v }, rev });
  pick("c", 0); pick("a", 1); A.deepEqual(R().game.pend.wait, [1]); A.equal(code(() => run("b", { op: "act", m: { k: "roll" }, rev })), "stale"); A.equal(code(() => pick("a", 0)), "stale"); pick("b", 0); const e = R().game.log.find((x) => x.k === "cast"); A.equal(e.who.length, 3); A.ok(e.n <= R().game.seq);
}
{ // 용원 미니게임(놀이를 고르던 때에 시작한 판도 이어짐): 두 사람이 같은 순간에 끝내도(같은 rev) 둘 다 받고, 이긴 사람이 구슬 하나
  run("a", { op: "leave" }); run("b", { op: "leave" }); run("c", { op: "leave" }); run("a", { op: "create", code: "123456", opt: { map: "yongwon" } }); join("b"); start(); const r = R(), g = r.game; g.turn = 0; g.phase = "ask"; g.pend = { k: "play", list: ["kiwa", "duel", "homer", "punch"] }; node.j = JSON.stringify(r);
  A.equal(code(() => act("b", { k: "play", game: "duel" })), "turn"); act("a", { k: "play", game: "duel" }); const rev = R().game.rev, end = (u, v) => run(u, { op: "act", m: { k: "match", v }, rev });
  end("b", 250); A.equal(code(() => end("b", 100)), "stale"); end("a", 300); A.deepEqual(R().game.players.map((p) => p.marbles || 0), [0, 1]); A.equal(R().game.log.find((x) => x.k === "match").won, 1);
}
console.log("CREW MARBLE 방 판정 시험 통과");
