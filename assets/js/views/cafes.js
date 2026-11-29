/**
 * 카페탐방 — 전체개요 · 가보고 싶은 카페 · 방문 기록 · 카페 지도 (2026-11-29, PC 기준)
 * ---------------------------------------------------------
 * 데이터는 JJ.cafes (카페 · 방문 · 평가를 나눠 저장). 카페 정보는 한 번만 두고 방문 기록은 cafeId 로 연결
 * 팝업 하나(dialog)를 같이 씀: 카페 상세 · 방문 기록 상세 · 카페 등록/수정 · 방문 기록 등록/수정
 * 사진: JJ.cloud.uploadPhoto (드라이브) · 영상: 서버 majiUpload (6MB 이하). 저장을 눌렀을 때만 올림
 * 외부 서비스 (무료 · 키 없음): 지도 Leaflet(cdnjs) + OpenStreetMap, 위치 찾기 Nominatim (누르거나 저장할 때만, 1초에 1번 이하)
 */
JJ.views.cafes = (function () {
  const D = () => JJ.cafes;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const TABS = [["overview", "전체개요"], ["wish", "가보고 싶은 카페"], ["visits", "방문 기록"], ["map", "카페 지도"]];
  const AGAIN = [["yes", "다시 갈래요"], ["maybe", "글쎄요"], ["no", "한 번이면 충분해요"]];
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 이 기기에만 보관돼요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  const MAX_MEDIA = 20, MAX_VIDEO = 6 * 1024 * 1024;
  const people = () => JJ.config.peopleFull || JJ.config.people;
  const label = (xs, k) => (xs.find(([v]) => v === k) || ["", ""])[1];
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const won = (n) => `${JJ.num(n)}원`;
  const href = (k) => (k === "overview" ? "#/cafes" : `#/cafes/${k}`);
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");

  let tab = "overview";
  let mapFilter = "all";

  // 로그인한 사람이 두 사람 중 누구인지 (0 김준호 · 1 김조안 · 모르면 null)
  function me() {
    const u = JJ.cloud.user && JJ.cloud.user();
    const i = u && u.name ? JJ.config.people.findIndex((p) => p && u.name.includes(p)) : -1;
    return i >= 0 ? i : null;
  }
  const whoName = (c) => (c.by === 0 || c.by === 1 ? people()[c.by] : c.byName || "");

  /* ---------- 사진 ---------- */
  const isVideo = (m) => m.type === "video";
  function img(m, alt, full) {
    if (!m) return "";
    return m.src ? `<img src="${esc(m.src)}" alt="${esc(alt)}" loading="lazy">`
      : `<img class="photo__drive" data-drive-id="${esc(full ? m.id : m.thumb || m.id)}" alt="${esc(alt)}" loading="lazy">`;
  }
  const photosOf = (v) => (v.media || []).filter((m) => !isVideo(m));
  const visitCover = (v) => photosOf(v).find((m) => m.id === v.cover) || photosOf(v)[0] || null;
  const cafeCover = (c) => c.image || D().visits(c.id).map(visitCover).find(Boolean) || null;

  /* ---------- 글 조각 ---------- */
  // 지역: 주소의 앞 두 마디 (서울특별시 성동구 … → 서울 성동구)
  function region(a) {
    const t = String(a || "").trim().split(/\s+/);
    if (!t[0]) return "";
    t[0] = t[0].replace(/(특별자치시|특별자치도|특별시|광역시)$/, "").replace(/^경상남도$/, "경남").replace(/^경상북도$/, "경북").replace(/^전라남도$/, "전남").replace(/^전라북도$/, "전북").replace(/^충청남도$/, "충남").replace(/^충청북도$/, "충북").replace(/^(경기|강원)도$/, "$1");
    return t.slice(0, 2).join(" ");
  }
  const stars = (n) => (n == null ? "" : `<span class="cf-star"><span aria-hidden="true">★</span><span class="cf-sr">평점</span> ${Number(n).toFixed(1)}</span>`);
  const starRow = (n) => `<span class="cf-stars" role="img" aria-label="별점 ${n}점">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "is-on" : ""}">★</i>`).join("")}</span>`;
  const dots = (xs) => xs.filter(Boolean).join('<i class="cf-dot" aria-hidden="true">·</i>');
  const frame = (m, name) => (m ? `<span class="cf-pic">${img(m, name)}</span>` : `<span class="cf-pic cf-pic--none"><span>${esc(name)}</span></span>`);

  /* ---------- 카드 ---------- */
  function cafeCard(c) {
    return `<li class="cf-item" data-flip="${esc(c.id)}"><button class="cf-card" type="button" data-cafe="${esc(c.id)}">
      ${frame(cafeCover(c), c.name)}
      <span class="cf-card__name">${esc(c.name)}</span>
      <span class="cf-card__meta">${dots([esc(region(c.address)), esc(whoName(c)), c.createdAt ? `${JJ.date.dot(JJ.date.toISO(new Date(c.createdAt)))} 등록` : ""])}</span>
      ${c.reason ? `<span class="cf-card__note">${esc(c.reason)}</span>` : ""}
    </button></li>`;
  }
  function visitCard(v) {
    const c = D().cafe(v.cafeId), all = D().visits(c.id), nth = all.length - all.findIndex((x) => x.id === v.id);
    return `<li class="cf-item" data-flip="${esc(v.id)}"><button class="cf-card" type="button" data-visit="${esc(v.id)}">
      ${frame(visitCover(v) || c.image, c.name)}
      <span class="cf-card__row"><span class="cf-card__name">${esc(c.name)}</span>${stars(D().visitStars(v.id))}</span>
      <span class="cf-card__meta">${dots([esc(region(c.address)), JJ.date.dot(v.date), all.length > 1 ? `${nth}번째 방문` : ""])}</span>
    </button></li>`;
  }
  const grid = (cards) => `<ul class="cf-grid" role="list">${cards.join("")}</ul>`;
  const empty = (text) => `<p class="cf-empty">${text}</p>`;
  const addWish = `<button class="cf-btn cf-btn--navy" type="button" data-add-wish>+ 카페 추가</button>`;
  const addVisit = `<button class="cf-btn cf-btn--navy" type="button" data-add-visit>+ 방문 기록 추가</button>`;

  /* ---------- 화면 4개 ---------- */
  const bodies = {
    overview() {
      const seen = D().visited(), wish = D().wishes(), again = seen.filter((c) => D().again(c.id));
      const stat = (n, text, k) => `<a class="cf-stat" href="${href(k)}"><span>${text}</span><strong>${JJ.num(n)}</strong></a>`;
      const sec = (title, k, html) => `<section class="cf-sec"><div class="cf-sec__head"><h2>${title}</h2><a href="${href(k)}">전체 보기</a></div>${html}</section>`;
      return `
        <header class="cf-head">
          <div>
            <p class="cf-head__en">OUR COFFEE JOURNEY</p>
            <h1>우리의 카페 이야기</h1>
            <p class="cf-head__desc">커피 한 잔과 함께 쌓아가는 우리의 순간들.</p>
          </div>
          <div class="cf-statbar" aria-label="카페탐방 현황">${stat(seen.length, "방문한 카페", "visits")}${stat(wish.length, "가보고 싶은 카페", "wish")}${stat(again.length, "다시 가고 싶은 카페", "visits")}</div>
        </header>
        ${sec("최근 방문한 카페", "visits", seen.length ? grid(seen.slice(0, 3).map((c) => visitCard(D().visits(c.id)[0]))) : empty("아직 방문 기록이 없어요."))}
        ${sec("가보고 싶은 카페", "wish", wish.length ? grid(wish.slice(0, 3).map(cafeCard)) : empty("가보고 싶은 카페를 등록해 보세요."))}`;
    },
    wish() {
      const xs = D().wishes();
      return `<div class="cf-bar"><h1>가보고 싶은 카페 <small>${xs.length}</small></h1>${addWish}</div>${xs.length ? grid(xs.map(cafeCard)) : empty("아직 등록한 카페가 없어요. 함께 가보고 싶은 카페를 추가해 보세요.")}`;
    },
    visits() {
      const xs = D().visits();
      return `<div class="cf-bar"><h1>방문 기록 <small>${xs.length}</small></h1>${addVisit}</div>${xs.length ? grid(xs.map(visitCard)) : empty("아직 방문 기록이 없어요. 함께 다녀온 카페를 남겨 보세요.")}`;
    },
    map() {
      return `<div class="cf-bar"><h1>카페 지도</h1><div class="cf-seg" role="group" aria-label="지도에 표시할 카페">${[["all", "전체"], ["seen", "방문한 카페"], ["wish", "가보고 싶은 카페"]].map(([k, l]) => `<button type="button" data-map-filter="${k}" aria-pressed="${mapFilter === k}">${k === "all" ? "" : `<i class="cf-key cf-key--${k}" aria-hidden="true"></i>`}${l}</button>`).join("")}</div></div>
        <div class="cf-map" data-map role="region" aria-label="카페 지도"></div>
        <p class="cf-noloc" data-noloc></p>`;
    },
  };
  const noloc = () => {
    const xs = D().cafes().filter((c) => c.lat == null);
    return xs.length ? `위치가 없는 카페 ${xs.length}곳 · ${xs.map((c) => `<button type="button" data-cafe="${esc(c.id)}">${esc(c.name)}</button>`).join(" ")}` : "";
  };

  /* ---------- 위치 (Nominatim) ---------- */
  let nomiLast = 0;
  const geoCache = new Map();
  async function nomi(path) {
    if (geoCache.has(path)) return geoCache.get(path);
    const wait = Math.max(0, nomiLast + 1100 - Date.now()); // 이용 정책: 1초에 1번 이하
    nomiLast = Date.now() + wait;
    if (wait) await new Promise((r) => setTimeout(r, wait));
    let res;
    try { res = await fetch("https://nominatim.openstreetmap.org/" + path + "&format=jsonv2&addressdetails=1&accept-language=ko", { headers: { Accept: "application/json" } }); } catch (e) { res = null; }
    if (!res || !res.ok) throw new Error("위치 검색 서버에 연결하지 못했어요. 지도를 눌러 위치를 정할 수 있어요.");
    const v = await res.json();
    geoCache.set(path, v);
    return v;
  }
  function addrText(r) {
    const a = r.address || {};
    const parts = [a.country_code && a.country_code !== "kr" ? a.country : "", a.province || a.state, a.city || a.town || a.county, a.borough || a.city_district, a.road ? "" : a.suburb || a.quarter || a.neighbourhood || a.village, a.road, a.house_number];
    return [...new Set(parts.filter(Boolean))].join(" ") || r.display_name || "";
  }
  // 층 · 호 · 괄호는 빼고 찾음 (못 찾으면 원래 글로 한 번 더)
  async function findPlaces(q) {
    const plain = q.replace(/\([^)]*\)/g, " ").replace(/\s(지하\s*)?[A-Za-z]?\d+\s*(층|호)(?=\s|,|$)/g, " ").replace(/\s+/g, " ").trim();
    let xs = await nomi("search?limit=5&q=" + encodeURIComponent(plain));
    if (!xs.length && plain !== q.trim()) xs = await nomi("search?limit=5&q=" + encodeURIComponent(q.trim()));
    return xs.map((r) => ({ lat: Number(r.lat), lng: Number(r.lon), name: r.name || "", address: addrText(r) })).filter((x, i, all) => all.findIndex((y) => y.name === x.name && y.address === x.address) === i); // 같은 길의 조각들은 하나로
  }

  /* ---------- 지도 (Leaflet) ---------- */
  const LEAF = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";
  let leafP = null;
  function loadLeaflet() {
    if (window.L && window.L.map) return Promise.resolve(window.L);
    if (!leafP) leafP = new Promise((ok, no) => {
      const css = document.createElement("link"); css.rel = "stylesheet"; css.href = LEAF + "leaflet.css"; document.head.appendChild(css);
      const sc = document.createElement("script"); sc.src = LEAF + "leaflet.js"; sc.onload = () => ok(window.L); sc.onerror = () => { leafP = null; no(new Error("지도를 불러오지 못했어요.")); };
      document.head.appendChild(sc);
    });
    return leafP;
  }
  function makeMap(L, el) {
    const map = L.map(el, { scrollWheelZoom: false });
    map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> 기여자' }).addTo(map);
    map.on("click", () => map.scrollWheelZoom.enable()); // 눌러야 휠 확대 (화면 스크롤과 충돌 방지)
    el.addEventListener("mouseleave", () => map.scrollWheelZoom.disable());
    return map;
  }
  const pin = (L, kind) => L.divIcon({ className: "cf-pinwrap", html: `<span class="cf-pin cf-pin--${kind}"></span>`, iconSize: [26, 32], iconAnchor: [13, 32], popupAnchor: [0, -30] });
  const KOREA = [[36.2, 127.9], 7];
  const gmap = (c) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(c.address ? `${c.name} ${c.address}` : c.lat != null ? `${c.lat},${c.lng}` : c.name);

  /* ---------- 모핑: 하위 메뉴를 옮기거나 목록이 바뀌어도 같은 카드 · 밑줄이 제자리에서 이어져 움직임 ---------- */
  // 공통 모션 엔진(JJ.motion)이 있으면 라우터가 이어 주므로 여기서는 하지 않음
  let last = null; // { rects, line }
  function snap(root) {
    const rects = new Map(), y = window.scrollY;
    root.querySelectorAll("[data-flip]").forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) rects.set(el.dataset.flip, { x: r.left, y: r.top + y, w: r.width, h: r.height }); });
    const l = root.querySelector(".cf-tab.is-active"), b = l && l.getBoundingClientRect();
    return { rects, line: b && { x: b.left, w: b.width }, at: Date.now() };
  }
  function morph(root, from) {
    if (!from || JJ.motion || reduce() || matchMedia("(max-width: 880px)").matches) return;
    const opt = { duration: 420, easing: "cubic-bezier(.22,.75,.25,1)" };
    const line = root.querySelector(".cf-tabs__line");
    const cur = root.querySelector(".cf-tab.is-active");
    if (line && from.line && cur) {
      const b = cur.getBoundingClientRect();
      if (Math.abs(b.left - from.line.x) > 1) line.animate([{ transform: `translateX(${from.line.x - b.left}px)`, width: `${from.line.w}px` }, { transform: "none", width: `${b.width}px` }], opt);
    }
    if (!from.rects.size) return;
    requestAnimationFrame(() => { // 화면 맨 위로 옮긴 다음의 자리를 기준으로
      const y = window.scrollY;
      root.querySelectorAll("[data-flip]").forEach((el) => {
        const a = from.rects.get(el.dataset.flip), r = el.getBoundingClientRect();
        if (!r.width) return;
        if (!a) { el.animate([{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "none" }], { ...opt, duration: 300 }); return; }
        const dx = a.x - r.left, dy = a.y - (r.top + y);
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(a.w - r.width) < 1) return;
        el.style.transformOrigin = "0 0";
        el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${a.w / r.width})` }, { transform: "none" }], opt);
      });
    });
  }

  function render(params) {
    tab = TABS.some(([k]) => k === params.tab) ? params.tab : "overview";
    return `
      <div class="container cf" data-cf>
        <nav class="cf-tabs" aria-label="카페탐방 메뉴">${TABS.map(([k, l]) => `<a class="cf-tab${k === tab ? " is-active" : ""}" href="${href(k)}"${k === tab ? ' aria-current="page"' : ""}>${l}</a>`).join("")}<i class="cf-tabs__line" aria-hidden="true"></i></nav>
        <p class="cf-sync" data-sync role="status">${SYNC[D().syncState()] || ""}</p>
        <div data-body>${bodies[tab]()}</div>
      </div>`;
  }

  function mount(root) {
    const area = root.querySelector("[data-cf]"), body = area.querySelector("[data-body]");
    let alive = true, map = null, L = null, pins = null, closeDlg = null;

    /* 밑줄 위치 */
    const line = area.querySelector(".cf-tabs__line");
    const setLine = () => { const a = area.querySelector(".cf-tab.is-active"); line.style.left = a.offsetLeft + "px"; line.style.width = a.offsetWidth + "px"; };
    setLine();
    document.fonts && document.fonts.ready.then(() => alive && setLine());
    window.addEventListener("resize", setLine);
    morph(area, last && Date.now() - last.at < 1000 ? last : null);
    last = null;

    function draw() {
      if (!alive) return;
      if (tab === "map") { drawPins(); return; }
      const from = snap(area), paint = () => { body.innerHTML = bodies[tab](); };
      if (JJ.motion && JJ.motion.swap) JJ.motion.swap(body, paint); else paint();
      JJ.cloud.hydrate(body);
      morph(area, from);
    }

    /* ---------- 지도 화면 ---------- */
    let fitted = false;
    function drawPins() {
      const note = body.querySelector("[data-noloc]");
      if (note) note.innerHTML = noloc();
      if (!map) return;
      const keep = [...pins.getLayers()].find((m) => m.isPopupOpen && m.isPopupOpen());
      const keepId = keep && keep.cafeId;
      pins.clearLayers();
      const at = [];
      D().cafes().forEach((c) => {
        if (c.lat == null) return;
        const kind = D().isVisited(c) ? "seen" : "wish";
        if (mapFilter !== "all" && mapFilter !== kind) return;
        at.push([c.lat, c.lng]);
        const m = L.marker([c.lat, c.lng], { icon: pin(L, kind), title: c.name, alt: c.name, riseOnHover: true });
        m.cafeId = c.id;
        m.bindPopup(() => popup(c.id), { minWidth: 220, maxWidth: 220 }).addTo(pins);
        if (c.id === keepId) m.openPopup();
      });
      if (!fitted) { fitted = true; if (at.length) map.fitBounds(at, { padding: [50, 50], maxZoom: 15 }); else map.setView(...KOREA); }
    }
    function popup(id) {
      const c = D().cafe(id), el = document.createElement("div");
      if (!c) return el;
      const vs = D().visits(c.id);
      el.className = "cf-pop";
      el.innerHTML = `${cafeCover(c) ? frame(cafeCover(c), c.name) : ""}
        <p class="cf-pop__state"><i class="cf-key cf-key--${vs.length ? "seen" : "wish"}" aria-hidden="true"></i>${vs.length ? `방문한 카페${vs.length > 1 ? ` · ${vs.length}번 방문` : ""}` : "가보고 싶은 카페"}</p>
        <p class="cf-pop__name">${esc(c.name)} ${stars(D().cafeStars(c.id))}</p>
        <p class="cf-pop__meta">${[esc(c.address), vs.length ? `최근 방문 ${JJ.date.dot(vs[0].date)}` : esc(c.reason)].filter(Boolean).join("<br>")}</p>
        <button class="cf-link" type="button" data-cafe="${esc(c.id)}">상세 정보</button>`;
      setTimeout(() => JJ.cloud.hydrate(el));
      return el;
    }
    if (tab === "map") (async () => {
      const el = body.querySelector("[data-map]");
      drawPins();
      try { L = await loadLeaflet(); } catch (e) { if (alive) el.innerHTML = empty("지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."); return; }
      if (!alive) return;
      map = makeMap(L, el);
      pins = L.layerGroup().addTo(map);
      drawPins();
    })();

    /* ---------- 팝업 껍데기 ---------- */
    // o: { cls, dirty(), saving(), onClose() } → { dlg, close, ask }
    function openDlg(html, o) {
      o = o || {};
      if (closeDlg) closeDlg(true);
      const dlg = document.createElement("dialog");
      dlg.className = `sm cf-dlg ${o.cls || ""}`;
      dlg.innerHTML = html;
      document.body.appendChild(dlg);
      const back = document.activeElement;
      const backSel = back && back.dataset ? (back.dataset.cafe ? `[data-cafe="${CSS.escape(back.dataset.cafe)}"]` : back.dataset.visit ? `[data-visit="${CSS.escape(back.dataset.visit)}"]` : "") : "";
      const rootEl = document.documentElement;
      rootEl.style.setProperty("--sm-gap", `${innerWidth - rootEl.clientWidth}px`);
      rootEl.classList.add("sm-lock");
      dlg.showModal();
      void dlg.offsetWidth;
      dlg.classList.add("is-in");
      const acts = () => dlg.querySelector("[data-acts]"), askEl = () => dlg.querySelector("[data-ask]");
      function ask(on) {
        if (!askEl()) return;
        acts().hidden = on; askEl().hidden = !on;
        const err = dlg.querySelector("[data-err]");
        err.textContent = on ? "작성 중인 내용이 있어요. 닫을까요?" : "";
        if (on) askEl().querySelector("[data-keep]").focus();
      }
      function close(force) {
        if (!dlg.isConnected) return;
        if (!force && o.saving && o.saving()) return;
        if (!force && o.dirty && o.dirty()) return ask(true);
        closeDlg = null;
        document.removeEventListener("jj:cafes", onData);
        dlg.close(); dlg.remove();
        rootEl.classList.remove("sm-lock"); rootEl.style.removeProperty("--sm-gap");
        if (o.onClose) o.onClose();
        const b = back && back.isConnected ? back : backSel ? root.querySelector(backSel) : null;
        if (b && alive) b.focus({ preventScroll: true });
      }
      const onData = () => { if (o.onData) o.onData(dlg, close); };
      document.addEventListener("jj:cafes", onData);
      dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
      dlg.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (!e.isComposing) { if (askEl() && !askEl().hidden) ask(false); else close(); } } });
      let downOut = false;
      dlg.addEventListener("pointerdown", (e) => { downOut = e.target === dlg; });
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg) { if (downOut) close(); return; }
        const b = e.target.closest("button");
        if (!b) return;
        if ("close" in b.dataset) close();
        else if ("keep" in b.dataset) ask(false);
        else if ("leave" in b.dataset) close(true);
      });
      closeDlg = close;
      JJ.cloud.hydrate(dlg);
      return { dlg, close, ask };
    }
    const head = (title, sub) => `<div class="sm-head"><div><h2 class="sm-title">${title}</h2>${sub ? `<p class="sm-date">${sub}</p>` : ""}</div><button class="sm-x" type="button" data-close>닫기</button></div>`;
    const foot = `<div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
      <div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">저장</button></div>
      <div class="sm-acts" data-ask hidden><button class="sm-btn" type="button" data-keep>계속 작성</button><button class="sm-btn sm-btn--leave" type="button" data-leave>저장하지 않고 닫기</button></div></div>`;

    // 두 번 눌러 삭제
    function armDelete(btn, text, run) {
      let armed = false;
      btn.addEventListener("click", () => {
        if (!armed) { armed = true; btn.textContent = text; btn.classList.add("is-armed"); setTimeout(() => { armed = false; btn.textContent = "삭제"; btn.classList.remove("is-armed"); }, 4000); return; }
        run();
      });
    }

    /* ---------- 카페 상세 ---------- */
    const row = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "");
    function openCafe(id) {
      const html = () => {
        const c = D().cafe(id), vs = D().visits(id), link = safeUrl(c.link);
        return `<div class="sm-box">${head(esc(c.name), dots([vs.length ? "방문한 카페" : "가보고 싶은 카페", esc(region(c.address)), stars(D().cafeStars(id))]))}
          <div class="sm-body cf-detail">
            <div class="cf-detail__pic">${cafeCover(c) ? `<span class="cf-pic">${img(cafeCover(c), c.name, true)}</span>` : frame(null, c.name)}</div>
            <div class="cf-detail__info">
              <dl class="cf-dl">
                ${row("주소", c.address ? `${esc(c.address)} <a class="cf-link" href="${esc(gmap(c))}" target="_blank" rel="noopener">지도 열기</a>` : "")}
                ${row("참고 링크", link ? `<a class="cf-link" href="${esc(link)}" target="_blank" rel="noopener">${esc(link.replace(/^https?:\/\/(www\.)?/, "").slice(0, 46))}</a>` : "")}
                ${row(c.wish ? "가고 싶은 이유 · 메모" : "메모", c.reason ? `<span class="cf-pre">${esc(c.reason)}</span>` : "")}
              </dl>
              ${vs.length ? `<h3 class="cf-sub">방문 기록 ${vs.length}</h3><ul class="cf-hist" role="list">${vs.map((v) => `<li><button type="button" data-open-visit="${esc(v.id)}"><span>${JJ.date.dot(v.date)}</span><span>${esc(v.menu || "")}</span>${stars(D().visitStars(v.id))}</button></li>`).join("")}</ul>` : ""}
              <p class="cf-small">${dots([whoName(c) ? `등록 ${esc(whoName(c))}` : "", c.createdAt ? JJ.date.dot(JJ.date.toISO(new Date(c.createdAt))) : ""])}</p>
            </div>
          </div>
          <div class="sm-foot"><div class="sm-acts cf-acts"><button class="sm-btn cf-del" type="button" data-del>삭제</button><button class="sm-btn" type="button" data-edit>수정</button><button class="sm-btn sm-btn--save" type="button" data-new-visit>방문 기록 추가</button></div></div></div>`;
      };
      if (!D().cafe(id)) return;
      const bind = (dlg) => {
        const n = D().visits(id).length;
        dlg.querySelector("[data-edit]").onclick = () => editCafe(D().cafe(id));
        dlg.querySelector("[data-new-visit]").onclick = () => editVisit(null, id);
        dlg.querySelectorAll("[data-open-visit]").forEach((b) => { b.onclick = () => openVisit(b.dataset.openVisit); });
        armDelete(dlg.querySelector("[data-del]"), n ? `방문 기록 ${n}건까지 삭제` : "한 번 더 눌러 삭제", () => {
          closeDlg(true);
          D().send([{ coll: "cafes", id, del: true }]);
          JJ.toast("카페를 삭제했어요.");
        });
      };
      const d = openDlg(html(), { cls: "cf-dlg--wide", onData: (dlg, close) => { if (!D().cafe(id)) return close(true); dlg.innerHTML = html(); bind(dlg); JJ.cloud.hydrate(dlg); } });
      bind(d.dlg);
    }

    /* ---------- 방문 기록 상세 ---------- */
    function openVisit(id) {
      let at = Math.max(0, ((D().visit(id) || {}).media || []).findIndex((m) => m.id === D().visit(id).cover)); // 대표 사진부터
      const html = () => {
        const v = D().visit(id), c = D().cafe(v.cafeId), media = v.media || [], rs = D().reviews(id);
        at = Math.min(at, Math.max(0, media.length - 1));
        const m = media[at];
        const main = !m ? frame(c.image, c.name) : isVideo(m)
          ? `<span class="cf-pic cf-pic--video" data-video="${at}">${m.src ? `<video src="${esc(m.src)}" controls></video>` : `<button class="cf-btn" type="button" data-play>영상 재생</button>`}</span>`
          : `<span class="cf-pic cf-pic--fit">${img(m, c.name, true)}</span>`;
        const review = (p) => { const r = rs[p]; return `<section class="cf-rev"><h3>${esc(people()[p])}</h3>${r && (r.stars || r.text || r.again)
          ? `${r.stars ? starRow(r.stars) : ""}${r.text ? `<p class="cf-pre">${esc(r.text)}</p>` : ""}${r.again ? `<p class="cf-small">재방문 의사 ${esc(label(AGAIN, r.again))}</p>` : ""}` : '<p class="cf-small">아직 평가하지 않았어요.</p>'}</section>`; };
        return `<div class="sm-box">${head(esc(c.name), dots([JJ.date.long(v.date), esc(region(c.address)), stars(D().visitStars(id))]))}
          <div class="sm-body cf-detail">
            <div class="cf-detail__pic">${main}${media.length > 1 ? `<div class="cf-thumbs">${media.map((x, i) => `<button type="button" data-at="${i}" aria-label="${i + 1}번째 ${isVideo(x) ? "영상" : "사진"}" aria-pressed="${i === at}">${isVideo(x) ? "<span>영상</span>" : img(x, "")}</button>`).join("")}</div>` : ""}</div>
            <div class="cf-detail__info">
              <dl class="cf-dl">
                ${row("주소", c.address ? `${esc(c.address)} <a class="cf-link" href="${esc(gmap(c))}" target="_blank" rel="noopener">지도 열기</a>` : "")}
                ${row("주문한 메뉴", v.menu ? `<span class="cf-pre">${esc(v.menu)}</span>` : "")}
                ${row("지출 금액", v.cost != null && v.cost !== "" ? won(v.cost) : "")}
              </dl>
              <div class="cf-revs">${review(0)}${review(1)}</div>
              <p class="cf-small"><button class="cf-link" type="button" data-open-cafe>카페 정보 보기</button></p>
            </div>
          </div>
          <div class="sm-foot"><div class="sm-acts cf-acts"><button class="sm-btn cf-del" type="button" data-del>삭제</button><button class="sm-btn sm-btn--save" type="button" data-edit>수정</button></div></div></div>`;
      };
      const ok = () => D().visit(id) && D().cafe(D().visit(id).cafeId);
      if (!ok()) return;
      const bind = (dlg) => {
        const v = D().visit(id), c = D().cafe(v.cafeId);
        dlg.querySelector("[data-edit]").onclick = () => editVisit(D().visit(id));
        dlg.querySelector("[data-open-cafe]").onclick = () => openCafe(v.cafeId);
        dlg.querySelectorAll("[data-at]").forEach((b) => { b.onclick = () => { at = Number(b.dataset.at); dlg.innerHTML = html(); bind(dlg); JJ.cloud.hydrate(dlg); const n = dlg.querySelector(`[data-at="${at}"]`); if (n) n.focus(); }; });
        const play = dlg.querySelector("[data-play]");
        if (play) play.onclick = async () => {
          const m = v.media[at], box = play.parentElement;
          play.disabled = true; play.textContent = "불러오는 중…";
          try {
            const src = (await JJ.cloud.api("photos", { ids: [m.id] })).photos[m.id];
            if (!src) throw new Error();
            const el = document.createElement("video");
            el.src = src; el.controls = true; el.autoplay = true;
            box.replaceChildren(el);
          } catch (e) { play.disabled = false; play.textContent = "다시 시도"; }
        };
        // 마지막 방문 기록을 지우면: 가보고 싶은 카페로 등록했던 곳은 다시 그 목록으로, 아니면 카페 정보도 함께 삭제
        const lone = D().visits(c.id).length === 1 && !c.wish;
        armDelete(dlg.querySelector("[data-del]"), lone ? "카페 정보까지 삭제" : "한 번 더 눌러 삭제", () => {
          closeDlg(true);
          D().send([lone ? { coll: "cafes", id: c.id, del: true } : { coll: "visits", id, del: true }]);
          JJ.toast("방문 기록을 삭제했어요.");
        });
      };
      const d = openDlg(html(), { cls: "cf-dlg--wide", onData: (dlg, close) => { if (!ok()) return close(true); dlg.innerHTML = html(); bind(dlg); JJ.cloud.hydrate(dlg); } });
      bind(d.dlg);
    }

    /* ---------- 양식 조각: 사진 ---------- */
    const shrink = (file) => new Promise((yes, no) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); yes(cv.toDataURL("image/jpeg", 0.8)); };
      im.onerror = () => { URL.revokeObjectURL(url); no(new Error(`${file.name} 파일을 읽을 수 없어요.`)); };
      im.src = url;
    });
    const readData = (file) => new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result); r.onerror = () => no(new Error(`${file.name} 파일을 읽을 수 없어요.`)); r.readAsDataURL(file); });
    /* 고른 파일은 저장할 때 올림. list: [{ key, m(저장된 것) | file, url, video }] */
    function mediaPicker(box, saved, o) {
      const list = (saved || []).filter(Boolean).map((m) => ({ key: m.id, m, video: isVideo(m) }));
      const done = new Map(); // key → 올린 결과 (저장이 중간에 실패하면 다시 올리지 않음)
      let cover = o.cover || "", changed = false;
      const pics = () => list.filter((x) => !x.video);
      function paint() {
        if (!pics().some((x) => x.key === cover)) cover = (pics()[0] || {}).key || "";
        box.innerHTML = `${list.map((x) => `<div class="cf-up${x.key === cover && o.multi ? " is-cover" : ""}">${x.video ? "<span>영상</span>" : x.m ? img(x.m, "") : `<img src="${esc(x.url)}" alt="">`}
          <div class="cf-up__acts">${o.multi && !x.video ? `<button type="button" data-cover="${esc(x.key)}" aria-pressed="${x.key === cover}">${x.key === cover ? "대표 사진" : "대표로"}</button>` : ""}<button type="button" data-drop="${esc(x.key)}">빼기</button></div></div>`).join("")}
          ${o.multi || !list.length ? `<label class="cf-up cf-up--add"><input type="file" accept="image/*${o.multi ? ",video/mp4,video/quicktime,video/webm" : ""}"${o.multi ? " multiple" : ""}><span>${o.multi ? "사진 · 영상 추가" : "사진 선택"}</span></label>` : ""}`;
        JJ.cloud.hydrate(box);
      }
      box.addEventListener("change", (e) => {
        const bad = [];
        [...e.target.files].forEach((file) => {
          const video = file.type.startsWith("video/");
          if (list.length >= (o.multi ? MAX_MEDIA : 1)) return bad.push(`최대 ${MAX_MEDIA}개까지 등록할 수 있어요.`);
          if (video ? file.size > MAX_VIDEO : !file.type.startsWith("image/")) return bad.push(video ? "영상은 6MB 이하만 등록할 수 있어요." : "사진 · 영상 파일만 등록할 수 있어요.");
          list.push({ key: D().newId("new"), file, video, url: video ? "" : URL.createObjectURL(file) });
        });
        changed = true;
        if (bad.length) JJ.toast(bad[0]);
        paint();
      });
      box.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        changed = true;
        if (b.dataset.cover) cover = b.dataset.cover;
        if (b.dataset.drop) { const i = list.findIndex((x) => x.key === b.dataset.drop); if (i >= 0) list.splice(i, 1); }
        paint();
      });
      paint();
      return {
        changed: () => changed,
        async upload() {
          const out = [];
          let coverId = "";
          for (const x of list) {
            let m = x.m || done.get(x.key);
            if (!m) {
              if (!JJ.cloud.enabled) m = { id: D().newId("local"), src: x.video ? await readData(x.file) : await shrink(x.file) }; // 미리보기: 이 브라우저에만
              else if (x.video) m = { id: (await JJ.cloud.api("majiUpload", { name: x.file.name, type: x.file.type, data: (await readData(x.file)).split(",")[1] })).file.id };
              else { const ph = await JJ.cloud.uploadPhoto(x.file); m = { id: ph.id, thumb: ph.thumb || "" }; }
              m.type = x.video ? "video" : "image";
              m.name = x.file.name.slice(0, 100);
              done.set(x.key, m);
            }
            if (x.key === cover) coverId = m.id;
            out.push(m);
          }
          return { media: out, cover: coverId };
        },
        // 저장하지 않고 닫음 → 올려 둔 파일 정리
        cancel() { if (JJ.cloud.enabled && done.size) JJ.cloud.discard([...done.values()]); },
        used(media) { const ids = new Set(media.map((m) => m.id)); const left = [...done.values()].filter((m) => !ids.has(m.id)); if (JJ.cloud.enabled && left.length) JJ.cloud.discard(left); done.clear(); },
        free() { list.forEach((x) => x.url && URL.revokeObjectURL(x.url)); },
      };
    }

    /* ---------- 양식 조각: 카페명 · 주소 · 위치 ---------- */
    const placeHtml = (c) => `
      <div class="sm-f"><label class="sm-lab" for="cf-name">카페명</label><input class="sm-in" id="cf-name" name="name" maxlength="60" value="${esc(c.name)}" autocomplete="off">
        <ul class="sm-sugg cf-sugg" data-sugg hidden></ul></div>
      <div class="sm-f"><label class="sm-lab" for="cf-addr">주소 및 위치</label>
        <div class="cf-addr"><input class="sm-in" id="cf-addr" name="address" maxlength="200" value="${esc(c.address)}" placeholder="예: 서울 성동구 연무장길 00" autocomplete="off"><button class="sm-btn" type="button" data-find>위치 찾기</button></div>
        <ul class="cf-found" data-found hidden></ul>
        <div class="cf-minimap" data-mini></div>
        <p class="sm-note" data-pos></p></div>`;
    function bindPlace(box, c) {
      const $ = (s) => box.querySelector(s);
      const name = $("[name=name]"), addr = $("[name=address]"), found = $("[data-found]"), posEl = $("[data-pos]");
      let pos = c.lat != null ? [c.lat, c.lng] : null, posFor = addr.value.trim(), changed = false, mini = null, mk = null, LL = null, live = true;
      const say = (t) => { posEl.textContent = t || (pos ? "지도를 누르거나 핀을 끌어 위치를 고칠 수 있어요." : "위치 찾기를 누르거나 지도를 눌러 위치를 정해 주세요. (선택)"); };
      function setPos(p, move) {
        pos = p; posFor = addr.value.trim(); changed = true;
        pinAt(move); say();
      }
      function pinAt(move) {
        if (!mini) return;
        if (!pos) { if (mk) { mk.remove(); mk = null; } return; }
        if (!mk) { mk = LL.marker(pos, { icon: pin(LL, "seen"), draggable: true, keyboard: false }).addTo(mini); mk.on("dragend", () => { const q = mk.getLatLng(); setPos([q.lat, q.lng]); fillAddr(); }); }
        else mk.setLatLng(pos);
        if (move) mini.setView(pos, 16);
      }
      // 지도에서 위치를 정했고 주소가 비어 있으면 주소도 채움
      async function fillAddr() {
        if (addr.value.trim() || !pos) return;
        const at = pos;
        try { const r = await nomi(`reverse?lat=${at[0].toFixed(6)}&lon=${at[1].toFixed(6)}`); if (live && pos === at && !addr.value.trim() && r && r.address) { addr.value = addrText(r); posFor = addr.value.trim(); } } catch (e) {}
      }
      async function find() {
        const q = addr.value.trim() || name.value.trim();
        if (!q) { say("카페명이나 주소를 먼저 적어 주세요."); return; }
        const btn = $("[data-find]");
        btn.disabled = true; say("위치를 찾고 있어요."); found.hidden = true;
        try {
          let xs = await findPlaces(q);
          if (!xs.length && addr.value.trim() && name.value.trim()) xs = await findPlaces(name.value.trim());
          if (!live) return;
          if (!xs.length) { say("찾지 못했어요. 주소를 바꾸거나 지도를 눌러 위치를 정해 주세요."); return; }
          found.innerHTML = xs.map((x, i) => `<li><button type="button" data-i="${i}"><b>${esc(x.name || x.address)}</b><span>${esc(x.name ? x.address : "")}</span></button></li>`).join("");
          found.hidden = false;
          found.onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b) return; const x = xs[Number(b.dataset.i)]; if (!addr.value.trim()) addr.value = x.address; found.hidden = true; setPos([x.lat, x.lng], true); };
          say("알맞은 위치를 골라 주세요.");
        } catch (e) { if (live) say(e.message); } finally { btn.disabled = false; }
      }
      $("[data-find]").onclick = find;
      addr.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); find(); } });
      say();
      (async () => {
        try { LL = await loadLeaflet(); } catch (e) { $("[data-mini]").hidden = true; return; }
        if (!live || !$("[data-mini]")) return;
        mini = makeMap(LL, $("[data-mini]"));
        if (pos) mini.setView(pos, 16); else mini.setView(...KOREA);
        pinAt();
        mini.on("click", (e) => { setPos([e.latlng.lat, e.latlng.lng]); fillAddr(); });
      })();
      return {
        changed: () => changed,
        value: () => ({ name: name.value.trim(), address: addr.value.trim(), lat: pos ? pos[0] : null, lng: pos ? pos[1] : null }),
        // 저장할 때: 주소를 새로 적었는데 위치를 고르지 않았으면 한 번 찾아봄 (지도 자동 연동)
        async settle() {
          const a = addr.value.trim();
          if (a && a !== posFor) {
            try { const x = (await findPlaces(a))[0]; if (x) { pos = [x.lat, x.lng]; posFor = a; } } catch (e) {}
          }
          return this.value();
        },
        free() { live = false; if (mini) { mini.remove(); mini = null; } },
      };
    }

    /* ---------- 카페 등록 · 수정 ---------- */
    function editCafe(c) {
      const isNew = !c, x = c || {};
      let saving = false, saved = false, force = false, place, pic;
      const start = (f) => JSON.stringify([...new FormData(f)].filter(([, v]) => typeof v === "string"));
      const d = openDlg(`<form class="sm-box" novalidate>${head(isNew ? "카페 추가" : "카페 수정", isNew ? "가보고 싶은 카페" : esc(c.name))}
        <div class="sm-body cf-form"><div>${placeHtml(x)}</div>
          <div><div class="sm-f"><span class="sm-lab">대표 사진</span><div class="cf-ups" data-pic></div></div>
            <div class="sm-f"><label class="sm-lab" for="cf-link">참고 링크</label><input class="sm-in" id="cf-link" name="link" type="url" maxlength="500" value="${esc(x.link)}" placeholder="https://"></div>
            <div class="sm-f"><label class="sm-lab" for="cf-reason">방문하고 싶은 이유 및 메모</label><textarea class="sm-in cf-text" id="cf-reason" name="reason" maxlength="2000">${esc(x.reason)}</textarea></div></div>
        </div>${foot}</form>`, {
        cls: "cf-dlg--wide",
        dirty: () => start(form) !== first || place.changed() || pic.changed(),
        saving: () => saving,
        onClose: () => { place.free(); pic.free(); if (!saved) pic.cancel(); },
      });
      const form = d.dlg.querySelector("form"), err = form.querySelector("[data-err]");
      place = bindPlace(form, x);
      pic = mediaPicker(form.querySelector("[data-pic]"), x.image ? [x.image] : [], {});
      const first = start(form);
      if (isNew) form.elements.name.focus();
      form.elements.name.addEventListener("input", () => { force = false; err.textContent = ""; });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask(false);
        const fail = (t, el) => { err.textContent = t; if (el) el.focus(); };
        if (!form.elements.name.value.trim()) return fail("카페명을 입력해 주세요.", form.elements.name);
        let link = form.elements.link.value.trim();
        if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
        if (link) { try { new URL(link); } catch (x2) { return fail("참고 링크 주소를 확인해 주세요.", form.elements.link); } }
        saving = true;
        const btn = form.querySelector(".sm-btn--save"); btn.disabled = true; err.textContent = "";
        try {
          const p = await place.settle();
          const dup = D().same(p, x.id);
          if (dup && !force) { force = true; fail(`「${dup.name}」은(는) 이미 등록된 카페예요. 다른 카페라면 저장을 한 번 더 눌러 주세요.`); return; }
          const up = await pic.upload();
          if (c && !D().cafe(c.id)) throw new Error("이미 삭제된 카페예요.");
          const item = { ...p, link, reason: form.elements.reason.value.trim(), image: up.media[0] || null };
          if (isNew) { const u = JJ.cloud.user && JJ.cloud.user(); Object.assign(item, { id: D().newId("cf"), wish: true, by: me(), byName: (u && u.name) || "", createdAt: new Date().toISOString() }); }
          else item.id = c.id;
          D().send([{ coll: "cafes", item }]);
          saved = true;
          pic.used(up.media);
          d.close(true);
          JJ.toast(isNew ? "카페를 추가했어요." : "카페 정보를 저장했어요.");
        } catch (e2) { fail(e2.message || "저장하지 못했어요."); } finally { saving = false; btn.disabled = false; }
      });
    }

    /* ---------- 방문 기록 등록 · 수정 ---------- */
    function editVisit(v, cafeId) {
      const isNew = !v, x = v || {};
      let cid = v ? v.cafeId : cafeId || "", saving = false, saved = false, place = null, pic, asNew = false;
      const rs = v ? D().reviews(v.id) : [null, null];
      const mine = me();
      const rate = [0, 1].map((p) => ({ stars: (rs[p] && rs[p].stars) || 0 }));
      const revHtml = (p) => {
        const r = rs[p] || {}, lock = mine != null && mine !== p; // 상대의 평가는 보기만
        if (lock) return `<fieldset class="cf-rate"><legend>${esc(people()[p])}</legend>${r.stars ? starRow(r.stars) : ""}${r.text ? `<p class="cf-pre">${esc(r.text)}</p>` : ""}<p class="cf-small">${r.again ? `재방문 의사 ${esc(label(AGAIN, r.again))}` : r.stars || r.text ? "" : "아직 평가하지 않았어요. 본인 계정에서 남길 수 있어요."}</p></fieldset>`;
        return `<fieldset class="cf-rate"><legend>${esc(people()[p])}</legend>
          <div class="cf-pick" role="group" aria-label="${esc(people()[p])} 별점">${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-star="${p}-${i}" aria-label="${i}점" aria-pressed="${rate[p].stars === i}">★</button>`).join("")}<span data-starv="${p}"></span></div>
          <textarea class="sm-in cf-text" name="text${p}" maxlength="2000" placeholder="방문 후기" aria-label="${esc(people()[p])} 방문 후기">${esc(r.text)}</textarea>
          <select class="sm-in" name="again${p}" aria-label="${esc(people()[p])} 재방문 의사"><option value="">재방문 의사</option>${AGAIN.map(([k, l]) => `<option value="${k}"${r.again === k ? " selected" : ""}>${l}</option>`).join("")}</select></fieldset>`;
      };
      const today = JJ.date.toISO(JJ.date.today());
      const start = (f) => JSON.stringify([...new FormData(f)].filter(([, y]) => typeof y === "string")) + JSON.stringify(rate) + cid;
      const d = openDlg(`<form class="sm-box" novalidate>${head(isNew ? "방문 기록 추가" : "방문 기록 수정")}
        <div class="sm-body cf-form">
          <div><div data-place></div></div>
          <div><div class="cf-two"><div class="sm-f"><label class="sm-lab" for="cf-date">방문일</label><input class="sm-in" id="cf-date" type="date" name="date" max="${today}" value="${esc(x.date || today)}"></div>
              <div class="sm-f"><label class="sm-lab" for="cf-cost">지출 금액</label><input class="sm-in" id="cf-cost" name="cost" inputmode="numeric" value="${x.cost != null && x.cost !== "" ? JJ.num(x.cost) : ""}" placeholder="원"></div></div>
            <div class="sm-f"><label class="sm-lab" for="cf-menu">주문한 메뉴</label><input class="sm-in" id="cf-menu" name="menu" maxlength="300" value="${esc(x.menu)}" placeholder="예: 플랫화이트, 바스크 치즈케이크"></div>
            <div class="sm-f"><span class="sm-lab">방문 사진 및 영상</span><div class="cf-ups" data-pic></div></div></div>
          <div class="cf-rates"><span class="sm-lab">개별 평가 <small>선택 입력</small></span>${revHtml(0)}${revHtml(1)}</div>
        </div>${foot}</form>`, {
        cls: "cf-dlg--wide",
        dirty: () => start(form) !== first || (place && place.changed()) || pic.changed(),
        saving: () => saving,
        onClose: () => { if (place) place.free(); pic.free(); if (!saved) pic.cancel(); },
      });
      const form = d.dlg.querySelector("form"), err = form.querySelector("[data-err]"), box = form.querySelector("[data-place]");

      // 카페 자리: 고른 카페가 있으면 그 정보를 보여 주고(중복 등록하지 않음), 없으면 새로 적음
      function drawPlace(seed) {
        if (place) { place.free(); place = null; }
        const c = cid && D().cafe(cid);
        if (c) {
          box.innerHTML = `<div class="sm-f"><span class="sm-lab">카페</span><div class="cf-chosen">${frame(cafeCover(c), c.name)}<div><strong>${esc(c.name)}</strong><p class="cf-small">${esc(c.address || "주소 없음")}</p>${isNew && !cafeId ? '<button class="cf-link" type="button" data-other>다른 카페 선택</button>' : ""}</div></div></div>`;
          const o = box.querySelector("[data-other]");
          if (o) o.onclick = () => { cid = ""; asNew = false; drawPlace(); form.elements.name.focus(); };
          return;
        }
        box.innerHTML = placeHtml(seed || {});
        place = bindPlace(box, seed || {});
        const name = box.querySelector("[name=name]"), sugg = box.querySelector("[data-sugg]");
        const list = () => {
          const q = D().norm(name.value);
          const xs = D().cafes().filter((y) => !q || D().norm(y.name).includes(q)).slice(0, 6);
          sugg.innerHTML = xs.map((y) => `<li data-pick="${esc(y.id)}"><b>${esc(y.name)}</b><span>${dots([D().isVisited(y) ? "방문한 카페" : "가보고 싶은 카페", esc(region(y.address))])}</span></li>`).join("");
          sugg.hidden = !xs.length;
        };
        name.addEventListener("focus", list);
        name.addEventListener("input", () => { asNew = false; err.textContent = ""; list(); });
        name.addEventListener("blur", () => setTimeout(() => { sugg.hidden = true; }, 120));
        name.addEventListener("keydown", (e) => {
          const li = [...sugg.querySelectorAll("li")], i = li.findIndex((n) => n.getAttribute("aria-selected") === "true");
          if (sugg.hidden || !li.length || e.isComposing) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); li.forEach((n) => n.removeAttribute("aria-selected")); li[(i + (e.key === "ArrowDown" ? 1 : -1) + li.length) % li.length].setAttribute("aria-selected", "true"); }
          if (e.key === "Enter") { e.preventDefault(); if (i >= 0) pick(li[i].dataset.pick); else sugg.hidden = true; }
        });
        sugg.addEventListener("pointerdown", (e) => { const li = e.target.closest("[data-pick]"); if (li) { e.preventDefault(); pick(li.dataset.pick); } });
      }
      function pick(id) { cid = id; err.textContent = ""; drawPlace(); form.elements.date.focus(); }
      drawPlace();
      pic = mediaPicker(form.querySelector("[data-pic]"), x.media, { multi: true, cover: x.cover });

      const paintStars = () => [0, 1].forEach((p) => {
        form.querySelectorAll(`[data-star^="${p}-"]`).forEach((b) => { const n = Number(b.dataset.star.slice(2)); b.classList.toggle("is-on", n <= rate[p].stars); b.setAttribute("aria-pressed", String(n === rate[p].stars)); });
        const t = form.querySelector(`[data-starv="${p}"]`);
        if (t) t.textContent = rate[p].stars ? `${rate[p].stars}점` : "";
      });
      paintStars();
      form.addEventListener("click", (e) => { const b = e.target.closest("[data-star]"); if (!b) return; const [p, n] = b.dataset.star.split("-").map(Number); rate[p].stars = rate[p].stars === n ? 0 : n; paintStars(); }); // 같은 별을 다시 누르면 지움
      const cost = form.elements.cost;
      cost.addEventListener("input", () => { const n = cost.value.replace(/\D/g, "").slice(0, 9); cost.value = n ? JJ.num(n) : ""; });
      const first = start(form);

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask(false);
        const fail = (t, el) => { err.textContent = t; if (el) el.focus(); };
        const date = form.elements.date.value;
        if (!cid && !form.elements.name.value.trim()) return fail("카페명을 입력해 주세요.", form.elements.name);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("방문일을 확인해 주세요.", form.elements.date);
        if (date > today) return fail("방문일은 오늘까지 고를 수 있어요.", form.elements.date);
        saving = true;
        const btn = form.querySelector(".sm-btn--save"); btn.disabled = true; err.textContent = "";
        try {
          const ops = [];
          let use = cid;
          if (!cid) {
            const p = await place.settle(), dup = D().same(p);
            if (dup && !asNew) { // 이미 있는 카페면 그 카페에 기록 (중복 등록하지 않음)
              if (p.address && dup.address && D().norm(p.address) !== D().norm(dup.address)) { asNew = true; fail(`이미 등록된 「${dup.name}」(${dup.address})과 같은 곳이면 카페명 목록에서 골라 주세요. 다른 카페라면 저장을 한 번 더 눌러 주세요.`); return; }
              use = dup.id;
            } else {
              const u = JJ.cloud.user && JJ.cloud.user();
              use = D().newId("cf");
              ops.push({ coll: "cafes", item: { id: use, ...p, link: "", reason: "", image: null, wish: false, by: mine, byName: (u && u.name) || "", createdAt: new Date().toISOString() } });
            }
          }
          const up = await pic.upload();
          if (v && !D().visit(v.id)) throw new Error("이미 삭제된 방문 기록이에요.");
          if (cid && !D().cafe(cid)) throw new Error("이미 삭제된 카페예요.");
          const n = cost.value.replace(/\D/g, "");
          const item = { id: v ? v.id : D().newId("vs"), cafeId: use, date, menu: form.elements.menu.value.trim(), cost: n ? Number(n) : null, media: up.media, cover: up.cover };
          if (isNew) item.createdAt = new Date().toISOString();
          ops.push({ coll: "visits", item });
          // 평가는 사람마다 한 건, 바뀐 것만
          [0, 1].forEach((p) => {
            const t = form.elements["text" + p];
            if (!t) return;
            const next = { stars: rate[p].stars, text: t.value.trim(), again: form.elements["again" + p].value }, old = rs[p] || { stars: 0, text: "", again: "" };
            if (next.stars === (old.stars || 0) && next.text === (old.text || "") && next.again === (old.again || "")) return;
            ops.push({ coll: "reviews", item: { id: `${item.id}--p${p}`, visitId: item.id, person: p, ...next } });
          });
          D().send(ops);
          saved = true;
          pic.used(up.media);
          d.close(true);
          JJ.toast("방문 기록을 저장했어요.");
        } catch (e2) { fail(e2.message || "저장하지 못했어요."); } finally { saving = false; btn.disabled = false; }
      });
    }

    /* ---------- 이벤트 ---------- */
    function onClick(e) {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if (s.cafe) openCafe(s.cafe);
      else if (s.visit) openVisit(s.visit);
      else if ("addWish" in s) editCafe(null);
      else if ("addVisit" in s) editVisit(null);
      else if (s.mapFilter) {
        mapFilter = s.mapFilter;
        body.querySelectorAll("[data-map-filter]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.mapFilter === mapFilter)));
        fitted = false;
        if (map) map.closePopup();
        drawPins();
      }
    }
    const onSync = (e) => { const el = area.querySelector("[data-sync]"); if (el) el.textContent = SYNC[e.detail.state] || ""; };
    area.addEventListener("click", onClick);
    document.addEventListener("jj:cafes", draw);
    document.addEventListener("jj:cafes-sync", onSync);
    return () => {
      last = snap(area);
      alive = false;
      if (closeDlg) closeDlg(true);
      if (map) { map.remove(); map = null; }
      window.removeEventListener("resize", setLine);
      document.removeEventListener("jj:cafes", draw);
      document.removeEventListener("jj:cafes-sync", onSync);
    };
  }

  return {
    title: () => (tab === "overview" ? "카페탐방" : label(TABS, tab)),
    get nav() { return "cafes-" + tab; },
    render, mount,
  };
})();
