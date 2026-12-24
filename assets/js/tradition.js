/**
 * 가족 전통(FAMILY TRADITION) 저장소 (2026-12-24, v7.0.0) — 화면은 views/tradition.js
 * ---------------------------------------------------------
 *   traditions : 전통마다의 설정 { id: "portrait", base(기준 사진 id, 없으면 첫해의 대표 사진) }
 *   portraits  : 한 해 = 기록 하나 { id: "fp-2026", year, cover, takenAt, place, people: [이름], story, milestones, shot(촬영을 마침) }
 *   photos     : 사진 한 장 = 항목 하나 { id: "ft-…", pid: "fp-2026", orig(원본) · view(2048px) · thumb(480px), name, type, size, w, h, hash, taken, order, at }
 *                미리보기 모드에서는 파일 대신 src(줄인 사진 글자)
 *   - 촬영 일정은 따로 저장하지 않음 — 일정관리(JJ.events)의 일정 하나(id "ft-portrait-연도")가 원본. 거기서 고쳐도 그대로 반영
 *   - 촬영 상태 · 누적 연도 · 이어 온 기간은 저장하지 않고 계산
 * 저장
 *   - 클라우드: 드라이브 「Record JJ/tradition.json」 + photos/ (서버 traditionGet · traditionBulk · traditionUpload, traditionVersion 1). 로그인한 두 사람만
 *   - 글 · 순서는 바뀐 항목만 보내고, 보내지 못하면 기기에 두었다가 다시. 사진은 서버가 저장을 확인한 것만 목록에 올림
 *   - 새 전통을 더할 때: MODULES 에 한 줄 + 자기 화면(views). HOME 은 MODULES 의 home() 을 차례로 보여 줌
 */
window.JJ = window.JJ || {};

JJ.tradition = (function () {
  const KEY = "jj.tradition.v1";
  const COLLS = ["traditions", "portraits", "photos"];
  const START = 2026;
  const copy = (v) => JSON.parse(JSON.stringify(v));
  function tidy(d) {
    const items = (d && d.items) || {};
    return { version: 1, items: Object.fromEntries(COLLS.map((c) => [c, Array.isArray(items[c]) ? items[c].filter((x) => x && x.id) : []])) };
  }
  function load() { try { return tidy(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return tidy(); } }

  let doc = load();
  let api = null, version = 0, sync = "local", syncing = false;
  let pending = [], queueKey = KEY + ".pending";
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const setSync = (s) => { sync = s; emit("jj:tradition-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); return true; } catch (e) { return false; } };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 변경 묶음 적용 (서버 traditionBulk_ 와 같은 규칙). edit: 이미 지워진 항목이면 되살리지 않음
  function apply(d, ops) {
    ops.forEach((o) => {
      const list = d.items[o.coll];
      if (!list) return;
      if (o.del) {
        d.items[o.coll] = list.filter((x) => x.id !== o.id);
        if (o.coll === "portraits") d.items.photos = d.items.photos.filter((p) => p.pid !== o.id);
        return;
      }
      const i = list.findIndex((x) => x.id === o.item.id);
      if (i >= 0) list[i] = { ...list[i], ...o.item };
      else if (!o.edit && o.coll !== "photos") list.push(o.item);
    });
  }
  function adopt(remote) {
    const next = tidy(copy(remote));
    pending.forEach((ops) => apply(next, ops));
    if (JSON.stringify(next) === JSON.stringify(doc)) return;
    doc = next;
    saveLocal();
    emit("jj:tradition");
  }
  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() || {}).email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    version = (pre && pre.traditionVersion) || 0;
    if (pre && pre.error) version = 1; // 설정 응답을 못 받았을 뿐이면 저장 서버에 직접 물어봄
    if (version < 1) { setSync("unsupported"); return; }
    window.addEventListener("online", refresh);
    JJ.cloud.onReturn(refresh);
    await refresh();
  }
  let again = false; // 읽는 사이에 사진이 새로 올라가면 읽은 값이 옛것일 수 있어 한 번 더 읽음
  async function refresh() {
    if (!api || version < 1 || syncing) return;
    syncing = true;
    again = false;
    try {
      const known = sync === "drive";
      if (pending.length) setSync("saving");
      let res = known && pending.length ? null : await api("traditionGet");
      while (pending.length) {
        try { res = await api("traditionBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요."); // 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
          res = await api("traditionGet");
        }
        pending.shift();
        persistQueue();
      }
      if (!again) adopt(res.tradition);
      setSync("drive");
    } catch (e) {
      if (e && e.code === "bad_request" && /알 수 없는 요청/.test(e.message || "")) { version = 0; setSync("unsupported"); }
      else setSync("error");
    } finally { syncing = false; }
    if ((pending.length || again) && sync === "drive") refresh();
  }
  function send(list) {
    const ops = copy(list), before = copy(doc);
    apply(doc, ops);
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:tradition");
    refresh();
  }
  const ready = () => !api || version >= 1;
  const known = () => !JJ.cloud.enabled || sync === "drive"; // 아직 모르면 「기록이 없다」고 하지 않음

  /* ---------- 조회 ---------- */
  const thisYear = () => Math.max(START, Number(JJ.anniv.todayISO().slice(0, 4)));
  const pidOf = (year) => `fp-${year}`;
  const portrait = (year) => doc.items.portraits.find((x) => x.id === pidOf(year)) || null;
  const photosOf = (year) => doc.items.photos.filter((p) => p.pid === pidOf(year)).sort((a, b) => (a.order || 0) - (b.order || 0) || (a.id < b.id ? -1 : 1));
  const photo = (id) => doc.items.photos.find((p) => p.id === id) || null;
  const yearOf = (p) => Number(p.pid.slice(3));
  function coverOf(year) { const r = portrait(year), ps = photosOf(year); return ps.find((p) => r && p.id === r.cover) || ps[0] || null; }
  // 사진이 있는 해 (오래된 해부터)
  const photoYears = () => [...new Set(doc.items.photos.map(yearOf))].sort((a, b) => a - b);
  const hasText = (r) => !!(r.story || r.takenAt || r.place || r.milestones || (r.people || []).length);
  // 시간 줄에 보일 해: 기록이 있는 해 + 올해 (앞으로의 해는 만들지 않음)
  const years = () => [...new Set([...photoYears(), ...doc.items.portraits.filter(hasText).map((r) => r.year), thisYear()])].sort((a, b) => a - b);
  const latest = () => { const ys = photoYears(), y = thisYear(); return ys.includes(y) || !ys.length ? y : ys[ys.length - 1]; };
  const setting = (id) => doc.items.traditions.find((t) => t.id === id) || { id };
  function basePhoto() { const b = photo(setting("portrait").base || ""); return b || coverOf(photoYears()[0]) || null; }
  const dayOf = (year) => { const r = portrait(year), c = coverOf(year); return (r && r.takenAt) || (c && c.taken) || ""; };
  // 함께한 가족으로 적어 본 이름 (많이 적은 순)
  function people() {
    const n = new Map();
    doc.items.portraits.forEach((r) => (r.people || []).forEach((x) => n.set(x, (n.get(x) || 0) + 1)));
    return [...n.keys()].sort((a, b) => n.get(b) - n.get(a) || a.localeCompare(b, "ko"));
  }

  /* ---------- 촬영 일정 · 상태 ---------- */
  const eventId = (year) => `ft-portrait-${year}`;
  const plan = (year) => JJ.events.get(eventId(year));
  // done 사진 등록 완료 · shot 촬영 완료 · plan 촬영 예정 · "" 아직 정하지 않음
  function status(year) {
    if (photosOf(year).length) return "done";
    const r = portrait(year);
    return r && r.shot ? "shot" : plan(year) ? "plan" : "";
  }
  const STATUS = { done: "사진 등록 완료", shot: "촬영 완료", plan: "촬영 예정", "": "일정을 기다리는 중" };
  // 일정을 정할 해: 올해 사진이 이미 있으면 다음 해
  const planYear = () => { const y = thisYear(); return status(y) === "done" ? y + 1 : y; };
  function savePlan(year, { date, time, place, memo }) {
    // 그해 사진이 해를 넘겨 찍히는 때가 있어 다음 해 2월까지만 받음
    if (date && (date < `${year}-01-01` || date > `${year + 1}-02-29`)) throw Object.assign(new Error(`${year}년 가족사진을 찍을 날로 골라 주세요.`), { field: "date" });
    const input = { title: `${year} 가족사진 촬영`, date, time, place, memo, who: "both" }, old = plan(year);
    return old ? JJ.events.update(old.id, { ...input, title: old.title, who: old.who, end: old.end > date && old.date === date ? old.end : date, endTime: old.time === time ? old.endTime : "" }) : JJ.events.add(input, eventId(year));
  }
  // HOME 의 연말 안내: 12월인데 올해 사진이 아직 없을 때 한 줄 (자료를 불러오기 전에는 알리지 않음)
  function yearEnd() {
    const t = JJ.anniv.todayISO(), y = thisYear();
    return known() && ready() && t.slice(5, 7) === "12" && Number(t.slice(0, 4)) === y && status(y) !== "done" ? { year: y, status: status(y), plan: plan(y) } : null;
  }

  /* ---------- 사진 올리기 (화면을 떠나도 계속, 한 장씩) ---------- */
  const ups = []; // { id, year, file, url, state: wait|work|send|fail, err }
  let upBusy = false;
  const upEmit = () => emit("jj:tradition-up");
  const newId = () => `ft-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  let tick = Date.now();
  function add(year, files) {
    if (!ready()) { JJ.toast("서버 업데이트가 끝난 뒤 사진을 올릴 수 있어요."); return; }
    const all = [...files], good = all.filter(JJ.photoBox.accepts);
    if (good.length < all.length) JJ.toast("사진 파일만 올릴 수 있어요.");
    good.forEach((file) => ups.push({ id: newId(), year, file, url: URL.createObjectURL(file), order: (tick = Math.max(tick + 1, Date.now())), state: "wait" }));
    upEmit();
    pump();
  }
  const PART = 8 * 1024 * 1024;
  async function send1(action, payload) {
    for (let i = 0; ; i++) {
      try { return await Promise.race([api(action, payload), pause(150000).then(() => { throw Object.assign(new Error("응답이 오래 걸려요. 연결을 확인해 주세요."), { code: "network" }); })]); }
      catch (e) { if (i >= 2 || !["network", "server_error"].includes(e.code)) throw e; await pause(1500 * (i + 1)); } // 같은 id 로 다시 보내므로 두 번 저장되지 않음
    }
  }
  // 15MB 가 넘는 원본은 8MB 씩 나눠 먼저 올림. 다시 올릴 때 이미 올라간 조각은 서버가 그대로 씀
  async function sendParts(x, hash) {
    const n = Math.ceil(x.file.size / PART), ids = [];
    for (let i = 0; i < n; i++) {
      x.pct = Math.round((i / n) * 100);
      upEmit();
      const blob = x.file.slice(i * PART, (i + 1) * PART);
      ids.push((await send1("traditionPart", { hash, no: i + 1, of: n, size: blob.size, data: await b64(blob) })).id);
    }
    x.pct = 100;
    return ids;
  }
  const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = () => no(new Error("사진을 읽지 못했어요.")); r.readAsDataURL(blob); });
  async function pump() {
    if (upBusy) return;
    upBusy = true;
    let x, same = 0, small = 0;
    while ((x = ups.find((u) => u.state === "wait"))) {
      x.state = "work";
      upEmit();
      try {
        const pid = pidOf(x.year), hash = await JJ.photoBox.sha(x.file);
        if (photosOf(x.year).some((p) => p.hash === hash)) same++;
        else {
          const d = await JJ.photoBox.prepare(x.file, hash, { whole: true });
          const taken = (d.takenAt || "").slice(0, 10);
          x.state = "send";
          upEmit();
          let ph;
          if (api) {
            const parts = d.big ? await sendParts(x, hash) : null;
            const r = await send1("traditionUpload", { id: x.id, pid, hash, name: d.name, type: d.type, w: d.w, h: d.h, taken, order: x.order, reduced: !!d.reduced, ...(parts ? { parts, size: x.file.size } : { data: d.data }), view: d.view.split(",")[1], thumb: d.thumb.split(",")[1] });
            if (!r.photo || !r.photo.view) throw new Error("저장됐는지 확인하지 못했어요.");
            ph = r.photo;
            if (r.dup) same++;
            if (syncing) again = true;
          } else ph = { ...(await JJ.photoBox._mock(x, d)), pid, taken, order: x.order };
          if (d.reduced) small++;
          if (!portrait(x.year)) doc.items.portraits.push({ id: pid, year: x.year });
          if (!photo(ph.id)) doc.items.photos.push(ph);
          if (!saveLocal() && !api) { doc.items.photos = doc.items.photos.filter((p) => p.id !== ph.id); throw new Error("이 브라우저의 저장 공간이 부족해요."); }
        }
        URL.revokeObjectURL(x.url);
        ups.splice(ups.indexOf(x), 1);
        emit("jj:tradition");
      } catch (e) { x.state = "fail"; x.err = (e && e.message) || "올리지 못했어요."; }
      upEmit();
    }
    upBusy = false;
    const bad = ups.filter((u) => u.state === "fail");
    if (bad.length) JJ.toast(`사진 ${bad.length}장을 올리지 못했어요. ${bad[0].err}`);
    else if (small) JJ.toast(`100MB가 넘는 사진 ${small}장은 긴 변 4096px로 줄여 저장했어요.`);
    else if (same) JJ.toast(`이미 올린 사진 ${same}장은 건너뛰었어요.`);
  }
  const upsOf = (year) => ups.filter((u) => u.year === year);
  function retry(id) { const u = ups.find((x) => x.id === id); if (u) { u.state = "wait"; upEmit(); pump(); } }
  function drop(id) { const i = ups.findIndex((x) => x.id === id && x.state !== "work" && x.state !== "send"); if (i >= 0) { URL.revokeObjectURL(ups[i].url); ups.splice(i, 1); upEmit(); } }
  window.addEventListener("beforeunload", (e) => { if (upBusy) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- 내려받기: 원본 한 장 · 한 해를 묶음(ZIP)으로 ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  // 내려받는 사본에서 찍은 위치(GPS)만 비움 — 화질 · 날짜는 그대로, 드라이브의 원본은 건드리지 않음
  function hidePlace(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let s = "";
    for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    const tiff = (t) => {
      try {
        const le = v.getUint16(t) === 0x4949;
        if (!le && v.getUint16(t) !== 0x4d4d) return;
        const u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le), dir = t + u32(t + 4), SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
        for (let i = 0; i < u16(dir); i++) {
          const e = dir + 2 + i * 12;
          if (u16(e) !== 0x8825) continue;
          const g = t + u32(e + 8), n = u16(g);
          for (let k = 0; k < n; k++) { const x = g + 2 + k * 12, len = (SIZE[u16(x + 2)] || 0) * u32(x + 4); if (len > 4) b.fill(0, t + u32(x + 8), t + u32(x + 8) + len); }
          b.fill(0, g, g + 2 + n * 12);
        }
      } catch (e) {} // 읽을 수 없는 정보는 그대로 둠
    };
    for (let i = s.indexOf("Exif\0\0"); i >= 0; i = s.indexOf("Exif\0\0", i + 6)) tiff(i + 6);
    if (s.startsWith("RIFF")) { const i = s.indexOf("EXIF"); if (i > 0) tiff(i + 8); }
    if (s.startsWith("\x89PNG")) { const i = s.indexOf("eXIf"); if (i > 0) { tiff(i + 4); const n = v.getUint32(i - 4); if (i + 8 + n <= b.length) v.setUint32(i + 4 + n, crc32(b.subarray(i, i + 4 + n))); } }
    // 편집 프로그램이 글자로 적어 둔 위치 (XMP)
    const xmp = /exif:GPS\w+(?:="([^"]*)"|>([^<]*)<)/g;
    for (let m; (m = xmp.exec(s));) { const text = m[1] || m[2] || "", at = m.index + m[0].length - 1 - text.length; b.fill(32, at, at + text.length); }
    return b;
  }
  const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/heic": "heic" };
  async function original(p, onPart) {
    const blob = await JJ.photoBox.original(p, onPart);
    return new Blob([hidePlace(new Uint8Array(await blob.arrayBuffer()))], { type: blob.type });
  }
  const nameOf = (p, n) => `가족사진-${yearOf(p)}-${String(n).padStart(2, "0")}.${p.src ? "jpg" : EXT[p.type] || "jpg"}`;
  function give(blob, name) {
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  const download = async (p, onPart) => give(await original(p, onPart), nameOf(p, photosOf(yearOf(p)).findIndex((x) => x.id === p.id) + 1));
  // 압축하지 않는 ZIP (사진은 이미 압축돼 있음) — files: [[이름, Uint8Array]]
  function zip(files) {
    const parts = [], dir = [], u8 = new TextEncoder();
    let at = 0;
    files.forEach(([name, b]) => {
      const n = u8.encode(name), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), crc = crc32(b);
      h.setUint32(0, 0x04034b50, true); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true);
      [[h, 4], [c, 6]].forEach(([d, o]) => { d.setUint16(o, 20, true); d.setUint16(o + 2, 0x800, true); d.setUint16(o + 8, 0x21, true); d.setUint32(o + 10, crc, true); d.setUint32(o + 14, b.length, true); d.setUint32(o + 18, b.length, true); d.setUint16(o + 22, n.length, true); });
      c.setUint32(42, at, true);
      parts.push(h.buffer, n, b);
      dir.push(c.buffer, n);
      at += 30 + n.length + b.length;
    });
    const size = dir.reduce((n, x) => n + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob([...parts, ...dir, e.buffer], { type: "application/zip" });
  }
  // 한 해의 원본 사진 + 기록(사람이 읽는 글 · 되살리는 데 쓰는 자료). onStep(끝난 장 수, 전체)
  async function downloadYear(year, onStep) {
    const ps = photosOf(year), r = portrait(year) || {}, files = [], u8 = new TextEncoder(), cover = coverOf(year);
    for (let i = 0; i < ps.length; i++) {
      if (onStep) onStep(i, ps.length);
      files.push([nameOf(ps[i], i + 1), new Uint8Array(await (await original(ps[i])).arrayBuffer())]);
    }
    const lines = [`${year} 가족사진`, dayOf(year) && `촬영일: ${dayOf(year)}`, r.place && `장소: ${r.place}`, (r.people || []).length && `함께한 가족: ${r.people.join(", ")}`, cover && `대표 사진: ${nameOf(cover, ps.indexOf(cover) + 1)}`, r.story && `\n${r.story}`, r.milestones && `\n가족의 변화 · 특별한 일\n${r.milestones}`];
    files.push(["기록.txt", u8.encode("\ufeff" + lines.filter(Boolean).join("\r\n").replace(/\r?\n/g, "\r\n"))]);
    const plain = ({ id, name, type, w, h, taken, order, hash }, i) => ({ file: nameOf(ps[i], i + 1), id, name, type, w, h, taken, order, hash });
    files.push(["기록.json", u8.encode(JSON.stringify({ tradition: "portrait", year, takenAt: r.takenAt || "", place: r.place || "", people: r.people || [], story: r.story || "", milestones: r.milestones || "", cover: cover ? cover.id : "", photos: ps.map(plain) }, null, 2))]);
    give(zip(files), `가족사진-${year}.zip`);
  }

  /* ---------- 전통 목록 (HOME 이 차례로 보여 줌) ---------- */
  const MODULES = [{ id: "portrait", type: "portrait", title: "FAMILY PORTRAIT", startYear: START, href: "#/tradition/portrait" }];

  return {
    START, MODULES, STATUS, thisYear, pidOf, portrait, photosOf, photo, yearOf, coverOf, photoYears, years, latest, basePhoto, dayOf, people,
    plan, status, planYear, savePlan, yearEnd, send, add, upsOf, retry, drop, original, download, downloadYear,
    attachCloud, refresh, ready, known, syncState: () => sync, _hidePlace: hidePlace, _zip: zip,
  };
})();
