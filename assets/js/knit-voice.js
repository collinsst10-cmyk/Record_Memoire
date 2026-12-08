/* =========================================================
   조안코안 칸 세기 음성 제어 (JOANCOAN Batch 02) — JJ.knitVoice
   음성 엔진(engine) → 명령어 찾기(match · registry) → 작업 처리(knit-count.js 의 act — 손가락과 같은 함수)
   - 이 파일은 화면을 모름: 상태 · 들은 말만 넘겨 줌. 작업은 knit-count.js 가 함.
   - 엔진은 ENGINES 에 하나씩. Batch 03(기기 안 키워드 인식 · 화자 확인)은 같은 모양
     { id, supported, create(handlers) → { start, stop, running, diag } } 의 엔진을 더하면 됨.
     Web Speech API 는 목소리를 학습하지 않음(브라우저 제공자의 받아쓰기) — 개인화가 아님.
   - 설정은 이 기기 localStorage(KEY)에만. 작업 기록 · 드라이브 · 서버와 무관.
   ========================================================= */
(function () {
  const JJ = (window.JJ = window.JJ || {});
  const KEY = "jj.knit.voice";

  // 기능 ID 와 인식 문장을 나눔. action = knit-count.js 의 act 이름. risky = 작업 기록을 바꾸는 명령(더 엄격하게)
  // off: true 는 기본 꺼짐(예전에 있던 명령 — 설정에서 켤 수 있음)
  const COMMANDS = [
    { id: "complete", action: "done", label: "단 완료", risky: true, phrases: ["다 떴어", "다 떴어요", "단 완료", "한 단 완료"] },
    { id: "undo", action: "undo", label: "완료 취소", risky: true, phrases: ["완료 취소", "단 취소", "한 단 취소"] },
    { id: "locate", action: "curgo", label: "작업 위치 복귀", phrases: ["작업 위치", "작업 위치로"] },
    { id: "zoom_in", action: "zoomIn", label: "확대", phrases: ["확대", "크게"] },
    { id: "zoom_out", action: "zoomOut", label: "축소", phrases: ["축소", "작게"] },
    { id: "overview", action: "all", label: "전체 보기", phrases: ["전체 보기"] },
    { id: "work_view", action: "work", label: "작업 보기", phrases: ["작업 보기", "작업 확대"] },
    { id: "precision", action: "fine", label: "정밀 보기", phrases: ["정밀 보기"] },
    { id: "stop", action: "stop", label: "음성 종료", phrases: ["음성 종료", "듣기 그만"] },
    { id: "view_up", action: "up", label: "위 단 보기", off: true, phrases: ["다음 단"] },
    { id: "view_down", action: "down", label: "아래 단 보기", off: true, phrases: ["이전 단"] },
    { id: "next_stitch", action: "nextStitch", label: "다음 코", off: true, phrases: ["다음 코"] },
    { id: "prev_stitch", action: "prevStitch", label: "이전 코", off: true, phrases: ["이전 코"] },
  ];

  // 명령 앞뒤에 붙어도 되는 말 — 이것 말고 다른 말이 붙으면(자유로운 대화) 명령이 아님
  const LEAD = ["", "자", "이제", "좋아", "오케이"];
  const TAIL = ["", "요", "해", "해요", "해줘", "해주세요", "줘", "주세요", "하기", "로", "으로"];
  const TAIL_RISKY = ["", "요", "했어", "했어요"];
  const MIN_CONF = { risky: 0.6, other: 0.35 }; // 브라우저가 신뢰도를 줄 때만 씀(0 · 없음 = 모름 → 위험한 명령은 정확히 같을 때만)

  // 공백 · 문장부호 · 기호를 떼고 유니코드 정규화(NFKC) — 「다 떴어!」「다떴어」「다 떴어.」 가 같아짐
  const norm = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");

  /* ---------- 설정 (사용자 · 기능별) ---------- */
  // 스키마 v1: { v, profile, engine, cue, enabled: {id: bool}, extra: {id: [문장]}, hidden: {id: [기본 문장]}, kws, speaker }
  // kws · speaker 는 Batch 03 자리(지금은 늘 null — 모델 · 음성 학습 없음)
  const blank = () => ({ v: 1, profile: "default", engine: "webspeech", cue: false, enabled: {}, extra: {}, hidden: {}, kws: null, speaker: null });
  function load() {
    let c = null;
    try { c = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    const d = blank();
    if (!c || typeof c !== "object") return d;
    const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
    const lists = (x) => Object.fromEntries(Object.entries(obj(x)).filter(([k, v]) => COMMANDS.some((m) => m.id === k) && Array.isArray(v)).map(([k, v]) => [k, v.filter((p) => typeof p === "string").slice(0, 12)]));
    return { ...d, cue: c.cue === true, enabled: obj(c.enabled), extra: lists(c.extra), hidden: lists(c.hidden), profile: typeof c.profile === "string" ? c.profile : "default" };
  }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} }
  const isOn = (c, m) => (m.id in c.enabled ? c.enabled[m.id] !== false : !m.off);

  /* ---------- 명령어 목록 (설정을 반영하고 겹침을 검사) ---------- */
  function registry(c = blank()) {
    const owner = new Map(), list = [], conflicts = [];
    for (const m of COMMANDS) {
      const hid = new Set((c.hidden[m.id] || []).map(norm));
      const all = [...m.phrases.filter((p) => !hid.has(norm(p))), ...(c.extra[m.id] || [])];
      const phrases = [];
      for (const p of all) {
        const n = norm(p);
        if (n.length < 2 || phrases.some((x) => x.n === n)) continue;
        if (owner.has(n) && owner.get(n) !== m.id) { conflicts.push({ phrase: p, id: m.id, with: owner.get(n) }); continue; }
        owner.set(n, m.id); phrases.push({ text: p, n, user: !m.phrases.includes(p) });
      }
      list.push({ ...m, on: isOn(c, m), phrases });
    }
    return { list, conflicts, byId: Object.fromEntries(list.map((m) => [m.id, m])) };
  }

  // 한 문장(정규화한 것)이 명령 하나와 맞는지: 「앞말 + 명령 + 뒷말」 이 정해진 짧은 말뿐일 때만
  function fits(n, m, exactOnly) {
    for (const p of m.phrases) {
      if (n === p.n) return { phrase: p.text, exact: true };
      if (exactOnly || !n.includes(p.n)) continue;
      const short = p.n.length <= 2; // 「확대」「크게」 같은 짧은 말은 앞말 없이
      for (const a of short ? [""] : LEAD) {
        if (!n.startsWith(a + p.n)) continue;
        const rest = n.slice(a.length + p.n.length);
        if ((m.risky ? TAIL_RISKY : TAIL).includes(rest)) return { phrase: p.text, exact: false };
      }
    }
    return null;
  }

  // alts: [{ transcript, confidence }] (브라우저가 준 후보, 첫 번째가 가장 그럴듯함)
  // → { ok, id, action, label, phrase, transcript, norm, confidence, reason }
  function match(alts, reg) {
    const first = alts[0] || { transcript: "" };
    // 내 목소리 명령(기기 안): 엔진이 이미 명령 ID 를 골랐음 — 켜 둔 명령인지만 봄
    if (first.local) {
      const m = first.id && reg.byId[first.id];
      const base = { ok: false, transcript: m ? first.transcript : "", norm: first.id || "", confidence: null, local: true, info: first.info };
      if (!m) return { ...base, reason: first.info?.reason === "ambiguous" ? "ambiguous" : "unmatched-command" };
      if (!m.on) return { ...base, id: m.id, label: m.label, reason: "disabled" };
      return { ...base, ok: true, id: m.id, action: m.action, label: m.label, phrase: first.transcript, reason: "" };
    }
    const base = { ok: false, transcript: String(first.transcript || "").trim(), norm: norm(first.transcript), confidence: conf(first.confidence) };
    if (!base.norm) return { ...base, reason: "no-speech" };
    if (base.norm.length > 16) return { ...base, reason: "unmatched-command" }; // 긴 문장 = 대화
    const hits = [];
    alts.slice(0, 3).forEach((alt, i) => {
      const n = norm(alt.transcript);
      for (const m of reg.list) {
        // 위험한 명령은 첫 후보에서만 · 신뢰도를 모르면 정확히 같을 때만
        if (m.risky && i > 0) continue;
        const c = conf(alt.confidence);
        const f = fits(n, m, m.risky && c == null);
        if (f) hits.push({ m, f, c, n, t: String(alt.transcript || "").trim() });
      }
    });
    // 첫 후보가 맞으면 그것만 봄. 첫 후보가 안 맞을 때만 나머지 후보(위험하지 않은 명령) — 둘 이상이면 불확실
    const top = hits.filter((h) => h.n === norm(first.transcript));
    const use = top.length ? top : hits;
    const ids = [...new Set(use.map((h) => h.m.id))];
    if (!ids.length) return { ...base, reason: "unmatched-command" };
    if (ids.length > 1) return { ...base, reason: "ambiguous" };
    const h = use[0], out = { ...base, id: h.m.id, action: h.m.action, label: h.m.label, phrase: h.f.phrase, transcript: h.t, norm: h.n, confidence: h.c };
    if (!h.m.on) return { ...out, reason: "disabled" };
    if (h.c != null && h.c < (h.m.risky ? MIN_CONF.risky : MIN_CONF.other)) return { ...out, reason: "low-confidence" };
    return { ...out, ok: true, reason: "" };
  }
  // 신뢰도: 0 보다 큰 숫자만 「줬음」. Safari 는 0 을 줄 수 있음(그럴 때 0 을 「아주 낮음」으로 보지 않음)
  const conf = (v) => (typeof v === "number" && v > 0 && v <= 1 ? v : null);

  // 사용자가 넣는 문장 검사 — 다른 명령과 겹치거나 다른 명령으로 들리면 막음
  function check(phrase, id, reg) {
    const n = norm(phrase);
    if (n.length < 2) return "두 글자 이상으로 적어 주세요";
    if (n.length > 12) return "열두 글자 안으로 짧게 적어 주세요";
    for (const m of reg.list) {
      if (m.phrases.some((p) => p.n === n)) return m.id === id ? "이미 있는 말이에요" : `「${m.label}」 명령과 같아요`;
      if (m.id !== id && fits(n, m, false)) return `「${m.label}」 명령으로 들릴 수 있어요`;
    }
    return "";
  }

  /* ---------- 음성 엔진: Web Speech API ---------- */
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const FATAL = new Set(["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported", "bad-grammar"]);
  const LIMIT = { restarts: 12, windowMs: 60000 }; // 1분 안에 12번 넘게 끊기면 멈춤(결과를 받으면 다시 셈)
  function webSpeech(h) {
    let want = false, rec = null, gen = 0, timer = 0, ends = [], state = Rec ? "off" : "unsupported";
    const diag = { api: Rec ? (window.SpeechRecognition ? "SpeechRecognition" : "webkitSpeechRecognition") : "", lastError: null, audio: false, speech: false, confidence: "unknown", restarts: 0 };
    const set = (s, info) => { if (state === s && !info) return; state = s; h.onState?.(s, info); };
    function fail(code, message) {
      diag.lastError = { code, message: message || "", at: Date.now() };
      h.onError?.(diag.lastError);
    }
    function open() {
      clearTimeout(timer);
      if (!want) return;
      const r = new Rec(), my = ++gen, used = new Set();
      rec = r;
      r.lang = "ko-KR"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 3;
      r.onstart = () => { if (my === gen) set("listening"); };
      r.onaudiostart = () => { if (my === gen) diag.audio = true; };
      r.onspeechstart = () => { if (my === gen) { diag.speech = true; set("detecting"); } };
      r.onspeechend = () => { if (my === gen && state === "detecting") set("listening"); };
      r.onresult = (e) => {
        if (my !== gen) return; // 끝난 세션의 늦은 결과는 버림(다시 연결할 때 겹치지 않게)
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (!res.isFinal) { diag.speech = true; set("detecting"); continue; }
          if (used.has(i)) continue; // 같은 결과 번호는 한 번만
          used.add(i);
          const alts = Array.from({ length: res.length }, (_, j) => ({ transcript: res[j].transcript, confidence: res[j].confidence }));
          const c = alts[0]?.confidence;
          if (typeof c === "number") diag.confidence = c > 0 ? "reported" : diag.confidence === "reported" ? "reported" : "zero";
          ends = []; // 실제로 들었으면 끊김 횟수 초기화
          set("listening");
          h.onFinal?.(alts);
        }
      };
      r.onerror = (e) => {
        if (my !== gen) return;
        fail(e.error || "error", e.message);
        if (FATAL.has(e.error)) { want = false; gen++; rec = null; try { r.abort(); } catch (x) {} set("error", diag.lastError); }
        // no-speech · network · aborted 는 onend 에서 다시 연결(횟수 제한)
      };
      r.onend = () => {
        if (my !== gen) return;
        rec = null;
        if (!want) { set("off"); return; }
        const now = Date.now();
        ends = ends.filter((t) => now - t < LIMIT.windowMs);
        if (ends.length >= LIMIT.restarts) { want = false; fail("restart-limit"); set("error", diag.lastError); return; }
        ends.push(now); diag.restarts++;
        set("starting");
        const net = diag.lastError?.code === "network" && now - diag.lastError.at < 3000;
        timer = setTimeout(open, net ? 1500 * ends.length : 250);
      };
      set("starting");
      try { r.start(); }
      catch (err) { gen++; rec = null; want = false; fail("start-failed", String(err?.message || err)); set("error", diag.lastError); }
    }
    return {
      diag,
      get state() { return state; },
      get running() { return want; },
      // 사용자가 누를 때만 부름(자동으로 켜지 않음)
      start() {
        if (!Rec) { set("unsupported"); return false; }
        if (want) return true;
        want = true; ends = []; diag.lastError = null; open();
        return want;
      },
      stop() {
        const r = rec;
        want = false; gen++; rec = null; clearTimeout(timer);
        try { r?.abort(); } catch (e) {}
        if (state !== "unsupported") set("off");
      },
    };
  }
  const ENGINES = { webspeech: { id: "webspeech", supported: Boolean(Rec), create: webSpeech } };

  // 환경 정보 (테스트 모드 · 오류 안내용) — 모르는 것은 모른다고 둠
  function env() {
    const standalone = Boolean(window.navigator.standalone) || Boolean(window.matchMedia?.("(display-mode: standalone)").matches);
    return { supported: Boolean(Rec), secure: window.isSecureContext !== false, standalone, api: ENGINES.webspeech.supported ? (window.SpeechRecognition ? "SpeechRecognition" : "webkitSpeechRecognition") : "" };
  }
  // 마이크 권한: 브라우저가 Permissions API 로 알려 줄 때만 granted · denied · prompt, 아니면 ""(확인 불가)
  async function permission() {
    try { const p = await navigator.permissions?.query({ name: "microphone" }); return p?.state || ""; } catch (e) { return ""; }
  }

  // 오류 · 실패 원인 → 화면 글. 브라우저가 주지 않은 원인은 지어내지 않음
  const REASONS = {
    unsupported: "이 브라우저는 음성 인식을 지원하지 않아요",
    "not-allowed": "마이크 · 음성 인식 권한이 거부됐어요",
    "service-not-allowed": "브라우저가 음성 인식 서비스를 허용하지 않았어요",
    "no-speech": "말소리를 듣지 못했어요",
    "audio-capture": "마이크를 사용할 수 없어요",
    network: "네트워크 문제로 인식하지 못했어요",
    aborted: "인식이 중간에 멈췄어요",
    "unmatched-command": "등록된 명령어가 아니에요",
    "blocked-action": "지금은 할 수 없는 동작이에요",
    "low-confidence": "확실하지 않아 실행하지 않았어요",
    ambiguous: "두 명령으로 들려 실행하지 않았어요",
    disabled: "꺼 둔 명령어예요",
    duplicate: "같은 말이라 한 번만 처리했어요",
    "restart-limit": "인식이 계속 끊겨 멈췄어요 · 마이크를 다시 눌러 주세요",
    "start-failed": "음성 인식을 시작하지 못했어요 · 마이크를 다시 눌러 주세요",
    "language-not-supported": "한국어 인식을 지원하지 않아요",
    "no-profile": "등록한 목소리 명령이 없어요 · 설정 › 음성에서 등록해 주세요",
  };
  const reason = (code) => REASONS[code] || (code ? `브라우저 오류 (${code})` : "");

  JJ.knitVoice = { COMMANDS, KEY, norm, load, save, blank, registry, match, check, ENGINES, engine: (h, id = "webspeech", opt) => (ENGINES[id] || ENGINES.webspeech).create(h, opt), env, permission, reason, REASONS, supported: Boolean(Rec) };
})();
