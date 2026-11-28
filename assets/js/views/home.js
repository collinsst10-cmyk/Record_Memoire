/** 홈 표지 */
JJ.views.home = {
  fullTitle: true, // 탭 제목에 사이트 이름(Record JJ)을 붙이지 않음
  title() { return `${JJ.config.peopleEn[0]} & ${JJ.config.peopleEn[1]} — 우리의 기록`; },
  nav: "home",
  render() {
    const { esc, icon, ui, store, date, config } = JJ;
    const A = JJ.anniv;
    const feat = store.featured();
    const main = A.primary();
    const since = main ? main.date : config.togetherSince;
    const days = A.format(A.elapsed(since));
    const [sy, sm, sd] = since.split("-").map(Number);
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const sinceEn = `${MONTHS[sm - 1]} ${sd}, ${sy}`; // 예) April 8, 2023 (대문자는 CSS)
    const names = `${esc(config.peopleEn[0])} and ${esc(config.peopleEn[1])}`;

    const n0 = esc(config.peopleEn[0]), n1 = esc(config.peopleEn[1]);

    return `
      <section class="hero3" aria-label="${names}">
        <div class="container hero3__inner hero3__inner--editorial">
          ${ui.pageHead({ overline: "Home", title: "우리의 공간", desc: "두 사람의 소중한 시간을 담는 곳", ornament: "sun", embedded: true })}
          <!-- 대표 사진 영역: 배경 아치 · 사진 · 꽃다발 그림 · 색 점 (JJ.ui.heroPhoto, components.js) -->
          <div class="hero3__visual">
            ${ui.heroPhoto({
              memory: feat,
              href: feat ? `#/memories/${feat.id}` : "#/new",
              label: feat ? `${feat.title} 기록 보기` : "첫 추억 기록하기",
            })}
          </div>

          <div class="hero3__text">
            <p class="hero3__names">${n0} &amp; ${n1}</p>
            <p class="hero3__date"><span>${sinceEn}</span><span class="hero3__sep" aria-hidden="true"></span><span>D+<span data-elapsed="${since}">${days}</span></span></p>

            <p class="hero3__lead">함께 걸어온 날들을 사진과 글로 모아 두었어요. 웃음과 설렘, 평범했던 하루까지. 시간이 지나 다시 펼쳤을 때 그날의 공기까지 떠오를 수 있도록.</p>
            <div class="hero3__actions">
              <a class="btn editorial-button" href="#/story">우리의 이야기 보기</a>
              <a class="btn editorial-button editorial-button--icon" href="#/new" aria-label="새로운 추억 기록하기">${icon("plus")}</a>
            </div>
            ${this.weekNote()}
            ${JJ.views.maji.homeLink()}
          </div>
        </div>
      </section>
    `;
  },
  /* 이번 주 일정 알림 — "12월 1주 일정" (월요일 시작, 목요일이 속한 달 기준)
     닫으면 그 주 동안만 숨고, 다음 주가 되면 새 주차로 다시 나타남 */
  NOTE_KEY: "jj.weekNote.hidden",
  weekNote() {
    const { esc, icon } = JJ;
    const E = JJ.events;
    const today = JJ.anniv.todayISO();
    const w = E.thisWeek(today);
    try { if (localStorage.getItem(this.NOTE_KEY) === w.key) return ""; } catch (e) {}
    const left = w.events.filter((e) => (e.end || e.date) >= today);
    const names = ["월", "화", "수", "목", "금", "토", "일"];
    const when = (e) => {
      if (e.date < today) return "진행 중";
      const [, m, d] = e.date.split("-").map(Number);
      return `${m}/${d}(${names[E.weekday(e.date)]}) ${E.timeLabel(e)}`;
    };
    const sub = left.length ? `남은 일정 ${left.length}개`
      : w.events.length ? "이번 주 일정을 모두 마쳤어요" : "아직 등록된 일정이 없어요";
    return `
      <aside class="week-note" aria-label="${esc(w.label)} 일정 알림">
        <span class="week-note__icon" aria-hidden="true">${icon(left.length ? "calendar" : "check")}</span>
        <div class="week-note__body">
          <p class="week-note__title">${esc(w.label)} 일정 <span class="week-note__count">${w.events.length}</span></p>
          <p class="week-note__sub">${JJ.date.monthDay(w.start)} – ${JJ.date.monthDay(w.end)} · ${sub}</p>
          ${left.length ? `
          <ul class="week-note__list" role="list">
            ${left.slice(0, 3).map((e) => `
              <li>
                <span class="week-note__when">${esc(when(e))}</span>
                <span class="week-note__what">${esc(e.title)}</span>
                <span class="who who--${esc(e.who || "both")}">${esc(E.whoLabel(e.who))}</span>
              </li>`).join("")}
          </ul>
          ${left.length > 3 ? `<p class="week-note__more">외 ${left.length - 3}개</p>` : ""}` : ""}
          <a class="week-note__link" href="#/schedule">${left.length || w.events.length ? "일정 보기" : "일정 추가하기"} ${icon("arrow")}</a>
        </div>
        <button class="icon-btn week-note__close" type="button" data-week-note-close="${esc(w.key)}" aria-label="이번 주 일정 알림 닫기">${icon("close")}</button>
      </aside>`;
  },

  mount(root) {
    const stopCover = JJ.cover.play(root);
    const self = this;
    const close = root.querySelector("[data-week-note-close]");
    if (close) close.addEventListener("click", () => {
      try { localStorage.setItem(self.NOTE_KEY, close.dataset.weekNoteClose); } catch (e) {}
      const note = close.closest(".week-note");
      note.classList.add("is-leaving");
      setTimeout(() => note.remove(), 250);
    });
    // 다른 사람이 일정을 바꾸면 알림도 새로
    const onEvents = () => JJ.router.render();
    document.addEventListener("jj:events", onEvents);

    const footer = document.querySelector(".site-footer");
    const wasHidden = footer ? footer.hidden : false;
    if (footer) footer.hidden = true;
    return () => {
      stopCover();
      document.removeEventListener("jj:events", onEvents);
      if (footer) footer.hidden = wasHidden;
    };
  },
};

