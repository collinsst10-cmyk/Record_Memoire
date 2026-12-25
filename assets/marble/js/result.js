/**
 * CREW MARBLE — 경기 결과 화면 보탬: 진행 라운드, 사람마다 보유 지역 수 · 랜드마크 수
 * app.js 의 승리 창(.end)이 뜨면 지금 상태(CM.app.S)에서 세어 줄에 덧붙임. 규칙 · 순위는 건드리지 않음, 저장 없음
 */
(function (root) {
  const CM = root.CM, D = document, layer = D.getElementById("layer"); if (!layer || !root.MutationObserver) return;
  function fill() {
    const end = layer.querySelector(".end:not([data-more])"), s = CM.app && CM.app.S; if (!end || !s || !s.win) return; end.dataset.more = "1";
    const w = s.win, order = s.players.map((p, k) => k).sort((a, b) => (w.seats.includes(b) - w.seats.includes(a)) || w.worth[b] - w.worth[a]); // app.js 의 ending 과 같은 순서
    const own = Object.values(s.own || {}), n = (k) => own.filter((o) => o && o.o === k).length, lm = (k) => own.filter((o) => o && o.o === k && o.lv >= 4).length;
    [...end.querySelectorAll(".end__r > div")].forEach((row, i) => { const k = order[i]; if (k == null) return; const u = D.createElement("u"); u.className = "end__n"; u.innerHTML = `<span>지역 <b>${n(k)}</b></span>${lm(k) ? `<span class="is-lm">랜드마크 <b>${lm(k)}</b></span>` : ""}`; row.insertBefore(u, row.lastElementChild); });
    const h = end.querySelector("h2"); if (h && s.round) { const m = D.createElement("p"); m.className = "end__m"; m.textContent = `${s.round}라운드 진행`; h.after(m); }
  }
  // 시상대: 배경 그림(board/victory.webp)의 빈 단 위에 이긴 사람의 캐릭터를 세움(함께 이기면 나란히). 자리 · 크기는 css/victory.css
  function podium() {
    const s = CM.app && CM.app.S; if (!layer.classList.contains("is-end") || !s || !s.win || layer.querySelector(".vic")) return;
    const v = D.createElement("div"), n = s.win.seats.length; v.className = "vic"; v.style.setProperty("--n", n); v.setAttribute("aria-hidden", "true");
    const who = (k) => s.players[k].char || (CM.characters ? Object.keys(CM.characters.CHARS)[k % 4] : ""); /* 캐릭터를 고르지 않았어도 네 캐릭터 가운데 하나(판 위의 말과 같은 순서). 옛 임시 말은 캐릭터가 없는 #283 단독 화면에서만 */
    v.innerHTML = s.win.seats.map((k, i) => `<img src="${CM.assets.pose ? CM.assets.pose(who(k), "joy") || `characters/${who(k)}/full.webp` : `characters/${who(k)}/full.webp`}" alt="" style="--i:${i - (n - 1) / 2}">`).join(""); layer.prepend(v); const h = layer.querySelector(".end h2"), art = CM.assets.word && CM.assets.word("win", "승리!"); if (h && art) h.parentElement.insertAdjacentHTML("afterbegin", art); // 큰 글자 그림(있을 때만)
  }
  new MutationObserver(() => { podium(); fill(); }).observe(layer, { childList: true, subtree: true });
})(typeof globalThis !== "undefined" ? globalThis : this);
