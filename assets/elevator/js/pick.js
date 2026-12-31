/**
 * 심야 승강기 — 난이도 화면 시안 둘(화면팀 24). 주소 끝의 ?pick=1 · ?pick=2 로 봄. 그림은 있는 것만 씀
 *   1 세 층   층마다 뚫린 창 셋. 아래로 갈수록 다가와 있음
 *   2 버튼 판 큰 쇠 단추 셋. 닦인 철판에 등 뒤의 사람이 비침
 */
window.EV = window.EV || {};
EV.pick = (function () {
  const kind = +new URLSearchParams(location.search).get("pick") || 0, box = document.querySelector("#pick"); if (!kind || !box) return { on() {} };
  const NAME = { normal: ["노말", 30], night: ["나이트메어", 40], hell: ["헬", 50] }, KEY = Object.keys(NAME), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const pic = {}, load = (n) => pic[n] || (pic[n] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/${n}.webp`; }));
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
  const cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); box.prepend(cv); box.dataset.look = kind;
  const g = cv.getContext("2d", { willReadFrequently: true }), p = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  /** 작은 판으로 옮긴 그림. f(r,g,b,x,y) 로 빛깔을 다시 정함 */
  function shade(im, w, h, f, sx = 0, sy = 0, sw = im.width, sh = im.height) { const [c, k] = mk(w, h); k.imageSmoothingQuality = "high"; k.drawImage(im, sx, sy, sw, sh, 0, 0, w, h); const d = k.getImageData(0, 0, w, h), q = d.data; for (let i = 0; i < q.length; i += 4) { if (!q[i + 3]) continue; const o = f(q[i], q[i + 1], q[i + 2], (i / 4) % w, (i / 4 / w) | 0); q[i] = o[0]; q[i + 1] = o[1]; q[i + 2] = o[2]; if (q[i + 3] < 110) q[i + 3] = 0; else q[i + 3] = 255; } k.putImageData(d, 0, 0); return c; }
  const grey = (r, a, b, s) => { const l = r * .3 + a * .59 + b * .11; return [l + (r - l) * s, l + (a - l) * s, l + (b - l) * s]; };
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** 닳은 흰 페인트 글씨. wear 는 벗겨진 정도 */
  function paint(s, x, y, size, col, wear, bold, right) {
    const [c, k] = mk(size * s.length + 8, size + 6); k.font = `${size}px ${bold ? "EVbold" : "EVdot"}`; k.textBaseline = "top"; k.fillText(s, 1, 2); const w = Math.ceil(k.measureText(s).width), d = k.getImageData(0, 0, c.width, c.height).data; if (right) x -= w;
    for (let b = 0; b < c.height; b++) for (let a = 0; a < c.width; a++) if (d[(b * c.width + a) * 4 + 3] > 120) { p(x + a, y + b + 1, 1, 1, "rgb(2 3 3/.7)"); const q = 1 - rnd() * wear; p(x + a, y + b, 1, 1, `rgb(${col.map((v) => v * q | 0)})`); } return w;
  }
  function drip(x, y, n, l, a = .8) { for (let i = 0; i < n; i++) { const X = Math.round(x + (rnd() - .5) * n * 1.6), h = 4 + rnd() * rnd() * l | 0, w = rnd() < .3 ? 2 : 1; for (let k = 0; k < h; k++) { const v = 58 + rnd() * 16 - k / h * 20; p(X, y + k, w, 1, `rgb(${v | 0} 9 8/${a * (1 - k / h * .6)})`); } if (rnd() < .5) p(X, y + h, w, 2, `rgb(70 10 9/${a})`); } }
  function blot(x, y, r, a = .8) { for (let i = 0; i < r * r * 2; i++) { const q = rnd() * 6.28, m = Math.pow(rnd(), .7) * r * (1 + .5 * Math.sin(q * 3 + x)), v = 40 + rnd() * 26; p(x + Math.cos(q) * m * 1.3 | 0, y + Math.sin(q) * m | 0, 1, 1, `rgb(${v | 0} 8 7/${a})`); } }
  function rust(x, y, w, h, n) { for (let i = 0; i < n; i++) { let a = x + rnd() * w, b = y + rnd() * h; const v = 48 + rnd() * 40; for (let k = 0; k < 10 + rnd() * 30; k++) { p(a | 0, b | 0, 1, 1, `rgb(${v | 0} ${v * .5 | 0} ${v * .28 | 0}/.45)`); a += (rnd() - .5) * 3; b += (rnd() - .4) * 3; if (a < x || a >= x + w || b < y || b >= y + h) break; } } }
  const scratch = (x, y, l, dx) => { for (let j = 0; j < 4; j++) { let X = x + j * 6 + rnd() * 2, n = l * (.7 + rnd() * .5); for (let k = 0; k < n; k++) { p(X | 0, y + k | 0, 1, 1, "rgb(3 5 5/.8)"); p((X | 0) + 1, y + k | 0, 1, 1, "rgb(176 186 178/.2)"); X += dx + (rnd() - .5) * .3; } } };
  function plate(x, y, w, h, k, sd) { EV.cab.steel(p, x, y, w, h, k, sd, cv.height * 2); EV.cab.bevel(p, x, y, w, h, true); for (const [a, b] of [[4, 4], [w - 7, 4], [4, h - 7], [w - 7, h - 7]]) { p(x + a, y + b, 3, 3, "#0b100f"); p(x + a, y + b, 2, 2, "#76817b"); } }
  function dither() { const d = g.getImageData(0, 0, cv.width, cv.height), q = d.data, w = cv.width; for (let i = 0; i < q.length; i += 4) { const n = i / 4, t = (BAY[((n / w | 0) & 3) * 4 + (n % w & 3)] / 16 - .5) * 7; for (let j = 0; j < 3; j++) q[i + j] = Math.round((q[i + j] + t) / 7) * 7; } g.putImageData(d, 0, 0); }
  let at = 1; const put = (e, x, y, w, h) => Object.assign(e.style, { position: "absolute", left: x * at + "px", top: y * at + "px", width: w * at + "px", height: h * at + "px" });

  /** 시안 1: 층 하나의 창. who = [그림, 가운데 x(0~1), 키(점), 발 y, 밝기] */
  async function floor(x, y, w, h, o) {
    const im = await load("hall/" + o.hall), sw = im.width * o.zoom, sh = sw * h / w, t = o.tint, r = Math.hypot(w * .62, h * .8);
    const back = shade(im, w, h, (a, b, c, i, j) => { const q = grey(a, b, c, .45), v = Math.max(.05, 1 - Math.hypot(i - w / 2, (j - h * .45) * 1.1) / r) * o.k; return q.map((e, n) => Math.max(0, e - 6) * v * t[n]); }, im.width / 2 - sw / 2, im.height * .43 - sh * o.mid, sw, sh);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(back, x, y);
    for (const [n, px, tall, foot, k, sx = 0, sy = 0, s1 = 1, s2 = 1, flip] of o.who) { const f = await load(n), W = f.width * s1, H = f.height * s2, a = Math.round(tall * W / H), c = shade(f, a, tall, (r1, g1, b1, i, j) => grey(r1, g1, b1, .5).map((e, m) => e * t[m] * (typeof k === "function" ? k(i / a, j / tall) : k)), f.width * sx, f.height * sy, W, H); const X = Math.round(x + w * px - a / 2), Y = y + foot - tall; if (flip) { g.save(); g.translate(X * 2 + a, 0); g.scale(-1, 1); g.drawImage(c, X, Y); g.restore(); } else g.drawImage(c, X, Y); }
    g.restore();
  }
  async function one(W, H, st, sb) {
    EV.cab.steel(p, 0, 0, W, H, .3, 11, H); const mh = 38, m0 = st + 6, y0 = m0 + mh + 8, foot = 34, step = Math.floor((H - sb - foot - y0) / 3), ph = 36, wh = step - ph - 6;
    const F = [
      { hall: "h01t-0", zoom: .8, mid: .52, k: .95, tint: [.86, .95, .9], who: [["who/walker-b", .44, 56, wh * .8 | 0, .8]] },
      { hall: "h05t-0", zoom: .74, mid: .5, k: .55, tint: [.84, .9, .92], who: [["who/dart", .2, 74, wh * .92 | 0, .16], ["who/miss", .62, 190, wh + 88, (i, j) => 1.05 - j * 1.1], ["who/gaunt", .4, 92, wh + 4, .2]] },
      { hall: "h34t-0", zoom: .8, mid: .5, k: .95, tint: [1.1, .3, .25], who: [["who/dart", .6, 140, wh + 60, .55], ["who/wet", .93, 165, wh + 62, .7], ["who/gaunt", .1, 160, wh + 56, .5], ["who/gasp", .77, 172, wh + 72, .75], ["screen/fr-face", .3, 236, wh + 96, (i, j) => .92 - .25 * j]] }];
    for (let i = 0; i < 3; i++) {
      const y = y0 + i * step, x = 9, w = W - 18; await floor(x, y, w, wh, F[i]);
      EV.cab.bevel(p, x - 1, y - 1, w + 2, wh + 2, false); EV.cab.bevel(p, x - 3, y - 3, w + 6, wh + 6, true);
      p(W / 2 - 3 | 0, y, 6, wh, "#0c1110"); p((W / 2 | 0) - 3, y, 1, wh, "#2e3835"); p((W / 2 | 0) + 2, y, 1, wh, "#050707"); p(W / 2 | 0, y, 1, wh, "#020303");
      const Y = y + wh + 3; plate(5, Y, W - 10, ph - 6, [.62, .52, .42][i], 31 + i); rust(5, Y, W - 10, ph - 6, [10, 40, 90][i]);
      p(12, Y + 4, 47, ph - 14, "#050706"); EV.cab.bevel(p, 11, Y + 3, 49, ph - 12, false); g.drawImage(EV.cab.digits(NAME[KEY[i]][1], 3), 19, Y + 5);
      if (i === 1) drip(W - 30, Y, 10, 26); if (i === 2) { blot(W - 34, Y + 8, 13); drip(W - 40, Y + 6, 22, 40); blot(76, Y + 22, 7); }
      paint(NAME[KEY[i]][0], 70, Y + 2, 24, [[214, 216, 200], [206, 188, 174], [196, 60, 46]][i], [.2, .35, .3][i], true);
      put(box.querySelector(`[data-level="${KEY[i]}"]`), 0, y - 3, W, step);
    }
    plate(5, m0, W - 10, mh, .5, 3); put(document.querySelector("#type"), 5, m0, W - 10, mh); put(document.querySelector("#unpick"), W / 2 - 40, H - sb - foot, 80, foot);
  }

  /** 시안 2: 둥근 쇠 단추 */
  function knob(cx, cy, d, k0, num, lv) {
    const R = d / 2; for (let b = -8; b < d + 8; b++) for (let a = -8; a < d + 8; a++) {
      const u = (a + .5 - R) / R, v = (b + .5 - R) / R, q = Math.hypot(u, v), X = Math.round(cx - R) + a, Y = Math.round(cy - R) + b; if (q > 1.14) continue; if (q > 1) { p(X, Y, 1, 1, `rgb(3 5 5/${.85 * (1.14 - q) / .14 + .1})`); continue; }
      const l = -(u * .4 + v) * .55, n = (rnd() - .5) * .08; let k = q > .95 ? .12 : q > .82 ? 1.15 + l * 1.1 : q > .77 ? .2 : .72 + l * .42 + n; if (q < .77 && lv) { const s = Math.sin(a * .19 + lv * 9 + Math.sin(b * .23) * 1.7) + Math.sin(b * .17 + a * .07 + Math.sin(a * .31)) + (q - .45) * 1.6 + (rnd() - .5) * 1.5; if (s > 2.2 - lv * .55) { const m = 46 * k0 * k + rnd() * 14; p(X, Y, 1, 1, `rgb(${m * 1.35 | 0} ${m * .72 | 0} ${m * .42 | 0})`); continue; } } k *= k0; p(X, Y, 1, 1, `rgb(${84 * k | 0} ${94 * k | 0} ${90 * k | 0})`); }
    const n = EV.cab.digits(num, 6), D = n.getContext("2d").getImageData(0, 0, n.width, n.height).data, x0 = Math.round(cx - n.width / 2), y0 = Math.round(cy - n.height / 2); for (let b = 0; b < 7; b++) for (let a = 0; a < 11; a++) if (D[((b * 6 + 2) * n.width + a * 6 + 2) * 4] > 200) { p(x0 + a * 6, y0 + b * 6 + 1, 6, 6, "rgb(196 208 196/.35)"); }
    for (let b = 0; b < 7; b++) for (let a = 0; a < 11; a++) if (D[((b * 6 + 2) * n.width + a * 6 + 2) * 4] > 200) p(x0 + a * 6, y0 + b * 6, 6, 6, "#050807");
  }
  async function two(W, H, st, sb) {
    EV.cab.steel(p, 0, 0, W, H, .92, 17, H); const mh = 38, m0 = st + 6, foot = 34, y0 = m0 + mh + 10, step = Math.floor((H - sb - foot - y0) / 3), d = Math.min(118, step - 26), cx = 78;
    /* 철판에 비친 사람: 결을 따라 위아래로 번지고 어두움 */
    const f = await load("who/miss"), fh = Math.round(H * 1.36), fw = Math.round(f.width / f.height * fh), c = shade(f, fw, fh, (r, a, b) => grey(r, a, b, .2)), fx = Math.round(W * .72 - fw / 2), fy = y0 - 22, D = c.getContext("2d").getImageData(0, 0, fw, fh).data, S = g.getImageData(0, 0, W, H), q = S.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let l = 0, al = 0, n = 0; for (let k = -4; k <= 4; k += 2) for (let e = -1; e <= 1; e++) { const X = x - fx + e * 2, Y = y - fy + k + ((x * 7) % 5) - 2; n++; if (X < 0 || Y < 0 || X >= fw || Y >= fh) continue; const i = (Y * fw + X) * 4; if (D[i + 3]) { al++; l += D[i]; } } al /= n; l = al ? l / n : 0; const i = (y * W + x) * 4, v = 1 - .8 * al + l / 165, edge = .42 + .58 * Math.max(0, 1 - Math.hypot((x - W * .62) / W, (y - H * .3) / H * 1.1) * 1.15); for (let j = 0; j < 3; j++) q[i + j] *= v * edge; } g.putImageData(S, 0, 0);
    rust(0, H * .55, W, H * .45, 120); rust(0, 0, 14, H, 60);
    for (let i = 0; i < 3; i++) {
      const cy = y0 + step * i + step / 2 | 0, [nm, no] = NAME[KEY[i]]; if (i === 2) { blot(cx + 30, cy + 26, 34, .7); scratch(cx + 66, cy - 46, 74, -.25); scratch(cx + 92, cy + 14, 50, .2); } if (i === 1) scratch(cx + 72, cy + 18, 40, .15);
      knob(cx, cy, d, [1.05, .82, .62][i], no, i * .8);
      if (i === 1) { drip(cx + 24, cy + d / 2 - 14, 9, 44); } if (i === 2) { blot(cx - 26, cy - 24, 15, .75); drip(cx - 6, cy + d / 2 - 22, 34, 60); }
      paint(nm, cx + d / 2 + 14, cy + d / 2 - 30, 24, [[222, 224, 208], [214, 196, 180], [200, 58, 44]][i], [.15, .35, .3][i], true);
      put(box.querySelector(`[data-level="${KEY[i]}"]`), 4, y0 + step * i, W - 8, step);
    }
    /* 50 단추를 뒤에서 잡고 나오는 손가락 */
    const cy = y0 + step * 2.5 | 0, h = await load("who/gap-hand"), hh = 74, hw = Math.round(h.width / h.height * hh), hc = shade(h, hw, hh, (r, a, b, x) => grey(r, a, b, .3).map((v, n) => v * (.42 - .22 * x / hw) * [1, .97, .94][n])); g.save(); g.translate(cx - d / 2 + 14, cy - 34); g.scale(-1, 1); g.drawImage(hc, -hw + 22, 0); g.restore();
    plate(5, m0, W - 10, mh, .62, 3); put(document.querySelector("#type"), 5, m0, W - 10, mh); put(document.querySelector("#unpick"), W / 2 - 40, H - sb - foot, 80, foot);
  }
  async function draw() {
    const w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1, n = Math.max(1, Math.round(w * dpr / 270)); at = n / dpr; const W = Math.ceil(w / at), H = Math.ceil(h / at), cs = getComputedStyle(box), px = (v) => (parseFloat(cs.getPropertyValue(v)) || 0) / at; cv.width = W; cv.height = H; Object.assign(cv.style, { width: W * at + "px", height: H * at + "px" }); seed = 5;
    await Promise.all([document.fonts.load("24px EVbold", "노말"), document.fonts.load("24px EVdot", "노말")]); const pr = getComputedStyle(document.querySelector("#top")); await (kind === 1 ? one : two)(W, H, Math.round(px("--st")), Math.round(px("--sb"))); dither();
  }
  draw(); addEventListener("resize", draw); return { draw };
})();
