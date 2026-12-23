/* 도시 만들기 그래픽 견본 — 블렌더로 구운 그림을 한 칸짜리 격자 위에 얹어 보여 줌 */
(async () => {
  const Q = Math.SQRT1_2, SY = Math.sin(40 * Math.PI / 180), SZ = Math.cos(40 * Math.PI / 180), PPU = 112;
  const iso = (x, y, z = 0) => [(x + y) * Q, (x - y) * Q * SY - z * SZ];          // 바닥 칸 → 화면(칸 단위, 아래가 +)
  const back = (X, Y) => { const a = X / Q, b = Y / (Q * SY); return [(a + b) / 2, (a - b) / 2]; };
  const S = await (await fetch('img/sprites.json')).json(), I = {}; let got = 0;
  await Promise.all(Object.keys(S).filter(n => !n.startsWith('i_')).map(async n => { const i = new Image(); i.src = `img/${n}.webp`; await i.decode(); I[n] = i; document.getElementById('pc').textContent = Math.round(++got / (Object.keys(S).length - 4) * 100); }));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, $ = q => document.querySelector(q);

  // ---------- 길 · 건물 · 나무 ----------
  const road = new Set(), R = (x0, x1, y0, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) road.add(x + ',' + y); };
  R(-1, 0, -12, 0); R(-10, 9, -5, -4); R(-3, 2, -7, -2); R(-9, 8, 0, 0); R(-10, 9, -10, -10); R(-9, -9, 0, 9); R(8, 8, 0, 9);
  const NAME = { townhall: '시청', cafe: '커피잔 카페', yarnshop: '조안이네 뜨개방', windmill: '풍차 빵집', house1: '작은 오두막', house2: '벽돌집', house3: '첨탑 저택', fountain: '별 분수', market: '과일 가게', wheat: '밀밭' };
  const B = (n, x, y, s) => ({ n, x, y, s, b: 0 });
  const builds = [B('townhall', 0, 4, 6), B('cafe', -6, 3, 4), B('yarnshop', 6, 3, 4), B('windmill', -6, 8, 4), B('house3', 6, 8, 4), B('fountain', 0, -4, 4), B('market', 5.5, -1.5, 3), B('house1', -5.5, -1.5, 3), B('house2', 5.5, -7.5, 3), B('house2', -5.5, -7.5, 3), B('house1', -9.5, -7.5, 3), B('house3', 10, -8, 4), B('wheat', -11, 7, 2), B('wheat', -11, 9, 2), B('wheat', -11, 5, 2), B('house1', 10.5, 6.5, 3), B('house2', 10.5, 2.5, 3)];
  const deco = [];
  const D = (n, x, y) => deco.push({ n, x, y, s: 1, d: 1 });
  [[-3.3, -7.3], [3.3, -7.3], [-3.3, -1.6], [3.3, -1.6], [-1.5, -10.6], [1.5, -8.7], [-9.6, -3.4], [9.6, -3.4], [-8.4, .9], [7.4, .9], [1.5, -11.6]].forEach(p => D('lamp', ...p));
  [[-2.1, -1.5], [2.1, -1.5], [2.5, -8.2], [-2.5, -8.2]].forEach(p => D('bench', ...p));
  [['blossom', -3.4, -8.6], ['blossom', 3.2, -8.8], ['tree1', -8, -1.5], ['tree2', -9.6, -2], ['tree1', 8.2, -1.2], ['blossom', 9.8, -2], ['tree1', -2.6, 8.6], ['pine', -1, 9.8], ['tree2', .8, 9.4], ['pine', 2.4, 9.9], ['tree1', 3.4, 8.8], ['tree2', -3.4, -11.4], ['tree1', -6.6, -11.5], ['blossom', -8.8, -11.6], ['tree1', 3.4, -11.5], ['pine', 6.2, -11.6], ['tree2', 8.4, -11.6], ['pine', -11.3, -11], ['tree1', -11.4, -3], ['blossom', -11.3, 1], ['tree2', -11.2, 2.8], ['tree1', 11.3, -4.8], ['pine', 11.3, 9.6], ['tree1', 9.7, 10.6], ['pine', -8.6, 11.2], ['tree1', -6, 11.3], ['blossom', -3.6, 11.2], ['tree2', 6, 11.3], ['blossom', 3.6, 11.4], ['tree1', 8, -7.6], ['tree2', -7.6, -8.8], ['blossom', -3.5, 1.4], ['bush', 3.5, 1.3], ['bush', 3.4, 5.6], ['bush', -3.4, 5.4], ['bush', -4, -2.6], ['bush', 7.4, -3], ['bush', 3.7, -5.6], ['bush', -3.8, -6.1], ['bush', -7.3, -6], ['bush', 7.4, -6.2], ['bush', 1.6, -7.5], ['bush', -1.7, -7.5]].forEach(p => D(...p));

  // ---------- 주민 · 배 · 구름 ----------
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], cells = [...road].map(k => k.split(',').map(Number)).filter(([x, y]) => !(x >= -2 && x <= 1 && y >= -6 && y <= -3)), okay = new Set(cells.map(String));
  const start = [['junho', -1, -8, 0], ['joan', 0, -8, 0], ['rabbit', -7, -5, 1], ['rabbit', 4, -4, 3], ['rabbit', 6, 0, 3], ['rabbit', -4, -10, 1], ['rabbit', 8, 5, 0], ['rabbit', -9, 4, 2]];
  const folk = start.map(([n, x, y, d]) => ({ n, x: x + .5, y: y + .5, d, t: 0, sp: .95 + rnd() * .3, ph: rnd() }));
  folk[1].sp = folk[0].sp;
  const step = (p, dt) => {
    p.t += dt * p.sp; p.ph += dt * p.sp * 1.15; const [dx, dy] = DIR[p.d]; p.x += dx * dt * p.sp; p.y += dy * dt * p.sp;
    if (p.t >= 1) {
      p.t = 0; p.x = Math.floor(p.x) + .5; p.y = Math.floor(p.y) + .5; const go = d => okay.has((Math.floor(p.x) + DIR[d][0]) + ',' + (Math.floor(p.y) + DIR[d][1]));
      const side = [(p.d + 1) % 4, (p.d + 3) % 4].filter(go); if (!go(p.d) || (side.length && rnd() < .16)) p.d = side.length ? side[Math.floor(rnd() * side.length)] : go(p.d) ? p.d : (p.d + 2) % 4;
    }
  };
  const soft = (r, c) => { const k = document.createElement('canvas'); k.width = k.height = r * 2; const g = k.getContext('2d'), q = g.createRadialGradient(r, r, 0, r, r, r); q.addColorStop(0, c + 'ff'); q.addColorStop(.45, c + 'b0'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); return k; };
  const puff = soft(48, '#ffffff'), dark = soft(64, '#123018'), spark = soft(16, '#ffffff');
  const CH = { townhall: [[1.3, 1.1, 4.1]], house2: [[-.6, .3, 3.2]], house3: [[-.3, .55, 4.4]], cafe: [[.25, .45, 4.1], [.1, .3, 4.0]] };
  const clouds = [0, 1, 2].map(i => ({ x: -26 + i * 20, y: -9 + i * 8, s: 1 + i * .25 }));

  // ---------- 화면 ----------
  const cv = $('#c'), g = cv.getContext('2d'); let W, H, dpr, cam = { x: 0, y: .3, z: 40 }, sel = null, T = 0;
  const minZ = () => Math.max(W / 47, H / 30);
  const clamp = () => { cam.z = Math.min(130, Math.max(minZ(), cam.z)); const mx = 24.6 - W / 2 / cam.z, my = 15.8 - H / 2 / cam.z; cam.x = Math.max(-mx, Math.min(mx, cam.x)); cam.y = Math.max(-my, Math.min(my, cam.y)); };
  const fit = () => { dpr = Math.min(3, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; clamp(); };
  const home = () => { cam = { x: 0, y: -.7, z: Math.max(W / 31, H / 24) }; clamp(); };
  addEventListener('resize', fit); fit(); home();
  const spr = (n, X, Y, k = 1, c = 0, r = 0, sx = 1, sy = 1) => { const m = S[n], u = 1 / PPU * k; g.drawImage(I[n], c * m.w, r * m.h, m.w, m.h, X - m.ax * u * sx, Y - m.ay * u * sy, m.w * u * sx, m.h * u * sy); };
  const blob = (im, X, Y, r, a) => { g.globalAlpha = a; g.drawImage(im, X - r, Y - r, r * 2, r * 2); g.globalAlpha = 1; };

  const free = (b, x, y) => { const h = b.s / 2; if (x - h < -12 || x + h > 12 || y - h < -12 || y + h > 12) return false; for (let i = x - h; i < x + h; i++) for (let j = y - h; j < y + h; j++) if (road.has(i + ',' + j) && b.n !== 'fountain') return false; return !builds.some(o => o !== b && Math.abs(o.x - x) < (o.s + b.s) / 2 && Math.abs(o.y - y) < (o.s + b.s) / 2); };
  const diamond = (x, y, h) => { g.beginPath(); [[-h, -h], [h, -h], [h, h], [-h, h]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](...iso(x + a, y + b))); g.closePath(); };

  function draw() {
    const z = cam.z * dpr; g.setTransform(z, 0, 0, z, W * dpr / 2 - cam.x * z, H * dpr / 2 - cam.y * z); g.imageSmoothingQuality = 'high';
    g.drawImage(I.land, -25, -16, 50, 32);
    for (let i = 0; i < 26; i++) {                                                  // 바다 윤슬
      const a = (i * 7.31) % 26, b = (i * 3.77) % 11, [X, Y] = iso(-24 + a, -17 - b, -1.9), q = Math.sin(T * 1.6 + i * 2.4); if (q > 0) { g.globalAlpha = q * .5; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(X, Y, .2 + .16 * q, .022, 0, 0, 7); g.fill(); g.globalAlpha = 1; } }
    { const [X, Y] = iso(-9.6, -17.6, -1.95), r = Math.sin(T * 1.1) * .018; blob(dark, X + .3, Y + .1, 1.6, .28); g.save(); g.translate(X, Y + Math.sin(T * 1.5) * .05); g.rotate(r); spr('boat', 0, 0); g.restore(); }
    for (const [x, y] of [...road].map(k => k.split(',').map(Number)).sort((a, b) => a[0] - a[1] - b[0] + b[1])) spr('cob' + (1 + ((x * 7 + y * 13) % 3 + 3) % 3), ...iso(x + .5, y + .5));
    if (sel) { g.lineWidth = .07; diamond(sel.x, sel.y, sel.s / 2); g.fillStyle = sel.bad ? '#ff4d3d88' : '#ffffff55'; g.strokeStyle = sel.bad ? '#ffd0c8' : '#ffffff'; g.fill(); g.stroke(); }
    const L = [...builds, ...deco, ...folk.map(f => ({ f, x: f.x, y: f.y }))].sort((a, b) => (a === sel && sel.drag) - (b === sel && sel.drag) || a.x - a.y - b.x + b.y);
    for (const o of L) {
      const [X, Y] = iso(o.x, o.y);
      if (o.f) { const p = o.f; spr(p.n, X, Y, .92, Math.floor(p.ph * 8) % 8, p.d); continue; }
      let sx = 1, sy = 1; if (o.b > 0) { const q = o.b; sy = 1 + Math.sin(q * 15) * .10 * q; sx = 1 - Math.sin(q * 15) * .06 * q; }
      spr(o.n, X, Y - (o.drag ? .12 : 0), 1, 0, 0, sx, sy);
      if (o.n === 'windmill') { const f = Math.floor((T * 11) % 18); spr('sail', X, Y - (o.drag ? .12 : 0), 1, f % 6, Math.floor(f / 6), sx, sy); }
      for (const [i, c] of (CH[o.n] || []).entries()) for (let k = 0; k < 4; k++) {   // 굴뚝 연기 · 커피 김
        const t = (T * .28 + k / 4 + i * .13 + o.x) % 1, [A, C] = iso(o.x + c[0], o.y + c[1], c[2] + t * 1.5), small = o.n === 'cafe' ? .55 : 1; blob(puff, A + Math.sin(t * 5 + i) * .12 + t * .25, C, (.14 + t * .34) * small, (1 - t) * Math.min(1, t * 6) * .7); }
      if (o.n === 'fountain') for (let k = 0; k < 14; k++) { const t = (T * .9 + k * .373) % 1, a = k * 2.4, r = .1 + t * .55, [A, C] = iso(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, 1.9 + t * 1.1 - t * t * 2); blob(spark, A, C, .07, 1 - t * .7); }
      if (o.fx > 0) for (let k = 0; k < 16; k++) { const t = 1 - o.fx, a = k * .3927, r = (.5 + t * .7) * o.s * .62, [A, C] = iso(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, .2 + t * 1.1); blob(k % 3 ? puff : spark, A, C, .55 * (1 - t * .5), o.fx * .95); }
    }
    for (const c of clouds) for (const [a, b, r] of [[0, 0, 4], [3, .6, 3], [-3, .5, 2.8]]) blob(dark, c.x + a * c.s, c.y + b, r * c.s, .13);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(vig(), 0, 0, cv.width, cv.height);
  }
  let vg; const vig = () => { if (vg) return vg; vg = document.createElement('canvas'); vg.width = vg.height = 256; const k = vg.getContext('2d'), q = k.createRadialGradient(128, 128, 92, 128, 128, 182); q.addColorStop(0, '#0a1c1000'); q.addColorStop(1, '#0a1c1088'); k.fillStyle = q; k.fillRect(0, 0, 256, 256); return vg; };
  function tick(dt) { T += dt; folk.forEach(p => step(p, dt)); builds.forEach(b => { if (b.b > 0) b.b = Math.max(0, b.b - dt * 1.6); if (b.fx > 0) b.fx = Math.max(0, b.fx - dt * 1.5); }); clouds.forEach(c => { c.x += dt * .35; if (c.x > 34) c.x = -34; }); }

  // ---------- 손길 ----------
  const hit = (px, py) => {                                                        // 그림의 실제 모양으로 찾기
    const X = (px - W / 2) / cam.z + cam.x, Y = (py - H / 2) / cam.z + cam.y;
    return [...builds].sort((a, b) => b.x - b.y - a.x + a.y).find(o => { const m = S[o.n], [A, C] = iso(o.x, o.y), u = (X - A) * PPU + m.ax, v = (Y - C) * PPU + m.ay; if (u < 0 || v < 0 || u >= m.w || v >= m.h) return false; hit.k = hit.k || Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); hit.k.clearRect(0, 0, 1, 1); hit.k.drawImage(I[o.n], u, v, 1, 1, 0, 0, 1, 1); return hit.k.getImageData(0, 0, 1, 1).data[3] > 200; });
  };
  const NEXT = { house1: 'house2', house2: 'house3' }, LV = { house1: 1, house2: 2, house3: 3 };
  const pick = o => { sel = o || null; const e = $('.pick'); e.classList.toggle('on', !!o); if (!o) return; o.b = 1; e.querySelector('p').innerHTML = NAME[o.n] + '<small>' + (LV[o.n] ? '레벨 ' + LV[o.n] + ' · ' : '') + '끌어서 옮기기</small>'; e.querySelector('button').hidden = !NEXT[o.n]; };
  $('.pick button').onclick = () => { if (!sel || !NEXT[sel.n]) return; const o = sel, n = NEXT[o.n]; if (n === 'house3' && o.s < 4) o.s = 3; o.n = n; o.fx = 1; pick(o); };
  $('[data-zoom]').onclick = () => { cam = cam.z > minZ() * 1.12 ? { x: 0, y: 0, z: 1 } : cam; if (cam.z === 1) clamp(); else home(); };
  $('[data-new]').onclick = () => { for (let y = 10; y > -12; y--) for (let x = -10.5; x < 11; x++) { const b = B('house1', x, y - .5, 3); if (free(b, b.x, b.y)) { deco.splice(0, deco.length, ...deco.filter(d => Math.abs(d.x - b.x) > 1.7 || Math.abs(d.y - b.y) > 1.7)); b.fx = 1; builds.push(b); pick(b); const [X, Y] = iso(b.x, b.y); cam.x = X; cam.y = Y; clamp(); return; } } };
  const P = new Map(); let mv = 0, grab = null, pin = 0;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); mv = 0; pin = 0; if (P.size === 1 && sel && hit(e.clientX, e.clientY) === sel) { const w = back((e.clientX - W / 2) / cam.z + cam.x, (e.clientY - H / 2) / cam.z + cam.y); grab = { dx: sel.x - w[0], dy: sel.y - w[1], x: sel.x, y: sel.y }; } else grab = null; };
  cv.onpointermove = e => {
    const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; mv += Math.hypot(dx, dy); P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) zoom(d / pin, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pin = d; cam.x -= dx / 2 / cam.z; cam.y -= dy / 2 / cam.z; clamp(); return; }
    if (mv < 6) return;
    if (grab) { const w = back((e.clientX - W / 2) / cam.z + cam.x, (e.clientY - H / 2) / cam.z + cam.y), o = sel.s % 2 / 2; sel.drag = 1; sel.x = Math.round(w[0] + grab.dx - o) + o; sel.y = Math.round(w[1] + grab.dy - o) + o; sel.bad = !free(sel, sel.x, sel.y); return; }
    cam.x -= dx / cam.z; cam.y -= dy / cam.z; clamp();
  };
  cv.onpointerup = cv.onpointercancel = e => { P.delete(e.pointerId); pin = 0; if (grab && sel) { if (sel.bad) { sel.x = grab.x; sel.y = grab.y; } else if (sel.drag) sel.b = .8; sel.drag = 0; sel.bad = false; } if (mv < 6 && e.type === 'pointerup') { const o = hit(e.clientX, e.clientY); pick(o); } grab = null; };
  const zoom = (k, px, py) => { const X = (px - W / 2) / cam.z + cam.x, Y = (py - H / 2) / cam.z + cam.y; cam.z *= k; clamp(); cam.x = X - (px - W / 2) / cam.z; cam.y = Y - (py - H / 2) / cam.z; clamp(); };
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });

  let last = 0, stop = false; const loop = t => { if (stop) return; tick(Math.min(.05, (t - last) / 1000 || 0)); last = t; draw(); requestAnimationFrame(loop); };
  for (let i = 0; i < 40; i++) tick(.05);
  window.town = { stop: () => (stop = true), tick, draw, cam, builds, pick, view: c => { Object.assign(cam, c); clamp(); }, home };
  $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 300); requestAnimationFrame(loop);
})();
