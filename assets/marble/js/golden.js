/**
 * CREW MARBLE — 황금찬스 열기(사용자 2026-12-29 「황금찬스라는 이펙트가 있어야」 「좀 더 게임성 있게는 안되나」)
 *   덮인 황금카드를 세 번 두드리면 금이 점점 번짐 → 잠깐 멈췄다가 산산조각 → 「황금찬스!」 → 진짜 카드가 돌며 튀어나옴
 *   내 차례만 직접 두드림. 치는 방법은 카드를 톡톡 치는 작은 손과 동그라미 가운데의 TAP 으로 알림(첫 번을 치면 사라짐. 한글로 쓰지 말 것, 사용자 「두드려!는 너무 오글거리는데」). 두드리지 않아도 조금 뒤 저절로 이어지므로 경기가 멈추지 않음. 상대 · 컴퓨터 차례는 빠르게 저절로
 * 결과 · 규칙은 모름(카드는 이미 정해져 있음). 부르는 것은 app.js 의 chance, 시간은 tempo.js 의 golden, 모양은 css/card3d.css 맨 아래
 * 금 · 빛 · 조각은 사용자가 만든 그림(effects/gold-*.webp, 굽는 도구 scripts/marble/goldart.py). 코드로 금을 그리지 말 것(사용자 「조잡한데」)
 * 조각은 한 번만 잘라 두고(작은 캔버스) 옮기기만 함. 매 장면 shadowBlur · clip 을 쓰지 말 것(휴대폰 버벅거림)
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)"), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  const CX = .5, CY = .735; let sheet = null; // 금이 시작되는 자리(카드 너비 = 1, 높이 = 1.5)
  const cells = (src, n, list, size) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(list.reduce((m, k) => { const c = D.createElement("canvas"), s = im.width / n; c.width = c.height = size; c.getContext("2d").drawImage(im, (k % n) * s, Math.floor(k / n) * s, s, s, 0, 0, size, size); m[k] = c; return m; }, {})); im.onerror = () => ok(null); im.src = src; });
  const pre = (src) => { const im = new Image(); im.src = src; return im.decode().catch(() => {}); };
  const load = () => sheet || (sheet = Promise.all([cells("effects/fx-light.webp?v=1", 3, [0, 1, 2, 7], 320), cells("effects/gold-shards.webp?v=1", 4, [...Array(16).keys()], 240), pre("effects/gold-crack.webp?v=1"), pre("effects/gold-glow.webp?v=1"), pre("effects/tap-hand.webp?v=2"), pre("effects/tap-ring.webp?v=1")]));

  // 튀어 나가는 조각(사용자 그림 gold-shards.webp 의 4 × 4 칸): [칸, 카드 안의 자리 x · y(너비 = 1), 크기]. 모서리 조각은 제 모서리에서
  const BITS = [[0, .2, .2, .62], [2, .8, .2, .62], [4, .2, 1.3, .62], [7, .8, 1.3, .62], [1, .5, .3, .6], [6, .5, 1.2, .6], [5, .14, .75, .55], [3, .86, .72, .5], [1, .3, .95, .5], [6, .72, .98, .5], [8, .36, .55, .5], [9, .66, .5, .5], [10, .5, .75, .5], [11, .4, .85, .46]];
  for (let i = 0; i < 16; i++) BITS.push([8 + i % 8, .5 + Math.cos(i * 2.4) * .3, .74 + Math.sin(i * 2.4) * .42, .2 + (i % 4) * .05]);

  // 화면 전체 캔버스 한 장: 조각 · 불티 · 금종이. 다 떨어지면 스스로 사라짐
  function sky(fx) {
    const c = D.createElement("canvas"), k = Math.min(2, root.devicePixelRatio || 1), W = innerWidth, H = innerHeight, g = c.getContext("2d"), L = []; c.className = "gzc"; c.width = W * k; c.height = H * k; D.body.append(c); let last = performance.now(), idle = 0, dead = false;
    const draw = (now) => {
      if (dead) return; const dt = Math.min(.04, (now - last) / 1000); last = now; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i]; if ((p.wait -= dt) > 0) continue; p.t += dt; const v = p.t / p.life; if (v >= 1) { L.splice(i, 1); continue; }
        p.vy += (p.g || 0) * dt; const drag = Math.pow(p.drag || 1, dt * 60); p.vx *= drag; p.vy *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; const s = p.s0 + (p.s1 - p.s0) * (1 - (1 - v) * (1 - v)); g.globalAlpha = Math.min(1, (1 - v) * (p.fade || 3)); g.globalCompositeOperation = p.add ? "lighter" : "source-over";
        if (p.dot) { const a = Math.atan2(p.vy, p.vx), l = Math.min(p.dot * 7, Math.hypot(p.vx, p.vy) * .035) + p.dot; g.setTransform(k * Math.cos(a), k * Math.sin(a), -k * Math.sin(a), k * Math.cos(a), k * p.x, k * p.y); g.fillStyle = p.color; g.fillRect(-l, -p.dot / 2, l, p.dot); continue; }
        const co = Math.cos(p.r) * k, si = Math.sin(p.r) * k, f = p.flip ? Math.cos(p.t * p.flip) : 1; g.setTransform(co * s, si * s, -si * s * f, co * s * f, k * p.x, k * p.y);
        if (p.c) g.drawImage(p.c, -p.w / 2, -p.h / 2, p.w, p.h); else { g.fillStyle = f > 0 ? p.color : p.dark; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      }
      if (L.length) idle = 0; else if (++idle > 240) return end(); requestAnimationFrame(draw);
    }, end = () => { dead = true; c.remove(); }; requestAnimationFrame(draw);
    const add = (o) => L.push(Object.assign({ t: 0, wait: 0, life: 1, vx: 0, vy: 0, r: 0, vr: 0, s0: 1, s1: 1 }, o)), pic = (n, x, y, w, o) => fx && add(Object.assign({ c: fx[n], x, y, w, h: w, add: true }, o));
    return { end, W, H, add, pic,
      sparks(x, y, n, sp) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = sp * rnd(.35, 1); add({ dot: rnd(1.6, 3.6), color: ["#fff", "#ffe88a", "#ffc53a"][i % 3], x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .2, g: sp * 1.6, drag: .965, life: rnd(.35, .8), add: true }); } },
      paper(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0), v = rnd(.5, 1.5) * H, w = rnd(5, 11) * Math.max(1, H / 600); add({ color: ["#ffe27a", "#ffc93c", "#fff3c0", "#f3a91e"][i % 4], dark: "#b97712", w, h: w * rnd(.5, .9), x: x + rnd(-40, 40), y, vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v, g: H * .95, drag: .955, r: rnd(0, 6), vr: rnd(-5, 5), flip: rnd(6, 13), life: rnd(1.6, 2.9), fade: 4 }); } },
      burst(bits, box) { if (!bits) return; const u = box.width, cx = box.left + u * CX, cy = box.top + u * CY; BITS.forEach(([n, bx, by, z], i) => { const x = box.left + bx * u, y = box.top + by * u, dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, big = i < 14, v = H * (big ? rnd(1.05, 1.6) : rnd(1.3, 2.2)); add({ c: bits[n], w: z * u, h: z * u, x, y, vx: dx / d * v * 1.15, vy: dy / d * v - H * .3, g: H * 1.7, drag: .975, r: big ? 0 : rnd(0, 6), vr: rnd(1.5, big ? 4 : 9) * (dx < 0 ? -1 : 1), s0: 1, s1: big ? rnd(1.1, 2) : rnd(.8, 1.5), life: big ? rnd(.7, .95) : rnd(.9, 1.3), fade: 4 }); }); } };
  }

  // card: 덮인 카드(.c3--gold) · o { mine, k: 줄임, snd, sleep, rate, shake, shout }
  async function open(card, o) {
    const T = CM.tempo.golden, say = () => o.shout("황금찬스!", { cls: "is-golden", ms: T.word * o.k }), body = card.querySelector(".c3__t"), face = card.querySelector(".ch__b"); if (still.matches || !body || !face) { o.snd("gold", .7); await say(); return; }
    const [fx, bits] = await Promise.race([load(), o.sleep(900)]) || [], S = sky(fx), box = () => face.getBoundingClientRect(); face.insertAdjacentHTML("beforeend", '<i class="gzk"></i><i class="gzg"></i>');
    let hit = null, at = null, ready = 0; const down = (e) => { if (e.target.closest && e.target.closest("button")) return; at = [e.clientX, e.clientY]; if (hit) { hit(); hit = null; } else ready = Math.min(2, ready + 1); }; // 빠르게 연달아 두드린 것도 셈
    if (o.mine) { root.addEventListener("pointerdown", down, true); card.insertAdjacentHTML("beforeend", `<div class="gzt"><i></i><b><img src="effects/tap-ring.webp?v=1" alt="TAP"></b><img src="effects/tap-hand.webp?v=2" alt=""></div>`); }
    const done = () => root.removeEventListener("pointerdown", down, true); card.classList.add("is-charge"); card.style.setProperty("--lit", .25); o.snd("rise", .4);
    try {
      for (let n = 1; n <= 3; n++) {
        at = null; if (ready) { ready--; await o.sleep(70); } else await Promise.race([o.sleep((o.mine ? (n === 1 ? T.first : T.tap) : T.auto) * o.k), new Promise((ok) => { hit = ok; })]); hit = null; if (!card.isConnected) return S.end();
        const b = box(), x = at ? at[0] : b.left + b.width * CX, y = at ? at[1] : b.top + b.width * CY; card.style.setProperty("--lit", .25 + n * .25); card.dataset.hit = n; o.snd("knock", .7, .9 + n * .14); o.snd("hit", .3 + n * .1, .8 + n * .15); o.shake(1.5 + n * 1.5);
        S.pic(2, x, y, b.width * (.8 + n * .25), { life: .34, s0: .5, s1: 1.25, r: rnd(0, 1), fade: 2 }); S.sparks(x, y, 12 + n * 10, S.H * (.7 + n * .3)); body.animate([{ scale: 1 }, { scale: .9 - n * .015, rotate: `${n % 2 ? -2.5 : 2.5}deg`, offset: .22 }, { scale: 1.03 + n * .015, offset: .6 }, { scale: 1 + n * .012 }], { duration: 230, easing: "ease-out", fill: "forwards" }); if (navigator.vibrate) try { navigator.vibrate(12 + n * 8); } catch (e) {}
      }
      done(); card.classList.add("is-held"); await o.sleep(T.hold); if (!card.isConnected) return S.end(); // 터지기 직전의 짧은 멈춤
      const b = box(), x = innerWidth / 2, y = b.top + b.height / 2, u = b.height; card.classList.add("is-broken"); S.burst(bits, b); S.pic(0, x, y, u * 2.3, { life: .55, s0: .4, s1: 1.35, vr: .5, fade: 1.6 }); S.pic(1, x, y, u * 1.5, { life: .6, s0: .25, s1: 2.4, fade: 1.8 }); S.pic(1, x, y, u * 1.1, { wait: .09, life: .7, s0: .25, s1: 2.6, fade: 1.6 }); S.pic(7, x, y, u * 1.9, { life: .95, s0: .3, s1: 1.7, fade: 1.8 }); S.sparks(x, y, 70, S.H * 2.4); S.paper(x, y, 90);
      o.snd("slam", .75); if (CM.sound.cry) CM.sound.cry("golden"); /* 진행자 「황금찬스!」 */ o.snd("gold", .75); o.snd("firework", .35); o.shake(9); if (navigator.vibrate) try { navigator.vibrate([40, 30, 60]); } catch (e) {} await say(); if (!card.isConnected) return; const q = card.getBoundingClientRect(); S.pic(0, q.left + q.width / 2, q.top + q.height / 2, u * 1.6, { life: .5, s0: .3, s1: 1.2, fade: 1.6 }); card.classList.add("is-born"); body.getAnimations().forEach((a) => a.effect.target === body && a.playState === "finished" && a.cancel());
    } finally { done(); }
  }
  CM.golden = { open, load };
})(globalThis);
