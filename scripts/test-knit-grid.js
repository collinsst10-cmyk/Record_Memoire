// 칸 세기 격자 찾기 시험 (2026-12-08, v3.33): 합성 도안 16종에서 detect 결과가 실제 칸과 맞는지 — 사용법: node scripts/test-knit-grid.js assets/js/knit-count.js (이 환경의 Playwright 필요, 사이트 배포와 무관)
const { chromium } = require('playwright');
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  await p.addScriptTag({ content: 'window.JJ={esc:s=>s};' + src });
  const res = await p.evaluate(() => {
    const out = [];
    // 그림: 칸 size, 여백, 색 블록(2단씩), 가운데 가로 줄 기호, 칸 경계는 옅은 흰 틈
    function chart({ cell=34, cols=14, rows=12, block=2, dash=true, gridLine=false, gap=2, rect=1, vdash=false, ox=false, grey='#e3e3e3', nums=false }) {
      const ch = Math.round(cell*rect), W = cols*cell+80, H = rows*ch+80, c = document.createElement('canvas'); c.width=W; c.height=H;
      const g = c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,W,H);
      for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
        const isG = (Math.floor(r/block)+k)%2===0; const x=40+k*cell, y=40+r*ch;
        g.fillStyle = isG ? grey : '#ffffff'; g.fillRect(x+gap/2,y+gap/2,cell-gap,ch-gap);
        if (dash && isG) { g.fillStyle='#a9a9a9'; if (vdash) g.fillRect(x+cell*0.45,y+ch*0.27,cell*0.1,ch*0.46); else g.fillRect(x+cell*0.27,y+ch*0.45,cell*0.46,ch*0.1); }
        if (ox && (r*7+k*3)%3===0) { g.fillStyle='#444'; g.font=(cell*0.6)+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText((r+k)%2?'O':'X', x+cell/2, y+ch/2); }
      }
      if (nums) { g.fillStyle='#888'; g.font='12px sans-serif'; g.textAlign='right'; g.textBaseline='middle'; for (let r=0;r<rows;r++) g.fillText(String(rows-r), 36, 40+r*ch+ch/2); for (let k=0;k<cols;k++){g.textAlign='center'; g.fillText(String(k+1),40+k*cell+cell/2, 40+rows*ch+12);} }
      if (gridLine) { g.strokeStyle='#555'; g.lineWidth=1; for (let k=0;k<=cols;k++){g.beginPath();g.moveTo(40+k*cell+.5,40);g.lineTo(40+k*cell+.5,40+rows*ch);g.stroke();} for (let r=0;r<=rows;r++){g.beginPath();g.moveTo(40,40+r*ch+.5);g.lineTo(40+cols*cell,40+r*ch+.5);g.stroke();} }
      const d = g.getImageData(0,0,W,H).data, n=W*H, gray=new Uint8Array(n); for (let i=0,j=0;i<n;i++,j+=4) gray[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
      return { img:{ cv:c, w:W, h:H, data:d, gray }, box:[20,20,W-20,H-20], want:{cols, rows, x0:40, y0:40, x1:40+cols*cell, y1:40+rows*ch} };
    }
    const cases = {
      '캡처와 비슷(2단 블록·가운데 줄 기호)': {},
      '1단 체크무늬·기호': { block:1 },
      '격자선 있음·기호': { gridLine:true, block:1 },
      '격자선 있음·기호 없음': { gridLine:true, dash:false },
      '큰 칸 60px·2단': { cell:60, cols:8, rows:8 },
      '작은 칸 16px·2단': { cell:16, cols:30, rows:24 },
      '직사각 칸(0.8)·격자선': { gridLine:true, rect:0.8, block:1 },
      '틈 없음·2단': { gap:0 },
      '세로 막대 기호': { vdash:true, block:1 },
      '격자선+O/X 기호(미리보기 같은 도안)': { gridLine:true, dash:false, ox:true, grey:'#ffffff' },
      '격자선·3단 블록': { gridLine:true, dash:false, block:3 },
      '틈만 있고 2단 블록·기호 없음': { dash:false },
      '진한 색 2단·기호': { grey:'#c9a3b8' },
      '단 번호 글자 + 기호(틈 있음)': { nums:true },
      '단 번호 글자 + 틈 없음': { nums:true, gap:0 },
      '단 번호 + 격자선 + O/X': { nums:true, gridLine:true, dash:false, ox:true, grey:'#fff' },
    };
    for (const [name, o] of Object.entries(cases)) {
      const { img, box, want } = chart(o); const r = JJ.knitCount._test.detect(img, box); const g=r.grid;
      const ok = g.cols===want.cols && g.rows===want.rows && Math.abs(g.x0-want.x0)<4 && Math.abs(g.y0-want.y0)<4 && Math.abs(g.x1-want.x1)<4 && Math.abs(g.y1-want.y1)<4;
      out.push(`${ok?'OK ':'BAD'} ${name}: got ${g.cols}x${g.rows} [${[g.x0,g.y0,g.x1,g.y1].map(Math.round)}] want ${want.cols}x${want.rows} [${[want.x0,want.y0,want.x1,want.y1]}] found=${r.found}`);
    }
    return out;
  });
  console.log(res.join('\n')); await b.close();
})();
