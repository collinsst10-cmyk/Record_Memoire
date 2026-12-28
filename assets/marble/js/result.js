/**
 * CREW MARBLE — 경기 결과 화면 보탬: 사람마다 보유 지역 수 · 랜드마크 수 · 이 판의 명장면 셋(엔진의 s.hi)
 * app.js 의 승리 창(.end)이 뜨면 지금 상태(CM.app.S)에서 세어 줄에 덧붙임. 규칙 · 순위는 건드리지 않음, 저장 없음
 */
(function (root) {
  const CM = root.CM, D = document, layer = D.getElementById("layer"); if (!layer || !root.MutationObserver) return;
  // 이 판의 명장면: [이름표, 사람, 큰 글자] 셋까지. 앞에 있는 것이 먼저. 예전 규칙으로 시작한 판(s.hi 없음)은 비어 있음
  function scenes(s) {
    const h = s.hi || {}, M = CM.money, who = (k) => s.players[k].name, land = (i) => CM.places.get(CM.engine.idOf(i)).name, top = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0], out = [], teams = s.win.teams || [], prey = h.prey || [];
    if (prey.length && teams.length === 1 && prey[0] !== teams[0]) out.push(["대역전승", who(s.win.seats[0]), "추격 성공!"]);
    if (h.toll) out.push(["최고 통행료", who(h.toll.to), `${land(h.toll.t)} ${M(h.toll.amt)}`]);
    const e = top(h.earn), g = top(h.grab); if (e && !(h.toll && e[0] === "t" + h.toll.t && e[1] === h.toll.amt)) { const i = +e[0].slice(1), o = s.own[i]; out.push(["가장 많이 번 땅", o ? who(o.o) : "", `${land(i)} ${M(e[1])}`]); }
    if (h.mac && h.mac.amt >= 1000) out.push(["마카오 대박", who(h.mac.p), M(h.mac.amt)]); if (g) out.push(["따라잡기 왕", who(+g[0].slice(1)), M(g[1])]);
    return out.slice(0, 3);
  }
  function fill() {
    const end = layer.querySelector(".end:not([data-more])"), s = CM.app && CM.app.S; if (!end || !s || !s.win) return; end.dataset.more = "1";
    const w = s.win, order = s.players.map((p, k) => k).sort((a, b) => (w.seats.includes(b) - w.seats.includes(a)) || w.worth[b] - w.worth[a]); // app.js 의 ending 과 같은 순서
    const own = Object.values(s.own || {}), n = (k) => own.filter((o) => o && o.o === k).length, lm = (k) => own.filter((o) => o && o.o === k && o.lv >= 4).length;
    [...end.querySelectorAll(".end__r > div")].forEach((row, i) => { const k = order[i]; if (k == null) return; const u = D.createElement("u"); u.className = "end__n"; u.innerHTML = `<span>지역 <b>${n(k)}</b></span>${lm(k) ? `<span class="is-lm">랜드마크 <b>${lm(k)}</b></span>` : ""}`; row.insertBefore(u, row.lastElementChild); });
    const a = scenes(s), box = end.querySelector(".end__r"); if (!a.length || !box || (s.opt.team && innerHeight <= 520)) return; /* 팀전은 편 합계 줄이 있어 낮은 화면에 자리가 없음 */ const x = D.createElement("div"), esc = CM.cards.esc; x.className = "end__x"; x.innerHTML = a.map(([t, n, b], i) => `<p style="--i:${i}"><i>${t}${n ? ` · ${esc(n)}` : ""}</i><b>${esc(b)}</b></p>`).join(""); box.after(x);
    a.forEach((_, i) => setTimeout(() => { if (x.isConnected && CM.sound) CM.sound.play("badge", .45, 1 + i * .06); }, 2600 + i * 220)); // 이름표가 나타나는 때(css 의 end__x)
  }
  // 시상대: 배경 그림(board/victory.webp)의 빈 단 위에 이긴 사람의 캐릭터를 세움(함께 이기면 나란히). 자리 · 크기는 css/victory.css
  function podium() {
    const s = CM.app && CM.app.S; if (!layer.classList.contains("is-end") || !s || !s.win || layer.querySelector(".vic")) return;
    const v = D.createElement("div"), n = s.win.seats.length; v.className = "vic"; v.style.setProperty("--n", n); v.setAttribute("aria-hidden", "true");
    const who = (k) => s.players[k].char || (CM.characters ? Object.keys(CM.characters.CHARS)[k % 4] : ""); /* 캐릭터를 고르지 않았어도 네 캐릭터 가운데 하나(판 위의 말과 같은 순서). 옛 임시 말은 캐릭터가 없는 #283 단독 화면에서만 */
    v.innerHTML = s.win.seats.map((k, i) => `<img src="${CM.assets.pose ? CM.assets.pose(who(k), "joy", k) || `characters/${who(k)}/full.webp` : `characters/${who(k)}/full.webp`}" alt="" style="--i:${i - (n - 1) / 2}">`).join(""); layer.prepend(v); if (CM.moment) CM.moment.land(v);
  }
  CM.resultScenes = scenes; new MutationObserver(() => { podium(); fill(); }).observe(layer, { childList: true, subtree: true });
})(typeof globalThis !== "undefined" ? globalThis : this);
