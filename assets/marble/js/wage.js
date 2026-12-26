/**
 * CREW MARBLE — 월급 받는 순간: START 에서 금빛 기둥이 솟고 원화 뭉치가 분수처럼 튀어 올라 내 현황판으로 쏟아짐(사용자 「월급 받는 효과 확실히 주고」 2026-12-26)
 * 규칙 · 상태는 모름. 부르는 것은 app.js 의 salary, 큰 글자 · 지폐 그림은 js/pop.js, 모양은 css/wage.css. 판을 누르면 넘어감
 *   o = { at: START 자리, to: 현황판 자리, seat, amt · extra: 금액 글, lap: 마친 바퀴(많을수록 뭉치도 많음), big: 큰 글자까지(내 월급), rate, snd, land(): 첫 뭉치가 닿는 순간 }
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)");
  async function wage(o) {
    const wait = (ms) => CM.stage.wait(ms / o.rate), el = D.querySelector(`#plates [data-k="${o.seat}"]`), u = parseFloat(getComputedStyle(D.documentElement).getPropertyValue("--u")) || 40, [x0, y0] = o.at, [x1, y1] = o.to; let paid = false;
    const land = () => { if (paid) return; paid = true; o.land(); o.snd("coinBig", .55); if (el) { el.classList.add("is-wage"); setTimeout(() => el.classList.remove("is-wage"), 1100); } };
    if (D.hidden || still.matches) { land(); return wait(300); }
    const n = Math.min(26, (o.big ? 9 : 5) + o.lap * (o.big ? 4 : 2)), box = D.createElement("div"); box.className = "coins wg"; box.style.cssText = `--s:${Math.max(32, u * .92)}px;--x:${x0}px;--y:${y0}px;--w:${u * 2.2}px`; box.innerHTML = '<u class="wg__p"></u><u class="wg__r"></u><u class="wg__r"></u>'; D.body.append(box); o.snd("coin", .6);
    const UP = 430, FLY = 620, gap = Math.min(48, 620 / n), side = Math.sign(x1 - x0) || 1;
    for (let i = 0; i < n; i++) { // 솟구침(부채꼴) → 잠깐 떠 있음 → 현황판으로 빨려 듦
      const c = D.createElement("i"), a = (i * .618 % 1 - .5) * 2, px = x0 + a * u * 2.7, py = y0 - u * (2 + (i * .382 % 1) * 1.7), F = [], N = 14, k = UP / (UP + FLY); c.className = "cn"; box.append(c);
      for (let s = 0; s <= N; s++) { const t = s / N; let x, y, z; if (t < k) { const v = t / k, e = 1 - Math.pow(1 - v, 2.4); x = x0 + (px - x0) * e; y = y0 + (py - y0) * e; z = .45 + .75 * e; } else { const v = (t - k) / (1 - k), e = v * v * (1.6 - .6 * v); x = px + (x1 - px) * e; y = py + (y1 - py) * e - Math.sin(e * Math.PI) * u * .9; z = 1.2 - .55 * e; } F.push({ transform: `translate(${x}px, ${y}px) rotate(${a * 40 + t * 80 * side}deg) scale(${z})`, opacity: s ? 1 : 0 }); }
      c.animate([{ backgroundPositionX: "0%" }, { backgroundPositionX: "106.667%" }], { duration: 560 + (i % 4) * 90, delay: -i * 130, iterations: Infinity, easing: "steps(16)" });
      c.animate(F, { duration: (UP + FLY) / o.rate, delay: i * gap / o.rate, fill: "both" }).onfinish = () => { c.remove(); land(); if (i % 2 === 0) { const g = D.createElement("i"); g.className = "gl"; g.style.cssText = `left:${x1}px;top:${y1}px`; box.append(g); } if (i % 4 === 2) o.snd("coin", .3, 1 + i * .02); };
    }
    const all = UP + FLY + n * gap; setTimeout(() => box.remove(), all / o.rate + 700);
    const word = o.big ? CM.pop.shout(`월급 +${o.amt}`, { icon: "coin", sub: o.extra ? `투자자 보너스 +${o.extra} 포함` : `${o.lap}바퀴 완주`, ms: Math.max(1450, all) }) : wait(all * .8); await word; if (!paid) land(); // 눌러서 넘기면 돈은 바로
  }
  CM.wage = wage;
})(globalThis);
