/**
 * 관리자 — 사이트의 기본 데이터를 입력하는 곳
 * ---------------------------------------------------------
 * 섹션: D-Day 관리(사용 가능) · 기본 정보 · 앨범 분류 · 데이터 백업 (준비 중)
 * 주소: #admin  /  #admin--dday   (예전 #anniversaries 도 D-Day 관리로 연결)
 * 접근: 클라우드 모드에서는 로그인이 허용된 두 사람만 사이트에 들어올 수 있으므로 별도 비밀번호 없음
 */
JJ.views.admin = {
  nav: "admin",
  SECTIONS: [
    { id: "dday",    name: "D-Day 관리",   desc: "함께한 날을 세는 기준일", ready: true },
    { id: "profile", name: "기본 정보",     desc: "두 사람의 이름 · 소개 문구", ready: false },
    { id: "albums",  name: "앨범 분류",     desc: "앨범 이름 · 설명 · 순서", ready: false },
    { id: "cover", name: "대문 사진 관리", desc: "사진과 재생 설정", ready: true },
    { id: "knit-preview", name: "조안코안 미리보기", desc: "아이패드 세로 · 가로 도안 화면", ready: true },
    { id: "storage", name: "저장소 관리", desc: "Google Drive 저장 위치와 연결 상태", ready: true },
    { id: "studio", name: "C. STUDIO 연동", desc: "두 사이트의 일정 잇기", ready: true },
    { id: "data",    name: "데이터 · 백업", desc: "기록 내보내기 · 복원", ready: false },
  ],
  title: "관리자",

  render(params) {
    const { esc, icon } = JJ;
    const sectionId = params.section || "dday";
    const section = this.SECTIONS.find((s) => s.id === sectionId);
    if (!section) return null;

    const side = this.SECTIONS.map((s) => s.ready
      ? `<a class="admin-nav__item${s.id === sectionId ? " is-active" : ""}" href="#/admin/${s.id}" ${s.id === sectionId ? 'aria-current="page"' : ""}>
           <span class="admin-nav__name">${esc(s.name)}</span><span class="admin-nav__desc">${esc(s.desc)}</span></a>`
      : `<span class="admin-nav__item is-disabled" aria-disabled="true">
           <span class="admin-nav__name">${esc(s.name)} <span class="admin-nav__soon">준비 중</span></span><span class="admin-nav__desc">${esc(s.desc)}</span></span>`
    ).join("");

    return `
      ${JJ.ui.pageHead({ overline: "Admin", title: "관리자", desc: "함께 쓰는 기록 공간의 기본 정보를 관리해요.", ornament: "edit" })}
      <div class="container admin-layout">
        <nav class="admin-nav" aria-label="관리 메뉴">${side}<p class="admin-ver">${esc(JJ.config.siteName)} v${esc(JJ.config.version)}</p></nav>
        <section class="admin-main" aria-labelledby="admin-section-title">
          ${sectionId === "storage" ? this.renderStorage() : sectionId === "cover" ? JJ.cover.admin() : sectionId === "studio" ? JJ.adminStudio.render() : sectionId === "knit-preview" ? JJ.adminKnitPreview.render() : this.renderDday()}
        </section>
      </div>
    `;
  },

  renderStorage() {
    const connected = Boolean(JJ.cloud.user());
    const status = connected ? "Google Drive 연결됨"
      : JJ.cloud.enabled ? "Google 계정 연결을 확인해 주세요." : "미리보기 모드";
    return `
      <div class="calm-card storage-panel">
        <h2 id="admin-section-title">저장소 관리</h2>
        <a href="#/maji">마지 기록과 저장 상태 확인</a>
        <p class="storage-panel__status">${status}</p>
        <p>기록과 사진은 구글 드라이브의 「Record JJ」 폴더에 저장됩니다.</p>
        ${JJ.cloud.enabled ? "" : "<p>지금 보이는 사진과 기록은 화면 확인용 예시 데이터입니다.</p>"}
      </div>`;
  },

  /* ---------------- D-Day 관리 ---------------- */
  renderDday() {
    const { esc, icon, date } = JJ;
    const A = JJ.anniv;
    const list = A.all();
    const today = A.todayISO();

    const fields = (id, name, d) => `
      <div class="field">
        <label class="field__label" for="an-name-${id}"><span>기념일 이름</span><span class="field__hint">${A.MAX_NAME}자 이내</span></label>
        <input class="input" id="an-name-${id}" name="name" type="text" maxlength="${A.MAX_NAME}" value="${esc(name || "")}" placeholder="예) 처음 만난 날" autocomplete="off">
      </div>
      <div class="field">
        <label class="field__label" for="an-date-${id}">기준 날짜</label>
        <input class="input" id="an-date-${id}" name="date" type="date" value="${esc(d || "")}" max="${today}">
      </div>
      <p class="field__error" data-error role="alert"></p>`;

    const row = (a) => {
      const ms = A.milestones(a.date);
      return `
      <li class="anniv-item${a.primary ? " is-primary" : ""}" data-id="${esc(a.id)}">
        <div class="anniv-item__view">
          <div class="anniv-item__head">
            ${a.primary ? `<span class="badge badge--primary">${icon("sun")} 홈 대표</span>` : ""}
            <h3 class="anniv-item__name">${esc(a.name)}</h3>
            <p class="anniv-item__date">${date.long(a.date)} ${date.weekday(a.date)}</p>
          </div>
          <p class="anniv-item__count"><span class="dplus">D+</span><span data-elapsed="${a.date}">${A.format(A.elapsed(a.date))}</span><span class="unit">일째</span></p>
          <p class="anniv-item__next muted">다음 기념: ${A.format(ms.hundred.days)}일 (${date.dot(ms.hundred.date)}) · ${ms.year.years}주년 (${date.dot(ms.year.date)})</p>
          <div class="anniv-item__actions">
            ${a.primary ? "" : `<button class="btn btn--ghost btn--sm" type="button" data-act="primary">${icon("sun")} 홈 대표로</button>`}
            <button class="btn btn--ghost btn--sm" type="button" data-act="edit">${icon("edit")} 수정</button>
            <button class="btn btn--ghost btn--sm anniv-item__delete" type="button" data-act="delete">삭제</button>
          </div>
        </div>
        <form class="anniv-form anniv-item__edit" data-edit-form hidden novalidate>
          ${fields(a.id, a.name, a.date)}
          <div class="anniv-form__actions">
            <button class="btn btn--secondary" type="button" data-act="cancel">취소</button>
            <button class="btn btn--primary" type="submit">저장</button>
          </div>
        </form>
      </li>`;
    };

    return `
      <div class="admin-section-head">
        <h2 class="admin-section-title" id="admin-section-title">D-Day 관리</h2>
        <p class="muted">기준일 당일을 1일째(D+1)로 셉니다. 「홈 대표」로 정한 기념일이 홈 화면 한가운데에 크게 보여요.</p>
        <div class="sync-note" data-sync-note>${this.syncText(A.syncState())}</div>
      </div>

      <ul class="anniv-list" role="list">${list.map(row).join("")}</ul>

      <section class="anniv-add stamp" aria-labelledby="anniv-add-title">
        <h3 class="anniv-add__title" id="anniv-add-title">${icon("flower")} 새 기념일 추가</h3>
        <form class="anniv-form" data-add-form novalidate>
          ${fields("new", "", "")}
          <label class="check"><input type="checkbox" name="primary"> <span>홈 화면 대표 기념일로 정하기</span></label>
          <div class="anniv-form__actions">
            <button class="btn btn--primary btn--lg" type="submit">${icon("plus")} 추가하기</button>
          </div>
        </form>
      </section>`;
  },

  syncText(state) {
    const icon = JJ.icon("info");
    switch (state) {
      case "drive":       return "";
      case "unsupported": return `${icon}<span>지금은 <strong>이 기기에만</strong> 저장돼요. 두 사람이 함께 쓰려면 드라이브 서버(Apps Script)를 새 버전으로 업데이트해야 해요.</span>`;
      case "error":       return `${icon}<span>드라이브에 저장하지 못했어요. 이 기기에는 저장되어 있고, 다음에 수정할 때 다시 시도합니다.</span>`;
      default:            return `${icon}<span>미리보기 모드라 이 브라우저에만 저장돼요.</span>`;
    }
  },

  mount(root, params) {
    if (params.section === "knit-preview") return JJ.adminKnitPreview.mount(root);
    if (params.section === "studio") return JJ.adminStudio.mount(root);
    if (params.section === "cover") return JJ.cover.edit(root);
    if ((params.section || "dday") !== "dday") return;
    const A = JJ.anniv;
    const self = this;
    const rerender = () => JJ.router.render();

    const note = root.querySelector("[data-sync-note]");
    const onSync = (e) => { if (note) note.innerHTML = self.syncText(e.detail.state); };
    document.addEventListener("jj:anniv-sync", onSync);

    const readForm = (form) => ({ name: form.name.value, date: form.date.value, primary: form.primary ? form.primary.checked : false });
    function showError(form, err) {
      form.querySelector("[data-error]").textContent = err.message;
      form.querySelectorAll(".input").forEach((i) => i.removeAttribute("aria-invalid"));
      const target = err.field && form[err.field];
      if (target) { target.setAttribute("aria-invalid", "true"); target.focus(); }
    }

    const addForm = root.querySelector("[data-add-form]");
    addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      try {
        const a = A.add(readForm(addForm));
        JJ.toast(`「${a.name}」을(를) 추가했어요.`);
        rerender();
      } catch (err) { showError(addForm, err); }
    });

    let armed = null;
    root.querySelector(".anniv-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const li = btn.closest(".anniv-item");
      const id = li.dataset.id;
      const view = li.querySelector(".anniv-item__view");
      const form = li.querySelector("[data-edit-form]");
      switch (btn.dataset.act) {
        case "primary":
          A.setPrimary(id);
          JJ.toast("홈 화면 대표 기념일을 바꿨어요.");
          rerender();
          break;
        case "edit":
          JJ.motion.resize(form.parentElement, () => { view.hidden = true; form.hidden = false; }); form.name.focus();
          break;
        case "cancel":
          JJ.motion.resize(form.parentElement, () => { form.hidden = true; view.hidden = false; });
          break;
        case "delete":
          if (armed !== id) {
            armed = id;
            btn.textContent = "한 번 더 누르면 삭제";
            btn.classList.add("is-armed");
            setTimeout(() => { if (armed === id) { armed = null; btn.textContent = "삭제"; btn.classList.remove("is-armed"); } }, 4000);
            return;
          }
          A.remove(id);
          JJ.toast("기념일을 삭제했어요.");
          rerender();
          break;
      }
    });

    root.querySelectorAll("[data-edit-form]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        try {
          A.update(form.closest(".anniv-item").dataset.id, readForm(form));
          JJ.toast("기념일을 수정했어요.");
          rerender();
        } catch (err) { showError(form, err); }
      });
    });

    return () => document.removeEventListener("jj:anniv-sync", onSync);
  },
};

