// CREW MARBLE 2대2 팀전 시험 — node scripts/test-marble-team.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), E = require(D + "economy.js"), G = require(D + "engine.js"), BOT = require(D + "bot.js"); BOT.strict = true;
require("./marble/fixed-numbers.js")(E); // 규칙 시험은 고정 숫자로(실제 숫자는 test-marble.js 에서 따로)
let n = 0; const ok = (name, f) => { try { f(); } catch (e) { console.log("실패: " + name); throw e; } n++; };
const dice = (...v) => { const a = v.slice(); return () => (a.length ? (a.shift() - .5) / 6 : .01); }, NOW = 1000;
const game = (o = {}) => { const s = G.create(Object.assign({ players: [0, 1, 2, 3].map((i) => ({ name: "P" + i })), team: true, mode: "UNLIMITED" }, o), G.rng(7), NOW); s.turn = s.first = 0; s.hot = { t: [], next: 1e9 }; return s; };
const go = (s, m, seat) => G.apply(s, seat == null ? G.actor(s) : seat, m, { rnd: G.rng(1), now: NOW });
const put = (s, seat, id, lv = 0) => { s.own[B.at[id]] = { o: seat, lv, paid: G.invested(B.at[id], lv) }; };
const at = (s, id) => { s.phase = "roll"; s.pend = null; s.players[s.turn].pos = (B.at[id] + 37) % 40; return G.apply(s, s.turn, { k: "roll" }, { rnd: dice(1, 2), now: NOW }); };
const cash = (s) => s.players.map((p) => p.cash), has = (s, k) => s.log.filter((e) => e.k === k);
const NAT = ["uyuni", "grand-canyon", "jungfrau", "lofoten"], grp = (g) => G.groupTiles(g).map((t) => t.id);

ok("편 나누기 · 순서 교대 · 돈은 따로", () => {
  let s = game(); A.deepEqual(s.players.map((p) => p.team), [0, 1, 0, 1]); A.deepEqual(cash(s), [1500, 1500, 1500, 1500]); A.deepEqual(s.players.map((p) => p.aids), [3, 3, 3, 3]);
  const order = []; for (let k = 0; k < 5; k++) { order.push(s.turn); s = at(s, "resort"); s.players.forEach((p) => { p.rest = 0; }); } A.deepEqual(order, [0, 1, 2, 3, 0]);
  A.throws(() => G.create({ players: [{}, {}], team: true }, G.rng(1), NOW)); A.ok(!("aids" in G.create({ players: [{}, {}] }, G.rng(1), NOW).players[0]));
});
ok("팀원 땅은 무료 · 인수 불가 · 방문 수도 안 오름", () => {
  let s = game(); put(s, 2, "paris", 2); s = at(s, "paris"); A.deepEqual(cash(s), [1500, 1500, 1500, 1500]); A.equal(s.turn, 1); A.equal(s.pend, null); A.equal(has(s, "friend").length, 1);
  s = game(); put(s, 2, "ryokan"); s = at(s, "ryokan"); A.ok(!s.visits[B.at.ryokan]); s = at(s, "ryokan"); A.equal(s.players[1].cash, 1350); A.equal(s.visits[B.at.ryokan], 1);
});
ok("정전 · 황사: 팀원이 방문하면 쓰지 않고, 상대가 방문할 때 쓰임", () => {
  let s = game(), t = B.at.berlin; put(s, 2, "berlin", 1); s.cuts = [{ id: "blackout", tiles: [t], off: 1, once: true, until: 0 }];
  s = at(s, "berlin"); A.equal(s.cuts.length, 1); A.equal(s.turn, 1); s = at(s, "berlin"); if (s.pend && s.pend.k === "toll") s = go(s, { k: "toll" }); A.equal(s.cuts.length, 0); A.equal(s.players[1].cash, 1500);
});
ok("공동 컬러 독점: 두 사람 도시를 합쳐 그룹 전체 통행료 2배, 상대가 섞이면 아님", () => {
  const s = game(); put(s, 0, "osaka"); put(s, 0, "singapore"); const a = G.toll(s, B.at.osaka); put(s, 2, "kyoto"); grp("a2").forEach((id) => A.ok(G.monopoly(s, B.at[id]))); A.equal(G.toll(s, B.at.osaka), a * 2); A.equal(G.toll(s, B.at.kyoto), 64);
  put(s, 1, "kyoto"); A.ok(!G.monopoly(s, B.at.osaka)); A.equal(G.toll(s, B.at.osaka), a);
  let q = game(); put(q, 2, "paris"); q = go(at(q, "london"), { k: "buy", lv: 0 }); A.equal(has(q, "mono").length, 1); // 팀원 것과 합쳐 완성되는 순간 알림
});
ok("자연 관광지: 두 사람 것을 합쳐 1 · 1.8 · 3배", () => {
  const s = game(), got = []; NAT.slice(0, 3).forEach((id, k) => { put(s, k % 2 ? 2 : 0, id); got.push(G.toll(s, B.at.uyuni)); }); A.deepEqual(got, [100, 180, 300]); A.equal(G.toll(s, B.at["grand-canyon"]), 420); put(s, 1, "lofoten"); A.equal(G.toll(s, B.at.lofoten), 220);
});
ok("팀 승리: 컬러 3그룹 · 관광지 4곳 · 라인 · 상대 전원 파산", () => {
  const win = (ids) => { const s = game(); ids.forEach((id, k) => put(s, k % 2 ? 2 : 0, id)); return at(s, "resort"); };
  [["color", ["a1", "a2", "b1"].flatMap(grp)], ["tour", NAT], ["line", B.SIDES[2].tiles.filter(P.buyable)]].forEach(([why, ids]) => { const s = win(ids); A.equal(s.phase, "end"); A.equal(s.win.why, why); A.deepEqual(s.win.seats, [0, 2]); A.equal(win(ids.slice(1)).phase === "end", false); });
  let s = game(); s = go(s, { k: "quit" }, 1); A.equal(s.phase, "roll"); s = go(s, { k: "quit" }, 3); A.equal(s.win.why, "bankrupt"); A.deepEqual(s.win.seats, [0, 2]);
});
ok("자산 승리: 두 사람 총자산 합계, 한 명이 파산했어도 함께 이김", () => {
  const end = (f) => { let s = game({ mode: "QUICK" }); f(s); s.last = true; s.turn = 3; if (!s.players[3].alive) s.turn = 1; return at(s, "resort"); };
  let s = end((x) => { x.players[0].cash = 100; x.players[2].cash = 2950; }); A.equal(s.win.why, "asset"); A.deepEqual(s.win.seats, [0, 2]);
  s = end((x) => { x.players[2].alive = false; x.players[2].cash = 0; x.players[0].cash = 3100; }); A.deepEqual(s.win.seats, [0, 2]);
});
ok("구매 지원: 승인하면 지원 · 결제 · 구매가 한 번에, 횟수 1 줄어듦", () => {
  let s = game(); s.players[0].cash = 300; s = at(s, "paris"); A.equal(s.pend.k, "buy"); A.throws(() => go(s, { k: "buy", lv: 0 })); A.deepEqual(G.aidOffer(s), [{ lv: 0, total: 460, short: 160, amt: 160 }, { lv: 1, total: 690, short: 390, amt: 390 }]);
  const a = go(s, { k: "helpAid", lv: 0 }); A.equal(G.actor(a), 2); A.deepEqual([a.pend.why, a.pend.total, a.pend.short, a.pend.amt, a.pend.from], ["buy", 460, 160, 160, 0]); A.deepEqual(cash(a), cash(s)); A.throws(() => go(a, { k: "aid", ok: true }, 0)); A.throws(() => go(a, { k: "aid", ok: true }, 1));
  const b = go(a, { k: "aid", ok: true }); A.deepEqual(cash(b), [0, 1500, 1340, 1500]); A.deepEqual(b.players.map((p) => p.aids), [3, 3, 2, 3]); A.deepEqual(b.own[B.at.paris], { o: 0, lv: 0, paid: 460 }); A.equal(b.turn, 1);
  A.throws(() => go(b, { k: "aid", ok: true }, 2)); // 같은 승인을 두 번 보내도 한 번만
});
ok("거절 · 시간 초과: 돈과 횟수 그대로, 같은 거래에 다시 부탁할 수 없음", () => {
  let s = game({ timer: true }); s.players[0].cash = 300; s = go(at(s, "paris"), { k: "helpAid", lv: 0 }); A.equal(s.due, NOW + E.team.answerSeconds * 1000);
  const no = go(s, { k: "aid", ok: false }), late = G.apply(s, 1, { k: "timeout" }, { rnd: G.rng(1), now: NOW + 11000 });
  [no, late].forEach((x) => { A.equal(x.pend.k, "buy"); A.equal(G.actor(x), 0); A.deepEqual(cash(x), cash(s)); A.equal(x.players[2].aids, 3); A.deepEqual(G.aidOffer(x), []); A.throws(() => go(x, { k: "helpAid", lv: 0 })); A.equal(go(x, { k: "pass" }).turn, 1); });
});
ok("지원 한도: 한 번 500, 팀원 현금까지, 3번, 상한은 설정값", () => {
  let s = game(); s.players[0].cash = 10; s = at(s, "new-york"); A.equal(s.pend, null); A.equal(has(s, "poor").length, 1); // 590 이 모자라 창도 안 열림
  s = game(); s.players[0].cash = 10; s.players[2].cash = 100; A.equal(G.aidMax(s, 0), 100); s = at(s, "tokyo"); A.deepEqual(G.aidOffer(s).map((x) => x.amt), []); A.equal(s.pend, null);
  s = game(); s.players[0].cash = 0; s.players[2].aids = 0; A.equal(at(s, "osaka").pend, null); s.players[2].aids = 1; s = go(go(at(s, "osaka"), { k: "helpAid", lv: 0 }), { k: "aid", ok: true }); A.equal(s.players[2].aids, 0); A.equal(G.aidMax(s, 0), 0);
  s = game(); s.players[0].cash = 10; A.throws(() => go(at(s, "osaka"), { k: "helpAid", lv: 3 })); A.throws(() => go(at(s, "osaka"), { k: "helpAid" }));
  s = game(); A.throws(() => go(at(s, "osaka"), { k: "helpAid", lv: 0 })); // 돈이 모자라지 않으면 부탁할 수 없음
});
ok("건설 지원", () => {
  let s = game(); put(s, 0, "paris"); s.players[0].cash = 100; s = at(s, "paris"); A.equal(s.pend.k, "build"); s = go(go(s, { k: "helpAid", lv: 1 }), { k: "aid", ok: true }); A.deepEqual(cash(s), [0, 1500, 1370, 1500]); A.deepEqual(s.own[B.at.paris], { o: 0, lv: 1, paid: 690 });
});
ok("통행료 지원: 땅을 파는 대신 · 500보다 많이 모자라면 나머지는 팔아서", () => {
  let s = game(); s.players[0].cash = 50; put(s, 0, "rome"); put(s, 1, "berlin", 1); s = at(s, "berlin"); A.equal(s.pend.k, "debt"); s = go(go(s, { k: "helpAid" }), { k: "aid", ok: true }); A.deepEqual(cash(s), [0, 1680, 1370, 1500]); A.ok(s.own[B.at.rome]);
  s = game(); s.players[0].cash = 100; put(s, 0, "new-york", 3); put(s, 1, "berlin", 3); s = at(s, "berlin"); A.equal(s.pend.amt, 720); s = go(s, { k: "helpAid" }); A.deepEqual([s.pend.short, s.pend.amt], [620, 500]); s = go(s, { k: "aid", ok: true }); A.equal(s.pend.k, "debt"); A.equal(s.players[0].cash, 600); A.deepEqual(G.aidOffer(s), []); s = go(s, { k: "debt", tiles: [B.at["new-york"]] }); A.equal(s.players[1].cash, 1500 + 720); A.equal(s.players[0].cash, 600 + 900 - 720); A.equal(s.players[2].aids, 2);
});
ok("파산 위기: 저절로 팀원에게 묻고, 승인하면 살고 거절하면 파산. 도와도 모자라면 묻지 않음", () => {
  const start = (lv, c = 100) => { const s = game(); s.players[0].cash = c; put(s, 1, "berlin", lv); put(s, 0, "shanghai"); put(s, 2, "taipei"); return s; };
  let s = start(2); A.ok(G.monopoly(s, B.at.taipei)); s = at(s, "berlin"); A.equal(s.pend.k, "aid"); A.equal(s.pend.why, "broke"); A.equal(s.pend.amt, 260);
  const y = go(s, { k: "aid", ok: true }); A.ok(y.players[0].alive); A.deepEqual(cash(y), [0, 1860, 1240, 1500]); A.ok(y.own[B.at.shanghai]);
  const x = go(s, { k: "aid", ok: false }); A.ok(!x.players[0].alive); A.equal(x.players[2].aids, 3); A.equal(x.players[1].cash, 1500 + 150); A.ok(!x.own[B.at.shanghai]); A.equal(x.own[B.at.taipei].o, 2); A.ok(!G.monopoly(x, B.at.taipei)); A.equal(x.turn, 1); A.equal(x.phase, "roll"); // 땅은 팀원에게 넘어가지 않고 공동 독점은 풀림
  let z = at(x, "resort"); A.equal(z.turn, 2); z = at(z, "resort"); A.equal(z.turn, 3); z = at(z, "resort"); A.equal(z.turn, 1); A.equal(G.mateOf(z, 2), null); // 남은 팀원은 계속
  s = at(start(3), "berlin"); A.ok(!s.players[0].alive); A.equal(has(s, "aidask").length, 0);
});
ok("통행료 방어: 팀원의 천사만, 카드는 쓰고 버림, 막은 뒤 인수는 그대로", () => {
  const start = (card) => { const s = game(); put(s, 1, "berlin", 2); s.players[2].card = card; return at(s, "berlin"); };
  let s = start("angel"); A.equal(s.pend.k, "toll"); A.equal(G.guardOffer(s), 2); A.deepEqual(cash(s), [1500, 1500, 1500, 1500]); s = go(s, { k: "helpGuard" }); A.equal(G.actor(s), 2);
  const y = go(s, { k: "cover", use: true }); A.deepEqual(cash(y), [1500, 1500, 1500, 1500]); A.equal(y.players[2].card, null); A.ok(y.deck.used.includes("angel")); A.equal(y.pend.k, "acquire");
  const x = go(s, { k: "cover", use: false }); A.equal(x.players[2].card, "angel"); A.equal(x.players[1].cash, 1860); A.equal(x.pend.k, "acquire");
  ["shield", "discount-coupon", "takeover-coupon", "resort-escape"].forEach((c) => { const q = start(c); A.equal(q.players[1].cash, 1860); A.equal(q.players[2].card, c); });
  A.throws(() => go(start("angel"), { k: "toll", card: true })); // 팀원 카드를 내 것처럼 쓸 수 없음
});
ok("공격 방어: 주인이 먼저, 없거나 안 쓰면 팀원이 대신. 같은 공격에 두 장 쓰지 않음", () => {
  const quake = (a, b) => { let s = game(); put(s, 1, "berlin", 2); s.players[1].card = a; s.players[3].card = b; s.deck.draw = ["earthquake"]; s.players[0].pos = 0; s = G.apply(s, 0, { k: "roll" }, { rnd: dice(1, 2), now: NOW }); return go(s, { k: "target", t: B.at.berlin }); };
  const lv = (s) => s.own[B.at.berlin].lv; let s = quake(null, "shield"); A.equal(G.actor(s), 3); A.equal(s.pend.for, 1); const y = go(s, { k: "guard", use: true }); A.equal(lv(y), 2); A.equal(y.players[3].card, null); A.equal(lv(go(s, { k: "guard", use: false })), 1); A.equal(G.fallback(s).use, false);
  s = quake("shield", "angel"); A.equal(G.actor(s), 1); const z = go(s, { k: "guard", use: true }); A.equal(z.turn, 1); A.equal(z.players[3].card, "angel"); A.equal(lv(z), 2);
  s = go(s, { k: "guard", use: false }); A.equal(G.actor(s), 3); A.equal(lv(go(s, { k: "guard", use: true })), 2);
  A.equal(lv(quake(null, "discount-coupon")), 1);
  let t = game(); put(t, 2, "berlin", 2); t.deck.draw = ["earthquake"]; t.players[0].pos = 0; t = G.apply(t, 0, { k: "roll" }, { rnd: dice(1, 2), now: NOW }); A.equal(has(t, "fizzle").length, 1); // 팀원 도시는 공격할 수 없음
});
ok("부탁하는 중에 나가기: 팀원이 나가면 거절로, 땅 주인이 나가면 없던 일로", () => {
  let s = game(); s.players[0].cash = 300; s = go(at(s, "paris"), { k: "helpAid", lv: 0 }); let x = go(s, { k: "quit" }, 2); A.equal(x.pend.k, "buy"); A.equal(G.actor(x), 0); x = go(s, { k: "quit" }, 0); A.equal(x.turn, 1); A.equal(x.pend, null);
  s = game(); put(s, 1, "berlin", 2); s.players[2].card = "angel"; s = go(at(s, "berlin"), { k: "helpGuard" }); x = go(s, { k: "quit" }, 1); A.deepEqual([x.pend, x.phase, x.turn], [null, "roll", 2]); A.equal(x.players[2].card, "angel");
  s = game(); s.players[0].cash = 10; put(s, 1, "berlin", 2); s = at(s, "berlin"); A.equal(s.pend.why, "broke"); x = go(s, { k: "quit" }, 1); A.equal(G.actor(x), 2); x = go(x, { k: "aid", ok: true }); A.ok(x.players[0].alive); x = go(s, { k: "quit" }, 2); A.ok(!x.players[0].alive); A.equal(x.win.why, "bankrupt"); A.deepEqual(x.win.seats, [1, 3]);
});
ok("팀원에게 돈 · 땅 · 카드를 그냥 넘기는 길이 없음", () => {
  const s = at(game(), "shanghai"); ["give", "send", "transfer", "trade", "aid", "cover", "helpGuard"].forEach((k) => A.throws(() => go(s, { k, ok: true, use: true, to: 2, amt: 100 })));
  const q = game(); put(q, 2, "berlin", 1); A.equal(at(q, "berlin").pend, null);
});
ok("개인전에는 부탁이 없음", () => {
  let s = game({ team: false }); s.players[0].cash = 300; put(s, 1, "berlin", 1); s.players[2].card = "angel"; const x = at(s, "paris"); A.equal(x.pend, null); A.equal(has(x, "poor").length, 1); const y = at(s, "berlin"); A.equal(y.players[1].cash, 1680); A.equal(G.aidMax(s, 0), 0);
});
ok("함께 짓기: 팀원 도시에 내 돈으로, 주인은 그대로. 돈이 모자라면 창 없음 · 지원 부탁 없음 · 팀원이 나가면 없던 일", () => {
  E.team.joint = true; const paris = B.at.paris, start = (c = 1500, lv = 0) => { const s = game(); s.players[0].cash = c; put(s, 2, "paris", lv); return at(s, "paris"); };
  let s = start(); A.equal(s.pend.k, "build"); A.equal(s.pend.mate, 2); A.equal(G.actor(s), 0); const cost = s.pend.lv[0].cost, y = go(s, { k: "build", lv: 1 }); A.deepEqual(cash(y), [1500 - cost, 1500, 1500, 1500]); A.deepEqual([y.own[paris].o, y.own[paris].lv], [2, 1]); A.equal(has(y, "build")[0].to, 2); A.equal(y.turn, 1);
  A.deepEqual(G.aidOffer(s), []); A.equal(go(s, { k: "pass" }).own[paris].lv, 0); s = start(cost - 10); A.equal(s.pend, null); A.equal(s.turn, 1);
  s = go(start(), { k: "quit" }, 2); A.equal(s.pend, null); A.equal(s.turn, 1); let q = game(); put(q, 2, "ryokan"); A.equal(at(q, "ryokan").pend, null); // 관광지는 지을 것이 없음
  E.team.joint = false;
});
ok("올림픽: 팀원 도시에도 열 수 있고 상대 도시 · 개인전의 남의 도시는 안 됨", () => {
  let s = game(); put(s, 2, "rome", 1); put(s, 1, "berlin", 1); s = at(s, "olympics"); A.deepEqual(s.pend.tiles, [B.at.rome]); A.throws(() => go(s, { k: "olympics", t: B.at.berlin }));
  s = go(s, { k: "olympics", t: B.at.rome }); A.ok(G.hosting(s, B.at.rome)); A.equal(s.own[B.at.rome].o, 2);
});
ok("내 도시 규칙을 팀원 도시에도: START 개발 · 효과 해제 · 랜드마크 2배 · 찬스카드 · 만렙 능력, 상대 도시와 개인전은 아님", () => {
  const keep = { startBuild: E.startBuild, homeCure: E.homeCure, x2: E.x2, top: E.top }; Object.assign(E, { startBuild: true, homeCure: true, x2: { rate: 2, home: 4 } });
  const rome = B.at.rome, berlin = B.at.berlin, start = (o) => { const s = game(o); put(s, 2, "rome"); put(s, 1, "berlin"); return s; };
  let s = at(start(), "start"); A.equal(s.pend.k, "develop"); A.deepEqual(s.pend.tiles, [rome]); A.throws(() => go(s, { k: "develop", t: berlin }));
  const had = s.players[0].cash, cost = s.pend.list[0].cost, y = go(s, { k: "develop", t: rome }); A.deepEqual([y.own[rome].o, y.own[rome].lv], [2, 1]); A.equal(y.players[0].cash, had - cost); A.equal(y.players[2].cash, 1500); A.equal(has(y, "build")[0].to, 2);
  A.equal(at(start({ team: false }), "start").pend, null); let q = go(s, { k: "quit" }, 2); A.equal(q.pend, null); A.equal(q.turn, 1); // 고르는 중에 팀원이 나가면 없던 일
  q = at(start(), "olympics"); q = go(q, { k: "quit" }, 2); A.equal(q.pend, null); A.equal(q.turn, 1);
  s = start(); s.own[rome].lv = 4; s.cuts = [{ id: "blackout", tiles: [rome], off: 1, once: true, until: 0 }]; s = at(s, "rome"); A.equal(s.cuts.length, 0); A.equal(s.x2[rome], 0); A.equal(has(s, "friend").length, 1); A.equal(s.turn, 1);
  const card = (id, m) => { const x = start(); x.deck.draw = [id]; x.players[0].pos = 0; const z = G.apply(x, 0, { k: "roll" }, { rnd: dice(1, 2), now: NOW }); A.ok((z.pend.mine || z.pend.tiles).includes(rome), id); return go(z, m); };
  A.equal(card("free-build", { k: "target", t: rome }).own[rome].lv, 1); A.deepEqual(card("peak-season", { k: "target", t: rome }).cuts[0].tiles, [rome]);
  s = card("city-swap", { k: "target", mine: rome, t: berlin }); A.deepEqual([s.own[rome].o, s.own[berlin].o], [1, 2]); A.equal(has(s, "swap")[0].by, 2);
  E.top = { extend: 1, markup: .3 }; s = start(); s.players[0].char = "architect"; s.players[0].laps = 3; s = at(s, "start"); A.equal(s.own[rome].lv, 1); A.equal(s.own[berlin].lv, 0); A.equal(has(s, "rise")[0].to, 2);
  s = start(); const flat = G.takeCost(s, rome, 1); s.players[0].char = "negotiator"; s.players[0].laps = 3; A.equal(G.takeCost(s, rome, 1), Math.round(G.acquireCost(s, rome) * 1.3)); A.ok(flat < G.takeCost(s, rome, 1)); A.equal(G.takeCost(s, berlin, 0) <= G.acquireCost(s, berlin), true);
  s = start(); s.players[0].cash = 10; put(s, 1, "berlin", 3); A.ok(!at(s, "berlin").players[0].alive); // 팀원 땅은 대신 팔 수 없음
  Object.assign(E, keep);
});
ok("하이파이브: 주사위로 팀원 칸에 도착하면 둘 다 받음, START · 상대 · 개인전은 없음", () => {
  E.team.meet = 200; const on = (id, seat, o) => { const s = game(o); s.players[seat].pos = B.at[id]; return at(s, id); };
  let s = on("resort", 2); A.deepEqual(cash(s), [1700, 1500, 1700, 1500]); A.deepEqual([has(s, "meet")[0].to, has(s, "meet")[0].amt], [2, 200]); A.deepEqual(cash(on("resort", 1)), [1500, 1500, 1500, 1500]); A.deepEqual(cash(on("resort", 2, { team: false })), [1500, 1500, 1500, 1500]);
  A.equal(has(on("start", 2), "meet").length, 0); s = game(); s.players[2].pos = B.at.resort; s.players[2].alive = false; A.equal(has(at(s, "resort"), "meet").length, 0); E.team.meet = 0;
});
ok("컴퓨터 넷이 끝까지: 규칙에 맞는 수만 · 지원 · 방어가 실제로 일어남 · 돈이 새지 않음 · 덱을 보지 않음", () => {
  const seen = {};
  for (let seed = 1; seed <= 48; seed++) { // 팀원 방어는 드물게 나와 넉넉히
    const r = G.rng(seed), st = BOT.styles(4, G.rng(seed + 50)), lv = seed % 3 === 0 ? ["smart", "normal", "smart", "normal"] : seed % 3 === 1 ? Array(4).fill("smart") : Array(4).fill("normal");
    let s = G.create({ players: lv.map((level) => ({ kind: "com", level })), team: true, mode: "STANDARD" }, r, 0), k = 0, last = 0;
    while (s.phase !== "end") {
      A.ok(++k < 4000); const seat = G.actor(s), m = BOT.choose(s, seat, lv[seat], st[seat], G.rng(k)), sum = cash(s).reduce((a, b) => a + b, 0), was = s;
      A.deepEqual(BOT.choose(Object.assign({}, s, { deck: null }), seat, lv[seat], st[seat], G.rng(k)), m);
      s = G.apply(s, seat, m, { rnd: r, now: k * 6000 }); s.players.forEach((p) => A.ok(p.cash >= 0 && Number.isInteger(p.cash) && p.aids >= 0 && p.aids <= 3));
      const cards = s.deck.draw.length + s.deck.used.length + s.players.filter((p) => p.card).length + (s.pend && s.pend.k === "keep" ? 1 : 0); if (last) A.equal(cards, last); last = cards;
      if (m.k === "aid" && m.ok && was.pend.back.k !== "debt") A.equal(cash(s).reduce((a, b) => a + b, 0), sum - was.pend.total);
      if (m.k !== "roll") { const key = m.k + (m.ok === false || m.use === false ? "-" : ""); seen[key] = (seen[key] || 0) + 1; }
    }
    A.equal(s.win.seats.length % 2, 0);
  }
  ["helpAid", "aid", "helpGuard", "cover"].forEach((x) => A.ok(seen[x], x + " 가 한 번도 없음"));
});
console.log(`CREW MARBLE 팀전 시험 ${n}개 통과`);
