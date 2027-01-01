/**
 * CREW MARBLE — 2대2 팀전의 화면 조각(팀 이름표 · 지원 창 · 방어 창 · 빠른 신호). 규칙은 team.js, 모양은 css/team.css
 * 빠른 신호(TEAM SIGNAL)는 온라인 팀전에서만: net.js 가 팀만 읽는 자리에 보내고 받음 — 게임 상태(s)에는 넣지 않음(모두가 보는 값)
 */
(function (root) {
  const CM = root.CM, G = CM.engine, E = CM.economy, P = CM.places, A = CM.assets, M = CM.money, esc = CM.cards.esc;
  const TEAMS = [{ name: "BLUE", cls: "tb" }, { name: "RED", cls: "tr" }];
  const name = (t) => TEAMS[t].name, color = (t) => getComputedStyle(document.documentElement).getPropertyValue("--team-" + "br"[t]).trim();
  const badge = (t) => `<em class="tm tm--${TEAMS[t].cls}">${name(t)}</em>`, side = (t) => ` has-team is-${TEAMS[t].cls}`;
  const place = (i) => P.get(G.idOf(i)).name, WHY = { buy: (q) => `${place(q.t)} 구매`, build: (q) => `${place(q.t)} 건설`, toll: (q) => `${place(q.t)} 통행료`, broke: () => "파산 위기" };
  const face = (s, k) => `<span class="ta__f" style="--c:${A.SEATS[k].color}">${A.face(k, s.players[k].char)}</span>`;
  const row = (t, v, cls = "") => `<div class="${cls}"><span>${t}</span><b>${v}</b></div>`;
  const head = (s, q, t) => `<header class="tm--${TEAMS[s.players[q.seat].team].cls}">${face(s, q.from)}<div><small>${esc(s.players[q.from].name)} → ${esc(s.players[q.seat].name)}</small><h2>${t}</h2></div></header>`;

  // 자금 지원: 답하는 사람이 보는 창
  function aid(s, q) {
    const g = s.players[q.seat], left = G.aidsLeft(s, q.seat);
    return `<article class="cs ta${q.why === "broke" ? " is-sos" : ""}">${head(s, q, `${esc(WHY[q.why](q))}${q.why === "broke" ? "예요!" : " 도와줄래요?"}`)}
      <div class="ta__m"><small>지원금</small><strong>${M(q.amt)}</strong></div>
      <div class="ta__l">${row("필요한 돈", M(q.total))}${row("모자란 돈", M(q.short), "is-short")}${row("내 현금", `${M(g.cash)} → ${M(g.cash - q.amt)}`)}${row("남은 지원", `<i class="dots">${Array.from({ length: Math.max(E.team.aidUses, left) }, (_, k) => `<i class="${k < left ? "is-on" : ""}"></i>`).join("")}</i>${left}번`)}</div>
      ${q.why === "broke" ? `<p>거절하면 ${esc(s.players[q.from].name)}의 여행이 끝나요</p>` : ""}<div class="two"><button class="bt" data-m="aidNo">거절</button><button class="bt bt--go" data-m="aidYes">${M(q.amt)} 지원하기</button></div><span class="clk"></span></article>`;
  }
  // 팀원 방어: 내 카드를 대신 쓸지
  const cover = (s, q) => `<article class="cs ta">${head(s, q, `${esc(place(q.t))} 통행료를 막아 줄까요?`)}<div class="ta__c">${CM.cards.front(q.have, "cf--s")}<div class="ta__l">${row("통행료", M(q.amt), "is-short")}${row("팀원 현금", M(s.players[q.from].cash))}</div></div><div class="two"><button class="bt" data-m="coverNo">아껴 두기</button><button class="bt bt--go" data-m="coverYes">대신 쓰기</button></div><span class="clk"></span></article>`;
  const debt = (s) => { const o = G.aidOffer(s)[0]; return o ? `<button class="bt" data-m="helpAid">팀원에게 ${M(o.amt)} 부탁</button>` : ""; };
  // 팀원의 답을 기다리는 동안의 한 줄
  function waiting(s) { const q = s.pend; return q && (q.k === "aid" || q.k === "cover") ? `${esc(s.players[q.seat].name)} 답 기다리는 중` : ""; }
  // 끝 화면: 팀 총자산
  function totals(s, w) { if (!s.opt.team) return ""; const sum = (t) => w.worth.reduce((a, v, k) => a + (s.players[k].team === t ? v : 0), 0); return `<div class="tt">${[0, 1].map((t) => `<span class="tm--${TEAMS[t].cls}${w.teams.includes(t) ? " is-win" : ""}"><b>${name(t)}</b>${M(sum(t))}</span>`).join("")}</div>`; }

  /* ---------- 팀 총자산 비교 ---------- */
  // 자리는 #sea(판과 함께 움직이고 커짐 — 사용자 2027-01-01 「화면 움직임에 따라다니던데. 주사위 바처럼 고정시켜」, #hud 에 바로 넣으면 판이 커질 때 칸 위로 떠다님)
  // 팀전 내내 게임판 가운데 주사위 위에: 두 팀 총자산(파산한 사람은 뺌) · 돈 비율만큼 색이 차지하는 막대(왼쪽 BLUE · 오른쪽 RED)(사용자 2026-12-31 「팀 총 자산을 서로 보여주자. 누가 이기고 있는지」). 저장 없이 현황판이 바뀔 때마다 계산
  const brief = (v) => (v >= 10000 && !CM.maps.won() ? `${Math.floor(v / 100) / 100}억` : M(v));
  // 총자산이 바뀌면 숫자가 오르내리고, 늘고 준 만큼이 그 팀 위로 떠오르며 줄에 빛이 지나감. 두 팀 차이가 NEAR 안이면 명판이 두근거림(사용자 2027-01-01 「효과나 연출도 넣어줘」)
  const NEAR = .05, calm = matchMedia("(prefers-reduced-motion: reduce)");
  function tally(e, t, to, live) {
    const from = e.v; e.v = to; if (from === to) return; cancelAnimationFrame(e.f); const shown = e.now == null ? to : e.now; if (!live || from == null || calm.matches) { e.now = to; e.textContent = brief(to); return; }
    const t0 = performance.now(), run = (n) => { const u = Math.min(1, Math.max(0, n - t0) / 800); e.now = u < 1 ? Math.round((shown + (to - shown) * (1 - (1 - u) ** 3)) / 10) * 10 : to; e.textContent = brief(e.now); if (u < 1) e.f = requestAnimationFrame(run); }; e.f = requestAnimationFrame(run);
    sc.querySelectorAll(`.sco__d.is-${t}`).forEach((x) => x.remove()); const d = document.createElement("i"), up = to > from; d.className = `sco__d is-${t} ${up ? "is-up" : "is-down"}`; d.textContent = `${up ? "+" : "−"}${M(Math.abs(to - from))}`; sc.append(d); setTimeout(() => d.remove(), 1700);
    sc.classList.remove("is-flow"); void sc.offsetWidth; sc.classList.add("is-flow");
  }
  let sc = null, lead = null, of = null;
  function score(s) {
    if (!s.opt.team || s.phase === "end") { if (sc) sc.remove(); sc = null; return; }
    const sum = [0, 0]; G.standing(s).forEach(([t, v]) => { sum[t] = v; }); const [a, b] = sum, top = a === b ? null : a > b ? 0 : 1, sea = document.querySelector("#sea");
    if (!sc) { sc = document.createElement("div"); sc.className = "sco"; sc.setAttribute("role", "img"); sc.innerHTML = `<p><span></span></p><div class="sco__b"><b></b><b></b></div>`; sea.append(sc); }
        sc.querySelectorAll("b").forEach((e, t) => tally(e, t, sum[t], of === s.id)); sc.classList.toggle("is-near", a + b > 0 && Math.abs(a - b) < (a + b) * NEAR);
    if (of !== s.id) { of = s.id; lead = top; }
    sc.style.setProperty("--at", (a + b > 0 ? Math.min(94, Math.max(6, a / (a + b) * 100)) : 50).toFixed(1) + "%"); // 파랑이 차지하는 폭 = 두 팀 총자산 가운데 BLUE 의 비율(사용자 2027-01-01 「색이 차지하는 비율로 하면되지」 — 줄다리기로 되돌리지 말 것)
    const turn = top != null && lead != null && top !== lead; if (top != null) lead = top;
    if (turn) { sc.classList.remove("is-turn"); void sc.offsetWidth; sc.classList.add("is-turn"); clearTimeout(sc.t); sc.t = setTimeout(() => { if (sc) { sc.classList.remove("is-turn"); } }, 2600); }
    if (turn) sc.querySelector("span").textContent = `${name(top)} 역전!`; // 이름표는 역전한 순간에만 보임(team.css)
    sc.dataset.top = top == null ? "" : top; sc.setAttribute("aria-label", `팀 총자산 BLUE ${M(a)}, RED ${M(b)}`);
  }
  { const sea = document.querySelector("#sea"), cv = document.querySelector("#board"); cv.addEventListener("cm:zoom", (e) => { const sn = CM.stage && CM.stage.scene, on = sn && e.detail > 1.01, [x, y] = on ? sn.center() : [0, 0]; [["--u", on && sn.unit()], ["--mx", x], ["--my", y]].forEach(([k, v]) => (on ? sea.style.setProperty(k, v + "px") : sea.style.removeProperty(k))); }); } // 두 손가락으로 키우고 옮길 때도 판의 그 자리
  document.addEventListener("cm:plates", (e) => score(e.detail.s));

  /* ---------- 빠른 신호 ---------- */
  const SIGNALS = { fund: "지원 요청", guard: "방어 요청", buy: "여기 구매!", mono: "독점 노리자", danger: "위험해!", nice: "좋은 선택!" };
  let box = null;
  function signals(send) { // 단추 하나 → 누르면 여섯 개
    stop(); box = document.createElement("div"); box.className = "sig"; box.innerHTML = `<div class="sig__l" hidden>${Object.entries(SIGNALS).map(([k, t]) => `<button class="bt" data-sig="${k}">${t}</button>`).join("")}</div><button class="ib sig__b" aria-label="팀 신호" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11h-9l-4 4v-4H4z"/><path d="M12 8v3.500M12 13.500v.2" stroke-linecap="round"/></svg></button>`;
    const l = box.firstElementChild, b = box.lastElementChild, open = (v) => { l.hidden = !v; b.setAttribute("aria-expanded", v); };
    b.onclick = () => open(l.hidden); l.onclick = (e) => { const x = e.target.closest("[data-sig]"); if (!x) return; open(false); b.disabled = true; setTimeout(() => { b.disabled = false; }, 2000); send(x.dataset.sig); };
    document.querySelector("#hud").append(box);
  }
  function stop() { if (box) box.remove(); box = null; }
  function bubble(k, id) { const p = document.querySelector(`#plates [data-k="${k}"]`); if (!p || !SIGNALS[id]) return false; const r = p.getBoundingClientRect(), up = r.top > innerHeight / 2, el = document.createElement("div"); document.querySelectorAll(`.sb[data-k="${k}"]`).forEach((x) => x.remove()); el.className = "sb" + (up ? " is-up" : ""); el.dataset.k = k; el.textContent = SIGNALS[id]; el.style.left = Math.min(innerWidth - 150, Math.max(12, r.left + 20)) + "px"; el.style.top = (up ? r.top - 14 : r.bottom + 14) + "px"; document.body.append(el); setTimeout(() => el.remove(), 3200); return true; }
  CM.teamUI = { name, color, badge, side, aid, cover, debt, waiting, totals, SIGNALS, signals, stop, bubble };
})(globalThis);
