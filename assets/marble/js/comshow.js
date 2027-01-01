/**
 * CREW MARBLE — 컴퓨터 차례를 사람처럼(사용자 「컴퓨터들도 일반 플레이어처럼 플레이하는 모습이 연출되면 좋겠는데」 2026-12-26)
 *   ready 말 위에 이름 · 카메라는 app.js 의 chase  →  roll 주사위 단추를 꾹 눌렀다 놓음  →  think 살지 고민하다 하나를 누름
 * 이미 정해진 기록(log)을 보고 흉내만 냄: 판단(bot.js) · 확률은 그대로라 한 기기 · 온라인이 같은 모습. 시간은 tempo.js 의 com…, 판을 누르면 넘어감
 */
(function (root) {
  const CM = root.CM, G = CM.engine, A = CM.assets, E = CM.economy, M = CM.money, esc = CM.cards.esc, mid = document.getElementById("mid");
  const DOTS = `<span class="cw__d">${[0, 1, 2].map((i) => `<i style="--i:${i}"></i>`).join("")}</span>`;
  const who = (p, k, t = "") => `<div class="cw" style="--c:${A.SEATS[k].color}"><span class="cw__f">${A.face(k, p.char)}</span><b>${esc(p.name)}</b>${t}</div>`;
  const put = (cls, h) => { mid.className = cls; mid.innerHTML = h; return mid.firstElementChild; };
  const drop = (el) => { if (el && el.isConnected) { mid.innerHTML = ""; mid.className = ""; } };

  /* 주사위: o = { sleep, snd, T: 박자표 }. 놓는 자리 = 컴퓨터가 고른 목표(e.aim), 목표가 없으면 톡 */
  async function roll(s, e, o) {
    const p = s.players[e.p], T = o.T, box = put("is-com", `<div class="cm">${who(p, e.p)}${CM.rulesUI.gaugeHtml(A.SEATS[e.p].color)}</div>`), g = box.querySelector(".gg"), b = g.querySelector(".roll"); b.tabIndex = -1; b.disabled = true;
    await o.sleep(T.comReady); g.classList.add("is-hold"); o.snd("press", .45);
    if (e.aim == null) await o.sleep(160);
    else { // 막대는 0 → 끝 → 0 을 오감. 낮은 목표는 한 번 올라갔다 내려올 때 놓아 누르는 시간이 너무 짧지 않게
      const v = (e.aim - 1.5) / 11, w = v < .55 ? 2 - v : v, t0 = performance.now(); let on = true, last = 0;
      const wait = o.sleep(T.comHold * w).then(() => { on = false; last = performance.now() - t0; }), all = T.comHold * w / o.rate();
      (function paint() { if (!on || !g.isConnected) return; const u = Math.min(1, (performance.now() - t0) / all) * w; g.style.setProperty("--p", (u < 1 ? u : 2 - u).toFixed(3)); requestAnimationFrame(paint); })();
      await wait; g.style.setProperty("--p", v.toFixed(3));
    }
    g.classList.remove("is-hold"); g.classList.add("is-let"); o.snd("release", .5); await o.sleep(T.comLet); drop(box);
  }

  // 이 기록이 「고르고 난 결과」면 고를 것들을, 아니면 null
  function asked(s, e) {
    const k = e.k === "pass" ? e.what : e.k, t = e.t != null ? e.t : s.players[e.p].pos, own = s.own[t], yes = e.k !== "pass"; if (!["buy", "build", "acquire"].includes(k)) return null;
    if (k === "acquire") { if (!own) return null; const c = yes ? e.amt : G.takeCost(s, t, e.p); return c > s.players[e.p].cash ? null : { t, q: "인수할까?", list: ["지나가기", `인수 ${M(c)}`], hit: yes ? 1 : 0 }; }
    if (k === "build") return { t, q: own && own.o !== e.p ? "팀원 도시에 지어 줄까?" : "더 지을까?", list: ["그대로 두기", yes ? E.step("levels")[e.lv] : "건물 짓기"], hit: yes ? 1 : 0 };
    const city = G.place(t).type === "city", base = city ? E.step("levels")[0] : "사기"; return { t, q: "살까?", list: ["지나가기", base].concat(yes && e.lv ? [E.step("levels")[e.lv]] : []), hit: yes ? (e.lv ? 2 : 1) : 0 };
  }
  const has = (s, e) => !!asked(s, e);
  /* 고민: 그 도시 카드와 고를 것들. 눈길(is-look)이 다른 것을 한 번 보고 온 뒤 고른 것을 누름 */
  async function think(s, e, o) {
    const q = asked(s, e), p = s.players[e.p], id = G.idOf(q.t), T = o.T, img = A.card(id) || A.mini(id).src, other = q.hit === 0 ? 1 : q.hit - 1;
    const box = put("is-com", `<div class="cm">${who(p, e.p, DOTS)}<div class="ct"><img src="${img}" alt=""><div><small>${esc(G.place(q.t).name)}</small><h3>${q.q}</h3><p>${q.list.map((x) => `<span>${esc(x)}</span>`).join("")}</p></div></div></div>`), b = box.querySelectorAll(".ct span"), look = (i) => b.forEach((x, k) => x.classList.toggle("is-look", k === i));
    const [dx, dy] = o.side(q.t); box.style.translate = `calc(var(--u) * ${dx}) calc(var(--u) * ${dy})`; // 말이 선 칸을 가리지 않게 반대쪽으로
    await o.sleep(T.comThink * .36); look(other); o.snd("tick", .3); await o.sleep(T.comThink * .34); look(q.hit); o.snd("tick", .3); await o.sleep(T.comThink * .3);
    b[q.hit].classList.add("is-hit"); box.classList.add("is-done"); o.snd("tap", .45); await o.sleep(T.comPick); drop(box);
  }

  /* 온라인에서 컴퓨터가 먼저면 첫 판이 이미 여러 수 지난 모습으로 옴 → 시작 모습으로 되돌려 처음부터 보여 줌(START 에서 다 같이 출발) */
  function opening(s) {
    const n = s.players.length, D = JSON.parse(JSON.stringify(s)), b = s.log[0], cash = G.purse(n).startCash;
    D.players.forEach((p) => Object.assign(p, { cash, pos: 0, laps: 0, alive: true, rest: 0, fly: false, card: null, away: 0 }, s.opt.team ? { aids: E.team.aidUses } : {}));
    return Object.assign(D, { own: {}, visits: {}, x2: {}, oly: [], cuts: [], pot: 0, last: false, round: 1, turn: b.first, phase: "roll", pend: null, win: null, hot: Object.assign({}, s.hot, { t: b.hot }) });
  }
  const isOpening = (s, now) => s.log.length > 0 && s.log[0].k === "begin" && s.round <= 2 && now - s.at < 40000; // 하던 판에 다시 들어온 것은 지금 모습 그대로

  CM.comShow = { who, DOTS, roll, think, has, opening, isOpening };
})(globalThis);
