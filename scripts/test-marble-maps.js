// CREW MARBLE 맵(용원: 36칸 · 모서리 규칙 · 1+1 · 경매) 시험 — node scripts/test-marble-maps.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), E = require(D + "economy.js"), MP = require(D + "maps.js"), G = require(D + "engine.js"), BOT = require(D + "bot.js");
const city = (i) => P.get(B.TILES[i].id).type === "city";
let n = 0; const ok = (name, f) => { try { f(); n++; } catch (e) { console.error("실패: " + name); throw e; } };
const seq = (...v) => () => (v.length ? v.shift() : .01), dice = (...v) => seq(...v.map((x) => (x - .5) / 6)), copy = (s) => JSON.parse(JSON.stringify(s));
const game = (k = 3, o = {}) => { const s = G.create({ map: "yongwon", players: Array.from({ length: k }, (_, i) => ({ name: "P" + i })), mode: "UNLIMITED", ...o }, G.rng(7), 1000); s.turn = s.first = 0; s.players.forEach((p) => { p.cash = 5000; }); return s; };
const go = (s, m, rnd = G.rng(1), now = 1000) => G.apply(s, G.actor(s), m, { rnd, now }), last = (s, k) => s.log.filter((e) => e.k === k).pop();
const market = () => { MP.use("yongwon"); return B.at["fish-market"]; };
const land = (s, pick = .01) => { s = copy(s); s.phase = "roll"; s.pend = null; s.players[s.turn].pos = market() - 3; return go(s, { k: "roll" }, seq(.1, .3, pick, pick, pick)); };

const at = (s, id, ...r) => { s = copy(s); s.phase = "roll"; s.pend = null; s.players[s.turn].pos = (B.at[id] + B.SIZE - 3) % B.SIZE; return go(s, { k: "roll" }, seq(.1, .3, ...r)); }; // 1 · 2 가 나와 세 칸 앞의 id 에 도착
const own = (s, id, o, lv = 0) => { s.own[B.at[id]] = { o, lv, paid: 100 }; return s; };

ok("칸: 36칸(모서리 4 + 8칸 네 줄), 색마다 곳 수와 값이 세계 여행과 같음", () => {
  const cnt = () => { const m = {}; B.TILES.forEach((t) => { const p = P.get(t.id); if (p.type === "city" || p.type === "nature") { const g = p.group || p.type; (m[g] = m[g] || []).push(p.type === "city" ? G.price(t.i) : 0); } }); return m; }, sort = (m, g) => (m[g] || []).slice().sort();
  MP.use("world"); const w = cnt(), ids = B.TILES.map((t) => t.id); A.equal(B.SIZE, 40); MP.use("yongwon"); const y = cnt();
  A.equal(B.SIZE, 36); A.deepEqual(B.TILES.filter((t) => t.corner).map((t) => [t.i, t.id]), [[0, "yw-school"], [9, "yw-library"], [18, "fish-market"], [27, "yw-gym"]]); ["a1", "a2", "b1", "b2", "c1", "c2", "d1", "d2"].forEach((g) => A.deepEqual(sort(y, g), sort(w, g)));
  A.ok(!B.TILES.some((t) => ["resort", "olympics", "airport", "casino", "premium"].includes(P.get(t.id).type))); MP.use("없는 맵"); A.deepEqual(B.TILES.map((t) => t.id), ids);
});
ok("세계 여행에는 상태에 맵이 없고 리조트에서 쉼", () => { const s = G.create({ players: [{ name: "a" }, { name: "b" }] }, G.rng(3), 0); A.equal(s.map, undefined); A.equal(s.hot.t.length, 3); A.ok(s.deck.draw.includes("resort-escape")); });
ok("없는 칸의 카드는 덱에서 빠지고 카드 글의 칸 이름이 바뀜", () => {
  const s = game(); A.deepEqual(s.hot.t, []); A.ok(!s.deck.draw.some((x) => /olympic|resort-escape/.test(x)));
  A.deepEqual(["국세청으로 이동해요.", "가덕도 신공항으로 이동해요.", "START로 이동해요."].map(MP.say), ["세관으로 이동해요.", "마을버스로 이동해요.", "용원초등학교로 이동해요."]);
});
ok("용원초: 멈추면 공짜로 한 단계", () => { const g = own(game(), "cu", 0); g.players[0].laps = 3; let s = at(g, "yw-school"); A.equal(s.pend.k, "develop"); A.equal(s.pend.list[0].cost, 0); const c = s.players[0].cash; s = go(s, { k: "develop", t: B.at.cu }); A.deepEqual([s.own[B.at.cu].lv, s.players[0].cash], [1, c]); });
ok("편의점 1+1: 땅값만 내고 첫 건물까지, 다른 가게는 땅만", () => {
  let s = at(game(), "cu"); const i = B.at.cu, o = s.pend.lv[0]; A.deepEqual([o.lv, o.cost], [1, G.price(i)]); s = go(s, { k: "buy", lv: 1 }); A.deepEqual([s.own[i].lv, s.players[0].cash], [1, 5000 - G.price(i)]); A.equal(at(game(), "hanaro").pend.lv[0].lv, 0);
});
ok("마을버스: 다음 모서리까지, 그 모서리의 일도 함께", () => { const s = at(game(), "yw-bus"); A.equal(s.players[0].pos, B.at["fish-market"]); A.equal(s.pend.k, "auction"); });
ok("더블 세 번이어도 끌려가지 않고 차례만 끝남", () => { const g = game(); g.dbl = 2; g.phase = "roll"; g.players[0].pos = B.at.customs - 2; const s = go(g, { k: "roll" }, seq(0, 0)); A.equal(s.players[0].pos, B.at.customs); A.equal(s.turn, 1); });
const pick = (id, has = []) => { const a = Object.keys(E.books).filter((x) => !has.includes(x)); return (a.indexOf(id) + .5) / a.length; };
ok("도서관: 쉬지 않고 책 한 권, 가진 책은 안 나옴, 만화책은 한 번 더", () => {
  let s = at(game(), "yw-library", pick("econ")); A.deepEqual(s.players[0].books, ["econ"]); A.equal(s.turn, 1); s = at(game(), "yw-library", pick("comic")); A.equal(s.turn, 0); A.equal(s.phase, "roll"); A.ok(!s.players[0].books);
  const g = game(); g.players[0].books = ["econ", "sci", "math", "hero"]; for (const r of [0, .5, .99]) A.equal(last(at(g, "yw-library", r), "book").id, "comic");
});
ok("책: 경제책 땅 반값 · 과학책 건물 반값, 한 번 쓰면 사라짐", () => {
  const g = game(); g.players[0].books = ["econ", "sci"]; const i = (at(game(), "hanaro"), B.at.hanaro), p = G.price(i); let s = at(g, "hanaro"); A.equal(s.pend.lv[0].cost, Math.round(p / 2)); s = go(s, { k: "buy", lv: 0 }); A.deepEqual(s.players[0].books, ["sci"]); A.equal(last(s, "read").id, "econ");
  const h = own(game(), "hanaro", 0); h.players[0].laps = 2; h.players[0].books = ["sci"]; s = at(h, "hanaro"); const o = s.pend.lv[0]; A.equal(o.cost, Math.round(G.buildCost(i, o.lv) / 2)); s = go(s, { k: "build", lv: o.lv }); A.ok(!s.players[0].books);
});
ok("책: 위인전은 통행료 면제, 수학책은 받는 통행료 두 배. 둘이 만나면 면제만 쓰임", () => {
  const g = own(game(), "daiso", 1, 2), i = B.at.daiso, amt = G.fare(g, i, 0); g.players[1].books = ["math"]; const s = at(g, "daiso"); A.equal(last(s, "pay").amt, amt * 2); A.ok(!s.players[1].books);
  g.players[0].books = ["hero"]; const f = at(g, "daiso"); A.ok(!last(f, "pay")); A.ok(!f.players[0].books); A.deepEqual(f.players[1].books, ["math"]);
});
ok("헬스 404: 누른 횟수로 성공량, 이어서 주사위 합만큼", () => {
  const g = game(); let s = at(g, "yw-gym"); A.deepEqual(G.fallback(s), { k: "gym", taps: 0 }); A.throws(() => go(s, { k: "lift" }));
  [[0, 5], [14, 5], [15, 10], [25, 20], [35, 30], [9999, 30], ["x", 5], [-3, 5]].forEach(([t, per]) => A.equal(go(s, { k: "gym", taps: t }).pend.per, per)); s = go(s, { k: "gym", taps: 26 }); s = go(s, { k: "lift" }, dice(3, 4)); A.equal(s.players[0].cash, 5000 + 140); A.equal(s.turn, 1);
});
ok("컴퓨터: 새 칸에서도 둘 수 있는 수를 고름", () => { BOT.strict = true; for (const id of ["yw-library", "yw-gym", "yw-bus", "yw-school", "cu", "fish-market"]) { let s = own(game(), "hanaro", 0); s.players[0].laps = 2; s = at(s, id, .3); if (s.pend) go(s, BOT.choose(s, G.actor(s), "smart", null, G.rng(2))); } BOT.strict = false; });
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
MP.use("world"); console.log(`맵 시험 ${n}개 통과`);
