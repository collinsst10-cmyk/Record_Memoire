/**
 * 심야 승강기 — 걸어오다가 걸으면서 몸이 뒤로 꺾이는 주민(M:bend, 캐릭터팀 4). 콜린스 「그냥 주민인척 걸어오다가 꺽이는걸로 하자」 「엘베 앞에서 제발 멈추지마」 2026-12-31
 * 단서는 하나: 고개를 조금 젖혀 천장을 보며 걸어옴(처음 그림에 그려져 있음). 문 앞 4.3m 안에서 발을 디딜 때마다 한 단계씩 더 꺾이고, 멈추지 않고 그대로 문턱을 넘음
 * 그림(characters/꺾이는주민_프롬프트.md): img/who/bend(처음, 온몸) · bend-m1 · bend-m2 · bend-m3(윗몸만. 허리띠 아래의 다리는 지운 것). m2 는 멈춰 보면 목 없는 사람 같아 fold.flash 초만 스치고, 바로 복도 등이 한 번 나갔다 들어오면 m3. 넷의 크기와 몸 가운데가 같아야 함
 * 다리는 끝까지 처음 그림의 것이 걷고 그 위의 윗몸만 갈아 끼움. 그림을 코드로 접거나 늘이지 않음. 그림이 다 오면 data.js 의 fold.on 을 true 로. 그 전에는 예전 방식(game.js 의 bending)
 */
window.EV = window.EV || {};
EV.fold = (function () {
  const N = ["bend", "bend-m1", "bend-m2", "bend-m3"]; let on = false, S = N;
  const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/who/${n}.webp?v=2`; });
  async function looks() {
    const K = EV.EASY.fold; if (!K.on) return; const all = await Promise.all(N.map((n) => load(n))), a = all[0], ok = (i) => i && i.width === a.width && i.height === a.height; if (!a || !ok(all[1]) || !ok(all[3])) return; S = N.filter((n, i) => ok(all[i])); const I = all.filter(ok), hold = await load("bend-grab"); if (ok(hold)) { S.push("bend-grab"); I.push(hold); }
    EV.EASY.tell.bend[1] = EV.EASY.rules.push(K.rule); EV.EASY.tell.bend[2] = K.tell; S.forEach((n, i) => { EV.RIG[n] = Object.assign({ w: a.width / a.height }, K.rig); EV.body.CUT[n] = i ? { hem: .06, arm: 9, legs: N[0] } : K.cut; EV.stage.put("w:" + n, I[i]); EV.stage.put("b:" + n, EV.body.cut(n, I[i])); }); on = true;
  }
  /** 걷는 도중 매 장면. 걸음은 건드리지 않음(문까지 fold.time 초가 안 남았을 때만 걸음을 조금 늦춤). 문이 닫히는 것을 보고 달려드는 동안에도 걸음마다 꺾임 */
  function run(f, dt, crack) {
    const K = EV.EASY.fold, last = S.filter((n) => n !== "bend-grab"), held = f.grab && f.palms; if (f.bent >= last.length - 1) f.who = held && S.length > last.length ? "bend-grab" : last[last.length - 1]; if (!f.on || f.hold || f.done) return; if (f.turned != null) f.turned += dt; f.crouch = Math.max(0, (f.crouch || 0) - dt * .3);
    const n = Math.floor((f.ph || 0) * 2); if (f.pace == null) f.pace = n; const slip = f.who === N[2] && (f.slip = (f.slip || 0) + dt) >= K.flash; if (n === f.pace && !slip) return; f.pace = n; if ((f.bent || 0) >= last.length - 1 || !f.rush && f.turned == null && f.y > Math.max(3, Math.min(6.5, f.speed * EV.vary.gait(f) * (K.time + .1 + (f.vl || 0))))) return;
    if (f.turned == null) { f.turned = 0; f.far = 1; f.speed = Math.min(f.speed, f.y / (K.time * EV.EASY.quick)); } f.bent = (f.bent || 0) + 1; f.who = S[f.bent]; f.crouch = .04; f.style = { sway: 1 + .25 * f.bent, head: 1 }; crack(N.indexOf(f.who), f.bent === last.length - 1);
  }
  return { looks, run, has: () => on };
})();
