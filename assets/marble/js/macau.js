/**
 * CREW MARBLE — 마카오: 주사위 두 개의 합이 홀인지 짝인지 맞히는 화면(모양 css/macau.css, 배경 board/macau-stage.webp 는 사용자 제작)
 * 맞음 · 틀림과 금액은 엔진이 정함(기록 casino 의 lit: 0 홀 · 1 짝). 맞힐 확률은 배수가 클수록 낮고(economy.js macau.chance), 배수 길과 물음에 늘 적음. 여기서는 그 결과와 같은 홀짝의 주사위를 보여 주기만 함
 *   눈은 경기 id + 기록 번호로 정해서 모든 사람 화면과 다시 그린 화면에서 같음
 * 판돈은 셋 가운데 고름(엔진의 pend.bets). 후반전에는 맨 끝에 올인(pend.all, 기록은 all: 1). 첫 주사위는 굴려서 바로 보여 주고, 둘째는 덮개 밑에 두었다가 밀어서 조금씩 들춰 봄(peek) — 결과가 갈리는 이 순간에만 힘을 주고 앞뒤는 짧게
 * ask 고르기 · watch 상대가 고르는 모습 보기(js/live.js 로 판돈 · 도전 · 덮개를 받음) · hold 누른 뒤 창을 둔 채 기다림 · play 굴리기. 이어서 도전하는 동안 내 화면은 닫히지 않음(app.js 의 clearUI 가 keep 을 물어봄)
 */
(function (root) {
  const CM = root.CM, WORD = ["홀", "짝"];
  const PAIRS = [[], []]; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) PAIRS[(a + b) % 2 ? 0 : 1].push([a, b]);
  function faces(id, n, lit) { let h = 0x811c9dc5; for (const c of `${id}:${n}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 13), 0x45d9f3b); return PAIRS[lit][((h ^ (h >>> 16)) >>> 0) % 18]; }
  if (typeof module === "object" && module.exports) { module.exports = { faces, PAIRS }; return; }

  const E = CM.economy, A = CM.assets, M = CM.money, FX = CM.macauFx, esc = CM.cards.esc, layer = document.getElementById("layer"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (q) => layer.querySelector(q), here = () => !layer.hidden && !layer.classList.contains("is-out") && !!$(".mc");
  let held = 0, carry = false, next = false, run = 0, bet = null; // bet 지금 고른 판돈 · held 누른 뒤 결과를 기다리는 타이머 · next 맞혀서 이어서 물어볼 차례 · run 지금 연출의 번호(다른 경기로 옮기면 앞 연출은 손대지 않음)
  const face = (f) => `background-position:${(f % 6) * 20}% ${Math.floor(f / 6) * 25}%`;
  let luck = 0, full = false; const odds = (step) => `${Math.round(CM.engine.odds(step, luck, full) * 100)}%`; // full 올인이면 확률이 낮음(macau.allCut). // luck 지금 하는 사람이 승부사면 더해지는 확률(q.luck)
  const text = (big, sub) => `<strong>${big}</strong><span>${sub}</span>`;

  const TIER = ["가볍게", "세게", "하이롤러", "올인"], tier = (b, all) => { const k = all ? 3 : E.macau.stake.findIndex((v) => b <= v); return k < 0 ? 2 : k; }, SIZE = [.6, 1, 1.5, 2.2], whole = (q, b, cash) => !!(q.all && b === cash) || !!q.whole;
  const chips = (q, cash) => `<div class="mc__s" role="group" aria-label="판돈">${(q.bets || [q.bet]).map((b) => `<button data-bet="${b}" class="s${tier(b, whole(q, b, cash))}" aria-pressed="${b === q.bet}"><i>${TIER[tier(b, whole(q, b, cash))]}</i><b>${M(b)}</b></button>`).join("")}</div>`;
  // q: { bet 건 돈, step 맞힌 횟수, win 지금 멈추면 받을 돈 } · on = 고를 수 있음(see 면 보기만) · cash 가진 돈 · who 구경할 때 하는 사람 이름
  function html(q, how, head, cash, who) {
    const see = how === "see", on = how === true;
    const mult = E.macau.mult, now = q.step ? q.bet * mult[q.step - 1] : q.bet;
    const step = (k, n, m) => `<li class="t${k} ${k < q.step ? "is-done" : k === q.step ? "is-at" : k === q.step + 1 ? "is-next" : ""}"><i>${m ? m + "배" : "건 돈"}</i><b>${M(n)}</b>${m ? `<small>확률 ${odds(k - 1)}</small>` : ""}</li>`;
    const lock = (k) => `<li class="t${k} is-lock"><i>${mult[k - 1]}배</i><b>${E.early.laps}바퀴 뒤에</b></li>`; // 초반에는 잠김(q.max)
    const pick = (k) => `<button class="mc__k mc__k--${k}" ${on ? `data-odd="${k}"` : "disabled"} aria-label="${WORD[k]}, 합이 ${k ? "짝수" : "홀수"}"></button>`;
    return `<article class="mc" data-lv="${q.step}" style="--bg:url(${new URL(A.macauStage, location.href)});--dice:url(${new URL(A.dice.src, location.href)});--btn:url(${new URL(A.macauButtons, location.href)});--wd:url(${new URL(A.macauWords, location.href)});--jp:url(${new URL(A.macauJackpot, location.href)})"><header><p class="mc__n">마카오 홀짝${who ? ` · ${esc(who)}` : ""}</p><p class="mc__m" aria-live="polite">${head}</p></header>
      <ol class="mc__l">${step(0, q.bet)}${mult.map((m, i) => (q.max && i >= q.max ? lock(i + 1) : step(i + 1, q.bet * m, m))).join("")}</ol>
      <div class="mc__t">${pick(0)}<div class="mc__d"><div class="mc__o"><i style="${face(20)}"></i><i style="${face(12)}"></i></div><p class="mc__p"><small>${how && !q.step ? "걸 돈" : "지금 걸린 돈"}</small><b>${M(now)}</b></p></div>${pick(1)}</div>
      <footer>${on ? `${q.step ? "" : chips(q, cash)}<button class="bt" data-m="pass">${q.step ? `${M(q.win)} 받고 끝내기` : "패스"}</button>${q.step ? `<button class="bt bt--go" data-dare>${mult[q.step]}배 도전!</button>` : ""}` : see ? `${q.step ? "" : chips(q, cash).replaceAll("<button ", "<button disabled ")}<button class="bt" data-board>게임판 보기</button>` : ""}</footer><span class="clk"></span></article>`;
  }
  // 이미 떠 있으면 배경은 그대로 두고 안쪽만 바꿈
  function put(open, h) { if (!here()) return open(h, "is-mc"); const t = document.createElement("template"); t.innerHTML = h; const a = $(".mc"); const n = t.content.firstElementChild; a.className = "mc is-same"; a.dataset.lv = n.dataset.lv; delete a.dataset.dare; a.replaceChildren(...n.childNodes); }
  const first = (b, all) => text(all ? "올인! 홀이냐, 짝이냐" : "홀이냐, 짝이냐", `맞힐 확률 <b>${odds(0)}</b> · 맞히면 <b>${M(b * E.macau.mult[0])}</b> · 틀리면 ${all ? "가진 돈을 모두" : M(b)} 잃음`);
  function ask(s, q, open) {
    next = false; run++; luck = q.luck || 0; const cash = s.players[s.turn].cash, list = q.bets || [q.bet], key = `${s.id}:${s.lap || 0}:${s.turn}`; if (!q.step) { bet = list.includes(bet) && ask.key === key + s.seq ? bet : list[0]; ask.key = key + s.seq; } const now = q.step ? q.bet : bet; full = whole(q, now, cash);
    put(open, html({ ...q, bet: now }, true, q.step ? text(`${E.macau.mult[q.step]}배에 도전할까요?`, `맞힐 확률 <b>${odds(q.step)}</b> · 맞히면 <b>${M(q.bet * E.macau.mult[q.step])}</b> · 틀리면 0원(건 돈 ${M(q.bet)} 잃음)`) : first(now, whole(q, now, cash)), cash)); FX.mount($(".mc"), `${s.id}:${s.lap || 0}:${now}:${s.turn}`, q.step, SIZE[tier(now, whole(q, now, cash))]);
    if (q.step) $(".mc").dataset.dare = "ask"; // 도전을 누르면 홀 · 짝이 켜짐(바로 홀 · 짝을 눌러도 도전)
    if (!q.step) ask.pick = (b) => { bet = b; setBet(q, s, b, cash, first); CM.live.tell("b" + b); }; $(".mc").dataset.bet = tier(now, whole(q, now, cash));
  }
  // 판돈을 바꿈: 물음 · 배수 길 · 쌓인 돈이 함께 바뀜
  function setBet(q, s, b, cash, head) {
    const a = $(".mc"); const lv = tier(b, whole(q, b, cash)); full = lv === 3; a.querySelectorAll(".mc__l li:not(.is-lock) small").forEach((x, i) => { x.textContent = `확률 ${odds(i)}`; }); $(".mc__m").innerHTML = head(b, lv === 3); a.querySelectorAll("[data-bet]").forEach((x) => x.setAttribute("aria-pressed", +x.dataset.bet === b)); a.querySelectorAll(".mc__l li:not(.is-lock) b").forEach((x, i) => { x.textContent = M(b * (i ? E.macau.mult[i - 1] : 1)); }); $(".mc__p b").textContent = M(b); a.dataset.bet = lv; FX.mount(a, `${s.id}:${s.lap || 0}:${b}:${s.turn}`, 0, SIZE[lv]);
  }
  // 상대가 고르는 모습. 돌려주는 put(값)으로 판돈 · 도전을 따라 바꾸고, end(기록)는 정해졌을 때
  function watch(s, q, open) {
    next = false; run++; luck = q.luck || 0; const k = s.turn, p = s.players[k], list = q.bets || [q.bet], now = q.step ? q.bet : list[0], m = E.macau.mult[q.step], nm = esc(p.name); full = whole(q, now, p.cash); let dared = false, b0 = now;
    const head = (b, all) => text(all ? "올인할까?" : "얼마를 걸까?", `${nm} 고민 중 · 맞히면 <b>${M(b * m)}</b>`);
    put(open, html({ ...q, bet: now }, "see", q.step ? text(`${m}배에 도전할까?`, `${nm} 고민 중 · 틀리면 <b class="no">${M(q.win)}</b>을 모두 잃어요`) : head(now, full), p.cash, p.name)); const a = $(".mc"); a.dataset.bet = tier(now, full); FX.mount(a, `${s.id}:${s.lap || 0}:${now}:${k}`, q.step, SIZE[tier(now, full)]);
    return { put(v) {
      if (!a.isConnected || !here()) return; const b = +v.slice(1);
      if (v[0] === "b" && !q.step && b !== b0 && list.includes(b)) { b0 = b; setBet(q, s, b, p.cash, head); CM.sound.play(["coin", "coin", "coinBig", "allin"][tier(b, full)], .45); }
      if (v === "d" && q.step && !dared) { dared = true; a.classList.add("is-dare"); CM.sound.play("coinBig", .45); $(".mc__m").innerHTML = text(`${m}배 도전!`, `${nm} · 홀이냐, 짝이냐`); }
    }, async end(e, sleep) { // 걸었으면 창을 그대로 두고 굴리는 장면으로 이어짐
      if (!a.isConnected || !here()) return; if (e.k === "casino") { carry = true; return; } if (!["pass", "prize"].includes(e.k)) return; $(".mc__m").innerHTML = q.step ? text(`${M(q.win)} 받고 끝내기`, nm) : text("패스", nm); await sleep(700);
    } };
  }
  layer.addEventListener("click", (ev) => { const b = ev.target.closest("[data-bet]"); if (b && b.matches("button") && !b.disabled && ask.pick && here()) { CM.sound.play(["coin", "coin", "coinBig", "allin"][+b.className.slice(1)], .5); ask.pick(+b.dataset.bet); } });
  layer.addEventListener("click", (ev) => {
    const a = here() && $(".mc[data-dare=ask]"), b = a && ev.target.closest("[data-dare]:not(.mc), .mc__l .is-next"); if (!b || a.classList.contains("is-hold")) return;
    a.dataset.dare = "on"; CM.live.tell("d"); CM.sound.play("coinBig", .5); $(".mc__m strong").textContent = "홀이냐, 짝이냐"; $("footer [data-dare]").remove();
  });
  function mark(k) { delete $(".mc").dataset.dare; layer.querySelectorAll(".mc__k").forEach((b, i) => { b.disabled = true; b.classList.toggle("is-pick", i === k); b.classList.toggle("is-not", i !== k); }); }
  // 고른 뒤: 창을 그대로 두고 잠금. 그만두기(pass)나 다른 창이면 false
  function hold(m, late) {
    if (m.k !== "casino" || !here()) return false; mark(m.pick); $(".mc").classList.add("is-hold"); layer.querySelectorAll("footer button").forEach((b) => { b.disabled = true; });
    clearTimeout(held); held = setTimeout(() => { if (held) { drop(); late(); } }, 8000); return true;
  }
  function drop() { clearTimeout(held); held = 0; next = carry = false; run++; }
  // 닫지 않고 둘 때. 이어서 물어볼 차례가 아니면 next 를 버림
  function keep(s, mine) { if (next && !(mine && s && s.pend && s.pend.k === "casino")) next = false; return !!held || carry || next; }

  const JACK = 850, LAST = [null, 850, 1200, 2700], SND = [null, [["good", .5], ["coin", .5]], [["gold", .6], ["coinBig", .6]], [["win", .7], ["coinBig", .8], ["firework", .6, 450], ["firework", .6, 1050]]];
  const pot = (s, e) => `${s.id}:${s.lap || 0}:${e.lost}:${e.p}`, jolt = (a, px) => a.animate([0, 1, -.7, .4, -.2, 0].map((y) => ({ translate: `0 ${(y * px).toFixed(1)}px` })), { duration: 240 });
  // 맞힌 순간: 단계(1~3)가 오를수록 글자 · 빛살 · 돈 · 흔들림 · 소리가 커짐. 돈와 불꽃은 macau-fx.js
  function boom(a, lv, m, won, k, snd) {
    const w = document.createElement("div"); w.className = `mc__w w${lv}`; w.innerHTML = `<u></u><u></u><strong role="img" aria-label="${m}배!"></strong>${lv === 3 ? `<b role="img" aria-label="잭팟!"></b>` : ""}<em>${M(still ? won : won / 2)}</em>`; a.append(w); a.classList.add("is-boom"); a.dataset.lv = lv;
    SND[lv].forEach(([n, v, t]) => (t ? setTimeout(() => a.isConnected && snd(n, v), t / k) : snd(n, v))); FX.boom(lv, k, () => snd("coin", .22, .9 + Math.random() * .3)); if (still) return; jolt(a, lv * 6);
    if (lv === 3) setTimeout(() => { if (a.isConnected) { CM.sound.cry("jackpot"); jolt(a, 20); snd("coinBig", .8); } }, JACK / k); // 8배!가 비켜서고 「잭팟!」이 떨어지는 때(css 의 mcjack)
    const t0 = performance.now(), el = w.querySelector("em"), ms = [0, 450, 700, 1300][lv] / k; (function f() { const u = Math.min(1, (performance.now() - t0) / ms); el.textContent = M(u < 1 ? Math.round(won * (1 + 1 - (1 - u) ** 3) / 20) * 10 : won); if (u < 1 && el.isConnected) requestAnimationFrame(f); else el.classList.add("is-end"); })();
  }
  const tap = (a) => new Promise((ok) => a.addEventListener("click", ok, { once: true })); // 누르면 그 장면만 넘어감
  // 둘째 주사위 들춰 보기: 덮개를 오른쪽으로 밀면 왼쪽 줄의 점부터 보임. 왼쪽 줄이 0개면 1, 3개면 6, 1 · 2개면 가운데 점 하나로 홀짝이 갈림
  //   내 차례는 손가락으로 밀고(놓아 두면 저절로), 구경하는 사람은 저절로. 살짝 누르면 바로 열림
  const PIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }, EDGE = .4, OPEN = .64; // EDGE 왼쪽 줄이 다 보임 · OPEN 가운데 점까지 보임
  function peek(a, v, o, k) {
    return new Promise((ok) => {
      const el = document.createElement("div"), sure = v === 1 || v === 6; el.className = "mc__q"; el.innerHTML = `<div class="mc__f">${Array.from({ length: 9 }, (_, i) => `<i${PIP[v].includes(i) ? ' class="on"' : ""}></i>`).join("")}</div><div class="mc__c"></div>${o.mine ? "<p>밀어서 보기</p>" : ""}`; a.append(el); a.classList.add("is-peek"); o.snd("card", .6);
      const lid = el.querySelector(".mc__c"), id = run; let p = 0, down = null, idle = performance.now() + (o.mine ? 1000 : o.lid ? 1500 : 350) / k, was = performance.now(), beat = was + 250, seen = false, over = false;
      let sent = 0, beatAt = performance.now(); const share = () => { if (o.mine && o.tell && (Math.abs(p - sent) > .03 || performance.now() - beatAt > 800)) { beatAt = performance.now(); o.tell(sent = p); } }; // 붙잡고 있어도 가끔 알려야 상대 화면이 저절로 열리지 않음
      const show = () => { lid.style.transform = `translateX(${(p * 104).toFixed(2)}%) rotate(${(p * 2.5).toFixed(2)}deg)`; el.style.setProperty("--p", p); };
      const end = () => { if (over) return; over = true; a.removeEventListener("pointerdown", on); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); el.classList.add("is-open"); a.classList.remove("is-peek"); if (o.mine && o.tell) o.tell(1); ok(el); };
      const on = (e) => { down = { x: e.clientX, p, t: performance.now(), far: 0 }; el.classList.add("is-held"); }, move = (e) => { if (!down) return; const d = (e.clientX - down.x) / el.offsetWidth; if (o.lid && o.lid()) { down.far = Math.max(down.far, Math.abs(d)); return; } down.far = Math.max(down.far, Math.abs(d)); p = Math.max(0, Math.min(1, down.p + d * .8)); show(); }, up = () => { if (!down) return; const tap = down.far < .04 && performance.now() - down.t < 260; down = null; idle = performance.now() + 700; if (tap) end(); };
      a.addEventListener("pointerdown", on); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
      (function step() {
        if (over) return; if (id !== run || !el.isConnected) return end(); const t = performance.now(), dt = Math.min(60, t - was) / 1000 * k; was = t; share();
        const l = o.lid && o.lid(); if (l && t - l.got < 1500) { const to = Math.min(1, l.p), d = to - p; p += Math.sign(d) * Math.min(Math.abs(d), dt * Math.max(.5, Math.min(1.8, Math.abs(d) * 9))); idle = t + 200; show(); if (l.p < 1 && p >= OPEN) { p = OPEN - .01; } } // 상대가 미는 만큼 따라 열림
        else if (!down && t > idle) { p += dt * (p < EDGE ? .85 : .17); show(); }
        if (p >= EDGE && !seen) { seen = true; el.classList.add("is-edge"); if (!sure && navigator.vibrate) navigator.vibrate(18); if (!down && !sure) idle = t + 380 / k; }
        if (p >= (sure ? EDGE + .02 : OPEN)) return end(); if (t > beat) { beat = t + (seen ? 330 : 520); o.snd("hit", seen ? .3 : .18, .5); }
        requestAnimationFrame(step);
      })(); show();
    });
  }
  // o: { open, shut, sleep, snd, rate, mine 내가 고른 것 }
  async function play(s, e, o) {
    drop(); luck = e.luck || 0; full = !!e.all; const id = run, k = o.rate, mult = E.macau.mult, w = WORD[e.pick], win = e.lost * mult[e.step - 1], v = faces(s.id, e.n, e.lit), sum = v[0] + v[1], close = async () => { FX.freeze(); layer.append(document.createComment("")); await 0; o.shut(); }; // feel.js 가 닫히는 모습을 지금 화면으로 다시 베끼게 함
    put(o.open, html({ bet: e.lost, max: e.max, step: e.step - 1, win: 0 }, false, text(e.all && e.step === 1 ? `${w}에 올인!` : `${w}에 걸었어요`, `합이 ${e.pick ? "짝수" : "홀수"}면 <b>${M(win)}</b>`), 0, o.mine ? "" : s.players[e.p].name)); mark(e.pick); FX.stop(); FX.mount($(".mc"), pot(s, e), e.step - 1, SIZE[tier(e.lost, e.all)]);
    const a = $(".mc"), dice = [...a.querySelectorAll(".mc__o i")]; a.classList.add("is-hold"); if (!o.mine) await o.sleep(400); if (id !== run) return; // 구경하는 사람은 무엇을 골랐는지 먼저 봄
    let q = null; if (!still) { // 첫 주사위를 던짐(바로 읽힘) → 둘째는 덮개 밑
      a.style.setProperty("--from", e.n % 2 ? -1 : 1); o.snd("dice", .3, 1.3); a.classList.remove("is-hold"); a.classList.add("is-roll"); dice[0].style.cssText = face(v[0] - 1); dice[1].style.visibility = "hidden";
      const on = (n, z) => { if (id === run && n === "hit") { o.snd("dice", .25 + z * .55, 1.25 - z * .3); if (z > .5) jolt(a, z * 5); } }, skip = tap(a);
      await Promise.race([FX.roll([dice[0]], [v[0]], 0, e.n % 2 ? -1 : 1, k * 1.45, on), skip, o.sleep(1500)]); if (id !== run) return; FX.stop(); dice[0].style.cssText = face(v[0] - 1);
      const need = (e.pick + v[0]) % 2 ? "짝수" : "홀수"; $(".mc__m").innerHTML = text(`${v[0]} + ?`, `<b>${need}</b>가 나와야 ${M(win)}`); q = await peek(a, v[1], o, k); // 합이 홀(0) · 짝(1)이 되려면 둘째가 어느 쪽이어야 하나
    }
    if (id !== run) return; FX.stop(); dice.forEach((d, i) => { d.style.cssText = face(v[i] - 1); }); a.classList.remove("is-roll", "is-hold", "is-peek"); if (q) { q.classList.add(e.ok ? "is-win" : "is-lose"); if (navigator.vibrate) navigator.vibrate(e.ok ? [30, 40, 60] : 90); jolt(a, 8); } FX.shine(); // 넘기거나 화면이 느려도 끝 모습은 같음
    $(".mc__p").innerHTML = `<small>${v[0]} + ${v[1]} =</small><b>${sum}</b><em>${WORD[e.lit]}</em>`; $(".mc__p").classList.add("is-sum"); layer.querySelectorAll(".mc__k")[e.lit].classList.add("is-lit"); await o.sleep(q ? 480 : 520); if (q) q.classList.add("is-gone");
    if (id !== run) return; const top = e.ok && e.step === mult.length, last = top || (e.ok && e.step === e.max); a.classList.add(e.ok ? "is-ok" : "is-no"); if (e.ok) boom(a, e.step, mult[e.step - 1], e.win, k, o.snd); else { o.snd("bad", .55); FX.sweep(k); }
    $(".mc__m").innerHTML = e.ok ? text(top ? "잭팟!" : `${WORD[e.lit]}! 맞혔어요`, `<b>${M(e.win)}</b>${last ? "을 받아요" : "이 됐어요"}`) : text(`${v[0]} + ${v[1]} = ${sum}, ${WORD[e.lit]}`, `건 돈 <b class="no">−${M(e.lost)}</b>`);
    if (e.ok) layer.querySelectorAll(".mc__l li").forEach((li, i) => { if (!li.classList.contains("is-lock")) li.className = `t${i} ` + (i < e.step ? "is-done" : i === e.step ? "is-at is-new" : ""); });
    await o.sleep(400); await Promise.race([tap(a), o.sleep((e.ok ? LAST[e.step] : 1100) - 400)]); if (id === run && e.ok && !last && (o.mine || o.lid)) next = true; else if (id === run) await close();
  }
  CM.macau = { get bet() { return bet; }, ask, watch, hold, drop, keep, play, faces, get held() { return !!held; } };
})(globalThis);
