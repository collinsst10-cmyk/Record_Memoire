/**
 * 기념일 관리 — 경과 일수(D+) 기준일 등록 · 수정 · 삭제 · 대표 지정
 */
JJ.views.anniversaries = {
  title: "기념일",
  nav: "story",

  render() {
    const { esc, icon, ui, date } = JJ;
    const A = JJ.anniv;
    const list = A.all();
    const today = A.todayISO();

    const card = (a) => {
      const n = A.elapsed(a.date);
      const ms = A.milestones(a.date);
      return `
      <li class="anniv-item${a.primary ? " is-primary" : ""}" data-id="${esc(a.id)}">
        <div class="anniv-item__view">
          <div class="anniv-item__head">
            ${a.primary ? `<span class="badge badge--primary">${icon("sun")} 대표</span>` : ""}
            <h3 class="anniv-item__name">${esc(a.name)}</h3>
            <p class="anniv-item__date">${date.long(a.date)} ${date.weekday(a.date)}</p>
          </div>
          <p class="anniv-item__count"><span class="dplus">D+</span><span data-elapsed="${a.date}">${A.format(n)}</span><span class="unit">일째</span></p>
          <p class="anniv-item__next muted">다음 기념: ${A.format(ms.hundred.days)}일 (${date.dot(ms.hundred.date)}) · ${ms.year.years}주년 (${date.dot(ms.year.date)})</p>
          <div class="anniv-item__actions">
            ${a.primary ? "" : `<button class="btn btn--ghost btn--sm" type="button" data-act="primary">대표로 정하기</button>`}
            <button class="btn btn--ghost btn--sm" type="button" data-act="edit">수정</button>
            <button class="btn btn--ghost btn--sm anniv-item__delete" type="button" data-act="delete">삭제</button>
          </div>
        </div>
        <form class="anniv-form anniv-item__edit" data-edit-form hidden novalidate>
          ${fields(a.id, a.name, a.date, today)}
          <div class="anniv-form__actions">
            <button class="btn btn--secondary" type="button" data-act="cancel">취소</button>
            <button class="btn btn--primary" type="submit">저장</button>
          </div>
        </form>
      </li>`;
    };

    function fields(id, name, d, max) {
      return `
        <div class="field">
          <label class="field__label" for="an-name-${id}"><span>기념일 이름</span><span class="field__hint">${JJ.anniv.MAX_NAME}자 이내</span></label>
          <input class="input" id="an-name-${id}" name="name" type="text" maxlength="${JJ.anniv.MAX_NAME}" value="${esc(name || "")}" placeholder="예) 처음 만난 날" autocomplete="off">
        </div>
        <div class="field">
          <label class="field__label" for="an-date-${id}">기준 날짜</label>
          <input class="input" id="an-date-${id}" name="date" type="date" value="${esc(d || "")}" max="${max}">
        </div>
        <p class="field__error" data-error role="alert"></p>`;
    }

    return `
      ${ui.pageHead({
        overline: "Anniversaries",
        title: "기념일",
        desc: "함께 지나온 날을 세어 봅니다. 기준일을 1일째로 세고, 날짜가 바뀌면 숫자도 저절로 바뀌어요.",
      })}
      <div class="container container--narrow anniv-page">
        <ul class="anniv-list" role="list">${list.map(card).join("")}</ul>

        <section class="anniv-add stamp" aria-labelledby="anniv-add-title">
          <h2 class="anniv-add__title" id="anniv-add-title">${icon("flower")} 새 기념일 추가</h2>
          <form class="anniv-form" data-add-form novalidate>
            ${fields("new", "", "", today)}
            <label class="check">
              <input type="checkbox" name="primary"> <span>홈 화면에 보여줄 대표 기념일로 정하기</span>
            </label>
            <div class="anniv-form__actions">
              <button class="btn btn--primary btn--lg" type="submit">${icon("plus")} 추가하기</button>
            </div>
          </form>
        </section>

        <div class="notice">
          ${icon("info")}
          <p>기념일은 지금 쓰는 이 기기(브라우저)에 저장됩니다. 다른 기기·조안의 화면과 함께 쓰려면 다음 단계에서 드라이브 동기화를 연결해야 해요.</p>
        </div>
      </div>
    `;
  },

  mount(root) {
    const A = JJ.anniv;
    const rerender = () => JJ.router.render();

    function readForm(form) {
      return { name: form.name.value, date: form.date.value, primary: form.primary ? form.primary.checked : false };
    }
    function showError(form, err) {
      const box = form.querySelector("[data-error]");
      box.textContent = err.message;
      form.querySelectorAll(".input").forEach((i) => i.removeAttribute("aria-invalid"));
      const target = err.field && form[err.field];
      if (target) { target.setAttribute("aria-invalid", "true"); target.focus(); }
    }

    // 추가
    const addForm = root.querySelector("[data-add-form]");
    addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      try {
        const a = A.add(readForm(addForm));
        JJ.toast(`「${a.name}」을(를) 추가했어요.`);
        rerender();
      } catch (err) { showError(addForm, err); }
    });

    // 항목별 동작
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
          JJ.toast("대표 기념일을 바꿨어요. 홈 화면에 표시됩니다.");
          rerender();
          break;
        case "edit":
          view.hidden = true;
          form.hidden = false;
          form.name.focus();
          break;
        case "cancel":
          form.hidden = true;
          view.hidden = false;
          break;
        case "delete":
          // 두 번 눌러야 삭제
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

    // 수정 저장
    root.querySelectorAll("[data-edit-form]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const id = form.closest(".anniv-item").dataset.id;
        try {
          A.update(id, readForm(form));
          JJ.toast("기념일을 수정했어요.");
          rerender();
        } catch (err) { showError(form, err); }
      });
    });
  },
};
