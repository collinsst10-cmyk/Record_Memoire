/**
 * 심야 승강기 — 같은 귀신도 매번 다르게(기획팀 8). 조안 「익숙해지니깐 안 무서웠대」 → 콜린스 「1번부터 해」 2026-12-31
 * 알아보는 단서는 그대로 두고 변하는 때 · 나오는 자리 · 빠르기만 만날 때마다 새로 뽑음. 바로 전에 만났을 때와 같은 갈래는 다시 안 나옴(이 기기의 ev.vary)
 * 지킬 것
 *  - 알아본 뒤 문을 닫을 시간 2.1초 이상: 변하는 때(late)는 더하기만 하고, 걸음(pace)은 1 을 넘지 않음. 서 있는 시간의 아래 끝도 그 안에서 정함
 *  - 자리와 걸음은 진짜 주민도 똑같이 뽑음. 귀신에게만 주면 그것이 단서가 됨
 *  - 값은 모두 m 와 초. 화면 크기로 정하지 말 것(함께 하기에서 두 휴대폰의 판이 갈라짐). 무작위는 Math.random 만(함께 하기는 씨앗에서 나옴)
 */
window.EV = window.EV || {};
EV.vary = (function () {
  const rnd = (a, b) => a + Math.random() * (b - a), read = () => { try { return JSON.parse(EV.store.getItem("ev.vary")) || {}; } catch (e) { return {}; } };
  /** 갈래 하나를 무게대로 뽑음. w 무게들. 바로 전에 나온 갈래는 뺌 */
  function pick(key, w) { const o = read(), a = w.map((v, i) => (i === o[key] ? 0 : v)); let r = Math.random() * a.reduce((x, y) => x + y, 0), i = 0; while ((r -= a[i]) >= 0 && i < a.length - 1) i++; while (!a[i] && i) i--; o[key] = i; EV.store.setItem("ev.vary", JSON.stringify(o)); return i; }
  /* 갈래마다 [무게, 아래, 위] */
  const T = {
    get late() { return EV.EASY.L.turn; },          // 변하기 시작하는 때를 앞당기는 초: 문 가까이에서 · 오는 도중 · 얼굴이 드러나기 전 어둠 속에서(드러날 때 이미 변해 있음)
    pace: [[4, .94, 1], [3, .76, .86], [3, .72, .8]],       // 걸음의 배율: 보통 · 처음부터 끝까지 느림 · 느리게 오다가 도중에 제 걸음(ramp)
    lane: [[3, -.06, .06], [3, .2, .3], [3, .2, .3]],       // 문 앞에서 서는 자리(가운데에서 m): 가운데 · 한쪽으로 붙어 옴 · 반대쪽에서 가로질러 옴
    ramp: [6, 4.9],                                         // 느리게 오던 사람이 제 걸음이 되는 구간(m). 얼굴이 드러나는 3.8m 앞에서 끝남
  };
  const roll = (key, name) => { const i = pick(key, T[name].map((v) => v[0])); return [i, rnd(T[name][i][1], T[name][i][2])]; };
  const HEAVY = /^(granny|grandpa|carry|walker|hat)$/;       // 이미 느린 사람은 걸음을 더 늦추지 않음
  const WIDE = /^(hat|carry|nun|nun-p)$/;                      // 폭이 넓은 사람(진짜와 귀신 모두)은 자리를 덜 옮김
  const own = /^(white|shade|echo|crawl|back|dart|blink|gasp|drag)$/;          // 자리와 걸음이 따로 정해진 것
  const late = (id) => roll(id + ".t", "late")[1];
  /** 등을 보인 주민의 고개가 돌아가기 시작하는 자리(m). 예전 값 3.95 보다 가까이 두지 않음 */
  const crack = () => (pick("back.t", [1, 1]) ? rnd(4.6, 5.6) : rnd(3.95, 4.3));
  /** 막 만든 사람(주민 · 귀신)에게 자리와 걸음, 귀신이면 변하는 때를 줌 */
  function dress(f) {
    if (!f) return f; const id = f.kind || f.rig;
    if (!f.human) { if (f.tale) return f; f.vl = late(id); } if (f.duck) f.vd = rnd(0, .75); if (own.test(id) || f.over) return f;
    const [w, x] = roll(id + ".x", "lane"), s = Math.random() < .5 ? -1 : 1, k = WIDE.test(f.rig) ? .5 : 1; f.tx = s * x * k; f.x = w === 2 ? -s * rnd(.35, .5) * k : w === 1 ? s * rnd(.35, .5) * k : f.x;
    if (HEAVY.test(f.rig)) return f; const [p, v] = roll(id + ".v", "pace"); if (p === 2) f.ramp = v; else { f.vk = v; f.speed *= v; } return f;
  }
  /** 이 순간의 걸음 배율. 느리게 오다가 제 걸음이 되는 사람만 1 이 아님 */
  function gait(f) { if (!f.ramp) return 1; const [a, b] = T.ramp, q = Math.max(0, Math.min(1, (a - f.y) / (a - b))); return f.ramp + (1 - f.ramp) * q * q * (3 - 2 * q); }
  /** 앞뒤로 맞춰 걷는 사람들: 앞사람의 걸음을 같이 씀 */
  const even = (f) => { f.ramp = null; return f; };

  /* 서 있다가 덮치는 것들: data.js 의 tense 값에서 고른 것만 [아래, 위]로 바꾼 사본을 돌려줌 */
  const S = {
    hang: { stop: [.2, .9], stay: [2.35, 3.3] },
    lean: { stop: [.25, 1.1], still: [1, 2], stay: [1.15, 1.7] },
    wall: { wait: [.6, 2.6], gap: [.5, 1.5], blow: [.45, .95], stay: [2.4, 3.2] },
    rail: { wait: [.6, 2.6], grab: [.7, 1.8], up: [.35, 1.1], stay: [2.4, 3.2] },
    pry: { peek: [.25, .8] },
    gasp: { at: [3.5, 5], stand: [1.05, 2.4] },
    blink: { from: [2.7, 3.8], time: [2.4, 3], x: [-.22, .22] },
    tent: { wait: [.7, 2.4] },
    heel: { steps: [3, 6, 1], still: [.7, 2.2] },
  };
  /* 드러난 뒤 닫을 시간인 값: 난이도의 빠르기(EASY.quick)를 곱함 */
  const FAIR = { hang: ["stay"], lean: ["still", "stay"], wall: ["stay"], rail: ["stay"], blink: ["time"] };
  function stand(k, base) { const o = Object.assign({}, base), R = S[k]; for (const n in R) { const [a, b, whole] = R[n]; o[n] = whole ? Math.floor(rnd(a, b + 1)) : rnd(a, b); } for (const n of FAIR[k] || []) o[n] *= EV.EASY.quick; return o; }
  /** 옆문 팔 넷: 한 팔에서 다음 팔까지. 둘째부터 문틀을 쥘 때까지 2.1초가 남게 줄이지는 않음 */
  const limbs = (T0) => Object.assign({}, T0, { stay: T0.stay.map((v, i) => v * (i ? (i < 3 ? rnd(1, 1.8) : 1) * EV.EASY.quick : rnd(.6, 1.6))) });
  /** 촉수 다섯: 들어오는 차례와 사이 */
  const tent = (T0, n) => { let t = 0; return { T: Object.assign(stand("tent", T0), { at: T0.at.map((v, i) => (i ? (t += rnd(.18, .75)) : 0)) }), ids: [...Array(n).keys()].map((i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((v) => v[1]) }; };
  /** 수녀: 드러나는 자리와 그 뒤의 걸음(드러난 뒤 2.15초 이상), 등이 꺼질 때마다 다가오는 판의 서 있는 초 */
  function nun(N, G, as) { const at = as ? rnd(2.3, 2.9) : rnd(2.95, 3.9), left = rnd(2.2, 3) * EV.EASY.quick, from = as ? at + rnd(.8, 1.4) : at + rnd(.7, 1.3); return { stand: [rnd(.6, 1.8), rnd(1, 1.7), rnd(1.1, 1.6)], go: Object.assign({}, G, { at, from, v2: (at - N.end) / left }) }; }
  return { dress, late, crack, gait, even, stand, limbs, tent, nun, pick, T, S };
})();
