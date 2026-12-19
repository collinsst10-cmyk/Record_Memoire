/**
 * MÉMOIRE CAPITAL — 효과음 (사용자 요청 2026-12-19 v6.1 「효과음이 들어가면 좋겠다」)
 * 소리 파일 없이 브라우저(Web Audio)로 짧게 합성 — 내려받을 파일 · 비용 없음, 끄기는 경기 화면 위 「소리」 단추(이 기기에만 기억).
 * 연출 이벤트(capital:fx)에 맞춰 울림 + 화면 조작(카드 집기 · 놓기 · 안 되는 곳)은 JJ.capitalSound.play(이름).
 * 아이폰은 첫 터치 뒤에만 소리가 나므로 첫 pointerdown 에서 깨움.
 */
(function () {
  "use strict";
  const KEY = "jj.capital.sound";
  let ctx = null, master = null;
  let on = (() => { try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; } })();
  const reduce = () => false;   // 움직임 줄이기와 소리는 별개 — 끄기 단추로만

  function ac() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    return ctx;
  }
  function wake() { const c = ac(); if (c && c.state === "suspended") c.resume().catch(() => {}); }
  window.addEventListener("pointerdown", wake, { capture: true, passive: true });

  // 짧은 음 하나: 주파수 · 길이 · 모양 · 크기 · 시작(초 뒤)
  function tone(f, dur, type, vol, at, slideTo) {
    const c = ctx, t = c.currentTime + (at || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  // 종이 스치는 소리(카드): 걸러 낸 잡음
  function swish(dur, vol, at, hi) {
    const c = ctx, t = c.currentTime + (at || 0);
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = hi || 2400; bp.Q.value = 0.8;
    g.gain.setValueAtTime(vol || 0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(master);
    src.start(t);
  }

  const SOUNDS = {
    pick: () => swish(0.08, 0.18, 0, 3200),
    slam: () => { tone(120, 0.18, "sine", 0.45, 0.13, 60); swish(0.12, 0.28, 0.12, 900); tone(660, 0.12, "triangle", 0.1, 0.16); },
    drop: () => { swish(0.09, 0.22, 0, 1800); tone(180, 0.12, "sine", 0.25, 0.01); },
    nope: () => { tone(220, 0.09, "triangle", 0.18); tone(180, 0.12, "triangle", 0.16, 0.08); },
    draw: () => { swish(0.12, 0.22, 0, 2600); swish(0.12, 0.18, 0.09, 3000); },
    reshuffle: () => { for (let i = 0; i < 6; i++) swish(0.06, 0.15, i * 0.05, 2200 + i * 200); },
    coin: () => { tone(1318, 0.14, "triangle", 0.22); tone(1760, 0.22, "triangle", 0.2, 0.07); },
    place: () => { swish(0.08, 0.2, 0, 1600); tone(392, 0.16, "sine", 0.22, 0.02); },
    action: () => { tone(523, 0.12, "triangle", 0.2); tone(784, 0.18, "triangle", 0.2, 0.08); },
    build: () => { tone(262, 0.1, "square", 0.08); tone(392, 0.1, "square", 0.08, 0.09); tone(523, 0.2, "triangle", 0.18, 0.18); },
    attack: () => { tone(160, 0.28, "sawtooth", 0.14, 0, 90); tone(110, 0.32, "sine", 0.3, 0.02); },
    tick: () => tone(1046, 0.05, "square", 0.08),
    block: () => { tone(659, 0.08, "square", 0.1); tone(988, 0.16, "triangle", 0.2, 0.06); },
    hit: () => { tone(330, 0.12, "triangle", 0.18); tone(247, 0.22, "triangle", 0.18, 0.1); },
    pay: () => { tone(988, 0.1, "triangle", 0.18); tone(784, 0.1, "triangle", 0.16, 0.08); tone(659, 0.18, "triangle", 0.14, 0.16); },
    steal: () => { swish(0.18, 0.22, 0, 1200); tone(440, 0.16, "sawtooth", 0.08, 0.02, 220); },
    turn: () => { tone(880, 0.25, "sine", 0.18); tone(1320, 0.35, "sine", 0.12, 0.06); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.2, "triangle", 0.22, i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, i === 2 ? 0.5 : 0.22, "triangle", 0.18, i * 0.15)),
    start: () => { tone(523, 0.15, "triangle", 0.2); tone(784, 0.3, "triangle", 0.2, 0.12); },
  };
  function play(name) {
    if (!on || reduce() || !SOUNDS[name]) return;
    const c = ac();
    if (!c || c.state !== "running") { wake(); if (!c || c.state !== "running") return; }
    try { SOUNDS[name](); } catch (e) {}
  }
  // 연출 이벤트 → 소리 (두 기기에서 같은 순간에)
  function onFx(ev) {
    const d = ev.detail || {}, e = d.event || {}, g = d.view || {};
    const me = g.me;
    switch (e.type) {
      case "firstReveal": return play("start");
      case "draw": return play("draw");
      case "reshuffle": return play("reshuffle");
      case "bank": return play("coin");
      case "prop": case "arrange": return play("place");
      case "action": return play("action");
      case "build": return play("build");
      case "attack": return play("attack");
      case "defenseResult": return play(e.answer === "no" ? "block" : "hit");
      case "cancelled": return play("block");
      case "pay": return play("pay");
      case "steal": case "swap": case "buyout": return play("steal");
      case "turn": return e.seat === me ? play("turn") : undefined;
      case "win": return play(e.seat === me ? "win" : "lose");
      default: return undefined;
    }
  }
  window.addEventListener("capital:fx", onFx);

  window.JJ = window.JJ || {};
  JJ.capitalSound = {
    play,
    on: () => on,
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} if (on) { wake(); play("coin"); } return on; },
  };
})();
