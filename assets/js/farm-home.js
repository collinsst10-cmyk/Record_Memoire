/**
 * 조안이네 농장 › 우리 집 안 (입체) — 가구를 사서 칸에 놓고 꾸미는 방 (사용자 요청: 조안 「미니게임으로 돈 벌어 집 꾸미기」)
 * ---------------------------------------------------------
 * farm-scene.js 가 같은 그림판(렌더러 · 카메라 · 모형)을 빌려줌. 상태는 저장하지 않고 sync(농장 상태) 로 s.home 만 맞춤
 * 칸은 -3 ~ 3 (한 칸 = 1). 가구 자리 · 겹침 판정은 farm-engine.js 의 canFurn · rectOf 한 곳
 *   create(k) → { scene, sync, step, size, down, move, up, setGhost, ghost, rotate, stop }
 */
window.JJ = window.JJ || {};
JJ.farmHome = (function () {
  const E = JJ.farmEngine, L = 3.7, H = 2.75, FACE = Math.PI / 4, N = E.HOME;

  function create({ T, cam, mesh, mat, warm, sprite, me, reduce, clock, shadow, onGhost }) {
    const scene = new T.Scene(), V3 = T.Vector3;
    scene.add(new T.HemisphereLight("#FFF6E8", "#D9B08C", 1.45)); scene.environmentIntensity = .42;
    const sun = new T.DirectionalLight("#FFE3BC", 2.1); sun.position.set(6, 11, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .035;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); scene.add(sun);
    let dirty = true, S = null, ready = false;

    /* ---------- 방 ---------- */
    const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
    const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: .92, metalness: 0 }, o));
    const wallM = std(), wallM2 = std({ color: "#F1E8E0" }), floorM = std({ roughness: .55 });
    const back = new T.Mesh(new T.PlaneGeometry(L * 2, H), wallM); back.position.set(0, H / 2, -L); back.receiveShadow = true;
    const side = new T.Mesh(new T.PlaneGeometry(L * 2, H), wallM2); side.position.set(-L, H / 2, 0); side.rotation.y = Math.PI / 2; side.receiveShadow = true;
    const floor = new T.Mesh(new T.PlaneGeometry(L * 2, L * 2), floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    const trim = std({ color: "#FFFAF0", roughness: .6 }), wood = std({ color: "#C99A6B", roughness: .7 });
    const box = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; scene.add(b); };
    scene.add(back, side, floor);
    box(L * 2 + .2, .12, .16, 0, H + .04, -L - .06, trim); box(.16, .12, L * 2 + .2, -L - .06, H + .04, 0, trim);
    box(L * 2, .14, .05, 0, .07, -L + .02, trim); box(.05, .14, L * 2, -L + .02, .07, 0, trim);
    box(L * 2 + .24, .34, L * 2 + .24, 0, -.18, 0, wood);
    const put = (k, x, y, z, r) => { const m = mesh(k, warm, true); m.position.set(x, y, z); m.rotation.y = r || 0; scene.add(m); return m; };
    put("cf_window", -3.64, 1.6, -.2, 0); put("cf_garland", -.2, 2.62, -3.6, 0); put("cf_clock", 2.4, 2.0, -3.62, 0);
    let look = "";
    function dress(h) {
      const k = h.wall + h.floor; if (k === look) return; look = k; dirty = true;
      const w = E.WALLS[h.wall].c, f = E.FLOORS[h.floor].c;
      const wt = tex(1024, 380, (g) => {   // 위는 잔무늬 벽지, 아래는 흰 징두리
        g.fillStyle = w[0]; g.fillRect(0, 0, 1024, 380); g.fillStyle = w[1] + "55";
        for (let i = 0; i < 26; i++) for (let j = 0; j < 7; j++) { g.beginPath(); g.arc(i * 40 + (j % 2) * 20 + 10, j * 36 + 16, 5, 0, 7); g.fill(); }
        g.fillStyle = "#FFFAF0"; g.fillRect(0, 262, 1024, 118); g.fillStyle = w[1] + "99"; g.fillRect(0, 262, 1024, 5);
      });
      const ft = tex(1024, 1024, (g) => {
        g.fillStyle = f[0]; g.fillRect(0, 0, 1024, 1024);
        if (h.floor === "oak" || h.floor === "walnut") { let s = 9; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 16; i++) { let x = -r() * 200; while (x < 1024) { const n = 160 + r() * 160; g.fillStyle = f[1]; g.globalAlpha = .15 + r() * .75; g.fillRect(x, i * 64, n, 64); g.globalAlpha = .28; g.fillStyle = "#6B4732"; g.fillRect(x, i * 64, 2, 64); x += n; } g.fillRect(0, i * 64, 1024, 2); g.globalAlpha = 1; } }
        else { g.fillStyle = f[1]; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) g.fillRect(i * 102.4, j * 102.4, 102.4, 102.4); }
      });
      [wallM, wallM2].forEach((m) => { if (m.map) m.map.dispose(); m.map = wt; m.needsUpdate = true; }); if (floorM.map) floorM.map.dispose(); floorM.map = ft; floorM.needsUpdate = true;
    }

    /* ---------- 가구 ---------- */
    const items = {};
    const center = (k, x, z, r) => { const a = E.rectOf(k, x, z, r); return [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2]; };
    const place = (m, f) => { const c = center(f.k, f.x, f.z, f.r); m.position.set(c[0], E.FURN[f.k].flat ? .005 : 0, c[1]); m.rotation.y = f.r * Math.PI / 2; };
    function furnish(h) {
      const seen = {};
      h.f.forEach((f) => {
        seen[f.id] = 1; let m = items[f.id];
        if (!m) { m = items[f.id] = mesh(f.k, warm, true); m.userData.id = f.id; m.userData.pop = ready && !reduce ? 0 : 1; scene.add(m); }
        const key = [f.x, f.z, f.r].join(); if (m.userData.key !== key) { m.userData.key = key; place(m, f); dirty = true; }
        m.visible = !(ghost && ghost.id === f.id);
      });
      Object.keys(items).forEach((id) => { if (!seen[id]) { scene.remove(items[id]); delete items[id]; dirty = true; } });
    }

    /* ---------- 놓을 자리(반투명 가구 + 바닥 칸) ---------- */
    let ghost = null;
    const tile = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: "#7FD08A", transparent: true, opacity: .55, depthWrite: false })); tile.rotation.x = -Math.PI / 2; tile.visible = false; scene.add(tile);
    const clampCell = (k, x, z, r) => { const a = E.rectOf(k, 0, 0, r); return [Math.max(-N, Math.min(N - a[2], Math.round(x))), Math.max(-N, Math.min(N - a[3], Math.round(z)))]; };
    function nearest(k, r, id) { let best = [0, 0], bd = 1e9; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const d = Math.hypot(i, j + .5); if (d < bd && E.canFurn(S, k, i, j, r, id)) { bd = d; best = [i, j]; } } return best; }
    function setGhost(g) { // { f, id?, x, z, r } | null
      if (ghost && ghost.m) scene.remove(ghost.m);
      ghost = g; tile.visible = !!g; dirty = true;
      if (g) { g.r = g.r || 0; g.m = mesh(g.f, mat, false); scene.add(g.m); if (g.x == null) { const p = nearest(g.f, g.r, g.id); g.x = p[0]; g.z = p[1]; } moveGhost(g.x, g.z); }
      if (S) furnish(E.homeOf(S));
    }
    function moveGhost(x, z) {
      if (!ghost) return; const p = clampCell(ghost.f, x, z, ghost.r); ghost.x = p[0]; ghost.z = p[1]; ghost.ok = E.canFurn(S, ghost.f, ghost.x, ghost.z, ghost.r, ghost.id);
      place(ghost.m, { k: ghost.f, x: ghost.x, z: ghost.z, r: ghost.r }); ghost.m.position.y += .04;
      const a = E.rectOf(ghost.f, ghost.x, ghost.z, ghost.r); tile.scale.set(a[2] - a[0] + .96, a[3] - a[1] + .96, 1); tile.position.set((a[0] + a[2]) / 2, .03, (a[1] + a[3]) / 2); tile.material.color.set(ghost.ok ? "#7FD08A" : "#E88A80");
      dirty = true; onGhost && onGhost(ghost);
    }

    /* ---------- 두 사람: 방 안을 느긋하게 거닒 ---------- */
    const folk = [0, 1].map((w) => {
      const g = new T.Group(), b = mesh(["junho", "joan"][w], warm, false), s = new T.Mesh(new T.PlaneGeometry(.75, .75), new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = .012;
      g.add(b, s); scene.add(g); return { g, b, x: w ? 1.2 : .2, z: 2.6 + w * .3, tx: w ? 1.2 : .2, tz: 2.6 + w * .3, dir: FACE, hop: w * 2, wait: 2 + w * 3, joy: 0 };
    });
    folk[1 - me].g.visible = false;
    const blocked = (x, z) => !S || E.homeOf(S).f.some((f) => { if (E.FURN[f.k].flat) return false; const a = E.rectOf(f.k, f.x, f.z, f.r); return x > a[0] - .75 && x < a[2] + .75 && z > a[1] - .75 && z < a[3] + .75; });
    const cheer = () => folk.forEach((a) => { a.joy = 1; });

    function sync(s, online) { S = s; const h = E.homeOf(s); dress(h); furnish(h); folk[1 - me].g.visible = !!online; ready = true; }

    /* ---------- 손가락 ---------- */
    const ray = new T.Raycaster(), ndc = new T.Vector2(), ground = new T.Plane(new V3(0, 1, 0), 0), hit = new V3();
    let W = 1, HH = 1, drag = false, moved = 0, last = null;
    const aim = (x, y) => { ndc.set(x / W * 2 - 1, 1 - y / HH * 2); ray.setFromCamera(ndc, cam); };
    const floorAt = (x, y) => { aim(x, y); return ray.ray.intersectPlane(ground, hit) ? [hit.x, hit.z] : null; };
    const toCell = (p) => { const a = E.rectOf(ghost.f, 0, 0, ghost.r); return [p[0] - a[2] / 2, p[1] - a[3] / 2]; };
    function down(x, y) { moved = 0; last = [x, y]; drag = false; if (ghost) { const p = floorAt(x, y), c = center(ghost.f, ghost.x, ghost.z, ghost.r); drag = !!p && Math.hypot(p[0] - c[0], p[1] - c[1]) < 1.6; } }
    function move(x, y) { if (!last) return; moved = Math.max(moved, Math.hypot(x - last[0], y - last[1])); if (ghost && drag) { const p = floorAt(x, y); if (p) { const c = toCell(p); moveGhost(c[0], c[1]); } } }
    function up(x, y, tap) {
      const was = last; last = null; if (!was || !tap || moved > 7) return null;
      if (ghost) { const p = floorAt(x, y); if (p && !drag) { const c = toCell(p); moveGhost(c[0], c[1]); } return null; }
      aim(x, y); const h = ray.intersectObjects(Object.values(items), false)[0];
      if (h) return { type: "furn", id: h.object.userData.id };
      const p = floorAt(x, y); if (p && Math.abs(p[0]) < 3.4 && Math.abs(p[1]) < 3.4 && !blocked(p[0], p[1])) { folk[me].tx = p[0]; folk[me].tz = p[1]; folk[me].wait = 6; }
      return null;
    }

    /* ---------- 움직임 ---------- */
    const turn = (a, to, k) => { let d = (to - a.dir) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; a.dir += d * Math.min(1, k); };
    const ease = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 12));
    let time = 0;
    const at = new V3(), eye = new V3(1, .92, 1).normalize(), eyeTall = new V3(1, 1.3, 1).normalize();
    function size(w, h) { W = w; HH = h; }
    function step(dt) {
      time += dt;
      const tv = Math.tan(cam.fov * Math.PI / 360), th = tv * W / HH, tall = HH > W * 1.15, low = HH < 480, dist = Math.max((tall ? 10.9 : 11.4) / 2 / th, (tall ? 9 : low ? 7.6 : 9) / 2 / tv);
      at.set(tall ? -.1 : -.35, tall ? .55 : low ? .62 : .75, tall ? -.1 : -.35); cam.position.copy(at).addScaledVector(tall ? eyeTall : eye, dist); cam.lookAt(at);
      // 세로 휴대폰: 방이 위쪽에 몰리지 않게 화면 가운데(머리 줄과 아래 메뉴 사이)로 내림
      if (tall) { const up = new V3(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(dist * tv * .14); at.add(up); cam.position.add(up); }
      cam.near = Math.max(1, dist - 14); cam.far = dist + 20; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      folk.forEach((a) => {
        if (!a.g.visible) return;
        let y = 0; const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), sq = Math.sin(time * 2 + a.hop) * .014;
        if (d > .03) { const sp = Math.min(d, 2.2 * dt); a.x += dx / d * sp; a.z += dz / d * sp; turn(a, Math.atan2(dx, dz), dt * 10); a.hop += dt * 11; y = Math.abs(Math.sin(a.hop)) * .1; a.b.rotation.z = Math.sin(a.hop) * .06; }
        else {
          a.b.rotation.z *= .85; turn(a, FACE, dt * 3);
          if ((a.wait -= dt) < 0 && !reduce && !ghost) { a.wait = 5 + Math.random() * 7; for (let i = 0; i < 8; i++) { const x = (Math.random() - .5) * 6.2, z = (Math.random() - .5) * 6.2; if (!blocked(x, z)) { a.tx = x; a.tz = z; break; } } }
        }
        if (a.joy > 0) { a.joy = Math.max(0, a.joy - dt * 1.3); y += Math.abs(Math.sin(a.joy * Math.PI * 2)) * .2; }
        a.g.position.set(a.x, 0, a.z); a.b.position.y = y; a.b.rotation.y = a.dir; a.b.scale.set(1 - sq, 1 + sq, 1 - sq);
      });
      Object.values(items).forEach((m) => { if (m.userData.pop < 1) { m.userData.pop = Math.min(1, m.userData.pop + dt * 1.6); m.scale.setScalar(Math.max(.01, ease(m.userData.pop))); dirty = true; } });
      if (ghost && !reduce) ghost.m.position.y = (E.FURN[ghost.f].flat ? .045 : .04) + Math.abs(Math.sin(time * 3)) * .03;
      const d = dirty; dirty = false; return d;
    }
    return {
      scene, sync, step, size, down, move, up, setGhost, cheer, ghost: () => ghost, dirty() { dirty = true; },
      rotate() { if (!ghost) return; ghost.r = (ghost.r + 1) % 4; moveGhost(ghost.x, ghost.z); },
      stop() { scene.traverse((x) => { if (x.material) [].concat(x.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); }); },
    };
  }
  return { create };
})();
