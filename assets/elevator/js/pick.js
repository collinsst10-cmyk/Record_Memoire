/**
 * 심야 승강기 — 난이도 화면(화면팀 24). 층마다 뚫린 창 넷이고 아래로 갈수록 다가와 있음(콜린스 2027-01-01 「층마다 뚫린 창 셋」을 고름)
 *   30층 복도 끝에 등을 보인 사람 → 다시 보면 이쪽을 봄 → 없음
 *   40층 등이 나갔다 들어올 때마다 다가오는 여자      50층 붉은 불빛 속의 무리, 옆에서 들어오는 얼굴
 *   60층 승강기 안에서 뒤를 본 모습: 모두 벽을 보고 서 있다가 하나만 이쪽을 봄. 헬을 깨기 전에는 창 대신 닫힌 쇠문이고 숫자도 꺼져 있음(level.js 의 open)
 * 창에는 글을 쓰지 않고 이름은 아래 쇠판에. 누르고 있는 동안 다른 층의 등이 꺼지고, 떼면 바로 시작(level.js)
 * 순서와 길이는 PLAY 한 줄씩 [모습, 초]. 사람은 WHO [그림, 가운데 x(0~1), 키(점), 창 높이의 몇 배에 발, 더할 점, 밝기]. 세로 화면에서만. 가로는 예전 글자 단추
 * 「덜 놀라게」면 다가온 모습과 얼굴을 건너뛰고, 「깜박임 줄이기」면 멈춘 한 장
 */
window.EV = window.EV || {};
EV.pick = (function () {
  const box = document.querySelector("#pick"); if (!box) return {};
  const V = "?v=1", NAME = { normal: ["노말", 30], night: ["나이트메어", 40], hell: ["헬", 50], abyss: ["심연", 60] }, KEY = Object.keys(NAME), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const PLAY = {
    normal: [["back", 5.2], ["dark", .45], ["turned", 3.6], ["dark", .45], ["empty", 3], ["dark", .5]],
    night: [["far", 2], ["dark", .5], ["mid", 2.8], ["dark", .6], ["near", 5.4], ["dark", .8]],
    hell: [["crowd", 1.7], ["face", 6.6], ["dark", .7]],
    abyss: [["backs", 4.2], ["dark", .5], ["one", 3.6], ["dark", .6]],
  };
  const STILL = { normal: "back", night: "near", hell: "face", abyss: "one" }, MILD = { normal: "back", night: "far", hell: "crowd", abyss: "backs" }, HARD = /^(turned|near|face|one)$/;
  const HALL = {
    normal: { hall: "h01t-0", zoom: .8, mid: .52, k: .95, tint: [.86, .95, .9] },
    night: { hall: "h05t-0", zoom: .74, mid: .5, k: .55, tint: [.84, .9, .92] },
    hell: { hall: "h34t-0", zoom: .8, mid: .5, k: .95, tint: [1.1, .3, .25] },
    abyss: { hall: "h01t-0", zoom: .7, mid: .5, k: .4, tint: [.7, .8, .84] },
  };
  const lit = (i, j) => 1.05 - j * 1.1, GANG = [["who/dart", .6, 140, 1, 60, .55], ["who/wet", .93, 165, 1, 62, .7], ["who/gaunt", .1, 160, 1, 56, .5], ["who/gasp", .77, 172, 1, 72, .75]], SIDE = [["who/dart", .2, 74, .92, 0, .16], ["who/gaunt", .4, 92, 1, 4, .2]];
  /* 심연: 승강기 안에서 뒤를 돌아본 모습. 모두 벽을 보고 서 있다가, 다시 켜지면 하나만 이쪽을 봄 */
  const REAR = (h) => [["who/granny-b", .1, 132, 1, 60, .42], ["who/nurse-b", .33, 150, 1, 66, .5], ["who/park-b", .86, 158, 1, 68, .46], [h, .61, 156, 1, 66, .8]];
  const WHO = {
    normal: { empty: [], back: [["who/walker-b", .44, 56, .8, 0, .8]], turned: [["who/walker", .44, 60, .82, 0, .85]] },
    night: { far: [["who/miss", .55, 62, .84, 0, .5]], mid: [SIDE[0], ["who/miss", .58, 112, 1, 16, (i, j) => .85 - j * .8]], near: [SIDE[0], ["who/miss", .62, 190, 1, 88, lit], SIDE[1]] },
    hell: { crowd: GANG },
    abyss: { backs: REAR("who/hood-b"), one: REAR("who/hood-x") },
  };
  const FACE = ["screen/fr-face", .3, 236, 1, 96, (i, j) => .92 - .25 * j];
  const cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); box.prepend(cv);
  const pic = {}, load = (n) => pic[n] || (pic[n] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/${n}.webp${V}`; }));
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
  const g = cv.getContext("2d", { willReadFrequently: true }), p = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  /** 작은 판으로 옮긴 그림. f(r,g,b,x,y) 로 빛깔을 다시 정함 */
  function shade(im, w, h, f, sx = 0, sy = 0, sw = im.width, sh = im.height) { const [c, k] = mk(w, h); k.imageSmoothingQuality = "high"; k.drawImage(im, sx, sy, sw, sh, 0, 0, w, h); const d = k.getImageData(0, 0, w, h), q = d.data; for (let i = 0; i < q.length; i += 4) { if (!q[i + 3]) continue; const o = f(q[i], q[i + 1], q[i + 2], (i / 4) % w, (i / 4 / w) | 0); q[i] = o[0]; q[i + 1] = o[1]; q[i + 2] = o[2]; if (q[i + 3] < 110) q[i + 3] = 0; else q[i + 3] = 255; } k.putImageData(d, 0, 0); return c; }
  const grey = (r, a, b, s) => { const l = r * .3 + a * .59 + b * .11; return [l + (r - l) * s, l + (a - l) * s, l + (b - l) * s]; };
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** 닳은 흰 페인트 글씨. wear 는 벗겨진 정도 */
  function paint(s, x, y, size, col, wear, bold, right) {
    const [c, k] = mk(size * s.length + 8, size + 6); k.font = `${size}px ${bold ? "EVbold" : "EVdot"}`; k.textBaseline = "top"; k.fillText(s, 1, 2); const w = Math.ceil(k.measureText(s).width), d = k.getImageData(0, 0, c.width, c.height).data; if (right) x -= w;
    for (let b = 0; b < c.height; b++) for (let a = 0; a < c.width; a++) if (d[(b * c.width + a) * 4 + 3] > 120) { p(x + a, y + b + 1, 1, 1, "rgb(2 3 3/.7)"); const q = 1 - rnd() * wear; p(x + a, y + b, 1, 1, `rgb(${col.map((v) => v * q | 0)})`); } return w;
  }
  function drip(x, y, n, l, a = .8) { for (let i = 0; i < n; i++) { const X = Math.round(x + (rnd() - .5) * n * 1.6), h = 4 + rnd() * rnd() * l | 0, w = rnd() < .3 ? 2 : 1; for (let k = 0; k < h; k++) { const v = 58 + rnd() * 16 - k / h * 20; p(X, y + k, w, 1, `rgb(${v | 0} 9 8/${a * (1 - k / h * .6)})`); } if (rnd() < .5) p(X, y + h, w, 2, `rgb(70 10 9/${a})`); } }
  function blot(x, y, r, a = .8) { for (let i = 0; i < r * r * 2; i++) { const q = rnd() * 6.28, m = Math.pow(rnd(), .7) * r * (1 + .5 * Math.sin(q * 3 + x)), v = 40 + rnd() * 26; p(x + Math.cos(q) * m * 1.3 | 0, y + Math.sin(q) * m | 0, 1, 1, `rgb(${v | 0} 8 7/${a})`); } }
  function rust(x, y, w, h, n) { for (let i = 0; i < n; i++) { let a = x + rnd() * w, b = y + rnd() * h; const v = 48 + rnd() * 40; for (let k = 0; k < 10 + rnd() * 30; k++) { p(a | 0, b | 0, 1, 1, `rgb(${v | 0} ${v * .5 | 0} ${v * .28 | 0}/.45)`); a += (rnd() - .5) * 3; b += (rnd() - .4) * 3; if (a < x || a >= x + w || b < y || b >= y + h) break; } } }
  function plate(x, y, w, h, k, sd) { EV.cab.steel(p, x, y, w, h, k, sd, cv.height * 2); EV.cab.bevel(p, x, y, w, h, true); for (const [a, b] of [[4, 4], [w - 7, 4], [4, h - 7], [w - 7, h - 7]]) { p(x + a, y + b, 3, 3, "#0b100f"); p(x + a, y + b, 2, 2, "#76817b"); } }
  function dither(g, w, h) { const d = g.getImageData(0, 0, w, h), q = d.data; for (let i = 0; i < q.length; i += 4) { const n = i / 4, t = (BAY[((n / w | 0) & 3) * 4 + (n % w & 3)] / 16 - .5) * 7; for (let j = 0; j < 3; j++) q[i + j] = Math.round((q[i + j] + t) / 7) * 7; } g.putImageData(d, 0, 0); }
  let at = 1, W = 0, H = 0, spot = {}, held = "", turn = 0; const put = (e, x, y, w, h) => { e.style.cssText = `position:absolute;left:${x * at}px;top:${y * at}px;width:${w * at}px;height:${h * at}px`; };

  function person([n, px, tall, rise, add, k], im, w, h, t) { const s = Math.min(1, h / 112); tall = Math.round(tall * s); add = Math.round(add * s); const a = Math.round(tall * im.width / im.height);          /* 창이 낮은 휴대폰에서는 같이 줄여 머리가 잘리지 않게 */ return [shade(im, a, tall, (r, q, b, i, j) => grey(r, q, b, .5).map((e, m) => e * t[m] * (typeof k === "function" ? k(i / a, j / tall) : k))), Math.round(w * px - a / 2), (h * rise | 0) + add - tall]; }
  /** 층 하나의 모습들을 미리 구움 */
  async function bake(key, w, h, me) {
    const o = HALL[key], t = o.tint, sets = WHO[key], names = [...new Set(Object.values(sets).flat().map((v) => v[0]))], [im, ...ps] = await Promise.all([load("hall/" + o.hall), ...names.map(load), key === "hell" ? load(FACE[0]) : null]); if (me !== turn || !im) return;
    const by = Object.fromEntries(names.map((n, i) => [n, ps[i]])), sw = im.width * o.zoom, sh = sw * h / w, r = Math.hypot(w * .62, h * .8), S = spot[key];
    const back = shade(im, w, h, (a, b, c, i, j) => { const v = Math.max(.05, 1 - Math.hypot(i - w / 2, (j - h * .45) * 1.1) / r) * o.k; return grey(a, b, c, .45).map((e, n) => Math.max(0, e - 6) * v * t[n]); }, im.width / 2 - sw / 2, im.height * .43 - sh * o.mid, sw, sh);
    for (const n in sets) { const [c, k] = mk(w, h); k.fillStyle = "#000"; k.fillRect(0, 0, w, h); k.drawImage(back, 0, 0); for (const v of sets[n]) if (by[v[0]]) k.drawImage(...person(v, by[v[0]], w, h, t)); dither(k, w, h); S.pic[n] = c; }
    if (key === "hell") { const f = ps[names.length]; if (f) { const v = S.face = person(FACE, f, w, h, t), k = v[0].getContext("2d"); dither(k, v[0].width, v[0].height); } S.pic.face = S.pic.crowd; }
    S.ok = true; S.was = "";
  }
  /** 쇠판 · 창틀 · 이름. 그림을 기다리지 않고 먼저 나옴 */
  async function build() {
    if (innerWidth > innerHeight) { delete box.dataset.look; W = 0; box.querySelectorAll("#type, #level button, #unpick").forEach((e) => { e.style.cssText = ""; }); return; }
    const me = ++turn, w0 = innerWidth, h0 = innerHeight, dpr = devicePixelRatio || 1, cs = getComputedStyle(box); await Promise.all([document.fonts.load("24px EVbold", "노말"), document.fonts.load("24px EVdot", "노말")]).catch(() => {}); if (me !== turn) return;
    at = Math.max(1, Math.round(w0 * dpr / 270)) / dpr; W = Math.ceil(w0 / at); H = Math.ceil(h0 / at); const px = (v) => Math.round((parseFloat(cs.getPropertyValue(v)) || 0) / at), st = px("--st"), sb = px("--sb");
    box.dataset.look = 1; cv.width = W; cv.height = H; cv.style.width = W * at + "px"; cv.style.height = H * at + "px"; seed = 5; spot = {};
    EV.cab.steel(p, 0, 0, W, H, .3, 11, H); const mh = 38, m0 = st + 6, y0 = m0 + mh + 8, foot = Math.ceil(46 / at), step = Math.floor((H - sb - foot - y0) / KEY.length), ph = 36, wh = step - ph - 6, x = 9, w = W - 18;
    KEY.forEach((key, i) => {
      const y = y0 + i * step, Y = y + wh + 3; spot[key] = { x, y, w, h: wh, i: 0, t0: 0, pic: {}, was: "" }; p(x, y, w, wh, "#000");
      EV.cab.bevel(p, x - 1, y - 1, w + 2, wh + 2, false); EV.cab.bevel(p, x - 3, y - 3, w + 6, wh + 6, true);
      plate(5, Y, W - 10, ph - 6, [.62, .52, .42, .34][i], 31 + i); rust(5, Y, W - 10, ph - 6, [10, 40, 90, 150][i]); const shut = spot[key].shut = !EV.level.open(key); box.querySelector(`[data-level="${key}"]`).setAttribute("aria-disabled", shut);
      p(12, Y + 4, 47, ph - 14, "#050706"); EV.cab.bevel(p, 11, Y + 3, 49, ph - 12, false); if (!shut) g.drawImage(EV.cab.digits(NAME[key][1], 3), 19, Y + 5);
      if (i === 1) drip(W - 30, Y, 10, 26); if (i === 2) { blot(W - 34, Y + 8, 13); drip(W - 40, Y + 6, 22, 40); blot(76, Y + 22, 7); } if (i === 3) { drip(W - 60, Y, 34, 30); blot(W - 24, Y + 20, 9); }
      if (shut) { const hw = w >> 1; for (const k of [0, 1]) { EV.cab.steel(p, x + k * hw, y, k ? w - hw : hw, wh, .2, 61 + k, H); EV.cab.bevel(p, x + k * hw, y, k ? w - hw : hw, wh, true); } p(x + hw - 1, y, 2, wh, "#020303"); rust(x, y, w, wh, 160); blot(x + hw - 14, y + wh * .5, 9); drip(x + hw - 14, y + wh * .5, 12, wh * .5); }
      paint(NAME[key][0], 70, Y + 2, 24, [[214, 216, 200], [206, 188, 174], [196, 60, 46], shut ? [84, 84, 78] : [150, 34, 28]][i], [.2, .35, .3, .4][i], true); if (shut) paint("헬을 깨면 열림", W - 16, Y + 9, 12, [126, 126, 116], .25, false, true);
      put(box.querySelector(`[data-level="${key}"]`), 0, y - 3, W, step);
    });
    plate(5, m0, W - 10, mh, .5, 3); put(document.querySelector("#type"), 5, m0, W - 10, mh); put(document.querySelector("#unpick"), W / 2 - 50, H - sb - foot, 100, foot); dither(g, W, H); for (const k in spot) glass(spot[k], "dark");
    KEY.forEach((k) => spot[k].shut || bake(k, w, wh, me));
  }
  /** 창 하나를 그림. u 는 얼굴이 옆에서 들어온 정도(0~1) */
  function glass(S, n, u = 1) {
    const { x, y, w, h } = S, m = x + (w >> 1); if (S.shut) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = "#040606"; g.fillRect(x, y, w, h); if (S.pic[n]) g.drawImage(S.pic[n], x, y); if (n === "face" && S.face) g.drawImage(S.face[0], x + S.face[1] - Math.round((1 - u) * 190), y + S.face[2]); g.restore();
    p(m - 3, y, 6, h, "#0c1110"); p(m - 3, y, 1, h, "#2e3835"); p(m + 2, y, 1, h, "#050707"); p(m, y, 1, h, "#020303");
  }
  const flag = (k) => { try { return localStorage.getItem("ev." + k) === "1"; } catch (e) { return false; } }, say = (n, o) => EV.sound && EV.sound.play(n, o), shown = () => box.dataset.look && "pick" in document.body.dataset && document.body.dataset.mode === "home" && !document.hidden;
  let was = false, soft = false, calm = false;
  function run(ms) {
    requestAnimationFrame(run); if (!shown()) { was = false; return; } if (!was) { was = true; if (KEY.some((k) => spot[k] && !!spot[k].shut === EV.level.open(k))) build(); held = ""; soft = flag("soft2"); calm = flag("calm2"); for (const k in spot) Object.assign(spot[k], { i: 0, t0: ms, was: "" }); }
    const busy = box.querySelector("#level [aria-busy]"), only = busy ? busy.dataset.level : held;
    for (const k in spot) {
      const S = spot[k], P = PLAY[k]; if (!S.ok) { S.t0 = ms; continue; } let n = calm ? (soft ? MILD : STILL)[k] : P[S.i][0];
      if (!calm && (ms - S.t0) / 1000 > P[S.i][1]) { do S.i = (S.i + 1) % P.length; while (soft && HARD.test(P[S.i][0])); S.t0 = ms; n = P[S.i][0]; if (n === "dark") say("tick", { vol: .22, rate: { normal: 1.1, night: .9, hell: .7, abyss: .5 }[k] }); else if (n === "near") say("step1", { vol: .3, rate: .7, wet: .4 }); else if (n === "face") say("breath", { vol: .4 }); }
      if (only && only !== k) n = "dark"; const u = n !== "face" || calm ? 1 : 1 - Math.pow(1 - Math.min(1, Math.floor((ms - S.t0) / 40) / 10), 2), s = n + u; if (s !== S.was) { S.was = s; glass(S, n, u); }
    }
  }
  box.querySelectorAll("[data-level]").forEach((b) => { b.addEventListener("pointerdown", () => { held = b.dataset.level; }); for (const e of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(e, () => { held = ""; }); });
  let late = 0; addEventListener("resize", () => { clearTimeout(late); late = setTimeout(build, 120); });
  /* 첫 화면의 그림을 먼저 받게 하고, 난이도 화면을 열면 곧바로 */
  let made = false; const make = () => { if (!made) { made = true; build(); requestAnimationFrame(run); } };
  document.querySelectorAll("#home [data-pick]").forEach((b) => b.addEventListener("click", make)); addEventListener("load", () => setTimeout(make, 2500));
  return { PLAY, spot: () => spot };
})();
