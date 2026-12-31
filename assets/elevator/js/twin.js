/**
 * 심야 승강기 — 똑같은 두 사람(기획팀 12, 나이트메어 전용. 콜린스 2026-12-31 「1, 2번은 나이트메어」)
 * 같은 얼굴 둘이 함께 걸어오고 하나만 진짜. 먼저 문턱을 넘는 쪽이 늘 진짜이고, 태운 순간부터 react 초 안에 닫아야 함
 *   M:twin-이름:tail  진짜가 앞. 진짜가 타면 뒤의 가짜가 멈추지 않고 변하며 들어옴
 *   M:twin-이름:ahead 가짜가 앞. 오는 도중 먼저 변하고, 진짜가 뛰어서 앞질러 탐. 변한 것을 보고 바로 닫으면 진짜를 두고 가게 됨(두고 온 사람으로 셈)
 * 변하기 전의 단서는 하나: 가짜는 고개를 옆 사람 쪽으로 기울이고 있음(진짜는 앞만 봄)
 * 층에는 언제나 ["H:이름", "M:twin-이름:tail" 또는 ":ahead"] 두 줄. 이름은 WHO 넷(변한 얼굴 그림이 있는 어른, js/back.js 의 FACE)
 * 무작위는 Math.random 만, 화면 크기는 쓰지 않음(함께 하기에서 두 휴대폰이 같음)
 */
window.EV = window.EV || {};
EV.twin = (function () {
  /* react 진짜가 탄 뒤 가짜가 문턱에 닿을 때까지(초, 첫 층 → 마지막 층) · beat 진짜가 앞일 때 변하기 시작할 때까지 한 박자 · gap 앞뒤 거리(m) · turn 앞의 가짜가 변하는 자리(m) · run 진짜가 앞질러 뛰는 빠르기(m/초) · ease 걸음이 바뀌는 데 걸리는 초 · lean 고개를 기울이는 정도와 [시작, 다 기운] 자리(m) */
  const T = { react: [1.9, 1.6], beat: .25, gap: { tail: 2, ahead: 1.3 }, turn: 3.2, run: 3.4, ease: .4, lean: [.26, 7, 5], side: .36, mid: 2.15 }, SILL = .06;
  const WHO = ["park", "hood", "mover", "jogger"], ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const react = (g) => { const [a, b] = T.react, n = (g.num || EV.EASY.floors).length - 1; return a + (b - a) * Math.min(1, (g.i || 0) / Math.max(1, n)) + (g.duo ? EV.EASY.duo.near : 0); };
  /** 두 사람의 자리. f 진짜 · b 가짜 */
  function pair(f, b, how) {
    const s = Math.random() < .5 ? -1 : 1, d = T.gap[how], front = f.y; b.twin = { how, real: f, s: -s, t: null }; b.vl = 0; b.speed = f.speed; b.far = f.far; f.x = f.tx = s * T.side; b.x = b.tx = -s * T.side;
    if (how === "tail") { b.tail = f; b.y = front + d; } else { b.y = front; f.y = f.s0 = front + d; }
  }
  /** 무리 가운데에 섞인 귀신(기획팀 13, 콜린스 2027-01-01 「그 중에 근데 귀신이나 괴물이없네」 · 「일반 시민인척하다가 괴물로 변하는건 없나?」). 층 글자 M:이름:ahead 를 맨 뒤에 적음
   *  L 귀신 뒤에서 걷는 주민들(마지막 :late 부터). 귀신이 변하기 시작하면 이들이 뛰어서 앞질러 타고, 귀신은 그 뒤 T.mid 초(난이도의 quick 배) 만에 문턱에 닿음. 고개를 기울이는 단서는 쓰지 않음(귀신마다 제 단서가 있음) */
  function among(L, b) {
    const s = Math.random() < .5 ? -1 : 1, y = L[0].y; b.twin = { how: "ahead", mid: true, real: L[L.length - 1], all: L, s: -s, t: null }; b.vl = 0; b.speed = L[0].speed; b.far = L[0].far; b.ramp = null; b.y = y; b.x = b.tx = -s * T.side;
    L.forEach((f, i) => { f.y = f.s0 = f.y + T.gap.ahead; f.x = f.tx = s * [T.side, .1][i]; f.mate = null; });
  }
  /** 가짜가 지금 자리에서 sec 초 뒤에 문턱에 닿도록: 제 걸음에서 ease 초 동안 늦춰지고 그 빠르기로 끝까지 */
  function plan(f, sec) { const w = f.twin, v0 = f.speed; w.t = 0; w.v0 = v0; w.v1 = Math.max(.3, (f.y - SILL - v0 * T.ease / 2) / (sec - T.ease / 2)); f.far = f.go = 1; f.pull = 1.5; f.tx = .06 * w.s; }
  /** 진짜 뒤를 따라 걷는 동안(tail). 발은 엇갈림 */
  function follow(f, dt, foot) {
    const b = f.tail; if (b.done === "in") { f.free = true; return; } if (!b.on || b.done) return; lean(f); f.y = b.y + T.gap.tail; f.ph = b.ph + .27; f.amp = b.amp; f.fast = b.fast; const n = Math.floor(f.ph * 2); if (n !== f.n) { f.n = n; foot(f); }
  }
  const lean = (f) => { const [k, a, b] = T.lean; f.tilt = k * f.twin.s * ss((a - f.y) / (a - b)); };
  /** 진짜가 뛰어서 앞지름. 문턱에 닿을 때까지의 초를 돌려줌 */
  function flee(r, soft) {
    r.ramp = null; r.vk = 1; r.far = r.go = 1; r.tx = (r.x < 0 ? -1 : 1) * .3; if (soft) { r.speed = 2.6; return (r.y - SILL) / 2.45; }
    r.jog = true; r.pt = 0; r.path = WALK.path({ mode: "through", from: r.y, to: -1.36, speed: T.run }); let t = 0; while (t < 6 && r.path(t).y > SILL) t += 1 / 60; return t;
  }
  /** game.js step() 의 앞에서. 걸음의 빠르기와 고개만 정하고, 옮기는 것과 변하는 그림은 원래 코드가 함 */
  function tick(f, dt, g, soft) {
    const w = f.twin; if (f.rush || f.done || !f.on || g.shut || (f.tail && !f.free)) return;
    if (w.t == null) { if (w.how === "tail") plan(f, T.beat + react(g)); else { if (!w.mid) lean(f); if (f.y > T.turn || w.real.done) return; const L = (w.all || [w.real]).filter((r) => !r.done), run = Math.max(...L.map((r) => flee(r, soft))); plan(f, run + (w.mid ? T.mid * EV.EASY.quick + (g.duo ? EV.EASY.duo.near : 0) : react(g))); } }
    w.t += dt; f.speed = w.v0 + (w.v1 - w.v0) * Math.min(1, w.t / T.ease);
    if (f.turned != null) { f.tilt *= Math.exp(-dt * 9); if (!w.in && w.real.done === "in") { w.in = true; f.vl = w.how === "ahead" ? f.turned : 0; } }          // 진짜가 탄 때부터 다시 셈: 그 뒤 1.2초 안에 누르면 손이 문을 잡지 않음(turn.js M.clean)
  }
  /** 변하기 시작할 때인지(js/turn.js) */
  const due = (f) => f.twin.t != null && f.twin.t >= (f.twin.how === "tail" ? T.beat : 0);
  /**
   * 뽑아 둔 층 표에 한 번(가끔 두 번) 넣고 넣은 수를 돌려줌. 주민 수는 그대로
   * 자리: 주민 뒤에 귀신이 붙어 오는 층이면 그 귀신을 가짜로 바꾸고(귀신 수 그대로), 주민 혼자 오는 층이면 가짜를 더함(귀신 하나 늘어남. 귀신 층이 셋 이어지면 안 함).
   * 그 층의 주민이 WHO 가 아니면 다른 층의 WHO 주민과 자리를 바꿈
   */
  function dress(list, n = Math.random() < .45 ? 2 : 1) {
    const L = (i) => (list[i] || []).join(), foe = (i) => /(^|,)M:/.test(L(i)), hows = Math.random() < .5 ? ["tail", "ahead"] : ["ahead", "tail"], at = [], like = { park: /M:(noface|white|arm)/, mover: /M:(echo|feign)|Z:/, jogger: /^$/, hood: /^$/ };
    const spot = (i) => { const f = list[i], m = /^H:(\w+)(:(sil|near|far))?$/.exec(f[0]); if (f.hell || i < 3 || i >= list.length - 1 || !m || at.some((j) => Math.abs(i - j) < 4)) return null; if (f.length === 2) { const G = EV.deal.GHOST[(/^M:(\w+)/.exec(f[1]) || [])[1]]; return G && G.kind === "as" ? m[1] : null; } return f.length === 1 && !(foe(i - 1) && (foe(i - 2) || foe(i + 1))) && !(foe(i + 1) && foe(i + 2)) ? m[1] : null; };
    const near = (h, i) => [i - 1, i, i + 1].some((j) => like[h].test(L(j)) && L(j)), lend = (i) => list.flatMap((f, j) => f.map((x, k) => [j, k, x])).filter(([j, , x]) => { const m = /^H:(\w+)(:(sil|near|far|with|late))?$/.exec(x); return j !== i && !list[j].hell && m && WHO.includes(m[1]) && !L(j).includes("M:") && !near(m[1], i); });
    while (at.length < n) {
      const c = []; list.forEach((f, i) => { const h = spot(i); if (!h) return; if (WHO.includes(h) && !near(h, i)) c.push([i, h]); else if (!/^(walker|hat|carry|parcel|case)$/.test(h)) lend(i).forEach((v) => c.push([i, h, v])); }); 
      if (!c.length) {          // 자리가 없으면 귀신 혼자 오는 층을 바꾸고, 주민은 둘이 오는 층에서 한 사람을 데려옴(귀신 수도 주민 수도 그대로)
        const q = []; list.forEach((f, i) => { const m = f.length === 1 && /^M:(\w+)/.exec(f[0]), G = m && EV.deal.GHOST[m[1]]; if (!G || f.hell || G.kind !== "as" || i < 3 || i >= list.length - 1 || at.some((j) => Math.abs(i - j) < 4)) return; list.forEach((p, j) => { if (!p.hell && p.length === 2 && p.every((x) => /^H:\w+$/.test(x))) p.forEach((x, k) => { const h = x.slice(2); if (WHO.includes(h) && ![i - 1, i + 1].some((z) => L(z) && like[h].test(L(z)))) q.push([i, h, j, k]); else if (/^(doyun|granny|grandpa|guard|cello|nurse|nun|tall)$/.test(h)) lend(i).filter((v) => v[0] !== j).forEach((v) => q.push([i, h, j, k, v])); }); }); });
        if (!q.length) break; const own = q.filter((v) => !v[4]), P = own.length ? own : q; let [i, h, j, k, v] = P[Math.random() * P.length | 0]; if (v) { const id = v[2].split(":")[1]; list[v[0]][v[1]] = v[2].replace(id, h); h = id; } list[j].splice(k, 1); list[i].splice(0, 1, "H:" + h, `M:twin-${h}:${hows[at.length % 2]}`); at.push(i); continue;
      }
      const own = c.filter((v) => !v[2]), P = own.length ? own : c, [i, h, v] = P[Math.random() * P.length | 0]; let id = h; if (v) { id = v[2].split(":")[1]; list[v[0]][v[1]] = v[2].replace(id, h); }
      list[i].splice(0, list[i].length, "H:" + id, `M:twin-${id}:${hows[at.length % 2]}`); at.push(i);
    }
    return at.length;
  }
  return { pair, among, follow, tick, due, dress, react, T, WHO };
})();
