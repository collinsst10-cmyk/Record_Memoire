/**
 * 가족일기 — 전체개요 · 가족 이야기 · 사진첩 + 이야기 한 편 보기 (2026-11-29, PC 기준)
 * ---------------------------------------------------------
 * 데이터는 JJ.family (이야기 · 분류). 사진첩은 이야기의 사진을 모아 보여 줄 뿐 따로 저장하지 않음
 * 팝업(dialog.sm): 이야기 쓰기/수정 · 분류 관리 — 껍데기는 조안코안과 같은 JJ.knitUI.dialogKit, 사진 확대는 JJ.overlay.dialog
 * 사진: JJ.cloud.uploadPhoto (드라이브) — 큰 사진 1920px + 작은 사진 720px. 저장을 눌렀을 때만 올림
 */
(function () {
  const D = () => JJ.family;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const TABS = [["overview", "전체개요"], ["stories", "가족 이야기"], ["album", "사진첩"]];
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 이 기기에만 보관돼요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  const MAX_PHOTOS = 40, MAX_PEOPLE = 30, RECENT = 3, STARS = 4, PAGE = 24, PAGE_PHOTOS = 60;
  const href = (k) => (k === "overview" ? "#/family" : `#/family/${k}`);
  const storyHref = (s) => `#/family/story/${encodeURIComponent(s.id)}`;
  const yearOf = (s) => String(s.date).slice(0, 4);
  const todayISO = () => JJ.date.toISO(JJ.date.today());

  let tab = "overview";
  const filter = { year: "", cat: "", person: "", q: "" };
  let shown = PAGE, shownPhotos = PAGE_PHOTOS;

  /* ---------- 조각 ---------- */
  const cover = (s) => (s.photos || []).find((p) => p.id === s.cover) || (s.photos || [])[0] || null;
  function img(p, alt, full) {
    if (!p) return "";
    return p.src ? `<img src="${esc(p.src)}" alt="${esc(alt)}" loading="lazy">`
      : `<img class="photo__drive" data-drive-id="${esc(full ? p.id : p.thumb || p.id)}" alt="${esc(alt)}" loading="lazy">`;
  }
  // 큰 사진이 오기 전에는 작은 사진을 먼저 보여 줌
  const bigImg = (p, alt) => (p.src || !p.thumb ? img(p, alt, true) : `${img(p, "")}${img(p, alt, true)}`);
  const ratio = (p) => (p.w > 0 && p.h > 0 ? Math.min(2.4, Math.max(0.5, p.w / p.h)) : 1.5);
  const line = (xs) => xs.filter(Boolean).map((x) => `<span>${x}</span>`).join("");
  const meta = (s) => line([JJ.date.dot(s.date), esc(D().cat(s.catId).name)]);
  const people = (s) => (s.people || []).map(esc).join(" · ");
  // 사진이 없는 이야기는 글 첫머리를 종이에 적어 둔 모양으로
  const paper = (s) => `<span class="fam-paper"><span>${esc(s.body || s.title)}</span></span>`;
  function card(s, wide) {
    const p = cover(s), who = people(s);
    return `<li class="fam-item" data-flip="${esc(s.id)}"><a class="fam-card${wide ? " fam-card--wide" : ""}" href="${storyHref(s)}">
      <span class="fam-pic">${p ? img(p, "") : paper(s)}</span>
      <span class="fam-meta">${meta(s)}</span>
      <strong class="fam-card__title">${esc(s.title)}</strong>
      ${p && s.body ? `<span class="fam-card__text">${esc(s.body)}</span>` : ""}
      ${who ? `<span class="fam-card__who">${who}</span>` : ""}
    </a></li>`;
  }
  const grid = (xs, wide) => `<ul class="fam-grid${wide ? " fam-grid--wide" : ""}" role="list">${xs.map((s) => card(s, wide)).join("")}</ul>`;
  const addBtn = `<button class="fam-btn fam-btn--navy" type="button" data-add>+ 이야기 쓰기</button>`;
  const empty = (text, btn) => `<div class="fam-empty">${text.startsWith("찾는") ? "" : JJ.ui.scene("family")}<p>${text}</p>${btn || ""}</div>`;
  const more = (n, total) => (total > n ? `<div class="fam-more"><button class="fam-btn" type="button" data-more>더 보기</button></div>` : "");
  const dd = (key, name, text, set) => `<button class="fam-dd${set ? " is-set" : ""}" type="button" data-dd="${key}" aria-haspopup="listbox" aria-expanded="false" aria-label="${name}"><span>${esc(text)}</span></button>`;
  // 원래 비율 그대로 줄을 맞춘 사진들
  const gallery = (xs) => `<ul class="fam-just" role="list">${xs.map(({ p, s, at }) => `<li style="--r:${ratio(p).toFixed(3)}" data-flip="${esc(p.id)}"><button type="button" data-photo="${at}" aria-label="${esc(s.title)} 사진 크게 보기">${img(p, "")}</button></li>`).join("")}</ul>`;

  /* ---------- 화면 3개 ---------- */
  // 영역 하나로 된 화면 (넘치는 목록은 휴대폰에서 영역 안에서만 스크롤 — page-deck.css)
  const one = (name, inner) => `<div class="pg-sec fam-pg" data-pg-sec="${name}">${inner}</div>`;
  function overview() {
    const xs = D().stories(), top = xs[0], head = `<header class="fam-head"><h1>가족일기</h1>${xs.length ? addBtn : ""}</header>`;
    if (!top) return one("가족일기", head + empty("첫 가족 이야기를 기다리고 있어요.", addBtn));
    const p = cover(top), recent = xs.slice(1, 1 + RECENT), stars = xs.filter((s) => s.star).slice(0, STARS), who = people(top);
    // 영역별로 넘겨 보기 (사용자 요청 2026-12-05, page-deck.js): ① 가장 최근 이야기 ② 최근 이야기 ③ 주요 추억
    return `<div class="pg-sec fam-pg fam-pg--lead" data-pg-sec="가족일기">${head}
      <a class="fam-lead" href="${storyHref(top)}">
        <span class="fam-pic">${p ? bigImg(p, "") : paper(top)}</span>
        <span class="fam-lead__text">
          <span class="fam-meta">${line([JJ.date.long(top.date), esc(top.place)])}</span>
          <strong>${esc(top.title)}</strong>
          ${top.body ? `<span class="fam-lead__body">${esc(top.body)}</span>` : ""}
          ${who ? `<span class="fam-card__who">${who}</span>` : ""}
        </span>
      </a></div>
      ${recent.length ? `<section class="pg-sec fam-pg fam-sec" data-pg-sec="최근 이야기"><div class="fam-sec__head"><h2>최근 이야기</h2><a href="${href("stories")}">전체 보기</a></div>${grid(recent)}</section>` : ""}
      ${stars.length ? `<section class="pg-sec fam-pg fam-sec" data-pg-sec="주요 추억"><div class="fam-sec__head"><h2>주요 추억</h2></div>${grid(stars, true)}</section>` : ""}`;
  }
  const years = () => [...new Set(D().stories().map(yearOf))];
  function checkFilter() { // 없어진 연도 · 분류 · 이름은 전체로
    if (filter.year && !years().includes(filter.year)) filter.year = "";
    if (filter.cat && !D().cats().some((c) => c.id === filter.cat)) filter.cat = "";
    if (filter.person && !D().people().includes(filter.person)) filter.person = "";
  }
  const flat = (v) => String(v || "").toLowerCase().replace(/\s+/g, "");
  function found() {
    const q = flat(filter.q);
    return D().stories().filter((s) => (!filter.year || yearOf(s) === filter.year) && (!filter.cat || s.catId === filter.cat)
      && (!filter.person || (s.people || []).includes(filter.person))
      && (!q || [s.title, s.body, s.place, ...(s.people || [])].some((v) => flat(v).includes(q))));
  }
  const filters = () => `${dd("year", "연도", filter.year ? `${filter.year}년` : "전체 연도", filter.year)}${dd("cat", "분류", filter.cat ? D().cat(filter.cat).name : "전체 분류", filter.cat)}${D().people().length ? dd("person", "함께한 사람", filter.person || "함께한 사람", filter.person) : ""}`;
  function list() {
    if (!D().stories().length) return empty("첫 가족 이야기를 기다리고 있어요.", addBtn);
    const xs = found();
    return xs.length ? grid(xs.slice(0, shown)) + more(shown, xs.length) : empty("찾는 이야기가 없어요.", `<button class="fam-link" type="button" data-reset>조건 지우기</button>`);
  }
  function stories() {
    return `<h1 class="fam-sr">가족 이야기</h1>
      <div class="fam-bar">
        <div class="fam-bar__side" data-filters>${filters()}</div>
        <div class="fam-bar__side">
          <input class="fam-search" type="search" data-q value="${esc(filter.q)}" placeholder="이야기 검색" aria-label="이야기 검색" maxlength="60" autocomplete="off">
          <button class="fam-btn" type="button" data-cats>분류 관리</button>${addBtn}
        </div>
      </div>
      <div data-list>${list()}</div>`;
  }
  function album() {
    const xs = D().photos().map((x, at) => ({ ...x, at })), part = xs.slice(0, shownPhotos);
    const groups = [...new Set(part.map((x) => yearOf(x.s)))];
    return `<h1 class="fam-sr">사진첩</h1>${xs.length
      ? groups.map((y) => `<section class="fam-year" data-flip="y${esc(y)}"><h2>${esc(y)}</h2>${gallery(part.filter((x) => yearOf(x.s) === y))}</section>`).join("") + more(shownPhotos, xs.length)
      : empty("가족 이야기에 올린 사진이 여기에 모여요.", addBtn)}`;
  }

  const tabsHtml = (on) => `<nav class="fam-tabs" aria-label="가족일기 메뉴" data-pg-tabs>${TABS.map(([k, l]) => `<a class="fam-tab${k === on ? " is-active" : ""}" href="${href(k)}"${k === on ? ' aria-current="page"' : ""}>${l}</a>`).join("")}${JJ.menuTabs.extra("family")}<i class="fam-tabs__line" aria-hidden="true"></i></nav>
    <p class="fam-sync" data-sync role="status">${SYNC[D().syncState()] || ""}</p>`;

  /* ---------- 두 화면 공통 (메뉴 밑줄 · 저장 상태 · 팝업) ---------- */
  function setup(root, draw) {
    const area = root.querySelector("[data-fam]");
    let alive = true;
    const bar = area.querySelector(".fam-tabs__line");
    const setLine = () => { const a = area.querySelector(".fam-tab.is-active"); bar.style.left = a.offsetLeft + "px"; bar.style.width = a.offsetWidth + "px"; };
    setLine();
    if (document.fonts) document.fonts.ready.then(() => alive && setLine());
    window.addEventListener("resize", setLine);
    const onSync = (e) => { area.querySelector("[data-sync]").textContent = SYNC[e.detail.state] || ""; draw(); };
    const onData = () => { if (alive) draw(); };
    document.addEventListener("jj:family", onData);
    document.addEventListener("jj:family-sync", onSync);
    const kit = JJ.knitUI.dialogKit(root, () => alive);
    return {
      area,
      ...forms(kit),
      redraw(el, html) { JJ.motion.swap(el, () => { el.innerHTML = html; }); JJ.cloud.hydrate(el); },
      free() {
        alive = false;
        kit.shutAll();
        JJ.overlay.closeMenu();
        window.removeEventListener("resize", setLine);
        document.removeEventListener("jj:family", onData);
        document.removeEventListener("jj:family-sync", onSync);
      },
    };
  }

  /* ---------- 사진 확대 (xs: [{ p, s }], link: 이야기로 가는 링크를 보일지) ---------- */
  function zoom(xs, at, link) {
    const many = xs.length > 1;
    const dlg = JJ.overlay.dialog("fam-zoom", "fam-zoom-t", `<div class="fam-zoom__pic" data-pic></div>
      <div class="fam-zoom__bar"><div class="fam-zoom__info"><h2 id="fam-zoom-t"></h2><p data-info></p></div>
        <div class="fam-zoom__acts">${many ? `<button type="button" data-step="-1">이전</button><span data-no aria-live="polite"></span><button type="button" data-step="1">다음</button>` : ""}</div>
        <div class="fam-zoom__acts fam-zoom__acts--end">${link ? `<a data-go href="#family">이야기 보기</a>` : ""}<button type="button" data-close>닫기</button></div></div>`);
    const $ = (q) => dlg.querySelector(q), pic = $("[data-pic]");
    function show(n) {
      at = (n + xs.length) % xs.length;
      const { p, s } = xs[at];
      pic.innerHTML = bigImg(p, `${s.title} 사진`);
      $("#fam-zoom-t").textContent = s.title;
      $("[data-info]").textContent = [JJ.date.long(s.date), s.place, (s.people || []).join(", ")].filter(Boolean).join("  ·  ");
      if (link) $("[data-go]").setAttribute("href", storyHref(s));
      if (many) $("[data-no]").textContent = `${at + 1} / ${xs.length}`;
      JJ.cloud.hydrate(pic);
    }
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("[data-step]");
      if (b) show(at + Number(b.dataset.step));
      else if (e.target === dlg || e.target === pic) dlg.close();
    });
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); dlg.close(); }
      else if (many && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); show(at + (e.key === "ArrowLeft" ? -1 : 1)); }
    });
    show(at);
  }

  /* ---------- 양식 조각: 사진 (추가 · 대표 · 순서 · 빼기) ---------- */
  const shrink = (file) => new Promise((yes, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); yes(cv.toDataURL("image/jpeg", 0.8)); };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error(`${file.name} 파일을 읽을 수 없어요.`)); };
    im.src = url;
  });
  const sizeOf = (url) => new Promise((yes) => { const im = new Image(); im.onload = () => yes({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => yes({}); im.src = url; });
  function photoPicker(box, story, onChange) {
    const items = (story.photos || []).map((p) => ({ key: p.id, p }));
    const done = new Map(); // key → 올린 결과 (저장이 중간에 실패하면 다시 올리지 않음)
    let top = story.cover || "", changed = false, dragging = null;
    const touch = () => { changed = true; onChange(); };
    function tile(x, i) {
      const is = x.key === top;
      return `<div class="fam-up${is ? " is-cover" : ""}" data-key="${esc(x.key)}" draggable="true">
        ${x.p ? img(x.p, "") : `<img src="${esc(x.url)}" alt="">`}
        <div class="fam-up__top"><button type="button" data-top="${esc(x.key)}" aria-pressed="${is}">${is ? "대표 사진" : "대표로"}</button><button type="button" data-drop="${esc(x.key)}" aria-label="${i + 1}번째 사진 삭제">삭제</button></div>
        ${items.length > 1 ? `<div class="fam-up__move"><button type="button" data-move="-1" aria-label="${i + 1}번째 사진을 앞으로"${i ? "" : " disabled"}>앞으로</button><button type="button" data-move="1" aria-label="${i + 1}번째 사진을 뒤로"${i < items.length - 1 ? "" : " disabled"}>뒤로</button></div>` : ""}
      </div>`;
    }
    function paint() {
      if (!items.some((x) => x.key === top)) top = (items[0] || {}).key || "";
      JJ.motion.swap(box, () => {
        box.innerHTML = items.map(tile).join("") + (items.length < MAX_PHOTOS ? `<label class="fam-up fam-up--add"><input type="file" accept="image/*" multiple aria-label="사진 추가"><span>사진 추가</span></label>` : "");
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
      async upload(say) {
        const out = [], list = [...items], fresh = list.filter((x) => x.file).length;
        let coverId = "", n = 0;
        for (const x of list) {
          let p = x.p || done.get(x.key);
          if (x.file) say(`사진 올리는 중 ${++n}/${fresh}`);
          if (!p) {
            const size = await sizeOf(x.url);
            if (!JJ.cloud.enabled) p = { id: D().newId("local"), src: await shrink(x.file) }; // 미리보기: 이 브라우저에만
            else { const ph = await JJ.cloud.uploadPhoto(x.file, 720); p = { id: ph.id, thumb: ph.thumb || "" }; }
            Object.assign(p, size, { name: x.file.name.slice(0, 100) });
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

  function forms({ openDlg }) {
    const head = JJ.knitUI.head;

    /* ---------- 이야기 쓰기 · 수정 ---------- */
    function editStory(s) {
      const isNew = !s, x = s || {}, today = todayISO();
      let saving = false, saved = false, cat = x.catId || "";
      const who = new Set(x.people || []), names = [...new Set([...who, ...D().people()])];
      const catChips = () => `<div class="sm-types" role="group" aria-label="분류">${D().cats().map((c) => `<button class="sm-type" type="button" data-cat="${esc(c.id)}" aria-pressed="${cat === c.id}">${esc(c.name)}</button>`).join("")}</div>`;
      const whoChips = () => names.map((n) => `<button class="sm-type" type="button" data-who="${esc(n)}" aria-pressed="${who.has(n)}">${esc(n)}</button>`).join("");
      const field = (name, text, attrs) => `<div class="sm-f"><label class="sm-lab" for="fam-${name}">${text}</label><input class="sm-in" id="fam-${name}" name="${name}" value="${esc(x[name])}" autocomplete="off" ${attrs || ""}></div>`;
      const snapshot = () => JSON.stringify([f.title.value, f.date.value, f.place.value, f.body.value, f.star.checked, cat, [...who], f.who.value]);
      const onFamily = () => { if (cat && !D().cats().some((c) => c.id === cat)) { const now = s && D().story(s.id); cat = now ? D().cat(now.catId).id : ""; } form.querySelector("[data-catchips]").innerHTML = catChips(); };
      const d = openDlg(`<form class="sm-box" novalidate>${head(isNew ? "이야기 쓰기" : "이야기 수정", "<span data-day></span>")}
        <div class="sm-body fam-form">
          <div>
            <div class="sm-f fam-f-body"><label class="sm-lab" for="fam-body">이야기</label><textarea class="sm-in fam-text" id="fam-body" name="body" maxlength="10000">${esc(x.body)}</textarea></div>
            <div class="sm-f fam-f-pics"><span class="sm-lab">사진</span><div class="fam-ups" data-pics></div></div>
          </div>
          <div>
            ${field("title", '제목 <em class="fam-req">필수</em>', 'maxlength="80"')}
            <div class="fam-two">${field("date", '날짜 <em class="fam-req">필수</em>', `type="date" max="${today}"`)}${field("place", "장소", 'maxlength="80"')}</div>
            <div class="sm-f fam-f-who"><label class="sm-lab" for="fam-who">함께한 사람</label><div class="sm-types" data-whochips role="group" aria-label="함께한 사람">${whoChips()}</div>
              <div class="fam-add"><input class="sm-in" id="fam-who" name="who" maxlength="60" placeholder="이름 입력" autocomplete="off"><button class="sm-btn" type="button" data-who-add>추가</button></div></div>
            <div class="sm-f fam-f-cat"><div class="sm-row"><span class="sm-lab">분류</span><button class="fam-link" type="button" data-cats>분류 관리</button></div><div data-catchips>${catChips()}</div></div>
            <label class="sm-tbd fam-star"><input type="checkbox" name="star"${x.star ? " checked" : ""}>주요 추억으로 남기기</label>
          </div>
        </div>
        <div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
          <div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">저장</button></div>
          <div class="sm-acts" data-ask="leave" hidden><button class="sm-btn" type="button" data-keep>계속 작성</button><button class="sm-btn sm-btn--leave" type="button" data-leave>저장하지 않고 닫기</button></div></div></form>`, {
        cls: "fam-dlg kn-dlg--wide",
        dirty: () => snapshot() !== first || pics.changed(),
        saving: () => saving,
        onClose: () => { document.removeEventListener("jj:family", onFamily); pics.free(); if (!saved && !saving) pics.cancel(); },
      });
      const form = d.dlg.querySelector("form"), err = form.querySelector("[data-err]"), f = form.elements;
      const pics = photoPicker(form.querySelector("[data-pics]"), x, () => { err.textContent = ""; });
      document.addEventListener("jj:family", onFamily);
      if (isNew) f.date.value = today;
      const first = snapshot();
      if (isNew && matchMedia("(pointer: fine)").matches) f.title.focus(); // 휴대폰은 열자마자 키보드가 화면을 가리지 않게
      // 머리에 몇 년 몇 월 며칠의 이야기인지
      const day = () => { form.querySelector("[data-day]").textContent = /^\d{4}-/.test(f.date.value) ? `${JJ.date.long(f.date.value)}의 이야기` : ""; };
      f.date.addEventListener("change", day); day();
      function addWho() {
        const xs = f.who.value.split(/[,·]/).map((n) => n.trim().slice(0, 20)).filter(Boolean);
        xs.forEach((n) => { if (who.size >= MAX_PEOPLE) return; if (!names.includes(n)) names.push(n); who.add(n); });
        f.who.value = "";
        form.querySelector("[data-whochips]").innerHTML = whoChips();
      }
      form.addEventListener("input", () => { err.textContent = ""; });
      f.who.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); addWho(); } });
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const ds = b.dataset;
        if ("cats" in ds) openCats();
        else if ("whoAdd" in ds) { addWho(); f.who.focus(); }
        else if (ds.who) { if (!who.delete(ds.who)) who.add(ds.who); b.setAttribute("aria-pressed", String(who.has(ds.who))); }
        else if (ds.cat) { cat = cat === ds.cat ? "" : ds.cat; form.querySelectorAll("[data-cat]").forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.cat === cat))); }
      });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask();
        const fail = (t, el) => { err.textContent = t; if (el) el.focus(); };
        if (!f.title.value.trim()) return fail("제목을 입력해 주세요.", f.title);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date.value)) return fail("날짜를 확인해 주세요.", f.date);
        if (f.date.value > today) return fail("날짜는 오늘까지 고를 수 있어요.", f.date);
        addWho(); // 적어 두고 추가를 누르지 않은 이름까지
        saving = true;
        const btn = form.querySelector(".sm-btn--save");
        btn.disabled = true;
        try {
          const up = await pics.upload((t) => { btn.textContent = t; });
          if (s && !D().story(s.id)) throw new Error("이미 삭제된 이야기예요.");
          const item = { id: s ? s.id : D().newId("fam"), family: x.family || D().FAMILY, title: f.title.value.trim(), date: f.date.value, people: [...who], place: f.place.value.trim(), catId: cat, body: f.body.value.trim(), star: f.star.checked, photos: up.photos, cover: up.cover };
          if (isNew) item.createdAt = new Date().toISOString();
          saved = true;
          try { D().send([{ coll: "stories", item, edit: !isNew }]); } catch (z) { saved = false; throw z; }
          pics.used(up.photos);
          d.close(true);
          JJ.toast(isNew ? "이야기를 남겼어요." : "이야기를 저장했어요.");
        } catch (z) { fail(z.message || "저장하지 못했어요."); } finally {
          saving = false; btn.disabled = false; btn.textContent = "저장";
          if (!saved && !d.dlg.isConnected) pics.cancel(); // 올리는 사이 다른 화면으로 떠남
        }
      });
    }

    /* ---------- 분류 관리 ---------- */
    function openCats() {
      let del = "";
      function delHtml(c) {
        const n = D().inCat(c.id).length, others = D().cats().filter((y) => y.id !== c.id);
        return `<div class="fam-catmv">${n ? `<label>이야기 ${n}편을 옮길 분류<select class="sm-in" data-to>${others.map((y) => `<option value="${esc(y.id)}"${y.id === "daily" ? " selected" : ""}>${esc(y.name)}</option>`).join("")}</select></label>` : "<span>이 분류를 삭제할까요?</span>"}
          <button class="sm-btn" type="button" data-cat-no>취소</button><button class="sm-btn sm-btn--leave" type="button" data-cat-ok="${esc(c.id)}">${n ? "옮기고 삭제" : "삭제"}</button></div>`;
      }
      const rows = () => { const xs = D().cats(); return xs.map((c) => `<li data-cat-row="${esc(c.id)}"><div class="fam-catrow">
          <input class="sm-in" data-name="${esc(c.id)}" value="${esc(c.name)}" maxlength="20" aria-label="분류 이름" autocomplete="off">
          <button class="sm-btn kn-del" type="button" data-cat-del="${esc(c.id)}"${xs.length < 2 ? " disabled" : ""}>삭제</button></div>
          ${del === c.id ? delHtml(c) : ""}</li>`).join(""); };
      const onFamily = () => paint();
      const d = openDlg(`<div class="sm-box">${head("분류 관리")}
        <div class="sm-body"><ul class="fam-cats" role="list" data-rows>${rows()}</ul>
          <form class="fam-catadd" data-new><div class="fam-catrow"><input class="sm-in" name="name" maxlength="20" placeholder="새 분류" aria-label="새 분류 이름" autocomplete="off"><button class="sm-btn" type="submit">추가</button></div></form></div>
        <div class="sm-foot"><p class="sm-err" role="alert" data-err></p></div></div>`, { cls: "fam-dlg fam-dlg--cats", onClose: () => document.removeEventListener("jj:family", onFamily) });
      document.addEventListener("jj:family", onFamily);
      const $ = (q) => d.dlg.querySelector(q), err = $("[data-err]"), box = $("[data-rows]");
      function paint() {
        const el = document.activeElement, id = el && el.dataset && box.contains(el) ? el.dataset.name : "", typed = id && el.value, at = id && el.selectionStart;
        JJ.motion.swap(box, () => { box.innerHTML = rows(); });
        if (!id) return;
        const n = box.querySelector(`[data-name="${CSS.escape(id)}"]`); // 쓰고 있던 이름은 그대로
        if (n) { n.value = typed; n.focus({ preventScroll: true }); n.setSelectionRange(at, at); }
      }
      const save = (item) => { try { D().send([{ coll: "cats", item }]); } catch (e) { err.textContent = e.message; } };
      const taken = (name, id) => D().cats().some((c) => c.id !== id && flat(c.name) === flat(name));
      function rename(input) {
        const c = D().cats().find((y) => y.id === input.dataset.name), name = input.value.trim();
        if (!c || name === c.name) { if (c) input.value = c.name; return; }
        if (!name || taken(name, c.id)) { err.textContent = name ? "같은 이름의 분류가 있어요." : "분류 이름을 입력해 주세요."; input.value = c.name; return; }
        save({ id: c.id, name, order: c.order });
      }
      d.dlg.addEventListener("input", () => { err.textContent = ""; });
      box.addEventListener("focusout", (e) => { if (e.target.dataset.name && d.dlg.open) rename(e.target); });
      box.addEventListener("keydown", (e) => { if (e.target.dataset.name && e.key === "Enter" && !e.isComposing) { e.preventDefault(); rename(e.target); } });
      $("[data-new]").addEventListener("submit", (e) => {
        e.preventDefault();
        const input = e.target.elements.name, name = input.value.trim();
        if (!name || taken(name)) { err.textContent = name ? "같은 이름의 분류가 있어요." : "분류 이름을 입력해 주세요."; input.focus(); return; }
        save({ id: D().newId("cat"), name, order: Math.max(0, ...D().cats().map((c) => c.order || 0)) + 1 });
        input.value = "";
        input.focus();
      });
      d.dlg.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const ds = b.dataset;
        if (ds.catDel) { del = ds.catDel; paint(); const n = box.querySelector("[data-to], [data-cat-ok]"); if (n) n.focus(); }
        else if ("catNo" in ds) { del = ""; paint(); }
        else if (ds.catOk) {
          const to = box.querySelector("[data-to]");
          del = "";
          try { D().send([{ coll: "cats", id: ds.catOk, del: true, to: to ? to.value : "" }]); JJ.toast("분류를 삭제했어요."); } catch (z) { err.textContent = z.message; }
        }
      });
    }
    return { editStory, openCats };
  }

  JJ.famKit = { photoPicker, zoom }; // 일기장(views/diary.js)도 같은 사진 칸 · 사진 확대를 씀

  /* ---------- 전체개요 · 가족 이야기 · 사진첩 ---------- */
  JJ.views.family = {
    title: () => (tab === "overview" ? "가족일기" : TABS.find(([k]) => k === tab)[1]),
    get nav() { return "family-" + tab; },
    render(params) {
      tab = TABS.some(([k]) => k === params.tab) ? params.tab : "overview";
      shown = PAGE; shownPhotos = PAGE_PHOTOS;
      checkFilter();
      return `<div class="container fam" data-fam>${tabsHtml(tab)}<div data-body>${tab === "overview" ? overview() : tab === "stories" ? one("가족 이야기", stories()) : one("사진첩", album())}</div></div>`;
    },
    mount(root) {
      const my = tab, body = root.querySelector("[data-body]");
      function drawList() {
        body.querySelector("[data-filters]").innerHTML = filters();
        ui.redraw(body.querySelector("[data-list]"), list());
      }
      const ui = setup(root, () => {
        checkFilter();
        if (my === "stories") drawList(); else ui.redraw(body, my === "overview" ? overview() : one("사진첩", album()));
      });
      const item = (value, text, on) => ({ value, on, html: `<span>${esc(text)}</span><em></em>` });
      const pick = (k, all, xs) => ({ items: [item("", all, !filter[k]), ...xs.map(([v, t]) => item(v, t, v === filter[k]))], onPick: (v) => { filter[k] = v; shown = PAGE; drawList(); } });
      const MENUS = {
        year: () => pick("year", "전체 연도", years().map((y) => [y, `${y}년`])),
        cat: () => pick("cat", "전체 분류", D().cats().map((c) => [c.id, c.name])),
        person: () => pick("person", "모두", D().people().map((n) => [n, n])),
      };
      ui.area.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const ds = b.dataset;
        if ("add" in ds) ui.editStory(null);
        else if ("cats" in ds) ui.openCats();
        else if (ds.dd) JJ.overlay.menu(b, MENUS[ds.dd]());
        else if (ds.photo) zoom(D().photos(), Number(ds.photo), true);
        else if ("more" in ds) { if (my === "album") { shownPhotos += PAGE_PHOTOS; ui.redraw(body, one("사진첩", album())); } else { shown += PAGE; drawList(); } }
        else if ("reset" in ds) { Object.assign(filter, { year: "", cat: "", person: "", q: "" }); body.querySelector("[data-q]").value = ""; drawList(); }
      });
      ui.area.addEventListener("input", (e) => { if (!e.target.matches("[data-q]")) return; filter.q = e.target.value; shown = PAGE; ui.redraw(body.querySelector("[data-list]"), list()); });
      return ui.free;
    },
  };

  /* ---------- 이야기 한 편 ---------- */
  JJ.views.familyStory = (function () {
    let id = "";
    const loading = () => JJ.cloud.enabled && ["local", "saving"].includes(D().syncState()); // 드라이브에서 아직 받는 중
    function html() {
      const s = D().story(id);
      if (!s) return `<p class="fam-empty">이야기를 불러오고 있어요.</p>`;
      const ps = s.photos || [], c = cover(s), rest = ps.map((p, at) => ({ p, s, at })).filter((x) => x.p !== c), all = D().stories(), i = all.findIndex((x) => x.id === id), who = people(s);
      const near = (x, text, cls) => (x ? `<a class="${cls}" href="${storyHref(x)}"><small>${text}</small><span>${esc(x.title)}</span></a>` : "<span></span>");
      return `<article class="fam-story">
        <header class="fam-story__head">
          <p class="fam-meta">${line([JJ.date.long(s.date), esc(s.place), esc(D().cat(s.catId).name)])}</p>
          <h1>${esc(s.title)}</h1>
          ${who ? `<p class="fam-story__who">${who}</p>` : ""}
        </header>
        ${c ? `<button class="fam-story__lead" type="button" style="--r:${ratio(c).toFixed(3)}" data-photo="${ps.indexOf(c)}" aria-label="사진 크게 보기">${bigImg(c, s.title)}</button>` : ""}
        ${s.body ? `<p class="fam-story__body">${esc(s.body)}</p>` : ""}
        ${rest.length ? gallery(rest) : ""}
        <div class="fam-story__acts" data-acts><button class="fam-link" type="button" data-edit>수정</button><button class="fam-link" type="button" data-del>삭제</button></div>
        <nav class="fam-near" aria-label="다른 이야기">${near(all[i + 1], "이전 이야기", "fam-near__l")}${near(all[i - 1], "다음 이야기", "fam-near__r")}</nav>
      </article>`;
    }
    return {
      title: () => (D().story(id) || {}).title || "가족 이야기",
      nav: "family-stories",
      render(params) {
        id = params.id;
        if (!D().story(id) && !loading()) return null;
        return `<div class="container fam" data-fam>${tabsHtml("stories")}<div data-body>${one("이야기", html())}</div></div>`;
      },
      mount(root) {
        const body = root.querySelector("[data-body]");
        let left = false, armed = 0;
        const ui = setup(root, () => {
          if (left) return;
          if (D().story(id)) { ui.redraw(body, one("이야기", html())); document.title = `${D().story(id).title} — ${JJ.config.siteName}`; }
          else if (!loading()) { left = true; setTimeout(() => JJ.router.go("/family/stories")); } // 다른 사람이 지웠거나 없는 이야기
        });
        ui.area.addEventListener("click", (e) => {
          const b = e.target.closest("button"), s = D().story(id);
          if (!b || !s) return;
          if (b.dataset.photo) zoom(s.photos.map((p) => ({ p, s })), Number(b.dataset.photo), false);
          else if ("edit" in b.dataset) ui.editStory(s);
          else if ("del" in b.dataset) {
            if (!armed) { // 두 번 눌러 삭제
              b.textContent = "한 번 더 누르면 삭제돼요";
              armed = setTimeout(() => { armed = 0; if (b.isConnected) b.textContent = "삭제"; }, 4000);
              return;
            }
            left = true;
            D().send([{ coll: "stories", id, del: true }]);
            JJ.toast("이야기를 삭제했어요.");
            JJ.router.go("/family/stories");
          }
        });
        return () => { clearTimeout(armed); ui.free(); };
      },
    };
  })();
})();
