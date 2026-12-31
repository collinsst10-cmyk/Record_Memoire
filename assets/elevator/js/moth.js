/**
 * 심야 승강기 — 화면을 덮는 낯 나방(화면팀 20). 콜린스 「기괴한 곤충들이 날라오는 것도 할까? 화면을 덮는데 빨리 터치해서 처리해야하는거지」 「사람 얼굴모양을 가진 나방」 2026-12-31
 * 손바닥보다 작은 나방 열두 마리(콜린스 「나방 크기는 작게 알지?」 · 쥐떼는 너무 많아 징그럽다고 함). 멀리서는 그냥 나방, 붙어서 날개를 펴야 얼굴. 마릿수 · 자리 · 크기는 SLOT
 * 한 마리: 복도 끝에서 날아옴 → 우리 눈앞에 탁 붙음(날개 접음) → 날개를 펴면 눈 감은 얼굴 → wake 초 뒤 눈을 뜸. 큰 것(hp 2)은 한 번 치면 눈부터 뜨고, 두 번째에 떨어짐
 * 손가락으로 치거나 쓸면 떨어짐. 떨어진 자리에는 날개 가루가 찍혀 잠깐 가림. CLOSE 위에 붙은 것을 떼기 전에는 문을 못 닫음
 * 눈 뜬 것이 full 마리가 되거나 last 초가 지나도록 눈 뜬 것이 남으면 다 덮침(game.js 의 mothy). 글로 알리지 않음
 * 무작위 없음: 두 휴대폰에서 같게 움직임. 자리는 화면에 대한 비율, 친 것은 번호로 주고받음
 * 그림(img/moth, scripts/elevator/moth.py): a0 눈 감음, a1 눈 뜸, fold 날개 접음. 몸통이 한가운데 세로. 하나라도 없으면 이 장면을 쓰지 않음(ok)
 */
window.EV = window.EV || {};
EV.moth = (function () {
  const st = EV.stage.st, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
  /* fly 날아오는 초 · open 붙은 뒤 날개를 다 펴기까지 · wake 붙은 뒤 눈을 뜨기까지 · full 눈 뜬 것이 이만큼이면 끝 · last 다 붙은 뒤 남겨 둘 수 있는 초 · lead 다음 사람이 걸어오기 시작하는 때 */
  const T = { fly: 1.05, open: 1.0, wake: 2.3, full: 7, last: 5, lead: 3.4, dust: 2.4, drown: .95 };
  /* 자리: at 붙는 때 · x y 화면에 대한 비율("close" 는 CLOSE 단추) · w 화면 너비에 대한 크기(없으면 WIDE) · r 기울기(0~4, 2 가 똑바로) · hp 칠 횟수(없으면 1) */
  const WIDE = .25, SLOT = [
    { at: 1.5, x: .4, y: .4, r: 1 }, { at: 2.7, x: .66, y: .57, r: 3 }, { at: 3.3, x: .2, y: .54, r: 2 }, { at: 3.7, x: "close", y: 0, r: 3 }, { at: 3.95, x: .6, y: .25, r: 1 }, { at: 4.2, x: .42, y: .73, r: 3 },
    { at: 4.45, x: .24, y: .25, r: 3 }, { at: 4.7, x: .8, y: .43, r: 2 }, { at: 4.9, x: .15, y: .7, r: 1 }, { at: 5.1, x: .46, y: .12, r: 2 }, { at: 5.3, x: .26, y: .86, r: 2 }, { at: 5.7, x: .44, y: .55, w: .33, r: 2, hp: 2 },
  ], MORE = [{ at: 4.1, x: .84, y: .13, r: 1 }, { at: 4.8, x: .14, y: .4, r: 1 }, { at: 5, x: .6, y: .88, r: 1 }, { at: 5.4, x: .14, y: .12, r: 4 }, { at: 5.9, x: .7, y: .7, w: .32, r: 1, hp: 2 }];          // 함께 할 때 더 오는 것
  const ART = ["a"], IMG = {}, SZ = {}, ANG = [-.42, -.2, 0, .2, .42], WING = [0, .24, .46, .74, 1]; let ok = false, geo = null;

  async function looks() { const n = [...ART.flatMap((a) => [a + 0, a + 1]), "fold"]; const l = await Promise.all(n.map((k) => new Promise((yes) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => yes(null); i.src = `img/moth/${k}.webp?v=1`; }))); n.forEach((k, i) => { IMG[k] = l[i]; }); ok = l.every(Boolean); }

  /* ---------- 그림 한 장: 점 크기로 미리 구워 둠. n 점 너비 · wing 0~4 날개를 편 정도 · eye 눈 뜸 · ang 기울기(라디안) ---------- */
  const rnd = (s) => () => (s = s * 16807 % 2147483647) / 2147483647, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const paper = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
  function half(I, n) { let c = I, w = I.width; while (w > n * 2) { w >>= 1; const [d, g] = paper(w); g.drawImage(c, 0, 0, w, w); c = d; } return c; }
  function bake(art, n, wing, eye, ang) {
    const N = Math.ceil(n * 1.3), [c, g] = paper(N), q = WING[wing], I = half(IMG[wing ? ART[art] + (eye ? 1 : 0) : "fold"], n), w = I.width; g.translate(N / 2, N / 2); g.rotate(ang);
    if (!wing) g.drawImage(I, -n * .4, -n * .4, n * .8, n * .8);
    else { for (const s of [0, 1]) { const x = s ? w / 2 : 0; g.drawImage(I, x, 0, w / 2, w, s ? 0 : -n / 2 * q, -n / 2, n / 2 * q, n); } if (q < 1) { g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(0,0,0,${.5 * (1 - q)})`; g.fillRect(-n, -n, n * 2, n * 2); g.globalCompositeOperation = "source-over"; const b = .13; g.drawImage(I, w * (.5 - b / 2), 0, w * b, w, -n * b / 2, -n / 2, n * b, n); } }          // 날개만 몸통 쪽으로 접히고 몸통은 그대로
    const D = g.getImageData(0, 0, N, N), d = D.data; for (let i = 0; i < d.length; i += 4) d[i + 3] = d[i + 3] > 118 ? 255 : 0; g.putImageData(D, 0, 0); return c;
  }
  /** 날개 가루 자국: 편 날개 모양대로 흩어진 옅은 점. k 0 짙음 ~ 3 거의 없음 */
  function powder(art, n, ang, k, seed) { const c = bake(art, n, 4, 0, ang), g = c.getContext("2d", { willReadFrequently: true }), N = c.width, D = g.getImageData(0, 0, N, N), d = D.data, R = rnd(seed + 9); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, l = (d[o] + d[o + 1] + d[o + 2]) / 765, v = R() * .75 + B4[(y & 3) * 4 + (x & 3)] / 64; if (d[o + 3] && v < (.2 + l * .75) * [.62, .42, .24, .1][k]) { d[o] = 126; d[o + 1] = 119; d[o + 2] = 106; } else d[o + 3] = 0; } g.putImageData(D, 0, 0); return c; }
  function shade(c) { const [s, g] = paper(c.width); g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#000"; g.fillRect(0, 0, s.width, s.width); return s; }

  /* ---------- 한 판 ---------- */
  function start(t, o = {}) { const L = SLOT.concat(o.duo ? MORE : []).filter((m, i) => !o.soft || i < 7).map((m, i) => Object.assign({ i, a: 0, w: WIDE, hp: 1, left: m.hp || 1, t0: t + m.at, hits: [], gone: null, woke: null }, m)); st.moth = { t0: t, L, said: {}, soft: o.soft, full: o.soft ? 5 : T.full + (o.duo ? 3 : 0), drown: null, end: Math.max(...L.map((m) => m.t0)) }; return st.moth; }
  const stop = () => { st.moth = null; };
  const place = (m) => { const G = geo; if (!G) return [0, 0, 0]; const w = G.W * m.w; return m.x === "close" ? [Math.min(G.close[0], G.W - w * .4), G.close[1], w] : [m.x * G.W, m.y * G.H, m.w * G.W]; };
  const landed = (m, t) => m.gone == null && t >= m.t0;
  /** 화면을 친 자리(px)의 나방 번호. 그림보다 넉넉하게 잡고, 겹치면 가장 가까운 것 */
  function hit(x, y, t) { const s = st.moth; if (!s || s.drown != null) return -1; let k = -1, best = 1; for (const m of s.L) { if (m.gone != null || t < m.t0 - .12) continue; const [cx, cy, w] = place(m), d = Math.hypot((x - cx) / (w * .74), (y - cy) / (w * .66)); if (d < best) { best = d; k = m.i; } } return k; }
  /** k 번을 침. 돌려주는 것: "" 없음 · "hurt" 아직 붙어 있음 · "off" 떨어짐 */
  function tap(k, t) { const s = st.moth, m = s && s.L[k]; if (!m || m.gone != null || s.drown != null) return ""; m.left--; m.hits.push(t); if (m.left > 0) { m.woke = m.woke == null ? t + .06 : m.woke; return "hurt"; } m.gone = t; return "off"; }
  const awake = (m, t) => m.gone == null && m.woke != null && t >= m.woke;
  /** CLOSE 위에 붙어 있는 나방의 번호(없으면 -1) */
  const plug = (t) => { const s = st.moth; if (!s || s.drown != null) return -1; const m = s.L.find((q) => q.x === "close" && landed(q, t)); return m ? m.i : -1; };
  /** 매 장면. say(소리 이름, 세기, 왼쪽 오른쪽 -1~1) · 돌려주는 것: "" 가는 중 · "clear" 다 떨어짐 · "full" 다 덮침. shut 이면 문이 닫혀 남은 것이 떨어짐 */
  function tick(t, shut, say) {
    const s = st.moth; if (!s) return "clear"; const once = (k, n, v, m) => { if (!s.said[k]) { s.said[k] = 1; say(n, v, m ? (m.x === "close" ? .85 : m.x) * 2 - 1 : 0); } }; if (s.drown != null) return "full"; once("hum", "hum", .6);
    for (const m of s.L) { if (m.gone != null) { once("o" + m.i, "off", .8, m); continue; } if (shut) { if (t < m.t0) m.gone = -9; else { m.fall = m.fall || t + .05 + (m.i * 5 % 8) * .07; if (t >= m.fall) m.gone = t; } continue; } if (t >= m.t0) { once("l" + m.i, "land", m.hp > 1 ? 1 : .7, m); if (m.woke == null) m.woke = m.t0 + T.wake; } if (awake(m, t)) once("w" + m.i, "wake", m.hp > 1 ? 1 : .6, m); }
    if (s.L.every((m) => m.gone != null)) return s.L.some((m) => m.gone > 0 && t - m.gone < .75) ? "" : "clear";
    const n = s.L.filter((m) => awake(m, t)).length; if (!shut && (n >= s.full || n && t > s.end + T.last + (s.soft ? 2 : 0))) { s.drown = t; return "full"; } return "";
  }
  /** 상대가 끊겨 혼자 남음: 더 오던 것 가운데 아직 안 붙은 것은 오지 않음 */
  const alone = (t) => { const s = st.moth; if (!s) return; for (const m of s.L) if (m.i >= SLOT.length) { if (t < m.t0) m.gone = -9; else m.left = 1; } };
  /** 남은 정도 0~1(눈 뜬 것의 비율) */
  const press = (t) => { const s = st.moth; return s ? cl(s.L.filter((m) => awake(m, t)).length / s.full) : 0; };

  /* ---------- 그리기 ---------- b { W, H, dot, close [가운데 x, y, 너비], far [복도 끝 x, y], cab, has, tex, pic(이름, x, y, w, h, 밝기, 투명) } */
  function draw(t, b) {
    geo = b; const s = st.moth; if (!s || !ok) return; const D = b.dot, put = (key, make, cx, cy, k, a = 1, z = 1) => { if (!b.has(key)) { const c = make(); SZ[key] = c.width; b.tex(key, c); } const N = SZ[key], w = N * D * z, q = (v) => Math.round(v / D) * D; b.pic(key, q(cx - w / 2), q(cy - w / 2), w, w, k, a); };
    const one = (m, cx, cy, n, wing, eye, r, k, z = 1, sh = 0) => { const id = `mo:${n}:${wing ? m.a : "f"}:${wing}:${eye}:${r}`, f = () => bake(m.a, n, wing, eye, typeof r === "string" ? +r : ANG[r]); if (sh) put(id + "s", () => shade(f()), cx + sh * D * .6, cy + sh * D, 1, .62, z); put(id, f, cx, cy, k, 1, z); };
    const size = (w) => Math.max(20, Math.round(w / D / 2) * 2), lit = .22 + .78 * Math.min(1, b.cab);
    /* 떨어진 자리의 가루. 옅어지는 대신 점이 줄어듦 */
    for (const m of s.L) if (m.gone > 0 && t - m.gone < T.dust && !m.fall) { const [x, y, w] = place(m), n = size(w), k = Math.min(3, Math.floor((t - m.gone) / T.dust * 4)); put(`mo:d${n}:${m.a}:${m.r}:${k}`, () => powder(m.a, n, ANG[m.r], k, m.i), x, y, lit * .8); }
    for (const m of s.L) {
      const [x, y, w] = place(m), n = size(w), big = m.hp > 1 ? 1 : .94;
      if (m.gone != null) {          // 날개가 꺾인 채 돌며 떨어짐
        const e = t - m.gone; if (m.gone < 0 || e > .75) continue; const d = m.i % 2 ? 1 : -1, r = (Math.round(e * 9) * .5 * d).toFixed(1), Y = y + (-1.1 * e + 3.6 * e * e) * b.H * .75, X = x + d * e * b.W * .22; one(m, X, Y, n, e < .07 ? 2 : [1, 2, 0][Math.floor(e * 16) % 3], 1, r, lit * .8); continue;
      }
      const e = t - m.t0; if (e < -T.fly) continue;
      if (e < 0) {          // 복도 끝에서 흔들리며 날아와 마지막에 확 커짐
        const q = 1 + e / T.fly, z = 1 / mix(13, 1, Math.pow(q, .62)), far = 1 - z, sway = Math.sin(q * 9 + m.i * 2) * .13 * b.W * z * (1 - q) * 3, bob = Math.cos(q * 13 + m.i) * .06 * b.W * z * (1 - q) * 3, f = Math.floor((t + m.i * .03) * 22) % 4; one(m, mix(x, b.far[0], far) + sway, mix(y, b.far[1], far) + bob, n, [4, 2, 1, 3][f], 0, m.r, (.2 + .8 * z) * lit * .75, z); continue;
      }
      const last = m.hits.length ? t - m.hits[m.hits.length - 1] : 9, up = awake(m, t), u = up ? t - m.woke : -1; let wing, eye = 0;
      if (s.drown != null) { wing = 4; eye = 1; }
      else if (up) { eye = u > .09 ? 1 : 0; wing = u < .09 ? 2 : u < .16 ? 3 : (u + m.i * .37) % 1.5 < .16 ? 3 : 4; }          // 움찔하며 접혔다가 확 펴지면 눈이 떠 있음. 그 뒤로는 숨 쉬듯 가끔 움직임
      else wing = e < .22 ? 0 : e < .22 + (T.open - .22) * .4 ? 1 : e < .22 + (T.open - .22) * .7 ? 2 : e < T.open ? 3 : 4;
      if (last < .12) wing = 2; const jx = last < .2 ? Math.cos(last * 50) * 5 * (1 - last / .2) * D : 0, hop = e < .09 ? -2 * D : 0, dr = s.drown == null ? 0 : ss((t - s.drown) / T.drown), z = 1 + (e < .06 ? .08 : 0);
      one(m, mix(x, b.W * (.5 + (x / b.W - .5) * .72), dr) + jx, y + hop, dr ? size(w * (1 + Math.ceil(dr * 5) * .17)) : n, wing, eye, m.r, lit * big * (up ? 1.12 : .82), z, 3);
    }
  }
  return { T, SLOT, looks, start, stop, tick, tap, hit, plug, place, press, alone, draw, get ok() { return ok; }, get left() { return st.moth ? st.moth.L.filter((m) => m.gone == null).length : -1; } };
})();
