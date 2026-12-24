/**
 * 조안코안 사진등록 저장소 (2026-11-30) — 조안코안에서만 쓰는 사진 보관함 · 업로드 · 사용처 확인. 화면은 views/photos.js, 고르는 팝업은 views/photo-pick.js
 * ---------------------------------------------------------
 *   photos : [{ id, orig(원본 파일), view(화면용 2048px), thumb(목록용 480px), name, type, size, viewSize, thumbSize, w, h, takenAt?, at, by, byName, hash }]
 *   - 드라이브 「Record JJ/photobox.json」 + photos/ 폴더 (서버 boxGet · boxUpload · boxDelete, photoBoxVersion 1). 로그인한 두 사람만 볼 수 있음
 *   - 다른 기록은 파일을 복사하지 않고 ref(사진) = { id: view, thumb, name, box: 사진 id } 를 그대로 저장. 기록을 지우거나 사진을 빼도 원본은 남음(서버가 보호)
 *   - 쓰임은 저장하지 않음: 메뉴마다 addSource 로 등록한 실제 기록에서 매번 찾음
 *       JJ.photoBox.addSource({ ready() → 자료를 다 불러왔는지, list() → [{ ids: [파일 id], menu, what, title, go() }] })
 * 업로드
 *   - 한 장씩 준비(해시 · 촬영 시각 · 줄이기)해서 세 장까지 함께 보냄. 서버가 저장을 확인해 준 것만 「완료」
 *   - JPG · PNG · WEBP · GIF 는 15MB 까지 원본 그대로, 더 크거나 HEIC 는 긴 변 4096px JPG 로
 *   - 같은 사진(해시)은 다시 올리지 않음. 연결이 끊기면 두 번까지 저절로, 그래도 안 되면 실패한 것만 다시
 *   - 아직 저장하지 못한 사진은 이 기기(IndexedDB)에 잠시 두었다가 다음에 이어서 저장할 수 있음 (저장되면 지움)
 */
window.JJ = window.JJ || {};

JJ.photoBox = (function () {
  const MB = 1024 * 1024, KEEP = 15 * MB, BIG = 4096, VIEW = 2048, THUMB = 480, LOW = 500 * MB, WHOLE = 100 * MB;
  const OK = { "image/jpeg": 1, "image/png": 1, "image/webp": 1, "image/gif": 1 };
  const KEY = "jj.photobox.v1"; // 미리보기 모드에서만
  const emit = (n, d) => document.dispatchEvent(new CustomEvent(n, { detail: d }));
  const fail = (code, m) => Object.assign(new Error(m), { code });
  const newId = () => `bx-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

  let photos = [], api = null, version = 0, sync = "local", drive = null, loading = null;
  const byView = new Map(), local = new Map(); // local: 방금 올린 사진의 작은 그림(다시 받지 않게)
  function set(list) {
    const next = list.slice().sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
    if (JSON.stringify(next) === JSON.stringify(photos)) return;
    photos = next;
    byView.clear();
    photos.forEach((p) => byView.set(p.view, p));
    emit("jj:box");
  }
  const setSync = (s) => { sync = s; emit("jj:box-sync", { state: s }); };
  const ready = () => !JJ.cloud.enabled || version >= 1;
  if (!JJ.cloud.enabled) { try { set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch (e) {} }
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(photos)); } catch (e) { throw fail("quota", "이 브라우저의 저장 공간이 부족해요."); } };

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    version = (pre && pre.photoBoxVersion) || 0;
    if (pre && pre.error) version = 1; // 설정 응답을 못 받았을 뿐이면 직접 물어봄
    if (version < 1) { setSync("unsupported"); return; }
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && document.querySelector(".pb, .pb-pick")) refresh(); });
    await refresh();
    findLeft();
  }
  function refresh() {
    if (!api || version < 1) return Promise.resolve();
    if (loading) return loading;
    loading = api("boxGet").then((r) => { drive = r.drive || null; set(r.photos); setSync("drive"); if (r.due) clean(); }, () => setSync("error")).finally(() => { loading = null; });
    return loading;
  }
  // 지운 사진의 파일 정리는 기다리지 않고 뒤에서 (서버 boxClean)
  let cleaning = false;
  async function clean() {
    if (cleaning) return;
    cleaning = true;
    try { for (let i = 0; i < 20; i++) { const r = await api("boxClean"); if (r.back) refresh(); if (!r.due) break; } } catch (e) {} finally { cleaning = false; }
  }

  /* ---------- 조회 · 쓰임 ---------- */
  const get = (id) => photos.find((p) => p.id === id) || null;
  const ref = (p) => (p.src ? { id: p.view, src: p.src, name: p.name, box: p.id } : { id: p.view, thumb: p.thumb, name: p.name, box: p.id });
  // 기록에 담긴 저장된 사진이 아직 보관함에 있는지 (보관함을 못 불러왔으면 있다고 봄)
  const alive = (x) => !x || !x.box || sync === "error" || (JJ.cloud.enabled && sync !== "drive") || byView.has(x.id);
  const sources = [];
  const addSource = (s) => sources.push(s);
  const known = () => (!JJ.cloud.enabled || sync === "drive") && sources.every((s) => s.ready()); // 아직 모르면 「미사용」이라고 하지 않음
  function uses() { // Map(사진 id → [{ menu, what, title, go }])
    const map = new Map(), of = new Map();
    photos.forEach((p) => [p.orig, p.view, p.thumb].forEach((id) => id && of.set(id, p.id)));
    sources.forEach((s) => s.list().forEach((u) => new Set(u.ids.map((id) => of.get(id)).filter(Boolean)).forEach((id) => { if (!map.has(id)) map.set(id, []); map.get(id).push(u); })));
    return map;
  }
  const bytes = () => photos.reduce((n, p) => n + (p.size || 0) + (p.viewSize || 0) + (p.thumbSize || 0), 0);

  /* ---------- 사진 준비 ---------- */
  const isHeic = (f) => JJ.knitM.isHeic(f);
  const buf = (b) => b.arrayBuffer();
  async function sha(file) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", await buf(file)))].map((x) => x.toString(16).padStart(2, "0")).join(""); }
  // JPG 의 EXIF DateTimeOriginal. 없거나 읽지 못하면 "" (등록일로 대신하지 않음)
  async function takenAt(file) {
    try {
      const v = new DataView(await buf(file.slice(0, 256 * 1024)));
      if (v.getUint16(0) !== 0xffd8) return "";
      for (let o = 2; o + 4 < v.byteLength;) {
        const m = v.getUint16(o), len = v.getUint16(o + 2);
        if ((m & 0xff00) !== 0xff00 || m === 0xffda) return "";
        if (m === 0xffe1 && v.getUint32(o + 4) === 0x45786966) {
          const t = o + 10, le = v.getUint16(t) === 0x4949, u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
          const find = (dir, tag) => { for (let i = 0, n = u16(dir); i < n; i++) { const e = dir + 2 + i * 12; if (u16(e) === tag) return e; } return 0; };
          const sub = find(t + u32(t + 4), 0x8769);
          const e = sub && find(t + u32(sub + 8), 0x9003);
          if (!e) return "";
          const p = t + u32(e + 8);
          let s = "";
          for (let i = 0; i < 19; i++) s += String.fromCharCode(v.getUint8(p + i));
          const d = s.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}:\d{2}:\d{2})$/);
          return d && d[1] !== "0000" && Number(d[2]) >= 1 && Number(d[2]) <= 12 && Number(d[3]) >= 1 ? `${d[1]}-${d[2]}-${d[3]}T${d[4]}` : "";
        }
        o += 2 + len;
      }
    } catch (e) {}
    return "";
  }
  async function decode(blob) {
    if ("createImageBitmap" in window) { try { return await createImageBitmap(blob, { imageOrientation: "from-image" }); } catch (e) {} }
    return new Promise((yes, no) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); yes(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error("decode")); }; im.src = u; });
  }
  function draw(im, side, q) { // 아이폰 캔버스 한도(16MP) 안에서
    const k = Math.min(1, side / Math.max(im.width, im.height), Math.sqrt(16e6 / (im.width * im.height))), c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(im, 0, 0, c.width, c.height);
    const out = { url: c.toDataURL("image/jpeg", q), w: c.width, h: c.height };
    c.width = c.height = 0;
    if (out.url.length < 100) throw fail("bad_file", "사진을 읽지 못했어요.");
    return out;
  }
  const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = () => no(fail("bad_file", "사진을 읽지 못했어요.")); r.readAsDataURL(blob); });
  // o.whole(가족 전통): HEIC 도 원본 그대로, 15MB 가 넘으면 줄이지 않고 out.big 에 파일을 그대로 넘김(부르는 쪽이 나눠 올림)
  async function prepare(file, hash, o = {}) {
    let src = file, im;
    if (isHeic(file)) { try { src = await JJ.knitM.fromHeic(file); } catch (e) { throw fail("bad_file", e.message); } }
    try { im = await decode(src); } catch (e) { throw fail("bad_file", `${file.name}: 사진을 읽지 못했어요. 지원하지 않는 형식이거나 손상된 파일이에요.`); }
    try {
      const view = draw(im, VIEW, 0.86), thumb = draw(im, THUMB, 0.8);
      const out = { name: file.name.slice(0, 150), hash, takenAt: await takenAt(file), w: im.width, h: im.height, view: view.url, thumb: thumb.url };
      const type = isHeic(file) ? "image/heic" : file.type;
      if (o.whole && (isHeic(file) || OK[type]) && (file.size <= KEEP || (JJ.cloud.enabled && file.size <= WHOLE))) { out.type = type; if (file.size <= KEEP) out.data = await b64(file); else out.big = file; }
      else if (OK[src.type] && src.size <= KEEP) { out.type = src.type; out.data = await b64(src); }
      else { const big = draw(im, BIG, 0.92); out.type = "image/jpeg"; out.data = big.url.split(",")[1]; out.w = big.w; out.h = big.h; out.reduced = true; }
      return out;
    } finally { if (im.close) im.close(); }
  }

  /* ---------- 이 기기에 잠시 두기 (저장하지 못한 사진) ---------- */
  let dbP = null;
  function db() {
    return (dbP = dbP || new Promise((ok, no) => { const r = indexedDB.open("jj-photobox", 1); r.onupgradeneeded = () => r.result.createObjectStore("wait", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => { dbP = null; no(r.error); }; }));
  }
  async function tx(mode, run) { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("wait", mode), r = run(t.objectStore("wait")); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); }
  const me = () => (JJ.cloud.user() || {}).email || "";
  const stash = (x) => tx("readwrite", (s) => s.put({ id: x.id, file: x.file, name: x.file.name, type: x.file.type, by: me(), at: Date.now() })).catch(() => {});
  const unstash = (id) => tx("readwrite", (s) => s.delete(id)).catch(() => {});
  let left = [];
  async function findLeft() {
    try {
      const all = (await tx("readonly", (s) => s.getAll())) || [], old = Date.now() - 14 * 86400000;
      all.filter((x) => x.at < old).forEach((x) => unstash(x.id));
      left = all.filter((x) => x.at >= old && x.by === me() && !queue.some((q) => q.id === x.id));
    } catch (e) { left = []; }
    if (left.length) emit("jj:box-up");
  }
  function resumeLeft() { const xs = left; left = []; push(xs.map((x) => ({ id: x.id, file: new File([x.file], x.name || "사진.jpg", { type: x.type }) }))); }
  function dropLeft() { left.forEach((x) => unstash(x.id)); left = []; emit("jj:box-up"); }

  /* ---------- 업로드 줄 ---------- */
  let queue = []; // { id, file, state: wait|work|done|same|fail, error }
  let running = 0, batch = 0;
  const open = (x) => x.state === "wait" || x.state === "work";
  const busy = () => queue.some(open);
  // 사진 한 장의 진행(0~1). 보내는 동안은 브라우저가 전송량을 알려 주지 않아(구글 서버 제약) 지난번 걸린 시간으로 어림하고, 저장을 확인하기 전에는 다 차지 않음
  const num = (k, d) => { try { return Number(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const learn = (k, v, d) => { try { localStorage.setItem(k, String(Math.round(num(k, d) * 0.6 + v * 0.4))); } catch (e) {} };
  const creep = (ms, est) => 1 - Math.exp((-2.2 * ms) / est);
  const SEC = "jj.box.msPerMB", DEL = "jj.box.msPerDelete";
  function part(x) {
    if (x.state === "done" || x.state === "same" || x.state === "fail") return 1;
    if (x.state !== "work") return 0;
    const t = Date.now();
    if (!x.sent) return 0.12 * creep(t - x.began, 1500);
    return 0.12 + 0.83 * creep(t - x.sent, 3000 + num(SEC, 2500) * x.mb);
  }
  const cells = () => queue.map((x) => ({ id: x.id, thumb: x.thumb || "", p: part(x), state: x.state === "same" ? "done" : x.state }));
  const pct = () => (queue.length ? queue.reduce((n, x) => n + part(x), 0) / queue.length : 0);
  const stat = () => ({ total: queue.length, done: queue.filter((x) => x.state === "done" || x.state === "same").length, same: queue.filter((x) => x.state === "same").length, failed: queue.filter((x) => x.state === "fail").length, waiting: queue.filter(open).length, left: left.length, busy: busy(), errors: queue.filter((x) => x.state === "fail").map((x) => x.error) });
  const changed = () => emit("jj:box-up");
  function accepts(f) { return f.type.startsWith("image/") ? f.type !== "image/svg+xml" : isHeic(f) || (!f.type && /\.(jpe?g|png|webp|gif)$/i.test(f.name)); }
  function add(files) {
    const all = [...files], good = all.filter(accepts);
    if (all.length > good.length) warn("지원하지 않는 파일이에요.", `사진(JPG · PNG · WEBP · GIF · HEIC)만 저장할 수 있어요. ${all.length - good.length}개는 빼고 저장할게요.`);
    push(good.map((file) => ({ id: newId(), file })));
  }
  function push(list) {
    if (!list.length) { changed(); return; }
    if (!ready()) { warn("아직 저장할 수 없어요.", "서버 업데이트가 끝난 뒤 다시 시도해 주세요."); return; }
    if (!busy()) { queue = queue.filter((x) => x.state === "fail"); batch++; } // 새 묶음 (지난 실패는 남김)
    list.forEach((x) => { queue.push({ ...x, state: "wait" }); stash(x); });
    changed();
    pump();
  }
  function retry() { queue.forEach((x) => { if (x.state === "fail") { x.state = "wait"; x.error = null; } }); told = 0; changed(); pump(); }
  function forget() { queue.filter((x) => x.state === "fail").forEach((x) => unstash(x.id)); queue = queue.filter((x) => x.state !== "fail"); changed(); } // 실패한 것 빼기
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const limit = (p, ms) => Promise.race([p, wait(ms).then(() => { throw fail("network", "응답이 오래 걸려요. 연결을 확인해 주세요."); })]);
  async function send(x, data) {
    for (let i = 0; ; i++) {
      try { return await limit(api("boxUpload", { id: x.id, name: data.name, type: data.type, hash: data.hash, w: data.w, h: data.h, takenAt: data.takenAt, data: data.data, view: data.view.split(",")[1], thumb: data.thumb.split(",")[1] }), 150000); }
      catch (e) { if (i >= 2 || !["network", "server_error"].includes(e.code)) throw e; await wait(1500 * (i + 1)); } // 같은 id 로 다시 → 두 번 저장되지 않음
    }
  }
  async function one(x) {
    x.state = "work";
    x.began = Date.now();
    x.sent = 0;
    changed();
    try {
      const hash = await sha(x.file).catch(() => { throw fail("bad_file", `${x.file.name}: 사진을 읽지 못했어요. 다시 선택해 주세요.`); });
      if (photos.some((p) => p.hash === hash) || queue.some((q) => q !== x && q.hash === hash && (open(q) || q.state === "done"))) { x.hash = ""; x.state = "same"; unstash(x.id); return; }
      x.hash = hash;
      const data = await prepare(x.file, hash);
      x.thumb = data.thumb;
      x.mb = (data.data.length + data.view.length + data.thumb.length) / MB;
      x.sent = Date.now();
      changed();
      let photo, dup = false;
      if (JJ.cloud.enabled) { const r = await send(x, data); photo = r.photo; dup = r.dup; local.set(photo.id, data.thumb); }
      else { photo = await JJ.photoBox._mock(x, data); }
      if (!photo || !photo.id || !photo.view) throw fail("server_error", "저장됐는지 확인하지 못했어요.");
      if (!get(photo.id)) set([photo, ...photos]);
      if (!JJ.cloud.enabled) saveLocal();
      if (!dup) learn(SEC, Math.min(20000, Math.max(300, (Date.now() - x.sent - 3000) / x.mb)), 2500);
      x.state = dup ? "same" : "done";
      x.file = null;
      unstash(x.id);
    } catch (e) { x.state = "fail"; x.error = e; x.hash = ""; }
  }
  let told = 0;
  function pump() {
    while (running < 3) {
      const x = queue.find((q) => q.state === "wait");
      if (!x) break;
      running++;
      one(x).finally(() => { running--; changed(); pump(); });
    }
    if (running || busy()) return;
    const s = stat();
    if (s.failed && told !== batch + s.failed / 1e4) { told = batch + s.failed / 1e4; failed(s); }
    if (s.done && JJ.cloud.enabled) refresh();
  }
  function warn(title, text) { if (document.querySelector(".pb, .pb-pick, .kn, .kp")) JJ.knitParts.notice(title, text); else JJ.toast(text); }
  function failed(s) {
    const e = s.errors[0] || {}, all = `사진 ${s.failed}장`, keep = s.done ? ` 이미 저장한 ${s.done}장은 그대로예요.` : "";
    if (e.code === "quota") warn("저장 공간이 부족해요.", `${e.message}${keep}`);
    else if (e.code === "bad_file") warn(`${all}을 저장하지 못했어요.`, `${e.message}${keep}`);
    else if (e.code === "network") warn(`${all}을 저장하지 못했어요.`, `연결 상태를 확인한 뒤 「실패한 사진 다시 시도」를 눌러 주세요.${keep}`);
    else warn(`${all}을 저장하지 못했어요.`, `${e.message || "클라우드에 저장하지 못했어요."} 「실패한 사진 다시 시도」를 눌러 주세요.${keep}`);
  }
  window.addEventListener("beforeunload", (e) => { if (busy()) { e.preventDefault(); e.returnValue = ""; } });

  // 미리보기 모드: 이 브라우저에만
  async function _mock(x, data) {
    const im = await decode(await (await fetch(data.view)).blob()), src = draw(im, 900, 0.8).url;
    return { id: x.id, orig: `o-${x.id}`, view: `v-${x.id}`, thumb: `t-${x.id}`, src, name: data.name, type: data.type, size: Math.round(data.data.length * 0.75), viewSize: 0, thumbSize: 0, w: data.w, h: data.h, ...(data.takenAt ? { takenAt: data.takenAt } : {}), at: new Date().toISOString(), by: "", byName: "", hash: data.hash };
  }

  /* ---------- 지우기 · 원본 ---------- */
  // 다섯 장씩 나눠 지움 → { deleted: [id], blocked: [{ id, where }] }. onStep(끝난 id 들) · 중간에 실패하면 error.deleted 에 이미 지운 것
  async function remove(ids, onStep) {
    const out = { deleted: [], blocked: [] };
    if (!JJ.cloud.enabled) {
      const u = uses();
      out.blocked = ids.filter((id) => u.has(id)).map((id) => ({ id, where: u.get(id)[0].menu + "의 " + u.get(id)[0].what }));
      out.deleted = ids.filter((id) => !u.has(id));
      set(photos.filter((p) => !out.deleted.includes(p.id)));
      saveLocal();
      return out;
    }
    try {
      for (let i = 0; i < ids.length; i += 5) {
        const some = ids.slice(i, i + 5), t = Date.now(), r = await api("boxDelete", { ids: some });
        learn(DEL, Date.now() - t, 4000);
        out.deleted.push(...r.deleted);
        out.blocked.push(...r.blocked);
        set(r.photos);
        if (onStep) onStep(some);
      }
    } catch (e) { e.deleted = out.deleted; throw e; } finally { setTimeout(clean, 130000); }
    return out;
  }
  const deleteMs = () => num(DEL, 4000);
  // 원본 → Blob (필요할 때만 받고 남겨 두지 않음). onPart(0~1)
  async function original(p, onPart) {
    if (p.src) return (await fetch(p.src)).blob();
    if (p.parts) { // 나눠 올린 큰 원본: 차례로 받아 하나로 이음
      const xs = [];
      for (const id of p.parts) {
        const r = await api("photos", { ids: [id] }), url = (r.photos || {})[id];
        if (!url) throw fail("no_file", "원본 사진을 불러오지 못했어요.");
        xs.push(await (await fetch(url)).blob());
        if (onPart) onPart(xs.length / p.parts.length);
      }
      const whole = new Blob(xs, { type: p.type });
      if (whole.size !== p.size) throw fail("no_file", "원본 사진이 온전하지 않아요. 다시 시도해 주세요.");
      return whole;
    }
    const r = await api("photos", { ids: [p.orig] }, onPart && p.size ? (n) => onPart(Math.min(1, n / (p.size * 1.34))) : null);
    const url = (r.photos || {})[p.orig];
    if (!url) throw fail("no_file", "원본 사진을 불러오지 못했어요.");
    return (await fetch(url)).blob();
  }
  async function download(p, onPart) {
    const url = URL.createObjectURL(await original(p, onPart)), a = document.createElement("a");
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }[p.type] || "jpg";
    a.href = url; a.download = `${(p.name || "사진").replace(/\.[^.]+$/, "")}.${ext}`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  // 목록 그림: 보일 때만 불러옴 (lazy(요소) 를 불러 줌)
  const thumb = (p, alt) => { const s = p.src || local.get(p.id); return s ? `<img src="${s}" alt="${JJ.esc(alt || "")}" loading="lazy" decoding="async">` : `<img class="photo__drive" data-lazy-id="${JJ.esc(p.thumb)}" alt="${JJ.esc(alt || "")}">`; };
  function lazy(root) {
    const io = new IntersectionObserver((xs) => {
      let hit = false;
      xs.forEach((x) => { if (!x.isIntersecting) return; io.unobserve(x.target); x.target.dataset.driveId = x.target.dataset.lazyId; hit = true; });
      if (hit) JJ.cloud.hydrate(root);
    }, { rootMargin: "300px" });
    return { look() { root.querySelectorAll("img[data-lazy-id]:not([data-drive-id])").forEach((el) => io.observe(el)); }, stop: () => io.disconnect() };
  }

  return { takenAt, attachCloud, refresh, ready, known, syncState: () => sync, list: () => photos, get, ref, alive, addSource, uses, bytes, drive: () => drive, LOW, add, retry, forget, resumeLeft, dropLeft, stat, cells, pct, creep, deleteMs, busy, remove, original, download, thumb, lazy, prepare, sha, accepts, _mock };
})();
