/**
 * CREW MARBLE — 상대 화면 같이 보기(온라인): 고르는 과정을 서로 보여 줌(사용자 「상대방 화면도 볼수있게해줘 예를들어 주사위 누르는거랑 마카오 화면이랑」 2026-12-31)
 *   보내기 tell(값)  지금 고르는 사람의 화면 한 줄. 마지막 것 하나만 남고, 이어서 바뀌면 GAP 마다 한 번(손대지 않으면 보내지 않음)
 *     주사위 h 누름 · x 단추 밖 · t 톡 · u0.53 놓은 자리 | 마카오 b500 판돈 · d 도전 · p기록번호.퍼센트 덮개 | 땅 l2 단계 | 칸 c12 · c12.5(내 도시와 바꾸기) · m5 · n 다시 | 팔 땅 s1.2.3 | 헬스 404 g27 누른 횟수
 *   보기 gauge · card  화면 조각. 돌려주는 put(값, 때)로 고쳐 그림. 칸 고르기는 app.js 의 peer, 마카오는 macau.js 의 watch
 * 판정 · 확률 · 게임 상태와 상관없고 서버 함수를 부르지 않음(net.js 의 show → marble/live/{방}/{사람}). 상대가 옛 화면이거나 끊겨도 게임은 그대로
 * 보내지 않는 것: 다 함께 고르는 홀짝 · 방어카드를 쓸지 · 점술가의 두 장 · 팀원에게 묻는 창 — 미리 보이면 불공평하거나 김이 빠짐
 */
(function (root) {
  const CM = root.CM, G = CM.engine, A = CM.assets, E = CM.economy, M = CM.money, U = CM.rulesUI, CS = CM.comShow, esc = CM.cards.esc, GAP = 160;
  let net = null, box = {}, view = null, last = 0, tm = 0;

  function tell(v) { if (!net || !net.show) return; clearTimeout(tm); const go = () => { last = Date.now(); net.show(v); }, rest = last + GAP - Date.now(); if (rest > 0) tm = setTimeout(go, rest); else go(); }
  // x = { r 판 번호, v 값, at 보낸 때 }
  function got(k, x) { box[k] = Object.assign({ got: performance.now() }, x); if (view && view.k === k && view.r === x.r) view.put(x.v, x.at); }
  // 새로 그린 화면을 지금 모습으로 맞추고, 바뀔 때마다 고침. end(기록) = 고른 것이 정해졌을 때 한 번
  function see(k, r, put, end) { view = { k, r, put, end }; const x = box[k]; if (x && x.r === r) put(x.v, x.at); }
  async function done(e) { const v = view; view = null; if (v && v.end && e && e.p === v.k) await v.end(e); }
  const lid = (k, n) => { const x = box[k], m = x && /^p(\d+)\.(\d+)$/.exec(x.v); return m && +m[1] === n ? { p: m[2] / 100, got: x.got } : null; };

  /* 주사위: 누르는 동안 막대가 같은 빠르기로 오르내림(누른 때를 받아 맞춤) */
  function gauge(s, k, mid, o) {
    mid.className = "is-com"; mid.innerHTML = `<div class="cm">${CS.who(s.players[k], k)}${U.gaugeHtml(A.SEATS[k].color)}<span class="clk"></span></div>`;
    const g = mid.querySelector(".gg"), b = g.querySelector(".roll"); let on = 0; b.disabled = true; b.tabIndex = -1; b.setAttribute("aria-label", `${s.players[k].name} 차례`);
    const cls = (c) => ["is-hold", "is-away", "is-let"].forEach((x) => g.classList.toggle(x, x === c));
    return (v, at) => {
      const id = ++on; if (v === "h") {
        if (o.now() - at > 30000) return; /* 끊겼을 때 남은 것 */ cls("is-hold"); o.snd("press", .4);
        (function paint() { if (id !== on || !g.isConnected) return; g.style.setProperty("--p", U.sweep(Math.max(0, o.now() - at)).toFixed(3)); requestAnimationFrame(paint); })();
      } else if (v === "x") { cls("is-away"); g.style.removeProperty("--p"); }
      else if (v === "t" || v[0] === "u") { cls("is-let"); if (v !== "t") g.style.setProperty("--p", v.slice(1)); o.snd("release", .45); }
    };
  }

  /* 살지 · 지을지 · 인수할지: 도시 카드와 고를 것들(컴퓨터가 고민하는 카드와 같은 모양). 지금 고른 단계가 밝음 */
  function card(s, q, mid, o) {
    const k = s.turn, p = s.players[k], id = G.idOf(q.t), city = G.place(q.t).type === "city", can = q.lv ? q.lv.filter((x) => p.cash >= x.cost) : [], pick = q.k === "build" ? can[can.length - 1] : can[0];
    const list = q.k === "acquire" ? [["pass", "지나가기"], q.can && ["yes", `인수 ${M(q.cost)}`], q.canLess && ["yes", `쿠폰 ${M(q.less)}`]].filter(Boolean) : [["pass", q.k === "build" ? "그대로 두기" : "지나가기"], ...(can.length ? can : q.lv.slice(0, 1)).map((x) => [x.lv, city ? E.step("levels")[x.lv] : "사기"])];
    mid.className = "is-com"; mid.innerHTML = `<div class="cm">${CS.who(p, k, CS.DOTS)}<div class="ct"><img src="${CM.casefile.on() ? CM.casefile.thumb(id) : A.card(id) || A.mini(id).src}" alt=""><div><small>${esc(G.place(q.t).name)}</small><h3>${{ buy: "살까?", build: q.mate == null ? "더 지을까?" : "팀원 도시에 지어 줄까?", acquire: "인수할까?" }[q.k]}</h3><p>${list.map(([v, t]) => `<span data-v="${v}">${esc(t)}</span>`).join("")}</p></div></div><span class="clk"></span></div>`;
    const el = mid.firstElementChild, all = [...el.querySelectorAll(".ct span")], look = (v) => all.forEach((x) => x.classList.toggle("is-look", x.dataset.v === String(v))), [dx, dy] = o.side(q.t); el.style.translate = `calc(var(--u) * ${dx}) calc(var(--u) * ${dy})`; if (pick && can.length > 1) look(pick.lv);
    return { put: (v) => { if (v[0] === "l") { look(v.slice(1)); o.snd("tick", .3); } }, end: async (e) => {
      if (!el.isConnected || !["pass", q.k].includes(e.k)) return; const v = e.k === "pass" ? "pass" : q.k === "acquire" ? "yes" : String(e.lv || 0), hit = q.k === "acquire" && e.k !== "pass" && e.amt === q.less ? all[all.length - 1] : all.find((x) => x.dataset.v === v); if (!hit) return;
      look(null); hit.classList.add("is-hit"); el.classList.add("is-done"); o.snd("tap", .45); await o.sleep(o.T.comPick); } };
  }

  CM.live = { tell, got, see, done, lid, gauge, card, stop() { view = null; }, start(n) { if (net === n) return; net = n; view = null; clearTimeout(tm); if (!n) box = {}; } };
})(globalThis);
