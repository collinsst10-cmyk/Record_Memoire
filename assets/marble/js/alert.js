/**
 * CREW MARBLE — VICTORY ALERT(독점 임박): 한 곳만 더 가지면 이기는 편이 생기는 순간에만 알림 + 필요한 칸을 판에서 강조
 * 규칙을 정하지 않음 — 승리 판정은 victory.js. 여기서는 지금 상태(CM.app.S)의 소유만 보고 「한 곳 남음」을 셈. 저장 없음
 * 팀전은 같은 편(players[].team)을 합쳐 셈. 같은 알림은 상태가 바뀔 때 한 번만
 */
(function (root) {
  const CM = root.CM, P = CM.places, B = CM.board, D = document, BUY = ["city", "nature", "premium"], NEED = 3; // 컬러 독점 승리에 필요한 그룹 수(victory.js 의 color.cfg.groups 가 있으면 그 값)
  const tiles = B.TILES.map((t) => Object.assign({ type: P.get(t.id).type, group: P.get(t.id).group }, t)).filter((t) => BUY.includes(t.type));
  const byGroup = {}; tiles.filter((t) => t.type === "city").forEach((t) => (byGroup[t.group] = byGroup[t.group] || []).push(t));
  const nature = tiles.filter((t) => t.type === "nature"), lines = [0, 1, 2, 3].map((s) => tiles.filter((t) => t.side === s));
  function scan(s) { // → [{ side, kind, text, need: [칸] }]
    const side = (i) => (s.own[i] && s.players[s.own[i].o].alive ? s.players[s.own[i].o].team : null), sides = [...new Set(s.players.filter((p) => p.alive).map((p) => p.team))], out = [];
    const need = (CM.victory && CM.victory.RULES.color && CM.victory.RULES.color.cfg && CM.victory.RULES.color.cfg.groups) || NEED;
    const miss = (a, t) => a.filter((x) => side(x.i) !== t);
    sides.forEach((t) => {
      const gs = Object.values(byGroup), full = gs.filter((a) => !miss(a, t).length).length, one = gs.filter((a) => miss(a, t).length === 1);
      if (full === need - 1 && one.length) out.push({ side: t, kind: "color", text: "컬러 독점까지 한 곳", need: one.map((a) => miss(a, t)[0].i) });
      if (nature.length && miss(nature, t).length === 1) out.push({ side: t, kind: "tour", text: "관광지 독점까지 한 곳", need: [miss(nature, t)[0].i] });
      lines.forEach((a) => { if (a.length && miss(a, t).length === 1) out.push({ side: t, kind: "line", text: "라인 독점까지 한 곳", need: [miss(a, t)[0].i] }); });
    });
    return out;
  }
  const who = (s, t) => { const a = s.players.filter((p) => p.team === t); return s.opt.team ? (a.length > 1 ? a.map((p) => p.name).join(" · ") : a[0].name) : a[0].name; };
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let seen = {}, chip = null, timer = 0, glowT = 0;
  function show(s, list) {
    if (!chip) { chip = D.createElement("div"); chip.id = "valert"; chip.setAttribute("aria-live", "polite"); D.getElementById("hud").append(chip); }
    chip.hidden = !list.length; if (!list.length) { clearInterval(glowT); glowT = 0; if (CM.sound && CM.sound.mood) CM.sound.mood(null); return; }
    chip.innerHTML = list.slice(0, 2).map((a) => `<p style="--c:${CM.assets.SEATS[s.players.findIndex((p) => p.team === a.side)].color}"><b>${esc(who(s, a.side))}</b>${a.text}</p>`).join("");
    const all = [...new Set(list.flatMap((a) => a.need))], scene = CM.app.scene;
    clearInterval(glowT); glowT = setInterval(() => { if (CM.app.S && !D.getElementById("hud").hidden && D.getElementById("layer").hidden && !CM.app.busy) scene.glow(all); }, 4200);
  }
  function big(s, a) { // 새로 생긴 순간에만 큰 띠
    const b = D.createElement("div"); b.className = "valert"; b.style.setProperty("--c", CM.assets.SEATS[s.players.findIndex((p) => p.team === a.side)].color);
    b.innerHTML = `<small>VICTORY ALERT</small><b>${esc(who(s, a.side))}</b><span>${a.text}</span>`; D.body.append(b); setTimeout(() => b.remove(), 2300);
    if (CM.sound) { if (CM.sound.mood) CM.sound.mood("final"); CM.sound.play("alert", .6); } CM.app.scene.glow(a.need);
  }
  function check() {
    const s = CM.app && CM.app.S; if (!s || s.phase === "end") { seen = {}; if (chip) chip.hidden = true; clearInterval(glowT); glowT = 0; return; }
    const list = scan(s), now = {}; list.forEach((a) => { now[a.side + a.kind + a.need.join(",")] = a; });
    const fresh = Object.keys(now).filter((k) => !seen[k]); seen = now; show(s, list); if (fresh.length) big(s, now[fresh[0]]);
  }
  const plates = D.getElementById("plates"); if (plates) new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(check, 350); }).observe(plates, { childList: true });
  CM.alert = { scan, check };
})(globalThis);
