/**
 * CREW MARBLE — 게임판 변에 붙여 쌓은 돈 뭉치와 땅 카드(사용자 2026-12-29 「돈의 양에 따라 저렇게 돈이 쌓이고, 부동산 카드도 쌓이는거」 「플레이어들 돈 쌓이는건 게임판 쪽으로」)
 *   자리 현황판에서 가까운 변 바로 바깥, 변과 나란히 한 줄에 넷. 현황판에 닿으면 변을 따라 비켜 감
 *   돈   400만마다 한 뭉치(많아도 32): 앞줄 넷을 세 층까지 채운 뒤 뒷줄, 그다음 네 층. 그림 effects/cash-stack.webp(판과 같은 기울기 · 두 방향)
 *   카드 돈 옆에 같은 기울기로. 땅 하나 = 한 장, 옆면은 그 땅의 색, 맨 위 한 장만 그림이 보임
 * 자리마다 작은 그림으로 한 번만 그려 두고 scene.js 가 판 바로 위에 얹음(판이 다가오면 함께 커짐). 돈 · 땅 · 크기가 바뀔 때만 다시 그림
 * 화면만 그림 — 상태를 바꾸지 않음
 */
(function (root) {
  const CM = root.CM, D = document, KX = Math.SQRT1_2, KY = KX * Math.sin(35 * Math.PI / 180);
  const EDGE = 6.76, WALL = .74, LONG = .95, WIDE = LONG * .479, THICK = LONG * .176, GAP = .03, CARD = [.74, 1.11], ROW = 4, ONE = 400, MOST = 32; // 칸 단위. EDGE 판 바깥 테두리 · WALL 앞쪽 옆면 높이(U)
  // 모서리마다: 변에서 바깥으로 o, 판의 왼쪽 · 오른쪽 끝에서 안으로 a, 시작 자리 s
  const SIDE = { tl: { o: [-1, 0], a: [0, 1], s: [0, -EDGE] }, tr: { o: [0, 1], a: [-1, 0], s: [EDGE, 0] }, bl: { o: [0, -1], a: [1, 0], s: [-EDGE, 0] }, br: { o: [1, 0], a: [0, -1], s: [0, EDGE] } };
  const art = {}, seats = {}; let now = null, wake = () => {};
  const load = (u) => { let i = art[u]; if (!i) { i = art[u] = new Image(); i.onload = () => { i.ok = true; wake(); }; i.src = u; } return i.ok ? i : null; };
  const bundles = (cash) => (cash > 0 ? Math.min(MOST, Math.ceil(cash / ONE)) : 0);
  // 바닥에 놓을 자리 수: 넷 → 세 층이 차면 여덟
  const stacks = (n) => { const f = n <= ROW ? n : n <= ROW * 3 ? ROW : ROW * 2; return Array.from({ length: f }, (_, i) => Math.floor(n / f) + (i < n % f ? 1 : 0)); };
  const front = (c) => c[0] === "b", back = CARD[0] + .14, // 위쪽 두 자리는 카드를 앞(모서리 쪽)에 두고 돈을 그 뒤로: 돈더미에 카드가 가리지 않게
     spot = (c, al, out) => { const { o, a, s } = SIDE[c]; return [s[0] + a[0] * al + o[0] * (EDGE + out), s[1] + a[1] * al + o[1] * (EDGE + out)]; };
  const flat = (p, U) => [(p[0] + p[1]) * KX * U, (p[0] - p[1]) * KY * U];
  const wide = ROW * (WIDE + GAP), all = wide + .12 + CARD[0], deep = 2 * (LONG + GAP);

  // 현황판과 겹치지 않는 시작 자리(모서리 칸 다음부터, 막히면 모서리 쪽으로)
  function place(c, m, plates) {
    const dy = front(c) ? WALL * m.U : 0, box = [...plates.children].map((e) => [e.offsetLeft - 6, e.offsetTop - 14, e.offsetLeft + e.offsetWidth + 6, e.offsetTop + e.offsetHeight + 13]);
    const free = (al) => [[0, 0], [0, .5], [0, 1], [.35, 1], [.7, 1], [.7, .5], [.7, 0], [1, 0], [1, .6]].every(([u, v]) => [0, front(c) ? 0 : .7 * m.U].every((h) => { const p = flat(spot(c, al + u * all, .08 + v * deep), m.U), x = m.x + p[0], y = m.y + p[1] + dy - h; return x > 2 && x < m.w - 2 && y < m.h && !box.some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3]); }));
    const list = front(c) ? [2.4, 2.1, 1.8, 1.5, 1.2, .9, .6, .3] : [2.4, 2.7, 3, 3.3, 3.6, 2.2]; return list.find(free) ?? (front(c) ? .6 : 2.4);
  }

  function build(k, c, al, U, dpr) {
    const p = now.s.players[k], own = p.alive ? CM.engine.tilesOf(now.s, k) : [], n = p.alive ? bundles(p.cash) : 0, cash = n && load("effects/cash-stack.webp"), top = own.length ? load(CM.assets.card(CM.engine.idOf(own[own.length - 1]))) : null;
    const key = [n, own, c, al, U, dpr, !!cash, !!top].join("|"), was = seats[k]; if (was && was.key === key) return was;
    const mid = spot(c, al + all / 2, deep / 2), R = 2.7 * U, [mx, my] = flat(mid, U), e = was ? was.e : D.createElement("canvas"), q = e.getContext("2d"); e.width = e.height = Math.ceil(R * 2 * dpr); q.scale(dpr, dpr); q.translate(R - mx, R - my); q.imageSmoothingQuality = "high";
    const at = (x, y, z = 0) => { const v = flat([x, y], U); return [v[0], v[1] - z]; }, poly = (f, ...v) => { q.fillStyle = f; q.beginPath(); v.forEach((a, i) => q[i ? "lineTo" : "moveTo"](a[0], a[1])); q.closePath(); q.fill(); };
    const area = (al0, al1, o0, o1) => { const a = spot(c, al0, o0), b = spot(c, al1, o1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }; // 칸 단위 네모 [x0, y0, x1, y1]
    const soft = ([x0, y0, x1, y1]) => { q.save(); q.filter = `blur(${.06 * U * dpr}px)`; q.translate(.05 * U, .07 * U); poly("rgba(58,36,14,.5)", at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)); q.restore(); };

    const cards = () => { // 땅 카드
      const [x0, y0, x1, y1] = area(...(front(c) ? [al + wide + .12, al + all] : [al, al + CARD[0]]), .1, .1 + CARD[1]), th = Math.min(.055, .6 / own.length) * U; soft([x0, y0, x1, y1]);
      own.forEach((i, m) => {
        const g = CM.places.GROUPS[CM.engine.place(i).group].color, j = (((m * 5) % 3) - 1) * .018, z = (m + 1) * th, dn = (v) => [v[0], v[1] + th], a = at(x0 + j, y0 - j, z), b = at(x1 + j, y0 - j, z), d = at(x1 + j, y1 - j, z), f = at(x0 + j, y1 - j, z);
        poly(g, a, b, dn(b), dn(a)); poly(g, b, d, dn(d), dn(b)); poly("rgba(0,0,0,.24)", b, d, dn(d), dn(b)); poly("#fbf4e2", a, b, d, f); q.strokeStyle = "rgba(40,25,10,.4)"; q.lineWidth = .012 * U; q.beginPath(); q.moveTo(...a); q.lineTo(...b); q.lineTo(...d); q.stroke();
        if (m < own.length - 1) return; const lie = c === "tl" || c === "br", o = lie ? a : f, w = CARD[0], h = CARD[1], r = .04; q.save(); // 맨 위 한 장: 그림의 위쪽이 화면 위쪽으로
        const kx = KX * U, ky = KY * U; lie ? q.transform(kx, -ky, kx, ky, o[0], o[1]) : q.transform(kx, ky, -kx, ky, o[0], o[1]); if (top) q.drawImage(top, r, r, w - r * 2, h - r * 2); q.fillStyle = g; q.fillRect(r, h - r - .15, w - r * 2, .15); q.restore();
      });
    };
    if (cash) { // 돈: 뒤에서 앞으로
      const am = front(c) ? al : al + back;
      const put = stacks(n).map((h, i) => { const row = Math.floor(i / ROW), a = (i % ROW) * (WIDE + GAP), o = .08 + row * (LONG + GAP); return { h, r: area(am + a, am + a + WIDE, o, o + LONG) }; });
      const f0 = put.length > ROW ? 2 : 1; soft(area(am, am + Math.min(put.length, ROW) * (WIDE + GAP), .08, .08 + f0 * (LONG + GAP)));
      const s = (LONG * KX * U) / 124.4, cell = c === "tl" || c === "br" ? 1 : 0, bx = cell ? 131.7 : 68.3;
      put.sort((a, b) => a.r[2] - a.r[1] - (b.r[2] - b.r[1])).forEach(({ h, r }) => { const v = at(r[2], r[1]); for (let j = 0; j < h; j++) q.drawImage(cash, cell * 200, 0, 200, 200, v[0] - bx * s, v[1] - 167.7 * s - j * THICK * U, 200 * s, 200 * s); });
    }
    if (own.length) cards(); // 카드가 늘 돈보다 앞
    return (seats[k] = { key, e, x: mx - R, y: my - R, R });
  }

  // scene.js 가 판을 그린 바로 뒤에 부름. v: 지금 보이는 판의 자리, m: 확대하지 않은 판의 자리(현황판과 견줌)
  let geo = "", where = {};
  function paint(q, v, m) {
    if (!now || !now.box.children.length) return; const key = [m.U, m.x, m.y, m.w, m.h, now.box.children.length, now.box.firstChild.offsetWidth, now.box.firstChild.className.slice(0, 12)].join(), els = [...now.box.children]; if (key !== geo) { geo = key; where = {}; }
    els.forEach((el) => { const k = +el.dataset.k, c = (el.className.match(/hp--(\w+)/) || [])[1]; if (!SIDE[c] || !now.s.players[k]) return; if (where[c] == null) where[c] = place(c, m, now.box); const b = build(k, c, where[c], v.U, v.dpr); q.drawImage(b.e, v.x + b.x, v.y + b.y + (front(c) ? WALL * v.U : 0), b.R * 2, b.R * 2); });
  }
  D.addEventListener("cm:plates", (e) => { now = e.detail; wake(); });
  setTimeout(() => { const m = getComputedStyle(D.documentElement).getPropertyValue("--table").match(/url\(["']?([^"')]+)/); if (m) load(m[1].replace(/^\.\.\//, "")); load("effects/cash-stack.webp"); }, 2500); // 첫 화면이 뜬 뒤 미리 받아 둠
  CM.piles = { paint, bundles, stacks, onWake(f) { wake = f; } };
})(globalThis);
