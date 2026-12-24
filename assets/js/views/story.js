/**
 * 우리의 앨범 (#story) — 「우리의 일기」 메뉴의 네 번째 탭 (2026-12-05 사용자 요청 「우리의 이야기는 그냥 앨범으로 바꾸자.
 * 사진 찍은 거 올릴 수 있게. 모바일에서 앨범 골라서 볼 수 있게」)
 * ---------------------------------------------------------
 * 예전 「우리의 이야기」 화면은 따로 저장한 데이터 없이 추억 · 기념일을 모아 보여 주던 화면이라, 그 자료(#memories · #albums ·
 * 관리자 › D-Day)는 그대로 남아 있음. 주소(#story)와 메뉴 자리(nav "story")는 그대로 두고 화면만 앨범으로 바꿈.
 *   #/story        앨범 고르기 — 영역 ① 앨범 목록 ② 최근에 올린 사진
 *   #/story/앨범id 앨범 하나 — 위에 앨범 고르기 줄(가로로 넘김) + 사진 격자, 누르면 크게 보기(밀어서 넘김)
 * 데이터는 JJ.gallery (gallery.js), 사진은 JJ.cloud.uploadPhoto → JJ.cloud.hydrate / photoUrl
 * 사진 올리기는 화면을 떠나도 계속됨(이 파일의 올리기 줄). 앨범 만들기 · 고치기 팝업은 가족일기와 같은 JJ.knitUI.dialogKit
 */
(function () {
  const G = () => JJ.gallery;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const SYNC = { unsupported: "서버 업데이트 전이라 아직 사진을 드라이브에 올릴 수 없어요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  const RECENT = 24, MAX_PICK = 60;
  const albumHref = (a) => `#/story/${encodeURIComponent(a.id)}`;

  /* ---------- 조각 ---------- */
  function img(p, alt, big) {
    if (!p) return "";
    return p.src ? `<img src="${esc(p.src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`
      : `<img class="photo__drive" data-drive-id="${esc(big ? p.fid : p.thumb || p.fid)}" alt="${esc(alt)}" loading="lazy">`;
  }
  // 크게 볼 때: 작은 사진을 먼저 깔고 큰 사진이 오면 덮음
  const bigImg = (p, alt) => (p.src || !p.thumb ? img(p, alt, true) : `${img(p, "")}${img(p, alt, true)}`);
  function range(i) {
    if (!i.from) return "";
    if (i.from === i.to) return JJ.date.dot(i.from);
    const a = JJ.date.dot(i.from), b = JJ.date.dot(i.to);
    return `${a} – ${a.slice(0, 5) === b.slice(0, 5) ? b.slice(5) : b}`;
  }
  // 카드에는 짧게: 2026년 11월
  const monthOf = (iso) => `${iso.slice(0, 4)}년 ${Number(iso.slice(5, 7))}월`;
  const plus = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
  const upIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15"/></svg>`;
  const dots = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12h.01M12 12h.01M18.5 12h.01"/></svg>`;
  const back = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6"/></svg>`;
  const ready = () => G().ready();

  /* ---------- 사진 올리기 줄 (화면을 떠나도 계속) ---------- */
  const ups = []; // { key, albumId, file, url, state: "wait" | "up" | "fail", err }
  let upBusy = false;
  const upEmit = () => document.dispatchEvent(new CustomEvent("jj:gallery-up"));
  const sizeOf = (url) => new Promise((yes) => { const im = new Image(); im.onload = () => yes({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => yes({ w: 0, h: 0 }); im.src = url; });
  // 미리보기(로그인 없음): 이 브라우저에만 두므로 작게 줄임
  const shrink = (url) => new Promise((yes, no) => {
    const im = new Image();
    im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); yes(cv.toDataURL("image/jpeg", 0.78)); };
    im.onerror = () => no(new Error("사진 파일을 읽을 수 없어요."));
    im.src = url;
  });
  async function taken(file) {
    try { const t = String((JJ.photoBox && (await JJ.photoBox.takenAt(file))) || "").slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : ""; } catch (e) { return ""; }
  }
  function enqueue(albumId, files) {
    const list = [...files].filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    if (!list.length) { JJ.toast("사진 파일만 올릴 수 있어요."); return; }
    if (!ready()) { JJ.toast(SYNC.unsupported); return; }
    if (list.length > MAX_PICK) JJ.toast(`한 번에 ${MAX_PICK}장까지 올릴 수 있어요. 앞의 ${MAX_PICK}장만 올려요.`);
    list.slice(0, MAX_PICK).forEach((file) => ups.push({ key: G().newId("up"), albumId, file, url: URL.createObjectURL(file), state: "wait" }));
    upEmit();
    pump();
  }
  async function pump() {
    if (upBusy) return;
    upBusy = true;
    let x;
    while ((x = ups.find((u) => u.state === "wait"))) {
      x.state = "up";
      upEmit();
      try {
        if (!G().album(x.albumId)) throw new Error("앨범이 지워졌어요.");
        const [size, day] = await Promise.all([sizeOf(x.url), taken(x.file)]);
        let file;
        if (!JJ.cloud.enabled) file = { src: await shrink(x.url) };
        else { const ph = await JJ.cloud.uploadPhoto(x.file, 480); file = { fid: ph.id, thumb: ph.thumb || "" }; }
        if (!G().album(x.albumId)) { if (file.fid) JJ.cloud.discard([{ id: file.fid, thumb: file.thumb }]); throw new Error("앨범이 지워졌어요."); }
        G().send([{ coll: "photos", item: { id: G().newId("gp"), albumId: x.albumId, ...file, ...size, name: x.file.name.slice(0, 100), taken: day, caption: "", at: new Date().toISOString() } }]);
        URL.revokeObjectURL(x.url);
        ups.splice(ups.indexOf(x), 1);
      } catch (e) {
        x.state = "fail";
        x.err = (e && e.message) || "올리지 못했어요.";
      }
      upEmit();
    }
    upBusy = false;
    const failed = ups.filter((u) => u.state === "fail").length;
    if (failed) JJ.toast(`사진 ${failed}장을 올리지 못했어요. 다시 눌러 주세요.`);
  }
  const upsOf = (albumId) => ups.filter((u) => u.albumId === albumId);

  /* ---------- 앨범 고르기 화면 ---------- */
  function albumCard(a) {
    const i = G().info(a), c = G().coverOf(a);
    return `<li data-flip="${esc(a.id)}"><a class="ga-card" href="${albumHref(a)}">
      <span class="ga-card__pic${c ? "" : " is-empty"}">${c ? img(c, "") : `<span class="ga-card__none">아직 사진이 없어요</span>`}${i.n ? `<span class="ga-card__n">${i.n}</span>` : ""}</span>
      <span class="ga-card__body"><span class="ga-card__title">${esc(a.title)}</span><span class="ga-card__meta">${i.n ? `사진 ${i.n}장${i.from ? ` · ${monthOf(i.from)}` : ""}` : "사진을 올려 주세요"}</span></span>
    </a></li>`;
  }
  function listHtml() {
    const as = G().albums();
    if (!as.length) return `<div class="ga-empty">${JJ.ui.scene("album")}<p class="ga-empty__t">첫 앨범을 만들어 볼까요?</p><p>여행 · 데이트 · 계절처럼 묶고 싶은 이름으로 앨범을 만들고, 찍은 사진을 올려요.</p><button class="ga-btn ga-btn--navy" type="button" data-new>${plus}새 앨범 만들기</button></div>`;
    return `<ul class="ga-albums" role="list">${as.map(albumCard).join("")}<li><button class="ga-card ga-card--new" type="button" data-new><span class="ga-card__pic">${plus}</span><span class="ga-card__body"><span class="ga-card__title">새 앨범</span></span></button></li></ul>`;
  }
  const headMeta = () => { const n = G().albums().length, m = G().count(); return n ? `앨범 ${n}개 · 사진 ${m}장` : "찍은 사진을 앨범으로 모아요"; };
  function recentHtml() {
    const ps = G().recent(RECENT);
    return `<ul class="ga-grid ga-grid--recent" role="list">${ps.map((p, k) => `<li data-flip="${esc(p.id)}"><button class="ga-tile" type="button" data-view="${k}" aria-label="${esc((G().album(p.albumId) || {}).title || "")} 사진 크게 보기">${img(p, "")}</button></li>`).join("")}</ul>`;
  }

  /* ---------- 앨범 하나 ---------- */
  const stripHtml = (on) => `<nav class="ga-strip" aria-label="앨범 고르기" data-strip>${stripInner(on)}</nav>`;
  function stripInner(on) {
    return `<a class="ga-chip ga-chip--all" href="#/story">${back}<span>전체 앨범</span></a>
      ${G().albums().map((a) => { const c = G().coverOf(a), is = a.id === on; return `<a class="ga-chip${is ? " is-active" : ""}" href="${albumHref(a)}"${is ? ' aria-current="page"' : ""} data-flip="c${esc(a.id)}"><span class="ga-chip__pic">${c ? img(c, "") : ""}</span><span>${esc(a.title)}</span></a>`; }).join("")}`;
  }
  function albumHead(a) {
    const i = G().info(a);
    return `<div class="ga-ahead">
      <div class="ga-ahead__t"><h1 class="ga-title">${esc(a.title)}</h1>
        <p class="ga-meta">${i.n ? `사진 ${i.n}장${range(i) ? ` · ${range(i)}` : ""}` : "아직 사진이 없어요"}</p>
        ${a.note ? `<p class="ga-note">${esc(a.note)}</p>` : ""}</div>
      <div class="ga-ahead__acts">
        <label class="ga-btn ga-btn--navy ga-up"><input type="file" accept="image/*" multiple data-file aria-label="사진 올리기">${upIcon}<span>${matchMedia("(max-width: 640px)").matches ? "올리기" : "사진 올리기"}</span></label>
        <button class="ga-btn ga-btn--icon" type="button" data-edit aria-label="앨범 이름 · 설명 고치기">${dots}</button>
      </div>
    </div>`;
  }
  function photosHtml(a) {
    const ps = G().photosOf(a.id), wait = upsOf(a.id);
    if (!ps.length && !wait.length) return `<label class="ga-drop"><input type="file" accept="image/*" multiple data-file aria-label="사진 올리기">${upIcon}<span class="ga-drop__t">사진 올리기</span><span>휴대폰 사진첩에서 여러 장을 한 번에 고를 수 있어요${matchMedia("(pointer: fine)").matches ? " · 여기에 끌어다 놓아도 돼요" : ""}</span></label>`;
    return `<ul class="ga-grid" role="list">
      ${ps.map((p, k) => `<li data-flip="${esc(p.id)}"><button class="ga-tile${p.id === a.cover ? " is-cover" : ""}" type="button" data-view="${k}" aria-label="${k + 1}번째 사진 크게 보기">${img(p, "")}${p.caption ? `<span class="ga-tile__cap">${esc(p.caption)}</span>` : ""}</button></li>`).join("")}
      ${wait.map((u) => `<li data-flip="${esc(u.key)}"><div class="ga-tile ga-tile--up is-${u.state}"><img src="${esc(u.url)}" alt=""><span class="ga-tile__state">${u.state === "fail" ? `<button type="button" data-retry="${esc(u.key)}">다시</button><button type="button" data-drop="${esc(u.key)}">빼기</button>` : u.state === "up" ? "올리는 중" : "기다리는 중"}</span></div></li>`).join("")}
    </ul>`;
  }

  /* ---------- 크게 보기 (밀어서 넘김 · 설명 · 대표 사진 · 삭제) ---------- */
  function viewer(list, at, showAlbum) {
    let xs = list.slice();
    const dlg = JJ.overlay.dialog("ga-view", "ga-view-t", `
      <div class="ga-view__top"><p class="ga-view__no" data-no aria-live="polite"></p><h2 class="ga-view__t" id="ga-view-t"></h2><button class="ga-view__x" type="button" data-close aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
      <div class="ga-view__stage" data-stage><button class="ga-view__nav ga-view__nav--prev" type="button" data-step="-1" aria-label="이전 사진">${back}</button><div class="ga-view__pic" data-pic></div><button class="ga-view__nav ga-view__nav--next" type="button" data-step="1" aria-label="다음 사진">${back}</button></div>
      <div class="ga-view__bar">
        <div class="ga-view__info"><p class="ga-view__when" data-when></p><p class="ga-view__cap" data-cap></p>
          <form class="ga-view__edit" data-capform hidden><input class="ga-view__in" name="cap" maxlength="120" placeholder="이 사진에 한 줄 남기기" autocomplete="off" aria-label="사진 설명"><button type="submit">저장</button></form></div>
        <div class="ga-view__acts"><button type="button" data-capbtn>설명</button><button type="button" data-cover>대표 사진으로</button><button type="button" data-del>삭제</button></div>
      </div>`);
    const $ = (q) => dlg.querySelector(q), pic = $("[data-pic]");
    let delArm = 0;
    function show(n) {
      if (!xs.length) { dlg.close(); return; }
      at = (n + xs.length) % xs.length;
      const p = xs[at], a = G().album(p.albumId) || {};
      pic.innerHTML = bigImg(p, `${a.title || ""} 사진`);
      $("[data-no]").textContent = xs.length > 1 ? `${at + 1} / ${xs.length}` : "";
      $("#ga-view-t").textContent = showAlbum ? a.title || "" : "";
      $("[data-when]").textContent = p.taken ? `${JJ.date.long(p.taken)}에 찍은 사진` : `${JJ.date.long(G().dayOf(p))}에 올린 사진`;
      $("[data-cap]").textContent = p.caption || "";
      $("[data-capform]").hidden = true;
      const isCover = a.cover ? a.cover === p.id : (G().coverOf(a) || {}).id === p.id;
      $("[data-cover]").textContent = isCover ? "대표 사진" : "대표 사진으로";
      $("[data-cover]").disabled = isCover;
      disarm();
      dlg.querySelectorAll("[data-step]").forEach((b) => { b.hidden = xs.length < 2; });
      JJ.cloud.hydrate(pic);
    }
    function disarm() { delArm = 0; const b = $("[data-del]"); b.textContent = "삭제"; b.classList.remove("is-armed"); }
    function step(d) { show(at + d); }
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) { if (!swiped && (e.target === pic || e.target === $("[data-stage]"))) dlg.close(); swiped = false; return; }
      const ds = b.dataset, p = xs[at];
      if (ds.step) step(Number(ds.step));
      else if ("capbtn" in ds) { const f = $("[data-capform]"); f.hidden = !f.hidden; if (!f.hidden) { f.cap.value = p.caption || ""; f.cap.focus(); } }
      else if ("cover" in ds) { G().send([{ coll: "albums", item: { id: p.albumId, cover: p.id }, edit: true }]); JJ.toast("대표 사진으로 정했어요."); show(at); }
      else if ("del" in ds) {
        if (!delArm) { delArm = setTimeout(disarm, 3000); b.textContent = "한 번 더 누르면 삭제"; b.classList.add("is-armed"); return; }
        clearTimeout(delArm);
        G().send([{ coll: "photos", id: p.id, del: true }]);
        JJ.toast("사진을 지웠어요.");
        xs.splice(at, 1);
        show(at);
      }
    });
    $("[data-capform]").addEventListener("submit", (e) => {
      e.preventDefault();
      const p = xs[at], v = e.target.cap.value.trim().slice(0, 120);
      if (v !== (p.caption || "")) { G().send([{ coll: "photos", item: { id: p.id, caption: v }, edit: true }]); xs[at] = G().photo(p.id) || { ...p, caption: v }; }
      show(at);
    });
    dlg.addEventListener("keydown", (e) => {
      if (e.target.closest("input")) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); step(e.key === "ArrowLeft" ? -1 : 1); }
    });
    // 밀어서 넘기기 (휴대폰)
    let sx = 0, sy = 0, sid = null, swiped = false;
    const stage = $("[data-stage]");
    stage.addEventListener("pointerdown", (e) => { sid = e.pointerId; sx = e.clientX; sy = e.clientY; });
    stage.addEventListener("pointerup", (e) => {
      if (e.pointerId !== sid) return;
      sid = null;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      swiped = Math.abs(dx) > 10 || Math.abs(dy) > 10; // 민 다음 오는 click 으로 닫히지 않게
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3 && xs.length > 1) step(dx < 0 ? 1 : -1);
    });
    stage.addEventListener("pointercancel", () => { sid = null; });
    stage.addEventListener("dragstart", (e) => e.preventDefault()); // 사진을 끌면 브라우저가 그림 끌기로 바꿔 넘기기가 끊김
    dlg.addEventListener("close", () => clearTimeout(delArm));
    show(at);
  }

  /* ---------- 앨범 만들기 · 고치기 ---------- */
  function editAlbum(kit, a) {
    const isNew = !a, n = a ? G().info(a).n : 0;
    let saving = false;
    const d = kit.openDlg(`<form class="sm-box ga-form" novalidate>${JJ.knitUI.head(isNew ? "새 앨범" : "앨범 고치기")}<div class="sm-body">
        <div class="sm-f"><label class="sm-lab" for="ga-title">앨범 이름 <em class="fam-req">필수</em></label><input class="sm-in" id="ga-title" name="title" maxlength="40" value="${esc(a ? a.title : "")}" placeholder="예: 2026 제주 여행, 우리의 겨울" autocomplete="off"></div>
        <div class="sm-f"><label class="sm-lab" for="ga-note">한 줄 설명</label><input class="sm-in" id="ga-note" name="note" maxlength="120" value="${esc(a ? a.note || "" : "")}" placeholder="비워 두어도 돼요" autocomplete="off"></div></div>
        <div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
          <div class="sm-acts" data-acts>${isNew ? "" : `<button class="sm-btn ga-del" type="button" data-delask>앨범 삭제</button>`}<button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">${isNew ? "만들기" : "저장"}</button></div>
          <div class="sm-acts" data-ask="del" hidden><button class="sm-btn" type="button" data-keep>그대로 두기</button><button class="sm-btn sm-btn--leave" type="button" data-delok>${n ? `사진 ${n}장과 함께 삭제` : "삭제"}</button></div>
        </div></form>`, {
      cls: "fam-dlg ga-dlg",
      dirty: () => !saving && (f.title.value.trim() !== (a ? a.title : "") || f.note.value.trim() !== (a ? a.note || "" : "")),
      saving: () => saving,
    });
    const form = d.dlg.querySelector("form"), f = form.elements, err = form.querySelector("[data-err]");
    f.title.focus();
    form.addEventListener("input", () => { err.textContent = ""; });
    form.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if ("delask" in b.dataset) d.ask("del", n ? `앨범을 지우면 사진 ${n}장도 함께 지워져요. 드라이브 휴지통에서 30일 안에 되살릴 수 있어요.` : "");
      else if ("delok" in b.dataset) {
        saving = true;
        G().send([{ coll: "albums", id: a.id, del: true }]);
        d.close(true);
        JJ.toast("앨범을 지웠어요.");
        JJ.router.go("/story");
      }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = f.title.value.trim();
      if (!title) { err.textContent = "앨범 이름을 적어 주세요."; f.title.focus(); return; }
      if (a && !G().album(a.id)) { err.textContent = "이미 삭제된 앨범이에요."; return; }
      saving = true;
      const item = isNew ? { id: G().newId("ga"), title, note: f.note.value.trim(), cover: "", createdAt: new Date().toISOString() } : { id: a.id, title, note: f.note.value.trim() };
      try { G().send([{ coll: "albums", item, edit: !isNew }]); } catch (z) { saving = false; err.textContent = z.message || "저장하지 못했어요."; return; }
      d.close(true);
      JJ.toast(isNew ? "앨범을 만들었어요. 사진을 올려 주세요." : "앨범을 저장했어요.");
      if (isNew) JJ.router.go(`/story/${encodeURIComponent(item.id)}`);
    });
  }

  /* ---------- 화면 ---------- */
  let albumId = "";
  JJ.views.story = {
    title: () => (albumId && G().album(albumId) ? G().album(albumId).title : "우리의 앨범"),
    nav: "story",
    render(params) {
      albumId = params.id || "";
      const a = albumId ? G().album(albumId) : null;
      const sync = `<p class="fam-sync ga-sync" data-sync role="status">${SYNC[G().syncState()] || ""}</p>`;
      if (albumId && !a) {
        // 다른 기기에서 지웠거나 아직 불러오는 중
        return `${JJ.menuTabs.strip("diary", "story")}${sync}<div class="container ga" data-ga><section class="pg-sec ga-pg" data-pg-sec="앨범"><div class="ga-empty"><p class="ga-empty__t">앨범을 찾을 수 없어요</p><p>지워졌거나 아직 불러오는 중이에요.</p><a class="ga-btn" href="#/story">전체 앨범 보기</a></div></section></div>`;
      }
      if (a) {
        return `${JJ.menuTabs.strip("diary", "story")}${sync}
          <div class="container ga ga--album" data-ga>
            <section class="pg-sec pg-sec--fill ga-pg" data-pg-sec="${esc(a.title)}">
              ${stripHtml(a.id)}
              <div data-head>${albumHead(a)}</div>
              <div class="pg-fill ga-fill" data-photos>${photosHtml(a)}</div>
            </section>
          </div>`;
      }
      return `${JJ.menuTabs.strip("diary", "story")}${sync}
        <div class="container ga" data-ga>
          <section class="pg-sec pg-sec--fill ga-pg" data-pg-sec="앨범">
            <header class="ga-lhead"><div><p class="ga-over">OUR ALBUMS</p><h1 class="ga-title">우리의 앨범</h1><p class="ga-meta" data-meta>${headMeta()}</p></div>
              ${G().albums().length ? `<button class="ga-btn ga-btn--navy" type="button" data-new>${plus}<span>새 앨범</span></button>` : ""}</header>
            <div class="pg-fill ga-fill" data-list>${listHtml()}</div>
          </section>
          ${G().count() ? `<section class="pg-sec pg-sec--fill ga-pg" data-pg-sec="최근 사진">
            <header class="ga-lhead"><div><p class="ga-over">RECENT</p><h2 class="ga-title ga-title--sm">최근에 올린 사진</h2></div></header>
            <div class="pg-fill ga-fill" data-recent>${recentHtml()}</div>
          </section>` : ""}
        </div>`;
    },
    mount(root) {
      const area = root.querySelector("[data-ga]");
      if (!area) return;
      let alive = true;
      const kit = JJ.knitUI.dialogKit(root, () => alive);
      const redraw = (sel, html) => { const el = area.querySelector(sel); if (!el) return; JJ.motion.swap(el, () => { el.innerHTML = html; }); JJ.cloud.hydrate(el); };
      const hadRecent = !!area.querySelector("[data-recent]");
      function draw() {
        if (!alive) return;
        const a = albumId ? G().album(albumId) : null;
        // 앨범이 생기거나 사라짐 · 최근 사진 영역이 생기거나 사라짐 → 화면 전체를 다시
        if (albumId && !a !== !area.querySelector("[data-head]")) return JJ.router.render();
        if (!albumId && hadRecent !== !!G().count()) return JJ.router.render();
        if (a) {
          redraw("[data-strip]", stripInner(a.id));
          redraw("[data-head]", albumHead(a));
          redraw("[data-photos]", photosHtml(a));
          const sec = area.querySelector("[data-pg-sec]");
          if (sec) sec.dataset.pgSec = a.title;
          document.title = `${a.title} — ${JJ.config.siteName}`;
        } else if (!albumId) {
          area.querySelector("[data-meta]").textContent = headMeta();
          redraw("[data-list]", listHtml());
          if (hadRecent) redraw("[data-recent]", recentHtml());
          const lh = area.querySelector(".ga-lhead [data-new]");
          if (!!lh !== !!G().albums().length) return JJ.router.render();
        }
      }
      const onData = () => draw();
      const onUp = () => { const a = albumId && G().album(albumId); if (alive && a) redraw("[data-photos]", photosHtml(a)); };
      const onSync = (e) => { const s = root.querySelector("[data-sync]"); if (s) s.textContent = SYNC[e.detail.state] || ""; };
      document.addEventListener("jj:gallery", onData);
      document.addEventListener("jj:gallery-up", onUp);
      document.addEventListener("jj:gallery-sync", onSync);

      function onClick(e) {
        const b = e.target.closest("button");
        if (!b || !area.contains(b)) return;
        const ds = b.dataset;
        if ("new" in ds) editAlbum(kit, null);
        else if ("edit" in ds) editAlbum(kit, G().album(albumId));
        else if (ds.view != null) viewer(albumId ? G().photosOf(albumId) : G().recent(RECENT), Number(ds.view), !albumId);
        else if (ds.retry) { const u = ups.find((x) => x.key === ds.retry); if (u) { u.state = "wait"; upEmit(); pump(); } }
        else if (ds.drop) { const i = ups.findIndex((x) => x.key === ds.drop); if (i >= 0) { URL.revokeObjectURL(ups[i].url); ups.splice(i, 1); upEmit(); } }
      }
      function onChange(e) {
        if (!e.target.matches("[data-file]") || !albumId) return;
        if (e.target.files && e.target.files.length) enqueue(albumId, e.target.files);
        e.target.value = "";
      }
      // PC: 앨범 화면 어디에나 사진을 끌어다 놓으면 올림
      function onOver(e) { if (albumId && [...e.dataTransfer.types].includes("Files")) { e.preventDefault(); area.classList.add("is-drag"); } }
      function onLeave(e) { if (!area.contains(e.relatedTarget)) area.classList.remove("is-drag"); }
      function onDrop(e) { if (!albumId || !e.dataTransfer.files.length) return; e.preventDefault(); area.classList.remove("is-drag"); enqueue(albumId, e.dataTransfer.files); }
      area.addEventListener("click", onClick);
      area.addEventListener("change", onChange);
      area.addEventListener("dragover", onOver);
      area.addEventListener("dragleave", onLeave);
      area.addEventListener("drop", onDrop);

      // 앨범 고르기 줄: 지금 앨범이 보이게 가운데로
      const on = area.querySelector(".ga-chip.is-active");
      if (on) { const s = on.parentElement; s.scrollLeft = on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2; }
      JJ.cloud.hydrate(area);
      G().refresh();

      return () => {
        alive = false;
        kit.shutAll();
        document.removeEventListener("jj:gallery", onData);
        document.removeEventListener("jj:gallery-up", onUp);
        document.removeEventListener("jj:gallery-sync", onSync);
        area.removeEventListener("click", onClick);
        area.removeEventListener("change", onChange);
        area.removeEventListener("dragover", onOver);
        area.removeEventListener("dragleave", onLeave);
        area.removeEventListener("drop", onDrop);
      };
    },
  };
})();
