/* =========================================================
   조안코안 음성 제어 — 내 목소리 등록 화면 (JOANCOAN Batch 03)
   기능 선택 → 명령어 정하기 → 목소리 등록(명령마다 3번) → 새로 말해서 시험 → 사용하기
   - 칸 세기 창의 「세부 설정」 칸 안에서만 그림(도안 위 팝업 없음). knit-count.js 가 open/close 를 부름.
   - 녹음은 기기 안에서 특징(MFCC)으로만 바꿔 저장(JJ.knitVoiceLocal), 원본 소리는 남기지 않음.
   - 시험은 작업을 바꾸지 않음(명령을 실행하지 않고 맞았는지만 봄).
   ========================================================= */
(function () {
  const JJ = (window.JJ = window.JJ || {});
  const SAMPLES = 3, TRIALS = 2;
  // 기본 문장(명세 Batch 03 표) · 기본 추천 = 단 완료 · 완료 취소 · 작업 위치 · 음성 종료
  const PICK = ["complete", "undo", "locate", "zoom_in", "zoom_out", "overview", "work_view", "precision", "stop"];
  const DEF = { complete: "다 떴어", undo: "단 취소", locate: "작업 위치", zoom_in: "크게", zoom_out: "작게", overview: "전체 보기", work_view: "작업 확대", precision: "정밀 보기", stop: "듣기 그만" };
  const REC = new Set(["complete", "undo", "locate", "stop"]);

  function open(el, o) {
    const L = JJ.knitVoiceLocal, V = JJ.knitVoice, esc = o.esc, ico = o.ico;
    const label = (id) => V.COMMANDS.find((c) => c.id === id)?.label || id;
    const risky = new Set(V.COMMANDS.filter((c) => c.risky).map((c) => c.id));
    let prof = null, view = "loading", sel = new Set(), phr = {}, queue = [], qi = 0, got = [], msg = "", cap = null, levels = [], trials = [], ti = 0, results = {}, closed = false, changed = false, micOn = false, busy = false;

    L.loadProfile().then((p) => { prof = p || null; view = prof?.consent ? "home" : "consent"; draw(); });

    /* ---------- 마이크 (등록 · 시험 동안만) ---------- */
    async function micStart() {
      if (cap || busy) return;
      busy = true; msg = "마이크를 여는 중…"; draw();
      try {
        cap = await L.capture(onAudio);
        if (closed) { micStop(); return; }
        cap.onEnded(() => { micStop(); msg = "마이크가 끊겼어요 · 다시 눌러 주세요"; draw(); });
        if (view === "test") cap.post({ type: "profile", prof: compileTest() });
        micOn = true; msg = view === "test" ? "아래 문장을 말해 보세요" : "평소 말투로, 한 번 말하고 잠깐 쉬어 주세요";
      } catch (e) {
        msg = e.name === "NotAllowedError" ? "마이크 권한이 거부됐어요 · 설정 › Safari › 마이크를 확인해 주세요" : "마이크를 열지 못했어요";
      }
      busy = false; draw();
    }
    function micStop() { cap?.stop(); cap = null; micOn = false; levels = []; }

    function onAudio(m) {
      if (closed) return;
      if (m.type === "level") { levels.push(Math.max(0, Math.min(1, (m.db - m.floor) / 35))); if (levels.length > 48) levels.shift(); wave(); return; }
      if (m.type !== "segment") return;
      if (view === "record") sample(m);
      else if (view === "test") trial(m);
    }

    /* ---------- 등록: 한 번 말할 때마다 품질 확인 → 좋은 것만 모음 ---------- */
    function qc(m) {
      if (m.skip) return "너무 길어요 · 명령만 짧게 말해 주세요";
      if (!m.f || m.dur < 0.25) return "너무 짧아요 · 또박또박 한 번 더";
      if (m.peak > 0.98) return "소리가 너무 커요 · 조금 떨어져서";
      if (m.peak < 0.02) return "소리가 작아요 · 조금 크게";
      if (m.snr < 12) return "주변 소리가 커요 · 조용할 때 다시";
      return "";
    }
    function sample(m) {
      const bad = qc(m);
      if (bad) { msg = bad; draw(); return; }
      got.push({ f: m.f, dur: m.dur });
      if (got.length >= SAMPLES) {
        // 셋 중 하나만 크게 다르면 그것만 다시
        const d = (i) => got.reduce((s, g, j) => (j === i ? s : s + L.dtw(got[i].f, g.f)), 0);
        const ds = got.map((_, i) => d(i)), mx = Math.max(...ds), mn = Math.min(...ds);
        if (mx > mn * 1.9) { got.splice(ds.indexOf(mx), 1); msg = "한 번이 다르게 들렸어요 · 한 번만 더"; draw(); return; }
        const id = queue[qi];
        draftCmd(id);
        qi++; got = [];
        if (qi >= queue.length) { micStop(); finishRecord(); return; }
        msg = "좋아요 · 다음 명령이에요";
      } else msg = `좋아요 · ${SAMPLES - got.length}번 더`;
      draw();
    }
    let draft = {};
    function draftCmd(id) {
      draft[id] = L.calibrate({ phrase: phr[id], t: got.map((g) => g.f), dur: got.map((g) => g.dur) });
    }
    // 명령끼리 소리가 비슷하면 문장을 바꾸게 함 (중복 · 혼동 방지)
    function similar() {
      const all = { ...(prof?.commands || {}), ...draft }, ids = Object.keys(all), out = [];
      for (const a of Object.keys(draft)) for (const b of ids) {
        if (a === b) continue;
        let d = Infinity;
        for (const x of all[a].t) for (const y of all[b].t) d = Math.min(d, L.dtw(x, y));
        if (d <= Math.max(all[a].spread, all[b].spread) * 1.15) out.push([a, b]);
      }
      return out;
    }
    function finishRecord() {
      const sim = similar();
      if (sim.length) {
        const ids = [...new Set(sim.map((p) => p[0]))];
        ids.forEach((id) => delete draft[id]);
        msg = sim.map(([a, b]) => `「${esc(phr[a] || "")}」이(가) 「${esc((draft[b] || prof?.commands?.[b])?.phrase || "")}」와 비슷하게 들려요`).join(" · ") + " · 다른 말로 바꿔 주세요";
        sel = new Set(ids); view = "phrases"; draw(); return;
      }
      // 시험: 이번에 녹음한 명령만(다시 등록이면 그 명령만) 새로 두 번 말하기
      trials = queue.filter((id) => draft[id]).flatMap((id) => Array.from({ length: TRIALS }, () => id));
      trials.forEach((id) => delete results[id]);
      ti = 0; view = "test"; msg = "등록에 쓰지 않은 새 발화로 확인해요"; draw();
    }
    function merged() { return { ...(prof?.commands || {}), ...draft }; }
    function compileTest() { return L.compile({ commands: merged() }, () => true, risky); }

    /* ---------- 시험: 실제 작업은 바꾸지 않음 ---------- */
    function trial(m) {
      if (m.skip || !m.f) return;
      const want = trials[ti], r = m.match || {}, rec = (results[want] ||= []);
      rec.push({ ok: r.id === want, got: r.id || null, why: r.reason || "" });
      ti++;
      if (ti >= trials.length) { micStop(); view = "result"; }
      msg = r.id === want ? "맞았어요" : r.id ? `「${esc(merged()[r.id]?.phrase || label(r.id))}」로 들렸어요` : "알아듣지 못했어요";
      draw();
    }
    const passed = (id) => (results[id] || []).length && results[id].every((x) => x.ok);

    async function activate(onlyPassed) {
      const cmds = { ...(prof?.commands || {}) };
      for (const [id, c] of Object.entries(draft)) {
        const res = results[id] || [];
        cmds[id] = { phrase: c.phrase, t: c.t, dur: c.dur, thr: c.thr, spread: c.spread, test: { ok: res.filter((x) => x.ok).length, n: res.length } };
        if (onlyPassed && !passed(id)) o.setEnabled(id, false); else o.setEnabled(id, true);
      }
      prof = { v: 1, consent: prof?.consent || Date.now(), created: prof?.created || Date.now(), active: true, commands: cmds };
      await L.saveProfile(prof);
      draft = {}; changed = true; view = "home"; msg = "등록을 마쳤어요 · 인식 방식에서 「내 목소리」를 고르면 바로 써요"; draw();
    }

    /* ---------- 그리기 ---------- */
    function wave() {
      const c = el.querySelector("[data-ve-wave]");
      if (!c) return;
      const g = c.getContext("2d"), w = c.width, h = c.height, n = 48, bw = w / n;
      g.clearRect(0, 0, w, h);
      g.fillStyle = getComputedStyle(c).color;
      levels.forEach((v, i) => { const bh = Math.max(2, v * h); g.fillRect(i * bw + 1, (h - bh) / 2, bw - 2, bh); });
    }
    const btn = (attr, text, extra = "") => `<button type="button" class="jc-btn kq-wide ${extra}" ${attr}>${text}</button>`;
    const dots = (n, of) => `<span class="kq-ve-dots" aria-label="${of}번 중 ${n}번">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? "is-on" : ""}"></i>`).join("")}</span>`;
    const micBig = () => `<button type="button" class="kq-ve-mic${micOn ? " is-on" : ""}" data-ve-mic aria-pressed="${micOn}" aria-label="${micOn ? "녹음 멈추기" : "녹음 시작"}">${ico(micOn ? "mic" : "micOff")}</button><canvas class="kq-ve-wave" data-ve-wave width="240" height="48" aria-hidden="true"></canvas>`;
    function draw() {
      if (closed) return;
      const cmds = prof?.commands || {};
      let body = "";
      if (view === "loading") body = `<p class="kq-p">불러오는 중…</p>`;
      else if (view === "consent") body = `<p class="kq-p">조안이 목소리로 명령을 등록해요. 명령마다 세 번 말하면 돼요.</p>
        <ul class="kq-ve-list"><li>녹음한 소리는 이 iPad 안에서 숫자(특징)로만 바꿔 저장하고, 원본은 바로 버려요.</li><li>서버 · 드라이브로 보내지 않고, 언제든 지울 수 있어요.</li><li>목소리 본인 확인 기능은 아니에요.</li></ul>
        ${btn("data-ve-consent", "동의하고 시작", "kq-ve-primary")}`;
      else if (view === "home") {
        const ids = Object.keys(cmds);
        body = `${ids.length ? `<div class="kq-ve-reg">${ids.map((id) => `<div class="kq-ve-row"><div><b>${esc(cmds[id].phrase)}</b><span class="kq-sub">${esc(label(id))}${cmds[id].test?.n ? ` · 시험 ${cmds[id].test.ok}/${cmds[id].test.n}` : ""}</span></div>
            <div class="kq-ve-acts"><button type="button" class="jc-btn" data-ve-redo="${id}">다시</button><button type="button" class="jc-btn" data-ve-del="${id}" aria-label="「${esc(cmds[id].phrase)}」 삭제">삭제</button></div></div>`).join("")}</div>`
          : `<p class="kq-p">아직 등록한 명령이 없어요.</p>`}
          ${btn("data-ve-add", ids.length ? "명령 추가" : "명령 등록 시작", "kq-ve-primary")}
          ${ids.length ? btn("data-ve-testall", "전체 다시 시험") : ""}
          ${ids.length ? btn("data-ve-reset", "등록 모두 지우기", "kq-danger") : ""}`;
      } else if (view === "select") {
        const free = PICK.filter((id) => !cmds[id] || sel.has(id));
        body = `<p class="kq-lab">음성으로 쓸 기능 · <b>${sel.size}개</b> 선택</p>
          <div class="kq-ve-cards">${free.map((id) => `<button type="button" class="kq-ve-card" data-ve-pick="${id}" aria-pressed="${sel.has(id)}"><b>${esc(label(id))}</b><span>${REC.has(id) ? "추천" : ""}</span></button>`).join("")}</div>
          ${btn(`data-ve-next="phrases" ${sel.size ? "" : "disabled"}`, "다음 · 명령어 정하기", "kq-ve-primary")}`;
      } else if (view === "phrases") {
        body = `<p class="kq-lab">기능마다 부를 말 <span class="kq-sub">— 짧고 서로 다르게</span></p>
          ${[...sel].map((id) => `<label class="kq-field">${esc(label(id))}<input data-ve-phrase="${id}" maxlength="20" value="${esc(phr[id] ?? cmds[id]?.phrase ?? DEF[id] ?? "")}"></label>`).join("")}
          ${btn("data-ve-next=\"record\"", "다음 · 목소리 등록", "kq-ve-primary")}`;
      } else if (view === "record") {
        const id = queue[qi];
        body = `<p class="kq-lab">목소리 등록 ${qi + 1} / ${queue.length}</p>
          <p class="kq-ve-say">「${esc(phr[id] || "")}」</p>${dots(got.length, SAMPLES)}
          <div class="kq-ve-center">${micBig()}</div>`;
      } else if (view === "test") {
        const id = trials[ti];
        body = `<p class="kq-lab">인식 시험 ${ti + 1} / ${trials.length} <span class="kq-sub">— 작업은 바뀌지 않아요</span></p>
          <p class="kq-ve-say">「${esc(merged()[id]?.phrase || "")}」</p>
          <div class="kq-ve-center">${micBig()}</div>`;
      } else if (view === "result") {
        const ids = Object.keys(draft), fail = ids.filter((id) => !passed(id));
        body = `<div class="kq-ve-reg">${ids.map((id) => `<div class="kq-ve-row"><div><b>${esc(draft[id].phrase)}</b><span class="kq-sub">${(results[id] || []).map((x) => (x.ok ? "맞음" : x.got ? `「${esc(merged()[x.got]?.phrase || "")}」로 들림` : "못 알아들음")).join(" · ")}</span></div><span class="kq-ve-mark ${passed(id) ? "is-ok" : "is-bad"}">${ico(passed(id) ? "check" : "alert")}</span></div>`).join("")}</div>
          ${fail.length ? btn("data-ve-refail", `안 된 명령만 다시 등록 (${fail.length})`, "kq-ve-primary") : btn("data-ve-use", "사용하기", "kq-ve-primary")}
          ${fail.length && fail.length < ids.length ? btn("data-ve-usepart", "통과한 명령만 사용") : ""}`;
      }
      el.innerHTML = `<div class="jc-panel kq-opts kq-ve"><div class="kq-ve-top"><button type="button" class="jc-btn jc-btn--icon" data-ve-back aria-label="${view === "home" || view === "consent" ? "음성 설정으로" : "뒤로"}">${ico("up")}</button><p class="jc-panel__title">내 목소리 명령</p></div>
        ${body}<p class="kq-sub kq-ve-msg" role="status" aria-live="polite">${msg}</p></div>`;
      wave();
    }

    function startRecord(ids) {
      queue = ids; qi = 0; got = []; view = "record"; msg = "마이크를 누르고 평소 말투로 세 번 말해 주세요"; draw();
    }
    el.addEventListener("click", onClick);
    async function onClick(e) {
      const b = e.target.closest("button");
      if (!b || closed) return;
      const s = b.dataset;
      if ("veBack" in s) {
        micStop();
        if (view === "home" || view === "consent" || view === "loading") return close();
        if (view === "select" || view === "result") { draft = {}; view = "home"; }
        else if (view === "phrases") view = "select";
        else if (view === "record" || view === "test") { draft = {}; view = "home"; }
        msg = ""; draw();
      }
      else if ("veConsent" in s) { prof = { ...(prof || { v: 1, commands: {}, active: false }), consent: Date.now() }; await L.saveProfile(prof); view = "home"; draw(); }
      else if ("veAdd" in s) { sel = new Set(Object.keys(prof?.commands || {}).length ? [] : [...REC]); phr = {}; draft = {}; results = {}; view = "select"; msg = ""; draw(); }
      else if (s.vePick) { const id = s.vePick; if (sel.has(id)) sel.delete(id); else sel.add(id); draw(); }
      else if (s.veNext === "phrases") { view = "phrases"; msg = ""; draw(); }
      else if (s.veNext === "record") {
        // 글자로도 겹침 검사(다른 명령과 같거나 그 명령으로 들리는 말 막음)
        const all = { ...Object.fromEntries(Object.entries(prof?.commands || {}).filter(([id]) => !sel.has(id)).map(([id, c]) => [id, c.phrase])) };
        for (const id of sel) {
          const v = (el.querySelector(`[data-ve-phrase="${id}"]`)?.value || "").trim().replace(/\s+/g, " ");
          const n = V.norm(v);
          if (n.length < 2) { msg = `「${esc(label(id))}」 명령어를 두 글자 이상으로 적어 주세요`; return draw(); }
          const dup = Object.entries(all).find(([, p]) => V.norm(p) === n);
          if (dup) { msg = `「${esc(v)}」는 「${esc(label(dup[0]))}」와 같아요`; return draw(); }
          all[id] = v; phr[id] = v;
        }
        startRecord([...sel]);
      }
      else if ("veMic" in s) { if (micOn) { micStop(); draw(); } else micStart(); }
      else if (s.veRedo) { const id = s.veRedo; sel = new Set([id]); phr = { [id]: prof.commands[id].phrase }; draft = {}; view = "phrases"; msg = "같은 말로 다시 하거나 말을 바꿀 수 있어요"; draw(); }
      else if (s.veDel) {
        if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "한 번 더"; return; }
        delete prof.commands[s.veDel]; if (!Object.keys(prof.commands).length) prof.active = false;
        await L.saveProfile(prof); changed = true; draw();
      }
      else if ("veTestall" in s) { draft = { ...prof.commands }; trials = Object.keys(draft).flatMap((id) => Array.from({ length: TRIALS }, () => id)); ti = 0; results = {}; view = "test"; msg = "마이크를 누르고 화면의 문장을 말해 주세요"; draw(); }
      else if ("veReset" in s) {
        if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "한 번 더 누르면 모두 지워요"; return; }
        await L.clearProfile(); prof = null; draft = {}; changed = true; view = "consent"; msg = "등록한 목소리를 모두 지웠어요"; draw();
      }
      else if ("veRefail" in s) { const ids = Object.keys(draft).filter((id) => !passed(id)); ids.forEach((id) => delete draft[id]); startRecord(ids); }
      else if ("veUse" in s) activate(false);
      else if ("veUsepart" in s) { Object.keys(draft).forEach((id) => { if (!passed(id)) delete draft[id]; }); activate(false); }
    }
    function close() {
      if (closed) return;
      closed = true; micStop();
      el.removeEventListener("click", onClick);
      o.onExit?.(changed);
    }
    return { close, get changed() { return changed; } };
  }

  JJ.knitVoiceEnroll = { open };
})();
