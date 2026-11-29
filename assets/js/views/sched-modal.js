/**
 * 여행 계획 › 일정관리 — 일정 추가 · 수정 모달 (2026-11-29)
 * JJ.schedModal.open({ trip, item, preset, date, label, days, cityIds, list, types, md, back })
 *   item   : 고칠 일정 (없으면 새 일정)          preset : 새 일정의 처음 값 (예: 장소에서 「일정 추가」)
 *   date   : 저장할 날짜 (모달에서는 고르지 않음)  label  : 「2027. 5. 14.(금) · 1일차 · 오사카」
 *   back   : 닫은 뒤 포커스를 돌려줄 요소를 찾는 함수 (저장하면 화면이 다시 그려지므로 함수로 받음)
 *
 * 접힌 칸 없이 모두 보임: 일정명 · 시간 · 장소 · 유형 · 메모 · (수정일 때 날짜) · 소요시간 · 비용 · 우선순위 · 고정 · 링크. 예약 · 교통편 · 경비는 고를 것이 있을 때만
 * 데이터 보호: 수정할 때는 사용자가 실제로 바꾼 칸만 최신 일정 위에 덮어씀 → 모달에 없는 값(foodId · moveBefore · order …)과
 *   그 사이 상대방이 고친 다른 칸이 그대로 남음
 * 장소: 여행장소(places) · 맛집탐방(food) 을 고르면 placeId / foodId 로 연결(좌표 · 지도 링크는 원래 자료를 참조), 글자를 고치면 직접 입력
 * 모달은 body 에 붙으므로 열려 있는 동안 동기화로 뒤 화면이 다시 그려져도 입력 내용이 남음
 */
window.JJ = window.JJ || {};

JJ.schedModal = (function () {
  const T = () => JJ.travel;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const norm = (s) => String(s || "").toLowerCase().replace(/[\s·・.,'"()-]/g, "");
  const MAIN_TYPES = ["transit", "sight", "meal", "cafe", "stay", "etc"];
  const OPTS = ["fixed", "endNextDay", "stayMin", "bookingId", "transportId", "cost", "budgetId", "priority", "link"];

  /* ---------- 시간 (24시간제 직접 입력) ---------- */
  // "0930" · "930" · "9" · "9:30" → "09:30". 빈 칸은 "", 잘못된 시간은 null
  function parseTime(v) {
    const s = String(v || "").trim();
    if (!s) return "";
    let h, m, r;
    if ((r = s.match(/^(\d{1,2})\s*[:.]\s*(\d{1,2})$/))) { h = r[1]; m = r[2].length === 1 ? r[2] + "0" : r[2]; }
    else {
      const d = s.replace(/\D/g, "");
      if (!d || d.length > 4 || /[^\d\s:.]/.test(s)) return null;
      if (d.length <= 2) { h = d; m = "00"; } else { h = d.slice(0, -2); m = d.slice(-2); }
    }
    if (Number(h) > 23 || Number(m) > 59) return null;
    return `${h.padStart(2, "0")}:${m}`;
  }
  const mins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

  let cur = null; // 열려 있는 모달 (한 번에 하나)

  // 모달 아래줄 (저장 · 취소 · 닫기 확인)
  const foot = `<footer class="sm-foot">
          <p class="sm-err" id="sm-err" role="alert" data-sm-err></p>
          <div class="sm-acts" data-sm-acts><button class="sm-btn" type="button" data-sm-close>취소</button><button class="sm-btn sm-btn--save" type="submit">저장</button></div>
          <div class="sm-acts" data-sm-ask hidden><button class="sm-btn" type="button" data-sm-keep>계속 작성</button><button class="sm-btn sm-btn--leave" type="button" data-sm-leave>저장하지 않고 닫기</button></div>
        </footer>`;

  /* 모달 껍데기: 열기 · 닫기 · 닫기 확인 · 스크롤 잠금 · 포커스 (이동경로 모달 route-modal.js 도 같이 씀)
     o: { dirty() 바뀐 내용이 있는지, back() 닫은 뒤 포커스할 요소, focus() 「계속 작성」 때 포커스, esc() Esc 를 먼저 처리했으면 true } */
  function shell(dlg, o) {
    const $ = (s) => dlg.querySelector(s);
    const err = $("[data-sm-err]"), root = document.documentElement, vv = window.visualViewport;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let asking = false, saving = false, closing = false;
    function say(msg, time) { err.textContent = msg; if (time) err.dataset.time = "1"; else delete err.dataset.time; }
    // 모바일 키보드가 올라와도 보이는 영역 한가운데에 (그 높이를 넘으면 모달 안에서만 스크롤)
    const fit = () => { if (!vv) return; dlg.style.setProperty("--vvh", `${vv.height}px`); dlg.style.setProperty("--vvt", `${vv.offsetTop}px`); };
    function ask(on) {
      asking = on;
      $("[data-sm-acts]").hidden = on; $("[data-sm-ask]").hidden = !on;
      say(on ? "작성 중인 내용이 있어요. 닫을까요?" : "");
      if (on) $("[data-sm-keep]").focus();
    }
    function tryClose() {
      if (closing || saving) return;
      if (asking) return $("[data-sm-keep]").focus();
      if (o.dirty()) return ask(true);
      shut();
    }
    function shut() {
      if (closing) return;
      closing = true;
      dlg.classList.remove("is-in");
      setTimeout(() => { if (dlg.open) dlg.close(); done(); }, reduce ? 0 : 170);
    }
    function done() {
      if (cur !== api) return;
      cur = null;
      dlg.remove();
      root.classList.remove("sm-lock"); root.style.removeProperty("--sm-gap");
      if (vv) { vv.removeEventListener("resize", fit); vv.removeEventListener("scroll", fit); }
      window.removeEventListener("hashchange", onHash);
      const b = o.back && o.back();
      if (b) b.focus({ preventScroll: true });
    }
    const onHash = () => { if (!o.dirty()) shut(); }; // 뒤로 가기: 작성 중인 내용이 있으면 남겨 둠 (저장 날짜는 처음 날짜 그대로)
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); tryClose(); }); // 안드로이드 뒤로 가기 등
    dlg.addEventListener("close", () => { if (!closing && cur === api) { if (o.dirty()) { dlg.showModal(); ask(true); } else { closing = true; done(); } } });
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault(); e.stopPropagation();
        if (e.isComposing || (o.esc && o.esc())) return;
        if (asking) return ask(false);
        return tryClose();
      }
      if (e.key === "Tab") { // 포커스가 모달 밖으로 나가지 않게
        const f = [...dlg.querySelectorAll("button, input, select, textarea")].filter((n) => !n.disabled && n.getClientRects().length);
        const a = document.activeElement;
        if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    // 모달 밖(딤)을 눌렀다가 밖에서 뗐을 때만 닫힘 (글자를 끌어 선택하다 밖에서 떼도 닫히지 않게)
    let downOut = false;
    dlg.addEventListener("pointerdown", (e) => { downOut = e.target === dlg; });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) { if (downOut) tryClose(); return; }
      const b = e.target.closest("button");
      if (!b) return;
      if ("smClose" in b.dataset) return tryClose();
      if ("smKeep" in b.dataset) { ask(false); o.focus().focus(); return; }
      if ("smLeave" in b.dataset) return shut();
    });
    function show() {
      cur = api;
      root.style.setProperty("--sm-gap", `${window.innerWidth - root.clientWidth}px`);
      root.classList.add("sm-lock");
      if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
      fit();
      window.addEventListener("hashchange", onHash);
      dlg.showModal();
      void dlg.offsetWidth; // 처음 상태를 그린 뒤 나타나는 전환 시작
      dlg.classList.add("is-in");
    }
    const api = {
      say, shut, show,
      timeErr: () => !!err.dataset.time,
      canSave: () => { if (saving || closing) return false; if (asking) ask(false); return true; },
      saving: (on) => { saving = on; $(".sm-btn--save").disabled = on; },
    };
    return api;
  }

  // 시간 칸 하나: 숫자만 · 네 자리를 다 적으면 바로 정리(0930 → 09:30) · 잘못된 시간 안내. 돌려주는 함수는 지금 값을 정리(잘못이면 null)
  function bindTime(t, name, sh, after) {
    const tidy = () => {
      const v = parseTime(t.value);
      t.setAttribute("aria-invalid", v === null ? "true" : "false");
      if (v) t.value = v;
      if (v === null) sh.say(`${name} 시간을 00:00 ~ 23:59 사이로 적어 주세요.`, true); else if (sh.timeErr()) sh.say("");
      return v;
    };
    t.addEventListener("beforeinput", (e) => { if (e.data && /[^\d:]/.test(e.data)) e.preventDefault(); });
    t.addEventListener("input", () => {
      t.value = t.value.replace(/[^\d:]/g, "");
      t.setAttribute("aria-invalid", "false");
      if (sh.timeErr()) sh.say("");
      if (/^\d{4}$/.test(t.value)) tidy();
      after();
    });
    t.addEventListener("blur", () => { tidy(); after(); });
    return tidy;
  }

  function open(o) {
    if (cur) return;
    const list = o.list, x = o.item || o.preset || {};
    const isEdit = !!(o.item && o.item.id);

    /* ---------- 장소 ---------- */
    // 검색 대상: 여행장소 · 관광지 → 맛집 · 카페 → 숙소 → 여행 도시
    function pool() {
      const out = [], seen = new Set();
      const add = (p) => { if (!p.name) return; const k = p.kind + norm(p.name) + (p.id || ""); if (seen.has(k)) return; seen.add(k); out.push(p); };
      const near = (cid) => (cid && o.cityIds.includes(cid) ? 0 : 1);
      list("places").forEach((p) => add({ kind: "place", id: p.id, name: p.name || p.title || "", tag: p.category || "장소", sub: p.address || p.city || "", near: near(p.cityId) }));
      list("food").forEach((f) => add({ kind: "food", id: f.id, name: f.name || "", alt: [f.nameLocal, f.nameEn].join(" "), tag: ["cafe", "dessert", "bakery"].includes(f.category) ? "카페" : "맛집", sub: f.address || "", near: near(f.cityId) }));
      list("schedule").filter((s) => s.type === "stay").forEach((s) => add({ kind: "text", name: s.place || s.title || "", tag: "숙소", sub: "", placeId: s.placeId || "", link: s.link || "", near: 0 }));
      list("budget").filter((b) => b.category === "숙소").forEach((b) => add({ kind: "text", name: b.title || "", tag: "숙소", sub: "", near: 0 }));
      list("bookings").filter((b) => /stay|hotel|숙소/.test(String(b.kind || b.type || b.category || ""))).forEach((b) => add({ kind: "text", name: b.title || b.name || "", tag: "숙소", sub: b.address || "", near: 0 }));
      (o.cities || []).forEach((c) => add({ kind: "text", name: c.name, alt: c.en, tag: "도시", sub: "", near: o.cityIds.includes(c.id) ? 0 : 1 }));
      return out;
    }
    const p0 = x.placeId && T().get(o.trip, "places", x.placeId);
    const f0 = x.foodId && T().get(o.trip, "food", x.foodId);
    const place0 = (p0 && (p0.name || p0.title)) || (f0 && f0.name) || x.place || "";
    let link0 = p0 ? { kind: "place", id: p0.id, name: place0 } : f0 ? { kind: "food", id: f0.id, name: place0 } : null;
    let pick = link0; // 지금 연결된 장소 (입력 칸의 글자가 이름과 같을 때만 유효)

    /* ---------- 화면 ---------- */
    const types = MAIN_TYPES.map((k) => [k, (o.types.find(([t]) => t === k) || [k, k])[1]]);
    if (x.type && !MAIN_TYPES.includes(x.type)) { const t = o.types.find(([k]) => k === x.type); if (t) types.splice(types.length - 1, 0, t); } // 예전 유형(쇼핑 · 휴식)은 그 일정에서만
    const opt = (v, l, val) => `<option value="${esc(v)}"${String(val == null ? "" : val) === String(v) ? " selected" : ""}>${esc(l)}</option>`;
    const sel = (name, label, opts) => `<label class="sm-opt"><span>${label}</span><select class="sm-in" name="${name}">${opts.map(([v, l]) => opt(v, l, name === "fixed" ? (x.fixed ? "1" : "") : x[name])).join("")}</select></label>`;
    const inp = (name, label, attrs) => `<label class="sm-opt"><span>${label}</span><input class="sm-in" name="${name}" value="${esc(x[name])}" autocomplete="off" ${attrs}></label>`;
    const isRide = (t) => t.kind === "flight" || t.kind === "train";
    const has = (coll, k, f) => !!x[k] || list(coll).some(f || (() => true)); // 고를 것이 있거나 이미 연결된 때만 보임
    const tbd0 = (!!x.tbd && !x.start && !x.end) || (isEdit && !x.start && !x.end && !x.transportId);

    const dlg = document.createElement("dialog");
    dlg.className = "sm";
    dlg.setAttribute("aria-labelledby", "sm-t");
    dlg.innerHTML = `
      <form class="sm-box" novalidate>
        <header class="sm-head">
          <div><h2 class="sm-title" id="sm-t">${isEdit ? "일정 수정" : "일정 추가"}</h2><p class="sm-date">${esc(o.label)}</p></div>
          <button class="sm-x" type="button" data-sm-close>닫기</button>
        </header>
        <div class="sm-body">
          <div class="sm-f"><label class="sm-lab" for="sm-title">일정명</label><input class="sm-in" id="sm-title" name="title" maxlength="120" value="${esc(x.title)}" placeholder="어떤 일정을 계획하고 있나요?" required aria-required="true" aria-describedby="sm-err" autocomplete="off" enterkeyhint="done"></div>
          <div class="sm-f" role="group" aria-labelledby="sm-time-l">
            <div class="sm-row"><span class="sm-lab" id="sm-time-l">시간</span><span class="sm-tbds"><label class="sm-tbd"><input type="checkbox" name="endNextDay"${x.endNextDay ? " checked" : ""}><span>다음 날 종료</span></label><label class="sm-tbd"><input type="checkbox" name="tbd"${tbd0 ? " checked" : ""}><span>시간 미정</span></label></span></div>
            <div class="sm-times"><input class="sm-in" name="start" value="${esc(x.start)}" inputmode="numeric" maxlength="5" placeholder="09:00" aria-label="시작 시간 (24시간제)" autocomplete="off"><span aria-hidden="true">~</span><input class="sm-in" name="end" value="${esc(x.end)}" inputmode="numeric" maxlength="5" placeholder="11:30" aria-label="종료 시간 (24시간제, 선택)" autocomplete="off"></div>
          </div>
          <div class="sm-f sm-place"><label class="sm-lab" for="sm-place">장소</label><input class="sm-in" id="sm-place" name="place" maxlength="120" value="${esc(place0)}" placeholder="장소 검색 또는 직접 입력" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sm-sugg" autocomplete="off"><ul class="sm-sugg" id="sm-sugg" role="listbox" aria-label="장소 검색 결과" hidden></ul><p class="sm-note" data-sm-linked hidden></p></div>
          <div class="sm-f"><span class="sm-lab" id="sm-type-l">일정 유형</span><div class="sm-types" role="group" aria-labelledby="sm-type-l">${types.map(([k, l]) => `<button type="button" class="sm-type" data-sm-type="${k}" aria-pressed="${x.type === k}">${esc(l)}</button>`).join("")}</div></div>
          <div class="sm-f"><label class="sm-lab" for="sm-memo">메모</label><textarea class="sm-in sm-memo" id="sm-memo" name="memo" maxlength="4000" rows="2" placeholder="기억해 둘 내용이 있다면 적어주세요.">${esc(x.memo)}</textarea></div>
          <div class="sm-opts">
            ${isEdit && o.days ? `<label class="sm-opt"><span>날짜</span><select class="sm-in" name="date">${o.days.map(([v, l]) => opt(v, l, x.date)).join("")}</select></label>` : ""}
            ${inp("stayMin", "소요시간(분)", 'type="number" min="0" inputmode="numeric"')}
            ${inp("cost", "예상 비용(원)", 'type="number" min="0" inputmode="numeric"')}
            ${sel("priority", "방문 우선순위", [["", "없음"], ["high", "높음"], ["mid", "보통"], ["low", "낮음"]])}
            ${sel("fixed", "고정 · 유동", [["", "유동 일정"], ["1", "고정 일정"]])}
            ${has("bookings", "bookingId") ? sel("bookingId", "관련 예약", [["", "없음"], ...list("bookings").map((b) => [b.id, b.title || b.name || b.id])]) : ""}
            ${has("transport", "transportId", isRide) ? sel("transportId", "관련 교통편", [["", "없음"], ...list("transport").filter(isRide).map((t) => [t.id, `${o.md(t.date)} ${t.title || ""} ${t.from || ""} → ${t.to || ""}`])]) : ""}
            ${has("budget", "budgetId") ? sel("budgetId", "관련 경비", [["", "연결 안 함"], ...list("budget").map((b) => [b.id, `${b.category || ""} · ${b.title || ""}`])]) : ""}
            ${inp("link", "참고 링크", 'type="url" inputmode="url"')}
          </div>
        </div>
        ${foot}
      </form>`;
    document.body.appendChild(dlg);
    const $ = (s) => dlg.querySelector(s);
    const form = $("form"), el = form.elements, sugg = $(".sm-sugg"), box = $(".sm-body");
    let type = x.type || "";
    const endNext0 = !!x.endNextDay;

    // 지금 입력된 값 (바뀐 칸을 가려내는 기준)
    const read = () => {
      const v = { title: el.title.value.trim(), tbd: el.tbd.checked, start: el.start.value.trim(), end: el.end.value.trim(), place: el.place.value.trim(), link_: linked() ? `${pick.kind}:${pick.id}` : "", type, memo: el.memo.value.trim() };
      OPTS.forEach((k) => { v[k] = k === "endNextDay" ? el.endNextDay.checked : el[k] ? el[k].value.trim() : ""; });
      v.date = el.date ? el.date.value : "";
      return v;
    };
    const linked = () => !!(pick && pick.id && norm(el.place.value) && norm(el.place.value) === norm(pick.name));
    const first = read();
    const dirty = () => { const v = read(); return Object.keys(v).some((k) => v[k] !== first[k]); };
    const sh = shell(dlg, { dirty, back: o.back, focus: () => el.title, esc: () => { if (sugg.hidden) return false; closeSugg(); return true; } });
    const say = sh.say;

    /* ---------- 시간 칸 ---------- */
    const timeEls = [el.start, el.end];
    function paintTime() {
      timeEls.forEach((t) => { t.disabled = el.tbd.checked; });
    }
    const tidyStart = bindTime(el.start, "시작", sh, paintTime), tidyEnd = bindTime(el.end, "종료", sh, paintTime);

    /* ---------- 장소 자동완성 ---------- */
    let hits = [], hi = -1;
    function closeSugg() { sugg.hidden = true; hi = -1; el.place.setAttribute("aria-expanded", "false"); el.place.removeAttribute("aria-activedescendant"); }
    function paintLinked() {
      const n = $("[data-sm-linked]");
      n.hidden = !linked();
      if (linked()) n.textContent = pick.kind === "food" ? "맛집탐방에 등록된 곳과 연결돼요" : "등록된 여행장소와 연결돼요";
    }
    function suggest() {
      const q = norm(el.place.value);
      paintLinked();
      if (!q || linked()) return closeSugg();
      hits = pool().filter((p) => norm(p.name).includes(q) || norm(p.alt).includes(q))
        .sort((a, b) => a.near - b.near || (norm(a.name).startsWith(q) ? 0 : 1) - (norm(b.name).startsWith(q) ? 0 : 1)).slice(0, 7);
      if (!hits.length) return closeSugg();
      hi = -1;
      sugg.innerHTML = hits.map((p, i) => `<li role="option" id="sm-o${i}" aria-selected="false" data-sm-hit="${i}"><b>${esc(p.name)}</b><span>${esc([p.tag, p.sub].filter(Boolean).join(" · "))}</span></li>`).join("");
      sugg.hidden = false;
      el.place.setAttribute("aria-expanded", "true");
      const r = sugg.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 4;
    }
    function choose(p) {
      el.place.value = p.name;
      pick = p.kind === "text" ? (p.placeId ? { kind: "place", id: p.placeId, name: p.name } : { kind: "text", name: p.name, link: p.link }) : { kind: p.kind, id: p.id, name: p.name };
      if (p.link && !el.link.value.trim()) el.link.value = p.link; // 같은 숙소의 지도 · 참고 링크
      closeSugg(); paintLinked();
    }
    el.place.addEventListener("input", () => { if (link0 && norm(el.place.value) === norm(link0.name) && !linked()) pick = link0; suggest(); });
    el.place.addEventListener("focus", suggest);
    el.place.addEventListener("blur", () => setTimeout(closeSugg, 150));
    el.place.addEventListener("keydown", (e) => {
      if (sugg.hidden || e.isComposing) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        hi = (hi + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length;
        [...sugg.children].forEach((li, i) => li.setAttribute("aria-selected", i === hi));
        sugg.children[hi].scrollIntoView({ block: "nearest" });
        el.place.setAttribute("aria-activedescendant", "sm-o" + hi);
      } else if (e.key === "Enter" && hi >= 0) { e.preventDefault(); choose(hits[hi]); }
    });
    sugg.addEventListener("pointerdown", (e) => e.preventDefault()); // 입력 칸 포커스 유지
    sugg.addEventListener("click", (e) => { const li = e.target.closest("[data-sm-hit]"); if (li) choose(hits[Number(li.dataset.smHit)]); });

    /* ---------- 메모: 내용에 맞춰 늘어남 ---------- */
    const grow = () => { const m = el.memo; m.style.height = "auto"; m.style.height = `${Math.min(220, Math.max(72, m.scrollHeight + 2))}px`; };
    el.memo.addEventListener("input", grow);

    let warnedFixed = false, warnedGone = false;
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("[data-sm-type]");
      if (!b) return;
      type = type === b.dataset.smType ? "" : b.dataset.smType; // 다시 누르면 해제
      dlg.querySelectorAll("[data-sm-type]").forEach((n) => n.setAttribute("aria-pressed", n.dataset.smType === type));
    });
    form.addEventListener("change", (e) => {
      if (e.target === el.tbd) { if (el.tbd.checked) { timeEls.forEach((t) => t.setAttribute("aria-invalid", "false")); if (sh.timeErr()) say(""); } else el.start.disabled = false; }
      paintTime();
      if (e.target === el.tbd && !el.tbd.checked) el.start.focus();
    });

    /* ---------- 저장 ---------- */
    const fail = (msg, node, time) => { say(msg, time); if (node) node.focus(); };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!sh.canSave()) return;
      closeSugg();
      say("");
      if (!el.title.value.trim()) return fail("일정명을 적어 주세요.", el.title);
      let s = "", en = "";
      if (!el.tbd.checked) {
        s = tidyStart(); if (s === null) return el.start.focus();
        en = tidyEnd(); if (en === null) return el.end.focus();
      }
      const v = read();
      v.start = s; v.end = en;
      const ch = (k) => v[k] !== first[k];
      const timeCh = ch("start") || ch("end") || ch("tbd") || ch("endNextDay");
      if (timeCh && en && !s) return fail("시작 시간도 적어 주세요.", el.start, true);
      if (timeCh && s && en && mins(en) < mins(s) && !v.endNextDay) return fail("종료 시간이 시작 시간보다 빨라요. 다음 날 끝나면 「다음 날 종료」를 켜 주세요.", el.endNextDay, true);
      if (ch("stayMin") && v.stayMin !== "" && !(Number(v.stayMin) >= 0)) return fail("소요시간을 확인해 주세요.", el.stayMin);
      if (ch("cost") && v.cost !== "" && !(Number(v.cost) >= 0)) return fail("예상 비용을 확인해 주세요.", el.cost);
      if (ch("link") && v.link && !/^https?:\/\//i.test(v.link)) return fail("참고 링크는 http 로 시작하는 주소로 적어 주세요.", el.link);
      if (isEdit && o.item.fixed && (ch("start") || ch("end") || ch("tbd") || ch("date")) && !warnedFixed) { warnedFixed = true; return fail("고정 일정의 날짜나 시간이 바뀌어요. 맞으면 「저장」을 한 번 더 눌러 주세요."); }
      const now = isEdit ? T().get(o.trip, "schedule", o.item.id) : null;
      if (isEdit && !now && !warnedGone) { warnedGone = true; return fail("다른 기기에서 지워진 일정이에요. 「저장」을 한 번 더 누르면 다시 만들어요."); }

      // 바뀐 칸만
      const patch = {};
      if (!isEdit || ch("title")) patch.title = v.title;
      if (!isEdit || ch("type")) patch.type = v.type;
      if (!isEdit || ch("memo")) patch.memo = v.memo;
      if (!isEdit || timeCh) {
        patch.start = s; patch.end = en;
        patch.tbd = !s && !en; // 시간을 비워 두어도 「시간 미정」
      }
      OPTS.forEach((k) => {
        if (!el[k] || (isEdit && !ch(k))) return;
        patch[k] = k === "fixed" ? v.fixed === "1" : k === "stayMin" || k === "cost" ? (v[k] === "" ? null : Number(v[k])) : v[k];
      });
      // 시작 · 종료 · 체류 시간을 서로 맞춤 (종료 시간이 기준)
      if (s && en && (!isEdit || timeCh || ch("stayMin"))) patch.stayMin = mins(en) + (v.endNextDay ? 1440 : 0) - mins(s);
      else if (s && !en && Number(v.stayMin) > 0 && (!isEdit || ch("stayMin"))) {
        const t = mins(s) + Number(v.stayMin);
        patch.end = `${String(Math.floor((t % 1440) / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
        patch.endNextDay = t >= 1440;
      } else if (isEdit && ch("end") && !en && !v.tbd && !ch("stayMin")) patch.stayMin = null; // 종료 시간을 지움 → 거기서 계산한 체류 시간도
      if (!en && endNext0 && isEdit && ch("end") && !v.tbd) patch.endNextDay = false;
      // 장소: 고른 곳은 id 로 연결, 글자를 고치면 직접 입력
      if (!isEdit || ch("place") || ch("link_")) {
        patch.place = v.place;
        patch.placeId = linked() && pick.kind === "place" ? pick.id : "";
        patch.foodId = linked() && pick.kind === "food" ? pick.id : "";
        if (!isEdit && !patch.foodId) delete patch.foodId;
      }
      const base = now || (o.item ? { ...o.item } : { ...(o.preset || {}) });
      const next = { ...base, ...patch, date: base.date && isEdit ? base.date : o.date };
      if (el.date && ch("date")) { // 다른 날짜로 옮기면 그날 맨 뒤 순서로
        next.date = v.date;
        next.order = T().items(o.trip, "schedule").filter((y) => y.date === v.date).reduce((n, y) => Math.max(n, y.order || 0), 0) + 1;
      }
      if (next.source === "sheet") next.source = "sheet-edited"; // 시트에서 온 일정을 고치면 「시트 자료 해제」 때 지우지 않음

      sh.saving(true);
      try {
        T().put(o.trip, "schedule", next);
      } catch (ex) { // 저장하지 못하면 모달과 입력 내용을 그대로
        sh.saving(false);
        return fail(ex.message || "저장하지 못했어요. 다시 눌러 주세요.");
      }
      JJ.toast(isEdit ? "일정을 고쳤어요." : "일정을 추가했어요.");
      sh.shut();
    });

    // 처음 화면
    sh.show();
    paintTime(); paintLinked(); grow();
    el.title.focus({ preventScroll: true });
    el.title.setSelectionRange(el.title.value.length, el.title.value.length);
  }

  return { open, parseTime, kit: { shell, bindTime, parseTime, mins, foot, busy: () => !!cur } };
})();
