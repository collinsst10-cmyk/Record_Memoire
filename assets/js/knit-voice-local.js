/* =========================================================
   조안코안 음성 제어 — 내 목소리 명령 (JOANCOAN Batch 03) · 기기 안에서만
   - 방식: 소량 등록(few-shot) 템플릿 비교 — 사용자가 명령마다 3번 말한 소리의 특징(MFCC)을 저장하고,
     들은 소리를 DTW(시간 맞춤 거리)로 비교. 모델 다운로드 · 외부 서버 · 학습 없음(0원, 설치 없음).
   - 이것은 「받아쓰기」가 아니라 등록한 소리와 비슷한지 보는 것 — 등록하지 않은 말은 알아듣지 못함.
     화자 확인(본인 인증)이 아님: 비슷한 목소리 · 발음이면 다른 사람 소리도 맞을 수 있음.
   - 원본 소리는 저장하지 않음(특징만 IndexedDB 「jj-knit-voice」, 이 기기만 · 서버 · 드라이브 · GitHub 없음).
   - 마이크는 사용자가 누를 때만 켜고, 끄기 · 화면 이탈 · 백그라운드에서 바로 닫음(트랙 · 오디오 · 워커 모두).
   - 엔진 모양은 knit-voice.js 의 ENGINES 와 같음: { start, stop, running, state, diag }.
   ========================================================= */
(function () {
  const JJ = (window.JJ = window.JJ || {});

  /* ---------- 소리 처리(DSP) — 워커 안 · 시험(node)에서 그대로 씀: 바깥 변수를 쓰지 말 것 ---------- */
  function DSP() {
    const SR = 16000, WIN = 400, HOP = 160, NFFT = 512, NMEL = 26, NCEP = 12, DIM = NCEP * 2;
    const hz2mel = (h) => 2595 * Math.log10(1 + h / 700), mel2hz = (m) => 700 * (10 ** (m / 2595) - 1);
    const bank = (() => {
      const lo = hz2mel(80), hi = hz2mel(7600), pts = [];
      for (let i = 0; i < NMEL + 2; i++) pts.push(Math.floor(((NFFT + 1) * mel2hz(lo + ((hi - lo) * i) / (NMEL + 1))) / SR));
      const out = [];
      for (let m = 1; m <= NMEL; m++) {
        const f = new Float32Array(NFFT / 2 + 1);
        for (let k = pts[m - 1]; k < pts[m]; k++) f[k] = (k - pts[m - 1]) / Math.max(1, pts[m] - pts[m - 1]);
        for (let k = pts[m]; k < pts[m + 1]; k++) f[k] = (pts[m + 1] - k) / Math.max(1, pts[m + 1] - pts[m]);
        out.push(f);
      }
      return out;
    })();
    const ham = Float32Array.from({ length: WIN }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (WIN - 1)));
    const dctM = Array.from({ length: NCEP }, (_, c) => Float32Array.from({ length: NMEL }, (_, m) => Math.cos((Math.PI * (c + 1) * (m + 0.5)) / NMEL)));
    const re = new Float32Array(NFFT), im = new Float32Array(NFFT), mel = new Float32Array(NMEL);
    const bits = Math.log2(NFFT), rev = new Uint16Array(NFFT);
    for (let i = 0; i < NFFT; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
    function fft() {
      for (let i = 0; i < NFFT; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let size = 2; size <= NFFT; size *= 2) {
        const h = size / 2, step = (-2 * Math.PI) / size;
        for (let s = 0; s < NFFT; s += size) for (let k = 0; k < h; k++) {
          const wr = Math.cos(step * k), wi = Math.sin(step * k), a = s + k, b = a + h;
          const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    }
    // 한 프레임(WIN 표본, 강조 끝난 것) → [에너지 dB, 켑스트럼 12]
    function frame(buf, off) {
      let e = 0;
      for (let i = 0; i < NFFT; i++) { const v = i < WIN ? buf[off + i] * ham[i] : 0; re[i] = v; im[i] = 0; e += v * v; }
      fft();
      for (let m = 0; m < NMEL; m++) { let s = 0; const f = bank[m]; for (let k = 0; k <= NFFT / 2; k++) if (f[k]) s += f[k] * (re[k] * re[k] + im[k] * im[k]); mel[m] = Math.log(s + 1e-10); }
      const c = new Float32Array(NCEP);
      for (let i = 0; i < NCEP; i++) { let s = 0; for (let m = 0; m < NMEL; m++) s += dctM[i][m] * mel[m]; c[i] = s; }
      return { db: 10 * Math.log10(e / WIN + 1e-12), c };
    }
    // 켑스트럼 목록 → 델타를 붙이고(24차원) 발화마다 평균 · 분산 정규화 → Float32Array(n × 24)
    function feats(list) {
      const n = list.length, out = new Float32Array(n * DIM);
      for (let t = 0; t < n; t++) for (let i = 0; i < NCEP; i++) {
        const a = list[Math.max(0, t - 2)][i], b = list[Math.max(0, t - 1)][i], c = list[Math.min(n - 1, t + 1)][i], d = list[Math.min(n - 1, t + 2)][i];
        out[t * DIM + i] = list[t][i];
        out[t * DIM + NCEP + i] = (c - b + 2 * (d - a)) / 10;
      }
      for (let i = 0; i < DIM; i++) {
        let m = 0, v = 0;
        for (let t = 0; t < n; t++) m += out[t * DIM + i];
        m /= n;
        for (let t = 0; t < n; t++) v += (out[t * DIM + i] - m) ** 2;
        const sd = Math.sqrt(v / n) + 1e-6;
        for (let t = 0; t < n; t++) out[t * DIM + i] = (out[t * DIM + i] - m) / sd;
      }
      return out;
    }
    // DTW 거리(대각선 띠 안, 경로 길이로 나눔) — 말 빠르기가 달라도 비교됨
    function dtw(a, b) {
      const na = a.length / DIM, nb = b.length / DIM;
      if (na < 2 || nb < 2 || na > 3 * nb || nb > 3 * na) return Infinity;
      const band = Math.max(Math.abs(na - nb), Math.ceil(Math.max(na, nb) * 0.25)) + 2;
      let prev = new Float64Array(nb + 1).fill(Infinity), cur = new Float64Array(nb + 1);
      prev[0] = 0;
      for (let i = 1; i <= na; i++) {
        cur.fill(Infinity);
        const c = Math.round((i * nb) / na), lo = Math.max(1, c - band), hi = Math.min(nb, c + band);
        for (let j = lo; j <= hi; j++) {
          let d = 0;
          const ai = (i - 1) * DIM, bj = (j - 1) * DIM;
          for (let k = 0; k < DIM; k++) { const x = a[ai + k] - b[bj + k]; d += x * x; }
          cur[j] = Math.sqrt(d) + Math.min(prev[j], cur[j - 1], prev[j - 1]);
        }
        const t = prev; prev = cur; cur = t;
      }
      return prev[nb] / (na + nb);
    }
    // 명령마다 등록 소리와 거리 → 가장 가까운 명령 하나만, 기준 · 다음 후보와의 차이 · 길이를 모두 넘을 때만
    function match(f, dur, prof) {
      const rows = [];
      for (const c of prof) {
        const ds = c.t.map((t) => dtw(f, t)).sort((x, y) => x - y);
        rows.push({ id: c.id, d: ds.length > 1 ? (ds[0] + ds[1]) / 2 : ds[0], thr: c.thr, risky: c.risky, dmin: c.dmin, dmax: c.dmax });
      }
      rows.sort((x, y) => x.d - y.d);
      const b = rows[0], s = rows[1];
      if (!b) return { id: null, reason: "no-profile" };
      const out = { best: b.id, d1: b.d, d2: s ? s.d : Infinity, thr: b.thr, id: null, reason: "" };
      // 기준을 조금 넘어도(소음) 다음 후보와 차이가 아주 크면 받아 줌 — 완료 · 취소는 더 크게 차이 날 때만
      const clear = b.d <= b.thr * 1.35 && s && b.d <= s.d * (b.risky ? 0.58 : 0.62);
      if (!(b.d <= b.thr) && !clear) out.reason = "far";
      else if (s && b.d > s.d * (b.risky ? 0.8 : 0.86)) out.reason = "ambiguous";
      else if (dur < b.dmin * 0.55 || dur > b.dmax * 1.7) out.reason = "length";
      else out.id = b.id;
      return out;
    }
    // 실시간 흐름: 소리(아무 표본률) → 16kHz → 프레임 → 말소리 구간(VAD) → 구간 하나 = 발화 하나
    function stream(inRate, emit) {
      const ratio = inRate / SR;
      let pos = 0, last = 0, pre = 0;
      const ring = new Float32Array(WIN + HOP * 4);
      let fill = 0, floor = null, warm = 0, run = 0, quiet = 0, inSp = false, frames = [], dbs = [], back = [], peak = 0, tooLong = false, levelT = 0;
      const PRE = 12, HANG = 25, MAXF = 200;
      function push16(x) {
        const y = x - 0.97 * pre; pre = x;
        ring[fill++] = y;
        if (fill === WIN) { onFrame(frame(ring, 0)); ring.copyWithin(0, HOP, WIN); fill = WIN - HOP; }
      }
      function onFrame(fr) {
        const db = Math.max(fr.db, -90); // 디지털 무음(마이크가 막 열릴 때)을 바닥으로 삼지 않게
        if (floor == null) floor = db;
        if (warm < 30) { warm++; floor = floor + (db - floor) / warm; } // 처음 0.3초 평균
        if (++levelT >= 5) { levelT = 0; emit({ type: "level", db, floor, speech: inSp }); }
        if (!inSp) {
          floor = db < floor ? db * 0.2 + floor * 0.8 : floor * 0.995 + db * 0.005;
          back.push(fr); if (back.length > PRE) back.shift();
          run = db > floor + 10 ? run + 1 : 0;
          if (run >= 3 && warm >= 10) { inSp = true; frames = back.slice(); back = []; quiet = 0; tooLong = false; emit({ type: "speech", on: true }); }
          return;
        }
        frames.push(fr);
        quiet = db < floor + 6 ? quiet + 1 : 0;
        // 2초 넘게 이어지면 바로 끊음(대화 · TV · 바닥을 잘못 잡은 경우) — done 이 바닥을 다시 잡음
        if (frames.length > MAXF) { tooLong = true; inSp = false; run = 0; done(); return; }
        if (quiet >= HANG) { inSp = false; run = 0; done(); }
      }
      function done() {
        const list = frames; frames = [];
        emit({ type: "speech", on: false });
        // 2초 넘게 이어진 소리(대화 · TV)는 명령이 아님 — 그 소리 크기를 새 바닥으로 삼아 그 위로 또렷한 말만 듣게 함
        if (tooLong) { const s2 = list.map((x) => x.db).sort((p, q) => p - q); floor = Math.max(floor, s2[Math.floor(s2.length * 0.3)]); emit({ type: "segment", skip: "long" }); return; }
        // 말소리 앞뒤 조용한 부분 잘라냄
        let a = 0, b = list.length - 1;
        while (a < b && list[a].db < floor + 6) a++;
        while (b > a && list[b].db < floor + 6) b--;
        a = Math.max(0, a - 3); b = Math.min(list.length - 1, b + 3);
        const seg = list.slice(a, b + 1), n = seg.length;
        let sp = 0; for (const f of seg) sp += f.db;
        const dur = (n * HOP) / SR;
        emit({ type: "segment", f: n >= 8 ? feats(seg.map((x) => x.c)) : null, dur, snr: sp / Math.max(1, n) - floor, peak, at: Date.now() });
        peak = 0;
      }
      return {
        // 마이크 소리 조각 하나(Float32, inRate)
        feed(buf) {
          for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > peak && inSp) peak = v; }
          while (pos < buf.length) {
            const i = Math.floor(pos), t = pos - i, a = i === 0 ? last : buf[i - 1], b = buf[i];
            push16(a + (b - a) * t);
            pos += ratio;
          }
          pos -= buf.length; last = buf[buf.length - 1] || 0;
        },
      };
    }
    return { SR, DIM, frame, feats, dtw, match, stream };
  }

  /* ---------- 워커(소리 처리를 화면 밖에서) ---------- */
  function WORKER() {
    const D = DSP();
    let st = null, prof = [];
    self.onmessage = (e) => {
      const m = e.data;
      if (m.type === "init") { st = D.stream(m.rate, (o) => { if (o.type === "segment" && o.f && prof.length) { const t = performance.now(); o.match = D.match(o.f, o.dur, prof); o.ms = performance.now() - t; } self.postMessage(o, o.f ? [o.f.buffer] : []); }); }
      else if (m.type === "profile") prof = m.prof;
      else if (m.type === "port") m.port.onmessage = (ev) => st && st.feed(ev.data);
      else if (m.type === "audio") st && st.feed(m.data);
    };
  }
  const WORKLET = `class JJTap extends AudioWorkletProcessor { constructor(){ super(); this.b = new Float32Array(2048); this.n = 0; this.p = null; this.port.onmessage = (e) => { this.p = e.data.port; }; }
    process(i){ const c = i[0] && i[0][0]; if (c && this.p) { for (let k = 0; k < c.length; k++) { this.b[this.n++] = c[k]; if (this.n === this.b.length) { this.p.postMessage(this.b); this.b = new Float32Array(2048); this.n = 0; } } } return true; } }
    registerProcessor("jj-tap", JJTap);`;
  let workerUrl = null, workletUrl = null;
  const blobUrl = (src, type = "text/javascript") => URL.createObjectURL(new Blob([src], { type }));

  const AC = window.AudioContext || window.webkitAudioContext;
  const supported = Boolean(navigator.mediaDevices?.getUserMedia && AC && window.Worker && window.indexedDB);

  // 마이크 열기 → 소리를 워커로. onMsg 로 워커 결과(level · speech · segment). 반드시 사용자가 누른 직후에 부를 것
  async function capture(onMsg) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    let ctx, worker, node, src, closed = false;
    try {
      ctx = new AC();
      if (ctx.state === "suspended") await ctx.resume().catch(() => {});
      worker = new Worker((workerUrl ||= blobUrl(`${DSP.toString()}\n(${WORKER.toString()})();`)));
      worker.onmessage = (e) => { if (!closed) onMsg(e.data); };
      worker.postMessage({ type: "init", rate: ctx.sampleRate });
      src = ctx.createMediaStreamSource(stream);
      if (ctx.audioWorklet && window.AudioWorkletNode) {
        await ctx.audioWorklet.addModule((workletUrl ||= blobUrl(WORKLET)));
        node = new AudioWorkletNode(ctx, "jj-tap");
        const ch = new MessageChannel();
        node.port.postMessage({ port: ch.port1 }, [ch.port1]);
        worker.postMessage({ type: "port", port: ch.port2 }, [ch.port2]);
        src.connect(node);
      } else {
        node = ctx.createScriptProcessor(2048, 1, 1); // 오래된 Safari
        node.onaudioprocess = (e) => worker.postMessage({ type: "audio", data: new Float32Array(e.inputBuffer.getChannelData(0)) });
        src.connect(node); node.connect(ctx.destination);
      }
    } catch (err) { stream.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {}); worker?.terminate(); throw err; }
    const track = stream.getAudioTracks()[0];
    return {
      rate: ctx.sampleRate,
      post: (m) => worker.postMessage(m),
      onEnded: (fn) => track && track.addEventListener("ended", fn),
      stop() {
        if (closed) return;
        closed = true;
        try { src.disconnect(); node.disconnect(); } catch (e) {}
        stream.getTracks().forEach((t) => t.stop());
        worker.terminate();
        ctx.close().catch(() => {});
      },
    };
  }

  /* ---------- 저장(IndexedDB, 이 기기만) ---------- */
  // 프로필 v1: { v, consent(날짜), created, updated, active, commands: { id: { phrase, t: [Float32Array…], dur: [초…], thr, test: { ok, n } } } }
  function db() {
    return new Promise((res, rej) => {
      const r = indexedDB.open("jj-knit-voice", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  async function kv(mode, fn) {
    const d = await db();
    try { return await new Promise((res, rej) => { const tx = d.transaction("kv", mode), s = tx.objectStore("kv"), q = fn(s); tx.oncomplete = () => res(q?.result); tx.onerror = () => rej(tx.error); }); }
    finally { d.close(); }
  }
  const loadProfile = () => kv("readonly", (s) => s.get("profile")).catch(() => null);
  const saveProfile = (p) => kv("readwrite", (s) => s.put({ ...p, updated: Date.now() }, "profile"));
  const clearProfile = () => kv("readwrite", (s) => s.delete("profile"));

  // 명령마다 기준값: 등록 소리끼리의 거리로 정함(사람 · 기기마다 다름 — 고정값을 쓰지 않음)
  const D = DSP();
  function calibrate(cmd) {
    const t = cmd.t, intra = [];
    for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) intra.push(D.dtw(t[i], t[j]));
    const mx = intra.length ? Math.max(...intra) : 1;
    return { ...cmd, thr: mx * 1.3 + 0.05, spread: mx };
  }
  // 프로필 → 워커가 쓰는 모양 (켜 둔 명령만)
  function compile(p, isOn, riskyIds) {
    return Object.entries(p?.commands || {}).filter(([id, c]) => c.t?.length && isOn(id)).map(([id, c]) => ({ id, t: c.t, thr: c.thr, risky: riskyIds.has(id), dmin: Math.min(...c.dur), dmax: Math.max(...c.dur) }));
  }

  /* ---------- 엔진 ---------- */
  function localEngine(h, opt = {}) {
    let want = false, cap = null, state = supported ? "off" : "unsupported", gen = 0, prof = null;
    const diag = { api: "기기 안 템플릿 비교(MFCC + DTW)", lastError: null, audio: false, speech: false, confidence: "local", restarts: 0, loadMs: null, lastMs: null };
    const set = (s, info) => { if (state === s && !info) return; state = s; h.onState?.(s, info); };
    function fail(code, message) { diag.lastError = { code, message: message || "", at: Date.now() }; h.onError?.(diag.lastError); }
    function stopCap() { cap?.stop(); cap = null; }
    return {
      diag,
      get state() { return state; },
      get running() { return want; },
      start() {
        if (!supported) { set("unsupported"); return false; }
        if (want) return true;
        want = true; diag.lastError = null;
        const my = ++gen, t0 = performance.now();
        set("starting");
        (async () => {
          prof = await loadProfile();
          const list = compile(prof, opt.isOn || (() => true), opt.risky || new Set());
          if (!prof?.active || !list.length) throw Object.assign(new Error("no-profile"), { code: "no-profile" });
          const c = await capture((m) => {
            if (my !== gen) return;
            if (m.type === "level") diag.audio = true;
            else if (m.type === "speech") { if (m.on) { diag.speech = true; set("detecting"); } }
            else if (m.type === "segment") {
              set("listening");
              if (m.skip || !m.f) return; // 2초 넘는 말(대화) · 아주 짧은 소리는 무시
              diag.lastMs = m.ms ?? null;
              const r = m.match || {};
              const phrase = r.id ? prof.commands[r.id]?.phrase : "";
              h.onFinal?.([{ local: true, id: r.id || null, transcript: phrase, confidence: null, info: r }]);
            }
          });
          if (my !== gen) { c.stop(); return; }
          cap = c;
          cap.post({ type: "profile", prof: list });
          cap.onEnded(() => { if (my === gen && want) { want = false; stopCap(); fail("audio-capture"); set("error", diag.lastError); } });
          diag.loadMs = Math.round(performance.now() - t0);
          set("listening");
        })().catch((e) => {
          if (my !== gen) return;
          want = false; stopCap();
          fail(e.code || (e.name === "NotAllowedError" || e.name === "SecurityError" ? "not-allowed" : e.name === "NotFoundError" || e.name === "NotReadableError" ? "audio-capture" : "start-failed"), String(e.message || e));
          set("error", diag.lastError);
        });
        return true;
      },
      stop() { want = false; gen++; stopCap(); if (state !== "unsupported") set("off"); },
    };
  }

  const V = JJ.knitVoice;
  if (V) {
    V.ENGINES.local = { id: "local", supported, create: localEngine };
    Object.assign(V.REASONS || {}, {});
  }
  JJ.knitVoiceLocal = { supported, DSP, capture, loadProfile, saveProfile, clearProfile, calibrate, compile, dtw: D.dtw };
})();
