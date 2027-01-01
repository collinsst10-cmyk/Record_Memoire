/**
 * CREW MARBLE — 용원 인형뽑기 기계. 막대로 집게를 직접 좌우로 움직여 원하는 인형 위에서 내림(사용자 2027-01-02 「인형뽑기 하는 방식은 변경 가능하나」 → 「추천대로 가자」)
 *   html(q, o) 창 · open(box, q, o) 움직이기 → { put(값) 상대 화면 같이 보기, play(기록) 결과대로 집어 올림 }. o = { snd, mine 내가 움직이는지, name 보는 사람의 이름, tell, left() 남은 시간(ms), drop(x) 내림 }
 *   내린 자리만 규칙에 보내고 뽑혔는지는 규칙(yongwon.js)이 정함. 내려가 잡는 데까지는 바로 보여 주고, 결과가 오면 들어 올림. 같이 보기 값: k50.3 집게 자리 · d50.3 내림
 *   숫자(상금 · 확률 · 폭 · 시간)는 economy.js 의 claw, 모양은 css/stall.css 의 .kw
 */
(function (root) {
  const CM = root.CM, E = CM.economy, M = CM.money, SL = CM.stall, I = CM.engine.items, NAME = ["대왕 인형", "중간 인형", "작은 인형", "캡슐"], FAST = 62, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u); // FAST 집게 빠르기(1초에 기계 폭의 몇 %)
  const buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
  function html(q, o = {}) {
    const C = I.clawOf(), doll = ([k, x, id]) => `<figure class="kw__o kw__o--${k}" style="left:${x}%"><img src="${k === 3 ? SL.orb(id) : SL.pic(SL.DOLL[k])}" alt="${NAME[k]}"><figcaption>${k === 3 ? SL.name(id) : M(C.prize[k])}<small>${Math.round(Math.min(1, C.odds[k] * (1 + (q.wide || 0))) * 100)}%</small></figcaption></figure>`;
    return `<article class="cs kw${o.mine ? "" : " is-watch"}"><span class="clk"></span><header><h2>${o.mine ? "원하는 인형 위에서 내려요!" : `${CM.cards.esc(o.name || "")} 인형뽑기`}</h2></header>
    <div class="kw__m">${o.mine ? `<div class="kw__p"><div class="kw__j" role="slider" tabindex="0" aria-label="집게 움직이기" aria-valuemin="0" aria-valuemax="100"><i></i></div><button class="bt" data-m="pass">안 할래요</button></div>` : ""}<div class="kw__r"><div class="kw__n">${q.belt ? `<div class="kw__v"><i></i></div>` : ""}${(q.dolls || []).map(doll).join("")}<div class="kw__a"><u></u><img src="${SL.pic("claw-open")}" alt=""><img src="${SL.pic("claw-shut")}" alt="" hidden></div></div><b class="kw__g"></b><div class="kw__t"><i></i></div></div>
    ${o.mine ? `<div class="kw__s">${SL.hit(`<button class="kw__b" data-claw aria-label="${M(q.cost)} 내고 집게 내리기"><i>내리기</i></button>`)}<b>${M(q.cost)}</b></div>` : ""}</div></article>`;
  }

  function open(box, q, o) {
    const C = I.clawOf(), $ = (x) => box.querySelector(x), room = $(".kw__r"), a = $(".kw__a"), [wide, shut] = a.querySelectorAll("img"), dolls = [...box.querySelectorAll(".kw__o")], bar = $(".kw__t i"), joy = $(".kw__j"), btn = $("[data-claw]"), H = room.clientHeight, TOP = H * -.05;
    let x = 50, v = 0, stick = 0, aim = 50, swing = 0, ws = 0, y = TOP, on = -1, state = "move", t0 = 0, last = performance.now(), grabbed = null, told = "", base = last, held = null; // base 벨트가 돌기 시작한 때 · held 잡는 순간 멈춘 때
    const belt = q.belt ? $(".kw__v i") : null, W = box.querySelector(".kw__n").clientWidth, ms = () => (held == null ? performance.now() : held) - base, rack = (t) => (belt ? I.ride(q.dolls, t) : q.dolls || []);
    const roll = () => { if (!belt) return; const t = ms(); rack(t).forEach((d, i) => { dolls[i].style.left = d[1] + "%"; }); belt.style.transform = `translateX(${(C.belt.speed * t / 1000 % 10) / 100 * W}px)`; };
    const put = () => { a.style.left = x + "%"; a.style.transform = `translateY(${y.toFixed(1)}px) rotate(${swing.toFixed(2)}deg)`; if (grabbed) { const r = swing * Math.PI / 180, g = grabbed; g.im.style.transform = `translate(calc(0px + ${(-Math.sin(r) * H * .5 + g.dx).toFixed(1)}px), ${(y - g.y0 + g.drop).toFixed(1)}px) rotate(${(swing * .7 + g.rot).toFixed(1)}deg) scale(${g.sx.toFixed(3)}, ${(2 - g.sx).toFixed(3)})`; } };
    const mark = () => { const i = I.under(rack(ms() + (state === "move" ? C.fall : 0)), x); /* 지금 내리면 잡힐 인형이 밝음 */ if (i === on) return; if (dolls[on]) dolls[on].classList.remove("is-on"); on = i; if (dolls[i]) { dolls[i].classList.add("is-on"); o.snd("tick", .2); if (o.mine) buzz(6); } };
    (function go() { // 움직이는 동안: 막대를 놓아도 조금 미끄러지고, 집게는 반대로 흔들림
      if (!box.isConnected || state !== "move") return; const n = performance.now(), dt = Math.min(.05, (n - last) / 1000); last = n; const v0 = v;
      if (o.mine) { v += (stick * FAST - v) * Math.min(1, dt * 9); x += v * dt; if (x < 2 || x > 98) { x = clamp(x, 2, 98); v = 0; } } else { const d = aim - x; v = d * 7; x += d * Math.min(1, dt * 7); }
      ws += (-(v - v0) * 2.2 - swing * 60 * dt - ws * 3.2 * dt); swing = clamp(swing + ws * dt, -14, 14); roll(); put(); mark();
      if (o.mine) { const k = "k" + x.toFixed(1); if (k !== told && t0) { told = k; o.tell(k + "@" + Math.round(n - base)); } const sec = C.sec * 1000, used = t0 ? n - t0 : 0; bar.style.width = (1 - clamp(used / sec)) * 100 + "%"; bar.classList.toggle("is-late", used > sec * .7); if (used >= sec || (t0 && o.left() < 2600)) return press(); }
      requestAnimationFrame(go);
    })();
    const tween = (ms, f) => new Promise((done) => { const s = performance.now(); (function step() { if (!box.isConnected) return done(); const u = clamp((performance.now() - s) / ms); f(u); put(); if (u < 1) requestAnimationFrame(step); else done(); })(); });
    let down = null; // 내려가서 잡는 데까지(결과와 상관없음)
    function lower() {
      if (down) return down; state = "down"; const end = ms() + C.fall, i = I.under(rack(end), x), el = dolls[i], h = el ? el.querySelector("img").clientHeight : H * .1, foot = H * .17, low = H - foot - h * .42 - a.querySelector("img").clientHeight, s0 = swing; mark(); o.snd("press", .5);
      return (down = tween(C.fall || 480, (u) => { roll(); y = TOP + (low - TOP) * ease(u); swing = s0 * (1 - u); }).then(() => {
        held = base + end; roll(); mark();
        o.snd("hit", .5); if (o.mine) buzz(18); wide.hidden = true; shut.hidden = false; if (el) { el.classList.add("is-held"); const w = el.parentNode.clientWidth; grabbed = { el, im: el.querySelector("img"), y0: y, drop: 0, rot: 0, sx: 1, dx: 0, off: (x - rack(end)[i][1]) / 100 * w }; }
        if (belt && el) { const f = Math.abs(x - rack(end)[i][1]) / C.half[q.dolls[i][0]], g = $(".kw__g"); g.textContent = f <= .35 ? "딱 맞았어요!" : f <= .7 ? "잘 잡았어요!" : "아슬아슬…"; g.className = `kw__g is-on${f <= .35 ? " is-top" : f > .7 ? " is-low" : ""}`; }
        return tween(170, (u) => { if (grabbed) { grabbed.sx = 1 - .07 * Math.sin(u * Math.PI); grabbed.dx = grabbed.off * ease(u); } });
      }));
    }
    async function play(e) { // 결과: 뽑혔으면 끝까지, 놓치면 들리다 미끄러짐
      if (!down && !o.mine) { aim = e.x < 0 ? x : e.x; const wait = belt ? 1300 + Math.abs(aim - x) * 8 : Math.min(900, 260 + Math.abs(aim - x) * 12); if (belt) base = performance.now() + wait - (e.at || 0); await new Promise((r) => setTimeout(r, wait)); if (state === "move") x = aim; } await lower(); if (!box.isConnected) return; const from = y, up = TOP;
      if (!grabbed) { o.snd("bad", .3); return tween(520, (u) => { y = from + (up - from) * ease(u); swing = Math.sin(u * 14) * 5 * (1 - u); }); }
      if (e.amt || e.id) { o.snd("good", .35); await tween(1150, (u) => { const k = u < .25 ? ease(u / .25) * .2 : .2 + ease((u - .25) / .75) * .8; y = from + (up - H * .06 - from) * k; swing = Math.sin(u * 17) * 7 * (1 - u); }); grabbed.el.classList.add("is-won"); if (o.mine) buzz([20, 40, 30]); if (!belt) return tween(420, () => {});
        const k = q.dolls[e.i][0], w = document.createElement("div"); w.className = "kw__w"; w.innerHTML = `<i></i><img src="${grabbed.im.src}" alt=""><b>${k === 3 ? `${SL.name(e.id)} 캡슐!` : `+${M(e.amt)}`}</b>`; room.append(w); o.snd(k === 0 ? "win" : "coin", .45); return tween(k === 0 ? 1500 : 1150, () => {}); } // 뽑은 것이 앞으로 크게
      const slipAt = .5, g = grabbed; let fell = false;
      await tween(1250, (u) => {
        y = from + (up - from) * ease(clamp(u / .82)); swing = Math.sin(u * 20) * (u < slipAt ? 9 * (u / slipAt) : 6 * (1 - u));
        if (u >= slipAt) { if (!fell) { fell = true; g.hold = y; g.s = swing; o.snd("bad", .35); } const f = (u - slipAt) / (1 - slipAt), fall = clamp(f / .5), lift = from - g.hold; g.drop = g.hold - y + lift * fall * fall - (f > .5 ? Math.abs(Math.sin((f - .5) * 2 * Math.PI)) * H * .05 * (1 - f) * 2 : 0); g.rot = -swing * .7 + g.s * .7 * (1 - fall) + Math.sin(fall * Math.PI) * 12; g.sx = f > .5 ? 1 + .1 * Math.sin(clamp((f - .5) / .22) * Math.PI) : 1; }
      });
      return tween(160, () => {});
    }
    function press() { if (state !== "move") return; btn.classList.add("is-in"); setTimeout(() => btn.classList.remove("is-in"), 190); btn.disabled = true; const no = $("[data-m]"); if (no) no.disabled = true; joy.classList.add("is-off"); set(0); x = Math.round(x * 10) / 10; buzz(14); const at = Math.round(ms()); base = performance.now() - at; o.tell("d" + x.toFixed(1) + "@" + at); lower(); o.drop(x, at); }
    function set(k) { stick = k; joy.style.setProperty("--x", k.toFixed(3)); if (k && !t0) { t0 = performance.now(); } }
    if (o.mine) {
      let id = null, x0 = 0; const R = joy.clientWidth * .3, lead = (e) => { const c = joy.getBoundingClientRect(), d = (e.clientX - x0) / R; set(Math.abs(d) < .14 ? 0 : clamp(d, -1, 1)); };
      const pad = joy.parentNode; joy.addEventListener("pointerdown", (e) => { if (state !== "move") return; e.preventDefault(); id = e.pointerId; try { joy.setPointerCapture(id); } catch (x) {} const c = joy.getBoundingClientRect(); x0 = c.left + c.width / 2; lead(e); o.snd("tap", .3); buzz(8); });
      joy.addEventListener("pointermove", (e) => { if (e.pointerId === id && state === "move") lead(e); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => joy.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; set(0); } })); pad.addEventListener("contextmenu", (e) => e.preventDefault());
      const key = (e) => { if (!box.isConnected) { document.removeEventListener("keydown", key); document.removeEventListener("keyup", key); return; } const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k || state !== "move") return; e.preventDefault(); if (e.type === "keydown") set(k); else if (stick === k) set(0); }; document.addEventListener("keydown", key); document.addEventListener("keyup", key);
      btn.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); }); btn.addEventListener("click", press);
    }
    return { box, play, put(s) { const [v, t] = s.split("@"), n = +v.slice(1); if (t && state === "move" && s[0] === "d") base = performance.now() + 180 - t; else if (t && state === "move") { const d = performance.now() - t - base; if (Math.abs(d) > 250) base += d; } if (!Number.isFinite(n) || !/^[kd]/.test(s)) return; aim = clamp(n, 0, 100); if (s[0] === "d") setTimeout(() => { if (state === "move") { x = aim; lower(); } }, 180); } };
  }
  CM.claw = { html, open };
})(globalThis);
