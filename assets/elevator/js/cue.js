/**
 * 심야 승강기 — 손으로 해야 할 것을 글 없이 알려 주는 피 묻은 손자국(기획팀 6). 콜린스 「터치해야하는건지는 모르니깐. 어떻게 알 수 있게 할까?」 2026-12-31
 *   EV.cue.on(종류, { at, to, size, wait, beat })   보이기 시작. 진행 중인 것은 늘 하나
 *     tap   두드리기: 두 자리에 번갈아 탁탁 찍힘(심장 박자)      at: () => [[x, y], [x, y]]. 자리가 셋 이상이면 하나씩 돌아가며 찍힘(촉수)
 *     hold  누르고 있기: 한 자리에 눌린 채 남고 피가 배어 나옴     at: () => [[x, y]]
 *     drag  끌기: 손자국이 끌려가며 길게 자국을 남김              at: () => [[x, y]], to: () => [x, y]
 *     x y 는 화면 px · size 화면 너비에 대한 손 크기 · wait 처음 보일 때까지(초) · beat(n) 손자국이 찍힐 때마다
 *   EV.cue.poke(x, y)   제대로 만졌음: 그 자리에 내 손자국이 남고 신호는 숨음. 다시 .9초 손을 놓으면 더 크고 빠르게 나옴
 *   EV.cue.over("#close")  단추 위의 두 자리. 예: EV.cue.on("tap", { size: .17, at: () => EV.cue.over("#close") })
 *   EV.cue.off()        끝(남은 손자국도 지움)
 * 시간은 game.js 의 tick 에서만 흐름. 함께 하기에서는 poke 도 act 안에서 부를 것(beat 가 판을 움직이므로)
 */
window.EV = window.EV || {};
EV.cue = (function () {
  const REST = .9, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let q = null, mine = [], cv = null, g = null, soft = false, num = 0, drew = false; const art = new Map();
  /** 손바닥 그림(touch.js 의 palm)에서 눌려 찍힌 자국. h 게임 점 높이 */
  function print(h, flip, old) {
    const id = [h, flip, soft, !!old].join(); if (art.has(id)) return art.get(id); const P = EV.touch.PICS.palm; if (!P.img) return null; const src = P.img, H = Math.max(12, h), W = Math.round(H * src.width / (src.height * P.wrist)), c = document.createElement("canvas"); c.width = W; c.height = H;
    const k = c.getContext("2d", { willReadFrequently: true }); k.imageSmoothingQuality = "high"; if (flip) { k.translate(W, 0); k.scale(-1, 1); } k.drawImage(src, 0, 0, src.width, src.height * P.wrist, 0, 0, W, H); const I = k.getImageData(0, 0, W, H), d = I.data, A = new Float32Array(W * H); for (let i = 0; i < A.length; i++) A[i] = d[i * 4 + 3] / 255;
    /* 눌린 살(밝은 곳)만 찍히고, 마디 금 · 손바닥 오목한 곳 · 손목 쪽은 비거나 성김. 얼룩은 고정된 무늬 */
    const R = Array.from({ length: 576 }, (_, i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }), sm = (t) => t * t * (3 - 2 * t), nz = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = sm(x - a), e = sm(y - b), f = (i, j) => R[((b + j + 48) % 24) * 24 + ((a + i + 48) % 24)]; return (f(0, 0) * (1 - u) + f(1, 0) * u) * (1 - e) + (f(0, 1) * (1 - u) + f(1, 1) * u) * e; };
    const lum = new Float32Array(W * H); for (let i = 0; i < lum.length; i++) lum[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3; const rad = Math.max(3, Math.round(H * .06));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4; let near = 0, c = 0; for (let b = -rad; b <= rad; b += 2) for (let a = -rad; a <= rad; a += 2) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H || A[Y * W + X] < .5) continue; near += lum[Y * W + X]; c++; }
      const u = (flip ? W - 1 - x : x) / W, v = y / H, dx = (u - P.mid[0]) / .17, dy = (v - .76) / .13, hollow = Math.max(0, 1 - dx * dx - dy * dy), rel = c ? (lum[i] - near / c) / 34 : 0, m = nz(u * 9, v * 11) * .6 + nz(u * 23 + 3, v * 27) * .4, low = Math.max(0, (v - .86) / .14);
      const p = A[i] < .5 ? 0 : .78 + rel * .55 - hollow * .75 - low * (.5 + m) + (m - .5) * 1.25, z = B[(y & 3) * 4 + (x & 3)] / 16; if (p < .22 + z * .42) { d[o + 3] = 0; continue; }
      const l = (.5 + .5 * Math.round(Math.min(1, p) * 4) / 4) * (.8 + .2 * m) * (old ? .45 : 1); if (soft) { d[o] = 150 * l; d[o + 1] = 158 * l; d[o + 2] = 152 * l; } else { d[o] = 134 * l; d[o + 1] = 9 * l; d[o + 2] = 8 * l; } d[o + 3] = 255;
    }
    k.putImageData(I, 0, 0); art.set(id, c); return c;
  }
  /** o {x, y 화면 px 손바닥 가운데, s 크기, flip, r 기울기, a 남은 정도 1~0(점이 성겨짐), len 위로 끌린 길이} */
  function stamp(o) {
    const D = cv.width / innerWidth, im = print(Math.round(cv.width * o.s), o.flip, o.old); if (!im) return; g.save(); g.translate(Math.round(o.x * D), Math.round(o.y * D)); g.rotate(o.r || 0); g.imageSmoothingEnabled = false; g.drawImage(im, -im.width >> 1, -im.height * .6 | 0); g.restore();
  }
  const on = (kind, o) => { q = Object.assign({ kind, size: .3, wait: .15, rest: 0, t: 0, n: 0, poked: false, live: [] }, o); q.rest = REST - q.wait; mine = []; };
  const off = () => { q = null; mine = []; };
  const poke = (x, y) => { if (!q) return; q.rest = 0; q.poked = true; q.t = 0; q.live = []; num++; mine.push({ x, y, s: q.size * .8, flip: num % 2 === 1, r: (num % 2 ? .16 : -.16) + .1 * Math.sin(num * 7), t: 0 }); if (mine.length > 7) mine.shift(); };
  function tick(dt, isSoft) {
    soft = isSoft; if (!q) return; for (const m of mine) m.t += dt; mine = mine.filter((m) => m.t < 1.3); q.rest += dt; if (q.rest < REST) return;
    const w = q.rest - REST, big = q.kind === "tap" ? Math.min(1, Math.max(0, w - 1) / .8) : Math.min(1, w / 3), T = q.kind === "tap" ? 1.02 - .42 * big : q.kind === "drag" ? 1.25 - .3 * big : 1.1, was = q.t; q.big = big; q.t += dt; const hit = (a) => (was <= a && q.t > a);
    if (q.kind === "tap") { const gap = .2 - .06 * big; for (const [i, a] of [[0, .001], [1, gap]]) if (hit(a) || (a === .001 && !was)) { q.live[i] = { t: q.t, k: q.n }; q.n++; q.beat && q.beat(q.n); } } else if (!was) { q.n++; q.beat && q.beat(q.n); }
    if (q.t >= T) { q.t = 0; if (q.kind === "tap") q.live = []; }
  }
  /** 화면 한 장마다(stage 를 그린 뒤) */
  function draw() {
    if (!q && !drew) return; const m = document.querySelector("#cv"); if (!cv) { cv = document.createElement("canvas"); cv.id = "cue"; cv.setAttribute("aria-hidden", "true"); (document.querySelector("#hurt") || m).after(cv); g = cv.getContext("2d"); }
    if (cv.width !== m.width || cv.height !== m.height) { cv.width = m.width; cv.height = m.height; } g.clearRect(0, 0, cv.width, cv.height); drew = false; if (!q) return; drew = true;
    mine.forEach((o, i) => stamp({ ...o, old: i < mine.length - 2, s: o.s * (o.t < .06 ? 1.12 : 1) }));          // 최근 두 개만 또렷하고 앞의 것은 마른 피
    if (q.rest < REST) return; const P = q.at(), s = q.size * (1 + .3 * (q.big || 0));
    if (q.kind === "tap") q.live.forEach((l, i) => { const p = P.length === 2 ? P[i] : P[l.k % P.length], a = q.t - l.t; if (!p) return; const [x, y] = p; if (a > .62 - .2 * q.big) return; stamp({ x, y, s: s * (a < .07 ? 1.18 : 1), flip: !!i, r: i ? .16 : -.16 }); });
    else if (q.kind === "hold") {
      const [x, y] = P[0], D = cv.width / innerWidth, h = cv.width * s, e = Math.min(1, (q.rest - REST) / 2.2); stamp({ x, y, s: s * (1.1 - .1 * Math.min(1, q.t / .12)), r: -.08 }); g.fillStyle = soft ? "#6f7772" : "#5a0a08";          // 눌린 채로 피가 흘러내림
      for (const [dx, k] of [[-.2, .7], [.02, 1], [.17, .5]]) { const L = Math.round(h * .9 * k * e); g.fillRect(Math.round(x * D + dx * h), Math.round(y * D + h * .3), 2, L); g.fillRect(Math.round(x * D + dx * h) - 1, Math.round(y * D + h * .3) + L - 2, 4, 3); }
    } else {
      const [x0, y0] = P[0], [x1, y1] = q.to(), D = cv.width / innerWidth, u = Math.min(1, Math.max(0, (q.t - .18) / .5)), e = u * u * (3 - 2 * u), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e, h = cv.width * s, L = Math.hypot(x - x0, y - y0) * D, an = Math.atan2(y1 - y0, x1 - x0);
      g.save(); g.translate(x0 * D, y0 * D); g.rotate(an); const wob = (a, b) => .5 + .5 * Math.sin(a * 12.9 + Math.sin(a * 4.1) * 3 + b), half = h * .27; for (let v = -half; v < half; v++) {          // 손가락 · 손바닥이 지나간 결. 끌린 쪽(손 가까이)이 진하고 시작은 성김
          const lane = .35 + .65 * Math.pow(Math.abs(Math.cos(v / half * Math.PI * 1.55)), .7), t0 = wob(v, 1) * h * .22; for (let k = t0 | 0; k < L; k++) { const d = lane * (.45 + .55 * k / Math.max(1, L)) * (.55 + .45 * wob(v * .7, k * .055 + v)), z = B[(k & 3) * 4 + ((v + 400) & 3)] / 16; if (d < .3 + z * .4) continue; const l = d > .72 ? 1 : .72; g.fillStyle = soft ? `rgb(${120 * l | 0},${128 * l | 0},${122 * l | 0})` : `rgb(${104 * l | 0},${7 * l | 0},${6 * l | 0})`; g.fillRect(k, v | 0, 1, 1); } }
      g.restore(); stamp({ x, y, s, r: 0 });
    }
  }
  /** 단추 위에 찍을 때: at: () => EV.cue.over("#close") */
  const over = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return [[x - r.width * .1, y + r.height * .1], [x + r.width * .12, y - r.height * .1]]; };
  return { on, off, poke, over, tick, draw, get now() { return q; } };
})();
