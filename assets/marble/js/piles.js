/**
 * CREW MARBLE — 게임판 변에 붙여 쌓은 돈 뭉치와 땅 카드(사용자 2026-12-29 「돈의 양에 따라 저렇게 돈이 쌓이고, 부동산 카드도 쌓이는거」 「플레이어들 돈 쌓이는건 게임판 쪽으로」)
 *   자리 현황판에서 가까운 변 바로 바깥, 변과 나란히 한 줄에 넷. 현황판에 닿으면 변을 따라 비켜 감
 *   돈   400만마다 한 뭉치(많아도 32, 맵마다 다른 그림과 단위는 assets.js 의 PURSE): 앞줄 넷을 세 층까지 채운 뒤 뒷줄, 그다음 네 층. 그림 effects/cash-stack.webp(판과 같은 기울기 · 두 방향)
 *        5,000만을 넘으면 띠지가 금빛, 1억을 넘으면 더미 둘레에 금빛이 번짐(RICH). 늘고 줄 때는 몇 뭉치씩 차곡차곡 바뀜
 *   카드 돈 옆에 같은 기울기로. 색마다 한 묶음씩 조금 비켜 펼쳐 모은 색이 보이고(산 순서), 땅 하나 = 한 장 두께, 맨 앞 묶음만 그림이 보임
 *        한 색을 다 모으면(독점) 그 묶음은 금빛 틀을 두른 카드로 앞에 따로 쌓임. 산 카드는 날아와 앉은 뒤에 쌓임(wait → land)
 * 자리마다 작은 그림으로 한 번만 그려 두고 scene.js 가 판 바로 위에 얹음(판이 다가오면 함께 커짐). 돈 · 땅 · 크기가 바뀔 때만 다시 그림
 * 화면만 그림 — 상태를 바꾸지 않음
 */
(function (root) {
  const CM = root.CM, D = document, KX = Math.SQRT1_2, KY = KX * Math.sin(35 * Math.PI / 180);
  const EDGE = 6.76, WALL = .74, LONG = .95, WIDE = LONG * .479, THICK = LONG * .176, GAP = .03, CARD = [.74, 1.11], ROW = 4; // 칸 단위. EDGE 판 바깥 테두리 · WALL 앞쪽 옆면 높이(U)
  // 모서리마다: 변에서 바깥으로 o, 판의 왼쪽 · 오른쪽 끝에서 안으로 a, 시작 자리 s
  const SIDE = { tl: { o: [-1, 0], a: [0, 1], s: [0, -EDGE] }, tr: { o: [0, 1], a: [-1, 0], s: [EDGE, 0] }, bl: { o: [0, -1], a: [1, 0], s: [-EDGE, 0] }, br: { o: [1, 0], a: [0, -1], s: [0, EDGE] } };
  const still = matchMedia("(prefers-reduced-motion: reduce)"), art = {}, seats = {}; let now = null, wake = () => {};
  const load = (u) => { let i = art[u]; if (!i) { i = art[u] = new Image(); i.onload = () => { i.ok = true; wake(); }; i.src = u; } return i.ok ? i : null; };
  // 종이띠만 금빛으로 바꾼 돈 뭉치(그림을 새로 받지 않고 한 번만 만들어 둠): 띠는 밝고 색이 옅음, 지폐는 초록
  const golden = {}; function band(im) {
    if (golden[im.src]) return golden[im.src]; const e = D.createElement("canvas"), q = e.getContext("2d"); e.width = im.naturalWidth; e.height = im.naturalHeight; q.drawImage(im, 0, 0); let d; try { d = q.getImageData(0, 0, e.width, e.height); } catch (x) { return im; } const v = d.data;
    for (let i = 0; i < v.length; i += 4) { const k = Math.max(0, Math.min(1, (v[i] - v[i + 1] + 4) / 9)); if (!k || !v[i + 3]) continue; const l = (v[i] + v[i + 1] + v[i + 2]) / 765; v[i] += (Math.min(255, 285 * l) - v[i]) * k; v[i + 1] += (218 * l - v[i + 1]) * k; v[i + 2] += (70 * l - v[i + 2]) * k; }
    q.putImageData(d, 0, 0); return (golden[im.src] = e);
  }
  const W = () => CM.assets.purse(), bundles = (cash) => { const w = W(), v = w.cents ? cash - (cash % w.cents[0]) : cash; return v > 0 ? Math.min(w.most, Math.ceil(v / w.one)) : 0; },
    small = (cash) => { const w = W(), n = w.cents && cash > 0 ? Math.floor((cash % w.cents[0]) / w.cents[2] + .01) : 0, k = w.cents ? w.cents[1] / w.cents[2] : 1; return [Math.floor(n / k), n % k]; }; // small: 천 원이 못 된 나머지 = [500원 동전 수, 100원 동전 수](동전을 쓰는 맵만)
  // 동전 하나: 판 위에 누운 은빛 원판. 그림(정면에서 본 둥근 앞면)이 아직 없으면 코드로 그림. (x, y) 바닥 가운데 · r 반지름 · h 두께(점)
  function disc(q, x, y, r, h, text, im) {
    const V = .574, g = q.createLinearGradient(x - r, 0, x + r, 0); [[0, "#7d858f"], [.25, "#e9edf1"], [.5, "#a5adb6"], [.8, "#dfe4e8"], [1, "#6f7780"]].forEach((c) => g.addColorStop(...c));
    q.fillStyle = g; q.beginPath(); q.ellipse(x, y, r, r * V, 0, 0, Math.PI); q.ellipse(x, y - h, r, r * V, 0, Math.PI, 0); q.closePath(); q.fill(); q.strokeStyle = "rgba(40,50,64,.55)"; q.lineWidth = Math.max(.5, r * .05); q.beginPath(); q.ellipse(x, y, r, r * V, 0, 0, Math.PI); q.stroke();
    q.save(); q.translate(x, y - h); q.scale(1, V); q.beginPath(); q.arc(0, 0, r, 0, 7); q.clip();
    if (im) q.drawImage(im, -r, -r, r * 2, r * 2); else {
      const f = q.createLinearGradient(-r, -r, r, r); [[0, "#ffffff"], [.45, "#d3d9df"], [1, "#a3acb6"]].forEach((c) => f.addColorStop(...c)); q.fillStyle = f; q.fillRect(-r, -r, r * 2, r * 2); q.strokeStyle = "#8b949e"; q.lineWidth = r * .08; q.beginPath(); q.arc(0, 0, r * .84, 0, 7); q.stroke();
      q.fillStyle = "#3c4650"; q.textAlign = "center"; q.textBaseline = "middle"; q.font = `${r * 1.02}px "Do Hyeon", sans-serif`; q.fillText(text, 0, r * .04, r * 1.4);
    }
    q.restore(); q.strokeStyle = "rgba(255,255,255,.9)"; q.lineWidth = Math.max(.5, r * .05); q.beginPath(); q.ellipse(x, y - h, r * .97, r * .97 * V, 0, 0, 7); q.stroke();
  }
  // 바닥에 놓을 자리 수: 넷 → 세 층이 차면 여덟
  const sea = () => CM.maps.now !== "world"; // 용원: 바지선 한 척에 돈 한 줄 + 카드. 앞쪽 두 자리는 판 모서리 쪽부터 카드 → 돈(현황판 · 톱니를 비켜 감)
  const stacks = (n, R = ROW) => { const f = n <= R || sea() ? Math.min(n, R) : n <= R * 3 ? R : R * 2; return Array.from({ length: f }, (_, i) => Math.floor(n / f) + (i < n % f ? 1 : 0)); };
  const front = (c) => c[0] === "b", far = (c) => (sea() && !front(c) ? .3 : 0), SMALL = () => (sea() ? .86 : 1), // far: 뒤쪽 바지선은 깃발에 덜 가리게 판에서 조금 더 바깥 · SMALL: 용원 돈 묶음은 조금 작게(동전 자리를 넓게)
     STEP = .14, fan = () => (sea() ? .24 : .7), // 묶음 사이 · 펼친 폭의 한도 · 다 모은 묶음 자리
     spot = (c, al, out) => { const { o, a, s } = SIDE[c]; return [s[0] + a[0] * al + o[0] * (EDGE + far(c) + out), s[1] + a[1] * al + o[1] * (EDGE + far(c) + out)]; };
  const flat = (p, U) => [(p[0] + p[1]) * KX * U, (p[0] - p[1]) * KY * U];
  const wide = ROW * (WIDE + GAP), hand = () => CARD[0] + (sea() ? .66 : .7 + CARD[0] + .12), deep = () => (sea() ? CARD[1] + .09 : 2 * (LONG + GAP)),
    flip = (c) => sea() && front(c), gap = (c) => (flip(c) ? 0 : sea() ? wide + .24 : wide + (front(c) ? .14 : .34)), cashAt = (c) => (flip(c) ? hand() + .12 : 0);

  // 현황판과 겹치지 않는 시작 자리(모서리 칸 다음부터, 막히면 모서리 쪽으로)
  function place(c, m, plates) {
    const dy = front(c) ? WALL * m.U : 0, box = [...plates.children].map((e) => [e.offsetLeft - 6, e.offsetTop - 14, e.offsetLeft + e.offsetWidth + 6, e.offsetTop + e.offsetHeight + 13]);
    if (sea()) { // 바지선 전체와 쌓인 돈의 윗선이 현황판 · 톱니 · 화면 끝에 닿지 않는 자리
      const g = D.getElementById("gear"), b0 = plates.getBoundingClientRect(), b1 = g && g.getBoundingClientRect(), no = [...plates.children].map((e) => [e.offsetLeft - 3, e.offsetTop - 5, e.offsetLeft + e.offsetWidth + 3, e.offsetTop + e.offsetHeight + 5]); if (b1 && b1.width) no.push([b1.left - b0.left - 3, b1.top - b0.top - 3, b1.right - b0.left + 3, b1.bottom - b0.top + 3]);
      const bad = (al) => { let n = 0; for (let i = 0; i <= 16; i++) for (const o of [.03, DEP() / 2, .03 + DEP()]) { const d = (LEN() * i) / 16, p = flat(spot(c, al - .15 + d, o), m.U), cash = d > .1 + cashAt(c) && d < .2 + cashAt(c) + wide; for (const h of cash ? [0, .35, .7] : [0, .2]) { const x = m.x + p[0], y = m.y + p[1] + dy - h * m.U; if (x < 3 || x > m.w - 3 || y > m.h - 2 || no.some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3])) n++; } } return n; };
      const at = Array.from({ length: 45 }, (_, i) => (front(c) ? 2.6 : 3.2) - i * .1).filter((a) => front(c) || a > .2), ok = at.find((a) => !bad(a)); return ok ?? at.reduce((a, b) => (bad(b) < bad(a) ? b : a));
    }
    const hit = (al, out) => [0, front(c) ? 0 : .55 * m.U].some((h) => { const p = flat(spot(c, al, out), m.U), x = m.x + p[0], y = m.y + p[1] + dy - h; return x < 2 || x > m.w - 2 || y > m.h || box.some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3]); });
    const rows = (a0, a1, o1) => [0, .33, .67, 1].some((u) => [.08, o1 / 2, o1].some((o) => hit(a0 + (a1 - a0) * u, o))), free = (al) => { const c0 = al + gap(c); return !rows(al, al + wide, .08 + deep()) && !rows(c0, c0 + hand(), .1 + CARD[1]); };
    const list = front(c) ? [2.4, 2.1, 1.8, 1.5, 1.2, .9, .6, .3] : [2.4, 2.1, 1.8, 1.5, 2.7]; return list.find(free) ?? (front(c) ? .6 : 2.1);
  }

  // 색마다 한 묶음(방금 산 색이 맨 앞), 다 모은 색은 따로. [[묶음…], [다 모은 묶음…]]
  function sort(own) {
    const by = new Map(), S = now.s, team = (i) => CM.engine.place(i).group, nu = own.find((i) => fresh.has(i)), late = (i) => (nu == null ? 0 : i === nu ? 2 : team(i) === team(nu) ? 1 : 0); [...own].sort((a, b) => late(a) - late(b) || a - b).forEach((i) => { const g = team(i); by.has(g) || by.set(g, []); by.get(g).push(i); });
    const full = (g) => CM.engine.monopoly(S, g[0]) || g.length === CM.engine.groupTiles(CM.engine.place(g[0]).group).length, all = [...by.values()]; return [all.filter((g) => !full(g)), all.filter(full)];
  }

  // 보이는 뭉치 수를 몇 걸음에 나눠 바꿈
  const seen = {}, count = (k, n) => { const v = seen[k]; if (!v || v.id !== now.s.id || still.matches) { seen[k] = { id: now.s.id, n }; return n; } if (v.n !== n) { const t = performance.now(); if (!(t - v.t < 65)) { v.t = t; if (v.to !== n) { v.to = n; v.by = Math.ceil(Math.abs(n - v.n) / 6); } v.n += Math.sign(n - v.n) * Math.min(v.by, Math.abs(n - v.n)); } if (v.n !== n) setTimeout(wake, 70); } return v.n; };

  function build(k, c, al, U, dpr) {
    const p = now.s.players[k], own = p.alive ? CM.engine.tilesOf(now.s, k).filter((i) => hold !== k + ":" + i) : [], [loose, sets] = sort(own), n = count(k, p.alive ? bundles(p.cash) : 0), w = W(), R4 = w.cents ? ROW - 1 : ROW, few = p.alive ? small(p.cash) : [0, 0], chip = (w.coins || []).map((u) => load(u)), rich = w.rich.filter((x) => p.cash >= x).length, raw = n && load(w.stack), cash = raw && (rich && !w.plain ? band(raw) : raw), pic = (g) => { const u = g && CM.assets.card(CM.engine.idOf(g[g.length - 1])); return u ? load(u) : null; }, top = pic(loose[loose.length - 1]), best = pic(sets[sets.length - 1]), gold = sets.length ? load(CM.assets.skin("board/set-frame.webp")) : null, cover = CM.assets.slot("cover") && load(CM.assets.slot("cover"));
    const key = [n, few.join(), rich, w.stack, chip.map(Boolean).join(), JSON.stringify([loose, sets]), c, al, U, dpr, !!cash, !!top, !!best, !!gold, !!cover].join("|"), was = seats[k]; if (was && was.key === key) return was;
    const mid = spot(c, al + (Math.max(gap(c), cashAt(c)) + (flip(c) ? wide : hand())) / 2, deep() / 2), R = 3.5 * U, [mx, my] = flat(mid, U), e = was ? was.e : D.createElement("canvas"), q = e.getContext("2d"); e.width = e.height = Math.ceil(R * 2 * dpr); q.scale(dpr, dpr); q.translate(R - mx, R - my); q.imageSmoothingQuality = "high";
    const at = (x, y, z = 0) => { const v = flat([x, y], U); return [v[0], v[1] - z]; }, poly = (f, ...v) => { q.fillStyle = f; q.beginPath(); v.forEach((a, i) => q[i ? "lineTo" : "moveTo"](a[0], a[1])); q.closePath(); q.fill(); };
    const area = (al0, al1, o0, o1) => { const a = spot(c, al0, o0), b = spot(c, al1, o1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }; // 칸 단위 네모 [x0, y0, x1, y1]
    const soft = ([x0, y0, x1, y1]) => { q.save(); q.filter = `blur(${.06 * U * dpr}px)`; q.translate(.05 * U, .07 * U); poly("rgba(3,10,28,.6)", at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)); q.restore(); };

    const glow = ([x0, y0, x1, y1]) => { q.save(); q.filter = `blur(${.17 * U * dpr}px)`; poly("#ffcf4d", at(x0 - .13, y0 - .13), at(x1 + .13, y0 - .13), at(x1 + .13, y1 + .13), at(x0 - .13, y1 + .13)); q.restore(); };
    // 카드 한 묶음: at0 은 돈 쪽 끝에서 잰 거리, n 장 두께, 옆면 색들, 그림, 금빛 틀
    const lie = c === "tl" || c === "br", pile = (at0, side, th, face, tint, frame) => {
      const a0 = al + gap(c) + at0, [x0, y0, x1, y1] = area(a0, a0 + CARD[0], .1, .1 + CARD[1]), h = th * U; if (frame) glow([x0, y0, x1, y1]); else soft([x0, y0, x1, y1]);
      const sky = CM.maps.now === "space", edge = sky ? "#dbe2ff" : "#fbf4e2"; side.forEach((f, m) => {
        const j = frame ? 0 : (((m * 5) % 3) - 1) * .014, z = (m + 1) * h, dn = (v) => [v[0], v[1] + h], a = at(x0 + j, y0 - j, z), b = at(x1 + j, y0 - j, z), d = at(x1 + j, y1 - j, z), e2 = at(x0 + j, y1 - j, z);
        poly(f, a, b, dn(b), dn(a)); poly(f, b, d, dn(d), dn(b)); poly("rgba(0,0,0,.26)", b, d, dn(d), dn(b)); q.strokeStyle = frame ? "#fff3bf" : edge; q.lineWidth = .018 * U; q.beginPath(); q.moveTo(...a); q.lineTo(...b); q.lineTo(...d); q.stroke();
        if (m < side.length - 1) return; poly(edge, a, b, d, e2); const o = lie ? a : e2, w = CARD[0], l = CARD[1], r = frame ? .05 : .035, kx = KX * U, ky = KY * U; q.save(); // 그림의 위쪽이 화면 위쪽으로
        lie ? q.transform(kx, -ky, kx, ky, o[0], o[1]) : q.transform(kx, ky, -kx, ky, o[0], o[1]); const cov = sky && !frame && CM.assets.slot("cover") && load(CM.assets.slot("cover")); q.fillStyle = tint; q.fillRect(r, r, w - r * 2, l - r * 2); if (face) q.drawImage(face, r, r, w - r * 2, l - r * 2 - (frame ? 0 : .13)); if (cov) { q.drawImage(cov, 0, 0, w, l); q.fillStyle = CM.assets.SEATS[k].color; q.fillRect(r, r, .1, l - r * 2); } else if (sky && !frame) { // 우주맵: 탐사 기록장 — 남보라 표지 · 은빛 모서리 · 자리 색 책등
          q.strokeStyle = "#20256c"; q.lineWidth = .09; q.strokeRect(r + .045, r + .045, w - r * 2 - .09, l - r * 2 - .22); q.fillStyle = CM.assets.SEATS[k].color; q.fillRect(r, r, .1, l - r * 2); q.fillStyle = "#e6ebff"; const g = .15; [[w - r, r, -1, 1], [w - r, l - r, -1, -1], [r, r, 1, 1], [r, l - r, 1, -1]].forEach(([x, y, i, j]) => { q.beginPath(); q.moveTo(x, y); q.lineTo(x + g * i, y); q.lineTo(x, y + g * j); q.fill(); });
        }
        if (frame && gold) q.drawImage(gold, 0, 0, w, l); q.restore();
      });
    };
    const cards = () => {
      const color = (i) => CM.places.GROUPS[CM.engine.place(i).group].color, step = Math.min(STEP, fan() / Math.max(1, loose.length - 1)); let under = 0;
      const n = loose.length, set = () => { if (sets.length) { const all = sets.flat(); pile(n ? (sea() ? .66 : CARD[0] + (n - 1) * step + .14) : 0, all.flatMap((i) => [color(i), "#e9b440"]), .042, best, color(all[all.length - 1]), true); } };
      if (!front(c)) set(); loose.forEach((g, i) => { pile((front(c) ? i : n - 1 - i) * step, [...Array(under).fill(CM.maps.now === "space" ? "#8b97dd" : "#d9ceb4"), ...g.map(color)], .06, i === n - 1 ? top : null, color(g[0])); under = Math.min(6, under + 1); }); if (front(c)) set(); // 뒤에서 앞으로: 방금 산 색이 맨 앞
    };
    if (own.length && (!front(c) || flip(c))) cards(); // 뒤쪽 변은 카드가 돈보다 뒤, 앞쪽 변은 앞
    if (cash) { // 돈: 뒤에서 앞으로
      const Z = SMALL(), al1 = al + cashAt(c), put = stacks(n, R4).map((h, i) => { const row = Math.floor(i / R4), a = (i % R4) * (WIDE * Z + GAP), o = .08 + row * (LONG + GAP) + (LONG * (1 - Z)) / 2; return { h, r: area(al1 + a, al1 + a + WIDE * Z, o, o + LONG * Z) }; });
      const f0 = put.length > R4 ? 2 : 1; if (rich > 1) glow(area(al1, al1 + wide, .08, .08 + f0 * (LONG + GAP))); else soft(area(al1, al1 + Math.min(put.length, R4) * (WIDE * Z + GAP), .08, .08 + f0 * (LONG + GAP)));
      const s = (LONG * Z * KX * U) / 124.4, cell = c === "tl" || c === "br" ? 1 : 0, bx = cell ? 131.7 : 68.3;
      put.sort((a, b) => a.r[2] - a.r[1] - (b.r[2] - b.r[1])).forEach(({ h, r }) => { const v = at(r[2], r[1]); for (let j = 0; j < h; j++) q.drawImage(cash, cell * 200, 0, 200, 200, v[0] - bx * s, v[1] - 167.7 * s - j * THICK * Z * U, 200 * s, 200 * s); });
    }
    if (few[0] + few[1]) { // 동전: 돈 · 카드와 떨어진 자리에 500원 한 줄, 100원 한 줄. 앞쪽 변은 화면에서 좌우로, 뒤쪽 변은 앞뒤로 놓아 서로도 가리지 않음. [개수, 반지름, 숫자, 그림, 변을 따라, 바깥으로]
      const a = al + cashAt(c) + R4 * (WIDE * SMALL() + GAP), T = .05, spotAt = front(c) ? [[.34, .62], [.62, .34]] : [[.45, .22], [.7, .47]];
      [[few[0], .19, "500", chip[0]], [few[1], .175, "100", chip[1]]].map((x, i) => [at(...spot(c, a + spotAt[i][0], spotAt[i][1])), ...x]).filter((x) => x[1]).sort((m, k) => m[0][1] - k[0][1]).forEach(([v, n, r, t, im]) => {
        q.fillStyle = "rgba(3,10,28,.38)"; q.beginPath(); q.ellipse(v[0] + .04 * U, v[1] + .04 * U, r * 1.06 * U, r * .62 * U, 0, 0, 7); q.fill(); for (let m = 0; m < n; m++) disc(q, v[0] + ((m * 5) % 3 - 1) * .01 * U * (n > 1), v[1] - m * T * U, r * U, T * U, t, im); });
    }
    if (own.length && front(c) && !flip(c)) cards();
    return (seats[k] = { key, e, x: mx - R, y: my - R, R });
  }

  // 바지선: 돈 · 카드가 놓이는 평평한 배(용원). 그림 가운데 = 갑판 가운데, 한 칸 = 150점
  const LEN = () => wide + .12 + hand() + .3, DEP = () => deep() + .1; function barge(q, c, al, v) {
    if (CM.maps.now === "space") { // 우주맵: 판 옆에 떠 있는 짐칸(코드로 그림)
      const U = v.U, dy = front(c) ? WALL * U : 0, at = (a, o) => { const p = flat(spot(c, al - .15 + a * LEN(), o * DEP() + (o ? .06 : 0)), U); return [v.x + p[0], v.y + p[1] + dy]; }, P0 = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], slab = (d) => { q.beginPath(); P0.forEach(([x, y], i) => (i ? q.lineTo(x, y + d) : q.moveTo(x, y + d))); q.closePath(); };
      q.save(); q.lineJoin = "round"; q.fillStyle = q.strokeStyle = "#1a1747"; q.lineWidth = .08 * U; for (let d = .12; d >= 0; d -= .03) { slab(d * U); q.fill(); q.stroke(); } q.fillStyle = q.strokeStyle = "#3a3690"; slab(0); q.fill(); q.stroke(); const im = CM.assets.slot("dock") && load(CM.assets.slot("dock")); if (im) { const [o, x, , y] = P0; q.transform((x[0] - o[0]) / im.width, (x[1] - o[1]) / im.width, (y[0] - o[0]) / im.height, (y[1] - o[1]) / im.height, o[0], o[1]); q.drawImage(im, 0, 0); } else { q.strokeStyle = "#d9b15a"; q.lineWidth = .025 * U; q.stroke(); } q.restore(); return;
    }
    if (CM.maps.now !== "yongwon") return; const im = load("board/yw-barge-" + (c === "tl" || c === "br" ? "y" : "x") + ".webp?v=2"); if (!im) return; const U = v.U, k = U / 150, p = flat(spot(c, al - .15 + LEN() / 2, .03 + DEP() / 2), U), x = v.x + p[0], y = v.y + p[1] + (front(c) ? WALL * U : 0);
    q.save(); if (!front(c)) { const e = EDGE * Math.SQRT2 * U; q.beginPath(); q.rect(0, 0, 9999, 9999); q.moveTo(v.x - e, v.y); q.lineTo(v.x, v.y - e * Math.sin(35 * Math.PI / 180)); q.lineTo(v.x + e, v.y); q.lineTo(v.x, v.y + e * Math.sin(35 * Math.PI / 180)); q.closePath(); q.clip("evenodd"); }
    q.drawImage(im, x - im.width / 2 * k, y - im.height / 2 * k, im.width * k, im.height * k); q.restore();
  }

  // scene.js 가 판을 그린 바로 뒤에 부름. v: 지금 보이는 판의 자리, m: 확대하지 않은 판의 자리(현황판과 견줌)
  let geo = "", where = {}, last = null;
  function paint(q, v, m) {
    if (!now || !now.box.children.length) return; last = v; const key = [m.U, m.x, m.y, m.w, m.h, now.box.children.length, now.box.firstChild.offsetWidth, now.box.firstChild.className.slice(0, 12)].join(), els = [...now.box.children]; if (key !== geo) { geo = key; where = {}; }
    els.forEach((el) => { const k = +el.dataset.k, c = (el.className.match(/hp--(\w+)/) || [])[1]; if (!SIDE[c] || !now.s.players[k]) return; if (where[c] == null) where[c] = place(c, m, now.box); barge(q, c, where[c], v); const b = build(k, c, where[c], v.U, v.dpr); q.drawImage(b.e, v.x + b.x, v.y + b.y + (front(c) ? WALL * v.U : 0), b.R * 2, b.R * 2); });
  }
  D.addEventListener("cm:plates", (e) => { now = e.detail; wake(); });
  setTimeout(() => { load(W().stack); }, 2500); // 첫 화면이 뜬 뒤 미리 받아 둠
  // 카드가 날아갈 자리(화면 좌표)와 크기, 앉기 전까지 더미에서 빼 두기
  const fresh = new Set(); let hold = null, tm = 0;
  const wait = (k, t) => { now && Object.keys(now.s.own).forEach((i) => { if (now.s.own[i].o === k) fresh.delete(+i); }); fresh.add(t); hold = k + ":" + t; clearTimeout(tm); tm = setTimeout(land, 9000); wake(); }, land = () => { const had = hold; clearTimeout(tm); hold = null; if (had) wake(); return !!had; };
  const side = (k) => { const el = last && now && [...now.box.children].find((x) => +x.dataset.k === k), c = el && (el.className.match(/hp--(\w+)/) || [])[1]; return c && where[c] != null ? c : null; }, screen = (c, al, out) => { const v = last, p = flat(spot(c, where[c] + al, out), v.U); return [v.x + p[0], v.y + p[1] + (front(c) ? WALL * v.U : 0) - .15 * v.U, v.U]; };
  function goal(k) { const c = side(k); if (!c) return null; const [loose] = sort(CM.engine.tilesOf(now.s, k)); return screen(c, gap(c) + (front(c) ? Math.min(fan(), Math.max(0, loose.length - 1) * STEP) : 0) + CARD[0] / 2, .1 + CARD[1] / 2); }
  const money = (k) => { const c = side(k); return c && screen(c, cashAt(c) + wide / 2, deep() / 2); };
  CM.piles = { money, paint, wait, land, goal, bundles, stacks, onWake(f) { wake = f; } };
})(globalThis);
