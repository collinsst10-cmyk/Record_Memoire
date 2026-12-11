/**
 * 조안코안 › 뜨개 위시리스트 (사용자 요청 2026-12-11 「뜨개 wishlist 만들자」, v4.2)
 * ---------------------------------------------------------
 *   JJ.knitWish.html() · mount({ body, openDlg, redraw, photoPicker, startFrom })  — views/knit.js 의 「위시리스트」 탭
 *   언젠가 뜨고 싶은 작품을 사진 · 링크 · 실 · 도안 · 메모와 함께 담아 둠. 우선순위(꼭 · 곧 · 언젠가) · 누구를 위해(제작 목적)
 *   「뜨기 시작」 → 작품기록의 작품 시작 양식을 위시 내용으로 채워 엶 → 저장하면 작품(제작 중)이 생기고 위시에는 workId 만 남김
 *   상태(위시 · 뜨는 중 · 완성)와 숫자는 저장하지 않고 연결한 작품에서 계산(JJ.knit.wishState). 작품을 지우면 다시 위시로
 *   참고 사진은 작품 시작 때 복사하지 않고 같은 사진을 가리킴(서버는 둘 다 안 쓸 때만 휴지통으로)
 * 영역 하나(영역별 스크롤 — page-deck.js): 현황 50% | 위시 담기 50% → 꼭 뜰래요 띠 → 보기 고르기 · 검색 → 목록(남는 높이, 넘치면 그 안에서만)
 * 모양은 도안 보기 목록(knit-desk.css 의 .kp-*)을 같이 쓰고, 이 화면만의 것은 knit-wish.css
 */
window.JJ = window.JJ || {};

JJ.knitWish = (function () {
  const D = () => JJ.knit, UI = () => JJ.knitUI, P = () => JJ.knitParts, A = () => JJ.knitArt;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  const label = (xs, k) => (xs.find(([v]) => v === k) || ["", ""])[1];
  const flat = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
  const MAX = 10;
  // 지금 쓰는 사람 (knit-time.js 와 같은 방법): 계정 이름에 config.people 이 들어 있으면 p0 · p1
  const me = () => { const u = JJ.cloud && JJ.cloud.user && JJ.cloud.user(), i = u && u.name ? JJ.config.people.findIndex((p) => p && u.name.includes(p)) : -1; return i >= 0 ? `p${i}` : "me"; };
  const whoName = (k) => { const m = /^p(\d)$/.exec(k || ""); return m ? JJ.config.people[Number(m[1])] || "" : ""; };
  const VIEWS = [["wish", "뜨고 싶어요"], ["started", "시작했어요"]];
  const STATE = { wip: "뜨는 중", done: "완성" };
  const filter = { view: "wish", q: "" };
  const TONES = ["butter", "sky", "sage", "beige"];

  /* ---------- 조각 ---------- */
  const pattern = (w) => (w.patternId && D().pattern(w.patternId)) || null;
  const work = (w) => (w.workId && D().work(w.workId)) || null;
  // 사진: 완성했으면 작품 대표 사진 → 위시 사진 → 연결한 도안의 대표 사진 → 종류 그림
  function pic(w) {
    const x = work(w), done = x && !D().isWip(x) && UI().cover(x);
    return done || (w.photos || [])[0] || P().patternCover(pattern(w));
  }
  const face = (w, full) => { const p = pic(w); return p ? UI().img(p, w.name, full) : `<span class="kn-noart">${A().img(A().of(w))}</span>`; };
  const prioTag = (w) => { const s = D().wishState(w); return s === "wish" ? `<span class="kw-tag kw-tag--${esc(w.prio || "soon")}">${esc(label(D().PRIOS, w.prio) || "곧 뜰래요")}</span>` : `<span class="kw-tag kw-tag--${s}">${STATE[s]}</span>`; };
  const meta = (w) => [w.catId ? UI().catHtml(D().cat(w.catId)) : "", w.aim ? `<span>${esc(P().purposeName(w.aim))}</span>` : ""].filter(Boolean).join("");

  /* ---------- 현황 · 꼭 뜰래요 · 목록 (저장하지 않고 계산) ---------- */
  const all = () => D().wishes();
  const waiting = () => all().filter((w) => D().wishState(w) === "wish");
  function tiles() {
    const xs = all(), wait = waiting();
    return `<h2 class="kn-sr">현황</h2>
      <div class="kp-stat"><b>${wait.length}</b><small>담아 둔 위시</small></div>
      <div class="kp-stat"><b>${wait.filter((w) => w.prio === "must").length}</b><small>꼭 뜰래요</small></div>
      <div class="kp-stat"><b>${xs.length - wait.length}</b><small>시작한 위시</small></div>`;
  }
  // 꼭 뜰래요 띠: 제목 줄 없이 왼쪽 작은 이름표 + 가로 카드. 없으면 띠를 숨김 (도안 보기의 이어서 뜨기와 같은 모양)
  function must() {
    const xs = waiting().filter((w) => w.prio === "must").slice(0, 8);
    if (!xs.length) return "";
    return `<span class="kp-resume__tag" aria-hidden="true">꼭<br>뜰래요</span><div class="kp-resume__row">${xs.map((w, i) => `<button type="button" class="kp-go kw-go kp-go--${TONES[i % TONES.length]}" data-wish="${esc(w.id)}">
        <b>${esc(w.name)}</b><span class="kp-go__foot">${w.catId ? esc(D().cat(w.catId).name) : ""}<i aria-hidden="true">›</i></span></button>`).join("")}</div>`;
  }
  const views = () => `<div class="kw-views" role="group" aria-label="위시 보기">${VIEWS.map(([k, l]) => { const n = all().filter((w) => (D().wishState(w) === "wish") === (k === "wish")).length; return `<button type="button" data-wview="${k}" aria-pressed="${filter.view === k}">${l}<small>${n}</small></button>`; }).join("")}</div>`;
  function card(w) {
    const s = D().wishState(w);
    return `<li class="kn-item" data-flip="${esc(w.id)}"><button type="button" class="kn-card kp-card kw-card" data-wish="${esc(w.id)}">
      <span class="kn-pic">${face(w)}</span>
      <span class="kn-card__name">${esc(w.name)}</span>
      <span class="kn-card__meta">${prioTag(w)}${w.catId ? UI().catHtml(D().cat(w.catId)) : ""}</span></button>
      ${s === "wish" ? `<button type="button" class="kn-link kp-manage kw-start" data-wstart="${esc(w.id)}" aria-label="${esc(w.name)} 뜨기 시작">시작</button>` : ""}</li>`;
  }
  function list() {
    if (!all().length) return `<div class="kp-none kw-none"><p>아직 담아 둔 위시가 없어요.</p><small>언젠가 떠 보고 싶은 작품을 사진 · 링크와 함께 담아 두세요.</small></div>`;
    const q = flat(filter.q);
    const xs = all().filter((w) => (D().wishState(w) === "wish") === (filter.view === "wish") && (!q || flat(`${w.name}${w.yarn || ""}${w.note || ""}`).includes(q)));
    if (xs.length) return `<ul class="kn-grid" role="list">${xs.map(card).join("")}</ul>`;
    if (q) return `<div class="kn-none"><p>찾는 위시가 없어요.</p><button class="kn-link" type="button" data-wreset>검색 지우기</button></div>`;
    return `<div class="kp-none kw-none"><p>${filter.view === "wish" ? "남은 위시가 없어요. 모두 시작했어요!" : "아직 시작한 위시가 없어요."}</p>${filter.view === "wish" ? "" : "<small>위시에서 「뜨기 시작」을 누르면 작품기록의 제작 중 작품이 돼요.</small>"}</div>`;
  }

  const html = () => `<h1 class="kn-sr">위시리스트</h1>
    <div class="kp-dash kw">
    <section class="pg-sec pg-sec--fill kp-pg kw-pg" data-pg-sec="위시리스트">
      <div class="kp-head2">
        <div class="kp-stats" data-wtiles>${tiles()}</div>
        <div class="kp-addbox"><button class="kp-act kp-act--navy" type="button" data-wadd><b>+ 위시 담기</b><small>사진 · 링크 · 실 · 메모</small></button></div>
      </div>
      <section class="kp-resume" data-wmust aria-label="꼭 뜰래요">${must()}</section>
      <div class="kn-bar kw-bar"><div class="kn-bar__l" data-wviews>${views()}</div><input class="kn-search" type="search" data-wq value="${esc(filter.q)}" placeholder="위시 · 실 · 메모 검색" aria-label="위시 검색" maxlength="60" autocomplete="off"></div>
      <div class="pg-fill kp-listbox kw-list" data-wlist>${list()}</div>
    </section></div>`;

  function mount({ body, openDlg, redraw, photoPicker, startFrom }) {
    const $ = (s) => body.querySelector(s);
    const draw = () => { $("[data-wtiles]").innerHTML = tiles(); $("[data-wmust]").innerHTML = must(); $("[data-wviews]").innerHTML = views(); redraw($("[data-wlist]"), list()); JJ.cloud.hydrate($("[data-wmust]")); };

    /* ---------- 위시 보기 ---------- */
    function open(id) {
      if (!D().wish(id)) return;
      const row = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "");
      function inner() {
        const w = D().wish(id), s = D().wishState(w), p = pattern(w), x = work(w), link = safeUrl(w.link), ps = w.photos || [];
        const by = whoName(w.who), at = String(w.createdAt || "").slice(0, 10);
        return `<div class="kw-view__pic">${face(w, true)}</div>
          ${ps.length > 1 ? `<div class="kw-view__more">${ps.slice(1, 6).map((q) => `<span>${UI().img(q, "")}</span>`).join("")}</div>` : ""}
          <div class="kw-view__info">
            <p class="kw-view__tags">${prioTag(w)}${meta(w)}</p>
            ${x ? `<p class="kw-view__run">${esc(x.start ? `${JJ.date.dot(x.start)} 뜨기 시작` : "뜨기 시작")}${s === "done" ? ` · ${esc(JJ.date.dot(x.date))} 완성` : " · 뜨는 중"}</p>` : ""}
            <dl class="kw-dl">
              ${row("링크", link ? `<a class="kn-link" href="${esc(link)}" target="_blank" rel="noopener">${esc(link.replace(/^https?:\/\/(www\.)?/i, "").slice(0, 48))}</a>` : "")}
              ${row("도안", p ? `<a class="kn-link" href="#/knit/pattern/${esc(p.id)}">${esc(p.name)}</a>` : "")}
              ${row("실", w.yarn ? esc(w.yarn).replace(/\n/g, "<br>") : "")}
              ${row("메모", w.note ? esc(w.note).replace(/\n/g, "<br>") : "")}
              ${row("담은 날", at && D().isDay(at) ? esc(`${JJ.date.dot(at)}${by ? ` · ${by}` : ""}`) : "")}
            </dl>
          </div>`;
      }
      const acts = () => { const s = D().wishState(D().wish(id)); return `<button class="sm-btn kn-del" type="button" data-wdel>삭제</button><button class="sm-btn" type="button" data-wedit>수정</button>${s === "wish" ? '<button class="sm-btn sm-btn--save" type="button" data-wgo>뜨기 시작</button>' : '<button class="sm-btn sm-btn--save" type="button" data-wwork>작품 보기</button>'}`; };
      const d = openDlg(`<div class="sm-box">${UI().head(esc(D().wish(id).name), "뜨개 위시")}
        <div class="sm-body kw-view" data-wbody>${inner()}</div>
        <div class="sm-foot"><div class="sm-acts kn-acts" data-acts>${acts()}</div></div></div>`, {
        cls: "kw-dlg",
        onData: () => {
          if (!D().wish(id)) { d.close(true); return; }
          d.dlg.querySelector(".sm-title").textContent = D().wish(id).name;
          d.dlg.querySelector("[data-wbody]").innerHTML = inner();
          d.dlg.querySelector("[data-acts]").innerHTML = acts();
          JJ.cloud.hydrate(d.dlg);
        },
      });
      d.dlg.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const w = D().wish(id);
        if (!w) return;
        if ("wedit" in b.dataset) { d.close(true); edit(w); }
        else if ("wgo" in b.dataset) { d.close(true); start(w); }
        else if ("wwork" in b.dataset) { const x = work(w); d.close(true); if (x) UI().openWorkLater(x.id, D().isWip(x)); }
        else if ("wdel" in b.dataset) {
          if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "한 번 더 눌러 삭제"; return; }
          D().send([{ coll: "wishes", id, del: true }]);
          d.close(true);
          JJ.toast(work(w) ? "위시를 지웠어요. 시작한 작품은 그대로 있어요." : "위시를 지웠어요.");
        }
      });
    }

    /* ---------- 담기 · 고치기 ---------- */
    function edit(w) {
      const isNew = !w, x = w || { prio: "soon" }, req = ' <em class="kn-req">필수</em>';
      let saving = false, saved = false, prio = x.prio || "soon", aim = x.aim || "";
      const catOpts = (now) => `<option value="">고르지 않음</option>${D().cats().map((c) => `<option value="${esc(c.id)}"${c.id === now ? " selected" : ""}>${esc(c.name)}</option>`).join("")}`;
      const patOpts = (now) => `<option value="">연결하지 않음</option>${D().patterns().map((p) => `<option value="${esc(p.id)}"${p.id === now ? " selected" : ""}>${esc(p.name)}</option>`).join("")}`;
      const d = openDlg(`<form class="sm-box" novalidate>${UI().head(isNew ? "위시 담기" : "위시 수정")}
        <div class="sm-body kn-form kw-form">
          <div>
            <span class="sm-lab kn-h">참고 사진</span>
            <div class="kn-ups" data-wpics></div>
            <p class="sm-note">뜨고 싶은 작품 사진이나 화면 캡처를 올려 두세요. ${MAX}장까지</p>
            <div class="sm-f"><label class="sm-lab kn-lab" for="kw-link">링크</label><input class="sm-in" id="kw-link" name="link" type="url" inputmode="url" maxlength="500" value="${esc(x.link)}" placeholder="https:// 블로그 · 유튜브 · 쇼핑몰" autocomplete="off"></div>
          </div>
          <div>
            <div class="sm-f"><label class="sm-lab kn-lab" for="kw-name">뜨고 싶은 작품${req}</label><input class="sm-in" id="kw-name" name="name" maxlength="60" value="${esc(x.name)}" placeholder="예: 꽈배기 무늬 목도리" autocomplete="off"></div>
            <div class="kn-row"><span class="sm-lab kn-lab">우선순위</span>${P().choiceHtml("prio", D().PRIOS, prio, "우선순위")}</div>
            <div class="kn-row"><span class="sm-lab">누구를 위해</span>${P().choiceHtml("aim", P().PURPOSES, aim, "누구를 위해")}</div>
            <div class="kn-two"><div class="sm-f"><label class="sm-lab" for="kw-cat">작품 종류</label><select class="sm-in" id="kw-cat" name="cat">${catOpts(x.catId)}</select></div>
              <div class="sm-f"><label class="sm-lab" for="kw-pat">도안</label><select class="sm-in" id="kw-pat" name="pat"${D().patterns().length ? "" : " disabled"}>${patOpts(x.patternId)}</select></div></div>
            <div class="sm-f"><label class="sm-lab" for="kw-yarn">실</label><textarea class="sm-in kn-yarn" id="kw-yarn" name="yarn" maxlength="1000" placeholder="쓰고 싶은 실 이름 · 색상 · 굵기">${esc(x.yarn)}</textarea></div>
            <div class="sm-f"><label class="sm-lab" for="kw-note">메모</label><textarea class="sm-in kn-text" id="kw-note" name="note" maxlength="2000" placeholder="왜 뜨고 싶은지, 바꾸고 싶은 점">${esc(x.note)}</textarea></div>
          </div>
        </div>
        <div class="sm-foot"><div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">${isNew ? "담기" : "저장"}</button></div></div></form>`, {
        cls: "kn-dlg--wide kw-dlg--form",
        dirty: () => !saved && (snap() !== first || pics.changed()),
        saving: () => saving,
        onClose: () => { pics.free(); if (!saved) pics.cancel(); },
        onData: () => { f.cat.innerHTML = catOpts(f.cat.value); f.pat.innerHTML = patOpts(f.pat.value); },
      });
      const form = d.dlg.querySelector("form"), f = form.elements, btn = form.querySelector(".sm-btn--save"), saveText = btn.textContent;
      const pics = photoPicker(form.querySelector("[data-wpics]"), { photos: x.photos || [] }, () => {}, { plain: true, label: "참고 사진" });
      const snap = () => JSON.stringify([f.name.value, f.link.value, f.cat.value, f.pat.value, f.yarn.value, f.note.value, prio, aim]);
      const first = snap();
      if (isNew && !JJ.knitM.touch()) f.name.focus();
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-pick]");
        if (!b) return;
        if (b.dataset.pick === "prio") { prio = b.dataset.v; P().pick(form, "prio", prio); }
        if (b.dataset.pick === "aim") { aim = aim === b.dataset.v ? "" : b.dataset.v; P().pick(form, "aim", aim); }
      });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        const name = f.name.value.trim();
        let link = f.link.value.trim();
        if (!name) return P().notice("작품 이름이 필요해요.", "뜨고 싶은 작품 이름을 적어 주세요.", f.name);
        if (link && !/^https?:\/\//i.test(link)) link = `https://${link}`;
        if (link && !/^https?:\/\/[^\s/]+\.[^\s]+/i.test(link)) return P().notice("링크를 확인해 주세요.", "https:// 로 시작하는 주소를 넣어 주세요.", f.link);
        if (pics.count() > MAX) return P().notice("사진이 많아요.", `참고 사진은 ${MAX}장까지 담을 수 있어요.`);
        saving = true;
        btn.disabled = true;
        try {
          const up = await pics.upload((t) => { btn.textContent = t; });
          const now = w && D().wish(w.id);
          if (w && !now) throw new Error("이미 삭제된 위시예요.");
          const item = { ...(now || {}), id: w ? w.id : D().newId("kw"), name, link, catId: f.cat.value, patternId: f.pat.value, yarn: f.yarn.value.trim(), note: f.note.value.trim(), prio, aim, photos: up.photos,
            who: (now && now.who) || me(), workId: (now && now.workId) || "", startedAt: (now && now.startedAt) || "", createdAt: (now && now.createdAt) || new Date().toISOString() };
          ["updatedAt", "updatedBy", "createdBy"].forEach((k) => delete item[k]);
          D().send([{ coll: "wishes", item, edit: !isNew }]);
          saved = true;
          pics.used(up.photos);
          d.close(true);
          if (isNew && filter.view !== "wish") { filter.view = "wish"; draw(); }
          JJ.toast(isNew ? "위시리스트에 담았어요." : "위시를 저장했어요.");
        } catch (z) { P().failed(z); } finally { saving = false; btn.disabled = false; btn.textContent = saveText; }
      });
    }

    /* ---------- 뜨기 시작: 작품 시작 양식을 위시 내용으로 채워 엶 ---------- */
    function start(w) {
      if (D().wishState(w) !== "wish") return;
      const ps = w.photos || [];
      startFrom({
        wish: w.id,
        item: { name: w.name, catId: w.catId || "", yarn: w.yarn || "", patternId: w.patternId && D().pattern(w.patternId) ? w.patternId : "", refs: ps.slice(0, MAX), refMode: ps.length ? "upload" : "pattern", purpose: w.aim || "", link: w.link || "", startNote: w.note || "" },
        // 작품과 같이 저장: 위시에는 연결만 (날짜 · 사진은 작품이 원본)
        also: (item) => { const now = D().wish(w.id); return now ? [{ coll: "wishes", item: { ...now, workId: item.id, startedAt: item.start }, edit: true }] : []; },
      });
    }

    const onClick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if ("wadd" in s) edit();
      else if (s.wish) open(s.wish);
      else if (s.wstart) { const w = D().wish(s.wstart); if (w) start(w); }
      else if (s.wview) { if (filter.view !== s.wview) { filter.view = s.wview; $("[data-wviews]").innerHTML = views(); redraw($("[data-wlist]"), list()); } }
      else if ("wreset" in s) { filter.q = ""; $("[data-wq]").value = ""; redraw($("[data-wlist]"), list()); }
    };
    const onInput = (e) => { if (!e.target.matches("[data-wq]")) return; filter.q = e.target.value; redraw($("[data-wlist]"), list()); };
    body.addEventListener("click", onClick);
    body.addEventListener("input", onInput);
    JJ.cloud.hydrate(body);
    return { draw, free() { body.removeEventListener("click", onClick); body.removeEventListener("input", onInput); } };
  }

  return { html, mount };
})();
