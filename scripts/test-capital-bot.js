/**
 * 캐피탈 딜 컴퓨터 상대 시험 · 균형 확인 — node scripts/test-capital-bot.js [판 수(기본 40)]
 * 컴퓨터끼리 끝까지 두면서 (1) 규칙에 없는 수를 내지 않는지 (2) 카드가 없어지지 않는지 (3) 어려움이 쉬움을 이기는지 확인하고,
 * 선공 승률 · 판 길이 같은 균형 숫자를 보여 줌(판단은 사람이).
 */
const C = require("../assets/js/capital-core.js"), B = require("../assets/js/capital-bot.js");
const N = Number(process.argv[2]) || 40;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function play(seed, mode, lv) {
  const r = rng(seed), st = C.create([{ email: "a" }, { email: "b" }], seed * 7919 + 13, 1e6, "t" + seed, mode);
  let now = 1e6, first = null, steps = 0, leadMid = null;
  const acts = {};
  while (st.phase !== "over") {
    if (++steps > 6000) throw new Error(`끝나지 않음 ${mode} ${seed}`);
    let did = false;
    for (const s of [0, 1]) {
      const v = C.view(st, s, now), cmd = B.decide(v, lv[s], r);
      if (!cmd) continue;
      if (cmd.t === "play") { const c = C.CARDS[cmd.card], k = cmd.as === "bank" ? "bank" : c.act || c.kind; acts[k] = (acts[k] || 0) + 1; }
      try { C.apply(st, s, cmd, now); } catch (e) { throw new Error(`${mode} ${seed} ${lv[s]} 잘못된 수 ${JSON.stringify(cmd)} — ${e.message}`); }
      did = true;
      const cs = C.census(st); if (!cs.ok) throw new Error(`카드 수 ${JSON.stringify(cs)}`);
      break;
    }
    if (first == null && st.first.firstSeat != null) first = st.first.firstSeat;
    if (!did) { now += 500; C.tick(st, now); } else now += 50;
    if (st.turn && st.turn.n === 9 && leadMid == null) { const a = C.view(st, 0, now).sets; leadMid = a[0].length === a[1].length ? -1 : a[0].length > a[1].length ? 0 : 1; }
  }
  return { w: st.winner, first, turns: st.turn.n, acts, leadMid };
}
const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "-");
let bad = 0;
for (const mode of ["classic", "long"]) {
  const run = (a, b, n, base) => Array.from({ length: n }, (_, i) => { const flip = i % 2; const g = play(base + i, mode, flip ? [b, a] : [a, b]); return Object.assign(g, { aWon: g.w === (flip ? 1 : 0) }); });
  const he = run("hard", "easy", N, 1000), hn = run("hard", "normal", N, 5000), ne = run("normal", "easy", N, 7000), hh = run("hard", "hard", N * 2, 9000);
  const turns = hh.map((g) => g.turns).sort((x, y) => x - y), q = (k) => turns[Math.floor(turns.length * k)];
  const dec = hh.filter((g) => g.w != null), led = dec.filter((g) => g.leadMid === 0 || g.leadMid === 1);
  const acts = {}; hh.forEach((g) => Object.keys(g.acts).forEach((k) => { acts[k] = (acts[k] || 0) + g.acts[k]; }));
  console.log(`[${mode}] 어려움>쉬움 ${pct(he.filter((g) => g.aWon).length, N)} · 어려움>보통 ${pct(hn.filter((g) => g.aWon).length, N)} · 보통>쉬움 ${pct(ne.filter((g) => g.aWon).length, N)}`);
  console.log(`  어려움끼리 ${hh.length}판: 선공 승률 ${pct(dec.filter((g) => g.w === g.first).length, dec.length)} · 턴 수 가운데 ${q(.5)} (10% ${q(.1)} ~ 90% ${q(.9)}) · 무승부 ${hh.length - dec.length} · 9턴에 앞선 쪽 승률 ${pct(led.filter((g) => g.w === g.leadMid).length, led.length)}(${led.length}판)`);
  console.log("  판마다 쓴 카드", Object.keys(acts).sort((x, y) => acts[y] - acts[x]).map((k) => `${k} ${(acts[k] / hh.length).toFixed(1)}`).join(" · "));
  if (he.filter((g) => g.aWon).length < N * 0.65) { console.error(`✗ ${mode}: 어려움이 쉬움을 충분히 이기지 못함`); bad = 1; }
}
console.log(bad ? "실패" : "컴퓨터 상대 시험 통과");
process.exit(bad);
