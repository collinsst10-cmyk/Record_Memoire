/**
 * 카페 아카이브 — 카카오맵 지도 · 사진 · 느낀 바 기록
 * ---------------------------------------------------------
 * - 카카오맵 JavaScript SDK(services 라이브러리 포함)를 동적으로 불러와
 *   방문한 카페를 지도 핀으로 표시하고, 장소 검색 및 지도 클릭 핀 지정을 지원합니다.
 * - kakaoMapKey 가 비어 있거나 오프라인일 때도 목록·사진·느낀 바·카카오맵 링크는 동작합니다.
 */
JJ.views.cafes = (function () {
  const esc = JJ.esc;
  const icon = JJ.icon;

  /* ---------- 카카오맵 SDK 로더 ---------- */
  let sdkPromise = null;
  function kakaoKey() {
    return String((window.JJ_CLOUD && window.JJ_CLOUD.kakaoMapKey) || "").trim();
  }
  function loadKakaoSdk() {
    const key = kakaoKey();
    if (!key) return Promise.reject(new Error("missing_key"));
    if (window.kakao && window.kakao.maps && window.kakao.maps.LatLng) {
      return Promise.resolve(window.kakao.maps);
    }
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-kakao-sdk="1"]');
      const onReady = () => {
        if (!window.kakao || !window.kakao.maps) {
          sdkPromise = null;
          reject(new Error("load_failed"));
          return;
        }
        window.kakao.maps.load(() => resolve(window.kakao.maps));
      };
      if (existing) {
        existing.addEventListener("load", onReady, { once: true });
        existing.addEventListener("error", () => { sdkPromise = null; reject(new Error("load_failed")); }, { once: true });
        return;
      }
      const s = document.createElement("script");
      s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&libraries=services&autoload=false`;
      s.async = true;
      s.dataset.kakaoSdk = "1";
      s.onload = onReady;
      s.onerror = () => { sdkPromise = null; reject(new Error("load_failed")); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }

  /* ---------- 커스텀 핀 SVG (네이비 기본 / 버터 햇살 선택) ---------- */
  function makeMarkerImage(maps, active) {
    const fill = active ? "#FFE08A" : "#1F3A5F";
    const stroke = "#1F3A5F";
    const inner = active ? "#1F3A5F" : "#FFFDF6";
    const w = active ? 36 : 30;
    const h = active ? 46 : 38;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 32 42">
      <path d="M16 2C8.8 2 3 7.8 3 15c0 9.6 13 24 13 24s13-14.4 13-24C29 7.8 23.2 2 16 2Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      <circle cx="16" cy="14.5" r="5" fill="${inner}"/>
    </svg>`;
    const url = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
    return new maps.MarkerImage(url, new maps.Size(w, h), { offset: new maps.Point(w / 2, h - 2) });
  }

  function mapLink(c) {
    if (c.placeUrl) return c.placeUrl;
    if (c.lat != null && c.lng != null) {
      return `https://map.kakao.com/link/map/${encodeURIComponent(c.name)},${c.lat},${c.lng}`;
    }
    return `https://map.kakao.com/link/search/${encodeURIComponent([c.name, c.address].filter(Boolean).join(" "))}`;
  }

  function photoHtml(c, opts) {
    const o = opts || {};
    const photos = c.photos || [];
    const entry = photos[o.index || 0];
    const cls = `photo${o.ratio ? " photo--" + o.ratio : ""}${o.className ? " " + o.className : ""}`;
    const alt = o.alt || c.name;
    if (entry && entry.id) {
      const localUrl = JJ.cafes.previewSrc(entry.id);
      if (localUrl) {
        return `<figure class="${cls}"><img src="${esc(localUrl)}" alt="${esc(alt)}" loading="lazy"></figure>`;
      }
      return JJ.ui.photo({ id: c.id, title: c.name, tone: c.tone || "sand", photos }, o);
    }
    return `
      <figure class="${cls} cafe-photo-empty" data-tone="${esc(c.tone || "sand")}" role="img" aria-label="${esc(c.name)} 사진 자리">
        <span class="cafe-photo-empty__mark" aria-hidden="true">${icon("coffee")}</span>
      </figure>`;
  }

  function starsHtml(rating) {
    if (!rating) return "";
    return `<span class="cafe-stars" aria-label="만족도 5점 만점에 ${rating}점">${"★".repeat(rating)}${"☆".repeat(5 - rating)}</span>`;
  }

  function syncText(state) {
    const info = icon("info");
    switch (state) {
      case "drive":       return `<span class="sync-note__dot is-ok"></span>구글 드라이브에 저장돼요. 두 사람이 다녀온 카페를 함께 봅니다.`;
      case "saving":      return `${info}<span>드라이브에 카페 기록을 저장하고 있어요…</span>`;
      case "unsupported": return `${info}<span>지금은 <strong>이 기기에만</strong> 저장돼요. 함께 보려면 드라이브 서버(Apps Script) 업데이트가 필요해요.</span>`;
      case "error":       return `${info}<span>드라이브와 연결하지 못했어요. 이 기기에는 저장되어 있어요.</span>`;
      default:            return `${info}<span>미리보기 모드예요. 예시 카페가 보이고, 추가한 사진·기록은 이 창에서만 유지돼요.</span>`;
    }
  }

  function renderCard(c, selectedId) {
    const count = (c.photos || []).length;
    const isSel = c.id === selectedId;
    return `
      <article class="cafe-card calm-card${isSel ? " is-selected" : ""}" data-cafe-id="${esc(c.id)}">
        <button type="button" class="cafe-card__media" data-open-detail="${esc(c.id)}" aria-label="${esc(c.name)} 자세히 보기">
          ${photoHtml(c, { ratio: "land" })}
          ${count > 1 ? `<span class="cafe-card__count">${icon("image")} ${count}</span>` : ""}
          ${c.sample ? `<span class="cafe-card__sample">예시</span>` : ""}
        </button>
        <div class="cafe-card__body">
          <div class="cafe-card__top">
            <time class="cafe-card__date" datetime="${esc(c.visitDate)}">${JJ.date.dot(c.visitDate)}</time>
            ${c.area ? `<span class="cafe-chip">${esc(c.area)}</span>` : ""}
            ${starsHtml(c.rating)}
          </div>
          <h3 class="cafe-card__title">
            <button type="button" class="cafe-card__title-btn" data-open-detail="${esc(c.id)}">${esc(c.name)}</button>
          </h3>
          ${c.address ? `<p class="cafe-card__addr">${icon("pin")} <span>${esc(c.address)}</span></p>` : ""}
          ${c.favoriteMenu ? `<p class="cafe-card__menu">추천 메뉴 · ${esc(c.favoriteMenu)}</p>` : ""}
          ${c.notes ? `<p class="cafe-card__notes">${esc(c.notes)}</p>` : ""}
          <div class="cafe-card__actions">
            ${c.lat != null && c.lng != null ? `<button type="button" class="btn btn--ghost btn--sm" data-focus-pin="${esc(c.id)}">${icon("pin")} 지도에서 보기</button>` : ""}
            <button type="button" class="btn btn--secondary btn--sm" data-open-detail="${esc(c.id)}">자세히 보기</button>
          </div>
        </div>
      </article>`;
  }

  return {
    title: "우리가 사랑한 카페",
    nav: "cafes",

    render() {
      return `
        ${JJ.ui.pageHead({
          overline: "Cafe Archive",
          title: "우리가 사랑한 카페",
          desc: "함께 다녀온 카페를 지도에 모아 두고, 사진과 그날의 기분을 천천히 남겨요.",
          ornament: "coffee",
          aside: `<button class="btn btn--primary" type="button" data-open-add>${icon("plus")} 카페 기록하기</button>`,
        })}
        <div class="container cafes-page">
          <div class="sync-note" data-sync-note>${syncText(JJ.cafes.syncState())}</div>

          <section class="cafe-toolbar calm-card" aria-label="카페 검색과 필터">
            <div class="cafe-toolbar__row">
              <div class="input-icon cafe-search">
                ${icon("coffee")}
                <input class="input input--pill" type="search" data-search placeholder="카페 이름, 동네, 메뉴, 느낌으로 찾기" autocomplete="off" aria-label="카페 검색">
              </div>
              <div class="seg" role="group" aria-label="정렬">
                <button type="button" class="seg__item is-active" data-sort="date-desc">최신순</button>
                <button type="button" class="seg__item" data-sort="rating">별점순</button>
                <button type="button" class="seg__item" data-sort="name">이름순</button>
              </div>
            </div>
            <nav class="chip-group cafe-areas" data-area-chips aria-label="지역별 보기"></nav>
          </section>

          <section class="cafe-map-card calm-card" aria-labelledby="cafe-map-title">
            <div class="cafe-map-head">
              <div>
                <h2 class="cafe-map-head__title" id="cafe-map-title">다녀온 카페 지도</h2>
                <p class="cafe-map-head__sub" data-map-summary>지도를 불러오고 있어요…</p>
              </div>
              <div class="cafe-map-head__actions">
                <button type="button" class="btn btn--secondary btn--sm" data-fit-bounds hidden>전체 카페 보기</button>
              </div>
            </div>
            <div class="cafe-map-stage">
              <div class="cafe-map-canvas" id="cafe-map" data-map-canvas></div>
              <div class="cafe-map-fallback" data-map-fallback hidden></div>
            </div>
            <div class="cafe-pin-card" data-pin-preview hidden></div>
          </section>

          <section aria-labelledby="cafe-list-title">
            <div class="section-head">
              <h2 class="section-head__title" id="cafe-list-title"><span class="overline">Visited</span>기록한 카페</h2>
              <span class="muted cafe-count" data-list-count></span>
            </div>
            <div data-cafe-list></div>
          </section>
        </div>

        <dialog class="cafe-dialog" data-detail-dialog aria-label="카페 상세 기록">
          <div class="cafe-dialog__inner" data-detail-body></div>
        </dialog>

        <dialog class="cafe-dialog cafe-form-dialog" data-form-dialog aria-label="카페 기록 작성">
          <div class="cafe-dialog__inner" data-form-body></div>
        </dialog>
      `;
    },

    mount(root, params) {
      const C = JJ.cafes;
      let alive = true;
      let area = "";
      let query = "";
      let sort = "date-desc";
      let selectedId = params && params.id ? params.id : "";
      let detailId = params && params.id ? params.id : "";
      let busy = false;

      const syncEl = root.querySelector("[data-sync-note]");
      const areaChipsEl = root.querySelector("[data-area-chips]");
      const searchEl = root.querySelector("[data-search]");
      const sortBtns = [...root.querySelectorAll("[data-sort]")];
      const mapSummaryEl = root.querySelector("[data-map-summary]");
      const fitBtn = root.querySelector("[data-fit-bounds]");
      const mapCanvas = root.querySelector("[data-map-canvas]");
      const mapFallback = root.querySelector("[data-map-fallback]");
      const pinPreviewEl = root.querySelector("[data-pin-preview]");
      const listEl = root.querySelector("[data-cafe-list]");
      const countEl = root.querySelector("[data-list-count]");
      const detailDlg = root.querySelector("[data-detail-dialog]");
      const detailBody = root.querySelector("[data-detail-body]");
      const formDlg = root.querySelector("[data-form-dialog]");
      const formBody = root.querySelector("[data-form-body]");

      /* ---------- 메인 지도 상태 ---------- */
      let kakaoMaps = null;
      let map = null;
      let markers = [];
      let activeOverlay = null;
      let mapStatus = "loading"; // loading | ready | missing_key | error

      function filtered() {
        return C.all({ area, query, order: sort });
      }

      function renderAreas() {
        const total = C.all().length;
        const areas = C.areas();
        const chips = [{ name: "", label: "전체", count: total }].concat(
          areas.map((a) => ({ name: a.name, label: a.name, count: a.count }))
        );
        areaChipsEl.innerHTML = chips
          .map(
            (c) =>
              `<button type="button" class="chip${c.name === area ? " is-active" : ""}" data-area="${esc(c.name)}" aria-pressed="${c.name === area}">${esc(c.label)} <span class="chip__count">${c.count}</span></button>`
          )
          .join("");
      }

      function renderPinPreview() {
        const c = selectedId ? C.get(selectedId) : null;
        if (!c) {
          pinPreviewEl.hidden = true;
          pinPreviewEl.innerHTML = "";
          return;
        }
        pinPreviewEl.hidden = false;
        pinPreviewEl.innerHTML = `
          <div class="cafe-pin-card__thumb">${photoHtml(c, { ratio: "square" })}</div>
          <div class="cafe-pin-card__copy">
            <div class="cafe-pin-card__meta">
              <strong>${esc(c.name)}</strong>
              ${c.area ? `<span class="cafe-chip">${esc(c.area)}</span>` : ""}
              ${starsHtml(c.rating)}
            </div>
            <p class="cafe-pin-card__sub">${esc(c.address || JJ.date.long(c.visitDate))}</p>
            ${c.notes ? `<p class="cafe-pin-card__note">${esc(c.notes)}</p>` : ""}
          </div>
          <div class="cafe-pin-card__actions">
            <a class="btn btn--ghost btn--sm" href="${esc(mapLink(c))}" target="_blank" rel="noopener noreferrer">${icon("external")} 카카오맵</a>
            <button type="button" class="btn btn--primary btn--sm" data-open-detail="${esc(c.id)}">자세히</button>
          </div>`;
        JJ.cloud.hydrate(pinPreviewEl);
      }

      function clearMarkers() {
        markers.forEach((m) => m.setMap(null));
        markers = [];
        if (activeOverlay) {
          activeOverlay.setMap(null);
          activeOverlay = null;
        }
      }

      function fitBounds(items) {
        if (!kakaoMaps || !map) return;
        const pinned = (items || filtered()).filter((c) => c.lat != null && c.lng != null);
        if (!pinned.length) return;
        if (pinned.length === 1) {
          map.setCenter(new kakaoMaps.LatLng(pinned[0].lat, pinned[0].lng));
          map.setLevel(4);
          return;
        }
        const bounds = new kakaoMaps.LatLngBounds();
        pinned.forEach((c) => bounds.extend(new kakaoMaps.LatLng(c.lat, c.lng)));
        map.setBounds(bounds, 48, 48, 48, 48);
      }

      function syncMapMarkers(shouldFit) {
        const items = filtered();
        const pinned = items.filter((c) => c.lat != null && c.lng != null);
        fitBtn.hidden = mapStatus !== "ready" || pinned.length === 0;

        if (mapStatus === "missing_key") {
          mapSummaryEl.textContent = `위치가 저장된 카페 ${pinned.length}곳 · 카카오맵 키 연결 전 안내 모드`;
          mapCanvas.hidden = true;
          mapFallback.hidden = false;
          mapFallback.innerHTML = `
            <div class="cafe-fallback">
              <p class="cafe-fallback__title">${icon("pin")} 카카오맵 JavaScript 키를 연결하면 이곳에 지도가 열려요</p>
              <p class="cafe-fallback__desc"><code>assets/js/cloud-config.js</code> 의 <code>kakaoMapKey</code> 에 카카오디벨로퍼스 JavaScript 키를 넣어 주세요. 키 연결 전에도 카페 기록, 사진 등록, 느낀 바 작성과 카카오맵 열기 링크는 모두 사용할 수 있습니다.</p>
              <details class="cafe-fallback__guide">
                <summary>카카오맵 무료 키 발급 순서 보기</summary>
                <ol>
                  <li>카카오디벨로퍼스(developers.kakao.com)에서 앱 생성 · 앱 아이콘 등록</li>
                  <li>비즈니스 메뉴에서 <strong>개인 개발자 비즈 앱 전환</strong></li>
                  <li>제품 설정 › <strong>카카오맵 ON</strong> 활성화 (일 30만 건 무료)</li>
                  <li>플랫폼 › Web 도메인 등록(<code>https://collinsst10-cmyk.github.io</code>, <code>http://localhost:8765</code>) 후 JavaScript 키 복사</li>
                </ol>
              </details>
            </div>`;
          return;
        }

        if (mapStatus === "error") {
          mapSummaryEl.textContent = "카카오맵을 불러오지 못했어요. 도메인 등록 또는 네트워크를 확인해 주세요.";
          mapCanvas.hidden = true;
          mapFallback.hidden = false;
          mapFallback.innerHTML = `
            <div class="cafe-fallback">
              <p class="cafe-fallback__title">${icon("info")} 지도를 표시하지 못했어요</p>
              <p class="cafe-fallback__desc">카카오디벨로퍼스 › 플랫폼(Web)에 현재 주소(<code>${esc(location.origin)}</code>)가 등록되어 있는지와 카카오맵 사용 설정(ON)을 확인해 주세요.</p>
            </div>`;
          return;
        }

        if (mapStatus !== "ready") {
          mapSummaryEl.textContent = "카카오맵을 불러오고 있어요…";
          return;
        }

        mapCanvas.hidden = false;
        mapFallback.hidden = true;
        clearMarkers();

        mapSummaryEl.textContent = pinned.length
          ? `전체 ${items.length}곳 중 ${pinned.length}곳이 지도에 표시됐어요. 핀을 눌러 보세요.`
          : "위치 좌표가 저장된 카페가 아직 없어요. 카페를 추가할 때 장소를 검색해 보세요.";

        const normalImg = makeMarkerImage(kakaoMaps, false);
        const activeImg = makeMarkerImage(kakaoMaps, true);

        pinned.forEach((c) => {
          const pos = new kakaoMaps.LatLng(c.lat, c.lng);
          const isSel = c.id === selectedId;
          const marker = new kakaoMaps.Marker({
            position: pos,
            map,
            title: c.name,
            image: isSel ? activeImg : normalImg,
            zIndex: isSel ? 5 : 1,
          });
          kakaoMaps.event.addListener(marker, "click", () => {
            selectCafe(c.id, { pan: true, scrollCard: true });
          });
          markers.push(marker);

          if (isSel) {
            const label = document.createElement("button");
            label.type = "button";
            label.className = "cafe-map-label";
            label.textContent = c.name;
            label.onclick = () => openDetail(c.id);
            activeOverlay = new kakaoMaps.CustomOverlay({
              position: pos,
              content: label,
              yAnchor: 2.35,
              zIndex: 6,
            });
            activeOverlay.setMap(map);
          }
        });

        if (shouldFit && pinned.length) fitBounds(pinned);
      }

      function renderList() {
        const items = filtered();
        countEl.textContent = `${items.length}곳`;
        if (!items.length) {
          listEl.innerHTML = query || area
            ? JJ.ui.empty("조건에 맞는 카페가 없어요", "검색어나 지역 필터를 지우고 다시 확인해 보세요.", null)
            : JJ.ui.empty("아직 기록한 카페가 없어요", "함께 다녀온 첫 번째 카페를 지도에 남겨 보세요.", null);
        } else {
          listEl.innerHTML = `<div class="cafe-grid">${items.map((c) => renderCard(c, selectedId)).join("")}</div>`;
          JJ.cloud.hydrate(listEl);
        }
        renderPinPreview();
      }

      function selectCafe(id, opts) {
        const o = opts || {};
        selectedId = id;
        renderList();
        syncMapMarkers(false);
        const c = C.get(id);
        if (o.pan && map && kakaoMaps && c && c.lat != null && c.lng != null) {
          map.panTo(new kakaoMaps.LatLng(c.lat, c.lng));
          if (map.getLevel() > 6) map.setLevel(5);
        }
        if (o.scrollCard) {
          const card = listEl.querySelector(`[data-cafe-id="${CSS.escape(id)}"]`);
          if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }

      function refreshAll(shouldFit) {
        renderAreas();
        renderList();
        syncMapMarkers(shouldFit);
      }

      /* ---------- 상세 보기 다이얼로그 ---------- */
      function openDetail(id) {
        const c = C.get(id);
        if (!c) return;
        detailId = id;
        selectedId = id;
        renderList();
        syncMapMarkers(false);

        const photos = c.photos || [];
        const creator = C.creatorName(c);
        const gallery = photos.length
          ? `<div class="cafe-detail__gallery">
              ${photos.map((p, i) => `
                <button type="button" class="cafe-detail__photo-btn" data-zoom-index="${i}" aria-label="${esc(c.name)} ${i + 1}번째 사진 크게 보기">
                  ${photoHtml(c, { index: i, size: "full", ratio: i === 0 ? "wide" : "land", alt: `${c.name} ${i + 1}번째 사진` })}
                </button>`).join("")}
            </div>`
          : `<div class="cafe-detail__empty-photo">${photoHtml(c, { ratio: "wide" })}</div>`;

        detailBody.innerHTML = `
          <div class="cafe-dialog__head">
            <div>
              ${c.area ? `<span class="cafe-chip">${esc(c.area)}</span>` : ""}
              <h2 class="cafe-dialog__title">${esc(c.name)}</h2>
              <p class="cafe-dialog__sub">${JJ.date.long(c.visitDate)} ${JJ.date.weekday(c.visitDate)}${c.rating ? ` · ${starsHtml(c.rating)}` : ""}</p>
            </div>
            <button type="button" class="icon-btn" data-close-detail aria-label="닫기">${icon("close")}</button>
          </div>

          ${gallery}

          <dl class="cafe-detail__meta">
            ${c.address ? `<div><dt>위치</dt><dd>${esc(c.address)}</dd></div>` : ""}
            ${c.favoriteMenu ? `<div><dt>마신 메뉴 · 추천</dt><dd>${esc(c.favoriteMenu)}</dd></div>` : ""}
            ${c.mood ? `<div><dt>분위기</dt><dd>${esc(c.mood)}</dd></div>` : ""}
            ${creator ? `<div><dt>기록한 사람</dt><dd>${esc(creator)}</dd></div>` : ""}
          </dl>

          ${c.notes ? `<section class="cafe-detail__notes"><h3>느낀 바</h3><p>${esc(c.notes)}</p></section>` : ""}

          <div class="cafe-dialog__foot">
            <a class="btn btn--secondary btn--sm" href="${esc(mapLink(c))}" target="_blank" rel="noopener noreferrer">${icon("external")} 카카오맵에서 보기</a>
            <div class="cafe-dialog__foot-right">
              <button type="button" class="btn btn--secondary btn--sm" data-edit-cafe="${esc(c.id)}">${icon("edit")} 수정</button>
              <button type="button" class="btn btn--ghost btn--sm cafe-delete-btn" data-delete-cafe="${esc(c.id)}">삭제</button>
            </div>
          </div>
          <div class="cafe-lightbox" data-lightbox hidden>
            <button type="button" class="icon-btn cafe-lightbox__close" data-close-zoom aria-label="사진 닫기">${icon("close")}</button>
            <div class="cafe-lightbox__stage" data-lightbox-stage></div>
          </div>`;

        JJ.cloud.hydrate(detailBody);
        if (!detailDlg.open) detailDlg.showModal();
      }

      /* ---------- 등록 · 수정 다이얼로그 ---------- */
      function openForm(editId) {
        const existing = editId ? C.get(editId) : null;
        const v = existing || {
          name: "",
          visitDate: JJ.anniv.todayISO(),
          address: "",
          area: "",
          lat: null,
          lng: null,
          placeUrl: "",
          rating: 5,
          favoriteMenu: "",
          mood: "",
          notes: "",
          photos: [],
        };

        // 사진 목록: { id, thumb, previewUrl, file, isNew }
        let formPhotos = (v.photos || []).map((p) => ({
          id: p.id,
          thumb: p.thumb || "",
          previewUrl: C.previewSrc(p.id),
          file: null,
          isNew: false,
        }));
        let currentRating = Number(v.rating || 0);
        let pickerMap = null;
        let pickerMarker = null;
        let geocoder = null;
        let places = null;
        let addressAutoFilled = false;

        formBody.innerHTML = `
          <div class="cafe-dialog__head">
            <div>
              <span class="overline">${existing ? "Edit Cafe" : "New Cafe"}</span>
              <h2 class="cafe-dialog__title">${existing ? "카페 기록 수정" : "새 카페 기록하기"}</h2>
            </div>
            <button type="button" class="icon-btn" data-close-form aria-label="닫기">${icon("close")}</button>
          </div>

          <form class="cafe-form" data-cafe-form novalidate>
            <div class="cafe-place-search">
              <label class="field__label" for="cf-place-q"><span>카카오맵으로 카페 찾기</span><span class="field__hint">상호 또는 동네 이름</span></label>
              <div class="cafe-place-search__bar">
                <input class="input input--pill" id="cf-place-q" type="search" data-place-query placeholder="예) 어니언 성수, 전포 카페거리" autocomplete="off">
                <button type="button" class="btn btn--secondary btn--sm" data-place-search-btn>검색</button>
              </div>
              <div class="cafe-search-results" data-place-results hidden></div>
              <div class="cafe-picker-map" data-picker-map hidden></div>
              <p class="field__hint cafe-picker-hint" data-picker-hint></p>
            </div>

            <div class="field-row">
              <div class="field">
                <label class="field__label" for="cf-name"><span>카페 이름<span class="req" aria-hidden="true">*</span></span><span class="field__hint">${C.LIMITS.name}자 이내</span></label>
                <input class="input" id="cf-name" name="name" type="text" maxlength="${C.LIMITS.name}" value="${esc(v.name)}" placeholder="예) 어니언 성수" required autocomplete="off">
              </div>
              <div class="field">
                <label class="field__label" for="cf-date"><span>방문 날짜<span class="req" aria-hidden="true">*</span></span></label>
                <input class="input" id="cf-date" name="visitDate" type="date" value="${esc(v.visitDate)}" max="${JJ.anniv.todayISO()}" required>
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label class="field__label" for="cf-address"><span>주소</span></label>
                <input class="input" id="cf-address" name="address" type="text" maxlength="${C.LIMITS.address}" value="${esc(v.address)}" placeholder="장소 검색 시 자동 입력" autocomplete="off">
              </div>
              <div class="field">
                <label class="field__label" for="cf-area"><span>지역 태그</span><span class="field__hint">비우면 주소에서 자동</span></label>
                <input class="input" id="cf-area" name="area" type="text" maxlength="${C.LIMITS.area}" value="${esc(v.area)}" placeholder="예) 서울 성동, 제주 애월" autocomplete="off">
              </div>
            </div>

            <input type="hidden" name="lat" value="${v.lat != null ? esc(v.lat) : ""}">
            <input type="hidden" name="lng" value="${v.lng != null ? esc(v.lng) : ""}">
            <input type="hidden" name="placeUrl" value="${esc(v.placeUrl || "")}">

            <div class="field">
              <span class="field__label"><span>우리가 준 별점</span><span class="field__hint" data-rating-label>${currentRating ? currentRating + "점" : "선택 안 함"}</span></span>
              <div class="cafe-rating-pick" role="group" aria-label="별점 선택">
                ${[1, 2, 3, 4, 5].map((n) => `
                  <button type="button" class="cafe-star-btn${n <= currentRating ? " is-on" : ""}" data-rate="${n}" aria-pressed="${n === currentRating}">★<span>${n}</span></button>
                `).join("")}
                <button type="button" class="btn btn--ghost btn--sm" data-rate="0">지우기</button>
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label class="field__label" for="cf-menu"><span>마신 메뉴 · 추천</span></label>
                <input class="input" id="cf-menu" name="favoriteMenu" type="text" maxlength="${C.LIMITS.favoriteMenu}" value="${esc(v.favoriteMenu || "")}" placeholder="예) 아인슈페너, 휘낭시에" autocomplete="off">
              </div>
              <div class="field">
                <label class="field__label" for="cf-mood"><span>분위기 한마디</span></label>
                <input class="input" id="cf-mood" name="mood" type="text" maxlength="${C.LIMITS.mood}" value="${esc(v.mood || "")}" placeholder="예) 햇살 좋은 창가 자리" autocomplete="off">
              </div>
            </div>

            <div class="field">
              <label class="field__label" for="cf-notes"><span>느낀 바</span><span class="field__hint" data-notes-count>0 / 2,000</span></label>
              <textarea class="textarea" id="cf-notes" name="notes" maxlength="${C.LIMITS.notes}" placeholder="커피 맛, 공간 분위기, 그날 함께 나눈 이야기를 자유롭게 적어 주세요.">${esc(v.notes || "")}</textarea>
            </div>

            <div class="field">
              <div class="field__label"><span>사진</span><span class="field__hint" data-cf-photo-count>0 / ${C.MAX_PHOTOS}장</span></div>
              <div class="dropzone cafe-dropzone" data-cf-dropzone>
                <input class="visually-hidden" type="file" id="cf-photo-input" accept="image/*" multiple>
                <input class="visually-hidden" type="file" id="cf-camera-input" accept="image/*" capture="environment">
                <div class="dropzone__empty">
                  <div class="dropzone__actions">
                    <label class="btn btn--secondary btn--sm" for="cf-photo-input">${icon("image")} 사진 선택</label>
                    <label class="btn btn--secondary btn--sm dropzone__camera" for="cf-camera-input">${icon("camera")} 카메라로 촬영</label>
                  </div>
                  <p class="dropzone__desc">첫 번째 사진이 대표 사진이 됩니다. (최대 ${C.MAX_PHOTOS}장)</p>
                </div>
                <div class="thumbs" data-cf-thumbs hidden></div>
              </div>
            </div>

            <p class="field__error" data-form-error role="alert"></p>

            <div class="cafe-dialog__foot">
              <button type="button" class="btn btn--secondary" data-close-form>취소</button>
              <button type="submit" class="btn btn--primary" data-form-submit>${icon("check")} <span data-submit-text>${existing ? "수정 저장" : "카페 기록 저장"}</span></button>
            </div>
          </form>`;

        const form = formBody.querySelector("[data-cafe-form]");
        const placeQ = formBody.querySelector("[data-place-query]");
        const placeBtn = formBody.querySelector("[data-place-search-btn]");
        const resultsEl = formBody.querySelector("[data-place-results]");
        const pickerMapEl = formBody.querySelector("[data-picker-map]");
        const pickerHintEl = formBody.querySelector("[data-picker-hint]");
        const notesEl = form.elements.notes;
        const notesCount = formBody.querySelector("[data-notes-count]");
        const dropzone = formBody.querySelector("[data-cf-dropzone]");
        const thumbsEl = formBody.querySelector("[data-cf-thumbs]");
        const photoCountEl = formBody.querySelector("[data-cf-photo-count]");
        const formErr = formBody.querySelector("[data-form-error]");
        const submitBtn = formBody.querySelector("[data-form-submit]");
        const submitText = formBody.querySelector("[data-submit-text]");

        const updateNotesCount = () => {
          notesCount.textContent = `${notesEl.value.length} / ${JJ.num(C.LIMITS.notes)}`;
        };
        notesEl.addEventListener("input", updateNotesCount);
        updateNotesCount();

        /* 별점 선택 */
        formBody.querySelectorAll("[data-rate]").forEach((btn) => {
          btn.addEventListener("click", () => {
            currentRating = Number(btn.dataset.rate);
            formBody.querySelector("[data-rating-label]").textContent = currentRating ? `${currentRating}점` : "선택 안 함";
            formBody.querySelectorAll("[data-rate]").forEach((b) => {
              const r = Number(b.dataset.rate);
              if (r > 0) {
                b.classList.toggle("is-on", r <= currentRating);
                b.setAttribute("aria-pressed", String(r === currentRating));
              }
            });
          });
        });

        /* 사진 관리 */
        function renderFormThumbs() {
          const has = formPhotos.length > 0;
          dropzone.classList.toggle("has-photos", has);
          thumbsEl.hidden = !has;
          photoCountEl.textContent = `${formPhotos.length} / ${C.MAX_PHOTOS}장`;
          thumbsEl.innerHTML = formPhotos.map((p, i) => {
            const img = p.previewUrl
              ? `<img src="${esc(p.previewUrl)}" alt="선택한 사진 ${i + 1}">`
              : `<img class="photo__drive" data-drive-id="${esc(p.thumb || p.id)}" alt="저장된 사진 ${i + 1}">`;
            return `
              <div class="thumb${i === 0 ? " is-cover" : ""}">
                ${img}
                ${i === 0 ? `<span class="thumb__badge">대표</span>` : `<button type="button" class="thumb__cover" data-cf-cover="${i}">대표로</button>`}
                <button type="button" class="thumb__remove" data-cf-rm="${i}" aria-label="사진 삭제">${icon("close")}</button>
              </div>`;
          }).join("") + (formPhotos.length < C.MAX_PHOTOS
            ? `<label class="thumb thumb--add" for="cf-photo-input">${icon("plus")}<span>추가</span></label>`
            : "");
          JJ.cloud.hydrate(thumbsEl);
        }

        function addPhotoFiles(fileList) {
          const picked = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
          const room = C.MAX_PHOTOS - formPhotos.length;
          if (!picked.length) return;
          if (picked.length > room) JJ.toast(`사진은 최대 ${C.MAX_PHOTOS}장까지 등록할 수 있어요.`);
          picked.slice(0, Math.max(room, 0)).forEach((file) => {
            formPhotos.push({ id: "", thumb: "", previewUrl: URL.createObjectURL(file), file, isNew: true });
          });
          renderFormThumbs();
        }

        thumbsEl.addEventListener("click", (e) => {
          const rm = e.target.closest("[data-cf-rm]");
          const cv = e.target.closest("[data-cf-cover]");
          if (rm) {
            const idx = Number(rm.dataset.cfRm);
            const item = formPhotos[idx];
            if (item && item.isNew && item.previewUrl) URL.revokeObjectURL(item.previewUrl);
            formPhotos.splice(idx, 1);
            renderFormThumbs();
          } else if (cv) {
            const idx = Number(cv.dataset.cfCover);
            if (idx > 0) formPhotos.unshift(formPhotos.splice(idx, 1)[0]);
            renderFormThumbs();
          }
        });

        [formBody.querySelector("#cf-photo-input"), formBody.querySelector("#cf-camera-input")].forEach((inp) => {
          inp.addEventListener("change", () => { addPhotoFiles(inp.files); inp.value = ""; });
        });
        ["dragenter", "dragover"].forEach((ev) =>
          dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add("is-dragging"); })
        );
        ["dragleave", "drop"].forEach((ev) =>
          dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove("is-dragging"); })
        );
        dropzone.addEventListener("drop", (e) => addPhotoFiles(e.dataTransfer && e.dataTransfer.files));
        renderFormThumbs();

        /* 카카오맵 장소 검색 & 미니 지도 핀 피커 */
        function setCoords(lat, lng, shouldCenter) {
          form.elements.lat.value = lat != null ? String(lat) : "";
          form.elements.lng.value = lng != null ? String(lng) : "";
          if (pickerMap && kakaoMaps && lat != null && lng != null) {
            const pos = new kakaoMaps.LatLng(lat, lng);
            if (!pickerMarker) {
              pickerMarker = new kakaoMaps.Marker({
                position: pos,
                map: pickerMap,
                image: makeMarkerImage(kakaoMaps, true),
              });
            } else {
              pickerMarker.setPosition(pos);
              pickerMarker.setMap(pickerMap);
            }
            if (shouldCenter) {
              pickerMap.setCenter(pos);
              pickerMap.setLevel(3);
            }
          }
          pickerHintEl.textContent = lat != null && lng != null
            ? `선택한 좌표: ${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)} (지도를 눌러 위치를 미세 조정할 수 있어요)`
            : "장소를 검색하거나 지도를 눌러 카페 위치를 찍어 주세요.";
        }

        function initPickerMap(maps) {
          if (!alive || !formDlg.open) return;
          pickerMapEl.hidden = false;
          const hasPos = v.lat != null && v.lng != null;
          const center = new maps.LatLng(hasPos ? v.lat : 37.5665, hasPos ? v.lng : 126.9780);
          pickerMap = new maps.Map(pickerMapEl, { center, level: hasPos ? 3 : 6 });
          if (maps.services) {
            places = new maps.services.Places();
            geocoder = new maps.services.Geocoder();
          }
          if (hasPos) setCoords(v.lat, v.lng, false);
          else pickerHintEl.textContent = "위에서 카페를 검색하거나, 지도를 직접 클릭해 핀을 찍을 수 있어요.";

          maps.event.addListener(pickerMap, "click", (mouseEvent) => {
            const latlng = mouseEvent.latLng;
            const lat = latlng.getLat();
            const lng = latlng.getLng();
            setCoords(lat, lng, false);
            if (geocoder) {
              geocoder.coord2Address(lng, lat, (res, status) => {
                if (status === maps.services.Status.OK && res && res[0]) {
                  const addr = (res[0].road_address && res[0].road_address.address_name) || (res[0].address && res[0].address.address_name) || "";
                  if (addr && (!form.elements.address.value.trim() || addressAutoFilled)) {
                    form.elements.address.value = addr;
                    addressAutoFilled = true;
                    if (!form.elements.area.value.trim()) form.elements.area.value = C.extractArea(addr);
                  }
                }
              });
            }
          });
        }

        if (kakaoMaps) {
          initPickerMap(kakaoMaps);
        } else if (!kakaoKey()) {
          pickerHintEl.textContent = "카카오맵 키 연결 전에는 아래에 카페 이름과 주소를 직접 입력해 저장할 수 있어요.";
          placeBtn.disabled = true;
          placeQ.disabled = true;
          placeQ.placeholder = "카카오맵 키 연결 후 장소 검색을 사용할 수 있어요";
        } else {
          loadKakaoSdk().then((maps) => {
            kakaoMaps = maps;
            initPickerMap(maps);
          }).catch(() => {
            pickerHintEl.textContent = "지도를 불러오지 못해 이름과 주소를 직접 입력할 수 있어요.";
          });
        }

        function runPlaceSearch() {
          const kw = placeQ.value.trim();
          if (!kw) return;
          if (!places) {
            JJ.toast("카카오맵 검색 준비가 되지 않았어요.");
            return;
          }
          resultsEl.hidden = false;
          resultsEl.innerHTML = `<p class="cafe-search-results__msg">검색 중…</p>`;
          places.keywordSearch(kw, (data, status) => {
            if (!alive || !formDlg.open) return;
            if (status === kakaoMaps.services.Status.ZERO_RESULT) {
              resultsEl.innerHTML = `<p class="cafe-search-results__msg">검색 결과가 없어요. 지도를 직접 클릭해 위치를 지정할 수 있어요.</p>`;
              return;
            }
            if (status !== kakaoMaps.services.Status.OK) {
              resultsEl.innerHTML = `<p class="cafe-search-results__msg">검색하지 못했어요. 잠시 후 다시 시도해 주세요.</p>`;
              return;
            }
            const top = data.slice(0, 8);
            resultsEl.innerHTML = top.map((item, idx) => `
              <button type="button" class="cafe-search-item" data-pick-place="${idx}">
                <strong>${esc(item.place_name)}</strong>
                <span>${esc(item.road_address_name || item.address_name)}${item.category_group_name ? ` · ${esc(item.category_group_name)}` : ""}</span>
              </button>`).join("");

            resultsEl.querySelectorAll("[data-pick-place]").forEach((btn) => {
              btn.onclick = () => {
                const p = top[Number(btn.dataset.pickPlace)];
                const addr = p.road_address_name || p.address_name || "";
                form.elements.name.value = p.place_name.slice(0, C.LIMITS.name);
                form.elements.address.value = addr.slice(0, C.LIMITS.address);
                addressAutoFilled = true;
                form.elements.area.value = C.extractArea(addr);
                form.elements.placeUrl.value = p.place_url || "";
                setCoords(Number(p.y), Number(p.x), true);
                resultsEl.hidden = true;
                form.elements.notes.focus();
              };
            });
          });
        }

        placeBtn.addEventListener("click", runPlaceSearch);
        placeQ.addEventListener("keydown", (e) => {
          if (e.key === "Enter") { e.preventDefault(); runPlaceSearch(); }
        });

        /* 저장 */
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          if (busy) return;
          formErr.textContent = "";

          const draft = {
            name: form.elements.name.value,
            visitDate: form.elements.visitDate.value,
            address: form.elements.address.value,
            area: form.elements.area.value,
            lat: form.elements.lat.value,
            lng: form.elements.lng.value,
            placeUrl: form.elements.placeUrl.value,
            rating: currentRating,
            favoriteMenu: form.elements.favoriteMenu.value,
            mood: form.elements.mood.value,
            notes: form.elements.notes.value,
          };
          const err = C.validate(draft);
          if (err) {
            formErr.textContent = err.message;
            if (err.field && form.elements[err.field]) form.elements[err.field].focus();
            return;
          }

          busy = true;
          submitBtn.disabled = true;
          const uploaded = [];
          let committed = false;
          try {
            const finalPhotos = [];
            const newFiles = formPhotos.filter((p) => p.isNew && p.file);
            let doneCount = 0;

            for (const p of formPhotos) {
              if (!p.isNew) {
                finalPhotos.push({ id: p.id, thumb: p.thumb || "" });
              } else if (JJ.cloud.enabled) {
                doneCount++;
                submitText.textContent = `사진 올리는 중 ${doneCount}/${newFiles.length}`;
                const up = await JJ.cloud.uploadPhoto(p.file);
                uploaded.push(up);
                finalPhotos.push(up);
              } else {
                finalPhotos.push(C.registerPreviewPhoto(p.previewUrl));
              }
            }

            submitText.textContent = "저장 중…";
            draft.photos = finalPhotos;
            const saved = existing ? C.update(existing.id, draft) : C.add(draft);
            committed = true;
            selectedId = saved.id;
            formDlg.close();
            refreshAll(true);
            JJ.toast(existing ? `「${saved.name}」 기록을 수정했어요.` : `「${saved.name}」 카페를 기록했어요.`);
          } catch (saveErr) {
            if (!committed && uploaded.length) JJ.cloud.discard(uploaded);
            formErr.textContent = saveErr.message || "저장하지 못했어요. 다시 시도해 주세요.";
            submitText.textContent = existing ? "수정 저장" : "카페 기록 저장";
            submitBtn.disabled = false;
          } finally {
            busy = false;
          }
        });

        if (!formDlg.open) formDlg.showModal();
        setTimeout(() => {
          if (pickerMap && kakaoMaps) {
            pickerMap.relayout();
            const curLat = Number(form.elements.lat.value);
            const curLng = Number(form.elements.lng.value);
            if (form.elements.lat.value && form.elements.lng.value && Number.isFinite(curLat) && Number.isFinite(curLng)) {
              pickerMap.setCenter(new kakaoMaps.LatLng(curLat, curLng));
            }
          }
        }, 60);
      }

      /* ---------- 이벤트 바인딩 ---------- */
      const onSync = (e) => {
        if (syncEl) syncEl.innerHTML = syncText(e.detail.state);
      };
      const onCafes = () => {
        if (!alive) return;
        refreshAll(false);
      };
      document.addEventListener("jj:cafes-sync", onSync);
      document.addEventListener("jj:cafes", onCafes);

      let armedDelete = "";
      const onRootClick = (e) => {
        const areaBtn = e.target.closest("[data-area]");
        if (areaBtn) {
          area = areaBtn.dataset.area;
          refreshAll(true);
          return;
        }
        const sortBtn = e.target.closest("[data-sort]");
        if (sortBtn) {
          sort = sortBtn.dataset.sort;
          sortBtns.forEach((b) => b.classList.toggle("is-active", b === sortBtn));
          renderList();
          return;
        }
        if (e.target.closest("[data-fit-bounds]")) {
          fitBounds();
          return;
        }
        const pinBtn = e.target.closest("[data-focus-pin]");
        if (pinBtn) {
          selectCafe(pinBtn.dataset.focusPin, { pan: true });
          mapCanvas.scrollIntoView({ behavior: "smooth", block: "nearest" });
          return;
        }
        const detailBtn = e.target.closest("[data-open-detail]");
        if (detailBtn) {
          openDetail(detailBtn.dataset.openDetail);
          return;
        }
        if (e.target.closest("[data-open-add]")) {
          openForm(null);
          return;
        }
        if (e.target.closest("[data-close-detail]")) {
          detailDlg.close();
          return;
        }
        if (e.target.closest("[data-close-form]")) {
          if (!busy) formDlg.close();
          return;
        }
        const editBtn = e.target.closest("[data-edit-cafe]");
        if (editBtn) {
          const id = editBtn.dataset.editCafe;
          detailDlg.close();
          openForm(id);
          return;
        }
        const delBtn = e.target.closest("[data-delete-cafe]");
        if (delBtn) {
          const id = delBtn.dataset.deleteCafe;
          if (armedDelete !== id) {
            armedDelete = id;
            delBtn.textContent = "한 번 더 누르면 삭제";
            delBtn.classList.add("is-armed");
            setTimeout(() => {
              if (armedDelete === id && delBtn.isConnected) {
                armedDelete = "";
                delBtn.textContent = "삭제";
                delBtn.classList.remove("is-armed");
              }
            }, 4000);
            return;
          }
          armedDelete = "";
          C.remove(id);
          if (selectedId === id) selectedId = "";
          detailDlg.close();
          refreshAll(true);
          JJ.toast("카페 기록을 삭제했어요.");
          return;
        }
        const zoomBtn = e.target.closest("[data-zoom-index]");
        if (zoomBtn && detailId) {
          const c = C.get(detailId);
          const idx = Number(zoomBtn.dataset.zoomIndex);
          const lb = detailBody.querySelector("[data-lightbox]");
          const stage = detailBody.querySelector("[data-lightbox-stage]");
          if (c && lb && stage) {
            stage.innerHTML = photoHtml(c, { index: idx, size: "full", ratio: "natural", alt: `${c.name} 크게 보기` });
            lb.hidden = false;
            JJ.cloud.hydrate(stage);
          }
          return;
        }
        if (e.target.closest("[data-close-zoom]") || e.target.classList.contains("cafe-lightbox")) {
          const lb = detailBody.querySelector("[data-lightbox]");
          if (lb) lb.hidden = true;
        }
      };

      const onSearch = () => {
        query = searchEl.value;
        renderList();
        syncMapMarkers(true);
      };

      const onFormCancel = (e) => {
        if (busy) e.preventDefault();
      };

      root.addEventListener("click", onRootClick);
      searchEl.addEventListener("input", onSearch);
      formDlg.addEventListener("cancel", onFormCancel);

      /* ---------- 초기 렌더링 및 카카오맵 초기화 ---------- */
      refreshAll(false);
      if (detailId && C.get(detailId)) openDetail(detailId);

      if (!kakaoKey()) {
        mapStatus = "missing_key";
        syncMapMarkers(false);
      } else {
        loadKakaoSdk()
          .then((maps) => {
            if (!alive || !mapCanvas.isConnected) return;
            kakaoMaps = maps;
            map = new maps.Map(mapCanvas, {
              center: new maps.LatLng(37.5665, 126.9780),
              level: 7,
            });
            const zoomCtrl = new maps.ZoomControl();
            map.addControl(zoomCtrl, maps.ControlPosition.RIGHT);
            mapStatus = "ready";
            syncMapMarkers(true);
          })
          .catch(() => {
            if (!alive) return;
            mapStatus = "error";
            syncMapMarkers(false);
          });
      }

      return () => {
        alive = false;
        clearMarkers();
        root.removeEventListener("click", onRootClick);
        searchEl.removeEventListener("input", onSearch);
        formDlg.removeEventListener("cancel", onFormCancel);
        document.removeEventListener("jj:cafes-sync", onSync);
        document.removeEventListener("jj:cafes", onCafes);
      };
    },
  };
})();
