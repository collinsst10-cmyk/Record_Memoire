/**
 * CREW MARBLE — 용원 맵의 새 칸 창: 용원어시장(통발 · 갈매기) · 인형뽑기(움직이는 집게) · 문방구 뽑기(캡슐 셋)와 아이템 가방. 규칙은 yongwon.js, 숫자는 economy.js, 모양은 css/stall.css
 *   벼룩시장과 통발 자리는 판 위에서 고르므로 app.js 의 aim · place 를 같이 씀. 창은 모두 html 만 돌려주고 누르는 것은 app.js 가 받음(data-fish · data-gull · data-cap · data-use · data-item)
 */
(function (root) {
  const CM = root.CM, A = CM.assets, G = CM.engine, E = CM.economy, P = CM.places, M = (n) => CM.money(n), esc = CM.cards.esc, I = E.items, F = E.fish;
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ITEMS = {
    scooter: ["킥보드", `주사위 대신 1~${I.scooter}칸 가운데 원하는 만큼 가요`, "#2f9e8f", svg('<path d="M9 4h4l3.4 12"/><path d="M4.5 16.5h11"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="17.5" cy="18.5" r="2"/>')],
    umbrella: ["우산", "통행료를 한 번 막아요. 낼 때 쓸 수 있어요", "#3d7fd6", svg('<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v6.5a2.2 2.2 0 0 1-4.4 0M12 3V1.8"/>')],
    balloon: ["물풍선", `상대 한 명을 ${I.balloon}칸 뒤로 보내요`, "#5a8dee", svg('<path d="M12 3c4.4 3.6 7 7 7 10.4A7 7 0 0 1 5 13.4C5 10 7.6 6.6 12 3z"/><path d="M8.6 14a3.5 3.5 0 0 0 2.6 3"/>')],
    lock: ["자물쇠", `내 가게 하나를 ${I.rounds}라운드 동안 인수하지 못하게 해요`, "#c98a1b", svg('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2.5"/>')],
    horn: ["확성기", `내 가게 하나의 통행료를 ${I.rounds}라운드 동안 ${E.x2.rate}배로 올려요`, "#e0563f", svg('<path d="M4 10v4h3l9 4.500v-13L7 10z"/><path d="M19 9.500v5M8 14.500l1.2 5h2.6"/>')],
  };
  const name = (id) => ITEMS[id][0], icon = (id) => `<i class="im" style="--i:${ITEMS[id][2]}">${ITEMS[id][3]}</i>`;

  /* 어시장: 둘 중 하나 */
  function market(s) {
    const g = s.gull, mine = (s.traps || []).some((x) => x.o === s.turn), sum = F.gull.reduce((a, b) => a + b, 0);
    return `<article class="cs fs"><span class="clk"></span><header><small>용원어시장</small><h2>무엇을 할까요?</h2></header><div class="fs__c">
      <button data-fish="trap"><b>통발 놓기</b><strong>${M(F.trap)}</strong><span>아무 칸에나 몰래 놓아요. 상대가 멈추면 돈을 줘요</span>${mine ? "<em>먼저 놓은 통발은 거둬요</em>" : ""}</button>
      <button data-fish="gull"><b>갈매기 보내기</b><strong>${M(F.gull[0])}부터 ${M(F.gull[F.gull.length - 1])}까지</strong><span>상대 차례마다 돈을 물어 와요. ${F.gull.length}번이면 모두 ${M(sum)}</span>${g ? "<em>지금 있는 갈매기는 떠나요</em>" : ""}</button></div></article>`;
  }
  const person = (s, k, attr, sub) => `<button class="vt__p" ${attr}="${k}" style="--c:${A.SEATS[k].color}"><span class="vt__f">${A.face(k, s.players[k].char)}</span><b>${esc(s.players[k].name)}</b><small>${sub}</small></button>`;
  const gullTo = (s, q) => `<article class="cs vt"><span class="clk"></span><header><small>갈매기 보내기</small><h2>누구에게 보낼까요?</h2></header><div class="vt__c">${q.who.map((k) => person(s, k, "data-gull", `현금 ${M(s.players[k].cash)}`)).join("")}</div><button class="bt" data-fish="back">다시 고르기</button></article>`;

  /* 인형뽑기: 집게가 좌우로 오가고, 누르면 그 자리에서 내려감 */
  const C = E.claw, zone = (w, v, k) => `<i class="kw__z kw__z--${k}" style="--w:${w}%"></i>`;
  const claw = (q) => `<article class="cs kw"><span class="clk"></span><header><small>인형뽑기 · 한 번에 ${M(q.cost)}</small><h2>가운데에서 멈추면 큰 인형!</h2></header><div class="kw__b"><div class="kw__r"><div class="kw__a"><u></u>${svg('<path d="M12 1v6M7 8h10l3 6-3.5 7M17 8M7 8l-3 6 3.5 7M12 8v7"/>')}</div></div><div class="kw__f">${C.steps.slice().reverse().map(([w, v], k) => zone(w, v, C.steps.length - 1 - k)).join("")}</div></div><ul>${C.steps.map(([, v], k) => `<li class="kw__l--${k}">${M(v)}</li>`).join("")}</ul><div class="two"><button class="bt" data-m="pass">안 할래요</button><button class="bt bt--go" data-claw>지금 뽑기</button></div></article>`;
  function sweep(box, o) { // o = { done(어긋남 0~100), snd }
    const a = box.querySelector(".kw__a"), b = box.querySelector("[data-claw]"), t0 = performance.now(); let x = 0, over = false;
    const at = () => { const u = ((performance.now() - t0) / C.sweep) % 2; return u < 1 ? u : 2 - u; }; // 한쪽 끝에서 다른 끝까지 C.sweep 밀리초
    (function run() { if (over || !box.isConnected) return; x = at(); a.style.left = x * 100 + "%"; requestAnimationFrame(run); })();
    const stop = (e) => { if (over) return; e.preventDefault(); over = true; /* x = 화면에 마지막으로 그린 자리(본 그대로) */ b.disabled = true; box.querySelector("[data-m]").disabled = true; a.classList.add("is-down"); o.snd("press", .5); setTimeout(() => { if (box.isConnected) o.done(Math.round(Math.abs(x - .5) * 200)); }, 620); };
    b.addEventListener("pointerdown", stop); b.addEventListener("click", stop);
  }

  /* 문방구 뽑기: 캡슐 셋 */
  const capsule = (q) => `<article class="cs gp"><span class="clk"></span><header><small>${q.see ? "점술가에게는 속이 보여요" : "문방구 뽑기"}</small><h2>캡슐 하나를 골라요</h2></header><div class="gp__c">${[0, 1, 2].map((k) => `<button data-cap="${k}" aria-label="${k + 1}번 캡슐" style="--h:${["#e2574c", "#f2b632", "#3d7fd6"][k]}"><i class="gp__o">${q.see ? icon(q.see[k]) : ""}</i>${q.see ? `<b>${name(q.see[k])}</b>` : ""}</button>`).join("")}</div></article>`;
  // 얻은 아이템을 크게(책과 같은 자리)
  async function got(o) { // o = { id, who, color, ms }
    const D = document, b = D.createElement("div"); b.className = "tb"; b.style.setProperty("--c", o.color); b.innerHTML = `<div>${icon(o.id)}<p><small>${esc(o.who)}</small><b>${name(o.id)}</b><span>${ITEMS[o.id][1]}</span></p></div>`; D.body.append(b);
    await Promise.race([new Promise((r) => setTimeout(r, o.ms)), new Promise((r) => b.addEventListener("click", r, { once: true }))]); b.classList.add("is-out"); setTimeout(() => b.remove(), 220);
  }

  /* 아이템 가방: 주사위 옆 단추 → 쓰는 창 */
  const bag = (list) => `<div class="bag">${list.map((id) => `<button data-item="${id}" aria-label="${name(id)} 쓰기">${icon(id)}<b>${name(id)}</b></button>`).join("")}</div>`;
  function use(s, k, id) {
    const c = G.items.choices(s, k, id); let list = "";
    if (c && c.steps) list = `<div class="us__n">${Array.from({ length: c.steps }, (_, i) => { const t = (s.players[k].pos + i + 1) % G.N; return `<button data-use="${i + 1}"><b>${i + 1}</b><small>${esc(((p) => p.short || p.name)(G.place(t)))}</small></button>`; }).join("")}</div>`;
    else if (c && c.who) list = `<div class="vt__c">${c.who.map((x) => person(s, x, "data-use", `${esc(G.place(Math.max(0, s.players[x].pos - I.balloon)).name)}로`)).join("")}</div>`;
    else if (c && c.tiles) list = `<div class="us__t">${c.tiles.slice().sort((a, b) => G.due(s, b) - G.due(s, a)).map((t) => `<button data-use="${t}" style="--g:${P.GROUPS[G.place(t).group].color}"><b>${esc(G.place(t).name)}</b><small>통행료 ${M(G.due(s, t))}</small></button>`).join("")}</div>`;
    return `<article class="cs us" data-id="${id}"><span class="clk"></span><header>${icon(id)}<div><h2>${name(id)}</h2><small>${ITEMS[id][1]}</small></div></header>${list || `<p>${id === "umbrella" ? "통행료를 낼 때 쓰기 단추가 나와요." : "지금은 쓸 곳이 없어요."}</p>`}<button class="bt" data-x>닫기</button></article>`;
  }
  const make = (id, v) => ({ k: "item", id, ...(id === "scooter" ? { n: v } : id === "balloon" ? { to: v } : { t: v }) });
  CM.stall = { ITEMS, name, icon, market, gullTo, claw, sweep, capsule, got, bag, use, make };
})(globalThis);
