/**
 * 조안코안 도안 — 원본 파일 · 쪽 그리기 · 정리본 자료 · AI 분석 (화면은 views/knit-patterns.js)
 * ---------------------------------------------------------
 * 원본 파일: 그대로 드라이브에 저장(서버 knitFile). 15MB 를 넘으면 8MB 조각(parts)으로 나눠 올리고, 열거나 내려받을 때 이어서 원본과 같은 파일로 되돌림 · 불러온 파일은 이 브라우저(IndexedDB)에 잠시 보관해 다시 열 때 빠르게
 *           미리보기 모드에서는 IndexedDB 에만 저장
 * PDF: PDF.js 4.10.38 (cdnjs, 무료 · 도안을 열 때만 불러옴). 여러 파일로 된 도안은 쪽 번호를 이어서 셈
 * AI : 생성 버튼을 눌렀을 때만 서버(knitAi)로 쪽 그림 + 추출한 글자를 보냄. 서버가 Google Gemini 무료 등급을 대신 부름
 *      받은 결과는 ① 모양 정리 ② 여러 묶음 합치기 ③ 글자가 있는 쪽은 숫자가 원본에 실제로 있는지 대조 → 없으면 「원본 확인 필요」
 */
window.JJ = window.JJ || {};

JJ.knitDoc = (function () {
  const PDF = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/";
  const PKG = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/";
  const TYPES = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
  const MB = 1024 * 1024, MAX_FILE = 100 * MB, WHOLE = 15 * MB, PART = 8 * MB, MAX_FILES = 40, MAX_CACHE = 300 * 1024 * 1024;
  const fail = (code, m) => Object.assign(new Error(m), { code });

  /* ---------- 이 브라우저의 파일 보관함 (IndexedDB) ---------- */
  let dbP = null;
  function db() {
    return (dbP = dbP || new Promise((ok, no) => {
      const r = indexedDB.open("jj-knit-files", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("files", { keyPath: "id" });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => { dbP = null; no(r.error); };
    }));
  }
  async function tx(mode, run) {
    const d = await db();
    return new Promise((ok, no) => {
      const t = d.transaction("files", mode), r = run(t.objectStore("files"));
      t.oncomplete = () => ok(r && r.result);
      t.onerror = t.onabort = () => no(t.error || new Error("보관함 오류"));
    });
  }
  async function keep(id, blob) {
    await tx("readwrite", (s) => s.put({ id, blob, size: blob.size, at: Date.now() }));
    if (!JJ.cloud.enabled) return; // 미리보기에서는 원본이 여기에만 있으므로 지우지 않음
    const all = (await tx("readonly", (s) => s.getAll())).sort((a, b) => b.at - a.at);
    let sum = 0;
    const old = all.filter((x) => (sum += x.size) > MAX_CACHE && x.id !== id);
    if (old.length) await tx("readwrite", (s) => old.forEach((x) => s.delete(x.id)));
  }
  async function again(run) { // 조각 하나가 실패하면 두 번까지 다시
    for (let i = 0; ; i++) {
      try { return await run(); }
      catch (e) { if (i >= 2 || !["network", "server_error", "no_file"].includes(e.code)) throw e; await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); }
    }
  }
  async function fromDrive(f) {
    const get = (id) => again(async () => {
      const url = ((await JJ.cloud.api("photos", { ids: [id] })).photos || {})[id];
      if (!url) throw fail("no_file", "원본 파일을 불러오지 못했어요.");
      return (await fetch(url)).blob();
    });
    if (!f.parts) return get(f.id);
    const out = [];
    let n = 0;
    const left = f.parts.map((id, i) => [id, i]);
    const say = () => document.dispatchEvent(new CustomEvent("jj:knit-load", { detail: { id: f.id, pct: Math.round((n / f.parts.length) * 100) } }));
    say();
    await Promise.all([0, 1].map(async () => { for (let x; (x = left.shift()); ) { out[x[1]] = await get(x[0]); n++; say(); } })); // 두 개씩
    const blob = new Blob(out, { type: f.type });
    if (blob.size !== f.size) throw fail("no_file", "원본 파일의 일부를 불러오지 못했어요.");
    return blob;
  }
  const memory = new Map(); // id → Blob (이번 접속 동안)
  async function blobOf(f) {
    if (memory.has(f.id)) return memory.get(f.id);
    let blob = null;
    try { const hit = await tx("readonly", (s) => s.get(f.id)); blob = hit && hit.blob; } catch (e) {}
    if (!blob && JJ.cloud.enabled) {
      blob = await fromDrive(f);
      keep(f.id, blob).catch(() => {});
    }
    if (!blob) throw fail("no_file", "원본 파일을 불러오지 못했어요.");
    memory.set(f.id, blob);
    return blob;
  }
  const forget = (files) => { (files || []).forEach((f) => { memory.delete(f.id); tx("readwrite", (s) => s.delete(f.id)).catch(() => {}); }); };

  /* ---------- 파일 종류 ---------- */
  const typeOf = (file) => TYPES[(file.name.split(".").pop() || "").toLowerCase()] || (Object.values(TYPES).includes(file.type) ? file.type : "");
  const baseName = (n) => String(n || "").replace(/\.[^.]{1,5}$/, "").trim();
  function check(file) {
    if (!typeOf(file)) return `${file.name}: PDF · JPG · PNG · WEBP 파일만 올릴 수 있어요.`;
    if (file.size > MAX_FILE) return `${file.name}: 파일 하나는 100MB 까지 올릴 수 있어요.`;
    if (!file.size) return `${file.name}: 빈 파일이에요.`;
    return "";
  }

  /* ---------- 문서 열기 ---------- */
  let libP = null;
  function pdfLib() {
    return (libP = libP || import(PDF + "pdf.min.mjs").then((m) => { m.GlobalWorkerOptions.workerSrc = PDF + "pdf.worker.min.mjs"; return m; })
      .catch(() => { libP = null; throw fail("pdf_lib", "PDF 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."); }));
  }
  async function openPdf(blob) {
    const lib = await pdfLib();
    try {
      return await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), cMapUrl: PKG + "cmaps/", cMapPacked: true, standardFontDataUrl: PKG + "standard_fonts/", isEvalSupported: false }).promise;
    } catch (e) {
      throw fail("bad_pdf", e && e.name === "PasswordException" ? "비밀번호가 걸린 PDF 는 열 수 없어요." : "PDF 를 읽지 못했어요. 파일이 손상되지 않았는지 확인해 주세요.");
    }
  }
  // 파일 하나 → { pages, draw(i, 너비 px) → canvas, text(i), close }
  async function openFile(blob, type) {
    if (type === "application/pdf") {
      const pdf = await openPdf(blob);
      return {
        pages: pdf.numPages,
        async draw(i, width, hold, back) {
          const page = await pdf.getPage(i), one = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: width / one.width }), c = document.createElement("canvas");
          c.width = Math.round(vp.width); c.height = Math.round(vp.height);
          const task = page.render({ canvasContext: c.getContext("2d"), viewport: vp, background: "#fff", intent: back ? "print" : "display" }); // back: 다른 탭을 보는 동안에도 멈추지 않게
          if (hold) hold(() => task.cancel());
          await task.promise;
          return c;
        },
        async ratio(i) { const v = (await pdf.getPage(i)).getViewport({ scale: 1 }); return v.height / v.width; },
        async text(i) {
          const t = await (await pdf.getPage(i)).getTextContent();
          return t.items.map((x) => (x.str || "") + (x.hasEOL ? "\n" : " ")).join("").replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").trim();
        },
        close() { pdf.destroy(); },
      };
    }
    let bmp;
    try { bmp = await createImageBitmap(blob, { imageOrientation: "from-image" }); } catch (e) { throw fail("bad_image", "그림 파일을 읽지 못했어요."); }
    return {
      pages: 1,
      async draw(i, width) {
        const c = document.createElement("canvas"), w = Math.round(width);
        c.width = w; c.height = Math.round((bmp.height * w) / bmp.width);
        const g = c.getContext("2d");
        g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
        return c;
      },
      async ratio() { return bmp.height / bmp.width; },
      async text() { return ""; },
      close() { bmp.close(); },
    };
  }
  // 도안 전체를 하나의 문서처럼 (쪽 번호를 이어서). 필요한 파일만 그때 불러옴
  function open(pattern) {
    const files = pattern.files || [], opened = new Map();
    let n = 0;
    const map = [];
    files.forEach((f) => { for (let i = 1; i <= Math.max(1, f.pages || 1); i++) map[++n] = { f, i }; });
    const src = (p) => {
      const { f } = map[p];
      if (!opened.has(f.id)) { const job = blobOf(f).then((b) => openFile(b, f.type)); opened.set(f.id, job); job.catch(() => opened.delete(f.id)); }
      return opened.get(f.id);
    };
    const cap = async (s, i, w) => { const r = await s.ratio(i); return Math.max(1, Math.min(w, Math.sqrt(16e6 / r))); }; // 캔버스가 너무 커지지 않게
    return {
      pages: n,
      async draw(p, width, hold) { const s = await src(p), i = map[p].i; return s.draw(i, await cap(s, i, width), hold); },
      async text(p) { return (await src(p)).text(map[p].i); },
      async image(p, longSide) { const s = await src(p), i = map[p].i, r = await s.ratio(i); return (await s.draw(i, r > 1 ? longSide / r : longSide, null, true)).toDataURL("image/jpeg", 0.82); },
      close() { opened.forEach((job) => job.then((s) => s.close()).catch(() => {})); opened.clear(); },
    };
  }

  /* ---------- 올리기 ---------- */
  // 고른 파일 검사: 열어 보고 쪽 수와 첫 쪽 그림을 얻음
  async function prepare(file) {
    const bad = check(file);
    if (bad) throw fail("bad_file", bad);
    const type = typeOf(file), s = await openFile(file, type);
    try { return { file, type, name: file.name.slice(0, 150), size: file.size, pages: s.pages, thumb: (await s.draw(1, 720, null, true)).toDataURL("image/jpeg", 0.82) }; }
    finally { s.close(); }
  }
  const base64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = () => no(fail("read", "파일을 읽지 못했어요.")); r.readAsDataURL(blob); });
  // say(퍼센트), made(드라이브에 만든 파일 id): 저장하지 않고 닫으면 정리하도록 바로 알려 줌
  async function upload(x, say, made) {
    const send = (name, type, blob) => again(async () => (await JJ.cloud.api("knitFile", { name, type, data: await base64(blob) })).file.id).then((i) => { made(i); return i; });
    let id, parts;
    if (!JJ.cloud.enabled) { id = JJ.knit.newId("local"); made(id); }
    else if (x.size <= WHOLE) id = await send(x.name, x.type, x.file);
    else {
      id = JJ.knit.newId("big");
      parts = [];
      const total = Math.ceil(x.size / PART);
      for (let i = 0; i < total; i++) {
        say(Math.round((i / total) * 100));
        parts.push(await send(`${x.name}.${String(i + 1).padStart(2, "0")}of${total}`, "application/octet-stream", x.file.slice(i * PART, (i + 1) * PART)));
      }
    }
    try { await keep(id, x.file); } catch (e) { if (!JJ.cloud.enabled) throw fail("quota", "이 브라우저의 저장 공간이 부족해요."); }
    memory.set(id, x.file);
    return { id, name: x.name, type: x.type, size: x.size, pages: x.pages, ...(parts ? { parts } : {}) };
  }
  async function uploadThumb(dataUrl) {
    if (JJ.cloud.enabled) return { id: (await JJ.cloud.api("upload", { data: dataUrl.split(",")[1] })).photo.id };
    const im = new Image(); im.src = dataUrl; await im.decode();
    const c = document.createElement("canvas"), k = Math.min(1, 420 / im.width);
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    return { id: JJ.knit.newId("local"), src: c.toDataURL("image/jpeg", 0.75) };
  }
  async function thumbOf(f) { const s = await openFile(await blobOf(f), f.type); try { return (await s.draw(1, 720, null, true)).toDataURL("image/jpeg", 0.82); } finally { s.close(); } }
  const discard = (ids) => { if (JJ.cloud.enabled && ids.length) JJ.cloud.discard(ids.map((id) => ({ id }))); else forget(ids.map((id) => ({ id }))); };
  async function download(f) {
    const url = URL.createObjectURL(await blobOf(f)), a = document.createElement("a");
    a.href = url; a.download = f.name || "도안"; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  /* ---------- 정리본 자료 ---------- */
  // f: [키, 이름, 크기]   kv: 이름-값 줄
  const SECS = [
    { k: "basics", t: "기본 정보", kind: "kv", f: [["k", "항목"], ["v", "내용"]], seed: ["작품 종류", "뜨개 방식", "난이도", "완성 크기", "게이지"] },
    { k: "materials", t: "준비물", kind: "kv", f: [["k", "항목"], ["v", "내용"]], seed: ["실 종류", "실 사용량", "바늘 종류 및 크기", "기타 준비물"] },
    { k: "abbr", t: "뜨개 기호 및 약어", kind: "abbr", f: [["sym", "원본 표기"], ["ko", "한국어 명칭"], ["how", "뜨는 방법"]] },
    { k: "steps", t: "전체 제작 순서", kind: "list", f: [["title", "제작 단계"], ["text", "핵심 설명"]] },
    { k: "rows", t: "단별 · 단계별 상세", kind: "rows", f: [["part", "부분"], ["row", "단수"], ["how", "뜨개 방법"], ["sts", "코 수"], ["rep", "반복 구간 · 횟수"], ["shape", "늘림 · 줄임"], ["raw", "원문 표기"]] },
    { k: "charts", t: "차트 · 기호도", kind: "list", f: [["title", "차트"], ["text", "읽는 법"]] },
    { k: "finish", t: "마무리 방법", kind: "text", f: [["text", "내용"]] },
    { k: "cautions", t: "주의 사항", kind: "text", f: [["text", "내용"]] },
    { k: "extra", t: "추가 항목", kind: "list", f: [["title", "제목"], ["text", "내용"]] },
  ];
  const str = (v, n) => (v == null ? "" : typeof v === "object" ? "" : String(v)).trim().slice(0, n || 4000);
  const empty = () => Object.fromEntries(SECS.map((s) => [s.k, []]));
  const blank = () => { const b = empty(); SECS.forEach((s) => { if (s.seed) b[s.k] = s.seed.map((k) => ({ k, v: "", p: [], q: false })); }); return b; };
  const filled = (s, x) => s.f.some(([k]) => (s.kind === "kv" && k === "k" ? false : x[k]));
  function tidy(raw, total) {
    const b = empty();
    SECS.forEach((s) => {
      (Array.isArray(raw && raw[s.k]) ? raw[s.k] : []).slice(0, 600).forEach((x) => {
        if (!x || typeof x !== "object") return;
        const o = Object.fromEntries(s.f.map(([k]) => [k, str(x[k])]));
        if (!filled(s, o)) return;
        o.p = [...new Set((Array.isArray(x.p) ? x.p : [x.p]).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= total))].sort((m, n) => m - n).slice(0, 20);
        o.q = x.q === true;
        if (x.why) o.why = str(x.why, 300);
        b[s.k].push(o);
      });
    });
    return b;
  }
  const isEmpty = (b) => !SECS.some((s) => (b[s.k] || []).some((x) => filled(s, x)));
  function merge(list) {
    const b = empty(), key = { basics: (x) => x.k + "\n" + x.v, materials: (x) => x.k + "\n" + x.v, abbr: (x) => x.sym + "\n" + x.ko };
    list.forEach((one) => SECS.forEach((s) => one[s.k].forEach((x) => {
      const same = key[s.k] && b[s.k].find((y) => key[s.k](y) === key[s.k](x));
      if (!same) { b[s.k].push(x); return; }
      same.p = [...new Set([...same.p, ...x.p])].sort((m, n) => m - n);
      same.q = same.q || x.q;
      if (!same.how && x.how) same.how = x.how;
    })));
    return b;
  }
  // 숫자 대조: 근거 쪽에 글자가 있을 때, 정리본의 숫자가 그 쪽 글자에 실제로 있는지
  const nums = (t) => String(t || "").replace(/[¼½¾⅐-⅞]/g, " $&").normalize("NFKC").replace(/⁄/g, "/").match(/\d+(?:\.\d+)?/g) || [];
  function verify(b, texts) {
    let flagged = 0;
    SECS.forEach((s) => b[s.k].forEach((x) => {
      if (!x.p.length) { if (!x.q) flagged++; x.q = true; x.why = "근거가 되는 쪽을 찾지 못했어요."; return; }
      const src = x.p.map((n) => texts[n] || "");
      if (src.some((t) => t.length < 40)) return; // 그림뿐인 쪽은 대조할 수 없음
      const has = new Set(src.flatMap(nums));
      const miss = [...new Set(s.f.flatMap(([k]) => nums(x[k])))].filter((n) => !has.has(n));
      if (!miss.length) return;
      if (!x.q) flagged++;
      x.q = true;
      x.why = `원본 글자에서 찾지 못한 숫자: ${miss.slice(0, 8).join(", ")}`;
    }));
    return flagged;
  }
  function plain(name, b, memo) {
    const tail = (x) => `${x.p.length ? ` (p.${x.p.join(", ")})` : ""}${x.q ? " [원본 확인 필요]" : ""}`;
    const out = [name];
    let no = 0;
    SECS.forEach((s) => {
      const xs = (b[s.k] || []).filter((x) => filled(s, x));
      if (!xs.length) return;
      out.push("", `${++no}. ${s.t}`);
      let part = "";
      xs.forEach((x) => {
        if (s.kind === "kv") out.push(`- ${x.k}: ${x.v}${tail(x)}`);
        else if (s.kind === "abbr") out.push(`- ${x.sym}${x.ko ? ` = ${x.ko}` : ""}${x.how ? ` : ${x.how}` : ""}${tail(x)}`);
        else if (s.kind === "rows") {
          if (x.part && x.part !== part) { part = x.part; out.push(`[${part}]`); }
          out.push(`- ${[x.row, x.how, x.rep && `반복 ${x.rep}`, x.shape && `늘림 · 줄임 ${x.shape}`, x.sts && `${x.sts}`, x.raw && `(${x.raw})`].filter(Boolean).join(" · ")}${tail(x)}`);
        } else out.push(`- ${[x.title, x.text].filter(Boolean).join(": ")}${tail(x)}`);
      });
    });
    if (memo) out.push("", `${++no}. 사용자 메모`, memo);
    return out.join("\n");
  }

  /* ---------- AI 분석 ---------- */
  const BATCH = 4, MAX_PAGES = 40;
  const wait = (ms, st) => new Promise((ok) => { const t = setInterval(() => { if (st.stop || (ms -= 250) <= 0) { clearInterval(t); ok(); } }, 250); });
  async function aiInfo() {
    if (!JJ.cloud.enabled) return { ready: false, why: "로컬 미리보기에는 AI 서버가 연결되어 있지 않아요." };
    try {
      const { ai } = await JJ.cloud.api("knitAiInfo");
      return ai.ready ? ai : { ...ai, why: "서버에 무료 API 키가 아직 등록되지 않아 자동 정리를 쓸 수 없어요. 저장소의 「도안AI_설정_안내.md」 대로 키를 등록하면 켜져요." };
    } catch (e) { return { ready: false, why: e.code === "bad_request" ? "서버 업데이트 전이라 아직 쓸 수 없어요." : e.message }; }
  }
  /* st: { stop, say(글) }  → { body, model, imgPages, flagged, partial }
     분석한 묶음까지는 살려서 돌려줌(중간에 실패하면 partial 에 이유) */
  async function analyze(name, doc, from, to, st) {
    const list = [];
    for (let n = from; n <= to && list.length < MAX_PAGES; n++) list.push(n);
    const texts = {}, done = [];
    let model = "", partial = "", read = 0;
    const queue = [];
    for (let i = 0; i < list.length; i += BATCH) queue.push(list.slice(i, i + BATCH));
    let retried = false, calls = 0;
    while (queue.length && !st.stop) {
      const part = queue[0];
      st.say(`${part[0]}${part.length > 1 ? `–${part[part.length - 1]}` : ""}쪽을 분석하고 있어요. (${read}/${list.length}쪽 완료)`);
      try {
        const pages = [];
        for (const n of part) { texts[n] = texts[n] == null ? await doc.text(n) : texts[n]; pages.push({ n, text: texts[n], image: (await doc.image(n, texts[n].length < 40 ? 2800 : 1600)).split(",")[1] }); }
        if (calls++) await wait(4000, st); // 무료 등급의 분당 호출 수를 넘지 않게
        if (st.stop) break;
        const { ai } = await JJ.cloud.api("knitAi", { name, total: doc.pages, pages });
        const one = tidy(ai.result, doc.pages);
        SECS.forEach((s) => one[s.k].forEach((x) => { x.p = x.p.filter((n) => part.includes(n)); })); // 보내지 않은 쪽은 근거가 될 수 없음
        model = ai.model;
        done.push(one);
        read += part.length;
        retried = false;
        queue.shift();
      } catch (e) {
        if (e.code === "ai_long" && part.length > 1) { const m = Math.ceil(part.length / 2); queue.splice(0, 1, part.slice(0, m), part.slice(m)); continue; }
        if (["ai_limit", "ai_down", "ai_bad", "ai_empty"].includes(e.code) && !retried) { retried = true; st.say(`${e.message} 잠시 기다렸다가 한 번 더 해 볼게요.`); await wait(e.code === "ai_limit" ? 40000 : 5000, st); continue; }
        if (!done.length) throw e;
        partial = `${part[0]}쪽부터는 분석하지 못했어요. ${e.message}`;
        break;
      }
    }
    if (st.stop) throw fail("stopped", "분석을 중단했어요.");
    const body = merge(done);
    const flagged = verify(body, texts);
    const imgPages = list.slice(0, read).filter((n) => (texts[n] || "").length < 40);
    return { body, model, imgPages, flagged, partial };
  }

  return { TYPES, MAX_FILES, MAX_PAGES, SECS, check, baseName, prepare, upload, uploadThumb, thumbOf, discard, forget, download, open, blank, tidy, filled, isEmpty, merge, verify, plain, aiInfo, analyze };
})();
