/**
 * 조안코안 — 전체개요 · 작품 기록 · 도안 보기(목록은 knit-patterns.js) (2026-11-29, PC 기준)
 * ---------------------------------------------------------
 * 데이터는 JJ.knit (작품 · 작품 종류). 집계 · 통계는 저장하지 않고 등록된 작품에서 매번 계산
 * 팝업(dialog.sm): 작품 상세 · 작품 추가/수정 · 작품 종류 관리(양식 위에 겹쳐 열 수 있음), 사진 확대는 JJ.overlay.dialog
 * 사진: JJ.cloud.uploadPhoto (드라이브) — 큰 사진 1920px + 작은 사진 720px. 저장을 눌렀을 때만 올림
 *       목록은 작은 사진, 상세 · 확대는 큰 사진. 비율 맞춤은 화면(CSS)에서만 하고 사진은 자르지 않음
 */
JJ.views.knit = (function () {
  const D = () => JJ.knit;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const TABS = [["overview", "전체개요"], ["works", "작품 기록"], ["patterns", "도안 보기"]];
  const METHODS = [["crochet", "코바늘"], ["needle", "대바늘"], ["etc", "기타"]];
  const SORTS = [["new", "최신순"], ["old", "오래된순"]];
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 이 기기에만 보관돼요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  // 작품 종류 색: 채도가 낮은 색만
  const COLORS = [["#8FA58A", "세이지"], ["#A9B08A", "올리브"], ["#7F9C98", "유칼립투스"], ["#8FA6BD", "안개 하늘"], ["#7D8CA6", "회청"], ["#A79BB0", "라일락"],
    ["#C9A6A0", "로즈 베이지"], ["#BC8F7F", "테라코타"], ["#B99B78", "캐러멜"], ["#D3BC84", "밀짚"], ["#C9BCA4", "리넨"], ["#B5AE9E", "스톤"]];
  const MAX_PHOTOS = 20, RECENT = 8;
  const people = () => JJ.config.peopleFull || JJ.config.people;
  const label = (xs, k) => (xs.find(([v]) => v === k) || ["", ""])[1];
  const href = (k) => (k === "overview" ? "#/knit" : `#/knit/${k}`);
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : "#B5AE9E");
  const yearOf = (w) => String(w.date).slice(0, 4);
  const todayISO = () => JJ.date.toISO(JJ.date.today());

  let tab = "overview";
  let chartYear = null;
  let openLater = ""; // 도안 화면에서 고른 작품: 작품 기록이 열리면 상세를 띄움
  const filter = { year: "", cat: "", sort: "new", q: "" };

  /* ---------- 조각 ---------- */
  const cover = (w) => (w.photos || []).find((p) => p.id === w.cover) || (w.photos || [])[0] || null;
  function img(p, alt, full) {
    if (!p) return "";
    return p.src ? `<img src="${esc(p.src)}" alt="${esc(alt)}" loading="lazy">`
      : `<img class="photo__drive" data-drive-id="${esc(full ? p.id : p.thumb || p.id)}" alt="${esc(alt)}" loading="lazy">`;
  }
  // 큰 사진이 오기 전에는 작은 사진을 먼저 보여 줌
  const bigImg = (p, alt) => (p.src || !p.thumb ? img(p, alt, true) : `${img(p, "")}${img(p, alt, true)}`);
  const dot = (c) => `<i class="kn-dot" style="background:${hex(c.color)}" aria-hidden="true"></i>`;
  const catHtml = (c) => `<span class="kn-cat">${dot(c)}${esc(c.name)}</span>`;
  function card(w) {
    return `<li class="kn-item" data-flip="${esc(w.id)}"><button class="kn-card" type="button" data-work="${esc(w.id)}">
      <span class="kn-pic">${img(cover(w), w.name)}</span>
      <span class="kn-card__name">${esc(w.name)}</span>
      <span class="kn-card__meta">${catHtml(D().cat(w.catId))}<span>${JJ.date.dot(w.date)}</span></span>
    </button></li>`;
  }
  const grid = (xs) => `<ul class="kn-grid" role="list">${xs.map(card).join("")}</ul>`;
  const addBtn = `<button class="kn-btn kn-btn--navy" type="button" data-add>+ 작품 추가</button>`;
  // 첫 작품 전: 빈 액자를 걸어 둔 벽
  const wall = () => `<div class="kn-wall"><div class="kn-wall__row" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="kn-wall__text"><p>첫 작품이 걸릴 자리예요.</p>${addBtn}</div></div>`;
  const dd = (key, name, text, strong) => `<button class="kn-dd${strong ? " is-set" : ""}" type="button" data-dd="${key}" aria-haspopup="listbox" aria-expanded="false" aria-label="${name}"><span>${esc(text)}</span></button>`;

  /* ---------- 통계 ---------- */
  const years = () => [...new Set(D().works().map(yearOf))].sort().reverse();
  function chartYears() { const y = String(JJ.date.today().getFullYear()), ys = years(); return ys.includes(y) ? ys : [y, ...ys].sort().reverse(); }
  function pickedYear() {
    const ys = chartYears(), y = String(JJ.date.today().getFullYear());
    if (chartYear && ys.includes(chartYear)) return chartYear;
    return years().includes(y) ? y : years()[0] || y;
  }
  function monthChart() {
    const y = pickedYear(), by = Array.from({ length: 12 }, () => []);
    D().works().forEach((w) => { if (yearOf(w) === y) by[Number(w.date.slice(5, 7)) - 1].push(w); });
    const max = Math.max(1, ...by.map((x) => x.length)), sum = by.reduce((s, x) => s + x.length, 0);
    return `<section class="kn-panel" aria-label="월별 작품 완성 현황">
      <div class="kn-panel__head"><h2>월별 작품 완성 현황</h2>${dd("chart", "통계 연도", `${y}년`)}</div>
      <ol class="kn-months" role="list" aria-label="${y}년 ${sum}점">${by.map((xs, i) => `<li class="kn-month" data-month="${i}"${xs.length ? ' tabindex="0"' : ""} aria-label="${i + 1}월 ${xs.length}점">
        <span class="kn-month__plot">${xs.length ? `<b>${xs.length}</b><i style="height:${Math.round((xs.length / max) * 78)}%"></i>` : ""}</span><small>${i + 1}월</small>
        ${xs.length ? `<span class="kn-tip" aria-hidden="true"><em>${i + 1}월 · ${xs.length}점</em>${xs.slice(0, 4).map((w) => `<span>${esc(w.name)}</span>`).join("")}${xs.length > 4 ? `<span>외 ${xs.length - 4}점</span>` : ""}</span>` : ""}
      </li>`).join("")}</ol>
    </section>`;
  }
  function catChart() {
    const n = new Map(), map = new Map();
    D().works().forEach((w) => { const c = D().cat(w.catId); map.set(c.id, c); n.set(c.id, (n.get(c.id) || 0) + 1); });
    const rows = [...map.values()].sort((a, b) => n.get(b.id) - n.get(a.id) || a.order - b.order), max = Math.max(1, ...n.values());
    return `<section class="kn-panel" aria-label="종류별 작품 현황">
      <div class="kn-panel__head"><h2>종류별 작품 현황</h2></div>
      <ul class="kn-bars" role="list">${rows.map((c) => `<li><button type="button" data-cat-go="${esc(c.id || "none")}" aria-label="${esc(c.name)} ${n.get(c.id)}점, 작품 보기"><span class="kn-bars__name">${esc(c.name)}</span><span class="kn-bars__track"><i style="width:${(n.get(c.id) / max) * 100}%;background:${hex(c.color)}"></i></span><b>${n.get(c.id)}</b></button></li>`).join("")}</ul>
    </section>`;
  }

  /* ---------- 화면 2개 ---------- */
  function overview() {
    const xs = D().works(), t = todayISO();
    const stat = (text, n) => `<div class="kn-stat"><dt>${text}</dt><dd>${JJ.num(n)}<small>점</small></dd></div>`;
    return `
      <header class="kn-head">
        <div><h1>조안코안</h1><p>한 코씩 쌓아가는 이야기</p></div>
        <dl class="kn-stats" aria-label="누적 제작 현황">${stat("누적 완성 작품", xs.length)}${stat("올해 완성 작품", xs.filter((w) => w.date.slice(0, 4) === t.slice(0, 4)).length)}${stat("이번 달 완성 작품", xs.filter((w) => w.date.slice(0, 7) === t.slice(0, 7)).length)}</dl>
      </header>
      ${xs.length ? `<div class="kn-panels">${monthChart()}${catChart()}</div>` : ""}
      <section class="kn-sec"><div class="kn-sec__head"><h2>최근 완성 작품</h2>${xs.length ? `<a href="${href("works")}">전체 보기</a>` : ""}</div>${xs.length ? grid(xs.slice(0, RECENT)) : wall()}</section>`;
  }
  const catKey = (w) => D().cat(w.catId).id || "none";
  function catOptions() {
    const used = new Set(D().works().map(catKey));
    return [...D().cats().map((c) => [c.id, c]), ...(used.has("none") ? [["none", D().cat("")]] : [])];
  }
  function checkFilter() { // 없어진 연도 · 분류는 전체로
    if (filter.year && !years().includes(filter.year)) filter.year = "";
    if (filter.cat && !catOptions().some(([k]) => k === filter.cat)) filter.cat = "";
  }
  function found() {
    const q = filter.q.trim().toLowerCase().replace(/\s+/g, "");
    const xs = D().works().filter((w) => (!filter.year || yearOf(w) === filter.year) && (!filter.cat || catKey(w) === filter.cat) && (!q || String(w.name).toLowerCase().replace(/\s+/g, "").includes(q)));
    return filter.sort === "old" ? xs.reverse() : xs;
  }
  const filters = () => { const c = filter.cat && catOptions().find(([k]) => k === filter.cat); return `${dd("year", "연도", filter.year ? `${filter.year}년` : "전체 연도", filter.year)}${dd("cat", "작품 종류", c ? c[1].name : "전체 종류", filter.cat)}`; };
  function list() {
    if (!D().works().length) return wall();
    const xs = found();
    return xs.length ? `<p class="kn-count" role="status">작품 ${xs.length}점</p>${grid(xs)}` : `<div class="kn-none"><p>찾는 작품이 없어요.</p><button class="kn-link" type="button" data-reset>조건 지우기</button></div>`;
  }
  function works() {
    return `<h1 class="kn-sr">작품 기록</h1>
      <div class="kn-bar">
        <div class="kn-bar__l" data-filters>${filters()}</div>
        <div class="kn-bar__r">
          <input class="kn-search" type="search" data-q value="${esc(filter.q)}" placeholder="작품명 검색" aria-label="작품명 검색" maxlength="60" autocomplete="off">
          <span data-sort>${dd("sort", "정렬", label(SORTS, filter.sort))}</span>
          <button class="kn-btn" type="button" data-cats>종류 관리</button>${addBtn}
        </div>
      </div>
      <div data-list>${list()}</div>`;
  }

  /* ---------- 팝업 껍데기 (겹쳐 열 수 있음, 도안 화면도 같이 씀) ---------- */
  const head = (title, sub) => `<div class="sm-head"><div><h2 class="sm-title">${title}</h2>${sub ? `<p class="sm-date">${sub}</p>` : ""}</div><button class="sm-x" type="button" data-close>닫기</button></div>`;
  function dialogKit(root, isAlive) {
    const dialogs = [];
    const shutAll = () => [...dialogs].reverse().forEach((d) => d.close(true));
    // o: { cls, dirty(), saving(), onClose(), onData() }
    function openDlg(html, o) {
      const dlg = document.createElement("dialog"), rootEl = document.documentElement, back = document.activeElement;
      dlg.className = `sm kn-dlg ${o.cls || ""}`;
      dlg.innerHTML = html;
      dlg.setAttribute("aria-labelledby", "kn-dlg-t" + dialogs.length);
      dlg.querySelector(".sm-title").id = "kn-dlg-t" + dialogs.length;
      document.body.appendChild(dlg);
      const backSel = back && back.dataset && back.dataset.work ? `[data-work="${CSS.escape(back.dataset.work)}"]` : "";
      if (!dialogs.length) { rootEl.style.setProperty("--sm-gap", `${innerWidth - rootEl.clientWidth}px`); rootEl.classList.add("sm-lock"); }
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
        if (!force && o.dirty && o.dirty()) { ask("leave", "작성 중인 내용이 있어요. 닫을까요?"); return; }
        dialogs.splice(dialogs.indexOf(me), 1);
        document.removeEventListener("jj:knit", onData);
        dlg.close(); dlg.remove();
        if (!dialogs.length) { rootEl.classList.remove("sm-lock"); rootEl.style.removeProperty("--sm-gap"); }
        if (o.onClose) o.onClose();
        const b = back && back.isConnected ? back : backSel ? root.querySelector(backSel) : null;
        if (b && isAlive()) b.focus({ preventScroll: true });
      }
      const onData = () => { if (o.onData) o.onData(); };
      const me = { dlg, close, ask };
      document.addEventListener("jj:knit", onData);
      dlg.addEventListener("cancel", (e) => { if (e.target !== dlg) return; e.preventDefault(); close(); });
      dlg.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        e.preventDefault(); e.stopPropagation();
        if (e.isComposing) return;
        if (asking()) ask(); else close();
      });
      let downOut = false;
      dlg.addEventListener("pointerdown", (e) => { downOut = e.target === dlg; });
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg) { if (downOut) close(); return; }
        const b = e.target.closest("button");
        if (!b) return;
        if ("close" in b.dataset) close();
        else if ("keep" in b.dataset) ask();
        else if ("leave" in b.dataset) close(true);
      });
      dialogs.push(me);
      JJ.cloud.hydrate(dlg);
      return me;
    }
    return { openDlg, shutAll };
  }

  function render(params) {
    tab = TABS.some(([k]) => k === params.tab) ? params.tab : "overview";
    checkFilter();
    return `
      <div class="container kn" data-kn>
        <nav class="kn-tabs" aria-label="조안코안 메뉴">${TABS.map(([k, l]) => `<a class="kn-tab${k === tab ? " is-active" : ""}" href="${href(k)}"${k === tab ? ' aria-current="page"' : ""}>${l}</a>`).join("")}<i class="kn-tabs__line" aria-hidden="true"></i></nav>
        <p class="kn-sync" data-sync role="status">${SYNC[D().syncState()] || ""}</p>
        <div data-body>${tab === "overview" ? overview() : tab === "works" ? works() : JJ.knitPatterns.html()}</div>
      </div>`;
  }

  function mount(root) {
    const area = root.querySelector("[data-kn]"), body = area.querySelector("[data-body]");
    let alive = true, sub = null;
    const myTab = tab;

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
      body.querySelector("[data-filters]").innerHTML = filters();
      body.querySelector("[data-sort]").innerHTML = dd("sort", "정렬", label(SORTS, filter.sort));
      redraw(body.querySelector("[data-list]"), list());
    }
    function draw() {
      if (!alive) return;
      checkFilter();
      if (myTab === "patterns") sub.draw(); else if (myTab === "works") drawList(); else redraw(body, overview());
    }

    const { openDlg, shutAll } = dialogKit(root, () => alive);

    /* ---------- 작품 상세 ---------- */
    function openWork(id) {
      if (!D().work(id)) return;
      let at = Math.max(0, D().work(id).photos.indexOf(cover(D().work(id))));
      const row = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "");
      function html() {
        const w = D().work(id), ps = w.photos, p = ps[(at = Math.min(at, ps.length - 1))], link = safeUrl(w.link);
        const days = w.start ? JJ.date.diffDays(w.date, JJ.date.parse(w.start)) + 1 : 0;
        const ref = [w.pattern ? `<span class="kn-pre">${esc(w.pattern)}</span>` : "", link ? `<a class="kn-link" href="${esc(link)}" target="_blank" rel="noopener">참고 링크 열기</a>` : ""].filter(Boolean).join("<br>");
        return `<div class="sm-box">${head(esc(w.name), `${catHtml(D().cat(w.catId))}`)}
          <div class="sm-body kn-detail">
            <div class="kn-detail__pics">
              ${p ? `<button class="kn-main" type="button" data-zoom aria-label="사진 크게 보기">${bigImg(p, w.name)}</button>` : ""}
              ${ps.length > 1 ? `<div class="kn-thumbs">${ps.map((x, i) => `<button type="button" data-at="${i}" aria-label="${i + 1}번째 사진" aria-pressed="${i === at}">${img(x, "")}</button>`).join("")}</div>` : ""}
            </div>
            <div class="kn-detail__info">
              <dl class="kn-dl">
                ${row("완성일", JJ.date.long(w.date))}
                ${row("제작자", w.maker === 0 || w.maker === 1 ? esc(people()[w.maker]) : "")}
                ${row("제작 기간", w.start ? `${JJ.date.dot(w.start)} ~ ${JJ.date.dot(w.date)} <small>${days}일</small>` : "")}
                ${row("뜨개 방식", esc(label(METHODS, w.method)))}
                ${row("사용한 실", esc(w.yarn))}
                ${row("사용한 바늘", esc(w.tool))}
                ${row("연결한 도안", w.patternId && D().pattern(w.patternId) ? `<a class="kn-link" href="#/knit/pattern/${esc(w.patternId)}">${esc(D().pattern(w.patternId).name)}</a>` : "")}
                ${row("도안 및 참고 링크", ref)}
              </dl>
              ${w.note ? `<section class="kn-note"><h3>제작 소감 및 메모</h3><p class="kn-pre">${esc(w.note)}</p></section>` : ""}
            </div>
          </div>
          <div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
            <div class="sm-acts kn-acts" data-acts><button class="sm-btn kn-del" type="button" data-del>삭제</button><button class="sm-btn sm-btn--save" type="button" data-edit>수정</button></div>
            <div class="sm-acts" data-ask="del" hidden><button class="sm-btn" type="button" data-keep>취소</button><button class="sm-btn sm-btn--leave" type="button" data-del-ok>작품 삭제</button></div></div></div>`;
      }
      function paint() { d.dlg.innerHTML = html(); d.dlg.querySelector(".sm-title").id = d.dlg.getAttribute("aria-labelledby"); JJ.cloud.hydrate(d.dlg); }
      const d = openDlg(html(), { cls: "kn-dlg--wide", onData: () => { if (D().work(id)) paint(); else d.close(true); } });
      d.dlg.addEventListener("click", (e) => {
        const b = e.target.closest("button"), w = D().work(id);
        if (!b || !w) return;
        if (b.dataset.at) {
          at = Number(b.dataset.at);
          const big = d.dlg.querySelector(".kn-main");
          big.innerHTML = bigImg(w.photos[at], w.name);
          JJ.cloud.hydrate(big);
          d.dlg.querySelectorAll("[data-at]").forEach((x, i) => x.setAttribute("aria-pressed", String(i === at)));
        } else if ("zoom" in b.dataset) zoom(w, at);
        else if ("edit" in b.dataset) { d.close(true); editWork(w); }
        else if ("del" in b.dataset) d.ask("del", "이 작품과 사진을 삭제할까요?");
        else if ("delOk" in b.dataset) { D().send([{ coll: "works", id, del: true }]); JJ.toast("작품을 삭제했어요."); }
      });
    }

    /* ---------- 사진 확대 ---------- */
    function zoom(w, at) {
      const ps = w.photos, many = ps.length > 1;
      const dlg = JJ.overlay.dialog("kn-zoom", "kn-zoom-t", `<h2 class="kn-sr" id="kn-zoom-t">${esc(w.name)} 사진</h2><div class="kn-zoom__pic" data-pic></div>
        <div class="kn-zoom__bar">${many ? `<button type="button" data-step="-1">이전</button><span data-no aria-live="polite"></span><button type="button" data-step="1">다음</button>` : ""}<button type="button" data-close>닫기</button></div>`);
      const pic = dlg.querySelector("[data-pic]");
      function show(n) {
        at = (n + ps.length) % ps.length;
        pic.innerHTML = bigImg(ps[at], `${w.name} ${at + 1}번째 사진`);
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

    /* ---------- 양식 조각: 사진 (추가 · 대표 · 순서 · 빼기) ---------- */
    const shrink = (file) => new Promise((yes, no) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); yes(cv.toDataURL("image/jpeg", 0.8)); };
      im.onerror = () => { URL.revokeObjectURL(url); no(new Error(`${file.name} 파일을 읽을 수 없어요.`)); };
      im.src = url;
    });
    function photoPicker(box, w, onChange) {
      const items = (w.photos || []).map((p) => ({ key: p.id, p }));
      const done = new Map(); // key → 올린 결과 (저장이 중간에 실패하면 다시 올리지 않음)
      let top = w.cover || "", changed = false, dragging = null;
      const touch = () => { changed = true; onChange(); };
      function tile(x, i) {
        const is = x.key === top;
        return `<div class="kn-up${is ? " is-cover" : ""}" data-key="${esc(x.key)}" draggable="true">
          ${x.p ? img(x.p, "") : `<img src="${esc(x.url)}" alt="">`}
          <div class="kn-up__top"><button type="button" data-top="${esc(x.key)}" aria-pressed="${is}">${is ? "대표 사진" : "대표로"}</button><button type="button" data-drop="${esc(x.key)}" aria-label="${i + 1}번째 사진 삭제">삭제</button></div>
          ${items.length > 1 ? `<div class="kn-up__move"><button type="button" data-move="-1" aria-label="${i + 1}번째 사진을 앞으로"${i ? "" : " disabled"}>앞으로</button><button type="button" data-move="1" aria-label="${i + 1}번째 사진을 뒤로"${i < items.length - 1 ? "" : " disabled"}>뒤로</button></div>` : ""}
        </div>`;
      }
      function paint() {
        if (!items.some((x) => x.key === top)) top = (items[0] || {}).key || "";
        JJ.motion.swap(box, () => {
          box.innerHTML = items.map(tile).join("") + (items.length < MAX_PHOTOS ? `<label class="kn-up kn-up--add"><input type="file" accept="image/*" multiple aria-label="작품 사진 추가"><span>사진 추가</span></label>` : "");
        });
        JJ.cloud.hydrate(box);
      }
      function add(files) {
        let bad = "";
        [...files].forEach((file) => {
          if (!file.type.startsWith("image/")) { bad = "사진 파일만 등록할 수 있어요."; return; }
          if (items.length >= MAX_PHOTOS) { bad = `사진은 최대 ${MAX_PHOTOS}장까지 등록할 수 있어요.`; return; }
          items.push({ key: D().newId("new"), file, url: URL.createObjectURL(file) });
        });
        if (bad) JJ.toast(bad);
        touch(); paint();
      }
      box.addEventListener("change", (e) => { if (e.target.files) add(e.target.files); });
      box.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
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
        if (!dragging) { if ([...e.dataTransfer.types].includes("Files")) e.preventDefault(); return; }
        e.preventDefault();
        const t = e.target.closest("[data-key]");
        if (!t || t === dragging) return;
        const all = [...box.querySelectorAll("[data-key]")], r = t.getBoundingClientRect(), fwd = all.indexOf(dragging) < all.indexOf(t);
        if (fwd ? e.clientX < r.left + r.width / 3 : e.clientX > r.right - r.width / 3) return;
        JJ.motion.swap(box, () => box.insertBefore(dragging, fwd ? t.nextSibling : t));
      });
      box.addEventListener("drop", (e) => { e.preventDefault(); if (!dragging && e.dataTransfer.files.length) add(e.dataTransfer.files); });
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
        changed: () => changed,
        count: () => items.length,
        async upload(say) {
          const out = [], fresh = items.filter((x) => x.file).length;
          let coverId = "", n = 0;
          for (const x of items) {
            let p = x.p || done.get(x.key);
            if (x.file) say(`사진 올리는 중 ${++n}/${fresh}`);
            if (!p) {
              if (!JJ.cloud.enabled) p = { id: D().newId("local"), src: await shrink(x.file) }; // 미리보기: 이 브라우저에만
              else { const ph = await JJ.cloud.uploadPhoto(x.file, 720); p = { id: ph.id, thumb: ph.thumb || "" }; }
              p.name = x.file.name.slice(0, 100);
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

    /* ---------- 작품 추가 · 수정 ---------- */
    function editWork(w) {
      const isNew = !w, x = w || {}, today = todayISO();
      let saving = false, saved = false;
      const pick = { cat: x.catId || "", maker: x.maker === 0 || x.maker === 1 ? String(x.maker) : "", method: x.method || "" };
      const chips = (key, xs, aria) => `<div class="sm-types" role="group" aria-label="${aria}">${xs.map(([k, l]) => `<button class="sm-type" type="button" data-pick="${key}" data-v="${esc(k)}" aria-pressed="${pick[key] === String(k)}">${l}</button>`).join("")}</div>`;
      const catChips = () => chips("cat", D().cats().map((c) => [c.id, `${dot(c)}${esc(c.name)}`]), "작품 종류");
      const field = (name, text, attrs) => `<div class="sm-f"><label class="sm-lab" for="kn-${name}">${text}</label><input class="sm-in" id="kn-${name}" name="${name}" value="${esc(x[name])}" autocomplete="off" ${attrs || ""}></div>`;
      const snapshot = () => JSON.stringify([...new FormData(form)].filter(([, v]) => typeof v === "string")) + JSON.stringify(pick);
      const d = openDlg(`<form class="sm-box" novalidate>${head(isNew ? "작품 추가" : "작품 수정")}
        <div class="sm-body kn-form">
          <div>
            <div class="sm-f"><span class="sm-lab">작품 사진 <em class="kn-req">필수</em></span><div class="kn-ups" data-pics></div></div>
            <div class="sm-f"><label class="sm-lab" for="kn-note">제작 소감 및 메모</label><textarea class="sm-in kn-text" id="kn-note" name="note" maxlength="4000">${esc(x.note)}</textarea></div>
          </div>
          <div>
            ${field("name", '작품명 <em class="kn-req">필수</em>', 'maxlength="60"')}
            <div class="sm-f"><div class="sm-row"><span class="sm-lab">작품 종류 <em class="kn-req">필수</em></span><button class="kn-link" type="button" data-cats>종류 관리</button></div><div data-catchips>${catChips()}</div></div>
            <div class="kn-two">${field("date", '완성일 <em class="kn-req">필수</em>', `type="date" max="${today}"`)}${field("start", "제작 시작일", `type="date" max="${today}"`)}</div>
            <p class="sm-note" data-period></p>
            <div class="kn-two"><div class="sm-f"><span class="sm-lab">제작자</span>${chips("maker", people().map((p, i) => [i, esc(p)]), "제작자")}</div><div class="sm-f"><span class="sm-lab">뜨개 방식</span>${chips("method", METHODS, "뜨개 방식")}</div></div>
            <div class="kn-two">${field("yarn", "사용한 실", 'maxlength="200"')}${field("tool", "사용한 바늘", 'maxlength="200"')}</div>
            ${D().patterns().length ? `<div class="sm-f kn-gap"><label class="sm-lab" for="kn-patternId">연결할 도안</label><select class="sm-in" id="kn-patternId" name="patternId"><option value="">선택 안 함</option>${D().patterns().map((p) => `<option value="${esc(p.id)}"${p.id === x.patternId ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>` : ""}
            <div class="kn-two">${field("pattern", "도안 이름 · 설명", 'maxlength="300"')}${field("link", "참고 링크", 'type="url" maxlength="500" placeholder="https://"')}</div>
          </div>
        </div>
        <div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
          <div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">저장</button></div>
          <div class="sm-acts" data-ask="leave" hidden><button class="sm-btn" type="button" data-keep>계속 작성</button><button class="sm-btn sm-btn--leave" type="button" data-leave>저장하지 않고 닫기</button></div></div></form>`, {
        cls: "kn-dlg--wide",
        dirty: () => snapshot() !== first || pics.changed(),
        saving: () => saving,
        onClose: () => { pics.free(); if (!saved) pics.cancel(); },
        onData: () => { if (pick.cat && !D().cats().some((c) => c.id === pick.cat)) { const now = w && D().work(w.id); pick.cat = now && D().cat(now.catId).id; } form.querySelector("[data-catchips]").innerHTML = catChips(); },
      });
      const form = d.dlg.querySelector("form"), err = form.querySelector("[data-err]"), f = form.elements;
      const pics = photoPicker(form.querySelector("[data-pics]"), x, () => { err.textContent = ""; });
      if (isNew) f.date.value = today;
      const period = () => { const a = f.start.value, b = f.date.value; form.querySelector("[data-period]").textContent = a && b && a <= b ? `제작 기간 ${JJ.date.diffDays(b, JJ.date.parse(a)) + 1}일` : ""; };
      period();
      const first = snapshot();
      if (isNew) f.name.focus();
      form.addEventListener("input", () => { err.textContent = ""; period(); });
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if ("cats" in b.dataset) { openCats(); return; }
        const k = b.dataset.pick;
        if (!k) return;
        pick[k] = pick[k] === b.dataset.v && k !== "cat" ? "" : b.dataset.v; // 선택 항목은 다시 누르면 지움
        form.querySelectorAll(`[data-pick="${k}"]`).forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.v === pick[k])));
        err.textContent = "";
      });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask();
        const fail = (t, el) => { err.textContent = t; if (el) el.focus(); };
        const date = f.date.value, start = f.start.value;
        if (!f.name.value.trim()) return fail("작품명을 입력해 주세요.", f.name);
        if (!pics.count()) return fail("작품 사진을 한 장 이상 추가해 주세요.", form.querySelector("[data-pics] input"));
        if (!pick.cat) return fail("작품 종류를 골라 주세요.", form.querySelector('[data-pick="cat"]'));
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("완성일을 확인해 주세요.", f.date);
        if (date > today) return fail("완성일은 오늘까지 고를 수 있어요.", f.date);
        if (start && start > date) return fail("제작 시작일은 완성일보다 늦을 수 없어요.", f.start);
        let link = f.link.value.trim();
        if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
        if (link) { try { new URL(link); } catch (z) { return fail("참고 링크 주소를 확인해 주세요.", f.link); } }
        saving = true;
        const btn = form.querySelector(".sm-btn--save");
        btn.disabled = true;
        try {
          const up = await pics.upload((t) => { btn.textContent = t; });
          if (w && !D().work(w.id)) throw new Error("이미 삭제된 작품이에요.");
          const item = { id: w ? w.id : D().newId("kn"), name: f.name.value.trim(), catId: pick.cat, date, start, photos: up.photos, cover: up.cover, maker: pick.maker === "" ? null : Number(pick.maker), method: pick.method, note: f.note.value.trim(), link };
          ["yarn", "tool", "pattern"].forEach((k) => { item[k] = f[k].value.trim(); });
          if (f.patternId) item.patternId = f.patternId.value;
          if (isNew) item.createdAt = new Date().toISOString();
          D().send([{ coll: "works", item, edit: !isNew }]);
          saved = true;
          pics.used(up.photos);
          d.close(true);
          JJ.toast(isNew ? "작품을 추가했어요." : "작품을 저장했어요.");
        } catch (z) { fail(z.message || "저장하지 못했어요."); } finally { saving = false; btn.disabled = false; btn.textContent = "저장"; }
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
        <div class="sm-foot"><p class="sm-err" role="alert" data-err></p></div></div>`, {
        cls: "kn-dlg--cats",
        onData: () => paint(),
      });
      const $ = (s) => d.dlg.querySelector(s), err = $("[data-err]"), box = $("[data-rows]");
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
      const save = (item) => { try { D().send([{ coll: "cats", item }]); } catch (e) { err.textContent = e.message; } };
      const taken = (name, id) => D().cats().some((c) => c.id !== id && c.name.replace(/\s/g, "") === name.replace(/\s/g, ""));
      const full = (c, more) => ({ id: c.id, name: c.name, color: c.color, order: c.order, ...more });
      function rename(input) {
        const c = D().cats().find((y) => y.id === input.dataset.name), name = input.value.trim();
        if (!c || name === c.name) { if (c) input.value = c.name; return; }
        if (!name || taken(name, c.id)) { err.textContent = name ? "같은 이름의 종류가 있어요." : "종류 이름을 입력해 주세요."; input.value = c.name; return; }
        save(full(c, { name }));
      }
      d.dlg.addEventListener("input", () => { err.textContent = ""; });
      box.addEventListener("focusout", (e) => { if (e.target.dataset.name && d.dlg.open) rename(e.target); });
      box.addEventListener("keydown", (e) => { if (e.target.dataset.name && e.key === "Enter" && !e.isComposing) { e.preventDefault(); rename(e.target); } });
      $("[data-new]").addEventListener("submit", (e) => {
        e.preventDefault();
        const input = e.target.elements.name, name = input.value.trim(), xs = D().cats();
        if (!name) { err.textContent = "종류 이름을 입력해 주세요."; input.focus(); return; }
        if (taken(name)) { err.textContent = "같은 이름의 종류가 있어요."; input.focus(); return; }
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
          try { D().send([{ coll: "cats", id: s.catOk, del: true, to: to ? to.value : "" }]); JJ.toast("작품 종류를 삭제했어요."); } catch (z) { err.textContent = z.message; }
        }
      });
    }

    /* ---------- 이벤트 ---------- */
    const item = (value, text, on, c) => ({ value, on, html: `${c ? dot(c) : ""}<span>${esc(text)}</span><em></em>` });
    const MENUS = {
      chart: () => ({ items: chartYears().map((y) => item(y, `${y}년`, y === pickedYear())), onPick: (v) => { chartYear = v; draw(); } }),
      year: () => ({ items: [item("", "전체 연도", !filter.year), ...years().map((y) => item(y, `${y}년`, y === filter.year))], onPick: (v) => { filter.year = v; drawList(); } }),
      cat: () => ({ items: [item("", "전체 종류", !filter.cat), ...catOptions().map(([k, c]) => item(k, c.name, k === filter.cat, c))], onPick: (v) => { filter.cat = v; drawList(); } }),
      sort: () => ({ items: SORTS.map(([k, l]) => item(k, l, k === filter.sort)), onPick: (v) => { filter.sort = v; drawList(); } }),
    };
    function onClick(e) {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if (s.work) openWork(s.work);
      else if ("add" in s) editWork(null);
      else if ("cats" in s) openCats();
      else if (s.dd) JJ.overlay.menu(b, MENUS[s.dd]());
      else if (s.catGo) { Object.assign(filter, { year: "", cat: s.catGo, q: "" }); JJ.router.go("/knit/works"); }
      else if ("reset" in s) { Object.assign(filter, { year: "", cat: "", q: "" }); body.querySelector("[data-q]").value = ""; drawList(); }
    }
    const onInput = (e) => { if (!e.target.matches("[data-q]")) return; filter.q = e.target.value; redraw(body.querySelector("[data-list]"), list()); };
    const onSync = (e) => { const el = area.querySelector("[data-sync]"); if (el) el.textContent = SYNC[e.detail.state] || ""; };
    if (myTab === "patterns") sub = JJ.knitPatterns.mount({ body, openDlg, openCats, redraw });
    if (openLater && myTab === "works") { const id = openLater; setTimeout(() => alive && openWork(id)); }
    openLater = "";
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

  JJ.knitUI = { dialogKit, head, dot, catHtml, img, dd, hex, openWorkLater(id) { openLater = id; JJ.router.go("/knit/works"); } };

  return {
    title: () => (tab === "overview" ? "조안코안" : label(TABS, tab)),
    get nav() { return "knit-" + tab; },
    render, mount,
  };
})();
