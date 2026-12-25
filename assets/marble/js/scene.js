/**
 * CREW MARBLE — 게임판 그리기 (Canvas 2D · 고정 시점: 45도 방향에서 35도 내려다본 직교 그림)
 * 바닥(판 · 칸 색 · 이름 · 그림자)은 한 번 그려 두고 바뀔 때만 다시, 움직이는 것(미니어처 · 말 · 효과)만 매 장면 그림
 * 칸 배치는 board.js, 그림 주소는 assets.js 에서만 가져옴
 */
(function (root) {
  const CM = root.CM, B = CM.board, P = CM.places, G = CM.engine, A = CM.assets;
  const SIDE = 12.8, DEEP = 1.9, H = SIDE / 2, K = Math.SQRT1_2, SY = Math.sin(35 * Math.PI / 180), SZ = Math.cos(35 * Math.PI / 180);
  const DIR = [[-1, 0], [0, 1], [1, 0], [0, -1]], OUT = [[0, -1], [-1, 0], [0, 1], [1, 0]], AWAY = [[0, 1], [-1, 0], [0, 1], [-1, 0]];
  // 칸마다: 가운데 c, 진행 방향 d, 바깥 o, 화면 안쪽(먼 쪽) a, 너비 w
  const T = B.TILES.map((t) => {
    const d = DIR[t.side], o = OUT[t.side], along = t.corner ? H - DEEP / 2 : H - DEEP - (t.k - .5), deep = H - DEEP / 2;
    return { i: t.i, id: t.id, corner: t.corner, side: t.side, d, o, a: AWAY[t.side], w: t.corner ? DEEP : 1, c: [o[0] * deep - d[0] * along, o[1] * deep - d[1] * along] };
  });
  const BAND = .58; // 이름 띠의 깊이
  const at = (t, al, aw) => [t.c[0] + t.d[0] * al + t.a[0] * aw, t.c[1] + t.d[1] * al + t.a[1] * aw];
  const place = (i) => P.PLACES[B.TILES[i].id];
  const FACE = getComputedStyle(document.documentElement).getPropertyValue("--face").trim() || "sans-serif", font = (px, w = 700) => `${w} ${px}px ${FACE}`; // 글꼴은 marble.css 의 --face 한 곳
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { console.warn("그림 없음", src); ok(null); }; im.src = src; });
  const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 그래픽 품질(설정 창, 이 기기에만 저장): low = 환경 움직임 끔 · 입자 절반, std = 기본, high = 랜드마크 반짝임 추가. 규칙 · 결과와는 무관
  let gfx = "std"; try { gfx = localStorage.getItem("cm.gfx") || "std"; } catch (e) {} const calm = () => still || gfx === "low";

  function create(cv, onTile) {
    const g = cv.getContext("2d"); let U = 60, cx = 0, cy = 0, W = 0, HH = 0, dpr = 1, view = null, base = null, tags = null, dirty = true, picks = null, hover = -1, raf = 0, last = 0, speed = 1;
    const img = {}, small = {}, anims = new Set(), floats = [], bits = []; let tokens = [], planeAt = null, diceAt = null, focus = null, pulse = {};
    const pt = (x, y, z = 0) => [cx + (x + y) * K * U, cy + (x - y) * K * SY * U - z * SZ * U];

    /* ---------- 그림 준비 ---------- */
    async function prepare(step) {
      const list = { center: "board/center.webp?v=2" }; Object.keys(P.PLACES).forEach((id) => { list["m:" + id] = A.mini(id).src; });
      Object.keys(CM.characters.CHARS).forEach((c) => { list["c:" + c] = A.pawn(c); }); (A.PAWN_BACK || []).forEach((c) => { list["cb:" + c] = A.pawnBack(c); }); // 뒷모습 그림이 있는 캐릭터만(없으면 앞모습)
      Object.assign(list, { board: A.board.src, plane: A.plane, dice: A.dice.src, spin: A.spin.src, aurora: A.aurora, hot: A.hot.flame, hotEdge: A.edge.hot, olyEdge: A.edge.oly, chance: A.chanceTile, "f:casino": A.macauTile, "f:tax": A.taxTile, stack: A.deck.stack, tray: A.deck.tray, clock: A.clock });
      const ks = Object.keys(list); let n = 0;
      await Promise.all(ks.map(async (k) => { img[k] = await load(list[k]); step && step(++n / ks.length); }));
      T.forEach((t) => { if (lot(t)) { img["t:" + t.id] = plot(t); delete img["m:" + t.id]; } }); // 만든 뒤에는 원본을 놓아 메모리를 아낌
      try { await Promise.all([document.fonts.load(font(12)), document.fonts.load(font(12, 600))]); } catch (e) {}
    }
    /* 칸을 꽉 채우는 도시 · 관광지(사용자 2026-12-26 「꽉찬 느낌보다 튀어나오는 느낌」): 정사각 받침의 앞쪽 테두리 · 옆면을 잘라 내고, 바닥을 칸 기울기(35도)에 맞춘 뒤, 이름 띠까지 남는 자리를 그 도시의 앞쪽 땅으로 이어 칠함.
       PLOT: 원본 그림(640)에서 받침 윗면의 뒤 꼭짓점 top · 앞 꼭짓점 bot · 반너비 half, 칸 안의 땅 크기 w x d(칸 단위), size = 만든 그림 한 변 */
    const PLOT = (() => { const inset = .045, w = 1 - .07 - inset * 2, half = 217, size = 720, d = DEEP - .035 * 2 - BAND - inset - .015; return { inset, w, d, half, size, top: 340, bot: 557, dx: 40, fy: SY * half / 108.5, span: size * w * K / half, art: 640 * w * K / half }; })();
    PLOT.anchor = [(320 + PLOT.dx) / PLOT.size, (PLOT.top + PLOT.bot) / 2 * PLOT.fy / PLOT.size];
    // 모서리 네 칸: 앞쪽 한 변에 이름 띠(남색 + 금색 글자)를 깔고, 남는 땅을 꽉 채움. lie = 이름 띠가 놓이는 방향(공항만 오른쪽 아래, 나머지는 왼쪽 아래)
    const CB = .56, CW = DEEP - .07 - CB - .06, CD = DEEP - .07 - .06, lie = (t) => Object.assign({}, t, t.id === "airport" ? { d: [0, 1], a: [-1, 0] } : { d: [1, 0], a: [0, 1] });
    const lot = (t) => t.corner || P.buyable(t.id), lotKey = (t) => (lot(t) ? "t:" : "m:") + t.id;
    function plot(t) {
      const im = img["m:" + t.id]; if (!im) return null; const { half: hx, size, dx, fy, bot } = PLOT, hy = hx * SY, bx = 320 + dx, by = bot * fy, f = t.corner ? (t.id === "airport" ? -1 : 1) : t.a[1] ? -1 : 1, ext = t.corner ? (CD - CW) / CW : (PLOT.d - PLOT.w) / PLOT.w, c = document.createElement("canvas"); c.width = c.height = size; const q = c.getContext("2d"); q.imageSmoothingQuality = "high";
      const put = () => q.drawImage(im, dx, 0, 640, 640 * fy), poly = (a) => { q.beginPath(); a.forEach((p, i) => (i ? q.lineTo(...p) : q.moveTo(...p))); q.closePath(); };
      // 남는 땅: 앞 가장자리를 거울처럼 접어 바깥으로 STRETCH 배 늘임. e = 이름 띠 쪽(f = -1 왼쪽 아래, 1 오른쪽 아래)
      const ex = f * hx, ey = hy, STRETCH = 2.5, sx = bx + f * hx, sy = by - hy; q.save(); poly([[bx, by], [sx, sy], [sx + ex * ext, sy + ey * ext], [bx + ex * ext, by + ey * ext]]); q.clip();
      // 바탕 u = (f*hx, -hy) 는 그대로, e = (ex, ey) 는 -STRETCH 배
      const ux = f * hx, uy = -hy, det = ux * ey - ex * uy, a = (ux * ey + STRETCH * ex * uy) / det, b = (uy * ey + STRETCH * ey * uy) / det, cc = (-ux * ex - STRETCH * ex * ux) / det, dd = (-uy * ex - STRETCH * ey * ux) / det;
      q.transform(a, b, cc, dd, bx - a * bx - cc * by, by - b * bx - dd * by); put(); q.restore();
      q.save(); poly([[0, 0], [size, 0], [size, by - (size - bx) * SY], [bx, by + .8], [0, by - bx * SY]]); q.clip(); put(); q.restore(); return c;
    }
    const wait = {};
    function bld(id, lv, seat) { const src = A.building(id, lv, seat), k = "b:" + src; if (!(k in img) && !wait[k]) { wait[k] = 1; load(src).then((im) => { img[k] = im; dirty = true; ask(); }); } return k; }
    // 화면 크기에 맞춰 미리 줄여 둔 그림(매 장면 큰 그림을 줄이지 않게) · 그림자
    function pre(k, size) {
      const px = Math.max(8, Math.round(size * dpr)), key = k + "@" + px; if (small[key]) return small[key];
      const im = img[k]; if (!im) return null;
      let c = document.createElement("canvas"); c.width = c.height = px; let q = c.getContext("2d"); q.imageSmoothingQuality = "high";
      let src = im, s = im.naturalWidth || im.width; // 절반씩 줄여 매끈하게
      while (s / 2 > px) { const h = document.createElement("canvas"); h.width = h.height = s / 2; const e = h.getContext("2d"); e.imageSmoothingQuality = "high"; e.drawImage(src, 0, 0, s / 2, s / 2); src = h; s /= 2; }
      q.drawImage(src, 0, 0, px, px); return (small[key] = c);
    }
    function shade(k, size) { const key = "s" + k + "@" + Math.round(size * dpr); if (small[key]) return small[key]; const s = pre(k, size); if (!s) return null; const c = document.createElement("canvas"); c.width = s.width; c.height = s.height; const q = c.getContext("2d"); q.drawImage(s, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = "#1b2b4a"; q.fillRect(0, 0, c.width, c.height); return (small[key] = c); }
    // 바닥 (x, y) 에 그림 세우기. span = 그림 한 변이 몇 칸
    function stand(q, k, x, y, span, o = {}) {
      const size = span * U, s = pre(k, size); if (!s) return; const an = o.anchor || [.5, .82], [px, py] = pt(x, y, o.z || 0);
      q.save(); q.translate(px, py); if (o.alpha != null) q.globalAlpha = o.alpha; if (o.sx) q.scale(o.sx, o.sy || 1); q.drawImage(s, -size * an[0], -size * an[1], size, size); q.restore();
    }
    function shadow(q, k, x, y, span, an = [.5, .82], al = .2) {
      const size = span * U, s = shade(k, size); if (!s) return; const [px, py] = pt(x, y);
      q.save(); q.translate(px, py); q.globalAlpha = al; q.transform(1, 0, -.75, -.2, 0, 0); q.drawImage(s, -size * an[0], -size * an[1], size, size); q.restore();
    }
    function quad(q, t, al0, al1, aw0, aw1, z = 0) { q.beginPath(); [[al0, aw0], [al1, aw0], [al1, aw1], [al0, aw1]].forEach(([a, b], i) => { const p = pt(...at(t, a, b), z); i ? q.lineTo(...p) : q.moveTo(...p); }); q.closePath(); }
    function pill(q, x, y, w, h, r) { q.beginPath(); q.roundRect(x - w / 2, y - h / 2, w, h, r == null ? h / 2 : r); }

    /* ---------- 바닥 ---------- */
    const miniSpan = (t) => (lot(t) ? PLOT.span * (t.corner ? CW / PLOT.w : 1) : A.mini(t.id).scale * 1.7), miniAnchor = (t) => (lot(t) ? PLOT.anchor : A.mini(t.id).anchor);
    const miniAt = (t) => { if (t.corner) { const far = DEEP / 2 - .035 - .03 - CW / 2; return [t.c[0] - far, t.c[1] + far]; } if (!lot(t)) return at(t, 0, .36); const long = DEEP / 2 - .035 - PLOT.inset - PLOT.w / 2; return at(t, 0, long); }; // 땅의 뒤 꼭짓점이 칸의 뒤 꼭짓점에 맞음
    // 미니어처가 서는 때(사용자 결정 2026-12-26): 도시는 랜드마크(4단계)를 지었을 때, 관광지는 산 뒤에만. 살 수 없는 칸은 늘 보임
    // 부동산이 아닌 칸(사용자 결정 2026-12-26): 찬스는 미니어처 없음, 국세청 · 마카오는 차례인 말이 그 칸에 있는 동안만 솟아오름. 모서리(출발 · 리조트 · 올림픽 · 공항)는 늘 보임
    const POPUP = { tax: 1, casino: 1 }, FLAT = { chance: ["?", "#ffc93c", "#f09a12"], tax: ["%", "#8a97a8", "#5b687a"], casino: ["★", "#e0563f", "#a92c37"] }, rise = {};
    const here = (t) => !!view && view.phase !== "end" && view.players[view.turn] && view.players[view.turn].alive && view.players[view.turn].pos === t.i;
    const shown = (t) => { if (P.get(t.id).type === "chance") return false; if (POPUP[P.get(t.id).type]) return here(t); if (!P.buyable(t.id)) return true; const o = view && view.own[t.i]; return !!o && (P.get(t.id).type !== "city" || o.lv === 4); };
    const bldAt = (t) => at(t, 0, .27); // 건물 단계(토지 포함)는 이름 띠 위쪽 바닥에
    function drawBase() {
      if (!base) base = document.createElement("canvas"); base.width = cv.width; base.height = cv.height; const q = base.getContext("2d"); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.imageSmoothingQuality = "high";
      { const [gx, gy] = pt(0, 0), r = U * 11, gr = q.createRadialGradient(gx, gy, U * 3, gx, gy, r); gr.addColorStop(0, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = gr; q.save(); q.translate(gx, gy); q.scale(1, .62); q.translate(-gx, -gy); q.fillRect(gx - r, gy - r, r * 2, r * 2); q.restore(); } // 판 뒤 환한 빛(하늘에서 판이 도드라지게)
      const b = A.board, s = U / b.ppu; if (img.board) { // 판이 책상 위에 떠 있는 그림자
        q.save(); q.shadowColor = "rgba(8,28,62,.5)"; q.shadowBlur = .9 * U * dpr; q.shadowOffsetY = .45 * U * dpr; q.drawImage(img.board, cx - b.origin[0] * s, cy - b.origin[1] * s, img.board.width * s, img.board.height * s); q.restore();
      }
      // 칸: 흰 바닥 + 그룹 색 띠. 주인이 있으면 바닥에 주인 색 테두리(그룹 색을 덮지 않음), 특수 칸은 한 가지 색 + 큰 표시(점선 · 겹테두리 없음)
      T.forEach((t) => {
        const p = place(t.i), o = view && view.own[t.i], grp = p.group && P.GROUPS[p.group], f = FLAT[P.get(t.id).type], hw = t.w / 2 - .035, e = DEEP / 2 - .035;
        // 판 그림의 도자기 칸(둥근 모서리 · 옆면 · 그늘)이 비치도록 곱하기로 물들임
        const paint = (a0, a1, c0, c1) => { const [x0, y0] = pt(...at(t, 0, a0)), [x1, y1] = pt(...at(t, 0, a1)), gr = q.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); q.save(); q.globalCompositeOperation = "multiply"; q.fillStyle = gr; quad(q, t, -hw, hw, a0, a1); q.fill(); q.restore(); };
        if (t.corner) return plane(q, lie(t), 0, -DEEP / 2 + .035 + CB / 2, (q) => { const w = DEEP * 100 - 10, h = CB * 100, g = q.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, "#24497f"); g.addColorStop(1, "#12294f"); q.fillStyle = g; pill(q, 0, 0, w, h, 7); q.fill(); q.strokeStyle = "#e0b75e"; q.lineWidth = 2.6; pill(q, 0, 0, w - 10, h - 10, 4); q.stroke(); });
        if (f && f[0] === "?" && img.chance) return plane(q, t, 0, 0, (q) => { const w = hw * 200, h = e * 200; q.beginPath(); q.roundRect(-w / 2, -h / 2, w, h, 7); q.clip(); q.drawImage(img.chance, -w / 2, -h / 2, w, h); }); // 찬스: 사용자 제작 바닥 그림(board/chance-tile.webp)
        const art = f && img["f:" + P.get(t.id).type]; if (art) { // 마카오 · 국세청: 이름 띠 + 사용자 제작 바닥 그림(board/macau-tile · tax-tile.webp)
          paint(-e, -e + BAND, f[2], f[2]); plane(q, t, 0, BAND / 2, (q) => { const w = hw * 200, h = (e * 2 - BAND) * 100; q.beginPath(); q.roundRect(-w / 2, -h / 2, w, h, 6); q.clip(); q.drawImage(art, -w / 2, -h / 2, w, h); }); return;
        }
        if (f) { paint(-e, e, f[2], f[1]); const big = f[0] === "?", [x, y] = pt(...at(t, 0, big ? 0 : .3)); q.save(); q.translate(x, y); q.scale(1, .86); ink(q, f[0], U * .03, U * (big ? .98 : .66), "rgba(60,30,0,.3)", U * .05); q.restore(); }
        else { const c = o && A.SEATS[o.o].color; if (c) { paint(-e + BAND, e, mix(c, "#ffffff", .62), mix(c, "#ffffff", .78)); q.save(); q.lineJoin = "round"; q.lineWidth = Math.max(2, U * .11); q.strokeStyle = c; quad(q, t, -hw + .07, hw - .07, -e + BAND + .07, e - .07); q.stroke(); q.lineWidth = Math.max(1, U * .03); q.strokeStyle = "rgba(255,255,255,.75)"; quad(q, t, -hw + .15, hw - .15, -e + BAND + .15, e - .15); q.stroke(); q.restore(); } paint(-e, -e + BAND, mix(grp.color, "#000000", .12), grp.color); }
      });
      T.forEach((t) => { if (!shown(t) || POPUP[P.get(t.id).type]) return; shadow(q, lotKey(t), ...miniAt(t), miniSpan(t), miniAnchor(t)); });
      if (view) T.forEach((t) => { const o = view.own[t.i]; if (!o || shown(t)) return; if (!o.lv) shadow(q, bld(t.id, 0, o.o), ...bldAt(t), LAND, A.BUILD_ANCHOR); else for (let k = 0; k < o.lv; k++) { const [al, aw, sp] = SMALL[k]; shadow(q, bld(t.id, k + 1, o.o), ...at(t, al, aw), sp, A.BUILD_ANCHOR); } });
      // 이름표는 따로 한 장 — 미니어처에 가리지 않게 위에 덮음
      if (!tags) tags = document.createElement("canvas"); tags.width = cv.width; tags.height = cv.height; const l = tags.getContext("2d"); l.setTransform(dpr, 0, 0, dpr, 0, 0); T.forEach((t) => label(l, t));
    }
    /* 건물 단계(사용자 2026-12-26 「단계마다 하나씩 조그마한게 쌓여가는 느낌」): 0 = 토지 그림, 1~3 = 작은 건물이 하나씩 늘어 나란히 섬(앞에서 뒤로 에어비앤비 · 부티크 · 그랜드 — 뒤가 높아 서로 가리지 않음).
       4 = 랜드마크: 작은 건물이 사라지고(raze) 도시 미니어처가 등장. 단계를 건너뛰어 지어도 그 단계까지 모두 섬 */
    const LAND = 1.72, SMALL = [[0, -.1, .98], [0, .31, .98], [0, .71, 1.06]], had = {}, grow = {}, razing = {}; // SMALL = [칸 방향, 안쪽 방향, 그림 한 변], had = 지금 서 있는 수, grow = 이 수부터 새로 내려옴
    function smalls(q, t, o, n, now) {
      const t0 = pulse[t.i], rz = razing[t.i];
      for (let k = n - 1; k >= 0; k--) { const [al, aw, sp] = SMALL[k]; let z = 0, sx = 1, sy = 1;
        if (rz) { const u = Math.min(1, Math.max(0, (now - rz.t0 - (n - 1 - k) * rz.gap) / rz.ms)); if (u >= 1) continue; sx = 1 + .25 * Math.sin(u * Math.PI) - u * u; sy = 1 + .2 * Math.sin(u * Math.PI) - u * u; }
        else if (t0 && k >= (grow[t.i] || 0)) { const u = (now - t0 - (k - (grow[t.i] || 0)) * 150) / 380; if (u < 0) continue; if (u < 1) z = 1.5 * (1 - u * u); else if (u < 1.6) { const v = (u - 1) / .6; sy = 1 - .22 * Math.sin(v * Math.PI) * (1 - v); sx = 1 + .14 * Math.sin(v * Math.PI) * (1 - v); } }
        stand(q, bld(t.id, k + 1, o.o), ...at(t, al, aw), sp, { z, sx, sy, anchor: A.BUILD_ANCHOR }); }
      if (t0 && now - t0 > 940) delete pulse[t.i]; if (!pulse[t.i] && !rz) had[t.i] = n;
    }
    // 랜드마크를 놓기 바로 앞: 서 있던 작은 건물이 뒤에서부터 톡톡 사라짐. 끝나면 칸이 비어 있고, 이어서 미니어처가 등장. 아무것도 없었으면 바로 끝남
    async function raze(i) {
      const n = had[i] || 0, t = T[i]; if (!n || still) return; const gap = 90 / speed, ms = 230 / speed; razing[i] = { t0: performance.now(), n, gap, ms }; ask();
      SMALL.slice(0, n).forEach(([al, aw], k) => setTimeout(() => { const [x, y] = pt(...at(t, al, aw)); puff(x, y - U * .1, "#fff4dc", 5, .55); }, (n - 1 - k) * gap + ms * .6)); await tween((ms + gap * (n - 1)) * speed, () => {});
    }
    const money = (n) => (n >= 10000 ? (n / 10000).toFixed(n % 10000 ? 2 : 0).replace(/0+$/, "").replace(/\.$/, "") + "억" : n.toLocaleString("ko-KR") + "만");
    // 칸 바닥에 눕힌 글자: 판에 인쇄한 것처럼 칸의 방향 · 기울기를 따라감(화면에 띄운 이름표가 아님). 단위 1 = 판의 1/100칸
    function plane(q, t, al, aw, draw) {
      const [ox, oy] = pt(...at(t, al, aw)), [ax, ay] = pt(...at(t, al + 1, aw)), [bx, by] = pt(...at(t, al, aw + 1)); let xx = ax - ox, xy = ay - oy, yx = bx - ox, yy = by - oy;
      if (xx < 0) { xx = -xx; xy = -xy; } if (xx * yy - xy * yx < 0) { yx = -yx; yy = -yy; } // 글자가 왼쪽에서 오른쪽으로, 뒤집히지 않게
      q.save(); q.transform(xx / 100, xy / 100, yx / 100, yy / 100, ox, oy); draw(q); q.restore();
    }
    const NAME = { "universal-studios": "유니버설", "grand-canyon": "캐니언", ryokan: "료칸", disneyland: "디즈니", casino: "마카오", airport: "인천공항" }; CM.scene.NAME = NAME; // 판 위와 승리 직전 이름표에서 쓰는 짧은 이름
    // 눕힌 글자 한 줄: 윤곽선 없이 흰 글자 + 옅은 그늘. 칸보다 길면 가로만 살짝 좁힘
    function ink(q, s, y, px, dark = "rgba(10,20,45,.42)", d = 2.2, room = 0) { q.font = font(px, 700); q.textAlign = "center"; q.textBaseline = "middle"; const w = q.measureText(s).width; q.save(); if (room && w > room) q.scale(room / w, 1); q.fillStyle = dark; q.fillText(s, 0, y + d); q.fillStyle = "#fff"; q.fillText(s, 0, y); q.restore(); }
    // 모서리 이름: 바닥 띠 위에 눕힌 금색 글자(사용자가 견본 1번을 고름 2026-12-26 — 화면에 뜬 명패로 되돌리지 말 것)
    function gold(q, s, px, gap) { q.font = font(px, 700); q.textAlign = "center"; q.textBaseline = "middle"; if ("letterSpacing" in q) q.letterSpacing = gap + "px"; const x = "letterSpacing" in q ? gap / 2 : 0, g = q.createLinearGradient(0, -px / 2, 0, px / 2); g.addColorStop(0, "#fff3c8"); g.addColorStop(.5, "#ffd877"); g.addColorStop(1, "#d99f2f"); q.fillStyle = "rgba(3,10,28,.75)"; q.fillText(s, x, px * .1); q.fillStyle = g; q.fillText(s, x, px * .03); if ("letterSpacing" in q) q.letterSpacing = "0px"; }
    function label(q, t) {
      const p = P.get(t.id), x2 = view && t.i in view.x2, e = DEEP / 2 - .035;
      if (p.type !== "chance") {
        const s = NAME[t.id] || p.name, n = [...s].length;
        if (t.corner) return plane(q, lie(t), 0, -DEEP / 2 + .035 + CB / 2, (q) => gold(q, s, 41, n < 5 ? 5 : 1));
        else plane(q, t, 0, -e + BAND / 2, (q) => ink(q, s, 1, n <= 3 ? 36 : n === 4 ? 31 : 28, undefined, undefined, 88));
      }
      if (x2) plane(q, t, .2, e - .24, (q) => { q.fillStyle = "#d4403e"; pill(q, 0, 0, 46, 32); q.fill(); ink(q, "×2", 1, 25); });
    }
    let hotHeld = null; const lit = {}; // hotHeld: 발표 동안 불이 붙어 있는 칸(끝나면 null → 판의 상태를 그대로), lit: 불이 붙은 때
    const hotNow = () => hotHeld || (view && view.hot && view.hot.t) || [], hotAt = (i) => hotNow().includes(i);
    // 칸 테두리에 그림 띠를 두름(사용자 제작 그림). 네 변마다 띠를 기울여 붙이므로 불길은 늘 화면 위로 솟음. 뒤쪽 변부터 그림. frame = 몇 번째 장, shift = 흐르는 만큼(마디), tall = 높이(U), on = 켜진 만큼 0~1
    function wrap(q, t, im, { frame = 0, shift = 0, tall, on = 1, e = .03 }) {
      if (!im) return; const G = CM.assets.edge, a = t.w / 2 - e, b = DEEP / 2 - e, len = 4 * (a + b), step = len / Math.round(len / 1.25), sx0 = frame % 4 * G.w, sy0 = Math.floor(frame / 4) * G.h, soft = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
      const C = [[-a, -b], [a, -b], [a, b], [-a, b]], P = C.map((v) => pt(...at(t, ...v))), xs = P.map((v) => v[0]), tips = [xs.indexOf(Math.min(...xs)), xs.indexOf(Math.max(...xs))], sides = []; let d0 = 0;
      for (let k = 0; k < 4; k++) { const m = (k + 1) % 4, L = k % 2 ? 2 * b : 2 * a; sides.push({ L, d0, A: P[k], B: P[m], a: C[k], b: C[m], tip: [tips.includes(k), tips.includes(m)], y: P[k][1] + P[m][1] }); d0 += L; }
      for (const S of sides.sort((m, n) => m.y - n.y)) {
        const { L } = S, X = (S.B[0] - S.A[0]) / L, Y = (S.B[1] - S.A[1]) / L; // 이름 띠 위에서는 낮게(글자를 가리지 않음), 화면 왼쪽 · 오른쪽 끝 모서리에서는 잦아들게(띠가 잘린 듯 보이지 않음)
        const high = (d) => { const aw = S.a[1] + (S.b[1] - S.a[1]) * d / L; return (.36 + .64 * soft((aw + DEEP / 2 - BAND + .1) / .3)) * (S.tip[0] ? .3 + .7 * soft(d / .4) : 1) * (S.tip[1] ? .3 + .7 * soft((L - d) / .4) : 1); };
        for (let d = 0; d < L - 1e-6;) {
          const u = ((S.d0 + d) / step + shift + 64) % 1; let w = Math.min(L - d, (1 - u) * step + 1e-9, .3); if (Math.abs(high(d) - high(d + w)) + Math.abs(high(d) - high(d + w / 2)) > .01) w = Math.min(w, .035);
          if (Math.abs((S.d0 + d + w / 2) / len - .5) * 2 >= 1 - on) { const sw = w / step * G.w, x = S.A[0] + X * d, y = S.A[1] + Y * d; q.save(); q.transform(X * step / G.w, Y * step / G.w, 0, U * tall * high(d + w / 2) / G.base, x, y); q.drawImage(im, sx0 + Math.min(u * G.w, G.w - sw), sy0, sw, G.h, 0, -G.base, sw + .35, G.h); q.restore(); }
          d += w;
        }
      }
    }
    const edgePath = (q, t, e) => { const a = t.w / 2 - e, b = DEEP / 2 - e; q.beginPath(); [[-a, -b], [a, -b], [a, b], [-a, b]].forEach((v, n) => { const p = pt(...at(t, ...v)); n ? q.lineTo(...p) : q.moveTo(...p); }); q.closePath(); };
    // 인기 여행지 = 칸 테두리를 따라 타오르는 불길(사용자 결정 2026-12-26 「그 칸의 테두리에 효과」 — 칸 위에 불꽃 그림을 세우지 말 것). 건물 · 이름 · 말보다 먼저 그려 가리지 않음
    function hotEdge(q, t, now) {
      const move = !calm(), on = lit[t.i] == null || !move ? 1 : Math.min(1, (performance.now() - lit[t.i]) / 520);
      q.save(); q.lineJoin = "round"; edgePath(q, t, .03); q.strokeStyle = "#ff4a10"; [[.5, .1], [.26, .22], [.12, .8]].forEach(([w, o]) => { q.globalAlpha = o * on; q.lineWidth = U * w; q.stroke(); }); q.globalAlpha = 1;
      wrap(q, t, img.hotEdge, { frame: move ? Math.floor(now / 75 + t.i * 5) % CM.assets.edge.n : 0, shift: t.i * .37, tall: .62, on }); q.restore();
    }
    // 발표 때 날아가는 불꽃(사용자 제작 그림). (x, y) = 가운데, s = 높이
    function fire(q, x, y, s) {
      const im = img.hot; if (!im) return; const w = s * im.width / im.height, a = q.globalAlpha, g = q.createRadialGradient(x, y, 0, x, y, s * .8); g.addColorStop(0, "#ff9a3dcc"); g.addColorStop(1, "#ff5a1f00");
      q.save(); q.globalAlpha = a * .6; q.fillStyle = g; q.fillRect(x - s, y - s, s * 2, s * 2); q.globalAlpha = a; q.drawImage(im, 0, 0, im.width, im.height * .82, x - w / 2, y - s / 2, w, s * .82); q.restore();
    }
    // 올림픽 개최지 = 칸 테두리를 도는 파란빛 · 금빛 띠(사용자 제작 그림 — 칸에 성화 그림을 세우지 말 것, 오륜 마크는 상표라 쓰지 않음). 인기 여행지와 겹치면 불길 앞에 낮게
    let olyHeld = false; const litO = {}, olyAt = (i) => !olyHeld && !!view && view.oly.some((v) => v.t === i); // olyHeld: 성화 빛이 날아오는 동안은 아직 켜지 않음
    function olyEdge(q, t, now) {
      const move = !calm(), both = hotAt(t.i), on = litO[t.i] == null || !move ? 1 : Math.min(1, (performance.now() - litO[t.i]) / 620);
      q.save(); q.lineJoin = "round"; edgePath(q, t, .03); [["#4d9bff", .5, both ? 0 : .16], ["#1d5fe0", .2, .9], ["#ffe08a", .06, 1]].forEach(([c, w, o]) => { q.strokeStyle = c; q.globalAlpha = o * on; q.lineWidth = U * w; q.stroke(); }); q.globalAlpha = 1;
      wrap(q, t, img.olyEdge, { shift: move ? -now / 2600 % 1 : 0, tall: (both ? .5 : .72) * (move ? 1 + .1 * Math.sin(now / 700) : 1), on }); q.restore();
    }
    function beam(q, x, y, s, al) { const gr = q.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, "#fffdf0"); gr.addColorStop(.25, "#ffe58acc"); gr.addColorStop(1, "#ffb52a00"); q.globalAlpha = al; q.fillStyle = gr; q.fillRect(x - s, y - s, s * 2, s * 2); }
    // 개최: 올림픽 경기장에서 금빛이 날아와 닿으면 테두리가 한 바퀴 켜짐. olyHold() → 화면이 다가간 뒤 relay()
    const olyHold = () => { olyHeld = true; ask(); };
    async function relay(to) {
      const c = T.find((t) => P.get(t.id).type === "olympics"), [x0, y0] = pt(...c.c), [x, y] = pt(...T[to].c);
      push(620 / speed, (q, u) => { const v0 = ease(u); for (let k = 7; k >= 0; k--) { const v = Math.max(0, v0 - k * .03); beam(q, x0 + (x - x0) * v, y0 + (y - y0) * v - Math.sin(v * Math.PI) * U * 1.8, U * (.7 - k * .06), (1 - k / 8) * .9); } q.globalAlpha = 1; });
      await tween(620, () => {}); litO[to] = performance.now(); olyHeld = false; burst(x, y, "#ffd54a", 18); ask();
    }
    // 이기기 직전(js/alert.js): 막아야 할 칸이 붉게 숨 쉬고, 그 위에 느낌표 표지가 떠 있음
    // 컬러 독점의 노란 테두리. 인기 여행지 · 올림픽과 겹치면 그 안쪽(이름 띠를 뺀 바닥)으로 들여 모두 보이게
    function crown(q, t, now) { const deep = hotAt(t.i) || olyAt(t.i), e = deep ? .2 : .03, lo = -DEEP / 2 + (deep ? BAND + .16 : .03); q.save(); q.globalAlpha = .45 + .35 * Math.sin(now / 380); q.strokeStyle = "#ffd54a"; q.lineWidth = U * .06; quad(q, t, -t.w / 2 + e, t.w / 2 - e, lo, DEEP / 2 - e); q.stroke(); q.restore(); }
    const shadeOf = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.round(v * .62); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
    const mix = (a, b, u) => { const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), m = h(a), n = h(b); return `rgb(${m.map((v, i) => Math.round(v + (n[i] - v) * u)).join(",")})`; };

    /* ---------- 매 장면 ---------- */
    function flag(q, x, y, col, now) { q.strokeStyle = "#7b6a4c"; q.lineWidth = Math.max(1, U * .03); q.beginPath(); q.moveTo(x, y); q.lineTo(x, y - U * .52); q.stroke(); const w = U * .3, h = U * .19, s = Math.sin(now / 300 + x) * U * .025; q.fillStyle = col; q.beginPath(); q.moveTo(x, y - U * .52); q.quadraticCurveTo(x + w * .5, y - U * .52 - s, x + w, y - U * .52 + s + h * .2); q.lineTo(x + w * .8, y - U * .52 + h * .6); q.lineTo(x + w, y - U * .52 + h + s); q.quadraticCurveTo(x + w * .5, y - U * .52 + h - s, x, y - U * .52 + h); q.fill(); q.strokeStyle = "rgba(255,255,255,.8)"; q.lineWidth = .8; q.stroke(); }
    const seeded = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const FXB = { // 미니어처 뒤
      aurora(q, x, y, s, now) { // 봉우리 뒤에서 일렁이는 오로라 그림: 세로로 잘게 나눠 물결처럼 오르내리고 빛줄기가 번갈아 밝아짐
        const im = img.aurora; if (!im) return; const t = now / 1500, w = s * .92, h = w * im.height / im.width, n = 48, sw = im.width / n, dw = w / n, x0 = x - w / 2, y0 = y - s * .36 - h * .62; q.save();
        for (let i = 0; i < n; i++) { const u = i / n; q.globalAlpha = .8 + .2 * Math.sin(u * 9 - t * 1.3); const k = 1 + .07 * Math.sin(u * 7 + t); q.drawImage(im, i * sw, 0, sw, im.height, x0 + i * dw, y0 + h * (1 - k) + Math.sin(u * 5.5 - t) * h * .045, dw + .4, h * k); }
        q.restore();
      },
    };
    const FXF = { // 미니어처 앞
      petals(q, x, y, s, now) { q.fillStyle = "#ffc3d6"; for (let i = 0; i < 9; i++) { const t = (now / 5200 + seeded(i, 3)) % 1; q.globalAlpha = Math.sin(t * Math.PI); q.beginPath(); q.ellipse(x + (seeded(i, 4) - .5) * s * .6 + Math.sin(t * 6 + i) * s * .04, y - s * .38 + t * s * .42, s * .011, s * .007, t * 6 + i, 0, 7); q.fill(); } q.globalAlpha = 1; },
      steam(q, x, y, s, now) { for (let i = 0; i < 4; i++) { const t = (now / 3200 + i / 4) % 1; q.globalAlpha = .5 * Math.sin(t * Math.PI); q.fillStyle = "#fff"; q.beginPath(); q.arc(x + s * (.0 + Math.sin(t * 4 + i) * .02), y + s * (.03 - t * .22), s * (.02 + t * .025), 0, 7); q.fill(); } q.globalAlpha = 1; },
      mirror(q, x, y, s, now) { q.save(); q.beginPath(); q.ellipse(x, y, s * .235, s * .137, 0, 0, 7); q.clip(); for (let i = 0; i < 3; i++) { const u = ((now / 14000 + i / 3) % 1) * 1.6 - .8; q.fillStyle = i % 2 ? "rgba(120,190,235,.32)" : "rgba(255,255,255,.6)"; q.beginPath(); q.ellipse(x + u * s * .3, y + (i - 1) * s * .06, s * .08, s * .018, 0, 0, 7); q.fill(); } q.restore(); },
      train(q, x, y, s, now) { // 산자락을 도는 빨간 산악열차 + 눈
        const u = s / 2; const pos = (a) => [x + Math.cos(a) * .42 * u * K + Math.sin(a) * .42 * u * K, y + (Math.cos(a) - Math.sin(a)) * .42 * u * K * SY - .1 * SZ * u];
        const c = -1.35 + Math.sin(now / 4200) * .75, sg = Math.cos(now / 4200) >= 0 ? 1 : -1; q.lineCap = "round";
        for (let k = 0; k < 3; k++) { const a = c - sg * k * .33, p = pos(a - .11), e = pos(a + .11); q.strokeStyle = "#a92c2a"; q.lineWidth = u * .1; q.beginPath(); q.moveTo(...p); q.lineTo(...e); q.stroke(); q.strokeStyle = "#e2463f"; q.lineWidth = u * .075; q.beginPath(); q.moveTo(p[0], p[1] - u * .025); q.lineTo(e[0], e[1] - u * .025); q.stroke(); q.strokeStyle = "#e9f5fb"; q.lineWidth = u * .025; q.setLineDash([u * .025, u * .03]); q.beginPath(); q.moveTo(p[0], p[1] - u * .015); q.lineTo(e[0], e[1] - u * .015); q.stroke(); q.setLineDash([]); }
        q.fillStyle = "#fff"; for (let i = 0; i < 10; i++) { const t = (now / 3600 + seeded(i, 7)) % 1; q.globalAlpha = .9 * Math.sin(t * Math.PI); q.beginPath(); q.arc(x + (seeded(i, 8) - .5) * s * .45 + Math.sin(t * 5 + i) * s * .02, y - s * .5 + t * s * .5, s * .007 + .4, 0, 7); q.fill(); } q.globalAlpha = 1;
      },
    };
    function drawMini(q, t, now) {
      const m = A.mini(t.id), o = view && view.own[t.i], lv = o ? o.lv : 0, [x, y] = miniAt(t), span = miniSpan(t), [px, py] = pt(x, y), s = (lot(t) ? PLOT.art * span / PLOT.span : span) * U;
      if (FLAT[P.get(t.id).type]) { // 도착하면 솟아오르고, 차례가 끝나면 사라짐
        if (!shown(t)) { delete rise[t.i]; return; } if (!rise[t.i]) rise[t.i] = now; const u = Math.min(1, (now - rise[t.i]) / 480), e = 1 - Math.pow(1 - u, 3), b = u < 1 ? Math.sin(u * Math.PI) * .18 : 0;
        q.save(); q.globalAlpha = Math.min(1, u * 2.2); stand(q, "m:" + t.id, x, y, span, { anchor: m.anchor, sx: .6 + .4 * e - b * .3, sy: .25 + .75 * e + b }); q.restore(); if (u < 1) ask(); return;
      }
      if (!shown(t)) {
        if (o && lv) smalls(q, t, o, lv, now); else if (o) { had[t.i] = 0; const u = pulse[t.i] ? Math.min(1, (now - pulse[t.i]) / 520) : 1, d = u < 1 ? Math.pow(1 - u, 2) * 1.6 : 0; if (u >= 1) delete pulse[t.i]; stand(q, bld(t.id, 0, o.o), ...bldAt(t), LAND, { z: d, anchor: A.BUILD_ANCHOR }); }
        return;
      }
      if (razing[t.i]) return smalls(q, t, o, razing[t.i].n, now); if (lv === 4 && !(falling && falling.t === t)) had[t.i] = 3;
      if (FXB[m.fx]) FXB[m.fx](q, px, py, s, now);
      if (m.fx === "spin" && img.spin) { const f = Math.floor(now / 160) % A.spin.frames, z = A.spin.size; q.drawImage(img.spin, f % A.spin.cols * z, Math.floor(f / A.spin.cols) * z, z, z, px - s * m.anchor[0], py - s * m.anchor[1], s, s); }
      else { const pop = pulse[t.i]; let sx = 1, sy = 1; if (pop) { const u = Math.min(1, (now - pop) / 520); if (u >= 1) delete pulse[t.i]; sy = 1 + .28 * Math.sin(u * Math.PI * 2.5) * (1 - u); sx = 1 - .12 * Math.sin(u * Math.PI * 2.5) * (1 - u); } const fu = falling && falling.t === t ? (now - falling.t0) / falling.ms : 1; stand(q, lotKey(t), x, y, span, { anchor: miniAnchor(t), sx, sy, z: fu < 1 ? 7 * (1 - Math.max(0, fu) * Math.max(0, fu)) : 0 }); }
      if (FXF[m.fx]) FXF[m.fx](q, px, py, s, now);
      if (o) flag(q, ...pt(...at(t, -t.w / 2 + .17, -.34)), A.SEATS[o.o].color, now);
    }
    // 컬러 독점: 같은 색 도시를 판 바깥쪽에서 한 줄로 이음(가운데로 빛이 지나감)
    const GROUP = {}; T.forEach((t) => { const p = place(t.i); if (p.type === "city") (GROUP[p.group] = GROUP[p.group] || []).push(t); });
    function links(q, now) {
      if (!view || !view.own) return; for (const g in GROUP) {
        const a = GROUP[g]; if (!G.monopoly(view, a[0].i)) continue; const off = (t) => pt(t.c[0] + t.o[0] * (DEEP / 2 + .1), t.c[1] + t.o[1] * (DEEP / 2 + .1)), A0 = off(a[0]), A1 = off(a[a.length - 1]), col = P.GROUPS[g].color; q.save(); q.lineCap = "round";
        [["#fff", .2], ["#e8b93c", .15], [col, .09]].forEach(([c, w]) => { q.strokeStyle = c; q.lineWidth = Math.max(1.5, U * w); q.beginPath(); q.moveTo(...A0); q.lineTo(...A1); q.stroke(); });
        if (!still) { const u = (now / 1700) % 1, x = A0[0] + (A1[0] - A0[0]) * u, y = A0[1] + (A1[1] - A0[1]) * u; q.fillStyle = "#fffbe0"; q.shadowColor = "#ffd54a"; q.shadowBlur = 12 * dpr; q.globalAlpha = Math.sin(u * Math.PI); q.beginPath(); q.arc(x, y, U * .08, 0, 7); q.fill(); } q.restore();
      }
    }
    // 인기 여행지가 바뀔 때: hotHold(옛 도시) 로 옛 불길을 붙여 둔 채 발표 → hot() 에서 옛 불길이 연기로 꺼지고, 가운데의 불꽃이 새 도시로 날아가 테두리에 옮겨붙음
    const hotHold = (from) => { hotHeld = from.slice(); ask(); };
    async function hot(from, to) {
      from.forEach((i) => { const [x, y] = pt(...T[i].c); puff(x, y, "#8b8f98", 9, 1.1); }); hotHeld = []; const [mx, my] = pt(0, 0);
      await Promise.all(to.map(async (i, n) => {
        const [x, y] = pt(...T[i].c); await tween(1 + n * 130, () => {});
        push(560 / speed, (q, u) => { const e = ease(u); for (let k = 5; k >= 0; k--) { const v = Math.max(0, e - k * .04); q.globalAlpha = (1 - k / 6) * .9; fire(q, mx + (x - mx) * v, my + (y - my) * v - Math.sin(v * Math.PI) * U * 1.6, U * (2.2 - 1.3 * v) * (1 - k * .1)); } q.globalAlpha = 1; });
        await tween(560, () => {}); lit[i] = performance.now(); if (hotHeld) hotHeld.push(i); burst(x, y, "#ff8a2b", 14); ask();
      }));
      await tween(420, () => {}); hotHeld = null; ask();
    }
    const CHARS = Object.keys(CM.characters.CHARS);
    function drawToken(q, k, now) {
      const v = tokens[k]; if (!v || v.hide) return; const [px, py] = pt(v.x, v.y), cur = view && view.turn === k && view.phase !== "end", ch = (view && view.players[k] && view.players[k].char) || CHARS[k], sc = snug(v), span = (A.PAWN_SPAN[ch] || 1.4) * sc, R = span * U, br = U * .29 * sc, bh = U * .075 * sc, c = A.SEATS[k].color; // 크기는 1.6(너무 큼)과 1.1(너무 작음) 사이(사용자 2026-12-26)
      q.fillStyle = "rgba(12,26,52,.3)"; q.beginPath(); q.ellipse(px + br * .32, py + br * .2, br * 1.12, br * .47, 0, 0, 7); q.fill(); // 빛은 왼쪽 위 → 그림자는 오른쪽 아래
      if (cur) { const u = (now / 1100) % 1; q.save(); q.translate(px, py); q.scale(1, SY); q.strokeStyle = A.SEATS[k].color; q.globalAlpha = 1 - u; q.lineWidth = U * .06; q.beginPath(); q.arc(0, 0, U * (.26 + u * .34), 0, 7); q.stroke(); q.restore(); }
      const [, ry] = pt(v.x, v.y, v.z || 0); q.globalAlpha = v.alpha == null ? 1 : v.alpha; // 두께가 있는 자리 색 원형 받침(같은 캐릭터를 골라도 구분됨): 옆면 → 윗면 → 밝은 테
      q.fillStyle = mix(c, "#0c1a34", .42); q.beginPath(); q.ellipse(px, ry + bh, br, br * .41, 0, 0, Math.PI); q.lineTo(px - br, ry); q.ellipse(px, ry, br, br * .41, 0, Math.PI, 0, true); q.closePath(); q.fill();
      q.fillStyle = c; q.beginPath(); q.ellipse(px, ry, br, br * .41, 0, 0, 7); q.fill(); q.strokeStyle = mix(c, "#ffffff", .6); q.lineWidth = Math.max(1, U * .035); q.stroke();
      q.fillStyle = "rgba(12,26,52,.22)"; q.beginPath(); q.ellipse(px + br * .1, ry + br * .03, br * .6, br * .22, 0, 0, 7); q.fill(); q.globalAlpha = 1; // 발밑 그림자
      const st = Math.min(.16, (v.z || 0) * .22); stand(q, v.back && img["cb:" + ch] ? "cb:" + ch : "c:" + ch, v.x, v.y, span, { anchor: A.PAWN_ANCHOR[ch], z: v.z || 0, sx: (v.flip ? -1 : 1) * (1 - st * .5 + (v.sq || 0) * .17), sy: 1 + st - (v.sq || 0) * .24, alpha: v.alpha }); // 뛸 때 살짝 길어지고 착지하면 눌림
      if (cur && !v.moving) { const yy = py - R * .8 - U * .12 - Math.abs(Math.sin(now / 330)) * U * .1; q.fillStyle = A.SEATS[k].color; q.strokeStyle = "#fff"; q.lineWidth = 1.6; q.beginPath(); q.moveTo(px - U * .13, yy); q.lineTo(px + U * .13, yy); q.lineTo(px, yy + U * .17); q.closePath(); q.fill(); q.stroke(); }
    }
    // 가운데 바다: 지나가는 구름 그림자 + 물비늘(판 그림 위에 얹는 움직임)
    const INNER = H - DEEP - .35;
    // 판 가운데 그림: art = 사용자가 만든 나침반 바다(board/center.webp, 위에서 본 정사각형 그림의 가운데 마름모를 판 바닥에 눕힘 · 나침반 N 이 화면 위쪽), 아래는 주소 ?mid= 로만 보는 시안. map = 판 그림의 세계지도 그대로, compass = 깊은 바다 + 금빛 나침반, emblem = 남색 판 + 금빛 로고, calm = 지도를 가라앉힘
    let midKind = "art"; try { midKind = new URLSearchParams(location.search).get("mid") || localStorage.getItem("cm.mid") || "art"; } catch (e) {}
    function middle(q) {
      if (midKind === "map") return; const R = (H - DEEP - .12) * Math.SQRT2, dia = (r) => { q.beginPath(); q.moveTo(-r, 0); q.lineTo(0, -r); q.lineTo(r, 0); q.lineTo(0, r); q.closePath(); };
      q.save(); q.transform(U, 0, 0, SY * U, cx, cy); // 판 바닥 평면(가로세로는 화면 방향 그대로)
      if (midKind === "art") { if (img.center) { q.save(); dia(R); q.clip(); q.drawImage(img.center, -R, -R, R * 2, R * 2); q.restore(); q.strokeStyle = "rgba(217,177,90,.75)"; q.lineWidth = .04; q.lineJoin = "round"; dia(R - .02); q.stroke(); } q.restore(); return; }
      if (midKind === "calm") { dia(R); q.fillStyle = "rgba(15,48,96,.5)"; q.fill(); q.restore(); return; }
      const gr = q.createRadialGradient(0, -R * .2, R * .1, 0, 0, R); if (midKind === "emblem") { gr.addColorStop(0, "#2a5490"); gr.addColorStop(1, "#0f2546"); } else { gr.addColorStop(0, "#3fa6d8"); gr.addColorStop(.55, "#1f78b8"); gr.addColorStop(1, "#125a98"); }
      dia(R); q.fillStyle = gr; q.fill(); q.lineJoin = "round"; q.strokeStyle = "#d9b15a"; q.lineWidth = .05; dia(R - .28); q.stroke(); q.lineWidth = .02; q.globalAlpha = .7; dia(R - .42); q.stroke(); q.globalAlpha = 1;
      if (midKind === "compass") {
        const r = 3.1; q.strokeStyle = "#f3d98c"; [[r, .05, .9], [r * .86, .02, .6], [r * .5, .02, .5]].forEach(([a, w, al]) => { q.globalAlpha = al; q.lineWidth = w; q.beginPath(); q.arc(0, 0, a, 0, 7); q.stroke(); });
        q.globalAlpha = .55; q.lineWidth = .025; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, r0 = i % 4 ? r * .92 : r * .86; q.beginPath(); q.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); q.lineTo(Math.cos(a) * r, Math.sin(a) * r); q.stroke(); } q.globalAlpha = 1;
        const star = (len, wd, rot, c1, c2) => { for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2, ax = Math.cos(a), ay = Math.sin(a), bx = Math.cos(a + Math.PI / 4) * wd, by = Math.sin(a + Math.PI / 4) * wd, dx = Math.cos(a - Math.PI / 4) * wd, dy = Math.sin(a - Math.PI / 4) * wd; q.fillStyle = c1; q.beginPath(); q.moveTo(0, 0); q.lineTo(bx, by); q.lineTo(ax * len, ay * len); q.closePath(); q.fill(); q.fillStyle = c2; q.beginPath(); q.moveTo(0, 0); q.lineTo(dx, dy); q.lineTo(ax * len, ay * len); q.closePath(); q.fill(); } };
        star(r * .62, .36, Math.PI / 4, "#e9c46a", "#b98a2e"); star(r * .98, .5, 0, "#fff3c4", "#d9a93a"); q.fillStyle = "#0f2546"; q.beginPath(); q.arc(0, 0, .2, 0, 7); q.fill(); q.fillStyle = "#f3d98c"; q.beginPath(); q.arc(0, 0, .1, 0, 7); q.fill();
        q.fillStyle = "#fff3c4"; q.font = `700 .62px "Bebas Neue", "Do Hyeon", sans-serif`; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText("N", 0, -r - .5);
      } else {
        q.textAlign = "center"; q.textBaseline = "middle"; q.fillStyle = "#f3d98c"; q.font = `400 1.9px "Bebas Neue", "Do Hyeon", sans-serif`; q.fillText("CREW MARBLE", 0, .1, R * 1.25);
        q.font = `400 .5px "Bebas Neue", "Do Hyeon", sans-serif`; q.globalAlpha = .8; q.fillText("W O R L D   T O U R", 0, -1.35); q.globalAlpha = 1; q.strokeStyle = "#d9b15a"; q.lineWidth = .04; [[-1, 1.25], [1, 1.25]].forEach(([sx, y]) => { q.beginPath(); q.moveTo(sx * .5, y); q.lineTo(sx * 3, y); q.stroke(); }); q.beginPath(); q.arc(0, 1.25, .12, 0, 7); q.fill();
      }
      q.restore();
    }
    function sea(q, now) {
      if (calm()) return; q.save(); q.beginPath(); [[-INNER, -INNER], [INNER, -INNER], [INNER, INNER], [-INNER, INNER]].forEach(([x, y], i) => { const p = pt(x, y); i ? q.lineTo(...p) : q.moveTo(...p); }); q.closePath(); q.clip();
      for (let i = 0; i < 3; i++) { const u = ((now / 46000 + i / 3) % 1) * 2.6 - 1.3, [x, y] = pt(u * INNER * 1.2, (seeded(i, 5) - .5) * INNER * 1.3 - u * INNER * .4), r = U * (2.1 + i * .5), gr = q.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(16,52,104,.17)"); gr.addColorStop(1, "rgba(16,52,104,0)"); q.fillStyle = gr; q.save(); q.translate(x, y); q.scale(1, .5); q.translate(-x, -y); q.fillRect(x - r, y - r, r * 2, r * 2); q.restore(); }
      q.fillStyle = "#fff"; for (let i = 0; i < 54; i++) { const tw = Math.sin(now / 620 + i * 2.4); if (tw < .15) continue; const [x, y] = pt((seeded(i, 1) - .5) * INNER * 1.9 + Math.sin(now / 5000 + i) * .08, (seeded(i, 2) - .5) * INNER * 1.9), w = U * (.07 + seeded(i, 3) * .1) * tw; q.globalAlpha = (tw - .15) * .75; q.beginPath(); q.ellipse(x, y, w, Math.max(.6, U * .012), 0, 0, 7); q.fill(); }
      q.restore(); q.globalAlpha = 1;
    }
    // 도착한 칸: 바닥이 눌렸다가 올라오며 금빛 테두리가 번짐
    const pressed = {}, TILE = (q, t, out = 0) => quad(q, t, -t.w / 2 - out, t.w / 2 + out, -DEEP / 2 - out, DEEP / 2 + out);
    function drawPress(q, t, now) {
      const u = (now - pressed[t.i]) / 620; if (u >= 1) return void delete pressed[t.i]; if (u < 0) return;
      const d = U * .13 * (u < .16 ? u / .16 : Math.pow(1 - (u - .16) / .84, 2) * Math.cos((u - .16) * 7)), al = Math.sin(Math.min(1, u * 1.15) * Math.PI);
      q.save(); TILE(q, t, -.02); q.save(); q.clip(); q.fillStyle = "#16304f"; q.fill(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(base, 0, Math.round(d * dpr)); q.restore(); q.globalAlpha = al * .5; q.fillStyle = "#ffe27a"; q.fill();
      q.globalAlpha = 1 - u; q.strokeStyle = "#ffcf33"; q.lineWidth = U * .09 * (1 - u) + 1; TILE(q, t, u * .55); q.stroke(); q.restore();
    }
    // 랜드마크가 하늘에서 내려와 놓임: 내려오는 빛기둥 + 그림자, 놓인 뒤 번지는 충격 고리
    let falling = null;
    function drawFall(q, now) {
      const u = (now - falling.t0) / falling.ms, t = falling.t, [x, y] = pt(...miniAt(t)); if (u >= 2.6) { falling = null; return; }
      const a = u < 1 ? Math.min(1, u * 2) : Math.max(0, 1 - (u - 1) / 1.6), w = U * (1.05 + .1 * Math.sin(now / 90)), gr = q.createLinearGradient(0, y - U * 9, 0, y); gr.addColorStop(0, "rgba(255,240,180,0)"); gr.addColorStop(1, "rgba(255,228,130,.85)");
      q.save(); q.globalAlpha = a; q.fillStyle = gr; q.beginPath(); q.moveTo(x - w * .7, y - U * 9); q.lineTo(x + w * .7, y - U * 9); q.lineTo(x + w, y); q.ellipse(x, y, w, w * SY, 0, 0, Math.PI); q.closePath(); q.fill(); q.restore();
      if (u > 1) { const v = (u - 1) / 1.6; [0, .22].forEach((z) => { const r = Math.max(0, v - z); if (!r) return; q.save(); q.translate(x, y); q.scale(1, SY); q.globalAlpha = Math.max(0, 1 - r * 1.3); q.strokeStyle = z ? "#fff" : "#ffd54a"; q.lineWidth = U * .16 * (1 - r); q.beginPath(); q.arc(0, 0, U * (.8 + r * 3.4), 0, 7); q.stroke(); q.restore(); }); }
    }
    async function landmark(i) { await raze(i); delete razing[i]; falling = { t: T[i], t0: performance.now(), ms: 460 / speed }; dirty = true; await tween(460, () => {}); if (falling) falling.t0 = Math.min(falling.t0, performance.now() - falling.ms); const [x, y] = pt(...miniAt(T[i])); puff(x, y, "#f3e6cc", 9, 1.3); burst(x, y - U * .5, "#ffd54a", 24); }
    function fade(i, al) { tokens.forEach((v, k) => { if (view.players[k] && view.players[k].pos === i) v.alpha = al < 1 ? al : null; }); ask(); }
    function frame(now) {
      raf = 0; const busy = anims.size || floats.length || bits.length;
      if (!busy && !dirty && now - last < 40) return ask(); last = now;
      if (dirty) { drawBase(); dirty = false; }
      [...anims].forEach((a) => a(now));
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = "high";
      middle(g); sea(g, now); if (view && view.phase !== "end") { drawDeck(g); drawClock(g); }
      Object.keys(pressed).forEach((i) => drawPress(g, T[i], now)); if (falling) drawFall(g, now, 0);
      if (picks) T.forEach((t) => { // 고를 수 있는 칸은 환하게, 나머지는 어둡게
        const on = picks.includes(t.i); g.save(); quad(g, t, -t.w / 2 + .03, t.w / 2 - .03, -DEEP / 2 + .03, DEEP / 2 - .03); g.fillStyle = on ? (t.i === hover ? "#ffb91f" : "#ffe27a") : "#16304f"; g.globalAlpha = on ? (t.i === hover ? .9 : .5 + .25 * Math.sin(now / 260)) : .42; g.fill(); if (on) { g.globalAlpha = 1; g.strokeStyle = "#f0a51c"; g.lineWidth = Math.max(2, U * .05); g.stroke(); } g.restore();
      });
      if (focus != null) { const t = T[focus]; g.save(); g.strokeStyle = "#fff"; g.shadowColor = "#ffd54a"; g.shadowBlur = 14 * dpr; g.lineWidth = 3; quad(g, t, -t.w / 2 + .03, t.w / 2 - .03, -DEEP / 2 + .03, DEEP / 2 - .03); g.stroke(); g.restore(); }
      links(g, now); hotNow().forEach((i) => hotEdge(g, T[i], now)); if (view) view.oly.forEach((v) => olyAt(v.t) && olyEdge(g, T[v.t], now)); if (view && view.own) T.forEach((t) => view.own[t.i] && G.monopoly(view, t.i) && crown(g, t, now)); // 테두리는 모두 건물보다 먼저
      T.map((t) => { const [x, y] = miniAt(t); return [x - y, t]; }).sort((a, b) => a[0] - b[0]).forEach((e) => drawMini(g, e[1], now));
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tags, 0, 0); g.restore();
      if (picks && picks.length <= 12) picks.forEach((i) => { const [x, y] = pt(...miniAt(T[i])), yy = y - U * (1.5 + .12 * Math.sin(now / 200 + i)); g.fillStyle = "#ffcf33"; g.strokeStyle = "#7a4d00"; g.lineWidth = 2; g.lineJoin = "round"; g.beginPath(); g.moveTo(x - U * .24, yy - U * .3); g.lineTo(x + U * .24, yy - U * .3); g.lineTo(x, yy); g.closePath(); g.stroke(); g.fill(); });
      tokens.map((v, k) => [v.x - v.y, k]).sort((a, b) => a[0] - b[0]).forEach((e) => drawToken(g, e[1], now)); // 말은 늘 위에(찾기 쉽게)
     
      if (diceAt) drawDice(now); if (cardAt) drawFly(g);
      if (planeAt) { const s = planeAt.s * U, p = pre("plane", s); if (p) { g.save(); g.translate(planeAt.x, planeAt.y); if (planeAt.flip) g.scale(-1, 1); g.rotate(planeAt.r || 0); g.drawImage(p, -s / 2, -s / 2, s, s); g.restore(); } }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i], u = (now - b.t0) / b.ms; if (u >= 1) { bits.splice(i, 1); continue; } if (u < 0) continue; b.draw(g, u, now); }
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i], u = (now - f.t0) / 1500; if (u >= 1) { floats.splice(i, 1); continue; } if (u < 0) continue; g.globalAlpha = u > .7 ? (1 - u) / .3 : 1; g.font = font(f.size, 800); g.textAlign = "center"; g.lineJoin = "round"; g.strokeStyle = "#fff"; g.lineWidth = f.size * .28; const y = f.y - ease(Math.min(1, u * 1.6)) * U * .7; g.strokeText(f.text, f.x, y); g.fillStyle = f.color; g.fillText(f.text, f.x, y); g.globalAlpha = 1; }
      if (gfx === "high" && view && !still) T.forEach((t) => { const o = view.own[t.i]; if (!o || o.lv < 4) return; const [x, y] = pt(...miniAt(t)); for (let k = 0; k < 3; k++) { const u = ((now / 1700 + seeded(t.i, k)) % 1), a = Math.sin(u * Math.PI), sx = x + (seeded(t.i, k + 5) - .5) * U * 1.3, sy = y - U * (.5 + seeded(t.i, k + 9) * 1.2), r = U * .09 * a; g.globalAlpha = a * .9; g.fillStyle = "#fff6c8"; g.beginPath(); g.moveTo(sx, sy - r * 2); g.quadraticCurveTo(sx, sy, sx + r * 2, sy); g.quadraticCurveTo(sx, sy, sx, sy + r * 2); g.quadraticCurveTo(sx, sy, sx - r * 2, sy); g.quadraticCurveTo(sx, sy, sx, sy - r * 2); g.fill(); } g.globalAlpha = 1; });
      if (!calm() || anims.size || floats.length || bits.length || dirty) ask();
    }
    function ask() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
    document.addEventListener("visibilitychange", ask);
    // t: 0 → 1. 배속(speed)을 따름. 화면이 숨으면 바로 끝까지
    let rushing = false; const ends = new Set(); // rush: 화면을 눌러 넘길 때 지금 움직임을 모두 끝까지(stage.js)
    function tween(ms, f) { if (rushing) { f(1); ask(); return Promise.resolve(); } return new Promise((ok) => { if (still) ms = Math.min(ms, 120); const d = ms / speed; let t0 = null; const end = () => { anims.delete(a); ends.delete(end); clearTimeout(tm); f(1); ok(); }; const a = (now) => { if (t0 == null) t0 = now; const u = Math.min(1, (now - t0) / d); if (u >= 1) end(); else f(u); }; const tm = setTimeout(end, d + 400); anims.add(a); ends.add(end); ask(); }); }
    function rush(v) { rushing = v; if (v) [...ends].forEach((f) => f()); }

    /* ---------- 말 ---------- */
    // 말이 서는 자리. 혼자면 이름 띠를 뺀 바닥 한가운데, 건물 · 미니어처가 있으면 그 앞, 둘 이상이면 나눠 섬. [칸 방향, 안쪽 방향]
    const SPOT = { 1: [[0, 0]], 2: [[-.25, .06], [.25, -.06]], 3: [[-.27, .16], [.27, .16], [0, -.14]], 4: [[-.27, .2], [.27, .2], [-.27, -.16], [.27, -.16]] };
    // 모서리(화면 방향, 단위 U): 혼자면 한가운데, 다른 말이 오면 같은 간격으로 나눠 섬(사용자 「혼자 있을때는 가운데 … 다른 말이 오면 적절하게 서로 위치 맞춰야」 2026-12-26). 받침이 명패를 가리지 않는 높이
    const CORNER = { 1: [[0, 0]], 2: [[-.4, 0], [.4, 0]], 3: [[-.62, -.05], [.62, -.05], [0, .02]], 4: [[-.72, -.12], [.72, -.12], [-.25, .02], [.25, .02]] }, CSIZE = [1, 1, .94, .88, .84];
    const mates = (k, i) => tokens.filter((v, n) => n !== k && v.at === i && !v.hide).length + 1;
    function rest(k, i) {
      const t = T[i], n = mates(k, i), m = tokens.slice(0, k).filter((v) => v.at === i && !v.hide).length;
      if (t.corner) { const [sx, sy] = CORNER[Math.min(4, n)][m % 4] || [0, 0], a = sx / K, b = sy / (K * SY); return [t.c[0] + (a + b) / 2, t.c[1] + (a - b) / 2]; }
      const s = SPOT[Math.min(4, n)][m % 4] || [0, 0], full = (view && view.own[i]) || (shown(t) && !FLAT[P.get(t.id).type]) || POPUP[P.get(t.id).type]; return at(t, s[0], s[1] + (full ? n > 2 ? .1 : .02 : .29));
    }
    // 한 칸에 여럿이면 조금 작게. 누가 오가면 크기도 자리처럼 서서히 바뀜
    function snug(v) {
      const n = v.at == null ? 1 : tokens.filter((x) => x.at === v.at && !x.hide).length, to = n < 2 ? 1 : T[v.at].corner ? CSIZE[Math.min(4, n)] : .84;
      if (v.size == null || still || Math.abs(to - v.size) < .004) return v.size = to; ask(); return v.size += (to - v.size) * .2;
    }
    // 누가 오고 가거나 건물이 서면, 서 있는 말들이 알맞은 자리로 살짝 비켜섬
    function settle() {
      tokens.forEach((v, k) => { if (v.moving || v.hide || v.at == null) return; const [x1, y1] = rest(k, v.at), x0 = v.x, y0 = v.y, to = x1 + "," + y1; if (v.to === to || Math.abs(x1 - x0) + Math.abs(y1 - y0) < .01) return; v.to = to; tween(240, (u) => { if (v.moving || v.to !== to) return; const e = ease(u); v.x = x0 + (x1 - x0) * e; v.y = y0 + (y1 - y0) * e; if (u >= 1) v.to = null; }); });
    }
    function face(v, dx, dy) { const sx = dx + dy, sy = dx - dy; if (Math.abs(sx) < .01 && Math.abs(sy) < .01) return; v.back = sy < -.01; v.flip = sx < 0; }
    function setView(s) {
      hotHeld = null; olyHeld = false;
      const old = tokens; view = s; deckN = deckOf(s); tokens = s.players.map((p) => ({ x: 0, y: 0, at: p.pos, hide: !p.alive }));
      tokens.forEach((v, k) => { const d = T[v.at].d, o = old[k]; [v.x, v.y] = rest(k, v.at); if (o && !o.hide && o.at === v.at && old.length === tokens.length) { v.x = o.x; v.y = o.y; } face(v, d[0], d[1]); }); settle(); dirty = true; ask(); // 같은 칸이면 서 있던 자리에서 이어짐
    }
    // 한 칸 = 웅크림(앞 착지의 눌림이 펴짐) → 뛰기 → 착지. 마지막 두 칸은 느리고 높게 뛰어 긴장감을 줌. v.sq 1 = 가장 눌린 모습
    async function hop(k, from, steps, onStep) {
      const v = tokens[k]; v.moving = true; v.at = null; settle(); const ms = steps > 8 ? 180 : 215;
      for (let n = 1; n <= steps; n++) {
        const i = (from + n) % 40, left = steps - n, slow = steps < 3 ? 1.2 : left === 0 ? 1.6 : left === 1 ? 1.25 : 1, high = left === 0 ? .72 : left === 1 ? .52 : .42, g0 = n === 1 ? .34 : .2, [x0, y0] = [v.x, v.y], [x1, y1] = rest(k, i); long = Math.max(1, Math.min(1.4, Math.hypot(x1 - x0, y1 - y0))); face(v, x1 - x0, y1 - y0); if (!left) { v.at = i; settle(); }
        await tween(ms * slow * long, (u) => { const a = u < g0 ? 0 : (u - g0) / (1 - g0); v.sq = a ? 0 : n === 1 ? Math.sin(u / g0 * Math.PI) : 1 - u / g0; v.x = x0 + (x1 - x0) * a; v.y = y0 + (y1 - y0) * a; v.z = Math.sin(a * Math.PI) * high; }); // 넓은 모서리 칸은 멀리 가는 만큼 시간도 늘려 빠르기를 맞춤
        v.z = 0; v.sq = 1; if (!rushing) puff(...pt(v.x, v.y), "#fff", left ? 3 : 8, left ? .45 : .8); onStep && onStep(i, left);
      }
      tween(300, (u) => { v.sq = u >= 1 ? 0 : (1 - u) * Math.cos(u * 11); }); v.moving = false; ask();
    }
    async function slide(k, to) { const v = tokens[k], [x0, y0] = [v.x, v.y]; v.moving = true; v.at = to; const [x1, y1] = rest(k, to); settle(); await tween(650, (u) => { const e = ease(u); v.x = x0 + (x1 - x0) * e; v.y = y0 + (y1 - y0) * e; v.z = Math.sin(u * Math.PI) * 2; }); v.z = 0; v.moving = false; const d = T[to].d; face(v, d[0], d[1]); }
    async function fly(k, to) { // 비행기를 타고 목적지로
      const v = tokens[k], a = pt(v.x, v.y), [x1, y1] = rest(k, to), b = pt(x1, y1), flip = b[0] < a[0], top = Math.min(a[1], b[1]) - U * 3.4; v.hide = true; v.at = null; settle();
      const p = (u) => { const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * (a[0] + (b[0] - a[0]) * .15) + 3 * w * u * u * (a[0] + (b[0] - a[0]) * .85) + u * u * u * b[0], w * w * w * (a[1] - U * .4) + 3 * w * w * u * top + 3 * w * u * u * top + u * u * u * (b[1] - U * .4)]; };
      await tween(1700, (u) => { const e = ease(u), q = p(e), n = p(Math.min(1, e + .01)), an = Math.atan2(n[1] - q[1], Math.abs(n[0] - q[0]) + .001); planeAt = { x: q[0], y: q[1], s: 1.6 + 1.2 * Math.sin(u * Math.PI), flip, r: Math.max(-.9, Math.min(.7, an - .35)) }; if (Math.random() < .5) puff(q[0] - (flip ? -1 : 1) * U * .5, q[1], "#fff", 1, .5); });
      planeAt = null; v.hide = false; v.at = to; [v.x, v.y] = rest(k, to); settle(); const d = T[to].d; face(v, d[0], d[1]); burst(b[0], b[1], "#fff");
    }

    /* ---------- 찬스카드 더미 ----------
       바다 왼쪽에 놓인 더미. 남은 장수만큼만 높고(묶음 그림을 내린 뒤 받침에 닿는 선 아래를 자름), 뽑으면 맨 위 카드가 떠올라 화면 가운데로 옴. 그림은 scripts/marble/deckart.py */
    const DECK = { at: [-3.6, -.05], size: 2.25, drop: 325, base: [[240, 1290], [290, 1330], [490, 1456], [800, 1652], [840, 1673], [890, 1685], [950, 1673], [1010, 1636], [1240, 1474], [1600, 1219], [1760, 1115], [1808, 1078]] };
    let deckN = A.deck.full, cardAt = null;
    const deckXY = () => [cx + DECK.at[0] * U, cy + DECK.at[1] * U], deckOf = (s) => (s.deck && s.deck.draw ? s.deck.draw.length : A.deck.full);
    const deckDrop = () => (1 - Math.min(1, deckN / A.deck.full)) * DECK.drop / 2048 * DECK.size * U;
    function drawDeck(q) {
      const s = DECK.size * U, [x, y] = deckXY(), l = x - s / 2, t = y - s * .53, tray = pre("tray", s), top = pre("stack", s); if (!tray || !top) return;
      q.save(); q.shadowColor = "rgba(8,30,64,.55)"; q.shadowBlur = U * .3 * dpr; q.shadowOffsetY = U * .1 * dpr; q.drawImage(tray, l, t, s, s); q.restore(); if (deckN < .5) return;
      q.save(); q.beginPath(); q.moveTo(l, t - s); DECK.base.forEach(([a, b], i) => { if (!i) q.lineTo(l + a / 2048 * s, t - s); q.lineTo(l + a / 2048 * s, t + b / 2048 * s); }); q.lineTo(l + DECK.base[DECK.base.length - 1][0] / 2048 * s, t - s); q.closePath(); q.clip(); q.drawImage(top, l, t + deckDrop(), s, s); q.restore();
    }
    /* ---------- 탁상시계 ----------
       바다 오른쪽, 카드 더미의 맞은편. 그림은 scripts/marble/clock.py(문자판이 정면을 봄), 라운드 · 남은 시간은 여기서 얹음. 판과 함께 움직이고 커짐 */
    const CLOCK = { at: [3.42, -.24], size: 2.66, face: .443 }; let clockT = ["", "", false]; // 작은 줄, 큰 줄, 곧 끝남
    function clock(a, b, hot) { if (clockT[0] === a && clockT[1] === b && clockT[2] === hot) return; clockT = [a, b, hot]; ask(); }
    function drawClock(q) {
      const s = CLOCK.size * U, x = cx + CLOCK.at[0] * U, y = cy + CLOCK.at[1] * U, p = pre("clock", s), r = s / 3; if (!p) return;
      q.save(); q.shadowColor = "rgba(8,30,64,.55)"; q.shadowBlur = U * .3 * dpr; q.shadowOffsetY = U * .1 * dpr; q.drawImage(p, x - s / 2, y - s * CLOCK.face, s, s); q.restore(); if (!clockT[1]) return;
      q.save(); q.textAlign = "center"; q.textBaseline = "alphabetic"; const put = (t, size, dy, col) => { q.font = font(size, 700); const w = q.measureText(t).width, m = r * 1.56; if (w > m) q.font = font(size * m / w, 700); q.fillStyle = col; q.fillText(t, x, y + dy); };
      put(clockT[0], r * .42, -r * .2, "#c3d2e8"); put(clockT[1], r * .64, r * .4, clockT[2] ? "#ffa07a" : "#fff8e8"); q.restore();
    }
    function drawFly(q) { // 누운 카드 → 세운 카드: 가로 · 세로 두 축을 이어서 바꿈. 카드 그림은 찬스 칸 그림의 가운데 카드
      const im = img.chance; if (!im || !cardAt) return; const { x, y, a, b, al } = cardAt; q.save(); q.globalAlpha = al;
      const slab = (d) => { q.save(); q.transform(a[0], a[1], b[0], b[1], x, y + d); q.beginPath(); q.roundRect(-.5, -.5, 1, 1, [.07]); q.restore(); }, th = U * .13; // 두께: 옆면을 아래로 겹쳐 그림
      q.shadowColor = "rgba(8,24,54,.5)"; q.shadowBlur = U * .4 * dpr; q.shadowOffsetY = U * .3 * dpr; q.fillStyle = "#c9bfa6"; slab(th); q.fill(); q.shadowColor = "transparent";
      for (let d = th; d > 0; d -= 1) { q.fillStyle = Math.round(d) % 2 ? "#fffaf0" : "#cfc4a8"; slab(d); q.fill(); }
      q.transform(a[0], a[1], b[0], b[1], x, y); q.beginPath(); q.roundRect(-.5, -.5, 1, 1, [.07]); q.clip(); q.drawImage(im, im.width * .147, im.height * .217, im.width * .706, im.height * .564, -.5, -.5, 1, 1); q.restore();
    }
    async function drawCard() {
      resetView(); const s = DECK.size * U, [x0, y0] = deckXY(), yy = y0 - s * .125 + deckDrop(), h = Math.min(HH * .5, U * 5), a0 = [.305 * s, .176 * s], b0 = [-.444 * s, .315 * s], a1 = [h * .66, 0], b1 = [0, h]; deckN = Math.max(0, deckN - 1);
      await tween(640, (u) => { const e = ease(u), m = (p, q) => [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e], [x, y] = m([x0, yy], [cx, HH / 2]); cardAt = { x, y: y - Math.sin(u * Math.PI) * U * .9, a: m(a0, a1), b: m(b0, b1), al: 1 }; });
      cardAt = null; ask();
    }
    async function restack(n) { const a = deckN; await tween(700, (u) => { deckN = a + (n - a) * ease(u); }); }

    /* ---------- 주사위 ---------- */
    function dieAt(f, x, y, s) { const z = A.dice.size, im = img.dice; if (im) g.drawImage(im, f % 6 * z, Math.floor(f / 6) * z, z, z, x - s / 2, y - s / 2, s, s); }
    function drawDice(now) { const s = U * 2; diceAt.forEach((d) => { g.fillStyle = `rgba(15,35,65,${Math.max(.08, .32 - d.h * .07)})`; g.beginPath(); g.ellipse(d.x + d.h * U * .12, d.y + s * .3, s * Math.max(.16, .34 - d.h * .03), s * Math.max(.08, .17 - d.h * .015), 0, 0, 7); g.fill(); g.save(); g.translate(d.x, d.y - d.h * U); if (d.r) g.rotate(d.r); const q = d.q || 0; g.translate(0, s * .3); g.scale(1 + q * .14, 1 - q * .18); g.translate(0, -s * .3); dieAt(d.f, 0, 0, s); g.restore(); }); }
    // 떠올랐다가 떨어져 두 번 튀고 멈춤. pow 0~1 = 던진 세기(높이 · 먼지만 달라짐, 결과와 시간은 같음), from = 던지는 자리(화면 px), onHit(몇 번째 닿음 0~2, 주사위) = 소리 · 흔들림
    const FLY = [[0, 430, 2.7, 0, .74], [430, 710, 1.15, .74, .94], [710, 880, .36, .94, 1]]; // 시작, 끝 ms, 높이, 자리 시작 → 끝
    async function dice(d, o = {}) {
      const pw = o.pow == null ? .5 : o.pow, hi = .7 + pw * .7, c = pt(0, 0), a = o.from ? [c[0] + (o.from[0] - c[0]) * .8, c[1] + (o.from[1] - c[1]) * .8] : [cx, cy + U * 3.4], to = [[c[0] - U * 1.05, c[1] - U * .25], [c[0] + U * 1.05, c[1] + U * .2]], i0 = d.map(() => Math.floor(Math.random() * 24)), way = d.map(() => (Math.random() < .5 ? -1 : 1)), n = d.map(() => 0);
      await tween(1200, (u) => {
        diceAt = d.map((v, k) => {
          const t = Math.max(0, u * 1200 - k * 75), s = FLY.find((x) => t < x[1]); while (n[k] < 3 && t >= FLY[n[k]][1]) { const h = n[k]++; if (!rushing || (h === 2 && !k)) { if (!rushing) dust(to[k][0], to[k][1] + U * .55, (1 - h * .32) * (.55 + pw * .8)); o.onHit && o.onHit(h, k); } }
          if (!s) { const w = Math.max(0, 1 - (t - 880) / 240); return { x: to[k][0], y: to[k][1], h: 0, f: v - 1, r: way[k] * .2 * w * w * Math.cos((t - 880) / 34), q: w * w * .7 }; } // 멈춘 뒤 살짝 기우뚱
          const m = (t - s[0]) / (s[1] - s[0]), e = s[3] + (s[4] - s[3]) * (s[0] ? m : 1 - Math.pow(1 - m, 1.5)); return { x: a[0] + (to[k][0] - a[0]) * e, y: a[1] + (to[k][1] - a[1]) * e, h: Math.sin(m * Math.PI) * s[2] * hi + (s[0] ? 0 : (1 - m) * .8), f: 6 + Math.floor(i0[k] + 34 * (1 - Math.pow(1 - t / 880, 1.8))) % 24, q: s[0] && m < .25 ? 1 - m * 4 : 0 };
        });
      });
    }
    // 착지 먼지: 바닥을 따라 옆으로 퍼지며 옅어짐. k = 세기
    function dust(x, y, k) {
      const n = Math.round((gfx === "low" ? 5 : 11) * k); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * .5, far = U * (.7 + Math.random() * .6) * k, r = U * (.1 + Math.random() * .12) * (.6 + k * .5); push(420 + 200 * k, (q, u) => { const e = 1 - (1 - u) * (1 - u); q.globalAlpha = (1 - u) * .62; q.fillStyle = i % 3 ? "#fff6e2" : "#e9d9b8"; q.beginPath(); q.arc(x + Math.cos(a) * far * e, y + Math.sin(a) * far * e * .45 - U * .16 * k * e, r * (.6 + u * .9), 0, 7); q.fill(); q.globalAlpha = 1; }); }
    }
    function ring(x, y, col = "#ffd54a", r = 1.6) { push(560, (q, u) => { q.save(); q.translate(x, y); q.scale(1, SY); q.globalAlpha = 1 - u; q.strokeStyle = col; q.lineWidth = U * .13 * (1 - u) + 1; q.beginPath(); q.arc(0, 0, U * r * (.5 + u * .8), 0, 7); q.stroke(); q.restore(); }); }
    const clearDice = () => { diceAt = null; ask(); };

    /* ---------- 효과 ---------- */
    const push = (ms, draw, delay = 0) => { if (still) return; bits.push({ t0: performance.now() + delay, ms: ms, draw }); ask(); };
    function puff(x, y, col, n = 6, sz = 1) { if (gfx === "low") n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const a = Math.random() * 7, r = U * (.1 + Math.random() * .2) * sz; push(520, (q, u) => { q.globalAlpha = (1 - u) * .8; q.fillStyle = col; q.beginPath(); q.arc(x + Math.cos(a) * r * 2 * u, y + Math.sin(a) * r * u, r * (.5 + u * .6), 0, 7); q.fill(); q.globalAlpha = 1; }); } }
    function burst(x, y, col = "#ffd54a", n = 16) { if (gfx === "low") n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * .3, r = U * (.7 + Math.random() * .8), s = U * (.05 + Math.random() * .06), c = i % 3 ? col : "#fff"; push(720, (q, u) => { const e = 1 - Math.pow(1 - u, 3); q.globalAlpha = 1 - u * u; q.fillStyle = c; q.beginPath(); q.arc(x + Math.cos(a) * r * e, y + Math.sin(a) * r * e * .8 + u * u * U * .4, s * (1 - u * .5), 0, 7); q.fill(); q.globalAlpha = 1; }); } }
    // 금화가 줄지어 날아감. 첫 금화가 닿는 순간 끝난 것으로 알려 줌(그때 숫자를 바꿈), 나머지는 이어서 도착
    function coins(x0, y0, x1, y1, n = 9, ms = 620) {
      if (rushing) return Promise.resolve();
      for (let i = 0; i < n; i++) { const ox = (Math.random() - .5) * U * .7, oy = (Math.random() - .5) * U * .4, r = Math.max(6, U * .13), hh = U * (1 + Math.random()); let hit = false; push(ms / speed, (q, u) => { if (u > .92 && !hit) { hit = true; if (i % 3 === 0) spark(x1, y1); } const e = ease(u), x = x0 + ox * (1 - e) + (x1 - x0) * e, y = y0 + oy * (1 - e) + (y1 - y0) * e - Math.sin(u * Math.PI) * hh, w = Math.abs(Math.cos(u * 9 + i)) * .75 + .25; q.fillStyle = "#c78a17"; q.beginPath(); q.ellipse(x, y + r * .14, r * w, r, 0, 0, 7); q.fill(); q.fillStyle = "#ffd04a"; q.beginPath(); q.ellipse(x, y, r * w, r, 0, 0, 7); q.fill(); q.strokeStyle = "#fff0b0"; q.lineWidth = 1.2; q.beginPath(); q.ellipse(x, y, r * w * .68, r * .68, 0, 0, 7); q.stroke(); }, i * 38 / speed); }
      return tween(ms, () => {});
    }
    function spark(x, y) { for (let i = 0; i < 5; i++) { const a = Math.random() * 7, r = U * (.4 + Math.random() * .5); push(300, (q, u) => { q.globalAlpha = 1 - u; q.fillStyle = "#fff3b0"; q.beginPath(); q.arc(x + Math.cos(a) * r * u, y + Math.sin(a) * r * u, U * .05 * (1 - u) + 1, 0, 7); q.fill(); q.globalAlpha = 1; }); } }
    function fireworks(i) { const [x, y] = tileXY(i); ["#ff6b5e", "#ffd54a", "#5fc7ff", "#8be07a"].forEach((c, k) => setTimeout(() => burst(x + (seeded(k, 1) - .5) * U * 2.4, y - U * (1.2 + seeded(k, 2) * 1.3), c, 20), k * 190)); }
    function glow(list) { list.forEach((i, n) => push(1500, (q, u) => { const t = T[i]; q.save(); q.globalAlpha = Math.sin(u * Math.PI); q.fillStyle = "#ffe27a"; quad(q, t, -t.w / 2 + .02, t.w / 2 - .02, -DEEP / 2 + .02, DEEP / 2 - .02); q.globalCompositeOperation = "soft-light"; q.fill(); q.globalCompositeOperation = "source-over"; q.strokeStyle = "#ffcf33"; q.shadowColor = "#ffcf33"; q.shadowBlur = 18 * dpr; q.lineWidth = 4; q.stroke(); q.restore(); }, n * 130)); }
    function float(x, y, text, color, delay = 0) { floats.push({ x, y, text, color, size: Math.max(15, U * .42), t0: performance.now() + delay }); ask(); }

    const tileXY = (i) => pt(...at(T[i], 0, 0)), tokenXY = (k) => (tokens[k] ? pt(tokens[k].x, tokens[k].y, .7) : [cx, cy]);
    // 따라가는 화면이 볼 자리: 네모난 길을 둥글게 깎아 모서리에서 방향이 꺾이지 않게 함(사용자 「모서리 지나갈때 너무 크게 움직임」 2026-12-26)
    const tokenCam = (k) => { const v = tokens[k]; if (!v) return [cx, cy]; const f = Math.max(Math.abs(v.x), Math.abs(v.y)) / (Math.hypot(v.x, v.y) || 1); return pt(v.x * f, v.y * f, .7); };
    /* ---------- 크기 · 누르기 ---------- */
    const xy = (e) => { const r = cv.getBoundingClientRect(); const k = cv.offsetWidth / (r.width || 1); return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }; // 판 그림이 커져 있어도 맞는 자리
    // pad: 화면 가장자리에서 비워 둘 px { l, r, t, b }
    function resize(pad = {}) {
      W = cv.offsetWidth || W; HH = cv.offsetHeight || HH; if (!cv.offsetWidth) return; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr);
      const l = pad.l || 0, rr = pad.r || 0, t = pad.t || 0, b = pad.b || 0, w = W - l - rr, h = HH - t - b; tall = HH < 520 && W < 780 ? 11.8 : 11.25; // 세로로 담는 길이: 성화대 끝(위 5.85) ~ START 칸 끝(아래 5.4). 납작한 화면에서는 판의 아래 옆면이 화면 끝에 걸침(칸 · 모서리 그림은 다 보임), 좁은 휴대폰은 현황판과 겹치지 않게 조금 작게
      U0 = Math.min(w / 18.75, h / tall); cx0 = l + w / 2; cy0 = t + U0 * 5.85 + (h - U0 * 11.25) / 2; applyView();
    }
    /* 두 손가락 확대 · 끌어 옮기기(휴대폰에서 칸을 크게 보기). 확대 값은 저장하지 않고, 「전체 보기」로 돌아옴 */
    let U0 = 1, cx0 = 0, cy0 = 0, zoom = 1, pan = [0, 0];
    function applyView(keep) {
      zoom = Math.max(1, Math.min(2.4, zoom)); const mx = (zoom - 1) * W * .55, my = (zoom - 1) * HH * .6; pan = [Math.max(-mx, Math.min(mx, pan[0])), Math.max(-my, Math.min(my, pan[1]))];
      U = U0 * zoom; cx = cx0 + pan[0]; cy = cy0 + pan[1]; if (!keep || Object.keys(small).length > 400) for (const k in small) delete small[k];
      dirty = true; ask(); cv.dispatchEvent(new CustomEvent("cm:zoom", { detail: zoom }));
    }
    function zoomAt(z, x, y) { z = Math.round(Math.max(1, Math.min(2.4, z)) * 20) / 20; const k = z / zoom; pan = [x - cx0 - (x - cx) * k, y - cy0 - (y - cy) * k]; zoom = z; applyView(true); }
    const resetView = () => { zoom = 1; pan = [0, 0]; applyView(); };
    {
      const pts = new Map(); let g0 = null, moved = false;
      const mid = () => { const [a, b] = [...pts.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; };
      cv.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, xy(e)); moved = false; if (pts.size === 2) g0 = { ...mid(), z: zoom }; else if (pts.size === 1) g0 = { p: xy(e), pan: [...pan] }; });
      cv.addEventListener("pointermove", (e) => {
        if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, xy(e));
        if (pts.size === 2 && g0 && g0.d) { const m = mid(); moved = true; zoomAt(g0.z * m.d / g0.d, m.x, m.y); }
        else if (pts.size === 1 && zoom > 1 && g0 && g0.p) { const p = xy(e), dx = p[0] - g0.p[0], dy = p[1] - g0.p[1]; if (moved || Math.hypot(dx, dy) > 8) { moved = true; pan = [g0.pan[0] + dx, g0.pan[1] + dy]; applyView(true); } }
      });
      const up = (e) => { pts.delete(e.pointerId); g0 = pts.size === 1 ? { p: [...pts.values()][0], pan: [...pan] } : null; if (!pts.size && moved) { for (const k in small) delete small[k]; dirty = true; ask(); setTimeout(() => { moved = false; }, 0); } };
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("pointerleave", up);
      cv.addEventListener("click", (e) => { if (moved) e.stopImmediatePropagation(); }, true);
      cv.addEventListener("wheel", (e) => { e.preventDefault(); zoomAt(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), ...xy(e)); if (zoom === 1) resetView(); }, { passive: false });
      cv.addEventListener("cm:reset", resetView);
      cv.addEventListener("cm:gfx", (e) => { gfx = e.detail; dirty = true; ask(); });
    }
    function hit(x, y) { const u = (x - cx) / (K * U), v = (y - cy) / (K * SY * U), X = (u + v) / 2, Y = (u - v) / 2; for (const t of T) { const dx = X - t.c[0], dy = Y - t.c[1], al = dx * t.d[0] + dy * t.d[1], aw = dx * t.a[0] + dy * t.a[1]; if (Math.abs(al) <= t.w / 2 && Math.abs(aw) <= DEEP / 2) return t.i; } return -1; }
    cv.addEventListener("click", (e) => { const i = hit(...xy(e)); if (i >= 0) return onTile(i, !!picks && picks.includes(i)); const [x, y] = xy(e), [a, b] = deckXY(), s = DECK.size * U; if (view && Math.hypot((x - a) / (s * .46), (y - b) / (s * .34)) < 1) float(a, b - s * .3, `${Math.round(deckN)}장 남음`, "#1f3f73"); });
    cv.addEventListener("pointermove", (e) => { const i = hit(...xy(e)); if (i !== hover) { hover = i; cv.style.cursor = i >= 0 ? "pointer" : ""; ask(); } });
    return { prepare, resize, setView, redraw(s) { if (s) view = s; settle(); dirty = true; ask(); }, hop, slide, fly, hot, hotHold, relay, olyHold, drawCard, restack, clock, dice, clearDice, ring, landmark, raze, fade, rush, press(i) { if (still) return; pressed[i] = performance.now(); ask(); }, burst, coins, fireworks, glow, float, puff, tileXY, tokenXY, tokenCam,
      pop(i) { const n = Math.min(3, view && view.own[i] ? view.own[i].lv : 0), h = had[i] || 0; grow[i] = h === n ? 0 : Math.min(h, n); pulse[i] = performance.now(); dirty = true; ask(); }, pick(a) { picks = a; ask(); }, focus(i) { focus = i; ask(); }, speed(v) { speed = v; }, unit: () => U, center: () => [cx, cy], resetView, zoom: () => zoom, wait: (ms) => tween(ms, () => {}), hide(k) { if (tokens[k]) tokens[k].hide = true; ask(); } };
  }
  CM.scene = { create };
  CM.money = (n) => (Math.abs(n) >= 10000 ? `${Math.floor(n / 10000)}억${n % 10000 ? " " + (n % 10000).toLocaleString("ko-KR") + "만" : ""}` : n.toLocaleString("ko-KR") + "만");
})(globalThis);
