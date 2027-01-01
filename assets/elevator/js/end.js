/**
 * 심야 승강기 — 끝 화면의 장면(기획팀 2 의 구성, 프로젝트 폴더 elevator/result/). 게임 화면과 같은 점 크기 · 같은 색 단계로 찍음
 * good 새벽 로비로 걸어 나감 · bad 두고 온 주민이 문 앞에 서 있음 · stop 닫히다 멈춘 문틈. 로비 그림은 img/screen, 못 읽으면 lobby() · hallway()
 */
window.EV = window.EV || {};
EV.end = (function () {
  const W = 640, H = 225;
  let x, s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  const r = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); }, poly = (p, f) => { x.fillStyle = f; x.beginPath(); p.forEach((v) => x.lineTo(...v)); x.fill(); };
  const grain = (a, b, w, h, n, al) => { for (let i = 0; i < n; i++) r(a + R() * w | 0, b + R() * h | 0, 2, 2, R() < .5 ? `rgba(0,0,0,${al})` : `rgba(170,200,190,${al * .35})`); };
  const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/who/${n === "miss-w" ? "miss" : n}.webp?v=7`; });
  /** 주민의 그림을 검은 윤곽으로. rim 가장자리 빛, eyes 눈빛 */
  async function person(who, cx, by, h, col, rim, eyes) {
    const im = await load(who); if (!im) return; const k = EV.EASY && EV.PEOPLE[who] ? EV.PEOPLE[who][1] / 1.75 : 1; h *= k; const w = im.width * h / im.height, c = document.createElement("canvas"); c.width = Math.ceil(w) + 4; c.height = Math.ceil(h) + 4;
    const g = c.getContext("2d"), put = (dx, dy, f) => { const t = document.createElement("canvas"); t.width = c.width; t.height = c.height; const q = t.getContext("2d"); q.drawImage(im, 2, 2, w, h); q.globalCompositeOperation = "source-in"; q.fillStyle = f; q.fillRect(0, 0, t.width, t.height); g.drawImage(t, dx, dy); };
    if (rim) { put(-1.6, 0, rim); put(1.6, 0, rim); put(0, -1.6, rim); } put(0, 0, col); x.drawImage(c, cx - w * EV.RIG[who].c - 2, by - h - 2);
    if (eyes) { x.fillStyle = eyes; for (const d of [-1, 1]) x.fillRect(cx + d * h * .02 - 1.3, by - h * .93, 2.6, 2.6); }
  }
  /* ---------- 세로 그림(캐릭터팀 1, 608×1080. 가로는 이름 뒤에 -w, 1280×720): 첫 화면 · 1층 로비 셋(새벽 · 아침 · 안개, 구도가 같음) ----------
   * 화면을 덮게 놓고 왼쪽 위 모서리는 화면 밖으로. up 은 아래가 글자 자리라 위로 올리는 정도 */
  const AW = 608, AH = 1080, pics = {}, pic = (n) => pics[n] || (pics[n] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pics[n]; ok(null); }; i.src = `img/screen/${n}.webp?v=1`; }));
  const fit = (w, h, big, up) => { const k = Math.max(w / AW / .86, h * big / AH); return { k, w: AW, h: AH, x: (w - AW * k) / 2, y: -Math.min(AH * k - h, up * AH * k) }; };
  const fitW = (w, h, side = .5) => { const k = Math.max(w / 1280 * 1.13, h / 720 * 1.13), y = 720 * k - h; return { k, w: 1280, h: 720, x: (w - 1280 * k) * side, y: -Math.min(y, .2 * 720 * k) }; };
  /** 로비 그림의 열린 문: 가운데 · 바닥 · 높이(2.35m) */
  const TALL = { name: "", x: 304, y: 605, h: 173, fit: (w, h) => fit(w, h, 1.1, .19) }, WIDE = { name: "-w", x: 640, y: 422, h: 208, fit: fitW };
  const dots = (g, w, h) => { const D = g.getImageData(0, 0, w, h), d = D.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < h; y++) for (let a = 0; a < w; a++) for (let c = 0, i = (y * w + a) * 4, t = B[(y & 3) * 4 + (a & 3)] / 16; c < 3; c++) d[i + c] = Math.floor(d[i + c] / 8.5 + t * .8 + .1) * 8.5; g.putImageData(D, 0, 0); };
  const plate = (im, w, h, F) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, F.x, F.y, F.w * F.k, F.h * F.k); return c; };
  function lobby(bad) {
    const g = x.createLinearGradient(0, 0, 0, 210); g.addColorStop(0, "#0b1211"); g.addColorStop(1, "#1a2624"); r(0, 0, W, 225, g);
    poly([[0, 0], [250, 38], [250, 172], [0, 240]], "#16211f"); poly([[640, 0], [390, 38], [390, 172], [640, 240]], "#131d1b"); poly([[0, 0], [640, 0], [390, 38], [250, 38]], "#0a100f");
    poly([[250, 172], [390, 172], [640, 240], [0, 240]], "#18201e"); poly([[0, 150], [250, 115], [250, 172], [0, 240]], "#102019"); poly([[640, 150], [390, 115], [390, 172], [640, 240]], "#0e1c17");
    /* 불 꺼진 경비실 창 · 게시판과 빈 의자 */
    poly([[60, 62], [200, 72], [200, 122], [60, 138]], "#050908"); poly([[66, 67], [196, 76], [196, 118], [66, 132]], "#0d1716"); poly([[128, 72], [131, 72], [131, 126], [128, 126]], "#050908");
    poly([[430, 72], [520, 62], [520, 112], [430, 110]], "#0a100f"); poly([[434, 76], [516, 66], [516, 108], [434, 106]], "#1d2925"); poly([[450, 160], [540, 178], [540, 186], [450, 166]], "#080d0c"); for (const a of [456, 492, 532]) r(a, 164 + (a - 456) * .2, 4, 26, "#080d0c");
    const o = x.createLinearGradient(0, 44, 0, 172); (bad ? ["#1b2a30", "#2c4147", "#131c1e"] : ["#51707f", "#c9a98a", "#56605c"]).forEach((v, i) => o.addColorStop(i / 2, v)); r(256, 44, 128, 128, o);
    for (let i = 0; i < 7; i++) { const h = 22 + R() * 26 | 0; r(256 + i * 19, 126 - h, 16, h, bad ? "#1c2b2f" : "#64716f"); } r(256, 126, 128, 46, bad ? "#1a272a" : "#6b6c64");
    if (bad) for (let i = 0; i < 5; i++) { const q = x.createLinearGradient(0, 80 + i * 18, 0, 110 + i * 18); q.addColorStop(0, "rgb(96 130 136/0)"); q.addColorStop(.5, "rgb(96 130 136/.16)"); q.addColorStop(1, "rgb(96 130 136/0)"); r(256, 80 + i * 18, 128, 30, q); }
    [[250, 38, 6, 134], [384, 38, 6, 134], [250, 38, 140, 6], [250, 62, 140, 3]].forEach((v) => r(...v, "#050808"));
    poly([[256, 65], [228, 60], [228, 186], [256, 172]], "#26343080"); poly([[384, 65], [412, 60], [412, 186], [384, 172]], "#26343080"); r(228, 60, 2, 126, "#050808"); r(410, 60, 2, 126, "#050808");
    poly([[256, 172], [384, 172], [450, 226], [190, 226]], bad ? "rgba(90,125,130,.12)" : "rgba(240,205,165,.24)"); grain(0, 0, W, 225, 1300, .2);
  }
  function stuck() {
    r(0, 0, W, 225, "#0c1413"); r(180, 14, 280, 211, "#050808"); r(188, 22, 128, 203, "#1b2826"); r(324, 22, 128, 203, "#182422"); r(303, 22, 34, 203, "#010202"); for (const a of [200, 344]) { r(a, 40, 92, 70, "#0c1312"); r(a + 3, 43, 86, 64, "#1f2d2a"); }
    r(299, 22, 4, 203, "#2c3b37"); r(337, 22, 4, 203, "#2c3b37"); for (let i = 0; i < 4; i++) r(333 - i % 2 * 2, 104 + i * 8, 16 - (i === 3) * 5, 5, "#7f8a80"); r(312, 78, 3, 3, "#eefaf4"); r(324, 78, 3, 3, "#eefaf4");
    r(496, 20, 86, 190, "#111a18"); r(508, 30, 62, 30, "#050505"); const n = EV.cab.digits(EV.stage.st.num, 3); x.globalAlpha = .75; x.drawImage(n, 539 - n.width / 2, 35); x.globalAlpha = 1; for (let i = 0; i < 6; i++) { x.fillStyle = "#24312e"; x.beginPath(); x.arc(524 + i % 2 * 30, 84 + (i / 2 | 0) * 34, 10, 0, 7); x.fill(); }
    grain(0, 0, W, 225, 1800, .22); const g = x.createRadialGradient(320, 100, 30, 320, 100, 330); g.addColorStop(0, "rgba(0,0,0,.05)"); g.addColorStop(1, "rgba(0,0,0,.8)"); r(0, 0, W, 225, g);
  }
  /** 가로 실패 화면: 닫히다 멈춘 문틈을 잡은 손가락과 눈 */
  async function jam(F) {
    const k = F.k, X = F.x + 639 * k, im = await load("gap-hand"), n = EV.cab.digits(EV.stage.st.num, 1), z = 60 * k / n.width; x.drawImage(n, F.x + 1027 * k - n.width * z / 2, F.y + 207 * k - n.height * z / 2, n.width * z, n.height * z);
    if (im) { const h = 150 * k, w = im.width * h / im.height; x.drawImage(im, X - w + 14 * k, F.y + 300 * k, w, h); } x.fillStyle = "#eefaf4"; for (const e of [-1, 1]) x.fillRect(X + e * 6 * k - 2 * k, F.y + 236 * k, 4 * k, 4 * k);
  }
  /** 세로 실패 화면: 어둠 속에 크게 다가온 얼굴과, 내가 태운 모습의 작은 사진. mon = [그림, 짝이 되는 주민] */
  async function face(g, w, sh, top, mon) {
    const W3 = EV.tale.SIZE[mon[1]] && EV.tale.K[mon[1]]; if (W3) { const I = await load(W3.to); if (I) { const [cx, cy, z] = W3.end, h = w * 1.02, k = h / (z * I.height), y = top + 8; g.fillStyle = "#040505"; g.fillRect(0, 0, w, sh); g.imageSmoothingEnabled = false; g.save(); g.beginPath(); g.rect(0, y, w, h); g.clip(); g.drawImage(I, w * .56 - cx * I.width * k, y + h * .5 - cy * I.height * k, I.width * k, I.height * k); const G = g.createLinearGradient(0, y + h * .62, 0, y + h); G.addColorStop(0, "rgb(4 5 5/0)"); G.addColorStop(1, "rgb(4 5 5/1)"); g.fillStyle = G; g.fillRect(0, y, w, h); g.restore(); return photo(g, w, top, mon); } }          // 세계 귀신(js/tale.js): 변한 모습 그대로
    const [who, rig] = mon, up = who === "ceil", blank = up || ["hat-x", "park-x", "lg-white", "rope", "sliver", "crawl", "gasp", "drag-edge"].includes(who), F0 = await load(blank ? who : rig), P0 = await load(who); if (!F0 || !P0) return; const F = EV.bust(blank ? who : rig, F0), P = EV.bust(who, P0); const c = F.width * EV.RIG[rig].c, k = w * .78 / 124, X = w * .6, Y = top + 8, near = who === "lg-white" && await load("../pounce/white-head"), Z = near ? 3 : 1, a = document.createElement("canvas"); a.width = 124 * Z; a.height = 150 * Z;          // near: 가까운 얼굴 그림이 따로 있으면 그것을 곱게
    const q = a.getContext("2d"); q.scale(Z, Z); if (near) q.drawImage(near, 12, -2, 320 * .31, 420 * .31); else q.drawImage(F, up ? 322 : c - 62, up ? 452 : who === "hat-x" ? 40 : 0, 124, 150, 0, 0, 124, 150); q.globalCompositeOperation = "source-atop";
    if (!blank) { for (const e of [-1, 1]) { const x = 62 + e * 14, G = q.createRadialGradient(x, 56, 2, x, 56, 15); G.addColorStop(0, "rgb(2 2 2/1)"); G.addColorStop(.55, "rgb(2 2 2/.92)"); G.addColorStop(1, "rgb(2 2 2/0)"); q.fillStyle = G; q.fillRect(x - 16, 40, 32, 32); q.fillStyle = "#e9e6d6"; q.fillRect(x - 1, 57, 2, 2); } }
    let L = q.createRadialGradient(80, 62, 8, 74, 66, 70); L.addColorStop(0, "rgb(20 26 26/.12)"); L.addColorStop(.5, "rgb(8 11 11/.55)"); L.addColorStop(1, "rgb(3 4 4/.97)"); q.fillStyle = L; q.fillRect(0, 0, 124, 150); L = q.createLinearGradient(0, 96, 0, 148); L.addColorStop(0, "rgb(3 4 4/0)"); L.addColorStop(1, "rgb(3 4 4/1)"); q.fillStyle = L; q.fillRect(0, 0, 124, 150);
    g.fillStyle = "#040505"; g.fillRect(0, 0, w, sh); g.imageSmoothingEnabled = !!near; g.drawImage(a, X - 62 * k, Y, 124 * k, 150 * k); for (let i = 0; i < 150; i++) { const y = Y + R() * 150 * k, x = X + (R() - .5) * 130 * k; g.fillStyle = R() < .7 ? "rgb(0 0 0/.5)" : "rgb(150 165 160/.1)"; g.fillRect(x | 0, y | 0, 1, 4 + R() * 14 | 0); }
    photo(g, w, top, mon, P);
  }
  /** 왼쪽 위의 작은 사진: 내가 태운 모습 */
  async function photo(g, w, top, [who, rig], P) {
    P = P || await load(who); if (!P) return; const up = who === "ceil";
    const pw = Math.round(w * .24), ph = Math.round(pw * 1.36), m = P.height * .5 / ph, cc = P.width * ((EV.tale.K[who] || {}).face || EV.RIG[EV.RIG[who] ? who : rig].c), px = Math.round(w * .05), py = Math.round(top + 10); g.fillStyle = "#77827c"; g.fillRect(px - 2, py - 2, pw + 4, ph + 4); g.fillStyle = "#1a2322"; g.fillRect(px, py, pw, ph); g.imageSmoothingEnabled = true; g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip(); if (up) g.drawImage(P, 224, 200, 320, 435, px, py, pw, ph); else g.drawImage(P, cc - pw * m / 2, -10, pw * m, ph * m, px, py, pw, ph); g.restore();
  }
  /** 심연의 나쁜 결말(js/abyss.js): 첫 화면의 그 복도(fr-hall). 등 밑에 제복 입은 사람 하나 */
  async function last(cv) {
    const C = document.querySelector("#cv"), w = cv.width = C.width, h = cv.height = C.height, g = cv.getContext("2d", { willReadFrequently: true }), im = await pic("fr-hall"), k = Math.max(w / 585, h * .86 / 1266), X = w / 2, Y = -h * .16; g.fillStyle = "#050707"; g.fillRect(0, 0, w, h); if (!im) return; g.imageSmoothingQuality = "high"; g.drawImage(im, X - 292 * k, Y, 585 * k, 1266 * k);
    x = g; g.save(); g.translate(X, Y + 838 * k); g.scale(k, k); await person("guard", 0, 0, 172, "#050808", "#1b2725"); g.restore(); const f = g.createLinearGradient(0, h * .5, 0, h * .66); f.addColorStop(0, "rgba(5,7,7,0)"); f.addColorStop(1, "#050707"); g.fillStyle = f; g.fillRect(0, 0, w, h); dots(g, w, h);
  }
  /** cv 화면 전체 캔버스. 점 수는 게임 화면과 같게 */
  async function draw(cv, kind, aboard, left, mon) {
    const big = document.createElement("canvas"); big.width = W * 2; big.height = H * 2; x = big.getContext("2d"); x.scale(2, 2); s = 11; const C0 = document.querySelector("#cv"), L = C0.height > C0.width ? TALL : WIDE, fog = kind === "bad" ? await pic("fog" + L.name) : kind === "stop" && L === WIDE ? await pic("stop-w") : null; if (kind === "last") return last(cv);
    if (fog) { big.width = C0.width * 2; big.height = C0.height * 2; const F = L.fit(big.width, big.height), u = L.h / 128 * F.k; x.imageSmoothingQuality = "high"; x.drawImage(fog, F.x, F.y, F.w * F.k, F.h * F.k); if (kind === "stop") await jam(F); else x.setTransform(u, 0, 0, u, F.x + L.x * F.k - 320 * u, F.y + L.y * F.k - 172 * u); } else
    if (fog) ; else if (kind === "stop") stuck(); else lobby(kind === "bad");
    if (kind === "good") { const P = [[326, 186, 92], [276, 194, 112], [304, 166, 74], [348, 166, 78], [372, 190, 98]]; for (const i of [2, 3, 0, 4, 1]) if (aboard[i]) await person(aboard[i], ...P[i], "#121a1a", "#a8987e"); }
    if (kind === "bad") { const P = [[319, 178, 106], [366, 178, 90], [276, 180, 92], [344, 164, 80], [296, 164, 80]]; for (const i of [4, 3, 2, 1, 0]) if (left[i]) await person(left[i], fog ? 320 + (P[i][0] - 320) * .8 : P[i][0], P[i][1], P[i][2], "#030506", "#2b3c3f", "#eefaf4"); }
    const C = document.querySelector("#cv"), w = cv.width = C.width, h = cv.height = C.height, g = cv.getContext("2d", { willReadFrequently: true }), sh = Math.round(h * .6), k = Math.max(w / W, sh / H); g.fillStyle = "#050707"; g.fillRect(0, 0, w, h);
    const dot = innerHeight / h, top = (parseFloat(getComputedStyle(document.body).paddingTop) || 0) / dot; g.imageSmoothingQuality = "high"; const CS = kind === "curse" && EV.inside.still; const S = kind === "stop" && EV.pounce && EV.pounce.still; if (S && S.width % w === 0 && S.width / w === S.height / h) { const m = S.width / w; if (m > 1) { cv.width = w * m; cv.height = h * m; g.setTransform(m, 0, 0, m, 0, 0); g.imageSmoothingQuality = "high"; } g.drawImage(S, 0, 0, w, h); if (h > w && mon) await photo(g, w, top, mon); } else if (CS) g.drawImage(CS, 0, 0, w, h); else if (kind === "stop" && h > w && mon) await face(g, w, sh, top, mon); else if (fog) g.drawImage(big, 0, 0, w, h); else g.drawImage(big, (w - W * k) / 2, 0, W * k, H * k); const f = g.createLinearGradient(0, sh * .78, 0, sh); f.addColorStop(0, "rgba(5,7,7,0)"); f.addColorStop(1, "#050707"); g.fillStyle = f; g.fillRect(0, 0, w, sh); g.fillStyle = "#050707"; g.fillRect(0, sh, w, h - sh);
    const D = g.getImageData(0, 0, w, sh), d = D.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < sh; y++) for (let a = 0; a < w; a++) for (let c = 0, i = (y * w + a) * 4, t = B[(y & 3) * 4 + (a & 3)] / 16; c < 3; c++) d[i + c] = Math.floor(d[i + c] / 8.5 + t * .8 + .1) * 8.5; g.putImageData(D, 0, 0);
  }
  /* ---------- 성공: 1층에 내려 준 주민들이 새벽 문밖으로 걸어 나감(기획: 결말.md). 태운 사람만.  ---------- */
  const EYE = 1.5, FAR = 6;
  function hallway(w, h, F, hy) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; x = c.getContext("2d"); s = 11; const P = (X, Y, z) => [w / 2 + X * F / z, hy + (EYE - Y) * F / z], q = (f, ...p) => poly(p.map((v) => P(...v)), f), lin = (a, b, ...v) => { const g = x.createLinearGradient(...a, ...b); v.forEach((k, i) => g.addColorStop(i / (v.length - 1), k)); return g; }, N = .45, R0 = 2.15, T = 2.95;
    r(0, 0, w, h, "#0a100f"); q(lin(P(0, 0, FAR), P(0, 0, 1.6), "#6d6f63", "#262e29", "#141a18"), [-R0, 0, FAR], [R0, 0, FAR], [R0, 0, N], [-R0, 0, N]); q(lin(P(0, T, FAR), P(0, T, 1.8), "#3a4642", "#111917"), [-R0, T, FAR], [R0, T, FAR], [R0, T, N], [-R0, T, N]);
    for (const e of [-1, 1]) { q(lin(P(e * R0, 1, FAR), P(e * R0, 1, 2), "#59655c", "#1d2724"), [e * R0, 0, FAR], [e * R0, T, FAR], [e * R0, T, N], [e * R0, 0, N]); q(lin(P(e * R0, 1, FAR), P(e * R0, 1, 2), "#33493b", "#11201a"), [e * R0, 0, FAR], [e * R0, 1.15, FAR], [e * R0, 1.15, N], [e * R0, 0, N]); q("#0c1311", [e * R0, 1.13, FAR], [e * R0, 1.19, FAR], [e * R0, 1.19, N], [e * R0, 1.13, N]); q("#0b1210", [e * R0, 0, FAR], [e * R0, .12, FAR], [e * R0, .12, N], [e * R0, 0, N]); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const a = 3.4 + i * .36, y = 1.3 + j * .24; q("#0d1513", [-R0, y, a], [-R0, y + .21, a], [-R0, y + .21, a + .32], [-R0, y, a + .32]); q(i * j % 4 === 1 ? "#5b665c" : "#48534b", [-R0, y + .02, a + .03], [-R0, y + .19, a + .03], [-R0, y + .19, a + .29], [-R0, y + .02, a + .29]); q("#0d1513", [-R0, y + .13, a + .08], [-R0, y + .15, a + .08], [-R0, y + .15, a + .24], [-R0, y + .13, a + .24]); }       // 우편함
    q("#070c0b", [R0, 1.25, 3.3], [R0, 2.15, 3.3], [R0, 2.15, 4.9], [R0, 1.25, 4.9]); q("#16211f", [R0, 1.31, 3.4], [R0, 2.09, 3.4], [R0, 2.09, 4.8], [R0, 1.31, 4.8]); q("#070c0b", [R0, 1.25, 4.07], [R0, 2.15, 4.07], [R0, 2.15, 4.13], [R0, 1.25, 4.13]);          // 불 꺼진 경비실
    for (let z = 1.2; z < FAR; z += .8) q("rgb(0 0 0/.22)", [-R0, 0, z], [R0, 0, z], [R0, 0, z + .025], [-R0, 0, z + .025]); for (let i = -3; i < 4; i++) q("rgb(0 0 0/.16)", [i * .61, 0, FAR], [i * .61 + .02, 0, FAR], [i * .61 + .02, 0, N], [i * .61, 0, N]);
    q("#2a3531", [-.55, T - .01, 2.6], [.55, T - .01, 2.6], [.55, T - .01, 3], [-.55, T - .01, 3]); q("#2f3b36", [-R0, 0, FAR], [-R0, T, FAR], [R0, T, FAR], [R0, 0, FAR]);
    grain(0, 0, w, h, w * h / 110, .16);
    const D = 1.05, H1 = 2.35, a = P(-D, H1, FAR), b = P(D, 0, FAR), dw = b[0] - a[0], dh = b[1] - a[1]; x.save(); x.beginPath(); x.rect(a[0], a[1], dw, dh); x.clip(); r(a[0], a[1], dw, dh, lin([0, a[1]], [0, b[1]], "#c9d3d2", "#efe3cd", "#f3dcbb"));
    for (const [X, W1, y] of [[-1.05, .42, 1.15], [-.5, .3, .95], [.28, .5, 1.25], [.86, .3, 1]]) { const u = P(X, y, FAR), v = P(X + W1, .62, FAR); r(u[0], u[1], v[0] - u[0], v[1] - u[1], "rgb(168 170 162/.55)"); for (let i = 0; i < 8; i++) r(u[0] + 2 + (i % 3) * (v[0] - u[0]) / 3.2, u[1] + 3 + (i / 3 | 0) * 6, 2, 2, "rgb(120 128 124/.35)"); }                         // 건너편 동
    r(a[0], P(0, .62, FAR)[1], dw, dh, lin([0, P(0, .62, FAR)[1]], [0, b[1]], "#d8cbb2", "#f6e6ca")); x.strokeStyle = "rgb(88 86 78/.8)"; const br = (X, Y, an, l, k) => { const Z = [X + Math.cos(an) * l, Y - Math.sin(an) * l]; x.lineWidth = k * .55; x.beginPath(); x.moveTo(X, Y); x.lineTo(...Z); x.stroke(); if (k > 1) for (const d of [-.5, .35]) br(...Z, an + d + R() * .2, l * .72, k - 1); }; br(P(-.72, .6, FAR)[0], P(0, .6, FAR)[1], 1.62, dh * .2, 5); x.restore();
    x.fillStyle = "#0a100f"; for (const X of [-D - .06, D]) { const u = P(X, H1 + .06, FAR), v = P(X + .06, 0, FAR); x.fillRect(u[0], u[1], Math.max(2, v[0] - u[0]), v[1] - u[1]); } { const u = P(-D - .06, H1 + .08, FAR); r(u[0], u[1], dw + 6, 3, "#0a100f"); const v = P(-D, 2.0, FAR); r(v[0], v[1], dw, 2, "#0a100f"); }
    for (const e of [-1, 1]) { q("rgb(196 208 202/.3)", [e * D, 0, FAR], [e * D, 2, FAR], [e * D * 1.12, 2, 5.05], [e * D * 1.12, 0, 5.05]); for (const [z0, z1, y0, y1] of [[5.05, 5.12, 0, 2], [5.05, FAR, 0, .07], [5.05, FAR, 1.94, 2]]) { const X = (z) => e * D * (1 + .12 * (FAR - z) / .95); q("#0c1311", [X(z0), y0, z0], [X(z0), y1, z0], [X(z1), y1, z1], [X(z1), y0, z1]); } }      // 안으로 열린 유리문
    x.globalCompositeOperation = "screen"; q(lin(P(0, 0, FAR), P(0, 0, 1.5), "rgb(240 215 176/.75)", "rgb(180 160 130/.28)", "rgb(120 110 95/0)"), [-D, 0, FAR], [D, 0, FAR], [D * 1.9, 0, 1.1], [-D * 1.9, 0, 1.1]); const m = P(0, 1.2, FAR), G = x.createRadialGradient(...m, dw * .2, ...m, dw * 1.5); G.addColorStop(0, "rgb(232 214 184/.42)"); G.addColorStop(1, "rgb(200 190 170/0)"); r(0, 0, w, h, G); x.globalCompositeOperation = "source-over";
    return c;
  }
  /** 뒷모습(img/who/*-b)이 새 걸음(walk.js)으로 멀어짐. 앞의 빛 때문에 어둡고 가장자리만 밝음. pet 은 옆에서 걷는 강아지 */
  const CUTS = {};
  function back(g, im, who, X, z, ph, l, V, pet) {
    const k = V.F / z, hh = (pet ? .46 : 1.75 * (EV.PEOPLE[who] ? EV.PEOPLE[who][1] / 1.75 : 1)) * k, by = V.hy + EYE * k, cx = V.w / 2 + X * k, c = V.tmp, t = c.getContext("2d", { willReadFrequently: true }), cut = !pet && EV.body.CUT[who + "-b"];
    const W0 = Math.ceil(cut ? hh * .8 : im.width * hh / im.height) + 6, H0 = Math.ceil(hh * (cut ? 1.12 : 1)) + 6, gy = Math.round(cut ? hh * 1.03 : hh) + 3; c.width = W0; c.height = H0;
    if (cut) WALK.draw(t, CUTS[who] || (CUTS[who] = WALK.cut(im, cut, 420)), { x: 0, y: 0, h: hh / k, ph, amp: 1, dir: -1, face: -1 }, { E: z, EH: EYE, S: k, CX: W0 / 2, CY: gy }); else t.drawImage(im, 3, 3 - Math.abs(Math.sin(ph * Math.PI * 2)) * .02 * k, W0 - 6, hh);
    const s2 = V.rim || (V.rim = document.createElement("canvas")), r2 = s2.getContext("2d"), mix = (a, b) => Math.round(a + (b - a) * Math.min(1, l * 1.2)), rim = Math.max(1, k * .012), x0 = cx - W0 / 2, y0 = by - gy;
    s2.width = W0; s2.height = H0; r2.drawImage(c, 0, 0); r2.globalCompositeOperation = "source-in"; r2.fillStyle = `rgb(${mix(150, 235)} ${mix(136, 220)} ${mix(112, 190)})`; r2.fillRect(0, 0, W0, H0); t.globalCompositeOperation = "source-atop"; t.fillStyle = `rgb(${mix(9, 210)} ${mix(13, 196)} ${mix(14, 170)} / .6)`; t.fillRect(0, 0, W0, H0); t.globalCompositeOperation = "source-over";
    g.globalAlpha = 1 - l; g.drawImage(s2, x0 + (X < 0 ? rim : -rim), y0); g.drawImage(c, x0, y0); const ww = im.width * hh / im.height;
    g.save(); g.globalAlpha = .3 * (1 - l); const sh = g.createLinearGradient(0, by, 0, by + hh * .8); sh.addColorStop(0, "rgb(6 9 9/1)"); sh.addColorStop(1, "rgb(6 9 9/0)"); g.fillStyle = sh; const v = X / z * V.F * .5; g.beginPath(); g.moveTo(cx - ww * .3, by); g.lineTo(cx + ww * .3, by); g.lineTo(cx + ww * .42 + v, by + hh * .8); g.lineTo(cx - ww * .42 + v, by + hh * .8); g.fill(); g.restore(); g.globalAlpha = 1;      // 문 쪽 빛에 길게 늘어진 그림자
  }
  /** 다 나가면(또는 누르면) done. step(깊이, 가로) 은 발소리 */
  async function leave(cv, aboard, step, done, all) {
    const C = document.querySelector("#cv"), w = cv.width = C.width, h = cv.height = C.height, g = cv.getContext("2d", { willReadFrequently: true }), tall = h > w, V = { w, F: tall ? w * 1.15 : h * .92, hy: h * (tall ? .36 : .37), tmp: document.createElement("canvas") }, L = tall ? TALL : WIDE, art = await Promise.all([pic("dawn" + L.name), pic("morning" + L.name)]), F1 = L.fit(w, h), use = art[0] && art[1]; if (use) { V.F = L.h / 2.35 * FAR * F1.k; V.hy = F1.y + (L.y - EYE * L.h / 2.35) * F1.k; } const bg = use ? plate(art[0], w, h, F1) : hallway(w, h, V.F, V.hy), sun = use && all ? plate(art[1], w, h, F1) : null, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const im = await Promise.all(aboard.map((a) => load(({ parcel: "mover" }[a] || a) + "-b"))), dog = aboard.includes("walker") && await load("dog-b"), Z = [2.1, 2.55, 3.15, 3.65, 4.3], P = aboard.map((a, i) => ({ who: a, im: im[i], z: aboard.length > 5 ? 1.9 + i * .3 : Z[i], v: 1.28 + (i * 7 % 3) * .04, e: i % 2 ? 1 : -1, x: aboard.length > 5 ? Math.max(.15, .95 - .05 * i) : [.92, .95, .8, .72, .55][i], ph: i * .37, n: null })).filter((p) => p.im); let end = false, T0 = 0, l0 = -1; cv.onclick = () => { end = true; };
    const paint = (t, dim) => {
      g.globalAlpha = 1; g.drawImage(bg, 0, 0); if (sun) { g.globalAlpha = Math.min(1, t / last); g.drawImage(sun, 0, 0); g.globalAlpha = 1; } for (const p of P.slice().sort((a, b) => b.z - a.z)) { const z = p.z + p.v * t, q = Math.min(1, Math.max(0, (z - p.z) / (FAR - p.z))), X = p.e * (p.x + (.42 - p.x) * q * q * (3 - 2 * q)), l = Math.min(1, Math.max(0, (z - FAR + .5) / 1.5)); if (l < 1) { const f = l * l * (3 - 2 * l), h = p.ph + p.v * t / 1.25; if (dog && p.who === "walker") back(g, dog, "dog", X - p.e * .42, z + .12, h * 2, f, V, true); back(g, p.im, p.who, X, z, h, f, V); } const k = Math.floor((p.ph + p.v * t / 1.25) * 2); if (k !== p.n) { if (p.n != null && z < FAR && !end) step(z, X); p.n = k; } }
      if (dim) { const f = g.createLinearGradient(0, h * .46, 0, h * .66); f.addColorStop(0, "rgb(5 7 7/0)"); f.addColorStop(1, `rgb(5 7 7/${dim})`); g.fillStyle = f; g.fillRect(0, 0, w, h); }
      const D = g.getImageData(0, 0, w, h), d = D.data; for (let y = 0; y < h; y++) for (let a = 0; a < w; a++) for (let c = 0, i = (y * w + a) * 4, o = B[(y & 3) * 4 + (a & 3)] / 16; c < 3; c++) d[i + c] = Math.floor(d[i + c] / 8.5 + o * .8 + .1) * 8.5; g.putImageData(D, 0, 0);
    };
    const last = Math.max(0, ...P.map((p) => (FAR + .9 - p.z) / p.v)); let off = 0; const run = (ms) => {
      if (!cv.isConnected) return; requestAnimationFrame(run); if (off >= 1 || ms - l0 < 40) return; const dt = l0 < 0 ? 0 : Math.min(.1, (ms - l0) / 1000); l0 = ms; T0 += dt; if (T0 >= last) end = true; if (end) { if (!off) done(); off = Math.min(1, off + dt * 2 + .01); } paint(T0, off * .96);
    }; requestAnimationFrame(run);
  }
  /** 1층에 닿기 전에 로비 그림을 미리 받아 둠 */
  const warm = (kind) => { const C = document.querySelector("#cv"), n = (C.height > C.width ? TALL : WIDE).name; (kind === "bad" ? ["fog"] : ["dawn", "morning"]).forEach((k) => pic(k + n)); };
  return { draw, leave, warm };
})();
