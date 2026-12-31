/**
 * 심야 승강기 — 태운 괴물이 덮치는 장면(화면팀 10, 콜린스 「괴물이 덮치는 장면 연출도 필요함」 2026-12-31)
 * 게임 화면 위에 얹는 캔버스 한 장(#pounce). 문틀 · 버튼 판까지 덮어 승강기 안으로 넘어온 것처럼 보임. 도트 수는 게임 화면과 같음
 * 순서(초)는 T. 불이 돌아오며 덮침 → 부딪힘 → 그 모습 그대로 검붉게 멈춤 → 멈춘 그림(still)이 결과 화면의 배경이 되어 끊기지 않음
 * LOOK 에 괴물마다 한 줄: from 어디서(front · top · below) · 그림. 그림이 없는 괴물은 선 그림의 윗몸을 키워 씀. 겹 그림은 scripts/elevator/pounce.py 로 구움
 * 덜 놀라게: 천천히 반쯤만 다가오고 흔들림 · 벌어지는 입 없음

 * 새 그림으로 바꿔 끼우기: 그 괴물 줄에 pose: ["파일 이름", 얼굴 가운데 x, y, 얼굴 높이] 를 적으면 겹 그림 대신 그 한 장이 덮침(img/pounce/). 천장 · 바닥 것은 z 의 파일만 바꿈
 */
window.EV = window.EV || {};
EV.pounce = (function () {
  const T = { hush: .4, dark: .3, leap: .26, hold: .62, red: .5, soft: .8 };          // 정적 · 불 꺼짐 · 덮침 · 붙들림 · 검붉은 화면(글이 나오기 전) · 덜 놀라게의 다가옴
  const LOOK = {
    noface: { act: "clerk", z: "park-x-z", c: .5 }, grin: { z: "grin-z", c: .5, cloth: "#8b8d88" }, big: { z: "cello-x-z", c: .5, wide: 1.25, cloth: "#4a4a4a" }, smile: { z: "guard-x-z", c: .5 }, slide: { z: "guard-x-z", c: .5 },
    back: { z: "granny-z", c: .42, cloth: "#66645f" },                                       // 뒤로 걷던 할머니는 덮칠 때 처음으로 얼굴을 보임
    /* 빨간 마스크(캐릭터팀 11): 문턱을 넘은 뒤 등이 나갔다 들어오면 이미 코앞. 멀리서 커지지 않음. own: EASY.pounce 가 꺼져 있어도 나옴 · T 는 이 괴물만의 초 */
    mask: { own: true, pose: ["mask", 268, 190, 375], T: { dark: .16, leap: .1, hold: .62 } },
    white: { act: "white", z: "white-z", c: .485 },                                                // 눈이 뒤집힌 남자(굽는 곳 scripts/elevator/white.py)
    hat: { z: "hat-z", pose: ["hat-z", 176, 188, 92], cloth: "#3a3833" },
    ceil: { from: "top", z: "ceil-z", cloth: "#7c7c78" }, hand: { from: "below", z: "hand-up-z" },
  };
  const C = (x) => Math.max(0, Math.min(1, x)), im = {}, V = "?v=1";
  const img = (n, src) => im[n] || (im[n] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(im[n] = i); i.onerror = () => { im[n] = null; ok(null); }; i.src = src + V; }));
  const art = (n) => img("p:" + n, `img/pounce/${n}.webp`), who = (n) => img("w:" + n, `img/who/${n}.webp`);
  let cv, g, now = null, still = null;
  const own = (o) => !!(LOOK[o.kind] || {}).own;
  /** only: 스스로 켜 둔 괴물(own)의 그림만 받음 */
  function looks(only) { cv = document.createElement("canvas"); cv.id = "pounce"; cv.hidden = true; cv.setAttribute("aria-hidden", "true"); document.body.append(cv); g = cv.getContext("2d"); if (only) return Promise.all(Object.values(LOOK).filter((v) => v.own).map((v) => art(v.pose[0]))); return Promise.all(["noface-arm", ...new Set(Object.values(LOOK).flatMap((v) => [v.z, ...(v.pose ? [v.pose[0]].filter(Boolean) : []), ...(v.act ? ["body", "head", "arm"].map((p) => v.act + "-" + p) : [])]))].map(art)); }
  /** 덮치기 전(정적 동안)에 그 괴물의 그림을 받아 둠 */
  const ready = (o) => { return LOOK[o.kind] ? null : who(o.who); };
  const pic = (i, x, y, w, h) => { if (i && i.width) g.drawImage(i, Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  /** 괴물마다 소매 색과 죽은 살빛. 얼굴 없는 회사원은 원래 팔 */
  const arms = {};
  function sleeve(o) {
    const L = LOOK[o.kind] || {}, I = im["p:noface-arm"]; if (!I) return I; const n = L.z || "dup"; if (arms[n]) return arms[n]; const q = document.createElement("canvas"); q.width = 460; q.height = 660; const b = q.getContext("2d"); b.drawImage(I, 0, 0);
    if (L.cloth) { b.globalCompositeOperation = "color"; b.fillStyle = L.cloth; b.fillRect(0, 0, 460, 326); b.globalCompositeOperation = "soft-light"; b.globalAlpha = .8; b.fillRect(0, 0, 460, 326); b.globalAlpha = 1; }
    b.globalCompositeOperation = "color"; b.fillStyle = "rgb(120 126 122/.7)"; b.fillRect(0, 326, 460, 334); b.globalCompositeOperation = "destination-in"; b.drawImage(I, 0, 0); return (arms[n] = q);
  }
  /** 어깨(x0, y0)에서 손 가운데(x1, y1)까지. s 손 크기. 그림은 460 x 660, 어깨 (238, 0) · 손 (238, 500) */
  function arm(I, x0, y0, x1, y1, s, flip) {
    if (!I || !I.width) return; const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(x0 - x1, y1 - y0), k = Math.max(L / 500, s * .62); g.save(); g.translate(x1, y1); g.rotate(a);
    { const r = 92 * s, y = -(500 - 326) * s - 326 * k + r * .5, G = g.createRadialGradient(0, y - r * .3, r * .2, 0, y, r); G.addColorStop(0, "#1b1f25"); G.addColorStop(1, "#07090b"); g.fillStyle = G; g.beginPath(); g.arc(0, y, r, 0, 7); g.fill(); }          // 소매 끝이 잘려 보이지 않게 둥근 어깨
    g.scale(flip ? -s : s, 1);
    g.drawImage(I, 0, 0, 460, 326, -238, -(500 - 326) * s - 326 * k + 2, 460, 326 * k); g.drawImage(I, 0, 324, 460, 336, -238, -(500 - 324) * s, 460, 336 * s); g.restore();          // 소매는 거리만큼 늘어나고 손은 그대로
  }
  /** 선 그림에서 머리를 떼어 씀(전용 그림이 없는 괴물). 고친 그림(-z)이 없는 「방금 태운 사람」은 눈만 까맣게 */
  const made = {}, stand = (o) => { const L = LOOK[o.kind], r = EV.RIG[o.who] || EV.RIG[o.rig]; return L ? [im["p:" + L.z], L.c] : [im["w:" + o.who], r ? r.c : .5]; };
  function face(o) {
    const n = LOOK[o.kind] ? o.kind : o.who; if (made[n]) return made[n]; const [I, c0] = stand(o); if (!I || !I.width) return null; const c = I.width * c0, q = document.createElement("canvas"); q.width = 124; q.height = 114; const b = q.getContext("2d"); b.drawImage(I, c - 62, 0, 124, 114, 0, 0, 124, 114);
    if (!LOOK[o.kind]) { b.globalCompositeOperation = "source-atop"; b.fillStyle = "rgb(22 30 30/.5)"; b.fillRect(0, 0, 124, 114); for (const e of [-1, 1]) { const x = 62 + e * 14, G = b.createRadialGradient(x, 56, 2, x, 56, 15); G.addColorStop(0, "#020202"); G.addColorStop(.55, "rgb(2 2 2/.92)"); G.addColorStop(1, "rgb(2 2 2/0)"); b.fillStyle = G; b.fillRect(x - 16, 40, 32, 32); b.fillStyle = "#d9d6c6"; b.fillRect(x - 1, 56, 2, 2); } }
    b.globalCompositeOperation = "destination-in"; const G = b.createLinearGradient(0, 94, 0, 110); G.addColorStop(0, "#000"); G.addColorStop(1, "rgb(0 0 0/0)"); b.fillStyle = G; b.fillRect(0, 0, 124, 114); return (made[n] = q);
  }
  /** p 덮친 정도 0~1 · e 부딪힌 뒤의 초(전이면 -1) · t 흔들림용 시각 */
  function paint(o, p, e, t) {
    const w = cv.width, h = cv.height, tall = h > w, L = LOOK[o.kind] || {}, U = tall ? w / 270 : h / 285, z = Math.pow(p, 2.1), grow = e > 0 ? .12 * (1 - Math.exp(-e * 3)) : 0, k = (.3 + .7 * z + grow) * U * (o.soft ? .74 : 1), q = C(p * 1.3);
    const j = e >= 0 && !o.soft ? Math.exp(-e * 4.2) * 7 + 1.1 : 0, jx = Math.sin(t * 71) * j * U, jy = Math.cos(t * 59) * j * U, cx = w * (tall ? .47 : .5) + jx, cy = h * (tall ? .335 : .43) + jy, A = sleeve(o), S = (x, y) => [cx + x * k, cy + y * k];
    /* 손이 닿는 곳: 왼손은 아래 왼쪽, 오른손은 버튼 판을 덮음 */
    const R = tall ? [[-98, 276], [106, 236]] : [[-160, 96], [176, 78]], reach = (i) => { const [x, y] = R[i > 0 ? 1 : 0]; return [cx + (i * 34 + (x - i * 34) * q) * k * (1 + grow * .3), cy + (60 + (y - 60) * q) * k + jy * .8]; }, hs = (tall ? .56 : .46) * k * (.62 + .38 * q);
    if (L.from === "top") {                                                 // 천장에서 거꾸로 쏟아져 내려옴. 두 손이 얼굴보다 먼저
      const I = im["p:ceil-z"], s = k * 1.5, dn = Math.min(1, z * 1.15); if (!I || !I.width) return; const y1 = cy + 70 * k, y = y1 * dn - 40 * U * (1 - dn);          // y: 얼굴 가운데. 원본 얼굴 (384, 510)
      for (const i of [-1, 1]) { const x = i > 0 ? 100 : -92, Y = (i > 0 ? 200 : 268) * k; arm(A, cx + i * 74 * k, -30 * U, cx + x * k * (.6 + .4 * q), (cy + Y) * Math.min(1, q * 1.05) + jy, hs, i > 0); }
      g.drawImage(I, 180, 130, 410, 510, cx - 204 * s, y - 380 * s, 410 * s, 510 * s); return;
    }
    if (L.from === "below") { const I = im["p:hand-up-z"], s = k * (tall ? .86 : .62), H = 640 * s, y = h + (cy + 100 * k - H * .4 - h) * Math.min(1, z * 1.1); pic(I, cx - 417 * s * .5, y, 417 * s, H); return; }          // 바닥에서 솟아 화면을 움켜쥠
    if (L.own) {                                                             // 두 손까지 화면 폭에 가득. 짧게 치솟고, 부딪힌 뒤에는 떨며 조금씩 더 밀고 들어옴
      const I = im["p:" + L.pose[0]], [, fx, fy] = L.pose; if (!I || !I.width) return; const a = 1 - (1 - p) ** 3, s = e > 0 ? Math.exp(-e * 5) : 1, m = (tall ? w * 1.05 / I.width : h * 1.02 / I.height) * (.93 + .07 * a + grow * .45);
      g.save(); g.translate(cx + w * (tall ? .03 : 0), h * (tall ? .375 : .3) + (1 - a) * h * .13 + jy); g.rotate((e >= 0 ? Math.sin(t * 47) * .022 * s : (1 - a) * .05)); g.drawImage(I, -fx * m, -fy * m, I.width * m, I.height * m); g.restore();
      const G = g.createLinearGradient(0, h * .66, 0, h * .9); G.addColorStop(0, "rgb(3 4 4/0)"); G.addColorStop(1, "rgb(3 4 4/.97)"); g.fillStyle = G; g.fillRect(0, h * .66, w, h * .34); return;
    }
    if (L.pose) { const I = im["p:" + L.pose[0]], [, fx, fy, fh] = L.pose, m = 150 * k / fh; pic(I, cx - fx * m, cy - fy * m, I ? I.width * m : 0, I ? I.height * m : 0); return; }          // 덮치는 자세 그림 한 장으로 바꿔 끼움
    const [I, c] = stand(o), W = L.wide || 1;
    if (I && I.width) {                                                      // 윗몸은 크게 숙여 들어오고 다리는 아직 문턱에: 아래로 갈수록 작아지는 몸
      const y0 = cy + 62 * k, y1 = Math.max(h * .985, y0 + 10), n = Math.ceil(y1 - y0), a = 96, sx = 1.5; for (let y = 0; y < n; y++) { const v = y / n, f = Math.pow(v, .82), m = k * (sx * (1 - f) + .74 * f); g.drawImage(I, 0, a + (636 - a) * f, I.width, 1.6, Math.round(cx - I.width * c * m * W + (f * -6) * U), Math.round(y0 + y), Math.round(I.width * m * W), 1); }
      g.globalCompositeOperation = "source-atop"; const G = g.createLinearGradient(0, y0, 0, y1); G.addColorStop(0, "rgb(4 6 7/.25)"); G.addColorStop(.35, "rgb(4 6 7/.55)"); G.addColorStop(1, "rgb(4 6 7/.86)"); g.fillStyle = G; g.fillRect(0, y0, w, h); g.globalCompositeOperation = "source-over";
    }
    const one = (i) => { const [x0, y0] = S(i * 92 * W, 112); arm(A, x0, y0, ...reach(i), hs, i > 0); };
    one(-1); one(1); { const B = face(o), s = k * 1.95, [x, y] = S(0, 0); pic(B, x - 62 * s, y - 60 * s, 124 * s, 114 * s); }
  }
  /** 검붉게 멈춘 화면. 아래는 결과 글이 놓이게 어두워짐 */
  function freeze(o) {
    const w = cv.width, h = cv.height, m = document.createElement("canvas"); m.width = w; m.height = h; const b = m.getContext("2d", { willReadFrequently: true }); b.drawImage(document.querySelector("#cv"), 0, 0, w, h); b.fillStyle = "rgb(0 0 0/.35)"; b.fillRect(0, 0, w, h); b.drawImage(cv, 0, 0);
    const D = b.getImageData(0, 0, w, h), d = D.data, cx = w * (h > w ? .46 : .5), cy = h * (h > w ? .33 : .4), R = Math.min(w, h) * (h > w ? .95 : .9), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, l = (d[i] * .35 + d[i + 1] * .5 + d[i + 2] * .15) / 255, v = C(1.12 - Math.pow(Math.hypot(x - cx, (y - cy) * .9) / R, 2)) * C((h * (h > w ? .62 : .66) - y) / (h * .2)), u = Math.pow(l, .92) * v, q = B[(y & 3) * 4 + (x & 3)] / 16 - .5; d[i] = 5 + Math.round((u * 205 + q * 7) / 7) * 7; d[i + 1] = 6 + Math.round((u * u * 96 + u * 34 + q * 5) / 6) * 6; d[i + 2] = 7 + Math.round((u * u * 84 + u * 26 + q * 5) / 6) * 6; }
    b.putImageData(D, 0, 0); return m;
  }
  /** o {kind, who, rig, soft, t}. 부딪히는 순간 o.onHit, 검붉게 멈추는 순간 o.onRed */
  function start(o) { const C0 = document.querySelector("#cv"); const fine = (LOOK[o.kind] || {}).pose || (LOOK[o.kind] || {}).act ? 2 : 1; cv.style.imageRendering = fine > 1 ? "auto" : ""; cv.width = C0.width * fine; cv.height = C0.height * fine;          // 새 그림은 두 배 곱게
    g.imageSmoothingEnabled = true; still = null; now = Object.assign({ leap: o.soft ? T.soft : ((LOOK[o.kind] || {}).T || T).leap }, o); cv.hidden = false; }
  /** 몸짓이 있는 괴물(js/act.js): 문틀을 붙들고 넘어와 함께 넘어짐 → 암전 .2초 → 검붉게 멈춘 얼굴 */
  function play(o, t) {
    const w = cv.width, h = cv.height, A = EV.act, css = getComputedStyle(document.documentElement), d = h / innerHeight, v = (n) => parseFloat(css.getPropertyValue(n)) * d, a = "p:" + LOOK[o.kind].act + "-", u = t - o.t;
    if (!o.bg) { o.bg = document.createElement("canvas"); o.bg.width = w; o.bg.height = h; const b = o.bg.getContext("2d"); b.imageSmoothingEnabled = false; b.drawImage(document.querySelector("#cv"), 0, 0, w, h); }
    const show = (x) => A.draw({ g, w, h, u: x, im: (n) => im[a + n], bg: o.bg, door: { x: v("--door-l"), w: v("--door-w"), floor: v("--floor-y"), ppm: w / 540 * 438 } }), end = o.soft ? T.soft : A.T.hit + A.T.fall;
    if (!o.hit && u >= (o.soft ? T.soft * .9 : A.T.hit)) { o.hit = true; o.at = t; o.onHit && o.onHit(); }
    if (u < end && !o.skip) return show(o.soft ? Math.min(.24, u * .3) : u);
    if (!o.dark) { o.dark = t; o.onRed && o.onRed(); show(o.soft ? .24 : .55); g.setTransform(1, 0, 0, 1, 0, 0); still = freeze(o); g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); }
    if (o.skip || t - o.dark >= .2) { o.red = t; g.drawImage(still, 0, 0); }
  }
  function tick(t) {
    if (!now || now.red) return; if (LOOK[now.kind] && LOOK[now.kind].act) return play(now, t); const o = now, u = t - o.t, e = u - o.leap; g.clearRect(0, 0, cv.width, cv.height);
    if (e >= 0 && !o.hit) { o.hit = true; o.onHit && o.onHit(); }
    paint(o, C(u / o.leap), e >= 0 ? e : -1, t);
    if (e >= ((LOOK[o.kind] || {}).T || T).hold || o.skip) { o.red = t; still = freeze(o); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(still, 0, 0); o.onRed && o.onRed(); }
  }
  /** 누르면 건너뜀. 연달아 누르던 손에 걸리지 않게 부딪히고 조금 지난 뒤부터 */
  const skip = (t) => { if (now && now.hit && t - (now.at || now.t + now.leap) > .25) now.skip = true; }, done = (t) => !now || (now.red && (now.skip || t - now.red >= T.red));
  const clear = () => { now = null; if (cv) cv.hidden = true; }, forget = () => { clear(); still = null; };
  return { T, LOOK, own, looks, ready, start, tick, skip, done, clear, forget, get still() { return still; }, set still(v) { still = v; } };
})();
