/**
 * 일정 — 두 사람이 함께 등록하고 보는 일정
 * 주소: #schedule  /  #schedule---view-week---at-2026-12-01  (view: month(기본)|week, at: 기준 날짜)
 *       #schedule---view-month---at-2026-12-01---day-2026-12-03  (day: 월간에서 고른 날 → 아래에 세부 일정)
 * 날짜를 선택하면 상세 패널을 갱신하고, 별도 버튼으로 일정을 등록한다.
 */
JJ.views.schedule = {
  title: "일정",
  nav: "schedule",

  syncText(state) {
    const i = JJ.icon("info");
    switch (state) {
      case "drive":       return `<span class="sync-note__dot is-ok"></span>구글 드라이브에 저장돼요. 두 사람이 같은 일정을 함께 봅니다.`;
      case "unsupported": return `${i}<span>지금은 <strong>이 기기에만</strong> 저장돼요. 함께 보려면 드라이브 서버(Apps Script)를 새 버전으로 업데이트해야 해요.</span>`;
      case "error":       return `${i}<span>드라이브에 저장하지 못했어요. 이 기기에는 저장되어 있어요.</span>`;
      default:            return `${i}<span>미리보기 모드예요. 예시 일정이 보이고, 이 브라우저에만 저장돼요.</span>`;
    }
  },

  link(view, at, day) { return `#/schedule?view=${view}&at=${at}${day ? `&day=${day}` : ""}`; },

  whoTag(e) {
    return `<span class="who who--${JJ.esc(e.who || "both")}">${JJ.esc(JJ.events.whoLabel(e.who))}</span>`;
  },


  eventCard(e) {
    const { esc } = JJ;
    const range = e.end && e.end !== e.date ? JJ.date.monthDay(e.date) + " – " + JJ.date.monthDay(e.end) : "";
    return `<li><button class="agenda-event" type="button" data-event="${esc(e.id)}">
      <strong>${esc(e.title)}</strong>
      <span class="agenda-event__meta">${this.whoTag(e)} <span>${esc(JJ.events.timeLabel(e))}</span></span>
      ${range ? `<span>${esc(range)}</span>` : ""}
      ${e.place ? `<span>${esc(e.place)}</span>` : ""}
      ${e.memo ? `<span class="agenda-event__memo">${esc(e.memo)}</span>` : ""}
      ${e.createdBy ? `<span>등록 · ${esc(e.createdBy)}</span>` : ""}
    </button></li>`;
  },

  form() {
    const { icon } = JJ;
    const L = JJ.events.LIMITS;
    const p = JJ.config.people;
    return `
      <dialog class="agenda-dialog" data-editor aria-labelledby="sched-form-title">
      <form class="sched-form" data-form novalidate aria-labelledby="sched-form-title">
        <div class="sched-form__head">
          <h2 class="sched-form__title" id="sched-form-title" data-form-title>새 일정</h2>
          <button class="icon-btn" type="button" data-form-close aria-label="닫기">${icon("close")}</button>
        </div>
        <div class="field">
          <label class="field__label" for="ev-title"><span>일정<span class="req" aria-hidden="true">*</span></span><span class="field__hint">${L.title}자 이내</span></label>
          <input class="input input--pill" id="ev-title" name="title" type="text" maxlength="${L.title}" placeholder="예) 저녁 데이트" autocomplete="off">
        </div>
        <div class="field-row">
          <div class="field">
            <label class="field__label" for="ev-date"><span>날짜<span class="req" aria-hidden="true">*</span></span></label>
            <input class="input input--pill" id="ev-date" name="date" type="date">
          </div>
          <div class="field">
            <label class="field__label" for="ev-end">끝나는 날 <span class="field__hint">여러 날일 때</span></label>
            <input class="input input--pill" id="ev-end" name="end" type="date">
          </div>
        </div>
        <label class="switch">
          <input type="checkbox" name="allDay" role="switch">
          <span class="switch__track" aria-hidden="true"></span>
          <span>종일</span>
        </label>
        <div class="field-row" data-times>
          <div class="field">
            <label class="field__label" for="ev-time">시작 시간</label>
            <input class="input input--pill" id="ev-time" name="time" type="time">
          </div>
          <div class="field">
            <label class="field__label" for="ev-endtime">끝 시간</label>
            <input class="input input--pill" id="ev-endtime" name="endTime" type="time">
          </div>
        </div>
        <fieldset class="field fieldset">
          <legend class="field__label">누구의 일정</legend>
          <div class="seg" role="radiogroup">
            <label class="seg__item"><input type="radio" name="who" value="both" checked><span>함께</span></label>
            <label class="seg__item"><input type="radio" name="who" value="p1"><span>${JJ.esc(p[0])}</span></label>
            <label class="seg__item"><input type="radio" name="who" value="p2"><span>${JJ.esc(p[1])}</span></label>
          </div>
        </fieldset>
        <div class="field">
          <label class="field__label" for="ev-place">장소</label>
          <div class="input-icon">${icon("pin")}<input class="input input--pill" id="ev-place" name="place" type="text" maxlength="${L.place}" placeholder="예) 성수동" autocomplete="off"></div>
        </div>
        <div class="field">
          <label class="field__label" for="ev-memo">메모</label>
          <textarea class="textarea textarea--sm" id="ev-memo" name="memo" maxlength="${L.memo}" placeholder="예약 정보, 준비할 것…"></textarea>
        </div>
        <label data-maji-category hidden>마지 일정 분류<select name="petCategory"><option value="">선택</option>${["병원 방문","예방접종","건강검진","용품 교체","생일","기타"].map(v=>`<option>${v}</option>`).join("")}</select></label>
        <p class="field__error" data-error role="alert"></p>
        <div class="sched-form__actions">
          <button class="btn btn--secondary" type="button" data-form-close>취소</button>
          <button class="btn btn--primary" type="submit">저장 ${icon("arrow")}</button>
        </div>
      </form></dialog>`;
  },


  renderWeek(at, day) {
    const { events: E, esc, date } = JJ;
    const start = E.weekStart(at);
    return `<ol class="week agenda-week">${Array.from({ length: 7 }, (_, i) => {
      const d = E.addDays(start, i);
      const events = E.onDay(d);
      const allDay = events.filter((e) => !e.time);
      const timed = events.filter((e) => e.time).sort((a, b) => a.time.localeCompare(b.time));
      const group = (items) => `<ul class="agenda-week__events">${items.map((e) =>
        `<li>${e.time ? `<time>${esc(E.timeLabel(e))}</time>` : ""}${esc(e.title)}</li>`
      ).join("")}</ul>`;
      return `<li class="agenda-week__day${d === day ? " is-selected" : ""}${d === JJ.anniv.todayISO() ? " is-today" : ""}">
        <a class="agenda-week__date" data-day="${d}" href="${this.link("week", at, d)}"${d === day ? ' aria-current="date"' : ""}>${date.monthDay(d)} <span>${["월","화","수","목","금","토","일"][i]}</span></a>
        <div class="agenda-week__summary">
          ${allDay.length ? `<div><span class="agenda-week__label">종일</span>${group(allDay)}</div>` : ""}
          ${timed.length ? group(timed) : ""}
          ${events.length ? "" : '<span class="day__empty">일정 없음</span>'}
        </div>
      </li>`;
    }).join("")}</ol>`;
  },

  renderDay(day) {
    const { events: E, icon } = JJ;
    const evs = E.onDay(day);
    const [y, m, d] = day.split("-").map(Number);
    const wd = ["월", "화", "수", "목", "금", "토", "일"][E.weekday(day)];
    return `<section class="day-detail agenda-panel" data-day-detail aria-labelledby="day-detail-title">
      <div class="agenda-panel__heading">
        <p class="overline">${y}년 ${m}월</p>
        <h2 class="day-detail__title" id="day-detail-title">${m}월 ${d}일 <span>${wd}요일</span></h2>
        <p class="day-detail__count">일정 ${evs.length}개</p>
      </div>
      ${evs.length ? `<ul class="agenda-list" aria-label="선택한 날짜의 일정">${evs.map((e) => this.eventCard(e)).join("")}</ul>` : '<p class="agenda-empty">아직 등록된 일정이 없어요.</p>'}
      <button class="btn editorial-button" type="button" data-add="${day}">${icon("plus")} 이 날짜에 일정 추가</button>
    </section>`;
  },

  renderMonth(at, day) {
    const E = JJ.events;
    const [y, m] = at.split("-").map(Number);
    const first = `${y}-${String(m).padStart(2, "0")}-01`;
    const gridStart = E.weekStart(first);
    const today = JJ.anniv.todayISO();
    const cells = Array.from({ length: 42 }, (_, i) => E.addDays(gridStart, i));
    const lastRow = cells.slice(35).every((d) => Number(d.split("-")[1]) !== m) ? 35 : 42;
    return `
      <div class="month" role="grid" aria-label="${y}년 ${m}월">
        <div class="month__names" role="row">${["월", "화", "수", "목", "금", "토", "일"].map((n) => `<span role="columnheader">${n}</span>`).join("")}</div>
        <div class="month__grid">
          ${cells.slice(0, lastRow).map((d) => {
            const [, mm, dd] = d.split("-").map(Number);
            const evs = E.onDay(d);
            const out = mm !== m;
            const cls = `cell${out ? " is-out" : ""}${d === today ? " is-today" : ""}${d === day ? " is-selected" : ""}`;
            const inner = `
              <span class="cell__num">${dd}</span>
              <span class="cell__evs">
                ${evs.slice(0, 2).map((e) => `<span class="chip-ev chip-ev--${JJ.esc(e.who || "both")}">${JJ.esc(e.title)}</span>`).join("")}
                ${evs.length > 2 ? `<span class="cell__more">+${evs.length - 2}개</span>` : ""}
              </span>
              ${evs.length ? `<span class="cell__dots" aria-hidden="true">${evs.slice(0, 3).map((e) => `<i class="dot dot--${JJ.esc(e.who || "both")}"></i>`).join("")}</span>` : ""}`;
            return `<a class="${cls}" data-day="${d}" href="${this.link("month", out ? d : at, d)}" role="gridcell" aria-label="${mm}월 ${dd}일, 일정 ${evs.length}개"${d === day ? ` aria-current="date"` : ""}>${inner}</a>`;
          }).join("")}
        </div>
      </div>`;;
  },

  render(params) {
    const { icon, ui } = JJ;
    const E = JJ.events;
    const q = params.query || {};
    const view = q.view === "week" ? "week" : "month"; // 기본은 월간
    const at = JJ.anniv.isValidISO(q.at) ? q.at : JJ.anniv.todayISO();
    const w = E.weekInfo(at);
    const today = JJ.anniv.todayISO();
    const includes = (d) => view === "week" ? d >= w.start && d <= w.end : d.slice(0, 7) === at.slice(0, 7);
    const day = JJ.anniv.isValidISO(q.day) && includes(q.day) ? q.day : includes(today) ? today : at;
    const [y, m] = at.split("-").map(Number);
    const prevAt = view === "week" ? E.addDays(at, -7) : `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, "0")}-01`;
    const nextAt = view === "week" ? E.addDays(at, 7) : `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01`;
    const label = view === "week" ? w.label : `${y}년 ${m}월`;
    const sub = view === "week" ? `${JJ.date.monthDay(w.start)} – ${JJ.date.monthDay(w.end)}` : "";

    return `
      ${ui.pageHead({
        overline: "Schedule",
        title: "우리의 일정",
        desc: "함께하는 날들을 하나씩 기록해요.",
        ornament: "calendar",
      })}
      <div class="container sched">
        <div class="sync-note" data-sync-note>${this.syncText(E.syncState())}</div>
        ${this.form()}
        <dialog class="agenda-dialog" data-details aria-labelledby="agenda-detail-title"></dialog>

        <div class="sched__bar agenda-toolbar">
            <div class="seg seg--tabs" role="tablist" aria-label="보기">
              <a class="seg__item${view === "month" ? " is-active" : ""}" role="tab" aria-selected="${view === "month"}" href="${this.link("month", day, day)}"><span>월간</span></a>
              <a class="seg__item${view === "week" ? " is-active" : ""}" role="tab" aria-selected="${view === "week"}" href="${this.link("week", day, day)}"><span>주간</span></a>
            </div>
            <div class="sched__nav">
              <a class="icon-btn" href="${this.link(view, prevAt)}" aria-label="${view === "week" ? "이전 주" : "이전 달"}">${icon("back")}</a>
              <div class="sched__label"><strong>${label}</strong>${sub ? `<span>${sub}</span>` : ""}</div>
              <a class="icon-btn" href="${this.link(view, nextAt)}" aria-label="${view === "week" ? "다음 주" : "다음 달"}">${icon("arrow")}</a>
            </div>
            <div class="agenda-toolbar__actions">
              <a class="btn btn--ghost btn--sm" href="${this.link(view, today, today)}">오늘</a>
              <button class="btn editorial-button" type="button" data-add="${day}">${icon("plus")} 일정 추가</button>
            </div>
          </div>
        <div class="agenda-layout">
          <div class="calm-card sched__panel">
            ${view === "week" ? this.renderWeek(at, day) : this.renderMonth(at, day)}
          </div>
          ${this.renderDay(day)}
        </div>
      </div>
    `;
  },


  mount(root, params) {
    const { events: E, esc, icon } = JJ;
    const view = params.query?.view === "week" ? "week" : "month";
    const form = root.querySelector("[data-form]");
    const field = (name) => form.elements.namedItem(name);
    const editor = root.querySelector("[data-editor]");
    const details = root.querySelector("[data-details]");
    const note = root.querySelector("[data-sync-note]");
    const error = form.querySelector("[data-error]");
    const times = root.querySelector("[data-times]");
    let fromMaji = params.query?.add === "maji";
    let editing = null;
    let detailId = null;
    let dirty = false;
    let saving = false;

    const onSync = (e) => { note.innerHTML = this.syncText(e.detail.state); };
    const onChange = () => {
      if (editor.open || details.open) dirty = true;
      else JJ.router.render();
    };
    document.addEventListener("jj:events-sync", onSync);
    document.addEventListener("jj:events", onChange);

    function syncAllDay() {
      times.hidden = field("allDay").checked;
      field("time").disabled = times.hidden;
      field("endTime").disabled = times.hidden;
    }
    function syncEnd() {
      field("end").min = field("date").value;
      if (field("end").value && field("end").value < field("date").value) field("end").value = "";
    }
    field("allDay").addEventListener("change", syncAllDay);
    field("date").addEventListener("change", syncEnd);

    function openEditor(event, day) {
      if (editor.open) return;
      editing = event?.id || null;
      form.querySelector("[data-form-title]").textContent = event ? "일정 수정" : "새 일정";
      form.reset();
      form.querySelector("[data-maji-category]").hidden = !(event ? event.id.startsWith("maji-") : fromMaji);
      field("petCategory").value = event?.petCategory || "";
      error.textContent = "";
      form.querySelectorAll("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
      for (const key of ["title", "time", "endTime", "place", "memo"]) field(key).value = event?.[key] || "";
      field("date").value = event?.date || day || JJ.anniv.todayISO();
      field("end").value = event?.end && event.end !== event.date ? event.end : "";
      field("allDay").checked = !!event && !event.time;
      field("who").value = event?.who || "both";
      syncEnd();
      syncAllDay();
      if (details.open) details.close();
      editor.showModal();
      field("title").focus();
    }

    const openDetails = (event) => {
      detailId = event.id;
      const range = JJ.date.long(event.date) + (event.end && event.end !== event.date ? " – " + JJ.date.long(event.end) : "");
      details.innerHTML = `<div class="agenda-detail">
        <div class="sched-form__head">
          <h2 id="agenda-detail-title">${esc(event.title)}</h2>
          <button class="icon-btn" type="button" aria-label="닫기" data-detail-close>${icon("close")}</button>
        </div>
        <p>${esc(range)} · ${esc(E.timeLabel(event))}</p>
        <p>${this.whoTag(event)}${event.place ? " · " + esc(event.place) : ""}</p>
        ${event.memo ? `<p class="agenda-detail__memo">${esc(event.memo)}</p>` : ""}
        ${event.createdBy ? `<p>등록 · ${esc(event.createdBy)}</p>` : ""}
        <div class="sched-form__actions">
          <button class="btn btn--ghost" type="button" data-delete>삭제</button>
          <button class="btn editorial-button" type="button" data-edit>${icon("edit")} 일정 수정</button>
        </div>
        <div class="agenda-confirm" data-confirm hidden>
          <p>이 일정을 삭제할까요?</p>
          <button class="btn btn--secondary" type="button" data-delete-cancel>취소</button>
          <button class="btn btn--primary" type="button" data-delete-confirm>삭제 확인</button>
        </div>
      </div>`;
      details.showModal();
    };

    const rerenderAfterClose = () => {
      if (!editor.open) fromMaji = false;
      if (dirty && editor.isConnected && !editor.open && !details.open) JJ.router.render();
    };
    editor.addEventListener("close", rerenderAfterClose);
    details.addEventListener("close", rerenderAfterClose);

    const onClick = (ev) => {
      const dateLink = ev.target.closest("a[data-day]");
      if (dateLink && !ev.defaultPrevented && ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey) {
        this.focusDay = dateLink.dataset.day;
      }
      const btn = ev.target.closest("button");
      if (!btn) return;
      if (btn.hasAttribute("data-add")) { openEditor(null, btn.dataset.add); return; }
      if (btn.dataset.event) {
        const event = E.get(btn.dataset.event);
        if (event) openDetails(event);
      }
      if (btn.hasAttribute("data-form-close")) editor.close();
      if (btn.hasAttribute("data-detail-close")) details.close();
      if (btn.hasAttribute("data-edit")) {
        const event = E.get(detailId);
        if (event) openEditor(event);
        else { details.close(); JJ.toast("이미 삭제된 일정이에요."); }
      }
      if (btn.hasAttribute("data-delete")) {
        details.querySelector("[data-confirm]").hidden = false;
        details.querySelector("[data-delete-cancel]").focus();
      }
      if (btn.hasAttribute("data-delete-cancel")) {
        details.querySelector("[data-confirm]").hidden = true;
        details.querySelector("[data-delete]").focus();
      }
      if (btn.hasAttribute("data-delete-confirm")) {
        if (E.get(detailId)) {
          E.remove(detailId);
          JJ.toast("일정을 삭제했어요.");
        }
        dirty = false;
        details.close();
        JJ.router.render();
      }
    };
    root.addEventListener("click", onClick);
    if (params.query?.add === "maji") openEditor(null, params.query.day);
    if (params.query?.event && E.get(params.query.event)) openDetails(E.get(params.query.event));
    if (params.query?.add === "maji" || params.query?.event) {
      const day = JJ.anniv.isValidISO(params.query.day) ? params.query.day : JJ.anniv.todayISO();
      history.replaceState(null, "", "#" + JJ.router.toPlain("/schedule?day=" + day + "&at=" + day));
    }
    if (this.focusDay) {
      root.querySelector(`a[data-day="${this.focusDay}"]`)?.focus({ preventScroll: true });
      this.focusDay = null;
    }

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (saving || !editor.open) return;
      saving = true;
      const input = Object.fromEntries(new FormData(form));
      input.maji = fromMaji;
      input.allDay = field("allDay").checked;
      error.textContent = "";
      form.querySelectorAll("[aria-invalid]").forEach((item) => item.removeAttribute("aria-invalid"));
      try {
        if (editing) { E.update(editing, input); JJ.toast("일정을 수정했어요."); }
        else { E.add(input); JJ.toast("일정을 추가했어요."); }
        dirty = false;
        editor.close();
        JJ.router.go("/schedule?view=" + view + "&at=" + input.date + "&day=" + input.date);
      } catch (err) {
        error.textContent = err.message;
        if (err.field) {
          field(err.field).setAttribute("aria-invalid", "true");
          field(err.field).focus();
        }
      } finally {
        saving = false;
      }
    });

    return () => {
      root.removeEventListener("click", onClick);
      document.removeEventListener("jj:events-sync", onSync);
      document.removeEventListener("jj:events", onChange);
    };
  },
};

