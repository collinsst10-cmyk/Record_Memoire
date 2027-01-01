/**
 * CREW MARBLE — 우주맵(태양계 탐험)의 화면: 안개 문지르기 · 발견한 사실 · 새총(중력 도움) · 보이저 신호 · 퀴즈 · 운석. 규칙은 space.js, 모양은 css/space.css
 *   KINDS 여기서 창을 여는 물음(app.js 의 choose) · ask(q, o) · events(도구) → app.js 의 EV 에 합쳐짐 · line 땅 카드의 사실 한 줄 · reason 이용료를 낼 때의 까닭
 */
(function (root) {
  const CM = root.CM, SP = CM.space, G = CM.engine, P = CM.places, E = CM.economy, A = CM.assets, esc = CM.cards.esc, M = (n) => CM.money(n), N = () => E.space || {}, D1 = document, el = (h) => { const d = D1.createElement("div"); d.innerHTML = h; return d.firstElementChild; };
  const ICON = { storm: "M4 9h10a3 3 0 1 0-3-3M4 13h14a3 3 0 1 1-3 3M4 17h7a2.5 2.5 0 1 1-2.5 2.5", heat: "M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z", pull: "M5 4v7a7 7 0 0 0 14 0V4h-4v7a3 3 0 0 1-6 0V4zM5 8h4M15 8h4", ice: "M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9 4l3 3 3-3M9 20l3-3 3 3", find: "M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7l-5.3 2.9 1.1-6L3.4 9.4l6-.8z" };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`, word = (k) => (k === "find" ? `상금 ${M(N().find)}` : SP.POWERS[k][1]);
  const power = (k, small) => `<p class="sp__p is-${k}">${svg(k)}<b>${SP.POWERS[k][0]}</b>${small ? "" : `<span>${word(k)}</span>`}</p>`;
  const ABOUT = { scope: "멀리 있는 천체 발견하기", swing: "세기만큼 바로 날아가기", voyager: "두 차례 뒤에 답장이 와요", quiz: "가장 먼저 맞히면 상금", meteor: "건물이 한 단계 무너져요" }, DOING = { find: "안개를 걷는 중", scope: "망원경 보는 중", meteor: "운석 조준 중", swing: "새총을 당기는 중", signal: "신호 고르는 중" };
  // 땅 카드에 적는 한 줄. 아직이면 안개
  function line(s, i) { if (!s.facts || !SP.FACTS[G.idOf(i)]) return ""; const f = G.sky.card(s, i); return f ? `<p class="sp__l is-${f.k}">${svg(f.k)}<span>${esc(f.text)}${f.k === "find" ? "" : `<b>${SP.POWERS[f.k][1]}</b>`}</span></p>` : `<p class="sp__l is-fog">${svg("find")}<span>아직 안개에 싸여 있어요. 도착하면 발견해요</span></p>`; }
  // 이용료를 낼 때: 왜 이만큼인지 과학 사실과 함께 한 줄(가운데 아래에 잠깐)
  function reason(s, i) {
    const f = s.facts && G.sky.card(s, i); if (!f || f.k === "find") return; D1.querySelectorAll(".sp-why").forEach((x) => x.remove());
    const e = el(`<div class="sp-why is-${f.k}${i < 6 || i > G.N - 6 ? " is-top" : ""}" role="status">${svg(f.k)}<p><b>${esc(G.place(i).name)}</b> ${esc(f.text)}<small>${SP.POWERS[f.k][2]}${f.k === "storm" || f.k === "heat" ? `, 이용료 ${N().rate}배` : ""}</small></p></div>`); D1.body.append(e); setTimeout(() => e.classList.add("is-out"), 2900); setTimeout(() => e.remove(), 3200);
  }

  /* ---------- 내가 고르는 창 ---------- */
  const KINDS = { find: 1, swing: 1, signal: 1 };
  function ask(q, o) {
    if (q.k === "find") {
      const p = G.place(q.t); o.open(`<article class="cs sp"><span class="clk"></span><header><small>${esc(p.mark)}</small><h2>안개를 문질러 봐요!</h2></header><div class="sp__s" role="button" tabindex="0" aria-label="안개 걷기"><img src="${A.card(G.idOf(q.t))}" alt=""><canvas></canvas><em>손가락으로 쓱쓱</em></div></article>`, "is-odd");
      const box = o.layer.querySelector(".sp__s"); return rub(box, () => { if (o.still("find")) o.act({ k: "find" }); }, o.snd);
    }
    if (q.k === "swing") {
      const [lo, hi] = N().swing; o.open(`<article class="cs sp sw"><span class="clk"></span><header><small>중력 도움</small><h2>꾹 눌렀다가 놓아요!</h2></header><div class="sw__s" role="button" tabindex="0" aria-label="누르고 있다가 놓기"><div class="sw__r">${Array.from({ length: hi - lo + 1 }, (_, i) => `<i style="--k:${i / (hi - lo)}">${lo + i}</i>`).join("")}<u></u></div><b>?</b><small>놓은 숫자만큼 바로 날아가요</small></div></article>`, "is-odd");
      return pull(o.layer.querySelector(".sw__s"), lo, hi, (n) => { if (o.still("swing")) o.act({ k: "swing", n }); }, o.snd);
    }
    const W = { cash: [`돈 ${M(N().mail.cash)}`, "가장 든든한 답장"], build: ["내 땅 짓기", "한 곳을 공짜로 한 단계"], box: ["우주 상자", "캡슐 하나"] };
    o.open(`<article class="cs sp pg"><span class="clk"></span><header><small>보이저 1호 · 내 차례가 두 번 오면 도착</small><h2>어떤 답장을 받을까요?</h2></header><div class="pg__c sg__c">${q.see.map((k) => `<button type="button" data-w="${k}"><b>${W[k][0]}</b><span>${W[k][1]}</span></button>`).join("")}</div><p class="sp__w">빛으로도 가는 데 하루, 오는 데 하루가 걸려요</p></article>`, "is-odd");
    o.layer.querySelectorAll("[data-w]").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); if (o.still("signal")) o.act({ k: "signal", what: b.dataset.w }); }; });
  }
  // 안개 문지르기: 절반 넘게 걷히면 끝. 톡 누르기만 해도 그 둘레가 걷힘
  function rub(box, done, snd) {
    const cv = box.querySelector("canvas"), q = cv.getContext("2d"), w = (cv.width = box.clientWidth), h = (cv.height = box.clientHeight), g = q.createLinearGradient(0, 0, w, h); let over = false, last = null, n = 0; g.addColorStop(0, "#565aa8"); g.addColorStop(1, "#2b2c63"); q.fillStyle = g; q.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = Math.random() * w, y = Math.random() * h, r = h * (.16 + Math.random() * .2), c = q.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, "rgba(222,228,255,.5)"); c.addColorStop(1, "rgba(222,228,255,0)"); q.fillStyle = c; q.fillRect(x - r, y - r, r * 2, r * 2); }
    q.globalCompositeOperation = "destination-out"; q.lineCap = "round"; q.lineWidth = h * .46; const COL = 12, ROW = 6, seen = new Set();
    const wipe = (x, y) => { if (over) return; q.beginPath(); q.moveTo(...(last || [x - .1, y])); q.lineTo(x, y); q.stroke(); const a = last || [x, y]; last = [x, y]; for (let u = 0; u <= 1; u += .1) { const X = a[0] + (x - a[0]) * u, Y = a[1] + (y - a[1]) * u; for (let i = 0; i < COL; i++) for (let j = 0; j < ROW; j++) if (Math.hypot((i + .5) / COL * w - X, (j + .5) / ROW * h - Y) < h * .23) seen.add(i * ROW + j); } box.classList.add("is-go"); if (++n % 7 === 1) snd("fly", .18, 1.5); if (seen.size >= COL * ROW * .5) end(); };
    const end = () => { if (over) return; over = true; box.classList.add("is-clear"); snd("good", .5); setTimeout(() => box.isConnected && done(), 420); }, at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; }; let down = false;
    box.addEventListener("pointerdown", (e) => { e.preventDefault(); down = true; last = null; try { box.setPointerCapture(e.pointerId); } catch (x) {} wipe(...at(e)); }); box.addEventListener("pointermove", (e) => { if (down || e.pointerType === "mouse") wipe(...at(e)); }); ["pointerup", "pointercancel"].forEach((k) => box.addEventListener(k, () => { down = false; last = null; })); box.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); end(); } });
  }
  // 새총: 누르고 있는 동안 세기가 오르내리고, 놓은 순간의 칸 수로 날아감
  function pull(box, lo, hi, done, snd) {
    const needle = box.querySelector("u"), num = box.querySelector("b"); let t0 = 0, n = lo, over = false; const SWEEP = 620, step = () => { if (!t0 || over || !box.isConnected) return; const t = (performance.now() - t0) / SWEEP, v = t % 2 < 1 ? t % 2 : 2 - t % 2, k = Math.round(v * (hi - lo)); needle.style.setProperty("--k", v); if (lo + k !== n) { n = lo + k; num.textContent = n; snd("tick", .16, .8 + k * .05); } requestAnimationFrame(step); };
    const hold = (e) => { e.preventDefault(); if (over || t0) return; try { box.setPointerCapture(e.pointerId); } catch (x) {} t0 = performance.now(); num.textContent = n; box.classList.add("is-on"); snd("press", .4); step(); }, go = () => { if (!t0 || over) return; if (performance.now() - t0 < 180) { t0 = 0; box.classList.remove("is-on"); num.textContent = "?"; return; } /* 톡 누른 것은 세지 않음 */ over = true; box.classList.add("is-shot"); snd("fly", .7); setTimeout(() => box.isConnected && done(n), 520); };
    box.addEventListener("pointerdown", hold); box.addEventListener("pointerup", go); box.addEventListener("pointercancel", go); box.addEventListener("contextmenu", (e) => e.preventDefault()); box.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) hold(e); }); box.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") go(); });
  }
  // 퀴즈: 문제를 읽고 둘 가운데 하나. 값 = 걸린 시간(ms), 틀리면 0
  if (CM.play) CM.play.RUN.quiz = (s, o) => {
    const q = o.quiz, t0 = performance.now(), MAX = CM.games.GAMES.quiz.max; let over = false; s.stage.innerHTML = `<div class="qz"><p>${esc(q.q)}</p><div>${q.a.map((t, k) => `<button type="button" data-k="${k}">${esc(t)}</button>`).join("")}</div><u><i style="animation-duration:${MAX}ms"></i></u></div>`;
    const end = (k) => { if (over || !s.box.isConnected) return; over = true; const ok = k === q.ok, ms = Math.round(performance.now() - t0), box = s.stage.querySelector(".qz"); box.classList.add(ok ? "is-ok" : "is-no"); box.querySelectorAll("button").forEach((b) => b.classList.add(+b.dataset.k === q.ok ? "is-right" : +b.dataset.k === k ? "is-wrong" : "is-rest")); box.querySelector("u").outerHTML = `<small>${ok ? "맞았어요! " : k == null ? "시간이 다 됐어요. " : "아쉬워요. "}${esc(q.why)}</small>`; o.snd(ok ? "good" : "nope", .6); setTimeout(() => o.end(ok ? Math.max(1, Math.min(MAX, ms)) : 0), 1900); };
    s.stage.querySelectorAll("button").forEach((b) => b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); end(+b.dataset.k); })); s.stage.querySelectorAll("button").forEach((b) => b.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.stopPropagation(); end(+b.dataset.k); } })); setTimeout(() => end(null), MAX); return () => {};
  };

  /* ---------- 일어난 일 ---------- */
  function events(o) {
    const { E, M, snd, note, shout, stamp, cash, sleep, pname, name } = o, xy = (i) => o.scene().tileXY(i), me = (k) => o.own(k);
    const tap = (ms) => new Promise((ok) => { const t = setTimeout(end, ms); function end() { clearTimeout(t); o.layer.removeEventListener("click", end, true); ok(); } setTimeout(() => o.layer.addEventListener("click", end, true), 350); }); // 읽는 동안 기다리고, 누르면 넘어감
    return {
      async find(e) { // 발견: 사실 한 줄이 크게, 이어서 힘
        const D = o.D(); (D.facts = D.facts || {})[e.t] = e.c; const id = G.idOf(e.t), f = SP.FACTS[id][e.c]; snd("good", .6); note(e.p, `${esc(pname(e.t))} 발견 · ${esc(f[0])}`); o.scene().redraw(D); const by = e.rock ? "운석이 안개를 걷었어요" : e.far ? "우주 망원경으로 발견!" : `${esc(name(e.p))}의 발견!`;
        o.open(`<article class="cs sp is-fact is-${e.pw}" data-t="${e.t}"><div class="sp__i"><img src="${A.card(id)}" alt=""></div><div class="sp__t"><small>${by}</small><h2>${esc(pname(e.t))}</h2><p class="sp__f">${esc(f[0])}</p>${e.rock && e.pw === "find" ? "" : power(e.pw)}${me(e.p) ? `<button class="bt bt--go" type="button">좋아요</button>` : ""}</div></article>`, "is-odd is-fact");
        if (e.amt) { setTimeout(() => snd("coin", .5), 700); } await (me(e.p) ? tap(9000) : o.short() ? sleep(1300) : Promise.race([sleep(3600), tap(2600)])); o.shut(); const [x, y] = xy(e.t); o.scene().burst(x, y, "#cfd6ff", 22); o.scene().press(e.t); if (e.amt) { await o.scene().coins(x, y, ...o.plateXY(e.p), 8); cash(e.p, e.amt, "새 발견"); } o.plates();
      },
      async scope(e) { snd("fly", .5); note(e.p, `우주 망원경 · ${esc(pname(e.t))}`); o.scene().focus(e.t); await shout("찾았다!", { sub: `${esc(pname(e.t))}`, ms: 900 }); o.scene().focus(null); },
      async sky(e) { note(e.p, `모두 발견됨 · ${M(e.amt)}`); snd("good", .5); const c = shout("모두 발견했어요!", { sub: `관측 상금 ${M(e.amt)}`, ms: 1300 }); await o.scene().coins(...o.scene().tokenXY(e.p), ...o.plateXY(e.p), 8); cash(e.p, e.amt, "관측 상금"); await c; },
      async drag(e) { const f = G.sky.card(o.D(), e.t); snd("wind", .6); note(e.p, `${esc(pname(e.t))}의 센 중력에 끌려감`); const c = shout("센 중력!", { sub: `${esc(pname(e.t))}에 끌려가요${f ? " · " + esc(f.text) : ""}`, ms: 1800 }); await sleep(500); o.D().players[e.p].pos = e.t; await o.scene().slide(e.p, e.t); snd("hop", .6); o.shake(5); o.scene().press(e.t); await c; },
      async chill(e) { o.D().players[e.p].web = 2; o.plates(); const [x, y] = o.scene().tokenXY(e.p); snd("zap", .4, 1.3); o.scene().burst(x, y, "#bfefff", 24); note(e.p, `${esc(pname(e.t))} 얼음길 · 다음은 주사위 하나`); stamp(e.p, "꽁꽁! 다음은 주사위 하나", "star", "blue"); await sleep(900); },
      async sun(e) { if (!e.amt) { note(e.p, "햇빛을 받을 땅이 아직 없음"); stamp(e.p, "햇빛 받을 땅이 없어요", "home", "blue"); return sleep(800); } const [x, y] = xy(0), D = o.D(), mine = G.tilesOf(D, e.p); snd("gold", .5); o.scene().burst(x, y, "#ffd54a", 30); o.scene().glow(mine); note(e.p, `햇빛 에너지 · 땅 ${e.n}곳 ${M(e.amt)}`); mine.forEach((i, k) => { const [a, b] = xy(i); o.scene().float(a, b - o.scene().unit() * .5, "+" + M(E.space.sun[G.TILES[i].side]), "#b86a00", k * 90); }); const c = shout("햇빛 에너지!", { sub: `태양에 가까운 땅일수록 많이 · 땅 ${e.n}곳 ${M(e.amt)}`, ms: 2000 }); await sleep(500); await o.scene().coins(x, y, ...o.plateXY(e.p), 14); cash(e.p, e.amt, "햇빛 에너지"); snd("coin", .5); await c; },
      async swing(e) { const [x, y] = o.scene().tokenXY(e.p); snd("fly", .7); o.scene().burst(x, y, "#9fd0ff", 24); note(e.p, `중력 도움 · ${e.n}칸 날아감`); await shout(`${e.n}칸 슝!`, { sub: "행성 곁을 스치며 더 빨리", ms: 1000 }); },
      async signal(e) { const w = { cash: `돈 ${M(E.space.mail.cash)}`, build: "내 땅 짓기", box: "우주 상자" }[e.what], D = o.D(), p = D.players[e.p]; p.mail = (p.mail || []).concat({ k: e.what, left: e.left }); o.plates(); snd("zap", .4, .8); note(e.p, `보이저 1호에 신호 · ${w}`); await shout("신호 발사!", { sub: `${w} · 두 차례 뒤에 답장`, ms: 1500 }); },
      async reply(e) { const D = o.D(), p = D.players[e.p], w = { cash: "돈", build: "내 땅 짓기", box: "우주 상자" }[e.what]; if (p.mail) { p.mail.splice(Math.max(0, p.mail.findIndex((m) => m.k === e.what && m.left <= 0)), 1); if (!p.mail.length) delete p.mail; } o.plates(); snd("alert", .5); note(e.p, `보이저 1호의 답장 · ${e.amt ? M(e.amt) : w}`); const c = shout("답장 도착!", { sub: e.amt && e.what === "build" ? `지을 땅이 없어 ${M(e.amt)}` : e.amt ? M(e.amt) : w, ms: 1500 }); if (e.amt) { await o.scene().coins(...xy(G.N * 3 / 4), ...o.plateXY(e.p), 12); cash(e.p, e.amt, "보이저 답장"); snd("coin", .45); } await c; },
      async meteor(e) { // 불붙은 돌이 비스듬히 떨어짐
        const D = o.D(), [x, y] = xy(e.t), r = D1.createElement("div"), u = o.scene().unit(); note(e.p, `운석 · ${esc(pname(e.t))}${e.hit ? " 한 단계 무너짐" : ""}`); r.className = "sp-rock"; r.style.cssText = `left:${x}px;top:${y}px;--s:${Math.max(30, u)}px`; D1.body.append(r); snd("fly", .6, .8); await r.animate([{ transform: "translate(60vw,-90vh) scale(1.5)", opacity: 1 }, { transform: "translate(0,0) scale(1)", opacity: 1 }], { duration: 760 / o.rate(), easing: "cubic-bezier(.5,0,.9,.6)" }).finished.catch(() => {}); r.remove(); snd("slam", .8); o.shake(11); o.scene().burst(x, y, "#ffb02e", 34); o.scene().burst(x, y, "#8a8f9e", 22); o.scene().press(e.t);
        if (e.hit) { D.own[e.t].lv = e.lv; o.scene().fell(e.t); o.scene().redraw(D); o.plates(); return shout("쾅!", { sub: `${esc(name(e.to))}의 ${esc(pname(e.t))} 한 단계 무너졌어요`, ms: 1500 }); } await shout(e.safe ? "끄떡없어요!" : "쾅!", { sub: e.safe ? `${esc(pname(e.t))} 랜드마크는 안전해요` : e.fog ? `${esc(pname(e.t))}의 안개가 걷혀요` : `${esc(pname(e.t))}에 떨어졌어요`, ms: 1100 });
      },
      async quizEnd(e, html) { o.open(html(), "is-odd"); snd(e.won == null ? "bad" : me(e.won) ? "win" : "good", .5); note(e.won == null ? e.p : e.won, e.won == null ? "퀴즈 · 맞힌 사람 없음" : `퀴즈 · 가장 먼저 맞혀 ${M(e.amt)}`); await sleep(3000); o.shut(); if (e.won != null) { await o.scene().coins(...xy(e.t != null ? e.t : o.D().players[e.p].pos), ...o.plateXY(e.won), 10); cash(e.won, e.amt, "퀴즈 상금"); snd("coin", .5); } },
    };
  }
  CM.spaceUI = { KINDS, ABOUT, DOING, ask, line, reason, events, power };
})(globalThis);
