/** CREW MARBLE — 효과음. 파일 주소는 assets.js 의 sound. 첫 터치 뒤에만 소리가 남(아이폰 규칙) */
(function (root) {
  const CM = root.CM, buf = {}; let ctx = null, on = localStorage.getItem("cm.sound") !== "0";
  async function boot() { if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; } const C = root.AudioContext || root.webkitAudioContext; if (!C) return; ctx = new C(); for (const k in CM.assets.sound) fetch(CM.assets.sound[k]).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { buf[k] = b; }).catch(() => {}); }
  addEventListener("pointerdown", boot, { passive: true }); addEventListener("keydown", boot);
  CM.sound = {
    play(k, vol = .5, rate = 1) { if (!on || !ctx || !buf[k] || document.hidden) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[k]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(ctx.destination); s.start(); },
    get on() { return on; }, toggle() { on = !on; localStorage.setItem("cm.sound", on ? "1" : "0"); return on; },
  };
})(globalThis);
