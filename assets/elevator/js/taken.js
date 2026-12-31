/**
 * 심야 승강기 — 두고 온 주민이 잡혀감(화면팀 6, 콜린스 2026-12-31 「잡혀가는 느낌이 나게」 「어정쩡하고 어색하다」)
 * 그림을 미끄러뜨리거나 늘리지 않음. 자세가 다른 멈춘 장면 넷을 짧은 어둠으로 이음(어둠은 0.4초 넘게 벌어짐 = 1초에 세 번 이하)
 *   창에 매달려 두드림 → 깜박 → 어둠에서 나온 손들이 이미 입과 어깨와 팔을 잡고 있음 → 깜박 → 바닥에 엎드린 채 두 팔이 이쪽으로 끌리고 있음 → 깜박 → 복도 깊은 곳, 한 팔만 이쪽으로 뻗음 → 깜박 → 빈 복도, 유리에 끌려 내려간 손자국과 바닥의 끌린 자국
 * 학생 · 강아지와 주민은 잡히는 모습 없이 등이 나갔다 들어오면 빈 복도(콜린스 규칙). 「덜 놀라게」도 같음
 * 엎드린 몸은 그 주민의 앞모습(얼굴 · 팔)과 뒷모습(등 · 다리)을 바닥의 원근에 맞춰 눕힌 것이라 주민 그림이 바뀌면 함께 바뀜. 잡는 손은 IMG.grab, 뒷모습은 img/who/이름-b(다른 이름이면 BACK)
 */
window.EV = window.EV || {};
EV.taken = (function () {
  const SAFE = ["doyun", "walker", "parcel", "case", "carry", "nun", "hat", "tall"], IMG = { palm: "glass-palm", grab: "hand", arm: "../pounce/noface-arm" }, BACK = {}, S = () => EV.stage, cl = (x) => Math.max(0, Math.min(1, x)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, q) => a + (b - a) * q;
  /* 첫 번째 · 두 번째부터(초). cut [어두워지는 때, 길이] 뒤에 차례로 잡힘 · 가까이 끌림 · 멀리 끌림 · 빈 복도 */
  const T = [
    { hit: [[0, 1], [.14, 1], [.28, 1], [.42, 1], [.56, 1], [.7, 1], [.84, 1]], cut: [[1, .15], [1.65, .11], [2.2, .11], [2.75, .22]], end: 4.3 },
    { hit: [[0, 1], [.14, 1], [.28, 1], [.42, 1]], cut: [[.55, .15], [1.1, .11], [1.55, .11], [2, .2]], end: 3.1 },
  ].map((t) => Object.assign(t, { still: t.cut[0][0], turn: t.cut[0][0], yank: t.cut[1][0], slide: 99, tell: t.cut[3][0] + .5 }));
  let P = null, A = {}; const G = () => EV.glass, g2 = (c) => c.getContext("2d");

  async function looks() {
    await Promise.all(Object.keys(IMG).map(async (k) => { A[k] = await G().load(IMG[k]); })); A.back = {};
    await Promise.all(Object.keys(EV.EASY.people).filter((n) => !SAFE.includes(n)).map((n) => new Promise((ok) => { const i = new Image(); i.onload = () => { A.back[n] = i; ok(); }; i.onerror = ok; i.src = `img/${BACK[n] || "who/" + n + "-b"}.webp?v=3`; })));
    /* 위에서 움켜쥔 손(목줄 아래만) · 뒤에서 감아 나온 손가락 넷(마디까지 또렷하게, 뿌리 쪽은 뒤로 돌아가며 어두움). 문을 잡는 손과 같은 핏기 없는 잿빛 */
    const a = A.grab, y0 = a.h * .385, c = G().mk(a.w, a.h - y0), g = g2(c); g.drawImage(a.img, 0, -y0); dead(c, 1.02); g.globalCompositeOperation = "source-atop"; const q = g.createLinearGradient(0, 0, 0, c.height); q.addColorStop(0, "rgba(3,4,4,1)"); q.addColorStop(.2, "rgba(3,4,4,.6)"); q.addColorStop(.42, "rgba(3,4,4,0)"); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); A.hand = c;
    /* 뒤에서 돌아 나온 팔: 어두운 소매에서 손목 · 손등 · 손가락까지 한 그림. 소매는 어깨 뒤로 가며 어둠에 묻힘 */
    const b = A.arm, d = G().mk(b.w, b.h), e = g2(d); e.drawImage(b.img, 0, 0); dead(d, 1.05); e.filter = "grayscale(.85) brightness(.62)"; e.drawImage(b.img, 0, 0, b.w, b.h * .56, 0, 0, b.w, b.h * .56); e.filter = "none"; e.globalCompositeOperation = "destination-out"; const r = e.createLinearGradient(0, 0, 0, b.h * .3); r.addColorStop(0, "rgba(0,0,0,1)"); r.addColorStop(1, "rgba(0,0,0,0)"); e.fillStyle = r; e.fillRect(0, 0, b.w, b.h); A.reach = d;
  }
  /** 죽은 살: 색을 거의 빼고 마디 · 주름의 명암을 거칠게 */
  function dead(c, k) { const g = c.getContext("2d", { willReadFrequently: true }), m = g.getImageData(0, 0, c.width, c.height), d = m.data, W = c.width; for (let i = 0; i < d.length; i += 4) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, x = i / 4 % W, y = i / 4 / W | 0, v = 255 * k * Math.pow(l / 235, 2.5) * .66 * (.82 + .36 * G().noise(x / 7, y / 7)); d[i] = v + (d[i] - l) * .06; d[i + 1] = v * .99 + 1; d[i + 2] = v * .9; } g.putImageData(m, 0, 0); }
  /** 색을 죽이고 어둡게(사람들의 새 색과 맞춤) */
  function pale(c, k, t) { const g = c.getContext("2d", { willReadFrequently: true }), m = g.getImageData(0, 0, c.width, c.height), d = m.data; for (let i = 0; i < d.length; i += 4) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, v = Math.pow(l / 255, 1.35) * 255 * k + 7; for (let j = 0; j < 3; j++) d[i + j] = (v + (d[i + j] - l) * .22 * k) * t[j]; } g.putImageData(m, 0, 0); }
  /** 복도의 (x m, 높이 z, 깊이 y) → 유리 i 안의 자리 0~1 과 1m 의 너비 */
  const spot = (i, x, z, y) => { const g = S().geo(), p = G().panes[i], R = G().R, k = g.E / (g.E + y); return [((g.CX + x * g.KX * k * g.S) * R - p.x) / p.w, ((g.CY - (g.EH + (z - g.EH) * k) * g.S) * R - p.y) / p.h, k * g.S * R / p.w]; };

  /** 얼굴 그림에서 눈의 높이(키에 대한 비율) */
  const EYES = { park: .907, granny: .905, jogger: .899, hood: .902, cello: .916, nurse: .914, mover: .908, parcel: .905, case: .915, guard: .9 };
  /** 그 주민의 조각. 앞모습에서 머리 · 어깨와 팔 하나, 뒷모습에서 등 · 다리 */
  function parts(n) {
    const F = S().img("w:" + n), B = A.back[n]; if (!F || !B) return null; const h = F.height, w = F.width, r = EV.RIG[n] || {}, neck = (1 - (r.neck || .85)) * h, cx = (r.c || .5) * w, mk = G().mk;
    const cut = (I, x, y, W, H, k) => { const c = mk(W, H), g = g2(c); g.filter = "blur(.6px)"; g.drawImage(I, -x, -y); g.filter = "none"; pale(c, k, [1, 1, .93]); return c; };
    const head = cut(F, cx - h * .15, 0, h * .3, h * .26, .92), g = g2(head); dead(head, 1.5);
    { const e = (1 - (EYES[n] || .904)) * h, X = h * .15, spotty = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, `rgba(4,4,4,${a})`); q.addColorStop(.55, `rgba(4,4,4,${a * .8})`); q.addColorStop(1, "rgba(4,4,4,0)"); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }; g.globalCompositeOperation = "source-atop";
      const q = g.createLinearGradient(0, e, 0, e + h * .062); q.addColorStop(0, "rgba(4,4,4,0)"); q.addColorStop(.45, "rgba(4,4,4,.35)"); q.addColorStop(1, "rgba(4,4,4,.86)"); g.fillStyle = q; g.fillRect(0, e, head.width, head.height);
      for (const o of [-1, 1]) { spotty(X + o * h * .0215, e - h * .003, h * .021, h * .017, 1); spotty(X + o * h * .0215, e - h * .001, h * .014, h * .011, 1); spotty(X + o * h * .05, e + h * .03, h * .024, h * .045, .7); }
      spotty(X, e + h * .046, h * .02, h * .017, 1); spotty(X, e + h * .048, h * .013, h * .013, 1); }          // 위에서 떨어지는 빛: 눈구멍 · 볼 · 입은 어둠, 이마와 콧등만 남음
    g.globalCompositeOperation = "destination-out"; let q = g.createLinearGradient(0, h * .155, 0, h * .225); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = q; g.fillRect(0, 0, head.width, head.height);
    const bh = B.height, bw = B.width, k = bh / h, bx = bw / 2, back = cut(B, bx - bh * .125, bh * .19, bh * .25, bh * .81, .8), arm = cut(F, cx - h * .16, h * .2, h * .075, h * .27, .74); for (const c of [back, arm]) { const e = g2(c), W = c.width, Hh = c.height; e.globalCompositeOperation = "destination-out"; for (const [x0, y0, x1, y1] of [[0, 0, W * .12, 0], [W, 0, W * .88, 0], [0, 0, 0, Hh * .05]]) { const u = e.createLinearGradient(x0, y0, x1, y1); u.addColorStop(0, "rgba(0,0,0,1)"); u.addColorStop(1, "rgba(0,0,0,0)"); e.fillStyle = u; e.fillRect(0, 0, W, Hh); } } { const e = g2(back), u = e.createLinearGradient(0, 0, 0, back.height); u.addColorStop(.1, "rgba(3,4,4,.1)"); u.addColorStop(.75, "rgba(3,4,4,.8)"); e.globalCompositeOperation = "source-atop"; e.fillStyle = u; e.fillRect(0, 0, back.width, back.height); }          // 발 쪽은 어둠에 잠김
    return { head, back, arm, neck: neck / h, px: h };
  }

  function begin(f, i, g, first, soft) { const safe = SAFE.includes(f.rig) || !!soft; P = { f, safe, soft, kind: safe ? "gone" : "snatch", T: T[i ? 1 : 0], i: f.x < 0 ? 0 : 1, x: f.x, h: f.h, who: f.rig, step: 0, hits: 0, cab: S().st.cab, t: 0 }; if (!safe) { P.p = parts(f.rig); if (!P.p) { P.safe = true; P.kind = "gone"; } } return P; }

  /* ---------- 장면 ---------- */
  /** 손 하나. (x, z) 손가락 뿌리의 자리(m) · s 손 길이(m) · rot 0 이면 손가락이 아래 */
  function hand(g, w, h, x, z, y, s, rot, flip, k = 1, sq = 1) { const [X, Y, m] = spot(P.pane, x, z, y), L = s * m * w, W = L * A.hand.width / A.hand.height * sq; g.save(); g.translate(X * w, Y * h); g.rotate(rot); if (flip) g.scale(-1, 1); g.imageSmoothingQuality = "high"; g.shadowColor = "rgba(0,0,0,.9)"; g.shadowBlur = L * .09; g.filter = `brightness(${k})`; g.drawImage(A.hand, -W / 2, -L * .42, W, L); g.restore(); }
  /** 뒤에서 나온 팔. (x, z) 손등 가운데의 자리 · s 손목에서 손끝(m) · rot 0 이면 손가락이 아래. 밑에 눌린 그늘이 짐 */
  function reach(g, w, h, x, z, y, s, rot, flip, sq = .74) { const [X, Y, m] = spot(P.pane, x, z, y), L = s * m * w / .44, W = L * A.reach.width / A.reach.height * sq; g.save(); g.translate(X * w, Y * h); g.rotate(rot); if (flip) g.scale(-1, 1); g.imageSmoothingQuality = "high"; for (const [b, o] of [[.07, .03], [.02, .008]]) { g.shadowColor = "rgba(0,0,0,.95)"; g.shadowBlur = L * b; g.shadowOffsetY = L * o; g.drawImage(A.reach, -W / 2, -L * .74, W, L); } g.restore(); }
  /** 허리 아래는 어둠에 잠김(윗옷 끝과 다리가 한 덩어리로 이어짐) */
  function sunk(g, w, h, k) { const Y = (z) => spot(P.pane, 0, z * P.h, Math.max(.1, P.f.y))[1] * h, a = Y(.66), b = Y(.36), q = g.createLinearGradient(0, a, 0, b); q.addColorStop(0, "rgba(3,4,4,0)"); q.addColorStop(.55, `rgba(3,4,4,${.9 * k})`); q.addColorStop(1, `rgba(3,4,4,${.96 * k})`); g.fillStyle = q; g.fillRect(0, a, w, h - a); }
  /** 1 잡힌 순간. 한 팔은 어깨 뒤에서 돌아와 입을 덮고, 한 손은 반대쪽 어깨를 움켜쥠. 몸은 뒤로 젖혀지고 손바닥은 유리에서 떨어짐(tick) */
  const LEAN = .03, BACK_Y = .3;
  function held(g, w, h) {
    const H = P.h, d = P.i ? -1 : 1, u = P.t - P.at, j = .004 * Math.sin(u * 47), y = P.f.y - .1, x = P.f.x + d * LEAN * 2.4;          // d 젖혀지는 쪽
    hand(g, w, h, x - d * .15, H * .8 - j, y, .19, d * .12, d > 0, 1, .74);
    reach(g, w, h, x + d * .025, H * .848 + j, y, .19, d * 1.8, d < 0, .6);
  }
  const side = (y) => P.x * (1 + y / S().geo().E * .9);          // 그 깊이에서 창 가운데로 보이는 자리
  /** 바닥에 엎드려 끌려감. y0 머리의 깊이 · one 한 팔만 뻗음 · sk 발 쪽이 옆으로 비껴난 정도(m) · L 밝기 */
  function floor(g, w, h, y0, sk, one, L) {
    const p = P.p, H = P.h, X0 = side(y0), at = (d) => y0 + d * H, xx = (d) => X0 + sk * d, Q = p.px / H;
    const lay = (img, d0, d1, o0, o1, wd, flip, n = 46) => { for (let j = n - 1; j >= 0; j--) { const a = j / n, b = (j + 1) / n, da = mix(d0, d1, a), db = mix(d0, d1, b), z = .02, [xa, ya, ma] = spot(P.pane, xx(da) + mix(o0, o1, a), z, at(da)), [, yb] = spot(P.pane, 0, z, at(db)), W = wd * ma * w, y1 = Math.max(ya, yb) * h, y2 = Math.min(ya, yb) * h; g.save(); g.translate(xa * w, 0); if (flip) g.scale(-1, 1); g.drawImage(img, 0, a * img.height, img.width, img.height / n, -W / 2, y2 - .6, W, y1 - y2 + 1.2); g.restore(); } };
    g.save(); g.imageSmoothingQuality = "high"; g.filter = `brightness(${L})`;
    { const [a, b, m] = spot(P.pane, X0, 0, y0), r = .5 * m * w, q = g.createRadialGradient(a * w, b * h, 0, a * w, b * h, r); q.addColorStop(0, "rgba(0,0,0,.75)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.save(); g.translate(0, b * h); g.scale(1, .4); g.translate(0, -b * h); g.fillRect(a * w - r, b * h - r, r * 2, r * 2); g.restore(); }
    lay(p.back, .08, .92, 0, 0, .23 * H); lay(p.arm, .1, one ? -.34 : -.2, -.115 * H, one ? -.13 * H : -.17 * H, .085 * H); if (!one) lay(p.arm, .1, -.24, .115 * H, .16 * H, .085 * H, true);
    const claw = (o, d, f) => { const [X, Y, m] = spot(P.pane, xx(d) + o, .02, at(d)), W = .15 * m * w; g.save(); g.translate(X * w, Y * h); if (f) g.scale(-1, 1); g.drawImage(A.hand, -W / 2, -W * .5, W, W * .82); g.restore(); }; claw(one ? -.135 * H : -.18 * H, one ? -.35 : -.21, false); if (!one) claw(.17 * H, -.25, true);
    { const [X, Y, m] = spot(P.pane, X0, .03 * H, at(-.03)), W = .9 * p.head.width / Q * m * w, Hh = .9 * p.head.height / Q * m * w; g.translate(X * w, Y * h); g.rotate(sk * .42); g.drawImage(p.head, -W / 2, -Hh * .74, W, Hh); }
    g.filter = "none"; g.restore();
  }
  /** 끌려간 자국: 몸이 쓸고 간 넓은 자국과 손톱 줄. y1 까지 */
  function track(g, w, h, y1, up = 0) {
    const N = 26, at = (o, y) => { const [X, Y, m] = spot(P.pane, side(y) + o, 0, y); return [X * w, Y * h - up, m * w]; }, nz = G().noise; g.save(); g.lineCap = "round";
    for (const [o, W, a] of [[0, .2, .3], [.05, .09, .32], [-.17, .012, .75], [-.145, .01, .6], [-.12, .012, .7], [-.095, .009, .5], [.13, .011, .7], [.155, .012, .75], [.18, .009, .55]]) for (let j = 0; j < N; j++) { const y = (q) => .35 + (y1 - .35) * q * q, v = nz(j * .7, o * 90 + 5); if (W < .05 && v < .28) continue; const A = at(o + .02 * (nz(j * .3, 7) - .5), y(j / N)), B = at(o + .02 * (nz((j + 1) * .3, 7) - .5), y((j + 1) / N)); g.strokeStyle = `rgba(${W < .05 ? "46,7,5" : "26,5,4"},${a * (.45 + .55 * v)})`; g.lineWidth = Math.max(1, W * A[2] * (W < .05 ? .6 + .8 * v : 1)); g.lineCap = W < .05 ? "round" : "butt"; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }
    g.restore();
  }
  /** 끌고 가는 것: 발치의 어둠. 형체는 보이지 않고 눈빛 둘만 */
  function eyes(g, w, h, x, y, k) { const [X, Y, m] = spot(P.pane, x, 1.9, y), r = Math.max(1.6, .013 * m * w); for (const s of [-1, 1]) { const a = X * w + s * .038 * m * w, e = g.createRadialGradient(a, Y * h, 0, a, Y * h, r * 2.6); e.addColorStop(0, `rgba(196,206,190,${.9 * k})`); e.addColorStop(.3, `rgba(120,130,118,${.3 * k})`); e.addColorStop(1, "rgba(60,70,60,0)"); g.fillStyle = e; g.fillRect(a - r * 3, Y * h - r * 3, r * 6, r * 6); } }
  /** 복도 안쪽은 어둠에 잠김. y 보다 먼 바닥부터 위로 */
  function gloom(g, w, h, y, a) { const Y = spot(P.pane, 0, 0, y)[1] * h, q = g.createLinearGradient(0, Y - h * .1, 0, Y + h * .05); q.addColorStop(0, `rgba(2,3,3,${a})`); q.addColorStop(1, "rgba(2,3,3,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); }

  /** t 초. 돌려주는 값 = 꺼 둘 등 수. say(단계): grip 어두워지며 두드림이 끊김 · touch 잡힘 · yank 유리에서 떨어짐 · drag 끌려감 · back 빈 복도 */
  function tick(t, say) {
    const E = G(), st = S().st, { f, T: C, i, safe } = P; P.t = t; const go = (n, name) => { if (P.step < n) { P.step = n; if (name) say(name); return true; } return false; };
    st.glass = []; let n = 0, dark = false; C.cut.forEach(([a, d], j) => { if (safe && (j === 1 || j === 2)) return; if (t >= a) { n = j + 1; dark = t < a + d; } }); if (safe && n === 1) dark = true;          // 학생 · 덜 놀라게: 처음 꺼진 채로 기다렸다가 빈 복도
    if (n < 1) while (C.hit[P.hits] && t >= C.hit[P.hits][0]) { P.hits++; const [x, y] = spot(i, P.x, P.h * .87, .13); E.breath(i, x, y + .03, .5, .15); print(P.hits % 2); }
    if (n >= 1 && go(1, "grip")) { print(0); print(1); }
    if (n === 1 && !dark && go(2, "touch")) { P.at = t; for (let j = 0; j < 4; j++) { const [x, y] = spot(i, P.x, P.h * .9, .1); E.rub(i, A.palm, x, y + .02, x, y, 1.15, 0, 0, false); } }          // 김에 가리지 않게
    if (safe ? n >= 1 : n >= 2) if (!P.gone) { P.gone = true; if (P.palms) { f.palms = P.palms; f.x = P.x; f.y = .1; } const b = [0, 1].map((s) => f.palms && f.palms[s] ? EV.touch.box(f, s) : null); st.figs = []; f.y = -9;          // 곁에 서 있던 것도 어둠과 함께 없어짐
      go(3, "yank"); if (!safe) b.forEach((q, s) => { if (q) { let x = q.x, y = q.y; for (let j = 0; j < 9; j++) { const X = q.x + (s ? 1 : -1) * .0028 * j + .004 * Math.sin(j), Y = q.y + .024 * (j + 1); E.rub(i, A.palm, x, y, X, Y, q.w, q.rot, .13 * (1 - j / 10), !s); x = X; y = Y; } } }); }
    if (n === 2 && !dark) go(4, "drag"); if (n === 4 && !dark) go(5, "back");
    if (n === 1 && !safe) { const s = i ? 1 : -1, u = Math.max(0, t - (P.at || t)); f.y = BACK_Y + .11 * ss(u / .45); f.x = side(f.y - .1) + s * .05; f.tilt = s * .2; f.lean = -s * LEAN; f.pitch = -.12; f.breath = .02 * Math.sin(t * 31); if (f.palms && !P.palms) P.palms = f.palms.map((p) => p && { ...p }); if (P.palms) f.palms = P.palms.map((p, k) => p && { ...p, x: p.x * 1.05, z: p.z + (k === i ? .03 : -.13), f: Math.max(0, f.y - .16 - .05 * k), on: false, k: p.k * .72, rot: (p.rot || 0) + (k ? .2 : -.2) }); }
    st.cab = dark ? P.cab * .12 : n ? P.cab * .72 : P.cab;
    E.show([0, 1].map((k) => [k, (g, w, h, py, up) => {
      P.pane = k; if (dark && P.step < 6) { g.fillStyle = "rgb(1,2,2)"; g.fillRect(0, 0, w, h); return; } if (n < 2 && k === i) sunk(g, w, h, ss(t / .3)); if (safe) return;
      if (n === 1) { if (k === i) { held(g, w, h); } return; }
      if (n === 2) { gloom(g, w, h, 3.5, .97); eyes(g, w, h, side(3.6) + .22 * (i ? -1 : 1), 3.6, .8); floor(g, w, h, 1.75, .42 * (i ? -1 : 1), false, 1.05); }
      if (n === 3) { gloom(g, w, h, 5, .96); eyes(g, w, h, side(5.6) + .1, 5.6, .7); if (k === i) track(g, w, h, 3); floor(g, w, h, 3.4, .5 * (i ? 1 : -1), true, .74); }
      if (n === 4 && k === i && up < h) track(g, w, h, 5.5, up);
    }]));
    return n >= 4 && !dark ? (safe ? 0 : 2) : 0;
  }
  /** 김을 닦는 자리는 그려진 손(js/touch.js)과 같음 */
  const print = (s) => { const f = P.f; if (!f.palms || !f.palms[s]) return; const b = EV.touch.box(f, s); EV.glass.rub(P.i, A.palm, b.x, b.y, b.x, b.y, b.w, b.rot, 0, !s); };
  return { T, SAFE, looks, begin, tick, get now() { return P; } };
})();
