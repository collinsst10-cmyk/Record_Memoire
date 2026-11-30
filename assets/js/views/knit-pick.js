/**
 * 조안코안 모바일 선택 화면 (2026-11-30, 사용자 요청) — 바늘 · 도안을 키보드 없이 눌러서 고름
 * ---------------------------------------------------------
 *   JJ.knitPick.needles({ tags(), toggle(이름) })   종류 → 규격 → 굵기. 누를 때마다 바로 반영(여러 개), 닫아도 고른 것은 남음
 *   JJ.knitPick.pattern({ now, onPick(id) })        도안 목록(대표 사진) 하나 고르기
 * 모바일 폭(JJ.knitM.small)에서만 씀. PC 는 knit-parts.js 의 검색 추천 목록 그대로. 모양은 knit-mobile.css 「선택 화면」
 */
window.JJ = window.JJ || {};

JJ.knitPick = (function () {
  const D = () => JJ.knit, N = () => JJ.knitNeedles, UI = () => JJ.knitUI;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const flat = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
  const short = (c) => c.replace(/\(.*\)/, "").replace(/ 코바늘$/, "");

  function sheet(title, html) {
    const dlg = document.createElement("dialog");
    dlg.className = "kn-pick";
    dlg.setAttribute("aria-labelledby", "kn-pick-t");
    dlg.innerHTML = `<div class="kn-pick__head"><h2 id="kn-pick-t">${title}</h2><button class="kn-pick__x" type="button" data-shut aria-label="닫기"></button></div>${html}`;
    document.body.append(dlg);
    let down = false;
    const off = JJ.knitM.fitViewport(dlg);
    function close() {
      if (!dlg.isConnected || dlg.dataset.done) return;
      dlg.dataset.done = "1";
      off();
      window.removeEventListener("hashchange", close);
      if (dlg.open) dlg.close();
      setTimeout(() => dlg.remove(), JJ.motion.ms("popup"));
    }
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    dlg.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); close(); } });
    dlg.addEventListener("close", close);
    dlg.addEventListener("pointerdown", (e) => { down = e.target === dlg; });
    dlg.addEventListener("click", (e) => { if (e.target.closest("[data-shut]") || (down && e.target === dlg)) close(); });
    dlg.addEventListener("touchmove", (e) => { if (!e.target.closest(".kn-pick__body, .kn-pick__cats, .kn-pick__got")) e.preventDefault(); }, { passive: false }); // 뒤가 밀리지 않게
    window.addEventListener("hashchange", close);
    dlg.showModal();
    dlg.querySelector("[data-shut]").focus({ preventScroll: true });
    return { dlg, close };
  }

  /* ---------- 바늘 ---------- */
  // 이미 등록한 작품에서 최근에 쓴 바늘 (따로 저장하지 않음)
  function recent() {
    const out = [];
    for (const w of [...D().wips(), ...D().works()]) for (const t of N().split(w.tool)) { if (!out.includes(t)) out.push(t); if (out.length >= 6) return out; }
    return out;
  }
  function needles(o) {
    const last = recent(), first = o.tags().map(N().catOf).find(Boolean) || last.map(N().catOf).find(Boolean) || N().CATS[0];
    let cat = first, group = "", size = "", find = false, q = "";
    const on = (t) => o.tags().includes(t);
    const { dlg, close } = sheet("바늘 고르기", `<div class="kn-pick__got" data-got></div><div class="kn-pick__find" data-findbox hidden><input type="search" data-q maxlength="80" placeholder="종류 · 호수 · mm" aria-label="바늘 검색 · 직접 입력" autocomplete="off" enterkeyhint="done"></div>
      <div class="kn-pick__nav" data-nav></div><div class="kn-pick__body" data-body></div><div class="kn-pick__foot"><div class="kn-pick__len" data-len hidden></div><div class="kn-pick__acts"><button class="sm-btn" type="button" data-find></button><button class="sm-btn sm-btn--save" type="button" data-shut></button></div></div>`);
    const $ = (s) => dlg.querySelector(s), body = $("[data-body]");
    const chip = (t) => `<button class="kn-pick__chip" type="button" data-t="${esc(t)}" aria-pressed="${on(t)}">${esc(t)}</button>`;
    function got() {
      const xs = o.tags(), el = $("[data-got]");
      el.innerHTML = !xs.length ? "<p>고른 바늘이 여기에 보여요.</p>" : xs.map((t) => `<span class="kn-tag">${esc(t)}<button type="button" data-t="${esc(t)}" aria-label="${esc(t)} 빼기"></button></span>`).join("");
      $(".sm-btn--save").textContent = xs.length ? `선택 완료 (${xs.length})` : "닫기";
      $("[data-find]").textContent = find ? "규격에서 고르기" : "검색 · 직접 입력";
    }
    function lengths() {
      const el = $("[data-len]"), xs = !find && size ? N().lengths(size) : [];
      el.hidden = !xs.length;
      el.innerHTML = xs.length ? `<p>${esc(size)} · 줄 길이</p><div>${[[size, "길이 없이"], ...xs].map(([t, l]) => `<button type="button" data-t="${esc(t)}" aria-pressed="${on(t)}">${l}</button>`).join("")}</div>` : "";
    }
    function results() {
      const xs = N().search(q, 200), v = q.replace(/,/g, " ").replace(/\s+/g, " ").trim();
      if (!v) return '<p class="kn-pick__none">「코바늘 4」 · 「5호」 · 「us8」처럼 적어 보세요. 목록에 없는 바늘은 그대로 추가할 수 있어요.</p>';
      const own = !xs.some((x) => x.label === v) ? `<button class="kn-pick__row" type="button" data-own="${esc(v)}"><b>「${esc(v)}」 직접 추가</b><span>목록에 없는 바늘</span></button>` : "";
      return `${own && !xs.length ? own : ""}${xs.map((x) => `<button class="kn-pick__row" type="button" data-t="${esc(x.label)}" aria-pressed="${on(x.label)}"><b>${esc(x.label)}</b><span>${esc(x.note || x.cat)}</span></button>`).join("")}${xs.length ? own : ""}`;
    }
    function paint(keep) {
      const y = body.scrollTop, cx = (($(".kn-pick__cats") || {}).scrollLeft) || 0, gs = N().groups(cat), g = gs.find((x) => x.key === group) || gs[0];
      group = g.key;
      $("[data-findbox]").hidden = !find;
      $("[data-nav]").hidden = find;
      got(); lengths();
      if (find) body.innerHTML = results();
      else {
        $("[data-nav]").innerHTML = `<div class="kn-pick__cats" role="group" aria-label="바늘 종류">${N().CATS.map((c) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(short(c))}</button>`).join("")}</div>${gs.length > 1 ? `<div class="kn-pick__groups" role="group" aria-label="규격">${gs.map((x) => `<button type="button" data-group="${x.key}" aria-pressed="${x.key === group}">${x.name}</button>`).join("")}</div>` : ""}`;
        body.innerHTML = `${last.length ? `<section class="kn-pick__recent"><h3>최근에 쓴 바늘</h3><div>${last.map(chip).join("")}</div></section>` : ""}
          <div class="kn-pick__grid${g.wide ? " is-wide" : ""}">${g.items.map((x) => { const p = g.lens ? o.tags().some((t) => t === x.label || t.startsWith(`${x.label} `)) : on(x.label); return `<button type="button" ${g.lens ? `data-size="${esc(x.label)}"` : `data-t="${esc(x.label)}"`} aria-pressed="${p}"${g.lens && size === x.label ? ' class="is-open"' : ""} aria-label="${esc(x.label)}"><b>${esc(x.big)}</b>${x.small ? `<small>${esc(x.small)}</small>` : ""}</button>`; }).join("")}</div>`;
      }
      body.scrollTop = keep ? y : 0;
      if ($(".kn-pick__cats")) $(".kn-pick__cats").scrollLeft = cx;
    }
    function toggle(t) {
      const add = !on(t);
      o.toggle(t);
      paint(true);
      if (add) $("[data-got]").scrollLeft = 9999;
    }
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if (s.t) toggle(s.t);
      else if (s.own) { if (!on(s.own)) o.toggle(s.own); q = ""; $("[data-q]").value = ""; paint(); }
      else if (s.cat) { cat = s.cat; group = size = ""; paint(); const c = $(`[data-cat="${CSS.escape(cat)}"]`); c.parentNode.scrollLeft = c.offsetLeft - 60; }
      else if (s.group) { group = s.group; paint(); }
      else if (s.size) { size = size === s.size ? "" : s.size; paint(true); const el = $(".is-open"); if (el) el.scrollIntoView({ block: "nearest" }); }
      else if ("find" in s) { find = !find; q = ""; $("[data-q]").value = ""; paint(); dlg.classList.toggle("is-find", find); if (find) $("[data-q]").focus(); }
    });
    $("[data-q]").addEventListener("input", (e) => { q = e.target.value; body.innerHTML = results(); body.scrollTop = 0; });
    $("[data-q]").addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault(); // 키보드만 내림 (고르는 것은 눌러서)
      e.target.blur();
    });
    paint();
    const c = $(`[data-cat="${CSS.escape(cat)}"]`);
    if (c) c.parentNode.scrollLeft = c.offsetLeft - 60;
    return close;
  }

  /* ---------- 도안 ---------- */
  function pattern(o) {
    let q = "";
    const { dlg, close } = sheet("도안 고르기", `<div class="kn-pick__find"><input type="search" data-q maxlength="60" placeholder="도안 이름 · 출처 검색" aria-label="도안 검색" autocomplete="off" enterkeyhint="done"></div><div class="kn-pick__body" data-body></div>`);
    const body = dlg.querySelector("[data-body]");
    function paint() {
      const k = flat(q), xs = D().patterns().filter((p) => flat(p.name + (p.source || "")).includes(k));
      body.innerHTML = xs.length ? `<div class="kn-pick__pats">${xs.map((p) => `<button type="button" data-pat="${esc(p.id)}" aria-pressed="${p.id === o.now}"><i>${UI().img(JJ.knitParts.patternCover(p), "")}</i><span><b>${esc(p.name)}</b><small>${esc(D().cat(p.catId).name)} · ${p.pages || 1}쪽</small></span></button>`).join("")}</div>` : `<p class="kn-pick__none">${D().patterns().length ? "찾는 도안이 없어요." : "등록된 도안이 없어요. 도안 보기에서 먼저 등록해 주세요."}</p>`;
      JJ.cloud.hydrate(body);
    }
    dlg.addEventListener("input", (e) => { if (e.target.matches("[data-q]")) { q = e.target.value; paint(); body.scrollTop = 0; } });
    dlg.addEventListener("click", (e) => { const b = e.target.closest("[data-pat]"); if (b) { close(); o.onPick(b.dataset.pat); } });
    paint();
  }

  return { needles, pattern };
})();
