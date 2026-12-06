/**
 * 조안코안 › 칸 세기 (2026-12-05, 사용자 요청 「노랑이 14칸인지 15칸인지 세야 되는데 헷갈려」)
 * ---------------------------------------------------------
 *   JJ.knitCount.open({ title, key?, draw: async (너비 px) => canvas, step?: (d) => void })
 *     도안 그림 위에서 칸(격자)을 찾고, 한 줄(단)이나 세로 한 줄(코)을 고르면
 *     같은 색이 몇 칸 이어지는지 「노랑 14 · 흰색 3」처럼 세어 줌. 아이패드 손가락 조작 기준.
 *   1) 칸이 있는 부분을 손가락으로 둘러쌈 → 2) 격자를 저절로 찾음(못 찾으면 칸 수 · 모서리를 직접 맞춤)
 *   3) 줄을 누르면 색 묶음과 칸 수, 칸을 누르면 그 색 묶음만 크게 · 칸마다 번호
 *   「지금 뜨는 단」 +1 로 한 단씩 따라감 — 그 아래(다 뜬 단)는 흐리게, 도안 화면의 단수 카운터도 같이(o.step)
 *   격자 · 고른 줄 · 읽는 방향은 이 기기(localStorage)에 도안 쪽마다 기억 — 드라이브에는 저장하지 않음
 *   색 이름은 그림의 색으로 어림한 것이라 틀릴 수 있음(색 견본을 같이 보여 줌). 결과를 지어내지 않음
 */
(function () {
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const SENS = { fine: 9, mid: 16, wide: 26 }; // 색 구분: 같은 색으로 묶는 거리(Lab)
  const SENS_NAME = { fine: "섬세하게", mid: "보통", wide: "넓게" };
  const KEY = (k) => `jj.knit.count.${k}`;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ================= 격자 찾기 ================= */
  // 선 세기 곡선: axis "x" 면 세로선(x 마다), "y" 면 가로선(y 마다). 가는 어두운 선 + 색 경계
  function profile(gray, W, b, axis) {
    const [x0, y0, x1, y1] = b.map(Math.round);
    const n = axis === "x" ? x1 - x0 : y1 - y0, m = axis === "x" ? y1 - y0 : x1 - x0;
    const P = new Float32Array(Math.max(0, n));
    if (n < 12 || m < 4) return P;
    const step = Math.max(1, Math.floor(m / 700));
    for (let i = 2; i < n - 2; i++) {
      let s = 0;
      for (let j = 0; j < m; j += step) {
        let c, l, r, nx;
        if (axis === "x") { const o = (y0 + j) * W + x0 + i; c = gray[o]; l = gray[o - 2]; r = gray[o + 2]; nx = gray[o + 1]; }
        else { const o = (y0 + i) * W + x0 + j; c = gray[o]; l = gray[o - 2 * W]; r = gray[o + 2 * W]; nx = gray[o + W]; }
        const v = (l + r) / 2 - c;
        if (v > 0) s += v;
        s += 0.3 * Math.abs(nx - c);
      }
      P[i] = s;
    }
    const Q = new Float32Array(n); // [1 2 1] 다듬기
    for (let i = 1; i < n - 1; i++) Q[i] = (P[i - 1] + 2 * P[i] + P[i + 1]) / 4;
    return Q;
  }
  // 반복 간격(칸 크기) 어림: 자기상관의 첫 번째 뚜렷한 봉우리
  function lagOf(P) {
    const n = P.length;
    let mean = 0;
    for (let i = 0; i < n; i++) mean += P[i];
    mean /= n;
    const D = new Float32Array(n);
    let v0 = 0;
    for (let i = 0; i < n; i++) { D[i] = P[i] - mean; v0 += D[i] * D[i]; }
    if (!v0) return 0;
    const max = Math.min(400, Math.floor(n / 3)), ac = new Float32Array(max + 2);
    for (let L = 3; L <= max + 1; L++) { let s = 0; for (let i = 0; i + L < n; i++) s += D[i] * D[i + L]; ac[L] = (s / v0) * (n / (n - L)); }
    const peaks = [];
    for (let L = 5; L <= max; L++) if (ac[L] > ac[L - 1] && ac[L] >= ac[L + 1] && ac[L] > 0.12) peaks.push(L);
    if (!peaks.length) return 0;
    const top = Math.max(...peaks.map((L) => ac[L]));
    return peaks.find((L) => ac[L] >= 0.55 * top) || 0;
  }
  // 한 방향의 선 위치: { a, b, n } (상자 안 좌표) 또는 null
  function lines(P, L) {
    const n = P.length;
    if (!L) return null;
    const near = (x) => { const i = Math.round(x); let m = 0; for (let k = i - 1; k <= i + 1; k++) if (k >= 0 && k < n && P[k] > m) m = P[k]; return m; };
    const combAt = (L0, w) => {
      let best = { s: -1, p: L0, ph: 0 };
      for (let p = Math.max(4, L0 - w); p <= L0 + w; p += 0.02) {
        for (let ph = 0; ph < p; ph += 0.5) {
          let s = 0, c = 0;
          for (let x = ph; x < n; x += p) { s += near(x); c++; }
          s /= c || 1;
          if (s > best.s) best = { s, p, ph };
        }
      }
      return best;
    };
    let best = combAt(L, 1.5);
    // 5칸 · 10칸마다 굵은 선이 있는 도안: 굵은 선 간격을 칸으로 잘못 고르지 않게, 사이에 가는 선이 고르게 있으면 나눔
    const sorted = Float32Array.from(P).sort(), base = sorted[Math.floor(n * 0.5)] || 0;
    for (const d of [10, 8, 6, 5, 4, 3, 2]) {
      const q = best.p / d;
      if (q < 5) continue;
      let lo = Infinity, cnt = 0, sum = 0;
      for (let j = 1; j < d; j++) {
        let s = 0, c = 0;
        for (let x = best.ph + j * q; x < n; x += best.p) { s += near(x); c++; }
        if (c) { s /= c; lo = Math.min(lo, s); sum += s; cnt++; }
      }
      if (cnt === d - 1 && lo > base * 1.6 && lo > best.s * 0.12) { best = combAt(q, Math.min(1.5, q * 0.1)); break; }
    }
    // 선마다 실제 봉우리 자리 · 세기
    const at = [];
    for (let k = 0; best.ph + k * best.p < n; k++) {
      const x = best.ph + k * best.p, w = Math.max(1, Math.floor(best.p / 4));
      let bi = Math.round(x), bv = -1;
      for (let i = Math.round(x) - w; i <= Math.round(x) + w; i++) if (i >= 0 && i < n && P[i] > bv) { bv = P[i]; bi = i; }
      at.push({ k, x: bi, v: bv });
    }
    if (at.length < 3) return null;
    const vs = at.map((a) => a.v).sort((a, b) => a - b), ref = vs[Math.floor(vs.length * 0.75)], thr = ref * 0.35;
    const ok = at.map((a) => a.v >= thr);
    for (let i = 1; i < ok.length - 1; i++) if (!ok[i] && ok[i - 1] && ok[i + 1]) ok[i] = "gap"; // 한 줄 빠진 곳은 이어 줌
    let run = null, cur = null;
    ok.forEach((o, i) => { if (o) { if (!cur) cur = { s: i, e: i }; else cur.e = i; if (!run || cur.e - cur.s > run.e - run.s) run = { ...cur }; } else cur = null; });
    if (!run || run.e - run.s < 2) return null;
    // 양 끝의 약한 선(단 번호 · 글자)은 뺌: 격자 안 선 세기의 가운데 값보다 한참 약하면 격자가 아님
    const mid = at.slice(run.s, run.e + 1).map((a) => a.v).sort((x, y) => x - y)[Math.floor((run.e - run.s) / 2)];
    while (run.e - run.s > 2 && at[run.s].v < mid * 0.6) run.s++;
    while (run.e - run.s > 2 && at[run.e].v < mid * 0.6) run.e--;
    if (typeof window !== "undefined" && window.JJ_KQ_DEBUG) console.log("kq", at.slice(Math.max(0, run.s - 2), run.e + 3).map((a) => Math.round(a.v)).join(" "), "mid", Math.round(mid));
    // 고른 줄들로 간격 · 시작을 다시 맞춤(최소제곱)
    const pts = at.slice(run.s, run.e + 1).filter((a, i) => ok[run.s + i] === true);
    let sk = 0, sx = 0, skk = 0, skx = 0;
    pts.forEach((a) => { sk += a.k; sx += a.x; skk += a.k * a.k; skx += a.k * a.x; });
    const N = pts.length, den = N * skk - sk * sk;
    const p = den ? (N * skx - sk * sx) / den : best.p, ph = den ? (sx - p * sk) / N : best.ph;
    if (!(p > 3)) return null;
    let mean = 0;
    for (let i = 0; i < n; i++) mean += P[i];
    mean /= n;
    const inRun = pts.reduce((s, a) => s + a.v, 0) / N;
    if (inRun < mean * 1.5) return null; // 반복이 뚜렷하지 않음
    return { a: ph + at[run.s].k * p, b: ph + at[run.e].k * p, n: run.e - run.s, p };
  }
  // 상자 [x0,y0,x1,y1] 안에서 격자 찾기 → { grid, found: "both"|"x"|"y"|"" }
  function detect(img, box) {
    const [x0, y0, x1, y1] = box;
    const px = profile(img.gray, img.w, box, "x"), py = profile(img.gray, img.w, box, "y");
    const X = lines(px, lagOf(px)), Y = lines(py, lagOf(py));
    const g = { x0, y0, x1, y1, cols: 10, rows: 10 };
    if (X) { g.x0 = x0 + X.a; g.x1 = x0 + X.b; g.cols = X.n; }
    if (Y) { g.y0 = y0 + Y.a; g.y1 = y0 + Y.b; g.rows = Y.n; }
    // 한쪽만 찾으면 칸이 대개 정사각형에 가깝다고 보고 어림 (화면에서 확인 · 수정)
    if (X && !Y) g.rows = Math.max(1, Math.round((y1 - y0) / X.p));
    if (Y && !X) g.cols = Math.max(1, Math.round((x1 - x0) / Y.p));
    return { grid: g, found: X && Y ? "both" : X ? "x" : Y ? "y" : "" };
  }

  /* ================= 칸 색 · 색 묶기 ================= */
  function lab(r, g, b) {
    const f = (c) => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; };
    const R = f(r), G = f(g), B = f(b);
    let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + G * 0.7152 + B * 0.0722, z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    x = h(x); y = h(y); z = h(z);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // 칸마다 가운데 부분의 가장 많은 색 (기호 · 선이 섞여도 바탕색을 고름)
  function cellColors(img, g) {
    const { data, w } = img, cw = (g.x1 - g.x0) / g.cols, ch = (g.y1 - g.y0) / g.rows;
    const bins = new Uint16Array(4096), touched = [], out = new Array(g.rows * g.cols);
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
      const ax = g.x0 + (c + 0.25) * cw, bx = g.x0 + (c + 0.75) * cw, ay = g.y0 + (r + 0.25) * ch, by = g.y0 + (r + 0.75) * ch;
      const sx = Math.max(1, (bx - ax) / 6), sy = Math.max(1, (by - ay) / 6), px = [];
      for (let y = ay; y <= by; y += sy) for (let x = ax; x <= bx; x += sx) {
        const xi = clamp(Math.round(x), 0, img.w - 1), yi = clamp(Math.round(y), 0, img.h - 1), o = (yi * w + xi) * 4;
        const R = data[o], G = data[o + 1], B = data[o + 2], k = ((R >> 4) << 8) | ((G >> 4) << 4) | (B >> 4);
        if (!bins[k]) touched.push(k);
        bins[k]++;
        px.push(k, R, G, B);
      }
      let mk = touched[0], mv = 0;
      touched.forEach((k) => { if (bins[k] > mv) { mv = bins[k]; mk = k; } });
      let sr = 0, sg = 0, sb = 0, sn = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i] === mk) { sr += px[i + 1]; sg += px[i + 2]; sb += px[i + 3]; sn++; }
      touched.forEach((k) => { bins[k] = 0; });
      touched.length = 0;
      out[r * g.cols + c] = sn ? [sr / sn, sg / sn, sb / sn] : [255, 255, 255];
    }
    return out;
  }
  // 비슷한 색끼리 묶음 → { ids(칸마다 묶음 번호), groups: [{ rgb, name, n }] }
  function cluster(colors, sens) {
    const T = SENS[sens] || SENS.mid, labs = colors.map((c) => lab(c[0], c[1], c[2]));
    const hist = new Map();
    labs.forEach((l, i) => { const k = l.map((v) => Math.round(v / 3)).join(); const h = hist.get(k); if (h) h.n++; else hist.set(k, { l, n: 1, i }); });
    const centers = [];
    [...hist.values()].sort((a, b) => b.n - a.n).forEach((h) => { if (!centers.some((c) => dist(c, h.l) < T)) centers.push(h.l); });
    const ids = labs.map((l) => { let bi = 0, bd = Infinity; centers.forEach((c, i) => { const d = dist(c, l); if (d < bd) { bd = d; bi = i; } }); return bi; });
    const sum = centers.map(() => [0, 0, 0, 0]);
    ids.forEach((id, i) => { const s = sum[id], c = colors[i]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++; });
    let groups = sum.map((s) => ({ rgb: s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]].map(Math.round) : [255, 255, 255], n: s[3] }));
    groups.forEach((x) => { x.name = colorName(x.rgb); x.L = lab(...x.rgb)[0]; });
    // 이름이 겹치면 밝은 순서로 ① ②
    const by = {};
    groups.forEach((x) => (by[x.name] = by[x.name] || []).push(x));
    Object.values(by).forEach((xs) => { if (xs.length < 2) return; xs.sort((a, b) => b.L - a.L).forEach((x, i) => { x.name += ` ${"①②③④⑤⑥⑦⑧⑨"[i] || i + 1}`; }); });
    return { ids, groups };
  }
  // 그림의 색으로 어림한 한국어 색 이름
  function colorName([r, g, b]) {
    const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, v = max, s = max ? (max - min) / max : 0;
    let h = 0;
    if (max !== min) {
      const d = max - min, R = r / 255, G = g / 255, B = b / 255;
      h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
      h = (h * 60 + 360) % 360;
    }
    if (v < 0.2) return "검정";
    if (s < 0.12 || (s < 0.2 && v < 0.5)) return v > 0.92 ? "흰색" : v > 0.72 ? "연회색" : v > 0.42 ? "회색" : "진회색";
    const pale = s < 0.35 && v > 0.8, dark = v < 0.55;
    if (h >= 18 && h < 50 && s < 0.4 && v > 0.7) return "베이지";
    if (h < 12 || h >= 345) return pale ? "연분홍" : dark ? "자주" : "빨강";
    if (h < 42) return dark ? "갈색" : pale ? "살구" : "주황";
    if (h < 68) return dark ? "카키" : pale ? "연노랑" : "노랑";
    if (h < 95) return dark ? "올리브" : "연두";
    if (h < 165) return pale ? "연초록" : dark ? "진초록" : "초록";
    if (h < 195) return "청록";
    if (h < 250) return dark ? "남색" : pale || v > 0.85 && s < 0.5 ? "하늘" : "파랑";
    if (h < 290) return pale ? "연보라" : "보라";
    return pale ? "연분홍" : dark ? "자주" : "분홍";
  }
  // 한 줄의 같은 색 묶음 (읽는 순서대로) [{ id, n, cells: [격자 번호…] }]
  function runsOf(st, cl) {
    const g = st.grid, out = [];
    const idx = [];
    if (st.axis === "row") { for (let i = 0; i < g.cols; i++) { const c = st.dir === "rtl" ? g.cols - 1 - i : i; idx.push(st.row * g.cols + c); } }
    else { for (let i = 0; i < g.rows; i++) idx.push((g.rows - 1 - i) * g.cols + st.col); }
    idx.forEach((k) => { const id = cl.ids[k], last = out[out.length - 1]; if (last && last.id === id) { last.n++; last.cells.push(k); } else out.push({ id, n: 1, cells: [k] }); });
    return out;
  }

  /* ================= 화면 ================= */
  function open(o) {
    const M = JJ.knitM, wakeWas = !!(M && M.wake.want);
    const dlg = document.createElement("dialog");
    dlg.className = "kq";
    dlg.setAttribute("aria-label", "칸 세기");
    dlg.innerHTML = `<div class="kq-in">
      <header class="kq-top">
        <button type="button" class="kq-close" data-x>닫기</button>
        <div class="kq-title"><b>칸 세기</b><small>${esc(o.title || "")}</small></div>
        <div class="kq-seg kq-mode" role="tablist" aria-label="할 일" data-modes hidden><button type="button" role="tab" data-mode="count">세기</button><button type="button" role="tab" data-mode="grid">격자 맞추기</button></div>
      </header>
      <div class="kq-stage" data-stage><canvas aria-label="도안 그림 — 줄이나 칸을 눌러 세기"></canvas><p class="kq-wait" data-wait role="status">도안을 불러오고 있어요.</p>
        <div class="kq-zoom" role="group" aria-label="확대"><button type="button" data-z="1" aria-label="확대">+</button><button type="button" data-z="-1" aria-label="축소">−</button><button type="button" data-fitv aria-label="전체 보기">⤢</button></div></div>
      <aside class="kq-side" data-side aria-live="polite"></aside></div>`;
    document.body.append(dlg);
    const $ = (s) => dlg.querySelector(s), stage = $("[data-stage]"), cv = stage.querySelector("canvas"), ctx = cv.getContext("2d"), side = $("[data-side]");
    let img = null, alive = true, view = { s: 1, x: 0, y: 0 }, moved = false;
    let saved = null;
    try { saved = o.key ? JSON.parse(localStorage.getItem(KEY(o.key)) || (o.legacyKey && localStorage.getItem(KEY(o.legacyKey))) || "null") : null; } catch (e) {}
    // st: 화면 상태. grid 는 그림 픽셀 좌표(저장할 때는 0~1 비율)
    const st = { step: "box", mode: "grid", axis: "row", dir: "rtl", sens: "mid", row: 0, col: 0, cur: 1, grid: null, pick: -1, box: null, found: null, busy: false };
    let cl = null, clKey = "";
    const save = () => {
      if (!o.key || !st.grid || !img) return;
      const g = st.grid;
      try { localStorage.setItem(KEY(o.key), JSON.stringify({ g: [g.x0 / img.w, g.y0 / img.h, g.x1 / img.w, g.y1 / img.h, g.cols, g.rows], axis: st.axis, dir: st.dir, sens: st.sens, row: st.row, col: st.col, cur: st.cur })); } catch (e) {}
    };
    const colors = () => {
      const g = st.grid, k = [g.x0, g.y0, g.x1, g.y1, g.cols, g.rows, st.sens].map((v) => (typeof v === "number" ? v.toFixed(1) : v)).join();
      if (k !== clKey) { clKey = k; cl = cluster(cellColors(img, g), st.sens); }
      return cl;
    };

    /* ---------- 좌표 ---------- */
    const toScr = (x, y) => [x * view.s + view.x, y * view.s + view.y];
    const toImg = (x, y) => [(x - view.x) / view.s, (y - view.y) / view.s];
    const W = () => stage.clientWidth, H = () => stage.clientHeight;
    function fit(b) {
      if (!img) return;
      const [x0, y0, x1, y1] = b || [0, 0, img.w, img.h], pad = 28, right = 78; // 오른쪽은 확대 단추 자리
      view.s = Math.min((W() - pad - right) / (x1 - x0), (H() - pad * 2) / (y1 - y0));
      view.x = pad + (W() - pad - right - (x1 - x0) * view.s) / 2 - x0 * view.s;
      view.y = (H() - (y1 - y0) * view.s) / 2 - y0 * view.s;
      paint();
    }
    function zoomAt(k, cx, cy) {
      const s = clamp(view.s * k, 0.05, 40), r = s / view.s;
      view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; view.s = s;
      moved = true; paint();
    }
    // 고른 줄이 화면 밖이면 보이게 옮김
    function show(rect) {
      const [ax, ay] = toScr(rect[0], rect[1]), [bx, by] = toScr(rect[2], rect[3]), m = 30;
      if (ay < m) view.y += m - ay; else if (by > H() - m) view.y -= by - (H() - m);
      if (ax < m && bx - ax < W() - 2 * m) view.x += m - ax; else if (bx > W() - m && bx - ax < W() - 2 * m) view.x -= bx - (W() - m);
    }

    /* ---------- 그리기 ---------- */
    let raf = 0;
    function paint() { if (!raf) raf = requestAnimationFrame(draw); }
    function size() {
      const d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(W() * d), h = Math.round(H() * d);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      return d;
    }
    function draw() {
      raf = 0;
      if (!alive) return;
      const d = size();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#EFE8D6"; ctx.fillRect(0, 0, cv.width, cv.height);
      if (!img) return;
      ctx.setTransform(d * view.s, 0, 0, d * view.s, d * view.x, d * view.y);
      ctx.imageSmoothingEnabled = view.s < 2;
      ctx.drawImage(img.cv, 0, 0);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      if (st.step === "box") { if (st.box) rectDash(st.box); return; }
      const g = st.grid, cw = (g.x1 - g.x0) / g.cols, ch = (g.y1 - g.y0) / g.rows, cs = Math.min(cw, ch) * view.s;
      const P = (c, r) => toScr(g.x0 + c * cw, g.y0 + r * ch);
      // 격자선
      if (st.mode === "grid" || cs >= 9) {
        ctx.beginPath();
        for (let c = 0; c <= g.cols; c++) { const [x, y] = P(c, 0), [, y2] = P(c, g.rows); ctx.moveTo(x, y); ctx.lineTo(x, y2); }
        for (let r = 0; r <= g.rows; r++) { const [x, y] = P(0, r), [x2] = P(g.cols, r); ctx.moveTo(x, y); ctx.lineTo(x2, y); }
        ctx.strokeStyle = st.mode === "grid" ? "rgba(58,102,153,.75)" : "rgba(58,102,153,.22)";
        ctx.lineWidth = st.mode === "grid" ? 1 : 0.8; ctx.stroke();
      }
      const [ox0, oy0] = P(0, 0), [ox1, oy1] = P(g.cols, g.rows);
      ctx.strokeStyle = "#1F3A5F"; ctx.lineWidth = 2; ctx.strokeRect(ox0, oy0, ox1 - ox0, oy1 - oy0);
      if (st.mode === "grid") { [[ox0, oy0], [ox1, oy0], [ox0, oy1], [ox1, oy1]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,224,138,.95)"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#1F3A5F"; ctx.stroke(); }); return; }
      // 세기: 고른 줄 밖은 옅게 가림 (줄자)
      const line = st.axis === "row" ? [g.x0, g.y0 + st.row * ch, g.x1, g.y0 + (st.row + 1) * ch] : [g.x0 + st.col * cw, g.y0, g.x0 + (st.col + 1) * cw, g.y1];
      const [lx0, ly0] = toScr(line[0], line[1]), [lx1, ly1] = toScr(line[2], line[3]);
      ctx.fillStyle = "rgba(255,250,236,.66)";
      ctx.beginPath(); ctx.rect(0, 0, W(), H()); ctx.rect(lx0, ly0, lx1 - lx0, ly1 - ly0); ctx.fill("evenodd");
      // 다 뜬 단(지금 뜨는 단보다 아래)은 한 겹 더 흐리게 — 고른 줄은 가리지 않음
      if (st.cur > 1) {
        const [, dy0] = P(0, g.rows - st.cur + 1), [, dy1] = P(0, g.rows);
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W(), H()); ctx.rect(lx0, ly0, lx1 - lx0, ly1 - ly0); ctx.clip("evenodd");
        ctx.fillStyle = "rgba(226,217,190,.78)"; ctx.fillRect(ox0, dy0, ox1 - ox0, dy1 - dy0);
        ctx.restore();
        ctx.strokeStyle = "rgba(31,58,95,.55)"; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ox0, dy0); ctx.lineTo(ox1, dy0); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.strokeStyle = "#1F3A5F"; ctx.lineWidth = 2.5; ctx.strokeRect(lx0, ly0, lx1 - lx0, ly1 - ly0);
      // 색 묶음마다 테두리 + 칸 수
      const runs = runsOf(st, colors()), cellRect = (k) => { const r = Math.floor(k / g.cols), c = k % g.cols; const [a, b] = P(c, r), [e, f] = P(c + 1, r + 1); return [a, b, e, f]; };
      const fs = clamp(cs * 0.6, 11, 16);
      ctx.font = `600 ${fs}px Paperlogy, "Apple SD Gothic Neo", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      runs.forEach((run, i) => {
        const rs = run.cells.map(cellRect), x0 = Math.min(...rs.map((q) => q[0])), y0 = Math.min(...rs.map((q) => q[1])), x1 = Math.max(...rs.map((q) => q[2])), y1 = Math.max(...rs.map((q) => q[3]));
        const on = i === st.pick;
        if (on) { ctx.fillStyle = "rgba(255,224,138,.28)"; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
        ctx.strokeStyle = on ? "#C98A00" : "rgba(31,58,95,.85)"; ctx.lineWidth = on ? 3 : 1.5;
        ctx.strokeRect(x0 + 1.5, y0 + 1.5, x1 - x0 - 3, y1 - y0 - 3);
        // 칸 수 이름표 (가로 줄은 위 · 아래 번갈아, 세로 줄은 오른쪽 · 왼쪽 번갈아)
        if (on) ctx.font = `600 ${fs + 4}px Paperlogy, "Apple SD Gothic Neo", sans-serif`;
        const t = String(run.n), tw = ctx.measureText(t).width + (on ? 18 : 12), th = fs + (on ? 14 : 8);
        let cx, cy;
        if (st.axis === "row") { cx = (x0 + x1) / 2; cy = i % 2 ? y1 + th / 2 + 4 : y0 - th / 2 - 4; }
        else { cy = (y0 + y1) / 2; cx = i % 2 ? x0 - tw / 2 - 4 : x1 + tw / 2 + 4; }
        pill(cx, cy, tw, th, t, on);
        if (on) ctx.font = `600 ${fs}px Paperlogy, "Apple SD Gothic Neo", sans-serif`;
        // 고른 묶음은 칸마다 번호
        if (on && cs >= 15) {
          ctx.font = `500 ${clamp(cs * 0.42, 9, 14)}px Paperlogy, sans-serif`;
          rs.forEach((q, j) => { const mx = (q[0] + q[2]) / 2, my = (q[1] + q[3]) / 2; ctx.fillStyle = "rgba(255,253,244,.9)"; ctx.beginPath(); ctx.arc(mx, my, Math.min(cs * 0.36, 12), 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#1F3A5F"; ctx.fillText(String(j + 1), mx, my + 0.5); });
          ctx.font = `600 ${fs}px Paperlogy, "Apple SD Gothic Neo", sans-serif`;
        }
      });
    }
    function pill(cx, cy, w, h, t, on) {
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2) : ctx.rect(cx - w / 2, cy - h / 2, w, h);
      ctx.fillStyle = on ? "#FFE08A" : "#1F3A5F"; ctx.fill();
      if (on) { ctx.strokeStyle = "#1F3A5F"; ctx.lineWidth = 2.5; ctx.stroke(); }
      ctx.fillStyle = on ? "#1F3A5F" : "#FFF7D6"; ctx.fillText(t, cx, cy + 0.5);
    }
    function rectDash(b) {
      const [ax, ay] = toScr(b[0], b[1]), [bx, by] = toScr(b[2], b[3]);
      ctx.fillStyle = "rgba(168,198,231,.18)"; ctx.fillRect(ax, ay, bx - ax, by - ay);
      ctx.setLineDash([7, 5]); ctx.strokeStyle = "#1F3A5F"; ctx.lineWidth = 2; ctx.strokeRect(ax, ay, bx - ax, by - ay); ctx.setLineDash([]);
    }

    /* ---------- 오른쪽(아래) 칸 ---------- */
    const seg = (name, cur, opts) => `<div class="kq-seg" role="group">${opts.map(([v, t]) => `<button type="button" data-${name}="${v}" aria-pressed="${cur === v}">${t}</button>`).join("")}</div>`;
    const sw = (rgb) => `<i class="kq-sw" style="background:rgb(${rgb.join(",")})"></i>`;
    function drawSide() {
      $("[data-modes]").hidden = st.step === "box";
      dlg.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.mode === st.mode)));
      if (!img) { side.innerHTML = ""; return; }
      if (st.busy) { side.innerHTML = `<div class="kq-card"><p class="kq-h">칸을 찾고 있어요…</p></div>`; return; }
      if (st.step === "box") {
        side.innerHTML = `<div class="kq-card"><p class="kq-h">칸이 있는 부분을 둘러싸 주세요</p>
          <p class="kq-p">손가락으로 도안의 <b>칸(격자)</b> 부분을 대각선으로 끌어 네모로 둘러싸면 칸을 찾아요. 단 번호 · 글자는 빼고 둘러싸면 더 잘 찾아요.</p>
          <p class="kq-p kq-sub">두 손가락으로 확대 · 이동할 수 있어요.</p>
          <div class="kq-acts"><button type="button" class="kq-btn" data-all>페이지 전체에서 찾기</button></div></div>`;
        return;
      }
      const g = st.grid;
      if (st.mode === "grid") {
        const say = st.found === "both" ? `가로 <b>${g.cols}칸</b> · 세로 <b>${g.rows}줄</b>을 찾았어요. 확대해서 파란 선이 칸 경계와 맞는지 한 번 봐 주세요.`
          : st.found === "x" || st.found === "y" ? `${st.found === "x" ? "가로" : "세로"} 칸만 찾았어요. 다른 쪽 칸 수를 넣고 모서리를 맞춰 주세요.`
          : st.found === "" ? "칸을 저절로 찾지 못했어요. 칸 수를 넣고 노란 모서리를 첫 칸 · 마지막 칸 바깥 선에 맞춰 주세요."
          : "칸 수와 노란 모서리로 격자를 맞출 수 있어요.";
        const num = (k, label, unit) => `<div class="kq-num"><span>${label}</span><button type="button" data-n="${k}" data-d="-1" aria-label="${label} 하나 빼기">−</button><input data-nin="${k}" inputmode="numeric" maxlength="3" value="${g[k]}" aria-label="${label}"><button type="button" data-n="${k}" data-d="1" aria-label="${label} 하나 더하기">+</button><em>${unit}</em></div>`;
        side.innerHTML = `<div class="kq-card"><p class="kq-p">${say}</p>
          ${num("cols", "가로", "칸")}${num("rows", "세로", "줄")}
          <p class="kq-p kq-sub">노란 동그라미(네 모서리)를 끌어 격자를 옮길 수 있어요.</p>
          <div class="kq-acts"><button type="button" class="kq-btn" data-rebox>다시 둘러싸기</button><button type="button" class="kq-btn kq-btn--navy" data-go>맞아요, 세기</button></div></div>`;
        return;
      }
      const c = colors(), runs = runsOf(st, c), pick = runs[st.pick];
      const lineName = st.axis === "row" ? `아래에서 <b>${g.rows - st.row}</b>단째` : `${st.dir === "rtl" ? "오른쪽" : "왼쪽"}에서 <b>${st.dir === "rtl" ? g.cols - st.col : st.col + 1}</b>번째 코`;
      const from = st.axis === "row" ? (st.dir === "rtl" ? "오른쪽" : "왼쪽") : "아래";
      const where = (run) => { const a = runs.slice(0, runs.indexOf(run)).reduce((s, x) => s + x.n, 0) + 1; return run.n === 1 ? `${a}번째` : `${a}~${a + run.n - 1}번째`; };
      const tot = {};
      runs.forEach((r) => { tot[r.id] = (tot[r.id] || 0) + r.n; });
      const away = st.axis !== "row" || g.rows - st.row !== st.cur;
      side.innerHTML = `<div class="kq-card kq-follow">
          <div class="kq-follow__now"><span class="kq-lab">지금 뜨는 단</span><p><b>${st.cur}</b>단 <small>/ ${g.rows}단</small></p></div>
          <div class="kq-follow__acts"><button type="button" class="kq-btn" data-cur="-1" aria-label="한 단 되돌리기"${st.cur <= 1 ? " disabled" : ""}>−1</button><button type="button" class="kq-btn kq-btn--navy" data-cur="1"${st.cur >= g.rows ? " disabled" : ""}>이 단 다 떴어요 +1</button></div>
          ${away ? '<button type="button" class="kq-back" data-curgo>지금 뜨는 단으로 돌아가기</button>' : ""}
          ${o.step ? '<p class="kq-p kq-sub">도안 화면의 단수 카운터도 같이 올라가요.</p>' : ""}
        </div>
        <div class="kq-card">
          ${seg("axis", st.axis, [["row", "가로 줄 (단)"], ["col", "세로 줄 (코)"]])}
          <div class="kq-line"><button type="button" class="kq-arrow" data-mv="-1" aria-label="${st.axis === "row" ? "윗단" : "왼쪽 코"}">${st.axis === "row" ? "▲" : "◀"}</button><p>${lineName}</p><button type="button" class="kq-arrow" data-mv="1" aria-label="${st.axis === "row" ? "아랫단" : "오른쪽 코"}">${st.axis === "row" ? "▼" : "▶"}</button></div>
          <div class="kq-big" data-big>${pick ? `${sw(c.groups[pick.id].rgb)}<b>${esc(c.groups[pick.id].name)}</b><strong>${pick.n}</strong><span>칸</span><small>${from}부터 ${where(pick)}</small>` : `<small>칸을 누르면 그 색이 몇 칸 이어지는지 크게 보여 줘요.</small>`}</div>
          <p class="kq-lab">${from}부터 읽은 순서 · 모두 ${runs.reduce((s, r) => s + r.n, 0)}칸</p>
          <ol class="kq-runs">${runs.map((r, i) => `<li><button type="button" data-run="${i}" aria-pressed="${i === st.pick}">${sw(c.groups[r.id].rgb)}<span>${esc(c.groups[r.id].name)}</span><b>${r.n}</b></button></li>`).join("")}</ol>
          <p class="kq-tot">${Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${sw(c.groups[id].rgb)}${esc(c.groups[id].name)} 모두 ${n}`).join("<i>·</i>")}</p>
        </div>
        <div class="kq-card kq-opts">
          <div><span class="kq-lab">읽는 방향</span>${seg("dir", st.dir, [["rtl", "오른쪽부터"], ["ltr", "왼쪽부터"]])}</div>
          <div><span class="kq-lab">색 구분</span>${seg("sens", st.sens, Object.entries(SENS_NAME))}</div>
          <p class="kq-p kq-sub">색이 비슷해 한 묶음으로 합쳐지거나 나뉘면 「색 구분」을 바꿔 보세요. 색 이름은 그림 색으로 어림한 거라 견본 색으로 확인해 주세요.</p>
        </div>`;
    }
    const redraw = () => { drawSide(); paint(); };

    /* ---------- 격자 정하기 ---------- */
    function useBox(b) {
      st.busy = true; st.box = null; drawSide(); paint();
      setTimeout(() => {
        if (!alive) return;
        let r = null;
        try { r = detect(img, b.map(Math.round)); } catch (e) { r = { grid: { x0: b[0], y0: b[1], x1: b[2], y1: b[3], cols: 10, rows: 10 }, found: "" }; }
        st.busy = false; st.grid = r.grid; st.found = r.found; st.step = "grid"; st.mode = "grid"; st.row = Math.max(0, st.grid.rows - 1); st.col = 0; st.cur = 1; st.pick = -1;
        fit([st.grid.x0, st.grid.y0, st.grid.x1, st.grid.y1]);
        save(); redraw();
      }, 30);
    }
    function go() {
      st.mode = "count"; st.cur = clamp(st.cur, 1, st.grid.rows); st.row = clamp(st.row, 0, st.grid.rows - 1); st.col = clamp(st.col, 0, st.grid.cols - 1); st.pick = -1;
      save(); redraw();
    }
    // 지금 뜨는 단: +1 이면 다음 단으로 (다 뜬 단은 흐리게), 0 이면 그 단으로 돌아가기만
    function follow(d) {
      const g = st.grid, was = st.cur;
      st.cur = clamp(st.cur + d, 1, g.rows);
      if (d && st.cur !== was && o.step) { try { o.step(st.cur - was); } catch (e) {} }
      st.axis = "row"; st.row = g.rows - st.cur; st.pick = -1;
      const ch = (g.y1 - g.y0) / g.rows;
      show([g.x0, g.y0 + st.row * ch, g.x1, g.y0 + (st.row + 1) * ch]);
      save(); redraw();
    }
    function move(d) {
      const g = st.grid;
      if (st.axis === "row") st.row = clamp(st.row + d, 0, g.rows - 1); else st.col = clamp(st.col + d, 0, g.cols - 1); // d: 화면 기준 위(−) · 아래(+) / 왼쪽(−) · 오른쪽(+)
      st.pick = -1;
      const cw = (g.x1 - g.x0) / g.cols, ch = (g.y1 - g.y0) / g.rows;
      show(st.axis === "row" ? [g.x0, g.y0 + st.row * ch, g.x1, g.y0 + (st.row + 1) * ch] : [g.x0 + st.col * cw, g.y0, g.x0 + (st.col + 1) * cw, g.y1]);
      save(); redraw();
    }
    // 누른 칸 → 그 줄 · 그 색 묶음
    function tap(sx, sy) {
      if (st.mode !== "count") return;
      const g = st.grid, [x, y] = toImg(sx, sy), c = Math.floor(((x - g.x0) / (g.x1 - g.x0)) * g.cols), r = Math.floor(((y - g.y0) / (g.y1 - g.y0)) * g.rows);
      if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return;
      if (st.axis === "row") st.row = r; else st.col = c;
      const runs = runsOf(st, colors()), k = r * g.cols + c;
      st.pick = runs.findIndex((run) => run.cells.includes(k));
      save(); redraw();
    }

    /* ---------- 손가락 · 마우스 ---------- */
    const pts = new Map();
    let gest = null;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const pair = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
    function corner(p) {
      if (st.step !== "grid" || st.mode !== "grid") return null;
      const g = st.grid, cs = [["x0", "y0"], ["x1", "y0"], ["x0", "y1"], ["x1", "y1"]];
      let best = null, bd = 34;
      cs.forEach(([kx, ky]) => { const [x, y] = toScr(g[kx], g[ky]), d = Math.hypot(x - p[0], y - p[1]); if (d < bd) { bd = d; best = [kx, ky]; } });
      return best;
    }
    cv.addEventListener("pointerdown", (e) => {
      if (!img || (e.pointerType === "mouse" && e.button)) return;
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      const p = pos(e);
      pts.set(e.pointerId, p);
      if (pts.size === 2) { const q = pair(); gest = { kind: "pinch", d: q.d, c: q.c, s: view.s, x: view.x, y: view.y }; st.box = st.step === "box" ? null : st.box; return; }
      if (pts.size > 2) return;
      const k = corner(p);
      if (k) gest = { kind: "corner", k };
      else if (st.step === "box" && !st.busy) gest = { kind: "box", a: toImg(...p) };
      else gest = { kind: "pan", p, x: view.x, y: view.y, t: Date.now(), far: false };
    });
    cv.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId) || !gest) return;
      const p = pos(e);
      pts.set(e.pointerId, p);
      if (gest.kind === "pinch" && pts.size === 2) {
        const q = pair(), s = clamp(gest.s * (q.d / Math.max(1, gest.d)), 0.05, 40), ix = (gest.c[0] - gest.x) / gest.s, iy = (gest.c[1] - gest.y) / gest.s;
        view.s = s; view.x = q.c[0] - ix * s; view.y = q.c[1] - iy * s; moved = true; paint();
      } else if (gest.kind === "pan") {
        const dx = p[0] - gest.p[0], dy = p[1] - gest.p[1];
        if (Math.hypot(dx, dy) > 8) gest.far = true;
        if (gest.far) { view.x = gest.x + dx; view.y = gest.y + dy; moved = true; paint(); }
      } else if (gest.kind === "box") {
        const b = toImg(...p), a = gest.a;
        st.box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])].map((v, i) => clamp(v, 0, i % 2 ? img.h : img.w));
        paint();
      } else if (gest.kind === "corner") {
        const [x, y] = toImg(...p), g = st.grid, [kx, ky] = gest.k, minW = 4;
        g[kx] = kx === "x0" ? Math.min(x, g.x1 - minW) : Math.max(x, g.x0 + minW);
        g[ky] = ky === "y0" ? Math.min(y, g.y1 - minW) : Math.max(y, g.y0 + minW);
        paint();
      }
    });
    const up = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (!gest) return;
      if (gest.kind === "pinch") { if (pts.size === 1) { const p = [...pts.values()][0]; gest = { kind: "pan", p, x: view.x, y: view.y, t: 0, far: true }; } else if (!pts.size) gest = null; return; }
      if (pts.size) return;
      const g0 = gest;
      gest = null;
      if (g0.kind === "pan" && !g0.far && e.type === "pointerup" && Date.now() - g0.t < 700) tap(...pos(e));
      else if (g0.kind === "box" && st.box) {
        const [ax, ay] = toScr(st.box[0], st.box[1]), [bx, by] = toScr(st.box[2], st.box[3]);
        if (bx - ax > 30 && by - ay > 30) useBox(st.box); else { st.box = null; paint(); }
      } else if (g0.kind === "corner") { st.found = null; save(); drawSide(); }
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", (e) => {
      e.preventDefault();
      const p = pos(e);
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), ...p);
      else if (e.shiftKey || Math.abs(e.deltaX) > 0) { view.x -= e.deltaX; view.y -= e.deltaY; moved = true; paint(); }
      else zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, ...p);
    }, { passive: false });
    ["gesturestart", "gesturechange"].forEach((n) => dlg.addEventListener(n, (e) => e.preventDefault()));

    /* ---------- 단추 ---------- */
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if ("x" in s) close();
      else if (s.z) { zoomAt(s.z === "1" ? 1.3 : 1 / 1.3, W() / 2, H() / 2); }
      else if ("fitv" in s) { moved = false; fit(st.grid && st.step === "grid" ? [st.grid.x0, st.grid.y0, st.grid.x1, st.grid.y1] : null); }
      else if (s.mode) { if (s.mode === "count") go(); else { st.mode = "grid"; st.found = null; redraw(); } }
      else if ("all" in s) useBox([0, 0, img.w, img.h]);
      else if ("rebox" in s) { st.step = "box"; st.grid = null; st.box = null; moved = false; fit(); drawSide(); }
      else if ("go" in s) go();
      else if (s.n) { const g = st.grid; g[s.n] = clamp(g[s.n] + Number(s.d), 1, 400); st.found = null; save(); redraw(); }
      else if (s.mv) move(Number(s.mv));
      else if (s.cur) follow(Number(s.cur));
      else if ("curgo" in s) follow(0);
      else if (s.run) { st.pick = Number(s.run) === st.pick ? -1 : Number(s.run); redraw(); }
      else if (s.axis) { st.axis = s.axis; st.pick = -1; save(); redraw(); }
      else if (s.dir) { st.dir = s.dir; st.pick = -1; save(); redraw(); }
      else if (s.sens) { st.sens = s.sens; st.pick = -1; save(); redraw(); }
    });
    dlg.addEventListener("change", (e) => {
      const k = e.target.dataset.nin;
      if (!k) return;
      const v = Number(e.target.value.replace(/\D/g, ""));
      if (v >= 1) { st.grid[k] = Math.min(400, v); st.found = null; save(); }
      redraw();
    });
    dlg.addEventListener("keydown", (e) => {
      if (e.target.closest("input")) return;
      if (st.mode !== "count" || !st.grid || st.step !== "grid") return;
      const d = (st.axis === "row" ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 })[e.key];
      if (d) { e.preventDefault(); move(d); }
    });
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });

    function close() {
      if (!alive) return;
      alive = false;
      save();
      ro.disconnect();
      if (M && !wakeWas) M.wake.off();
      dlg.close();
      dlg.remove();
      if (img) img.cv.width = img.cv.height = 0; // 아이패드에서 메모리를 바로 돌려줌
    }
    const ro = new ResizeObserver(() => { if (!moved) fit(st.grid && st.step === "grid" ? [st.grid.x0, st.grid.y0, st.grid.x1, st.grid.y1] : null); else paint(); });
    ro.observe(stage);
    dlg.showModal();
    if (M && M.wake.ok && !wakeWas) M.wake.on().catch(() => {}); // 세는 동안 화면이 꺼지지 않게 (닫으면 원래대로)
    drawSide();

    /* ---------- 그림 불러오기 ---------- */
    (async () => {
      try {
        const c = await o.draw(2400);
        if (!alive) { c.width = c.height = 0; return; }
        const g = c.getContext("2d", { willReadFrequently: true }), data = g.getImageData(0, 0, c.width, c.height).data, n = c.width * c.height, gray = new Uint8Array(n);
        for (let i = 0, j = 0; i < n; i++, j += 4) gray[i] = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8;
        img = { cv: c, w: c.width, h: c.height, data, gray };
        $("[data-wait]").hidden = true;
        if (saved && Array.isArray(saved.g) && saved.g.length === 6) {
          const [a, b, e, f, cols, rows] = saved.g;
          st.grid = { x0: a * img.w, y0: b * img.h, x1: e * img.w, y1: f * img.h, cols: clamp(Math.round(cols), 1, 400), rows: clamp(Math.round(rows), 1, 400) };
          Object.assign(st, { step: "grid", mode: "count", axis: saved.axis === "col" ? "col" : "row", dir: saved.dir === "ltr" ? "ltr" : "rtl", sens: SENS[saved.sens] ? saved.sens : "mid", row: clamp(saved.row | 0, 0, st.grid.rows - 1), col: clamp(saved.col | 0, 0, st.grid.cols - 1), cur: clamp(saved.cur | 0 || 1, 1, st.grid.rows) });
          if (saved.cur && st.axis === "row") st.row = st.grid.rows - st.cur; // 다시 열면 지금 뜨는 단에서 시작
          fit([st.grid.x0, st.grid.y0, st.grid.x1, st.grid.y1]);
        } else fit();
        redraw();
      } catch (e) {
        if (!alive) return;
        const w = $("[data-wait]");
        w.textContent = (e && e.message) || "도안을 불러오지 못했어요.";
        w.setAttribute("role", "alert");
      }
    })();
    return { close, peek: () => ({ view: { ...view }, st: { ...st, grid: st.grid && { ...st.grid } } }) }; // peek: 시험용
  }

  // 사진 파일 하나로 바로 세기 (저장하지 않음)
  function openFile(file) {
    return open({
      title: file.name || "사진",
      async draw(width) {
        let bmp;
        try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { throw new Error("사진을 읽지 못했어요. JPG · PNG 사진으로 다시 골라 주세요."); }
        const w = Math.min(bmp.width, Math.round(Math.sqrt(16e6 * (bmp.width / bmp.height)))), c = document.createElement("canvas");
        c.width = w; c.height = Math.round((bmp.height * w) / bmp.width);
        const g = c.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, c.width, c.height);
        bmp.close();
        void width;
        return c;
      },
    });
  }

  JJ.knitCount = { open, openFile, _test: { detect, cellColors, cluster, runsOf, colorName } };
})();
