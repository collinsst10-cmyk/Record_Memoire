/**
 * 클라우드 연결 — 구글 로그인 + Apps Script(구글 드라이브) 통신
 * ---------------------------------------------------------
 * cloud-config.js 의 clientId / scriptUrl 이 채워져 있을 때만 켜집니다.
 * 켜지면:
 *   1) 구글 로그인 전에는 어떤 기록도 보이지 않습니다.
 *   2) 로그인 후 드라이브의 memories.json 을 불러와 JJ.data.memories 를 채웁니다.
 *   3) 사진은 필요한 것만 그때그때 불러옵니다 (img[data-drive-id]).
 * 꺼져 있으면 data.js 의 예시 데이터로 화면만 보여주는 미리보기 모드입니다.
 */
window.JJ = window.JJ || {};

JJ.cloud = (function () {
  const cfg = window.JJ_CLOUD || {};
  // 개발용: 이 PC(localhost)에서 주소 끝에 ?preview 를 붙이면 로그인 없이 예시 데이터로 디자인 확인
  const localPreview = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("preview");
  const enabled = !!(cfg.clientId && cfg.scriptUrl) && !localPreview;
  const TOKEN_KEY = "jj.idToken";
  const TONES = { travel: "sea", date: "clay", daily: "stone", anniversary: "dusk" };

  let token = null;
  let user = null;

  /* ---------- 토큰 ---------- */
  function decodeJwt(jwt) {
    try {
      const b64 = jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "="));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) {
      return null;
    }
  }
  function isFresh(jwt) {
    const p = jwt && decodeJwt(jwt);
    return !!(p && p.exp && p.exp * 1000 > Date.now() + 2 * 60 * 1000);
  }
  function storeToken(jwt) {
    token = jwt;
    const p = decodeJwt(jwt) || {};
    user = { email: p.email || "", name: p.name || p.email || "", picture: p.picture || "" };
    try { localStorage.setItem(TOKEN_KEY, jwt); } catch (e) {}
  }
  function clearToken() {
    token = null;
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
  }
  function restoreToken() {
    let t = null;
    try { t = localStorage.getItem(TOKEN_KEY); } catch (e) {}
    if (t && isFresh(t)) { storeToken(t); return true; }
    const expired = Boolean(t && decodeJwt(t)?.exp * 1000 <= Date.now());
    clearToken();
    return expired ? "expired" : false;
  }

  /* ---------- 서버 호출 ---------- */
  // onBytes(받은 바이트): 큰 응답을 받는 동안의 진행 (조안코안 사진등록의 원본 받기)
  async function api(action, payload, onBytes) {
    if (!token || !isFresh(token)) {
      const expired = token && decodeJwt(token)?.exp * 1000 <= Date.now();
      await signIn(expired ? "expired" : "reauth");
    }
    let res;
    try {
      // text/plain 으로 보내야 브라우저 사전 확인(CORS preflight) 없이 Apps Script 에 도달합니다.
      res = await fetch(cfg.scriptUrl, { method: "POST", body: JSON.stringify({ action, token, payload: payload || {} }) });
    } catch (e) {
      throw codedError("network", "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
    }
    if (!res.ok) throw codedError("network", `서버 응답 오류 (${res.status})`);
    let data;
    try { data = onBytes && res.body ? await readJson(res, onBytes) : await res.json(); } catch (e) {
      throw codedError("server_error", "서버 응답을 읽을 수 없어요. Apps Script 배포 설정(액세스: 모든 사용자)을 확인해 주세요.");
    }
    if (!data.ok) {
      if (data.code === "auth") clearToken();
      throw codedError(data.code, data.error || "요청을 처리하지 못했어요.");
    }
    return data;
  }
  async function readJson(res, onBytes) {
    const r = res.body.getReader(), parts = [];
    for (let n = 0; ;) {
      const { done, value } = await r.read();
      if (done) break;
      parts.push(value);
      onBytes((n += value.length));
    }
    return JSON.parse(await new Blob(parts).text());
  }
  function codedError(code, message) {
    const e = new Error(message);
    e.code = code;
    return e;
  }

  /* ---------- 구글 로그인 (Google Identity Services) ---------- */
  let gisPromise = null;
  let gisReady = false;
  let pendingResolve = null;
  let signInRequest = null;

  function loadGis() {
    if (gisPromise) return gisPromise;
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = resolve;
      s.onerror = () => { gisPromise = null; reject(codedError("network", "구글 로그인 도구를 불러오지 못했어요.")); };
      document.head.appendChild(s);
    });
    return gisPromise;
  }

  function initGis() {
    if (gisReady) return;
    google.accounts.id.initialize({
      client_id: cfg.clientId,
      auto_select: true,
      cancel_on_tap_outside: false,
      use_fedcm_for_prompt: true,
      callback: (resp) => {
        if (!pendingResolve || !resp.credential) return;
        if (booting) renderGate({ loading: "계정을 확인하고 있어요." });
        storeToken(resp.credential);
        if (pendingResolve) { const r = pendingResolve; pendingResolve = null; r(resp.credential); }
      },
    });
    gisReady = true;
  }

  // 로그인 화면(덮개)을 띄우고, 로그인되면 덮개를 닫고 resolve
  // 작성 중이던 화면은 덮개 아래에 그대로 남아 있어 내용이 사라지지 않습니다.
  function signIn(notice) {
    if (signInRequest) return signInRequest;
    signInRequest = new Promise((resolve) => { pendingResolve = resolve; }).then((credential) => {
      signInRequest = null;
      if (!booting) hideGate();
      return credential;
    });

    async function showButton() {
      renderGate({ loading: "Google 로그인을 준비하고 있어요." });
      try {
        await loadGis();
        initGis();
        renderGate({ notice });
        google.accounts.id.renderButton(document.getElementById("gsi-button"), {
          theme: "outline", size: "large", shape: "pill", text: "signin_with", locale: "ko", width: 260,
        });
        google.accounts.id.prompt();
      } catch (e) {
        renderGate({ notice: "google", retry: true });
        document.querySelector("[data-retry]").addEventListener("click", showButton, { once: true });
      }
    }

    showButton();
    return signInRequest;
  }

  function signOut() {
    clearToken();
    try { if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); } catch (e) {}
    location.hash = "";
    location.reload();
  }

  /* ---------- 잠금 화면 ---------- */
  let booting = false;

  function hideGate() {
    const el = document.getElementById("gate");
    if (el) el.remove();
    document.body.classList.remove("is-locked");
  }


  const GATE_NOTICES = {
    expired: "로그인 시간이 지났어요. 다시 로그인해 주세요.",
    reauth: "계정을 다시 확인해 주세요.",
    forbidden: "이 계정은 이용할 수 없어요. 등록된 Google 계정으로 로그인해 주세요.",
    google: "Google 로그인 버튼을 불러오지 못했어요. 다시 시도해 주세요.",
    network: "연결이 원활하지 않아요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.",
    unavailable: "기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
  };

  function renderGate({ loading, notice, retry, switchAccount } = {}) {
    document.body.classList.add("is-locked");
    let el = document.getElementById("gate");
    if (!el) {
      el = document.createElement("div");
      el.id = "gate";
      document.body.appendChild(el);
    }
    const message = GATE_NOTICES[notice];
    el.innerHTML = `
      <section class="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-description">
        <div class="gate__card">
          <img class="gate__brand" src="assets/img/brand/logo-junho-joan.webp" alt="Junho &amp; Joan — Our Little Archive" width="900" height="263">
          <div class="gate__intro">
            <p class="gate__eyebrow">A Private Place for Our Memories</p>
            <h1 class="gate__title" id="gate-title" tabindex="-1">우리의 작은 아카이브</h1>
            <p class="gate__desc" id="gate-description">함께한 순간과 소중한 시간을 기록하는 공간입니다.</p>
          </div>
          <div class="gate__auth">
            ${loading ? `<div class="gate__loading" role="status"><span class="gate__spinner" aria-hidden="true"></span><span>${JJ.esc(loading)}</span></div>`
              : retry ? '<button class="btn btn--secondary" type="button" data-retry>다시 시도</button>'
              : switchAccount ? '<button class="btn btn--secondary" type="button" data-switch>다른 계정으로 로그인</button>'
              : '<div id="gsi-button" class="gate__button"></div>'}
            <p class="gate__access">등록된 Google 계정으로만 이용할 수 있습니다.</p>
            ${message ? `<p class="gate__msg" role="${notice === "reauth" ? "status" : "alert"}">${JJ.esc(message)}</p>` : ""}
          </div>
          <span class="gate__ornament" aria-hidden="true">✦</span>
        </div>
      </section>`;
    if (!loading) el.querySelector("#gate-title").focus({ preventScroll: true });
  }

  /* ---------- 데이터 ---------- */
  function normalize(m) {
    const photos = Array.isArray(m.photos) ? m.photos.filter((p) => p && p.id) : [];
    const story = Array.isArray(m.story) ? m.story : String(m.story || "").split(/\n+/).filter(Boolean);
    return {
      ...m,
      story,
      excerpt: m.excerpt || story[0] || "",
      photos,
      photoCount: photos.length,
      tone: m.tone || TONES[m.album] || "sand",
    };
  }
  function upsertLocal(m) {
    const n = normalize(m);
    const list = JJ.data.memories;
    const i = list.findIndex((x) => x.id === n.id);
    if (i >= 0) list[i] = n; else list.push(n);
    return n;
  }

  async function boot() {
    if (!enabled) return;
    booting = true;
    // 예시 데이터는 로그인 전에도 절대 보이지 않도록 먼저 비움
    JJ.data.memories = [];
    JJ.data.moments = [];
    const restored = restoreToken();
    if (restored !== true) await signIn(restored || undefined);
    for (;;) {
      try {
        renderGate({ loading: "드라이브에서 기록을 불러오고 있어요." });
        const data = await api("list");
        JJ.data.memories = data.memories.map(normalize);
        // 관리자 설정(기념일 · 여행 계획)도 드라이브에서 — 한 번만 불러와 나눠 줌
        let pre;
        try { const data = await api("settings"); pre = { ...data, settings: data.settings || {} }; } catch (e) { pre = { error: e }; }
        JJ.cover.load(pre);
        await JJ.anniv.attachCloud(api, pre);
        await JJ.trips.attachCloud(api, pre);
        await JJ.events.attachCloud(api, pre);
        JJ.travel.attachCloud(api, pre); // 여행 관리(신혼여행) — 기다리지 않고 뒤에서 불러옴
        JJ.cafes.attachCloud(api, pre);  // 카페탐방 — 기다리지 않고 뒤에서 불러옴
        JJ.gplaces.attachCloud(api, pre); // Google Maps 사용량(서버 집계)
        JJ.family.attachCloud(api, pre); // 가족일기 — 기다리지 않고 뒤에서 불러옴
        JJ.photoBox.attachCloud(api, pre); // 조안코안 사진등록 — 기다리지 않고 뒤에서 불러옴
        JJ.knit.attachCloud(api, pre);   // 조안코안 — 기다리지 않고 뒤에서 불러옴
        booting = false;
        hideGate();
        document.dispatchEvent(new CustomEvent("jj:auth", { detail: { user } }));
        return;
      } catch (e) {
        if (e.code === "auth") { await signIn(e.message.includes("만료") ? "expired" : "reauth"); continue; }
        if (e.code === "forbidden") {
          clearToken();
          try { google.accounts.id.disableAutoSelect(); } catch (x) {}
          await new Promise((resolve) => {
            renderGate({ notice: "forbidden", switchAccount: true });
            document.querySelector("[data-switch]").addEventListener("click", resolve, { once: true });
          });
          await signIn();
          continue;
        }
        await new Promise((resolve) => {
          renderGate({ notice: e.code === "network" ? "network" : "unavailable", retry: true });
          document.querySelector("[data-retry]").addEventListener("click", resolve, { once: true });
        });
      }
    }
  }

  async function saveMemory(memory) {
    const data = await api("save", { memory });
    return upsertLocal(data.memory);
  }
  async function deleteMemory(id) {
    await api("delete", { id });
    JJ.data.memories = JJ.data.memories.filter((m) => m.id !== id);
  }

  /* ---------- 사진: 줄이기 + 올리기 ---------- */
  async function decodeImage(file) {
    if ("createImageBitmap" in window) {
      try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) {}
    }
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(codedError("bad_image", `${file.name} 파일을 읽을 수 없어요.`)); };
      img.src = url;
    });
  }
  function toJpeg(img, maxSide, quality) {
    const w = img.width, h = img.height;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", quality);
  }
  // 원본은 긴 변 1920px, 작은 사진은 480px(또는 thumbSide) 로 줄여 (큰 사진 크기는 maxSide 로 바꿀 수 있음) 올림 (드라이브 용량·속도 절약)
  async function uploadPhoto(file, thumbSide, maxSide) {
    const img = await decodeImage(file);
    const full = toJpeg(img, maxSide || 1920, maxSide ? 0.88 : 0.85);
    const thumb = toJpeg(img, thumbSide || 480, 0.8);
    if (img.close) img.close();
    const data = await api("upload", { data: full.split(",")[1], thumb: thumb.split(",")[1] });
    cache.set(data.photo.id, full);
    if (data.photo.thumb) cache.set(data.photo.thumb, thumb);
    return data.photo;
  }
  async function discard(photos) {
    const ids = [];
    (photos || []).forEach((p) => { ids.push(p.id); if (p.thumb) ids.push(p.thumb); });
    if (ids.length) { try { await api("discard", { ids }); } catch (e) {} }
  }

  /* ---------- 사진: 불러오기 ---------- */
  const cache = new Map();   // id → dataURL
  const pending = new Set();

  function apply(id) {
    const url = cache.get(id);
    if (!url) return;
    document.querySelectorAll(`img[data-drive-id="${CSS.escape(id)}"]`).forEach((img) => {
      if (img.getAttribute("src") !== url) {
        img.addEventListener("load", () => img.classList.add("is-loaded"), { once: true });
        img.src = url;
      }
    });
  }

  async function hydrate(root) {
    if (!enabled) return;
    const imgs = Array.from((root || document).querySelectorAll("img[data-drive-id]"));
    const need = [];
    imgs.forEach((img) => {
      const id = img.dataset.driveId;
      if (cache.has(id)) apply(id);
      else if (!pending.has(id) && !need.includes(id)) need.push(id);
    });
    for (let i = 0; i < need.length; i += 6) {
      const batch = need.slice(i, i + 6);
      batch.forEach((id) => pending.add(id));
      try {
        const data = await api("photos", { ids: batch });
        Object.entries(data.photos || {}).forEach(([id, url]) => { cache.set(id, url); apply(id); });
      } catch (e) {
        console.warn("사진을 불러오지 못했어요", e);
      } finally {
        batch.forEach((id) => pending.delete(id));
      }
    }
  }

  return {
    enabled,
    boot,
    api,
    user: () => user,
    signOut,
    saveMemory,
    deleteMemory,
    uploadPhoto,
    discard,
    hydrate,
  };
})();
