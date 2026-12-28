/**
 * CREW MARBLE — 도착 예고와 말의 기분(콜린스 2026-12-28 「전반적으로 게임성을 개선하기 위한 요소들이 있다면 개선해. 특히 디자인쪽이야」)
 *   show   주사위가 멈추면 도착할 칸이 말 색으로 켜지고, 거기까지 황동 징검돌이 놓임. 말이 밟고 지나간 돌은 사라짐
 *          칸에 꽂힌 작은 명패는 한 줄만: 빈 땅 값 · 낼 통행료(붉은색) · 내 땅에 걸린 통행료(금색) · 내 땅 · 특수 칸 이름. 통행료를 판에 늘 띄우지 않는 규칙은 그대로 — 가는 동안만 보임
 *   cheer  돈을 받은 말이 폴짝폴짝    sulk  큰돈을 낸 말이 풀이 죽음
 * 규칙 · 상태는 모름. make(s) 는 scene.js 가 자기 그리기 함수(s)를 넘겨 한 번 부르고, 부르는 것은 app.js
 * 넣지 말 것: 납작한 화살표 · 칸 밖으로 번지는 테두리 · 가는 길 전체를 칠하는 띠(모두 전에 「조잡하다」던 것)
 */
(function (root) {
  const CM = root.CM, TONE = { pay: ["#ff9d8c", "#6e1c1c"], win: ["#ffe08a", "#0c2047"], mine: ["#c9f0b4", "#0c2047"], plain: ["#fff8e8", "#0c2047"] };
  function make(s) {
    const { pt, at, via, quad, T, DEEP, BAND, SY } = s; let go = null;
    const U = () => s.U(), out = (v) => 1 - Math.pow(1 - v, 3);

    // from 칸에서 steps 칸 앞이 목적지. text 가 비면 명패 없이 칸만
    function show(seat, from, steps, text, tone = "plain") {
      if (steps < 1) return; go = { col: s.seats[seat].color, to: (from + steps) % 40, from, steps, done: 0, text, tone, t0: performance.now(), off: 0, plates: [...document.querySelectorAll("#plates .hp")].map((e) => e.getBoundingClientRect()) }; s.ask();
    }
    const pass = (left) => { if (go) { go.done = go.steps - left; if (left <= 0) hide(); } }, hide = () => { if (go && !go.off) { go.off = performance.now(); s.ask(); } }, drop = () => { go = null; };

    function floor(q, now) { // 건물보다 먼저: 징검돌과 켜진 칸
      if (!go) return; const age = now - go.t0, gone = go.off ? Math.min(1, (now - go.off) / 200) : 0; if (gone >= 1) { go = null; return; } const still = s.still, u = U();
      for (let n = Math.max(1, go.done + 1); n < go.steps; n++) { // 앞에서부터 차례로 놓임
        const k = still ? 1 : Math.min(1, Math.max(0, (age - n * 26) / 150)); if (!k) continue; const [x, y] = pt(...via((go.from + n) % 40)), r = u * .14 * out(k);
        q.save(); q.translate(x, y); q.scale(1, SY); q.globalAlpha = k * (1 - gone); [["#0c2047", 1.5, u * .03], ["#e9cf8f", 1.22, 0], [go.col, .82, 0]].forEach(([c, m, d]) => { q.fillStyle = c; q.beginPath(); q.arc(0, d, r * m, 0, 7); q.fill(); }); q.restore();
      }
      const t = T[go.to], k = still ? 1 : Math.min(1, Math.max(0, (age - 60) / 260)); if (!k) return; const e = .05 + (1 - out(k)) * .28, a = t.w / 2 - e, lo = t.corner ? -DEEP / 2 + e : -DEEP / 2 + BAND + e, hi = DEEP / 2 - e, beat = still ? .5 : .5 + .5 * Math.sin(age / 210);
      q.save(); q.lineJoin = "round"; quad(q, t, -a, a, lo, hi); q.globalAlpha = (.42 + .26 * beat) * k * (1 - gone); q.fillStyle = go.col; q.fill(); // 이름 띠는 덮지 않음(묶음 색이 보여야 함)
      q.globalAlpha = k * (1 - gone); [["#0c2047", .13], ["#f3dfa6", .075]].forEach(([c, w]) => { q.strokeStyle = c; q.lineWidth = Math.max(1.4, u * w); q.stroke(); }); q.restore();
    }
    // 건물 · 말보다 위: 명패. 판이 다가가도 화면에서는 늘 같은 크기이고, 현황판과 화면 끝을 비킴
    function over(q, now) {
      if (!go || !go.text) return; const age = now - go.t0 - 160, gone = go.off ? Math.min(1, (now - go.off) / 200) : 0, k = s.still ? 1 : Math.min(1, age / 220); if (k <= 0 || gone >= 1) return;
      const b = s.box(), z = b.z, px = Math.max(15, s.U0() * .44), [ink, bg] = TONE[go.tone] || TONE.plain, [tx, ty] = pt(...at(T[go.to], 0, .5)); q.save(); q.font = s.font(px);
      const w = q.measureText(go.text).width + px * 1.5, h = px * 1.75, gap = 6, fx = b.x + tx * z, fy = b.y + ty * z, c = s.center(), r = s.U0(), out2 = fx < c[0] ? -1 : 1;
      // 서는 자리: 칸 위가 먼저이고, 주사위 합(가운데 큰 숫자) · 현황판과 겹치면 옆이나 아래. 한 번 고른 자리는 많이 겹칠 때만 바꾸고 미끄러지듯 옮김
      const walls = go.plates.concat({ left: c[0] - r * (go.steps > 9 ? 1.8 : 1.2), right: c[0] + r * (go.steps > 9 ? 1.8 : 1.2), top: c[1] - r * 3.6, bottom: c[1] - r * .75 }), spot = ([dx, dy]) => [Math.max(gap + w / 2, Math.min(innerWidth - gap - w / 2, fx + dx * r)), Math.max(gap + h / 2, Math.min(innerHeight - gap - h / 2, fy + dy * r))];
      const bad = ([x, y]) => walls.reduce((n, p) => n + Math.max(0, Math.min(x + w / 2, p.right) - Math.max(x - w / 2, p.left) + 4) * Math.max(0, Math.min(y + h / 2, p.bottom) - Math.max(y - h / 2, p.top) + 4), 0), AT = [[0, -1.9], [out2 * 2.4, -.9], [out2 * 2.2, 1.1], [0, 1.7], [-out2 * 2.6, .9]];
      if (go.at == null || bad(spot(AT[go.at])) > w * h * .22) go.at = AT.map((a, n) => [bad(spot(a)), n]).sort((m, n) => m[0] - n[0] || m[1] - n[1])[0][1];
      const aim = spot(AT[go.at]), e = go.x == null ? 1 : .22; go.x = (go.x || 0) + (aim[0] - (go.x || 0)) * e; go.y = (go.y || 0) + (aim[1] - (go.y || 0)) * e; const x = go.x, y = go.y;
      { const sx = Math.max(x - w / 2 + h / 2, Math.min(x + w / 2 - h / 2, fx)), a = Math.min(1, k * 1.6) * (1 - gone); q.save(); q.globalAlpha = a; q.scale(1 / z, 1 / z); q.lineCap = "round"; [["#0c2047", 5], ["#e9cf8f", 2.2]].forEach(([c, d]) => { q.strokeStyle = q.fillStyle = c; q.lineWidth = d; q.beginPath(); q.moveTo(sx - b.x, y - b.y); q.lineTo(fx - b.x, fy - b.y); q.stroke(); q.beginPath(); q.arc(fx - b.x, fy - b.y, d * 1.25, 0, 7); q.fill(); }); q.restore(); } // 명패에서 칸까지 이어진 황동 대: 건물에 가려도 어느 칸인지 보임
      q.translate((x - b.x) / z, (y - b.y) / z); const pop = k < 1 ? .7 + .3 * out(k) + .1 * Math.sin(k * Math.PI) : 1; q.scale(pop / z, pop / z); q.globalAlpha = Math.min(1, k * 1.6) * (1 - gone);
      q.beginPath(); q.roundRect(-w / 2, -h / 2 + 2.5, w, h, h / 2); q.fillStyle = "rgba(6,18,46,.45)"; q.fill(); q.beginPath(); q.roundRect(-w / 2, -h / 2, w, h, h / 2); q.fillStyle = bg; q.fill(); q.lineWidth = 1.6; q.strokeStyle = go.tone === "win" ? "#ffd968" : "#c9a25a"; q.stroke();
      q.textAlign = "center"; q.textBaseline = "alphabetic"; const m = q.measureText("한글"); q.fillStyle = ink; q.fillText(go.text, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); q.restore();
    }

    // 말의 기분. 걷기 시작하면 바로 그만둠
    function cheer(k) { const v = s.token(k); if (!v || v.hide || v.moving || s.still) return; s.tween(900, (u) => { if (v.moving) return; const h = (u * 3) % 1, i = Math.floor(u * 3), top = [.62, .42, .22][i] || 0; v.z = u >= 1 ? 0 : 4 * h * (1 - h) * top; v.sq = u >= 1 ? 0 : h < .12 || h > .9 ? .55 : 0; }); }
    function sulk(k) { const v = s.token(k); if (!v || v.hide || v.moving || s.still) return; s.tween(1000, (u) => { if (v.moving) return; v.sq = u >= 1 ? 0 : Math.sin(Math.min(1, u * 3) * Math.PI / 2) * (u > .75 ? (1 - u) * 4 : 1) * .8; v.rot = u >= 1 ? 0 : Math.sin(u * 26) * .05 * (1 - u); }); }
    return { show, pass, hide, drop, floor, over, cheer, sulk, get busy() { return !!go; } };
  }
  CM.ahead = { make };
})(globalThis);
