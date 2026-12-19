// 추억 부자 규칙 시험 — 무작위로 수를 두며 수백 판을 끝까지 진행 (node scripts/test-game.js)
//  - 카드가 사라지거나 두 번 있지 않은지, 게임이 끝나는지, 규칙 밖 오류(게임 오류가 아닌 예외)가 없는지
const E = require("../assets/js/game-engine.js");
let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = (a) => a[Math.floor(rnd() * a.length)];

function allIds(s) {
  const ids = s.deck.concat(s.discard);
  s.p.forEach((p) => {
    ids.push(...p.hand, ...p.bank);
    Object.values(p.sets).forEach((l) => ids.push(...l));
    Object.values(p.extra).forEach((l) => ids.push(...l));
  });
  return ids;
}
function check(s, tag) {
  const ids = allIds(s);
  if (ids.length !== E.count() || new Set(ids).size !== ids.length) throw new Error(`카드 수 이상 (${tag}): ${ids.length}`);
  s.p.forEach((p) => Object.entries(p.sets).forEach(([k, l]) => l.forEach((id) => { if (!E.canBe(E.CARDS[id], k)) throw new Error(`세트 색 이상 ${id} ${k}`); })));
}

function candidates(s, who) {
  const p = s.p[who], o = s.p[1 - who], C = E.CARDS, out = [];
  if (s.pending && s.pending.kind === "respond") {
    p.hand.filter((id) => C[id].act === "no").forEach((id) => out.push({ t: "no", id }));
    out.push({ t: "accept" }, { t: "accept" });
    return out;
  }
  if (s.pending && s.pending.kind === "pay") {
    const all = E.assets(p).slice().sort(() => rnd() - 0.5), ids = [];
    let sum = 0;
    for (const id of all) { if (sum >= s.pending.amount) break; ids.push(id); sum += C[id].v; }
    if (sum < s.pending.amount) return [{ t: "pay", ids: all }];
    return [{ t: "pay", ids }];
  }
  if (s.phase === "discard") return [{ t: "discard", ids: p.hand.slice(0, p.hand.length - E.HAND_MAX) }];
  out.push({ t: "end" });
  for (const id of p.hand) {
    const c = C[id];
    if (c.t === "prop") out.push({ t: "place", id }, { t: "place", id });
    if (c.t === "wild") out.push({ t: "place", id, color: c.colors === "any" ? pick(E.COLORS) : pick(c.colors) });
    if (c.t !== "prop" && c.t !== "wild") out.push({ t: "bank", id });
    if (c.t === "rent") {
      const col = c.colors === "any" ? pick(E.COLORS) : pick(c.colors);
      const dbl = p.hand.find((x) => C[x].act === "double");
      out.push({ t: "act", id, color: col, double: rnd() < 0.5 ? dbl : undefined });
    }
    if (c.t === "action") {
      const oTable = E.COLORS.flatMap((k) => o.sets[k] || []), mTable = E.COLORS.flatMap((k) => p.sets[k] || []);
      out.push({ t: "act", id, color: pick(E.COLORS), take: pick(oTable.length ? oTable : ["x"]), give: pick(mTable.length ? mTable : ["x"]) });
    }
  }
  const wild = E.COLORS.flatMap((k) => (p.sets[k] || []).filter((id) => C[id].t === "wild"));
  if (wild.length) out.push({ t: "recolor", id: pick(wild), color: pick(E.COLORS) });
  return out;
}

let games = 0, wins = [0, 0], moves = 0, rejected = 0, stuck = 0;
for (let g = 0; g < 400; g++) {
  let s = E.newGame({ seed: g + 1, names: ["준호", "조안"] });
  check(s, "start");
  let n = 0;
  while (s.phase !== "over" && n < 4000) {
    const who = E.actor(s);
    const mv = pick(candidates(s, who));
    try { s = E.apply(s, who, mv); moves++; } catch (e) { if (!e.game) throw e; rejected++; }
    check(s, JSON.stringify(mv));
    n++;
  }
  // 상대 차례에 수를 두면 막혀야 함
  if (s.phase !== "over") stuck++;
  else { wins[s.winner]++; games++; }
}
try { E.apply(E.newGame({ seed: 7, first: 0 }), 1, { t: "end" }); throw new Error("차례가 아닌데 통과"); } catch (e) { if (!e.game) throw e; }
console.log(`끝난 게임 ${games} · 승 ${wins.join(":")} · 수 ${moves} · 막힌 수 ${rejected} · 4000수 넘김 ${stuck}`);
if (games < 300) { console.error("끝나지 않는 게임이 너무 많아요"); process.exit(1); }
console.log("통과");
