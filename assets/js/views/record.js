/**
 * 추억 기록하기 — 사진 중심 입력 화면
 * ---------------------------------------------------------
 * 공통: 사진 선택/촬영/드래그 미리보기, 대표 사진 지정, 삭제, 입력 검증, 글자 수
 * 클라우드 모드: 사진을 줄여 구글 드라이브에 올리고 기록을 저장한 뒤 상세 화면으로 이동
 * 미리보기 모드: 저장 없이 결과 미리보기만 표시
 */
JJ.views.record = {
  title: "추억 기록",
  nav: "",
  MAX_PHOTOS: 20,

  render(params) {
    const { esc, icon, store, date, config } = JJ;
    const q = params.query || {};
    const albums = store.albums();
    const selected = albums.some((a) => a.id === q.album) ? q.album : config.defaultAlbum;
    const todayISO = date.toISO(date.today());

    return `
      <div class="record container">
        <header class="record__head">
          <a class="btn btn--ghost btn--sm" href="#/" data-cancel>${icon("back")} 돌아가기</a>
          <div>
            <span class="overline">New Memory</span>
            <h1 class="page-head__title">새로운 추억 기록하기</h1>
          </div>
        </header>

        <form class="record__form" id="record-form" novalidate>
          <!-- 사진 -->
          <section class="record__photos" aria-labelledby="photo-label">
            <div class="field__label"><span id="photo-label">사진</span><span class="field__hint" data-photo-count>0 / ${this.MAX_PHOTOS}장</span></div>

            <div class="dropzone" data-dropzone>
              <input class="visually-hidden" type="file" id="photo-input" accept="image/*" multiple>
              <input class="visually-hidden" type="file" id="camera-input" accept="image/*" capture="environment">
              <div class="dropzone__empty">
                <span class="dropzone__icon">${icon("image")}</span>
                <p class="dropzone__title serif">그날의 사진을 놓아 주세요</p>
                <p class="dropzone__desc">여기로 끌어 놓거나 아래 버튼으로 선택할 수 있어요. 첫 번째 사진이 대표 사진이 됩니다.</p>
                <div class="dropzone__actions">
                  <label class="btn btn--primary" for="photo-input">${icon("image")} 사진 선택</label>
                  <label class="btn btn--secondary dropzone__camera" for="camera-input">${icon("camera")} 카메라로 촬영</label>
                </div>
              </div>
              <div class="thumbs" data-thumbs hidden></div>
            </div>
          </section>

          <!-- 내용 -->
          <section class="record__fields">
            <div class="field">
              <label class="field__label" for="f-title"><span>추억 제목<span class="req" aria-hidden="true">*</span></span><span class="field__hint" data-count-for="f-title">0 / 40</span></label>
              <input class="input input--title" id="f-title" name="title" type="text" maxlength="40" placeholder="이날을 한 문장으로 남긴다면" required autocomplete="off">
              <p class="field__error" id="f-title-err" aria-live="polite"></p>
            </div>

            <div class="field-row">
              <div class="field">
                <label class="field__label" for="f-date"><span>날짜<span class="req" aria-hidden="true">*</span></span></label>
                <div class="input-icon">${icon("calendar")}<input class="input" id="f-date" name="date" type="date" value="${todayISO}" max="${todayISO}" required></div>
                <p class="field__error" id="f-date-err" aria-live="polite"></p>
              </div>
              <div class="field">
                <label class="field__label" for="f-place">장소</label>
                <div class="input-icon">${icon("pin")}<input class="input" id="f-place" name="place" type="text" maxlength="40" placeholder="예) 제주 구좌읍" autocomplete="off"></div>
              </div>
            </div>

            <fieldset class="field fieldset">
              <legend class="field__label">앨범 분류</legend>
              <div class="chip-group">
                ${albums.map((a) => `
                  <span>
                    <input class="chip-input" type="radio" name="album" id="album-${a.id}" value="${a.id}" ${a.id === selected ? "checked" : ""}>
                    <label class="chip" for="album-${a.id}">${esc(a.name)}</label>
                  </span>`).join("")}
              </div>
            </fieldset>

            <div class="field">
              <label class="field__label" for="f-story"><span>이야기 · 메모</span><span class="field__hint" data-count-for="f-story">0 / 2000</span></label>
              <textarea class="textarea" id="f-story" name="story" maxlength="2000" placeholder="그날의 날씨, 나눈 대화, 기억하고 싶은 작은 장면들을 적어 주세요."></textarea>
            </div>

            ${JJ.cloud.enabled
              ? `<div class="notice">${icon("info")}<p>저장하면 사진과 글이 구글 드라이브의 「Record JJ」 폴더에 보관돼요. 사진은 긴 변 1920px로 줄여서 올립니다.</p></div>`
              : `<div class="notice">${icon("info")}<p>지금은 미리보기 모드라 <strong>기록이 실제로 저장되지 않습니다.</strong> 제출하면 이 화면에서 결과를 미리 볼 수 있고, 새로고침하면 사라집니다.</p></div>`}

            <p class="field__error record__error" data-save-error role="alert"></p>

            <div class="record__submit">
              <a class="btn btn--secondary btn--lg" href="#/" data-cancel>취소</a>
              <button class="btn btn--primary btn--lg" type="submit" data-submit>${icon("check")} <span data-submit-label>${JJ.cloud.enabled ? "기록 저장하기" : "기록 미리보기"}</span></button>
            </div>
          </section>
        </form>

        <section class="record__result" id="record-result" hidden aria-live="polite"></section>
      </div>
    `;
  },

  mount(root) {
    const self = this;
    const { esc, icon, date, store } = JJ;
    const form = root.querySelector("#record-form");
    const result = root.querySelector("#record-result");
    const dropzone = root.querySelector("[data-dropzone]");
    const thumbs = root.querySelector("[data-thumbs]");
    const photoCount = root.querySelector("[data-photo-count]");
    const inputs = [root.querySelector("#photo-input"), root.querySelector("#camera-input")];

    let photos = []; // { id, url, name }
    let dirty = false;

    /* ----- 사진 ----- */
    function addFiles(fileList) {
      const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
      const room = self.MAX_PHOTOS - photos.length;
      if (!files.length) return;
      if (files.length > room) JJ.toast(`사진은 최대 ${self.MAX_PHOTOS}장까지 추가할 수 있어요.`);
      files.slice(0, Math.max(room, 0)).forEach((f) => {
        photos.push({ id: Math.random().toString(36).slice(2), url: URL.createObjectURL(f), name: f.name, file: f });
      });
      dirty = true;
      renderThumbs();
    }

    function renderThumbs() {
      const has = photos.length > 0;
      dropzone.classList.toggle("has-photos", has);
      thumbs.hidden = !has;
      photoCount.textContent = `${photos.length} / ${self.MAX_PHOTOS}장`;
      thumbs.innerHTML =
        photos.map((p, i) => `
          <div class="thumb${i === 0 ? " is-cover" : ""}">
            <img src="${p.url}" alt="${esc(p.name)}">
            ${i === 0 ? `<span class="thumb__badge">대표</span>` : `<button type="button" class="thumb__cover" data-cover="${p.id}">대표로</button>`}
            <button type="button" class="thumb__remove" data-remove="${p.id}" aria-label="${esc(p.name)} 삭제">${icon("close")}</button>
          </div>`).join("") +
        (photos.length < self.MAX_PHOTOS
          ? `<label class="thumb thumb--add" for="photo-input">${icon("plus")}<span>추가</span></label>`
          : "");
    }

    thumbs.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-remove]");
      const cv = e.target.closest("[data-cover]");
      if (rm) {
        const p = photos.find((x) => x.id === rm.dataset.remove);
        if (p) URL.revokeObjectURL(p.url);
        photos = photos.filter((x) => x.id !== rm.dataset.remove);
        renderThumbs();
      } else if (cv) {
        const i = photos.findIndex((x) => x.id === cv.dataset.cover);
        if (i > 0) photos.unshift(photos.splice(i, 1)[0]);
        renderThumbs();
      }
    });

    inputs.forEach((inp) => inp.addEventListener("change", () => { addFiles(inp.files); inp.value = ""; }));

    ["dragenter", "dragover"].forEach((ev) =>
      dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add("is-dragging"); })
    );
    ["dragleave", "drop"].forEach((ev) =>
      dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove("is-dragging"); })
    );
    dropzone.addEventListener("drop", (e) => addFiles(e.dataTransfer && e.dataTransfer.files));

    /* ----- 글자 수 ----- */
    root.querySelectorAll("[data-count-for]").forEach((el) => {
      const field = root.querySelector("#" + el.dataset.countFor);
      const max = field.getAttribute("maxlength");
      const update = () => (el.textContent = `${field.value.length} / ${JJ.num(max)}`);
      field.addEventListener("input", () => { update(); dirty = true; clearError(field); });
      update();
    });
    form.addEventListener("input", () => (dirty = true));

    /* ----- 검증 ----- */
    function setError(field, msg) {
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", field.id + "-err");
      root.querySelector("#" + field.id + "-err").textContent = msg;
    }
    function clearError(field) {
      const err = root.querySelector("#" + field.id + "-err");
      if (!err) return;
      field.removeAttribute("aria-invalid");
      err.textContent = "";
    }
    root.querySelector("#f-date").addEventListener("change", (e) => clearError(e.target));

    function validate() {
      const title = form.title;
      const d = form.date;
      let firstBad = null;
      if (!title.value.trim()) { setError(title, "제목을 입력해 주세요."); firstBad = firstBad || title; }
      if (!d.value) { setError(d, "날짜를 선택해 주세요."); firstBad = firstBad || d; }
      else if (d.value > d.max) { setError(d, "오늘 이후의 날짜는 선택할 수 없어요."); firstBad = firstBad || d; }
      if (firstBad) firstBad.focus();
      return !firstBad;
    }

    /* ----- 제출 ----- */
    const submitBtn = form.querySelector("[data-submit]");
    const submitLabel = form.querySelector("[data-submit-label]");
    const saveError = form.querySelector("[data-save-error]");
    let saving = false;

    // 클라우드 모드: 사진 업로드 → 기록 저장 → 상세 화면으로 이동
    async function saveToDrive(draft, paragraphs) {
      saving = true;
      submitBtn.disabled = true;
      saveError.textContent = "";
      const uploaded = [];
      let saved = false;
      try {
        for (let i = 0; i < photos.length; i++) {
          submitLabel.textContent = `사진 올리는 중 ${i + 1}/${photos.length}`;
          uploaded.push(await JJ.cloud.uploadPhoto(photos[i].file));
        }
        submitLabel.textContent = "기록 저장 중…";
        const memory = await JJ.cloud.saveMemory({
          title: draft.title,
          date: draft.date,
          place: draft.place,
          album: draft.album,
          story: paragraphs,
          excerpt: (paragraphs[0] || "").slice(0, 120),
          photos: uploaded,
        });
        saved = true;
        dirty = false;
        JJ.toast("추억을 기록했어요.");
        JJ.router.go("/memories/" + memory.id);
      } catch (err) {
        // 기록 저장에 실패하면 먼저 올라간 사진은 정리 (드라이브 휴지통으로)
        if (!saved && uploaded.length) JJ.cloud.discard(uploaded);
        saveError.textContent = `저장하지 못했어요. ${err.message}`;
        submitLabel.textContent = "다시 저장하기";
        submitBtn.disabled = false;
      } finally {
        saving = false;
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (saving || !validate()) return;

      const draft = {
        title: form.title.value.trim(),
        date: form.date.value,
        place: form.place.value.trim(),
        album: form.album.value,
        story: form.story.value.trim(),
        photos: photos.map((p) => p.url),
      };
      const paragraphs = draft.story ? draft.story.split(/\n{2,}|\n/).map((s) => s.trim()).filter(Boolean) : [];

      if (JJ.cloud.enabled) { saveToDrive(draft, paragraphs); return; }

      // 미리보기 모드: 저장 없이 결과만 보여줌
      result.innerHTML = `
        <div class="preview">
          <div class="preview__head">
            <span class="overline">Preview</span>
            <h2 class="section-head__title">이렇게 기록될 예정이에요</h2>
            <p class="muted">아직 저장되지 않은 미리보기입니다.</p>
          </div>
          <article class="preview__card">
            ${draft.photos[0]
              ? `<figure class="photo photo--wide"><img src="${draft.photos[0]}" alt="${esc(draft.title)}"></figure>`
              : JJ.ui.photo("stone", { ratio: "wide", label: "대표 사진 없음" })}
            <div class="preview__body">
              <span class="tag">${esc(store.albumName(draft.album))}</span>
              <h3 class="detail__title">${esc(draft.title)}</h3>
              <div class="detail__meta">
                <span>${icon("calendar")}${date.long(draft.date)} ${date.weekday(draft.date)}</span>
                ${draft.place ? `<span>${icon("pin")}${esc(draft.place)}</span>` : ""}
              </div>
              ${paragraphs.length ? `<div class="detail__story">${paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}</div>` : `<p class="muted">작성한 이야기가 없어요.</p>`}
              ${draft.photos.length > 1 ? `<div class="preview__thumbs">${draft.photos.slice(1).map((u) => `<img src="${u}" alt="">`).join("")}</div>` : ""}
            </div>
          </article>
          <div class="record__submit">
            <button type="button" class="btn btn--secondary btn--lg" data-edit>계속 수정하기</button>
            <a class="btn btn--primary btn--lg" href="#/memories">우리의 추억으로</a>
          </div>
        </div>`;
      JJ.motion.resize(form.parentElement, () => { form.hidden = true; result.hidden = false; });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    result.addEventListener("click", (e) => {
      if (!e.target.closest("[data-edit]")) return;
      JJ.motion.resize(form.parentElement, () => { result.hidden = true; form.hidden = false; });
      form.title.focus();
    });

    /* ----- 취소 시 확인 -----
     * 브라우저 confirm() 창은 일부 환경(임베드 화면 등)에서 막히므로,
     * 작성 중이면 첫 번째 클릭에서 안내만 하고 4초 안에 한 번 더 누르면 나갑니다. */
    let armedUntil = 0;
    root.querySelectorAll("[data-cancel]").forEach((a) =>
      a.addEventListener("click", (e) => {
        if (!dirty || Date.now() < armedUntil) return;
        e.preventDefault();
        e.stopPropagation();
        armedUntil = Date.now() + 4000;
        JJ.toast("작성 중인 내용이 사라져요. 나가려면 한 번 더 눌러 주세요.");
      })
    );

    // 화면을 떠날 때 미리보기용 이미지 메모리 해제
    return () => photos.forEach((p) => URL.revokeObjectURL(p.url));
  },
};
