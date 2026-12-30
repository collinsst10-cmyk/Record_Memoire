/**
 * 심야 승강기 — 손이 유리에 닿은 자리(화면팀 11, 콜린스 2026-12-31 「귀신 손 자리랑 손자국 자리랑 다르면 어색하지 않나」)
 * 손자국을 정해 둔 자리에 찍지 않고, 화면에 그린 손을 매 장면 재서 그 자리 · 크기 · 기울기 · 때에 그 손 그림의 모양으로 남김
 *   닿아 있는 동안 = 손에 가려 안 보임 → 미끄러지면 지나온 길에 끌린 자국 → 떼면 자국이 다 보임. 문짝에 붙으므로 문이 움직이면 함께 움직임
 *   frame()                         game.js 가 매 장면 부름. 사람(st.figs)의 palms 중 유리에 닿은 손을 기록
 *   set(key, h) · off(key)           사람이 아닌 손(유리에 붙은 얼굴의 손 등). h {pic, x, z, w, h, rot, flip, who, blood, k}. x z 는 손 그림 가운데 x · 아래 끝 z(m, 문 가운데 바닥이 0)
 *   at(f, s) · at(key)               그 손바닥 가운데가 유리의 어디인지 {side, x, y}. EV.marks.add 에 그대로 넣어 피 · 금을 손 밑에 둠
 *   box(f, s)                       손 그림이 유리의 어디에 얼마만 한지 {side, x, y, w, rot}. 두고 온 주민은 taken.js 가 이것으로 김을 닦음(frame 은 그 주민을 건너뜀)
 *   pull(f, {slide, side, slow, blood})   손이 갑자기 끌려감: 있던 자리에서 아래(slide m) · 옆(side m)으로 slow 초 동안 끌린 자국을 남기고 뗌
 * 손 그림을 바꾸면 PICS 한 줄만 고침(자국 모양은 그림에서 저절로 나옴)
 */
window.EV = window.EV || {};
EV.touch = (function () {
  /* wrist 이 아래(그림 높이의 비율)는 손목이라 자국이 안 남음 · mid 손바닥 가운데 · pad [어두움, 폭] 이보다 밝은 곳(유리에 눌려 하얘진 살)이 진하게 찍힘 */
  const PICS = {
    palm: { wrist: .865, mid: [.47, .66], pad: [150, 45] },
    mon: { wrist: .895, mid: [.47, .74], pad: [150, 45] },
  };
  const live = {}, S = () => EV.stage; let ids = 0;
  /** 손 그림(캔버스)을 등록 */
  function pic(name, img) { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0); PICS[name].img = c; }
  /** 괴물 손: 손바닥 그림의 손가락을 길게 늘이고 새끼손가락을 없앰(크고 네 손가락 = 괴물) */
  function looks(palm) {
    pic("palm", palm); const W = 451, cut = 262, k = 1.62, H = 640 + Math.round(cut * (k - 1)), a = document.createElement("canvas"); a.width = W; a.height = 640; let g = a.getContext("2d"); g.drawImage(palm, 0, 0); g.globalCompositeOperation = "destination-out"; g.beginPath(); for (const [x, y] of [[352, 250], [395, 120], [451, 120], [451, 260], [384, 350], [366, 300]]) g.lineTo(x, y); g.fill();
    const c = document.createElement("canvas"); c.width = W; c.height = H; g = c.getContext("2d"); g.drawImage(a, 0, 0, W, cut, 0, 0, W, cut * k); g.drawImage(a, 0, cut, W, 640 - cut, 0, cut * k, W, 640 - cut); pic("mon", c);
    const t = document.createElement("canvas"), z = 72; t.width = z; t.height = Math.round(z * H / W); g = t.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, t.width, t.height); const I = g.getImageData(0, 0, t.width, t.height), d = I.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.pow((d[i] + d[i + 1] + d[i + 2]) / 3 / 190, 2.1), y = (i / 4 / t.width | 0) / t.height, q = .62 + .38 * Math.min(1, y * 3); d[i] = 140 * v * q; d[i + 1] = 138 * v * q; d[i + 2] = 118 * v * q; d[i + 3] = d[i + 3] > 120 ? 255 : 0; } g.putImageData(I, 0, 0); S().put("hand:mon", t); PICS.mon.ratio = H / W;
  }
  /** 화면의 자리(m) → 그쪽 문짝 유리 안의 자리 0~1. 문이 열린 만큼 뺌 */
  function spot(x, z, sd) { const T = S(), W = EV.fx.win(), s = sd || (x < 0 ? "L" : "R"), m = s === "L" ? -1 : 1, top = W.z1 || T.TOP * .918, low = W.z0 || T.TOP * .3; return { side: s, x: ((x - m * T.st.door * T.HW) / T.KX - (m * W.x - W.w / 2)) / W.w, y: (top - z) / (top - low) }; }
  const mid = (h, sd) => { const q = PICS[h.pic].mid, r = h.rot || 0, a = (q[0] - .5) * h.w * (h.flip ? -1 : 1), b = (.5 - q[1]) * h.h; return spot(h.x + a * Math.cos(r) + b * Math.sin(r), h.z + h.h / 2 + b * Math.cos(r) - a * Math.sin(r), sd); };
  function set(key, h) {
    let o = live[key]; const p = spot(h.x, h.z + h.h / 2, o && o.side); if (p.x < -.35 || p.x > 1.35) return off(key);
    if (!o) o = live[key] = EV.marks.add("touch", Object.assign({ on: true, path: [], rot: 0, flip: false, who: "man", k: 1 }, h, p)); if (!o) return;
    o.h0 = h; if (h.blood) o.blood = true; const l = o.path[o.path.length - 1]; if (!l || Math.abs(l[0] - p.x) > .002 || Math.abs(l[1] - p.y) > .0006) { o.path.push([p.x, p.y]); EV.marks.stir(); }
  }
  function off(key) { const o = live[key]; if (!o) return; delete live[key]; EV.marks.lift(o); }
  const key = (f, s) => (f.tid = f.tid || ++ids) + "_" + s;
  /** 그려진 손 하나의 자리. stage.js 의 손 그리기와 같은 값 */
  const hand = (f, s) => { const p = f.palms[s], who = f.hand === "mon" ? "mon" : "man"; return { pic: who === "mon" ? "mon" : "palm", who, x: f.x * S().KX + p.x, z: p.z - .012, w: p.w, h: p.h, rot: p.rot || 0, flip: !s, k: p.k0 || 1, blood: p.blood }; };
  function frame() {
    const st = S().st, keep = new Set(), T = EV.taken && EV.taken.now; if (!st.move) for (const f of st.figs) if (f.palms && f.y < .6 && !(T && T.f === f)) f.palms.forEach((p, s) => { if (p && p.on) { const k = key(f, s); keep.add(k); set(k, hand(f, s)); } });
    for (const k in live) if (/^\d+_/.test(k) && !keep.has(k) && !live[k].go) off(k);
    for (const k in live) { const o = live[k], g = o.go; if (!g) continue; const q = Math.min(1, (st.t - g.t) / g.sec), e = q * q * (3 - 2 * q); set(k, Object.assign({}, g.h, { x: g.h.x + g.dx * e, z: g.h.z - g.dz * e })); if (q >= 1) off(k); }
  }
  function pull(f, o = {}) { if (!f.palms) return; f.palms.forEach((p, s) => { const h = hand(f, s), k = key(f, s); if (o.blood) h.blood = true; set(k, h); if (live[k]) live[k].go = { t: S().st.t, sec: o.slow || .3, dx: o.side || 0, dz: (o.slide || 0) * (s ? 1 : .9), h }; }); }
  /** 그려진 손 그림이 유리의 어디에 얼마만 하게 있는지 {side, x, y 그림 가운데, w 유리 너비에 대한 비율, rot}. 김을 닦는 데(taken.js) 씀 */
  const box = (f, s) => { const h = hand(f, s); return Object.assign(spot(h.x, h.z + h.h / 2, f.x < 0 ? "L" : "R"), { w: h.w / (EV.fx.win().w * S().KX), rot: h.rot }); };
  const at = (f, s) => { const h = typeof f === "object" ? hand(f, s) : live[f] && live[f].h0; return h ? mid(h, h.x < 0 ? "L" : "R") : null; };
  return { PICS, looks, spot, set, off, at, box, frame, pull, begin() { for (const k in live) delete live[k]; }, get live() { return live; } };
})();
