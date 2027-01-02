/**
 * 심야 승강기 — 문틈에 끼인 손가락(화면팀 6, 콜린스 2026-12-31 「셋 다 넣자」)
 * 괴물을 두고 맞게 닫을 때 가끔: 닫히는 문틈으로 손가락 넷이 들어와 문을 잡음 → 문이 잠깐 걸려 버팀 → 쾅 닫히며 셋은 빠지고 하나가 떨어짐 → 그 판 동안 문턱에 남아 가끔 까딱임
 *   arm(clock)          닫기 시작할 때 부름(이번에 끼임)     hold(d, clock) 문이 닫히는 값을 받아 걸리는 동안 붙잡아 둠
 *   begin()             새 판(떨어진 손가락도 치움)          draw(t, api)   stage 가 부름
 * 시민에게는 쓰지 않음. 「덜 놀라게」면 부르지 않음
 */
window.EV = window.EV || {};
EV.finger = (function () {
  const JAM = .045, WAIT = .62, SNAP = .07, LIE = 5;                       // 걸리는 틈 · 버티는 초 · 마저 닫히는 초 · 한 판에 남는 수
  const C = 60;
  let grab = null, now = 0, on = null, down = [], cb = {}, cache = {};
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const make = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); f((x, y, q) => { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), 1, 1); }, g); return c; };
  const SKIN = { h: "#c2b9ae", m: "#968e85", d: "#635c56", e: "#1f1c1a" };          // 문틀을 짚은 손가락(튀어나오기 전 신호 peep)에만 씀
  /** 손가락 하나를 점으로. rot 전체 방향 · a b 마디가 굽은 각 · cut 잘린 끝. 밑동이 (cx, cy) */
  function bone(p, cx, cy, rot, a, b, L, cut, k = 1) {
    /* 마디가 하나 더 많음: 사람 손이 아님 */ const seg = [[L * .3, rot, 3.3], [L * .27, rot + a, 3], [L * .23, rot + a + b * .6, 2.8], [L * .2, rot + a + b * 1.3, 2.5]], pt = [[cx, cy]]; for (const [l, r] of seg) { const [x, y] = pt[pt.length - 1]; pt.push([x + Math.cos(r) * l, y + Math.sin(r) * l]); }
    const hit = (x, y) => { let v = 9, s = 0, f = 0; seg.forEach(([l, r, q], i) => { const [x0, y0] = pt[i], [x1, y1] = pt[i + 1], dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t) / (q * k + (Math.abs(t - 1) < .16 && i < 3 ? .42 : 0)); if (d < v) { v = d; s = i; f = t; } }); return [v, s, f]; };
    const n = Math.ceil(L + 5); for (let y = Math.floor(cy - n); y <= cy + n; y++) for (let x = Math.floor(cx - n); x <= cx + n; x++) {
      const [v, s, f] = hit(x, y); if (v > 1.42) continue; if (v > 1) { p(x, y, SKIN.e); continue; }
      const up = hit(x, y - 1.6)[0] > .95, lo = hit(x, y + 1.4)[0] > .95, fold = s < 3 && f > .93; let c = up ? SKIN.h : lo || fold ? SKIN.d : SKIN.m;
      if (s === 3 && f > .45 && f < .98 && v < .62 && !lo) c = f > .8 ? "#2a2620" : "#4a4336";                                // 때 낀 긴 손톱
      if (cut && s === 0 && f < .2) c = f < .07 ? (v < .4 ? "#b9ac92" : "#3a0809") : v < .55 ? "#6b1110" : "#470b0b";        // 잘린 끝: 뼈와 마른 피
      p(x, y, c);
    }
  }
  /** 떨어진 손가락 한 자세. 문을 잡은 손 그림의 손가락 하나를 떼어 두 마디로 굽힘. 잘린 끝은 마른 피와 뼈 */
  function pose(api, rot, a, b, L) {
    const q = Math.round(rot * 14), i = Math.round((a + b) * 6), n = `fd${L}_${q}_${i}`; if (cache[n] && api.has(n)) return n; cache[n] = 1;
    api.tex(n, make(C * 2, C * 2, (p, g) => { if (!IMG.gap) return; const [I] = ink("gap", "#8f8c80"), y = .537 * I.height, h = .228 * I.height, W = L * 2 * 1.05, H = W * h / I.width, m = .52; g.imageSmoothingQuality = "high"; g.translate(C, C); g.rotate(q / 14 + Math.PI); g.translate(W * .02, 0);
      const cap = (x) => { for (const [r, c] of [[.4, "#2c0607"], [.31, "#5a0f0e"], [.15, "#a99b80"], [.07, "#4a1a14"]]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, 0, H * r * .5, H * r, 0, 0, 7); g.fill(); } };
      g.drawImage(I, I.width * m, y, I.width * (.97 - m), h, 0, -H / 2, W * (.97 - m), H); cap(W * (.94 - m)); g.rotate(-i / 6 * .5); g.drawImage(I, 0, y, I.width * (m + .05), h, -W * m, -H / 2, W * (m + .05), H); })); return n;
  }
  function arm(t) { on = t ? { t, at: 0, off: 0 } : null; }          // 0 이면 이번에는 안 끼임
  /** 문틀 옆에 먼저 걸리는 손끝(튀어나오기 전의 단서). v 0~1 · s 1 오른쪽 · -1 왼쪽 */
  let edge = null; const peep = (v, s) => { edge = v ? [v, s] : null; };
  /* ---------- 문을 열려는 손(화면팀 11, 콜린스 2026-12-31 「엘베 열려는 손도 다양하게 해봐」) ----------
     PICS 손 그림: edge 그림에서 문 가장자리가 오는 곳(가로 비율). 그 왼쪽은 문짝 앞면에 걸친 손가락, 오른쪽은 틈 너머의 손목 · 소매 · rows 손가락 네 개가 나뉘는 세로 자리. 새 그림이 오면 여기 한 줄과 GRABS 의 pic 만 바꿈
     GRABS 괴물(kind)마다: tone 살빛(곱함. 그 괴물의 몸 색과 어둡기에 맞춤) · gray 핏기를 뺀 정도 0~1 · free 그 사람의 팔이 아님(목줄 끝의 손) · hands [{s -1 왼쪽 문짝 1 오른쪽, z 높이 m, d 나오는 때(초), way, size 손의 세로 m, sq [길이, 굵기], rot}]
       way  each 손가락이 하나씩 걸침 · clench 한 번에 움켜쥠 · grope 더듬다가 잡음 · seep 틈으로 천천히 스며 나옴 */
  const PICS = { gap: { src: "who/gap-hand", edge: 1, rows: [0, .25, .537, .765, 1] }, paw: { src: "who/chang-paw", edge: 1, rows: [0, .28, .585, .81, 1] } };
  const GRABS = {
    noface: { tone: "#e1f0f6", gray: 0.48, hands: [{ s: -1, z: 1.27, way: "each", sq: [1.35, .9] }, { s: 1, z: 1.08, d: .55, way: "each", sq: [1.35, .9] }] },                    // 마르고 젖은 손이 하나씩
    white: { tone: "#cfc9ba", gray: 0.5, hands: [{ s: 1, z: 1.14, way: "clench" }, { s: -1, z: 1.22, d: .4, way: "clench" }] },                                                      // 눈이 뒤집힌 남자
    hat: { tone: "#c3c0bb", gray: 0.72, hands: [{ s: -1, z: 1.2, way: "clench" }, { s: 1, z: 1.24, way: "clench" }] },          // 모자 쓴 여자(캐릭터팀 13): 얼굴과 같은 잿빛
    grin: { tone: "#e8dbc9", gray: 0.36, hands: [{ s: -1, z: 1.2, way: "clench" }, { s: 1, z: 1.24, way: "clench" }] },                                                            // 두 손으로 벌림
    dup: { tone: "#beb8b1", gray: 0.6, hands: [{ s: 1, z: 1.16, way: "clench" }, { s: -1, z: 1.3, d: .3, way: "clench" }] },
    smile: { tone: "#afaba4", gray: 0.64, hands: [{ s: 1, z: 1.05, way: "clench", size: .25, sq: [1, 1.1] }] },                                                                     // 한 손으로 점잖게
    back: { tone: "#ddccb6", gray: 0.32, hands: [{ s: -1, z: 1.02, way: "grope", size: .2, sq: [1.1, .85], rot: .12 }, { s: 1, z: .94, d: .75, way: "grope", size: .2, sq: [1.1, .85], rot: .12 }] },   // 등을 돌린 채 더듬음
    big: { tone: "#bebab6", gray: 0.56, hands: [{ s: -1, z: 1.78, way: "each", size: .36, sq: [1.25, 1] }, { s: 1, z: 1.62, d: .35, way: "each", size: .36, sq: [1.25, 1] }] },        // 훨씬 높은 데에 훨씬 큰 손
    ceil: { tone: "#c5d2cc", gray: 0.56, hands: [{ s: -1, z: 1.9, way: "each", size: .25, sq: [1.6, .8], rot: -1.05 }, { s: 1, z: 1.96, d: .4, way: "each", size: .25, sq: [1.6, .8], rot: -1.05 }] },   // 문 위쪽에서 거꾸로
    hand: { free: true, tone: "#ebe5db", gray: 0.6, hands: [{ s: -1, z: .36, way: "grope", size: .25, sq: [1.5, .85], rot: .25 }] },                                                               // 문턱 바로 위
    low: { tone: "#b8c0bc", gray: 0.56, hands: [{ s: 1, z: .34, way: "clench", size: .26, sq: [1.4, 1], rot: .3 }, { s: -1, z: .46, d: .25, way: "clench", size: .26, sq: [1.4, 1], rot: .2 }] },
    wire: { tone: "#828483", gray: 0.76, hands: [{ s: -1, z: 1.2, way: "clench", size: .36, sq: [1, 1.25] }] },
    press: { tone: "#d2ddd9", gray: 0.56, hands: [{ s: -1, z: 1.45, way: "seep", size: .2, sq: [2.1, .5] }, { s: 1, z: 1.1, d: .3, way: "seep", size: .2, sq: [2.1, .5] }] },
    horde: { tone: "#c5bea6", gray: 0.4, hands: [[-1, 1.5, 0, .2], [1, 1.28, .1, .25], [-1, 1.12, .17, .24], [1, .86, .3, .19], [-1, .72, .36, .23], [1, 1.62, .48, .2]].map(([s, z, d, size], i) => ({ s, z, d, size, way: i % 3 ? "clench" : "grope", rot: (i % 3 - 1) * .16 })) },
  }; Object.assign(GRABS, { rope: GRABS.wire, crawl: GRABS.low, sliver: GRABS.press, bend: GRABS.low });          // 튀어나오는 셋 · 뒤로 꺾인 주민(팔이 아래로 늘어져 있음)
  /** 문을 잡은 손(game.js 의 버티기). v null 이면 놓음 · o {kind 새로 잡음, q 0~1 문이 닫혀 가는 정도(클수록 손가락이 하나씩 미끄러짐), jerk CLOSE 를 누른 순간 1} */
  const grip = (v, o = {}) => { if (v == null) { grab = null; return; } if (o.kind !== undefined || !grab) grab = { t: now, G: Object.assign({}, GRABS[o.kind] || GRABS.grin, o.hands ? { hands: o.hands } : {}), q: 0, jerk: 0 }; if (o.q != null) grab.q = o.q; if (o.jerk != null) grab.jerk = o.jerk; };
  /** 지금 문을 잡고 있는 손의 높이 [왼, 오른](m, 없으면 null). fx.js 의 pry 가 팔을 여기까지 이음 */
  const at = () => (grab && grab.G.free ? [null, null] : [-1, 1]).map((s) => { const h = grab && grab.G.hands.find((h) => h.s === s && !h.out && now - grab.t >= (h.d || 0)); return h ? h.z + pose4(h, now - grab.t - (h.d || 0), 0, 0).dz : null; });
  /** 손 하나의 지금 모습: e 손가락마다 나온 정도, dz 높이가 옮겨 간 만큼, k 크기 */
  function pose4(h, u, q, jerk) {
    let e, dz = 0, k = 1; const w = h.way;
    if (w === "each") e = [0, 1, 2, 3].map((j) => ss((u - (3 - j) * .13) / .11));
    else if (w === "grope") { const n = u < .2 ? 0 : u < .42 ? 1 : 2, v = u - [0, .2, .42][n]; dz = [.17, -.11, 0][n]; e = [0, 1, 2, 3].map((j) => (n < 2 ? .75 * Math.sin(Math.min(1, v / .2) * Math.PI) * (j % 2 ? 1 : .8) : ss((v - j * .025) / .09))); }
    else if (w === "seep") e = [0, 1, 2, 3].map((j) => ss((u - j * .07) / .55));
    else { e = [1, 1, 1, 1].map(() => ss(u / .06)); k = 1.18 - .18 * ss(u / .16); }
    return { e: e.map((v, j) => v * (1 - .5 * ss((q - .6 - .09 * j) / .1)) * (1 - .1 * jerk)), dz, k };
  }
  const IMG = {}, inked = {};
  async function looks() { await Promise.all(Object.keys(PICS).map((n) => new Promise((ok) => { const i = new Image(); i.onload = () => { IMG[n] = i; ok(); }; i.onerror = ok; i.src = `img/${PICS[n].src}.webp?v=2`; }))); }
  /** 살빛을 입힌 손 그림과 그 그림자 */
  function ink(n, tone, gray = 0) { const key = n + tone + gray; if (inked[key]) return inked[key]; const I = IMG[n], mk = (f) => { const c = document.createElement("canvas"); c.width = I.width; c.height = I.height; const g = c.getContext("2d"); g.drawImage(I, 0, 0); f(g); g.globalCompositeOperation = "destination-in"; g.drawImage(I, 0, 0); return c; };
    return (inked[key] = [mk((g) => { g.globalCompositeOperation = "saturation"; g.fillStyle = `rgb(128 128 128/${gray})`; g.fillRect(0, 0, I.width, I.height); g.globalCompositeOperation = "multiply"; const R = PICS[n].rows; for (let j = 0; j < 4; j++) { const a = R[j] * I.height, b = R[j + 1] * I.height, v = g.createLinearGradient(I.width * .1, a, I.width * .22, b); v.addColorStop(0, "#fff"); v.addColorStop(.35, "#ececec"); v.addColorStop(.72, "#a09f9d"); v.addColorStop(1, "#5a5a59"); g.fillStyle = v; g.fillRect(0, a, I.width, b - a); }          /* 손가락마다 위는 빛, 아래는 그늘(js/relief.js 처럼 위에서 온 빛) */ g.fillStyle = tone; g.fillRect(0, 0, I.width, I.height); const q = g.createLinearGradient(I.width * PICS[n].edge, 0, 0, 0); q.addColorStop(0, "#6a6660"); q.addColorStop(.35, "#d5d2c8"); q.addColorStop(1, "#fff"); g.fillStyle = q; g.fillRect(0, 0, I.width, I.height); }), mk((g) => { g.globalCompositeOperation = "source-in"; g.fillStyle = "#050606"; g.fillRect(0, 0, I.width, I.height); })]); }
  let sheet = null;
  /** 손들을 한 장에 그려 문짝 위에 겹침. list [{h, e, dz, k}] */
  function paint(api, n, tone, list, gray = .5) {
    if (!IMG.gap) return; list.gray = gray; const { u, o, hw } = api, R = 2, W = Math.ceil(hw * 2), H = Math.ceil(u * 2.2); if (!sheet || sheet.width !== W * R || sheet.height !== H * R) { sheet = document.createElement("canvas"); sheet.width = W * R; sheet.height = H * R; } const g = sheet.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W * R, H * R); g.imageSmoothingQuality = "high"; const M = u * R;
    for (const { h, e, dz = 0, k = 1 } of list) {
      const pn = h.pic || n, P = PICS[pn], I = IMG[pn] ? pn : "gap", D = PICS[I], [pic, shade] = ink(I, h.tone || tone, h.gray == null ? list.gray : h.gray), hh = (h.size || .23) * M * k * (h.sq ? h.sq[1] : 1), ww = (h.size || .23) * M * k * pic.width / pic.height * (h.sq ? h.sq[0] : 1);
      for (const pass of [0, 1]) for (let j = 0; j < 4; j++) { if (e[j] < .04) continue; const a = D.rows[j], b = D.rows[j + 1]; g.save(); g.translate((hw + h.s * o) * R, (H - (h.z + dz) * u) * R); g.scale(-h.s, 1); g.rotate(h.rot || 0); if (!pass) { g.translate(-.007 * M, .013 * M); g.globalAlpha = .55; } g.drawImage(pass ? pic : shade, 0, a * pic.height, pic.width, (b - a) * pic.height, -D.edge * ww * e[j] + 1.5 * R, (a - .5) * hh, ww * e[j], (b - a) * hh); g.restore(); }
    }
    api.tex("grab", sheet); api.pic("grab", -W / 2, 0, W, H, 1.05, 1);
  }
  /** 놓치면서 손가락 하나가 떨어짐 */
  function fall(t) { down.push({ t, x: Math.random() < .5 ? -1 : 1, r: Math.random() * 6.3, n: Math.random() * 99, land: 0 }); if (down.length > LIE) down.shift(); }
  function hold(d, t) {
    if (!on || on.off) return d; if (!on.at) { if (d > JAM) return d; on.at = t; cb.jam && cb.jam(); }
    const e = t - on.at; if (e < WAIT) return JAM * (1 + (e > .12 && e < .5 ? .28 * Math.sin(e * 46) : 0)); const v = JAM * (1 - (e - WAIT) / SNAP); if (v > .001) return v;
    on.off = t; down.push({ t, x: Math.random() < .5 ? -1 : 1, r: Math.random() * 6.3, n: Math.random() * 99, land: 0 }); if (down.length > LIE) down.shift(); cb.snap && cb.snap(); return 0;
  }
  /**
   * api: {u 1m 의 점 수, o 문이 벌어진 점 수, sill 문턱에 놓일 높이(점, 문 아래 끝에서 위로 +), pic(이름, x, y, w, h, 밝기, 투명) x 는 가운데에서 · y 는 문 아래 끝에서 위로 잰 점(왼쪽 아래 모서리), tex, has}
   */
  function draw(t, api) {
    now = t;
    const { u, o } = api, L = Math.max(20, Math.min(28, Math.round(u * .125)));
    if (on && !(on.off && t - on.off > .3)) {                               // 문틈에서 왼쪽 문짝 앞면으로 감아쥔 손가락 넷
      const e = on.at ? t - on.at : 0, near = ss((.42 - api.door) / .3), out = on.off ? 1 - ss((t - on.off) / .12) : 1, grow = near * out;
      if (grow > .02) {
        const v = on.at && !on.off ? t - on.at : 0; paint(api, "gap", "#8f8c80", [{ h: { s: -1, z: 1.2, sq: [1.15, .95] }, e: [0, 1, 2, 3].map((j) => grow * (v ? .93 + .07 * Math.sin(v * 38 + j * 2) : 1)) }]);
      }
    }
    if (edge) { const [v, s] = edge, q = Math.max(1, Math.round(ss(v) * 6)), n = "fg" + q + "0"; if (!api.has(n)) api.tex(n, make(40, 60, (p) => { [[9, 0], [21, 1], [33, .6], [45, -1]].forEach(([y, k], i) => bone(p, 40, y + k, Math.PI + .06 * (i - 1.5) - .048 * ((i % 3) - 1), -.2, -.22, [23, 29, 28, 22][i] * q / 6, false, 1)); })); if (s > 0) api.pic(n, api.hw - 40, Math.round(u * 1.25), 40, 60, 1, 1); else api.pic(n, -api.hw + 40, Math.round(u * 1.25), -40, 60, 1, 1); }          // 문틀을 감아쥔 손끝
    if (grab) { const e = t - grab.t; paint(api, grab.G.pic || "gap", grab.G.tone, grab.G.hands.filter((h) => e >= (h.d || 0) && !(h.out && t - h.out > .16)).map((h, i) => { const p = pose4(h, e - (h.d || 0), grab.q, grab.jerk); p.h = h; if (h.out) p.e = p.e.map((v) => v * (1 - ss((t - h.out) / .14))); else if (h.tap && t - h.tap < .18) p.e = p.e.map((v) => v * (.6 + .4 * (t - h.tap) / .18)); p.dz += .0022 * Math.sin(t * 31 + i * 2); return p; }), grab.G.gray); }
    for (const f of down) {
      const e = t - f.t, H = u * 1.2, g = u * 5.2, T = Math.sqrt(2 * (H - api.sill) / g); let y, r, a = -.35, b = -.45; const X = Math.round(f.x * (api.hw - L * .8) * ss(e / (T + .5)));
      const flat = f.x > 0 ? .06 : Math.PI - .06;                       // 놓인 방향
      if (e < T) { y = H - g * e * e / 2; r = f.r + e * 9; } else { const v = e - T, b1 = .26, b2 = .14; if (!f.land) { f.land = 1; cb.land && cb.land(); } y = api.sill + (v < b1 ? 34 * v * (b1 - v) * u / 100 * 4 : v < b1 + b2 ? 26 * (v - b1) * (b1 + b2 - v) * u / 100 * 4 : 0); const end = f.r + T * 9; r = end + (flat + Math.PI * 2 * Math.ceil((end - flat) / 6.283) - end) * ss(v / (b1 + b2)); }
      const rest = e - T - .4; if (rest > 0) {                              // 까딱: 내려앉고 1초 뒤 한 번, 그 뒤로 5~9초마다 한두 번
        const P = 5 + f.n % 4, k = rest < P ? rest - 1 : (rest % P) - .4, tw = k > 0 && k < .9 ? Math.sin(k / .45 * Math.PI) ** 2 * (k < .45 ? 1 : rest < P || f.n % 3 < 1 ? .7 : 0) : 0, s = flat < 1 ? -1 : 1; a = s * (.3 + .55 * tw); b = s * (.4 + .75 * tw);
        if (!api.has("fpud")) api.tex("fpud", make(26, 7, (p) => { for (let y = 0; y < 7; y++) for (let x = 0; x < 26; x++) { const q = Math.hypot((x - 13) / 12, (y - 3.5) / 3.2) + Math.sin(x * 1.9) * .13; if (q < 1) p(x, y, q > .75 ? "#240406" : x % 7 < 2 && y === 2 ? "#6e1411" : "#430809"); } })); const w = Math.round(26 * Math.min(1, .3 + rest / 6)); api.pic("fpud", X + (flat < 1 ? -L * .5 : L * .5) - w / 2 | 0, Math.round(y) - 5, w, 5, 1, .9);
      }
      api.pic(pose(api, r, a, b, L), X - C / 2, Math.round(y) - C / 2, C, C, 1, 1);
    }
  }
  return { GRABS, PICS, looks, at, arm, hold, grip, peep, fall, draw, begin() { on = grab = edge = null; down = []; }, on(o) { cb = o; }, get held() { return !!grab; }, get snapped() { return !!(on && on.off); }, get busy() { return !!(on && !(on.off)); }, get count() { return down.length; } };
})();
