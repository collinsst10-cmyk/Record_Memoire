/**
 * CREW MARBLE — 구매 · 건설 · 인수 창에서 이어지는 연출(지시서 15절)
 *   누름 → 창은 그대로 두고 잠금 → 확정된 기록(log)이 오면 돈이 줄고 → 카드에 도장 → 창이 닫히며 카드가 현황판으로
 * 보여 주기만 함: 수는 app.js 의 act() 한 곳으로만 보내고, 돈 · 소유권은 app.js 가 기록으로 바꿈. 기록이 안 오면 창을 풀어 다시 고르게 함
 */
(function (root) {
  const CM = root.CM, G = CM.engine, A = CM.assets, C = CM.cards, E = CM.economy, M = CM.money;
  const still = matchMedia("(prefers-reduced-motion: reduce)"), layer = document.getElementById("layer"), KINDS = { buy: 1, build: 1, acquire: 1 };
  let held = null; // { d 창, rev 누를 때의 판 번호, tm }
  const wait = (ms) => new Promise((k) => setTimeout(k, ms));

  // 창을 잠그고 결과를 기다림. 구매 창이 아니면 false(부르는 쪽이 평소처럼 닫음)
  function hold(m, rev, late) {
    const d = layer.querySelector(".deed, .hzd"); if (layer.hidden || !d || !KINDS[m.k]) return false;
    const b = d.querySelector(`footer [data-m="${m.k === "acquire" && m.card ? "acquireCard" : m.k}"]`); if (b) b.classList.add("is-hit");
    d.classList.add("is-busy"); d.querySelectorAll("button, input").forEach((x) => { x.disabled = true; });
    held = { d, rev, tm: setTimeout(() => { if (held) late(); }, 8000) }; return true;
  }
  function drop() { if (held) clearTimeout(held.tm); held = null; }

  /* 확정된 뒤: s = 바뀐 판, e = 기록, o = { to 현황판 자리, k 시간 배율(0 이면 연출 없음), snd, shut }. 이 창에서 산 것이 아니면 false */
  async function play(s, e, o) {
    if (!held) return false; const d = held.d; drop(); if (!d.isConnected) return false;
    if (!o.k || still.matches) { await wait(120); o.shut(); return true; }
    let k, fast = false; const skip = new Promise((ok) => { k = () => { fast = true; ok(); }; }); document.addEventListener("pointerdown", k, { once: true }); // 누르면 넘어감. 모두 1초 안쪽
    const po = d.querySelector(".po, .hc"), now = s.players[e.p].cash, purse = d.querySelector("[data-purse]"), hit = d.querySelector(".is-hit"), t0 = performance.now(), T = 260 * o.k;
    d.classList.add("is-paid"); if (hit) { hit.classList.add("is-ok"); hit.textContent = { buy: "구매 완료", build: CM.claim.on() ? "키우기 완료" : "건설 완료", acquire: "인수 완료" }[e.k]; }
    const g = d.querySelector(".dg"); if (g) g.outerHTML = C.group(s, e.t); const n = d.querySelector(".dn"); if (n) n.outerHTML = C.progress(s, e.t, "info", e.p); const hg = d.querySelector(".hg"); if (hg) hg.outerHTML = CM.casefile.group(s, e.t); // 이 창의 그룹 현황도 산 뒤의 모습으로
    await new Promise((ok) => { (function f() { const v = Math.min(1, (performance.now() - t0) / T); if (purse) purse.textContent = M(Math.round(now + e.amt * (1 - v) * (1 - v))); if (v < 1 && d.isConnected && !fast) requestAnimationFrame(f); else ok(); })(); setTimeout(ok, T + 200); skip.then(() => { if (purse) purse.textContent = M(now); ok(); }); });
    if (CM.claim.on() && po.matches(".hc")) { // 공포맵: 도장 대신 손자국 장면(js/claim.js)
      document.removeEventListener("pointerdown", k); await CM.claim.ready(G.idOf(e.t), e.lv || 0); const r = po.getBoundingClientRect(), show = o.claim ? o.claim({ rect: r }) : null; await Promise.resolve(); o.shut(); await show; return true; }
    const st = document.createElement("b"); st.className = "sold"; st.style.setProperty("--c", A.SEATS[e.p].color); st.textContent = e.k === "build" ? E.step("levels")[e.lv] : s.players[e.p].name + " 소유"; po.append(st); o.snd("buy", .7);
    st.animate([{ transform: "translate(-50%, -50%) rotate(-10deg) scale(2.3)", opacity: 0 }, { transform: "translate(-50%, -50%) rotate(-10deg)", opacity: 1 }], { duration: 160 * o.k, easing: "ease-in", fill: "both" });
    await Promise.race([wait(420 * o.k), skip]); if (!d.isConnected) return true;
    // 창은 닫히고 카드만 남아 현황판으로 날아감
    const r = po.getBoundingClientRect(), f = document.createElement("div"); f.className = "card-fly"; f.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;font-size:${getComputedStyle(d).fontSize}`; f.append(po.cloneNode(true)); document.body.append(f);
    d.querySelectorAll("input").forEach((x) => x.toggleAttribute("checked", x.checked)); layer.append(""); layer.classList.add("is-flown"); await Promise.resolve(); o.shut(); // 빈 글자를 넣어 feel.js 가 「닫히는 모습」을 지금 모습으로 기억하게 함
    const x = o.to[0] - r.left - r.width / 2, y = o.to[1] - r.top - r.height / 2;
    await Promise.race([f.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x * .35}px, ${y * .2 - 20}px) rotate(5deg) scale(.6)`, opacity: 1, offset: .45 }, { transform: `translate(${x}px, ${y}px) rotate(10deg) scale(${o.to[2] ? (o.to[2] * 1.1) / r.height : .1})`, opacity: o.to[2] ? .95 : .4 }], { duration: 340 * o.k, easing: "cubic-bezier(.45, 0, .7, .6)", fill: "both" }).finished.catch(() => {}), wait(900)]);
    f.remove(); document.removeEventListener("pointerdown", k); return true;
  }
  CM.buy = { hold, drop, play, KINDS, get held() { return held; } };
})(globalThis);
