// CREW MARBLE 부동산의 값 셋(기본 가치 · 취득원가 · 매각 기준가) 시험 — node scripts/test-marble-value.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), E = require(D + "economy.js"), G = require(D + "engine.js");
require("./marble/fixed-numbers.js")(E); // 규칙 시험은 고정 숫자로(실제 숫자는 test-marble.js 에서 따로)
let n = 0; const ok = (name, f) => { try { f(); n++; } catch (e) { console.error("실패: " + name); throw e; } };
const seq = (...v) => () => (v.length ? v.shift() : .01), dice = (...v) => seq(...v.map((x) => (x - .5) / 6)), NOW = 1000, i = (id) => B.at[id];
const game = (chars = [null, null], cash = 1e5) => { const s = G.create({ players: chars.map((char, k) => ({ name: "P" + k, char })), mode: "UNLIMITED" }, G.rng(7), NOW); s.turn = s.first = 0; s.hot = { t: [], next: 1e9 }; s.players.forEach((p) => { p.cash = cash; p.laps = 3; }); return s; };
const go = (s, m) => G.apply(s, G.actor(s), m, { rnd: G.rng(1), now: NOW });
// 그 사람 차례에 그 칸으로 1 + 2 를 굴려 도착(월급 없이)
const at = (s, seat, id) => { s = JSON.parse(JSON.stringify(s)); s.turn = seat; s.phase = "roll"; s.pend = null; s.players[seat].pos = i(id) - 3; return G.apply(s, seat, { k: "roll" }, { rnd: dice(1, 2), now: NOW }); };
const buy = (s, seat, id, lv) => go(at(s, seat, id), { k: "buy", lv }), take = (s, seat, id) => go(at(s, seat, id), { k: "acquire" });
const all = (s) => s.players.reduce((a, p, k) => a + G.worth(s, k), 0);

ok("지시서의 예: 기본 1,380 → 인수 2,070 → 취득원가 2,070 · 매각 기준가 1,380 · 매각 690", () => {
  let s = buy(game(), 0, "paris", 3); const t = i("paris"); A.equal(G.invested(t, 3), 1380); A.equal(s.own[t].paid, 1380); A.equal(G.sellValue(s, t), 690);
  s = at(s, 1, "paris"); A.equal(s.pend.cost, 2070); const before = G.worth(s, 1); s = go(s, { k: "acquire" });
  A.deepEqual([s.own[t].o, s.own[t].lv, s.own[t].paid], [1, 3, 2070]); A.equal(G.worth(s, 1), before); // 낸 돈만큼 땅이 됨
  A.equal(G.valueOf(s, t, "asset"), 2070); A.equal(G.valueOf(s, t, "sell"), 1380); A.equal(G.valueOf(s, t, "acquire"), 1380); A.equal(G.sellValue(s, t), 690);
});
ok("통행료는 취득원가에 넣지 않음 · 기본 통행료는 누가 얼마에 샀든 같음", () => {
  let s = buy(game(), 0, "paris", 3); const toll = G.toll(s, i("paris")), c = s.players[1].cash; s = take(s, 1, "paris");
  A.equal(c - s.players[1].cash, toll + 2070); A.equal(s.own[i("paris")].paid, 2070); A.equal(G.toll(s, i("paris")), toll);
});
ok("인수 뒤 건설: 실제 낸 만큼만 더함(건축가 할인 포함)", () => {
  let s = take(buy(game([null, "architect"]), 0, "new-york", 2), 1, "new-york"); const t = i("new-york"); A.equal(s.own[t].paid, 1800); A.equal(s.pend.k, "build");
  const x = s.pend.lv.find((v) => v.lv === 4); A.equal(x.cost, 1200 - 192); s = go(s, { k: "build", lv: 4 }); A.equal(s.own[t].paid, 1800 + 1008); A.equal(G.sellValue(s, t), 1200); // 기본 2,400 의 절반
});
ok("할인해서 산 땅: 총자산 · 매각은 낸 돈, 인수 가격은 기본 가치", () => {
  let s = buy(game(["architect", null]), 0, "new-york", 3); const t = i("new-york"); A.equal(s.own[t].paid, 600 + 1200 - 192); A.equal(G.worth(s, 0), 1e5); A.equal(G.sellValue(s, t), 804); A.equal(at(s, 1, "new-york").pend.cost, 2700);
  s = buy(game(["traveler", null]), 0, "uyuni", 0); A.equal(s.own[i("uyuni")].paid, 170); A.equal(G.sellValue(s, i("uyuni")), 85);
});
ok("돌아가며 인수해도 인수 가격 · 취득원가가 오르지 않음(3명, 60번)", () => {
  let s = buy(game([null, null, null], 1e6), 0, "paris", 3); const first = all(s);
  for (let k = 1; k <= 60; k++) { s = at(s, k % 3, "paris"); A.equal(s.pend.cost, 2070); s = go(s, { k: "acquire" }); A.equal(s.own[i("paris")].paid, 2070); A.equal(all(s), first + 690); } // 첫 인수에서 한 번만 +690, 그 뒤는 그대로
});
ok("짜고 거래해도 두 사람 총자산의 합이 한계(칸마다 기본 가치의 50% + 할인) 안", () => {
  const rnd = G.rng(11), ids = ["paris", "new-york", "shanghai"]; let top = 0;
  for (let g = 0; g < 60; g++) {
    let s = game(["architect", "architect"]); const start = all(s);
    for (let k = 0; k < 40; k++) {
      const seat = Math.floor(rnd() * 2), id = ids[Math.floor(rnd() * 3)]; if (rnd() < .15 && s.own[i(id)]) { const o = s.own[i(id)]; s = JSON.parse(JSON.stringify(s)); s.players[o.o].cash += G.sellValue(s, i(id)); delete s.own[i(id)]; continue; } // 은행에 팔기
      s = at(s, seat, id); for (let j = 0; j < 3 && s.phase === "ask"; j++) { const q = s.pend; if (q.k === "acquire") s = go(s, { k: "acquire" }); else if (q.lv) s = go(s, { k: q.k, lv: q.lv[Math.floor(rnd() * q.lv.length)].lv }); else break; }
      const cap = ids.reduce((a, x) => a + 3 * E.price[x] * .5 + 3 * E.price[x] * .16, 0); A.ok(all(s) - start <= cap, all(s) - start + " > " + cap); top = Math.max(top, all(s) - start);
    }
  }
  A.ok(top > 0);
});
ok("은행에 되파는 것은 언제나 손해(모든 칸 · 단계 · 캐릭터, 산 땅과 인수한 땅)", () => {
  ["architect", "traveler", null].forEach((c) => G.TILES.filter((x) => P.buyable(x.id)).forEach((x) => at(game([c, null]), 0, x.id).pend.lv.forEach((v) => {
    let s = buy(game([c, null]), 0, x.id, v.lv); A.ok(G.sellValue(s, x.i) * 2 <= s.own[x.i].paid + 1); if (x.type !== "city" || v.lv > 3) return;
    s = take(s, 1, x.id); A.equal(s.own[x.i].paid, Math.round(G.invested(x.i, v.lv) * 1.5)); A.equal(G.sellValue(s, x.i), Math.round(G.invested(x.i, v.lv) / 2)); })));
});
ok("강제 인수(transfer 에 낸 돈) · 강제 매각(주인 없는 땅)", () => {
  const s = buy(game(), 0, "paris", 3), t = i("paris"); G.transfer(s, t, 1, 460); A.deepEqual(s.own[t], { o: 1, lv: 3, paid: 460 }); A.equal(G.sellValue(s, t), 230); G.transfer(s, t, null); A.equal(s.own[t], undefined);
});
ok("도시 교환: 돈이 새로 생기지 않음. land 는 땅을 따라가고 owner 는 저마다의 총자산이 그대로", () => {
  const was = E.basis.swap, make = () => buy(buy(game(), 0, "shanghai", 0), 1, "paris", 3), a = i("shanghai"), b = i("paris");
  E.basis.swap = "land"; let s = make(), w = [G.worth(s, 0), G.worth(s, 1)]; G.swap(s, a, b); A.deepEqual([s.own[a], s.own[b]], [{ o: 1, lv: 0, paid: 100 }, { o: 0, lv: 3, paid: 1380 }]); A.deepEqual([G.worth(s, 0) - w[0], G.worth(s, 1) - w[1]], [1280, -1280]);
  E.basis.swap = "owner"; s = make(); w = [G.worth(s, 0), G.worth(s, 1)]; G.swap(s, a, b); A.deepEqual([s.own[a], s.own[b]], [{ o: 1, lv: 0, paid: 1380 }, { o: 0, lv: 3, paid: 100 }]); A.deepEqual([G.worth(s, 0), G.worth(s, 1)], w); A.deepEqual([G.sellValue(s, a), G.sellValue(s, b)], [50, 50]);
  E.basis.swap = was;
});
ok("파산: 받을 사람이 받는 돈 = 현금 + 매각 기준가의 절반, 땅은 주인 없이", () => {
  let s = take(buy(game(), 0, "shanghai", 0), 1, "shanghai"); s.phase = "roll"; s = buy(s, 0, "new-york", 4); s = JSON.parse(JSON.stringify(s)); s.players[1].cash = 10; const got = s.players[0].cash; s = at(s, 1, "new-york");
  A.equal(s.players[1].alive, false); A.equal(s.own[i("shanghai")], undefined); A.equal(s.players[0].cash, got + 10 + 50); // 150 에 인수했어도 기준가는 100
});
ok("파산 위험 계산: 낼 통행료 · 현금 · 팔 수 있는 땅", () => {
  const s = buy(game(), 0, "new-york", 4), t = i("new-york"); s.players[1].pos = t - 7; s.players[1].cash = 3000; A.deepEqual(G.risk(s, 1), { sell: 0, most: 2100, short: 0, out: 0 });
  s.players[1].cash = 300; const r = G.risk(s, 1); A.equal(r.out.toFixed(3), (6 / 36).toFixed(3)); s.own[i("paris")] = { o: 1, lv: 4, paid: 5000 }; const q = G.risk(s, 1); A.equal(q.sell, 920); A.ok(q.short > 0);
});
console.log(`CREW MARBLE 부동산 값 시험 ${n}개 통과`);
