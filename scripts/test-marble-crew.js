// CREW MARBLE 캐릭터 · 인기 여행지 · 마카오 시험 — node scripts/test-marble-crew.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), E = require(D + "economy.js"), G = require(D + "engine.js"), DI = require(D + "dice.js"), CH = require(D + "characters.js"), HOT = require(D + "hot.js"), BOT = require(D + "bot.js"); BOT.strict = true;
require("./marble/fixed-numbers.js")(E); // 규칙 시험은 고정 숫자로(실제 숫자는 test-marble.js 에서 따로)
let n = 0; const ok = (name, f) => { f(); n++; };
const seq = (...v) => () => (v.length ? v.shift() : .01), dice = (...v) => seq(...v.map((x) => (x - .5) / 6)), NOW = 1000;
const game = (chars, o = {}) => { const s = G.create(Object.assign({ players: chars.map((char, i) => ({ name: "P" + i, char })), mode: "UNLIMITED" }, o), G.rng(7), NOW); s.turn = s.first = 0; s.hot = { t: [], next: 1e9 }; return s; };
const go = (s, m, r) => G.apply(s, G.actor(s), m, { rnd: r || G.rng(1), now: NOW });
const at = (s, id, r) => { s.players[s.turn].pos = (B.at[id] - 3 + 40) % 40; return go(s, { k: "roll" }, r || dice(1, 2)); };
const put = (s, seat, id, lv = 0) => { s.own[B.at[id]] = { o: seat, lv }; }, i = (id) => B.at[id];

ok("레벨은 바퀴차로, 최대 4 · 능력 값", () => {
  A.deepEqual([1, 2, 3, 4, 5, 9].map(CH.level), [1, 2, 3, 4, 4, 4]);
  ["architect", "investor"].forEach((c) => A.deepEqual(CH.CHARS[c].grow, [.10, .12, .14, .16])); A.deepEqual(CH.CHARS.strategist.grow, [.02, .04, .05, .07]);
  A.equal(CH.show("strategist", 4), "+7%p"); A.equal(CH.show("architect", 2), "−12%"); A.equal(CH.show("investor", 3), "+14%"); A.equal(game([null, "없는것"]).players[1].char, null);
});
ok("투자자 월급 표 · 마친 바퀴의 월급 → 레벨 → 해금 순서 · 한 번만", () => {
  const s = game(["investor", "architect"]); A.deepEqual([2, 3, 4, 5, 6, 9].map((l) => { const w = G.salaryOf(s, 0, l); return w.base + w.extra; }), [330, 448, 684, 928, 1160, 1160]);
  A.deepEqual(G.salaryOf(s, 1, 5), { base: 800, extra: 0 });
  const x = at(s, "start"); A.equal(x.players[0].cash, 1830); const k = x.log.map((e) => e.k).filter((v) => ["level", "salary", "unlock"].includes(v)); A.deepEqual(k, ["salary", "level", "unlock"]); A.equal(x.log.find((e) => e.k === "salary").extra, 30);
  let y = game(["investor", "architect"]); y.players[0].laps = 3; y = at(y, "start"); A.ok(!y.log.some((e) => e.k === "level")); A.equal(y.players[0].cash, 2428); // 최대 레벨 뒤에는 오르지 않음
});
ok("건축가: 건설비만 할인(땅값 · 인수 제외), 통행료 · 단계는 그대로", () => {
  let s = game(["architect", "investor"]); s.players[0].laps = 3; s = at(s, "new-york"); const q = s.pend.lv; A.deepEqual(q.map((x) => x.cost), [600, 600 + 252, 600 + 504, 600 + 1008, 600 + 1512]); A.equal(q[0].off, undefined); A.deepEqual([q[4].base, q[4].off], [2400, 288]);
  A.equal(q[4].toll, 2100); s.players[0].cash = 5000; s = go(s, { k: "buy", lv: 2 }); const o = s.own[i("new-york")]; A.equal(o.paid, 1104); A.equal(s.players[0].cash, 5000 - 1104); A.equal(G.toll(s, i("new-york")), 600);
  s.turn = 0; s.phase = "roll"; s = at(s, "new-york"); A.deepEqual(s.pend.lv.map((x) => x.cost), [504, 1008]); s = go(s, { k: "build", lv: 4 }); A.equal(s.own[i("new-york")].paid, 2112); // 차액에도 한 번만
  s = game(["architect", "investor"]); put(s, 1, "paris", 1); s = at(s, "paris"); A.equal(s.pend.cost, 1035); s = game(["architect", "investor"]); s = at(s, "uyuni"); A.equal(s.pend.lv[0].cost, 250);
});
ok("여행가: 차례가 끝날 때 확률로 한 번 더(차례에 한 번 · 리조트에 들어가면 없음)", () => {
  const T = E.grow.traveler, end = (s, v) => go(s, { k: "pass" }, () => v); let s = at(game(["traveler", "investor"]), "casino"); A.equal(end(s, T[0] + .001).turn, 1);
  s = end(s, T[0] - .001); A.deepEqual([s.turn, s.phase, s.extra], [0, "roll", 1]); A.ok(s.log.some((e) => e.k === "again" && e.extra)); s.players[0].pos = i("casino") - 3; s = go(s, { k: "roll" }, dice(1, 2)); s = end(s, 0); A.equal(s.turn, 1); A.ok(!s.extra);
  s = at(game(["architect", "investor"]), "casino"); A.equal(end(s, 0).turn, 1); s = at(game(["traveler", "investor"]), "resort"); A.equal(s.turn, 1); A.equal(CH.show("traveler", 2), "13%");
});
ok("실제 들인 돈이 총자산 · 매각의 기준(인수는 기본 가치), 바로 되팔아도 이익이 없음", () => {
  let s = game(["architect", "investor"]); s.players[0].laps = 3; s.players[0].cash = 5000; s = go(at(s, "new-york"), { k: "buy", lv: 4 }); const t = i("new-york"); A.equal(G.worth(s, 0), 5000); A.equal(G.sellValue(s, t), 1056); A.equal(G.valueOf(s, t, "asset"), 2112);
  s = game(["architect", "investor"]); s.players[0].laps = 1; s = go(at(s, "paris"), { k: "buy", lv: 2 }); const p = s.own[i("paris")].paid; A.equal(p, 460 + 460 - 55); s.players[1].cash = 5000; s = at(s, "paris"); A.equal(s.pend.cost, 1380); s = go(s, { k: "acquire" }); A.equal(s.own[i("paris")].paid, 1380); A.equal(s.own[i("paris")].o, 1);
  Object.keys(CH.CHARS).forEach((c) => { for (let l = 0; l < 6; l++) G.TILES.filter((x) => P.buyable(x.id)).forEach((x) => { const g = game([c, null]); g.players[0].laps = l; g.players[0].cash = 1e5; const r = at(g, x.id); r.pend.lv.forEach((v) => { const z = go(r, { k: "buy", lv: v.lv }); A.ok(Number.isInteger(v.cost)); A.ok(G.sellValue(z, x.i) < v.cost); A.ok(G.acquireCost(z, x.i) >= v.cost); }); }); });
});
ok("전략가: 32 · 34 · 35 · 37% 보정, 리조트에는 적용하지 않음", () => {
  const s = game(["strategist", "architect"]); A.deepEqual([0, 1, 2, 3, 8].map((l) => { s.players[0].laps = l; return G.control(s, 0); }), [.32, .34, .35, .37, .37]); A.equal(G.control(s, 1), .3);
  A.equal((DI.odds(7, .41).sum[7] * 100).toFixed(2), "50.83"); A.equal((DI.odds(2, .41).double * 100).toFixed(1), "34.2");
  const hit = (c) => { const g = game([c, null]); return go(g, { k: "roll", aim: 9 }, seq(.31, .2, .2, .2)).log.find((e) => e.k === "dice").hit; }; A.equal(hit("strategist"), true); A.equal(hit("architect"), false);
  let q = game(["strategist", null]); q.players[0].laps = 3; q.players[0].pos = 10; q.players[0].rest = 1; q.phase = "ask"; q.pend = { k: "resort", fee: 300, nth: 1, ticket: false }; const r = G.rng(3); let dbl = 0; const N = 20000; for (let k = 0; k < N; k++) if (go(q, { k: "resort", how: "roll", aim: 2 }, r).log.some((e) => e.k === "checkout")) dbl++; A.ok(Math.abs(dbl / N - DI.odds(null).double) < .01, dbl / N);
});
ok("협상가: 인수 비용만 할인, 주인은 실제로 낸 돈을 받음 · 쿠폰과 겹침", () => {
  const g = (c) => { const s = game([c, "investor"]); s.players[0].cash = 5000; put(s, 1, "paris", 1); return s; }, full = G.acquireCost(g(null), i("paris")), cut = CH.CHARS.negotiator.grow[0];
  let s = at(g("negotiator"), "paris"); if (s.pend.k === "toll") s = go(s, { k: "toll" }); A.equal(s.pend.cost, Math.round(full * (1 - cut))); A.equal(s.pend.full, full); const c = s.players[1].cash, mine = s.players[0].cash; s = go(s, { k: "acquire" }); A.equal(s.players[1].cash - c, Math.round(full * (1 - cut))); A.equal(mine - s.players[0].cash, Math.round(full * (1 - cut))); A.equal(s.log.find((e) => e.k === "acquire").off, full - Math.round(full * (1 - cut)));
  s = at(g("architect"), "paris"); A.equal(s.pend.cost, full); A.equal(s.pend.full, undefined); const y = at(game(["negotiator", null]), "paris"); A.equal(y.pend.lv[0].cost, at(game([null, null]), "paris").pend.lv[0].cost); // 빈 땅 값은 그대로
});
ok("변호사: 내가 내는 통행료만 할인, 내 땅의 통행료는 그대로 · 현상금과 겹침", () => {
  const s = game(["lawyer", "investor"]); put(s, 1, "new-york", 3); put(s, 0, "paris", 3); const t = G.toll(s, i("new-york")), cut = CH.CHARS.lawyer.grow[0]; A.equal(G.fare(s, i("new-york"), 0), Math.round(t * (1 - cut))); A.equal(G.fare(s, i("paris"), 1), G.toll(s, i("paris")));
  s.players[0].cash = 9000; const x = at(s, "new-york"), e = x.log.find((l) => l.k === "pay"); A.equal(e.amt, Math.round(t * (1 - cut))); A.equal(e.amt + e.off, t); A.equal(x.players[1].cash, s.players[1].cash + e.amt);
});
ok("만렙 능력: 직업마다 하나, Lv.4 부터만", () => {
  const keep = E.top; E.top = { extend: 1, interest: .05, fund: 150, bull: 100, markup: .3, free: .1, invite: .15, vision: .15 };
  try {
    const g = (c, laps = 3, d = null) => { const s = game([c, d]); s.players[0].laps = laps; s.players[0].cash = 4000; return s; }, bonus = (s, why) => (s.log.find((e) => e.k === "bonus" && e.why === why) || {}).amt;
    Object.keys(CH.CHARS).forEach((c) => { const k = CH.CHARS[c].top.kind; A.ok(k in E.top); A.equal(CH.rate(c, 3, k), 0); A.equal(CH.rate(c, 4, k), E.top[k]); A.equal(CH.rate(c, 9, k), E.top[k]); });
    // 건축가: 월급날 내 도시 하나가 공짜로 한 단계(랜드마크 · 관광지는 빼고)
    let s = g("architect", 2), x; put(s, 0, "paris", 1); put(s, 0, "uyuni"); put(s, 0, "rome", 3); x = at(s, "start"); A.equal(x.own[i("paris")].lv, 2); A.equal(x.log.filter((e) => e.k === "rise").length, 1); A.equal(x.players[0].cash - 4000, G.salaryOf(s, 0, 4).base); A.ok(!at(Object.assign(g("architect", 1), { own: s.own }), "start").log.some((e) => e.k === "rise"));
    // 투자자: 월급 전 현금의 5%, 상한 · 만렙이 되는 월급날부터
    A.equal(bonus(at(g("investor", 2), "start"), "interest"), 200); A.equal(bonus(at(g("investor", 1), "start"), "interest"), undefined); s = g("investor"); s.players[0].cash = 9000; A.equal(bonus(at(s, "start"), "interest"), 300);
    // 여행가: 한 번 더 굴릴 때마다 돈
    s = at(g("traveler"), "casino"); x = go(s, { k: "pass" }, () => .01); A.deepEqual([x.turn, x.phase], [0, "roll"]); A.equal(bonus(x, "fund"), 150); A.equal(bonus(go(s, { k: "pass" }, () => .9), "fund"), undefined); s.players[0].laps = 2; A.equal(bonus(go(s, { k: "pass" }, () => .01), "fund"), undefined);
    // 전략가: 노린 숫자가 나왔을 때만
    s = g("strategist"); s.players[0].pos = 5; A.equal(bonus(go(s, { k: "roll", aim: 9 }, seq(.31, .2, .2, .2)), "bull"), 100); A.equal(bonus(go(s, { k: "roll", aim: 9 }, seq(.99, 0, 0, .9, .9)), "bull"), undefined);
    // 협상가: 내 도시를 인수하는 사람은 웃돈을 내고, 그 돈은 협상가가 받음
    s = g("architect", 0, "negotiator"); put(s, 1, "paris", 1); const c0 = at(s, "paris").pend.cost; s.players[1].laps = 3; x = at(s, "paris"); A.equal(x.pend.cost, Math.round(c0 * 1.3)); const had = x.players[1].cash; x = go(x, { k: "acquire" }); A.equal(x.players[1].cash - had, Math.round(c0 * 1.3));
    // 변호사: 확률로 전액 면제, 인수는 그대로 할 수 있음
    s = g("lawyer"); put(s, 1, "new-york", 3); x = at(s, "new-york", seq(.1, .3, .09)); A.ok(x.log.some((e) => e.k === "waive") && !x.log.some((e) => e.k === "pay")); A.equal(x.players[0].cash, 4000); A.equal(x.pend.k, "acquire"); A.ok(at(s, "new-york", seq(.1, .3, .11)).log.some((e) => e.k === "pay"));
    // 승부사 · 점술가
    // 승부사: 차례를 시작할 때 15% 확률로 마카오에 갈지 고름. 가면 월급 없이 판돈 고르기, 안 가면 주사위
    s = at(g("architect", 0, "gambler"), "casino"); s.players[1].laps = 3; const turn2 = (v) => go(s, { k: "pass" }, () => v); x = turn2(.99); A.deepEqual([x.pend.k, x.players[1].met], ["invite", 1]); /* 만렙이 된 뒤 처음은 꼭 */ s.players[1].met = 1; A.ok(!turn2(.16).pend); x = turn2(.14); A.deepEqual([x.turn, x.phase, x.pend.k], [1, "ask", "invite"]);
    let y = go(x, { k: "invite" }); A.deepEqual([y.pend.k, y.players[1].pos, y.players[1].cash], ["casino", i("casino"), x.players[1].cash]); A.equal(go(y, { k: "pass" }).turn, 0); y = go(x, { k: "pass" }); A.deepEqual([y.turn, y.phase], [1, "roll"]); s.players[1].laps = 0; delete s.players[1].met; x = turn2(.01); A.ok(!x.pend && !x.players[1].met);
    s = at(g("architect", 0, "fortuneteller"), "casino"); s.players[1].laps = 3; s.players[1].pos = i("paris"); x = go(s, { k: "pass" }, () => .99); A.equal(G.TILES[x.pend.t].type, "chance"); s.players[1].met = 1; x = go(s, { k: "pass" }, () => .14); const c = x.pend.t; A.deepEqual([x.pend.k, G.TILES[c].type, G.TILES[c].i !== i("paris")], ["invite", "chance", true]); A.ok(!go(s, { k: "pass" }, () => .16).pend); const w = x.players[1]; x = go(x, { k: "invite" }, () => .5); A.equal(x.log.filter((e) => e.k === "jump").pop().steps, 0); A.equal(x.log.some((e) => e.k === "salary" && e.p === 1), false); A.equal(x.players[1].laps, w.laps); A.ok(x.log.some((e) => e.k === "jump" && e.to === c)); A.ok((x.pend && x.pend.k === "omen") || x.log.some((e) => e.k === "draw" || e.k === "card" || e.k === "chance"));
  } finally { E.top = keep; }
});
ok("승부사: 마카오 · 따라잡기 확률이 %p 만큼 오르고 남에게는 그대로", () => {
  const add = CH.CHARS.gambler.grow[0], p = 0.5 + add / 2, win = (c) => { const s = game([c, null]); s.players[0].cash = 3000; const x = at(s, "casino"); return go(x, { k: "casino", pick: 0, bet: x.pend.bets[0] }, seq(p)); };
  A.equal(win("gambler").pend.step, 1); A.equal(win("gambler").pend.luck, add); A.ok(!win("architect").pend || win("architect").pend.k !== "casino"); A.equal(+(G.odds(1, add) - G.odds(1)).toFixed(4), add);
  const keep = E.catch; E.catch = { chance: .25, rate: .15, max: 1000, except: ["start"] }; try { const run = (c) => { const s = game([c, null]); s.players[1].pos = i("paris"); s.players[1].cash = 1000; return at(s, "paris", seq(.1, .3, .25 + add / 2)).log.find((e) => e.k === "catch").ok; }; A.equal(run("gambler"), true); A.equal(run("architect"), false); } finally { E.catch = keep; }
});
ok("점술가: 두 장 중 하나를 골라 펼치고 남은 한 장은 버린 더미로 · 나가도 카드가 사라지지 않음", () => {
  const g = CH.CHARS.fortuneteller.grow, all = (s) => s.deck.draw.length + s.deck.used.length + s.players.filter((p) => p.card).length + (s.pend && s.pend.k === "omen" ? 2 : 0) + (s.pend && s.pend.k === "keep" ? 1 : 0), keep = g.slice(); g.splice(0, 4, 1, 1, 1, 1); const T = G.TILES.find((t) => t.type === "chance").i;
  try { for (let k = 0; k < 60; k++) { const s = game(["fortuneteller", null]); s.players[0].pos = (T - 3 + 40) % 40; const n = all(s), x = go(s, { k: "roll" }, seq(.01, .2, k / 60, .3, (k * 7 % 60) / 60)); A.equal(x.pend.k, "omen"); A.equal(all(x), n); A.equal(x.log.some((e) => e.k === "chance"), false); const pick = k % 2, y = go(x, { k: "omen", pick }, G.rng(k)); A.equal(y.log.find((e) => e.k === "chance").id, x.pend.cards[pick]); A.equal(all(y), n); A.ok(y.deck.used.includes(x.pend.cards[1 - pick])); A.throws(() => go(x, { k: "omen", pick: 2 })); A.ok([0, 1].includes(G.fallback(x).pick)); A.equal(all(go(x, { k: "quit" })), n); A.ok(BOT.choose(x, 0, "smart", "builder", G.rng(k)).k === "omen"); } } finally { g.splice(0, 4, ...keep); }
  g.splice(0, 4, 0, 0, 0, 0); try { const s = game(["fortuneteller", null]); s.players[0].pos = (T - 3 + 40) % 40; A.ok(go(s, { k: "roll" }, G.rng(3)).log.length); } finally { g.splice(0, 4, ...keep); }
});
ok("인기 여행지: 시작할 때 일반 도시 3곳, 5라운드마다 한 번, 더블은 라운드가 아님", () => {
  const seen = new Set(), r = G.rng(11); let same = 0; for (let k = 0; k < 3000; k++) { const s = G.create({ players: [{}, {}] }, r, NOW); A.equal(new Set(s.hot.t).size, 3); s.hot.t.forEach((t) => { A.equal(G.place(t).type, "city"); seen.add(t); }); const h = JSON.parse(JSON.stringify(s.hot)), x = HOT.turn(h, 6, [...G.TILES.filter((t) => t.type === "city").map((t) => t.i)], r); if (x.to.some((t) => x.from.includes(t))) same++; } A.equal(seen.size, 21); A.ok(Math.abs(same / 3000 - .386) < .04); // 직전 도시도 다시 뽑힐 수 있음
  let s = game(["architect", "investor"]); s.hot = { t: [1], next: 6 }; const mv = () => { s.players[s.turn].pos = 7; s.phase = "roll"; s.pend = null; s = at(s, "resort"); s.players.forEach((p) => { p.rest = 0; }); s.phase = "roll"; s.pend = null; };
  let c = 0, last = 0; for (let k = 0; k < 30; k++) { mv(); s.log.forEach((e) => { if (e.n > last) { last = e.n; if (e.k === "hot") { c++; A.equal((s.round - 1) % 5, 0); } } }); } A.equal(s.round, 16); A.equal(c, 3); A.equal(s.hot.next, 21);
  s = game(["architect", "investor"]); s.hot = { t: [1], next: 2 }; s.turn = 1; s.players[1].pos = 7; const a = JSON.stringify(go(s, { k: "roll" }, G.rng(9)).hot), b = JSON.stringify(go(s, { k: "roll" }, G.rng(9)).hot); A.equal(a, b); // 같은 씨앗이면 같은 결과(서버 재시도)
});
ok("통행료: HOT 2 · +독점 3 · +올림픽 3 · 모두 4배, 랜드마크 · 주인 바뀜에도 유지", () => {
  const s = game([null, null]), t = i("paris"), T = () => G.toll(s, t); put(s, 0, "paris"); A.equal(T(), 92); s.hot.t = [t]; A.equal(T(), 184); s.oly = [{ t, until: 0 }]; A.equal(T(), 276); put(s, 0, "london"); A.equal(T(), 368); s.oly = []; A.equal(T(), 276); A.deepEqual(G.effects(s, t).map((x) => x.k), ["mono", "hot"]);
  put(s, 1, "paris", 4); A.equal(T(), 1610 * 2); s.hot.t.push(i("uyuni")); put(s, 0, "uyuni"); A.equal(G.toll(s, i("uyuni")), 100); // 관광지에는 붙지 않음
});
ok("마카오: 판돈을 고르고 2 · 4 · 8배, 틀리면 잃고, 멈추면 받음", () => {
  const s = at(game([null, null]), "casino"); s.players[0].cash = 1500; s.pend.bets = [100, 300, 1000]; const c = (g) => g.players[0].cash, bet = (g, b, r) => go(g, { k: "casino", pick: 1, bet: b }, seq(r)), more = (g, r) => go(g, { k: "casino", pick: 0 }, seq(r));
  A.deepEqual(s.pend, { k: "casino", bets: [100, 300, 1000], bet: 100, step: 0, win: 0 }); A.equal(c(go(s, { k: "pass" })), 1500);
  A.equal(c(bet(s, 300, .9)), 1200); A.equal(bet(s, 300, .9).turn, 1); A.equal(c(bet(s, undefined, .9)), 1400); // 판돈을 안 보내면 가장 작은 것
  const x = bet(s, 1000, .1); A.equal(c(x), 500); A.deepEqual(x.pend, { k: "casino", bet: 1000, step: 1, win: 2000 }); A.equal(c(go(x, { k: "pass" })), 2500);
  const y = more(x, .1); A.equal(c(go(y, { k: "pass" })), 4500); A.equal(c(more(y, .9)), 500); const z = more(y, .1); A.equal(c(z), 8500); A.equal(z.turn, 1);
  [50, 0, -100, 2000, "300", NaN].forEach((b) => A.throws(() => bet(s, b, .1))); A.throws(() => go(s, { k: "casino" })); A.equal(G.fallback(s).k, "pass");
  const land = (cash) => { const g = game([null, null]); g.players[0].cash = cash; return at(g, "casino"); }; A.equal(land(99).turn, 1); A.deepEqual(land(100).pend.bets, [100]); A.deepEqual(land(250).pend.bets, [100, 250]); A.deepEqual(land(300).pend.bets, [100, 300]); A.deepEqual(land(400).pend.bets, [100, 300, 400]); A.deepEqual(land(9000).pend.bets, [100, 300, 500]); A.equal(c(go(land(250), { k: "casino", pick: 0, bet: 250 }, seq(.9))), 0);
  const was = E.pair, two = game([null, null]), three = game([null, null, null]); two.players[0].cash = three.players[0].cash = 9000; E.pair = { stake: [100, 300, 1000] }; // 1:1 만 1,000 까지
  try { A.deepEqual(at(two, "casino").pend.bets, [100, 300, 1000]); A.deepEqual(at(three, "casino").pend.bets, [100, 300, 500]); } finally { E.pair = was; }
});
ok("마카오 주사위: 눈의 홀짝이 결과와 같고, 어느 화면에서나 같은 눈, 진짜 주사위처럼 고름", () => {
  const { faces, PAIRS } = require("../assets/marble/js/macau.js"), c = {}, N = 72000; A.deepEqual(PAIRS.map((x) => x.length), [18, 18]);
  for (let k = 0; k < N; k++) { const lit = k % 2, v = faces("g" + (k >> 6), k & 63, lit); A.equal((v[0] + v[1]) % 2 ? 0 : 1, lit); A.deepEqual(v, faces("g" + (k >> 6), k & 63, lit)); c[v] = (c[v] || 0) + 1; }
  A.equal(Object.keys(c).length, 36); Object.values(c).forEach((n) => A.ok(Math.abs(n - N / 36) < N / 36 * .12, "눈이 치우침 " + n));
});
ok("자리 채우기 · 컴퓨터는 같은 값만 봄", () => {
  A.deepEqual(CH.fill(["traveler", "traveler"], G.rng(1)), ["traveler", "traveler"]); A.equal(new Set(CH.fill([null, null, null, null], G.rng(2))).size, 4);
  for (let k = 0; k < 6; k++) { const r = G.rng(k), chars = CH.fill([null, null, null, null], r); let s = G.create({ players: chars.map((char, j) => ({ kind: "com", level: j % 2 ? "smart" : "normal", char })) }, r, NOW); const lv = [1, 1, 1, 1]; let t = 0; while (s.phase !== "end" && t++ < 4000) { const seat = G.actor(s); s = G.apply(s, seat, BOT.choose(s, seat, s.players[seat].level, "builder", r), { rnd: r, now: NOW + t * 9000 }); s.players.forEach((p, j) => { const v = G.levelOf(s, j); A.ok(v >= lv[j]); lv[j] = v; A.ok(p.cash >= 0 && Number.isInteger(p.cash)); }); A.equal(s.rnd, undefined); } A.equal(s.phase, "end"); }
});
console.log(`CREW MARBLE 캐릭터 시험 ${n}개 통과`);
