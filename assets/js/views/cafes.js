/**
 * 카페탐방 — 전체개요 · 카페 찾기 · 가보고 싶은 카페 · 방문 기록 · 카페 지도 (2026-11-30 전면 개선, PC 기준)
 * ---------------------------------------------------------
 * 흐름: 카페 찾기(임시 선택 → 등록 확정) → 가보고 싶은 카페(카드 수집) → 방문 기록 → 지도 · 전체개요(성취) 갱신
 * 데이터는 JJ.cafes 하나 (카페 · 방문 · 평가 · 달성 기록). 카페 정보는 한 번만 두고 방문 기록은 cafeId 로 연결
 *   가보고 싶은 카페 = wish 인 카페(목표 카페). 방문해도 목록에 남고 「방문 완료」로 바뀜. 재방문은 방문 횟수만 늘어남
 *   목록에서 삭제: 방문 기록이 있으면 wish 만 끔(기록 · 사진은 남김), 없으면 카페를 지움
 * 화면 조각: views/cafe-find.js(카페 찾기) · cafe-map.js(카페 지도) · cafe-home.js(전체개요 · 축하) — 이 파일은 컬렉션 · 방문 기록 · 팝업
 * 팝업 하나(dialog)를 같이 씀: 카페 상세 · 방문 기록 상세 · 카페 등록/수정 · 방문 기록 등록/수정
 * 사진: JJ.cloud.uploadPhoto (드라이브) · 영상: 서버 majiUpload (6MB 이하). 저장을 눌렀을 때만 올림
 * 네이버 지도(JJ.maps)는 등록 양식의 위치 지정과 「네이버 지도에서 보기」 링크에만 씀 — 지도가 안 되어도 등록 · 기록은 그대로 동작
 */
JJ.views.cafes = (function () {
  const D = () => JJ.cafes, Q = () => JJ.cafeQuest, P = () => JJ.cafeParts;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const TABS = [["overview", "전체개요"], ["find", "카페 찾기"], ["wish", "가보고 싶은 카페"], ["visits", "방문 기록"], ["map", "카페 지도"]];
  const AGAIN = [["yes", "다시 갈래요"], ["maybe", "글쎄요"], ["no", "한 번이면 충분해요"]];
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 이 기기에만 보관돼요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  const SORTS = [["new", "최근 등록순"], ["old", "오래된 등록순"], ["name", "이름순"], ["region", "지역순"], ["visits", "방문 횟수순"]];
  const MAX_MEDIA = 20, MAX_VIDEO = 6 * 1024 * 1024;
  const people = () => JJ.config.peopleFull || JJ.config.people;
  const touch = () => window.matchMedia("(hover: none) and (pointer: coarse)").matches || window.innerWidth <= 880; // 폰: 저절로 입력 칸에 들어가 키보드가 뜨지 않게
  const label = (xs, k) => (xs.find(([v]) => v === k) || ["", ""])[1];
  const won = (n) => `${JJ.num(n)}원`;
  const href = (k) => (k === "overview" ? "#/cafes" : `#/cafes/${k}`);
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");

  let tab = "overview";
  const wishSt = { region: "", status: "all", sort: "new" }; // 가보고 싶은 카페의 필터 · 정렬 (페이지를 여는 동안 유지)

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
  const artImg = (c) => `<img src="${Q().artSrc(Q().artOf(c))}" alt="" loading="lazy">`;

  /* ---------- 글 조각 ---------- */
  // 지역: 시 · 도 + 시 · 군 · 구 (서울 성동구). 주소에서 알 수 없으면 주소의 앞 두 마디
  const region = (c) => Q().regionText(c) || String(c.address || "").trim().split(/\s+/).slice(0, 2).join(" ");
  const stars = (n) => (n == null ? "" : `<span class="cf-star"><span aria-hidden="true">★</span><span class="cf-sr">평점</span> ${Number(n).toFixed(1)}</span>`);
  const starRow = (n) => `<span class="cf-stars" role="img" aria-label="별점 ${n}점">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "is-on" : ""}">★</i>`).join("")}</span>`;
  const dots = (xs) => xs.filter(Boolean).join('<i class="cf-dot" aria-hidden="true">·</i>');
  const frame = (m, name) => (m ? `<span class="cf-pic">${img(m, name)}</span>` : `<span class="cf-pic cf-pic--none"><span>${esc(name)}</span></span>`);
  // 사진이 없으면 유형 그림 (실제 카페 사진을 따로 불러오지 않음)
  const picture = (c, m, full) => (m ? `<span class="cf-pic">${img(m, c.name, full)}</span>` : `<span class="cf-pic cq-artpic">${artImg(c)}</span>`);

  /* ---------- 카드 ---------- */
  // 가보고 싶은 카페: 수집 카드 (그림 · 이름 · 지역 · 유형 · 메모 | 방문 상태 · 지도 · 더보기)
  function wishCard(c) {
    const vs = D().visits(c.id), n = vs.length, tier = Q().visitTier(n), id = esc(c.id);
    const types = Q().typesOf(c).map(Q().typeLabel);
    return `<li class="cq-card${n ? " is-seen" : ""} cq-card--v${tier}" data-flip="${id}" data-card="${id}">
      <button class="cq-card__main" type="button" data-cafe="${id}">
        <span class="cq-card__art">${artImg(c)}${n ? '<i class="cq-stamp">방문 완료</i>' : ""}</span>
        <span class="cq-card__name">${esc(c.name)}</span>
        <span class="cq-card__meta">${esc(region(c) || "지역 미상")}</span>
        <span class="cq-card__addr">${esc(c.address || "")}</span>
        ${types.length ? `<span class="cq-card__types">${types.map((t) => `<i>${esc(t)}</i>`).join("")}</span>` : ""}
        ${c.reason ? `<span class="cq-card__note">${esc(c.reason)}</span>` : ""}
      </button>
      <div class="cq-card__foot">
        <span class="cq-card__state">${n ? `<b class="cq-times cq-times--${tier}">${n}회 방문</b><span>${esc(vs[0].date.slice(2).replace(/-/g, "."))}</span>` : "미방문"}</span>
        <button class="cq-card__map" type="button" data-map-cafe="${id}"${c.lat == null ? ' disabled title="위치 정보가 없어요"' : ""}>지도</button>
        <details class="cq-more"><summary aria-label="${esc(c.name)} 더보기">⋯</summary><div class="cq-more__menu">
          <button type="button" data-act="visit" data-id="${id}">방문 기록 추가</button>
          <button type="button" data-act="edit" data-id="${id}">메모 · 유형 · 그림 수정</button>
          <button type="button" data-act="drop" data-id="${id}">목록에서 삭제</button>
        </div></details>
      </div></li>`;
  }
  function visitCard(v) {
    const c = D().cafe(v.cafeId), all = D().visits(c.id), nth = all.length - all.findIndex((x) => x.id === v.id);
    return `<li class="cf-item" data-flip="${esc(v.id)}"><button class="cf-card" type="button" data-visit="${esc(v.id)}">
      ${picture(c, visitCover(v) || c.image)}
      <span class="cf-card__row"><span class="cf-card__name">${esc(c.name)}</span>${stars(D().visitStars(v.id))}</span>
      <span class="cf-card__meta">${JJ.ui.midDots([region(c), JJ.date.dot(v.date), all.length > 1 ? `${nth}번째 방문` : ""])}</span>
    </button></li>`;
  }
  const empty = (text) => `<p class="cf-empty">${text}</p>`;

  /* ---------- 화면 ---------- */
  const seg = (name, items, cur) => `<div class="cf-seg" role="group">${items.map(([k, l]) => `<button type="button" data-${name}="${esc(k)}" aria-pressed="${k === cur}">${l}</button>`).join("")}</div>`;
  const bodies = {
    overview: () => P().home.html({ visitCard }),
    find: () => P().find.html(),
    wish() {
      const all = D().cafes().filter((c) => c.wish), seen = (c) => D().isVisited(c);
      const by = new Map();
      all.forEach((c) => { const k = Q().sidoOf(c) || "기타"; by.set(k, (by.get(k) || 0) + 1); });
      if (wishSt.region && !by.has(wishSt.region)) wishSt.region = "";
      const regions = [["", `전체 ${all.length}`]].concat([...by.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, `${k} ${n}`]));
      const n = (c) => D().visits(c.id).length, at = (c) => c.createdAt || "";
      const sort = { new: (a, b) => (at(a) < at(b) ? 1 : -1), old: (a, b) => (at(a) > at(b) ? 1 : -1), name: (a, b) => a.name.localeCompare(b.name, "ko"), region: (a, b) => region(a).localeCompare(region(b), "ko") || a.name.localeCompare(b.name, "ko"), visits: (a, b) => n(b) - n(a) || (at(a) < at(b) ? 1 : -1) }[wishSt.sort];
      const xs = all.filter((c) => (!wishSt.region || (Q().sidoOf(c) || "기타") === wishSt.region) && (wishSt.status === "all" || (wishSt.status === "done") === seen(c))).sort(sort);
      return `<div class="cf-bar"><h1>가보고 싶은 카페 <small>${all.length}</small></h1><a class="cf-btn cf-btn--navy" href="#/cafes/find">카페 찾기</a></div>
        ${all.length ? `<div class="cq-filters">
          <div class="cq-chips" role="group" aria-label="지역">${regions.map(([k, l]) => `<button type="button" data-wf-region="${esc(k)}" aria-pressed="${k === wishSt.region}">${esc(l)}</button>`).join("")}</div>
          ${seg("wf-status", [["all", "전체"], ["todo", "미방문"], ["done", "방문 완료"]], wishSt.status)}
          <select class="cq-in cq-in--sort" data-wf-sort aria-label="정렬">${SORTS.map(([k, l]) => `<option value="${k}"${k === wishSt.sort ? " selected" : ""}>${l}</option>`).join("")}</select>
        </div>` : ""}
        ${xs.length ? `<ul class="cq-cards" role="list">${xs.map(wishCard).join("")}</ul>` : empty(all.length ? "조건에 맞는 카페가 없어요." : '<img class="cf-art" src="assets/img/menu/cafe.webp" alt="" width="132" height="132">아직 등록한 카페가 없어요. <a class="cf-link" href="#/cafes/find">카페 찾기</a>에서 함께 가보고 싶은 카페를 모아 보세요.')}`;
    },
    visits() {
      const xs = D().visits();
      return `<div class="cf-bar"><h1>방문 기록 <small>${xs.length}</small></h1><button class="cf-btn cf-btn--navy" type="button" data-add-visit>+ 방문 기록 추가</button></div>${xs.length ? `<ul class="cf-grid cf-grid--4" role="list">${xs.map(visitCard).join("")}</ul>` : empty("아직 방문 기록이 없어요. 함께 다녀온 카페를 남겨 보세요.")}`;
    },
    map: () => P().map.html(),
  };

  /* ---------- 네이버 지도 (등록 양식의 위치 · 링크) ---------- */
  const PROVIDER = JJ.maps.providerFor({ scope: "cafe" });
  const HOME = { center: [35.2, 128.86], zoom: 10 }; // 위치를 아직 모를 때: 창원 · 부산을 포함한 경남권
  const pinHtml = (kind) => `<span class="cf-pin cf-pin--${kind}"></span>`;
  const PIN = [26, 32];
  const links = (c) => JJ.maps.links(PROVIDER, { name: c.name, address: c.address, lat: c.lat, lng: c.lng, link: (JJ.maps.parseNaverLink(c.naverLink) || {}).url });
  const mapLinks = (c) => { const l = links(c); return `<span class="cf-links"><a class="cf-link" href="${esc(l.place)}" target="_blank" rel="noopener">네이버 지도에서 보기</a>${l.route ? `<a class="cf-link" href="${esc(l.route)}" target="_blank" rel="noopener">길찾기</a>` : ""}</span>`; };
  // 층 · 호 · 괄호는 빼고 찾음
  const plainAddr = (q) => q.replace(/\([^)]*\)/g, " ").replace(/\s(지하\s*)?[A-Za-z]?\d+\s*(층|호)(?=\s|,|$)/g, " ").replace(/\s+/g, " ").trim();
  const findPlaces = (q) => JJ.maps.geocode(PROVIDER, plainAddr(q));

  // 영역별로 넘겨 보기 (사용자 요청 2026-12-05, page-deck.js): 전체개요는 영역 다섯(cafe-home.js), 가보고 싶은 카페 · 방문 기록은 영역 하나
  // (넘치는 목록은 휴대폰에서 영역 안에서만 스크롤). 카페 찾기 · 카페 지도는 원래 한 화면에 맞춘 화면이라 그대로(fit)
  const bodyOf = (k) => (k === "wish" || k === "visits" ? `<div class="pg-sec cf-pg" data-pg-sec="${label(TABS, k)}">${bodies[k]()}</div>` : bodies[k]());
  function render(params) {
    tab = TABS.some(([k]) => k === params.tab) ? params.tab : "overview";
    return `
      <div class="container cf cf--${tab}" data-cf>
        <nav class="cf-tabs" aria-label="카페탐방 메뉴" data-pg-tabs>${TABS.map(([k, l]) => `<a class="cf-tab${k === tab ? " is-active" : ""}" href="${href(k)}"${k === tab ? ' aria-current="page"' : ""}>${l}</a>`).join("")}<i class="cf-tabs__line" aria-hidden="true"></i></nav>
        <p class="cf-sync" data-sync role="status">${SYNC[D().syncState()] || ""}</p>
        <div data-body>${bodyOf(tab)}</div>
      </div>`;
  }

  function mount(root) {
    const area = root.querySelector("[data-cf]"), body = area.querySelector("[data-body]");
    let alive = true, closeDlg = null;

    /* 밑줄 위치 */
    const line = area.querySelector(".cf-tabs__line");
    const setLine = () => { const a = area.querySelector(".cf-tab.is-active"); line.style.left = a.offsetLeft + "px"; line.style.width = a.offsetWidth + "px"; };
    setLine();
    document.fonts && document.fonts.ready.then(() => alive && setLine());
    window.addEventListener("resize", setLine);

    /* 저장: 변경 전후의 성취를 견줘 새로 이룬 것(레벨 · 배지 · 지역 정복)을 축하 */
    function commit(ops) {
      const before = P().home.snapshot();
      D().send(ops);
      P().home.cheer(before, P().home.snapshot());
    }
    const ctx = { me, commit, editVisit: (v, id) => editVisit(v, id), fit: () => fit() };

    /* 화면 조각 (카페 찾기 · 지도 · 전체개요) */
    const myTab = tab; // 정리할 때는 이미 다음 화면일 수 있음
    const full = myTab === "find" || myTab === "map"; // 한 화면에 들어오게 높이를 맞추는 화면
    const footer = document.querySelector(".site-footer"), footerWas = footer && footer.hidden;
    let part = null;
    function fit() {
      const el = body.querySelector("[data-find], [data-maprow]");
      if (!el) return;
      if (el.classList.contains("cq-find--reco")) { el.style.height = ""; return; } // 아래에 추천 카페가 있으면 내용만큼만
      const room = document.documentElement.clientHeight - (el.getBoundingClientRect().top + window.scrollY) - 24;
      el.style.height = Math.max(440, Math.floor(room)) + "px";
      if (part && part.resize) part.resize();
    }
    if (full) {
      if (footer) footer.hidden = true; // 불필요한 세로 스크롤이 생기지 않게
      fit();
      window.addEventListener("resize", fit);
    }
    if (myTab === "find") part = P().find.mount(body, ctx);
    else if (myTab === "map") part = P().map.mount(body, ctx);
    else if (myTab === "overview") part = P().home.mount(body);
    if (full) document.fonts && document.fonts.ready.then(() => alive && fit());

    function draw() {
      if (!alive) return;
      if (part && part.update) { part.update(); return; }
      const paint = () => { body.innerHTML = bodyOf(tab); };
      if (JJ.motion && JJ.motion.swap) JJ.motion.swap(body, paint); else paint();
      JJ.cloud.hydrate(body);
    }
    function goMap(id) {
      const c = D().cafe(id);
      P().map.open({ cafe: id, sido: c ? Q().sidoOf(c) : "" });
      JJ.router.go("/cafes/map");
    }
    // 목록에서 삭제: 방문 기록 · 사진은 지우지 않음
    function dropCafe(id) {
      const c = D().cafe(id);
      if (!c) return;
      if (D().visits(id).length) { commit([{ coll: "cafes", item: { id, name: c.name, wish: false } }]); JJ.toast("목록에서 뺐어요. 방문 기록은 그대로 남아 있어요."); }
      else { commit([{ coll: "cafes", id, del: true }]); JJ.toast("카페를 삭제했어요."); }
    }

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
      // 폰: 키보드가 올라와도 보이는 영역 안에 (cafe-mobile.css 의 --vvh · --vvt)
      const vv = window.visualViewport;
      const fitVv = () => { dlg.style.setProperty("--vvh", `${vv.height}px`); dlg.style.setProperty("--vvt", `${vv.offsetTop}px`); };
      if (vv) { fitVv(); vv.addEventListener("resize", fitVv); vv.addEventListener("scroll", fitVv); }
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
        if (vv) { vv.removeEventListener("resize", fitVv); vv.removeEventListener("scroll", fitVv); }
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
      const base = btn.textContent;
      btn.addEventListener("click", () => {
        if (!armed) { armed = true; btn.textContent = text; btn.classList.add("is-armed"); setTimeout(() => { armed = false; btn.textContent = base; btn.classList.remove("is-armed"); }, 4000); return; }
        run();
      });
    }

    /* ---------- 카페 상세 ---------- */
    const row = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "");
    function openCafe(id) {
      const html = () => {
        const c = D().cafe(id), vs = D().visits(id), link = safeUrl(c.link);
        return `<div class="sm-box">${head(esc(c.name), dots([vs.length ? `방문 완료 · ${vs.length}회` : "미방문", esc(region(c)), stars(D().cafeStars(id))]))}
          <div class="sm-body cf-detail">
            <div class="cf-detail__pic">${picture(c, cafeCover(c), true)}</div>
            <div class="cf-detail__info">
              <dl class="cf-dl">
                ${row("주소", c.address ? esc(c.address) : "")}
                ${row("카페 유형", esc(Q().typesOf(c).map(Q().typeLabel).join(" · ")))}
                ${c.address || c.lat != null || c.naverLink ? `<div>${mapLinks(c)}</div>` : ""}
                ${row("참고 링크", link ? `<a class="cf-link" href="${esc(link)}" target="_blank" rel="noopener">${esc(link.replace(/^https?:\/\/(www\.)?/, "").slice(0, 46))}</a>` : "")}
                ${row(c.wish ? "가고 싶은 이유 · 메모" : "메모", c.reason ? `<span class="cf-pre">${esc(c.reason)}</span>` : "")}
              </dl>
              ${vs.length ? `<h3 class="cf-sub">방문 기록 ${vs.length}</h3><ul class="cf-hist" role="list">${vs.map((v) => `<li><button type="button" data-open-visit="${esc(v.id)}"><span>${JJ.date.dot(v.date)}</span><span>${esc(v.menu || "")}</span>${stars(D().visitStars(v.id))}</button></li>`).join("")}</ul>` : ""}
              <p class="cf-small">${dots([whoName(c) ? `등록 ${esc(whoName(c))}` : "", c.createdAt ? JJ.date.dot(JJ.date.toISO(new Date(c.createdAt))) : ""])}</p>
            </div>
          </div>
          <div class="sm-foot"><div class="sm-acts cf-acts">${c.wish || !vs.length ? '<button class="sm-btn cf-del" type="button" data-del>목록에서 삭제</button>' : '<button class="sm-btn cf-del" type="button" data-wish>가보고 싶은 카페에 추가</button>'}${c.lat != null ? '<button class="sm-btn" type="button" data-go-map>지도에서 보기</button>' : ""}<button class="sm-btn" type="button" data-edit>수정</button><button class="sm-btn sm-btn--save" type="button" data-new-visit>방문 기록 추가</button></div></div></div>`;
      };
      if (!D().cafe(id)) return;
      const bind = (dlg) => {
        dlg.querySelector("[data-edit]").onclick = () => editCafe(D().cafe(id));
        dlg.querySelector("[data-new-visit]").onclick = () => editVisit(null, id);
        dlg.querySelectorAll("[data-open-visit]").forEach((b) => { b.onclick = () => openVisit(b.dataset.openVisit); });
        const del = dlg.querySelector("[data-del]"), wish = dlg.querySelector("[data-wish]"), toMap = dlg.querySelector("[data-go-map]");
        if (del) armDelete(del, "한 번 더 눌러 삭제", () => { closeDlg(true); dropCafe(id); }); // 방문 기록은 남김
        if (wish) wish.onclick = () => { commit([{ coll: "cafes", item: { id, name: D().cafe(id).name, wish: true } }]); JJ.toast("가보고 싶은 카페에 추가했어요."); };
        if (toMap) toMap.onclick = () => { closeDlg(true); goMap(id); };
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
        const main = !m ? picture(c, c.image) : isVideo(m)
          ? `<span class="cf-pic cf-pic--video" data-video="${at}">${m.src ? `<video src="${esc(m.src)}" controls></video>` : `<button class="cf-btn" type="button" data-play>영상 재생</button>`}</span>`
          : `<span class="cf-pic cf-pic--fit">${img(m, c.name, true)}</span>`;
        const review = (p) => { const r = rs[p]; return `<section class="cf-rev"><h3>${esc(people()[p])}</h3>${r && (r.stars || r.text || r.again)
          ? `${r.stars ? starRow(r.stars) : ""}${r.text ? `<p class="cf-pre">${esc(r.text)}</p>` : ""}${r.again ? `<p class="cf-small">재방문 의사 ${esc(label(AGAIN, r.again))}</p>` : ""}` : '<p class="cf-small">아직 평가하지 않았어요.</p>'}</section>`; };
        return `<div class="sm-box">${head(esc(c.name), dots([JJ.date.long(v.date), esc(region(c)), stars(D().visitStars(id))]))}
          <div class="sm-body cf-detail">
            <div class="cf-detail__pic">${main}${media.length > 1 ? `<div class="cf-thumbs">${media.map((x, i) => `<button type="button" data-at="${i}" aria-label="${i + 1}번째 ${isVideo(x) ? "영상" : "사진"}" aria-pressed="${i === at}">${isVideo(x) ? "<span>영상</span>" : img(x, "")}</button>`).join("")}</div>` : ""}</div>
            <div class="cf-detail__info">
              <dl class="cf-dl">
                ${row("주소", c.address ? esc(c.address) : "")}
                ${row("주문한 메뉴", v.menu ? `<span class="cf-pre">${esc(v.menu)}</span>` : "")}
                ${row("지출 금액", v.cost != null && v.cost !== "" ? won(v.cost) : "")}
                ${row("함께 방문한 사람", esc(v.with))}
                ${row("기타 메모", v.note ? `<span class="cf-pre">${esc(v.note)}</span>` : "")}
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
          commit([lone ? { coll: "cafes", id: c.id, del: true } : { coll: "visits", id, del: true }]);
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
        <div class="cf-addr"><input class="sm-in" id="cf-addr" name="address" maxlength="200" value="${esc(c.address)}" placeholder="예: 서울 성동구 연무장길 00" autocomplete="off"><button class="sm-btn" type="button" data-find>주소로 찾기</button></div>
        <ul class="cf-found" data-found hidden></ul>
        <div class="cf-minimap jj-map" data-mini></div>
        <p class="sm-note cf-pos"><span data-pos></span><button class="cf-link" type="button" data-nopos hidden>위치 지우기</button></p></div>
      <div class="sm-f"><label class="sm-lab" for="cf-naver">네이버 지도 · 플레이스 링크</label><input class="sm-in" id="cf-naver" name="naverLink" maxlength="500" value="${esc(c.naverLink)}" placeholder="https://naver.me/…" autocomplete="off"></div>`;
    function bindPlace(box, c, kind) {
      const $ = (s) => box.querySelector(s);
      const name = $("[name=name]"), addr = $("[name=address]"), found = $("[data-found]"), posEl = $("[data-pos]");
      const naver = $("[name=naverLink]"), clear = $("[data-nopos]");
      let pos = c.lat != null && c.lng != null ? [c.lat, c.lng] : null, posFor = addr.value.trim(), changed = false, mini = null, mk = null, off = "", live = true;
      const say = (t) => {
        posEl.textContent = t || (off ? `${off} 위치 없이도 저장할 수 있어요.` : pos ? `위도 ${pos[0].toFixed(5)} · 경도 ${pos[1].toFixed(5)} — 지도를 누르거나 핀을 끌어 고칠 수 있어요.` : "지도를 누르면 위치가 정해져요. (선택)");
        clear.hidden = !pos;
      };
      function setPos(p, move) { pos = p; posFor = addr.value.trim(); changed = true; pinAt(move); say(); }
      function pinAt(move) {
        if (!mini) return;
        if (!pos) { if (mk) { mk.remove(); mk = null; } return; }
        if (!mk) mk = mini.marker({ at: pos, html: pinHtml(kind), size: PIN, title: "카페 위치", draggable: true, onDrag: (p) => setPos(p) });
        else mk.move(pos);
        if (move) mini.view(pos, 16, true);
      }
      clear.onclick = () => { setPos(null); };
      naver.addEventListener("change", () => { const n = JJ.maps.parseNaverLink(naver.value); if (n && n.at && !pos) setPos(n.at, true); }); // 링크에 좌표가 있으면
      async function find() {
        const q = addr.value.trim();
        if (!q) { say("주소를 먼저 적어 주세요."); addr.focus(); return; }
        const btn = $("[data-find]");
        btn.disabled = true; say("위치를 찾고 있어요."); found.hidden = true;
        try {
          const xs = await findPlaces(q);
          if (!live) return;
          if (!xs.length) { say("찾지 못했어요. 주소를 바꾸거나 지도를 눌러 위치를 정해 주세요."); return; }
          found.innerHTML = xs.map((x, i) => `<li><button type="button" data-i="${i}"><b>${esc(x.address)}</b></button></li>`).join("");
          if (xs.length === 1) { setPos([xs[0].lat, xs[0].lng], true); return; }
          found.hidden = false;
          found.onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b) return; const x = xs[Number(b.dataset.i)]; found.hidden = true; setPos([x.lat, x.lng], true); };
          say("알맞은 위치를 골라 주세요.");
        } catch (e) { if (live) say(e.message); } finally { btn.disabled = false; }
      }
      function noMap(e) {
        if (!live || off) return;
        off = e.message; mini = null; mk = null;
        $("[data-mini]").hidden = true; $("[data-find]").hidden = true;
        say();
      }
      const onFail = (e) => { if (e.detail.provider === PROVIDER) noMap(e.detail.error); };
      document.addEventListener("jj:maps-fail", onFail);
      $("[data-find]").onclick = find;
      addr.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); find(); } });
      say();
      (async () => {
        try {
          const m = await JJ.maps.create($("[data-mini]"), { provider: PROVIDER, center: pos || HOME.center, zoom: pos ? 16 : HOME.zoom, wheel: false });
          if (!live || off) { m.destroy(); return; }
          mini = m;
          pinAt();
          mini.onClick((p) => setPos(p));
        } catch (e) { noMap(e); }
      })();
      return {
        changed: () => changed,
        value: () => ({ name: name.value.trim(), address: addr.value.trim(), lat: pos ? pos[0] : null, lng: pos ? pos[1] : null, naverLink: (JJ.maps.parseNaverLink(naver.value) || {}).url || "" }),
        badLink: () => ((JJ.maps.parseNaverLink(naver.value) || {}).bad ? naver : null),
        // 저장할 때: 주소를 새로 적었는데 위치를 고르지 않았으면 한 번 찾아봄 (지도 자동 연동)
        async settle() {
          const a = addr.value.trim();
          if (a && a !== posFor && mini) {
            try { const x = (await findPlaces(a))[0]; if (x) { pos = [x.lat, x.lng]; posFor = a; } } catch (e) {}
          }
          return this.value();
        },
        free() { live = false; document.removeEventListener("jj:maps-fail", onFail); if (mini) { mini.destroy(); mini = null; } },
      };
    }

    /* ---------- 카페 등록 · 수정 ---------- */
    function editCafe(c) {
      const isNew = !c, x = c || {};
      let saving = false, saved = false, force = false, place, pic, types = Q().typesOf(x).slice(), art = x.art || "";
      const start = (f) => JSON.stringify([...new FormData(f)].filter(([, v]) => typeof v === "string")) + JSON.stringify([types, art]);
      const d = openDlg(`<form class="sm-box" novalidate>${head(isNew ? "카페 추가" : "카페 수정", isNew ? "가보고 싶은 카페" : esc(c.name))}
        <div class="sm-body cf-form"><div>${placeHtml(x)}</div>
          <div><div class="sm-f"><span class="sm-lab">대표 사진</span><div class="cf-ups" data-pic></div></div>
            <div class="sm-f"><label class="sm-lab" for="cf-link">참고 링크</label><input class="sm-in" id="cf-link" name="link" type="url" maxlength="500" value="${esc(x.link)}" placeholder="https://"></div>
            <div class="sm-f"><span class="sm-lab">카페 유형 <small>최대 3개</small></span><div class="cq-chips cq-chips--form" data-types>${Q().TYPES.map(([k, l]) => `<button type="button" data-type="${k}" aria-pressed="${types.includes(k)}">${l}</button>`).join("")}</div></div>
            <div class="sm-f"><span class="sm-lab">일러스트</span><div class="cq-arts" data-arts><button type="button" data-art="" aria-pressed="${!art}">자동</button>${Q().ARTS.map(([k, l]) => `<button type="button" data-art="${k}" aria-pressed="${art === k}" aria-label="${l}" title="${l}"><img src="${Q().artSrc(k)}" alt=""></button>`).join("")}</div></div>
            <div class="sm-f"><label class="sm-lab" for="cf-reason">방문하고 싶은 이유 및 메모</label><textarea class="sm-in cf-text" id="cf-reason" name="reason" maxlength="2000">${esc(x.reason)}</textarea></div></div>
        </div>${foot}</form>`, {
        cls: "cf-dlg--wide",
        dirty: () => start(form) !== first || place.changed() || pic.changed(),
        saving: () => saving,
        onClose: () => { place.free(); pic.free(); if (!saved) pic.cancel(); },
      });
      const form = d.dlg.querySelector("form"), err = form.querySelector("[data-err]");
      place = bindPlace(form, x, isNew || !D().isVisited(x) ? "wish" : "seen");
      pic = mediaPicker(form.querySelector("[data-pic]"), x.image ? [x.image] : [], {});
      const first = start(form);
      if (isNew && !touch()) form.elements.name.focus();
      form.addEventListener("click", (e) => {
        const b = e.target.closest("[data-type], [data-art]");
        if (!b) return;
        if ("art" in b.dataset) art = b.dataset.art;
        else if (types.includes(b.dataset.type)) types = types.filter((k) => k !== b.dataset.type);
        else if (types.length < 3) types.push(b.dataset.type);
        else { JJ.toast("유형은 3개까지 고를 수 있어요."); return; }
        form.querySelectorAll("[data-type]").forEach((n) => n.setAttribute("aria-pressed", String(types.includes(n.dataset.type))));
        form.querySelectorAll("[data-art]").forEach((n) => n.setAttribute("aria-pressed", String(n.dataset.art === art)));
      });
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
        if (place.badLink()) return fail("네이버 지도 또는 네이버 플레이스 링크인지 확인해 주세요.", place.badLink());
        saving = true;
        const btn = form.querySelector(".sm-btn--save"); btn.disabled = true; err.textContent = "";
        try {
          const p = await place.settle();
          const dup = D().same(p, x.id);
          if (dup && !force) { force = true; fail(`「${dup.name}」은(는) 이미 등록된 카페예요. 다른 카페라면 저장을 한 번 더 눌러 주세요.`); return; }
          const up = await pic.upload();
          if (c && !D().cafe(c.id)) throw new Error("이미 삭제된 카페예요.");
          const item = { ...p, link, reason: form.elements.reason.value.trim(), image: up.media[0] || null, types, art, sido: Q().sidoFrom(p.address) || x.sido || "", sigungu: Q().sigunguOf({ address: p.address }) || x.sigungu || "" };
          if (isNew) { const u = JJ.cloud.user && JJ.cloud.user(); Object.assign(item, { id: D().newId("cf"), wish: true, by: me(), byName: (u && u.name) || "", createdAt: new Date().toISOString() }); }
          else item.id = c.id;
          commit([{ coll: "cafes", item }]);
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
            <div class="sm-f"><label class="sm-lab" for="cf-with">함께 방문한 사람</label><input class="sm-in" id="cf-with" name="with" maxlength="100" value="${esc(x.with != null ? x.with : JJ.config.people.join(", "))}"></div>
            <div class="sm-f"><span class="sm-lab">방문 사진 및 영상</span><div class="cf-ups" data-pic></div></div>
            <div class="sm-f"><label class="sm-lab" for="cf-note">기타 메모</label><textarea class="sm-in cf-text" id="cf-note" name="note" maxlength="2000">${esc(x.note)}</textarea></div></div>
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
          box.innerHTML = `<div class="sm-f"><span class="sm-lab">카페</span><div class="cf-chosen">${picture(c, cafeCover(c))}<div><strong>${esc(c.name)}</strong><p class="cf-small">${esc(c.address || "주소 없음")}</p>${isNew && !cafeId ? '<button class="cf-link" type="button" data-other>다른 카페 선택</button>' : ""}</div></div></div>`;
          const o = box.querySelector("[data-other]");
          if (o) o.onclick = () => { cid = ""; asNew = false; drawPlace(); form.elements.name.focus(); };
          return;
        }
        box.innerHTML = placeHtml(seed || {});
        place = bindPlace(box, seed || {}, "seen");
        const name = box.querySelector("[name=name]"), sugg = box.querySelector("[data-sugg]");
        const list = () => {
          const q = D().norm(name.value);
          const xs = D().cafes().filter((y) => !q || D().norm(y.name).includes(q)).slice(0, 6);
          sugg.innerHTML = xs.map((y) => `<li data-pick="${esc(y.id)}"><b>${esc(y.name)}</b><span>${dots([D().isVisited(y) ? "방문한 카페" : "가보고 싶은 카페", esc(region(y))])}</span></li>`).join("");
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
      function pick(id) { cid = id; err.textContent = ""; drawPlace(); if (!touch()) form.elements.date.focus(); }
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
        if (place && place.badLink()) return fail("네이버 지도 또는 네이버 플레이스 링크인지 확인해 주세요.", place.badLink());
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
              ops.push({ coll: "cafes", item: { id: use, ...p, sido: Q().sidoFrom(p.address), sigungu: Q().sigunguOf({ address: p.address }), link: "", reason: "", image: null, wish: false, by: mine, byName: (u && u.name) || "", createdAt: new Date().toISOString() } });
            }
          }
          const up = await pic.upload();
          if (v && !D().visit(v.id)) throw new Error("이미 삭제된 방문 기록이에요.");
          if (cid && !D().cafe(cid)) throw new Error("이미 삭제된 카페예요.");
          const n = cost.value.replace(/\D/g, "");
          const item = { id: v ? v.id : D().newId("vs"), cafeId: use, date, menu: form.elements.menu.value.trim(), cost: n ? Number(n) : null, media: up.media, cover: up.cover, with: form.elements.with.value.trim(), note: form.elements.note.value.trim() };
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
          commit(ops);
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
      else if (s.mapCafe) goMap(s.mapCafe);
      else if (s.goRegion) { P().map.open({ sido: s.goRegion }); JJ.router.go("/cafes/map"); }
      else if ("wfRegion" in s) { wishSt.region = s.wfRegion; draw(); }
      else if (s.wfStatus) { wishSt.status = s.wfStatus; draw(); }
      else if (s.act === "visit") editVisit(null, s.id);
      else if (s.act === "edit") editCafe(D().cafe(s.id));
      else if (s.act === "drop") {
        if (!b.classList.contains("is-armed")) { b.classList.add("is-armed"); b.textContent = "한 번 더 눌러 삭제"; setTimeout(() => { if (b.isConnected) { b.classList.remove("is-armed"); b.textContent = "목록에서 삭제"; } }, 4000); return; }
        dropCafe(s.id);
      }
    }
    const onChange = (e) => { if (e.target.matches("[data-wf-sort]")) { wishSt.sort = e.target.value; draw(); } };
    // 더보기 메뉴: 바깥을 누르거나 메뉴의 항목을 고르면 닫음 (삭제는 두 번 눌러야 하므로 열어 둠)
    const onDocClick = (e) => { area.querySelectorAll(".cq-more[open]").forEach((d) => { if (!d.contains(e.target) || e.target.closest(".cq-more__menu button:not([data-act='drop'])")) d.open = false; }); };
    const onSync = (e) => { const el = area.querySelector("[data-sync]"); if (el) el.textContent = SYNC[e.detail.state] || ""; };
    area.addEventListener("click", onClick);
    area.addEventListener("change", onChange);
    document.addEventListener("click", onDocClick);
    document.addEventListener("jj:cafes", draw);
    document.addEventListener("jj:cafes-sync", onSync);
    return () => {
      alive = false;
      if (closeDlg) closeDlg(true);
      if (part && part.free) part.free();
      if (full && footer) footer.hidden = footerWas;
      window.removeEventListener("resize", fit);
      window.removeEventListener("resize", setLine);
      document.removeEventListener("click", onDocClick);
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
