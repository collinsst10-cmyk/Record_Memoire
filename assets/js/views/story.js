/**
 * 우리의 이야기 — 처음 만난 날 / 특별한 기념일 / 함께한 여행 / 기억하고 싶은 순간
 * 기념일은 JJ.anniv(경과 일수, D+)를 사용합니다. 남은 날 세기(D-)는 쓰지 않습니다.
 */
JJ.views.story = {
  title: "우리의 이야기",
  nav: "story",
  render() {
    const { esc, icon, ui, store, date } = JJ;
    const A = JJ.anniv;
    const main = A.primary();
    const since = main ? main.date : JJ.config.togetherSince;
    const days = A.elapsed(since);
    const first = store.memories({ order: "asc" })[0];
    const annivs = A.all();
    const annivMemories = store.memories({ album: "anniversary", order: "asc" });
    const trips = store.memories({ album: "travel", order: "asc" });
    const moments = store.moments();

    const chapterHead = (no, title, id) => `
      <p class="chapter__no">${icon("flower")} Chapter ${no}</p>
      <h2 class="chapter__title" id="${id}">${title}</h2>`;

    return `
      ${JJ.menuTabs.strip("diary", "story")}
      ${ui.pageHead({
        overline: "Our Story",
        title: "우리의 이야기",
        desc: "우리만의 특별한 순간을 모아요.",
        ornament: "botanical",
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
          <!-- 영역별로 넘겨 보기 (사용자 요청 2026-12-05, page-deck.js): 장 하나 = 영역 하나 -->
          <!-- 01 처음 만난 날 -->
          <section class="chapter pg-sec story-pg" id="chapter-1" aria-labelledby="ch1" data-pg-sec="처음 만난 날">
            ${chapterHead("01", "처음 만난 날", "ch1")}
            <div class="first-day">
              ${first ? `<a class="first-day__media postcard hover-zoom" href="#/memories/${esc(first.id)}">${ui.photo(first, { ratio: "tall", size: "full" })}</a>` : ""}
              <div class="first-day__body">
                <p class="first-day__date">${date.long(since)}</p>
                <p class="muted">${date.weekday(since)} · 오늘로 <strong class="first-day__days">D+<span data-elapsed="${since}">${A.format(days)}</span></strong></p>
                ${first && first.story && first.story[0] ? `<p class="first-day__text">${esc(first.story[0])}</p>` : ""}
                ${first ? `<a class="link-arrow" href="#/memories/${esc(first.id)}">그날의 기록 ${icon("arrow")}</a>` : ""}
              </div>
            </div>
          </section>

          <!-- 02 특별한 기념일 -->
          <section class="chapter pg-sec story-pg" id="chapter-2" aria-labelledby="ch2" data-pg-sec="특별한 기념일">
            ${chapterHead("02", "특별한 기념일", "ch2")}
            <ul class="anniv-mini" role="list">
              ${annivs.map((a) => `
                <li class="anniv-mini__item${a.primary ? " is-primary" : ""}">
                  <span class="anniv-mini__name">${a.primary ? icon("sun") : ""}${esc(a.name)}</span>
                  <span class="anniv-mini__date">${date.dot(a.date)}</span>
                  <span class="anniv-mini__num">D+<span data-elapsed="${a.date}">${A.format(A.elapsed(a.date))}</span></span>
                </li>`).join("")}
            </ul>
            <p class="chapter__more"><a class="link-arrow" href="#/admin/dday">기념일 추가 · 수정 ${icon("arrow")}</a></p>

            ${annivMemories.length ? `<h3 class="chapter__sub">기념일의 기록</h3>` : `<p class="muted chapter__empty">「기념일」 앨범으로 기록하면 이곳에 모입니다.</p>`}
            <ol class="rows" role="list">
              ${annivMemories.map((m) => `
                <li><a class="row" href="#/memories/${esc(m.id)}">
                  <time class="row__date" datetime="${m.date}">${date.dot(m.date)}</time>
                  <span class="row__title">${esc(m.title)}</span>
                  <span class="row__aside muted">${esc(m.place || "")}</span>
                </a></li>`).join("")}
            </ol>
          </section>

          <!-- 03 함께한 여행 -->
          <section class="chapter pg-sec story-pg" id="chapter-3" aria-labelledby="ch3" data-pg-sec="함께한 여행">
            ${chapterHead("03", "함께한 여행", "ch3")}
            <p class="chapter__lead">${trips.length ? `지금까지 ${trips.length}번 함께 떠났습니다.` : "「여행」 앨범으로 기록한 곳들이 이곳에 모입니다."}</p>
            <div class="trips">
              ${trips.map((m, i) => `
                <a class="trip stamp hover-zoom" href="#/memories/${esc(m.id)}">
                  ${ui.photo(m, { ratio: "square" })}
                  <div class="trip__body">
                    <span class="trip__no">No. ${String(i + 1).padStart(2, "0")}</span>
                    <p class="trip__place">${esc(m.place || m.title)}</p>
                    <p class="trip__date">${date.dot(m.date)}</p>
                  </div>
                </a>`).join("")}
            </div>
          </section>

          <!-- 04 기억하고 싶은 순간 -->
          <section class="chapter pg-sec story-pg" id="chapter-4" aria-labelledby="ch4" data-pg-sec="기억하고 싶은 순간">
            ${chapterHead("04", "기억하고 싶은 순간", "ch4")}
            ${moments.length ? "" : `<p class="muted chapter__empty">아직 적어 둔 문장이 없어요.</p>`}
            <ul class="moments" role="list">
              ${moments.map((mo) => `
                <li class="moment">
                  <blockquote class="moment__text">${esc(mo.text)}</blockquote>
                  <time class="moment__date" datetime="${mo.date}">${date.long(mo.date)}</time>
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
