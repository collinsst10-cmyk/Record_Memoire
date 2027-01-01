/**
 * CREW MARBLE — 새 규칙의 조작 조각: 주사위 게이지 · 남은 시간 · 국세청 보관금 · 리조트 창 · 컴퓨터 자리 · 끝난 뒤 성향
 * 규칙은 여기 없음(engine.js). app.js 가 부르고, 모양은 css/rules.css
 */
(function (root) {
  const CM = root.CM, G = CM.engine, E = CM.economy, W = CM.com, M = CM.money, P = CM.places;
  const MODES = { QUICK: "20분", HALF: "30분", STANDARD: "40분", LONG: "60분", UNLIMITED: "제한 없음" }, SWEEP = 1000; // 게이지가 2에서 12까지 갔다가 돌아오는 시간(ms). 1500 은 너무 쉬움(사용자 2026-12-26)
  const COMS = Object.keys(W.LEVELS), LEVELS = ["human", ...COMS], levelOf = (k) => W.LEVELS[k] || W.LEVELS.normal, levelName = (k) => (k === "human" ? "사람" : levelOf(k).name); // 난이도는 com.js 에 적은 순서대로

  /* 주사위 게이지: 누르는 동안 막대가 차올랐다 내려가고(2~12), 놓은 자리가 목표 — 숫자는 보여 주지 않음. 짧게 톡 누르면 목표 없이 보통 주사위 */
  const DIE = (x, r, pips) => `<g transform="translate(${x} 0) rotate(${r} 15 15)"><rect width="30" height="30" rx="7"/>${pips.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.7"/>`).join("")}</g>`;
  const gaugeHtml = (c, top = "") => `<div class="gg" style="--c:${c}">${top}<button class="roll" aria-label="주사위 굴리기. 꾹 눌렀다 놓으면 세기를 고를 수 있어요"><svg viewBox="-4 -6 72 44" aria-hidden="true">${DIE(0, -9, [[8, 8], [15, 15], [22, 22]])}${DIE(34, 8, [[8, 8], [22, 8], [15, 15], [8, 22], [22, 22]])}</svg></button><div class="gg__bar" aria-hidden="true"><i></i></div></div>`; // 숫자는 보이지 않음 — 감으로 맞춤(사용자 2026-12-26)
  const sweep = (ms) => { const u = (ms % SWEEP) / SWEEP; return u < .5 ? u * 2 : 2 - u * 2; }; // 누른 뒤 ms 가 지났을 때 막대의 자리(0~1)
  function gauge(el, done, tell = () => {}) { // tell: 누르는 모습을 상대에게(js/live.js)
    const b = el.querySelector(".roll"); let t0 = 0, raf = 0, aim = null, at = 0, over = false;
    const free = () => { const l = document.getElementById("layer"); return l.hidden || l.classList.contains("is-out"); }; // is-out: 닫히는 모습만 남은 창
    const paint = () => { const v = at = sweep(performance.now() - t0); aim = 2 + Math.min(10, Math.floor(v * 11)); el.style.setProperty("--p", v.toFixed(3)); raf = requestAnimationFrame(paint); };
    // 누른 채 단추 밖으로 빼면(손가락 흔들림은 EDGE 만큼 봐 줌) 막대가 비고, 그대로 떼면 취소 · 다시 단추 위로 오면 처음부터 차오름(사용자 2026-12-26)
    const EDGE = 18; let pid = null, box = null, away = false;
    const inside = (e) => e.clientX >= box.left - EDGE && e.clientX <= box.right + EDGE && e.clientY >= box.top - EDGE && e.clientY <= box.bottom + EDGE;
    const down = (e) => { if (over || t0) return; if (e.button) return; t0 = performance.now(); if (e.pointerId != null) { pid = e.pointerId; box = b.getBoundingClientRect(); b.setPointerCapture(pid); } el.classList.add("is-hold"); paint(); tell("h"); };
    const move = (e) => { if (!t0 || over || e.pointerId !== pid || inside(e) !== away) return; away = !away; cancelAnimationFrame(raf); el.classList.toggle("is-away", away); el.classList.toggle("is-hold", !away); tell(away ? "x" : "h"); if (away) el.style.removeProperty("--p"); else { t0 = performance.now(); paint(); } };
    const cancel = () => { tell("x"); cancelAnimationFrame(raf); t0 = 0; pid = null; away = false; el.classList.remove("is-hold", "is-away"); el.style.removeProperty("--p"); };
    const up = (e) => { if (!t0 || over || (e.pointerId != null ? e.pointerId !== pid : pid != null)) return; if (pid != null && !inside(e)) return cancel(); cancelAnimationFrame(raf); const tap = performance.now() - t0 < 180; t0 = 0; over = true; el.classList.remove("is-away"); off(); tell(tap ? "t" : "u" + at.toFixed(2)); done(tap ? null : aim); };
    const kd = (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat && free() && b.isConnected) { e.preventDefault(); down(e); } }, ku = (e) => { if (e.key === " " || e.key === "Enter") { if (t0) e.preventDefault(); up(e); } };
    const off = () => { removeEventListener("keydown", kd); removeEventListener("keyup", ku); };
    b.addEventListener("pointerdown", down); b.addEventListener("pointermove", move); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", (e) => { if (e.pointerId === pid) cancel(); }); b.addEventListener("contextmenu", (e) => e.preventDefault()); addEventListener("keydown", kd); addEventListener("keyup", ku);
    b.addEventListener("click", (e) => { if (e.detail === 0 && !t0 && !over) { over = true; off(); done(null); } }); // 화면 읽기 도구의 누르기
    return () => { cancelAnimationFrame(raf); over = true; off(); };
  }

  function clock(s, now) { // 머리: 지금 라운드 · 남은 시간. 시간 제한이 없으면 라운드만(라운드 수로 끝나는 규칙은 없음)
    if (!s.limit) return `${s.round}라운드`; if (s.last || s.phase === "end") return "마지막 라운드";
    const v = Math.max(0, Math.ceil((s.limit - now) / 1000)); return `${s.round}라운드 · ${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
  }
  // 국세청에 쌓인 지폐 뭉치(scene.js heap)의 금액: 말이 도착했을 때만 숫자로. 평소에는 칸을 누르면 설명 창에 나옴
  let tag = null; function pot(scene, s) {
    if (!tag) { tag = document.createElement("div"); tag.id = "pot"; document.getElementById("hud").prepend(tag); }
    tag.hidden = !s.pot || !scene.here(CM.board.at.tax); if (tag.hidden) return; const [x, y] = scene.tileXY(CM.board.at.tax); tag.style.left = x + "px"; tag.style.top = y + scene.unit() * .95 + "px"; tag.innerHTML = `<small>쌓인 세금</small>${M(s.pot)}`;
    const br = document.querySelector("#plates .hp--br"), q = br && br.getBoundingClientRect(), r = tag.getBoundingClientRect(); // 휴대폰에서는 오른쪽 아래 현황판과 겹쳐서 그 바로 위 · 칸 옆으로 비킴
    if (q && r.right > q.left - 4 && r.bottom > q.top - 4 && r.top < q.bottom) { tag.style.left = Math.min(x + scene.unit() * .75, innerWidth - 6 - r.width) + "px"; tag.style.top = q.top - r.height - 4 + "px"; }
  }
  function resort(s, q, img) {
    const p = s.players[s.turn], free = E.resort.maxTurns + 1; // 무료로 나가는 차례
    return `<article class="cs cs--rs"><img src="${img}" alt=""><header><small>리조트 ${q.nth}번째 차례</small><h2>어떻게 나갈까요?</h2></header><div class="rs"><button class="bt" data-m="restRoll">더블에 도전<small>${free - q.nth > 1 ? `못 나가도 다음 차례에는 ${M(CM.engine.resortFee(s, s.turn, q.nth + 1))}` : "못 나가도 다음 차례에는 무료"}</small></button><button class="bt${q.ticket ? "" : " bt--go"}" data-m="restPay" ${p.cash < q.fee ? "disabled" : ""}>${M(q.fee)} 내고 출발<small>바로 주사위를 굴려요</small></button>${q.ticket ? `<button class="bt bt--go" data-m="restCard">탈출권 쓰기<small>무료로 출발</small></button>` : ""}</div></article>`;
  }
  // 끝난 뒤 컴퓨터 성향 공개
  const style = (s, styles, k) => (styles && styles[k] && s.players[k].kind === "com" ? `<small class="sty">${levelName(s.players[k].level)} · ${W.STYLES[styles[k]].name}</small>` : "");
  const badge = (p) => (p.kind === "com" ? `<em class="com">${levelName(p.level)}</em>` : "");
  const next = (k) => LEVELS[(LEVELS.indexOf(k) + 1) % LEVELS.length];
  const nextCom = (k) => COMS[(COMS.indexOf(k) + 1) % COMS.length]; // 컴퓨터끼리만 돌림(빈 자리면 첫 난이도부터)
  CM.rulesUI = { MODES, gaugeHtml, gauge, sweep, clock, pot, resort, style, badge, next, nextCom, levelName };
})(globalThis);
