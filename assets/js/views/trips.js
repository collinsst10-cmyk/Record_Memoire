/**
 * 여행 계획 — 다가오는 여행(탑승권 카드) · 다녀온 여행 · 새 여행 계획 입력
 */
JJ.views.trips = {
  title: "여행 계획",
  nav: "trips",

  statusText(t) {
    const s = JJ.trips.status(t);
    if (s.state === "upcoming") return s.daysUntil === 1 ? "내일 출발" : `출발까지 ${s.daysUntil}일`;
    if (s.state === "ongoing") return `여행 중 · ${s.dayN}일째`;
    return "다녀온 여행";
  },
  duration(t) {
    const n = JJ.trips.status(t).nights;
    return n === 0 ? "당일 여행" : `${n}박 ${n + 1}일`;
  },
  syncText(state) {
    const i = JJ.icon("info");
    switch (state) {
      case "drive":       return "";
      case "unsupported": return `${i}<span>지금은 <strong>이 기기에만</strong> 저장돼요. 함께 보려면 드라이브 서버(Apps Script)를 새 버전으로 업데이트해야 해요.</span>`;
      case "error":       return `${i}<span>드라이브에 저장하지 못했어요. 이 기기에는 저장되어 있어요.</span>`;
      default:            return `${i}<span>미리보기 모드예요. 예시 여행이 보이고, 이 브라우저에만 저장돼요.</span>`;
    }
  },

  form(id, t) {
    const { esc } = JJ;
    const L = JJ.trips.LIMITS;
    const v = t || {};
    const checklist = (v.checklist || []).map((c) => c.text).join("\n");
    return `
      <div class="field">
        <label class="field__label" for="tp-title-${id}"><span>여행 이름<span class="req" aria-hidden="true">*</span></span><span class="field__hint">${L.title}자 이내</span></label>
        <input class="input" id="tp-title-${id}" name="title" type="text" maxlength="${L.title}" value="${esc(v.title || "")}" placeholder="예) 겨울 제주, 3박 4일" autocomplete="off">
      </div>
      <div class="field">
        <label class="field__label" for="tp-dest-${id}">장소</label>
        <div class="input-icon">${JJ.icon("pin")}<input class="input" id="tp-dest-${id}" name="destination" type="text" maxlength="${L.destination}" value="${esc(v.destination || "")}" placeholder="예) 제주 애월" autocomplete="off"></div>
      </div>
      <div class="field-row">
        <div class="field">
          <label class="field__label" for="tp-start-${id}"><span>출발<span class="req" aria-hidden="true">*</span></span></label>
          <input class="input" id="tp-start-${id}" name="start" type="date" value="${esc(v.start || "")}">
        </div>
        <div class="field">
          <label class="field__label" for="tp-end-${id}">돌아오는 날</label>
          <input class="input" id="tp-end-${id}" name="end" type="date" value="${esc(v.end || "")}">
        </div>
      </div>
      <div class="field">
        <label class="field__label" for="tp-memo-${id}">메모</label>
        <textarea class="textarea textarea--sm" id="tp-memo-${id}" name="memo" maxlength="${L.memo}" placeholder="가고 싶은 곳, 예약 번호, 하고 싶은 것…">${esc(v.memo || "")}</textarea>
      </div>
      <div class="field">
        <label class="field__label" for="tp-check-${id}"><span>준비물 · 할 일</span><span class="field__hint">한 줄에 하나씩</span></label>
        <textarea class="textarea textarea--sm" id="tp-check-${id}" name="checklist" placeholder="항공권 예약&#10;숙소 예약&#10;여권 챙기기">${esc(checklist)}</textarea>
      </div>
      ${this.planner(v.plan, true)}
      <p class="field__error" data-error role="alert"></p>`;
  },

  planGroups: {
    routes: ["일자별 동선", { day: "일차", route: "동선", note: "상세 내용" }],
    budget: ["예상 예산", { category: "카테고리", title: "항목명", amount: "예상 금액(원)", note: "상세 내용" }],
    packing: ["카테고리별 준비물", { category: "카테고리", text: "준비물" }],
  },
  categories: ["교통", "숙박", "티켓", "식비", "기타"],

  planRow(kind, item = {}) {
    const fields = Object.entries(this.planGroups[kind][1]).map(([key, title]) => {
      const value = JJ.esc(item[key] ?? "");
      const number = key === "day" || key === "amount";
      const limits = { route: 200, title: 80, text: 60, category: 40 };
      let input;
      if (key === "category" && kind === "budget") {
        input = `<select class="input" data-key="category">${this.categories.map((name) => `<option${name === item.category ? " selected" : ""}>${name}</option>`).join("")}</select>`;
      } else if (key === "note") {
        input = `<textarea class="textarea textarea--sm" data-key="note" maxlength="500">${value}</textarea>`;
      } else {
        const attrs = number
          ? `type="number" step="1" ${key === "day" ? 'min="1" max="366"' : 'min="0" max="999999999999"'}`
          : `maxlength="${limits[key]}"`;
        input = `<input class="input" data-key="${key}" required ${attrs} value="${value}">`;
      }
      return `<label class="field">${title}${input}</label>`;
    }).join("");
    return `<fieldset data-plan-row style="min-inline-size:0;margin-block:12px;padding:12px">${fields}
      <button type="button" class="btn btn--ghost btn--sm" data-plan-remove>항목 빼기</button></fieldset>`;
  },

  planner(plan = {}, editing) {
    const { esc } = JJ;
    const won = (amount) => amount.toLocaleString("ko-KR") + "원";
    const total = (rows) => rows.reduce((sum, row) => sum + row.amount, 0);
    return Object.entries(this.planGroups).map(([kind, [title]]) => {
      const rows = plan[kind] || [];
      if (editing) return `<details data-plan-kind="${kind}"${rows.length ? " open" : ""}>
        <summary>${title}</summary><div data-plan-rows>${rows.map((item) => this.planRow(kind, item)).join("")}</div>
        <button type="button" class="btn btn--secondary btn--sm" data-plan-add>${title} 항목 추가</button></details>`;
      if (!rows.length) return "";
      const key = kind === "routes" ? "day" : "category";
      const groups = [...new Set(rows.map((row) => row[key]))];
      if (kind === "routes") groups.sort((a, b) => a - b);
      const sections = groups.map((value) => {
        const members = rows.filter((row) => row[key] === value);
        const heading = kind === "routes" ? "DAY " + value : esc(value);
        const subtotal = kind === "budget" ? " · " + won(total(members)) : "";
        return `<h4>${heading}${subtotal}</h4><ul>${members.map((row) => `<li>${esc(row.route || row.title || row.text)}${kind === "budget" ? " · " + won(row.amount) : ""}${row.note ? `<p>${esc(row.note)}</p>` : ""}</li>`).join("")}</ul>`;
      }).join("");
      return `<details><summary>${title}${kind === "budget" ? " · 총 " + won(total(rows)) : ""}</summary>${sections}</details>`;
    }).join("");
  },

  card(t) {
    const { esc, icon, date } = JJ;
    const s = JJ.trips.status(t);
    const items = t.checklist || [];
    const done = items.filter((c) => c.done).length;
    const startD = JJ.date.parse(t.start), endD = JJ.date.parse(t.end || t.start);
    const md = (d) => `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, "0")}`;
    return `
      <li class="ticket ticket--${s.state}" data-id="${esc(t.id)}">
        <div class="ticket__view">
          <div class="ticket__stub">
            <span class="ticket__status">${esc(this.statusText(t))}</span>
            <span class="ticket__date">${md(startD)}</span>
            <span class="ticket__weekday">${date.weekday(t.start)}</span>
            ${t.end && t.end !== t.start ? `<span class="ticket__to">→ ${md(endD)}</span>` : ""}
            <span class="ticket__nights">${this.duration(t)}</span>
          </div>
          <div class="ticket__body">
            ${t.destination ? `<span class="ticket__dest">${icon("pin")} ${esc(t.destination)}</span>` : ""}
            <h3 class="ticket__title">${esc(t.title)}${t.sample ? ` <span class="ticket__sample">예시</span>` : ""}</h3>
            <p class="ticket__range">${date.long(t.start)}${t.end && t.end !== t.start ? ` – ${date.monthDay(t.end)}` : ""}</p>
            ${t.memo ? `<p class="ticket__memo">${esc(t.memo)}</p>` : ""}
            ${this.planner(t.plan, false)}
            ${items.length ? `
            <div class="checklist">
              <p class="checklist__head">준비물 · 할 일 <span data-progress>${done}/${items.length}</span></p>
              <span class="checklist__bar" aria-hidden="true"><span style="width:${Math.round((done / items.length) * 100)}%"></span></span>
              <ul class="checklist__list" role="list">
                ${items.map((c) => `
                  <li><label class="checklist__item${c.done ? " is-done" : ""}">
                    <input type="checkbox" data-item="${esc(c.id)}" ${c.done ? "checked" : ""}>
                    <span>${esc(c.text)}</span>
                  </label></li>`).join("")}
              </ul>
            </div>` : ""}
            <div class="ticket__actions">
              <a class="btn btn--secondary btn--sm" href="#/trips?tab=${this.tab || "domestic"}&pack=${esc(t.id)}">준비물</a>
              <button class="btn btn--ghost btn--sm" type="button" data-act="edit">${icon("edit")} 수정</button>
              <button class="btn btn--ghost btn--sm ticket__delete" type="button" data-act="delete">삭제</button>
              ${s.state !== "upcoming" ? `<a class="btn btn--secondary btn--sm" href="#/new?album=travel">${icon("plus")} 추억으로 기록하기</a>` : ""}
            </div>
          </div>
        </div>
        <form class="trip-form ticket__edit" data-edit-form hidden novalidate>
          ${this.form(t.id, t)}
          <div class="trip-form__actions">
            <button class="btn btn--secondary" type="button" data-act="cancel">취소</button>
            <button class="btn btn--primary" type="submit">저장</button>
          </div>
        </form>
      </li>`;
  },

  renderList() {
    const { esc, icon, ui, date } = JJ;
    const up = JJ.trips.upcoming();
    const past = JJ.trips.past();

    return `
      <div class="container trip-list-bar"><button class="btn btn--primary btn--sm" type="button" data-open-add>${icon("plus")} 새 여행 계획</button></div>
      <div class="container trips-page">
        <div class="sync-note" data-sync-note>${this.syncText(JJ.trips.syncState())}</div>

        <section class="trip-add stamp" data-add-panel ${up.length || past.length ? "hidden" : ""} aria-labelledby="trip-add-title">
          <h2 class="trip-add__title" id="trip-add-title">${icon("boat")} 새 여행 계획</h2>
          <form class="trip-form" data-add-form novalidate>
            ${this.form("new")}
            <div class="trip-form__actions">
              <button class="btn btn--secondary" type="button" data-close-add>닫기</button>
              <button class="btn btn--primary" type="submit">${icon("plus")} 추가하기</button>
            </div>
          </form>
        </section>

        <section aria-labelledby="trips-up-title">
          ${ui.sectionHead("다가오는 여행", "Upcoming", null, "trips-up-title")}
          ${up.length
            ? `<ul class="tickets" role="list">${up.map((t) => this.card(t)).join("")}</ul>`
            : ui.empty("계획된 여행이 아직 없어요", "다음에 함께 가고 싶은 곳을 적어 보세요.", null)}
        </section>

        ${past.length ? `
        <section aria-labelledby="trips-past-title">
          ${ui.sectionHead("다녀온 여행", "Past trips", null, "trips-past-title")}
          <ul class="tickets tickets--past" role="list">${past.map((t) => this.card(t)).join("")}</ul>
        </section>` : ""}
      </div>
    `;
  },

  mountList(root) {
    const T = JJ.trips;
    const self = this;
    const rerender = () => JJ.router.render();

    const note = root.querySelector("[data-sync-note]");
    const onSync = (e) => { if (note) note.innerHTML = self.syncText(e.detail.state); };
    document.addEventListener("jj:trips-sync", onSync);

    // root(#main)는 화면이 바뀌어도 그대로라 정리할 때 떼어야 함 (안 떼면 다시 그릴 때마다 쌓여 한 번에 여러 줄이 추가됨)
    const onPlanClick = (event) => {
      const button = event.target.closest("[data-plan-add], [data-plan-remove]");
      if (!button) return;
      const group = button.closest("[data-plan-kind]");
      if (button.hasAttribute("data-plan-remove")) {
        button.closest("[data-plan-row]").remove();
        group.querySelector("[data-plan-add]").focus();
        return;
      }
      const rows = group.querySelector("[data-plan-rows]");
      if (rows.children.length >= 150) {
        JJ.toast("최대 150개 항목을 넣을 수 있어요.");
        return;
      }
      rows.insertAdjacentHTML("beforeend", self.planRow(group.dataset.planKind));
      rows.lastElementChild.querySelector("[data-key]").focus();
    };
    root.addEventListener("click", onPlanClick);
    const read = (form) => {
      const input = Object.fromEntries(new FormData(form));
      const plan = {};
      for (const group of form.querySelectorAll("[data-plan-kind]")) {
        plan[group.dataset.planKind] = [...group.querySelectorAll("[data-plan-row]")].map((row) => {
          const fields = [...row.querySelectorAll("[data-key]")];
          const invalid = fields.find((field) => !field.checkValidity() || (field.required && !field.value.trim()));
          if (invalid) {
            group.open = true;
            invalid.focus();
            throw new Error("여행 계획 항목의 필수 입력과 숫자 범위를 확인해 주세요.");
          }
          return Object.fromEntries(fields.map((field) => [
            field.dataset.key, field.type === "number" ? field.valueAsNumber : field.value.trim(),
          ]));
        });
      }
      if (Object.values(plan).some((rows) => rows.length) || T.get(form.closest(".ticket")?.dataset.id)?.plan) input.plan = plan;
      return input;
    };
    function showError(form, err) {
      form.querySelector("[data-error]").textContent = err.message;
      form.querySelectorAll(".input, .textarea").forEach((i) => i.removeAttribute("aria-invalid"));
      const target = err.field && form[err.field];
      if (target) { target.setAttribute("aria-invalid", "true"); target.focus(); }
    }

    // 새 여행 계획 열기/닫기
    const panel = root.querySelector("[data-add-panel]");
    const addForm = root.querySelector("[data-add-form]");
    root.querySelector("[data-open-add]").addEventListener("click", () => {
      JJ.motion.resize(panel.parentElement, () => {
        panel.hidden = false;
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      setTimeout(() => addForm.title.focus({ preventScroll: true }), 300);
    });
    root.querySelector("[data-close-add]").addEventListener("click", () => JJ.motion.resize(panel.parentElement, () => { panel.hidden = true; }));
    // 출발일을 고르면 돌아오는 날의 최소값을 맞춰 줌
    root.querySelectorAll("input[name=start]").forEach((s) => s.addEventListener("change", () => {
      const end = s.form.end;
      end.min = s.value;
      if (!end.value || end.value < s.value) end.value = s.value;
    }));

    addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      try {
        const t = T.add(read(addForm));
        JJ.toast(`「${t.title}」 계획을 추가했어요.`);
        rerender();
      } catch (err) { showError(addForm, err); }
    });

    // 카드: 체크리스트 · 수정 · 삭제
    let armed = null;
    root.querySelectorAll(".tickets").forEach((ul) => {
      ul.addEventListener("change", (e) => {
        const box = e.target.closest("input[data-item]");
        if (!box) return;
        const li = box.closest(".ticket");
        T.toggleItem(li.dataset.id, box.dataset.item);
        // 다시 그리지 않고 진행률만 갱신 (포커스 유지)
        box.closest(".checklist__item").classList.toggle("is-done", box.checked);
        const boxes = li.querySelectorAll("input[data-item]");
        const done = [...boxes].filter((b) => b.checked).length;
        li.querySelector("[data-progress]").textContent = `${done}/${boxes.length}`;
        li.querySelector(".checklist__bar span").style.width = `${Math.round((done / boxes.length) * 100)}%`;
      });
      ul.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-act]");
        if (!btn) return;
        const li = btn.closest(".ticket");
        const id = li.dataset.id;
        const view = li.querySelector(".ticket__view");
        const form = li.querySelector("[data-edit-form]");
        switch (btn.dataset.act) {
          case "edit": JJ.motion.resize(li, () => { view.hidden = true; form.hidden = false; }); form.title.focus(); break;
          case "cancel": JJ.motion.resize(li, () => { form.hidden = true; view.hidden = false; }); break;
          case "delete":
            if (armed !== id) {
              armed = id;
              btn.textContent = "한 번 더 누르면 삭제";
              btn.classList.add("is-armed");
              setTimeout(() => { if (armed === id) { armed = null; btn.textContent = "삭제"; btn.classList.remove("is-armed"); } }, 4000);
              return;
            }
            T.remove(id);
            JJ.toast("여행 계획을 삭제했어요.");
            rerender();
            break;
        }
      });
      ul.querySelectorAll("[data-edit-form]").forEach((form) => form.addEventListener("submit", (e) => {
        e.preventDefault();
        try {
          T.update(form.closest(".ticket").dataset.id, read(form));
          JJ.toast("여행 계획을 수정했어요.");
          rerender();
        } catch (err) { showError(form, err); }
      }));
    });

    return () => {
      root.removeEventListener("click", onPlanClick);
      document.removeEventListener("jj:trips-sync", onSync);
    };
  },
};

/* 여행 계획 = 상단 탭(신혼여행 · 국내여행 · 해외여행)
   주소: #trips (신혼여행) · #trips---tab-domestic · #trips---tab-abroad
   세 탭 모두 views/honeymoon.js 한 화면(전체개요 · 여행장소 · 일정관리 · 예산관리 · 맛집탐방 · 준비물)을 씀 — 국내는 honeymoon.js 의 isKR() 로 변형
   예전 여행 목록(탑승권 카드)은 list=old 로 볼 수 있고, 각 탭의 전체개요에서 「가져오기」 로 새 화면에 복사 */
(function () {
  const v = JJ.views.trips;
  const TABS = [["honeymoon", "신혼여행"], ["domestic", "국내여행"], ["abroad", "해외여행"]];
  const tabOf = (params) => { const q = params.query || {}; return TABS.some(([k]) => k === q.tab) ? q.tab : JJ.honeymoon.kindOf(q.trip) || "honeymoon"; };
  const oldList = (params) => tabOf(params) !== "honeymoon" && (params.query || {}).list === "old";
  v.tabs = function (tab) {
    return `<nav class="trip-tabs" aria-label="여행 종류"><div class="trip-tabs__inner">${TABS.map(([k, label]) =>
      `<a class="trip-tabs__item trip-tabs__item--${k}${k === tab ? " is-active" : ""}" href="#/trips${k === "honeymoon" ? "" : `?tab=${k}`}"${k === tab ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</div></nav>`;
  };
  // 국내 · 해외여행의 준비물 (pack=여행 id): 신혼여행과 같은 화면(packing.js). 자료는 JJ.travel 의 「trip-여행id」에 여행마다 따로
  const packOf = (params) => {
    const id = (params.query || {}).pack, t = id && tabOf(params) !== "honeymoon" ? JJ.trips.get(id) : null;
    return t && /^[a-z0-9-]{1,30}$/.test(t.id) ? t : null;
  };
  function packCtx(params, t) {
    const trip = "trip-" + t.id;
    return { trip, info: () => (JJ.travel.trip(trip) || {}).info || {}, sub: params.query.sub === "set" ? "set" : "overview",
      link: (sub) => `#/trips?tab=${tabOf(params)}&pack=${t.id}${sub === "set" ? "&sub=set" : ""}` };
  }
  v.render = function (params) {
    const tab = tabOf(params), t = packOf(params);
    this.tab = tab;
    const body = t ? `${this.tabs(tab)}<div class="container hm" data-sec="prep"><p class="hm-sync" data-hm-sync>${JJ.honeymoon.syncText()}</p><p class="pk-trip"><a href="#/trips?tab=${tab}&list=old">예전 여행 목록</a><span aria-hidden="true">›</span>${JJ.esc(t.title)}</p>${JJ.hmPack.render(packCtx(params, t))}</div>`
      : oldList(params) ? `${this.tabs(tab)}<div class="container"><p class="pk-trip"><a href="#/trips?tab=${tab}">${TABS.find(([k]) => k === tab)[1]}</a><span aria-hidden="true">›</span>예전 여행 목록</p></div>${this.renderList()}`
        : JJ.honeymoon.render(params, this.tabs(tab), tab);
    return `<div class="travel" data-tab="${tab}">${body}</div>`;
  };
  v.mount = function (root, params) {
    const t = packOf(params);
    if (!t && !oldList(params)) return JJ.honeymoon.mount(root, params, tabOf(params));
    if (!t) return this.mountList(root);
    const off = JJ.hmPack.mount(root, packCtx(params, t));
    const onSync = (e) => { const s = root.querySelector("[data-hm-sync]"); if (s) s.textContent = JJ.honeymoon.syncText(e.detail.state); };
    document.addEventListener("jj:travel-sync", onSync);
    return () => { off(); document.removeEventListener("jj:travel-sync", onSync); };
  };
})();
