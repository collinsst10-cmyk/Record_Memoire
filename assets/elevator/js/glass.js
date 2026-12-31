/**
 * 심야 승강기 — 유리 위에 곱게 그리는 층(화면팀 6, 콜린스 2026-12-31 「도트느낌 너무 고수 안 해도 된다, 무섭게 하자」)
 * 도트 화면(stage.js) 위에 기기 화소로 겹침. 문짝 유리 두 장 안에만 그려지고 창틀은 덮지 않음
 *   김     숨이 닿은 자리가 뿌옇고 뒤가 흐릿하게 보임(뒤 화면을 실제로 흐림). 손이 닿으면 닦임
 *   피     두께를 가진 물처럼: 얇으면 비치고, 두꺼우면 검고, 방울은 무거워지면 흘러내리고, 가장자리는 진하고 빛을 받음
 *   그림   손 · 얼굴을 유리 바로 뒤에 놓음
 * EV.glass.fit(문 그림, 왼쪽, 위, 점 크기) · draw(t) 는 stage.js 가 부름. 나머지는 장면(taken.js)이 부름
 */
window.EV = window.EV || {};
EV.glass = (function () {
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, FW = 168;                    // FW 유리 한 장의 피 · 김을 셈하는 칸 수(가로)
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }, g2 = (c, r) => c.getContext("2d", r ? { willReadFrequently: true } : undefined);
  const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }, noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = ss(x - a), v = ss(y - b), p = hash(a, b), q = hash(a + 1, b), r = hash(a, b + 1), s = hash(a + 1, b + 1); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v; };
  let cv = null, P = [null, null], src = null, R = 1, live = false, last = 0, cab = 1, wash = null, items = [], lift = 0;

  function fit(door, left, top, dot, panes, stageCv) {
    src = stageCv; if (!cv) { cv = document.createElement("canvas"); cv.id = "glass"; cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none"; stageCv.after(cv); }
    R = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(stageCv.clientWidth * R); cv.height = Math.round(stageCv.clientHeight * R);
    P = panes.map((p) => {
      const w = p.w * dot * R, h = p.h * dot * R, fh = Math.round(FW * h / w), mask = mk(w, h), m = g2(mask); m.imageSmoothingEnabled = false; m.fillRect(0, 0, w, h); m.globalCompositeOperation = "destination-out"; m.drawImage(door, p.x, p.y, p.w, p.h, 0, 0, w, h);
      const old = P[0] && P[0].fh === fh ? P[panes.indexOf(p)] : null;
      return { x: (left + p.x * dot) * R, y: (top + p.y * dot) * R, w, h, fw: FW, fh, mask, buf: mk(w, h), low: mk(w / 9, h / 9), mid: mk(w / 3, h / 3), fogC: mk(FW, fh), redC: mk(FW, fh), layer: mk(w, h), B: old ? old.B : new Float32Array(FW * fh), F: old ? old.F : new Float32Array(FW * fh), run: old ? old.run : [], dB: true, dF: true };
    });
  }
  const begin = () => { for (const p of P) if (p) { p.B.fill(0); p.F.fill(0); p.run = []; p.dB = p.dF = true; } items = []; wash = null; live = false; lift = 0; if (cv) g2(cv).clearRect(0, 0, cv.width, cv.height); };

  /* ---------- 김 ---------- */
  /** (x, y) 0~1 둘레 r(유리 너비에 대한 비율)에 숨을 a 만큼 더함 */
  function breath(i, x, y, r, a) { const p = P[i], cx = x * p.fw, cy = y * p.fh, Q = r * p.fw; for (let Y = Math.max(0, cy - Q * 1.3 | 0); Y < Math.min(p.fh, cy + Q * 1.3); Y++) for (let X = 0; X < p.fw; X++) { const d = Math.hypot((X - cx) / Q, (Y - cy) / Q / 1.15) + (noise(X / 16, Y / 16) - .5) * .5; if (d < 1) { const k = Y * p.fw + X; p.F[k] = Math.min(.96, p.F[k] + a * (1 - d) * (1 - p.B[k])); } } p.dF = live = true; }

  /* ---------- 피 ---------- */
  const put = (p, x, y, r, v) => { const n = Math.ceil(r); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const X = Math.round(x + i), Y = Math.round(y + j), d = Math.hypot(X - x, Y - y) / (r + .01); if (d >= 1 || X < 0 || Y < 0 || X >= p.fw || Y >= p.fh) continue; const k = Y * p.fw + X, z = v * Math.sqrt(1 - d * d); if (z > p.B[k]) p.B[k] = z; p.F[k] = Math.min(p.F[k], .1); } };
  /** 방울이 (x, y)에서 흘러내림. m 무게 0~1 */
  const drip = (i, x, y, m) => { const p = P[i]; p.run.push({ x: x * p.fw, y: y * p.fh, m, v: 0, w: Math.random() * 9, stop: 0 }); live = true; };
  /** 부딪혀 튐. dir 튀어 나가는 쪽(라디안) · k 크기 */
  function splat(i, x, y, k = 1, dir = -1.2) {
    const p = P[i], cx = x * p.fw, cy = y * p.fh, U = p.fw * k, rnd = Math.random; live = p.dB = p.dF = true;
    for (let n = 0; n < 16; n++) { const a = rnd() * 6.3, l = Math.pow(rnd(), .8) * .17 * U; put(p, cx + Math.cos(a) * l, cy + Math.sin(a) * l * 1.2, (.03 + rnd() * .06) * U, .35 + rnd() * .5); }
    for (let n = 0; n < 150 * k; n++) {                                                 // 튀어 나간 방울: 멀수록 잘고, 날아온 쪽으로 길쭉함
      const a = dir + (rnd() + rnd() + rnd() - 1.5) * (n % 5 ? 1.1 : 3), l = (.12 + Math.pow(rnd(), 1.8) * 1.1) * U, r = Math.max(.5, (.028 * Math.pow(rnd(), 3) + .004) * U), s = 1 + rnd() * 5 * Math.min(1, l / U); for (let j = 0; j < s; j++) put(p, cx + Math.cos(a) * (l + j * r * .8), cy + Math.sin(a) * (l + j * r * .8), r * (1 - .75 * j / s), .2 + rnd() * .35); if (r > .013 * U && rnd() < .5) drip(i, (cx + Math.cos(a) * l) / p.fw, (cy + Math.sin(a) * l) / p.fh, .25 + rnd() * .25);
    }
    for (let n = 0; n < 7; n++) drip(i, x + (rnd() - .5) * .24 * k, y + (.02 + rnd() * .03) * k, .45 + rnd() * .55);
  }
  const r0 = (d) => 1 + d.m * 2.6;
  function flow(p, dt) {
    for (const d of p.run) { if (d.m <= .04 || d.y > p.fh + 6) { d.dead = true; continue; } d.stop -= dt; if (d.stop > 0) continue; if (Math.random() < dt * .9) d.stop = Math.random() * .5; d.v += (d.m * 150 - d.v) * dt * 2.2; const n = Math.max(1, Math.ceil(d.v * dt)); for (let j = 0; j < n; j++) { d.y += d.v * dt / n; d.w += .13; d.x += (noise(d.w * .35, d.y / 13) - .5) * .5; const r = r0(d); put(p, d.x, d.y - r, r * .72, .16 + d.m * .16); d.m -= .0011; } put(p, d.x, d.y, r0(d) * 1.12, .2 + d.m * .22); p.dB = p.dF = true; }          // 끝에 맺힌 방울이 가장 두꺼움
    p.run = p.run.filter((d) => !d.dead);
  }
  /**
   * 닿은 손을 끌면서 김을 닦고 피를 남김. hand 는 load() 의 것 · (x0, y0) → (x1, y1) 손 가운데가 옮겨 간 길(0~1) · s 손 너비(유리 너비에 대한 비율) · rot · wet 묻은 피 0~1
   */
  function rub(i, hand, x0, y0, x1, y1, s, rot, wet, flip) {
    const p = P[i], W = s * p.fw, H = W * hand.h / hand.w, cs = Math.cos(rot), sn = Math.sin(rot), D = Math.hypot((x1 - x0) * p.fw, (y1 - y0) * p.fh), n = Math.max(1, Math.ceil(D)); live = p.dB = p.dF = true;
    for (let j = 1; j <= n; j++) { const q = j / n, cx = (x0 + (x1 - x0) * q) * p.fw, cy = (y0 + (y1 - y0) * q) * p.fh, Q = Math.hypot(W, H) / 2;
      for (let Y = Math.max(0, cy - Q | 0); Y < Math.min(p.fh, cy + Q); Y++) for (let X = Math.max(0, cx - Q | 0); X < Math.min(p.fw, cx + Q); X++) {
        const dx = X - cx, dy = Y - cy, u = ((dx * cs + dy * sn) / W * (flip ? -1 : 1) + .5) * 64 | 0, v = ((dy * cs - dx * sn) / H + .5) * 90 | 0; if (u < 0 || v < 0 || u > 63 || v > 89) continue; const t = hand.touch[v * 64 + u]; if (t < .12) continue; const k = Y * p.fw + X; p.F[k] *= 1 - .75 * t;
        if (wet > 0) { const ln = .35 * noise(u * .9, 3) + .65 * noise(u * 2.7, 8), g = noise(X / 3, Y / 3), z = t * wet * (ln > .3 ? .1 + .5 * ln : .03) * (.65 + .5 * g); if (D < 1.5) p.B[k] = Math.max(p.B[k], z * 1.25); else p.B[k] += (z - p.B[k]) * .45; } } }
  }
  /** 물로 씻기듯 위에서부터 흘러내려 깨끗해짐 */
  const clean = (wait, sec, t) => { if (live) wash = { t: t + wait, d: Math.max(.6, sec), q: 0 }; };
  function rinse(p, q0, q1) {
    for (let X = 0; X < p.fw; X++) { const lag = noise(X / 11, 1) * .5 + noise(X / 3.5, 4) * .3, a = Math.max(0, Math.floor((q0 * 1.85 - lag) * p.fh)), b = Math.min(p.fh, Math.floor((q1 * 1.85 - lag) * p.fh)); let m = 0; for (let Y = a; Y < b; Y++) { const k = Y * p.fw + X; m = Math.max(m, p.B[k]); p.B[k] = 0; p.F[k] = 0; } if (m > .02 && b < p.fh) for (let j = 0; j < 14; j++) { const Y = b + j; if (Y < p.fh) { const k = Y * p.fw + X; p.B[k] = Math.max(p.B[k], m * (.9 - .05 * j)); } } }
    p.run = []; p.dB = p.dF = true;
  }

  /* ---------- 그림 ---------- */
  const load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = mk(i.width, i.height); g2(c).drawImage(i, 0, 0); const s = mk(64, 90), q = g2(s, 1); q.drawImage(i, 0, 0, 64, 90); const d = q.getImageData(0, 0, 64, 90).data, touch = new Float32Array(64 * 90); for (let k = 0; k < touch.length; k++) { const v = (d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2]) / 765; touch[k] = d[k * 4 + 3] < 120 || k > 64 * 78 ? 0 : ss((v - .52) / .26); } ok({ img: c, w: i.width, h: i.height, touch }); }; i.onerror = no; i.src = `img/who/${n}.webp?v=5`; });          // touch: 유리에 눌려 하얘진 곳
  /** 이번 화면에 유리 뒤에 그릴 것들. [창, (ctx, 창 너비, 창 높이, 뒤 화면 캔버스) => …] */
  const show = (list) => { items = list; if (list.length) live = true; };
  /** 다음 층에 닿음: 지난 층 복도에 그리던 것(끌려간 핏자국 등)을 지움. 안 지우면 다음 층 창에 그대로 남음. 그 사이 새로 낀 김은 남음 */
  const leave = () => { if (!items.length) return; items = []; if (!wash && !P.some((p) => p && (p.run.length || p.F.some((v) => v > 0) || p.B.some((v) => v > 0)))) { live = false; if (cv) cv.dirty = true; } };

  function shade(p, t) {
    if (p.dF) { p.dF = false; const c = g2(p.fogC), D = p.fd || (p.fd = c.createImageData(p.fw, p.fh)), d = D.data; for (let k = 0; k < p.F.length; k++) { d[k * 4] = d[k * 4 + 1] = d[k * 4 + 2] = 255; d[k * 4 + 3] = p.F[k] * 255; } c.putImageData(D, 0, 0); }
    if (p.dB) { p.dB = false; const c = g2(p.redC), D = p.rd || (p.rd = c.createImageData(p.fw, p.fh)), d = D.data, w = p.fw, Z = p.B, B = p.sm || (p.sm = new Float32Array(Z.length)); for (let k = w + 1; k < Z.length - w - 1; k++) B[k] = Z[k] || Z[k - 1] || Z[k + 1] || Z[k - w] || Z[k + w] ? (Z[k] * 4 + (Z[k - 1] + Z[k + 1] + Z[k - w] + Z[k + w]) * 2 + Z[k - w - 1] + Z[k - w + 1] + Z[k + w - 1] + Z[k + w + 1]) / 16 : 0;          // 물처럼 둥글게
      for (let y = 0; y < p.fh; y++) for (let x = 0; x < w; x++) {
        const k = y * w + x, b = B[k], o = k * 4; if (b < .012) { d[o + 3] = 0; continue; }
        const l = x ? B[k - 1] : b, r = x < w - 1 ? B[k + 1] : b, a = y ? B[k - w] : b, e = y < p.fh - 1 ? B[k + w] : b, nx = (l - r) * 3.2, ny = (a - e) * 3.2, z = 1 / Math.hypot(nx, ny, 1), li = (nx * -.35 + ny * -.62 + .7) * z, sp = Math.pow(Math.max(0, li), 26) * Math.min(1, b * 3.4), rim = Math.min(1, Math.hypot(nx, ny)) * .3, T = Math.min(1, b * 1.75);
        d[o] = (98 - 68 * T) * (1 - rim) + sp * 120; d[o + 1] = (9 - 6 * T) * (1 - rim) + sp * 92; d[o + 2] = (7 - 4 * T) * (1 - rim) + sp * 84; d[o + 3] = Math.min(250, 255 * (1 - Math.exp(-b * 9.5)));
      } c.putImageData(D, 0, 0); }
  }
  function draw(t, light, up) {
    if (!cv) return; if (!live && !cv.dirty) return; const dt = Math.min(.05, Math.max(0, t - last)); last = t; const G = g2(cv); G.clearRect(0, 0, cv.width, cv.height); cv.dirty = false; if (!live) return; cab = light; lift = up || 0;
    if (wash && t > wash.t) { const q = Math.min(1, (t - wash.t) / wash.d); for (const p of P) rinse(p, wash.q, q); wash.q = q; if (q >= 1) { wash = null; for (const p of P) { p.B.fill(0); p.F.fill(0); p.run = []; p.dB = p.dF = true; } if (!items.length) { live = false; return; } } }
    const kx = src.width / src.clientWidth / R, ky = src.height / src.clientHeight / R;
    P.forEach((p, i) => {
      if (!wash || t < wash.t) flow(p, dt); shade(p, t); const g = g2(p.buf), mine = items.filter((q) => q[0] === i); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, p.w, p.h);
      if (mine.length) { g.imageSmoothingEnabled = false; g.drawImage(src, p.x * kx, p.y * ky, p.w * kx, p.h * ky, 0, 0, p.w, p.h); g.imageSmoothingEnabled = true; for (const q of mine) { g.save(); q[1](g, p.w, p.h, p.y, lift * R); g.restore(); } }
      /* 김: 뒤에 있는 것을 작게 줄였다 늘려 흐리게 하고, 김이 낀 만큼만 겹침 */
      const L = g2(p.low), M = g2(p.mid); L.imageSmoothingEnabled = M.imageSmoothingEnabled = true; if (mine.length) L.drawImage(p.buf, 0, 0, p.low.width, p.low.height); else L.drawImage(src, p.x * kx, p.y * ky, p.w * kx, p.h * ky, 0, 0, p.low.width, p.low.height); M.drawImage(p.low, 0, 0, p.mid.width, p.mid.height);
      const l = g2(p.layer); l.globalCompositeOperation = "copy"; l.imageSmoothingEnabled = true; l.drawImage(p.fogC, 0, 0, p.w, p.h); l.globalCompositeOperation = "source-in"; l.drawImage(p.mid, 0, 0, p.w, p.h); l.globalCompositeOperation = "source-atop"; const v = 30 + 62 * cab; l.fillStyle = `rgba(${v * .92 | 0},${v | 0},${v * .97 | 0},.4)`; l.fillRect(0, 0, p.w, p.h); g.imageSmoothingEnabled = true; g.drawImage(p.layer, 0, 0);
      l.globalCompositeOperation = "copy"; l.drawImage(p.redC, 0, 0, p.w, p.h); l.globalCompositeOperation = "source-atop"; l.fillStyle = `rgba(0,0,0,${(.72 * (1 - cab)).toFixed(3)})`; l.fillRect(0, 0, p.w, p.h); g.drawImage(p.layer, 0, 0);
      g.globalCompositeOperation = "destination-in"; g.drawImage(p.mask, 0, 0, p.w, p.h); G.drawImage(p.buf, Math.round(p.x), Math.round(p.y));
    }); cv.dirty = true;
  }
  return { fit, begin, breath, splat, drip, rub, clean, load, show, leave, draw, mk, noise, get panes() { return P; }, get R() { return R; }, get live() { return live; } };
})();
