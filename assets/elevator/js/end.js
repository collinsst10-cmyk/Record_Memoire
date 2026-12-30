/**
 * 심야 승강기 — 끝 화면의 장면(기획팀 2 의 구성, 프로젝트 폴더 elevator/result/). 게임 화면과 같은 점 크기 · 같은 색 단계로 찍음
 * good 새벽 로비로 걸어 나감 · bad 두고 온 주민이 문 앞에 서 있음 · stop 닫히다 멈춘 문틈. 로비 그림이 오면 lobby() 를 그림으로 바꿈
 */
window.EV = window.EV || {};
EV.end = (function () {
  const W = 640, H = 225;
  let x, s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  const r = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); }, poly = (p, f) => { x.fillStyle = f; x.beginPath(); p.forEach((v) => x.lineTo(...v)); x.fill(); };
  const grain = (a, b, w, h, n, al) => { for (let i = 0; i < n; i++) r(a + R() * w | 0, b + R() * h | 0, 2, 2, R() < .5 ? `rgba(0,0,0,${al})` : `rgba(170,200,190,${al * .35})`); };
  const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/who/${n}.webp?v=2`; });
  /** 주민의 그림을 검은 윤곽으로. rim 가장자리 빛, eyes 눈빛 */
  async function person(who, cx, by, h, col, rim, eyes) {
    const im = await load(who); if (!im) return; const k = EV.EASY && EV.PEOPLE[who] ? EV.PEOPLE[who][1] / 1.75 : 1; h *= k; const w = im.width * h / im.height, c = document.createElement("canvas"); c.width = Math.ceil(w) + 4; c.height = Math.ceil(h) + 4;
    const g = c.getContext("2d"), put = (dx, dy, f) => { const t = document.createElement("canvas"); t.width = c.width; t.height = c.height; const q = t.getContext("2d"); q.drawImage(im, 2, 2, w, h); q.globalCompositeOperation = "source-in"; q.fillStyle = f; q.fillRect(0, 0, t.width, t.height); g.drawImage(t, dx, dy); };
    if (rim) { put(-1.6, 0, rim); put(1.6, 0, rim); put(0, -1.6, rim); } put(0, 0, col); x.drawImage(c, cx - w * EV.RIG[who].c - 2, by - h - 2);
    if (eyes) { x.fillStyle = eyes; for (const d of [-1, 1]) x.fillRect(cx + d * h * .02 - 1.3, by - h * .93, 2.6, 2.6); }
  }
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
  /** 세로 실패 화면: 어둠 속에 크게 다가온 얼굴과, 내가 태운 모습의 작은 사진. mon = [그림, 짝이 되는 주민] */
  async function face(g, w, sh, top, mon) {
    const [who, rig] = mon, blank = who === "park-x", F = await load(blank ? who : rig), P = await load(who); if (!F || !P) return; const c = F.width * EV.RIG[rig].c, k = w * .78 / 124, X = w * .6, Y = top + 8, a = document.createElement("canvas"); a.width = 124; a.height = 150;
    const q = a.getContext("2d"); q.drawImage(F, c - 62, 0, 124, 150, 0, 0, 124, 150); q.globalCompositeOperation = "source-atop";
    if (!blank) { for (const e of [-1, 1]) { const x = 62 + e * 14, G = q.createRadialGradient(x, 56, 2, x, 56, 15); G.addColorStop(0, "rgb(2 2 2/1)"); G.addColorStop(.55, "rgb(2 2 2/.92)"); G.addColorStop(1, "rgb(2 2 2/0)"); q.fillStyle = G; q.fillRect(x - 16, 40, 32, 32); q.fillStyle = "#e9e6d6"; q.fillRect(x - 1, 57, 2, 2); } }
    let L = q.createRadialGradient(80, 62, 8, 74, 66, 70); L.addColorStop(0, "rgb(20 26 26/.12)"); L.addColorStop(.5, "rgb(8 11 11/.55)"); L.addColorStop(1, "rgb(3 4 4/.97)"); q.fillStyle = L; q.fillRect(0, 0, 124, 150); L = q.createLinearGradient(0, 96, 0, 148); L.addColorStop(0, "rgb(3 4 4/0)"); L.addColorStop(1, "rgb(3 4 4/1)"); q.fillStyle = L; q.fillRect(0, 0, 124, 150);
    g.fillStyle = "#040505"; g.fillRect(0, 0, w, sh); g.imageSmoothingEnabled = false; g.drawImage(a, X - 62 * k, Y, 124 * k, 150 * k); for (let i = 0; i < 150; i++) { const y = Y + R() * 150 * k, x = X + (R() - .5) * 130 * k; g.fillStyle = R() < .7 ? "rgb(0 0 0/.5)" : "rgb(150 165 160/.1)"; g.fillRect(x | 0, y | 0, 1, 4 + R() * 14 | 0); }
    const pw = Math.round(w * .24), ph = Math.round(pw * 1.36), m = P.height * .5 / ph, cc = P.width * EV.RIG[EV.RIG[who] ? who : rig].c, px = Math.round(w * .05), py = Math.round(top + 10); g.fillStyle = "#77827c"; g.fillRect(px - 2, py - 2, pw + 4, ph + 4); g.fillStyle = "#1a2322"; g.fillRect(px, py, pw, ph); g.imageSmoothingEnabled = true; g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip(); g.drawImage(P, cc - pw * m / 2, -10, pw * m, ph * m, px, py, pw, ph); g.restore();
  }
  /** cv 화면 전체 캔버스. 점 수는 게임 화면과 같게 */
  async function draw(cv, kind, aboard, left, mon) {
    const big = document.createElement("canvas"); big.width = W * 2; big.height = H * 2; x = big.getContext("2d"); x.scale(2, 2); s = 11;
    if (kind === "stop") stuck(); else lobby(kind === "bad");
    if (kind === "good") { const P = [[326, 186, 92], [276, 194, 112], [304, 166, 74], [348, 166, 78], [372, 190, 98]]; for (const i of [2, 3, 0, 4, 1]) if (aboard[i]) await person(aboard[i], ...P[i], "#121a1a", "#a8987e"); }
    if (kind === "bad") { const P = [[319, 178, 106], [366, 178, 90], [276, 180, 92], [344, 164, 80], [296, 164, 80]]; for (const i of [4, 3, 2, 1, 0]) if (left[i]) await person(left[i], ...P[i], "#030506", "#2b3c3f", "#eefaf4"); }
    const C = document.querySelector("#cv"), w = cv.width = C.width, h = cv.height = C.height, g = cv.getContext("2d", { willReadFrequently: true }), sh = Math.round(h * .6), k = Math.max(w / W, sh / H); g.fillStyle = "#050707"; g.fillRect(0, 0, w, h);
    const dot = innerHeight / h, top = (parseFloat(getComputedStyle(document.body).paddingTop) || 0) / dot; g.imageSmoothingQuality = "high"; if (kind === "stop" && h > w && mon) await face(g, w, sh, top, mon); else g.drawImage(big, (w - W * k) / 2, 0, W * k, H * k); const f = g.createLinearGradient(0, sh * .78, 0, sh); f.addColorStop(0, "rgba(5,7,7,0)"); f.addColorStop(1, "#050707"); g.fillStyle = f; g.fillRect(0, 0, w, sh); g.fillStyle = "#050707"; g.fillRect(0, sh, w, h - sh);
    const D = g.getImageData(0, 0, w, sh), d = D.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < sh; y++) for (let a = 0; a < w; a++) for (let c = 0, i = (y * w + a) * 4, t = B[(y & 3) * 4 + (a & 3)] / 16; c < 3; c++) d[i + c] = Math.floor(d[i + c] / 8.5 + t * .8 + .1) * 8.5; g.putImageData(D, 0, 0);
  }
  return { draw };
})();
