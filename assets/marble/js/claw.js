/**
 * CREW MARBLE — 용원 인형뽑기 기계. 할지 말지만 고르고 단추를 한 번 누르면, 집게가 인형 무더기 속으로 들어가 뒤적이다 하나를 끌어 올림(사용자 2027-01-02 「그냥 무더기에서 하나 올리는 연출, 아무것도 없기도 하고 인형이 올라오기도 하고 캡슐이 올라오기도 하고」)
 *   html(q, o) 창 · open(box, q, o) 움직이기 → { put(값) 상대 화면 같이 보기(d자리 = 그 자리에서 단추를 누름), play(기록) 결과대로 끌어 올림 }. o = { snd, mine 내가 뽑는지, name 보는 사람의 이름, tell, drop() 단추를 누름 }
 *   무엇이 올라올지는 규칙(yongwon.js)이 확률로 정하고 여기는 보여 주기만 함. 무더기의 모양과 내려가는 자리는 결과와 상관없음
 *   숫자(상금 · 확률)는 economy.js 의 claw, 모양은 css/stall.css 의 .kw
 */
(function (root) {
  const CM = root.CM, M = CM.money, SL = CM.stall, I = CM.engine.items, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u), pop = (u) => 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2), mix = (a, b, u) => a + (b - a) * u, buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
  const EXIT = 91.5, TALL = { cap: .27, teacher: .42, capy: .42, duck: .37, axolotl: .34, dumpling: .33 }, tall = (k) => TALL[k] || .36; // EXIT 출구의 자리(기계 폭 100 에서) · TALL 인형의 키(기계 높이 1 에서)
  const ROWS = [[.17, 7], [.03, 8], [-.1, 7], [-.22, 8]]; // 무더기 네 줄 [바닥에서의 높이, 수]. 집게는 둘째 줄과 셋째 줄 사이로 들어감
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const src = (k, id) => (k === "cap" ? SL.orb(id) : SL.pic(SL.DOLL(k)));
  function pile() { // 종류가 고루 섞인 무더기. 황금 돼지와 선생님은 하나씩만 보임
    const kinds = Object.keys(I.clawOf().dolls).filter((k) => k !== "pig" && k !== "teacher"), orbs = shuffle(SL.ART), gold = Math.floor(Math.random() * 5) + 1, star = Math.floor(Math.random() * 6) + 1; let bag = [];
    return ROWS.map(([y, n], r) => `<div class="kw__p" style="z-index:${r < 2 ? 1 : 4}">${Array.from({ length: n }, (_, i) => { if (!bag.length) bag = shuffle(kinds); const k = r === 2 && i === gold ? "pig" : r === 1 && i === star ? "teacher" : bag.pop(), x = (i + .5 + (Math.random() - .5) * .35) / n * 88 - 1; return `<img data-x="${x.toFixed(1)}" src="${src(k, orbs[(r * 8 + i) % orbs.length])}" alt="" style="left:${x.toFixed(1)}%;height:${tall(k) * 100}%;bottom:${((y + (Math.random() - .5) * .05) * 100).toFixed(1)}%;rotate:${Math.round((Math.random() - .5) * 56)}deg">`; }).join("")}</div>`).join("");
  }
  function html(q, o = {}) {
    return `<article class="cs kw${o.mine ? "" : " is-watch"}"><span class="clk"></span><header><h2>${o.mine ? `무엇이 올라올까요?${q.rare ? `<small>★★ 이상 +${Math.round(q.rare * 100)}%</small>` : ""}` : `${CM.cards.esc(o.name || "")} 인형뽑기`}</h2></header>
    <div class="kw__m"><div class="kw__r">${pile()}<div class="kw__a"><u></u><img src="${SL.pic("claw-open")}" alt=""><img src="${SL.pic("claw-shut")}" alt="" hidden></div><div class="kw__x"></div><b class="kw__g"></b></div>
    <div class="kw__s"><b class="kw__l">${M(q.cost)}</b>${SL.hit(`<button class="kw__b" ${o.mine ? "data-claw" : "disabled"} aria-label="${M(q.cost)} 내고 인형 뽑기"><i>뽑기!</i></button>`)}${o.mine ? `<button class="kw__n" data-m="pass">안 할래요</button>` : ""}<div class="kw__f"><i></i></div></div></div></article>`;
  }

  function open(box, q, o) {
    CM.grade.warm();
    const $ = (x) => box.querySelector(x), room = $(".kw__r"), a = $(".kw__a"), [wide, shut] = a.querySelectorAll("img"), dolls = [...box.querySelectorAll(".kw__p img")], btn = $(".kw__b"), skip = $(".kw__n"), flap = $(".kw__f"), H = room.clientHeight, W = room.clientWidth, TOP = H * -.05, LOW = H * .46, TIP = H * .49;
    let x = 42, swing = 0, y = TOP, state = "idle", held = null, dive = null; const t0 = performance.now();
    const put = () => { a.style.left = x + "%"; a.style.transform = `translateY(${y.toFixed(1)}px) rotate(${swing.toFixed(2)}deg)`; if (!held) return; const r = swing * Math.PI / 180; if (!held.free) { held.px = x / 100 * W - Math.sin(r) * TIP * 1.3; held.py = y + TIP * .76; held.rot = swing * .8 + held.lean; } held.im.style.transform = `translate(${held.px.toFixed(1)}px, ${held.py.toFixed(1)}px) translateX(-50%) rotate(${held.rot.toFixed(1)}deg)`; };
    const say = (t, cls = "") => { const g = $(".kw__g"); g.className = "kw__g"; g.textContent = t; g.style.left = x < 45 ? "36%" : "0"; g.style.right = x < 45 ? "12%" : "48%"; void g.offsetWidth; g.className = "kw__g is-on " + cls; };
    const tween = (ms, f) => new Promise((done) => { const s = performance.now(); (function step() { if (!box.isConnected) return done(); const u = clamp((performance.now() - s) / ms); f(u); put(); if (u < 1) requestAnimationFrame(step); else done(); })(); });
    const stir = (far, cls) => dolls.forEach((d) => { const g = d.dataset.x - x; if (Math.abs(g) > far) return; d.style.setProperty("--j", `${(g < 0 ? -1 : 1) * (1 - Math.abs(g) / far) * 9}px`); d.classList.remove("is-jig", "is-hop"); void d.offsetWidth; d.classList.add(cls); }); // 집게 둘레의 인형이 들썩임
    (function go() { if (!box.isConnected || state !== "idle") return; const t = performance.now() - t0; x = 42 + Math.sin(t / 1300) * 25; swing = Math.cos(t / 1300) * -4; put(); requestAnimationFrame(go); })(); // 기다리는 동안 무더기 위를 천천히 오감

    async function down(to) { // 누르면 결과를 기다리지 않고 바로 내려가, 결과가 올 때까지 뒤적임
      state = "down"; const x0 = x, s0 = swing; if (to != null && Math.abs(to - x) > 1) await tween(420, (u) => { x = mix(x0, to, ease(u)); swing = s0 * (1 - u); });
      await tween(360, (u) => { y = mix(TOP, LOW, u * u); swing *= .9; }); if (!box.isConnected) return; o.snd("hop", .5); if (o.mine) buzz(18); stir(24, "is-hop");
      const at = x; let n = 0; do { const s = n++ % 2 ? 1 : -1; o.snd("tap", .3, .8 + (n % 3) * .08); stir(17, "is-jig"); await tween(250, (u) => { x = at + s * Math.sin(u * Math.PI) * 2.2; swing = s * Math.sin(u * Math.PI) * 7; y = LOW + Math.sin(u * Math.PI) * H * .03; }); } while (box.isConnected && (n < 2 || state !== "play")); x = at;
    }
    async function play(e) {
      const mine = o.mine; if (!dive) tap(), dive = down(18 + Math.random() * 48); state = "play"; await dive; if (!box.isConnected) return;
      const C = I.clawOf().dolls, kind = e.won && C[e.kind] ? e.kind : null, cap = kind === "cap", big = e.amt >= 1500;
      // 1. 오므리고 낑낑대며 조금 올라옴. 무엇이 걸렸는지는 아직 안 보임
      wide.hidden = true; shut.hidden = false; o.snd("press", .5); if (mine) buzz(14);
      if (kind) { const im = new Image(); im.src = src(kind, e.id); im.alt = ""; im.className = "kw__h"; im.style.height = tall(kind) * 1.12 * 100 + "%"; if (kind === "pig" || kind === "teacher") im.classList.add("is-gold"); held = { im, lean: cap ? 0 : (Math.random() - .5) * 16, px: 0, py: 0, rot: 0 }; room.append(im); }
      let beat = -1; await tween(820, (u) => { y = LOW - H * .1 * ease(u); swing = Math.sin(u * 26) * (2 + 3 * u); const b = Math.floor(u * 4); if (b !== beat) { beat = b; o.snd("tap", .32, .85 + b * .1); stir(15, "is-jig"); } });
      // 2. 쑥 올라옴
      if (!box.isConnected) return; stir(26, "is-hop"); o.snd(kind ? "lift" : "hop", .5); const y1 = y, s1 = swing; if (kind) { say(kind === "teacher" ? "선생님이다!" : cap ? "캡슐!" : `${C[kind][0]}!`, "is-top"); if (mine) buzz(big ? [20, 30, 40] : 22); }
      await tween(kind ? 420 : 300, (u) => { y = mix(y1, TOP, pop(u)); swing = s1 * (1 - u) + Math.sin(u * 7) * 5 * (1 - u); });
      if (!box.isConnected) return; if (!kind) { o.snd("bad", .4); say("빈손…", "is-low"); return tween(1000, (u) => { swing = Math.sin(u * 11) * 9 * (1 - u); if (u > .35 && wide.hidden) { shut.hidden = true; wide.hidden = false; } }); }
      o.snd(big ? "gold" : "good", .5); await tween(big ? 620 : 380, (u) => { swing = Math.sin(u * 9) * 6 * (1 - u); });
      // 3. 출구로 옮겨 떨어뜨림
      held.im.style.zIndex = 6; const x1 = x; await tween(300 + (EXIT - x1) * 7, (u) => { swing = -8 * Math.sin(u * Math.PI); x = mix(x1, EXIT, ease(u)); });
      held.free = true; const f = held.py; shut.hidden = true; wide.hidden = false; await tween(330, (u) => { held.py = mix(f, H * 1.05, u * u); });
      if (!box.isConnected) return; held.im.style.visibility = "hidden"; o.snd("land", .5); if (mine) buzz([20, 40, 30]); flap.insertAdjacentHTML("afterbegin", `<img src="${src(kind, e.id)}" alt="">`); flap.classList.add("is-in"); await tween(620, () => {}); // 통로로 떨어져 아래 문을 밀고 나옴
      // 4. 뽑은 것이 앞으로 크게 → 잠깐 뜸 → 등급이 도장처럼 쾅 → 상금(캡슐의 등급은 이어지는 캡슐 장면에서)
      const g = C[kind][3], w = document.createElement("div"); w.className = "kw__w" + (kind === "teacher" ? " is-star" : ""); w.innerHTML = `<i></i><span><img src="${src(kind, e.id)}" alt=""></span><em>${kind === "teacher" ? "선생님을 뽑았다!" : cap ? "" : C[kind][0]}</em><b>${cap ? `${SL.name(e.id)} 캡슐!` : `+${M(e.amt)}`}</b>`; $(".kw__g").className = "kw__g"; room.append(w);
      if (!g || !CM.grade) { o.snd(big ? "win" : "coin", .45); return tween(big ? 1500 : 1150, () => {}); }
      w.classList.add("is-wait"); o.snd("hop", .4); await CM.grade.stamp(w.querySelector("span"), g, { snd: o.snd, mine, climb: 1 }); if (!box.isConnected) return; w.classList.replace("is-wait", "gr-" + g); w.classList.add("is-open");
      await tween(140, () => {}); o.snd(big ? "win" : "coin", .45); return tween({ n: 900, r: 1050, e: 1500, l: 2300 }[g], () => {});
    }
    const tap = () => { btn.classList.add("is-in"); setTimeout(() => btn.classList.remove("is-in"), 190); };
    function press() { if (state !== "idle") return; tap(); btn.disabled = true; skip.disabled = true; buzz(14); o.snd("press", .6); o.tell("d" + Math.round(x)); dive = down(); o.drop(); }
    if (o.mine) btn.addEventListener("click", press);
    return { box, play, put(s) { const d = /^d(\d+)$/.exec(s); if (d && state === "idle") tap(), dive = down(clamp(+d[1], 10, 75)); } };
  }
  CM.claw = { html, open };
})(globalThis);
