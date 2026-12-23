/**
 * 관리자 › C. STUDIO 연동 — 연결 키 만들기 · 다시 만들기 · 끊기 (사용자 요청 2026-12-23)
 * Memoire 일정은 모두 C. STUDIO 에 보이고, C. STUDIO 일정은 그쪽에서 고른 것만 여기에 보임.
 * 키는 만든 직후 이 화면에서 한 번만 보여 줌(서버에는 해시만). 규격: docs/STUDIO_LINK.md
 */
JJ.adminStudio = (() => {
  const { esc } = JJ;
  // 내 계정 이름에 든 사람을 기본으로 (없으면 함께)
  function meWho() {
    const i = JJ.config.people.findIndex((n) => (JJ.cloud.user()?.name || "").includes(n));
    return i < 0 ? "both" : `p${i + 1}`;
  }
  const when = (iso) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });

  function render() {
    return `<div class="calm-card storage-panel studio-link">
      <h2 id="admin-section-title">C.\u00a0STUDIO 연동</h2>
      <ul class="studio-link__flow">
        <li><strong>Memoire → C.\u00a0STUDIO</strong> · 두 사람의 일정이 메모까지 모두 보여요.</li>
        <li><strong>C.\u00a0STUDIO → Memoire</strong> · C.\u00a0STUDIO에서 고른 일정만 보여요. 메모는 넘어오지 않아요.</li>
      </ul>
      <div class="studio-link" data-studio aria-live="polite"><p class="muted">연결 상태를 확인하고 있어요.</p></div>
    </div>`;
  }

  function whoSeg(who) {
    const names = { p1: JJ.config.people[0], p2: JJ.config.people[1], both: "함께" };
    return `<div class="studio-link__who"><span>C.\u00a0STUDIO 일정은 누구의 일정인가요?</span>
      <div class="seg" role="group" aria-label="누구의 일정">${Object.entries(names).map(([v, t]) =>
        `<button class="seg__item${v === who ? " is-active" : ""}" type="button" data-who="${v}" aria-pressed="${v === who}"><span>${esc(t)}</span></button>`).join("")}</div></div>`;
  }

  function body(link, who) {
    if (link.key) return `
      <div class="studio-link__key">
        <p class="storage-panel__status">연결 키를 만들었어요</p>
        <code data-key>${esc(link.key)}</code>
        <div class="studio-link__actions"><button class="btn btn--primary" type="button" data-copy>키 복사하기</button></div>
        <p class="muted">C.\u00a0STUDIO의 Memoire 연동 칸에 붙여 넣어 주세요. 이 키는 지금 한 번만 보이고, 다른 사람에게 보내면 안 돼요.</p>
      </div>`;
    if (!link.on) return `${whoSeg(who)}
      <div class="studio-link__actions"><button class="btn btn--primary" type="button" data-create>연결 키 만들기</button></div>`;
    const status = `<p class="storage-panel__status">${link.last ? `연결됨 · 마지막으로 맞춘 때 ${esc(when(link.last))}` : "키를 만들었고, C.\u00a0STUDIO의 첫 연결을 기다리고 있어요."}</p>`;
    if (!link.mine) return `${status}<p class="muted">${esc(link.name)} 계정으로 연결했어요. 연결한 사람만 바꿀 수 있어요.</p>`;
    return `${status}${whoSeg(who)}
      <div class="studio-link__actions">
        <button class="btn btn--secondary" type="button" data-create data-arm="한 번 더 누르면 예전 키를 못 써요">키 다시 만들기</button>
        <button class="btn btn--ghost" type="button" data-remove data-arm="한 번 더 누르면 연결 끊기">연결 끊기</button>
      </div>
      <p class="muted">누구의 일정인지 바꾸려면 고른 뒤 키를 다시 만들어 주세요. 연결을 끊으면 C.\u00a0STUDIO에서 온 일정이 여기에서 사라져요.</p>`;
  }

  function mount(root) {
    const box = root.querySelector("[data-studio]");
    let link = { on: false };
    let who = meWho();
    let busy = false;
    let gone = false;
    const draw = () => JJ.motion.swap(box, () => { box.innerHTML = body(link, who); });
    const fail = (err) => {
      box.innerHTML = `<p>${esc(err.code === "bad_request" ? "서버가 아직 새 버전이 아니에요. 배포가 끝난 뒤 다시 열어 주세요." : err.message)}</p>
        <div class="studio-link__actions"><button class="btn btn--secondary" type="button" data-reload>다시 확인</button></div>`;
    };
    async function call(payload) {
      if (busy) return;
      busy = true;
      try {
        const res = await JJ.cloud.api("studioLink", payload);
        if (gone) return;
        link = res.link;
        if (link.who) who = link.who;
        draw();
        if (payload.op === "remove") { JJ.toast("C.\u00a0STUDIO 연결을 끊었어요."); JJ.events.refresh(); }
      } catch (err) {
        if (gone) return;
        if (payload.op === "status") fail(err); else JJ.toast(err.message);
      } finally { busy = false; }
    }

    const onClick = async (e) => {
      const btn = e.target.closest("[data-studio] button");
      if (!btn || busy) return;
      if (btn.dataset.who) { who = btn.dataset.who; draw(); return; }
      if (btn.hasAttribute("data-reload")) { call({ op: "status" }); return; }
      if (btn.hasAttribute("data-copy")) {
        try { await navigator.clipboard.writeText(link.key); JJ.toast("연결 키를 복사했어요."); }
        catch (err) { getSelection().selectAllChildren(box.querySelector("[data-key]")); JJ.toast("키를 길게 눌러 복사해 주세요."); }
        return;
      }
      // 두 번 눌러 확인 (다시 만들기 · 끊기)
      if (btn.dataset.arm) {
        const label = btn.textContent;
        btn.textContent = btn.dataset.arm;
        delete btn.dataset.arm;
        setTimeout(() => { if (btn.isConnected) { btn.dataset.arm = btn.textContent; btn.textContent = label; } }, 4000);
        return;
      }
      if (btn.hasAttribute("data-create")) call({ op: "create", who });
      if (btn.hasAttribute("data-remove")) call({ op: "remove" });
    };
    root.addEventListener("click", onClick);
    if (JJ.cloud.enabled) call({ op: "status" });
    else box.innerHTML = `<p class="muted">미리보기에서는 연결할 수 없어요. 로그인한 사이트에서 열어 주세요.</p>`;
    return () => { gone = true; root.removeEventListener("click", onClick); };
  }

  return { render, mount };
})();
