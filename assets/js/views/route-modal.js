/**
 * 여행 계획 › 일정관리 › 이동경로 및 방법 — 이동경로 추가 · 수정 모달 (2026-11-29)
 * JJ.routeModal.open({ trip, item, date, label, evs, back })
 *   item : 고칠 이동경로 (없으면 새로)   date : 화면에서 고른 날짜   label : 「2027. 5. 18.(화) · 5일차 · 교토」
 *   evs  : 연결할 수 있는 그날의 이동 일정 [{ id, title, s, e(분, 다음 날이면 +1440), place, from, to, fixed }]
 *
 * 데이터 (기존 transport 항목에 kind "move" — 서버 변경 없음)
 *   { kind: "move", date, scheduleId, placeAt("from"|"to"|""), from, to, depTime, arrTime, mode, modeText, detail, cost, link, memo }
 *   - scheduleId 로 일정과 연결하면 시간 · 날짜 · 장소(placeAt 쪽)는 일정에만 저장 → 두 화면이 같은 값을 읽고, 여기서 고치면 일정이 바뀜
 *   - 이동수단 · 방법 · 비용 · 메모는 이동경로에만. link 는 입력 칸을 없앴고(사용자 요청 2026-11-29) 이미 저장된 값은 그대로 두고 상세에만 보임
 *   - 수정은 바꾼 칸만 최신 자료 위에 덮어씀
 */
window.JJ = window.JJ || {};

JJ.routeModal = (function () {
  const T = () => JJ.travel;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const MODES = [["walk", "도보"], ["car", "자동차"], ["taxi", "택시"], ["bus", "버스"], ["metro", "지하철"], ["train", "기차"], ["flight", "항공편"], ["ship", "선박"], ["etc", "기타"]];
  // 이동수단 버튼의 작은 선 아이콘 (24×24)
  const ICON = {
    walk: '<circle cx="13" cy="4.5" r="1.7"/><path d="M9 21l2.2-6.2L9 12.5l1-5 3.2 1 2 2.6 2.6.9M11.2 14.8L14.5 17l1 4M10 7.5L7 9.3 6.2 12"/>',
    car: '<path d="M4 15.5v-3l2-5h12l2 5v3zM4 12.5h16M6 15.5V18M18 15.5V18"/><path d="M7.5 14h.01M16.5 14h.01"/>',
    taxi: '<path d="M4 16v-3l2-4.5h12l2 4.5v3zM4 13h16M6 16v2.5M18 16v2.5M10 8.5V5.5h4v3"/><path d="M7.5 14.5h.01M16.5 14.5h.01"/>',
    bus: '<rect x="5" y="4" width="14" height="14" rx="2"/><path d="M5 11h14M12 4v7M7.5 18v2M16.5 18v2M8 14.8h.01M16 14.8h.01"/>',
    metro: '<rect x="6" y="3.5" width="12" height="13" rx="3.5"/><path d="M6 10.5h12M9 16.5L6.5 20.5M15 16.5l2.5 4M9.3 13.5h.01M14.7 13.5h.01"/>',
    train: '<path d="M7 4h7c3.3 0 5 5.5 5 9v1.5a2 2 0 0 1-2 2H5M5 4h2M5 10.5h13.4M12 4v6.5M4 20h16"/>',
    flight: '<path d="M12 3c.9 0 1.4 1 1.4 2.4V10l7.1 4.2v1.8l-7.1-2v4l2.1 1.6V21L12 20l-3.5 1v-1.4l2.1-1.6v-4l-7.1 2v-1.8L10.600 10V5.400C10.600 4 11.100 3 12 3z"/>',
    ship: '<path d="M4 13.500l8-2.500 8 2.500-2 5H6zM7 12.500V7.500h10v5M12 7.500V4.500M3.500 21c1.500 0 1.500-1 3-1s1.500 1 3 1 1.500-1 3-1 1.500 1 3 1 1.500-1 3-1 1.500 1 2.500 1"/>',
    etc: '<path d="M5 19l.8-3.600L15.500 5.700l2.800 2.800-9.700 9.700zM13.500 7.700l2.800 2.800"/>',
  };
  const icon = (k) => `<svg class="rm-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const modeLabel = (r) => (r.mode === "etc" ? r.modeText || "기타" : (MODES.find(([k]) => k === r.mode) || ["", ""])[1]);
  const hhmm = (n) => (n == null ? "" : `${String(Math.floor((n % 1440) / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`);
  const dur = (n) => (n >= 60 ? `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ""}` : `${n}분`);

  function open(o) {
    const kit = JJ.schedModal.kit, mins = kit.mins;
    if (kit.busy()) return;
    const x = o.item || {}, isEdit = !!x.id;
    const evOf = (id) => o.evs.find((e) => e.id === id) || null;
    let ev = x.scheduleId ? evOf(x.scheduleId) : null;
    let at = ev && ev.place ? x.placeAt || "" : ""; // 일정의 장소가 출발지인지 도착지인지
    const val0 = { from: at === "from" ? ev.place : x.from || "", to: at === "to" ? ev.place : x.to || "", dep: ev ? hhmm(ev.s) : x.depTime || "", arr: ev ? hhmm(ev.e) : x.arrTime || "" };

    const dlg = document.createElement("dialog");
    dlg.className = "sm";
    dlg.setAttribute("aria-labelledby", "rm-t");
    const fld = (name, label, val, attrs) => `<div class="sm-f"><label class="sm-lab" for="rm-${name}">${label}</label><input class="sm-in" id="rm-${name}" name="${name}" value="${esc(val)}" autocomplete="off" ${attrs || ""}></div>`;
    dlg.innerHTML = `
      <form class="sm-box" novalidate>
        <header class="sm-head">
          <div><h2 class="sm-title" id="rm-t">${isEdit ? "이동경로 수정" : "이동경로 추가"}</h2><p class="sm-date">${esc(o.label)}</p></div>
          <button class="sm-x" type="button" data-sm-close>닫기</button>
        </header>
        <div class="sm-body">
          ${o.evs.length ? `<div class="sm-f"><label class="sm-lab" for="rm-ev">이동 일정 연결</label><select class="sm-in" id="rm-ev" name="scheduleId"><option value="">연결하지 않고 따로 등록</option>${o.evs.map((e) => `<option value="${esc(e.id)}"${ev && ev.id === e.id ? " selected" : ""}>${esc(e.title)}</option>`).join("")}</select>
            <div class="rm-at" data-rm-at hidden><span data-rm-at-t></span><span class="rm-at__b" role="group" aria-label="일정의 장소를 어디로">${[["from", "출발지"], ["to", "도착지"], ["", "사용 안 함"]].map(([k, l]) => `<button type="button" class="sm-type" data-rm-at-set="${k}">${l}</button>`).join("")}</span></div></div>` : ""}
          <div class="rm-two">${fld("from", "출발지", val0.from, 'maxlength="120" required aria-required="true"')}${fld("to", "도착지", val0.to, 'maxlength="120" required aria-required="true"')}</div>
          <div class="sm-f" role="group" aria-labelledby="rm-time-l">
            <span class="sm-lab" id="rm-time-l">출발 · 도착 시간</span>
            <div class="sm-times"><input class="sm-in" name="dep" value="${esc(val0.dep)}" inputmode="numeric" maxlength="5" placeholder="09:00" aria-label="출발 시간 (24시간제)" autocomplete="off"><span aria-hidden="true">~</span><input class="sm-in" name="arr" value="${esc(val0.arr)}" inputmode="numeric" maxlength="5" placeholder="10:00" aria-label="도착 시간 (24시간제)" autocomplete="off"></div>
            <p class="rm-dur" data-rm-dur aria-live="polite" hidden></p>
          </div>
          <div class="sm-f"><span class="sm-lab" id="rm-mode-l">이동수단</span><div class="sm-types rm-modes" role="group" aria-labelledby="rm-mode-l">${MODES.map(([k, l]) => `<button type="button" class="sm-type" data-rm-mode="${k}" aria-pressed="${x.mode === k}">${icon(k)}<span>${l}</span></button>`).join("")}<input class="sm-in rm-etc" name="modeText" maxlength="30" value="${esc(x.modeText)}" placeholder="이동수단 직접 입력" aria-label="이동수단 직접 입력" autocomplete="off"${x.mode === "etc" ? "" : " hidden"}></div></div>
          <div class="sm-f"><label class="sm-lab" for="rm-detail">이동 방법</label><textarea class="sm-in sm-memo" id="rm-detail" name="detail" maxlength="3000" rows="2" placeholder="노선, 탑승 위치, 환승 방법">${esc(x.detail)}</textarea></div>
          ${fld("cost", "이동 비용(원)", x.cost, 'type="number" min="0" inputmode="numeric"')}
          <div class="sm-f"><label class="sm-lab" for="rm-memo">메모</label><textarea class="sm-in sm-memo" id="rm-memo" name="memo" maxlength="3000" rows="2">${esc(x.memo)}</textarea></div>
        </div>
        ${kit.foot}
      </form>`;
    document.body.appendChild(dlg);
    const $ = (s) => dlg.querySelector(s);
    const form = $("form"), el = form.elements;
    let mode = x.mode || "";
    const read = () => ({ scheduleId: ev ? ev.id : "", at, from: el.from.value.trim(), to: el.to.value.trim(), dep: el.dep.value.trim(), arr: el.arr.value.trim(), mode, modeText: mode === "etc" ? el.modeText.value.trim() : "", detail: el.detail.value.trim(), cost: el.cost.value.trim(), memo: el.memo.value.trim() });
    const first = read();
    const sh = kit.shell(dlg, { dirty: () => { const v = read(); return Object.keys(v).some((k) => v[k] !== first[k]); }, back: o.back, focus: () => el.from });

    /* ---------- 시간 · 소요시간 ---------- */
    function paintDur() {
      const a = kit.parseTime(el.dep.value), b = kit.parseTime(el.arr.value), n = $("[data-rm-dur]");
      const on = !!(a && b && a !== b), over = on && mins(b) < mins(a);
      if (on) n.textContent = `소요시간 ${dur(mins(b) - mins(a) + (over ? 1440 : 0))}${over ? " · 다음 날 도착" : ""}`;
      if (n.hidden !== on) return;
      if (dlg.open && JJ.motion) JJ.motion.resize(n.parentElement, () => { n.hidden = !on; }); else n.hidden = !on;
    }
    const tidyDep = kit.bindTime(el.dep, "출발", sh, paintDur), tidyArr = kit.bindTime(el.arr, "도착", sh, paintDur);

    /* ---------- 일정 연결 ---------- */
    function paintAt() {
      const box = $("[data-rm-at]");
      if (!box) return;
      box.hidden = !(ev && ev.place);
      if (box.hidden) return;
      $("[data-rm-at-t]").textContent = `일정 장소 「${ev.place}」`;
      box.querySelectorAll("[data-rm-at-set]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.rmAtSet === at));
    }
    function setAt(k) {
      if (!ev || !ev.place) return;
      if (at && at !== k && el[at].value.trim() === ev.place) el[at].value = ""; // 다른 쪽으로 옮길 때 앞의 자동 입력은 비움
      at = k;
      if (k) el[k].value = ev.place;
      paintAt();
    }
    if (el.scheduleId) el.scheduleId.addEventListener("change", () => {
      const prev = ev;
      ev = evOf(el.scheduleId.value);
      if (ev && prev && prev.place && at && el[at].value.trim() === prev.place) el[at].value = "";
      at = "";
      if (ev) {
        el.dep.value = hhmm(ev.s); el.arr.value = hhmm(ev.e);
        if (ev.from && !el.from.value.trim()) el.from.value = ev.from; // 연결된 교통편의 출발 · 도착지
        if (ev.to && !el.to.value.trim()) el.to.value = ev.to;
        if (ev.place) setAt(!el.to.value.trim() ? "to" : !el.from.value.trim() ? "from" : el.to.value.trim() === ev.place ? "to" : el.from.value.trim() === ev.place ? "from" : "");
      }
      paintAt(); paintDur();
    });

    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.rmAtSet != null) return setAt(b.dataset.rmAtSet);
      if (b.dataset.rmMode) {
        mode = mode === b.dataset.rmMode ? "" : b.dataset.rmMode; // 다시 누르면 해제
        dlg.querySelectorAll("[data-rm-mode]").forEach((n) => n.setAttribute("aria-pressed", n.dataset.rmMode === mode));
        el.modeText.hidden = mode !== "etc"; // 「기타」는 같은 줄 옆 칸에 바로 적음
        if (mode === "etc") el.modeText.focus();
      }
    });
    const grow = (m) => { m.style.height = "auto"; m.style.height = `${Math.min(220, Math.max(72, m.scrollHeight + 2))}px`; };
    [el.detail, el.memo].forEach((m) => m.addEventListener("input", () => grow(m)));

    /* ---------- 저장 ---------- */
    let warnedFixed = false, warnedGone = false;
    const fail = (msg, node, time) => { sh.say(msg, time); if (node) node.focus(); };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!sh.canSave()) return;
      sh.say("");
      if (!el.from.value.trim()) return fail("출발지를 적어 주세요.", el.from);
      if (!el.to.value.trim()) return fail("도착지를 적어 주세요.", el.to);
      const s = tidyDep(); if (s === null) return el.dep.focus();
      const a = tidyArr(); if (a === null) return el.arr.focus();
      if (a && !s) return fail("출발 시간도 적어 주세요.", el.dep, true);
      const v = read();
      v.dep = s; v.arr = a;
      if (v.cost !== "" && !(Number(v.cost) >= 0)) return fail("이동 비용을 확인해 주세요.", el.cost);
      const ch = (k) => v[k] !== first[k];
      const now = isEdit ? T().get(o.trip, "transport", x.id) : null;
      if (isEdit && !now && !warnedGone) { warnedGone = true; return fail("다른 기기에서 지워진 이동경로예요. 「저장」을 한 번 더 누르면 다시 만들어요."); }

      const ops = [];
      const row = ev ? T().get(o.trip, "schedule", ev.id) : null;
      if (ev && !row) return fail("연결한 일정이 지워졌어요. 다른 일정을 고르거나 연결을 풀어 주세요.", el.scheduleId);
      // 연결된 일정과 함께 쓰는 값: 시간 · 장소 → 일정에 저장
      if (row) {
        const p = {};
        if (s !== hhmm(ev.s) || a !== hhmm(ev.e)) {
          const over = !!(s && a && mins(a) < mins(s));
          Object.assign(p, { start: s, end: a, tbd: !s && !a, endNextDay: over, stayMin: s && a ? mins(a) - mins(s) + (over ? 1440 : 0) : null });
          if (row.fixed && !warnedFixed) { warnedFixed = true; return fail("연결된 일정이 고정 일정이에요. 시간이 바뀌어도 맞으면 「저장」을 한 번 더 눌러 주세요."); }
        }
        if (at && v[at] !== ev.place) Object.assign(p, { place: v[at], placeId: "", foodId: "" });
        if (Object.keys(p).length) ops.push({ coll: "schedule", item: { ...row, ...p, ...(row.source === "sheet" ? { source: "sheet-edited" } : {}) } });
      }
      const next = { ...(now || x), kind: "move" };
      if (!isEdit || ch("scheduleId")) next.scheduleId = v.scheduleId;
      next.placeAt = row ? at : "";
      next.date = row ? row.date : isEdit ? (now || x).date || o.date : o.date;
      ["from", "to"].forEach((k) => { if (row && at === k) next[k] = ""; else if (!isEdit || ch(k) || ch("at") || ch("scheduleId")) next[k] = v[k]; });
      if (row) { next.depTime = ""; next.arrTime = ""; } else if (!isEdit || ch("dep") || ch("arr") || ch("scheduleId")) { next.depTime = s; next.arrTime = a; }
      ["mode", "modeText", "detail", "memo"].forEach((k) => { if (!isEdit || ch(k)) next[k] = v[k]; });
      if (!isEdit || ch("cost")) next.cost = v.cost === "" ? null : Number(v.cost);
      if (next.source === "sheet") next.source = "sheet-edited";

      sh.saving(true);
      try {
        if (!next.id) next.id = T().newId("tr");
        if (next.order == null) next.order = T().items(o.trip, "transport").reduce((m, t) => Math.max(m, t.order || 0), 0) + 1;
        T().bulk(o.trip, [...ops, { coll: "transport", item: next }]); // 일정과 이동경로를 한 번에
      } catch (er) {
        sh.saving(false);
        return fail(er.message || "저장하지 못했어요. 다시 눌러 주세요.");
      }
      JJ.toast(isEdit ? "이동경로를 고쳤어요." : "이동경로를 추가했어요.");
      sh.shut();
    });

    sh.show();
    paintAt(); paintDur(); grow(el.detail); grow(el.memo);
    el.from.focus({ preventScroll: true });
  }

  return { open, modeLabel };
})();
