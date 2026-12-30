/** 심야 승강기 — 소리(WebAudio). 파일 audio/이름.mp3, 만든 과정 scripts/elevator/sound.py · 출처 README.md
 *  play(이름, {vol, rate, pan, at}) · loop(이름, 크기, 넘어가는 초) — 크기를 0 으로 주면 사라짐 · 아이폰은 처음 누른 순간에 unlock() */
window.EV = window.EV || {};
EV.sound = (function () {
  const FILES = ["ding", "open", "close", "ride", "drone", "buzz", "zap", "whisper", "scream", "sting", "bang", "breath", "groan", "heart", "radio", "step1", "step2", "step3"], V = "?v=1";
  let ctx, out, on = localStorage.getItem("ev.mute") !== "1", buf = {}, loops = {}, raw = {};
  FILES.forEach((n) => { raw[n] = fetch(`audio/${n}.mp3${V}`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); });
  function unlock() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ctx = new A(); out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6;      // 갑자기 너무 커지지 않게 눌러 줌
      const g = ctx.createGain(); out.connect(g); g.connect(ctx.destination); out.master = g; g.gain.value = on ? 1 : 0;
      try { if (navigator.audioSession && on) navigator.audioSession.type = "playback"; } catch (e) {}
      FILES.forEach((n) => raw[n].then((b) => b && ctx.decodeAudioData(b, (d) => { buf[n] = d; if (loops[n]) start(n); }, () => {})));
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  function play(n, o = {}) {
    if (!ctx || !buf[n] || !on) return null;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.playbackRate.value = o.rate || 1; g.gain.value = o.vol == null ? 1 : o.vol;
    let last = g; if (o.lp) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; g.connect(f); last = f; }
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); last.connect(p); last = p; }
    s.connect(g); last.connect(out); s.start(ctx.currentTime + (o.at || 0));
    return { stop(d = .3) { try { g.gain.setTargetAtTime(0, ctx.currentTime, d / 3); s.stop(ctx.currentTime + d * 2); } catch (e) {} } };
  }
  function start(n) {
    const l = loops[n]; if (l.src || !buf[n]) return; l.src = ctx.createBufferSource(); l.g = ctx.createGain(); l.src.buffer = buf[n]; l.src.loop = true;
    l.src.loopStart = .03; l.src.loopEnd = buf[n].duration - .06;                                                // mp3 앞뒤 빈 곳은 건너뜀
    l.g.gain.value = 0; l.src.connect(l.g); l.g.connect(out); l.src.start(0, .03); l.g.gain.setTargetAtTime(l.vol, ctx.currentTime, l.sec / 3);
  }
  function loop(n, vol, sec = 1) {
    const l = loops[n] || (loops[n] = {}); if (l.vol === vol) return; l.vol = vol; l.sec = sec; if (!ctx) return; if (!l.src) start(n); else l.g.gain.setTargetAtTime(vol, ctx.currentTime, sec / 3);
  }
  function quiet() { Object.keys(loops).forEach((n) => loop(n, 0, .15)); }
  function mute(v) { on = !v; localStorage.setItem("ev.mute", v ? "1" : "0"); if (out) out.master.gain.value = on ? 1 : 0; try { if (navigator.audioSession) navigator.audioSession.type = on ? "playback" : "auto"; } catch (e) {} }
  const pause = (v) => { if (ctx) (v ? ctx.suspend() : ctx.resume()).catch(() => {}); };
  return { unlock, play, loop, quiet, mute, pause, get muted() { return !on; } };
})();
