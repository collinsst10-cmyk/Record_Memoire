// CREW MARBLE 찬스카드 시험 — node scripts/test-marble-chance.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), C = require(D + "chance.js"), G = require(D + "engine.js");
let n = 0; const ok = (name, f) => { try { f(); } catch (e) { console.error("실패: " + name); throw e; } n++; };
const dice = (...v) => { const a = v.slice(); return () => (a.length ? (a.shift() - .5) / 6 : .01); }, NOW = 1000;
const game = (k = 2, o = {}) => { const s = G.create(Object.assign({ players: Array.from({ length: k }, (_, i) => ({ name: "P" + i })), mode: "UNLIMITED", deck: "draft" }, o), G.rng(7), NOW); s.turn = s.first = 0; s.x2 = {}; s.hot = { t: [], next: 1e9 }; return s; };
const seat = (s) => G.actor(s), go = (s, m, r) => G.apply(s, seat(s), m, { rnd: r || G.rng(1), now: NOW });
const put = (s, o, id, lv = 0) => { s.own[B.at[id]] = { o, lv }; };
const total = (s) => s.deck.draw.length + s.deck.used.length + s.players.filter((p) => p.card).length + (s.pend && s.pend.k === "keep" ? 1 : 0);
// 정한 카드를 맨 앞에 뽑기: 그 카드만 남기고 나머지는 버린 더미로
const drawn = (s, id) => { const all = s.deck.draw.concat(s.deck.used), i = all.indexOf(id); A.ok(i >= 0, id); all.splice(i, 1); s.deck = { draw: [id], used: all }; s.players[s.turn].pos = 0; return go(s, { k: "roll" }, dice(1, 2)); };
const ready = (c) => !!G.chanceFx[c.fx.k].run, has = (s, k) => s.log.filter((e) => e.k === k);

ok("24종 · 37장 · 묶음별 장수 · 첫 등장 확률", () => {
  A.equal(C.CARDS.length, 24); A.equal(new Set(C.CARDS.map((c) => c.id)).size, 24);
  const c = { all: 0 }; C.CARDS.forEach((x) => [["all"], [x.grade], [x.grade + "/" + x.kind]].forEach(([k]) => { c[k] = (c[k] || 0) + C.count(x); })); A.deepEqual(c, C.TOTAL);
  A.equal(C.CARDS.filter((x) => x.grade === "normal").length, 17);
  const pc = (v) => (v / 37 * 100).toFixed(2); A.equal(pc(c.normal), "75.68"); A.equal(pc(c.gold), "24.32"); A.equal(pc(c["normal/attack"] + c["gold/attack"]), "32.43"); A.equal(pc(C.count(C.get("jackpot"))), "2.70");
  C.CARDS.forEach((x) => { A.ok(G.chanceFx[x.fx.k], x.id); (G.chanceFx[x.fx.k].needs || []).forEach((k) => A.ok(k in C.RULES, k)); A.equal(!!G.chanceFx[x.fx.k].harm, x.kind === "attack"); });
});
ok("미확정 규칙이 남아 있으면 37장 덱은 열리지 않고, 게임은 시험용 덱을 씀", () => {
  A.throws(() => game(2, { deck: "main" }), /미확정/); A.equal(C.DECK, "test"); A.equal(game(2, { deck: undefined }).deck.draw.length, 10); A.throws(() => C.rule("payment", "main"));
});
ok("유한 덱: 한 바퀴에 장수만큼만 나오고, 다 쓰면 버린 더미를 다시 섞음", () => {
  let s = game(2, { deck: "test" }); const seen = []; const r = G.rng(3);
  for (let i = 0; i < 11; i++) { s.players.forEach((p) => { p.cash = 9000; p.pos = 0; p.rest = 0; }); s.turn = 0; s.phase = "roll"; s.pend = null; s = go(s, { k: "roll" }, (() => { const d = dice(1, 2); let k = 0; return () => (k++ < 2 ? d() : r()); })()); seen.push(has(s, "chance").pop().id); }
  A.equal(new Set(seen.slice(0, 10)).size, 10); A.equal(has(s, "reshuffle").length, 1); A.equal(total(s), 10);
});
ok("자금 카드 4종 금액", () => { [["travel-grant", 100], ["foreign-investment", 500], ["global-investment", 1000], ["jackpot", 3000]].forEach(([id, v]) => { const s = drawn(game(), id); A.equal(s.players[0].cash, 1500 + v); A.equal(s.turn, 1); A.ok(s.deck.used.includes(id)); }); });
ok("방어카드는 한 장만: 유지 · 교체, 가진 카드는 다시 섞이지 않음", () => {
  let s = game(); const all = total(s); s = drawn(s, "shield"); A.equal(s.players[0].card, "shield"); A.equal(total(s), all);
  s.turn = 0; s = drawn(s, "angel"); A.equal(s.pend.k, "keep"); A.equal(total(s), all); A.equal(G.chanceMoves(s).length, 2);
  const k = go(s, { k: "keep", swap: false }), w = go(s, { k: "keep", swap: true }); A.equal(k.players[0].card, "shield"); A.ok(k.deck.used.includes("angel")); A.equal(w.players[0].card, "angel"); A.ok(w.deck.used.includes("shield")); A.equal(total(k), all); A.equal(total(w), all);
});
ok("지진: 상대 도시만 · 토지와 랜드마크는 대상이 아님 · 한 단계", () => {
  let s = game(); put(s, 0, "rome", 2); put(s, 1, "paris", 3); put(s, 1, "london", 4); put(s, 1, "berlin", 0); put(s, 1, "uyuni"); s = drawn(s, "earthquake");
  A.deepEqual(s.pend.tiles, [B.at.paris]); ["rome", "london", "berlin", "uyuni"].forEach((id) => A.throws(() => go(s, { k: "target", t: B.at[id] }))); A.throws(() => go(s, { k: "pass" }));
  s = go(s, { k: "target", t: B.at.paris }); A.equal(s.own[B.at.paris].lv, 2); A.equal(s.turn, 1);
  s = drawn(game(), "earthquake"); A.equal(has(s, "fizzle").length, 1); A.equal(s.turn, 1);
});
ok("공격을 받은 사람에게 물음: 막기 · 받기, 남의 응답은 거절, 시간이 지나면 대신", () => {
  let s = game(3, { timer: true }); const all = total(s); put(s, 1, "paris", 3); s.deck.draw.splice(s.deck.draw.indexOf("shield"), 1); s.players[1].card = "shield"; s = drawn(s, "earthquake"); s = go(s, { k: "target", t: B.at.paris });
  A.equal(s.pend.k, "guard"); A.equal(G.actor(s), 1); [0, 2].forEach((k) => A.throws(() => G.apply(s, k, { k: "guard", use: false }, { rnd: G.rng(1), now: NOW })));
  let x = go(s, { k: "guard", use: true }); A.equal(x.own[B.at.paris].lv, 3); A.equal(x.players[1].card, null); A.equal(x.turn, 1); A.equal(total(x), all); A.throws(() => G.apply(x, 1, { k: "guard", use: true }, { rnd: G.rng(1), now: NOW }));
  x = go(s, { k: "guard", use: false }); A.equal(x.own[B.at.paris].lv, 2); A.equal(x.players[1].card, "shield"); A.equal(total(x), all);
  x = G.apply(s, 2, { k: "timeout" }, { rnd: G.rng(1), now: NOW + 61000 }); A.equal(x.players[1].away, 1); A.equal(x.players[0].away, 0); A.equal(x.own[B.at.paris].lv, 3);
  // 응답하던 사람 · 공격한 사람이 나가도 멈추지 않음
  x = G.apply(s, 1, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(x.phase, "roll"); A.equal(x.turn, 2); A.equal(total(x), all);
  x = G.apply(s, 0, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(x.phase, "roll"); A.equal(x.turn, 1); A.equal(x.own[B.at.paris].lv, 3); A.equal(total(x), all);
});
ok("올림픽 개최: 내 일반 도시만(랜드마크 가능) · 무료 · 도시가 없으면 버림 / 고향 방문은 확정 규칙", () => {
  let s = game(); put(s, 0, "rome", 4); put(s, 0, "uyuni"); put(s, 1, "paris"); s = drawn(s, "olympic-host"); A.deepEqual(s.pend.tiles, [B.at.rome]); A.throws(() => go(s, { k: "olympics", t: B.at.paris }));
  s = go(s, { k: "olympics", t: B.at.rome }); A.ok(G.hosting(s, B.at.rome)); A.equal(s.players[0].cash, 1500); A.equal(s.turn, 1);
  s = drawn(game(), "olympic-host"); A.equal(has(s, "fizzle").length, 1); A.equal(s.turn, 1); A.equal(C.rule("hometown", "main").salary, true);
});
ok("할인쿠폰은 공격을 막지 못함", () => { let s = game(); put(s, 1, "paris", 1); s.players[1].card = "discount-coupon"; s = go(drawn(s, "earthquake"), { k: "target", t: B.at.paris }); A.equal(s.own[B.at.paris].lv, 0); });
ok("고르는 대상: 지역 · 교환 · 감소 카드의 랜드마크 예외 · 같은 편 제외", () => {
  const s = game(4, { team: true }), aim = (k) => G.chanceFx[k].aim(s, 0), id = (a) => a.map((i) => G.idOf(i)).sort();
  put(s, 0, "rome"); put(s, 0, "tokyo", 4); put(s, 1, "paris", 4); put(s, 1, "london", 2); put(s, 2, "berlin", 2); put(s, 3, "seoul" in B.at ? "seoul" : "athens", 0); put(s, 1, "ryokan");
  A.deepEqual(id(aim("tollOnce").tiles), ["athens", "london", "paris"]); A.deepEqual(id(aim("tollGroup").tiles), ["athens", "london", "paris"]); A.deepEqual(id(aim("dropGroup").tiles), ["london"]);
  ["swap", "sell", "seize"].forEach((k) => A.deepEqual(id(aim(k).tiles), ["athens", "london"], k)); A.deepEqual(id(aim("swap").mine), ["rome"]); A.equal(aim("dropGroup").pick, "group");
});
ok("고르거나 사려는 중에 다른 사람이 나가도 이어짐", () => {
  let s = game(3); put(s, 1, "paris", 1); s = drawn(s, "earthquake"); let x = G.apply(s, 1, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(x.phase, "roll"); A.equal(has(x, "fizzle").length, 1);
  s = game(3); s.players[0].pos = B.at.paris - 3; s = go(s, { k: "roll" }, dice(1, 2)); x = G.apply(s, 1, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(x.pend.k, "buy"); x = go(x, { k: "buy", lv: 0 }); A.equal(x.turn, 2);
});
ok("아무 수나 두어도 카드 수가 변하지 않고 멈추지 않음", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const r = G.rng(seed); let s = G.create({ players: [{}, {}, {}], mode: "STANDARD", deck: "draft" }, r, 0), k = 0; const all = total(s);
    while (s.phase !== "end") { A.ok(++k < 4000); const mv = G.chanceMoves(s), q = s.pend; let m = mv ? mv[Math.floor(r() * mv.length)] : G.fallback(s); if (q && q.lv) m = { k: q.k, lv: q.lv.filter((x) => x.cost <= s.players[s.turn].cash).pop().lv }; s = G.apply(s, G.actor(s), m, { rnd: r, now: k * 9000 }); A.equal(total(s), all); s.players.forEach((p) => A.ok(p.cash >= 0)); }
  }
});
console.log(`CREW MARBLE 찬스카드 시험 ${n}개 통과`);
