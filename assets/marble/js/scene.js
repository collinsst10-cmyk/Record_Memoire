/**
 * CREW MARBLE — 게임판 그리기 (Canvas 2D · 고정 시점: 45도 방향에서 35도 내려다본 직교 그림)
 * 바닥(판 · 칸 색 · 이름 · 그림자)은 한 번 그려 두고 바뀔 때만 다시, 움직이는 것(미니어처 · 말 · 효과)만 매 장면 그림
 * 칸 배치는 board.js, 그림 주소는 assets.js 에서만 가져옴
 */
(function (root) {
  const CM = root.CM, B = CM.board, P = CM.places, G = CM.engine, A = CM.assets, TP = CM.tempo;
  const SIDE = 12.8, DEEP = 1.9, H = SIDE / 2, K = Math.SQRT1_2, SY = Math.sin(35 * Math.PI / 180), SZ = Math.cos(35 * Math.PI / 180);
  const DIR = [[-1, 0], [0, 1], [1, 0], [0, -1]], OUT = [[0, -1], [-1, 0], [0, 1], [1, 0]], AWAY = [[0, 1], [-1, 0], [0, 1], [-1, 0]];
  // 칸마다: 가운데 c, 진행 방향 d, 바깥 o, 화면 안쪽(먼 쪽) a, 너비 w
  // 판의 크기는 어느 맵이나 같고, 칸 수가 적은 맵은 칸이 그만큼 넓어짐(40칸 = 너비 1, 36칸 = 1.125). 맵이 바뀌면 배열은 두고 속만 새로
  const T = []; CM.maps.on(() => T.splice(0, T.length, ...B.TILES.map((t) => {
    const w = (SIDE - DEEP * 2) / (t.n - 1), d = DIR[t.side], o = OUT[t.side], along = t.corner ? H - DEEP / 2 : H - DEEP - (t.k - .5) * w, deep = H - DEEP / 2;
    return { i: t.i, id: t.id, corner: t.corner, side: t.side, d, o, a: AWAY[t.side], w: t.corner ? DEEP : w, c: [o[0] * deep - d[0] * along, o[1] * deep - d[1] * along] };
  })));
  /* 맵마다 다른 판(없으면 세계 여행의 것): port 바깥 배경 · base 판 틀(둘 다 2720x1530, 자리는 yw-port · yw-base 와 같음) · floor 가운데 바닥이 틀 그림에 들어 있는지(아니면 바깥 바다를 이어 그림)
     gap 칸 사이 홈 · side 칸 옆면 셋 · pale 땅 바닥에 섞는 색 [색, 비율] · rim 칸 가장자리를 물들이는 색 · soil 랜드마크가 선 칸의 바닥 · fall 판 그림자
     공포맵(사용자 2027-01-02 「뭔가 좀 휑하고 잘 안보이는 느낌도 있다」): 배경 · 가운데는 어둡게, 칸 바닥과 틀은 밝게 — 어두운 미니어처가 묻히지 않게. 칸까지 어둡게 하지 말 것 */
  const SKIN = { world: {}, yongwon: { port: "board/yw-port.webp?v=1", base: "board/yw-base.webp?v=1", soil: "#ece0c8", fall: "rgba(4,30,60,.55)" },
    horror: { port: "board/hz-outer.webp?v=4", base: "board/hz-base.webp?v=4", floor: true, gap: "#101a1d", side: ["#4d5b5e", "#879598", "#b4c0c0"], pale: ["#d3dcda", .6], rim: "#aebfc0", soil: "#a4b0b0", fall: "rgba(0,6,10,.7)" } }, skin = () => SKIN[CM.maps.now] || SKIN.world;
  const BAND = .58, WIDE = .83; // 이름 띠의 깊이 · 배수가 걸린 칸의 띠
  const at = (t, al, aw) => [t.c[0] + t.d[0] * al + t.a[0] * aw, t.c[1] + t.d[1] * al + t.a[1] * aw];
  const place = (i) => P.PLACES[B.TILES[i].id];
  const FACE = getComputedStyle(document.documentElement).getPropertyValue("--face").trim() || "sans-serif", font = (px, w = 700) => `${w} ${px}px ${FACE}`; // 글꼴은 marble.css 의 --face 한 곳
  // 한 번 그려 두고 쓰는 그림은 그래픽 장치가 아니라 보통 메모리에 그림: 아이폰(웹킷)은 캔버스마다 그래픽 메모리를 따로 잡고 그리기가 밀리면 화면 전체가 기다림 — 첫 판에 300장이 몰려 구름에서 멈췄음(2027-01-02). 매 장면 새로 그리는 것만 그냥 getContext
  const pen = (c) => c.getContext("2d", { willReadFrequently: true }), toss = (c) => { c.width = c.height = 0; }; // toss: 다 쓴 중간 그림의 메모리를 바로 놓음(안 그러면 아이폰에서 한참 남음)
  // 받자마자 풀어 둠(decode) — 안 그러면 구름이 덮은 사이 판을 처음 그릴 때 큰 그림을 한꺼번에 푸느라 화면이 멈춤. 12초가 지나도 안 오는 그림은 비워 두고 시작하고, 늦게 오면 late 로 넣음
  const load = (src, late) => new Promise((ok) => { const im = new Image(); let gone = false; const tm = setTimeout(() => { gone = true; console.warn("그림 늦음", src); ok(null); }, late ? 12000 : 60000), done = (v) => { clearTimeout(tm); if (gone) { if (v && late) late(v); } else ok(v); };
    im.onload = () => { const end = () => done(im); im.decode ? Promise.race([im.decode(), new Promise((k) => setTimeout(k, 1500))]).then(end, end) : end(); }; im.onerror = () => { console.warn("그림 없음", src); done(null); }; im.src = src; });
  const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, FX = CM.fxart; // 효과 그림(js/fxart.js). 스튜디오처럼 없는 곳에서는 예전 모양
  // 그래픽 품질(설정 창, 이 기기에만 저장): low = 환경 움직임 끔 · 입자 절반, std = 기본, high = 랜드마크 반짝임 추가. 규칙 · 결과와는 무관
  let gfx = "std"; try { gfx = localStorage.getItem("cm.gfx") || "std"; } catch (e) {} const calm = () => still || gfx === "low";

  function create(cv, onTile) {
    const g = cv.getContext("2d"); let U = 60, cx = 0, cy = 0, W = 0, HH = 0, dpr = 1, view = null, base = null, ground = null, tags = null, dirty = true, picks = null, hover = -1, raf = 0, last = 0, speed = 1;
    const img = {}, small = {}, anims = new Set(), floats = [], bits = []; let tokens = [], jet = null, diceAt = null, focus = null, pulse = {};
    const pt = (x, y, z = 0) => [cx + (x + y) * K * U, cy + (x - y) * K * SY * U - z * SZ * U];

    /* ---------- 그림 준비 ---------- */
    async function prepare(step) {
      const list = { center: "board/center-deep.webp?v=1" }; T.forEach((t) => { list["m:" + t.id] = A.tile(t.id); }); // 모서리 이름은 그림 속 간판(scripts/marble/cornerlow.py)
      Object.keys(CM.characters.CHARS).forEach((c) => { list["c:" + A.crew(c)] = A.pawn(c); }); (A.PAWN_BACK || []).forEach((c) => { list["cb:" + A.crew(c)] = A.pawnBack(c); }); // 뒷모습 그림이 있는 캐릭터만(없으면 앞모습)
      Object.assign(list, { board: A.board.src, base: A.base.src, plane: A.plane, "plane-back": A.planeBack, spin: A.spin.src, aurora: A.aurora, frames: A.frames, chance: A.chanceTile, rim: A.tileRim, wallHot: "board/wall-hot.webp?v=3", wallOly: "board/wall-oly.webp?v=3", chanceCard: "board/chance-card.webp?v=1", "f:casino": A.macauTile, "f:tax": A.taxTile, cashStack: A.cashStack, stack: A.deck.stack, tray: A.deck.tray });
      if (FX) FX.ready(); const ks = Object.keys(list); let n = 0;
      await Promise.all(ks.map(async (k) => { img[k] = await load(list[k], (im) => { const t = k.startsWith("m:") && T.find((x) => "m:" + x.id === k); if (t && lot(t)) img["t:" + t.id] = plot(t, im); else img[k] = im; dirty = true; ask(); }); step && step(++n / ks.length); }));
      ["spin", "aurora"].forEach((k) => { const m = img[k]; if (!m || !m.naturalWidth) return; const c = document.createElement("canvas"); c.width = m.naturalWidth; c.height = m.naturalHeight; pen(c).drawImage(m, 0, 0); img[k] = c; }); // 여러 장을 모은 그림은 캔버스로 바꿔 둠(매 장면 다시 풀지 않게)
      T.forEach((t) => { if (lot(t)) { img["t:" + t.id] = plot(t); delete img["m:" + t.id]; } }); // 만든 뒤에는 원본을 놓아 메모리를 아낌
      try { await Promise.all([document.fonts.load(font(12)), document.fonts.load(font(12, 600))]); } catch (e) {}
    }
    /* 칸을 꽉 채우는 도시 · 관광지(사용자 2026-12-26 「꽉찬 느낌보다 튀어나오는 느낌」): 정사각 받침의 앞쪽 테두리 · 옆면을 잘라 내고, 바닥을 칸 기울기(35도)에 맞춘 뒤, 이름 띠까지 남는 자리를 그 도시의 앞쪽 땅으로 이어 칠함.
       PLOT: 원본 그림(640)에서 받침 윗면의 뒤 꼭짓점 top · 앞 꼭짓점 bot · 반너비 half, 칸 안의 땅 크기 w x d(칸 단위), size = 만든 그림 한 변 */
    const PLOT = (() => { const inset = .1, w = 1 - .07 - inset * 2, half = 217, size = 720, d = DEEP - .035 * 2 - BAND - inset * 2; return { inset, w, d, half, size, top: 340, bot: 557, dx: 40, fy: SY * half / 108.5, span: size * w * K / half, art: 640 * w * K / half }; })();
    PLOT.anchor = [(320 + PLOT.dx) / PLOT.size, (PLOT.top + PLOT.bot) / 2 * PLOT.fy / PLOT.size];
    const CW = DEEP - .035 * 2 - .062 * 2, PW = (t) => (t.corner ? CW : t.w - .07 - PLOT.inset * 2), CK = (t) => PW(t) / PLOT.w; // 모서리 칸의 땅 한 변 · 그 칸의 땅 너비 · 너비 1인 도시 칸에 견준 배율
    const BARE = { chance: 1, capsule: 1, claw: 1, flea: 1, play: 1, market: 1, hand: 1 }, flat = (id) => BARE[P.get(id).type] && !(A.PROPS || {})[id]; // 미니어처를 세우지 않는 칸(assets.js 의 PROPS 에 그림이 적힌 칸은 섬)
    const lot = (t) => t.corner || P.buyable(t.id) || ["market", "freddy", "live"].includes(P.get(t.id).type), lotKey = (t) => (lot(t) ? "t:" : "m:") + t.id;
    // im = 받침이 있는 정사각 그림, src = 그 그림에서 땅으로 쓸 윗면(뒤 꼭짓점 top · 앞 꼭짓점 bot · 반너비 half).
    const BESIDE = { "yw-school": [442, 430, 198, 96], "hz-start": [442, 430, 198, 96] }; // 말이 서도 안 가리게 칸 바로 옆에 세운 간판(그림 안 x · y · 너비 · 높이): 땅 밖이라 잘리는 것을 그 자리만 되살림
    function plot(t, im = img["m:" + t.id], from = PLOT) {
      if (!im) return null; const { half: hx, size, dx, fy, bot } = PLOT, hy = hx * SY, bx = 320 + dx, by = bot * fy, f = t.a[1] ? -1 : 1, ext = t.corner ? 0 : (PLOT.d - PW(t)) / PW(t), m = hx / from.half, c = document.createElement("canvas"); c.width = c.height = size; const q = pen(c); q.imageSmoothingQuality = "high";
      const put = () => q.drawImage(im, bx - 320 * m, by - from.bot * fy * m, 640 * m, 640 * fy * m), poly = (a) => { q.beginPath(); a.forEach((p, i) => (i ? q.lineTo(...p) : q.moveTo(...p))); q.closePath(); };
      // 남는 땅: 앞 가장자리를 거울처럼 접어 바깥으로 STRETCH 배 늘임. e = 이름 띠 쪽(f = -1 왼쪽 아래, 1 오른쪽 아래)
      const ex = f * hx, ey = hy, STRETCH = 2.5, sx = bx + f * hx, sy = by - hy; q.save(); poly([[bx, by], [sx, sy], [sx + ex * ext, sy + ey * ext], [bx + ex * ext, by + ey * ext]]); q.clip();
      // 바탕 u = (f*hx, -hy) 는 그대로, e = (ex, ey) 는 -STRETCH 배
      const ux = f * hx, uy = -hy, det = ux * ey - ex * uy, a = (ux * ey + STRETCH * ex * uy) / det, b = (uy * ey + STRETCH * ey * uy) / det, cc = (-ux * ex - STRETCH * ex * ux) / det, dd = (-uy * ex - STRETCH * ey * ux) / det;
      q.transform(a, b, cc, dd, bx - a * bx - cc * by, by - b * bx - dd * by); put(); q.restore();
      q.save(); poly([[0, 0], [size, 0], [size, by - (size - bx) * SY], [bx, by + .8], [0, by - bx * SY]]); q.clip(); put(); q.restore();
      // 땅의 모서리를 판의 칸처럼 둥글림(뒤쪽 가장자리 위로 솟은 건물은 그대로)
      const o = document.createElement("canvas"); o.width = o.height = size; const w = pen(o), ty = by - 2 * hy, up = (x) => ty + Math.abs(x - bx) * SY; w.beginPath(); w.moveTo(0, 0); w.lineTo(size, 0); w.lineTo(size, up(size)); w.lineTo(bx, ty); w.lineTo(0, up(0)); w.fill();
      w.setTransform(f * hx, hy, -f * hx, hy, bx, ty); w.beginPath(); w.roundRect(0, 0, 1 + ext, 1, t.corner ? .06 : .09); w.fill(); q.globalCompositeOperation = "destination-in"; q.drawImage(o, 0, 0); toss(o); const s = BESIDE[t.id]; if (s) { q.globalCompositeOperation = "source-over"; q.save(); q.beginPath(); q.rect(bx + (s[0] - 320) * m, by + (s[1] - from.bot) * fy * m, s[2] * m, s[3] * fy * m); q.clip(); put(); q.restore(); } return c;
    }
    // 다른 맵의 그림: 그 맵을 고르거나 그 맵의 경기에 들어올 때 받음(이미 있으면 그대로)
    function warm(id) { gears(); CM.maps.info(id).sides.flatMap((s) => s.tiles).forEach(async (id, i) => { const k = "m:" + id; if (img[k] || img["t:" + id] || wait[k] || flat(id)) return; wait[k] = 1; const im = await load(A.tile(id)); delete wait[k]; if (!im) return; if (lot({ ...T[i], id })) img["t:" + id] = plot(T[i], im); else img[k] = im; dirty = true; ask(); }); }
    const wait = {};
    // 지금 맵 · 이 사람들의 그림을 다 받을 때까지(로딩 화면에서 기다림). 못 받는 그림이 있어도 max 뒤에는 시작
    // tell(된 것 수): 그림은 실제로 받아 풀린 것만 셈. 끝내 못 받으면 세 번까지 다시 받아 보고 시작
    const has = (k) => !!(img[k] || (k.startsWith("m:") && img["t:" + k.slice(2)]));
    function needs(s) { const a = CM.maps.info(CM.maps.now).sides.flatMap((x) => x.tiles).filter((id) => !flat(id)).map((id) => "m:" + id); const k = skin(); if (k.port) a.push("o:" + k.port, "o:" + k.base); s.players.forEach((p, k) => { if (p.char) a.push("c:" + A.crew(p.char) + ":" + A.hue(k)); }); const w = A.purse(); a.push("g:" + w.dice, "g:" + w.clock); if (w.bus) a.push("bus-se", "bus-sw", "bus-ne", "bus-nw"); Object.keys(s.own).forEach((i) => { const o = s.own[i]; for (let n = 1; n <= Math.min(3, o.lv); n++) if (o.lv < 4) a.push("b:" + A.piece(n, o.o, T[i].id)); }); return [...new Set(a)]; }
    async function arrive(s, need, tell) {
      const kick = () => { warm(CM.maps.now); port(); s.players.forEach((p, k) => { if (p.char) pawnKey(p.char, k); }); Object.keys(s.own).forEach((i) => { const o = s.own[i]; for (let n = 1; n <= Math.min(3, o.lv); n++) if (o.lv < 4) bld(T[i].id, n, o.o); }); }; kick();
      for (let tries = 1; ;) { const left = need.filter((k) => !has(k)); tell(need.length - left.length); if (!left.length) return; if (!left.some((k) => wait[k] && !(k in img))) { if (tries++ >= 3) return; left.forEach((k) => { delete wait[k]; delete img[k]; }); await new Promise((k) => setTimeout(k, 400)); kick(); } await new Promise((k) => setTimeout(k, 50)); }
    }
    // 판을 처음 그리는 일을 잘게 나눔: 바닥 → 칸 위의 것 하나씩 → 말. 나누는 동안 화면 그리기는 쉼(hush). 줄여 둔 그림(small)이 이때 만들어져 판이 열릴 때는 가벼움
    let hush = false;
    async function bake(s, tell) {
      hush = true; const nap = () => new Promise((k) => setTimeout(k, 0)); try {
        setView(s); const c = document.createElement("canvas"); c.width = c.height = 1; const q = c.getContext("2d"), now = performance.now(); q.setTransform(dpr, 0, 0, dpr, 0, 0); let n = 0; const one = async (f) => { try { f(); } catch (e) { console.warn("미리 그리기", e); } tell(++n); await nap(); };
        await one(() => { drawBase(); dirty = false; }); for (const t of T) await one(() => drawMini(q, t, now)); for (const k of tokens.keys()) await one(() => drawToken(q, k, now));
      } finally { hush = false; ask(); }
    }
    // 맵마다 다른 주사위 · 시계 · 버스(assets.js 의 purse). 그 맵을 열 때 받아 두고, 여러 장을 모은 그림은 캔버스로 풀어 둠
    const unroll = (m) => { const c = document.createElement("canvas"); c.width = m.naturalWidth; c.height = m.naturalHeight; pen(c).drawImage(m, 0, 0); return c; };
    function gear(k) { const src = A.purse()[k], id = "g:" + src; if (!img[id] && !wait[id]) { wait[id] = 1; load(src).then((im) => { if (!im) return; img[id] = k === "dice" ? unroll(im) : im; dirty = true; ask(); }); } return id; }
    function gears() { gear("dice"); gear("clock"); const b = A.purse().bus; if (b) ["se", "sw", "ne", "nw"].forEach((k) => { const id = "bus-" + k; if (img[id] || wait[id]) return; wait[id] = 1; load(b(k)).then((im) => { img[id] = im; }); }); }
    function bld(id, lv, seat) { const src = A.piece(lv, seat, id), k = "b:" + src; if (!(k in img) && !wait[k]) { wait[k] = 1; load(src).then((im) => { img[k] = im; dirty = true; ask(); }); } return k; }
    // 말 그림: 옷이 자리 색인 앞 · 뒷모습(assets.js dyed). 말 둘레에 색 테두리는 두르지 않음(사용자 2026-12-28 「촌스럽게 테두리를 입히지는 마」). 받는 동안만 원래 옷
    function pawnKey(ch, k, back) {
      const id0 = A.crew(ch), get = (key, src) => { if (img[key] || wait[key]) return; wait[key] = 1; load(src).then((im) => { img[key] = im; dirty = true; ask(); }); }; get("c:" + id0, A.pawn(ch)); get("cb:" + id0, A.pawnBack(ch)); // 맵을 바꾸면 그 맵의 사람 그림을 그때 받음
      const has = img["cb:" + id0], b = back && has ? "cb:" : "c:", key = b + id0 + ":" + A.hue(k);
      [["c:", "token"], has && ["cb:", "token-back"]].forEach((x) => { if (!x) return; const id = x[0] + id0 + ":" + A.hue(k); if (wait[id]) return; wait[id] = 1; load(A.dyed(ch, x[1], k)).then((im) => { img[id] = im; dirty = true; ask(); }); });
      return img[key] ? key : b + id0;
    }
    // 화면 크기에 맞춰 미리 줄여 둔 그림(매 장면 큰 그림을 줄이지 않게) · 그림자
    function pre(k, size) {
      const px = Math.max(8, Math.round(size * dpr)), key = k + "@" + px; if (small[key]) return small[key];
      const im = img[k]; if (!im) return null;
      let c = document.createElement("canvas"); c.width = c.height = px; let q = pen(c); q.imageSmoothingQuality = "high";
      let src = im, s = im.naturalWidth || im.width; // 절반씩 줄여 매끈하게
      while (s / 2 > px) { const h = document.createElement("canvas"); h.width = h.height = s / 2; const e = pen(h); e.imageSmoothingQuality = "high"; e.drawImage(src, 0, 0, s / 2, s / 2); if (src !== im) toss(src); src = h; s /= 2; }
      q.drawImage(src, 0, 0, px, px); if (src !== im) toss(src); return (small[key] = c);
    }
    function snip(k, size) { const key = k + "@" + Math.max(8, Math.round(size * dpr)), c = small[key + "-"]; if (c) return c; const s = pre(k, size); if (!s) return null; delete small[key]; return (small[key + "-"] = trim(s)); } // 둘레의 빈 곳을 뺀 그림
    function shade(k, size) { const key = "s" + k + "@" + Math.round(size * dpr); if (small[key]) return small[key]; const s = pre(k, size); if (!s) return null; const c = document.createElement("canvas"); c.width = s.width; c.height = s.height; const q = pen(c); q.drawImage(s, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = "#1b2b4a"; q.fillRect(0, 0, c.width, c.height); return (small[key] = c); }
    function sil(im, c) { const m = im.sil || (im.sil = {}); if (m[c]) return m[c]; const o = document.createElement("canvas"); o.width = im.width; o.height = im.height; const q = pen(o); q.drawImage(im, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = c; q.fillRect(0, 0, o.width, o.height); return (m[c] = o); } // 그림 윤곽을 한 색으로
    let dark = 0; // 정전된 칸: 그림 모양 그대로 어둡게(js/chance-show.js 의 dark)
    // 바닥 (x, y) 에 그림 세우기. span = 그림 한 변이 몇 칸
    function stand(q, k, x, y, span, o = {}) {
      const size = span * U, s = snip(k, size); if (!s) return; const an = o.anchor || [.5, .82], [px, py] = pt(x, y, o.z || 0);
      q.save(); q.translate(px, py); if (o.alpha != null) q.globalAlpha = o.alpha; if (o.rot) q.rotate(o.rot); if (o.sx) q.scale(o.sx, o.sy || 1); lay1(q, s, -size * an[0], -size * an[1], size); if (dark) { q.globalAlpha *= dark; q.drawImage(shade(k, size), -size * an[0], -size * an[1], size, size); } q.restore();
    }
    function shadow(q, k, x, y, span, an = [.5, .82], al = .2) {
      const size = span * U, s = shade(k, size); if (!s) return; const [px, py] = pt(x, y);
      q.save(); q.translate(px, py); q.globalAlpha = al; q.transform(1, 0, -.75, -.2, 0, 0); q.drawImage(s, -size * an[0], -size * an[1], size, size); q.restore();
    }
    function quad(q, t, al0, al1, aw0, aw1, z = 0) { q.beginPath(); [[al0, aw0], [al1, aw0], [al1, aw1], [al0, aw1]].forEach(([a, b], i) => { const p = pt(...at(t, a, b), z); i ? q.lineTo(...p) : q.moveTo(...p); }); q.closePath(); }
    function pill(q, x, y, w, h, r) { q.beginPath(); q.roundRect(x - w / 2, y - h / 2, w, h, r == null ? h / 2 : r); }

    /* ---------- 바닥 ---------- */
    const miniSpan = (t) => (lot(t) ? PLOT.span * CK(t) : A.mini(t.id).scale * 1.7), miniAnchor = (t) => (lot(t) ? PLOT.anchor : A.mini(t.id).anchor);
    const miniAt = (t) => { if (t.corner) return at(t, 0, 0); if (!lot(t)) return at(t, 0, .36); const long = DEEP / 2 - .035 - PLOT.inset - PW(t) / 2; return at(t, 0, long); }; // 땅의 뒤 꼭짓점이 칸의 뒤 꼭짓점에 맞음
    // 미니어처가 서는 때(사용자 결정 2026-12-26): 도시는 랜드마크(4단계)를 지었을 때, 관광지는 산 뒤에만. 살 수 없는 칸은 늘 보임
    // 부동산이 아닌 칸(사용자 결정 2026-12-26): 찬스는 미니어처 없음, 국세청 · 마카오는 차례인 말이 그 칸에 있는 동안만 솟아오름. 모서리(출발 · 리조트 · 올림픽 · 공항)는 늘 보임
    const POPUP = { tax: 1, casino: 1 }, FLAT = { chance: ["?", "#ffc93c", "#f09a12"], tax: ["₩", "#8a97a8", "#5b687a"], casino: ["★", "#e0563f", "#a92c37"], claw: ["", "", "#ff9fc0"], flea: ["", "", "#f3cf7a"], play: ["", "", "#8fd0ff"] }, MARKET = "#1d5f8f", rise = {};
    const here = (t) => !!view && view.phase !== "end" && view.players[view.turn] && view.players[view.turn].alive && view.players[view.turn].pos === t.i;
    let bare = -1; // 쾅 떨어지는 동안(js/slam.js) 비워 둘 칸
    const shown = (t) => { if (bare === t.i) return false; if (flat(t.id)) return false; if (POPUP[P.get(t.id).type]) return here(t); if (!P.buyable(t.id)) return true; const o = view && view.own[t.i]; return !!o && (P.get(t.id).type !== "city" || o.lv === 4); };
    // 모서리 칸의 땅: 가는 돌 테두리
    function yard(q, t) {
      const w = CW * 100; plane(q, t, 0, 0, (q) => { const box = (g, r) => { q.beginPath(); q.roundRect(-w / 2 - g, -w / 2 - g, w + g * 2, w + g * 2, r); }; q.fillStyle = "rgba(20,30,50,.28)"; box(3.4, 10); q.fill(); q.fillStyle = "#f3ead6"; box(2.2, 9); q.fill(); });
    }
    /* 누구 땅인지 = 칸마다 꽂힌 주인 깃발(사용자 2026-12-29 「그냥 저번처럼 깃발로 누구 땅인지 표현하자. 지금은 잘 모르겠다. 대신 깃발 더 눈에 띄게 해줘」). 주인 색 테두리는 없앰 — 빛나는 테두리는 인기 여행지 · 올림픽 · 배수만 쓰므로 다시 두르지 말 것. 바닥 · 이름 띠는 땅의 색 그대로.
       흰 테의 주인 색 천(크기는 user 2026-12-29 「깃발이 너무 큰데」 로 약 30% 줄인 값 — 다시 키우지 말 것), 내 땅은 조금 크고 「나」라고 적힘. 산 순간(pulse)에는 위에서 떨어져 박힘 */
    let me = -1; const FLAG = { gap: .24, aw: .66, left: "uyuni", over: "lofoten" }; VIVID = ["#2468dc", "#e0322a", "#169a55", "#f0980c"]; // over: 오로라에 묻히지 않게 풍경 위에 그리는 칸. left: 뒤 칸(도쿄)의 이름을 가리지 않게 왼쪽 앞에서 왼쪽으로 날리는 칸. me = 이 화면의 내 자리(-1 = 관전 · 한 기기에서 여럿)
    function flag(q, t, seat, now) { // out(용원): 가게 간판이 가려지지 않게 뒤쪽 바깥 모서리에 꽂고 건물 반대쪽(바다 · 탁자)으로 날림. 첫 줄은 예전 자리도 바다라 그대로(옮기면 가진 캡슐 · 다이소 깃발과 겹침)
      const my = seat === me, out = CM.maps.now === "yongwon" && t.i > 9 && Math.sign(pt(...at(t, 0, 1))[0] - pt(...at(t, 0, -1))[0]), left = CM.maps.key(t.id) === FLAG.left, c = A.SEATS[seat].color, u = pulse[t.i] && !still ? Math.min(1, Math.max(0, (now - pulse[t.i]) / 420)) : 1, z = u < 1 ? (1 - u * u) * 1.5 : 0, al = (pt(...at(t, 1, 0))[0] > pt(...at(t, -1, 0))[0] ? -1 : 1) * (out > 0 ? -1 : 1) * (t.w / 2 - FLAG.gap);
      const [x, y0] = pt(...at(t, al, left ? -.12 : FLAG.aw)), y = y0 - z * U, w = (out || (left ? -1 : 1)) * U * (my ? .5 : .42), h = U * (my ? .35 : .29), H0 = U * (my ? .98 : .9), top = y - H0, s = calm() ? 0 : Math.sin(now / 420 + t.i * 1.7) * U * .035; if (u < 1) ask();
      if (CM.maps.now === "horror") return rag(q, { x, y, y0, top, w, h, s, my, col: VIVID[A.hue(seat)] || c, i: t.i });
      q.save(); q.lineJoin = q.lineCap = "round"; q.fillStyle = "rgba(8,18,44,.4)"; q.beginPath(); q.ellipse(x + U * .05, y0, U * .11, U * .055, 0, 0, 7); q.fill();
      [["#0b1a36", .09], ["#c9952f", .052], ["#fff0bd", .02]].forEach(([k, v]) => { q.strokeStyle = k; q.lineWidth = Math.max(1, U * v); q.beginPath(); q.moveTo(x, y); q.lineTo(x, top); q.stroke(); });
      const cloth = () => { q.beginPath(); q.moveTo(x, top); q.bezierCurveTo(x + w * .35, top - U * .05 - s, x + w * .65, top + U * .05 + s, x + w, top + s); q.lineTo(x + w * .84, top + h * .5 + s); q.lineTo(x + w, top + h + s); q.bezierCurveTo(x + w * .65, top + h + U * .05 + s, x + w * .35, top + h - U * .05 - s, x, top + h); q.closePath(); };
      cloth(); q.strokeStyle = "#0b1a36"; q.lineWidth = U * .105; q.stroke(); q.strokeStyle = "#fff"; q.lineWidth = U * .062; q.stroke(); q.fillStyle = VIVID[A.hue(seat)] || c; q.fill();
      const g = q.createLinearGradient(x, 0, x + w, 0); [[0, "rgba(6,16,44,.24)"], [.22, "rgba(255,255,255,.14)"], [.52, "rgba(6,16,44,.16)"], [.8, "rgba(255,255,255,.1)"], [1, "rgba(6,16,44,.1)"]].forEach((v) => g.addColorStop(...v)); q.fillStyle = g; q.fill(); // 천의 주름
      q.fillStyle = "#0b1a36"; q.beginPath(); q.arc(x, top - U * .035, U * .068, 0, 7); q.fill(); q.fillStyle = "#ffd766"; q.beginPath(); q.arc(x, top - U * .035, U * .046, 0, 7); q.fill();
      if (my) { q.font = font(h * .84, 700); q.textAlign = "center"; q.textBaseline = "alphabetic"; const m = q.measureText("나"), tx = x + w * .46 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, ty = top + h / 2 + s * .5 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; q.fillStyle = "rgba(8,18,44,.5)"; q.fillText("나", tx, ty + U * .025); q.fillStyle = "#fff"; q.fillText("나", tx, ty); }
      q.restore();
    }
    // 공포맵의 깃발(사용자 2027-01-03 「깃발도 좀 컨셉에 맞게 바꿔봐」): 말라 죽은 나뭇가지에 묶은 해진 천. 자리 · 크기는 그대로, 천은 주인 색 그대로 밝게(누구 땅인지가 먼저), 찢긴 자국과 얼룩만 더함
    const TEAR = [[1, .04], [.93, .3], [1.01, .44], [.95, .78], [1, 1.22], [.86, .95], [.74, 1.02], [.67, 1.36], [.55, .98], [.4, 1.05], [.33, 1.24], [.22, .97]];
    function rag(q, { x, y, y0, top, w, h, s, my, col, i }) {
      const wv = (u) => s * u * 1.5 + Math.sin(u * 5 + i) * U * .016 * u, X = (u) => x + w * u, Y = (u, v) => top + U * .05 + h * v + wv(u), d = Math.sign(w), line = (pts) => { q.beginPath(); pts.forEach(([a, b], n) => (n ? q.lineTo(a, b) : q.moveTo(a, b))); };
      q.save(); q.lineJoin = q.lineCap = "round"; q.fillStyle = "rgba(2,8,10,.5)"; q.beginPath(); q.ellipse(x + U * .05, y0, U * .12, U * .055, 0, 0, 7); q.fill();
      const H = y - top, pole = [[x - d * U * .012, y], [x + d * U * .022, y - H * .3], [x - d * U * .018, y - H * .62], [x + d * U * .012, y - H * .86], [x - d * U * .03, top - U * .1]], twig = [[x + d * U * .004, y - H * .8], [x - d * U * .1, top + U * .02], [x - d * U * .12, top - U * .07]], nub = [[x - d * U * .012, y - H * .5], [x - d * U * .085, y - H * .6]];
      [["#0a0d0d", .1], ["#6f5c45", .056], ["#b39a78", .016]].forEach(([k, v]) => { q.strokeStyle = k; q.lineWidth = Math.max(1, U * v); line(pole); q.stroke(); q.lineWidth *= .72; line(twig); q.stroke(); line(nub); q.stroke(); });
      const cloth = () => { q.beginPath(); q.moveTo(X(0), Y(0, .02)); for (let n = 1; n <= 8; n++) q.lineTo(X(n / 8), Y(n / 8, Math.sin(n / 8 * 3.14) * .07)); TEAR.forEach(([a, b]) => q.lineTo(X(a), Y(a, b))); q.lineTo(X(0), Y(0, .96)); q.closePath(); };
      cloth(); q.strokeStyle = "#07090a"; q.lineWidth = U * .105; q.stroke(); q.strokeStyle = "#e8dfc9"; q.lineWidth = U * .046; q.stroke(); q.fillStyle = col; q.fill();
      q.save(); cloth(); q.clip(); const g = q.createLinearGradient(x, 0, x + w, 0); [[0, "rgba(0,0,0,.4)"], [.2, "rgba(255,255,255,.1)"], [.5, "rgba(0,0,0,.14)"], [.75, "rgba(255,255,255,.1)"], [1, "rgba(0,0,0,.3)"]].forEach((v) => g.addColorStop(...v)); q.fillStyle = g; q.fillRect(Math.min(x, x + w * 1.1), top - h, Math.abs(w) * 1.1, h * 3);
      q.strokeStyle = "rgba(6,8,9,.8)"; q.lineWidth = Math.max(.7, U * .016); [[.55, 1, .5, .7], [.86, 1, .84, .74]].forEach(([a, b, c, e]) => { line([[X(a), Y(a, b)], [X((a + c) / 2) + U * .008, Y(a, (b + e) / 2)], [X(c), Y(c, e)]]); q.stroke(); }); q.restore();
      q.fillStyle = "#07090a"; q.beginPath(); q.ellipse(X(.8), Y(.8, .3), Math.abs(w) * .05, h * .08, .5, 0, 7); q.fill(); // 구멍
      q.strokeStyle = "#07090a"; q.lineWidth = U * .05; for (const v of [.1, .84]) { line([[x - U * .035, Y(0, v) + U * .012], [x + U * .035, Y(0, v) - U * .012]]); q.stroke(); } q.strokeStyle = "#d8c49a"; q.lineWidth = U * .026; for (const v of [.1, .84]) { line([[x - U * .035, Y(0, v) + U * .012], [x + U * .035, Y(0, v) - U * .012]]); q.stroke(); } // 끈
      if (my) { q.font = font(h * .78, 700); q.textAlign = "center"; q.textBaseline = "alphabetic"; const m = q.measureText("나"), tx = X(.43) + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, ty = Y(.43, .5) + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; q.lineWidth = U * .04; q.strokeStyle = "rgba(6,8,9,.75)"; q.strokeText("나", tx, ty); q.fillStyle = "#fff"; q.fillText("나", tx, ty); }
      q.restore();
    }
    /* 바닥 40칸 한 벌(사용자 2026-12-28 「게임판 바닥칸 들도 다 점검해. 어색한게 한두개가 아니다」): 모든 칸이 같은 순서 — 어두운 홈(틈) → 상아색 옆면 → 에나멜 바닥 → 이름 띠 → 황동 가장자리(board/tile-rim.webp) → 왼쪽 위에서 오는 빛.
       도시 = 묶음 색을 옅게 + 진한 이름 띠, 관광지 = 칸 전체가 묶음 색 한 가지(자연 민트 · 테마 보라)와 이름만, 찬스 · 마카오 · 국세청 = 그림(scripts/marble/tileset.py). 관광지 바닥에 풍경 그림 · 무늬를 다시 넣지 말 것 */
    const FW = (t) => (t.w - .07) * 100, FH = (DEEP - .07) * 100, FR0 = 6, DARK = { casino: "#5c0f1b", tax: "#36434f", market: "#123f63" };
    // 용원의 가게가 아닌 칸 [바탕, 이름 띠, 글자]: 캡슐뽑기 흰색 · 미니게임 검정에 단순한 그림 하나만(미니어처를 다시 세우지 말 것), 하나뿐인 인형뽑기 · 벼룩시장 · 어시장은 가게 여덟 색과도 서로도 다른 한 색씩(사용자 2027-01-01 「바닥만 단순하게」 「다른 구분되는 색으로」)
    const INK = ["#23262d", "#0c0e12", "#ffffff"], DEAL = ["#8a3ffc", "#5b17c4", "#ffffff"], MONO = { capsule: ["#ffffff", "#e3e5ea", "#14161b"], play: INK, claw: DEAL, flea: DEAL, market: DEAL, hand: ["#f1f2ef", "#d9dddb", "#15181c"], freddy: INK, live: INK };
    // 바닥 그림(가운데 = 이름 띠를 뺀 땅의 가운데, 칸 너비 ≒ 93)
    const ICON = { // 공포맵: 강령술(흰 칸 · 나무 손) · 피자가게(감시 카메라) · 흉가체험(켜진 방송) · SCP(격리문). 숫자 · 글자 없이 그림 하나
      hand(q) { q.save(); q.translate(0, 2); q.fillStyle = "#1b1f23"; q.fill(new Path2D("M-33.9 -30.6C-32.3 -31.3 -27.7 -31.8 -23.6 -31.4C-19.4 -31.0 -13.9 -29.4 -9.5 -28.3C-5.1 -27.2 -1.6 -26.0 2.3 -24.7C6.3 -23.5 10.5 -22.2 13.7 -20.8C16.8 -19.5 19.0 -18.8 20.9 -17.0C22.8 -15.1 23.8 -13.2 24.8 -10.0C25.8 -6.9 25.7 -3.1 26.5 1.6C27.4 6.4 28.6 12.4 29.8 17.8C30.9 23.2 33.4 33.5 33.4 33.5C33.4 33.5 15.5 34.6 15.5 34.6C15.5 34.6 15.0 25.9 14.7 21.1C14.3 16.2 13.9 9.4 13.4 5.9C12.8 2.4 12.7 1.7 11.2 0.5C9.7 -0.6 7.0 -0.9 4.7 -1.0C2.4 -1.1 -0.1 -0.9 -2.5 -0.1C-4.9 0.7 -7.3 2.5 -9.5 3.8C-11.7 5.0 -13.6 6.4 -15.5 7.2C-17.4 8.0 -19.3 8.7 -20.6 8.5C-21.8 8.3 -23.2 7.1 -22.9 6.2C-22.7 5.2 -20.8 4.2 -19.3 2.9C-17.7 1.7 -15.2 0.2 -13.6 -1.2C-12.1 -2.6 -9.9 -4.6 -10.0 -5.1C-10.0 -5.6 -12.0 -4.8 -13.9 -4.2C-15.7 -3.7 -18.2 -2.5 -20.9 -1.8C-23.6 -1.2 -27.8 -0.1 -29.8 -0.3C-31.9 -0.5 -33.2 -2.0 -33.1 -2.9C-32.9 -3.8 -31.3 -4.8 -29.0 -5.7C-26.6 -6.7 -22.1 -7.5 -19.3 -8.5C-16.4 -9.6 -12.7 -11.4 -12.1 -12.0C-11.6 -12.5 -13.9 -12.1 -16.0 -11.8C-18.1 -11.4 -21.6 -10.5 -24.7 -9.8C-27.7 -9.2 -31.7 -7.9 -33.7 -8.1C-35.7 -8.3 -36.6 -10.0 -36.3 -10.9C-36.1 -11.8 -34.7 -12.5 -32.2 -13.5C-29.8 -14.5 -25.1 -15.6 -22.0 -16.5C-18.8 -17.4 -16.0 -18.1 -13.9 -18.9C-11.7 -19.7 -9.5 -20.4 -9.5 -21.3C-9.5 -22.1 -12.2 -23.2 -13.9 -23.9C-15.5 -24.6 -17.1 -25.0 -19.3 -25.4C-21.4 -25.8 -23.9 -25.7 -26.3 -26.0C-28.7 -26.3 -32.2 -26.3 -33.5 -27.1C-34.8 -27.9 -35.6 -29.8 -33.9 -30.6Z")); q.fillRect(-4, 33, 46, 3); q.restore(); }, // 탁자 위에 꺾여 선 손
      freddy(q) { q.save(); q.rotate(-.2); q.fillStyle = "#e9eeec"; q.beginPath(); q.roundRect(-31, -19, 48, 25, 6); q.fill(); q.beginPath(); q.moveTo(17, -14); q.lineTo(32, -19); q.lineTo(32, 7); q.lineTo(17, 1); q.fill(); q.fillStyle = "#23262d"; q.beginPath(); q.arc(-19, -6.5, 5, 0, 7); q.fill(); q.fillStyle = "#ff4b4b"; q.beginPath(); q.arc(-19, -6.5, 2.8, 0, 7); q.fill(); q.restore(); q.strokeStyle = "#e9eeec"; q.lineWidth = 6; q.lineCap = "round"; q.beginPath(); q.moveTo(-4, 8); q.lineTo(-4, 21); q.lineTo(-25, 21); q.stroke(); q.beginPath(); q.moveTo(-28, 11); q.lineTo(-28, 31); q.stroke(); },
      live(q) { q.fillStyle = "#e9eeec"; q.beginPath(); q.roundRect(-15, -33, 30, 52, 6); q.fill(); q.fillStyle = "#23262d"; q.beginPath(); q.roundRect(-11, -28, 22, 40, 2); q.fill(); q.fillStyle = "#ff4b4b"; q.beginPath(); q.arc(0, -8, 5.5, 0, 7); q.fill(); q.strokeStyle = "#e9eeec"; q.lineCap = "round"; q.lineWidth = 4.5; for (const m of [0, Math.PI]) for (const r of [24, 35]) { q.beginPath(); q.arc(0, -8, r, m - .55, m + .55); q.stroke(); } q.lineWidth = 5; q.beginPath(); q.moveTo(0, 19); q.lineTo(0, 24); q.moveTo(-15, 33); q.lineTo(0, 23); q.lineTo(15, 33); q.stroke(); },
      nature(q) { q.save(); q.translate(0, -2); q.lineCap = "round"; q.fillStyle = "#3a464a"; q.beginPath(); q.arc(0, 0, 33, 0, 7); q.fill(); q.fillStyle = "#98a5a7"; q.beginPath(); q.arc(0, 0, 27.5, 0, 7); q.fill(); q.strokeStyle = "#3a464a"; q.lineWidth = 4.6; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + .26; q.beginPath(); q.moveTo(Math.cos(a) * 17, Math.sin(a) * 17); q.lineTo(-Math.cos(a) * 17, -Math.sin(a) * 17); q.stroke(); } q.beginPath(); q.arc(0, 0, 15, 0, 7); q.stroke(); q.beginPath(); q.arc(0, 0, 5, 0, 7); q.fillStyle = "#3a464a"; q.fill(); q.restore(); },
      capsule(q) { const r = 29, lw = 5; q.lineWidth = lw; q.strokeStyle = "#14161b"; q.beginPath(); q.arc(0, 0, r, Math.PI, 0); q.closePath(); q.fillStyle = "#e5383b"; q.fill(); q.beginPath(); q.arc(0, 0, r, 0, 7); q.stroke(); q.beginPath(); q.moveTo(-r, 0); q.lineTo(r, 0); q.stroke(); q.lineWidth = 5; q.lineCap = "round"; q.strokeStyle = "#ffffff"; q.beginPath(); q.arc(0, 0, r * .62, Math.PI * 1.12, Math.PI * 1.42); q.stroke(); },
      play(q) { q.fillStyle = "#ffffff"; q.beginPath(); q.moveTo(-20, -19); q.bezierCurveTo(-8, -19, -10, -15, 0, -15); q.bezierCurveTo(10, -15, 8, -19, 20, -19); q.bezierCurveTo(33, -19, 38, 4, 37, 14); q.bezierCurveTo(36, 25, 25, 24, 20, 15); q.bezierCurveTo(16, 9, 13, 8, 0, 8); q.bezierCurveTo(-13, 8, -16, 9, -20, 15); q.bezierCurveTo(-25, 24, -36, 25, -37, 14); q.bezierCurveTo(-38, 4, -33, -19, -20, -19); q.fill(); q.fillStyle = INK[0]; q.fillRect(-27, -7, 16, 5); q.fillRect(-21.5, -12.5, 5, 16); for (const [x, y] of [[15, -4.5], [24, -4.5]]) { q.beginPath(); q.arc(x, y, 3.6, 0, 7); q.fill(); } },
      claw(q) { q.strokeStyle = q.fillStyle = "#ffffff"; q.lineCap = q.lineJoin = "round"; q.lineWidth = 5; q.beginPath(); q.moveTo(0, -34); q.lineTo(0, -20); q.stroke(); q.beginPath(); q.roundRect(-13, -21, 26, 13, 5); q.fill(); q.lineWidth = 6; for (const m of [-1, 1]) { q.beginPath(); q.moveTo(8 * m, -6); q.lineTo(25 * m, 9); q.lineTo(11 * m, 29); q.stroke(); } q.beginPath(); q.moveTo(0, -6); q.lineTo(0, 14); q.stroke(); },
      market(q) { q.fillStyle = "#ffffff"; q.beginPath(); q.moveTo(-36, 0); q.bezierCurveTo(-26, -22, 2, -25, 17, -5); q.lineTo(35, -19); q.quadraticCurveTo(28, 0, 35, 19); q.lineTo(17, 5); q.bezierCurveTo(2, 25, -26, 22, -36, 0); q.closePath(); q.fill(); q.fillStyle = DEAL[0]; q.beginPath(); q.arc(-20, -4.5, 3.6, 0, 7); q.fill(); q.strokeStyle = DEAL[0]; q.lineWidth = 3.6; q.lineCap = "round"; q.beginPath(); q.arc(-16, 0, 11, -.85, .85); q.stroke(); },
      flea(q) { q.fillStyle = "#ffffff"; for (const m of [1, -1]) { q.save(); q.scale(m, m); q.beginPath(); q.moveTo(-31, -18.5); q.lineTo(9, -18.5); q.lineTo(9, -29); q.lineTo(33, -13); q.lineTo(9, 3); q.lineTo(9, -7.5); q.lineTo(-31, -7.5); q.closePath(); q.fill(); q.restore(); } },
    };
    const lay = (q, t, dy, draw) => { q.save(); q.translate(0, dy); plane(q, t, 0, 0, draw); q.restore(); }, slab = (q, t, r = FR0) => { q.beginPath(); q.roundRect(-FW(t) / 2, -FH / 2, FW(t), FH, r); };
    function band(q, t, col) { const w = FW(t), b = BAND * 100; q.fillStyle = col; q.fillRect(-w / 2, FH / 2 - b, w, b); q.fillStyle = "rgba(255,255,255,.28)"; q.fillRect(-w / 2, FH / 2 - b, w, 1.1); }
    function tile(q, t, p) {
      const type = P.get(t.id).type, grp = p.group && P.GROUPS[p.group], own = SIGHT[p.type] ? P.GROUPS[p.type].color : null, mono = MONO[type], art = mono ? null : type === "chance" ? img.chance : img["f:" + type], th = U * .075;
      ((v) => [[v[0], 1], [v[1], .8], [v[2], .5]])(skin().side || ["#8f8468", "#d9ceb3", "#efe7d3"]).forEach(([c, k]) => lay(q, t, th * k, (q) => { slab(q, t); q.fillStyle = c; q.fill(); }));
      plane(q, t, 0, 0, (q) => {
        const w = FW(t); slab(q, t); q.save(); q.clip();
        if (art) q.drawImage(art, -w / 2, -FH / 2, w, FH); else { q.fillStyle = own || mono && mono[0] || (grp ? mix(grp.color, ...(skin().pale || ["#ffffff", .7])) : type === "market" ? MARKET : (FLAT[type] || ["", "", "#24406b"])[2]); q.fillRect(-w / 2, -FH / 2, w, FH); }
        if (type !== "chance") { if (!own) band(q, t, mono ? mono[1] : DARK[type] || (grp ? grp.color : "#24406b")); }
        if (ICON[type] && (flat(t.id) || skin().floor)) { q.save(); q.translate(0, -BAND * 50); ICON[type](q); q.restore(); }
        q.restore(); const rm = brass(); if (rm) q.drawImage(rm, -w / 2, -FH / 2, w, FH);
      });
      { const c = pt(...at(t, 0, 0)), r = U * 1.05, g = q.createLinearGradient(c[0] - r * .7, c[1] - r, c[0] + r * .7, c[1] + r); g.addColorStop(0, "rgba(255,255,255,.2)"); g.addColorStop(.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(8,20,50,.12)"); quad(q, t, -t.w / 2 + .05, t.w / 2 - .05, -DEEP / 2 + .05, DEEP / 2 - .05); q.fillStyle = g; q.fill(); }
    }
    // 용원 랜드마크가 서면 이름 띠를 뺀 칸 바닥을 미니어처의 받침과 같은 밝은 땅으로 덮음(사용자 2027-01-01 「랜드마크 건설했으면 바닥 색은 다 커버쳐야지」)
    function yard(q, t) { plane(q, t, 0, 0, (q) => { const w = FW(t); slab(q, t); q.clip(); q.fillStyle = skin().soil; q.fillRect(-w / 2, -FH / 2, w, FH - BAND * 100); const rm = brass(); if (rm) q.drawImage(rm, -w / 2, -FH / 2, w, FH); }); }
    const rims = {}, brass = () => { const c = skin().rim; if (!c || !img.rim) return img.rim; if (rims[c]) return rims[c]; const o = document.createElement("canvas"); o.width = img.rim.naturalWidth; o.height = img.rim.naturalHeight; const q = pen(o); q.drawImage(img.rim, 0, 0); q.globalCompositeOperation = "source-atop"; q.globalAlpha = .82; q.fillStyle = c; q.fillRect(0, 0, o.width, o.height); return (rims[c] = o); }; // 황동 가장자리를 그 맵의 금속 색으로
    const SIGHT = { nature: 1, premium: 1 };
    /* 판 바탕은 세 겹으로 나눠 바뀐 것만 다시 그림(사용자 「버벅거리는거 개선」 2026-12-29: 차례가 넘어갈 때마다 40칸을 모두 다시 그려 멈칫했음)
       ground = 아무도 사지 않은 판(크기 · 확대 · 그림이 바뀔 때만), base = 그 위에 산 칸의 건물 자리와 건물 그림자, tags = 이름표. key 가 같으면 그대로 씀 — 바탕 모양에 새로 영향을 주는 값이 생기면 key 에도 넣을 것 */
    let multKey = "", mid = null; const keys = {}, sheet = (c, n, key, draw) => { if (c && keys[n] === key) return c; keys[n] = key; if (!c) c = document.createElement("canvas"); if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height; } const q = pen(c); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.imageSmoothingQuality = "high"; draw(q); return c; };
    CM.maps.on((id) => { Object.keys(keys).forEach((k) => delete keys[k]); Object.keys(small).forEach((k) => { if (/^[hf]\d/.test(k)) delete small[k]; }); dirty = true; if (ground) warm(id); }); // 칸 모양대로 구워 둔 빛 · 테두리도 새로
    function drawBase() {
      const size = [cv.width, cv.height, dpr, U, cx, cy].join(), own = (view && view.own) || {}, casts = T.filter((t) => shown(t) && !t.corner && !POPUP[P.get(t.id).type]), land = size + ["board", "center", "rim", "chance", "f:casino", "f:tax"].map((k) => (img[k] ? 1 : 0)).join("") + port();
      ground = sheet(ground, "ground", land, drawGround);
      base = sheet(base, "base", land + "|" + T.map((t) => { const o = own[t.i]; return o ? (o.lv < 4 ? "a" : "b") : "-"; }).join("") + "|" + casts.map((t) => t.i + (img[lotKey(t)] ? "" : "?")).join() + "|" + multKey, (q) => {
        q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(ground, 0, 0); q.restore();
        T.forEach((t) => { const p = place(t.i), o = own[t.i], grp = p.group && P.GROUPS[p.group]; if (t.corner) return; if (multOf(t)) strip(q, t); if (!o) return; if (!SIGHT[p.type] && o.lv < 4) pads(q, t, mix6(grp.color, .35)); if ((o.lv === 4 || skin().floor && SIGHT[p.type]) && skin().soil) yard(q, t); });
        casts.forEach((t) => shadow(q, lotKey(t), ...miniAt(t), miniSpan(t), miniAnchor(t))); mid = sheet(mid, "mid", land, middle); q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(mid, 0, 0); q.restore(); // 가운데 바다도 바탕에: 매 장면 그림자를 새로 번지게 하지 않음
      });
      // 이름표는 따로 한 장 — 미니어처에 가리지 않게 위에 덮음
      tags = sheet(tags, "tags", size + "|" + document.fonts.status + "|" + multKey, (l) => T.forEach((t) => label(l, t)));
    }
    /* 용원의 바깥 배경: 신항 바다 · 바다색 판 틀 · 돈 놓는 바지선(js/piles.js). 그림 너비 = 26칸, 판 가운데 = 그림의 가로 50% · 세로 7.45/14.625 — 화면 크기에 맞춰 늘리면 부두가 돈과 겹침. 판 안쪽 바다도 같은 그림을 이어 그림. 용원일 때만 받고, 받기 전에는 세계 여행의 것 */
    const port = () => { const k = skin(); if (!k.port) return false; [k.port, k.base].forEach((u) => { const id = "o:" + u; if (!(id in img) && !wait[id]) { wait[id] = 1; load(u).then((im) => { img[id] = im; dirty = true; ask(); }); } }); return img["o:" + k.port] && img["o:" + k.base] ? k.port : false; }; // 받은 그림의 주소(맵마다 달라 바탕의 key 가 됨)
    const water = (q) => { const im = img["o:" + skin().port], w = 26 * U, h = w * im.height / im.width; y = cy - h * 7.45 / 14.625, x = cx - w / 2; q.drawImage(im, x, y, w, h); if (x > 0) for (const s of [x + .5, x + w * 2 - .5]) { q.save(); q.translate(s, 0); q.scale(-1, 1); q.drawImage(im, 0, y, w, h); q.restore(); } }; // 낮고 넓은 휴대폰(874x340)에서 양옆이 비면 거울처럼 이어 붙임
    const tray = (q) => { const im = img["o:" + skin().base], s = U / 117; q.drawImage(im, cx - 1360 * s, cy - 734 * s, im.width * s, im.height * s); };
    function drawGround(q) {
      const YW = port(); if (YW) { water(q); q.save(); q.shadowColor = skin().fall; q.shadowBlur = .9 * U * dpr; q.shadowOffsetX = .3 * U * dpr; q.shadowOffsetY = .45 * U * dpr; tray(q); q.restore(); }
      else if (img.base) { const f = A.base, k = (U * (f.half + f.back / 2)) / f.half / f.ppu, up = f.back * Math.SQRT1_2 * Math.sin(35 * Math.PI / 180); q.drawImage(img.base, cx - f.origin[0] * k, cy + (f.low - up) * U - f.origin[1] * k, img.base.width * k, img.base.height * k); } // 받침
      const b = A.board, s = U / b.ppu; if (img.board && !YW) { // 판이 테이블에 놓인 그림자: 넓게 번지는 것 + 바닥에 붙은 짙은 것(빛은 왼쪽 위)
        q.save(); [["rgba(4,14,36,.5)", 1.5, .5, .55], ["rgba(3,10,28,.75)", .38, .1, .16]].forEach(([c, blur, x, y]) => { q.shadowColor = c; q.shadowBlur = blur * U * dpr; q.shadowOffsetX = x * U * dpr; q.shadowOffsetY = y * U * dpr; q.drawImage(img.board, cx - b.origin[0] * s, cy - b.origin[1] * s, img.board.width * s, img.board.height * s); }); q.restore();
      }
      T.forEach((t) => { if (t.corner) return; quad(q, t, -t.w / 2 - .02, t.w / 2 + .02, -DEEP / 2 + .01, DEEP / 2 - .01); q.fillStyle = skin().gap || "#16294c"; q.fill(); }); // 칸 사이 홈: 모두 같은 남색(판 그림의 검은 세모 틈을 덮음)
      T.forEach((t) => (t.corner ? yard(q, t) : tile(q, t, place(t.i))));
    }
    /* 건물 단계(사용자 2026-12-26 「단계마다 하나씩 조그마한게 쌓여가는 느낌」): 0 = 토지 그림, 1~3 = 작은 건물이 하나씩 늘어 삼각형으로 섬(앞줄에 에어비앤비 · 부티크 나란히, 뒤 가운데에 그랜드 — 세로 한 줄로 되돌리지 말 것, 사용자 「세로로 표현하는 방법 밖에 없나」).
       4 = 랜드마크: 작은 건물이 사라지고(raze) 도시 미니어처가 등장. 단계를 건너뛰어 지어도 그 단계까지 모두 섬 */
    /* 건물 자리(사용자 2026-12-26 「영역은 정하자 … 거기에 집어 넣자」): 도시 칸마다 에어비앤비 · 부티크 호텔 · 그랜드 호텔의 자리가 늘 같음. 한 채만 있어도 가운데로 옮기거나 키우지 말 것.
       SLOT = [칸 방향, 안쪽 방향, 바닥 한 변, 바닥판 반너비, 바닥판 반깊이](칸 단위). 빈 자리는 잔디에 옅은 바닥판으로 보임 */
    const SLOT = [[-.2, -.06, .355, .178, .188], [.2, -.06, .355, .178, .188], [0, .5, .59, .378, .328]], SLOT2 = [[-.2, .1, .32, .16, .165], [.2, .1, .32, .16, .165], [0, .545, .55, .35, .28]], slots = (t) => (multOf(t) ? SLOT2 : SLOT), had = {}, grow = {}, razing = {}; // had = 지금 서 있는 수, grow = 이 수부터 새로 떨어짐
    function pads(q, t, soil) { slots(t).forEach(([al, aw, , a, b]) => { const box = (g, z = 0) => quad(q, t, al - a - g, al + a + g, aw - b - g, aw + b + g, z); q.save(); q.lineJoin = "round"; q.lineWidth = U * .035; q.fillStyle = q.strokeStyle = mix(soil, "#0b1a36", .3); box(-.016, .012); q.fill(); q.stroke(); q.fillStyle = q.strokeStyle = mix(soil, "#fffaf0", .74); box(-.03); q.fill(); q.stroke(); q.strokeStyle = mix(soil, "#ffffff", .3); q.lineWidth = U * .014; box(-.075); q.stroke(); q.restore(); }); }
    const HANG = .34, SQ = .5; // 떨어지기 전 하늘에 멈칫하는 비율 · 박힌 뒤 눌렸다 펴지는 시간(건물 시간에 대한 비율)
    function smalls(q, t, o, n, now) {
      const t0 = pulse[t.i], rz = razing[t.i], g0 = grow[t.i] || 0, list = [];
      n = Math.min(n, slots(t).length); for (let k = 0; k < n; k++) {
        const [al, aw, w] = slots(t)[k]; let z = 0, a = 1; const sw = sway(t.i, now - k * 45); let sx = 1 - sw * .5, sy = 1 + sw;
        if (rz) { const u = Math.min(1, Math.max(0, (now - rz.t0 - (n - 1 - k) * rz.gap) / rz.ms)); if (u >= 1) continue; sx = 1 + .25 * Math.sin(u * Math.PI) - u * u; sy = 1 + .2 * Math.sin(u * Math.PI) - u * u; }
        else if (t0 && k >= g0) {
          const u = (now - t0 - (k - g0) * (TP.build + TP.buildGap) / speed) / (TP.build / speed); if (u < 0) continue;
          if (u < 1) { const f = Math.max(0, (u - HANG) / (1 - HANG)); z = 2.5 * (1 - f * f * f) + .12 * Math.sin(Math.min(1, u / HANG) * Math.PI); a = Math.min(1, u / HANG * 1.6); sy = 1 + .1 * f; sx = 1 - .05 * f; }
          else if (u < 1 + SQ) { const v = (u - 1) / SQ, d = Math.exp(-3.2 * v) * Math.cos(v * 9.5); sy = 1 - .3 * d; sx = 1 + .2 * d; }
        } else if (t0 && g0 && k < g0) { // 있던 건물: 새 건물이 박힐 때마다 들썩
          for (let j = 0; j < n - g0; j++) { const u = (now - t0 - j * (TP.build + TP.buildGap) / speed - TP.build / speed) * speed / 240; if (u > 0 && u < 1) z = .16 * Math.sin(u * Math.PI); }
        }
        list.push({ k, al, aw, w, z, a, sx, sy, y: pt(...at(t, al, aw))[1] });
      }
      list.sort((a, b) => a.y - b.y); // 화면 뒤쪽부터
      list.forEach((v) => patch(q, t, v)); const fit = A.pieceFit(), an = fit.anchor;
      list.forEach((v) => { const put = () => stand(q, bld(t.id, v.k + 1, o.o), ...at(t, v.al, v.aw), v.w * fit.span, { z: v.z, sx: v.sx, sy: v.sy, alpha: v.a, anchor: an }); if (!card || !card.pose(q, t.i, v.k, n, ...pt(...at(t, v.al, v.aw)), put)) put(); });
      if (t0 && now - t0 > ((n - g0) * (TP.build + TP.buildGap) + 380) / speed) delete pulse[t.i]; if (!pulse[t.i] && !rz) had[t.i] = n;
    }
    // 건물 밑 그늘: 바닥 모양대로 붙어 있고, 떠 있으면 작고 옅음
    function patch(q, t, v) { const f = 1 / (1 + v.z * 1.1), r = v.w * .55 * f; q.save(); q.globalAlpha = .26 * f * v.a; q.fillStyle = "#0d1c14"; for (const [g, dx] of [[1.14, .07], [1, .03]]) { q.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { const c = at(t, v.al, v.aw), p = pt(c[0] + a * r * g + dx, c[1] + b * r * g + dx * .2); i ? q.lineTo(...p) : q.moveTo(...p); }); q.closePath(); q.fill(); } q.restore(); }
    // 건물이 박히는 순간: 바닥을 따라 퍼지는 먼지 고리 + 튀는 조각(랜드마크의 쾅보다 작게)
    function thud(i, j) {
      const n = Math.min(slots(T[i]).length, view && view.own[i] ? view.own[i].lv : 0), k = (grow[i] || 0) + j, v = n && slots(T[i])[Math.min(k, n - 1)]; if (!v || still || rushing) return;
      const t = T[i], [x, y] = pt(...at(t, v[0], v[1])), r = v[2] * U, col = A.SEATS[view.own[i].o].color; press(i);
      push(420, (q, u) => { const e = 1 - Math.pow(1 - u, 3); q.save(); q.translate(x, y); q.scale(1, SY); q.globalAlpha = (1 - u) * .85; q.lineWidth = r * .26 * (1 - u) + 1; q.strokeStyle = "#fff6df"; q.beginPath(); q.arc(0, 0, r * (.72 + e * .8), 0, 7); q.stroke(); q.restore(); });
      for (let m = 0; m < (gfx === "low" ? 6 : 12); m++) { const a = m / 12 * 6.28 + Math.random() * .4, d = r * (.7 + Math.random() * .8), h = r * (.3 + Math.random() * .6), s = r * (.05 + Math.random() * .06), c = m % 3 ? "#e9dcc0" : col; push(460, (q, u) => { q.globalAlpha = 1 - u * u; q.fillStyle = c; const px = x + Math.cos(a) * d * (.5 + u), py = y + Math.sin(a) * d * SY * (.5 + u) - Math.sin(u * Math.PI) * h; q.fillRect(px - s, py - s, s * 2, s * 2); q.globalAlpha = 1; }); }
      for (let m = 0; m < 6; m++) { const a = .3 + m / 5 * 2.55; puff(x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .75 * SY, "#f6ecd6", 2, .5); } // 앞쪽 가장자리에서만(건물을 가리지 않게)
    }
    // 랜드마크를 놓기 바로 앞: 서 있던 작은 건물이 뒤에서부터 톡톡 사라짐. 끝나면 칸이 비어 있고, 이어서 미니어처가 등장. 아무것도 없었으면 바로 끝남
    async function raze(i) {
      const n = had[i] || 0, t = T[i]; if (!n || still) return; const gap = 90 / speed, ms = 230 / speed; razing[i] = { t0: performance.now(), n, gap, ms }; ask();
      slots(t).slice(0, n).forEach(([al, aw], k) => setTimeout(() => { const [x, y] = pt(...at(t, al, aw)); puff(x, y - U * .1, "#fff4dc", 5, .55); }, (n - 1 - k) * gap + ms * .6)); await tween((ms + gap * (n - 1)) * speed, () => {});
    }
    const money = (n) => CM.maps.won() ? CM.money(n) : (n >= 10000 ? (n / 10000).toFixed(n % 10000 ? 2 : 0).replace(/0+$/, "").replace(/\.$/, "") + "억" : n.toLocaleString("ko-KR") + "만");
    // 칸 바닥에 눕힌 글자: 판에 인쇄한 것처럼 칸의 방향 · 기울기를 따라감(화면에 띄운 이름표가 아님). 단위 1 = 판의 1/100칸
    function plane(q, t, al, aw, draw) {
      const [ox, oy] = pt(...at(t, al, aw)), [ax, ay] = pt(...at(t, al + 1, aw)), [bx, by] = pt(...at(t, al, aw + 1)); let xx = ax - ox, xy = ay - oy, yx = bx - ox, yy = by - oy;
      if (xx < 0) { xx = -xx; xy = -xy; } if (xx * yy - xy * yx < 0) { yx = -yx; yy = -yy; } // 글자가 왼쪽에서 오른쪽으로, 뒤집히지 않게
      q.save(); q.transform(xx / 100, xy / 100, yx / 100, yy / 100, ox, oy); draw(q); q.restore();
    }
    const NAME = { "universal-studios": "유니버설", "grand-canyon": "캐니언", ryokan: "료칸", disneyland: "디즈니", casino: "마카오", airport: "가덕도 신공항" }; CM.scene.NAME = NAME; // 판 위와 승리 직전 이름표에서 쓰는 짧은 이름
    // 눕힌 글자 한 줄(? · ×2): 가운데 정렬, 흰 글자 + 옅은 그늘
    function ink(q, s, y, px, dark = "rgba(10,20,45,.42)", d = 2.2) { q.font = font(px, 700); q.textAlign = "center"; q.textBaseline = "middle"; q.fillStyle = dark; q.fillText(s, 0, y + d); q.fillStyle = "#fff"; q.fillText(s, 0, y); }
    // 칸 이름: 글자가 실제로 칠해지는 자리를 재어 띠의 한가운데(사용자 2026-12-26 「부동산들 글자가 가운대 정렬이 아님」). 글자 높이는 모두 같고 긴 이름만 가로를 좁힘
    const NAME_PX = 33, NAME_W = 82, TIGHT = { px: 30, w: 90, max: .84, gap: -1.6 }; // TIGHT(용원): 다섯 글자 이름도 줄이지 않고 다 씀(사용자 2027-01-01 「5글자까지 어떻게 안되겠나」). 모든 칸의 글자 높이를 똑같이 조금 낮추고 띠의 옆 여백과 글자 사이를 줄여, 긴 이름의 획이 덜 눌리게
    function title(q, s, [dark, d, col], w = NAME_W) {
      const k = skin().port ? TIGHT : null; if (k) { w += k.w - NAME_W; try { q.letterSpacing = k.gap + "px"; } catch (e) {} } q.font = font(k ? k.px : NAME_PX, 700); q.textAlign = "left"; q.textBaseline = "middle"; const m = q.measureText(s), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, h = q.measureText("한글"), x = (l - r) / 2, y = (h.actualBoundingBoxAscent - h.actualBoundingBoxDescent) / 2; // 높이는 같은 글자로 재어 이름마다 오르내리지 않게
      q.save(); q.scale(Math.min(k ? k.max : .92, w / (l + r)), 1); q.fillStyle = dark; q.fillText(s, x, y + d); q.fillStyle = col; q.fillText(s, x, y); q.restore(); if (k) q.letterSpacing = "0px";
    }
    // 배수: 이름보다 크게, 숫자가 먼저 읽히게
    function times(q, k, [dark, d, col]) { q.font = font(47, 700); q.textAlign = "center"; q.textBaseline = "alphabetic"; const y = q.measureText("X" + k).actualBoundingBoxAscent / 2; [[dark, d * 1.3], [col, 0]].forEach(([c, dy]) => { q.fillStyle = c; q.fillText("X" + k, 0, y + dy); }); } // 대문자 X(곱하기 기호는 누우면 + 로 읽힘). 사용자 제작 「2배」 그림은 이 크기에서 뭉개져 통행료를 낼 때 크게 씀(pop.js mult)
    // 모서리 네 칸의 이름은 그림 안 간판(scripts/marble/signart.py 로 또렷하게 구움) — 바닥 이름판 · 명패를 다시 얹지 말 것
    const tone = (p) => { const n = MONO[p.type]; if (n) return [n[2] === "#ffffff" ? "rgba(0,0,0,.5)" : "rgba(255,255,255,.6)", 1, n[2]]; const g = P.GROUPS[p.group]; return g && g.ink && g.ink !== "#FFFFFF" ? ["rgba(255,255,255,.35)", .9, g.ink] : ["rgba(10,20,45,.45)", 1.2, "#fff"]; }; // [그늘, 그늘 거리, 글자색]
    function label(q, t) {
      const p = P.get(t.id), e = DEEP / 2 - .035;
      if (p.type !== "chance") {
        const s = NAME[t.id] || ((p.as || skin().floor) && p.short) || p.name;
        if (t.corner) return; // 이름은 그림 안 간판
        else { const k = multOf(t); if (k) plane(q, t, 0, -e + .25, (q) => { times(q, k, tone(p)); });
          const by = k && CM.maps.now === "yongwon" && (t.i === 1 || t.i === T.length - 1), x0 = pt(...T[0].c)[0], far = by ? Math.abs(pt(...at(t, .1, 0))[0] - x0) > Math.abs(pt(...at(t, -.1, 0))[0] - x0) ? .11 : -.11 : 0; // 배수가 걸려 이름이 올라가면 용원초의 지붕 · 나무에 닿는 두 칸은 이름을 옆으로 조금
          plane(q, t, far, k ? -e + WIDE - .19 : -e + BAND / 2, (q) => title(q, s, tone(p), t.w * 100 - 18 - (by ? 20 : 0))); }
      }
    }
    let hotHeld = null; const lit = {}; // hotHeld: 발표 동안 불이 붙어 있는 칸(끝나면 null → 판의 상태를 그대로), lit: 불이 붙은 때
    const hotNow = () => hotHeld || (view && view.hot && view.hot.t) || [], hotAt = (i) => hotNow().includes(i);
    /* 칸 모양 하나로 통일(사용자 2026-12-29 「테두리가 조잡하고 … 칸 크기랑 안 맞음」): 상황에 따라 뜨는 테두리 · 바닥 빛은 모두 이 길을 씀. 칸을 네모로 따로 그리지 말 것.
       크기 = 눈에 보이는 칸 그대로(바닥판, 모서리 = 돌 테두리), 모서리 둥글기까지 같음. out = 밖으로 넓힘, bed = 이름 띠를 뺀 바닥만(띠가 없는 찬스 · 관광지 · 모서리는 칸 전체) */
    const sizeOf = (t) => (t.corner ? [CW + .044, CW + .044, .09] : [t.w - .07, DEEP - .07, .06]), bandless = (t) => t.corner || !(P.get(t.id).type === "city" || DARK[P.get(t.id).type]);
    function fit(p, t, out = 0, { bed = false } = {}) {
      const [w, h, r0] = sizeOf(t), a = w / 2 + out, b = h / 2 + out, cut = bed && !bandless(t), lo = cut ? -DEEP / 2 + BAND : -b, r = Math.max(.01, r0 + out), n = cut ? 0 : r, P0 = (al, aw) => pt(...at(t, al, aw));
      p.moveTo(...P0(-a + n, lo)); p.lineTo(...P0(a - n, lo)); p.quadraticCurveTo(...P0(a, lo), ...P0(a, lo + n)); p.lineTo(...P0(a, b - r)); p.quadraticCurveTo(...P0(a, b), ...P0(a - r, b)); p.lineTo(...P0(-a + r, b)); p.quadraticCurveTo(...P0(-a, b), ...P0(-a, b - r)); p.lineTo(...P0(-a, lo + n)); p.quadraticCurveTo(...P0(-a, lo), ...P0(-a + n, lo)); p.closePath();
    }
    const shape = (q, t, out, o) => { q.beginPath(); fit(q, t, out, o); }, round = (t) => { const [w, h, r] = sizeOf(t); return U * K * Math.sqrt(1 + SY * SY) * (2 * (w + h) - 1.72 * r); }; // round = 칸 둘레(px)
    // 바깥으로만 번지는 빛: 칸 · 색 · 굵기마다 한 번만 흐리게 구워 두고(shadowBlur 는 매 장면 쓰기에 무거움) 그 그림을 얹음
    // 구워 둔 그림에서 실제로 칠해진 자리만 남김: 빈 곳까지 매 장면 겹쳐 그리면 배수 걸린 칸이 많은 후반에 화면이 버벅거렸음(2027-01-02). 돌려주는 x · y 는 원래 그림 안의 자리
    function trim(c) {
      const W = c.width, H = c.height, d = pen(c).getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
      const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1), o = document.createElement("canvas"); if (x1 < 0) x0 = y0 = 0; o.width = w; o.height = h; pen(o).drawImage(c, -x0, -y0); toss(c); return { c: o, x: x0, y: y0, w, h, full: W };
    }
    const lay1 = (q, s, left, top, size) => { const k = size / s.full; q.drawImage(s.c, left + s.x * k, top + s.y * k, s.w * k, s.h * k); };
    function halo(q, t, c, w, al) {
      const key = "h" + [t.i, c, w.toFixed(2), dpr], z = U * 2.4, [mx, my] = pt(...t.c); let s = small[key];
      if (!s) {
        s = document.createElement("canvas"); s.width = s.height = Math.ceil(z * 2 * dpr); const o = pen(s), f = new Path2D(); o.setTransform(dpr, 0, 0, dpr, (z - mx) * dpr, (z - my) * dpr);
        f.rect(mx - z, my - z, z * 2, z * 2); fit(f, t); o.clip(f, "evenodd"); o.shadowColor = o.fillStyle = c; shape(o, t); [.7, .3].forEach((k) => { o.shadowBlur = U * w * k * dpr; o.fill(); }); s = small[key] = trim(s);
      }
      q.save(); q.globalAlpha = Math.min(1, al); lay1(q, s, mx - z, my - z, z * 2); q.restore();
    }
    // 한 가지 모양의 테두리: 번지는 빛 → 색 줄 → 안쪽 가는 밝은 줄. 줄은 칸 안쪽에 딱 붙어 옆 칸을 덮지 않음
    function edge(q, t, c, on = 1, core = "#fffdf0") {
      if (on <= 0) return; halo(q, t, c, .42, .85 * on); q.save(); q.lineJoin = "round"; q.globalAlpha = on; const w = Math.max(2.4, U * .075), v = Math.max(1, U * .028);
      shape(q, t, -w / 2 / U); q.strokeStyle = c; q.lineWidth = w; q.stroke(); shape(q, t, -(w + v * .3) / U); q.strokeStyle = core; q.lineWidth = v; q.stroke(); q.restore();
    }
    /* 통행료 배수가 걸린 칸 = 테두리가 빛남(사용자 2026-12-28 「핫플레이스랑 올림픽 테두리는 빛나는 컨셉이 가야지」 「2배로 설정되거나 배수설정된 곳도 효과가 필요해」 — 다시 빼지 말 것).
       사용자가 만든 통짜 테두리(effects/frames.webp, scripts/marble/frameart.py — 「테두리 효과 조잡한데. 만들어올테니깐」 2026-12-29)를 칸에 그대로 눕힘: 0 · 1 인기 여행지(잔잔 · 활활), 2 올림픽, 3 그 밖(내 땅 도착 2배 · 찬스카드 2배 · 독점). 띠를 잘라 붙이거나 코드로 줄을 긋지 말 것. */
    const GLOW = { hot: "#ff5a14", oly: "#2f7dff", up: "#ffc83a", tide: "#37c6ff" }, FRM = { w: 200, h: 384, pad: 36 };
    const causes = (i) => (view && view.phase !== "end" ? G.effects(view, i).filter((x) => (x.k === "hot" ? hotAt(i) : x.k === "olympics" ? olyAt(i) : view.own[i])) : []), timesOf = (l) => { const r = l.map((x) => x.rate), E = CM.economy; return Math.min(E.tollCap, E.tollStack === "add" ? 1 + r.reduce((a, v) => a + v - 1, 0) : E.tollStack === "max" ? Math.max(1, ...r) : r.reduce((a, v) => a * v, 1)); };
    function framed(q, t, n, al, run) { // run = [어디까지 돌았는지 0~1, 빛 뭉치 수, 꼬리 길이, 남은 자리의 밝기] // 칸 · 그림마다 한 번만 눕혀 구워 두고 얹음
      const im = img.frames; if (!im || al <= 0) return; const key = "f" + [t.i, n, dpr], z = U * 2, [mx, my] = pt(...t.c); let s = small[key];
      if (!s) {
        const [w, h] = sizeOf(t), out = .02, a = w / 2 + out, b = h / 2 + out, P0 = (x, y) => pt(...at(t, x, y)), O = P0(0, 0), X = P0(1, 0), Y = P0(0, 1), kx = a * 2 / FRM.w, ky = b * 2 / FRM.h, cw = FRM.w + FRM.pad * 2, ch = FRM.h + FRM.pad * 2;
        const e = 2, big = document.createElement("canvas"); big.width = big.height = Math.ceil(z * 2 * dpr) * e; const o = pen(big); o.imageSmoothingQuality = "high"; o.setTransform(dpr * e, 0, 0, dpr * e, (z - mx) * dpr * e, (z - my) * dpr * e); // 두 배로 눕힌 뒤 반으로 줄여 가장자리를 매끈하게
        o.transform((X[0] - O[0]) * kx, (X[1] - O[1]) * kx, (Y[0] - O[0]) * ky, (Y[1] - O[1]) * ky, O[0], O[1]); o.drawImage(im, n * cw, 0, cw, ch, -cw / 2, -ch / 2, cw, ch);
        s = document.createElement("canvas"); s.width = s.height = big.width / e; const c = pen(s); c.imageSmoothingQuality = "high"; c.drawImage(big, 0, 0, s.width, s.height); toss(big); s = small[key] = trim(s);
      }
      if (run && pen(s.c).createConicGradient) { // 테두리 그림 가운데 달리는 자리만 남김: 빛 · 불길이 칸 둘레를 따라 돎. 한 바퀴(뭉치 사이)를 LAPS 장으로 한 번만 구워 차례로 보여 줌 — 매 장면 새로 만들면 후반에 제일 무거웠음
        const [u, count, tail, low] = run, L = s.laps || (s.laps = []), at = Math.floor(((u * count) % 1) * LAPS); let n1 = at; if (!L[at]) { if (lapAt !== last || !L.length) { lapAt = last; L[at] = spun(s, at / LAPS / count, count, tail, low); } else for (let d = 1; d < LAPS && !L[n1]; d++) n1 = (at + LAPS - d) % LAPS; } s = L[n1]; // 한 장면에 한 장씩만 구움
      }
      q.save(); q.globalAlpha *= Math.min(1, al); lay1(q, s, mx - z, my - z, z * 2); if (run && run[4]) { q.globalCompositeOperation = "lighter"; q.globalAlpha = run[4]; lay1(q, s, mx - z, my - z, z * 2); } q.restore(); // run[4]: 같은 장을 한 번 더 더해 빛나게
    }
    const LAPS = 24; let lapAt = -1;
    function spun(s, u, count, tail, low) {
      const o = document.createElement("canvas"); o.width = s.w; o.height = s.h; const c = pen(o), m = s.full / 2; c.drawImage(s.c, 0, 0); c.globalCompositeOperation = "destination-in"; const g = c.createConicGradient(u * 6.2832, m - s.x, m - s.y);
      for (let k = 0; k < count; k++) { const a = k / count, w = 1 / count; g.addColorStop(a, `rgba(0,0,0,${low})`); g.addColorStop(a + w * (1 - tail), `rgba(0,0,0,${low})`); g.addColorStop(a + w * .95, "#000"); } g.addColorStop(1, `rgba(0,0,0,${low})`); c.fillStyle = g; c.fillRect(0, 0, s.w, s.h); return { ...s, c: o, laps: null };
    }
    function rim(q, t, now, kind, k, on = 1) { // 빛은 배수만큼 넓게, 숨 쉬듯 밝아짐
      const b = calm() ? .6 : .5 + .5 * Math.sin(now / (900 - k * 130) + t.i); halo(q, t, GLOW[kind], (.34 + k * .13) * (kind === "up" || kind === "tide" ? 1.6 : 2.3), on * (.6 + .4 * b)); if (kind !== "up") { q.save(); q.globalCompositeOperation = "lighter"; halo(q, t, GLOW[kind], (.34 + k * .13) * 1.3, on * (.35 + .55 * b)); q.restore(); } // 남색 받침 위에서도 빛이 보이게 두 겹(사용자 2026-12-29 「핫플레이스, 올림픽 부분 효과가 사라졌네」)
      const n = kind === "hot" ? 1 : kind === "oly" ? 2 : 3, w = calm() ? .7 : kind === "hot" ? .5 * b + .5 * (.5 + .5 * Math.sin(now / 170 + t.i * 2)) : b;
      /* 움직임(사용자 2026-12-29 「핫플레이스랑 올림픽 효과는 움직였는제」): 불길은 칸 둘레를 따라 번져 돌고, 올림픽은 빛 두 줄기가 달림. 숨만 쉬는 멈춘 테두리로 되돌리지 말 것 */
      if (n === 3 || calm()) { if (n === 1) framed(q, t, 0, on); framed(q, t, n, on); q.save(); q.globalCompositeOperation = "lighter"; framed(q, t, n, on * (n === 3 ? .3 * w : .5)); q.restore(); return; }
      framed(q, t, n === 1 ? 0 : 2, on); if (n === 1) framed(q, t, 1, on, [now / 2300 + t.i * .13, 3, .8, .12, on * (.55 + .45 * w)]); else { q.save(); q.globalCompositeOperation = "lighter"; framed(q, t, 2, on, [now / 2700 + t.i * .13, 2, .45, .06, on]); q.restore(); } // 달리는 자리는 한 번 만들어 두 번 얹음
    }
    // 빛나는 칸에서 피어오르는 불티(인기 여행지) · 금빛 가루(올림픽). 점 하나를 미리 구워 얹기만 함
    let dots = null; function embers(q, now) {
      if (calm()) return; dots = dots || ["#ff7a1c", "#ffd766"].map((c) => { const o = document.createElement("canvas"); o.width = o.height = 48; const x = pen(o), g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, "#fffbe6"); g.addColorStop(.22, c); g.addColorStop(1, c + "00"); x.fillStyle = g; x.fillRect(0, 0, 48, 48); return o; });
      q.save(); q.globalCompositeOperation = "lighter"; T.forEach((t) => { const hot = hotAt(t.i); if (!hot && !olyAt(t.i)) return; const [w, h] = sizeOf(t);
        for (let k = 0; k < 6; k++) { const v = now / (1900 + seeded(k, 4) * 900) + seeded(t.i + k, 2), id = Math.floor(v), u = v - id, e = seeded(id * 9 + k, 6), a = (e - .5) * w, b = k % 3 ? h / 2 : (seeded(id + k, 8) - .5) * h, [x, y] = pt(...(k % 3 ? at(t, a, b) : at(t, (k % 2 ? .5 : -.5) * w, b))), r = U * (.07 + seeded(k, 3) * .06) * (1 - u * .5); q.globalAlpha = Math.sin(Math.PI * Math.min(1, u * 1.15)) * .95; q.drawImage(dots[hot ? 0 : 1], x + Math.sin(u * 5 + k) * U * .08 - r, y - u * U * (.7 + seeded(k, 5) * .5) - r, r * 2, r * 2); } }); q.restore();
    }
    const hotOn = (t) => (lit[t.i] == null || calm() ? 1 : Math.min(1, (performance.now() - lit[t.i]) / 520));
    /* 몇 배인지는 도시 이름 바로 밑 바닥에 글자로만 인쇄(사용자 2026-12-29, 모두의마블 화면을 붙이고 「바닥에 저렇게 표시하고 마는구만」): 네 면 · 빈 땅 · 건물 있는 땅 모두 같은 자리, 이름과 같은 기울기 · 색.
       배수가 걸린 칸은 이름 띠를 WIDE 만큼 넓혀 윗줄 이름 · 아랫줄 배수. 그 자리는 미니어처 앞에 땅을 이어 칠한 곳(plot 의 남는 땅)이라 미니어처는 그대로. 알약 배지 · 명판 · 판 옆면 장식으로 되돌리지 말 것 */
    const tideAt = (i) => !!view && view.phase !== "end" && G.effects(view, i).some((x) => x.k === "tide"); // 물때로 오른 도시는 주인이 없어도 바닥에 X2
    const upAt = (i) => (view && view.phase !== "end" && view.cuts ? view.cuts.filter((c) => c.off < 0 && c.tiles.includes(i)).reduce((v, c) => v * (1 - c.off), 1) : 1); // 성수기 카드
    const multOf = (t) => { const l = causes(t.i), up = upAt(t.i); return (l.length || hotAt(t.i) || tideAt(t.i) ? Math.max(2, timesOf(l)) : up > 1 ? 1 : 0) * up; };
    function strip(q, t) {
      const p = place(t.i), g = P.GROUPS[SIGHT[p.type] ? p.type : p.group], gap = .035, w = (t.w - gap * 2) * 100, b = (DEEP / 2 - gap) * 100, top = (DEEP / 2 - .035 - WIDE) * 100;
      plane(q, t, 0, 0, (q) => { q.fillStyle = g ? g.color : "#24406b"; q.beginPath(); q.roundRect(-w / 2, top, w, b - top, [0, 0, 4, 4]); q.fill(); q.fillStyle = "rgba(255,255,255,.28)"; q.fillRect(-w / 2, top, w, 1.1); });
    }
    function multGlow(q, now) { // 건물보다 먼저
      T.forEach((t) => { const l = causes(t.i), hot = hotAt(t.i), oly = olyAt(t.i); [!hot && 1, !oly && 2].forEach((n) => { const f = n && small["f" + [t.i, n, dpr]]; if (f) f.laps = null; }); /* 빛이 떠난 칸의 그림 묶음은 바로 놓음 */ if (!l.length && !hot) return; const k = Math.max(2, timesOf(l)); if (hot) rim(q, t, now, "hot", k, hotOn(t)); else if (oly) rim(q, t, now, "oly", k, olyOn(t)); else rim(q, t, now, l.every((x) => x.k === "tide") ? "tide" : "up", k); });
    }
    // 불꽃 한 송이(가운데 0,0 · 키의 절반 h)
    const flame = (q, h) => { q.beginPath(); q.moveTo(h * .08, -h); q.bezierCurveTo(h * .2, -h * .45, h * .78, -h * .25, h * .66, h * .35); q.bezierCurveTo(h * .56, h * .85, h * .2, h, 0, h); q.bezierCurveTo(-h * .42, h, -h * .74, h * .66, -h * .68, h * .2); q.bezierCurveTo(-h * .64, -h * .1, -h * .42, -h * .22, -h * .38, -h * .52); q.bezierCurveTo(-h * .2, -h * .4, -h * .1, -h * .25, -h * .06, -h * .1); q.bezierCurveTo(h * .06, -h * .4, h * .1, -h * .7, h * .08, -h); q.fill(); };
    // 올림픽 개최지 = 파랑 · 금빛 테두리 + 뒤쪽 벽(wall) + 이따금 터지는 작은 폭죽(olyFront). 코드로 그린 만국기 · 물결 띠 · 칸보다 큰 장식으로 되돌리지 말 것. 오륜 마크는 상표라 쓰지 않음
    let olyHeld = false; const litO = {}, olyAt = (i) => !olyHeld && !!view && view.oly.some((v) => v.t === i); // olyHeld: 성화 빛이 날아오는 동안은 아직 켜지 않음
    const olyOn = (t) => (litO[t.i] == null || calm() ? 1 : Math.min(1, (performance.now() - litO[t.i]) / 900));
    /* 특별한 칸 뒤의 낮은 벽(사용자 2026-12-29 「이렇게 뒤에 벽 같은거 생기는것도 좋은 방법이네」): 핫플레이스 = 불꽃, 올림픽 = 성화 · 불꽃놀이(사용자가 만든 그림, scripts/marble/wallart.py). 칸 뒤쪽 변에 칸 너비로 서서 옆 칸을 가리지 않음. .48 은 솟은 장식 끝까지의 높이(몸통 약 .33 — 사용자 「높이를 좀 낮추자」, 더 높이지 말 것). 켜질 때 바닥에서 솟음 */
    function wall(q, t) {
      const hot = hotAt(t.i), oly = !hot && olyAt(t.i), im = img[hot ? "wallHot" : "wallOly"]; if (!(hot || oly) || !im) return; const t0 = (hot ? lit : litO)[t.i], u = t0 == null || calm() ? 1 : Math.min(1, (performance.now() - t0) / 520), e = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); if (u < 1) ask();
      const [A0, B0] = [-.465, .465].map((al) => pt(...at(t, al, DEEP / 2 - .02))).sort((a, b) => a[0] - b[0]), h = U * .48 * e, dx = B0[0] - A0[0], dy = B0[1] - A0[1], k = pre(hot ? "wallHot" : "wallOly", dx * 1.6), th = U * .045;
      const face = (ox, oy, c) => { q.save(); q.transform(dx / 100, dy / 100, 0, h / 100, A0[0] + ox, A0[1] - h + oy); const m = c ? sil(k, c) : k; if (calm()) q.drawImage(m, 0, 0, 100, 100);
        else for (let n = 0, N = 12, w = m.width / N; n < N; n++) { const v = hot ? 1 + .1 * Math.sin(amb / 210 + n * .75 + t.i) + .07 * Math.sin(amb / 133 - n * 1.3) : 1 + .035 * Math.sin(amb / 260 + n * .5); q.drawImage(m, n * w, 0, w, m.height, n * 100 / N, 100 - 100 * v, 100 / N + .6, 100 * v); } // 불꽃이 너울거림: 세로로 잘라 바닥은 두고 키만 물결치게
        q.restore(); }; // 두께도 그림 윤곽(불꽃 · 성화가 솟은 윗선) 그대로
      const bx = dy < 0 ? -th : th; for (let n = 2; n > 0; n--) face(bx * n / 2, -th * .6 * n / 2, hot ? "#5a1408" : "#b98524"); face(0, 0);
    }
    function olyFront(q, now) {
      if (calm() || !FX || !FX.has("light")) return; T.forEach((t) => { if (!olyAt(t.i) || olyOn(t) < 1) return; const [x, y] = pt(...t.c);
        for (let n = 0; n < 2; n++) { const c = now / 3600 + n * .5, id = Math.floor(c) * 2 + n, u = (c % 1) / .36; if (u >= 1) continue; const fx = x + (seeded(id, 1) - .5) * U * 1.7, fy = y - U * (2 + seeded(id, 2) * .5); for (let m = 0; m < 2; m++) FX.draw(q, "light", 3 + id % 4, fx, fy + u * u * U * .15, U * 1.9 * (.15 + .85 * (1 - (1 - u) ** 3)), { a: Math.min(1, (1 - u) * 2), r: id }); } });
    }
    function beam(q, x, y, s, al, c = ["#ffe58acc", "#ffb52a00"]) { const gr = q.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, "#fffdf0"); gr.addColorStop(.25, c[0]); gr.addColorStop(1, c[1]); q.globalAlpha = al; q.fillStyle = gr; q.fillRect(x - s, y - s, s * 2, s * 2); }
    // 개최: 올림픽 경기장에서 금빛이 날아와 닿으면 테두리가 한 바퀴 켜짐. olyHold() → 화면이 다가간 뒤 relay()
    const olyHold = () => { olyHeld = true; ask(); };
    async function relay(to) {
      const c = T.find((t) => P.get(t.id).type === "olympics"), [x0, y0] = pt(...c.c), [x, y] = pt(...T[to].c);
      push(620 / speed, (q, u) => { const v0 = ease(u); for (let k = 7; k >= 0; k--) { const v = Math.max(0, v0 - k * .03); beam(q, x0 + (x - x0) * v, y0 + (y - y0) * v - Math.sin(v * Math.PI) * U * 1.8, U * (.7 - k * .06), (1 - k / 8) * .9); } q.globalAlpha = 1; });
      await tween(620, () => {}); litO[to] = performance.now(); olyHeld = false; burst(x, y, "#ffd54a", 18); ask();
    }
    // 이기기 직전(js/alert.js): 막아야 할 칸이 붉게 숨 쉬고, 그 위에 느낌표 표지가 떠 있음
    // 컬러 독점의 노란 테두리
    const shadeOf = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.round(v * .62); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
    const mix6 = (a, u) => "#" + [1, 3, 5].map((i) => { const v = parseInt(a.slice(i, i + 2), 16); return Math.round(v + (255 - v) * u).toString(16).padStart(2, "0"); }).join(""); // 흰빛을 섞은 #rrggbb
    const mix = (a, b, u) => { const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), m = h(a), n = h(b); return `rgb(${m.map((v, i) => Math.round(v + (n[i] - v) * u)).join(",")})`; };

    /* ---------- 매 장면 ---------- */
    const seeded = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const FXB = { // 미니어처 뒤
      aurora(q, x, y, s, now) { const im = img.aurora; if (!im) return; const w = s * 1.3; CM.aurora.draw(q, im, x - w / 2, y - s * .33 - w * im.height / im.width * .84, w, calm() ? 1.2 : now / 1000); }, // 봉우리 뒤에서 커튼처럼 일렁이는 오로라(js/aurora.js). 그래픽 「낮음」 · 움직임 줄이기면 멈춘 그림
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
    // 국세청에 모인 세금 = 칸 위에 쌓인 원화 뭉치(사용자 2026-12-26 「금화말고 원화니깐. 원화 뭉치가 쌓이면 좋겠는데」 — 떠 있는 말풍선을 다시 넣지 말 것). 많을수록 높게. 도착하면 청사 앞으로 비켜 쌓임
    // 두 뭉치씩 나란히 한 층, 층마다 방향을 엇갈려 쌓음. 다섯 뭉치부터는 두 더미. 뭉치 하나 = 약 35만
    const WAD = { l: .6, w: .29, h: .126, cell: 1.9 / 1.62 }; let heapN = 0, wadIm = null; // cell: 그림 한 칸이 뭉치 길이의 몇 배인지(scripts/marble/cash.py)
    function heap(q, t) {
      const pot = view && view.phase !== "end" ? view.pot || 0 : 0, goal = pot ? Math.max(1, Math.min(16, Math.round(pot / 35))) : 0; if (!pot && !heapN || !img.cashStack) return; heapN += Math.sign(goal - heapN) * Math.min(.34, Math.abs(goal - heapN)); if (heapN !== goal) ask(); const n = Math.ceil(heapN); if (!n) return;
      const w = U * WAD.l * WAD.cell, px = Math.ceil(w * dpr); if (!wadIm || wadIm.height !== px) { wadIm = document.createElement("canvas"); wadIm.width = px * 2; wadIm.height = px; const c = pen(wadIm); c.imageSmoothingQuality = "high"; c.drawImage(img.cashStack, 0, 0, 400, 200, 0, 0, px * 2, px); }
      const al0 = shown(t) ? -t.w * .13 : 0, aw0 = .27, two = n > 4, along = t.d[0] * t.d[1] === 0 && Math.abs(t.d[0]) > 0 ? 0 : 1, L = [];
      for (let k = 0; k < n; k++) { const tower = two ? (Math.floor(k / 2) % 2 ? -1 : 1) : 0, layer = two ? Math.floor(k / 4) : Math.floor(k / 2), s = k % 2 ? 1 : -1, turn = layer % 2, jx = (seeded(k, 3) - .5) * .05, jy = (seeded(k, 5) - .5) * .05; L.push({ al: al0 + (turn ? s * WAD.w * .52 : 0) + jx, aw: aw0 + tower * .31 + (turn ? 0 : s * WAD.w * .52) + jy, turn, layer }); }
      q.save(); q.fillStyle = "#0b1a3350"; q.beginPath(); const e = (al, aw) => q.lineTo(...pt(...at(t, al0 + al, aw0 + aw))), a = .36, b = two ? .68 : .36; [[-a, -b], [a, -b], [a, b], [-a, b]].forEach((v) => e(...v)); q.closePath(); q.fill();
      L.map((b) => ({ b, p: pt(...at(t, b.al, b.aw), b.layer * WAD.h + WAD.h / 2) })).sort((m, k) => m.b.layer - k.b.layer || pt(...at(t, m.b.al, m.b.aw))[1] - pt(...at(t, k.b.al, k.b.aw))[1]).forEach(({ b, p }) => { const f = b.turn ? along : 1 - along; q.drawImage(wadIm, f * px, 0, px, px, p[0] - w / 2, p[1] - w / 2, w, w); }); q.restore();
    }
    function drawMini(q, t, now) {
      if (P.get(t.id).type === "tax") { drawFlat(q, t, now); return heap(q, t); } const o = view && view.own[t.i]; const mark = (over) => { if (o && !(pulse[t.i] > now) && over === (t.id === FLAG.over)) flag(q, t, o.o, now); }; mark(false); // 건물보다 먼저 — 미니어처를 가리지 않고 뒤쪽 끝에서 솟음
      dark = card ? card.dark(t.i, now) : 0; if (dark) card.ground(q, t.i, "#07122b", dark * .75); drawFlat(q, t, now); dark = 0; mark(true);
    }
    function drawFlat(q, t, now) {
      const m = A.mini(t.id), o = view && view.own[t.i], lv = o ? o.lv : 0, [x, y] = miniAt(t), span = miniSpan(t), [px, py] = pt(x, y), s = (lot(t) ? PLOT.art * CK(t) : span) * U;
      if (FLAT[P.get(t.id).type]) { // 도착하면 솟아오르고, 차례가 끝나면 사라짐
        if (!shown(t)) { delete rise[t.i]; return; } if (!rise[t.i]) rise[t.i] = now; const u = Math.min(1, (now - rise[t.i]) / 480), e = 1 - Math.pow(1 - u, 3), b = u < 1 ? Math.sin(u * Math.PI) * .18 : 0;
        q.save(); q.globalAlpha = Math.min(1, u * 2.2); stand(q, "m:" + t.id, x, y, span, { anchor: m.anchor, sx: .6 + .4 * e - b * .3, sy: .25 + .75 * e + b }); q.restore(); if (u < 1) ask(); return;
      }
      if (bare === t.i) { if (razing[t.i]) smalls(q, t, o, razing[t.i].n, now); return; }
      const jb = o && jobOf(t.i); if (jb && jb.dig) { delete pulse[t.i]; return; } // 공사 중에는 건물 대신 공사장만(사용자 2027-01-01 「게임판에 있는거랑 겹쳐지지 않나」)
      if (!shown(t)) {
        if (o && lv) { smalls(q, t, o, lv, now); } else if (o) { had[t.i] = 0; if (pulse[t.i] && now - pulse[t.i] > 520) delete pulse[t.i]; }
        return;
      }
      if (lv === 4) had[t.i] = slots(t).length;
      const spark = (f) => { if (!f) return; q.save(); f(q, px, py, s * 1.15, calm() ? 1.7 + t.i : amb / 1000 + t.i * 3); q.restore(); }; // 관광지 특수 효과(js/sights.js). 그래픽 「낮음」 · 움직임 줄이기면 멈춘 그림
      if (FXB[m.fx]) FXB[m.fx](q, px, py, s, amb); spark(CM.sights.back[t.id]);
      if (m.fx === "spin" && img.spin) { const f = Math.floor(amb / 160) % A.spin.frames, z = A.spin.size; q.drawImage(img.spin, f % A.spin.cols * z, Math.floor(f / A.spin.cols) * z, z, z, px - s * m.anchor[0], py - s * m.anchor[1], s, s); }
      else { const pop = pulse[t.i]; let sx = 1, sy = 1; if (pop) { const u = Math.min(1, (now - pop) / 520); if (u >= 1) delete pulse[t.i]; sy = 1 + .28 * Math.sin(u * Math.PI * 2.5) * (1 - u); sx = 1 - .12 * Math.sin(u * Math.PI * 2.5) * (1 - u); } { const w = sway(t.i, now); stand(q, lotKey(t), x, y, span, { anchor: miniAnchor(t), sx: sx * (1 - w * .3), sy: sy * (1 + w * .6) }); } }
      if (FXF[m.fx]) FXF[m.fx](q, px, py, s, amb); spark(CM.sights.front[t.id]);
    }
    /* 로봇 공사 · 방송 홍보(사용자 2027-01-01): 칸 뒤쪽 변에 가벽이 솟음. 공사 칸은 건물 대신 로봇과 경고등 난간만, 홍보 칸은 건물을 그대로 두고 앞 테두리에 작은 등. 글자 · 숫자 없이, 꺼진 등도 늘 보임. 등을 크게 키우거나 로봇을 코드로 그리지 말 것.
       공사는 한 라운드마다 하나씩 켜지고 다 켜지면 완성, 홍보는 모두 켜진 채 시작해 하나씩 꺼짐. 모형 = scripts/marble/workart.py, [너비, 높이, 그림 가운데의 바닥 위 높이](칸 단위)도 거기 값 */
    const WORK = { fence: [1, .9, .2], board: [1, .9, .2], rail: [1, .7, .05], lamp: [.24, .24, .05], robot: [1, 1, .3] }, rose = {};
    function work(q, n, v, x, y, { z = 0, s = 1, m = 0, e = 1 } = {}) { // m = 바닥 선의 기울기, e = 솟은 정도
      const k = "w:" + n + v; if (!(k in img)) { if (!wait[k]) { wait[k] = 1; load(`board/work/${n}${v}.webp?v=3`).then((im) => { img[k] = im; dirty = true; ask(); }); } return; } if (!img[k]) return;
      const [w, h, up] = WORK[n].map((c) => c * U * s), [sx, sy0] = pt(x, y), sy = sy0 - z * SZ * U, c = pre(k, Math.max(w, h)); q.save(); q.transform(1, (1 - e) * m, 0, e, 0, (1 - e) * (sy0 - m * sx)); q.drawImage(c, sx - w / 2, sy - up - h / 2, w, h); q.restore();
    }
    const jobOf = (i) => { // 그 칸의 공사 { all, on } · 홍보
      if (!view || view.phase === "end" || !view.own || !view.own[i] || !CM.economy.clubs) return null; const C = CM.economy.clubs, o = view.own[i], d = (view.digs || []).find((v) => v.t === i && o.o === v.o && o.lv === v.lv), a = (view.ads || []).find((v) => v.t === i && o.o === v.o && v.until > view.round);
      return d || a ? { dig: d && { all: C.dig[d.to], on: C.dig[d.to] - (d.until - view.round) }, ad: a && { all: C.ad.rounds, on: a.until - view.round } } : null;
    };
    const axis = (t) => (Math.abs(t.d[0]) > .5 ? ["-x", SY] : ["-y", -SY]);
    const risen = (i) => { if (rose[i] == null) rose[i] = performance.now(); const u = calm() ? 1 : Math.min(1, (performance.now() - rose[i]) / 520); if (u < 1) ask(); return 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); };
    function fence(q, t) { const j = jobOf(t.i); if (!j) { delete rose[t.i]; delete lamps[t.i]; return; } const e = risen(t.i), [v, m] = axis(t); if (!hotAt(t.i) && !olyAt(t.i)) work(q, j.dig ? "fence" : "board", v, ...at(t, 0, DEEP / 2 - .05), { m, e }); }
    // 켜진 불: 전구는 그대로 두고 빛만 번짐(사용자 2027-01-01 「불 들어왔을 때 눈에 잘 보이게 … 빛나는 것처럼」). 새로 켜지는 순간에는 한 번 번쩍. 여럿이 함께 켜지면 LAMP.gap 씩 차례로
    const LAMP = { gap: 230, pop: 620 }, lamps = {}; let lampTop = []; // lampTop: 막 켜진 불은 그 칸에 선 말에 가리지 않게 말 위에 한 번 더
    function litOf(i, k, lit, pop) { // 켜진 뒤 지난 시간(ms). 처음 그릴 때 이미 켜진 것은 번쩍이지 않음
      const L = lamps[i] || (lamps[i] = { at: [], seen: 0 }), t = performance.now(); if (k === 0) L.wait = 0; if (!lit) { L.at[k] = null; L.seen |= 1 << k; return 0; }
      if (L.at[k] == null) L.at[k] = pop && (L.seen >> k) & 1 ? t + LAMP.gap * L.wait++ : t - 9999; L.seen |= 1 << k; return t - L.at[k];
    }
    function lampGlow(q, x, y0, up, s, w, age, pw) {
      if (age < 0) return ask(); const y = y0 - up, still = calm(), b = still ? .9 : .8 + .2 * Math.sin(w), p = still || age > LAMP.pop ? 0 : 1 - age / LAMP.pop, r = U * .27 * s * (1 + p * .9); q.save();
      q.globalCompositeOperation = "source-over"; const ring = (rad, c, al) => { const g = q.createRadialGradient(x, y, 0, x, y, rad); c.forEach(([o, v]) => g.addColorStop(o, v)); q.globalAlpha = al; q.fillStyle = g; q.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
      ring(r, [[0, "#ffb52eee"], [.4, "#ff9416a8"], [1, "#ff860000"]], b * pw); q.globalCompositeOperation = "lighter"; ring(r * .7, [[0, "#ffd05acc"], [1, "#ff9a0000"]], b * pw); ring(U * .085 * s * (1 + p), [[0, "#ffffff"], [.5, "#fff3c0ee"], [1, "#ffd76000"]], b);
      if (p) { q.globalAlpha = p; q.strokeStyle = "#fff6d2"; q.lineWidth = Math.max(1, U * .022); q.beginPath(); for (let a = 0; a < 8; a++) { const A = a * Math.PI / 4, r1 = U * (.14 + .2 * (1 - p)), r2 = r1 + U * (a % 2 ? .07 : .15) * p; q.moveTo(x + Math.cos(A) * r1, y + Math.sin(A) * r1); q.lineTo(x + Math.cos(A) * r2, y + Math.sin(A) * r2); } q.stroke(); ask(); }
      q.restore();
    }
    function works(q, now) {
      lampTop = [];
      T.forEach((t) => { const j = jobOf(t.i); if (!j) return; const e = risen(t.i), [v, m] = axis(t);
        const row = (aw, z, { all, on }, n) => { const s = all > 3 ? 1.05 : 1.3, gap = Math.min(.28, .76 / (all - 1 || 1)); if (n) work(q, n, v, ...at(t, 0, aw), { m, e });
          if (e > .9) for (let k = 0; k < all; k++) { const c = at(t, (k - (all - 1) / 2) * gap * (t.d[0] + t.d[1] < 0 ? -1 : 1), aw), lit = k < on, a = litOf(t.i, k, lit, n ? 1 : 0); work(q, "lamp", lit && a >= 0 ? "-on" : "-off", ...c, { z, s });
            if (lit) { const on = () => lampGlow(q, ...pt(...c), (z + .07) * SZ * U, s, now / 520 - k * .9, a, n ? 1 : .6); on(); if (n && a < 1200) lampTop.push(() => { work(q, "lamp", a >= 0 ? "-on" : "-off", ...c, { z, s }); on(); }); } } };
        if (j.dig) { const s = .9, c = at(t, 0, .34), [x, y] = pt(...c); q.fillStyle = "#0a1c3a4d"; q.beginPath(); q.ellipse(x + U * .03, y, U * .26 * s * e, U * .12 * s * e, 0, 0, 7); q.fill(); work(q, "robot", calm() || Math.sin(now / 260) < 0 ? "-0" : "-1", ...c, { s, e }); row(-.09, .16, j.dig, "rail"); }
        if (j.ad) row(-.05 - DEEP / 2, 0, j.ad); }); // 홍보의 등은 칸 앞 테두리 위: 건물 · 이름과 겹치지 않음
    }
    // 컬러 독점: 같은 색 도시를 판 바깥쪽에서 한 줄로 이음(가운데로 빛이 지나감)
    let GROUP; CM.maps.on(() => { GROUP = {}; T.forEach((t) => { const p = place(t.i); if (p.type === "city") (GROUP[p.group] = GROUP[p.group] || []).push(t); }); });
    function links(q, now) {
      if (!view || !view.own) return; for (const g in GROUP) {
        const a = GROUP[g]; if (!G.monopoly(view, a[0].i)) continue; const off = (t) => pt(t.c[0] + t.o[0] * (DEEP / 2 + .1), t.c[1] + t.o[1] * (DEEP / 2 + .1)), A0 = off(a[0]), A1 = off(a[a.length - 1]), col = P.GROUPS[g].color; q.save(); q.lineCap = "round";
        [["#fff", .2], ["#e8b93c", .15], [col, .09]].forEach(([c, w]) => { q.strokeStyle = c; q.lineWidth = Math.max(1.5, U * w); q.beginPath(); q.moveTo(...A0); q.lineTo(...A1); q.stroke(); });
        if (!still) { const u = (now / 1700) % 1, x = A0[0] + (A1[0] - A0[0]) * u, y = A0[1] + (A1[1] - A0[1]) * u; beam(q, x, y, U * .3, Math.sin(u * Math.PI)); } q.restore();
      }
    }
    // 독점까지 한 칸: 한 사람이 같은 색 도시를 한 칸만 남겼고 그 칸이 아직 비어 있으면, 바닥 가운데의 옅은 빛이 숨 쉼. 땅의 색은 덮지 않음(사용자 2026-12-28 「땅의 색을 알아야 컬러 독점을 노리지」)
    function lure(q, now) {
      if (!view || !view.own || view.phase === "end") return; for (const g in GROUP) {
        const free = GROUP[g].filter((t) => !view.own[t.i]); if (free.length !== 1) continue; const who = new Set(GROUP[g].filter((t) => view.own[t.i]).map((t) => view.own[t.i].o)); if (who.size !== 1) continue;
        const t = free[0], a = calm() ? .6 : .5 + .5 * Math.sin(now / 620); plane(q, t, 0, BAND / 2, (q) => { const w = (t.w - .07) * 50, h = (DEEP - .07 - BAND) * 50; q.beginPath(); q.rect(-w, -h, w * 2, h * 2); q.clip(); q.scale(1, h / w); const gr = q.createRadialGradient(0, 0, 0, 0, 0, w * 1.25); gr.addColorStop(0, "#fffdf0"); gr.addColorStop(.35, "#fff6cfcc"); gr.addColorStop(1, "#ffe9a000"); q.globalAlpha = .25 + .65 * a; q.fillStyle = gr; q.fillRect(-w, -w, w * 2, w * 2); });
      }
    }
    // 인기 여행지가 바뀔 때: hotHold(옛 도시) 로 옛 불길을 붙여 둔 채 발표 → hot() 에서 옛 불길이 연기로 꺼지고, 가운데의 불꽃이 새 도시로 날아가 테두리에 옮겨붙음
    const hotHold = (from) => { hotHeld = from.slice(); ask(); };
    async function hot(from, to) {
      from.forEach((i) => delete lit[i]); hotHeld = []; const [mx, my] = pt(0, 0);
      await Promise.all(to.map(async (i, n) => {
        const [x, y] = pt(...T[i].c); await tween(1 + n * 130, () => {});
        push(560 / speed, (q, u) => { const e = ease(u); for (let k = 7; k >= 0; k--) { const v = Math.max(0, e - k * .03); beam(q, mx + (x - mx) * v, my + (y - my) * v - Math.sin(v * Math.PI) * U * 1.5, U * (.62 - k * .05), (1 - k / 8) * .9, ["#ff9a3ccc", "#ff5a1f00"]); } q.globalAlpha = 1; });
        await tween(560, () => {}); lit[i] = performance.now(); if (hotHeld) hotHeld.push(i); burst(x, y, "#ff9a3c", 12); ask();
      }));
      await tween(420, () => {}); hotHeld = null; ask();
    }
    const CHARS = Object.keys(CM.characters.CHARS);
    // 내 말 머리 위에 늘 떠 있는 「나」(사용자 2026-12-27 「내가 빨간말인지 파란말인지 분간이 쉽게ㅜ안됨」). 내 차례면 금테 + 빛. 현황판의 「나」(plate.css .hp__me)와 같은 모양
    function badge(q, x, y, r, col, on, now) {
      q.save(); if (on) { const a = still ? .7 : .55 + .3 * Math.sin(now / 300), gl = q.createRadialGradient(x, y, r * .6, x, y, r * 2.2); gl.addColorStop(0, "rgba(255,232,140," + a + ")"); gl.addColorStop(1, "rgba(255,212,90,0)"); q.fillStyle = gl; q.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); }
      const disc = (k, f) => { q.fillStyle = f; q.beginPath(); q.arc(x, y, r * k, 0, 7); q.fill(); }; disc(1.2, "#0b1a36"); disc(1.08, on ? "#ffd25a" : "#fff"); disc(.88, col);
      q.font = font(r * 1.3, 700); q.textAlign = "center"; q.textBaseline = "alphabetic"; q.fillStyle = "#fff"; const m = q.measureText("나"); q.fillText("나", x + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); q.restore();
    }
    // 지금 차례인 말 위의 표시: 그 사람 색 보석이 금테를 두르고 천천히 돎(납작한 세모 화살표를 다시 넣지 말 것 — 사용자 「화살표가 조잡하다」 2026-12-26). r = 반너비
    function gem(q, x, y, r, col, now) {
      const N = 6, a0 = still ? .3 : now / 900, up = -r * 1.05, dn = r * 1.75, ry = r * .34, P0 = (i) => { const a = a0 + i * Math.PI * 2 / N; return [x + Math.cos(a) * r, y + Math.sin(a) * ry, a]; };
      q.save(); q.lineJoin = "round"; const gl = q.createRadialGradient(x, y + r * .3, 0, x, y + r * .3, r * 2.6); gl.addColorStop(0, "#fff3c0b3"); gl.addColorStop(1, "#ffd45a00"); q.fillStyle = gl; q.fillRect(x - r * 3, y - r * 3, r * 6, r * 6.6);
      q.fillStyle = q.strokeStyle = "#0b1a36"; q.lineWidth = r * .34; q.beginPath(); q.moveTo(x, y + up); q.lineTo(x + r, y); q.lineTo(x, y + dn); q.lineTo(x - r, y); q.closePath(); q.fill(); q.stroke();
      for (let i = 0; i < N; i++) { const A1 = P0(i), B1 = P0(i + 1), m = (A1[2] + B1[2]) / 2; if (Math.sin(m) <= -.02) continue; const l = .5 - .5 * Math.cos(m - .5); // 앞을 보는 면만, 빛은 왼쪽 위
        [[up, .3 + .6 * l, 0], [dn, .5 * l, .42 * (1 - l)]].forEach(([z, w, d]) => { q.fillStyle = q.strokeStyle = w >= d ? mix(col, "#ffffff", w) : mix(col, "#0b1a36", d); q.lineWidth = .6; q.beginPath(); q.moveTo(A1[0], A1[1]); q.lineTo(B1[0], B1[1]); q.lineTo(x, y + z); q.closePath(); q.fill(); q.stroke(); }); }
      const gd = q.createLinearGradient(x - r, 0, x + r, 0); gd.addColorStop(0, "#fff2bd"); gd.addColorStop(.45, "#ffd25a"); gd.addColorStop(1, "#a8701a"); q.strokeStyle = gd; q.lineWidth = r * .24; q.lineCap = "round"; q.beginPath(); q.ellipse(x, y, r * 1.04, ry, 0, 0, Math.PI); q.stroke();
      q.fillStyle = "#fff"; q.globalAlpha = .9; q.beginPath(); q.ellipse(x - r * .34, y - r * .36, r * .13, r * .24, .6, 0, 7); q.fill(); q.restore();
    }
    function drawToken(q, k, now) {
      const v = tokens[k]; if (!v || v.hide || (view && view.players[k] && view.players[k].veil)) return; const [px, py] = pt(v.x, v.y), cur = view && view.turn === k && view.phase !== "end", ch = (view && view.players[k] && view.players[k].char) || CHARS[k], sc = snug(v) * (v.s == null ? 1 : v.s), span = (A.PAWN_SPAN[ch] || 1.4) * sc, R = span * U, br = U * .29 * sc, c = A.SEATS[k].color, my = k === me; // 크기는 assets.js PAWN_SPAN: 1.6 너무 큼 · 1.1 너무 작음 · 1.28 「조금 더 크게하자」(사용자 2026-12-27) → 1.48 → 「30프로 더 크게」(2026-12-31) → 1.92. 몸만 키우고 발밑 고리는 칸 안에 그대로
      // 자리 색 고리는 판에 그려 넣은 것처럼 바닥 기울기(SY)대로 눕고, 뛰어도 바닥에 남음. 두꺼운 받침 · 따로 놀던 납작한 원은 다시 넣지 말 것(사용자 「배경이랑 … 따로 노는게 아니고」 2026-12-26)
      const z = v.z || 0, far = 1 / (1 + z * .55), al = v.alpha == null ? 1 : v.alpha, disc = (k) => { q.beginPath(); q.ellipse(px, py, br * k, br * k * SY, 0, 0, 7); };
      // 서 있는 동안 퍼지는 고리와 그림자는 그 칸 바닥 안에서만(옆 칸 · 이름 띠로 넘지 않음)
      const inside = () => { const t = v.at != null && !v.moving && T[v.at]; if (!t) return; const a = t.w / 2 - .035, b = DEEP / 2 - .035, lo = t.corner ? -b : -b + BAND; q.beginPath(); [[-a, lo], [a, lo], [a, b], [-a, b]].forEach((c, n) => { const p = pt(...at(t, ...c)); n ? q.lineTo(...p) : q.moveTo(...p); }); q.closePath(); q.clip(); };
      if (cur && !v.on) { const u = (amb / 1300) % 1; q.save(); inside(); q.translate(px, py); q.scale(1, SY); q.strokeStyle = c; q.globalAlpha = (1 - u) * al; q.lineWidth = U * .05; q.beginPath(); q.arc(0, 0, br * (1.05 + u * .75), 0, 7); q.stroke(); q.restore(); }
      if (!v.on) { q.save(); q.globalAlpha = al * far; disc(1.02); q.fillStyle = mix(c, "#ffffff", .12); q.globalAlpha = al * far * (my ? .85 : .5); q.fill(); q.globalAlpha = al * far; q.lineWidth = U * (my ? .1 : .08) * sc; q.strokeStyle = "rgba(12,26,52,.35)"; q.translate(0, U * .018); q.stroke(); q.translate(0, -U * .018); q.strokeStyle = c; q.stroke(); disc(1.12); q.lineWidth = Math.max(1, U * (my ? .045 : .024)); q.strokeStyle = my ? "#fff" : "rgba(255,255,255,.9)"; q.stroke(); q.restore(); } // 버스 지붕에 탄 동안은 발밑 고리를 안 그림
      // 추격전(economy.js chase)의 1등: 맨 바깥 흰 선 자리에 은빛 테를 이어서 두름. 자리 색 고리에 바로 붙고 칸 안에 들어감 — 끊어진 점선 고리를 따로 두르지 말 것(사용자 2026-12-31 「1등 표시 테두리 애매하다」)
      if (view && view.phase !== "end" && view.players[k] && CM.engine.hunted(view, k)) {
        const r = br * 1.17, w = Math.max(2, U * .068 * sc), a = still ? -2.2 : amb / 1500, g = q.createLinearGradient(-r, -r, r, r); [[0, "#ffffff"], [.34, "#c3d2ea"], [.55, "#8fa5c8"], [.78, "#dbe6f7"], [1, "#ffffff"]].forEach((x) => g.addColorStop(...x));
        const ring = (from, to, lw, st) => { q.beginPath(); q.arc(0, 0, r, from, to); q.lineWidth = lw; q.strokeStyle = st; q.stroke(); };
        q.save(); q.globalAlpha = al * far; q.translate(px, py); q.scale(1, SY); ring(0, 7, w + Math.max(1, U * .022), "#0c2047"); ring(0, 7, w, g); q.lineCap = "round"; ring(a, a + .7, w * .7, "#fff"); q.restore(); // 빛 한 줄기가 테를 따라 천천히 돎
      }
      const pk = pawnKey(ch, k, v.back); { const key = pk, im = shade(key, R), an = A.PAWN_ANCHOR[ch]; // 건물과 같은 방향으로 눕는 그림자 · 발밑이 닿는 그늘
        if (im) { q.save(); inside(); q.translate(px + z * U * .5, py + z * U * .14); q.globalAlpha = .3 * al * far; q.transform(v.flip ? -.9 : .9, 0, -.3, -.11, 0, 0); q.drawImage(im, -R * an[0], -R * an[1], R, R); q.restore(); }
        q.fillStyle = "rgba(12,26,52,.42)"; q.globalAlpha = al * far; q.beginPath(); q.ellipse(px + br * .08, py - br * .06, br * .66, br * .3, 0, 0, 7); q.fill(); q.globalAlpha = 1; }
      const ill = al === 1 && CM.plight && view && view.phase !== "end" && !v.on ? CM.plight.of(view, k) : null, T0 = calm() ? 1.3 : amb / 1000 + k * .7, lean = ill && !v.moving && CM.plight.tilt(ill, T0); if (ill) { CM.plight.back(q, k, px, py - z * SZ * U, R, ill, T0); if (ill.gull) CM.plight.gull(q, k, px, py - z * SZ * U, R, T0, -1); } // 얼음 · 잠 · 독 … 풀릴 때까지 말에 남음(js/plight.js)
      const sq = (v.sq || 0) + (lean ? lean.sq : 0), st = Math.min(.16, (v.z || 0) * .22); stand(q, pk, v.x, v.y, span, { anchor: A.PAWN_ANCHOR[ch], z: v.z || 0, sx: (v.flip ? -1 : 1) * (v.tw == null ? 1 : v.tw) * (1 - st * .5 + sq * .17), sy: 1 + st - sq * .24, alpha: v.alpha, rot: lean ? (v.flip ? -1 : 1) * lean.rot : v.rot }); if (ill) { CM.plight.front(q, k, px, py - z * SZ * U, R, ill, T0); if (ill.gull) CM.plight.gull(q, k, px, py - z * SZ * U, R, T0, 1); } // 뛸 때 살짝 길어지고 착지하면 눌림
      // 한 칸에 겹쳐 서면 머리 위 표시를 바로 뒤에 선 말의 머리 위로 올려 그 말을 가리지 않게
      const up = v.at == null || v.moving ? 0 : tokens.reduce((m, o, j) => { if (j === k || o.hide || o.moving || o.at !== v.at) return m; const [ox, oy] = pt(o.x, o.y); return Math.abs(ox - px) < U * .35 ? Math.max(m, py - oy) : m; }, 0);
      if (my) { // 모서리에 여럿이 서면 뒤에 선 말 · 건물 간판을 가리지 않게 머리 옆 바깥쪽에 작게
        if (v.alpha != null) return; const cr = v.at != null && !v.moving && T[v.at].corner, dy = z * SZ * U; if (!cr) return badge(q, px, py - up - dy - R * .8 - U * (.2 + (cur ? .05 * Math.sin(amb / 300) : 0)), U * .3, c, cur, amb);
        const mid = pt(...T[v.at].c)[0]; return badge(q, px + (px > mid + 2 ? 1 : -1) * U * .42, py - dy - R * .55, U * .22, c, cur, amb);
      }
      if (cur && !v.moving && v.alpha == null && !(v.at != null && T[v.at].corner)) gem(q, px, py - up - R * .8 - U * (.3 + .05 * Math.sin(amb / 420)), U * .19, A.SEATS[k].color, amb);
    }
    // 가운데 바다: 지나가는 구름 그림자 + 물비늘(판 그림 위에 얹는 움직임)
    const INNER = H - DEEP - .35;
    // 판 가운데 그림: art = 사용자가 만든 나침반 바다(board/center.webp, 위에서 본 정사각형 그림의 가운데 마름모를 판 바닥에 눕힘 · 나침반 N 이 화면 위쪽), 아래는 주소 ?mid= 로만 보는 시안. map = 판 그림의 세계지도 그대로, compass = 깊은 바다 + 금빛 나침반, emblem = 남색 판 + 금빛 로고, calm = 지도를 가라앉힘
    let midKind = "art"; try { midKind = new URLSearchParams(location.search).get("mid") || localStorage.getItem("cm.mid") || "art"; } catch (e) {}
    function middle(q) {
      if (midKind === "map") return; const R = (H - DEEP - .12) * Math.SQRT2, dia = (r) => { q.beginPath(); q.moveTo(-r, 0); q.lineTo(0, -r); q.lineTo(r, 0); q.lineTo(0, r); q.closePath(); };
      q.save(); q.transform(U, 0, 0, SY * U, cx, cy); // 판 바닥 평면(가로세로는 화면 방향 그대로)
      if (midKind === "art" && port() && skin().floor) { dia(R + .06); q.restore(); q.save(); q.clip(); tray(q); q.restore(); return; } // 가운데 바닥이 틀 그림 안에 있는 맵
      if (midKind === "art" && port()) { dia(R); q.restore(); q.save(); q.clip(); water(q); q.transform(U, 0, 0, SY * U, cx, cy); // 판 안쪽도 바깥과 이어진 같은 바다(등대 · 방파제 · 어선은 뺌)
        q.beginPath(); q.moveTo(-R, 0); q.lineTo(0, -R); q.lineTo(R, 0); q.shadowColor = 'rgba(4,40,66,.6)'; q.shadowBlur = .5 * U * dpr; q.shadowOffsetX = .1 * U * dpr; q.shadowOffsetY = .2 * U * dpr; q.strokeStyle = '#1b4a66'; q.lineWidth = .12; q.stroke(); q.restore();
        q.save(); q.transform(U, 0, 0, SY * U, cx, cy); q.strokeStyle = 'rgba(217,177,90,.75)'; q.lineWidth = .04; q.lineJoin = 'round'; dia(R - .02); q.stroke(); q.restore(); return; }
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
    // 지나가는 구름 그림자: 바다 · 칸 · 건물 · 말 위를 한꺼번에 지나가 모두 같은 하늘 아래 있게 보임
    function clouds(q, now) {
      if (calm() || skin().floor) return; const e = H + .12; q.save(); q.beginPath(); [[-e, -e], [e, -e], [e, e], [-e, e]].forEach(([x, y], i) => { const p = pt(x, y); i ? q.lineTo(...p) : q.moveTo(...p); }); q.closePath(); q.clip();
      for (let i = 0; i < 3; i++) { const u = ((now / 52000 + i / 3) % 1) * 3 - 1.5, x = cx + u * H * U * 1.25, y = cy + (seeded(i, 5) - .5) * H * U * 1.1 + u * H * U * .22, R = U * (2.3 + i * .5); [[0, 0, 1], [.75, .18, .75], [-.7, .14, .7]].forEach(([dx, dy, k]) => { const r = R * k, X = x + dx * R, Y = (y + dy * R) / .5, gr = q.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, "rgba(14,44,92,.2)"); gr.addColorStop(.55, "rgba(14,44,92,.13)"); gr.addColorStop(1, "rgba(14,44,92,0)"); q.save(); q.scale(1, .5); q.fillStyle = gr; q.fillRect(X - r, Y - r, r * 2, r * 2); q.restore(); }); }
      q.restore();
    }
    // 바다에 놓인 물건(카드 더미 · 시계) 둘레의 잔물결: 가장자리에 닿는 흰 물거품 + 천천히 번지는 고리
    function ripple(q, x, y, rx, now, turn = 0) {
      if (skin().floor) return; // 물이 아닌 바닥
      q.save(); q.translate(x, y); q.scale(1, SY); if (turn) q.rotate(turn); const box = (r) => { q.beginPath(); if (turn) q.roundRect(-r, -r * .74, r * 2, r * 1.48, r * .2); else q.arc(0, 0, r, 0, 7); }; q.strokeStyle = "#fff";
      q.globalAlpha = .5 + .12 * Math.sin(now / 900); q.lineWidth = U * .045; box(rx * (1.02 + .012 * Math.sin(now / 900))); q.stroke();
      if (!still) for (let k = 0; k < 2; k++) { const u = (now / 4200 + k / 2) % 1; q.globalAlpha = .42 * (1 - u) * Math.min(1, u * 6); q.lineWidth = U * .03 * (1 - u * .5); box(rx * (1.03 + u * .24)); q.stroke(); }
      q.restore();
    }
    function sea(q, now) {
      if (calm() || skin().floor) return; q.save(); q.beginPath(); [[-INNER, -INNER], [INNER, -INNER], [INNER, INNER], [-INNER, INNER]].forEach(([x, y], i) => { const p = pt(x, y); i ? q.lineTo(...p) : q.moveTo(...p); }); q.closePath(); q.clip();
      q.fillStyle = "#fff"; for (let i = 0; i < 54; i++) { const tw = Math.sin(now / 620 + i * 2.4); if (tw < .15) continue; const [x, y] = pt((seeded(i, 1) - .5) * INNER * 1.9 + Math.sin(now / 5000 + i) * .08, (seeded(i, 2) - .5) * INNER * 1.9), w = U * (.07 + seeded(i, 3) * .1) * tw; q.globalAlpha = (tw - .15) * .75; q.beginPath(); q.ellipse(x, y, w, Math.max(.6, U * .012), 0, 0, 7); q.fill(); }
      q.restore(); q.globalAlpha = 1;
    }
    // 도착한 칸: 바닥이 눌렸다가 올라오며 금빛 테두리가 번짐
    /* 말이 밟으면 그 칸이 반응함: 건물 · 나무가 출렁이고 그 땅의 것(잔디 · 꽃잎 · 물방울 · 모래 · 눈)이 튐 */
    const nudge = {}, GROUND = { start: "petal", kyoto: "petal", osaka: "petal", tokyo: "petal", amsterdam: "petal", resort: "water", uyuni: "water", lofoten: "water", sydney: "water", singapore: "water", santorini: "water", lucerne: "water", shanghai: "water", dubai: "sand", "grand-canyon": "sand", athens: "sand", jungfrau: "snow" };
    const SPRAY = { grass: ["#7fb63a", "#5a9427", "#a8d35c"], petal: ["#ffc4d8", "#ff9fc0", "#fff0f5"], water: ["#dff6ff", "#9fdcf5", "#ffffff"], sand: ["#e9c98e", "#d8ae6a", "#f6e3ba"], snow: ["#ffffff", "#e6f2fb", "#cfe4f5"] };
    const sway = (i, now) => { const n = nudge[i]; if (!n) return 0; const u = (now - n.t0) / 620; if (u >= 1) { delete nudge[i]; return 0; } return u < 0 ? 0 : n.p * Math.sin(u * 15) * (1 - u) * (1 - u); };
    function step(i, x, y, big) {
      if (still) return; const t = T[i], o = view && view.own[i]; nudge[i] = { t0: performance.now(), p: big ? .11 : .05 }; const kind = o && !shown(t) ? "grass" : shown(t) ? GROUND[t.id] || "grass" : null; if (!kind || gfx === "low") return;
      const cs = SPRAY[kind], wet = kind === "water", n = big ? 14 : 5;
      for (let k = 0; k < n; k++) { const a = Math.random() * 7, d = U * (.2 + Math.random() * (big ? .45 : .22)), h = U * (.18 + Math.random() * (big ? .5 : .22)), c = cs[k % 3], w = U * (.025 + Math.random() * .03), spin = Math.random() * 7;
        push(kind === "petal" ? 900 : 520, (q, u) => { q.save(); q.globalAlpha = 1 - u * u; q.fillStyle = c; q.translate(x + Math.cos(a) * d * u, y + Math.sin(a) * d * u * SY - Math.sin(u * Math.PI * .92) * h); q.rotate(spin + u * 5); q.beginPath(); if (wet || kind === "snow") q.arc(0, 0, w * .8, 0, 7); else q.ellipse(0, 0, w * 1.5, w * .6, 0, 0, 7); q.fill(); q.restore(); }); }
      if (wet) push(700, (q, u) => { q.save(); q.translate(x, y); q.scale(1, SY); q.globalAlpha = (1 - u) * .8; q.strokeStyle = "#fff"; q.lineWidth = U * .03; q.beginPath(); q.arc(0, 0, U * (.25 + .4 * u), 0, 7); q.stroke(); q.restore(); });
    }
    function press(i) { if (still) return; pressed[i] = performance.now(); ask(); }
    const pressed = {};
    function drawPress(q, t, now) {
      const u = (now - pressed[t.i]) / 620; if (u >= 1) return void delete pressed[t.i]; if (u < 0) return;
      const d = U * .13 * (u < .16 ? u / .16 : Math.pow(1 - (u - .16) / .84, 2) * Math.cos((u - .16) * 7)), al = Math.sin(Math.min(1, u * 1.15) * Math.PI);
      // 테두리는 칸 크기 그대로 켜졌다 사그라듦(줄어들거나 밖으로 번지면 칸과 어긋나거나 옆 칸을 덮음 — 사용자 「칸에서 벗어나면 안되지」)
      q.save(); shape(q, t); q.save(); q.clip(); q.fillStyle = "#16304f"; q.fill(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(base, 0, Math.round(d * dpr)); q.restore(); q.globalAlpha = al * .5; q.fillStyle = "#ffe27a"; q.fill();
      q.restore(); edge(q, t, "#ffcf33", 1 - u * u);
    }
    // 미니어처가 놓일 자리(화면 px): 받침 가운데 x · y, 그림 한 변 s, 판에 놓이는 그 그림 img. 그동안 칸은 hideMini(i) 로 비우고 hideMini(-1) 로 되돌림
    function miniBox(i) { const t = T[i], [x, y] = pt(...miniAt(t)); return { x, y, s: miniSpan(t) * U, img: img[lotKey(t)], anchor: miniAnchor(t) }; }
    function hideMini(i) { if (i < 0) delete razing[bare]; bare = i; dirty = true; ask(); }
    function fade(i, al) { tokens.forEach((v, k) => { if (view.players[k] && view.players[k].pos === i) v.alpha = al < 1 ? al : null; }); ask(); }
    /* ---------- 칸 고르기 ----------
       고를 수 없는 곳과 배경은 어둡게, 고를 수 있는 칸은 표시 없이 원래 색 그대로. 가리키거나 고른 칸만 떠오름(사용자 「지금 표시도 너무 조잡하다」 2026-12-26 — 칸마다 테두리 · 노란 막 · 화살표를 다시 넣지 말 것). 그동안 인기 여행지 불길 · 독점 테두리는 쉼
       pick(칸들, { sel: 떠 있을 칸들, keep: 고를 수는 없지만 밝게 둘 칸들, from: 길이 시작되는 칸, jet: 비행기 길인지, stop: 버스면 칸마다 요금 글(점선 대신 표지판), aim: 마우스로 가리킬 때, see: 상대가 고르는 모습 보기 }) */
    let solo = null, held = null, opt = {}, veil = 0, veilAt = 0, way = null; const lifts = {};
    const rise0 = (i) => (i != null && lifts[i] ? U * .24 * lifts[i] : 0), stamp = (im, h) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(im, 0, -Math.round(h * dpr)); g.restore(); };
    function choosing(now) {
      const dt = Math.min(60, now - veilAt || 16); veilAt = now; if (solo && !picks) held = solo; if (picks) held = new Set([...picks, ...(opt.keep || [])]); if (!held) return null; const picking = picks || solo;
      veil = still ? (picking ? 1 : 0) : Math.max(0, Math.min(1, veil + (picking ? dt : -dt) / 220));
      const up = new Set(picks ? opt.sel || [] : []); if (picks && !opt.see && picks.includes(hover)) up.add(hover); // see: 상대가 고르는 것을 보기만
      let go = veil > 0 && veil < 1; new Set([...up, ...Object.keys(lifts).map(Number)]).forEach((i) => { const to = up.has(i) ? 1 : 0, v = lifts[i] || 0, n = still ? to : v + (to - v) * (1 - Math.exp(-dt / 70)); if (Math.abs(to - n) < .01) { if (to) lifts[i] = 1; else delete lifts[i]; } else { lifts[i] = n; go = true; } });
      if (go) keep = true; if (!veil && !picking && !Object.keys(lifts).length) held = way = null; return held;
    }
    let keep = false; // 바닥은 그대로 두고 다음 장면만 바로 이어 그림
    function spotlight(q, now, minis, on) {
      const raw = (t) => lifts[t.i] || 0; minis.filter((t) => !on.has(t.i)).forEach((t) => drawMini(q, t, now)); stamp(tags, 0);
      q.save(); q.globalAlpha = .52 * veil; q.fillStyle = CM.maps.now === "horror" ? "#05090b" : "#071430"; const hole = new Path2D(); hole.rect(-9, -9, W + 18, HH + 18); on.forEach((i) => fit(hole, T[i], .01)); q.fill(hole, "evenodd"); q.restore();
      const flat = minis.filter((t) => on.has(t.i) && !raw(t)), high = minis.filter((t) => on.has(t.i) && raw(t)); flat.forEach((t) => drawMini(q, t, now));
      q.save(); const names = new Path2D(); flat.forEach((t) => fit(names, t)); q.clip(names); stamp(tags, 0); q.restore();
      high.forEach((t) => { // 떠오른 칸: 아래 그림자 · 빛 → 옆면 → 윗면(바닥 그림을 그대로 올림)
        const u = raw(t), h = rise0(t.i); q.save(); shape(q, t, .05); q.fillStyle = "#050f22"; q.globalAlpha = .55 * u; q.fill(); q.globalAlpha = u; q.shadowColor = "#ffd976"; q.shadowBlur = U * .55 * dpr; q.fillStyle = "#cdb98c"; shape(q, t); q.fill(); q.shadowBlur = 0; q.globalAlpha = 1;
        for (let y = 0; y < h; y++) { q.save(); q.translate(0, -y); shape(q, t); q.fillStyle = y > h - 2 ? "#fff3cf" : "#bda677"; q.fill(); q.restore(); }
        q.save(); q.translate(0, -h); shape(q, t); q.clip(); stamp(base, h); stamp(tags, h); q.fillStyle = "#fff"; q.globalAlpha = .1 * u; q.fill(); q.restore(); q.translate(0, -h); edge(q, t, "#ffd976", u); q.restore();
      });
      high.forEach((t) => { q.save(); q.translate(0, -rise0(t.i)); drawMini(q, t, now); q.restore(); });
      const to = picks && opt.from != null && (opt.sel || [])[0]; if (opt.stop) { const at = !opt.see && picks && picks.includes(hover) ? hover : to; post = picks && at != null && at !== false ? at : null; } else if (to != null && to !== false && to !== opt.from) trace(q, now, opt.from, to);
    }
    // 마을버스(용원): 점선 길 대신, 떠오른 칸에 정류장 표지판이 서고 거기까지의 요금이 보임(사용자 「점선 뜨는거 말고 다른 방식으로」 2027-01-02). 화면에서는 늘 같은 크기, 위쪽 줄에서는 안으로 밀어 넣음
    let pole = null, post = null; // post = 표지판이 설 칸
    function busStop(q, t, fare, now) {
      if (!pole || pole.i !== t.i) pole = { i: t.i, t0: now }; const u = still ? 1 : Math.min(1, (now - pole.t0) / 260); if (u < 1) keep = true; const g2 = u < 1 ? 1 + .22 * Math.sin(u * Math.PI) - (1 - u) ** 3 : 1, z = cv.getBoundingClientRect().width / W || 1, F = Math.max(15, innerHeight * .046) / z, [x, y0] = pt(...t.c), y = y0 - rise0(t.i);
      const im = CM.plight && CM.plight.pic("bus-stop"), fs = F * (im ? .92 : 1); if (!im) keep = true; q.save(); q.font = `700 ${fs}px ${getComputedStyle(document.body).fontFamily}`; const w = im ? Math.max(F * 3.6, q.measureText(fare).width / .7) : Math.max(F * 3.4, q.measureText(fare).width + F * 1.2), h = im ? w : F * 3.05, r = F * .5, tall = F * 2.1, bar = innerHeight * .262 / z, side = Math.abs(x * z + cv.getBoundingClientRect().left - innerWidth / 2) > innerWidth * .2, top = side && y - h - F * .55 > bar ? Math.max(bar, y - tall - h) : Math.max(F * .4, y - tall - h), by = top + h, ox = cv.getBoundingClientRect().left / z, [lo, hi] = top * z < innerHeight * .255 ? [.29, .735] : [.01, .99], cx = Math.max(innerWidth * lo / z - ox + w / 2, Math.min(innerWidth * hi / z - ox - w / 2, x)), px = Math.max(cx - w / 2 + F * .7, Math.min(cx + w / 2 - F * .7, x)); // 맨 위에서는 현황판 사이로
      q.fillStyle = "rgba(3,10,26,.4)"; q.beginPath(); q.ellipse(x, y, F * .8, F * .38, 0, 0, 7); q.fill(); q.translate(x, y); q.scale(g2, g2); q.translate(-x, -y);
      if (im) { // 캡컷 표지판: 그림에서 받침 · 기둥 · 둥근 판을 나눠, 기둥 길이만 자리에 맞춤
        const k = w / 251, bx = Math.max(cx - w * .3, Math.min(cx + w * .3, x)), b0 = y + F * .3 - 54 * k; if (b0 > by) q.drawImage(im, 178, 440, 27, 240, bx - 13.5 * k, by - 6 * k, 27 * k, b0 - by + 12 * k); if (b0 > by - 54 * k) q.drawImage(im, 134, 698, 116, 56, bx - 58 * k, b0, 116 * k, 56 * k); q.drawImage(im, 66, 15, 251, 251, cx - w / 2, top, w, w);
        const gw = w * .34, gh = gw * .62, gx = cx - gw / 2, gy = top + w * .2; q.fillStyle = "#3f9a1c"; q.beginPath(); q.roundRect(gx, gy, gw, gh, gw * .12); q.fill(); q.fillStyle = "#fff"; for (let i = 0; i < 3; i++) q.fillRect(gx + gw * (.1 + i * .28), gy + gh * .18, gw * .22, gh * .34); for (const d of [.25, .75]) for (const [c, r0] of [["#fff", .15], ["#0b1f45", .11]]) { q.fillStyle = c; q.beginPath(); q.arc(gx + gw * d, gy + gh, gw * r0, 0, 7); q.fill(); }
        q.fillStyle = "#0b1f45"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(fare, cx, top + w * .62); return q.restore();
      }
      q.lineCap = "round"; for (const [c, k] of [["#0b1f45", .5], ["#dfe7f2", .26]]) { q.strokeStyle = c; q.lineWidth = F * k; q.beginPath(); q.moveTo(x, y); q.lineTo(px, Math.min(y, by)); q.stroke(); }
      const box = (m, c) => { q.fillStyle = c; q.beginPath(); q.roundRect(cx - w / 2 - m, top - m, w + m * 2, h + m * 2, r + m); q.fill(); }; box(F * .17, "#0b1f45"); box(0, "#fff"); q.fillStyle = "#58a51c"; q.beginPath(); q.roundRect(cx - w / 2, top, w, h * .58, [r, r, 0, 0]); q.fill();
      const bw = F * 1.75, bh = F * 1.12, bx = cx - bw / 2, b0 = top + h * .29 - bh / 2; q.fillStyle = "#fff"; q.beginPath(); q.roundRect(bx, b0, bw, bh * .84, F * .2); q.fill(); q.fillStyle = "#58a51c"; for (let i = 0; i < 3; i++) q.fillRect(bx + bw * (.1 + i * .28), b0 + bh * .16, bw * .22, bh * .3); for (const k of [.25, .75]) { q.fillStyle = "#fff"; q.beginPath(); q.arc(bx + bw * k, b0 + bh * .84, F * .25, 0, 7); q.fill(); q.fillStyle = "#0b1f45"; q.beginPath(); q.arc(bx + bw * k, b0 + bh * .84, F * .13, 0, 7); q.fill(); }
      q.fillStyle = "#0b1f45"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(fare, cx, top + h * .8); q.restore();
    }
    // 가는 길: 고른 칸까지 이어지는 점선. 비행이면 하늘로 떠올랐다 내려오는 길 + 작은 비행기
    function trace(q, now, from, to) {
      if (!way || way.to !== to || way.from !== from) way = { from, to, t0: now, r: opt.jet ? path(from, to, 1) : route(T[from].c, T[to].c, .4) }; const u = still ? 1 : Math.min(1, (now - way.t0) / 320), n = Math.max(2, Math.round(44 * ease(u))); if (u < 1) keep = true;
      const line = (z) => { q.beginPath(); for (let k = 0; k <= n; k++) { const e = way.r(k / 44), p = pt(e.x, e.y, z ? e.z : 0); k ? q.lineTo(...p) : q.moveTo(...p); } };
      q.save(); q.lineCap = "round"; if (opt.jet) { q.strokeStyle = "rgba(3,10,26,.35)"; q.lineWidth = U * .1; line(0); q.stroke(); }
      q.setLineDash([U * .16, U * .2]); q.lineDashOffset = still ? 0 : -now / 40; q.strokeStyle = "#0b1f45"; q.lineWidth = Math.max(3.4, U * .13); q.globalAlpha = .55; line(1); q.stroke(); q.globalAlpha = 1; q.strokeStyle = "#ffe9ae"; q.lineWidth = Math.max(1.8, U * .065); line(1); q.stroke(); q.restore();
      if (opt.jet && u > .5) drawJet(q, { r: way.r, u: way.r.legs ? .3 : .5, s: 1.2 * Math.min(1, (u - .5) * 4), a: 1 });
    }

    /* ---------- 비행기 ----------
       바닥의 길(살짝 굽음)과 높이를 따로 두고 그림자는 바닥에, 비행기는 그 위에. 그림은 두 장(오른쪽 아래로 가는 앞모습 plane · 오른쪽 위로 가는 뒷모습 plane-back), 왼쪽은 뒤집음.
       바탕 그림의 기수는 칸 방향(약 30도)이라 가는 쪽과의 차이만 조금 돌림 — 크게 돌리면 눕거나 거꾸로 보임 */
    const NOSE = Math.atan(SY);
    function route(a, b, k = 1) {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, side = nx * (a[0] + b[0]) + ny * (a[1] + b[1]) > .01 ? -1 : 1, bend = Math.min(1.3, L * .12) * side * k, top = Math.min(2.7, 1 + L * .16) * k;
      return (u) => { const s = Math.sin(u * Math.PI), v = Math.max(0, Math.min(1, (u - .06) / .88)); return { x: a[0] + dx * u + nx * bend * s, y: a[1] + dy * u + ny * bend * s, z: top * Math.pow(Math.sin(v * Math.PI), 1.25), f: Math.sin(v * Math.PI) }; };
    }
    // START 를 거쳐 가는 길: u = .5 에서 START 바로 위를 지남. 앞뒤 두 길로 나눠 기수 방향을 정함(legs)
    function over(a, m, b) {
      const c = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2], f = (u) => { const w = 1 - u, v = Math.max(0, Math.min(1, (u - .05) / .9)), s = Math.sin(v * Math.PI); return { x: w * w * a[0] + 2 * w * u * c[0] + u * u * b[0], y: w * w * a[1] + 2 * w * u * c[1] + u * u * b[1], z: 1.05 * Math.pow(s, .8), f: s }; };
      f.legs = [a, m, b]; return f;
    }
    const START = 0, passes = (from, to) => from != null && to > START && to < from, path = (from, to, k) => (passes(from, to) ? over(T[from].c, T[START].c, T[to].c) : route(T[from].c, T[to].c, k)); // 한 바퀴를 넘겨 START 를 지나는 비행인지
    // 실제로 날아가는 길: 판 둘레의 칸을 하나씩 지나감(사용자 「말이 칸들 지나가는 장면이 연출되어야」 2026-12-26). 판을 가로질러 건너뛰게 되돌리지 말 것. 모서리는 앞뒤 자리의 평균으로 둥글게 돎
    function lapWay(from, steps) {
      const L = []; for (let n = 0; n <= steps; n++) L.push(via((from + n) % T.length)); const raw = (d) => { const c = Math.max(0, Math.min(steps, d)), i = Math.min(steps - 1, Math.floor(c)), f = c - i; return [L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f]; };
      const pos = (d) => { const w = Math.min(.8, d, steps - d); let x = 0, y = 0; for (let k = -3; k <= 3; k++) { const p = raw(d + w * k / 3); x += p[0] / 7; y += p[1] / 7; } return [x, y]; }, up = (d) => ease(Math.max(0, Math.min(1, Math.min(d, steps - d) / Math.min(1.6, steps / 2))));
      const f = (u) => { const d = u * steps, [x, y] = pos(d), h = up(d); return { x, y, z: .6 * h, f: .25 * h }; };
      f.back = Math.min(.26, 3 / steps); f.aim = (u) => { const d = Math.max(.5, Math.min(steps - .5, u * steps)); return [pos(d - .5), pos(d + .5)]; }; return f;
    }
    function jetPose(j) {
      const g3 = j.r.aim ? j.r.aim(j.u) : j.r.legs, leg = g3 && (j.r.aim || j.u < .5 ? 0 : 1), o3 = (p) => ({ x: p[0], y: p[1], z: 0 }), e = j.r(j.u), p = j.r(Math.max(0, j.u - .02)), n = j.r(Math.min(1, j.u + .02)), A0 = g3 ? o3(g3[leg]) : j.r(0), B0 = g3 ? o3(g3[leg + 1]) : j.r(1), way2 = (a, b, z) => { const s = pt(a.x, a.y, a.z * z), t = pt(b.x, b.y, b.z * z); return [t[0] - s[0], t[1] - s[1]]; };
      const [wx, wy] = way2(A0, B0, 0), flip = wx < -.5, back = wy < -.5, [dx, dy] = way2(p, n, .55), an = Math.atan2(dy, flip ? -dx : dx), rot = Math.max(-.6, Math.min(.6, an - (back ? -NOSE : NOSE))); return { e, flip, back, rot, at: pt(e.x, e.y, e.z + .12) };
    }
    // 마을버스(용원): 바닥을 달리는 315번. 그림은 네 방향(assets.js 의 bus, 480 점 · 바닥 가운데 (240, 310) · 차 길이 = 가로 250점). 말은 지붕에 탐
    const CAR = { L: 1.3, W: .5, H: .56 };
    function carWay() { const [a, b] = jet.r.aim(jet.u), dx = b[0] - a[0], dy = b[1] - a[1]; return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; }
    function drawCar(q) {
      const e = jet.r(jet.u), [dx, dy] = carWay(), key = (dx - dy > 0 ? "s" : "n") + (dx + dy > 0 ? "e" : "w"), im = img["bus-" + key], [x, y] = pt(e.x, e.y, e.z); q.save(); q.globalAlpha = jet.a;
      if (im) { const s = 480 * CAR.L * K * U / 250; q.drawImage(im, x - s / 2, y - s * 310 / 480, s, s); } q.restore();
    }
    function carShade(q) { const e = jet.r(jet.u), [dx] = carWay(), hx = (dx ? CAR.L : CAR.W) / 2 + .05, hy = (dx ? CAR.W : CAR.L) / 2 + .05; q.save(); q.globalAlpha = jet.a * .34; q.fillStyle = "#081226"; q.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => q[i ? "lineTo" : "moveTo"](...pt(e.x + u * hx + .06, e.y + v * hy - .02))); q.closePath(); q.fill(); q.restore(); }
    function drawJet(q, j = jet) {
      if (j.car) return drawCar(q);
      const o = jetPose(j), s = j.s * (1 + .28 * o.e.f) * U, k = o.back && img["plane-back"] ? "plane-back" : "plane", im = img[k]; if (!im || s < 2) return;
      if (j.trail && j.u > .04) { // 지나온 길에 옅은 구름 자국 두 줄
        q.save(); q.lineCap = "round"; q.strokeStyle = "#fff"; const N = 16, back = j.r.back || .26; for (const w of [-1, 1]) for (let i = 0; i < N; i++) { const u0 = j.u - .035 - back * (i / N), u1 = u0 - back / N * 1.1; if (u1 < .05) break; const a = j.r(u0), b = j.r(u1), p = pt(a.x, a.y, a.z + .12), r = pt(b.x, b.y, b.z + .12), L = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, nx = -(r[1] - p[1]) / L * U * .2 * w, ny = (r[0] - p[0]) / L * U * .2 * w; q.globalAlpha = .75 * Math.pow(1 - i / N, 1.4) * j.trail; q.lineWidth = U * (.07 + .1 * i / N); q.beginPath(); q.moveTo(p[0] + nx, p[1] + ny); q.lineTo(r[0] + nx, r[1] + ny); q.stroke(); } q.restore();
      }
      q.save(); q.globalAlpha = j.a; q.translate(...o.at); if (o.flip) q.scale(-1, 1); const c = A.PLANE_AT[k]; q.rotate(o.rot); q.drawImage(im, -s * c[0], -s * c[1], s, s); q.restore();
    }
    function jetShade(q) { if (jet.car) return carShade(q); const o = jetPose(jet), s = jet.s * U * .9, k = o.back && img["plane-back"] ? "plane-back" : "plane", c = A.PLANE_AT[k], im = shade(k, s), [x, y] = pt(o.e.x, o.e.y); if (!im || s < 2) return; q.save(); q.globalAlpha = jet.a * (.34 - .16 * o.e.f); q.translate(x, y + U * .06); q.scale((o.flip ? -1 : 1) * (1 - .2 * o.e.f), .72 * (1 - .2 * o.e.f)); q.rotate(o.rot); q.drawImage(im, -s * c[0], -s * c[1], s, s); q.restore(); }
    const SEAT = { deck: [.16, .4], clock: [.45, .27], turn: -.72 }; // 물건 그림에서 바다에 닿는 자리(세로 치우침 · 반너비)
    // 칸 위로 떠오르는 금액: 말을 따라가며 판이 커져도 화면에서는 늘 같은 크기, 현황판 뒤로 들어가지 않게 안쪽으로 밀어 넣음
    function drawFloats(now) {
      const r = cv.getBoundingClientRect(), z = r.width / W || 1, gap = 8;
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i], u = (now - f.t0) / 1500; if (u >= 1) { floats.splice(i, 1); continue; } if (u < 0) continue;
        g.font = font(f.size / z, 800); const half = g.measureText(f.text).width * z / 2 + f.size * .13, up = ease(Math.min(1, u * 1.6)) * U0 * .7;
        let x = r.left + f.x * z, y = Math.max(f.size, r.top + f.y * z - up), lo = gap, hi = innerWidth - gap;
        f.plates.forEach((p) => { if (y + f.size * .7 < p.top || y - f.size * .7 > p.bottom) return; if (p.left + p.right < innerWidth) lo = Math.max(lo, p.right + gap); else hi = Math.min(hi, p.left - gap); });
        x = hi - lo > half * 2 ? Math.max(lo + half, Math.min(hi - half, x)) : (lo + hi) / 2; x = (x - r.left) / z; y = (y - r.top) / z;
        g.globalAlpha = u > .7 ? (1 - u) / .3 : 1; g.textAlign = "center"; g.lineJoin = "round"; g.strokeStyle = CM.maps.now === "horror" ? "#0c1517" : "#0e2650"; g.lineWidth = f.size / z * .26; /* 큰 알림과 같은 짙은 테두리 + 밝은 글자 */ g.strokeText(f.text, x, y); g.fillStyle = f.color; g.fillText(f.text, x, y); g.globalAlpha = 1;
      }
    }
    /* 쉬는 판(사용자 2026-12-28 「게임할때마다 폰이 뜨거워지는」): 4초 동안 누르지도 움직이지도 않으면 물결 · 불길 · 구름을 느린 시계(amb)로 천천히 흐르게 하고 판도 초당 8번만 그림. 누르거나 무슨 일이 생기면 바로 원래대로.
       바탕 장식은 now 대신 amb 를 씀(시계가 끊기지 않아 튀지 않음). 말 · 건물 · 주사위처럼 한 번 일어나는 움직임은 now */
    const REST = 4000, NAP = 120; let amb = 0, pace = 1, woke = performance.now(), nap = 0, resting = false;
    function rested(v) { if (v !== resting) document.body.classList.toggle("is-rest", resting = v); }
    function wake() { if (nap) ask(); else { woke = performance.now(); rested(false); } }
    ["pointerdown", "pointermove", "keydown", "wheel"].forEach((k) => addEventListener(k, wake, { passive: true, capture: true }));
    function frame(now) {
      raf = 0; if (hush) return again(); const busy = anims.size || floats.length || bits.length || keep; if (busy) { woke = now; rested(false); }
      if (!busy && !dirty && !resting && now - last < 40) return again(); const gap = Math.min(200, Math.max(0, now - last)); last = now; keep = false;
      if (!busy && now - woke > REST) rested(true); pace += ((resting ? .35 : 1) - pace) * Math.min(1, gap / 500); amb += gap * pace;
      { const k = T.map((t) => (multOf(t) ? 1 : 0)).join("") + "|" + T.map(multOf).join(); if (k !== multKey) { multKey = k; dirty = true; } } // 배수가 켜지고 꺼지는 순간 바닥 글자를 다시 찍음
      if (dirty) { drawBase(); dirty = false; }
      [...anims].forEach((a) => a(now));
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = "high";
      if (CM.piles && view) CM.piles.paint(g, { U, x: cx, y: cy, dpr }, { U: U0, x: cx0, y: cy0, w: W, h: HH }); // 판 변에 쌓인 돈 · 땅 카드(js/piles.js)
      sea(g, amb); if (view && view.phase !== "end") { const [dx, dy] = deckXY(), deck = T.some((t) => P.get(t.id).type === "chance"); /* 찬스 칸이 없는 맵에는 카드 더미도 없음 */ if (deck) ripple(g, dx, dy + DECK.size * U * SEAT.deck[0], DECK.size * U * SEAT.deck[1], amb, SEAT.turn); ripple(g, cx + CLOCK.at[0] * U, cy + CLOCK.at[1] * U + CLOCK.size * U * SEAT.clock[0], CLOCK.size * U * SEAT.clock[1], amb); if (deck) drawDeck(g); drawClock(g); }
      Object.keys(pressed).forEach((i) => drawPress(g, T[i], now));
      const minis = T.map((t) => { const [x, y] = miniAt(t); return [x - y, t]; }).sort((a, b) => a[0] - b[0]).map((e) => e[1]), on = choosing(now);
      if (!on) {
        if (focus != null) { edge(g, T[focus], "#ffcf33"); }
        lure(g, amb); links(g, amb); multGlow(g, amb); // 테두리는 모두 건물보다 먼저
        if (card) card.floor(g, now); if (ahead) ahead.floor(g, now); minis.forEach((t) => { wall(g, t); fence(g, t); drawMini(g, t, now); if (multKey[t.i] > 0 && shown(t)) strip(g, t); if (view && view.bans && view.bans.some((b) => b.t === t.i)) { const [x, y] = pt(...miniAt(t)); CM.plight.sash(g, x, y, U * 1.55, amb / 1000); } if (view && view.locks && view.own[t.i] && view.locks.some((b) => b.t === t.i && b.o === view.own[t.i].o)) { const [x, y] = pt(...miniAt(t)); CM.plight.flames(g, x, y, U * 1.5, amb / 1000 + t.i); } }); stamp(tags, 0); works(g, amb); embers(g, amb); olyFront(g, amb); if (card) card.over(g, now); // 찬스카드 연출(js/chance-show.js)
      } else spotlight(g, now, minis, on);
      if (jet) jetShade(g); if (jet && jet.ride) drawJet(g); // 말이 타고 있으면 비행기 위에 말을 그림
      tokens.map((v, k) => [v.x - v.y, k]).sort((a, b) => a[0] - b[0]).forEach((e) => { const h = rise0(tokens[e[1]].at); if (h) { g.save(); g.translate(0, -h); } drawToken(g, e[1], now); if (h) g.restore(); }); // 말은 늘 위에(찾기 쉽게)
      if (lampTop.length) { lampTop.forEach((f) => f()); lampTop = []; ask(); }
      if (!on) clouds(g, amb);
      if (diceAt) drawDice(now); if (cardAt) drawFly(g);
      if (jet && !jet.ride) drawJet(g);
      if (post != null && picks && opt.stop) busStop(g, T[post], opt.stop(post), now); else pole = post = null;
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i], u = (now - b.t0) / b.ms; if (u >= 1) { bits.splice(i, 1); continue; } if (u < 0) continue; b.draw(g, u, now); }
      if (floats.length) drawFloats(now); if (ahead && !on) { ahead.over(g, now); if (ahead.busy) keep = true; }
      if (gfx === "high" && view && !still) T.forEach((t) => { const o = view.own[t.i]; if (!o || o.lv < 4) return; const [x, y] = pt(...miniAt(t)); for (let k = 0; k < 3; k++) { const u = ((amb / 1700 + seeded(t.i, k)) % 1), a = Math.sin(u * Math.PI), sx = x + (seeded(t.i, k + 5) - .5) * U * 1.3, sy = y - U * (.5 + seeded(t.i, k + 9) * 1.2), r = U * .09 * a; g.globalAlpha = a * .9; g.fillStyle = "#fff6c8"; g.beginPath(); g.moveTo(sx, sy - r * 2); g.quadraticCurveTo(sx, sy, sx + r * 2, sy); g.quadraticCurveTo(sx, sy, sx, sy + r * 2); g.quadraticCurveTo(sx, sy, sx - r * 2, sy); g.quadraticCurveTo(sx, sy, sx, sy - r * 2); g.fill(); } g.globalAlpha = 1; });
      if (anims.size || floats.length || bits.length || dirty || keep) again(); else if (!calm()) { if (resting) nap = setTimeout(() => { nap = 0; again(); }, NAP); else again(); }
    }
    function again() { if (nap) { clearTimeout(nap); nap = 0; } if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
    function ask() { woke = performance.now(); rested(false); again(); } // 무슨 일이 생겨 다시 그려야 할 때(쉬던 판도 깨어남). 바탕 장식만 이어 그릴 때는 again
    document.addEventListener("visibilitychange", ask);
    // t: 0 → 1. 배속(speed)을 따름. 화면이 숨으면 바로 끝까지
    let rushing = false; const ends = new Set(); // rush: 화면을 눌러 넘길 때 지금 움직임을 모두 끝까지(stage.js)
    function tween(ms, f) { if (rushing) { f(1); ask(); return Promise.resolve(); } return new Promise((ok) => { if (still) ms = Math.min(ms, 120); const d = ms / speed; let t0 = null; const end = () => { anims.delete(a); ends.delete(end); clearTimeout(tm); f(1); ok(); }; const a = (now) => { if (t0 == null) t0 = now; const u = Math.min(1, (now - t0) / d); if (u >= 1) end(); else f(u); }; const tm = setTimeout(end, d + 400); anims.add(a); ends.add(end); ask(); }); }
    function rush(v) { rushing = v; if (v) [...ends].forEach((f) => f()); }

    /* ---------- 말 ---------- */
    // 말이 서는 자리 [칸 방향, 안쪽 방향]. 발밑 고리(반지름 약 .34 × 크기)가 칸 폭 안에 들고 이름 띠도 밟지 않아야 함(사용자 「칸에서 벗어나면 안되지」 2026-12-26). 칸이 좁고 길어서 둘은 앞뒤로, 셋은 엇갈려, 넷은 2x2. SIZE = 그때의 말 크기
    const SPOT = { 1: [[0, .3]], 2: [[0, -.02], [0, .6]], 3: [[-.2, -.06], [.2, .28], [-.2, .62]], 4: [[-.23, .02], [.23, .02], [-.23, .52], [.23, .52]] }, SIZE = [1, 1, .84, .74, .66];
    // 모서리(화면 방향, 단위 U): 혼자면 한가운데, 다른 말이 오면 같은 간격으로 나눠 섬(사용자 「혼자 있을때는 가운데 … 다른 말이 오면 적절하게 서로 위치 맞춰야」 2026-12-26). 간판이 뒤쪽 높은 곳에 있어 살짝 앞에 서고, 여럿이면 칸을 판의 기울기대로 네 등분한 자리의 한가운데(사용자 「2x2 … 아래 배경판이랑 어울리게 서야지」). Q = 칸 가운데에서 그 자리까지
    const Q = .4, QX = Q * 2 * K, QY = Q * 2 * K * SY, CORNER = { 1: [[0, .2]], 2: [[-QX, .08], [QX, .08]], 3: [[-QX, .08], [QX, .08], [0, QY + .08]], 4: [[0, .1 - QY], [-QX, .1], [QX, .1], [0, QY + .1]] }, CSIZE = [1, 1, .94, .88, .82];
    const mates = (k, i) => tokens.filter((v, n) => n !== k && v.at === i && !v.hide).length + 1;
    function rest(k, i) {
      const t = T[i], n = mates(k, i), m = tokens.slice(0, k).filter((v) => v.at === i && !v.hide).length;
      if (t.corner) { const [sx, sy] = CORNER[Math.min(4, n)][m % 4] || [0, 0], a = sx / K, b = sy / (K * SY); return [t.c[0] + (a + b) / 2, t.c[1] + (a - b) / 2]; }
      const s = SPOT[Math.min(4, n)][m % 4] || [0, 0], full = (view && view.own[i]) || (shown(t) && !FLAT[P.get(t.id).type]) || POPUP[P.get(t.id).type]; return at(t, s[0], full && n < 2 ? .02 : s[1]); // 건물이 있는 칸에 혼자면 건물 앞
    }
    // 한 칸에 여럿이면 조금 작게. 누가 오가면 크기도 자리처럼 서서히 바뀜
    function snug(v) {
      const n = v.at == null ? 1 : tokens.filter((x) => x.at === v.at && !x.hide).length, to = n < 2 ? 1 : (T[v.at].corner ? CSIZE : SIZE)[Math.min(4, n)];
      if (v.size == null || still || Math.abs(to - v.size) < .004) return v.size = to; ask(); return v.size += (to - v.size) * .2;
    }
    // 누가 오고 가거나 건물이 서면, 서 있는 말들이 알맞은 자리로 살짝 비켜섬
    function settle() {
      tokens.forEach((v, k) => { if (v.moving || v.hide || v.at == null) return; const [x1, y1] = rest(k, v.at), x0 = v.x, y0 = v.y, to = x1 + "," + y1; if (v.to === to || Math.abs(x1 - x0) + Math.abs(y1 - y0) < .01) return; v.to = to; tween(240, (u) => { if (v.moving || v.to !== to) return; const e = ease(u); v.x = x0 + (x1 - x0) * e; v.y = y0 + (y1 - y0) * e; if (u >= 1) v.to = null; }); });
    }
    function face(v, dx, dy) { const sx = dx + dy, sy = dx - dy; if (Math.abs(sx) < .01 && Math.abs(sy) < .01) return; v.back = sy < -.01; v.flip = sx < 0; }
    // 멈춰 서면 늘 앞모습으로 판 안쪽을 봄(사용자 「뒷모습만 보여주고 있으니깐 이상한데」 2026-12-26). 뒷모습은 화면 위쪽으로 가는 동안에만. turn = 걸어온 방향에서 그 자리로 살짝 돌아섬
    function home(v) { v.back = false; v.flip = v.x + v.y > .01; }
    function turn(v) { const flip = v.x + v.y > .01; if (!v.back && v.flip === flip) return; tween(260, (u) => { if (v.moving) { v.tw = 1; return; } if (u >= .5) home(v); v.tw = Math.max(.12, Math.abs(Math.cos(u * Math.PI))); }); }
    function setView(s) {
      hotHeld = null; olyHeld = false; if (card) card.warm();
      const old = tokens; view = s; deckN = deckOf(s); tokens = s.players.map((p) => ({ x: 0, y: 0, at: p.pos, hide: !p.alive }));
      tokens.forEach((v, k) => { const o = old[k]; [v.x, v.y] = rest(k, v.at); if (o && !o.hide && o.at === v.at && old.length === tokens.length) { v.x = o.x; v.y = o.y; } home(v); }); settle(); dirty = true; ask(); // 같은 칸이면 서 있던 자리에서 이어짐
    }
    /* 걷기: 여러 칸을 끊지 않고 한 번에 이어 감(사용자 「말 움직임 더 자연스럽게」 2026-12-26). 칸마다 멈췄다 다시 뛰게 만들지 말 것
       길 = 칸 가운데를 잇는 곧은 줄(LANE) — 건물 · 다른 말이 있는 칸을 지날 때 옆으로 비틀거리지 않음. 발이 닿을 때 느려지고 떠 있을 때 빨라지되 0 이 되지는 않음 */
    const LANE = .1, lane = (i) => at(T[i], 0, LANE);
    function via(i) { const t = T[i]; if (!t.corner) return lane(i); const a = (i - 1 + T.length) % T.length, p = lane(a), n = lane((i + 1) % T.length); return Math.abs(T[a].c[0] - t.c[0]) < .01 ? [p[0], n[1]] : [n[0], p[1]]; } // 모서리는 두 줄이 만나는 점
    // 걷는 방향이 바뀌면 그림을 툭 바꾸지 않고 몸을 돌림. 그림이 가장 좁을 때 앞 · 뒷모습을 바꿈
    function veer(v, dx, dy, ms) {
      const o = { back: v.back, flip: v.flip }; face(o, dx, dy); if (o.back === v.back && o.flip === v.flip) return; const id = v.veer = {};
      tween(ms, (u) => { if (v.veer !== id) return; if (u >= .5) { v.back = o.back; v.flip = o.flip; } v.tw = u >= 1 ? 1 : Math.max(.3, Math.abs(Math.cos(u * Math.PI))); });
    }
    // o = { ms(n) 그 칸에 걸리는 시간, high(n) 뛰는 높이, ready 출발 전 웅크림, dust(n) 먼지 크기, foot(칸, x, y, 끝) }
    async function walk(k, from, steps, onStep, o) {
      const v = tokens[k]; v.moving = true; v.at = null; settle(); if (!v.tw) v.tw = 1;
      const P0 = [[v.x, v.y]], end = [0]; for (let n = 1; n <= steps; n++) P0.push(n < steps ? via((from + n) % T.length) : rest(k, (from + n) % T.length));
      const dir = (n) => [P0[n][0] - P0[n - 1][0], P0[n][1] - P0[n - 1][1]]; for (let n = 1; n <= steps; n++) end.push(end[n - 1] + o.ms(n) * Math.max(1, Math.min(1.4, Math.hypot(...dir(n))))); // 넓은 모서리 칸은 멀리 가는 만큼 시간도 늘림
      veer(v, ...dir(1), o.ready + 60); await tween(o.ready, (u) => { v.sq = Math.sin(u * Math.PI / 2) * .8; });
      let n = 0; const all = end[steps], go = (m) => { n = m; if (m > 1) veer(v, ...dir(m), 160); if (m === steps) { v.at = (from + m) % T.length; settle(); } };
      const land = (m) => { const i = (from + m) % T.length, last = m === steps; [v.x, v.y] = P0[m]; v.z = 0; if (!rushing) { const [sx, sy] = pt(v.x, v.y), d = o.dust(m); if (d) puff(sx, sy, "#fff", last ? 8 : 3, d); if (o.foot) o.foot(i, sx, sy, last); } onStep && onStep(i, steps - m); };
      go(1);
      await tween(all, (w) => {
        const now = w * all; while (n <= steps && (now >= end[n] || w >= 1)) { land(n); if (n === steps) { n++; return; } go(n + 1); } if (n > steps) return;
        const u = (now - end[n - 1]) / (end[n] - end[n - 1]), g = n === steps ? .3 : .5, e = u - g * Math.sin(u * 2 * Math.PI) / (2 * Math.PI), [x0, y0] = P0[n - 1], [dx, dy] = dir(n);
        v.x = x0 + dx * e; v.y = y0 + dy * e; v.z = 4 * u * (1 - u) * o.high(n);
        const a = Math.max(0, 1 - u / .2), b = n === steps ? 0 : Math.max(0, 1 - (1 - u) / .1); v.sq = (n === 1 ? .8 : .5) * a * a + .5 * b * b; // 닿기 직전부터 눌리고 차오르며 펴짐
        const s = Math.sign(dx + dy) || 1, soft = Math.min(1, now / 220) * Math.min(1, (all - now) / 260); v.rot = (s * .05 + (n % 2 ? 1 : -1) * Math.sin(u * Math.PI) * .045) * soft; // 가는 쪽으로 살짝 기울고, 한 걸음마다 좌우로 뒤뚱
      });
      v.rot = 0; v.moving = false; v.veer = null; v.tw = 1; tween(340, (u) => { if (!v.moving) v.sq = u >= 1 ? 0 : (1 - u) * (1 - u) * Math.cos(u * 9); }); tween(170, () => {}).then(() => { if (!v.moving) turn(v); }); ask(); // 내려앉은 다음에 앞을 봄
    }
    // 주사위로 갈 때: 앞쪽은 낮고 빠르게, 마지막 세 칸은 점점 느리고 높게 뛰어 긴장감을 줌(시간은 tempo.js)
    const hop = (k, from, steps, onStep) => walk(k, from, steps, onStep, { ready: 120, ms: (n) => TP.hopEnd[steps - n] || (steps > 8 ? TP.hopFar : TP.hop) * (n === 1 ? 1.25 : 1), high: (n) => [.72, .5, .38][steps - n] || .3, dust: (n) => (n === steps ? .8 : .45), foot: step });
    // 카드로 멀리 갈 때: 낮고 빠른 걸음으로 끝까지 달림. 한 바퀴(40칸)가 5초쯤(tempo.js), 처음과 끝은 천천히
    function run(k, from, steps, onStep) {
      const W = (n) => 1 + 1.6 * Math.pow(1 - Math.min(1, (n - 1) / 3), 2) + 1.8 * Math.pow(1 - Math.min(1, (steps - n) / 4), 2); let sum = 0; for (let n = 1; n <= steps; n++) sum += W(n); const T0 = Math.min(TP.runMax, 500 + steps * TP.runStep);
      return walk(k, from, steps, onStep, { ready: 160, ms: (n) => T0 * W(n) / sum, high: (n) => (n < steps ? .26 : .6), dust: (n) => (n === steps ? .8 : n % 2 ? .5 : 0) });
    }
    async function slide(k, to) { const v = tokens[k], [x0, y0] = [v.x, v.y]; v.moving = true; v.at = to; const [x1, y1] = rest(k, to); settle(); await tween(650, (u) => { const e = ease(u); v.x = x0 + (x1 - x0) * e; v.y = y0 + (y1 - y0) * e; v.z = Math.sin(u * Math.PI) * 2; }); v.z = 0; v.moving = false; turn(v); }
    // 버스: 뒤 칸에서 달려와 서고 → 말이 지붕에 올라타고 → 칸을 하나씩 지나 → 내려 주고 떠남(떠나는 모습은 기다리지 않음). quick = 연출 끄기(오고 떠나는 장면을 뺌)
    async function bus(k, to, onGo, onTile, quick) {
      const v = tokens[k], a = [v.x, v.y], from = v.at, N = T.length, steps = (to - from + N) % N || N, SIT = CAR.H, S = .78, arc = (u) => Math.sin(u * Math.PI), road = (at, n) => { const w = lapWay((at + N) % N, n), f = (u) => { const e = w(u); return { x: e.x, y: e.y, z: .025 * Math.abs(Math.sin(u * n * 5)), f: 0 }; }; f.aim = w.aim; return f; };
      const r = road(from, steps), car = jet = { car: true, r: road(from - 2, 2), u: 0, s: 1, a: 0 }; let n = 0, e; v.moving = true;
      if (!quick) await tween(560, (u) => { car.a = Math.min(1, u * 3); car.u = 1 - (1 - u) * (1 - u); });
      car.r = r; car.u = 0; car.a = 1; car.ride = v.on = true; e = r(0); await tween(340, (u) => { v.x = a[0] + (e.x - a[0]) * u; v.y = a[1] + (e.y - a[1]) * u; v.z = arc(u) * .7 + SIT * u; v.s = 1 - (1 - S) * u; }); v.at = null; settle(); onGo && onGo();
      await tween(Math.min(TP.busMax, 500 + steps * TP.busStep), (t) => {
        const w = t >= 1 ? 1 : t - .8 * Math.sin(t * 2 * Math.PI) / (2 * Math.PI), d = w * steps; car.u = w; e = r(w); v.x = e.x; v.y = e.y; v.z = e.z + SIT; const [p, q] = r.aim(w), o = { back: v.back, flip: v.flip }; face(o, q[0] - p[0], q[1] - p[1]); if (o.back !== v.back || o.flip !== v.flip) veer(v, q[0] - p[0], q[1] - p[1], 170);
        while (n < steps && d >= n + 1 - 1e-6) { n++; const i = (from + n) % N; if (n < steps) press(i); onTile && onTile(i, steps - n); }
      });
      const b = [e.x, e.y]; v.veer = null; v.tw = 1; v.at = to; const [x1, y1] = rest(k, to); home(v); settle(); car.ride = v.on = false;
      const off = () => { if (jet === car) jet = null; ask(); }; if (quick) off(); else { car.r = road(to, 2); car.u = 0; tween(620, (u) => { car.u = u * u; car.a = Math.min(1, (1 - u) * 2.5); }).then(off, off); }
      await tween(340, (u) => { v.x = b[0] + (x1 - b[0]) * u; v.y = b[1] + (y1 - b[1]) * u; v.z = arc(u) * .6 + SIT * (1 - u); v.s = S + (1 - S) * u; }); step(to, ...pt(x1, y1), true); v.z = 0; v.s = null; v.moving = false; ask();
    }
    // 비행기가 활주로에 서고 → 말이 올라타고 → (비행 장면 cut, js/flight.js) → 말을 태운 채 칸을 하나씩 빠르게 지나 → 도착 칸에 내려섬. onTile(칸, 남은 칸) = 칸 위를 지나는 순간
    async function fly(k, to, onAir, cut, onTile) {
      const v = tokens[k], a = [v.x, v.y], from = v.at, steps = (to - from + T.length) % T.length || T.length, r = lapWay(from, steps), SIT = .42, S = .8, arc = (u) => Math.sin(u * Math.PI); let e = r(0), n = 0;
      v.moving = true; jet = { r, u: 0, s: 0, a: 0, trail: 0 }; await tween(260, (u) => { const q = ease(u); jet.a = q; jet.s = 1.6 * (.7 + .3 * q); });
      jet.ride = true; await tween(360, (u) => { v.x = a[0] + (e.x - a[0]) * u; v.y = a[1] + (e.y - a[1]) * u; v.z = arc(u) * .75 + SIT * u; v.s = 1 - (1 - S) * u; }); v.at = null; settle(); onAir && onAir();
      const go = (d) => { // d = 지나온 칸 수
        jet.u = d / steps; e = r(jet.u); v.x = e.x; v.y = e.y; v.z = e.z + SIT; const [p, q] = r.aim(jet.u), o = { back: v.back, flip: v.flip }; face(o, q[0] - p[0], q[1] - p[1]); if (o.back !== v.back || o.flip !== v.flip) veer(v, q[0] - p[0], q[1] - p[1], 190);
        while (n < steps && d >= n + 1 - 1e-6) { n++; const i = (from + n) % T.length; if (n < steps) press(i); onTile && onTile(i, steps - n); }
      };
      const off = Math.min(1, steps / 2); await tween(520, (u) => { jet.trail = 1; go(off * u * u); }); if (cut) await cut();
      await tween(Math.min(TP.flyMax, 700 + steps * TP.flyStep), (u) => { jet.trail = Math.min(1, (1 - u) * 5); go(u >= 1 ? steps : off + (steps - off) * (u - .7 * Math.sin(u * 2 * Math.PI) / (2 * Math.PI))); });
      const b = [e.x, e.y], [px, py] = pt(...b); puff(px, py, "#fff", 8, .8); step(to, px, py, true); v.veer = null; v.tw = 1; v.at = to; const [x1, y1] = rest(k, to); home(v); settle();
      await tween(380, (u) => { v.x = b[0] + (x1 - b[0]) * u; v.y = b[1] + (y1 - b[1]) * u; v.z = arc(u) * .7 + SIT * (1 - u); v.s = S + (1 - S) * u; jet.a = 1 - ease(u); jet.s = 1.6 * (1 - .25 * ease(u)); }); jet = null; v.z = 0; v.s = null; v.moving = false; ask();
    }


    /* ---------- 찬스카드 더미 ----------
       바다 왼쪽에 놓인 더미. 남은 장수만큼만 높고(묶음 그림을 내린 뒤 받침에 닿는 선 아래를 자름), 뽑으면 맨 위 카드가 떠올라 화면 가운데로 옴. 그림은 scripts/marble/deckart.py */
    const DECK = { at: [-3.6, -.05], size: 2.25, drop: 325, base: [[240, 1290], [290, 1330], [490, 1456], [800, 1652], [840, 1673], [890, 1685], [950, 1673], [1010, 1636], [1240, 1474], [1600, 1219], [1760, 1115], [1808, 1078]] };
    let deckN = A.deck.full, cardAt = null, deckLit = 0; // deckLit: 내가 찬스를 뽑는 동안 더미의 빛(0~1)
    const deckXY = () => [cx + DECK.at[0] * U, cy + DECK.at[1] * U], deckOf = (s) => (s.deck && s.deck.draw ? s.deck.draw.length : A.deck.full);
    const deckDrop = () => (1 - Math.min(1, deckN / A.deck.full)) * DECK.drop / 2048 * DECK.size * U;
    function drawDeck(q) {
      const s = DECK.size * U, [x, y] = deckXY(), l = x - s / 2, t = y - s * .53, tray = pre("tray", s), top = pre("stack", s); if (!tray || !top) return;
      if (deckLit) { beam(q, x, y, U * 2.6, deckLit * .95, ["#ffbe45d9", "#ff9a1a00"]); q.globalAlpha = 1; }
      q.save(); q.shadowColor = CM.maps.now === "horror" ? "rgba(0,6,8,.6)" : "rgba(8,30,64,.55)"; q.shadowBlur = U * .3 * dpr; q.shadowOffsetY = U * .1 * dpr; q.drawImage(tray, l, t, s, s); q.restore(); if (deckN < .5) return;
      q.save(); q.beginPath(); q.moveTo(l, t - s); DECK.base.forEach(([a, b], i) => { if (!i) q.lineTo(l + a / 2048 * s, t - s); q.lineTo(l + a / 2048 * s, t + b / 2048 * s); }); q.lineTo(l + DECK.base[DECK.base.length - 1][0] / 2048 * s, t - s); q.closePath(); q.clip(); q.drawImage(top, l, t + deckDrop(), s, s); q.restore();
    }
    /* ---------- 탁상시계 ----------
       바다 오른쪽, 카드 더미의 맞은편. 그림은 scripts/marble/clock.py(문자판이 정면을 봄), 라운드 · 남은 시간은 여기서 얹음. 판과 함께 움직이고 커짐 */
    const CLOCK = { at: [3.42, -.24], size: 2.66, face: .443 }; let clockT = ["", "", false]; // 작은 줄, 큰 줄, 곧 끝남
    function clock(a, b, hot) { if (clockT[0] === a && clockT[1] === b && clockT[2] === hot) return; clockT = [a, b, hot]; again(); } // 1초마다 바뀌므로 쉬는 판을 깨우지 않음
    function drawClock(q) {
      const s = CLOCK.size * U, x = cx + CLOCK.at[0] * U, y = cy + CLOCK.at[1] * U, p = pre(gear("clock"), s), r = s / 3; if (!p) return;
      q.save(); q.shadowColor = CM.maps.now === "horror" ? "rgba(0,6,8,.6)" : "rgba(8,30,64,.55)"; q.shadowBlur = U * .3 * dpr; q.shadowOffsetY = U * .1 * dpr; q.drawImage(p, x - s / 2, y - s * CLOCK.face, s, s); q.restore(); if (!clockT[1]) return;
      q.save(); q.textAlign = "center"; q.textBaseline = "alphabetic"; const put = (t, size, dy, col) => { q.font = font(size, 700); const w = q.measureText(t).width, m = r * 1.56; if (w > m) q.font = font(size * m / w, 700); q.fillStyle = col; q.fillText(t, x, y + dy); };
      put(clockT[0], r * .42, -r * .2, CM.maps.now === "horror" ? "#a9b8b8" : "#c3d2e8"); put(clockT[1], r * .64, r * .4, clockT[2] ? "#ffa07a" : CM.maps.now === "horror" ? "#eef3e6" : "#fff8e8"); q.restore();
    }
    function drawFly(q) { // 누운 카드 → 세운 카드: 가로 · 세로 두 축을 이어서 바꿈. 카드 그림은 더미 · 칸과 한 벌(scripts/marble/chanceset.py)
      const im = img.chanceCard; if (!im || !cardAt) return; const { x, y, a, b, al } = cardAt; q.save(); q.globalAlpha = al;
      const slab = (d) => { q.save(); q.transform(a[0], a[1], b[0], b[1], x, y + d); q.beginPath(); q.roundRect(-.5, -.5, 1, 1, [.07]); q.restore(); }, th = U * .13; // 두께: 옆면을 아래로 겹쳐 그림
      q.shadowColor = "rgba(8,24,54,.5)"; q.shadowBlur = U * .4 * dpr; q.shadowOffsetY = U * .3 * dpr; q.fillStyle = "#c9bfa6"; slab(th); q.fill(); q.shadowColor = "transparent";
      for (let d = th; d > 0; d -= 1) { q.fillStyle = Math.round(d) % 2 ? "#fffaf0" : "#cfc4a8"; slab(d); q.fill(); }
      q.transform(a[0], a[1], b[0], b[1], x, y); q.beginPath(); q.roundRect(-.5, -.5, 1, 1, [.07]); q.clip(); q.drawImage(im, -.5, -.5, 1, 1); q.restore();
    }
    async function drawCard() {
      resetView(); const s = DECK.size * U, [x0, y0] = deckXY(), yy = y0 - s * .125 + deckDrop(), h = Math.min(HH * .5, U * 5), a0 = [.305 * s, .176 * s], b0 = [-.444 * s, .315 * s], a1 = [h * .66, 0], b1 = [0, h], mine = !!view && (me < 0 || view.turn === me); deckN = Math.max(0, deckN - 1);
      if (mine && !still) { const up = U * .55; deckLit = 0; await tween(300, (u) => { const e = ease(u); deckLit = e; cardAt = { x: x0, y: yy - up * e, a: a0, b: b0, al: 1 }; }); } const y1 = cardAt ? cardAt.y : yy; // 내가 뽑을 때만: 더미가 금빛으로 밝아지며 맨 위 카드가 떠오름
      await tween(640, (u) => { const e = ease(u), m = (p, q) => [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e], [x, y] = m([x0, y1], [cx, HH / 2]); if (deckLit) deckLit = 1 - e; cardAt = { x, y: y - Math.sin(u * Math.PI) * U * .9, a: m(a0, a1), b: m(b0, b1), al: 1 }; });
      cardAt = null; deckLit = 0; ask();
    }
    async function restack(n) { const a = deckN; await tween(700, (u) => { deckN = a + (n - a) * ease(u); }); }

    /* ---------- 주사위 ---------- */
    function dieAt(f, x, y, s) { const z = A.dice.size, im = img[gear("dice")]; if (im) g.drawImage(im, f % 6 * z, Math.floor(f / 6) * z, z, z, x - s / 2, y - s / 2, s, s); }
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
      if (FX && FX.has("dust")) { // 양옆으로 밀려나는 먼지 + 작은 뭉치
        [[3, -1], [4, 1]].forEach(([i, d]) => push(460 + 160 * k, (q, u) => { const e = 1 - (1 - u) ** 3; FX.draw(q, "dust", i, x + d * U * (.35 + .6 * e) * k, y - U * .12 * k, U * (.7 + .5 * e) * (.5 + k * .6), { a: (1 - u * u) * .95 }); }));
        const m = gfx === "low" ? 0 : Math.round(3 * k); for (let i = 0; i < m; i++) { const a = Math.random() * 6.28, f = U * (.5 + Math.random() * .5) * k, z = U * (.3 + Math.random() * .25) * (.5 + k * .5); push(420 + 160 * k, (q, u) => { const e = 1 - (1 - u) ** 2; FX.draw(q, "dust", i % 3, x + Math.cos(a) * f * e, y + Math.sin(a) * f * e * .45 - U * .2 * k * e, z * (.6 + e * .7), { a: 1 - u * u, r: a }); }); } return;
      }
      const n = Math.round((gfx === "low" ? 5 : 11) * k); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * .5, far = U * (.7 + Math.random() * .6) * k, r = U * (.1 + Math.random() * .12) * (.6 + k * .5); push(420 + 200 * k, (q, u) => { const e = 1 - (1 - u) * (1 - u); q.globalAlpha = (1 - u) * .62; q.fillStyle = i % 3 ? "#fff6e2" : "#e9d9b8"; q.beginPath(); q.arc(x + Math.cos(a) * far * e, y + Math.sin(a) * far * e * .45 - U * .16 * k * e, r * (.6 + u * .9), 0, 7); q.fill(); q.globalAlpha = 1; }); }
    }
    function ring(x, y, col = "#ffd54a", r = 1.6) { if (FX && FX.has("light")) return push(620, (q, u) => FX.draw(q, "light", 1, x, y, U * r * 2.9 * (.25 + .95 * (1 - (1 - u) ** 3)), { a: 1 - u * u, sy: SY })); push(560, (q, u) => { q.save(); q.translate(x, y); q.scale(1, SY); q.globalAlpha = 1 - u; q.strokeStyle = col; q.lineWidth = U * .13 * (1 - u) + 1; q.beginPath(); q.arc(0, 0, U * r * (.5 + u * .8), 0, 7); q.stroke(); q.restore(); }); }
    const clearDice = () => { diceAt = null; ask(); };

    /* ---------- 효과 ---------- */
    const push = (ms, draw, delay = 0) => { if (still) return; bits.push({ t0: performance.now() + delay, ms: ms, draw }); ask(); };
    function puff(x, y, col, n = 6, sz = 1) {
      if (FX && FX.has("dust")) {
        if (n >= 8 && sz > 1) push(560, (q, u) => FX.draw(q, "dust", 6, x, y - U * .1, U * 2 * sz * (.45 + .65 * (1 - (1 - u) ** 3)), { a: 1 - u * u * u })); // 큰 일(매각 · 도착)에는 터지는 먼지 하나
        const m = Math.max(2, Math.round(n * (gfx === "low" ? .3 : .6))); for (let i = 0; i < m; i++) { const a = i / m * 6.28 + Math.random(), r = U * (.22 + Math.random() * .25) * sz, z = U * (.3 + Math.random() * .22) * sz; push(480, (q, u) => { const e = 1 - (1 - u) ** 2; FX.draw(q, "dust", i % 3, x + Math.cos(a) * r * e, y + Math.sin(a) * r * e * SY - U * .1 * sz * e, z * (.6 + .7 * e), { a: 1 - u * u, r: a * .4 }); }); } return;
      }
       if (gfx === "low") n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const a = Math.random() * 7, r = U * (.1 + Math.random() * .2) * sz; push(520, (q, u) => { q.globalAlpha = (1 - u) * .8; q.fillStyle = col; q.beginPath(); q.arc(x + Math.cos(a) * r * 2 * u, y + Math.sin(a) * r * u, r * (.5 + u * .6), 0, 7); q.fill(); q.globalAlpha = 1; }); } }
    function burst(x, y, col = "#ffd54a", n = 16) {
      if (FX && FX.has("light")) { // 번쩍 → 금가루가 퍼지고 → 금박 · 별이 떨어짐. 주인 색은 작은 점으로 섞음
        const z = U * (1.5 + Math.min(26, n) * .075), tilt = Math.random() * .8; push(420, (q, u) => FX.draw(q, "light", 0, x, y, z * (.5 + .7 * (1 - (1 - u) ** 3)), { a: (1 - u) * 1.1, r: tilt })); push(760, (q, u) => FX.draw(q, "light", 7, x, y + u * u * U * .25, z * 1.15 * (.2 + .95 * (1 - (1 - u) ** 3)), { a: Math.min(1, (1 - u) * 1.8), r: tilt }));
        if (n >= 14 && gfx !== "low" && FX.has("bits")) for (let i = 0; i < Math.round(n * .45); i++) { const a = -Math.PI * (.12 + .76 * Math.random()), v = U * (1.1 + Math.random() * 1.1), k = [0, 1, 2, 3, 8, 11][i % 6], s = U * (.2 + Math.random() * .14), sp = (Math.random() - .5) * 14, w = Math.random() * 6; push(980 + Math.random() * 260, (q, u) => FX.draw(q, "bits", k, x + Math.cos(a) * v * (1 - (1 - u) ** 2), y + Math.sin(a) * v * (1 - (1 - u) ** 2) + u * u * U * 1.9, s, { a: Math.min(1, (1 - u) * 3), r: w + sp * u * .5, sx: Math.cos(w + u * 11) })); }
        n = Math.ceil(n * .4);
      }
       if (gfx === "low") n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * .3, r = U * (.7 + Math.random() * .8), s = U * (.05 + Math.random() * .06), c = i % 3 ? col : "#fff"; push(720, (q, u) => { const e = 1 - Math.pow(1 - u, 3); q.globalAlpha = 1 - u * u; q.fillStyle = c; q.beginPath(); q.arc(x + Math.cos(a) * r * e, y + Math.sin(a) * r * e * .8 + u * u * U * .4, s * (1 - u * .5), 0, 7); q.fill(); q.globalAlpha = 1; }); } }
    // 금화가 줄지어 날아감. 첫 금화가 닿는 순간 끝난 것으로 알려 줌(그때 숫자를 바꿈), 나머지는 이어서 도착
    function coins(x0, y0, x1, y1, n = 9, ms = 620) {
      if (rushing) return Promise.resolve();
      for (let i = 0; i < n; i++) { const ox = (Math.random() - .5) * U * .7, oy = (Math.random() - .5) * U * .4, r = Math.max(6, U * .13), hh = U * (1 + Math.random()); let hit = false; push(ms / speed, (q, u) => { if (u > .92 && !hit) { hit = true; if (i % 3 === 0) spark(x1, y1); } const e = ease(u), x = x0 + ox * (1 - e) + (x1 - x0) * e, y = y0 + oy * (1 - e) + (y1 - y0) * e - Math.sin(u * Math.PI) * hh, w = Math.abs(Math.cos(u * 9 + i)) * .75 + .25; q.fillStyle = "#c78a17"; q.beginPath(); q.ellipse(x, y + r * .14, r * w, r, 0, 0, 7); q.fill(); q.fillStyle = "#ffd04a"; q.beginPath(); q.ellipse(x, y, r * w, r, 0, 0, 7); q.fill(); q.strokeStyle = "#fff0b0"; q.lineWidth = 1.2; q.beginPath(); q.ellipse(x, y, r * w * .68, r * .68, 0, 0, 7); q.stroke(); }, i * 38 / speed); }
      return tween(ms, () => {});
    }
    /* 용원 칸의 그림(통발 · 갈매기 · 인형)이 판 위에서 움직임. 그림을 아직 못 받았으면 아무것도 안 그림 */
    const pics = {}, pict = (src) => { if (!(src in pics)) { pics[src] = null; load(src).then((im) => { pics[src] = im; }); } return pics[src]; };
    // 물건이 그 자리에서 솟아올라 잠깐 떠 있다 사라짐. w · up = 너비 · 높이(칸 단위)
    function lift(src, x, y, { w = 2, up = 1.4, ms = 1300 } = {}) { pict(src); push(ms / speed, (q, u) => { const im = pict(src); if (!im) return; const e = u < .3 ? 1 - (1 - u / .3) ** 3 : 1, k = .5 + .5 * e + (u < .45 ? .12 * Math.sin(u / .45 * Math.PI) : 0), W0 = w * U * k, h = W0 * im.naturalHeight / im.naturalWidth; q.save(); q.globalAlpha = Math.min(1, u * 9, (1 - u) * 6); q.translate(x, y - up * U * e - Math.sin(u * 9) * U * .05); q.rotate(Math.sin(u * 14) * .07 * (1 - u)); q.drawImage(im, -W0 / 2, -h, W0, h); q.restore(); }); return tween(ms, () => {}); }
    // 갈매기가 (x0, y0) 에서 (x1, y1) 로. cash = 돈을 물고 활공. 그림은 왼쪽을 보는 네 칸(날개 위 · 활공 · 아래 · 돈)
    function gull(src, x0, y0, x1, y1, cash, ms = 1150) {
      pict(src); push(ms / speed, (q, u, now) => { const im = pict(src); if (!im) return; const e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, cw = im.naturalWidth / 4, ch = im.naturalHeight, f = cash ? 3 : [0, 1, 2, 1][Math.floor(now / 95) % 4], W0 = U * 1.4 * (.75 + .25 * Math.sin(u * Math.PI)), h = W0 * ch / cw; q.save(); q.globalAlpha = Math.min(1, u * 8, (1 - u) * 8); q.translate(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(u * Math.PI) * U * 1.6); if (x1 > x0) q.scale(-1, 1); const g = cash && art("gull-dive"); if (g) { cell(q, g, 4, Math.floor(now / 130) % 2 ? 2 : 3, 0, 0, W0 * 1.12, .5, .5); return q.restore(); } q.rotate((u - .5) * -.22); q.drawImage(im, f * cw, 0, cw, ch, -W0 / 2, -h / 2, W0, h); q.restore(); }); return tween(ms, () => {});
    }
    const art = (n) => (CM.plight ? CM.plight.pic(n) : null), cell = (q, im, n, i, x, y, w, ax, ay, flip) => { const c = im.naturalWidth / n, h = w * im.naturalHeight / c; q.save(); q.translate(x, y); if (flip) q.scale(-1, 1); q.drawImage(im, i * c, 0, c, im.naturalHeight, -w * ax, -h * ay, w, h); q.restore(); }; // 캡컷 그림(effects/gull-dive · gull-feathers · trap-back/front · trap-splash, 사용자 「캡컷으로 만들자」 2027-01-02). 아직 못 받았으면 예전 모양
    // 물 위에 퍼지는 고리와 튀는 물방울
    function splash(x, y, k = 1) {
      const sp = art("trap-splash"); if (sp) { push(860 / speed, (q, u) => { const at = [0, .1, .36, .62, 1], i = u < .1 ? 0 : u < .36 ? 1 : u < .62 ? 2 : 3, v = (u - at[i]) / (at[i + 1] - at[i]), w = U * 2.7 * k, a = Math.min(1, (1 - u) * 3.2); q.save(); q.globalAlpha = a; cell(q, sp, 4, i, x, y, w * (1 + .1 * v), .5, .586); if (i < 3 && v > .65) { q.globalAlpha = a * (v - .65) / .35; cell(q, sp, 4, i + 1, x, y, w, .5, .586); } q.restore(); }); }
      else      push(900 / speed, (q, u) => { q.save(); q.lineWidth = U * .07 * (1 - u); for (const d of [0, .22]) { const e = Math.max(0, (u - d) / (1 - d)), r = U * 1.5 * k * (1 - (1 - e) ** 3); if (!e) continue; q.globalAlpha = (1 - e) * .9; q.strokeStyle = "#eafaff"; q.beginPath(); q.ellipse(x, y, r, r * .46, 0, 0, 7); q.stroke(); } q.restore(); });
      for (let i = 0; i < (gfx === "low" || sp ? 7 : 15); i++) { const a = (i / 15 - .5) * 2.1 + (Math.random() - .5) * .3, v = U * k * (1.2 + Math.random() * 1.1), r = U * k * (.06 + Math.random() * .08); push((560 + Math.random() * 260) / speed, (q, u) => { const px = x + Math.sin(a) * v * u, py = y - Math.cos(a) * v * 1.5 * u + u * u * v * 1.8; q.globalAlpha = Math.min(1, (1 - u) * 2.5); q.fillStyle = i % 3 ? "#c8f0ff" : "#fff"; q.beginPath(); q.ellipse(px, py, r * .75, r * (1.5 - u * .6), Math.sin(a) * (1 - u), 0, 7); q.fill(); q.globalAlpha = 1; }); }
    }
    // 깃털 몇 장이 팔랑팔랑 떨어짐
    function feather(x, y, n = 8) { const fe = art("gull-feathers"); for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = U * (.7 + Math.random() * 1.1), s = U * (.1 + Math.random() * .08), w = Math.random() * 6; push((1000 + Math.random() * 500) / speed, (q, u) => { const e = 1 - (1 - u) ** 3; q.save(); q.globalAlpha = Math.min(1, (1 - u) * 2.4); q.translate(x + Math.cos(a) * v * e + Math.sin(w + u * 9) * U * .18, y + Math.sin(a) * v * .6 * e + u * u * U * 1.5); q.rotate(w + Math.sin(u * 8 + w) * .9); if (fe) { cell(q, fe, 9, i % 9, 0, 0, s * 2.4, .5, .5); return q.restore(); } q.fillStyle = i % 3 ? "#ffffff" : "#aeb9c9"; q.strokeStyle = "#5d6b82"; q.lineWidth = Math.max(.6, s * .07); q.beginPath(); q.moveTo(-s, 0); q.quadraticCurveTo(0, -s * .62, s, 0); q.quadraticCurveTo(0, s * .42, -s, 0); q.fill(); q.stroke(); q.beginPath(); q.moveTo(-s * 1.2, 0); q.lineTo(s * .7, 0); q.stroke(); q.restore(); }); } }
    // 통발을 던져 풍덩. spots = 떨어질 자리(없으면 바다 한가운데 n 곳), hit(몇 번째) = 물에 닿는 순간
    async function sink(src, k, spots, n, hit) {
      await ready(src); const [x0, y0] = tokenXY(k), to = spots && spots.length ? spots : Array.from({ length: n }, (_, i) => [cx + (i - (n - 1) / 2) * U * 2.6, cy + U * (i % 2 ? .5 : 1.5)]), FLY = 560, GAP = 230;
      await Promise.all(to.map(async ([x, y], i) => {
        await tween(1 + i * GAP, () => {}); push(FLY / speed, (q, u) => { const im = pics[src]; if (!im) return; const w = U * (1.1 + .9 * Math.sin(u * Math.PI)) * 1.15, h = w * im.naturalHeight / im.naturalWidth; q.save(); q.globalAlpha = Math.min(1, u * 8); q.translate(x0 + (x - x0) * u, y0 + (y - y0) * u - Math.sin(u * Math.PI) * U * 3.2); q.rotate((x > x0 ? 1 : -1) * (u * 6.28 - .2 * (1 - u))); q.drawImage(im, -w / 2, -h / 2, w, h); q.restore(); });
        await tween(FLY, () => {}); hit && hit(i); splash(x, y, 1);
        push(620 / speed, (q, u) => { const im = pics[src]; if (!im) return; const w = U * 1.3, h = w * im.naturalHeight / im.naturalWidth, d = h * u * u * 1.15 - Math.sin(u * 9) * U * .05 * (1 - u); q.save(); q.beginPath(); q.rect(x - w, y - h * 2, w * 2, h * 2 + U * .1); q.clip(); q.globalAlpha = 1 - u * .5; q.drawImage(im, x - w / 2, y - h * .7 + d, w, h); q.restore(); }); await tween(620, () => {});
      }));
    }
    const ready = (src) => { pict(src); return Promise.race([load(src).then((im) => { pics[src] = im; }), new Promise((ok) => setTimeout(ok, 800))]).catch(() => {}); };
    // 말이 통발에 갇혀 밧줄에 매달려 올라갔다가 떨어짐. o = { snap 그물이 덮치는 순간, up 매달려 있는 동안(끝날 때까지 기다림), land 떨어진 순간 }
    async function cage(src, k, o) {
      const v = tokens[k]; await ready(src); if (!v || still || rushing) { o.snap(); await o.up(); return o.land(); } const [fx, fy] = pt(v.x, v.y, 0), c = { z: 0, s: 0, r: 0, a: 1 }, bit = { t0: performance.now(), ms: 2e4, draw(q) {
        const im = pics[src], bk = art("trap-back"), ft = art("trap-front"), two = bk && ft; if (!im || !c.s) return; const [x, y] = pt(v.x, v.y, c.z), w = U * (two ? 2.8 : 2.5) * c.s, h = two ? w * bk.naturalHeight / bk.naturalWidth : w * im.naturalHeight / im.naturalWidth, foot = two ? h * .71 : h * .84 + U * .1; q.save(); q.globalAlpha = c.a; q.translate(x, y - foot); q.rotate(c.r);
        if (c.z > .02) { q.strokeStyle = "#6d4a12"; q.lineWidth = U * .11; q.beginPath(); for (const [d, g] of two ? [[-.37, .11], [0, .01], [.42, .2]] : [[-.36, .16], [.28, .16]]) { q.moveTo(w * d, h * g); q.lineTo(-w * .03, -h * .5); } q.lineTo(-w * .03, -h * .5); q.lineTo(0, -H0); q.stroke(); q.strokeStyle = "#f0c04a"; q.lineWidth = U * .06; q.stroke(); }
        const X0 = -w * .47, net = () => q.drawImage(im, X0, 0, w, h); if (two) q.drawImage(bk, -w * .496, 0, w, h); else { q.beginPath(); [[-.1, -.1], [1.1, -.1], [1.1, .68], [.87, .71], [.8, .79], [.7, .87], [.7, 1.1], [-.1, 1.1]].forEach(([p, r], n) => q[n ? "lineTo" : "moveTo"](X0 + w * p, h * r)); q.clip(); net(); } // 바닥에 사린 밧줄은 빼고
        const ch = (view && view.players[k] && view.players[k].char) || CHARS[k], key = pawnKey(ch, k, false), size = A.PAWN_SPAN[ch] * U * (v.size || 1), pw = pre(key, size), an = A.PAWN_ANCHOR[ch]; if (pw && c.s < 1.3) { q.save(); q.translate(0, foot); q.scale(v.flip ? -1 : 1, 1); q.drawImage(pw, -size * an[0], -size * an[1], size, size); q.restore(); if (!two) { q.beginPath(); q.rect(-w, h * .36, w * 2, h); q.clip(); q.globalAlpha = c.a * .62; net(); } } if (two) q.drawImage(ft, -w * .496, 0, w, h); // 안에 갇힌 말이 보이게 다시 그리고 앞쪽 그물만 옅게 덮음
        q.restore(); } }, H0 = Math.max(W, HH);
      v.moving = true; splash(fx, fy, .8); await tween(300, (u) => { v.sq = Math.sin(u * Math.PI * 3) * .35; }); bits.push(bit); ask();
      await tween(130, (u) => { c.s = 1.9 - .9 * u * u; c.a = Math.min(1, u * 3); v.sq = .9 * u; }); o.snap(); splash(fx, fy, 1.2); await tween(130, (u) => { c.s = 1 + .07 * Math.sin(u * Math.PI); v.sq = .9 * (1 - u); });
      const t0 = performance.now(), sway = () => { const t = (performance.now() - t0) / 1000; c.r = Math.sin(t * 5) * .16 * Math.exp(-t * .5); v.rot = c.r; }; await tween(420, (u) => { const e = 1 - (1 - u) ** 3; c.z = v.z = e * .95; sway(); });
      let on = true; const hang = (async () => { while (on && !rushing) await tween(120, sway); })(); await o.up(); await tween(260, () => {}); on = false; await hang;
      await tween(170, (u) => { c.z = v.z = .95 * (1 - u * u); c.r = v.rot = c.r * (1 - u); }); v.z = 0; v.rot = 0; o.land(); await tween(240, (u) => { v.sq = Math.sin(u * Math.PI) * .7 * (1 - u); c.a = 1 - u; c.s = 1 + u * .35; }); bit.ms = 0; v.sq = 0; v.moving = false; settle(); dirty = true; ask();
    }
    // 갈매기가 말의 머리 위에서 떠올랐다가 내려꽂힘. hit = 낚아채는 순간
    async function dive(src, k, hit) {
      await ready(src); const [x, y] = tokenXY(k), P = [(CM.plight && CM.plight.at[k]) || [x + U * .5, y - U * 1.6], y < HH * .4 ? [x + U * 4.2, y - U * 1.7] /* 위쪽 칸은 화면 밖으로 나가지 않게 옆에서 */ : [x + U * 2.6, y - U * 3.6], [x, y]], UP = 420, DOWN = 260, D = UP + DOWN;
      let got = 0; push(D * 1.5 / speed, (q, u0, now) => { const im = pics[src], g = art("gull-dive"), u = Math.min(1, u0 * 1.5); if (!im || got) return; /* 낚아채는 그림으로 바뀔 때까지 사라지지 않게 */ if (g && u >= UP / D) { const t = (u * D - UP) / DOWN, e = t * t, p = P[1], X = p[0] + (P[2][0] - p[0]) * e, Y = p[1] + (P[2][1] - p[1]) * e; return t < .72 ? cell(q, g, 4, 0, X, Y, U * (1.05 + .2 * e), .3, .65) : cell(q, g, 4, 1, X, Y, U * 1.3, .36, .7); } const up = u < UP / D, e = up ? 1 - (1 - u * D / UP) ** 2 : ((u * D - UP) / DOWN) ** 2, a = up ? P[0] : P[1], b = up ? P[1] : P[2], cw = im.naturalWidth / 4, ch = im.naturalHeight, w = U * (up ? .85 + .25 * e : 1.1 + .25 * e), h = w * ch / cw; q.save(); q.translate(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e); if (up) q.scale(-1, 1); q.rotate(up ? .35 * e : -.75); q.drawImage(im, (up ? [0, 1, 2, 1][Math.floor(now / 70) % 4] : 0) * cw, 0, cw, ch, -w / 2, -h / 2, w, h); q.restore(); });
      await tween(D, () => {}); got = 1; hit(); const v = tokens[k], g1 = pics[src]; if (g1) push(260 / speed, (q, u) => { const w = U * 1.4, h = w * g1.naturalHeight / (g1.naturalWidth / 4); const g = art("gull-dive"); if (g) return cell(q, g, 4, u < .35 ? 1 : 2, x, y - U * .25 * u, U * 1.3, .36, u < .35 ? .7 : .5); q.save(); q.globalAlpha = Math.min(1, (1 - u) * 3); q.translate(x, y - U * .2 * u); q.rotate(-.75 * (1 - u)); q.drawImage(g1, 0, 0, g1.naturalWidth / 4, g1.naturalHeight, -w / 2, -h / 2, w, h); q.restore(); }); /* 낚아챈 채 멈칫 */ await tween(150, (u) => { if (v) v.sq = Math.sin(u * Math.PI) * .8; }); if (v) v.sq = 0;
    }
    // 벼룩시장: 판이 어두워지고 두 가게가 번쩍 떠올라 가운데서 크게 엇갈리며(이 순간 깃발 = 주인이 바뀜) 한 바퀴 돌아 새 주인 색을 끌고 제 칸에 쾅 내려앉음(사용자 「효과나 컷신이 없나한거지」 2027-01-02). turn = 엇갈리는 순간, slam = 내려앉는 순간
    async function trade(i, j, a, b, turn, slam) {
      if (CM.plight) CM.plight.pic("flea-burst"); const S0 = [i, j].map((n) => A.mini(T[n].id).src); await Promise.race([Promise.all(S0.map((s) => load(s).then((im) => { pics[s] = im; }))), new Promise((ok) => setTimeout(ok, 1200))]); let done = 0; const ms = 2200, HITS = .47, LAND = .86, P0 = [tileXY(i), tileXY(j)].map(([x, y]) => [x, y + U * .2]), swap = P0[0][0] > P0[1][0] ? -1 : 1, sm = (v) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); }, tone = (n, on) => A.SEATS[on ? (n ? a : b) : (n ? b : a)].color;
      const pos = (n, u) => { const s = (n ? 1 : -1) * swap, up = 1 - (1 - Math.min(1, u / .2)) ** 3, dn = Math.max(0, Math.min(1, (u - .68) / (LAND - .68))), e = up * (1 - dn * dn * dn), w = sm((u - .2) / .54) * Math.PI * 2, mx = cx + s * Math.cos(w) * U * 4.1, my = cy + s * Math.sin(w) * U * 1.5 + U * .9; return { x: P0[n][0] + (mx - P0[n][0]) * e, y: P0[n][1] + (my - P0[n][1]) * e - Math.sin(Math.PI * Math.min(1, u / .2)) * U * .8, k: .5 + .5 * e + .16 * Math.exp(-(((u - HITS) / .09) ** 2)) }; };
      push(ms / speed, (q, u, now) => {
        const on = u > HITS, dim = Math.min(1, u * 7) * (1 - sm((u - .8) / .14)); q.save(); q.fillStyle = "#04102a"; q.globalAlpha = .62 * dim; q.fillRect(0, 0, W, HH); q.restore();
        [0, 1].forEach((n) => { const c = tone(n, on), N = 12; q.save(); q.globalCompositeOperation = "lighter"; for (let t = N; t > 0; t--) { const v = pos(n, Math.max(0, u - t * .011)), z = U * 1.5 * v.k * (1 - t / (N + 3)), g0 = q.createRadialGradient(v.x, v.y - U * 1.4 * v.k, 0, v.x, v.y - U * 1.4 * v.k, z); g0.addColorStop(0, c); g0.addColorStop(1, c + "00"); q.globalAlpha = .3 * (1 - t / (N + 1)) * (u < LAND ? 1 : 0); q.fillStyle = g0; q.fillRect(v.x - z, v.y - U * 1.4 * v.k - z, z * 2, z * 2); } q.restore(); }); // 주인 색의 빛 꼬리
        [0, 1].map((n) => [n, pos(n, u)]).sort((p, r) => p[1].y - r[1].y).forEach(([n, p]) => {
          const im = pics[S0[n]], z = U * 6 * p.k, c = tone(n, on), sq = u > LAND ? 1 - .2 * Math.exp(-(u - LAND) * 40) * Math.cos((u - LAND) * 90) : 1, tip = Math.sin(sm((u - .2) / .54) * Math.PI * 2) * .09 * (n ? 1 : -1) * swap, fl = Math.cos(Math.min(1, Math.max(0, (u - HITS + .05) / .1)) * Math.PI); q.save(); q.globalAlpha = Math.min(1, u * 12, (1 - u) * 11); q.translate(p.x, p.y);
          const g0 = q.createRadialGradient(0, 0, 0, 0, 0, z * .46); g0.addColorStop(0, c); g0.addColorStop(1, c + "00"); q.save(); q.scale(1, .5); q.fillStyle = g0; q.beginPath(); q.arc(0, 0, z * .46, 0, 7); q.fill(); q.restore(); q.rotate(tip); q.scale(2 - sq, sq); if (im) q.drawImage(im, -z / 2, -z * .78, z, z);
          const X0 = z * .3, top = -z * .62, h = z * .2, w = z * .34 * Math.abs(fl), s = Math.sin(now / 130) * z * .018; q.lineJoin = q.lineCap = "round"; for (const [cc, ww] of [["#0b1a36", .034], ["#ffe9b0", .016]]) { q.strokeStyle = cc; q.lineWidth = z * ww; q.beginPath(); q.moveTo(X0, -z * .1); q.lineTo(X0, top - h * .2); q.stroke(); }
          q.beginPath(); q.moveTo(X0, top); q.quadraticCurveTo(X0 + w * .5, top - s * 2, X0 + w, top + s); q.lineTo(X0 + w * .84, top + h / 2 + s); q.lineTo(X0 + w, top + h + s); q.quadraticCurveTo(X0 + w * .5, top + h - s * 2, X0, top + h); q.closePath(); q.strokeStyle = "#0b1a36"; q.lineWidth = z * .036; q.stroke(); q.strokeStyle = "#fff"; q.lineWidth = z * .018; q.stroke(); q.fillStyle = c; q.fill(); q.restore(); });
        const bp = CM.plight && CM.plight.pic("flea-burst"), f = (u - HITS) / (bp ? .2 : .12); if (bp && f > 0 && f < 1) { const z = U * (4 + 6.5 * (1 - (1 - f) ** 4)); q.save(); q.globalAlpha = Math.min(1, (1 - f) * 2.2); q.translate(cx, cy - U * 1.4); q.rotate(f * .12); q.drawImage(bp, -z / 2, -z / 2, z, z); q.restore(); } else if (f > 0 && f < 1) { q.save(); q.globalCompositeOperation = "lighter"; const r = U * (3 + 9 * f), g0 = q.createRadialGradient(cx, cy - U * 1.4, 0, cx, cy - U * 1.4, r); g0.addColorStop(0, "#fff"); g0.addColorStop(.35, "#ffe08a"); g0.addColorStop(1, "#ffb02e00"); q.globalAlpha = (1 - f) ** 1.5; q.fillStyle = g0; q.beginPath(); for (let k = 0; k < 24; k++) { const an = k * Math.PI / 12 + .1, R = k % 2 ? r * .28 : r; q.lineTo(cx + Math.cos(an) * R, cy - U * 1.4 + Math.sin(an) * R * .8); } q.fill(); q.restore(); } });
      await tween(ms, (u) => { if (done < 1 && u >= HITS) { done = 1; turn && turn(); burst(cx, cy - U * 1.4, tone(0, true), 26); burst(cx, cy - U * 1.4, tone(1, true), 26); } if (done < 2 && u >= LAND) { done = 2; slam && slam(); [0, 1].forEach((n) => { burst(...P0[n], tone(n, true), 24); burst(...P0[n], "#fff3cf", 14); }); } });
    }
    function spark(x, y) { if (FX && FX.has("light")) return push(340, (q, u) => FX.draw(q, "light", 2, x, y, U * 1.7 * Math.sin(Math.PI * Math.min(1, u * 1.1 + .12)), { a: 1 - u * u, r: u * .5 })); for (let i = 0; i < 5; i++) { const a = Math.random() * 7, r = U * (.4 + Math.random() * .5); push(300, (q, u) => { q.globalAlpha = 1 - u; q.fillStyle = "#fff3b0"; q.beginPath(); q.arc(x + Math.cos(a) * r * u, y + Math.sin(a) * r * u, U * .05 * (1 - u) + 1, 0, 7); q.fill(); q.globalAlpha = 1; }); } }
    function fireworks(i) { const [x, y] = tileXY(i);
      if (FX && FX.has("light")) return [6, 3, 4, 5, 6].forEach((k, j) => { const fx = x + (seeded(j, 1) - .5) * U * 3, fy = y - U * (1.5 + seeded(j, 2) * 1.6), z = U * (2.3 + seeded(j, 3)); push(230, (q, u) => FX.draw(q, "light", 2, fx, y + (fy - y) * (1 - (1 - u) ** 2), U * .7, { a: .9 }), j * 210); push(1150, (q, u) => { for (let n = 0; n < 2; n++) FX.draw(q, "light", k, fx, fy + u * u * U * .35, z * (.12 + .92 * (1 - (1 - u) ** 4)), { a: Math.min(1, (1 - u) * 2.2), r: j }); }, j * 210 + 220); /* 밝은 하늘에서도 보이게 두 번 겹침 */ });
       ["#ff6b5e", "#ffd54a", "#5fc7ff", "#8be07a"].forEach((c, k) => setTimeout(() => burst(x + (seeded(k, 1) - .5) * U * 2.4, y - U * (1.2 + seeded(k, 2) * 1.3), c, 20), k * 190)); }
    function glow(list) { list.forEach((i, n) => push(1500, (q, u) => { const t = T[i], al = Math.sin(u * Math.PI); q.save(); q.globalAlpha = al; q.fillStyle = "#ffe27a"; shape(q, t); q.globalCompositeOperation = "soft-light"; q.fill(); q.restore(); edge(q, t, "#ffcf33", al); }, n * 130)); }
    function float(x, y, text, color, delay = 0) { floats.push({ x, y, text: CM.maps.money(text), color: color[0] === "#" && color.length === 7 ? mix(color, "#ffffff", .62) : color, size: Math.max(15, U0 * .42), plates: [...document.querySelectorAll("#plates .hp__b, #plates .hp")].map((e) => e.getBoundingClientRect()), t0: performance.now() + delay }); ask(); }

    const card = CM.chanceShow ? CM.chanceShow.make({ pt, at, shape, tween, ask, mix, T, DEEP, BAND, seats: A.SEATS, U: () => U, view: () => view, still, calm, low: () => gfx === "low" }) : null; // 스튜디오에는 없음
    const ahead = CM.ahead ? CM.ahead.make({ pt, at, via, shape, edge, tween, ask, font, T, DEEP, BAND, SY, seats: A.SEATS, U: () => U, U0: () => U0, center: () => [cx0, cy0], still, token: (k) => tokens[k], box: () => { const r = cv.getBoundingClientRect(); return { x: r.left, y: r.top, z: r.width / W || 1 }; } }) : null; // 도착 예고 · 말의 기분(js/ahead.js)
    if (CM.piles) CM.piles.onWake(ask);
    const tileXY = (i) => pt(...at(T[i], 0, 0)), tokenXY = (k) => (tokens[k] ? pt(tokens[k].x, tokens[k].y, .7) : [cx, cy]);
    // 따라가는 화면이 볼 자리: 네모난 길을 둥글게 깎아 모서리에서 방향이 꺾이지 않게 함(사용자 「모서리 지나갈때 너무 크게 움직임」 2026-12-26)
    const tokenCam = (k) => { const v = tokens[k]; if (!v) return [cx, cy]; const f = Math.max(Math.abs(v.x), Math.abs(v.y)) / (Math.hypot(v.x, v.y) || 1); return pt(v.x * f, v.y * f, .7); };
    /* ---------- 크기 · 누르기 ---------- */
    const xy = (e) => { const r = cv.getBoundingClientRect(); const k = cv.offsetWidth / (r.width || 1); return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }; // 판 그림이 커져 있어도 맞는 자리
    // pad: 화면 가장자리에서 비워 둘 px { l, r, t, b }
    function resize(pad = {}) {
      W = cv.offsetWidth || W; HH = cv.offsetHeight || HH; if (!cv.offsetWidth) return; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr);
      const l = pad.l || 0, rr = pad.r || 0, t = pad.t || 0, b = pad.b || 0, w = W - l - rr, h = HH - t - b, phone = HH < 520, top = phone ? 5.92 : 5.85, tall = phone ? (W < 780 ? 11.5 : 10.86) : 11.25; // 세로로 담는 길이: 올림픽 글자 끝(위) ~ START 칸 끝(아래). 휴대폰은 세로가 모자라 판이 작아지므로 아래 옆면을 화면 밖으로 보내고 꽉 채움(사용자 2026-12-26 「화면이 좀 작은 감이 아직 있다」 — 여백을 되돌리지 말 것, 칸 · 모서리 그림은 다 보임), 좁은 휴대폰은 현황판과 겹치지 않게 조금 작게
      U0 = Math.min(w / 18.75, h / tall); cx0 = l + w / 2; cy0 = t + U0 * top + (h - U0 * (phone ? tall : 11.25)) / 2; applyView();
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
    cv.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; const i = hit(...xy(e)); if (i !== hover) { hover = i; cv.style.cursor = i >= 0 && (!picks || picks.includes(i)) ? "pointer" : ""; if (picks && picks.includes(i) && opt.aim) opt.aim(i); ask(); } });
    cv.addEventListener("pointerleave", () => { hover = -1; ask(); });
    return { multAt: (i) => [multOf(T[i]), hotAt(i) ? 0 : olyAt(i) ? 1 : 2], card, ahead, fell(i) { const o = view && view.own[i]; had[i] = o ? Math.min(slots(T[i]).length, o.lv) : 0; delete pulse[i]; if (card) card.done(i); dirty = true; ask(); }, prepare, needs, arrive, bake, get steps() { return 1 + T.length; }, resize, setView, run, redraw(s) { if (s) view = s; settle(); dirty = true; ask(); }, hop, slide, fly, bus, hot, hotHold, relay, olyHold, drawCard, restack, clock, dice, clearDice, ring, miniBox, hideMini, raze, fade, rush, press, burst, coins, lift, gull, sink, cage, dive, feather, trade, warmPic: (l) => l.forEach(pict), fireworks, glow, float, puff, tileXY, here: (i) => here(T[i]), tokenXY, tokenCam,
      async grow(i, hit, first = 0) { // 새로 생긴 작은 건물이 하나씩 내려앉음. hit(몇 번째) = 땅에 닿는 순간, first = 첫 건물까지 기다림(그동안 안 보임)
        const h = had[i] || 0, n = Math.min(slots(T[i]).length, view && view.own[i] ? view.own[i].lv : 0), k = Math.max(1, n - h); this.pop(i); pulse[i] += first / speed; const t0 = pulse[i], to = (ms) => tween(Math.max(0, t0 + ms / speed - performance.now()) * speed, () => {}); // 그림이 닿는 순간과 먼지 · 소리가 어긋나지 않게 시작 시각을 기준으로 기다림
        for (let j = 0; j < k; j++) { const at0 = j * (TP.build + TP.buildGap) + TP.build; await to(at0 - 16); thud(i, j); hit(j); } await to((k - 1) * (TP.build + TP.buildGap) + TP.build + 120);
        if (rushing && pulse[i]) { delete pulse[i]; dirty = true; ask(); }
      },
      pop(i) { const n = Math.min(slots(T[i]).length, view && view.own[i] ? view.own[i].lv : 0), h = had[i] || 0; grow[i] = h === n ? 0 : Math.min(h, n); pulse[i] = performance.now(); dirty = true; ask(); }, pick(a, o) { picks = a; opt = o || {}; ask(); }, focus(i) { focus = i; ask(); }, speed(v) { speed = v; }, me(k) { if (me !== k) { me = k; dirty = true; ask(); } }, unit: () => U, center: () => [cx, cy], resetView, zoom: () => zoom, wait: (ms) => tween(ms, () => {}), hide(k) { if (tokens[k]) tokens[k].hide = true; ask(); },
      picking: () => !!picks, solo(list) { solo = list ? new Set(list) : null; ask(); } }; // 한 사람 땅만 밝게(js/holdings.js). null = 원래대로
  }
  CM.scene = { create };
  CM.money = (n) => CM.maps.won() ? (n * CM.maps.won()).toLocaleString("ko-KR") + "원" : (Math.abs(n) >= 10000 ? `${Math.floor(n / 10000)}억${n % 10000 ? " " + (n % 10000).toLocaleString("ko-KR") + "만" : ""}` : n.toLocaleString("ko-KR") + "만");
})(globalThis);
