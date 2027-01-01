/**
 * 심야 승강기 — 서지 않고 지나가는 층(화면팀 3). 콜린스 「멈추지말고 지나가는층도 만들어줘. 지나갈때 창문쪽에 사람같은게 서있으면 또 무서워. 창문엘베에는 그런 불안감이 있거든」 2026-12-31
 * 내려가므로 다음 층은 창 아래에서 천장부터 올라옴. 대부분은 빈 복도. 소리는 따로 내지 않음
 * 서 있다가 지나가기만 하던 외투 · 긴 생머리 · 기는 주민은 뺌(콜린스 2027-01-01 「내려갈 때 뜨는 귀신들 다시 만들어. 전혀 안 무섭고 연출이 별로다」). 여러 층을 내려갈 때의 귀신은 js/haunt.js
 * float 머리 없는 몸(콜린스 「목잘린 시체가 날라다니는 것도 있고」): 층과 벽은 지나가는데 창밖에 그대로 떠 있음. 창 위에서 발끝부터 내려오고, 목이 비어 있는 것은 마지막에 보임. 잠깐 떠 있다가 위로 올라가 사라짐. 덮치지 않음
 *   drift 같은 몸이 복도 저 끝을 바닥에서 뜬 채 천천히 가로지름. 그림은 img/who/pass-float.webp(칸 300x640, 굽는 법 window/passby/src/float.py)
 */
window.EV = window.EV || {};
EV.passby = (function () {
  const T = EV.stage, E = 1.9;
  const LOOK = {          // light 그 층의 등(가까운 등 → 먼 등)
    empty: { light: [0, .3, .5, .7, .8, .9] },
    red: { light: [0, 0, 0, 0, 0, 0] },          // 붉은 비상등만 켜진 층, 까만 윤곽들이 이쪽을 보고 서 있음(js/red.js)
    float: { light: [0, .16, .4, .7, .9, .9] },
    drift: { light: [0, .1, .3, 1, 1.6, 1.5] },
  };
  let map = {}, side = 1;
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; }, load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=7`; });
  async function looks() {
    body = await load("pass-float"); const w = body.width, h = body.height, H = Math.round(h * 1.3); EV.RIG["pb-drift"] = { w: w * 1.3 / H, c: .5, neck: 1.2 }; T.put("w:pb-drift", mk(Math.round(w * 1.3), H, (g) => { g.translate(w * .65, h * .5); g.rotate(-.16); g.drawImage(body, -w / 2, -h / 2); }));          // 아래쪽 빈 자리만큼 바닥에서 떠 있음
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
  const drift = (d) => [{ who: "pb-drift", rig: "pb-drift", h: 2.2, x: side * (.33 + .2 * d) * (E + 5) / E, y: 5, step: 0, rv: 1, noLit: true, plain: true, glow: .8 }];
  /** 판을 시작할 때. stops [층...] 멈추는 층(출발 층부터 1층까지), busy(i) i 번째로 가는 길에 다른 창문 연출이 있으면 true. 머리 없는 몸은 한 판에 한 번(판마다 float · drift 번갈아) */
  function plan(stops, busy, first, soft) {
    side = Math.random() < .5 ? -1 : 1; map = {}; if (first) Object.assign(map, EV.EASY.passby); else if (!soft) {
      const way = []; for (let i = 2; i < stops.length; i++) if (!busy(i) && EV.fx.count(stops[i - 1], stops[i]) > 1) way.push(EV.fx.label(stops[i - 1], 1));
      if (way.length > 1) { const f = EV.store.getItem("ev.float") === "float" ? "drift" : "float"; EV.store.setItem("ev.float", f); map[way[Math.random() * way.length | 0]] = f; }
    }
    /* 붉은 층은 언제나 하나: 비워 둔 층에. 없으면 넘어감 */
    if (!first && EV.red) { const all = []; for (let i = 1; i < stops.length; i++) if (!busy(i)) for (let k = 1; k < EV.fx.count(stops[i - 1], stops[i]); k++) all.push(EV.fx.label(stops[i - 1], k)); const c = all.filter((n) => !map[n]); if (c.length) map[c[Math.random() * c.length | 0]] = "red"; }
    return map;
  }
  /** 그 층의 장면: fx.js 가 st.pass[j] 에 넣음 */
  function floor(n, d) {
    const k = map[n] || "empty", L = LOOK[k]; if (k === "red") { const r = EV.red.pass(); return { red: r, light: r.light, figs: EV.red.crowd() }; } return { light: L.light, figs: k === "drift" ? drift(d) : [] };
  }
  const any = (from, n) => { for (let j = 1; j < n; j++) if ((map[EV.fx.label(from, j)] || "empty") !== "empty") return true; return false; };
  return { looks, plan, floor, any, tick, time, FLOAT, LOOK, get map() { return map; } };
})();
