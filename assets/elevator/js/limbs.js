/**
 * 심야 승강기 — 새까만 옆문에서 뻗은 팔(캐릭터팀 10, 2026-12-31). 한 사람인데 팔이 너무 많다: 같은 소매 · 같은 손의 팔이 등이 꺼졌다 켜질 때마다 하나씩 늘고, 넷째는 팔꿈치가 둘인 긴 팔로 우리 문틀을 쥠
 * 팔이 뻗는 모습은 없음(늘 어둠 사이에 이미 나와 있음). 켜진 동안에는 가장 늦게 나온 손의 손가락 하나만 움직임. 몸과 얼굴은 그리지 않음
 * 1번 복도(h01) 세로 그림의 왼쪽 옆문에만 맞음. 진행은 game.js 의 limbing, 값은 data.js 의 tense.limbs
 * st.hang = { kind: "limbs", n 나와 있는 팔 0~4, at 가장 늦게 나온 때, dim 등이 나감, let 손을 놓친 때, soft }
 * PIC 은 scripts/elevator/limbs.py 가 찍음: [그림 속 x, y, 너비, 높이, 문 안쪽 왼쪽 위에서 잰 x, y](점). 402 x 874 화면이 1:1, 다른 화면은 복도 그림이 줄어든 만큼 줄임
 */
window.EV = window.EV || {};
EV.limbs = (function () {
  const PIC = {"1": [[0, 0, 52, 22, 0, 190], [52, 0, 52, 22, 0, 190], [104, 0, 52, 23, 0, 190], [156, 0, 52, 23, 0, 190]], "2": [[208, 0, 41, 37, 0, 138], [249, 0, 41, 37, 0, 138], [290, 0, 41, 37, 0, 138], [331, 0, 41, 37, 0, 138]], "3": [[372, 0, 41, 42, 2, 271], [413, 0, 41, 42, 2, 271], [454, 0, 41, 42, 2, 271], [0, 42, 41, 42, 2, 271]], "4": [[41, 42, 170, 87, 4, 222], [211, 42, 170, 87, 4, 222], [0, 129, 170, 87, 4, 222], [170, 129, 170, 87, 4, 222]], "hand": [[340, 129, 12, 29, 174, 240], [352, 129, 12, 29, 174, 240], [364, 129, 12, 30, 174, 239], [376, 129, 12, 30, 174, 239]]};
  const HOLE = [[-1, 134], [15, 146], [15, 283.5], [-1, 301]], TOP0 = 542, BOT = 542, MID = 86.5, EDGE = 87.5, ROOT = [1, 239];          // 문 구멍 · 그 화면의 문 높이 · 문 아래 끝 y · 문 가운데 x · 손이 쥔 문틀까지 · 긴 팔의 뿌리(점)
  const st = EV.stage.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; let I = null, spot = [.92, 3];          // spot: 문틀을 쥔 손의 자리(문 너비 반에 대한 비율)
  const looks = () => new Promise((ok) => { const i = new Image(); i.onload = () => { I = i; ok(); }; i.onerror = () => ok(); i.src = "img/hang/limbs.webp?v=1"; });
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; };
  /** 조각 하나를 s 배로(1 이면 그대로) 만들어 올리고 이름을 돌려줌. shade 는 그 모양의 검은 그림자 */
  function tex(b, k, f, s, shade) {
    const p = PIC[k][f], n = "lb" + k + f + (shade ? "s" : "") + Math.round(s * 1000), w = Math.max(1, Math.round(p[2] * s)), h = Math.max(1, Math.round(p[3] * s));
    if (!b.has(n)) b.tex(n, mk(w, h, (g) => { g.imageSmoothingEnabled = s !== 1; g.imageSmoothingQuality = "high"; g.drawImage(I, p[0], p[1], p[2], p[3], 0, 0, w, h); if (shade) { g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(0 0 0/.88)"; g.fillRect(0, 0, w, h); } })); return [n, w, h];
  }
  const plain = (b, a) => { if (a <= 0) return; if (!b.has("lb-n")) b.tex("lb-n", mk(1, 1, (g) => g.fillRect(0, 0, 1, 1))); b.pic("lb-n", -b.hw, 0, b.hw * 2, b.top, 1, a); };
  const scale = (b) => { const s = b.top / TOP0; return Math.abs(s - 1) < .012 ? 1 : s; };
  /** 손가락이 들린 정도 0~3: 잠깐 가만히 있다가 천천히 들렸다 내려옴 */
  const lift = (t, h, i) => { const [w, d] = h.n === 1 ? [.36, 1.5] : h.n === 4 ? [.48, 1.7] : [.12, 1.3], e = t - h.at - w; return i !== h.n || e < 0 || h.soft ? 0 : Math.round(1.5 - 1.5 * Math.cos(e / d * 6.283)); };
  const lit = (h) => (h.dim ? .1 : Math.max(.5, Math.min(1, .55 + .9 * st.light[0])));
  /** 긴 팔의 크기와 자리: 뿌리는 옆문 구멍에, 손은 오른쪽 문틀에(문이 닫히면 문짝 끝에 밀려 옴). 놓치면 틈 안으로 빠짐 */
  function long(b, t, h) {
    const s = scale(b), rx = (ROOT[0] - MID) * s, k0 = (b.hw - 92 + EDGE - rx) / (EDGE + MID - ROOT[0]), k = Math.abs(k0 - 1) < .012 ? 1 : k0, z = (BOT - ROOT[1]) * s, slip = h.let == null ? 0 : ss((t - h.let) / .1), dx = b.hw - 92 + EDGE - EDGE * k - (b.hw - b.o) - 26 * slip + (h.kx || 0); spot = [(b.o - 7) / b.hw, (z - (254 - ROOT[1]) * k) / b.hw];
    return { k, x: (p) => Math.round((p[4] - MID) * k + dx), z: (p) => Math.round(z - (p[5] + p[3] - ROOT[1]) * k) };
  }
  /** 문밖: 새까만 옆문과 팔들. 문 안쪽으로 자름 */
  function back(t, b) {
    const h = st.hang; if (!I || !h.n) return; const s = scale(b), k = lit(h), hn = "lbh" + Math.round(s * 1000);
    plain(b, h.dim ? 0 : [0, .08, .14, .2][h.n - 1]);
    if (!b.has(hn)) b.tex(hn, mk(Math.ceil(17 * s), Math.ceil(170 * s), (g) => { g.scale(s, s); g.beginPath(); HOLE.forEach(([x, y]) => g.lineTo(x + 1, y - 133)); g.fill(); }));
    b.pic(hn, Math.round((-1 - MID) * s), Math.round((BOT - 303) * s), Math.ceil(17 * s), Math.ceil(170 * s), 0);
    for (const i of [2, 1, 3]) if (h.n >= i) { const f = lift(t, h, i), p = PIC[i][f], [n, w, hh] = tex(b, i, f, s); b.pic(n, Math.round((p[4] - MID) * s), Math.round((BOT - p[5] - p[3]) * s), w, hh, k); }
    if (h.n < 4) return; const L = long(b, t, h), f = lift(t, h, 4), p = PIC[4][f], [n, w, hh] = tex(b, 4, f, L.k), x = L.x(p), c = Math.max(0, -b.hw - x); if (c < w) b.pic(n, x + c, L.z(p), w - c, hh, k, 1, c / w, 1);
  }
  /** 문틀(또는 닫히던 문짝) 앞으로 나온 손가락과 그 그림자 */
  function hands(t, b) {
    const h = st.hang; if (!I || h.n < 4 || h.let != null && t - h.let > .1) return; const L = long(b, t, h), f = lift(t, h, 4), p = PIC.hand[f], x = L.x(p), z = L.z(p), k = h.dim ? .1 : Math.max(.5, Math.min(1, b.k)), [m, w, hh] = tex(b, "hand", f, L.k, true), [n] = tex(b, "hand", f, L.k), e = Math.round(b.o) - (b.hw - Math.round(b.hw - 92 + EDGE)), c = Math.max(0, e - x);
    if (c >= w) return; const cs = Math.max(0, e - x + 1); if (cs < w) b.pic(m, x - 1 + cs, z - 2, w - cs, hh, 1, 1, cs / w, 1); b.pic(n, x + c, z, w - c, hh, k, 1, c / w, 1);          // 틈보다 안쪽은 문밖이라 안 그림
  }
  /** 두드릴 자리(손자국 신호): 문틀을 쥔 손의 손목과 팔뚝(손은 가리지 않게). game.js 의 toScreen 에 넣을 값, HW 는 stage.js 의 문 너비 반 */
  const at = (HW) => [[spot[0] - .24, (spot[1] - .1) * HW], [spot[0] - .5, (spot[1] - .22) * HW]];
  return { looks, back, hands, at };
})();
