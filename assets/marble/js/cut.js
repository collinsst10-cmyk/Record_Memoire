/**
 * CREW MARBLE — 짧은 컷신: 인기 여행지 지정 · 올림픽 개최 · 추격전 시작(사용자 2026-12-28 「컷신이 필요한 곳은 넣어도됨」 「독보적인 1등이 정해지면 그것도 뭔가의 연출이나 효과를 넣어줘」)
 *   판 위로 황동 테를 두른 에나멜 띠가 지나가고, 왼쪽에 그림(도시 카드 · 경기장 · 포스터), 오른쪽에 글자. 2초 안팎, 누르면 넘어감(stage.js)
 *   hot   도시 카드 세 장이 차례로 꽂히며 주황빛이 켜짐
 *   oly   경기장이 솟고 개최 도시 카드 · 연 사람이 그 앞에
 *   chase 1등의 얼굴이 담긴 포스터가 붙음. 놀리는 말은 쓰지 않음
 * 규칙 · 상태는 모름. 부르는 것은 app.js, 모양은 css/cut.css, 길이는 js/tempo.js 의 cut. 자주 일어나는 일에는 쓰지 말 것
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)"), LEN = 2200; // css/cut.css 가 이 길이에 맞춰 적혀 있음
  const FLAME = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff3cf" d="M12.8 2c1.4 4.4 6.7 6.6 6.7 12 0 4.700-3.300 8-7.500 8s-7.500-2.900-7.500-7.200c0-3.100 1.900-4.600 2.700-7.600 1.500.9 2.500 2.200 2.900 3.800C11.900 8.600 12.700 5.400 12.800 2z"/><path fill="#ff9d2e" d="M12.200 12c.7 2.200 3.100 3 3.100 5.500a3.300 3.300 0 0 1-6.600 0c0-1.700 1.100-2.500 1.500-3.900.7.300 1.100.8 1.300 1.400.500-.9.700-1.900.7-3z"/></svg>`;
  const MEDAL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffe9a8" d="M5 2h4.500l3.500 7-3 2z"/><path fill="#fffdf0" d="M19 2h-4.500L11 9l3 2z"/><circle cx="12" cy="15.500" r="6.500" fill="#ffd14d"/><path fill="#a86d10" d="m12 11.500 1.200 2.600 2.800.3-2.100 1.900.6 2.800-2.500-1.400-2.500 1.400.6-2.800L8 14.400l2.800-.3z"/></svg>`;
  /** o = { kind, small, title, pills: [글], cards: [{ src, name }], who: [얼굴 그림], names, ms } */
  async function cut(o) {
    const ST = CM.stage; if (D.hidden) return ST.wait(500); if (still.matches) return CM.pop.shout(o.title, { sub: [o.small, ...o.pills].filter(Boolean).join(" · "), ms: 1300 });
    D.querySelectorAll(".cut").forEach((x) => x.remove()); const el = D.createElement("div"), k = o.kind, card = (c, i, n) => `<figure style="--i:${i};--p:${i - (n - 1) / 2}"><img src="${c.src}" alt=""><figcaption>${c.name}</figcaption></figure>`;
    el.className = `cut is-${k}`; el.setAttribute("role", "status");
    const art = k === "chase" ? `<div class="cut__po${o.who.length > 1 ? " is-two" : ""}"><small>현상금</small><p>${o.who.map((s) => `<img src="${s}" alt="">`).join("")}</p><b>${o.names}</b></div><i class="cut__hit"></i>`
      : k === "oly" ? `<i class="cut__ray"></i><img class="cut__st" src="${o.place}" alt="">${o.cards.map((c, i) => card(c, i, 1)).join("")}<img class="cut__me" src="${o.who[0]}" alt="">` : o.cards.map((c, i) => card(c, i, o.cards.length)).join("");
    el.innerHTML = `<div class="cut__b"><i class="cut__sh"></i><div class="cut__a">${art}</div><div class="cut__t"><small>${o.small}</small><strong>${k === "hot" ? FLAME : k === "oly" ? MEDAL : ""}<b>${o.title}</b></strong><div>${o.pills.map((p, i) => `<span style="--i:${i}">${p}</span>`).join("")}</div></div></div>`;
    await Promise.race([Promise.all([...el.querySelectorAll("img")].map((im) => im.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 400))]);
    D.body.append(el); const rate = LEN / o.ms; el.getAnimations({ subtree: true }).forEach((v) => { v.playbackRate = rate; });
    const jobs = (o.beats || []).map(([t, f]) => setTimeout(f, t / rate)); await ST.wait(o.ms); jobs.forEach(clearTimeout); el.classList.add("is-out"); setTimeout(() => el.remove(), 320); await ST.wait(180);
  }
  CM.cut = cut;
})(globalThis);
