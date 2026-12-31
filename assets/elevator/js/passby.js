/**
 * 심야 승강기 — 서지 않고 지나가는 층(화면팀 3). 콜린스 「멈추지말고 지나가는층도 만들어줘. 지나갈때 창문쪽에 사람같은게 서있으면 또 무서워. 창문엘베에는 그런 불안감이 있거든」 2026-12-31
 * 내려가므로 다음 층은 창 아래에서 천장부터 올라오고, 사람은 머리부터 보이다가 발이 마지막으로 위로 사라짐. 대부분은 빈 복도. 소리는 따로 내지 않음
 *  far 복도 끝의 윤곽 · mid 복도 가운데 · near 창 바로 앞 · glass 유리에 붙음 · gone 아무도 없고 등이 꺼져 있음
 * 지나가는 층을 내려갈수록 같은 사람이 조금씩 가까워짐. 첫 판은 data.js 의 EASY.passby(층: 장면), 두 번째 판부터는 plan() 이 고름. 한 층에 약 1초
 * 그림: face 검은 외투 주민(coat). 바꿀 때 CAST 의 이름과 얼굴 자리만 고침(자리 재는 법은 mutter.js 의 FACE). 얼굴은 brush() 가 사진 같지 않게 칠한 면으로 뭉치고 눈가를 그늘로 덮음
 */
window.EV = window.EV || {};
EV.passby = (function () {
  const T = EV.stage, W = () => EV.fx.win(), E = 1.9;
  const CAST = {
    face: { img: "coat", rig: "coat", h: 1.66, dark: .8, F: { eye: [.075, .141, .1825, .011], mouth: [.119, .162, .0116, 0], chin: .14, lit: [.75, .72] } },
  };
  /* y 문에서 거리(m) · glow 그림 밝기 · light 그 층의 등(가까운 등 → 먼 등) · x 창 가운데에서 벗어난 만큼(m) */
  const LOOK = {
    empty: { light: [0, .3, .5, .7, .8, .9] },
    far: { y: 10.5, glow: .05, light: [0, 0, .25, .5, 1.6, 1.4], x: .1 },
    mid: { y: 3.9, glow: .3, light: [0, .22, .5, .9, 1.4, 1.2] },
    near: { y: .85, glow: 1.6, light: [0, .12, .5, .9, 1.2, 1.1] },
    glass: { y: .06, loom: .62, glow: 1.6, light: [0, .06, .3, .6, .9, .9] },
    gone: { light: [0, 0, 0, 0, .12, .3] },
  };
  let map = {}, side = 1;
  const who = "face";
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; }, load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=2`; });
  /** 얼굴을 붓으로 칠한 면처럼: 둘레 네 조각 가운데 가장 고른 조각의 색으로 바꾸고(윤곽은 남고 잔 살결은 사라짐) 눈가 · 입가를 그늘로 덮음 */
  function brush(c, F) {
    const w = c.width, h = c.height, g = c.getContext("2d", { willReadFrequently: true }), cx = F.mouth[1] * h, X = Math.max(0, Math.floor(cx - h * .075)), Y = Math.floor(h * .02), w1 = Math.min(w - X, Math.ceil(h * .15)), h1 = Math.ceil(h * .19), im = g.getImageData(X, Y, w1, h1), d = im.data, R = Math.max(2, Math.round(h * .0052));
    for (let n = 0; n < 2; n++) {
      const s = d.slice(), L = new Float32Array(w1 * h1); for (let i = 0; i < L.length; i++) L[i] = .32 * s[i * 4] + .58 * s[i * 4 + 1] + .1 * s[i * 4 + 2];
      for (let y = R; y < h1 - R; y++) for (let x = R; x < w1 - R; x++) {
        const o = (y * w1 + x) * 4; if (s[o + 3] < 250) continue; let best = 1e9, a, b, e;
        for (let q = 0; q < 4; q++) { const x0 = q & 1 ? x : x - R, y0 = q & 2 ? y : y - R; let m = 0, v = 0, r = 0, gg = 0, bb = 0; for (let j = y0; j <= y0 + R; j++) for (let i = x0; i <= x0 + R; i++) { const k = j * w1 + i; m += L[k]; v += L[k] * L[k]; r += s[k * 4]; gg += s[k * 4 + 1]; bb += s[k * 4 + 2]; } const N = (R + 1) ** 2; v = v / N - (m / N) ** 2; if (v < best) { best = v; a = r / N; b = gg / N; e = bb / N; } }
        d[o] += (a - d[o]) * .8; d[o + 1] += (b - d[o + 1]) * .8; d[o + 2] += (e - d[o + 2]) * .8;
      }
    }
    const [ey, e0, e1, er] = F.eye.map((v) => v * h), my = F.mouth[0] * h;
    for (let y = 0; y < h1; y++) for (let x = 0; x < w1; x++) {
      const o = (y * w1 + x) * 4, px = x + X, py = y + Y, sock = (a) => Math.exp(-((Math.abs(px - a) / (er * 1.35)) ** 2 + (Math.abs(py - ey - er * .05) / (er * 1.2)) ** 2)), k = 1 - .95 * Math.min(1, 1.2 * Math.max(sock(e0), sock(e1))) , band = 1 - .2 * Math.exp(-(((py - ey) / (er * 1.3)) ** 2)), low = 1 - .3 * Math.exp(-(((px - cx) / (h * .02)) ** 2 + ((py - my) / (h * .006)) ** 2));
      const l = .32 * d[o] + .58 * d[o + 1] + .1 * d[o + 2], K = k * band * low * (l > 70 ? (70 + (l - 70) * .6) / l : 1); d[o] *= K * .97; d[o + 1] *= K; d[o + 2] *= K * .95;
    }
    g.putImageData(im, X, Y); return c;
  }
  async function looks() {
    for (const k in CAST) { const c = CAST[k], I = await load(c.img); EV.RIG["pb-" + k] = EV.RIG[c.rig]; for (const s of [1, -1]) T.put("w:pb-" + k + (s < 0 ? "-l" : ""), brush(EV.mutter.paint(I, c.F, 0, c.dark, s), c.F)); }
    EV.RIG["pb-face-l"] = EV.RIG["pb-face"];
  }
  /** 판을 시작할 때. stops [층...] 멈추는 층(출발 층부터 1층까지), busy(i) i 번째로 가는 길에 다른 창문 연출이 있으면 true
      두 층을 이어 지나가는 길에서 같은 사람이 바로 다음 층에 더 가까이 서 있음. 한 층짜리 길은 대부분 비어 있고, 가까이 본 다음 길은 등이 꺼진 빈 층일 때도 있음 */
  function plan(stops, busy, first, soft) {
    side = Math.random() < .5 ? -1 : 1; map = {}; if (first) Object.assign(map, EV.EASY.passby); else {
      const way = []; for (let i = 1; i < stops.length; i++) { const a = []; if (!busy(i)) for (let k = 1; k < EV.fx.count(stops[i - 1], stops[i]); k++) a.push(EV.fx.label(stops[i - 1], k)); if (a.length) way.push(a); }
      const two = way.filter((a) => a.length > 1), one = way.filter((a) => a.length < 2), put = (a, ...k) => a.forEach((n, i) => { map[n] = k[i]; }), last = two[two.length - 1];
      const late = Math.random() < .5; if (two.length > 1) put(two[0], ...(late ? ["empty", "far"] : ["far", "mid"])); if (last) put(last, late ? "mid" : "near", "glass");
      const rest = one.filter((a) => a[0] !== (way[0] || [])[0]); if (last) { const after = rest.find((a) => a[0] < last[0]); if (after && Math.random() < .6) put(after, "gone"); } else rest.slice(-3).forEach((a, i) => put(a, ["far", "mid", "near"][i]));
    }
    if (soft) for (const n in map) if (map[n] === "glass" || map[n] === "near") map[n] = "mid"; return map;
  }
  /** 그 층의 장면: fx.js 가 st.pass[j] 에 넣음 */
  function floor(n) {
    const k = map[n] || "empty", L = LOOK[k], C = CAST[who]; if (L.y == null) return { light: L.light, figs: [] };
    const x = side * W().x * (E + L.y - (L.loom || 0)) / E; return { light: L.light, figs: [{ who: "pb-" + who + (who === "face" && side < 0 ? "-l" : ""), rig: "pb-" + who, h: C.h, x: Math.max(-1.1, Math.min(1.1, x)), y: L.y, loom: L.loom || 0, step: 0, glow: L.glow, rv: 1, noLit: true }] };
  }
  const any = (from, n) => { for (let j = 1; j < n; j++) if ((map[EV.fx.label(from, j)] || "gone") !== "gone") return true; return false; };
  return { looks, plan, floor, any, LOOK, CAST, get map() { return map; } };
})();
