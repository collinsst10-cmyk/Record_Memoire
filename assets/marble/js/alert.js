/**
 * CREW MARBLE — 승리 직전(매치 포인트): 한 곳만 더 가지면 이기는 편이 생겼을 때(사용자 2026-12-29 「승리직전인데, 너무 밋밋하다」)
 *   이름표   그 사람 현황판에 붙음: 승리 종류 + 채운 칸 수만큼 켜진 불, 마지막 하나는 비어서 깜빡. 현황판 테도 심장 박자로 뜀
 *   한 장면  moment(): 다음 차례가 시작되기 직전에 한 번. 판 가운데 바다 위에 모은 곳들이 차례로 놓이고 마지막 자리만 빔(칸은 덮지 않음)
 *   가장자리 승리 직전인 동안 화면 테두리가 은은하게 뜀. 상대 것은 붉은빛, 내 것은 금빛. 그 사람 차례에는 더 빠르게
 * 넣지 말 것(사용자 2026-12-26): 판을 덮는 띠 · 막을 칸 이름 · 판 위 표지. 마지막 자리도 어디인지는 알려 주지 않음
 * 규칙을 정하지 않음 — 승리 판정은 victory.js. 여기서는 지금 보이는 판의 소유만 보고 「한 곳 남음」을 셈. 저장 없음. 팀전은 같은 편을 합쳐 셈
 * 부르는 것: 현황판이 바뀔 때마다 hud.js 의 cm:plates, 한 장면은 app.js 의 turn. 모양은 css/match.css
 */
(function (root) {
  const CM = root.CM, P = CM.places, B = CM.board, D = document, BUY = ["city", "nature", "premium"]; 
  let byGroup, nature, lines; CM.maps.on(() => {
    const tiles = B.TILES.map((t) => Object.assign({ type: P.get(t.id).type, group: P.get(t.id).group }, t)).filter((t) => BUY.includes(t.type));
    byGroup = {}; tiles.filter((t) => t.type === "city").forEach((t) => (byGroup[t.group] = byGroup[t.group] || []).push(t)); nature = tiles.filter((t) => t.type === "nature"); lines = [0, 1, 2, 3].map((s) => tiles.filter((t) => t.side === s));
  });
  function scan(s) { // → [{ side, kind, text, need: [칸], set: [모은 칸] }]
    const side = (i) => (s.own[i] && s.players[s.own[i].o].alive ? s.players[s.own[i].o].team : null), sides = [...new Set(s.players.filter((p) => p.alive).map((p) => p.team))], out = [];
    const need = CM.economy.win.colorGroups;
    const miss = (a, t) => a.filter((x) => side(x.i) !== t);
    const have = (a, t) => a.filter((x) => side(x.i) === t).map((x) => x.i);
    sides.forEach((t) => {
      const gs = Object.values(byGroup), full = gs.filter((a) => !miss(a, t).length).length, one = gs.filter((a) => miss(a, t).length === 1);
      if (full === need - 1 && one.length) out.push({ side: t, kind: "color", text: "컬러", need: one.map((a) => miss(a, t)[0].i), set: gs.filter((a) => !miss(a, t).length).map((a) => a[a.length - 1].i) });
      if (nature.length && miss(nature, t).length === 1) out.push({ side: t, kind: "tour", text: "관광지", need: [miss(nature, t)[0].i], set: have(nature, t) });
      const mb = CM.maps.now === "world" ? 0 : s.players.reduce((a, p) => a + (p.team === t ? p.marbles || 0 : 0), 0), goal = CM.victory.RULES.marble.cfg.goal; if (mb === goal - 1) out.push({ side: t, kind: "marble", text: "구슬", need: [], set: Array(mb).fill("marble") });
      const Q = CM.economy.space, star = s.facts && Q ? CM.engine.sky.planets().filter((i) => side(i) === t) : []; if (Q && star.length === Q.goal - 1) out.push({ side: t, kind: "planet", text: "행성", need: [], set: star }); // 우주맵: 행성 하나만 더
      lines.forEach((a) => { if (a.length && miss(a, t).length === 1) out.push({ side: t, kind: "line", text: "라인", need: [miss(a, t)[0].i], set: have(a, t) }); });
    });
    return out;
  }
  let seen = {}, due = {}, timer = 0, marked = [];
  const key = (a) => a.side + a.kind, now = () => CM.app && (CM.app.D || CM.app.S), over = () => !CM.app || !CM.app.S || CM.app.S.phase === "end";
  const CUP = '<img class="hp__cup" src="ui/guide-win.webp?v=1" alt="">';
  const star = (l) => l.every((a) => a.kind === "planet"); // 우주맵: 행성으로 이기기 직전일 때만 말을 바꿈
  const kindsOf = (l) => [...new Set(l.map((a) => a.text))].join(" · "), most = (l) => l.reduce((a, b) => (b.set.length > a.set.length ? b : a));
  const mySide = (s) => { const n = CM.app.net; if (n && n.mine != null) return s.players[n.mine].team; const h = [...new Set(s.players.filter((p) => p.kind !== "com").map((p) => p.team))]; return h.length === 1 ? h[0] : null; }; // 한 기기에서 여럿이 하면 「내 편」 없음

  /* ---------- 이름표 · 가장자리 ---------- */
  function edge(s, list) {
    let e = D.getElementById("medge"); if (!list.length) { if (e) e.remove(); return; }
    if (!e) { e = D.createElement("div"); e.id = "medge"; e.setAttribute("aria-hidden", "true"); D.body.insertBefore(e, D.getElementById("hud")); }
    const mine = mySide(s), foe = list.some((a) => a.side !== mine), t = s.players[s.turn], hot = !!t && list.some((a) => a.side === t.team); e.className = `${foe ? "is-foe" : "is-mine"}${hot ? " is-hot" : ""}`;
  }
  function show(s, list, fresh) {
    const mine = mySide(s);
    s.players.forEach((p, k) => {
      const el = D.querySelector(`#plates [data-k="${k}"]`); if (!el) return;
      const l = p.alive ? list.filter((a) => a.side === p.team) : [], old = el.querySelector(".hp__v"), on = l.length > 0;
      el.classList.toggle("is-near", on); el.classList.toggle("is-slim", on && CM.maps.now !== "world"); el.classList.toggle("is-mynear", on && p.team === mine); if (!on) { if (old) old.remove(); return; }
      const v = old || D.createElement("div"), h = `${CUP}<b>${star(l) ? "행성 하나만 더!" : `<u>${kindsOf(l)} </u>승리 직전`}</b><span class="hp__q">${"<i></i>".repeat(most(l).set.length)}<i class="is-last"></i></span>`; if (!old) { v.className = "hp__v"; el.append(v); } if (v.dataset.v !== h) { v.dataset.v = h; v.innerHTML = h; }
      if (fresh.some((a) => a.side === p.team)) { v.classList.remove("is-new"); void v.offsetWidth; v.classList.add("is-new"); }
    });
    edge(s, list); if (!list.length && marked.length && CM.sound && CM.sound.mood) CM.sound.mood(null); marked = list;
    if (fresh.length && CM.sound) { if (CM.sound.mood) CM.sound.mood("final"); CM.sound.play("alert", .6); }
  }
  function check() {
    const s = now(); if (!s || !CM.app.S) { seen = {}; due = {}; const e = D.getElementById("medge"); if (e) e.remove(); return; } if (over()) { seen = {}; due = {}; return show(s, [], []); }
    const list = scan(s), next = {}; list.forEach((a) => { next[key(a)] = a; });
    const fresh = Object.keys(next).filter((k) => !seen[k]).map((k) => next[k]); fresh.forEach((a) => { due[key(a)] = 1; }); seen = next; show(s, list, fresh);
  }

  /* ---------- 한 장면 ---------- */
  // 새로 승리 직전이 된 편마다 한 번(그 사이에 막혔으면 안 나옴). 자리가 모자라면 낱말 → 모은 곳 순서로 세로로 쌓음
  const word = (t) => `<b aria-label="${t}">${[...t].map((c, i) => (c === " " ? "<s></s>" : `<i data-t="${c}" style="--i:${i}">${c}</i>`)).join("")}</b>`;
  async function moment(o = {}) { // { rate 빠르기, esc }
    clearTimeout(timer); check(); const s = now(), list = s && !over() ? scan(s).filter((a) => due[key(a)]) : []; due = {}; if (!list.length || CM.stage.mode() === "off" || D.hidden) return;
    const mine = mySide(s), rate = (CM.stage.mode() === "short" ? 1.6 : 1) * (o.rate || 1);
    for (const t of [...new Set(list.map((a) => a.side))]) {
      const l = list.filter((a) => a.side === t), a = most(l), who = s.players.filter((p) => p.alive && p.team === t).map((p) => CM.cards.esc(p.name)).join(" · "), n = a.set.length, gap = Math.min(130, 520 / n);
      D.querySelectorAll(".shout").forEach((x) => x.remove()); const e = D.createElement("div"); e.className = `shout match ${t === mine ? "is-mine" : "is-foe"}`; e.setAttribute("role", "status"); e.style.setProperty("--n", n + 1); e.style.setProperty("--gap", gap + "ms");
      e.innerHTML = `<div class="match__s" aria-hidden="true">${a.set.map((i, k) => `<i style="--k:${k}">${i === "marble" ? `<u class="mb is-on"></u>` : `<img src="${CM.assets.mini(B.TILES[i].id).src}" alt="">`}</i>`).join("")}<i class="is-last" style="--k:${n}"><img src="ui/guide-win.webp?v=1" alt=""></i></div><div>${word(star(l) ? "행성 하나만 더!" : kindsOf(l) + " 승리 직전!")}</div><small>${who}</small>`;
      D.body.append(e); const beat = (ms, name, v, p) => setTimeout(() => { if (e.isConnected && CM.sound) CM.sound.play(name, v, p); }, ms / rate); a.set.forEach((_, k) => beat(120 + k * gap, "card", .45, 1 + k * .08)); beat(160 + n * gap, "hit", .5); beat(380 + n * gap, "heart", .8);
      await CM.stage.wait(CM.tempo.match / rate); e.classList.add("is-out"); setTimeout(() => e.remove(), 260);
    }
  }
  D.addEventListener("cm:plates", () => { clearTimeout(timer); timer = setTimeout(check, 350); }); // 현황판을 고칠 때마다(hud.js)
  CM.alert = { scan, check, moment };
})(globalThis);
