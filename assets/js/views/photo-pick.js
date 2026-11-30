/**
 * 저장된 사진 고르기 (2026-11-30) — 조안코안 안에서만 씀. 자료는 JJ.photoBox
 * ---------------------------------------------------------
 *   JJ.photoPick.bar({ multiple, label })   사진 등록 칸 위의 두 버튼 HTML: 「PC에서 선택」(파일 input[type=file]) | 「저장된 사진」(button[data-boxpick])
 *   JJ.photoPick.open({ max, skip: [파일 id], one })  → Promise([ref …])  고르지 않으면 빈 배열. ref 는 기록에 그대로 저장할 { id, thumb, name, box }
 *                                           고르는 것만으로는 아무것도 저장되지 않음 (기록을 저장할 때 연결이 정해짐)
 *   JJ.photoPick.zoom(사진들, 순서)           크게 보기 (보관함 사진 · 기록의 사진 모두)
 *   JJ.photoPick.loading({ title, text, hide, tick })  끝날 때까지 떠 있는 로딩 화면 → { set({ title, text, pct: 0~1, cells }), finish(글), close() }. cells: [{ id, thumb(그림 주소) | html, p: 0~1, state: wait|work|done|gone|fail }], tick(): 0.1초마다 set 할 내용  hide: 「다른 작업 하기」를 눌렀을 때
 *   JJ.photoPick.days(사진들)                등록일(한국 날짜)별로 묶기
 */
window.JJ = window.JJ || {};

JJ.photoPick = (function () {
  const B = () => JJ.photoBox;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const PAGE = 60;
  const dayOf = (iso) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
  function days(list) { const m = new Map(); list.forEach((p) => { const d = dayOf(p.at); if (!m.has(d)) m.set(d, []); m.get(d).push(p); }); return [...m]; }
  const bar = (o = {}) => `<div class="pb-src"><label class="pb-src__b"><input type="file" accept="${JJ.knitM.accept}"${o.multiple === false ? "" : " multiple"} aria-label="${esc(o.label || "사진")} ${JJ.knitM.touch() ? "선택 · 촬영" : "PC에서 선택"}"${o.attrs || ""}><span>${JJ.knitM.touch() ? "사진 선택 · 촬영" : "PC에서 선택"}</span></label><button class="pb-src__b" type="button" data-boxpick>저장된 사진</button></div>`;

  function shell(cls, html) {
    const dlg = document.createElement("dialog"), back = document.activeElement;
    dlg.className = cls;
    dlg.innerHTML = html;
    document.body.append(dlg);
    const off = JJ.knitM.fitViewport(dlg), ends = [];
    let down = false;
    function close() {
      if (dlg.dataset.done) return;
      dlg.dataset.done = "1";
      off();
      window.removeEventListener("hashchange", close);
      ends.forEach((f) => f());
      if (dlg.open) dlg.close();
      setTimeout(() => dlg.remove(), JJ.motion.ms("popup"));
      if (back && back.isConnected) back.focus({ preventScroll: true });
    }
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    dlg.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); close(); } });
    dlg.addEventListener("close", close);
    dlg.addEventListener("pointerdown", (e) => { down = e.target === dlg; });
    dlg.addEventListener("click", (e) => { if (e.target.closest("[data-shut]") || (down && e.target === dlg)) close(); });
    ["dragover", "drop"].forEach((n) => dlg.addEventListener(n, (e) => e.preventDefault()));
    window.addEventListener("hashchange", close);
    dlg.showModal();
    return { dlg, close, onEnd: (f) => ends.push(f) };
  }

  function open(o = {}) {
    return new Promise((done) => {
      if (!B().ready()) { JJ.knitParts.notice("아직 쓸 수 없어요.", "서버 업데이트가 끝난 뒤 저장된 사진을 고를 수 있어요."); done([]); return; }
      const max = o.one ? 1 : o.max == null ? 100 : o.max, skip = new Set(o.skip || []);
      if (max < 1) { JJ.knitParts.notice("더 추가할 수 없어요.", "사진을 더 등록하려면 먼저 몇 장을 빼 주세요."); done([]); return; }
      let filter = "all", shown = PAGE, picked = [], out = [];
      const { dlg, close, onEnd } = shell("pb-pick", `<div class="pb-pick__head"><h2 id="pb-pick-t">저장된 사진 선택</h2><button class="pb-x" type="button" data-shut aria-label="닫기"></button></div>
        <div class="pb-pick__bar"><div class="pb-seg" role="group" aria-label="사진 거르기"><button type="button" data-f="all" aria-pressed="true">전체 사진</button><button type="button" data-f="free" aria-pressed="false">미사용 사진</button></div><p data-n role="status"></p></div>
        <div class="pb-pick__body" data-body></div>
        <div class="pb-pick__foot"><button class="pb-btn" type="button" data-shut>취소</button><button class="pb-btn pb-btn--navy" type="button" data-ok disabled>선택한 사진 추가</button></div>`);
      dlg.setAttribute("aria-labelledby", "pb-pick-t");
      const body = dlg.querySelector("[data-body]"), ok = dlg.querySelector("[data-ok]"), see = B().lazy(body);
      const list = () => { const u = B().uses(); return B().list().filter((p) => !skip.has(p.view) && (filter === "all" || !u.has(p.id))); };
      function count() {
        dlg.querySelector("[data-n]").textContent = picked.length ? `${picked.length}장 선택` : "";
        ok.disabled = !picked.length;
        ok.textContent = picked.length ? `선택한 사진 추가 (${picked.length})` : "선택한 사진 추가";
      }
      function paint(keep) {
        const y = body.scrollTop, all = list(), xs = all.slice(0, shown), u = B().known() ? B().uses() : null;
        picked = picked.filter((id) => B().get(id));
        body.innerHTML = filter === "free" && !u ? '<p class="pb-none">사용 여부를 확인하고 있어요.</p>' : xs.length ? days(xs).map(([d, ps]) => `<section class="pb-day"><h3>${JJ.date.long(d)}</h3><div class="pb-grid">${ps.map((p) => `<div class="pb-cell${picked.includes(p.id) ? " is-on" : ""}" data-cell="${esc(p.id)}"><button class="pb-pic" type="button" data-p="${esc(p.id)}" aria-pressed="${picked.includes(p.id)}" aria-label="${esc(p.name)} 선택">${B().thumb(p)}</button><i class="pb-check" aria-hidden="true"></i>${u && u.has(p.id) ? '<span class="pb-used">사용 중</span>' : ""}<button class="pb-look" type="button" data-look="${esc(p.id)}" aria-label="크게 보기"></button></div>`).join("")}</div></section>`).join("") + (all.length > shown ? '<button class="pb-more" type="button" data-more>더 보기</button>' : "")
          : `<p class="pb-none">${B().syncState() === "error" ? "사진을 불러오지 못했어요. 연결을 확인해 주세요." : JJ.cloud.enabled && B().syncState() !== "drive" ? "사진을 불러오고 있어요." : B().list().length ? "고를 수 있는 사진이 없어요." : "저장된 사진이 없어요. 사진등록에서 먼저 사진을 올려 주세요."}</p>`;
        body.scrollTop = keep ? y : 0;
        see.look();
        count();
      }
      dlg.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const s = b.dataset;
        if (s.p) {
          if (picked.includes(s.p)) picked = picked.filter((x) => x !== s.p);
          else if (o.one) picked = [s.p];
          else if (picked.length >= max) { JJ.knitParts.notice("더 고를 수 없어요.", `지금은 ${max}장까지 추가할 수 있어요.`); return; }
          else picked.push(s.p);
          body.querySelectorAll("[data-cell]").forEach((c) => { const on = picked.includes(c.dataset.cell); c.classList.toggle("is-on", on); c.querySelector(".pb-pic").setAttribute("aria-pressed", String(on)); });
          count();
        } else if (s.f) { filter = s.f; shown = PAGE; dlg.querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.f === filter))); paint(); }
        else if ("more" in s) { shown += PAGE; paint(true); }
        else if (s.look) { const xs = list().slice(0, shown); zoom(xs, xs.findIndex((p) => p.id === s.look)); }
        else if ("ok" in s) { out = picked.map((id) => B().get(id)).filter(Boolean).map(B().ref); close(); }
      });
      const again = () => paint(true);
      document.addEventListener("jj:box", again);
      document.addEventListener("jj:box-sync", again);
      document.addEventListener("jj:knit", again);
      onEnd(() => { document.removeEventListener("jj:box", again); document.removeEventListener("jj:box-sync", again); document.removeEventListener("jj:knit", again); see.stop(); done(out); });
      paint();
      B().refresh();
      dlg.querySelector("[data-shut]").focus({ preventScroll: true });
    });
  }

  /* ---------- 크게 보기 ---------- */
  function zoom(ps, at) {
    if (!ps.length) return;
    const many = ps.length > 1;
    const { dlg } = shell("pb-zoom", `<div class="pb-zoom__pic" data-pic></div><div class="pb-zoom__bar">${many ? '<button type="button" data-step="-1">이전</button><span data-no aria-live="polite"></span><button type="button" data-step="1">다음</button>' : ""}<button type="button" data-shut>닫기</button></div>`);
    dlg.setAttribute("aria-label", "사진 크게 보기");
    const pic = dlg.querySelector("[data-pic]");
    function show(n) {
      at = (n + ps.length) % ps.length;
      const p = ps[at], big = p.view || p.id;
      pic.innerHTML = p.src ? `<img src="${p.src}" alt="${esc(p.name)}">` : `${p.thumb ? `<img class="photo__drive" data-drive-id="${esc(p.thumb)}" alt="">` : ""}<img class="photo__drive" data-drive-id="${esc(big)}" alt="${esc(p.name)}">`;
      JJ.cloud.hydrate(pic);
      if (many) dlg.querySelector("[data-no]").textContent = `${at + 1} / ${ps.length}`;
    }
    dlg.addEventListener("click", (e) => { const s = e.target.closest("[data-step]"); if (s) show(at + Number(s.dataset.step)); });
    dlg.addEventListener("keydown", (e) => { if (many && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); show(at + (e.key === "ArrowLeft" ? -1 : 1)); } });
    show(Math.max(0, at));
  }

  /* ---------- 로딩 화면 ---------- */
  function loading(o) {
    const dlg = document.createElement("dialog"), $ = (s) => dlg.querySelector(s);
    dlg.className = `pb-load${o.gone ? " is-del" : ""}`;
    dlg.setAttribute("aria-labelledby", "pb-load-t");
    dlg.innerHTML = `<div class="pb-load__ring" data-ring role="progressbar" aria-valuemin="0" aria-valuemax="100"><b data-pct></b></div><h2 id="pb-load-t"></h2><p data-text role="status"></p><ul class="pb-load__cells" data-cells hidden></ul><p class="pb-load__slow" data-slow hidden>조금 오래 걸리고 있어요. 창을 닫지 말고 기다려 주세요.</p>${o.hide ? '<button class="pb-btn" type="button" data-hide>다른 작업 하기</button>' : ""}`;
    let ended = false, top = 0, kids = new Map();
    const off = JJ.knitM.fitViewport(dlg), slow = setTimeout(() => { if (!ended) $("[data-slow]").hidden = false; }, 12000);
    function set(x) {
      if (ended) return;
      if (x.title != null) $("h2").textContent = x.title;
      if (x.text != null) $("[data-text]").textContent = x.text;
      if (x.pct != null) { // 되돌아가지 않고, 끝났다고 확인하기 전에는 99% 까지
        top = Math.max(top, Math.min(0.99, x.pct));
        const n = Math.floor(top * 100), r = $("[data-ring]");
        r.style.setProperty("--p", top.toFixed(4));
        r.classList.add("is-num");
        r.setAttribute("aria-valuenow", n);
        $("[data-pct]").textContent = `${n}%`;
      }
      if (x.cells && x.cells.length) paint(x.cells);
    }
    function paint(list) {
      const ul = $("[data-cells]");
      ul.hidden = false;
      let fresh = false;
      list.forEach((c) => {
        let li = kids.get(c.id);
        if (!li) { li = document.createElement("li"); li.innerHTML = `${c.html || ""}<i></i>`; li.querySelectorAll("img[data-lazy-id]").forEach((el) => { el.dataset.driveId = el.dataset.lazyId; }); kids.set(c.id, li); ul.append(li); fresh = true; }
        if (c.thumb && !li.querySelector("img")) { const im = new Image(); im.src = c.thumb; im.alt = ""; li.prepend(im); }
        if (li.dataset.s !== c.state) { li.dataset.s = c.state; if (c.state === "work" || c.state === "done" || c.state === "gone") ul.scrollTop = Math.max(0, li.offsetTop - ul.clientHeight / 2 + li.offsetHeight / 2); }
        li.style.setProperty("--p", c.state === "done" || c.state === "gone" ? 1 : c.p.toFixed(3));
      });
      ul.classList.toggle("is-one", list.length === 1);
      if (fresh) JJ.cloud.hydrate(ul);
    }
    function close() {
      if (dlg.dataset.done) return;
      ended = true;
      dlg.dataset.done = "1";
      clearInterval(timer);
      clearTimeout(slow);
      off();
      if (dlg.open) dlg.close();
      setTimeout(() => dlg.remove(), JJ.motion.ms("popup"));
    }
    // 끝났다는 표시를 잠깐 보여 주고 닫음
    function finish(text) {
      if (ended) return;
      set({ title: text, text: "" });
      ended = true;
      clearInterval(timer);
      $("[data-ring]").style.setProperty("--p", 1);
      $("[data-pct]").textContent = "";
      kids.forEach((li) => { if (li.dataset.s === "work" || li.dataset.s === "wait") { li.dataset.s = o.gone ? "gone" : "done"; li.style.setProperty("--p", 1); } });
      clearTimeout(slow);
      dlg.classList.add("is-done");
      [$("[data-slow]"), $("[data-hide]")].forEach((x) => { if (x) x.hidden = true; });
      setTimeout(close, 1100);
    }
    dlg.addEventListener("cancel", (e) => e.preventDefault());
    dlg.addEventListener("keydown", (e) => { if (e.key === "Escape") e.preventDefault(); e.stopPropagation(); });
    dlg.addEventListener("click", (e) => { if (e.target.closest("[data-hide]")) { close(); o.hide(); } });
    dlg.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
    document.body.append(dlg);
    set(o);
    const tick = () => { if (!ended && o.tick) set(o.tick()); }, timer = setInterval(tick, 100);
    tick();
    dlg.showModal();
    return { set, finish, close };
  }

  return { bar, open, zoom, days, dayOf, shell, loading };
})();
