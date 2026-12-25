/**
 * CREW MARBLE — 선공 카드 고르기 화면(css/draw.css). 규칙은 order.js, 온라인 판정은 서버(functions/marble/room.js)
 *   local(사람들, 팀전?) → { 자리: 카드 } 한 기기: 사람마다 차례로 고르고 컴퓨터는 저절로
 *   room(방, 접속) 온라인: 저마다 자기 화면에서 고름(먼저 누른 사람이 가짐). 방이 바뀔 때마다 부르면 됨
 *   reveal(판, begin 사건, 쉬기) 고르던 화면이 떠 있으면 이어서 뒤집음. 없으면(중간에 들어옴) null
 *   shut() 치우기
 */
(function (root) {
  const CM = root.CM, D = document, esc = CM.cards.esc, A = CM.assets, N = CM.order.SIZE, color = (k) => A.SEATS[k].color, snd = (...a) => CM.sound.play(...a), nap = (ms) => new Promise((k) => setTimeout(k, ms));
  let el = null, tick = 0, tap = null;
  const q = (s) => el.querySelector(s), card = (c) => q(`[data-pick="${c}"]`), chip = (k) => q(`[data-who="${k}"]`), text = (s, t) => { const e = q(s); if (e.textContent !== t) e.textContent = t; };
  // ps = [{ name, char, com }]
  function open(ps, team) {
    shut(); el = D.createElement("div"); el.className = "draw"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "선공 정하기");
    el.innerHTML = `<h2 aria-live="polite"></h2><p class="draw__s"></p><div class="draw__c">${Array.from({ length: N }, (_, c) => `<button data-pick="${c}" style="--i:${c}" aria-label="${c + 1}번째 카드"><span class="draw__f"><span class="draw__b"><img src="${A.plane}" alt=""></span><span class="draw__n"><b></b></span></span><span class="draw__o"></span></button>`).join("")}</div><div class="draw__p">${ps.map((p, k) => `<div data-who="${k}" style="--c:${color(k)}"><i>${A.face(k, p.char)}</i><b>${esc(p.name)}</b>${team ? CM.teamUI.badge(k % 2) : ""}<em></em></div>`).join("")}</div>`;
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (b && !b.disabled && tap) tap(+b.dataset.pick); });
    D.body.append(el); snd("card", .5);
  }
  function shut() { clearInterval(tick); tick = 0; tap = null; if (el) el.remove(); el = null; }
  function own(c, k) { const b = card(c); if (b.dataset.by === String(k)) return; b.dataset.by = k; b.disabled = true; b.classList.add("is-own"); b.style.setProperty("--c", color(k)); b.querySelector(".draw__o").innerHTML = chip(k).querySelector("i").innerHTML; chip(k).classList.add("is-done"); snd("flip", .35, 1.2); }
  const turn = (k) => el.querySelectorAll("[data-who]").forEach((e) => e.classList.toggle("is-on", +e.dataset.who === k));

  /* ---------- 한 기기 ---------- */
  async function local(ps, team) {
    open(ps, team); const me = el, picks = {}, solo = ps.filter((p) => p.kind !== "com").length === 1, free = () => Array.from({ length: N }, (_, c) => c).filter((c) => !Object.values(picks).includes(c)); text(".draw__s", "번호가 가장 작은 사람이 먼저 출발해요");
    for (const [k, p] of [...ps.entries()].sort((a, b) => (a[1].kind === "com") - (b[1].kind === "com"))) { // 사람이 먼저 고르고 컴퓨터는 남은 카드에서
      turn(k); el.classList.toggle("is-wait", p.kind === "com"); text("h2", p.kind === "com" ? `${p.name} 고르는 중` : solo ? "카드를 한 장 고르세요" : `${p.name}, 카드를 고르세요`);
      const c = p.kind === "com" ? await nap(520).then(() => free()[Math.floor(Math.random() * free().length)]) : await new Promise((ok) => { tap = ok; }); tap = null; if (el !== me) return null; picks[k] = c; own(c, k); await nap(260); if (el !== me) return null;
    }
    turn(-1); el.classList.add("is-wait"); return picks;
  }

  /* ---------- 온라인 ---------- */
  function room(r, net, toast) {
    const d = r.draw, ps = r.seats.filter(Boolean), me = net.mine, mark = "r" + d.at; if (!el || el.dataset.at !== mark) { open(ps, r.opt.team); el.dataset.at = mark; text(".draw__s", "번호가 가장 작은 사람이 먼저 출발해요"); }
    Object.entries(d.picks).forEach(([k, c]) => own(c, +k)); const done = d.picks[me] != null; el.classList.toggle("is-wait", done); turn(done ? -1 : me);
    tap = done ? null : async (c) => { const b = card(c), at = el; tap = null; b.classList.add("is-ask"); try { await net.ask({ op: "pick", card: c }); } catch (e) { toast(e.message); if (el === at && net.last) room(net.last, net, toast); } b.classList.remove("is-ask"); };
    const wait = ps.filter((p, k) => p.uid && d.picks[k] == null).map((p) => p.name); let asked = 0; clearInterval(tick);
    const show = () => { const left = d.due - net.now(), n = Math.max(0, Math.ceil(left / 1000)); text("h2", !done ? `카드를 한 장 고르세요 · ${n}초` : wait.length ? `${wait.join(", ")} 기다리는 중 · ${n}초` : "카드를 뒤집어요"); if (left < -400 - 700 * me && Date.now() - asked > 4000) { asked = Date.now(); net.ask({ op: "pick", auto: true }).catch(() => {}); } }; // 시간이 지나면 화면마다 조금씩 다른 때에 알림(판정은 서버 시계)
    show(); tick = setInterval(show, 250);
  }

  /* ---------- 뒤집기: 큰 번호부터, 먼저 출발할 사람이 마지막 ---------- */
  function reveal(s, e, sleep) {
    if (!el || !e || !e.deck) { shut(); return null; } const me = el; clearInterval(tick); tap = null; el.classList.add("is-wait", "is-open"); turn(-1);
    return (async () => {
      const ks = Object.keys(e.picks).map(Number).sort((a, b) => e.deck[e.picks[b]] - e.deck[e.picks[a]]); ks.forEach((k) => { chip(k).querySelector("i").innerHTML = A.face(k, s.players[k].char); own(e.picks[k], k); });
      e.deck.forEach((n, c) => { card(c).querySelector(".draw__n b").textContent = n; }); text("h2", "카드를 뒤집어요"); await sleep(520);
      const flip = (c) => { card(c).classList.add("is-flip"); card(c).setAttribute("aria-label", `${e.deck[c]}번`); };
      for (const [i, k] of ks.entries()) { if (el !== me) return; const last = i === ks.length - 1; if (last) await sleep(260); flip(e.picks[k]); snd("flip", .7, 1 + i * .06); await sleep(last ? 420 : 460); }
      if (el !== me) return; const f = e.order[0]; text("h2", `${s.players[f].name} 먼저 출발!`); text(".draw__s", s.opt.team ? "두 팀이 번갈아 출발해요" : ""); card(e.picks[f]).classList.add("is-first"); chip(f).classList.add("is-first"); snd("good", .6);
      e.order.forEach((k, i) => { chip(k).querySelector("em:not(.tm)").textContent = `${i + 1}번째`; chip(k).style.order = i; }); e.deck.forEach((_, c) => { if (!Object.values(e.picks).includes(c)) { card(c).classList.add("is-left"); flip(c); } }); await sleep(1700);
      if (el !== me) return; el.classList.add("is-out"); await nap(220); if (el === me) shut();
    })();
  }
  CM.draw = { local, room, reveal, shut };
})(globalThis);
