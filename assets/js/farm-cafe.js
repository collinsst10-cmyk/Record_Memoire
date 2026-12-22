/**
 * 조안이네 농장 › 음식점 안 (입체) — farm-scene.js 가 같은 그림판(렌더러 · 카메라 · 모형)을 빌려줌
 * ---------------------------------------------------------
 * 상태는 저장하지 않음: sync(농장 상태, 상대 접속) 로 s.cafe 를 받아 손님 · 요리 · 가구만 맞춤
 * 주문 풍선 · 값 같은 글과 단추는 views/farm.js 가 그 위에 얹음 → spot(i) 가 식탁의 화면 자리를 알려 줌
 *   create(k) → { sync, step, show, spot, pick, cheer, scene }
 */
window.JJ = window.JJ || {};
JJ.farmCafe = (function () {
  const E = JJ.farmEngine, L = 3.7, H = 2.75, FACE = Math.PI / 4;
  const TABLES = [[-1.55, -.35], [.7, -.35], [-1.55, 1.95], [.7, 1.95], [2.85, -.35], [2.85, 1.95]];
  const DOOR = [-3.3, 2.7], PAN = (p) => -2.9 + 1.1 * p, STAFF = [[-1.9, -2.2], [-.6, -2.2]];
  const PROPS = { cf_plant: [-3.2, 0, 3.35, FACE], cf_garland: [-.6, 2.62, -3.6, 0], cf_clock: [-3.62, 2.05, -.75, Math.PI / 2], cf_lamp: [-2.7, 2.2, 2.7, 0], cf_cake: [1.85, 0, -3.25, 0], cf_shelf: [-3.45, 0, -2.2, Math.PI / 2], cf_fire: [-3.4, 0, -.75, Math.PI / 2], cf_piano: [3.02, 0, -3.25, 0] };

  function create({ T, cam, mesh, warm, sprite, me, reduce, clock, shadow }) {
    const scene = new T.Scene(), V3 = T.Vector3;
    scene.add(new T.HemisphereLight("#FFF6E8", "#D9B08C", 1.45)); scene.environmentIntensity = .42;
    const sun = new T.DirectionalLight("#FFE3BC", 2.1); sun.position.set(6, 11, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .035;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); scene.add(sun);
    const put = (k, x, y, z, r, cast) => { const m = mesh(k, warm, cast); m.position.set(x, y, z); m.rotation.y = r || 0; scene.add(m); return m; };
    let dirty = true;

    /* ---------- 방 ---------- */
    const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
    const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: .92, metalness: 0 }, o));
    const wallM = std(), wallM2 = std({ color: "#F1E8E0" }), floorM = std({ roughness: .5 });
    const back = new T.Mesh(new T.PlaneGeometry(L * 2, H), wallM); back.position.set(0, H / 2, -L); back.receiveShadow = true;
    const side = new T.Mesh(new T.PlaneGeometry(L * 2, H), wallM2); side.position.set(-L, H / 2, 0); side.rotation.y = Math.PI / 2; side.receiveShadow = true;
    const floor = new T.Mesh(new T.PlaneGeometry(L * 2, L * 2), floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    const trim = std({ color: "#FFFAF0", roughness: .6 }), wood = std({ color: "#C99A6B", roughness: .7 }), box = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; scene.add(b); };
    scene.add(back, side, floor);
    box(L * 2 + .2, .12, .16, 0, H + .04, -L - .06, trim); box(.16, .12, L * 2 + .2, -L - .06, H + .04, 0, trim);       // 벽 위 몰딩
    box(L * 2, .14, .05, 0, .07, -L + .02, trim); box(.05, .14, L * 2, -L + .02, .07, 0, trim);
    box(L * 2 + .24, .34, L * 2 + .24, 0, -.18, 0, wood);
    let look = "";
    function dress(c) {
      const k = c.wall + c.floor; if (k === look) return; look = k; dirty = true;
      const w = E.WALLS[c.wall].c, f = E.FLOORS[c.floor].c;
      const wt = tex(1024, 380, (g) => { g.fillStyle = w[0]; g.fillRect(0, 0, 1024, 380); g.fillStyle = w[1] + "66"; for (let i = 0; i < 16; i++) g.fillRect(i * 64, 0, 30, 250); g.fillStyle = "#FFFAF0"; g.fillRect(0, 250, 1024, 130); g.fillStyle = w[1] + "88"; g.fillRect(0, 250, 1024, 5); for (let i = 0; i < 12; i++) { g.strokeStyle = w[1] + "aa"; g.lineWidth = 3; g.strokeRect(i * 85.33 + 12, 274, 61, 84); } });
      const ft = tex(1024, 1024, (g) => {
        g.fillStyle = f[0]; g.fillRect(0, 0, 1024, 1024);
        if (c.floor === "oak" || c.floor === "walnut") { let s = 5; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 16; i++) { let x = -r() * 200; while (x < 1024) { const n = 160 + r() * 160; g.fillStyle = f[1]; g.globalAlpha = .15 + r() * .75; g.fillRect(x, i * 64, n, 64); g.globalAlpha = .28; g.fillStyle = "#6B4732"; g.fillRect(x, i * 64, 2, 64); x += n; } g.fillRect(0, i * 64, 1024, 2); g.globalAlpha = 1; } }
        else { g.fillStyle = f[1]; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) g.fillRect(i * 102.4, j * 102.4, 102.4, 102.4); }
        g.fillStyle = "#FFFDF6"; g.globalAlpha = .92; const R = (x, y, w, h, q) => { g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); };   // 가운데 깔개
        const u = 1024 / (L * 2), X = (v) => (v + L) * u; R(X(-2.9), X(.42), 6.35 * u, .95 * u, 30); g.fillStyle = w[1]; g.globalAlpha = .75; R(X(-2.78), X(.54), 6.11 * u, .71 * u, 22); g.globalAlpha = 1;
      });
      [wallM, wallM2].forEach((m) => { if (m.map) m.map.dispose(); m.map = wt; m.needsUpdate = true; }); if (floorM.map) floorM.map.dispose(); floorM.map = ft; floorM.needsUpdate = true;
    }
    put("cf_counter", -1.25, 0, -3.22, 0); put("cf_hood", -1.25, 1.42, -3.52, 0); put("cf_door", -3.66, 0, 2.55, 0); put("cf_window", -3.64, 1.55, 1.1, 0);

    /* ---------- 식탁 · 불판 · 소품 ---------- */
    const tables = [], pans = [], props = {};
    function furnish(c) {
      while (tables.length < c.seats) { const [x, z] = TABLES[tables.length]; put("cf_table", x, 0, z, 0); put("cf_chair", x - .5, 0, z - .5, FACE); tables.push({ x, z, g: null, id: "", dish: null, st: -1 }); dirty = true; }
      while (pans.length < 4) { const p = put("cf_pan", PAN(pans.length), .85, -3.2, .5); pans.push(p); }
      pans.forEach((p, i) => { p.visible = i < c.pans; });
      c.looks.forEach((k) => { if (!props[k]) { const p = PROPS[k]; props[k] = put(k, p[0], p[1], p[2], p[3]); props[k].userData.pop = ready ? 0 : 1; dirty = true; } });
    }

    /* ---------- 사람 · 손님 ---------- */
    const folk = new Set();
    function person(k, x, z) {
      const g = new T.Group(), b = mesh(k, warm, false), s = new T.Mesh(new T.PlaneGeometry(.75, .75), new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = .012;
      g.add(b, s); g.position.set(x, 0, z); scene.add(g); const a = { k, g, b, s, x, z, path: [], dir: FACE, hop: Math.random() * 6, joy: 0, y: 0, face: null }; folk.add(a); return a;
    }
    const gone = (a) => { scene.remove(a.g); a.s.material.dispose(); a.s.geometry.dispose(); folk.delete(a); };
    const staff = [0, 1].map((w) => { const a = person(["junho", "joan"][w], STAFF[w][0], STAFF[w][1]); a.staff = w; a.g.visible = w === me; return a; });
    // 식탁 옆 의자까지 가는 길: 깔개를 따라 걷다가 옆으로 들어감
    const toSeat = (t) => { const cx = t.x - .5, cz = t.z - .5; return t.z > 1 ? [[-2.7, .9], [cx, .9], [cx, cz]] : [[-2.7, .9], [cx - .55, .9], [cx - .55, cz], [cx, cz]]; };
    const send = (a, pts, then) => { a.path = pts.slice(); a.then = then || null; a.sit = false; };
    const puffs = [], bits = [];
    function pop(k, x, y, z, n, size) { if (reduce) return; for (let i = 0; i < n; i++) { const m = sprite(k), q = Math.random() * 6.28; m.scale.setScalar(size * (.7 + Math.random() * .5)); m.position.set(x, y, z); m.userData = { v: [Math.cos(q) * .7, 1.5 + Math.random(), Math.sin(q) * .7], t: 0 }; scene.add(m); bits.push(m); } }

    let ready = false, S = null;
    function sync(s, online) {
      const c = s.cafe; if (!c) return; S = s; dress(c); furnish(c);
      staff[1 - me].g.visible = !!online;
      const now = clock();
      tables.forEach((t, i) => {
        const q = c.run && c.run.tables[i], id = q ? c.run.at + ":" + q.id : "";
        if (t.id !== id) {
          if (t.g) { const a = t.g; a.joy = 1; pop("heart", a.x, 1.2, a.z, 3, .26); send(a, toSeat(t).reverse().slice(1).concat([[-2.9, 2.5], DOOR]), () => gone(a)); }
          t.g = null; t.id = id; t.st = -1;
          if (q) { t.g = person(q.g, DOOR[0], DOOR[1]); if (now > q.at + 6000) { t.g.x = t.x - .5; t.g.z = t.z - .5; t.g.sit = true; } else send(t.g, toSeat(t), () => { t.g && (t.g.sit = true); }); }
        }
        const st = q ? q.st : -1;
        if (st !== t.st) {
          if (st === 1) go(q.by, [[PAN(q.pan || 0), -2.25]], [PAN(q.pan || 0), -4]);
          if (st === 2) { if (t.g) t.g.joy = 1; go(me, [[t.x + (t.z > 1 ? .2 : .75), .9], [t.x + .7, t.z + .1]], [t.x, t.z], true); pop(q.gold ? "spark" : "heart", t.x, .9, t.z, q.gold ? 9 : 4, .28); }
          t.st = st;
          if (t.dish) { scene.remove(t.dish); t.dish = null; }
          if (st === 2) { t.dish = sprite(q.d); t.dish.scale.setScalar(.82); t.dish.center.set(.5, .2); t.dish.position.set(t.x + .1, .52, t.z + .1); t.dish.material.depthTest = true; scene.add(t.dish); }
        }
        t.pan = st === 1 ? q.pan : -1; t.end = q && q.end;
      });
      ready = true;
    }
    function go(who, pts, face, back) { const a = staff[who]; if (!a || !a.g.visible) return; send(a, pts, () => { a.face = face; a.back = back ? .7 : 0; }); }
    const cheer = () => { folk.forEach((a) => { a.joy = 1; }); staff.forEach((a) => { if (a.g.visible) pop("heart", a.x, 1.2, a.z, 6, .3); }); };

    /* ---------- 움직임 ---------- */
    const turn = (a, to, k) => { let d = (to - a.dir) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; a.dir += d * Math.min(1, k); };
    const ease = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 12));
    let time = 0, W = 1, HH = 1, steam = 0;
    const at = new V3(), v = new V3(), eye = new V3(1, .92, 1).normalize(), eyeTall = new V3(1, 1.3, 1).normalize();
    function size(w, h) { W = w; HH = h; }
    function step(dt) {
      time += dt; const now = clock();
      const tv = Math.tan(cam.fov * Math.PI / 360), th = tv * W / HH, tall = HH > W * 1.15, low = HH < 480, dist = Math.max((tall ? 7.3 : 11.4) / 2 / th, (tall ? 9 : low ? 7.6 : 9) / 2 / tv);
      at.set(tall ? .25 : -.35, tall ? .7 : low ? .62 : .75, tall ? .3 : -.35); cam.position.copy(at).addScaledVector(tall ? eyeTall : eye, dist); cam.lookAt(at); cam.near = Math.max(1, dist - 14); cam.far = dist + 20; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      folk.forEach((a) => {
        let y = 0, sq = Math.sin(time * 2 + a.hop) * .014; const p = a.path[0];
        if (p) {
          const dx = p[0] - a.x, dz = p[1] - a.z, d = Math.hypot(dx, dz), sp = Math.min(d, (a.staff != null ? 5 : 2.6) * dt);
          if (d > .02) { a.x += dx / d * sp; a.z += dz / d * sp; turn(a, Math.atan2(dx, dz), dt * 11); a.hop += dt * 12; y = Math.abs(Math.sin(a.hop)) * .1; a.b.rotation.z = Math.sin(a.hop) * .06; }
          else { a.path.shift(); if (!a.path.length && a.then) { const f = a.then; a.then = null; f(); } }
        } else {
          a.b.rotation.z *= .85;
          if (a.sit) { turn(a, FACE, dt * 8); y = .3; } else if (a.staff != null) { turn(a, a.face ? Math.atan2(a.face[0] - a.x, a.face[1] - a.z) : FACE, dt * 9); if (a.back > 0 && (a.back -= dt) <= 0) { a.face = null; send(a, [[-.9, .9], STAFF[a.staff]].slice(a.z < 0 && a.x < -.9 ? 1 : 0)); } }
        }
        if (a.joy > 0) { a.joy = Math.max(0, a.joy - dt * 1.3); y += Math.abs(Math.sin(a.joy * Math.PI * 2)) * .2; }
        a.y += (y - a.y) * Math.min(1, dt * 20); a.g.position.set(a.x, 0, a.z); a.b.position.y = a.y; a.b.rotation.y = a.dir; a.b.scale.set(1 - sq, 1 + sq, 1 - sq);
      });
      tables.forEach((t) => { if (t.dish && t.g) { const q = S.cafe.run && S.cafe.run.tables[tables.indexOf(t)]; const e = q ? Math.min(1, Math.max(0, (now - q.at) / E.EAT)) : 1; t.dish.scale.setScalar(.82 * (1 - .55 * e) * ease(Math.min(1, (now - (q ? q.at : now)) / 500))); if (e < 1 && !reduce) t.g.b.rotation.x = Math.max(0, Math.sin(time * 9)) * .16; else { t.g.b.rotation.x *= .8; if (e >= 1) t.dish.visible = false; } } });
      steam -= dt; if (steam < 0 && !reduce) { steam = .22; tables.forEach((t) => { if (t.pan >= 0) { const m = sprite("steam"); m.position.set(PAN(t.pan) + (Math.random() - .5) * .2, 1.05, -3.15); m.scale.setScalar(.3); m.userData = { t: 0 }; scene.add(m); puffs.push(m); } }); }
      pans.forEach((p, i) => { const hot = tables.some((t) => t.pan === i); p.rotation.z = hot ? Math.sin(time * 22) * .03 : 0; p.position.y = .85 + (hot ? Math.abs(Math.sin(time * 9)) * .02 : 0); });
      for (let i = puffs.length - 1; i >= 0; i--) { const m = puffs[i], k = (m.userData.t += dt) / 1.3; if (k >= 1) { scene.remove(m); m.material.dispose(); puffs.splice(i, 1); continue; } m.position.y += dt * .75; m.scale.setScalar(.3 + k * .5); m.material.opacity = (1 - k) * .8; }
      for (let i = bits.length - 1; i >= 0; i--) { const m = bits[i], u = m.userData; u.t += dt; if (u.t >= 1) { scene.remove(m); m.material.dispose(); bits.splice(i, 1); continue; } u.v[1] -= 3.4 * dt; m.position.x += u.v[0] * dt; m.position.y += u.v[1] * dt; m.position.z += u.v[2] * dt; m.material.opacity = u.t < .6 ? 1 : (1 - u.t) / .4; }
      Object.values(props).forEach((m) => { if (m.userData.pop < 1) { m.userData.pop = Math.min(1, m.userData.pop + dt * 1.4); m.scale.setScalar(Math.max(.01, ease(m.userData.pop))); dirty = true; } });
      const d = dirty; dirty = false; return d;
    }
    const project = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * HH]; };
    return {
      scene, sync, step, size, cheer, dirty() { dirty = true; },
      spot: (i) => { const t = tables[i]; return t ? project(t.x - .3, t.z > 1 ? 1.62 : 1.62, t.z - .3) : [0, 0]; },
      pick(x, y) { let b = -1, bd = 60; tables.forEach((t, i) => { const p = project(t.x - .2, .7, t.z - .2), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = i; } }); return b; },
      stop() { scene.traverse((x) => { if (x.material) [].concat(x.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); }); },
    };
  }
  return { create };
})();
