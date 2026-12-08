// 칸 세기 선 자리 정밀도 시험 (2026-12-08, v3.34): 굵은 5 · 10칸 선 · 소수점 칸 크기 · 축소된 그림에서
// 찾은 칸 경계가 실제 경계와 몇 px 어긋나는지 — 사용법: node scripts/test-knit-grid-lines.js assets/js/knit-count.js
// (이 환경의 Playwright 필요, 사이트 배포와 무관). 통과 기준: 칸 수가 맞고 모든 선이 0.5px 이내.
const { chromium } = require('playwright');
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  await p.addScriptTag({ content: (process.env.DBG ? 'window.DBG=1;' : '') + 'window.JJ={esc:s=>s};' + src });
  const res = await p.evaluate(() => {
    const T = JJ.knitCount._test;
    // 실제 경계(가운데) 목록: 칸 너비 cell + 경계 선 두께(thin · 굵은 선은 every 칸마다 thick)
    const bounds = (n, cell, thin, thick, every, outer) => { const lw = (k) => (k === 0 || k === n) ? (outer ? thick : thin) : (every && k % every === 0 ? thick : thin); const B = [40]; for (let k = 0; k < n; k++) B.push(B[k] + lw(k) / 2 + cell + lw(k + 1) / 2); return { B, lw }; };
    function chart(o) {
      const { cell = 13.7, cols = 24, rows = 22, thin = 1.4, thick = 2.6, every = 10, outer = true, style = 'gap', block = 2, dash = true, scale = 4, fill = '#e2e2e2', line = '#9b9b9b', thinLine = '#c9c9c9', rect = 1, nums = false } = o;
      const X = bounds(cols, cell, thin, thick, every, outer), Y = bounds(rows, cell * rect, thin, thick, every, outer);
      const W = Math.ceil(X.B[cols] + 40), H = Math.ceil(Y.B[rows] + 40), S = scale;
      const hi = document.createElement('canvas'); hi.width = W * S; hi.height = H * S; const g = hi.getContext('2d');
      g.scale(S, S); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      // 선(굵은 선 · 바깥 테두리는 진한 띠, 가는 선은 style 에 따라 흰 틈 또는 옅은 선)
      const band = (horiz, B, lw, n, from, to) => { for (let k = 0; k <= n; k++) { const w = lw(k), isThick = w === thick && (k === 0 || k === n ? outer : true) && (every && k % every === 0 || k === 0 || k === n); const col = isThick ? line : (style === 'gap' ? '#ffffff' : thinLine); g.fillStyle = col; if (horiz) g.fillRect(from, B[k] - w / 2, to - from, w); else g.fillRect(B[k] - w / 2, from, w, to - from); } };
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x0 = X.B[c] + X.lw(c) / 2, x1 = X.B[c + 1] - X.lw(c + 1) / 2, y0 = Y.B[r] + Y.lw(r) / 2, y1 = Y.B[r + 1] - Y.lw(r + 1) / 2;
        const on = (Math.floor(r / block) + c) % 2 === 0; g.fillStyle = on ? fill : '#fff'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        if (dash && on) { g.fillStyle = '#9a9a9a'; g.fillRect(x0 + (x1 - x0) * 0.27, y0 + (y1 - y0) * 0.45, (x1 - x0) * 0.46, (y1 - y0) * 0.1); }
      }
      if (style !== 'none') { band(false, X.B, X.lw, cols, Y.B[0], Y.B[rows]); band(true, Y.B, Y.lw, rows, X.B[0], X.B[cols]); }
      if (nums) { g.fillStyle = '#777'; g.font = '9px sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; for (let r = 0; r < rows; r++) g.fillText(String(rows - r), 36, (Y.B[r] + Y.B[r + 1]) / 2); }
      const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(hi, 0, 0, W, H);
      const d = q.getImageData(0, 0, W, H).data, n = W * H, gray = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) gray[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
      return { img: { cv: c, w: W, h: H, data: d, gray }, box: [18, 18, W - 18, H - 18], xs: X.B, ys: Y.B, cols, rows };
    }
    const edge = (g, i, ax) => T.edge ? T.edge(g, i, ax) : (ax === 'x' ? g.x0 + i * (g.x1 - g.x0) / g.cols : g.y0 + i * (g.y1 - g.y0) / g.rows);
    const cases = {
      '캡처와 비슷: 흰 틈 + 10칸 굵은 선 · 13.7px': {},
      '흰 틈 + 5칸 굵은 선 · 바깥 테두리 없음': { every: 5, outer: false },
      '흰 틈 · 굵은 선 없음 · 9.3px': { cell: 9.3, every: 0, outer: false, cols: 30, rows: 26 },
      '옅은 선 + 10칸 굵은 선 · 21.4px': { style: 'line', thin: 1, cell: 21.4, cols: 22, rows: 18 },
      '옅은 선 + 굵은 3px · 1단 체크': { style: 'line', thin: 1, thick: 3, block: 1, cell: 17.2 },
      '선 없음(색만) · 12.6px': { style: 'none', thin: 0, thick: 0, every: 0, outer: false, dash: false, block: 1, cell: 12.6, fill: '#c9a3b8' },
      '큰 칸 38.5px · 굵은 선 · 기호': { cell: 38.5, cols: 14, rows: 12, thick: 3.4 },
      '직사각 칸(0.82) · 옅은 선': { style: 'line', thin: 1, rect: 0.82, cell: 16.3 },
      '단 번호 + 흰 틈 + 굵은 선': { nums: true },
      '작은 칸 7.8px · 흰 틈': { cell: 7.8, thin: 1, thick: 2, cols: 40, rows: 34 },
      '작은 칸 10.5px · 흰 틈 · 10칸 굵은 선': { cell: 10.5, thin: 1, thick: 2, cols: 36, rows: 30 },
      '사진처럼 흐린 도안(축소 6배)': { scale: 6, cell: 15.3, thin: 1.2, thick: 2.2 },
    };
    const out = []; let bad = 0;
    for (const [name, o] of Object.entries(cases)) {
      const ch = chart(o), r = T.detect(ch.img, ch.box), g = r.grid;
      let ex = 0, ey = 0;
      const okN = g.cols === ch.cols && g.rows === ch.rows;
      if (okN) { for (let i = 0; i <= g.cols; i++) ex = Math.max(ex, Math.abs(edge(g, i, 'x') - ch.xs[i])); for (let i = 0; i <= g.rows; i++) ey = Math.max(ey, Math.abs(edge(g, i, 'y') - ch.ys[i])); }
      const ok = okN && ex <= 0.5 && ey <= 0.5; if (!ok) bad++;
      if (window.DBG && okN && !ok) out.push('  x: ' + Array.from({length: g.cols + 1}, (_, i) => (edge(g, i, 'x') - ch.xs[i]).toFixed(2)).join(' ') + '\n  y: ' + Array.from({length: g.rows + 1}, (_, i) => (edge(g, i, 'y') - ch.ys[i]).toFixed(2)).join(' '));
      out.push(`${ok ? 'OK ' : 'BAD'} ${name}: ${g.cols}x${g.rows} (want ${ch.cols}x${ch.rows}) 가장 큰 어긋남 x ${ex.toFixed(2)}px · y ${ey.toFixed(2)}px`);
    }
    out.push(`${Object.keys(cases).length - bad}/${Object.keys(cases).length} 통과`);
    return out;
  });
  console.log(res.join('\n')); await b.close();
})();
