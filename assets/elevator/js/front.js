/**
 * 심야 승강기 — 첫 화면(화면팀 7). 두 장면 가운데 하나가 켤 때마다 무작위로 나옴(콜린스 2026-12-31 「둘다 해줘. 랜덤으로 섞이는거지」).
 *   hall 긴 복도 끝에 등을 보이고 선 사람. 등이 나갔다 들어오면 이쪽을 보고 있음
 *   gap  조금 열린 승강기 문. 비어 있다가 손가락이 문을 쥐고, 반쪽 얼굴이 내다봄
 * 순서와 길이는 PLAY, 자리는 AT(scripts/elevator/front.py 가 구운 그림의 점). 페이드 · 글 · 녹 · 피를 더하지 말 것(덜어 낸 화면)
 */
window.EV = window.EV || {};
EV.front = (function () {
  /* 한 줄 = [모습, 초, 소리]. dark 는 등이 나간 사이. 불이 바뀌는 것은 1초에 두 번을 넘지 않음 */
  const PLAY = {
    hall: [["back", 4.8], ["dark", .55, "step"], ["turned", 4.2], ["dark", .8, "step2"], ["near", 2.2], ["dark", 1.1, "breath"], ["empty", 3.4], ["dark", .6]],
    gap: [["empty", 2.6], ["hand", 1.7, "finger"], ["face", 5.2, "breath"], ["dark", .9, "step"], ["empty", 2.4]],
  };
  const AT = { hall: { w: 585, h: 1266, mid: .5, top: .62, back: [270, 688], turned: [266, 678], near: [233, 638] }, gap: { w: 1000, h: 1266, need: 585, mid: .5, dx: 0, top: .42, hole: [408, 184], face: [408, 440], hand: [312, 743] } };
  const PICS = { hall: ["hall", "back", "turned", "near"], gap: ["gap", "face", "hand"] }, V = "?v=1";
  const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.fetchPriority = "high"; i.src = `img/screen/fr-${n}.webp${V}`; });
  const pic = {}, got = {}, fetchAll = (k) => got[k] || (got[k] = Promise.all(PICS[k].map((n) => load(n).then((i) => (pic[n] = i)))).then((a) => (got[k].ok = a.every(Boolean))));
  const low = () => innerHeight < 667 && innerHeight > innerWidth, any = () => (low() || Math.random() < .5 ? "hall" : "gap");          // 낮은 세로 화면(아이폰 SE)에서는 문틈 장면의 세로 제목이 고르는 줄과 겹쳐 복도만
  let kind = any(), first = true, go = null;
  /** 다음에 보일 장면. 아직 받지 못한 그림이면 받은 쪽으로 */
  const roll = () => { const k = any(); if (got[k] && got[k].ok) kind = k; };

  function start(canvas, on, calm, soft) {
    const C = canvas.getContext("2d"), A = EV.sound, mark = () => { document.body.dataset.front = kind; title(document.querySelector("#logo")); };
    let hold, i = 0, t0 = 0, key = "", W = 0, H = 0, ox = 0, oy = 0, was = false; mark(); fetchAll(kind);
    /* 그림의 점 하나 = 캔버스의 점 하나. 화면에는 통째로만 키움(가로세로 비율 그대로) */
    function size() {
      const L = AT[kind], cw = canvas.clientWidth, ch = canvas.clientHeight, wide = cw > ch, k = wide ? ch / L.h * 1.15 : Math.max(cw / (L.need || L.w), ch / L.h), w = Math.ceil(cw / k), h = Math.ceil(ch / k);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; key = ""; } W = w; H = h; ox = Math.round(w * (wide ? .66 : kind === "gap" ? .49 : .5) - L.w * L.mid); oy = -Math.round((L.h - h) * L.top);
    }
    function paint(n, t) {
      const L = AT[kind], put = (p, dx = 0) => C.drawImage(pic[p], ox + L[p][0] + dx, oy + L[p][1]); C.fillStyle = "#000"; C.fillRect(0, 0, W, H); C.drawImage(pic[kind], ox, oy);
      if (kind === "hall") { if (pic[n]) put(n); }
      else if (n === "hand" || n === "face") {
        const [x, w] = L.hole, step = (q, c) => Math.min(c, Math.floor(Math.max(0, q) * c)) / c;
        if (n === "face") { const u = calm() ? 1 : step(t / .32, 5); C.save(); C.beginPath(); C.rect(ox + x, 0, w, H); C.clip(); put("face", -Math.round((1 - u) * (1 - u) * 190)); C.restore(); }
        const u = n === "face" ? 1 : step(t / .3, 4); if (u) { C.save(); C.beginPath(); C.rect(0, 0, ox + x, H); C.clip(); put("hand", Math.round((1 - u) * 90)); C.restore(); }
      }
      if (n === "dark") { C.fillStyle = "rgb(0 1 1/.94)"; C.fillRect(0, 0, W, H); }
    }
    const cue = ([n, , s]) => {
      if (n === "dark") { A.play("zap", { vol: .4 }); A.loop("buzz", 0, .05); } else { if (kind === "hall" || n === "empty") A.play("tick", { vol: .3 }); A.loop("buzz", n === "empty" ? .12 : .3, .05); }
      if (s === "step" || s === "step2") for (let j = 0; j < (s === "step" ? 1 : 2); j++) A.play("step" + (j + 1), { vol: .4, at: .12 + j * .34, wet: .4 }); else if (s) A.play(s, { vol: s === "finger" ? .4 : .7 });
    };
    const mild = (n) => soft() && (n === "near" || n === "face");                                          // 「덜 놀라게」: 다가온 사람과 얼굴은 건너뜀
    const next = () => { const P = PLAY[kind]; do i = (i + 1) % P.length; while (mild(P[i][0])); };
    const tick = (ms) => {
      if (!on()) { was = false; return; }
      if (!was) { was = true; if (!first) { roll(); mark(); } first = false; i = 0; t0 = ms; key = ""; }
      if (!got[kind].ok) { t0 = ms; return; } size(); const P = PLAY[kind];
      if (hold) t0 = ms - hold * 1000;
      if (calm()) { const n = kind === "hall" ? (soft() ? "back" : "turned") : soft() ? "hand" : "face", s = "calm" + n; if (s !== key) { key = s; paint(n, 9); } i = 0; t0 = ms; return; }    // 「깜박임 줄이기」: 멈춘 한 장
      if (!document.querySelector("#modal").hidden) t0 = Math.max(t0, i ? t0 : ms);                          // 19세 안내가 떠 있으면 첫 모습에서 기다림
      if ((ms - t0) / 1000 > P[i][1]) { next(); t0 = ms; cue(P[i]); }
      const n = P[i][0], t = (ms - t0) / 1000, s = kind + i + ":" + (n === "hand" || n === "face" ? Math.min(12, Math.floor(t * 30)) : 0); if (s !== key) { key = s; paint(n, t); }
    };
    const run = (ms) => { tick(ms); requestAnimationFrame(run); }; requestAnimationFrame(run);
    go = (k, n, t = 0, stay) => { hold = stay;  fetchAll(k).then(() => { kind = k; mark(); i = n; t0 = performance.now() - t * 1000; key = ""; }); };
  }
  /** 제목. 정해진 붓글씨(EVtitle) 그대로, hall 은 가로 한 줄 · gap 은 세로 한 줄(가로 화면은 늘 가로) */
  async function title(c) {
    if (!c) return; await document.fonts.load("52px EVtitle", "심야승강기").catch(() => {}); const up = kind === "gap" && innerHeight > innerWidth, w = up ? 66 : 326, h = up ? 356 : 66; c.width = w; c.height = h; c.style.setProperty("--w", w); c.style.setProperty("--h", h);
    const g = c.getContext("2d", { willReadFrequently: true }), at = up ? [34, 94, 180, 240, 300] : [33, 89, 173, 229, 285]; g.font = (up ? 56 : 50) + "px EVtitle"; g.textAlign = "center"; g.textBaseline = "middle"; [..."심야승강기"].forEach((s, j) => (up ? g.fillText(s, 33, at[j]) : g.fillText(s, at[j], 34)));
    const D = g.getImageData(0, 0, w, h), d = D.data, a = Uint8Array.from({ length: w * h }, (_, j) => +(d[j * 4 + 3] > 118)); for (let j = 0; j < w * h; j++) { const q = !a[j - w] ? [236, 232, 214] : !a[j + w] ? [126, 126, 112] : [200, 198, 180]; d.set([...q, a[j] ? 255 : 0], j * 4); } g.putImageData(D, 0, 0);
  }
  addEventListener("resize", () => title(document.querySelector("#logo")));
  return { start, PLAY, more: () => { fetchAll("hall"); fetchAll("gap"); }, at: (...a) => go(...a) };              // 화면 확인용: at("gap", 2, 1), 넷째에 초를 주면 그 순간에 멈춤
})();
