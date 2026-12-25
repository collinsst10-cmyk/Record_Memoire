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
  const at = (t, al, aw) => [t.c[0] + t.d[0] * al + t.a[0] * aw, t.c[1] + t.d[1] * al + t.a[1] * aw];
  const place = (i) => P.PLACES[B.TILES[i].id];
  const font = (px, w = 700) => `${w} ${px}px Paperlogy, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { console.warn("그림 없음", src); ok(null); }; im.src = src; });
  const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function create(cv, onTile) {
    const g = cv.getContext("2d"); let U = 60, cx = 0, cy = 0, W = 0, HH = 0, dpr = 1, view = null, base = null, tags = null, dirty = true, picks = null, hover = -1, raf = 0, last = 0, speed = 1;
    const img = {}, small = {}, anims = new Set(), floats = [], bits = []; let tokens = [], planeAt = null, diceAt = null, focus = null, pulse = {};
    const pt = (x, y, z = 0) => [cx + (x + y) * K * U, cy + (x - y) * K * SY * U - z * SZ * U];

    /* ---------- 그림 준비 ---------- */
    async function prepare(step) {
      const list = {}; Object.keys(P.PLACES).forEach((id) => { list["m:" + id] = A.mini(id).src; });
      A.SEATS.forEach((s, i) => { list["t:" + i + "f"] = A.token(i, false); list["t:" + i + "b"] = A.token(i, true); });
      Object.assign(list, { board: A.board.src, plane: A.plane, dice: A.dice.src, spin: A.spin.src });
      const ks = Object.keys(list); let n = 0;
      await Promise.all(ks.map(async (k) => { img[k] = await load(list[k]); step && step(++n / ks.length); }));
      try { await Promise.all([document.fonts.load(font(12)), document.fonts.load(font(12, 600))]); } catch (e) {}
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
    const miniSpan = (t, lv) => A.mini(t.id).scale * (t.corner ? 3.35 : lv === 4 ? 2.45 : 1.9);
    const miniAt = (t) => (t.corner ? at(t, 0, .05) : at(t, 0, .38));
    // 미니어처가 서는 때(사용자 결정 2026-12-26): 도시는 랜드마크(4단계)를 지었을 때, 관광지는 산 뒤에만. 살 수 없는 칸은 늘 보임
    const shown = (t) => { if (!P.buyable(t.id)) return true; const o = view && view.own[t.i]; return !!o && (P.get(t.id).type !== "city" || o.lv === 4); };
    const bldAt = (t) => at(t, 0, .2), BUP = 1.45; // 미니어처가 없는 도시의 건물은 칸 가운데에 크게
    function drawBase() {
      if (!base) base = document.createElement("canvas"); base.width = cv.width; base.height = cv.height; const q = base.getContext("2d"); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.imageSmoothingQuality = "high";
      { const [gx, gy] = pt(0, 0), r = U * 11, gr = q.createRadialGradient(gx, gy, U * 3, gx, gy, r); gr.addColorStop(0, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = gr; q.save(); q.translate(gx, gy); q.scale(1, .62); q.translate(-gx, -gy); q.fillRect(gx - r, gy - r, r * 2, r * 2); q.restore(); } // 판 뒤 환한 빛(하늘에서 판이 도드라지게)
      const b = A.board, s = U / b.ppu; if (img.board) { // 판이 책상 위에 떠 있는 그림자
        q.save(); q.shadowColor = "rgba(8,28,62,.5)"; q.shadowBlur = .9 * U * dpr; q.shadowOffsetY = .45 * U * dpr; q.drawImage(img.board, cx - b.origin[0] * s, cy - b.origin[1] * s, img.board.width * s, img.board.height * s); q.restore();
      }
      T.forEach((t) => {
        const p = place(t.i), o = view && view.own[t.i], grp = p.group && P.GROUPS[p.group], hw = t.w / 2 - .05, e = DEEP / 2 - .05;
        if (grp) {
          q.fillStyle = grp.color; q.globalAlpha = .13; quad(q, t, -hw, hw, -e, e); q.fill(); q.globalAlpha = 1;
          quad(q, t, -hw, hw, -e, -e + .5); q.fill(); q.fillStyle = "rgba(255,255,255,.35)"; quad(q, t, -hw, hw, -e + .5, -e + .53); q.fill();
          if (o) { // 주인: 칸 전체 옅은 색 + 안쪽 굵은 테두리
            q.fillStyle = A.SEATS[o.o].color; q.globalAlpha = .3; quad(q, t, -hw, hw, -e + .53, e); q.fill(); q.globalAlpha = 1;
            q.strokeStyle = A.SEATS[o.o].color; q.lineWidth = Math.max(2, U * .055); q.lineJoin = "round"; quad(q, t, -hw + .05, hw - .05, -e + .56, e - .05); q.stroke();
          }
          if (p.type === "premium") { q.strokeStyle = "#e3b33a"; q.lineWidth = Math.max(2.5, U * .07); q.lineJoin = "round"; quad(q, t, -hw - .02, hw + .02, -e - .02, e + .02); q.stroke(); q.strokeStyle = "#fff6cf"; q.lineWidth = Math.max(.8, U * .018); quad(q, t, -hw - .02, hw + .02, -e - .02, e + .02); q.stroke(); }
        } else if (!t.corner) { q.fillStyle = p.type === "chance" ? "#f2c94c" : p.type === "tax" ? "#b9b3a4" : "#a72c44"; q.globalAlpha = .16; quad(q, t, -hw, hw, -e, e); q.fill(); q.globalAlpha = 1; }
      });
      T.forEach((t) => { if (shown(t)) return; const [x, y] = pt(...miniAt(t)), c = P.get(t.id).group ? P.GROUPS[P.get(t.id).group].color : "#8a7a55"; q.save(); q.translate(x, y); q.scale(1, SY); q.fillStyle = "rgba(255,255,255,.34)"; q.beginPath(); q.arc(0, 0, U * .5, 0, 7); q.fill(); q.setLineDash([U * .1, U * .09]); q.lineWidth = Math.max(1.2, U * .035); q.strokeStyle = c; q.globalAlpha = .7; q.stroke(); q.restore(); }); // 빈 터
      T.forEach((t) => { if (!shown(t)) return; const m = A.mini(t.id), lv = view && view.own[t.i] ? view.own[t.i].lv : 0; shadow(q, "m:" + t.id, ...miniAt(t), miniSpan(t, lv), m.anchor); });
      if (view) T.forEach((t) => { const o = view.own[t.i]; if (o && o.lv && o.lv < 4) shadow(q, bld(t.id, o.lv, o.o), ...bldAt(t), BSPAN[o.lv] * BUP); });
      // 이름표는 따로 한 장 — 미니어처에 가리지 않게 위에 덮음
      if (!tags) tags = document.createElement("canvas"); tags.width = cv.width; tags.height = cv.height; const l = tags.getContext("2d"); l.setTransform(dpr, 0, 0, dpr, 0, 0); T.forEach((t) => label(l, t));
    }
    const BSPAN = [0, 1.05, 1.15, 1.2];
    const money = (n) => (n >= 10000 ? (n / 10000).toFixed(n % 10000 ? 2 : 0).replace(/0+$/, "").replace(/\.$/, "") + "억" : n.toLocaleString("ko-KR") + "만");
    function label(q, t) {
      const p = P.get(t.id), o = view && view.own[t.i], big = U >= 46, own = P.buyable(t.id) && o, x2 = view && t.i in view.x2, hot = hotAt(t.i); let fs = Math.max(9, Math.min(15, U * .2)) * (t.corner ? 1.1 : 1);
      const [x, y0] = pt(...at(t, 0, t.corner ? -.78 : -.66)), words = t.id === "chance" ? "찬스" : t.id === "airport" ? "인천공항" : p.name, edge = p.group ? shadeOf(P.GROUPS[p.group].color) : "#24406b";
      q.textAlign = "center"; q.textBaseline = "middle"; q.lineJoin = "round"; q.font = font(fs, 700);
      if (!big && !t.corner) { // 작은 화면: 이웃 이름표와 겹치지 않게 한 줄(주인 색 바탕 + 통행료)
        const f = Math.max(8, U * .27), nm = p.short || words, txt = own ? nm + " " + money(G.toll(view, t.i)).replace("만", "") : nm; q.font = font(f, 700); const w = Math.min(q.measureText(txt).width, U * 2.1), full = w + (x2 || hot ? f * 1.5 : 0), l = x - full / 2;
        if (own) { q.fillStyle = shadeOf(A.SEATS[o.o].color); pill(q, x, y0, full + f * .8, f * 1.35); q.fill(); q.strokeStyle = "#ffffffc0"; q.lineWidth = .8; q.stroke(); } else { q.strokeStyle = edge; q.lineWidth = f * .3; q.strokeText(txt, l + w / 2, y0, w); }
        q.fillStyle = "#fff"; q.fillText(txt, l + w / 2, y0 + .5, w); if (x2) { q.fillStyle = "#e0342f"; pill(q, l + w + f * .85, y0, f * 1.55, f * 1.15); q.fill(); q.fillStyle = "#fff"; q.font = font(f * .92, 800); q.fillText("×2", l + w + f * .85, y0 + .5); } else if (hot) fire(q, l + w + f * .85, y0 + f * .55, f * 1.5); return;
      }
      const nw = q.measureText(words).width, room = U * (t.corner ? 2.2 : 1.42); if (nw > room) fs = Math.max(8.5, fs * room / nw); q.font = font(fs, 700); const w0 = q.measureText(words).width, y = own ? y0 - fs * .55 : y0;
      q.strokeStyle = edge; q.lineWidth = fs * .32; q.strokeText(words, x, y); q.fillStyle = "#fff"; q.fillText(words, x, y);
      if (own) { const f2 = fs * (big ? .95 : 1), txt = money(G.toll(view, t.i)); q.font = font(f2, 700); const w = q.measureText(txt).width + f2 * .9, yy = y + fs * 1.18; q.fillStyle = shadeOf(A.SEATS[o.o].color); pill(q, x, yy, w, f2 * 1.35); q.fill(); q.strokeStyle = "#fff"; q.lineWidth = 1; q.stroke(); q.fillStyle = "#fff"; q.fillText(txt, x, yy + .5); }
      if (x2) { const f = fs * .92, bx = x + w0 / 2 + f * .75, by = y - f * .75; q.font = font(f, 800); q.fillStyle = "#d4403e"; pill(q, bx, by, f * 1.9, f * 1.4); q.fill(); q.strokeStyle = "#fff"; q.lineWidth = 1.2; q.stroke(); q.fillStyle = "#fff"; q.fillText("×2", bx, by + .5); }
      if (hot) { const f = Math.max(8, fs * .72), by = y - fs * 1.12, tx = "HOT CITY"; q.font = font(f, 800); const w = q.measureText(tx).width, full = w + f * 2; q.fillStyle = "#c93a1c"; pill(q, x, by, full, f * 1.5); q.fill(); q.strokeStyle = "#fff"; q.lineWidth = 1.2; q.stroke(); fire(q, x - full / 2 + f * .95, by + f * .58, f * 1.3); q.fillStyle = "#fff"; q.textAlign = "center"; q.fillText(tx, x + f * .55, by + .5); }
    }
    const hotAt = (i) => !!(view && view.hot && view.hot.t.includes(i));
    function fire(q, x, y, s) { [["#ff7a1f", 1], ["#ffe066", .55]].forEach(([c, k]) => { q.fillStyle = c; q.beginPath(); q.moveTo(x + s * .04 * k, y - s * k); q.bezierCurveTo(x + s * .1 * k, y - s * .62 * k, x + s * .4 * k, y - s * .5 * k, x + s * .36 * k, y - s * .24 * k); q.bezierCurveTo(x + s * .32 * k, y + s * .04 * k, x - s * .32 * k, y + s * .04 * k, x - s * .36 * k, y - s * .24 * k); q.bezierCurveTo(x - s * .38 * k, y - s * .5 * k, x - s * .02 * k, y - s * .6 * k, x + s * .04 * k, y - s * k); q.fill(); }); } // (x, y) = 불꽃 아래 가운데
    const shadeOf = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.round(v * .62); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

    /* ---------- 매 장면 ---------- */
    function torch(q, x, y, now) { q.fillStyle = "#d9a531"; q.beginPath(); q.moveTo(x - U * .07, y); q.lineTo(x + U * .07, y); q.lineTo(x + U * .025, y + U * .3); q.lineTo(x - U * .025, y + U * .3); q.fill(); for (const [c, s, d] of [["#ff7a1f", 1, 0], ["#ffd23e", .6, 90]]) { const f = 1 + .12 * Math.sin((now + d) / 90); q.fillStyle = c; q.beginPath(); q.moveTo(x, y - U * .34 * s * f); q.quadraticCurveTo(x + U * .16 * s, y - U * .08, x, y); q.quadraticCurveTo(x - U * .16 * s, y - U * .08, x, y - U * .34 * s * f); q.fill(); } }
    function flag(q, x, y, col, now) { q.strokeStyle = "#7b6a4c"; q.lineWidth = Math.max(1, U * .03); q.beginPath(); q.moveTo(x, y); q.lineTo(x, y - U * .52); q.stroke(); const w = U * .3, h = U * .19, s = Math.sin(now / 300 + x) * U * .025; q.fillStyle = col; q.beginPath(); q.moveTo(x, y - U * .52); q.quadraticCurveTo(x + w * .5, y - U * .52 - s, x + w, y - U * .52 + s + h * .2); q.lineTo(x + w * .8, y - U * .52 + h * .6); q.lineTo(x + w, y - U * .52 + h + s); q.quadraticCurveTo(x + w * .5, y - U * .52 + h - s, x, y - U * .52 + h); q.fill(); q.strokeStyle = "rgba(255,255,255,.8)"; q.lineWidth = .8; q.stroke(); }
    const seeded = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const FXB = { // 미니어처 뒤
      aurora(q, x, y, s, now) { // 봉우리 뒤에서 피어올라 산 위로 흐르는 오로라 리본 셋(밤하늘 판 없음 — 옆 칸을 가리지 않게 받침 너비 안에서만)
        q.save(); const t = now / 2600, W = s * .62, n = Math.max(40, Math.round(W / 1.5)), dx = W / n;
        [["28,214,140", "70,120,255", 0, 1.25, -.31, .42], ["40,232,190", "150,80,240", 2.2, 1.05, -.38, .34], ["110,240,130", "225,80,190", 4.3, .8, -.27, .3]].forEach(([lo, hi, ph, am, by0, len]) => {
          for (let i = 0; i < n; i++) {
            const u = i / (n - 1), edge = Math.pow(Math.sin(u * Math.PI), .8), by = y + s * (by0 + Math.sin(u * 5.2 + t * .8 + ph) * .045 + Math.sin(u * 11 - t * 1.2 + ph) * .014), ray = .72 + .28 * Math.sin(u * 38 + t * 1.8 + Math.sin(u * 13 + ph) * 2.4), h = s * len * (.7 + .3 * ray) * (.55 + .45 * edge), a = Math.min(.95, am * edge * ray * (.62 + .38 * Math.sin(u * 6 - t * .9 + ph * 2)));
            if (a < .01) continue; const g = q.createLinearGradient(0, by + s * .012, 0, by - h);
            g.addColorStop(0, `rgba(${lo},0)`); g.addColorStop(.08, `rgba(${lo},${a})`); g.addColorStop(.35, `rgba(${lo},${a * .68})`); g.addColorStop(.68, `rgba(${hi},${a * .5})`); g.addColorStop(1, `rgba(${hi},0)`); q.fillStyle = g; q.fillRect(x - s * .04 - W / 2 + i * dx, by - h, dx + .35, h + s * .012);
          }
        }); q.restore();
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
      const m = A.mini(t.id), o = view && view.own[t.i], lv = o ? o.lv : 0, [x, y] = miniAt(t), span = miniSpan(t, lv), [px, py] = pt(x, y), s = span * U;
      if (!shown(t)) {
        if (o && lv && lv < 4) { const u = pulse[t.i] ? Math.min(1, (now - pulse[t.i]) / 520) : 1, d = u < 1 ? Math.pow(1 - u, 2) * 1.6 : 0; if (u >= 1) delete pulse[t.i]; stand(q, bld(t.id, lv, o.o), ...bldAt(t), BSPAN[lv] * BUP, { z: d }); }
        if (o) flag(q, ...pt(...at(t, -t.w / 2 + .17, -.34)), A.SEATS[o.o].color, now);
        if (view && view.oly.some((v) => v.t === t.i)) torch(q, px - U * .34, py - U * .72, now);
        if (o && G.monopoly(view, t.i)) { q.save(); q.globalAlpha = .45 + .35 * Math.sin(now / 380); q.strokeStyle = "#ffd54a"; q.lineWidth = U * .06; quad(q, t, -t.w / 2 + .03, t.w / 2 - .03, -DEEP / 2 + .03, DEEP / 2 - .03); q.stroke(); q.restore(); }
        return;
      }
      if (lv === 4) { const r = U * .62; q.save(); q.translate(px, py); q.scale(1, SY); q.strokeStyle = "#e8b93c"; q.lineWidth = U * .06; q.shadowColor = "#ffd65a"; q.shadowBlur = (8 + 5 * Math.sin(now / 500)) * dpr; q.beginPath(); q.arc(0, 0, r, 0, 7); q.stroke(); q.restore(); }
      if (FXB[m.fx]) FXB[m.fx](q, px, py, s, now);
      if (m.fx === "spin" && img.spin) { const f = Math.floor(now / 160) % A.spin.frames, z = A.spin.size; q.drawImage(img.spin, f % A.spin.cols * z, Math.floor(f / A.spin.cols) * z, z, z, px - s * m.anchor[0], py - s * m.anchor[1], s, s); }
      else { const pop = pulse[t.i]; let sx = 1, sy = 1; if (pop) { const u = Math.min(1, (now - pop) / 520); if (u >= 1) delete pulse[t.i]; sy = 1 + .28 * Math.sin(u * Math.PI * 2.5) * (1 - u); sx = 1 - .12 * Math.sin(u * Math.PI * 2.5) * (1 - u); } stand(q, "m:" + t.id, x, y, span, { anchor: m.anchor, sx, sy }); }
      if (FXF[m.fx]) FXF[m.fx](q, px, py, s, now);
      if (o) flag(q, ...pt(...at(t, -t.w / 2 + .17, -.34)), A.SEATS[o.o].color, now);
      if (view) {
        if (view.oly.some((v) => v.t === t.i)) torch(q, px - U * .34, py - U * .72, now);
        if (hotAt(t.i)) { const k = 1 + .1 * Math.sin(now / 130 + t.i); fire(q, px + (lv && lv < 4 ? -U * .3 : 0), py - U * (lv === 4 ? 1.75 : 1.32), U * .42 * k); }
        if (o && G.monopoly(view, t.i)) { q.save(); q.globalAlpha = .45 + .35 * Math.sin(now / 380); q.strokeStyle = "#ffd54a"; q.lineWidth = U * .06; quad(q, t, -t.w / 2 + .03, t.w / 2 - .03, -DEEP / 2 + .03, DEEP / 2 - .03); q.stroke(); q.restore(); }
      }
    }
    // 컬러 독점: 같은 색 도시를 판 바깥쪽에서 한 줄로 이음(가운데로 빛이 지나감)
    const GROUP = {}; T.forEach((t) => { const p = place(t.i); if (p.type === "city") (GROUP[p.group] = GROUP[p.group] || []).push(t); });
    function links(q, now) {
      if (!view || !view.own) return; for (const g in GROUP) {
        const a = GROUP[g]; if (!G.monopoly(view, a[0].i)) continue; const off = (t) => pt(t.c[0] + t.o[0] * (DEEP / 2 + .13), t.c[1] + t.o[1] * (DEEP / 2 + .13)), A0 = off(a[0]), A1 = off(a[a.length - 1]), col = P.GROUPS[g].color; q.save(); q.lineCap = "round";
        [["#fff", .2], ["#e8b93c", .15], [col, .09]].forEach(([c, w]) => { q.strokeStyle = c; q.lineWidth = Math.max(1.5, U * w); q.beginPath(); q.moveTo(...A0); q.lineTo(...A1); q.stroke(); });
        a.forEach((t) => { const [x, y] = off(t); q.fillStyle = "#fff"; q.beginPath(); q.arc(x, y, U * .17, 0, 7); q.fill(); q.fillStyle = col; q.beginPath(); for (let k = 0; k < 10; k++) { const r = U * (k % 2 ? .06 : .14), an = -Math.PI / 2 + k * Math.PI / 5; q.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } q.fill(); });
        if (!still) { const u = (now / 1700) % 1, x = A0[0] + (A1[0] - A0[0]) * u, y = A0[1] + (A1[1] - A0[1]) * u; q.fillStyle = "#fffbe0"; q.shadowColor = "#ffd54a"; q.shadowBlur = 12 * dpr; q.globalAlpha = Math.sin(u * Math.PI); q.beginPath(); q.arc(x, y, U * .08, 0, 7); q.fill(); } q.restore();
      }
    }
    // 인기 여행지가 바뀔 때: 옛 도시의 불꽃이 연기로 꺼지고, 판 가운데에서 새 도시로 불꽃이 날아감
    async function hot(from, to) {
      from.forEach((i) => { const [x, y] = pt(...miniAt(T[i])); puff(x, y - U * 1.4, "#8b8f98", 7, .9); }); const [mx, my] = pt(0, 0);
      push(1300 / speed, (q, u) => { q.globalAlpha = .34 * Math.sin(u * Math.PI); q.fillStyle = "#3a0f16"; q.fillRect(0, 0, W, HH); q.globalAlpha = 1; });
      to.forEach((i, n) => { const [x, y] = pt(...miniAt(T[i])), ty = y - U * 1.3; push(620 / speed, (q, u) => { const e = ease(u); for (let k = 5; k >= 0; k--) { const v = Math.max(0, e - k * .035); q.globalAlpha = (1 - k / 6) * .9; fire(q, mx + (x - mx) * v, my + (ty - my) * v - Math.sin(v * Math.PI) * U * 1.8, U * (.85 - k * .1)); } q.globalAlpha = 1; }, n * 150 / speed); setTimeout(() => burst(x, ty, "#ff8a2b", 18), (620 + n * 150) / speed); });
      glow(to); await tween(980, () => {});
    }
    function drawToken(q, k, now) {
      const v = tokens[k]; if (!v || v.hide) return; const [px, py] = pt(v.x, v.y), cur = view && view.turn === k && view.phase !== "end", span = 1.9;
      q.fillStyle = "rgba(20,35,65,.28)"; q.beginPath(); q.ellipse(px + 2, py, U * .24, U * .13, 0, 0, 7); q.fill();
      if (cur) { const u = (now / 1100) % 1; q.save(); q.translate(px, py); q.scale(1, SY); q.strokeStyle = A.SEATS[k].color; q.globalAlpha = 1 - u; q.lineWidth = U * .06; q.beginPath(); q.arc(0, 0, U * (.26 + u * .34), 0, 7); q.stroke(); q.restore(); }
      const st = Math.min(.16, (v.z || 0) * .22); stand(q, "t:" + k + (v.back ? "b" : "f"), v.x, v.y, span, { z: v.z || 0, sx: (v.flip ? -1 : 1) * (1 - st * .5), sy: 1 + st, alpha: v.alpha }); // 뛸 때 살짝 길어짐
      if (cur && !v.moving) { const yy = py - U * 1.12 - Math.abs(Math.sin(now / 330)) * U * .1; q.fillStyle = A.SEATS[k].color; q.strokeStyle = "#fff"; q.lineWidth = 1.6; q.beginPath(); q.moveTo(px - U * .13, yy); q.lineTo(px + U * .13, yy); q.lineTo(px, yy + U * .17); q.closePath(); q.fill(); q.stroke(); }
    }
    // 가운데 바다: 지나가는 구름 그림자 + 물비늘(판 그림 위에 얹는 움직임)
    const INNER = H - DEEP;
    function sea(q, now) {
      if (still) return; q.save(); q.beginPath(); [[-INNER, -INNER], [INNER, -INNER], [INNER, INNER], [-INNER, INNER]].forEach(([x, y], i) => { const p = pt(x, y); i ? q.lineTo(...p) : q.moveTo(...p); }); q.closePath(); q.clip();
      for (let i = 0; i < 3; i++) { const u = ((now / 46000 + i / 3) % 1) * 2.6 - 1.3, [x, y] = pt(u * INNER * 1.2, (seeded(i, 5) - .5) * INNER * 1.3 - u * INNER * .4), r = U * (2.1 + i * .5), gr = q.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(16,52,104,.17)"); gr.addColorStop(1, "rgba(16,52,104,0)"); q.fillStyle = gr; q.save(); q.translate(x, y); q.scale(1, .5); q.translate(-x, -y); q.fillRect(x - r, y - r, r * 2, r * 2); q.restore(); }
      q.fillStyle = "#fff"; for (let i = 0; i < 54; i++) { const tw = Math.sin(now / 620 + i * 2.4); if (tw < .15) continue; const [x, y] = pt((seeded(i, 1) - .5) * INNER * 1.9 + Math.sin(now / 5000 + i) * .08, (seeded(i, 2) - .5) * INNER * 1.9), w = U * (.07 + seeded(i, 3) * .1) * tw; q.globalAlpha = (tw - .15) * .75; q.beginPath(); q.ellipse(x, y, w, Math.max(.6, U * .012), 0, 0, 7); q.fill(); }
      q.restore(); q.globalAlpha = 1;
    }
    function frame(now) {
      raf = 0; const busy = anims.size || floats.length || bits.length;
      if (!busy && !dirty && now - last < 40) return ask(); last = now;
      if (dirty) { drawBase(); dirty = false; }
      [...anims].forEach((a) => a(now));
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = "high";
      sea(g, now);
      if (picks) T.forEach((t) => { // 고를 수 있는 칸은 환하게, 나머지는 어둡게
        const on = picks.includes(t.i); g.save(); quad(g, t, -t.w / 2 + .03, t.w / 2 - .03, -DEEP / 2 + .03, DEEP / 2 - .03); g.fillStyle = on ? (t.i === hover ? "#ffb91f" : "#ffe27a") : "#16304f"; g.globalAlpha = on ? (t.i === hover ? .9 : .5 + .25 * Math.sin(now / 260)) : .42; g.fill(); if (on) { g.globalAlpha = 1; g.strokeStyle = "#f0a51c"; g.lineWidth = Math.max(2, U * .05); g.stroke(); } g.restore();
      });
      if (focus != null) { const t = T[focus]; g.save(); g.strokeStyle = "#fff"; g.shadowColor = "#ffd54a"; g.shadowBlur = 14 * dpr; g.lineWidth = 3; quad(g, t, -t.w / 2 + .03, t.w / 2 - .03, -DEEP / 2 + .03, DEEP / 2 - .03); g.stroke(); g.restore(); }
      links(g, now);
      T.map((t) => { const [x, y] = miniAt(t); return [x - y, t]; }).sort((a, b) => a[0] - b[0]).forEach((e) => drawMini(g, e[1], now));
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tags, 0, 0); g.restore();
      if (picks && picks.length <= 12) picks.forEach((i) => { const [x, y] = pt(...miniAt(T[i])), yy = y - U * (1.5 + .12 * Math.sin(now / 200 + i)); g.fillStyle = "#ffcf33"; g.strokeStyle = "#7a4d00"; g.lineWidth = 2; g.lineJoin = "round"; g.beginPath(); g.moveTo(x - U * .24, yy - U * .3); g.lineTo(x + U * .24, yy - U * .3); g.lineTo(x, yy); g.closePath(); g.stroke(); g.fill(); });
      tokens.map((v, k) => [v.x - v.y, k]).sort((a, b) => a[0] - b[0]).forEach((e) => drawToken(g, e[1], now)); // 말은 늘 위에(찾기 쉽게)
      if (diceAt) drawDice(now);
      if (planeAt) { const s = planeAt.s * U, p = pre("plane", s); if (p) { g.save(); g.translate(planeAt.x, planeAt.y); if (planeAt.flip) g.scale(-1, 1); g.rotate(planeAt.r || 0); g.drawImage(p, -s / 2, -s / 2, s, s); g.restore(); } }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i], u = (now - b.t0) / b.ms; if (u >= 1) { bits.splice(i, 1); continue; } if (u < 0) continue; b.draw(g, u, now); }
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i], u = (now - f.t0) / 1500; if (u >= 1) { floats.splice(i, 1); continue; } if (u < 0) continue; g.globalAlpha = u > .7 ? (1 - u) / .3 : 1; g.font = font(f.size, 800); g.textAlign = "center"; g.lineJoin = "round"; g.strokeStyle = "#fff"; g.lineWidth = f.size * .28; const y = f.y - ease(Math.min(1, u * 1.6)) * U * .7; g.strokeText(f.text, f.x, y); g.fillStyle = f.color; g.fillText(f.text, f.x, y); g.globalAlpha = 1; }
      if (!still || anims.size || floats.length || bits.length || dirty) ask();
    }
    function ask() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
    document.addEventListener("visibilitychange", ask);
    // t: 0 → 1. 배속(speed)을 따름. 화면이 숨으면 바로 끝까지
    function tween(ms, f) { return new Promise((ok) => { if (still) ms = Math.min(ms, 120); const d = ms / speed; let t0 = null; const end = () => { anims.delete(a); clearTimeout(tm); f(1); ok(); }; const a = (now) => { if (t0 == null) t0 = now; const u = Math.min(1, (now - t0) / d); if (u >= 1) end(); else f(u); }; const tm = setTimeout(end, d + 400); anims.add(a); ask(); }); }

    /* ---------- 말 ---------- */
    const SPOT = [[-.2, -.1], [.2, -.1], [-.2, -.4], [.2, -.4]];
    function rest(k, i) { const t = T[i], s = SPOT[k], m = t.corner ? 1.9 : 1; return at(t, s[0] * m, s[1] * (t.corner ? .9 : 1) + (t.corner ? -.05 : 0)); }
    function face(v, dx, dy) { const sx = dx + dy, sy = dx - dy; if (Math.abs(sx) < .01 && Math.abs(sy) < .01) return; v.back = sy < -.01; v.flip = sx < 0; }
    function setView(s) { view = s; tokens.length = 0; s.players.forEach((p, k) => { const [x, y] = rest(k, p.pos), d = T[p.pos].d; const v = { x, y, hide: !p.alive }; face(v, d[0], d[1]); tokens.push(v); }); dirty = true; ask(); }
    async function hop(k, from, steps, onStep) {
      const v = tokens[k]; v.moving = true; const ms = steps > 8 ? 170 : 215;
      for (let n = 1; n <= steps; n++) { const i = (from + n) % 40, [x0, y0] = [v.x, v.y], [x1, y1] = rest(k, i); face(v, x1 - x0, y1 - y0); await tween(ms, (u) => { v.x = x0 + (x1 - x0) * u; v.y = y0 + (y1 - y0) * u; v.z = Math.sin(u * Math.PI) * .42; }); v.z = 0; puff(...pt(v.x, v.y), "#fff", 3, .45); onStep && onStep(i); }
      v.moving = false; ask();
    }
    async function slide(k, to) { const v = tokens[k], [x0, y0] = [v.x, v.y], [x1, y1] = rest(k, to); v.moving = true; await tween(650, (u) => { const e = ease(u); v.x = x0 + (x1 - x0) * e; v.y = y0 + (y1 - y0) * e; v.z = Math.sin(u * Math.PI) * 2; }); v.z = 0; v.moving = false; const d = T[to].d; face(v, d[0], d[1]); }
    async function fly(k, to) { // 비행기를 타고 목적지로
      const v = tokens[k], a = pt(v.x, v.y), [x1, y1] = rest(k, to), b = pt(x1, y1), flip = b[0] < a[0], top = Math.min(a[1], b[1]) - U * 3.4; v.hide = true;
      const p = (u) => { const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * (a[0] + (b[0] - a[0]) * .15) + 3 * w * u * u * (a[0] + (b[0] - a[0]) * .85) + u * u * u * b[0], w * w * w * (a[1] - U * .4) + 3 * w * w * u * top + 3 * w * u * u * top + u * u * u * (b[1] - U * .4)]; };
      await tween(1700, (u) => { const e = ease(u), q = p(e), n = p(Math.min(1, e + .01)), an = Math.atan2(n[1] - q[1], Math.abs(n[0] - q[0]) + .001); planeAt = { x: q[0], y: q[1], s: 1.6 + 1.2 * Math.sin(u * Math.PI), flip, r: Math.max(-.9, Math.min(.7, an - .35)) }; if (Math.random() < .5) puff(q[0] - (flip ? -1 : 1) * U * .5, q[1], "#fff", 1, .5); });
      planeAt = null; v.hide = false; v.x = x1; v.y = y1; const d = T[to].d; face(v, d[0], d[1]); burst(b[0], b[1], "#fff");
    }

    /* ---------- 주사위 ---------- */
    function dieAt(f, x, y, s) { const z = A.dice.size, im = img.dice; if (im) g.drawImage(im, f % 6 * z, Math.floor(f / 6) * z, z, z, x - s / 2, y - s / 2, s, s); }
    function drawDice(now) { const s = U * 1.75; diceAt.forEach((d) => { g.fillStyle = `rgba(15,35,65,${.32 - d.h * .05})`; g.beginPath(); g.ellipse(d.x + d.h * U * .12, d.y + s * .3, s * (.34 - d.h * .03), s * .17, 0, 0, 7); g.fill(); dieAt(d.f, d.x, d.y - d.h * U, s); }); }
    async function dice(d) {
      const c = pt(0, 0), from = [cx, cy + U * 3.4]; let i0 = Math.floor(Math.random() * 12), i1 = i0 + 5;
      const to = [[c[0] - U * 1.05, c[1] - U * .25], [c[0] + U * 1.05, c[1] + U * .2]];
      await tween(1000, (u) => { diceAt = d.map((v, k) => { const e = 1 - Math.pow(1 - u, 2.2), b = Math.abs(Math.cos(u * Math.PI * 2.5)) * (1 - u) * 2.4, f = u > .93 ? v - 1 : 6 + Math.floor((k ? i1 : i0) + u * (1.6 - u) * 26) % 12; return { x: from[0] + (to[k][0] - from[0]) * e, y: from[1] + (to[k][1] - from[1]) * e, h: b, f }; }); });
      await tween(420, () => {});
    }
    const clearDice = () => { diceAt = null; ask(); };

    /* ---------- 효과 ---------- */
    const push = (ms, draw, delay = 0) => { if (still) return; bits.push({ t0: performance.now() + delay, ms: ms, draw }); ask(); };
    function puff(x, y, col, n = 6, sz = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, r = U * (.1 + Math.random() * .2) * sz; push(520, (q, u) => { q.globalAlpha = (1 - u) * .8; q.fillStyle = col; q.beginPath(); q.arc(x + Math.cos(a) * r * 2 * u, y + Math.sin(a) * r * u, r * (.5 + u * .6), 0, 7); q.fill(); q.globalAlpha = 1; }); } }
    function burst(x, y, col = "#ffd54a", n = 16) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * .3, r = U * (.7 + Math.random() * .8), s = U * (.05 + Math.random() * .06), c = i % 3 ? col : "#fff"; push(720, (q, u) => { const e = 1 - Math.pow(1 - u, 3); q.globalAlpha = 1 - u * u; q.fillStyle = c; q.beginPath(); q.arc(x + Math.cos(a) * r * e, y + Math.sin(a) * r * e * .8 + u * u * U * .4, s * (1 - u * .5), 0, 7); q.fill(); q.globalAlpha = 1; }); } }
    function coins(x0, y0, x1, y1, n = 9) { // 금화가 줄지어 날아감
      for (let i = 0; i < n; i++) { const ox = (Math.random() - .5) * U * .7, oy = (Math.random() - .5) * U * .4, r = Math.max(6, U * .13), hh = U * (1 + Math.random()); push(720 / speed, (q, u) => { const e = ease(u), x = x0 + ox * (1 - e) + (x1 - x0) * e, y = y0 + oy * (1 - e) + (y1 - y0) * e - Math.sin(u * Math.PI) * hh, w = Math.abs(Math.cos(u * 9 + i)) * .75 + .25; q.fillStyle = "#c78a17"; q.beginPath(); q.ellipse(x, y + r * .14, r * w, r, 0, 0, 7); q.fill(); q.fillStyle = "#ffd04a"; q.beginPath(); q.ellipse(x, y, r * w, r, 0, 0, 7); q.fill(); q.strokeStyle = "#fff0b0"; q.lineWidth = 1.2; q.beginPath(); q.ellipse(x, y, r * w * .68, r * .68, 0, 0, 7); q.stroke(); }, i * 45 / speed); }
      return new Promise((ok) => setTimeout(ok, (still ? 60 : 720 + n * 45) / speed));
    }
    function fireworks(i) { const [x, y] = tileXY(i); ["#ff6b5e", "#ffd54a", "#5fc7ff", "#8be07a"].forEach((c, k) => setTimeout(() => burst(x + (seeded(k, 1) - .5) * U * 2.4, y - U * (1.2 + seeded(k, 2) * 1.3), c, 20), k * 190)); }
    function glow(list) { list.forEach((i, n) => push(1500, (q, u) => { const t = T[i]; q.save(); q.globalAlpha = Math.sin(u * Math.PI); q.fillStyle = "#ffe27a"; quad(q, t, -t.w / 2 + .02, t.w / 2 - .02, -DEEP / 2 + .02, DEEP / 2 - .02); q.globalCompositeOperation = "soft-light"; q.fill(); q.globalCompositeOperation = "source-over"; q.strokeStyle = "#ffcf33"; q.shadowColor = "#ffcf33"; q.shadowBlur = 18 * dpr; q.lineWidth = 4; q.stroke(); q.restore(); }, n * 130)); }
    function float(x, y, text, color, delay = 0) { floats.push({ x, y, text, color, size: Math.max(15, U * .42), t0: performance.now() + delay }); ask(); }

    const tileXY = (i) => pt(...at(T[i], 0, 0)), tokenXY = (k) => (tokens[k] ? pt(tokens[k].x, tokens[k].y, .7) : [cx, cy]);
    /* ---------- 크기 · 누르기 ---------- */
    // pad: 화면 가장자리에서 비워 둘 px { l, r, t, b }
    function resize(pad = {}) {
      const r = cv.getBoundingClientRect(); if (!r.width) return; W = r.width; HH = r.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr);
      const l = pad.l || 0, rr = pad.r || 0, t = pad.t || 0, b = pad.b || 0, w = W - l - rr, h = HH - t - b; U = Math.min(w / 18.75, h / 12.35);
      cx = l + w / 2; cy = t + h / 2 + U * .16; for (const k in small) delete small[k]; dirty = true; ask();
    }
    function hit(x, y) { const u = (x - cx) / (K * U), v = (y - cy) / (K * SY * U), X = (u + v) / 2, Y = (u - v) / 2; for (const t of T) { const dx = X - t.c[0], dy = Y - t.c[1], al = dx * t.d[0] + dy * t.d[1], aw = dx * t.a[0] + dy * t.a[1]; if (Math.abs(al) <= t.w / 2 && Math.abs(aw) <= DEEP / 2) return t.i; } return -1; }
    const xy = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener("click", (e) => { const i = hit(...xy(e)); if (i >= 0) onTile(i, !!picks && picks.includes(i)); });
    cv.addEventListener("pointermove", (e) => { const i = hit(...xy(e)); if (i !== hover) { hover = i; cv.style.cursor = i >= 0 ? "pointer" : ""; ask(); } });
    return { prepare, resize, setView, redraw(s) { if (s) view = s; dirty = true; ask(); }, hop, slide, fly, hot, dice, clearDice, burst, coins, fireworks, glow, float, puff, tileXY, tokenXY,
      pop(i) { pulse[i] = performance.now(); dirty = true; ask(); }, pick(a) { picks = a; ask(); }, focus(i) { focus = i; ask(); }, speed(v) { speed = v; }, unit: () => U, center: () => [cx, cy], wait: (ms) => tween(ms, () => {}), hide(k) { if (tokens[k]) tokens[k].hide = true; ask(); } };
  }
  CM.scene = { create };
  CM.money = (n) => (Math.abs(n) >= 10000 ? `${Math.floor(n / 10000)}억${n % 10000 ? " " + (n % 10000).toLocaleString("ko-KR") + "만" : ""}` : n.toLocaleString("ko-KR") + "만");
})(globalThis);
