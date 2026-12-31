/**
 * 심야 승강기 — 승강기 안 이벤트(기획팀 4, 콜린스 「엘베안에서도 이벤트 생기는거 하자 … 특정 조작으로 막는거야」 2026-12-31)
 * hatch 천장 뚜껑이 열림 → 뚜껑을 잡고 아래로 끌어내림 · rider 태운 사람이 변함 → 손가락으로 밀쳐 냄(두드리기는 받지 않음)
 * 층 사이에서 승강기가 덜컹 멈춘 사이에만. 글 · 화살표 없음. 기획: 프로젝트 폴더 elevator/inside/
 * 그림(점 크기 그대로, 투명): img/inside/hatch.webp(거꾸로 된 사람. 위 끝이 뚜껑 가장자리) · hatch-hands.webp(같은 칸의 두 손만) · rider.webp(온몸). 없으면 그 이벤트는 나오지 않음
 * 시선은 화면 전체를 아래로 내려 만듦(css 의 --look). 그리는 곳은 #inside 한 장
 */
window.EV = window.EV || {};
EV.inside = (function () {
  /* 숫자는 초. give 얼굴이 보인 때부터 막을 시간 · soft 「덜 놀라게」 · nudge 손을 안 대면 저 혼자 움직여 보여 주는 때 · late 바로 안 나올 확률(콜린스 「바로 나오거나 안나오다가 나중에 나오거나」) · ajar 조금 열린 뚜껑을 올려다보는 동안 · calm 시선이 내려온 뒤 다시 터질 때까지 · face 뚜껑이 들리고 얼굴까지 · pull 다 닫는 데 끌어내릴 길이(화면 높이의 비율) */
  const T = { give: 2.8, soft: 3.8, nudge: 1.4, look: .42, hatch: { knock: [.5, 1.15], crack: 1.75, face: .5, pull: .15, late: .5, ajar: [1.4, 2.6], calm: [.9, 2.4] }, rider: { shake: 1.5, dark: .4, swipe: 40 } };
  const LOOK = .56, C = .95, F = .81, OPEN = .8, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));          // LOOK 천장이 차지하는 화면 높이 · C 눈에서 천장까지(m) · F 화면 너비에 대한 초점 거리 · OPEN 뚜껑이 들린 각(라디안)
  const GRIP = 133 / 1252;                                                   // hatch-hands 그림에서 뚜껑 가장자리의 높이(scripts/elevator/inside.py)
  const HX = .285, Y0 = .47, Y1 = .86;                                        // 뚜껑: 반 너비 · 가까운 쪽(경첩) · 먼 쪽(열리는 쪽)
  let force = null, cv, k, pics = {}, G = null, run = null, base = null, key = "", look = 0;
  const get = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/inside/${n}.webp?v=1`; });
  const has = (n) => !!pics[n];
  async function looks(list = ["hatch", "hatch-hands", "rider"]) { (await Promise.all(list.map(get))).forEach((i, n) => { pics[list[n]] = i; }); }

  /* ---------- 천장 ---------- */
  let W, H, D, eye;                                                          // 점 단위 화면 너비 · 높이, 점 하나(px), 눈높이가 천장 그림 아래 끝에서 얼마나 밑인지(점)
  const px = (x, y, z = C) => [W / 2 + x / y * F * W, H + eye - z / y * F * W];
  const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function noise(sd) { const r = rnd(sd), g = Float32Array.from({ length: 4096 }, r), q = (t) => t * t * (3 - 2 * t); return (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = q(x - a), v = q(y - b), f = (i, j) => g[((b + j) & 63) * 64 + ((a + i) & 63)]; return (f(0, 0) * (1 - u) + f(1, 0) * u) * (1 - v) + (f(0, 1) * (1 - u) + f(1, 1) * u) * v; }; }
  const N1 = noise(17), N2 = noise(91);
  /** 천장 철판 한 점의 색. (x, y) 는 천장 위의 자리(m). lid 이면 뚜껑 면 */
  function metal(x, y, lid) {
    const n = N1(x * 9 + 20, y * 9), m = N2(x * 34 + 9, y * 34), fine = N1(x * 150, y * 120), tiny = N2(x * 95, y * 95); let v = (lid ? .62 : .5) * (.75 + .32 * n + .16 * (fine - .5)), c = [66 * v, 74 * v, 71 * v];
    const rust = ss((n * .5 + m * .3 + tiny * .2 - (lid ? .56 : .585)) * 11); if (rust > 0) { const q = .5 + m * .6; c = c.map((a, i) => a + ([50, 30, 21][i] * q - a) * rust * .88); }
    if (!lid) for (const s of [-.62, .62]) { const e = Math.abs(x - s); if (e < .006) c = [5, 6, 6]; else if (e < .012 && x > s) c = c.map((a) => a * 1.5); }
    c = c.map((a) => a * (.86 + .28 * tiny)); const far = cl((y - .4) / .9); return c.map((a) => a * (1.12 - .5 * far) * (1 - .55 * ss((Math.abs(x) - .3) / .6)));
  }
  function fit() {
    const S = EV.stage, m = document.querySelector("#cv"), h = m.clientHeight; D = h / m.height; W = m.width; H = Math.round(m.height * LOOK); const geo = S.geo(); eye = Math.round((geo.CY - 1.5 * geo.S) / D); const id = W + "," + H; if (id === key) return; key = id; cv.width = W; cv.height = m.height; cv.style.width = m.clientWidth + "px"; cv.style.height = h + "px";
    base = document.createElement("canvas"); base.width = W; base.height = H; const g = base.getContext("2d"), I = g.createImageData(W, H), d = I.data;
    for (let j = 0; j < H; j++) { const y = C * F * W / (H + eye - j); for (let i = 0; i < W; i++) {
      const x = (i + .5 - W / 2) * y / (F * W), o = (j * W + i) * 4; let c = metal(x, y);
      const ex = Math.abs(x) - HX, ey = Math.max(Y0 - y, y - Y1), e = Math.max(ex, ey); if (e > 0 && e < .035) { const lip = e < .006 ? .12 : e > .029 ? .4 : 1.5 - (ey > ex ? y > Y1 ? .35 : .75 : 0); c = metal(x, y, true).map((a) => a * lip); } else if (e >= .035 && e < .075) c = c.map((a) => a * (.45 + .55 * (e - .035) / .04)); if (e <= 0) c = [2, 3, 3];
      if (j > H - 7) c = c.map((a) => a * (.25 + .1 * (H - j)));            // 문틀과 만나는 그늘
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } }
    g.putImageData(I, 0, 0); const at = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), w, h); };
    for (const x of [-HX - .018, HX + .018]) for (const y of [.55, .68, .82]) { const [a, b] = px(x, y); at(a - 1, b - 1, 3, 3, "#0b0e0d"); at(a - 1, b - 1, 2, 2, "#77807a"); }          // 나사
    lamp(g, at);
  }
  /** 승강기 안의 등: 뚜껑 뒤쪽 양옆의 긴 등 둘 가운데 하나는 나가 있음 */
  function lamp(g, at) { for (const [s, on] of [[-1, 1], [1, 0]]) { const q = [[.66, .5], [.73, .5], [.73, 1.12], [.66, 1.12]].map(([x, y]) => px(s * x * .62, y)); g.beginPath(); q.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p.map(Math.round))); g.closePath(); g.fillStyle = "#060807"; g.fill(); const r = [[.675, .52], [.715, .52], [.715, 1.1], [.675, 1.1]].map(([x, y]) => px(s * x * .62, y)); g.beginPath(); r.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p.map(Math.round))); g.closePath(); g.fillStyle = on ? "#a9b3a5" : "#20251f"; g.fill(); } }
  /** 뚜껑. a 들린 각. 가까운 쪽이 경첩이라 먼 쪽(문 쪽)이 위로 들림. 먼 쪽 가장자리의 화면 높이를 돌려줌 */
  function lid(g, a, light) {
    const L = Y1 - Y0 - .012, yo = (u) => Y0 + .006 + L * u * Math.cos(a), zo = (u) => C + L * u * Math.sin(a), top = px(0, yo(0), zo(0))[1], bot = px(0, yo(1), zo(1))[1], y0 = Math.round(top), y1 = Math.max(y0 + 1, Math.round(bot)), I = g.getImageData(0, y0, W, y1 - y0), d = I.data;
    for (let j = 0; j < y1 - y0; j++) { const s = (H + eye - (y0 + j + .5)) / (F * W), u = (C - s * (Y0 + .006)) / (s * L * Math.cos(a) - L * Math.sin(a)); if (u < 0 || u > 1) continue; const y = yo(u); for (let i = 0; i < W; i++) { const x = (i + .5 - W / 2) * y / (F * W); if (Math.abs(x) > HX - .006) continue; const v = Y0 + L * u, o = (j * W + i) * 4; let c = metal(x + .31, v + 3, true), q = (1.05 - .5 * Math.sin(a) * u) * light; const e = Math.min(HX - Math.abs(x), u * L, (1 - u) * L); if (e < .012) q *= .45; else if (e < .02) q *= 1.35; const rib = Math.abs(Math.abs(x) - .15); if (rib < .006) q *= .4; else if (rib < .012) q *= 1.25; d[o] = c[0] * q; d[o + 1] = c[1] * q; d[o + 2] = c[2] * q; d[o + 3] = 255; } }
    g.putImageData(I, 0, y0); return { y: Math.round(bot), x0: Math.round(px(-HX, yo(1), zo(1))[0]), x1: Math.round(px(HX, yo(1), zo(1))[0]), h: px(0, yo(.5), zo(.5)) };
  }
  /** 뚜껑에 달린 손잡이: 쇠고리에 늘어진 노란 천 끈. 잡으면 팽팽해짐 */
  function strap(g, p, t, tight, light) {
    const sw = tight ? 0 : Math.sin(t * 5.2) * 3, n = tight ? 46 : 40, x0 = Math.round(p[0]), y0 = Math.round(p[1]), at = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }, C1 = (v) => `rgb(${138 * v * light | 0} ${112 * v * light | 0} ${44 * v * light | 0})`;
    at(x0 - 9, y0 - 3, 19, 6, "#050606"); at(x0 - 8, y0 - 3, 17, 2, `rgb(${120 * light | 0} ${126 * light | 0} ${118 * light | 0})`);
    for (let i = 0; i < n; i++) { const u = i / n, x = x0 + sw * u * u, w = tight ? 3 : 4; for (const s of [-1, 1]) { const o = s * (4 + (tight ? 1 : 3) * Math.sin(u * 3.1)); at(x + o - w / 2 - 1, y0 + i, w + 2, 1, "#070605"); at(x + o - w / 2, y0 + i, w, 1, C1(s < 0 ? 1 : .68 - (i % 5 ? 0 : .15))); } }
    at(x0 + sw - 10, y0 + n - 1, 21, 9, "#070605"); at(x0 + sw - 9, y0 + n, 19, 6, C1(1.05)); at(x0 + sw - 9, y0 + n + 5, 19, 2, C1(.55)); return y0 + n;
  }
  /* 그림: 너비를 정해 점 단위로 찍음. 크기가 바뀔 때만 다시 줄임 */
  const small = {}; function shot(n, w) { const i = pics[n], id = n + Math.round(w); if (small[id]) return small[id]; const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(w * i.height / i.width); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height);
    const I = g.getImageData(0, 0, c.width, c.height), d = I.data; for (let o = 0; o < d.length; o += 4) { d[o + 3] = d[o + 3] > 120 ? 255 : 0; for (let e = 0; e < 3; e++) d[o + e] = Math.round(d[o + e] / 9) * 9; } g.putImageData(I, 0, 0); return (small[id] = c); }          // 배경과 같은 점: 가장자리는 딱 끊고 명암을 몇 단으로

  function ceiling(r, t) {
    if (!EV.stage.st.cab) { k.fillStyle = "#020303"; k.fillRect(0, 0, W, H); return; }          // 등이 나간 사이
    const g = k, q = r.lit; g.drawImage(base, 0, 0); let edge = null; const s = document.createElement("canvas"); s.width = W; s.height = H; const c = s.getContext("2d", { willReadFrequently: true });
    /* 구멍 안의 어둠 → 사람 → 뚜껑 → 뚜껑을 쥔 손 → 손잡이. 사람은 뚜껑 가장자리에서 내려오고, 닫힐수록 위로 숨음 */
    edge = lid(c, r.a, q); const w = Math.round((edge.x1 - edge.x0) * 1.08), x = Math.round((edge.x0 + edge.x1 - w) / 2) + r.jx;
    if (pics.hatch && r.face > 0) { const m = shot("hatch", w), hide = Math.round(m.height * (1 - r.face)); g.save(); g.beginPath(); g.rect(0, edge.y - 1, W, H); g.clip(); g.drawImage(m, x, edge.y - hide); g.restore(); }
    g.drawImage(s, 0, 0); if (pics["hatch-hands"] && r.hands > 0) { const m = shot("hatch-hands", w), low = Math.round(px(0, Y1)[1]), cut = r.face > 0 ? H + 200 : low; g.save(); g.beginPath(); g.rect(0, 0, W, cut); g.clip(); g.drawImage(m, x, edge.y - Math.round(m.height * GRIP) + Math.round((1 - r.hands) * 14)); g.restore(); }          // 얼굴이 나오기 전에는 손이 구멍 안에서만 보임
    if (look > .02 && edge.y > px(0, Y0)[1] + 20) strap(g, edge.h, t, r.hold, q); for (const p of r.dust) { const e = t - p.t; if (e < 0 || e > 1.6) continue; const y = p.y + 34 * e + 190 * e * e; g.fillStyle = `rgb(${120 * q | 0} ${118 * q | 0} ${104 * q | 0} / ${1 - e / 1.6})`; g.fillRect(Math.round(p.x + p.v * e), Math.round(y), p.s, p.s + (e > .4 ? 1 : 0)); }
    if (q < 1) { g.fillStyle = `rgb(2 3 3 / ${.55 * (1 - q)})`; g.fillRect(0, 0, W, H); }
  }
  const puff = (r, t, n) => { for (let i = 0; i < n; i++) { const [a, b] = px((Math.random() - .5) * .62, Y0 + Math.random() * (Y1 - Y0)); r.dust.push({ t: t + Math.random() * .25, x: a, y: b, v: (Math.random() - .5) * 26, s: Math.random() < .25 ? 2 : 1 }); } };

  /* ---------- 진행 ---------- */
  /** G 는 game.js 가 줌: 시계 · 기다리기 · 소리 · 흔들림. 막으면 true, 못 막으면 false */
  const live = (me) => G.g === me && !me.over, snd = (n) => G.A.inside(n, G.soft), play = (n, vol, rate = 1) => G.A.play(n, { vol: vol * (G.soft ? .5 : 1), rate });
  async function up(me) { const t0 = G.clock; await G.until(() => { const e = (G.clock - t0) / T.look; look = ss(e); return e >= 1 || G.g !== me; }); }
  async function down(me) { const t0 = G.clock; await G.until(() => { const e = (G.clock - t0) / (T.look * 1.3); look = 1 - ss(e); return e >= 1 || G.g !== me; }); }

  async function hatch(me) {
    const h = T.hatch, give = (G.soft ? T.soft : T.give) + (G.duo ? EV.EASY.duo.near : 0), r = run = { kind: "hatch", a: 0, to: 0, face: 0, hands: 0, jx: 0, lit: 1, dust: [], hold: false, pull: 0, t0: G.clock }; fit(); cv.hidden = false; const t0 = r.t0, since = () => G.clock - t0;
    /* 두 번 밟는 소리 뒤에 시선이 올라감 */
    for (const [i, at] of h.knock.entries()) { await G.until(() => since() >= at || !live(me)); if (!live(me)) return end(); snd(i ? "roof2" : "roof1"); G.jolt(i ? .8 : .4); puff(r, G.clock, i ? 26 : 10); if (i) up(me); }
    await G.until(() => since() >= h.crack || !live(me)); if (!live(me)) return end(); const late = force == null ? Math.random() < h.late : force, some = (a) => a[0] + Math.random() * (a[1] - a[0]);
    if (late) {          // 뚜껑만 조금 들리고 아무것도 없음 → 시선이 내려옴 → 조용함 → 한꺼번에 터짐
      snd("lift"); r.to = .13; puff(r, G.clock, 8); await G.wait(some(h.ajar)); if (!live(me)) return end(); await down(me); if (!live(me)) return end(); await G.wait(some(h.calm)); if (!live(me)) return end(); snd("roof2"); G.jolt(1); up(me);
    }
    const c0 = G.clock + (late ? .12 : 0); if (late) await G.wait(.12); if (!live(me)) return end(); snd("lift"); G.jolt(.3); r.to = .3; puff(r, G.clock, 16);
    await G.until(() => { r.hands = cl((G.clock - c0 - .12) / .06); return G.clock - c0 >= h.face || !live(me); }); if (!live(me)) return end();
    r.to = OPEN; r.seen = G.clock; r.live = true; snd("peek"); let nudged = false; const win = () => r.done;
    await G.until(() => {
      const e = G.clock - r.seen; r.face = .74 * cl(e / .1) + .26 * cl(e / give); if (!r.hold && !r.touched && !nudged && e > T.nudge) { nudged = true; r.kick = G.clock; snd("pull"); }          // 손잡이가 저 혼자 덜컥
      r.jx = r.hold && !G.soft ? Math.round(Math.sin(G.clock * 47) * 1.4) : 0; return win() || e > give || !live(me);
    }); r.live = false; if (!live(me)) return end();
    if (!r.done) {          // 못 막음: 등이 나갔다 켜지면 뚜껑만 흔들리고 아무도 없음. 이미 안에 들어와 있음
      const S = EV.stage.st, c0 = S.cab; r.lost = true; r.hold = false; play("cut", .8); G.dim(true); S.cab = 0; await G.wait(.3); if (!live(me)) return end(); snd("land"); G.jolt(.5); await G.wait(.25); if (!live(me)) return end(); r.gone = G.clock; r.face = r.hands = 0; G.dim(false); S.cab = c0 * .8; await G.wait(1.25); return live(me) ? false : end();
    }
    /* 닫힘: 쾅 → 손가락이 빠지고 → 위에서 두어 번 긁다가 조용해짐 */
    r.a = r.to = 0; r.face = r.hands = 0; r.hold = false; snd("slam"); G.jolt(1); puff(r, G.clock, 40); if (navigator.vibrate) navigator.vibrate(60);
    await G.wait(.75); if (!live(me)) return end(); snd("claw"); puff(r, G.clock, 5); await G.wait(.4); if (!live(me)) return end(); snd("claw"); await G.wait(.45); if (!live(me)) return end(); await down(me); end(); return true;
  }

  async function rider(me, who) {
    const h = T.rider, give = (G.soft ? T.soft : T.give) + (G.duo ? EV.EASY.duo.near : 0), r = run = { kind: "rider", z: 1, x: 0, y: 0, vis: 0, dust: [], push: 0 }; fit();
    me.sick = who; const t0 = G.clock; let beat = 0; snd("choke"); await G.until(() => { if (G.clock > beat) { beat = G.clock + .14; G.cctv(); } return G.clock - t0 > h.shake || !live(me); }); if (!live(me)) { me.sick = null; return end(); }
    G.dim(true); play("cut", .8); EV.stage.st.cab = G.calm ? .3 : 0; await G.wait(h.dark); if (!live(me)) return end();
    me.sick = null; me.turned = who; me.aboard = me.aboard.filter((x) => x !== who); G.cctv(); G.dim(false); EV.stage.st.cab = 1; cv.hidden = false; r.vis = 1; r.seen = G.clock; r.live = true; play("blood1", .8, .8); let nudged = false;
    await G.until(() => {
      const e = G.clock - r.seen, q = cl(e / give); r.z = 1 + .34 * q * q; r.x = Math.sin(e * 3.1) * 3; if (!nudged && !r.done && e > T.nudge) { nudged = true; r.kick = G.clock; EV.door.hit(G.clock, .6, { soft: G.soft }); EV.stage.st.door = .1; play("body2", .7); }          // 스스로 비틀거려 문에 부딪히고 문이 조금 벌어짐
      return r.done || e > give || !live(me);
    }); r.live = false; if (!live(me)) return end(); if (!r.done) { r.lost = true; return false; }
    r.off = G.clock; r.z0 = r.z; snd("shove"); await G.wait(.14); if (!live(me)) return end(); EV.stage.st.door = .72; r.thru = G.clock; snd("burst"); G.wait(.5).then(() => { if (live(me)) snd("fall"); }); G.jolt(1.1); EV.door.hit(G.clock, 1, { soft: G.soft }); if (navigator.vibrate) navigator.vibrate(60);
    await G.until(() => G.clock - r.thru > .55 || !live(me)); cv.hidden = true; if (!live(me)) return end(); await G.until(() => EV.stage.st.door <= 0 || !live(me)); if (!live(me)) return end(); await G.wait(1.1); if (!live(me)) return end(); end(); return true;
  }
  function man(r, t) {
    const S = EV.stage.geo(), door = EV.stage.HW * S.S / D, cx = S.CX / D, fl = S.CY / D + 12, g = k; let z = r.z, a = 1, dy = 0, x = r.x;
    if (r.kick != null) { const e = t - r.kick; if (e < .5) z -= .14 * Math.sin(Math.PI * cl(e / .5)); }
    if (r.off != null) { const e = t - r.off; z = r.z0 + (.92 - r.z0) * ss(e / .14); x = r.dx * 10 * ss(e / .14); }
    if (r.thru != null) { const e = (t - r.thru) / .5; z = .92 - .3 * cl(e); dy = 260 * e * e; a = 1 - ss((e - .25) / .6); }
    const h = door * 2 * 2.05 * z, i = pics.rider, m = shot("rider", Math.max(8, Math.round(h * i.width / i.height / 3) * 3)); g.save();
    if (r.thru != null) { const o = EV.stage.st.door * door; g.beginPath(); g.rect(Math.round(cx - o), 0, Math.round(o * 2), S.CY / D); g.clip(); g.fillStyle = "#020303"; g.fillRect(0, 0, W, cv.height); } else { g.fillStyle = "rgb(0 0 0/.55)"; g.beginPath(); g.ellipse(cx + x, fl, m.width * .34, 7, 0, 0, 7); g.fill(); }
    g.drawImage(m, Math.round(cx + x - m.width / 2), Math.round(fl + dy - m.height)); if (a < 1) { g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgb(2 3 3 / ${1 - a})`; g.fillRect(0, 0, W, cv.height); } g.restore();
  }
  function end() { run = null; look = 0; set(0); if (cv) cv.hidden = true; return null; }
  let shown = -1; const set = (v) => { if (v === shown) return; shown = v; const s = document.body.style; if (v) s.setProperty("--look", Math.round(v * H) * D + "px"); else s.removeProperty("--look"); document.body.classList.toggle("is-look", v > 0); };
  /** 매 장면(멈춤이면 부르지 않음) */
  function tick(t, dt) {
    const r = run; if (!r) return; if (r.kind === "hatch") {
      if (r.hold) { const u = 1 - cl(r.pull / T.hatch.pull); r.a += (OPEN * u - r.a) * Math.min(1, dt * 16); } if (r.sure && r.live) r.done = true; if (r.gone) r.a = .62 + .16 * Math.sin((t - r.gone) * 6) * Math.exp(-(t - r.gone) * 1.6);
      if (!r.hold && !r.gone) { const k0 = r.kick != null ? t - r.kick : 9, to = k0 < .16 ? OPEN * .55 : r.to; r.a += (to - r.a) * Math.min(1, dt * (k0 < .16 ? 20 : 11)); }
      set(look); cv.style.transform = `translateY(${(Math.round(look * H) - H) * D}px)`; k.clearRect(0, 0, W, cv.height); r.lit = EV.stage.st.cab > .9 ? 1 : .55; ceiling(r, t);
    } else if (r.vis && !cv.hidden) { cv.style.transform = ""; k.clearRect(0, 0, W, cv.height); if (pics.rider && EV.stage.st.cab) man(r, t); }
  }
  /* ---------- 손 ---------- */
  function bind(o) {
    G = o; cv = document.querySelector("#inside"); k = cv.getContext("2d"); let id = null, y0 = 0, x0 = 0;
    /* 손동작은 결과만 보냄(함께 하기에서 두 화면이 같게): "ihold" 잡음 · "ipull" 끌어내린 길이(화면 높이의 비율) · "ilet" 놓음 · "ipush" 민 방향 */
    const send = (n, v) => G.send(n, v); let last = 0;
    cv.addEventListener("pointerdown", (e) => { const r = run; if (!r || !r.live || G.paused || id != null) return; id = e.pointerId; cv.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; last = 0; if (r.kind === "hatch") send("ihold"); });
    cv.addEventListener("pointermove", (e) => { const r = run; if (e.pointerId !== id || !r || !r.live || G.paused) return; if (r.kind === "hatch") { const p = +((e.clientY - y0) / innerHeight).toFixed(3); if (p !== last) { last = p; send("ipull", p); } } else if (Math.hypot(e.clientX - x0, e.clientY - y0) > T.rider.swipe) { id = null; send("ipush", Math.sign(e.clientX - x0) || 1); } });
    for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, (e) => { if (e.pointerId !== id) return; id = null; if (run && run.kind === "hatch") send("ilet"); });
  }
  /** 보낸 손동작이 판에 닿는 곳. who 0 · 1(혼자면 0). 함께 하기에서는 둘 다 끌어야 닫히고(한 사람만 끌면 duo.lid 만큼만 내려옴), 둘 다 밀어야 나감(한 사람만 밀면 비틀거리기만 함) */
  const drawn = (h) => { const l = Object.values(h).map((x) => x.p), top = l.length ? Math.max(...l) : 0; return G.duo ? Math.max(l.length > 1 ? Math.min(...l) : 0, Math.min(top, T.hatch.pull * EV.EASY.duo.lid)) : top; };
  function act(who, n, v) {
    const r = run; if (!r || !r.live) return false; const h = r.by = r.by || {};
    if (n === "ihold" && r.kind === "hatch") { h[who] = { from: (OPEN - r.a) / OPEN * T.hatch.pull, p: 0 }; h[who].p = h[who].from; r.hold = r.touched = true; r.pull = drawn(h); snd("pull"); }
    else if (n === "ipull" && h[who]) { h[who].p = Math.max(0, h[who].from + v); const p = drawn(h); if (Math.floor(p / .04) > Math.floor(r.pull / .04)) snd("pull"); r.pull = p; if (p >= T.hatch.pull) r.sure = true; }
    else if (n === "ilet" && h[who]) { delete h[who]; r.hold = Object.keys(h).length > 0; if (r.hold) r.pull = drawn(h); else r.kick = null; }
    else if (n === "ipush" && r.kind === "rider") { r.dx = v; h[who] = G.clock; if (!G.duo || G.clock - (h[1 - who] ?? -9) < EV.EASY.duo.wait) r.done = true; else { r.kick = G.clock; G.jolt(.5); play("body2", .7); } }
    return true;
  }
  return { set late(v) { force = v; }, T, looks, has, hatch, rider, tick, bind, act, end, get on() { return !!run; }, get run() { return run; } };
})();
