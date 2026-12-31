/**
 * 심야 승강기 — 승강기 안 이벤트(기획팀 4, 콜린스 「엘베안에서도 이벤트 생기는거 하자 … 특정 조작으로 막는거야」 2026-12-31)
 * hatch 천장 뚜껑이 열림 → 뚜껑을 잡고 아래로 끌어내림 · rider 태운 사람이 변함 → 손가락으로 밀쳐 냄(두드리기는 받지 않음)
 * box 바닥의 택배 상자(콜린스 「갑자기 택배물에서 괴물이 튀어나와서 특정 터치 조작으로」 「1,2,3번도 다 재밌겠는데」) → ① 들린 날개를 눌러 내림 ② 나오는 손 · 팔 · 머리를 여러 번 두드려 밀어 넣음 ③ 이음매를 쭉 그어 테이프로 봉함. 첫 판은 ②만
 * 층 사이에서 승강기가 덜컹 멈춘 사이에만. 글 · 화살표 없음. 기획: 프로젝트 폴더 elevator/inside/
 * 그림(점 크기 그대로, 투명): img/inside/hatch.webp(거꾸로 된 사람. 위 끝이 뚜껑 가장자리) · hatch-hands.webp(같은 칸의 두 손만) · rider.webp(온몸). 없으면 그 이벤트는 나오지 않음
 * 시선은 화면 전체를 아래로 내려 만듦(css 의 --look). 그리는 곳은 #inside 한 장
 */
window.EV = window.EV || {};
EV.inside = (function () {
  /* 숫자는 초. give 얼굴이 보인 때부터 막을 시간 · soft 「덜 놀라게」 · nudge 손을 안 대면 저 혼자 움직여 보여 주는 때 · late 바로 안 나올 확률(콜린스 「바로 나오거나 안나오다가 나중에 나오거나」) · ajar 조금 열린 뚜껑을 올려다보는 동안 · calm 시선이 내려온 뒤 다시 터질 때까지 · face 뚜껑이 들리고 얼굴까지 · pull 다 닫는 데 끌어내릴 길이(화면 높이의 비율) */
  const T = { give: 2.8, soft: 3.8, nudge: 1.4, look: .42, hatch: { knock: [.5, 1.15], crack: 1.75, face: .5, pull: .15, late: .5, ajar: [1.4, 2.6], calm: [.9, 2.4] }, rider: { step: .52, shake: 1.5, dark: .4, swipe: 40 },
    /* flap 날개 하나에 주는 시간 · out 갑자기 나오는 정도(0~1, 1이면 다 나와 실패) · grow 1초에 밀고 나오는 정도 · hit 한 번 두드려 들어가는 정도 · tape 봉하는 시간 · rub 그어야 하는 길이(상자 너비의 비율) · duo 둘일 때 덜 들어감 */
    box: { look: .3, flap: .75, hand: { out: .5, grow: .3, hit: .15 }, arm: { out: .52, grow: .34, hit: .12 }, head: { out: .5, grow: .3, hit: .088 }, tape: 2.3, rub: .5, soft: .7, duo: .62 } };
  const LOOK = .56, C = .95, F = .81, OPEN = .8, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));          // LOOK 천장이 차지하는 화면 높이 · C 눈에서 천장까지(m) · F 화면 너비에 대한 초점 거리 · OPEN 뚜껑이 들린 각(라디안)
  const GRIP = 133 / 1252;                                                   // hatch-hands 그림에서 뚜껑 가장자리의 높이(scripts/elevator/inside.py)
  const HX = .285, Y0 = .47, Y1 = .86;                                        // 뚜껑: 반 너비 · 가까운 쪽(경첩) · 먼 쪽(열리는 쪽)
  let force = null, cv, k, pics = {}, G = null, run = null, base = null, key = "", look = 0;
  const get = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/inside/${n}.webp?v=1`; });
  const has = (n) => !!pics[n];
  async function looks(list = ["hatch", "hatch-hands", "rider", "box", "box-hand", "box-arm", "box-head"]) { (await Promise.all(list.map(get))).forEach((i, n) => { pics[list[n]] = i; }); }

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
    if (look > .02 && edge.y > px(0, Y0)[1] + 20) r.grab = [edge.h[0], strap(g, edge.h, t, r.hold, q)]; for (const p of r.dust) { const e = t - p.t; if (e < 0 || e > 1.6) continue; const y = p.y + 34 * e + 190 * e * e; g.fillStyle = `rgb(${120 * q | 0} ${118 * q | 0} ${104 * q | 0} / ${1 - e / 1.6})`; g.fillRect(Math.round(p.x + p.v * e), Math.round(y), p.s, p.s + (e > .4 ? 1 : 0)); }
    if (q < 1) { g.fillStyle = `rgb(2 3 3 / ${.55 * (1 - q)})`; g.fillRect(0, 0, W, H); }
  }
  const puff = (r, t, n) => { for (let i = 0; i < n; i++) { const [a, b] = px((Math.random() - .5) * .62, Y0 + Math.random() * (Y1 - Y0)); r.dust.push({ t: t + Math.random() * .25, x: a, y: b, v: (Math.random() - .5) * 26, s: Math.random() < .25 ? 2 : 1 }); } };

  /* ---------- 진행 ---------- */
  /** G 는 game.js 가 줌: 시계 · 기다리기 · 소리 · 흔들림. 막으면 true, 못 막으면 false */
  const box2 = (w) => G.A.parcel && G.A.parcel(w, 1.2, 0, G.soft);          // 골판지 소리(음향팀 41판). 없으면 있는 소리를 빌려 씀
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
    r.to = OPEN; r.seen = G.clock; r.live = true; snd("peek"); let nudged = false; const win = () => r.done; const pull = () => (r.grab || [W / 2, H * .4]).map((v) => v * D); EV.cue.on("drag", { wait: 1, size: .2, at: () => [pull()], to: () => [pull()[0], pull()[1] + innerHeight * .24] });
    await G.until(() => {
      const e = G.clock - r.seen; r.face = .74 * cl(e / .1) + .26 * cl(e / give); if (!r.hold && !r.touched && !nudged && e > T.nudge) { nudged = true; r.kick = G.clock; snd("pull"); }          // 손잡이가 저 혼자 덜컥
      r.jx = r.hold && !G.soft ? Math.round(Math.sin(G.clock * 47) * 1.4) : 0; return win() || e > give || !live(me);
    }); r.live = false; EV.cue.off(); if (!live(me)) return end();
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
    me.sick = null; me.turned = who; me.aboard = me.aboard.filter((x) => x !== who); G.cctv(); G.dim(false); EV.stage.st.cab = 1; cv.hidden = false; r.vis = 1; r.seen = G.clock; r.live = true; play("blood1", .8, .8); let nudged = false; EV.cue.on("drag", { wait: .8, size: .24, at: () => [[W * D * .24, cv.clientHeight * .55]], to: () => [W * D * .7, cv.clientHeight * .53] });
    await G.until(() => {
      const e = G.clock - r.seen, S = T.rider.step, rush = give - .5, n = Math.floor(Math.min(e, rush) / S), u = Math.min(e, rush) / S - n; if (n !== r.n) { r.n = n; if (n && e < rush) { play("boot" + (1 + n % 3), .5, .82); G.jolt(.18); } }          // 한 발씩 디디고 디딜 때마다 가까워짐. 마지막 0.5초는 갑자기 달려듦
      r.walk = e < rush ? Math.PI * (n + ss(u * 1.25)) : r.walk + (G.clock - r.was) * 17; r.was = G.clock; r.z = 1 + .036 * (n + ss(u * 1.6)) + (e > rush ? .42 * Math.pow((e - rush) / .5, 2) : 0); r.x = 0; if (!nudged && !r.done && e > T.nudge) { nudged = true; r.kick = G.clock; EV.door.hit(G.clock, .6, { soft: G.soft }); EV.stage.st.door = .1; play("body2", .7); }          // 스스로 비틀거려 문에 부딪히고 문이 조금 벌어짐
      return r.done || e > give || !live(me);
    }); r.live = false; EV.cue.off(); if (!live(me)) return end(); if (!r.done) { r.lost = true; return false; }
    r.off = G.clock; r.z0 = r.z; snd("shove"); await G.wait(.14); if (!live(me)) return end(); EV.stage.st.door = .72; r.thru = G.clock; snd("burst"); G.wait(.5).then(() => { if (live(me)) snd("fall"); }); G.jolt(1.1); EV.door.hit(G.clock, 1, { soft: G.soft }); if (navigator.vibrate) navigator.vibrate(60);
    await G.until(() => G.clock - r.thru > .55 || !live(me)); cv.hidden = true; if (!live(me)) return end(); await G.until(() => EV.stage.st.door <= 0 || !live(me)); if (!live(me)) return end(); await G.wait(1.1); if (!live(me)) return end(); end(); return true;
  }
  /** 걸음: 발은 바닥에 두고 골반 · 어깨 · 고개 순서로 늦게 기울고, 든 발은 무릎 아래만 조금 올라감(얼굴은 줄 단위로 옆으로만 움직여 뭉개지지 않음) */
  let gaitC = null; function gait(m, ph, big) {
    const w = m.width, h = m.height, pad = Math.ceil(h * .05); if (!m.px) m.px = m.getContext("2d").getImageData(0, 0, w, h).data; if (!gaitC) gaitC = document.createElement("canvas"); gaitC.width = w + pad * 2; gaitC.height = h; const g = gaitC.getContext("2d"), I = g.createImageData(gaitC.width, h), d = I.data, s = m.px, W2 = gaitC.width;
    for (let y = 0; y < h; y++) { const v = y / h, lag = v < .22 ? 1.15 : .7 * (1 - v), dx = Math.round(h * .03 * big * Math.sin(ph - lag) * (1 - v * v) + (v < .22 ? h * .009 * big * Math.sin(ph - 1.7) : 0)), k0 = ss((v - .56) / .24) * h * .034 * big; for (let x = 0; x < w; x++) {
      const up = k0 ? Math.round(k0 * Math.max(0, x < w * .5 ? Math.sin(ph + .6) : -Math.sin(ph + .6))) : 0, sy = y + up; if (sy >= h) continue; const o = (sy * w + x) * 4; if (!s[o + 3]) continue; const e = (y * W2 + x + pad + dx) * 4; d[e] = s[o]; d[e + 1] = s[o + 1]; d[e + 2] = s[o + 2]; d[e + 3] = 255; } }
    g.putImageData(I, 0, 0); return gaitC;
  }
  function man(r, t) {
    const S = EV.stage.geo(), door = EV.stage.HW * S.S / D, cx = S.CX / D, fl = S.CY / D + 12, g = k; let z = r.z, a = 1, dy = 0, x = r.x;
    if (r.kick != null) { const e = t - r.kick; if (e < .5) z -= .14 * Math.sin(Math.PI * cl(e / .5)); }
    if (r.off != null) { const e = t - r.off; z = r.z0 + (.92 - r.z0) * ss(e / .14); x = r.dx * 10 * ss(e / .14); }
    if (r.thru != null) { const e = (t - r.thru) / .5; z = .92 - .3 * cl(e); dy = 260 * e * e; a = 1 - ss((e - .25) / .6); }
    const h = door * 2 * 2.05 * z, i = pics.rider, m0 = shot("rider", Math.max(8, Math.round(h * i.width / i.height / 3) * 3)), m = r.off == null ? gait(m0, r.walk || 0, G.soft ? .5 : 1) : m0; g.save();
    if (r.thru != null) { const o = EV.stage.st.door * door; g.beginPath(); g.rect(Math.round(cx - o), 0, Math.round(o * 2), S.CY / D); g.clip(); g.fillStyle = "#020303"; g.fillRect(0, 0, W, cv.height); } else { g.fillStyle = "rgb(0 0 0/.55)"; g.beginPath(); g.ellipse(cx + x, fl, m.width * .34, 7, 0, 0, 7); g.fill(); }
    g.drawImage(m, Math.round(cx + x - m.width / 2), Math.round(fl + dy - m.height)); if (a < 1) { g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgb(2 3 3 / ${1 - a})`; g.fillRect(0, 0, W, cv.height); } g.restore();
  }
  /* ---------- 택배 상자 ----------
     시선이 바닥으로 내려감(화면 전체가 위로). 상자 그림은 닫힌 한 장이고 윗면을 두 날개로 잘라 바깥 모서리를 축으로 들어 올림 */
  const LOW = .6, BW = .8, TOPQ = { bl: [.19, .028], br: [.812, .028], fr: [.992, .568], fl: [.008, .568], sb: [.497, .02], sf: [.497, .55] };          // LOW 바닥이 차지하는 화면 높이 · BW 상자 너비(화면 너비의 비율) · TOPQ box.webp 안의 윗면(뒤 왼쪽 · 뒤 오른쪽 · 앞 오른쪽 · 앞 왼쪽 · 이음매 뒤 · 앞)
  const PART = { hand: { v: .99, x: -.17, w: .36, side: 0 }, arm: { v: .99, x: .14, w: .42, side: 1 }, head: { v: 1, x: 0, w: .9, side: 2 } };          // 나오는 곳: v 이음매의 뒤(0)~앞(1) · x 이음매에서 옆으로 · w 너비(상자 너비의 비율) · side 0 왼쪽 날개 · 1 오른쪽 · 2 둘 다
  const FLAPS = [[.3, .12], [.24, .4], [.7, .12], [.76, .4]];          // 날개 끝 넷을 누르는 자리(상자 너비의 비율): 왼쪽 뒤 · 왼쪽 앞 · 오른쪽 뒤 · 오른쪽 앞
  let floor = null, fkey = "", boxd = null; const lerp = (a, b, t) => a + (b - a) * t, mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  function ground() {
    const h = Math.round(cv.height * LOW), id = W + "," + h; if (id === fkey) return; fkey = id; floor = document.createElement("canvas"); floor.width = W; floor.height = h; const g = floor.getContext("2d"), I = g.createImageData(W, h), d = I.data;
    for (let j = 0; j < h; j++) { const z = 1.5 / (.62 + j / h * 1.5), zy = z * 1.25; for (let i = 0; i < W; i++) {
      const x = (i + .5 - W / 2) / W * z * 1.15, o = (j * W + i) * 4, n = N1(x * 7 + 11, zy * 7), m = N2(x * 26, zy * 26 + 5), t = N1(x * 120 + 3, zy * 120); let v = .5 + .4 * n + .2 * (t - .5), c = [41 * v, 45 * v, 42 * v];
      const u = x / .062, w = zy / .062, a = Math.floor(u) + Math.floor(w), fu = u - Math.floor(u) - .5, fw = w - Math.floor(w) - .5, p = a & 1 ? fu + fw : fu - fw, q = a & 1 ? fu - fw : fu + fw; if (Math.abs(p) < .13 && Math.abs(q) < .56) c = c.map((e) => e * (p < 0 === !(a & 1) ? 1.55 : 1.2)); else if (Math.abs(p) < .24 && Math.abs(q) < .6) c = c.map((e) => e * .55);          // 미끄럼 막는 빗금 무늬 철판
      const rust = ss((n * .55 + m * .35 - .5) * 9); c = c.map((e, k) => e * (1 - rust * .6) + [34, 21, 15][k] * rust * .6 * (.6 + m)); const wet = ss((N2(x * 5 + 40, zy * 5) - .66) * 9); c = c.map((e) => e * (1 - .22 * wet));
      const l = (1.05 - .55 * Math.pow(Math.abs(i / W - .5) * 2, 2)) * (j < 9 ? .2 + j * .06 : 1) * (.75 + .35 * Math.sin(Math.PI * Math.min(1, j / h * 1.1))); d[o] = c[0] * l; d[o + 1] = c[1] * l; d[o + 2] = c[2] * l; d[o + 3] = 255; } }
    g.putImageData(I, 0, 0);
  }
  /** 날개 하나. s 0 왼쪽 · 1 오른쪽, a0 · a1 뒤쪽 끝과 앞쪽 끝이 들린 각 */
  function flap(g, m, ox, oy, s, a0, a1) {
    const w = m.width, h = m.height, P = (p) => [p[0] * w, p[1] * h], q = TOPQ, hb = P(s ? q.br : q.bl), hf = P(s ? q.fr : q.fl), sb = P(q.sb), sf = P(q.sf); if (!boxd || boxd.m !== m) boxd = { m, d: m.getContext("2d").getImageData(0, 0, w, h).data };
    const src = boxd.d, up = Math.round(w * .55), I = g.getImageData(ox - 4, oy - up, w + 8, h + up), d = I.data, IW = I.width, nv = Math.round((hf[1] - hb[1]) * 2);
    for (let j = 0; j < nv; j++) { const v = j / (nv - 1), A = mid(hb, hf, v), B = mid(sb, sf, v), a = lerp(a0, a1, ss(v)), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.abs(dx), ex = dx * Math.cos(a) * (1 + .1 * Math.sin(a)), ey = dy - L * .8 * Math.sin(a), nu = Math.round(L * 1.9), sh = 1 - .42 * Math.sin(a);
      for (let i = 0; i < nu; i++) { const u = i / (nu - 1), sx = Math.round(A[0] + dx * u), sy = Math.round(A[1] + dy * u), o = (Math.min(h - 1, sy) * w + sx) * 4; if (!src[o + 3]) continue; const bend = Math.sin(u * Math.PI) * a * L * .06, tx = Math.round(A[0] + ex * u) + 4, ty = Math.round(A[1] + ey * u + bend) + up; if (tx < 0 || tx >= IW || ty < 0 || ty >= I.height) continue; const e = (ty * IW + tx) * 4, rim = a > .06 && (u > .975 || v > .985) ? 1.35 : 1, dk = u > .93 && a > .06 && rim === 1 ? .7 : 1; for (let k2 = 0; k2 < 3; k2++) d[e + k2] = Math.min(150, src[o + k2] * sh * rim * dk); d[e + 3] = 255; } }
    g.putImageData(I, ox - 4, oy - up);
  }
  const spot = (r) => { const w = Math.round(W * BW), m = shot("box", w), fh = Math.round(cv.height * LOW); return { m, w, x: Math.round((W - w) / 2), y: cv.height - fh + Math.round((fh - m.height) * .62) }; };
  function parcel(r, t) {
    const g = k, y0 = cv.height - Math.round(look * cv.height * LOW); g.drawImage(floor, 0, y0); const S = spot(r), m = S.m, w = S.w, h = m.height, ox = S.x + Math.round(r.jx), oy = S.y + Math.round(r.jy) + (y0 - (cv.height - floor.height)); if (oy > cv.height) return;
    g.fillStyle = "rgb(2 3 3/.6)"; g.beginPath(); g.ellipse(W / 2, S.y + (oy - S.y - Math.round(r.jy)) + h * .95, w * .5, h * .1, 0, 0, 7); g.fill(); g.drawImage(m, ox, oy); const P = (p) => [ox + p[0] * w, oy + p[1] * h], any = r.f.some((a) => a > .015);
    if (any) {
      const q = [TOPQ.bl, TOPQ.br, TOPQ.fr, TOPQ.fl].map(P); const poly = (l, c) => { g.beginPath(); l.forEach((p, i) => g[i ? "lineTo" : "moveTo"](Math.round(p[0]), Math.round(p[1]))); g.closePath(); g.fillStyle = c; g.fill(); }; poly(q, "#030303"); poly([q[0], q[1], [q[1][0] - w * .03, q[1][1] + h * .1], [q[0][0] + w * .03, q[0][1] + h * .1]], "#15110c");          // 안쪽 뒷벽
      const put = (p) => { const D = PART[p.k], i = shot("box-" + p.k, Math.round(w * D.w)), B = P(mid(TOPQ.sb, TOPQ.sf, D.v)), s = Math.max(0, Math.min(1, p.p)), hi = Math.round(i.height * (p.k === "head" ? .16 + .84 * s : .3 + .7 * s)), bx = Math.round(B[0] + D.x * w - i.width / 2 + p.jx), by = Math.round(B[1] + h * .03); g.drawImage(i, 0, 0, i.width, hi, bx, by - hi, i.width, hi); };
      for (const s of [0, 1]) if (Math.max(r.f[s * 2], r.f[s * 2 + 1]) >= 0) flap(g, m, ox, oy, s, r.f[s * 2], r.f[s * 2 + 1]); for (const p of r.parts) if (p.p > 0) put(p);
    }
    /* 테이프: 앞 끝이 말린 채 까딱거리다가, 그은 만큼 이음매에 붙음 */
    if (r.tape != null) {
      const u = 1 - cl(r.tape), A = P([TOPQ.sf[0], TOPQ.sf[1] + .02]), B = P([TOPQ.sb[0], TOPQ.sb[1]]), E = mid(B, A, u), wa = (v) => w * lerp(.042, .066, v), row = (x, y, hw, v, n) => { const a = Math.round(x - hw), b = Math.round(x + hw), c = (q) => `rgb(${92 * q | 0} ${79 * q | 0} ${60 * q | 0})`; g.fillStyle = "#15110b"; g.fillRect(a - 1, y, b - a + 2, 1); g.fillStyle = c(v * (.92 + .16 * N2(3, n * .5))); g.fillRect(a, y, b - a, 1); g.fillStyle = c(v * 1.18); g.fillRect(a + Math.round(hw * .3 + 2 * N1(9, n * .3)), y, Math.max(1, Math.round(hw * .3)), 1); g.fillStyle = c(v * .72); g.fillRect(b - 2, y, 2, 1); };
      for (let y = Math.round(E[1]); y <= Math.round(A[1]) && r.tape > 0; y++) { const v = (y - B[1]) / (A[1] - B[1]); row(lerp(B[0], A[0], v), y, wa(v), .95, y - oy); }
      if (r.tape < 1) { const L = Math.round(w * .2), sway = r.rub ? 0 : Math.sin(t * 9) * w * .025; for (let i = 0; i < L; i++) { const q = i / L, jag = i > L - 3 ? (3 - L + i) * 2 : 0; row(E[0] + sway * q * q - w * .02 * q, Math.round(E[1] - i * (1 - .35 * q)), wa(u) * (1 + .22 * q) - jag, .6 + .85 * Math.sin(q * 2.2), i + 60); } }          // 들린 끝: 접힌 곳은 어둡고 위로 갈수록 등 빛을 받음
    }
    if (r.leap != null) {          // 못 막음: 머리가 상자를 뚫고 눈앞까지. 네 장 만에
      const e = Math.min(3, Math.floor((t - r.leap) / .05)), z = [1, 1.35, 1.9, 2.7][e], i = shot("box-head", Math.round(w * .86 * z)), by = Math.round(oy + h * (.62 + .5 * e)); g.drawImage(i, Math.round(W / 2 - i.width / 2), by - i.height);
    }
    const lit = EV.stage.st.cab > .9 ? 1 : .5; if (lit < 1) { g.fillStyle = "rgb(2 3 3/.45)"; g.fillRect(0, y0, W, cv.height); }
  }
  async function box(me, full = true) {
    const B = T.box, sl = G.soft ? B.soft : 1, two = G.duo, r = run = { kind: "box", f: [0, 0, 0, 0], ft: [0, 0, 0, 0], parts: [], jx: 0, jy: 0, bump: 0, tape: null, step: "", dust: [] }; fit(); ground(); shot("box", Math.round(W * BW)); const sec = async (s) => { await G.wait(s); return live(me); };
    /* 등 뒤에서 상자가 두 번 들썩 → 시선이 내려감 → 또 들썩(복도의 기사가 든 상자와 같은 단서) */
    const thump = (v) => { r.bump = v; snd("roof1"); G.jolt(.25 * v); if (navigator.vibrate) navigator.vibrate(20); }; if (!await sec(.45)) return end(); thump(.6); if (!await sec(.3)) return end(); thump(1); if (!await sec(.55)) return end();
    cv.hidden = false; const t0 = G.clock; await G.until(() => { const e = (G.clock - t0) / B.look; look = ss(e); return e >= 1 || !live(me); }); if (!live(me)) return end(); if (!await sec(.35)) return end(); thump(.7); if (!await sec(.3)) return end(); thump(1.1); if (!await sec(.4)) return end();
    /* ① 날개 끝이 여기저기서 들림. 눌러 내리면 다음 것. 늦으면 들린 채로 넘어감. 함께면 양쪽이 같이 */
    let open = 0; if (full) {
      const pt = (x) => { const S = spot(r), a = FLAPS[x]; return [(S.x + a[0] * S.w) * D, (S.y + a[1] * S.w) * D]; }; EV.cue.on("tap", { wait: .4, size: .18, at: () => (r.up || []).flatMap((x) => { const p = pt(x); return [p, [p[0] + 10, p[1] + 8]]; }) }); const o = (Math.random() < .5 ? [1, 2, 0] : [3, 0, 2]), list = two ? [[1, 3], [0, 2]] : o.map((x) => [x]); r.step = "flap"; r.live = true;
      for (const [n, l] of list.entries()) { r.up = l.slice(); l.forEach((x) => { r.ft[x] = .62; }); box2("bump") || snd("lift"); const a = G.clock, max = (B.flap - n * .1) / sl + (n ? 0 : .35); await G.until(() => !r.up.length || G.clock - a > max || !live(me)); if (!live(me)) return end(); if (r.up.length) open++; if (!await sec(.07)) return end(); }
      EV.cue.off(); r.live = false; r.up = null; if (!await sec(.16)) return end();
    }
    /* ② 손 → 팔 → 머리. 점점 큰 것이 다른 틈으로 */
    const pop = async (ks, more = 0) => {
      r.step = "push"; r.live = true; r.parts = ks.map((x) => ({ k: x, p: .02, jx: 0, kick: 0, c: 0 })); const s = G.clock, z = r.parts; for (const p of z) { const d = PART[p.k].side; if (d !== 1) r.ft[0] = r.ft[1] = p.k === "head" ? .95 : .5; if (d !== 0) r.ft[2] = r.ft[3] = p.k === "head" ? .95 : .5; if (p.k === "hand") { r.ft[0] = .12; r.ft[1] = .8; } if (p.k === "arm") { r.ft[2] = .55; r.ft[3] = 1; } } snd("peek"); box2("tear") || snd("lift"); G.jolt(.7); r.bump = 1; let was = G.clock; EV.cue.on("tap", { wait: ks.includes("head") ? .6 : .4, size: .18, at: () => { const S = spot(r); return r.parts.filter((p) => !p.out).flatMap((p) => [-.1, .1].map((e) => [(S.x + (.5 + PART[p.k].x + e) * S.w) * D, (S.y + (p.k === "head" ? .34 : .4) * S.w) * D])); } });
      await G.until(() => { const dt = Math.min(.05, G.clock - was), e = G.clock - s; was = G.clock; for (const p of z) { if (p.out) { p.p = Math.max(0, p.p - dt * 5); continue; } const C = B[p.k]; if (e < .1) p.p = Math.max(p.p, (C.out + more) * e / .1); else p.p += C.grow * sl * dt * (p.kick > .3 ? .15 : 1); p.kick = Math.max(0, p.kick - dt * 7); p.jx = (p.c % 2 ? 1 : -1) * Math.round(4 * p.kick) + (G.soft ? 0 : Math.round(Math.sin(G.clock * 31) * 1.1)); if (p.p >= 1) r.lost = true; } return r.lost || z.every((p) => p.out && p.p <= 0) || !live(me); });
      EV.cue.off(); r.live = false; if (!live(me)) return null; if (r.lost) return false; r.parts = []; r.ft = [0, 0, 0, 0]; r.snap = true; snd("slam"); G.jolt(.6); if (navigator.vibrate) navigator.vibrate(30); return await sec(.14) ? true : null;
    };
    for (const ks of two ? [["hand", "arm"], ["head"]] : [["hand"], ["arm"], ["head"]]) { const v = await pop(ks, open ? .06 : 0); if (v === null) return end(); if (!v) return burst(me, r); }
    /* ③ 풀린 테이프 끝이 까딱거리고 상자가 들썩임. 이음매를 쭉 그으면 붙음. 늦으면 머리가 한 번 더 */
    if (full) for (let n = 0; ; n++) {
      r.step = "tape"; r.tape = r.tape || 0; r.rub = 0; r.live = true; const a = G.clock; let beat = a + .5; EV.cue.on("drag", { wait: .3, size: .18, at: () => { const S = spot(r); return [[(S.x + .5 * S.w) * D, (S.y + .56 * S.w) * D]]; }, to: () => { const S = spot(r); return [(S.x + .5 * S.w) * D, (S.y + .08 * S.w) * D]; } }); await G.until(() => { if (G.clock > beat && r.tape < 1) { beat += .55; r.bump = .8; r.f = r.f.map((x) => Math.max(x, .2)); box2("bump") || snd("roof1"); } return r.tape >= 1 || G.clock - a > B.tape / sl || !live(me); });
      EV.cue.off(); r.live = false; if (!live(me)) return end(); if (r.tape >= 1) break; r.tape = null; const v = await pop(["head"], n * .14); if (v === null) return end(); if (!v) return burst(me, r);
    }
    /* 안에서 한 번 더 받지만 열리지 않음 → 긁는 소리 → 조용 */
    if (full) { r.tape = 1; snd("slam"); G.jolt(.5); } if (!await sec(.5)) return end(); r.bump = .5; box2("bump") || snd("roof1"); if (!await sec(.5)) return end(); snd("claw"); if (!await sec(.55)) return end();
    const t1 = G.clock; await G.until(() => { const e = (G.clock - t1) / (B.look * 1.4); look = 1 - ss(e); return e >= 1 || !live(me); }); end(); return true;
  }
  /** 다 나와 버림: 눈앞까지 튀어 오르고 등이 나감. 켜지면 상자는 벌어진 채 비어 있음. 끝인지 한 칸 줄어드는지는 game.js */
  async function burst(me, r) {
    r.lost = true; r.parts = []; r.leap = G.clock; r.ft = [1, 1, 1, 1]; if (!box2("out")) { if (!G.soft) G.A.pounce("hatch"); snd("burst"); } G.jolt(1.3); if (navigator.vibrate) navigator.vibrate([90, 40, 120]); await G.wait(.26); if (!live(me)) return end();
    const S = EV.stage.st; G.dim(true); S.cab = 0; r.leap = null; r.dark = true; snd(false); play("cut", .8); await G.wait(.7); if (!live(me)) return end(); snd("claw"); await G.wait(.45); if (!live(me)) return end(); r.dark = false; r.empty = true; r.f = [.95, .9, .8, 1]; r.ft = r.f.slice(); G.dim(false); S.cab = .8; await G.wait(1.2); return live(me) ? false : end();
  }
  /** 다 나온 뒤에도 생명력이 남았을 때: 시선을 올리고 다시 내려감 */
  async function spare(me) { const t = G.clock; await G.until(() => { const e = (G.clock - t) / .5; look = 1 - ss(e); return e >= 1 || !live(me); }); EV.stage.st.cab = 1; end(); }
  function end() { if (run) EV.cue.off(); run = null; look = 0; set(0); if (cv) cv.hidden = true; return null; }
  let shown = -1; const set = (v) => { if (v === shown) return; shown = v; const s = document.body.style; if (v) s.setProperty("--look", (v > 0 ? Math.round(v * H) : -Math.round(-v * cv.height * LOW)) * D + "px"); else s.removeProperty("--look"); document.body.classList.toggle("is-look", !!v); };
  /** 매 장면(멈춤이면 부르지 않음) */
  function tick(t, dt) {
    const r = run; if (!r) return; if (r.kind === "box") {
      r.f = r.f.map((a, i) => a + (r.ft[i] - a) * Math.min(1, dt * (r.ft[i] > a ? 26 : 34))); r.bump = Math.max(0, r.bump - dt * 7); const b = r.bump; r.jy = -Math.abs(Math.sin(b * 6)) * 7 * b; r.jx = Math.sin(b * 23) * 3 * b; if (cv.hidden) return;
      set(-look); cv.style.transform = ""; k.clearRect(0, 0, W, cv.height); if (r.dark) { k.fillStyle = "#020303"; k.fillRect(0, cv.height - Math.round(look * cv.height * LOW), W, cv.height); } else parcel(r, t);
    } else if (r.kind === "hatch") {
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
    /* 상자: 누를 때마다 "ibox" 상자 기준 자리 · 그은 길이 "irub"(상자 너비의 비율, 누른 뒤 더 그은 만큼) */
    const inbox = (e) => { const S = spot(run); return [+((e.clientX / D - S.x) / S.w).toFixed(2), +((e.clientY / D - S.y) / S.w).toFixed(2)]; }, rub = new Map();
    cv.addEventListener("pointerdown", (e) => { const r = run; if (!r || r.kind !== "box" || !r.live || G.paused) return; if (r.step === "tape") { rub.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) {} } else send("ibox", inbox(e)); });
    cv.addEventListener("pointermove", (e) => { const r = run, a = rub.get(e.pointerId); if (!a || !r || r.step !== "tape" || !r.live || G.paused) return; const l = Math.hypot(e.clientX - a[0], e.clientY - a[1]) / D / (W * BW); if (l < .04) return; rub.set(e.pointerId, [e.clientX, e.clientY]); send("irub", +l.toFixed(3)); });
    for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, (e) => rub.delete(e.pointerId));
    cv.addEventListener("pointerdown", (e) => { const r = run; if (!r || r.kind === "box" || !r.live || G.paused || id != null) return; id = e.pointerId; cv.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; last = 0; if (r.kind === "hatch") send("ihold"); });
    cv.addEventListener("pointermove", (e) => { const r = run; if (e.pointerId !== id || !r || !r.live || G.paused) return; if (r.kind === "hatch") { const p = +((e.clientY - y0) / innerHeight).toFixed(3); if (p !== last) { last = p; send("ipull", p); } } else if (Math.hypot(e.clientX - x0, e.clientY - y0) > T.rider.swipe) { id = null; send("ipush", Math.sign(e.clientX - x0) || 1); } });
    for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, (e) => { if (e.pointerId !== id) return; id = null; if (run && run.kind === "hatch") send("ilet"); });
  }
  /** 보낸 손동작이 판에 닿는 곳. who 0 · 1(혼자면 0). 함께 하기에서는 둘 다 끌어야 닫히고(한 사람만 끌면 duo.lid 만큼만 내려옴), 둘 다 밀어야 나감(한 사람만 밀면 비틀거리기만 함) */
  const drawn = (h) => { const l = Object.values(h).map((x) => x.p), top = l.length ? Math.max(...l) : 0; return G.duo ? Math.max(l.length > 1 ? Math.min(...l) : 0, Math.min(top, T.hatch.pull * EV.EASY.duo.lid)) : top; };
  function act(who, n, v) {
    const r = run; if (!r || !r.live) return false; const h = r.by = r.by || {};
    if (n === "ihold" && r.kind === "hatch") { h[who] = { from: (OPEN - r.a) / OPEN * T.hatch.pull, p: 0 }; h[who].p = h[who].from; r.hold = r.touched = true; r.pull = drawn(h); snd("pull"); if (r.grab) EV.cue.poke(r.grab[0] * D, r.grab[1] * D); }
    else if (n === "ipull" && h[who]) { h[who].p = Math.max(0, h[who].from + v); const p = drawn(h); if (Math.floor(p / .04) > Math.floor(r.pull / .04)) snd("pull"); r.pull = p; if (p >= T.hatch.pull) r.sure = true; }
    else if (n === "ilet" && h[who]) { delete h[who]; r.hold = Object.keys(h).length > 0; if (r.hold) r.pull = drawn(h); else r.kick = null; }
    else if (n === "ipush" && r.kind === "rider") { r.dx = v; h[who] = G.clock; EV.cue.poke(W * D * .45, cv.clientHeight * .54); if (!G.duo || G.clock - (h[1 - who] ?? -9) < EV.EASY.duo.wait) r.done = true; else { r.kick = G.clock; G.jolt(.5); play("body2", .7); } }
    else if (n === "ibox" && r.kind === "box") {
      const S = spot(r), hand = () => EV.cue.poke((S.x + v[0] * S.w) * D, (S.y + v[1] * S.w) * D), two = G.duo, near = (l, at) => l.map((x) => [x, Math.hypot(at(x)[0] - v[0], at(x)[1] - v[1])]).sort((a, b) => a[1] - b[1])[0];
      if (r.step === "flap" && r.up && r.up.length) { const f = near(r.up, (x) => FLAPS[x]); if (f[1] < .42) { r.up = r.up.filter((x) => x !== f[0]); r.ft[f[0]] = 0; r.bump = .5; hand(); snd("shove"); G.jolt(.3); if (navigator.vibrate) navigator.vibrate(15); } }
      else if (r.step === "push") { const l = r.parts.filter((p) => !p.out); if (!l.length) return true; const f = near(l, (p) => [.5 + PART[p.k].x, lerp(.02, .5, PART[p.k].v) - .16]); if (f[1] > .75) return true; const p = f[0]; p.p -= T.box[p.k].hit * (two && p.k === "head" ? T.box.duo : 1); p.kick = 1; p.c++; hand(); r.bump = Math.max(r.bump, .35); G.A.clap && G.A.clap(p.c % 2, G.soft); if (p.c % 3 === 0) G.A.strain(cl(1 - p.p)); G.jolt(.3); if (navigator.vibrate) navigator.vibrate(18); if (p.p <= .08) p.out = true; }
    }
    else if (n === "irub" && r.kind === "box" && r.step === "tape") { r.rub++; if (r.rub % 3 === 1) { (r.rub === 1 && box2("tear")) || snd("pull"); const S = spot(r); if (r.rub === 1) EV.cue.poke((S.x + .5 * S.w) * D, (S.y + .5 * S.w) * D); } r.tape = Math.min(1, r.tape + v / T.box.rub); }
    return true;
  }
  return { box, spare, set late(v) { force = v; }, T, looks, has, hatch, rider, tick, bind, act, end, get on() { return !!run; }, get run() { return run; } };
})();
