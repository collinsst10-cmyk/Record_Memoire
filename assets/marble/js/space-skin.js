/* CREW MARBLE — 우주맵 화면의 작은 조각(css/space-skin.css 와 한 쌍). 규칙 · 상태는 모름. 우주맵이 아니면 아무 일도 하지 않음
   ① 현황판의 행성 여덟 점 ② 둘레의 글 몇 개 ③ 로켓 */
(function (root) {
  const CM = root.CM, D = document, on = () => !!CM.maps && CM.maps.now === "space", LOOK = { mercury: "#a59a90", venus: "#e8cfa0", earth: "#3f8fd9", mars: "#c4572e", jupiter: "#d9a878", saturn: "#e9d49a", uranus: "#a9dde0", neptune: "#8fb8e8" }, ORDER = Object.keys(LOOK);
  D.addEventListener("cm:plates", (ev) => {
    const { s, box } = ev.detail; if (!on() || !box) { D.querySelectorAll(".sp-pl").forEach((x) => x.remove()); return; }
    const at = {}; (CM.board.TILES || []).forEach((t, i) => { if (LOOK[t.id]) at[t.id] = t.i != null ? t.i : i; });
    [...box.children].forEach((el) => {
      const k = +el.dataset.k, p = s.players[k]; let e = el.querySelector(".sp-pl"); if (!p || !p.alive) { if (e) e.remove(); return; }
      const mine = (i) => { const o = s.own[i]; return !!o && (s.opt && s.opt.team ? s.players[o.o].team === p.team : o.o === k); }, got = ORDER.filter((id) => at[id] != null && mine(at[id])), v = got.join(); if (e && e.dataset.v === v) return;
      if (!e) { e = D.createElement("div"); e.className = "sp-pl"; el.querySelector(".hp__p").append(e); } e.dataset.v = v; e.setAttribute("aria-label", `모은 행성 ${got.length}개`);
      e.innerHTML = ORDER.map((id) => `<i class="${got.includes(id) ? "is-got" : ""}${id === "saturn" ? " is-ring" : ""}" style="--p:${LOOK[id]}"></i>`).join("");
    });
  });
  // 결과 화면의 「지역」 → 「천체」
  new MutationObserver(() => { if (on()) D.querySelectorAll("#layer .end__n span:not(.is-lm)").forEach((x) => { const t = x.firstChild; if (t && t.nodeType === 3 && t.data.startsWith("지역")) t.data = "천체 "; }); }).observe(D.getElementById("layer"), { childList: true, subtree: true });
  const A = CM.assets; ["plane", "planeBack"].forEach((k) => { const was = A[k], now = k === "plane" ? "effects/sp-rocket.webp?v=1" : "effects/sp-rocket-back.webp?v=1"; Object.defineProperty(A, k, { get: () => (on() ? now : was), configurable: true }); });
  const boot = CM.stage.boot; CM.stage.boot = (t, p) => boot(on() && t === "세계를 펼치는 중" ? "태양계를 펼치는 중" : t, p);
})(globalThis);
