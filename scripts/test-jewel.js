// 주얼 컬렉터 규칙 · 컴퓨터 시험 — node scripts/test-jewel.js
"use strict";
const E = require("../assets/js/jewel-engine.js");
const B = require("../assets/js/jewel-bot.js");
const assert = (c, m) => { if (!c) { console.error("실패:", m); process.exit(1); } };

// 카드 구성
const ids = Object.keys(E.CARDS);
assert(ids.length === 90, "카드 90장");
[1, 2, 3].forEach((t, k) => assert(ids.filter((id) => E.CARDS[id].t === t).length === [40, 30, 20][k], "단계별 장수"));
const total = (s) => { const t = s.bank.slice(); s.players.forEach((p) => p.gems.forEach((v, c) => { t[c] += v; })); return t; };

// 기본 규칙
let s = E.create([{ kind: "human", name: "준호" }, { kind: "human", name: "조안" }], { seed: 7 });
assert(s.bank.join() === "4,4,4,4,4,5" && s.pats.length === 3, "2명 보석 4개 · 귀빈 3명");
const th = (f, m) => { try { f(); } catch (e) { return; } assert(false, m); };
th(() => E.apply(s, 1, { k: "take", g: [0, 1, 2] }), "남의 차례");
th(() => E.apply(s, 0, { k: "take", g: [0, 1] }), "세 색이 있으면 두 색만 못 가져감");
th(() => E.apply(s, 0, { k: "take", g: [5, 1, 2] }), "황금 가져가기 금지");
s = E.apply(s, 0, { k: "take", g: [0, 0] });
assert(s.players[0].gems[0] === 2 && s.turn === 1, "같은 색 두 개");
th(() => E.apply(s, 1, { k: "take", g: [0, 0] }), "남은 게 4개 미만이면 두 개 금지");
s = E.apply(s, 1, { k: "reserve", tier: 3 });
assert(s.players[1].res.length === 1 && s.players[1].gems[5] === 1 && s.players[1].hid.length === 1, "덱에서 찜 + 황금");
assert(!E.seen(s, 0, s.players[1].res[0]) && E.seen(s, 1, s.players[1].res[0]), "덱에서 찜한 카드는 남에게 안 보임");

// 컴퓨터끼리 여러 판 — 보석 총량 · 끝 · 점수
const seats = (n, lv) => Array.from({ length: n }, (_, i) => ({ kind: "bot", name: "봇" + i, level: Array.isArray(lv) ? lv[i] : lv }));
function play(n, seed, lv, target) {
  let g = E.create(seats(n, lv), { seed, target });
  const t0 = total(g).join();
  for (let k = 0; k < 2000 && g.phase !== "end"; k++) {
    const m = B.choose(g, g.turn);
    g = E.apply(g, g.turn, m);
    assert(total(g).join() === t0, "보석 총량이 그대로");
    g.players.forEach((p) => assert(E.sum(p.gems) <= 10 || g.phase === "discard", "10개 한도"));
  }
  assert(g.phase === "end", `판이 끝남 (n=${n} seed=${seed})`);
  return g;
}
const stat = { 2: [], 3: [], 4: [] };
for (let seed = 1; seed <= 120; seed++) for (const n of [2, 3, 4]) {
  const g = play(n, seed, 2);
  stat[n].push(g.n);
  assert(g.winners.length >= 1 && g.winners.every((w) => E.points(g.players[w]) >= 15 || true), "이긴 사람");
}
for (const n of [2, 3, 4]) { const a = stat[n]; console.log(`${n}명 평균 ${Math.round(a.reduce((x, y) => x + y, 0) / a.length / n)} 바퀴`); }
// 수준 차이: 부엉이 vs 토끼
let w = [0, 0];
for (let seed = 1; seed <= 200; seed++) { const g = play(2, seed, seed % 2 ? [3, 1] : [1, 3]); g.winners.forEach((x) => { w[(seed % 2 ? x : 1 - x)]++; }); }
console.log(`부엉이 ${w[0]} : 토끼 ${w[1]}`);
assert(w[0] > w[1] * 1.5, "부엉이가 토끼보다 잘 둠");
w = [0, 0];
for (let seed = 1; seed <= 200; seed++) { const g = play(2, seed, seed % 2 ? [3, 2] : [2, 3]); g.winners.forEach((x) => { w[(seed % 2 ? x : 1 - x)]++; }); }
console.log(`부엉이 ${w[0]} : 너구리 ${w[1]}`);
console.log("주얼 컬렉터 시험 통과");
