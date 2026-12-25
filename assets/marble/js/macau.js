/**
 * CREW MARBLE — 마카오: 주사위 두 개의 합이 홀인지 짝인지 맞히는 화면(모양 css/macau.css, 배경 board/macau-stage.webp 는 사용자 제작)
 * 맞음 · 틀림과 금액은 엔진이 정함(기록 casino 의 lit: 0 홀 · 1 짝). 여기서는 그 결과와 같은 홀짝의 주사위를 보여 주기만 함
 *   눈은 경기 id + 기록 번호로 정해서 모든 사람 화면과 다시 그린 화면에서 같음. 진짜 주사위 두 개처럼 36가지가 고르게 나옴
 * ask 고르기 · hold 누른 뒤 창을 둔 채 기다림 · play 굴리기. 이어서 도전하는 동안 내 화면은 닫히지 않음(app.js 의 clearUI 가 keep 을 물어봄)
 */
(function (root) {
  const CM = root.CM, WORD = ["홀", "짝"];
  const PAIRS = [[], []]; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) PAIRS[(a + b) % 2 ? 0 : 1].push([a, b]);
  function faces(id, n, lit) { let h = 0x811c9dc5; for (const c of `${id}:${n}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 13), 0x45d9f3b); return PAIRS[lit][((h ^ (h >>> 16)) >>> 0) % 18]; }
  if (typeof module === "object" && module.exports) { module.exports = { faces, PAIRS }; return; }

  const E = CM.economy, A = CM.assets, M = CM.money, esc = CM.cards.esc, layer = document.getElementById("layer"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (q) => layer.querySelector(q), here = () => !layer.hidden && !layer.classList.contains("is-out") && !!$(".mc");
  let held = 0, next = false, run = 0; // held 누른 뒤 결과를 기다리는 타이머 · next 맞혀서 이어서 물어볼 차례 · run 지금 연출의 번호(다른 경기로 옮기면 앞 연출은 손대지 않음)
  const face = (f) => `background-position:${(f % 6) * 20}% ${Math.floor(f / 6) * 25}%`;
  const text = (big, sub) => `<strong>${big}</strong><span>${sub}</span>`;

  // q: { bet 건 돈, step 맞힌 횟수, win 지금 멈추면 받을 돈 } · on = 고를 수 있음 · cash 가진 돈 · who 구경할 때 하는 사람 이름
  function html(q, on, head, cash, who) {
    const mult = E.macau.mult, now = q.step ? q.bet * mult[q.step - 1] : q.bet;
    const step = (k, n, m) => `<li class="t${k} ${k < q.step ? "is-done" : k === q.step ? "is-at" : k === q.step + 1 ? "is-next" : ""}"><i>${m ? m + "배" : "건 돈"}</i><b>${M(n)}</b></li>`;
    const pick = (k) => `<button class="mc__k mc__k--${k}" ${on ? `data-odd="${k}"` : "disabled"} aria-label="${WORD[k]}, 합이 ${k ? "짝수" : "홀수"}"><b>${WORD[k]}</b></button>`;
    return `<article class="mc" data-lv="${q.step}" style="--bg:url(${new URL(A.macauStage, location.href)});--dice:url(${new URL(A.dice.src, location.href)})"><header><p class="mc__n">마카오 홀짝${who ? ` · ${esc(who)}` : ""}</p><p class="mc__m" aria-live="polite">${head}</p></header>
      <ol class="mc__l">${step(0, q.bet)}${mult.map((m, i) => step(i + 1, q.bet * m, m)).join("")}</ol>
      <div class="mc__t">${pick(0)}<div class="mc__d"><div class="mc__o"><i style="${face(20)}"></i><i style="${face(12)}"></i></div><p class="mc__p"><small>${on && !q.step ? "걸 돈" : "지금 걸린 돈"}</small><b>${M(now)}</b></p></div>${pick(1)}</div>
      <footer>${on ? `<button class="bt${q.step ? " bt--go" : ""}" data-m="pass">${q.step ? `${M(q.win)} 받기` : "패스"}</button>${q.step ? "" : `<small>가진 돈 ${M(cash)}</small>`}` : ""}</footer><span class="clk"></span></article>`;
  }
  // 이미 떠 있으면 배경은 그대로 두고 안쪽만 바꿈
  function put(open, h) { if (!here()) return open(h, "is-mc"); const t = document.createElement("template"); t.innerHTML = h; const a = $(".mc"); const n = t.content.firstElementChild; a.className = "mc is-same"; a.dataset.lv = n.dataset.lv; a.replaceChildren(...n.childNodes); }
  function ask(s, q, open) {
    next = false; run++; const mult = E.macau.mult, win = `<b>${M(q.bet * mult[q.step])}</b>`;
    put(open, html(q, true, q.step ? text("맞혔어요! 한 번 더 할까요?", `또 맞히면 ${win}, 틀리면 ${M(q.win)}이 모두 사라져요`) : text("주사위 두 개의 합, 홀일까 짝일까?", `맞히면 ${win}, 틀리면 건 돈 ${M(q.bet)}을 잃어요`), s.players[s.turn].cash));
  }
  function mark(k) { layer.querySelectorAll(".mc__k").forEach((b, i) => { b.disabled = true; b.classList.toggle("is-pick", i === k); b.classList.toggle("is-not", i !== k); }); }
  // 고른 뒤: 창을 그대로 두고 잠금. 그만두기(pass)나 다른 창이면 false
  function hold(m, late) {
    if (m.k !== "casino" || !here()) return false; mark(m.pick); const b = $("footer .bt"); if (b) b.disabled = true;
    clearTimeout(held); held = setTimeout(() => { if (held) { drop(); late(); } }, 8000); return true;
  }
  function drop() { clearTimeout(held); held = 0; next = false; run++; }
  // 닫지 않고 둘 때. 이어서 물어볼 차례가 아니면 next 를 버림
  function keep(s, mine) { if (next && !(mine && s && s.pend && s.pend.k === "casino")) next = false; return !!held || next; }

  // 주사위: 양옆에서 굴러 들어와 두 번 튀고 멈춤. t 0~1
  const HOP = [[0, .5, 1], [.5, .8, .42], [.8, 1, .13]];
  function pose(el, k, t, v) {
    const h = HOP.find((x) => t <= x[1]) || HOP[2], m = Math.min(1, (t - h[0]) / (h[1] - h[0])), up = t >= 1 ? 0 : Math.sin(Math.PI * m) * h[2], x = (1 - t) * (1 - t) * (k ? 1 : -1) * 2.6;
    el.style.cssText = face(t >= .8 ? v - 1 : 6 + (Math.floor(34 * (1 - Math.pow(1 - t, 1.8))) + k * 9) % 24) + `;transform:translate(${x.toFixed(3)}em,${(-up * 1.15).toFixed(3)}em) rotate(${((1 - t) * (k ? 50 : -50)).toFixed(1)}deg)`;
  }
  function roll(dice, v, ms, snd) {
    return new Promise((ok) => { let hits = 0; const t0 = performance.now(); (function f() { const t = Math.min(1, (performance.now() - t0) / ms); if (!dice[0].isConnected || dice[0].dataset.end) return ok(); dice.forEach((d, k) => pose(d, k, Math.max(0, Math.min(1, t * 1.08 - k * .08)), v[k])); while (hits < 3 && t >= HOP[hits][1]) snd("dice", [.75, .5, .3][hits], 1 + hits++ * .12); if (t < 1) requestAnimationFrame(f); else ok(); })(); });
  }
  // 맞힌 순간: 단계(1~3)가 오를수록 글자 · 빛살 · 금화 · 흔들림 · 소리가 커짐. 3단계는 금화가 비처럼 쏟아짐
  const BOOM = [null, { n: 12, far: 11, ms: 1100, snd: [["good", .5], ["coin", .5]] }, { n: 30, far: 17, ms: 1500, shake: 5, snd: [["gold", .6], ["coinBig", .6]] }, { n: 80, far: 24, ms: 2700, shake: 11, snd: [["win", .7], ["coinBig", .8], ["firework", .6, 450], ["firework", .6, 1050]] }];
  function boom(a, lv, m, k, snd) {
    const b = BOOM[lv], w = document.createElement("div"), R = Math.random; w.className = `mc__w w${lv}`; w.innerHTML = `<u></u><strong>${m}배!</strong>`; a.append(w); a.classList.add("is-boom"); a.dataset.lv = lv;
    b.snd.forEach(([n, v, t]) => (t ? setTimeout(() => a.isConnected && snd(n, v), t / k) : snd(n, v))); if (still) return; if (b.shake && CM.stage) CM.stage.shake(b.shake);
    if (b.shake) a.animate([0, 1, -1, .6, -.4, 0].map((x) => ({ backgroundPositionX: `calc(50% + ${x * b.shake}px)` })), { duration: 380 });
    for (let i = 0; i < b.n; i++) {
      const c = document.createElement("s"), rain = lv === 3 && i > 24, t = R() * 6.28, d = b.far * (.45 + R() * .55), x = Math.cos(t) * d * 1.5, y = Math.sin(t) * d * .8, z = .6 + R() * .7, end = { duration: (rain ? 1300 + R() * 700 : 800 + lv * 150) / k, delay: rain ? R() * 1300 / k : 0, easing: rain ? "linear" : "cubic-bezier(.15, .7, .4, 1)" }; w.append(c);
      const at = (X, Y, turn, o) => ({ transform: `translate(${X}em, ${Y}em) scale(${z}) rotateY(${turn}deg)`, opacity: o });
      c.animate(rain ? [at((R() - .5) * 56, -18, 0, 1), at((R() - .5) * 56, 24, 1080, 1)] : [at(0, 0, 0, 1), Object.assign(at(x, y, 540, 1), { offset: .65 }), at(x * 1.1, y + 5, 900, 0)], end);
    }
  }
  // o: { open, shut, sleep, snd, rate, mine 내가 고른 것 }
  async function play(s, e, o) {
    drop(); const id = run, mult = E.macau.mult, w = WORD[e.pick], win = e.lost * mult[e.step - 1], v = faces(s.id, e.n, e.lit), sum = v[0] + v[1];
    put(o.open, html({ bet: e.lost, step: e.step - 1, win: 0 }, false, text(`${w}에 걸었어요`, `합이 ${e.pick ? "짝수" : "홀수"}면 <b>${M(win)}</b>`), 0, o.mine ? "" : s.players[e.p].name)); mark(e.pick);
    const a = $(".mc"), dice = [...a.querySelectorAll(".mc__o i")], ms = (950 + e.step * 300) / o.rate; /* 걸린 돈이 클수록 오래 굴러 조마조마하게 */ if (!o.mine) await o.sleep(500); // 구경하는 사람은 무엇을 골랐는지 먼저 봄
    if (!still) { a.classList.add("is-roll"); await Promise.race([roll(dice, v, ms, o.snd), o.sleep(1150 + e.step * 300)]); } if (id !== run) return; dice.forEach((d, k) => { d.dataset.end = 1; pose(d, k, 1, v[k]); }); // 넘기거나 화면이 느려도 끝 모습은 같음
    a.classList.remove("is-roll"); $(".mc__p").innerHTML = `<small>${v[0]} + ${v[1]} =</small><b>${sum}</b><em>${WORD[e.lit]}</em>`; $(".mc__p").classList.add("is-sum"); layer.querySelectorAll(".mc__k")[e.lit].classList.add("is-lit"); await o.sleep(480);
    if (id !== run) return; const last = e.ok && e.step === mult.length; a.classList.add(e.ok ? "is-ok" : "is-no"); if (e.ok) boom(a, e.step, mult[e.step - 1], o.rate, o.snd); else o.snd("bad", .55);
    $(".mc__m").innerHTML = e.ok ? text(last ? "잭팟!" : `${WORD[e.lit]}! 맞혔어요`, `<b>${M(e.win)}</b>${last ? "을 받아요" : "이 됐어요"}`) : text(`${WORD[e.lit]}이에요, 아쉬워요`, e.step > 1 ? `걸린 돈 ${M(e.lost * mult[e.step - 2])}이 모두 사라졌어요` : `건 돈 ${M(e.lost)}을 잃었어요`);
    if (e.ok) layer.querySelectorAll(".mc__l li").forEach((li, k) => { li.className = `t${k} ` + (k < e.step ? "is-done" : k === e.step ? "is-at is-new" : ""); });
    await o.sleep(e.ok ? BOOM[e.step].ms : 1500); if (id === run && e.ok && !last && o.mine) next = true; else if (id === run) o.shut();
  }
  CM.macau = { ask, hold, drop, keep, play, faces, get held() { return !!held; } };
})(globalThis);
