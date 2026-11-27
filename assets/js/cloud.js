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
    clearToken();
    return false;
  }

  /* ---------- 서버 호출 ---------- */
  async function api(action, payload) {
    if (!token || !isFresh(token)) {
      await signIn("로그인 시간이 지났어요. 다시 로그인해 주세요.", true);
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
    try { data = await res.json(); } catch (e) {
      throw codedError("server_error", "서버 응답을 읽을 수 없어요. Apps Script 배포 설정(액세스: 모든 사용자)을 확인해 주세요.");
    }
    if (!data.ok) {
      if (data.code === "auth") clearToken();
      throw codedError(data.code, data.error || "요청을 처리하지 못했어요.");
    }
    return data;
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
        storeToken(resp.credential);
        if (pendingResolve) { const r = pendingResolve; pendingResolve = null; r(resp.credential); }
      },
    });
    gisReady = true;
  }

  // 로그인 화면(덮개)을 띄우고, 로그인되면 덮개를 닫고 resolve
  // 작성 중이던 화면은 덮개 아래에 그대로 남아 있어 내용이 사라지지 않습니다.
  function signIn(message, silent) {
    return new Promise(async (done) => {
      const resolve = (t) => { if (!booting) hideGate(); done(t); };
      pendingResolve = resolve;
      renderGate({ message, error: !!message && !silent });
      try {
        await loadGis();
        initGis();
        const slot = document.getElementById("gsi-button");
        if (slot) {
          google.accounts.id.renderButton(slot, {
            theme: "outline", size: "large", shape: "pill", text: "signin_with", locale: "ko", width: 260,
          });
        }
        google.accounts.id.prompt();
      } catch (e) {
        renderGate({ message: e.message, error: true });
      }
    });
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

  function renderGate(o) {
    document.body.classList.add("is-locked");
    let el = document.getElementById("gate");
    if (!el) {
      el = document.createElement("div");
      el.id = "gate";
      document.body.appendChild(el);
    }
    const loading = o && o.loading;
    el.innerHTML = `
      <section class="gate" role="dialog" aria-modal="true" aria-label="로그인">
        <div class="gate__card">
          <span class="gate__mark" aria-hidden="true">${JJ.decor.heartsMark()}</span>
          <span class="overline">Private Archive</span>
          <h1 class="gate__title">두 사람만의 기록집</h1>
          <p class="gate__desc">${loading ? "드라이브에서 기록을 불러오고 있어요…" : "허락된 구글 계정으로 로그인하면 들어올 수 있어요."}</p>
          ${loading ? `<div class="gate__spinner" aria-hidden="true"></div>`
            : o && (o.retry || o.switchAccount) ? "" : `<div id="gsi-button" class="gate__button"></div>`}
          ${o && o.message ? `<p class="gate__msg${o.error ? " is-error" : ""}" role="alert">${JJ.esc(o.message)}</p>` : ""}
          ${o && o.retry ? `<button class="btn btn--secondary" type="button" data-retry>다시 시도</button>` : ""}
          ${o && o.switchAccount ? `<button class="btn btn--ghost btn--sm" type="button" data-switch>다른 계정으로 로그인</button>` : ""}
        </div>
      </section>`;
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
    if (!restoreToken()) await signIn();
    for (;;) {
      try {
        renderGate({ loading: true });
        const data = await api("list");
        JJ.data.memories = data.memories.map(normalize);
        // 관리자 설정(기념일 · 여행 계획)도 드라이브에서 — 한 번만 불러와 나눠 줌
        let pre;
        try { const data = await api("settings"); pre = { ...data, settings: data.settings || {} }; } catch (e) { pre = { error: e }; }
        await JJ.anniv.attachCloud(api, pre);
        await JJ.trips.attachCloud(api, pre);
        await JJ.events.attachCloud(api, pre);
        booting = false;
        hideGate();
        document.dispatchEvent(new CustomEvent("jj:auth", { detail: { user } }));
        return;
      } catch (e) {
        if (e.code === "auth") { await signIn(e.message); continue; }
        if (e.code === "forbidden") {
          clearToken();
          try { google.accounts.id.disableAutoSelect(); } catch (x) {}
          await new Promise((resolve) => {
            renderGate({ message: e.message, error: true, switchAccount: true });
            document.querySelector("[data-switch]").addEventListener("click", resolve, { once: true });
          });
          await signIn();
          continue;
        }
        await new Promise((resolve) => {
          renderGate({ message: e.message, error: true, retry: true });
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
  // 원본은 긴 변 1920px, 작은 사진은 480px 로 줄여 올림 (드라이브 용량·속도 절약)
  async function uploadPhoto(file) {
    const img = await decodeImage(file);
    const full = toJpeg(img, 1920, 0.85);
    const thumb = toJpeg(img, 480, 0.8);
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
