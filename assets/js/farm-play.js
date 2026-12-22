/**
 * 조안이네 농장 › 놀이 「과일 받기」 — 떨어지는 과일을 바구니로 받는 30초 놀이 (조안 「미니게임으로 돈 벌어 집 꾸미기」)
 * ---------------------------------------------------------
 * 놓쳐도 잃는 것이 없음(벌 · 목숨 없음). 받은 만큼 코인 — 주는 것은 farm-engine.js 의 play (하루 한도 · 한 판 한도)
 * 화면에 얹는 층(.fm-game)만 만들고 끝나면 스스로 치움. 모양은 farm.css 「놀이」
 *   JJ.farmPlay.catch(host, { who: "joan" | "junho", src(k) → 그림 주소, onEnd(받은 수), play(소리 이름) }) → 그만두기()
 */
window.JJ = window.JJ || {};
JJ.farmPlay = (function () {
  const TIME = 30, KINDS = ["apple", "peach", "tangerine", "strawberry", "blueberry", "tomato"];

  function catchGame(host, o) {
    const el = document.createElement("div"); el.className = "fm-game";
    el.innerHTML = `<div class="fm-game__top"><span class="fm-game__n"><img src="${o.src("basket")}" alt=""><b>0</b></span><span class="fm-game__t"><i></i></span><button type="button" class="fm-x" data-quit aria-label="그만하기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="fm-game__sky"><i></i><i></i><i></i></div><div class="fm-game__b"><img class="fm-game__p" src="${o.src(o.who)}" alt="" draggable="false"><img src="${o.src("basket")}" alt="" draggable="false"></div><p class="fm-game__say" role="status">준비</p>`;
    host.appendChild(el);
    const sky = el.querySelector(".fm-game__sky"), bask = el.querySelector(".fm-game__b"), nEl = el.querySelector("b"), bar = el.querySelector(".fm-game__t i"), say = el.querySelector(".fm-game__say");
    let W = 1, H = 1, x = .5, want = .5, n = 0, t = -1.6, next = 0, raf = 0, last = 0, done = false, combo = 0; const drops = [], keys = {};
    const size = () => { const r = el.getBoundingClientRect(); W = r.width; H = r.height; }; size();
    const BW = () => Math.min(128, Math.max(88, W * .17)), FW = () => BW() * .6;
    const point = (e) => { const r = el.getBoundingClientRect(); want = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
    const down = (e) => { if (e.target.closest("[data-quit]")) return; e.preventDefault(); point(e); };
    const key = (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { keys[e.key] = e.type === "keydown"; e.preventDefault(); } };
    const quit = (e) => { if (e.target.closest("[data-quit]")) end(true); };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", point); el.addEventListener("click", quit); window.addEventListener("keydown", key); window.addEventListener("keyup", key); window.addEventListener("resize", size);
    function spawn() {
      const star = Math.random() < .09, k = star ? "star" : KINDS[Math.floor(Math.random() * KINDS.length)], im = document.createElement("img");
      im.src = o.src(k); im.alt = ""; im.className = "fm-game__f" + (star ? " is-star" : ""); im.draggable = false; sky.appendChild(im);
      drops.push({ im, x: .06 + Math.random() * .88, y: -FW(), v: (.3 + Math.min(1, t / TIME) * .28 + Math.random() * .1) * H, r: Math.random() * 40 - 20, w: Math.random() * 2 - 1, pts: star ? 3 : 1 });
    }
    function pop(d, got) { d.im.classList.add(got ? "is-got" : "is-miss"); setTimeout(() => d.im.remove(), 320); }
    function frame(ts) {
      if (done) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (ts - (last || ts)) / 1000); last = ts; t += dt;
      if (keys.ArrowLeft) want = Math.max(0, want - dt * 1.3); if (keys.ArrowRight) want = Math.min(1, want + dt * 1.3);
      x += (want - x) * Math.min(1, dt * 18);
      const bw = BW(), bx = bw / 2 + x * (W - bw), by = H - bw * .86 - Math.max(14, H * .03);
      bask.style.width = bw + "px"; bask.style.transform = `translate(${bx - bw / 2}px, ${by}px) rotate(${(want - x) * 30}deg)`;
      if (t < 0) { say.textContent = t > -.6 ? "시작!" : "준비"; return; }
      say.hidden = true; bar.style.transform = `scaleX(${Math.max(0, 1 - t / TIME)})`;
      if (t >= TIME) { end(false); return; }
      if ((next -= dt) < 0) { next = Math.max(.34, .78 - t / TIME * .4) * (.7 + Math.random() * .6); spawn(); }
      const fw = FW();
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.y += d.v * dt; d.r += d.w * 90 * dt; const dx = fw / 2 + d.x * (W - fw);
        d.im.style.width = fw + "px"; d.im.style.transform = `translate(${dx - fw / 2}px, ${d.y}px) rotate(${d.r}deg)`;
        if (d.y + fw * .7 > by + bw * .2 && d.y < by + bw * .55 && Math.abs(dx - bx) < bw * .5) { n += d.pts; combo++; nEl.textContent = n; nEl.classList.remove("is-pop"); void nEl.offsetWidth; nEl.classList.add("is-pop"); bask.classList.remove("is-hop"); void bask.offsetWidth; bask.classList.add("is-hop"); o.play && o.play(d.pts > 1 ? "harvest" : "pop"); pop(d, true); drops.splice(i, 1); }
        else if (d.y > H) { combo = 0; pop(d, false); drops.splice(i, 1); }
      }
    }
    function end(quitNow) {
      if (done) return; done = true; cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", point); el.removeEventListener("click", quit); window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); window.removeEventListener("resize", size);
      el.classList.add("is-out"); setTimeout(() => el.remove(), 260);
      if (quitNow) o.onQuit && o.onQuit(); else o.onEnd(n);
    }
    raf = requestAnimationFrame(frame);
    return () => end(true);
  }
  /* 「짝 맞추기」 — 작물 친구 여덟 쌍. 시간 제한 없음, 덜 틀릴수록 코인이 조금 더(8 ~ 40) */
  function matchGame(host, o) {
    const pool = o.kinds.slice().sort(() => Math.random() - .5).slice(0, 8), cards = pool.concat(pool).sort(() => Math.random() - .5);
    const el = document.createElement("div"); el.className = "fm-game is-match";
    el.innerHTML = `<div class="fm-game__top"><span class="fm-game__n"><img src="${o.src("heart")}" alt=""><b>0</b>/8</span><span class="fm-gap"></span><button type="button" class="fm-x" data-quit aria-label="그만하기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="fm-cards">${cards.map((k, i) => `<button type="button" class="fm-cd" data-i="${i}" aria-label="카드 ${i + 1}"><img src="${o.src(k)}" alt="" draggable="false"></button>`).join("")}</div>`;
    host.appendChild(el);
    const nEl = el.querySelector("b"); let open = [], got = 0, miss = 0, lock = false, done = false, timer = 0;
    function click(e) {
      if (e.target.closest("[data-quit]")) { end(true); return; }
      const c = e.target.closest(".fm-cd"); if (!c || lock || c.classList.contains("is-up")) return;
      c.classList.add("is-up"); open.push(c); o.play && o.play("tap");
      if (open.length < 2) return;
      const [a, b] = open; open = [];
      if (cards[a.dataset.i] === cards[b.dataset.i]) { a.classList.add("is-ok"); b.classList.add("is-ok"); a.disabled = b.disabled = true; nEl.textContent = ++got; o.play && o.play("pop"); if (got === 8) { lock = true; timer = setTimeout(() => end(false), 700); } }
      else { miss++; lock = true; timer = setTimeout(() => { a.classList.remove("is-up"); b.classList.remove("is-up"); lock = false; }, 750); }
    }
    function end(quitNow) { if (done) return; done = true; clearTimeout(timer); el.removeEventListener("click", click); el.classList.add("is-out"); setTimeout(() => el.remove(), 260); if (quitNow) o.onQuit && o.onQuit(); else o.onEnd(Math.max(8, 40 - miss * 2), miss); }
    el.addEventListener("click", click);
    return () => end(true);
  }
  return { catch: catchGame, match: matchGame, TIME };
})();
