/**
 * CREW MARBLE — 선생님 화면: 팀 음성 켜고 끄기 · 학생마다 허락하기 · 신고 보기 · 이 와이파이에서 되는지 검사
 * 사이트에 구글 로그인된 계정을 그대로 씀. 선생님인지는 서버가 marble/admin/teachers/{uid} 로 확인(functions/marble/voice.js)
 */
(async function (root) {
  const C = root.CM.config, SDK = "https://cdn.jsdelivr.net/npm/firebase@13.5.1/", $ = (q) => document.querySelector(q), app = $("#app"), esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const WHY = { bad: "나쁜 말", noise: "시끄러운 소리", etc: "다른 문제" }, MODES = [["off", "모두 끄기", "아무도 쓸 수 없어요"], ["pick", "허락한 학생만", "아래에서 한 명씩 켜요"], ["all", "모두 쓰기", "막은 학생만 빼요"]];
  let tm = 0; const say = (t) => { $("#say").textContent = t; clearTimeout(tm); tm = setTimeout(() => { $("#say").textContent = ""; }, 2600); };
  const script = (f) => new Promise((ok, no) => { const e = document.createElement("script"); e.src = `${root.CM.sdk || SDK}firebase-${f}-compat.js`; e.onload = ok; e.onerror = () => no(new Error("인터넷 연결을 확인해 주세요.")); document.head.append(e); });
  const stop = (h) => { app.innerHTML = `<section>${h}</section>`; };
  if (!C.online) return stop("<h2>아직 준비 중이에요</h2><p class=\"none\">온라인 대전을 켠 뒤에 쓸 수 있어요.</p>");
  let call, uid, D = null;
  try {
    for (const f of ["app", "auth", "functions"]) await script(f);
    const fb = firebase.initializeApp(C.firebase, "crew-marble-teacher"), auth = fb.auth(), fn = fb.functions(C.region); if (C.emu) { auth.useEmulator("http://127.0.0.1:9099"); fn.useEmulator("127.0.0.1", 5001); }
    await new Promise((ok) => { const off = auth.onAuthStateChanged(() => { off(); ok(); }); });
    if (!auth.currentUser) { const t = localStorage.getItem("jj.idToken"); if (t) await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(t)).catch(() => {}); }
    if (!auth.currentUser) return stop(`<h2>먼저 로그인해 주세요</h2><p><a href="../../index.html">Mémoire</a>에서 구글로 로그인한 뒤 이 화면을 다시 열어 주세요.</p>`);
    uid = auth.currentUser.uid; const f = fn.httpsCallable(C.fn || "marble", { timeout: 20000 }); call = async (d) => (await f(d)).data;
  } catch (e) { return stop(`<h2>연결하지 못했어요</h2><p class="none">${esc(e.message)}</p>`); }
  const when = (t) => new Date(t).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });
  async function go(d) {
    try { D = await call(d); draw(); return true; } catch (e) {
      if ((e.details || {}).code === "forbidden") { stop(`<h2>선생님 등록이 필요해요</h2><ol><li>Firebase 콘솔에서 Realtime Database 를 열어요.</li><li><code>marble/admin/teachers</code> 아래에 이름 <code>${esc(uid)}</code>, 값 <code>true</code> 를 더해요.</li><li>이 화면을 새로 고쳐요.</li></ol>`); return false; }
      say("처리하지 못했어요. 다시 눌러 주세요."); if (!D) stop("<h2>연결하지 못했어요</h2><p class=\"none\">잠시 뒤에 새로 고침해 주세요.</p>"); return false;
    }
  }
  const may = (id) => { const w = D.who[id]; return D.mode === "all" ? !(w && w.ok === false) : D.mode === "pick" ? !!(w && w.ok) : false; };
  function person(id, n, sub, side) { const ok = may(id), w = D.who[id], set = D.mode === "off" ? !!(w && w.ok) : ok; return `<div class="row"><div><b>${esc(n || "이름 없음")}</b>${side === "b" || side === "r" ? `<span class="team ${side}">${side === "b" ? "BLUE" : "RED"}</span>` : ""}<small>${sub || `<span class="${ok ? "ok" : "no"}">${ok ? "음성 쓸 수 있음" : "음성 꺼짐"}</span>`}</small></div><button class="${set ? "no" : ""}" data-who="${esc(id)}" data-n="${esc(n)}" data-ok="${!set}">${set ? "막기" : "허락"}</button></div>`; }
  function draw() {
    $("#again").hidden = false; const now = new Set(D.rooms.flatMap((r) => r.seats.map((s) => s.uid))), rest = Object.keys(D.who).filter((u) => !now.has(u));
    app.innerHTML = `<section><h2>누가 쓸 수 있나요?</h2><div class="sg">${MODES.map(([k, t, s]) => `<button data-mode="${k}" aria-pressed="${D.mode === k}">${t}<small>${s}</small></button>`).join("")}</div></section>
      <section><h2>신고 ${D.reports.length || ""}</h2>${D.reports.map((r) => `<div class="row"><div><b>${esc(r.byN)} 학생이 ${esc(r.whoN)} 학생을 신고</b><small>${WHY[r.why]} · 방 ${esc(r.code)} · ${when(r.at)}</small></div>${D.who[r.who] && D.who[r.who].ok === false ? "" : `<button class="no" data-who="${esc(r.who)}" data-n="${esc(r.whoN)}" data-ok="false">음성 막기</button>`}<button data-done="${esc(r.id)}">확인함</button></div>`).join("") || `<p class="none">들어온 신고가 없어요.</p>`}</section>
      ${D.rooms.map((r) => `<section><h2>방 ${esc(r.code)} · ${r.status === "play" ? "게임 중" : "대기 중"}</h2>${r.seats.map((s) => person(s.uid, s.n, r.status === "play" && r.team && !s.on && may(s.uid) ? "이 판에서는 꺼짐" : "", s.side)).join("")}</section>`).join("") || `<section><h2>지금 열린 방</h2><p class="none">학생이 방에 들어오면 여기에 이름이 보여요.</p></section>`}
      ${rest.length ? `<section><h2>전에 정한 학생</h2>${rest.map((u) => person(u, D.who[u].n, "")).join("")}</section>` : ""}
      <section><h2>이 와이파이에서 되나요?</h2><p id="netr" class="none">학교에서 쓰는 와이파이에 연결한 뒤 눌러 주세요.</p><p><button id="net">검사하기</button></p></section>`;
  }
  // 바깥 STUN 두 곳에 물어 공유기 밖 주소가 나오는지, 물어볼 때마다 문(포트)이 바뀌는 망인지 봄. 주소는 화면에도 남기지 않음
  async function probe() {
    const out = { local: false, ports: {} }, c = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }] }); c.createDataChannel("t");
    await new Promise((ok) => { setTimeout(ok, 6000); c.onicecandidate = (e) => { if (!e.candidate) return ok(); const x = e.candidate; if (x.type === "host") out.local = true; if (x.type === "srflx") (out.ports[x.relatedPort || 0] = out.ports[x.relatedPort || 0] || new Set()).add(x.port); }; c.createOffer().then((o) => c.setLocalDescription(o)); }); c.close();
    const p = Object.values(out.ports); return !p.length ? "막혀 있어요. 이 와이파이에서는 다른 곳에 있는 친구와 이어지지 않아요." : p.some((x) => x.size > 1) ? "까다로운 망이에요. 다른 와이파이에 있는 친구와는 안 이어질 수 있어요." : "바깥으로 나가는 길은 열려 있어요.";
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (b.id === "again") { if (await go({ op: "t.get" })) say("새로 고쳤어요."); return; }
    if (b.id === "net") { b.disabled = true; $("#netr").textContent = "검사하는 중이에요"; let t = ""; try { t = await probe(); } catch (x) { t = "이 브라우저로는 검사할 수 없어요."; } if ($("#netr")) $("#netr").textContent = t + " 같은 와이파이에 있는 두 기기가 이어지는지는 게임에서 직접 확인해 주세요."; b.disabled = false; return; }
    const q = d.mode ? { op: "t.mode", mode: d.mode } : d.who ? { op: "t.who", uid: d.who, n: d.n, ok: d.ok === "true" } : d.done ? { op: "t.done", id: d.done } : null; if (!q) return;
    app.querySelectorAll("button").forEach((x) => { x.disabled = true; }); if (await go(q)) say("바로 적용했어요."); else app.querySelectorAll("button").forEach((x) => { x.disabled = false; });
  });
  go({ op: "t.get" });
})(globalThis);
