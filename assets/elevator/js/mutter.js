/**
 * 심야 승강기 — 유리 앞에서 중얼거림(화면팀 3, 연구팀 13 의 부탁 2026-12-31. 첫 판 10층, cues 의 pane: "mutter")
 * 문을 치지 않음. 눈은 깜박이지 않고 이쪽을 보고, 입만 빠르게 움직임. 몸과 얼굴 반쪽은 어둠. 사람에 붙어 있어서 내려가면 층과 함께 창 위로 사라짐(페이드 없음)
 * 그림을 바꿀 때: img/who/이름.webp 를 바꾸고(이름-z 는 문 앞에서 변한 뒤의 얼굴) 아래 FACE 의 자리만 다시 잼. 모두 그림 높이에 대한 비율(왼쪽 위가 0). 다른 괴물도 한 줄 더하면 됨
 *   eye [눈 높이, 왼눈 x, 오른눈 x, 반지름] · mouth [입 높이, 가운데 x, 반너비, 입꼬리가 올라간 만큼] · chin 턱 끝 · lit 눈 · 입 밝기 · side 그림 속 밝은 쪽(-1 왼쪽, 없으면 선 자리를 따름)
 * 소리: A.mutter(true) 입이 움직이기 시작 · A.mutter(0~1) 멀어지는 정도 · A.mutter(false) 끝
 */
window.EV = window.EV || {};
EV.mutter = (function () {
  const FACE = {
    "guard-x": { eye: [.097, .1385, .181, .0165], mouth: [.1385, .1595, .0265, .010], chin: .168, lit: [.62, .6] },
    "guard-z": { eye: [.0985, .134, .183, .02], mouth: [.139, .158, .036, .016], chin: .165, lit: [2.6, 1.7], side: -1 },
  };
  /* 입 모양 [벌어진 만큼, 너비] · 밝기 단계(걸어오며 어두워짐). 초 */
  const OPEN = .0125, SHAPE = [[0, 1], [.35, 1.04], [.7, .92], [1, .72], [.5, .62], [.2, .86]], DIM = 5, NEAR = .48, T = { still: .5, talk: 1.6 };
  let on = null, made = "";
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /** 그림 한 장 → 어둠에 묻히고 입 모양이 바뀐 그림. dark 0~1, s 입 모양, side 밝은 쪽(-1 왼쪽) */
  function paint(I, F, s, dark, side) {
    const w = I.width, h = I.height, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(I, 0, 0);
    const im = g.getImageData(0, 0, w, h), d = im.data, src = d.slice(), [my, mx, mw, bend] = F.mouth.map((v) => v * h), chin = F.chin * h, O = SHAPE[s][0] * OPEN * h, W = SHAPE[s][1], [ey, e0, e1, er] = F.eye.map((v) => v * h);
    const px = (x, y, k) => src[((Math.max(0, Math.min(h - 1, y)) | 0) * w + Math.max(0, Math.min(w - 1, x | 0))) * 4 + k];
    if (s) for (let y = Math.floor(my - bend - 6); y < Math.min(h, chin + O + h * .012); y++) for (let x = Math.floor(mx - mw * 1.7); x <= mx + mw * 1.7; x++) {
      const i = (y * w + x) * 4; if (x < 0 || x >= w || !src[i + 3]) continue; const r = (x - mx) / mw, a = Math.abs(r), wx = mx + (x - mx) / (1 + (W - 1) * ss((1.7 - a) / .8)), u = Math.min(1, Math.abs(wx - mx) / mw), o = O * Math.sqrt(1 - u * u) * (a < 1.7 ? 1 : 0), jaw = O * ss((1.7 - a) / 1), line = my - bend * u * u, up = o * .22;
      let q; const y0 = line - up, y1 = line + o - up;
      if (y < y0) q = y + up * ss((y - (my - bend - 6)) / 8); else if (y < y1 && o > .6) { const z = (y - y0) / (y1 - y0), t = z < .28 && u < .6 ? 34 : 7; d[i] = t; d[i + 1] = t * .9; d[i + 2] = t * .78; continue; }          // 벌어진 속은 어둡고 윗니만 조금
      else q = y - jaw * (1 - .55 * ss((y - chin) / (h * .02))) + (jaw - (o - up)) * ss(1 - (y - y1) / 6) ;
      for (let k = 0; k < 3; k++) d[i + k] = px(wx, q, k);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!d[i + 3]) continue; const L = .32 * d[i] + .58 * d[i + 1] + .1 * d[i + 2], b = (a, z) => Math.exp(-(((x - a) / (er * 1.05)) ** 2 + ((y - z) / (er * .62)) ** 2)), near = side * (x - mx) > 0 ? 1 : 0;
      const half = .5 + .5 * Math.tanh((side * (x - mx) + h * .003) / (h * .0075)), ax = Math.abs(x - mx) / (h * .034), ay = y / h;          // 얼굴 가운데에서 빛이 끊김. 밝은 쪽도 이마는 모자 그늘, 턱 아래는 어둠
      const face = ss((1.12 - ax) / .5) * ss((ay - .078) / .022) * ss((F.chin + O / h * .8 - ay) / .012 + .6), e = Math.max(b(e0, ey), b(e1, ey)), m = Math.exp(-(((x - mx) / (mw * 1.05)) ** 4) - ((y - my - O * .4) / (h * .012 + O * .5)) ** 4);
      const k = .03 + (ay < .09 ? .11 * half * ss((ay - .035) / .03) : 0) + face * (half * F.lit[1] * .72 + .035) + e * (half * .22 + (1 - half) * F.lit[0] * .62) + m * F.lit[1] * (half * .3 + (1 - half) * .4), K = 1 + (k - 1) * dark, C = 1 - .8 * dark;          // 색을 빼고 젖은 회색으로
      d[i] = (L + (d[i] - L) * C) * K; d[i + 1] = (L + (d[i + 1] - L) * C) * K * (1 - .02 * dark); d[i + 2] = (L + (d[i + 2] - L) * C) * K * (1 - .05 * dark);
    }
    g.putImageData(im, 0, 0); return c;
  }
  /** 그 사람의 그림으로 단계와 입 모양을 만들어 올림. 이미 만들었으면 그대로 */
  function ready(f, side) {
    const S = EV.stage, z = f.rig + "-z", who = f.at && FACE[z] && S.img("w:" + z) ? z : f.base || f.who, F = FACE[who], I = F && S.img("w:" + who), rig = EV.RIG[who] && EV.body.CUT[who] ? who : who.replace(/-z$/, ""); if (!I || !EV.RIG[rig]) return false; side = F.side || side; if (made === who + side) return true;
    const set = (k, c) => { EV.RIG[k] = EV.RIG[rig]; EV.body.CUT[k] = EV.body.CUT[rig]; S.put("w:" + k, c); S.put("b:" + k, EV.body.cut(k, c)); };
    for (let i = 1; i < DIM; i++) set("mutd" + i, paint(I, F, 0, i / DIM, side)); SHAPE.forEach((s, i) => set("mut" + i, paint(I, F, i, 1, side))); made = who + side; return true;
  }
  /** 앞으로 기운 만큼 창 밖으로 밀려나지 않게 자리를 당김 */
  const put = (f, x) => x * (1.9 + f.y - (f.loom || 0)) / (1.9 + f.y);
  /** 유리 앞으로 다가오며 어둠에 묻힘(q 0~1) */
  const dim = (f, q) => { const i = Math.min(DIM, Math.round(q * DIM)); if (i) f.who = i < DIM ? "mutd" + i : "mut0"; f.rv = 1; if (f.grim) { f.grim = Math.min(f.grim, 1 - q); f.pitch = 0; } f.glow = 1.05 + .3 * q; f.loom = NEAR * ss((q - .35) / .65); };
  function start(f, x, t, soft) { on = { f, t, n: t, x, y: f.y, soft }; const A = EV.sound; A && A.mutter && A.mutter(true); }
  function stop() { if (!on) return; on = null; const A = EV.sound; A && A.mutter && A.mutter(false); }
  /** 매 장면. 내려가는 동안에도 계속하고, 창 위로 사라지면 스스로 멈춤 */
  function tick(t, st) {
    if (!on) return; const f = on.f, m = st.move, A = EV.sound, up = m && t > m.t + .1 ? Math.min(1, (st.q || 0) * 1.2) : 0; if (!st.figs.includes(f) || up >= 1) return stop();
    if (t >= on.n) { const e = t - on.t, rest = Math.sin(e * 2.1) + Math.sin(e * 3.7 + 1) > 1.45; let k; do k = rest ? Math.random() < .5 ? 0 : 5 : (Math.random() * SHAPE.length) | 0; while (!rest && k === on.k); on.k = k; f.who = "mut" + k; on.n = t + (on.soft ? .15 : .075) + Math.random() * .07; }
    f.x = on.x + .004 * Math.sin((t - on.t) * 1.3); f.y = on.y - .012 * Math.sin((t - on.t) * 1.9); f.x = put(f, f.x); f.loom = NEAR * (1 + .12 * ss((t - on.t) / 2.5)); f.amp = f.run = 0; f.rv = 1; if (A && A.mutter && up) A.mutter(Math.min(1, up));
  }
  return { ready, dim, put, start, stop, tick, paint, FACE, T };
})();
