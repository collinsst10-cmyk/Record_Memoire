/**
 * CREW MARBLE — 알림의 손맛: 상자와 설명 글 대신 글자 · 그림 · 금화로 보여 줌(사용자 2026-12-26 「조잡하다. 뭔가 게임성 있게」)
 *   shout  크게: 판 가운데 바다 위에 큰 글자가 쿵(내 차례 · 더블 · 환급 …). 칸을 덮지 않음
 *   stamp  중간: 그 사람 현황판에 찍히는 도장(휴식 · 방어 · 돈 부족 …). 넷이 함께 떠도 자리가 겹치지 않음
 *   coins  금화가 실제로 돈이 가는 곳까지 날아감. 판 가운데를 지나지 않게 휘어서
 * shout 의 cls = 모양을 바꾸는 이름(황금찬스)
 * 규칙 · 상태는 모름. 부르는 것은 app.js, 모양은 css/pop.css. 말은 여덟 글자 안쪽으로
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)"), X = { rate: () => 1 };
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICON = {
    clock: svg('<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1.3 4.5v6.3l4.6 2.7 1.3-2.2-3.3-1.9V6.5z"/>'),
    hammer: svg('<path d="M12.5 2.5l6 6-2.1 2.1-1-.5-2.7 2.7 8 7.4-2.3 2.3-7.5-8-2.7 2.7.5 1-2.1 2.1-5.5-5.5L3.2 12.7l1 .5L9.9 7.5l-.5-1z"/>'),
    empty: svg('<path fill-rule="evenodd" d="M4 5h14v2.5h3v12H4A2.5 2.5 0 0 1 1.5 17V7.5A2.5 2.5 0 0 1 4 5zm12.5 7a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z"/>'),
    card: svg('<path fill-rule="evenodd" d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm5 5l-3 5 3 5 3-5z"/>'),
    star: svg('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z"/>'),
    home: svg('<path d="M12 3l10 8.5h-3V21h-5v-6h-4v6H5v-9.5H2z"/>'), coin: '<i class="cn"></i>',
  };
  const art = (i) => (i ? `<span class="md">${ICON[i] || `<img src="${i}" alt="">`}</span>` : ""), wait = (ms) => CM.stage.wait(ms);
  const word = (t) => `<b aria-label="${t.replace(/"/g, "")}">${[...t].map((c, i) => (c === " " ? "<s></s>" : `<i data-t="${c}" style="--i:${i}">${c}</i>`)).join("")}</b>`;

  const ART = { "더블!": "double", "잭팟!": "jackpot", "방어 성공!": "block", "컬러 독점!": "mono", "내 차례!": "turn", "도시 교환!": "swap", "세금!": "tax", "마지막 라운드!": "last", "통행료 폭탄!": "toll", "인수!": "buyout", "역전!": "first" }, HZ = { "이용료 폭탄!": "toll", "땅 교환!": "swap" } /* 공포맵에서 바뀐 말도 같은 그림 */, key = (t) => ART[t] || (CM.maps.now === "horror" && HZ[t]), pic = (t) => (key(t) ? `<img class="wd" src="${CM.assets.art(key(t))}" alt="${t}">` : word(t)); // 사용자가 만든 글자 그림. 없는 말은 같은 느낌의 글자(css/pop.css)
  setTimeout(() => Object.values(ART).forEach((k) => { new Image().src = CM.assets.art(k); }), 3000); if (D.fonts) D.fonts.load('40px "Black Han Sans"', "더블").catch(() => {});

  // 글자 하나 + 짧은 설명 한 줄만(둥근 아이콘 · 빛살을 다시 넣지 말 것 — 사용자 2026-12-26 「조잡해」). 색은 모두 금색.
  // { word: 낱말 그림(assets.js 의 WORDS)이 위, 글은 그 아래, sub, small: 자주 뜨는 말은 작게, ms }. 진행을 ms 만큼 기다림
  async function shout(t, o = {}) { t = CM.maps.money(t); // 글자 그림이 없는 말(용원 「이용료 폭탄!」)은 글자로
    D.querySelectorAll(".shout").forEach((x) => x.remove()); const e = D.createElement("div"); e.className = `shout${t.length > 5 ? " is-long" : ""}${o.word ? " is-word" : ""}${o.small ? " is-small" : ""}${o.cls ? " " + o.cls : ""}`;
    e.setAttribute("role", "status"); e.innerHTML = `${o.sub ? `<small>${o.sub}</small>` : ""}<div>${o.word ? CM.assets.word(o.word, "") : ""}${pic(t)}</div>`; D.body.append(e); await wait((o.ms || 900) / X.rate()); e.classList.add("is-out"); setTimeout(() => e.remove(), 260);
  }
  function stamp(k, t, o = {}) {
    const el = D.querySelector(`#plates [data-k="${k}"]`); if (!el) return; el.querySelectorAll(".stamp").forEach((x) => x.remove()); const e = D.createElement("div"); e.className = `stamp is-${o.tone || "gold"}`; e.innerHTML = `${art(o.icon)}<b>${t}</b>`; el.append(e); setTimeout(() => e.remove(), 1700);
    if (!still.matches) el.animate([{ translate: "0 0" }, { translate: "0 3px", offset: .3 }, { translate: "0 -1px", offset: .6 }, { translate: "0 0" }], { duration: 260, delay: 130 });
  }
  // 배수 통행료: 그 칸 위에 「2배 · 3배 · 4배」가 크게 쿵(사용자 제작 그림, scripts/marble/multart.py). kind 0 핫플레이스 · 1 올림픽 · 2 그 밖
  function mult(x, y, k, kind, u) {
    if (k < 2 || k > 4 || k % 1) return; const w = Math.max(120, u * 3.1), h = w * 100 / 132, e = D.createElement("div"); e.className = "mlt"; e.setAttribute("role", "img"); e.setAttribute("aria-label", `통행료 ${k}배`);
    e.style.cssText = `width:${w}px;left:${Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, x))}px;top:${Math.max(h / 2 + 8, y - u * 2.1)}px;background-position:${(k - 2) * 50}% ${kind * 50}%;animation-duration:${1500 / X.rate()}ms`; D.body.append(e); setTimeout(() => e.remove(), 1500 / X.rate());
  }
  // 돈(원화 뭉치): 화면 자리에서 화면 자리로. 가운데에서 바깥쪽으로 휜 길
  function coins(x0, y0, x1, y1, n = 9, ms = CM.tempo.coins) {
    if (D.hidden || still.matches) return wait(80); n = Math.max(3, Math.round(n * .6)); const css = getComputedStyle(D.documentElement), cx = parseFloat(css.getPropertyValue("--mx")) || innerWidth / 2, cy = parseFloat(css.getPropertyValue("--my")) || innerHeight / 2, u = parseFloat(css.getPropertyValue("--u")) || 40;
    const T = Math.max(ms, 640) / X.rate(), dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; let nx = -dy / len, ny = dx / len; const side = (mx - cx) * nx + (my - cy) * ny; if (Math.abs(side) < u ? ny > 0 : side < 0) { nx = -nx; ny = -ny; } // 가운데를 지나는 길이면 위쪽으로
    const bow = len * (Math.abs(side) < u * 2 ? .52 : .26), size = Math.max(34, u * .96), box = D.createElement("div"); box.className = "coins"; box.style.setProperty("--s", size + "px"); D.body.append(box);
    for (let i = 0; i < n; i++) {
      const c = D.createElement("i"), w = (Math.random() - .5) * u * 1.1, h = (Math.random() - .5) * u * .8, b = bow * (.85 + Math.random() * .3), qx = mx + nx * b, qy = my + ny * b, F = []; c.className = "cn"; box.append(c);
      for (let s = 0; s <= 10; s++) { const v = s / 10, r = 1 - v, sp = Math.sin(v * Math.PI); F.push({ transform: `translate(${r * r * x0 + 2 * r * v * qx + v * v * x1 + w * sp}px, ${r * r * y0 + 2 * r * v * qy + v * v * y1 + h * sp}px) rotate(${(i * 47) % 70 - 35 + v * 60}deg) scale(${.7 + .5 * sp})`, opacity: v < .1 ? v * 10 : 1 }); }
      c.animate([{ backgroundPositionX: "0%" }, { backgroundPositionX: "106.667%" }], { duration: 620 + (i % 4) * 80, delay: -i * 130, iterations: Infinity, easing: "steps(16)" }); const a = c.animate(F, { duration: T, delay: i * 60 / X.rate(), easing: "cubic-bezier(.45, .05, .55, .95)", fill: "both" }); a.onfinish = () => { c.remove(); };
    }
    setTimeout(() => box.remove(), T + n * 60 + 700); return wait(T);
  }
  CM.pop = Object.assign(X, { mult, shout, stamp, coins, ICON });
})(globalThis);
