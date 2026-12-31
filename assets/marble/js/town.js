/**
 * CREW MARBLE — 용원 맵의 모서리 창: 동부도서관의 책(book · 이름과 능력 글) · 헬스 404 의 연타(mash). 규칙과 숫자는 economy.js 의 books · gym, 진행은 engine.js. 모양은 css/town.css
 *   mash 는 첫 번째 누름부터 시간을 재고, 끝나면 done(누른 횟수). 창이 사라지면(시간이 지나 저절로 넘어감) 조용히 그만둠
 */
(function (root) {
  const CM = root.CM, A = CM.assets, E = CM.economy, M = (n) => CM.money(n), esc = CM.cards.esc, D = document, half = (v) => (v === .5 ? "반값" : `${Math.round((1 - v) * 100)}% 할인`);
  const BOOKS = {
    comic: ["만화책", "주사위를 바로 한 번 더 굴려요"],
    econ: ["경제책", `다음에 사는 땅이 ${half(E.books.econ)}이에요`],
    sci: ["과학책", `다음에 짓는 건물이 ${half(E.books.sci)}이에요`],
    math: ["수학책", `다음에 받는 통행료가 ${E.books.math}배예요`],
    hero: ["위인전", "다음에 낼 통행료를 안 내요"],
  };
  const pic = (id) => `town/${id}.webp?v=1`, name = (id) => BOOKS[id][0];
  // 책 한 권이 펼쳐 나와 능력을 알림. 누르면 바로 넘어감
  async function book(o) { // o = { id, who, color, ms }
    const b = D.createElement("div"); b.className = "tb"; b.style.setProperty("--c", o.color);
    b.innerHTML = `<div><img src="${pic(o.id)}" alt=""><p><small>${esc(o.who)}</small><b>${name(o.id)}</b><span>${BOOKS[o.id][1]}</span></p></div>`; D.body.append(b);
    await Promise.race([new Promise((r) => setTimeout(r, o.ms)), new Promise((r) => b.addEventListener("click", r, { once: true }))]); b.classList.add("is-out"); setTimeout(() => b.remove(), 220);
  }
  function gymHtml(who) { // who = { char, seat, name }
    const Y = E.gym, top = Y.steps[Y.steps.length - 1][0], marks = Y.steps.slice(1).map(([n, amt]) => `<li data-n="${n}" style="--at:${(n / top) * 100}%"><b>${M(amt)}</b><small>${n}번</small></li>`).join("");
    return `<article class="cs gy"><span class="clk"></span><div class="gy__m"><img class="gy__c" src="${A.pose(who.char || "architect", "joy", who.seat)}" alt=""><img class="gy__w" src="${pic("barbell")}" alt=""></div><div class="gy__r"><header><small>헬스 404</small><h2>${Y.seconds}초 동안 빨리 눌러요!</h2></header><div class="gy__g"><i></i><ul>${marks}</ul></div><button class="gy__b" type="button"><b>0</b><span>누르면 시작!</span></button><p class="gy__t"><i></i></p></div></article>`;
  }
  // 연타가 끝난 뒤: 성공량 × 주사위
  const liftHtml = (q) => { const top = E.gym.steps.length, step = E.gym.steps.filter((x) => q.taps >= x[0]).length; return `<article class="cs gl"><span class="clk"></span><header><small>운동 ${q.taps}번${step === top ? " · 최고예요!" : ""}</small><h2>주사위를 던져 주세요</h2></header><p>나온 합 × <b>${M(q.per)}</b></p><small>${M(q.per * 2)}부터 ${M(q.per * 12)}까지</small><button class="bt bt--go" data-m="lift">주사위 던지기</button></article>`; };
  const show = (box, n) => { const S = E.gym.steps; box.querySelector(".gy__b b").textContent = n; box.style.setProperty("--up", Math.min(1, n / S[S.length - 1][0])); box.querySelectorAll("li").forEach((li) => li.classList.toggle("is-on", n >= +li.dataset.n)); };
  // 온라인에서 상대가 누르는 모습(js/live.js): 받은 횟수(g27)만 보여 줌
  function watch(box, name, snd) { const b = box.querySelector(".gy__b"); b.disabled = true; b.querySelector("span").textContent = `${name} 운동 중`; box.querySelector(".gy__t").hidden = true; return (v) => { if (v[0] === "g" && box.isConnected) { show(box, Math.min(E.gym.max, +v.slice(1) || 0)); snd("tick", .2); } }; }
  function mash(box, o) { // o = { done(taps), snd, tell(글) 온라인에서 상대에게 보일 횟수 }
    const Y = E.gym, top = Y.steps[Y.steps.length - 1][0], b = box.querySelector(".gy__b"), say = b.querySelector("span"), bar = box.querySelector(".gy__t i"); let n = 0, t0 = 0, over = false;
    const level = () => Y.steps.filter((x) => n && n >= x[0]).length;
    const end = () => { if (over) return; over = true; root.removeEventListener("keydown", key, true); if (!box.isConnected) return; b.disabled = true; say.textContent = "끝!"; setTimeout(() => o.done(n), 450); };
    const run = () => { if (over) return; const u = (performance.now() - t0) / (Y.seconds * 1000); if (!box.isConnected || u >= 1) return end(); bar.style.width = (1 - u) * 100 + "%"; requestAnimationFrame(run); };
    const hit = () => {
      if (over) return; if (!t0) { t0 = performance.now(); say.textContent = "계속 눌러요!"; run(); } const was = level(); n = Math.min(Y.max, n + 1); show(box, n); o.tell("g" + n);
      o.snd("tap", .35, 1 + Math.min(n, top) * .012); if (was && level() > was) o.snd("good", .5, 1 + was * .1);
      b.classList.remove("is-hit"); void b.offsetWidth; b.classList.add("is-hit");
    };
    const key = (e) => { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) hit(); };
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); hit(); }); b.addEventListener("contextmenu", (e) => e.preventDefault()); root.addEventListener("keydown", key, true);
  }
  CM.town = { BOOKS, book, name, pic, gymHtml, liftHtml, mash, watch };
})(globalThis);
