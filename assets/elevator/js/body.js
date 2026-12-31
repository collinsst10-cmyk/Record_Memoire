/**
 * 심야 승강기 — 사람 그리기. 그림 한 장을 다섯 조각(몸 · 다리 둘 · 팔 둘)으로 나눠 WALK 의 관절 자리에 세모로 붙임
 * 걸음 방법이 바뀌면 이 파일의 cut · mesh 만 갈아 끼우면 됨(길 · 발소리는 game.js 가 WALK.path · WALK.stride 로 계산)
 */
window.EV = window.EV || {};
EV.body = (function () {
  /* 조각 나누는 자리(캐릭터팀 3, elevator/motion/src/cut.json): c 가운데 · neck 목 · hem 윗옷 끝 · arm 팔 안쪽 선 · bag 손에 든 물건 · fix 몸에 붙은 물건. skirt 긴 치마라 다리를 나누지 않음. 키에 대한 비율 */
  const CUT = { nun: { c: .498, neck: .831, hem: .01, arm: 9, skirt: 1 }, "nun-p": { c: .498, neck: .831, hem: .01, arm: 9, skirt: 1 }, carry: { c: .495, neck: .8, hem: .46, arm: 9, whole: true }, hat: { c: .5, neck: .835, hem: .322, arm: .076, hide: 1 }, "hat-x": { c: .5, neck: .76, hem: .365, arm: .118, hide: 1, bag: { side: 0, x: .118, z: .255 } }, "hat-d": { c: .5, neck: .76, hem: .365, arm: .118, hide: 1, bag: { side: 0, x: .118, z: .255 } }, tall: { c: .498, neck: .845, hem: .458, arm: .099, hide: 1 }, gasp: { c: .5, neck: .77, hem: .44, arm: .106, hide: 1 }, parcel: { c: .508, neck: .82, hem: .46, arm: 9, headw: .075 }, arm: { c: .42, neck: .84, hem: .455, arm: .103, headw: .07, bag: { side: 1, x: .1, z: .13 } }, case: { c: .333, neck: .84, hem: .49, arm: .102, bag: { side: 1, x: .105, z: .01 }, drag: 1 }, dart: { c: .478, neck: .845, hem: .43, arm: .1, hide: 1 }, "miss-w": { c: .5, neck: .83, hem: .268, arm: .1, hide: 1 }, blink: { c: .5, neck: .845, hem: .457, arm: .108, hide: 1 }, mask: { c: .534, neck: .85, hem: .475, arm: .1, low: .138, lowSide: -1, hide: 1 }, rope: { c: .494, neck: .9, hem: .43, arm: .152, low: .193, headw: .075, jaw: { z: .805, w: .068 }, bag: { side: 0, x: .195, z: .07 }, drag: -1 }, sliver: { c: .5, neck: .803, jaw: { z: .745, w: .034 }, hem: .15, arm: 9, hide: 1 }, "park": {c: 0.438, neck: 0.845, hem: 0.45, arm: 0.1, jaw: {z: 0.833, w: 0.03}, bag: {x: 0.07, z: 0.21}}, "granny": {c: 0.414, neck: 0.852, hem: 0.465, arm: 0.106, jaw: {z: 0.834, w: 0.034}, bag: {x: 0.08, z: 0.2}}, "guard": {c: 0.49, neck: 0.845, hem: 0.48, arm: 0.1, bag: {x: 0.098, z: 0.32}}, "doyun": {c: 0.456, neck: 0.845, hem: 0.455, arm: 0.103, fix: {x: 0.15}}, "hood": {c: 0.425, neck: 0.844, hem: 0.48, arm: 0.104, bag: {x: 0.06, z: 0.2}}, "walker": {c: 0.496, neck: 0.85, hem: 0.31, arm: 0.11}, "granny-b": {c: 0.571, neck: 0.846, hem: 0.465, arm: 0.106, bag: {x: 0.101, z: 0.2, side: -1}}, "park-b": {c: 0.557, neck: 0.844, hem: 0.45, arm: 0.1, bag: {x: 0.07, z: 0.21, side: -1}}, "doyun-b": {c: 0.499, neck: 0.905, hem: 0.455, arm: 0.103}, "hood-b": {c: 0.569, neck: 0.838, hem: 0.48, arm: 0.104, bag: {x: 0.06, z: 0.2, side: -1}}, "guard-b": {c: 0.504, neck: 0.841, hem: 0.48, arm: 0.1, bag: {x: 0.098, z: 0.32, side: -1}}, "walker-b": {c: 0.497, neck: 0.861, hem: 0.31, arm: 0.11}, "jogger": {"c": 0.528, "neck": 0.839, "hem": 0.475, "arm": 0.105, "hide": 1}, "jogger-b": {"c": 0.498, "neck": 0.85, "hem": 0.475, "arm": 0.105}, "cello": {"c": 0.434, "neck": 0.827, "hem": 0.325, "arm": 0.1, "fix": {"x": 0.152}}, "cello-b": {"c": 0.5, "neck": 0.822, "hem": 0.325, "arm": 0.105}, "nurse": {"c": 0.504, "neck": 0.838, "hem": 0.455, "arm": 0.105}, "nurse-b": {"c": 0.502, "neck": 0.835, "hem": 0.455, "arm": 0.105}, "grandpa": {"c": 0.531, "neck": 0.838, "hem": 0.395, "arm": 0.1, "bag": {"side": -1, "x": 0.115, "z": 0.005}}, "grandpa-b": {"c": 0.465, "neck": 0.842, "hem": 0.395, "arm": 0.1, "bag": {"side": 1, "x": 0.115, "z": 0.005}}, "mover": {"c": 0.5, "neck": 0.84, "hem": 0.46, "arm": 9}, "mover-b": {"c": 0.506, "neck": 0.852, "hem": 0.46, "arm": 9}, "jogger-x": {"c": 0.518, "neck": 0.839, "hem": 0.475, "arm": 0.105, "bag": {"side": 0, "x": 0.12, "z": 0.185}}, "cello-x": {"c": 0.497, "neck": 0.905, "hem": 0.32, "arm": 0.158, "jaw": {"z": 0.842, "w": 0.042}}, "hood-x": {"c": 0.425, "neck": 0.844, "hem": 0.48, "arm": 0.104, "bag": {"x": 0.06, "z": 0.2}}, "guard-x": {"c": 0.49, "neck": 0.845, "hem": 0.48, "arm": 0.1, "bag": {"x": 0.098, "z": 0.32}}, "coats": {"c": 0.493, "neck": 0.867, "hem": 0.365, "arm": 0.1}, "door-man": {"c": 0.498, "neck": 0.905, "hem": 0.185, "arm": 9, "hide": 1}, "grin-calm": {"c": 0.492, "neck": 0.848, "hem": 0.5, "arm": 0.095, "jaw": {"z": 0.838, "w": 0.03}}, "grin-wide": {"c": 0.492, "neck": 0.848, "hem": 0.5, "arm": 0.095, "jaw": {"z": 0.838, "w": 0.03}}, back: { c: .494, neck: .85, hem: .32, arm: .12 } };
  const ALIAS = { "park-x": "park", "granny-b": "granny" }, H = 420, parts = {}, MAX = 900, buf = new Float32Array(MAX * 8); let n = 0;
  /** 그림 → 조각 다섯을 옆으로 붙인 한 장(ImageData). 나눌 자리를 모르는 그림이면 null */
  function cut(who, img) {
    const nm = who.replace(/-[zf]$/, ""), rig = EV.RIG[nm] ? nm : ALIAS[nm] || nm.replace(/-.*$/, ""), c = CUT[rig], r = EV.RIG[rig]; if (!c || !r) return null;
    const S = WALK.cut(img, Object.assign({}, c, { c: r.c, neck: r.neck }), H); if (c.legs && parts[c.legs]) S.leg = parts[c.legs].leg.map((l) => l.slice());          // 윗몸만 있는 그림(js/fold.js)은 다른 그림의 다리로 걸음
    const list = [S.body, ...S.leg, ...S.arm], w = S.w, d = new Uint8ClampedArray(w * 5 * H * 4);
    list.forEach((p, i) => { for (let y = 0; y < H; y++) d.set(p.subarray(y * w * 4, (y + 1) * w * 4), (y * w * 5 + i * w) * 4); });
    parts[who] = Object.assign(S, { idx: new Map(list.map((p, i) => [p, i])) }); return new ImageData(d, w * 5, H);
  }
  const has = (who) => !!parts[who];
  const put = (x, z, u, v, k, sh, g) => { buf.set([x, z, u, v, k, sh, g, 0], n * 8); n++; };
  const quad = (a, b, c, d) => { if (n + 6 > MAX) return; put(...a); put(...b); put(...c); put(...b); put(...d); put(...c); };
  /** 옆으로 돈 몸의 너비. 몸에 두께가 있어 종이처럼 얇아지지 않음 */
  const wide = (y) => y ? Math.hypot(Math.cos(y), .62 * Math.sin(y)) : 1;
  /** 세모들. 꼭짓점마다 [x m, z m, u, v, 원근 k, 밝기, 그림 속 높이]. K(앞으로 나온 거리) → k */
  /** 팔 조각에서 손의 가운데(몸 가운데에서 몇 점). 목줄을 쥐는 자리 */
  const palms = new Map(), palm = (src, w, z) => { if (palms.has(src)) return palms.get(src); const y = Math.round((1 - z) * H); let a = 1e9, b = -1; for (let x = 0; x < w; x++) if (src[(y * w + x) * 4 + 3]) { a = Math.min(a, x); b = Math.max(b, x); } const c = b < 0 ? 0 : (a + b) / 2 - parts.walker.c; palms.set(src, c); return c; };
  function mesh(f, X, K) {
    if ((CUT[f.rig] || {}).whole) f = Object.assign({}, f, { neck: 0, tilt: 0, run: 0, crouch: 0, armF: 0, noArm: false });          // whole: 업은 사람처럼 목에서 나눌 수 없는 몸은 통째로 움직임(캐릭터팀 6)
    const hold = [], S = parts[f.who], h = f.h, q = h / H, w = S.w, Y = f.yaw || 0, sy = Math.sin(Y), cy = Math.cos(Y), t = (f.turn == null ? 1 : f.turn) * wide(Y), th = (f.turn == null ? 1 : f.turn) * wide(Y * .75); n = 0;          // yaw: 몸이 옆(+x)으로 돈 각도. 팔다리의 앞뒤 움직임이 그만큼 옆으로 보임
    const u = (i, x) => (i * w + Math.max(1, Math.min(w - 1, x))) / (w * 5), xl = -S.c * q, xr = (w - S.c) * q;
    const out = {
      limb(src, pts) { const i = S.idx.get(src), sw = sy * (i > 2 ? .5 : 1); if (i > 2 && f.pet) { const a = pts[2], b = pts[3], e = .55, m = (k) => a[k] + (b[k] - a[k]) * e; hold[i - 3] = [X + (m(3) + L * m(0) + palm(src, w, m(0)) * q) * t + m(2) * sw, m(1), m(2) * cy]; } for (let j = 0; j < pts.length - 1; j++) { const [A, B] = [pts[j], pts[j + 1]], v = (p, x, ux) => [X + (p[3] + L * p[0] + x) * t + p[2] * sw, p[1], u(i, ux), 1 - p[0], K(p[2] * cy), p[4], p[0]]; quad(v(A, xl, 0), v(A, xr, w), v(B, xl, 0), v(B, xr, w)); } },
      torso(at, o) {
        const k0 = K(o.f), ct = Math.cos(o.tl), st = Math.sin(o.tl), J = WALK.J, sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
        const v = (z, x, head, sd) => { const k = o.pitch ? K(o.f + o.pitch * Math.max(0, z - J.hip) * h) : k0, wd = head ? 1 : 1 + sd * o.yaw * sm((z - J.hip) / (J.sh - J.hip)), e = x * wd, [ox, r, d] = at(head ? Math.max(z, o.nk + 1e-4) : z); let ax = e + ox, az = z * h + d + r * e; if (head && (o.tl || o.neck)) { const a = ax - o.dx, b = az - o.pz; ax = a * ct + b * st + o.dx; az = b * ct - a * st + o.pz + o.neck; }
          return [X + (ax + o.lean) * (head ? th : t) + (x ? 0 : sy * .035 * h), az, u(0, x / q + S.c), 1 - z, k, (head ? 1 : 1 + sd * o.yaw * 1.6) * (x * sy < 0 ? 1 - .4 * Math.abs(sy) : 1), z]; };          // 돌면 앞섶과 얼굴이 가는 쪽으로 쏠리고 뒤쪽 반은 어두움
        const rows = [S.r.hem - .01]; for (let z = Math.ceil(S.r.hem / .035) * .035; z < o.nk - .01; z += .035) rows.push(z); rows.push(o.nk);
        const strip = (a, b, head) => { for (const [x0, x1, sd] of [[xl, 0, 1], [0, xr, -1]]) quad(v(b, x0, head, sd), v(b, x1, head, sd), v(a, x0, head, sd), v(a, x1, head, sd)); };
        for (let i = 0; i < rows.length - 1; i++) strip(rows[i], rows[i + 1], false); const jw = S.r.jaw; if (jw && (o.tl || o.neck)) { const a = jw.w * h; quad(v(o.nk + 1e-4, -a, true, 1), v(o.nk + 1e-4, a, true, -1), v(jw.z, -a, true, 1), v(jw.z, a, true, -1)); }          // 턱이 목 선보다 아래까지 오는 얼굴은 턱도 고개를 따라감
        if (o.neck > .02) { const a = .036 * h, b = jw ? jw.z : o.nk, p = v(o.nk - .012, -a, false, 0), r = v(o.nk - .012, a, false, 0), s = v(b, -a, true, 0), t2 = v(b, a, true, 0); p[5] = r[5] = .62; s[5] = t2[5] = .45; quad(s, t2, p, r); }          // 늘어난 목
        if (S.r.headw) { const a = S.r.headw * h, e = o.nk - .003; for (const [x0, x1, sd] of [[xl, -a, 1], [a, xr, -1]]) quad(v(1, x0, false, sd), v(1, x1, false, sd), v(e, x0, false, sd), v(e, x1, false, sd)); quad(v(1, -a, true, 1), v(1, a, true, -1), v(e, -a, true, 1), v(e, a, true, -1)); } else          // 어깨가 머리만큼 높은 몸은 가운데만 머리
        strip(o.nk + 1e-4, 1, true);
      },
    }, L = f.lean || 0;
    const y = f.style || {}; WALK.draw(null, S, { x: 0, y: 0, h, ph: f.ph || 0, amp: f.amp == null ? (f.step == null ? 1 : f.step) : f.amp, run: f.run || 0, fast: f.fast || 0, crouch: f.crouch || 0, armF: f.armF || 0, noArm: f.noArm, breath: f.breath || 0, lean: L, pitch: f.pitch || 0, tilt: -(f.tilt || 0), neck: f.neck || 0, ...y }, { E: 1.9, EH: 1.5, S: 1, CX: 0, CY: 0, out });
    /* 유리에 댄 팔(화면팀 5): 위팔은 몸에 남아 있고, 그림의 아래팔을 팔꿈치에서 접어 올려 손목 자리(f.palms, EV.fx.hands 가 정함)에 이음. 손은 stage.js 가 그 위에 그림 */
    if (f.palms) f.palms.forEach((p, s) => {
      const src = S.arm[s], i = S.idx.get(src), at = (z) => { const y = Math.round((1 - z) * H); let a = 1e9, b = -1; for (let x = 0; x < w; x++) if (src[(y * w + x) * 4 + 3]) { a = Math.min(a, x); b = Math.max(b, x + 1); } return b < 0 ? null : [a, b]; };
      const A = S["fold" + s] = S["fold" + s] || [at(.615) || at(.6), at(.5) || at(.52)], [e, r] = A; if (!e || !r) return; const ze = .632, zw = p.z / h, z1 = Math.max(.49, .6 - Math.max(.05, (zw - ze) * 1.25)), c0 = ((e[0] + e[1]) / 2 - S.c) * q, wd = (e[1] - e[0]) / 2 * q, wr = (r[1] - r[0]) / 2 * q;
      const v = (x, z, m, tz, k, sh) => [X + (x + L * .63) * t, z, u(i, m), 1 - tz, k, sh, .7], k0 = K(.02), k1 = K(p.f), dx = p.x - c0, dz = p.z - ze * h, dl = Math.hypot(dx, dz) || 1, row = (c, half, z, m, tz, k, sh, n = 0) => { const a = n * dx / dl, b = 1 - n + n * Math.max(.2, dz / dl); return [v(c - half * b, z + half * a, m[0] + .5, tz, k, sh), v(c + half * b, z - half * a, m[1] - .5, tz, k, sh)]; };          // 팔이 기울면 굵기도 그 방향에 맞춤
      const R = [row(c0, wd * .55, (ze - .03) * h, e, .625, k0, .72), row(c0, wd * .98, (ze - .012) * h, e, .612, k0, .9), row(c0, wd, ze * h, e, .6, k0, 1, .6), row(p.x, wr * 1.04, p.z, r, z1, k1, 1.08, 1)];
      for (let j = 0; j < 3; j++) quad(R[j + 1][0], R[j + 1][1], R[j][0], R[j][1]);
    });
    return { data: buf.subarray(0, n * 8), n, hold };
  }
  CUT.shade = CUT["grin-calm"];          // 같은 몸, 얼굴만 어둠(js/red.js)
  return { cut, has, mesh, wide, CUT };
})();
