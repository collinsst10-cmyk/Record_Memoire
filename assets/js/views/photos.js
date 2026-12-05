/**
 * 조안코안 › 사진등록 (#knit--photos, 2026-11-30) — 휴대폰에서 올리고 PC 의 조안코안에서 꺼내 쓰는 사진 보관함. 다른 메뉴와 섞지 않음
 * ---------------------------------------------------------
 * 휴대폰: 두 버튼(보관함 · 촬영) → 고르면 바로 저장. 최근 사진을 날짜별 3장씩, 크게 보기 · 삭제만
 * PC: 사진 수 · 저장 공간, 거르기(전체/미사용/사용 중 · 등록월), 여러 장 선택, 내려받기, 쓰인 기록 보기
 * 자료 · 업로드는 JJ.photoBox, 오류 · 확인은 JJ.knitParts 의 가운데 알림
 */
window.JJ = window.JJ || {};

JJ.knitPhotos = (function () {
  const B = () => JJ.photoBox, P = () => JJ.knitParts, K = () => JJ.photoPick;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const PAGE = 90;
  const size = (n) => (n == null ? "" : n >= 1e9 ? `${(n / 1e9).toFixed(1)}GB` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1e3))}KB`);
  const SYNC = { unsupported: "서버 업데이트가 끝나면 사진을 저장할 수 있어요.", error: "드라이브에 연결하지 못했어요." };
  const filter = { use: "all", month: "" };
  let shown = PAGE, picked = new Set();
  const when = (iso) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "long", timeStyle: "short" }).format(new Date(iso));

  function list(u) {
    return B().list().filter((p) => (filter.use === "all" || (u && u.has(p.id)) === (filter.use === "used")) && (!filter.month || K().dayOf(p.at).slice(0, 7) === filter.month));
  }
  function headHtml() {
    const u = B().known() ? B().uses() : null, n = B().list().length, used = u ? B().list().filter((p) => u.has(p.id)).length : null, d = B().drive();
    const num = (v) => (v == null ? "확인 중" : `${JJ.num(v)}장`);
    return `<dl class="pb-stats"><div><dt>전체 사진</dt><dd>${num(n)}</dd></div><div><dt>미사용</dt><dd>${num(u ? n - used : null)}</dd></div><div><dt>사용 중</dt><dd>${num(used)}</dd></div>
      <div class="pb-stats__disk"><dt>저장 공간</dt><dd>사진등록 ${size(B().bytes())}${d && d.used != null ? `<small>구글 드라이브 ${size(d.used)}${d.limit ? ` / ${size(d.limit)} 사용` : " 사용"}</small>` : JJ.cloud.enabled ? "<small>드라이브 전체 사용량은 확인할 수 없어요.</small>" : ""}</dd></div></dl>
      ${d && d.limit && d.used != null && d.limit - d.used < B().LOW ? `<p class="pb-low" role="status">드라이브 공간이 ${size(Math.max(0, d.limit - d.used))} 남았어요. 공간이 다 차면 사진을 저장할 수 없어요.</p>` : ""}`;
  }
  function upHtml() {
    const s = B().stat();
    const left = s.left ? `<div class="pb-up__row"><p>지난번에 저장하지 못한 사진 ${s.left}장이 이 기기에 있어요.</p><span><button class="pb-btn" type="button" data-leftno>지우기</button><button class="pb-btn pb-btn--navy" type="button" data-left>이어서 저장</button></span></div>` : "";
    if (!s.total) return left;
    const pct = Math.round((s.done / s.total) * 100);
    const text = s.busy ? `사진 ${s.total}장 중 ${s.done}장 저장 중` : s.failed ? `사진 ${s.total}장 중 ${s.done}장 저장 완료` : `사진 ${s.done}장 저장 완료`;
    return `<div class="pb-up__main${s.busy ? " is-busy" : ""}"><div class="pb-up__text"><b>${text}</b><span>${[s.busy ? `${pct}%` : "", s.same ? `이미 있던 사진 ${s.same}장` : "", s.failed ? `실패 ${s.failed}장` : ""].filter(Boolean).join(" · ")}</span></div><div class="pb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      ${s.failed && !s.busy ? '<div class="pb-up__row"><span><button class="pb-btn" type="button" data-forget>빼기</button><button class="pb-btn pb-btn--navy" type="button" data-retry>실패한 사진 다시 시도</button></span></div>' : ""}</div>${left}`;
  }
  function toolsHtml() {
    const months = [...new Set(B().list().map((p) => K().dayOf(p.at).slice(0, 7)))].sort().reverse();
    if (filter.month && !months.includes(filter.month)) filter.month = "";
    const n = picked.size;
    return `<div class="pb-seg" role="group" aria-label="사진 거르기">${[["all", "전체 사진"], ["free", "미사용 사진"], ["used", "사용 중인 사진"]].map(([k, l]) => `<button type="button" data-use="${k}" aria-pressed="${filter.use === k}">${l}</button>`).join("")}</div>
      <select class="pb-sel" data-month aria-label="등록 시기"><option value="">전체 기간</option>${months.map((m) => `<option value="${m}"${m === filter.month ? " selected" : ""}>${m.slice(0, 4)}년 ${Number(m.slice(5))}월</option>`).join("")}</select>
      <div class="pb-picked"${n ? "" : " hidden"}><span role="status">${n}장 선택</span><button class="pb-btn" type="button" data-none>선택 해제</button><button class="pb-btn" type="button" data-downs>내려받기</button><button class="pb-btn pb-btn--del" type="button" data-dels>삭제</button></div>`;
  }
  function galHtml() {
    const u = B().known() ? B().uses() : null;
    if (filter.use !== "all" && !u) return '<p class="pb-none">사용 여부를 확인하고 있어요.</p>';
    const all = list(u), xs = all.slice(0, shown);
    if (!xs.length) return `<p class="pb-none">${JJ.cloud.enabled && B().syncState() !== "drive" ? SYNC[B().syncState()] || "사진을 불러오고 있어요." : B().list().length ? "조건에 맞는 사진이 없어요." : "아직 저장한 사진이 없어요."}</p>`;
    return K().days(xs).map(([d, ps]) => `<section class="pb-day"><h2>${JJ.date.long(d)}</h2><div class="pb-grid">${ps.map((p) => {
      const n = u && u.get(p.id), on = picked.has(p.id);
      return `<div class="pb-cell${on ? " is-on" : ""}" data-cell="${esc(p.id)}"><button class="pb-pic" type="button" data-open="${esc(p.id)}" aria-label="${esc(p.name)} 크게 보기">${B().thumb(p)}</button><button class="pb-check" type="button" data-pick="${esc(p.id)}" aria-pressed="${on}" aria-label="선택"></button>${n ? `<span class="pb-used">사용 중${n.length > 1 ? ` ${n.length}` : ""}</span>` : ""}<span class="pb-tools"><button type="button" data-down="${esc(p.id)}">내려받기</button><button type="button" data-del="${esc(p.id)}">삭제</button></span></div>`;
    }).join("")}</div></section>`).join("") + (all.length > shown ? '<button class="pb-more" type="button" data-more>더 보기</button>' : "");
  }

  function html() {
    // 영역별로 넘겨 보기 (사용자 요청 2026-12-05): ① 사진 올리기 · 현황 ② 보관함
    return `<div class="pb" data-pb><div class="pg-sec pb-pg" data-pg-sec="사진 올리기">
      <header class="pb-head"><h1>사진등록</h1>
        <div class="pb-take"><label class="pb-big pb-big--navy"><input type="file" accept="image/*" multiple data-add aria-label="사진 보관함에서 선택"><span>사진 보관함에서 선택</span></label><label class="pb-big"><input type="file" accept="image/*" capture="environment" data-add aria-label="카메라로 촬영"><span>카메라로 촬영</span></label></div>
        <label class="pb-btn pb-btn--navy pb-addpc"><input type="file" accept="image/*,.heic,.heif" multiple data-add aria-label="사진 추가"><span>+ 사진 추가</span></label></header>
      <div class="pb-up" data-up aria-live="polite">${upHtml()}</div>
      <div data-stats>${headHtml()}</div></div>
      <div class="pg-sec pb-pg" data-pg-sec="보관함"><div class="pb-toolbar" data-tools>${toolsHtml()}</div>
      <p class="pb-sync" data-sync role="status">${SYNC[B().syncState()] || ""}</p>
      <div class="pb-gal" data-gal>${galHtml()}</div></div></div>`;
  }

  // { body } → { draw(), free() } (views/knit.js 의 다른 탭과 같은 모양)
  function mount({ body }) {
    const area = body.querySelector("[data-pb]"), $ = (s) => area.querySelector(s), gal = $("[data-gal]"), see = B().lazy(gal);
    let alive = true;
    picked = new Set([...picked].filter((id) => B().get(id)));
    see.look();
    B().refresh();
    function draw() {
      if (!alive) return;
      picked = new Set([...picked].filter((id) => B().get(id)));
      $("[data-stats]").innerHTML = headHtml();
      $("[data-tools]").innerHTML = toolsHtml();
      JJ.motion.swap(gal, () => { gal.innerHTML = galHtml(); });
      see.look();
    }
    let upT = "";
    const drawUp = () => { if (!alive) return; const h = upHtml(); if (h !== upT) { upT = h; $("[data-up]").innerHTML = h; } wait(); };
    /* 저장하는 동안의 로딩 화면 (「다른 작업 하기」를 누르면 이번 묶음은 화면 위 진행 표시만) */
    let load = null, hidden = false;
    function wait() {
      const s = B().stat();
      if (s.busy) {
        const tick = () => { const s = B().stat(); return { text: `${s.total}장 중 ${s.done}장 저장 완료${s.failed ? ` · 실패 ${s.failed}장` : ""}`, pct: B().pct(), cells: B().cells() }; };
        if (!load && !hidden) load = K().loading({ title: "사진을 저장하고 있어요", tick, hide() { load = null; hidden = true; } });
        return;
      }
      hidden = false;
      if (!load) return;
      const l = load;
      load = null;
      if (s.failed) l.close(); else l.finish(s.same === s.total ? "이미 저장된 사진이에요" : `사진 ${s.done}장 저장 완료`);
    }
    const onSync = () => { $("[data-sync]").textContent = SYNC[B().syncState()] || ""; draw(); };
    let offline = false;
    const onErr = (e) => { if (e.detail.state === "error" && !offline) { offline = true; P().notice("사진을 불러오지 못했어요.", "연결 상태를 확인해 주세요. 저장한 사진은 그대로예요."); } else if (e.detail.state === "drive") offline = false; };

    /* 올리는 동안 다른 메뉴로 갈 때 */
    const hold = { dirty: () => B().busy(), saving: () => false, drop() {}, ask: () => P().confirmLeave({ title: "저장하지 않은 사진이 있어요.", text: `사진 ${B().stat().waiting}장을 저장하고 있어요. 이 창을 닫지 않으면 다른 메뉴에서도 계속 저장돼요. 이동할까요?`, stay: "계속 보기", go: "이동" }) };
    JJ.router.hold = hold;

    async function del(ids) {
      const u = B().uses(), used = ids.filter((id) => u.has(id)), free = ids.filter((id) => !u.has(id));
      if (!free.length) { const x = u.get(used[0])[0]; P().notice("사용 중인 사진이에요.", `${used.length > 1 ? `고른 사진 ${used.length}장은 모두` : "이 사진은"} ${x.menu}의 ${x.what}${used.length > 1 ? " 등" : ""}에서 사용 중이므로 삭제할 수 없어요.`); return; }
      const ok = await P().confirmLeave({ title: free.length > 1 ? `사진 ${free.length}장을 삭제할까요?` : "이 사진을 삭제할까요?", text: `${used.length ? `사용 중인 ${used.length}장은 남겨 둬요. ` : ""}삭제한 사진은 30일 동안 드라이브 휴지통에서 되살릴 수 있어요.`, stay: "취소", go: "삭제" });
      if (!ok) return;
      const gone = new Set(), t0 = Date.now();
      let step = t0;
      const cellOf = (id) => ({ id, html: B().thumb(B().get(id)) });
      const base = free.map(cellOf), l = K().loading({ gone: true, title: free.length > 1 ? `사진 ${free.length}장을 삭제하고 있어요` : "사진을 삭제하고 있어요", tick() {
        const p = B().creep(Date.now() - step, B().deleteMs()) * 0.9, left = free.filter((id) => !gone.has(id)), now = new Set(left.slice(0, 5));
        return { text: free.length > 1 ? `${free.length}장 중 ${gone.size}장 삭제 완료` : "사용 중인 사진인지 확인하고 삭제해요.", pct: (gone.size + now.size * p) / free.length, cells: base.map((c) => ({ ...c, state: gone.has(c.id) ? "gone" : now.has(c.id) ? "work" : "wait", p: now.has(c.id) ? p : 0 })) };
      } });
      try {
        const r = await B().remove(free, (ids) => { ids.forEach((id) => gone.add(id)); step = Date.now(); });
        if (r.blocked.length || !r.deleted.length) l.close(); else l.finish(r.deleted.length > 1 ? `사진 ${r.deleted.length}장 삭제 완료` : "삭제 완료");
        r.deleted.forEach((id) => picked.delete(id));
        draw();
        if (r.blocked.length) P().notice("사용 중인 사진이에요.", `${r.blocked.length > 1 ? `사진 ${r.blocked.length}장은` : "이 사진은"} ${r.blocked[0].where}에서 사용 중이므로 삭제할 수 없어요.${r.deleted.length ? ` 나머지 ${r.deleted.length}장은 삭제했어요.` : ""}`);
        return r.deleted;
      } catch (e) { l.close(); const n = (e.deleted || []).length; (e.deleted || []).forEach((id) => picked.delete(id)); draw(); P().notice("삭제하지 못했어요.", `${e.message || "연결 상태를 확인한 후 다시 시도해 주세요."}${n ? ` ${n}장은 이미 삭제했어요.` : ""}`); return e.deleted; }
    }
    async function down(ids) {
      let n = 0;
      let at = 0, got = 0, from = Date.now();
      const base = ids.map((id) => ({ id, html: B().get(id) ? B().thumb(B().get(id)) : "" }));
      const part = () => (got ? 0.2 + 0.8 * got : 0.2 * B().creep(Date.now() - from, 3000)); // 서버가 파일을 여는 동안 → 실제로 받은 양
      const l = K().loading({ title: "원본을 내려받고 있어요", tick: () => ({ text: ids.length > 1 ? `${ids.length}장 중 ${n}장 완료` : got ? "원본을 받고 있어요." : "드라이브에서 원본을 찾고 있어요.", pct: (n + (n < ids.length ? part() : 0)) / ids.length, cells: base.map((c, i) => ({ ...c, state: i < at ? "done" : i === at ? "work" : "wait", p: i === at ? part() : 0 })) }) });
      for (const id of ids) { const p = B().get(id); got = 0; from = Date.now(); if (!p) { at++; continue; } try { await B().download(p, (v) => { got = v; }); n++; at++; got = 0; from = Date.now(); await new Promise((ok) => setTimeout(ok, 350)); } catch (e) { l.close(); P().notice("내려받지 못했어요.", `${p.name}: ${e.message || "연결을 확인해 주세요."}`); return; } }
      l.finish(n > 1 ? `사진 ${n}장 내려받기 완료` : "내려받기 완료");
    }

    /* 크게 보기: 화면용 그림을 먼저, 이어서 원본 (원본은 보는 동안만) */
    function openPhoto(id) {
      let xs = list(B().known() ? B().uses() : null), at = xs.findIndex((p) => p.id === id), url = "", turn = 0;
      if (at < 0) return;
      const { dlg, close, onEnd } = K().shell("pb-view", `<div class="pb-view__pic" data-pic></div><aside class="pb-view__side"><button class="pb-x" type="button" data-shut aria-label="닫기"></button><div data-info></div></aside>`);
      dlg.setAttribute("aria-label", "사진 크게 보기");
      const pic = dlg.querySelector("[data-pic]"), free = () => { if (url) URL.revokeObjectURL(url); url = ""; };
      async function show(n) {
        at = (n + xs.length) % xs.length;
        const p = xs[at], my = ++turn, us = B().known() ? B().uses().get(p.id) || [] : null;
        free();
        pic.innerHTML = `${p.src ? `<img src="${p.src}" alt="${esc(p.name)}">` : `${B().thumb(p)}<img class="photo__drive" data-drive-id="${esc(p.view)}" alt="${esc(p.name)}">`}${xs.length > 1 ? '<button class="pb-arrow" type="button" data-step="-1" aria-label="이전 사진"></button><button class="pb-arrow pb-arrow--next" type="button" data-step="1" aria-label="다음 사진"></button>' : ""}`;
        pic.querySelectorAll("img[data-lazy-id]").forEach((el) => { el.dataset.driveId = el.dataset.lazyId; });
        JJ.cloud.hydrate(pic);
        const row = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "");
        dlg.querySelector("[data-info]").innerHTML = `<p class="pb-view__no">${at + 1} / ${xs.length}</p><dl class="pb-dl">${row("파일", esc(p.name))}${row("등록", when(p.at))}${row("촬영", p.takenAt ? `${JJ.date.long(p.takenAt.slice(0, 10))} ${p.takenAt.slice(11, 16)}` : "")}${row("크기", `${p.w} × ${p.h}${p.size ? ` · ${size(p.size)}` : ""}`)}${row("올린 사람", esc(p.byName))}</dl>
          <section class="pb-uses"><h3>사용된 기록</h3>${us == null ? "<p>확인하고 있어요.</p>" : us.length ? `<ul>${us.map((x, i) => `<li><button type="button" data-use-go="${i}"><small>${esc(x.menu)} · ${esc(x.what)}</small><b>${esc(x.title)}</b></button></li>`).join("")}</ul>` : "<p>아직 사용하지 않았어요.</p>"}</section>
          <p class="pb-view__say" data-say role="status"></p><div class="pb-view__acts"><button class="pb-btn" type="button" data-vdown>원본 내려받기</button><button class="pb-btn pb-btn--del" type="button" data-vdel>삭제</button></div>`;
        if (p.src) return;
        const say = dlg.querySelector("[data-say]");
        say.textContent = "원본을 불러오고 있어요.";
        try { const b = await B().original(p); if (my !== turn) return; url = URL.createObjectURL(b); const im = new Image(); im.src = url; await im.decode(); if (my !== turn) return; im.alt = p.name; pic.querySelectorAll("img").forEach((x) => x.remove()); pic.prepend(im); say.textContent = ""; } catch (e) { if (my === turn) say.textContent = "원본은 불러오지 못해 화면용 사진을 보여 줘요."; }
      }
      dlg.addEventListener("click", async (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const s = b.dataset, p = xs[at];
        if (s.step) show(at + Number(s.step));
        else if ("vdown" in s) { b.disabled = true; await down([p.id]); b.disabled = false; }
        else if ("vdel" in s) { const r = await del([p.id]); if (r && r.length) { xs = xs.filter((x) => x.id !== p.id); if (xs.length) show(Math.min(at, xs.length - 1)); else close(); } }
        else if (s.useGo) { const x = (B().uses().get(p.id) || [])[Number(s.useGo)]; close(); if (x) x.go(); }
      });
      dlg.addEventListener("keydown", (e) => { if (xs.length > 1 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); show(at + (e.key === "ArrowLeft" ? -1 : 1)); } });
      onEnd(() => { turn++; free(); });
      show(at);
    }

    function onClick(e) {
      const b = e.target.closest("button");
      if (!b) return;
      e.stopPropagation(); // 조안코안 화면의 버튼 처리와 섞이지 않게
      const s = b.dataset;
      if (s.open) openPhoto(s.open);
      else if (s.pick) { if (picked.has(s.pick)) picked.delete(s.pick); else picked.add(s.pick); const on = picked.has(s.pick), c = b.closest(".pb-cell"); c.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); gal.classList.toggle("is-picking", picked.size > 0); $("[data-tools]").innerHTML = toolsHtml(); }
      else if (s.down) down([s.down]);
      else if (s.del) del([s.del]);
      else if (s.use) { filter.use = s.use; shown = PAGE; draw(); }
      else if ("none" in s) { picked.clear(); gal.classList.remove("is-picking"); draw(); }
      else if ("downs" in s) down([...picked]);
      else if ("dels" in s) del([...picked]);
      else if ("more" in s) { shown += PAGE; draw(); }
      else if ("retry" in s) B().retry();
      else if ("forget" in s) B().forget();
      else if ("left" in s) B().resumeLeft();
      else if ("leftno" in s) B().dropLeft();
    }
    function onChange(e) {
      if ("add" in e.target.dataset) { const fs = [...e.target.files]; e.target.value = ""; if (fs.length) B().add(fs); }
      else if ("month" in e.target.dataset) { filter.month = e.target.value; shown = PAGE; draw(); }
    }
    const isFiles = (e) => [...e.dataTransfer.types].includes("Files") && !document.querySelector("dialog[open]");
    const onOver = (e) => { if (isFiles(e)) { e.preventDefault(); area.classList.add("is-over"); } };
    const onLeave = (e) => { if (!e.relatedTarget) area.classList.remove("is-over"); };
    const onDrop = (e) => { area.classList.remove("is-over"); if (!isFiles(e)) return; e.preventDefault(); if (e.dataTransfer.files.length) B().add(e.dataTransfer.files); };
    area.addEventListener("click", onClick);
    area.addEventListener("change", onChange);
    document.addEventListener("dragover", onOver);
    document.addEventListener("dragleave", onLeave);
    document.addEventListener("drop", onDrop);
    document.addEventListener("jj:box", draw);
    document.addEventListener("jj:knit-sync", draw);
    document.addEventListener("jj:box-up", drawUp);
    document.addEventListener("jj:box-sync", onSync);
    document.addEventListener("jj:box-sync", onErr);
    wait(); // 저장하는 중에 들어왔으면 이어서 보여 줌
    return { draw, free() {
      alive = false;
      if (load) load.close();
      see.stop();
      if (JJ.router.hold === hold) JJ.router.hold = null;
      document.removeEventListener("dragover", onOver);
      document.removeEventListener("dragleave", onLeave);
      document.removeEventListener("drop", onDrop);
      document.removeEventListener("jj:box", draw);
      document.removeEventListener("jj:knit-sync", draw);
      document.removeEventListener("jj:box-up", drawUp);
      document.removeEventListener("jj:box-sync", onSync);
      document.removeEventListener("jj:box-sync", onErr);
    } };
  }

  return { html, mount };
})();
