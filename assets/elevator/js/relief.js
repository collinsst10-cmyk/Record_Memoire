/* 심야 승강기 — 종이처럼 보이지 않게(캐릭터팀 3, 콜린스 「귀신들이 너무 종이 쪼가리 같은데」 2026-12-31). 모든 사람 · 괴물이 stage.js 의 figure 에서 저절로 씀
   map: 그림 한 장에서 불룩함(면이 보는 방향)을 만듦. 팔 · 다리 · 몸통이 따로 나뉜 그림(b:이름)이면 저마다 둥글어짐
   light: 서 있는 자리에서 등 다섯과 승강기 불이 어느 쪽에서 오는지. 등 밑을 지나가면 앞이 밝다가 뒤로 넘어가 역광이 되고, 한쪽은 늘 그늘
   f.litSide 로 그늘지는 쪽을 정할 수 있음(1 이면 화면 왼쪽이 밝음, -1 오른쪽) · f.noLit = true 면 이 빛을 끔 */
EV.relief = (function () {
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
  const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
  /** src: Image | canvas | ImageData, tall: 한 사람의 키(그림 점). 반 크기의 ImageData: r g = 옆 · 위 기울기, b = 가장자리에서 떨어진 정도 */
  function map(src, tall) {
    const W = src.width, H = src.height, w = W >> 1, h = H >> 1; let im = src;
    if (src instanceof ImageData) { const k = document.createElement("canvas"); k.width = W; k.height = H; k.getContext("2d").putImageData(src, 0, 0); im = k; }
    c.width = w; c.height = h; g.imageSmoothingQuality = "medium"; g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, N = w * h, R = (tall || H) * .5 * .062, D = new Float32Array(N), L = new Float32Array(N), T = new Float32Array(N), out = new ImageData(w, h), o = out.data;
    for (let i = 0; i < N; i++) { D[i] = d[i * 4 + 3] > 120 ? 1e3 : 0; L[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; }
    for (let y = 0; y < h; y++) for (let x = 0, i = y * w; x < w; x++, i++) if (D[i]) D[i] = Math.min(D[i], x ? D[i - 1] + 1 : 1, y ? D[i - w] + 1.5 : 1.5, x && y ? D[i - w - 1] + 1.8 : 9, y && x < w - 1 ? D[i - w + 1] + 1.8 : 9);          // 위아래로 잘린 자리는 덜 둥글게(1.5)
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1, i = y * w + x; x >= 0; x--, i--) if (D[i]) D[i] = Math.min(D[i], x < w - 1 ? D[i + 1] + 1 : 1, y < h - 1 ? D[i + w] + 1.5 : 1.5, y < h - 1 && x < w - 1 ? D[i + w + 1] + 1.8 : 9, y < h - 1 && x ? D[i + w - 1] + 1.8 : 9);
    const box = (A, r) => { for (const [st, n, ln, lm] of [[1, w, w, h], [w, h, 1, w]]) { for (let j = 0; j < lm; j++) { let s = 0; const b = j * ln; for (let i = -r; i < n; i++) { if (i + r < n) s += A[b + (i + r) * st]; if (i - r - 1 >= 0) s -= A[b + (i - r - 1) * st]; if (i >= 0) T[b + i * st] = s / (2 * r + 1); } } A.set(T); } };
    const Z = new Float32Array(N); for (let i = 0; i < N; i++) { const e = 1 - Math.min(1, D[i] / R); Z[i] = D[i] ? R * Math.sqrt(1 - e * e) : 0; } box(Z, 2); box(Z, 1);
    const M = L.slice(); box(M, 3); for (let i = 0; i < N; i++) Z[i] += D[i] > 2 ? cl((L[i] - M[i]) * 6, -.8, .8) : 0;          // 주름 · 눈구멍 · 콧등은 그림의 밝고 어두움에서
    for (let y = 0; y < h; y++) for (let x = 0, i = y * w; x < w; x++, i++) { const x0 = x ? i - 1 : i, x1 = x < w - 1 ? i + 1 : i, y0 = y ? i - w : i, y1 = y < h - 1 ? i + w : i, nx = (Z[x0] - Z[x1]) * .55, ny = (Z[y1] - Z[y0]) * .55, q = 1 / Math.sqrt(1 + nx * nx + ny * ny); o[i * 4] = 127.5 + 127 * nx * q; o[i * 4 + 1] = 127.5 + 127 * ny * q; o[i * 4 + 2] = 255 * Math.min(1, D[i] / R); o[i * 4 + 3] = 255; }
    return out;
  }
  /** X 옆 자리(m) · y 깊이 → a: 앞에서 오는 빛의 방향 x 세기와 바탕, b: 뒤에서 오는 빛(윤곽) */
  function light(f, X, y, st, LY) {
    const s = f.litSide || (f.door ? f.door.s : 1), A = [0, 0, 0], B = [0, 0, 0]; let T = .02;
    for (let i = 0; i < 5; i++) { const dy = y - LY[i], I = st.light[i] / (1 + (dy / 1.7) ** 2); if (I < .004) continue; const n = Math.hypot(dy, 1.35), to = dy > 0 ? A : B; A[1] += I * 1.35 / n * .8; to[2] += I * Math.abs(dy) / n; to[0] += I * -.7 * s; to[1] += to === B ? I * .6 : 0; T += I; }
    const q = (st.gloom ? .85 : .5) * st.cab * ss((3.6 - y) / 2.8); A[0] += q * -.85 * s; A[1] += q * .5; A[2] += q * .72; T += q;          // 문 앞에서는 승강기 불이 위 앞에서
    const k = 1.25 / T, m = f.grim || 0; if (m) { const w = (a, b) => a + (b - a) * m; return { a: [w(A[0] * k, -1.25 * s), w(A[1] * k, .42), w(A[2] * k, .12), w(.07, .02)], b: [B[0] * k * (1 - m), B[1] * k * (1 - m), B[2] * k, 1 + m * (f.of || f.over ? .35 : 1)] }; }
    return { a: [A[0] * k, A[1] * k, A[2] * k, .07], b: [B[0] * k, B[1] * k, B[2] * k, f.noLit ? 0 : 1] };
  }
  /** CLOSE 를 누른 뒤(shut)의 괴물만: .35초에 걸쳐 얼굴 반쪽은 그늘, 가슴 아래는 어둠에 묻힘(f.grim 0~1). 누르기 전에는 시민과 똑같음. 가만히 서 있으면 숨만 쉼. 날마다 부르는 곳은 game.js 의 frame */
  function mood(figs, t, dt, shut) {
    for (const f of figs) { if (!f.kind || f.human || f.noLit) continue; if (shut || f.grim) f.grim = cl((f.grim || 0) + (shut ? dt / .35 : -dt / .2)); if (!f.grim || f.path) continue; f.coded = f.who; if ((f.amp || 0) < .05 && !f.grab) { f.breath = .012 * Math.sin(t * 1.75) * f.grim; f.pitch = (.03 + .022 * Math.sin(t * 1.75 - .6)) * f.grim; } }
  }
  /** 빠를 때 번짐: 바로 앞 장들의 자리를 흐리게 겹침. 2.4 m/s 부터, 뛰면 뚜렷. 돌려주는 값 = [깊이로 뒤로 물린 거리(m), 진하기] 들. f.noSmear = true 면 끔 */
  function smear(f, now) {
    f = f.of || f;
    const dt = now - (f.sm0 == null ? now : f.sm0), v = dt > .001 && dt < .2 ? Math.max(0, (f.smy - f.y) / dt) : dt === 0 ? f.smv || 0 : 0; f.smv = v; f.sm0 = now; f.smy = f.y; const k = ss((v - 2.4) / 3); if (k < .03 || f.noSmear) return [];
    return [[v * .05, .2 * k], [v * .028, .34 * k]];
  }
  /** 셰이더에 끼우는 줄. n(면의 방향)이 정해진 뒤 */
  const GLSL = `float lum=la.w+1.12*max(0.,dot(n,la.xyz))+.55*max(0.,dot(n.xy,lb.xy)-n.z*lb.z*.55)*(1.-n.z);lum=mix(1.,lum,min(1.,lb.w));lum*=mix(1.,.04+.96*smoothstep(.6,.88,g),max(0.,lb.w-1.));`;
  return { map, light, smear, mood, GLSL };
})();
