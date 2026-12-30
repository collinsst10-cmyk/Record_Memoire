/**
 * 심야 승강기 — 문틈에 끼인 손가락(화면팀 6, 콜린스 2026-12-31 「셋 다 넣자」)
 * 괴물을 두고 맞게 닫을 때 가끔: 닫히는 문틈으로 손가락 넷이 들어와 문을 잡음 → 문이 잠깐 걸려 버팀 → 쾅 닫히며 셋은 빠지고 하나가 떨어짐 → 그 판 동안 문턱에 남아 가끔 까딱임
 *   arm(clock)          닫기 시작할 때 부름(이번에 끼임)     hold(d, clock) 문이 닫히는 값을 받아 걸리는 동안 붙잡아 둠
 *   begin()             새 판(떨어진 손가락도 치움)          draw(t, api)   stage 가 부름
 * 시민에게는 쓰지 않음. 「덜 놀라게」면 부르지 않음
 */
window.EV = window.EV || {};
EV.finger = (function () {
  const JAM = .045, WAIT = .62, SNAP = .07, LIE = 5;                       // 걸리는 틈 · 버티는 초 · 마저 닫히는 초 · 한 판에 남는 수
  const SKIN = { h: "#a3a68f", m: "#7e8370", d: "#565c4f", e: "#1c211d" }, C = 60;
  let grab = null, on = null, down = [], cb = {}, cache = {};
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /** 손가락 하나를 점으로. rot 전체 방향 · a b 마디가 굽은 각 · cut 잘린 끝. 밑동이 (cx, cy) */
  function bone(p, cx, cy, rot, a, b, L, cut, k = 1) {
    /* 마디가 하나 더 많음: 사람 손이 아님 */ const seg = [[L * .3, rot, 3.3], [L * .27, rot + a, 3], [L * .23, rot + a + b * .6, 2.8], [L * .2, rot + a + b * 1.3, 2.5]], pt = [[cx, cy]]; for (const [l, r] of seg) { const [x, y] = pt[pt.length - 1]; pt.push([x + Math.cos(r) * l, y + Math.sin(r) * l]); }
    const hit = (x, y) => { let v = 9, s = 0, f = 0; seg.forEach(([l, r, q], i) => { const [x0, y0] = pt[i], [x1, y1] = pt[i + 1], dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t) / (q * k + (Math.abs(t - 1) < .16 && i < 3 ? .42 : 0)); if (d < v) { v = d; s = i; f = t; } }); return [v, s, f]; };
    const n = Math.ceil(L + 5); for (let y = Math.floor(cy - n); y <= cy + n; y++) for (let x = Math.floor(cx - n); x <= cx + n; x++) {
      const [v, s, f] = hit(x, y); if (v > 1.42) continue; if (v > 1) { p(x, y, SKIN.e); continue; }
      const up = hit(x, y - 1.6)[0] > .95, lo = hit(x, y + 1.4)[0] > .95, fold = s < 3 && f > .93; let c = up ? SKIN.h : lo || fold ? SKIN.d : SKIN.m;
      if (s === 3 && f > .45 && f < .98 && v < .62 && !lo) c = f > .8 ? "#2a2620" : "#4a4336";                                // 때 낀 긴 손톱
      if (cut && s === 0 && f < .2) c = f < .07 ? (v < .4 ? "#b9ac92" : "#3a0809") : v < .55 ? "#6b1110" : "#470b0b";        // 잘린 끝: 뼈와 마른 피
      p(x, y, c);
    }
  }
  const make = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); f((x, y, q) => { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), 1, 1); }, g); return c; };
  /** 떨어진 손가락 한 자세(각도를 끊어 두고 다시 씀) */
  function pose(api, rot, a, b, L) {
    const q = Math.round(rot * 10), i = Math.round(a * 6), j = Math.round(b * 6), n = `fd${L}_${q}_${i}_${j}`; if (!cache[n] || !api.has(n)) { cache[n] = 1; api.tex(n, make(C, C, (p) => { const r = q / 10; bone(p, C / 2 - Math.cos(r) * L * .42, C / 2 - Math.sin(r) * L * .42, r, i / 6, j / 6, L, true); })); } return n;
  }
  function arm(t) { on = t ? { t, at: 0, off: 0 } : null; }          // 0 이면 이번에는 안 끼임
  /** 문을 움켜쥔 두 손(game.js 의 버티기). v 0~1 얼마나 뻗었는지, null 이면 놓음 */
  const grip = (v) => { grab = v; };
  /** 문틀 옆에 먼저 걸리는 손끝(튀어나오기 전의 단서). v 0~1 · s 1 오른쪽 · -1 왼쪽 */
  let edge = null; const peep = (v, s) => { edge = v ? [v, s] : null; };
  /** 놓치면서 손가락 하나가 떨어짐 */
  function fall(t) { down.push({ t, x: Math.random() < .5 ? -1 : 1, r: Math.random() * 6.3, n: Math.random() * 99, land: 0 }); if (down.length > LIE) down.shift(); }
  function hold(d, t) {
    if (!on || on.off) return d; if (!on.at) { if (d > JAM) return d; on.at = t; cb.jam && cb.jam(); }
    const e = t - on.at; if (e < WAIT) return JAM * (1 + (e > .12 && e < .5 ? .28 * Math.sin(e * 46) : 0)); const v = JAM * (1 - (e - WAIT) / SNAP); if (v > .001) return v;
    on.off = t; down.push({ t, x: Math.random() < .5 ? -1 : 1, r: Math.random() * 6.3, n: Math.random() * 99, land: 0 }); if (down.length > LIE) down.shift(); cb.snap && cb.snap(); return 0;
  }
  /**
   * api: {u 1m 의 점 수, o 문이 벌어진 점 수, sill 문턱에 놓일 높이(점, 문 아래 끝에서 위로 +), pic(이름, x, y, w, h, 밝기, 투명) x 는 가운데에서 · y 는 문 아래 끝에서 위로 잰 점(왼쪽 아래 모서리), tex, has}
   */
  function draw(t, api) {
    const { u, o } = api, L = Math.max(20, Math.min(28, Math.round(u * .125)));
    if (on && !(on.off && t - on.off > .3)) {                               // 문틈에서 왼쪽 문짝 앞면으로 감아쥔 손가락 넷
      const e = on.at ? t - on.at : 0, near = ss((.42 - api.door) / .3), out = on.off ? 1 - ss((t - on.off) / .12) : 1, grow = near * out;
      if (grow > .02) {
        const f = on.at && !on.off ? Math.round(t * 14) % 3 : 0, n = "fg" + Math.round(grow * 6) + f; if (!api.has(n)) api.tex(n, make(40, 60, (p) => { [[9, 0], [21, 1], [33, .6], [45, -1]].forEach(([y, k], i) => { const l = [23, 29, 28, 22][i] * Math.round(grow * 6) / 6, w = ((f + i) % 3 - 1) * .12; bone(p, 40, y + k, Math.PI + .06 * (i - 1.5) + w * .4, -.2 - w, -.22 + w, l, false, 1); }); }));
        api.pic(n, -o - 39, Math.round(u * 1), 40, 60, 1, 1);
      }
    }
    if (edge) { const [v, s] = edge, q = Math.max(1, Math.round(ss(v) * 6)), n = "fg" + q + "0"; if (!api.has(n)) api.tex(n, make(40, 60, (p) => { [[9, 0], [21, 1], [33, .6], [45, -1]].forEach(([y, k], i) => bone(p, 40, y + k, Math.PI + .06 * (i - 1.5) - .048 * ((i % 3) - 1), -.2, -.22, [23, 29, 28, 22][i] * q / 6, false, 1)); })); if (s > 0) api.pic(n, api.hw - 40, Math.round(u * 1.25), 40, 60, 1, 1); else api.pic(n, -api.hw + 40, Math.round(u * 1.25), -40, 60, 1, 1); }          // 문틀을 감아쥔 손끝
    if (grab != null) for (const s of [-1, 1]) {                            // 두 짝을 양손으로 벌림. 오른손은 조금 낮게
      const q = Math.round(ss(grab) * 6), f = Math.round(t * 11 + s) % 3, n = "fg" + q + f; if (q < 1) continue;
      if (!api.has(n)) api.tex(n, make(40, 60, (p) => { [[9, 0], [21, 1], [33, .6], [45, -1]].forEach(([y, k], i) => { const l = [23, 29, 28, 22][i] * q / 6, w = ((f + i) % 3 - 1) * .12; bone(p, 40, y + k, Math.PI + .06 * (i - 1.5) + w * .4, -.2 - w, -.22 + w, l, false, 1); }); }));
      const K = Math.max(1, Math.round(api.hw * .4 / 40 * 2) / 2), w = Math.round(40 * K), h = Math.round(60 * K); if (s < 0) api.pic(n, -o - w + 1, Math.round(u * 1.1), w, h, 1.15, 1); else api.pic(n, o + w - 1, Math.round(u * .97), -w, h, 1.15, 1);
    }
    for (const f of down) {
      const e = t - f.t, H = u * 1.2, g = u * 5.2, T = Math.sqrt(2 * (H - api.sill) / g); let y, r, a = -.35, b = -.45; const X = Math.round(f.x * (api.hw - L * .8) * ss(e / (T + .5)));
      const flat = f.x > 0 ? .06 : Math.PI - .06;                       // 놓인 방향
      if (e < T) { y = H - g * e * e / 2; r = f.r + e * 9; } else { const v = e - T, b1 = .26, b2 = .14; if (!f.land) { f.land = 1; cb.land && cb.land(); } y = api.sill + (v < b1 ? 34 * v * (b1 - v) * u / 100 * 4 : v < b1 + b2 ? 26 * (v - b1) * (b1 + b2 - v) * u / 100 * 4 : 0); const end = f.r + T * 9; r = end + (flat + Math.PI * 2 * Math.ceil((end - flat) / 6.283) - end) * ss(v / (b1 + b2)); }
      const rest = e - T - .4; if (rest > 0) {                              // 까딱: 내려앉고 1초 뒤 한 번, 그 뒤로 5~9초마다 한두 번
        const P = 5 + f.n % 4, k = rest < P ? rest - 1 : (rest % P) - .4, tw = k > 0 && k < .9 ? Math.sin(k / .45 * Math.PI) ** 2 * (k < .45 ? 1 : rest < P || f.n % 3 < 1 ? .7 : 0) : 0, s = flat < 1 ? -1 : 1; a = s * (.3 + .55 * tw); b = s * (.4 + .75 * tw);
        if (!api.has("fpud")) api.tex("fpud", make(26, 7, (p) => { for (let y = 0; y < 7; y++) for (let x = 0; x < 26; x++) { const q = Math.hypot((x - 13) / 12, (y - 3.5) / 3.2) + Math.sin(x * 1.9) * .13; if (q < 1) p(x, y, q > .75 ? "#240406" : x % 7 < 2 && y === 2 ? "#6e1411" : "#430809"); } })); const w = Math.round(26 * Math.min(1, .3 + rest / 6)); api.pic("fpud", X + (flat < 1 ? -L * .5 : L * .5) - w / 2 | 0, Math.round(y) - 5, w, 5, 1, .9);
      }
      api.pic(pose(api, r, a, b, L), X - C / 2, Math.round(y) - C / 2, C, C, 1, 1);
    }
  }
  return { arm, hold, grip, peep, fall, draw, begin() { on = grab = null; down = []; }, on(o) { cb = o; }, get snapped() { return !!(on && on.off); }, get busy() { return !!(on && !(on.off)); }, get count() { return down.length; } };
})();
