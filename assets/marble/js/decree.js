/**
 * CREW MARBLE — 학생자치회가 정책을 실시하는 장면(사용자 2027-01-02 「연출 세련되게해」)
 *   enact 공고문이 판 가운데에 척 붙음 → 도장이 내려와 쾅(멈칫 · 소리 · 진동 · 흔들림이 한순간) → 정책 색의 빛이 판을 쓸고 지나감 → 공고문이 줄어들며 왼쪽 위 표시로 날아감(바로 끝나는 정책은 위로 사라짐)
 *   deal 한 바퀴를 돌면 새 정책 두 장이 말에서 튀어나와 내 현황판 옆 「정책」 단추로 들어감
 * 규칙 · 상태는 모름. 부르는 것은 app.js, 그림 · 이름은 town.js, 모양은 css/decree.css. 모두 더해 1.8초 안쪽, 판을 누르면 넘어감
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)"), POP = "cubic-bezier(.2, 1.35, .4, 1)", IN = "cubic-bezier(.6, 0, .9, .4)";
  const add = (cls, html = "") => { const e = D.createElement("div"); e.className = cls; e.innerHTML = html; D.body.append(e); return e; };
  const TOOL = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="dcw" x1="0" x2="1"><stop stop-color="#7a4424"/><stop offset=".35" stop-color="#d08a4e"/><stop offset="1" stop-color="#5f3218"/></linearGradient></defs><path d="M50 4c12 0 19 8 19 18 0 11-9 15-9 28 0 8 4 11 10 13v13H30V63c6-2 10-5 10-13 0-13-9-17-9-28C31 12 38 4 50 4z" fill="url(#dcw)"/><path d="M16 74h68q5 0 5 5v9H11v-9q0-5 5-5z" fill="url(#dcw)"/><path d="M13 88h74v7H13z" fill="#b71c2b"/></svg>`;
  // o = { id, title, who, lasts, rate, plain, snd, buzz, chip: 표시를 돌려주는 함수, on: 도장이 찍히는 순간에 부를 것 }
  // 그림을 먼저 받아 두기(늦으면 0.3초까지만 기다림)
  const ready = (ids) => Promise.race([Promise.all(ids.map((id) => { const u = (CM.town.picOf(id).match(/src="([^"]+)/) || [])[1]; if (!u) return 0; const im = new Image(); im.src = u; return im.decode ? im.decode().catch(() => {}) : 0; })), new Promise((r) => setTimeout(r, 300))]);
  async function enact(o) {
    const T = CM.town, a = T.AGENDA[o.id], k = o.rate || 1, calm = o.plain || still.matches, wait = (ms) => CM.stage.wait(ms / k), go = (e, f, ms, x) => e.animate(f, { duration: ms / k, fill: "both", easing: POP, ...x });
    await ready([o.id, "stamp"]);
    const dim = add(`dc__d ${a.good ? "is-good" : "is-bad"}`), el = add(`dc ${a.good ? "is-good" : "is-bad"}`, `<div class="dc__p"><em>${o.who}</em><u>${T.picOf(o.id)}</u><b>${CM.maps.money(o.title)}</b><small>${CM.maps.money(a.say)}</small><i class="dc__s">실시</i></div><div class="dc__t">${T.picOf("stamp") || TOOL}</div>`);
    el.setAttribute("role", "status"); const [p, seal, tool] = [".dc__p", ".dc__s", ".dc__t"].map((q) => el.querySelector(q)), gone = () => { el.remove(); dim.remove(); };
    try {
      if (calm) { seal.style.opacity = 1; tool.remove(); o.snd("stamp", .5); o.on(); await wait(900); return; }
      go(dim, [{ opacity: 0 }, { opacity: 1 }], 200, { easing: "ease-out" }); go(p, [{ transform: "translateY(-46vh) rotate(-9deg) scale(1.12)", opacity: 0 }, { opacity: 1, offset: .35 }, { transform: "rotate(-1.5deg)" }], 300); o.snd("fly", .35); await wait(210); o.snd("card", .6); await wait(330); // 읽을 틈 = 도장 앞의 조용한 틈
      go(tool, [{ transform: "translate(26%, -150%) rotate(20deg)", opacity: 0 }, { opacity: 1, offset: .3 }, { transform: "translate(8%, -62%) rotate(9deg)", offset: .62, easing: IN }, { transform: "none" }], 300, { easing: "ease-out" }); await wait(300);
      o.snd("stamp", .8); o.snd("thud", .5, a.good ? 1.1 : .8); o.buzz(28); CM.stage.shake(a.good ? 5 : 8); seal.style.opacity = 1; go(p, [{ transform: "rotate(-1.5deg) scale(.955)" }, { transform: "rotate(-1.5deg)" }], 260); o.on(); const chip = o.lasts ? o.chip() : null; if (chip) chip.style.opacity = 0;
      await wait(90); go(tool, [{ transform: "none" }, { transform: "translate(40%, -150%) rotate(24deg)", opacity: 0 }], 260, { easing: IN }); const sweep = add(`dc__w ${a.good ? "is-good" : "is-bad"}`); go(sweep, [{ transform: "translateX(-75%)" }, { transform: "translateX(75%)" }], 620, { easing: "ease-in-out" }).finished.catch(() => {}).then(() => sweep.remove()); o.snd(a.good ? "good" : "bad", .4); await wait(640);
      const to = chip && chip.getBoundingClientRect(), at = p.getBoundingClientRect(); go(dim, [{ opacity: 1 }, { opacity: 0 }], 260, { easing: "ease-out" });
      if (to && to.width) { go(p, [{ transform: "rotate(-1.5deg)" }, { transform: `translate(${to.left + to.width / 2 - at.left - at.width / 2}px, ${to.top + to.height / 2 - at.top - at.height / 2}px) scale(${(to.width / at.width * .7).toFixed(3)})`, opacity: .2 }], 280, { easing: IN }); await wait(270); chip.style.opacity = ""; chip.classList.remove("is-in"); void chip.offsetWidth; chip.classList.add("is-in"); o.snd("pop", .4); }
      else { go(p, [{ transform: "rotate(-1.5deg)", opacity: 1 }, { transform: "translateY(-9vh) scale(.94)", opacity: 0 }], 240, { easing: "ease-in" }); await wait(200); }
    } finally { const c = o.chip(); if (c) c.style.opacity = ""; gone(); }
  }
  // o = { list, lv, from: 말 자리, to: 단추, rate, snd }
  async function deal(o) {
    const T = CM.town, k = o.rate || 1, r = o.to.getBoundingClientRect(), x1 = r.left + r.width / 2, y1 = r.top + r.height / 2, [x0, y0] = o.from, wait = (ms) => CM.stage.wait(ms / k); if (still.matches) return wait(300); await ready(o.list); const side = 10 + 70 * o.list.length, mx = Math.max(side, Math.min(innerWidth - side, x0)), my = Math.min(innerHeight * .56, y0 - 60);
    const cards = o.list.map((id, i) => { const c = add(`dl ${T.AGENDA[id].good ? "is-good" : "is-bad"}`, `<u>${T.picOf(id)}</u><b>${CM.maps.money(T.title(id, o.lv))}</b>`), d = (i - (o.list.length - 1) / 2) * 2, hold = `translate(${mx + d * 70}px, ${my}px) translate(-50%, -50%) rotate(${d * 5}deg)`; setTimeout(() => o.snd("card", .5), i * 90 / k);
      c.animate([{ transform: `translate(${x0}px, ${y0}px) translate(-50%, -50%) scale(.2)`, opacity: 0, easing: POP }, { transform: hold, opacity: 1, offset: .24 }, { transform: hold, opacity: 1, offset: .76, easing: IN }, { transform: `translate(${x1}px, ${y1}px) translate(-50%, -50%) scale(.16)`, opacity: .3 }], { duration: 1180 / k, delay: i * 90 / k, fill: "both" }); return c; });
    await wait(1180 + 90 * (o.list.length - 1)); cards.forEach((c) => c.remove()); o.snd("pop", .5); o.to.animate([{ scale: 1 }, { scale: 1.28 }, { scale: 1 }], { duration: 260, easing: "ease-out" });
  }
  CM.decree = { enact, deal };
})(globalThis);
