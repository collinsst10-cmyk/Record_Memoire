/* CAPITAL 단계 전환 · 중앙은행 장면의 불씨 · 금가루 (사용자 2026-12-24 「상업용 수준으로 고퀄로 · 더 몰입이 되게」)
 * burst(칸, 종류) = 전환 장면 동안만 화면 가득(문장에서 터지는 불꽃 + 떠오르는 불씨), ambient(판) = 그 뒤 판 양쪽 가장자리에만 아주 드문드문.
 * 카드 뒤에서 움직이는 무늬는 사용자가 싫어함(「뒤에 움직이는 패턴들은 너무 조잡」) → ambient 는 가장자리 9% 밖으로 나오지 않게.
 * 캔버스 하나씩, 빛 점은 미리 그린 그림을 겹침(가벼움). 움직임 줄이기면 아무것도 그리지 않음. */
(function (JJ) {
  "use strict";
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const INK = { boom: ["255,214,120", "255,240,196"], heat: ["255,104,40", "255,190,96"] };
  const dots = {};
  function dot(rgb) {   // 가운데가 밝은 둥근 빛
    if (dots[rgb]) return dots[rgb];
    const c = document.createElement("canvas"), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    c.width = c.height = 64;
    g.addColorStop(0, "rgba(255,252,240,1)"); g.addColorStop(0.14, `rgba(${rgb},1)`); g.addColorStop(0.4, `rgba(${rgb},.28)`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (dots[rgb] = c);
  }
  const R = (a, b) => a + Math.random() * (b - a);
  function fit(cv, cap) {
    const k = Math.min(devicePixelRatio || 1, cap), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return h;
  }
  function paint(x, p, kind, h, a) {
    const z = p.r * h, v = Math.hypot(p.vx, p.vy);
    x.globalAlpha = Math.max(0, Math.min(1, a));
    x.save(); x.translate(p.x, p.y);
    if (v > h * 0.25) { x.rotate(Math.atan2(p.vy, p.vx)); x.scale(1 + Math.min(5, v / h * 3), 0.55); }   // 빠른 불꽃은 길쭉하게
    x.drawImage(dot(INK[kind][p.hot ? 1 : 0]), -z, -z, z * 2, z * 2);
    x.restore();
  }

  // 전환 장면: box 안을 가득 채우는 캔버스. at = 터지는 때(ms), o = 터지는 자리(0~1), life = 전체 길이
  function burst(box, kind, opt) {
    if (still()) return;
    const cv = document.createElement("canvas"), x = cv.getContext("2d"), o = Object.assign({ at: 620, x: 0.5, y: 0.34, n: 90, rain: 46, life: 3400 }, opt);
    cv.className = "cap-sparks"; box.appendChild(cv);
    const list = [], t0 = performance.now();
    let last = t0, lit = false;
    (function step(now) {
      if (!cv.isConnected || now - t0 > o.life) { cv.remove(); return; }
      const h = fit(cv, 1.5), w = cv.width, dt = Math.min(0.05, Math.max(0, now - last) / 1000), age = now - t0;
      last = now;
      if (!lit && age >= o.at) {
        lit = true;
        for (let i = 0; i < o.n; i++) {
          const a = R(0, Math.PI * 2), v = h * R(0.25, 1.5);
          list.push({ x: w * o.x, y: h * o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, r: R(0.006, 0.02), life: R(0.6, 1.7), t: 0, hot: Math.random() < 0.5, drag: 2.4, g: 0.35 });
        }
      }
      const want = o.rain * Math.min(1, age / 700) * (age > o.life - 900 ? 0 : 1);
      if (list.length < want + (lit ? o.n * 0.4 : 0) && Math.random() < 0.7) {
        const up = kind === "heat";
        list.push({ x: w * R(0, 1), y: up ? h * R(0.7, 1.05) : h * R(-0.05, 0.75), vx: w * R(-0.02, 0.02), vy: h * (up ? R(-0.42, -0.16) : R(0.03, 0.11)), r: R(0.004, 0.013), life: R(1.3, 2.6), t: 0, hot: Math.random() < 0.4, drag: 0, g: 0, sway: R(1, 3) });
      }
      x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, w, h); x.globalCompositeOperation = "lighter";
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.t += dt;
        if (p.t > p.life) { list.splice(i, 1); continue; }
        const d = Math.exp(-p.drag * dt);
        p.vx *= d; p.vy = p.vy * d + p.g * h * dt;
        p.x += (p.vx + (p.sway ? Math.sin(p.t * p.sway * 2) * h * 0.03 : 0)) * dt; p.y += p.vy * dt;
        const k = p.t / p.life;
        paint(x, p, kind, h, Math.min(1, k * 8) * (1 - k) * (p.sway ? 0.65 + 0.35 * Math.sin(p.t * 11 + p.x) : 1.3));
      }
      requestAnimationFrame(step);
    })(t0);
  }

  // 단계가 바뀐 뒤의 판: 왼쪽 · 오른쪽 가장자리에만 드문 금가루(내려앉음) · 불씨(올라감). 판을 다시 그려도 점들은 이어짐
  let amb = null, raf = 0, seen = 0, pts = [];
  function loop(now) {
    raf = 0;
    const layer = amb && amb.closest(".cap-play"), tone = layer && layer.dataset.tone;
    if (!layer || document.hidden || low() || (tone !== "1" && tone !== "2")) { if (layer && low()) amb.getContext("2d").clearRect(0, 0, amb.width, amb.height); if (!layer) amb = null; pts = []; return; }
    raf = requestAnimationFrame(loop);
    if (now - seen < 32) return;
    const dt = Math.min(0.08, (now - seen) / 1000), h = fit(amb, 1), w = amb.width, x = amb.getContext("2d"), heat = tone === "2", kind = heat ? "heat" : "boom";
    seen = now;
    if (!h || !w) return;
    if (pts.length < (heat ? 16 : 26) && Math.random() < (heat ? 0.08 : 0.16)) {
      const left = Math.random() < 0.5;
      pts.push({ u: left ? R(0.004, 0.075) : R(0.925, 0.996), v: heat ? R(0.75, 1.02) : R(-0.02, 0.6), s: heat ? R(-0.13, -0.06) : R(0.02, 0.045), r: R(0.005, 0.012), life: heat ? R(3, 6) : R(5, 9), t: 0, k: R(1, 3), hot: Math.random() < 0.4 });
    }
    x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, w, h); x.globalCompositeOperation = "lighter";
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      p.t += dt; p.v += p.s * dt;
      if (p.t > p.life) { pts.splice(i, 1); continue; }
      const q = p.t / p.life;
      paint(x, { x: (p.u + Math.sin(p.t * p.k) * 0.006) * w, y: p.v * h, vx: 0, vy: 0, r: p.r, hot: p.hot }, kind, h, Math.min(1, q * 5) * (1 - q) * (0.7 + 0.3 * Math.sin(p.t * 6 * p.k)));
    }
  }
  const low = () => !!(JJ.capitalCalm && JJ.capitalCalm.low());   // 그래픽 「낮음」이면 떠다니는 점은 없음
  function ambient(layer) {
    const c = layer.querySelector("canvas[data-embers]");
    if (!c || still() || low()) return;
    amb = c;
    if (!raf) raf = requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && amb && !raf) raf = requestAnimationFrame(loop); });
  // capital-net.js 가 먼저 만든 신호 전달(on · emit)에 얹음 — 새로 만들면 emit 이 사라져 판이 다시 그려지지 않음(v6.16.0 오류)
  JJ.capitalFx = Object.assign(JJ.capitalFx || {}, { burst, ambient });
})(window.JJ = window.JJ || {});
