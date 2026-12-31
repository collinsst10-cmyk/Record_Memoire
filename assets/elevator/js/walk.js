/* 캐릭터팀 3 의 걸음(프로젝트 폴더 elevator/motion/src/walk.js)에 cam.out 과 noArm 만 더함. 새 판이 오면 바꾸고 다시 넣을 것 */
/* 심야 승강기 — 그림 한 장을 팔다리로 나눠 걷고 뛰게 함 (2판: 무게 옮기기 · 골반과 어깨 · 늦게 따라오는 팔과 옷).
   관절을 원근으로 계산하므로 디딘 발이 바닥에 붙음.
   좌표 m: x 옆 · y 문에서 복도 쪽 깊이 · z 높이 · f 카메라 쪽(+). 크기 값은 키에 대한 비율. */
const WALK = (() => {
  const J = { hip: .52, knee: .285, ank: .055, sh: .8, elb: .625, wri: .475, tip: .4 };
  const STRIDE = 1.25, STANCE = .62, TW = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
  const stride = (run, fast = 0) => mix(mix(STRIDE, 1.6, fast), 2.3, run);   // 걸음 값 ph 는 (나아간 길이 / stride) 로 키움
  /* 그림을 다섯 조각으로 나눔. r: {c 몸 가운데(너비 비율), neck 목, hem 윗옷 끝 높이, arm 팔 안쪽 선} */
  function cut(img, r, H) {
    const s = H / img.height, w = Math.round(img.width * s), c = r.c * w, k = document.createElement("canvas"); k.width = w; k.height = H;
    const g = k.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, w, H);
    const src = g.getImageData(0, 0, w, H).data, mk = fn => {
      const o = new Uint8ClampedArray(src); for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4 + 3; o[i] = o[i] >= 110 && fn((x + .5 - c) / H, 1 - (y + .5) / H) ? 255 : 0; } return o; };
    const lo = x => r.low && !(r.lowSide * x < 0) ? r.low : 0, both = r.bag && r.bag.side === 0, fix = x => r.fix && x * (r.fix.side || 1) > r.fix.x, bag = (x, z) => r.bag && (both ? Math.abs(x) : x * (r.bag.side || 1)) > r.bag.x && z > r.bag.z && z <= J.tip + .02, isArm = (x, z) => !fix(x) && !(r.up && x * r.up > 0) && Math.abs(x) > (lo(x) && z < .5 ? r.low : r.arm + (z < .45 ? .014 : 0)) && z > J.tip - .008 && z < J.sh, low = (x, z) => isArm(x, z) && z < J.elb + .02;
    const out = { w, H, c, r, body: mk((x, z) => z > r.hem && !low(x, z) && !(both && bag(x, z))), leg: [-1, 1].map(q => mk((x, z) => !r.skirt && x * q >= 0 && z < J.hip + .01 && !bag(x, z) && !(Math.abs(x) > (lo(x) || r.arm - .014) && z > J.tip - .03))), arm: [-1, 1].map(q => mk((x, z) => x * q > 0 && (isArm(x, z) || bag(x, z)))) };
    // 문짝 · 이불처럼 다리를 통째로 가린 것은 다리에서 빼고, 그 위는 바로 아래 줄로 이어 채움
    if (r.hide) for (const L of out.leg) { const y0 = Math.min(H - 1, Math.ceil((1 - r.hem + .02) * H)); for (let y = 0; y < y0; y++) { const on = 1 - (y + .5) / H < J.hip + .01; for (let x = 0; x < w * 4; x++) L[y * w * 4 + x] = on ? L[y0 * w * 4 + x] : 0; } }
    // 가방에 가려 비는 다리는 반대쪽 다리를 뒤집어 채움
    if (r.bag && !both) { const a = r.bag.side === -1 ? 0 : 1, to = out.leg[a], fr = out.leg[1 - a]; for (let y = 0; y < H; y++) { const z = 1 - (y + .5) / H; if (z < r.bag.z - .01 || z > J.hip) continue; for (let x = 0; x < w; x++) { const m = Math.round(2 * c - x - 1), i = (y * w + x) * 4, k = (y * w + m) * 4; if ((x + .5 - c) * (a ? 1 : -1) > 0 && m >= 0 && m < w && !to[i + 3] && fr[k + 3]) for (let q = 0; q < 4; q++) to[i + q] = fr[k + q]; } } }
    return out;
  }
  /* 발 하나의 자리(걷는 방향 기준): p 0~1, 0 = 발꿈치가 닿는 순간 */
  function foot(p, amp, run = 0, fast = 0) {
    const S = mix(STANCE, .36, run), L = stride(run, fast) * S * amp; p = ((p % 1) + 1) % 1;
    if (p < S) { const q = p / S, up = cl((q - .58) / .42); return { f: L * (.5 - q), z: .1 * up * up * amp, toe: .055 * cl(1 - q * 6) * amp, sw: 0 }; }
    const q = (p - S) / (1 - S), e = q * q * (3 - 2 * q) * .75 + q * .25;            // 뜬 발은 뒤에서 채이듯 빨리 나와 앞에서 잠깐 뻗음
    return { f: L * (e - .5), z: (.1 * (1 - q) ** 2 + mix(.12, .34, run) * Math.sin(Math.PI * q ** .8)) * amp, toe: (.085 * Math.sin(Math.PI * Math.min(1, q * 1.05)) * (q < .95 ? 1 : 0) + .055 * q ** 4) * amp, sw: Math.sin(Math.PI * q) };
  }
  const buf = document.createElement("canvas"), bg = buf.getContext("2d", { willReadFrequently: true });
  /* o: x y h ph(걸음) dir(+1 다가옴 -1 멀어짐) face(+1 앞모습 -1 뒷모습) amp 걷는 크기 run 뛰기 arms 팔 bob 출렁임 sway 좌우 tilt 고개 lean 기울기 neck 목 늘이기 head 머리가 몸을 따르는 정도 sag 한쪽으로 처진 어깨(라디안) limp 절뚝임 0~1(화면 오른쪽 다리를 뒤에 두고 끎, 그 발로 디딜 때 몸이 내려앉고 어깨가 처짐) pitch 윗몸이 카메라 쪽으로 넘어온 정도(높이 1 에 앞으로 m) · armD 팔이 다리와 어긋난 정도(걸음 비율) */
  function draw(g, S, o, cam) {
    const h = o.h, amp = o.amp ?? 1, lp = o.limp || 0, arms = S.r.arm > 1 ? 0 : o.arms ?? 1, run = o.run || 0, fast = o.fast || 0, face = o.face ?? 1, dir = o.dir ?? 1, ph = o.ph || 0, sc = h / 1.7;
    const G = cam.out, W = G ? 0 : g.canvas.width, HH = G ? 0 : g.canvas.height; if (!G && (buf.width !== W || buf.height !== HH)) { buf.width = W; buf.height = HH; }   // G: 점을 직접 찍지 않고 조각 자리만 받아 감(js/body.js 가 WebGL 로 그림)
    const out = G ? null : bg.createImageData(W, HH), D = out && out.data;
    // 걸음마다 아주 조금씩 다르게(시계 같은 느낌을 없앰)
    const n = Math.floor(ph * 2), rnd = k => { const v = Math.sin((n + k) * 12.9898) * 43758.5453; return v - Math.floor(v) - .5; }, u = sm(ph * 2 - n), vary = 1 + .14 * mix(rnd(0), rnd(1), u) * amp;
    const c = (d, m = 1) => Math.cos(TW * m * (ph - d)), s = (d, m = 1) => Math.sin(TW * m * (ph - d));
    const bobK = (o.bob ?? 1) * amp * sc * (1 + run * 1.4), swK = 1.35 * (o.sway ?? 1) * amp * sc * (1 - run * .5) * vary;
    // 발이 닿은 바로 뒤에 가장 낮고, 디딘 다리 위로 넘어갈 때 가장 높음
    const drop = (-.027 - .017 * c(.055, 2) - .004 * s(.055, 4)) * bobK - (o.crouch || 0) * sc - lp * sc * amp * (.012 + .05 * cl(-Math.sin(TW * (ph + .02)))), br = (o.breath || 0) * sc;
    const hipX = -s(.06) * -.03 * swK, chX = s(.1) * .021 * swK, hdX = s(.14) * .011 * swK, clo = s(.21) * .012 * swK;     // 골반 → 가슴 → 머리 → 옷자락 차례로 늦음
    const sgn = 1;   // ph 0~.5 는 화면 왼쪽 발(-x)로 디딤
    const HX = -hipX * sgn, CX_ = -chX * sgn, DX = -hdX * sgn, KX = -clo * sgn;
    const hipR = -s(.05) * .05 * swK, chR = s(.1) * .04 * swK + (o.sag || 0) + lp * (.13 + .07 * cl(-Math.sin(TW * ph)) * amp), hdR = s(.16) * .012 * swK;   // 기울기: 뜬 다리 쪽 골반이 내려가고 어깨는 반대로
    const pel = c(.0) * .035 * amp * dir * sc, yaw = c(.05) * .055 * amp * arms * dir;      // 골반 · 어깨가 앞뒤로 돎
    const P = (f, z) => { const k = cam.E / (cam.E + o.y - f); return [cam.CY - ((z - cam.EH) * k + cam.EH) * cam.S, k]; };
    const px = (x, y, src, i, l) => { const q = (y * W + x) * 4; D[q] = src[i] * l; D[q + 1] = src[i + 1] * l; D[q + 2] = src[i + 2] * l; D[q + 3] = 255; };
    /* pts: [그림 높이 비율, 높이 m, 앞뒤 m, 옆 m, 밝기] */
    function limb(src, pts) {
      if (G) return G.limb(src, pts);
      for (let i = 0; i < pts.length - 1; i++) {
        const A = pts[i], B = pts[i + 1], [ya, ka] = P(A[2], A[1]), [yb, kb] = P(B[2], B[1]);
        for (let y = Math.max(0, Math.round(ya)); y < Math.min(HH, Math.round(yb)); y++) {
          const t = cl((y + .5 - ya) / (yb - ya)), k = mix(ka, kb, t), z = mix(A[0], B[0], t), sy = cl(Math.floor((1 - z) * S.H), 0, S.H - 1), q = h / S.H * k * cam.S, X = cam.CX + (o.x + mix(A[3], B[3], t) + (o.lean || 0) * z) * k * cam.S, l = mix(A[4], B[4], t);
          for (let x = Math.max(0, Math.floor(X - S.c * q)), e = Math.min(W, X + (S.w - S.c) * q); x < e; x++) { const sx = Math.floor((x + .5 - X) / q + S.c); if (sx < 0 || sx >= S.w) continue; const j = (sy * S.w + sx) * 4; if (src[j + 3]) px(x, y, src, j, l); }
        }
      }
    }
    const L1 = (J.hip - J.knee) * h, L2 = (J.knee - J.ank) * h, legs = [0, 1].map(i => {
      const side = i ? 1 : -1, F0 = foot(ph + (i ? .5 : 0), amp, run, fast), F = lp && i ? { ...F0, f: F0.f - .17 * lp * amp * sc, z: F0.z * (1 - .82 * lp), toe: F0.toe * (1 - .5 * lp) + .035 * lp * F0.sw * amp } : F0, f = F.f * dir, az = J.ank * h + F.z * sc, hf = (i ? -1 : 1) * pel, hz = J.hip * h + drop + hipR * side * .09 * h * 6 * .5;
      const dx = f - hf, dz = hz - az, d = Math.min(Math.hypot(dx, dz), (L1 + L2) * .997), a = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)) * face, b = Math.atan2(dx, dz) + a, kf = hf + Math.sin(b) * L1, kz = hz - Math.cos(b) * L1;
      const inx = -side * .02 * amp * sc * (1 - .8 * F.sw), kx = mix(HX, inx, .5) + side * .006 * F.sw * amp, back = (v) => cl(1 + (v * face) * .55 / sc, .55, 1.08), sh = 1 - .3 * F.sw * amp;   // 뒤로 접힌 정강이는 어두움
      return { i, f, pts: [[J.hip + .01, hz + .01 * h, hf, HX, 1], [J.knee, kz, kf, kx, back(kf * .3)], [J.ank, az, f, inx + KX * .35, back(f - kf) * sh], [0, F.toe * sc, f + .07 * face, inx, back((f - kf) * .6) * sh]] };
    }).sort((a, b) => a.f - b.f);
    for (const l of legs) limb(S.leg[l.i], l.pts);
    const armOf = i => {
      const side = i ? 1 : -1, w = d => (i ? 1 : -1) * c(d + (o.armD || 0) + lp * .22) * dir, sg = w(.05), lag = w(.12), hl = w(.17), K = amp * arms * vary;   // 어깨 → 팔꿈치 → 손 차례로 늦음
      const aF = (o.armF || 0) * face * dir, a = aF + (mix(.4 + .16 * fast, .75, run) * sg + .05 * face) * K, fl = aF * 1.35 + (mix(.4 + .16 * fast, .75, run) * lag + .05 * face) * K + face * (mix(.14, 1.35, run) + .34 * cl(lag * face)) * K, hn = fl + (hl - lag) * .5 * K;
      const A = (J.sh - J.elb) * h, B = (J.elb - J.wri) * h, C = (J.wri - J.tip + .008) * h, sf = .055 * sg * K + (o.pitch || 0) * (J.sh - J.hip) * h, sz = J.sh * h + drop + br + chR * side * .13 * h, ef = sf + Math.sin(a) * A, ez = sz - Math.cos(a) * A, wf = ef + Math.sin(fl) * B, wz = ez - Math.cos(fl) * B, inn = -side * .022 * cl(lag * face) * K, l = v => cl(1 + v * face * .6, .62, 1.12);
      return { i, sg: sg * face, pts: [[J.sh, sz, sf, CX_, 1], [J.elb, ez, ef, CX_ + side * .006 * K, l(ef * .5)], [J.wri, wz, wf, CX_ + inn, l(wf)], [J.tip - .008, wz - Math.cos(hn) * C, wf + Math.sin(hn) * C, CX_ + inn * 1.3, l(wf)]].concat(S.r.bag && (S.r.bag.side === 0 || side === (S.r.bag.side || 1)) ? [[S.r.bag.z, S.r.drag === side ? (.02 + .018 * Math.abs(Math.sin(TW * 3.5 * ph)) * amp) * sc : wz - Math.cos(hn) * C - (J.tip - .008 - S.r.bag.z) * h, S.r.drag === side ? wf - .14 * sc : wf + Math.sin(hn) * C * .8, CX_ + inn * 1.3, l(wf)]] : []) };
    };
    const as = [armOf(0), armOf(1)].sort((a, b) => a.sg - b.sg); o.noArm === true || o.noArm === as[0].i + 1 || limb(S.arm[as[0].i], as[0].pts);
    // 몸통과 머리: 높이마다 옆 자리와 기울기가 다름. 화면 점에서 그림 점을 거꾸로 찾음
    { const nk = S.r.neck || .86, k = cam.E / (cam.E + o.y - .02 * amp), q = k * cam.S, hf = o.head ?? 1, dx = DX * hf, dr = (drop + (o.crouch || 0) * sc) * mix(1, hf, .7) - (o.crouch || 0) * sc, top = P(.02 * amp, (1.04 + (o.neck || 0)) * h)[0], bot = P(.02 * amp, (S.r.hem - .03) * h + drop)[0], tl = o.tilt || 0, ct = Math.cos(tl), st = Math.sin(tl), jw = S.r.jaw, pz = (jw ? jw.z : nk) * h + dr, isHead = (v, z) => z > nk || !!jw && z > jw.z && Math.abs(v) < jw.w * h;
      const at = z => z > nk ? [dx, hdR * hf, dr + br] : z > J.sh ? (t => [mix(CX_, dx, t), mix(chR, hdR * hf, t), mix(drop, dr, t) + br])(sm((z - J.sh) / (nk - J.sh))) : z > J.hip ? (t => [mix(HX, CX_, t), mix(hipR, chR, t), drop + br * t])(sm((z - J.hip) / (J.sh - J.hip))) : [mix(KX, HX, cl((z - S.r.hem) / (J.hip - S.r.hem + .001))), hipR, drop];
      if (G) G.torso(at, { pitch: o.pitch || 0, nk, f: .02 * amp, tl, pz, dx, yaw, neck: o.neck || 0, lean: (o.lean || 0) * .7 }); else {
      const X0 = cam.CX + (o.x + (o.lean || 0) * .7) * q, hw = S.w / S.H * h * q * .62 + 6;
      for (let y = Math.max(0, Math.floor(top)); y < Math.min(HH, bot); y++) for (let x = Math.max(0, Math.floor(X0 - hw)); x < Math.min(W, X0 + hw); x++) {
        let mx = (x + .5 - X0) / q, mz = ((cam.CY - y - .5) / cam.S - cam.EH) / k + cam.EH, z, sx, hit = 0;
        const test = (ax, az, head) => { z = (az - drop) / h; let v = ax; for (let i = 0; i < 2; i++) { const [ox, r, d] = at(z); v = ax - ox; z = (az - d - r * v) / h; } if (head ? !isHead(v, z) : (tl || o.neck) && isHead(v, z)) return 0;
          const w = 1 + (v < 0 ? 1 : -1) * yaw * sm((z - J.hip) / (J.sh - J.hip)) * (z > nk ? 0 : 1); sx = Math.floor(v / w / h * S.H + S.c); const sy = Math.floor((1 - z) * S.H); if (sx < 0 || sx >= S.w || sy < 0 || sy >= S.H) return 0; const j = (sy * S.w + sx) * 4; if (!S.body[j + 3]) return 0; px(x, y, S.body, j, 1 + cl(-v / (.09 * h), -1, 1) * yaw * 1.6 * (z > nk ? 0 : 1)); return 1; };
        if (tl || o.neck) { const ax = mx - dx, az = mz - pz - (o.neck || 0); if (test(ax * ct + -az * st + dx, ax * st + az * ct + pz, 1)) continue; }
        test(mx, mz, 0);
      } } }
    o.noArm === true || o.noArm === as[1].i + 1 || limb(S.arm[as[1].i], as[1].pts);
    if (!G) { bg.putImageData(out, 0, 0); g.drawImage(buf, 0, 0); }
    return legs.map(l => ({ side: l.i ? 1 : -1, f: l.f, up: l.pts[3][1] }));
  }
  /* 한 사람이 다가오는 길. 시간 t(초)를 넣으면 draw 에 바로 넘길 값 {y ph amp run fast crouch armF breath} 과 state 를 돌려줌
     mode "walk" 걷기 · "fast" 빠른 걸음(덜 놀라게) · "run" 뛰어와 stop 에서 급히 멈춰 hold 초 보다가 다시 걸음
     "through" 뛰어온 빠르기(speed) 그대로 문턱을 넘어 to(승강기 안)까지. 멈추지 않음
     from 시작 자리 · to 문턱 · time 은 walk/fast 는 to 까지, run 은 stop 까지 걸리는 시간 · speed 는 멈춘 뒤 걷는 빠르기
     시민과 괴물에 같은 값을 넘기면 시간표가 완전히 같음 */
  function path({ mode = "walk", from = 8, stop = 1.9, to = .2, time = 5.5, hold = 1.5, speed = 1.2 }) {
    const H = 1 / 120, K = [], isRun = mode === "run", go = isRun ? from - stop : from - to, up = isRun ? .35 : .4, dn = isRun ? .5 : .001, v0 = go / (time - up / 2 - dn / 2);
    const thru = mode === "through"; let y = from, ph = .3, t = 0, w = 0, state = "come", T0 = 0, amp = 0;
    const put = (v, run, fast, x = {}) => {
      const want = v < .02 ? 0 : cl(v / (run > .3 ? 2.2 : 1), .35, 1); amp += (want - amp) * Math.min(1, H * (v < .02 ? 9 : 22));
      const m = 1 - .1 * Math.cos(TW * 2 * (ph - .1)) * (1 - run), d = v * m * H; y -= d; ph += d / (stride(run, fast) * Math.max(amp, .35));
      K.push({ t, y, ph, amp, run, fast, crouch: 0, armF: 0, breath: .004 * Math.sin(t * 2.1), state, ...x }); t += H; };
    if (thru) for (let i = 0; i < 4000 && y > to; i++) { const v = speed * sm(t / .4) * (y < -.45 ? .5 : 1); put(v, sm((v - 1) / 1.3), 0, { crouch: 0 }); }
    const end = thru ? 99 : isRun ? stop : to;
    for (let i = 0; i < 4000 && y > end + .004; i++) { let v = v0 * sm(t / up); if (isRun) v = Math.min(v, Math.sqrt(2 * (v0 / dn) * Math.max(0, y - end)) + .03); const rn = isRun ? sm((v - 1.3) / 1.8) : 0, brk = isRun && t > up ? 1 - v / v0 : 0; w = brk; state = brk > .06 ? "brake" : "come"; put(v, rn, mode === "fast" ? 1 : 0, { crouch: .055 * sm(brk), armF: .5 * sm(brk * 1.2) * brk }); }
    if (isRun) {
      T0 = t; state = "stare"; for (; t - T0 < hold;) { const q = t - T0; put(0, 0, 0, { crouch: .055 * Math.exp(-q * 6) * Math.cos(q * 7), armF: .5 * Math.exp(-q * 4.2) * Math.cos(q * 8), breath: .009 * sm(q / .3) * Math.sin(q * 7.5) }); }
      T0 = t; state = "cross"; const y0 = y; ph = Math.floor(ph * 2) / 2 + .3;   /* 서 있는 동안이라 안 보임. 발소리 신호도 안 남 */ for (let i = 0; i < 2000 && y > to; i++) put(speed * sm((t - T0 + .02) / .45), 0, 0);
    }
    const total = t, f = q => { const x = cl(q / H, 0, K.length - 1), a = K[Math.floor(x)], b = K[Math.min(K.length - 1, Math.floor(x) + 1)], u = x % 1, o = { state: a.state, done: q >= total }; for (const k of ["y", "ph", "amp", "run", "fast", "crouch", "armF", "breath"]) o[k] = k === "ph" && a.state !== b.state ? a[k] : mix(a[k], b[k], u); return o; };
    f.total = total; return f;
  }
  /* 발이 바닥에 닿는 순간: 지난 ph 와 지금 ph 사이에 0(왼발) 또는 .5(오른발)를 지났으면 그 발, 아니면 null. 발소리는 여기서 */
  const step = (a, b) => Math.floor(a * 2) === Math.floor(b * 2) ? null : Math.floor(b * 2) % 2 ? "R" : "L";
  return { cut, draw, foot, stride, step, path, STRIDE, STANCE, J };
})();
