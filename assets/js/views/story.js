/**
 * 우리의 이야기 — 처음 만난 날 / 특별한 기념일 / 함께한 여행 / 기억하고 싶은 순간
 * 이번 단계에서는 기존 기록과 설정값을 엮어 보여주는 기본 구성입니다.
 */
JJ.views.story = {
  title: "우리의 이야기",
  nav: "story",
  render() {
    const { esc, icon, ui, store, date, config } = JJ;
    const since = config.togetherSince;
    const days = date.daysTogether(since);
    const first = store.memories({ order: "asc" })[0];
    const anniversaries = store.memories({ album: "anniversary", order: "asc" });
    const trips = store.memories({ album: "travel", order: "asc" });
    const moments = store.moments();

    // 다가오는 기념일: 다음 100일 단위 + 다음 주년
    const nextHundred = Math.ceil((days + 1) / 100) * 100;
    const hundredISO = date.addDays(since, nextHundred - 1);
    const start = date.parse(since);
    const todayD = date.today();
    let yearN = todayD.getFullYear() - start.getFullYear();
    let yearISO = date.toISO(new Date(start.getFullYear() + yearN, start.getMonth(), start.getDate()));
    if (date.diffDays(yearISO) < 0) { yearN += 1; yearISO = date.toISO(new Date(start.getFullYear() + yearN, start.getMonth(), start.getDate())); }
    const upcoming = [
      { label: `${JJ.num(nextHundred)}일`, iso: hundredISO },
      { label: `${yearN}주년`, iso: yearISO },
    ].sort((a, b) => (a.iso < b.iso ? -1 : 1));

    const dday = (iso) => { const n = date.diffDays(iso); return n === 0 ? "D-DAY" : `D-${n}`; };

    return `
      ${ui.pageHead({
        overline: "Our Story",
        title: "우리의 이야기",
        desc: "기록 하나하나가 모여 만든 두 사람의 이야기. 처음 만난 날부터 기억하고 싶은 작은 순간들까지.",
      })}

      <div class="container story-layout">
        <nav class="story-toc" aria-label="이야기 목차">
          <ol role="list">
            <li><a href="#chapter-1" data-chapter>01 <span>처음 만난 날</span></a></li>
            <li><a href="#chapter-2" data-chapter>02 <span>특별한 기념일</span></a></li>
            <li><a href="#chapter-3" data-chapter>03 <span>함께한 여행</span></a></li>
            <li><a href="#chapter-4" data-chapter>04 <span>기억하고 싶은 순간</span></a></li>
          </ol>
        </nav>

        <div class="story">
          <!-- 01 처음 만난 날 -->
          <section class="chapter" id="chapter-1" aria-labelledby="ch1">
            <p class="chapter__no">01</p>
            <h2 class="chapter__title" id="ch1">처음 만난 날</h2>
            <div class="first-day">
              ${first ? `<a class="first-day__media hover-zoom" href="#/memories/${esc(first.id)}">${ui.photo(first, { ratio: "tall" })}</a>` : ""}
              <div class="first-day__body">
                <p class="first-day__date serif">${date.long(since)}</p>
                <p class="muted">${date.weekday(since)} · 오늘로 ${JJ.num(days)}일째</p>
                ${first ? `<p class="first-day__text">${esc(first.story[0])}</p>
                <a class="link-arrow" href="#/memories/${esc(first.id)}">그날의 기록 ${icon("arrow")}</a>` : ""}
              </div>
            </div>
          </section>

          <!-- 02 특별한 기념일 -->
          <section class="chapter" id="chapter-2" aria-labelledby="ch2">
            <p class="chapter__no">02</p>
            <h2 class="chapter__title" id="ch2">특별한 기념일</h2>
            <div class="upcoming">
              ${upcoming.map((u) => `
                <div class="upcoming__item">
                  <span class="overline">다가오는 날</span>
                  <p class="upcoming__label serif">${esc(u.label)}</p>
                  <p class="muted">${date.long(u.iso)}</p>
                  <p class="upcoming__dday">${dday(u.iso)}</p>
                </div>`).join("")}
            </div>
            ${anniversaries.length ? "" : `<p class="muted chapter__empty">「기념일」 앨범으로 기록하면 이곳에 모입니다.</p>`}
            <ol class="rows" role="list">
              ${anniversaries.map((m) => `
                <li><a class="row" href="#/memories/${esc(m.id)}">
                  <time class="row__date" datetime="${m.date}">${date.dot(m.date)}</time>
                  <span class="row__title">${esc(m.title)}</span>
                  <span class="row__aside muted">${esc(m.place)}</span>
                </a></li>`).join("")}
            </ol>
          </section>

          <!-- 03 함께한 여행 -->
          <section class="chapter" id="chapter-3" aria-labelledby="ch3">
            <p class="chapter__no">03</p>
            <h2 class="chapter__title" id="ch3">함께한 여행</h2>
            <p class="chapter__lead">${trips.length ? `지금까지 ${trips.length}번 함께 떠났습니다.` : "「여행」 앨범으로 기록한 곳들이 이곳에 모입니다."}</p>
            <div class="trips">
              ${trips.map((m, i) => `
                <a class="trip hover-zoom" href="#/memories/${esc(m.id)}">
                  ${ui.photo(m, { ratio: "square" })}
                  <div>
                    <span class="trip__no">No. ${String(i + 1).padStart(2, "0")}</span>
                    <p class="trip__place serif">${esc(m.place)}</p>
                    <p class="muted">${date.dot(m.date)}</p>
                  </div>
                </a>`).join("")}
            </div>
          </section>

          <!-- 04 기억하고 싶은 순간 -->
          <section class="chapter" id="chapter-4" aria-labelledby="ch4">
            <p class="chapter__no">04</p>
            <h2 class="chapter__title" id="ch4">기억하고 싶은 순간</h2>
            ${moments.length ? "" : `<p class="muted chapter__empty">아직 적어 둔 문장이 없어요.</p>`}
            <ul class="moments" role="list">
              ${moments.map((mo) => `
                <li class="moment">
                  <blockquote class="moment__text serif">${esc(mo.text)}</blockquote>
                  <time class="moment__date muted" datetime="${mo.date}">${date.long(mo.date)}</time>
                </li>`).join("")}
            </ul>
            <div class="notice" style="margin-top:var(--sp-6)">
              ${icon("info")}
              <p>이 장의 문장을 직접 추가·편집하는 기능은 다음 단계에서 제공될 예정입니다.</p>
            </div>
          </section>
        </div>
      </div>
    `;
  },
  mount(root) {
    const links = root.querySelectorAll("[data-chapter]");
    links.forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const t = root.querySelector(a.getAttribute("href"));
        if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
      })
    );
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === "#" + en.target.id));
      }),
      { rootMargin: "-35% 0px -55% 0px" }
    );
    root.querySelectorAll(".chapter").forEach((c) => io.observe(c));
    return () => io.disconnect();
  },
};
