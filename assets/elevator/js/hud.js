/** 심야 승강기 — 게임 중 표시(화면팀 8). 태운 주민은 문 위에 얼굴로 띄우지 않고 버튼 판 안에서 보여 줌
 *  kind: a 표시등(사람 모양 다섯 칸) · b 표시등 + 승객 화면(버튼 판 아래 작은 CCTV, 자리가 있을 때만) · c 내려갈 때 글 한 줄 */
window.EV = window.EV || {};
EV.hud = (() => {
  const $ = (s) => document.querySelector(s), kind = localStorage.getItem("ev.hud") || "a", AMBER = "#ffbe55", RED = "#ff5a40", OFF = "#2b2618";
  const MAN = { 7: ["..###..", "..###..", "..###..", ".#####.", "#######", "#######", "#.###.#", "..###..", "..#.#..", "..#.#.."], 4: [".##.", ".##.", "####", "####", "####", "#..#", "#..#"] };
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.style.width = `calc(var(--dx) * ${w})`; c.style.height = `calc(var(--dot) * ${h})`; return [c, c.getContext("2d")]; };
  /** 사람 모양 등. 태움 = 켜짐, 두고 옴 = 붉은 테두리만, 아직 = 꺼짐. 아래 세 칸은 괴물을 태운 횟수(miss) */
  function lamps(g, max, total = 5) {
    const w = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--count-w")) || 46, n = w >= 7 * total + 4 ? 7 : 4, M = MAN[n], H = M.length, gap = n === 7 ? Math.min(3, Math.floor((w - 2 - 7 * total) / (total - 1))) : 1, [c, k] = cv(total * (n + gap) - gap, H + 3);
    for (let i = 0; i < total; i++) { const x = i * (n + gap), on = i < g.aboard.length, no = !on && i >= total - g.left.length, at = (a, b) => (M[b] || "")[a] === "#";
      M.forEach((r, b) => [...r].forEach((v, a) => { if (v !== "#") return; const edge = !at(a - 1, b) || !at(a + 1, b) || !at(a, b - 1) || !at(a, b + 1); k.fillStyle = on ? (b < 2 ? "#ffdc96" : AMBER) : no ? (edge ? "#8e2f22" : "#1a0c09") : OFF; k.fillRect(x + a, b, 1, 1); })); }
    const s = Math.floor((c.width - (max - 1) * 2) / max); for (let i = 0; i < max; i++) { k.fillStyle = i < g.miss ? RED : "#241712"; k.fillRect(i * (s + 2), H + 2, s, 1); }
    c.setAttribute("aria-label", `태운 주민 ${g.aboard.length}명${g.left.length ? `, 두고 온 주민 ${g.left.length}명` : ""}`); return c;
  }
  const pic = {}, load = (n) => pic[n] || (pic[n] = new Promise((ok) => { const i = new Image(); i.onload = () => { const [c, k] = cv(i.width, i.height); k.drawImage(i, 0, 0); const d = k.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = 0, t = c.height, e = 0; for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 120) { a = Math.min(a, x); b = Math.max(b, x); t = Math.min(t, y); e = Math.max(e, y); } ok([c, a, t, b - a, e - t]); }; i.onerror = () => ok(null); i.src = `img/who/${n}.webp`; }));
  /** 승객 화면: 승강기 안을 비추는 흑백(초록) CCTV. 태운 순서대로 서 있음 */
  async function cctv(g) {
    const box = $("#cctv"), st = getComputedStyle(document.documentElement), w = Math.round(parseFloat(st.getPropertyValue("--mon-w"))), h = Math.round(parseFloat(st.getPropertyValue("--mon-h"))); box.hidden = kind !== "b" || !w; if (box.hidden) return;
    const list = g.aboard.slice(), im = await Promise.all(list.map(load)), [c, k] = cv(w, h), F = h - 7;
    k.fillStyle = "#1c1c1c"; k.fillRect(0, 0, w, h); k.fillStyle = "#303030"; k.fillRect(5, 4, w - 10, h); k.fillStyle = "#161616"; for (const x of [5, w >> 1, w - 6]) k.fillRect(x, 4, 1, h); k.fillStyle = "#3c3c3c"; k.fillRect(5, F - 12, w - 10, 1); const [lc, l] = cv(w, h);
    const tall = { granny: .84, doyun: .92, walker: .92 }, order = list.map((_, i) => i).sort((a, b) => b % 2 - a % 2);
    for (const i of order) { const q = im[i]; if (!q) continue; const H = Math.round((h - 7) * 1.62 * (i % 2 ? .9 : 1)), W = Math.max(6, Math.round(q[3] / q[4] * H)), x = Math.round((i + .5) * (w - 6) / Math.max(3, list.length) + 3 - W / 2), y = h - Math.round((h - (i % 2 ? 6 : 10)) * (tall[list[i]] || 1)); l.clearRect(0, 0, w, h); l.imageSmoothingQuality = "high"; l.drawImage(q[0], q[1], q[2], q[3], q[4], x, y, W, H); const o = l.getImageData(0, 0, w, h), s = o.data; for (let j = 0; j < s.length; j += 4) for (let e = 0; e < 3; e++) s[j + e] = Math.min(255, 22 + s[j + e] * (i % 2 ? 1.15 : 1.45)); l.putImageData(o, 0, 0); k.drawImage(lc, 0, 0); }
    const p = k.getImageData(0, 0, w, h), d = p.data; for (let i = 0; i < d.length; i += 4) { const x = i / 4 % w, y = i / 4 / w | 0, e = 1 - .5 * Math.hypot((x / w - .5) * 1.5, (y / h - .5) * 1.3), v = Math.pow((d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1) / 255, .8) * e * (y % 2 ? .8 : 1.12) * 235; d[i] = v * .56; d[i + 1] = v; d[i + 2] = v * .8; d[i + 3] = 255; } k.putImageData(p, 0, 0);
    k.fillStyle = RED; k.fillRect(3, 3, 2, 2); box.replaceChildren(c); box.setAttribute("aria-label", "태운 주민: " + (list.map((h) => EV.EASY.people[h][0]).join(", ") || "없음"));
  }
  const draw = (g, max) => { const c = $("#count"); if (kind === "c") c.innerHTML = `<b>${g.aboard.length}</b>/5${"<i></i>".repeat(g.miss)}`; else c.replaceChildren(lamps(g, max)); cctv(g); };
  /** 내려가는 동안. c 만 글 한 줄, 나머지는 문에 아무것도 띄우지 않음 */
  const ride = (g) => { $("#riders").innerHTML = kind === "c" && g.aboard.length ? `<p><b>함께 내려가는 주민</b>${g.aboard.map((h) => EV.EASY.people[h][0]).join(" · ")}</p>` : ""; };
  return { kind, draw, ride };
})();
