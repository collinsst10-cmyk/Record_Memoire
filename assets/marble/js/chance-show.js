/**
 * CREW MARBLE — 찬스카드를 쓴 뒤 판 위에서 벌어지는 일(사용자 2026-12-26 「찬스카드의 효과는?」). 규칙 · 상태는 모름, 카드의 뜻이 그 칸에서 보이게만 함
 *   지진 갈라지고 내려앉음 · 외계인 건물이 비행접시로 빨려 올라감 · 정전 · 황사 · 전염병은 끝날 때까지 칸에 머묾 · 방패 · 천사가 막아 섬
 *   교환 깃발과 카드가 오감 · 매각 깃발이 뽑히고 비워짐 · 인수 새 깃발이 꽂힘 · 돈 원화 뭉치가 쏟아짐
 * make(s) 는 scene.js 가 자기 그리기 함수(s)를 넘겨 한 번 부름 → floor(건물 아래) · over(건물 위) · pose(건물 하나의 흔들림)를 매 장면 부르고, 나머지는 app.js 가 부름
 * 길이는 js/tempo.js 의 chance. 모두 s.tween 으로 흘러 화면을 누르면 넘어가고 빠르기 설정을 따름
 * 금지(사용자): 화면을 가로지르는 띠 · 납작한 아이콘과 화살표 · 끊긴 줄무늬 빛살 · 둥근 흰 빛 · 금화
 * 사용자가 만든 그림이 들어오면 ART 에 주소만 적음(없으면 코드로 그린 모양), 굽기 scripts/marble/chanceart.py
 */
(function (root) {
  const CM = root.CM, TP = CM.tempo, D = document;
  const ART = { ufo: "effects/chance/ufo.webp", shield: "effects/chance/shield.webp", wings: null }; // effects/chance/*.webp, 정사각형 · 투명 바탕
  const im = {}, get = (k, src) => { if (im[k]) return im[k].complete && im[k].naturalWidth ? im[k] : null; im[k] = new Image(); im[k].src = src; return null; };
  const clamp = (v) => Math.max(0, Math.min(1, v)), part = (u, a, b) => clamp((u - a) / (b - a)), out = (v) => 1 - Math.pow(1 - v, 3), io = (v) => (v < .5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v)), arc = (v) => Math.sin(clamp(v) * Math.PI);
  const rnd = (i, k) => { const v = Math.sin(i * 91.7 + k * 263.3) * 43758.5453; return v - Math.floor(v); }, many = (n, f) => { for (let i = 0; i < n; i++) f(i); };

  function make(s) {
    const { pt, at, quad, tween, T, seats } = s, shows = new Set(), poses = {}, cracks = {}, mood = {}, DEEP = s.DEEP, BAND = s.BAND; let ufo = null;
    const U = () => s.U(), mid = (i, z = 0) => pt(...at(T[i], 0, .24), z), many2 = (n, f) => many(s.low() ? Math.ceil(n / 2) : n, f);
    // 시간 u(0~1)에 맞춰 그리는 그림 하나. 아래(floor) · 위(over)
    const show = (ms, draw, under) => { const v = { u: 0, draw, under }; shows.add(v); return tween(ms, (u) => { v.u = u; }).then(() => { shows.delete(v); s.ask(); }); };

    /* ---------- 재료 ---------- */
    const tints = {};
    function cloud(n, tint) { // 사용자가 만든 구름 그림에 색을 입힘
      const k = n + tint; if (tints[k]) return tints[k]; const a = get("c" + n, `effects/cloud-${n}.webp`); if (!a) return null;
      const c = D.createElement("canvas"); c.width = 420; c.height = Math.round(420 * a.height / a.width); const g = c.getContext("2d"); g.drawImage(a, 0, 0, c.width, c.height); g.globalCompositeOperation = "source-atop"; g.globalAlpha = .72; g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height); return tints[k] = c;
    }
    const puff = (q, n, tint, x, y, w, al) => { const c = cloud(n, tint); if (!c || al <= .01) return; q.globalAlpha = al; const h = w * c.height / c.width; q.drawImage(c, x - w / 2, y - h / 2, w, h); q.globalAlpha = 1; };
    const dirt = (q, i, u, k = 1) => { const [x, y] = mid(i), r = U(); if (u <= 0 || u >= 1) return; many2(6, (n) => { const a = n / 6 * 6.28 + .4, e = out(u); puff(q, n % 3, "#b89668", x + Math.cos(a) * r * .75 * e * k, y + Math.sin(a) * r * .34 * e * k - r * .25 * e, r * (.5 + .7 * e) * k, .8 * (1 - u) * Math.min(1, u * 8)); }); };
    const ground = (q, i, col, al) => { const t = T[i]; q.globalAlpha = al; q.fillStyle = col; quad(q, t, -t.w / 2 + .03, t.w / 2 - .03, -DEEP / 2 + BAND, DEEP / 2 - .03); q.fill(); q.globalAlpha = 1; };
    function rocks(q, i, u) { if (u <= 0 || u >= 1) return; const [x, y] = mid(i), r = U(); many2(12, (n) => { const a = rnd(n, 1) * 6.28, d = r * (.35 + rnd(n, 2) * .75), h = r * (.5 + rnd(n, 3) * .9), z = r * (.05 + rnd(n, 4) * .07), px = x + Math.cos(a) * d * u, py = y + Math.sin(a) * d * .5 * u - 4 * h * u * (1 - u); q.save(); q.translate(px, py); q.rotate(u * 7 * (n % 2 ? 1 : -1) + n); q.globalAlpha = Math.min(1, (1 - u) * 3); q.fillStyle = "#8c7355"; q.beginPath(); q.moveTo(-z, -z * .5); q.lineTo(z * .2, -z); q.lineTo(z, 0); q.lineTo(z * .3, z * .9); q.lineTo(-z * .8, z * .5); q.fill(); q.fillStyle = "#cdb48c"; q.beginPath(); q.moveTo(-z, -z * .5); q.lineTo(z * .2, -z); q.lineTo(z, 0); q.lineTo(0, z * .05); q.fill(); q.restore(); }); }
    // 천이 나부끼는 큰 깃발. (x, y) = 깃대 아래, h = 높이, tip = 기울기
    function flag(q, x, y, h, col, now, tip = 0, al = 1) {
      q.save(); q.translate(x, y); q.rotate(tip); q.globalAlpha = al; const w = h * .62, c = h * .4, f = (v) => Math.sin(now / 130 - v * 5) * h * .045 * v; let g = q.createLinearGradient(-h * .03, 0, h * .03, 0); g.addColorStop(0, "#fff0bd"); g.addColorStop(.5, "#d9a43a"); g.addColorStop(1, "#8a5c14"); q.fillStyle = g; q.fillRect(-h * .025, -h, h * .05, h); q.beginPath(); q.arc(0, -h, h * .05, 0, 7); q.fill();
      const N = 14; for (let n = 0; n < N; n++) { const a = n / N, b = (n + 1.15) / N, l = Math.cos(now / 130 - a * 5); q.fillStyle = s.mix(col, l > 0 ? "#ffffff" : "#0b1a36", Math.abs(l) * .3); q.beginPath(); q.moveTo(a * w, -h * .96 + f(a)); q.lineTo(b * w, -h * .96 + f(b)); q.lineTo(b * w, -h * .96 + c + f(b)); q.lineTo(a * w, -h * .96 + c + f(a)); q.fill(); } q.restore();
    }
    const bundle = (q, x, y, z, n, turn, al = 1) => { const a = get("cash", CM.assets.cash); if (!a) return; const f = ((Math.floor(n) % 16) + 16) % 16, c = a.width / 16; q.save(); q.globalAlpha = al; q.translate(x, y); q.rotate(turn); q.drawImage(a, f * c, 0, c, a.height, -z / 2, -z / 2, z, z); q.restore(); };

    /* ---------- 끝날 때까지 칸에 머무는 것: 정전 · 황사 · 전염병(view.cuts) ---------- */
    const STAY = {
      blackout(q, i, v, now) { // 어둠이 내려앉고, 이따금 불이 들어오려다 꺼짐
        const [x, y] = mid(i), r = U(), k = (now / 2600 + rnd(i, 1)) % 1, blink = !s.calm() && (k > .93 && k < .955 || k > .97 && k < .98) ? .35 : 1, g = q.createRadialGradient(x, y - r * .35, r * .1, x, y - r * .35, r * 1.05); ground(q, i, "#07122b", .6 * v * blink);
        g.addColorStop(0, "#07122be6"); g.addColorStop(.62, "#07122b8c"); g.addColorStop(1, "#07122b00"); q.globalAlpha = .8 * v * blink; q.fillStyle = g; q.fillRect(x - r * 1.1, y - r * 1.4, r * 2.2, r * 2.1); q.globalAlpha = 1;
        if (blink < 1 && v > .6) { q.strokeStyle = "#ffe27a"; q.lineWidth = Math.max(1, r * .03); q.lineJoin = "round"; q.beginPath(); const a = rnd(Math.floor(now / 2600), i) * 1.2 - .6; many(5, (n) => q.lineTo(x + a * r + (n % 2 ? .09 : -.04) * r, y - r * (.75 - n * .13))); q.stroke(); }
      },
      "yellow-dust"(q, i, v, now) { // 누런 먼지가 한쪽으로 흐름
        const [x, y] = mid(i), r = U(); ground(q, i, "#c99a45", .42 * v);
        many2(5, (n) => { const u = (now / 5200 + n / 5) % 1; puff(q, n % 3, n % 2 ? "#d8a94e" : "#c08f3c", x + (u - .5) * r * 1.5, y - r * (.12 + rnd(n, 5) * .55), r * (.95 + rnd(n, 6) * .35), .78 * v * arc(u)); });
        q.fillStyle = "#8f6420"; many2(12, (n) => { const u = (now / 1500 + rnd(n, 7)) % 1; q.globalAlpha = .7 * v * arc(u); q.beginPath(); q.ellipse(x + (u - .5) * r * 1.6, y - r * (rnd(n, 8) * .9 - .1) + Math.sin(u * 7 + n) * r * .06, r * .035, r * .014, 0, 0, 7); q.fill(); }); q.globalAlpha = 1;
      },
      epidemic(q, i, v, now) { // 초록 안개가 바닥에 깔리고 방울이 피어오름
        const [x, y] = mid(i), r = U(); ground(q, i, "#4f9a55", .42 * v);
        many2(4, (n) => { const a = now / 3400 + n * 1.57; puff(q, n % 3, n % 2 ? "#79b85a" : "#4f9d6c", x + Math.cos(a) * r * .4, y + Math.sin(a) * r * .16 - r * .02, r * 1.05, .66 * v); });
        many2(7, (n) => { const u = (now / 2900 + rnd(n, i)) % 1, z = r * (.045 + rnd(n, 3) * .05), px = x + (rnd(n, 4) - .5) * r * 1.05 + Math.sin(u * 6 + n) * r * .07, py = y + r * .15 - u * r * 1.15, g = q.createRadialGradient(px - z * .35, py - z * .4, 0, px, py, z); g.addColorStop(0, "#efffc4"); g.addColorStop(.45, "#8fd05a"); g.addColorStop(1, "#2f7a3d"); q.globalAlpha = .9 * v * arc(u); q.fillStyle = g; q.beginPath(); q.arc(px, py, z, 0, 7); q.fill(); }); q.globalAlpha = 1;
      },
    };
    function stay(q, now) { // 새로 생기면 서서히 짙어지고, 풀리면 걷힘
      const on = {}, view = s.view(); if (view && view.phase !== "end") (view.cuts || []).forEach((c) => STAY[c.id] && c.tiles.forEach((i) => { on[c.id + ":" + i] = [c.id, i]; }));
      for (const k in on) if (!mood[k]) mood[k] = { id: on[k][0], i: on[k][1], v: 0, t: now };
      Object.keys(mood).sort((a, b) => T[mood[a].i].c[0] - T[mood[a].i].c[1] - T[mood[b].i].c[0] + T[mood[b].i].c[1]).forEach((k) => { const m = mood[k], dt = Math.min(80, now - m.t) / 700; m.t = now; m.v = s.still ? (on[k] ? 1 : 0) : clamp(m.v + (on[k] ? dt : -dt)); if (!m.v && !on[k]) { delete mood[k]; return; } if (m.v < 1) s.ask(); q.save(); STAY[m.id](q, m.i, m.v, now); q.restore(); });
    }

    /* ---------- 지진 ---------- */
    // 가운데에서 다섯 갈래로 갈라짐: 끝으로 갈수록 가늘고, 빛을 받는 쪽 모서리가 밝음
    function crack(q, i, c) {
      const t = T[i], w = t.w / 2 - .06, r = U(); q.save(); q.lineJoin = "round"; q.globalAlpha = c.a;
      many(5, (n) => { const a = n * 1.257 + rnd(i, n) * .7, P = [[0, .22]]; many(5, (k) => { const d = (k + 1) * .19, b = a + (rnd(n * 7 + k, i) - .5) * 1.1; P.push([Math.max(-w, Math.min(w, Math.cos(b) * d * 1.05)), Math.max(-DEEP / 2 + BAND + .04, Math.min(DEEP / 2 - .06, .22 + Math.sin(b) * d))]); });
        const Q = P.map((p) => pt(...at(t, ...p))), L = c.g * 5, half = (k) => r * .062 * (1 - k / 5.4), side = (sg) => Q.filter((_, k) => k <= Math.ceil(L)).map((p, k, a) => { const e = k > L ? L - k + 1 : 1, b = a[Math.max(0, k - 1)], x = b[0] + (p[0] - b[0]) * e, y = b[1] + (p[1] - b[1]) * e; return [x, y + sg * half(k) * .8]; });
        const line = (dy) => { q.beginPath(); side(-1).forEach((p) => q.lineTo(p[0], p[1] + dy)); side(1).reverse().forEach((p) => q.lineTo(p[0], p[1] + dy)); q.closePath(); };
        q.fillStyle = q.strokeStyle = "#f2dfb4"; q.lineWidth = r * .02; line(r * .022); q.fill(); q.stroke(); q.fillStyle = q.strokeStyle = "#3a2616"; q.lineWidth = r * .012; line(0); q.fill(); q.stroke(); }); q.restore();
    }
    async function quake(i, hit) { // 흔들리다 갈라지고 → 맨 위 단계 건물이 땅속으로 내려앉음
      const c = cracks[i] = { g: 0, a: 1 }, ms = TP.chance.quake; let sank = false; const p = poses[i] = { x: 0, down: 0, tip: 0 };
      await show(ms, (q, u) => { c.g = out(part(u, .1, .5)); const k = u < .5 ? part(u, 0, .35) : 1 - part(u, .75, 1); p.x = Math.sin(u * ms / 17) * .055 * k; p.down = Math.pow(part(u, .46, .8), 1.6); p.tip = Math.sin(u * ms / 60) * .05 * p.down; if (u > .46 && !sank) { sank = true; hit(); } rocks(q, i, part(u, .46, .9)); dirt(q, i, part(u, .5, 1), 1.15); }); if (!sank) hit();
      p.x = 0; p.gone = true; tween(1500, (u) => { c.a = 1 - part(u, .35, 1); }).then(() => { if (cracks[i] === c) delete cracks[i]; });
    }
    /* ---------- 외계인 침공 ---------- */
    function saucer(q, now) {
      const r = U(), { x, y, a, i, beam } = ufo, w = r * 1.15; if (beam > 0 && i != null) { // 빛기둥: 접시 아래에서 칸 바닥까지, 가장자리로 갈수록 옅게
        const [bx, by] = mid(i); many(4, (n) => { const k = 1 - n * .2, g = q.createLinearGradient(0, y, 0, by); g.addColorStop(0, "#9dffd8"); g.addColorStop(1, "#4fe0b833"); q.globalAlpha = beam * .2; q.fillStyle = g; q.beginPath(); q.moveTo(x - w * .26 * k, y + w * .1); q.lineTo(x + w * .26 * k, y + w * .1); q.lineTo(bx + r * .62 * k, by); q.ellipse(bx, by, r * .62 * k, r * .3 * k, 0, 0, Math.PI); q.closePath(); q.fill(); });
        q.strokeStyle = "#c9ffe9"; q.lineWidth = Math.max(1, r * .025); many(3, (n) => { const v = 1 - (now / 900 + n / 3) % 1, px = bx + (x - bx) * (1 - v), py = by + (y - by) * (1 - v); q.globalAlpha = beam * .7 * v; q.beginPath(); q.ellipse(px, py, r * (.26 + .34 * v), r * (.1 + .18 * v), 0, 0, 7); q.stroke(); }); }
      q.globalAlpha = a; const art = ART.ufo && get("ufo", ART.ufo); if (art) { q.drawImage(art, x - w * 1.08, y - w * 1.08, w * 2.16, w * 2.16); q.globalAlpha = 1; return; }
      const E = (dy, rx, ry, f) => { q.fillStyle = f; q.beginPath(); q.ellipse(x, y + dy * w, rx * w, ry * w, 0, 0, 7); q.fill(); }, L = (a0, b, c0) => { const g = q.createLinearGradient(x - w, y - w * .3, x + w * .8, y + w * .3); g.addColorStop(0, a0); g.addColorStop(.5, b); g.addColorStop(1, c0); return g; };
      E(.13, .62, .2, L("#7d8ca8", "#3d4a68", "#1b2440")); E(.17, .27, .085, "#c8ffe8"); E(.03, 1, .3, L("#b9c6da", "#66748f", "#2a3452")); E(-.03, 1, .29, L("#ffffff", "#b4c0d6", "#5e6b8a")); E(-.07, .72, .19, L("#dfe8f5", "#8d9bb6", "#46526f"));
      const g = q.createRadialGradient(x - w * .14, y - w * .36, 0, x, y - w * .16, w * .46); g.addColorStop(0, "#f2fffb"); g.addColorStop(.35, "#7fe3cf"); g.addColorStop(1, "#1c6f78"); q.fillStyle = g; q.beginPath(); q.ellipse(x, y - w * .1, w * .4, w * .1, 0, 0, Math.PI); q.ellipse(x, y - w * .1, w * .4, w * .36, 0, Math.PI, Math.PI * 2); q.fill();
      many(9, (n) => { const b = Math.PI * (n + .5) / 9, px = x + Math.cos(b) * w * .87, py = y + w * .0 + Math.sin(b) * w * .235, on = (Math.floor(now / 130) + n) % 3 === 0; q.fillStyle = on ? "#fff3a8" : "#e79a3c"; q.beginPath(); q.ellipse(px, py, w * .05, w * .034, 0, 0, 7); q.fill(); }); q.globalAlpha = 1;
    }
    const above = (i) => { const [x, y] = mid(i); return [x, Math.max(U() * .75, y - U() * 2.35)]; };
    async function abduct(i, hit) { // 비행접시가 다가와 맨 위 단계 건물을 빛기둥으로 끌어올림
      const [x1, y1] = above(i), first = !ufo, from = ufo ? [ufo.x, ufo.y] : [x1 + U() * 7, y1 - U() * 4]; ufo = Object.assign(ufo || { a: 0, beam: 0 }, { i });
      await tween(first ? TP.chance.ufoIn : TP.chance.ufoNext, (u) => { const e = out(u); ufo.x = from[0] + (x1 - from[0]) * e; ufo.y = from[1] + (y1 - from[1]) * e - (first ? 0 : arc(u) * U() * .4); ufo.a = Math.min(1, ufo.a + .2); }); ufo.x = x1; ufo.y = y1; ufo.a = 1; hit();
      const p = poses[i] = { x: 0, up: 0, tip: 0 }; await tween(TP.chance.abduct, (u) => { ufo.beam = Math.min(1, u * 6) * (1 - part(u, .85, 1)); const v = part(u, .16, .84); p.up = v * v; p.x = Math.sin(u * 60) * .02 * (1 - v); p.tip = Math.sin(u * 9) * .16 * v; ufo.y = y1 + Math.sin(u * 8) * U() * .05; }); ufo.beam = 0; p.gone = true;
    }
    async function leave() { if (!ufo) return; const [x, y] = [ufo.x, ufo.y]; await tween(TP.chance.ufoIn * .8, (u) => { const e = u * u * u; ufo.x = x - U() * .5 * arc(u) - U() * 9 * e; ufo.y = y - U() * 5 * e; ufo.a = 1 - part(u, .8, 1); }); ufo = null; s.ask(); }

    /* ---------- 통행료를 줄이는 카드가 걸리는 순간 ---------- */
    async function strike(id, tiles) { // 그 뒤에는 stay 가 이어받음
      if (id === "yellow-dust") return show(TP.chance.dust, (q, u) => tiles.forEach((i) => { const [x, y] = mid(i), r = U(); many2(9, (n) => { const v = clamp(u * 1.5 - rnd(n, 1) * .45); puff(q, n % 3, n % 2 ? "#dcae54" : "#b98736", x + (v * 2 - 1) * r * 2.3, y - r * (rnd(n, 2) * 1.3 - .25) - arc(v) * r * .2, r * (1.1 + rnd(n, 3) * .7), .85 * arc(v)); }); }));
      if (id === "epidemic") return show(TP.chance.germ, (q, u) => { const [x0, y0] = mid(tiles[0]); tiles.forEach((i, m) => { const [x, y] = mid(i), r = U(); many2(6, (n) => { const v = part(u, m * .12, .7 + m * .12), a = n / 6 * 6.28, e = out(v); puff(q, n % 3, n % 2 ? "#86c25c" : "#4b9a66", x0 + (x - x0) * e + Math.cos(a) * r * .8 * e, y0 + (y - y0) * e + Math.sin(a) * r * .34 * e - r * .2, r * (.5 + e * .8), .8 * arc(v)); }); }); });
      return show(TP.chance.dark, (q, u) => tiles.forEach((i) => { const on = [[0, .1], [.18, .24], [.32, .36], [.44, 1]].some(([a, b]) => u >= a && u < b); if (on) ground(q, i, "#07122b", .55); if (u < .44) { const [x, y] = mid(i), r = U(); q.fillStyle = "#ffe27a"; many2(10, (n) => { const v = (u / .44 * 1.6 + rnd(n, 1)) % 1, a = rnd(n, 2) * 6.28; q.globalAlpha = 1 - v; q.beginPath(); q.arc(x + Math.cos(a) * r * .6 * v, y - r * .6 + Math.sin(a) * r * .3 * v + v * v * r * .7, r * .035 * (1 - v * .6), 0, 7); q.fill(); }); q.globalAlpha = 1; } }));
    }

    /* ---------- 방어 ---------- */
    function shieldPath(q, z) { q.beginPath(); q.moveTo(0, -z * .62); q.bezierCurveTo(z * .2, -z * .5, z * .38, -z * .46, z * .5, -z * .46); q.bezierCurveTo(z * .53, z * .06, z * .36, z * .42, 0, z * .66); q.bezierCurveTo(-z * .36, z * .42, -z * .53, z * .06, -z * .5, -z * .46); q.bezierCurveTo(-z * .38, -z * .46, -z * .2, -z * .5, 0, -z * .62); q.closePath(); }
    function shield(q, x, y, z, turn, shine) {
      const art = ART.shield && get("shield", ART.shield); q.save(); q.translate(x, y); q.scale(Math.cos(turn), 1); if (art) { q.drawImage(art, -z * .7, -z * .7, z * 1.4, z * 1.4); q.restore(); return; }
      const g = (a, b, c) => { const v = q.createLinearGradient(-z * .5, -z * .6, z * .45, z * .55); v.addColorStop(0, a); v.addColorStop(.5, b); v.addColorStop(1, c); return v; };
      for (let n = 9; n > 0; n--) { q.save(); q.translate(n * z * .013, n * z * .009); shieldPath(q, z); q.fillStyle = n > 6 ? "#1b2747" : "#56647f"; q.fill(); q.restore(); } // 두께
      shieldPath(q, z); q.fillStyle = g("#ffffff", "#aebbd0", "#5d6b87"); q.fill(); shieldPath(q, z * .87); q.fillStyle = "#13294f"; q.fill(); shieldPath(q, z * .83); q.fillStyle = g("#6fb4ff", "#2467c9", "#0f3278"); q.fill();
      q.save(); shieldPath(q, z * .83); q.clip(); q.fillStyle = "#04153a40"; q.fillRect(0, -z, z, z * 2); q.fillStyle = "#ffffff40"; q.fillRect(-z * .012, -z, z * .024, z * 2); const sx = (shine * 2.4 - 1.2) * z; q.transform(1, 0, -.45, 1, 0, 0); q.fillStyle = "#ffffff66"; q.fillRect(sx, -z, z * .16, z * 2); q.fillStyle = "#ffffff33"; q.fillRect(sx + z * .21, -z, z * .05, z * 2); q.restore(); q.restore();
    }
    function wings(q, x, y, z, open, al) { // 깃털이 세 겹으로 펼쳐지는 흰 날개
      const art = ART.wings && get("wings", ART.wings); q.save(); q.globalAlpha = al; if (art) { const w = z * 2.4 * (.45 + .55 * open); q.drawImage(art, x - w / 2, y - w / 2, w, w); q.restore(); return; }
      [-1, 1].forEach((sd) => { q.save(); q.translate(x + sd * z * .1, y); q.scale(sd, 1); [[9, 1.18, "#c7d8ee"], [8, .86, "#dfeaf8"], [7, .54, "#ffffff"]].forEach(([n, len, dark]) => { for (let k = 0; k < n; k++) { const v = k / (n - 1), a = 1.15 - (.25 + open * 2) * (1 - v * .72) + v * .25, L = z * len * (1 - v * .42); q.save(); q.translate(z * .34 * (1 - v) * open, -z * .18 * (1 - v) * open + v * z * .12); q.rotate(a); const g = q.createLinearGradient(0, 0, L, 0); g.addColorStop(0, "#ffffff"); g.addColorStop(1, dark); q.fillStyle = g; q.strokeStyle = "#8fa9cb80"; q.lineWidth = Math.max(.6, z * .008); q.beginPath(); q.moveTo(0, -z * .05); q.bezierCurveTo(L * .4, -z * .13, L * .86, -z * .1, L, z * .01); q.bezierCurveTo(L * .8, z * .1, L * .35, z * .1, 0, z * .05); q.closePath(); q.fill(); q.stroke(); q.restore(); } }); q.restore(); }); q.restore();
    }
    // 날아온 기운이 방패 · 날개에 부딪혀 튕겨 나감. id = shield | angel
    function guard(i, id, hit) {
      let done = false; const angel = id === "angel";
      return show(TP.chance.guard, (q, u) => {
        const [x0, y0] = mid(i), r = U(), x = x0, y = y0 - r * .5, inn = out(part(u, 0, .24)), off = 1 - part(u, .86, 1), k = part(u, .38, .62), back = arc(k) * (1 - k) * r * .16; if (u > .38 && !done) { done = true; hit(); }
        q.save(); q.globalAlpha = Math.min(1, inn * 2) * off; if (angel) wings(q, x, y - r * .1 - back, r * 1.25, inn * (1 + .06 * Math.sin(u * 14)), Math.min(1, inn * 2) * off); else shield(q, x + back, y - (1 - inn) * r * 1.6 + back * .5, r * 1.5 * (1 + (1 - inn) * .3), (1 - inn) * 1.2 - .16, part(u, .5, .82)); q.restore();
        const s0 = [x - r * 3.2, y - r * 2.4], tail = (a, b, fade) => many(12, (n) => { const v = n / 12, px = a[0] + (b[0] - a[0]) * v, py = a[1] + (b[1] - a[1]) * v, z = r * .2 * (1 - v), g = q.createRadialGradient(px, py, 0, px, py, z * 1.7); g.addColorStop(0, n < 3 ? "#ffd98a" : "#ff7a3a"); g.addColorStop(.5, "#d93a2acc"); g.addColorStop(1, "#7a122000"); q.globalAlpha = (1 - v) * fade; q.fillStyle = g; q.fillRect(px - z * 2, py - z * 2, z * 4, z * 4); });
        const f = part(u, .16, .38), hx = x - r * .28, hy = y - r * .2; if (f > 0 && f < 1) { const v = f * f, p = [s0[0] + (hx - s0[0]) * v, s0[1] + (hy - s0[1]) * v]; tail(p, [p[0] - r * .9, p[1] - r * .65], 1); }
        const b = part(u, .38, .66); if (b > 0 && b < 1) { const p = [hx - r * 2.2 * b, hy - r * 1.2 * b + r * 2.4 * b * b]; tail(p, [p[0] + r * .5 * (1 - b), p[1] + r * .3 * (1 - b)], 1 - b); many2(16, (n) => { const a = 2.4 + rnd(n, 1) * 2.9, d = r * (.5 + rnd(n, 2) * 1.2) * out(b); q.globalAlpha = 1 - b; q.strokeStyle = n % 3 ? angel ? "#fff1b8" : "#bfe2ff" : "#ffb35a"; q.lineWidth = r * .035 * (1 - b) + .5; q.beginPath(); q.moveTo(hx + Math.cos(a) * d, hy + Math.sin(a) * d); q.lineTo(hx + Math.cos(a) * d * .72, hy + Math.sin(a) * d * .72); q.stroke(); }); }
        q.globalAlpha = 1;
      });
    }

    /* ---------- 주인이 바뀌는 카드 ---------- */
    // 깃발(과 도시 카드)이 칸에서 칸으로 날아가 꽂힘. L = [{ from, to, color, card }]
    function carry(L, ms) {
      return show(ms, (q, u, now) => L.forEach((f, n) => {
        const a = f.from, b = f.to, r = U(), up = out(part(u, 0, .16)), v = io(part(u, .14, .82)), d = part(u, .82, 1), bow = (n ? -1 : 1) * Math.hypot(b[0] - a[0], b[1] - a[1]) * .16, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, x = a[0] + dx * v - dy / len * bow * arc(v), y = a[1] + dy * v + dx / len * bow * arc(v) - r * (.5 * up * (1 - d * d) + .9 * arc(v)), z = r * (1.15 + .35 * arc(v)) * (1 - d * .3), c = f.card && get("k:" + f.card, f.card), tip = Math.max(-.35, Math.min(.35, dx / len * .35)) * arc(v);
        if (c && u < .9) { const h = z * 1.25, w = h * 2 / 3; q.save(); q.globalAlpha = up * (1 - part(u, .8, .9)); q.translate(x - z * .34, y - h * .52); q.rotate(-.16 + tip); q.fillStyle = "#020a1a55"; q.fillRect(-w / 2 + r * .05, -h / 2 + r * .08, w, h); q.fillStyle = "#c9b98f"; q.fillRect(-w / 2 + r * .025, -h / 2 + r * .035, w, h); q.fillStyle = "#fffaf0"; q.fillRect(-w / 2, -h / 2, w, h); q.fillStyle = f.color; q.fillRect(-w * .45, -h * .467, w * .9, h * .934); q.drawImage(c, -w * .4, -h * .433, w * .8, h * .867); q.restore(); }
        flag(q, x, y, z, f.color, now, tip, up);
      }));
    }
    const seatColor = (k) => seats[k].color;
    const swap = (a, b, ca, cb) => carry([{ from: mid(a), to: mid(b), color: seatColor(ca.seat), card: ca.card }, { from: mid(b), to: mid(a), color: seatColor(cb.seat), card: cb.card }], TP.chance.swap);
    function plant(i, seat) { const [x, y] = mid(i), col = seatColor(seat); return show(TP.chance.plant, (q, u, now) => { const v = part(u, 0, .42), z = U() * 1.7, w = part(u, .42, .8); flag(q, x, y - (1 - v * v) * U() * 4, z * (1 - part(u, .82, 1) * .35), col, now, w > 0 ? Math.sin(w * 18) * .13 * (1 - w) : 0, Math.min(1, v * 4) * (1 - part(u, .86, 1))); dirt(q, i, part(u, .42, 1), .9); }); }
    // 옛 깃발이 뽑혀 날아가고(all 이면 건물도 모두 내려앉음)
    function pull(i, seat, all, hit) {
      const [x, y] = mid(i), col = seatColor(seat); let done = false; const p = all ? (poses[i] = { x: 0, down: 0, tip: 0, all: true }) : null;
      return show(all ? TP.chance.sell : TP.chance.pull, (q, u, now) => { const v = part(u, all ? .3 : .15, all ? .75 : .95), r = U(); if (p) { p.x = Math.sin(u * 90) * .035 * arc(part(u, .05, .9)); p.down = Math.pow(part(u, .25, .8), 1.5); dirt(q, i, part(u, .3, 1), 1.3); } if (u > .28 && !done) { done = true; hit && hit(); } if (v < 1) flag(q, x + r * 1.9 * v, y - r * 2.6 * v + r * 1.7 * v * v, r * 1.25, col, now, Math.sin(Math.min(1, u * 5) * 9) * .1 * (1 - v) + v * 2.6, Math.min(1, u * 8) * (1 - part(v, .65, 1))); }).then(() => { if (p) p.gone = true; });
    }

    /* ---------- 돈 ---------- */
    function rain(at0, n, wide, ms) { // 원화 뭉치가 쏟아져 튀어 오르고 쌓임. at0 = 닿는 자리(화면 px), wide = 퍼지는 너비(U)
      return show(ms, (q, u) => { const r = U(); many(n, (k) => { const a = rnd(k, 1), v = part(u, a * .55, a * .55 + .34), x = at0[0] + (rnd(k, 2) - .5) * r * wide, y1 = at0[1] + (rnd(k, 3) - .35) * r * wide * .28, z = r * (.62 + rnd(k, 4) * .34), b = part(u, a * .55 + .34, a * .55 + .5); if (v <= 0) return; const y = v < 1 ? y1 - (1 - v * v) * (r * 5 + at0[1] * .4) : y1 - arc(b) * r * .22; bundle(q, x, y, z, v < 1 ? v * 26 + k : k, (rnd(k, 5) - .5) * 1.2 + (1 - v) * 2, 1 - part(u, .92, 1)); }); });
    }

    /* ---------- scene.js 가 매 장면 부르는 것 ---------- */
    return {
      floor(q, now) { Object.keys(cracks).forEach((i) => crack(q, +i, cracks[i])); shows.forEach((v) => { if (v.under) { q.save(); v.draw(q, v.u, now); q.restore(); } }); },
      over(q, now) { stay(q, now); shows.forEach((v) => { if (!v.under) { q.save(); v.draw(q, v.u, now); q.restore(); } }); if (ufo && ufo.x != null) { q.save(); saucer(q, now); q.restore(); } },
      // 건물 하나(k 번째, 모두 n)를 그리기 바로 전. false = 그리지 않음, null = 그대로. draw 는 원래 그리기
      pose(q, i, k, n, x, y, draw) {
        const p = poses[i]; if (!p) return false; const r = U(), me = p.all || k === n - 1; q.save(); q.translate(p.x * r, 0);
        if (!me) { draw(); q.restore(); return true; } if (p.gone) { q.restore(); return true; }
        if (p.down) { q.beginPath(); q.rect(x - r * 2, y - r * 4, r * 4, r * 4.08); q.clip(); q.translate(0, p.down * r * 1.25); }
        if (p.up) { q.globalAlpha = 1 - part(p.up, .82, 1); const [ux, uy] = [ufo ? ufo.x : x, ufo ? ufo.y : y - r * 2.3], z = 1 - .72 * p.up; q.translate((ux - x) * p.up, (uy - y + r * .25) * p.up); q.translate(x, y); q.scale(z, z); q.translate(-x, -y); }
        if (p.tip) { q.translate(x, y); q.rotate(p.tip); q.translate(-x, -y); } draw(); q.restore(); return true;
      },
      done(i) { delete poses[i]; }, reset() { shows.clear(); [poses, cracks, mood].forEach((o) => { for (const k in o) delete o[k]; }); ufo = null; },
      quake, abduct, leave, strike, guard, swap, plant, pull, rain, warm() { many(3, (n) => get("c" + n, `effects/cloud-${n}.webp`)); get("cash", CM.assets.cash); Object.keys(ART).forEach((k) => ART[k] && get(k, ART[k])); }, warmCard: (src) => src && get("k:" + src, src),
    };
  }
  // 보관하거나 쓴 카드가 현황판과 판 사이를 오감. html = 작은 카드(cards.js 의 front), from · to = 화면 자리. use 면 크게 보인 뒤 접히며 사라짐
  function fly(html, from, to, use) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || D.hidden) return CM.stage.wait(120); const e = D.createElement("div"), rate = CM.pop.rate(), ms = TP.chance[use ? "use" : "keep"] / rate; e.className = "cfly"; e.innerHTML = html; D.body.append(e);
    const m = (p, z, r) => `translate(${p[0]}px, ${p[1]}px) translate(-50%, -50%) rotate(${r}deg) scale(${z})`, up = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - innerHeight * .08];
    const F = use ? [{ transform: m(from, .12, -20), opacity: 0 }, { transform: m(from, .3, -10), opacity: 1, offset: .12 }, { transform: m(to, 1, 0), offset: .42, easing: "ease-out" }, { transform: m(to, 1.05, 0), opacity: 1, offset: .8 }, { transform: m(to, 1.3, 0), opacity: 0 }] : [{ transform: m(from, 1, 0), opacity: 1 }, { transform: m(up, .8, 8), offset: .45 }, { transform: m(to, .16, 0), opacity: 1, offset: .94 }, { transform: m(to, .1, 0), opacity: 0 }];
    e.animate(F, { duration: ms, easing: "cubic-bezier(.45, .05, .4, 1)", fill: "both" }); return CM.stage.wait(ms).then(() => e.remove());
  }
  CM.chanceShow = { make, fly, ART };
})(globalThis);
