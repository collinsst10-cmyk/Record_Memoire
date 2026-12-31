/**
 * 심야 승강기 — 서지 않고 지나가는 층(화면팀 3). 콜린스 「멈추지말고 지나가는층도 만들어줘. 지나갈때 창문쪽에 사람같은게 서있으면 또 무서워. 창문엘베에는 그런 불안감이 있거든」 2026-12-31
 * 내려가므로 다음 층은 창 아래에서 천장부터 올라오고, 사람은 머리부터 보이다가 발이 마지막으로 위로 사라짐. 대부분은 빈 복도. 소리는 따로 내지 않음
 *  far 복도 끝의 윤곽 · mid 복도 가운데 · near 창 바로 앞 · glass 유리에 붙음 · gone 아무도 없고 등이 꺼져 있음
 * 지나가는 층을 내려갈수록 같은 사람이 조금씩 가까워짐. 첫 판은 data.js 의 EASY.passby(층: 장면), 두 번째 판부터는 plan() 이 고름. 한 층에 약 1초
 * hair 긴 생머리 여자: 창 앞에 가만히 서서 고개만 내려가는 우리를 따라 기움. 눈높이가 같아지는 순간 감은 눈을 뜸 · crawl 끊기며 기는 주민: 멈췄다가 다음 자리에 그냥 있음(사이를 채우지 않음), 유리 앞까지 왔을 때 층이 지나가 버림(콜린스 「여자 긴생머리 귀신도 추가하고 주온 같은 귀신도 추가해」)
 *   두 그림은 img/who/pass-hair.webp(몸 | 다 덮인 머리 | 감은 눈 | 뜬 눈, 칸 240x640) · pass-crawl.webp(기는 | 코앞). 굽는 법은 공유 폴더 window/passby/src/bake.py. 같은 칸으로 바꿔 끼우면 코드는 그대로
 * float 머리 없는 몸(콜린스 「목잘린 시체가 날라다니는 것도 있고」): 층과 벽은 지나가는데 창밖에 그대로 떠 있음. 창 위에서 발끝부터 내려오고, 목이 비어 있는 것은 마지막에 보임. 잠깐 떠 있다가 위로 올라가 사라짐. 덮치지 않음
 *   drift 같은 몸이 복도 저 끝을 바닥에서 뜬 채 천천히 가로지름. 그림은 img/who/pass-float.webp(칸 300x640, 굽는 법 window/passby/src/float.py)
 * 그림: face 검은 외투 주민(coat). 바꿀 때 CAST 의 이름과 얼굴 자리만 고침(자리 재는 법은 mutter.js 의 FACE). 얼굴은 brush() 가 사진 같지 않게 칠한 면으로 뭉치고 어둠에 묻음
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
    red: { light: [0, 0, 0, 0, 0, 0] },          // 붉은 비상등만 켜진 층, 까만 윤곽들이 이쪽을 보고 서 있음(js/red.js)
    hair: { light: [0, .1, .4, .8, 1.1, 1] },
    crawl: { light: [.12, .3, .5, .8, 1, .9] },
    float: { light: [0, .16, .4, .7, .9, .9] },
    drift: { light: [0, .1, .3, 1, 1.6, 1.5] },
  };
  let map = {}, side = 1;
  const who = "face";
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; }, load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=7`; });
  const RIM = [.1, .8];          // 얼굴 밝기 [묻힌 곳, 턱선 · 뺨 끝]
  /** 얼굴을 붓으로 칠한 면처럼: 둘레 네 조각 가운데 가장 고른 조각의 색으로 바꾸고(윤곽은 남고 잔 살결은 사라짐) 이목구비를 어둠에 묻음 */
  function brush(c, F, side) {
    const w = c.width, h = c.height, g = c.getContext("2d", { willReadFrequently: true }), cx = F.mouth[1] * h, X = Math.max(0, Math.floor(cx - h * .075)), Y = Math.floor(h * .02), w1 = Math.min(w - X, Math.ceil(h * .15)), h1 = Math.ceil(h * .19), im = g.getImageData(X, Y, w1, h1), d = im.data, R = Math.max(2, Math.round(h * .0052));
    for (let n = 0; n < 2; n++) {
      const s = d.slice(), L = new Float32Array(w1 * h1); for (let i = 0; i < L.length; i++) L[i] = .32 * s[i * 4] + .58 * s[i * 4 + 1] + .1 * s[i * 4 + 2];
      for (let y = R; y < h1 - R; y++) for (let x = R; x < w1 - R; x++) {
        const o = (y * w1 + x) * 4; if (s[o + 3] < 250) continue; let best = 1e9, a, b, e;
        for (let q = 0; q < 4; q++) { const x0 = q & 1 ? x : x - R, y0 = q & 2 ? y : y - R; let m = 0, v = 0, r = 0, gg = 0, bb = 0; for (let j = y0; j <= y0 + R; j++) for (let i = x0; i <= x0 + R; i++) { const k = j * w1 + i; m += L[k]; v += L[k] * L[k]; r += s[k * 4]; gg += s[k * 4 + 1]; bb += s[k * 4 + 2]; } const N = (R + 1) ** 2; v = v / N - (m / N) ** 2; if (v < best) { best = v; a = r / N; b = gg / N; e = bb / N; } }
        d[o] += (a - d[o]) * .8; d[o + 1] += (b - d[o + 1]) * .8; d[o + 2] += (e - d[o + 2]) * .8;
      }
    }
    /* 이목구비는 어둠에 묻고, 아래에서 스친 빛처럼 한쪽 턱선과 뺨 끝만 남김(코디네이터: 표정이 안 보이는 쪽이 더 무섭다) */
    const ey = F.eye[0] * h, ch = F.chin * h, ss = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
    for (let y = 0; y < h1; y++) for (let x = 0; x < w1; x++) {
      const o = (y * w1 + x) * 4, ax = (x + X - cx) / (h * .034), ay = (y + Y - ey) / (ch - ey), r = Math.hypot(ax, (ay - .2) / .8), rim = ss((r - .5) / .45) * ss((ay - .22) / .45) * (.16 + .84 * ss((side * ax + .55) / 1.1)), l = .32 * d[o] + .58 * d[o + 1] + .1 * d[o + 2];
      const face = Math.min(1, ss((1.25 - Math.abs(ax)) / .3)) * ss((ay + .9) / .8), under = ss((ay - 1.02) / .1), K = 1 - face * (1 - (RIM[0] + (RIM[1] - RIM[0]) * rim * (1 - under))), t = l * K > 46 ? 46 / (l * K) : 1; for (let k = 0; k < 3; k++) d[o + k] = (l + (d[o + k] - l) * .6) * K * t;
    }
    g.putImageData(im, X, Y); return c;
  }
  async function looks() {
    for (const k in CAST) { const c = CAST[k], I = await load(c.img); EV.RIG["pb-" + k] = EV.RIG[c.rig]; for (const s of [1, -1]) T.put("w:pb-" + k + (s < 0 ? "-l" : ""), brush(EV.mutter.paint(I, c.F, 0, c.dark, s), c.F, s)); }
    EV.RIG["pb-face-l"] = EV.RIG["pb-face"]; await ghosts();
  }
  /* 긴 생머리: 고개가 기우는 단계(TILT 라디안), 몇 번째 단계부터 눈을 뜨는지. d 는 그 층이 눈높이에서 벗어난 만큼(층). - 는 아직 아래, + 는 위로 지나감 */
  const HN = 12, HT = .34, WAKE = 4, HAIR = { h: 1.7, y: .3, loom: .42, glow: 1.5, from: -.1, to: .42 };
  /* 기는 주민: [d 이 값부터, 문에서 거리(m), 그림]. 간격이 고르지 않아야 함 */
  const JERK = [[-9, 3.7, 0], [-.2, 3.1, 1], [-.14, 2.6, 0], [-.02, 2.05, 1], [.02, 1.5, 0], [.05, 1.05, 1], [.17, .3, 2]];
  async function ghosts() {
    body = await load("pass-float"); { const w = body.width, h = body.height, H = Math.round(h * 1.3); EV.RIG["pb-drift"] = { w: w * 1.3 / H, c: .5, neck: 1.2 }; T.put("w:pb-drift", mk(Math.round(w * 1.3), H, (g) => { g.translate(w * .65, h * .5); g.rotate(-.16); g.drawImage(body, -w / 2, -h / 2); })); }          // 아래쪽 빈 자리만큼 바닥에서 떠 있음
    const I = await load("pass-hair"), w = I.width / 4, h = I.height, nk = h * .165, ss = (v) => v * v * (3 - 2 * v);
    for (let i = 0; i < HN; i++) { const q = ss(i / (HN - 1)); EV.RIG["pb-hair" + i] = { w: w / h, c: .5, neck: 1.2 }; T.put("w:pb-hair" + i, mk(w, h, (g) => { g.drawImage(I, 0, 0, w, h, 0, 0, w, h); const sx = w * (i < WAKE ? 2 : 3), dn = Math.round(q * h * .014); for (let y = 0; y < h - dn; y++) g.drawImage(I, sx, y, w, 1, Math.round(-HT * q * Math.max(0, nk - y) + 3 * q * Math.sin(Math.min(1, Math.max(0, y - nk) / (h * .3)) * 3.14)), y + dn, w, 1); })); }
    const C = await load("pass-crawl"), a = 414, b = C.width - a; [["pb-crawl0", 0, 120, a, 450, 1], ["pb-crawl1", 0, 120, a, 450, -1], ["pb-crawl2", a, 0, b, 570, 1]].forEach(([n, x, y, W1, H1, s]) => { EV.RIG[n] = { w: W1 / H1, c: .5, neck: 1.2 }; T.put("w:" + n, mk(W1, H1, (g) => { if (s < 0) { g.translate(W1, 0); g.scale(-1, 1); } g.drawImage(C, x, y, W1, H1, 0, 0, W1, H1); })); });
  }
  /* 떠 있는 몸. 초: in 발끝이 창 위로 들어오는 때 · down 다 내려오는 데 · stay 떠 있는 동안 · up 올라가는 데. low 다 내려왔을 때 목이 창 위 끝에서 내려온 만큼(창 높이에 대한 비율) · sway 흔들림(그림 점) · every 한 번 흔들리는 초 */
  const FLOAT = { in: .75, down: 2.35, stay: .75, up: 1.05, low: .2, sway: 7, every: 3.6, more: 2.1, k: 1 }; let body = null, step = -1;
  /** 다리로 갈수록 늦게 따라오는 흔들림. 24단계로 나눠 달라질 때만 새로 그림 */
  function sway(t) { const n = Math.floor(t / FLOAT.every * 24) % 24; if (n === step) return; step = n; const w = body.width, h = body.height, a = n / 24 * 6.283; T.put("pbody", mk(w, h, (g) => { for (let y = 0; y < h; y += 2) { const v = y / h; g.drawImage(body, 0, y, w, 2, Math.round(FLOAT.sway * v * Math.sin(a - v * 1.5)), y, w, 2); } })); }
  const holds = (o, k) => { for (let j = 1; j < o.n; j++) if (map[EV.fx.label(o.from, j)] === k) return true; return false; };
  /** 이동하는 동안 매 장면(fx.js). u 떠난 뒤의 초 */
  function tick(o, u) {
    if (!holds(o, "float") || !body) return; const D = FLOAT, e = u - D.in, F = Math.min(1, T.KX * .72), W = EV.fx.win(), z1 = W.z1 || T.TOP * .918, z0 = W.z0 || T.TOP * .3, top = 1.4 + (z1 - 1.4) / F, H = (z1 - z0) / F, h = H * 1.08, w = h * body.width / body.height;
    if (e < 0 || e > D.down + D.stay + D.up) { T.st.glass = null; return; } sway(u);
    const ease = (v) => 1 - (1 - v) ** 1.7, full = h * .93 + H * D.low, a = e < D.down ? ease(e / D.down) : e < D.down + D.stay ? 1 : 1 - ((e - D.down - D.stay) / D.up) ** 1.9;
    T.st.glass = [{ n: "pbody", x: side * W.x, z: top - full * a - .012 * Math.sin(u * 1.7), w, h, k: D.k, a: 1 }];
  }
  /** 지나가는 층이 있는 이동의 길이(초) */
  const time = (from, n) => (any(from, n) ? 1.9 + n * 1.05 + (holds({ from, n }, "float") ? Math.max(0, FLOAT.more - (n - 2) * 1.05) : 0) : 0);
  function ghost(k, d) {
    if (k === "drift") return [{ who: "pb-drift", rig: "pb-drift", h: 2.2, x: side * (.33 + .2 * d) * (E + 5) / E, y: 5, step: 0, rv: 1, noLit: true, plain: true, glow: .8 }];
    const at = (y, l) => side * W().x * (E + y - l) / E, f = (o) => [Object.assign({ step: 0, rv: 1, noLit: true }, o, { rig: o.who })];
    if (k === "hair") { const H = HAIR, i = soft0 ? 0 : Math.round(Math.max(0, Math.min(1, (d - H.from) / (H.to - H.from))) * (HN - 1)); if (i >= WAKE) tell(k, 0); return f({ who: "pb-hair" + i, h: H.h, x: at(H.y, H.loom), y: H.y, loom: H.loom, glow: H.glow }); }
    let j = JERK[0]; for (const v of JERK) if (d >= v[0] && !(soft0 && v[2] > 1)) j = v; const [, y, n] = j; if (d > -.45) tell(k, JERK.indexOf(j)); return f({ who: "pb-crawl" + n, h: n > 1 ? 1.02 : .86, x: at(y, 0) + (n > 1 ? 0 : .05 * (n ? 1 : -1)), y, plain: true, glow: 1.15, rv: Math.min(1, 1.25 - y * .16) });
  }
  let soft0 = false, told = "";
  /** 소리(음향팀): A.passby("hair", 0) 눈을 뜨는 순간 한 번 · A.passby("crawl", 0~6) 다음 자리로 옮겨 간 순간마다(0 처음 보일 때, 6 유리 앞에서 고개를 든 때) */
  const tell = (k, n) => { const A = EV.sound; if (told === k + n) return; told = k + n; if (A && A.passby) A.passby(k, n); };
  /** 판을 시작할 때. stops [층...] 멈추는 층(출발 층부터 1층까지), busy(i) i 번째로 가는 길에 다른 창문 연출이 있으면 true
      두 층을 이어 지나가는 길에서 같은 사람이 바로 다음 층에 더 가까이 서 있음. 한 층짜리 길은 대부분 비어 있고, 가까이 본 다음 길은 등이 꺼진 빈 층일 때도 있음 */
  function plan(stops, busy, first, soft, low) {
    soft0 = !!soft; told = "";
    side = Math.random() < .5 ? -1 : 1; map = {}; if (first) Object.assign(map, EV.EASY.passby); else {
      const way = []; for (let i = 1; i < stops.length; i++) { const a = []; if (!busy(i)) for (let k = 1; k < EV.fx.count(stops[i - 1], stops[i]); k++) a.push(EV.fx.label(stops[i - 1], k)); if (a.length) way.push(a); }
      const two = way.filter((a) => a.length > 1), one = way.filter((a) => a.length < 2), put = (a, ...k) => a.forEach((n, i) => { map[n] = k[i]; }), last = two[two.length - 1];
      const late = Math.random() < .5; if (two.length > 1) put(two[0], ...(late ? ["empty", "far"] : ["far", "mid"])); if (last) put(last, late ? "mid" : "near", "glass");
      const rest = one.filter((a) => a[0] !== (way[0] || [])[0]); if (last) { const after = rest.find((a) => a[0] < last[0]); if (after && Math.random() < .6) put(after, "gone"); } else rest.slice(-3).forEach((a, i) => put(a, ["far", "mid", "near"][i]));
      /* 남은 한 층짜리 길에 머리 없는 몸(판마다 float · drift 번갈아), 긴 생머리, 기는 주민을 하나씩. 한 길은 비워 둠. 자리가 모자라면 번갈아. low 이 판에 낮게 달려오는 주민(31)이 있으면 기는 주민은 뺌 */
      const free = rest.filter((a) => !map[a[0]]).map((a) => [Math.random(), a]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), G = Math.random() < .5 ? ["hair", "crawl"] : ["crawl", "hair"]; if (!soft && free.length > 1) { const f = EV.store.getItem("ev.float") === "float" ? "drift" : "float"; EV.store.setItem("ev.float", f); G.unshift(f); } G.filter((k) => !(low && k === "crawl")).slice(0, Math.max(1, free.length - 1)).forEach((k, i) => { if (free[i]) put(free[i], k); });
    }
    /* 붉은 층은 언제나 하나: 비워 둔 층에. 없으면 등이 꺼진 층 · 윤곽만 있는 층 대신 */
    if (!first && EV.red) { const all = []; for (let i = 1; i < stops.length; i++) if (!busy(i)) for (let k = 1; k < EV.fx.count(stops[i - 1], stops[i]); k++) all.push(EV.fx.label(stops[i - 1], k)); const c = [(n) => !map[n] || map[n] === "empty", (n) => /^(gone|far)$/.test(map[n])].map((f) => all.filter(f)).find((a) => a.length); if (c) map[c[Math.random() * c.length | 0]] = "red"; }
    if (soft) for (const n in map) if (map[n] === "glass" || map[n] === "near") map[n] = "mid"; return map;
  }
  /** 그 층의 장면: fx.js 가 st.pass[j] 에 넣음 */
  function floor(n, d) {
    const k = map[n] || "empty", L = LOOK[k], C = CAST[who]; if (k === "red") { const r = EV.red.pass(); return { red: r, light: r.light, figs: EV.red.crowd() }; } if (k === "hair" || k === "crawl" || k === "drift") return { light: L.light, figs: ghost(k, d) }; if (L.y == null) return { light: L.light, figs: [] };
    const x = side * W().x * (E + L.y - (L.loom || 0)) / E; return { light: L.light, figs: [{ who: "pb-" + who + (who === "face" && side < 0 ? "-l" : ""), rig: "pb-" + who, h: C.h, x: Math.max(-1.1, Math.min(1.1, x)), y: L.y, loom: L.loom || 0, step: 0, glow: L.glow, rv: 1, noLit: true }] };
  }
  const any = (from, n) => { for (let j = 1; j < n; j++) if ((map[EV.fx.label(from, j)] || "gone") !== "gone") return true; return false; };
  return { looks, plan, floor, any, tick, time, FLOAT, LOOK, CAST, get map() { return map; } };
})();
