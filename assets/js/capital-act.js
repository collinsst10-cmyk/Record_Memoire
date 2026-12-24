/* CAPITAL 액션 카드 발동 연출 (사용자 2026-12-24 「액션카드 사용할 때 이펙트 개선해봐 게임성 갖출 수 있게」)
 * 카드 옆에서 반짝이는 장식이 아니라 「판 위의 그 메달 · 그 얼굴」에 일어나는 일로 보여 줌.
 *  - 낼 때(카드 위): parts(sp) — 채권 = 봉인 도장 쾅, 생일 = 선물 상자, 렌트 ×2 = 번개, 강탈 = 집게, 교환 = 소용돌이, 인수 = 사슬, 철거 = 철구, 임대료 = 금화
 *  - 벌어질 때(판 위): plan(새 기록, 판, 층, 서버 시각) → 그리기 전에 옛 자리를 재고, 그린 뒤 run() 이 옛 자리 → 새 자리로 움직임
 * 그림은 assets/img/capital/act/. 움직임은 transform · opacity 만(메달 번쩍만 filter), 움직임 줄이기면 아무것도 하지 않음. 판정과 무관. */
(function (JJ) {
  "use strict";
  const DIR = "assets/img/capital/act/";
  const RATIO = { ball: 1, seal: 0.99, claw: 1.878, boom: 1, bolt: 1, chain: 1, gift: 1.09, gavel: 0.8, shard: 1, swirl: 1, flare: 1, dust: 0.6875 };   // 높이 ÷ 너비
  Object.keys(RATIO).forEach((k) => { const im = new Image(); im.src = `${DIR}${k}.webp`; });
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const snd = (n) => { if (JJ.capitalSound) JJ.capitalSound.play(n); };
  const buzz = (v) => { try { if (navigator.vibrate) navigator.vibrate(v); } catch (e) {} };
  const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height });
  const OUT = "cubic-bezier(.15,.8,.3,1)", IN = "cubic-bezier(.6,0,.9,.4)", IO = "cubic-bezier(.45,0,.2,1)";

  /* ---------- 카드 위 ---------- */
  const TOOL = { steal: "claw", swap: "swirl", buyout: "chain", demolish: "ball" };
  const img = (k, cls) => `<img class="cap-act-im is-${cls || k}" src="${DIR}${k}.webp" alt="" draggable="false">`;
  const bits = (n) => Array.from({ length: n }, (_, i) => `<i style="--i:${i};--a:${Math.round(360 / n * i + (i % 3) * 9)}deg;--l:${(0.8 + (i * 7 % 5) * 0.14).toFixed(2)}"></i>`).join("");
  function parts(sp) {
    const base = img("flare");
    if (sp.fx === "money") return base + bits(12);
    if (sp.fx === "stamp") return base + img("seal");
    if (sp.fx === "party") return base + img("gift") + bits(14);
    if (sp.fx === "double") return base + img("bolt");
    if (sp.fx === "gavel") return base + img("gavel");
    if (sp.fx === "shield") return img("shard", sp.act === "guard" ? "none" : "shard") + base;
    if (sp.fx === "aim") return base + (TOOL[sp.act] ? img(TOOL[sp.act], "tool is-" + TOOL[sp.act]) : "");
    return base;
  }

  /* ---------- 판 위 도구 ---------- */
  let L = null;   // 지금 연출을 얹는 층
  function stage(layer) {
    L = layer.querySelector(":scope > .cap-act");
    if (!L) { L = document.createElement("div"); L.className = "cap-act"; L.setAttribute("aria-hidden", "true"); layer.appendChild(L); }
    return L;
  }
  // 가운데(x, y)에 놓인 상자. frames 는 가운데 기준 transform
  function box(cls, x, y, w, h, html) {
    const el = document.createElement("div");
    el.className = cls; el.innerHTML = html || "";
    Object.assign(el.style, { left: x - w / 2 + "px", top: y - h / 2 + "px", width: w + "px", height: h + "px" });
    L.appendChild(el);
    return el;
  }
  function anim(el, frames, ms, delay, easing, keep) {
    const a = el.animate(frames, { duration: ms, delay: delay || 0, easing: easing || "linear", fill: "both" });
    if (!keep) a.onfinish = a.oncancel = () => el.remove();
    return a;
  }
  function sprite(k, x, y, w) {
    const el = box("cap-act__s", x, y, w, w * RATIO[k]);
    el.style.backgroundImage = `url("${DIR}${k}.webp")`;
    return el;
  }
  const wait = (ms, fn) => setTimeout(() => { if (L && L.isConnected) fn(); }, ms);
  // 닿는 순간의 빛 한 번 — 모든 연출이 같이 씀
  function flare(x, y, w, delay) {
    anim(sprite("flare", x, y, w), [{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: 0.22 }, { transform: "scale(1.25) rotate(14deg)", opacity: 0 }], 520, delay, OUT);
  }
  function dust(x, y, w, delay) {
    anim(sprite("dust", x, y, w), [{ transform: "scale(.35)", opacity: 0 }, { transform: "scale(.7)", opacity: 0.6, offset: 0.2 }, { transform: "scale(1.1)", opacity: 0 }], 560, delay, OUT);
  }
  function sparks(x, y, n, kind) {
    if (JJ.capitalFx && JJ.capitalFx.burst) JJ.capitalFx.burst(L, kind || "boom", { at: 0, x: x / innerWidth, y: y / innerHeight, n: n || 40, rain: 0, life: 1500 });
  }
  function shake(k) {
    const m = L.parentNode && L.parentNode.querySelector(".cap-play__main");
    if (!m) return;
    const f = (x, y) => ({ transform: `translate(${x * k}px, ${y * k}px)` });
    m.animate([{ transform: "none" }, f(-6, 5), f(6, -4), f(-4, 3), f(3, -2), { transform: "none" }], { duration: 340, easing: "ease-out" });
  }
  const medal = (t, r) => { const el = box("cap-act__m", r.x, r.y, r.w, r.h, t.src ? `<img src="${JJ.esc(t.src)}" alt="">` : ""); el.style.boxShadow = t.ring || ""; return el; };
  const hide = (el, ms) => { if (el) el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms }); };

  /* ---------- 자리 재기 ---------- */
  const tokOf = (layer, id) => { const c = layer.querySelector(`.cap-field .cap-tok [data-card="${id}"]`); return c && c.closest(".cap-tok"); };
  function grab(layer, id) {
    const el = tokOf(layer, id), r = el && el.getBoundingClientRect(), im = el && el.querySelector(".cap-tok__art");
    return r && r.width ? { id, el, r: mid(r), src: im && im.getAttribute("src"), ring: getComputedStyle(el).boxShadow } : null;
  }
  const spot = (layer, sel) => { const el = layer.querySelector(sel), r = el && el.getBoundingClientRect(); return r && r.width ? mid(r) : null; };
  const face = (layer, g, seat) => spot(layer, seat === g.me ? ".cap-stat--me" : ".cap-stat--op");
  // 새로 그린 메달이 앉을 자리: 나타나는 · 미끄러지는 중이라 그 움직임이 끝난 모습으로 잠깐 돌려 놓고 잼
  function land(layer, id) {
    const el = tokOf(layer, id);
    if (!el) return null;
    const run = [];
    for (let n = el; n && n !== layer; n = n.parentElement) n.getAnimations().forEach((a) => { const end = a.effect && a.effect.getComputedTiming().endTime; if (isFinite(end) && a.currentTime != null) { run.push([a, a.currentTime]); a.currentTime = end; } });
    const t = grab(layer, id);
    run.forEach(([a, was]) => { a.currentTime = was; });
    const grp = el.closest(".cap-grp");
    if (t && grp && grp.querySelectorAll(".cap-tok").length === 1) t.el = grp;   // 혼자면 임대료 표 · 빈 고리까지 함께 감췄다가 보임
    return t;
  }
  function impact(r, k) {   // 메달이 자리에 앉음
    flare(r.x, r.y, r.h * 2.1 * (k || 1)); dust(r.x, r.y + r.h * 0.36, r.w * 1.8);
    snd("land"); shake(0.5 * (k || 1));
  }

  /* ---------- 벌어지는 일 ---------- */
  // 강탈: 집게가 내려와 메달을 움켜쥐고 → 들어 올려 → 내 줄에 떨어뜨림
  function steal(layer, a) {
    const b = land(layer, a.id);
    if (!b) return;
    const p = a.r, q = b.r, cw = p.w * 1.25, ch = cw * RATIO.claw, up = ch * 0.27, high = -(innerHeight * 0.75);
    hide(b.el, 1240);
    const m = medal(a, p), c = sprite("claw", p.x, p.y - up, cw), dx = q.x - p.x, dy = q.y - p.y, lift = p.h * 0.35, arc = dx >= 0 ? -5 : 5;
    const at = (x, y, s, r) => `translate(${x}px, ${y}px) scale(${s}) rotate(${r || 0}deg)`;
    anim(c, [
      { transform: at(0, high, 1.15), easing: IN },
      { transform: at(0, 0, 1.15), offset: 0.17 },
      { transform: at(0, 0, 0.96), offset: 0.24, easing: IO },
      { transform: at(0, -lift, 0.98, arc), offset: 0.36, easing: IO },
      { transform: at(dx, dy - lift, 0.98, -arc), offset: 0.7, easing: IN },
      { transform: at(dx, dy - lift * 0.4, 1.12), offset: 0.76, easing: IN },
      { transform: at(dx, dy + high, 1.12), offset: 1 },
    ], 1500);
    anim(m, [
      { transform: at(0, 0, 1) }, { transform: at(0, 0, 1), offset: 0.2 },
      { transform: at(0, 2, 0.94), offset: 0.24, easing: IO },
      { transform: at(0, -lift, 1.04, arc), offset: 0.36, easing: IO },
      { transform: at(dx, dy - lift, 1.04, -arc), offset: 0.7, easing: IN },
      { transform: at(dx, dy, q.h / p.h), offset: 0.82 }, { transform: at(dx, dy, q.h / p.h), offset: 1 },
    ], 1500);
    wait(300, () => { snd("grab"); snd("steal"); flare(p.x, p.y, p.h * 1.7); shake(0.8); });
    wait(1230, () => { m.remove(); impact(q); });
  }
  // 교환: 두 메달이 떠올라 가운데 소용돌이를 돌아 서로의 자리로
  function swap(layer, a, a2) {
    const b = land(layer, a.id), b2 = land(layer, a2.id);
    if (!b || !b2) return;
    const cx = (a.r.x + a2.r.x) / 2, cy = (a.r.y + a2.r.y) / 2, w = Math.min(innerHeight * 0.62, 460), R = w * 0.3;
    anim(sprite("swirl", cx, cy, w), [{ transform: "rotate(-60deg) scale(.3)", opacity: 0 }, { transform: "rotate(120deg) scale(1)", opacity: 1, offset: 0.3 }, { transform: "rotate(420deg) scale(1.05)", opacity: 1, offset: 0.72 }, { transform: "rotate(560deg) scale(.5)", opacity: 0 }], 1250);
    snd("act-swap");
    [[a, b], [a2, b2]].forEach(([s, e], i) => {
      hide(e.el, 1150);
      const m = medal(s, s.r), t0 = i ? 90 : -90, f = [{ transform: "none", easing: IO }];   // 가운데를 반 바퀴 넘게 돎
      for (let k = 0; k <= 6; k++) { const t = (t0 + (i ? 1 : -1) * 0 + k * 45) * Math.PI / 180; f.push({ transform: `translate(${cx + Math.cos(t) * R - s.r.x}px, ${cy + Math.sin(t) * R - s.r.y}px) scale(1.18)`, offset: 0.26 + k * 0.075 }); }
      f[f.length - 1].easing = IN;
      f.push({ transform: `translate(${e.r.x - s.r.x}px, ${e.r.y - s.r.y}px) scale(${e.r.h / s.r.h})` });
      anim(m, f, 1150);
      wait(1140 + i * 60, () => impact(e.r));
    });
  }
  // 인수: 금 사슬과 자물쇠가 세트를 묶고 → 통째로 끌어와 → 자물쇠가 풀리며 터짐
  function buyout(layer, list) {
    const ends = list.map((t) => land(layer, t.id)), ok = list.filter((t, i) => ends[i]), last = ends.filter(Boolean);
    if (!ok.length) return;
    const avg = (v) => ({ x: v.reduce((n, t) => n + t.r.x, 0) / v.length, y: v.reduce((n, t) => n + t.r.y, 0) / v.length });
    const p = avg(ok), q = avg(last), h = ok[0].r.h, w = h * 2.5, dx = q.x - p.x, dy = q.y - p.y;
    const grp = last[0].el.closest(".cap-grp");
    hide(grp && grp.querySelectorAll(".cap-tok").length === last.length ? grp : null, 1230);   // 옮겨 오는 동안 새 자리의 완성 빛 · 표를 감춤
    ok.forEach((t, i) => {
      const e = last[i], m = medal(t, t.r);
      hide(e.el, 1230);
      anim(m, [{ transform: "none" }, { transform: "scale(.94)", offset: 0.22 }, { transform: "scale(1.06)", offset: 0.36, easing: IO }, { transform: `translate(${e.r.x - t.r.x}px, ${e.r.y - t.r.y}px) scale(${e.r.h / t.r.h})` }], 1230);
    });
    anim(sprite("chain", p.x, p.y, w), [
      { transform: "scale(3) rotate(-10deg)", opacity: 0, easing: IN }, { transform: "scale(.92)", opacity: 1, offset: 0.17 }, { transform: "scale(1)", opacity: 1, offset: 0.27, easing: IO },
      { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1, offset: 0.84, easing: "ease-out" }, { transform: `translate(${dx}px, ${dy}px) scale(1.9)`, opacity: 0 },
    ], 1465);
    wait(240, () => { snd("reserveMetal"); snd("impact"); flare(p.x, p.y, h * 2.6); shake(1.4); buzz([40, 30, 60]); });
    wait(1230, () => { flare(q.x, q.y, h * 3.4); dust(q.x, q.y + h * 0.36, h * 3); sparks(q.x, q.y, 60); snd("act-buyout"); shake(1.2); });
  }
  // 철거: 철구가 크게 휘둘러져 들어와 부딪히고 → 메달이 둘로 갈라져 떨어짐
  function demolish(layer, t) {
    const p = t.r, big = Math.max(p.h, innerHeight * 0.17), w = big * 1.55, len = innerHeight * 0.95, side = p.x > innerWidth / 2 ? 1 : -1, hit = 430;
    const m = medal(t, p);
    anim(m, [{ opacity: 1 }, { opacity: 1 }], hit);
    const arm = box("cap-act__arm", p.x, p.y - len / 2, w, len + w, `<i style="height:${len - w * 0.56}px;width:${w * 0.075}px;margin-left:${w * -0.0375}px"></i>`), b = document.createElement("b");
    b.style.cssText = `background-image:url("${DIR}ball.webp");width:${w}px;height:${w}px`; arm.appendChild(b);
    arm.style.transformOrigin = `50% 0`; arm.style.top = p.y - len + "px"; arm.style.height = len + w * 0.42 + "px";
    anim(arm, [{ transform: `rotate(${side * -62}deg)`, opacity: 1, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: "rotate(0deg)", opacity: 1, offset: 0.36, easing: "cubic-bezier(.1,.4,.5,1)" }, { transform: `rotate(${side * 20}deg)`, opacity: 1, offset: 0.7 }, { transform: `rotate(${side * 14}deg) translateY(-30%)`, opacity: 0 }], 1200);
    wait(120, () => snd("whoosh"));
    wait(hit, () => {
      snd("act-demolish"); buzz([60, 30, 90]); shake(2.2);
      anim(sprite("boom", p.x, p.y, big * 3), [{ transform: "scale(.2)", opacity: 0.4 }, { transform: "scale(.85)", opacity: 1, offset: 0.18 }, { transform: "scale(1.2) rotate(8deg)", opacity: 0 }], 900, 0, OUT);
      sparks(p.x, p.y, 70, "heat"); dust(p.x, p.y + p.h * 0.4, big * 3.2, 90);
      [["polygon(0 0, 58% 0, 44% 38%, 60% 62%, 42% 100%, 0 100%)", -1], ["polygon(58% 0, 100% 0, 100% 100%, 42% 100%, 60% 62%, 44% 38%)", 1]].forEach(([cut, d]) => {
        const h = medal(t, p); h.style.clipPath = cut;
        anim(h, [{ transform: "none", opacity: 1 }, { transform: `translate(${d * p.w * 0.5}px, ${-p.h * 0.35}px) rotate(${d * 40}deg)`, opacity: 1, offset: 0.35, easing: IN }, { transform: `translate(${d * p.w * 1.1}px, ${p.h * 1.7}px) rotate(${d * 130}deg)`, opacity: 0 }], 850);
      });
    });
  }
  // 거래 거부 · 보험: 공격 카드가 유리처럼 깨져 흩어짐
  const CUTS = ["0 0, 48% 0, 40% 34%, 0 42%", "48% 0, 100% 0, 100% 30%, 40% 34%", "0 42%, 40% 34%, 52% 62%, 0 74%", "40% 34%, 100% 30%, 100% 66%, 52% 62%", "0 74%, 52% 62%, 44% 100%, 0 100%", "52% 62%, 100% 66%, 100% 100%, 44% 100%"];
  const PULL = [[-1, -0.7], [0.9, -0.9], [-1.3, 0], [1.3, 0.1], [-0.8, 0.9], [0.9, 1]];
  function shatter(d, to, gold) {
    const go = to ? 300 : 210, x = to ? to.x : d.r.x, y = to ? to.y : d.r.y, k = to ? 0.34 : 1;
    const whole = box("cap-act__c", d.r.x, d.r.y, d.r.w, d.r.h); whole.appendChild(d.card.cloneNode(true));
    anim(whole, to ? [{ transform: "none", easing: IN }, { transform: `translate(${x - d.r.x}px, ${y - d.r.y}px) scale(${k})` }] : [{ transform: "none" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "none" }], go);
    wait(go, () => {
      snd("block"); shake(1.3); buzz([30, 20, 50]);
      const s = Math.max(d.r.h * k * 1.5, innerHeight * 0.4);
      anim(sprite("shard", x, y, s), [{ transform: "scale(.25)", opacity: 0.5 }, { transform: "scale(1)", opacity: 1, offset: 0.2 }, { transform: "scale(1.35) rotate(-8deg)", opacity: 0 }], 760, 0, OUT);
      flare(x, y, s * 0.9); if (gold) sparks(x, y, 50);
      CUTS.forEach((c, i) => {
        const p = box("cap-act__c", x, y, d.r.w, d.r.h); p.style.clipPath = `polygon(${c})`; p.appendChild(d.card.cloneNode(true));
        const mx = PULL[i][0] * d.r.w * k * 0.7, my = PULL[i][1] * d.r.h * k * 0.45;
        anim(p, [{ transform: `scale(${k})`, opacity: 1 }, { transform: `translate(${mx}px, ${my}px) scale(${k * 0.95}) rotate(${PULL[i][0] * 18}deg)`, opacity: 1, offset: 0.35, easing: IN }, { transform: `translate(${mx * 1.5}px, ${my + innerHeight * 0.45}px) scale(${k * 0.8}) rotate(${PULL[i][0] * 60}deg)`, opacity: 0 }], 950);
      });
    });
  }
  // 임대료: 그 도시 메달이 달아오르고 금빛이 카드로 모여듦
  function rent(layer, g, e) {
    const card = spot(layer, ".cap-duel__card, .cap-spot__card"), own = e.seat === g.me ? ".cap-mine" : ".cap-opp";
    const toks = Array.from(layer.querySelectorAll(`${own} .cap-grp[data-c="${e.color}"] .cap-tok`));
    if (!card || !toks.length) return;
    toks.forEach((el) => el.animate([{ filter: "none" }, { filter: "brightness(1.7) drop-shadow(0 0 12px rgba(255,214,120,1))", offset: 0.35 }, { filter: "none" }], { duration: 900 }));
    const p = mid(toks[toks.length - 1].getBoundingClientRect()), n = Math.max(5, Math.min(12, e.amount || 5));
    flare(p.x, p.y, p.h * 2);
    for (let i = 0; i < n; i++) {
      const c = box("cap-act__coin", p.x, p.y, 26, 26), sx = (i % 2 ? 1 : -1) * (20 + i * 9);
      anim(c, [{ transform: "scale(.4)", opacity: 0 }, { transform: `translate(${(card.x - p.x) * 0.45 + sx}px, ${(card.y - p.y) * 0.45}px) scale(1.15) rotate(180deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${card.x - p.x}px, ${card.y - p.y}px) scale(.8) rotate(360deg)`, opacity: 0 }], 520, 60 + i * 38, IO);
    }
  }
  // 건물: 하늘에서 떨어져 메달에 꽂히며 공사 먼지
  function build(layer, e) {
    const el = layer.querySelector(`[data-grp="${CSS.escape(String(e.group))}"] .cap-bldtok--${e.act}`), r = el && el.getBoundingClientRect(), im = el && el.querySelector("img");
    if (!r || !r.width || !im) return;
    const p = mid(r), k = Math.max(3.2, innerHeight * 0.2 / p.h), m = box("cap-act__b", p.x, p.y, p.w, p.h, `<img src="${JJ.esc(im.getAttribute("src"))}" alt="">`);
    hide(el, 640);
    anim(m, [{ transform: `translateY(${-p.h * 1.5}px) scale(${k})`, opacity: 0 }, { transform: `translateY(${-p.h * 1.5}px) scale(${k * 1.05})`, opacity: 1, offset: 0.35, easing: IN }, { transform: "scale(1)", opacity: 1 }], 640);
    wait(630, () => { const s = Math.max(p.h * 4.5, innerHeight * 0.26); flare(p.x, p.y, s); dust(p.x, p.y + p.h * 0.4, s * 1.25); sparks(p.x, p.y, e.act === "hotel" ? 46 : 26); snd("act-" + e.act); shake(e.act === "hotel" ? 1.2 : 0.8); });
  }
  // 공격을 예고할 때 노리는 메달이 붉게 떨림
  function threat(layer, g, e) {
    const seat = 1 - e.seat, side = seat === g.me ? ".cap-mine" : ".cap-opp";
    const list = e.group ? Array.from(layer.querySelectorAll(`${side} [data-grp="${CSS.escape(String(e.group))}"] .cap-tok`)) : [e.take, e.give].map((id) => id == null ? null : tokOf(layer, id)).filter(Boolean);
    list.forEach((el) => el.animate([{ filter: "none", translate: "0 0" }, { filter: "brightness(1.35) drop-shadow(0 0 12px rgba(255,96,60,1))", translate: "-3px 0" }, { filter: "none", translate: "3px 0" }], { duration: 360, iterations: 4, direction: "alternate", easing: "ease-in-out" }));
  }

  /* ---------- 새 기록 → 연출 하나 ---------- */
  const TYPES = ["steal", "swap", "buyout", "demolish", "defenseResult", "insured", "attack", "build", "action", "guard"];
  // 액션 카드 앞면을 첫 소식 때 미리 받아 둠 — 처음 나온 카드가 빈 종이로 떴다가 그림이 늦게 채워지지 않게
  let warm = false;
  function preload() {
    if (warm || !JJ.capitalCards || !window.CapitalCore) return;
    warm = true;
    const urls = new Set();
    CapitalCore.CARDS.forEach((c, id) => { const a = c && c.kind === "action" && JJ.capitalCards.action(CapitalCore, id); if (a) [a.card, a.card ? null : a.img].forEach((u) => u && urls.add(u)); });
    urls.forEach((u) => { const im = new Image(); im.src = u; });
  }
  function plan(fresh, g, layer, now) {
    preload();
    if (!layer || calm() || document.hidden) return null;
    const e = fresh.filter((x) => TYPES.includes(x.type) && (x.type !== "defenseResult" || x.answer === "no") && now - (x.t || 0) < 1500).pop();
    if (!e) return null;
    const t = e.type;
    const go = (fn, moves) => ({ moves: !!moves, run() { try { stage(layer); fn(); } catch (err) { console.warn(err); } } });
    if (t === "steal") { const a = grab(layer, e.card); return a && go(() => steal(layer, a), true); }
    if (t === "swap") { const a = grab(layer, e.take), b = grab(layer, e.give); return a && b && go(() => swap(layer, a, b), true); }
    if (t === "buyout") { const l = e.cards.map((id) => grab(layer, id)).filter(Boolean); return l.length ? go(() => buyout(layer, l), true) : null; }
    if (t === "demolish") {
      let a = null;
      if (e.building) {
        const el = layer.querySelector(`[data-grp="${CSS.escape(String(e.group))}"] .cap-bldtok--${e.building}`), r = el && el.getBoundingClientRect(), im = el && el.querySelector("img");
        if (r && r.width) a = { r: mid(r), src: im && im.getAttribute("src"), ring: "none" };
      } else a = grab(layer, e.card);
      return a && go(() => demolish(layer, a));
    }
    if (t === "defenseResult" || t === "insured") {
      const el = layer.querySelector(".cap-duel__card .cap-def__card"), r = el && el.getBoundingClientRect();
      if (!r || !r.width) return null;
      const card = el.cloneNode(true); card.style.setProperty("--ch", r.height + "px"); card.style.margin = "0";
      return go(() => shatter({ card, r: mid(r) }, t === "insured" ? face(layer, g, e.seat) : null, t === "insured"));
    }
    if (t === "attack") return go(() => {
      snd("whoosh"); wait(210, () => shake(0.9));
      if (e.act === "rent") rent(layer, g, e); else if (TOOL[e.act]) threat(layer, g, e);
      if (e.act === "bday") { const c = spot(layer, ".cap-duel__card, .cap-spot__card"); if (c) wait(320, () => sparks(c.x, c.y + c.h * 0.3, 60)); }
    });
    if (t === "build") return go(() => build(layer, e));
    if (t === "guard") return go(() => { const f = face(layer, g, e.seat); if (f) { flare(f.x, f.y, f.h * 2.4, 380); wait(380, () => { sparks(f.x, f.y, 44); shake(0.6); }); } });
    if (t === "action") return go(() => {
      wait(210, () => shake(e.act === "double" ? 1.4 : 0.7));
      if (e.act === "double") { const c = spot(layer, ".cap-spot__card"); if (c) wait(220, () => sparks(c.x, c.y, 70)); }
      if (e.act === "draw2") { const d = spot(layer, ".cap-deck"); if (d) { flare(d.x, d.y, d.h * 2.2, 260); wait(260, () => sparks(d.x, d.y, 26)); } }
    });
    return null;
  }
  JJ.capitalAct = { parts, plan };
})(window.JJ = window.JJ || {});
