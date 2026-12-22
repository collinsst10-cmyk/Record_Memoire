/**
 * 조안코안 › 도안 보기 › AI 추천 — 완성 모양 그림 (캔버스에 바로 그림, 100 × 100 좌표)
 * ---------------------------------------------------------
 *   JJ.knitAiArt.draw(ctx, item, x, y, size)   목록 · 상세 · 담기 그림에 공통
 * 사진이 아니라 도안의 색 · 코 수로 그린 모양 그림. 뜬 결과 사진처럼 보이게 쓰지 말 것.
 */
(function () {
  const JJ = (window.JJ = window.JJ || {});
  const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, to, k) => { const a = rgb(h), b = rgb(to); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`; };
  const dark = (h, k = 0.25) => mix(h, "1f2a3a", k), light = (h, k = 0.3) => mix(h, "ffffff", k);
  const lum = (h) => { const [r, g, b] = rgb(h); return (r * 299 + g * 587 + b * 114) / 1000; };
  const TAU = Math.PI * 2;

  /* ---------- 뜨개 결 ---------- */
  // 조각 하나: 색으로 채우고 결을 얹고 가장자리를 진하게
  function piece(g, d, c, tex = "st", o = {}) {
    const p = typeof d === "string" ? new Path2D(d) : d;
    g.save();
    g.fillStyle = `#${c}`; g.fill(p);
    g.save(); g.clip(p);
    if (o.stripes) { g.fillStyle = `#${o.stripes}`; for (let y = o.from || 30; y < (o.to || 90); y += o.gap || 7) g.fillRect(0, y, 100, o.th || 3); }
    if (o.fair) fair(g, o.fair, o.fy || 34);
    texture(g, tex, c, o);
    g.restore();
    g.strokeStyle = dark(c, lum(c) > 200 ? 0.34 : 0.3); g.lineWidth = o.lw || 1.1; g.lineJoin = "round"; g.stroke(p);
    g.restore();
  }
  function texture(g, tex, c, o) {
    g.strokeStyle = dark(c, 0.5); g.globalAlpha = 0.17; g.lineWidth = 0.55; g.lineCap = "round";
    g.beginPath();
    const line = (a, b, e, f) => { g.moveTo(a, b); g.lineTo(e, f); };
    if (tex === "st") { for (let y = 2; y < 100; y += 2.7) for (let x = 1; x < 100; x += 3) { line(x, y, x + 1.3, y + 2); line(x + 2.6, y, x + 1.3, y + 2); } }
    else if (tex === "rib") { g.globalAlpha = 0.3; g.lineWidth = 0.8; for (let x = 0; x < 100; x += 2.6) line(x, 0, x, 100); }
    else if (tex === "ribh") { g.globalAlpha = 0.3; g.lineWidth = 0.8; for (let y = 0; y < 100; y += 2.4) line(0, y, 100, y); }
    else if (tex === "garter") { g.globalAlpha = 0.24; for (let y = 1; y < 100; y += 2.8) for (let x = 0; x < 100; x += 3) { g.moveTo(x, y); g.quadraticCurveTo(x + 1.5, y + 1.8, x + 3, y); } }
    else if (tex === "seed") { g.globalAlpha = 0.3; g.lineWidth = 1.1; for (let y = 1, r = 0; y < 100; y += 2.6, r++) for (let x = r % 2 ? 2.2 : 0; x < 100; x += 4.4) line(x, y, x + 1.6, y); }
    else if (tex === "basket") { g.globalAlpha = 0.26; for (let r = 0; r < 12; r++) for (let q = 0; q < 12; q++) for (let k = 1; k < 4; k++) (r + q) % 2 ? line(q * 9 + 1, r * 9 + k * 2.3, q * 9 + 8, r * 9 + k * 2.3) : line(q * 9 + k * 2.3, r * 9 + 1, q * 9 + k * 2.3, r * 9 + 8); }
    else if (tex === "zig") { g.globalAlpha = 0.34; g.lineWidth = 1; for (let y = -10; y < 110; y += 5) for (let x = 0; x < 100; x += 12) { line(x, y, x + 6, y + 6); line(x + 6, y + 6, x + 12, y); } }
    else if (tex === "fan") { g.globalAlpha = 0.34; g.lineWidth = 0.9; for (let y = 0, r = 0; y < 106; y += 6, r++) for (let x = r % 2 ? -6 : 0; x < 106; x += 12) for (const k of [6, 3.4]) { g.moveTo(x - k, y); g.arc(x, y, k, Math.PI, 0, true); } }
    else if (tex === "lace") { g.globalAlpha = 1; g.strokeStyle = "rgba(255,255,255,.9)"; for (let y = 3, r = 0; y < 100; y += 5, r++) for (let x = r % 2 ? 3 : 6.5; x < 100; x += 7) { g.moveTo(x + 1, y); g.arc(x, y, 1, 0, TAU); } }
    else if (tex === "cable") {
      g.globalAlpha = 0.42; g.lineWidth = 1.2;
      for (const cx of o.cables || [50]) for (let y = -4; y < 104; y += 9) { g.moveTo(cx - 3, y); g.bezierCurveTo(cx - 3, y + 5, cx + 3, y + 4, cx + 3, y + 9); g.moveTo(cx + 3, y); g.bezierCurveTo(cx + 3, y + 3, cx + 1.4, y + 3.8, cx + 0.8, y + 4.2); g.moveTo(cx - 0.8, y + 5); g.bezierCurveTo(cx - 1.4, y + 5.4, cx - 3, y + 6, cx - 3, y + 9); }
    } else if (tex === "cro") { g.globalAlpha = 0.24; for (let y = 2, r = 0; y < 102; y += 3.6, r++) for (let x = r % 2 ? 0 : 1.7; x < 102; x += 3.4) { g.moveTo(x - 1.4, y); g.arc(x, y, 1.4, Math.PI, 0); } }
    else if (tex === "net") { g.globalAlpha = 0.6; g.lineWidth = 1; for (let i = -100; i < 200; i += 7) { line(i, 0, i + 100, 100); line(i + 100, 0, i, 100); } }
    g.stroke();
    if (tex === "granny") {
      const s = o.cell || 14, cs = ["f6d35f", "ffffff", c === "a8c6e7" ? "1f3a5f" : "a8c6e7"];
      for (let y = o.gy || 0; y < 104; y += s) for (let x = o.gx || 1; x < 104; x += s) {
        g.globalAlpha = 0.95; g.fillStyle = `#${cs[1]}`; for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(x + s / 2 + Math.cos((k * TAU) / 8) * s * 0.2, y + s / 2 + Math.sin((k * TAU) / 8) * s * 0.2, s * 0.13, s * 0.09, (k * TAU) / 8, 0, TAU); g.fill(); }
        g.fillStyle = `#${cs[0]}`; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.09, 0, TAU); g.fill();
        g.globalAlpha = 0.5; g.strokeStyle = dark(c, 0.4); g.lineWidth = 0.7; g.strokeRect(x, y, s, s);
        g.globalAlpha = 0.45; g.strokeStyle = "#fff"; g.strokeRect(x + 1.6, y + 1.6, s - 3.2, s - 3.2);
      }
    }
  }
  // 요크 배색 띠(점 · 세모 · 마름모)
  function fair(g, c, y) {
    g.fillStyle = `#${c}`;
    for (let x = 0; x < 100; x += 4) { g.fillRect(x, y, 2, 2); g.beginPath(); g.moveTo(x, y + 9); g.lineTo(x + 2, y + 5); g.lineTo(x + 4, y + 9); g.fill(); g.fillRect(x + 1, y + 12, 2, 2); }
  }
  const seam = (g, d, c, w = 0.9) => { g.save(); g.strokeStyle = dark(c, 0.38); g.globalAlpha = 0.6; g.lineWidth = w; g.stroke(new Path2D(d)); g.restore(); };
  const dot = (g, x, y, r, c, line) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = `#${c}`; g.fill(); if (line) { g.strokeStyle = dark(c, 0.35); g.lineWidth = 0.7; g.stroke(); } };
  const pompom = (g, x, y, r, c) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, k = r * Math.sqrt(i / 26); dot(g, x + Math.cos(a) * k, y + Math.sin(a) * k, r * 0.34, c); } g.save(); g.strokeStyle = dark(c, 0.35); g.globalAlpha = 0.4; g.lineWidth = 0.6; for (let i = 0; i < 22; i++) { const a = i * 2.4, k = r * Math.sqrt(i / 22); g.beginPath(); g.moveTo(x + Math.cos(a) * k * 0.7, y + Math.sin(a) * k * 0.7); g.lineTo(x + Math.cos(a) * k * 1.15, y + Math.sin(a) * k * 1.15); g.stroke(); } g.restore(); };

  /* ---------- 옷 · 소품 ---------- */
  const T = { garter: "garter", rib: "rib", seed: "seed", fisher: "rib", basket: "basket", fan: "fan", cable: "cable", zig: "zig", lace: "lace" };
  const BODY = "M31 25 Q50 34 69 25 L69.5 46 L70 82 Q50 86 30 82 L30.5 46 Z";
  function top(g, p) { // 스웨터 · 가디건 · 반소매 · 조끼
    const c = p.c, kind = p.t, tex = p.garter ? "garter" : p.granny ? "granny" : p.cable ? "cable" : p.cro ? "cro" : "st", o = { cables: [40, 50, 60], cell: 13, gx: 30.5, gy: 24 };
    if (p.s) Object.assign(o, { stripes: p.s, from: 34, gap: 6.4, th: 2.6 });
    if (p.fair) Object.assign(o, { fair: typeof p.fair === "string" ? p.fair : "fbf3dc", fy: 30 });
    if (p.hood) { piece(g, "M36 22 Q30 -4 50 3 Q70 -4 64 22 Q50 34 36 22 Z", c, tex, o); g.save(); g.fillStyle = dark(c, 0.3); g.fill(new Path2D("M41 21 Q38 8 50 8 Q62 8 59 21 Q50 29 41 21 Z")); g.restore(); }
    const crop = kind === "crop" || p.crop, low = crop ? 68 : 82, wide = p.wide ? 3 : 0;
    const rib = (d) => piece(g, d, p.garter ? c : p.s && p.s !== "fff" ? c : c, p.garter ? "garter" : "rib");
    if (kind !== "vest") {
      const tee = kind === "tee" || p.tee;
      for (const s of [1, -1]) {
        g.save(); if (s < 0) { g.translate(100, 0); g.scale(-1, 1); }
        if (tee) { piece(g, `M32 23 L${15 - wide} 43 L25 52 L32 45 Z`, c, tex, o); rib(`M${15 - wide} 43 L25 52 L23 54.5 L${12.8 - wide} 45.5 Z`); }
        else { piece(g, `M32 23 Q24 26 21 36 L${11 - wide} 71 L${21 - wide} 75 L32 48 Z`, c, tex, o); rib(`M${11 - wide} 71 L${21 - wide} 75 L${19 - wide} 81.5 L${9.6 - wide} 78 Z`); }
        g.restore();
      }
    }
    const L = 31 - wide, R = 69 + wide, v = p.v;
    const arm = kind === "vest" ? `M34 20 L40 17 ${v ? "L50 44 L60 17" : "Q50 31 60 17"} L66 20 Q63 34 ${R} 42 L${R + 0.6} ${low} Q50 ${low + 3} ${L - 0.6} ${low} L${L} 42 Q37 34 34 20 Z` : `M31.5 23 L40 18 ${v ? "L50 42 L60 18" : "Q50 28 60 18"} L68.5 23 L${R} 46 L${R + 0.6} ${low} Q50 ${low + 3} ${L - 0.6} ${low} L${L} 46 Z`;
    piece(g, kind === "dress" ? "M31.5 23 L40 18 Q50 28 60 18 L68.5 23 L68 46 L67 52 Q74 70 80 86 Q50 93 20 86 Q26 70 33 52 L32 46 Z" : arm, c, tex, o);
    if (p.cab) { g.save(); g.clip(new Path2D(arm)); texture(g, "cable", c, { cables: [41, 50, 59] }); g.restore(); }
    if (p.yk) { g.save(); g.fillStyle = `#${p.yk}`; for (const [ry, n, r] of [[14, 9, 1], [23, 11, 2.3]]) for (let i = 0; i <= n; i++) { const a = Math.PI * (0.1 + (0.8 * i) / n), x = 50 + Math.cos(a) * (ry + 1.5), y = 17 + Math.sin(a) * ry; g.beginPath(); g.moveTo(x, y - r * 1.3); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.3); g.lineTo(x - r, y); g.fill(); } g.restore(); }
    if (kind === "dress") { rib("M19.6 84 Q50 91 80.4 84 L81.4 88 Q50 95 18.6 88 Z"); seam(g, "M33 52 Q50 56 67 52", c, 1.6); }
    else
    rib(`M${L - 0.4} ${low - 5} Q50 ${low - 2} ${R + 0.4} ${low - 5} L${R - 0.6} ${low + 2} Q50 ${low + 5} ${L + 0.6} ${low + 2} Z`);
    if (p.yk) { /* 이음선 없음 */ } else if (kind !== "vest") p.rag ? seam(g, `M40.5 19 L${L} 47 M59.5 19 L${R} 47`, c) : seam(g, `M31.5 23 L${L} 47 M68.5 23 L${R} 47`, c);
    if (kind === "turtle") { rib("M39 19 Q50 27 61 19 L60 8 Q50 12 40 8 Z"); }
    else if (v) { g.save(); g.strokeStyle = dark(c, 0.18); g.lineWidth = 3; g.lineJoin = "round"; g.stroke(new Path2D(kind === "vest" ? "M39.6 17 L50 44 L60.4 17" : "M39.6 18 L50 42 L60.4 18")); g.restore(); }
    else rib(kind === "vest" ? "M38.6 17.6 L41.8 15.6 Q50 27 58.2 15.6 L61.4 17.6 Q50 34 38.6 17.6 Z" : "M38.6 18.6 L41.6 16.4 Q50 25 58.4 16.4 L61.4 18.6 Q50 32 38.6 18.6 Z");
    if (kind === "vest") { g.save(); g.strokeStyle = dark(c, 0.2); g.lineWidth = 2; g.stroke(new Path2D(`M34 20 Q37 34 ${L} 42 M66 20 Q63 34 ${R} 42`)); g.restore(); }
    if (kind === "cardigan" || p.open) {
      rib(`M47.6 ${v ? 40 : 25.6} L52.4 ${v ? 40 : 25.6} L52.4 ${low + 3.4} L47.6 ${low + 3.4} Z`);
      const y0 = v ? 45 : 31; for (let i = 0; i < 5; i++) dot(g, 50, y0 + ((low - y0) / 4.2) * i, 1.5, lum(c) > 150 ? "9c6b45" : "fbf3dc", 1);
    }
  }
  const G = {
    skirt(g, p) { const b = p.short ? 68 : 84; piece(g, `M35 22 L65 22 Q74 50 ${p.short ? 78 : 82} ${b} Q50 ${b + 7} ${p.short ? 22 : 18} ${b} Q26 50 35 22 Z`, p.c, "st"); piece(g, "M34.5 16 L65.5 16 L65.5 24 L34.5 24 Z", p.c, "rib"); piece(g, `M${p.short ? 23 : 19} ${b - 4} Q50 ${b + 3} ${p.short ? 77 : 81} ${b - 4} L${p.short ? 78 : 82} ${b} Q50 ${b + 7} ${p.short ? 22 : 18} ${b} Z`, p.c, "garter"); seam(g, `M43 25 Q41 50 38 ${b} M57 25 Q59 50 62 ${b}`, p.c); },
    pants(g, p) { if (p.short) { piece(g, "M27 28 L73 28 Q80 46 77 64 Q64 71 53 62 L50 56 L47 62 Q36 71 23 64 Q20 46 27 28 Z", p.c, "st"); piece(g, "M23 62 Q36 70 47 60 L47.6 65 Q36 76 24 68 Z", p.c, "rib"); piece(g, "M77 62 Q64 70 53 60 L52.4 65 Q64 76 76 68 Z", p.c, "rib"); } else { piece(g, "M29 24 L71 24 Q76 48 71 78 L55 78 L50 50 L45 78 L29 78 Q24 48 29 24 Z", p.c, "st"); piece(g, "M28.6 77 L45.4 77 L44 88 L31 88 Z", p.c, "rib"); piece(g, "M54.6 77 L71.4 77 L69 88 L56 88 Z", p.c, "rib"); } piece(g, "M28 17 L72 17 L72.6 28 L27.4 28 Z", p.c, "rib"); g.save(); g.strokeStyle = dark(p.c, 0.4); g.lineWidth = 1.2; g.stroke(new Path2D("M50 23 Q42 26 44 35 M50 23 Q58 26 56 35 M50 23 Q42 18 43 23 Q44 27 50 23 Q58 18 57 23 Q56 27 50 23")); g.restore(); },
    cape(g, p) { piece(g, "M40 20 Q50 28 60 20 Q82 38 88 76 Q50 92 12 76 Q18 38 40 20 Z", p.c, "st"); piece(g, "M12.6 71 Q50 87 87.4 71 L88.4 77 Q50 94 11.6 77 Z", p.c, "garter"); piece(g, "M38.6 20 Q50 30 61.4 20 L60 13 Q50 20 40 13 Z", p.c, "rib"); if (p.open) { piece(g, "M47.8 25 L52.2 25 L52.2 86 L47.8 86 Z", p.c, "garter"); dot(g, 50, 30, 1.8, "9c6b45", 1); dot(g, 50, 40, 1.8, "9c6b45", 1); } else seam(g, "M44 24 Q34 50 32 82 M56 24 Q66 50 68 82", p.c); },
    poncho(g, p) { piece(g, "M50 24 L92 56 L52 92 Q50 93 48 92 L8 56 Z", p.c, "st", { stripes: mixHex(p.c, "ffffff", 0.45), from: 56, gap: 11, th: 4 }); piece(g, "M36 33 Q50 48 64 33 L59 25 Q50 35 41 25 Z", p.c, "rib"); g.save(); g.strokeStyle = dark(p.c, 0.2); g.lineWidth = 1; for (let i = 0; i <= 16; i++) { const t = i / 16, x = 8 + 42 * t, y = 56 + 37 * t; for (const s of [x, 100 - x]) { g.beginPath(); g.moveTo(s, y); g.lineTo(s, y + 5); g.stroke(); } } g.restore(); },
    shawl(g, p) { const d = p.side ? "M8 34 Q50 26 92 30 L30 84 Z" : "M6 30 Q50 22 94 30 Q74 62 50 88 Q26 62 6 30 Z"; piece(g, d, p.c, p.granny ? "granny" : "garter", { cell: 10 }); if (!p.granny) seam(g, p.side ? "M20 34 L38 77 M40 31 L52 65 M62 30 L68 51" : "M50 26 L50 87 M18 30 Q34 62 50 78 M82 30 Q66 62 50 78", p.c); g.save(); g.strokeStyle = dark(p.c, 0.16); g.lineWidth = 1; const E = p.side ? [[8, 34, 30, 84], [30, 84, 92, 30]] : [[6, 30, 50, 88], [50, 88, 94, 30]]; for (const [a, b, e, f] of E) for (let i = 0; i <= 14; i++) { const t = i / 14, bow = p.side ? 0 : Math.sin(t * Math.PI) * 2, x = a + (e - a) * t, y = b + (f - b) * t + bow; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 5); g.stroke(); } g.restore(); },
    hat(g, p) { const sl = p.slouch ? 6 : 0, tex = p.cro ? "cro" : p.rib ? "rib" : "st"; if (p.ears) { piece(g, "M24 32 L18 16 L40 26 L60 26 L82 16 L76 32 L78 70 L22 70 Z", p.c, "st"); } else piece(g, `M22 68 Q${18 - sl} 24 50 ${20 - sl} Q${82 + sl} 24 78 68 Z`, p.c, tex, p.s ? { stripes: p.s, from: 26, gap: 9, th: 4.5 } : {}); if (!p.rib && !p.ears) seam(g, `M50 ${21 - sl} Q36 34 37 66 M50 ${21 - sl} Q64 34 63 66`, p.c, 0.8); piece(g, "M19 62 Q50 68 81 62 L81 78 Q50 85 19 78 Z", p.c, p.cro ? "cro" : "rib"); if (p.pom) pompom(g, 50, 15, 9, p.pom); },
    beret(g, p) { piece(g, "M10 50 Q14 24 50 22 Q86 24 90 50 Q88 64 66 66 L34 66 Q12 64 10 50 Z", p.c, p.cro ? "cro" : "st"); seam(g, "M50 23 Q30 34 24 63 M50 23 Q46 40 44 66 M50 23 Q56 40 58 66 M50 23 Q72 34 77 63", p.c); piece(g, "M32 62 Q50 67 68 62 L68 74 Q50 79 32 74 Z", p.c, p.cro ? "cro" : "rib"); g.save(); g.strokeStyle = dark(p.c, 0.2); g.lineWidth = 3; g.lineCap = "round"; g.stroke(new Path2D("M50 23 Q50 18 54 15")); g.restore(); },
    bonnet(g, p) { g.save(); g.strokeStyle = dark(p.c, 0.28); g.lineWidth = 1.8; g.stroke(new Path2D("M34 72 Q34 86 44 92 M66 70 Q62 84 52 92")); g.restore(); piece(g, "M30 70 Q16 28 52 20 Q86 26 80 66 Q70 78 56 72 Q62 46 44 34 Q34 50 38 72 Z", p.c, "st"); piece(g, "M30 70 Q18 32 46 26 L48 33 Q34 44 38.6 72 Z", p.c, "garter"); dot(g, 34, 73, 2, "f0a9b8", 1); dot(g, 66, 72, 2, "f0a9b8", 1); },
    headband(g, p) { piece(g, "M12 50 Q14 30 50 30 Q86 30 88 50 Q86 70 50 70 Q14 70 12 50 Z", mixHex(p.c, "1f2a3a", 0.18), "rib"); piece(g, "M12 48 Q50 40 88 48 L88 64 Q50 78 12 64 Z", p.c, "cable", { cables: [26, 38, 62, 74] }); piece(g, "M42 45 Q50 54 58 45 L60 72 Q50 62 40 72 Z", p.c, "rib"); },
    balaclava(g, p) { piece(g, "M24 62 Q16 16 50 14 Q84 16 76 62 L84 88 Q50 96 16 88 Z", p.c, "st"); piece(g, "M34 46 Q34 28 50 28 Q66 28 66 46 Q66 62 50 62 Q34 62 34 46 Z", p.c, "rib"); g.fillStyle = "#fffdf6"; g.fill(new Path2D("M38 46 Q38 32 50 32 Q62 32 62 46 Q62 58 50 58 Q38 58 38 46 Z")); piece(g, "M22 66 Q50 74 78 66 L79.4 72 Q50 80 20.6 72 Z", p.c, "rib"); },
    scarf(g, p) { const x = T[p.pat] || "garter", o = { cables: [33, 42, 58, 67] }; const fr = (a, y) => { if (!p.fr) return; g.save(); g.strokeStyle = dark(p.c, 0.18); g.lineWidth = 1.5; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(a + i * 2.4, y); g.lineTo(a + i * 2.4 + (i % 2 ? 0.8 : -0.8), y + 8); g.stroke(); } g.restore(); }; piece(g, "M55 34 L75 34 L77 72 L57 74 Z", p.c, x, o); fr(58.6, 74); piece(g, "M24 26 Q50 12 76 26 Q82 40 66 46 Q50 52 34 46 Q18 40 24 26 Z", p.c, x, o); g.fillStyle = "rgba(255,253,246,1)"; g.fill(new Path2D("M34 28 Q50 20 66 28 Q66 34 50 35 Q34 34 34 28 Z")); piece(g, "M27 38 L48 44 L47 84 L26 84 Z", p.c, x, o); fr(28, 84); },
    cowl(g, p) { const x = p.pat ? T[p.pat] : /넥워머/.test(p.n) && /멍석/.test(p.n) ? "seed" : /가로/.test(p.n) ? "ribh" : /구멍/.test(p.n) ? "lace" : "rib"; piece(g, "M18 34 Q50 14 82 34 L84 70 Q50 94 16 70 Z", p.c, x); g.fillStyle = dark(p.c, 0.32); g.fill(new Path2D("M20 35 Q50 18 80 35 Q50 52 20 35 Z")); seam(g, "M18 35 Q50 56 82 35", p.c, 1.4); },
    blanket(g, p) { if (p.granny) { piece(g, "M14 14 L86 14 L86 86 L14 86 Z", p.c, "granny", { cell: 18, gx: 14, gy: 14 }); return; } const x = T[p.pat] || "garter"; piece(g, "M14 16 L86 16 L86 86 L14 86 Z", p.c, x); piece(g, "M54 86 L86 54 L86 60 Q84 80 60 86 Z", mixHex(p.c, "ffffff", 0.45), "none"); g.save(); g.strokeStyle = "#fffdf6"; g.lineWidth = 1.6; g.setLineDash([3, 2.4]); g.strokeRect(18, 20, 64, 62); g.restore(); },
    sock(g, p) { const y = p.short ? 44 : 14, tex = p.rib ? "rib" : "st"; const one = (dx, dy, k) => { g.save(); g.translate(dx, dy); if (k) g.globalAlpha = 1; piece(g, `M34 ${y} L56 ${y} L56 54 Q58 62 72 67 Q86 72 82 82 Q78 89 60 87 L42 84 Q32 80 34 66 Z`, p.c, tex); piece(g, "M69 66 Q86 72 82 82 Q79 88.6 65 87.4 Q63 75 69 66 Z", p.toe || p.c, "st"); piece(g, "M34 62 Q44 66 47 76 L44 84.4 Q32 80 34 66 Z", p.toe || p.c, "st"); piece(g, `M32.6 ${y - 4} L57.4 ${y - 4} L57 ${y + 9} L33 ${y + 9} Z`, p.toe && !p.rib ? p.toe : p.c, "rib"); g.restore(); }; one(10, -5, 1); one(-8, 3); },
    mitten(g, p) { const one = () => { piece(g, "M24 62 L24 34 Q26 16 38 16 Q50 16 50 36 L50 44 Q56 34 61 38 Q65 42 58 54 L50 66 Z", p.c, "st"); piece(g, "M23 60 L51 60 L50 80 L24 80 Z", p.c, "rib"); }; g.save(); g.translate(-10, 4); one(); g.restore(); g.save(); g.translate(108, 0); g.scale(-1, 1); one(); g.restore(); },
    fingerless(g, p) { const one = () => { piece(g, "M26 74 L25 34 L51 34 L51 46 Q57 41 60 47 L52 60 L50 74 Z", p.c, "st"); piece(g, "M24 28 L52 28 L52 36 L24 36 Z", p.c, "rib"); piece(g, "M24.6 70 L51 70 L50 84 L26 84 Z", p.c, "rib"); }; g.save(); g.translate(-10, 0); one(); g.restore(); g.save(); g.translate(108, 0); g.scale(-1, 1); one(); g.restore(); },
    leg(g, p) { for (const x of [18, 52]) { piece(g, `M${x} 16 L${x + 30} 16 L${x + 27} 84 L${x + 3} 84 Z`, p.c, "rib", /줄무늬/.test(p.n) ? { stripes: "ffffff", from: 28, gap: 11, th: 5 } : {}); piece(g, `M${x - 1} 13 L${x + 31} 13 L${x + 30} 24 L${x} 24 Z`, p.c, "rib"); } },
    wrist(g, p) { for (const x of [18, 52]) { piece(g, `M${x + 2} 24 L${x + 28} 24 L${x + 30} 78 L${x} 78 Z`, p.c, "rib"); piece(g, `M${x + 19} 38 Q${x + 25} 34 ${x + 26} 42 L${x + 24} 50 Q${x + 18} 48 ${x + 19} 38 Z`, mixHex(p.c, "1f2a3a", 0.3), "none"); } },
    babymitt(g, p) { for (const x of [14, 53]) { piece(g, `M${x + 1} 60 L${x + 1} 40 Q${x + 2} 20 ${x + 16.5} 20 Q${x + 31} 20 ${x + 32} 40 L${x + 32} 60 Z`, p.c, "st"); piece(g, `M${x} 58 L${x + 33} 58 L${x + 31} 78 L${x + 2} 78 Z`, p.c, "rib"); g.save(); g.strokeStyle = "#f0a9b8"; g.lineWidth = 1.8; g.stroke(new Path2D(`M${x + 1} 62 L${x + 32} 62 M${x + 16} 62 Q${x + 8} 66 ${x + 10} 74 M${x + 16} 62 Q${x + 24} 66 ${x + 22} 74`)); g.restore(); } },
    bootee(g, p) { const one = () => { piece(g, "M18 46 L42 46 L44 58 Q62 56 66 70 Q67 80 56 80 L22 80 Q14 78 16 62 Z", p.c, "garter"); piece(g, "M16 32 L44 32 L43 48 L17 48 Z", p.c, "rib"); g.save(); g.strokeStyle = "#dd7a94"; g.lineWidth = 1.6; g.stroke(new Path2D("M17 50 L43 50 M40 50 Q48 46 47 52 Q46 56 40 50 Q36 58 42 60")); g.restore(); }; g.save(); g.translate(26, -10); one(); g.restore(); g.save(); g.translate(-4, 8); one(); g.restore(); },
    bib(g, p) { g.save(); g.strokeStyle = dark(p.c, 0.2); g.lineWidth = 3; g.stroke(new Path2D("M32 30 Q24 12 40 10 M68 30 Q76 12 60 10")); g.restore(); piece(g, "M30 26 Q36 28 38 36 Q50 50 62 36 Q64 28 70 26 Q80 40 80 62 Q76 88 50 88 Q24 88 20 62 Q20 40 30 26 Z", p.c, "garter"); heart(g, 50, 66, 9, "ffffff"); },
    cushion(g, p) { piece(g, "M16 18 Q50 26 84 18 Q76 50 84 84 Q50 76 16 84 Q24 50 16 18 Z", p.c, "seed"); seam(g, "M20 52 Q50 56 80 52", p.c, 1.4); for (const x of [34, 50, 66]) dot(g, x, 56.5, 2.4, "fbf3dc", 1); },
    bottle(g, p) { piece(g, "M42 26 L58 26 L58 32 Q78 34 78 50 L78 80 Q78 90 68 90 L32 90 Q22 90 22 80 L22 50 Q22 34 42 32 Z", p.c, "cable", { cables: [38, 50, 62] }); piece(g, "M40 10 L60 10 L58 30 L42 30 Z", p.c, "rib"); g.save(); g.strokeStyle = "#fbf3dc"; g.lineWidth = 2; g.stroke(new Path2D("M41 29 L59 29 M56 29 Q64 24 66 31 Q64 36 56 29 Q60 38 66 40")); g.restore(); },
    bag(g, p) { g.save(); g.strokeStyle = dark(p.c, 0.28); g.lineWidth = 4; g.stroke(new Path2D("M32 42 Q32 12 50 12 Q68 12 68 42")); g.restore(); piece(g, "M18 40 L82 40 Q90 86 78 88 L22 88 Q10 86 18 40 Z", p.c, "garter"); piece(g, "M17.6 38 L82.4 38 L83 46 L17 46 Z", p.c, "rib"); },
    net(g, p) { g.save(); g.strokeStyle = dark(p.c, 0.28); g.lineWidth = 4; g.stroke(new Path2D("M34 34 Q34 8 50 8 Q66 8 66 34")); g.restore(); piece(g, "M24 36 L76 36 Q92 70 76 86 Q50 96 24 86 Q8 70 24 36 Z", mixHex(p.c, "ffffff", 0.6), "net"); piece(g, "M23.6 32 L76.4 32 L77 40 L23 40 Z", p.c, "cro"); },
    cup(g, p) { g.save(); g.strokeStyle = "#e6d3b3"; g.lineWidth = 5; g.stroke(new Path2D("M70 36 Q90 36 86 54 Q82 68 68 66")); g.restore(); piece(g, "M24 22 L74 22 L70 86 L28 86 Z", "fffdf6", "none"); piece(g, "M25 34 L73 34 L70.6 74 L27.4 74 Z", p.c, "rib"); dot(g, 66, 54, 2.2, "fbf3dc", 1); },
    dog(g, p) { piece(g, "M22 34 Q50 24 80 34 Q86 52 78 66 Q50 74 26 66 Q18 50 22 34 Z", p.c, "st"); piece(g, "M14 24 L28 30 L28 58 L16 52 Q10 38 14 24 Z", p.c, "rib"); piece(g, "M76 33 L84 36 Q88 52 82 64 L74 67 Q82 50 76 33 Z", p.c, "rib"); piece(g, "M32 62 L44 66 L43 82 L33 81 Z", p.c, "rib"); piece(g, "M48 67 L58 67 L58 82 L49 82 Z", p.c, "rib"); heart(g, 56, 48, 8, "fbf3dc"); },
    bucket(g, p) { piece(g, "M32 26 Q50 18 68 26 L74 58 L26 58 Z", p.c, "cro"); piece(g, "M26 56 Q50 62 74 56 Q88 70 92 76 Q50 92 8 76 Q12 70 26 56 Z", p.c, "cro"); seam(g, "M26 57 Q50 63 74 57", p.c, 1.6); },
    coaster(g, p) { for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; const q = new Path2D(); q.ellipse(50 + Math.cos(a) * 26, 50 + Math.sin(a) * 26, 14, 11, a, 0, TAU); piece(g, q, p.c, "cro"); } const q = new Path2D(); q.arc(50, 50, 20, 0, TAU); piece(g, q, "ffffff", "cro"); dot(g, 50, 50, 9, "ef9a52", 1); },
    cloth(g, p) { piece(g, "M18 20 L82 20 L82 84 L18 84 Z", p.c === "ffffff" ? "fbf6ea" : p.c, "garter"); g.save(); g.strokeStyle = "#a8c6e7"; g.lineWidth = 2; g.strokeRect(23, 25, 54, 54); g.stroke(new Path2D("M18 20 Q8 10 14 8 Q22 8 18 20")); g.restore(); },
  };
  for (const k of ["sweater", "cardigan", "tee", "crop", "turtle", "vest", "dress"]) G[k] = top;
  function mixHex(h, to, k) { const a = rgb(h), b = rgb(to); return a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); }
  function heart(g, x, y, r, c) { g.save(); g.fillStyle = `#${c}`; g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r * 0.9); g.fill(); g.restore(); }

  /* ---------- 동그라미 · 네모 · 공 수세미 ---------- */
  function ears(g, e, R) {
    const [t, c] = e, both = (f) => { for (const s of [1, -1]) { g.save(); g.translate(50, 54); g.scale(s, 1); f(); g.restore(); } };
    const P = (d, col, tex = "cro") => piece(g, d, col, tex);
    const inner = mixHex(c, lum(c) > 130 ? "f0a9b8" : "fbf3dc", 0.55);
    both(() => {
      if (t === "round" || t === "big" || t === "sidebig") { const r = t === "round" ? R * 0.34 : R * 0.44, a = t === "sidebig" ? [R * 1.02, -R * 0.1] : [R * 0.74, -R * (t === "big" ? 0.74 : 0.78)]; const q = new Path2D(); q.arc(a[0], a[1], r, 0, TAU); P(q, c); const i = new Path2D(); i.arc(a[0], a[1], r * 0.55, 0, TAU); g.fillStyle = `#${inner}`; g.fill(i); }
      else if (t === "tri") { P(`M${R * 0.12} ${-R * 0.86} L${R * 0.86} ${-R * 1.32} L${R * 0.94} ${-R * 0.36} Z`, c); g.fillStyle = `#${inner}`; g.fill(new Path2D(`M${R * 0.42} ${-R * 0.88} L${R * 0.75} ${-R * 1.08} L${R * 0.8} ${-R * 0.62} Z`)); }
      else if (t === "long") { g.save(); g.translate(R * 0.4, -R * 1.18); g.rotate(0.14); const q = new Path2D(); q.ellipse(0, 0, R * 0.23, R * 0.56, 0, 0, TAU); P(q, c); g.fillStyle = `#${inner}`; g.beginPath(); g.ellipse(0, R * 0.04, R * 0.11, R * 0.38, 0, 0, TAU); g.fill(); g.restore(); }
      else if (t === "drop") P(`M${R * 0.5} ${-R * 0.92} Q${R * 1.2} ${-R * 1.02} ${R * 1.24} ${-R * 0.1} Q${R * 1.2} ${R * 0.36} ${R * 0.94} ${R * 0.2} Q${R * 0.98} ${-R * 0.5} ${R * 0.5} ${-R * 0.92} Z`, c);
      else if (t === "side") P(`M${R * 0.82} ${-R * 0.56} Q${R * 1.44} ${-R * 0.62} ${R * 1.36} ${-R * 0.16} Q${R * 1.1} ${R * 0.1} ${R * 0.88} ${-R * 0.18} Z`, c);
      else if (t === "frog") { const q = new Path2D(); q.arc(R * 0.5, -R * 0.88, R * 0.3, 0, TAU); P(q, c); dot(g, R * 0.5, -R * 0.9, R * 0.18, "ffffff"); dot(g, R * 0.5, -R * 0.88, R * 0.1, "33343a"); }
      else if (t === "antler") { g.strokeStyle = `#${c}`; g.lineWidth = 3.4; g.lineCap = "round"; g.stroke(new Path2D(`M${R * 0.4} ${-R * 0.86} Q${R * 0.56} ${-R * 1.2} ${R * 0.9} ${-R * 1.36} M${R * 0.52} ${-R * 1.12} L${R * 0.36} ${-R * 1.38} M${R * 0.7} ${-R * 1.26} L${R * 0.98} ${-R * 1.06}`)); }
    });
  }
  function face(g, f, R) {
    const blob = (x, y, rx, ry, c) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = `#${c}`; g.fill(); };
    const ln = (d, c, w = 1.4) => { g.strokeStyle = `#${c}`; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(new Path2D(d)); };
    g.save(); g.translate(50, 54);
    const u = R / 10, ink = "33343a", ex = 3.4 * u, ey = -1.2 * u;
    if (f.spot) blob(-4.6 * u, -3.8 * u, 3.6 * u, 3.2 * u, f.spot);
    if (f.mask) { blob(-3 * u, -1.4 * u, 4 * u, 4.2 * u, f.mask); blob(3 * u, -1.4 * u, 4 * u, 4.2 * u, f.mask); blob(0, 3.6 * u, 5.8 * u, 4 * u, f.mask); }
    if (f.jowl) { blob(-4.4 * u, 4 * u, 4 * u, 3.6 * u, f.jowl); blob(4.4 * u, 4 * u, 4 * u, 3.6 * u, f.jowl); }
    if (f.patch) for (const s of [1, -1]) { g.save(); g.translate(s * ex, ey); g.rotate(s * 0.5); blob(0, 0, 2.1 * u, 2.7 * u, f.patch); g.restore(); }
    if (f.goggles) for (const s of [1, -1]) blob(s * ex, ey, 2.9 * u, 2.9 * u, f.goggles);
    if (f.snout) blob(0, 3.6 * u, (f.snoutr ? 6.4 : 3.8) * u, (f.snoutr ? 4 : 3) * u, f.snout);
    if (f.beard) { blob(0, 5.4 * u, 7.4 * u, 4.6 * u, f.beard); for (let i = -3; i <= 3; i++) blob(i * 2 * u, (8.6 - Math.abs(i) * 0.6) * u, 1.6 * u, 1.6 * u, f.beard); }
    if (f.jack) { g.fillStyle = `#${ink}`; g.fill(new Path2D(`M${-5.4 * u} ${-1 * u} L${-3.4 * u} ${-4.4 * u} L${-1.4 * u} ${-1 * u} Z M${1.4 * u} ${-1 * u} L${3.4 * u} ${-4.4 * u} L${5.4 * u} ${-1 * u} Z M${-0.9 * u} ${2 * u} L0 ${0.4 * u} L${0.9 * u} ${2 * u} Z M${-6 * u} ${3 * u} Q0 ${10 * u} ${6 * u} ${3 * u} L${3 * u} ${4.6 * u} L${1.8 * u} ${3.4 * u} L${0.4 * u} ${5.4 * u} L${-1.2 * u} ${3.6 * u} L${-2.8 * u} ${5 * u} Z`)); }
    else if (!f.noeye) for (const s of [1, -1]) { if (f.eye) { blob(s * ex, ey, 1.5 * u, 1.3 * u, f.eye); blob(s * ex, ey, 0.55 * u, 1.2 * u, ink); } else { blob(s * ex, ey, 0.95 * u, 1.1 * u, ink); blob(s * ex + 0.3 * u, ey - 0.4 * u, 0.3 * u, 0.3 * u, "ffffff"); } }
    const ny = 2.4 * u;
    if (f.nostril) for (const s of [1, -1]) blob(s * 1.4 * u, 3.4 * u, 0.6 * u, 0.9 * u, ink);
    else if (f.beak) { g.fillStyle = `#${f.beak}`; g.fill(new Path2D(`M${-1.8 * u} ${1.2 * u} L${1.8 * u} ${1.2 * u} L0 ${4 * u} Z`)); }
    else if (f.longnose) blob(0, 2 * u, 1.7 * u, 2.9 * u, ink);
    else if (f.rednose) blob(0, ny, 2.1 * u, 1.9 * u, f.rednose);
    else if (f.carrot) { g.fillStyle = `#${f.carrot}`; g.fill(new Path2D(`M${-0.4 * u} ${0.6 * u} L${6 * u} ${2.4 * u} L${-0.4 * u} ${3 * u} Z`)); }
    else if (!f.noeye && !f.jack && !f.dots && !(f.smile && f.cheek)) { blob(0, ny, 1.25 * u, 0.95 * u, f.nose || ink); if (!f.beard) ln(`M0 ${ny + 0.8 * u} L0 ${ny + 1.8 * u} M${-1.7 * u} ${ny + 2 * u} Q${-0.8 * u} ${ny + 3.1 * u} 0 ${ny + 1.8 * u} Q${0.8 * u} ${ny + 3.1 * u} ${1.7 * u} ${ny + 2 * u}`, lum("33343a") && f.eye ? "f0a9b8" : ink, 1); }
    if (f.tongue) blob(0, ny + 3.6 * u, 0.9 * u, 1.3 * u, f.tongue);
    if (f.smile) ln(`M${-3.6 * u} ${3.6 * u} Q0 ${7.4 * u} ${3.6 * u} ${3.6 * u}`, ink, 1.4);
    if (f.dots) for (let i = -2; i <= 2; i++) blob(i * 1.7 * u, (6 - Math.abs(i) * 0.7) * u, 0.55 * u, 0.55 * u, ink);
    if (f.cheek) for (const s of [1, -1]) blob(s * 5.6 * u, 2.4 * u, 1.5 * u, 1.1 * u, f.cheek);
    if (f.whisk) { const c = f.whisk === 2 ? "ffffff" : "33343a"; for (const s of [1, -1]) ln(`M${s * 5 * u} ${2 * u} L${s * 9 * u} ${1.2 * u} M${s * 5 * u} ${3.3 * u} L${s * 9 * u} ${3.7 * u}`, c, 0.8); }
    if (f.brow) ln(`M0 ${-8.6 * u} L0 ${-5.6 * u} M${-2 * u} ${-8 * u} L${-1.6 * u} ${-5.8 * u} M${2 * u} ${-8 * u} L${1.6 * u} ${-5.8 * u}`, f.brow, 1.8);
    if (f.tuft) ln(`M0 ${-9.4 * u} L0 ${-13 * u} M0 ${-9.4 * u} L${-2.4 * u} ${-12.4 * u} M0 ${-9.4 * u} L${2.4 * u} ${-12.4 * u}`, mixHex(f.tuft, "9c6b45", 0.3), 2);
    g.restore();
  }
  function disc(g, p) {
    const n = p.rings.length, up = p.ear && ["long", "tri", "antler"].includes(p.ear[0]), R = p.face || p.ear ? (up ? 31 : 33) : p.edge && !p.face ? 33 : 40, k = R / (n + (p.join ? 0.6 : 0));
    g.save();
    if (p.ear || p.face) { g.translate(0, up ? 5 : 1); } else g.translate(0, -4);
    if (p.edge) for (let i = 0; i < p.edge.p; i++) { const a = (i * TAU) / p.edge.p - Math.PI / 2, w = Math.min(13, (Math.PI * R) / p.edge.p + 1.5), q = new Path2D(); q.ellipse(50 + Math.cos(a) * (R + 2), 54 + Math.sin(a) * (R + 2), Math.max(8, w * 0.95), w, a, 0, TAU); piece(g, q, p.edge.c, "cro"); }
    if (p.ear) ears(g, p.ear, R);
    if (p.stem) piece(g, `M46 ${54 - R + 2} L45 ${54 - R - 8} L53 ${54 - R - 9} L54 ${54 - R + 2} Z`, p.stem, "cro");
    if (p.join) dot(g, 50, 54, R, p.join);
    for (let i = n - 1; i >= 0; i--) dot(g, 50, 54, k * (i + 1), p.rings[i][0]);
    // 단마다 코 결
    g.save(); g.lineWidth = 0.55;
    for (let i = 0; i < n; i++) { const c = p.rings[i][0], m = Math.min(p.rings[i][1], 72), r = k * (i + 0.5); g.strokeStyle = dark(c, 0.5); g.globalAlpha = 0.22; g.beginPath(); for (let j = 0; j < m; j++) { const a = (j * TAU) / m, cs = Math.cos(a), sn = Math.sin(a); g.moveTo(50 + cs * (r - k * 0.36), 54 + sn * (r - k * 0.36)); g.lineTo(50 + cs * (r + k * 0.36), 54 + sn * (r + k * 0.36)); } g.moveTo(50 + k * (i + 1), 54); g.arc(50, 54, k * (i + 1), 0, TAU); g.stroke(); }
    g.restore();
    g.beginPath(); g.arc(50, 54, R, 0, TAU); g.strokeStyle = dark(p.join || p.rings[n - 1][0], 0.3); g.lineWidth = 1.1; g.stroke();
    const at = (a, r) => [50 + Math.cos(a) * R * r, 54 + Math.sin(a) * R * r];
    if (p.spokes) { g.save(); g.strokeStyle = `#${p.spokes.c}`; g.lineWidth = 1.8; g.lineCap = "round"; for (let i = 0; i < p.spokes.n; i++) { const a = (i * TAU) / p.spokes.n; g.beginPath(); g.moveTo(...at(a, 0.12)); g.lineTo(...at(a, p.spokes.r)); g.stroke(); } g.restore(); }
    if (p.seeds) for (let i = 0; i < p.seeds.n; i++) { const a = (i * TAU) / p.seeds.n + (p.seeds.big ? 0.2 : 0), r = p.seeds.r * (p.seeds.big && i % 3 === 0 ? 0.45 + (p.seeds.r > 0.65 ? 0.55 : 0) : 1), [x, y] = at(a, r); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, p.seeds.big ? 2.6 : 1.9, p.seeds.big ? 2.6 : 1, 0, 0, TAU); g.fillStyle = `#${p.seeds.c}`; g.fill(); g.restore(); }
    if (p.sprinkle) for (let i = 0; i < 16; i++) { const a = i * 2.4, [x, y] = at(a, 0.45 + (i % 4) * 0.1); g.save(); g.translate(x, y); g.rotate(i * 1.3); g.strokeStyle = `#${p.sprinkle[i % p.sprinkle.length]}`; g.lineWidth = 1.7; g.lineCap = "round"; g.beginPath(); g.moveTo(-1.6, 0); g.lineTo(1.6, 0); g.stroke(); g.restore(); }
    if (p.pep) for (const [a, r] of [[0.4, 0.5], [1.7, 0.56], [3, 0.5], [4.2, 0.56], [5.4, 0.54], [0, 0]]) { const [x, y] = at(a, r); dot(g, x, y, 5, p.pep, 1); }
    if (p.butter) { g.save(); g.translate(50, 54); g.rotate(0.2); piece(g, "M-8 -7 L8 -7 L8 7 L-8 7 Z", p.butter, "none"); g.restore(); }
    if (p.craters) { for (const [a, r, q] of [[3.6, 0.6, 4], [0.6, 0.62, 5], [5.2, 0.55, 3]]) { const [x, y] = at(a, r); dot(g, x, y, q, p.craters); } g.fillStyle = "#fffdf6"; const q = new Path2D("M42 66 Q38 54 47 50 Q42 36 46 36 Q49 38 50 48 Q53 38 56 38 Q58 42 53 51 Q60 55 58 66 Z"); g.fill(q); }
    if (p.flake) { g.save(); g.translate(50, 54); g.strokeStyle = `#${p.flake}`; g.lineWidth = 2; g.lineCap = "round"; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R * 0.78); g.moveTo(-5, -R * 0.62); g.lineTo(0, -R * 0.46); g.lineTo(5, -R * 0.62); g.stroke(); } g.restore(); }
    if (p.face) face(g, p.face, R);
    g.restore();
  }
  function poly(g, p) {
    const n = p.rings.length, s = p.sides, path = (r) => { const q = new Path2D(); for (let i = 0; i < s; i++) { const a = (i * TAU) / s + (s === 4 ? Math.PI / 4 : Math.PI / 6); q[i ? "lineTo" : "moveTo"](50 + Math.cos(a) * r, 52 + Math.sin(a) * r); } q.closePath(); return q; };
    const R = s === 4 ? 54 : 43, cols = p.rings.concat(p.join ? [[p.join]] : []), k = R / cols.length;
    for (let i = cols.length - 1; i >= 0; i--) piece(g, path(k * (i + 1)), cols[i][0], "cro", { lw: 0.8 });
  }
  function ball(g, p) {
    const q = new Path2D(); q.arc(50, 54, 36, 0, TAU); piece(g, q, p.c, "cro");
    if (/호박/.test(p.n)) seam(g, "M50 18 Q30 54 50 90 M50 18 Q70 54 50 90 M50 18 Q8 54 50 90 M50 18 Q92 54 50 90", p.c, 1.6);
    g.save(); g.globalAlpha = 0.28; g.fillStyle = "#fff"; g.beginPath(); g.ellipse(36, 38, 9, 6, -0.7, 0, TAU); g.fill(); g.restore();
    if (p.leaf) { piece(g, "M50 20 Q58 6 72 12 Q66 24 50 20 Z", p.leaf, "cro"); piece(g, "M50 20 Q42 8 30 14 Q36 25 50 20 Z", p.leaf, "cro"); }
  }

  /* ---------- 칸 그림 ---------- */
  function chart(g, x, X, Y, S) {
    const c = x.chart, h = c.g.length, w = c.g[0].length, q = Math.max(0.5, Math.min(S / w, S / h)), px = q > 3 ? Math.floor(q * 2) / 2 : q, ox = X + (S - w * px) / 2, oy = Y + (S - h * px) / 2;
    if (!x.voidBlank) { g.fillStyle = `#${c.zero || "fffaf0"}`; g.fillRect(ox, oy, w * px, h * px); }
    c.g.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i]) { let e = i; while (e + 1 < w && r[e + 1] === r[i]) e++; g.fillStyle = `#${c.pal[r[i] - 1]}`; g.fillRect(ox + i * px, oy + j * px, (e - i + 1) * px + 0.35, px + 0.35); i = e; } });
  }
  function draw(g, x, X, Y, S) {
    if (x.chart) return chart(g, x, X, Y, S);
    const p = { ...x.pic, n: x.n };
    g.save(); g.translate(X, Y); g.scale(S / 100, S / 100);
    if (p.k === "disc") disc(g, p); else if (p.k === "poly") poly(g, p); else if (p.k === "ball") ball(g, p); else (G[p.t] || G.cloth)(g, p);
    g.restore();
  }
  JJ.knitAiArt = { draw, kinds: G };
})();
