/**
 * 심야 승강기 — 승강기 안 이벤트(기획팀 4, 콜린스 「엘베안에서도 이벤트 생기는거 하자 … 특정 조작으로 막는거야」 2026-12-31)
 * hatch 천장 뚜껑이 들리며 긴 머리카락이 내려옴 → 탁탁탁탁 쳐서 도로 닫음(콜린스 「문이 안열리게 막아야지. 아니면 머리카락이 내려오는걸로 할까? 천장에서?」 「머리카락은 탁탁탁탁 치면 막는거지」). 못 막으면 그 틈으로 괴물 · rider 태운 사람이 변함 → 손가락으로 밀쳐 냄(두드리기는 받지 않음)
 * box 바닥의 택배 상자(콜린스 「갑자기 택배물에서 괴물이 튀어나와서 특정 터치 조작으로」 「1,2,3번도 다 재밌겠는데」) → ① 들린 날개를 눌러 내림 ② 나오는 손 · 팔 · 머리를 여러 번 두드려 밀어 넣음 ③ 이음매를 쭉 그어 테이프로 봉함. 첫 판은 ②만
 * 층 사이에서 승강기가 덜컹 멈춘 사이에만. 글 · 화살표 없음. 기획: 프로젝트 폴더 elevator/inside/
 * 그림(점 크기 그대로, 투명): img/inside/hatch.webp(거꾸로 매달린 괴물. 위 끝이 뚜껑 가장자리) · hatch-hands.webp(같은 칸의 두 손만) · rider.webp(온몸) · 머리카락은 img/shroud/hair1 · 2(화면팀 13). 없으면 그 이벤트는 나오지 않음
 * 모두 뒤돌아본 승강기 안쪽에서 일어남(콜린스 「문쪽 말고. 우리가 뒤로 돌아보는거니깐. 시민들이 뒤에 있잖아」): 등 뒤 소리 → 옆으로 휙 돌아 안쪽 벽과 태운 주민(g.aboard)이 보임 → 이벤트 → 다시 문 쪽
 * 앞쪽(문 · 버튼 판)은 css 의 --turn 만큼 옆으로 밀려나고, 안쪽 벽 · 천장 · 바닥 · 주민은 모두 #inside 한 장에 그림. 안쪽 벽 그림 img/inside/rear.webp 가 없으면 코드로 그린 철판
 */
window.EV = window.EV || {};
EV.inside = (function () {
  /* 숫자는 초. give 얼굴이 보인 때부터 막을 시간 · soft 「덜 놀라게」 · nudge 손을 안 대면 저 혼자 움직여 보여 주는 때 · late 바로 안 나올 확률(콜린스 「바로 나오거나 안나오다가 나중에 나오거나」) · ajar 조금 열린 뚜껑을 올려다보는 동안 · calm 시선이 내려온 뒤 다시 터질 때까지 · p 는 뚜껑이 열린 정도(0 닫힘 ~ 1 다 열려 실패): out 갑자기 들리는 정도(첫 번째 · 두 번째) · heave 위에서 밀어 올리는 사이(초) · push 한 번에 열리는 정도 · hit 한 번 쳐서 닫히는 정도 · duo 둘일 때 덜 닫힘 */
  const T = { give: 2.8, soft: 3.8, nudge: 1.4, look: .42, hatch: { knock: [.5, 1.15], crack: 1.75, out: [.34, .52], heave: .6, push: .15, hit: .085, duo: .62, late: .5, ajar: [1.4, 2.6], calm: [.9, 2.4] }, rider: { step: .52, shake: 1.15, dark: .4, swipe: 40 },
    /* still 웅크린 채 · steps 한 번 기어 올 때마다의 초 · from 붙잡힌 힘(0 떼어 냄 ~ 1 끝) · grow 1초에 세지는 정도 · hit 손가락 방향을 한 번 바꿀 때 풀리는 정도 · swing 한 번에 그을 거리(화면 너비의 비율) */
    creep: { still: .75, steps: [.5, .3, .62, .24, .3], from: .55, grow: .2, hit: .125, swing: .16, duo: .62 },
    /* flap 날개 하나에 주는 시간 · out 갑자기 나오는 정도(0~1, 1이면 다 나와 실패) · grow 1초에 밀고 나오는 정도 · hit 한 번 두드려 들어가는 정도 · tape 봉하는 시간 · rub 그어야 하는 길이(상자 너비의 비율) · duo 둘일 때 덜 들어감 */
    box: { look: .3, flap: .75, hand: { out: .5, grow: .3, hit: .15 }, arm: { out: .52, grow: .34, hit: .12 }, head: { out: .5, grow: .3, hit: .088 }, tape: 2.3, rub: .5, soft: .7, duo: .62 } };
  /* 변할 수 있는 주민과 변한 그림(콜린스 「더 다양하게」 2027-01-01). 학생 · 어르신은 안 변함 */
  const TURN2 = { hood: "rider", guard: "guard-z", jogger: "jogger-x", park: "park-x", nurse: "nurse-x" };
  const can = (who) => !!pics[TURN2[who]], any = (list) => list.filter((n, i) => can(n) && list.indexOf(n) === i);
  const LOOK = .56, C = .95, F = .81, OPEN = .8, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));          // LOOK 천장이 차지하는 화면 높이 · C 눈에서 천장까지(m) · F 화면 너비에 대한 초점 거리 · OPEN 뚜껑이 들린 각(라디안)
  const GRIP = 231 / 1242;                                                   // hatch-hands 그림에서 뚜껑 가장자리의 높이(scripts/elevator/inside.py)
  const HX = .285, Y0 = .47, Y1 = .86;                                        // 뚜껑: 반 너비 · 가까운 쪽(경첩) · 먼 쪽(열리는 쪽)
  let force = null, cv, k, pics = {}, G = null, run = null, base = null, key = "", look = 0, turn = 0, way = 1;          // look 천장 · 바닥을 보는 정도 · turn 뒤돌아본 정도(0 문 ~ 1 안쪽) · way 앞쪽이 있는 쪽(1 왼쪽 · -1 오른쪽)
  const get = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/inside/${n}.webp?v=2`; });
  const has = (n) => (n === "creep" ? !!pics.crawl && !!pics["crawl-reach"] : n === "wall" || !!pics[n]) && (n !== "hatch" || !!pics.hair1 && !!pics.hair2);
  async function looks(list = ["hatch", "hatch-hands", "rider", "box", "box-hand", "box-arm", "box-head", "rear", "../shroud/hair1", "../shroud/hair2", "../who/guard-z", "../who/jogger-x", "../who/park-x", "../who/nurse-x", "../who/crawl", "../who/crawl-reach"]) { (await Promise.all(list.map(get))).forEach((i, n) => { pics[list[n].replace(/.*\//, "")] = i; }); WALL.forEach((n) => get("../who/" + n).then((i) => { if (i) pics["who-" + n] = i; })); }          // 벽을 보고 선 모습은 뒤에서 천천히 받음. 없으면 그 사람은 앞을 봄
  const WALL = ["guard-b", "hood-b", "jogger-b", "park-b", "nurse-b", "cello-b", "grandpa-b", "mover-b", "granny-b", "walker-b", "doyun-b", "parcel-e"];          // parcel-e 상자를 내려놓은 택배 기사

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
    const m = document.querySelector("#cv"), h = m.clientHeight; D = h / m.height; W = m.width; H = Math.round(m.height * LOOK); eye = Math.round(m.height * EYE); const id = W + "," + H; if (id === key) return; key = id; cv.width = W; cv.height = m.height; cv.style.width = m.clientWidth + "px"; cv.style.height = h + "px";
    base = document.createElement("canvas"); base.width = W; base.height = H; const g = base.getContext("2d"), I = g.createImageData(W, H), d = I.data;
    for (let j = 0; j < H; j++) { const y = C * F * W / (H + eye - j); for (let i = 0; i < W; i++) {
      const x = (i + .5 - W / 2) * y / (F * W), o = (j * W + i) * 4; let c = metal(x, y);
      const ex = Math.abs(x) - HX, ey = Math.max(Y0 - y, y - Y1), e = Math.max(ex, ey); if (e > 0 && e < .035) { const lip = e < .006 ? .12 : e > .029 ? .4 : 1.5 - (ey > ex ? y > Y1 ? .35 : .75 : 0); c = metal(x, y, true).map((a) => a * lip); } else if (e >= .035 && e < .075) c = c.map((a) => a * (.45 + .55 * (e - .035) / .04)); if (e <= 0) c = [2, 3, 3];
      if (j > H - 7) c = c.map((a) => a * (.25 + .1 * (H - j)));            // 문틀과 만나는 그늘
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } }
    g.putImageData(I, 0, 0); const at = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), w, h); };
    for (const x of [-HX - .018, HX + .018]) for (const y of [.55, .68, .82]) { const [a, b] = px(x, y); at(a - 1, b - 1, 3, 3, "#0b0e0d"); at(a - 1, b - 1, 2, 2, "#77807a"); }          // 나사
    lamp(g, at); shut = document.createElement("canvas"); shut.width = W; shut.height = H; const q = shut.getContext("2d", { willReadFrequently: true }); q.drawImage(base, 0, 0); lid(q, 0, 1); hall();
  }
  /** 승강기 안의 등: 뚜껑 뒤쪽 양옆의 긴 등 둘 가운데 하나는 나가 있음 */
  function lamp(g, at) { for (const [s, on] of [[-1, 1], [1, 0]]) { const q = [[.66, .5], [.73, .5], [.73, 1.12], [.66, 1.12]].map(([x, y]) => px(s * x * .62, y)); g.beginPath(); q.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p.map(Math.round))); g.closePath(); g.fillStyle = "#060807"; g.fill(); const r = [[.675, .52], [.715, .52], [.715, 1.1], [.675, 1.1]].map(([x, y]) => px(s * x * .62, y)); g.beginPath(); r.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p.map(Math.round))); g.closePath(); g.fillStyle = on ? "#a9b3a5" : "#20251f"; g.fill(); } }
  /** 뚜껑. a 들린 각. 가까운 쪽이 경첩이라 먼 쪽(문 쪽)이 위로 들림. 먼 쪽 가장자리의 화면 높이를 돌려줌 */
  function lid(g, a, light) {
    const L = Y1 - Y0 - .012, yo = (u) => Y0 + .006 + L * u * Math.cos(a), zo = (u) => C + L * u * Math.sin(a), top = px(0, yo(0), zo(0))[1], bot = px(0, yo(1), zo(1))[1], y0 = Math.round(top), y1 = Math.max(y0 + 1, Math.round(bot)), I = g.getImageData(0, y0, W, y1 - y0), d = I.data;
    for (let j = 0; j < y1 - y0; j++) { const s = (H + eye - (y0 + j + .5)) / (F * W), u = (C - s * (Y0 + .006)) / (s * L * Math.cos(a) - L * Math.sin(a)); if (u < 0 || u > 1) continue; const y = yo(u); for (let i = 0; i < W; i++) { const x = (i + .5 - W / 2) * y / (F * W); if (Math.abs(x) > HX - .006) continue; const v = Y0 + L * u, o = (j * W + i) * 4; let c = metal(x + .31, v + 3, true), q = (1.05 - .5 * Math.sin(a) * u) * light; const e = Math.min(HX - Math.abs(x), u * L, (1 - u) * L); if (e < .012) q *= .45; else if (e < .02) q *= 1.35; const rib = Math.abs(Math.abs(x) - .15); if (rib < .006) q *= .4; else if (rib < .012) q *= 1.25; d[o] = c[0] * q; d[o + 1] = c[1] * q; d[o + 2] = c[2] * q; d[o + 3] = 255; } }
    g.putImageData(I, 0, y0); return { y: Math.round(bot), x0: Math.round(px(-HX, yo(1), zo(1))[0]), x1: Math.round(px(HX, yo(1), zo(1))[0]), h: px(0, yo(.5), zo(.5)) };
  }
  /* 그림: 너비를 정해 점 단위로 찍음. 크기가 바뀔 때만 다시 줄임 */
  const small = {}; function shot(n, w) { const i = pics[n], id = n + Math.round(w); if (small[id]) return small[id]; const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(w * i.height / i.width); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height);
    const I = g.getImageData(0, 0, c.width, c.height), d = I.data; for (let o = 0; o < d.length; o += 4) { d[o + 3] = d[o + 3] > 120 ? 255 : 0; for (let e = 0; e < 3; e++) d[o + e] = Math.round(d[o + e] * (/^hair/.test(n) ? 1.25 : 1) / 9) * 9; } g.putImageData(I, 0, 0); return (small[id] = c); }          // 배경과 같은 점: 가장자리는 딱 끊고 명암을 몇 단으로

  /** 뚜껑 틈에서 늘어진 머리카락. 그림을 아래로 밀어 내리기만 하고(길면 위에 한 겹 더), 아래로 갈수록 늦게 조금 흔들림. len 길이(점) · y 틈의 높이 */
  function mane(g, x, y, w, len, t, sway) {
    const a = shot("hair1", w), b = shot("hair2", w), up = Math.round(a.height * .5), row = (m, off) => { for (let j = Math.max(0, -off); j < m.height && off + j < len; j += 3) { const v = (off + j) / 260, dx = Math.round(Math.sin(t * 1.5 - v * 2.2) * sway * v * 5 + Math.sin(t * 23 - v * 5) * sway * v * r1); g.drawImage(m, 0, j, m.width, 3, x + dx, y + off + j, m.width, 3); } }, r1 = G.soft ? 0 : 1.2;
    const o = Math.round(len) - a.height; row(a, o); let i = 0; for (let off = o - Math.round(up * .55); off > -b.height; off -= up) row(i++ % 2 ? a : b, off);          // 아래 겹 먼저, 위 겹의 가닥이 그 위를 덮어 이은 자리가 안 보임
  }
  function ceiling(r, t) {
    const g = k, q = r.lit; g.drawImage(base, 0, 0); const s = document.createElement("canvas"); s.width = W; s.height = H; const c = s.getContext("2d", { willReadFrequently: true }), edge = lid(c, r.a, q), w = Math.round((edge.x1 - edge.x0) * 1.08), x = Math.round((edge.x0 + edge.x1 - w) / 2) + r.jx;
    /* 구멍 안의 어둠 → (못 막으면) 괴물 → 뚜껑 → 머리카락 */
    if (r.face > 0) { const m = shot("hatch", w), hide = Math.round(m.height * (1 - r.face)); g.save(); g.beginPath(); g.rect(0, edge.y - 1, W, cv.height); g.clip(); g.drawImage(m, x, edge.y - hide); g.restore(); } g.drawImage(s, 0, 0);
    const hw = Math.round((edge.x1 - edge.x0) * 1.02), hx = Math.round((edge.x0 + edge.x1 - hw) / 2) + r.jx; r.mid = [W / 2, edge.y + Math.max(20, r.len * .55)]; if (r.len > 2) { g.save(); g.beginPath(); g.rect(0, edge.y - 1, W, cv.height * 2); g.clip(); if (r.face > 0) { const o = Math.round(w * .8 * r.part); for (const e of [-1, 1]) { g.save(); g.beginPath(); g.rect(e < 0 ? -W : W / 2, 0, W * 1.5, cv.height * 2); g.clip(); mane(g, hx + e * o, edge.y - 2, hw, r.len, t, 1); g.restore(); } } else mane(g, hx, edge.y - 2, hw, r.len, t, 1); g.restore(); }
    if (r.fell) { const e = t - r.fell, y = edge.y + 420 * e * e; if (e < 1.2) { g.save(); g.beginPath(); g.rect(0, edge.y - 1, W, cv.height * 2); g.clip(); mane(g, hx + 4, y, hw, r.cutLen, t, .6); g.restore(); } }          // 뚜껑에 끼여 잘린 머리카락이 떨어짐
    if (r.hands > 0 && pics["hatch-hands"]) { const m = shot("hatch-hands", w); g.drawImage(m, x, edge.y - Math.round(m.height * GRIP) + Math.round((1 - r.hands) * 14)); }
    if (r.leap) { const z = [1.5, 2.1, 3, 4.2][Math.min(3, Math.floor((t - r.leap) / .05))], m = shot("hatch", w * z); g.drawImage(m, Math.round(W / 2 - m.width / 2), Math.round(edge.y - m.height * .12 * z)); }          // 눈앞까지. 네 장 만에
    for (const p of r.dust) { const e = t - p.t; if (e < 0 || e > 1.6) continue; const y = p.y + 34 * e + 190 * e * e; g.fillStyle = `rgb(${120 * q | 0} ${118 * q | 0} ${104 * q | 0} / ${1 - e / 1.6})`; g.fillRect(Math.round(p.x + p.v * e), Math.round(y), p.s, p.s + (e > .4 ? 1 : 0)); }
    if (q < 1) { g.fillStyle = `rgb(2 3 3 / ${.55 * (1 - q)})`; g.fillRect(0, 0, W, H); }
  }
  const puff = (r, t, n) => { for (let i = 0; i < n; i++) { const [a, b] = px((Math.random() - .5) * .62, Y0 + Math.random() * (Y1 - Y0)); r.dust.push({ t: t + Math.random() * .25, x: a, y: b, v: (Math.random() - .5) * 26, s: Math.random() < .25 ? 2 : 1 }); } };

  /* ---------- 뒤돌아본 안쪽 ---------- */
  const EYE = .27, TOPL = .13, FEET = .885, TURN = .34, SIDE = .5;                       // EYE 천장 끝에서 눈높이까지 · TOPL 안쪽 벽의 위 끝 · FEET 뒷줄이 선 바닥(모두 화면 높이의 비율) · TURN 도는 초 · SIDE 돌 때 스쳐 가는 옆벽 너비(화면 너비의 비율)
  /* 주민이 서는 자리: [가운데에서 옆으로(화면 너비의 비율), 앞줄이면 1]. 태운 순서대로. 가운데 앞은 상자와 변한 기사가 쓰므로 비워 둠 */
  const SEAT = [[-.2, 0], [.21, 0], [-.41, 1], [.42, 1], [.01, 0], [-.36, 0], [.37, 0], [-.11, 0], [.12, 0], [-.29, 0], [.29, 0], [-.45, 0]];
  let shut = null, wall = null, side = null;
  /** 안쪽 벽 한 장. 그림이 있으면 아래 끝을 맞추고, 위 끝은 천장 뒤에 숨음 */
  function hall() {
    const h = cv.height, fl = Math.round(h * .86); wall = document.createElement("canvas"); wall.width = W; wall.height = h; const g = wall.getContext("2d"), i = pics.rear;
    if (i) { const s = Math.max(W / i.width, h * (1.02 - TOPL) / i.height), w = i.width * s; g.fillStyle = "#020303"; g.fillRect(0, 0, W, h); g.imageSmoothingEnabled = false; g.drawImage(i, (W - w) / 2, h - i.height * s, w, i.height * s); }
    else {
      const I = g.createImageData(W, h), d = I.data; for (let j = 0; j < h; j++) for (let x = 0; x < W; x++) { const o = (j * W + x) * 4, u = (x / W - .5) * 1.5, v = j / W * 1.5; let c = metal(u * .8 + 5, .4 + v * .25 + (j > fl ? 7 : 0), false).map((a) => a * (j > fl ? .6 : 1)); const seam = Math.min(...[-.5, 0, .5].map((e) => Math.abs(u - e))); if (j < fl && seam < .006) c = c.map((a) => a * .3); const y = j / h; let q = y < .5 ? 1.15 : 1.15 - (y - .5) * 1.7; q *= 1 - .5 * Math.pow(Math.abs(x / W - .5) * 2, 2); if (Math.abs(j - fl) < 3) q *= .3; d[o] = c[0] * q; d[o + 1] = c[1] * q; d[o + 2] = c[2] * q; d[o + 3] = 255; } g.putImageData(I, 0, 0);
      const y = Math.round(h * .52); g.fillStyle = "#050707"; g.fillRect(0, y - 2, W, 11); g.fillStyle = "#3b423f"; g.fillRect(0, y, W, 5); g.fillStyle = "#5c655f"; g.fillRect(0, y + 1, W, 1);
    }
    side = document.createElement("canvas"); side.width = Math.round(W * SIDE); side.height = h; const q = side.getContext("2d"); q.scale(-1, 1); q.drawImage(wall, 0, 0, side.width, h, -side.width, 0, side.width, h); q.setTransform(1, 0, 0, 1, 0, 0); const c0 = Math.round(h * TOPL); q.drawImage(shut, 0, H - c0, W, c0, 0, 0, side.width, c0); q.fillStyle = "rgb(3 5 5/.55)"; q.fillRect(0, 0, W, h); q.fillStyle = "#030404"; q.fillRect(0, 0, 3, h); q.fillRect(side.width - 3, 0, 3, h);
  }
  const seat = (n, size) => { const i = pics["who-" + n] || (pics["who-" + n] = EV.stage.img("w:" + n) || null); return i && i.height ? shot("who-" + n, Math.round(size * i.width / i.height)) : null; };
  const SMALL = { granny: .92, doyun: .94, jogger: .97, walker: .97, nurse: .96 };
  const TALL = .52;                                                          // 뒷줄 주민의 키(화면 높이의 비율)
  const SIZE = (row) => (row > 0 ? 1.13 : row < 0 ? .97 : 1), FOOT = (row) => (row > 0 ? .935 : row < 0 ? FEET - .05 : FEET);          // 줄마다 크기 · 발 높이
  /** 안쪽 벽 → 주민(뒷줄 먼저). (ox, oy) 만큼 옮겨 그림. scare 겁먹은 정도: 벽 쪽 구석으로 물러나 떪 */
  function rear(r, t, ox, oy) {
    const g = k, h = cv.height, sc = r.scare || 0; g.drawImage(wall, ox, oy);
    for (const row of [-1, 0, 1]) for (const p of r.crowd) if (p.row === row && !p.gone && p !== r.close) {
      const m = seat(p.odd ? p.n + "-" + p.odd : p.n, Math.round(h * TALL * SIZE(row) * (SMALL[p.n] || 1))); if (!m) continue; if (r.kind === "odd") slide(p, t); const out = Math.sign(p.x || .01), x = p.x + (p.dx || 0) + (p.odd ? 0 : out * sc * (row > 0 ? .09 : .13)) + (p.shy && !G.soft ? Math.sin(t * 37 + p.s) * .0035 : 0), idle = Math.round(Math.sin(t * .9 + p.s * 7) * 1.2), jx = sc && !G.soft ? Math.round(Math.sin(t * 41 + p.s * 11) * sc * .9) : 0, y = oy + h * FOOT(row);
      g.fillStyle = "rgb(2 3 3/.5)"; g.beginPath(); g.ellipse(ox + W * (.5 + x), y - 2, m.width * .36, 6, 0, 0, 7); g.fill(); g.drawImage(m, Math.round(ox + W * (.5 + x) - m.width / 2 + idle * .5 + jx), Math.round(y - m.height + (idle > 0 ? 1 : 0)));
    }
    if (r.close) { const p = r.close, m = seat(p.n + "-" + p.odd, Math.round(h * 1.25)); if (m) { g.fillStyle = "rgb(2 3 3/.55)"; g.fillRect(ox, oy, W, h); g.drawImage(m, Math.round(ox + W / 2 - m.width / 2 + (G.soft ? 0 : Math.sin(t * 46) * 1.5)), Math.round(oy + h * .2)); } }          // 코앞에 선 것(js/odd.js)
    if (r.kind === "box" && !look) parcelFar(r, ox, oy);
  }
  /** 밀리는 사람(js/odd.js): 놓으면 제자리로, 끝까지 밀리면 날아감 */
  function slide(p, t) { if (p.flung) { const e = (t - p.flung.t) / .2; p.dx = p.flung.x + p.flung.dir * 1.3 * e * e; } else if (p.to != null && p.dx) { const d = Math.min(.05, t - (p.was || t)); p.dx += (p.to - p.dx) * Math.min(1, d * 12); if (Math.abs(p.dx) < .002) p.dx = 0; } p.was = t; }
  /** 주민들 발치에 놓인 상자(내려다보기 전). 시선이 내려가는 동안에는 parcel 이 이 자리에서부터 같은 상자를 키워 그림 → 화면에 상자는 늘 하나(콜린스 「택배상자 귀신할때 배경에도 택배상자가 있다」) */
  const far = () => { const w = Math.round(W * FAR), i = pics.box, h = Math.round(w * i.height / i.width * .8); return { w, h, x: Math.round(W / 2 - w / 2), y: Math.round(cv.height * .985 - h) }; }, FAR = .36;
  function parcelFar(r, ox, oy) { const m = pics.box && shot("box", Math.round(W * FAR)); if (!m) return; const { w, h, ...q } = far(), x = Math.round(ox + q.x + (r.jx || 0)), y = Math.round(oy + q.y + (r.jy || 0) * .6); k.fillStyle = "rgb(2 3 3/.6)"; k.fillRect(x - 3, Math.round(oy + cv.height * .985) - 5, w + 6, 7); k.drawImage(m, x, y, w, h); }
  /** 지금 태운 주민의 자리. skip 은 따로 그리는 사람(변하는 기사) */
  const crowd = (me, skip) => me.aboard.filter((n) => n !== skip).slice(0, SEAT.length).map((n, i) => ({ n, x: SEAT[i][0], row: SEAT[i][1], s: i + 1 }));
  /** 휙 돌아봄(to 1 안쪽 · 0 문 쪽) */
  async function face(me, to, sec = TURN) { if (!to && me.amid) me.amid.back = true; const t0 = G.clock, a = turn; play("snk2", .6, .85); await G.until(() => { const e = (G.clock - t0) / sec; turn = lerp(a, to, ss(e)); return e >= 1 || !live(me); }); return live(me); }

  /* ---------- 진행 ---------- */
  /** G 는 game.js 가 줌: 시계 · 기다리기 · 소리 · 흔들림. 막으면 true, 못 막으면 false */
  const box2 = (w) => G.A.parcel && G.A.parcel(w, 1.2, 0, G.soft);          // 골판지 소리(음향팀 41판). 없으면 있는 소리를 빌려 씀
  const live = (me) => G.g === me && !me.over, snd = (n) => G.A.inside(n, G.soft), play = (n, vol, rate = 1) => G.A.play(n, { vol: vol * (G.soft ? .5 : 1), rate });
  async function up(me) { const t0 = G.clock; await G.until(() => { const e = (G.clock - t0) / T.look; look = ss(e); return e >= 1 || G.g !== me; }); }
  async function down(me) { const t0 = G.clock; await G.until(() => { const e = (G.clock - t0) / (T.look * 1.3); look = 1 - ss(e); return e >= 1 || G.g !== me; }); }

  async function hatch(me, wait) {
    const h = T.hatch, r = run = { kind: "hatch", a: 0, to: 0, p: 0, len: 0, lenTo: 0, face: 0, part: 0, hands: 0, jx: 0, lit: 1, dust: [], kick: 0, n: 0, t0: G.clock, crowd: crowd(me) }; fit(); cv.hidden = false; const t0 = r.t0, since = () => G.clock - t0;
    /* 등 뒤 위에서 밟는 소리 → 돌아봄 → 한 번 더 → 시선이 올라감 */
    for (const [i, at] of h.knock.entries()) { await G.until(() => since() >= at || !live(me)); if (!live(me)) return end(); snd(i ? "roof2" : "roof1"); G.jolt(i ? .8 : .4); puff(r, G.clock, i ? 26 : 10); if (i) up(me); else { await G.wait(.2); if (!live(me) || !await face(me, 1)) return end(); } r.fear = i ? .7 : .3; }
    await G.until(() => since() >= h.crack || !live(me)); if (!live(me)) return end(); const late = wait != null ? wait : force == null ? Math.random() < h.late : force, some = (a) => a[0] + Math.random() * (a[1] - a[0]);
    if (late) {          // 뚜껑만 조금 들리고 머리카락 몇 가닥만 늘어짐 → 시선이 내려옴 → 조용함 → 한꺼번에 터짐
      snd("lift"); r.to = .13; r.lenTo = .12; puff(r, G.clock, 8); await G.wait(some(h.ajar)); if (!live(me)) return end(); await down(me); if (!live(me)) return end(); await G.wait(some(h.calm)); if (!live(me)) return end(); snd("roof2"); G.jolt(1); up(me);
    }
    if (late) await G.wait(.12); if (!live(me)) return end();
    /* 뚜껑이 들리며 머리카락이 쏟아짐. 위에서 덜컹덜컹 밀어 올리고, 칠 때마다 움찔하며 뚜껑이 내려옴. 거의 닫히면 한 번 더 세게 */
    r.fear = 1; r.live = true; const spots = () => { const [x, y] = r.mid || [W / 2, H * .5]; return [[(x - W * .09) * D, y * D], [(x + W * .09) * D, (y + 14) * D]]; }; EV.cue.on("tap", { wait: .5, size: .2, at: spots });
    for (const [i, out] of h.out.entries()) {
      snd("lift"); if (i) snd("roof2"); else snd("peek"); G.jolt(i ? 1 : .6); puff(r, G.clock, i ? 26 : 16); if (navigator.vibrate) navigator.vibrate(30); r.p = Math.max(r.p, .08); const s = G.clock, p1 = me.first && i ? out - .1 : out, sl = G.soft ? .7 : 1; let was = s, beat = s + h.heave + .25, add = p1 - r.p;
      await G.until(() => {
        const dt = Math.min(.05, G.clock - was); was = G.clock; if (add > 0) { const v = Math.min(add, dt * 2.6); add -= v; r.p += v; }
        if (G.clock > beat) { beat = G.clock + h.heave / sl; if (r.kick < .3) { add = h.push; snd("roof1"); G.jolt(.35); puff(r, G.clock, 5); } else add = h.push * .3; } r.kick = Math.max(0, r.kick - dt * 6); r.jx = G.soft ? 0 : Math.round(Math.sin(G.clock * 47) * 1.6 * r.kick); r.to = OPEN * (.1 + .9 * r.p); r.lenTo = .17 + .47 * r.p;
        return r.p >= 1 || (r.p <= .05 && G.clock - s > .3) || !live(me);
      }); if (!live(me)) return end(); if (r.p >= 1) break; if (i < h.out.length - 1) { r.to = .06; r.lenTo = .15; snd("pull"); G.jolt(.3); await G.wait(.38); if (!live(me)) return end(); }
    }
    r.live = false; EV.cue.off(); r.kick = r.jx = 0;
    if (r.p >= 1) {          // 못 막음: 뚜껑이 젖혀지고 머리카락이 갈라지며 괴물이 거꾸로 들이밈 → 등이 나갔다 켜지면 뚜껑만 흔들리고 아무도 없음. 이미 안에 들어와 있음
      const S = EV.stage.st, c0 = S.cab; r.lost = true; r.to = OPEN; r.lenTo = .72; snd("slam"); if (!G.soft) G.A.pounce("hatch"); G.jolt(1.2); if (navigator.vibrate) navigator.vibrate([90, 40, 120]); const a = G.clock; await G.until(() => { const e = G.clock - a; r.hands = cl(e / .07); r.part = ss((e - .05) / .22); r.face = e < .08 ? .02 : cl(.25 + (e - .08) / .2); if (e > .62 && !r.leap) r.leap = G.clock; return e > .84 || !live(me); }); if (!live(me)) return end();
      play("cut", .8); G.dim(true); S.cab = 0; r.leap = null; await G.wait(.3); if (!live(me)) return end(); snd("land"); G.jolt(.5); await G.wait(.25); if (!live(me)) return end(); r.gone = G.clock; r.face = r.hands = r.len = r.lenTo = 0; G.dim(false); S.cab = c0 * .8; await G.wait(1.25); return live(me) ? false : end();
    }
    /* 닫힘: 쾅 → 끼인 머리카락이 떨어짐 → 위에서 두어 번 긁다가 조용해짐 */
    r.cutLen = Math.round(cv.height * .16); r.fell = G.clock; r.a = r.to = 0; r.len = r.lenTo = 0; snd("slam"); G.jolt(1); puff(r, G.clock, 40); if (navigator.vibrate) navigator.vibrate(60);
    await G.wait(.75); if (!live(me)) return end(); snd("claw"); puff(r, G.clock, 5); await G.wait(.4); if (!live(me)) return end(); snd("claw"); await G.wait(.45); if (!live(me)) return end(); r.fear = .2; await down(me); await face(me, 0); end(); return true;
  }

  async function rider(me, who) {
    const art = TURN2[who], h = T.rider, give = (G.soft ? T.soft : T.give) + (G.duo ? EV.EASY.duo.near : 0), r = run = { kind: "rider", z: 1, x: 0, y: 0, dust: [], push: 0, crowd: crowd(me, who), who, art, pic: art }; fit(); cv.hidden = false;
    /* 문을 보고 있는데 등 뒤에서 숨이 막히는 소리 → 등이 나갔다 켜짐 → 돌아보는 순간 이미 변해 있음(콜린스 「변한 기사는 뒤로 돌아보면서 나타나야지」) */
    me.sick = who; const t0 = G.clock; let beat = 0; snd("choke"); await G.until(() => { if (G.clock > beat) { beat = G.clock + .14; G.cctv(); } return G.clock - t0 > h.shake || !live(me); }); if (!live(me)) { me.sick = null; return end(); }
    G.dim(true); play("cut", .8); EV.stage.st.cab = G.calm ? .3 : 0; await G.wait(h.dark); if (!live(me)) return end();
    me.sick = null; me.turned = who; me.aboard = me.aboard.filter((x) => x !== who); G.cctv(); G.dim(false); EV.stage.st.cab = 1; r.fear = r.scare = 1; r.z = 1; r.walk = 0; play("blood1", .8, .8); await G.wait(.18); if (!live(me) || !await face(me, 1)) return end();
    r.seen = G.clock; r.live = true; snd("peek"); let nudged = false; EV.cue.on("drag", { wait: .8, size: .24, at: () => [[W * D * .24, cv.clientHeight * .55]], to: () => [W * D * .7, cv.clientHeight * .53] });
    await G.until(() => {
      const e = G.clock - r.seen, S = T.rider.step, rush = give - .5, n = Math.floor(Math.min(e, rush) / S), u = Math.min(e, rush) / S - n; if (n !== r.n) { r.n = n; if (n && e < rush) { play("boot" + (1 + n % 3), .5, .82); G.jolt(.18); } }          // 한 발씩 디디고 디딜 때마다 가까워짐. 마지막 0.5초는 갑자기 달려듦
      r.walk = e < rush ? Math.PI * (n + ss(u * 1.25)) : r.walk + (G.clock - r.was) * 17; r.was = G.clock; r.z = 1 + .062 * (n + ss(u * 1.6)) + (e > rush ? .75 * Math.pow((e - rush) / .5, 2) : 0); r.x = 0; if (!nudged && !r.done && e > T.nudge) { nudged = true; r.kick = G.clock; G.jolt(.4); play("body2", .7); }          // 스스로 한 번 비틀거림
      return r.done || e > give || !live(me);
    }); r.live = false; EV.cue.off(); if (!live(me)) return end(); if (!r.done) { r.lost = true; return false; }
    r.off = G.clock; r.z0 = r.z; snd("shove"); way = r.dx > 0 ? -1 : 1; await G.wait(.1); if (!live(me)) return end();          // 민 쪽으로 나가떨어지고, 화면이 따라 돌아 문 쪽이 보임
    G.wait(.12).then(() => { r.swept = true; }); if (!await face(me, 0, .3)) return end(); way = 1; EV.stage.st.door = .72; r.thru = G.clock; snd("burst"); G.wait(.5).then(() => { if (live(me)) snd("fall"); }); G.jolt(1.1); EV.door.hit(G.clock, 1, { soft: G.soft }); if (navigator.vibrate) navigator.vibrate(60);
    await G.until(() => G.clock - r.thru > .55 || !live(me)); cv.hidden = true; if (!live(me)) return end(); await G.until(() => EV.stage.st.door <= 0 || !live(me)); if (!live(me)) return end(); await G.wait(1.1); if (!live(me)) return end(); end(); return true;
  }
  /**
   * creep 천장에서 내려온 것(새 그림 없이 복도의 기는 것과 같은 그림): 지붕을 밟는 소리 → 등이 나가고 무언가 안으로 떨어짐 → 돌아보면 주민들 사이 바닥에 웅크림 → 끊기며 기어 옴 → 손으로 붙잡음 → 손가락을 좌우로 빠르게 흔들어 떼어 냄
   * 떼어 내면 뒤로 나동그라지고, 등이 나갔다 켜지면 없음. 못 떼면 생명력 한 칸. t 는 기어 오는 걸음의 때(초)
   */
  async function creep(me) {
    const h = T.creep, r = run = { kind: "creep", z: 0, grip: 0, dir: 0, n: 0, pull: 0, dust: [], crowd: crowd(me) }, S = EV.stage.st, sec = async (s) => { await G.wait(s); return live(me); }; fit();
    if (!await sec(.35)) return end(); snd("roof1"); G.jolt(.35); if (!await sec(.55)) return end(); snd("roof2"); G.jolt(.7); if (!await sec(.4)) return end();
    const c0 = S.cab; G.dim(true); S.cab = G.calm ? .3 : 0; play("cut", .8); if (!await sec(.3)) return end(); snd("land"); G.jolt(.9); if (navigator.vibrate) navigator.vibrate(40); if (!await sec(.45)) return end(); G.dim(false); S.cab = c0; cv.hidden = false; r.fear = .6; if (!await sec(.1) || !await face(me, 1)) return end();
    if (!await sec(h.still)) return end(); r.fear = 1;
    for (const [i, d] of h.steps.entries()) { const a = r.z, b = (i + 1) / h.steps.length, t0 = G.clock; snd("claw"); G.jolt(.12 + .1 * i); await G.until(() => { r.z = lerp(a, b, ss((G.clock - t0) / .13)); return G.clock - t0 > d / (G.soft ? .75 : 1) || !live(me); }); if (!live(me)) return end(); }
    /* 붙잡음 */
    r.held = G.clock; r.live = true; r.grip = h.from; snd("peek"); G.jolt(G.soft ? .4 : 1); if (navigator.vibrate) navigator.vibrate([40, 20, 40]); const side = () => (Math.floor(G.clock / .55) % 2 ? 1 : 0);
    EV.cue.on("drag", { wait: .35, size: .22, at: () => [[W * D * (side() ? .78 : .22), cv.clientHeight * .6]], to: () => [W * D * (side() ? .22 : .78), cv.clientHeight * .6] }); let was = G.clock;
    await G.until(() => { const dt = Math.min(.05, G.clock - was); was = G.clock; r.grip += h.grow * (G.soft ? .7 : 1) * dt; r.pull *= Math.exp(-dt * 9); return r.grip >= 1 || r.grip <= 0 || !live(me); }); r.live = false; EV.cue.off(); if (!live(me)) return end();
    if (r.grip >= 1) { r.lost = true; r.leap = G.clock; if (!G.soft) G.A.pounce("crawl"); G.jolt(1.2); await G.wait(.2); if (!live(me)) return end(); G.dim(true); S.cab = 0; r.gone = true; r.fear = .6; await G.wait(.7); if (!live(me)) return end(); G.dim(false); S.cab = .8; await G.wait(.7); return live(me) ? false : end(); }
    r.off = G.clock; snd("shove"); G.jolt(.9); if (!await sec(.16)) return end(); snd("slam"); G.jolt(.6); puff(r, G.clock, 20); if (!await sec(.5)) return end(); G.dim(true); S.cab = G.calm ? .3 : 0; play("cut", .8); r.gone = true; r.fear = .2; if (!await sec(.35)) return end(); snd("claw"); if (!await sec(.3)) return end(); G.dim(false); S.cab = c0; snd("slam"); G.jolt(.4); if (!await sec(.75)) return end(); await face(me, 0); end(); return true;
  }
  function crawler(r, t, ox, oy) {
    if (r.gone) return; const g = k, h = cv.height; let z = r.z, dx = 0; if (r.leap) z = 1 + (t - r.leap) * 4; if (r.off != null) z = 1 - 1.08 * ss((t - r.off) / .17);
    const near = r.held != null && (r.off == null || t - r.off < .05), i = pics[near ? "crawl-reach" : "crawl"], kx = G.soft ? .3 : 1; if (near) dx = r.pull * W * .07 + Math.sin(t * 43) * 1.3 * kx * r.grip; else if (r.off == null) dx = Math.sin(r.z * 9) * W * .035;
    const w = near ? W * (.86 + .16 * r.grip) * (r.leap ? 1 + (t - r.leap) * 3.4 : 1) : lerp(W * .36, W * .8, z * z), m = shot(near ? "crawl-reach" : "crawl", Math.max(8, Math.round(w / 3) * 3)), y = oy + (near ? h * 1.03 : lerp(h * .9, h * 1, z));
    g.fillStyle = "rgb(0 0 0/.55)"; g.beginPath(); g.ellipse(ox + W / 2 + dx, y - 4, m.width * .42, 9, 0, 0, 7); g.fill(); g.drawImage(m, Math.round(ox + W / 2 + dx - m.width / 2), Math.round(y - m.height));
  }
  /** wall 막을 것이 없는 이벤트: 돌아보면 모두 멀쩡함 → 등이 나갔다 켜지면 모두 벽을 보고 서 있음 → 한 번 더 꺼졌다 켜지면 다시 멀쩡함(콜린스 「귀신 나올것 같으면서도 안덮치면 괜찮은거야」) */
  async function wallward(me) {
    const r = run = { kind: "wall", dust: [], crowd: crowd(me) }, S = EV.stage.st, c0 = S.cab, sec = async (s) => { await G.wait(s); return live(me); }, dark = async (s) => { G.dim(true); S.cab = G.calm ? .3 : 0; play("cut", .7); if (!await sec(s)) return false; G.dim(false); S.cab = c0; return true; }; fit();
    play("breath", .5, .75); if (!await sec(.9)) return end(); cv.hidden = false; if (!await face(me, 1) || !await sec(.85)) return end();
    if (!await dark(.3)) return end(); for (const p of r.crowd) if (pics["who-" + p.n + "-b"]) p.odd = "b"; if (!await sec(1.7)) return end(); play("groan", .25, .6); if (!await sec(.6)) return end();
    if (!await dark(.42)) return end(); for (const p of r.crowd) p.odd = null; if (!await sec(.8)) return end(); await face(me, 0); end(); return true;
  }
  /** 걸음: 발은 바닥에 두고 골반 · 어깨 · 고개 순서로 늦게 기울고, 든 발은 무릎 아래만 조금 올라감(얼굴은 줄 단위로 옆으로만 움직여 뭉개지지 않음) */
  let gaitC = null; function gait(m, ph, big) {
    const w = m.width, h = m.height, pad = Math.ceil(h * .05); if (!m.px) m.px = m.getContext("2d").getImageData(0, 0, w, h).data; if (!gaitC) gaitC = document.createElement("canvas"); gaitC.width = w + pad * 2; gaitC.height = h; const g = gaitC.getContext("2d"), I = g.createImageData(gaitC.width, h), d = I.data, s = m.px, W2 = gaitC.width;
    for (let y = 0; y < h; y++) { const v = y / h, hd = 1 - ss((v - .15) / .17), lag = lerp(.7 * (1 - v), 1.15, hd), dx = Math.round(h * .03 * big * Math.sin(ph - lag) * (1 - v * v) + hd * h * .009 * big * Math.sin(ph - 1.7)), k0 = ss((v - .56) / .24) * h * .034 * big; for (let x = 0; x < w; x++) {
      const up = k0 ? Math.round(k0 * Math.max(0, x < w * .5 ? Math.sin(ph + .6) : -Math.sin(ph + .6))) : 0, sy = y + up; if (sy >= h) continue; const o = (sy * w + x) * 4; if (!s[o + 3]) continue; const e = (y * W2 + x + pad + dx) * 4; d[e] = s[o]; d[e + 1] = s[o + 1]; d[e + 2] = s[o + 2]; d[e + 3] = 255; } }
    g.putImageData(I, 0, 0); return gaitC;
  }
  /** 안쪽에서: 주민들 사이에서 변한 몸으로 다가옴 → 밀리면 옆으로 나가떨어짐 */
  function among(r, t, ox, oy) {
    const g = k, h = cv.height, S = h * TALL * 1.13, foot = oy + h * .935;
    let z = r.z, x = 0; if (r.kick != null) { const e = t - r.kick; if (e < .5) z -= .1 * Math.sin(Math.PI * cl(e / .5)); } if (r.off != null) { const e = (t - r.off) / .2; x = r.dx * W * 1.3 * e * e; }
    const i = pics[r.art], hh = S * 1.04 * z, m0 = shot(r.art, Math.max(8, Math.round(hh * i.width / i.height / 3) * 3)), m = r.off == null ? gait(m0, r.walk || 0, G.soft ? .5 : 1) : m0, fy = foot + (z - 1) * h * .3; g.fillStyle = "rgb(0 0 0/.55)"; g.beginPath(); g.ellipse(ox + W / 2 + x, fy - 2, m0.width * .34, 7, 0, 0, 7); g.fill(); g.drawImage(m, Math.round(ox + W / 2 + x - m.width / 2), Math.round(fy - m.height));
  }
  function man(r, t) {
    const S = EV.stage.geo(), door = EV.stage.HW * S.S / D, cx = S.CX / D, fl = S.CY / D + 12, g = k; let z = r.z, a = 1, dy = 0, x = r.x;
    z = .92; x = frontX();
    if (r.thru != null) { const e = (t - r.thru) / .5; z = .92 - .3 * cl(e); dy = 260 * e * e; a = 1 - ss((e - .25) / .6); }
    const h = door * 2 * 2.05 * z, pic = r.pic || "rider", i = pics[pic], m0 = shot(pic, Math.max(8, Math.round(h * i.width / i.height / 3) * 3)), m = m0; g.save();
    if (r.thru != null) { const o = EV.stage.st.door * door; g.beginPath(); g.rect(Math.round(cx - o), 0, Math.round(o * 2), S.CY / D); g.clip(); g.fillStyle = "#020303"; g.fillRect(0, 0, W, cv.height); } else { g.fillStyle = "rgb(0 0 0/.55)"; g.beginPath(); g.ellipse(cx + x, fl, m.width * .34, 7, 0, 0, 7); g.fill(); }
    g.drawImage(m, Math.round(cx + x - m.width / 2), Math.round(fl + dy - m.height)); if (a < 1) { g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgb(2 3 3 / ${1 - a})`; g.fillRect(0, 0, W, cv.height); } g.restore();
  }
  /* ---------- 택배 상자 ----------
     시선이 바닥으로 내려감(화면 전체가 위로). 상자 그림은 닫힌 한 장이고 윗면을 두 날개로 잘라 바깥 모서리를 축으로 들어 올림 */
  const LOW = .6, BW = .8, TOPQ = { bl: [.19, .028], br: [.812, .028], fr: [.992, .568], fl: [.008, .568], sb: [.497, .02], sf: [.497, .55] };          // LOW 바닥이 차지하는 화면 높이 · BW 상자 너비(화면 너비의 비율) · TOPQ box.webp 안의 윗면(뒤 왼쪽 · 뒤 오른쪽 · 앞 오른쪽 · 앞 왼쪽 · 이음매 뒤 · 앞)
  const PART = { hand: { v: .99, x: -.17, w: .36, side: 0 }, arm: { v: .99, x: .14, w: .32, side: 1 }, head: { v: 1, x: 0, w: .9, side: 2 } };          // 나오는 곳: v 이음매의 뒤(0)~앞(1) · x 이음매에서 옆으로 · w 너비(상자 너비의 비율) · side 0 왼쪽 날개 · 1 오른쪽 · 2 둘 다
  const FLAPS = [[.3, .12], [.24, .4], [.7, .12], [.76, .4]];          // 날개 끝 넷을 누르는 자리(상자 너비의 비율): 왼쪽 뒤 · 왼쪽 앞 · 오른쪽 뒤 · 오른쪽 앞
  let floor = null, fkey = "", boxd = null; const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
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
  let small1 = null;
  function parcel(r, t) {
    const y0 = cv.height - Math.round(look * cv.height * LOW); k.drawImage(floor, 0, y0); if (look >= 1) { carton(r, t, k); return shade(y0); }
    /* 시선이 움직이는 동안: 다 내려다본 모습을 따로 그려, 발치의 작은 상자 자리에서 큰 자리까지 이어지게 줄여 찍음 */
    if (!small1) small1 = document.createElement("canvas"); if (small1.width !== W || small1.height !== cv.height) { small1.width = W; small1.height = cv.height; } const g = small1.getContext("2d", { willReadFrequently: true }); g.clearRect(0, 0, W, cv.height); carton(r, t, g); shade(y0);
    const S = spot(r), F0 = far(), fy = F0.y - look * cv.height * (LOW - .16), q = lerp(F0.w / S.w, 1, look), qy = lerp(F0.h / S.m.height, 1, look), x = lerp(F0.x, S.x, look), y = lerp(fy, S.y, look); k.imageSmoothingEnabled = false; k.drawImage(small1, Math.round(x - S.x * q), Math.round(y - S.y * qy), Math.round(W * q), Math.round(cv.height * qy));
  }
  const shade = (y0) => { if (EV.stage.st.cab <= .9) { k.fillStyle = "rgb(2 3 3/.45)"; k.fillRect(0, y0, W, cv.height); } };
  function carton(r, t, g) {
    const S = spot(r), m = S.m, w = S.w, h = m.height, ox = S.x + Math.round(r.jx), oy = S.y + Math.round(r.jy);
    g.fillStyle = "rgb(2 3 3/.6)"; g.beginPath(); g.ellipse(W / 2, S.y + (oy - S.y - Math.round(r.jy)) + h * .95, w * .5, h * .1, 0, 0, 7); g.fill(); g.drawImage(m, ox, oy); const P = (p) => [ox + p[0] * w, oy + p[1] * h], any = r.f.some((a) => a > .015);
    if (any) {
      const q = [TOPQ.bl, TOPQ.br, TOPQ.fr, TOPQ.fl].map(P); const poly = (l, c) => { g.beginPath(); l.forEach((p, i) => g[i ? "lineTo" : "moveTo"](Math.round(p[0]), Math.round(p[1]))); g.closePath(); g.fillStyle = c; g.fill(); }; poly(q, "#030303"); poly([q[0], q[1], [q[1][0] - w * .03, q[1][1] + h * .1], [q[0][0] + w * .03, q[0][1] + h * .1]], "#15110c");          // 안쪽 뒷벽
      const put = (p) => { const D = PART[p.k], i = shot("box-" + p.k, Math.round(w * D.w)), B = P(mid(TOPQ.sb, TOPQ.sf, D.v)), s = Math.max(0, Math.min(1, p.p)), hi = Math.round(i.height * (p.k === "head" ? .16 + .84 * s : p.k === "hand" ? .5 + .5 * s : .3 + .7 * s)), bx = Math.round(B[0] + D.x * w - i.width / 2 + p.jx), by = Math.round(B[1] + h * .03); g.drawImage(i, 0, 0, i.width, hi, bx, by - hi, i.width, hi); };
      for (const s of [0, 1]) if (Math.max(r.f[s * 2], r.f[s * 2 + 1]) >= 0) flap(g, m, ox, oy, s, r.f[s * 2], r.f[s * 2 + 1]); for (const p of r.parts) if (p.p > 0) put(p);
    }
    /* 테이프: 앞 끝이 말린 채 까딱거리다가, 그은 만큼 이음매에 붙음 */
    if (r.tape != null) {
      const u = 1 - cl(r.tape), A = P([TOPQ.sf[0], TOPQ.sf[1] + .02]), B = P([TOPQ.sb[0], TOPQ.sb[1]]), E = mid(B, A, u), wa = (v) => w * lerp(.042, .066, v), row = (x, y, hw, v, n) => { const a = Math.round(x - hw), b = Math.round(x + hw), c = (q) => `rgb(${92 * q | 0} ${79 * q | 0} ${60 * q | 0})`; g.fillStyle = "#15110b"; g.fillRect(a - 1, y, b - a + 2, 1); g.fillStyle = c(v * (.92 + .16 * N2(3, n * .5))); g.fillRect(a, y, b - a, 1); g.fillStyle = c(v * 1.18); g.fillRect(a + Math.round(hw * .3 + 2 * N1(9, n * .3)), y, Math.max(1, Math.round(hw * .3)), 1); g.fillStyle = c(v * .72); g.fillRect(b - 2, y, 2, 1); };
      for (let y = Math.round(E[1]); y <= Math.round(A[1]) && r.tape > 0; y++) { const v = (y - B[1]) / (A[1] - B[1]); row(lerp(B[0], A[0], v), y, wa(v), .95, y - oy); }
      if (r.tape < 1) { const L = Math.round(w * .2), sway = r.rub ? 0 : Math.sin(t * 9) * w * .025; for (let i = 0; i < L; i++) { const q = i / L, jag = i > L - 3 ? (3 - L + i) * 2 : 0; row(E[0] + sway * q * q - w * .02 * q, Math.round(E[1] - i * (1 - .35 * q)), wa(u) * (1 + .22 * q) - jag, .6 + .85 * Math.sin(q * 2.2), i + 60); } }          // 들린 끝: 접힌 곳은 어둡고 위로 갈수록 등 빛을 받음
    }
    if (r.leap != null) {          // 못 막음: 머리가 상자를 뚫고 눈앞까지. 네 장 만에
      const e = Math.min(3, Math.floor((t - r.leap) / .05)), z = [1, 1.35, 1.9, 2.7][e], i = shot("box-head", Math.round(w * .86 * z)), y = Math.round(e ? oy + h * (.24 + .04 * e) - i.height / 2 : P(TOPQ.sf)[1] - i.height); g.drawImage(i, Math.round(W / 2 - i.width / 2), y); if (e) { g.fillStyle = "#030303"; g.fillRect(0, y + i.height - 1, W, cv.height); }
    }
  }
  async function box(me, full = true) {
    const B = T.box, sl = G.soft ? B.soft : 1, two = G.duo, r = run = { kind: "box", f: [0, 0, 0, 0], ft: [0, 0, 0, 0], parts: [], jx: 0, jy: 0, bump: 0, tape: null, step: "", dust: [], crowd: crowd(me) }; r.crowd = r.crowd.filter((p) => p.n !== "parcel" || pics["who-parcel-e"]).map((p) => (p.n === "parcel" ? Object.assign(p, { odd: "e" }) : p)); fit(); ground();          // 태운 택배 기사가 있으면 바닥의 것이 그 사람의 상자라, 상자를 든 모습으로는 안 서 있음
 shot("box", Math.round(W * BW)); const sec = async (s) => { await G.wait(s); return live(me); };
    /* 등 뒤에서 상자가 두 번 들썩 → 돌아보면 주민들 발치에 상자 → 시선이 내려감 → 또 들썩(복도의 기사가 든 상자와 같은 단서) */
    const thump = (v) => { r.bump = v; snd("roof1"); G.jolt(.25 * v); if (navigator.vibrate) navigator.vibrate(20); }; if (!await sec(.45)) return end(); thump(.6); if (!await sec(.3)) return end(); thump(1); if (!await sec(.25)) return end(); cv.hidden = false; if (!await face(me, 1)) return end(); r.fear = .5; if (!await sec(.3)) return end(); thump(.9); if (!await sec(.45)) return end();
    const t0 = G.clock; await G.until(() => { const e = (G.clock - t0) / B.look; look = ss(e); return e >= 1 || !live(me); }); if (!live(me)) return end(); if (!await sec(.35)) return end(); thump(.7); if (!await sec(.3)) return end(); thump(1.1); if (!await sec(.4)) return end();
    /* ① 날개 끝이 여기저기서 들림. 눌러 내리면 다음 것. 늦으면 들린 채로 넘어감. 함께면 양쪽이 같이 */
    let open = 0; if (full) {
      const pt = (x) => { const S = spot(r), a = FLAPS[x]; return [(S.x + a[0] * S.w) * D, (S.y + a[1] * S.w) * D]; }; EV.cue.on("tap", { wait: .4, size: .18, at: () => (r.up || []).flatMap((x) => { const p = pt(x); return [p, [p[0] + 10, p[1] + 8]]; }) }); const o = (Math.random() < .5 ? [1, 2, 0] : [3, 0, 2]), list = two ? [[1, 3], [0, 2]] : o.map((x) => [x]); r.step = "flap"; r.live = true;
      for (const [n, l] of list.entries()) { r.up = l.slice(); l.forEach((x) => { r.ft[x] = .62; }); box2("bump") || snd("lift"); const a = G.clock, max = (B.flap - n * .1) / sl + (n ? 0 : .35); await G.until(() => !r.up.length || G.clock - a > max || !live(me)); if (!live(me)) return end(); if (r.up.length) open++; if (!await sec(.07)) return end(); }
      EV.cue.off(); r.live = false; r.up = null; if (!await sec(.16)) return end();
    }
    /* ② 손 → 팔 → 머리. 점점 큰 것이 다른 틈으로 */
    const pop = async (ks, more = 0) => {
      r.step = "push"; r.live = true; r.parts = ks.map((x) => ({ k: x, p: .02, jx: 0, kick: 0, c: 0 })); const s = G.clock, z = r.parts; for (const p of z) { const d = PART[p.k].side; if (d !== 1) r.ft[0] = r.ft[1] = p.k === "head" ? .95 : .5; if (d !== 0) r.ft[2] = r.ft[3] = p.k === "head" ? .95 : .5; if (p.k === "hand") { r.ft[0] = .12; r.ft[1] = .8; } if (p.k === "arm") { r.ft[2] = .55; r.ft[3] = 1; } } snd("peek"); box2("tear") || snd("lift"); G.jolt(.7); r.bump = 1; let was = G.clock; EV.cue.on("tap", { wait: ks.includes("head") ? .6 : .4, size: .18, at: () => { const S = spot(r); return r.parts.filter((p) => !p.out).flatMap((p) => [-.1, .1].map((e) => [(S.x + (.5 + PART[p.k].x + e) * S.w) * D, (S.y + (p.k === "head" ? .57 : .42) * S.w) * D])); } });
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
    const t1 = G.clock; await G.until(() => { const e = (G.clock - t1) / (B.look * 1.4); look = 1 - ss(e); return e >= 1 || !live(me); }); if (live(me)) await face(me, 0); end(); return true;
  }
  /** 다 나와 버림: 눈앞까지 튀어 오르고 등이 나감. 켜지면 상자는 벌어진 채 비어 있음. 끝인지 한 칸 줄어드는지는 game.js */
  async function burst(me, r) {
    r.lost = true; r.parts = []; r.leap = G.clock; r.ft = [1, 1, 1, 1]; if (!box2("out")) { if (!G.soft) G.A.pounce("hatch"); snd("burst"); } G.jolt(1.3); if (navigator.vibrate) navigator.vibrate([90, 40, 120]); await G.wait(.26); if (!live(me)) return end();
    const S = EV.stage.st; G.dim(true); S.cab = 0; r.leap = null; r.dark = true; snd(false); play("cut", .8); await G.wait(.7); if (!live(me)) return end(); snd("claw"); await G.wait(.45); if (!live(me)) return end(); r.dark = false; r.empty = true; r.f = [.95, .9, .8, 1]; r.ft = r.f.slice(); G.dim(false); S.cab = .8; await G.wait(1.2); return live(me) ? false : end();
  }
  /** 다 나온 뒤에도 생명력이 남았을 때: 시선을 올리고 다시 내려감 */
  async function spare(me) { const t = G.clock; await G.until(() => { const e = (G.clock - t) / .5; look = 1 - ss(e); return e >= 1 || !live(me); }); EV.stage.st.cab = 1; if (live(me)) await face(me, 0); end(); }
  /**
   * 저주로 끝(js/curse.js): 멈춘 승강기의 등 뒤에서 발소리가 하나씩 → 등이 나갔다 켜지면 두고 온 사람들이 태운 주민 자리에 서 있음 → 등이 나갈 때마다 가까이 → 코앞 → 어둠. 막을 수 없음
   * list [{ n 이름, x 그림 }] 앞에 설 사람이 맨 뒤. 「깜박임 줄이기」는 한 번 덜 꺼지고 천천히, 「덜 놀라게」는 코앞까지 오지 않음
   */
  const HAUNT = { walk: .27, out: [.5, .3, .2, .13], hold: [1.5, .95, .7, .36], zoom: [1, 1.32, 1.7, 2.45] };
  async function haunt(me, list) {
    const S = EV.stage.st, r = run = { kind: "haunt", crowd: [], dust: [], ghosts: list, z: 0 }; still = null; fit(); const sec = async (s) => { await G.wait(s); return live(me); };
    if (!await sec(.8)) return end(); for (let i = 0; i < Math.min(6, list.length); i++) { play("step" + (1 + i % 3), .34 + .07 * i, .72); if (!await sec(HAUNT.walk)) return end(); } play("breath", .5, .7); if (!await sec(.7)) return end();
    const dark = async (s) => { G.dim(true); S.cab = 0; play("cut", .7); if (!await sec(G.calm ? Math.max(.45, s) : s)) return false; S.cab = .85; G.dim(false); return true; };
    if (!await dark(HAUNT.out[0])) return end(); cv.hidden = false; if (!await face(me, 1, .5)) return end(); play("groan", .3, .6); if (!await sec(HAUNT.hold[0])) return end();
    for (const i of G.calm ? [2, 3] : [1, 2, 3]) { if (i === 3 && G.soft) break; if (!await dark(HAUNT.out[i])) return end(); r.z = i; if (i < 3) play("step" + i, .6, .7); else { G.A.pounce("ret"); G.jolt(1); if (navigator.vibrate) navigator.vibrate([90, 40, 160]); } G.jolt(.25); if (i === 2) await G.wait(.05); if (i === 2 && live(me)) { still = document.createElement("canvas"); still.width = W; still.height = cv.height; still.getContext("2d").drawImage(cv, 0, 0); } if (!await sec(HAUNT.hold[i])) return end(); }
    G.dim(true); S.cab = 0; return false;
  }
  let still = null; const SPOT = [[0, 0], [-.25, 1], [.26, 1], [-.42, 2], [.43, 2], [-.13, 3], [.14, 3], [-.34, 3], [.35, 3]], gray = {};
  /** 두고 온 사람 한 장: 색이 빠지고 아래로 갈수록 어둠에 묻힘 */
  function pale(p, size) {
    const i = pics["who-" + p.x] || (pics["who-" + p.x] = EV.stage.img("w:" + p.x) || EV.stage.img("w:" + p.n) || null); if (!i || !i.height) return null; const id = p.x + size; if (gray[id]) return gray[id]; const m = shot("who-" + p.x, Math.round(size * i.width / i.height)), c = document.createElement("canvas"); c.width = m.width; c.height = m.height; const g = c.getContext("2d"); g.drawImage(m, 0, 0); const I = g.getImageData(0, 0, c.width, c.height), d = I.data;
    for (let o = 0; o < d.length; o += 4) if (d[o + 3]) { const y = Math.floor(o / 4 / c.width) / c.height, l = d[o] * .35 + d[o + 1] * .5 + d[o + 2] * .15, v = 1.3 * (1 - .84 * ss((y - .08) / .5)); for (const [e, t] of [[0, .92], [1, 1], [2, .97]]) d[o + e] = Math.min(228, Math.round((d[o + e] * .2 + l * .8) * t * v / 6) * 6); } g.putImageData(I, 0, 0); return (gray[id] = c);
  }
  function haunted(r, ox, oy) {
    const g = k, h = cv.height, z = HAUNT.zoom[r.z], n = r.ghosts.length; g.drawImage(wall, ox, oy); g.fillStyle = "rgb(2 3 3/.45)"; g.fillRect(ox, oy, W, h);
    for (let i = 0; i < n; i++) { const s = SPOT[n - 1 - i]; if (!s || (r.z === 3 && n - 1 - i > 2)) continue; const m = pale(r.ghosts[i], Math.round(h * TALL * (SMALL[r.ghosts[i].n] || 1) * z * (1 - .06 * s[1]))); if (!m) continue; const top = h * (r.z === 3 ? .25 : .885 - TALL + .012 * s[1] - .035 * r.z), x = ox + W * (.5 + s[0] * (1 + .32 * r.z)); g.drawImage(m, Math.round(x - m.width / 2), Math.round(oy + top)); }
  }
  function end() { if (run) EV.cue.off(); run = null; look = turn = 0; way = 1; set(0); if (cv) cv.hidden = true; return null; }
  const frontX = () => -way * Math.round(turn * W * (1 + SIDE));          // 앞쪽(문)이 옆으로 밀려난 만큼(점)
  let shown = 0; const set = (v) => { if (v === shown) return; shown = v; const s = document.body.style; if (v) s.setProperty("--turn", v * D + "px"); else s.removeProperty("--turn"); document.body.classList.toggle("is-look", !!v); };
  /** 멈추지 않고 내려가는 길(콜린스 「엘베타고 내려가다가도 일어날 수 있게」): 지나가는 층의 불빛이 문의 창으로 들어와 안쪽 벽과 사람들 위를 위에서 아래로 훑음 */
  function passing(r, t, ox) { const h = cv.height, e = ((t - r.roll) % 1.35) / .75; if (e > 1 || G.calm) return; const y = lerp(-.3, 1.05, e) * h, bh = h * .2; k.save(); k.globalCompositeOperation = "overlay"; for (const [x, w] of [[.2, .27], [.53, .27]]) for (const [p, a] of [[0, .1], [.04, .13]]) { k.fillStyle = `rgb(214 224 200 / ${a})`; k.fillRect(Math.round(ox + W * (x + p / 2)), Math.round(y + bh * p), Math.round(W * (w - p)), Math.round(bh * (1 - 2 * p))); } k.restore(); }
  /** 매 장면(멈춤이면 부르지 않음) */
  function tick(t, dt) {
    const r = run; if (!r || cv.hidden && r.kind !== "box") return; const st = EV.stage.st, h = cv.height; r.scare = (r.scare || 0) + ((r.fear || 0) - (r.scare || 0)) * Math.min(1, dt * 7);
    if (r.kind === "box") { r.f = r.f.map((a, i) => a + (r.ft[i] - a) * Math.min(1, dt * (r.ft[i] > a ? 26 : 34))); r.bump = Math.max(0, r.bump - dt * 7); const b = r.bump; r.jy = -Math.abs(Math.sin(b * 6)) * 7 * b; r.jx = Math.sin(b * 23) * 3 * b; if (cv.hidden) return; }
    if (r.kind === "hatch") {
      if (r.gone) r.a = .62 + .16 * Math.sin((t - r.gone) * 6) * Math.exp(-(t - r.gone) * 1.6); else r.a += (r.to - r.a) * Math.min(1, dt * (r.lost ? 26 : 15)); r.len += (r.lenTo * h - r.len) * Math.min(1, dt * (r.lost ? 16 : 13)); r.lit = st.cab > .9 ? 1 : .55;
    }
    set(frontX()); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, W, h); if (turn > 0) {
      const geo = EV.stage.geo(), fx = frontX(), ox = fx + way * Math.round(W * (1 + SIDE)), sx = Math.round((st.sx || 0) * geo.S / D), sy = Math.round((st.sy || 0) * geo.S / D + (r.roll && !G.soft ? Math.sin(t * 37) * .55 + Math.sin(t * 23) * .45 : 0)), cl0 = Math.round(h * TOPL), low = r.kind === "box", oy = Math.round(low ? -look * h * (LOW - .16) : look * (H - cl0)); if (turn < 1) k.drawImage(side, way > 0 ? fx + W : fx - side.width, 0);
      if (!st.cab) { k.fillStyle = "#020303"; k.fillRect(ox, 0, W, h); } else {
        k.save(); k.beginPath(); k.rect(ox, 0, W, h); k.clip(); k.translate(sx, sy); if (r.kind === "haunt") haunted(r, ox, oy); else rear(r, t, ox, oy); if (r.kind === "rider" && !r.swept) among(r, t, ox, oy); if (r.kind === "creep") crawler(r, t, ox, oy); if (r.roll) passing(r, t, ox);
        const cy = oy + cl0 - H; if (cy > -H) { k.save(); k.translate(ox, cy); if (r.kind === "hatch") ceiling(r, t); else k.drawImage(shut, 0, 0); k.restore(); } if (st.cab < .9 && !low) { k.fillStyle = "rgb(2 3 3/.4)"; k.fillRect(ox - 9, -9, W + 18, h + 18); } k.restore();
        if (low && look > 0) { if (r.dark) { k.fillStyle = "#020303"; k.fillRect(0, 0, W, h); } else parcel(r, t); }
      }
    }
    if ((r.kind === "rider" || r.kind === "odd") && r.swept && pics[r.pic || "rider"] && st.cab) man(r, t);
  }
  /* ---------- 손 ---------- */
  function bind(o) {
    G = o; cv = document.querySelector("#inside"); k = cv.getContext("2d"); let id = null, y0 = 0, x0 = 0;
    /* 손동작은 결과만 보냄(함께 하기에서 두 화면이 같게): "ibox" 두드린 자리 · "ipush" 민 방향 */
    const send = (n, v) => G.send(n, v);
    /* 상자: 누를 때마다 "ibox" 상자 기준 자리 · 그은 길이 "irub"(상자 너비의 비율, 누른 뒤 더 그은 만큼) */
    const inbox = (e) => { const S = spot(run); return [+((e.clientX / D - S.x) / S.w).toFixed(2), +((e.clientY / D - S.y) / S.w).toFixed(2)]; }, rub = new Map();
    cv.addEventListener("pointerdown", (e) => { const r = run; if (!r || r.kind !== "box" || !r.live || G.paused) return; if (r.step === "tape") { rub.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) {} } else send("ibox", inbox(e)); });
    cv.addEventListener("pointermove", (e) => { const r = run, a = rub.get(e.pointerId); if (!a || !r || r.step !== "tape" || !r.live || G.paused) return; const l = Math.hypot(e.clientX - a[0], e.clientY - a[1]) / D / (W * BW); if (l < .04) return; rub.set(e.pointerId, [e.clientX, e.clientY]); send("irub", +l.toFixed(3)); });
    for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, (e) => rub.delete(e.pointerId));
    cv.addEventListener("pointerdown", (e) => { const r = run; if (!r || r.kind === "box" || r.kind === "odd" || !r.live || G.paused || id != null) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; if (r.kind === "hatch") { id = null; send("ibox", [+(x0 / D / W).toFixed(2), +(y0 / D / cv.height).toFixed(2)]); } });
    /* creep: 손가락을 좌우로. 방향을 바꿔 swing 만큼 그을 때마다 "ipull" 방향 */
    let sw = null; cv.addEventListener("pointermove", (e) => { const r = run; if (e.pointerId !== id || !r || r.kind !== "creep" || !r.live || G.paused) return; if (!sw || sw.id !== id) sw = { id, x: x0, dir: 0 }; const d = e.clientX - sw.x; if (Math.sign(d) === sw.dir) { sw.x = e.clientX; return; } if (Math.abs(d) > T.creep.swing * W * D) { sw.dir = Math.sign(d); sw.x = e.clientX; send("ipull", sw.dir); } });
    cv.addEventListener("pointermove", (e) => { const r = run; if (e.pointerId !== id || !r || !r.live || r.kind === "creep" || G.paused) return; if (Math.hypot(e.clientX - x0, e.clientY - y0) > T.rider.swipe) { id = null; send("ipush", Math.sign(e.clientX - x0) || 1); } });
    for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, (e) => { if (e.pointerId !== id) return; id = null; });
  }
  /** 보낸 손동작이 판에 닿는 곳. who 0 · 1(혼자면 0). 함께 하기에서는 뚜껑과 상자는 한 번 두드려 덜 들어가고, 기사는 둘 다 밀어야 나감(한 사람만 밀면 비틀거리기만 함) */
  function act(who, n, v) {
    const r = run; if (!r || !r.live) return false; const h = r.by = r.by || {};
    if (n === "ibox" && r.kind === "hatch") { r.p = Math.max(0, r.p - T.hatch.hit * (G.duo ? T.hatch.duo : 1)); r.kick = 1; r.n++; r.a = Math.max(.03, r.a - .09); r.len = Math.max(8, r.len - cv.height * .045); EV.cue.poke(v[0] * W * D, v[1] * cv.height * D); G.A.clap && G.A.clap(r.n % 2, G.soft); if (r.n % 3 === 0) snd("pull"); puff(r, G.clock, 3); G.jolt(.3); if (navigator.vibrate) navigator.vibrate(18); }
    else if (n === "ipull" && r.kind === "creep") { r.grip -= T.creep.hit * (G.duo ? T.creep.duo : 1); r.pull = v; r.n++; EV.cue.poke(W * D * (.5 + .2 * v), cv.clientHeight * .6); G.A.clap && G.A.clap(r.n % 2, G.soft); if (r.n % 2) snd("pull"); G.jolt(.45); if (navigator.vibrate) navigator.vibrate(20); }
    else if (n === "ipush" && r.kind === "rider") { r.dx = v; h[who] = G.clock; EV.cue.poke(W * D * .45, cv.clientHeight * .54); if (!G.duo || G.clock - (h[1 - who] ?? -9) < EV.EASY.duo.wait) r.done = true; else { r.kick = G.clock; G.jolt(.5); play("body2", .7); } }
    else if (n === "ibox" && r.kind === "box") {
      const S = spot(r), hand = () => EV.cue.poke((S.x + v[0] * S.w) * D, (S.y + v[1] * S.w) * D), two = G.duo, near = (l, at) => l.map((x) => [x, Math.hypot(at(x)[0] - v[0], at(x)[1] - v[1])]).sort((a, b) => a[1] - b[1])[0];
      if (r.step === "flap" && r.up && r.up.length) { const f = near(r.up, (x) => FLAPS[x]); if (f[1] < .42) { r.up = r.up.filter((x) => x !== f[0]); r.ft[f[0]] = 0; r.bump = .5; hand(); snd("shove"); G.jolt(.3); if (navigator.vibrate) navigator.vibrate(15); } }
      else if (r.step === "push") { const l = r.parts.filter((p) => !p.out); if (!l.length) return true; const f = near(l, (p) => [.5 + PART[p.k].x, lerp(.02, .5, PART[p.k].v) - .16]); if (f[1] > .75) return true; const p = f[0]; p.p -= T.box[p.k].hit * (two && p.k === "head" ? T.box.duo : 1); p.kick = 1; p.c++; hand(); r.bump = Math.max(r.bump, .35); G.A.clap && G.A.clap(p.c % 2, G.soft); if (p.c % 3 === 0) G.A.strain(cl(1 - p.p)); G.jolt(.3); if (navigator.vibrate) navigator.vibrate(18); if (p.p <= .08) p.out = true; }
    }
    else if (n === "irub" && r.kind === "box" && r.step === "tape") { r.rub++; if (r.rub % 3 === 1) { (r.rub === 1 && box2("tear")) || snd("pull"); const S = spot(r); if (r.rub === 1) EV.cue.poke((S.x + .5 * S.w) * D, (S.y + .5 * S.w) * D); } r.tape = Math.min(1, r.tape + v / T.box.rub); }
    return true;
  }
  /* 이상해진 사람 골라내기(js/odd.js)가 같이 쓰는 안쪽 장면 */
  const kit = {
    face, end, snd, get run() { return run; }, get turned() { return !!run && turn > .5; }, set turn(v) { turn = v; }, set way(v) { way = v; }, hide() { cv.hidden = true; },
    start(r) { run = r; turn = 0; fit(); cv.hidden = false; for (const p of r.crowd) pics["who-" + p.n] = pics["who-" + p.n] || EV.stage.img("w:" + p.n) || null; return r; },
    async who(n) { return pics["who-" + n] || (pics["who-" + n] = await get("../who/" + n)); },
    /** 누른 자리에 선 사람. 앞줄 먼저, 겹치면 가운데가 가까운 쪽 */
    hit(cx, cy) { const X = cx / D, Y = cy / D, h = cv.height; for (const row of [1, 0, -1]) { const c = run.crowd.filter((p) => p.row === row && !p.gone).map((p) => { const H0 = h * TALL * SIZE(row) * (SMALL[p.n] || 1), y = h * FOOT(row); return [p, Math.abs(X - W * (.5 + p.x)), Y > y - H0 && Y < y, H0 * .2]; }).filter((q) => q[2] && q[1] < q[3]).sort((a, b) => a[1] - b[1]); if (c.length) return c[0][0]; } return null; },
  };
  /** 이벤트 하나를 돌림. rolling 이면 승강기가 멈추지 않음 */
  const play1 = (me, kind, rolling) => { const p = kind === "box" ? box(me, !me.first) : kind === "hatch" ? hatch(me) : kind === "creep" ? creep(me) : kind === "wall" ? wallward(me) : rider(me, pickOne(any(me.aboard))); if (rolling && run) run.roll = G.clock; return p; }, pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  return { kit, play: play1, any, can, get away() { return !!run && turn > .6; }, box, spare, haunt, get still() { return still; }, set late(v) { force = v; }, T, looks, has, hatch, rider, tick, bind, act, end, get on() { return !!run; }, get run() { return run; } };
})();
