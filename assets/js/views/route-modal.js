/**
 * 여행 계획 › 일정관리 › 이동경로 및 방법 — 이동경로 추가 · 수정 모달 (2026-11-29)
 * JJ.routeModal.open({ trip, item, date, label, evs, back })
 *   item : 고칠 이동경로 (없으면 새로)   date : 화면에서 고른 날짜   label : 「2027. 5. 18.(화) · 5일차 · 교토」
 *   evs  : 연결할 수 있는 그날의 이동 일정 [{ id, title, s, e(분, 다음 날이면 +1440), place, from, to, own(출발 · 도착지를 일정이 갖고 있음), fixed }]
 *
 * 데이터 (기존 transport 항목에 kind "move" — 서버 변경 없음)
 *   { kind: "move", date, scheduleId, placeAt("from"|"to"|""), from, to, depTime, arrTime, mode, modeText, detail, cost, link, memo }
 *   - scheduleId 로 일정과 연결하면 시간 · 날짜 · 출발지 · 도착지는 일정에만 저장 (예전 자료는 placeAt 쪽만) → 두 화면이 같은 값을 읽고, 여기서 고치면 일정이 바뀜
 *   - 이동수단 · 방법 · 노선/환승(line) · 비용 · 링크 · 메모는 이동경로에만
 *   - 수정은 바꾼 칸만 최신 자료 위에 덮어씀
 */
window.JJ = window.JJ || {};

JJ.routeModal = (function () {
  const T = () => JJ.travel;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const MODES = [["walk", "도보"], ["car", "자동차"], ["taxi", "택시"], ["bus", "버스"], ["metro", "지하철"], ["train", "기차"], ["flight", "항공편"], ["ship", "선박"], ["etc", "기타"]];
  const modeLabel = (r) => (r.mode === "etc" ? r.modeText || "기타" : (MODES.find(([k]) => k === r.mode) || ["", ""])[1]);
  const hhmm = (n) => (n == null ? "" : `${String(Math.floor((n % 1440) / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`);
  const dur = (n) => (n >= 60 ? `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ""}` : `${n}분`);

  function open(o) {
    const kit = JJ.schedModal.kit, mins = kit.mins;
    if (kit.busy()) return;
    const x = o.item || {}, isEdit = !!x.id;
    const evOf = (id) => o.evs.find((e) => e.id === id) || null;
    let ev = x.scheduleId ? evOf(x.scheduleId) : null;
    let at = ev && ev.place && !ev.own ? x.placeAt || "" : ""; // 일정의 장소가 출발지인지 도착지인지
    const val0 = { from: ev && ev.own ? ev.from : at === "from" ? ev.place : x.from || "", to: ev && ev.own ? ev.to : at === "to" ? ev.place : x.to || "", dep: ev ? hhmm(ev.s) : x.depTime || "", arr: ev ? hhmm(ev.e) : x.arrTime || "" };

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
          <div class="sm-f"><span class="sm-lab" id="rm-mode-l">이동수단</span><div class="sm-types rm-modes" role="group" aria-labelledby="rm-mode-l">${MODES.map(([k, l]) => `<button type="button" class="sm-type" data-rm-mode="${k}" aria-pressed="${x.mode === k}">${l}</button>`).join("")}<input class="sm-in rm-etc" name="modeText" maxlength="30" value="${esc(x.modeText)}" placeholder="이동수단 직접 입력" aria-label="이동수단 직접 입력" autocomplete="off"${x.mode === "etc" ? "" : " hidden"}></div></div>
          <div class="sm-f"><label class="sm-lab" for="rm-detail">이동 방법</label><textarea class="sm-in sm-memo" id="rm-detail" name="detail" maxlength="3000" rows="2" placeholder="탑승 위치, 이동 순서">${esc(x.detail)}</textarea></div>
          ${fld("line", "노선 및 환승 정보", x.line, 'maxlength="300"')}
          ${fld("cost", "이동 비용(원)", x.cost, 'type="number" min="0" inputmode="numeric"')}
          ${fld("link", "참고 링크", x.link, 'type="url" inputmode="url" maxlength="600"')}
          <div class="sm-f"><label class="sm-lab" for="rm-memo">메모</label><textarea class="sm-in sm-memo" id="rm-memo" name="memo" maxlength="3000" rows="2">${esc(x.memo)}</textarea></div>
        </div>
        ${kit.foot}
      </form>`;
    document.body.appendChild(dlg);
    const $ = (s) => dlg.querySelector(s);
    const form = $("form"), el = form.elements;
    let mode = x.mode || "";
    const read = () => ({ scheduleId: ev ? ev.id : "", at, from: el.from.value.trim(), to: el.to.value.trim(), dep: el.dep.value.trim(), arr: el.arr.value.trim(), mode, modeText: mode === "etc" ? el.modeText.value.trim() : "", detail: el.detail.value.trim(), line: el.line.value.trim(), link: el.link.value.trim(), cost: el.cost.value.trim(), memo: el.memo.value.trim() });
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
      box.hidden = !(ev && ev.place && !ev.own);
      if (box.hidden) return;
      $("[data-rm-at-t]").textContent = `일정 장소 「${ev.place}」`;
      box.querySelectorAll("[data-rm-at-set]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.rmAtSet === at));
    }
    function setAt(k) {
      if (!ev || !ev.place || ev.own) return;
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
        if (ev.own) { el.from.value = ev.from; el.to.value = ev.to; } else if (ev.place) setAt(!el.to.value.trim() ? "to" : !el.from.value.trim() ? "from" : el.to.value.trim() === ev.place ? "to" : el.from.value.trim() === ev.place ? "from" : "");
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
      if (ch("link") && v.link && !/^https?:\/\//i.test(v.link)) return fail("참고 링크는 http 로 시작하는 주소로 적어 주세요.", el.link);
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
        if (row.type === "transit") { // 이동 일정: 출발지 · 도착지를 일정에 저장
          if (row.from !== v.from) p.from = v.from;
          if (row.to !== v.to) p.to = v.to;
          if (row.routeOff) p.routeOff = false;
        } else if (at && v[at] !== ev.place) Object.assign(p, { place: v[at], placeId: "", foodId: "" });
        if (Object.keys(p).length) ops.push({ coll: "schedule", item: { ...row, ...p, ...(row.source === "sheet" ? { source: "sheet-edited" } : {}) } });
      }
      const next = { ...(now || x), kind: "move" };
      if (!isEdit || ch("scheduleId")) next.scheduleId = v.scheduleId;
      const own = !!row && row.type === "transit";
      next.placeAt = row && !own ? at : "";
      next.date = row ? row.date : isEdit ? (now || x).date || o.date : o.date;
      ["from", "to"].forEach((k) => { if (own || (row && at === k)) next[k] = ""; else if (!isEdit || ch(k) || ch("at") || ch("scheduleId")) next[k] = v[k]; });
      if (row) { next.depTime = ""; next.arrTime = ""; } else if (!isEdit || ch("dep") || ch("arr") || ch("scheduleId")) { next.depTime = s; next.arrTime = a; }
      ["mode", "modeText", "detail", "line", "link", "memo"].forEach((k) => { if (!isEdit || ch(k)) next[k] = v[k]; });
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
