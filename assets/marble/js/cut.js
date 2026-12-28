/**
 * CREW MARBLE — 짧은 컷신: 인기 여행지 지정 · 올림픽 개최 · 1등 추격전 시작(사용자 2026-12-28 「올림픽이랑 핫플레이스 효과 부분 개선해줘. 지금은 조잡해」 「컷신이 필요한 곳은 넣어도됨」 「독보적인 1등이 정해지면 그것도 뭔가의 연출이나 효과를 넣어줘」)
 *   판 가운데로 황동 테를 두른 에나멜 띠가 열리고, 오른쪽에 비스듬히 자른 큰 그림, 왼쪽에 글자. 그림은 게임에 있는 것만 씀
 *   hot   도시 그림 세 장이 위아래에서 번갈아 꽂히며 아래에서 주황빛이 올라옴
 *   oly   개최 도시 그림 앞에 경기장이 솟고 연 사람이 뛰어 들어옴. 탐조등 · 불꽃
 *   chase 1등 칸이 크게 서고 나머지가 오른쪽에서 비집고 들어와 조금씩 다가옴 → 「현상금」 도장. 1등을 놀리는 말은 쓰지 않음
 * canvas 한 장: film() 이 시각 t 의 한 장면을 그리는 순수 함수라 scripts/marble/cutfilm.cjs 로 브라우저 없이 그대로 영상을 뽑아 볼 수 있음
 * 규칙 · 상태는 모름. 부르는 것은 app.js, 길이는 js/tempo.js 의 cut, 켜져 있는 동안의 1등 표시는 css/cut.css. 자주 일어나는 일에는 쓰지 말 것. 누르면 바로 걷힘(stage.js)
 */
(function (root) {
  const CM = root.CM, TAU = Math.PI * 2, LEN = 2200, SHUT = 240; // 아래 시각은 모두 LEN 기준(ms). 실제 길이에 맞춰 통째로 빠르게 · 느리게
  const lim = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, u) => a + (b - a) * u, at = (t, a, ms) => lim((t - a) / ms);
  const out = (u) => 1 - (1 - u) ** 3, back = (u, k = 1.4) => 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2, slam = (u) => (u < .62 ? (u / .62) ** 3 : 1), rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const FACE = '"Do Hyeon Latin", "Do Hyeon", "Apple SD Gothic Neo", sans-serif', SHOW = '"Black Han Sans", "Do Hyeon Latin", "Do Hyeon", sans-serif', NAME = '"Bebas Neue", sans-serif';
  const GOLD = [[0, "#fff6cf"], [.34, "#f3d488"], [.52, "#d9a945"], [.56, "#fff1bf"], [.72, "#e2b354"], [1, "#a9752a"]], SILVER = [[0, "#ffffff"], [.4, "#dbe6fa"], [.53, "#a9bcdd"], [.57, "#ffffff"], [.76, "#c6d5ee"], [1, "#8297bd"]];
  const RIM = [[0, "#7d5a24"], [.18, "#f2dca2"], [.36, "#c39a4e"], [.52, "#fff3bd"], [.68, "#b98f47"], [.86, "#e6cc8c"], [1, "#7d5a24"]];
  const HIT = { hot: [330, 470, 610], oly: [430, 640, 1000], chase: [380, 700, 1010] }; // 그림이 닿는 순간: 도시 셋 · 경기장, 사람, 불꽃 · 1등, 쫓는 사람들, 도장

  /** 한 편을 준비해 draw(c, t, shut) 를 돌려줌. o = cut() 과 같음, im = { cards, place, who, foes } 그림, W · H 화면(css px), k 배율, mk(w, h) 빈 canvas, pad = [왼쪽, 오른쪽] 노치 */
  function film(o, im, W, H, k, mk, pad = [0, 0]) {
    const tall = W < H * 1.1, B = Math.round(tall ? Math.min(H * .8, W * 1.2) : Math.min(H * .8, W * .37, 620)), top = Math.round((H - B) / 2), kind = o.kind, warm = { hot: "#ff8a2b", oly: "#ffd36b", chase: "#cfe0ff" }[kind], metal = kind === "chase" ? SILVER : GOLD;
    const PH = tall ? B * .51 : B, U = tall ? PH : B, S = PH * .2, AX = tall ? -S : W * .4, AW = W - AX, TX = tall ? W * .06 : pad[0] + Math.max(18, W * .034), TW = tall ? W * .88 : AX + S * .3 - TX; // PH 그림 높이, U 글자 크기의 기준, S 비스듬한 정도, AX 그림이 시작하는 왼쪽 아래, TX · TW 글자 자리
    const layer = (w, h, f) => { const c = mk(Math.max(1, Math.ceil(w * k)), Math.max(1, Math.ceil(h * k))), q = c.getContext("2d"); q.scale(k, k); f(q); return { c, w, h }; };
    const put = (c, l, x, y, w = l.w, h = l.h) => c.drawImage(l.c, x, y, w, h), ramp = (q, x0, y0, x1, y1, st) => { const g = q.createLinearGradient(x0, y0, x1, y1); st.forEach(([a, b]) => g.addColorStop(a, b)); return g; };
    const para = (q, x, y, w, h, s) => { q.beginPath(); q.moveTo(x + s, y); q.lineTo(x + s + w, y); q.lineTo(x + w, y + h); q.lineTo(x, y + h); q.closePath(); };
    const glow = (c, x, y, r, col, a) => { if (a <= .004) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + "00"); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };

    /* ---------- 미리 구워 두는 겹 ---------- */
    const band = layer(W, B, (q) => {
      q.fillStyle = ramp(q, 0, 0, W, 0, [[0, "#0c2047"], [.34, "#1c4080"], [.7, "#132d5e"], [1, "#0a1b3e"]]); q.fillRect(0, 0, W, B);
      q.fillStyle = ramp(q, 0, 0, 0, B, [[0, "#ffffff26"], [.3, "#ffffff08"], [.31, "#ffffff00"], [.8, "#06122e00"], [1, "#06122e80"]]); q.fillRect(0, 0, W, B);
      q.strokeStyle = "#e6cc8c"; q.globalAlpha = .1; q.lineWidth = 1; const cx = TX + TW * .36, cy = B * 1.02; for (let i = 0; i < 40; i++) { const a = Math.PI + (i + .5) / 40 * Math.PI; q.beginPath(); q.moveTo(cx + Math.cos(a) * B * .2, cy + Math.sin(a) * B * .2); q.lineTo(cx + Math.cos(a) * W, cy + Math.sin(a) * W); q.stroke(); } // 에나멜 아래 새긴 부챗살
    });
    const rail = layer(W, 5, (q) => { q.fillStyle = "#06122e"; q.fillRect(0, 0, W, 5); q.fillStyle = ramp(q, 0, 0, W, 0, RIM); q.fillRect(0, 1, W, 3); q.fillStyle = "#fff8"; q.fillRect(0, 1, W, .8); });
    // 비스듬한 그림 한 칸: pic 을 채우고 이름을 얹고 황동 테를 두름. 겹의 크기는 (w + S) × PH
    const slab = (w, fill, name, edge = metal, off = 0) => layer(w + S + 4, PH, (q) => {
      q.save(); para(q, 2, 0, w, PH, S); q.clip(); fill(q); if (name) { q.fillStyle = ramp(q, 0, PH * .62, 0, PH, [[0, "#0a1b3e00"], [.55, "#0a1b3eb8"], [1, "#0a1b3ef2"]]); q.fillRect(0, PH * .62, w + S + 4, PH * .4); } q.restore();
      q.lineWidth = 3; q.strokeStyle = "#06122e"; line(q, 2, w); q.lineWidth = 2; q.strokeStyle = ramp(q, 0, 0, 0, PH, edge); line(q, 2, w);
      if (name) { const z = Math.max(14, PH * .1), room = w * (.86 - off * 2); let f = fit(q, name, z, FACE, room); while (f.size < Math.min(z, 14) && name.length > 2) { name = name.replace(/.…?$/, "…"); f = fit(q, name, z, FACE, room); } /* 긴 이름은 줄여 적음 */ q.font = f.font; q.textAlign = "center"; q.fillStyle = "#050f22"; const x = 2 + w * (.5 + off) + S * .075; q.fillText(name, x, PH * .945 + 1.5); q.fillStyle = "#fffdf4"; q.fillText(name, x, PH * .945); }
    });
    const line = (q, x, w) => { q.beginPath(); q.moveTo(x + S, 0); q.lineTo(x, PH); q.moveTo(x + w + S, 0); q.lineTo(x + w, PH); q.stroke(); };
    function fit(q, s, size, face, max) { q.font = `${size}px ${face}`; const m = q.measureText(s).width; if (m > max) { size *= max / m; q.font = `${size}px ${face}`; } return { size, font: q.font, w: Math.min(m, max) }; }
    const cover = (q, m, x, y, w, h, fy = .5) => { const r = Math.max(w / m.width, h / m.height), sw = w / r, sh = h / r; q.drawImage(m, (m.width - sw) / 2, (m.height - sh) * fy, sw, sh, x, y, w, h); };
    // 금속 글자 한 줄: 짙은 두께 + 빛나는 면
    const word = (s, size, face, st, max) => { const p = mk(8, 8).getContext("2d"), f = fit(p, s, size, face, max), z = f.size, m = z * .16; return Object.assign(layer(f.w + m * 2, z * 1.3, (q) => {
      q.font = f.font; q.lineJoin = "round"; const y = z; q.strokeStyle = "#050f22"; q.globalAlpha = .55; q.lineWidth = z * .13; q.strokeText(s, m, y + z * .07); q.globalAlpha = 1; q.fillStyle = kind === "chase" ? "#33486f" : "#5a3c12"; for (let i = 5; i > 0; i--) q.fillText(s, m, y + z * .012 * i); q.strokeStyle = "#0a1b3e"; q.lineWidth = z * .035; q.strokeText(s, m, y); q.fillStyle = ramp(q, 0, y - z * .84, 0, y + z * .06, st); q.fillText(s, m, y);
    }), { m, z }); };
    const plain = (s, size, col, max) => { const p = mk(8, 8).getContext("2d"), f = fit(p, s, size, FACE, max); return layer(f.w + 4, f.size * 1.4, (q) => { q.font = f.font; q.fillStyle = "#050f22a0"; q.fillText(s, 2, f.size * 1.02 + 1); q.fillStyle = col; q.fillText(s, 2, f.size * 1.02); }); };
    const pill = (s, size, max) => { const p = mk(8, 8).getContext("2d"), f = fit(p, s, size, FACE, max - size * 1.5), h = f.size * 1.75, w = f.w + f.size * 1.5; return layer(w + 4, h + 6, (q) => { q.beginPath(); q.roundRect(2, 4, w, h, h / 2); q.fillStyle = "#050f2280"; q.fill(); q.beginPath(); q.roundRect(2, 2, w, h, h / 2); q.fillStyle = "#fff8e8"; q.fill(); q.lineWidth = 1.6; q.strokeStyle = ramp(q, 0, 0, w, h, metal); q.stroke(); q.font = f.font; q.fillStyle = "#0c2047"; q.fillText(s, 2 + f.size * .75, 2 + h * .5 + f.size * .33); }); };

    /* ---------- 글자 ---------- */
    const side = kind === "hot" && im.badge ? U * .5 : 0, lines = o.title.map((s, i) => word(s, U * (o.title.length > 1 ? (kind === "hot" ? .34 : .2) : .22), kind === "hot" ? NAME : SHOW, i || kind === "hot" || o.title.length < 2 ? metal : [[0, "#ffffff"], [.55, "#fff8e8"], [1, "#d9cfae"]], TW - side));
    const small = plain(o.small, Math.max(14, U * .062), "#d5e2f6", TW), pills = o.pills.map((s) => pill(s, Math.max(14, U * .062), TW));
    const step = lines.map((l) => l.z * (kind === "hot" ? .9 : 1.12)), tall1 = small.h + step.reduce((a, b) => a + b, 0) + U * .05 + pills.reduce((a, p) => a + p.h + U * .018, 0), TY = tall ? PH + (B - PH - tall1) / 2 : (B - tall1) / 2;
    function text(c, t) {
      let y = TY; const s0 = out(at(t, 180, 260)); c.globalAlpha = s0; put(c, small, TX - (1 - s0) * 24, y); c.globalAlpha = 1; y += small.h;
      if (side) { const u = at(t, 240, 340); if (u > 0) { const z = side * .94 * mix(.5, 1, back(u)), x = TX + side * .45, my = y + (step[0] + step[1]) * .52; glow(c, x, my, side * .85, "#ff8a2b", .5 * u * (.8 + .2 * Math.sin(t / 90))); c.globalAlpha = lim(u * 3); c.drawImage(im.badge, x - z * .47, my - z * .5, z * .94, z); c.globalAlpha = 1; } }
      lines.forEach((l, i) => { const a = 360 + i * 120, u = at(t, a, 240); if (u > 0) { const z = mix(1.7, 1, slam(u)), x = TX + side - l.m, cx = x + l.w * mix(.5, .74, (z - 1) / .7), cy = y - l.z * .16 + l.h / 2; c.globalAlpha = lim(u * 2.4); put(c, l, cx - l.w * z / 2, cy - l.h * z / 2, l.w * z, l.h * z); c.globalAlpha = 1; shine(c, l, x, y - l.z * .16, at(t, 980 + i * 90, 520)); } y += step[i]; });
      y += U * .05; pills.forEach((p, i) => { const u = at(t, 760 + i * 130, 260); if (u > 0) { c.globalAlpha = lim(u * 2); put(c, p, TX - 2 - (1 - back(u)) * 30, y); c.globalAlpha = 1; } y += p.h + U * .018; });
    }
    let buf = null; function shine(c, l, x, y, u) { // 글자 위로 빛 한 줄이 스침
      if (u <= 0 || u >= 1) return; if (!buf) buf = mk(Math.ceil(Math.max(...lines.map((v) => v.w)) * k), Math.ceil(Math.max(...lines.map((v) => v.h)) * k)); const q = buf.getContext("2d"); q.setTransform(k, 0, 0, k, 0, 0); q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, l.w + 4, l.h + 4); q.drawImage(l.c, 0, 0, l.w, l.h); q.globalCompositeOperation = "source-in"; const p = mix(-.3, 1.3, u) * l.w; q.fillStyle = ramp(q, p - l.h * .4, 0, p + l.h * .4, l.h * .3, [[0, "#ffffff00"], [.5, "#ffffffa8"], [1, "#ffffff00"]]); q.fillRect(0, 0, l.w + 4, l.h + 4);
      c.save(); c.globalCompositeOperation = "lighter"; c.drawImage(buf, 0, 0, Math.ceil(l.w * k), Math.ceil(l.h * k), x, y, l.w, l.h); c.restore();
    }
    const spark = (c, n, col, f) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const p = f(i); if (!p || p[3] <= 0) continue; c.globalAlpha = lim(p[3]); c.beginPath(); c.arc(p[0], p[1], p[2], 0, TAU); c.fill(); } c.globalAlpha = 1; };
    const beam = (c, x, y, a, len, wide, al) => { c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, `rgba(255,243,200,${al})`); g.addColorStop(1, "rgba(255,243,200,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(-wide * .12, 0); c.lineTo(-wide, -len); c.lineTo(wide, -len); c.lineTo(wide * .12, 0); c.fill(); c.restore(); };
    const flash = (c, x, w, a) => { if (a <= 0) return; c.globalAlpha = a; c.fillStyle = "#fff6dc"; para(c, x, 0, w, PH, S); c.fill(); c.globalAlpha = 1; };

    /* ---------- 장면 ---------- */
    const scenes = {
      hot() {
        const n = im.cards.length, w = AW / n, L = im.cards.map((m, i) => slab(w, (q) => { q.fillStyle = "#1c4080"; q.fillRect(0, 0, w + S + 4, PH); cover(q, m, 0, -PH * .04, w + S + 4, PH * 1.08, .42); }, o.cards[i].name));
        return (c, t) => {
          L.forEach((l, i) => { const a = HIT.hot[i] - 220, u = at(t, a, 220), x = AX + i * w; if (u <= 0) return; const e = slam(Math.min(1, u * 1.0) * .62 / .62), y = (1 - (u < 1 ? out(u) : 1)) * PH * 1.05 * (i % 2 ? 1 : -1), j = at(t, HIT.hot[i], 160), dy = j < 1 && u >= 1 ? Math.sin(j * Math.PI) * 5 * (i % 2 ? -1 : 1) : 0; put(c, l, x - 2 + y * -S / PH, y + dy); flash(c, x, w, .75 * (1 - at(t, HIT.hot[i], 260)) * (u >= 1 ? 1 : 0)); });
          const h = out(at(t, 560, 500)); if (h > 0) { c.save(); c.globalCompositeOperation = "lighter"; const f = .85 + .15 * Math.sin(t / 70) * Math.sin(t / 113), g = c.createLinearGradient(0, PH, 0, PH * .35); g.addColorStop(0, "#ff7a1a"); g.addColorStop(.45, "#c23c0a80"); g.addColorStop(1, "#ff7a1a00"); c.globalAlpha = .5 * h * f; c.fillStyle = g; para(c, AX, 0, AW, PH, S); c.fill(); c.globalAlpha = 1;
            spark(c, 46, "#ffc46b", (i) => { const life = 700 + rnd(i) * 700, v = ((t - 520 + rnd(i + 50) * life) % life) / life; if (t < 520 + rnd(i + 9) * 300) return null; const x = AX + S * .4 + rnd(i + 20) * AW; return [x + Math.sin(v * 5 + i) * 7, PH * (1.02 - v * (.45 + rnd(i + 3) * .5)), (1 - v) * PH * (.004 + rnd(i + 7) * .009), (1 - v) * 1.3]; }); c.restore(); }
        };
      },
      oly() {
        const pw = Math.min(PH * 1.05, AW * .62), px = AX + (tall ? AW * .06 : 0), L = slab(pw, (q) => cover(q, im.cards[0], 0, 0, pw + S + 4, PH, .3));
        const st = PH * 1.26, sx = tall ? W * .56 : px + pw * .82, sy = PH * .54, wh = PH * .84, wx = Math.min(W - pad[1] * .6 - wh * .31, sx + st * .47);
        return (c, t) => {
          const u = at(t, 110, 240); c.save(); c.globalCompositeOperation = "lighter"; const b = out(at(t, 420, 400)); if (b > 0) [[-.62, .5], [-.2, .9], [.24, .7], [.62, 1.1]].forEach(([a, s], i) => beam(c, sx, PH * .86, a + Math.sin(t / 620 * s + i * 1.7) * .17, PH * 1.5, PH * .16, .4 * b)); c.restore();
          if (u > 0) { const v = 1 - out(u); put(c, L, px - 2 + v * S, -v * PH); flash(c, px, pw, .6 * (1 - at(t, 350, 240)) * (u >= 1 ? 1 : 0)); }
          c.save(); c.globalCompositeOperation = "lighter"; if (b > 0) [[-.42, .8], [.44, .6]].forEach(([a, s], i) => beam(c, sx, PH * .86, a + Math.sin(t / 540 * s + i * 2.4) * .2, PH * 1.5, PH * .13, .3 * b)); glow(c, sx, PH * .62, PH * .6, "#ffd36b", .5 * b); fire(c, t); c.restore();
          const s = at(t, 250, 330); if (s > 0) { const e = back(s, 1.1), z = mix(.72, 1, e); c.globalAlpha = lim(s * 3); c.drawImage(im.place, sx - st * z / 2, sy + (1 - e) * PH * .5 - st * z * .56, st * z, st * z); c.globalAlpha = 1; }
          const p = at(t, 420, 300); if (p > 0) { const e = out(p), hop = Math.sin(at(t, 420, 300) * Math.PI) * PH * .16 + Math.abs(Math.sin(at(t, 760, 900) * TAU)) * PH * .025; const land = at(t, 720, 160), sq = land > 0 && land < 1 ? 1 - Math.sin(land * Math.PI) * .05 : 1; c.drawImage(im.who[0], wx + (1 - e) * PH * .9 - wh / 3 / sq, PH * 1.02 - hop - wh * sq, wh * 2 / 3 / sq, wh * sq); }
          const COL = ["#ffd36b", "#fff6dc", "#e2574c", "#5aa2ee", "#45b881"]; for (let i = 0; i < 44; i++) { const a = 900 + rnd(i) * 500, v = (t - a) / 1500; if (v <= 0 || v >= 1) continue; c.save(); c.translate(px + rnd(i + 5) * (W - px) + Math.sin(v * 7 + i) * 8, -10 + v * PH * (1 + rnd(i + 8) * .4)); c.rotate(v * 9 + i); c.scale(1, Math.cos(v * 14 + i)); c.fillStyle = COL[i % 5]; const z = PH * (.012 + rnd(i + 2) * .012); c.fillRect(-z, -z * .5, z * 2, z); c.restore(); }
        };
        function fire(c, t) { [[.52, .24, 0, "#ffe39a"], [.98, .2, 190, "#fff6dc"], [.1, .3, 330, "#9ccbff"]].forEach(([x, y, d, col], j) => { const v = (t - HIT.oly[2] - d) / 800; if (v <= 0 || v >= 1) return; const cx = mix(px + pw * .2, W - 20, x), cy = PH * y, e = out(v); glow(c, cx, cy, PH * .3, "#ffe39a", .8 * (1 - v) ** 3); spark(c, 34, col, (i) => { const a = i / 34 * TAU + rnd(i + j) * .2, r = PH * (.1 + .13 * (i % 3) / 2 + rnd(i + j * 9) * .04) * e; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r + v * v * PH * .07, PH * .009 * (1 - v * .7), (1 - v) * 1.6]; }); }); }
      },
      chase() {
        const nf = im.foes.length, lead = AW * (nf > 1 ? .47 : .54), gap = Math.max(6, PH * .035), fw = (AW - lead - gap) / nf, two = im.who.length > 1;
        const tone = (q, w, col) => { q.fillStyle = col; q.fillRect(0, 0, w + S + 4, PH); q.fillStyle = ramp(q, 0, 0, 0, PH, [[0, "#ffffff38"], [.4, "#ffffff00"], [1, "#06122ed0"]]); q.fillRect(0, 0, w + S + 4, PH); };
        const LL = slab(lead, (q) => { tone(q, lead, "#0c2047"); q.save(); q.translate(lead * .5 + S * .5, PH * .52); q.fillStyle = "#dfe9ff"; for (let i = 0; i < 22; i++) { q.globalAlpha = i % 2 ? .13 : .3; q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, W, i / 22 * TAU, (i + .56) / 22 * TAU); q.fill(); } q.restore(); q.globalAlpha = 1; const g = q.createRadialGradient(lead * .5 + S * .5, PH * .5, 0, lead * .5 + S * .5, PH * .5, PH * .62); g.addColorStop(0, o.tint[0] + "f0"); g.addColorStop(1, o.tint[0] + "00"); q.fillStyle = g; q.fillRect(0, 0, lead + S + 4, PH); });
        const LN = slab(lead, () => {}, o.names, metal, tall ? .2 : .1);
        const LF = im.foes.map((m, i) => slab(fw, (q) => { tone(q, fw, o.foes[i].tint); q.strokeStyle = "#fff"; for (let j = 0; j < 9; j++) { q.globalAlpha = .1 + rnd(j + i * 9) * .16; q.lineWidth = 1 + rnd(j) * 2; const y = PH * (j + rnd(j + 4)) / 9, x = rnd(j + 30) * fw; q.beginPath(); q.moveTo(x, y); q.lineTo(x + fw * .8, y); q.stroke(); } q.globalAlpha = 1; const z = Math.min(PH * .94, fw * 2.15), y = PH * (nf > 1 ? .94 : 1); q.drawImage(m, 2 + fw / 2 + S * .42 - z / 2, y - z, z, z); if (y < PH) q.drawImage(m, 0, m.height * .97, m.width, m.height * .03, 2 + fw / 2 + S * .42 - z / 2, y - 1, z, PH - y + 1); }, o.foes[i].name));
        const fz = two ? Math.min(PH * .9, lead) : PH * .99, seal = layer(PH * .42, PH * .42, (q) => { const r = PH * .2, c0 = PH * .21; q.translate(c0, c0); q.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, v = i % 2 ? r * .93 : r; q.lineTo(Math.cos(a) * v, Math.sin(a) * v); } q.closePath(); q.fillStyle = "#050f2266"; q.save(); q.translate(1.5, 3); q.fill(); q.restore(); q.fillStyle = ramp(q, -r, -r, r, r, SILVER); q.fill(); q.beginPath(); q.arc(0, 0, r * .8, 0, TAU); q.fillStyle = "#0c2047"; q.fill(); q.lineWidth = 1.2; q.strokeStyle = "#dfe9ff"; q.beginPath(); q.arc(0, 0, r * .72, 0, TAU); q.stroke(); q.textAlign = "center"; q.fillStyle = "#dfe9ff"; q.font = `${r * .36}px ${FACE}`; q.fillText("현상금", 0, -r * .16); q.fillStyle = "#fff"; q.font = `${r * .62}px ${SHOW}`; q.fillText(o.rate, 0, r * .42); });
        return (c, t) => {
          const u = at(t, 130, 250), hit = at(t, HIT.chase[2], 260);
          im.foes.forEach((m, i) => { const a = HIT.chase[1] - 240 + i * 70, v = at(t, a, 260); if (v <= 0) return; const x = AX + lead + gap + i * fw + (1 - out(v)) * (W - AX) - out(at(t, a + 260, 1500)) * gap * .8; put(c, LF[i], x - 2, 0); flash(c, x, fw, .5 * (1 - at(t, a + 240, 200)) * (v >= 1 ? 1 : 0)); });
          if (u > 0) { const x = AX - (1 - out(u)) * lead; put(c, LL, x - 2, 0); c.save(); para(c, x, 0, lead, PH, S); c.clip(); c.globalCompositeOperation = "lighter"; glow(c, x + lead * .5 + S * .5, PH * .45, PH * .7, "#cfe0ff", .28 + .1 * Math.sin(t / 160)); c.globalCompositeOperation = "source-over";
            const e = out(at(t, 200, 300)), z = fz * mix(1.18, 1.02, e) * (1 + at(t, 500, 1700) * .035); im.who.forEach((m, i) => c.drawImage(m, x + lead * (two ? .24 + i * .46 : .5) + S * .3 - z / 2, PH * 1.0 - z, z, z)); c.restore(); put(c, LN, x - 2, 0); flash(c, x, lead, .6 * (1 - at(t, HIT.chase[0], 220)) * (u >= 1 ? 1 : 0)); }
          const s = at(t, HIT.chase[2] - 160, 200); if (s > 0) { const z = seal.w * mix(2.3, 1, slam(s)), x = AX + (tall ? S + PH * .22 : PH * .1), y = PH * .74; c.save(); c.translate(x, y); c.rotate(-.2); c.globalAlpha = lim(s * 2); put(c, seal, -z / 2, -z / 2, z, z); c.restore(); if (hit > 0 && hit < 1) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, x, y, PH * .5, "#dfe9ff", .9 * (1 - hit)); spark(c, 16, "#ffffff", (i) => { const a = i / 16 * TAU, r = PH * (.2 + .24 * out(hit)) * (.8 + rnd(i) * .4); return [x + Math.cos(a) * r, y + Math.sin(a) * r, PH * .008, 1 - hit]; }); c.restore(); } }
        };
      },
    };
    const play = scenes[kind]();
    return function draw(c, t, shut = 0) {
      c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); const open = back(at(t, 0, 260), .9) * (1 - out(shut)), al = at(t, 0, 180) * (1 - shut), h = B * open / 2; if (al <= 0) return; c.globalAlpha = al * .62; c.fillStyle = "#050f22"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; if (h < 1) return;
      const z = { hot: 0, oly: 0, chase: HIT.chase[2] }[kind], q = z ? at(t, z, 240) : 1, sh = q > 0 && q < 1 ? Math.sin(q * Math.PI * 5) * (1 - q) * 5 : 0, cy = top + B / 2;
      c.save(); c.beginPath(); c.rect(0, cy - h, W, h * 2); c.clip(); c.translate(0, top + sh); put(c, band, 0, 0); play(c, t); text(c, t); c.restore();
      c.save(); c.globalCompositeOperation = "lighter"; [cy - h, cy + h].forEach((y) => { const g = c.createLinearGradient(0, y - 14, 0, y + 14); g.addColorStop(0, warm + "00"); g.addColorStop(.5, warm + "88"); g.addColorStop(1, warm + "00"); c.fillStyle = g; c.fillRect(0, y - 14, W, 28); }); c.restore(); put(c, rail, 0, cy - h - 2.5); put(c, rail, 0, cy + h - 2.5);
    };
  }

  /** o = { kind, small, title: [줄], pills: [글], cards: [{ src, name }], place, badge, who: [그림], foes: [{ src, name, tint }], names 1등 이름, tint: [자리 색], rate 도장의 배수, ms, beats: [[시각, f]] } */
  async function cut(o) {
    const D = document, ST = CM.stage; if (D.hidden) return ST.wait(500); if (matchMedia("(prefers-reduced-motion: reduce)").matches) return CM.pop.shout(o.title.join(" "), { sub: [o.small, ...o.pills].map(CM.cards.esc).join(" · "), ms: 1300 });
    const get = (src) => { const m = new Image(); m.src = src; return m.decode().then(() => m, () => null); }, all = (a) => Promise.all((a || []).map(get)), late = new Promise((r) => setTimeout(r, 1200));
    const [cards, place, badge, who, foes] = await Promise.race([Promise.all([all((o.cards || []).map((c) => c.src)), o.place && get(o.place), o.badge && get(o.badge), all(o.who), all((o.foes || []).map((f) => f.src)), D.fonts ? Promise.all([`40px ${SHOW}`, `40px ${FACE}`, `40px ${NAME}`].map((f) => D.fonts.load(f, o.title.join("") + o.small + "현상금×1.5"))).catch(() => {}) : 0]), late.then(() => [])]);
    if (!cards || [...cards, ...who, ...foes].includes(null) || (o.place && !place)) return CM.pop.shout(o.title.join(" "), { sub: [o.small, ...o.pills].map(CM.cards.esc).join(" · "), ms: 1300 }); // 그림이 늦으면 글자만
    D.querySelectorAll(".cut").forEach((x) => x.remove()); const el = D.createElement("canvas"), css = getComputedStyle(D.documentElement), px = (n) => parseFloat(css.getPropertyValue(n)) || 0, W = innerWidth, H = innerHeight; let low = false; try { low = localStorage.getItem("cm.gfx") === "low"; } catch (e) { /* 저장소를 못 쓰는 브라우저 */ }
    const k = Math.min(low ? 1.5 : 2, root.devicePixelRatio || 1); el.className = "cut"; el.width = Math.round(W * k); el.height = Math.round(H * k); el.setAttribute("role", "img"); el.setAttribute("aria-label", [o.title.join(" "), o.small, ...o.pills].join(", "));
    const draw = film(o, { cards, place, badge, who, foes }, W, H, k, (w, h) => { const c = D.createElement("canvas"); c.width = w; c.height = h; return c; }, [px("--sl"), px("--sr")]), c = el.getContext("2d"); D.body.append(el);
    const speed = LEN / o.ms, t0 = performance.now(); let end = 0, from = 0; const go = (now) => { if (!el.isConnected) return; const t = Math.max(0, now - t0) * speed, s = end ? lim((now - end) / SHUT) : 0; if (s >= 1) return el.remove(); draw(c, end ? from : t, s); requestAnimationFrame(go); }; requestAnimationFrame(go);
    const jobs = (o.beats || []).map(([t, f]) => setTimeout(f, t / speed)); await ST.wait(o.ms); jobs.forEach(clearTimeout); end = performance.now(); from = (end - t0) * speed; el.style.pointerEvents = "none"; setTimeout(() => el.remove(), SHUT + 400); await ST.wait(SHUT * .7);
  }
  cut.warm = (list) => { const go = () => list.forEach((s) => { if (s) new Image().src = s; }); (root.requestIdleCallback || ((f) => setTimeout(f, 300)))(go, { timeout: 1500 }); }; // 곧 쓸 그림을 미리 받아 둠
  cut.film = film; cut.HIT = HIT; cut.LEN = LEN; cut.SHUT = SHUT; CM.cut = cut;
})(globalThis);
