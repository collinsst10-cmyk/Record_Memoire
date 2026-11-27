/**
 * 일정 — 두 사람이 함께 등록하고 보는 일정
 * 주소: #schedule  /  #schedule---view-week---at-2026-12-01  (view: month(기본)|week, at: 기준 날짜)
 *       #schedule---view-month---at-2026-12-01---day-2026-12-03  (day: 월간에서 고른 날 → 아래에 세부 일정)
 * 월간 달력에서 날짜를 누르면: 일정이 있으면 그날 세부 일정, 없으면 바로 등록 폼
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

  eventRow(e, d) {
    const { esc, icon } = JJ;
    const multi = e.end && e.end !== e.date;
    const span = multi ? `<span class="ev__span">${JJ.date.monthDay(e.date)} – ${JJ.date.monthDay(e.end)}</span>` : "";
    return `
      <li class="ev" data-id="${esc(e.id)}">
        <span class="ev__time">${esc(d && multi && d !== e.date ? "계속" : JJ.events.timeLabel(e))}</span>
        <div class="ev__body">
          <p class="ev__title">${esc(e.title)}${e.sample ? ` <span class="ticket__sample">예시</span>` : ""}</p>
          <p class="ev__meta">${this.whoTag(e)}${e.place ? `<span class="ev__place">${icon("pin")}${esc(e.place)}</span>` : ""}${span}</p>
          ${e.memo ? `<p class="ev__memo">${esc(e.memo)}</p>` : ""}
        </div>
        <div class="ev__actions">
          <button class="icon-btn" type="button" data-act="edit" aria-label="${esc(e.title)} 수정">${icon("edit")}</button>
          <button class="icon-btn ev__delete" type="button" data-act="delete" aria-label="${esc(e.title)} 삭제">${icon("close")}</button>
        </div>
      </li>`;
  },

  form() {
    const { icon } = JJ;
    const L = JJ.events.LIMITS;
    const p = JJ.config.people;
    return `
      <form class="calm-card sched-form" data-form novalidate hidden aria-labelledby="sched-form-title">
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
        <p class="field__error" data-error role="alert"></p>
        <div class="sched-form__actions">
          <button class="btn btn--secondary" type="button" data-form-close>취소</button>
          <button class="btn btn--primary" type="submit">저장 ${icon("arrow")}</button>
        </div>
      </form>`;
  },

  renderWeek(at) {
    const E = JJ.events;
    const w = E.weekInfo(at);
    const today = JJ.anniv.todayISO();
    const days = Array.from({ length: 7 }, (_, i) => E.addDays(w.start, i));
    const names = ["월", "화", "수", "목", "금", "토", "일"];
    return `
      <ol class="week" role="list">
        ${days.map((d, i) => {
          const evs = E.onDay(d);
          const [, m, dd] = d.split("-").map(Number);
          return `
          <li class="day${d === today ? " is-today" : ""}${i >= 5 ? " is-weekend" : ""}">
            <div class="day__head">
              <span class="day__name">${names[i]}</span>
              <span class="day__num">${dd}</span>
              ${dd === 1 || i === 0 ? `<span class="day__month">${m}월</span>` : ""}
            </div>
            <div class="day__body">
              ${evs.length ? `<ul class="evs" role="list">${evs.map((e) => this.eventRow(e, d)).join("")}</ul>` : `<p class="day__empty">일정 없음</p>`}
            </div>
            <button class="icon-btn day__add" type="button" data-add="${d}" aria-label="${m}월 ${dd}일에 일정 추가">${JJ.icon("plus")}</button>
          </li>`;
        }).join("")}
      </ol>`;
  },

  // 월간에서 고른 날의 세부 일정 (달력 아래)
  renderDay(day) {
    const { icon } = JJ;
    const E = JJ.events;
    const evs = E.onDay(day);
    const [y, m, d] = day.split("-").map(Number);
    const wd = ["월", "화", "수", "목", "금", "토", "일"][E.weekday(day)];
    return `
      <section class="day-detail" data-day-detail aria-labelledby="day-detail-title">
        <div class="day-detail__head">
          <h2 class="day-detail__title" id="day-detail-title">${m}월 ${d}일 <span>${wd}요일</span></h2>
          <span class="day-detail__count">${evs.length ? `일정 ${evs.length}개` : "일정 없음"}</span>
          <a class="icon-btn day-detail__close" href="${this.link("month", day.slice(0, 8) + "01")}" aria-label="세부 일정 닫기">${icon("close")}</a>
        </div>
        ${evs.length ? `<ul class="evs" role="list">${evs.map((e) => this.eventRow(e, day)).join("")}</ul>` : `<p class="day__empty">이 날은 일정이 없어요.</p>`}
        <button class="btn btn--secondary btn--sm day-detail__add" type="button" data-add="${day}">${icon("plus")} ${m}월 ${d}일에 일정 추가</button>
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
                ${evs.length > 2 ? `<span class="cell__more">+${evs.length - 2}</span>` : ""}
              </span>
              ${evs.length ? `<span class="cell__dots" aria-hidden="true">${evs.slice(0, 3).map((e) => `<i class="dot dot--${JJ.esc(e.who || "both")}"></i>`).join("")}</span>` : ""}`;
            // 일정이 있는 날 → 그날 세부 일정(달력 아래), 없는 날 → 바로 등록 폼
            return evs.length
              ? `<a class="${cls}" href="${this.link("month", d, d)}" role="gridcell" aria-label="${mm}월 ${dd}일, 일정 ${evs.length}개 보기"${d === day ? ` aria-current="date"` : ""}>${inner}</a>`
              : `<button class="${cls}" type="button" data-add="${d}" role="gridcell" aria-label="${mm}월 ${dd}일, 일정 없음 — 일정 추가">${inner}</button>`;
          }).join("")}
        </div>
      </div>
      ${day ? this.renderDay(day) : ""}`;
  },

  render(params) {
    const { icon, ui } = JJ;
    const E = JJ.events;
    const q = params.query || {};
    const view = q.view === "week" ? "week" : "month"; // 기본은 월간
    const at = JJ.anniv.isValidISO(q.at) ? q.at : JJ.anniv.todayISO();
    // 고른 날은 보고 있는 달 안에서만
    const day = view === "month" && JJ.anniv.isValidISO(q.day) && q.day.slice(0, 7) === at.slice(0, 7) ? q.day : "";
    const w = E.weekInfo(at);
    const [y, m] = at.split("-").map(Number);
    const prevAt = view === "week" ? E.addDays(at, -7) : `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, "0")}-01`;
    const nextAt = view === "week" ? E.addDays(at, 7) : `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01`;
    const label = view === "week" ? w.label : `${y}년 ${m}월`;
    const sub = view === "week" ? `${JJ.date.monthDay(w.start)} – ${JJ.date.monthDay(w.end)}` : "";
    const today = JJ.anniv.todayISO();
    const isNow = view === "week" ? E.weekInfo(today).key === w.key : today.slice(0, 7) === at.slice(0, 7);

    return `
      ${ui.pageHead({
        overline: "Schedule",
        title: "우리의 일정",
        desc: "함께하는 날들을 하나씩 기록해요.",
        ornament: "calendar",
        aside: `<button class="btn btn--primary" type="button" data-add="${view === "week" && !isNow ? w.start : today}">${icon("plus")} 일정 추가</button>`,
      })}
      <div class="container sched">
        <div class="sync-note" data-sync-note>${this.syncText(E.syncState())}</div>
        ${this.form()}

        <div class="calm-card sched__panel">
          <div class="sched__bar">
            <div class="seg seg--tabs" role="tablist" aria-label="보기">
              <a class="seg__item${view === "month" ? " is-active" : ""}" role="tab" aria-selected="${view === "month"}" href="${this.link("month", at)}"><span>월간</span></a>
              <a class="seg__item${view === "week" ? " is-active" : ""}" role="tab" aria-selected="${view === "week"}" href="${this.link("week", day || at)}"><span>주간</span></a>
            </div>
            <div class="sched__nav">
              <a class="icon-btn" href="${this.link(view, prevAt)}" aria-label="이전">${icon("back")}</a>
              <div class="sched__label"><strong>${label}</strong>${sub ? `<span>${sub}</span>` : ""}</div>
              <a class="icon-btn" href="${this.link(view, nextAt)}" aria-label="다음">${icon("arrow")}</a>
            </div>
            ${isNow ? `<span class="sched__now">${view === "week" ? "이번 주" : "이번 달"}</span>` : `<a class="btn btn--ghost btn--sm" href="${this.link(view, today)}">오늘로</a>`}
          </div>
          ${view === "week" ? this.renderWeek(at) : this.renderMonth(at, day)}
        </div>
      </div>
    `;
  },

  mount(root, params) {
    const E = JJ.events;
    const self = this;
    const isWeek = ((params && params.query) || {}).view === "week";

    // 날짜를 골라 들어왔으면 세부 일정이 보이도록 (모바일에서는 달력 아래라 화면 밖일 수 있음)
    const detail = root.querySelector("[data-day-detail]");
    if (detail) requestAnimationFrame(() => {
      const r = detail.getBoundingClientRect();
      if (r.top > window.innerHeight - 120) detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    const form = root.querySelector("[data-form]");
    const title = root.querySelector("[data-form-title]");
    const times = root.querySelector("[data-times]");
    let editing = null;

    const note = root.querySelector("[data-sync-note]");
    const onSync = (e) => { if (note) note.innerHTML = self.syncText(e.detail.state); };
    // 다른 사람이 바꾼 일정이 들어오면, 입력 중이 아닐 때만 다시 그림
    const onChange = () => { if (form.hidden) JJ.router.render(); };
    document.addEventListener("jj:events-sync", onSync);
    document.addEventListener("jj:events", onChange);

    const syncAllDay = () => { times.hidden = form.allDay.checked; };
    form.allDay.addEventListener("change", syncAllDay);
    form.date.addEventListener("change", () => { form.end.min = form.date.value; if (form.end.value && form.end.value < form.date.value) form.end.value = ""; });

    function open(e, date) {
      editing = e ? e.id : null;
      title.textContent = e ? "일정 수정" : "새 일정";
      form.reset();
      form.querySelector("[data-error]").textContent = "";
      form.title.value = e ? e.title : "";
      form.date.value = e ? e.date : date || JJ.anniv.todayISO();
      form.end.value = e && e.end !== e.date ? e.end : "";
      form.allDay.checked = e ? !e.time : false;
      form.time.value = e ? e.time : "";
      form.endTime.value = e ? e.endTime : "";
      form.place.value = e ? e.place : "";
      form.memo.value = e ? e.memo : "";
      form.querySelector(`input[name=who][value=${e ? e.who || "both" : "both"}]`).checked = true;
      syncAllDay();
      form.hidden = false;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => form.title.focus({ preventScroll: true }), 300);
    }
    function close() { form.hidden = true; editing = null; }

    // root(#main)는 화면이 바뀌어도 그대로라, 정리할 때 꼭 떼어야 함 (안 떼면 다시 그릴 때마다 쌓여 한 번 눌러도 여러 번 처리됨)
    const onClick = (ev) => {
      const addBtn = ev.target.closest("[data-add]");
      if (addBtn) { open(null, addBtn.dataset.add); return; }
      if (ev.target.closest("[data-form-close]")) { close(); return; }
      const act = ev.target.closest("[data-act]");
      if (!act) return;
      const id = act.closest(".ev").dataset.id;
      if (act.dataset.act === "edit") { open(E.get(id)); return; }
      if (act.dataset.act === "delete") {
        if (!act.classList.contains("is-armed")) {
          act.classList.add("is-armed");
          act.setAttribute("aria-label", "한 번 더 누르면 삭제");
          JJ.toast("한 번 더 누르면 삭제돼요.");
          setTimeout(() => act.classList.remove("is-armed"), 4000);
          return;
        }
        E.remove(id);
        JJ.toast("일정을 삭제했어요.");
      }
    };
    root.addEventListener("click", onClick);

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const input = {
        title: form.title.value, date: form.date.value, end: form.end.value,
        allDay: form.allDay.checked, time: form.time.value, endTime: form.endTime.value,
        who: form.who.value, place: form.place.value, memo: form.memo.value,
      };
      try {
        if (editing) { E.update(editing, input); JJ.toast("일정을 수정했어요."); }
        else { const e = E.add(input); JJ.toast(`「${e.title}」 일정을 추가했어요.`); }
        close();
        // 저장한 날짜의 달로 이동해 그날 세부 일정을 펼침 (주간에서 저장했으면 그 주로)
        JJ.router.go(isWeek
          ? `/schedule?view=week&at=${input.date}`
          : `/schedule?view=month&at=${input.date}&day=${input.date}`);
      } catch (err) {
        form.querySelector("[data-error]").textContent = err.message;
        const target = err.field && form[err.field];
        if (target && target.focus) target.focus();
      }
    });

    return () => {
      root.removeEventListener("click", onClick);
      document.removeEventListener("jj:events-sync", onSync);
      document.removeEventListener("jj:events", onChange);
    };
  },
};
