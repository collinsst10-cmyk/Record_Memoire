/* 우주맵(태양계 탐험) 규칙 시험 — node scripts/test-marble-space.js */
const J = "../assets/marble/js/", G = require(J + "engine.js"), E = require(J + "economy.js"), M = require(J + "maps.js"), P = require(J + "places.js"), S = require(J + "space.js"), B = require(J + "bot.js"), A = require("assert"); B.strict = true;
let n = 0; const t = (name, f) => { try { f(); n++; } catch (e) { console.log("✗ " + name); throw e; } };
M.use("space"); const at = (id) => G.TILES.find((x) => x.id === id).i, rnd = (v) => () => v;
function game(k = 2, more) { const s = G.create(Object.assign({ players: Array.from({ length: k }, () => ({ kind: "human" })), mode: "STANDARD", map: "space" }, more), G.rng(7), 1); s.turn = s.first = 0; return s; }
const go = (s, m, r, seat) => G.apply(s, seat == null ? s.turn : seat, m, { rnd: r || rnd(.4), now: 2 }), logs = (s, k) => s.log.filter((e) => e.k === k), last = (s, k) => logs(s, k).pop();
// 주사위 a, b 가 나오게
const dice = (a, b) => { const q = [(a - .5) / 6, (b - .5) / 6]; let i = 0; return () => (i < 2 ? q[i++] : .4); };
function roll(s, a, b) { for (let v = 0; v < 400; v++) { const r = G.rng(v + 1), x = G.apply(s, s.turn, { k: "roll" }, { rnd: r, now: 2 }), d = last(x, "dice").d; if (d[0] === a && d[1] === b) return x; } throw new Error("주사위"); }

t("36칸 · 땅 21 · 행성 8 · 무리마다 2~4곳, 한 무리는 한 줄 안", () => {
  A.equal(G.N % 4, 0); const buy = G.TILES.filter((x) => P.buyable(x.id)); A.equal(buy.length, 21); A.equal(buy.filter((x) => P.PLACES[x.id].planet).length, 8);
  const by = {}; buy.forEach((x) => (by[x.group] = by[x.group] || []).push(x)); A.equal(Object.keys(by).length, 8); Object.values(by).forEach((a) => { A(a.length >= 2 && a.length <= 4); A(a.every((x) => x.side === a[0].side)); });
  let p = 0; buy.forEach((x) => { A(G.price(x.i) > p); p = G.price(x.i); });
});
t("모든 땅에 사실 두 장, 힘은 정해진 다섯 가운데 하나, 퀴즈의 틀린 보기는 다른 천체", () => G.TILES.filter((x) => P.buyable(x.id)).forEach((x) => { const f = S.FACTS[x.id]; A.equal(f.length, 2); f.forEach((c) => A(S.POWERS[c[1]])); A(S.FOIL[x.id].every((y) => y !== x.id && S.FACTS[y])); }));
t("도착하면 사기 전에 발견, 발견하면 카드가 붙고 사기로 이어짐. 카드는 발견하는 순간에 뽑음", () => {
  let s = game(); s.players[0].pos = at("jupiter") - 3; s = roll(s, 1, 2); A.equal(s.pend.k, "find"); A(!(at("jupiter") in s.facts));
  const a = go(s, { k: "find" }, rnd(.1)), b = go(s, { k: "find" }, rnd(.9)); A.equal(a.facts[at("jupiter")], 0); A.equal(b.facts[at("jupiter")], 1); A.equal(a.pend.k, "buy"); A.equal(G.sky.power(a, at("jupiter")), "storm");
});
t("새 발견은 상금 200만", () => { let s = game(); s.players[0].pos = at("venus") - 2; s.pend = null; s.players[0].pos = at("venus"); s.phase = "ask"; s.pend = { k: "find", t: at("venus") }; const c = s.players[0].cash; s = go(s, { k: "find" }, rnd(.9)); A.equal(s.players[0].cash, c + E.space.find); });
t("폭풍 · 뜨거움은 이용료 1.5배, 다른 카드는 그대로", () => { const s = game(), i = at("venus"); s.own[i] = { o: 1, lv: 2, paid: 0 }; const a = G.due(s, i); s.facts[i] = 1; A.equal(G.due(s, i), a); s.facts[i] = 0; A(Math.abs(G.due(s, i) / a - 1.5) < .1, G.due(s, i) + "/" + a); });
t("센 중력: 바로 앞뒤 칸에 선 상대가 끌려와 이용료를 냄, 거기 일은 하지 않음", () => {
  let s = game(); const i = at("saturn"); s.own[i] = { o: 1, lv: 1, paid: 0 }; s.facts[i] = 0; s.players[0].pos = i + 1 - 3; s = roll(s, 1, 2); A.equal(last(s, "drag").t, i); A.equal(s.players[0].pos, i); A(last(s, "pay").amt > 0); A(!(i + 1 in s.facts));
});
t("센 중력은 모서리에 선 사람과 주인은 끌지 않음", () => { const s = game(), i = at("saturn"); s.facts[i] = 0; s.own[i] = { o: 1, lv: 1, paid: 0 }; A.equal(G.sky.drag(s, i + 1, 0), i); A.equal(G.sky.drag(s, i + 1, 1), null); A.equal(G.sky.drag(s, i - 1, 0), i); A.equal(G.sky.drag(s, at("sp-swing"), 0), null); });
t("얼음: 멈춘 상대는 다음 차례에 주사위 하나만큼만", () => {
  let s = game(); const i = at("uranus"); s.own[i] = { o: 1, lv: 0, paid: 0 }; s.facts[i] = 0; s.players[0].pos = i - 3; s = roll(s, 1, 2); A(last(s, "chill")); if (s.pend) s = go(s, { k: "pass" }); s.turn = 0; s.phase = "roll"; s.pend = null; s = roll(s, 2, 5); A.equal(last(s, "web").ice, 1); A.equal(logs(s, "move").pop().steps, 2);
});
t("태양에 딱 멈추면 월급과 햇빛 에너지(줄마다 100 · 50 · 20 · 10)", () => {
  let s = game(); [at("earth"), at("jupiter"), at("titan"), at("eris")].forEach((i) => { s.own[i] = { o: 0, lv: 0, paid: 0 }; }); s.players[0].pos = G.N - 3; const c = s.players[0].cash; s = roll(s, 1, 2); const e = last(s, "sun"); A.equal(e.amt, 180); A.equal(s.players[0].cash, c + 180 + logs(s, "salary").pop().amt);
});
t("중력 도움: 2~12칸만큼 바로 날아감", () => { let s = game(); s.players[0].pos = at("sp-swing") - 3; s = roll(s, 1, 2); A.equal(s.pend.k, "swing"); A.throws(() => go(s, { k: "swing", n: 13 })); A.throws(() => go(s, { k: "swing", n: 1 })); s = go(s, { k: "swing", n: 2 }); A.equal(s.players[0].pos, at("saturn")); A.equal(s.pend.k, "find"); });
t("보이저 1호: 내 차례가 두 번 오면 답장(돈 · 건설 · 장미)", () => {
  for (const what of ["cash", "build", "rose"]) {
    let s = game(); s.players[0].pos = at("sp-voyager") - 3; s.players[0].laps = 3; s.own[at("earth")] = { o: 0, lv: 0, paid: 0 }; s = roll(s, 1, 2); A.equal(s.pend.k, "signal"); s = go(s, { k: "signal", what }); A.equal(s.turn, 1); let c = s.players[0].cash, turns = 0;
    while (!last(s, "reply")) { const m = G.fallback(s), was = s.turn; if (was === 0 && s.phase === "roll") turns++; s.players[0].pos = s.players[0].pos; s = go(s, m.k === "roll" ? m : s.pend && ["buy", "build", "acquire", "flea", "meteor"].includes(s.pend.k) ? { k: "pass" } : m, G.rng(turns + 11), G.actor(s)); A(turns < 5); }
    A.equal(last(s, "reply").what, what); if (what === "cash") A.equal(last(s, "reply").amt, 300); if (what === "build") { A.equal(s.pend.k, "develop"); s = go(s, { k: "develop", t: at("earth") }); A(s.own[at("earth")].lv > 0); A.equal(s.turn, 0); A.equal(s.phase, "roll"); } if (what === "rose") { A.equal(s.pend.k, "rose"); s = go(s, { k: "rose", t: at("earth") }); A(G.items.locked(s, at("earth"))); A.equal(s.turn, 0); A.equal(s.phase, "roll"); }
    A(!s.pre);
  }
});
t("우주 망원경: 안개 낀 천체를 골라 발견하고 제값에 살 수 있음. 남은 곳이 없으면 200만", () => {
  let s = game(); s.players[0].pos = at("sp-scope") - 3; const f = JSON.parse(JSON.stringify(s)); s = roll(s, 1, 2); A.equal(s.pend.tiles.length, 16); const i = at("neptune"); ["mercury", "venus", "moon", "oort"].forEach((x) => A.throws(() => go(s, { k: "scope", t: at(x) }), x)); s = go(s, { k: "scope", t: i }); A(i in s.facts); A.equal(s.pend.k, "buy"); A.equal(s.pend.t, i); A.equal(s.players[0].pos, at("sp-scope")); s = go(s, { k: "buy", lv: 0 }); A.equal(s.own[i].o, 0);
  G.TILES.forEach((x) => { if (S.FACTS[x.id]) f.facts[x.i] = 1; }); const c = f.players[0].cash, z = roll(f, 1, 2); A.equal(z.players[0].cash, c + 200);
});
t("운석: 건물이 한 단계 내려가고 랜드마크는 안전, 안개 낀 곳은 사실만 드러남(상금 없음)", () => {
  const s = game(), i = at("earth"); s.phase = "ask"; s.pend = { k: "meteor" }; s.own[i] = { o: 1, lv: 3, paid: 0 }; s.facts[i] = 0; let a = go(s, { k: "meteor", t: i }); A.equal(a.own[i].lv, E.down(3)); s.own[i].lv = 4; a = go(s, { k: "meteor", t: i }); A.equal(a.own[i].lv, 4); A.equal(last(a, "meteor").safe, 1);
  const c = s.players[0].cash; a = go(s, { k: "meteor", t: at("venus") }, rnd(.9)); A(at("venus") in a.facts); A.equal(a.players[0].cash, c); A.throws(() => go(s, { k: "meteor", t: 9 }));
});
t("퀴즈: 가장 먼저 맞힌 사람에게 300만, 다 틀리면 없음", () => {
  let s = game(3); s.facts[at("jupiter")] = 0; s.facts[at("mars")] = 1; s.players[0].pos = 0; s = roll(s, 1, 2); A.equal(s.pend.k, "match"); A.equal(s.pend.game, "quiz"); A(s.pend.quiz.a.length === 2); const c = s.players.map((p) => p.cash);
  let a = go(s, { k: "match", v: 2000 }, 0, 0); a = go(a, { k: "match", v: 1500 }, 0, 1); a = go(a, { k: "match", v: 0 }, 0, 2); A.equal(last(a, "match").won, 1); A.equal(a.players[1].cash, c[1] + 300); A(!a.players[1].marbles);
  let b = s; [0, 1, 2].forEach((k) => { b = go(b, { k: "match", v: 0 }, 0, k); }); A.equal(last(b, "match").won, null);
});
t("퀴즈 문제: 2,000개 모두 보기가 둘이고 발견한 천체가 답. 크기 문제는 5% 넘게 다른 것만", () => {
  const r = G.rng(3), ids = Object.keys(S.FACTS); for (let k = 0; k < 2000; k++) { const a = ids.slice().sort(() => r() - .5).slice(0, 2 + k % 6).map((id) => [id, r() < .5 ? 0 : 1]), q = S.quiz(r, a); A.equal(q.a.length, 2); A.notEqual(q.a[0], q.a[1]); A(q.q && q.why); if (/어디/.test(q.q)) A(a.some(([id]) => P.PLACES[id].name === q.a[q.ok])); if (/더 클/.test(q.q)) { const [x, y] = q.a.map((w) => S.BODY[ids.find((id) => P.PLACES[id].name === w)][1]); A.equal(q.ok, x > y ? 0 : 1); A(Math.max(x, y) / Math.min(x, y) > 1.05); } } A(S.quiz(r, []).a[0] === "행성이에요");
});
const F = E.space.film, put = (s, id) => { s.players[0].pos = at(id) - 3; }; // 주사위 1 · 2 로 그 칸에
t("영화 칸 일곱은 땅이 아니고 기획안 자리에 있음. 캡슐 · 벼룩시장은 없음", () => { const w = G.TILES.filter((x) => P.PLACES[x.id].film); A.equal(w.map((x) => x.i + x.type).join(), "4worm,7dim,8rose,10farm,17train,19worm,23wreck"); A(w.every((x) => !P.buyable(x.id) && S.REAL[x.type])); A(!G.TILES.some((x) => ["capsule", "flea"].includes(x.type))); A.equal(G.TILES.filter((x) => x.type === "meteor").length, 2); });
t("웜홀: 반대쪽으로 나오고 차례가 끝남. 월급도 태양 구하기도 없음", () => {
  let s = game(); s.players[0].pos = 1; const c = s.players[0].cash; s.dim = [{ p: 0, to: 1, until: 9 }]; s = roll(s, 1, 2); A.equal(s.players[0].pos, 19); A.equal(s.turn, 1); A.equal(s.players[0].cash, c); A(s.dim);
  s = game(); s.players[0].pos = 16; s.dim = [{ p: 0, to: 1, until: 9 }]; const d = s.players[0].cash; s = roll(s, 1, 2); A.equal(s.players[0].pos, 4); A.equal(s.players[0].cash, d); A(s.dim); A.equal(s.players[0].laps, 0);
});
t("감자 농장: 라운드마다 100씩, 1,000까지. 거두면 다시 처음부터", () => { let s = game(); s.round = 4; put(s, "sp-farm"); const c = s.players[0].cash, a = roll(s, 1, 2); A.equal(a.players[0].cash, c + 400); A.equal(G.sky.crop(a), 0); s.round = 30; A.equal(G.sky.crop(s), 1000); s.farm = 28; A.equal(G.sky.crop(s), 200); });
t("태양 구하기: 둘이면 바로 짝, 셋이면 고름. 지나가기만 해도 600 · 300, 짝이 지나가도 됨. 세 라운드가 지나면 끝", () => {
  let s = game(); put(s, "sp-dim"); s = roll(s, 1, 2); A.deepEqual(s.dim, [{ p: 0, to: 1, until: 4 }]); A.equal(s.turn, 1); s.players[1].pos = G.N - 2; let c = s.players.map((p) => p.cash); let a = roll(s, 1, 2); A(!a.dim); A.equal(a.players[0].cash, c[0] + F.dim.win); A.equal(last(a, "dawn").half, F.dim.pal); A.equal(last(a, "dawn").by, 1);
  let b = JSON.parse(JSON.stringify(s)); b.rnd = s.rnd; b.players.forEach((p) => { p.pos = 9; }); for (let k = 0; b.dim && k < 40; k++) { b.players.forEach((p) => { p.pos = 9; }); b.pend = null; b.phase = "roll"; b = roll(b, 1, 2); if (b.pend) { b.pend = null; b.phase = "roll"; b.turn = G.actor(b); } b.turn = b.turn === 0 ? 1 : 0; if (b.turn === 0) { b.round++; G.sky.expire(b); } } A.equal(b.round, 5); A(!b.dim);
  let q = game(3); put(q, "sp-dim"); q = roll(q, 1, 2); A.deepEqual(q.pend, { k: "dim", to: [1, 2] }); A.throws(() => go(q, { k: "dim", to: 0 })); q = go(q, { k: "dim", to: 2 }); A.equal(q.dim[0].to, 2);
});
t("장미 별: 고른 내 땅은 세 라운드 동안 인수와 운석에서 안전, 이용료는 그대로. 땅이 없으면 200", () => {
  let s = game(); put(s, "sp-rose"); const c = s.players[0].cash; A.equal(roll(s, 1, 2).players[0].cash, c + 200); const i = at("earth"); s.own[i] = { o: 0, lv: 2, paid: 100 }; s.facts[i] = 0; s = roll(s, 1, 2); A.deepEqual(s.pend.tiles, [i]); s = go(s, { k: "rose", t: i }); A.equal(s.locks[0].until, 4);
  const m = JSON.parse(JSON.stringify(s)); m.phase = "ask"; m.pend = { k: "meteor" }; const h = go(m, { k: "meteor", t: i }); A.equal(h.own[i].lv, 2); A.equal(last(h, "meteor").safe, 2); s.players[1].pos = i - 3; const fee = G.fare(s, i, 1); s = roll(s, 1, 2); A(fee > 0); A.equal(last(s, "pay").amt, fee); A(last(s, "thorn")); A(!s.pend || s.pend.k !== "acquire");
});
t("은하열차역: 모서리 넷만, 태양으로 가면 월급과 태양 구하기", () => { let s = game(); put(s, "sp-train"); s.dim = [{ p: 1, to: 0, until: 9 }]; s = roll(s, 1, 2); A.deepEqual(s.pend.tiles, [0, 9, 18, 27]); A.throws(() => go(s, { k: "train", t: 5 })); const c = s.players.map((p) => p.cash), a = go(s, { k: "train", t: 0 }); A.equal(a.players[0].pos, 0); A(a.players[0].cash > c[0] + F.dim.pal); A.equal(a.players[1].cash, c[1] + F.dim.win); const b = go(s, { k: "train", t: 9 }); A.equal(b.pend.k, "scope"); A.equal(b.players[0].laps, 1); });
t("버려진 우주선: 400 을 찾고, 탔는지는 다음 차례에 뽑음(그 전에는 아무 데도 적혀 있지 않음)", () => {
  let s = game(); put(s, "sp-wreck"); s = roll(s, 1, 2); A.equal(s.pend.k, "wreck"); A.equal(go(s, { k: "pass" }).players[0].stow, undefined); const c = s.players[0].cash; s = go(s, { k: "wreck" }, rnd(.1)); A.equal(s.players[0].cash, c + 400); A.equal(s.players[0].stow, 1); A(!("alien" in s.players[0]));
  const t1 = (r) => { let x = JSON.parse(JSON.stringify(s)); x.players[1].pos = 2; let v = roll(x, 1, 2); for (let k = 0; v.turn !== 0 && k < 9; k++) v = go(v, v.pend ? (["buy", "build", "acquire"].includes(v.pend.k) ? { k: "pass" } : G.fallback(v)) : G.fallback(v), r, G.actor(v)); return v; };
  let seen = { on: 0, off: 0 }; for (let k = 0; k < 40; k++) { const v = t1(G.rng(k + 3)), e = last(v, "stow"); if (!e) continue; seen[e.on ? "on" : "off"]++; if (e.on) { A.equal(last(v, "munch").amt, 100); A.equal(v.players[0].alien, 1); } else A(!("alien" in v.players[0])); } A(seen.on > 5 && seen.off > 5, JSON.stringify(seen));
});
t("외계 생물: 100 · 200 · 400 을 먹고 떠남. 모서리에 딱 멈추면 내보냄. 파산하지 않음", () => {
  let s = game(); s.players[0].alien = 0; s.players[0].cash = 250; const eat = () => { s.turn = 1; s.phase = "roll"; s.pend = null; s.players[1].pos = 1; s.players[0].pos = 12; s = roll(s, 1, 2); A.equal(s.turn, 0); }; eat(); A.equal(s.players[0].cash, 150); eat(); A.equal(s.players[0].cash, 0); A(s.players[0].alive); eat(); A.equal(last(s, "munch").full, 1); A(!("alien" in s.players[0]));
  s.players[0].alien = 1; s.turn = 0; s.phase = "roll"; s.pend = null; s.players[0].pos = 15; s = roll(s, 1, 2); A(last(s, "eject")); A(!("alien" in s.players[0]));
});
t("점술가의 만렙은 영화 칸으로", () => { const s = game(); A(G.TILES.filter((t) => S.REAL[t.type]).length === 7); });
t("행성 다섯을 모으면 바로 승리, 팀전은 둘을 합침", () => {
  const ps = G.sky.planets(), s = game(); ps.slice(0, 4).forEach((i) => { s.own[i] = { o: 0, lv: 0, paid: 0 }; s.facts[i] = 1; }); s.phase = "ask"; s.pend = { k: "buy", t: ps[4], lv: G.levels(s, ps[4], 0, -1) }; s.players[0].cash = 9999; const a = go(s, { k: "buy", lv: 0 }); A.equal(a.phase, "end"); A.equal(a.win.why, "planet");
  const q = game(4, { team: true }); ps.slice(0, 4).forEach((i, k) => { q.own[i] = { o: k % 2 ? 0 : 2, lv: 0, paid: 0 }; }); q.phase = "ask"; q.pend = { k: "buy", t: ps[4], lv: G.levels(q, ps[4], 0, -1) }; q.players[0].cash = 9999; A.equal(go(q, { k: "buy", lv: 0 }).win.why, "planet");
});
t("컴퓨터끼리 60판이 멈추지 않고 끝남(2~4명, 팀전, 시간 넘김 포함)", () => {
  for (let g = 0; g < 60; g++) { const k = 2 + g % 3, team = k === 4 && g % 2 === 0, r = G.rng(900 + g), mind = G.rng(g + 5); let now = 1, s = G.create({ players: Array.from({ length: k }, (_, i) => ({ kind: "com", level: ["normal", "smart"][i % 2] })), mode: "STANDARD", map: "space", team, timer: true }, r, now), c = 0; while (s.phase !== "end") { A(++c < 4000, "멈춤"); const seat = G.actor(s); now += 4000; s = g % 10 === 9 && c % 7 === 0 ? G.apply(s, null, { k: "timeout" }, { rnd: r, now: s.due + 1 }) : G.apply(s, seat, B.choose(s, seat, "smart", "builder", mind), { rnd: r, now }); s.players.forEach((p) => A(p.cash >= 0 && Number.isInteger(p.cash))); } }
});
t("다른 맵에는 우주 규칙이 없음", () => { for (const m of ["world", "yongwon"]) { M.use(m); const s = G.create({ players: [{ kind: "human" }, { kind: "human" }], mode: "STANDARD", map: m }, G.rng(1), 1); A(!s.facts); A(!G.TILES.some((x) => ["scope", "quiz", "meteor", "swing", "voyager"].includes(x.type))); A.equal(P.GROUPS.a1.name, "갈색"); } });
t("목성 가족은 목성 이오 유로파 가니메데, 명왕성 짝은 카론. 값은 기획안 표대로", () => { M.use("space"); const g = (k) => G.TILES.filter((x) => P.buyable(x.id) && P.PLACES[x.id].group === k).map((x) => P.PLACES[x.id].name + G.price(x.i)).join(); A.equal(g("b2"), "목성240,이오260,유로파280,가니메데300"); A.equal(g("b1"), "화성200,세레스220"); A.equal(g("d1"), "명왕성460,카론500"); });
t("돈 글: 우주맵만 비트코인, 숫자는 그대로. 돈이 아닌 「만」은 두기", () => {
  M.use("space"); A.equal(M.cash("최대 1,000만원."), "최대 ₿1,000."); A.equal(M.cash("이자(최대 300만)"), "이자(최대 ₿300)"); A.equal(M.cash("+150만"), "+₿150"); ["1만 500년쯤", "150만km", "콜린스만 빠짐"].forEach((x) => A.equal(M.money(x), x)); Object.values(S.FACTS).flat().forEach((c) => A.equal(M.money(c[0]), c[0]));
  M.use("yongwon"); A.equal(M.cash("1,000만원"), "50,000원"); A.equal(M.sign(), ""); M.use("world"); A.equal(M.cash("1,000만원"), "1,000만원"); A.equal(M.money("500만원"), "500만원"); A.equal(M.sign(), "");
});
t("시험판 맵은 고르는 목록에 없음", () => A(!M.ids.includes("space")));
console.log(`우주맵 시험 ${n}개 통과`);
