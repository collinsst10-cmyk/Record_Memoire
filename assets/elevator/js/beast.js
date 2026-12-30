/* 심야 승강기 괴물 12 · 13: 완성 그림 한 장을 부위마다 밀고 당겨 움직임(그림을 다시 그리지 않음).
   디딘 손끝 · 손발은 바닥/천장에 붙어 있고 몸이 그 위로 지나감. 단위는 WALK 와 같음(m, y = 문에서 거리). */
const BEAST = (() => {
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => (t = cl(t), t * t * (3 - 2 * t)), TW = Math.PI * 2, mips = new Map();
  const mip = (img, H) => { H = Math.max(16, Math.round(H / 2) * 2); let m = mips.get(img); if (!m) mips.set(img, m = {}); if (m[H]) return m[H];
    const c = document.createElement("canvas"), w = c.width = Math.round(img.width * H / 640), g = c.getContext("2d", { willReadFrequently: true }); c.height = H; g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, w, H); return m[H] = { w, H, d: g.getImageData(0, 0, w, H).data }; };
  /* 부위마다: hit(x,y) 이 그 부위인지, off(x,y) → [dx,dy]. 모두 640 높이 그림의 점 단위. 화면 점에서 그림 점을 거꾸로 찾음 */
  function warp(out, img, X0, Y0, q, parts, pad = 60, sy = 1, gy = 0) {   // sy 로 gy(바닥) 기준 위아래로 눌림
    const W = out.width, HH = out.height, D = out.data, S = mip(img, 640 * q), r = S.H / 640, x0 = Math.max(0, Math.floor(X0 - pad * q)), x1 = Math.min(W, X0 + (img.width + pad) * q), y0 = Math.max(0, Math.floor(Y0 - pad * q)), y1 = Math.min(HH, Y0 + (640 + pad) * q);
    for (const p of parts) { const B = sy === 1 && p.box || [0, 0, img.width, 640], ax = Math.max(x0, Math.floor(X0 + (B[0] - pad) * q)), bx = Math.min(x1, X0 + (B[2] + pad) * q), ay = Math.max(y0, Math.floor(Y0 + (B[1] - pad) * q)), by = Math.min(y1, Y0 + (B[3] + pad) * q);
     for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      const u = (x + .5 - X0) / q, v = gy ? gy - ((Y0 + gy * q) - y - .5) / q / sy : (y + .5 - Y0) / q; let a = u, b = v; for (let i = 0; i < 4; i++) { const o = p.off(a, b); a = u - o[0]; b = v - o[1]; }
      if (a < 0 || b < 0 || a >= img.width || b >= 640 || !p.hit(a, b)) continue; const j = (Math.min(S.H - 1, b * r | 0) * S.w + Math.min(S.w - 1, a * r | 0)) * 4; if (S.d[j + 3] < 110) continue;
      const i = (y * W + x) * 4, l = p.l || 1; D[i] = S.d[j] * l; D[i + 1] = S.d[j + 1] * l; D[i + 2] = S.d[j + 2] * l; D[i + 3] = 255; } } }
  /* 디딤 S 동안 붙어 있고 나머지는 들어 앞으로. f 앞뒤 m, up 드는 높이 0~1 */
  const step = (ph, S, L) => { const p = ((ph % 1) + 1) % 1; if (p < S) return { f: L * (.5 - p / S), up: 0 }; const q = (p - S) / (1 - S); return { f: L * (sm(q) - .5), up: Math.sin(Math.PI * q) }; };

  const leash = (out, ax, ay, o, k, gy, cam) => { const L = o.lead, z0 = (gy - ay) / k / cam.S, D = out.data, W = out.width, H = out.height; for (let i = 0; i <= 240; i++) { const u = i / 240, wy = o.y + (L.y - o.y) * u, kk = cam.E / (cam.E + wy), xx = (ax - cam.CX) / k / cam.S * (1 - u) + L.x * u, z = Math.max(.01, z0 * (1 - u) + L.z * u - 1.2 * u * (1 - u) * (o.slack || 0)), px = Math.round(cam.CX + xx * kk * cam.S), py = Math.round(cam.CY - ((z - cam.EH) * kk + cam.EH) * cam.S), j = (py * W + px) * 4; if (px >= 0 && px < W && py >= 0 && py < H) { D[j] = 122; D[j + 1] = 46; D[j + 2] = 42; D[j + 3] = 255; } } };

  // ── 12 목줄 끝의 손 ── o: x y h(.42) ph amp t · tap 멈춰서 두드리기 0~1 · reach 손가락 하나를 들어 더듬기 0~1 · turn 도는 쪽 -1~1 · lead {x,y,z} slack
  const HS = .36, TIP = [560, 628, 636, 610, 562], OFF = [0, .5, .08, .55, .3];
  const cut = [y => 118, y => 245, y => 353, y => 415 + (y - 400) * .35], fin = (x, y) => { let i = 0; while (i < 4 && x > cut[i](y)) i++; return i; };
  function hand(g, img, o, cam) {
    const h = o.h || .42, k = cam.E / (cam.E + o.y), q = h / 640 * k * cam.S, am = o.amp ?? 1, W = g.canvas.width, H = g.canvas.height, out = g.createImageData(W, H), re = sm(o.reach || 0), tap = o.tap || 0, t = o.t || 0, m = 640 / h, feet = [];
    const X = cam.CX + o.x * k * cam.S, gy = cam.CY - (cam.EH - cam.EH * k) * cam.S, X0 = X - 262 * q, Y0 = gy - 628 * q;
    const by = (Math.cos(TW * 2 * o.ph) * .012 * am + re * .035 + tap * .006 * Math.sin(t * 5)) * m, bx = (Math.sin(TW * o.ph) * .014 * am + (o.turn || 0) * .022) * m, rl = Math.sin(TW * o.ph + .6) * .05 * am + (o.turn || 0) * .1;   // 손목이 먼저 돌고 손끝이 따라감
    const parts = [0, 1, 2, 3, 4].map(i => { const s = step(o.ph + OFF[i], .55, HS * .55 * am), kk = cam.E / (cam.E + o.y - s.f), ti = i === 1 ? tap * Math.max(0, Math.sin(t * 15)) : 0, r3 = i === 2 ? re : 0;
      const dy = (cam.EH * (kk - k) * cam.S) / q - (s.up * .055 * am + ti * .035 + r3 * (.085 + .018 * Math.sin(t * 6))) * m, dx = r3 * Math.sin(t * 3.1) * .012 * m; if (!r3) feet.push({ side: ([60, 160, 308, 405, 490][i] - 262) / m / .09, f: s.f, up: s.up * .055 * am });
      return { box: [[0, 330, 135, 640], [110, 330, 250, 640], [240, 330, 358, 640], [348, 330, 445, 640], [380, 330, 515, 640]][i], f: s.f, hit: (x, y) => y >= 330 && fin(x, y) === i, off: (x, y) => { const u = sm((y - 330) / (TIP[i] - 60 - 330)); return [bx * (1 - u) + (y < 330 ? (330 - y) * rl : 0) + dx * u, by * (1 - u) + dy * u]; } }; });
    // 뒤에 있는 손가락부터, 손등은 마지막
    parts.sort((a, b) => a.f - b.f); parts.push({ box: [0, 0, 515, 340], hit: (x, y) => y < 334, off: (x, y) => [bx + (330 - y) * rl, by] });
    if (o.lead) leash(out, X + (bx + 180 * rl) * q, gy + (Y0 + (150 + by) * q - gy) * (1 - .62 * (o.flat || 0)), o, k, gy, cam);
    warp(out, img, X0, Y0, q, parts, 60, 1 - .62 * (o.flat || 0), 628); g.putImageData(out, 0, 0); return feet;
  }

  // 일어서서 손바닥을 보임(hand-up 그림) ── o: x y h t · grow 0~1 납작에서 일어섬 · wave 손가락 꿈틀 · lead slack
  function palm(g, img, o, cam) {
    const h = (o.h || .42) * 1.12, k = cam.E / (cam.E + o.y), q = h / 640 * k * cam.S, W = g.canvas.width, H = g.canvas.height, out = g.createImageData(W, H), t = o.t || 0, wv = o.wave ?? 1, X = cam.CX + o.x * k * cam.S, gy = cam.CY - (cam.EH - cam.EH * k) * cam.S, sy = .38 + .62 * (o.grow ?? 1);
    if (o.lead) leash(out, X + 60 * q, gy - 90 * q * sy, o, k, gy, cam);
    warp(out, img, X - 225 * q, gy - 632 * q, q, [{ hit: () => true, off: (x, y) => { const i = x < 90 ? 0 : x < 190 ? 1 : x < 278 ? 2 : x < 345 ? 3 : 4, u = sm(((i === 0 ? 270 : i === 4 ? 235 : 175) - y) / 130), lean = Math.sin(t * 1.3) * .05; return [(560 - y) * lean + u * Math.sin(t * 2.1 + i * 1.3) * 6 * wv, u * (14 + 20 * Math.sin(t * 2.6 - i * .9)) * wv]; } }], 60, sy, 632);
    g.putImageData(out, 0, 0); return [];
  }

  // ── 13 천장의 이웃 ── o: x y h(.9) ph amp t · swing 멈출 때 머리가 밀리는 정도 · look 고개 기울기
  const CS = .7, C0 = 384;
  function ceil(g, img, o, cam) {
    const Z = o.ceil || 2.5, h = o.h || .9, k = cam.E / (cam.E + o.y), q = h / 640 * k * cam.S, am = o.amp ?? 1, W = g.canvas.width, H = g.canvas.height, out = g.createImageData(W, H), m = 640 / h, t = o.t || 0, X0 = cam.CX + o.x * k * cam.S - C0 * q, Y0 = cam.CY - ((Z - cam.EH) * k + cam.EH) * cam.S;
    const by = (.03 * Math.cos(TW * 2 * o.ph) * am + .006 * Math.sin(t * 2.2)) * m, bx = Math.sin(TW * o.ph) * .03 * am * m, sw = (o.swing || 0) * .05 * m, lk = o.look || 0;
    const arm = (a, y) => a > (y < 155 ? 62 : 122 - (y - 155) * .17) && a <= 219 && y < 335, leg = (a, y) => a > 219 && y < 400;   // a = 가운데에서 옆으로 떨어진 거리
    const lim = (sd, isLeg) => { const s = step(o.ph + (sd > 0 ? .5 : 0) + (isLeg ? .5 : 0), .6, CS * .6 * am), kk = cam.E / (cam.E + o.y - s.f), dy = -((Z - cam.EH) * (kk - k) * cam.S) / q + s.up * .07 * am * m, dx = sd * s.up * .03 * am * m, lo = isLeg ? 385 : 325, hi = isLeg ? 110 : 120, T = isLeg ? leg : arm;
      return { box: isLeg ? (sd < 0 ? [0, 20, 166, 400] : [602, 20, 770, 400]) : (sd < 0 ? [160, 0, 325, 335] : [444, 0, 610, 335]), f: s.f, hit: (x, y) => (x - C0) * sd > 0 && T(Math.abs(x - C0), y), off: (x, y) => { const u = sm((lo - y) / (lo - hi)); return [bx * (1 - u) + dx * u, by * (1 - u) + dy * u]; } }; };
    const body = { box: [140, 130, 630, 640], hit: (x, y) => { const a = Math.abs(x - C0); return !arm(a, y) && !leg(a, y); }, off: (x, y) => { const u = cl((y - 395) / 240), n = Math.max(0, y - 420); return [bx + sw * u * u + n * Math.sin(lk), by + (sw ? Math.abs(sw) * -.15 * u : 0) - (x - C0) * Math.sin(lk) * sm((y - 420) / 60) * .9]; } };
    warp(out, img, X0, Y0, q, [lim(-1, 1), lim(1, 1), body, lim(-1, 0), lim(1, 0)]); g.putImageData(out, 0, 0); return [];
  }
  // ── 31 낮게 달려오는 주민 ── 바닥을 네 발로. o: x y h(그림 높이 m) ph amp t · tilt 멈췄을 때 머리 꺾임 · coil 뛰기 전 몸을 낮춤 0~1. 머리는 늘 이쪽을 봄
  const C1 = 345;
  function crawl(g, img, o, cam) {
    const h = o.h || .95, k = cam.E / (cam.E + o.y), q = h / 640 * k * cam.S, am = o.amp ?? 1, W = g.canvas.width, H = g.canvas.height, out = g.createImageData(W, H), m = 640 / h, t = o.t || 0, X0 = cam.CX + o.x * k * cam.S - C1 * q, Y0 = cam.CY - (cam.EH - cam.EH * k) * cam.S - 634 * q, co = o.coil || 0, tl = o.tilt || 0;
    const by = (-.05 * Math.sin(TW * 2 * o.ph) * am + .01 * Math.sin(t * 9) * (1 - am) + .13 * co) * m, bx = .035 * Math.sin(TW * o.ph) * am * m, sp = (sd) => (.075 * Math.max(0, Math.sin(TW * o.ph) * sd) * am + .05 * co) * m;          // 짚은 쪽 어깨뼈가 솟음
    const armL = (x, y) => y > 58 && (y < 270 ? x < 214 - Math.max(0, 80 - y) * .4 : y < 455 ? x < 152 : y < 495 ? x < 205 : x < 340), armR = (x, y) => y > 58 && (y < 265 ? x > 462 + Math.max(0, 80 - y) * .4 : y < 380 ? x > 550 : y < 450 ? x > 525 - (y - 380) * .9 : x > 460), leg = (x, y) => y > 262 && !armL(x, y) && !armR(x, y) && (y > 352 || Math.abs(x - C1) > 78 + Math.max(0, 300 - y) * .4);
    const lim = (sd, L) => { const s = step(o.ph + (sd > 0 ? .5 : 0) + (L ? .42 : 0), .5, .62 * am), kk = cam.E / (cam.E + o.y - s.f), dy = (cam.EH * (kk - k) * cam.S) / q - s.up * (L ? .1 : .16) * am * m + (L ? 26 : sd > 0 ? 42 : 0), dx = sd * s.up * .05 * am * m, lo = L ? 290 : 90, hi = L ? 470 : 470;
      return { f: s.f - (L ? 1 : 0), l: L ? .85 : 1, box: L ? (sd < 0 ? [140, 260, 350, 520] : [330, 260, 560, 540]) : sd < 0 ? [0, 50, 345, 640] : [450, 50, 692, 560], hit: (x, y) => L ? leg(x, y) && (x - C1) * sd > 0 : sd < 0 ? armL(x, y) : armR(x, y), off: (x, y) => { const u = sm((y - lo) / (hi - lo)); return [bx * (1 - u) + dx * u, (by - (L ? 0 : sp(sd))) * (1 - u) + dy * u]; } }; };
    const inHead = (x, y) => ((x - 341) / 92) ** 2 + ((y - 205) / 152) ** 2 < 1, body = { box: [120, 0, 560, 380], hit: (x, y) => !armL(x, y) && !armR(x, y) && !leg(x, y), off: (x, y) => { const sd = x < C1 ? -1 : 1, e = cl(1.25 - Math.hypot((x - 341) / 92, (y - 205) / 152) * .8), hd = sm(e * 1.6), dx = -(y - 300) * Math.sin(tl), dy = (x - 341) * Math.sin(tl); return [bx * (1 - hd * .8) + dx * hd, by * (1 - hd * .75) - sp(sd) * sm(Math.abs(x - C1) / 90) * sm((230 - y) / 120) * (1 - hd) + dy * hd]; } };
    warp(out, img, X0, Y0, q, [lim(-1, 1), lim(1, 1), body, ...[lim(-1, 0), lim(1, 0)].sort((a, b) => a.f - b.f)]); g.putImageData(out, 0, 0); return [];
  }
  return { hand, palm, ceil, crawl, HAND: HS, CEIL: CS };
})();

/* 화면팀: 그림 한 장 크기의 작은 판에 그려 stage.js 의 fig() 에 넘김. 빛 · 원근 · 바닥 비침은 다른 사람과 같게 stage 가 함 */
window.EV = window.EV || {};
EV.beast = (() => {
  const Q = .42, P = 22, cs = {}, im = {}, SIZE = { crawl: [692, 345], hand: [515, 262], "hand-up": [515, 262], ceil: [770, 384] };
  const cv = (n) => cs[n] || (cs[n] = Object.assign(document.createElement("canvas"), { width: Math.ceil(SIZE[n][0] * Q) + P * 2, height: Math.ceil(640 * Q) + P * 2 }));
  /** n hand | ceil · y 문에서 거리 · o {ph, amp, t, tap, reach, swing, look}. up 이 0~1 이면 일어서서 손바닥을 보임(hand-up 그림). 돌려주는 것: 판, 키에 대한 판 높이 · 아래 여백 */
  function draw(n, h, y, o) {
    const c = cv(n), k = 1.9 / (1.9 + y), S = Q * 640 / h / k, EH = 1.5, cam = { E: 1.9, EH, S, CX: P + SIZE[n][1] * Q, CY: n === "crawl" ? P + 634 * Q + (EH - EH * k) * S : n === "ceil" ? P + ((2.5 - EH) * k + EH) * S : P + 628 * Q + (EH - EH * k) * S };
    const g = c.getContext("2d", { willReadFrequently: true }); if (o.up != null && im["hand-up"]) BEAST.palm(g, im["hand-up"], { x: 0, y, h: h * .86, t: o.t, grow: o.up, wave: o.wave }, cam); else BEAST[n](g, im[n], Object.assign({ x: 0, y, h }, o), cam); return c;
  }
  const M = { hh: 1 + 2 * P / Q / 640, pad: P / Q / 640, r: (n) => cv(n).width / cv(n).height };
  return { set: (n, i) => { im[n] = i; }, has: (n) => !!im[n], draw, M };
})();
