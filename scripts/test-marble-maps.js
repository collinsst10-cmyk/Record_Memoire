// CREW MARBLE 맵(용원: 36칸 · 모서리 규칙 · 어시장 · 인형뽑기 · 캡슐뽑기 · 벼룩시장) 시험 — node scripts/test-marble-maps.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), E = require(D + "economy.js"), MP = require(D + "maps.js"), G = require(D + "engine.js"), BOT = require(D + "bot.js"), CH = require(D + "characters.js");
const city = (i) => P.get(B.TILES[i].id).type === "city";
let n = 0; const ok = (name, f) => { try { f(); n++; } catch (e) { console.error("실패: " + name); throw e; } };
const seq = (...v) => () => (v.length ? v.shift() : .01), dice = (...v) => seq(...v.map((x) => (x - .5) / 6)), copy = (s) => JSON.parse(JSON.stringify(s));
const game = (k = 3, o = {}) => { const s = G.create({ map: "yongwon", players: Array.from({ length: k }, (_, i) => ({ name: "P" + i })), mode: "UNLIMITED", ...o }, G.rng(7), 1000); s.turn = s.first = 0; s.hot = { t: [], next: 1e9 }; s.players.forEach((p) => { p.cash = 5000; }); return s; };
const R2 = (v) => Math.round(+(v / 2).toFixed(6)) * 2; // 용원의 돈은 100원(= 2만) 단위
const go = (s, m, rnd = G.rng(1), now = 1000) => { const o = G.apply(s, G.actor(s), m, { rnd, now }); if (s.map === "yongwon" && s.players.every((p) => p.cash % 2 === 0)) o.players.forEach((p) => A.equal(p.cash % 2, 0, "100원보다 작은 돈")); return o; }, last = (s, k) => s.log.filter((e) => e.k === k).pop();
const at = (s, id, ...r) => { s = copy(s); s.phase = "roll"; s.pend = null; s.players[s.turn].pos = (B.at[id] + B.SIZE - 3) % B.SIZE; return go(s, { k: "roll" }, seq(.1, .3, ...r)); }; // 1 · 2 가 나와 세 칸 앞의 id 에 도착
const duelOf = (s, game = "kiwa") => { const was = E.play.list; E.play.list = [game]; try { return at(s, "yw-play"); } finally { E.play.list = was; } }; // 놀이는 저절로 뽑히므로 하나만 남겨 정함
const own = (s, id, o, lv = 0) => { s.own[B.at[id]] = { o, lv, paid: 100 }; return s; };

ok("칸: 36칸(모서리 4 + 8칸 네 줄), 색마다 곳 수는 세계 여행과 같고 값은 용원만의 표", () => {
  const cnt = () => { const m = {}; B.TILES.forEach((t) => { const p = P.get(t.id); if (p.type === "city" || p.type === "nature") { const g = p.group || p.type; (m[g] = m[g] || []).push(p.type === "city" ? G.price(t.i) : 0); } }); return m; }, sort = (m, g) => (m[g] || []).slice().sort();
  MP.use("world"); const w = cnt(), ids = B.TILES.map((t) => t.id); A.equal(B.SIZE, 40); MP.use("yongwon"); const y = cnt();
  A.equal(B.SIZE, 36); A.deepEqual(B.TILES.filter((t) => t.corner).map((t) => [t.i, t.id]), [[0, "yw-school"], [9, "yw-library"], [18, "yw-bus"], [27, "yw-gym"]]); ["a1", "a2", "b1", "b2", "c1", "c2", "d1", "d2"].forEach((g) => { A.equal(y[g].length, w[g].length); y[g].forEach((v, i) => A.ok(v > w[g][i] && v % 20 === 0)); });
  A.ok(!B.TILES.some((t) => ["resort", "olympics", "airport", "casino", "premium"].includes(P.get(t.id).type))); MP.use("없는 맵"); A.deepEqual(B.TILES.map((t) => t.id), ids);
});
ok("세계 여행에는 상태에 맵이 없고 리조트에서 쉼", () => { const s = G.create({ players: [{ name: "a" }, { name: "b" }] }, G.rng(3), 0); A.equal(s.map, undefined); A.equal(s.hot.t.length, 3); A.ok(s.deck.draw.includes("resort-escape")); });
ok("도서관을 두 번 지나치면 책 한 권, 멈춘 것은 도장이 아님", () => {
  const g0 = game(), L = B.at["yw-library"], roll = (g, from) => { const x = copy(g); x.turn = 0; x.phase = "roll"; x.pend = null; x.players[0].pos = from; return go(x, { k: "roll" }, seq(.1, .3, .3, .3, .3)); }; // 늘 세 칸
  let s = roll(g0, L - 1), e = last(s, "libpass"); A.deepEqual([e.c, e.of, s.players[0].stamps], [1, 2, 1]); A.ok(!s.players[0].books); s = roll(s, L - 1); A.equal(last(s, "libpass").c, 2); A.equal(s.players[0].stamps, 0); A.deepEqual([s.pend.k, s.pend.on, s.pend.see.length, s.turn], ["shelf", 1, 2, 0]); A.ok(!last(s, "land") || last(s, "land").n < last(s, "libpass").n); s = go(s, { k: "shelf", pick: 1 }); A.equal(s.players[0].books.length, 1); A.equal(last(s, "land").t, L + 2); A.ok(!s.players[0].blaze);
  A.ok(!last(roll(game(), L - 3), "libpass")); A.ok(!last(roll(game(), L), "libpass"));
});
ok("마술공연부: 용원초를 지날 때 가끔 캡슐 하나, 다른 동아리와 가득 찬 사람은 아님", () => {
  const run = (char, p, items) => { const g = game(); g.players[0].char = char; g.players[0].pos = B.SIZE - 1; if (items) g.players[0].items = items; g.phase = "roll"; g.pend = null; const was = E.clubs.pocket, wp = E.clubs.pocketPair; E.clubs.pocket = E.clubs.pocketPair = p; try { return last(go(g, { k: "roll" }, seq(.1, .3, .3, .3, .3)), "wincap"); } finally { E.clubs.pocket = was; E.clubs.pocketPair = wp; } };
  A.equal(run("fortuneteller", 1).lap, 1); A.ok(!run("fortuneteller", 0)); A.ok(!run("architect", 1)); A.ok(!run("fortuneteller", 1, ["top", "dash"])); E.clubs.pocket = 1; let w = G.create({ players: [{ char: "fortuneteller" }, {}] }, G.rng(3), 0); w.turn = 0; w.phase = "roll"; w.pend = null; w.players[0].pos = B.SIZE - 1; w = go(w, { k: "roll" }, seq(.1, .3, .3, .3, .3)); A.ok(last(w, "salary") && !last(w, "wincap")); MP.use("yongwon"); E.clubs.pocket = .3; // 세계 여행의 점술가는 그대로
});
ok("없는 칸의 카드는 덱에서 빠지고 카드 글의 칸 이름이 바뀜", () => {
  const s = G.create({ map: "yongwon", players: [{}, {}] }, G.rng(3), 0); A.equal(s.hot.t.length, 0); A.ok(!s.deck.draw.some((x) => /olympic|resort-escape/.test(x)));
  A.deepEqual(["국세청으로 이동해요.", "가덕도 신공항으로 이동해요.", "START로 이동해요."].map(MP.say), ["벼룩시장으로 이동해요.", "버스 정류장으로 이동해요.", "용원초등학교로 이동해요."]);
});
ok("용원초: 멈추면 공짜로 한 단계", () => { const g = own(game(), "cu", 0); g.players[0].laps = 3; let s = at(g, "yw-school"); A.equal(s.pend.k, "develop"); A.equal(s.pend.list[0].cost, 0); const c = s.players[0].cash; s = go(s, { k: "develop", t: B.at.cu }); A.deepEqual([s.own[B.at.cu].lv, s.players[0].cash], [1, c]); });
ok("편의점도 다른 가게처럼 땅부터 사고 건물값을 따로 냄", () => {
  let s = at(game(), "cu"); const i = B.at.cu, [a, b] = s.pend.lv; A.deepEqual([a.lv, a.cost], [0, G.price(i)]); A.ok(b.lv === 1 && b.cost > a.cost); s = go(s, { k: "buy", lv: 0 }); A.deepEqual([s.own[i].lv, s.players[0].cash], [0, 5000 - G.price(i)]);
});
ok("버스 정류장: 다음 차례에 어디든, 한 칸에 요금, 모자라면 못 감", () => {
  let s = at(game(), "yw-bus"); A.equal(s.players[0].fly, true); A.equal(s.turn, 1); s = copy(s); s.turn = 2; s.phase = "roll"; s.pend = null; s.players[2].pos = 0; s.players[0].cash = 100; s = go(s, { k: "roll" }, seq(.1, .3)); while (s.turn !== 0) s = go(s, G.fallback(s)); // 0번 차례까지
  A.deepEqual([s.pend.k, s.pend.per], ["fly", E.bus.per]); const c = s.players[0].cash, here = B.at["yw-bus"]; A.throws(() => go(s, { k: "fly", t: (here + Math.floor(c / E.bus.per) + 1) % 36 })); const f = go(s, { k: "fly", t: here + 3 }); A.equal(f.players[0].pos, here + 3); A.equal(last(f, "pay").amt, 3 * E.bus.per);
});
ok("더블 세 번이어도 끌려가지 않고 차례만 끝남", () => { const g = game(); g.dbl = 2; g.phase = "roll"; g.players[0].pos = B.at["kfc"] - 2; g.players[0].cash = 0; const s = go(g, { k: "roll" }, seq(0, 0)); A.equal(s.players[0].pos, B.at["kfc"]); A.equal(s.turn, 1); });
const shelf = (g) => at(g, "yw-library"), full = (...but) => Object.keys(E.books).filter((id) => !but.includes(id)).flatMap((id) => Array(5).fill(id)); // 그 책들만 남긴 상태
ok("도서관: 서로 다른 두 권 가운데 하나, 읽을 때마다 쌓임(다섯 번까지)", () => {
  let s = shelf(game()); A.equal(s.pend.k, "shelf"); A.equal(new Set(s.pend.see).size, 2); A.throws(() => go(s, { k: "shelf", pick: 2 })); const id = s.pend.see[1]; s = go(s, { k: "shelf", pick: 1 }); A.deepEqual(s.players[0].books, [id]); A.equal(s.turn, 1);
  const g = game(); g.players[0].books = full("jsj", "night").concat("jsj"); s = shelf(g); A.deepEqual(s.pend.see.slice().sort(), ["jsj", "night"]); s = go(s, { k: "shelf", pick: s.pend.see.indexOf("jsj") }); A.equal(G.gain(s, 0, "aim"), .06); A.equal(last(s, "book").sum, .06); A.equal(G.control(s, 0), +(G.control(game(), 0) + .06).toFixed(4));
  g.players[0].books = full("jsj"); s = shelf(g); A.ok(!s.pend || s.pend.k !== "shelf"); A.equal(last(s, "book").id, "jsj"); g.players[0].books = full(); A.ok(last(shelf(g), "nobook")); // 한 권만 남으면 바로, 다 읽었으면 없음
  g.players[0].books = ["econ", "hero", "sci"]; Object.keys(E.bookUp).forEach((u) => A.equal(G.gain(g, 0, u), 0)); // 예전 경기의 책
  A.equal(Object.keys(E.books).length, 15); A.equal(new Set(Object.values(E.books).map((b) => b[1])).size, 15); Object.values(E.books).forEach(([name, up]) => A.ok(name && E.bookUp[up]));
  E.books.extra = ["다른 책", "aim"]; g.players[0].books = ["jsj", "extra"]; A.equal(G.gain(g, 0, "aim"), .06); delete E.books.extra; // 여러 책이 같은 능력치
});
ok("책: 가게 살 때 −5% · 건축비 −5%, 캐릭터 할인에 더하고 계속 남음", () => {
  const g = game(); g.players[0].books = ["nolja", "hanja", "hanja"]; let s = at(g, "seven-eleven"); const i = B.at["seven-eleven"], p = G.price(i), one = s.pend.lv.find((x) => x.lv === 1);
  A.equal(s.pend.lv[0].cost, p - R2(p * .05)); A.equal(one.cost, G.invested(i, 1) - R2(p * .05) - R2((G.invested(i, 1) - p) * .1)); s = go(s, { k: "buy", lv: 0 }); A.equal(s.players[0].books.length, 3);
  g.players[0].char = "architect"; s = at(g, "seven-eleven"); const o = s.pend.lv.find((x) => x.lv === 1), b = G.invested(i, 1) - p; A.equal(o.cost, p + b - R2(p * .05) - R2(b * (G.perk(s, 0, "build") + .1)));
});
ok("책: 받는 통행료 +5% · 내는 통행료 −5%", () => {
  const g = own(game(), "yw-semyung", 1, 2), i = B.at["yw-semyung"]; const base = G.toll(g, i); g.players[1].books = ["kkam", "kkam"]; const up = G.toll(g, i); A.equal(up, R2(base * 1.1));
  g.players[0].books = ["avengers"]; const s = at(g, "yw-semyung"), e = last(s, "pay"); A.equal(e.amt, R2(up * .95)); A.ok(!e.off); A.equal(s.players[0].books.length, 1);
});
ok("용원 용돈: 사람 수와 상관없이 5만원에서 네 바퀴째 10만원, 세계 여행은 그대로", () => {
  [2, 3, 4].forEach((n) => A.deepEqual([2, 3, 4, 5, 9].map((l) => G.salaryOf(game(n), 0, l).base), [1000, 1300, 1600, 2000, 2000])); MP.use("world"); A.equal(G.salaryOf({ ...game(3), map: "world" }, 0, 2).base, E.salary[0]); MP.use("yongwon");
});
ok("책: 월급 · 인수 · 헬스 · 랜드마크 · 놀이 · 캡슐 능력치", () => {
  const g = game(), b = (...a) => { g.players[0].books = a; }; b("ttong", "ttong"); const w = G.salaryOf(g, 0, 2); A.equal(w.extra, R2(w.base * .1)); b("myth"); g.players[0].cash = 1000; let s = go(go(at(g, "yw-gym"), { k: "gym", taps: 26 }), { k: "lift" }, dice(3, 4)); A.equal(s.players[0].cash, 1000 + 770);
  b("heun"); A.deepEqual([at(g, "yw-claw").pend.wide, at(g, "yw-claw").pend.rare], [undefined, .1]); b("egg"); s = at(g, "yw-play"); A.deepEqual(s.pend.wide, [[0, .05]]); b(); { const h = game(), t = B.at.kfc, of = (lv, ...x) => { h.own[t] = { o: 0, lv, paid: 100 }; h.players[0].books = x; return G.toll(h, t); }, top = of(4), low = of(3); A.equal(of(3, "history"), low); A.equal(of(4, "history", "history"), R2(top * 1.2)); A.equal(of(4, "history", "kkam"), R2(top * 1.15)); A.equal(of(4, ...Array(7).fill("history")), R2(top * 1.5)); }
  const o = own(game(), "yw-semyung", 1, 1), i = B.at["yw-semyung"], c0 = G.takeCost(o, i, 0); o.players[0].books = ["detect"]; A.equal(G.takeCost(o, i, 0), R2(c0 * .95)); o.players[1].books = ["wanini"]; let q = at(o, "yw-semyung"); while (q.pend.k === "toll") q = go(q, { k: "toll" }); const cost = q.pend.cost, had = q.players[1].cash; q = go(q, { k: "acquire" }); A.equal(q.players[1].cash, had + cost + R2(cost * .05)); A.equal(last(q, "bonus").why, "sold");
  const gold = (bk) => { const x = game(); if (bk) x.players[0].books = bk; let n = 0; for (let r = 0; r < 1000; r++) if (E.items.gold.includes(last(go(at(x, "yw-gacha"), { k: "capsule", pick: 0 }, seq((r + .5) / 1000)), "item").id)) n++; return n / 10; }; const z = gold(); A.ok(Math.abs(gold(["dokkaebi", "dokkaebi"]) - z - 6) < .3);
  const m = game(); m.players[0].items = ["vsleep"]; m.players[1].books = Array(5).fill("night"); A.ok(last(go(m, { k: "item", id: "vsleep", to: 1 }, seq(.49)), "ward")); A.ok(go(m, { k: "item", id: "vsleep", to: 1 }, seq(.51)).players[1].nap);
});
const club = (c, laps, n) => { const g = game(n); g.players[0].char = c; g.players[0].laps = laps || 0; return g; };
ok("동아리: 용원에서만 바뀌고 세계 여행 직업은 그대로", () => {
  MP.use("yongwon"); A.equal(CH.of("architect").name, "로봇코딩부"); A.equal(CH.rate("architect", 1, "build"), .1); A.equal(CH.rate("investor", 4, "interest"), 0); A.equal(CH.show("negotiator", 4), "4단계"); A.equal(Object.keys(CH.CLUBS).join(), Object.keys(CH.CHARS).join());
  MP.use("world"); A.equal(CH.of("architect").name, "건축가"); A.equal(CH.rate("architect", 1, "build"), .15); MP.use("yongwon"); const keep = E.clubs; delete E.clubs; A.equal(CH.of("lawyer").name, "변호사"); E.clubs = keep; // 이 묶음이 없는 예전 경기
});
ok("로봇코딩부 · 음악줄넘기부 · 창의수학부", () => {
  const i = B.at["seven-eleven"], s = at(club("architect", 3), "seven-eleven"), x = s.pend.lv.find((v) => v.lv === 1), b = G.invested(i, 1) - G.price(i); A.equal(x.off, R2(b * .2)); let r = at(club("traveler", 3), "yw-gym"); r = go(go(r, { k: "gym", taps: 26 }), { k: "lift" }, dice(3, 4)); A.equal(last(r, "gain").amt, 1400 * (last(r, "gain").up || 1));
  const m = shelf(club("strategist", 3)); A.equal(m.players[0].books.length, 2); A.equal(shelf(club("strategist", 1)).pend.k, "shelf"); A.equal(G.control(club("strategist", 3), 0), +(E.dice.control + E.clubs.grow.strategist[3]).toFixed(4));
});
ok("로봇코딩부 만렙: 용원초를 지나면 공사, 2호점 1 · 3호점 2라운드 · 랜드마크 3라운드 뒤 완성", () => {
  const up = E.up(1), c = B.at.cu, d = B.at["yw-semyung"], start = (v = 3) => { const g = own(own(club("architect", 3), "cu", 0, 1), "yw-semyung", 0, v); g.players[0].vote = 1; g.players[0].books = full(); return at(g, "yw-library"); }; const turn = (s) => { s.players[s.turn].books = full(); s = at(s, "yw-library"); while (s.pend) s = go(s, { k: "pass" }); return s; }, rounds = (s, n) => { const r = s.round + n; while (s.round < r) s = turn(s); return s; };
  let s = start(); A.equal(s.pend.k, "robot"); A.deepEqual(s.pend.tiles.slice().sort((a, b) => a - b), [c, d]); const t0 = G.toll(s, c); s = go(s, { k: "robot", t: c }); A.equal(s.turn, 1); A.equal(s.own[c].lv, 1); A.equal(G.toll(s, c), t0); s = rounds(s, 1); A.equal(s.own[c].lv, up); A.ok(last(s, "rise").robot); A.ok(!s.digs);
  s = go(start(), { k: "robot", t: d }); s = rounds(s, 2); A.equal(s.own[d].lv, 3); s.players[0].vote = 1; const two = at(copy(s), "yw-library"); A.ok(!two.pend); s = rounds(s, 1); A.equal(s.own[d].lv, 4); A.equal(rounds(go(start(2), { k: "robot", t: d }), 2).own[d].lv, 3); // 공사 중에는 새로 시작하지 않음
  s = go(start(), { k: "robot", t: c }); s.own[c].o = 1; s = rounds(s, 2); A.equal(s.own[c].lv, 1); s = go(start(), { k: "robot", t: d }); s.own[d].lv = 1; s = rounds(s, 3); A.equal(s.own[d].lv, 1); A.equal(go(start(), { k: "pass" }).turn, 1); // 주인 · 단계가 바뀌면 취소
  // 공사 중인 내 가게에 도착하거나 용원초에 멈추면 공짜로 바로 완성(사용자 2027-01-01)
  const site = (who = 0) => { const g = own(own(club("architect", 3), "cu", 0, 1), "yw-semyung", who, 2); g.players[0].books = full(); g.digs = [{ t: d, o: who, lv: 2, to: 3, until: g.round + 2 }]; return g; };
  let g = site(), r = at(g, "yw-semyung"); A.equal(r.own[d].lv, 3); A.ok(!r.digs); A.ok(last(r, "rise").robot); A.equal(r.players[0].cash, g.players[0].cash); if (r.pend) { A.equal(r.pend.k, "build"); A.ok(r.pend.lv.every((x) => x.lv > 3)); }
  g = site(); g.players[0].vote = 1; r = at(g, "yw-school"); A.equal(r.own[d].lv, 3); A.ok(!r.players[0].vote); if (r.pend) { A.equal(r.pend.k, "develop"); r = go(r, { k: "pass" }); } A.ok(!r.digs); A.equal(r.turn, 1); // 로봇은 다음에 지날 때
  A.equal(at(site(), "yw-library").own[d].lv, 2); A.equal(at(site(1), "yw-semyung").own[d].lv, 2); // 다른 칸 · 남의 공사는 그대로
});
ok("에코드림부: 쓴 캡슐이 돌아오고, 만렙은 상대가 쓴 캡슐도", () => {
  const g = club("investor"); g.players[0].items = ["dash"]; let s = go(g, { k: "item", id: "dash" }, seq(.19)); A.deepEqual(s.players[0].items, ["dash"]); A.ok(last(s, "recycle")); s = go(g, { k: "item", id: "dash" }, seq(.21)); A.ok(!s.players[0].items);
  const f = club("investor", 3); f.turn = 1; f.players[1].items = ["dash"]; s = go(f, { k: "item", id: "dash" }, seq(.19)); A.deepEqual(s.players[0].items, ["dash"]); A.ok(!s.players[1].items); A.equal(last(s, "recycle").from, 1);
  s = go(f, { k: "item", id: "dash" }, seq(.21)); A.ok(!s.players[0].items); f.players[0].items = ["dash"]; s = go(f, { k: "item", id: "dash" }, seq(.01)); A.deepEqual(s.players[0].items, ["dash"]); f.players[0].items = ["top", "lock"]; s = go(f, { k: "item", id: "dash" }, seq(.01)); A.equal(s.players[0].items.length, 2); delete f.players[0].items; f.players[0].laps = 1; s = go(f, { k: "item", id: "dash" }, seq(.01)); A.ok(!s.players[0].items); // 이미 가진 것 · 가득한 가방 · 만렙 전에는 안 들어옴
  const v = own(own(club("investor", 3), "yewon", 0), "yw-semyung", 1, 2); v.players[0].cash = 0; A.ok(last(at(v, "yw-flea"), "noflea")); // 벼룩시장 차액은 누구나 냄
});
ok("용원방송부: 차례가 시작될 때 홍보, 만렙은 두 곳", () => {
  const g = own(own(club("lawyer", 0, 2), "yw-semyung", 0, 1), "cu", 0, 1), i = B.at["yw-semyung"]; g.turn = 1; g.players[1].pos = 0; const next = (x, r) => at(x, "yw-library", r, r, r, r); let s = copy(g); s.players[1].books = full(); const t0 = G.toll(s, i); s = next(s, .2); A.equal(s.turn, 0); A.equal(s.ads.length, 1); const t = s.ads[0].t; A.equal(G.toll(s, t), t === i ? t0 * 2 : G.toll(g, t) * E.clubs.ad.rate); A.equal(G.effects(s, t).find((x) => x.k === "ad").left, E.clubs.ad.rounds);
  const no = copy(g); no.players[1].books = full(); A.ok(!next(no, .3).ads); no.players[0].laps = 3; A.equal(next(no, .3).ads.length, 2); s.own[t].o = 1; A.ok(!G.effects(s, t).some((x) => x.k === "ad")); // 주인이 바뀌면 끝
});
ok("학생자치회: 용원초를 지날 때마다 정책 하나가 바로 실시되고, 만렙은 둘 중 하나, 레벨마다 세기, 정해진 라운드만", () => {
  const P = E.clubs.policy, next = (x) => { for (let n = 0, q = x.seq; n < 20; n++) { x.players[x.turn].books = full(); x = at(x, "yw-library"); if (x.log.some((e) => e.k === "turn" && e.n > q && e.p === 0)) return x; } }, hold = (x, list, laps = 2) => { x.list = list; x.players[0].laps = laps; return x; }, run = (x, id) => { const y = copy(x); delete y.list; y.phase = "ask"; y.pend = { k: "agenda", list: x.list }; const z = go(y, { k: "agenda", id }); z.turn = 0; z.phase = "roll"; z.pend = null; return z; };
  const fresh = G.create({ map: "yongwon", players: [{ char: "negotiator" }, { char: "lawyer" }] }, seq(.1), 0), none = fresh.players.every((p) => !("policy" in p)); A.ok(none && !fresh.rule); A.ok(!P.good.some((x) => P.bad.includes(x))); P.good.concat(P.bad).filter((id) => id !== "mix" /* 세기가 없음 */).forEach((id) => { A.equal(P[id].length, 4, id); A.ok(P[id].every((v, i) => !i || v >= P[id][i - 1]) && P[id][3] > P[id][0], id); });
  const g = own(own(club("negotiator", 1, 3), "yw-semyung", 0, 1), "cu", 1, 1), i = B.at["yw-semyung"], c = B.at.cu, f = (x, t, k) => G.fare(x, t, k), a = f(g, i, 1), b = f(g, c, 0); g.players[0].cash = 5000;
  const walk = copy(g); walk.players[0].laps = 1; walk.players[0].pos = B.SIZE - 2; const seenP = new Set(); for (let n = 0; n < 60; n++) { const r = G.rng(n + 1), w = go(copy(walk), { k: "roll" }, ((a) => () => (a.length ? a.shift() : r()))([.1, .3])), e = last(w, "agenda"); A.ok(e && e.p === 0 && e.lv === 3); A.equal(w.log.filter((x) => x.k === "agenda").length, 1); A.ok(!w.pend || w.pend.k !== "agenda"); seenP.add(e.id); } A.ok(!seenP.has("mix") /* 캡슐을 가진 사람이 없을 때 */ && seenP.size >= 10 && [P.good, P.bad].every((l) => l.some((id) => seenP.has(id)))); // 지나면 묻지 않고 무작위 하나
  const top = copy(walk); top.players[0].laps = 2; let t = go(top, { k: "roll" }, seq(.1, .3)); for (let n = 0; n < 4 && !(t.pend && t.pend.k === "agenda"); n++) t = go(t, { k: "pass" }); A.equal(t.pend.k, "agenda"); A.equal(t.pend.list.length, 2); A.ok(P.good.includes(t.pend.list[0]) && P.bad.includes(t.pend.list[1])); A.ok(!last(t, "agenda")); A.throws(() => go(t, { k: "pass" })); const chose = go(t, { k: "agenda", id: t.pend.list[1] }); A.equal(last(chose, "agenda").id, t.pend.list[1]); A.ok(!("policy" in chose.players[0]) && !("vote" in chose.players[0])); // 만렙은 그 차례의 일이 끝난 뒤 둘 중 하나
  let s = hold(copy(g), ["half", "twofold"]); A.throws(() => run(s, "cheap")); s = run(s, "half"); A.equal(s.phase, "roll"); A.equal(s.turn, 0); A.equal(s.rule.left, 3); A.equal(f(s, i, 1), R2(a / 2)); A.equal(f(s, c, 0), R2(b / 2));
  const again = run(hold(copy(s), ["sale", "twofold"]), "twofold"); A.equal(again.rule.id, "twofold"); const his = hold(copy(s), ["sale", "fee"]); his.rule.by = 1; A.equal(run(his, "sale").rule.by, 0); A.equal(run(his, "fee").rule.by, 1); // 이어지는 정책은 하나뿐: 새것이 대신함. 바로 끝나는 것은 그대로 둠
  for (const n of [2, 4]) { const w0 = hold(game(n), ["half", "twofold"]); w0.players[0].char = "negotiator"; A.equal(run(w0, "half").players[0].cash - w0.players[0].cash, n === 2 ? P.wagePair : P.wage * 3); } // 활동비
  s = next(s); A.equal(s.rule.left, 2); s = next(s); s = next(s); A.ok(!s.rule); A.ok(last(s, "adjourn"));
  A.deepEqual([0, 1, 2, 3].map((l) => f(run(hold(copy(g), ["half", "twofold"], l), "twofold"), i, 1)), P.twofold.map((v) => R2(a * v))); // 레벨마다 세기
  s = run(hold(copy(g), ["half", "twofold"], 3), "half"); A.equal(f(s, i, 1), R2(a * (1 - P.half[3]))); A.equal(f(s, c, 0), R2(b * (1 - P.half[3])));
  const old = copy(g); old.rule = { id: "half", by: 1 }; A.equal(f(old, i, 1), R2(a / 2)); // 세기가 생기기 전에 시작한 판
  const q = (x) => G.quote(x, 0, i, 1, 2), cost = q(g).cost; s = run(hold(copy(g), ["cheap", "fee"]), "cheap"); A.equal(q(s).cost, R2(cost / 2)); const e7 = (x) => G.quote(x, 0, B.at["seven-eleven"], -1, 0).cost; A.equal(e7(s), e7(g)); s = run(hold(copy(g), ["cheap", "costly"]), "costly"); A.equal(q(s).cost, R2(cost * 1.5)); A.ok(!("off" in q(s))); s = run(hold(copy(g), ["sale", "fee"]), "sale"); A.equal(e7(s), R2(e7(g) / 2)); A.equal(q(s).cost, cost);
  const wage = (x) => G.salaryOf(x, 1, 1).base, w0 = wage(g); A.equal(wage(run(hold(copy(g), ["raise", "cut"]), "raise")), R2(w0 * 1.7)); A.equal(wage(run(hold(copy(g), ["raise", "cut"]), "cut")), R2(w0 / 2));
  s = run(hold(copy(g), ["half", "nobuild"], 3), "nobuild"); A.equal(s.rule.left, 4); [0, 1].forEach((k) => { s.turn = k; A.equal(at(copy(s), "seven-eleven").pend.lv.length, 1); });
  s = run(hold(copy(g), ["half", "nocap"]), "nocap"); s.turn = 1; s.players[1].items = ["dash"]; A.throws(() => go(s, { k: "item", id: "dash" }));
  s = hold(copy(g), ["gift", "mix"], 1); s.players[1].items = ["dash", "top"]; s.players[2].items = ["lock"]; const z = run(copy(s), "mix"); A.deepEqual(z.players.map((p) => (p.items || []).length), [0, 2, 1]); A.deepEqual(z.players.flatMap((p) => p.items || []).sort(), ["dash", "lock", "top"]); A.notEqual(z.players[2].items[0], "lock"); delete s.players[1].items; delete s.players[2].items; A.equal(run(copy(s), "mix").log.filter((e) => e.k === "mix")[0].all.length, 0); s = run(s, "gift"); A.equal(s.players[0].items.length, 1); A.equal(s.players[2].items.length, 1); A.equal(s.log.filter((e) => e.k === "gift").length, 3); A.ok(!s.rule);
  const cash = (id) => { const x = hold(copy(g), ["bonus", "fee"], 3); x.players.forEach((p, k) => { p.cash = [2000, 50, 1200][k]; }); return run(x, id).players.map((p) => p.cash); }; A.deepEqual(cash("bonus"), [3000 + P.wage * 2, 1050, 2200]); A.deepEqual(cash("fee"), [1000 + P.wage * 2, 0, 200]); // 실시한 사람은 활동비를 더 받음
});
ok("캡슐 등급: 모든 캡슐에 등급이 하나씩, 높을수록 드묾", () => {
  const I = E.items, all = Object.values(I.grade).flat(); A.deepEqual(all.slice().sort(), I.list.slice().sort()); A.ok(I.gold.concat(I.dark).every((id) => G.items.gradeOf(id) === "l")); A.ok(I.rate.n > I.rate.r && I.rate.r > I.rate.e && I.rate.e > I.rate.l); const sum = (g) => I.grade[g].length * I.rate[g]; A.ok(sum("n") > sum("r") && sum("r") > sum("e") && sum("e") > sum("l"));
});
ok("교실놀이부: 놀이 폭이 넓어지고, 만렙은 이기면 절반 확률로 캡슐 하나", () => {
  const PG = require(D + "games.js"); A.equal(PG.ease("kiwa", 74, .3), 80); A.equal(PG.ease("duel", 260, .3), 200); A.equal(PG.ease("homer", 0, .3), 0); A.equal(PG.ease("punch", 50, 0), 50); const c = at(club("gambler", 3), "yw-claw"); A.equal(c.pend.wide, E.clubs.grow.gambler[3]); A.ok(Math.abs(G.items.grip(.1) - .74 * 1.1) < 1e-9); A.equal(G.items.grip(.5), .95);
  const g = club("gambler", 3, 2); g.players[1].items = ["top"]; let s = duelOf(g); s = go(s, { k: "match", v: 90 }); const w = s; s = go(w, { k: "match", v: 10 }, seq(.6)); A.ok(!last(s, "wincap")); s = go(w, { k: "match", v: 10 }, seq(.4)); A.ok(last(s, "wincap")); A.equal(s.players[0].items.length, 1); A.deepEqual(s.players[1].items, ["top"]); // 상대 것은 그대로
});
ok("마술공연부: 속을 보고 고르고, 만렙은 한 바퀴에 한 번 바꿔치기", () => {
  A.equal(at(club("fortuneteller", 3), "yw-gacha", .5).pend.see.length, 3); const g = club("fortuneteller", 3, 2); g.players[0].items = ["yoyo"]; A.throws(() => go(g, { k: "trick", id: "yoyo" })); g.players[1].items = ["top", "lock"]; A.throws(() => go(g, { k: "trick", id: "horn" }));
  const q = go(g, { k: "trick", id: "yoyo" }, seq(0, .9)); A.deepEqual(q.pend, { k: "offer", id: "yoyo", to: 1, got: "lock" }); A.deepEqual(G.fallback(q), { k: "offer" });
  const s = go(q, { k: "offer", yes: 1 }); A.deepEqual([s.players[0].items, s.players[1].items, s.turn, s.phase, s.pend], [["lock"], ["top", "yoyo"], 0, "roll", null]); A.throws(() => go(s, { k: "trick", id: "lock" }));
  const n = go(q, { k: "offer", yes: 0 }); A.deepEqual([n.players[0].items, n.players[1].items, n.turn, n.phase], [["yoyo"], ["top", "lock"], 0, "roll"]); A.throws(() => go(n, { k: "trick", id: "yoyo" })); // 안 바꿔도 이 바퀴의 기회는 끝
  s.players[0].laps = 4; A.ok(go(s, { k: "trick", id: "lock" })); g.players[0].laps = 2; A.throws(() => go(g, { k: "trick", id: "yoyo" }));
});
ok("헬스 404: 누른 횟수로 성공량, 이어서 주사위 합만큼", () => {
  const g = game(); let s = at(g, "yw-gym"); A.deepEqual(G.fallback(s), { k: "gym", taps: 0 }); A.throws(() => go(s, { k: "lift" }));
  [[0, 20], [14, 20], [15, 60], [25, 100], [35, 160], [9999, 160], ["x", 20], [-3, 20]].forEach(([t, per]) => A.equal(go(s, { k: "gym", taps: t }).pend.per, per)); s = go(s, { k: "gym", taps: 26 }); s = go(s, { k: "lift" }, dice(3, 4)); A.equal(s.players[0].cash, 5000 + 700); A.equal(s.turn, 1); { const e = last(s, "gain"); A.deepEqual([e.sum, e.per, e.taps, e.book, e.x], [7, 100, 26, undefined, undefined]); }
  [[1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [9, 3]].forEach(([lap, up]) => { let x = game(); x.players[0].laps = lap - 1; x = at(x, "yw-gym"); const c = x.players[0].cash; x = go(go(x, { k: "gym", taps: 26 }), { k: "lift" }, dice(3, 4)); A.equal(x.players[0].cash - c, 700 * up); A.equal(last(x, "gain").up, up > 1 ? up : undefined); }); // 바퀴 배수
});
ok("컴퓨터: 새 칸에서도 둘 수 있는 수를 고름", () => { BOT.strict = true; for (const id of ["yw-library", "yw-gym", "yw-bus", "yw-school", "cu", "fish-market", "yw-claw", "yw-flea", "yw-gacha"]) for (const r0 of [.1, .6]) { let s = own(own(game(), "seven-eleven", 0), "yw-semyung", 1); s.players[0].laps = 2; s.players[0].items = ["horn"]; s = at(s, id, .3); if (s.pend) go(s, BOT.choose(s, G.actor(s), "smart", null, seq(r0, .4, .5))); } BOT.strict = false; });
const cash = (s) => s.players.map((p) => p.cash);
ok("어시장 통발: 상대가 멈추면 가진 만큼만 내고 사라짐, 내가 밟으면 그대로", () => {
  let s = at(game(), "fish-market"); A.equal(s.pend.k, "fish"); A.throws(() => go(s, { k: "fish", how: "trap", t: 0 })); const t = B.at["kfc"], [t2, t3, t4] = s.pend.tiles.filter((i) => i !== t); A.throws(() => go(s, { k: "fish", how: "trap", tiles: [t, t2, t3, t4] })); A.deepEqual(go(s, { k: "fish", how: "trap", tiles: [t, t] }).traps.length, 1); A.equal(go(s, { k: "fish", how: "trap", tiles: [t, t2, t3] }).traps.length, 3); s = go(s, { k: "fish", how: "trap", t }); A.deepEqual(s.traps, [{ o: 0, t }]); A.ok(!("t" in last(s, "trap")) && !("tiles" in last(s, "trap"))); // 기록에는 자리를 남기지 않음
  const me = copy(s); me.turn = 0; A.ok(at(me, "kfc").traps); let f = copy(s); f.turn = 1; f.players[1].cash = 300; f = at(f, "kfc"); A.deepEqual(cash(f).slice(0, 2), [5300, 0]); A.ok(!f.traps); A.ok(f.players[1].alive); const r = copy(s); r.turn = 1; A.equal(last(at(r, "kfc"), "snare").amt, E.fish.trap);
});
ok("통발 값: 1:1 35,000원, 3명과 2대2 25,000원, 4명 20,000원", () => {
  const fee = (k, o) => G.items.trapFee(game(k, o)); A.deepEqual([fee(2), fee(3), fee(4), fee(4, { team: true })], [700, 500, 400, 500]); A.ok(G.items.trapFee({ players: [1, 2] }) === E.fish.trapPair);
  let s = at(game(2), "fish-market"); s = go(s, { k: "fish", how: "trap", t: B.at["kfc"] }); s = copy(s); s.turn = 1; s = at(s, "kfc"); A.equal(last(s, "snare").amt, 700);
});
ok("갈매기 값: 모두 40,000원, 4명 후반 이용료는 1.5 · 3 · 5배", () => {
  A.equal(E.fish.gull.reduce((a, b) => a + b), 800); for (const s of [game(2), game(3), game(4), game(4, { team: true })]) A.equal(G.items.gullFee(s), E.fish.gull);
  const at2 = (s, n) => { s.players[1].laps = n; return G.surge(s); }; A.deepEqual([4, 5, 7, 9].map((n) => at2(game(4), n)), [1, 1.5, 3, 5]); A.deepEqual([4, 5, 7, 9].map((n) => at2(game(4, { team: true }), n)), [1, 1.5, 2, 2]);
});
ok("파산한 사람도 미니게임: 이기면 팀원이 구슬을 받고, 혼자면 구슬을 막음. 나간 사람 · 자리를 비운 사람은 안 기다림", () => {
  const begin = (o, f) => { const s = game(4, o); s.players[2].alive = false; s.players[2].cash = 0; if (f) f(s.players[2]); return at(s, "yw-play"); }, play = (s, v) => { for (const k of s.pend.all) s = G.apply(s, k, { k: "match", v: k === 2 ? v : 1 }, { rnd: () => .5, now: 2000 }); return s.log.filter((e) => e.k === "match").pop(); };
  const id = Object.keys(B.at).find((x) => G.TILES[B.at[x]].type === "play"); B.at["yw-play"] = B.at[id];
  const s = begin(); A.deepEqual([s.pend.ghost, s.pend.all.length], [[2], 4]); const g = E.play.list.includes(s.pend.game) && s.pend.game, top = { kiwa: 10, duel: 180, homer: 200, punch: 999 }[g]; A.ok(top);
  const e = play(s, top); A.deepEqual([e.won, e.ghost], [null, 2]); const e2 = play(begin({ team: true }), top); A.deepEqual([e2.won, e2.ghost, e2.got], [0, 2, 1]);
  for (const f of [(p) => { p.quit = 1; }, (p) => { p.away = 1; }, (p) => { p.kind = "com"; }]) { const x = begin({}, f); A.ok(!x.pend.ghost && !x.pend.all.includes(2)); }
  let w = begin(); for (const k of [0, 1, 3]) w = G.apply(w, k, { k: "match", v: 1 }, { rnd: () => .5, now: 2000 }); A.equal(w.pend.k, "match"); w = G.apply(w, 2, { k: "quit" }, { rnd: () => .5, now: 2000 }); A.ok(!w.pend || w.pend.k !== "match"); A.throws(() => G.apply(w, 2, { k: "quit" }, { rnd: () => .5, now: 2000 }));
});
ok("어시장 갈매기: 차례마다 점점 많이 가져가고 떠남", () => {
  let s = go(at(game(2), "fish-market"), { k: "fish", how: "gull", to: 1 }); const got = []; let n = 0; const seen = new Set();
  while (s.gull && n++ < 60) { s.log.filter((e) => e.k === "gullbite" && !seen.has(e.n)).forEach((e) => { seen.add(e.n); got.push(e.amt); }); if (s.gull) { s = copy(s); s.players[0].pos = 1; s.players[1].pos = 20; s.phase = "roll"; s.pend = null; s = go(s, { k: "roll" }, seq(.1, .3)); while (s.pend) s = go(s, G.fallback(s)); } }
  s.log.filter((e) => e.k === "gullbite" && !seen.has(e.n)).forEach((e) => got.push(e.amt)); A.deepEqual(got, E.fish.gull);
});
ok("갈매기: 같은 칸에 서면 옮겨 가고, 보낸 사람에게는 안 감. 나가면 사라짐", () => {
  const g = game(); g.gull = { on: 1, by: 0, left: 3 }; g.players[1].pos = B.at["kfc"]; A.equal(at(g, "kfc").gull.on, 1); const h = copy(g); h.turn = 2; const s = at(h, "kfc"); A.equal(s.gull.on, 2); A.ok(!G.apply(g, 1, { k: "quit" }, { rnd: G.rng(1), now: 0 }).gull);
});
ok("인형뽑기: 무더기에서 빈손 · 인형 · 캡슐 가운데 하나가 확률로 올라옴", () => {
  const s = at(game(), "yw-claw"), C = E.claw, run = (rs, g = s) => { let i = 0; return G.apply(g, 0, { k: "claw" }, { rnd: () => rs[Math.min(i++, rs.length - 1)], now: 0 }); }, cash = (x) => x.players[0].cash - 5000 + C.cost;
  let w = run([.99]); A.equal(cash(w), 0); A.ok(!last(w, "claw").won && !last(w, "claw").kind); w = run([0, 0]); A.equal(last(w, "claw").kind, "duck"); A.equal(cash(w), 300); w = run([0, .9999, 0]); const e = last(w, "claw"); A.equal(e.kind, "cap"); A.deepEqual(w.players[0].items, [e.id]); A.equal(cash(w), 0);
  const old = copy(s); old.pend.dolls = [[2, 13], [0, 40]]; A.ok(last(run([0, 0], old), "claw").won); // 배포하는 사이 예전 모양으로 묻던 판
  const r = G.rng(5), n = 20000, got = {}; let sum = 0; for (let i = 0; i < n; i++) { const l = last(G.apply(s, 0, { k: "claw" }, { rnd: r, now: 0 }), "claw"); sum += l.amt; got[l.kind || "빈손"] = (got[l.kind || "빈손"] || 0) + 1; } A.ok(sum / n > 460 && sum / n < 580, "한 번에 받는 평균 " + sum / n); A.equal(Object.keys(got).length, 16); console.log("인형뽑기 평균", Math.round(sum / n), Object.entries(got).map(([k, v]) => k + " " + (v / n * 100).toFixed(1) + "%").join(" · "));
  { const high = (rare) => { const t = copy(s); if (rare) t.pend.rare = rare; const q = G.rng(7); let hi = 0, amt = 0, none = 0; for (let i = 0; i < 20000; i++) { const l = last(G.apply(t, 0, { k: "claw" }, { rnd: q, now: 0 }), "claw"); amt += l.amt; if (!l.won) none++; else if ("rel".includes(C.dolls[l.kind][3] || "-")) hi++; } return [hi, none, amt].map((x) => x / 20000); }; const [a, b, c] = [0, .1, .5].map(high); console.log("흔한남매 0 · 1 · 5권: 희귀 이상", [a, b, c].map((x) => (x[0] * 100).toFixed(1) + "%").join(" · "), "평균", [a, b, c].map((x) => Math.round(x[2])).join(" · ")); A.ok(a[0] < b[0] && b[0] < c[0] && Math.abs(c[0] / a[0] - 1.5) < .06 && Math.abs(a[1] - c[1]) < .015); } // 흔한남매: 빈손은 그대로, 높은 등급이 더 잘 나옴
  const full = copy(s); full.players[0].items = ["top", "horn"]; for (let i = 0; i < 200; i++) A.ok(last(G.apply(full, 0, { k: "claw" }, { rnd: r, now: 0 }), "claw").kind !== "cap"); // 캡슐이 꽉 차 있으면 캡슐은 안 나옴
  A.equal(go(s, { k: "pass" }).players[0].cash, 5000); const p = game(); p.players[0].cash = 100; A.ok(last(at(p, "yw-claw"), "nobet"));
});
const arm = (id, f) => { const s = game(); s.players[0].items = [id]; if (f) f(s); return s; };
ok("캡슐뽑기: 가진 것 말고 하나, 두 개면 돈", () => {
  const g = arm("scooter"); let s = at(g, "yw-gacha"); A.equal(s.pend.k, "capsule"); s = go(s, { k: "capsule", pick: 1 }, () => 0); A.deepEqual(s.players[0].items, ["scooter", "balloon"]); s = copy(s); s.turn = 0; s = at(s, "yw-gacha"); A.equal(s.players[0].cash, 5000 + E.items.full);
});
ok("황금 캡슐: 젠이츠 어디든 · 탄지로 반값 인수 · 네즈코 모두 지키기 · 이노스케 뺏고 밀기", () => {
  let s = go(arm("scooter", (x) => { x.players[0].pos = 12; }), { k: "item", id: "scooter" }); A.deepEqual([s.pend.k, s.pend.fee, s.pend.bolt], ["fly", 0, 1]); A.throws(() => go(s, { k: "pass" })); const v = go(s, { k: "fly", t: 5 }); A.ok(v.players[0].pos === 5 && v.players[0].cash > 5000); A.equal(go(s, { k: "fly", t: 20 }).players[0].cash, 5000);
  const b = arm("balloon", (x) => own(own(x, "yw-semyung", 1, 2), "cu", 2, 4)), t = B.at["yw-semyung"], full = G.takeCost(b, t, 0); s = go(b, { k: "item", id: "balloon", t }); A.deepEqual([s.own[t].o, s.own[t].lv, s.phase, s.turn], [0, 2, "roll", 0]); A.ok(Math.abs(5000 - s.players[0].cash - full / 2) <= 1 && s.players[1].cash === 10000 - s.players[0].cash); A.throws(() => go(b, { k: "item", id: "balloon", t: B.at.cu }));
  b.players[0].cash = 1; A.equal(G.items.choices(b, 0, "balloon"), null); b.players[0].cash = 5000; b.locks = [{ t, o: 1, until: 9 }]; A.equal(G.items.choices(b, 0, "balloon"), null);
  s = go(arm("lock", (x) => own(own(x, "yw-semyung", 0, 1), "gs25", 0, 2)), { k: "item", id: "lock" }); A.equal(s.locks.length, 2); s = copy(s); s.turn = 1; for (const id of ["vbreak", "vwipe", "vban"]) A.equal(G.items.choices(s, 1, id), null); A.equal(G.items.choices(arm("lock"), 0, "lock"), null);
  s = go(arm("ttakji", (x) => { x.players[1].items = ["horn"]; x.players[1].pos = 10; }), { k: "item", id: "ttakji", to: 1 }); A.deepEqual([s.players[0].items, s.players[1].items, s.players[1].pos, s.phase], [["horn"], undefined, 7, "roll"]); s = go(arm("ttakji", (x) => { x.players[1].pos = 2; }), { k: "item", id: "ttakji", to: 1 }); A.deepEqual([s.players[0].items, s.players[1].pos], [undefined, 0]); A.equal(G.items.choices(arm("ttakji"), 0, "ttakji"), null);
});
ok("타마요: 걸린 것을 모두 없앰, 잠들면 차례가 올 때 저절로, 걸린 것이 없으면 못 씀", () => {
  A.equal(G.items.choices(arm("cure"), 0, "cure"), null); const ill = (x) => { Object.assign(x.players[0], { web: 1, toxin: 1, nopay: 1, leech: { by: 1, left: 2 } }); own(x, "cu", 0, 1); own(x, "yw-semyung", 1, 1); x.bans = [{ t: B.at.cu, o: 0, until: 9 }, { t: B.at["yw-semyung"], o: 1, until: 9 }]; };
  let s = go(arm("cure", ill), { k: "item", id: "cure" }); A.deepEqual(last(s, "purge").off, ["leech", "toxin", "web", "nopay", "bans"]); A.deepEqual([s.phase, s.players[0].items, s.players[0].leech, s.players[0].nopay, s.bans.length], ["roll", undefined, undefined, undefined, 1]);
  const wake = (items) => { let x = game(2); Object.assign(x.players[1], { nap: 1, ice: 1, leech: { by: 0, left: 3 }, ...(items && { items }) }); x = at(x, "yw-gacha"); while (x.pend && x.turn === 0) x = go(x, x.pend.k === "capsule" ? { k: "capsule", pick: 0 } : G.fallback(x)); return x; }; s = wake(["cure"]); A.deepEqual([s.turn, s.phase, s.players[1].cash, s.players[1].items, s.players[1].ice], [1, "roll", 5000, undefined, undefined]); A.ok(last(s, "useitem").auto && !last(s, "nap") && !last(s, "bitten"));
  s = wake(); A.ok(last(s, "nap") && last(s, "bitten"));
});
ok("오바나이 · 렌고쿠 · 시노부 · 카나오 · 우로코다키", () => {
  const i = B.at["yw-semyung"], f = (g) => at(g, "yw-semyung"); let s = f(arm("slip", (x) => own(x, "yw-semyung", 1, 2))); A.equal(s.pend.slip, 2); let r = go(s, { k: "toll", slip: -1 }); A.deepEqual([r.players[0].pos, last(r, "land").t, r.players[0].cash, r.players[0].items], [i - 1, i - 1, 5000, undefined]); r = go(s, { k: "toll", slip: 1 }); A.equal(last(r, "land").t, (i + 1) % 36); A.throws(() => go(s, { k: "toll", slip: 2 })); A.ok(go(s, { k: "toll" }).players[0].items); A.throws(() => go(arm("slip"), { k: "item", id: "slip" }));
  const way = B.TILES.map((t) => t.i).filter((t) => t > 1 && city(t)).slice(0, 3); s = arm("dash", (x) => { way.forEach((t, n) => { const p = [1, 1, 2][n]; x.own[t] = { o: p, lv: 0, paid: 1 }; }); x.players[0].pos = 1; }); s = go(s, { k: "item", id: "dash" }); A.equal(s.players[0].dash, 1); s = go(s, { k: "roll" }, seq(.1, .9, .9, .9, .9)); const n = last(s, "move").steps, d = s.log.filter((e) => e.k === "dash"); A.ok(d.length && !s.players[0].dash); A.equal(d.reduce((a, e) => a + e.count, 0), way.filter((t) => t < 1 + n).length); { const base = arm("dash", (x) => { way.forEach((t, n) => { x.own[t] = { o: [1, 1, 2][n], lv: 0, paid: 1 }; }); }), pay = (o) => way.filter((t) => t < 1 + n && base.own[t].o === o).reduce((v, t) => v + R2(G.due(base, t) * E.items.dash.rate), 0); d.forEach((e) => A.ok(Math.abs(e.amt - pay(e.to)) <= 2)); }
  const st = B.TILES.map((t) => t.i).filter((t) => t < 33 && [1, 2, 3].every((d) => city(t + d))).pop(); s = arm("dash", (x) => { [1, 2, 3].forEach((d) => { x.own[st + d] = { o: 1, lv: 4, paid: 1 }; }); x.players[0].pos = st; }); s = go(s, { k: "item", id: "dash" }); s = go(s, { k: "roll" }, seq(.1, .3)); A.ok(last(s, "blaze") && !last(s, "pay")); A.ok(last(s, "dash").amt === E.items.dash.max && !s.players[0].blaze); // 최대까지 · 멈춘 곳은 공짜
  s = go(arm("toxin", (x) => own(x, "yw-semyung", 0, 2)), { k: "item", id: "toxin", to: 1 }); A.equal(s.players[1].toxin, 1); s = copy(s); s.turn = 1; const base = G.due(s, i); s = at(s, "yw-semyung"); while (s.pend && s.pend.k === "toll") s = go(s, { k: "toll" }); A.deepEqual([last(s, "pay").amt, s.players[1].toxin], [base * 2, undefined]);
  s = go(arm("twice", (x) => { x.players[0].pos = 1; }), { k: "item", id: "twice" }, seq(.1, .3, .6, .9, .2, .5, .7, .4)); A.deepEqual([s.pend.k, s.pend.see.length], ["twice", 2]); const w = s.pend.see[1]; s = go(s, { k: "twice", pick: 1 }); A.deepEqual(last(s, "dice").d, w); A.equal(last(s, "move").steps, w[0] + w[1]);
  s = go(arm("home", (x) => { x.players[0].pos = 12; }), { k: "item", id: "home" }); A.ok(s.players[0].pos === 0 && s.players[0].cash > 5000); A.equal(G.items.choices(arm("home"), 0, "home"), null);
  { const Z = B.at["yw-library"], near = go(arm("bookmark", (x) => { x.players[0].pos = 2; }), { k: "item", id: "bookmark" }), far = go(arm("bookmark", (x) => { x.players[0].pos = 20; }), { k: "item", id: "bookmark" }); A.deepEqual([near.players[0].pos, near.pend.k, near.players[0].laps, near.players[0].stamps], [Z, "shelf", 0, undefined]); A.deepEqual([far.players[0].pos, far.pend.k, far.players[0].laps], [Z, "shelf", 1]); A.ok(far.players[0].cash > 5000); A.equal(G.items.choices(arm("bookmark", (x) => { x.players[0].pos = Z; }), 0, "bookmark"), null); }
});
ok("캡슐: 기유는 통행료 한 번, 텐겐은 세 라운드 두 배, 네즈코는 인수 막기", () => {
  let s = at(arm("umbrella", (x) => own(x, "yw-semyung", 1, 2)), "yw-semyung"); A.ok(s.pend.umb); s = go(s, { k: "toll", umb: true }); A.equal(s.players[0].cash, 5000); A.ok(!s.players[0].items);
  s = arm("horn", (x) => own(x, "yw-semyung", 0, 1)); const i = B.at["yw-semyung"], was = G.due(s, i); s = go(s, { k: "item", id: "horn", t: i }); A.equal(G.due(s, i), was * 2); A.equal(s.x2[i], s.round + E.items.rounds);
  const lock = (yes) => { let g = arm("lock", (x) => own(x, "yw-semyung", 0, 1)); if (yes) g = go(g, { k: "item", id: "lock" }); g = copy(g); g.turn = 1; g = at(g, "yw-semyung"); return !!(g.pend && g.pend.k === "acquire"); }; A.deepEqual([lock(false), lock(true)], [true, false]);
});
ok("기록 번호는 어떤 캡슐을 써도 차례대로(화면이 이 번호로 연출을 이어 감)", () => { for (const [id, m] of [["scooter", {}], ["dash", {}], ["yoyo", {}], ["top", {}]]) { const s = go(arm(id, (x) => { x.players[0].pos = 12; }), { k: "item", id, ...m }), a = s.log.map((e) => e.n); A.ok(a.every((v, i) => !i || v === a[i - 1] + 1), id); } });
ok("캡슐: 사네미 · 무이치로 · 미츠리 · 교메이", () => {
  let s = go(arm("top"), { k: "item", id: "top" }); A.equal(s.phase, "roll"); s.players[0].pos = 1; s = go(s, { k: "roll" }, seq(.1, .3)); while (s.pend) s = go(s, G.fallback(s)); A.deepEqual([s.turn, s.phase, last(s, "again").spin, s.spin], [0, "roll", 1, undefined]); // 한 번만
  s = copy(s); s.players[0].pos = 1; s = go(s, { k: "roll" }, seq(.1, .3)); while (s.pend) s = go(s, G.fallback(s)); A.equal(s.turn, 1);
  const y = arm("yoyo", (x) => { x.players[0].pos = 12; }), seen = new Set(), R = G.rng(5); for (let i = 0; i < 400; i++) { const e = G.apply(y, 0, { k: "item", id: "yoyo" }, { rnd: R, now: 1000 }); seen.add(e.log.find((x) => x.k === "land").t); } A.ok(seen.size === 35 && !seen.has(12)); // 지금 칸만 빼고 어디든
  const H = (f) => arm("hand", (x) => { own(own(x, "yw-semyung", 0, 2), "cu", 0, 0); x.players[1].pos = B.at["yw-semyung"] - 2; f && f(x); }), half = R2(G.due(H(), B.at["yw-semyung"]) * E.items.hand); // 가까운 내 가게로 끌려와 통행료의 절반
  s = go(H(), { k: "item", id: "hand", to: 1 }); A.equal(s.players[1].pos, B.at["yw-semyung"]); A.ok(Math.abs(cash(s)[0] - 5000 - half) <= 1 && cash(s)[0] + cash(s)[1] === 10000 && s.phase === "roll"); s = go(H((x) => { x.players[1].cash = 7; }), { k: "item", id: "hand", to: 1 }); A.deepEqual(cash(s).slice(0, 2), [5007, 0]); A.ok(s.players[1].alive); A.equal(go(H((x) => { x.players[1].pos = B.at.cu + 1; }), { k: "item", id: "hand", to: 1 }).players[1].pos, B.at.cu); A.equal(G.items.choices(arm("hand"), 0, "hand"), null);
  const b = arm("block", (x) => own(own(x, "yw-semyung", 0, 0), "cu", 0, 3)); s = go(b, { k: "item", id: "block", t: B.at["yw-semyung"] }); A.deepEqual([s.own[B.at["yw-semyung"]].lv, s.players[0].cash, s.phase], [1, 5000, "roll"]); A.throws(() => go(b, { k: "item", id: "block", t: B.at.cu })); b.players[0].laps = 3; s = go(b, { k: "item", id: "block", t: B.at.cu }); A.deepEqual([s.own[B.at.cu].lv, s.players[0].cash], [4, 5000]); // 랜드마크까지
  BOT.strict = true; for (const id of E.items.list) for (const r of [.1, .9]) { const g = arm(id, (x) => { own(x, "yw-semyung", 0, 1); x.players[0].pos = 12; x.players[1].items = ["lock"]; }); go(g, BOT.choose(g, 0, "smart", null, seq(r, .4, .5, .2)), G.rng(2)); } BOT.strict = false;
});
ok("뽑은 캡슐 바로 쓰기: 쓰거나 갖고 있거나, 지금 못 쓰는 것은 묻지 않음", () => {
  const ask = (id, f) => { const s = arm(id, f); s.phase = "ask"; s.pend = { k: "usenow", id }; return s; }; let s = go(ask("top"), { k: "usenow", skip: 1 }); A.deepEqual([s.players[0].items, s.pend, s.turn], [["top"], null, 1]); A.deepEqual(G.fallback(ask("top")), { k: "usenow", skip: 1 });
  s = go(ask("lock", (x) => own(x, "cu", 0, 1)), { k: "usenow" }); A.deepEqual([s.players[0].items, s.locks.length, s.turn], [undefined, 1, 1]); A.throws(() => go(ask("vsleep"), { k: "usenow", to: 0 })); s = go(ask("vsleep"), { k: "usenow", to: 1 }); A.ok(last(s, "useitem"));
  s = go(ask("scooter"), { k: "usenow" }); A.equal(s.pend.k, "fly"); s = at(game(), "yw-gacha"); const c = go(s, { k: "capsule", pick: 0 }, seq(0)); A.ok(!c.pend || c.pend.k === "usenow"); const q = ask("top"); A.equal(G.apply(q, 2, { k: "quit" }, { rnd: G.rng(1), now: 0 }).pend.k, "usenow");
});
ok("무한성: 살아 있는 모두가 서로 다른 칸으로, 월급 없이, 쓴 사람부터 옮긴 칸의 일을 받음", () => {
  for (let n = 1; n < 40; n++) { const g = arm("castle", (x) => { x.players[2].fly = true; }), was = g.players.map((p) => p.pos), s = go(g, { k: "item", id: "castle" }, G.rng(n)), e = last(s, "castle"); A.equal(e.moves.length, 3); A.equal(new Set(e.moves.map((m) => m[2])).size, 3); e.moves.forEach(([k, a, b]) => { A.equal(a, was[k]); A.ok(a !== b); A.equal(s.players[k].pos, b); }); A.ok(!s.players[2].fly); A.ok(!last(s, "salary")); A.deepEqual([s.turn, s.phase], [0, "roll"]); }
});
ok("자리 바꾸기: 옮겨진 상대가 그 칸의 통행료를 가진 만큼만 냄, 내 편과 자기 가게는 그대로", () => {
  const t = B.at["yw-semyung"], swap = (o, cash0 = 5000) => go(arm("vswap", (x) => { own(x, "yw-semyung", o, 2); x.players[0].pos = t; x.players[1].pos = 4; x.players[1].cash = cash0; }), { k: "item", id: "vswap", to: 1 }); let s = swap(0); const e = last(s, "pay"); A.deepEqual([s.players[0].pos, s.players[1].pos, e.p, e.to, e.moved], [4, t, 1, 0, 1]); A.equal(s.players[0].cash, 5000 + e.amt); A.equal(s.players[1].cash, 5000 - e.amt);
  s = swap(0, 20); A.deepEqual([s.players[1].cash, s.players[1].alive, s.players[0].cash], [0, true, 5020]); A.ok(!last(swap(1), "pay")); A.equal(s.phase, "roll");
});
ok("막힌 순간: 까닭을 기록에 남김", () => {
  const g = own(game(), "yw-semyung", 1, 1); g.locks = [{ t: B.at["yw-semyung"], o: 1, until: 9 }]; let s = at(g, "yw-semyung"); while (s.pend && s.pend.k === "toll") s = go(s, { k: "toll" }); A.equal(last(s, "deny").why, "lock"); const b = own(game(), "cu", 0, 0); b.bans = [{ t: B.at.cu, o: 0, until: 9 }]; A.equal(last(at(b, "cu"), "deny").why, "ban");
});
const foeArm = (id, f) => arm(id, (x) => { own(own(x, "yw-semyung", 1, 2), "cu", 2, 4); x.players[0].pos = 12; f && f(x); }), T = B.at["yw-semyung"], hit = (id, m = {}, f) => go(foeArm(id, f), { k: "item", id, ...m });
ok("빌런: 저마다 한 일만 하고 내 편 · 내 것은 못 건드림", () => {
  let s = hit("vbreak", { t: T }, (x) => { x.x2[T] = 9; }); A.deepEqual([s.own[T].o, s.own[T].lv, s.x2[T], s.phase, s.players[0].items], [0, 0, undefined, "roll", undefined]); // 부수고 땅까지
  s = hit("vbreak", { t: B.at.cu }, (x) => { x.x2[B.at.cu] = 0; }); A.deepEqual([s.own[B.at.cu].o, s.own[B.at.cu].lv, s.x2[B.at.cu]], [2, 0, undefined]); A.throws(() => hit("vbreak", { t: T }, (x) => { x.locks = [{ t: T, o: 1, until: 9 }]; })); // 랜드마크면 땅은 주인에게
  const row = Math.floor(T / 9), near = B.TILES.filter((t) => city(t.i) && Math.floor(t.i / 9) === row && t.i !== T).map((t) => t.i), far = B.TILES.find((t) => city(t.i) && Math.floor(t.i / 9) !== row).i, put = (x) => { x.own = {}; [[T, 1, 2], [near[0], 2, 4], [near[1], 1, 0], [near[2], 0, 3], [far, 1, 3]].forEach(([t, o, lv]) => { x.own[t] = { o, lv, paid: 100 }; }); };
  const stand = (a, b, f) => (x) => { x.players[1].pos = a; x.players[2].pos = b; f && f(x); }, naps = (z) => z.players.map((p) => p.nap); // 줄에 서 있는 상대만(쓴 사람은 빠짐) · 모서리는 양쪽 줄
  A.deepEqual(naps(hit("vcool", { side: 1 }, stand(12, 18))), [undefined, 1, 1]); A.deepEqual(naps(hit("vcool", { side: 2 }, stand(12, 18))), [undefined, undefined, 1]); A.deepEqual(naps(hit("vcool", { side: 3 }, stand(0, 20))), [undefined, 1, undefined]); A.deepEqual(G.items.choices(foeArm("vcool", stand(4, 9)), 0, "vcool").sides, [0, 1]); A.throws(() => hit("vcool", { side: 1 }, stand(4, 20)));
  A.deepEqual(naps(hit("vcool", { side: 1 }, stand(12, 13, (x) => { x.players[1].items = ["umbrella"]; }))), [undefined, undefined, 1]); { const z = hit("vcool", { side: 1 }, stand(12, 13, (x) => { x.players[1].items = ["mirror", "horn"]; x.players[2].items = ["mirror"]; })); A.deepEqual(naps(z), [undefined, undefined, undefined]); A.deepEqual(z.players.map((p) => p.items), [undefined, ["horn", "vcool"], undefined]); } // 여럿이 겐야로 막으면 캡슐은 먼저 오는 한 사람만
  { let z = hit("vcool", { side: 1 }, stand(12, 18, (x) => { x.turn = 0; })); A.deepEqual(z.players.map((p) => p.ice), [undefined, 1, 1]); z = at(z, "yw-semyung"); A.deepEqual([last(z, "frozen").to, cash(z)[0], last(z, "pay")], [1, 5000, undefined]); while (z.pend) z = go(z, G.fallback(z)); A.deepEqual([z.players[1].ice, z.players[1].nap, z.players[2].ice, last(z, "nap").ice], [undefined, undefined, undefined, 1]); } // 얼어 있는 동안 통행료 없음, 쉬고 나면 풀림
  s = hit("vwipe", { side: row }, put); A.deepEqual([T, near[0], near[1], near[2], far].map((t) => s.own[t].lv), [1, 4, 0, 3, 3]); A.throws(() => hit("vwipe", { side: [0, 1, 2, 3].find((x) => x !== row && x !== Math.floor(far / 9)) }, put));
  s = hit("vwipe", { side: row }, (x) => { put(x); x.players[1].items = ["mirror"]; }); A.deepEqual([s.own[T].lv, s.own[near[2]].lv, s.players[1].items], [2, 3, ["vwipe"]]); s = hit("vwipe", { side: row }, (x) => { put(x); x.locks = [{ t: T, o: 1, until: 9 }]; x.own[near[1]].lv = 1; }); A.deepEqual([s.own[T].lv, s.own[near[1]].lv], [2, 0]); // 한 줄 공격도 사람마다 막고 되돌림 · 네즈코가 지킨 가게만 빠짐
  s = hit("vswap", { to: 1 }, (x) => { x.players[1].pos = 20; }); A.deepEqual(s.players.slice(0, 2).map((p) => p.pos), [20, 12]);
  s = hit("vweb", { to: 1 }); A.equal(s.players[1].web, 1); s = copy(s); s.turn = 1; s.players[1].pos = 1; s = go(s, { k: "roll" }, seq(.1, .3)); const w = last(s, "web"); A.ok(w && w.steps === last(s, "dice").d[0] && last(s, "land").t === 1 + w.steps && !s.players[1].web);
  s = hit("vhalf", {}, (x) => { x.players[1].items = ["horn", "lock"]; }); A.deepEqual(s.players.map((p) => p.nopay), [undefined, 1, 1]); A.equal(s.players[1].items.length, 1); { let z = copy(s); z.turn = 1; z.players[1].pos = 34; z.players[1].items = []; z = go(z, { k: "roll" }, seq(.1, .3)); const e = last(z, "salary"); A.deepEqual([e.amt, e.none, z.players[1].nopay, z.players[1].laps], [0, 1, undefined, 1]); } s = hit("vsleep", { to: 1 }); s.players[0].pos = 1; s = go(s, { k: "roll" }, seq(.1, .3)); while (s.pend) s = go(s, G.fallback(s)); A.ok(last(s, "nap").p === 1); A.deepEqual([s.turn, s.players[1].nap], [2, undefined]);
  s = hit("vleech", { to: 1 }); s.players[0].pos = 1; s = go(s, { k: "roll" }, seq(.1, .3)); while (s.pend) s = go(s, G.fallback(s)); A.deepEqual([last(s, "bitten").amt, last(s, "bitten").to, s.players[1].leech, s.turn], [500, 0, { by: 0, left: 2 }, 1]); { const bite = (c) => { let z = hit("vleech", { to: 1 }, (x) => { x.players[1].cash = c; }); z.players[0].pos = 1; z = go(z, { k: "roll" }, seq(.1, .3)); while (z.pend) z = go(z, G.fallback(z)); return last(z, "bitten").amt; }; A.deepEqual([bite(400), bite(30)], [100, 30]); } // 10%, 적어도 100, 모자라면 가진 만큼
  s = go(foeArm("vrain"), { k: "item", id: "vrain" }, seq(.1, .9, .9, .9)); A.deepEqual(cash(s), [5800, 4800, 4400]); s = go(foeArm("vrain"), { k: "item", id: "vrain" }, seq(.1, .1, .1, .1)); A.deepEqual(cash(s), [5800, 4200, 5000]); // 분신 넷이 아무에게나
  s = hit("vban", { t: T }); A.ok(G.items.banned(s, T)); s = copy(s); s.turn = 1; s.players[1].items = ["block"]; A.equal(G.items.choices(s, 1, "block"), null); s.round += 5; s.turn = 2; s = go(s, { k: "roll" }, seq(.1, .3)); while (s.pend) s = go(s, G.fallback(s)); A.ok(!s.bans);
  const t = arm("vsleep", (x) => { x.opt.team = true; x.players.forEach((p, i) => { p.team = i % 2; }); }); A.deepEqual(G.items.choices(t, 0, "vsleep").who, [1]);
});
ok("막기: 기유는 한 번 막고, 겐야는 되돌리고, 둘 다 있으면 겐야 먼저", () => {
  const has = (...a) => (x) => { x.players[1].items = a; }; let s = hit("vsleep", { to: 1 }, has("umbrella")); A.deepEqual([last(s, "foil").p, s.players[1].nap, s.players[1].items], [1, undefined, undefined]);
  s = hit("vsleep", { to: 1 }, has("umbrella", "mirror")); A.deepEqual([s.players[0].nap, s.players[1].nap, s.players[1].items], [undefined, undefined, ["umbrella", "vsleep"]]); s = go(foeArm("vrain", has("mirror")), { k: "item", id: "vrain" }, seq(.1, .1, .1, .9)); A.deepEqual([cash(s), s.players[1].items], [[5200, 5000, 4800], ["vrain"]]);
  s = hit("vbreak", { t: T }, (x) => { has("mirror")(x); own(x, "gs25", 0, 3); }); A.deepEqual([s.own[T].lv, s.own[B.at.gs25].o, s.own[B.at.gs25].lv, s.players[1].items], [2, 0, 3, ["vbreak"]]);
  for (const id of E.items.list.filter((x) => x[0] === "v")) { const c = G.items.choices(foeArm(id, has("mirror")), 0, id), r = hit(id, c.who ? { to: c.who[0] } : c.tiles ? { t: c.tiles[0] } : c.sides ? { side: c.sides[0] } : {}, has("mirror")), a = r.log.map((e) => e.n); A.ok(a.every((v, i) => !i || v === a[i - 1] + 1), id); }
});
ok("캡슐은 등급이 높을수록 덜 나옴", () => { const n = {}, R = G.rng(7), g = at(game(), "yw-gacha"); for (let i = 0; i < 4800; i++) { const id = last(go(g, { k: "capsule", pick: 0 }, R), "item").id; n[id] = (n[id] || 0) + 1; } A.equal(Object.keys(n).length, 29); const mean = (k) => E.items.grade[k].reduce((a, id) => a + n[id], 0) / E.items.grade[k].length, [x, y, z, w] = ["n", "r", "e", "l"].map(mean); A.ok(x > y * 1.2 && y > z * 1.4 && z > w * 1.6, JSON.stringify(n)); });
ok("벼룩시장: 가게를 맞바꾸고 차액을 냄, 바꿀 것이 없으면 지나감", () => {
  const g = own(own(game(), "yewon", 0), "yw-semyung", 1, 1); let s = at(g, "yw-flea"); A.equal(s.pend.k, "flea"); const [a, b] = [B.at.yewon, B.at["yw-semyung"]], d = G.invested(b, 1) - G.invested(a, 0); s = go(s, { k: "flea", mine: a, t: b }); A.deepEqual([s.own[a].o, s.own[b].o, s.own[b].lv], [1, 0, 1]); A.deepEqual(cash(s).slice(0, 2), [5000 - d, 5000 + d]);
  A.ok(last(at(game(), "yw-flea"), "noflea")); const p = copy(g); p.players[0].cash = d - 1; A.ok(last(at(p, "yw-flea"), "noflea"));
});
const PG = require(D + "games.js"), V = require(D + "victory.js"), me = (s, k, m, now = 1000) => G.apply(s, k, m, { rnd: G.rng(1), now });
ok("미니게임: 고르지 않고 저절로 뽑히고 모두가 겨뤄 1등이 구슬 하나", () => {
  let s = at(game(), "yw-play"); A.equal(s.pend.k, "match"); A.equal(last(s, "play").game, s.pend.game); s = duelOf(game(), "duel"); A.deepEqual([s.pend.game, s.pend.wait], ["duel", [0, 1, 2]]);
  s = me(s, 2, { k: "match", v: 231 }); A.deepEqual(s.pend.wait, [0, 1]); A.throws(() => me(s, 2, { k: "match", v: 100 })); s = me(s, 0, { k: "match", v: 0 }); s = me(s, 1, { k: "match", v: 300 }); // 반응은 짧을수록 이김 · 0 은 실패
  const e = last(s, "match"); A.deepEqual([e.won, e.got, s.players.map((p) => p.marbles || 0), s.pend, s.turn], [2, 1, [0, 0, 1], null, 1]);
});
ok("미니게임: 비기면 멈춘 사람 먼저, 모두 못 하면 구슬 없음, 늦거나 나가면 빼고 끝냄", () => {
  let s = duelOf(game()); s = me(s, 1, { k: "match", v: 80 }); s = me(s, 0, { k: "match", v: 80 }); let r = me(s, 2, { k: "match", v: 10 }); A.equal(last(r, "match").won, 0); r = me(s, 2, { k: "quit" }); A.equal(last(r, "match").won, 0); A.ok(!r.pend || r.pend.k !== "match");
  s = duelOf(game()); while (s.pend && s.pend.k === "match") s = go(s, G.fallback(s)); A.equal(last(s, "match").won, null); A.ok(s.players.every((p) => !p.marbles));
});
ok("미니게임: 이상한 값은 범위 안으로, 컴퓨터는 바로 값이 정해짐", () => {
  for (const [id, g] of Object.entries(PG.GAMES)) { for (const v of [-5, NaN, 1e9, "x", null]) { const c = PG.clean(id, v); A.ok(c >= 0 && c <= g.max, id); } const R = G.rng(3); for (let i = 0; i < 300; i++) { const b = g.bot(R); A.equal(PG.clean(id, b), b); A.ok(typeof g.fmt(b) === "string"); } }
  A.deepEqual([PG.fly(0), PG.fly(110), PG.fly(221), PG.tiles(100), PG.tiles(3), PG.tiles(0)], [150, 75, 0, 10, 1, 0]);
  const g = game(); g.players[1].kind = g.players[2].kind = "com"; const s = duelOf(g, "homer"); A.deepEqual([s.pend.wait, Object.keys(s.pend.got)], [[0], ["1", "2"]]);
});
ok("구슬을 다 모으면 바로 승리(개수는 게임 시간과 인원마다), 팀전은 둘의 구슬을 더함", () => {
  const win = (o, m) => { const g = game(o.k || 3, { mode: "STANDARD", ...o.o }); g.players.forEach((p, i) => { if (m[i]) p.marbles = m[i]; }); let s = duelOf(g); for (const k of s.pend.wait.slice()) s = me(s, k, { k: "match", v: k === 0 ? 90 : 10 }); return s; };
  A.equal(win({}, [6]).phase === "end", false); let s = win({}, [7]); A.deepEqual([s.phase, s.players[0].marbles], ["end", 8]); s = win({ k: 4, o: { team: true } }, [3, 0, 3]); A.equal(s.phase === "end", false); s = win({ k: 4, o: { team: true } }, [4, 0, 3]); A.equal(s.phase, "end");
  for (const m in E.modes) for (const [i, k, team] of [[0, 2], [1, 3], [2, 4], [3, 4, true]]) { const o = { mode: m, team }, n = G.goal(game(k, o)), g = E.play.goals[m]; A.equal(n, Array.isArray(g) ? g[i] : g); A.equal(G.goal({ opt: o, n: k }), n); A.equal(win({ k, o }, [n - 2]).phase === "end", false); A.equal(win({ k, o }, [n - 1]).phase, "end"); }
  const old = E.play.goals; E.play.goals = { QUICK: 5 }; A.equal(G.goal(game(3, { mode: "QUICK" })), 5); E.play.goals = old; // 하던 경기의 예전 숫자 묶음
});
ok("새 창에서 시간이 지나도, 고르는 중 상대가 나가도 판이 이어짐", () => {
  for (const id of ["fish-market", "yw-claw", "yw-gacha", "yw-flea"]) { const g = own(own(game(), "yewon", 0), "yw-semyung", 1); const s = at(g, id); go(s, G.fallback(s)); const q = G.apply(s, 1, { k: "quit" }, { rnd: G.rng(1), now: 0 }); if (q.pend) go(q, G.fallback(q)); }
});
ok("용원은 돈을 원 단위로 보여 줌(1만 = 50원), 세계 여행은 그대로", () => {
  MP.use("yongwon"); A.equal(MP.won(), 50); A.equal(MP.cash("한 번 더 굴릴 때마다 +150만"), "한 번 더 굴릴 때마다 +7,500원"); A.equal(MP.cash("1,000만원을 받아요"), "50,000원을 받아요"); MP.use("world"); A.equal(MP.won(), 0); A.equal(MP.cash("+150만"), "+150만");
});
ok("용원은 어떤 금액이나 100원 단위이고 책 한 권의 효과가 사라지지 않음", () => {
  MP.use("yongwon");
  const shops = B.TILES.filter((t) => city(t.i)).map((t) => t.i), book = (k) => Object.keys(E.books).find((id) => E.books[id][1] === k), g0 = () => { const s = game(); s.players[0].laps = 3; return s; };
  const same = (k, who, set, f) => shops.forEach((i) => [0, 1, 2, 3, 4].forEach((lv) => { const v = [0, 1].map((n) => { const s = g0(); set(s, i, lv); s.players[who].books = Array(n).fill(book(k)); return f(s, i, lv); }); if (v[0] == null) return; v.forEach((x) => A.equal(x % 2, 0, k)); A.notEqual(v[0], v[1], `${k} ${G.place(i).name} ${lv}`); }));
  const his = (o) => (s, i, lv) => { s.own[i] = { o, lv, paid: 100 }; }; same("take", 1, his(1), (s, i) => G.toll(s, i)); same("give", 0, his(1), (s, i) => G.fare(s, i, 0)); same("deal", 0, his(1), (s, i, lv) => (lv < 4 ? G.takeCost(s, i, 0) : null));
  same("land", 0, () => 0, (s, i, lv) => (lv ? null : G.levels(s, i, 0, -1)[0].cost)); same("build", 0, his(0), (s, i, lv) => (lv < 4 ? G.levels(s, i, 0, lv)[0].cost : null));
  const odd = []; JSON.stringify([E.salary, E.pair.salary, E.quad.salary, E.startCash, E.fish.trap, E.fish.trapPair, E.fish.trapQuad, E.fish.gull, E.items.full, E.items.leech.min, E.items.rain[0], E.clubs.fund, E.claw.cost, Object.values(E.claw.dolls).map((d) => d[1]), E.gym.steps.map((x) => x[1]), E.team.aidMax, E.team.meet, E.catch.max], (k, v) => { if (typeof v === "number" && v % 2) odd.push(v); return v; }); A.deepEqual(odd, []);
  MP.use("world"); A.equal(MP.coin(), 1); MP.use("yongwon");
});
ok("용원에서는 통행료를 이용료로, 세계 여행은 그대로", () => {
  MP.use("yongwon"); A.equal(MP.money("통행료를 절반만 내요 · 땅 통행료 · 땅값과"), "이용료를 절반만 내요 · 빈 가게 이용료 · 가게 사는 값과"); A.equal(MP.money("2바퀴 완주 · 월급을 받음"), "2바퀴 완주 · 용돈을 받음"); A.equal(MP.money("빈 땅은 사고, 빈 땅 5,000원"), "빈 가게는 사고, 빈 가게 5,000원"); MP.use("world"); A.equal(MP.money("통행료 2배 · 땅값"), "통행료 2배 · 땅값");
});
ok("용원 건물은 1 · 2 · 3호점 · 랜드마크, 푸는 바퀴는 세계 여행과 같음", () => {
  const E = require("../assets/marble/js/economy.js"); let s = game(); MP.use("yongwon"); const t = B.at["yw-semyung"], lv = (laps, from) => { s.players[0].laps = laps; return G.levels(s, t, 0, from).map((x) => x.lv); };
  A.deepEqual(E.steps().map((x) => E.step("levels")[x]), ["빈 가게", "1호점", "2호점", "3호점", "랜드마크"]); A.deepEqual([lv(0, -1), lv(1, -1), lv(2, -1), lv(2, 1), lv(2, 2), lv(2, 3), lv(1, 3)], [[0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3], [2, 3], [3], [4], []]);
  A.deepEqual([0, 1, 2, 3].map(E.up), [1, 2, 3, 4]); A.deepEqual([4, 3, 2, 1].map(E.down), [3, 2, 1, 0]);
  const top = (m) => { MP.use(m); return ["unlockLap", "landmarkAfter"].map(E.step); }; A.deepEqual(top("yongwon"), top("world")); A.equal(E.steps().length, 5); A.equal(E.step("levels")[1], "에어비앤비"); A.deepEqual(E.step("build"), E.build); A.equal(E.step("price"), E.price);
});
ok("용원의 돈: 세명병원 값 · 건축비 · 이용료 · 팔 때 가게 값은 제값, 건물은 반값", () => {
  const t = (() => { MP.use("yongwon"); return B.at["yw-semyung"]; })(), s = game(3), p = game(2); [s, p].forEach((x) => { x.hot.t = []; x.own = {}; });
  A.equal(G.price(t), 600); A.deepEqual([3, 4].map((lv) => G.toll(s, t, lv, 0)), [1180, 2280]); A.deepEqual([3, 4].map((lv) => G.toll(p, t, lv, 0)), [1620, 3120]);
  s.own[t] = { o: 0, lv: 2, paid: 1020 }; A.equal(G.sellValue(s, t), 810); s.own[t] = { o: 0, lv: 0, paid: 600 }; A.equal(G.sellValue(s, t), 600); MP.use("world"); A.equal(G.sellValue(Object.assign({}, s, { own: { 1: { o: 0, lv: 0, paid: 80 } } }), 1), 80);
});
ok("용원 후반: 5바퀴를 마치면 이용료 1.5배, 7바퀴면 2배, 세계 여행은 그대로", () => {
  MP.use("yongwon"); const t = B.at["yw-semyung"], s = game(3); s.own[t] = { o: 0, lv: 3, paid: 1 }; const v = G.toll(s, t); s.players[2].laps = 4; A.equal(G.toll(s, t), v); s.players[2].laps = 5; A.deepEqual([G.surge(s), G.toll(s, t)], [1.5, v * 1.5]); s.players[2].laps = 7; A.equal(G.toll(s, t), v * 2);
  const x = game(2); x.players[0].laps = 4; x.players[0].pos = G.TILES.length - 1; let y = null; for (let i = 0; i < 60 && !y; i++) { const z = G.apply(x, 0, { k: "roll" }, { rnd: G.rng(i), now: 2000 }); y = z.log.find((e) => e.k === "surge"); } A.deepEqual([y.rate, y.laps], [1.5, 5]);
  const w = G.create({ players: [{}, {}] }, G.rng(3), 0); w.players[0].laps = 9; A.equal(G.surge(w), 1);
});
ok("용원 핫플레이스는 누군가 2바퀴를 마친 다음 라운드부터", () => {
  const run = (laps) => { let s = G.create({ map: "yongwon", mode: "UNLIMITED", players: [{ kind: "com", level: "smart" }, { kind: "com", level: "smart" }] }, G.rng(5), 0); s.players[0].laps = laps; const r = s.round, rnd = G.rng(9); for (let i = 0; i < 400 && s.round === r; i++) { const a = G.actor(s); s = G.apply(s, a, G.fallback(s), { rnd, now: 1 }); } return s; };
  A.equal(run(0).hot.t.length, 0); const s = run(2); A.equal(new Set(s.hot.t).size, 3); s.hot.t.forEach((t) => A.equal(G.place(t).type, "city"));
});
MP.use("world"); console.log(`맵 시험 ${n}개 통과`);
