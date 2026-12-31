// CREW MARBLE 찬스카드 시험 — node scripts/test-marble-chance.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), C = require(D + "chance.js"), G = require(D + "engine.js");
require("./marble/fixed-numbers.js")(require(D + "economy.js")); // 규칙 시험은 고정 숫자로(실제 숫자는 test-marble.js 에서 따로)
let n = 0; const ok = (name, f) => { try { f(); } catch (e) { console.error("실패: " + name); throw e; } n++; };
const dice = (...v) => { const a = v.slice(); return () => (a.length ? (a.shift() - .5) / 6 : .01); }, NOW = 1000;
const game = (k = 2, o = {}) => { const s = G.create(Object.assign({ players: Array.from({ length: k }, (_, i) => ({ name: "P" + i })), mode: "UNLIMITED" }, o), G.rng(7), NOW); s.turn = s.first = 0; s.x2 = {}; s.hot = { t: [], next: 1e9 }; return s; };
const seat = (s) => G.actor(s), go = (s, m, r) => G.apply(s, seat(s), m, { rnd: r || G.rng(1), now: NOW });
const put = (s, o, id, lv = 0) => { s.own[B.at[id]] = { o, lv }; };
const total = (s) => s.deck.draw.length + s.deck.used.length + s.players.filter((p) => p.card).length + (s.pend && s.pend.k === "keep" ? 1 : 0);
// 정한 카드를 맨 앞에 뽑기: 그 카드만 남기고 나머지는 버린 더미로
const drawn = (s, id) => { const all = s.deck.draw.concat(s.deck.used); if (!C.get(id).qty) all.push(id); const i = all.indexOf(id); A.ok(i >= 0, id); all.splice(i, 1); s.deck = { draw: [id], used: all }; s.players[s.turn].pos = 0; return go(s, { k: "roll" }, dice(1, 2)); };
const has = (s, k) => s.log.filter((e) => e.k === k);

ok("29종 · 45장 · 묶음별 장수 · 첫 등장 확률", () => {
  A.equal(C.CARDS.filter((c) => c.qty).length, 29); A.equal(new Set(C.CARDS.map((c) => c.id)).size, 30);
  const c = { all: 0 }; C.CARDS.forEach((x) => [["all"], [x.grade], [x.grade + "/" + x.kind]].forEach(([k]) => { c[k] = (c[k] || 0) + x.qty; })); A.deepEqual(c, C.TOTAL);
  A.equal(C.CARDS.filter((x) => x.grade === "normal" && x.qty).length, 19);
  const pc = (v) => (v / 45 * 100).toFixed(2); A.equal(pc(c.normal), "68.89"); A.equal(pc(c.gold), "31.11"); A.equal(pc(c["normal/attack"] + c["gold/attack"]), "31.11"); A.equal(pc(C.get("jackpot").qty), "2.22");
  C.CARDS.forEach((x) => { A.ok(G.chanceFx[x.fx.k].run, x.id); A.equal(!!G.chanceFx[x.fx.k].harm, x.kind === "attack"); });
});
ok("유한 덱: 45장이 장수만큼 한 번씩만 나오고, 다 쓰면 버린 더미를 다시 섞음(보관 중인 카드는 빠짐)", () => {
  const s = game(), seen = [], F = require(D + "chance-fx.js"); A.equal(s.deck.draw.length, 45); s.players[1].card = s.deck.draw.splice(s.deck.draw.indexOf("angel"), 1)[0];
  const f = F.make({ TILES: G.TILES, log: (x, k, d) => x.log.push(Object.assign({ k }, d)), done() {}, pay() {}, bill() {}, give() {}, goto() {}, ask() {}, mateOf: () => null, tilesOf: () => [], ourTiles: () => [], hostTiles: () => [], isCity: () => false, teamOf: (x, k) => k, won: Math.round }), r = G.rng(3); s.rnd = r; s.players[0].card = null; s.log = [];
  for (let i = 0; i < 45; i++) { f.draw(s, r); const id = has(s, "chance").pop().id; seen.push(id); if (s.players[0].card) { s.deck.used.push(s.players[0].card); s.players[0].card = null; } }
  const first = seen.slice(0, 44); C.CARDS.forEach((c) => A.equal(first.filter((x) => x === c.id).length, c.id === "angel" ? 0 : c.qty, c.id)); A.equal(has(s, "reshuffle").length, 1); A.ok(!seen.includes("angel"));
});
ok("자금 카드 3종 금액", () => { [["foreign-investment", 500], ["global-investment", 1000], ["jackpot", 3000]].forEach(([id, v]) => { const s = drawn(game(), id); A.equal(s.players[0].cash, 1500 + v); A.equal(s.turn, 1); A.ok(s.deck.used.includes(id)); }); });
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
ok("공격을 받은 사람에게 물음: 막기 · 받기, 남의 응답은 거절, 시간이 지나면 카드를 쓰지 않음", () => {
  let s = game(3, { timer: true }); const all = total(s); put(s, 1, "paris", 3); s.deck.draw.splice(s.deck.draw.indexOf("shield"), 1); s.players[1].card = "shield"; s = drawn(s, "earthquake"); s = go(s, { k: "target", t: B.at.paris });
  A.equal(s.pend.k, "guard"); A.equal(G.actor(s), 1); [0, 2].forEach((k) => A.throws(() => G.apply(s, k, { k: "guard", use: false }, { rnd: G.rng(1), now: NOW })));
  let x = go(s, { k: "guard", use: true }); A.equal(x.own[B.at.paris].lv, 3); A.equal(x.players[1].card, null); A.equal(x.turn, 1); A.equal(total(x), all); A.throws(() => G.apply(x, 1, { k: "guard", use: true }, { rnd: G.rng(1), now: NOW }));
  x = go(s, { k: "guard", use: false }); A.equal(x.own[B.at.paris].lv, 2); A.equal(x.players[1].card, "shield"); A.equal(total(x), all);
  x = G.apply(s, 2, { k: "timeout" }, { rnd: G.rng(1), now: NOW + 61000 }); A.equal(x.players[1].away, 1); A.equal(x.players[0].away, 0); A.equal(x.own[B.at.paris].lv, 2); A.equal(x.players[1].card, "shield"); // 시간이 지나면 막지 않고 카드는 남음
  // 응답하던 사람 · 공격한 사람이 나가도 멈추지 않음
  x = G.apply(s, 1, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(x.phase, "roll"); A.equal(x.turn, 2); A.equal(total(x), all);
  x = G.apply(s, 0, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(x.phase, "roll"); A.equal(x.turn, 1); A.equal(x.own[B.at.paris].lv, 3); A.equal(total(x), all);
});
ok("올림픽 개최: 내 일반 도시만(랜드마크 가능) · 무료 · 도시가 없으면 버림", () => {
  let s = game(); put(s, 0, "rome", 4); put(s, 0, "uyuni"); put(s, 1, "paris"); s = drawn(s, "olympic-host"); A.deepEqual(s.pend.tiles, [B.at.rome]); A.throws(() => go(s, { k: "olympics", t: B.at.paris })); A.throws(() => go(s, { k: "pass" })); // 카드로 열 때는 꼭 고름
 
  s = go(s, { k: "olympics", t: B.at.rome }); A.ok(G.hosting(s, B.at.rome)); A.equal(s.players[0].cash, 1500); A.equal(s.turn, 1);
  s = drawn(game(), "olympic-host"); A.equal(has(s, "fizzle").length, 1); A.equal(s.turn, 1);
});
ok("할인쿠폰은 공격을 막지 못함", () => { let s = game(); put(s, 1, "paris", 1); s.players[1].card = "discount-coupon"; s = go(drawn(s, "earthquake"), { k: "target", t: B.at.paris }); A.equal(s.own[B.at.paris].lv, 0); });
ok("고르는 대상: 지역 · 교환 · 감소 카드의 랜드마크 예외 · 같은 편 제외(교환에 내놓는 것은 팀원 도시도)", () => {
  const s = game(4, { team: true }), aim = (k) => G.chanceFx[k].aim(s, 0), id = (a) => a.map((i) => G.idOf(i)).sort();
  put(s, 0, "rome"); put(s, 0, "tokyo", 4); put(s, 1, "paris", 4); put(s, 1, "london", 2); put(s, 2, "berlin", 2); put(s, 3, "seoul" in B.at ? "seoul" : "athens", 0); put(s, 1, "ryokan");
  A.deepEqual(id(aim("tollOnce").tiles), ["athens", "london", "paris"]); A.deepEqual(id(aim("tollGroup").tiles), ["athens", "london", "paris"]); A.deepEqual(id(aim("dropGroup").tiles), ["london"]);
  ["swap", "sell", "seize"].forEach((k) => A.deepEqual(id(aim(k).tiles), ["athens", "london"], k)); A.deepEqual(id(aim("swap").mine), ["berlin", "rome"]); A.equal(aim("dropGroup").pick, "group");
});
const hit = (s, id, m) => go(drawn(s, id), Object.assign({ k: "target" }, m)), visit = (s, who, id) => { s.turn = who; s.phase = "roll"; s.pend = null; s.players[who].pos = B.at[id] - 3; return go(s, { k: "roll" }, dice(1, 2)); };
ok("여행 지원금: 주사위를 직접 던져 합 × 100만원 · 시간이 지나면 저절로", () => {
  let s = drawn(game(), "travel-grant"); A.equal(s.pend.k, "throw"); A.deepEqual(G.fallback(s), { k: "throw" }); s = go(s, { k: "throw" }, dice(3, 5)); A.equal(s.players[0].cash, 2300); A.deepEqual(has(s, "cast")[0].d, [3, 5]); A.equal(s.turn, 1);
});
ok("수하물 초과 요금: 모두 홀짝을 고르고 틀린 사람만 500만원 · 순서 없이 · 컴퓨터는 바로", () => {
  let s = drawn(game(3), "payment"); A.deepEqual(s.pend.wait, [0, 1, 2]); const pick = (s, k, v, r) => G.apply(s, k, { k: "parity", pick: v }, { rnd: r || G.rng(1), now: NOW });
  s = pick(s, 2, 0); A.throws(() => pick(s, 2, 1)); A.throws(() => pick(s, 1, 2)); s = pick(s, 0, 1); A.deepEqual(s.pend.wait, [1]); A.equal(has(s, "cast").length, 0);
  s = pick(s, 1, 1, dice(1, 2)); A.deepEqual(s.players.map((p) => p.cash), [1000, 1000, 1500]); A.equal(s.turn, 1); A.ok(!s.bill && !s.pend); // 합 3 = 홀
  s = game(); s.players[1].kind = "com"; s = drawn(s, "payment"); A.deepEqual(s.pend.wait, [0]);
});
ok("수하물 초과 요금: 돈이 모자란 사람은 자기 땅을 팔고, 못 내면 파산. 다 내면 뽑은 사람의 차례로 이어짐", () => {
  const all = (s, v, r) => { while (s.pend && s.pend.k === "parity") s = go(s, { k: "parity", pick: v }, s.pend.wait.length === 1 ? r : null); return s; };
  let s = game(3); s.players[1].cash = 100; put(s, 1, "paris", 3); s = drawn(s, "payment"); s.again = true; s = all(s, 1, dice(1, 2)); A.equal(s.pend.k, "debt"); A.equal(seat(s), 1); A.equal(s.players[0].cash, 1000); A.equal(s.players[2].cash, 1500);
  s = go(s, G.fallback(s)); A.equal(s.own[B.at.paris], undefined); A.equal(s.players[2].cash, 1000); A.equal(s.turn, 0); A.equal(s.phase, "roll"); A.ok(!s.bill);
  s = game(3); s.players[0].cash = 100; s.players[2].cash = 100; s = drawn(s, "payment"); s = all(s, 1, dice(1, 2)); A.equal(s.phase, "end"); A.deepEqual(s.players.map((p) => p.alive), [false, true, false]);
  s = game(3); s.players[0].cash = 100; s = all(drawn(s, "payment"), 1, dice(1, 2)); A.equal(s.players[0].alive, false); A.equal(s.players[2].cash, 1000); A.equal(s.turn, 1);
});
ok("수하물 초과 요금: 시간이 지나면 안 고른 사람만 무작위 · 고를 때마다 시간이 늘지 않음 · 고르다 나가면 뺌", () => {
  let s = game(3, { timer: true }); s = drawn(s, "payment"); const due = s.due; A.equal(due, NOW + 25000); s = G.apply(s, 1, { k: "parity", pick: 0 }, { rnd: G.rng(1), now: NOW + 9000 }); A.equal(s.due, due);
  let x = G.apply(s, 1, { k: "timeout" }, { rnd: G.rng(1), now: due + 1 }); A.equal(has(x, "cast")[0].who.length, 3); A.deepEqual(x.players.map((p) => p.away), [1, 0, 1]);
  x = G.apply(s, 2, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.deepEqual(x.pend.wait, [0]); x = go(x, { k: "parity", pick: 0 }); A.equal(has(x, "cast")[0].who.length, 2);
  x = G.apply(s, 0, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(x.pend, null); A.equal(x.turn, 1);
});
ok("생일 파티: 상대 모두에게서 250만원씩, 1:1 은 500만원 · 모자라면 가진 만큼 · 팀원은 빼고 · 방패로 못 막음", () => {
  let s = game(3); s.players[1].cash = 100; s.players[2].card = "shield"; s = drawn(s, "birthday-party"); A.deepEqual(s.players.map((p) => p.cash), [1850, 0, 1250]); A.equal(s.players[2].card, "shield"); A.ok(s.players[1].alive); A.equal(s.turn, 1);
  s = drawn(game(4, { team: true }), "birthday-party"); A.deepEqual(s.players.map((p) => p.cash), [2000, 1250, 1500, 1250]); s = drawn(game(), "birthday-party"); A.deepEqual(s.players.map((p) => p.cash), [2000, 1000]); A.equal(C.textOf(C.get("birthday-party"), 2), "상대에게서 500만원을 받아요."); A.match(C.textOf(C.get("birthday-party"), 3), /250/); s = game(); s.players[1].cash = 0; A.equal(has(drawn(s, "birthday-party"), "fizzle").length, 1);
});
ok("무료 건설: 내 도시 한 단계 공짜 · 그랜드 호텔이면 랜드마크 · 랜드마크만 있으면 효과 없음", () => {
  let s = game(); put(s, 0, "paris", 3); put(s, 0, "rome"); put(s, 0, "london", 4); put(s, 1, "athens"); s = drawn(s, "free-build"); A.deepEqual([...s.pend.tiles].sort((a, b) => a - b), [B.at.rome, B.at.paris].sort((a, b) => a - b)); A.throws(() => go(s, { k: "target", t: B.at.athens }));
  s = go(s, { k: "target", t: B.at.paris }); A.equal(s.own[B.at.paris].lv, 4); A.equal(s.players[0].cash, 1500); s = game(); put(s, 0, "london", 4); A.equal(has(drawn(s, "free-build"), "fizzle").length, 1);
});
ok("성수기: 내 도시의 다음 통행료 3배 · 한 번 · 내가 가면 그대로 · 내 도시가 없으면 효과 없음", () => {
  let s = game(); put(s, 0, "paris", 1); put(s, 1, "london"); s = drawn(s, "peak-season"); A.deepEqual(s.pend.tiles, [B.at.paris]); const t = G.toll(s, B.at.paris); s = go(s, { k: "target", t: B.at.paris }); A.equal(G.due(s, B.at.paris), t * 3);
  s = visit(s, 0, "paris"); A.equal(s.cuts.length, 1); s.players[1].cash = 5000; s = visit(s, 1, "paris"); A.equal(s.players[1].cash, 5000 - t * 3); A.equal(s.cuts.length, 0); A.equal(has(drawn(game(), "peak-season"), "fizzle").length, 1);
});
ok("이동카드: 도착 효과 · START 를 지나면 월급과 바퀴 한 번만 · 중간 칸 효과 없음", () => {
  [["tax-collection", "tax"], ["world-tour", "airport"], ["resort-visit", "resort"], ["hometown", "start"]].forEach(([id, to]) => { const s = game(); put(s, 1, "paris", 4); const x = drawn(s, id); A.equal(x.players[0].pos, B.at[to]); A.equal(has(x, "salary").length, id === "hometown" ? 1 : 0); A.equal(x.players[0].laps, id === "hometown" ? 1 : 0); A.equal(has(x, "pay").length, 0); });
  let s = game(); const last = B.TILES.filter((t) => t.id === "chance").pop().i; s.deck.draw = ["resort-visit"]; s.players[0].pos = last - 3; s = go(s, { k: "roll" }, dice(1, 2)); A.equal(s.players[0].pos, B.at.resort); A.equal(has(s, "salary").length, 1); A.equal(s.players[0].cash, 1800);
});
ok("올림픽 관광: 개최 도시로 가서 도착 효과 · 없으면 올림픽 칸에서 개최 · 내 도시가 없으면 그냥 끝", () => {
  let s = game(); put(s, 1, "paris"); s.oly = [{ t: B.at.paris, until: 0 }]; let x = drawn(s, "olympic-tour"); A.equal(x.players[0].pos, B.at.paris); A.equal(x.players[1].cash, 1500 + 184);
  s = game(); put(s, 0, "rome"); x = drawn(s, "olympic-tour"); A.equal(x.players[0].pos, B.at.olympics); A.equal(x.pend.k, "olympics"); x = drawn(game(), "olympic-tour"); A.equal(x.players[0].pos, B.at.olympics); A.equal(x.turn, 1);
});
ok("정전 · 황사: 다음 상대 통행료 한 번 · 랜드마크에도 · 주인과 팀원이 지나가면 그대로", () => {
  for (const [id, pay] of [["blackout", 0], ["yellow-dust", 805]]) {
    let s = game(); put(s, 1, "paris", 4); s = hit(s, id, { t: B.at.paris }); A.equal(G.due(s, B.at.paris), pay); s = visit(s, 1, "paris"); A.equal(s.cuts.length, 1);
    s.players[0].cash = 5000; s = visit(s, 0, "paris"); A.equal(s.players[0].cash, 5000 - pay); A.equal(s.cuts.length, 0); A.equal(G.due(s, B.at.paris), 1610);
  }
  let s = game(4, { team: true }); put(s, 1, "paris", 1); s = hit(s, "blackout", { t: B.at.paris }); s = visit(s, 3, "paris"); A.equal(s.cuts.length, 1);
});
ok("전염병: 막은 사람의 도시만 빼고 지역 전체 절반 · 쓴 라운드 + 다음 두 라운드", () => {
  let s = game(3); put(s, 1, "paris"); put(s, 2, "london"); s.players[2].card = "shield"; s = hit(s, "epidemic", { t: B.at.paris }); s = go(s, { k: "guard", use: true }); A.equal(G.due(s, B.at.paris), 46); A.equal(G.due(s, B.at.london), 98);
  const r = s.round, spin = (x) => { x.phase = "roll"; x.pend = null; x.players.forEach((p) => { p.pos = B.at.start; p.rest = 0; }); x.players[x.turn].pos = B.at.resort - 3; return go(x, { k: "roll" }, dice(1, 2)); };
  while (s.round < r + 3) { A.equal(G.due(s, B.at.paris), 46); s = spin(s); } A.equal(G.due(s, B.at.paris), 92); A.equal(s.cuts.length, 0);
});
ok("통행료 감소가 겹치면 남은 금액에 차례로 곱하고, 할인쿠폰은 마지막", () => {
  let s = game(); put(s, 1, "paris", 2); s = hit(s, "epidemic", { t: B.at.paris }); s.turn = 0; s = hit(s, "yellow-dust", { t: B.at.paris }); A.equal(G.due(s, B.at.paris), 115); s.players[0].card = "discount-coupon"; s = visit(s, 0, "paris"); A.equal(s.pend.amt, 115); A.equal(s.pend.less, 58); A.deepEqual(G.fallback(s), { k: "toll", card: false }); A.equal(s.cuts.length, 1);
});
ok("외계인 침공: 지역의 상대 건물 모두 한 단계 · 토지와 랜드마크는 그대로", () => {
  let s = game(3); put(s, 1, "paris", 2); put(s, 2, "london", 4); s = hit(s, "alien-invasion", { t: B.at.paris }); A.equal(s.own[B.at.paris].lv, 1); A.equal(s.own[B.at.london].lv, 4); s = game(); put(s, 1, "paris"); A.equal(has(drawn(s, "alien-invasion"), "fizzle").length, 1);
});
ok("도시 교환: 건물째 맞바꿈 · 막으면 그대로 · 승리는 바로 판정", () => {
  let s = game(); put(s, 0, "rome", 1); put(s, 1, "paris", 3); s = hit(s, "city-swap", { t: B.at.paris, mine: B.at.rome }); A.deepEqual([s.own[B.at.paris].o, s.own[B.at.paris].lv, s.own[B.at.rome].o, s.own[B.at.rome].lv], [0, 3, 1, 1]);
  s = game(); put(s, 0, "rome", 1); put(s, 1, "paris", 3); s.players[1].card = "angel"; s = go(hit(s, "city-swap", { t: B.at.paris, mine: B.at.rome }), { k: "guard", use: true }); A.equal(s.own[B.at.paris].o, 1); A.equal(s.turn, 1);
});
ok("강제 매각: 주인이 매각가를 받고 빈 땅", () => { let s = game(); put(s, 1, "paris", 2); const v = G.sellValue(s, B.at.paris); A.equal(v, 460); s = hit(s, "forced-sale", { t: B.at.paris }); A.equal(s.own[B.at.paris], undefined); A.equal(s.players[1].cash, 1500 + v); A.equal(s.players[0].cash, 1500); });
ok("강제 인수: 지금 통행료를 주인에게 주고 건물째 · 낸 돈이 취득원가 · 돈이 모자란 도시와 랜드마크는 못 고름", () => {
  let s = game(); put(s, 1, "paris", 2); put(s, 1, "new-york", 3); put(s, 1, "rome", 4); s.players[0].cash = 1000; s = drawn(s, "forced-takeover"); A.deepEqual(s.pend.tiles, [B.at.paris]); s = go(s, { k: "target", t: B.at.paris });
  A.deepEqual(s.own[B.at.paris], { o: 0, lv: 2, paid: 460 }); A.equal(s.players[0].cash, 540); A.equal(s.players[1].cash, 1960);
});
ok("부동산 강탈: 공짜로 건물째 · 취득원가는 도시를 따라감 · 랜드마크와 관광지는 못 고름 · 막으면 그대로", () => {
  let s = game(); put(s, 1, "paris", 2); s.own[B.at.paris].paid = 700; put(s, 1, "rome", 4); put(s, 1, "uyuni"); s = drawn(s, "land-grab"); A.deepEqual(s.pend.tiles, [B.at.paris]); s = go(s, { k: "target", t: B.at.paris });
  A.deepEqual(s.own[B.at.paris], { o: 0, lv: 2, paid: 700 }); A.deepEqual(s.players.map((p) => p.cash), [1500, 1500]);
  s = game(); put(s, 1, "paris", 2); s.players[1].card = "shield"; s = go(hit(s, "land-grab", { t: B.at.paris }), { k: "guard", use: true }); A.equal(s.own[B.at.paris].o, 1); A.equal(s.players[1].card, null);
});
ok("현금 강탈: 현금의 20% · 최대 1,000 · 한 명이면 바로 · 여럿이면 고름 · 막으면 그대로 · 팀원은 못 고름", () => {
  let s = drawn(game(), "cash-grab"); A.deepEqual(s.players.map((p) => p.cash), [1800, 1200]); A.equal(s.turn, 1);
  s = game(3); s.players[2].cash = 9000; s = drawn(s, "cash-grab"); A.equal(s.pend.pick, "player"); A.deepEqual(s.pend.tiles, [1, 2]); A.deepEqual(G.fallback(s), { k: "target", t: 2 }); A.throws(() => go(s, { k: "target", t: 0 })); s = go(s, { k: "target", t: 2 }); A.deepEqual(s.players.map((p) => p.cash), [2500, 1500, 8000]);
  s = game(); s.players[1].card = "shield"; s = drawn(s, "cash-grab"); A.equal(s.pend.k, "guard"); const n = go(s, { k: "guard", use: false }), y = go(s, { k: "guard", use: true }); A.deepEqual(n.players.map((p) => p.cash), [1800, 1200]); A.deepEqual(y.players.map((p) => p.cash), [1500, 1500]); A.equal(has(y, "block")[0].t, y.players[1].pos);
  s = game(); s.players[1].cash = 0; A.equal(has(drawn(s, "cash-grab"), "fizzle").length, 1);
  s = drawn(game(4, { team: true }), "cash-grab"); A.ok(!s.pend.tiles.includes(2)); A.equal(s.pend.tiles.length, 2);
  s = game(3); s = drawn(s, "cash-grab"); s = G.apply(s, 1, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(s.players[2].cash, 1200);
});
ok("랜드마크 방문: 앞으로 가장 가까운 랜드마크 · 없으면 통행료가 가장 큰 도시 · 도시가 없으면 효과 없음", () => {
  let s = game(); s.players[0].cash = 9000; put(s, 1, "paris", 4); put(s, 1, "new-york", 4); s = drawn(s, "landmark-visit"); const near = [B.at.paris, B.at["new-york"]].sort((a, b) => a - b)[0]; A.equal(s.players[0].pos, near); A.equal(has(s, "jump").length, 1); A.equal(has(s, "pay")[0].t, near);
  s = game(); put(s, 1, "paris", 1); put(s, 1, "rome", 3); s = drawn(s, "landmark-visit"); A.equal(s.players[0].pos, B.at.rome);
  s = game(); put(s, 0, "paris", 4); s = drawn(s, "landmark-visit"); A.equal(s.players[0].pos, B.at.paris); A.equal(has(drawn(game(), "landmark-visit"), "fizzle").length, 1);
});
ok("리조트 탈출권도 시간이 지나면 저절로 쓰지 않음", () => { const s = game(); s.players[0].card = "resort-escape"; s.players[0].rest = 1; s.phase = "ask"; s.pend = { k: "resort", fee: 50, nth: 1, ticket: true }; A.deepEqual(G.fallback(s), { k: "resort", how: "roll" }); });
ok("고르거나 사려는 중에 다른 사람이 나가도 이어짐", () => {
  let s = game(3); put(s, 1, "paris", 1); s = drawn(s, "earthquake"); let x = G.apply(s, 1, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(x.phase, "roll"); A.equal(has(x, "fizzle").length, 1);
  s = game(3); s.players[0].pos = B.at.paris - 3; s = go(s, { k: "roll" }, dice(1, 2)); x = G.apply(s, 1, { k: "quit" }, { rnd: G.rng(1), now: NOW }); A.equal(x.pend.k, "buy"); x = go(x, { k: "buy", lv: 0 }); A.equal(x.turn, 2);
});
ok("아무 수나 두어도 카드 수가 변하지 않고 멈추지 않음", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const r = G.rng(seed); let s = G.create({ players: [{}, {}, {}], mode: "STANDARD" }, r, 0), k = 0; const all = total(s);
    while (s.phase !== "end") { A.ok(++k < 4000); const mv = G.chanceMoves(s), q = s.pend; let m = mv ? mv[Math.floor(r() * mv.length)] : G.fallback(s); if (q && q.lv) m = { k: q.k, lv: q.lv.filter((x) => x.cost <= s.players[s.turn].cash).pop().lv }; s = G.apply(s, G.actor(s), m, { rnd: r, now: k * 9000 }); A.equal(total(s), all); s.players.forEach((p) => A.ok(p.cash >= 0)); }
  }
});
console.log(`CREW MARBLE 찬스카드 시험 ${n}개 통과`);
