/**
 * FAMILY TRADITION — 해마다 이어 가는 가족 전통 (2026-12-24, v7.0.0)
 * ---------------------------------------------------------
 *   #/tradition           HOME — 올해의 대표 사진 · 이어 온 기간 · 기록한 해 · 촬영 상태 · 다음 촬영 · 최근 기록
 *   #/tradition/portrait  FAMILY PORTRAIT — 영역 ① 사진(해마다 넘겨 봄) ② 그해의 이야기 ③ 두 해 비교 ④ 촬영 준비
 *                         보던 해는 주소의 year (예: #tradition--portrait---year-2027)
 * 데이터는 JJ.tradition, 촬영 일정은 일정관리(JJ.events)의 일정 하나. 사진은 자르지 않고 원래 비율 그대로
 * 크게 보기는 앨범(gallery.css .ga-view), 팝업은 다른 메뉴와 같은 JJ.knitUI.dialogKit
 * 전통이 늘면: tradition.js 의 MODULES 한 줄 + CARDS 에 HOME 에 보여 줄 조각 + TABS 한 줄
 */
(function () {
  const T = () => JJ.tradition;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 사진을 올릴 수 없어요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  const TABS = [["home", "HOME", "#/tradition"], ["portrait", "FAMILY PORTRAIT", "#/tradition/portrait"]];
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = { prev: svg("M14.5 6 8.5 12l6 6"), next: svg("m9.5 6 6 6-6 6"), up: svg("M12 16V5M7.5 9.5 12 5l4.5 4.5M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15"), down: svg("M12 5v11M7.5 11.5 12 16l4.5-4.5M5 20h14"), x: svg("M6 6l12 12M18 6 6 18"), plus: svg("M12 5v14M5 12h14"), cam: svg("M4 8.5h3.2L8.8 6h6.4l1.6 2.5H20v10H4zM12 10.2a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2") };
  const yearHref = (y) => `#/tradition/portrait?year=${y}`;

  /* ---------- 조각 ---------- */
  // 목록은 작은 사진(thumb), 크게 보여 줄 때는 화면용(view). 원본(orig)은 확대 · 내려받기에서만
  function img(p, alt, big) {
    if (p.src) return `<img src="${esc(p.src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
    const one = (id, a) => `<img class="photo__drive" data-drive-id="${esc(id)}" alt="${esc(a)}" loading="lazy">`;
    return big ? one(p.thumb, "") + one(p.view, alt) : one(p.thumb, alt);
  }
  const altOf = (p) => `${T().yearOf(p)}년 가족사진`;
  // 원래 비율 그대로의 사진 한 장 — 주어진 자리 안에서 가장 크게
  const frame = (p, attr, tag = "button") => `<div class="ft-fit" style="--r:${(p.w / p.h || 1.5).toFixed(4)}"><${tag} class="ft-print"${tag === "button" ? ' type="button"' : ""} ${attr || ""}>${img(p, altOf(p), true)}</${tag}></div>`;
  const dotted = (xs) => { const a = xs.filter(Boolean); return a.length ? a.map((x) => `<span>${x}</span>`).join("") : ""; };
  const people = (r) => ((r && r.people) || []).map(esc).join(" · ");
  const btn = (attr, text, cls = "") => `<button class="ft-btn ${cls}" type="button" ${attr}>${text}</button>`;
  const when = (e) => `${JJ.date.long(e.date)}${e.time ? ` ${e.time}` : ""}`;
  const dday = (d) => { const n = JJ.date.diffDays(d); return n > 0 ? `D-${n}` : n === 0 ? "오늘" : ""; };
  const nth = () => T().thisYear() - T().START + 1;
  const loading = () => !T().known() && T().syncState() !== "error" && T().syncState() !== "unsupported" && !T().photoYears().length;
  // 몇 년도의 기록인지 — 어느 화면에서든 같은 모양으로 크게
  const yearH = (y, tag = "h2") => `<${tag} class="ft-year"><b>${y}</b><span>년 가족사진</span></${tag}>`;
  // 사진을 고르거나 찍으면 그해의 기록 창이 열리며 바로 올라감 (손가락 화면). 마우스 화면은 기록 창에서 고르거나 끌어다 놓음
  const touch = () => matchMedia("(pointer: coarse)").matches;
  const pickers = (y) => (touch() && T().ready()
    ? `<div class="ft-acts ft-pickers"><label class="ft-btn ft-btn--navy">${I.up}사진 고르기<input type="file" accept="${JJ.knitM.accept}" multiple data-add="${y}"></label><label class="ft-btn">${I.cam}지금 촬영<input type="file" accept="image/*" capture="environment" data-add="${y}"></label></div>`
    : btn(`data-edit="${y}"`, `${I.up}사진 등록`, "ft-btn--navy"));
  const emptyFrame = (y) => `<div class="ft-blank">${JJ.ui.scene("family")}${yearH(y, "p")}${loading() ? "<p>가족사진을 불러오고 있어요.</p>" : `<p>${y === T().thisYear() ? "올해" : `${y}년`}의 가족사진을 기다리고 있어요.</p>${pickers(y)}`}</div>`;
  const tabs = (on) => `<div class="container menu-tabs ft-tabs" data-menu-tabs data-pg-tabs><nav class="fam-tabs" aria-label="가족 전통 메뉴">${TABS.map(([k, l, h]) => `<a class="fam-tab${k === on ? " is-active" : ""}" href="${h}"${k === on ? ' aria-current="page"' : ""}>${l}</a>`).join("")}<i class="fam-tabs__line" aria-hidden="true"></i></nav></div><p class="fam-sync" data-sync role="status">${SYNC[T().syncState()] || ""}</p>`;

  /* ---------- HOME ---------- */
  // 전통마다 HOME 에 보여 줄 조각 — 전통이 늘면 한 줄씩
  const CARDS = { portrait: homePortrait };
  function homePortrait(m) {
    const y = T().thisYear(), c = T().coverOf(y), py = T().planYear(), next = T().plan(py), st = T().status(y);
    const recent = T().photoYears().filter((x) => x !== y).slice(-3).reverse();
    const nextOn = next && T().status(py) !== "shot" && next.date >= JJ.anniv.todayISO();
    return `<div class="ft-home${c ? " has-pic" : ""}">
      ${c ? `<div class="ft-home__year">${yearH(y)}</div>` : ""}
      <div class="ft-home__pic">${c ? frame(c, `href="${yearHref(y)}" aria-label="${y}년 가족사진 보기"`, "a") : emptyFrame(y)}</div>
      <div class="ft-home__side">
        <header><h1 class="ft-brand">Family Tradition</h1><p class="ft-est">EST. ${T().START}</p></header>
        <dl class="ft-stats">
          <div><dt>이어 온 시간</dt><dd><b>${nth()}</b>번째 해</dd></div>
          <div><dt>기록한 해</dt><dd><b>${T().photoYears().length}</b>해</dd></div>
        </dl>
        <dl class="ft-facts">
          <div><dt>${y} 가족사진</dt><dd>${T().STATUS[st]}</dd></div>
          <div><dt>다음 촬영</dt><dd>${nextOn ? `<a href="${yearHref(T().latest())}" data-prep>${when(next)}${dday(next.date) ? `<em>${dday(next.date)}</em>` : ""}</a>${next.place ? `<small>${esc(next.place)}</small>` : ""}` : `<button class="fam-link" type="button" data-plan="${py}">일정 정하기</button>`}</dd></div>
        </dl>
        ${recent.length ? `<div class="ft-recent"><h2>최근 가족 기록</h2><ul role="list">${recent.map((x) => `<li><a href="${yearHref(x)}"><span class="ft-mini">${img(T().coverOf(x), altOf(T().coverOf(x)))}</span><span>${x}</span></a></li>`).join("")}</ul></div>` : ""}
        <a class="ft-more" href="${m.href}">${m.title}${I.next}</a>
      </div>
    </div>`;
  }
  const homeHtml = () => T().MODULES.map((m) => `<section class="pg-sec ft-pg" data-pg-sec="${m.title}">${CARDS[m.id](m)}</section>`).join("");

  /* ---------- FAMILY PORTRAIT ---------- */
  let year = 0, cmpA = 0, cmpB = 0, lines = false;
  function stageHtml() {
    const ys = T().years(), i = ys.indexOf(year), c = T().coverOf(year), r = T().portrait(year), day = T().dayOf(year), n = T().photosOf(year).length;
    const step = (d, icon, label) => { const to = ys[i + d]; return `<button class="ft-step" type="button" ${to ? `data-year="${to}"` : "disabled"} aria-label="${label}${to ? ` ${to}년` : ""}">${icon}</button>`; };
    return `<section class="pg-sec ft-pg ft-pg--stage" data-pg-sec="사진">
      <header class="ft-top"><div><p class="ft-eyebrow">Our Family, Through the Years</p>${c || year !== T().thisYear() ? yearH(year, "h1") : ""}</div>
        ${c || r ? btn(`data-edit="${year}"`, c ? "사진 추가 · 수정" : "기록 수정") : ""}</header>
      <div class="ft-stage" data-swipe data-no-swipe>
        ${step(-1, I.prev, "이전 해")}
        <div class="ft-stage__pic" data-flip="y${year}">${c ? frame(c, `data-view="${esc(c.id)}" aria-label="${year}년 대표 사진 크게 보기"`) : emptyFrame(year)}</div>
        ${step(1, I.next, "다음 해")}
      </div>
      <p class="ft-cap">${dotted([day && JJ.date.long(day), esc(r && r.place), n > 1 && `사진 ${n}장`])}</p>
      <nav class="ft-line" aria-label="연도 고르기" data-line>${ys.map((y) => { const p = T().coverOf(y); return `<button type="button" data-year="${y}"${y === year ? ' class="is-active" aria-current="true"' : ""}><span class="ft-mini">${p ? img(p, "") : ""}</span><span>${y}</span></button>`; }).join("")}</nav>
    </section>`;
  }
  function storyHtml() {
    const r = T().portrait(year) || {}, ps = T().photosOf(year), who = people(r), day = T().dayOf(year);
    if (!ps.length && !r.story && !r.milestones && !who) return "";
    return `<section class="pg-sec ft-pg ft-pg--story" data-pg-sec="그해의 이야기">
      <header class="ft-top"><div><h2 class="ft-year"><b>${year}</b><span>년의 이야기</span></h2><p class="ft-sub ft-dots">${dotted([day && JJ.date.long(day), esc(r.place)])}</p></div>
        <div class="ft-acts">${ps.length ? btn(`data-zip="${year}"`, `${I.down}<span>모두 내려받기</span>`) : ""}${btn(`data-edit="${year}"`, "수정")}</div></header>
      <div class="ft-story${ps.length ? "" : " is-text"}">
        <div class="ft-story__text">
          ${r.story ? `<p class="ft-story__p">${esc(r.story)}</p>` : `<button class="fam-link" type="button" data-edit="${year}">올해의 이야기 쓰기</button>`}
          ${r.milestones ? `<h3>가족의 변화 · 특별한 일</h3><p class="ft-story__p">${esc(r.milestones)}</p>` : ""}
          ${who ? `<h3>함께한 가족</h3><p>${who}</p>` : ""}
        </div>
        ${ps.length ? `<ul class="ft-wall" role="list">${ps.map((p) => `<li style="--r:${(p.w / p.h || 1.5).toFixed(3)}" data-flip="${esc(p.id)}"><button type="button" data-view="${esc(p.id)}" aria-label="사진 크게 보기">${img(p, "")}</button></li>`).join("")}</ul>` : ""}
      </div></section>`;
  }
  function compareHtml() {
    const ys = T().photoYears();
    if (ys.length < 2) return "";
    if (!ys.includes(cmpA)) cmpA = ys.find((y) => y !== cmpB);
    if (!ys.includes(cmpB) || cmpB === cmpA) cmpB = ys.slice().reverse().find((y) => y !== cmpA);
    const side = (y, other, k) => { const c = T().coverOf(y), d = T().dayOf(y); return `<figure class="ft-cmp__side"><div class="ft-cmp__pic">${frame(c, `data-view="${esc(c.id)}" aria-label="${y}년 사진 크게 보기"`)}</div>
      <figcaption><select class="ft-sel" data-cmp="${k}" aria-label="${k === "a" ? "왼쪽" : "오른쪽"} 연도">${ys.map((x) => `<option value="${x}"${x === y ? " selected" : ""}${x === other ? " disabled" : ""}>${x}</option>`).join("")}</select><span>${d ? JJ.date.dot(d) : ""}</span></figcaption></figure>`; };
    return `<section class="pg-sec ft-pg ft-pg--cmp" data-pg-sec="두 해 비교"><header class="ft-top"><div><h2 class="ft-title">Then &amp; Now</h2><p class="ft-sub">두 해를 나란히</p></div></header>
      <div class="ft-cmp">${side(cmpA, cmpB, "a")}${side(cmpB, cmpA, "b")}</div></section>`;
  }
  function prepHtml() {
    const y = T().planYear(), e = T().plan(y), st = T().status(y), base = T().basePhoto(), ys = T().photoYears().filter((x) => x < y), last = ys.length ? T().coverOf(ys[ys.length - 1]) : null;
    const STEPS = [["plan", "촬영 예정"], ["shot", "촬영 완료"], ["done", "사진 등록 완료"]], at = STEPS.findIndex(([k]) => k === st);
    const ref = (p, name) => `<figure class="ft-ref"><div class="ft-ref__pic${lines ? " is-lines" : ""}">${frame(p, `data-view="${esc(p.id)}" aria-label="${name} 크게 보기"`)}</div><figcaption><b>${name}</b><span>${T().yearOf(p)}</span></figcaption></figure>`;
    const same = base && last && base.id === last.id;
    return `<section class="pg-sec ft-pg ft-pg--prep" data-pg-sec="촬영 준비" id="ft-prep"><header class="ft-top"><div><h2 class="ft-year"><b>${y}</b><span>년 촬영 준비</span></h2></div>${base ? btn(`data-lines aria-pressed="${lines}"`, "구도선") : ""}</header>
      <div class="ft-prep${base ? "" : " is-solo"}">
        <div class="ft-plan">
          <ol class="ft-steps">${STEPS.map(([, l], i) => `<li class="${i < at ? "is-past" : i === at ? "is-now" : ""}"${i === at ? ' aria-current="step"' : ""}>${l}</li>`).join("")}</ol>
          ${e ? `<p class="ft-plan__d">${JJ.date.monthDay(e.date, true)}${dday(e.date) && st === "plan" ? `<em>${dday(e.date)}</em>` : ""}</p>
            <p class="ft-plan__s ft-dots">${dotted([`${e.date.slice(0, 4)}년`, e.time, esc(e.place)])}</p>${e.memo ? `<p class="ft-plan__m">${esc(e.memo)}</p>` : ""}`
            : `<p class="ft-plan__none">${st === "shot" ? "촬영을 마쳤어요." : "아직 정한 날이 없어요."}</p>`}
          <div class="ft-acts">${st === "shot" ? btn(`data-edit="${y}"`, `${I.up}사진 등록`, "ft-btn--navy") + btn(`data-shot="${y}"`, "촬영 완료 취소")
            : (e ? btn(`data-plan="${y}"`, "일정 수정") : btn(`data-plan="${y}"`, "일정 정하기", "ft-btn--navy")) + (e ? btn(`data-shot="${y}"`, "촬영 완료", "ft-btn--navy") : "")}</div>
        </div>
        ${base ? `<div class="ft-refs${last && !same ? "" : " is-one"}">${ref(base, same ? "기준 사진 · 지난 사진" : "기준 사진")}${last && !same ? ref(last, "지난 사진") : ""}</div>` : ""}
      </div></section>`;
  }
  const portraitHtml = () => stageHtml() + storyHtml() + compareHtml() + prepHtml();

  /* ---------- 크게 보기 ---------- */
  function viewer(id) {
    const first = T().photo(id);
    if (!first) return;
    const y = T().yearOf(first);
    let xs = T().photosOf(y), at = xs.findIndex((p) => p.id === id), arm = 0, zoomed = "", turn = 0;
    const dlg = JJ.overlay.dialog("ga-view ft-view", "ft-view-t", `<div class="jj-topedge" aria-hidden="true"></div>
      <div class="ga-view__top"><p class="ga-view__no" data-no aria-live="polite"></p><h2 class="ga-view__t" id="ft-view-t"><b>${y}</b>년 가족사진</h2><button class="ga-view__x" type="button" data-close aria-label="닫기">${I.x}</button></div>
      <div class="ga-view__stage" data-stage><button class="ga-view__nav ga-view__nav--prev" type="button" data-step="-1" aria-label="이전 사진">${I.prev}</button><div class="ga-view__pic" data-pic></div><button class="ga-view__nav" style="right:10px" type="button" data-step="1" aria-label="다음 사진">${I.next}</button></div>
      <div class="ga-view__bar"><div class="ga-view__info"><p class="ga-view__when" data-when></p></div><div class="ga-view__acts"><button type="button" data-zoom>확대</button><button type="button" data-cover></button><button type="button" data-base></button><button type="button" data-save>원본 저장</button><button type="button" data-del>삭제</button></div></div>`);
    const $ = (q) => dlg.querySelector(q), pic = $("[data-pic]");
    const calm = () => { clearTimeout(arm); arm = 0; const b = $("[data-del]"); b.textContent = "삭제"; b.classList.remove("is-armed"); };
    function unzoom() { turn++; if (zoomed) URL.revokeObjectURL(zoomed); zoomed = ""; pic.classList.remove("is-zoom"); $("[data-zoom]").textContent = "확대"; $("[data-zoom]").disabled = false; }
    function show(n) {
      if (!xs.length) { dlg.close(); return; }
      at = (n + xs.length) % xs.length;
      const p = xs[at], c = T().coverOf(y), b = T().basePhoto();
      unzoom(); calm();
      pic.innerHTML = img(p, altOf(p), true);
      $("[data-no]").textContent = xs.length > 1 ? `${at + 1} / ${xs.length}` : "";
      $("[data-when]").textContent = p.taken ? `${JJ.date.long(p.taken)}에 찍은 사진` : "";
      const isC = c && c.id === p.id, isB = b && b.id === p.id;
      $("[data-cover]").textContent = isC ? "대표 사진" : "대표로"; $("[data-cover]").disabled = isC;
      $("[data-base]").textContent = isB ? "기준 사진" : "기준으로"; $("[data-base]").disabled = isB;
      dlg.querySelectorAll("[data-step]").forEach((x) => { x.hidden = xs.length < 2; });
      JJ.cloud.hydrate(pic);
    }
    // 확대할 때만 원본을 받음. 이 브라우저가 못 여는 원본(HEIC)은 화면용 사진을 키움
    async function zoom() {
      if (zoomed || pic.classList.contains("is-zoom")) { show(at); return; }
      const p = xs[at], me = ++turn, b = $("[data-zoom]");
      b.disabled = true; b.textContent = "불러오는 중";
      let url = "";
      try {
        url = URL.createObjectURL(await JJ.photoBox.original(p));
        await new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = no; im.src = url; });
      } catch (e) { if (url) URL.revokeObjectURL(url); url = ""; }
      if (me !== turn || !dlg.open) { if (url) URL.revokeObjectURL(url); return; }
      zoomed = url;
      const src = url || [...pic.querySelectorAll("img")].pop().getAttribute("src");
      b.disabled = false; b.textContent = "맞춤";
      if (!src) { unzoom(); JJ.toast("사진을 불러오지 못했어요."); return; }
      pic.classList.add("is-zoom");
      pic.innerHTML = `<img src="${esc(src)}" alt="${esc(altOf(p))}">`;
      const im = pic.firstElementChild, k = Math.max(2, Math.min(p.w / pic.clientWidth, 4)), fit = Math.min(pic.clientWidth, pic.clientHeight * (p.w / p.h));
      im.style.width = `${Math.round(fit * k)}px`;
      pic.scrollTo((pic.scrollWidth - pic.clientWidth) / 2, (pic.scrollHeight - pic.clientHeight) / 2);
    }
    let sx = 0, sy = 0, moved = false;
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) { if (!moved && !pic.classList.contains("is-zoom") && e.target === pic) dlg.close(); return; }
      const d = b.dataset, p = xs[at];
      if (d.step) show(at + Number(d.step));
      else if ("zoom" in d) zoom();
      else if ("cover" in d) { T().send([{ coll: "portraits", item: { id: p.pid, cover: p.id }, edit: true }]); JJ.toast("대표 사진으로 정했어요."); show(at); }
      else if ("base" in d) { T().send([{ coll: "traditions", item: { id: "portrait", base: p.id } }]); JJ.toast("기준 사진으로 정했어요."); show(at); }
      else if ("save" in d) save(p, b);
      else if ("del" in d) {
        if (!arm) { arm = setTimeout(calm, 3000); b.textContent = "한 번 더 누르면 삭제"; b.classList.add("is-armed"); return; }
        T().send([{ coll: "photos", id: p.id, del: true }]);
        JJ.toast("사진을 지웠어요. 드라이브 휴지통에서 30일 안에 되살릴 수 있어요.");
        xs = T().photosOf(y);
        show(Math.min(at, Math.max(0, xs.length - 1)));
      }
    });
    dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); show(at + (e.key === "ArrowLeft" ? -1 : 1)); } });
    const stage = $("[data-stage]");
    stage.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; moved = false; });
    stage.addEventListener("pointerup", (e) => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      moved = Math.abs(dx) > 10 || Math.abs(dy) > 10;
      if (!pic.classList.contains("is-zoom") && xs.length > 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) show(at + (dx < 0 ? 1 : -1));
    });
    stage.addEventListener("dragstart", (e) => e.preventDefault());
    dlg.addEventListener("close", () => { clearTimeout(arm); unzoom(); });
    show(at);
  }
  async function save(p, b) {
    const was = b.textContent;
    b.disabled = true; b.textContent = "받는 중";
    try { await T().download(p, (k) => { b.textContent = `받는 중 ${Math.round(k * 100)}%`; }); }
    catch (e) { JJ.toast(e.message || "사진을 받지 못했어요."); }
    b.disabled = false; b.textContent = was;
  }
  let zipping = false;
  async function saveYear(y) {
    if (zipping) return;
    zipping = true;
    const say = (t) => { const b = document.querySelector("[data-zip] span"); if (b) b.textContent = t; };
    try { await T().downloadYear(y, (i, n) => say(`받는 중 ${i + 1}/${n}`)); JJ.toast("사진과 기록을 한 묶음으로 저장했어요."); }
    catch (e) { JJ.toast(e.message || "사진을 받지 못했어요."); }
    zipping = false;
    say("모두 내려받기");
  }

  /* ---------- 팝업: 사진 등록 · 기록 ---------- */
  function editRecord(kit, y0, files) {
    let y = y0, sel = "", saving = false, people = [], base = "", autoDay = "", arm = 0;
    const now = T().thisYear(), opts = [];
    for (let k = now; k >= T().START; k--) opts.push(k);
    const d = kit.openDlg(`<form class="sm-box ft-form" novalidate>${JJ.knitUI.head(`${y0}년 가족사진`)}<div class="sm-body">
        <div class="ft-form__pics">
          <label class="ft-form__y"${opts.length < 2 ? " hidden" : ""}><span>몇 년도 사진인가요?</span><select class="ft-sel" name="year">${opts.map((k) => `<option value="${k}"${k === y ? " selected" : ""}>${k}년</option>`).join("")}</select></label>
          <div data-pics></div>
          <p class="ft-warn" role="status" data-warn hidden></p>
        </div>
        <div class="ft-form__text">
          <div class="ft-two"><div class="sm-f"><label class="sm-lab" for="ft-d">촬영 날짜</label><input class="sm-in" id="ft-d" type="date" name="takenAt"></div>
          <div class="sm-f"><label class="sm-lab" for="ft-p">촬영 장소</label><input class="sm-in" id="ft-p" name="place" maxlength="60" autocomplete="off"></div></div>
          <div class="sm-f"><label class="sm-lab" for="ft-w">함께한 가족</label><div class="ft-who" data-who></div><input class="sm-in" id="ft-w" name="who" maxlength="60" placeholder="이름을 적고 Enter" autocomplete="off" enterkeyhint="done"><div class="ft-who ft-who--more" data-known></div></div>
          <div class="sm-f"><label class="sm-lab" for="ft-s">올해의 이야기</label><textarea class="sm-in sm-memo ft-area" id="ft-s" name="story" maxlength="4000"></textarea></div>
          <div class="sm-f"><label class="sm-lab" for="ft-m">가족의 변화 · 특별한 일 <span class="ft-opt">선택</span></label><textarea class="sm-in sm-memo" id="ft-m" name="milestones" maxlength="1000"></textarea></div>
        </div></div>
      <div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
        <div class="sm-acts" data-acts><button class="sm-btn ft-del" type="button" data-delask>기록 삭제</button><button class="sm-btn" type="button" data-close>닫기</button><button class="sm-btn sm-btn--save" type="submit" data-ok>저장</button></div>
        <div class="sm-acts" data-ask="del" hidden><button class="sm-btn" type="button" data-keep>그대로 두기</button><button class="sm-btn sm-btn--leave" type="button" data-delok>삭제</button></div>
      </div></form>`, { cls: "ft-dlg kn-dlg--wide", dirty: () => !saving && state() !== base, onClose: () => { clearTimeout(arm); off(); } });
    const dlg = d.dlg, form = dlg.querySelector("form"), f = form.elements, pics = form.querySelector("[data-pics]"), err = form.querySelector("[data-err]");
    const state = () => JSON.stringify([f.takenAt.value, f.place.value.trim(), people, f.who.value.trim(), f.story.value.trim(), f.milestones.value.trim()]);
    function who() {
      const known = T().people().filter((x) => !people.includes(x)).slice(0, 12);
      form.querySelector("[data-who]").innerHTML = people.map((x, i) => `<button type="button" data-out="${i}" aria-label="${esc(x)} 빼기">${esc(x)}${I.x}</button>`).join("");
      form.querySelector("[data-known]").innerHTML = known.map((x) => `<button type="button" data-in="${esc(x)}">+ ${esc(x)}</button>`).join("");
    }
    // 고른 해와 촬영일의 해가 다르면 알려 줌 (연말 사진을 이듬해 1 · 2월에 찍은 것은 괜찮음)
    function warn() {
      const other = [f.takenAt.value, ...T().photosOf(y).map((p) => p.taken)].find((t) => t && Number(t.slice(0, 4)) !== y && !(Number(t.slice(0, 4)) === y + 1 && Number(t.slice(5, 7)) < 3));
      const el = form.querySelector("[data-warn]");
      el.hidden = !other;
      el.textContent = other ? `${other.slice(0, 4)}년에 찍은 사진이에요. ${y}년 기록이 맞는지 확인해 주세요.` : "";
    }
    function fill() {
      form.querySelector(".sm-head h2").textContent = `${y}년 가족사진`;
      form.querySelector("[data-ok]").textContent = `${y}년 기록 저장`;
      const r = T().portrait(y) || {}, e = T().plan(y);
      f.takenAt.value = T().dayOf(y) || (e && e.date <= JJ.anniv.todayISO() ? e.date : "");
      f.place.value = r.place || (e && e.place) || "";
      f.story.value = r.story || "";
      f.milestones.value = r.milestones || "";
      f.who.value = "";
      people = (r.people || []).slice();
      autoDay = f.takenAt.value;
      sel = "";
      base = state();
      who(); draw();
    }
    // 사진은 고르는 즉시 저장 — 저장 단추는 글만
    function draw() {
      const ps = T().photosOf(y), up = T().upsOf(y), c = T().coverOf(y);
      if (!ps.some((p) => p.id === sel)) sel = "";
      const i = ps.findIndex((p) => p.id === sel), tot = up.length, bad = up.filter((u) => u.state === "fail").length;
      const pick = (cls, text) => `<label class="${cls}">${I.up}<span>${text}</span><input type="file" accept="${JJ.knitM.accept}" multiple data-file aria-label="사진 고르기"></label>`;
      const cam = touch() ? `<label class="ft-btn">${I.cam}지금 촬영<input type="file" accept="image/*" capture="environment" data-file aria-label="카메라로 촬영"></label>` : "";
      pics.innerHTML = !ps.length && !tot
        ? `<div class="ft-drop">${pick("ft-drop__in", matchMedia("(pointer: fine)").matches ? "사진을 끌어다 놓거나 눌러서 고르기" : "사진 고르기")}${cam}</div>`
        : `<ul class="ft-tiles" role="list">${ps.map((p, k) => `<li><button type="button" class="ft-tile${p.id === sel ? " is-on" : ""}" data-pick="${esc(p.id)}" aria-pressed="${p.id === sel}" aria-label="${k + 1}번째 사진${c.id === p.id ? " · 대표" : ""}">${img(p, "")}${c.id === p.id ? "<em>대표</em>" : ""}</button></li>`).join("")}
          ${up.map((u) => `<li><div class="ft-tile is-up is-${u.state}"><img src="${esc(u.url)}" alt="">${u.state === "fail" ? `<span class="ft-tile__f"><button type="button" data-retry="${u.id}">다시</button><button type="button" data-drop="${u.id}">빼기</button></span>` : `<span class="ft-tile__s">${{ wait: "기다리는 중", work: "준비하는 중", send: u.pct ? `올리는 중 ${u.pct}%` : "올리는 중" }[u.state]}</span>`}</div></li>`).join("")}
          <li>${pick("ft-tile ft-tile--add", "추가")}</li></ul>${cam ? `<div class="ft-more-cam">${cam}</div>` : ""}
          ${tot ? `<p class="ft-prog" role="status">${bad ? `${bad}장을 올리지 못했어요.` : `${y}년에 사진 ${tot}장을 올리고 있어요.`}</p>` : ""}
          ${sel ? `<div class="ft-tools"><button type="button" data-t="cover"${c.id === sel ? " disabled" : ""}>대표로</button><button type="button" data-t="-1"${i ? "" : " disabled"}>앞으로</button><button type="button" data-t="1"${i < ps.length - 1 ? "" : " disabled"}>뒤로</button><button type="button" data-t="save">원본 저장</button><button type="button" data-t="del">삭제</button></div>` : tot ? "" : `<p class="ft-hint">사진을 누르면 대표 사진 · 순서를 바꿀 수 있어요.</p>`}`;
      JJ.cloud.hydrate(pics);
      warn();
      form.querySelector("[data-delask]").hidden = !T().portrait(y) || !!tot;
      // 날짜를 직접 적지 않았으면 사진에 적힌 촬영일을 넣어 둠
      if (f.takenAt.value === autoDay && !(T().portrait(y) || {}).takenAt && T().dayOf(y) && T().dayOf(y) !== autoDay) { autoDay = f.takenAt.value = T().dayOf(y); f.takenAt.dispatchEvent(new Event("change", { bubbles: true })); base = JSON.stringify([autoDay, ...JSON.parse(base).slice(1)]); }
    }
    const EV = ["jj:tradition", "jj:tradition-up"];
    EV.forEach((n) => document.addEventListener(n, draw));
    const off = () => EV.forEach((n) => document.removeEventListener(n, draw));
    function addName() { const xs = f.who.value.split(/[,，·]/).map((x) => x.trim().slice(0, 20)).filter(Boolean); xs.forEach((x) => { if (!people.includes(x) && people.length < 40) people.push(x); }); f.who.value = ""; who(); }
    f.who.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); addName(); } });
    f.year.addEventListener("change", () => {
      const to = Number(f.year.value);
      if (state() !== base) { f.year.value = y; err.textContent = "적은 내용을 먼저 저장해 주세요."; return; }
      y = to; fill();
    });
    form.addEventListener("input", () => { err.textContent = ""; });
    form.addEventListener("change", (e) => { if (!e.target.matches("[data-file]")) { warn(); return; } if (e.target.files.length) T().add(y, e.target.files); e.target.value = ""; });
    form.addEventListener("dragover", (e) => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); form.classList.add("is-drag"); } });
    form.addEventListener("dragleave", (e) => { if (!form.contains(e.relatedTarget)) form.classList.remove("is-drag"); });
    form.addEventListener("drop", (e) => { e.preventDefault(); form.classList.remove("is-drag"); if (e.dataTransfer.files.length) T().add(y, e.dataTransfer.files); });
    form.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if (s.pick) { sel = sel === s.pick ? "" : s.pick; draw(); }
      else if (s.retry) T().retry(s.retry);
      else if (s.drop) T().drop(s.drop);
      else if (s.out) { people.splice(Number(s.out), 1); who(); }
      else if (s.in) { people.push(s.in); who(); }
      else if (s.t) {
        const ps = T().photosOf(y), i = ps.findIndex((p) => p.id === sel), p = ps[i];
        if (!p) return;
        if (s.t === "cover") T().send([{ coll: "portraits", item: { id: p.pid, cover: p.id }, edit: true }]);
        else if (s.t === "save") save(p, b);
        else if (s.t === "del") {
          if (!b.classList.contains("is-armed")) { b.classList.add("is-armed"); b.textContent = "한 번 더 누르면 삭제"; clearTimeout(arm); arm = setTimeout(() => { if (b.isConnected) { b.classList.remove("is-armed"); b.textContent = "삭제"; } }, 3000); return; }
          T().send([{ coll: "photos", id: p.id, del: true }]);
        } else { ps.splice(i, 1); ps.splice(i + Number(s.t), 0, p); T().send(ps.map((x, k) => ({ coll: "photos", item: { id: x.id, order: k + 1 }, edit: true }))); }
      } else if ("delask" in s) d.ask("del", `${y}년의 사진과 이야기를 모두 지워요. 사진은 드라이브 휴지통에서 30일 안에 되살릴 수 있어요.`);
      else if ("delok" in s) { saving = true; T().send([{ coll: "portraits", id: T().pidOf(y), del: true }]); d.close(true); JJ.toast(`${y}년 기록을 지웠어요.`); }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      addName();
      const had = !!T().portrait(y), item = { id: T().pidOf(y), year: y, takenAt: f.takenAt.value, place: f.place.value.trim(), people, story: f.story.value.trim(), milestones: f.milestones.value.trim() };
      try { T().send([{ coll: "portraits", item, edit: had }]); } catch (z) { err.textContent = z.message || "저장하지 못했어요."; return; }
      saving = true;
      d.close(true);
      JJ.toast(`${y}년 가족사진 기록을 저장했어요.`);
      if (JJ.views.tradition.showYear) JJ.views.tradition.showYear(y);
    });
    fill();
    if (files && files.length) T().add(y, files);
  }

  /* ---------- 팝업: 촬영 일정 (일정관리에 함께 등록) ---------- */
  function editPlan(kit, y) {
    const e0 = T().plan(y) || {};
    let saving = false;
    const L = JJ.events.LIMITS;
    const d = kit.openDlg(`<form class="sm-box" novalidate>${JJ.knitUI.head(`${y}년 가족사진 촬영`, "일정관리에도 함께 표시돼요")}<div class="sm-body">
        <div class="ft-two"><div class="sm-f"><label class="sm-lab" for="ft-pd">날짜</label><input class="sm-in" id="ft-pd" type="date" name="date" value="${esc(e0.date || "")}"></div>
        <div class="sm-f"><label class="sm-lab" for="ft-pt">시간 <span class="ft-opt">선택</span></label><input class="sm-in" id="ft-pt" type="time" name="time" value="${esc(e0.time || "")}"></div></div>
        <div class="sm-f"><label class="sm-lab" for="ft-pp">장소</label><input class="sm-in" id="ft-pp" name="place" maxlength="${L.place}" value="${esc(e0.place || "")}" autocomplete="off"></div>
        <div class="sm-f"><label class="sm-lab" for="ft-pm">메모</label><textarea class="sm-in sm-memo" id="ft-pm" name="memo" maxlength="${L.memo}">${esc(e0.memo || "")}</textarea></div></div>
      <div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
        <div class="sm-acts" data-acts>${e0.id ? `<button class="sm-btn ft-del" type="button" data-delask>일정 삭제</button>` : ""}<button class="sm-btn" type="button" data-close>닫기</button><button class="sm-btn sm-btn--save" type="submit">저장</button></div>
        <div class="sm-acts" data-ask="del" hidden><button class="sm-btn" type="button" data-keep>그대로 두기</button><button class="sm-btn sm-btn--leave" type="button" data-delok>삭제</button></div>
      </div></form>`, { cls: "ft-dlg ft-dlg--plan", dirty: () => !saving && read() !== base });
    const form = d.dlg.querySelector("form"), f = form.elements, err = form.querySelector("[data-err]");
    const read = () => JSON.stringify([f.date.value, f.time.value, f.place.value.trim(), f.memo.value.trim()]), base = read();
    form.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if ("delask" in b.dataset) d.ask("del", "일정관리에서도 함께 지워져요.");
      else if ("delok" in b.dataset) { saving = true; JJ.events.remove(e0.id); d.close(true); JJ.toast("촬영 일정을 지웠어요."); }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      try { T().savePlan(y, { date: f.date.value, time: f.time.value, place: f.place.value, memo: f.memo.value }); }
      catch (z) { err.textContent = z.message; if (z.field && f[z.field]) f[z.field].focus(); return; }
      saving = true;
      d.close(true);
      JJ.toast("촬영 일정을 저장했어요.");
    });
  }

  /* ---------- 화면 ---------- */
  let goPrep = false; // HOME 의 「다음 촬영」 → 촬영 준비 영역에서 시작
  JJ.views.tradition = {
    title: (p) => (p && p.tab === "portrait" ? "FAMILY PORTRAIT" : "FAMILY TRADITION"),
    nav: "tradition-home",
    render(params) {
      const tab = params.tab || "home";
      if (!TABS.some(([k]) => k === tab)) return null;
      this.nav = `tradition-${tab}`;
      if (tab === "portrait") { const y = Number((params.query || {}).year); year = T().years().includes(y) ? y : T().latest(); }
      return `${tabs(tab)}<div class="container ft" data-ft>${tab === "home" ? homeHtml() : portraitHtml()}</div>`;
    },
    mount(root, params) {
      const area = root.querySelector("[data-ft]"), portrait = params.tab === "portrait";
      let alive = true;
      document.documentElement.classList.add("is-tradition"); // 이 메뉴만 아이패드 세로도 씀 (사용자 요청 2026-12-24 · page-deck.css)
      const kit = JJ.knitUI.dialogKit(root, () => alive);
      const asked = Number((params.query || {}).year) || 0;
      let touched = false, last = "";
      const line = () => { const s = area.querySelector("[data-line]"), on = s && s.querySelector(".is-active"); if (on) s.scrollLeft = on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2; };
      function draw() {
        if (!alive) return;
        // 자료가 늦게 오면 주소의 해(없으면 가장 최근 해)로 맞춤
        if (portrait) { const ys = T().years(); if (!touched) year = ys.includes(asked) ? asked : T().latest(); else if (!ys.includes(year)) year = T().latest(); }
        const html = portrait ? portraitHtml() : homeHtml();
        if (html === last) return;
        last = html;
        const x = (area.querySelector("[data-line]") || {}).scrollLeft || 0;
        JJ.motion.swap(area, () => { area.innerHTML = html; const s = area.querySelector("[data-line]"); if (s) s.scrollLeft = x; });
        line();
        JJ.cloud.hydrate(area);
      }
      last = portrait ? portraitHtml() : homeHtml();
      function show(y) {
        touched = true; year = y;
        history.replaceState(history.state, "", location.pathname + location.search + "#" + JJ.router.toPlain(`/tradition/portrait?year=${y}`));
        draw();
      }
      this.showYear = portrait ? show : null;
      const onData = () => draw();
      const onSync = (e) => { root.querySelector("[data-sync]").textContent = SYNC[e.detail.state] || ""; draw(); };
      const EV = ["jj:tradition", "jj:events"];
      EV.forEach((n) => document.addEventListener(n, onData));
      document.addEventListener("jj:tradition-sync", onSync);
      function onClick(e) {
        if (e.target.closest("[data-prep]")) { goPrep = true; return; }
        const b = e.target.closest("button");
        if (!b || !area.contains(b)) return;
        const s = b.dataset;
        if (s.edit) editRecord(kit, Number(s.edit));
        else if (s.year) show(Number(s.year));
        else if (s.view) viewer(s.view);
        else if (s.plan) editPlan(kit, Number(s.plan));
        else if (s.zip) saveYear(Number(s.zip));
        else if (s.shot) { const y = Number(s.shot), on = T().status(y) !== "shot"; T().send([{ coll: "portraits", item: { id: T().pidOf(y), year: y, shot: on } }]); }
        else if ("lines" in s) { lines = !lines; draw(); }
      }
      // 해를 넘겨 올리는 연말 사진: 모두 지난해에 찍은 사진이면 지난해 기록으로 엶
      async function openWith(y, xs) {
        const ts = await Promise.all(xs.map((x) => JJ.photoBox.takenAt(x).catch(() => "")));
        if (y > T().START && ts.every((x) => String(x || "").startsWith(`${y - 1}-`))) y--;
        if (alive) editRecord(kit, y, xs);
      }
      function onChange(e) { const t = e.target; if (t.dataset.add) { const xs = [...t.files]; t.value = ""; if (xs.length) openWith(Number(t.dataset.add), xs); return; } const k = e.target.dataset.cmp; if (!k) return; if (k === "a") cmpA = Number(e.target.value); else cmpB = Number(e.target.value); draw(); }
      // 사진을 옆으로 밀면 앞뒤 해로
      let at = null;
      const stepYear = (d) => { const ys = T().years(), to = ys[ys.indexOf(year) + d]; if (to) show(to); };
      const onStart = (e) => { at = e.touches.length === 1 && e.target.closest("[data-swipe]") ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; };
      const onEnd = (e) => { if (!at) return; const t = e.changedTouches[0], dx = t.clientX - at.x, dy = t.clientY - at.y; at = null; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) stepYear(dx < 0 ? 1 : -1); };
      const onKey = (e) => { if (!portrait || document.querySelector("dialog[open]") || e.target.closest("input, select, textarea")) return; if (e.key === "ArrowLeft") stepYear(-1); else if (e.key === "ArrowRight") stepYear(1); };
      area.addEventListener("click", onClick);
      area.addEventListener("change", onChange);
      area.addEventListener("touchstart", onStart, { passive: true });
      area.addEventListener("touchend", onEnd, { passive: true });
      document.addEventListener("keydown", onKey);
      line();
      JJ.cloud.hydrate(area);
      T().refresh();
      if (goPrep) { goPrep = false; if (portrait) setTimeout(() => { const p = alive && document.getElementById("ft-prep"); if (p) p.scrollIntoView({ block: "start" }); }, JJ.motion.ms("page") + 60); }
      return () => {
        alive = false;
        this.showYear = null;
        kit.shutAll();
        document.documentElement.classList.remove("is-tradition");
        EV.forEach((n) => document.removeEventListener(n, onData));
        document.removeEventListener("jj:tradition-sync", onSync);
        document.removeEventListener("keydown", onKey);
        area.removeEventListener("click", onClick);
        area.removeEventListener("change", onChange);
        area.removeEventListener("touchstart", onStart);
        area.removeEventListener("touchend", onEnd);
      };
    },
  };
})();
