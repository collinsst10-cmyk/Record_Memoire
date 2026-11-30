/**
 * 조안코안 모바일(아이폰) 보조 — 조안코안 메뉴에서만 씀 (2026-11-30)
 * ---------------------------------------------------------
 *   JJ.knitM.small()            좁은 화면(세로 아이폰) · 눕힌 아이폰. CSS(knit-mobile.css)의 조건과 같음
 *   JJ.knitM.touch()            손가락으로 쓰는 기기
 *   JJ.knitM.accept             사진 고르기의 accept (아이폰은 image/* 만 — 사진 보관함 · 촬영 · 파일이 모두 나오고 보관함 사진은 JPG 로 바꿔 줌)
 *   JJ.knitM.normalize(파일들)    사진인지 확인 + 이 브라우저가 못 읽는 HEIC · HEIF 는 JPG 로 바꿈 → { ok: [File], bad: "안내 글" }
 *   JJ.knitM.send(파일)          사진 한 장 올리기 (긴 변 2560px · 목록용 720px, 연결이 끊기면 두 번까지 다시)
 *   JJ.knitM.drafts             작성 중인 양식의 임시 저장 (이 기기에만: 글 localStorage · 사진 IndexedDB)
 *   JJ.knitM.dates(팝업)         날짜 칸을 아이폰에서도 보이게 · JJ.knitM.lock 뒤 화면 스크롤 잠금 · JJ.knitM.fitViewport 화면 높이와 키보드
 *   JJ.knitM.wake               화면 켜짐 유지 (지원하는 브라우저에서만)
 */
window.JJ = window.JJ || {};

JJ.knitM = (function () {
  const SMALL = "(max-width: 880px), (max-width: 960px) and (max-height: 500px)";
  const mq = window.matchMedia(SMALL), tq = window.matchMedia("(hover: none) and (pointer: coarse)");
  const small = () => mq.matches, touch = () => tq.matches;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const fail = (m, code, kind) => Object.assign(new Error(m), { code, kind });

  /* ---------- 사진 ---------- */
  const HEIC_LIB = "https://cdn.jsdelivr.net/npm/heic-to@1.3.0/dist/iife/heic-to.js"; // libheif(무료). 필요할 때만 불러옴
  const ext = (f) => (f.name.split(".").pop() || "").toLowerCase();
  const isHeic = (f) => /^image\/hei[cf]/.test(f.type) || ["heic", "heif"].includes(ext(f));
  const isImage = (f) => f.type.startsWith("image/") || isHeic(f) || (!f.type && ["jpg", "jpeg", "png", "webp", "gif"].includes(ext(f)));
  async function decode(blob) {
    if ("createImageBitmap" in window) { try { return await createImageBitmap(blob, { imageOrientation: "from-image" }); } catch (e) {} }
    return new Promise((yes, no) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); yes(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error("decode")); }; im.src = u; });
  }
  // 화질을 지키며 JPG 로 (아이폰 캔버스 한도 16MP 안에서)
  async function toJpeg(blob, name) {
    const im = await decode(blob), w = im.width, h = im.height, k = Math.min(1, Math.sqrt(16e6 / (w * h))), c = document.createElement("canvas");
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    if (im.close) im.close();
    const out = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.92));
    c.width = c.height = 0;
    if (!out) throw new Error("decode");
    return new File([out], name, { type: "image/jpeg" });
  }
  let lib = null;
  const heicLib = () => (lib = lib || new Promise((ok, no) => { const s = document.createElement("script"); s.src = HEIC_LIB; s.onload = () => (window.HeicTo ? ok(window.HeicTo) : no(new Error("lib"))); s.onerror = () => no(new Error("lib")); document.head.appendChild(s); }).catch((e) => { lib = null; throw e; }));
  async function fromHeic(f) {
    const name = f.name.replace(/\.hei[cf]$/i, "") + ".jpg";
    try { return await toJpeg(f, name); } catch (e) {} // 사파리는 바로 읽음
    try {
      const out = await (await heicLib())({ blob: f, type: "image/jpeg", quality: 0.92 });
      return new File([out], name, { type: "image/jpeg" });
    } catch (e) { throw fail(`${f.name}: 이 브라우저에서 HEIC 사진을 바꾸지 못했어요. 아이폰에서 바로 올리거나, 사진을 JPG 로 저장해서 올려 주세요.`); }
  }
  // always: 원본을 그대로 두는 곳(도안 파일)에서는 HEIC 를 항상 JPG 로 — 다른 기기에서도 열리게
  async function normalize(files) {
    const ok = [];
    let bad = "";
    for (const f of [...files]) {
      if (!isImage(f)) { bad = "사진 파일만 등록할 수 있어요."; continue; }
      if (!isHeic(f)) { ok.push(f); continue; }
      JJ.toast("HEIC 사진을 준비하고 있어요.");
      try { ok.push(await fromHeic(f)); } catch (e) { bad = e.message; }
    }
    return { ok, bad };
  }
  async function shrink(file) { // 미리보기 모드: 이 브라우저에만 저장
    let im;
    try { im = await decode(file); } catch (e) { throw fail(`${file.name} 파일을 읽을 수 없어요.`); }
    const k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement("canvas");
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    if (im.close) im.close();
    return c.toDataURL("image/jpeg", 0.8);
  }
  async function again(run) {
    for (let i = 0; ; i++) {
      try { return await run(); }
      catch (e) { if (i >= 2 || !["network", "server_error"].includes(e.code)) throw e; await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); }
    }
  }
  async function send(file) {
    if (!JJ.cloud.enabled) return { id: JJ.knit.newId("local"), src: await shrink(file), name: file.name.slice(0, 100) };
    const p = await again(() => JJ.cloud.uploadPhoto(file, 720, 2560));
    return { id: p.id, thumb: p.thumb || "", name: file.name.slice(0, 100) };
  }
  const sendFail = (n, e) => fail(`${n}번째 사진을 올리지 못했어요. 다시 누르면 남은 사진부터 이어서 올려요. (${e.message || "연결을 확인해 주세요."})`, e.code, "photo");

  /* ---------- 작성 중 임시 저장 ---------- */
  const DKEY = (k) => `jj.knit.draft.${k}`;
  const drafts = {
    // state: { ...글, photos: [{ p } | { key, file }] } — 파일은 IndexedDB 에 한 번만
    save(k, state, kept) {
      const photos = (state.photos || []).map((x) => {
        if (x.p) return { p: x.p };
        const id = `draft-${k}-${x.key}`;
        if (!kept.has(id)) { kept.add(id); JJ.knitDoc.stash(id, x.file).catch(() => kept.delete(id)); }
        return { id, key: x.key, name: x.file.name, type: x.file.type };
      });
      try { localStorage.setItem(DKEY(k), JSON.stringify({ ...state, photos, at: Date.now() })); } catch (e) {}
    },
    async load(k) {
      let d = null;
      try { d = JSON.parse(localStorage.getItem(DKEY(k)) || "null"); } catch (e) {}
      if (!d) return null;
      if (Date.now() - d.at > 7 * 86400000) { drafts.clear(k); return null; }
      const photos = [];
      for (const x of d.photos || []) {
        if (x.p) { photos.push({ p: x.p }); continue; }
        try { const b = await JJ.knitDoc.stashed(x.id); if (b) photos.push({ key: x.key, file: new File([b], x.name, { type: x.type }) }); } catch (e) {}
      }
      return { ...d, photos };
    },
    clear(k) {
      let d = null;
      try { d = JSON.parse(localStorage.getItem(DKEY(k)) || "null"); localStorage.removeItem(DKEY(k)); } catch (e) {}
      ((d && d.photos) || []).forEach((x) => x.id && JJ.knitDoc.unstash(x.id));
    },
    /* 양식에 붙이기. o: { key, dirty(), get() → state, put(state) }  → { stop() 저장 · 닫기 때 지움 }
       화면이 꺼지거나 앱이 닫혀도 다음에 같은 양식을 열면 이어서 쓸 수 있음 */
    attach(dlg, o) {
      const kept = new Set();
      let t = 0, over = false;
      const run = () => { clearTimeout(t); if (over || !dlg.isConnected) return; if (o.dirty()) drafts.save(o.key, o.get(), kept); else drafts.clear(o.key); };
      const later = () => { clearTimeout(t); t = setTimeout(run, 700); };
      const hide = () => { if (document.hidden) run(); };
      ["input", "change", "click", "drop"].forEach((n) => dlg.addEventListener(n, later));
      document.addEventListener("visibilitychange", hide);
      window.addEventListener("pagehide", run);
      (async () => {
        const d = await drafts.load(o.key);
        if (!d || over || !dlg.isConnected || o.dirty()) return;
        o.put(d);
        const p = document.createElement("p");
        p.className = "kn-draft";
        p.setAttribute("role", "status");
        p.innerHTML = '작성하던 내용을 불러왔어요. <button class="kn-link" type="button">새로 쓰기</button>';
        p.querySelector("button").onclick = () => { drafts.clear(o.key); over = true; o.restart(); };
        dlg.querySelector(".sm-body").prepend(p);
      })();
      return { stop() { over = true; clearTimeout(t); document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", run); drafts.clear(o.key); } };
    },
  };

  /* ---------- 화면 켜짐 유지 ---------- */
  const wake = {
    ok: "wakeLock" in navigator,
    lock: null,
    want: false,
    async on() { wake.want = true; if (!wake.ok || wake.lock || document.hidden) return !!wake.lock; try { wake.lock = await navigator.wakeLock.request("screen"); wake.lock.addEventListener("release", () => { wake.lock = null; }); } catch (e) { wake.lock = null; } return !!wake.lock; },
    off() { wake.want = false; if (wake.lock) { wake.lock.release().catch(() => {}); wake.lock = null; } },
  };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && wake.want) wake.on(); }); // 다른 앱에 다녀오면 풀리므로 다시

  /* ---------- 화면 높이 · 키보드 ---------- */
  // 조안코안 팝업(확인 · 오류 알림 포함)이 열려 있는 동안 주소창 · 키보드를 뺀 실제로 보이는 높이(--vvh)와 위치(--vvt)를 맞추고, 입력 중인 칸이 가려지지 않게 함
  function fitViewport(dlg) {
    const vv = window.visualViewport;
    let h = vv ? vv.height : window.innerHeight;
    const reveal = (wait) => setTimeout(() => { const a = document.activeElement; if (a && dlg.contains(a) && a.matches("input:not([type=file]):not([type=date]),textarea") && !a.matches("[role=combobox]")) a.scrollIntoView({ block: "center" }); }, wait);
    const fit = () => {
      const now = vv ? vv.height : window.innerHeight;
      dlg.style.setProperty("--vvh", `${Math.round(now)}px`);
      dlg.style.setProperty("--vvt", `${Math.round(vv ? vv.offsetTop : 0)}px`);
      const kb = small() && !!vv && window.innerHeight - now > 120;
      dlg.classList.toggle("is-kb", kb);
      dlg.classList.toggle("is-low", kb && now < 300); // 눕힌 화면 + 키보드: 아래 버튼을 잠시 감춤
      if (small() && now < h - 60) reveal(60);
      h = now;
    };
    const on = () => {
      if (small()) fit();
      else if (dlg.style.getPropertyValue("--vvh")) { dlg.style.removeProperty("--vvh"); dlg.style.removeProperty("--vvt"); dlg.classList.remove("is-kb", "is-low"); }
    };
    const onFocus = () => { if (dlg.classList.contains("is-kb")) reveal(120); }; // 키보드가 올라온 채 다음 칸으로
    on();
    if (vv) { vv.addEventListener("resize", on); vv.addEventListener("scroll", on); }
    window.addEventListener("resize", on);
    dlg.addEventListener("focusin", onFocus);
    return () => {
      if (vv) { vv.removeEventListener("resize", on); vv.removeEventListener("scroll", on); }
      window.removeEventListener("resize", on);
      dlg.removeEventListener("focusin", onFocus);
    };
  }

  /* ---------- 뒤 화면 스크롤 잠금 (아이폰은 overflow: hidden 만으로는 뒤가 밀림) ---------- */
  let lockY = null;
  const lock = {
    on() { if (lockY != null || !small()) return; lockY = window.scrollY; document.body.style.top = `${-lockY}px`; document.documentElement.classList.add("kn-lock"); },
    off() { if (lockY == null) return; const y = lockY; lockY = null; document.documentElement.classList.remove("kn-lock"); document.body.style.top = ""; window.scrollTo({ top: y, behavior: "instant" }); },
  };

  /* ---------- 날짜 칸 ---------- */
  // 아이폰의 날짜 칸은 비어 있으면 아무것도 보이지 않고 글자가 위로 붙음 → 보이는 글자 · 달력 그림은 따로 그리고,
  // 진짜 날짜 칸(투명)을 그 위 전체에 덮어 어디를 눌러도 기본 날짜 선택기가 열리게 함. PC 폭에서는 원래 칸 그대로
  const ICON = '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="14" height="13" rx="2"/><path d="M3 8h14M7 2v4M13 2v4"/></svg>';
  const dayDot = (v) => String(v || "").replace(/-/g, ".");
  function dates(root) {
    const value = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    root.querySelectorAll('input[type="date"]').forEach((el) => {
      if (el.closest(".kn-date")) return;
      const box = document.createElement("span"), text = document.createElement("span");
      box.className = "kn-date";
      el.replaceWith(box);
      text.className = "kn-date__text";
      text.setAttribute("aria-hidden", "true");
      box.append(el, text);
      const paint = () => { const v = value.get.call(el); text.innerHTML = `<b>${v ? dayDot(v) : "날짜 선택"}</b>${ICON}`; box.classList.toggle("is-empty", !v); };
      Object.defineProperty(el, "value", { configurable: true, get: () => value.get.call(el), set(v) { value.set.call(el, v); paint(); } }); // 스크립트로 바꿔도 보이는 글자가 따라감
      ["input", "change", "blur"].forEach((n) => el.addEventListener(n, paint));
      // 다른 휴대폰 · PC 의 좁은 화면: 칸 전체에서 선택기 열기. 아이폰은 칸을 누르면 저절로 열림
      el.addEventListener("click", () => { if (small() && !ios && el.showPicker) { try { el.showPicker(); } catch (e) {} } });
      paint();
    });
  }

  return { SMALL, small, touch, ios, accept: ios ? "image/*" : "image/*,.heic,.heif", isHeic, normalize, fromHeic, send, sendFail, drafts, wake, fitViewport, lock, dates, dayDot };
})();
