/**
 * 심야 승강기 — 태운 괴물이 뒤에서 천천히 입을 벌림. 유리에 비친 모습으로만 보이고, 어두워졌다 켜지면 유리에 피만 남음(화면팀 3, 콜린스 「셋 다 넣자」 2026-12-31)
 * EV.fx.start({kind: "mirror", mon: {who, rig}, pal, maw: 1 | 2 | 3, ...}) — 1 아직 안 끝남(3초쯤, 등이 켜지면 괴물이 없음. 이동 6.4초), 2 마지막 괴물(유리 가득, 피 많이, 암전), 3 = 2 를 짧게(어려움부터). 2 · 3 은 도착하지 않고 END[maw] 초 뒤 실패 화면으로
 * 사람이 다치는 모습은 없음. 「덜 놀라게」면 maw 를 주지 말 것(예전의 비친 얼굴만)
 */
window.EV = window.EV || {};
EV.maw = (function () {
  const T = EV.stage, st = T.st, C = (x) => Math.max(0, Math.min(1, x)), ss = (x) => { x = C(x); return x * x * (3 - 2 * x); }, im = {}, END = { 2: 6.3, 3: 4.3 }, WHEN = { 1: [1.8, 2.1, 3.9], 2: [1.9, 2.6, 4.6], 3: [1.4, 1.5, 2.7] };          // 얼굴이 바뀜 · 입이 벌어지기 시작 · 암전(초)
  const MY = { "hat-x": 110, park: 84, granny: 80, guard: 90, hood: 78, doyun: 82, "granny-b": 66, walker: 78, jogger: 84, cello: 92, nurse: 84, grandpa: 92, mover: 90, "jogger-x": 84, "cello-x": 50, "hood-x": 78, "guard-x": 84, "grin-wide": 78, coats: 72, rope: 66, sliver: 100, crawl: 104, "door-man": 60, "lg-white": 83 };                 // 그림(키 640)에서 입 높이
  const cv = document.createElement("canvas"); cv.width = 260; cv.height = 360; const g = cv.getContext("2d");
  const img = (n) => im[n] || (im[n] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(im[n] = EV.bust(n, i)); i.onerror = no; i.src = `img/who/${n}.webp?v=8`; }));
  const rnd = (r) => () => (r = r * 16807 % 2147483647) / 2147483647;
  /** 입을 m(0~1)만큼 벌린 윗몸. 아래턱을 내리고 그 사이를 까맣게, 이는 들쭉날쭉 */
  function gape(I, who, rig, m) {
    const r = EV.RIG[who] || EV.RIG[rig], cx = Math.round(I.width * r.c), y = MY[who] || MY[rig] || 84, d = m * 74, w = 13 + m * 13, R = rnd(11); g.clearRect(0, 0, 260, 360); g.globalCompositeOperation = "source-over"; g.drawImage(I, 0, 0);
    if (m > .01) {
      g.drawImage(I, cx - 25, y, 50, 24, cx - 25 - m * 2, y + d, 50 + m * 4, 24 + m * 6);              // 내려온 아래턱
      const lip = (o) => { g.beginPath(); g.moveTo(cx - w - o, y - 1); g.quadraticCurveTo(cx, y - 9 * m - o * 1.5, cx + w + o, y - 1); g.lineTo(cx + w * .9 + o, y + d * .72); g.quadraticCurveTo(cx, y + d * 1.22 + 3 + o, cx - w * .9 - o, y + d * .72); g.closePath(); g.fill(); };
      g.fillStyle = "#5c1d1a"; lip(3); g.fillStyle = "#220607"; lip(0); g.fillStyle = "#050102"; g.beginPath(); g.ellipse(cx, y + d * .5, w * .68, d * .38 + 1, 0, 0, 7); g.fill();
      if (m > .12) for (const up of [1, 0]) for (let i = -4; i <= 4; i++) { const x = cx + i * w * .2, e = 1 - Math.abs(i) / 7, L = (6 + R() * 9) * m * e + 2, yy = up ? y - 7 * m * e : y + d * (.78 + .3 * e) + 1; g.fillStyle = R() < .3 ? "#8f8262" : "#c9bd98"; g.beginPath(); g.moveTo(x - w * .1, yy); g.lineTo(x + w * .1, yy); g.lineTo(x + (R() - .5) * 3, yy + (up ? L : -L)); g.fill(); }
    }
    g.globalCompositeOperation = "destination-in"; const q = g.createLinearGradient(0, 210, 0, 350); q.addColorStop(0, "#000"); q.addColorStop(1, "rgb(0 0 0/0)"); g.fillStyle = q; g.fillRect(0, 0, 260, 360); T.put("maw", cv);
  }
  /** 유리창 하나에 튄 피(160 x 640). k 0~1 많고 적음, run 흘러내린 정도 */
  const bc = document.createElement("canvas"); bc.width = 160; bc.height = 640; const b = bc.getContext("2d");
  function blood(seed, k, run) {
    const R = rnd(seed); b.clearRect(0, 0, 160, 640); const N = Math.round(26 + 120 * k), cx = 40 + R() * 80, cy = 190 + R() * 60;
    for (let i = 0; i < N; i++) { const a = R() * 6.283, l = Math.pow(R(), .8) * (90 + 190 * k), x = cx + Math.cos(a) * l * .55, y = cy + Math.sin(a) * l, s = (1 - l / 330) * (3 + R() * (i < N * .2 ? 22 * k + 6 : 6)) + 1.5, c = R(), dr = R(); b.fillStyle = c < .3 ? "#2a0607" : c < .82 ? "#430a0a" : "#5e1410"; b.beginPath(); b.ellipse(x, y, s, s * (1 + R() * .7), a, 0, 7); b.fill();
      if (s > 6 && dr < .6) { const L = run * (60 + dr * 420) * k; b.fillRect(x - s * .16 - 1, y, s * .32 + 2, L); b.beginPath(); b.ellipse(x, y + L, s * .22 + 2, s * .3 + 3, 0, 0, 7); b.fill(); } }
  }
  function looks() { return Promise.all([...Object.keys(EV.EASY.people), ...EV.EASY.looks, "lg-white"].map(img)); }
  function tick(o, u) {
    const last = o.maw > 1, mon = o.mon, [turn, open, cut] = WHEN[o.maw], dark = u >= cut && u < cut + .32, swap = u >= turn && u < turn + .16, X = EV.fx.win().x;
    const pal = () => { if (o.pal && !last) st.glass.push({ n: "r:" + o.pal, ref: 1, x: X, z: .62, w: .62, h: 1.05, k: .95, a: .6 }); };          // 태운 주민은 끝까지 그대로
    if (!o.jaw && u >= Math.max(.1, cut - 3)) { o.jaw = true; if (EV.maw.sound) EV.maw.sound("open", o.maw); }          // 3초짜리 소리가 암전에 끝나게
    st.glass = []; const over = last && u >= END[o.maw] - .1; if (st.move) st.cab = swap || over ? .3 : u < open ? 1 : u < cut ? 1 - .45 * ss((u - open) / (cut - open)) : dark ? .04 : last ? .5 : .5 + .5 * ss((u - cut - .4) / .8);
    if (u < cut) {                                                          // 비친 모습(ref): 바깥이 어두운 높이에서만 보임. 등이 깜박하는 사이에 괴물 얼굴로 바뀜
      const m = Math.pow(C((u - open) / (cut - open)), 1.5) * (last ? 1 : .5), who = u < turn && mon.who !== mon.rig ? mon.rig : mon.who, I = im[who], s = 2 * (1 + (last ? 1.45 : .5) * Math.pow(C((u - open) / (cut - open)), 2.2)); if (swap) return; gape(I, who, mon.rig, who === "hat-x" ? 0 : m);          // 뒤집힌 얼굴은 입을 벌리지 않고 다가오기만 함
     
      const w = .36 * (260 / 226) * s, h = .36 * (360 / 226) * s, r = EV.RIG[who] || EV.RIG[mon.rig], off = (I.width * r.c / 260 - .5) * w; pal();
      st.glass.push({ n: "maw", ref: 1, one: 1, x: -X, off: -off, z: 1.98 - h * (1 - (MY[who] || MY[mon.rig] || 84) / 360) - .04 * (s - 2), w, h, k: .95, a: .92 });
    } else if (!dark || last) { if (!dark) pal();
      const e = u - cut, run = 1 - Math.exp(-e * 1.1); for (const i of last ? [-1, 1] : [-1]) { blood(i < 0 ? 23 : 71, last ? 1 : .32, run); T.put("mblood" + i, bc); st.glass.push({ n: "mblood" + i, x: i * X, z: .28, w: .5, h: 1.95, k: dark ? .35 : 1.1, a: .95 }); }          // 피는 유리에 묻은 것이라 문이 열릴 때 문짝과 함께 비켜남
      if (!o.hit) { o.hit = true; if (EV.maw.sound) EV.maw.sound("blood", o.maw, mon.kind); }
    }
    if (dark || over) for (const i of [-1, 1]) st.glass.push({ n: "jblack", x: i * X, z: -1, w: .9, h: 5, k: 1, a: over ? 1 : .9 });
    if (u > cut && u < cut + .8) st.jy += .03 * Math.exp(-(u - cut) * 6) * Math.sin((u - cut) * 34);
  }
  return { looks, tick, END };
})();
