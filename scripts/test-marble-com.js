// CREW MARBLE 컴퓨터 세 난이도 시험 — node scripts/test-marble-com.js
// 경기를 끝까지 돌리지 않음(사용자 「컴퓨터끼리 돌리지마」): 판을 만들어 두고 그 자리에서 고르는 수 하나만 봄
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), E = require(D + "economy.js"), G = require(D + "engine.js"), BOT = require(D + "bot.js"), W = require(D + "com.js"), PG = require(D + "games.js"), M = require(D + "maps.js"), P = require(D + "places.js"); BOT.strict = true;
const LV = ["normal", "smart", "master"]; let n = 0; const ok = (name, f) => { try { f(); } catch (e) { e.message = name + " — " + e.message; throw e; } n++; };
const copy = (v) => JSON.parse(JSON.stringify(v)), keep = (s) => { const c = copy(Object.assign({}, s, { rnd: undefined })); return c; };
const game = (map, k = 3, o = {}) => { const s = G.create(Object.assign({ players: Array.from({ length: k }, () => ({ kind: "com", level: "master" })), mode: "UNLIMITED", map }, o), G.rng(7), 1000); s.turn = s.first = 0; s.x2 = {}; s.hot = { t: [], next: 1e9 }; s.players.forEach((p) => { p.cash = 3000; p.char = null; }); return s; };
const own = (s, seat, t, lv = 0) => { const i = typeof t === "number" ? t : B.at[t]; s.own[i] = { o: seat, lv, paid: 100 }; return s; };
const cities = () => G.TILES.filter((t) => t.type === "city"), groups = () => { const g = [...new Set(cities().map((t) => t.group))].map((g) => G.groupTiles(g).map((t) => t.i)); return [0, 2, 4, 6, 1, 3, 5, 7].map((k) => g[k]); }; // 한 줄을 다 채우지 않게 떨어진 색부터
const put = (s, t) => { for (let k = 1; k < 200; k++) { const a = Object.assign({}, s, { players: s.players.map((p, i) => (i === s.turn ? Object.assign({}, p, { pos: (t - 3 + G.N) % G.N, rest: 0, fly: false }) : p)) }), e = G.apply(a, s.turn, { k: "roll" }, { rnd: G.rng(k), now: 1000 }); const m = e.log.find((x) => x.k === "move"); if (m && m.steps === 3) return e; } throw Error("도착하지 못함"); }; // 세 칸 걸어 그 칸에 도착한 판
const ask = (s, lv, seed = 1, st = "builder") => BOT.choose(s, G.actor(s), lv, st, G.rng(seed));
// 아무렇게나 만든 판(가진 땅 · 돈 · 자리 · 캡슐)
function random(map, r, k) {
  const s = game(map, k, k === 4 && r() < .4 ? { team: true } : {}); for (const t of G.TILES) if (P.buyable(t.id) && r() < .6) own(s, Math.floor(r() * k), t.i, t.type === "city" ? Math.floor(r() * 5) : 0);
  s.round = 3 + Math.floor(r() * 12); s.players.forEach((p) => { p.cash = Math.floor(r() * 5000); p.laps = Math.floor(r() * 5); p.pos = Math.floor(r() * G.N); if (map === "yongwon") { const a = E.items.list.slice().sort(() => r() - .5).slice(0, Math.floor(r() * 3)); if (a.length) p.items = a; p.marbles = Math.floor(r() * 4); } });
  s.turn = Math.floor(r() * k); return s;
}

ok("난이도 셋 · 이름 · 모르는 난이도와 옛 경기의 값", () => {
  A.deepEqual(Object.values(W.LEVELS).map((l) => l.name), ["보통", "어려움", "매우 어려움"]); A.deepEqual(Object.keys(W.LEVELS), LV); // 키 normal · smart 는 저장된 옛 경기가 씀 — 바꾸지 말 것
  const s = G.create({ players: ["normal", "smart", "master", "toString"].map((level) => ({ kind: "com", level })) }, G.rng(1), 0); A.deepEqual(s.players.map((p) => p.level), [...LV, "normal"]); A.equal(new Set(s.players.map((p) => p.cash)).size, 1);
});
const boards = []; for (const map of ["world", "yongwon"]) { const r = G.rng(map.length); for (let i = 0; i < 70; i++) boards.push([map, random(map, r, 2 + (i % 3)), r]); }
ok("만든 판 140개 · 두 맵: 세 난이도 모두 규칙에 맞는 수만 고름(주사위 · 도착한 칸)", () => {
  const kinds = new Set(); let count = 0; for (const [map, s, r] of boards) { M.use(map); for (const lv of LV) {
    const a = ask(copy(keep(s)), lv, count + 1); G.apply(s, s.turn, a, { rnd: G.rng(3), now: 1000 }); count++;
    for (let j = 0; j < 4; j++) { let t; try { t = put(copy(keep(s)), Math.floor(r() * G.N)); } catch (e) { continue; } for (let q = 0; q < 3 && t.pend && t.phase === "ask"; q++) { kinds.add(t.pend.k); const m = ask(t, lv, count); t = G.apply(t, G.actor(t), m, { rnd: G.rng(count), now: 1000 }); count++; } }
  } } ["buy", "build", "toll", "acquire", "casino", "olympics", "capsule", "fish", "claw", "flea", "gym", "play", "shelf", "develop"].forEach((k) => A.ok(kinds.has(k), k)); A.ok(count > 1000);
});
ok("숨은 정보를 보지 않음: 덱 · 기록 · 남의 통발 · 남이 가진 카드와 캡슐의 종류를 바꿔도 같은 수", () => {
  for (const [map, s] of boards) { M.use(map); for (const lv of LV) for (const t0 of [null, 5, 12, 21, 30]) {
    let s1 = copy(keep(s)); if (t0 != null) { try { s1 = keep(put(s1, t0)); } catch (e) { continue; } if (!s1.pend) continue; } const me = G.actor(s1); s1.traps = [{ o: (me + 1) % s1.players.length, t: 7 }]; const h = copy(s1);
    h.deck = null; h.log = null; h.traps = [{ o: (me + 1) % h.players.length, t: 19 }]; h.players.forEach((p, k) => { if (k === me || (s1.opt.team && p.team === s1.players[me].team)) return; if (p.items) p.items = p.items.map(() => "xx"); });
    A.deepEqual(ask(h, lv, 9), ask(s1, lv, 9), map + " " + lv + " " + (s1.pend && s1.pend.k));
  } }
});

/* ---------- 이름에 걸맞은 판단 ---------- */
ok("끝낼 수 있으면 바로 끝냄: 마지막 한 칸(세 난이도 모두)", () => { for (const map of ["world", "yongwon"]) for (const lv of LV) {
  const s = game(map), g = (M.use(map), groups()); g.slice(0, 3).flat().forEach((t) => own(s, 0, t)); const last = g[2][0]; delete s.own[last]; s.players[0].cash = 1200; const t = put(s, last); A.equal(t.pend.k, "buy"); const m = ask(t, lv); A.equal(m.k, "buy"); A.ok(G.apply(t, 0, m, { rnd: G.rng(1), now: 1 }).win, lv);
} });
ok("상대가 이기기 직전이면 그 칸을 막음: 돈이 빠듯해도(세 난이도 모두)", () => { for (const map of ["world", "yongwon"]) for (const lv of LV) {
  const s = game(map); M.use(map); const g = groups(); g.slice(0, 3).flat().forEach((t) => own(s, 1, t)); const last = g[2][0]; delete s.own[last]; s.players[0].cash = G.price(last) + 60; A.equal(ask(put(s, last), lv).k, "buy", map + lv);
} });
ok("1등 견제: 매우 어려움은 같은 공격이라도 1등에게", () => { M.use("yongwon"); const s = game("yongwon"); s.players[0].items = ["vsleep"]; s.players[2].cash = 9000; cities().slice(0, 5).forEach((t) => own(s, 2, t.i, 3)); const m = ask(s, "master"); A.deepEqual(m, { k: "item", id: "vsleep", to: 2 }); });
ok("통행료 대비: 바로 앞에 비싼 가게가 있으면 매우 어려움은 현금을 남기고, 앞이 비었으면 지음", () => {
  M.use("world"); const t = cities()[20].i, s = game("world"); s.players[0].cash = 1100; const open = put(s, t); cities().map((c) => c.i).filter((i) => (i - t + G.N) % G.N >= 5 && (i - t + G.N) % G.N <= 9).forEach((i, k) => own(s, 1 + (k % 2), i, 3)); const q = put(s, t);
  A.equal(ask(open, "master").lv, 2); A.equal(ask(q, "master").k, "pass"); A.equal(ask(q, "normal").k, "buy"); // 보통은 거기까지는 못 봄
});
ok("캡슐을 아껴 둠: 어려움부터는 작은 통행료에 우산을 쓰지 않고, 큰 통행료에는 셋 다 씀", () => {
  M.use("yongwon"); const s = game("yongwon"), cs = cities().map((t) => t.i), small = cs[2], big = cs[cs.length - 1]; own(s, 1, small, 1); own(s, 1, big, 4); s.players[0].items = ["umbrella"]; s.players[0].cash = 9000; const a = put(copy(keep(s)), small), b = put(copy(keep(s)), big); A.equal(a.pend.k, "toll");
  for (const lv of LV) A.ok(ask(b, lv).umb, lv); for (const lv of ["smart", "master"]) A.ok(!ask(a, lv).umb, lv);
});
ok("캡슐 때 맞추기: 쓸모없을 때는 아끼고, 이길 수 있는 인수에는 바로 씀", () => {
  M.use("yongwon"); for (const lv of LV) { const s = game("yongwon"), g = groups(); g.slice(0, 3).flat().forEach((t) => own(s, 0, t)); const t = g[2][0]; own(s, 1, t, 2); s.players[0].items = ["balloon"]; A.deepEqual(ask(s, lv), { k: "item", id: "balloon", t }, lv); }
  const s = game("yongwon"); s.players[0].items = ["vrain"]; s.players.slice(1).forEach((p) => { p.cash = 20; }); A.equal(ask(s, "master").k, "roll");
});
ok("상대에게 승리를 주는 맞바꾸기는 하지 않음", () => {
  M.use("yongwon"); const g = groups(); let seen = 0; for (const lv of LV) { const s = game("yongwon"); g.slice(0, 3).flat().forEach((t) => own(s, 1, t)); own(s, 0, g[2][0], 0); own(s, 0, g[6][0], 0); own(s, 1, g[5][0], 0); const q = put(s, B.at["yw-flea"]); if (!q.pend) continue; seen++; const m = ask(q, lv); if (m.k === "flea") A.ok(!G.apply(q, 0, m, { rnd: G.rng(1), now: 1 }).win, lv); } A.ok(seen);
});

/* ---------- 손으로 하는 것: 사람처럼 들쭉날쭉, 평균만 좋아짐 ---------- */
const stat = (f, k = 4000) => { const r = G.rng(11), a = Array.from({ length: k }, () => f(r)), m = a.reduce((x, y) => x + y, 0) / k; return { m, sd: Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / k), a }; }, up = (v) => A.ok(v[0] < v[1] && v[1] < v[2], JSON.stringify(v)), table = {};
ok("미니게임 네 가지: 평균은 오르고, 매우 어려움도 지거나 놓칠 때가 있음", () => { for (const id of E.play.list) {
  const x = LV.map((lv) => stat((r) => PG.GAMES[id].score(PG.clean(id, PG.GAMES[id].bot(r, W.LEVELS[lv].hand.play))))); up(x.map((v) => v.m)); x.forEach((v) => A.ok(v.sd > 0)); let w = 0; for (let i = 0; i < 4000; i++) if (x[0].a[i] > x[2].a[3999 - i]) w++; A.ok(w > 400 && w < 2000, id + " 보통이 이기는 비율 " + w / 4000); table[id] = `보통이 매우 어려움을 이길 확률 ${Math.round(w / 40)}%`;
} });
ok("헬스 404 · 인형뽑기 · 주사위 막대", () => {
  M.use("yongwon"); const gym = put(game("yongwon"), B.at["yw-gym"]), claw = put(game("yongwon"), B.at["yw-claw"]), g = LV.map((lv) => stat((r) => BOT.choose(gym, 0, lv, "builder", r).taps, 600)), c = LV.map((lv) => stat((r) => BOT.choose(claw, 0, lv, "builder", r).off, 600)); up(g.map((v) => v.m)); up(c.map((v) => -v.m)); table.gym = g.map((v) => v.m.toFixed(1)).join(" · "); g.forEach((v) => A.ok(v.sd > 2)); table.claw = c.map((v) => E.claw.steps.map(([w]) => Math.round(v.a.filter((x) => x <= w).length / 6) + "%").join("/")).join(" · "); c.forEach((v) => A.ok(v.a.some((x) => x > E.claw.steps[E.claw.steps.length - 1][0] * .66)));
  const s = game("world"); M.use("world"); /* 끝 숫자를 노리면 막대가 되돌아와 가운데보다 잘 맞음 */ const d = LV.map((lv) => { const c = {}; for (let i = 0; i < 300; i++) { const a = ask(s, lv, i + 1).aim; c[a] = (c[a] || 0) + 1; } return Math.max(...Object.values(c)) / 300; }); up(d); A.ok(d[2] < .8, "매우 어려움도 자주 빗나감 " + d[2]); table.aim = d.map((v) => Math.round(v * 100) + "%").join(" · ");
});
ok("고르는 시간: 한 수에 평균 30ms 안", () => { for (const lv of LV) { const t = process.hrtime.bigint(); let k = 0; for (const [map, s] of boards) { M.use(map); ask(s, lv); k++; } const ms = Number(process.hrtime.bigint() - t) / 1e6 / k; table["ms " + lv] = ms.toFixed(1); A.ok(ms < 30, lv + " " + ms); } });
console.log(`CREW MARBLE 컴퓨터 시험 ${n}가지 통과`); if (process.argv.includes("-v")) console.log(table);
