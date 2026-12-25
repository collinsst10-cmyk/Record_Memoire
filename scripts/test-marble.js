// CREW MARBLE 배치 · 규칙 시험 — node scripts/test-marble.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), E = require(D + "economy.js"), C = require(D + "chance.js"), G = require(D + "engine.js");
let n = 0; const ok = (name, f) => { f(); n++; };
const dice = (...v) => { const a = v.slice(); return () => (a.length ? (a.shift() - .5) / 6 : .01); }; // 주사위 눈을 정해 둠
const NOW = 1000;
const game = (k = 2, o = {}) => { const s = G.create(Object.assign({ players: Array.from({ length: k }, (_, i) => ({ name: "P" + i })), rounds: 0 }, o), G.rng(7), NOW); s.turn = s.first = 0; s.x2 = {}; return s; };
const go = (s, m, r) => G.apply(s, s.turn, m, { rnd: r || G.rng(1), now: NOW });
const put = (s, seat, id, lv = 0) => { s.own[B.at[id]] = { o: seat, lv }; };
const at = (s, id, d1 = 1, d2 = 2) => { s.players[s.turn].pos = (B.at[id] - d1 - d2 + 40) % 40; return go(s, { k: "roll" }, dice(d1, d2)); }; // 그 칸에 도착

ok("40칸 · 면마다 10칸 · 종류별 수", () => {
  A.equal(B.SIZE, 40); B.SIDES.forEach((s) => A.equal(s.tiles.length, 10));
  const c = {}; B.TILES.forEach((t) => { const k = P.PLACES[t.id].type; c[k] = (c[k] || 0) + 1; });
  A.deepEqual(c, { start: 1, city: 21, chance: 6, premium: 3, casino: 1, nature: 4, resort: 1, olympics: 1, airport: 1, tax: 1 });
  ["berlin", "santorini"].forEach((id) => A.ok(id in B.at));
  const per = B.SIDES.map((s) => s.tiles.filter((id) => P.PLACES[id].type === "city").length); A.deepEqual(per, [5, 5, 6, 5]);
  const g = B.SIDES.map((s) => { const m = {}; s.tiles.forEach((id) => { const p = P.PLACES[id]; if (p.type === "city") m[p.group] = (m[p.group] || 0) + 1; }); return Object.values(m).sort(); });
  A.deepEqual(g, [[2, 3], [2, 3], [3, 3], [2, 3]]);
  const range = [[100, 200], [220, 300], [320, 420], [460, 600]];
  B.TILES.forEach((t) => { if (P.PLACES[t.id].type === "city") A.ok(E.price[t.id] >= range[t.side][0] && E.price[t.id] <= range[t.side][1], t.id); });
});
ok("월급 300만원: 지나가거나 도착할 때 한 번만", () => {
  let s = game(); s.players[0].pos = 38; s = go(s, { k: "roll" }, dice(1, 2)); A.equal(s.players[0].cash, 1800); A.equal(s.log.filter((e) => e.k === "salary").length, 1);
  s = game(); s = at(s, "start"); A.equal(s.players[0].cash, 1800); A.equal(s.turn, 1);
});
ok("바퀴 수로 단계가 풀리고, 건너뛰어 지으며, 차액만 냄 (파리 예시)", () => {
  const i = B.at.paris; A.deepEqual([0, 1, 2, 3, 4].map((l) => G.invested(i, l)), [460, 690, 920, 1380, 1840]);
  const tolls = [92, 230, 460, 920, 1610];
  [[0, [0, 1]], [1, [0, 1, 2]], [2, [0, 1, 2, 3]], [3, [0, 1, 2, 3, 4]], [9, [0, 1, 2, 3, 4]]].forEach(([laps, want]) => { let s = game(); s.players[0].laps = laps; s = at(s, "paris"); A.deepEqual(s.pend.lv.map((x) => x.lv), want); s.pend.lv.forEach((x) => A.equal(x.toll, tolls[x.lv])); });
  let s = game(); s.players[0].laps = 3; put(s, 0, "paris", 3); s = at(s, "paris"); A.deepEqual(s.pend.lv, [{ lv: 4, cost: 460, toll: 1610 }]);
  s = go(s, { k: "build", lv: 4 }); A.equal(s.players[0].cash, 1040); s.turn = 1; s.players[1].cash = 9000; s = at(s, "paris"); A.equal(s.players[1].cash, 9000 - 1610); A.equal(s.pend, null); // 랜드마크는 인수 불가
});
ok("통행료를 낸 뒤 인수(150%) · 돈이 모자라면 단추만 꺼짐", () => {
  let s = game(); put(s, 0, "paris", 1); s = (s.turn = 1, at(s, "paris")); A.equal(s.players[1].cash, 1270); A.equal(s.pend.cost, 1035); A.equal(s.pend.can, true);
  s = go(s, { k: "acquire" }); A.equal(s.own[B.at.paris].o, 1); A.equal(s.own[B.at.paris].lv, 1); A.equal(s.players[1].cash, 235); A.equal(s.players[0].cash, 1500 + 230 + 1035);
  s = game(); put(s, 0, "paris", 2); s.turn = 1; s = at(s, "paris"); A.equal(s.pend.can, false); A.throws(() => go(s, { k: "acquire" })); A.equal(go(s, { k: "pass" }).turn, 0);
});
ok("살 때 보여 주는 통행료는 산 뒤의 값과 같음(독점 완성 포함)", () => {
  let s = game(); put(s, 0, "paris"); s = at(s, "london"); const v = s.pend.lv[0].toll; A.equal(v, 196); s = go(s, { k: "buy", lv: 0 }); A.equal(G.toll(s, B.at.london), v);
});
ok("특수 효과는 합산 · 최대 4배", () => {
  const s = game(); put(s, 0, "shanghai"); const b = G.toll(s, 1); A.equal(b, 20); put(s, 0, "taipei"); A.equal(G.toll(s, 1), b * 2);
  s.x2[1] = 0; A.equal(G.toll(s, 1), b * 3); s.oly = [{ t: 1, until: 9 }]; A.equal(G.toll(s, 1), b * 4);
});
ok("자연 관광지 1 · 1.8 · 3 · 5배, 프리미엄은 낸 방문만큼", () => {
  let s = game(); const u = B.at.uyuni, got = []; ["uyuni", "grand-canyon", "jungfrau", "lofoten"].forEach((id) => { put(s, 0, id); got.push(G.toll(s, u)); }); A.deepEqual(got, [100, 180, 300, 500]);
  const r = B.at.ryokan; put(s, 0, "ryokan"); s = at(s, "ryokan"); A.ok(!s.visits[r]); // 주인 방문은 세지 않음
  s.turn = 1; s.phase = "roll"; s = at(s, "ryokan"); A.equal(s.players[1].cash, 1350); A.equal(s.visits[r], 1); A.equal(G.toll(s, r), 225); A.equal(s.pend, null);
  s.visits[r] = 9; A.equal(G.toll(s, r), 600);
  s.turn = 1; s.phase = "roll"; s.players[1].shield = 1; s = at(s, "ryokan"); s = go(s, { k: "toll", shield: true }); A.equal(s.visits[r], 9); // 면제권을 쓰면 성장하지 않음
});
ok("리조트: 무료 숙박 → 연장 → 자동 퇴실 / 조기 퇴실, 숙박 중 수입", () => {
  let s = at(game(), "resort"); A.equal(s.players[0].rest, 1); A.equal(s.players[0].cash, 1500); A.equal(s.turn, 1);
  put(s, 0, "paris"); s = at(s, "paris"); s = go(s, { k: "pass" }); A.equal(s.players[0].cash, 1592); // 숙박 중 통행료 수입
  A.equal(s.pend.k, "resort"); let x = go(s, { k: "resort", stay: true }); A.equal(x.turn, 1); A.equal(x.players[0].pos, 10);
  x = at(x, "start"); A.equal(x.turn, 0); A.equal(x.phase, "roll"); A.equal(x.players[0].rest, 0); A.equal(x.players[0].cash, 1592);
  x = go(s, { k: "resort", stay: false }); A.equal(x.turn, 0); A.equal(x.phase, "roll"); A.equal(x.players[0].cash, 1562);
  s = game(); s.players[0].pos = 6; s = go(s, { k: "roll" }, dice(2, 2)); A.equal(s.turn, 1); // 더블로 도착해도 추가 턴 없음
});
ok("올림픽 · 공항 · 국세청 · 카지노 · 찬스", () => {
  let s = at(game(), "olympics"); A.equal(s.turn, 1);
  s = game(); put(s, 0, "rome"); s = at(s, "olympics"); s = go(s, { k: "olympics", t: B.at.rome }); A.ok(G.hosting(s, B.at.rome));
  s = at(game(), "airport"); A.equal(s.pend.k, "fly"); s = go(s, { k: "fly", t: B.at.osaka }); A.equal(s.players[0].cash, 1500 - 50 + 300); A.equal(s.pend.k, "buy"); A.equal(s.pend.t, B.at.osaka);
  s = game(); put(s, 0, "rome", 1); s = at(s, "tax"); A.equal(s.players[0].cash, 1500 - Math.round(570 * .05));
  s = at(game(), "casino"); s = go(s, { k: "casino" }, dice(3, 4)); A.equal(s.players[0].cash, 1600);
  C.TEST.forEach((c, i) => { let q = game(); put(q, 0, "rome"); q.deck.draw = [c.id]; q.players[0].pos = 0; q = go(q, { k: "roll" }, dice(1, 2)); A.ok(q.log.some((e) => e.k === "chance" && e.id === c.id)); });
});
ok("더블 추가 턴 · 3연속 더블은 리조트", () => {
  let s = game(); s.players[0].pos = 6; put(s, 0, "singapore", 4); s = go(s, { k: "roll" }, dice(1, 1)); A.equal(s.turn, 0); A.equal(s.phase, "roll");
  s.dbl = 2; s = go(s, { k: "roll" }, dice(5, 5)); A.equal(s.players[0].pos, 10); A.equal(s.turn, 1);
});
ok("부족하면 매각 · 다 팔아도 부족하면 파산 · 승리", () => {
  let s = game(3); s.players[0].cash = 50; put(s, 0, "rome"); put(s, 1, "berlin", 1); s = at(s, "berlin"); A.equal(s.pend.k, "debt"); A.throws(() => go(s, { k: "debt", tiles: [] }));
  s = go(s, { k: "debt", tiles: [B.at.rome] }); A.equal(s.players[0].cash, 50 + 190 - 180); A.ok(!s.own[B.at.rome]);
  s = game(3); s.players[0].cash = 50; put(s, 1, "berlin", 3); s = at(s, "berlin"); A.equal(s.players[0].alive, false); A.equal(s.players[1].cash, 1550); A.equal(s.turn, 1); A.equal(s.phase, "roll");
  s.turn = 2; s = go(s, { k: "quit" }); A.equal(s.phase, "end"); A.deepEqual(s.win.seats, [1]);
});
ok("팀전: 같은 편 통행료 없음 · 독점 승리(켰을 때만) · 라운드 제한", () => {
  let s = game(4, { team: true }); put(s, 2, "paris", 2); s = at(s, "paris"); A.equal(s.players[0].cash, 1500); A.equal(s.turn, 1);
  const own4 = (o) => { let q = game(2, o); ["uyuni", "grand-canyon", "jungfrau", "lofoten"].forEach((id) => put(q, 0, id)); return at(q, "resort"); };
  A.equal(own4({}).phase, "roll"); A.equal(own4({ win: { tour: true } }).win.why, "tour");
  s = game(2, { rounds: 1 }); s.turn = 1; s = at(s, "resort"); A.equal(s.phase, "end"); A.equal(s.win.why, "rounds");
});
ok("차례 아닌 사람 · 시간 전 자동 진행 · 같은 수 두 번은 거절", () => {
  let s = game(2, { timer: true }); A.throws(() => G.apply(s, 1, { k: "roll" }, { rnd: G.rng(1), now: NOW }));
  A.throws(() => G.apply(s, 1, { k: "timeout" }, { rnd: G.rng(1), now: NOW + 100 }));
  const t = G.apply(s, 1, { k: "timeout" }, { rnd: G.rng(1), now: NOW + 61000 }); A.equal(t.players[0].away, 1);
  s = at(s, "paris"); const b = go(s, { k: "buy", lv: 0 }); A.throws(() => G.apply(b, 0, { k: "buy", lv: 0 }, { rnd: G.rng(1), now: NOW }));
});
ok("아무 수나 두어도 멈추지 않고 돈이 음수가 되지 않음", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const r = G.rng(seed); let s = G.create({ players: [{}, {}, {}].slice(0, 2 + (seed % 2)), rounds: 30 }, r, 0), k = 0;
    while (s.phase !== "end") {
      A.ok(++k < 3000); const q = s.pend; let m = G.fallback(s);
      if (q && q.lv && r() < .8) { const a = q.lv.filter((x) => x.cost <= s.players[s.turn].cash); m = { k: q.k, lv: a[Math.floor(r() * a.length)].lv }; }
      else if (q && q.k === "acquire" && q.can && r() < .3) m = { k: "acquire" };
      else if (q && q.k === "fly") m = { k: "fly", t: (s.players[s.turn].pos + 1 + Math.floor(r() * 39)) % 40 };
      s = G.apply(s, s.turn, m, { rnd: r, now: 0 });
      s.players.forEach((p) => A.ok(p.cash >= 0 && Number.isInteger(p.cash))); A.ok(s.phase !== "ask" || s.pend);
    }
  }
});
console.log(`CREW MARBLE 규칙 시험 ${n}개 통과`);
