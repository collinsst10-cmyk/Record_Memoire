/**
 * 심야 승강기 — 사람 그리기. 그림 한 장을 다섯 조각(몸 · 다리 둘 · 팔 둘)으로 나눠 WALK 의 관절 자리에 세모로 붙임
 * 걸음 방법이 바뀌면 이 파일의 cut · mesh 만 갈아 끼우면 됨(길 · 발소리는 game.js 가 WALK.path · WALK.stride 로 계산)
 */
window.EV = window.EV || {};
EV.body = (function () {
  /* 조각 나누는 자리: hem 윗옷 끝 높이 · arm 팔 안쪽 선(키에 대한 비율). c · neck 은 rig.js */
  /* 셋째 값은 손에 든 물건 [어느 쪽 1 오른쪽, 안쪽 선, 아래 끝] — 팔과 함께 흔들리고, 가려진 다리는 반대쪽 다리로 채움 */
  const CUT = { park: [.44, .095, [1, .066, .2]], granny: [.458, .108, [1, .073, .185]], guard: [.483, .094, [1, .088, .31]], doyun: [.46, .101], hood: [.483, .098, [1, .052, .19]], back: [.32, .12], walker: [.335, .108], "granny-b": [.458, .108, [-1, .073, .185]] };
  const ALIAS = { "park-x": "park", "granny-b": "granny" }, H = 420, parts = {}, MAX = 900, buf = new Float32Array(MAX * 8); let n = 0;
  /** 그림 → 조각 다섯을 옆으로 붙인 한 장(ImageData). 나눌 자리를 모르는 그림이면 null */
  function cut(who, img) {
    const rig = EV.RIG[who] ? who : ALIAS[who] || who.replace(/-.*$/, ""), c = CUT[rig], r = EV.RIG[rig]; if (!c || !r) return null;
    const S = WALK.cut(img, { c: r.c, neck: r.neck, hem: c[0], arm: c[1], bag: c[2] }, H), list = [S.body, ...S.leg, ...S.arm], w = S.w, d = new Uint8ClampedArray(w * 5 * H * 4);
    list.forEach((p, i) => { for (let y = 0; y < H; y++) d.set(p.subarray(y * w * 4, (y + 1) * w * 4), (y * w * 5 + i * w) * 4); });
    parts[who] = Object.assign(S, { idx: new Map(list.map((p, i) => [p, i])) }); return new ImageData(d, w * 5, H);
  }
  const has = (who) => !!parts[who];
  const put = (x, z, u, v, k, sh, g) => { buf.set([x, z, u, v, k, sh, g, 0], n * 8); n++; };
  const quad = (a, b, c, d) => { if (n + 6 > MAX) return; put(...a); put(...b); put(...c); put(...b); put(...d); put(...c); };
  /** 세모들. 꼭짓점마다 [x m, z m, u, v, 원근 k, 밝기, 그림 속 높이]. K(앞으로 나온 거리) → k */
  function mesh(f, X, K) {
    const S = parts[f.who], h = f.h, q = h / H, w = S.w, t = f.turn == null ? 1 : f.turn; n = 0;
    const u = (i, x) => (i * w + Math.max(1, Math.min(w - 1, x))) / (w * 5), xl = -S.c * q, xr = (w - S.c) * q;
    const out = {
      limb(src, pts) { const i = S.idx.get(src); for (let j = 0; j < pts.length - 1; j++) { const [A, B] = [pts[j], pts[j + 1]], v = (p, x, ux) => [X + (p[3] + L * p[0] + x) * t, p[1], u(i, ux), 1 - p[0], K(p[2]), p[4], p[0]]; quad(v(A, xl, 0), v(A, xr, w), v(B, xl, 0), v(B, xr, w)); } },
      torso(at, o) {
        const k = K(o.f), ct = Math.cos(o.tl), st = Math.sin(o.tl), J = WALK.J, sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
        const v = (z, x, head, sd) => { const wd = head ? 1 : 1 + sd * o.yaw * sm((z - J.hip) / (J.sh - J.hip)), e = x * wd, [ox, r, d] = at(z); let ax = e + ox, az = z * h + d + r * e; if (head && (o.tl || o.neck)) { const a = ax - o.dx, b = az - o.pz; ax = a * ct + b * st + o.dx; az = b * ct - a * st + o.pz + o.neck; }
          return [X + (ax + o.lean) * t, az, u(0, x / q + S.c), 1 - z, k, head ? 1 : 1 + sd * o.yaw * 1.6, z]; };
        const rows = [S.r.hem - .01]; for (let z = Math.ceil(S.r.hem / .035) * .035; z < o.nk - .01; z += .035) rows.push(z); rows.push(o.nk);
        const strip = (a, b, head) => { for (const [x0, x1, sd] of [[xl, 0, 1], [0, xr, -1]]) quad(v(b, x0, head, sd), v(b, x1, head, sd), v(a, x0, head, sd), v(a, x1, head, sd)); };
        for (let i = 0; i < rows.length - 1; i++) strip(rows[i], rows[i + 1], false); strip(o.nk + 1e-4, 1, true);
      },
    }, L = f.lean || 0;
    const y = f.style || {}; WALK.draw(null, S, { x: 0, y: 0, h, ph: f.ph || 0, amp: f.amp == null ? (f.step == null ? 1 : f.step) : f.amp, run: f.run || 0, fast: f.fast || 0, crouch: f.crouch || 0, armF: f.armF || 0, noArm: f.noArm, breath: f.breath || 0, lean: L, tilt: -(f.tilt || 0), neck: f.neck || 0, ...y }, { E: 1.9, EH: 1.5, S: 1, CX: 0, CY: 0, out });
    return { data: buf.subarray(0, n * 8), n };
  }
  return { cut, has, mesh };
})();
