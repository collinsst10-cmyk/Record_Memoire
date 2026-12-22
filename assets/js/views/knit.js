/**
 * 조안코안 — 전체개요 · 작품기록 · 위시리스트(knit-wish.js) · 뜨개 챌린지(knit-challenges.js) · 도안 보기(knit-patterns.js) (2026-11-30, PC 기준)
 * ---------------------------------------------------------
 * 작품은 「제작 중」으로 시작 등록 → 「완성 등록」하면 같은 기록이 완성 작품이 됨. 전체개요는 보기만(등록 · 수정은 작품 기록에서)
 * 데이터는 JJ.knit (작품 · 작품 종류). 집계 · 통계는 저장하지 않고 등록된 작품에서 매번 계산
 * 작품기록은 한 화면: 현황 → 제작 중인 작품(작업실) → 완성 작품(전시실). 상세는 작품 소개서 + 제작 일지(journals)
 * 팝업(dialog.sm): 작품 상세 · 작품 추가/수정 · 작품 종류 관리(양식 위에 겹쳐 열 수 있음), 사진 확대는 JJ.overlay.dialog
 * 사진: JJ.cloud.uploadPhoto (드라이브) — 큰 사진 1920px + 작은 사진 720px. 저장을 눌렀을 때만 올림
 *       목록은 작은 사진, 상세 · 확대는 큰 사진. 비율 맞춤은 화면(CSS)에서만 하고 사진은 자르지 않음
 */
JJ.views.knit = (function () {
  const D = () => JJ.knit;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const TABS = [["overview", "전체개요"], ["works", "작품기록"], ["wish", "위시리스트"], ["challenges", "뜨개 챌린지"], ["patterns", "도안 보기"], ["photos", "사진등록"]];
  const METHODS = [["crochet", "코바늘"], ["needle", "대바늘"], ["etc", "기타"]];
  const SORTS = [["new", "최근 완성순"], ["many", "많이 만든 순"], ["fav", "좋아하는 작품"], ["old", "오래된순"]];
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 이 기기에만 보관돼요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  // 작품 종류 색: 채도가 낮은 색만
  const COLORS = [["#8FA58A", "세이지"], ["#A9B08A", "올리브"], ["#7F9C98", "유칼립투스"], ["#8FA6BD", "안개 하늘"], ["#7D8CA6", "회청"], ["#A79BB0", "라일락"],
    ["#C9A6A0", "로즈 베이지"], ["#BC8F7F", "테라코타"], ["#B99B78", "캐러멜"], ["#D3BC84", "밀짚"], ["#C9BCA4", "리넨"], ["#B5AE9E", "스톤"]];
  const C = () => JJ.knitChallenges, A = () => JJ.knitArt;
  const MAX_PHOTOS = 20, H = () => JJ.knitHome;
  const people = () => JJ.config.peopleFull || JJ.config.people;
  const label = (xs, k) => (xs.find(([v]) => v === k) || ["", ""])[1];
  const P = () => JJ.knitParts, K = () => JJ.knitCollect;
  const href = (k) => (k === "overview" ? "#/knit" : `#/knit/${k}`);
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : "#B5AE9E");
  const yearOf = (w) => String(w.date).slice(0, 4);
  const todayISO = () => D().today();
  const DONE = "#/knit/works/done";
  const spanText = (n) => (n == null ? "" : n === 0 ? "당일 완성" : `${JJ.num(n)}일`);
  const daysText = (w) => spanText(D().period(w)) || "—"; // 시작일을 모르면 —

  let tab = "overview";
  let part = ""; // 작품기록: done 이면 완성 작품 자리로 · 뜨개 챌린지: done | all | 챌린지 아이디
  let reached = []; // 방금 달성한 챌린지 (화면이 다시 열리면 축하)
  let openLater = ""; // 도안 화면에서 고른 작품: 작품 기록이 열리면 상세를 띄움
  let cheerLater = null; // 방금 완성 등록한 작품: 완성 작품 화면이 열리면 축하 (knit-collect.js)
  const filter = { year: "", cat: "", purpose: "", sort: "new", q: "" };

  /* ---------- 조각 ---------- */
  const cover = (w) => (w.photos || []).find((p) => p.id === w.cover) || (w.photos || [])[0] || null;
  // 보여 줄 사진: 완성 작품은 작품 사진, 제작 중이면 일지 사진(최근 것부터) → 없으면 참고 사진
  function picsOf(w) {
    if (!D().isWip(w)) return w.photos || [];
    const xs = D().journals(w.id).reverse().flatMap((j) => j.photos || []);
    return xs.length ? xs : P().refPics(w);
  }
  const face = (w) => { const p = D().isWip(w) ? picsOf(w)[0] : cover(w); return p ? img(p, w.name) : `<span class="kn-noart">${A().img(A().of(w))}</span>`; };
  const dayText = (w) => { const n = D().elapsed(w); return n == null ? "" : `제작 ${JJ.num(n + 1)}일째`; }; // 시작한 날이 1일째, 시작일을 모르면 세지 않음
  const many = (w) => (D().qtyOf(w) > 1 ? `${JJ.num(D().qtyOf(w))}개` : "");
  function img(p, alt, full) {
    if (!p) return "";
    return p.src ? `<img src="${esc(p.src)}" alt="${esc(alt)}" loading="lazy">`
      : `<img class="photo__drive" data-drive-id="${esc(full ? p.id : p.thumb || p.id)}" alt="${esc(alt)}" loading="lazy">`;
  }
  // 큰 사진이 오기 전에는 작은 사진을 먼저 보여 줌
  const bigImg = (p, alt) => (p.src || !p.thumb ? img(p, alt, true) : `${img(p, "")}${img(p, alt, true)}`);
  const dot = (c) => `<i class="kn-dot" style="background:${hex(c.color)}" aria-hidden="true"></i>`;
  const catHtml = (c) => `<span class="kn-cat">${dot(c)}${esc(c.name)}</span>`;
  // 완성 작품 = 컬렉션: 같은 작품 묶음 하나가 카드 하나 (반복 제작해도 카드가 늘지 않음 · knit-collect.js)
  const grid = (gs) => `<ul class="kl-grid" role="list">${gs.map((g) => K().card(g, { face })).join("")}</ul>`;
  // 기록 하나의 수량 · 목적: 「3개 · 나를 위해 2 · 선물용 1」
  const aimsOf = (w) => { const a = D().allocOf(w), t = K().aimsText(a); return D().qtyOf(w) > 1 || Object.keys(a).length > 1 ? [`${JJ.num(D().qtyOf(w))}개`, t].filter(Boolean).join(" · ") : t || "1개"; };
  const dd = (key, name, text, strong) => `<button class="kn-dd${strong ? " is-set" : ""}" type="button" data-dd="${key}" aria-haspopup="listbox" aria-expanded="false" aria-label="${name}"><span>${esc(text)}</span></button>`;

  const years = () => [...new Set(D().works().map(yearOf))].sort().reverse();

  /* ---------- 같은 작품 (반복 제작) ---------- */
  // 고르는 칸: 다른 작품과 묶거나 떼기. x: 지금 작품(없으면 새 작품), now: 처음 골라 둘 묶음
  function groupField(x, now) {
    const mine = x && x.id ? D().groupKey(x) : "", all = new Map();
    [...D().wips(), ...D().works()].forEach((w) => { const k = D().groupKey(w); if (!(x && w.id === x.id)) (all.get(k) || all.set(k, []).get(k)).push(w); });
    if (!all.size) return "";
    const sel = now || (all.has(mine) ? mine : "");
    const rows = [...all].map(([k, ws]) => { const done = ws.filter((w) => !D().isWip(w)); return [k, `${(done[0] || ws[0]).name}${done.length ? ` (${done.length}번 완성)` : " (제작 중)"}`]; }).sort((a, b) => a[1].localeCompare(b[1], "ko"));
    return `<select class="sm-in" id="kn-group" name="group"><option value="">따로 만든 작품</option>${rows.map(([k, t]) => `<option value="${esc(k)}"${k === sel ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  }
  // 저장할 groupId. 바꾸지 않았으면 {} (예전 기록은 그대로)
  function groupValue(f, x) {
    if (!f.group) return {};
    const v = f.group.value, mine = x && x.id ? D().groupKey(x) : "";
    if (v) return v === mine ? {} : { groupId: v };
    return x && x.id && D().runs(mine).length > 1 ? { groupId: D().newId("g") } : {}; // 묶음에서 뗌
  }

  /* ---------- 전체개요 (보기 전용, knit-home.js) ---------- */
  const overview = () => H().html({ face, dayText, hex, img, pics: picsOf, DONE });

  /* ---------- 작품 기록 ---------- */
  const catKey = (w) => D().cat(w.catId).id || "none";
  function catOptions() {
    const used = new Set(D().works().map(catKey));
    return [...D().cats().map((c) => [c.id, c]), ...(used.has("none") ? [["none", D().cat("")]] : [])];
  }
  function checkFilter() { // 없어진 연도 · 분류는 전체로
    if (filter.year && !years().includes(filter.year)) filter.year = "";
    if (filter.cat && !catOptions().some(([k]) => k === filter.cat)) filter.cat = "";
  }
  // 조건에 맞는 기록이 하나라도 있는 묶음 (카드의 수량은 묶음 전체)
  function found() {
    const q = filter.q.trim().toLowerCase().replace(/\s+/g, "");
    const hit = (w) => (!filter.year || yearOf(w) === filter.year) && (!filter.cat || catKey(w) === filter.cat) && (!filter.purpose || D().allocOf(w)[filter.purpose] > 0) && (!q || String(w.name).toLowerCase().replace(/\s+/g, "").includes(q));
    let gs = D().groups().filter((g) => g.works.some(hit));
    if (filter.sort === "fav") gs = gs.filter((g) => g.fav);
    if (filter.sort === "many") gs.sort((a, b) => b.pieces - a.pieces);
    return filter.sort === "old" ? gs.reverse() : gs;
  }
  const filters = () => { const c = filter.cat && catOptions().find(([k]) => k === filter.cat); return `${dd("year", "연도", filter.year ? `${filter.year}년` : "전체 연도", filter.year)}${dd("cat", "작품 종류", c ? c[1].name : "전체 종류", filter.cat)}`; };
  // 목적별로 보기 (알약 탭): 전체 · 나를 위해 · 선물용 · 준호를 위해
  const aimTabs = () => (D().works().length ? `<div class="kl-tabs" role="group" aria-label="제작 목적별로 보기">${[["", "전체"], ...P().PURPOSES].map(([k, l]) => `<button type="button" data-aim-tab="${k}" aria-pressed="${filter.purpose === k}">${l}</button>`).join("")}</div>` : "");
  function doneList() {
    if (!D().works().length) return '<p class="kn-empty">아직 완성된 작품이 없어요.</p>';
    const xs = found();
    if (xs.length) return grid(xs);
    if (filter.sort === "fav" && !D().groups().some((g) => g.fav)) return '<div class="kn-none"><p>작품 상세에서 좋아하는 작품을 골라 보세요.</p></div>';
    return `<div class="kn-none"><p>찾는 작품이 없어요.</p><button class="kn-link" type="button" data-reset>조건 지우기</button></div>`;
  }
  // 제작 중인 작품: 가로형 카드 (누르면 상세 · 수정 · 삭제 · 제작 일지)
  function wipCard(w) {
    const p = w.patternId && D().pattern(w.patternId), days = dayText(w);
    return `<li class="kn-wip" data-flip="${esc(w.id)}">
      <span class="kn-wip__pic">${face(w)}</span>
      <div class="kn-wip__main">
        <h3><button type="button" data-work="${esc(w.id)}">${esc(w.name)}</button></h3>
        ${days ? `<p class="kn-wip__days">${days}</p>` : ""}
        <p class="kn-wip__meta">${[w.start ? `${JJ.date.dot(w.start)} 시작` : "", P().purposeName(w.purpose)].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join("")}</p>
        ${p ? `<a class="kn-link" href="#/knit/pattern/${esc(p.id)}">${esc(p.name)}</a>` : ""}
      </div>
      <button class="kn-btn" type="button" data-finish="${esc(w.id)}">완성 등록</button>
    </li>`;
  }
  const wipList = () => { const xs = D().wips(); return xs.length ? `<ul class="kn-wips" role="list">${xs.map(wipCard).join("")}</ul>` : '<p class="kn-empty">지금 만들고 있는 작품이 없어요.</p>'; };
  const nowText = () => { const a = D().wips().length, b = D().pieces(D().works()); return `<span>전체 <b>${JJ.num(a + b)}</b></span><span>제작 중 <b>${JJ.num(a)}</b></span><span>완성 <b>${JJ.num(b)}</b></span>`; };
  const doneTools = () => (D().works().length ? `<div class="kn-bar__l" data-filters>${filters()}<span data-sort>${dd("sort", "정렬", label(SORTS, filter.sort))}</span></div>
          <input class="kn-search" type="search" data-q value="${esc(filter.q)}" placeholder="작품명 검색" aria-label="작품명 검색" maxlength="60" autocomplete="off">` : "");
  function works() {
    return `<h1 class="kn-sr">작품기록</h1>
      <div class="pg-sec kn-pg kn-pg--wips" data-pg-sec="제작 중">
      <div class="kn-bar kn-bar--works"><p class="kn-now" data-now role="status">${nowText()}</p>
        <div class="kn-bar__r"><button class="kn-btn kn-btn--quiet" type="button" data-cats>종류 관리</button><button class="kn-btn" type="button" data-add>완성 작품 등록</button><button class="kn-btn kn-btn--navy" type="button" data-start>제작 시작</button></div></div>
      <section class="kn-room"><h2 class="kn-h2">제작 중인 작품</h2><div data-wips>${wipList()}</div></section></div>
      <section class="pg-sec kn-pg kn-room" data-gallery data-pg-sec="완성 작품"><div data-garden>${K().garden()}</div><div class="kn-room__head"><h2 class="kn-h2">완성 작품</h2><div class="kn-room__tools" data-tools>${doneTools()}</div></div>
      <div data-aimtabs>${aimTabs()}</div><div data-list>${doneList()}</div></section>`;
  }

  /* ---------- 팝업 껍데기 (겹쳐 열 수 있음, 도안 화면도 같이 씀) ---------- */
  const head = (title, sub) => `<div class="sm-head"><div><h2 class="sm-title">${title}</h2>${sub ? `<p class="sm-date">${sub}</p>` : ""}</div><button class="sm-x" type="button" data-close>닫기</button></div>`;
  function dialogKit(root, isAlive) {
    const dialogs = [];
    const shutAll = () => [...dialogs].reverse().forEach((d) => d.close(true));
    const hold = { dirty: () => dialogs.some((d) => d.dirty()), saving: () => dialogs.some((d) => d.saving()), ask: () => P().confirmLeave(), drop: () => shutAll() }; // router.js 가 이동 전에 물어봄
    // o: { cls, dirty(), saving(), onClose(), onData() }
    function openDlg(html, o) {
      const dlg = document.createElement("dialog"), rootEl = document.documentElement, back = document.activeElement;
      dlg.className = `sm kn-dlg ${o.cls || ""}`;
      dlg.innerHTML = html;
      dlg.setAttribute("aria-labelledby", "kn-dlg-t" + dialogs.length);
      dlg.querySelector(".sm-title").id = "kn-dlg-t" + dialogs.length;
      JJ.knitM.dates(dlg);
      document.body.appendChild(dlg);
      const backSel = back && back.dataset && back.dataset.work ? `[data-work="${CSS.escape(back.dataset.work)}"]` : "";
      if (!dialogs.length) { rootEl.style.setProperty("--sm-gap", `${innerWidth - rootEl.clientWidth}px`); rootEl.classList.add("sm-lock"); JJ.knitM.lock.on(); }
      dlg.showModal();
      void dlg.offsetWidth;
      dlg.classList.add("is-in");
      // 되묻기: [data-acts] 대신 [data-ask="이름"] 을 보여 줌
      function ask(name, text) {
        const box = name && dlg.querySelector(`[data-ask="${name}"]`);
        dlg.querySelectorAll("[data-ask]").forEach((x) => { x.hidden = x !== box; });
        const acts = dlg.querySelector("[data-acts]"), err = dlg.querySelector("[data-err]");
        if (acts) acts.hidden = !!box;
        if (err) err.textContent = text || "";
        if (box) box.querySelector("[data-keep]").focus();
      }
      const asking = () => [...dlg.querySelectorAll("[data-ask]")].some((x) => !x.hidden);
      function close(force) {
        if (!dlg.isConnected) return;
        if (!force && o.saving && o.saving()) return;
        if (!force && me.dirty()) { P().confirmLeave().then((ok) => { if (ok) close(true); }); return; }
        dialogs.splice(dialogs.indexOf(me), 1);
        unfit();
        document.removeEventListener("jj:knit", onData);
        dlg.close(); dlg.remove();
        if (!dialogs.length) { rootEl.classList.remove("sm-lock"); JJ.knitM.lock.off(); rootEl.style.removeProperty("--sm-gap"); if (JJ.router.hold === hold) JJ.router.hold = null; }
        if (o.onClose) o.onClose();
        const b = back && back.isConnected ? back : backSel ? root.querySelector(backSel) : null;
        if (b && isAlive()) b.focus({ preventScroll: true });
      }
      let unfit = () => {};
      const onData = () => { if (o.onData) o.onData(); };
      const me = { dlg, close, ask, dirty: () => !!(o.dirty && o.dirty()), saving: () => !!(o.saving && o.saving()) };
      JJ.router.hold = hold;
      document.addEventListener("jj:knit", onData);
      dlg.addEventListener("cancel", (e) => { if (e.target !== dlg) return; e.preventDefault(); close(); });
      dlg.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        e.preventDefault(); e.stopPropagation();
        if (e.isComposing) return;
        if (asking()) ask(); else close();
      });
      dlg.addEventListener("dragover", (e) => { if ([...e.dataTransfer.types].includes("Files")) e.preventDefault(); }); // 자리 밖에 놓아도 파일이 열려 화면을 떠나지 않게
      dlg.addEventListener("drop", (e) => e.preventDefault());
      let downOut = false;
      dlg.addEventListener("pointerdown", (e) => { downOut = e.target === dlg; });
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg) { if (downOut) close(); return; }
        const b = e.target.closest("button");
        if (!b) return;
        if ("close" in b.dataset) close();
        else if ("keep" in b.dataset) ask();
      });
      dialogs.push(me);
      unfit = JJ.knitM.fitViewport(dlg);
      JJ.cloud.hydrate(dlg);
      return me;
    }
    return { openDlg, shutAll };
  }

  /* ---------- 양식 조각: 사진 (추가 · 대표 · 순서 · 빼기) ---------- */
  // o.big: 빈 자리는 큰 끌어 놓기 영역, 사진이 있으면 대표 사진을 크게 보여 줌 · o.plain: 대표 사진을 정하지 않음
  function photoPicker(box, w, onChange, o = {}) {
    let items = (w.photos || []).map((p) => ({ key: p.id, p }));
    const done = new Map(); // key → 올린 결과 (저장이 중간에 실패하면 다시 올리지 않음)
    let top = w.cover || "", changed = false, dragging = null;
    const touch = () => { changed = true; onChange(); };
    function tile(x, i) {
      const is = x.key === top;
      return `<div class="kn-up${is && !o.plain ? " is-cover" : ""}" data-key="${esc(x.key)}" draggable="true">
        ${x.p ? img(x.p, "") : `<img src="${esc(x.url)}" alt="">`}
        <div class="kn-up__top">${o.plain ? "" : `<button type="button" data-top="${esc(x.key)}" aria-pressed="${is}">${is ? "대표 사진" : "대표로"}</button>`}<button type="button" data-drop="${esc(x.key)}" aria-label="${i + 1}번째 사진 삭제">삭제</button></div>
        ${items.length > 1 ? `<div class="kn-up__move"><button type="button" data-move="-1" aria-label="${i + 1}번째 사진을 앞으로"${i ? "" : " disabled"}>앞으로</button><button type="button" data-move="1" aria-label="${i + 1}번째 사진을 뒤로"${i < items.length - 1 ? "" : " disabled"}>뒤로</button></div>` : ""}
      </div>`;
    }
    function paint() {
      if (!items.some((x) => x.key === top)) top = (items[0] || {}).key || "";
      const big = o.big && items.find((x) => x.key === top);
      JJ.motion.swap(box, () => {
        const bar = items.length < MAX_PHOTOS ? JJ.photoPick.bar({ label: o.label || "작품 사진" }) : "";
        if (o.big && !items.length) { box.innerHTML = `${bar}<label class="kn-ref__drop"><input type="file" accept="${JJ.knitM.accept}" multiple aria-label="완성 작품 사진 추가"><span>${JJ.knitM.touch() ? "사진을 눌러 선택하거나 촬영하기" : "사진을 끌어 놓거나 눌러서 고르기"}</span><small>완성한 작품을 찍은 사진</small></label>`; return; }
        const tiles = items.map(tile).join("") + (items.length < MAX_PHOTOS ? `<label class="kn-up kn-up--add"><input type="file" accept="${JJ.knitM.accept}" multiple aria-label="작품 사진 추가"><span>사진 추가${JJ.knitM.touch() ? "" : "<small>끌어 놓기</small>"}</span></label>` : "");
        box.innerHTML = big ? `${bar}<div class="kn-fin__main">${big.p ? img(big.p, "", true) : `<img src="${esc(big.url)}" alt="대표 사진 미리보기">`}</div><div class="kn-ups kn-ups--fin">${tiles}</div>` : bar + tiles;
      });
      JJ.cloud.hydrate(box);
    }
    async function add(files) {
      const got = await JJ.knitM.normalize(files);
      if (!box.isConnected) return;
      let { bad } = got;
      const n = items.length;
      got.ok.forEach((file) => {
        if (items.length >= MAX_PHOTOS) { bad = `사진은 최대 ${MAX_PHOTOS}장까지 등록할 수 있어요.`; return; }
        items.push({ key: D().newId("new"), file, url: URL.createObjectURL(file) });
      });
      if (items.length > n) touch();
      paint();
      if (bad) P().badFile(bad);
    }
    box.addEventListener("change", (e) => { if (e.target.files) add(e.target.files); });
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if ("boxpick" in b.dataset) {
        JJ.photoPick.open({ max: MAX_PHOTOS - items.length, skip: items.map((x) => x.key) }).then((xs) => { if (!xs.length || !box.isConnected) return; xs.forEach((p) => items.push({ key: p.id, p })); touch(); paint(); box.dispatchEvent(new Event("change", { bubbles: true })); });
        return;
      }
      const key = b.closest("[data-key]").dataset.key, i = items.findIndex((x) => x.key === key);
      if (b.dataset.top) top = key;
      if (b.dataset.drop) { if (items[i].url) URL.revokeObjectURL(items[i].url); items.splice(i, 1); }
      if (b.dataset.move) {
        items.splice(i + Number(b.dataset.move), 0, items.splice(i, 1)[0]);
        touch(); paint();
        const n = box.querySelector(`[data-key="${CSS.escape(key)}"]`), same = n.querySelector(`[data-move="${b.dataset.move}"]`);
        (same.disabled ? n.querySelector("[data-move]:not(:disabled)") : same).focus();
        return;
      }
      touch(); paint();
      const n = box.querySelector(b.dataset.top ? `[data-top="${CSS.escape(key)}"]` : "input, button");
      if (n) n.focus();
    });
    // 끌어서 순서 바꾸기 (끄는 동안 자리만 옮기고, 놓으면 확정)
    box.addEventListener("dragstart", (e) => { const t = e.target.closest("[data-key]"); if (!t) return; dragging = t; t.classList.add("is-drag"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); });
    box.addEventListener("dragover", (e) => {
      if (!dragging) { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); box.classList.add("is-over"); } return; }
      e.preventDefault();
      const t = e.target.closest("[data-key]");
      if (!t || t === dragging) return;
      const all = [...box.querySelectorAll("[data-key]")], r = t.getBoundingClientRect(), fwd = all.indexOf(dragging) < all.indexOf(t);
      if (fwd ? e.clientX < r.left + r.width / 3 : e.clientX > r.right - r.width / 3) return;
      JJ.motion.swap(box, () => t.parentNode.insertBefore(dragging, fwd ? t.nextSibling : t));
    });
    box.addEventListener("dragleave", (e) => { if (!box.contains(e.relatedTarget)) box.classList.remove("is-over"); });
    box.addEventListener("drop", (e) => { e.preventDefault(); box.classList.remove("is-over"); if (!dragging && e.dataTransfer.files.length) add(e.dataTransfer.files); });
    box.addEventListener("dragend", () => {
      if (!dragging) return;
      dragging = null;
      const order = [...box.querySelectorAll("[data-key]")].map((t) => t.dataset.key);
      const moved = order.join() !== items.map((x) => x.key).join();
      items.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
      if (moved) touch();
      paint();
    });
    paint();
    return {
      // 작성 중 임시 저장 · 복원
      state: () => ({ top, photos: items.map((x) => (x.p ? { p: x.p } : { key: x.key, file: x.file })) }),
      restore(s) {
        items.forEach((x) => x.url && URL.revokeObjectURL(x.url));
        items = (s.photos || []).map((x) => (x.p ? { key: x.p.id, p: x.p } : { key: x.key, file: x.file, url: URL.createObjectURL(x.file) }));
        top = s.top || ""; changed = true; paint();
      },
      changed: () => changed,
      count: () => items.length,
      async upload(say) {
        const out = [], fresh = items.filter((x) => x.file).length;
        let coverId = "", n = 0;
        for (const x of items) {
          let p = x.p || done.get(x.key);
            if (x.p && !JJ.photoBox.alive(x.p)) throw new Error(`저장된 사진 「${x.p.name || "사진"}」이 보관함에서 삭제되었어요. 그 사진을 빼고 다시 저장해 주세요.`);
          if (x.file) say(`사진 올리는 중 ${++n}/${fresh}`);
          if (!p) {
            try { p = await JJ.knitM.send(x.file); } catch (e) { throw JJ.knitM.sendFail(n, e); }
            done.set(x.key, p);
          }
          if (x.key === top) coverId = p.id;
          out.push(p);
        }
        return { photos: out, cover: coverId };
      },
      // 저장하지 않고 닫음 → 올려 둔 파일 정리
      cancel() { if (JJ.cloud.enabled && done.size) JJ.cloud.discard([...done.values()]); },
      used(photos) { const ids = new Set(photos.map((p) => p.id)), left = [...done.values()].filter((p) => !ids.has(p.id)); if (JJ.cloud.enabled && left.length) JJ.cloud.discard(left); done.clear(); },
      free() { items.forEach((x) => x.url && URL.revokeObjectURL(x.url)); },
    };
  }

  // 영역 하나로 된 탭 (넘치는 목록은 휴대폰에서 영역 안에서만 스크롤 — page-deck.css)
  const one = (name, inner) => `<div class="pg-sec kn-pg" data-pg-sec="${name}">${inner}</div>`;
  function render(params) {
    tab = TABS.some(([k]) => k === params.tab) ? params.tab : "overview";
    part = params.part || "";
    checkFilter();
    return `
      <div class="container kn" data-kn>
        <nav class="kn-tabs" aria-label="조안코안 메뉴" data-pg-tabs>${TABS.map(([k, l]) => `<a class="kn-tab${k === tab ? " is-active" : ""}" href="${href(k)}"${k === tab ? ' aria-current="page"' : ""}>${l}</a>`).join("")}<i class="kn-tabs__line" aria-hidden="true"></i></nav>
        <p class="kn-sync" data-sync role="status">${SYNC[D().syncState()] || ""}</p>
        <div data-body>${tab === "overview" ? overview() : tab === "works" ? works() : tab === "challenges" ? one("뜨개 챌린지", C().html(part)) : tab === "photos" ? JJ.knitPhotos.html() : tab === "wish" ? JJ.knitWish.html() : JJ.knitPatterns.html(part) /* 영역 두 개를 스스로 나눔 */}</div>
      </div>`;
  }

  function mount(root) {
    const area = root.querySelector("[data-kn]"), body = area.querySelector("[data-body]");
    let alive = true, sub = null;
    const myTab = tab, myPart = part;

    const line = area.querySelector(".kn-tabs__line");
    const setLine = () => { const a = area.querySelector(".kn-tab.is-active"); line.style.left = a.offsetLeft + "px"; line.style.width = a.offsetWidth + "px"; };
    setLine();
    if (document.fonts) document.fonts.ready.then(() => alive && setLine());
    window.addEventListener("resize", setLine);

    function redraw(el, html) {
      JJ.motion.swap(el, () => { el.innerHTML = html; });
      JJ.cloud.hydrate(el);
    }
    function drawList() {
      const tools = body.querySelector("[data-tools]"), had = tools.querySelector("[data-filters]");
      if (!!had !== !!D().works().length) tools.innerHTML = doneTools();
      else if (had) had.innerHTML = `${filters()}<span data-sort>${dd("sort", "정렬", label(SORTS, filter.sort))}</span>`;
      redraw(body.querySelector("[data-list]"), doneList());
      const gd = body.querySelector("[data-garden]"), at = body.querySelector("[data-aimtabs]");
      if (gd) redraw(gd, K().garden());
      if (at && !!at.firstElementChild !== !!D().works().length) at.innerHTML = aimTabs();
      else if (at) at.querySelectorAll("[data-aim-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.aimTab === filter.purpose)));
      K().grow(body);
    }
    function drawWorks() {
      body.querySelector("[data-now]").innerHTML = nowText();
      redraw(body.querySelector("[data-wips]"), wipList());
      drawList();
    }
    function draw() {
      if (!alive) return;
      checkFilter();
      if (sub) sub.draw(); else if (myTab === "works") drawWorks(); else { redraw(body, overview()); C().settle(body); }
      H().bloom(body); K().grow(body);
    }

    const { openDlg, shutAll } = dialogKit(root, () => alive);

    /* ---------- 작품 상세 ---------- */
    // viewOnly: 전체개요에서는 보기만
    function openWork(id, viewOnly) {
      if (!D().work(id)) return;
      let at = Math.max(0, picsOf(D().work(id)).indexOf(cover(D().work(id))));
      const row = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "");
      function html() {
        const w = D().work(id), wip = D().isWip(w), ps = picsOf(w), p = ps[(at = Math.max(0, Math.min(at, ps.length - 1)))], link = safeUrl(w.link);
        const g = (D().allocOf(w).gift && w.gift) || {}, given = D().givenOf(w), grp = !wip && D().group(D().groupKey(w)), chs = D().challengesOf(id), js = D().journals(id), pat = w.patternId && D().pattern(w.patternId);
        const period = D().period(w), rs = D().runs(D().groupKey(w)), dones = rs.filter((r) => !D().isWip(r)), doneN = (r) => dones.length - dones.indexOf(r), num = (n) => JJ.num(n);
        const refs = wip && !js.some((j) => (j.photos || []).length) ? [] : P().refPics(w);
        const memo = (t, v) => (v ? `<section class="kn-note"><h3 class="kn-h">${t}</h3><p class="kn-pre">${esc(v)}</p></section>` : "");
        const ref = [w.pattern ? `<span class="kn-pre">${esc(w.pattern)}</span>` : "", link ? `<a class="kn-link" href="${esc(link)}" target="_blank" rel="noopener">참고 링크 열기</a>` : ""].filter(Boolean).join("<br>");
        return `<div class="sm-box"><div class="sm-head kn-mag__head"><div><p class="kn-mag__kick">${[D().cat(w.catId).name, wip ? P().purposeName(w.purpose) : "", wip ? dayText(w) : ""].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join("")}</p><h2 class="sm-title">${esc(w.name)}</h2></div><button class="sm-x" type="button" data-close>닫기</button></div>
          <div class="sm-body"><div class="kn-detail">
            <div class="kn-detail__pics${grp ? ` kl-frame kl--s${D().bloomOf(grp.pieces)}` : ""}">
              ${grp ? K().frame(D().bloomOf(grp.pieces), grp.key) : ""}
              ${p ? `<button class="kn-main" type="button" data-zoom aria-label="사진 크게 보기">${bigImg(p, w.name)}</button>` : `<div class="kn-main kn-main--art">${A().img(A().of(w))}</div>`}
              ${ps.length > 1 ? `<div class="kn-thumbs">${ps.map((x, i) => `<button type="button" data-at="${i}" aria-label="${i + 1}번째 사진" aria-pressed="${i === at}">${img(x, "")}</button>`).join("")}</div>` : ""}
            </div>
            <div class="kn-detail__info">
              ${grp ? K().summary(grp, !viewOnly) : ""}
              ${memo(wip ? "제작 메모" : w.status ? "제작 이야기" : "제작 소감 및 메모", wip ? w.startNote : w.note)}
              <dl class="kn-dl">
                ${row("시작일", w.start ? JJ.date.long(w.start) : "")}
                ${row("완성일", wip ? "" : JJ.date.long(w.date))}
                ${row("제작 기간", period == null ? "" : daysText(w))}
                ${row(wip ? "지금까지 뜬 시간" : "뜨개질 시간", JJ.knitTime && JJ.knitTime.ofWork(w) ? esc(JJ.knitTime.text(JJ.knitTime.ofWork(w))) : "")}
                ${row(rs.filter((r) => !D().isWip(r)).length > 1 ? "이번 수량" : "완성 수량", wip ? "" : esc(aimsOf(w)))}
                ${row("선물", [g.to ? `${g.to}에게` : "", g.date ? `${JJ.date.long(g.date)} 전달` : "", given ? `${JJ.num(given)}개 전함` : "", g.note].filter(Boolean).map((t) => `<span class="kn-line">${esc(t)}</span>`).join(""))}
                ${row("제작자", w.maker === 0 || w.maker === 1 ? esc(people()[w.maker]) : "")}
                ${row("뜨개 방식", esc(label(METHODS, w.method)))}
                ${row("사용한 실", w.yarn ? `<span class="kn-pre">${esc(w.yarn)}</span>` : "")}
                ${row("사용한 바늘", esc(w.tool))}
                ${row("연결한 도안", pat ? `<a class="kn-link" href="#/knit/pattern/${esc(pat.id)}">${esc(pat.name)}</a>` : "")}
                ${row("관련 챌린지", chs.map((c) => `<a class="kn-link kn-line" href="#/knit/challenges/${esc(c.id)}">${esc(c.name)}</a>`).join(""))}
                ${row("도안 및 참고 링크", ref)}
              </dl>
              ${memo("추가 메모", w.extra)}${memo("제작 메모", wip ? "" : w.startNote)}
              ${refs.length && !(wip && ps === refs) ? `<section class="kn-note"><h3 class="kn-h">참고 사진</h3><div class="kn-thumbs">${refs.map((x, i) => `<button type="button" data-refat="${i}" aria-label="참고 사진 ${i + 1} 크게 보기">${img(x, "")}</button>`).join("")}</div></section>` : ""}
            </div></div>
            ${rs.length > 1 ? `<section class="kn-runs"><div class="kn-runs__head"><h3 class="kn-h">제작 기록</h3>${grp ? K().count(grp.pieces, grp.key) : ""}</div><ol role="list">${rs.map((r, i) => `<li><button type="button" data-run="${esc(r.id)}"${r.id === id ? ' aria-current="true"' : ""}><span class="kn-runs__pic">${face(r)}</span><span><b>${D().isWip(r) ? "제작 중" : `${num(doneN(r))}번째`}</b><small>${[D().isWip(r) ? (r.start ? `${JJ.date.dot(r.start)} 시작` : "") : JJ.date.dot(r.date), D().isWip(r) ? P().purposeName(r.purpose) : aimsOf(r)].filter(Boolean).map(esc).join(" · ")}</small></span></button></li>`).join("")}</ol></section>` : ""}
            ${js.length || (wip && !viewOnly) ? `<section class="kn-jour"><div class="kn-jour__head"><h3 class="kn-h">제작 일지</h3>${wip && !viewOnly ? '<button class="kn-btn" type="button" data-jadd>일지 쓰기</button>' : ""}</div>
              ${js.length ? `<ol role="list">${js.map((j) => `<li data-flip="${esc(j.id)}"><p class="kn-jour__day">${JJ.date.long(j.date)}</p><div>${j.text ? `<p class="kn-pre">${esc(j.text)}</p>` : ""}${(j.photos || []).length ? `<div class="kn-jour__pics">${j.photos.map((x, i) => `<button type="button" data-jpic="${i}" data-of="${esc(j.id)}" aria-label="일지 사진 크게 보기">${img(x, "")}</button>`).join("")}</div>` : ""}</div>${viewOnly ? "" : `<span class="kn-jour__acts"><button type="button" data-jedit="${esc(j.id)}">수정</button><button type="button" data-jdel="${esc(j.id)}">삭제</button></span>`}</li>`).join("")}</ol>` : '<p class="kn-empty">아직 일지가 없어요.</p>'}</section>` : ""}
          </div>
          ${viewOnly ? '<div class="kn-detail__end"></div></div>' : `<div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
            <div class="sm-acts kn-acts" data-acts><button class="sm-btn kn-del" type="button" data-del>삭제</button>${wip ? '<button class="sm-btn" type="button" data-again>같은 작품 만들기</button>' : '<button class="sm-btn" type="button" data-again>다시 만들기 시작</button><button class="sm-btn kl-more" type="button" data-more>추가 제작</button>'}${wip ? '<button class="sm-btn" type="button" data-edit>수정</button><button class="sm-btn sm-btn--save" type="button" data-fin>완성 등록</button>' : '<button class="sm-btn sm-btn--save" type="button" data-edit>수정</button>'}</div>
            <div class="sm-acts" data-ask="del" hidden><button class="sm-btn" type="button" data-keep>취소</button><button class="sm-btn sm-btn--leave" type="button" data-del-ok>작품 삭제</button></div></div></div>`}`;
      }
      function paint() {
        const y = d.dlg.querySelector(".sm-body").scrollTop;
        d.dlg.innerHTML = html(); d.dlg.querySelector(".sm-title").id = d.dlg.getAttribute("aria-labelledby");
        d.dlg.querySelector(".sm-body").scrollTop = y;
        JJ.cloud.hydrate(d.dlg);
      }
      const d = openDlg(html(), { cls: "kn-dlg--wide kn-dlg--mag", onData: () => { if (D().work(id)) paint(); else d.close(true); } });
      d.dlg.addEventListener("click", (e) => {
        const b = e.target.closest("button"), w = D().work(id);
        if (!b || !w) return;
        if (b.dataset.at) {
          at = Number(b.dataset.at);
          const big = d.dlg.querySelector(".kn-main");
          big.innerHTML = bigImg(picsOf(w)[at], w.name);
          JJ.cloud.hydrate(big);
          d.dlg.querySelectorAll("[data-at]").forEach((x, i) => x.setAttribute("aria-pressed", String(i === at)));
        } else if ("zoom" in b.dataset) zoom(w.name, picsOf(w), at);
        else if ("jadd" in b.dataset) editJournal(w);
        else if (b.dataset.jpic) { const j = D().journals(id).find((x) => x.id === b.dataset.of); if (j) zoom(w.name, j.photos, Number(b.dataset.jpic)); }
        else if (b.dataset.jedit) editJournal(w, D().journals(id).find((x) => x.id === b.dataset.jedit));
        else if (b.dataset.jdel) {
          if (b.dataset.armed) { D().send([{ coll: "journals", id: b.dataset.jdel, del: true }]); JJ.toast("일지를 삭제했어요."); return; }
          b.dataset.armed = "1"; b.textContent = "한 번 더 눌러 삭제";
          setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = "삭제"; } }, 3500);
        }
        else if (b.dataset.run) { if (b.dataset.run !== id) { const to = b.dataset.run; d.close(true); openWork(to, viewOnly); } }
        else if ("again" in b.dataset) { d.close(true); editWip(null, w); }
        else if ("more" in b.dataset) { d.close(true); addRun(w); }
        else if ("fav" in b.dataset) { // 좋아하는 작품: 묶음의 모든 기록에 같이 둠
          const gr = D().group(D().groupKey(w));
          if (!gr) return;
          const ops = gr.works.map((x) => ({ coll: "works", edit: true, item: { id: x.id, fav: !gr.fav } }));
          try { for (let i = 0; i < ops.length; i += 50) D().send(ops.slice(i, i + 50)); } catch (z) { P().failed(z); } // 서버는 한 번에 50건까지
        }
        else if ("fin" in b.dataset) { d.close(true); finishWork(id); }
        else if (b.dataset.refat) zoom(w.name, P().refPics(w), Number(b.dataset.refat));
        else if ("edit" in b.dataset) { d.close(true); if (D().isWip(w)) editWip(w); else editWork(w); }
        else if ("del" in b.dataset) { const n = D().journals(id).length, cs = D().challengesOf(id); d.ask("del", `이 작품과 사진을 삭제할까요?${n ? ` 제작 일지 ${n}건도 사라져요.` : ""}${cs.length ? ` 「${cs.map((c) => c.name).join("」 「")}」 챌린지 실적에서도 빠져요.` : ""}`); }
        else if ("delOk" in b.dataset) { D().send([{ coll: "works", id, del: true }]); JJ.toast("작품을 삭제했어요."); }
      });
    }

    /* ---------- 제작 일지 ---------- */
    function editJournal(w, j) {
      const today = todayISO(), isNew = !j, x = j || {};
      let saving = false, saved = false;
      const d = openDlg(`<form class="sm-box" novalidate>${head(isNew ? "일지 쓰기" : "일지 수정", esc(w.name))}
        <div class="sm-body">
          <div class="sm-f"><label class="sm-lab kn-lab" for="kn-jdate">기록 날짜</label><input class="sm-in" id="kn-jdate" name="date" type="date" max="${today}" value="${esc(x.date || today)}"></div>
          <div class="sm-f"><label class="sm-lab kn-lab" for="kn-jtext">제작 과정 · 메모</label><textarea class="sm-in kn-text kn-text--grow" id="kn-jtext" name="text" rows="4" maxlength="4000">${esc(x.text)}</textarea></div>
          <div class="sm-f"><span class="sm-lab kn-lab">사진</span><div class="kn-ups kc-ups" data-pics></div></div>
        </div>${FOOT(isNew ? "기록" : "저장")}</form>`, { cls: "kc-dlg--rec", dirty: () => snap() !== first || pics.changed(), saving: () => saving, onClose: () => { pics.free(); if (!saved) pics.cancel(); } });
      const form = d.dlg.querySelector("form"), f = form.elements, btn = form.querySelector(".sm-btn--save"), text = btn.textContent;
      const pics = photoPicker(form.querySelector("[data-pics]"), { photos: x.photos || [] }, () => {}, { plain: true });
      const snap = () => JSON.stringify([f.date.value, f.text.value]), first = snap();
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        if (!D().isDay(f.date.value) || f.date.value > today) return P().notice("날짜를 확인해 주세요.", "기록 날짜는 오늘까지 고를 수 있어요.", f.date);
        if (!f.text.value.trim() && !pics.count()) return P().notice("기록할 내용이 필요해요.", "메모나 사진 중 하나를 남겨 주세요.", f.text);
        saving = true; btn.disabled = true;
        try {
          const up = await pics.upload((t) => { btn.textContent = t; });
          if (!D().work(w.id)) throw new Error("이미 삭제된 작품이에요.");
          D().send([{ coll: "journals", edit: !isNew, item: { id: isNew ? D().newId("kj") : j.id, workId: w.id, date: f.date.value, text: f.text.value.trim(), photos: up.photos, ...(isNew ? { createdAt: new Date().toISOString() } : {}) } }]);
          saved = true;
          pics.used(up.photos);
          d.close(true);
          JJ.toast(isNew ? "일지를 남겼어요." : "일지를 저장했어요.");
        } catch (z) { P().failed(z); } finally { saving = false; btn.disabled = false; btn.textContent = text; }
      });
    }

    /* ---------- 사진 확대 ---------- */
    function zoom(name, ps, at) {
      const many = ps.length > 1;
      const dlg = JJ.overlay.dialog("kn-zoom", "kn-zoom-t", `<h2 class="kn-sr" id="kn-zoom-t">${esc(name)} 사진</h2><div class="kn-zoom__pic" data-pic></div>
        <div class="kn-zoom__bar">${many ? `<button type="button" data-step="-1">이전</button><span data-no aria-live="polite"></span><button type="button" data-step="1">다음</button>` : ""}<button type="button" data-close>닫기</button></div>`);
      const pic = dlg.querySelector("[data-pic]");
      function show(n) {
        at = (n + ps.length) % ps.length;
        pic.innerHTML = bigImg(ps[at], `${name} ${at + 1}번째 사진`);
        JJ.cloud.hydrate(pic);
        if (many) dlg.querySelector("[data-no]").textContent = `${at + 1} / ${ps.length}`;
      }
      dlg.addEventListener("click", (e) => {
        const s = e.target.closest("[data-step]");
        if (s) show(at + Number(s.dataset.step));
        else if (e.target === dlg || e.target === pic) dlg.close();
      });
      dlg.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); dlg.close(); return; } if (many && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); show(at + (e.key === "ArrowLeft" ? -1 : 1)); } });
      show(at);
    }

    /* ---------- 양식 조각: 도안 검색 · 선택 ---------- */
    function patternPicker(box, first, onChange) {
      let id = first && D().pattern(first) ? first : "";
      function paint(focus) {
        const p = id && D().pattern(id);
        box.innerHTML = p ? `<div class="kn-patsel"><span>${esc(p.name)}</span><button class="kn-link" type="button" data-patoff>해제</button></div>`
          : `<input class="sm-in" id="kn-pat" role="combobox" aria-expanded="false" aria-controls="kn-patlist" autocomplete="off" maxlength="60" placeholder="${D().patterns().length ? "도안 이름으로 찾기" : "등록된 도안이 없어요"}"${D().patterns().length ? "" : " disabled"}><ul class="sm-sugg kn-patlist" id="kn-patlist" role="listbox" hidden></ul>`;
        const input = box.querySelector("input"), ul = box.querySelector("ul");
        if (!input) { box.querySelector("[data-patoff]").onclick = () => { id = ""; onChange(); paint(true); }; return; }
        const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
        const list = () => {
          const q = norm(input.value), xs = D().patterns().filter((x) => norm(x.name + (x.source || "")).includes(q)).slice(0, 30);
          ul.innerHTML = xs.length ? xs.map((x) => `<li role="option" data-pat="${esc(x.id)}"><b>${esc(x.name)}</b><span>${esc(D().cat(x.catId).name)}</span></li>`).join("") : '<li class="kn-patnone">찾는 도안이 없어요.</li>';
          ul.hidden = false; input.setAttribute("aria-expanded", "true");
        };
        const shut = () => { ul.hidden = true; input.setAttribute("aria-expanded", "false"); };
        const choose = (v) => { id = v; onChange(); paint(); box.querySelector("button").focus(); };
        P().tapOnly(input);
        input.onclick = () => { if (JJ.knitM.small()) JJ.knitPick.pattern({ now: id, onPick(v) { choose(v); box.dispatchEvent(new Event("change", { bubbles: true })); } }); };
        input.onfocus = () => { if (!JJ.knitM.small()) list(); };
        input.oninput = list;
        input.onblur = () => setTimeout(shut, JJ.knitM.touch() ? 300 : 120);
        input.onkeydown = (e) => {
          if (e.isComposing) return;
          if (JJ.knitM.small()) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } return; }
          const li = [...ul.querySelectorAll("[data-pat]")], i = li.findIndex((x) => x.getAttribute("aria-selected") === "true");
          if (e.key === "Escape" && !ul.hidden) { e.preventDefault(); e.stopPropagation(); shut(); }
          else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && li.length) { e.preventDefault(); if (ul.hidden) list(); li.forEach((x) => x.removeAttribute("aria-selected")); const n = li[(i + (e.key === "ArrowDown" ? 1 : i < 0 ? 0 : -1) + li.length) % li.length]; n.setAttribute("aria-selected", "true"); n.scrollIntoView({ block: "nearest" }); }
          else if (e.key === "Enter") { e.preventDefault(); if (i >= 0) choose(li[i].dataset.pat); }
        };
        let finger = false; // 손가락은 떼었을 때 고름(목록을 밀어 볼 수 있게)
        ul.onpointerdown = (e) => { finger = e.pointerType === "touch"; const li = !finger && e.target.closest("[data-pat]"); if (li) { e.preventDefault(); choose(li.dataset.pat); } };
        ul.onclick = (e) => { const li = finger && e.target.closest("[data-pat]"); if (li) choose(li.dataset.pat); };
        if (focus) input.focus();
      }
      paint();
      return { value: () => id, set(v) { id = v && D().pattern(v) ? v : ""; paint(); } };
    }
    const FOOT = (save) => `<div class="sm-foot">
          <div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">${save}</button></div></div>`;
    const memoField = (name, text, value) => `<div class="sm-f"><label class="sm-lab${name === "extra" ? "" : " kn-h"}" for="kn-${name}">${text}</label><textarea class="sm-in kn-text" id="kn-${name}" name="${name}" maxlength="4000">${esc(value)}</textarea></div>`;

    const yarnField = (text, value) => `<div class="sm-f"><label class="sm-lab" for="kn-yarn">${text}</label><textarea class="sm-in kn-yarn" id="kn-yarn" name="yarn" maxlength="1000" placeholder="실 이름 · 제조사 · 색상">${esc(value)}</textarea></div>`;

    /* ---------- 작품 시작 등록 · 수정 (왼쪽 참고 사진 · 도안 | 오른쪽 작품 정보) ---------- */
    // 제작자 · 뜨개 방식은 이 양식에서 묻지 않음(이미 저장된 값은 그대로 둠)
    // from: 같은 작품 다시 만들기 — 제작 정보만 불러오고 완성일 · 일지 · 챌린지 실적 · 선물 기록은 가져오지 않음
    // seed: 위시리스트에서 시작 { wish(위시 id), item(미리 채울 값), also(저장할 작품) → 같이 저장할 변경 } — knit-wish.js
    function editWip(w, from, seed) {
      const isNew = !w, today = todayISO(), keep = (y) => Object.fromEntries(["name", "catId", "tool", "yarn", "patternId", "refs", "refMode"].map((k) => [k, y[k]]));
      const x = w || (from ? keep(from) : seed ? seed.item : {}), req = ' <em class="kn-req">필수</em>';
      let saving = false, saved = false, purpose = x.purpose || "";
      const grp = groupField(w, from ? D().groupKey(from) : ""), grpOf = () => (f.group ? f.group.value : "");
      const catOpts = (now) => `<option value="">고르기</option>${D().cats().map((c) => `<option value="${esc(c.id)}"${c.id === now ? " selected" : ""}>${esc(c.name)}</option>`).join("")}`;
      const d = openDlg(`<form class="sm-box" novalidate>${head(isNew ? (from ? "같은 작품 만들기" : seed ? "위시에서 뜨기 시작" : "작품 시작") : "작품 수정")}
        <div class="sm-body kn-start">
          <div class="kn-ref" data-refs></div>
          <div class="kn-start__info">
            <div class="sm-f"><label class="sm-lab kn-lab" for="kn-name">작품명${req}</label><input class="sm-in" id="kn-name" name="name" maxlength="60" value="${esc(x.name)}" autocomplete="off"></div>
            <div class="kn-two"><div class="sm-f"><div class="sm-row"><label class="sm-lab kn-lab" for="kn-cat">작품 종류${req}</label><button class="kn-link" type="button" data-cats>종류 관리</button></div><select class="sm-in" id="kn-cat" name="cat">${catOpts(x.catId)}</select></div>
              <div class="sm-f"><label class="sm-lab kn-lab" for="kn-start">시작일${req}</label><input class="sm-in" id="kn-start" name="start" type="date" max="${today}" value="${esc(x.start || today)}"></div></div>
            <span class="sm-lab kn-h">제작 정보</span>
            ${P().purposeRow(purpose)}${P().giftHtml(x.gift, purpose === "gift")}
            ${grp ? `<div class="sm-f"><label class="sm-lab" for="kn-group">같은 작품</label>${grp}</div>` : ""}
            <div class="sm-f"><label class="sm-lab" for="kn-tool">사용할 바늘</label><div data-needle></div></div>
            ${yarnField("사용할 실", x.yarn)}
            ${memoField("startNote", "제작 메모", x.startNote)}
          </div>
        </div>${FOOT(isNew ? "시작 등록" : "저장")}</form>`, {
        cls: "kn-dlg--start",
        dirty: () => snapshot() !== first || refs.changed(),
        saving: () => saving,
        onClose: () => { draft.stop(); refs.free(); if (!saved) refs.cancel(); },
        onData: () => { const now = f.cat.value; f.cat.innerHTML = catOpts(now); refs.refresh(); },
      });
      const form = d.dlg.querySelector("form"), f = form.elements, btn = form.querySelector(".sm-btn--save"), saveText = btn.textContent;
      const clear = () => {};
      const refs = P().refs(form.querySelector("[data-refs]"), x, clear);
      const needle = P().needles(form.querySelector("[data-needle]"), x.tool, clear);
      const snapshot = () => JSON.stringify([f.name.value, f.cat.value, f.start.value, f.yarn.value, f.startNote.value, purpose, needle.value(), f.giftTo.value, f.giftDate.value, f.giftNote.value, grpOf()]);
      const first = snapshot();
      const setPurpose = (v) => { purpose = v; P().pick(form, "purpose", v); P().giftShow(form, v); };
      const draft = JJ.knitM.drafts.attach(d.dlg, {
        key: `start-${isNew ? (from ? `again-${from.id}` : seed ? `wish-${seed.wish}` : "new") : w.id}`,
        dirty: () => !saving && (snapshot() !== first || refs.changed()),
        get: () => ({ name: f.name.value, cat: f.cat.value, start: f.start.value, yarn: f.yarn.value, startNote: f.startNote.value, purpose, tool: needle.value(), giftTo: f.giftTo.value, giftDate: f.giftDate.value, giftNote: f.giftNote.value, group: grpOf(), ...refs.state() }),
        put(s) { if (f.group && [...f.group.options].some((o) => o.value === s.group)) f.group.value = s.group; ["name", "start", "yarn", "startNote", "giftTo", "giftDate", "giftNote"].forEach((k) => { f[k].value = s[k] || ""; }); f.cat.value = s.cat || ""; setPurpose(s.purpose || ""); needle.set(s.tool); refs.restore(s); },
        restart() { d.close(true); editWip(w, from, seed); },
      });
      if (isNew && !JJ.knitM.touch()) f.name.focus();
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if ("cats" in b.dataset) openCats();
        else if (b.dataset.pick === "purpose") { setPurpose(purpose === b.dataset.v ? "" : b.dataset.v); }
      });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask();
        const start = f.start.value;
        if (!f.name.value.trim()) return P().notice("작품명이 필요해요.", "작품명을 입력해 주세요.", f.name);
        if (!f.cat.value) return P().notice("작품 종류를 골라 주세요.", "작품에 맞는 종류를 선택해 주세요.", f.cat);
        if (!D().isDay(start)) return P().notice("날짜를 확인해 주세요.", "시작일을 입력해 주세요.", f.start);
        if (start > today) return P().notice("날짜를 확인해 주세요.", "시작일은 오늘까지 고를 수 있어요.", f.start);
        saving = true;
        btn.disabled = true;
        try {
          const pics = await refs.upload((t) => { btn.textContent = t; });
          const now = w && D().work(w.id);
          if (w && !now) throw new Error("이미 삭제된 작품이에요.");
          if (w && !D().isWip(now)) throw new Error("이미 완성 등록된 작품이에요. 완성 작품에서 수정해 주세요.");
          const item = { id: w ? w.id : D().newId("kn"), name: f.name.value.trim(), catId: f.cat.value, start, purpose, tool: needle.value(), yarn: f.yarn.value.trim(), startNote: f.startNote.value.trim(), patternId: refs.patternId(), refMode: refs.mode(), refs: pics, gift: P().giftRead(f, purpose), ...groupValue(f, w) };
          if (isNew && from) Object.assign(item, { ...(grpOf() === D().groupKey(from) ? { again: from.id } : {}), maker: from.maker == null ? null : from.maker, method: from.method || "", pattern: from.pattern || "", link: from.link || "" });
          if (isNew && seed && x.link) item.link = x.link;
          if (isNew) Object.assign(item, { status: "wip", date: "", photos: [], cover: "", createdAt: new Date().toISOString() });
          D().send([{ coll: "works", item, edit: !isNew }, ...(isNew && seed ? seed.also(item) : [])]);
          saved = true;
          refs.used(pics);
          d.close(true);
          JJ.toast(isNew ? "작품을 시작했어요." : "작품을 저장했어요.");
        } catch (z) { P().failed(z); } finally { saving = false; btn.disabled = false; btn.textContent = saveText; }
      });
    }

    /* ---------- 완성 작품 수정 (새 완성 작품은 finishWork 로만) ---------- */
    function editWork(w) {
      const x = w, today = todayISO();
      let saving = false, saved = false;
      const pick = { cat: x.catId || "", maker: x.maker === 0 || x.maker === 1 ? String(x.maker) : "", method: x.method || "", purpose: x.purpose || "" };
      const chips = (key, xs, aria) => `<div class="sm-types" role="group" aria-label="${aria}">${xs.map(([k, l]) => `<button class="sm-type" type="button" data-pick="${key}" data-v="${esc(k)}" aria-pressed="${pick[key] === String(k)}">${l}</button>`).join("")}</div>`;
      const catChips = () => chips("cat", D().cats().map((c) => [c.id, `${dot(c)}${esc(c.name)}`]), "작품 종류");
      const field = (name, text, attrs) => `<div class="sm-f"><label class="sm-lab${["name", "start", "date"].includes(name) ? " kn-lab" : ""}" for="kn-${name}">${text}</label><input class="sm-in" id="kn-${name}" name="${name}" value="${esc(x[name])}" autocomplete="off" ${attrs || ""}></div>`;
      const day = (name, text) => field(name, text, `type="date" max="${today}"`);
      const req = ' <em class="kn-req">필수</em>';
      const snapshot = () => JSON.stringify([...new FormData(form)].filter(([, v]) => typeof v === "string")) + JSON.stringify(pick) + pat.value() + needle.value() + links.state() + kq.snapshot();
      const d = openDlg(`<form class="sm-box" novalidate>${head("작품 수정")}
        <div class="sm-body kn-form">
          <div>
            <div class="sm-f"><span class="sm-lab kn-h">완성 작품 사진${x.quick ? "" : req}</span><div class="kn-ups" data-pics></div></div>
            ${memoField("note", "제작 이야기", x.note)}${memoField("extra", "추가 메모", x.extra)}${x.startNote ? memoField("startNote", "제작 메모", x.startNote) : ""}
          </div>
          <div>
            ${field("name", `작품명${req}`, 'maxlength="60"')}
            <div class="sm-f"><div class="sm-row"><span class="sm-lab kn-lab">작품 종류${req}</span><button class="kn-link" type="button" data-cats>종류 관리</button></div><div data-catchips>${catChips()}</div></div>
            <div class="kn-two">${day("start", "시작일")}${day("date", `완성일${req}`)}</div>
            <p class="sm-note" data-period></p>
            <div class="kl-qbox" data-kqbox></div>
            ${((g) => (g ? `<div class="kn-row"><label class="sm-lab" for="kn-group">같은 작품</label>${g}</div>` : ""))(groupField(x))}
            <span class="sm-lab kn-h">제작 정보</span>
            <div class="kn-two"><div class="sm-f"><span class="sm-lab">제작자</span>${chips("maker", people().map((p, i) => [i, esc(p)]), "제작자")}</div><div class="sm-f"><span class="sm-lab">뜨개 방식</span>${chips("method", METHODS, "뜨개 방식")}</div></div>
            <div class="sm-f kn-gap"><label class="sm-lab" for="kn-tool">사용한 바늘</label><div data-needle></div></div>
            ${yarnField("사용한 실", x.yarn)}
            <div class="sm-f kn-gap"><label class="sm-lab" for="kn-pat">연결할 도안</label><div class="kn-patbox" data-pat></div></div>
            <div class="kn-two">${field("pattern", "도안 이름 · 설명", 'maxlength="300"')}${field("link", "참고 링크", 'type="url" maxlength="500" placeholder="https://"')}</div>
            <div class="kc-linkbox" data-links></div>
          </div>
        </div>${FOOT("저장")}</form>`, {
        cls: "kn-dlg--wide",
        dirty: () => snapshot() !== first || pics.changed(),
        saving: () => saving,
        onClose: () => { pics.free(); if (!saved) pics.cancel(); },
        onData: () => { if (pick.cat && !D().cats().some((c) => c.id === pick.cat)) { const now = D().work(w.id); pick.cat = (now && D().cat(now.catId).id) || ""; } form.querySelector("[data-catchips]").innerHTML = catChips(); links.refresh(); },
      });
      const form = d.dlg.querySelector("form"), f = form.elements, btn = form.querySelector(".sm-btn--save"), saveText = btn.textContent;
      const clear = () => {};
      const pics = photoPicker(form.querySelector("[data-pics]"), x, clear);
      const pat = patternPicker(form.querySelector("[data-pat]"), x.patternId, clear);
      const links = C().links(form.querySelector("[data-links]"), w.id);
      P().stepperOn(form);
      const kq = K().qty(form.querySelector("[data-kqbox]"), { qty: D().qtyOf(x), alloc: D().allocOf(x), gift: x.gift, id: "kn-qty" });
      const needle = P().needles(form.querySelector("[data-needle]"), x.tool, clear);
      const period = () => { const a = f.start.value, b = f.date.value, n = D().span(a, b), el = form.querySelector("[data-period]"); el.textContent = !a ? "시작일을 모르면 비워 두세요. (평균 제작 기간에서 빠져요)" : n == null ? "" : `제작 기간 ${spanText(n)}`; };
      period();
      const first = snapshot();
      form.addEventListener("input", period);
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if ("cats" in b.dataset) { openCats(); return; }
        const k = b.dataset.pick;
        if (!k) return;
        pick[k] = pick[k] === b.dataset.v && k !== "cat" ? "" : b.dataset.v; // 선택 항목은 다시 누르면 지움
        form.querySelectorAll(`[data-pick="${k}"]`).forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.v === pick[k])));
      });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask();
        const start = f.start.value, date = f.date.value, no = (t, el) => P().notice("날짜를 확인해 주세요.", t, el);
        if (!f.name.value.trim()) return P().notice("작품명이 필요해요.", "작품명을 입력해 주세요.", f.name);
        if (!pics.count() && !x.quick) return P().notice("작품 사진이 필요해요.", "작품 사진을 한 장 이상 등록해 주세요.", form.querySelector("[data-pics] input"));
        if (!pick.cat) return P().notice("작품 종류를 골라 주세요.", "작품에 맞는 종류를 선택해 주세요.", form.querySelector('[data-pick="cat"]'));
        if ((start && !D().isDay(start)) || f.start.validity.badInput) return no("시작일을 확인해 주세요.", f.start);
        if (start > today) return no("시작일은 오늘까지 고를 수 있어요.", f.start);
        if (!D().isDay(date)) return no("완성일을 입력해 주세요.", f.date);
        if (date > today) return no("완성일은 오늘까지 고를 수 있어요.", f.date);
        if (start && start > date) return no("완성일은 시작일보다 이전일 수 없어요.", f.date);
        const bad = kq.problem(), kv = kq.value();
        if (bad) return P().notice(bad.title, bad.text, bad.el);
        if (links.missing()) return P().notice("챌린지 항목을 골라 주세요.", "관련 챌린지에서 완성한 항목을 선택해 주세요.", links.missing());
        let link = f.link.value.trim();
        if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
        if (link) { try { new URL(link); } catch (z) { return P().notice("주소를 확인해 주세요.", "참고 링크 주소가 올바르지 않아요.", f.link); } }
        saving = true;
        btn.disabled = true;
        try {
          const up = await pics.upload((t) => { btn.textContent = t; });
          if (!D().work(w.id)) throw new Error("이미 삭제된 작품이에요.");
          const item = { id: w.id, name: f.name.value.trim(), catId: pick.cat, start, date, link, photos: up.photos, cover: up.cover, maker: pick.maker === "" ? null : Number(pick.maker), method: pick.method, purpose: kv.purpose, alloc: kv.alloc, tool: needle.value(), patternId: pat.value(), qty: kv.qty, gift: kv.gift, ...groupValue(f, D().work(w.id)) };
          ["yarn", "note", "extra", "startNote", "pattern"].forEach((k) => { if (f[k]) item[k] = f[k].value.trim(); });
          const got = C().watch();
          D().send([{ coll: "works", item, edit: true }, ...links.ops(w.id)]);
          saved = true;
          pics.used(up.photos);
          d.close(true);
          JJ.toast("작품을 저장했어요.");
          C().celebrate(openDlg, got());
        } catch (z) { P().failed(z); } finally { saving = false; btn.disabled = false; btn.textContent = saveText; }
      });
    }

    /* ---------- 추가 제작 (2026-12-04) ----------
       완성한 작품을 또 만들었을 때: 같은 묶음(groupId)에 제작 기록 하나를 더함 → 컬렉션 카드는 늘지 않고 누적 수량만 늘어남
       작품 정보 · 도안 · 대표 사진은 그대로 이어 씀(사진은 같은 파일을 가리킬 뿐 복사하지 않음). 추가 사진 · 메모는 선택 */
    function addRun(w) {
      const today = todayISO(), gk = D().groupKey(w), gr0 = D().group(gk), rep = gr0 ? gr0.rep : w, cv = cover(rep), pat = rep.patternId && D().pattern(rep.patternId);
      let saving = false, saved = false;
      const d = openDlg(`<form class="sm-box" novalidate>${head("추가 제작", esc(rep.name))}
        <div class="sm-body kl-run">
          <div class="kl-run__top"><span class="kl-run__pic">${face(rep)}</span><div><p class="kl-run__name">${esc(rep.name)}</p>
            <p class="kl-run__sub">${[gr0 ? `지금까지 ${JJ.num(gr0.pieces)}개 완성` : "", pat ? pat.name : ""].filter(Boolean).map(esc).join(" · ")}</p>
            <p class="sm-note">대표 사진과 작품 정보를 그대로 이어서 써요.</p></div></div>
          <div class="sm-f"><label class="sm-lab kn-lab" for="kl-rdate">제작 완료일 <em class="kn-req">필수</em></label><input class="sm-in" id="kl-rdate" name="date" type="date" max="${today}" value="${today}"></div>
          <div class="kl-qbox" data-kqbox></div>
          <div class="sm-f"><span class="sm-lab">추가 사진 <small class="kn-req kl-opt">선택</small></span><div class="kn-ups" data-pics></div></div>
          <div class="sm-f"><label class="sm-lab" for="kl-rnote">메모 <small class="kn-req kl-opt">선택</small></label><textarea class="sm-in kn-text kn-text--grow" id="kl-rnote" name="note" rows="2" maxlength="4000"></textarea></div>
        </div>${FOOT("추가 제작 등록")}</form>`, {
        cls: "kl-dlg--run",
        dirty: () => snapshot() !== first || pics.changed(),
        saving: () => saving,
        onClose: () => { pics.free(); if (!saved) pics.cancel(); },
        onData: () => { if (!saving && !D().group(gk)) d.close(true); }, // 다른 기기에서 작품이 지워짐
      });
      const form = d.dlg.querySelector("form"), f = form.elements, btn = form.querySelector(".sm-btn--save"), saveText = btn.textContent;
      const pics = photoPicker(form.querySelector("[data-pics]"), { photos: [] }, () => {}, { plain: true });
      const kq = K().qty(form.querySelector("[data-kqbox]"), { qty: 0, id: "kl-rqty" });
      const snapshot = () => JSON.stringify([f.date.value, f.note.value, kq.snapshot()]), first = snapshot();
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        const date = f.date.value, bad = kq.problem();
        if (!D().isDay(date)) return P().notice("제작 완료일이 필요해요.", "제작 완료일을 선택해 주세요.", f.date);
        if (date > today) return P().notice("날짜를 확인해 주세요.", "제작 완료일은 오늘까지 고를 수 있어요.", f.date);
        if (bad) return P().notice(bad.title, bad.text, bad.el);
        const kv = kq.value(), gr = D().group(gk);
        if (!gr) return P().notice("작품을 찾을 수 없어요.", "이미 삭제된 작품이에요.");
        const before = gr.pieces, src = gr.rep;
        saving = true;
        btn.disabled = true;
        try {
          const up = await pics.upload((t) => { btn.textContent = t; });
          const photos = cv ? [cv, ...up.photos.filter((p) => p.id !== cv.id)] : up.photos;
          const item = { id: D().newId("kn"), status: "done", run: true, groupId: gk, name: src.name, catId: src.catId || "", patternId: src.patternId || "", maker: src.maker === 0 || src.maker === 1 ? src.maker : null, method: src.method || "", yarn: src.yarn || "", tool: src.tool || "", pattern: src.pattern || "", link: src.link || "",
            start: "", date, note: f.note.value.trim(), qty: kv.qty, alloc: kv.alloc, purpose: kv.purpose, gift: kv.gift, photos, cover: cv ? cv.id : up.cover || "", ...(photos.length ? {} : { quick: true }), ...(gr.fav ? { fav: true } : {}), createdAt: new Date().toISOString() };
          btn.textContent = "저장하는 중";
          await D().commit([{ coll: "works", item }]);
          saved = true;
          pics.used(up.photos);
          d.close(true);
          JJ.toast("추가 제작을 등록했어요.");
          const g2 = D().group(gk);
          if (g2 && alive) K().cheer(openDlg, { key: gk, before, after: g2.pieces, name: src.name, photo: cv ? img(cv, src.name, true) : "" });
        } catch (z) { P().failed(z); } finally { saving = false; btn.disabled = false; btn.textContent = saveText; }
      });
    }

    /* ---------- 완성 등록 ----------
       link   제작 중인 작품을 골라 사진 · 완성일 · 소감만 더함 (같은 기록 · 같은 id)
       direct 시작 등록 없이 만든 작품을 처음부터 완성 상태로 등록 (시작일을 모르면 start 를 비워 둠 = 날짜 미상)
       두 방식 모두 저장이 끝난 것을 확인한 뒤에만 반영하고, 사진 · 완성일 · 소감은 방식을 바꿔도 그대로 둠 */
    function finishWork(id) {
      const today = todayISO(), req = ' <em class="kn-req">필수</em>', newId = D().newId("kn");
      const wip = (k) => { const w = k && D().work(k); return w && D().isWip(w) ? w : null; };
      let chosen = wip(id) ? id : "", mode = chosen || D().wips().length ? "link" : "direct", saving = false, saved = false, tried = "";
      let known = "day", linked = "none";
      let filled = ""; // 작품에서 불러온 소감 (고치지 않았으면 작품을 바꿀 때 같이 바뀜)
      const cur = () => (mode === "link" ? wip(chosen) : null);
      const opts = () => `<option value="">완성한 작품 고르기</option>${D().wips().map((w) => `<option value="${esc(w.id)}"${w.id === chosen ? " selected" : ""}>${esc(w.name)}</option>`).join("")}`;
      const catOpts = (now) => `<option value="">고르기</option>${D().cats().map((c) => `<option value="${esc(c.id)}"${c.id === now ? " selected" : ""}>${esc(c.name)}</option>`).join("")}`;
      const row = (text, html, o = {}) => `<div class="kn-row">${o.for ? `<label class="sm-lab${o.main ? " kn-lab" : ""}" for="${o.for}">${text}</label>` : `<span class="sm-lab">${text}</span>`}<div class="kn-row__v">${html}</div></div>`;
      function info() {
        const w = wip(chosen), p = w && w.patternId && D().pattern(w.patternId), line = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "");
        if (!w) return `<p class="kn-fin__none">${D().wips().length ? "작품을 고르면 시작할 때 등록한 정보가 보여요." : "제작 중인 작품이 없어요. 「완성 작품 직접 등록」으로 등록할 수 있어요."}</p>`;
        return `<dl class="kn-dl kn-dl--fin" data-info="${esc(w.id)}">${line("작품명", esc(w.name))}${line("작품 종류", catHtml(D().cat(w.catId)))}${line("제작 목적", esc(P().purposeName(w.purpose)))}${line("뜨개 방식", esc(label(METHODS, w.method)))}${line("사용한 바늘", esc(w.tool))}${line("사용한 실", w.yarn ? `<span class="kn-pre">${esc(w.yarn)}</span>` : "")}${line("연결된 도안", p ? esc(p.name) : "")}${line("함께 달성할 챌린지", D().challengesOf(w.id).map((c) => esc(c.name)).join("<br>"))}</dl>`;
      }
      const d = openDlg(`<form class="sm-box" novalidate>${head("완성 작품 등록")}
        <div class="sm-body">
          ${P().choiceHtml("mode", [["link", "제작 중인 작품 연계"], ["direct", "완성 작품 직접 등록"]], mode, "등록 방식", "kn-purp--mode")}
          <div data-for="link">${row(`완성한 작품${req}`, `<select class="sm-in" id="kn-which" name="which">${opts()}</select>`, { for: "kn-which", main: true })}</div>
          <div class="kn-fin__top" data-for="direct">
            ${row(`작품명${req}`, '<input class="sm-in" id="kn-name" name="name" maxlength="60" autocomplete="off">', { for: "kn-name", main: true })}
            ${row(`작품 종류${req}`, `<div class="kn-catpick"><select class="sm-in" id="kn-cat" name="cat">${catOpts("")}</select><button class="kn-link" type="button" data-cats>종류 관리</button></div>`, { for: "kn-cat", main: true })}
          </div>
          <div class="kn-fin">
            <div class="kn-fin__col"><span class="sm-lab kn-h">대표 사진${req}</span><div class="kn-fin__pics" data-pics></div></div>
            <div class="kn-fin__col"><div class="kl-qbox kl-qbox--fin" data-kqbox></div><span class="sm-lab kn-h">작품 정보</span><div data-infobox data-for="link"></div>
              <div class="kn-rows" data-for="direct">
                ${((g) => (g ? row("같은 작품", g, { for: "kn-group" }) : ""))(groupField(null))}
                ${row("사용한 바늘", "<div data-needle></div>", { for: "kn-tool" })}
                ${row("사용한 실", '<textarea class="sm-in kn-yarn" id="kn-yarn" name="yarn" maxlength="1000"></textarea>', { for: "kn-yarn" })}
                ${row("연결할 도안", `${P().choiceHtml("linked", [["pattern", "도안 연계"], ["none", "없음"]], linked, "연결할 도안")}<div class="kn-patbox" data-pat hidden></div>`)}
              </div></div>
          </div>
          <div class="kn-span">
            <div><span>시작일</span><b data-from data-for="link"></b><div class="kn-from" data-for="direct">${P().choiceHtml("known", [["day", "날짜 지정"], ["none", "날짜 미상"]], known, "시작일")}<input class="sm-in" name="start" type="date" max="${today}" aria-label="시작일"></div></div>
            <div><label for="kn-date">완성일${req}</label><input class="sm-in" id="kn-date" name="date" type="date" max="${today}" value="${today}"></div>
            <div><span>제작 기간</span><b data-days aria-live="polite"></b></div>
          </div>
          <div class="sm-f"><label class="sm-lab kn-h" for="kn-note">제작 이야기</label><textarea class="sm-in kn-text kn-text--grow" id="kn-note" name="note" rows="3" maxlength="4000"></textarea></div>
          <div class="kc-linkbox" data-links></div>
        </div>${FOOT("완성 등록")}</form>`, {
        cls: "kn-dlg--fin",
        dirty: () => snapshot() !== first || pics.changed(),
        saving: () => saving,
        onClose: () => { draft.stop(); pics.free(); if (!saved && !tried) pics.cancel(); }, // 저장을 시도했다면 서버에 남았을 수 있어 사진을 지우지 않음
        onData: () => { if (!saving) sync(); },
      });
      const form = d.dlg.querySelector("form"), f = form.elements, btn = form.querySelector(".sm-btn--save"), bodyEl = form.querySelector(".sm-body"), $ = (s) => form.querySelector(s);
      const pics = photoPicker($("[data-pics]"), { photos: [] }, () => {}, { big: true });
      const needle = P().needles($("[data-needle]"), "", () => {});
      const pat = patternPicker($("[data-pat]"), "", () => {});
      const links = C().links($("[data-links]"), "");
      P().stepperOn(form);
      const kq = K().qty($("[data-kqbox]"), { qty: 0, id: "kn-qty" }); // 처음은 0개 → 수량을 정해야 목적이 보임
      const snapshot = () => JSON.stringify([chosen, f.date.value, f.note.value, f.name.value, f.cat.value, f.start.value, known, needle.value(), f.yarn.value, linked, pat.value(), kq.snapshot(), links.state(), f.group ? f.group.value : ""]);
      const startOf = () => { const w = cur(); return mode === "link" ? (w && w.start) || "" : known === "day" ? f.start.value : ""; };
      function days() {
        const a = startOf(), b = f.date.value;
        // 계산할 수 없을 때는 빈 줄(—) 대신 이유를 보여 줌
        const put = (el, text, wait) => { el.textContent = text || wait; el.classList.toggle("is-wait", !text); };
        const none = mode === "link" && !cur(), bad = D().isDay(a) && D().isDay(b);
        put($("[data-from]"), a && JJ.knitM.dayDot(a), none ? "작품을 먼저 선택" : "날짜 미상");
        put($("[data-days]"), spanText(D().span(a, b)), none ? "작품을 먼저 선택" : bad ? "날짜를 확인해 주세요" : !D().isDay(b) ? "완성일을 선택" : mode === "direct" && known === "day" ? "시작일을 선택" : "날짜 미상이라 계산하지 않아요");
        f.date.min = D().isDay(a) ? a : "";
        f.start.max = D().isDay(b) && b < today ? b : today;
      }
      function show(skip) { // 등록 방식 · 고른 작품에 맞춤 (사진 · 완성일 · 쓴 소감은 그대로)
        const w = cur();
        if (f.note.value === filled) { f.note.value = (w && w.note) || ""; filled = f.note.value; }
        if (w) kq.prefer(w.purpose); // 시작할 때 정한 목적을 먼저 골라 둠 (아직 고르지 않았을 때만)
        JJ.motion.swap(bodyEl, () => {
          form.querySelectorAll("[data-for]").forEach((x) => { x.hidden = x.dataset.for !== mode; });
          form.querySelectorAll('[data-pick="mode"]').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === mode)));
          f.start.hidden = known !== "day";
          $("[data-pat]").hidden = linked !== "pattern";
          $("[data-infobox]").innerHTML = info();
        }, { skip });
        days();
      }
      const set = { mode(v) { mode = v; show(); }, known(v) { known = v; P().pick(form, "known", v); show(); }, linked(v) { linked = v; P().pick(form, "linked", v); show(); } };
      // 다른 기기에서 바뀐 것: 목록 · 정보를 새로 맞춤. 고른 작품이 없어졌으면 고르기부터 다시
      function sync() {
        const now = chosen && D().work(chosen);
        let lost = "";
        if (chosen && !wip(chosen)) {
          if (now && tried === chosen) { saved = true; d.close(true); JJ.toast("완성 작품으로 옮겼어요."); return; } // 응답만 못 받았고 저장은 된 경우
          if (mode === "link") lost = now ? "고른 작품이 이미 완성 등록되었어요. 다른 작품을 골라 주세요." : "고른 작품이 삭제되었어요. 다른 작품을 골라 주세요.";
          chosen = "";
        }
        f.which.innerHTML = opts();
        f.cat.innerHTML = catOpts(f.cat.value);
        if (pat.value() && !D().pattern(pat.value())) pat.set("");
        links.refresh();
        show();
        if (lost) P().notice("작품을 다시 선택해 주세요.", lost, f.which);
      }
      show(true);
      const first = snapshot();
      const draft = JJ.knitM.drafts.attach(d.dlg, {
        key: id ? `finish-${id}` : "finish",
        dirty: () => !saving && (snapshot() !== first || pics.changed()),
        get: () => ({ mode, chosen, date: f.date.value, note: f.note.value, name: f.name.value, cat: f.cat.value, start: f.start.value, known, tool: needle.value(), yarn: f.yarn.value, linked, pid: pat.value(), kq: kq.state(), links: links.state(), group: f.group ? f.group.value : "", ...pics.state() }),
        put(s) {
          if (f.group && [...f.group.options].some((o) => o.value === s.group)) f.group.value = s.group;
          if (wip(s.chosen)) chosen = s.chosen;
          if (s.mode) mode = s.mode;
          f.which.innerHTML = opts();
          f.date.value = s.date || f.date.value; f.note.value = s.note || "";
          f.name.value = s.name || ""; f.cat.value = s.cat || ""; f.start.value = s.start || ""; f.yarn.value = s.yarn || "";
          kq.restore(s.kq); links.restore(s.links);
          needle.set(s.tool); pat.set(s.pid); pics.restore(s);
          set.known(s.known || "day"); set.linked(s.linked || "none");
        },
        restart() { d.close(true); finishWork(id); },
      });
      if (!chosen && !JJ.knitM.touch()) (mode === "link" ? f.which : f.name).focus();
      f.which.addEventListener("change", () => { chosen = f.which.value; show(); });
      form.addEventListener("input", days);
      form.addEventListener("change", days);
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const k = b.dataset.pick, v = b.dataset.v;
        if ("cats" in b.dataset) openCats();
        else if (k && set[k] && b.getAttribute("aria-pressed") !== "true") set[k](v);
      });
      // 직접 등록에서 기존 작품을 고르면(추가 제작) 비어 있는 작품명 · 종류를 채워 줌
      if (f.group) f.group.addEventListener("change", () => {
        const gr = f.group.value && D().runs(f.group.value)[0];
        if (!gr) return;
        if (!f.name.value.trim()) f.name.value = gr.name;
        if (!f.cat.value && D().cats().some((c) => c.id === gr.catId)) f.cat.value = gr.catId;
      });
      // 빠진 것 · 어긋난 것이 있으면 알리고 그 칸으로 → true
      function wrong() {
        const no = P().notice, direct = mode === "direct", date = f.date.value, a = startOf(), day = "날짜를 확인해 주세요.";
        if (!direct && !cur()) return no("작품을 선택해 주세요.", "완성 등록할 작품을 선택해 주세요.", f.which), true;
        if (direct && !f.name.value.trim()) return no("작품명이 필요해요.", "작품명을 입력해 주세요.", f.name), true;
        if (direct && !f.cat.value) return no("작품 종류를 골라 주세요.", "작품에 맞는 종류를 선택해 주세요.", f.cat), true;
        if (direct && known === "day" && !D().isDay(a)) return no("시작일이 필요해요.", "시작일을 선택해 주세요. 기억나지 않으면 「날짜 미상」을 선택해 주세요.", f.start), true;
        if (!D().isDay(date)) return no("완성일이 필요해요.", "완성일을 선택해 주세요.", f.date), true;
        if (date > today) return no(day, "완성일은 오늘까지 고를 수 있어요.", f.date), true;
        if (a && date < a) return no(day, "완성일은 시작일보다 이전일 수 없어요.", f.date), true;
        if (!pics.count()) return no("완성 사진이 필요해요.", "완성 작품 사진을 한 장 이상 등록해 주세요.", $("[data-pics] input")), true;
        const bad = kq.problem();
        if (bad) return no(bad.title, bad.text, bad.el), true;
        if (links.missing()) return no("챌린지 항목을 골라 주세요.", "관련 챌린지에서 완성한 항목을 선택해 주세요.", links.missing()), true;
        if (direct && linked === "pattern" && !pat.value()) return no("도안을 선택해 주세요.", "연결할 도안을 선택해 주세요. 도안 없이 만들었다면 「없음」을 선택해 주세요.", $("#kn-pat:not(:disabled)") || $('[data-pick="linked"][data-v="none"]')), true;
        return false;
      }
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask();
        if (wrong()) return;
        const direct = mode === "direct", key = direct ? newId : chosen;
        const kv = kq.value();
        const base = { id: key, status: "done", date: f.date.value, note: f.note.value.trim(), qty: kv.qty, alloc: kv.alloc, purpose: kv.purpose, gift: kv.gift };
        if (direct) Object.assign(base, { name: f.name.value.trim(), catId: f.cat.value, start: startOf(), tool: needle.value(), yarn: f.yarn.value.trim(), patternId: linked === "pattern" ? pat.value() : "", ...groupValue(f, null), createdAt: new Date().toISOString() });
        const gk = direct ? (base.groupId || key) : D().groupKey(cur()), before = (D().group(gk) || { pieces: 0 }).pieces; // 축하: 이 작품의 이전 누적 수량
        const got = C().watch();
        saving = true;
        btn.disabled = bodyEl.inert = true; // 저장하는 동안 중복 클릭 · 입력을 막음
        try {
          const up = await pics.upload((t) => { btn.textContent = t; });
          const now = D().work(key);
          if (!direct && !now) throw new Error("이미 삭제된 작품이에요.");
          if (!direct && !D().isWip(now)) throw new Error("이미 완성 등록된 작품이에요.");
          btn.textContent = "저장하는 중";
          tried = key;
          await D().commit([{ coll: "works", edit: !direct, item: { ...base, photos: up.photos, cover: up.cover } }, ...links.ops(key)]); // 직접 등록은 다시 눌러도 같은 id 라 두 번 생기지 않음
          const then = D().work(key);
          if (!then || D().isWip(then)) throw new Error("완성 작품으로 저장하지 못했어요. 작품이 지워졌는지 확인해 주세요.");
          saved = true;
          pics.used(up.photos);
          d.close(true);
          JJ.toast(direct ? "완성 작품을 등록했어요." : "완성 작품으로 옮겼어요.");
          reached = got();
          const gr = D().group(D().groupKey(then));
          cheerLater = gr ? { key: gr.key, before, after: gr.pieces, name: then.name, workId: then.id } : null;
          if (myTab === "challenges") { cheerLater = null; const xs = reached; reached = []; if (xs.length) setTimeout(() => C().celebrate(openDlg, xs), 700); return; }
          Object.assign(filter, { year: "", cat: "", purpose: "", q: "" }); // 걸러 보기에 가려지지 않게
          JJ.router.go("/knit/works/done");
        } catch (z) { if (!direct && !wip(key)) sync(); if (!saved) P().failed(z); } finally { saving = false; btn.disabled = bodyEl.inert = false; btn.textContent = "완성 등록"; }
      });
    }

    /* ---------- 작품 종류 관리 ---------- */
    function openCats() {
      let open = null; // { id, mode: "color" | "del" }
      const swatches = (id, now) => `<div class="kn-sws" role="group" aria-label="색상">${COLORS.map(([c, n]) => `<button type="button" class="kn-sw" style="background:${c}" data-color="${c}" data-for="${esc(id)}" aria-label="${n}" title="${n}" aria-pressed="${hex(now).toLowerCase() === c.toLowerCase()}"></button>`).join("")}</div>`;
      const fresh = { color: COLORS[0][0] };
      function delHtml(c) {
        const w = D().inCat(c.id).length, p = D().patternsInCat(c.id).length, n = w + p, others = D().cats().filter((y) => y.id !== c.id);
        return `<div class="kn-catmv">${n ? `<label>${[w && `작품 ${w}점`, p && `도안 ${p}개`].filter(Boolean).join(" · ")}${p ? "를" : "을"} 옮길 종류<select class="sm-in" data-to>${others.map((y) => `<option value="${esc(y.id)}"${y.id === "etc" ? " selected" : ""}>${esc(y.name)}</option>`).join("")}</select></label>` : "<span>이 종류를 삭제할까요?</span>"}
          <button class="sm-btn" type="button" data-cat-no>취소</button><button class="sm-btn sm-btn--leave" type="button" data-cat-ok="${esc(c.id)}">${n ? "옮기고 삭제" : "삭제"}</button></div>`;
      }
      const rows = () => { const xs = D().cats(); return xs.map((c) => `<li data-cat="${esc(c.id)}"><div class="kn-catrow">
          <button class="kn-sw" type="button" style="background:${hex(c.color)}" data-color-open="${esc(c.id)}" aria-expanded="${!!open && open.id === c.id && open.mode === "color"}" aria-label="${esc(c.name)} 색상 변경"></button>
          <input class="sm-in" data-name="${esc(c.id)}" value="${esc(c.name)}" maxlength="20" aria-label="종류 이름" autocomplete="off">
          <span class="kn-catn">${D().inCat(c.id).length}점</span>
          <button class="sm-btn kn-del" type="button" data-cat-del="${esc(c.id)}"${xs.length < 2 ? " disabled" : ""}>삭제</button></div>
          ${open && open.id === c.id ? (open.mode === "color" ? swatches(c.id, c.color) : delHtml(c)) : ""}</li>`).join(""); };
      const d = openDlg(`<div class="sm-box">${head("작품 종류 관리")}
        <div class="sm-body"><ul class="kn-cats" role="list" data-rows>${rows()}</ul>
          <form class="kn-catadd" data-new><div class="kn-catrow"><button class="kn-sw" type="button" data-color-open="" aria-expanded="false" aria-label="새 종류 색상" style="background:${fresh.color}"></button><input class="sm-in" name="name" maxlength="20" placeholder="새 종류" aria-label="새 종류 이름" autocomplete="off"><button class="sm-btn" type="submit">추가</button></div><div data-newsw></div></form></div>
        <div class="sm-foot"></div></div>`, {
        cls: "kn-dlg--cats",
        onData: () => paint(),
      });
      const $ = (s) => d.dlg.querySelector(s), box = $("[data-rows]");
      function paint() {
        const el = document.activeElement, id = el && el.dataset && box.contains(el) ? el.dataset.name : "", typed = id && el.value, at = id && el.selectionStart;
        if (open && open.id && !D().cats().some((c) => c.id === open.id)) open = null;
        JJ.motion.swap(box, () => { box.innerHTML = rows(); });
        if (!id) return;
        const n = box.querySelector(`[data-name="${CSS.escape(id)}"]`); // 쓰고 있던 이름은 그대로
        if (n) { n.value = typed; n.focus({ preventScroll: true }); n.setSelectionRange(at, at); }
      }
      function paintNew() {
        const on = !!open && open.id === "" && open.mode === "color", b = $('[data-new] [data-color-open]');
        b.style.background = fresh.color; b.setAttribute("aria-expanded", String(on));
        $("[data-newsw]").innerHTML = on ? swatches("", fresh.color) : "";
      }
      const save = (item) => { try { D().send([{ coll: "cats", item }]); } catch (e) { P().failed(e); } };
      const noName = (name, el) => P().notice("종류 이름을 확인해 주세요.", name ? "같은 이름의 종류가 있어요." : "종류 이름을 입력해 주세요.", el);
      const taken = (name, id) => D().cats().some((c) => c.id !== id && c.name.replace(/\s/g, "") === name.replace(/\s/g, ""));
      const full = (c, more) => ({ id: c.id, name: c.name, color: c.color, order: c.order, ...more });
      function rename(input) {
        const c = D().cats().find((y) => y.id === input.dataset.name), name = input.value.trim();
        if (!c || name === c.name) { if (c) input.value = c.name; return; }
        if (!name || taken(name, c.id)) { noName(name); input.value = c.name; return; }
        save(full(c, { name }));
      }
      box.addEventListener("focusout", (e) => { if (e.target.dataset.name && d.dlg.open) rename(e.target); });
      box.addEventListener("keydown", (e) => { if (e.target.dataset.name && e.key === "Enter" && !e.isComposing) { e.preventDefault(); rename(e.target); } });
      $("[data-new]").addEventListener("submit", (e) => {
        e.preventDefault();
        const input = e.target.elements.name, name = input.value.trim(), xs = D().cats();
        if (!name || taken(name)) { noName(name, input); return; }
        open = null;
        save({ id: D().newId("cat"), name, color: fresh.color, order: Math.max(0, ...xs.map((c) => c.order || 0)) + 1 });
        input.value = "";
        fresh.color = COLORS[(xs.length + 1) % COLORS.length][0];
        paintNew();
        input.focus();
      });
      d.dlg.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const s = b.dataset;
        if (s.colorOpen != null) { open = open && open.id === s.colorOpen && open.mode === "color" ? null : { id: s.colorOpen, mode: "color" }; paint(); paintNew(); }
        else if (s.color) {
          const c = D().cats().find((y) => y.id === s.for);
          open = null;
          if (c) save(full(c, { color: s.color })); else { fresh.color = s.color; paint(); }
          paintNew();
        }
        else if (s.catDel) { open = { id: s.catDel, mode: "del" }; paint(); paintNew(); const n = box.querySelector("[data-to], [data-cat-ok]"); if (n) n.focus(); }
        else if ("catNo" in s) { open = null; paint(); }
        else if (s.catOk) {
          const to = box.querySelector("[data-to]");
          open = null;
          try { D().send([{ coll: "cats", id: s.catOk, del: true, to: to ? to.value : "" }]); JJ.toast("작품 종류를 삭제했어요."); } catch (z) { P().failed(z); }
        }
      });
    }

    /* ---------- 이벤트 ---------- */
    const item = (value, text, on, c) => ({ value, on, html: `${c ? dot(c) : ""}<span>${esc(text)}</span><em></em>` });
    const MENUS = {
      year: () => ({ items: [item("", "전체 연도", !filter.year), ...years().map((y) => item(y, `${y}년`, y === filter.year))], onPick: (v) => { filter.year = v; drawList(); } }),
      cat: () => ({ items: [item("", "전체 종류", !filter.cat), ...catOptions().map(([k, c]) => item(k, c.name, k === filter.cat, c))], onPick: (v) => { filter.cat = v; drawList(); } }),
      purpose: () => ({ items: [item("", "전체 목적", !filter.purpose), ...P().PURPOSES.map(([k, l]) => item(k, l, k === filter.purpose))], onPick: (v) => { filter.purpose = v; drawList(); } }),
      sort: () => ({ items: SORTS.map(([k, l]) => item(k, l, k === filter.sort)), onPick: (v) => { filter.sort = v; drawList(); } }),
    };
    function onClick(e) {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if (s.work) openWork(s.work, myTab === "overview");
      else if ("start" in s) editWip();
      else if (s.finish) finishWork(s.finish);
      else if ("add" in s) finishWork();
      else if ("cats" in s) openCats();
      else if (s.dd) JJ.overlay.menu(b, MENUS[s.dd]());
      else if ("aimTab" in s) { if (filter.purpose !== s.aimTab) { filter.purpose = s.aimTab; drawList(); } }
      else if (s.catGo) { Object.assign(filter, { year: "", cat: s.catGo, purpose: "", q: "" }); JJ.router.go("/knit/works/done"); }
      else if ("reset" in s) { Object.assign(filter, { year: "", cat: "", purpose: "", q: "" }); body.querySelector("[data-q]").value = ""; drawList(); }
    }
    const onInput = (e) => { if (!e.target.matches("[data-q]")) return; filter.q = e.target.value; redraw(body.querySelector("[data-list]"), doneList()); };
    const onSync = (e) => { const el = area.querySelector("[data-sync]"); if (el) el.textContent = SYNC[e.detail.state] || ""; };
    if (myTab === "patterns") sub = JJ.knitPatterns.mount({ body, openDlg, openCats, redraw, part: myPart });
    if (myTab === "photos") sub = JJ.knitPhotos.mount({ body });
    if (myTab === "wish") sub = JJ.knitWish.mount({ body, openDlg, redraw, photoPicker, startFrom: (seed) => editWip(null, null, seed) });
    if (myTab === "challenges") sub = C().mount({ body, openDlg, redraw, photoPicker, zoom, finishWork, openWork });
    if (myTab === "overview") C().settle(body);
    H().bloom(body);
    if (myTab === "works" && myPart === "done" && D().wips().length) setTimeout(() => { const g = alive && body.querySelector("[data-gallery]"); if (g) window.scrollTo({ top: g.getBoundingClientRect().top + window.scrollY - 120, behavior: "instant" }); });
    if (cheerLater && myTab === "works") { // 완성 등록 축하 → 그다음 챌린지 달성 축하
      const c = cheerLater, xs = reached, w = D().work(c.workId), p = w && cover(w);
      cheerLater = null; reached = [];
      setTimeout(() => alive && K().cheer(openDlg, { ...c, photo: p ? img(p, c.name, true) : "", onClose: () => { if (xs.length && alive) setTimeout(() => C().celebrate(openDlg, xs), 250); } }), 450);
    } else if (reached.length) { const xs = reached; reached = []; setTimeout(() => alive && C().celebrate(openDlg, xs), 500); }
    if (openLater && myTab === "works") { const id = openLater; setTimeout(() => alive && openWork(id)); }
    openLater = "";
    P().checkSync();
    area.addEventListener("click", onClick);
    area.addEventListener("input", onInput);
    document.addEventListener("jj:knit", draw);
    document.addEventListener("jj:knit-sync", onSync);
    return () => {
      alive = false;
      if (sub) sub.free();
      shutAll();
      JJ.overlay.closeMenu();
      window.removeEventListener("resize", setLine);
      document.removeEventListener("jj:knit", draw);
      document.removeEventListener("jj:knit-sync", onSync);
    };
  }

  // 사진등록에서 「어디에 쓰였는지」를 찾을 때 보는 기록 (views/photos.js)
  let known = false;
  JJ.photoBox.addSource({
    ready: () => { const s = D().syncState(); if (!JJ.cloud.enabled || s === "drive" || s === "error" || s === "unsupported") known = true; return known; },
    list() {
      const ids = (xs) => (xs || []).map((p) => p && p.id).filter(Boolean), out = [], add = (list, what, title, go) => { if (list.length) out.push({ ids: list, menu: "조안코안", what, title, go }); };
      [...D().wips(), ...D().works()].forEach((w) => {
        const wip = D().isWip(w), go = () => (wip ? JJ.router.go("/knit/works") : JJ.knitUI.openWorkLater(w.id));
        add([...ids(w.photos), ...ids(w.refs)], wip ? "제작 중인 작품" : "완성 작품", w.name, go);
        D().journals(w.id).forEach((j) => add(ids(j.photos), "제작 일지", w.name, go));
      });
      D().patterns().forEach((p) => add([...ids([p.cover]), ...ids(p.samples)], "도안", p.name, () => JJ.router.go(`/knit/pattern/${p.id}`)));
      D().wishes().forEach((x) => add(ids(x.photos), "위시리스트", x.name, () => JJ.router.go("/knit/wish")));
      D().challenges().forEach((c) => D().recordsOf(c.id).filter((r) => !r.workId).forEach((r) => add(ids(r.photos), "뜨개 챌린지", c.name, () => JJ.router.go(`/knit/challenges/${c.id}`))));
      return out;
    },
  });

  JJ.knitUI = { photoPicker, dialogKit, head, cover, dot, catHtml, img, dd, hex, openWorkLater(id, wip) { openLater = id; JJ.router.go(wip ? "/knit/works" : "/knit/works/done"); } };

  return {
    title: () => (tab === "overview" ? "조안코안" : label(TABS, tab)),
    get nav() { return "knit-" + tab; },
    render, mount,
  };
})();
