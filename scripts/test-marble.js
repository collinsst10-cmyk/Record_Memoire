// CREW MARBLE 배치 · 규칙 시험 — node scripts/test-marble.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), E = require(D + "economy.js"), C = require(D + "chance.js"), G = require(D + "engine.js"), DI = require(D + "dice.js"), BOT = require(D + "bot.js"), W = require(D + "com.js"); BOT.strict = true;
const real = require("./marble/fixed-numbers.js")(E); // 규칙 시험은 고정 숫자로 — 게임의 실제 숫자는 아래 real() 뒤에서
let n = 0; const ok = (name, f) => { f(); n++; };
const dice = (...v) => { const a = v.slice(); return () => (a.length ? (a.shift() - .5) / 6 : .01); }; // 주사위 눈을 정해 둠
const NOW = 1000;
const game = (k = 2, o = {}) => { const s = G.create(Object.assign({ players: Array.from({ length: k }, (_, i) => ({ name: "P" + i })), mode: "UNLIMITED" }, o), G.rng(7), NOW); s.turn = s.first = 0; s.x2 = {}; s.hot = { t: [], next: 1e9 }; return s; };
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
ok("컬러 그룹 8개: 색 · 도시 · 토지 가격 합계(2026-12-26 지시서 3절)", () => {
  const m = {}; B.TILES.forEach((t) => { const p = P.PLACES[t.id]; if (p.type === "city") { const g = m[P.GROUPS[p.group].color] = m[P.GROUPS[p.group].color] || [[], 0]; g[0].push(p.name); g[1] += E.price[t.id]; } });
  A.deepEqual(m, { "#7B4526": [["상하이", "타이베이"], 220], "#35BDF2": [["오사카", "교토", "싱가포르"], 500], "#F2559F": [["도쿄", "이스탄불"], 460], "#FF7A12": [["아테네", "두바이", "시드니"], 840], "#D91E2E": [["프라하", "비엔나", "베를린"], 1020], "#FFD91A": [["로마", "바르셀로나", "암스테르담"], 1200], "#12994A": [["파리", "런던"], 950], "#2340D0": [["루체른", "산토리니", "뉴욕"], 1680] });
});
ok("컬러 그룹 이름 · 도시(최종 지시서 22절 표)와 독점 판정이 같은 자료", () => {
  const T = { 갈색: ["shanghai", "taipei"], 하늘색: ["osaka", "kyoto", "singapore"], 분홍색: ["tokyo", "istanbul"], 주황색: ["athens", "dubai", "sydney"], 빨간색: ["prague", "vienna", "berlin"], 노란색: ["rome", "barcelona", "amsterdam"], 초록색: ["paris", "london"], 파란색: ["lucerne", "santorini", "new-york"] };
  A.equal(Object.values(T).flat().length, 21); A.equal(B.TILES.filter((t) => P.PLACES[t.id].type === "city").length, 21);
  Object.entries(T).forEach(([name, ids]) => {
    ids.forEach((id) => A.equal(P.GROUPS[P.PLACES[id].group].name, name, id)); A.deepEqual(G.groupTiles(P.PLACES[ids[0]].group).map((t) => t.id).sort(), ids.slice().sort());
    const s = game(), base = ids.map((id) => { s.own[B.at[id]] = { o: 0, lv: 0 }; return id; }); base.forEach((id) => A.ok(G.monopoly(s, B.at[id]), id)); // 다 가지면 독점
    base.forEach((id) => { s.own[B.at[id]].o = 1; base.forEach((x) => A.ok(!G.monopoly(s, B.at[x]), x)); s.own[B.at[id]].o = 0; }); // 한 곳이라도 남의 것이면 아님
  });
  Object.values(P.PLACES).filter((p) => p.type !== "city" && p.group).forEach((p) => A.ok(!(P.GROUPS[p.group].name in T), p.name)); // 관광지는 따로
});
ok("바퀴별 월급 · 바퀴 수 · 해금이 한 번에, 시작할 때는 없음", () => {
  A.equal(game().players[0].cash, 1500);
  [300, 400, 600, 800, 1000, 1000].forEach((amt, k) => { let s = game(); s.players[0].laps = k; s.players[0].pos = 38; s = go(s, { k: "roll" }, dice(1, 2)); A.equal(s.players[0].cash, 1500 + amt); A.equal(s.log.filter((e) => e.k === "salary").length, 1); A.equal(G.lapOf(s, 0), k + 2); A.equal(s.log.filter((e) => e.k === "unlock").length, k < 3 ? 1 : 0); });
  let s = at(game(), "start"); A.equal(s.players[0].cash, 1800); A.equal(s.turn, 1); s.turn = 0; s = go(s, { k: "roll" }, dice(1, 3)); A.equal(s.players[0].laps, 1); // 출발점에서 떠날 때는 다시 받지 않음
  E.salaryAt = "after"; s = at(game(), "start"); E.salaryAt = "before"; A.equal(s.players[0].cash, 1900);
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
ok("내 랜드마크에 도착하면 통행료 2배: 한 번만 · 랜드마크만 · 합산 최대 4배 · 주인이 바뀌면 끝", () => {
  E.x2 = { rate: 2, home: 4 }; const i = B.at.paris; let s = game(); put(s, 0, "paris", 3); s = at(s, "paris"); A.ok(!(i in s.x2)); // 그랜드 호텔까지는 없음
  s = game(); put(s, 0, "paris", 4); const b = G.toll(s, i); s = at(s, "paris"); A.equal(G.toll(s, i), b * 2); A.equal(s.log.filter((e) => e.k === "home").length, 1);
  s.turn = 0; s.phase = "roll"; s = at(s, "paris"); A.equal(G.toll(s, i), b * 2); A.equal(s.log.filter((e) => e.k === "home").length, 1); s.round += 50; A.equal(G.toll(s, i), b * 2);
  s.oly = [{ t: i, until: 0 }]; A.equal(G.toll(s, i), b * 3); s.hot.t = [i]; A.equal(G.toll(s, i), b * 4); A.ok(i in s.x2); G.transfer(s, i, null); A.ok(!(i in s.x2));
  s = game(); put(s, 0, "paris", 4); s.turn = 1; s.players[1].cash = 1e5; s = at(s, "paris"); A.ok(!(i in s.x2)); E.x2 = { rate: 2 }; // 상대가 도착하면 붙지 않음
  s = game(); put(s, 0, "paris", 4); s = at(s, "paris"); A.ok(!(i in s.x2)); // 예전 규칙 버전의 방
});
ok("자연 관광지 1 · 1.8 · 3배, 프리미엄은 낸 방문만큼", () => {
  let s = game(); const u = B.at.uyuni, got = []; ["uyuni", "grand-canyon", "jungfrau", "lofoten"].forEach((id) => { put(s, 0, id); got.push(G.toll(s, u)); }); A.deepEqual(got, [100, 180, 300, 300]);
  delete s.own[B.at.lofoten]; const r = B.at.ryokan; put(s, 0, "ryokan"); s = at(s, "ryokan"); A.ok(!s.visits[r]); // 주인 방문은 세지 않음
  s.turn = 1; s.phase = "roll"; s = at(s, "ryokan"); A.equal(s.players[1].cash, 1350); A.equal(s.visits[r], 1); A.equal(G.toll(s, r), 225); A.equal(s.pend, null);
  s.visits[r] = 9; A.equal(G.toll(s, r), 600);
  s.turn = 1; s.phase = "roll"; s.players[1].card = "angel"; s = at(s, "ryokan"); s = go(s, { k: "toll", card: true }); A.equal(s.visits[r], 9); // 천사를 쓰면 성장하지 않음
});
ok("리조트: 요금 · 더블 · 탈출권 · 세 번째 차례에 무료, 숙박 중 수입", () => {
  const rest = (laps = 0) => { const s = at(game(), "resort"); s.turn = 0; s.players[0].laps = laps; s.phase = "ask"; s.pend = { k: "resort", fee: G.resortFee(s, 0), nth: 1, ticket: false }; return s; };
  let s = at(game(), "resort"); A.equal(s.players[0].rest, 1); A.equal(s.turn, 1); put(s, 0, "paris"); s = go(at(s, "paris"), { k: "pass" }); A.equal(s.players[0].cash, 1592); A.deepEqual(s.pend, { k: "resort", fee: 100, nth: 1, ticket: false });
  [100, 150, 200, 300, 400].forEach((fee, k) => { const x = go(rest(k), { k: "resort", how: "pay" }); A.equal(x.players[0].cash, 1500 - fee); A.equal(x.phase, "roll"); A.equal(x.turn, 0); A.equal(x.players[0].rest, 0); });
  let x = go(rest(), { k: "resort", how: "roll", aim: 2 }, dice(3, 3)); A.equal(x.players[0].pos, 16); A.equal(x.players[0].rest, 0); A.equal(x.again, false); // 더블이면 그 눈만큼 · 목표 숫자는 무시
  x = rest(); for (let k = 2; k <= 3; k++) { x = go(x, { k: "resort", how: "roll" }, dice(1, 2)); A.equal(x.players[0].rest, k); A.equal(x.players[0].pos, 10); x = at(x, "start"); A.equal(x.turn, 0); }
  A.equal(x.phase, "roll"); A.equal(x.players[0].rest, 0); A.equal(x.players[0].cash, 1500);
  x = rest(); x.players[0].cash = 10; A.throws(() => go(x, { k: "resort", how: "pay" })); A.throws(() => go(x, { k: "resort", how: "ticket" })); A.throws(() => go(x, { k: "resort", stay: true }));
  x = rest(); x.players[0].card = "resort-escape"; x.pend.ticket = true; x = go(x, { k: "resort", how: "ticket" }); A.equal(x.phase, "roll"); A.equal(x.players[0].card, null); A.ok(x.deck.used.includes("resort-escape"));
  s = game(); s.players[0].pos = 6; s = go(s, { k: "roll" }, dice(2, 2)); A.equal(s.turn, 1); // 더블로 도착해도 턴이 끝남
});
ok("올림픽: 안 열어도 됨 — 비용 없이 차례가 넘어가고 열려 있던 올림픽은 그대로, 컴퓨터는 손해면 안 엶", () => {
  let s = game(); put(s, 0, "rome", 4); put(s, 0, "shanghai"); put(s, 1, "berlin"); s.oly = [{ t: B.at.berlin, until: 0 }]; s = at(s, "olympics"); const x = go(s, { k: "pass" });
  A.equal(x.turn, 1); A.equal(x.players[0].cash, s.players[0].cash); A.ok(G.hosting(x, B.at.berlin)); A.equal(x.log[x.log.length - 1].k === "turn" || x.log.some((e) => e.k === "pass" && e.what === "olympics"), true);
  A.equal(G.fallback(s).t, B.at.rome); A.equal(BOT.choose(s, 0, "smart", "balance", G.rng(1)).t, B.at.rome);
  s = game(); put(s, 0, "rome", 4); s.oly = [{ t: B.at.rome, until: 0 }]; s = at(s, "olympics"); ["smart", "normal"].forEach((l) => A.equal(BOT.choose(s, 0, l, "balance", G.rng(1)).k, "pass"));
});
ok("올림픽: 전체에서 한 곳, 새로 열 때까지, 도시만", () => {
  let s = at(game(), "olympics"); A.equal(s.turn, 1);
  s = game(); put(s, 0, "rome", 4); put(s, 0, "uyuni"); s = at(s, "olympics"); A.deepEqual(s.pend.tiles, [B.at.rome]); A.throws(() => go(s, { k: "olympics", t: B.at.uyuni }));
  s = go(s, { k: "olympics", t: B.at.rome }); A.ok(G.hosting(s, B.at.rome)); A.equal(G.toll(s, B.at.rome), 380 * 3.5 * 2); s.round = 99; put(s, 1, "berlin"); s = at(s, "olympics"); s = go(s, { k: "olympics", t: B.at.berlin }); A.ok(!G.hosting(s, B.at.rome)); A.equal(s.oly.length, 1);
  s = game(); put(s, 0, "berlin"); s.oly = [{ t: B.at.berlin, until: 0 }]; s.turn = 1; s = go(at(s, "berlin"), { k: "acquire" }); A.ok(G.hosting(s, B.at.berlin)); // 임시: 주인이 바뀌어도 도시에 남음
});
ok("공항: 도착하면 끝, 다음 차례에 출국 · 바퀴별 항공권 · START 를 지나면 월급과 해금", () => {
  [20, 30, 40, 50, 50].forEach((fee, k) => {
    let s = game(); s.players[0].laps = k; s = at(s, "airport"); A.equal(s.turn, 1); A.ok(s.players[0].fly); s = at(s, "resort"); A.equal(s.turn, 0); A.equal(s.pend.k, "fly"); A.equal(s.pend.fee, fee);
    A.throws(() => go(s, { k: "fly", t: B.at.airport })); const x = go(s, { k: "fly", t: B.at.osaka }); A.equal(x.players[0].cash, 1500 - fee + E.salary[k]); A.equal(x.players[0].laps, k + 1); A.equal(x.pend.k, "buy"); A.equal(x.log.filter((e) => e.k === "land").length, 3);
    const y = go(s, { k: "fly", t: B.at.paris }); A.equal(y.players[0].laps, k); A.equal(y.players[0].cash, 1500 - fee); A.ok(!y.players[0].fly);
  });
  let s = game(); s.players[0].pos = 26; s = go(s, { k: "roll" }, dice(2, 2)); A.equal(s.turn, 1); s = at(s, "resort"); s = go(s, { k: "fly", t: B.at.start }); A.equal(s.players[0].cash, 1500 - 20 + 300); // START 에 내려도 월급은 한 번
  s = at(game(), "airport"); s.players[0].cash = 10; s = at(s, "resort"); A.equal(s.phase, "roll");
});
ok("국세청: 현금 10% 납부와 전액 환급이 번갈아", () => {
  let s = game(3); s.players[0].cash = 2000; put(s, 0, "rome", 4); s = at(s, "tax"); A.equal(s.players[0].cash, 1800); A.equal(s.pot, 200); s = at(s, "tax"); A.equal(s.players[1].cash, 1700); A.equal(s.pot, 0); s = at(s, "tax"); A.equal(s.pot, 150);
  s = at(s, "tax"); A.equal(s.players[0].cash, 1950); s = game(); s.players[0].cash = 0; s = at(s, "tax"); A.equal(s.pot, 0); A.equal(s.players[0].alive, true); // 자기가 낸 세금도 돌려받음 · 0이면 0
});
ok("주사위 컨트롤: 30% 보정 확률 · 더블 확률 · 잘못된 목표", () => {
  const want = { 2: 12.5, 3: 33.89, 4: 35.83, 5: 37.78, 6: 39.72, 7: 41.67, 8: 39.72, 9: 37.78, 10: 35.83, 11: 33.89, 12: 12.5 }, r = G.rng(5), N = 60000;
  for (let aim = 2; aim <= 12; aim++) { const o = DI.odds(aim); A.equal((o.sum[aim] * 100).toFixed(2), want[aim].toFixed(2)); A.ok(Math.abs(Object.values(o.sum).reduce((a, b) => a + b, 0) - 1) < 1e-9); let hit = 0, dbl = 0; for (let k = 0; k < N; k++) { const d = DI.roll(r, aim); A.ok(d.every((x) => x >= 1 && x <= 6)); if (d[0] + d[1] === aim) hit++; if (d[0] === d[1]) dbl++; } A.ok(Math.abs(hit / N - o.sum[aim]) < .01); A.ok(Math.abs(dbl / N - o.double) < .01); }
  A.equal((DI.odds(2).double * 100).toFixed(1), "25.0"); A.equal((DI.odds(12).double * 100).toFixed(1), "25.0"); A.equal((DI.odds(7).double * 100).toFixed(1), "15.2"); A.equal((DI.odds(null).double * 100).toFixed(1), "21.7");
  [1, 13, 2.5, "7", NaN].forEach((aim) => A.throws(() => go(game(), { k: "roll", aim }))); const s = go(game(), { k: "roll", aim: 9 }, (() => { const v = [.1, .5]; return () => (v.length ? v.shift() : .5); })()); const e = s.log.find((x) => x.k === "dice"); A.equal(e.hit, true); A.equal(e.d[0] + e.d[1], 9);
});
ok("더블 추가 턴 · 3연속 더블은 리조트", () => {
  let s = game(); s.players[0].pos = B.at.singapore - 2; put(s, 0, "singapore", 4); s = go(s, { k: "roll" }, dice(1, 1)); A.equal(s.turn, 0); A.equal(s.phase, "roll");
  s.dbl = 2; s = go(s, { k: "roll" }, dice(5, 5)); A.equal(s.players[0].pos, B.at.resort); A.equal(s.turn, 1);
});
ok("부족하면 매각 · 다 팔아도 부족하면 파산 · 승리", () => {
  let s = game(3); s.players[0].cash = 50; put(s, 0, "rome"); put(s, 1, "berlin", 1); s = at(s, "berlin"); A.equal(s.pend.k, "debt"); A.throws(() => go(s, { k: "debt", tiles: [] }));
  s = go(s, { k: "debt", tiles: [B.at.rome] }); A.equal(s.players[0].cash, 50 + 190 - 180); A.ok(!s.own[B.at.rome]);
  s = game(3); s.players[0].cash = 50; put(s, 1, "berlin", 3); s = at(s, "berlin"); A.equal(s.players[0].alive, false); A.equal(s.players[1].cash, 1550); A.equal(s.turn, 1); A.equal(s.phase, "roll");
  s.turn = 2; s = go(s, { k: "quit" }); A.equal(s.phase, "end"); A.deepEqual(s.win.seats, [1]);
});
ok("즉시 승리: 컬러 3그룹 · 자연 4곳 · 한 라인 (건물 단계 없이, 모든 모드에서)", () => {
  const end = (ids, mode, skip) => { let q = game(2, { mode }); ids.forEach((id) => id !== skip && put(q, 0, id)); return at(q, "resort"); };
  const nat = ["uyuni", "grand-canyon", "jungfrau", "lofoten"], line = B.SIDES[0].tiles.filter(P.buyable), col = ["a1", "b1", "d1"].flatMap((g) => G.groupTiles(g).map((t) => t.id));
  ["QUICK", "UNLIMITED"].forEach((m) => { [["tour", nat], ["line", line], ["color", col]].forEach(([why, ids]) => { const w = end(ids, m); A.equal(w.phase, "end"); A.equal(w.win.why, why); A.deepEqual(w.win.seats, [0]); ids.forEach((x) => A.notEqual(end(ids, m, x).phase, "end")); }); });
  let s = game(); s.players[0].cash = 9000; nat.slice(0, 3).forEach((id) => put(s, 0, id)); s = at(s, "lofoten"); s = go(s, { k: "buy", lv: 0 }); A.equal(s.win.why, "tour"); // 사는 순간
  s = game(4, { team: true }); put(s, 2, "paris", 2); s = at(s, "paris"); A.equal(s.players[0].cash, 1500); A.equal(s.turn, 1); // 같은 편 통행료 없음
});
ok("자산 승리: 시간이 끝나면 진행 중인 라운드까지 · 동점 순서 · 공동 승리", () => {
  const late = NOW + 20 * 60000, step = (s, id, now) => { s.players[s.turn].pos = (B.at[id] - 3 + 40) % 40; return G.apply(s, s.turn, { k: "roll" }, { rnd: dice(1, 2), now }); };
  const q = (f) => { let s = game(3, { mode: "QUICK" }); f && f(s); s = step(s, "resort", late - 1); A.equal(s.last, false); s = step(s, "resort", late); A.equal(s.last, true); A.equal(s.phase, "roll"); return step(s, "resort", late + 1); };
  let s = q((x) => put(x, 1, "rome", 1)); A.equal(s.win.why, "asset"); A.deepEqual(s.win.seats, [1]);
  s = q((x) => { put(x, 0, "rome"); x.players[0].cash -= 380; }); A.deepEqual(s.win.seats, [1, 2]); // 총자산이 같으면 현금 → 그다음도 같으면 공동 승리
  s = q((x) => { x.players[2].cash = 0; put(x, 0, "shanghai", 4); x.players[1].cash = 1500; put(x, 1, "ryokan"); put(x, 1, "shanghai"); x.own = { [B.at.shanghai]: { o: 0, lv: 4 }, [B.at["universal-studios"]]: { o: 1, lv: 0 } }; }); A.deepEqual(s.win.seats, [0]); // 랜드마크 수
  s = q((x) => { x.players[2].cash = 0; x.own = { [B.at["universal-studios"]]: { o: 0, lv: 0 }, [B.at.shanghai]: { o: 1, lv: 0 }, [B.at.ryokan]: { o: 1, lv: 0 } }; }); A.deepEqual(s.win.seats, [1]); // 소유 지역 수
  A.equal(game(2, { mode: "UNLIMITED" }).limit, 0); A.equal(game(2, { mode: "LONG" }).limit, NOW + 60 * 60000);
});
ok("카드로 줄어든 통행료 · 쿠폰 · 소유권 바꾸기", () => {
  let s = game(); put(s, 1, "paris", 4); s.cuts = [{ id: "yellow-dust", tiles: [B.at.paris], off: .5, once: true, until: 0 }]; s.players[0].cash = 3000; A.equal(G.due(s, B.at.paris), 805); s = at(s, "paris"); A.equal(s.players[0].cash, 3000 - 805); A.equal(s.cuts.length, 0);
  s = game(); put(s, 1, "paris", 2); s.players[0].card = "discount-coupon"; s = at(s, "paris"); A.equal(s.pend.less, 230); s = go(s, { k: "toll", card: true }); A.equal(s.players[0].cash, 1270); A.equal(s.players[0].card, null); A.equal(s.pend.k, "acquire");
  s = game(); put(s, 1, "ryokan"); s.players[0].card = "angel"; s = go(at(s, "ryokan"), { k: "toll", card: true }); A.equal(s.players[0].cash, 1500); A.ok(!s.visits[B.at.ryokan]);
  s = game(); put(s, 1, "berlin", 1); s.players[0].card = "takeover-coupon"; s = at(s, "berlin"); A.equal(s.pend.less, 405); s = go(s, { k: "acquire", card: true }); A.equal(s.players[0].cash, 1500 - 180 - 405); A.equal(s.own[B.at.berlin].o, 0);
});
ok("컴퓨터: 고른 수가 늘 규칙에 맞음 · 덱을 보지 않음 · 사람과 같은 돈 · 성향이 상태에 없음", () => {
  A.deepEqual(Object.keys(W.LEVELS), ["normal", "smart", "master"]); A.equal(Object.keys(W.STYLES).length, 4);
  for (let seed = 1; seed <= 6; seed++) {
    const r = G.rng(seed), st = BOT.styles(4, G.rng(seed + 50)); let s = G.create({ players: ["smart", "normal", "smart", "normal"].map((level) => ({ kind: "com", level })), mode: "QUICK" }, r, 0), k = 0; s.players.forEach((p) => A.equal(p.cash, 1500)); st.forEach((v) => A.ok(!JSON.stringify(s).includes(v)));
    while (s.phase !== "end") { A.ok(++k < 3000); const seat = G.actor(s), x = BOT.choose(s, seat, s.players[seat].level, st[seat], G.rng(k)), blind = Object.assign({}, s, { deck: null, log: null }); A.deepEqual(BOT.choose(blind, seat, s.players[seat].level, st[seat], G.rng(k)), x); s = G.apply(s, seat, x, { rnd: r, now: k * 6000 }); s.players.forEach((p) => A.ok(p.cash >= 0 && Number.isInteger(p.cash))); A.ok(s.oly.length <= 1); }
  }
});
ok("차례 아닌 사람 · 시간 전 자동 진행 · 같은 수 두 번은 거절", () => {
  let s = game(2, { timer: true }); A.throws(() => G.apply(s, 1, { k: "roll" }, { rnd: G.rng(1), now: NOW }));
  A.throws(() => G.apply(s, 1, { k: "timeout" }, { rnd: G.rng(1), now: NOW + 100 }));
  const t = G.apply(s, 1, { k: "timeout" }, { rnd: G.rng(1), now: NOW + 61000 }); A.equal(t.players[0].away, 1);
  s = at(s, "paris"); const b = go(s, { k: "buy", lv: 0 }); A.throws(() => G.apply(b, 0, { k: "buy", lv: 0 }, { rnd: G.rng(1), now: NOW }));
});
real();
ok("실제 숫자: 시작 돈 · 월급 · 통행료가 뒤로 갈수록 커짐", () => {
  const up = (a) => a.every((v, k) => !k || v >= a[k - 1]); [E.salary, E.pair.salary, E.toll, E.pair.toll, E.build].forEach((a) => A.ok(up(a)));
  A.ok(E.acquire.rate > 1); A.ok(E.pair.startCash >= E.startCash);
});
ok("아무 수나 두어도 멈추지 않고 돈이 음수가 되지 않음", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const r = G.rng(seed); let s = G.create({ players: [{}, {}, {}].slice(0, 2 + (seed % 2)), mode: "STANDARD" }, r, 0), k = 0;
    while (s.phase !== "end") {
      A.ok(++k < 3000); const q = s.pend; let m = G.fallback(s);
      if (q && q.lv && r() < .8) { const a = q.lv.filter((x) => x.cost <= s.players[s.turn].cash); m = { k: q.k, lv: a[Math.floor(r() * a.length)].lv }; }
      else if (q && q.k === "acquire" && q.can && r() < .3) m = { k: "acquire" };
      else if (q && q.k === "fly") m = { k: "fly", t: (s.players[s.turn].pos + 1 + Math.floor(r() * 39)) % 40 };
      s = G.apply(s, G.actor(s), m, { rnd: r, now: k * 9000 });
      s.players.forEach((p) => A.ok(p.cash >= 0 && Number.isInteger(p.cash))); A.ok(s.phase !== "ask" || s.pend);
    }
  }
});
ok("1:1 은 pair 의 시작 돈 · 월급, 세 명부터와 두 명만 남은 경기는 공통 숫자", () => {
  const pr = E.pair;
  let s = game(); A.deepEqual(s.players.map((p) => p.cash), [pr.startCash, pr.startCash]); A.deepEqual([0, 1, 2, 3, 4, 7].map((l) => G.salaryOf(s, 0, l + 2).base), pr.salary.concat(pr.salary[4]));
  s = at(s, "start"); A.equal(s.players[0].cash, pr.startCash + pr.salary[0]);
  s = game(3); A.equal(s.players[0].cash, E.startCash); s.players[2].alive = false; A.equal(G.salaryOf(s, 0, 2).base, E.salary[0]);
  A.equal(game(4, { team: true }).players[0].cash, E.startCash);
});
ok("네 명(개인전 · 팀전)은 quad 의 월급, 나머지는 공통 숫자 · 한 명이 파산해도 그대로 · quad 가 없는 예전 규칙도 됨", () => {
  const q = E.quad; [{}, { team: true }].forEach((o) => { let s = game(4, o); A.equal(s.players[0].cash, E.startCash); A.deepEqual([0, 1, 2, 3, 4, 7].map((l) => G.salaryOf(s, 0, l + 2).base), q.salary.concat(q.salary[4])); s = at(s, "start"); A.equal(s.players[0].cash, E.startCash + q.salary[0]); s.players[3].alive = false; A.equal(G.salaryOf(s, 0, 2).base, q.salary[0]); });
  q.salary.forEach((v, k) => A.ok(v > E.salary[k] && (!k || v > q.salary[k - 1])));
  E.quad = undefined; A.equal(G.salaryOf(game(4), 0, 2).base, E.salary[0]); E.quad = q;
});
ok("앞쪽 두 면 도시도 매섭게: 첫 도시와 마지막 도시의 통행료 차이가 땅값 차이보다 작고, 관광지는 땅값의 60% 이상", () => {
  [2, 3].forEach((n) => { const s = game(n); s.hot.t = []; [0, 1, 2, 3, 4].forEach((l) => { const T = (id) => G.toll(s, B.at[id], l, 0); A.ok(T("shanghai") > 0 && T("shanghai") < T("new-york")); A.ok(T("new-york") / T("shanghai") < E.price["new-york"] / E.price.shanghai / 2); A.equal(T("shanghai") % 10, 0); }); });
  [E.nature.toll, E.premium.toll].forEach((o) => Object.keys(o).forEach((id) => A.ok(o[id] >= E.price[id] * .6 && o[id] < E.price[id], id)));
});
ok("초반(누군가 두 바퀴를 마치기 전)에는 JACKPOT 카드가 안 뽑히고 더미에 남으며, 마카오는 4배 · 500만까지", () => {
  const s = game(), sorted = (d) => d.draw.concat(d.used).sort().join(); A.equal(E.early.laps, 2); s.deck = { draw: ["jackpot"], used: ["travel-grant"] }; const a = at(s, "chance");
  A.equal(a.log.filter((e) => e.k === "chance").pop().id, "travel-grant"); A.ok(a.deck.draw.includes("jackpot")); A.equal(sorted(a.deck), "jackpot,travel-grant");
  const only = game(); only.deck = { draw: ["jackpot"], used: [] }; A.equal(at(only, "chance").log.filter((e) => e.k === "nocard").length, 1);
  const late = game(); late.players[1].laps = 2; late.deck = { draw: ["jackpot"], used: [] }; A.equal(at(late, "chance").log.filter((e) => e.k === "chance").pop().id, "jackpot");
  const hit = { rnd: () => .1, now: NOW }, c = at(game(), "casino"); A.deepEqual(c.pend.bets, [200, 500]); A.equal(c.pend.max, 2); const one = G.apply(c, 0, { k: "casino", pick: 0, bet: 500 }, hit); A.equal(one.pend.max, 2);
  const two = G.apply(one, 0, { k: "casino", pick: 0 }, hit); A.equal(two.pend, null); A.equal(two.players[0].cash, E.pair.startCash - 500 + 2000); A.equal(two.turn, 1);
});
ok("마카오: 몇 번째 도전에서 틀려도 빠져나가는 돈은 처음 건 돈뿐", () => {
  for (let lose = 0; lose < 3; lose++) { let s = game(); s.players[0].cash = 5000; s.players[0].laps = 3; s = at(s, "casino"); const go1 = (r, bet) => { s = G.apply(s, 0, { k: "casino", pick: 0, bet }, { rnd: () => r, now: NOW }); }; for (let k = 0; k <= lose; k++) go1(k < lose ? .01 : .99, k ? undefined : 1000); A.equal(s.pend, null); A.equal(s.players[0].cash, 4000); A.equal(s.players[1].cash, E.pair.startCash); }
});
ok("따라잡기: 주사위로 상대 말이 있는 칸에 딱 도착하면 40% 의 확률로 현금 10 · 15 · 20% 가운데 하나(1,000 까지), 여럿이면 현금이 많은 쪽만 · START · 지나치기 · 같은 편 · 빈손은 없음", () => {
  const roll = (s, r, cut = .5) => { let k = 0; const q = [.9, .2, .99, r, cut]; return G.apply(s, 0, { k: "roll" }, { rnd: () => (k < q.length ? q[k++] : .99), now: NOW }); };
  { const s = game(), to = roll(JSON.parse(JSON.stringify(s)), .99).players[0].pos; s.players[0].cash = 1000; s.players[1].pos = to; s.players[1].cash = 2000; const cut = (c) => { const g = roll(JSON.parse(JSON.stringify(s)), .1, c), e = g.log.find((x) => x.k === "catch"); A.equal(g.players[0].cash, 1000 + e.amt); A.equal(g.players[1].cash, 2000 - e.amt); return [e.rate, e.amt]; };
    A.deepEqual([0, .33, .34, .66, .67, .999].map(cut), [[.1, 200], [.1, 200], [.15, 300], [.15, 300], [.2, 400], [.2, 400]]); // 셋이 같은 확률, 나온 비율은 기록에 남아 두 화면이 같은 값을 봄
    const keep = E.catch; E.catch = Object.assign({}, keep, { rate: .15 }); try { A.deepEqual(cut(.99), [.15, 300]); } finally { E.catch = keep; } } // 진행 중이던 경기의 예전 묶음
  const set = (cash, n, opt) => { const s = game(n || 2, opt); const to = roll(JSON.parse(JSON.stringify(s)), .99).players[0].pos; s.players.forEach((p, k) => { if (k) { p.pos = to; p.cash = cash[k - 1]; } }); s.players[0].cash = 1000; return s; };
  const got = (s) => s.log.filter((e) => e.k === "catch"), hit = (s, r) => got(roll(s, r))[0], sum = (s) => s.players.reduce((a, p) => a + p.cash, 0) + s.pot;
  let s = set([2000]), z = roll(s, .1), e = got(z)[0]; if (!e) throw Error("주사위 순서"); A.deepEqual([e.p, e.to, e.ok, e.amt], [0, 1, true, 300]); A.equal(z.players[1].cash, 1700); A.equal(z.players[0].cash, 1300);
  A.equal(hit(set([2000]), .39).ok, true); e = hit(set([2000]), .41); A.deepEqual([e.ok, e.amt], [false, 0]); A.equal(hit(set([9000]), .1).amt, 1000); A.equal(hit(set([0]), .1), undefined); A.equal(hit(set([2000]), .41).rate, undefined); A.equal(hit(set([700, 3000], 3), .1).to, 2);
  s = set([2000]); s.players[1].pos -= 1; A.equal(hit(s, .1), undefined); s = set([2000]); s.players[1].alive = false; A.equal(hit(s, .1), undefined);
  s = set([2000]); const d = s.players[1].pos; s.players[0].pos = (40 - d) % 40; s.players[1].pos = 0; A.equal(hit(s, .1), undefined);
  s = set([5000, 4000, 3000], 4); s.players.forEach((p, k) => { p.team = k % 2; }); A.equal(hit(s, .1).to, 1); const keep = E.catch; delete E.catch; A.equal(hit(set([2000]), .1), undefined); E.catch = keep;
});
ok("마카오: 배수가 클수록 맞힐 확률이 낮아짐(50 · 40 · 30%), 예전 규칙 버전은 숫자 하나", () => {
  A.deepEqual([0, 1, 2].map((k) => G.odds(k)), [.5, .4, .3]); const s = game(); s.players[0].cash = 9000; s.players[0].laps = 2; const p = at(s, "casino"), hit = (q, r) => G.apply(q, 0, { k: "casino", pick: 0 }, { rnd: () => r, now: NOW });
  const a = hit(p, .45); A.equal(a.pend.step, 1); A.equal(hit(a, .45).pend, null); const b = hit(a, .35); A.equal(b.pend.step, 2); A.equal(hit(b, .35).log.pop().k !== "prize", true); A.ok(hit(b, .25).log.some((e) => e.k === "prize"));
  const keep = E.macau.chance; E.macau.chance = .5; A.deepEqual([0, 1, 2].map((k) => G.odds(k)), [.5, .5, .5]); E.macau.chance = keep;
});
ok("후반(누군가 세 바퀴를 마친 뒤): 황금카드가 더 나오지 않음, 뒤진 사람만 받는 것은 없음", () => {
  const go2 = (cash, laps, draw) => { const s = game(); s.players[0].cash = cash; s.players[1].cash = 1000; s.players[0].laps = laps; s.deck = { draw, used: ["jackpot"] }; return at(s, "chance").log.filter((e) => e.k === "chance").pop().id; }, D = () => ["travel-grant", "travel-grant", "global-investment"];
  [200, 9000].forEach((c) => { A.equal(go2(c, 3, D()), go2(c, 2, D())); A.equal(go2(c, 3, D()), "travel-grant"); A.equal(go2(c, 3, ["travel-grant"]), "travel-grant"); });
  const bets = (cash, laps) => { const s = game(); s.players[0].cash = cash; s.players[1].laps = laps; return at(s, "casino").pend; }; A.deepEqual(bets(9000, 2).bets, [200, 500, 1000]); A.ok(!bets(9000, 2).all); A.deepEqual(bets(9000, 3).bets, [200, 500, 1000, 9000]); A.ok(bets(9000, 3).all); A.deepEqual(bets(700, 3).bets, [200, 500, 700]); A.deepEqual(bets(700, 2).bets, [200, 500]); A.deepEqual(bets(200, 3).bets, [200]); A.equal(bets(199, 3), null); // 맨 끝 = 올인(후반전부터)
  const s = game(), i = B.at.paris; s.players[0].cash = 0; s.players[1].cash = 9000; put(s, 0, "paris", 1); const v = G.toll(s, i); s.players[1].laps = 5; A.equal(G.toll(s, i), v);
});
ok("마카오 올인: 가진 돈을 모두 걸고, 틀리면 0원 · 맞히면 그 두 배 · 기록에 all", () => {
  const p = () => { const s = game(); s.players[0].cash = 3330; s.players[0].laps = 3; return at(s, "casino"); }, all = (r) => G.apply(p(), 0, { k: "casino", pick: 0, bet: 3330 }, { rnd: () => r, now: NOW });
  const lose = all(.99), e = lose.log.find((x) => x.k === "casino"); A.equal(lose.players[0].cash, 0); A.ok(lose.players[0].alive); A.deepEqual([e.all, e.lost], [1, 3330]);
  A.deepEqual([0, 1, 2].map((k) => G.odds(k, 0, true)), [.4, .3, .2]); A.equal(all(.45).pend, null); A.equal(all(.35).pend.step, 1); { const r = G.apply(all(.35), 0, { k: "casino", pick: 0 }, { rnd: () => .35, now: NOW }); A.equal(r.players[0].cash, 0); } A.equal(G.apply(p(), 0, { k: "casino", pick: 0, bet: 1000 }, { rnd: () => .45, now: NOW }).pend.step, 1);
  const win = all(.01); A.equal(win.pend.step, 1); A.equal(G.apply(win, 0, { k: "pass" }, { rnd: () => .5, now: NOW }).players[0].cash, 6660);
  const s = G.apply(p(), 0, { k: "casino", pick: 0, bet: 1000 }, { rnd: () => .99, now: NOW }); A.ok(!s.log.find((x) => x.k === "casino").all); A.throws(() => G.apply(p(), 0, { k: "casino", pick: 0, bet: 3000 }, { rnd: () => .1, now: NOW }));
});
ok("추격전: 후반전에 1등이 2등의 2배 이상이면 켜지고 1.7배 아래면 꺼짐 · 1등이 바뀌면 꺼짐", () => {
  const K = E.chase; A.deepEqual([K.on, K.off, K.toll, K.catch], [2, 1.7, 1.5, .7]);
  const turn = (a, b, laps = 3, was) => { const s = game(); s.players[0].cash = a; s.players[1].cash = b; s.players[0].laps = laps; if (was != null) s.chase = was; s.players[0].fly = false; const i = B.at.resort; s.players[0].pos = (i - 3 + 40) % 40; return go(s, { k: "roll" }, dice(1, 2)); };
  const last = (s) => s.log.filter((e) => e.k === "chase").pop();
  let s = turn(4000, 2000); A.equal(s.turn, 1); A.equal(s.chase, s.players[0].team); A.ok(last(s).on); A.ok(G.hunted(s, 0) && !G.hunted(s, 1));
  A.equal(turn(3990, 2000).chase, undefined); A.equal(turn(9000, 2000, 2).chase, undefined); // 2배 못 미침 · 후반전 전
  s = turn(3400, 2000, 3, 0); A.equal(s.chase, 0); A.equal(last(s), undefined); s = turn(3390, 2000, 3, 0); A.equal(s.chase, undefined); A.deepEqual([last(s).on, last(s).flip], [false, false]);
  s = turn(2000, 9000, 3, 0); A.equal(s.chase, undefined); A.equal(last(s).flip, true); s = turn(3000, 0); A.equal(s.chase, 0);
  const four = game(4); four.players.forEach((p, k) => { p.team = k % 2; p.cash = [3000, 1000, 3000, 1000][k]; }); four.players[0].laps = 3; four.players[0].pos = (B.at.resort - 3 + 40) % 40; s = go(four, { k: "roll" }, dice(1, 2)); A.equal(s.chase, 0); A.ok(G.hunted(s, 2) && !G.hunted(s, 1)); // 팀전은 편끼리 합쳐서
  delete E.chase; try { A.equal(turn(9000, 1000).chase, undefined); } finally { E.chase = K; }
});
ok("1등 현상금 · 1등 따라잡기: 쫓기는 1등만 남의 땅에서 1.5배, 따라잡힐 확률 70%", () => {
  const i = B.at.paris, land = (on) => { const s = game(); s.players[0].cash = 9000; s.players[0].laps = 3; put(s, 1, "paris", 1); if (on != null) s.chase = on; return at(s, "paris"); }, pay = (s) => s.log.find((e) => e.k === "pay");
  const base = pay(land()), top = pay(land(0)), foe = pay(land(1)); A.equal(top.amt, Math.round(base.amt * 1.5 / 10) * 10); A.equal(top.top, 1); A.equal(foe.amt, base.amt); A.ok(!base.top && !foe.top);
  const s = game(); put(s, 1, "paris", 1); A.equal(G.fare(s, i, 0), G.due(s, i)); s.chase = 0; A.equal(G.fare(s, i, 0), top.amt);
  const roll = (g, r) => { let k = 0; const q = [.9, .2, .99, r, .5]; return G.apply(g, 0, { k: "roll" }, { rnd: () => (k < q.length ? q[k++] : .99), now: NOW }); }, set = (chase) => { const g = game(3), to = roll(JSON.parse(JSON.stringify(g)), .99).players[0].pos; g.players.forEach((p, k) => { p.cash = [1000, 2000, 3000][k]; if (k) p.pos = to; }); if (chase != null) g.chase = chase; return g; }, got = (g) => g.log.find((e) => e.k === "catch");
  const usual = E.catch; E.catch = Object.assign({}, usual, { chance: .25 }); try { // 평소 확률이 더 낮을 때도 1등만 chase.catch 로
  A.equal(got(roll(set(), .4)).ok, false); let e = got(roll(set(1), .4)); A.deepEqual([e.to, e.ok, e.top, e.amt], [1, true, 1, 300]); A.equal(got(roll(set(1), .69)).ok, true); A.equal(got(roll(set(1), .71)).ok, false); // 여럿이 겹쳐 서 있으면 쫓기는 1등을 먼저
  e = got(roll(set(0), .4)); A.deepEqual([e.to, e.ok, e.top], [2, false, undefined]); // 1등이 남을 잡을 때는 평소 확률
  } finally { E.catch = usual; }
  { const T = require("../assets/marble/js/guide.js").text, last = () => T(E, String).pop()[1].join(" "), keep = E.chase; A.ok(last().includes("따라잡힐 확률이 70%")); E.chase = Object.assign({}, keep, { catch: E.catch.chance }); try { A.ok(!last().includes("따라잡힐 확률")); } finally { E.chase = keep; } } // 평소와 같으면 특별한 것처럼 적지 않음
});
ok("돈이 모자라 팔 때 땅값은 제값 · 건물은 반값, sell 이 없는 예전 경기는 모두 반값 · 비싼 도시 통행료", () => {
  const i = B.at["new-york"], u = B.at.uyuni, s = game(3); s.hot.t = []; put(s, 0, "new-york", 4); put(s, 0, "uyuni", 0); const p = E.price["new-york"];
  A.equal(G.sellValue(s, i), p + p * E.build[4] / 2); A.equal(G.sellValue(s, u), E.price.uyuni); A.ok(G.sellValue(s, i) < G.invested(i, 4)); s.own[i].paid = 300; A.equal(G.sellValue(s, i), 300); // 싸게 얻은 땅은 낸 돈까지만
  delete s.own[i].paid; const keep = E.sell; E.sell = undefined; try { A.equal(G.sellValue(s, i), G.invested(i, 4) / 2); } finally { E.sell = keep; }
  const T = (id) => G.toll(s, B.at[id], 4, 0); A.deepEqual([T("shanghai"), T("tokyo"), T("rome"), T("new-york")], [1050, 1460, 1940, 2670]);
});
ok("1:1 의 통행료 · 인수 배율은 pair 에 있으면 그것, 없으면 공통 숫자", () => {
  const i = B.at.paris, base = E.tollBase.flat + E.price.paris * E.tollBase.slope, ten = (n) => Math.round(n / E.tollBase.unit) * E.tollBase.unit, put4 = (s) => { put(s, 1, "paris", 4); return G.toll(s, i); };
  A.equal(put4(game()), ten(base * E.pair.toll[4])); A.equal(put4(game(3)), ten(base * E.toll[4]));
  const two = game(), three = game(3); [two, three].forEach((s) => put(s, 1, "paris", 1)); const same = G.acquireCost(three, i); A.equal(G.acquireCost(two, i), same);
  E.pair.acquireRate = 2; try { A.equal(G.acquireCost(two, i), G.invested(i, 1) * 2); A.equal(G.acquireCost(three, i), same); } finally { delete E.pair.acquireRate; }
});
ok("건물 해금: 시작부터 부티크 호텔, 한 바퀴 뒤 그랜드 호텔 · 랜드마크는 그랜드 호텔이 선 도시에 다음 기회에", () => {
  const i = B.at.paris, make = (laps, own) => { const s = game(); s.players[0].cash = 1e5; s.players[0].laps = laps; if (own) put(s, ...own); return at(s, "paris"); }, top = (s) => (s.pend ? Math.max(...s.pend.lv.map((x) => x.lv)) : null);
  A.deepEqual([0, 1, 2, 3].map((l) => top(make(l))), [2, 3, 3, 3]); A.equal(top(make(5, [0, "paris", 2])), 3); A.equal(top(make(1, [0, "paris", 3])), null); A.deepEqual(make(2, [0, "paris", 3]).pend.lv.map((x) => x.lv), [4]);
  const g = go(make(5, [0, "paris", 0]), { k: "build", lv: 3 }); A.equal(g.own[i].lv, 3); A.ok(!g.pend || g.pend.k !== "build"); // 같은 차례에 이어서 짓지 못함
  const q = go(make(5, [1, "paris", 2]), { k: "acquire" }); A.deepEqual(q.pend.lv.map((x) => x.lv), [3]); // 인수 뒤에도 같음
});
ok("START 에 딱 도착하면 내 도시 하나를 한 단계 · 지나가기만 하면 묻지 않음 · 안 해도 됨", () => {
  const set = (f) => { const s = game(); s.players[0].laps = 3; put(s, 0, "paris", 3); put(s, 0, "osaka", 0); put(s, 0, "rome", 4); put(s, 0, "ryokan"); put(s, 1, "london", 1); if (f) f(s); return s; };
  let s = at(set(), "start"); A.equal(s.pend.k, "develop"); A.deepEqual(s.pend.tiles.slice().sort((a, b) => a - b), [B.at.osaka, B.at.paris].sort((a, b) => a - b)); // 다 지은 도시 · 관광지 · 남의 도시는 빠짐
  const x = s.pend.list.find((a) => a.t === B.at.osaka), cash = s.players[0].cash, d = go(s, { k: "develop", t: x.t }); A.equal(x.lv, 1); A.equal(d.own[x.t].lv, 1); A.equal(d.players[0].cash, cash - x.cost); A.ok(x.cost > 0);
  A.equal(go(s, { k: "develop", t: B.at.paris }).own[B.at.paris].lv, 4); A.throws(() => go(s, { k: "develop", t: B.at.london })); A.equal(go(s, { k: "pass" }).players[0].cash, cash); A.deepEqual(G.fallback(s), { k: "pass" });
  s = at(game(), "start"); A.ok(!s.pend); s = at(set((v) => { v.players[0].cash = 0; v.own = { [B.at["new-york"]]: { o: 0, lv: 3 } }; v.players[0].laps = 0; }), "start"); A.ok(!s.pend); // 도시가 없거나 아직 안 풀렸으면 바로 끝
});
ok("내 땅에 도착하면 그 칸의 불리한 효과만 풀리고 이어서 개발", () => {
  const p = B.at.paris, l = B.at.london, set = (o) => { const s = game(); s.players[0].cash = 5000; put(s, o, "paris", 1); put(s, o, "london", 1); s.oly = [{ t: p, until: 0 }]; s.cuts = [{ id: "epidemic", tiles: [p, l], off: .5, once: false, until: 9 }, { id: "blackout", tiles: [p], off: 1, once: true, until: 0 }]; return s; };
  let s = at(set(0), "paris"); A.deepEqual(s.cuts.map((c) => [c.id, c.tiles]), [["epidemic", [l]]]); A.equal(G.due(s, p), G.toll(s, p)); A.equal(s.oly[0].t, p); A.equal(s.pend.k, "build"); A.deepEqual(s.log.find((e) => e.k === "cure").ids, ["epidemic", "blackout"]);
  s = at(set(1), "paris"); A.ok(!s.log.some((e) => e.k === "cure")); // 남의 땅에서는 그대로
});
ok("리조트 요금: 첫 차례 그대로 → 두 번째 절반 → 세 번째 무료", () => {
  const s = game(); A.deepEqual([1, 2].map((n) => G.resortFee(s, 0, n)), [E.resortFee[0], E.resortFee[0] / 2]);
});
ok("알아서 고르기(땅 팔기): 독점은 되도록 깨지 않고, 필요한 만큼만", () => {
  const set = (own, cash, amt) => { const s = game(); s.players[0].cash = cash; Object.entries(own).forEach(([id, lv]) => put(s, 0, id, lv)); s.phase = "ask"; s.pend = { k: "debt", amt, to: 1, why: "toll", after: null }; return s; }, pick = (s) => G.fallback(s).tiles;
  const pair = G.TILES.filter((t) => t.type === "city" && t.group === G.TILES[B.at.shanghai].group), mono = Object.fromEntries(pair.map((t) => [t.id, 1])), s = set({ ...mono, paris: 1 }, 0, 100);
  A.ok(pair.every((t) => G.monopoly(s, t.i))); A.deepEqual(pick(s), [B.at.paris]); // 싼 상하이 · 타이베이 대신 파리
  const all = set({ ...mono, paris: 1 }, 0, 1e6); A.equal(pick(all).length, pair.length + 1); // 모자라면 모두
  const need = set({ osaka: 0, paris: 2, london: 0 }, 50, 60), got = pick(need); A.equal(got.length, 1); A.ok(50 + G.sellValue(need, got[0]) >= 60);
});
ok("명장면 기록(s.hi): 가장 큰 통행료 · 땅마다 번 돈 · 마카오 · 따라잡기 · 추격전", () => {
  let s = game(); s.players[0].cash = 9000; put(s, 1, "paris", 1); s = at(s, "paris"); const e = s.log.find((x) => x.k === "pay"); A.deepEqual(s.hi.toll, { p: 0, to: 1, t: B.at.paris, amt: e.amt }); A.equal(s.hi.earn["t" + B.at.paris], e.amt);
  const c = game(); c.players[0].cash = 5000; c.players[0].laps = 3; let m = at(c, "casino"); m = G.apply(m, 0, { k: "casino", pick: 0, bet: 1000 }, { rnd: () => .01, now: NOW }); m = G.apply(m, 0, { k: "pass" }, { rnd: () => .5, now: NOW }); A.deepEqual(m.hi.mac, { p: 0, amt: 2000 });
});
console.log(`CREW MARBLE 규칙 시험 ${n}개 통과`);
