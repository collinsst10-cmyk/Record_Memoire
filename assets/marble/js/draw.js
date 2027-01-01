/**
 * CREW MARBLE — 선공 카드 고르기 화면(css/draw.css). 규칙은 order.js, 온라인 판정은 서버(functions/marble/room.js)
 *   local(사람들, 팀전?) → { 자리: 카드 } 한 기기: 사람마다 차례로 고르고 컴퓨터는 저절로
 *   room(방, 접속) 온라인: 저마다 자기 화면에서 고름(먼저 누른 사람이 가짐). 방이 바뀔 때마다 부르면 됨
 *   reveal(판, begin 사건, 쉬기) 고르던 화면이 떠 있으면 이어서 뒤집고 첫 사람을 보여 줌. 없으면(중간에 들어옴) null
 *   shut() 치우기
 * 그림: 바다 지도 board/center · 카드 뒷면 board/order-back · 앞면 board/order-1~6(번호까지 구운 그림, scripts/marble/orderart.py) · 순위 메달 rank/ · 기뻐하는 캐릭터
 */
(function (root) {
  const CM = root.CM, D = document, esc = CM.cards.esc, A = CM.assets, N = CM.order.SIZE, color = (k) => A.SEATS[k].color, snd = (...a) => CM.sound.play(...a), nap = (ms) => new Promise((k) => setTimeout(k, ms));
  const FRONT = (n) => A.skin(`board/order-${n}.webp`), RULE = "번호가 가장 작은 사람이 먼저 출발해요"; // 1 파리 · 2 오사카 · 3 산토리니 · 4 뉴욕 · 5 시드니 · 6 런던
  let el = null, tick = 0, tap = null, who = [], sides = false;
  const q = (s) => el.querySelector(s), card = (c) => q(`[data-pick="${c}"]`), text = (s, t) => { const e = q(s); if (e.textContent !== t) e.textContent = t; };
  // ps = [{ name, char, com }]
  function open(ps, team) {
    shut(); who = ps; sides = team; el = D.createElement("div"); el.className = "draw"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "선공 정하기"); for (let n = 1; n <= N; n++) new Image().src = FRONT(n);
    document.documentElement.classList.toggle("is-space", CM.maps.now === "space"); // 우주맵은 카드를 고를 때부터 밤하늘(나머지는 첫 차례에 assets.js 가)
    el.innerHTML = `<header><i></i><div><h2 aria-live="polite"></h2><p>${RULE}</p></div></header><div class="draw__c">${Array.from({ length: N }, (_, c) => `<button data-pick="${c}" style="--i:${c}" aria-label="${c + 1}번째 카드"><span class="draw__f"><span class="draw__b"><img src="${A.skin("board/order-back.webp")}" alt=""></span><span class="draw__n"></span></span><span class="draw__o"></span></button>`).join("")}</div>`;
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (b && !b.disabled && tap) tap(+b.dataset.pick); });
    D.body.append(el); snd("card", .5);
  }
  function shut() { clearInterval(tick); tick = 0; tap = null; if (el) el.remove(); el = null; }
  const plate = (k) => `<i>${A.face(k, who[k].char)}</i><b>${esc(who[k].name)}</b>${sides ? CM.teamUI.badge(k % 2) : ""}`;
  function own(c, k) { const b = card(c); if (b.dataset.by === String(k)) return; b.dataset.by = k; b.disabled = true; b.classList.add("is-own"); b.style.setProperty("--c", color(k)); b.querySelector(".draw__o").innerHTML = plate(k); snd("flip", .35, 1.2); }
  function turn(k) { const i = q("header > i"), h = k == null ? "" : A.face(k, who[k].char); if (i.dataset.k === String(k)) return; i.dataset.k = k; i.innerHTML = h; if (k != null) i.style.setProperty("--c", color(k)); }

  /* ---------- 한 기기 ---------- */
  async function local(ps, team) {
    open(ps, team); const me = el, picks = {}, solo = ps.filter((p) => p.kind !== "com").length === 1, free = () => Array.from({ length: N }, (_, c) => c).filter((c) => !Object.values(picks).includes(c));
    for (const [k, p] of [...ps.entries()].sort((a, b) => (a[1].kind === "com") - (b[1].kind === "com"))) { // 사람이 먼저 고르고 컴퓨터는 남은 카드에서
      turn(k); el.classList.toggle("is-wait", p.kind === "com"); text("h2", p.kind === "com" ? `${p.name} 고르는 중` : solo ? "카드를 한 장 고르세요" : `${p.name}, 카드를 고르세요`);
      const c = p.kind === "com" ? await nap(520).then(() => free()[Math.floor(Math.random() * free().length)]) : await new Promise((ok) => { tap = ok; }); tap = null; if (el !== me) return null; picks[k] = c; own(c, k); await nap(320); if (el !== me) return null;
    }
    el.classList.add("is-wait"); return picks;
  }

  /* ---------- 온라인 ---------- */
  function room(r, net, toast) {
    const d = r.draw, ps = r.seats.filter(Boolean), me = net.mine, mark = "r" + d.at; if (!el || el.dataset.at !== mark) { open(ps, r.opt.team); el.dataset.at = mark; }
    Object.entries(d.picks).forEach(([k, c]) => own(c, +k)); const done = d.picks[me] != null, left4 = ps.map((p, k) => k).filter((k) => ps[k].uid && d.picks[k] == null); el.classList.toggle("is-wait", done); turn(done && left4.length ? left4[0] : me);
    tap = done ? null : async (c) => { const b = card(c), at = el; tap = null; b.classList.add("is-ask"); try { await net.ask({ op: "pick", card: c }); } catch (e) { toast(e.message); if (el === at && net.last && net.last.draw) room(net.last, net, toast); } b.classList.remove("is-ask"); };
    let asked = 0; clearInterval(tick);
    const show = () => { const left = d.due - net.now(), n = Math.max(0, Math.ceil(left / 1000)); text("h2", !done ? `카드를 한 장 고르세요 · ${n}초` : left4.length ? `${left4.map((k) => ps[k].name).join(", ")} 기다리는 중 · ${n}초` : "카드를 뒤집어요"); if (left < -400 - 700 * me && Date.now() - asked > 4000) { asked = Date.now(); net.ask({ op: "pick", auto: true }).catch(() => {}); } }; // 시간이 지나면 화면마다 조금씩 다른 때에 알림(판정은 서버 시계)
    show(); tick = setInterval(show, 250);
  }

  /* ---------- 뒤집기: 큰 번호부터, 먼저 출발할 사람이 마지막 → 첫 사람 장면 ---------- */
  const front = (n) => `<img src="${FRONT(n)}" alt="${n}번">`;
  // 첫 사람 카드가 열린 순간: 빛이 터지고 금가루가 튐(그림 없이 CSS)
  function burst(b) {
    const x = D.createElement("i"), P = 34; x.className = "draw__x";
    x.innerHTML = "<s></s>" + Array.from({ length: P }, (_, i) => `<u style="--a:${(i * 360 / P + Math.random() * 12).toFixed(0)}deg;--d:${(.75 + Math.random() * .75).toFixed(2)};--z:${(.06 + Math.random() * .08).toFixed(3)};--l:${(Math.random() * .09).toFixed(2)}s"></u>`).join(""); b.append(x);
  }
  function reveal(s, e, sleep) {
    if (!el || !e || !e.deck) { shut(); return null; } const me = el; clearInterval(tick); tap = null; who = s.players; el.classList.add("is-wait", "is-open"); turn(null);
    return (async () => {
      const ks = Object.keys(e.picks).map(Number).sort((a, b) => e.deck[e.picks[b]] - e.deck[e.picks[a]]); ks.forEach((k) => { own(e.picks[k], k); card(e.picks[k]).querySelector(".draw__o").innerHTML = plate(k); });
      e.deck.forEach((n, c) => { card(c).querySelector(".draw__n").innerHTML = front(n); }); text("h2", "카드를 뒤집어요"); await sleep(650);
      const flip = (c) => { card(c).classList.add("is-flip"); card(c).setAttribute("aria-label", `${e.deck[c]}번`); };
      for (const [i, k] of ks.entries()) { if (el !== me) return; const last = i === ks.length - 1; if (last) await sleep(300); flip(e.picks[k]); snd("flip", .7, 1 + i * .06); await sleep(last ? 700 : 480); }
      if (el !== me) return; const f = e.order[0], p = s.players[f]; card(e.picks[f]).classList.add("is-first"); burst(card(e.picks[f])); snd("coin", .5); await sleep(850); if (el !== me) return;
      const w = D.createElement("div"); w.className = "draw__w"; w.style.setProperty("--c", color(f));
      w.innerHTML = `<i class="draw__ray"></i><div class="draw__hero"><span class="draw__n">${front(e.deck[e.picks[f]])}</span>${p.char ? `<img src="${A.pose(p.char, "joy", f)}" alt="">` : ""}</div><div class="draw__r"><h2><small>${esc(p.name)}</small>먼저 출발!</h2><ol>${e.order.map((k, i) => `<li style="--i:${i}"><em style="background-image:url(${A.rank(i + 1)})">${i + 1}</em><i style="--c:${color(k)}">${A.face(k, s.players[k].char)}</i><b>${esc(s.players[k].name)}</b>${s.opt.team ? CM.teamUI.badge(k % 2) : ""}</li>`).join("")}</ol></div>`;
      await Promise.race([Promise.all([...w.querySelectorAll("img")].map((im) => im.decode().catch(() => {}))), nap(800)]); if (el !== me) return; el.classList.add("is-win"); el.append(w); snd("good", .6); await sleep(2300);
      if (el !== me) return; el.classList.add("is-out"); await nap(220); if (el === me) shut();
    })();
  }
  CM.draw = { local, room, reveal, shut };
})(globalThis);
