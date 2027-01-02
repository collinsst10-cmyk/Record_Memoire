/**
 * CREW MARBLE — 헬스 404: 화면 전체가 헬스장, 두 엄지로 번갈아 누를 때마다 누른 손 쪽부터 역기가 들림(사용자 2027-01-01 「운동 느낌나게. 터치감 있게」 「피지컬로 누르는게 재밌는데 그걸 진행하고 하는 uiux 개선이 필요하다」). 규칙과 숫자는 economy.js 의 gym, 진행은 engine.js, 모양은 css/gym.css
 *   역기는 캔버스에 그림: 가운데(손)와 양 끝(원판)이 따로 움직여 무거울수록 봉이 휨. 성공량이 오를 때마다 원판 한 쌍이 더 꽂히고, 리듬이 이어지면 화면이 달아오름
 *   mash 3 · 2 · 1 뒤부터 시간을 재고, 끝나면 마지막 한 번을 번쩍 든 뒤 done(누른 횟수). 창이 사라지면 조용히 그만둠 · rest 그 자리에서 이어지는 주사위 단추 · PAD 를 "one" 으로 바꾸면 가운데 큰 단추 하나(어디를 눌러도 셈은 같음) · watch 온라인에서 상대가 누르는 모습(js/live.js 의 g27)
 *   배경 그림은 BACK(가운데와 아래는 어둡고 단순한 1600 × 900). 발열: 움직일 때만 그리고, 가만히 있으면 멈춤
 */
(function (root) {
  const CM = root.CM, A = CM.assets, E = CM.economy, M = (n) => CM.money(n), D = document, TAU = Math.PI * 2, BACK = "town/gym-back.webp?v=1", PAD = "two";
  const still = matchMedia("(prefers-reduced-motion: reduce)"), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), steps = () => E.gym.steps, top = () => steps()[steps().length - 1][0], level = (n) => steps().filter((x) => n >= x[0]).length, buzz = (v) => { try { if (navigator.vibrate) navigator.vibrate(v); } catch (e) {} };
  const COUNT = 620, SAY = ["다음엔 더 빨리!", "좋아요!", "힘이 대단해요!", "최고 기록!"], RISE = [.5, .76, .9, 1]; // 성공량 단계마다: 끝난 뒤의 말 · 마지막에 들어 올리는 높이
  const PLATE = [["#e0322c", 1], ["#2264dc", .9], ["#f2b31d", .79], ["#25a35a", .68]]; // 원판 [색, 크기]. 안쪽부터, 한 단계에 한 쌍

  const chip = ([name, mul]) => `<li><small>${name}</small><b>${mul}</b></li>`;
  // who = { char, seat, best: { n, name } 이 판의 최고 기록 }
  function html(who, q) { // q 가 있으면 운동이 끝난 모습: 같은 자리에서 주사위를 던짐
    const marks = steps().slice(1).map(([n, amt]) => `<li data-n="${n}" style="--at:${(n / top()) * 100}%"><b>${M(amt)}</b></li>`).join(""), best = who.best && who.best.n ? who.best : null;
    const pads = PAD === "one" ? `<i class="gy__k is-one">눌러!</i>` : `<i class="gy__k is-l">왼손</i><i class="gy__k is-r">오른손</i>`;
    return `<article class="gy${q ? " is-go is-rest" : ""}"${best ? ` data-best="${best.n}"` : ""}><div class="gy__bg"${BACK ? ` style="background-image:url(${BACK})"` : ""}></div><div class="gy__hot"></div><output class="gy__n">${q ? q.taps : 0}</output><canvas></canvas><div class="gy__red"></div><div class="gy__fl"></div>
      <header><i class="gy__f">${A.face(who.seat, who.char)}</i><p><small>헬스 404${who.up > 1 ? ` · ${who.lap}바퀴 보너스 ${who.up}배` : ""}</small><b>${q ? "운동 끝!" : `${E.gym.seconds}초 동안 빨리 눌러요!`}</b></p></header><div class="gy__g"><i></i><ul>${marks}</ul>${best ? `<u style="--at:${clamp(best.n / top()) * 100}%"><span>최고 ${best.n}번 ${CM.cards.esc(best.name)}</span></u>` : ""}</div>${q ? "" : `<div class="gy__t"><b>${E.gym.seconds}</b></div>`}<span class="clk"></span><p class="gy__say">${q ? (q.rec ? "새 기록!" : SAY[level(q.taps) - 1]) : ""}</p>
      ${q ? `<div class="gy__go"><p>한 번 들 때마다 <b>${M(q.per)}</b></p>${(who.extra || []).length ? `<ul class="gy__x">${who.extra.map(chip).join("")}</ul>` : ""}<button class="bt bt--go" data-m="lift">주사위 던지기</button></div>` : `<p class="gy__next"></p><b class="gy__cd"></b>${pads}`}</article>`;
  }

  /* ---------- 무대: 역기 · 불씨 · 송진 가루 ---------- */
  function stage(box, snd) {
    const cv = box.querySelector("canvas"), q = cv.getContext("2d"), num = box.querySelector(".gy__n"), $ = (s) => box.querySelector(s); let W = 0, H = 0, R = 0, on = false, last = 0, n = 0, heat = 0, pulse = 0, fin = null, quake = 0, clank = 0, roll = 0, rv = 0, odd = 1, hold = false;
    const c = { y: 0, v: 0 }, e = { y: 0, v: 0 }, add = [1, 0, 0, 0], bits = []; let sheet = [];
    const shade = (hex, k) => { const v = parseInt(hex.slice(1), 16), f = (x) => Math.round(k > 0 ? x + (255 - x) * k : x * (1 + k)); return `rgb(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`; };
    // 원판 한 장(왼쪽 것: 오른쪽 면이 보임). 한 번만 그려 두고 오른쪽은 뒤집어 씀
    function plate([col, k]) {
      const r = R * k, t = R * .3, rx = r * .15, s = D.createElement("canvas"), d = Math.min(2, root.devicePixelRatio || 1), g = s.getContext("2d"), w = t + rx * 2 + 4, h = r * 2 + 4; s.width = w * d; s.height = h * d; g.scale(d, d); g.translate(2 + rx, 2 + r); s.w = w; s.h = h; s.t = t;
      const ell = (x, a, b, f) => { g.beginPath(); g.ellipse(x, 0, a, b, 0, 0, TAU); if (f) { g.fillStyle = f; g.fill(); } }, up = (a) => { const l = g.createLinearGradient(0, -r, 0, r); a.forEach(([p, v]) => l.addColorStop(p, v)); return l; };
      const side = up([[0, shade(col, -.1)], [.1, shade(col, .55)], [.24, shade(col, .12)], [.55, shade(col, -.25)], [.86, shade(col, -.62)], [1, shade(col, -.45)]]); ell(0, rx, r, side); g.fillStyle = side; g.fillRect(0, -r, t, r * 2);
      g.fillStyle = "#0003"; [.14, .8].forEach((x) => g.fillRect(t * x, -r, t * .07, r * 2)); g.fillStyle = "#fff3"; g.fillRect(t * .22, -r, t * .05, r * 2);
      ell(t, rx, r, up([[0, shade(col, .32)], [.45, shade(col, -.12)], [1, shade(col, -.5)]])); g.lineWidth = Math.max(1, r * .02); g.strokeStyle = shade(col, .5); g.globalAlpha = .7; g.stroke(); g.globalAlpha = 1;
      ell(t, rx * .8, r * .8, up([[0, shade(col, -.5)], [1, shade(col, -.2)]])); ell(t + .6, rx * .74, r * .75, up([[0, shade(col, .05)], [.6, shade(col, -.3)], [1, shade(col, -.42)]])); ell(t + .6, rx * .36, r * .36, up([[0, "#f4f7fb"], [.4, "#a7b1c0"], [1, "#4d5666"]])); ell(t + .8, rx * .17, r * .17, "#2a303c");
      return s;
    }
    const PUFF = (() => { const s = D.createElement("canvas"); s.width = s.height = 64; const g = s.getContext("2d"), l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, "#ffffffb0"); l.addColorStop(.5, "#ffffff48"); l.addColorStop(1, "#fff0"); g.fillStyle = l; g.fillRect(0, 0, 64, 64); return s; })();
    function size() { const d = Math.min(2, root.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; q.setTransform(d, 0, 0, d, 0, 0); R = Math.min(H * .18, W * .09); sheet = PLATE.map(plate); }
    const floor = () => H * .775, rest = () => floor() - R, hop = () => rest() - Math.max(H * .36, R + H * .1), half = () => Math.min(W * .27, R * 3.1);
    const dust = (x, k, y = floor()) => { if (still.matches) return; for (let i = 0; i < k && bits.length < 120; i++) bits.push({ x, y, vx: (Math.random() - .5) * R * 5, vy: -Math.random() * R * 1.6, s: R * (.14 + Math.random() * .3), t: 0, ms: .5 + Math.random() * .4, puff: 1 }); };
    const land = (hard) => { const x = half() + R * .4; dust(W / 2 - x, hard ? 7 : 3); dust(W / 2 + x, hard ? 7 : 3); if (performance.now() - clank > 110) { clank = performance.now(); snd("clang", hard ? .8 : .32, hard ? .92 : 1.05 - level(n) * .05); } quake = Math.max(quake, hard ? 1 : .35); };

    // 다음 목표까지 몇 번: 단계를 다 채우면 최고 기록, 그것도 넘으면 응원
    const best = +box.dataset.best || 0, next = () => { const el = $(".gy__next"), g = steps().find((x) => x[0] > n); if (el) el.innerHTML = g ? `<span><b>${M(g[1])}</b>까지</span><strong>${g[0] - n}번!</strong>` : n <= best ? `<span><b>새 기록</b>까지</span><strong>${best - n + 1}번!</strong>` : `<span>최고 단계예요</span><strong>더! 더!</strong>`; };
    const press = (k) => { const el = $(PAD === "one" ? ".gy__k" : k < 0 ? ".is-l" : ".is-r"); if (el) restart(el, "is-dn"); };
    function tap(m, k) { // k: 누른 손 -1 왼손 · 1 오른손(없으면 번갈아)
      odd = k || -odd; press(odd); rv -= odd * 1.5;
      const was = level(n); n = m; pulse = 1; heat += (1 - heat) * .27; c.v += 5; num.textContent = n; num.classList.remove("is-hit"); void num.offsetWidth; num.classList.add("is-hit"); box.style.setProperty("--up", clamp(n / top())); box.querySelectorAll("li").forEach((li) => li.classList.toggle("is-on", n >= +li.dataset.n));
      const now = level(n); snd("lift", .5 + .2 * heat, .92 + Math.min(n, top()) * .008); if (now > was && n > 1) { add[now - 1] = .001; snd("plate", .85, 1.06 - now * .05); quake = 1; buzz([18, 20, 34]); box.dataset.lv = now; restart(box, "is-step"); $(".gy__say").textContent = `원판 추가! ${M(steps()[now - 1][1])}`; restart($(".gy__say"), "is-in"); } next(); wake();
    }
    const restart = (el, k) => { el.classList.remove(k); void el.offsetWidth; el.classList.add(k); };
    // 마지막 한 번: 내려갔다가 번쩍. 끝까지 들린 순간 쾅
    const finish = (m) => new Promise((ok) => { n = m; num.textContent = n; fin = { t: 0, lv: level(n) - 1, hit: false, ok }; box.classList.add("is-fin"); box.classList.remove("is-last", "is-step"); wake(); setTimeout(ok, 2400); /* 화면이 가려져 그림이 멈춰도 넘어가게 */ });

    const held = (m) => { n = m; const k = level(n); hold = RISE[k - 1]; c.y = e.y = hold; for (let i = 0; i < k; i++) add[i] = 1; heat = .45; box.style.setProperty("--up", clamp(n / top())); box.querySelectorAll("li").forEach((li) => li.classList.toggle("is-on", n >= +li.dataset.n)); wake(); };

    // 상금을 받을 때: 바닥까지 내렸다가 번쩍. 다 들린 순간 up()
    const pump = (ms, up) => { hold = .05; wake(); setTimeout(() => { hold = RISE[level(n) - 1]; c.v += 8; heat = Math.min(1, heat + .05); quake = .7; wake(); up(); }, ms * .42); };

    function move(dt) {
      let goal = hold || clamp(heat * .3 + pulse * (.5 + heat * .3)); rv += (-roll * 300 - rv * 17) * dt; roll = clamp(roll + rv * dt, -.14, .14); pulse *= Math.exp(-dt / .085); if (!hold) heat *= Math.exp(-dt / 1.5); quake *= Math.exp(-dt / .09);
      if (fin) { fin.t += dt; const u = fin.t; goal = u < .3 ? 0 : RISE[fin.lv] + (u > .5 ? Math.sin(u * 46) * .012 : 0); heat = Math.max(heat, u < .3 ? .4 : .35 + fin.lv * .2); if (u > .3 && !fin.go) { fin.go = true; c.v = 9; } if (!fin.hit && u > .44) { fin.hit = true; quake = 1.3; snd("clang", 1, .86); snd(fin.lv > 1 ? "slam" : "thud", .5 + fin.lv * .12); if (fin.lv) snd("good", .5, .95 + fin.lv * .08); buzz([30, 30, 50]); const x = half() + R * .4, y = rest() - hop() * RISE[fin.lv]; dust(W / 2 - x, 12, y); dust(W / 2 + x, 12, y); $(".gy__say").textContent = best && n > best ? "새 기록!" : SAY[fin.lv]; box.classList.add("is-hit"); } if (u > 1.75) fin.ok(); }
      const heavy = level(n); for (let i = 0; i < 2; i++) { const h = dt / 2; c.v += ((goal - c.y) * 900 - c.v * 36) * h; c.y += c.v * h; e.v += ((c.y - e.y) * (520 - heavy * 45) - e.v * (17 - heavy)) * h; e.y += e.v * h; if (e.y < 0) { if (e.v < -1.1) land(e.v < -4); e.y = 0; e.v *= -.22; } if (c.y < 0) { c.y = 0; c.v = 0; } }
      add.forEach((v, i) => { if (v > 0 && v < 1) { add[i] = Math.min(1, v + dt / .2); if (add[i] === 1) { e.v -= 2.5; dust(W / 2 - half() - R * .6, 2, rest()); } } });
      if (!still.matches && !hold && heat > .35 && bits.length < 60 && Math.random() < heat * dt * 50) bits.push({ x: Math.random() * W, y: H * (.8 + Math.random() * .25), vx: (Math.random() - .5) * 30, vy: -H * (.35 + Math.random() * .5), s: 1.2 + Math.random() * 2.2, t: 0, ms: .9 + Math.random() * .7 });
      for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt / b.ms; if (b.t >= 1) { bits.splice(i, 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.puff) { b.vx *= 1 - 3 * dt; b.vy *= 1 - 2 * dt; } }
    }
    function bar(x0, x1, y0, ym, y1, w, a) { // 쇠봉: 굵기 방향으로 빛이 흐름
      const path = (o) => { q.beginPath(); q.moveTo(x0, y0 + o); q.quadraticCurveTo((x0 + x1) / 2, 2 * ym - (y0 + y1) / 2 + o, x1, y1 + o); }; q.lineCap = "butt"; [["#3b4250", 1, 0], ["#8b95a6", .74, -.06], ["#d9e0ea", .4, -.14], ["#ffffff", .14, -.2]].forEach(([f, k, o]) => { path(w * o); q.strokeStyle = f; q.lineWidth = w * k; q.stroke(); });
      if (a) { q.save(); q.setLineDash([1.2, 2]); path(0); q.strokeStyle = "#1e2430"; q.globalAlpha = .28; q.lineWidth = w * .8; q.stroke(); q.restore(); }
    }
    function paint() {
      q.clearRect(0, 0, W, H); const yc = rest() - hop() * c.y, ye = rest() - hop() * e.y, x = half(), w = Math.max(6, R * .115), t = R * .3, hot = heat; q.save(); if (!still.matches) q.translate(Math.sin(last * .09) * quake * R * .05, Math.cos(last * .11) * quake * R * .07);
      const far = 1 - clamp(e.y); [-1, 1].forEach((s) => { q.fillStyle = `rgba(0,0,0,${.22 + .36 * far})`; q.beginPath(); q.ellipse(W / 2 + s * (x + t * 1.2), floor() + R * .02, R * (.62 + (1 - far) * .3), R * .1, 0, 0, TAU); q.fill(); }); q.fillStyle = `rgba(0,0,0,${.1 + .12 * far})`; q.fillRect(W / 2 - x, floor() - R * .03, x * 2, R * .07);
      q.save(); q.translate(W / 2, yc); q.rotate(roll * clamp(c.y * 3)); q.translate(-W / 2, -yc); const bend = (yc - ye) * .5, tilt = clamp((ye - yc) / (x * 1.6), -.16, .16), k = add.filter((v) => v > 0).length;
      [-1, 1].forEach((s) => { q.save(); q.translate(W / 2 + s * x, ye); q.scale(-s, 1); q.rotate(-tilt); // 여기부터 왼쪽 것 기준: 안쪽 면이 x = 0
        bar(-t * (4.9 + .2), 0, 0, 0, 0, w * 1.5); q.fillStyle = "#c9d1dd"; q.fillRect(-t * 5.1 - 2, -w * .9, 4, w * 1.8);
        for (let i = 3; i >= 0; i--) if (add[i] > 0) { const m = sheet[i], u = add[i], z = -t * (i + 1) * 1.06 - (1 - u * (2 - u)) * W * .3; q.globalAlpha = clamp(u * 4); q.drawImage(m, z - (m.w - t) / 2, -m.h / 2, m.w, m.h); q.globalAlpha = 1; }
        const z = -t * k * 1.06 - t * .5; q.fillStyle = "#1a1f29"; q.fillRect(z, -w * 1.15, t * .34, w * 2.3); q.fillStyle = "#ffffff40"; q.fillRect(z, -w * .85, t * .34, w * .5); q.restore(); });
      bar(W / 2 - x + 2, W / 2 + x - 2, ye, yc + bend * .2, ye, w, true); [-1, 1].forEach((s) => { q.fillStyle = "#e6ebf2"; q.fillRect(W / 2 + s * (x - R * .1) - R * .04, ye - w * .95, R * .08, w * 1.9); q.fillStyle = "#5c6677"; q.fillRect(W / 2 + s * (x - R * .1) - R * .04, ye + w * .2, R * .08, w * .75); }); q.restore();
      bits.forEach((b) => { if (b.puff) { q.globalAlpha = (1 - b.t) * .42; const z = b.s * (1 + b.t * 2.4); q.drawImage(PUFF, b.x - z, b.y - z, z * 2, z * 2); } }); q.globalCompositeOperation = "lighter"; bits.forEach((b) => { if (!b.puff) { q.globalAlpha = Math.sin(Math.PI * b.t); q.fillStyle = "#ff8a2a"; q.beginPath(); q.arc(b.x, b.y, b.s * 2, 0, TAU); q.globalAlpha *= .3; q.fill(); q.globalAlpha = Math.sin(Math.PI * b.t); q.fillStyle = "#ffe0a0"; q.beginPath(); q.arc(b.x, b.y, b.s * .7, 0, TAU); q.fill(); } }); q.restore(); q.globalAlpha = 1;
      box.style.setProperty("--heat", (still.matches ? hot * .5 : hot).toFixed(3));
    }
    function frame(now) { if (!box.isConnected) { on = false; return; } const dt = clamp((now - last) / 1000, .001, .04); last = now; if (cv.clientWidth !== W || cv.clientHeight !== H) size(); move(dt); paint(); if (fin || bits.length || (heat > .02 && !hold) || Math.abs(e.v) > .02 || (e.y > .004 && !hold) || Math.abs(rv) > .01 || Math.abs(roll) > .002 || add.some((v) => v > 0 && v < 1)) requestAnimationFrame(frame); else on = false; }
    function wake() { if (on) return; on = true; last = performance.now() - 16; requestAnimationFrame(frame); }
    const face = box.querySelector(".gy__f img"); if (face) face.addEventListener("load", wake, { once: true }); addEventListener("resize", function f() { if (!box.isConnected) return removeEventListener("resize", f); wake(); });
    next(); wake(); return { tap, finish, held, press, next, pump };
  }

  // 온라인에서 상대가 누르는 모습: 받은 횟수(g27)까지 고르게 나눠 누르고, 끝나면 함께 번쩍. end 는 기록(e.taps)이 온 뒤
  function watch(box, name, snd) {
    const S = stage(box, snd);
    let n = 0, want = 0, tm = 0; box.querySelector("header b").textContent = `${name} 운동 중`; box.classList.add("is-watch", "is-go");
    const go = () => { if (!box.isConnected || n >= want) return (tm = 0); S.tap(++n); tm = setTimeout(go, Math.max(28, 150 / (want - n + 1))); };
    return { put(v) { if (v[0] !== "g" || !box.isConnected) return; want = Math.min(E.gym.max, +v.slice(1) || 0); if (want - n > 12) n = want - 1; /* 늦게 들어와 처음 받은 것 */ if (!tm) go(); }, async end(e) { clearTimeout(tm); tm = 1; if (!box.isConnected || e.k !== "gym") return; CM.town.shown = performance.now(); await S.finish(e.taps); } };
  }
  const rest = (box, q, snd) => stage(box, snd).held(q.taps);
  function mash(box, o) { // o = { done(taps), snd, tell(글) 온라인에서 상대에게 보일 횟수 }
    const Y = E.gym, S = stage(box, o.snd), $ = (s) => box.querySelector(s), head = $("header b"), t = $(".gy__t"), left = t.querySelector("b"), cd = $(".gy__cd"); let n = 0, t0 = 0, over = false, side = 1;
    const end = async () => { if (over) return; over = true; root.removeEventListener("keydown", key, true); if (!box.isConnected) return; head.textContent = "운동 끝!"; t.style.setProperty("--t", 0); left.textContent = 0; CM.town.shown = performance.now(); await S.finish(n); if (box.isConnected) o.done(n); };
    const run = () => { if (over) return; const u = (performance.now() - t0) / (Y.seconds * 1000); if (!box.isConnected || u >= 1) return end(); const s = Math.ceil((1 - u) * Y.seconds); if (left.textContent !== String(s)) { left.textContent = s; if (s === 1) { box.classList.add("is-last"); head.textContent = "마지막 1초!"; o.snd("tick", .7, 1.3); buzz(40); } } t.style.setProperty("--t", 1 - u); requestAnimationFrame(run); };
    // 셋 · 둘 · 하나: 손을 올리고 기다림. 이때 누른 것은 세지 않음
    const count = (k) => { if (!box.isConnected) return root.removeEventListener("keydown", key, true); cd.textContent = k || "시작!"; cd.classList.remove("is-in"); void cd.offsetWidth; cd.classList.add("is-in"); o.snd(k ? "tick" : "good", .6, k ? 1.15 - k * .08 : 1.1); if (k) return setTimeout(count, COUNT, k - 1); t0 = performance.now(); box.classList.add("is-go"); S.next(); run(); };
    const hit = (k, x, y) => {
      if (over) return; side = k || -side; if (!t0) return S.press(side);
      n = Math.min(Y.max, n + 1); S.tap(n, side); o.tell("g" + n); buzz(8);
      if (x != null && !still.matches) { const r = D.createElement("i"); r.className = "gy__p"; r.style.left = x + "px"; r.style.top = y + "px"; box.append(r); setTimeout(() => r.remove(), 320); }
    };
    const key = (e) => { const k = { " ": 0, Enter: 0, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k == null) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) hit(k); };
    $(".gy__next").innerHTML = PAD === "one" ? "<span>준비! 손가락을 올려요</span>" : "<span>준비! 두 엄지를 올려요</span>"; setTimeout(count, 350, 3);
    box.addEventListener("pointerdown", (e) => { e.preventDefault(); const r = box.getBoundingClientRect(), x = e.clientX - r.left; hit(PAD === "one" ? 0 : x < r.width / 2 ? -1 : 1, x, e.clientY - r.top); }); box.addEventListener("contextmenu", (e) => e.preventDefault()); root.addEventListener("keydown", key, true);
  }
  /* 상금 받기(사용자 2027-01-02 「돈계산 저렇게 수학처럼 하는게 맞나. 게임성있게 바꿔」): 식을 보여 주지 않음. 주사위 수만큼 역기를 들고, 들 때마다 돈이 터져 나오며 금액이 오름 → 보너스가 하나씩 쾅 찍힐 때마다 금액이 불어남. 누르면 바로 끝으로
     e = 기록(sum 드는 횟수 · per 한 번에 · amt) · o = { char, seat, extra: [[이름, 글, 배수]], snd, rate, fly 지폐 그림 } */
  async function pay(e, o) {
    const box = D.createElement("article"), T = (ms) => ms / o.rate, M0 = (v) => M(Math.round(v / 2) * 2); box.className = "gy is-go is-rest is-pay"; box.setAttribute("role", "status"); box.setAttribute("aria-label", `헬스 404 상금 ${M(e.amt)}`);
    box.innerHTML = `<div class="gy__bg" style="background-image:url(${BACK})"></div><div class="gy__hot"></div><canvas aria-hidden="true"></canvas><output class="gy__n" hidden></output><div class="gy__fl"></div>
      <header><i class="gy__f">${A.face(o.seat, o.char)}</i><p><small>헬스 404</small><b>${e.sum}번 들어요!</b></p></header><ul class="gy__pips">${"<li></li>".repeat(e.sum)}</ul><strong class="gy__won">0원</strong><ul class="gy__x">${o.extra.map(chip).join("")}</ul>`;
    D.body.append(box); const S = stage(box, o.snd), won = box.querySelector(".gy__won"), pips = [...box.querySelectorAll(".gy__pips li")], chips = [...box.querySelectorAll(".gy__x li")]; S.held(e.taps); let skip = false; box.addEventListener("pointerdown", () => { skip = true; });
    const wait = async (ms) => { for (const end = performance.now() + T(ms); !skip && performance.now() < end;) await new Promise((r) => setTimeout(r, 16)); }, again = (el, k) => { el.classList.remove(k); void el.offsetWidth; el.classList.add(k); };
    const burst = (n) => { if (still.matches) return; for (let i = 0; i < n; i++) { const b = D.createElement("i"), a = Math.random() * Math.PI - Math.PI, far = .2 + Math.random() * .36; b.className = "gy__bill"; b.style.cssText = `--x:${Math.cos(a) * far * 100}vmax;--y:${Math.sin(a) * far * 62}vmax;--r:${Math.random() * 900 - 450}deg;--ms:${620 + Math.random() * 380}ms;background-image:url(${o.fly})`; box.append(b); setTimeout(() => b.remove(), 1050); } };
    let v = 0; await wait(380);
    for (let i = 0; i < e.sum && !skip; i++) { // 뒤로 갈수록 빨라짐
      const ms = Math.max(150, 300 - i * 18); S.pump(T(ms), () => { if (skip) return; v += e.per; won.textContent = M(v); pips[i].classList.add("is-on"); again(won, "is-hit"); o.snd("lift", .8, .9 + i * .05); o.snd("coin", .3, .95 + i * .04); buzz(12); burst(3 + (i >> 2)); }); await wait(ms);
    }
    v = e.per * e.sum; pips.forEach((x) => x.classList.add("is-on")); won.textContent = M(v); await wait(320);
    for (let i = 0; i < chips.length && !skip; i++) { // 보너스: 도장이 날아와 찍히고 숫자가 차르르 불어남
      const from = v, to = i === chips.length - 1 ? e.amt : v * o.extra[i][2], st = D.createElement("b"); st.className = "gy__st"; st.innerHTML = `<small>${o.extra[i][0]}</small>${o.extra[i][1]}`; box.append(st); await wait(210);
      chips[i].classList.add("is-on"); again(box, "is-bang"); o.snd("slam", .6, 1 + i * .08); o.snd("good", .4, 1 + i * .1); buzz([20, 20, 40]); burst(9 + i * 3); const t0 = performance.now(), dur = T(360); while (!skip && performance.now() - t0 < dur) { won.textContent = M0(from + (to - from) * ((performance.now() - t0) / dur)); await new Promise((r) => requestAnimationFrame(r)); }
      v = to; won.textContent = M0(v); again(won, "is-hit"); await wait(300); st.remove();
    }
    chips.forEach((x) => x.classList.add("is-on")); won.textContent = M(e.amt); box.classList.add("is-end"); o.snd("slam", .5, .9); o.snd("coin", .5); burst(16); await new Promise((r) => setTimeout(r, skip ? 650 : T(1000))); box.classList.add("is-out"); setTimeout(() => box.remove(), 220);
  }
  Object.assign(CM.town, { pay, gymHtml: html, rest, mash, watch, shown: -1e9 });
})(globalThis);
