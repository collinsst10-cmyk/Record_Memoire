/**
 * MÉMOIRE CAPITAL — 통신 (서버 · 에뮬레이터) + 연출 이벤트 통로 (Part 1, 2026-12-19)
 * ---------------------------------------------------------
 * JJ.capitalNet.call(op, { cmd, ver }) → 서버가 사람마다 가린 화면(room view)
 *  - 운영: Apps Script 의 action 'capital' (판정은 서버에서만, Code.gs 안 CapitalCore)
 *  - 미리보기(?preview) · 서버 업데이트 전: 이 브라우저 안 에뮬레이터 — 같은 CapitalCore.handle 을 부르고
 *    저장본은 localStorage(jj.capital.emu). 탭마다 「누구로 할지」(sessionStorage)를 따로 두어 두 탭으로 대전 시험.
 *    ⚠ 에뮬레이터는 시험용: 저장본이 이 브라우저에 있으므로 「서버 비공개」는 운영 서버에서만 성립합니다.
 * 명령마다 cid(중복 방지)를 붙이고, 네트워크 오류면 같은 cid 로 한 번 더 보냄(서버가 한 번만 적용).
 *
 * 연출: JJ.capitalFx.on(fn) — 새 이벤트(log 의 seq 가 늘어난 것)를 화면이 넘겨줌. 이미지 · 애니메이션 담당(ChatGPT)이
 *       여기에 붙이면 됨. 기본은 아무것도 안 하고 window 에 'capital:fx' 이벤트만 보냄. 판정과 무관.
 */
window.JJ = window.JJ || {};

JJ.capitalFx = (function () {
  const hooks = [];
  return {
    on(fn) { hooks.push(fn); return () => hooks.splice(hooks.indexOf(fn) >>> 0, 1); },
    // events: [{ seq, t, type, ... }] (사람마다 가린 것), view: 지금 화면
    emit(events, view) {
      events.forEach((e) => {
        hooks.forEach((fn) => { try { fn(e, view); } catch (err) { console.warn(err); } });
        try { window.dispatchEvent(new CustomEvent("capital:fx", { detail: { event: e, view } })); } catch (err) {}
      });
    },
  };
})();

JJ.capitalNet = (function () {
  const EMU_KEY = "jj.capital.emu";
  const AS_KEY = "jj.capital.as";
  const people = () => (JJ.config && JJ.config.people) || ["준호", "조안"];
  const EMU_USERS = () => [
    { email: "junho@preview.local", name: people()[0] },
    { email: "joan@preview.local", name: people()[1] },
  ];
  let mode = JJ.cloud && JJ.cloud.enabled ? "server" : "emu";
  let reason = mode === "emu" ? "preview" : "";
  const listeners = new Set();

  const newCid = () => {
    try { return crypto.randomUUID().slice(0, 36); } catch (e) { return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  };
  const seed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return Math.floor(Math.random() * 4294967296); } };
  function codeErr(code, msg, view) { const e = new Error(msg); e.code = code; e.view = view || null; return e; }

  /* ---------- 에뮬레이터 ---------- */
  let emuAs = 0;
  try { emuAs = Number(sessionStorage.getItem(AS_KEY) || new URLSearchParams(location.search).get("as") || 0) === 1 ? 1 : 0; } catch (e) {}
  function emuDoc() { try { return JSON.parse(localStorage.getItem(EMU_KEY) || "null") || { room: null, past: [] }; } catch (e) { return { room: null, past: [] }; } }
  function emuCall(payload) {
    const users = EMU_USERS();
    const doc = emuDoc();
    try {
      const r = CapitalCore.handle(doc, users[emuAs], payload, Date.now(), users.map((u) => u.email), seed());
      if (r.changed) localStorage.setItem(EMU_KEY, JSON.stringify(doc));
      return { ok: true, capital: r.view, dup: !!r.dup };
    } catch (e) {
      throw codeErr(e.code || "server_error", e.message, e.view);
    }
  }
  window.addEventListener("storage", (e) => { if (e.key === EMU_KEY && mode === "emu") listeners.forEach((fn) => fn()); });

  /* ---------- 서버 ---------- */
  async function serverCall(payload) {
    try {
      const data = await JJ.cloud.api("capital", payload);
      return data;
    } catch (e) {
      // 서버가 아직 capital 을 모르면(배포 전) 이 기기 에뮬레이터로
      if (e.code === "bad_request" && /알 수 없는 요청/.test(e.message || "")) {
        mode = "emu"; reason = "server-old";
        listeners.forEach((fn) => fn());
        return emuCall(payload);
      }
      throw e;
    }
  }

  async function call(op, extra) {
    const payload = Object.assign({ op }, extra || {});
    if (op !== "state" && !payload.cid) payload.cid = newCid();
    const send = () => (mode === "emu" ? emuCall(payload) : serverCall(payload));
    let data;
    try { data = await send(); } catch (e) {
      if (e.code !== "network") throw e;
      data = await send();   // 같은 cid 로 한 번 더 — 서버가 이미 받았으면 dup 으로 돌아옴
    }
    return data.capital;
  }

  return {
    call,
    mode: () => mode,
    reason: () => reason,
    onRemote(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emu: {
      as: () => emuAs,
      setAs(i) { emuAs = i ? 1 : 0; try { sessionStorage.setItem(AS_KEY, String(emuAs)); } catch (e) {} },
      users: EMU_USERS,
      reset() { localStorage.removeItem(EMU_KEY); listeners.forEach((fn) => fn()); },
    },
  };
})();
