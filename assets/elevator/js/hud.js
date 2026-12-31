/** 심야 승강기 — 게임 중 표시(화면팀 8). 태운 주민은 문 위에 얼굴로 띄우지 않고 버튼 판 안에서 보여 줌
 *  위 작은 창의 사람 모양 등 + 버튼 판 아래 승객 화면(콜린스 선택 2026-12-31). 문 위에 얼굴을 다시 띄우지 말 것. 가로는 자리가 없어 등만 */
window.EV = window.EV || {};
EV.hud = (() => {
  const $ = (s) => document.querySelector(s), AMBER = "#ffbe55", RED = "#ff5a40", OFF = "#2b2618";
  const MAN = { 7: ["..###..", "..###..", "..###..", ".#####.", "#######", "#######", "#.###.#", "..###..", "..#.#..", "..#.#.."], s5: [".###.", ".###.", ".....", "#####", "#####"], s4: [".##.", ".##.", "....", "####", "####"], s3: [".#.", ".#.", "...", "###", "###"], 4: [".##.", ".##.", "####", "####", "####", "#..#", "#..#"] };
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.style.width = `calc(var(--dx) * ${w})`; c.style.height = `calc(var(--dot) * ${h})`; return [c, c.getContext("2d")]; };
  /** 사람 모양 등. 태움 = 켜짐, 두고 옴 = 붉은 테두리만, 아직 = 꺼짐. 괴물을 여러 번 태울 수 있을 때만(max > 1) 아래에 횟수 줄. 사람이 많으면 모양을 줄이고, 두 줄로 */
  function lamps(g, max, total = 5) {
    const w = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--count-w")) || 46, bars = max > 1 ? 3 : 0;
    const fit = [[7, 1], [4, 1], [5, 2], [4, 2]].find(([n, r]) => (r > 1 || total < 6) && Math.ceil(total / r) * (n + 1) - 1 <= w - 2) || (Math.ceil(total / 2) * 4 - 1 <= w - 2 ? [3, 2] : [3, 3]), [n, rows] = fit, per = Math.ceil(total / rows), M = MAN[rows > 1 ? "s" + n : n], H = M.length, gap = Math.max(1, Math.min(3, Math.floor((w - 2 - n * per) / Math.max(1, per - 1)))), [c, k] = cv(per * (n + gap) - gap, rows * (H + 2) - 2 + bars);
    for (let i = 0; i < total; i++) { const x = (i % per) * (n + gap), y = Math.floor(i / per) * (H + 2), on = i < g.aboard.length, no = !on && i >= total - g.left.length, at = (a, b) => (M[b] || "")[a] === "#";
      M.forEach((r, b) => [...r].forEach((v, a) => { if (v !== "#") return; const edge = !at(a - 1, b) || !at(a + 1, b) || !at(a, b - 1) || !at(a, b + 1); k.fillStyle = on ? (b < 2 ? "#ffdc96" : AMBER) : no ? (edge ? "#8e2f22" : "#1a0c09") : OFF; k.fillRect(x + a, y + b, 1, 1); })); }
    if (bars) { const s = Math.floor((c.width - (max - 1) * 2) / max); for (let i = 0; i < max; i++) { k.fillStyle = i < g.miss ? RED : "#241712"; k.fillRect(i * (s + 2), c.height - 1, s, 1); } }
    c.setAttribute("aria-label", `태운 주민 ${g.aboard.length}명${g.left.length ? `, 두고 온 주민 ${g.left.length}명` : ""}`); return c;
  }
  const pic = {}, load = (n) => pic[n] || (pic[n] = new Promise((ok) => { const i = new Image(); i.onload = () => { const [c, k] = cv(i.width, i.height); k.drawImage(i, 0, 0); const d = k.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = 0, t = c.height, e = 0; for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 120) { a = Math.min(a, x); b = Math.max(b, x); t = Math.min(t, y); e = Math.max(e, y); } ok([c, a, t, b - a, e - t]); }; i.onerror = () => ok(null); i.src = `img/who/${n}.webp`; }));
  /** 승객 화면: 승강기 안을 비추는 흑백(초록) CCTV. 태운 순서대로 서 있음 */
  async function cctv(g) {
    const box = $("#cctv"), st = getComputedStyle(document.documentElement), w = Math.round(parseFloat(st.getPropertyValue("--mon-w"))), h = Math.round(parseFloat(st.getPropertyValue("--mon-h"))); box.hidden = !w; if (box.hidden) return;
    const list = g.aboard.slice(), im = await Promise.all(list.map(load)), back = EV.curse.lv ? await Promise.all(g.left.map(load)) : [], [c, k] = cv(w, h), F = h - 7;
    k.fillStyle = "#1c1c1c"; k.fillRect(0, 0, w, h); k.fillStyle = "#303030"; k.fillRect(5, 4, w - 10, h); k.fillStyle = "#161616"; for (const x of [5, w >> 1, w - 6]) k.fillRect(x, 4, 1, h); k.fillStyle = "#3c3c3c"; k.fillRect(5, F - 12, w - 10, 1); const [lc, l] = cv(w, h);
    const tall = { granny: .84, doyun: .92, walker: .92 }, R = Math.min(3, Math.max(2, Math.ceil(list.length / 4))), order = list.map((_, i) => i).sort((a, b) => b % R - a % R || a - b);          // 많이 타면 세 줄로 겹쳐 섬
    back.forEach((q, i) => { if (!q) return; const H = Math.round((h - 7) * 1.4), W = Math.max(6, Math.round(q[3] / q[4] * H)), x = Math.round((i + .5) * (w - 10) / Math.max(3, back.length) + 5 - W / 2), y = 5 + i % 2 * 2; l.clearRect(0, 0, w, h); l.drawImage(q[0], q[1], q[2], q[3], q[4], x, y, W, H); l.globalCompositeOperation = "source-atop"; l.fillStyle = "#040404"; l.fillRect(0, 0, w, h); l.globalCompositeOperation = "source-over"; k.drawImage(lc, 0, 0); k.fillStyle = "#b8b8b8"; for (const e of [-1, 1]) k.fillRect(x + (W >> 1) + e * Math.max(1, Math.round(H * .025)), y + Math.round(H * .075), 1, 1); });          // 두고 온 사람: 맨 뒷줄에 검게 서서 이쪽을 봄(저주, js/curse.js)
    for (const i of order) { const q = im[i]; if (!q) continue; const H = Math.round((h - 7) * 1.62 * (1 - .1 * (i % R))), W = Math.max(6, Math.round(q[3] / q[4] * H)), x = Math.round((i + .5) * (w - 6) / Math.max(3, list.length) + 3 - W / 2) + (g.sick ? list[i] === g.sick ? Math.round(Math.random() * 4 - 2) : (i < list.indexOf(g.sick) ? -3 : 3) : 0), y = (list[i] === g.sick ? 3 + Math.round(Math.random() * 2) : 0) + h - Math.round((h - [10, 6, 2][i % R]) * (tall[list[i]] || 1)); l.clearRect(0, 0, w, h); l.imageSmoothingQuality = "high"; l.drawImage(q[0], q[1], q[2], q[3], q[4], x, y, W, H); const o = l.getImageData(0, 0, w, h), s = o.data; for (let j = 0; j < s.length; j += 4) for (let e = 0; e < 3; e++) s[j + e] = Math.min(255, 22 + s[j + e] * [1.45, 1.1, .8][i % R]); l.putImageData(o, 0, 0); k.drawImage(lc, 0, 0); }
    const p = k.getImageData(0, 0, w, h), d = p.data; for (let i = 0; i < d.length; i += 4) { const x = i / 4 % w, y = i / 4 / w | 0, e = 1 - .5 * Math.hypot((x / w - .5) * 1.5, (y / h - .5) * 1.3), v = Math.pow((d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1) / 255, .8) * e * (y % 2 ? .8 : 1.12) * 235; d[i] = v * .56; d[i + 1] = v; d[i + 2] = v * .8; d[i + 3] = 255; } k.putImageData(p, 0, 0);
    k.fillStyle = RED; k.fillRect(3, 3, 2, 2); box.replaceChildren(c); box.setAttribute("aria-label", "태운 주민: " + (list.map((h) => EV.EASY.people[h][0]).join(", ") || "없음"));
  }
  const draw = (g, max, total) => { $("#count").replaceChildren(lamps(g, max, total)); cctv(g); };
  return { draw, cctv };
})();
