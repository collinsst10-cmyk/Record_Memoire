/**
 * 조안코안 › 칸 세기 (2026-12-05, 사용자 요청 「노랑이 14칸인지 15칸인지 세야 되는데 헷갈려」)
 * ---------------------------------------------------------
 *   JJ.knitCount.open({ title, key?, draw: async (너비 px) => canvas, step?: (d) => void, onWon?, onClose? })
 *   JJ.knitCount.cleared(key) → [{ name: 제작 작업 이름("" = 기본), on: 처음 다 뜬 날 }] — 끝까지 뜬 파트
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
  const VMODES = ["all", "work", "fine"]; // 보기 단계: 전체 · 작업 · 정밀 (Batch 01)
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
  function lines(P, L, loose) {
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
    for (const d of [20, 10, 8, 6, 5, 4, 3, 2]) { // 20: 10칸 굵은 선 사이를 칸 가운데 기호까지 반 칸씩(merge 가 합침, v3.34)
      const q = best.p / d;
      if (q < 5) continue;
      let lo = Infinity, cnt = 0, sum = 0, mid = 0, mc = 0;
      for (let j = 1; j < d; j++) {
        let s = 0, c = 0;
        for (let x = best.ph + j * q; x < n; x += best.p) { s += near(x); c++; }
        if (c) { s /= c; lo = Math.min(lo, s); sum += s; cnt++; }
      }
      // 칸 안쪽(나눈 선 사이 가운데)보다 뚜렷이 세야 선 (v3.34: 곡선 전체의 가운데 값 대신 — 작은 칸 · 기호가 많은 도안에서 못 나누던 문제)
      for (let j = 0; j < d; j++) for (let x = best.ph + (j + 0.5) * q; x < n; x += best.p) { mid += P[Math.round(x)] || 0; mc++; }
      mid /= mc || 1;
      if (cnt === d - 1 && (lo > base * 1.6 || lo > mid * 1.8) && lo > best.s * (loose ? 0.04 : 0.12)) { best = combAt(q, Math.min(1.5, q * 0.1)); break; }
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
    while (run.e - run.s > 2 && at[run.s].v < mid * 0.5) run.s++; // 바깥 테두리는 한쪽만 칸이라 안쪽 선의 절반쯤 (0.6 → 0.5, 2026-12-08)
    while (run.e - run.s > 2 && at[run.e].v < mid * 0.5) run.e--;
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
  // 칸 가운데 기호(가로 막대 「−」 · 세로 막대 「|」 등)를 선으로 잘못 세면 간격이 칸의 1/2 · 1/3 로 잡힘
  // (사용자 2026-12-08 「격자 맞추기가 완전하지 않은데?」 — 칸 하나에 선이 두 개씩 걸림).
  // 진짜 칸 경계는 양쪽 칸 색이 다른 곳이 있지만, 칸 가운데를 지나는 선은 양쪽이 늘 같은 칸이라 색이 같음.
  // 선마다 「양쪽 색이 달라지는 비율」을 재어, k 번째마다만 달라지면 간격을 k 배로 합침.
  function patch(img, x, y) {
    const r = 1, W = img.w, H = img.h, d = img.data;
    let a = 0, b = 0, c = 0, n = 0;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const xx = Math.round(x) + i, yy = Math.round(y) + j;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const o = (yy * W + xx) * 4; a += d[o]; b += d[o + 1]; c += d[o + 2]; n++;
    }
    return n ? [a / n, b / n, c / n] : [255, 255, 255];
  }
  function merge(img, L, axis, along, start) {
    if (!L || L.n < 4 || !img.data) return L;
    const pos = (k) => start + L.a + k * L.p;
    const xs = along.length ? along : [];
    // 선 u 양쪽 색이 다른 비율 (0~1)
    const chg = (u, p = L.p) => {
      let hit = 0;
      xs.forEach((t) => {
        // 여러 거리에서 양쪽 색을 비교해 가장 비슷한 값을 씀 — 기호 잉크 한 점에 속지 않게
        let dmin = Infinity;
        for (const f of [0.28, 0.36, 0.44]) {
          const off = p * f;
          const A = axis === "y" ? patch(img, t, u - off) : patch(img, u - off, t), B = axis === "y" ? patch(img, t, u + off) : patch(img, u + off, t);
          dmin = Math.min(dmin, Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]));
        }
        if (dmin > 24) hit++;
      });
      return hit / (xs.length || 1);
    };
    const change = [];
    for (let k = 0; k <= L.n; k++) change.push(chg(pos(k)));
    // 선의 「칸 가장자리 쪽」 진하기: 그려진 격자선은 칸 끝까지 이어지고, 가운데 기호는 칸 가운데에만 있음
    const g = img.gray, W = img.w, H = img.h;
    const ink = (u, t) => {
      const at = (q, r) => { const X = Math.round(axis === "y" ? r : q), Y = Math.round(axis === "y" ? q : r); return X < 0 || Y < 0 || X >= W || Y >= H ? 255 : g[Y * W + X]; };
      let m = 255; for (let e = -1; e <= 1; e++) m = Math.min(m, at(u + e, t));
      return Math.max(0, (at(u - 4, t) + at(u + 4, t)) / 2 - m);
    };
    const edges = (k) => {
      if (xs.length < 2) return 0;
      const step = xs[1] - xs[0]; let s = 0, n = 0;
      xs.forEach((t) => { for (const f of [-0.38, 0.38]) { s += ink(pos(k), t + f * step); n++; } });
      return s / (n || 1);
    };
    if (typeof window !== "undefined" && window.JJ_KQ_DEBUG) console.log("kq merge", axis, change.map((c) => c.toFixed(2)).join(" "));
    for (const k of [2, 3]) {
      if (L.n < 2 * k) continue;
      let best = null;
      for (let j = 0; j < k; j++) {
        let on = 0, onN = 0, off2 = 0, offN = 0;
        for (let i = 1; i < L.n; i++) { if ((i - j) % k === 0) { on += change[i]; onN++; } else { off2 += change[i]; offN++; } }
        on /= onN || 1; off2 /= offN || 1;
        if (on > 0.08 && off2 < on * 0.3 && (!best || on - off2 > best.d)) best = { j, d: on - off2 };
      }
      if (!best) continue;
      // 합칠 선(칸 가운데라고 본 선)이 칸 가장자리까지 진하게 이어지면 그려진 격자선 → 합치지 않음
      let offInk = 0, offN = 0;
      for (let i = 1; i < L.n; i++) if ((i - best.j) % k) { offInk += edges(i); offN++; }
      if (offN && offInk / offN > 10) continue;
      const P = L.p * k;
      let a = L.a + best.j * L.p, b = a + Math.floor((L.n - best.j) / k) * P;
      // 처음 · 끝 선이 칸 가운데였으면(경계가 아님) 바깥쪽 경계까지 한 칸 넓힘 — 그 자리 양쪽 색이 실제로 다를 때만(단 번호 글자 쪽으로 늘리지 않게)
      if (best.j > 0 && chg(start + a - P, P) > 0.08) a -= P;
      if ((L.n - best.j) % k && chg(start + b + P, P) > 0.08) b += P;
      return { a, b, n: Math.round((b - a) / P), p: P };
    }
    return L;
  }
  // 상자 [x0,y0,x1,y1] 안에서 격자 찾기 → { grid, found: "both"|"x"|"y"|"" }
  function detect(img, box) {
    const [x0, y0, x1, y1] = box;
    const px = profile(img.gray, img.w, box, "x"), py = profile(img.gray, img.w, box, "y");
    // 굵은 선이 가는 선보다 10배 넘게 진하면(5 · 10칸 굵은 선 + 옅은 틈) 처음엔 못 나눔 → 못 찾았을 때만 느슨하게 한 번 더 (v3.34)
    const lx = lagOf(px), ly = lagOf(py);
    let X = lines(px, lx) || lines(px, lx, true), Y = lines(py, ly) || lines(py, ly, true);
    // 칸 가운데 기호 때문에 잘게 나뉜 쪽을 합침 — 다른 방향 칸의 가운데 줄을 따라 색을 비교
    const mids = (L, s0, lo, hi) => { const out = []; if (L) for (let k = 0; k < L.n && out.length < 80; k++) out.push(s0 + L.a + (k + 0.5) * L.p); else for (let t = lo + 4; t < hi - 4 && out.length < 80; t += Math.max(2, (hi - lo) / 60)) out.push(t); return out; };
    // 한쪽을 합치면 다른 쪽 비교 위치(칸 가운데)도 바뀌므로 번갈아 한 번 더
    let Y2 = merge(img, Y, "y", mids(X, x0, x0, x1), y0), X2 = merge(img, X, "x", mids(Y2, y0, y0, y1), x0);
    if (Y2 === Y && X2 !== X) Y2 = merge(img, Y, "y", mids(X2, x0, x0, x1), y0);
    // 두 방향을 함께 합쳤으면 그대로, 한쪽만이면 칸이 정사각형에 더 가까워질 때만 받아들임
    const square = (a, b) => (a && b ? Math.abs(Math.log(a.p / b.p)) : 0);
    if (X2 !== X && Y2 !== Y) { X = X2; Y = Y2; }
    else if (Y2 !== Y && (!X || square(Y2, X) < square(Y, X))) Y = Y2;
    else if (X2 !== X && (!Y || square(X2, Y) < square(X, Y))) X = X2;
    // 합친 뒤에도 한쪽 간격이 다른 쪽과 1.4 배 넘게 다르면(뜨개 도안 칸은 가로 : 세로가 대개 1 : 0.75 ~ 1)
    // 자기상관이 엉뚱한 간격을 고른 것 — 다른 쪽 간격 근처에서 다시 찾아봄 (v3.34)
    const far = (A, B) => A && B && Math.abs(Math.log(A.p / B.p)) > Math.log(1.4);
    if (far(X, Y)) {
      // 칸 가운데 기호 줄에 맞춰질 수 있어 반 간격으로 찾은 뒤 합침(merge 가 색이 바뀌는 쪽을 경계로 고름)
      const again = (P, B, ax, along, s0) => { const h = Math.round(B.p / 2); const H = h >= 5 && lines(P, h); const M = H && merge(img, H, ax, along, s0); return M && M !== H ? M : lines(P, Math.round(B.p)); };
      const Yb = again(py, X, "y", mids(X, x0, x0, x1), y0), Xb = again(px, Y, "x", mids(Y, y0, y0, y1), x0);
      if (Yb && !far(X, Yb)) Y = Yb; else if (Xb && !far(Xb, Y)) X = Xb;
    }
    const g = { x0, y0, x1, y1, cols: 10, rows: 10 };
    if (X) { g.x0 = x0 + X.a; g.x1 = x0 + X.b; g.cols = X.n; }
    if (Y) { g.y0 = y0 + Y.a; g.y1 = y0 + Y.b; g.rows = Y.n; }
    // 한쪽만 찾으면 칸이 대개 정사각형에 가깝다고 보고 어림 (화면에서 확인 · 수정)
    if (X && !Y) g.rows = Math.max(1, Math.round((y1 - y0) / X.p));
    if (Y && !X) g.cols = Math.max(1, Math.round((x1 - x0) / Y.p));
    // 바깥 테두리 선 바로 밖에 한 칸이 더 잡혔으면(단 번호 글자 줄) 뺌: 1번 선은 끝까지 이어진 테두리인데 0번 선은 아닐 때
    for (const [ax, L0, L1, N] of [["x", "x0", "x1", "cols"], ["y", "y0", "y1", "rows"]]) {
      for (let t = 0; t < 2; t++) {
        const s1 = snap(img, g), L = ax === "x" ? s1.xs : s1.ys, n = g[N];
        if (!L || n < 4) break;
        const c = L.cov, p = (g[L1] - g[L0]) / n;
        if (c[1] >= 0.6 && c[0] < 0.3 && c[2] < 0.6) { g[L0] += p; g[N]--; }
        else if (c[n - 1] >= 0.6 && c[n] < 0.3 && c[n - 2] < 0.6) { g[L1] -= p; g[N]--; }
        else break;
      }
      // 반대로 바깥 테두리 없이 옅은 칸이 끝에 있으면 lines 가 한 줄을 덜 잡기도 함 — 바로 바깥 선이 안쪽 선만큼 고르게 보이면 한 칸 늘림
      for (const side of [0, 1]) {
        const n = g[N], p = (g[L1] - g[L0]) / n;
        if (n < 4) break;
        const t = { ...g, [N]: n + 1, [side ? L1 : L0]: g[side ? L1 : L0] + (side ? p : -p) };
        if (t[L0] < (ax === "x" ? x0 : y0) - p * 0.3 || t[L1] > (ax === "x" ? x1 : y1) + p * 0.3) continue; // 둘러싼 상자 밖
        const L = (ax === "x" ? snap(img, t).xs : snap(img, t).ys);
        const k = side ? n + 1 : 0, kk = side ? n : 1;
        if (L && L.str[k] >= 0.6 && L.str[kk] >= 0.6 && Math.abs(Math.abs(L[k] - L[kk]) - p) < p * 0.12 && !(L.cov[kk] >= 0.6 && L.cov[k] < 0.3)) Object.assign(g, t); // 테두리 바깥(단 번호 줄)으로는 늘리지 않음
      }
    }
    return { grid: snap(img, g), found: X && Y ? "both" : X ? "x" : Y ? "y" : "" };
  }

  // 칸 경계 하나하나 맞추기 (사용자 2026-12-08 「아직도 미세하게 안 맞아. 정확도 100%」, v3.34)
  //   굵은 5 · 10칸 선 · 그림 배율 때문에 칸 간격이 고르지 않아, 고른 간격으로 그리면 선이 조금씩 밀림.
  //   선마다 그림에서 실제 자리를 찾아 g.xs · g.ys(그림 좌표, 칸 수 + 1 개)에 둠. 화면의 모든 칸 좌표는 edge · cellAt 로만.
  //   예전 곡선은 한쪽 차이(오른쪽 − 지금)와 픽셀 번호(가운데는 +0.5)를 그대로 써서 선이 왼쪽 · 위로 1px 쯤 밀렸음.
  function lineProfile(gray, W, H, axis, lo, hi, c0, c1) {
    const X = axis === "x", len = X ? W : H, cross = X ? H : W;
    lo = Math.max(3, Math.floor(lo)); hi = Math.min(len - 3, Math.ceil(hi));
    c0 = Math.max(0, Math.round(c0)); c1 = Math.min(cross, Math.round(c1));
    const n = hi - lo, S = new Float32Array(Math.max(0, n)), D = new Float32Array(Math.max(0, n));
    if (n < 3 || c1 - c0 < 2) return null;
    const step = Math.max(1, Math.floor((c1 - c0) / 700)), d = X ? 1 : W, cnt = Math.ceil((c1 - c0) / step);
    for (let i = 0; i < n; i++) {
      let s = 0, k = 0;
      for (let j = c0; j < c1; j += step) {
        const o = X ? j * W + lo + i : (lo + i) * W + j, c = gray[o], m = (gray[o - 2 * d] + gray[o + 2 * d]) / 2;
        s += Math.abs(m - c) + 0.5 * Math.abs(gray[o + d] - gray[o - d]); // 어두운 선 · 밝은 틈 · 색 경계 — 좌우 대칭
        if (Math.max(Math.min(gray[o - 2 * d], gray[o + 2 * d]), Math.min(gray[o - 3 * d], gray[o + 3 * d])) - c > 12) k++; // 양쪽보다 어두운 선(굵은 테두리 포함)이 지나는 비율
      }
      S[i] = s; D[i] = k / cnt;
    }
    const sm = (A) => { const B = new Float32Array(n); for (let i = 0; i < n; i++) B[i] = ((A[i - 1] ?? A[i]) + 2 * A[i] + (A[i + 1] ?? A[i])) / 4; return B; };
    return { lo, S: sm(S), D: sm(D) };
  }
  // 예상 자리 u 근처(±w)에서 가장 센 곳 → 그림 좌표(픽셀 가운데 = 번호 + 0.5, 포물선으로 소수점까지) · 주변보다 센 정도
  function peakNear(pr, A, u, w) {
    const n = A.length, a = Math.max(1, Math.ceil(u - w - 0.5 - pr.lo)), b = Math.min(n - 2, Math.floor(u + w - 0.5 - pr.lo));
    if (b < a) return null;
    let bi = a, bv = -Infinity, mn = Infinity;
    for (let i = a; i <= b; i++) { if (A[i] > bv) { bv = A[i]; bi = i; } if (A[i] < mn) mn = A[i]; }
    // 봉우리 둘레(±3px)의 무게 중심 — 곡선이 넓고 평평해도(틈 · 굵은 선) 한쪽으로 치우치지 않음
    const r0 = Math.max(0, bi - 3), r1 = Math.min(n - 1, bi + 3);
    let base = Infinity; for (let i = r0; i <= r1; i++) base = Math.min(base, A[i]);
    let sw = 0, sx = 0;
    for (let i = r0; i <= r1; i++) { const q = A[i] - base; sw += q; sx += q * i; }
    return { x: pr.lo + (sw ? sx / sw : bi) + 0.5, v: bv - mn };
  }
  // 한 방향의 선 n + 1 개를 실제 자리에 맞춤. 바깥 선은 테두리 선이 있을 때만 그 선에, 없으면 안쪽 간격으로 이어 붙임
  function fitLines(img, axis, a, b, n, c0, c1) {
    const p = (b - a) / n;
    if (!(p >= 4) || n < 2) return null;
    const w = Math.max(1.2, p * 0.22), pr = lineProfile(img.gray, img.w, img.h, axis, a - w - 4, b + w + 4, c0 + p * 0.1, c1 - p * 0.1);
    if (!pr) return null;
    const pk = [];
    for (let k = 0; k <= n; k++) pk.push(peakNear(pr, pr.S, a + k * p, w));
    const vs = pk.slice(1, n).filter(Boolean).map((q) => q.v).sort((x, y) => x - y), med = vs[Math.floor(vs.length / 2)] || 0;
    if (!med) return null;
    const xs = pk.map((q, k) => (q && q.v >= med * 0.3 ? q.x : null));
    // 약한 선(같은 색이 이어져 경계가 안 보임)은 앞뒤 찾은 선 사이를 고르게 나눔
    for (let k = 1; k < n; k++) if (xs[k] == null) {
      let i = k - 1; while (i > 0 && xs[i] == null) i--;
      let j = k + 1; while (j < n && xs[j] == null) j++;
      const A = xs[i] ?? a + i * p, B = xs[j] ?? a + j * p;
      xs[k] = A + ((B - A) * (k - i)) / (j - i);
    }
    const gaps = []; for (let k = 2; k < n; k++) gaps.push(xs[k] - xs[k - 1]);
    const gm = gaps.sort((x, y) => x - y)[Math.floor(gaps.length / 2)] || p; // 보통 칸 간격(굵은 선 옆 칸은 빼고 가운데 값)
    for (const [k, nb, sg] of [[0, 1, -1], [n, n - 1, 1]]) {
      const ext = xs[nb] + sg * gm, d = peakNear(pr, pr.D, ext, w);
      xs[k] = d && pr.D[Math.round(d.x - 0.5 - pr.lo)] >= 0.6 ? d.x : ext; // 끝까지 이어진 테두리 선이 없으면(틈 · 바탕 · 단 번호 글자) 안쪽 간격 그대로
    }
    for (let k = 1; k <= n; k++) if (!(xs[k] - xs[k - 1] > p * 0.5)) return null; // 뒤엉키면 쓰지 않음
    const out = xs.map((v) => Math.round(v * 100) / 100);
    out.str = pk.map((q) => (q ? q.v / med : 0)); // 선 세기(안쪽 선의 가운데 값 = 1)
    out.cov = xs.map((v) => { const i = Math.round(v - 0.5 - pr.lo); return Math.max(pr.D[i - 1] || 0, pr.D[i] || 0, pr.D[i + 1] || 0); }); // 끝까지 이어진 어두운 선인 정도
    return out;
  }
  // 지금 격자(모서리 · 칸 수)에서 선마다 그림의 실제 자리로 붙임 — 찾기 · 모서리 옮김 · 칸 수 바꿈 · 예전에 맞춘 격자를 열 때
  //   keep: 칸 수만 바꿨을 때 — 사용자가 맞춘 바깥 모서리는 그대로 두고 안쪽 선만
  function snap(img, g, keep) {
    if (!img || !img.gray || !g) return g;
    const out = { x0: g.x0, y0: g.y0, x1: g.x1, y1: g.y1, cols: g.cols, rows: g.rows };
    const xs = fitLines(img, "x", g.x0, g.x1, g.cols, g.y0, g.y1), ys = fitLines(img, "y", g.y0, g.y1, g.rows, g.x0, g.x1);
    if (xs) { out.xs = xs; if (keep) { xs[0] = g.x0; xs[g.cols] = g.x1; } else { out.x0 = xs[0]; out.x1 = xs[g.cols]; } }
    if (ys) { out.ys = ys; if (keep) { ys[0] = g.y0; ys[g.rows] = g.y1; } else { out.y0 = ys[0]; out.y1 = ys[g.rows]; } }
    return out;
  }
  // i 번째 칸 경계(소수 = 칸 안 비율). 찾은 선이 없거나 칸 수와 안 맞으면 고른 간격, 모서리를 옮겼으면 그 사이로 비례
  function edge(g, i, axis) {
    const X = axis === "x", n = X ? g.cols : g.rows, a = X ? g.x0 : g.y0, b = X ? g.x1 : g.y1, L = X ? g.xs : g.ys;
    if (!(L && L.length === n + 1 && L[n] > L[0]) || i < 0 || i > n) return a + (i * (b - a)) / n;
    const j = Math.min(n - 1, Math.floor(i)), u = L[j] + (L[j + 1] - L[j]) * (i - j);
    return a + ((u - L[0]) / (L[n] - L[0])) * (b - a);
  }
  // 그림 좌표 v 가 든 칸 번호(밖이면 −1 또는 칸 수)
  function cellAt(g, v, axis) {
    const n = axis === "x" ? g.cols : g.rows;
    if (v < edge(g, 0, axis)) return -1;
    if (v >= edge(g, n, axis)) return n;
    let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (edge(g, m, axis) <= v) lo = m; else hi = m; }
    return lo;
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
    const { data, w } = img;
    const bins = new Uint16Array(4096), touched = [], out = new Array(g.rows * g.cols);
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
      const ax = edge(g, c + 0.25, "x"), bx = edge(g, c + 0.75, "x"), ay = edge(g, r + 0.25, "y"), by = edge(g, r + 0.75, "y");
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
  // 단(아래부터 1)마다 읽는 방향: 오른쪽부터 · 왼쪽부터 · 왕복(홀수 단 오른쪽부터, 짝수 단 왼쪽부터 — 평뜨기 겉 · 안)
  function rowDir(dir, rows, r) {
    if (dir !== "zig") return dir === "ltr" ? "ltr" : "rtl";
    return (rows - r) % 2 ? "rtl" : "ltr";
  }
  function runsOf(st, cl) {
    const g = st.grid, out = [];
    const idx = [];
    if (st.axis === "row") { const d = rowDir(st.dir, g.rows, st.row); for (let i = 0; i < g.cols; i++) { const c = d === "rtl" ? g.cols - 1 - i : i; idx.push(st.row * g.cols + c); } }
    else { for (let i = 0; i < g.rows; i++) idx.push((g.rows - 1 - i) * g.cols + st.col); }
    idx.forEach((k) => { const id = cl.ids[k], last = out[out.length - 1]; if (last && last.id === id) { last.n++; last.cells.push(k); } else out.push({ id, n: 1, cells: [k] }); });
    return out;
  }

  /* ================= 화면 ================= */
  const iconPaths = {
    "close": "M6 6l12 12M18 6L6 18",
    "minus": "M5 12h14",
    "plus": "M5 12h14M12 5v14",
    "view": "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5",
    "target": "M12 2v4m0 12v4M2 12h4m12 0h4 M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0",
    "mic": "M9 6a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-4 0h8",
    "focus": "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
    "panel": "M3 5h18v14H3zM15 5v14",
    "undo": "M9 5l-6 6 6 6M4 11h10a6 6 0 0 1 6 6",
    "check": "m4 12 5 5L20 6",
    "up": "m6 15 6-6 6 6",
    "down": "m6 9 6 6 6-6"
};
  const icon = name => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconPaths[name]}"/></svg>`;
  // 조안코안 디자인 시스템 아이콘 (Batch 01 · SKILL.md 「아이콘 모양」 — 복귀 = 두 겹 동그라미 + 눈금, 설정 = 슬라이더 두 줄)
  const JC_ICO = {
    close: '<path d="M7 7l10 10M17 7 7 17"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    target: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    // 음성 상태 (Batch 02): 꺼짐 · 지원 안 함 = 빗금 마이크, 말소리 감지 = 소리 막대, 오류 = 느낌표
    micOff: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M4 4l16 16"/>',
    wave: '<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>',
    alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.2v.3"/>',
    sliders: '<path d="M4 8h16M4 16h16"/><circle cx="9" cy="8" r="2.4" fill="var(--jc-surface)"/><circle cx="15" cy="16" r="2.4" fill="var(--jc-surface)"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    grid: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/>',
  };
  const jci = (name) => `<span class="jc-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${JC_ICO[name]}</svg></span>`;
  const MILES = [25, 50, 75, 100]; // 진행률 구간 — 처음 넘을 때만 한 번 더 강조
  function open(o) {
    const M = JJ.knitM, wakeWas = !!(M && M.wake.want);
    const dlg = document.createElement("dialog");
    dlg.className = "kq jc"; // jc = 조안코안 디자인 시스템 범위 (joancoan-tokens.css · joancoan-components.css · joancoan-count.css)
    dlg.setAttribute("aria-label", `칸 세기 — ${o.title || ""}`);
    // 위: 진행률만 (+ 닫기) | 가운데: 도안 (+ 세부 설정 칸, 도안을 덮지 않고 옆/아래로) | 아래: 보기 · 작업 · 도구 (Batch 01)
    dlg.innerHTML = `<div class="jj-topedge" aria-hidden="true"></div><div class="kq-in">
      <header class="kq-head">
        <button type="button" class="jc-btn jc-btn--icon kq-close" data-x aria-label="닫기">${jci("close")}</button>
        <span class="kq-name">${esc(o.title || "")}</span>
        <div class="kq-progs">
        <div class="jc-progress" data-prog role="progressbar" aria-label="완료한 단 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <span class="jc-progress__count" data-prog-count>– 단</span>
          <span class="jc-progress__track"><span class="jc-progress__fill" data-prog-fill></span></span>
          <span class="jc-progress__pct" data-prog-pct>0%</span>
        </div>
        <div class="jc-progress kq-prog-all" data-prog-all role="progressbar" aria-label="도안 전체 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" hidden>
          <span class="jc-progress__count">도안 전체</span>
          <span class="jc-progress__track"><span class="jc-progress__fill" data-prog-all-fill></span></span>
          <span class="jc-progress__pct" data-prog-all-pct>0%</span>
        </div>
        </div>
        <span class="kq-won" data-won hidden>${jci("check")}<span>파트 완성</span></span>
        <span class="kq-extra" data-extra hidden></span>
        <button type="button" class="jc-btn kq-regrid" data-mode="grid" aria-pressed="false" aria-label="격자 재설정" title="격자 재설정" disabled>${jci("grid")}<span>재설정</span></button>
      </header>
      <div class="kq-stage" data-stage><canvas aria-label="도안 그림 — 줄이나 칸을 눌러 세기"></canvas><p class="kq-wait" data-wait role="status">도안을 불러오고 있어요.</p></div>
      <footer class="kq-bar jc-bar" aria-label="작업 도구">
        <div class="jc-bar__left"><div class="jc-seg" role="group" aria-label="보기">
          <button type="button" class="jc-btn" data-vmode="all" aria-pressed="false">전체</button><button type="button" class="jc-btn" data-vmode="work" aria-pressed="false">작업</button><button type="button" class="jc-btn" data-vmode="fine" aria-pressed="false">정밀</button>
        </div></div>
        <div class="jc-bar__center">
          <span class="kq-setup-hint" data-hint role="status" hidden></span>
          <div class="kq-work" data-nav hidden>
            <button type="button" class="jc-btn jc-btn--undo" data-cur="-1" aria-label="단 완료 취소">${jci("undo")}</button>
            <button type="button" class="jc-pos" data-pos aria-haspopup="true" aria-expanded="false"><b data-pos-row>1단</b><small data-pos-st></small></button>
            <div class="kq-goto" data-goto role="group" aria-label="단 번호로 보기" hidden>
              <button type="button" class="jc-btn" data-mv="-1" aria-label="위 단 보기">${jci("up")}</button>
              <input data-goline aria-label="볼 단 번호" inputmode="numeric" size="3"><output data-goline-max></output>
              <button type="button" class="jc-btn" data-mv="1" aria-label="아래 단 보기">${jci("down")}</button>
              <button type="button" class="jc-btn kq-goto__ok" data-goto-close aria-label="단 번호 닫기">${jci("check")}</button>
            </div>
            <button type="button" class="jc-btn jc-btn--complete" data-cur="1" aria-label="현재 작업 단 완료"><span class="jc-btn__mark">${jci("check")}</span><span class="jc-btn__text">단 완료</span></button>
          </div>
        </div>
        <div class="jc-bar__right"><div class="jc-tools">
          <button type="button" class="jc-btn jc-btn--icon" data-curgo aria-label="작업 위치 복귀">${jci("target")}</button>
          <button type="button" class="jc-btn jc-btn--icon" data-voice aria-label="음성 제어" aria-pressed="false">${jci("mic")}</button>
          <button type="button" class="jc-btn jc-btn--icon" data-panel aria-label="세부 설정" aria-expanded="false" aria-controls="kq-settings">${jci("sliders")}</button>
        </div></div>
      </footer>
      <aside id="kq-settings" class="kq-set" data-side aria-label="세부 설정"></aside></div>`;
    const theme = document.querySelector('meta[name="theme-color"]');
    const priorTheme = theme?.content;
    if (theme) theme.content = "#F8F4EF"; // 조안코안 바탕색 (--jc-bg)
    document.body.append(dlg);
    if (o.head) { const ex = dlg.querySelector("[data-extra]"); ex.append(o.head); ex.hidden = false; }
    // 파트 그림 줄(도안 보기에서 열었을 때) — 있으면 「파트 완성」 배지 대신
    const parts = o.parts ? partStrip({ ...o.parts, self: true, onPick: () => drawProgress(), keyOf: (at) => (at === o.parts.at ? o.key : o.parts.keyOf(at)) }) : null;
    if (parts) { dlg.querySelector(".kq-progs").after(parts.el); dlg.classList.add("has-parts"); dlg.querySelector("[data-prog-all]").hidden = false; } // 부른 화면이 위 줄에 넣는 것(도안 보기의 뜨개질 시간, 2026-12-11)
    const $ = (s) => dlg.querySelector(s), stage = $("[data-stage]"), cv = stage.querySelector("canvas"), ctx = cv.getContext("2d"), side = $("[data-side]");
    let img = null, alive = true, view = { s: 1, x: 0, y: 0 }, moved = false;
    let saved = null;
    try { saved = o.key ? JSON.parse(localStorage.getItem(KEY(o.key)) || (o.legacyKey && localStorage.getItem(KEY(o.legacyKey))) || "null") : null; } catch (e) {}
    // st: 화면 상태. grid 는 그림 픽셀 좌표(저장할 때는 0~1 비율)
    const st = { minimum: clamp(Number(saved?.minimum) || 2, 1, 20), labels: saved?.labels !== false, step: "box", mode: "grid", axis: "row", dir: "rtl", sens: "mid", row: 0, col: 0, cur: 1, grid: null, pick: -1, box: null, found: null, busy: false, vmode: VMODES.includes(saved?.vmode) ? saved.vmode : "" };
    // 코가 없는 칸의 색(회색 「코 없음」 칸 등) — 실제 코 수에서 뺌. 그림 색 [r,g,b] 로 기억(색 구분을 바꿔도 유지)
    let noStitch = Array.isArray(saved?.noStitch) ? saved.noStitch.filter((c) => Array.isArray(c) && c.length === 3).slice(0, 8) : [];
    const projects = new Map(Object.entries(saved?.projects || {}));
    let project = projects.has(saved?.project) ? saved.project : "";
    const records = () => {
      if (!projects.has(project)) projects.set(project, { cur: st.cur, bookmarks: [], notes: {}, repeat: null });
      return projects.get(project);
    };
    const prefs = { stitch: true, fade: true, clarity: 40, auto: true, highlight: true, center: true, hide: false, size: 11, fx: true, doneSound: false, party: true, partySound: true, fineSize: 44, ...saved?.prefs };
    let priorLine = null, locked = Boolean(prefs.locked), tracking = true;
    function lineChange() { priorLine = { axis: st.axis, row: st.row, col: st.col }; tracking = true; }
    function visit(n) {
      lineChange(); st.axis = "row"; st.row = st.grid.rows - clamp(n, 1, st.grid.rows);
      st.pick = -1; centerLine(); save(); redraw();
    }
    let cl = null, clKey = "";
    const save = () => {
      if (!o.key || !st.grid || !img || st.step !== "grid") return; // 격자 맞추기 중에도 저장 (닫아도 고친 격자가 남게, 점검 A04-2)
      const g = st.grid;
      try { localStorage.setItem(KEY(o.key), JSON.stringify({ g: [g.x0 / img.w, g.y0 / img.h, g.x1 / img.w, g.y1 / img.h, g.cols, g.rows], gx: g.xs && g.xs.map((v) => v / img.w), gy: g.ys && g.ys.map((v) => v / img.h), axis: st.axis, dir: st.dir, sens: st.sens, row: st.row, col: st.col, cur: projects.get("")?.cur ?? st.cur, project, prefs, projects: Object.fromEntries(projects), view: [view.s, view.x / Math.max(1, W()), view.y / Math.max(1, H())], minimum: st.minimum, labels: st.labels, vmode: st.vmode, noStitch })); } catch (e) {}
    };
    const colors = () => {
      const g = st.grid, k = [g.x0, g.y0, g.x1, g.y1, g.cols, g.rows, st.sens].map((v) => (typeof v === "number" ? v.toFixed(1) : v)).join() + (g.xs || "") + (g.ys || "");
      if (k !== clKey) { clKey = k; cl = cluster(cellColors(img, g), st.sens); }
      return cl;
    };

    let cFont = "sans-serif"; // 캔버스 숫자도 사이트 글꼴(Paperlogy) — 열 때 한 번 읽음

    /* ---------- 단 · 코 (Batch 01) ---------- */
    // 단 r(격자 줄 번호, 위에서 0)의 칸을 읽는 순서대로
    const readOrder = (r) => { const g = st.grid, d = rowDir(st.dir, g.rows, r), out = []; for (let i = 0; i < g.cols; i++) out.push(d === "rtl" ? g.cols - 1 - i : i); return out; };
    // 색 묶음이 「코 없는 칸」 색인지
    const skipIds = () => {
      if (!noStitch.length) return new Set();
      const c = colors(), T = SENS[st.sens] || SENS.mid, out = new Set();
      c.groups.forEach((gr, i) => { const L = lab(...gr.rgb); if (noStitch.some((n) => dist(lab(...n), L) < T)) out.add(i); });
      return out;
    };
    // 작업 단의 코: 전체 코 수(칸 수 − 코 없는 칸, 또는 직접 넣은 수) · 지금 코 번호 · 작업한 코 · 남은 코
    function stitchInfo() {
      const g = st.grid, rec = records(), wr = g.rows - st.cur, line = st.cur;
      if (!g || !img) return null;
      const ids = colors().ids, skip = skipIds(), order = readOrder(wr), real = order.filter((c) => !skip.has(ids[wr * g.cols + c]));
      const auto = real.length, total = Math.max(0, Number.isInteger(rec.totals?.[line]) ? rec.totals[line] : auto);
      const k = Number.isInteger(rec.stitch) ? clamp(rec.stitch, 0, g.cols - 1) : null, at = k == null ? -1 : order.indexOf(k);
      const done = rec.finished ? total : at < 0 ? 0 : Math.min(total, order.slice(0, at).filter((c) => !skip.has(ids[wr * g.cols + c])).length);
      return { total, auto, cells: g.cols, done, now: rec.finished ? total : Math.min(total, done + 1), left: Math.max(0, total - done), k, order };
    }
    // 진행률: 실제 완료 기록(지금 뜨는 단 · 마지막 단 완료)으로만 — 보고 있는 줄과 무관, 저장하지 않고 계산
    function progress() {
      if (!st.grid || st.step !== "grid") return null;
      const total = st.grid.rows, done = records().finished ? total : clamp(st.cur - 1, 0, total);
      return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
    }
    function drawProgress() {
      const p = progress(), box = $("[data-prog]");
      box.querySelector("[data-prog-count]").textContent = p ? `${p.done}/${p.total}단` : "– 단";
      box.querySelector("[data-prog-pct]").textContent = `${p ? p.pct : 0}%`;
      box.querySelector("[data-prog-fill]").style.setProperty("--jc-p", String(p ? p.done / Math.max(1, p.total) : 0));
      box.setAttribute("aria-valuenow", String(p ? p.pct : 0));
      box.setAttribute("aria-valuetext", p ? `${p.total}단 중 ${p.done}단 완료, ${p.pct}%` : "격자를 맞추면 진행률이 보여요");
      box.classList.toggle("is-done", Boolean(p && p.total && p.done >= p.total));
      $("[data-won]").hidden = Boolean(parts) || !(p && records().finished); // 이 파트를 끝까지 떴으면 위 줄에 「파트 완성」(파트 그림 줄이 없을 때만)
      if (parts) { // 도안 전체 막대(사용자 2026-12-13 「막대바로 지금 진행도랑 같이」) — 쪽마다 진행 비율의 평균
        const a = parts.paint(), all = $("[data-prog-all]");
        all.querySelector("[data-prog-all-pct]").textContent = `${a.pct}%`;
        all.querySelector("[data-prog-all-fill]").style.setProperty("--jc-p", String(a.pct / 100));
        all.setAttribute("aria-valuenow", String(a.pct)); all.setAttribute("aria-valuetext", `도안 전체 ${a.pct}%, 파트 ${a.n}개 중 ${a.won}개 완성`);
        all.classList.toggle("is-done", a.n > 0 && a.won === a.n);
      }
    }
    // 현재 단 · 코 표시 (가운데)
    function drawPos() {
      const nav = $("[data-nav]");
      if (nav.hidden) return;
      const rec = records(), si = stitchInfo(), g = st.grid;
      $("[data-pos-row]").textContent = rec.finished ? "완성" : `${st.cur}단`;
      $("[data-pos-st]").textContent = rec.finished ? `${g.rows}단 모두` : si ? `${Number.isInteger(rec.stitch) ? si.now : "–"} / ${si.total}코` : "";
      $("[data-pos]").setAttribute("aria-label", rec.finished ? `마지막 단까지 완료 — 눌러서 단 번호로 보기` : `지금 작업 ${st.cur}단${si ? `, ${si.total}코 중 ${Number.isInteger(rec.stitch) ? `${si.now}번째 코 · 작업한 코 ${si.done} · 남은 코 ${si.left}` : "코 위치 미지정"}` : ""} — 눌러서 단 번호로 보기`);
      const view = st.axis === "row" ? g.rows - st.row : st.col + 1, max = st.axis === "row" ? g.rows : g.cols, gl = $("[data-goline]");
      if (gl.dataset.typing !== "1") gl.value = view; // 손으로 치는 중에는 덮지 않음
      $("[data-goline-max]").textContent = `/ ${max}`;
      $("[data-cur='-1']").disabled = st.cur <= 1 && !rec.finished;
      $("[data-cur='1']").disabled = rec.finished;
      $("[data-cur='1']").setAttribute("aria-label", rec.finished ? "모든 단 완료" : st.cur === g.rows ? "마지막 단 완료" : `${st.cur}단 완료 — 다음 단으로`);
    }
    function goto(open) {
      const box = $("[data-goto]"), pos = $("[data-pos]");
      box.hidden = !open; pos.hidden = open; pos.setAttribute("aria-expanded", String(open));
      if (open) { drawPos(); const gl = $("[data-goline]"); gl.focus({ preventScroll: true }); gl.select?.(); }
    }
    function syncViews() { dlg.querySelectorAll("[data-vmode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.vmode === st.vmode))); }

    /* ---------- 좌표 ---------- */
    const toScr = (x, y) => [x * view.s + view.x, y * view.s + view.y];
    const toImg = (x, y) => [(x - view.x) / view.s, (y - view.y) / view.s];
    const W = () => stage.clientWidth, H = () => stage.clientHeight;
    function fit(b) {
      if (!img) return;
      const [x0, y0, x1, y1] = b || [0, 0, img.w, img.h], pad = 10; // 좌우 · 위아래 같은 여백 (오른쪽만 비던 문제)
      view.s = Math.min((W() - pad * 2) / (x1 - x0), (H() - pad * 2) / (y1 - y0));
      view.x = (W() - (x1 - x0) * view.s) / 2 - x0 * view.s;
      view.y = (H() - (y1 - y0) * view.s) / 2 - y0 * view.s;
      paint();
    }
    // 확대 배율은 세부 설정 › 화면 안에서만 (기본 메뉴에서 뺌 — Batch 01). 100% = 도안 전체가 화면에 맞는 크기
    const baseScale = () => img ? Math.min(W() / img.w, H() / img.h) || 1 : 1;
    const percent = () => Math.round(100 * view.s / baseScale());
    function syncZoom() {
      const r = side.querySelector("[data-zoom-range]"), out = side.querySelector("[data-zoom-out]");
      if (!r || document.activeElement === r) return;
      const v = clamp(percent(), 50, 400);
      r.value = v; r.style.setProperty("--v", `${((v - 50) / 350) * 100}%`);
      if (out) out.textContent = `${percent()}%`;
    }
    function changePercent(value) {
      if (locked || !img) return;
      zoomAt(baseScale() * value / 100 / view.s, W() / 2, H() / 2); manual(); save();
    }
    const manual = () => { if (st.vmode) { st.vmode = ""; syncViews(); } }; // 손으로 확대하면 보기 단계 표시를 끔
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
      syncZoom();
      if (!alive) return;
      if (!alive) return;
      const d = size();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
      if (!img) return;
      ctx.setTransform(d * view.s, 0, 0, d * view.s, d * view.x, d * view.y);
      ctx.imageSmoothingEnabled = view.s < 2;
      ctx.drawImage(img.cv, 0, 0);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      if (st.step === "box") { if (st.box) rectDash(st.box); return; }
      const g = st.grid, cw = (g.x1 - g.x0) / g.cols, ch = (g.y1 - g.y0) / g.rows, cs = Math.min(cw, ch) * view.s;
      const P = (c, r) => toScr(edge(g, c, "x"), edge(g, r, "y"));
      // 격자선
      if (st.mode === "grid" || (!prefs.hide && cs >= (prefs.density || 9))) {
        ctx.beginPath();
        for (let c = 0; c <= g.cols; c++) { const [x, y] = P(c, 0), [, y2] = P(c, g.rows); ctx.moveTo(x, y); ctx.lineTo(x, y2); }
        for (let r = 0; r <= g.rows; r++) { const [x, y] = P(0, r), [x2] = P(g.cols, r); ctx.moveTo(x, y); ctx.lineTo(x2, y); }
        ctx.strokeStyle = st.mode === "grid" ? "rgba(58,102,153,.75)" : "rgba(58,102,153,.22)";
        ctx.lineWidth = st.mode === "grid" ? 1 : 0.8; ctx.stroke();
      }
      const [ox0, oy0] = P(0, 0), [ox1, oy1] = P(g.cols, g.rows);
      ctx.strokeStyle = st.mode === "grid" ? "#1F3A5F" : "#a6afa3"; ctx.lineWidth = st.mode === "grid" ? 2 : 1; ctx.strokeRect(ox0, oy0, ox1 - ox0, oy1 - oy0);
      if (st.mode === "grid") { [[ox0, oy0], [ox1, oy0], [ox0, oy1], [ox1, oy1]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,224,138,.95)"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#1F3A5F"; ctx.stroke(); }); return; }
      const line = lineBox(g);
      const [lx0, ly0] = toScr(line[0], line[1]), [lx1, ly1] = toScr(line[2], line[3]);
      if (prefs.hide) return;
      const fin = records().finished, wr = g.rows - st.cur, rowRect = (r) => [...P(0, r), ...P(g.cols, r + 1)];
      // 완료 단: 희미하게 (보고 있는 줄은 그대로)
      if (prefs.fade && (st.cur > 1 || fin)) {
        const [, start] = P(0, g.rows - st.cur + (fin ? 0 : 1));
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W(), H()); ctx.rect(lx0, ly0, lx1 - lx0, ly1 - ly0); ctx.clip("evenodd");
        ctx.fillStyle = `rgba(255,255,255,${1 - prefs.clarity / 100})`;
        ctx.fillRect(ox0, start, ox1 - ox0, oy1 - start); ctx.restore();
      }
      const runs = runsOf(st, colors()), cellRect = (k) => { const r = Math.floor(k / g.cols), c = k % g.cols; const [a, b] = P(c, r), [e, f] = P(c + 1, r + 1); return [a, b, e, f]; };
      // 현재 작업 단: 연한 라벤더 (기호가 보이게 옅게) — 보고 있는 줄과 따로
      if (!fin && prefs.highlight) { const [a, b, e, f] = rowRect(wr); ctx.fillStyle = "rgba(220,207,246,.34)"; ctx.fillRect(a, b, e - a, f - b); }
      // 작업한 코: 연한 세이지 · 현재 코: 핑크 테두리 + 위치선 (끌어서 옮기는 손잡이 · 작업 단 칸을 누르면 그 칸으로)
      const stitch = records().stitch;
      if (!fin && prefs.stitch && Number.isInteger(stitch)) {
        const k = clamp(stitch, 0, g.cols - 1), order = readOrder(wr), at = order.indexOf(k);
        ctx.fillStyle = "rgba(207,227,214,.55)";
        order.slice(0, Math.max(0, at)).forEach((c) => { const [a, b, e, f] = cellRect(wr * g.cols + c); ctx.fillRect(a, b, e - a, f - b); });
        const [a, b, e, f] = cellRect(wr * g.cols + k), x = rowDir(st.dir, g.rows, wr) === "rtl" ? e : a, ext = Math.max(4, (f - b) * .25);
        ctx.lineWidth = 3; ctx.strokeStyle = "#D99AB6"; ctx.strokeRect(a + 1.5, b + 1.5, e - a - 3, f - b - 3);
        ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.strokeRect(a + 3.5, b + 3.5, Math.max(0, e - a - 7), Math.max(0, f - b - 7));
        ctx.fillStyle = "#D99AB6"; ctx.fillRect(x - 1.25, b - ext, 2.5, f - b + ext * 2);
        ctx.beginPath(); ctx.arc(x, b - ext, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
      }
      // 보고 있는 줄(열람 위치): 작업 단과 다를 때만 가는 선
      if (prefs.highlight && (st.axis !== "row" || st.row !== wr || fin)) { ctx.strokeStyle = "#5E5A57"; ctx.lineWidth = 1.2; ctx.setLineDash([5, 3]); ctx.strokeRect(lx0, ly0, lx1 - lx0, ly1 - ly0); ctx.setLineDash([]); }
      const fs = prefs.size;
      ctx.font = `600 ${fs}px ${cFont}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      let lastAt = -Infinity; // (v3.34: 칸 경계 함수 edge 와 이름이 겹쳐 바꿈)
      runs.forEach((run) => {
        if (!st.labels || run.n < st.minimum || cs < 9) return;
        const rs = run.cells.map(cellRect), x0 = Math.min(...rs.map(q => q[0])), x1 = Math.max(...rs.map(q => q[2])), y0 = Math.min(...rs.map(q => q[1])), y1 = Math.max(...rs.map(q => q[3]));
        const horizontal = st.axis === "row", axis = horizontal ? (x0 + x1) / 2 : (y0 + y1) / 2;
        const t = String(run.n), radius = horizontal ? ctx.measureText(t).width / 2 + 2 : fs / 2 + 2;
        if (Math.abs(axis - lastAt) < radius * 2 + 3) return;
        lastAt = axis;
        ctx.fillStyle = "#5E5A57";
        ctx.fillText(t, horizontal ? axis : x1 + 9, horizontal ? y0 - 7 : axis);
      });
    }


    function rectDash(b) {
      const [ax, ay] = toScr(b[0], b[1]), [bx, by] = toScr(b[2], b[3]);
      ctx.fillStyle = "rgba(168,198,231,.18)"; ctx.fillRect(ax, ay, bx - ax, by - ay);
      ctx.setLineDash([7, 5]); ctx.strokeStyle = "#1F3A5F"; ctx.lineWidth = 2; ctx.strokeRect(ax, ay, bx - ax, by - ay); ctx.setLineDash([]);
    }

    /* ---------- 세부 설정 칸 (도안을 덮지 않음 — 가로: 오른쪽 열, 세로: 도안 아래) ---------- */
    const seg = (name, cur, opts, label = "") => `<div class="jc-choice" role="group"${label ? ` aria-label="${label}"` : ""}>${opts.map(([v, t]) => `<button type="button" class="jc-btn" data-${name}="${v}" aria-pressed="${cur === v}">${t}</button>`).join("")}</div>`;
    const sw = (rgb) => `<i class="kq-sw" style="background:rgb(${rgb.join(",")})"></i>`;
    let sideDirty = true;
    function panel(open, remember = false) {
      if (remember) { prefs.panel = open; save(); }
      dlg.classList.toggle("kq-open", open);
      if (open && sideDirty && img) drawSide();
      $("[data-panel]").setAttribute("aria-expanded", String(open));
      $("[data-panel]").setAttribute("aria-pressed", String(open));
    }
    // 지금 고른 줄(단 또는 세로 줄)의 그림 좌표 상자
    const lineBox = (g) => (st.axis === "row" ? [g.x0, edge(g, st.row, "y"), g.x1, edge(g, st.row + 1, "y")] : [edge(g, st.col, "x"), g.y0, edge(g, st.col + 1, "x"), g.y1]);
    function centerLine() {
      if (!prefs.center || st.axis !== "row" || !st.grid) return;
      centerOn(st.row);
    }
    function centerOn(r) {
      const g = st.grid;
      view.y = H() / 2 - edge(g, r + .5, "y") * view.s;
      // 위아래도 쓸데없이 비지 않게 (맨 위 · 맨 아래 단에서 격자 밖이 반 화면씩 비던 것)
      const pad = 12, a = g.y0 * view.s, b = g.y1 * view.s;
      if (b - a <= H() - pad * 2) view.y = (H() - (b - a)) / 2 - a;
      else view.y = clamp(view.y, H() - pad - b, pad - a);
    }
    function drawSide() {
      const counting = st.mode === "count" && st.step === "grid";
      $("[data-nav]").hidden = !counting;
      if (!counting) goto(false);
      drawPos(); drawProgress(); syncViews();
      const hint = !img ? "" : st.busy ? "칸을 찾고 있어요…" : st.step === "box" ? "격자 영역을 끌어서 선택" : st.mode === "grid" ? "격자를 맞춘 뒤 「맞아요, 세기」" : "";
      $("[data-hint]").textContent = hint; $("[data-hint]").hidden = counting || !hint;
      $("[data-curgo]").disabled = !counting;
      { const rg = $(".kq-regrid"); rg.disabled = !img || st.busy || st.step !== "grid"; rg.setAttribute("aria-pressed", String(st.mode === "grid")); } // 위 줄의 격자 다시 맞추기 (사용자 요청 2026-12-08)
      dlg.querySelectorAll("[data-vmode]").forEach((b) => { b.disabled = !img || (b.dataset.vmode !== "all" && !st.grid); });
      dlg.querySelectorAll("button[aria-label]").forEach(button => { if (!button.title) button.title = button.getAttribute("aria-label"); });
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
      // 설정 칸이 닫혀 있으면 다시 그리지 않음(단 완료마다 설정 HTML 을 새로 만들지 않게) — 열 때 그림
      if (!dlg.classList.contains("kq-open")) { sideDirty = true; return; }
      if (enrolling) return; // 목소리 등록 화면이 이 칸을 쓰는 중
      sideDirty = false;
      const toggle = (key, title, on = prefs[key]) => `<button type="button" class="jc-switch" data-pref="${key}" role="switch" aria-checked="${Boolean(on)}"><span>${title}</span><i></i></button>`;
      const scrollTop = side.scrollTop;
      const openGroups = new Set([...side.querySelectorAll("details[open]")].map(group => group.dataset.group));
      const group = (key, name, body) => `<details class="jc-acc" data-group="${key}"${openGroups.has(key) ? " open" : ""}><summary>${name}</summary><div class="jc-acc__body">${body}</div></details>`;
      const stepper = (attr, val, label) => `<div class="kq-step"><button type="button" class="jc-btn" ${attr}="-1" aria-label="${label} 하나 줄이기">−</button><output aria-label="${label}">${val}</output><button type="button" class="jc-btn" ${attr}="1" aria-label="${label} 하나 늘리기">+</button></div>`;
      const row = (label, inner) => `<div class="jc-row"><span>${label}</span>${inner}</div>`;
      const record = records(), line = g.rows - st.row, repeat = record.repeat, si = stitchInfo(), wr = g.rows - st.cur;
      // 작업 단에 있는 색 — 「코 없는 칸」으로 고를 수 있게
      const cg = colors(), skip = skipIds(), here = [...new Set(readOrder(wr).map((c) => cg.ids[wr * g.cols + c]))];
      const z = clamp(percent(), 50, 400);
      side.innerHTML = `<div class="jc-panel kq-opts"><p class="jc-panel__title">세부 설정</p>
        ${group("direction", "작업 방향", `
          <p class="kq-lab">읽는 줄</p>${seg("axis", st.axis, [["row", "가로 줄 (단)"], ["col", "세로 줄 (상하)"]], "읽는 줄")}
          <p class="kq-lab">단을 읽는 방향</p>${seg("dir", st.dir, [["rtl", "오른쪽부터"], ["ltr", "왼쪽부터"], ["zig", "왕복"]], "단을 읽는 방향")}
          <p class="kq-sub">왕복: 1단(맨 아래)은 오른쪽부터, 2단은 왼쪽부터 번갈아 — 코 번호 · 작업한 코도 이 방향으로 셉니다.</p>`)}
        ${group("count", "칸 세기", `
          ${si ? `<p class="kq-p"><b>${st.cur}단</b> · 칸 ${si.cells} · 코 <b>${si.total}</b>${si.total !== si.cells ? ` <span class="kq-sub">(코 없는 칸 ${si.cells - si.total})</span>` : ""}<br>작업한 코 ${si.done} · 남은 코 ${si.left}</p>` : ""}
          ${row("현재 코", stepper("data-st-step", Number.isInteger(record.stitch) && si ? si.now : "–", "현재 코"))}
          <p class="kq-sub">도안에서 지금 단의 칸을 누르면 그 칸이 현재 코가 돼요.</p>
          ${row("이 단 코 수", stepper("data-total", si ? si.total : "–", "이 단 코 수"))}
          ${Number.isInteger(record.totals?.[st.cur]) ? `<button type="button" class="jc-btn kq-wide" data-total-reset>코 수 자동으로 (${si ? si.auto : ""}코)</button>` : ""}
          <p class="kq-lab">코 없는 칸 색 <span class="kq-sub">— 누르면 코 수에서 빼요</span></p>
          <div class="kq-chips">${here.map((i) => { const gr = cg.groups[i]; return gr ? `<button type="button" class="jc-btn kq-chip" data-nostitch="${i}" aria-pressed="${skip.has(i)}">${sw(gr.rgb)}${esc(gr.name)}</button>` : ""; }).join("")}</div>
          <p class="kq-lab">색 구분</p>${seg("sens", st.sens, Object.entries(SENS_NAME), "색 구분")}
          <button type="button" class="jc-btn kq-wide" data-mode="grid">격자 맞추기 (범위 · 칸 수 · 위치)</button>`)}
        ${group("chart", "도안 표시", `
          ${toggle("highlight", "현재 단 라벤더 표시")}${toggle("stitch", "현재 코 · 작업한 코 표시")}${toggle("fade", "완료 단 희미하게")}
          <label class="kq-range">완료 단 선명도 <output>${prefs.clarity}%</output><input class="jc-range" type="range" min="0" max="100" value="${prefs.clarity}" style="--v:${prefs.clarity}%" data-clarity></label>
          ${toggle("labels", "같은 색 칸 수 숫자", st.labels)}
          ${row("숫자 보일 최소 칸", stepper("data-min-step", st.minimum, "최소 칸 수"))}
          <p class="kq-lab">숫자 크기</p>${seg("size", String(prefs.size), [["10", "작게"], ["11", "보통"], ["12", "크게"]], "숫자 크기")}
          <p class="kq-lab">격자선 보이기</p>${seg("density", String(prefs.density || 9), [["6", "작은 칸도"], ["9", "보통"], ["15", "큰 칸만"]], "격자선")}
          ${toggle("hide", "보조 표시 모두 숨김")}`)}
        ${group("display", "화면", `
          <label class="kq-range">확대 <output data-zoom-out>${percent()}%</output><input class="jc-range" type="range" min="50" max="400" step="1" value="${z}" style="--v:${((z - 50) / 350) * 100}%" data-zoom-range></label>
          <div class="kq-step kq-step--wide"><button type="button" class="jc-btn" data-z="-1" aria-label="축소">−</button><button type="button" class="jc-btn" data-z="1" aria-label="확대">+</button></div>
          <p class="kq-lab">작업 보기 · 한 코 크기</p>${seg("cell-size", String(prefs.cellSize || 22), [["18", "18px"], ["22", "22px"], ["30", "30px"]], "작업 보기 한 코 크기")}
          <p class="kq-lab">정밀 보기 · 한 코 크기</p>${seg("fine-size", String(prefs.fineSize || 44), [["36", "36px"], ["44", "44px"], ["56", "56px"]], "정밀 보기 한 코 크기")}
          ${toggle("auto", "열 때 작업 보기로")}${toggle("center", "작업 단 자동 정렬")}
          ${toggle("locked", "터치 잠금", locked)}
          ${M?.wake?.ok ? toggle("wake", "화면 꺼짐 방지", prefs.wake !== false) : ""}
          ${document.fullscreenEnabled ? toggle("focus", "전체 화면", dlg.classList.contains("kq-focus")) : ""}`)}
        ${group("speech", "음성", voiceSettings())}
        ${group("effects", "효과", `${toggle("fx", "단 완료 효과")}${toggle("doneSound", "단 완료 효과음")}${toggle("party", "파트 100% 축하 화면")}${toggle("partySound", "파트 완성 축하음")}<p class="kq-sub">기기에서 「동작 줄이기」를 켜면 효과가 저절로 꺼져요.</p>`)}
        ${group("record", "기록", `
          <p class="kq-sub">진행 · 격자 · 확대는 이 기기에 도안 쪽마다 저절로 저장되고, 다시 열면 그대로 이어져요.</p>
          <button class="jc-btn kq-wide" data-undo-line type="button" ${priorLine ? "" : "disabled"}>열람 이동 되돌리기</button>
          <label class="kq-field">제작 작업 <select data-project><option value="">기본</option>${[...projects.keys()].filter(Boolean).map(k => `<option value="${esc(k)}" ${k === project ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
          <div class="kq-inline"><input data-new-project maxlength="40" aria-label="새 작업 이름" placeholder="새 작업 이름"><button class="jc-btn" data-add-project type="button">추가</button></div>
          <div class="kq-inline"><input data-bookmark-name maxlength="40" aria-label="북마크 이름" placeholder="북마크 이름"><button class="jc-btn" data-bookmark type="button">이 단 저장</button></div>
          ${record.bookmarks.map(b => `<button class="jc-btn kq-wide" data-jump="${b.line}" type="button">${esc(b.name)} · ${b.line}단</button>`).join("")}
          <label class="kq-field">${line}단 메모 <textarea data-note maxlength="240">${esc(record.notes[line] || "")}</textarea></label>
          <div class="kq-inline"><button class="jc-btn" data-note-save type="button">메모 저장</button><button class="jc-btn" data-note-delete type="button">삭제</button></div>
          <div class="kq-inline kq-inline--3"><label class="kq-field">시작 <input data-repeat-from type="number" min="1" max="${g.rows}" value="${repeat?.from ?? line}"></label><label class="kq-field">종료 <input data-repeat-to type="number" min="1" max="${g.rows}" value="${repeat?.to ?? line}"></label><label class="kq-field">목표 <input data-repeat-goal type="number" min="1" max="999" value="${repeat?.goal ?? 1}"></label></div>
          <button class="jc-btn kq-wide" data-repeat-save type="button">반복 구간 저장</button>
          ${repeat ? `<button class="jc-btn kq-wide" data-repeat-done type="button" ${repeat.count >= repeat.goal ? "disabled" : ""}>반복 완료 ${repeat.count}/${repeat.goal}</button>` : ""}
          <button class="jc-btn kq-wide kq-danger" data-reset type="button">이 작업 진행 처음부터</button>`)}
      </div>`;
      side.scrollTop = scrollTop;
    }
    const redraw = () => { drawSide(); paint(); };

    /* ---------- 격자 정하기 ---------- */
    function useBox(b) {
      panel(true); st.busy = true; st.box = null; drawSide(); paint();
      setTimeout(() => {
        if (!alive) return;
        let r = null;
        try { r = detect(img, b.map(Math.round)); } catch (e) { r = { grid: { x0: b[0], y0: b[1], x1: b[2], y1: b[3], cols: 10, rows: 10 }, found: "" }; }
        st.busy = false; st.grid = r.grid; st.found = r.found; st.step = "grid"; st.mode = "grid"; st.row = Math.max(0, st.grid.rows - 1); st.col = 0; st.cur = clamp(st.cur, 1, st.grid.rows); st.row = st.grid.rows - st.cur; st.pick = -1;
        fit([st.grid.x0, st.grid.y0, st.grid.x1, st.grid.y1]);
        save(); redraw();
      }, 30);
    }
    // 작업 / 정밀 보기: 한 코가 size px 로 보이게 — 현재 코가 있으면 그 코, 없으면 작업 단 가운데 (배율 숫자보다 기호 크기 기준)
    function zoomWork(size) {
      if (!st.grid) { fit(); return; }
      const g = st.grid, span = Math.max(1, g.x1 - g.x0), cw = span / g.cols;
      view.s = clamp(size / Math.min(cw, (g.y1 - g.y0) / g.rows), .05, 40);
      view.x = (W() - span * view.s) / 2 - g.x0 * view.s;
      const k = records().stitch;
      if (Number.isInteger(k) && !records().finished) view.x = W() / 2 - edge(g, k + .5, "x") * view.s;
      clampX(); centerOn(records().finished ? 0 : g.rows - st.cur); moved = true; paint();
    }
    const autoFit = () => zoomWork(prefs.cellSize || 22);
    // 가로로 쓸데없이 비지 않게: 격자가 화면보다 좁으면 가운데, 넓으면 격자 끝이 화면 안쪽으로 들어오지 않게
    function clampX() {
      const g = st.grid, pad = 12, a = g.x0 * view.s, b = g.x1 * view.s;
      if (b - a <= W() - pad * 2) view.x = (W() - (b - a)) / 2 - a;
      else view.x = clamp(view.x, W() - pad - b, pad - a);
    }
    function viewMode(m) {
      if (!img || locked || (m !== "all" && !st.grid)) return;
      st.vmode = m; moved = true;
      if (m === "all") { tracking = false; fit(); }
      else {
        tracking = true;
        if (st.grid && st.mode === "count" && !records().finished) { st.axis = "row"; st.row = st.grid.rows - st.cur; st.pick = -1; }
        zoomWork(m === "fine" ? prefs.fineSize || 44 : prefs.cellSize || 22);
      }
      syncViews(); save(); drawSide();
    }
    // 단 완료 · 복귀 뒤 작업 위치를 따라감 — 배율은 그대로 (도안을 쓸데없이 움직이지 않게: 코가 화면 밖일 때만 옆으로)
    function keep(forceX) {
      const g = st.grid, wr = g.rows - st.cur, k = records().stitch;
      show([g.x0, edge(g, wr, "y"), g.x1, edge(g, wr + 1, "y")]);
      if (prefs.center || st.vmode) centerOn(wr);
      clampX(); // 도안이 화면보다 좁으면 가운데 — 한쪽만 비지 않게
      if (Number.isInteger(k) && !records().finished) {
        const [ax] = toScr(edge(g, k, "x"), 0), [bx] = toScr(edge(g, k + 1, "x"), 0);
        if (forceX || st.vmode === "fine" || ax < 20 || bx > W() - 20) { view.x = W() / 2 - edge(g, k + .5, "x") * view.s; clampX(); }
      }
      // 작업 위치 복귀: 현재 코(없으면 작업 단)를 도안 칸의 가로 · 세로 정가운데로 — 격자 끝 단이어도 맞춤 (사용자 2026-12-08 「작업 부분이 화면 중앙으로 오는 게 아닌데」)
      if (forceX) {
        view.y = H() / 2 - edge(g, wr + .5, "y") * view.s;
        if (Number.isInteger(k) && !records().finished) view.x = W() / 2 - edge(g, k + .5, "x") * view.s;
      }
      moved = true; paint();
    }
    function go() {
      st.mode = "count"; st.cur = clamp(st.cur, 1, st.grid.rows); st.row = clamp(st.row, 0, st.grid.rows - 1); st.col = clamp(st.col, 0, st.grid.cols - 1); st.pick = -1;
      moved = true; panel(Boolean(prefs.panel)); if (prefs.auto) viewMode(st.vmode && st.vmode !== "all" ? st.vmode : "work"); else centerLine(); save(); redraw();
    }
    // 단의 첫 코 (읽는 방향 · 코 없는 칸 빼고)
    function firstStitch(r) {
      const g = st.grid, ids = colors().ids, skip = skipIds(), order = readOrder(r);
      return order.find((c) => !skip.has(ids[r * g.cols + c])) ?? order[0];
    }
    // 지금 뜨는 단: +1 = 단 완료 → 다음 단(코 위치는 첫 코로), −1 = 완료 취소(직전 단 · 그 단의 코 · 완료 표시 · 진행률 복원), 0 = 작업 위치로 돌아가기만
    // 손가락 · 음성 · 키보드가 모두 이 함수 하나를 씀. 빠른 두 번 탭 · 음성과 손가락이 겹쳐도 한 번만 (점검 A03-3)
    let actAt = 0, actDir = 0;
    function follow(d) {
      if (!st.grid) return;
      const g = st.grid, was = st.cur, record = records(), now = performance.now();
      if (d && d === actDir && now - actAt < (d > 0 ? 650 : 220)) return;
      if (d < 0 && was === 1 && !record.finished) return;
      if (d > 0 && record.finished) return;
      const before = progress()?.pct ?? 0;
      if (d) { actAt = now; actDir = d; }
      if (d > 0) { (record.stitches ||= {})[was] = record.stitch ?? null; record.stitch = null; }
      else if (d < 0) record.stitch = record.stitches?.[record.finished ? was : was - 1] ?? null;
      if ((d > 0 && was === g.rows) || (d < 0 && record.finished)) {
        record.finished = d > 0; st.axis = "row"; st.row = g.rows - was; st.pick = -1; tracking = true;
        if (!project && o.step) { try { o.step(d); } catch (e) {} }
        keep(d === 0); save(); redraw(); celebrate(d, before); return;
      }
      st.cur = clamp(st.cur + d, 1, g.rows);
      records().cur = st.cur;
      if (d > 0 && prefs.stitch) record.stitch = firstStitch(g.rows - st.cur);
      if (!project && d && st.cur !== was && o.step) { try { o.step(st.cur - was); } catch (e) {} }
      st.axis = "row"; st.row = g.rows - st.cur; st.pick = -1; tracking = true;
      keep(d === 0); save(); redraw(); celebrate(d, before);
    }
    // 현재 코를 읽는 방향으로 한 코씩
    function stepStitch(d) {
      if (!st.grid || records().finished) return;
      const order = readOrder(st.grid.rows - st.cur), k = records().stitch, i = Number.isInteger(k) ? order.indexOf(k) : -1;
      records().stitch = order[clamp(i < 0 ? 0 : i + d, 0, order.length - 1)];
      keep(false); save(); redraw();
    }

    /* ---------- 단 완료 효과 (버튼 · 진행률 안에서만, 도안 위에는 그리지 않음) ---------- */
    const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    function pop(el, cls = "is-pop") {
      if (!el) return;
      el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
      clearTimeout(el._jcT); el._jcT = setTimeout(() => el.classList.remove(cls), 900);
    }
    const SPARK = ["var(--jc-butter)", "var(--jc-pink)", "var(--jc-lavender)", "var(--jc-sage)", "var(--jc-peach)"];
    function sparkle(host, n, spread = 26) {
      if (!host) return;
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1, ang = (side > 0 ? 0 : Math.PI) + (Math.random() - .5) * 1.4, r = spread * (.7 + Math.random() * .45);
        const sp = document.createElement("i");
        sp.className = "jc-spark"; sp.setAttribute("aria-hidden", "true");
        sp.style.cssText = `--dx:${Math.round(Math.cos(ang) * r)}px;--dy:${Math.round(Math.sin(ang) * r * .6)}px;--c:${SPARK[i % SPARK.length]};animation-delay:${i * 30}ms`;
        host.append(sp);
        setTimeout(() => sp.remove(), 1000);
      }
    }
    let chimeCtx;
    function chime(big) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      try {
        chimeCtx ||= new A(); chimeCtx.resume().catch(() => {});
        const t = chimeCtx.currentTime;
        (big ? [784, 988, 1175] : [880, 1175]).forEach((f, i) => {
          const o2 = chimeCtx.createOscillator(), g2 = chimeCtx.createGain();
          o2.type = "sine"; o2.frequency.value = f;
          g2.gain.setValueAtTime(.0001, t + i * .09); g2.gain.exponentialRampToValueAtTime(.05, t + i * .09 + .02); g2.gain.exponentialRampToValueAtTime(.0001, t + i * .09 + .32);
          o2.connect(g2); g2.connect(chimeCtx.destination); o2.start(t + i * .09); o2.stop(t + i * .09 + .34);
        });
      } catch (e) {}
    }
    /* ---------- 파트 완성 축하 (사용자 요청 2026-12-13 「게임 강화 성공처럼 빠밤!」) ----------
       파트 = 칸 세기로 끝까지 뜬 도안 한 쪽(제작 작업을 나눴으면 그 작업). 단 완료 효과와 달리 이때만 화면 전체에 한 번 띄움.
       누르면 바로 닫히고 6초 뒤 저절로 닫힘. 동작 줄이기면 반짝임 없이 카드만. 기록 = records().won(처음 다 뜬 날) 하나. */
    const CHEERS = ["한 코 한 코가 모여 한 파트가 됐어요.", "끝까지 해냈어요. 정말 멋져요!", "오늘의 조안이, 최고예요.", "차곡차곡 쌓은 단이 모두 완성됐어요."];
    function fanfare() {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      try {
        chimeCtx ||= new A(); chimeCtx.resume().catch(() => {});
        const t = chimeCtx.currentTime, note = (f, at, len, v = .07, type = "triangle") => {
          const o2 = chimeCtx.createOscillator(), g2 = chimeCtx.createGain();
          o2.type = type; o2.frequency.value = f;
          g2.gain.setValueAtTime(.0001, t + at); g2.gain.exponentialRampToValueAtTime(v, t + at + .02); g2.gain.exponentialRampToValueAtTime(.0001, t + at + len);
          o2.connect(g2); g2.connect(chimeCtx.destination); o2.start(t + at); o2.stop(t + at + len + .02);
        };
        note(784, 0, .16); note(1047, .18, .9); note(1319, .18, .9, .05); note(1568, .18, 1, .045); note(2093, .32, .7, .02, "sine"); // 빠 — 밤!
      } catch (e) {}
    }
    function party(p) {
      dlg.querySelector(".kq-party")?.remove();
      const calm = reduced(), who = project ? ` · ${project}` : "";
      const box = document.createElement("div");
      box.className = "kq-party"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-label", "파트 완성 축하");
      const bits = calm ? "" : Array.from({ length: 34 }, (_, i) => {
        const c = SPARK[i % SPARK.length], x = Math.round(Math.random() * 100), dx = Math.round((Math.random() - .5) * 120), r = Math.round((Math.random() - .5) * 540);
        return `<i class="kq-party__bit${i % 3 ? "" : " is-round"}" style="--x:${x}%;--dx:${dx}px;--r:${r}deg;--c:${c};animation-delay:${Math.round(Math.random() * 260)}ms;animation-duration:${1500 + Math.round(Math.random() * 900)}ms"></i>`;
      }).join("");
      box.innerHTML = `<div class="kq-party__burst" aria-hidden="true"></div>${bits}
        <div class="kq-party__card">
          <span class="kq-party__medal" aria-hidden="true">${jci("check")}</span>
          <p class="kq-party__kick">PART CLEAR</p>
          <p class="kq-party__title">파트 완성!</p>
          <p class="kq-party__what">${esc(o.title || "")}${esc(who)} · ${p.total}단 100%</p>
          <p class="kq-party__msg">${CHEERS[Math.floor(Math.random() * CHEERS.length)]}</p>
          <button type="button" class="jc-btn kq-party__ok" data-party-ok>좋아요</button>
        </div>`;
      $(".kq-in").append(box);
      if (prefs.partySound) fanfare();
      const done = () => { clearTimeout(box._t); box.classList.add("is-out"); setTimeout(() => box.remove(), 260); };
      box.addEventListener("click", done);
      box._t = setTimeout(done, 6000);
      box.querySelector("[data-party-ok]").focus({ preventScroll: true });
      pop($("[data-won]"), "is-pop"); parts?.light(o.parts.at); // 이 파트 그림에 불이 들어옴
      try { o.onWon?.(); } catch (e) {}
    }
    function celebrate(d, before) {
      const p = progress();
      if (!d || !p) return;
      const prog = $("[data-prog]");
      if (d < 0) { if (prefs.fx && !reduced()) pop($("[data-cur='-1']")); return; }
      const rec = records(), first = rec.finished && !rec.won; // 파트 100% — 처음 다 떴을 때 한 번만 「빠밤!」(취소 후 다시 완료해도 반복하지 않음, 「처음부터」 하면 다시)
      if (first) rec.won = JJ.knit?.today?.() || new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
      const mile = MILES.find((v) => before < v && p.pct >= v && v > (records().ms || 0));
      if (mile || first) { if (mile) rec.ms = mile; save(); } // 같은 구간은 한 번만 (취소 후 다시 넘어도 반복하지 않음)
      if (first && prefs.party) { party(p); return; }
      if (prefs.doneSound) chime(Boolean(mile));
      if (!prefs.fx || reduced()) return;
      pop($("[data-cur='1']")); pop($("[data-pos]"), "is-turn"); pop(prog, "is-bump");
      sparkle($("[data-cur='1'] .jc-btn__mark"), 5);
      if (mile) {
        pop(prog, "is-mile");
        const tr = prog.querySelector(".jc-progress__track"), at = document.createElement("span");
        at.className = "jc-spark-at"; at.style.left = `${tr.offsetLeft + tr.offsetWidth * (p.done / Math.max(1, p.total))}px`;
        prog.append(at); sparkle(at, mile === 100 ? 9 : 6, 20); setTimeout(() => at.remove(), 1100);
      }
    }
    function move(d) {
      lineChange();
      const g = st.grid;
      if (st.axis === "row") st.row = clamp(st.row + d, 0, g.rows - 1); else st.col = clamp(st.col + d, 0, g.cols - 1); // d: 화면 기준 위(−) · 아래(+) / 왼쪽(−) · 오른쪽(+)
      st.pick = -1;
      show(lineBox(g));
      moved = true; centerLine(); save(); redraw();
    }
    // 누른 칸 → 그 줄 · 그 색 묶음
    function tap(sx, sy, still) {
      if (st.mode !== "count") return;
      const g = st.grid, [x, y] = toImg(sx, sy), c = cellAt(g, x, "x"), r = cellAt(g, y, "y");
      if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return;
      lineChange();
      if (st.axis === "row") st.row = r; else st.col = c;
      const runs = runsOf(st, colors()), k = r * g.cols + c;
      st.pick = runs.findIndex((run) => run.cells.includes(k));
      if (!still) centerLine(); // 현재 코를 놓은 누르기면 화면을 옮기지 않음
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
    let lastTap, beforeDouble;
    let sideT;
    function setStitch(sx) {
      const g = st.grid;
      const x = toImg(sx, 0)[0];
      if (x < g.x0 || x >= g.x1 || records().finished || st.mode !== "count") return;
      const k = clamp(cellAt(g, x, "x"), 0, g.cols - 1); // 칸 단위로 딱 맞춤(스냅)
      if (k === records().stitch) return;
      records().stitch = k;
      save(); paint(); drawPos(); clearTimeout(sideT); sideT = setTimeout(() => { if (alive && side.querySelector('[data-group="count"][open]')) drawSide(); }, 250);
    }
    cv.addEventListener("pointerdown", (e) => {
      if (!img || (e.pointerType === "mouse" && e.button)) return;
      e.preventDefault();
      if (locked) return;
      cv.setPointerCapture(e.pointerId);
      const p = pos(e);
      pts.set(e.pointerId, p);
      // 현재 코(핑크 칸 · 위치선 손잡이)를 잡으면 끌어서 옮김 — 보고 있는 줄과 상관없이 작업 단에서
      if (pts.size === 1 && st.grid && st.mode === "count" && prefs.stitch && !records().finished && Number.isInteger(records().stitch)) {
        const g = st.grid, wr = g.rows - st.cur, k = records().stitch;
        const [ax, ay] = toScr(edge(g, k, "x"), edge(g, wr, "y")), [bx, by] = toScr(edge(g, k + 1, "x"), edge(g, wr + 1, "y")), hx = rowDir(st.dir, g.rows, wr) === "rtl" ? bx : ax, pad = 10;
        if ((p[0] >= ax - pad && p[0] <= bx + pad && p[1] >= ay - pad - 8 && p[1] <= by + pad) || Math.hypot(p[0] - hx, p[1] - (ay - Math.max(4, (by - ay) * .25))) <= 22) { gest = { kind: "stitch" }; return; }
      }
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
      if (gest.kind === "stitch") { setStitch(p[0]); return; }
      if (gest.kind === "pinch" && pts.size === 2) {
        const q = pair(), s = clamp(gest.s * (q.d / Math.max(1, gest.d)), 0.05, 40), ix = (gest.c[0] - gest.x) / gest.s, iy = (gest.c[1] - gest.y) / gest.s;
        view.s = s; view.x = q.c[0] - ix * s; view.y = q.c[1] - iy * s; moved = true; manual(); paint();
      } else if (gest.kind === "pan") {
        const dx = p[0] - gest.p[0], dy = p[1] - gest.p[1];
        if (Math.hypot(dx, dy) > 8) gest.far = true;
        if (gest.far) { tracking = false; view.x = gest.x + dx; view.y = gest.y + dy; moved = true; paint(); }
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
      if (g0.kind === "pan" && !g0.far && e.type === "pointerup") {
        const point = pos(e), now = Date.now(), g = st.grid;
        if (lastTap && now - lastTap.time < 300 && Math.hypot(point[0] - lastTap.point[0], point[1] - lastTap.point[1]) < 24) {
          clearTimeout(lastTap.timer); lastTap = null;
          if (beforeDouble) { view = beforeDouble; beforeDouble = null; paint(); }
          else { beforeDouble = { ...view }; zoomAt(2, ...point); manual(); }
          save();
        } else {
          // 작업 단의 칸을 한 번 누르면 바로 그 칸이 현재 코 (사용자 2026-12-11 「터치로 가능하게 — 지금은 바를 찾아서 끌고 와야 함」)
          // 예전에는 길게 누르기 · 손잡이 끌기로만 옮겼음. 두 번 누르기(확대)는 그대로 — 같은 칸이라 코 위치도 그대로.
          const onWork = st.mode === "count" && g && prefs.stitch && !records().finished && (() => { const [x, y] = toImg(...point); return x >= g.x0 && x < g.x1 && cellAt(g, y, "y") === g.rows - st.cur; })();
          if (onWork) setStitch(point[0]);
          const timer = setTimeout(() => { lastTap = null; if (alive) tap(...point, onWork); }, 300);
          lastTap = { point, time: now, timer };
        }
      }
      else if (g0.kind === "pan" && g0.far) save();
      else if (g0.kind === "box" && st.box) {
        const [ax, ay] = toScr(st.box[0], st.box[1]), [bx, by] = toScr(st.box[2], st.box[3]);
        if (bx - ax > 30 && by - ay > 30) useBox(st.box); else { st.box = null; paint(); }
      } else if (g0.kind === "corner") { st.grid = snap(img, st.grid); st.found = null; save(); drawSide(); paint(); }
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    let wheelSave;
    cv.addEventListener("wheel", (e) => {
      e.preventDefault();
      if (locked) return;
      const p = pos(e);
      if (e.ctrlKey || e.metaKey) { zoomAt(Math.exp(-e.deltaY * 0.01), ...p); manual(); }
      else if (e.shiftKey || Math.abs(e.deltaX) > 0) { view.x -= e.deltaX; view.y -= e.deltaY; moved = true; paint(); }
      else { zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, ...p); manual(); }
      clearTimeout(wheelSave); wheelSave = setTimeout(save, 180);
    }, { passive: false });
    // Safari 의 화면 전체 핀치 확대를 막음 — 도안 확대와 UI 확대를 나눔 (도구 줄 · 설정 위에서 핀치해도 글자 · 버튼 크기 그대로)
    ["gesturestart", "gesturechange"].forEach((n) => dlg.addEventListener(n, (e) => e.preventDefault(), { passive: false }));

    /* ---------- 단추 ---------- */
    // 음성 제어 (Batch 02) — 엔진 · 명령어는 knit-voice.js(JJ.knitVoice), 실행은 아래 act 하나(손가락과 같은 함수)
    const V = JJ.knitVoice;
    const mic = $("[data-voice]");
    let vcfg = V.load(), vreg = V.registry(vcfg), vtest = false, vlast = null, vran = null, vflash = 0, vperm = "", vstate = V.supported ? "off" : "unsupported";
    const venv = V.env();
    // 인식 방식: webspeech(브라우저 받아쓰기) 또는 local(내 목소리 명령 · 기기 안, Batch 03 — 등록 · 시험을 마친 기기에서만)
    // 릴리스 점검(2026-12-08): 내 목소리 명령은 실기기 검증 전이라 운영 화면에서 끔 — 등록한 특징(IndexedDB jj-knit-voice)은 지우지 않음. 검증 후 true 로.
    const MY_VOICE = false;
    const VL = MY_VOICE ? JJ.knitVoiceLocal : null, VE = MY_VOICE ? JJ.knitVoiceEnroll : null;
    let vlocal = false, enrolling = null, engine = null;
    const engId = () => (vcfg.engine === "local" && vlocal ? "local" : "webspeech");
    const engOk = () => Boolean(V.ENGINES[engId()]?.supported);
    function makeEngine() {
      engine?.stop();
      const riskyIds = new Set(V.COMMANDS.filter((c) => c.risky).map((c) => c.id));
      engine = V.engine({ onState: (s) => { vstate = s; voiceUi(); }, onFinal: heard, onError: () => voiceUi() }, engId(), { isOn: (id) => Boolean(vreg.byId[id]?.on), risky: riskyIds });
      vstate = engOk() ? "off" : "unsupported";
    }
    makeEngine();
    function refreshLocal() {
      if (!VL?.supported) return;
      VL.loadProfile().then((p) => {
        const ok = Boolean(p?.active && Object.keys(p.commands || {}).length);
        if (ok !== vlocal) { vlocal = ok; if (!engine.running) makeEngine(); }
        if (alive) { voiceUi(); if (!enrolling) { sideDirty = true; if (dlg.classList.contains("kq-open")) drawSide(); } }
      });
    }
    refreshLocal();
    const VICO = { off: "micOff", unsupported: "micOff", starting: "mic", listening: "mic", detecting: "wave", success: "check", error: "alert" };
    const VSAY = { off: "음성 제어 꺼짐", unsupported: "음성 인식을 지원하지 않는 환경", starting: "음성 인식 준비 중", listening: "듣는 중", detecting: "말소리 듣는 중", success: "명령 실행", error: "음성 오류" };
    function stopSpeech() { clearTimeout(vflash); vflash = 0; engine.stop(); enrolling?.close(); voiceUi(); }
    function visibility() { if (document.hidden) stopSpeech(); } // 다시 돌아와도 저절로 켜지 않음
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", stopSpeech);
    let sound;
    function playVoiceCue() {
      if (!vcfg.cue || !sound || sound.state !== "running") return;
      const tone = sound.createOscillator(), gain = sound.createGain();
      const start = sound.currentTime;
      tone.frequency.value = 660;
      gain.gain.setValueAtTime(.06, start);
      gain.gain.exponentialRampToValueAtTime(.001, start + .09);
      tone.connect(gain); gain.connect(sound.destination);
      tone.start(start); tone.stop(start + .09);
    }
    // 마이크 단추 하나로 상태 표시 — 실제 엔진 상태와 같게 (성공은 잠깐만)
    function voiceUi() {
      if (!alive) return;
      const s = vflash ? "success" : vstate, err = engine.diag.lastError;
      const on = engine.running || s === "success";
      if (mic.dataset.vstate !== s) { mic.dataset.vstate = s; mic.innerHTML = jci(VICO[s] || "mic"); }
      const say = `${VSAY[s]}${s === "error" && err ? ` · ${V.reason(err.code)}` : ""}${vtest && on ? " · 테스트 모드" : ""}`;
      mic.setAttribute("aria-pressed", String(on));
      mic.setAttribute("aria-label", `음성 제어 — ${say}. 길게 누르면 음성 설정`);
      mic.title = say;
      const live = $("[data-voice-live]");
      if (live) live.innerHTML = voiceLive();
      const sw = side.querySelector('[data-vctl="power"]');
      if (sw) sw.setAttribute("aria-checked", String(engine.running));
    }
    const yes = (v) => (v ? "예" : "아니요");
    function voiceLive() {
      const d = engine.diag, err = d.lastError, l = vlast;
      const perm = { granted: "허용됨", denied: "거부됨", prompt: "아직 묻지 않음" }[vperm] || "브라우저가 알려 주지 않음";
      const confSeen = { reported: "줌", zero: "0 으로 줌(쓰지 않음)", unknown: "아직 모름" }[d.confidence];
      const r = (k, v) => `<div class="jc-row"><span>${k}</span><b>${esc(v)}</b></div>`;
      const local = engId() === "local";
      return `${r("상태", VSAY[vflash ? "success" : vstate])}${r("인식 방식", local ? "내 목소리 (기기 안)" : "브라우저 받아쓰기")}
        ${local ? `${r("준비 시간", d.loadMs == null ? "—" : `${d.loadMs}ms`)}${r("비교 시간", d.lastMs == null ? "—" : `${Math.round(d.lastMs)}ms`)}` : r("지원", venv.supported ? `예 (${venv.api})` : "아니요")}${r("보안 연결(https)", yes(venv.secure))}${r("홈 화면 앱(PWA)", yes(venv.standalone))}${r("마이크 권한", perm)}
        ${r("마이크 소리 받음", yes(d.audio))}${r("말소리 감지", yes(d.speech))}${local ? "" : `${r("신뢰도 값", confSeen)}${r("다시 연결", `${d.restarts}번`)}`}
        ${r("마지막 오류", err ? `${V.reason(err.code)} (${err.code})` : "없음")}
        ${l ? `<div class="kq-vtest${l.test ? " is-test" : ""}">${r("들은 말", l.transcript || "—")}${r("맞춘 기능", l.label || "없음")}${l.local ? r("등록 소리와 거리", l.info?.d1 == null ? "—" : `${(l.info.d1 / l.info.thr * 100).toFixed(0)}% (100% 이하면 맞음)`) : r("신뢰도", l.confidence == null ? "제공 안 됨" : `${Math.round(l.confidence * 100)}%`)}${r("실행 가능", l.id ? yes(l.can) : "—")}${r(l.test ? "결과 (테스트 · 실행 안 함)" : "결과", l.reason ? `${V.reason(l.reason)} (${l.reason})` : l.test ? "실행할 수 있어요" : "실행했어요")}</div>` : ""}`;
    }
    // 들은 말(최종 결과만) → 명령 찾기 → 실행. 불확실하면 실행하지 않고 작업 상태는 그대로
    function heard(alts) {
      if (!alive) return;
      const m = V.match(alts, vreg), now = performance.now();
      let can = false, why = m.reason;
      if (m.ok) {
        can = m.action === "stop" || act(m.action, true);
        if (!can) why = "blocked-action";
        else if (!vtest && vran && vran.norm === m.norm && now - vran.at < 1500) why = "duplicate"; // 같은 발화가 다시 와도(다시 연결 · 브라우저 중복) 한 번만
      }
      vlast = { ...m, can, reason: why, test: vtest };
      if (!why) {
        if (vtest) flash();
        else if (m.action === "stop") { vlast.reason = ""; stopSpeech(); return; }
        else if (act(m.action)) { vran = { norm: m.norm, at: now }; flash(); playVoiceCue(); }
        else vlast.reason = "blocked-action";
      }
      voiceUi();
    }
    function flash() { clearTimeout(vflash); vflash = setTimeout(() => { vflash = 0; voiceUi(); }, 900); }
    // 작업 처리 — 손가락(아래 도구) · 음성 · 키보드가 같은 함수를 씀. 했으면 true. dry = 지금 할 수 있는지만 봄(테스트 모드 · 음성 확인용, 아무것도 바꾸지 않음)
    function act(name, dry = false) {
      const counting = st.grid && st.mode === "count" && st.step === "grid";
      if (VMODES.includes(name)) { const ok = Boolean(img) && !locked && (name === "all" || Boolean(st.grid)); if (!dry) viewMode(name); return ok; }
      if (name === "zoomIn" || name === "zoomOut") { if (locked || !img) return false; if (dry) return true; zoomAt(name === "zoomIn" ? 1.3 : 1 / 1.3, W() / 2, H() / 2); manual(); save(); return true; }
      if (!counting) return false;
      const rec = records();
      if (name === "done") { if (rec.finished) return false; if (dry) return true; const was = st.cur; follow(1); return st.cur !== was || records().finished; }
      if (name === "undo") { if (st.cur <= 1 && !rec.finished) return false; if (dry) return true; follow(-1); return true; }
      if (name === "curgo") { if (!dry) follow(0); return true; }
      if (name === "up" || name === "down") { if (!dry) move(name === "up" ? -1 : 1); return true; }
      if (name === "nextStitch" || name === "prevStitch") { if (rec.finished) return false; if (!dry) stepStitch(name === "nextStitch" ? 1 : -1); return true; }
      return false;
    }
    // 짧게 누르면 켜기 · 끄기 (사용자가 누를 때만 켬 — 다시 열어도 저절로 켜지 않음)
    function toggleSpeech() {
      if (document.hidden || !alive) return;
      if (enrolling) enrolling.close(); // 등록 화면의 마이크와 겹치지 않게
      if (engine.running) { stopSpeech(); return; }
      if (!engOk()) { voicePanel(); return; } // 지원하지 않으면 켜진 척하지 않고 이유가 있는 설정을 엶
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (vcfg.cue && Audio) { try { sound ||= new Audio(); sound.resume().catch(() => {}); } catch {} }
      engine.start();
      V.permission().then((p) => { vperm = p; voiceUi(); });
      voiceUi();
    }
    // 세부 설정의 「음성」 묶음을 펼쳐 보여 줌 (마이크 길게 누르기)
    function voicePanel() {
      panel(true, true);
      const g = side.querySelector('details[data-group="speech"]');
      if (g) { g.open = true; g.scrollIntoView({ block: "start", behavior: "smooth" }); }
    }
    // 길게 누르기(0.55초) = 음성 설정. 짧은 누르기는 click 에서 켜기 · 끄기
    let micHold = 0, micLong = false;
    mic.addEventListener("pointerdown", () => { micLong = false; clearTimeout(micHold); micHold = setTimeout(() => { micLong = true; voicePanel(); }, 550); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((n) => mic.addEventListener(n, () => { clearTimeout(micHold); if (micLong) setTimeout(() => { micLong = false; }, 400); }));
    mic.addEventListener("contextmenu", (e) => e.preventDefault());
    V.permission().then((p) => { vperm = p; });
    voiceUi();
    function voiceSettings() {
      const sw = (attr, title, on) => `<button type="button" class="jc-switch" ${attr} role="switch" aria-checked="${Boolean(on)}"><span>${title}</span><i></i></button>`;
      const cmds = vreg.list.map((m) => `<div class="kq-vcmd">${sw(`data-vcmd="${m.id}"`, esc(m.label), m.on)}
        <div class="kq-chips">${m.phrases.map((p) => `<button type="button" class="jc-btn kq-chip" data-vphrase-del="${m.id}" data-phrase="${esc(p.text)}" aria-label="「${esc(p.text)}」 지우기">${esc(p.text)} <span aria-hidden="true">×</span></button>`).join("") || `<span class="kq-sub">인식 문장 없음</span>`}</div>
        <div class="kq-inline"><input data-vphrase-in="${m.id}" maxlength="20" aria-label="${esc(m.label)} 인식 문장 추가" placeholder="인식 문장 추가"><button type="button" class="jc-btn" data-vphrase-add="${m.id}">추가</button></div></div>`).join("");
      const eng = engId();
      return `${engOk() ? sw('data-vctl="power"', "음성 제어", engine.running) : `<p class="kq-p">이 브라우저는 음성 인식(Web Speech API)을 지원하지 않아요.${VL ? " 「내 목소리 명령」을 등록하면 기기 안에서 쓸 수 있어요." : ""}</p>`}
        ${VL ? `<p class="kq-lab">인식 방식</p>
        <div class="jc-choice" role="group" aria-label="인식 방식"><button type="button" class="jc-btn" data-vengine="webspeech" aria-pressed="${eng === "webspeech"}" ${V.supported ? "" : "disabled"}>브라우저 받아쓰기</button><button type="button" class="jc-btn" data-vengine="local" aria-pressed="${eng === "local"}" ${vlocal ? "" : "disabled"}>내 목소리</button></div>
        <p class="kq-sub">${eng === "local" ? "등록한 조안이 목소리와 비교해요. 소리는 이 iPad 밖으로 나가지 않아요. 등록한 말만 알아들어요." : "브라우저 받아쓰기는 소리가 Apple · Google 서버에서 처리될 수 있어요."}</p>` : ""}
        ${VL?.supported ? `<button type="button" class="jc-btn kq-wide" data-vctl="enroll">${vlocal ? "내 목소리 명령 관리" : "내 목소리 명령 등록"}</button>` : ""}
        ${sw('data-vctl="test"', "인식 테스트 (작업은 바뀌지 않음)", vtest)}
        <div class="kq-vlive" role="status" aria-live="polite" data-voice-live>${voiceLive()}</div>
        <p class="kq-lab">명령어 <span class="kq-sub">— 스위치 = 기능 켜기 · 끄기(두 방식 공통), 문장은 받아쓰기용 · 누르면 지워져요</span></p>
        ${cmds}
        ${vreg.conflicts.length ? `<p class="kq-sub">겹쳐서 쓰지 않는 문장: ${vreg.conflicts.map((c) => esc(c.phrase)).join(", ")}</p>` : ""}
        <button type="button" class="jc-btn kq-wide" data-vctl="defaults">기본 명령어로 되돌리기</button>
        ${sw('data-vctl="cue"', "명령 인식 효과음", vcfg.cue)}
        <p class="kq-sub">짧게 누르면 켜기 · 끄기, 길게 누르면 이 설정이에요. 화면을 떠나거나 앱을 내리면 꺼지고 저절로 다시 켜지지 않아요.</p>
        <p class="kq-sub">음성은 브라우저(Apple · Google)의 받아쓰기 서버에서 처리될 수 있어요. 목소리를 학습하지는 않아요. iPad 는 설정 › Safari › 마이크, 설정 › 일반 › 키보드 › 받아쓰기(또는 Siri)가 켜져 있어야 해요.</p>`;
    }
    function voiceChanged() { V.save(vcfg); vreg = V.registry(vcfg); sideDirty = true; drawSide(); }
    // 음성 설정 단추 — 처리했으면 true
    function voiceClick(b) {
      const s = b.dataset;
      if (s.vctl === "power") { toggleSpeech(); return true; }
      if (s.vengine) {
        if (s.vengine === vcfg.engine || (s.vengine === "local" && !vlocal)) return true;
        const was = engine.running; vcfg.engine = s.vengine; V.save(vcfg); makeEngine(); vlast = null;
        if (was) toggleSpeech(); // 켜져 있던 중에 바꾸면 사용자가 누른 이 순간에 새 방식으로 다시 켬
        voiceChanged(); return true;
      }
      if (s.vctl === "enroll" && VE) {
        stopSpeech();
        enrolling = VE.open(side, { esc, ico: jci, setEnabled: (id, on) => { vcfg.enabled[id] = on; V.save(vcfg); vreg = V.registry(vcfg); },
          onExit: () => { enrolling = null; refreshLocal(); sideDirty = true; drawSide(); } });
        return true;
      }
      if (s.vctl === "test") { vtest = !vtest; vlast = null; b.setAttribute("aria-checked", String(vtest)); voiceUi(); return true; }
      if (s.vctl === "cue") { vcfg.cue = !vcfg.cue; V.save(vcfg); b.setAttribute("aria-checked", String(vcfg.cue)); return true; }
      if (s.vctl === "defaults") {
        if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "한 번 더 누르면 기본으로"; clearTimeout(b._t); b._t = setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = "기본 명령어로 되돌리기"; } }, 3000); return true; }
        vcfg = { ...V.blank(), cue: vcfg.cue }; voiceChanged(); return true;
      }
      if (s.vcmd) { const m = vreg.byId[s.vcmd]; vcfg.enabled[s.vcmd] = !m.on; voiceChanged(); return true; }
      if (s.vphraseDel) {
        const id = s.vphraseDel, p = s.phrase, def = V.COMMANDS.find((m) => m.id === id).phrases.includes(p);
        if (def) (vcfg.hidden[id] ||= []).push(p); else vcfg.extra[id] = (vcfg.extra[id] || []).filter((x) => x !== p);
        voiceChanged(); return true;
      }
      if (s.vphraseAdd) {
        const id = s.vphraseAdd, input = side.querySelector(`[data-vphrase-in="${id}"]`), p = input.value.trim().replace(/\s+/g, " ");
        const hid = (vcfg.hidden[id] || []).filter((x) => V.norm(x) !== V.norm(p)); // 지웠던 기본 문장이면 되살리기
        const bad = hid.length !== (vcfg.hidden[id] || []).length ? "" : V.check(p, id, vreg);
        if (bad) { JJ.toast?.(bad); input.focus(); return true; }
        if (hid.length !== (vcfg.hidden[id] || []).length) vcfg.hidden[id] = hid; else (vcfg.extra[id] ||= []).push(p);
        voiceChanged(); return true;
      }
      return false;
    }
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if ("x" in s) close();
      else if ("voice" in s) { if (micLong) micLong = false; else toggleSpeech(); }
      else if (voiceClick(b)) return;
      else if (s.vmode) act(s.vmode);
      else if ("pos" in s) goto(true);
      else if ("gotoClose" in s) { goto(false); $("[data-pos]").focus({ preventScroll: true }); }
      else if ("panel" in s) panel(!dlg.classList.contains("kq-open"), true);
      else if (s.pref) {
        if (s.pref === "focus") { toggleFocus(); drawSide(); return; }
        if (s.pref === "cue" || s.pref === "wake") prefs[s.pref] = prefs[s.pref] === false;
        else if (s.pref === "labels") st.labels = !st.labels; else prefs[s.pref] = !prefs[s.pref];
        if (s.pref === "locked") locked = prefs.locked;
        if (s.pref === "wake" && M?.wake?.ok) { if (prefs.wake) M.wake.on().catch(() => {}); else M.wake.off(); }
        if (s.pref === "auto" && prefs.auto) viewMode("work");
        if (s.pref === "center" && prefs.center) centerLine();
        save(); redraw();
      }
      else if (s.minStep) { st.minimum = clamp(st.minimum + Number(s.minStep), 1, 20); save(); redraw(); }
      else if (s.cellSize) { prefs.cellSize = Number(s.cellSize); if (st.vmode === "work") viewMode("work"); save(); redraw(); }
      else if (s.fineSize) { prefs.fineSize = Number(s.fineSize); if (st.vmode === "fine") viewMode("fine"); save(); redraw(); }
      else if (s.size || s.density) { if (s.size) prefs.size = Number(s.size); else prefs.density = Number(s.density); save(); redraw(); }
      else if (s.z) act(s.z === "1" ? "zoomIn" : "zoomOut");
      else if (s.stStep) act(Number(s.stStep) > 0 ? "nextStitch" : "prevStitch");
      else if (s.total) {
        const si = stitchInfo(); if (!si) return;
        (records().totals ||= {})[st.cur] = clamp(si.total + Number(s.total), 0, 999); save(); redraw();
      }
      else if ("totalReset" in s) { if (records().totals) delete records().totals[st.cur]; save(); redraw(); }
      else if (s.nostitch) {
        const gr = colors().groups[Number(s.nostitch)]; if (!gr) return;
        const T = SENS[st.sens] || SENS.mid, L = lab(...gr.rgb), had = noStitch.some((n) => dist(lab(...n), L) < T);
        noStitch = had ? noStitch.filter((n) => dist(lab(...n), L) >= T) : [...noStitch, gr.rgb].slice(-8);
        save(); redraw();
      }
      else if ("reset" in s) {
        // 두 번 눌러 초기화 (브라우저 확인 창 대신) — 격자 · 설정 · 메모는 그대로, 이 작업의 진행만
        if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "한 번 더 누르면 처음부터"; clearTimeout(b._t); b._t = setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = "이 작업 진행 처음부터"; } }, 3000); return; }
        const rec = records(), done = progress()?.done || 0;
        Object.assign(rec, { cur: 1, finished: false, stitch: null, stitches: {}, ms: 0, won: "" }); st.cur = 1; // won 비움 = 다음에 다 뜨면 다시 축하
        if (!project && o.step && done) { try { o.step(-done); } catch (e) {} }
        actAt = 0; follow(0); JJ.toast?.("이 작업 진행을 처음부터 시작해요");
      }
      else if (s.mode) { if (s.mode === "count" || st.mode === "grid") go(); else { st.mode = "grid"; st.found = null; panel(true); redraw(); } }
      else if ("all" in s) useBox([0, 0, img.w, img.h]);
      else if ("rebox" in s) { st.step = "box"; st.grid = null; st.box = null; moved = false; fit(); drawSide(); }
      else if ("go" in s) go();
      else if (s.n) { const g = st.grid; g[s.n] = clamp(g[s.n] + Number(s.d), 1, 400); st.grid = snap(img, g, true); st.found = null; save(); redraw(); }
      else if (s.mv) move(Number(s.mv));
      else if (s.cur) act(Number(s.cur) > 0 ? "done" : "undo");
      else if ("curgo" in s && st.grid) { tracking = true; act("curgo"); }
      else if ("lock" in s) { locked = !locked; b.setAttribute("aria-pressed", String(locked)); }
      else if ("undoLine" in s && priorLine) { Object.assign(st, priorLine); priorLine = null; centerLine(); save(); redraw(); }
      else if ("addProject" in s) {
        const name = $("[data-new-project]").value.trim();
        if (!name || projects.has(name)) return;
        records(); projects.set(name, { cur: 1, bookmarks: [], notes: {}, repeat: null }); project = name; st.cur = 1; follow(0);
      }
      else if ("bookmark" in s) {
        const line = st.grid.rows - st.row, name = $("[data-bookmark-name]").value.trim();
        records().bookmarks.push({ line, name: name || `${line}단` }); save(); redraw();
      }
      else if (s.jump) visit(Number(s.jump));
      else if ("noteSave" in s || "noteDelete" in s) {
        const line = st.grid.rows - st.row;
        if ("noteDelete" in s) delete records().notes[line];
        else records().notes[line] = $("[data-note]").value.trim();
        $("[data-note]").value = records().notes[line] || ""; save();
      }
      else if ("repeatSave" in s) {
        const from = clamp(parseInt($("[data-repeat-from]").value, 10) || 1, 1, st.grid.rows);
        const to = clamp(parseInt($("[data-repeat-to]").value, 10) || from, from, st.grid.rows);
        const goal = clamp(parseInt($("[data-repeat-goal]").value, 10) || 1, 1, 999);
        records().repeat = { from, to, goal, count: 0 }; save(); redraw();
      }
      else if ("repeatDone" in s) {
        const r = records().repeat;
        if (r && r.count < r.goal) { r.count++; visit(r.from); }
      }
      else if (s.run) { st.pick = Number(s.run) === st.pick ? -1 : Number(s.run); redraw(); }
      else if (s.axis) { st.axis = s.axis; st.pick = -1; save(); redraw(); }
      else if (s.dir) { st.dir = s.dir; st.pick = -1; save(); redraw(); }
      else if (s.sens) { st.sens = s.sens; st.pick = -1; save(); redraw(); }
    });
    // 슬라이더는 끄는 동안 바로 (확대 · 완료 단 선명도)
    dlg.addEventListener("input", (e) => {
      const t = e.target;
      if (t.matches("[data-goline]")) { t.dataset.typing = "1"; return; }
      if (t.matches("[data-zoom-range]")) { t.style.setProperty("--v", `${((t.value - 50) / 350) * 100}%`); changePercent(Number(t.value)); const out = side.querySelector("[data-zoom-out]"); if (out) out.textContent = `${t.value}%`; }
      else if (t.matches("[data-clarity]")) { t.style.setProperty("--v", `${t.value}%`); prefs.clarity = Number(t.value); const out = t.parentElement.querySelector("output"); if (out) out.textContent = `${t.value}%`; paint(); }
    });
    dlg.addEventListener("change", (e) => {
      if (e.target.matches("[data-zoom-range]")) { save(); return; }
      if (e.target.matches("[data-clarity]")) { prefs.clarity = Number(e.target.value); save(); redraw(); return; }
      if (e.target.matches("[data-labels], [data-minimum]")) {
        st.labels = $("[data-labels]").checked; st.minimum = clamp(Number($("[data-minimum]").value) || 2, 1, 20); save(); redraw(); return;
      }
      if (e.target.matches("[data-project]")) { records(); project = e.target.value; st.cur = records().cur; follow(0); return; }
      if (e.target.matches("[data-goline]")) {
        delete e.target.dataset.typing;
        const n = parseInt(e.target.value, 10);
        if (st.axis === "row") visit(n || 1); else move(clamp(n || 1, 1, st.grid.cols) - st.col - 1);
        return;
      }
      const k = e.target.dataset.nin;
      if (!k) return;
      const v = Number(e.target.value.replace(/\D/g, ""));
      if (v >= 1) { st.grid[k] = Math.min(400, v); st.grid = snap(img, st.grid, true); st.found = null; save(); }
      redraw();
    });
    dlg.addEventListener("keydown", (e) => {
      if (e.target.closest("input, textarea, select")) return;
      if (st.mode !== "count" || !st.grid || st.step !== "grid") return;
      const d = (st.axis === "row" ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 })[e.key];
      if (d) { e.preventDefault(); move(d); }
      else if (st.axis === "row" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); const rtl = rowDir(st.dir, st.grid.rows, st.grid.rows - st.cur) === "rtl"; act((e.key === "ArrowLeft") === rtl ? "nextStitch" : "prevStitch"); }
    });
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });

    let ownsFullscreen = false;
    function syncFocus(on) {
      dlg.classList.toggle("kq-focus", on);
      side.querySelector('[data-pref="focus"]')?.setAttribute("aria-checked", String(on));
    }
    function fullChanged() {
      if (ownsFullscreen && !document.fullscreenElement) { ownsFullscreen = false; syncFocus(false); }
    }
    function toggleFocus() {
      const on = !dlg.classList.contains("kq-focus");
      syncFocus(on);
      if (on && document.fullscreenEnabled && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().then(() => {
          ownsFullscreen = true;
          if (!alive || !dlg.classList.contains("kq-focus")) document.exitFullscreen().catch(() => {});
        }).catch(() => {});
      } else if (!on && ownsFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
    document.addEventListener("fullscreenchange", fullChanged);
    function close() {
      if (!alive) return;
      alive = false;
      window.removeEventListener("pagehide", stopSpeech);
      document.removeEventListener("fullscreenchange", fullChanged);
      if (ownsFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      sound?.close().catch(() => {}); chimeCtx?.close().catch(() => {}); clearTimeout(sideT);
      stopSpeech(); document.removeEventListener("visibilitychange", visibility);
      clearTimeout(lastTap?.timer); clearTimeout(wheelSave);
      save();
      ro.disconnect();
      if (M?.wake?.ok) { if (wakeWas) M.wake.on().catch(() => {}); else M.wake.off(); }
      dlg.close();
      dlg.remove();
      if (theme) theme.content = priorTheme;
      if (img) img.cv.width = img.cv.height = 0; // 아이패드에서 메모리를 바로 돌려줌
      parts?.stop();
      try { o.onClose?.(); } catch (e) {} // 부른 화면이 다시 읽을 것(도안 보기의 「완성한 파트」)
    }
    // 화면 크기가 바뀌면(설정 칸 열고 닫기 · 회전 · 분할 화면) 보던 곳의 가운데를 그대로 둠 — 도안이 한쪽으로 밀려 오른쪽이 비지 않게
    let lastW = 0, lastH = 0;
    const ro = new ResizeObserver(() => {
      const w = W(), h = H();
      if (!moved || st.vmode === "all") fit(!moved && st.grid && st.step === "grid" ? [st.grid.x0, st.grid.y0, st.grid.x1, st.grid.y1] : null);
      else { if (lastW && lastH) { view.x += (w - lastW) / 2; view.y += (h - lastH) / 2; } if (tracking && st.mode === "count") centerLine(); paint(); }
      lastW = w; lastH = h;
    });
    ro.observe(stage);
    panel(Boolean(saved?.prefs?.panel));
    dlg.showModal();
    cFont = getComputedStyle(dlg).fontFamily || cFont;
    $(".kq-in").tabIndex = -1; $(".kq-in").focus({ preventScroll: true }); // 처음 초점은 화면 전체에 (닫기 버튼에 테두리가 생기지 않게)
    if (M && M.wake.ok && !wakeWas && prefs.wake !== false) M.wake.on().catch(() => {}); // 세는 동안 화면이 꺼지지 않게 (닫으면 원래대로)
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
          const okL = (L, n) => Array.isArray(L) && L.length === n + 1 && L.every(Number.isFinite);
          if (okL(saved.gx, st.grid.cols)) st.grid.xs = saved.gx.map((v) => v * img.w);
          if (okL(saved.gy, st.grid.rows)) st.grid.ys = saved.gy.map((v) => v * img.h);
          if (!st.grid.xs && !st.grid.ys) { try { st.grid = snap(img, st.grid); } catch (e) {} } // v3.33 까지 맞춘 격자도 다시 맞추지 않고 선에 붙임
          Object.assign(st, { step: "grid", mode: "count", axis: saved.axis === "col" ? "col" : "row", dir: ["ltr", "zig"].includes(saved.dir) ? saved.dir : "rtl", sens: SENS[saved.sens] ? saved.sens : "mid", row: clamp(saved.row | 0, 0, st.grid.rows - 1), col: clamp(saved.col | 0, 0, st.grid.cols - 1), cur: clamp(saved.cur | 0 || 1, 1, st.grid.rows) });
          if (saved.row == null && saved.cur && st.axis === "row") st.row = st.grid.rows - st.cur; // 다시 열면 지금 뜨는 단에서 시작
          fit([st.grid.x0, st.grid.y0, st.grid.x1, st.grid.y1]);
          if (project) st.cur = clamp(records().cur, 1, st.grid.rows);
          if (saved.view?.every(Number.isFinite) && saved.view.length === 3) { view.s = clamp(saved.view[0], .05, 40); view.x = saved.view[1] * W(); view.y = saved.view[2] * H(); tracking = false; }
          else if (prefs.auto) zoomWork(st.vmode === "fine" ? prefs.fineSize || 44 : prefs.cellSize || 22); else centerLine();
          moved = true;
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

  // 도안 한 쪽(key)에서 끝까지 뜬 파트(제작 작업) — 도안 보기 머리 줄의 「완성한 파트」용. 이 기기 기록만, 계산만
  function cleared(key) {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY(key)) || "null"); } catch (e) {}
    return Object.entries(saved?.projects || {}).filter(([, r]) => r && r.finished).map(([name, r]) => ({ name, on: r.won || "" }));
  }

  // 도안 쪽(key) 하나의 진행 비율 0~1 — 끝까지 뜬 파트 = 1, 격자를 맞춘 쪽 = 완료 단 / 전체 단, 아직 안 맞춘 쪽 = 0 (계산만)
  function partDone(key) {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY(key)) || "null"); } catch (e) {}
    if (!saved) return 0;
    const recs = Object.values(saved.projects || {});
    if (recs.some((r) => r && r.finished)) return 1;
    const rows = Array.isArray(saved.g) ? Number(saved.g[5]) : 0, r = (saved.projects || {})[saved.project || ""] || {};
    const cur = Number(r.cur ?? saved.cur) || 1;
    return rows > 0 ? Math.max(0, Math.min(1, (cur - 1) / rows)) : 0;
  }

  // 파트 그림 줄 (사용자 2026-12-13 「파트가 이미지로 · 비활성에서 완성하면 활성으로」): 파트인 쪽마다 작은 그림 한 칸
  //   아직 = 흐린 흑백, 끝까지 뜬 파트 = 원래 색 + 버터 빛 + 체크. 칸 세기 위 줄과 도안 보기 머리 줄이 같이 씀
  //   o = { pages, at, keyOf(at) → 칸 세기 key, partsKey(도안 하나), draw(at, 너비) → canvas, tag: "span"|"button", ring }
  // 어떤 쪽이 파트인가 (사용자 2026-12-13 「사이즈별 쪽이 다 나와 10개가 넘는다」): 도안에는 다른 사이즈 · 표 · 설명 쪽이 섞여 있음
  //   → 고른 쪽이 있으면 그 쪽만(이 기기 localStorage jj.knit.parts.도안), 고르기 전에는 칸 세기 격자를 맞춘 쪽만 저절로
  const thumbs = new Map(); // 쪽 그림(작은 jpg) — 한 번 그린 것은 다시 그리지 않음
  const PKEY = (k) => `jj.knit.parts.${k}`;
  function chosenParts(o) {
    let v = null;
    try { v = o.partsKey ? JSON.parse(localStorage.getItem(PKEY(o.partsKey)) || "null") : null; } catch (e) {}
    return Array.isArray(v) ? [...new Set(v.map(Number).filter((i) => i >= 1 && i <= o.pages))].sort((x, y) => x - y) : null;
  }
  function fitted(key) { try { return Array.isArray(JSON.parse(localStorage.getItem(KEY(key)) || "null")?.g); } catch (e) { return false; } }
  function partList(o) {
    const pick = chosenParts(o);
    if (pick) return pick;
    const auto = [];
    for (let i = 1; i <= o.pages; i++) if (fitted(o.keyOf(i)) || (o.self && i === o.at)) auto.push(i);
    return auto;
  }
  function thumbOf(o, i) {
    const k = o.keyOf(i);
    if (thumbs.has(k)) return Promise.resolve(thumbs.get(k));
    return Promise.resolve(o.draw(i, 96)).then((c) => { const url = c.toDataURL("image/jpeg", .7); c.width = c.height = 0; thumbs.set(k, url); return url; });
  }
  // 파트 고르기 창: 도안 쪽 그림을 모두 보여 주고 눌러서 켜고 끔 → 저장하면 그 쪽만 파트
  function pickParts(o, done) {
    const cur = new Set(partList(o));
    const dlg = document.createElement("dialog");
    dlg.className = "jc jc-pick"; dlg.setAttribute("aria-label", "파트 고르기");
    dlg.innerHTML = `<form method="dialog" class="jc-pick__box">
      <header class="jc-pick__head"><h2>파트 고르기</h2><p>내 사이즈로 뜨는 쪽만 골라 주세요. 고른 쪽만 파트 그림과 도안 전체 진행률에 들어가요.</p></header>
      <div class="jc-pick__grid">${Array.from({ length: o.pages }, (_, i) => `<button type="button" class="jc-pick__pg" data-pg="${i + 1}" aria-pressed="${cur.has(i + 1)}"><span class="jc-pick__img"></span><span class="jc-pick__no">${i + 1}쪽</span><span class="jc-part__ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span></button>`).join("")}</div>
      <footer class="jc-pick__foot"><button type="button" class="jc-btn jc-btn--ghost" data-auto>자동으로</button><span data-n></span><button type="button" class="jc-btn jc-btn--ghost" data-cancel>취소</button><button type="submit" class="jc-btn jc-btn--primary" data-save>저장</button></footer></form>`;
    document.body.append(dlg);
    const count = () => { dlg.querySelector("[data-n]").textContent = `${cur.size}쪽 골랐어요`; };
    let alive = true;
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.pg) { const i = Number(b.dataset.pg); cur.has(i) ? cur.delete(i) : cur.add(i); b.setAttribute("aria-pressed", String(cur.has(i))); count(); }
      else if ("cancel" in b.dataset) dlg.close("");
      else if ("auto" in b.dataset) { try { localStorage.removeItem(PKEY(o.partsKey)); } catch (e2) {} dlg.close("auto"); }
      else if ("save" in b.dataset) { e.preventDefault(); try { localStorage.setItem(PKEY(o.partsKey), JSON.stringify([...cur].sort((x, y) => x - y))); } catch (e2) {} dlg.close("save"); }
    });
    dlg.addEventListener("close", () => { alive = false; const r = dlg.returnValue; dlg.remove(); if (r) done?.(); });
    count(); dlg.showModal();
    (async () => {
      for (let i = 1; i <= o.pages && alive; i++) {
        try { const url = await thumbOf(o, i); if (alive) dlg.querySelector(`[data-pg="${i}"] .jc-pick__img`).style.backgroundImage = `url("${url}")`; } catch (e) {}
      }
    })();
  }
  function partStrip(o) {
    const el = document.createElement("div");
    el.className = "jc jc-parts"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "파트 — 끝까지 뜨면 불이 켜져요");
    const tag = o.tag || "span";
    o.pages = Math.max(1, o.pages | 0);
    let alive = true, list = [], built = null; // null: 처음 한 번은 꼭 그림(파트가 없어도 「파트 고르기」 단추)
    const slot = (at) => el.querySelector(`[data-part="${at}"]`);
    function build() {
      list = partList(o);
      const sig = list.join(",");
      if (sig === built) return;
      built = sig;
      el.innerHTML = (o.ring ? `<span class="jc-parts__all" data-parts-all role="img"><i></i><b>0%</b><small>도안 전체</small></span>` : "")
        + list.map((i) => `<${tag}${tag === "button" ? ' type="button"' : ""} class="jc-part" data-part="${i}"><span class="jc-part__img"></span><span class="jc-part__no">${i}</span><span class="jc-part__ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span></${tag}>`).join("")
        + (o.partsKey ? `<button type="button" class="jc-parts__pick" data-pick-parts aria-label="파트 고르기 — 내 사이즈 쪽만" title="파트 고르기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M4 12h7M4 17h10M17 5v6M14 8h6"/></svg>${list.length ? "" : "<span>파트 고르기</span>"}</button>` : "");
      const mine = sig;
      (async () => { // 그림은 한 장씩 차례로 (아이패드 메모리)
        for (const i of list) {
          if (!alive || built !== mine) return;
          try { const url = await thumbOf(o, i); if (alive && built === mine) slot(i).querySelector(".jc-part__img").style.backgroundImage = `url("${url}")`; } catch (e) {}
        }
      })();
    }
    el.addEventListener("click", (e) => {
      if (!e.target.closest("[data-pick-parts]")) return;
      e.stopPropagation();
      pickParts(o, () => { paint(); o.onPick?.(); });
    });
    function paint(at = o.at) {
      o.at = at; build();
      let won = 0;
      for (const i of list) {
        const s = slot(i), on = cleared(o.keyOf(i)).length > 0; won += on;
        s.classList.toggle("is-won", on); s.classList.toggle("is-now", i === at);
        s.setAttribute("aria-label", `${i}쪽 파트${on ? " 완성" : " 아직"}${i === at ? " · 지금 보는 쪽" : ""}`);
      }
      const n = list.length;
      el.dataset.partsWon = String(won); el.title = n ? `파트 ${n}개 중 ${won}개 완성` : "파트를 골라 주세요";
      // 도안 전체 진행률(사용자 2026-12-13 「하나는 도안 전체 진행도」): 파트인 쪽마다 진행 비율의 평균 — 저장하지 않고 계산
      let sum = 0; for (const i of list) sum += partDone(o.keyOf(i));
      const pct = n ? Math.round((sum / n) * 100) : 0, all = el.querySelector("[data-parts-all]");
      if (all) {
        all.style.setProperty("--p", String(pct / 100)); all.querySelector("b").textContent = `${pct}%`;
        all.classList.toggle("is-done", n > 0 && won === n);
        all.setAttribute("aria-label", `도안 전체 진행률 ${pct}%, 파트 ${n}개 중 ${won}개 완성`);
      }
      return { pct, won, n };
    }
    function light(at) { const s = slot(at); if (!s) return; paint(); s.classList.remove("is-lit"); void s.offsetWidth; s.classList.add("is-lit"); }
    paint();
    return { el, paint, light, stop() { alive = false; } };
  }

  JJ.knitCount = { open, openFile, cleared, partStrip, _test: { detect, profile, lagOf, lines, merge, snap, edge, cellAt, cellColors, cluster, runsOf, colorName } };
})();
