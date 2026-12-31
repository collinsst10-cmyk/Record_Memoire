/**
 * CREW MARBLE 자동 대전 — 화면 · Firebase 없이 엔진과 컴퓨터 판단만 돌림. 같은 옵션 · 같은 시드 = 같은 결과
 *   node scripts/marble/sim.mjs --games 1000 --seed 1 --players 4 --levels smart,normal --mode STANDARD --sec 18
 *   --levels 자리 순서대로(모자라면 되풀이). 판마다 자리를 돌려 앉혀 선공 효과를 뺌 · --styles random | 이름 목록 · --out 파일(JSON)
 *   --chars random(판마다 섞어 앉힘) | none | 이름 목록(자리마다) · 캐릭터 숫자는 --set char.architect.grow=[...] 
 *   --map yongwon 맵(기본 world) · --team 1 2대2 팀전(자리 0 · 2 대 1 · 3. --levels smart,normal 이면 편마다 난이도가 다름)
 *   --set 설정을 잠깐 바꿔 보기(파일은 그대로): --set salary=[300,400,600,800,1500] · 점으로 안쪽 값: dice.control=0
 * 시간은 가상: 한 턴 = --sec 초(사람이 하는 속도의 어림)로 셈
 */
import { createRequire } from "node:module"; import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"; import os from "node:os"; import fs from "node:fs";
const R = createRequire(import.meta.url), J = "../../assets/marble/js/";
const G = R(J + "engine.js"), E = R(J + "economy.js"), B = R(J + "bot.js"), P = R(J + "places.js"), V = R(J + "victory.js"), W = R(J + "com.js"), CH = R(J + "characters.js"), MP = R(J + "maps.js"); B.strict = true;
const LAPS = 8;

function play(o, n) { // 한 판
  const rnd = G.rng(o.seed * 1e6 + n), mind = G.rng(o.seed * 1e6 + n + 5e8), k = o.players, shift = n % k;
  const level = Array.from({ length: k }, (_, i) => o.levels[(i + shift) % k % o.levels.length]), st = o.styles ? Array.from({ length: k }, (_, i) => o.styles[(i + shift) % k % o.styles.length]) : B.styles(k, mind);
  let ch = o.chars === "none" ? Array(k).fill(null) : o.chars ? Array.from({ length: k }, (_, i) => o.chars[(i + shift) % k % o.chars.length]) : CH.fill(Array(k).fill(null), mind);
  let now = 1, s = G.create({ players: level.map((l, i) => ({ kind: "com", level: l, char: ch[i] })), mode: o.mode, team: !!o.team, map: o.map }, rnd, now), seen = 0, turns = 0;
  const who = ch.map(() => ({ save: 0, wage: 0, marks: 0, aim: 0, hit: 0, rolls: 0, dbl: 0, three: 0, out: false, lv: 1, sightAt: [] })), hot = { got: ch.map(() => 0), n: 0, mc: [0, 0, 0] };
  const tm = { ask: {}, yes: {}, sum: 0, cover: [0, 0], guard: 0, mono: 0, share: 0, out: [] };
  const r = { tm, level, st, ch, who, hot, first: s.first, toll: [], resort: { pay: 0, roll: 0 }, fly: 0, tick: 0, refund: [], aim: 0, hit: 0, rolls: 0, dbl: 0, three: 0, acq: 0, bank: 0, buy: {}, marks: 0, laps: [], build: 0, tollIn: 0, out: [], visits: [], flyPay: 0, salary: 0, lv: [0, 0, 0, 0, 0],
    byTile: {}, seen: {}, use: {}, block: 0, guard: 0, held: 0, why2: {}, lot: {} }; // byTile 칸마다 통행료 수입 · seen 나온 찬스카드 · use 쓴 보관 카드 · guard 공격을 막을지 물은 수 · block 막은 수
  while (s.phase !== "end") {
    if (turns > o.cap) { r.stuck = true; break; }
    const seat = G.actor(s), m = B.choose(s, seat, level[seat], st[seat], mind), flying = m.k === "fly", was = s.players[seat].laps;
    const s0 = s; s = G.apply(s, seat, m, { rnd, now });
    if (m.k === "resort" && m.how in r.resort) r.resort[m.how]++;
    if (flying && s.players[seat].laps > was) r.flyPay++;
    if (m.k === "guard") { r.guard++; if (m.use) r.block++; }
    for (const e of s.log) { if (e.n <= seen) continue; seen = e.n;
      if (e.k === "pay" && e.why === "toll") { const k2 = G.idOf(e.t); r.byTile[k2] = r.byTile[k2] || [0, 0]; r.byTile[k2][0]++; r.byTile[k2][1] += e.amt; }
      else if (e.k === "chance") r.seen[e.id] = (r.seen[e.id] || 0) + 1; else if (e.k === "hold") r.held++; else if (e.k === "usecard" || e.k === "cover") r.use[e.id] = (r.use[e.id] || 0) + 1; else if (e.k === "fizzle") r.why2.fizzle = (r.why2.fizzle || 0) + 1; else if (["lot", "sold", "nosale", "nolot", "bid"].includes(e.k)) { r.lot[e.k] = (r.lot[e.k] || 0) + 1; if (e.k === "sold") { r.lot.rate = (r.lot.rate || 0) + e.amt / e.base; r.lot.mine = (r.lot.mine || 0) + (e.p === s.turn ? 0 : 1); } } else if (e.k === "forcesell" || e.k === "seize" || e.k === "swap") r.why2[e.k] = (r.why2[e.k] || 0) + 1;
      if (e.k === "turn") { turns++; now += o.sec * 1000; } else if (e.k === "pay" && e.why === "toll") { r.toll.push(e.amt); if (G.isHot(s0, e.t) && s0.own[e.t]) { hot.n++; hot.got[e.to] += e.amt; } }
      else if (e.k === "dice" && !e.resort) { r.rolls++; if (e.dbl) r.dbl++; if (e.aim != null) { r.aim++; if (e.hit) r.hit++; } } else if (e.k === "toomany") r.three++;
      else if (e.k === "ticket") r.tick++; else if (e.k === "fly") r.fly++; else if (e.k === "refund") r.refund.push(e.amt); else if (e.k === "acquire") r.acq++; else if (e.k === "bankrupt") { r.bank++; r.out.push(G.lapOf(s, e.p)); }
      else if (e.k === "buy" || e.k === "build") { if (e.k === "buy") r.buy[G.idOf(e.t)] = 1; r.lv[e.lv]++; r.build += e.amt; if (e.lv === 4) r.marks++; }
      else if (e.k === "salary") r.salary += e.amt; else if (e.k === "casino") { if (e.bet) { hot.mc[0]++; hot.mc[1] -= e.bet; } } else if (e.k === "prize") hot.mc[1] += e.amt;
      if (o.team) { if (e.k === "aidask") tm.ask[e.why] = (tm.ask[e.why] || 0) + 1; else if (e.k === "aid") { tm.yes[e.why] = (tm.yes[e.why] || 0) + 1; tm.sum += e.amt; } else if (e.k === "coverask") tm.cover[0]++; else if (e.k === "cover") tm.cover[1]++; else if (e.k === "block" && e.for !== e.p) tm.guard++;
        else if (e.k === "mono") { tm.mono++; if (new Set(G.groupTiles(e.g).map((t) => s.own[t.i] && s.own[t.i].o)).size > 1) tm.share++; if (tm.at == null) tm.at = s.round; } else if (e.k === "bankrupt") tm.out.push(e.p); }
      const w = who[e.p]; if (e.k === "salary") w.wage += e.extra || 0; else if (e.k === "level") w.lv = e.lv; else if (e.k === "bankrupt") w.out = true; else if (e.k === "toomany") w.three++; else if (e.k === "buy" || e.k === "build") { w.save += e.off || 0; if (e.lv === 4) w.marks++; if (P.PLACES[G.idOf(e.t)].type !== "city") w.sightAt.push(s.players[e.p].laps + 1); } else if (e.k === "dice" && !e.resort) { w.rolls++; if (e.dbl) w.dbl++; if (e.aim != null) { w.aim++; if (e.hit) w.hit++; } }
    }
    const live = s.players.filter((p) => p.alive), lap = Math.min(...live.map((p) => p.laps)) + 1; // 모두 그 바퀴에 들어온 순간의 돈
    if (lap <= LAPS && !r.laps[lap]) { const w = live.map((p) => G.worth(s, s.players.indexOf(p))); r.laps[lap] = { cash: live.reduce((a, p) => a + p.cash, 0), live: live.length, min: Math.min(...live.map((p) => p.cash)), gap: Math.max(...w) / Math.max(1, w.reduce((a, b) => a + b, 0) / w.length) }; }
  }
  { const nat = G.TILES.filter((x) => x.type === "nature"), side = (i) => s.own[i] && s.players[s.own[i].o].team, c = {}; nat.forEach((x) => { const t = side(x.i); if (t != null) c[t] = (c[t] || 0) + 1; }); r.nature = Math.max(0, ...Object.values(c)); r.visit = G.TILES.filter((x) => x.type === "premium").map((x) => s.visits[x.i] || 0); }
  r.turns = turns; r.min = now / 60000; r.lap = Math.max(...s.players.map((p) => p.laps)) + 1; r.win = r.stuck ? [] : s.win.seats; r.why = r.stuck ? "멈춤" : s.win.why;
  r.end = s.players.map((p, i) => [p.cash, G.worth(s, i), G.tilesOf(s, i).filter((t) => P.PLACES[G.idOf(t)].type !== "city").length]); return r;
}
if (!isMainThread) { const { o, a, b } = workerData; Object.entries(o.set).forEach(([k, v]) => put(k, v)); const out = []; for (let n = a; n < b; n++) out.push(play(o, n)); parentPort.postMessage(out); }
function put(k, v) { const p = k.split("."); let t = E; if (p[0] === "char") { p.shift(); t = CH.CHARS; } while (p.length > 1) t = t[p.shift()]; if (!(p[0] in t)) throw new Error("없는 설정: " + k); t[p[0]] = v; }

export async function run(o) {
  o = Object.assign({ games: 100, seed: 1, players: 4, levels: ["normal"], styles: null, chars: null, mode: "STANDARD", sec: 18, cap: 1200, team: false, set: {} }, o);
  const n = Math.min(os.cpus().length, Math.ceil(o.games / 20)), size = Math.ceil(o.games / n);
  const parts = await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { o, a: k * size, b: Math.min(o.games, (k + 1) * size) } }); w.on("message", ok); w.on("error", no); })));
  return sum(parts.flat(), o);
}
const mid = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), pc = (a, b) => (b ? +(a / b * 100).toFixed(1) : 0), rd = (v, d = 0) => +v.toFixed(d);
function team(g) { // 2대2 팀전만: 부탁한 수와 승인된 수(판당), 공동 독점, 팀원이 파산한 뒤
  const W2 = { buy: "구매", build: "건설", toll: "통행료", broke: "파산 위기" }, add = (f) => g.reduce((a, r) => a + f(r), 0), n = g.length, won = (t) => pc(add((r) => (r.win.some((x) => x % 2 === t) ? 1 / new Set(r.win.map((x) => x % 2)).size : 0)), n), lone = g.filter((r) => { const x = r.tm.out[0]; return x != null; });
  return { "BLUE · RED 승률": won(0) + " · " + won(1), 먼저시작한편승률: pc(add((r) => (r.win.some((x) => x % 2 === r.first % 2) ? 1 / new Set(r.win.map((x) => x % 2)).size : 0)), n), "지원(판당 승인/부탁)": Object.fromEntries(Object.entries(W2).map(([k, v]) => [v, rd(add((r) => r.tm.yes[k] || 0) / n, 2) + " / " + rd(add((r) => r.tm.ask[k] || 0) / n, 2)])), "지원 횟수(판당)": rd(add((r) => Object.values(r.tm.yes).reduce((a, b) => a + b, 0)) / n, 2), "지원금 평균": rd(add((r) => r.tm.sum) / Math.max(1, add((r) => Object.values(r.tm.yes).reduce((a, b) => a + b, 0)))), "지원을 한 번이라도 쓴 판": pc(add((r) => (r.tm.sum ? 1 : 0)), n),
    "통행료 대신 막기(판당 사용/부탁)": rd(add((r) => r.tm.cover[1]) / n, 2) + " / " + rd(add((r) => r.tm.cover[0]) / n, 2), "공격 대신 막기(판당)": rd(add((r) => r.tm.guard) / n, 2), "컬러 독점(판당)": rd(add((r) => r.tm.mono) / n, 2), "그중 두 사람이 합친 것": pc(add((r) => r.tm.share), add((r) => r.tm.mono)), "첫 독점 라운드": rd(avg(g.filter((r) => r.tm.at != null).map((r) => r.tm.at)), 1), "한 명이 먼저 파산한 편의 승률": pc(lone.filter((r) => r.win.some((x) => x % 2 === r.tm.out[0] % 2)).length, lone.length) };
}
function sum(g, o) {
  const tally = (f) => { const c = {}; g.forEach((r) => r.level.forEach((_, i) => { const k = f(r, i); c[k] = c[k] || [0, 0]; c[k][1]++; if (r.win.includes(i)) c[k][0] += 1 / (o.team ? new Set(r.win.map((x) => x % 2)).size : r.win.length); })); return Object.fromEntries(Object.entries(c).sort().map(([k, v]) => [k, pc(...v)])); };
  const all = (f) => g.flatMap(f), t = all((r) => r.toll).sort((a, b) => a - b), why = {}; g.forEach((r) => { why[r.why] = (why[r.why] || 0) + 1; });
  const laps = {}; for (let l = 1; l <= LAPS; l++) { const a = g.map((r) => r.laps[l]).filter(Boolean); if (a.length >= g.length * .1) laps[l] = { 판: a.length, 통화량: rd(avg(a.map((x) => x.cash))), 평균현금: rd(avg(a.map((x) => x.cash / x.live))), 가장적은현금: rd(avg(a.map((x) => x.min))), "1등자산(평균의 배)": rd(avg(a.map((x) => x.gap)), 2) }; }
  const rs = g.reduce((a, r) => [a[0] + r.resort.pay, a[1] + r.resort.roll], [0, 0]), c = (k) => g.reduce((a, r) => a + r[k], 0), buys = {}; g.forEach((r) => Object.keys(r.buy).forEach((k) => { buys[k] = (buys[k] || 0) + 1; }));
  const rows = {}; g.forEach((r) => r.ch.forEach((c, i) => { if (c) (rows[c] = rows[c] || []).push({ r, i, w: r.who[i] }); })); const S = (a, f) => a.reduce((x, y) => x + f(y), 0);
  const crew = Object.fromEntries(Object.entries(rows).map(([c, a]) => { const pos = (x) => (x.i - x.r.first + x.r.level.length) % x.r.level.length, win = (b) => pc(S(b, (x) => (x.r.win.includes(x.i) ? 1 / x.r.win.length : 0)), b.length), won = a.filter((x) => x.r.win.includes(x.i)), kinds = {}; won.forEach((x) => { const k = V.RULES[x.r.why].name; kinds[k] = (kinds[k] || 0) + 1; }); const sg = a.flatMap((x) => x.w.sightAt);
    return [CH.CHARS[c].name, { 자리: a.length, 승률: win(a), 순서별승률: Array.from({ length: g[0].level.length }, (_, k) => win(a.filter((x) => pos(x) === k))).join(" · "), 승리유형: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, pc(v, won.length)])), 평균현금: rd(avg(a.map((x) => x.r.end[x.i][0]))), 평균총자산: rd(avg(a.map((x) => x.r.end[x.i][1]))), 파산율: pc(a.filter((x) => x.w.out).length, a.length), 랜드마크: rd(avg(a.map((x) => x.w.marks)), 2), 관광지: rd(avg(a.map((x) => x.r.end[x.i][2])), 2), 능력으로아낀돈: rd(avg(a.map((x) => x.w.save + x.w.wage))), 목표적중: pc(S(a, (x) => x.w.hit), S(a, (x) => x.w.aim)), 더블: pc(S(a, (x) => x.w.dbl), S(a, (x) => x.w.rolls)), "3연속더블(판당)": rd(avg(a.map((x) => x.w.three)), 2), 최대레벨도달: pc(a.filter((x) => x.w.lv === CH.MAX).length, a.length), "관광지산바퀴(평균)": rd(avg(sg), 1), "3바퀴안에산비율": pc(sg.filter((v) => v <= 3).length, sg.length) }]; }));
  const color = g.filter((r) => r.why === "color"), inc = g.map((r) => { const t = r.hot.got.reduce((a, b) => a + b, 0); return t ? Math.max(...r.hot.got) / t : 0; }).filter(Boolean), topw = g.filter((r) => Math.max(...r.hot.got) > 0 && r.win.length === 1);
  const hot = { "HOT 통행료(판당 번)": rd(avg(g.map((r) => r.hot.n)), 2), "HOT 수입(판당)": rd(avg(g.map((r) => S(r.hot.got, (x) => x)))), "가장 많이 번 사람의 몫": pc(avg(inc), 1), "가장 많이 번 사람이 이긴 판": pc(topw.filter((r) => r.hot.got[r.win[0]] === Math.max(...r.hot.got)).length, topw.length), 마카오참가: rd(avg(g.map((r) => r.hot.mc[0])), 2), "마카오 손익(한 번)": rd(S(g, (r) => r.hot.mc[1]) / Math.max(1, S(g, (r) => r.hot.mc[0])), 1) };
  const early = { "컬러 승리 평균 바퀴": rd(avg(color.map((r) => r.lap)), 1), "평균 분": rd(avg(color.map((r) => r.min)), 1), "3바퀴 안(전체 판 중)": pc(color.filter((r) => r.lap <= 3).length, g.length), "5바퀴 안(전체 판 중)": pc(color.filter((r) => r.lap <= 5).length, g.length) };
  const per = (f) => { const o2 = {}; g.forEach((r) => Object.entries(f(r)).forEach(([k, v]) => { o2[k] = (o2[k] || 0) + v; })); return Object.fromEntries(Object.entries(o2).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, rd(v / g.length, 2)])); };
  MP.use(o.map); const need = G.TILES.filter((x) => P.buyable(x.id)).map((x) => x.id), world = MP.pick(o.map) === "world"; if (world) need.sort((a, b) => Object.keys(E.price).indexOf(a) - Object.keys(E.price).indexOf(b)); const q = (p) => t[Math.floor(t.length * p)] || 0;
  return {
    조건: { 판: g.length, 시드: o.seed, 인원: o.players, 난이도: o.levels.join(","), 모드: o.mode, "한 턴(초)": o.sec, 바꾼설정: o.set, ...(world ? {} : { 맵: o.map }) },
    ...(world ? {} : { 경매: per((r) => r.lot) }),
    경기: { 평균턴: rd(avg(g.map((r) => r.turns))), 중앙턴: mid(g.map((r) => r.turns)), "중앙 예상 분": rd(mid(g.map((r) => r.min)), 1), 평균분: rd(avg(g.map((r) => r.min)), 1), 평균바퀴: rd(avg(g.map((r) => r.lap)), 1), 멈춤: g.filter((r) => r.stuck).length, 비정상종료율: pc(g.filter((r) => r.stuck).length, g.length) },
    승리유형: Object.fromEntries(Object.entries(why).map(([k, v]) => [V.RULES[k] ? V.RULES[k].name : k, pc(v, g.length)])),
    ...(o.team ? { 팀전: team(g) } : {}),
    난이도별승률: tally((r, i) => r.level[i]), 성향별승률: tally((r, i) => W.STYLES[r.st[i]].name), 순서별승률: tally((r, i) => (i - r.first + r.level.length) % r.level.length + 1 + "번째"),
    바퀴별돈: laps, 돈흐름: { 판당월급: rd(avg(g.map((r) => r.salary))), 판당구매건설: rd(avg(g.map((r) => r.build))), 판당통행료: rd(avg(g.map((r) => r.toll.reduce((a, b) => a + b, 0)))) },
    통행료: { 횟수: rd(t.length / g.length, 1), 평균: rd(avg(t)), 상위10: q(.9), 상위1: q(.99), 최대: t[t.length - 1] || 0 },
    건설: { 판당랜드마크: rd(c("marks") / g.length, 2), 단계별: E.levels.map((n, l) => n + " " + rd(g.reduce((a, r) => a + r.lv[l], 0) / g.length, 1)).join(" · "), 판당인수: rd(c("acq") / g.length, 2) },
    리조트: { 유료탈출비율: pc(rs[0], rs[0] + rs[1]) }, 공항: { 판당도착: rd(c("tick") / g.length, 2), 판당이용: rd(c("fly") / g.length, 2), 도착중이용률: pc(c("fly"), c("tick")), "이용 중 월급까지": pc(c("flyPay"), c("fly")) },
    국세청: { 판당환급: rd(all((r) => r.refund).length / g.length, 2), 평균환급: rd(avg(all((r) => r.refund))) },
    주사위: { 목표적중: pc(c("hit"), c("aim")), 더블: pc(c("dbl"), c("rolls")), "3연속더블(판당)": rd(c("three") / g.length, 2) },
    파산: { "한 명이라도(판)": pc(g.filter((r) => r.bank).length, g.length), "사람 기준": pc(c("bank"), g.length * o.players), 평균파산바퀴: rd(avg(all((r) => r.out)), 1) },
    끝날때: { 평균현금: rd(avg(all((r) => r.end.map((x) => x[0])))), 평균자산: rd(avg(all((r) => r.end.map((x) => x[1])))) },
    캐릭터: crew, 인기여행지: hot, 컬러승리: early,
    관광지: { "한 편이 가진 자연관광지(끝날 때) 0 · 1 · 2 · 3 · 4곳": [0, 1, 2, 3, 4].map((k) => pc(g.filter((r) => r.nature === k).length, g.length)).join(" · "), "프리미엄 방문 수(끝날 때 평균)": rd(avg(all((r) => r.visit)), 2) },
    찬스카드: { "나온 카드(판당)": rd(avg(g.map((r) => S(Object.values(r.seen), (x) => x))), 1), "카드별(판당)": per((r) => r.seen), "보관(판당)": rd(c("held") / g.length, 2), "쓴 보관 카드(판당)": per((r) => r.use), "공격 막기(막음/물음)": c("block") + " / " + c("guard"), "막은 비율": pc(c("block"), c("guard")), "결과(판당)": per((r) => r.why2) },
    도시별통행료: Object.fromEntries(need.map((k) => { const a = g.reduce((x, r) => (r.byTile[k] ? [x[0] + r.byTile[k][0], x[1] + r.byTile[k][1]] : x), [0, 0]); return [P.get(k).name, `판당 ${rd(a[1] / g.length)} (${rd(a[0] / g.length, 2)}번)`]; })),
    구매율: Object.fromEntries(need.map((k) => [P.get(k).name, pc(buys[k] || 0, g.length)])),
  };
}
if (isMainThread && process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const a = process.argv.slice(2), o = { set: {} };
  for (let i = 0; i < a.length; i += 2) { const k = a[i].replace(/^--/, ""), v = a[i + 1]; if (k === "set") { const j = v.indexOf("="); o.set[v.slice(0, j)] = JSON.parse(v.slice(j + 1)); } else o[k] = ["levels", "styles", "chars"].includes(k) ? (v === "random" ? null : v === "none" ? v : v.split(",")) : /^\d+$/.test(v) ? +v : v; }
  const r = await run(o); if (o.out) fs.writeFileSync(o.out, JSON.stringify(r, null, 1)); console.log(JSON.stringify(r, null, 1));
}
