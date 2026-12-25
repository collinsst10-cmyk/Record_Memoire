/**
 * CREW MARBLE 자동 대전 — 화면 · Firebase 없이 엔진과 컴퓨터 판단만 돌림. 같은 옵션 · 같은 시드 = 같은 결과
 *   node scripts/marble/sim.mjs --games 1000 --seed 1 --players 4 --levels smart,normal --mode STANDARD --sec 18
 *   --levels 자리 순서대로(모자라면 되풀이). 판마다 자리를 돌려 앉혀 선공 효과를 뺌 · --styles random | 이름 목록 · --out 파일(JSON)
 *   --set 설정을 잠깐 바꿔 보기(파일은 그대로): --set salary=[300,400,600,800,1500] · 점으로 안쪽 값: dice.control=0
 * 시간은 가상: 한 턴 = --sec 초(사람이 하는 속도의 어림)로 셈
 */
import { createRequire } from "node:module"; import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"; import os from "node:os"; import fs from "node:fs";
const R = createRequire(import.meta.url), J = "../../assets/marble/js/";
const G = R(J + "engine.js"), E = R(J + "economy.js"), B = R(J + "bot.js"), P = R(J + "places.js"), V = R(J + "victory.js"), W = R(J + "com.js"); B.strict = true;
const LAPS = 8;

function play(o, n) { // 한 판
  const rnd = G.rng(o.seed * 1e6 + n), mind = G.rng(o.seed * 1e6 + n + 5e8), k = o.players, shift = n % k;
  const level = Array.from({ length: k }, (_, i) => o.levels[(i + shift) % k % o.levels.length]), st = o.styles ? Array.from({ length: k }, (_, i) => o.styles[(i + shift) % k % o.styles.length]) : B.styles(k, mind);
  let now = 1, s = G.create({ players: level.map((l) => ({ kind: "com", level: l })), mode: o.mode, team: o.team }, rnd, now), seen = 0, turns = 0;
  const r = { level, st, first: s.first, toll: [], resort: { pay: 0, roll: 0 }, fly: 0, tick: 0, refund: [], aim: 0, hit: 0, rolls: 0, dbl: 0, three: 0, acq: 0, bank: 0, buy: {}, marks: 0, laps: [], build: 0, tollIn: 0, out: [], visits: [], flyPay: 0, salary: 0, lv: [0, 0, 0, 0, 0] };
  while (s.phase !== "end") {
    if (turns > o.cap) { r.stuck = true; break; }
    const seat = G.actor(s), m = B.choose(s, seat, level[seat], st[seat], mind), flying = m.k === "fly", was = s.players[seat].laps;
    s = G.apply(s, seat, m, { rnd, now });
    if (m.k === "resort" && m.how in r.resort) r.resort[m.how]++;
    if (flying && s.players[seat].laps > was) r.flyPay++;
    for (const e of s.log) { if (e.n <= seen) continue; seen = e.n;
      if (e.k === "turn") { turns++; now += o.sec * 1000; } else if (e.k === "pay" && e.why === "toll") { r.toll.push(e.amt); }
      else if (e.k === "dice" && !e.resort) { r.rolls++; if (e.dbl) r.dbl++; if (e.aim != null) { r.aim++; if (e.hit) r.hit++; } } else if (e.k === "toomany") r.three++;
      else if (e.k === "ticket") r.tick++; else if (e.k === "fly") r.fly++; else if (e.k === "refund") r.refund.push(e.amt); else if (e.k === "acquire") r.acq++; else if (e.k === "bankrupt") { r.bank++; r.out.push(G.lapOf(s, e.p)); }
      else if (e.k === "buy" || e.k === "build") { if (e.k === "buy") r.buy[G.idOf(e.t)] = 1; r.lv[e.lv]++; r.build += e.amt; if (e.lv === 4) r.marks++; }
      else if (e.k === "salary") r.salary += e.amt;
    }
    const live = s.players.filter((p) => p.alive), lap = Math.min(...live.map((p) => p.laps)) + 1; // 모두 그 바퀴에 들어온 순간의 돈
    if (lap <= LAPS && !r.laps[lap]) { const w = live.map((p) => G.worth(s, s.players.indexOf(p))); r.laps[lap] = { cash: live.reduce((a, p) => a + p.cash, 0), live: live.length, min: Math.min(...live.map((p) => p.cash)), gap: Math.max(...w) / Math.max(1, w.reduce((a, b) => a + b, 0) / w.length) }; }
  }
  r.turns = turns; r.min = now / 60000; r.lap = Math.max(...s.players.map((p) => p.laps)) + 1; r.win = r.stuck ? [] : s.win.seats; r.why = r.stuck ? "멈춤" : s.win.why;
  r.end = s.players.map((p, i) => [p.cash, G.worth(s, i)]); return r;
}
if (!isMainThread) { const { o, a, b } = workerData; Object.entries(o.set).forEach(([k, v]) => put(k, v)); const out = []; for (let n = a; n < b; n++) out.push(play(o, n)); parentPort.postMessage(out); }
function put(k, v) { const p = k.split("."); let t = E; while (p.length > 1) t = t[p.shift()]; if (!(p[0] in t)) throw new Error("없는 설정: " + k); t[p[0]] = v; }

export async function run(o) {
  o = Object.assign({ games: 100, seed: 1, players: 4, levels: ["normal"], styles: null, mode: "STANDARD", sec: 18, cap: 1200, team: false, set: {} }, o);
  const n = Math.min(os.cpus().length, Math.ceil(o.games / 20)), size = Math.ceil(o.games / n);
  const parts = await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { o, a: k * size, b: Math.min(o.games, (k + 1) * size) } }); w.on("message", ok); w.on("error", no); })));
  return sum(parts.flat(), o);
}
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), pc = (a, b) => (b ? +(a / b * 100).toFixed(1) : 0), rd = (v, d = 0) => +v.toFixed(d);
function sum(g, o) {
  const tally = (f) => { const c = {}; g.forEach((r) => r.level.forEach((_, i) => { const k = f(r, i); c[k] = c[k] || [0, 0]; c[k][1]++; if (r.win.includes(i)) c[k][0] += 1 / r.win.length; })); return Object.fromEntries(Object.entries(c).sort().map(([k, v]) => [k, pc(...v)])); };
  const all = (f) => g.flatMap(f), t = all((r) => r.toll).sort((a, b) => a - b), why = {}; g.forEach((r) => { why[r.why] = (why[r.why] || 0) + 1; });
  const laps = {}; for (let l = 1; l <= LAPS; l++) { const a = g.map((r) => r.laps[l]).filter(Boolean); if (a.length >= g.length * .1) laps[l] = { 판: a.length, 통화량: rd(avg(a.map((x) => x.cash))), 평균현금: rd(avg(a.map((x) => x.cash / x.live))), 가장적은현금: rd(avg(a.map((x) => x.min))), "1등자산(평균의 배)": rd(avg(a.map((x) => x.gap)), 2) }; }
  const rs = g.reduce((a, r) => [a[0] + r.resort.pay, a[1] + r.resort.roll], [0, 0]), c = (k) => g.reduce((a, r) => a + r[k], 0), buys = {}; g.forEach((r) => Object.keys(r.buy).forEach((k) => { buys[k] = (buys[k] || 0) + 1; }));
  const need = Object.keys(E.price); const q = (p) => t[Math.floor(t.length * p)] || 0;
  return {
    조건: { 판: g.length, 시드: o.seed, 인원: o.players, 난이도: o.levels.join(","), 모드: o.mode, "한 턴(초)": o.sec, 바꾼설정: o.set },
    경기: { 평균턴: rd(avg(g.map((r) => r.turns))), 평균분: rd(avg(g.map((r) => r.min)), 1), 평균바퀴: rd(avg(g.map((r) => r.lap)), 1), 멈춤: g.filter((r) => r.stuck).length },
    승리유형: Object.fromEntries(Object.entries(why).map(([k, v]) => [V.RULES[k] ? V.RULES[k].name : k, pc(v, g.length)])),
    난이도별승률: tally((r, i) => r.level[i]), 성향별승률: tally((r, i) => W.STYLES[r.st[i]].name), 순서별승률: tally((r, i) => (i - r.first + r.level.length) % r.level.length + 1 + "번째"),
    바퀴별돈: laps, 돈흐름: { 판당월급: rd(avg(g.map((r) => r.salary))), 판당구매건설: rd(avg(g.map((r) => r.build))), 판당통행료: rd(avg(g.map((r) => r.toll.reduce((a, b) => a + b, 0)))) },
    통행료: { 횟수: rd(t.length / g.length, 1), 평균: rd(avg(t)), 상위10: q(.9), 상위1: q(.99), 최대: t[t.length - 1] || 0 },
    건설: { 판당랜드마크: rd(c("marks") / g.length, 2), 단계별: E.levels.map((n, l) => n + " " + rd(g.reduce((a, r) => a + r.lv[l], 0) / g.length, 1)).join(" · "), 판당인수: rd(c("acq") / g.length, 2) },
    리조트: { 유료탈출비율: pc(rs[0], rs[0] + rs[1]) }, 공항: { 판당도착: rd(c("tick") / g.length, 2), 판당이용: rd(c("fly") / g.length, 2), 도착중이용률: pc(c("fly"), c("tick")), "이용 중 월급까지": pc(c("flyPay"), c("fly")) },
    국세청: { 판당환급: rd(all((r) => r.refund).length / g.length, 2), 평균환급: rd(avg(all((r) => r.refund))) },
    주사위: { 목표적중: pc(c("hit"), c("aim")), 더블: pc(c("dbl"), c("rolls")), "3연속더블(판당)": rd(c("three") / g.length, 2) },
    파산: { "한 명이라도(판)": pc(g.filter((r) => r.bank).length, g.length), "사람 기준": pc(c("bank"), g.length * o.players), 평균파산바퀴: rd(avg(all((r) => r.out)), 1) },
    끝날때: { 평균현금: rd(avg(all((r) => r.end.map((x) => x[0])))), 평균자산: rd(avg(all((r) => r.end.map((x) => x[1])))) },
    구매율: Object.fromEntries(need.map((k) => [P.get(k).name, pc(buys[k] || 0, g.length)])),
  };
}
if (isMainThread && process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const a = process.argv.slice(2), o = { set: {} };
  for (let i = 0; i < a.length; i += 2) { const k = a[i].replace(/^--/, ""), v = a[i + 1]; if (k === "set") { const j = v.indexOf("="); o.set[v.slice(0, j)] = JSON.parse(v.slice(j + 1)); } else o[k] = ["levels", "styles"].includes(k) ? (v === "random" ? null : v.split(",")) : /^\d+$/.test(v) ? +v : v; }
  const r = await run(o); if (o.out) fs.writeFileSync(o.out, JSON.stringify(r, null, 1)); console.log(JSON.stringify(r, null, 1));
}
