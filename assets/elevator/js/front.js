/**
 * 심야 승강기 — 첫 화면(화면팀 7). 등이 나갔다 들어올 때마다 승강기 안의 것이 가까워져 있음.
 * 바뀌는 것은 꺼진 사이에만(페이드 없음). 순서 · 길이는 PLAY, 자리는 TALL · WIDE(그림 img/screen/front · front-w 의 좌표)에서 바꿈
 */
window.EV = window.EV || {};
EV.front = (function () {
  /* 한 줄 = [모습, 초, 꺼진 동안의 소리]. 꺼짐(dark)이 늘 사이에 있어 번쩍임은 1초에 두 번을 넘지 않음 */
  const PLAY = [["rear", 4.6], ["dark", .5, "step"], ["turn", 3], ["dark", .7, "step2"], ["door", 3.2], ["dark", 1.2, "step3"], ["near", 2.6], ["dark", 1.4], ["empty", 2.6], ["peek", 4.4], ["dark", .8, "breath"], ["face", .85], ["dark", 2.4]];
  const TALL = { pic: "front", w: 608, h: 1080, open: [[207, 248], [401, 248], [401, 609], [207, 609]], num: [497, 336, 47], rear: [304, 556, 212], door: [304, 611, 356], near: [300, 1010, 900], jamb: [207, 415, 74], peek: [207, 372, 150], face: [304, 330, 700], palms: [[118, 400, 66, -.3], [432, 505, 50, .25]], floor: [612, 1080], mid: [304, 250], lamp: [304, 300] };
  const WIDE = { pic: "front-w", w: 1280, h: 720, open: [[819, 133], [997, 107], [997, 607], [819, 575]], num: [1135, 223, 66], rear: [905, 530, 262], door: [906, 594, 446], near: [800, 1030, 940], jamb: [819, 330, 92], peek: [819, 270, 190], face: [985, 340, 700], palms: [[668, 285, 84, -.3], [1023, 420, 56, .25]], floor: [590, 720], mid: [908, 640], lamp: [945, 160] };
  const load = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.fetchPriority = "high"; i.src = s; });
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext("2d", { willReadFrequently: true })]; };
  const seed = (r) => () => (r = r * 16807 % 2147483647) / 2147483647, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const dots = (g, w, h) => { const D = g.getImageData(0, 0, w, h), d = D.data; for (let y = 0; y < h; y++) for (let a = 0; a < w; a++) for (let c = 0, i = (y * w + a) * 4, t = BY[(y & 3) * 4 + (a & 3)] / 16; c < 3; c++) d[i + c] = Math.floor(d[i + c] / 8.5 + t * .8 + .1) * 8.5; g.putImageData(D, 0, 0); };
  /** 사람 한 명. 고개만 목에서 꺾음(tilt). dk 어두운 정도 · rim 뒤의 빛이 가장자리에 걸리는 색 */
  function person(im, rig, h, tilt, dk, rim, thin = 1) {
    const w = im.width * h / im.height * thin, pad = Math.ceil(h * .13), [c, g] = cv(w + pad * 2, h + pad), cx = pad + w * rig.c, ny = pad + h * (1 - rig.neck), hh = im.height * (1 - rig.neck), k = h / im.height; g.imageSmoothingQuality = "high";
    g.drawImage(im, 0, hh, im.width, im.height - hh, pad, ny, w, h - (ny - pad)); g.save(); g.translate(cx, ny + h * .004); g.rotate(tilt); g.drawImage(im, 0, 0, im.width, hh + 6, pad - cx, -hh * k - h * .004, w, (hh + 6) * k); g.restore();
    const [s, q] = cv(c.width, c.height); q.drawImage(c, 0, 0); q.globalCompositeOperation = "source-in"; const E = q.createLinearGradient(0, pad, 0, pad + h * .8); E.addColorStop(0, rim || "#000"); E.addColorStop(.25, rim || "#000"); E.addColorStop(1, "#070b0b"); q.fillStyle = E; q.fillRect(0, 0, s.width, s.height); const [z, o] = cv(c.width, c.height); o.drawImage(c, 0, 0); o.globalCompositeOperation = "source-in"; o.fillStyle = "#010303"; o.fillRect(0, 0, z.width, z.height);
    g.globalCompositeOperation = "source-atop"; const G = g.createLinearGradient(0, pad, 0, pad + h); G.addColorStop(0, `rgb(3 6 6/${dk})`); G.addColorStop(1, `rgb(2 4 4/${Math.min(1, dk + .12)})`); g.fillStyle = G; g.fillRect(0, 0, c.width, c.height);
    return { c, s, z, dx: cx, dy: pad + h };
  }
  const put = (g, p, x, y, rim) => { x = Math.round(x - p.dx); y = Math.round(y - p.dy); if (rim) for (const d of [-rim, rim]) g.drawImage(p.s, x + d, y); if (rim) g.drawImage(p.s, x, y - rim); g.drawImage(p.c, x, y); };
  /** 등 뒤의 빛에 이쪽으로 길게 늘어진 그림자 */
  const shadow = (g, p, x, y, len, wide, a) => { const H = p.z.height, n = Math.round(len); g.globalAlpha = a; for (let i = 0; i < n; i++) { const q = i / n, W = p.z.width * (1 + wide * q); g.drawImage(p.z, 0, H - 1 - q * (H - 1), p.z.width, 1, x - p.dx / p.z.width * W, y + i, W, 1); } g.globalAlpha = 1; };
  const blood = (r, a) => { const v = r(); return `rgb(${52 + v * 36 | 0} ${6 + v * 6 | 0} ${6 + v * 6 | 0}/${a})`; };

  async function start(canvas, num, on, calm, soft) {
    const grown = () => localStorage.getItem("ev.adult") === "1"; let BACK, BLANK, FACE, HAND, PALM, CLOSED, full = false; const pic = {}, get = (n) => load(`img/${n}.webp?v=3`);                                   // 주소는 stage.js 와 같게(두 번 받지 않음)
    const ready_ = () => { if (CLOSED && full) EV.front.up(); }; get("closed").then((i) => { CLOSED = i; ready_(); }); Promise.all(["park-b", "park-x", "glass-face", "gap-hand", "glass-palm"].map((n) => get("who/" + n))).then((a) => { [BACK, BLANK, FACE, HAND, PALM] = a; full = a.every(Boolean); ready_(); });
    const RB = { c: .56, neck: .853 }, RF = { c: .438, neck: .853 }; let W = 0, H = 0, L, F, base, dark, i = 0, t0 = 0, last = -1, key = "", ready = false, shown = "", hands = false, leaf = null;
    const X = (x) => F.x + x * F.k, Y = (y) => F.y + y * F.k;
    const clip = (g) => { g.beginPath(); L.open.forEach((p) => g.lineTo(X(p[0]), Y(p[1]))); g.clip(); };
    const led = (g, n) => { const d = EV.cab.digits(n, 1), z = L.num[2] * F.k * .72 / 11, w = d.width * z; g.fillStyle = "#050605"; g.fillRect(X(L.num[0]) - L.num[2] * F.k * .44, Y(L.num[1]) - d.height * z * .75, L.num[2] * F.k * .88, d.height * z * 1.5); g.imageSmoothingEnabled = true; g.drawImage(d, X(L.num[0]) - w / 2, Y(L.num[1]) - d.height * z / 2, w, d.height * z); };
    /* 바탕: 가장자리를 어둠에 묻고, 벽의 손자국과 승강기 안으로 끌려 들어간 자국을 남김 */
    async function make(w, h) {
      const t = h > w; ready = false; L = t ? TALL : WIDE; const im = pic[L.pic] || (pic[L.pic] = await load(`img/screen/${L.pic}.webp?v=1`)); if (!im || w !== W || h !== H) return;
      const k = t ? Math.max(w / L.w / .86, h * 1.0 / L.h) : Math.max(w / 1280 * 1.13, h / 720 * 1.13); F = t ? { k, x: (w - L.w * k) / 2, y: -Math.min(L.h * k - h, .1 * L.h * k) } : { k, x: (w - 1280 * k) * .45, y: -Math.min(720 * k - h, .2 * 720 * k) };
      let g; [base, g] = cv(w, h); g.fillStyle = "#030505"; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = "high"; g.drawImage(im, F.x, F.y, L.w * k, L.h * k);
      const r = seed(29), [f0, f1] = L.floor, mx = L.mid[0]; g.save();
      for (let y = Y(f0 - (t ? 50 : 70)); y < h; y++) { const v = (y - F.y) / k, q = (v - f0) / (f1 - f0), half = (t ? 34 + 95 * Math.max(-.3, q) : 34 + 70 * Math.max(-.6, q)) * k, cx = X(mx + (t ? 16 : -90 * Math.max(-.3, q)) + 9 * Math.sin(v * .031)); for (let x = -half; x < half; x++) { const u = x / half, e = Math.sin(Math.floor((u + 1) * 9) * 37.7) * .5 + .5, a = (.2 + .75 * e) * (1 - u ** 4) * (.55 + .45 * Math.sin(v * .06 + e * 9)); if (a > .12) { g.fillStyle = `rgb(${40 + e * 24 | 0} 7 7/${a * .85})`; g.fillRect(cx + x | 0, y | 0, 1, 1); } } }
      if (PALM) for (const [x, y, s, rot] of L.palms) { const n = s * k, [c, q] = cv(n, n * 1.42); q.drawImage(PALM, 0, 0, n, n * 1.42); q.globalCompositeOperation = "source-in"; q.fillStyle = "#360808"; q.fillRect(0, 0, n, n * 1.42); q.globalCompositeOperation = "destination-out"; for (let j = 0; j < n * 16; j++) { q.fillStyle = `rgb(0 0 0/${r()})`; q.fillRect(r() * n | 0, r() * n * 1.42 | 0, 1, 1); }
        g.save(); g.translate(X(x), Y(y)); g.rotate(rot); for (let j = 0; j < 5; j++) { const a = Math.round((j - 2) * n * .17), l = n * (.8 + r() * 1.7); for (let d = 0; d < l; d++) { g.fillStyle = blood(r, .62 * (1 - d / l)); g.fillRect(a, d + n * .1 | 0, r() < 1 - d / l ? 2 : 1, 1); } } g.globalAlpha = .86; g.drawImage(c, -n / 2, -n * .71); g.restore(); }
      g.restore(); const c = [X(L.mid[0]), Y((L.open[0][1] + L.open[2][1]) / 2)], R = (t ? 560 : 560) * k, V = g.createRadialGradient(...c, R * .22, ...c, R); V.addColorStop(0, "rgb(2 4 4/.0)"); V.addColorStop(.45, "rgb(2 4 4/.42)"); V.addColorStop(1, "rgb(2 4 4/.93)"); g.fillStyle = V; g.fillRect(0, 0, w, h);
      let q; [dark, q] = cv(w, h); q.drawImage(base, 0, 0); q.fillStyle = "rgb(1 2 2/.93)"; q.fillRect(0, 0, w, h); led(q, num); ready = true; hands = !!PALM; leaf = null; key = "";
    }
    /** 어둠 속의 두 눈. 다음에 설 자리의 머리 높이 */
    const eyes = (g, [x, y, h], a) => { const e = Math.max(1, Math.round(h * F.k * .008)); g.fillStyle = `rgb(214 226 216/${a})`; for (const d of [-1, 1]) g.fillRect(Math.round(X(x) + d * h * F.k * .021 - e / 2), Math.round(Y(y - h * .925)), e, e); };
    function paint(name, t, next) {
      const C = canvas.getContext("2d", { willReadFrequently: true }), k = F.k, lit = name !== "dark"; C.globalAlpha = 1; C.drawImage(lit ? base : dark, 0, 0);
      if (name === "dark") { if (next === "door" || next === "near") { if (t > .35) eyes(C, L[next], .85); } dots(C, W, H); return; }
      if (name === "rear" || name === "turn") { const [x, y, h] = L.rear, b = name === "rear", p = person(b ? BACK : BLANK, b ? RB : RF, h * k, b ? -.95 * ss((t - 1.4) / 2.4) : .95, b ? .5 : .46, "#8fb0a4"); C.save(); clip(C); shadow(C, p, X(x), Y(y) - 1, 60 * k, .4, .6); put(C, p, X(x), Y(y), 0); C.restore(); }
      if (name === "door") { const [x, y, h] = L.door, p = person(BLANK, RF, h * k, .5 * (calm() ? .5 + .5 * Math.sin(t * .5) : 1 - ss((t - 1.2) / 1.2)), .8, "#56706a", .86); shadow(C, p, X(x), Y(y) - 2, 460 * k, 1.5, .8); put(C, p, X(x), Y(y), 1); }
      if (name === "near") { const [x, y, h] = L.near, p = person(BLANK, RF, h * k, .16, .93, "#34463f", .9); put(C, p, X(x), Y(y) - t * 3, 2); }
      if (name === "peek") { const u = Math.min(4, Math.floor(Math.max(0, t - .2) / .16)) / 4, [x, y, s] = L.jamb, hw = s * k * .5, hh = s * k * 1.06;
        const q = Math.round(ss((t - 1.5) / 2) * 24) / 24; if (q > 0) { const [fx, fy, fh] = L.peek, h = fh * k, w = FACE.width * h / FACE.height, [c, g] = cv(w * 1.5, h * 1.4); g.translate(w * .75, h * 1.1); g.rotate(.3 * q); g.drawImage(FACE, -w / 2, -h * .9, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; const G = g.createLinearGradient(0, 0, w * 1.5, 0); G.addColorStop(.2, "rgb(3 6 6/.75)"); G.addColorStop(.8, "rgb(3 6 6/.25)"); g.fillStyle = G; g.fillRect(0, 0, c.width, c.height); C.save(); clip(C); C.drawImage(c, X(fx) - w * 1.25 + w * .46 * q, Y(fy) - h * .3); C.restore(); }
        if (u > 0) { const [c, g] = cv(hw, hh); g.drawImage(HAND, 0, 0, hw, hh); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgb(6 10 10/.34)"; g.fillRect(0, 0, hw, hh); C.save(); C.beginPath(); C.rect(0, 0, X(x) + 2, H); C.clip(); C.drawImage(c, X(x) + 2 - hw * u, Y(y)); C.restore(); } }
      if (name === "face") { const [x, y, h] = L.face, w = FACE.width * h / FACE.height * k; C.fillStyle = "rgb(2 3 3/.9)"; C.fillRect(0, 0, W, H); const [c, g] = cv(w, h * k); g.drawImage(FACE, 0, 0, w, h * k); g.globalCompositeOperation = "source-atop"; const G = g.createRadialGradient(w * .5, h * k * .42, w * .1, w * .5, h * k * .45, w * .72); G.addColorStop(0, "rgb(3 6 6/.3)"); G.addColorStop(.55, "rgb(3 6 6/.62)"); G.addColorStop(1, "rgb(2 3 3/1)"); g.fillStyle = G; g.fillRect(0, 0, w, h * k); const z = 1 + t * .05; C.drawImage(c, X(x) - w * z / 2, Y(y) - h * k * z * .5, w * z, h * k * z); }
      if (name !== "face") led(C, name === "empty" || name === "peek" ? 4 : num); dots(C, W, H);
    }
    const A = EV.sound, cue = (n) => { if (n === "dark") { A.play("zap", { vol: .4 }); A.loop("buzz", 0, .05); } else { A.play("tick", { vol: .3 }); A.loop("buzz", n === "empty" || n === "peek" ? .08 : .35, .05); } if (n === "turn") A.play("neck", { vol: .7, at: .5 }); if (n === "near") A.play("breath", { vol: .8 }); if (n === "peek") { A.play("finger", { vol: .35, at: .2 }); } if (n === "face") A.play("sting", { vol: .6 }); };
    const noise = (n) => { if (!n) return; const c = { step: 1, step2: 2, step3: 3 }[n]; if (c) for (let j = 0; j < c; j++) A.play("step" + (j % 3 + 1), { vol: .3 + c * .15, at: .12 + j * .36, wet: .4 }); else A.play(n, { vol: .9 }); };
    const go = (n) => { i = n % PLAY.length; if (PLAY[i][0] === "face" && soft()) i = 0; };
    const enter = (ms) => { t0 = ms; cue(PLAY[i][0]); noise(PLAY[i][2]); };
    /* ---------- 불러오는 동안: 닫힌 문의 유리로 승강기 불빛이 한 층씩 지나가고, 지나갈 때마다 안에 선 것이 달라짐. 다 받으면 멈추고 문이 열려 그대로 첫 화면 ---------- */
    const PASS = 1.15, GAP = .4, STOP = .6, OPEN = .7, MORE = 5; let got = 0, came = false, end = null, n0 = -1, t1 = 0, open = 0, up = MORE, t3 = 0;                 // 초: 지나감 · 어두운 사이 · 멈춤 · 문 열림. MORE 는 몇 층 위부터 셀지
    /** 닫힌 문 그림에서 두 짝을 떼어 유리를 뚫고, 이 화면의 문 자리에 맞춰 세로줄마다 눕힘 */
    function leaves() {
      const xs = L.open.map((p) => X(p[0])), ys = L.open.map((p) => Y(p[1])), x0 = Math.floor(xs[0]), w = Math.ceil(xs[1]) - x0, y0 = Math.floor(Math.min(...ys)) - 2, h = Math.ceil(Math.max(...ys)) + 2 - y0, [flat, f] = cv(494, 720); f.drawImage(CLOSED, 391, 0, 494, 720, 0, 0, 494, 720);
      f.globalCompositeOperation = "source-atop"; f.fillStyle = "rgb(2 4 4/.62)"; f.fillRect(0, 0, 494, 720); f.globalCompositeOperation = "source-over"; for (const a of [51, 307]) { f.clearRect(a, 80, 142, 446); f.fillStyle = "rgb(4 9 8/.3)"; f.fillRect(a, 80, 142, 446); }
      const [c, g] = cv(w, h); g.imageSmoothingQuality = "high"; for (let i = 0; i < w; i++) { const q = i / w, a = ys[0] + (ys[1] - ys[0]) * q - y0, b = ys[3] + (ys[2] - ys[3]) * q - y0; g.drawImage(flat, q * 494, 0, 494 / w, 720, i, a - 1.5, 1, b - a + 3); } return { c, x0, y0, w, h, m: w >> 1 };
    }
    /** 승강기 안의 k 번째 모습. 유리가 두 짝이라 가운데가 아니라 왼쪽 유리에 세움 */
    function inside(k) {
      const { x0, y0, w, h } = leaf, [c, g] = cv(w, h); g.drawImage(base, -x0, -y0); const at = (im, rig, H1, dk, tilt) => { const p = person(im, rig, H1 * h, tilt, dk, "#8fb0a4"); put(g, p, w * .25, h * (.22 + H1), 1); };
      if (full && k > 0) { if (k !== 1) return c; if (soft() || !grown()) at(BACK, RB, .72, .55, 0); else { const fh = h * .46, fw = FACE.width * fh / FACE.height, n = w * .3; g.globalAlpha = .9; g.drawImage(FACE, w * .25 - fw / 2, h * .2, fw, fh); g.drawImage(PALM, w * .62, h * .34, n, n * 1.42); g.globalAlpha = 1; g.fillStyle = "rgb(3 7 7/.35)"; g.fillRect(0, 0, w, h); } }
      return c;
    }
    function loading(ms) {
      if (!leaf) { if (!CLOSED) return; leaf = leaves(); } if (n0 < 0) { n0 = full ? 1 : 0; t1 = t3 = ms; } if (up > Math.max(1, Math.ceil(MORE * (1 - got))) && ms - t3 > 230) { up--; t3 = ms; } if (PALM && !hands && !end) { make(W, H); return; }
      const C = canvas.getContext("2d", { willReadFrequently: true }), { c, x0, y0, w, h, m } = leaf; let t = (ms - t1) / 1000, y = 0, lit = 0;
      if (!end && t > PASS && got >= 1 && full) end = { t: ms }; else if (!end && t > PASS + GAP) { if (full) n0++; t1 = ms; t = 0; leaf.k = ""; }
      if (end) { t = (ms - end.t) / 1000; const q = Math.min(1, t / STOP); y = -(1 - q) * (1 - q); lit = q; open = ss((t - STOP - .15) / OPEN); } else { const q = t / PASS; y = q * 2 - 1; lit = q < 1 ? 1 - Math.abs(y) : 0; }
      C.drawImage(base, 0, 0); C.fillStyle = `rgb(1 2 2/${(.84 - .16 * lit) * (1 - open)})`; C.fillRect(0, 0, W, H); C.save(); clip(C); C.fillStyle = "#020303"; C.fillRect(x0, y0, w, h); const k = "k" + (end ? "end" : n0); if (leaf.k !== k) { leaf.k = k; if (!end) leaf.in = inside(n0); }
      if (end && !leaf.fin) { const p = person(BACK, RB, L.rear[2] * F.k, 0, .5, "#8fb0a4"); leaf.fin = cv(w, h)[0]; const g = leaf.fin.getContext("2d"); g.translate(-x0, -y0); g.drawImage(base, 0, 0); shadow(g, p, X(L.rear[0]), Y(L.rear[1]) - 1, 60 * F.k, .4, .6); put(g, p, X(L.rear[0]), Y(L.rear[1]), 0); }
      if (end || t < PASS) C.drawImage(leaf.fin || leaf.in, x0, y0 + Math.round(y * h * 1.05)); const d = Math.round(open * m); C.drawImage(c, 0, 0, m, h, x0 - d, y0, m, h); C.drawImage(c, m, 0, w - m, h, x0 + m + d, y0, w - m, h); C.restore();
      led(C, num + (end ? 0 : up)); dots(C, W, H); if (end && open >= 1) came = true;
    }
    /** 불러온 정도 0~1. 1 이면 지나가던 것만 마저 지나가고 문이 열림. 아무도 이것을 기다리지 않음(첫 화면 글자와 시작 단추는 이미 떠 있음) */
    const progress = (v) => { got = Math.max(got, v); };
    EV.front.progress = progress;
    const run = (ms) => {
      requestAnimationFrame(run); const md = document.body.dataset.mode; if (md === "play") came = true; if (md === "load" || (md === "home" && !came)) { if (ms - last < 45) return; last = ms; const e = document.documentElement, n = Math.max(1, Math.round(Math.min(e.clientWidth, innerHeight) * Math.min(2, devicePixelRatio || 1) / 270)), z = Math.min(2, devicePixelRatio || 1) / n, w = Math.round(canvas.clientWidth * z), h = Math.round(canvas.clientHeight * z); if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; make(w, h); } if (ready) loading(ms); return; }
      if (!full) return; if (!on()) { if (shown) document.body.classList.remove("is-out"); shown = ""; i = 0; t0 = 0; return; }
      const C = document.querySelector("#cv"); if (C.width !== W || C.height !== H) { W = canvas.width = C.width; H = canvas.height = C.height; make(W, H); } if (!ready || ms - last < 70) return; last = ms;
      if (calm()) { document.body.classList.remove("is-out"); i = 0; t0 = 0; const s = "calm" + Math.floor(ms / 280); if (s !== key) { key = s; paint("door", ms / 1000); } shown = "calm"; return; }
      const held = !document.querySelector("#modal").hidden; if (!t0) { t0 = ms; } if (held) t0 = ms;                       // 19세 안내가 떠 있으면 첫 모습에서 기다림
      if ((ms - t0) / 1000 > PLAY[i][1]) { go(i + 1); enter(ms); }
      const [n] = PLAY[i], t = (ms - t0) / 1000, q = n === "empty" ? 0 : n === "dark" ? +(t > .35) : Math.floor(t * 12), s = i + ":" + q; if (s === key) return; key = s; shown = n; document.body.classList.toggle("is-out", n === "dark"); paint(n, t, PLAY[(i + 1) % PLAY.length][0]);
    };
    requestAnimationFrame(run); EV.front.at = (n, t) => { i = n; t0 = performance.now() - t * 1000; };                         // 화면 확인용
  }
  /** 제목 글자 끝에서 흘러내리는 피. 다 흐르면 멈춤 */
  function bleed(logo, c, on) {
    const g = c.getContext("2d"); c.width = 250; c.height = 96; const d = logo.getContext("2d").getImageData(0, 0, 250, 64).data, a = (x, y) => y < 64 && d[(y * 250 + x) * 4] > 120, r = seed(91), P = [];
    for (const x0 of [16, 41, 67, 96, 128, 150, 183, 214, 237]) { let b = null; for (let x = x0 - 7; x < x0 + 8; x++) for (let y = 63; y > 30; y--) if (a(x, y)) { if (!b || y > b[1]) b = [x, y]; break; } if (b) P.push({ x: b[0], y: b[1], l: 6 + r() * r() * 34, w: r() < .45 ? 2 : 1, at: r() * 9, v: 1.2 + r() * 2.4 }); }
    for (let y = 26; y < 64; y++) for (let x = 0; x < 250; x++) { if (!a(x, y)) continue; const n = P.reduce((m, p) => Math.min(m, Math.abs(x - p.x) / 9 + (p.y - y) / 30), 9); if (n + r() * .35 < .72) { g.fillStyle = `rgb(${92 + r() * 34 | 0} 12 11)`; g.fillRect(x, y, 1, 1); } }
    const T = performance.now(); let k = ""; const run = (ms) => { const t = (ms - T) / 1000; if (t < 40) setTimeout(() => requestAnimationFrame(run), 110); if (!on()) return; for (const p of P) { const l = Math.min(p.l, Math.max(0, t - p.at) * p.v) | 0; if (!l) continue; g.fillStyle = "#6a0e0d"; g.fillRect(p.x, p.y, p.w, l); g.fillStyle = "#8a1512"; g.fillRect(p.x, p.y + l - 1, p.w, 2); } }; run(T);
  }
  let up; const shown = new Promise((ok) => { up = ok; });                                             // shown: 첫 화면을 그릴 그림(300KB쯤)만 다 받은 때
  return { start, bleed, PLAY, up, shown };
})();
