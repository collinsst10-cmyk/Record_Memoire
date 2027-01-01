/**
 * CREW MARBLE — 용원 미니게임의 화면: 놀이 정해지기(reel · spin) · 놀이(html · run) · 결과(result) · 구슬(marbles). 놀이의 이름과 셈은 games.js, 규칙은 yongwon.js, 무대와 효과는 play-stage.js, 모양은 css/play.css
 *   사용자 2027-01-02 「미니게임도 좀더 정교하게 만들고. 미니게임은 고르는게 아니고 랜덤으로 정해지게 해줘」 → 화면 전체를 쓰고, 놀이는 규칙이 뽑아(yongwon.js) 네 장이 돌다 멈추는 것으로 보여 줌. 한 번 누르면 끝나는 것 · 5초 안팎은 그대로
 *   RUN.{놀이}(X, o) — X 무대, o = { seed 모두 같은 난수 씨, snd, me · foe 나와 상대 { char, seat }, ease(값) 놀이 성공 폭, end(값) } → 눌렀을 때 부를 함수. end 는 한 번만. 「시작」 전(X.on 이 아님)에는 가만히 서 있는 모습
 *   창이 사라지면(시간이 지나 저절로 넘어감) 조용히 그만둠
 */
(function (root) {
  const CM = root.CM, A = CM.assets, E = CM.economy, G0 = CM.games.GAMES, S0 = CM.playStage, { clamp, mix, out, pop } = S0, esc = CM.cards.esc, LIMIT = 5000, goal = () => (E.play ? E.play.goal : 4), rnd = (seed) => CM.engine.rng(seed), r1 = (v) => Math.round(v * 10) / 10;
  const marbles = (n, all = goal()) => `<span class="mbs" role="img" aria-label="구슬 ${n}개">${Array.from({ length: Math.max(all, n) }, (_, i) => `<u class="mb${i < n ? " is-on" : ""}"></u>`).join("")}</span>`;
  const buzz = (v) => { try { if (navigator.vibrate) navigator.vibrate(v); } catch (e) {} };
  const word = (p) => (p >= 97 ? "완벽!" : p >= 85 ? "훌륭해요!" : p >= 60 ? "좋아요!" : "아쉬워요!"); // p = 100 점 만점
  const LOOK = { kiwa: { bg: "play/bg-kiwa.webp", sky: ["#ffe9c4", "#f7c98a"] }, duel: { bg: "play/bg-duel.webp", sky: ["#2b2354", "#f3a35c"] }, homer: { bg: "play/bg-homer.webp", sky: ["#7cc6f5", "#dff3ff"] }, punch: { bg: "play/bg-punch.webp", sky: ["#1b2c5e", "#4a3b8f"] } };

  const RUN = {
    // 기와 격파: 막대가 오가고, 누르면 쌓인 기와 뒤에서 뛰어올라 내려찍음. 힘만큼 위에서부터 쩍쩍 갈라짐
    kiwa(X, o) {
      const { q, W } = X, cx = W / 2, N = 10, P = 5.1, HW = 80, BED = 151, top = (i) => BED - (N - i) * P, FEET = 161, TALL = 122, SWEEP = 600, LEAP = 330, DROP = 430, GAP = 38, r = rnd(o.seed + 7), jag = Array.from({ length: N }, () => [r() * 8 - 4, r() * 6 - 3, r() * 8 - 4, r()]); let hit = null, v = 0, n = 0, broke = 0, x = .5, down = false, soft = false; const at = [];
      // 기와 한 장(side 0) 또는 갈라진 반쪽(-1 왼쪽 · 1 오른쪽). 바깥 끝을 축으로 안쪽이 내려앉음
      const slab = (i, side, a = 0, dx = 0, dy = 0) => {
        const y = top(i) + P, T = 7.6, B = 9, J = jag[i]; q.save(); q.translate(cx + side * HW + dx, y + dy); q.rotate(-side * a); q.translate(-side * HW, 0); const bow = (u) => -B * (1 - u * u) * .5, l = side > 0 ? J[0] : -HW, e = side < 0 ? J[0] : HW;
        X.shape((p) => { p.moveTo(l, bow(l / HW) - T); p.quadraticCurveTo((l + e) / 2, 2 * bow((l + e) / 2 / HW) - (bow(l / HW) + bow(e / HW)) / 2 - T, e, bow(e / HW) - T); if (side < 0) { p.lineTo(J[1], bow(0) - T * .6); p.lineTo(J[2], bow(0) - T * .3); } p.lineTo(e, bow(e / HW)); p.quadraticCurveTo((l + e) / 2, 2 * bow((l + e) / 2 / HW) - (bow(l / HW) + bow(e / HW)) / 2, l, bow(l / HW)); if (side > 0) { p.lineTo(J[2], bow(0) - T * .3); p.lineTo(J[1], bow(0) - T * .6); } p.closePath(); }, X.grad(0, -B / 2 - T, 0, 1, [0, "#8c9bb0"], [.3, "#5d6c83"], [.62, "#3f4b60"], [1, "#272f40"]), 1.5);
        q.strokeStyle = "#dfe9f580"; q.lineWidth = 1.1; q.beginPath(); q.moveTo(l + 4, bow((l + 4) / HW) - T + 1.9); q.quadraticCurveTo((l + e) / 2, 2 * bow((l + e) / 2 / HW) - (bow(l / HW) + bow(e / HW)) / 2 - T + 1.9, e - 4, bow((e - 4) / HW) - T + 1.9); q.stroke();
        if (side) { q.strokeStyle = "#b98b6a"; q.lineWidth = 1.8; q.beginPath(); q.moveTo(J[0] - side * -1, bow(0) - T + 1.6); q.lineTo(J[1] + side, bow(0) - T * .6); q.lineTo(J[2] + side, bow(0) - 1.4); q.stroke(); } q.restore();
      };
      const block = (bx) => { X.shade(bx, 170, 22); X.shape((p) => p.roundRect(bx - 15, BED - 2, 30, 20, 2), X.grad(0, BED, 0, 170, [0, "#d9d2c6"], [1, "#9c9284"]), 1.8); q.fillStyle = "#0000001f"; q.fillRect(bx - 14, BED + 5, 28, 5); };
      const shard = ["#8c9bb0", "#5d6c83", "#39445a", "#b98b6a"];
      return X.run({
        scene() {
          if (hit == null && X.on) { const u = (X.t / SWEEP) % 2; x = u < 1 ? u : 2 - u; if (X.t > LIMIT) { hit = -1; soft = true; o.snd("bad", .4); setTimeout(() => o.end(0), 700); } } else if (!X.on) x = .5 + Math.sin(X.i / 700) * .12;
          const k = hit > 0 ? X.t - hit : 0, all = n === N, rest = down ? (all ? 169 : top(n) - 5) : 0;
          const body = () => {
            if (!hit || hit < 0) return X.man(o.me, cx, FEET, TALL, { sy: 1 + Math.sin(X.i / 260) * .012, r: soft ? .06 : 0 });
            if (k < 90) return X.man(o.me, cx, FEET, TALL, { sy: 1 - .16 * out(k / 90), sx: 1 + .1 * out(k / 90) });
            if (k < LEAP) { const u = out((k - 90) / (LEAP - 90)); return X.man(o.me, cx, FEET - 118 * u, TALL, { air: 1, sy: 1.1 - .1 * u, sx: .94 + .06 * u, glow: v > 84 ? "#ffd23e" : null }); }
            if (k < DROP) { const u = (k - LEAP) / (DROP - LEAP), y = mix(FEET - 118, top(0) - 5, u * u); [3, 2, 1].forEach((g) => X.man(o.me, cx, y - g * 17 * u, TALL, { air: 1, a: .16, tint: v > 84 ? "#ffd23e" : "#ffffff", sy: 1.14 })); return X.man(o.me, cx, y, TALL, { air: 1, sy: 1.1, sx: .95, glow: v > 84 ? "#ffd23e" : null }); }
            const land = clamp((k - DROP) / 200), y = Math.min(rest, top(broke) - 5 + (all && broke === N ? 20 * clamp((k - DROP - N * GAP) / 90) : 0)); X.man(o.me, cx, y, TALL, { air: !all, sy: 1 - .2 * (1 - out(land)), sx: 1 + .14 * (1 - out(land)) });
          };
          if (!down && (!hit || k < LEAP)) body();
          block(cx - 64); block(cx + 64); X.shade(cx, 171, 78, .7);
          if (k >= DROP && !down) { down = true; X.stop(v > 84 ? 95 : 55); X.shake(7 + v / 8); X.punch(1.08 + v / 900); X.look(1, cx); X.flash(v > 96 ? .5 : .22); X.star(cx, top(0) - 2, 22 + v * .26); X.ring(cx, top(0), 90 + v, .3, "#fff3c4"); X.lines(cx, top(0), 360, "#fff8e0"); o.snd("slam", .45 + v / 190); buzz(v > 84 ? [30, 30, 50] : 25); }
          while (down && broke < n && k - DROP >= broke * GAP) { const y = top(broke); at[broke] = X.t; X.bits(cx, y, 9, shard, { v: 1 + v / 220, floor: 172, l: 1.4 }); X.puff(cx, y + 4, 2, "#cfc6b6", { w: 30 }); X.shake(5 + broke * .5); o.snd("knock", .5, .8 + broke * .07); broke++; if (broke === N) { X.shake(12); X.puff(cx, 168, 14, "#e2d3b8", { w: 70, v: 130 }); o.snd("thud", .6); } }
          for (let i = N - 1; i >= 0; i--) { if (i >= broke) { slab(i, 0, 0, 0, down && i === broke ? -Math.abs(Math.sin((k - DROP) / 30)) * 1.4 * Math.exp(-(k - DROP) / 180) : 0); continue; } const u = (X.t - at[i]) / 240, b = u < 1 ? u * u : 1 - Math.sin(clamp((u - 1) * 1.6) * Math.PI) * .1, lean = all ? .205 : .035 + .02 * (n - i); [-1, 1].forEach((s) => slab(i, s, lean * b, s * b * (all ? 3 + jag[i][3] * 7 : 9 + (n - i) * 2.4 + jag[i][3] * 6), all ? 0 : -1)); }
          if (down || (hit > 0 && k >= LEAP)) body();
          if (hit > 0 && !down) { if (k < LEAP) X.look(1.12, cx, 60, .01); else X.look(1.16, cx, 110, .03); }
        },
        ui() {
          // 힘 막대: 가운데일수록 셈
          const gw = Math.min(W * .62, 300), gx = cx - gw / 2, gy = 182; if (X.on) {
            X.shape((p) => p.roundRect(gx - 5, gy - 5, gw + 10, 19, 9.5), "#12204a", 1.6); q.save(); q.beginPath(); q.roundRect(gx, gy, gw, 9, 4.5); q.clip(); q.fillStyle = X.grad(gx, 0, gx + gw, 0, [0, "#3f7fe0"], [.3, "#5fc6c0"], [.4, "#ffd23e"], [.46, "#ff8a2a"], [.485, "#ff3b3b"], [.515, "#ff3b3b"], [.54, "#ff8a2a"], [.6, "#ffd23e"], [.7, "#5fc6c0"], [1, "#3f7fe0"]); q.fillRect(gx, gy, gw, 9); q.fillStyle = "#ffffff4d"; q.fillRect(gx, gy, gw, 3); q.restore(); q.fillStyle = "#fff"; q.fillRect(cx - .8, gy - 2, 1.6, 13);
            const m = gx + gw * x, done = hit > 0, z = done ? 1 + .5 * (1 - out((X.t - hit) / 200)) : 1; q.save(); q.translate(m, gy + 4.5); q.scale(z, z); X.shape((p) => { p.moveTo(-7, -17); p.lineTo(7, -17); p.lineTo(7, -12); p.lineTo(2.2, -6); p.lineTo(2.2, 8); p.lineTo(-2.2, 8); p.lineTo(-2.2, -6); p.lineTo(-7, -12); p.closePath(); }, X.grad(0, -17, 0, 8, [0, "#ffffff"], [1, done ? "#ffd23e" : "#cfe0ff"]), 1.8); q.restore();
          }
          if (down) X.verdict(word(v), `${n}장!`, W * .5 + Math.min(W * .32, 138), 96, X.t - hit - DROP - n * GAP, v >= 85);
          if (soft) X.say("시간이 지났어요!", cx, 50, 28);
        },
      }), () => { if (hit != null) return; const u = (X.now() / SWEEP) % 2; x = u < 1 ? u : 2 - u; hit = X.t || 1; v = o.ease(Math.max(1, r1(100 - Math.abs(x - .5) * 200))); n = CM.games.tiles(v); o.snd("press", .5); setTimeout(() => o.snd("fly", .5, 1.2), 90); setTimeout(() => o.end(v), DROP + n * GAP + 1000); };
    },

    // 순간 승부: 해 질 녘 부두에서 마주 보다가 느낌표가 뜨는 순간. 그 전에 누르면 실패
    duel(X, o) {
      const { q, W } = X, r = rnd(o.seed), WAIT = 1100 + r() * 2300, L = W * .26, R = W * .74, G = 181, TALL = 96, CUT = 230, FALL = 470; let shown = 0, hit = null, v = 0, late = false, beat = 0, fell = false;
      const leaf = Array.from({ length: 13 }, () => [Math.random() * W, Math.random() * 170, .5 + Math.random(), Math.random() * 6, ["#e8542f", "#f4a13a", "#c93a3a"][Math.floor(Math.random() * 3)]]);
      return X.run({
        scene(dt) {
          const t = X.t, k = hit ? t - hit : 0, win = v > 0 && v <= 450;
          if (X.on && !hit) { X.look(1 + .2 * clamp(t / 3400), W / 2, 118, .02); if (!shown && t >= beat) { beat = t + 900; o.snd("heart", .45); } }
          // 벤 순간: 세상이 두 색만 남음
          if (v && k < CUT) {
            q.fillStyle = X.grad(0, X.top, 0, 200, [0, "#b3142a"], [1, "#ea4a2c"]); q.fillRect(-60, X.top - 60, W + 120, 320 - X.top); q.fillStyle = "#ffe9b8"; q.beginPath(); q.arc(W / 2, 92, 62, 0, 7); q.fill(); q.fillStyle = "#1a1020"; q.fillRect(-60, G - 3, W + 120, 60);
            X.man(o.foe, R, G, TALL, { tint: "#1a1020", flip: 1, air: 1, r: -.05 }); X.man(o.me, mix(R + 24, R + 50, out(k / CUT)), G, TALL, { tint: "#1a1020", air: 1, r: .24 });
            const u = out(k / 90), x1 = -20, x2 = mix(-20, W + 30, u), y = (x) => G - 30 - (x / W) * 40, th = 9 * (1 - k / CUT) + 1.5; q.fillStyle = "#fff"; q.beginPath(); q.moveTo(x1, y(x1)); q.quadraticCurveTo((x1 + x2) / 2, y((x1 + x2) / 2) - th, x2, y(x2)); q.quadraticCurveTo((x1 + x2) / 2, y((x1 + x2) / 2) + th, x1, y(x1)); q.fill(); return;
          }
          const calm = Math.sin(X.i / 300) * .012, hop = shown && !hit ? Math.sin(clamp((performance.now() - shown) / 180) * Math.PI) * 9 : 0, down = win ? clamp((k - FALL) / 300) : 0, lose = late ? clamp((k - 260) / 300) : 0, trip = hit && !v && !late ? clamp(k / 260) : 0;
          if (win && down > 0 && !fell) { fell = true; X.star(R, G - 48, 42); X.stop(60); X.shake(12); o.snd("hit", .9, 1.05); setTimeout(() => { o.snd("thud", .7); X.puff(R - 50, G - 2, 9, "#d8a488", { w: 40, v: 100 }); X.shake(6); }, 260); buzz([20, 40, 40]); }
          const wob = v && !win ? Math.sin(k / 40) * .12 * Math.exp(-k / 400) : 0;
          X.man(o.foe, late ? mix(R, L + 44, out(k / 120)) : R - down * 20, G, TALL, { flip: 1, sy: 1 - calm, dy: -hop - Math.sin(down * Math.PI) * 24, r: down ? -down * down * 1.45 : wob });
          X.man(o.me, v ? R + 50 : L + trip * 22, G, TALL, { sy: 1 + calm, dy: -hop - Math.sin(lose * Math.PI) * 20, r: v ? .1 * (1 - clamp((k - CUT) / 200)) : lose ? -1.45 * lose * lose : trip ? 1.3 * trip * trip : 0 });
          leaf.forEach((p) => { p[0] -= dt * .035 * p[2]; p[1] += dt * .018 * p[2]; p[3] += dt * .003; if (p[0] < -10) p[0] = W + 10; if (p[1] > 190) p[1] = X.top; q.save(); q.translate(p[0], p[1]); q.rotate(p[3]); q.scale(1, .4 + .6 * Math.abs(Math.sin(p[3] * 1.7))); q.fillStyle = p[4]; q.beginPath(); q.moveTo(-4 * p[2], 0); q.quadraticCurveTo(0, -4 * p[2], 5 * p[2], 0); q.quadraticCurveTo(0, 4 * p[2], -4 * p[2], 0); q.fill(); q.restore(); });
        },
        ui() {
          const t = X.t, k = hit ? t - hit : 0, bar = X.on ? 15 * out(t / 400) * (hit ? 1 - out((k - 300) / 300) : 1) : 0; if (bar > 0) { q.fillStyle = "#0a0714"; q.fillRect(0, X.top, W, bar); q.fillRect(0, 200 - bar, W, bar + 1); }
          if (X.on && !hit && !shown && t >= WAIT) { shown = performance.now(); o.snd("alert", .7); X.flash(.4); X.lines(W / 2, 84, 420, "#fff2c8"); X.punch(1.06); }
          if (shown && !hit) {
            const u = performance.now() - shown, z = u < 110 ? 1.9 - .9 * out(u / 110) : 1 + Math.sin(u / 45) * .02; q.save(); q.translate(W / 2, 84); q.scale(z, z); q.rotate(.06); X.shape((p) => { for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, m = i % 2 ? 42 : 62 + (i % 3) * 7; p.lineTo(Math.cos(a) * m * 1.15, Math.sin(a) * m * .82); } p.closePath(); }, "#ffd23e", 3); X.shape((p) => { p.moveTo(-11, -38); p.lineTo(11, -38); p.lineTo(5.5, 11); p.lineTo(-5.5, 11); p.closePath(); }, "#e5202f", 3); X.shape((p) => p.arc(0, 25, 8, 0, 7), "#e5202f", 3); q.restore();
            if (u > 1500) { hit = X.t; late = true; o.snd("nope", .5); setTimeout(() => o.snd("thud", .6), 420); o.end(0, 1100); }
          }
          if (v) X.verdict(word(v <= 250 ? 100 : v <= 330 ? 90 : v <= 450 ? 70 : 0), `${(v / 1000).toFixed(3)}초`, W * .36, 76, k - CUT - 40, v <= 330); else if (hit) X.say(late ? "늦었어요!" : "너무 빨랐어요!", W / 2, 66, 38, "ice", pop(k / 260));
        },
      }), () => { if (hit) return; const ms = shown ? performance.now() - shown : 0; hit = X.t || 1; v = shown ? o.ease(Math.max(1, Math.round(ms))) : 0; if (v) { X.look(1, W / 2, 100, .05); X.shake(9); o.snd("fly", .8, 1.35); o.snd("catch", .5, 1.2); buzz(35); } else { X.look(1, W / 2); o.snd("nope", .5); setTimeout(() => { o.snd("thud", .5); X.puff(L + 40, G - 2, 6, "#d8a488"); X.shake(5); }, 240); } o.end(v, v ? 1750 : 1250); };
    },

    // 홈런 치기: 타자 등 뒤에서 봄. 공이 다가와 고리가 겹치는 순간에 누름. 어긋난 만큼 덜 날아감
    homer(X, o) {
      const { q, W } = X, r = rnd(o.seed), WIND = 700 + r() * 900, FLY = 470 + r() * 330, AT = WIND + FLY, B = { x: W * .5 + 6, y: 128 }, M = { x: W * .5 + 58, y: 148 }, H = { x: M.x - 9, y: 124 }, GO = 1150, lane = r() * 2 - 1; let hit = null, v = 0, side = 0, over = false, boomed = false, land = false, trail = [];
      const near = (u) => { const a = 1 / (1 + 3.6 * (1 - u)), a0 = 1 / 4.6; return (a - a0) / (1 - a0); }; // 멀리서는 천천히, 가까이서는 훅 커짐
      const ball = (x, y, z, spin) => { X.shape((p) => p.arc(x, y, z, 0, 7), X.ball(x, y, z, [0, "#ffffff"], [.7, "#f0ece4"], [1, "#bdb6ab"]), Math.min(1.8, z * .22)); if (z < 4) return; q.save(); q.beginPath(); q.arc(x, y, z * .95, 0, 7); q.clip(); q.translate(x, y); q.rotate(spin); q.strokeStyle = "#dd3b36"; q.lineWidth = z * .13; [-1, 1].forEach((s) => { q.beginPath(); q.arc(s * z * 1.15, 0, z * .85, 0, 7); q.stroke(); }); q.restore(); };
      const END = () => (v < 110 ? { x: B.x + side * W * .3, y: mix(168, 134, v / 110), up: 20 + v * .5 } : { x: B.x + side * W * .2 + lane * W * .12, y: 92, up: 70 + (v - 110) * .5 });
      const bat = (x, y, a, blur) => {
        if (blur > 0) { q.save(); q.globalAlpha = .7 * blur; q.fillStyle = "#fff8dc"; q.beginPath(); q.ellipse(x, y, 66, 40, 0, a - 1.5, a); q.ellipse(x, y, 34, 20, 0, a, a - 1.5, true); q.fill(); q.restore(); }
        q.save(); q.translate(x, y); q.rotate(a); X.shape((p) => { p.moveTo(-9, -3.6); p.quadraticCurveTo(-12, 0, -9, 3.6); p.lineTo(-6, 2.3); p.lineTo(18, 3); p.quadraticCurveTo(40, 7.6, 60, 7); p.quadraticCurveTo(69, 0, 60, -7); p.quadraticCurveTo(40, -7.6, 18, -3); p.lineTo(-6, -2.3); p.closePath(); }, X.grad(0, -7, 0, 7, [0, "#f9d79b"], [.45, "#dd9f52"], [1, "#9a5f26"]), 2); q.fillStyle = "#7c4a1e"; q.fillRect(-4, -2.2, 15, 4.6); q.strokeStyle = "#fff3d0b0"; q.lineWidth = 1.5; q.beginPath(); q.moveTo(26, -3.4); q.lineTo(56, -4.4); q.stroke(); q.restore();
      };
      return X.run({
        scene() {
          const t = X.t, k = hit ? t - hit : 0, u = X.on ? (t - WIND) / FLY : -1;
          // 마운드 · 홈
          X.shape((p) => p.ellipse(M.x, M.y + 1, 36, 6.5, 0, 0, 7), X.grad(0, M.y - 5, 0, M.y + 7, [0, "#dcab74"], [1, "#b57f49"]), 0); q.fillStyle = "#fff"; q.fillRect(M.x - 6, M.y - 1.5, 12, 1.8);
          q.strokeStyle = "#fffdf4cc"; q.lineWidth = 2; q.beginPath(); q.moveTo(B.x - 84, 200); q.lineTo(B.x - 66, 176); q.lineTo(B.x - 24, 176); q.lineTo(B.x - 30, 200); q.moveTo(B.x + 30, 200); q.lineTo(B.x + 24, 176); q.lineTo(B.x + 66, 176); q.lineTo(B.x + 84, 200); q.stroke(); X.shape((p) => { p.moveTo(B.x - 14, 180); p.lineTo(B.x + 14, 180); p.lineTo(B.x + 17, 187); p.lineTo(B.x, 195); p.lineTo(B.x - 17, 187); p.closePath(); }, "#fffdf6", 1.5);
          // 투수: 몸을 젖혔다가 던짐
          const w = X.on ? clamp((t - WIND + 420) / 420) : 0, thr = X.on ? clamp((t - WIND) / 140) : 0; X.man(o.foe, M.x, M.y, 44, { r: w < 1 ? .2 * Math.sin(w * Math.PI * .5) : -.2 * (1 - out((t - WIND) / 400)), dy: w < 1 ? -7 * Math.sin(w * Math.PI) : 0, sy: thr && thr < 1 ? .92 : 1 });
          if (X.on && u < 0 && w > 0) ball(H.x + 20 * w, H.y - 6 * w, 2.4, 0);
          const gone = hit && v, far = gone && k > 200;
          // 날아가는 공
          const fly = () => { const e = END(), f = clamp(k / GO), g = 1 - Math.pow(1 - f, 1.7), x = mix(B.x, e.x, g), y = mix(B.y, e.y, g) - Math.sin(Math.PI * Math.min(1, g)) * e.up, z = mix(11, v < 110 ? 2.6 : 1.5, Math.pow(g, .55)); if (f < 1) { trail.push([x, y, z]); if (trail.length > 22) trail.shift(); } else trail.shift(); trail.forEach(([a, b, c], i) => { q.fillStyle = `rgba(255,${v >= 120 ? 190 : 240},${v >= 120 ? 50 : 200},${i / 34})`; q.beginPath(); q.arc(a, b, c * (.3 + i / 30), 0, 7); q.fill(); });
            if (f < 1 || v < 110) ball(x, y - (f >= 1 ? Math.abs(Math.sin((k - GO) / 90)) * 5 * Math.exp(-(k - GO) / 160) : 0), z, k / 40); X.look(v >= 110 ? 1.22 : 1.1, x, y + 14, .006); if (f >= 1 && !land) { land = true; if (v < 110) { X.puff(x, y, 4, "#cfe2a0", { w: 8, v: 30 }); o.snd("hop", .4); } } };
          if (far) fly();
          // 타자(뒷모습): 어깨 위에 든 방망이를 휘두름
          const sw = hit ? out(k / 70) : 0, thru = hit ? out((k - 70) / 220) : 0, px = B.x - 62, py = 211, sway = hit ? 0 : Math.sin(X.i / 210) * .05, load = X.on && !hit ? clamp((t - WIND) / FLY) * .16 : 0, a = mix(-1.66 + sway - load, -.1, sw) + thru * .95, hx = mix(px + 31, px + 37, sw) + thru * 5, hy = mix(150, 136, sw) + thru * 8;
          X.man(o.me, px, py, 122, { back: 1, r: mix(-.03 - load * .3, .07, sw) + sway * .15, dx: -3 + 6 * sw }); if (a < -.9) bat(hx, hy, a, 0); X.arm(o.me, px + 16 + 5 * sw, 151, hx - 2, hy + 1, 10); if (a >= -.9) bat(hx, hy, a, hit ? 1 - clamp((k - 50) / 130) : 0); X.fist(hx - 3, hy + 1, 6); X.fist(hx + 5, hy - 1 + 3 * sway, 6);
          // 오는 공과 겹쳐야 할 고리
          if (u >= 0 && !gone) { const g = near(Math.min(u, 1.25)), x = mix(H.x + 20, B.x, g), y = mix(H.y - 6, B.y, g) - Math.sin(Math.PI * clamp(u)) * 7 + Math.max(0, u - 1) * 90; if (u < 1.3) { if (!hit && !over) { const c = mix(62, 15, clamp(u)); q.lineWidth = 3.4; q.strokeStyle = u > .86 && u < 1.14 ? "#ffd23e" : "#ffffffe0"; q.beginPath(); q.arc(B.x, B.y, Math.max(13, c), 0, 7); q.stroke(); } ball(x, y, mix(2.4, 11.5, g), t / 50); } }
          if (!hit && !over) { q.strokeStyle = "#1a2c58"; q.lineWidth = 4.2; q.beginPath(); q.arc(B.x, B.y, 15, 0, 7); q.stroke(); q.strokeStyle = "#fff"; q.lineWidth = 2; q.stroke(); }
          if (gone && !far) fly();
          if (v >= 120 && k > GO - 80 && !boomed) { boomed = true; o.snd("firework", .6); [0, 190, 380].forEach((ms, i) => setTimeout(() => { const x = W * [.3, .72, .5][i], y = [44, 38, 62][i]; X.bits(x, y, 26, [["#ffd23e", "#fff"], ["#ff6b5e", "#ffe08a"], ["#7fe3ff", "#fff"]][i], { g: 120, v: .8, l: 1.3 }); X.ring(x, y, 46, 1, "#fff6c9"); X.shake(3); }, ms)); }
          if (!hit && !over && X.on && t > AT + 260) { over = true; X.over = t; o.snd("bad", .4); o.end(0, 900); }
        },
        ui() {
          const k = hit ? X.t - hit : 0; if (v) X.verdict(v >= 120 ? "홈런!" : v >= 75 ? "멀리 갔어요!" : "안타!", `${(v * out(k / GO)).toFixed(1)}미터`, W * .5 + Math.min(W * .25, 112), 84, k - 260, v >= 120, W < 390 ? 33 : 40);
          if ((hit && !v) || over) X.say("헛스윙!", W / 2 + Math.min(W * .26, 110), 74, 38, "ice", pop((hit ? k - 60 : X.t - X.over) / 260));
        },
      }), () => { if (hit || over || X.now() < 120) return; const err = X.now() - AT; hit = X.t || 1; side = clamp(err / 75, -1, 1); v = o.ease(CM.games.fly(Math.abs(err))); o.snd("fly", .6, 1.3); if (v) { X.stop(70 + v * .5); X.shake(7 + v / 9); X.punch(1.06); X.flash(v >= 120 ? .45 : .2); X.star(B.x, B.y, 24 + v * .17); X.ring(B.x, B.y, 60 + v * .6); X.lines(B.x, B.y, 340); X.bits(B.x, B.y, 14, ["#ffd23e", "#fff", "#ff9b3d"]); o.snd("hit", .5 + v / 250, 1.15); buzz(v >= 120 ? [30, 30, 60] : 25); } o.end(v, v ? GO + 650 : 1000); };
    },

    // 펀치 기계: 힘이 차올랐다가 끝에서 뚝 떨어짐. 갈수록 빨라짐. 글러브로 펀치볼을 침
    punch(X, o) {
      const { q, W } = X, bx = W * .57, LAPS = [1150, 950, 800, 700, 640, 640], HIT = 105, SEG = 15, px = bx - 92, gx = Math.min(W - 46, bx + 104); let hit = null, v = 0, p = 0, done = false, lit = 0, soft = false;
      const power = (t) => { for (const n of LAPS) { if (t < n) return Math.min(1, Math.pow(t / (n - 45), 1.7)); t -= n; } return -1; };
      const glove = (x, y, a, z = 1) => { q.save(); q.translate(x, y); q.rotate(a); q.scale(z, z); X.shape((c) => c.roundRect(-25, -8, 13, 16, 3), X.grad(0, -8, 0, 8, [0, "#ffffff"], [1, "#b9c3d6"]), 2); X.shape((c) => { c.moveTo(-13, -10); c.quadraticCurveTo(-2, -18, 11, -14); c.quadraticCurveTo(23, -9, 21, 3); c.quadraticCurveTo(18, 15, 2, 14); c.quadraticCurveTo(-9, 14, -13, 9); c.closePath(); }, X.ball(3, -2, 18, [0, "#ff9a86"], [.45, "#e5352f"], [1, "#8f1420"]), 2.2); X.shape((c) => { c.moveTo(-8, 1); c.quadraticCurveTo(2, -5, 9, 1); c.quadraticCurveTo(10, 8, 1, 8); c.quadraticCurveTo(-6, 8, -8, 1); }, "#d12a2b", 1.8); q.fillStyle = "#ffffff8c"; q.beginPath(); q.ellipse(4, -9.5, 7, 2.4, -.15, 0, 7); q.fill(); q.restore(); };
      // 숫자판: 켜진 획만 밝음
      const SEGS = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];
      const digit = (x, y, n, on) => { const w = 15, h = 13; [[2, 0, w, 0], [0, 2, 0, h], [w + 2, 2, w + 2, h], [2, h + 2, w, h + 2], [0, h + 4, 0, 2 * h + 2], [w + 2, h + 4, w + 2, 2 * h + 2], [2, 2 * h + 4, w, 2 * h + 4]].forEach(([a, b, c, d], i) => { const l = n != null && SEGS[n][i] === "1"; q.strokeStyle = l ? on : "#ffffff12"; q.lineWidth = 3.6; q.lineCap = "round"; q.beginPath(); q.moveTo(x + a, y + b); q.lineTo(x + c, y + d); q.stroke(); }); };
      return X.run({
        scene() {
          const t = X.t; if (X.on && hit == null) { p = power(t); if (p < 0) { p = 0; hit = -1; soft = true; o.snd("bad", .4); o.end(0, 700); } const s = Math.floor(p * 5); if (s > lit) o.snd("tick", .25, .8 + s * .12); lit = s; } else if (!X.on) p = .3 + .2 * Math.sin(X.i / 600);
          const k = hit > 0 ? t - hit : 0, after = k > HIT ? (k - HIT) / 1000 : 0; if (X.on && hit == null) X.look(1 + .05 * p, mix(W / 2, bx, .3), 110, .02);
          if (k >= HIT && !done) { done = true; X.stop(60 + v * .9); X.shake(7 + v / 6); X.punch(1.05 + v / 900); X.look(1, W / 2, 100, .005); X.flash(v > 90 ? .5 : .2); X.star(bx - 26, 120, 24 + v * .3); X.ring(bx - 20, 120, 60 + v); X.lines(bx - 22, 120, 360, v > 84 ? "#ffe9a0" : "#ffffff"); X.bits(bx - 22, 120, 8 + v / 6, ["#ffd23e", "#fff", "#ff6b5e"], { a: Math.PI, fan: 2.4, v: .7 + v / 120 }); o.snd(v > 60 ? "slam" : "hit", .5 + v / 190); buzz(v > 84 ? [30, 25, 70] : 30); }
          // 펀치볼: 위의 빨간 몸통에 매달려 있다가 뒤로 젖혀짐
          const sway = done ? Math.sin(after * 10.5) * Math.exp(-after * 1.9) * (.3 + v / 95) : Math.sin(X.i / 700) * .02, flat = done ? Math.exp(-after * 16) * (.1 + v / 330) : 0, top = Math.min(18, X.top + 18);
          X.shade(bx, 178, 30, .8); q.save(); q.translate(bx, 30); q.rotate(-clamp(sway, -1.25, 1.25)); X.shape((c) => c.roundRect(-4, 0, 8, 34, 3), X.grad(-4, 0, 4, 0, [0, "#eef2f8"], [1, "#8893a8"]), 2); q.translate(0, 74); q.scale(1 - flat, 1 + flat * .4);
          X.shape((c) => { c.moveTo(-8, -46); c.bezierCurveTo(-16, -38, -33, -14, -33, 8); c.bezierCurveTo(-33, 30, -17, 42, 0, 42); c.bezierCurveTo(17, 42, 33, 30, 33, 8); c.bezierCurveTo(33, -14, 16, -38, 8, -46); c.closePath(); }, X.ball(-3, 2, 44, [0, "#ffb39c"], [.35, "#ee4a3a"], [.75, "#c02029"], [1, "#7b0f1c"]), 2.6); q.strokeStyle = "#5e0b16b0"; q.lineWidth = 1.5; q.beginPath(); q.moveTo(0, -45); q.bezierCurveTo(-15, -22, -15, 22, 0, 41); q.moveTo(0, -45); q.bezierCurveTo(15, -22, 15, 22, 0, 41); q.stroke(); q.fillStyle = "#ffffffa6"; q.beginPath(); q.ellipse(-14, -11, 5, 13, .42, 0, 7); q.fill(); X.shape((c) => c.roundRect(-10, -51, 20, 9, 3), "#39445f", 2); q.restore();
          X.shape((c) => c.roundRect(bx - 58, X.top - 70, 116, 104 - X.top, 12), X.grad(0, top - 20, 0, 34, [0, "#e03a34"], [1, "#a81622"]), 2.6); X.shape((c) => c.roundRect(bx - 20, 30, 40, 9, 4), "#39445f", 2.2); [-46, 46].forEach((d) => X.shape((c) => c.arc(bx + d, 25, 3, 0, 7), "#ffd88a", 1.3)); q.fillStyle = "#ffffff40"; q.fillRect(bx - 50, 30.5, 26, 1.6);
          // 치는 사람: 뒤로 당겼다가 쭉
          const pull = hit > 0 ? 1 - clamp(k / 45) : .35 + .65 * p, go = hit > 0 ? (k < HIT ? Math.pow(clamp(k / HIT), 2) : 1 - out(after / .5)) : 0, shakeX = !hit && X.on && p > .8 ? Math.sin(X.i / 14) * 1.4 : 0, hx = mix(px + 36 - pull * 20, bx - 36, go), hy = mix(139 + pull * 4, 121, go), body = px + 9 * go + shakeX - pull * 4;
          if (go > .2 && k < HIT) [3, 2, 1].forEach((g) => { q.globalAlpha = .2; glove(hx - g * 15, hy + g * 2, -.12); q.globalAlpha = 1; });
          X.man(o.me, body, 183, 108, { r: .16 * go - .07 * pull, sy: 1 - .04 * pull, glow: !hit && X.on && p > .86 ? "#ffd23e" : null }); X.arm(o.me, body + 14, 139, hx - 20, hy + 2, 10); glove(hx, hy, mix(.15, -.1, go), 1 + .25 * go);
        },
        ui() {
          const f = hit > 0 ? v / 100 : p, y0 = 168, gh = 8.2, n = Math.round(f * SEG), k = hit > 0 ? X.t - hit - HIT : -1, sh = Math.round(v * 9.99 * out(k / 600)), face = k >= 0 ? sh : 0;
          // 힘 눈금
          X.shape((c) => c.roundRect(gx - 15, y0 - SEG * gh - 7, 30, SEG * gh + 13, 9), "#0c1330", 2.2); for (let i = 0; i < SEG; i++) { const c = i > 12 ? "#ff3d3d" : i > 8 ? "#ffb02e" : i > 4 ? "#ffe14d" : "#58c8ff"; q.globalAlpha = i < n ? 1 : .16; q.fillStyle = c; q.beginPath(); q.roundRect(gx - 10, y0 - (i + 1) * gh + 1.2, 20, gh - 2.4, 2); q.fill(); q.globalAlpha = 1; }
          // 점수판
          const sx = Math.max(62, bx - 176), sy = W < 390 ? 26 : 50; if (X.on) { X.shape((c) => c.roundRect(sx - 42, sy - 14, 94, 52, 9), "#0c1330", 2.4); q.strokeStyle = "#ffc93c"; q.lineWidth = 1.6; q.beginPath(); q.roundRect(sx - 38.5, sy - 10.5, 87, 45, 7); q.stroke(); const blink = v > 90 && k > 620 && Math.floor(k / 110) % 2, on = v > 90 ? (blink ? "#fff3b0" : "#ffc93c") : "#ff5a4a"; for (let i = 0; i < 3; i++) digit(sx - 31 + i * 27, sy - 3, hit > 0 || !X.on ? Math.floor(face / Math.pow(10, 2 - i)) % 10 : null, on); }
          if (k > 560) X.say(word(v), sx + 5, sy + 55, W < 390 ? 21 : 25, v >= 85 ? "hot" : "ice", pop((k - 560) / 240)); if (soft) X.say("시간이 지났어요!", W / 2, 60, 28);
        },
      }), () => { if (hit != null) return; p = Math.max(0, power(X.now())); hit = X.t || 1; v = o.ease(Math.max(1, Math.round(p * 1000) / 10)); o.snd("press", .4); o.snd("fly", .6, 1.1); setTimeout(() => o.snd("tally", .5), HIT + 200); o.end(v, 1750); };
    },
  };

  /* ---------- 놀이 정해지기: 네 장에 불이 돌다가 하나에서 멈춤(정하는 것은 규칙. 모두 같은 놀이를 봄) ---------- */
  const reel = (list) => `<article class="cs rl"><header><small>이기면 구슬 하나</small><h2>어떤 놀이가 나올까요?</h2></header><div class="rl__c">${list.map((id) => `<figure data-id="${id}" style="--bg:url(${new URL(LOOK[id].bg, location.href)})"><figcaption>${G0[id].name}</figcaption></figure>`).join("")}</div></article>`;
  async function spin(box, game, { snd = () => {}, rate = 1, brief } = {}) {
    const all = [...box.querySelectorAll("figure")], end = all.findIndex((f) => f.dataset.id === game), wait = (ms) => new Promise((ok) => setTimeout(ok, ms / rate)); if (end < 0) return; const n = (brief ? 0 : 2) * all.length + end + 1; // 몇 번 켜질지
    for (let i = 0; i < n && box.isConnected; i++) { all.forEach((f, k) => f.classList.toggle("is-on", k === i % all.length)); snd("tick", .5, .9 + i * .03); await wait(50 + 190 * Math.pow((i + 1) / n, 3)); }
    if (!box.isConnected) return; box.classList.add("is-set"); box.querySelector("h2").textContent = G0[game].name + "!"; snd("good", .6); buzz(20); await wait(brief ? 500 : 850);
  }

  const face = (s, k) => `<span class="vt__f">${A.face(k, s.players[k].char)}</span>`, row = (s, k, more, cls = "", css = "") => `<li class="${cls}" data-p="${k}" style="--c:${A.SEATS[k].color};${css}">${face(s, k)}<b>${esc(s.players[k].name)}</b>${more}</li>`;
  const state = (q, k) => (q.wait.includes(k) ? "하는 중" : "끝!");
  const TAP = !navigator.vibrate && navigator.maxTouchPoints > 0 ? '<input class="tap" type="checkbox" switch tabindex="-1" aria-hidden="true">' : ""; // 아이폰 진동(stall.js 와 같은 방법)
  // k = 지금 하는 자리. 한 기기에서 여럿이 하면 누구 차례인지 적음
  const html = (s, q, k, many) => `<article class="pl" data-game="${q.game}" style="--c:${A.SEATS[k].color};--bg:url(${new URL(LOOK[q.game].bg, location.href)})"><div class="pl__s"></div><header><small>${many ? `${esc(s.players[k].name)} 차례` : "미니게임"}</small><h2>${G0[q.game].name}</h2></header><ul class="pl__p">${q.all.filter((x) => s.players[x].alive).map((x) => row(s, x, `<em>${state(q, x)}</em>`)).join("")}</ul><span class="clk"></span><div class="pl__g"><p>${G0[q.game].how}</p><span class="kpad"><button class="bt bt--go pl__b" type="button">시작</button>${TAP}</span></div><div class="pl__t"><i></i>${TAP}</div></article>`;
  const marks = (box, q) => q.all.forEach((k) => { const e = box.querySelector(`.pl__p [data-p="${k}"] em`); if (e) e.textContent = state(q, k); }); // 다른 사람이 끝냄: 표시만 바꿈
  // 「시작」을 누르면 놀이가 흐르고, 그다음부터는 화면 어디를 눌러도 됨 → 끝나면 done(값)
  function run(box, q, o) { // o = { snd, me · foe { char, seat }, done }
    const btn = box.querySelector(".pl__b"), pad = box.querySelector(".pl__t"); let over = false; S0.warm(o.me); S0.warm(o.foe); const X = S0(box.querySelector(".pl__s"), LOOK[q.game]);
    const wide = ((q.wide || []).find((x) => x[0] === o.me.seat) || [0, 0])[1], end = (v, ms = 0) => { if (over) return; over = true; box.classList.add("is-over"); setTimeout(() => { if (box.isConnected) o.done(v); }, ms + 250); };
    const act = RUN[q.game](X, { ease: (v) => CM.games.ease(q.game, v, wide), seed: q.seed, snd: (...a) => { if (box.isConnected) o.snd(...a); }, me: o.me, foe: o.foe, end });
    btn.addEventListener("click", () => { if (X.on) return; o.snd("tap", .5); box.classList.add("is-go"); btn.blur(); X.go(); });
    pad.addEventListener("pointerdown", (e) => { if (!e.target.matches("input.tap")) e.preventDefault(); act(); }); pad.addEventListener("contextmenu", (e) => e.preventDefault());
    const key = (e) => { if (!box.isConnected) return removeEventListener("keydown", key); if (X.on && !e.repeat && (e.key === " " || e.key === "Enter")) { e.preventDefault(); act(); } }; addEventListener("keydown", key);
  }

  // 결과: 잘한 순서로, 꼴찌부터 차례로 나타나고 막대가 참. e = 기록의 match
  const part = (id, v) => (!v ? 0 : id === "duel" ? clamp(1 - (v - 150) / 700, .06) : clamp(v / G0[id].max, .06));
  function result(s, e) {
    const g = G0[e.game], list = e.who.slice().sort((a, b) => (b.p === e.won) - (a.p === e.won) || g.score(b.v) - g.score(a.v)), w = e.won, last = list.length - 1;
    return `<article class="cs rs${w == null ? " is-none" : ""}" style="--bg:url(${new URL(LOOK[e.game].bg, location.href)});--c:${w == null ? "#8fa3c4" : A.SEATS[w].color};--end:${last * .22 + .35}s">${w == null ? "" : `<img class="rs__w" src="${A.pose(s.players[w].char || "architect", "joy", w)}" alt="">`}<div class="rs__m"><header><small>${g.name}</small><h2>${w == null ? "아무도 못 이겼어요" : `${esc(s.players[w].name)}, 구슬 하나!`}</h2></header><ul>${list.map((x, n) => row(s, x.p, `<em>${g.fmt(x.v)}</em><i class="rs__b"><i></i></i>${marbles(s.players[x.p].marbles || 0)}`, x.p === w ? "is-won" : "", `--v:${part(e.game, x.v)};--d:${(last - n) * .22}s`)).join("")}</ul></div></article>`;
  }
  CM.play = { RUN, LIMIT, reel, spin, html, run, marks, result, marbles };
})(globalThis);
