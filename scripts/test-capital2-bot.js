/**
 * 캐피탈 딜 2 균형 시험 — node scripts/test-capital2-bot.js [판 수(기본 60)]
 * 컴퓨터끼리 끝까지 두며 잘못된 수 · 없어진 카드가 없는지 보고, 선공 · 도시 능력 · 인물 · 신문의 균형 숫자를 보여 줌.
 */
const C = require("../assets/js/capital2-core.js"), B = require("../assets/js/capital2-bot.js");
const N = Number(process.argv[2]) || 60;
function rng(s) { return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function play(seed, lv) {
  const r = rng(seed), st = C.create([{ email: "a" }, { email: "b" }], seed * 7919 + 13, 1e6, "t" + seed), used = {}, held = [{}, {}];
  let now = 1e6, steps = 0, seen = 0, sprung = [{}, {}], mid = null, saved = 0, was = null;
  while (st.phase !== "over") {
    if (++steps > 8000) throw new Error("끝나지 않음 " + seed);
    let did = false;
    for (const s of [0, 1]) {
      const v = C.view(st, s, now), cmd = B.decide(v, lv[s], r);
      if (!cmd) continue;
      const k = cmd.t === "play" ? (cmd.as === "bank" ? "bank" : cmd.as === "trap" ? "함정깔기" : C.CARDS[cmd.card].act || C.CARDS[cmd.card].kind) : cmd.t === "respond" ? cmd.answer : cmd.t;
      used[k] = (used[k] || 0) + 1;
      try { C.apply(st, s, cmd, now); } catch (e) { throw new Error(`${seed} 잘못된 수 ${JSON.stringify(cmd)} — ${e.message}`); }
      did = true;
      if (!C.census(st).ok) throw new Error(`${seed} 카드 수 ${JSON.stringify(C.census(st))} ${JSON.stringify(cmd)}`);
      break;
    }
    st.log.forEach((e) => { if (e.seq > seen) { seen = e.seq; if (e.type === "trap") { used["터짐-" + C.TRAPS[e.trap]] = (used["터짐-" + C.TRAPS[e.trap]] || 0) + 1; sprung[e.seat][e.trap] = 1; } } });
    if (st.last != null) was = st.last; else if (was != null) { saved++; was = null; }
    if (did) now += 50; else { now += 500; C.tick(st, now); }
    const v = C.view(st, 0, now);
    [0, 1].forEach((s) => v.sets[s].forEach((k) => { held[s][k] = 1; }));
    if (st.turn && st.turn.n === 9 && mid == null) mid = v.sets[0].length === v.sets[1].length ? -1 : v.sets[0].length > v.sets[1].length ? 0 : 1;
  }
  return { w: st.winner, first: st.first, turns: st.turn.n, used, held, sprung, heroes: st.heroes, mid, saved, reason: st.reason };
}
const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "-");
const versus = (a, b, base) => { let w = 0; for (let i = 0; i < N; i++) if (play(base + i, i % 2 ? [b, a] : [a, b]).w === i % 2) w++; return w; };
const he = versus("hard", "easy", 1000), hn = versus("hard", "normal", 5000);
console.log(`어려움>쉬움 ${pct(he, N)} · 어려움>보통 ${pct(hn, N)}`);
const gs = Array.from({ length: N * 4 }, (_, i) => play(9000 + i, ["hard", "hard"])), dec = gs.filter((g) => g.w != null);
const t = gs.map((g) => g.turns).sort((a, b) => a - b), q = (k) => t[Math.floor(t.length * k)], led = dec.filter((g) => g.mid === 0 || g.mid === 1);
console.log(`어려움끼리 ${gs.length}판: 선공 승률 ${pct(dec.filter((g) => g.w === g.first).length, dec.length)} · 차례 수 가운데 ${q(.5)} (10% ${q(.1)} ~ 90% ${q(.9)}) · 9번째 차례에 앞선 쪽 승률 ${pct(led.filter((g) => g.w === g.mid).length, led.length)} · 마지막 차례에 막은 판 ${pct(gs.filter((g) => g.saved).length, gs.length)} · 무승부 ${gs.length - dec.length}`);
const rate = (keys, f) => keys.map((k) => { let n = 0, w = 0; dec.forEach((g) => [0, 1].forEach((s) => { if (f(g, s, k)) { n++; if (g.w === s) w++; } })); return `${k} ${pct(w, n)}(${n})`; }).join(" · ");
console.log("도시를 완성한 적 있는 사람의 승률:", rate(C.COLOR_KEYS, (g, s, k) => g.held[s][k]).replace(/([A-J]) /g, (_, k) => C.COLORS[k].name + " "));
console.log("인물 승률:", rate(Object.keys(C.HEROES), (g, s, k) => g.heroes[s] === k).replace(/([a-z]+) /g, (_, k) => C.HEROES[k] + " "));
console.log("함정을 터뜨린 사람의 승률:", rate(Object.keys(C.TRAPS), (g, s, k) => g.sprung[s][k]).replace(/([a-z]+) /g, (_, k) => C.TRAPS[k] + " "));
const used = {}; gs.forEach((g) => Object.keys(g.used).forEach((k) => { used[k] = (used[k] || 0) + g.used[k]; }));
console.log("판마다 쓴 횟수:", Object.keys(used).sort((a, b) => used[b] - used[a]).map((k) => `${k} ${(used[k] / gs.length).toFixed(1)}`).join(" · "));
if (he < N * 0.65) { console.error("✗ 어려움이 쉬움을 충분히 이기지 못함"); process.exit(1); }
console.log("통과");
