/**
 * CREW MARBLE — 짧은 컷신: 인기 여행지 지정 · 올림픽 개최 · 1등 추격전 시작(사용자 2026-12-28 「올림픽이랑 핫플레이스 효과 부분 개선해줘. 지금은 조잡해」 「컷신이 필요한 곳은 넣어도됨」 「독보적인 1등이 정해지면 그것도 뭔가의 연출이나 효과를 넣어줘」)
 *   판 가운데로 황동 테를 두른 띠가 열리면 장면마다 그려 둔 무대(board/stage-*.webp, 캡컷 · scripts/marble/stageart.py)가 보이고 왼쪽에 글자. 그 위에 게임의 미니어처와 캐릭터가 떨어짐(「특히 게임 효과 부분도 개선할데 많다」 — 비스듬히 자른 그림 칸으로 되돌리지 말 것)
 *   hot   불 밝힌 축제 거리에 인기 여행지 미니어처 셋이 차례로 쿵쿵쿵
 *   oly   성화가 타는 경기장에 개최 도시가 서고 연 사람이 뛰어 들어옴. 탐조등 · 불꽃
 *   chase 구름 위 봉우리에 1등이 홀로 서고 나머지가 아래에서 다가옴 → 「현상금」 도장. 1등을 놀리는 말은 쓰지 않음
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
  const HIT = { hot: [330, 470, 610], oly: [430, 640, 1000], chase: [380, 700, 1010] }, STAGE = { hot: "board/stage-hot.webp", oly: "board/stage-oly.webp", chase: "board/stage-lead.webp" }; // 그림이 닿는 순간: 도시 셋(왼쪽 · 오른쪽 · 가운데) · 개최 도시, 사람, 불꽃 · 1등, 쫓는 사람들, 도장

  /** 한 편을 준비해 draw(c, t, shut) 를 돌려줌. o = cut() 과 같음, im = { minis 도시 미니어처, stage 무대, badge, who, hero, foes } 그림, W · H 화면(css px), k 배율, mk(w, h) 빈 canvas, pad = [왼쪽, 오른쪽] 노치 */
  function film(o, im, W, H, k, mk, pad = [0, 0]) {
    const tall = W < H * 1.1, B = Math.round(tall ? Math.min(H * .8, W * 1.2) : Math.min(H * .8, W * .37, 620)), top = Math.round((H - B) / 2), kind = o.kind, warm = { hot: "#ff8a2b", oly: "#ffd36b", chase: "#cfe0ff" }[kind], metal = kind === "chase" ? SILVER : GOLD;
    const PH = tall ? B * .51 : B, U = tall ? PH : B, S = PH * .2, AX = tall ? -S : W * .4, TX = tall ? W * .06 : pad[0] + Math.max(18, W * .034), TW = tall ? W * .88 : AX + S * .3 - TX; // PH 그림 높이, U 글자 크기의 기준, S · AX 그림 쪽이 시작하는 자리, TX · TW 글자 자리
    const layer = (w, h, f) => { const c = mk(Math.max(1, Math.ceil(w * k)), Math.max(1, Math.ceil(h * k))), q = c.getContext("2d"); q.scale(k, k); f(q); return { c, w, h }; };
    const put = (c, l, x, y, w = l.w, h = l.h) => c.drawImage(l.c, x, y, w, h), ramp = (q, x0, y0, x1, y1, st) => { const g = q.createLinearGradient(x0, y0, x1, y1); st.forEach(([a, b]) => g.addColorStop(a, b)); return g; };
    const glow = (c, x, y, r, col, a) => { if (a <= .004) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + "00"); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };

    /* ---------- 미리 구워 두는 겹 ---------- */
    // 장면마다 그려 둔 무대(board/stage-*.webp 1600x810, 왼쪽은 글자 자리라 어두움). at0 = 그림이 화면보다 길 때 보여 줄 세로 자리, on(x, y) = 그림 위의 한 점이 놓이는 자리
    const SR = Math.max(W / 1600, PH / 810), SX = (W - 1600 * SR) * (tall ? { hot: .8, oly: .82, chase: .74 }[kind] : 1), SY = (PH - 810 * SR) * { hot: .62, oly: .6, chase: .06 }[kind], on = (x, y) => [SX + x * SR, SY + y * SR];
    const band = layer(W, B, (q) => {
      q.fillStyle = "#06122e"; q.fillRect(0, 0, W, B); if (im.stage) q.drawImage(im.stage, SX, SY, 1600 * SR, 810 * SR); if (tall) { q.fillStyle = "#06122e"; q.fillRect(0, PH, W, B); }
      q.fillStyle = tall ? ramp(q, 0, PH * .55, 0, PH, [[0, "#06122e00"], [1, "#06122e"]]) : ramp(q, 0, 0, W * .56, 0, [[0, "#06122ee6"], [.6, "#06122e99"], [1, "#06122e00"]]); q.fillRect(0, 0, W, tall ? PH + 1 : B);
    });
    const rail = layer(W, 5, (q) => { q.fillStyle = "#06122e"; q.fillRect(0, 0, W, 5); q.fillStyle = ramp(q, 0, 0, W, 0, RIM); q.fillRect(0, 1, W, 3); q.fillStyle = "#fff8"; q.fillRect(0, 1, W, .8); });
    function fit(q, s, size, face, max) { q.font = `${size}px ${face}`; const m = q.measureText(s).width; if (m > max) { size *= max / m; q.font = `${size}px ${face}`; } return { size, font: q.font, w: Math.min(m, max) }; }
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

    /* ---------- 장면 ---------- */
    const fx = (c, k, i, x, y, z, o2) => (CM.fxart ? CM.fxart.draw(c, k, i, x, y, z, o2) : true), DZ = { hot: PH * .98, oly: PH * 1.06 }[kind];
    // 미니어처 하나가 무대에 떨어짐: 납작 눌렸다가 자리 잡고, 둘레로 빛과 먼지. (x, y) = 받침 가운데, z = 그림 한 변, hit = 닿는 시각
    function drop(c, m, x, y, z, t, hit) {
      const u = at(t, hit - 200, 200); if (u <= 0) return; const v = at(t, hit, 300), q = u < 1 ? 0 : v < 1 ? Math.sin(v * Math.PI * 1.5) * (1 - v) : 0, w = z * (u < 1 ? .94 : 1 + q * .14), h = z * (u < 1 ? 1.12 : 1 - q * .2), dy = (1 - u ** 2.2) * -(y + z * .2);
      if (u >= 1) { c.save(); c.globalCompositeOperation = "lighter"; fx(c, "light", 1, x, y, z * 1.7 * (.35 + .75 * out(at(t, hit, 480))), { a: 1 - at(t, hit, 480), sy: .57 }); c.restore(); }
      c.save(); c.globalAlpha = .5 * u; c.fillStyle = "#050f22"; c.beginPath(); c.ellipse(x, y + z * .06, z * .36, z * .2, 0, 0, TAU); c.fill(); c.restore();
      c.drawImage(m, x - w / 2, y + dy - h * .6875, w, h);
      if (u >= 1) { const d = at(t, hit, 620), e = out(d); if (d < 1) [[3, -1], [4, 1]].forEach(([i, g]) => fx(c, "dust", i, x + g * z * (.26 + .22 * e), y + z * .04, z * (.3 + .24 * e), { a: (1 - d * d) * .85 })); }
    }
    const tag = (s, w) => { const p = mk(8, 8).getContext("2d"), f = fit(p, s, Math.max(14, PH * .066), FACE, w - 20), h = f.size * 1.6, ww = f.w + f.size * 1.3; return layer(ww + 2, h + 2, (q) => { q.beginPath(); q.roundRect(1, 1, ww, h, h / 2); q.fillStyle = "#0a1b3ee6"; q.fill(); q.font = f.font; q.textAlign = "center"; q.fillStyle = "#fffdf4"; q.fillText(s, 1 + ww / 2, 1 + h / 2 + f.size * .34); }); };
    const boom = (c, t, list) => { c.save(); c.globalCompositeOperation = "lighter"; list.forEach(([x, y, d, i, z]) => { const v = at(t, d, 950); if (v <= 0 || v >= 1) return; const [px, py] = on(x, y); fx(c, "light", i, px, py + v * v * PH * .06, PH * z * (.15 + .9 * out(v) ** 1.3), { a: Math.min(1, (1 - v) * 2) }); }); c.restore(); };
    const scenes = {
      hot() { // 불 밝힌 축제 거리에 인기 여행지 세 곳이 차례로 쿵쿵쿵
        const n = im.minis.length, x0 = tall ? W * .02 : W * .43, w = (W - x0 - (tall ? W * .02 : pad[1] * .5 + W * .015)) / n, z = Math.min(w * 1.42, DZ), tags = o.cards.map((v) => tag(v.name, w)), y = (i) => PH * (i % 2 ? .69 : .63);
        return (c, t) => {
          boom(c, t, [[1040, 100, 700, 6, .62], [1330, 120, 900, 3, .6], [820, 170, 1150, 6, .5], [1480, 200, 1350, 3, .55]]);
          c.save(); c.globalCompositeOperation = "lighter"; const h = out(at(t, 300, 600)), f = .85 + .15 * Math.sin(t / 70) * Math.sin(t / 113), gx = tall ? W * .5 : W * .73, gr = tall ? W * .6 : W * .36, g = c.createRadialGradient(gx, PH * 1.05, 0, gx, PH * 1.05, gr); g.addColorStop(0, "#ff7a1a"); g.addColorStop(.5, "#c23c0a60"); g.addColorStop(1, "#ff7a1a00"); c.globalAlpha = .46 * h * f; c.fillStyle = g; c.fillRect(gx - gr, 0, gr * 2, PH); c.restore();
          [0, 2, 1].filter((i) => i < n).forEach((i) => { const x = x0 + (i + .5) * w; drop(c, im.minis[i], x, y(i), z, t, HIT.hot[i]); });
          tags.forEach((g2, i) => { const u = at(t, HIT.hot[i] + 90, 220); if (u > 0) { c.globalAlpha = lim(u * 2); put(c, g2, x0 + (i + .5) * w - g2.w / 2, Math.min(PH * .95 - g2.h, y(i) + z * .215) + (1 - back(u)) * 14); c.globalAlpha = 1; } });
          c.save(); c.globalCompositeOperation = "lighter"; spark(c, 46, "#ffc46b", (i) => { const life = 700 + rnd(i) * 700, v = ((t - 420 + rnd(i + 50) * life) % life) / life; if (t < 420 + rnd(i + 9) * 300) return null; return [(tall ? 0 : W * .38) + rnd(i + 20) * W * .64 + Math.sin(v * 5 + i) * 7, PH * (1.02 - v * (.45 + rnd(i + 3) * .5)), (1 - v) * PH * (.004 + rnd(i + 7) * .009), (1 - v) * 1.3]; }); c.restore();
        };
      },
      oly() { // 경기장 트랙 위에 개최 도시가 서고, 연 사람이 뛰어 들어와 기뻐함
        const cx = tall ? W * .3 : W * .575, px = tall ? W * .64 : W * .765, z = Math.min(DZ, (px - cx) * 1.9), y = PH * .7, wh = PH * .82;
        return (c, t) => {
          boom(c, t, [[1010, 120, 300, 6, .55], [1210, 100, HIT.oly[2], 3, .75], [900, 150, HIT.oly[2] + 160, 4, .6], [1400, 170, HIT.oly[2] + 320, 5, .6], [1090, 90, HIT.oly[2] + 520, 6, .8]]);
          drop(c, im.minis[0], cx, y, z, t, HIT.oly[0]);
          const p = at(t, 420, 300); if (p > 0) { const e = out(p), hop = Math.sin(p * Math.PI) * PH * .16 + Math.abs(Math.sin(at(t, 760, 900) * TAU)) * PH * .035, land = at(t, 720, 160), sq = land > 0 && land < 1 ? 1 - Math.sin(land * Math.PI) * .05 : 1, x = px + (1 - e) * PH * .9; c.save(); c.globalAlpha = .45; c.fillStyle = "#050f22"; c.beginPath(); c.ellipse(x, PH * .965, wh * .2, wh * .035, 0, 0, TAU); c.fill(); c.restore(); c.drawImage(im.who[0], x - wh / 3 / sq, PH * .985 - hop - wh * sq, wh * 2 / 3 / sq, wh * sq); const d = at(t, 700, 500); if (d > 0 && d < 1) [[3, -1], [4, 1]].forEach(([i, g]) => fx(c, "dust", i, px + g * wh * (.16 + .14 * out(d)), PH * .95, wh * (.16 + .14 * out(d)), { a: 1 - d * d })); }
          for (let i = 0; i < 34; i++) { const v = (t - 850 - rnd(i) * 500) / 1500; if (v <= 0 || v >= 1) continue; const w0 = tall ? 0 : W * .4; fx(c, "bits", [0, 7, 5, 1, 4, 2, 6, 3][i % 8], w0 + rnd(i + 5) * (W - w0) + Math.sin(v * 7 + i) * 8, -10 + v * PH * (1 + rnd(i + 8) * .4), PH * (.05 + rnd(i + 2) * .035), { r: v * 7 + i, sx: Math.cos(v * 12 + i), a: Math.min(1, (1 - v) * 3) }); }
        };
      },
      chase() { // 구름 위 봉우리에 1등이 홀로 서고, 아래에서 나머지가 올라옴 → 「현상금」
        const nf = im.foes.length, [ox, oy] = on(1110, 382), two = im.hero.length > 1, hh = Math.min(oy - PH * .02, PH * .66), fz = Math.min(PH * (nf > 2 ? .46 : nf > 1 ? .52 : .58), tall ? W * .3 : W * .17), [stx, sty] = on(1116, 186);
        const name = tag(o.names, W * .3), LF = im.foes.map((m, i) => layer(fz, fz, (q) => { const g = q.createRadialGradient(fz / 2, fz * .55, 0, fz / 2, fz * .55, fz * .5); g.addColorStop(0, o.foes[i].tint); g.addColorStop(1, o.foes[i].tint + "00"); q.fillStyle = g; q.fillRect(0, 0, fz, fz); q.drawImage(m, fz * .06, fz * .12, fz * .88, fz * .88); })), LT = o.foes.map((f) => tag(f.name, fz * 1.05));
        // 쫓는 사람 자리: 봉우리 양옆 아래. 하나면 오른쪽, 셋이면 오른쪽 하나 · 왼쪽 둘(가운데 1등 이름을 가리지 않게)
        const right = W - (tall ? 4 : pad[1] * .6 + 8) - fz / 2, spot = tall ? [[W * .84, 0], [W * .16, 0], [W * .5, 0]] : nf < 2 ? [[Math.min(right, ox + PH * .78), 0]] : nf < 3 ? [[Math.min(right, ox + PH * .7), 0], [ox - PH * .72, 0]] : [[Math.min(right, ox + PH * .68), 0], [ox - PH * .56, 0], [ox - PH * .56 - fz * .8, .1]];
        const seal = layer(PH * .42, PH * .42, (q) => { const r = PH * .2, c0 = PH * .21; q.translate(c0, c0); q.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, v = i % 2 ? r * .93 : r; q.lineTo(Math.cos(a) * v, Math.sin(a) * v); } q.closePath(); q.fillStyle = "#050f2266"; q.save(); q.translate(1.5, 3); q.fill(); q.restore(); q.fillStyle = ramp(q, -r, -r, r, r, SILVER); q.fill(); q.beginPath(); q.arc(0, 0, r * .8, 0, TAU); q.fillStyle = "#0c2047"; q.fill(); q.lineWidth = 1.2; q.strokeStyle = "#dfe9ff"; q.beginPath(); q.arc(0, 0, r * .72, 0, TAU); q.stroke(); q.textAlign = "center"; q.fillStyle = "#dfe9ff"; q.font = `${r * .36}px ${FACE}`; q.fillText("현상금", 0, -r * .16); q.fillStyle = "#fff"; q.font = `${r * .62}px ${SHOW}`; q.fillText(o.rate, 0, r * .42); });
        return (c, t) => {
          const u = at(t, 160, 220), hit = at(t, HIT.chase[2], 260), pulse = 1 + .06 * Math.sin(t / 150); c.save(); c.globalCompositeOperation = "lighter"; glow(c, stx, sty, PH * .75 * pulse, "#cfe0ff", .34 * out(at(t, 60, 400))); [-.9, -.45, 0, .45, .9].forEach((a, i) => beam(c, stx, sty, a + Math.sin(t / 900 + i) * .08, PH * 1.1, PH * .1, .16)); c.restore();
          if (u > 0) { const v = at(t, HIT.chase[0], 280), q = u < 1 ? 0 : v < 1 ? Math.sin(v * Math.PI * 1.5) * (1 - v) : 0, h = hh * (u < 1 ? 1.06 : 1 - q * .14), w = hh * 2 / 3 * (1 + q * .1), dy = -(1 - u ** 2) * PH * .9; c.save(); c.globalAlpha = .5 * u; c.fillStyle = "#050f22"; c.beginPath(); c.ellipse(ox, oy, hh * .24, hh * .045, 0, 0, TAU); c.fill(); c.restore();
            im.hero.forEach((m, i) => c.drawImage(m, ox + (two ? (i - .5) * hh * .5 : 0) - w / 2, oy + hh * .02 + dy - h, w, h)); if (u >= 1) { c.save(); c.globalCompositeOperation = "lighter"; fx(c, "light", 1, ox, oy, hh * 1.9 * (.3 + .8 * out(at(t, HIT.chase[0], 480))), { a: 1 - at(t, HIT.chase[0], 480), sy: .3 }); c.restore(); } }
          const nu = at(t, HIT.chase[0] + 80, 220); if (nu > 0) { c.globalAlpha = lim(nu * 2); put(c, name, ox - name.w / 2, oy + PH * .035 + (1 - back(nu)) * 14); c.globalAlpha = 1; }
          [...im.foes.keys()].reverse().forEach((i) => { const a = HIT.chase[1] - 220 + i * 80, v = at(t, a, 240); if (v <= 0) return; const e = back(v, 1.1), creep = out(at(t, a + 260, 1500)), [fx0, k0] = spot[i], g = fx0 > ox ? -1 : 1, x = fx0 + g * creep * PH * .035 - g * (1 - out(v)) * PH * .3, y = PH - fz * (1 - k0) * e - creep * PH * .03; put(c, LF[i], x - fz / 2, y + Math.sin(t / 120 + i * 2) * 1.5, fz, fz); put(c, LT[i], x - LT[i].w / 2, PH - LT[i].h - 4); });
          c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 26; i++) { const v = ((t / (1500 + rnd(i) * 1200)) + rnd(i + 3)) % 1; c.globalAlpha = Math.sin(v * Math.PI) * .8; c.fillStyle = "#e8f0ff"; c.beginPath(); c.arc((tall ? 0 : W * .34) + rnd(i + 11) * W * .66 - v * 26, PH * (.1 + rnd(i + 17) * .8 + v * .2), PH * (.003 + rnd(i + 5) * .005), 0, TAU); c.fill(); } c.restore();
          const s = at(t, HIT.chase[2] - 160, 200); if (s > 0) { const z = seal.w * mix(2.3, 1, slam(s)), x = ox + hh * (two ? .62 : .46), y = PH * .25; c.save(); c.translate(x, y); c.rotate(-.2); c.globalAlpha = lim(s * 2); put(c, seal, -z / 2, -z / 2, z, z); c.restore(); if (hit > 0 && hit < 1) { c.save(); c.globalCompositeOperation = "lighter"; fx(c, "light", 0, x, y, PH * (.6 + .5 * out(hit)), { a: 1 - hit }); fx(c, "light", 1, x, y, PH * (.3 + .7 * out(hit)), { a: 1 - hit }); c.restore(); } }
        };
      },
    };
    const play = scenes[kind]();
    return function draw(c, t, shut = 0) { // 닫힐 때는 높이를 줄이지 않고 옅어지기만 함: 줄이면 아래 이름이 잘려 보임(사용자 2027-01-01 「짤리잖아」)
      c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); if (c.canvas.style) c.canvas.style.opacity = 1 - shut; const open = back(at(t, 0, 260), .9) , al = at(t, 0, 180) * (1 - shut), h = B * open / 2; if (al <= 0) return; c.globalAlpha = al * .62; c.fillStyle = "#050f22"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; if (h < 1) return;
      const z = { hot: 0, oly: 0, chase: HIT.chase[2] }[kind], q = z ? at(t, z, 240) : 1, sh = q > 0 && q < 1 ? Math.sin(q * Math.PI * 5) * (1 - q) * 5 : 0, cy = top + B / 2;
      c.save(); c.beginPath(); c.rect(0, cy - h, W, h * 2); c.clip(); c.translate(0, top + sh); put(c, band, 0, 0); play(c, t); text(c, t); c.restore();
      c.save(); c.globalCompositeOperation = "lighter"; [cy - h, cy + h].forEach((y) => { const g = c.createLinearGradient(0, y - 14, 0, y + 14); g.addColorStop(0, warm + "00"); g.addColorStop(.5, warm + "88"); g.addColorStop(1, warm + "00"); c.fillStyle = g; c.fillRect(0, y - 14, W, 28); }); c.restore(); put(c, rail, 0, cy - h - 2.5); put(c, rail, 0, cy + h - 2.5);
    };
  }

  /** o = { kind, small, title: [줄], pills: [글], cards: [{ src 미니어처, name }], badge, who: [연 사람 전신], hero: [1등 전신], foes: [{ src, name, tint }], names 1등 이름, tint: [자리 색], rate 도장의 배수, ms, beats: [[시각, f]] } */
  async function cut(o) { const say = CM.maps.money; o = { ...o, small: say(o.small || ""), title: o.title.map(say), pills: (o.pills || []).map(say) };
    const D = document, ST = CM.stage; if (D.hidden) return ST.wait(500); if (matchMedia("(prefers-reduced-motion: reduce)").matches) return CM.pop.shout(o.title.join(" "), { sub: [o.small, ...o.pills].map(CM.cards.esc).join(" · "), ms: 1300 });
    const get = (src) => { const m = new Image(); m.src = src; return m.decode().then(() => m, () => null); }, all = (a) => Promise.all((a || []).map(get)), late = new Promise((r) => setTimeout(r, 1200));
    const [minis, stage, badge, who, hero, foes] = await Promise.race([Promise.all([all((o.cards || []).map((c) => c.src)), get(o.stage || (CM.maps.now === "space" && o.kind === "chase" ? "board/sp-stage-lead.webp" : STAGE[o.kind])), o.badge && get(o.badge), all(o.who), all(o.hero), all((o.foes || []).map((f) => f.src)), CM.fxart && CM.fxart.ready(), D.fonts ? Promise.all([`40px ${SHOW}`, `40px ${FACE}`, `40px ${NAME}`].map((f) => D.fonts.load(f, o.title.join("") + o.small + "현상금×1.5"))).catch(() => {}) : 0]), late.then(() => [])]);
    if (!minis || [...minis, ...who, ...hero, ...foes].includes(null)) return CM.pop.shout(o.title.join(" "), { sub: [o.small, ...o.pills].map(CM.cards.esc).join(" · "), ms: 1300 }); // 그림이 늦으면 글자만
    D.querySelectorAll(".cut").forEach((x) => x.remove()); const el = D.createElement("canvas"), css = getComputedStyle(D.documentElement), px = (n) => parseFloat(css.getPropertyValue(n)) || 0, W = innerWidth, H = innerHeight; let low = false; try { low = localStorage.getItem("cm.gfx") === "low"; } catch (e) { /* 저장소를 못 쓰는 브라우저 */ }
    const k = Math.min(low ? 1.5 : 2, root.devicePixelRatio || 1); el.className = "cut"; el.width = Math.round(W * k); el.height = Math.round(H * k); el.setAttribute("role", "img"); el.setAttribute("aria-label", [o.title.join(" "), o.small, ...o.pills].join(", "));
    const draw = film(o, { minis, stage, badge, who, hero, foes }, W, H, k, (w, h) => { const c = D.createElement("canvas"); c.width = w; c.height = h; return c; }, [px("--sl"), px("--sr")]), c = el.getContext("2d"); D.body.append(el);
    const speed = LEN / o.ms, t0 = performance.now(); let end = 0, from = 0; const go = (now) => { if (!el.isConnected) return; const t = Math.max(0, now - t0) * speed, s = end ? lim((now - end) / SHUT) : 0; if (s >= 1) return el.remove(); draw(c, end ? from : t, s); requestAnimationFrame(go); }; requestAnimationFrame(go);
    const jobs = (o.beats || []).map(([t, f]) => setTimeout(f, t / speed)); await ST.wait(o.ms); jobs.forEach(clearTimeout); end = performance.now(); from = (end - t0) * speed; el.style.pointerEvents = "none"; setTimeout(() => el.remove(), SHUT + 400); await ST.wait(SHUT * .7);
  }
  cut.warm = (list) => { const go = () => list.forEach((s) => { if (s) new Image().src = s; }); (root.requestIdleCallback || ((f) => setTimeout(f, 300)))(go, { timeout: 1500 }); }; // 곧 쓸 그림을 미리 받아 둠
  cut.film = film; cut.HIT = HIT; cut.STAGE = STAGE; cut.LEN = LEN; cut.SHUT = SHUT; CM.cut = cut;
})(globalThis);
