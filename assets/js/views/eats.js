/**
 * 맛집탐방 — 전체개요 · 가고 싶은 맛집 · 다녀온 맛집 · 방문 기록 + 맛집 한 곳 보기 (2026-12-05, PC 기준)
 * ---------------------------------------------------------
 * 데이터는 JJ.eats (맛집 · 방문 · 사람별 평가). 통계는 저장하지 않고 계산
 * 흐름: 맛집 추가(가고 싶은 맛집에 담기) → 다녀오면 「방문 기록」(날짜 · 먹은 메뉴 · 쓴 돈 · 사진 · 준호/조안 각자 별점 · 한줄평 · 다시 갈래요)
 * 팝업(dialog.sm): 맛집 추가/수정 · 방문 기록 — 껍데기는 조안코안과 같은 JJ.knitUI.dialogKit
 * 검색: 카페탐방과 같은 서버 네이버 지역 검색(cafeSearch, 키가 등록됐을 때만 · 검색 버튼을 누를 때만 · 같은 한도를 나눠 씀)
 *       키가 없거나 미리보기면 직접 입력. 결과는 고른 것만 저장(이름 · 주소 · 분류 · 좌표 · 링크)
 * 사진: JJ.cloud.uploadPhoto (드라이브) — 큰 사진 1920px + 작은 사진 720px. 저장을 눌렀을 때만 올림
 */
(function () {
  const D = () => JJ.eats;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const TABS = [["overview", "전체개요"], ["wish", "가고 싶은 맛집"], ["visited", "다녀온 맛집"], ["visits", "방문 기록"]];
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 이 기기에만 보관돼요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  const MAX_PHOTOS = 20, MAX_MENUS = 20, PAGE = 24, RECENT = 3, BEST = 5, NEXT = 4;
  const href = (k) => (k === "overview" ? "#/eats" : `#/eats/${k}`);
  const placeHref = (id) => `#/eats/place/${encodeURIComponent(id)}`;
  const todayISO = () => JJ.date.toISO(JJ.date.today());
  const people = () => JJ.config.people;
  const won = (n) => `${Number(n).toLocaleString("ko-KR")}원`;
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  const flat = (v) => String(v || "").toLowerCase().replace(/\s+/g, "");
  // 로그인한 사람이 두 사람 중 누구인지 (0 · 1 · 모르면 null)
  function me() {
    const u = JJ.cloud.user && JJ.cloud.user();
    const i = u && u.name ? people().findIndex((p) => p && u.name.includes(p)) : -1;
    return i >= 0 ? i : null;
  }
  const searchOk = () => !!(JJ.cloud.enabled && JJ.cafes && JJ.cafes.searchReady());

  let tab = "overview";
  const filter = { kind: "", area: "", q: "", sort: "star" };
  let shown = PAGE;

  /* ---------- 조각 ---------- */
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.2 2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9-4.4-4.1 6-.8Z"/></svg>';
  const num1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
  const star = (x, label) => (x == null ? "" : `<span class="eat-star" aria-label="${esc(label || "별점")} ${num1(x)}점">${STAR}<b>${num1(x)}</b></span>`);
  const kindTag = (p) => `<span class="eat-kind eat-kind--${esc(D().kind(p.kind).id)}">${esc(D().kind(p.kind).name)}</span>`;
  function img(p, alt, full) {
    if (!p) return "";
    return p.src ? `<img src="${esc(p.src)}" alt="${esc(alt)}" loading="lazy">`
      : `<img class="photo__drive" data-drive-id="${esc(full ? p.id : p.thumb || p.id)}" alt="${esc(alt)}" loading="lazy">`;
  }
  const coverOf = (v) => (v.photos || []).find((p) => p.id === v.cover) || (v.photos || [])[0] || null;
  // 맛집의 대표 사진: 가장 최근 방문의 대표 사진
  function placeCover(id) { for (const v of D().visits(id)) { const c = coverOf(v); if (c) return c; } return null; }
  // 사진이 없으면 음식 종류의 수채화 (assets/img/menu/, 종류 이름은 카드의 이름표가 이미 말해 줌)
  const ART = { korean: "korean", meat: "yakiniku", seafood: "seafood", japanese: "sushi", chinese: "chinese", western: "western", asian: "curry", snack: "snack", noodle: "ramen", pub: "izakaya", etc: "food" };
  const art = (kind) => `<img class="eat-art" src="assets/img/menu/${ART[D().kind(kind).id] || "food"}.webp" alt="" loading="lazy" decoding="async">`;
  const plate = (p) => `<span class="eat-plate">${art(p.kind)}</span>`;
  const meta = (xs) => xs.filter(Boolean).map((x) => `<span>${x}</span>`).join("");
  const againText = (a) => (a === true ? "다시 갈래요" : a === false ? "한 번이면 충분" : "");

  function placeCard(p) {
    const s = D().stats(p.id), c = placeCover(p.id);
    const status = s.count ? `방문 ${s.count}회 · 마지막 ${JJ.date.dot(s.last)}` : "아직 안 가 봤어요";
    const stars = [0, 1].map((w) => (s.per[w] == null ? "" : `<span class="eat-who">${esc(people()[w])} ${star(s.per[w], people()[w])}</span>`)).join("");
    return `<li class="eat-item" data-flip="${esc(p.id)}">
      <a class="eat-card" href="${placeHref(p.id)}">
        <span class="eat-pic">${c ? img(c, "") : plate(p)}${D().loved(s) ? '<span class="eat-love">다시 갈래요</span>' : ""}</span>
        <span class="eat-meta">${kindTag(p)}${p.area ? `<span>${esc(p.area)}</span>` : ""}</span>
        <strong class="eat-card__title">${esc(p.name)}</strong>
        ${!s.count && p.why ? `<span class="eat-card__text">${esc(p.why)}</span>` : ""}
        <span class="eat-card__foot"><span class="eat-status${s.count ? " is-done" : ""}">${status}</span>${stars ? `<span class="eat-stars">${stars}</span>` : ""}</span>
      </a>
      ${s.count ? "" : `<button class="eat-quick" type="button" data-visit-at="${esc(p.id)}">다녀왔어요</button>`}
    </li>`;
  }
  const placeGrid = (xs) => `<ul class="eat-grid" role="list">${xs.map(placeCard).join("")}</ul>`;

  // 방문 한 번 (place: 맛집 이름을 보일지)
  function visitRow(v, withPlace) {
    const p = D().place(v.placeId) || { name: "삭제된 맛집", kind: "etc" }, c = coverOf(v), ps = v.photos || [];
    const rv = [0, 1].map((w) => {
      const r = D().review(v.id, w);
      if (!r) return "";
      return `<li><span class="eat-rv__who">${esc(people()[w])}</span>${r.star ? star(r.star, people()[w]) : ""}${r.note ? `<span class="eat-rv__note">${esc(r.note)}</span>` : ""}${typeof r.again === "boolean" ? `<span class="eat-again${r.again ? " is-yes" : ""}">${againText(r.again)}</span>` : ""}</li>`;
    }).join("");
    return `<li class="eat-visit" data-flip="${esc(v.id)}">
      <div class="eat-visit__pic">${c ? `<button type="button" data-photo="${esc(v.id)}" data-at="${ps.indexOf(c)}" aria-label="사진 크게 보기">${img(c, "")}${ps.length > 1 ? `<span class="eat-visit__n">${ps.length}</span>` : ""}</button>` : plate(p)}</div>
      <div class="eat-visit__text">
        <p class="eat-meta"><span>${esc(JJ.date.long(v.date))}</span>${withPlace ? kindTag(p) : ""}${v.cost > 0 ? `<span>${won(v.cost)}</span>` : ""}</p>
        ${withPlace ? `<a class="eat-visit__name" href="${placeHref(v.placeId)}">${esc(p.name)}</a>` : ""}
        ${(v.menus || []).length ? `<ul class="eat-menus" role="list" aria-label="먹은 메뉴">${v.menus.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}
        ${v.note ? `<p class="eat-visit__note">${esc(v.note)}</p>` : ""}
        ${rv ? `<ul class="eat-rv" role="list">${rv}</ul>` : ""}
      </div>
      <div class="eat-visit__acts"><button class="eat-link" type="button" data-vedit="${esc(v.id)}">수정</button><button class="eat-link" type="button" data-vdel="${esc(v.id)}">삭제</button></div>
    </li>`;
  }
  const visitList = (xs, withPlace) => `<ol class="eat-visits" role="list">${xs.map((v) => visitRow(v, withPlace)).join("")}</ol>`;

  const addPlaceBtn = (navy) => `<button class="eat-btn${navy ? " eat-btn--navy" : ""}" type="button" data-add-place>+ 맛집 추가</button>`;
  const addVisitBtn = (navy) => `<button class="eat-btn${navy ? " eat-btn--navy" : ""}" type="button" data-add-visit>+ 방문 기록</button>`;
  const empty = (text, btns) => `<div class="eat-empty">${btns && btns.includes("data-reset") ? "" : art("korean")}<p>${text}</p>${btns ? `<div class="eat-empty__acts">${btns}</div>` : ""}</div>`;
  const more = (n, total) => (total > n ? `<div class="eat-more"><button class="eat-btn" type="button" data-more>더 보기</button></div>` : "");
  const dd = (key, name, text, set) => `<button class="eat-dd${set ? " is-set" : ""}" type="button" data-dd="${key}" aria-haspopup="listbox" aria-expanded="false" aria-label="${name}"><span>${esc(text)}</span></button>`;

  /* ---------- 전체개요 ---------- */
  // 영역 하나로 된 화면 (넘치는 목록은 휴대폰에서 영역 안에서만 스크롤 — page-deck.css)
  const one = (name, inner) => `<div class="pg-sec eat-pg" data-pg-sec="${name}">${inner}</div>`;
  function overview() {
    const ps = D().places(), all = D().visits();
    const head = `<header class="eat-head"><div><h1>맛집탐방</h1><p>가고 싶은 곳과 다녀온 날의 맛을 함께 남겨요.</p></div><div class="eat-head__acts">${addPlaceBtn()}${addVisitBtn(true)}</div></header>`;
    if (!ps.length) return one("맛집탐방", head + empty("아직 담아 둔 맛집이 없어요. 가 보고 싶은 곳부터 담아 볼까요?", addPlaceBtn(true)));
    const stats = ps.map((p) => ({ p, s: D().stats(p.id) }));
    const visited = stats.filter((x) => x.s.count), waiting = stats.filter((x) => x.p.wish && !x.s.count), loved = visited.filter((x) => D().loved(x.s));
    const spent = all.reduce((t, v) => t + (v.cost > 0 ? v.cost : 0), 0);
    const tile = (n, unit, label, link) => `<a class="eat-tile" href="${link}"><span class="eat-tile__n">${n}<small>${unit}</small></span><span class="eat-tile__l">${label}</span></a>`;
    const best = visited.filter((x) => x.s.star != null).sort((a, b) => b.s.star - a.s.star || b.s.count - a.s.count || (a.s.last < b.s.last ? 1 : -1)).slice(0, BEST);
    // 음식 종류: 다녀온 횟수
    const byKind = D().KINDS.map((k) => ({ k, n: all.filter((v) => D().kind((D().place(v.placeId) || {}).kind).id === k.id).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
    const max = Math.max(1, ...byKind.map((x) => x.n));
    const next = waiting.sort((a, b) => ((a.p.createdAt || "") < (b.p.createdAt || "") ? 1 : -1)).slice(0, NEXT).map((x) => x.p);
    // 영역별로 넘겨 보기 (사용자 요청 2026-12-05, page-deck.js): ① 현황 ② 최근 방문 ③ 베스트 · 자주 먹은 음식 ④ 다음에 가 볼 곳
    return `<div class="pg-sec eat-pg eat-pg--hero" data-pg-sec="맛집탐방">${head}
      <div class="eat-tiles">
        ${tile(visited.length, "곳", "다녀온 맛집", href("visited"))}
        ${tile(all.length, "번", "함께한 식사", href("visits"))}
        ${tile(waiting.length, "곳", "아직 못 가 본 곳", href("wish"))}
        ${tile(loved.length, "곳", "다시 가고 싶은 곳", href("visited"))}
      </div>
      ${spent ? `<p class="eat-spent">기록한 식사비 합계 ${won(spent)}</p>` : ""}</div>
      ${all.length ? `<section class="pg-sec eat-pg eat-sec" data-pg-sec="최근 방문"><div class="eat-sec__head"><h2>최근 방문</h2><a href="${href("visits")}">전체 보기</a></div>${visitList(all.slice(0, RECENT), true)}</section>` : ""}
      ${best.length || byKind.length ? `<div class="pg-sec eat-pg" data-pg-sec="우리의 베스트"><div class="eat-pair">
        ${best.length ? `<section class="eat-sec eat-box"><div class="eat-sec__head"><h2>우리의 베스트</h2></div>
          <ol class="eat-best" role="list">${best.map((x, i) => `<li><a href="${placeHref(x.p.id)}"><span class="eat-best__no">${i + 1}</span><span class="eat-best__name"><strong>${esc(x.p.name)}</strong><small>${esc([D().kind(x.p.kind).name, x.p.area, `방문 ${x.s.count}회`].filter(Boolean).join(" · "))}</small></span>${star(x.s.star, "두 사람 평균")}</a></li>`).join("")}</ol></section>` : ""}
        ${byKind.length ? `<section class="eat-sec eat-box"><div class="eat-sec__head"><h2>자주 먹은 음식</h2></div>
          <ul class="eat-bars" role="list">${byKind.map((x) => `<li><span>${esc(x.k.name)}</span><span class="eat-bars__bar"><i style="width:${Math.round((x.n / max) * 100)}%"></i></span><b>${x.n}번</b></li>`).join("")}</ul></section>` : ""}
      </div></div>` : ""}
      ${next.length ? `<section class="pg-sec eat-pg eat-sec" data-pg-sec="다음에 가 볼 곳"><div class="eat-sec__head"><h2>다음에 가 볼 곳</h2><a href="${href("wish")}">전체 보기</a></div>${placeGrid(next)}</section>` : ""}`;
  }

  /* ---------- 목록 공통 (종류 · 동네 · 검색) ---------- */
  function checkFilter() {
    if (filter.area && !D().areas().includes(filter.area)) filter.area = "";
  }
  const hitPlace = (p) => {
    const q = flat(filter.q);
    return (!filter.kind || D().kind(p.kind).id === filter.kind) && (!filter.area || p.area === filter.area)
      && (!q || [p.name, p.area, p.address, p.why, ...D().menus(p.id)].some((v) => flat(v).includes(q)));
  };
  const SORTS = [["star", "별점 높은 순"], ["recent", "최근 방문 순"], ["count", "많이 간 순"]];
  const filters = (withSort) => `${dd("kind", "음식 종류", filter.kind ? D().kind(filter.kind).name : "모든 음식", filter.kind)}${D().areas().length ? dd("area", "동네", filter.area || "모든 동네", filter.area) : ""}${withSort ? dd("sort", "정렬", SORTS.find(([k]) => k === filter.sort)[1], false) : ""}`;
  const bar = (withSort, placeholder, btns) => `<div class="eat-bar">
      <div class="eat-bar__side" data-filters>${filters(withSort)}</div>
      <div class="eat-bar__side">
        <input class="eat-search" type="search" data-q value="${esc(filter.q)}" placeholder="${placeholder}" aria-label="${placeholder}" maxlength="60" autocomplete="off">${btns}
      </div>
    </div>`;
  const noHit = () => empty("조건에 맞는 기록이 없어요.", `<button class="eat-link" type="button" data-reset>조건 지우기</button>`);

  function wishList() {
    const all = D().wishes();
    if (!all.length) return empty("가고 싶은 맛집을 담아 두면 여기에 모여요.", addPlaceBtn(true));
    // 아직 안 가 본 곳 먼저, 그다음 최근에 담은 순
    const xs = all.filter(hitPlace).sort((a, b) => (D().isVisited(a.id) - D().isVisited(b.id)) || ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
    return xs.length ? placeGrid(xs.slice(0, shown)) + more(shown, xs.length) : noHit();
  }
  function visitedList() {
    const all = D().places().filter((p) => D().isVisited(p.id));
    if (!all.length) return empty("다녀온 맛집이 아직 없어요. 다녀온 날을 기록해 보세요.", addVisitBtn(true));
    const st = new Map(all.map((p) => [p.id, D().stats(p.id)]));
    const by = {
      star: (a, b) => (st.get(b.id).star ?? -1) - (st.get(a.id).star ?? -1) || st.get(b.id).count - st.get(a.id).count,
      recent: (a, b) => (st.get(a.id).last < st.get(b.id).last ? 1 : st.get(a.id).last > st.get(b.id).last ? -1 : 0),
      count: (a, b) => st.get(b.id).count - st.get(a.id).count || (st.get(a.id).last < st.get(b.id).last ? 1 : -1),
    }[filter.sort];
    const xs = all.filter(hitPlace).sort(by);
    return xs.length ? placeGrid(xs.slice(0, shown)) + more(shown, xs.length) : noHit();
  }
  function visitsList() {
    const all = D().visits();
    if (!all.length) return empty("다녀온 날의 메뉴와 맛을 기록해 보세요.", addVisitBtn(true));
    const q = flat(filter.q);
    const xs = all.filter((v) => {
      const p = D().place(v.placeId) || {};
      if (filter.kind && D().kind(p.kind).id !== filter.kind) return false;
      if (filter.area && p.area !== filter.area) return false;
      return !q || [p.name, p.area, v.note, ...(v.menus || []), ...D().reviewsOf(v.id).map((r) => r.note)].some((x) => flat(x).includes(q));
    });
    if (!xs.length) return noHit();
    const part = xs.slice(0, shown), months = [...new Set(part.map((v) => v.date.slice(0, 7)))];
    return months.map((m) => `<section class="eat-month" data-flip="m${esc(m)}"><h2>${Number(m.slice(0, 4))}년 ${Number(m.slice(5))}월</h2>${visitList(part.filter((v) => v.date.startsWith(m)), true)}</section>`).join("") + more(shown, xs.length);
  }
  const LISTS = { wish: wishList, visited: visitedList, visits: visitsList };
  function listPage(k) {
    const label = TABS.find(([x]) => x === k)[1];
    const btns = k === "visits" ? addVisitBtn(true) : k === "wish" ? addPlaceBtn(true) : addVisitBtn(true);
    return `<h1 class="eat-sr">${label}</h1>${bar(k === "visited", k === "visits" ? "메뉴 · 한줄평 검색" : "맛집 · 메뉴 검색", btns)}<div data-list>${LISTS[k]()}</div>`;
  }

  const tabsHtml = (on) => `<nav class="eat-tabs" aria-label="맛집탐방 메뉴" data-pg-tabs>${TABS.map(([k, l]) => `<a class="eat-tab${k === on ? " is-active" : ""}" href="${href(k)}"${k === on ? ' aria-current="page"' : ""}>${l}</a>`).join("")}<i class="eat-tabs__line" aria-hidden="true"></i></nav>
    <p class="eat-sync" data-sync role="status">${SYNC[D().syncState()] || ""}</p>`;

  /* ---------- 화면 공통 (메뉴 밑줄 · 저장 상태 · 팝업 · 방문 수정/삭제 · 사진) ---------- */
  function setup(root, draw) {
    const area = root.querySelector("[data-eat]");
    let alive = true;
    const line = area.querySelector(".eat-tabs__line");
    const setLine = () => { const a = area.querySelector(".eat-tab.is-active"); if (!a) { line.style.width = "0"; return; } line.style.left = a.offsetLeft + "px"; line.style.width = a.offsetWidth + "px"; };
    setLine();
    if (document.fonts) document.fonts.ready.then(() => alive && setLine());
    window.addEventListener("resize", setLine);
    const onSync = (e) => { area.querySelector("[data-sync]").textContent = SYNC[e.detail.state] || ""; draw(); };
    const onData = () => { if (alive) draw(); };
    document.addEventListener("jj:eats", onData);
    document.addEventListener("jj:eats-sync", onSync);
    const kit = JJ.knitUI.dialogKit(root, () => alive);
    const f = forms(kit);
    const armed = new Map(); // 두 번 눌러 삭제
    // 방문 줄 · 버튼 (어느 화면이든 같음)
    area.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const ds = b.dataset;
      if ("addPlace" in ds) f.editPlace(null);
      else if ("addVisit" in ds) f.editVisit(null, root.dataset.placeId || "");
      else if (ds.visitAt) f.editVisit(null, ds.visitAt);
      else if (ds.vedit) { const v = D().visit(ds.vedit); if (v) f.editVisit(v); }
      else if (ds.photo) { const v = D().visit(ds.photo); if (v) zoom(v, Number(ds.at) || 0); }
      else if (ds.vdel) {
        if (!armed.has(ds.vdel)) {
          b.textContent = "한 번 더 누르면 삭제돼요";
          armed.set(ds.vdel, setTimeout(() => { armed.delete(ds.vdel); if (b.isConnected) b.textContent = "삭제"; }, 4000));
          return;
        }
        clearTimeout(armed.get(ds.vdel)); armed.delete(ds.vdel);
        D().send([{ coll: "visits", id: ds.vdel, del: true }]);
        JJ.toast("방문 기록을 삭제했어요.");
      }
    });
    return {
      area, ...f,
      redraw(el, html) { JJ.motion.swap(el, () => { el.innerHTML = html; }); JJ.cloud.hydrate(el); },
      free() {
        alive = false;
        armed.forEach((t) => clearTimeout(t));
        kit.shutAll();
        JJ.overlay.closeMenu();
        window.removeEventListener("resize", setLine);
        document.removeEventListener("jj:eats", onData);
        document.removeEventListener("jj:eats-sync", onSync);
      },
    };
  }

  /* ---------- 사진 확대 ---------- */
  function zoom(v, at) {
    const xs = v.photos || [], many = xs.length > 1, p = D().place(v.placeId) || { name: "" };
    if (!xs.length) return;
    const dlg = JJ.overlay.dialog("eat-zoom", "eat-zoom-t", `<div class="eat-zoom__pic" data-pic></div>
      <div class="eat-zoom__bar"><div class="eat-zoom__info"><h2 id="eat-zoom-t">${esc(p.name)}</h2><p>${esc([JJ.date.long(v.date), (v.menus || []).join(", ")].filter(Boolean).join("  ·  "))}</p></div>
        <div class="eat-zoom__acts">${many ? `<button type="button" data-step="-1">이전</button><span data-no aria-live="polite"></span><button type="button" data-step="1">다음</button>` : ""}</div>
        <div class="eat-zoom__acts eat-zoom__acts--end"><button type="button" data-close>닫기</button></div></div>`);
    const pic = dlg.querySelector("[data-pic]");
    function show(n) {
      at = (n + xs.length) % xs.length;
      const ph = xs[at];
      pic.innerHTML = ph.src || !ph.thumb ? img(ph, `${p.name} 사진`, true) : `${img(ph, "")}${img(ph, `${p.name} 사진`, true)}`;
      if (many) dlg.querySelector("[data-no]").textContent = `${at + 1} / ${xs.length}`;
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

  /* ---------- 양식 조각: 사진 (추가 · 대표 · 순서 · 빼기) — 가족일기와 같은 방식 ---------- */
  const shrink = (file) => new Promise((yes, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); yes(cv.toDataURL("image/jpeg", 0.8)); };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error(`${file.name} 파일을 읽을 수 없어요.`)); };
    im.src = url;
  });
  const sizeOf = (url) => new Promise((yes) => { const im = new Image(); im.onload = () => yes({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => yes({}); im.src = url; });
  function photoPicker(box, rec, onChange) {
    const items = (rec.photos || []).map((p) => ({ key: p.id, p }));
    const done = new Map(); // key → 올린 결과 (저장이 중간에 실패하면 다시 올리지 않음)
    let top = rec.cover || "", changed = false;
    const touch = () => { changed = true; onChange(); };
    function tile(x, i) {
      const is = x.key === top;
      return `<div class="eat-up${is ? " is-cover" : ""}" data-key="${esc(x.key)}">
        ${x.p ? img(x.p, "") : `<img src="${esc(x.url)}" alt="">`}
        <div class="eat-up__top"><button type="button" data-top="${esc(x.key)}" aria-pressed="${is}">${is ? "대표 사진" : "대표로"}</button><button type="button" data-drop="${esc(x.key)}" aria-label="${i + 1}번째 사진 삭제">삭제</button></div>
      </div>`;
    }
    function paint() {
      if (!items.some((x) => x.key === top)) top = (items[0] || {}).key || "";
      JJ.motion.swap(box, () => {
        box.innerHTML = items.map(tile).join("") + (items.length < MAX_PHOTOS ? `<label class="eat-up eat-up--add"><input type="file" accept="image/*" multiple aria-label="사진 추가"><span>사진 추가</span></label>` : "");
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
    box.addEventListener("dragover", (e) => { if ([...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
    box.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files.length) add(e.dataTransfer.files); });
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const key = b.closest("[data-key]").dataset.key, i = items.findIndex((x) => x.key === key);
      if (b.dataset.top) top = key;
      if (b.dataset.drop) { if (items[i].url) URL.revokeObjectURL(items[i].url); items.splice(i, 1); }
      touch(); paint();
      const n = box.querySelector(b.dataset.top ? `[data-top="${CSS.escape(key)}"]` : "input, button");
      if (n) n.focus();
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
      cancel() { if (JJ.cloud.enabled && done.size) JJ.cloud.discard([...done.values()]); },
      used(photos) { const ids = new Set(photos.map((p) => p.id)), left = [...done.values()].filter((p) => !ids.has(p.id)); if (JJ.cloud.enabled && left.length) JJ.cloud.discard(left); done.clear(); },
      free() { items.forEach((x) => x.url && URL.revokeObjectURL(x.url)); },
    };
  }

  /* ---------- 검색 결과 → 맛집 칸 ---------- */
  // 네이버 분류 글자(예: "한식>육류,고기요리")에 분명히 적힌 것만 — 모르면 비워 둠
  const KIND_RULES = [["pub", /술집|주점|호프|포차|이자카야|와인바|칵테일|바\(BAR\)/], ["meat", /육류|고기|삼겹|갈비|곱창|막창|닭갈비|족발|보쌈|소고기|돼지/], ["seafood", /해물|생선|횟집|회|조개|장어|대게|게요리|굴요리/],
    ["snack", /분식|떡볶이|김밥/], ["noodle", /국수|칼국수|냉면|막국수|라면|면요리/], ["japanese", /일식|초밥|스시|돈가스|라멘|우동|덮밥/], ["chinese", /중식|중국|마라|딤섬/],
    ["western", /양식|이탈리|파스타|피자|스테이크|햄버거|버거|프랑스|브런치|멕시|스페인/], ["asian", /아시아|베트남|태국|인도|쌀국수|동남아/], ["korean", /한식|백반|국밥|찌개|한정식|해장국|감자탕|순대|두부|비빔밥|죽/]];
  const kindFrom = (cat) => { const c = String(cat || ""); const hit = KIND_RULES.find(([, re]) => re.test(c)); return hit ? hit[0] : ""; };
  // 주소에서 동네 (예: "창원 상남동")
  function areaFrom(x) {
    const t = String(x.jibun || x.address || "").split(/\s+/);
    const city = t.find((w, i) => i > 0 && /(시|군)$/.test(w)) || (t[0] || "");
    const dong = t.find((w) => /(동|읍|면|\d가)$/.test(w) && w !== city) || t.find((w, i) => i > 0 && /구$/.test(w)) || "";
    return [city.replace(/(특별자치시|특별시|광역시|특별자치도)$/, "").replace(/시$/, ""), dong].filter(Boolean).join(" ");
  }
  const CAFE = /카페|커피|디저트|베이커리|제과|찻집|전통차|아이스크림|도넛|빙수/;

  function forms({ openDlg }) {
    const head = JJ.knitUI.head;
    const field = (id, name, text, value, attrs) => `<div class="sm-f"><label class="sm-lab" for="eat-${id}">${text}</label><input class="sm-in" id="eat-${id}" name="${name}" value="${esc(value)}" autocomplete="off" ${attrs || ""}></div>`;
    const foot = `<div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
          <div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">저장</button></div>
          <div class="sm-acts" data-ask="leave" hidden><button class="sm-btn" type="button" data-keep>계속 작성</button><button class="sm-btn sm-btn--leave" type="button" data-leave>저장하지 않고 닫기</button></div></div>`;

    /* ---------- 맛집 추가 · 수정 (done: 새로 저장한 맛집 id 를 받음) ---------- */
    function editPlace(p, done) {
      const isNew = !p, x = p || { wish: true };
      let saving = false, kind = x.kind || "", picked = isNew ? null : { ext: x.ext || "", lat: x.lat, lng: x.lng };
      const kindChips = () => D().KINDS.map((k) => `<button class="sm-type" type="button" data-kind="${esc(k.id)}" aria-pressed="${kind === k.id}">${esc(k.name)}</button>`).join("");
      const find = !isNew ? "" : searchOk()
        ? `<div class="eat-find"><span class="sm-lab">네이버에서 찾기</span><div class="eat-add"><input class="sm-in" data-find maxlength="60" placeholder="가게 이름이나 「동네 + 음식」 (예: 상남동 국밥)" aria-label="맛집 검색어" autocomplete="off"><button class="sm-btn" type="button" data-find-go>찾기</button></div><div data-found></div></div>`
        : `<p class="eat-hint">${JJ.cloud.enabled ? "네이버 검색 키가 등록되면 이름으로 찾아 넣을 수 있어요. 지금은 직접 적어 주세요." : "미리보기에서는 검색을 쓸 수 없어요. 직접 적어 주세요."}</p>`;
      const d = openDlg(`<form class="sm-box" novalidate>${head(isNew ? "맛집 추가" : "맛집 정보 수정")}
        <div class="sm-body eat-form eat-form--one">
          ${find}
          ${field("name", "name", '가게 이름 <em class="eat-req">필수</em>', x.name, 'maxlength="60"')}
          <div class="sm-f"><span class="sm-lab">음식 종류</span><div class="sm-types" role="group" aria-label="음식 종류" data-kinds>${kindChips()}</div></div>
          <div class="eat-two">${field("area", "area", "동네", x.area, 'maxlength="40" placeholder="예: 창원 상남동" list="eat-areas"')}${field("address", "address", "주소", x.address, 'maxlength="120"')}</div>
          <datalist id="eat-areas">${D().areas().map((a) => `<option value="${esc(a)}"></option>`).join("")}</datalist>
          ${field("link", "link", "링크 (지도 · SNS)", x.link, 'maxlength="300" type="url" placeholder="https://"')}
          <div class="sm-f"><label class="sm-lab" for="eat-why">메모 · 가고 싶은 이유</label><textarea class="sm-in eat-text" id="eat-why" name="why" maxlength="500">${esc(x.why)}</textarea></div>
          <label class="sm-tbd eat-check"><input type="checkbox" name="wish"${x.wish ? " checked" : ""}>가고 싶은 맛집에 담기</label>
        </div>${foot}</form>`, {
        cls: "eat-dlg",
        dirty: () => snapshot() !== first,
        saving: () => saving,
      });
      const form = d.dlg.querySelector("form"), err = form.querySelector("[data-err]"), f = form.elements;
      const snapshot = () => JSON.stringify([f.name.value, f.area.value, f.address.value, f.link.value, f.why.value, f.wish.checked, kind]);
      const first = snapshot();
      (isNew && searchOk() ? form.querySelector("[data-find]") : f.name).focus();
      let found = [];
      async function search() {
        const input = form.querySelector("[data-find]"), q = input.value.trim(), box = form.querySelector("[data-found]");
        if (q.length < 2) { err.textContent = "검색어를 두 글자 이상 적어 주세요."; input.focus(); return; }
        box.innerHTML = '<p class="eat-hint" role="status">찾고 있어요.</p>';
        try {
          const res = await JJ.cloud.api("cafeSearch", { q });
          found = (res.items || []).filter((r) => !CAFE.test(r.category || ""));
          box.innerHTML = found.length
            ? `<ul class="eat-found" role="list">${found.map((r, i) => `<li><button type="button" data-pick="${i}"><strong>${esc(r.name)}</strong><small>${esc([r.category, r.address].filter(Boolean).join(" · "))}</small></button></li>`).join("")}</ul>`
            : '<p class="eat-hint">찾은 맛집이 없어요. 검색어를 바꾸거나 직접 적어 주세요.</p>';
        } catch (e) {
          box.innerHTML = `<p class="eat-hint">${esc(e.message || "검색하지 못했어요.")} 직접 적어 주세요.</p>`;
        }
      }
      function pick(r) {
        f.name.value = r.name || "";
        f.address.value = r.address || "";
        f.area.value = areaFrom(r);
        f.link.value = safeUrl(r.link) || "";
        const k = kindFrom(r.category);
        if (k) { kind = k; form.querySelector("[data-kinds]").innerHTML = kindChips(); }
        picked = { ext: "nv:" + D().norm(r.name) + "|" + D().norm(r.address), lat: r.lat, lng: r.lng };
        form.querySelector("[data-found]").innerHTML = `<p class="eat-hint">「${esc(r.name)}」 정보를 넣었어요. 고칠 곳이 있으면 고쳐 주세요.</p>`;
        f.name.focus();
      }
      form.addEventListener("input", () => { err.textContent = ""; });
      form.addEventListener("keydown", (e) => { if (e.target.matches("[data-find]") && e.key === "Enter" && !e.isComposing) { e.preventDefault(); search(); } });
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const ds = b.dataset;
        if ("findGo" in ds) search();
        else if (ds.pick) pick(found[Number(ds.pick)]);
        else if (ds.kind) { kind = kind === ds.kind ? "" : ds.kind; form.querySelectorAll("[data-kind]").forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.kind === kind))); }
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask();
        const fail = (t, el) => { err.textContent = t; if (el) el.focus(); };
        const name = f.name.value.trim(), link = f.link.value.trim();
        if (!name) return fail("가게 이름을 적어 주세요.", f.name);
        if (link && !safeUrl(link)) return fail("링크는 https:// 로 시작하는 주소로 적어 주세요.", f.link);
        if (p && !D().place(p.id)) return fail("이미 삭제된 맛집이에요.");
        const item = { id: p ? p.id : D().newId("eat"), name, kind, area: f.area.value.trim(), address: f.address.value.trim(), link, why: f.why.value.trim(), wish: f.wish.checked };
        if (picked && picked.ext) Object.assign(item, picked);
        const dup = D().same(item, item.id);
        if (dup) return fail(`이미 담아 둔 맛집이에요: ${dup.name}${dup.area ? ` (${dup.area})` : ""}`, f.name);
        if (isNew) { item.createdAt = new Date().toISOString(); const w = me(); if (w != null) item.by = w; }
        saving = true;
        try { D().send([{ coll: "places", item, edit: !isNew }]); } catch (z) { saving = false; return fail(z.message || "저장하지 못했어요."); }
        saving = false;
        d.close(true);
        JJ.toast(isNew ? "맛집을 담았어요." : "맛집 정보를 저장했어요.");
        if (done) done(item.id);
      });
    }

    /* ---------- 방문 기록 남기기 · 수정 ---------- */
    function editVisit(v, placeId) {
      const isNew = !v, x = v || { placeId: placeId || "", menus: [] }, today = todayISO();
      let saving = false, saved = false, pid = x.placeId;
      const menus = new Set(x.menus || []);
      const rv = [0, 1].map((w) => { const r = (v && D().review(v.id, w)) || {}; return { star: r.star || 0, note: r.note || "", again: typeof r.again === "boolean" ? r.again : null }; });
      const rv0 = JSON.stringify(rv);
      const placeOpts = () => {
        const ps = D().places().sort((a, b) => a.name.localeCompare(b.name, "ko"));
        return `<option value="">맛집을 골라 주세요</option>${ps.map((p) => `<option value="${esc(p.id)}"${p.id === pid ? " selected" : ""}>${esc(p.name)}${p.area ? ` · ${esc(p.area)}` : ""}</option>`).join("")}`;
      };
      const menuChips = () => {
        const sug = D().menus(pid).filter((m) => !menus.has(m)).slice(0, 8);
        return [...menus].map((m) => `<button class="sm-type" type="button" data-menu="${esc(m)}" aria-pressed="true" aria-label="${esc(m)} 빼기">${esc(m)}</button>`).join("")
          + sug.map((m) => `<button class="sm-type eat-sug" type="button" data-menu="${esc(m)}" aria-pressed="false">+ ${esc(m)}</button>`).join("");
      };
      const mine = me();
      const rvBox = (w) => `<fieldset class="eat-rvf" data-rv="${w}"><legend>${esc(people()[w])}의 평가${mine === w ? " <small>(나)</small>" : ""}</legend>
          <div class="eat-rate" role="group" aria-label="${esc(people()[w])} 별점">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" aria-pressed="${rv[w].star >= n}" aria-label="${n}점">${STAR}</button>`).join("")}<span data-starn>${rv[w].star ? `${rv[w].star}점` : "아직"}</span></div>
          <input class="sm-in" data-note maxlength="200" placeholder="한줄평" aria-label="${esc(people()[w])} 한줄평" value="${esc(rv[w].note)}" autocomplete="off">
          <div class="eat-seg" role="group" aria-label="${esc(people()[w])} 다시 갈래요">${[[true, "다시 갈래요"], [false, "한 번이면 충분"]].map(([val, t]) => `<button type="button" data-again="${val}" aria-pressed="${rv[w].again === val}">${t}</button>`).join("")}</div>
        </fieldset>`;
      const order = mine === 1 ? [1, 0] : [0, 1];
      const d = openDlg(`<form class="sm-box" novalidate>${head(isNew ? "방문 기록 남기기" : "방문 기록 수정")}
        <div class="sm-body eat-form">
          <div>
            <div class="sm-f"><div class="sm-row"><label class="sm-lab" for="eat-place">맛집 <em class="eat-req">필수</em></label><button class="eat-link" type="button" data-newplace>새 맛집 추가</button></div><select class="sm-in" id="eat-place" name="place">${placeOpts()}</select></div>
            <div class="eat-two">${field("date", "date", '다녀온 날 <em class="eat-req">필수</em>', x.date || today, `type="date" max="${today}"`)}${field("cost", "cost", "쓴 돈 (원)", x.cost > 0 ? x.cost : "", 'type="number" min="0" max="10000000" step="100" inputmode="numeric" placeholder="적지 않아도 돼요"')}</div>
            <div class="sm-f"><label class="sm-lab" for="eat-menu">먹은 메뉴</label><div class="sm-types" data-menus role="group" aria-label="먹은 메뉴">${menuChips()}</div>
              <div class="eat-add"><input class="sm-in" id="eat-menu" name="menu" maxlength="40" placeholder="메뉴 이름 (쉼표로 여러 개)" autocomplete="off"><button class="sm-btn" type="button" data-menu-add>추가</button></div></div>
            <div class="sm-f"><label class="sm-lab" for="eat-note">그날의 메모</label><textarea class="sm-in eat-text" id="eat-note" name="note" maxlength="1000">${esc(x.note)}</textarea></div>
            <div class="sm-f"><span class="sm-lab">사진</span><div class="eat-ups" data-pics></div></div>
          </div>
          <div class="eat-rvs">${order.map(rvBox).join("")}<p class="eat-hint">평가는 사람마다 따로 저장돼요. 비워 두면 나중에 채울 수 있어요.</p></div>
        </div>${foot}</form>`, {
        cls: "eat-dlg kn-dlg--wide",
        dirty: () => snapshot() !== first || pics.changed(),
        saving: () => saving,
        onClose: () => { document.removeEventListener("jj:eats", onEats); pics.free(); if (!saved && !saving) pics.cancel(); },
      });
      const form = d.dlg.querySelector("form"), err = form.querySelector("[data-err]"), f = form.elements;
      const pics = photoPicker(form.querySelector("[data-pics]"), x, () => { err.textContent = ""; });
      const snapshot = () => JSON.stringify([f.place.value, f.date.value, f.cost.value, f.note.value, f.menu.value, [...menus], rv]);
      const first = snapshot();
      const onEats = () => { pid = f.place.value; f.place.innerHTML = placeOpts(); if (pid && !D().place(pid)) pid = ""; };
      document.addEventListener("jj:eats", onEats);
      (pid ? f.date : f.place).focus();
      const drawMenus = () => { form.querySelector("[data-menus]").innerHTML = menuChips(); };
      function addMenu() {
        f.menu.value.split(/[,·]/).map((m) => m.trim().slice(0, 30)).filter(Boolean).forEach((m) => { if (menus.size < MAX_MENUS) menus.add(m); });
        f.menu.value = "";
        drawMenus();
      }
      function paintRv(w) {
        const box = form.querySelector(`[data-rv="${w}"]`);
        box.querySelectorAll("[data-star]").forEach((b) => b.setAttribute("aria-pressed", String(rv[w].star >= Number(b.dataset.star))));
        box.querySelector("[data-starn]").textContent = rv[w].star ? `${rv[w].star}점` : "아직";
        box.querySelectorAll("[data-again]").forEach((b) => b.setAttribute("aria-pressed", String(String(rv[w].again) === b.dataset.again)));
      }
      form.addEventListener("input", (e) => {
        err.textContent = "";
        if (e.target.matches("[data-note]")) rv[Number(e.target.closest("[data-rv]").dataset.rv)].note = e.target.value;
      });
      form.addEventListener("change", (e) => { if (e.target === f.place) { pid = f.place.value; drawMenus(); } });
      f.menu.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); addMenu(); } });
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b || !form.contains(b)) return;
        const ds = b.dataset, box = b.closest("[data-rv]"), w = box ? Number(box.dataset.rv) : -1;
        if ("newplace" in ds) editPlace(null, (id) => { pid = id; f.place.innerHTML = placeOpts(); drawMenus(); });
        else if ("menuAdd" in ds) { addMenu(); f.menu.focus(); }
        else if (ds.menu) { if (!menus.delete(ds.menu) && menus.size < MAX_MENUS) menus.add(ds.menu); drawMenus(); }
        else if (ds.star) { const n = Number(ds.star); rv[w].star = rv[w].star === n ? 0 : n; paintRv(w); }
        else if (ds.again) { const val = ds.again === "true"; rv[w].again = rv[w].again === val ? null : val; paintRv(w); }
      });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask();
        const fail = (t, el) => { err.textContent = t; if (el) el.focus(); };
        addMenu(); // 적어 두고 추가를 누르지 않은 메뉴까지
        pid = f.place.value;
        if (!pid || !D().place(pid)) return fail("다녀온 맛집을 골라 주세요.", f.place);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date.value)) return fail("다녀온 날을 확인해 주세요.", f.date);
        if (f.date.value > today) return fail("다녀온 날은 오늘까지 고를 수 있어요.", f.date);
        const cost = f.cost.value === "" ? 0 : Math.round(Number(f.cost.value));
        if (!(cost >= 0 && cost <= 10000000)) return fail("쓴 돈을 확인해 주세요.", f.cost);
        saving = true;
        const btn = form.querySelector(".sm-btn--save");
        btn.disabled = true;
        try {
          const up = await pics.upload((t) => { btn.textContent = t; });
          if (v && !D().visit(v.id)) throw new Error("이미 삭제된 방문 기록이에요.");
          const item = { id: v ? v.id : D().newId("ev"), placeId: pid, date: f.date.value, menus: [...menus], cost, note: f.note.value.trim(), photos: up.photos, cover: up.cover };
          if (isNew) item.createdAt = new Date().toISOString();
          const ops = [{ coll: "visits", item, edit: !isNew }];
          const moved = v && v.placeId !== pid, before = JSON.parse(rv0);
          [0, 1].forEach((w) => {
            const r = rv[w], has = r.star > 0 || r.note.trim() || r.again !== null, old = v && D().review(v.id, w);
            const changed = JSON.stringify({ ...r, note: r.note.trim() }) !== JSON.stringify({ ...before[w], note: before[w].note.trim() });
            // 바뀐 사람의 평가만 보냄 → 상대가 같은 때 남긴 평가를 덮어쓰지 않음
            if (has && (changed || moved || !old)) ops.push({ coll: "reviews", item: { id: D().reviewId(item.id, w), visitId: item.id, placeId: pid, who: w, star: r.star, note: r.note.trim(), again: r.again } });
            else if (!has && old && changed) ops.push({ coll: "reviews", id: old.id, del: true });
          });
          saved = true;
          try { D().send(ops); } catch (z) { saved = false; throw z; }
          pics.used(up.photos);
          d.close(true);
          JJ.toast(isNew ? "방문 기록을 남겼어요." : "방문 기록을 저장했어요.");
        } catch (z) { fail(z.message || "저장하지 못했어요."); } finally {
          saving = false; btn.disabled = false; btn.textContent = "저장";
          if (!saved && !d.dlg.isConnected) pics.cancel(); // 올리는 사이 다른 화면으로 떠남
        }
      });
    }
    return { editPlace, editVisit };
  }

  /* ---------- 전체개요 · 가고 싶은 맛집 · 다녀온 맛집 · 방문 기록 ---------- */
  JJ.views.eats = {
    title: () => (tab === "overview" ? "맛집탐방" : TABS.find(([k]) => k === tab)[1]),
    get nav() { return "eats-" + tab; },
    render(params) {
      const next = TABS.some(([k]) => k === params.tab) ? params.tab : "overview";
      if (next !== tab) filter.q = ""; // 검색어는 그 화면에서만 (종류 · 동네는 화면을 옮겨도 유지)
      tab = next;
      shown = PAGE;
      checkFilter();
      return `<div class="container eat" data-eat>${tabsHtml(tab)}<div data-body>${tab === "overview" ? overview() : one(TABS.find(([x]) => x === tab)[1], listPage(tab))}</div></div>`;
    },
    mount(root) {
      const my = tab, body = root.querySelector("[data-body]");
      delete root.dataset.placeId;
      function drawList() {
        body.querySelector("[data-filters]").innerHTML = filters(my === "visited");
        ui.redraw(body.querySelector("[data-list]"), LISTS[my]());
      }
      const ui = setup(root, () => { checkFilter(); if (my === "overview") ui.redraw(body, overview()); else drawList(); });
      const item = (value, text, on) => ({ value, on, html: `<span>${esc(text)}</span><em></em>` });
      const pick = (k, all, xs) => ({ items: [...(all ? [item("", all, !filter[k])] : []), ...xs.map(([val, t]) => item(val, t, val === filter[k]))], onPick: (val) => { filter[k] = val; shown = PAGE; drawList(); } });
      const MENUS = {
        kind: () => pick("kind", "모든 음식", D().KINDS.map((k) => [k.id, k.name])),
        area: () => pick("area", "모든 동네", D().areas().map((a) => [a, a])),
        sort: () => pick("sort", "", SORTS),
      };
      ui.area.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const ds = b.dataset;
        if (ds.dd) JJ.overlay.menu(b, MENUS[ds.dd]());
        else if ("more" in ds) { shown += PAGE; drawList(); }
        else if ("reset" in ds) { Object.assign(filter, { kind: "", area: "", q: "" }); body.querySelector("[data-q]").value = ""; drawList(); }
      });
      ui.area.addEventListener("input", (e) => { if (!e.target.matches("[data-q]")) return; filter.q = e.target.value; shown = PAGE; ui.redraw(body.querySelector("[data-list]"), LISTS[my]()); });
      return ui.free;
    },
  };

  /* ---------- 맛집 한 곳 ---------- */
  JJ.views.eatPlace = (function () {
    let id = "";
    const loading = () => JJ.cloud.enabled && ["local", "saving"].includes(D().syncState()); // 드라이브에서 아직 받는 중
    function html() {
      const p = D().place(id);
      if (!p) return `<p class="eat-empty">맛집을 불러오고 있어요.</p>`;
      const s = D().stats(id), vs = D().visits(id), c = placeCover(id), link = safeUrl(p.link);
      const mapUrl = `https://map.naver.com/p/search/${encodeURIComponent([p.name, p.area || p.address].filter(Boolean).join(" "))}`;
      const counts = new Map();
      vs.forEach((v) => (v.menus || []).forEach((m) => counts.set(m, (counts.get(m) || 0) + 1)));
      const eaten = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko"));
      const fact = (label, value) => `<div class="eat-fact"><dt>${label}</dt><dd>${value}</dd></div>`;
      return `<article class="eat-place">
        <header class="eat-place__head">
          <div class="eat-place__pic">${c ? img(c, p.name, true) : plate(p)}</div>
          <div class="eat-place__text">
            <p class="eat-meta">${kindTag(p)}${p.area ? `<span>${esc(p.area)}</span>` : ""}${p.wish ? "<span>가고 싶은 맛집</span>" : ""}</p>
            <h1>${esc(p.name)}</h1>
            ${p.address ? `<p class="eat-place__addr">${esc(p.address)}</p>` : ""}
            ${p.why ? `<p class="eat-place__why">${esc(p.why)}</p>` : ""}
            <div class="eat-place__links">${link ? `<a class="eat-link" href="${esc(link)}" target="_blank" rel="noopener">링크 열기</a>` : ""}<a class="eat-link" href="${esc(mapUrl)}" target="_blank" rel="noopener">네이버 지도에서 보기</a></div>
            <div class="eat-place__acts">${addVisitBtn(true)}<button class="eat-btn" type="button" data-wish>${p.wish ? "가고 싶은 목록에서 빼기" : "가고 싶은 목록에 담기"}</button><button class="eat-btn" type="button" data-edit>정보 수정</button><button class="eat-btn eat-btn--quiet" type="button" data-del>삭제</button></div>
          </div>
        </header>
        <dl class="eat-facts">
          ${fact("방문", s.count ? `${s.count}회` : "아직")}
          ${fact("처음 · 마지막", s.count ? `${JJ.date.dot(s.first)}${s.count > 1 ? ` ~ ${JJ.date.dot(s.last)}` : ""}` : "—")}
          ${[0, 1].map((w) => fact(`${esc(people()[w])} 평균`, s.per[w] == null ? "—" : star(s.per[w], people()[w]))).join("")}
          ${[0, 1].map((w) => fact(`${esc(people()[w])}의 마지막 답`, againText(s.again[w]) || "—")).join("")}
        </dl>
        ${eaten.length ? `<section class="eat-sec"><div class="eat-sec__head"><h2>여기서 먹어 본 메뉴</h2></div><ul class="eat-menus eat-menus--big" role="list">${eaten.map(([m, n]) => `<li>${esc(m)}${n > 1 ? `<small>${n}번</small>` : ""}</li>`).join("")}</ul></section>` : ""}
        <section class="eat-sec"><div class="eat-sec__head"><h2>방문 기록</h2></div>${vs.length ? visitList(vs, false) : empty("아직 다녀온 기록이 없어요.", addVisitBtn(true))}</section>
      </article>`;
    }
    return {
      title: () => (D().place(id) || {}).name || "맛집탐방",
      nav: "eats-visited",
      render(params) {
        id = params.id;
        if (!D().place(id) && !loading()) return null;
        return `<div class="container eat" data-eat>${tabsHtml("")}<div data-body>${one("맛집", html())}</div></div>`;
      },
      mount(root) {
        const body = root.querySelector("[data-body]");
        root.dataset.placeId = id;
        let left = false, armed = 0;
        const ui = setup(root, () => {
          if (left) return;
          if (D().place(id)) { ui.redraw(body, one("맛집", html())); document.title = `${D().place(id).name} — ${JJ.config.siteName}`; }
          else if (!loading()) { left = true; setTimeout(() => JJ.router.go("/eats/visited")); } // 다른 사람이 지웠거나 없는 맛집
        });
        ui.area.addEventListener("click", (e) => {
          const b = e.target.closest("button"), p = D().place(id);
          if (!b || !p) return;
          if ("edit" in b.dataset) ui.editPlace(p);
          else if ("wish" in b.dataset) { D().send([{ coll: "places", item: { id, wish: !p.wish }, edit: true }]); JJ.toast(p.wish ? "가고 싶은 목록에서 뺐어요." : "가고 싶은 목록에 담았어요."); }
          else if ("del" in b.dataset) {
            if (!armed) { // 두 번 눌러 삭제
              const n = D().visits(id).length;
              b.textContent = n ? `방문 기록 ${n}개까지 지워져요. 한 번 더 누르면 삭제` : "한 번 더 누르면 삭제돼요";
              armed = setTimeout(() => { armed = 0; if (b.isConnected) b.textContent = "삭제"; }, 4000);
              return;
            }
            left = true;
            D().send([{ coll: "places", id, del: true }]);
            JJ.toast("맛집을 삭제했어요.");
            JJ.router.go("/eats/visited");
          }
        });
        return () => { clearTimeout(armed); delete root.dataset.placeId; ui.free(); };
      },
    };
  })();
})();
