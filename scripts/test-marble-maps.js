// CREW MARBLE 맵(용원: 물때 · 어시장 경매) 시험 — node scripts/test-marble-maps.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), E = require(D + "economy.js"), MP = require(D + "maps.js"), G = require(D + "engine.js"), BOT = require(D + "bot.js");
const city = (i) => P.get(B.TILES[i].id).type === "city";
let n = 0; const ok = (name, f) => { try { f(); n++; } catch (e) { console.error("실패: " + name); throw e; } };
const seq = (...v) => () => (v.length ? v.shift() : .01), dice = (...v) => seq(...v.map((x) => (x - .5) / 6)), copy = (s) => JSON.parse(JSON.stringify(s));
const game = (k = 3, o = {}) => { const s = G.create({ map: "yongwon", players: Array.from({ length: k }, (_, i) => ({ name: "P" + i })), mode: "UNLIMITED", ...o }, G.rng(7), 1000); s.turn = s.first = 0; s.players.forEach((p) => { p.cash = 5000; }); return s; };
const go = (s, m, rnd = G.rng(1), now = 1000) => G.apply(s, G.actor(s), m, { rnd, now }), last = (s, k) => s.log.filter((e) => e.k === k).pop();
const market = () => { MP.use("yongwon"); return B.at["fish-market"]; };
const land = (s, pick = .01) => { s = copy(s); s.phase = "roll"; s.pend = null; s.players[s.turn].pos = market() - 3; return go(s, { k: "roll" }, seq(.1, .3, pick, pick, pick)); };

ok("칸: 번호마다 종류 · 색 · 값이 세계 여행과 같고 마카오 자리만 다름", () => {
  MP.use("world"); const w = B.TILES.map((t) => t.id), price = w.map((id, i) => (city(i) ? G.price(i) : 0)); MP.use("yongwon"); const y = B.TILES.map((t) => t.id);
  A.equal(y.length, 40); A.equal(new Set(y.filter((x) => x !== "chance")).size, 40 - y.filter((x) => x === "chance").length); let diff = 0;
  y.forEach((id, i) => { const a = P.get(w[i]), b = P.get(id); if (a.type !== b.type) { diff++; A.deepEqual([w[i], id, b.type], ["casino", "fish-market", "market"]); } else A.equal(a.group, b.group); if (city(i)) A.equal(G.price(i), price[i]); });
  A.equal(diff, 1); A.equal(B.at.tax, w.indexOf("tax")); MP.use("없는 맵"); A.deepEqual(B.TILES.map((t) => t.id), w);
});
ok("세계 여행에는 물때가 없고 상태에 맵이 없음", () => { const s = G.create({ players: [{ name: "a" }, { name: "b" }] }, G.rng(3), 0); A.equal(s.map, undefined); A.equal(G.tideOf(s), null); A.equal(s.hot.t.length, 3); });
ok("물때: 네 라운드마다 바뀌고 네 색만 2배, HOT CITY 없음", () => {
  const s = game(); A.deepEqual(s.hot.t, []); const at = (r) => MP.tide("yongwon", r); A.deepEqual([1, 4, 5, 8, 9].map((r) => [at(r).high, at(r).left]), [[true, 4], [true, 1], [false, 4], [false, 1], [true, 4]]);
  A.equal(new Set([...E.tide.sea, ...E.tide.land]).size, 8);
  B.TILES.forEach((t) => { const g = P.get(t.id).group; if (!city(t.i)) return; const c = copy(s); c.own[t.i] = { o: 0, lv: 2, paid: 100 }; c.round = 1; const hi = G.toll(c, t.i); c.round = 5; const lo = G.toll(c, t.i); A.equal(E.tide.sea.includes(g) ? hi / lo : lo / hi, E.tide.rate); });
});
ok("물때가 바뀌는 라운드에 기록이 남음", () => { let s = game(2), i = 0; const r = G.rng(5); while (s.round < 6 && i++ < 400) s = G.apply(s, G.actor(s), G.fallback(s), { rnd: r, now: 1000 }); const e = s.log.filter((x) => x.k === "tide"); if (s.round >= 5 && s.phase !== "end") A.ok(e.length <= 1); });
ok("경매: 도착한 사람부터 돌아가며 부르고 가장 높이 부른 사람이 그 값에 삼", () => {
  let s = land(game()); const q = s.pend; A.equal(q.k, "auction"); A.equal(q.seat, 0); A.equal(q.opts[0], Math.round(q.base * .5 / 10) * 10); const t = q.t; A.ok(!s.own[t]);
  A.throws(() => G.apply(s, 1, { k: "auction", bid: q.opts[0] }, { rnd: G.rng(1), now: 0 })); A.throws(() => go(s, { k: "auction", bid: q.opts[0] + 1 }));
  s = go(s, { k: "auction", bid: q.opts[0] }); A.equal(G.actor(s), 1); const v = s.pend.opts[1]; s = go(s, { k: "auction", bid: v }); A.equal(G.actor(s), 2); s = go(s, { k: "auction", bid: 0 }); A.equal(G.actor(s), 0); s = go(s, { k: "auction", bid: 0 });
  A.deepEqual([s.own[t].o, s.own[t].lv, s.own[t].paid, s.players[1].cash], [1, 0, v, 5000 - v]); A.equal(last(s, "sold").amt, v); A.notEqual(s.pend && s.pend.k, "auction");
});
ok("경매: 모두 빠지면 유찰", () => { let s = land(game()); const t = s.pend.t; for (let i = 0; i < 3; i++) s = go(s, { k: "auction", bid: 0 }); A.ok(last(s, "nosale")); A.ok(!s.own[t]); });
ok("경매: 상한에 닿으면 바로 낙찰", () => { let s = land(game()); const { t, base } = s.pend, cap = Math.round(base * E.auction.cap / 10) * 10; let i = 0; while (s.pend && s.pend.k === "auction" && i++ < 50) { A.ok(s.pend.opts.every((v) => v <= cap)); s = go(s, { k: "auction", bid: s.pend.opts.at(-1) }); } A.equal(last(s, "sold").amt, cap); A.ok(s.own[t]); });
ok("경매: 돈이 모자란 사람은 저절로 빠짐", () => { const g = game(); g.players[1].cash = 0; let s = land(g); s = go(s, { k: "auction", bid: s.pend.opts[0] }); A.equal(G.actor(s), 2); A.ok(s.log.some((e) => e.k === "bidout" && e.p === 1 && e.poor)); });
ok("경매: 빈 땅이 없으면 돈을 받음", () => { const g = game(); B.TILES.forEach((t) => { if (P.get(t.id).group || P.get(t.id).type === "attraction") g.own[t.i] = { o: t.i % 3, lv: 0, paid: 100 }; }); const s = land(g); A.equal(last(s, "nolot").amt, E.auction.empty); A.equal(s.players[0].cash, 5000 + E.auction.empty); });
ok("경매: 시간이 지나면 빠지고, 부른 사람이 나가면 이어짐", () => {
  let s = land(game()); A.deepEqual(G.fallback(s), { k: "auction", bid: 0 }); s = go(s, { k: "auction", bid: s.pend.opts[0] }); s = go(s, { k: "auction", bid: s.pend.opts[0] }); A.equal(s.pend.by, 1);
  const gone = G.apply(s, 1, { k: "quit" }, { rnd: G.rng(1), now: 0 }); A.equal(gone.pend.by, null); A.equal(gone.pend.high, 0); A.ok(!gone.pend.in.includes(1)); // 부른 사람이 나가면 처음 값부터
  const end = G.apply(s, 0, { k: "quit" }, { rnd: G.rng(1), now: 0 }); A.ok(!end.pend || end.pend.k !== "auction"); A.ok(!end.own[s.pend.t]); // 도착한 사람이 나가면 경매도 끝
});
ok("경매: 팀전에서 같은 편이 부른 값에는 덧부르지 않음", () => { let s = land(game(4, { team: true })); s = go(s, { k: "auction", bid: s.pend.opts[0] }); A.equal(G.actor(s) % 2, 1); s = go(s, { k: "auction", bid: 0 }); A.equal(G.actor(s) % 2, 1); s = go(s, { k: "auction", bid: 0 }); A.equal(last(s, "sold").p, 0); });
ok("컴퓨터끼리 끝까지: 막히지 않고 현금이 음수가 되지 않음", () => {
  for (const [k, team] of [[2, false], [3, false], [4, true]]) { const r = G.rng(40 + k); let s = G.create({ map: "yongwon", players: Array.from({ length: k }, (_, i) => ({ name: "P" + i, kind: "com", level: "smart" })), mode: "QUICK", team }, r, 0), now = 0, i = 0;
    while (s.phase !== "end" && i++ < 6000) { now += 3000; s = G.apply(s, G.actor(s), BOT.choose(s, G.actor(s), "smart", null, r), { rnd: r, now }); A.ok(s.players.every((p) => p.cash >= 0)); } A.equal(s.phase, "end"); }
});
MP.use("world"); console.log(`맵 시험 ${n}개 통과`);
