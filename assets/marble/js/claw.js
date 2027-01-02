/**
 * CREW MARBLE — 용원 인형뽑기 기계. 집게가 저절로 왔다 갔다 하고, 노란 칸 위에 올 때 단추를 한 번 누르면 뽑힘(사용자 2027-01-02 「인형 뽑기는 좀 더 단순하게 하자」)
 *   html(q, o) 창 · open(box, q, o) 움직이기 → { put(값) 상대 화면 같이 보기, play(기록) 결과대로 집어 올림 }. o = { snd, mine 내가 뽑는지, name 보는 사람의 이름, tell, drop(x) 내림 }
 *   내린 자리만 규칙에 보냄(판정은 yongwon.js 의 grip, 불이 들어온 인형 = 지금 누르면 뽑힐 인형). 같이 보기 값: d50.3 내림
 *   숫자(상금 · 노란 칸의 폭 · 빠르기)는 economy.js 의 claw, 모양은 css/stall.css 의 .kw
 */
(function (root) {
  const CM = root.CM, E = CM.economy, M = CM.money, SL = CM.stall, I = CM.engine.items, NAME = ["대왕 인형", "중간 인형", "작은 인형", "캡슐"], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u), mix = (a, b, u) => a + (b - a) * u;
  const buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
  const FALL = 420, pos = (ms) => { const u = (((ms / I.clawOf().sweep) % 2) + 2) % 2; return 3 + 94 * (u < 1 ? u : 2 - u); }; // FALL 내려가는 시간(ms) · pos 저절로 왔다 갔다 하는 집게의 자리
  function html(q, o = {}) {
    const C = I.clawOf(), w = q.wide || 0, doll = (d) => { const [k, x, id] = d; return `<figure class="kw__o kw__o--${k}" style="left:${x}%"><img src="${k === 3 ? SL.orb(id) : SL.pic(SL.DOLL[k])}" alt="${NAME[k]}"><figcaption>${k === 3 ? SL.name(id) : M(C.prize[k])}</figcaption></figure><i class="kw__z" style="left:${x}%;width:${I.reach(d, w) * 2}%"></i>`; };
    return `<article class="cs kw${o.mine ? "" : " is-watch"}"><span class="clk"></span><header><h2>${o.mine ? "노란 칸 위에서 눌러요!" : `${CM.cards.esc(o.name || "")} 인형뽑기`}</h2></header>
    <div class="kw__m"><div class="kw__r"><div class="kw__n">${(q.dolls || []).map(doll).join("")}<s class="kw__l"></s><div class="kw__a"><u></u><img src="${SL.pic("claw-open")}" alt=""><img src="${SL.pic("claw-shut")}" alt="" hidden></div></div><b class="kw__g"></b></div>
    ${o.mine ? `<div class="kw__s">${SL.hit(`<button class="kw__b" data-claw aria-label="${M(q.cost)} 내고 집게 내리기"><i>뽑기</i></button>`)}<b>${M(q.cost)}</b><button class="bt" data-m="pass">안 할래요</button></div>` : ""}</div></article>`;
  }

  function open(box, q, o) {
    const $ = (x) => box.querySelector(x), room = $(".kw__r"), a = $(".kw__a"), beam = $(".kw__l"), [wide, shut] = a.querySelectorAll("img"), dolls = [...box.querySelectorAll(".kw__o")], zone = [...box.querySelectorAll(".kw__z")], btn = $("[data-claw]"), H = room.clientHeight, TOP = H * -.05, list = q.dolls || [];
    let x = 3, v = 0, swing = 0, ws = 0, y = TOP, on = -1, state = "move", last = performance.now(), grabbed = null, base = last + 350; // base 집게가 움직이기 시작하는 때
    const put = () => { a.style.left = beam.style.left = x + "%"; a.style.transform = `translateY(${y.toFixed(1)}px) rotate(${swing.toFixed(2)}deg)`; if (grabbed) { const r = swing * Math.PI / 180, g = grabbed; g.im.style.transform = `translate(calc(0px + ${(-Math.sin(r) * H * .5 + g.dx).toFixed(1)}px), ${(y - g.y0 + g.drop).toFixed(1)}px) rotate(${(swing * .7 + g.rot).toFixed(1)}deg) scale(${g.sx.toFixed(3)}, ${(2 - g.sx).toFixed(3)})`; } };
    const mark = () => { const n = Math.round(x * 10) / 10, i = list.findIndex((d) => I.grip(d, n, q.wide || 0)); /* 지금 누르면 뽑힐 인형이 밝음 */ if (i === on) return; [dolls, zone].forEach((l) => { if (l[on]) l[on].classList.remove("is-on"); if (l[i]) l[i].classList.add("is-on"); }); beam.classList.toggle("is-on", i >= 0); on = i; if (i >= 0 && state === "move") o.snd("tick", .22); };
    (function go() { // 저절로 왔다 갔다. 집게는 가는 쪽과 반대로 조금 흔들림
      if (!box.isConnected || state !== "move") return; const n = performance.now(), dt = Math.min(.05, (n - last) / 1000), v0 = v, nx = pos(o.mine ? Math.max(0, n - base) : n - base); last = n; if (dt > 0) v = (nx - x) / dt; x = nx;
      ws += (-clamp(v - v0, -60, 60) * .9 - swing * 60 * dt - ws * 3.2 * dt); swing = clamp(swing + ws * dt, -8, 8); put(); mark(); requestAnimationFrame(go);
    })();
    const tween = (ms, f) => new Promise((done) => { const s = performance.now(); (function step() { if (!box.isConnected) return done(); const u = clamp((performance.now() - s) / ms); f(u); put(); if (u < 1) requestAnimationFrame(step); else done(); })(); });
    let down = null; // 내려가서 잡는 데까지
    function lower() {
      if (down) return down; state = "down"; const i = I.under(list, x), el = dolls[i], h = el ? el.querySelector("img").clientHeight : H * .1, foot = H * .17, low = H - foot - h * .42 - a.querySelector("img").clientHeight, s0 = swing; mark(); o.snd("press", .5);
      return (down = tween(FALL, (u) => { y = TOP + (low - TOP) * ease(u); swing = s0 * (1 - u); }).then(() => {
        o.snd("hit", .5); if (o.mine) buzz(18); wide.hidden = true; shut.hidden = false; beam.hidden = true; if (el) { el.classList.add("is-held"); grabbed = { el, im: el.querySelector("img"), y0: y, drop: 0, rot: 0, sx: 1, dx: 0, off: (x - list[i][1]) / 100 * el.parentNode.clientWidth }; }
        if (el) { const g = $(".kw__g"); g.textContent = on === i ? "딱 맞았어요!" : "조금 빗나갔어요…"; g.className = `kw__g is-on ${on === i ? "is-top" : "is-low"}`; }
        return tween(170, (u) => { if (grabbed) { grabbed.sx = 1 - .07 * Math.sin(u * Math.PI); grabbed.dx = grabbed.off * ease(u); } });
      }));
    }
    async function play(e) { // 결과: 뽑혔으면 끝까지, 놓치면 들리다 미끄러짐
      if (!down && !o.mine) { const to = e.x < 0 ? x : e.x, wait = 1500; base = performance.now() + wait - (to - 3) / 94 * I.clawOf().sweep - 2 * I.clawOf().sweep; await new Promise((r) => setTimeout(r, wait)); if (state === "move") x = to; } await lower(); if (!box.isConnected) return; const from = y, up = TOP;
      if (!grabbed) { o.snd("bad", .3); return tween(520, (u) => { y = from + (up - from) * ease(u); swing = Math.sin(u * 14) * 5 * (1 - u); }); }
      if (e.amt || e.id) { o.snd("good", .35); await tween(1150, (u) => { const k = u < .25 ? ease(u / .25) * .2 : .2 + ease((u - .25) / .75) * .8; y = from + (up - H * .06 - from) * k; swing = Math.sin(u * 17) * 7 * (1 - u); }); grabbed.el.classList.add("is-won"); if (o.mine) buzz([20, 40, 30]); 
        const k = q.dolls[e.i][0], w = document.createElement("div"); w.className = "kw__w"; w.innerHTML = `<i></i><img src="${grabbed.im.src}" alt=""><b>${k === 3 ? `${SL.name(e.id)} 캡슐!` : `+${M(e.amt)}`}</b>`; room.append(w); o.snd(k === 0 ? "win" : "coin", .45); return tween(k === 0 ? 1500 : 1150, () => {}); } // 뽑은 것이 앞으로 크게
      const slipAt = .5, g = grabbed; let fell = false;
      await tween(1250, (u) => {
        y = from + (up - from) * ease(clamp(u / .82)); swing = Math.sin(u * 20) * (u < slipAt ? 9 * (u / slipAt) : 6 * (1 - u));
        if (u >= slipAt) { if (!fell) { fell = true; g.hold = y; g.s = swing; o.snd("bad", .35); } const f = (u - slipAt) / (1 - slipAt), fall = clamp(f / .5), lift = from - g.hold; g.drop = g.hold - y + lift * fall * fall - (f > .5 ? Math.abs(Math.sin((f - .5) * 2 * Math.PI)) * H * .05 * (1 - f) * 2 : 0); g.rot = -swing * .7 + g.s * .7 * (1 - fall) + Math.sin(fall * Math.PI) * 12; g.sx = f > .5 ? 1 + .1 * Math.sin(clamp((f - .5) / .22) * Math.PI) : 1; }
      });
      return tween(160, () => {});
    }
    function press() { if (state !== "move") return; btn.classList.add("is-in"); setTimeout(() => btn.classList.remove("is-in"), 190); btn.disabled = true; $("[data-m]").disabled = true; x = Math.round(x * 10) / 10; buzz(14); o.tell("d" + x.toFixed(1)); lower(); o.drop(x); }
    if (o.mine) { btn.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); }); btn.addEventListener("click", press); }
    return { box, play, put(s) { const to = +String(s).slice(1); if (s[0] !== "d" || !Number.isFinite(to) || state !== "move") return; state = "stop"; const from = x; tween(160, (u) => { x = mix(from, clamp(to, 0, 100), ease(u)); }).then(lower); } };
  }
  CM.claw = { html, open };
})(globalThis);
