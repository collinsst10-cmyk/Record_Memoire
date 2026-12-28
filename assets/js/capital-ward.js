/* =========================================================
 * CAPITAL DEAL — 보험 방어막 (사용자 2026-12-24 「이런식으로 방어막 느낌이 나게」 「생기있게 지켜준다는 느낌이 계속 · 소멸하거나 파괴되는 이펙트도」)
 * 얼굴 액자의 테두리에만 두르는 각진 푸른 수정 띠(「테두리에만 방어막이 있으면 됨」 — 얼굴 · 이름 · 손패는 덮지 않음). 깔려 있는 동안 계속 살아 움직임(면이 번갈아 빛남 · 테두리 전류 · 도는 불빛 · 떠다니는 빛 알갱이 · 퍼지는 물결).
 *  - 깔 때: 조각이 하나씩 모여 닫힘  - 막아 낼 때(insured): 번쩍 → 금이 가고 조각으로 깨져 흩어짐  - 다음 내 차례에 끝날 때: 조각이 위로 풀려 빛으로 사라짐
 * 그림 파일 없이 canvas 한 장. 화면(views/capital.js)이 .cap-immune 안에 canvas[data-ward] 를 그리고 매번 sync 를 부름. 규칙 · 판정과 무관.
 * ========================================================= */
(function (JJ) {
  "use strict";
  const N = 18, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a);
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || !!(JJ.capitalCalm && JJ.capitalCalm.low());   // 그래픽 「낮음」(capital-calm.js)도 멈춘 그림
  const wards = {};   // 자리(0 · 1) → { c 캔버스, born, motes, spin }
  let gone = [], raf = 0, last = 0;

  // 띠의 꼭짓점(1 = 얼굴 높이): 위는 둥글고 아래는 네모난 아치 액자를 따라감. 안쪽 고리는 액자 바로 바깥, 반 칸 어긋나 세모 면을 만듦
  const arch = (a, w, h) => {
    const c = Math.cos(a), s = Math.sin(a), e = s < 0 ? 2.3 : 7, r = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e);
    return [c * r * w, s * r * h];
  };
  const OUT = [], IN = [];
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + (i / N) * TAU, k = i % 3 === 0 ? 1.07 : 0.985;
    OUT.push(arch(a, 0.475 * k, 0.565 * k));
    IN.push(arch(a + (0.5 / N) * TAU, 0.372, 0.462));
  }
  const FACETS = [];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    FACETS.push([OUT[i], OUT[j], IN[i]], [IN[i], IN[j], OUT[j]]);
  }
  const mid = (f) => [(f[0][0] + f[1][0] + f[2][0]) / 3, (f[0][1] + f[1][1] + f[2][1]) / 3];
  FACETS.forEach((f) => { f.m = mid(f); f.a = Math.atan2(f.m[1], f.m[0]); f.s = Math.random() * TAU; });

  function tri(x, f, F, lit, al) {
    const g = x.createLinearGradient(f[0][0] * F, f[0][1] * F, f[2][0] * F, f[2][1] * F);
    g.addColorStop(0, `rgba(170,238,255,${(0.34 + lit * 0.6) * al})`);
    g.addColorStop(1, `rgba(38,110,230,${(0.3 + lit * 0.3) * al})`);
    x.fillStyle = g;
    x.beginPath(); x.moveTo(f[0][0] * F, f[0][1] * F); x.lineTo(f[1][0] * F, f[1][1] * F); x.lineTo(f[2][0] * F, f[2][1] * F); x.closePath(); x.fill();
  }
  // 빛나는 선: 넓고 옅게 → 가늘고 밝게 세 번(그림자 흐림보다 훨씬 가벼움)
  function glow(x, F, al, k) {
    x.lineJoin = x.lineCap = "round";
    [[0.06, "40,130,255", 0.24], [0.026, "80,200,255", 0.5], [0.01, "225,252,255", 0.95]].forEach((s) => {
      x.lineWidth = Math.max(0.8, s[0] * F * (k || 1)); x.strokeStyle = `rgba(${s[1]},${s[2] * al})`; x.stroke();
    });
  }
  // 테두리 전류: 변마다 넷으로 나눠 조금씩 흔들림(t 가 바뀌면 다시 흔들림)
  function wire(x, pts, F, amp, t, seed, upto) {
    const n = pts.length, m = 4, end = Math.floor(n * m * upto);
    x.beginPath();
    for (let q = 0; q <= end; q++) {
      const i = Math.floor(q / m) % n, u = (q % m) / m, a = pts[i], b = pts[(i + 1) % n];
      const w = u ? (Math.sin(q * 12.9 + seed + t * 9) + Math.sin(q * 5.3 - t * 14 + seed)) * amp * 0.5 : 0, r = 1 + w;
      const X = (a[0] + (b[0] - a[0]) * u) * r * F, Y = (a[1] + (b[1] - a[1]) * u) * r * F;
      if (q) x.lineTo(X, Y); else x.moveTo(X, Y);
    }
  }
  const along = (q) => { const p = ((q % 1) + 1) % 1 * N, i = Math.floor(p), u = p - i, a = OUT[i], b = OUT[(i + 1) % N]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
  function dot(x, X, Y, r, al, rgb) {
    const g = x.createRadialGradient(X, Y, 0, X, Y, r);
    g.addColorStop(0, `rgba(240,254,255,${al})`); g.addColorStop(0.35, `rgba(${rgb || "110,215,255"},${al * 0.6})`); g.addColorStop(1, "rgba(40,120,255,0)");
    x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill();
  }

  // 살아 있는 막 한 장
  function paint(x, F, w, t, dt) {
    const p = Math.min(1, w.age / 0.75), done = Math.min(1, w.age / 1.1), flash = Math.max(0, 1 - Math.abs(w.age - 0.75) / 0.35);
    const breath = 1 + Math.sin(t * 1.9) * 0.014;
    x.scale(breath, breath);
    // 면: 빛이 한 바퀴 돌며 훑고, 저마다 가끔 반짝
    FACETS.forEach((f, i) => {
      const q = Math.min(1, Math.max(0, p * 1.7 - (i / FACETS.length) * 0.7));
      if (!q) return;
      const sweep = Math.pow(Math.max(0, Math.cos(f.a - t * 1.15)), 7), tw = Math.pow(Math.max(0, Math.sin(t * 1.3 + f.s)), 14);
      const k = 1 + (1 - q) * 1.1;   // 깔 때 바깥에서 모여듦
      x.save(); x.translate(f.m[0] * F * (k - 1), f.m[1] * F * (k - 1));
      tri(x, f, F, Math.min(1, sweep * 0.85 + tw * 0.7 + flash), q);
      x.restore();
    });
    // 퍼지는 물결: 테두리에서 바깥으로 살짝
    const rp = (t % 2.8) / 1.5;
    if (rp < 1 && done === 1) { x.save(); x.scale(1 + rp * 0.16, 1 + rp * 0.16); wire(x, OUT, F, 0, 0, 0, 1); x.lineWidth = F * 0.02; x.strokeStyle = `rgba(150,230,255,${0.42 * Math.sin(rp * Math.PI)})`; x.stroke(); x.restore(); }
    // 안쪽 뼈대 · 바깥 테두리(전류 두 줄)
    x.beginPath();
    FACETS.forEach((f, i) => { if (i % 2 === 0 && i / FACETS.length < p) { x.moveTo(f[0][0] * F, f[0][1] * F); x.lineTo(f[2][0] * F, f[2][1] * F); x.lineTo(f[1][0] * F, f[1][1] * F); } });
    x.lineWidth = Math.max(0.6, F * 0.007); x.strokeStyle = "rgba(170,235,255,.42)"; x.stroke();
    const jt = Math.floor(t * 16) / 16;
    wire(x, OUT, F, 0.012, jt, 1, p); glow(x, F, 0.95);
    wire(x, OUT, F, 0.04, jt * 0.8, 5, p); glow(x, F, 0.4, 0.55);
    wire(x, IN, F, 0, 0, 0, p); glow(x, F, 0.5, 0.5);
    // 테두리를 도는 불빛 둘 + 꼬리
    if (done === 1) for (let s = 0; s < 2; s++) for (let j = 0; j < 7; j++) { const v = along(t * 0.13 + s * 0.5 - j * 0.011); dot(x, v[0] * F, v[1] * F, F * (0.1 - j * 0.011), 0.9 - j * 0.12); }
    // 떠오르는 빛 알갱이
    if (w.motes.length < 11 && Math.random() < dt * 6) { const v = along(Math.random()), r = R(0.94, 1.12); w.motes.push({ x: v[0] * r, y: v[1] * r, v: R(0.05, 0.14), r: R(0.014, 0.034), t: 0, l: R(1.4, 2.8) }); }
    w.motes = w.motes.filter((m) => { m.t += dt; m.y -= m.v * dt; const q = m.t / m.l; if (q >= 1) return false; dot(x, (m.x + Math.sin(t * 2 + m.l * 9) * 0.014) * F, m.y * F, m.r * F * 1.7, Math.sin(q * Math.PI)); return true; });
  }

  // 사라지는 막: hit = 깨짐 · 아니면 풀려 사라짐
  function leave(rect, hit) {
    const host = document.querySelector(".cap-play > .cj") || document.querySelector(".cap-play");
    if (!host || !rect || !rect.height) return;
    const F = rect.height, h = host.getBoundingClientRect(), W = F * 5, H = F * 4, c = document.createElement("canvas"), d = Math.min(2, devicePixelRatio || 1);
    c.className = "cap-ward-out"; c.setAttribute("aria-hidden", "true");
    c.width = W * d; c.height = H * d;
    c.style.cssText = `left:${rect.left + rect.width / 2 - h.left - W / 2}px;top:${rect.top + F / 2 - h.top - H / 2}px;width:${W}px;height:${H}px`;
    host.appendChild(c);
    const bits = [];
    FACETS.forEach((f) => {
      const n = hit ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const L = f.map((v) => [v[0] - f.m[0], v[1] - f.m[1]]), k = hit ? R(0.38, 0.78) : 1, sp = hit ? R(0.9, 2.7) : R(0.03, 0.1);
        bits.push({ p: L.map((v) => [v[0] * k, v[1] * k]), x: f.m[0] + (hit ? R(-0.06, 0.06) : 0), y: f.m[1] + (hit ? R(-0.06, 0.06) : 0), vx: Math.cos(f.a) * sp + R(-0.3, 0.3) * (hit ? 1 : 0.1), vy: Math.sin(f.a) * sp * 0.8 - (hit ? R(0, 0.5) : R(0.22, 0.5)), r: 0, vr: hit ? R(-9, 9) : R(-0.8, 0.8), l: hit ? R(0.7, 1.25) : R(0.8, 1.5), w: hit ? 0 : ((f.m[1] + 0.7) / 1.4) * 0.5, s: R(0, TAU) });
      }
    });
    // 금: 띠를 가로질러 안에서 밖으로(얼굴 위로는 가지 않음)
    const cracks = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU + R(-0.15, 0.15); return [0, 0.35, 0.65, 1.1].map((u) => arch(a + (u ? R(-0.09, 0.09) : 0), 0.372 + u * 0.12, 0.462 + u * 0.12)); });
    gone.push({ c, F, d, W, H, hit, t: 0, bits, cracks });
    run();
  }
  function paintOut(o, dt) {
    const x = o.c.getContext("2d"), F = o.F, ON = 0.28, HIT = 0.5;   // 날아온 공격 카드가 닿는 때(capital-act.js 300ms) → 금 가며 버티다 → 깨짐
    o.t += dt;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, o.c.width, o.c.height);
    x.setTransform(o.d, 0, 0, o.d, o.W / 2 * o.d, o.H / 2 * o.d); x.globalCompositeOperation = "lighter";
    if (o.hit && o.t < HIT) {
      const q = Math.max(0, (o.t - ON) / (HIT - ON));
      if (q) x.translate(R(-1, 1) * F * 0.02, R(-1, 1) * F * 0.02);
      FACETS.forEach((f) => tri(x, f, F, 0.2 + q * 0.8, 1));
      wire(x, OUT, F, 0.03, o.t * 6, 2, 1); glow(x, F, 1, 1.4);
      if (q) o.cracks.forEach((l) => { x.beginPath(); const n = Math.max(2, Math.ceil(l.length * q)); l.slice(0, n).forEach((v, i) => (i ? x.lineTo(v[0] * F, v[1] * F) : x.moveTo(v[0] * F, v[1] * F))); glow(x, F, 0.9, 0.7); });
      return true;
    }
    const t = o.hit ? o.t - HIT : o.t;
    if (o.hit) {
      if (t < 0.45) {   // 각진 충격파 두 겹
        const q = t / 0.45;
        x.save(); x.scale(1 + q * 0.95, 1 + q * 0.95); wire(x, OUT, F, 0.01, 0, 0, 1); glow(x, F, (1 - q) * 0.9, 1.6 - q); x.restore();
        x.save(); x.scale(1 + q * 0.45, 1 + q * 0.45); wire(x, OUT, F, 0.05, o.t * 6, 4, 1); glow(x, F, (1 - q) * 0.8, 1.2); x.restore();
      }
    } else if (t < 0.7) { wire(x, OUT, F, 0.05, Math.floor(t * 20) / 20, 3, 1); glow(x, F, (1 - t / 0.7) * 0.8, 0.8); }
    let on = false;
    o.bits.forEach((b) => {
      const s = t - b.w;
      if (s < 0) { on = true; x.save(); x.translate(b.x * F, b.y * F); tri(x, b.p, F, 0.35, 0.9); x.restore(); return; }
      const q = s / b.l;
      if (q >= 1) return;
      on = true;
      if (o.hit) { b.vx *= 1 - 2.1 * dt; b.vy = b.vy * (1 - 1.6 * dt) + 1.9 * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      const k = o.hit ? 1 - q * 0.35 : 1 - q * 0.75, a = o.hit ? 1 - q * q : 1 - q;
      x.save(); x.translate(b.x * F, b.y * F); x.rotate(b.r); x.scale(k, k * (o.hit ? 0.45 + 0.55 * Math.abs(Math.cos(b.r * 1.3 + b.s)) : 1));   // 구르며 얇아졌다 넓어짐
      tri(x, b.p, F, 0.35 + 0.65 * Math.abs(Math.sin(b.r * 1.7 + b.s)), a);
      x.beginPath(); b.p.forEach((v, i) => (i ? x.lineTo(v[0] * F, v[1] * F) : x.moveTo(v[0] * F, v[1] * F))); x.closePath();
      x.lineWidth = Math.max(0.7, F * 0.009); x.strokeStyle = `rgba(215,250,255,${0.85 * a})`; x.stroke();
      x.restore();
      if (!o.hit && q > 0.3) dot(x, b.x * F, (b.y - 0.05) * F, F * 0.05 * (1.2 - q), a);
    });
    return on || t < 0.45;
  }

  function loop(now) {
    raf = 0;
    if (document.hidden) { last = 0; return; }
    // 늘 떠 있는 막은 초당 30번(사용자 2026-12-28 발열). 막 깔릴 때 · 깨질 때만 화면 속도 그대로
    if (last && now - last < 30 && !gone.length && !Object.values(wards).some((w) => w.age < 1.5)) { raf = requestAnimationFrame(loop); return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016), t = now / 1000;
    last = now;
    let busy = false;
    Object.keys(wards).forEach((s) => {
      const w = wards[s], c = w.c;
      if (!c.isConnected) return;
      busy = true;
      w.age += dt;
      const cw = c.clientWidth, ch = c.clientHeight, d = Math.min(2, devicePixelRatio || 1);
      if (!cw) return;
      const W = Math.round(cw * d), H = Math.round(ch * d);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const x = c.getContext("2d"), face = c.parentElement.clientHeight;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
      x.setTransform(d, 0, 0, d, W / 2, H / 2); x.globalCompositeOperation = "lighter";
      if (still()) { w.age = 9; paint(x, face, w, 0, 0); } else paint(x, face, w, t, dt);
    });
    gone = gone.filter((o) => { if (o.c.isConnected && paintOut(o, dt)) return true; o.c.remove(); return false; });
    if ((busy && !still()) || gone.length) raf = requestAnimationFrame(loop); else last = 0;
  }
  function run() { if (!raf) raf = requestAnimationFrame(loop); }

  // 판을 다시 그릴 때마다: 새로 깔린 막은 시작, 없어진 막은 깨지거나(방금 막아 냄) 풀려 사라짐
  function sync(layer, g) {
    const now = {};
    layer.querySelectorAll("canvas[data-ward]").forEach((c) => {
      const s = c.dataset.ward, fresh = c.parentElement.classList.contains("is-new");
      now[s] = 1;
      if (!wards[s]) wards[s] = { c, age: fresh ? 0 : 9, motes: [], game: g.id };
      wards[s].c = c; wards[s].game = g.id;
    });
    [0, 1].forEach((s) => {
      const w = wards[s];
      if (!w || now[s]) return;
      delete wards[s];
      if (w.game !== g.id || still()) return;
      const el = layer.querySelector(s === g.me ? ".cap-stat--me" : ".cap-stat--op");
      if (el) leave(el.getBoundingClientRect(), (g.log || []).slice(-6).some((e) => e.type === "insured" && e.seat === s));
    });
    run();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) run(); });
  JJ.capitalWard = { sync, leave };
})(window.JJ = window.JJ || {});
