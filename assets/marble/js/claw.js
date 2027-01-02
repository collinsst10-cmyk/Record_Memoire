/**
 * CREW MARBLE — 용원 인형뽑기 기계. 할지 말지만 고르고 단추를 한 번 누르면, 집게가 룰렛처럼 지나가다 하나에 멈추고 확률로 뽑힘(사용자 2027-01-02 「마카오처럼 할지말지 정하고 하면 버튼을 누르는걸로 하자. 대신에 간단하지만 좀 재밌게」)
 *   html(q, o) 창 · open(box, q, o) 움직이기 → { put(값) 상대 화면 같이 보기(d = 단추를 누름), play(기록) 결과대로 집어 올림 }. o = { snd, mine 내가 뽑는지, name 보는 사람의 이름, tell, drop() 단추를 누름 }
 *   어느 인형에 걸리고 뽑혔는지는 규칙(yongwon.js)이 정하고 여기는 보여 주기만 함: 지나가다 멈춤 → 집음 → 흔들흔들 → 출구로 옮겨 떨어뜨림 · 놓침 · 떨어질 뻔하다 출구로 쏙(near) · 옆 인형도 매달림(two)
 *   숫자(상금 · 확률)는 economy.js 의 claw, 모양은 css/stall.css 의 .kw
 */
(function (root) {
  const CM = root.CM, M = CM.money, SL = CM.stall, I = CM.engine.items, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u), out = (u) => 1 - Math.pow(1 - u, 2.6), mix = (a, b, u) => a + (b - a) * u, buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
  const EXIT = 112, at = (i, n) => (i + .5) / n * 100; // EXIT 출구의 자리(인형 줄의 폭 100 에서) · at 인형의 자리
  const src = (d) => (d[0] === "cap" ? SL.orb(d[1]) : SL.pic(SL.DOLL(d[0]))), rackOf = (q) => (q.dolls || []).filter((d) => I.clawOf().dolls[d[0]]);
  function html(q, o = {}) {
    const C = I.clawOf().dolls, list = rackOf(q);
    return `<article class="cs kw${o.mine ? "" : " is-watch"}"><span class="clk"></span><header><h2>${o.mine ? "어떤 인형이 걸릴까요?" : `${CM.cards.esc(o.name || "")} 인형뽑기`}</h2></header>
    <div class="kw__m"><div class="kw__r"><div class="kw__x"><i></i><b>출구</b></div><div class="kw__n">${list.map((d, i) => `<figure class="kw__o" data-k="${d[0]}" style="left:${at(i, list.length)}%"><img src="${src(d)}" alt="${C[d[0]][0]}"><figcaption>${d[0] === "cap" ? SL.name(d[1]) : M(C[d[0]][1])}</figcaption></figure>`).join("")}<div class="kw__a"><u></u><img src="${SL.pic("claw-open")}" alt=""><img src="${SL.pic("claw-shut")}" alt="" hidden></div></div><b class="kw__g"></b></div>
    ${o.mine ? `<div class="kw__s">${SL.hit(`<button class="kw__b" data-claw aria-label="${M(q.cost)} 내고 인형 뽑기"><i>뽑기!</i></button>`)}<b>${M(q.cost)}</b><button class="bt" data-m="pass">안 할래요</button></div>` : ""}</div></article>`;
  }

  function open(box, q, o) {
    const $ = (x) => box.querySelector(x), room = $(".kw__r"), line = $(".kw__n"), a = $(".kw__a"), [wide, shut] = a.querySelectorAll("img"), list = rackOf(q), N = list.length, dolls = [...box.querySelectorAll(".kw__o")], btn = $("[data-claw]"), H = room.clientHeight, W = line.clientWidth, TOP = H * -.05;
    let x = 50, swing = 0, y = TOP, on = -1, state = "idle", held = []; const t0 = performance.now();
    const put = () => { a.style.left = x + "%"; a.style.transform = `translateY(${y.toFixed(1)}px) rotate(${swing.toFixed(2)}deg)`; const r = swing * Math.PI / 180; held.forEach((g) => { if (!g.free) { g.px = (x - g.x0) / 100 * W - Math.sin(r) * H * .5 + g.dx; g.py = y - g.y0 + g.dy; g.rot = swing * .7 + g.lean; } g.im.style.transform = `translate(${g.px.toFixed(1)}px, ${g.py.toFixed(1)}px) rotate(${g.rot.toFixed(1)}deg) scale(${g.sx.toFixed(3)}, ${(2 - g.sx).toFixed(3)})`; }); };
    const light = (i) => { if (i === on) return; if (dolls[on]) dolls[on].classList.remove("is-on"); if (dolls[i]) dolls[i].classList.add("is-on"); on = i; };
    const say = (t, cls = "") => { const g = $(".kw__g"); g.className = "kw__g"; g.textContent = t; void g.offsetWidth; g.className = "kw__g is-on " + cls; };
    const tween = (ms, f) => new Promise((done) => { const s = performance.now(); (function step() { if (!box.isConnected) return done(); const u = clamp((performance.now() - s) / ms); f(u); put(); if (u < 1) requestAnimationFrame(step); else done(); })(); });
    (function go() { if (!box.isConnected || state === "play") return; const t = performance.now() - t0; x = 50 + Math.sin(t / 1100) * 9; swing = state === "wait" ? Math.sin(t / 26) * 2.2 : Math.cos(t / 1100) * -2.4; put(); requestAnimationFrame(go); })(); // 기다리는 동안 천천히 흔들리고, 누르면 부르르

    async function play(e) {
      state = "play"; const mine = o.mine, i = e.i, to = at(i, N), el = dolls[i]; if (!el) return;
      // 1. 지나가다 점점 느려지며 한 인형 위에서 멈춤. 양 끝에서 되돌아옴
      const x0 = x, lap = 2 * (N - 1), goal = lap * (mine ? 2 : 1) + i, spot = (p) => { const m = ((p % lap) + lap) % lap; return at(m <= N - 1 ? m : lap - m, N); }; await tween(260, (u) => { x = mix(x0, at(0, N), ease(u)); swing = 5 * Math.sin(u * 3.14); });
      let last = -1, px = x; await tween(mine ? 2300 : 1500, (u) => { const p = goal * out(u), n = Math.round(p); x = spot(p); swing = clamp((px - x) * 2.2, -9, 9) * .5 + swing * .5; px = x; const m = ((n % lap) + lap) % lap, k = m <= N - 1 ? m : lap - m; light(k); if (n !== last) { last = n; o.snd("tick", .3, .9 + .4 * u); } });
      x = to; light(i); el.classList.add("is-pick"); o.snd("select", .5); if (mine) buzz(12); const s0 = swing; await tween(300, (u) => { swing = s0 * (1 - u); });
      // 2. 내려가 집음
      const h = el.querySelector("img").clientHeight, low = H - H * .17 - h * .42 - a.querySelector("img").clientHeight; o.snd("press", .5); await tween(420, (u) => { y = mix(TOP, low, ease(u)); });
      if (!box.isConnected) return; o.snd("hit", .5); if (mine) buzz(18); wide.hidden = true; shut.hidden = false; const grab = (j, dx = 0, dy = 0, lean = 0) => { const f = dolls[j]; f.classList.add("is-held"); const g = { im: f.querySelector("img"), x0: at(j, N), y0: y, dx: (at(j, N) - to) / 100 * W, dy: 0, lean: 0, sx: 1, end: [dx, dy, lean] }; held.push(g); return g; }, g = grab(i);
      const two = e.two != null ? grab(e.two, (e.two > i ? 1 : -1) * h * .5, h * .34, (e.two > i ? 1 : -1) * 24) : null; if (two) dolls[e.two].style.zIndex = 0;
      await tween(170, (u) => { g.sx = 1 - .07 * Math.sin(u * Math.PI); });
      // 3. 들어 올리다 중간에서 흔들흔들
      const mid = mix(low, TOP, .5); let twice = false; await tween(520, (u) => { y = mix(low, mid, ease(u)); swing = Math.sin(u * 9) * 5 * u; if (two) { const v = ease(clamp(u * 1.6)); two.dx = mix((two.x0 - to) / 100 * W, two.end[0], v); two.dy = two.end[1] * v; two.lean = two.end[2] * v; if (!twice && u > .3) { twice = true; say("어? 하나 더!", "is-top"); o.snd("good", .5); if (mine) buzz(20); } } });
      if (!two) say("흔들흔들…", "is-top"); let beat = -1; await tween(two ? 700 : 950, (u) => { swing = Math.sin(u * 15) * 12 * (.45 + .55 * u); const b = Math.floor(u * 4); if (b !== beat) { beat = b; o.snd("tap", .3, .8 + b * .06); } });
      const ok = e.won || e.amt || e.id, W1 = (EXIT - to) / 100 * W;
      if (!ok || e.near) { // 미끄러짐. near 는 바닥에 튕겨 출구로 들어감
        g.free = true; const sx = g.px, sy = g.py, r0 = g.rot, s1 = swing; o.snd("bad", .35); shut.hidden = true; wide.hidden = false; await tween(330, (u) => { g.py = mix(sy, 0, u * u); g.px = mix(sx, e.near ? sx + W1 * .12 : 0, u); g.rot = mix(r0, e.near ? 20 : 0, u); swing = s1 * (1 - u) + Math.sin(u * 12) * 4; y = mid - H * .04 * u; }); o.snd("hop", .5); if (mine) buzz(12);
        if (!ok) { light(-1); say("놓쳤다…", "is-low"); return tween(620, (u) => { g.sx = 1 + .1 * Math.sin(clamp(u / .25) * Math.PI); g.py = -Math.abs(Math.sin(clamp(u / .6) * Math.PI)) * H * .05; y = mix(mid - H * .04, TOP, ease(u)); swing = Math.sin(u * 10) * 4 * (1 - u); }); }
        say("어어?!", "is-top"); const fx = g.px; el.style.zIndex = 4; await tween(620, (u) => { g.px = mix(fx, W1, u); g.py = -Math.sin(u * Math.PI) * H * .42 + (u > .86 ? (u - .86) / .14 * H * .3 : 0); g.rot = 20 + u * 340; g.sx = 1; y = mix(mid - H * .04, TOP, ease(u)); swing = Math.sin(u * 10) * 4 * (1 - u); });
      } else { // 끝까지 올려 출구로 옮긴 뒤 놓음
        const s1 = swing; await tween(330, (u) => { y = mix(mid, TOP - H * .03, ease(u)); swing = s1 * (1 - u); }); el.style.zIndex = 4; if (two) dolls[e.two].style.zIndex = 4; await tween(360 + W1 * .7, (u) => { const v = ease(u); swing = -7 * Math.sin(u * Math.PI); x = mix(to, EXIT, v); });
        held.forEach((g) => { g.free = true; g.from = g.py; }); shut.hidden = true; wide.hidden = false; await tween(300, (u) => { held.forEach((g) => { g.py = mix(g.from, H * .3, u * u); }); });
      }
      if (!box.isConnected) return; held.forEach((g) => { g.im.style.visibility = "hidden"; }); $(".kw__x").classList.add("is-in"); o.snd("land", .5); if (mine) buzz([20, 40, 30]); await tween(240, () => {});
      // 4. 뽑은 인형이 앞으로 크게
      const big = e.amt >= 1500, w = document.createElement("div"); w.className = "kw__w"; w.innerHTML = `<i></i><span>${[i, e.two].filter((j) => j != null).map((j) => `<img src="${src(list[j])}" alt="">`).join("")}</span><b>${e.id ? `${SL.name(e.id)} 캡슐!` : `+${M(e.amt)}`}</b>`; $(".kw__g").className = "kw__g"; room.append(w); o.snd(big ? "win" : "coin", .45); return tween(big ? 1500 : 1150, () => {});
    }
    function press() { if (state !== "idle") return; state = "wait"; btn.classList.add("is-in"); setTimeout(() => btn.classList.remove("is-in"), 190); btn.disabled = true; $("[data-m]").disabled = true; buzz(14); o.snd("press", .6); o.tell("d"); o.drop(); }
    if (o.mine) btn.addEventListener("click", press);
    return { box, play, put(s) { if (s === "d" && state === "idle") state = "wait"; } };
  }
  CM.claw = { html, open };
})(globalThis);
