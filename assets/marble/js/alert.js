/**
 * CREW MARBLE — 승리 직전 표시: 한 곳만 더 가지면 이기는 편의 현황판에 이름표
 * 규칙을 정하지 않음 — 승리 판정은 victory.js. 여기서는 지금 상태(CM.app.S)의 소유만 보고 「한 곳 남음」을 셈. 저장 없음
 * 팀전은 같은 편(players[].team)을 합쳐 셈. 같은 알림은 상태가 바뀔 때 한 번만
 */
(function (root) {
  const CM = root.CM, P = CM.places, B = CM.board, D = document, BUY = ["city", "nature", "premium"]; 
  const tiles = B.TILES.map((t) => Object.assign({ type: P.get(t.id).type, group: P.get(t.id).group }, t)).filter((t) => BUY.includes(t.type));
  const byGroup = {}; tiles.filter((t) => t.type === "city").forEach((t) => (byGroup[t.group] = byGroup[t.group] || []).push(t));
  const nature = tiles.filter((t) => t.type === "nature"), lines = [0, 1, 2, 3].map((s) => tiles.filter((t) => t.side === s));
  function scan(s) { // → [{ side, kind, text, need: [칸] }]
    const side = (i) => (s.own[i] && s.players[s.own[i].o].alive ? s.players[s.own[i].o].team : null), sides = [...new Set(s.players.filter((p) => p.alive).map((p) => p.team))], out = [];
    const need = CM.economy.win.colorGroups;
    const miss = (a, t) => a.filter((x) => side(x.i) !== t);
    sides.forEach((t) => {
      const gs = Object.values(byGroup), full = gs.filter((a) => !miss(a, t).length).length, one = gs.filter((a) => miss(a, t).length === 1);
      if (full === need - 1 && one.length) out.push({ side: t, kind: "color", text: "컬러", need: one.map((a) => miss(a, t)[0].i) });
      if (nature.length && miss(nature, t).length === 1) out.push({ side: t, kind: "tour", text: "관광지", need: [miss(nature, t)[0].i] });
      lines.forEach((a) => { if (a.length && miss(a, t).length === 1) out.push({ side: t, kind: "line", text: "라인", need: [miss(a, t)[0].i] }); });
    });
    return out;
  }
  let seen = {}, timer = 0, marked = [];
  const CUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3.4c0 3.9-1.5 6.2-4.2 6.8A5 5 0 0 1 13 14.4V17h3.2v3H7.8v-3H11v-2.6a5 5 0 0 1-3.2-2.6C5.1 11.2 3.6 8.9 3.6 5H7zm0 4H5.7c.2 1.2.6 2 1.3 2.5zm10 0v2.5c.7-.5 1.1-1.3 1.3-2.5z"/></svg>';
  // 사용자 2026-12-26 「작게 · 어떤 승리인지만 표시하면 알아서 해야지」: 현황판 옆 작은 이름표에 승리 종류만. 막을 칸 이름 · 판 위 표지 · 판을 덮는 띠는 넣지 말 것. 내 것은 금색, 상대 것은 붉은색
  function show(s, list, fresh) {
    const me = CM.app.net && CM.app.net.mine, mine = (t) => me != null && s.players[me] && s.players[me].team === t;
    s.players.forEach((p, k) => {
      const el = D.querySelector(`#plates [data-k="${k}"]`); if (!el) return;
      const kinds = p.alive ? [...new Set(list.filter((a) => a.side === p.team).map((a) => a.text))] : [], old = el.querySelector(".hp__v"), on = kinds.length > 0;
      el.classList.toggle("is-near", on); el.classList.toggle("is-mynear", on && mine(p.team)); if (!on) { if (old) old.remove(); return; }
      const v = old || D.createElement("div"), h = `${CUP}<b>${kinds.join(" · ")} 승리 직전</b>`; if (!old) { v.className = "hp__v"; el.append(v); } if (v.dataset.v !== h) { v.dataset.v = h; v.innerHTML = h; }
      if (fresh.some((a) => a.side === p.team)) { v.classList.remove("is-new"); void v.offsetWidth; v.classList.add("is-new"); }
    });
    if (!list.length && marked.length && CM.sound && CM.sound.mood) CM.sound.mood(null); marked = list;
    if (fresh.length && CM.sound) { if (CM.sound.mood) CM.sound.mood("final"); CM.sound.play("alert", .6); }
  }
  function check() {
    const s = CM.app && CM.app.S; if (!s) { seen = {}; return; } if (s.phase === "end") { seen = {}; return show(s, [], []); }
    const list = scan(s), now = {}; list.forEach((a) => { now[a.side + a.kind] = a; });
    const fresh = Object.keys(now).filter((k) => !seen[k]).map((k) => now[k]); seen = now; show(s, list, fresh);
  }
  D.addEventListener("cm:plates", () => { clearTimeout(timer); timer = setTimeout(check, 350); }); // 현황판을 고칠 때마다(hud.js)
  CM.alert = { scan, check };
})(globalThis);
