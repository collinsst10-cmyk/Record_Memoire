/**
 * 심야 승강기 — 두고 온 주민이 당하는 장면(화면팀 6, 콜린스 2026-12-31 「사람 놓치고 오면 귀신이나 괴물에 당하는 연출도 넣어줘」 「끌려가는게 너무 조잡한데」 「무섭게 하자」)
 * 다 보여 주지 않음: 두드림(김이 서림) → 등이 먼 쪽부터 다 꺼지고 두드림이 뚝 멈춤 → 주민이 뒤를 돌아봄 → 어깨 너머로 손가락이 하나씩 얹힘 → 눈 깜박할 새 없어짐 → 정적 → 피 묻은 손이 유리를 쾅 치고 끌려 내려감 → 닦인 자리로 얼굴이 들여다봄
 * 학생 · 강아지와 주민은 돌아본 채 어둠 속에서 없어지기만 함(콜린스 규칙: 어려 보이는 주민 · 강아지는 다치지 않음. 피 · 손 · 얼굴 없음). 「덜 놀라게」는 쾅 · 피 · 얼굴 없음
 * 그림은 이름만 바꾸면 갈아 끼움: 손 · 손가락 · 얼굴 IMG, 주민 뒷모습 BACK(예: { minji: "real/minji-back" }, 없으면 img/who/이름-b). 두드리는 앞모습은 게임의 주민 그림을 그대로 쓰므로 그것이 바뀌면 함께 바뀜
 */
window.EV = window.EV || {};
EV.taken = (function () {
  const SAFE = ["doyun", "walker"], IMG = { palm: "glass-palm", fingers: "gap-hand", face: "glass-face" }, BACK = {}, S = () => EV.stage, cl = (x) => Math.max(0, Math.min(1, x)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  /* 첫 번째 · 두 번째부터(초) */
  const T = [
    { hit: [[0, 1], [.14, 1], [.28, 1], [.42, 1], [.56, 1], [.7, 1], [.9, 1], [1.04, 1], [1.18, 1], [1.32, 1]], lamp: .5, grip: 1.45, turn: 1.8, touch: 2.4, each: .13, yank: 3.1, bang: 4.1, drag: .85, face: 5.05, end: 6.3 },
    { hit: [[0, 1], [.14, 1], [.28, 1], [.42, 1], [.56, 1], [.7, 1]], lamp: .2, grip: .8, turn: 1, touch: 1.35, each: .08, yank: 1.8, bang: 2.45, drag: .6, face: 99, end: 3.6 },
  ].map((t) => Object.assign(t, { still: t.grip, slide: 99, tell: t.yank + .45 }));
  let P = null, A = {};

  async function looks() {
    const G = EV.glass, g2 = (c) => c.getContext("2d"); await Promise.all(Object.keys(IMG).map(async (k) => { A[k] = await G.load(IMG[k]); }));
    await Promise.all(Object.keys(EV.EASY.people).map((n) => new Promise((ok) => { const i = new Image(); i.onload = () => { EV.RIG[n + "-b"] = EV.RIG[n + "-b"] || { w: i.width / i.height, c: .5, neck: .85 }; S().put("w:" + n + "-b", i); ok(); }; i.onerror = ok; i.src = `img/${BACK[n] || "who/" + n + "-b"}.webp?v=1`; })));
    /* 색을 죽이고 어둡게. 손목 쪽은 어둠에 잠김 */
    const dim = (a, color, more) => { const c = G.mk(a.w, a.h), g = g2(c); g.drawImage(a.img, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalCompositeOperation = "multiply"; g.fillStyle = color; g.fillRect(0, 0, a.w, a.h); more && more(g, a.w, a.h); g.globalCompositeOperation = "destination-in"; g.drawImage(a.img, 0, 0); return c; };
    A.palm.pic = dim(A.palm, "rgb(186,184,170)", (g, w, h) => { const q = g.createLinearGradient(0, h * .55, 0, h); q.addColorStop(0, "rgb(255,255,255)"); q.addColorStop(1, "rgb(8,6,6)"); g.fillStyle = q; g.fillRect(0, 0, w, h); const c = G.mk(90, 128), k = g2(c), D = k.createImageData(90, 128), N = G.noise; for (let y = 0; y < 128; y++) for (let x = 0; x < 90; x++) { const v = ss((N(x / 13, y / 22) * .6 + N(x / 4 + 9, y / 9) * .4 + y / 420 - .5) / .2), o = (y * 90 + x) * 4; D.data[o] = 255 - 165 * v; D.data[o + 1] = 246 - 236 * v; D.data[o + 2] = 238 - 230 * v; D.data[o + 3] = 255; } k.putImageData(D, 0, 0); g.drawImage(c, 0, 0, w, h); });
    { const g = g2(A.palm.pic), q = g.createLinearGradient(0, A.palm.h * .74, 0, A.palm.h * .97); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = q; g.fillRect(0, 0, A.palm.w, A.palm.h); }          // 손목은 어둠 속으로
    A.fingers.pic = dim(A.fingers, "rgb(196,200,188)", (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, "rgb(230,230,226)"); q.addColorStop(1, "rgb(60,60,58)"); g.fillStyle = q; g.fillRect(0, 0, w, h); });
    A.face.pic = dim(A.face, "rgb(226,230,216)", (g, w, h) => {
      g.globalCompositeOperation = "source-over"; for (const [x, y] of [[.262, .458], [.735, .458]]) { const X = x * w, Y = y * h, r = w * .034, e = g.createRadialGradient(X, Y, r * .5, X, Y, r * 2.3); e.addColorStop(0, "rgba(6,5,5,.96)"); e.addColorStop(.5, "rgba(14,11,10,.82)"); e.addColorStop(1, "rgba(30,22,20,.35)"); g.fillStyle = e; g.beginPath(); g.ellipse(X, Y, r * 2.35, r * 1.75, 0, 0, 7); g.fill(); g.fillStyle = "rgba(214,224,214,.85)"; g.beginPath(); g.ellipse(X - r * .35, Y - r * .5, r * .2, r * .26, 0, 0, 7); g.fill(); }          // 흰 눈 대신 그늘 속의 젖은 눈
      g.globalCompositeOperation = "multiply"; const q = g.createRadialGradient(w * .36, h * .36, w * .06, w * .42, h * .42, w * .72); q.addColorStop(0, "rgb(236,232,220)"); q.addColorStop(.45, "rgb(120,118,110)"); q.addColorStop(1, "rgb(8,8,8)"); g.fillStyle = q; g.fillRect(0, 0, w, h); const s = g.createLinearGradient(w * .42, 0, w * .8, 0); s.addColorStop(0, "rgb(255,255,255)"); s.addColorStop(1, "rgb(26,26,26)"); g.fillStyle = s; g.fillRect(0, 0, w, h);
    });
    { const g = g2(A.face.pic), h = A.face.h, w = A.face.w, q = g.createRadialGradient(w * .46, h * .44, w * .3, w * .48, h * .45, w * .8); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = q; g.fillRect(0, 0, w, h); }          // 얼굴 가장자리는 어둠에 녹음
  }
  /** 복도의 (x m, 높이 z, 깊이 y) → 유리 i 안의 자리 0~1 */
  const spot = (i, x, z, y) => { const g = S().geo(), p = EV.glass.panes[i], R = EV.glass.R, k = g.E / (g.E + y); return [((g.CX + x * g.KX * k * g.S) * R - p.x) / p.w, ((g.CY - (g.EH + (z - g.EH) * k) * g.S) * R - p.y) / p.h, k * g.S * R / p.w]; };          // [x, y, 1m 의 너비]

  function begin(f, i, g, first, soft) { const safe = SAFE.includes(f.rig); P = { f, safe, soft, kind: safe ? "gone" : "snatch", T: T[i ? 1 : 0], i: f.x < 0 ? 0 : 1, x: f.x, h: f.h, who: f.rig, step: 0, hits: 0, cab: S().st.cab, t: 0 }; return P; }

  /* ---------- 유리 뒤의 그림(곱게) ---------- */
  function fingers(g, w, h) {
    const { T: C, t } = P, a = A.fingers, side = P.i ? -1 : 1, [x, y, m] = spot(P.i, P.x + side * P.h * .082, P.h * .822, .1), W = .23 * m * w, L = W * a.w / a.h * 1.25;
    for (let j = 0; j < 4; j++) { const o = side > 0 ? 3 - j : j, q = ss((t - C.touch - o * C.each) / .1); if (!q) continue; const c = a.h / 4, len = L * (.35 + .65 * q); g.save(); g.beginPath(); g.rect(x * w - W, y * h + (j - 1.5) * side * W * .03, W * 2, W * 2); g.clip(); g.translate(x * w - W / 2 + (j + .5) * W / 4, y * h - L * .16 + len); g.rotate(-Math.PI / 2 + (j - 1.5) * .05); g.drawImage(a.pic, 0, j * c, a.w, c, 0, -W / 8, L, W / 4); g.restore(); }
  }
  /** 주민 너머 어둠 속, 주민보다 훨씬 높은 데에 있는 두 눈빛 */
  function eyes(g, w, h) { const q = cl((P.t - P.T.turn - .35) / .05); if (!q) return; const [x, y, m] = spot(P.i, P.x + (P.i ? -.03 : .03), 2.08, .7), r = .0105 * m * w; for (const s of [-1, 1]) { const X = x * w + s * .036 * m * w, e = g.createRadialGradient(X, y * h, 0, X, y * h, r * 2.6); e.addColorStop(0, "rgba(196,206,190,.75)"); e.addColorStop(.3, "rgba(120,130,118,.3)"); e.addColorStop(1, "rgba(60,70,60,0)"); g.fillStyle = e; g.fillRect(X - r * 3, y * h - r * 3, r * 6, r * 6); } }
  /** 없어지는 순간 두 장: 몸이 어둠 쪽으로 번진 자국만 */
  function smear(g, w, h) { const q = (P.t - P.gone) / .12; if (!P.snap || q > 1) return; const s = P.i ? -1 : 1; g.fillStyle = "rgb(3,4,4)"; g.fillRect(0, 0, w, h); for (let j = 0; j < 9; j++) { const e = q * .7 + j * .05, k = 1 - e * .5; g.globalAlpha = .16 * (1 - q * .6); g.drawImage(P.snap, w * (.5 - k / 2) + s * e * w * .55, h * (.33 - .33 * k), w * k, h * k); } g.globalAlpha = 1; }
  const PATH = (q) => { const e = ss(q) * .55 + q * .45; return [.55 - .13 * e + .012 * Math.sin(q * 21), .3 + .3 * e]; }, HAND = 1.02;
  function palm(g, w, h) {
    const { T: C, t } = P, u = t - C.bang, out = u - C.drag; if (u < -.05 || out > .1) return; const a = A.palm, [x, y] = PATH(cl((u - .16) / (C.drag - .16))), near = u < 0 ? .78 : 1 - .5 * cl(out / .1), W = HAND * w * near, H = W * a.h / a.w; g.globalAlpha = u < 0 ? .5 : 1 - .75 * cl(out / .1);
    g.translate(x * w + (P.i ? -1 : 1) * cl(out / .1) * w * .25, y * h); g.rotate(ROT(u)); if (P.i) g.scale(-1, 1); g.imageSmoothingQuality = "high"; g.drawImage(a.pic, -W / 2, -H / 2, W, H);
  }
  const ROT = (u) => (P.i ? 1 : -1) * (.12 + .1 * cl(u / P.T.drag));
  function face(g, w, h, py, up) {
    const u = P.t - P.T.face; if (u < 0) return; if (up > h) { P.over = true; return; } const a = A.face, e = ss(u / .5), k = .8 + .2 * e, W = w * 1.5 * k, H = W * a.h / a.w; g.globalAlpha = .12 + .88 * e; g.translate(w * .5 - (1 - e) * w * .12 * (P.i ? -1 : 1), h * .43 - up); g.rotate(.13 * ss((u - .62) / .35)); g.imageSmoothingQuality = "high"; g.drawImage(a.pic, -W / 2, -H * .46, W, H);
  }

  /** t 초. 돌려주는 값 = 꺼 둘 등 수. say(단계): grip 다 꺼지고 멈춤 · touch 손가락 · yank 없어짐 · thud 유리에 쾅 · drag 끌림 · face 얼굴 (학생은 grip · yank · back 만) */
  function tick(t, say) {
    const G = EV.glass, st = S().st, { f, T: C, i, h, safe, soft } = P; P.t = t; const go = (n, name) => (P.step < n ? ((P.step = n), say(name), true) : false);
    st.glass = [];
    if (t < C.grip) { while (C.hit[P.hits] && t >= C.hit[P.hits][0]) { P.hits++; const [x, y] = spot(i, P.x, h * .87, .13); G.breath(i, x, y + .03, .62, .3); } }
    /* 화면에 그려진 손바닥 바로 그 자리 · 크기 · 기울기로 김을 닦음(화면팀 11, js/touch.js). 미끄러지면 지나온 길도 닦임 */
    [0, 1].forEach((s) => { const p = f.palms && f.palms[s], w = P.was || (P.was = []); if (!p || !p.on) { w[s] = null; return; } const b = EV.touch.box(f, s), a = w[s] || b; if (!w[s] || a.x !== b.x || a.y !== b.y || P.fog !== P.hits) G.rub(b.side === "L" ? 0 : 1, A.palm, a.x, a.y, b.x, b.y, b.w, b.rot, 0, !s); w[s] = b; }); P.fog = P.hits;
    if (t >= C.grip) go(1, "grip");
    if (t >= C.grip && t < C.yank) { f.y = .13; f.tilt = 0; f.breath = .02 * Math.sin(t * 13); }
    /* 돌아봄: 승강기 불까지 잠깐 나갔다 들어오면 이미 뒤를 보고 있음(종이처럼 도는 모습을 보이지 않음) */
    if (t >= C.turn && !P.dropped) { f.palms = null; f.noArm = false; f.amp = f.run = 0; f.armF = 0; f.who = f.rig = P.who + "-b"; f.turn = 1; f.y = .2; f.fade = t < C.turn + .16 ? 1 : 0; }
    if (!safe && t >= C.touch) go(2, "touch");
    if (t >= C.yank && !P.snap) { P.want = true; }
    if (P.snap && !P.dropped) { P.dropped = true; P.gone = t; st.figs = st.figs.filter((x) => x !== f); f.y = -9; go(3, "yank"); }
    if (!safe && !soft && t >= C.bang) {
      const [x, y] = PATH(cl((t - C.bang - .16) / (C.drag - .16)));
      if (go(4, "thud")) { G.rub(i, A.palm, x, y, x, y, HAND, ROT(0), .62, !!i); G.splat(i, x, y - .03, .95, -1.57); P.at = [x, y]; }
      else if (t < C.bang + C.drag) { if (t > C.bang + .16) go(5, "drag"); if (P.at[0] !== x || P.at[1] !== y) { G.rub(i, A.palm, P.at[0], P.at[1], x, y, HAND, ROT(t - C.bang), .6 - .34 * cl((t - C.bang) / C.drag), !!i); P.at = [x, y]; } }
      else if (!P.wept) { P.wept = true; for (const [a, b, m] of [[-.2, .1, .7], [-.06, .12, .5], [.1, .1, .9], [.24, .07, .6]]) G.drip(i, x + a, y + b, m); }
      if (t >= C.face) go(6, "face");
    }
    if ((safe || soft) && t >= C.yank + .9) go(4, "back");
    st.cab = t < C.lamp ? P.cab : t < C.end - .05 ? P.cab * (t > C.turn && t < C.turn + .16 ? .1 : t > C.bang && t < C.bang + .07 && !safe && !soft ? .15 : 1 - .34 * ss((t - C.lamp) / (C.grip - C.lamp))) : P.cab;
    G.show([[i, (g, w, hh, py, up) => {
      if (P.want && !P.snap) { P.snap = G.mk(w / 2, hh / 2); if (!safe) { eyes(g, w, hh); fingers(g, w, hh); } P.snap.getContext("2d").drawImage(g.canvas, 0, 0, w / 2, hh / 2); return; }
      if (!P.dropped) { if (!safe && t >= C.turn) { eyes(g, w, hh); fingers(g, w, hh); } return; } if (P.over) return; smear(g, w, hh); if (safe || soft) return; if (t >= C.face) { g.save(); face(g, w, hh, py, up); g.restore(); } g.save(); palm(g, w, hh); g.restore();
    }]]);
    return (safe || soft) && t > C.yank + .9 ? 0 : t < C.lamp ? 0 : Math.min(5, 1 + Math.floor((t - C.lamp) / (C.grip - C.lamp) * 5));
  }
  return { T, SAFE, looks, begin, tick, get now() { return P; } };
})();
