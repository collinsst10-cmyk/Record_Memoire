/**
 * 조안코안 › 도안 보기 (2026-11-29, PC 기준)
 * ---------------------------------------------------------
 *   JJ.knitPatterns        목록(views/knit.js 의 「도안 보기」 탭 안) + 도안 추가 · 수정 양식
 *   JJ.views.knitPattern   열람 화면(#/knit/pattern/아이디): 왼쪽 원본 뷰어 | 경계선 | 오른쪽 정리본 · 메모 · 완성 작품
 * 원본 파일 · 쪽 그리기 · 정리본 자료 · AI 는 JJ.knitDoc (knit-doc.js), 저장은 JJ.knit (knit.js)
 * AI 를 쓸 수 없어도 원본 열람 · 정리본 직접 작성 · 메모 · 단수는 그대로 동작
 */
(function () {
  const D = () => JJ.knit, K = () => JJ.knitDoc, UI = () => JJ.knitUI, P = () => JJ.knitParts;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const todayISO = () => JJ.date.toISO(JJ.date.today());
  const pagesOf = (files) => files.reduce((s, f) => s + (f.pages || 1), 0);
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");

  /* ========== 도안 추가 · 수정 양식 ========== */
  // o: { openDlg, openCats?, pattern?, files? }
  function openForm(o) {
    const x = o.pattern || {}, isNew = !o.pattern, memo0 = isNew ? "" : (D().memo(x.id) || {}).text || "";
    let saving = false, saved = false, checking = 0, changed = false, cat = x.catId || "", apart = null, named = !isNew;
    const items = (x.files || []).map((f) => ({ key: f.id, f }));
    const started = items.map((i) => i.key).join();
    const up = []; // 올린 파일 id (저장하지 않으면 정리)
    const chips = () => `<div class="sm-types" role="group" aria-label="작품 종류">${D().cats().map((c) => `<button class="sm-type" type="button" data-cat="${esc(c.id)}" aria-pressed="${cat === c.id}">${UI().dot(c)}${esc(c.name)}</button>`).join("")}</div>`;
    const d = o.openDlg(`<form class="sm-box" novalidate>${UI().head(isNew ? "도안 추가" : "도안 수정")}
      <div class="sm-body kn-form kp-form">
        <div><span class="sm-lab kn-h">도안 파일 <em class="kn-req">필수</em></span>
          <ol class="kp-files" data-files></ol>
          <label class="kp-drop" data-drop><input type="file" multiple accept="${JJ.knitM.ios ? "application/pdf,image/*" : ".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif"}" aria-label="도안 파일 추가"><span>${JJ.knitM.touch() ? "눌러서 파일 · 사진 고르기" : "파일 선택 또는 끌어 놓기"}</span><small>PDF · JPG · PNG · WEBP, 파일마다 100MB 까지</small></label>
          <p class="sm-note" data-fnote role="status"></p>
          <div class="sm-f" data-apart hidden></div>
          <div class="sm-f kp-cov" data-cov hidden></div>
          <div class="sm-f" data-smpbox hidden><span class="sm-lab kn-lab">예시 사진</span><div class="kn-ups" data-smp></div></div>
        </div>
        <div>
          <div class="sm-f" data-namebox><label class="sm-lab kn-lab" for="kp-name">도안명 <em class="kn-req">필수</em></label><input class="sm-in" id="kp-name" name="name" maxlength="100" value="${esc(x.name)}" autocomplete="off"></div>
          <div class="sm-f"><div class="sm-row"><span class="sm-lab kn-lab">작품 종류 <em class="kn-req">필수</em></span>${o.openCats ? '<button class="kn-link" type="button" data-cats>종류 관리</button>' : ""}</div><div data-chips>${chips()}</div></div>
          <div class="kn-two"><div class="sm-f"><label class="sm-lab" for="kp-src">출처</label><input class="sm-in" id="kp-src" name="source" maxlength="300" value="${esc(x.source)}" placeholder="책 이름 · 작가 · 링크" autocomplete="off"></div>
            <div class="sm-f"><label class="sm-lab" for="kp-date">등록일</label><input class="sm-in" id="kp-date" name="date" type="date" max="${todayISO()}" value="${esc(x.date || todayISO())}"></div></div>
          <div class="sm-f kn-gap"><label class="sm-lab kn-h" for="kp-memo">메모</label><textarea class="sm-in kn-text" id="kp-memo" name="memo" maxlength="4000">${esc(memo0)}</textarea></div>
        </div>
      </div>
      <div class="sm-foot">
        <div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">저장</button></div></div></form>`, {
      cls: "kn-dlg--wide",
      dirty: () => changed || smp.changed() || snap() !== first,
      saving: () => saving,
      onClose: () => { freeCov(); resetDoc(); pageTurn++; if (!saved && up.length) K().discard(up); smp.free(); if (!saved) smp.cancel(); },
      onData: () => { if (cat && !D().cats().some((c) => c.id === cat)) cat = ""; form.querySelector("[data-chips]").innerHTML = chips(); },
    });
    const form = d.dlg.querySelector("form"), f = form.elements, $ = (s) => form.querySelector(s), box = $("[data-files]"), note = $("[data-fnote]");
    const snap = () => [f.name.value, cat, f.source.value, f.date.value, f.memo.value].join("\n");
    const first = snap();
    const smp = UI().photoPicker($("[data-smp]"), { photos: x.samples || [] }, () => {}, { plain: true });
    ["change", "dragstart", "dragover", "dragleave", "drop", "dragend"].forEach((n) => $("[data-smpbox]").addEventListener(n, (e) => { if (n === "dragover" || n === "drop") e.preventDefault(); e.stopPropagation(); })); // 도안 파일 칸과 섞이지 않게

    /* 대표 사진: 첫 쪽(기본) · 직접 등록 · 특정 쪽 */
    let cov = { kind: x.cover ? "keep" : "none" }, pageOpen = false, pageDoc = null, pageTurn = 0;
    const freeCov = () => { if (cov.kind === "photo") URL.revokeObjectURL(cov.url); };
    function paintCov() {
      const el = $("[data-cov]"), one = items[0];
      el.hidden = $("[data-smpbox]").hidden = !one || splitOn();
      if (el.hidden) { el.innerHTML = ""; return; }
      const src = cov.kind === "keep" ? UI().img(x.cover, "대표 사진") : cov.kind === "box" ? UI().img(cov.ref, "대표 사진") : cov.url ? `<img src="${esc(cov.url)}" alt="대표 사진">` : one.n ? `<img src="${esc(one.n.thumb)}" alt="첫 쪽">` : x.thumb && x.files[0] && one.key === x.files[0].id ? UI().img(x.thumb, "첫 쪽") : "";
      const name = cov.kind === "none" ? "첫 쪽 (기본)" : cov.kind === "page" ? `${cov.page}쪽` : cov.kind === "keep" ? (x.cover.kind === "page" ? `${x.cover.page}쪽` : "등록한 사진") : cov.kind === "box" ? "저장된 사진" : "등록한 사진";
      el.innerHTML = `<span class="sm-lab kn-lab">대표 사진</span><div class="kp-cov__in"><span class="kp-cov__pic">${src}</span><div><p>${name}</p>
        <div class="kp-cov__acts"><label class="kn-link kn-file"><input type="file" accept="${JJ.knitM.accept}" data-covfile aria-label="대표 사진 등록"><span>${JJ.knitM.touch() ? "사진 선택 · 촬영" : "PC에서 선택"}</span></label><button class="kn-link" type="button" data-covbox>저장된 사진</button><button class="kn-link" type="button" data-covpage aria-expanded="${pageOpen}">쪽 고르기</button>${cov.kind === "none" ? "" : '<button class="kn-link" type="button" data-covoff>첫 쪽으로</button>'}</div>
        ${pageOpen ? `<div class="kp-cov__page"><button class="sm-btn" type="button" data-covstep="-1" aria-label="이전 쪽">이전</button><input class="sm-in" data-covno inputmode="numeric" value="${cov.page || 1}" aria-label="쪽 번호"> / ${pagesOf(items.map((i) => i.f || i.n))}<button class="sm-btn" type="button" data-covstep="1" aria-label="다음 쪽">다음</button></div>` : ""}</div></div>`;
      JJ.cloud.hydrate(el);
    }
    async function pickPage(n) {
      const total = pagesOf(items.map((i) => i.f || i.n)), my = ++pageTurn;
      n = Math.min(Math.max(1, n || 1), total);
      const pic = $(".kp-cov__pic");
      if (pic) pic.setAttribute("aria-busy", "true");
      try {
        if (!pageDoc) pageDoc = K().open({ files: items.map((i) => i.f || { id: i.key, type: i.n.type, pages: i.n.pages, size: i.n.size, blob: i.n.file }) });
        const url = await pageDoc.image(n, 1100);
        if (my !== pageTurn || !d.dlg.isConnected) return;
        freeCov();
        cov = { kind: "page", page: n, url };
        changed = true;
        const had = document.activeElement && document.activeElement.dataset.covstep;
        paintCov();
        if (had) $(`[data-covstep="${had}"]`).focus();
      } catch (e) { if (my === pageTurn && d.dlg.isConnected) P().notice("쪽을 불러오지 못했어요.", e.message); }
    }
    const resetDoc = () => { if (pageDoc) { pageDoc.close(); pageDoc = null; } }; // 파일 구성이 바뀌면 다시 엶
    async function saveCover() {
      if (cov.kind === "keep") return x.cover;
      if (cov.kind === "none") return null;
      if (cov.kind === "box") { if (!JJ.photoBox.alive(cov.ref)) throw new Error("고른 대표 사진이 보관함에서 삭제되었어요. 다시 골라 주세요."); return { ...cov.ref, kind: "photo" }; }
      if (cov.kind === "page") { const t = await K().uploadThumb(cov.url); up.push(t.id); return { ...t, kind: "page", page: cov.page }; }
      if (JJ.cloud.enabled) { const ph = await JJ.cloud.uploadPhoto(cov.file, 720); up.push(ph.id); if (ph.thumb) up.push(ph.thumb); return { id: ph.id, thumb: ph.thumb || "", kind: "photo" }; }
      const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error("사진을 읽지 못했어요.")); r.readAsDataURL(cov.file); });
      return { ...(await K().uploadThumb(data)), kind: "photo" };
    }
    const splitOn = () => isNew && items.length > 1 && (apart == null ? items.some((i) => i.n && i.n.type === "application/pdf") : apart);
    function paint() {
      JJ.motion.swap(box, () => {
        box.innerHTML = items.map((i, at) => { const m = i.f || i.n; return `<li data-key="${esc(i.key)}" draggable="true"><span class="kp-files__no">${at + 1}</span><span class="kp-files__name">${esc(m.name)}</span><small>${m.pages || 1}쪽</small>
          ${items.length > 1 ? `<button type="button" data-mv="-1" aria-label="앞으로"${at ? "" : " disabled"}>앞</button><button type="button" data-mv="1" aria-label="뒤로"${at < items.length - 1 ? "" : " disabled"}>뒤</button>` : ""}<button type="button" data-rm aria-label="${esc(m.name)} 빼기">빼기</button></li>`; }).join("");
      });
      const ap = $("[data-apart]"), on = splitOn();
      ap.hidden = !(isNew && items.length > 1);
      ap.innerHTML = ap.hidden ? "" : `<span class="sm-lab">파일 ${items.length}개</span><div class="sm-types"><button class="sm-type" type="button" data-ap="0" aria-pressed="${!on}">하나의 도안으로</button><button class="sm-type" type="button" data-ap="1" aria-pressed="${on}">파일마다 따로</button></div>`;
      $("[data-namebox]").hidden = on;
      if (!named && items.length) f.name.value = K().baseName((items[0].f || items[0].n).name);
      resetDoc();
      paintCov();
      const total = pagesOf(items.map((i) => i.f || i.n));
      note.textContent = checking ? "파일을 확인하고 있어요." : items.length ? `모두 ${total}쪽${!isNew && D().note(x.id) && items.map((i) => i.key).join() !== started ? " · 쪽 순서가 바뀌면 정리본의 쪽 연결이 어긋날 수 있어요." : ""}` : "";
    }
    async function add(files) {
      const bad = [];
      for (const file of [...files]) {
        if (items.length + checking >= K().MAX_FILES) { bad.push(`파일은 ${K().MAX_FILES}개까지 올릴 수 있어요.`); break; }
        checking++; changed = true; paint();
        try { const n = await K().prepare(file); items.push({ key: D().newId("new"), n }); } catch (e) { bad.push(e.message); }
        checking--;
        if (!d.dlg.isConnected) return;
        paint();
      }
      if (bad.length) P().badFile(bad.slice(0, 2).join(" "));
    }
    form.addEventListener("change", async (e) => {
      if ("covfile" in e.target.dataset) { if (!e.target.files[0]) return; const got = await JJ.knitM.normalize([e.target.files[0]]), file = got.ok[0]; if (!d.dlg.isConnected) return; if (!file) { P().badFile(got.bad); return; } freeCov(); pageTurn++; cov = { kind: "photo", file, url: URL.createObjectURL(file) }; pageOpen = false; changed = true; paintCov(); return; }
      if ("covno" in e.target.dataset) { pickPage(Number(e.target.value.replace(/\D/g, ""))); return; }
      if (e.target.type === "file") { const fs = [...e.target.files]; e.target.value = ""; add(fs); } });
    f.name.addEventListener("input", () => { named = true; });
    form.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if (s.cat) { cat = s.cat; form.querySelectorAll("[data-cat]").forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.cat === cat))); }
      else if ("cats" in s) o.openCats();
      else if ("covbox" in s) JJ.photoPick.open({ one: true }).then((xs) => { if (!xs.length || !d.dlg.isConnected) return; freeCov(); pageTurn++; cov = { kind: "box", ref: xs[0] }; pageOpen = false; changed = true; paintCov(); });
      else if ("covpage" in s) { pageOpen = !pageOpen; paintCov(); if (pageOpen) pickPage(cov.page || (x.cover && x.cover.page) || 1); }
      else if (s.covstep) pickPage((cov.page || 1) + Number(s.covstep));
      else if ("covoff" in s) { freeCov(); pageTurn++; cov = { kind: "none" }; pageOpen = false; changed = true; paintCov(); }
      else if (s.ap) { apart = s.ap === "1"; paint(); }
      else if (s.mv || "rm" in s) {
        const key = b.closest("[data-key]").dataset.key, i = items.findIndex((y) => y.key === key);
        if (s.mv) items.splice(i + Number(s.mv), 0, items.splice(i, 1)[0]); else items.splice(i, 1);
        changed = true; paint();
        const li = box.querySelector(`[data-key="${CSS.escape(key)}"]`), n = li && (li.querySelector(`[data-mv="${s.mv}"]:not(:disabled)`) || li.querySelector("button:not(:disabled)"));
        if (n) n.focus();
      }
    });
    /* 파일 끌어 놓기 · 순서 끌기 */
    let drag = null;
    form.addEventListener("dragstart", (e) => { const li = e.target.closest("[data-key]"); if (!li) return; drag = li; li.classList.add("is-drag"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); });
    form.addEventListener("dragover", (e) => {
      if (!drag) { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); $("[data-drop]").classList.add("is-over"); } return; }
      e.preventDefault();
      const li = e.target.closest("[data-key]");
      if (!li || li === drag) return;
      const all = [...box.children], r = li.getBoundingClientRect(), down = all.indexOf(drag) < all.indexOf(li);
      if (down ? e.clientY < r.top + r.height / 3 : e.clientY > r.bottom - r.height / 3) return;
      JJ.motion.swap(box, () => box.insertBefore(drag, down ? li.nextSibling : li));
    });
    form.addEventListener("dragleave", (e) => { if (!form.contains(e.relatedTarget)) $("[data-drop]").classList.remove("is-over"); });
    form.addEventListener("drop", (e) => { e.preventDefault(); $("[data-drop]").classList.remove("is-over"); if (!drag && e.dataTransfer.files.length) add([...e.dataTransfer.files]); });
    form.addEventListener("dragend", () => {
      if (!drag) return;
      drag = null;
      const order = [...box.children].map((l) => l.dataset.key);
      if (order.join() !== items.map((i) => i.key).join()) changed = true;
      items.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
      paint();
    });
    paint();
    if (o.files) add(o.files); else if (isNew && !JJ.knitM.touch()) f.name.focus();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (saving) return;
      d.ask();
      if (checking) return P().notice("파일을 확인하고 있어요.", "파일 확인이 끝난 뒤 저장해 주세요.");
      if (!items.length) return P().notice("도안 파일이 필요해요.", "도안 파일을 한 개 이상 등록해 주세요.", $("input[type=file]"));
      if (!splitOn() && !f.name.value.trim()) return P().notice("도안명이 필요해요.", "도안명을 입력해 주세요.", f.name);
      if (!cat) return P().notice("작품 종류를 골라 주세요.", "도안에 맞는 종류를 선택해 주세요.", $("[data-cat]"));
      if (f.date.value > todayISO() || !/^\d{4}-\d{2}-\d{2}$/.test(f.date.value)) return P().notice("날짜를 확인해 주세요.", "등록일은 오늘까지 고를 수 있어요.", f.date);
      let uploading = true;
      saving = true;
      const btn = $(".sm-btn--save");
      btn.disabled = true;
      try {
        const fresh = items.filter((i) => i.n && !i.f).length;
        let n = 0;
        for (const i of items) {
          if (i.f) continue;
          btn.textContent = `올리는 중 ${++n}/${fresh}`;
          const at = `올리는 중 ${n}/${fresh}`;
          i.f = await K().upload(i.n, (pct) => { btn.textContent = `${at} · ${pct}%`; }, (made) => up.push(made));
        }
        uploading = false;
        btn.textContent = "저장하는 중";
        const base = { catId: cat, source: f.source.value.trim(), date: f.date.value }, memo = f.memo.value.trim(), ops = [];
        const groups = splitOn() ? items.map((i) => [i]) : [items];
        let last = "";
        for (const g of groups) {
          const files = g.map((i) => i.f), id = isNew ? D().newId("pt") : x.id;
          let thumb = x.thumb;
          if (isNew || !thumb || files[0].id !== (x.files[0] || {}).id) { thumb = await K().uploadThumb(g[0].n ? g[0].n.thumb : await K().thumbOf(files[0])); up.push(thumb.id); }
          const item = { id, name: groups.length > 1 ? K().baseName(files[0].name) || "도안" : f.name.value.trim(), ...base, files, pages: pagesOf(files), thumb };
          if (groups.length === 1) { item.cover = await saveCover(); item.samples = (await smp.upload((t) => { btn.textContent = t; })).photos; }
          if (isNew) item.createdAt = new Date().toISOString();
          if (!isNew && !D().pattern(id)) throw new Error("이미 삭제된 도안이에요.");
          ops.push({ coll: "patterns", item, edit: !isNew });
          if (memo !== memo0) ops.push({ coll: "memos", item: { id, patternId: id, text: memo } });
          last = id;
        }
        D().send(ops);
        saved = true;
        smp.used((ops[0].item.samples) || []);
        if (!isNew) { const now = new Set(items.map((i) => i.f.id)); const gone = x.files.filter((y) => !now.has(y.id)); K().forget(gone, x.id); }
        d.close(true);
        JJ.toast(isNew ? (groups.length > 1 ? `도안 ${groups.length}개를 추가했어요.` : "도안을 추가했어요.") : "도안을 저장했어요.");
        if (o.onSaved) o.onSaved(last);
      } catch (z) { P().failed(z, uploading ? "file" : ""); } finally { saving = false; btn.disabled = false; btn.textContent = "저장"; }
    });
  }

  /* ========== 목록 ========== */
  const filter = { q: "", cat: "" };
  const dd = (text, on) => `<button class="kn-dd${on ? " is-set" : ""}" type="button" data-pcat aria-haspopup="listbox" aria-expanded="false" aria-label="작품 종류"><span>${esc(text)}</span></button>`;
  const catKey = (p) => D().cat(p.catId).id || "none";
  function catOptions() {
    const used = new Set(D().patterns().map(catKey));
    return [...D().cats().map((c) => [c.id, c]), ...(used.has("none") ? [["none", D().cat("")]] : [])];
  }
  const catText = () => { const c = catOptions().find(([k]) => k === filter.cat); if (!c) filter.cat = ""; return c ? c[1].name : "전체 종류"; };
  function card(p) {
    return `<li class="kn-item" data-flip="${esc(p.id)}"><a class="kn-card kp-card" href="#/knit/pattern/${esc(p.id)}">
      <span class="kn-pic">${UI().img(JJ.knitParts.patternCover(p), p.name)}</span>
      <span class="kn-card__name">${esc(p.name)}</span>
      <span class="kn-card__meta">${UI().catHtml(D().cat(p.catId))}<span>${p.pages || 1}쪽</span></span></a><button type="button" class="kn-link kp-manage" data-manage="${esc(p.id)}" aria-label="${esc(p.name)} 도안 관리">관리</button></li>`;
  }
  function list() {
    const q = filter.q.toLowerCase().replace(/\s+/g, ""), all = D().patterns();
    if (!all.length) return `<div class="kp-none"><p>아직 등록한 도안이 없어요.</p><small>${JJ.knitM.touch() ? "「도안 추가」를 눌러 PDF 나 사진을 올려 보세요." : "PDF 나 사진을 이 화면 어디에나 끌어 놓으면 바로 추가할 수 있어요."}</small></div>`;
    const xs = all.filter((p) => (!filter.cat || catKey(p) === filter.cat) && (!q || `${p.name}${p.source || ""}`.toLowerCase().replace(/\s+/g, "").includes(q)));
    return xs.length ? `<ul class="kn-grid" role="list">${xs.map(card).join("")}</ul>` : `<div class="kn-none"><p>찾는 도안이 없어요.</p><button class="kn-link" type="button" data-preset>조건 지우기</button></div>`;
  }
  /* 대시보드: 숫자 칸 · 이어서 뜨기 (저장하지 않고 도안 · 단수 기록에서 계산) */
  const goingOn = () => D().patterns().map((p) => ({ p, n: Number((D().mark(p.id) || {}).n) || 0, page: Number((D().mark(`${p.id}--${me()}`) || {}).page) || 0 })).filter((x) => x.n > 0 || x.page > 1);
  // 현황 한 장: 숫자 세 개를 한 줄로 (사용자 2026-12-08 「윗부분이 지면을 많이 차지」)
  function tiles() {
    const all = D().patterns(), going = goingOn().length, works = all.reduce((s, p) => s + D().worksOf(p.id).length, 0);
    return `<h2 class="kn-sr">현황</h2>
      <div class="kp-stat"><b>${all.length}</b><small>등록한 도안</small></div>
      <div class="kp-stat"><b>${going}</b><small>뜨는 중</small></div>
      <div class="kp-stat"><b>${works}</b><small>완성 작품 연결</small></div>`;
  }
  const TONES = ["sky", "butter", "sage", "beige"];
  // 이어서 뜨기: 제목 줄 없이 한 줄 띠(왼쪽 작은 이름표 + 가로로 넘기는 작은 카드). 없으면 띠를 숨김
  function side() {
    const xs = goingOn().slice(0, 8);
    if (!xs.length) return "";
    return `<span class="kp-resume__tag" aria-hidden="true">이어서<br>뜨기</span><div class="kp-resume__row">${xs.map((x, i) => `<a class="kp-go kp-go--${TONES[i % TONES.length]}" href="#/knit/pattern/${esc(x.p.id)}">
        <b>${esc(x.p.name)}</b><span class="kp-go__foot">${x.n ? `${x.n}단` : `${x.page}쪽`}<i aria-hidden="true">›</i></span></a>`).join("")}</div>`;
  }
  // 내 도안(조안이가 넣은 것) | AI 추천(knit-ai.js) — 목록 · 숫자를 섞지 않음 (사용자 요청 2026-12-22)
  const two = (part) => `<nav class="kp-two" aria-label="도안 목록 고르기"><a href="#/knit/patterns"${part === "ai" ? "" : ' class="is-on" aria-current="page"'}>내 도안<small>${D().patterns().length}</small></a><a href="#/knit/patterns/ai"${part === "ai" ? ' class="is-on" aria-current="page"' : ""}>AI 추천<small data-aicount>${JJ.knitAi.total() || ""}</small></a></nav>`;
  JJ.knitPatterns = {
    // 영역 두 개 (영역별 스크롤 — page-deck.js): ① 한눈에(숫자 칸 · 이어서 뜨기 · 바로 하기) ② 도안 목록(검색 + 작은 카드, 넘치면 영역 안에서만 스크롤)
    // 영역 하나(영역별 스크롤 — page-deck.js): 현황 50% | 도안 추가 50% → 이어서 뜨기 띠 → 도안 목록(남는 높이, 넘치면 그 안에서만 스크롤)
    html: (part) => `<h1 class="kn-sr">도안 보기</h1>
      <div class="kp-dash">
      <section class="pg-sec pg-sec--fill kp-pg" data-pg-sec="도안 보기">
        ${part === "ai" ? `${JJ.knitAi.html(two(part))}
      </section></div>` : `${two(part)}
        <div class="kp-head2">
          <div class="kp-stats" data-ptiles>${tiles()}</div>
          <div class="kp-addbox">
            <button class="kp-act kp-act--navy" type="button" data-padd><b>+ 도안 추가</b><small>PDF · 사진 · 끌어 놓기</small></button>
          </div>
        </div>
        <section class="kp-resume" data-pside aria-label="이어서 뜨기">${side()}</section>
        <div class="kn-bar"><div class="kn-bar__l"><input class="kn-search" type="search" data-pq value="${esc(filter.q)}" placeholder="도안명 · 출처 검색" aria-label="도안 검색" maxlength="60" autocomplete="off"><span data-pcatbox>${dd(catText(), filter.cat)}</span></div></div>
        <div class="pg-fill kp-listbox" data-plist>${list()}</div>
      </section></div>`}`,
    mount({ body, openDlg, openCats, redraw, part }) {
      if (part === "ai") return JJ.knitAi.mount({ body });
      const $ = (s) => body.querySelector(s);
      const draw = () => { $("[data-pcatbox]").innerHTML = dd(catText(), filter.cat); $("[data-ptiles]").innerHTML = tiles(); $("[data-pside]").innerHTML = side(); redraw($("[data-plist]"), list()); };
      const form = (files) => openForm({ openDlg, openCats, files });
      const onClick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if ("padd" in b.dataset) form();
        else if ("manage" in b.dataset) {
          const p = D().pattern(b.dataset.manage);
          if (!p) return;
          const { dlg, close } = openDlg(`<div class="sm-box">${UI().head("도안 관리")}
            <div class="sm-body"><p>${esc(p.name)}</p></div><div class="sm-foot"><div class="sm-acts">
            <button type="button" class="sm-btn" data-pedit>수정</button>
            <button type="button" class="sm-btn" data-pdelete>삭제</button></div></div></div>`, {});
          dlg.addEventListener("click", (event) => {
            const button = event.target.closest("button");
            if (!button) return;
            if (button.hasAttribute("data-pedit")) { const current = D().pattern(p.id); close(); if (current) openForm({ openDlg, openCats, pattern: current }); }
            else if (button.hasAttribute("data-pdelete")) {
              if (!button.dataset.confirm) { button.dataset.confirm = "1"; button.textContent = "한 번 더 눌러 삭제"; return; }
              const current = D().pattern(p.id);
              if (!current) { close(); return; }
              try { D().send([{ coll: "patterns", id: p.id, del: true }]); }
              catch (error) { JJ.toast(error.message); return; }
              K().forget(current.files, p.id); close(); JJ.toast("도안을 삭제했어요. 연결된 작품은 그대로예요.");
            }
          });
        }
        else if ("preset" in b.dataset) { filter.q = filter.cat = ""; $("[data-pq]").value = ""; draw(); }
        else if ("pcat" in b.dataset) JJ.overlay.menu(b, { items: [["", { name: "전체 종류" }], ...catOptions()].map(([k, c]) => ({ value: k, on: k === filter.cat, html: `${k ? UI().dot(c) : ""}<span>${esc(c.name)}</span><em></em>` })), onPick: (v) => { filter.cat = v; draw(); } });
      };
      const onPick = (e) => { if (!e.target.matches("[data-qcount]") || !e.target.files[0]) return; const f = e.target.files[0]; e.target.value = ""; JJ.knitCount.openFile(f); }; // 저장하지 않고 사진 한 장으로 바로 세기
      const onInput = (e) => { if (e.target.matches("[data-pq]")) { filter.q = e.target.value; redraw($("[data-plist]"), list()); } };
      // 화면 어디에나 끌어 놓기 (팝업이 열려 있으면 팝업이 받음)
      const isFiles = (e) => [...e.dataTransfer.types].includes("Files") && !document.querySelector("dialog[open]");
      const veil = document.createElement("div");
      veil.className = "kp-veil"; veil.innerHTML = "<p>여기에 놓으면 도안으로 추가해요</p>"; veil.hidden = true;
      document.body.append(veil);
      const over = (e) => { if (!isFiles(e)) return; e.preventDefault(); veil.hidden = false; };
      const leave = (e) => { if (!e.relatedTarget) veil.hidden = true; };
      const drop = (e) => { if (!isFiles(e)) return; e.preventDefault(); veil.hidden = true; if (e.dataTransfer.files.length) form([...e.dataTransfer.files]); };
      body.addEventListener("click", onClick);
      body.addEventListener("input", onInput);
      body.addEventListener("change", onPick);
      document.addEventListener("dragover", over); document.addEventListener("dragleave", leave); document.addEventListener("drop", drop);
      return { draw, free() { veil.remove(); document.removeEventListener("dragover", over); document.removeEventListener("dragleave", leave); document.removeEventListener("drop", drop); } };
    },
  };

  /* ========== 열람 화면 ========== */
  const me = () => { const u = JJ.cloud.user && JJ.cloud.user(), i = u && u.name ? JJ.config.people.findIndex((p) => p && u.name.includes(p)) : -1; return i >= 0 ? `p${i}` : "me"; };
  const editKey = (id) => `jj.knit.edit.${id}`;

  const pageBtns = (x) => `${x.p.length ? `<span class="kp-ps">${x.p.map((n) => `<button type="button" data-go="${n}" aria-label="원본 ${n}쪽 보기">p.${n}</button>`).join("")}</span>` : ""}${x.q ? `<span class="kp-q"${x.why ? ` title="${esc(x.why)}"` : ""}>원본 확인 필요</span>` : ""}`;
  const text = (t) => `<span class="kn-pre">${esc(t)}</span>`;
  function secHtml(s, xs) {
    if (s.kind === "kv") return `<dl class="kp-kv">${xs.map((x) => `<div><dt>${esc(x.k)}</dt><dd>${text(x.v)}${pageBtns(x)}</dd></div>`).join("")}</dl>`;
    if (s.kind === "abbr") return `<table class="kp-tb"><thead><tr><th>원본</th><th>명칭</th><th>뜨는 방법</th></tr></thead><tbody>${xs.map((x) => `<tr><td class="kp-sym">${text(x.sym)}</td><td>${text(x.ko)}</td><td>${x.how ? text(x.how) : ""}${pageBtns(x)}</td></tr>`).join("")}</tbody></table>`;
    if (s.kind === "rows") {
      let part = null;
      return `<table class="kp-tb kp-tb--rows"><thead><tr><th>단수</th><th>뜨개 방법</th><th>코 수</th></tr></thead><tbody>${xs.map((x) => `${x.part !== part && (part = x.part) ? `<tr class="kp-part"><th colspan="3">${esc(x.part)}</th></tr>` : ""}
        <tr><td>${text(x.row)}</td><td>${text(x.how)}${x.rep ? `<span class="kp-sub">반복 ${esc(x.rep)}</span>` : ""}${x.shape ? `<span class="kp-sub">늘림 · 줄임 ${esc(x.shape)}</span>` : ""}${x.raw ? `<span class="kp-raw">${esc(x.raw)}</span>` : ""}${pageBtns(x)}</td><td>${text(x.sts)}</td></tr>`).join("")}</tbody></table>`;
    }
    const li = xs.map((x) => `<li>${x.title ? `<b>${esc(x.title)}</b>` : ""}${x.text ? text(x.text) : ""}${pageBtns(x)}</li>`).join("");
    return s.k === "steps" ? `<ol class="kp-list kp-list--no">${li}</ol>` : `<ul class="kp-list">${li}</ul>${s.k === "charts" ? '<p class="kp-mini">차트는 글로 옮기지 않았어요. 쪽 번호를 눌러 원본 차트를 보세요.</p>' : ""}`;
  }
  function bodyHtml(b, memo) {
    let no = 0;
    const out = K().SECS.map((s) => { const xs = (b[s.k] || []).filter((x) => K().filled(s, x)); return xs.length ? `<section class="kp-sec"><h3>${++no}. ${s.t}</h3>${secHtml(s, xs)}</section>` : ""; }).join("");
    return out + (memo ? `<section class="kp-sec"><h3>${++no}. 사용자 메모</h3><p class="kn-pre kp-memotext">${esc(memo)}</p></section>` : "");
  }
  function editHtml(b) {
    return K().SECS.map((s) => `<section class="kp-sec kp-esec" data-sec="${s.k}"><h3>${s.t}</h3><div data-list>${(b[s.k] || []).map((x) => editRow(s, x)).join("")}</div><button class="kn-link" type="button" data-more="${s.k}">+ 추가</button></section>`).join("");
  }
  const editRow = (s, x) => `<div class="kp-er kp-er--${s.kind}" data-why="${esc(x.why || "")}">${s.f.map(([k, l]) => `<label><span>${l}</span><textarea rows="1" data-f="${k}" maxlength="4000">${esc(x[k])}</textarea></label>`).join("")}
    <div class="kp-er__end"><label class="kp-er__p"><span>원본 쪽</span><input data-f="p" value="${(x.p || []).join(", ")}" maxlength="60" placeholder="1, 2" autocomplete="off"></label><label class="kp-er__q"><input type="checkbox" data-f="q"${x.q ? " checked" : ""}>원본 확인 필요</label><button type="button" class="kn-link" data-cut>빼기</button></div></div>`;
  function readEdit(root, total) {
    const b = {};
    K().SECS.forEach((s) => {
      b[s.k] = [...root.querySelectorAll(`[data-sec="${s.k}"] .kp-er`)].map((r) => {
        const x = {};
        r.querySelectorAll("[data-f]").forEach((i) => { x[i.dataset.f] = i.type === "checkbox" ? i.checked : i.value; });
        x.p = String(x.p || "").split(/[^\d]+/).filter(Boolean).map(Number);
        if (x.q && r.dataset.why) x.why = r.dataset.why;
        return x;
      });
    });
    return K().tidy(b, total);
  }

  /* 열람 화면 아이콘 (선 아이콘 · currentColor) */
  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>', more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    grid: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>',
    pages: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    note: '<path d="M6 4h9l3 3v13H6z"/><path d="M9 10h6M9 13.5h6M9 17h4"/>', focus: '<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', prev: '<path d="M14.5 6l-6 6 6 6"/>', next: '<path d="M9.5 6l6 6-6 6"/>',
    rows: '<path d="M5 7h14M5 12h14M5 17h9"/>', play: '<path d="M8 5.5v13l10.5-6.5z"/>', pause: '<path d="M9 5.5v13M15 5.5v13"/>',
  };
  const ic = (k) => `<svg class="kp-ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

  function render(params) {
    const p = D().pattern(params.id);
    if (!p) return `<div class="container kn kp-gone"><p>도안을 찾을 수 없어요.</p><a class="kn-link" href="#/knit/patterns">도안 보기로 돌아가기</a></div>`;
    const m = D().mark(p.id);
    return `<div class="kp kp-reader kp-desk" data-kp>
      <header class="kp-toolbar" data-toolbar aria-label="도안 도구">
        <a class="kp-control kp-back" href="#/knit/patterns" aria-label="도안 목록으로">${ic("back")}</a>
        <h1 class="kp-name"><span data-name>${esc(p.name)}</span><small class="kp-sub" data-sub></small></h1>
        <div class="kp-won" data-wonlist hidden></div>
        <button type="button" class="kp-pill kp-pill--count kp-tool-count" data-count>${ic("play")}<span>뜨개질 시작</span></button>
        <button type="button" class="kp-control kp-more" data-acts aria-label="더보기" aria-controls="kp-actions" aria-expanded="false">${ic("more")}</button>
      </header>
      <div id="kp-actions" class="kp-actions" data-actions hidden>
        <button type="button" data-full>전체화면</button>
        <button type="button" data-wake aria-pressed="false" hidden>화면 켜짐 유지</button>
        <button type="button" data-down>원본 내려받기</button><button type="button" data-zero>단수 초기화</button>
      </div>
      <div class="kp-body">
        <nav class="kp-tools-rail" aria-label="보기 도구">
          <div class="kp-rgrp">
            <button type="button" class="kp-rbtn" data-railbtn aria-label="쪽 목록">${ic("pages")}<span>쪽</span></button>
            <button type="button" class="kp-rbtn" data-focus aria-label="집중 모드 — 도안만 크게">${ic("focus")}<span>집중</span></button>
          </div>
          <div class="kp-rgrp kp-rgrp--zoom">
            <button type="button" class="kp-rbtn" data-zoom="1" aria-label="확대">${ic("plus")}</button>
            <button type="button" class="kp-rbtn" data-zoom="-1" aria-label="축소">${ic("minus")}</button>
          </div>
        </nav>
        <section class="kp-reader-view" data-view aria-label="원본 도안">
          <div class="kp-stage" data-stage tabindex="0" aria-label="도안 내용. 집중 모드에서 Enter 키로 도구 표시"><div class="kp-paper" data-paper></div></div>
          <div class="kp-dock" role="toolbar" aria-label="쪽 넘기기" data-dock${(p.pages || 1) > 1 ? "" : " hidden"}>
            <button type="button" class="kp-dbtn" data-step="-1" aria-label="이전 쪽">${ic("prev")}</button>
            <label class="kp-number"><input data-page inputmode="numeric" maxlength="4" aria-label="쪽 번호"><span>/ <span data-total>${p.pages || 1}</span></span></label>
            <button type="button" class="kp-dbtn" data-step="1" aria-label="다음 쪽">${ic("next")}</button>
          </div>
        </section>
        <aside class="kp-side" aria-label="이 도안 기록">
          <div class="kp-tiles">
            <div class="kp-tile kp-tile--sky"><b data-pnow>1</b><small>/ <span data-ptotal>${p.pages || 1}</span>쪽</small></div>
            <div class="kp-tile kp-tile--sage"><b data-wcount>0</b><small>완성 작품</small></div>
          </div>
          <section class="kp-card2 kp-start" aria-label="뜨개질 시작">
            <h2>오늘의 뜨개질</h2>
            <p data-startsub></p>
            <div class="kt-now" data-tnow>
              <button type="button" class="kt-play" data-timer aria-pressed="false" aria-label="뜨개질 시간 재기">${ic("play")}</button>
              <b class="kt-now__clock" data-tclock>0:00:00</b>
              <button type="button" class="kt-log" data-tlog>시간 기록</button>
              <small class="kt-now__sub" data-tsub>오늘 뜬 시간</small>
            </div>
            <button type="button" class="kp-start__go" data-count>${ic("play")}<span data-startlbl>뜨개질 시작</span></button>
          </section>
          <section class="kp-card2 kp-card2--butter kp-row-count" aria-label="단수 카운터">
            <header><span class="kp-card2__ic">${ic("rows")}</span><h2>지금 뜨는 단</h2></header>
            <div class="kp-counter">
              <button type="button" class="kp-cbtn" data-cnt="-1" aria-label="한 단 빼기">${ic("minus")}</button>
              <input class="kp-number kp-counter__n" data-n inputmode="numeric" maxlength="5" value="${Number(m?.n) || 0}" aria-label="현재 단수">
              <button type="button" class="kp-cbtn kp-cbtn--main" data-cnt="1" aria-label="한 단 더하기">${ic("plus")}</button>
            </div>
          </section>
          <section class="kp-card2 kp-card2--beige kp-card2--memo">
            <header><span class="kp-card2__ic">${ic("note")}</span><h2>메모</h2></header>
            <p data-memoprev></p>
            <button type="button" class="kp-card2__go" data-fold>메모 쓰기</button>
          </section>
        </aside>
      </div>
      <dialog class="kp-dialog" data-pages-dialog aria-label="쪽 목록">
        <header><h2>쪽 목록</h2><button type="button" class="kp-control" data-close-pages aria-label="닫기">×</button></header>
        <nav class="kp-rail" data-rail aria-label="쪽 선택"></nav>
      </dialog>
      <dialog class="kp-dialog kt-dialog" data-time-dialog aria-label="뜨개질 시간">
        <header><h2>뜨개질 시간</h2><button type="button" class="kp-control" data-close-time aria-label="닫기">×</button></header>
        <div class="kt-body" data-tbody></div>
      </dialog>
      <dialog class="kp-dialog" data-notes-dialog aria-label="도안 메모 · 완성 작품">
        <header><div class="kp-tabs" role="tablist" aria-label="도안 기록"><button type="button" role="tab" data-tab="sum" aria-selected="false" hidden>정리본</button><button type="button" role="tab" data-tab="memo" aria-selected="true">메모</button><button type="button" role="tab" data-tab="works" aria-selected="false">완성 작품</button></div><button type="button" class="kp-control" data-close-notes aria-label="닫기">×</button></header>
        <div class="kp-pane" data-pane></div>
      </dialog></div>`;
  }

  function mount(root, params) {
    const area = root.querySelector("[data-kp]");
    if (!area) return null;
    const id = params.id, $ = (s) => area.querySelector(s), pat = () => D().pattern(id);
    const { openDlg, shutAll } = UI().dialogKit(root, () => alive);
    const fingerprint = (p) => JSON.stringify(p.files.map(K().fileVersion));
    let alive = true, doc = K().open(pat(), { reuse: true }), fileKey = fingerprint(pat());
    let countViewer;
    const deviceUser = K().account();
    const notesDialog = $("[data-notes-dialog]"), pagesDialog = $("[data-pages-dialog]");
    const viewRoot = document.documentElement;
    const theme = document.querySelector('meta[name="theme-color"]');
    const priorTheme = theme?.content;
    if (theme) theme.content = "#F6F1E4"; // 머리 줄 · 바탕(--kd-ground)과 같은 밝은 색 — 아이패드 상태 막대의 밝은 띠가 네이비 위에서 뿌옇게 보이던 문제(2026-12-08)
    viewRoot.classList.add("kp-viewing");

    /* ---------- 제목 줄 ---------- */
    function drawHead() {
      const p = pat(), src = p.source ? (safeUrl(p.source) ? `<a class="kn-link" href="${esc(p.source)}" target="_blank" rel="noopener">출처</a>` : esc(p.source)) : "";
      $("[data-name]").textContent = p.name;
      $("[data-sub]").innerHTML = [UI().catHtml(D().cat(p.catId)), `${p.pages || 1}쪽`, p.date ? JJ.date.dot(p.date) : "", src].filter(Boolean).join('<i class="kp-mid">·</i>');
    }
    drawHead();
    /* 오른쪽 패널 · 숫자 칸: 저장하지 않고 지금 값으로만 그림 */
    function paintSide() {
      const memo = (D().memo(id) || {}).text || "";
      $("[data-wcount]").textContent = D().worksOf(id).length;
      $("[data-memoprev]").textContent = memo ? (memo.length > 90 ? `${memo.slice(0, 90)}…` : memo) : "수정한 코 수나 주의할 점을 적어 두면 여기에 보여요.";
    }
    paintSide();
    /* 뜨개질 시작 카드: 지금 쪽 · 지금까지 뜬 단 (계산만) — 누르면 칸 세기(도안 보는 화면)로 */
    function paintStart() {
      const done = Number(nIn && nIn.value) || 0;
      $("[data-startsub]").textContent = `${page}쪽에서${done ? ` · ${done}단까지 떴어요` : " 시작해요"}`;
      $("[data-startlbl]").textContent = done ? "이어서 뜨기" : "뜨개질 시작";
    }
    let nIn = null;

    /* ---------- 뜨개질 시간 (knit-time.js) — 「뜨개질 시작」을 누르면 재기 시작, 이 화면을 나가면 멈춤 ---------- */
    const T = JJ.knitTime, timeDialog = $("[data-time-dialog]");
    let fixing = "";
    function paintTime() {
      const on = T.running(id), now = T.todayOf(id), all = T.total(id), btn = $("[data-timer]");
      $("[data-tclock]").textContent = T.clock(now);
      $("[data-tsub]").textContent = all < 1 && !on ? "뜨개질 시작을 누르면 시간을 재요" : `${on ? "재는 중" : "오늘"} · 이 도안 전체 ${T.text(all)}`;
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", on ? "뜨개질 시간 끝내기" : "뜨개질 시간 재기");
      btn.innerHTML = on ? "<span>끝</span>" : ic("play");
      $("[data-tnow]").classList.toggle("is-on", on);
    }
    // 시간 기록 창: 오늘 · 전체 · 완성 작품별 · 날짜별(고치기)
    function timeHtml() {
      const ds = T.days(id), top = Math.max(1, ...ds.map((d) => d.sec)), all = T.total(id), here = T.todayOf(id), every = T.todayAll();
      const ws = D().worksOf(id).map((w) => ({ w, s: T.ofWork(w) })).filter((x) => x.s);
      const tile = (b, t, cls) => `<div class="kt-tile${cls ? ` ${cls}` : ""}"><b>${b}</b><small>${t}</small></div>`;
      const row = (d) => fixing === d.date
        ? `<li class="kt-day is-fix"><span class="kt-day__d">${esc(JJ.date.monthDay(d.date, true))}</span>
            <span class="kt-fix"><label><input data-fixh inputmode="numeric" maxlength="2" value="${Math.floor(d.sec / 3600)}" aria-label="시간">시간</label><label><input data-fixm inputmode="numeric" maxlength="2" value="${Math.floor(d.sec / 60) % 60}" aria-label="분">분</label></span>
            <button type="button" class="kt-mini kt-mini--go" data-fixok="${d.date}">저장</button><button type="button" class="kt-mini" data-fixno>취소</button></li>`
        : `<li class="kt-day"><span class="kt-day__d">${esc(JJ.date.monthDay(d.date, true))}${d.date === D().today() ? " <em>오늘</em>" : ""}</span>
            <span class="kt-bar"><i style="width:${Math.max(4, Math.round((d.sec / top) * 100))}%"></i></span><b>${T.text(d.sec)}</b>
            <button type="button" class="kt-mini" data-fix="${d.date}" aria-label="${esc(JJ.date.monthDay(d.date))} 시간 고치기">고치기</button></li>`;
      return `<div class="kt-tiles">${tile(T.text(here), "오늘 이 도안")}${tile(T.text(every), "오늘 모든 도안")}${tile(T.text(all), `이 도안 전체${ds.length ? ` · ${ds.length}일` : ""}`, "kt-tile--main")}</div>
        ${ws.length ? `<section class="kt-sec"><h3>작품 완성까지</h3><ul class="kt-works">${ws.map((x) => `<li><span>${esc(x.w.name)}<small>${D().isWip(x.w) ? "만드는 중" : JJ.date.dot(x.w.date)}</small></span><b>${T.text(x.s)}</b></li>`).join("")}</ul></section>` : ""}
        <section class="kt-sec"><h3>날짜별</h3>${ds.length ? `<ul class="kt-days">${ds.map(row).join("")}</ul>` : `<p class="kt-empty">아직 잰 시간이 없어요. 「뜨개질 시작」을 누르면 이 도안을 보는 동안 시간을 재요.</p>`}</section>
        <p class="kt-note">「끝」을 누를 때까지 화면을 끄거나 앱을 닫아도 계속 재요. 깜빡 켜 둔 날은 「고치기」로 바로잡아 주세요.</p>`;
    }
    const drawTime = () => { if (timeDialog.open) $("[data-tbody]").innerHTML = timeHtml(); };
    let lastSec = -1;
    const unTime = T.watch((info) => {
      if (!alive) return;
      paintTime();
      const s = Math.floor(T.todayOf(id) / 60); // 기록 창은 1분마다만 다시 그림(고치는 중이면 그대로)
      if (s !== lastSec && !fixing) { lastSec = s; drawTime(); }
    });
    paintTime();

    /* ---------- 원본 뷰어 ---------- */
    const stage = $("[data-stage]"), paper = $("[data-paper]"), pageIn = $("[data-page]"), rail = $("[data-rail]");
    const markId = `${id}--${me()}`;
    const M = JJ.knitM;
    const VIEW = `jj.knit.position.${JSON.stringify([deviceUser, id])}`;
    const savedView = () => { try { return JSON.parse(localStorage.getItem(VIEW) || localStorage.getItem(`jj.knit.view.${id}`) || "null"); } catch (e) { return null; } };
    const prior = savedView();
    const legacyFile = prior?.legacyFile || prior?.file || fileKey;
    const cloudPage = Number(D().mark(markId)?.page) || 1;
    const usablePrior = prior && (prior.file === fileKey || !prior.file && prior.page === cloudPage);
    let page = Math.max(1, Math.min(doc.pages, usablePrior ? Number(prior.page) || cloudPage : cloudPage));
    let zoom = usablePrior && prior.z >= .4 && prior.z <= 5 ? prior.z : 1;
    let back0 = usablePrior ? prior : null, turn = 0, stopDraw = null, pinch = null, savedPage = cloudPage, pageT = 0, viewT = 0;
    let paintKey = "", shownPage = 0, prefetchT = 0, stopWarm = null, lastPosition = null;
    const ready = new Map();
    const free = (c) => { if (c) c.width = c.height = 0; };
    const stopPrefetch = () => { clearTimeout(prefetchT); if (stopWarm) { stopWarm(); stopWarm = null; } };
    const clearReady = () => { stopPrefetch(); ready.forEach(free); ready.clear(); };
    const flushPage = () => { clearTimeout(pageT); if (page !== savedPage && pat()) { try { D().send([{ coll: "marks", item: { id: markId, patternId: id, page } }]); savedPage = page; } catch (e) {} } };
    const readPosition = () => ({
      x: stage.scrollLeft / Math.max(1, stage.scrollWidth - stage.clientWidth),
      y: stage.scrollTop / Math.max(1, stage.scrollHeight - stage.clientHeight)
    });
    const restorePosition = (position) => {
      stage.scrollLeft = (Number(position.x) || 0) * (position.file ? stage.scrollWidth - stage.clientWidth : stage.scrollWidth);
      stage.scrollTop = (Number(position.y) || 0) * (position.file ? stage.scrollHeight - stage.clientHeight : stage.scrollHeight);
    };
    const writeView = () => {
      clearTimeout(viewT);
      if (!alive) return;
      if (shownPage !== page && back0) return;
      const position = shownPage === page ? readPosition() : { x: 0, y: 0 };
      try { localStorage.setItem(VIEW, JSON.stringify({ file: fileKey, legacyFile, page, z: zoom, ...position })); } catch (e) {}
    };
    const keepView = () => { if (alive) { clearTimeout(viewT); viewT = setTimeout(writeView, 250); } };
    const trackPosition = () => {
      if (shownPage === page) lastPosition = { ...readPosition(), file: fileKey };
      keepView();
    };
    stage.addEventListener("scroll", trackPosition, { passive: true });
    const bitmapWidth = () => Math.round(cssWidth() * Math.min(2, window.devicePixelRatio || 1));
    const cssWidth = () => Math.max(100, (stage.clientWidth - 4) * zoom);
    const renderKey = (p, w) => `${p}:${w}`;
    function prepareNearby(my, w, at = page) {
      if (document.hidden) return;
      prefetchT = setTimeout(async () => {
        for (const num of [at + 1, at - 1]) {
          if (!alive || my !== turn || num < 1 || num > doc.pages) continue;
          const key = renderKey(num, w);
          if (ready.has(key)) continue;
          const source = doc;
          let canvas;
          try {
            const ratio = await source.prepare(num, at);
            if (!ratio || my !== turn || !alive || w * w * ratio > 4200000) continue;
            canvas = await source.draw(num, w, (stop) => { if (my === turn && alive) stopWarm = stop; else stop(); }, false);
            if (my === turn) stopWarm = null;
            if (my === turn && alive && !ready.has(key)) ready.set(key, canvas);
            else free(canvas);
          } catch (e) { free(canvas); }
        }
      }, 80);
    }
    async function drawPage(force = false, preserve = null) {
      const at = page, w = bitmapWidth(), key = renderKey(at, w);
      if (!force && paintKey === key) return;
      paintKey = key;
      const my = ++turn, source = doc;
      stopPrefetch();
      if (stopDraw) { stopDraw(); stopDraw = null; }
      pageIn.value = at;
      $("[data-total]").textContent = $("[data-ptotal]").textContent = doc.pages;
      $("[data-dock]").hidden = doc.pages <= 1; // 한 쪽짜리 도안은 넘길 쪽이 없음
      $("[data-pnow]").textContent = at;
      paintStart(); paintWon();
      $('[data-step="-1"]').disabled = at <= 1; $('[data-step="1"]').disabled = at >= doc.pages;
      rail.querySelector("[aria-current]")?.removeAttribute("aria-current");
      rail.querySelector(`[data-thumb="${at}"]`)?.setAttribute("aria-current", "page");
      const old = paper.querySelector("canvas");
      if (!old || shownPage !== at) {
        if (old) free(old);
        paper.innerHTML = '<p class="kp-wait" role="status">원본을 불러오고 있어요.</p>';
      }
      paper.setAttribute("aria-busy", "true");
      try {
        let c = ready.get(key);
        if (c) ready.delete(key);
        else c = await source.draw(at, w, (stop) => { if (my === turn && alive) stopDraw = stop; else stop(); });
        if (my !== turn || !alive) { free(c); return; }
        stopDraw = null;
        const position = back0 || preserve || (shownPage === at ? { ...readPosition(), file: fileKey } : null);
        c.style.width = `${cssWidth()}px`;
        c.setAttribute("role", "img"); c.setAttribute("aria-label", `원본 ${at}쪽`);
        paper.replaceChildren(c); free(old);
        shownPage = at;
        if (position) restorePosition(position);
        lastPosition = { ...readPosition(), file: fileKey };
        back0 = null;
        for (const [candidate, image] of ready) {
          if (candidate !== renderKey(at - 1, w) && candidate !== renderKey(at + 1, w)) { free(image); ready.delete(candidate); }
        }
        keepView();
        prepareNearby(my, w, at);
      } catch (e) {
        if (my !== turn || !alive || e?.name === "RenderingCancelledException") return;
        paintKey = "";
        free(old);
        paper.innerHTML = `<div class="kp-wait" role="alert"><p>${esc(e.message || "원본을 그리지 못했어요.")}</p><button class="kn-btn" type="button" data-retry>다시 시도</button></div>`;
      } finally { if (my === turn) paper.removeAttribute("aria-busy"); }
    }
    // 머리 줄 「완성한 파트」: 칸 세기로 끝까지 뜬 쪽(제작 작업을 나눴으면 그 이름까지) — 이 기기 기록에서 계산만 (사용자 요청 2026-12-13)
    // 파트 그림 줄(사용자 2026-12-13): 쪽마다 작은 그림 — 아직은 흐리게, 칸 세기로 끝까지 뜨면 불이 켜짐. 누르면 그 쪽으로
    let strip = null, stripFor = "";
    // 쪽마다 칸 세기 기록 key — 예전 key(도안id.쪽)에만 기록이 있으면 그것을 읽음(칸 세기 창도 그렇게 열므로 파트 줄 · 도안 전체 진행률이 같게, 버그 수정 2026-12-14)
    const countKey = (at) => {
      const k = JSON.stringify([deviceUser, id, fileKey, at]), old = `${id}.${at}`;
      try { if (legacyFile === fileKey && !localStorage.getItem(`jj.knit.count.${k}`) && localStorage.getItem(`jj.knit.count.${old}`)) return old; } catch (e) {}
      return k;
    };
    const partsKey = () => JSON.stringify([deviceUser, id, fileKey]); // 파트로 고른 쪽(이 기기) — 사이즈별 쪽이 섞인 도안
    function paintWon() {
      const box = $("[data-wonlist]");
      if (!box || !JJ.knitCount?.partStrip) return;
      const forKey = `${fileKey}:${doc.pages}`;
      if (stripFor !== forKey) {
        strip?.stop(); stripFor = forKey;
        const mine = doc;
        strip = JJ.knitCount.partStrip({ pages: doc.pages, at: page, keyOf: countKey, partsKey: partsKey(), draw: (at, w) => mine.draw(at, w), tag: "button", ring: true }); // 머리 줄에는 진행 막대가 없어 고리로
        box.replaceChildren(strip.el);
      }
      box.hidden = false;
      strip.paint(page);
    }
    function go(n) {
      n = Math.max(1, Math.min(doc.pages, Math.round(n) || 1));
      if (n === page) { pageIn.value = page; return; }
      page = n; back0 = null;
      stage.scrollTop = 0;
      drawPage();
      keepView();
      clearTimeout(pageT);
      pageT = setTimeout(flushPage, 1200);
    }
    // cx · cy: 확대의 중심(화면 안 위치, 없으면 가운데)
    function setZoom(z, cx, cy, quick) {
      z = Math.min(5, Math.max(0.4, Math.round(z * 100) / 100));
      if (z === zoom) return;
      if (cx == null) { cx = stage.clientWidth / 2; cy = stage.clientHeight / 2; }
      const k = z / zoom, x = (stage.scrollLeft + cx) * k - cx, y = (stage.scrollTop + cy) * k - cy;
      zoom = z;
      const c = paper.querySelector("canvas"); // 선명한 그림이 준비되기 전에도 바로 커지고 작아지게
      if (c) { c.style.width = `${(stage.clientWidth - 4) * zoom}px`; stage.scrollLeft = x; stage.scrollTop = y; }
      if (!quick) drawPage();
      keepView();
    }
    // 쪽 목록을 펼친 동안 화면 가까이 있는 썸네일만 그림
    let seen = null;
    function closeRail() {
      seen?.disconnect(); seen = null;
      rail.querySelectorAll("canvas").forEach(free);
      rail.replaceChildren();
    }
    function drawRail() {
      closeRail();
      rail.innerHTML = Array.from({ length: doc.pages }, (_, i) => `<button type="button" data-thumb="${i + 1}"${i + 1 === page ? ' aria-current="page"' : ""}><span></span><small>${i + 1}</small></button>`).join("");
      const mine = doc;
      const visible = new Set(), queued = new Set();
      let running = 0;
      function loadThumbs() {
        while (pagesDialog.open && running < 2 && queued.size) {
          const target = queued.values().next().value;
          queued.delete(target);
          if (!target.isConnected || !visible.has(target) || target.querySelector("canvas")) continue;
          ++running;
          mine.draw(Number(target.dataset.thumb), 110).then((c) => {
            if (pagesDialog.open && target.isConnected && visible.has(target)) target.firstElementChild.replaceChildren(c);
            else free(c);
          }).catch(() => {}).finally(() => { --running; loadThumbs(); });
        }
      }
      seen = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) { visible.add(target); queued.add(target); }
          else {
            visible.delete(target); queued.delete(target);
            const canvas = target.querySelector("canvas");
            if (canvas) { free(canvas); canvas.remove(); }
          }
        }
        loadThumbs();
      }, { root: rail });
      rail.querySelectorAll("button").forEach((b) => seen.observe(b));
      rail.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
    }
    pagesDialog.addEventListener("close", closeRail);
    let resizeT;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { if (alive && stage.clientWidth > 0 && !pinch) drawPage(false, lastPosition); }, 120);
    });
    ro.observe(stage);
    stage.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
    // 두 손가락 확대 (한 손가락은 브라우저의 스크롤)
    const two = (t) => { const r = stage.getBoundingClientRect(); return { d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), x: (t[0].clientX + t[1].clientX) / 2 - r.left, y: (t[0].clientY + t[1].clientY) / 2 - r.top }; };
    stage.addEventListener("touchstart", (e) => { if (e.touches.length === 2) pinch = { ...two(e.touches), z: zoom }; }, { passive: true });
    stage.addEventListener("touchmove", (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const t = two(e.touches);
      setZoom((pinch.z * t.d) / Math.max(1, pinch.d), t.x, t.y, true);
      stage.scrollLeft += pinch.x - t.x; stage.scrollTop += pinch.y - t.y; // 손가락을 따라 옮김
      pinch.x = t.x; pinch.y = t.y;
    }, { passive: false });
    const endPinch = (e) => { if (pinch && e.touches.length < 2) { pinch = null; drawPage(); } };
    stage.addEventListener("touchend", endPinch);
    stage.addEventListener("touchcancel", endPinch);
    ["gesturestart", "gesturechange"].forEach((n) => stage.addEventListener(n, (e) => e.preventDefault())); // 사파리의 화면 전체 확대 막기
    // 확대했을 때 끌어서 옮기기 (마우스)
    stage.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button || e.target.closest("button") || (stage.scrollWidth <= stage.clientWidth && stage.scrollHeight <= stage.clientHeight)) return;
      if (e.offsetX > stage.clientWidth || e.offsetY > stage.clientHeight) return; // 스크롤 막대
      const x = e.clientX, y = e.clientY, l = stage.scrollLeft, t = stage.scrollTop;
      const move = (v) => { stage.classList.add("is-pan"); stage.scrollLeft = l - (v.clientX - x); stage.scrollTop = t - (v.clientY - y); };
      const end = () => { stage.classList.remove("is-pan"); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); };
      window.addEventListener("pointermove", move); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
    });

    /* ---------- 단수 카운터 ---------- */
    nIn = $("[data-n]");
    let n = Number((D().mark(id) || {}).n) || 0, savedN = n, nT = 0;
    const flushN = () => { clearTimeout(nT); if (n !== savedN && pat()) { try { D().send([{ coll: "marks", item: { id, patternId: id, n } }]); savedN = n; } catch (e) {} } };
    function setN(v) { n = Math.min(99999, Math.max(0, Math.floor(v) || 0)); nIn.value = n; paintStart(); clearTimeout(nT); nT = setTimeout(flushN, 600); }
    nIn.addEventListener("input", () => { const v = nIn.value.replace(/\D/g, ""); if (v !== nIn.value) nIn.value = v; n = Math.min(99999, Number(v) || 0); paintStart(); clearTimeout(nT); nT = setTimeout(flushN, 600); });
    nIn.addEventListener("blur", () => { setN(n); flushN(); });
    nIn.addEventListener("focus", () => nIn.select());

    /* ---------- 오른쪽: 정리본 · 메모 · 완성 작품 ---------- */
    const pane = $("[data-pane]");
    let tab = "memo", editing = false, editFirst = "", showDraft = false, askAi = null, run = null, memoT = 0;
    const note = () => D().note(id);
    const memoText = () => (D().memo(id) || {}).text || "";
    const when = (t) => (t ? JJ.date.dot(JJ.date.toISO(new Date(t))) : "");
    function status(nt) {
      const bits = [nt.model ? `AI 정리 · ${esc(nt.model)}` : "직접 작성", when(nt.at), nt.edited && nt.model ? "직접 고침" : ""].filter(Boolean).join(" · ");
      const img = (nt.imgPages || []).length ? `<p class="kp-mini">그림에서만 읽은 쪽: ${nt.imgPages.map((x) => `<button type="button" class="kn-link" data-go="${x}">p.${x}</button>`).join(" ")} — 숫자를 원본과 대조해 주세요.</p>` : "";
      return `<p class="kp-mini">${bits}</p>${img}${nt.partial ? `<p class="kp-mini kp-mini--warn">${esc(nt.partial)}</p>` : ""}`;
    }
    const aiBox = () => {
      if (run) return `<div class="kp-ai" role="status"><p data-say>${esc(run.text || "분석을 준비하고 있어요.")}</p><div class="kp-ai__acts"><button class="kn-btn" type="button" data-aistop>중단</button></div></div>`;
      if (!askAi) return "";
      if (askAi.wait) return `<div class="kp-ai" role="status"><p>AI 연결을 확인하고 있어요.</p></div>`;
      if (askAi.paste) return `<div class="kp-ai"><p>ChatGPT · Gemini 같은 AI 로 직접 만들어 넣기</p>
        <ol class="kp-how"><li><button class="kn-link" type="button" data-cprompt>지시문 복사</button> <button class="kn-link" type="button" data-down>원본 내려받기</button></li><li>AI 대화창에 원본 파일을 첨부하고 지시문을 붙여 넣어 보내기</li><li>AI 가 만든 결과를 모두 복사해 아래에 붙여 넣기 <label class="kn-link kp-load">파일로 넣기<input type="file" accept=".json,.txt" data-pfile></label></li></ol>
        <textarea class="kp-paste" data-paste aria-label="AI 결과" placeholder="{ 로 시작하는 결과를 붙여 넣으세요." spellcheck="false"></textarea>
        <p class="kp-mini">도안을 어느 AI 로 보낼지는 직접 고르는 거예요. 외부에 보내도 되는 도안인지 확인해 주세요.</p>
        <div class="kp-ai__acts"><span></span><button class="kn-btn" type="button" data-aino>취소</button><button class="kn-btn kn-btn--navy" type="button" data-adopt>정리본으로 넣기</button></div></div>`;
      if (!askAi.ready) return `<div class="kp-ai"><p>${esc(askAi.why)}</p>${askAi.nokey ? `<details class="kp-key"><summary>무료 키 등록하는 방법 (한 번만)</summary><ol class="kp-how"><li><a class="kn-link" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> 에서 「새 프로젝트」로 API 키 만들기 — 결제 계정은 연결하지 않기</li><li><a class="kn-link" href="https://script.google.com" target="_blank" rel="noopener">script.google.com</a> › Record JJ 서버 › 프로젝트 설정(톱니) › 스크립트 속성 추가</li><li>속성 이름 <code>GEMINI_API_KEY</code>, 값에 만든 키를 넣고 저장 — 새 배포는 필요 없어요</li></ol></details>` : ""}<p class="kp-mini">키 없이도 다른 AI 로 만든 결과를 붙여 넣거나 직접 쓸 수 있어요.</p><div class="kp-ai__acts"><button class="kn-btn kn-btn--navy" type="button" data-pastego>다른 AI 로 만들기</button><button class="kn-btn" type="button" data-aino>닫기</button></div></div>`;
      const end = Math.min(doc.pages, K().MAX_PAGES);
      return `<div class="kp-ai"><p>고른 쪽의 그림과 글자를 <b>Google Gemini</b>(${esc(askAi.model)} 무료 등급)로 보내 정리해요.</p>
        <p class="kp-mini">무료 등급에서는 Google 이 보낸 내용을 제품 개선에 쓸 수 있고 사람이 검토할 수도 있어요. 외부에 보내면 안 되는 도안이나 개인정보가 있으면 쓰지 마세요. 결과는 틀릴 수 있어 원본 확인이 필요해요.</p>
        <div class="kp-ai__acts"><label>분석할 쪽 <input data-from inputmode="numeric" value="1" maxlength="4" aria-label="처음 쪽"> ~ <input data-to inputmode="numeric" value="${end}" maxlength="4" aria-label="마지막 쪽"></label><span></span><button class="kn-btn" type="button" data-aino>취소</button><button class="kn-btn kn-btn--navy" type="button" data-airun>동의하고 만들기</button></div>
        <p class="kp-mini"><button class="kn-link" type="button" data-pastego>다른 AI 로 만든 결과 넣기</button> · 오늘 ${askAi.used}/${askAi.daily}회 사용 · 4쪽마다 1회 · 한 번에 ${K().MAX_PAGES}쪽까지</p></div>`;
    };
    function sumHtml() {
      const nt = note(), p = pat();
      if (editing) return "";
      if (!nt) return `${aiBox()}<div class="kp-blank"${askAi || run ? " hidden" : ""}><p>아직 정리본이 없어요.</p><div><button class="kn-btn kn-btn--navy" type="button" data-ai>AI 정리본 만들기</button><button class="kn-btn" type="button" data-pastego>AI 결과 붙여넣기</button><button class="kn-btn" type="button" data-write>직접 작성</button></div></div>${memoText() && !askAi && !run ? bodyHtml({}, memoText()) : ""}`;
      const draft = nt.draft && showDraft;
      const b = draft ? nt.draft.body : nt.body;
      return `<div class="kp-tools"><button type="button" data-write>수정</button><button type="button" data-copy>복사</button><button type="button" data-ai>다시 생성</button>${nt.prev ? '<button type="button" data-undo>이전 정리본으로</button>' : ""}</div>
        ${aiBox()}
        ${nt.draft ? `<div class="kp-ai"><p>새로 생성한 정리본이 있어요. 지금 정리본은 바꾸지 않았어요.</p><div class="kp-ai__acts"><button class="kn-btn" type="button" data-draft>${showDraft ? "지금 정리본 보기" : "새 정리본 보기"}</button><button class="kn-btn" type="button" data-dropdraft>버리기</button><button class="kn-btn kn-btn--navy" type="button" data-usedraft>새 정리본으로 바꾸기</button></div></div>` : ""}
        ${status(draft ? nt.draft : nt)}
        <article class="kp-sum">${bodyHtml(b, memoText()) || '<p class="kp-mini">내용이 없어요. 「수정」으로 채워 보세요.</p>'}</article>`;
    }
    const samplesHtml = () => { const xs = (pat() && pat().samples) || []; return xs.length ? `<section class="kp-smp"><h3>예시 사진</h3><div class="kn-thumbs">${xs.map((p, i) => `<button type="button" data-sample="${i}" aria-label="예시 사진 ${i + 1} 크게 보기">${UI().img(p, "")}</button>`).join("")}</div></section>` : ""; };
    const worksHtml = () => { const ws = D().worksOf(id); return ws.length ? `<ul class="kp-works" role="list">${ws.map((w) => { const c = (w.photos || []).find((x) => x.id === w.cover) || (w.photos || [])[0]; return `<li><button type="button" data-openwork="${esc(w.id)}"><span class="kn-pic">${UI().img(c, w.name)}</span><b>${esc(w.name)}</b><small>${JJ.date.dot(w.date)}</small></button></li>`; }).join("")}</ul>` : '<div class="kp-blank"><p>이 도안으로 완성한 작품이 아직 없어요.</p><small>작품 기록에서 작품을 추가하거나 수정할 때 이 도안을 연결할 수 있어요.</small></div>'; };
    function drawPane(quiet) {
      if (!alive) return;
      area.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
      const paint = () => {
        if (tab === "memo") pane.innerHTML = `<textarea class="kp-memo" data-memo maxlength="4000" aria-label="도안별 메모" placeholder="수정한 코 수, 주의 사항, 나만의 제작 방법을 적어 두세요.">${esc(memoText())}</textarea><p class="kp-mini" data-memosay role="status">적으면 저절로 저장돼요.</p>`;
        else if (tab === "works") pane.innerHTML = samplesHtml() + worksHtml();
        else if (editing) drawEdit();
        else pane.innerHTML = sumHtml();
      };
      if (quiet) paint(); else JJ.motion.swap(pane, paint);
      JJ.cloud.hydrate(pane);
    }
    /* 정리본 편집 */
    let editBody = null;
    function drawEdit() {
      pane.innerHTML = `<form class="kp-edit" data-editform novalidate><div class="kp-tools kp-tools--sticky"><button type="submit" class="is-main">저장</button><button type="button" data-editno>취소</button><span class="kp-mini" data-editsay role="status"></span></div>${editHtml(editBody)}</form>`;
    }
    function startEdit() {
      const nt = note();
      let kept = null;
      try { kept = JSON.parse(localStorage.getItem(editKey(id)) || "null"); } catch (e) {}
      editBody = kept || (nt ? JSON.parse(JSON.stringify(nt.body)) : K().blank());
      editing = true; showDraft = false; askAi = null; tab = "sum";
      drawPane();
      editFirst = kept ? "" : JSON.stringify(readEdit(pane, doc.pages));
      if (kept) pane.querySelector("[data-editsay]").textContent = "저장하지 않은 내용을 불러왔어요.";
      pane.scrollTop = 0;
    }
    const editDirty = () => editing && tab === "sum" && JSON.stringify(readEdit(pane, doc.pages)) !== editFirst;
    const stash = () => { if (editDirty()) { try { localStorage.setItem(editKey(id), JSON.stringify(readEdit(pane, doc.pages))); } catch (e) {} } };
    const unstash = () => { try { localStorage.removeItem(editKey(id)); } catch (e) {} };
    function keepEdit() { if (editing && tab === "sum" && pane.querySelector("[data-editform]")) editBody = readEdit(pane, doc.pages); } // 다른 탭에 다녀와도 쓰던 내용 유지
    const put = (item) => D().send([{ coll: "notes", item: { id, patternId: id, ...item } }]);
    pane.addEventListener("submit", (e) => {
      e.preventDefault();
      const body = readEdit(pane, doc.pages), nt = note() || {};
      try { put({ body, edited: true, at: new Date().toISOString(), model: nt.model || "", imgPages: nt.imgPages || [], partial: nt.partial || "" }); } catch (z) { P().failed(z); return; }
      editing = false; unstash(); drawPane(); JJ.toast("정리본을 저장했어요.");
    });
    /* 메모: 저절로 저장 */
    const flushMemo = () => { clearTimeout(memoT); const t = pane.querySelector("[data-memo]"); if (!t || !pat() || t.value.trim() === memoText()) return; try { D().send([{ coll: "memos", item: { id, patternId: id, text: t.value.trim() } }]); const s = pane.querySelector("[data-memosay]"); if (s) s.textContent = "저장했어요."; paintSide(); } catch (e) { P().failed(e); } };
    pane.addEventListener("input", (e) => { if (e.target.matches("[data-memo]")) { clearTimeout(memoT); pane.querySelector("[data-memosay]").textContent = ""; memoT = setTimeout(flushMemo, 800); } });
    /* AI */
    async function startAi() {
      askAi = { wait: true }; drawPane();
      const info = await K().aiInfo();
      if (!alive || !askAi) return;
      askAi = info; drawPane();
    }
    async function runAi() {
      const a = Number(pane.querySelector("[data-from]").value), b = Number(pane.querySelector("[data-to]").value);
      if (!(a >= 1 && b >= a && b <= doc.pages && b - a < K().MAX_PAGES)) { P().notice("분석할 쪽을 확인해 주세요.", `1 ~ ${doc.pages}쪽 안에서 한 번에 ${K().MAX_PAGES}쪽까지 고를 수 있어요.`, pane.querySelector("[data-from]")); return; }
      const st = (run = { stop: false, text: "", say(t) { st.text = t; const el = pane.querySelector("[data-say]"); if (el && alive) el.textContent = t; } });
      askAi = null; drawPane();
      try {
        const r = await K().analyze(pat().name, doc, a, b, st);
        if (!alive || !pat()) return;
        if (K().isEmpty(r.body)) throw new Error("정리할 내용을 찾지 못했어요. 원본을 보며 직접 작성해 주세요.");
        run = null;
        putResult(r);
      } catch (e) {
        run = null;
        if (alive && e.code !== "stopped") { askAi = { ready: false, why: "정리본을 만들지 못했어요." }; P().notice("정리본을 만들지 못했어요.", e.message || "잠시 후 다시 시도해 주세요."); }
      }
      drawPane();
    }

    const putResult = (r) => {
      const res = { body: r.body, model: r.model, imgPages: r.imgPages, partial: r.partial, at: new Date().toISOString() };
      if (note()) { put({ draft: res }); showDraft = true; } else put({ ...res, edited: false, draft: null, prev: null }); // 이미 있으면 덮어쓰지 않고 따로 둠
      JJ.toast(r.flagged ? `정리본을 만들었어요. 원본 확인이 필요한 곳 ${r.flagged}개를 표시했어요.` : "정리본을 만들었어요.");
    };
    async function adoptPaste(b) {
      const el = pane.querySelector("[data-paste]"), t = el.value;
      if (!t.trim()) { P().notice("붙여 넣은 내용이 없어요.", "AI 결과를 붙여 넣어 주세요.", el); return; }
      b.disabled = true; b.textContent = "확인하는 중";
      try {
        const r = await K().adopt(t, doc);
        if (!alive || !pat()) return;
        askAi = null;
        putResult(r);
        drawPane();
      } catch (e) { if (!alive) return; P().notice("정리본을 넣지 못했어요.", e.message, el); b.disabled = false; b.textContent = "정리본으로 넣기"; }
    }
    pane.addEventListener("change", async (e) => { if (!e.target.matches("[data-pfile]") || !e.target.files[0]) return; pane.querySelector("[data-paste]").value = await e.target.files[0].text(); });

    /* ---------- 도구 모음 ---------- */
    const toolbar = $("[data-toolbar]"), actions = $("[data-actions]"), moreBtn = $("[data-acts]");
    function setActs(on) { actions.hidden = !on; moreBtn.setAttribute("aria-expanded", String(on)); }
    function focusReader(on) {
      setActs(false);
      toolbar.hidden = on;
      area.classList.toggle("is-focus", on); // 도구 막대 · 오른쪽 패널 · 아래 도구 바도 함께 숨김
      if (on) stage.focus({ preventScroll: true });
      else moreBtn.focus({ preventScroll: true });
    }
    let tap;
    stage.addEventListener("pointerdown", (event) => { tap = event.isPrimary && !event.target.closest("button") ? [event.clientX, event.clientY, Date.now()] : null; });
    stage.addEventListener("pointercancel", () => { tap = null; });
    stage.addEventListener("pointerup", (event) => {
      if (toolbar.hidden && tap && !pinch && Date.now() - tap[2] < 350 &&
          Math.hypot(event.clientX - tap[0], event.clientY - tap[1]) < 10) focusReader(false);
      tap = null;
    });
    stage.addEventListener("touchstart", (event) => { if (event.touches.length > 1) tap = null; }, { passive: true });
    notesDialog.addEventListener("close", () => { keepEdit(); flushMemo(); });
    const wakeBtn = $("[data-wake]");
    wakeBtn.hidden = !M.wake.ok;
    const paintWake = () => { wakeBtn.setAttribute("aria-pressed", String(M.wake.want)); wakeBtn.textContent = M.wake.want ? "화면 켜짐 유지 끄기" : "화면 켜짐 유지"; };
    async function toggleWake() {
      const want = !M.wake.want;
      try { localStorage.setItem("jj.knit.wake", want ? "1" : ""); } catch (e) {}
      if (want) { const ok = await M.wake.on(); if (!ok) M.wake.off(); JJ.toast(ok ? "이 도안을 보는 동안 화면이 꺼지지 않아요." : "지금은 화면 켜짐을 쓸 수 없어요. (저전력 모드일 수 있어요)"); } else M.wake.off();
      paintWake();
    }
    try { if (M.small() && M.wake.ok && localStorage.getItem("jj.knit.wake")) M.wake.on().then(() => alive && paintWake()); } catch (e) {}
    paintWake();
    const offActs = (e) => { if (!actions.hidden && !e.target.closest("[data-actions], [data-toolbar]")) setActs(false); };
    document.addEventListener("pointerdown", offActs);

    /* ---------- 누르기 ---------- */
    function arm(b, textOn, act) {
      if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.was; act(); return; }
      b.dataset.was = b.textContent; b.dataset.armed = "1"; b.textContent = textOn;
      setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.was; } }, 3500);
    }
    async function onClick(e) {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset, nt = note();
      if (s.step) go(page + Number(s.step));
      else if (s.go) { go(Number(s.go)); notesDialog.close(); }
      else if (s.thumb) { go(Number(s.thumb)); pagesDialog.close(); }
      else if (s.part && b.closest("[data-wonlist]")) go(Number(s.part));
      else if ("acts" in s) setActs(actions.hidden);
      else if ("closePages" in s) pagesDialog.close();
      else if ("closeNotes" in s) notesDialog.close();
      else if ("timer" in s) { const on = T.running(id), sec = T.toggle(id); paintTime(); if (on) JJ.toast(`오늘 이 도안을 ${T.text(sec)} 떴어요. 시간을 저장했어요.`); }
      else if ("tlog" in s) { setActs(false); fixing = ""; timeDialog.showModal(); drawTime(); }
      else if ("closeTime" in s) timeDialog.close();
      else if (s.fix) { fixing = s.fix; drawTime(); timeDialog.querySelector("[data-fixh]")?.focus(); }
      else if ("fixno" in s) { fixing = ""; drawTime(); }
      else if (s.fixok) {
        const num = (q) => Math.max(0, Number(String(timeDialog.querySelector(q)?.value || "").replace(/\D/g, "")) || 0);
        const sec = Math.min(24 * 3600, num("[data-fixh]") * 3600 + Math.min(59, num("[data-fixm]")) * 60);
        T.setDay(id, s.fixok, sec); fixing = ""; drawTime(); paintTime(); JJ.toast("뜨개질 시간을 고쳤어요.");
      }
      else if ("wake" in s) toggleWake();
      else if (s.zoom) setZoom(zoom * (s.zoom === "1" ? 1.2 : 1 / 1.2));
      else if ("fit" in s) { setZoom(1); stage.scrollLeft = 0; setActs(false); }
      else if ("focus" in s) focusReader(true);
      else if ("full" in s) {
        setActs(false);
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (area.requestFullscreen) area.requestFullscreen().catch(() => focusReader(true));
        else focusReader(true);
      }
      else if ("railbtn" in s) { setActs(false); pagesDialog.showModal(); drawRail(); }
      else if ("retry" in s) drawPage(true);
      else if ("count" in s) {
        setActs(false);
        const at = page, mine = doc;
        countViewer?.close();
        T.start(id);
        countViewer = JJ.knitCount.open({ head: T.chip(id), parts: { pages: doc.pages, at, keyOf: countKey, partsKey: partsKey(), draw: (a, w) => mine.draw(a, w) }, title: `${pat().name} · ${at}쪽`, key: JSON.stringify([deviceUser, id, fileKey, at]), legacyKey: legacyFile === fileKey ? `${id}.${at}` : null, draw: (w) => mine.draw(at, w), step: (d) => setN(n + d), onWon: () => alive && paintWon(), onClose: () => alive && paintWon() });
      }
      else if ("fold" in s) { setActs(false); notesDialog.showModal(); if (!pane.childElementCount) drawPane(true); }
      else if (s.cnt) { setN(n + Number(s.cnt)); }
      else if ("zero" in s) arm(b, "한 번 더 눌러 초기화", () => { setN(0); flushN(); setActs(false); });
      else if ("down" in s) {
        b.disabled = true;
        try { for (const f of pat().files) { await K().download(f, id); await new Promise((r) => setTimeout(r, 300)); } } catch (z) { P().notice("원본을 내려받지 못했어요.", z.message); } finally { b.disabled = false; }
      }
      else if (s.tab) { if (s.tab === tab) return; flushMemo(); keepEdit(); tab = s.tab; drawPane(); pane.scrollTop = 0; }
      else if ("write" in s) startEdit();
      else if ("editno" in s) { const out = () => { editing = false; unstash(); drawPane(); }; if (editDirty()) arm(b, "저장하지 않고 닫기", out); else out(); }
      else if (s.more) { const sec = K().SECS.find((x) => x.k === s.more), li = b.previousElementSibling; JJ.motion.resize(b.parentElement, () => li.insertAdjacentHTML("beforeend", editRow(sec, {}))); li.lastElementChild.querySelector("textarea").focus(); }
      else if ("cut" in s) { const r = b.closest(".kp-er"); JJ.motion.resize(r.parentElement, () => r.remove()); }
      else if (s.sample) JJ.photoPick.zoom(pat().samples, Number(s.sample));
      else if ("copy" in s) { const body = nt.draft && showDraft ? nt.draft.body : nt.body; try { await navigator.clipboard.writeText(K().plain(pat().name, body, memoText())); JJ.toast("정리본을 복사했어요."); } catch (z) { P().notice("복사하지 못했어요.", "브라우저에서 복사를 허용했는지 확인해 주세요."); } }
      else if ("ai" in s) startAi();
      else if ("aino" in s) { askAi = null; drawPane(); }
      else if ("airun" in s) runAi();
      else if ("pastego" in s) { askAi = { paste: true }; drawPane(); }
      else if ("cprompt" in s) { try { await navigator.clipboard.writeText(K().prompt(pat().name, doc.pages)); JJ.toast("지시문을 복사했어요."); } catch (z) { P().notice("복사하지 못했어요.", "브라우저에서 복사를 허용했는지 확인해 주세요."); } }
      else if ("adopt" in s) adoptPaste(b);
      else if ("aistop" in s) { if (run) { run.stop = true; run.say("중단하고 있어요."); } }
      else if ("draft" in s) { showDraft = !showDraft; drawPane(); }
      else if ("dropdraft" in s) arm(b, "한 번 더 눌러 버리기", () => { showDraft = false; put({ draft: null }); drawPane(); });
      else if ("usedraft" in s) { const keep = { body: nt.body, edited: !!nt.edited, model: nt.model || "", imgPages: nt.imgPages || [], partial: nt.partial || "", at: nt.at }; showDraft = false; put({ ...nt.draft, edited: false, draft: null, prev: keep }); drawPane(); JJ.toast("새 정리본으로 바꿨어요. 이전 정리본으로 되돌릴 수 있어요."); }
      else if ("undo" in s) { const now = { body: nt.body, edited: !!nt.edited, model: nt.model || "", imgPages: nt.imgPages || [], partial: nt.partial || "", at: nt.at }; put({ ...nt.prev, prev: now }); drawPane(); JJ.toast("이전 정리본으로 바꿨어요."); }
      else if (s.openwork) UI().openWorkLater(s.openwork);
    }
    area.addEventListener("click", onClick);
    pageIn.addEventListener("change", () => go(Number(pageIn.value.replace(/\D/g, ""))));
    pageIn.addEventListener("focus", () => pageIn.select());
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]") || e.target.closest("input,textarea,select,[role=separator]")) return;
      if (toolbar.hidden && ["Escape", "Enter"].includes(e.key)) { e.preventDefault(); focusReader(false); return; }
      if (e.key === "Escape" && !actions.hidden) { setActs(false); moreBtn.focus(); return; }
      if (e.key === "ArrowRight" || e.key === "PageDown") { if (e.key === "PageDown" && e.target.closest("[data-pane]")) return; e.preventDefault(); go(page + 1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { if (e.key === "PageUp" && e.target.closest("[data-pane]")) return; e.preventDefault(); go(page - 1); }
    };
    const onFull = () => { $("[data-full]").textContent = document.fullscreenElement ? "전체화면 끝내기" : "전체화면"; };
    // 저장소가 바뀌면(내 저장 · 상대방의 변경) 바뀐 부분만
    let sig = "";
    const signature = () => JSON.stringify([note(), memoText(), D().worksOf(id).map((w) => [w.id, w.name, w.date, w.cover])]);
    sig = signature();
    function onData() {
      const p = pat();
      if (!p) { if (alive) JJ.router.go("/knit/patterns"); return; }
      drawHead();
      paintSide();
      paintTime(); if (!fixing) drawTime();
      const m = Number((D().mark(id) || {}).n) || 0;
      if (m !== savedN && n === savedN && document.activeElement !== nIn) { n = savedN = m; nIn.value = n; paintStart(); }
      const key = fingerprint(p);
      if (key !== fileKey) {
        fileKey = key; clearReady(); doc.close(); doc = K().open(p, { reuse: true });
        page = Math.max(1, Math.min(page, doc.pages)); shownPage = 0; back0 = null;
        free(paper.querySelector("canvas")); paper.replaceChildren();
        if (pagesDialog.open) drawRail();
        drawPage(true);
      }
      if (!notesDialog.open && !pane.childElementCount) return;
      const now = signature();
      if (now === sig) return;
      sig = now;
      const pasting = pane.querySelector("[data-paste]");
      if (pasting && pasting.value) return; // 붙여 넣던 내용 유지
      const typing = pane.querySelector("[data-memo]");
      if (editing && tab === "sum") return;
      if (typing && document.activeElement === typing) return;
      drawPane(tab === "memo");
    }
    const onLoad = (e) => { const w = paper.querySelector(".kp-wait[role=status]"); if (w && pat() && pat().files.some((f) => f.id === e.detail.id)) w.textContent = `원본을 불러오고 있어요. ${e.detail.pct}%`; };
    document.addEventListener("jj:knit-load", onLoad);
    const onHide = () => { stopPrefetch(); writeView(); stash(); flushPage(); flushN(); flushMemo(); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFull);
    document.addEventListener("jj:knit", onData);
    const onAway = () => { if (document.hidden) onHide(); }; // 아이폰은 앱을 바꿀 때 pagehide 가 오지 않음
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onAway);
    drawPage();

    return () => {
      onHide(); strip?.stop();
      T.flush(); // 재기는 멈추지 않음 — 「끝」을 누를 때까지 이어서 셈(사용자 요청 2026-12-12)
      unTime();
      if (timeDialog.open) timeDialog.close();
      alive = false;
      stage.removeEventListener("scroll", trackPosition);
      if (run) run.stop = true;
      if (notesDialog.open) notesDialog.close();
      if (pagesDialog.open) pagesDialog.close();
      countViewer?.close();
      if (theme) theme.content = priorTheme;
      shutAll();
      ro.disconnect();
      clearTimeout(resizeT); closeRail(); clearReady();
      free(paper.querySelector("canvas"));
      viewRoot.classList.remove("kp-viewing");
      if (stopDraw) { try { stopDraw(); } catch (e) {} }
      doc.close();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFull);
      document.removeEventListener("jj:knit", onData);
      document.removeEventListener("jj:knit-load", onLoad);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onAway);
      document.removeEventListener("pointerdown", offActs);
      M.wake.off();
    };
  }

  JJ.views.knitPattern = { title: (params) => { const p = D().pattern(params.id); return p ? p.name : "도안 보기"; }, nav: "knit-patterns", render, mount };
})();
