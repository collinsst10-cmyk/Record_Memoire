/**
 * CREW MARBLE — 화면 진행. 상태는 net.js(한 기기 · 온라인)가 주고, 여기서는 s.log 를 차례로 연출한 뒤 고를 것을 보여 줌
 * D = 화면에 보이는 중인 상태(연출이 끝난 데까지), S = 실제 최신 상태. 새 연출은 EV 에 한 줄
 */
(function (root) {
  const CM = root.CM, G = CM.engine, P = CM.places, E = CM.economy, V = CM.victory, A = CM.assets, M = CM.money, C = CM.cards, U = CM.rulesUI, H = CM.holdings, X = CM.crewUI, TU = CM.teamUI, L = CM.lobby, DR = CM.draw, BUY = CM.buy, MC = CM.macau, TW = CM.town, SL = CM.stall, HT = CM.haunt, PL = CM.play, PG = CM.games, TP = CM.tempo, HUD = CM.hud, POP = CM.pop, ST = CM.stage, CS = CM.comShow, LV = CM.live, CH = CM.characters, esc = C.esc, snd = (...a) => CM.sound.play(...a);
  const $ = (q, r = document) => r.querySelector(q), hud = $("#hud"), mid = $("#mid"), layer = $("#layer"), bar = $("#bar"), home = $("#home"), say = $("#say"), logEl = $("#log"), plates = $("#plates");
  const pref = Object.assign({ cine: "all", speed: 1, cam: "all" }, JSON.parse(localStorage.getItem("cm.pref") || "{}")), keepPref = () => localStorage.setItem("cm.pref", JSON.stringify(pref));
  const clone = (v) => JSON.parse(JSON.stringify(v)), rate = () => pref.speed * ({ short: 1.25, off: 1.6 }[pref.cine] || 1) * (D && D.players[D.turn] && D.players[D.turn].kind === "com" ? TP.com * brisk : 1), sleep = (ms) => ST.wait(ms / rate()); // 시간은 모두 tempo.js
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 ? (c % 28 ? a : b) : /[0-9a-z]$/i.test(w) ? a + "(" + b + ")" : b); };
  const josaRo = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00, k = c % 28; return w + (c >= 0 && c < 11172 && k && k !== 8 ? "으로" : "로"); };
  let scene, S = null, D = null, seen = 0, running = false, net = null, room = null, here = {}, busy = false, sold = new Set(), choice = null, swapMine = null, nets = [], kw = null, linked = true, gen = 0, ungauge = null, entering = false, finale = null, closing = false, drawn = 0, brisk = 1;
  const name = (k) => D.players[k].name, pname = (i) => P.get(G.idOf(i)).name, color = (k) => A.SEATS[k].color;
  const mine = () => !!S && !G.isCom(S) && (net.mine == null || (S.pend && S.pend.wait ? S.pend.wait.includes(net.mine) : net.mine === G.actor(S))); // wait: 다 함께 고르는 중(수하물 초과 요금)

  /* ---------- 화면 조각 ---------- */
  // 자리 → 화면 모서리(차례가 시계 방향으로 돌게). 온라인이면 내가 왼쪽 아래
  function corners(n) { const a = { 2: ["bl", "tr"], 3: ["bl", "tl", "tr"], 4: ["bl", "tl", "tr", "br"] }[n], me = net && net.mine > 0 ? net.mine : 0; return Array.from({ length: n }, (_, k) => { const at = (x) => (S && S.order ? S.order.indexOf(x) : x); return a[(at(k) - at(me) + n) % n]; }); }
  // 보관한 찬스카드는 나와 팀원에게만 앞면, 나머지에게는 뒷면(사용자 2026-12-31 「상대방이 모르게 하고 화면에 덮어놔」). 한 기기에서 여럿이 하면 현황판에는 늘 뒷면이고, 뽑은 순간에만 보임(shown)
  const sees = CM.sees = (k) => { const m = meSeat(), p = D.players; return m >= 0 && m < p.length && (m === k || (D.opt.team && p[m].team === p[k].team)); };
  const shown = (k) => sees(k) || (net.mine == null && meSeat() < 0 && D.players[k].kind !== "com"), hidden = (e) => CM.chance.get(e.id).fx.k === "hold" && !shown(e.p);
  const meSeat = () => { if (net && net.mine != null) return net.mine; const h = D.players.flatMap((p, k) => (p.kind === "com" ? [] : [k])); return h.length === 1 ? h[0] : -1; }; // 이 화면의 「나」. 한 기기에서 여럿이 하면 없음
  function drawPlates() { // 현황판은 hud.js. 여기서는 온라인 · 연출 설정만 넘김
    scene.me(meSeat()); HUD.draw(D, { corners: corners(D.players.length), me: meSeat(), bag: bagSeat(), mine: net ? net.mine : null, calm: pref.cine === "off", rate: rate(), voice: CM.voice.badge, off: (k) => !!(room && room.seats[k] && (!room.seats[k].uid || !here[room.seats[k].uid])) });
    CM.talk.at(meSeat(), (id) => { if (net && net.talk) net.talk(id).catch(() => toast("말풍선을 보내지 못했어요.")); }); roundText(net ? net.now() : Date.now()); U.pot(scene, D); H.refresh(D); drawTide(); drawRule(); drawBag();
  }
  // 가진 캡슐: 내 현황판 바로 옆에 늘 놓여 있고, 내가 굴릴 차례에만 밝아지며 쓸 수 있음(사용자 2027-01-01 「캡슐 위치 더 좋은데 없나」 — 주사위 옆 판 위로 되돌리지 말 것). 한 기기에서 여럿이 하면 차례인 사람 것
  const bagSeat = () => { const m = meSeat(); return m >= 0 ? m : D.players[D.turn].kind === "com" ? -1 : D.turn; }, canBag = () => !!(S && mine() && S.phase === "roll" && !running && S.turn === bagSeat());
  function drawBag() {
    let e = $("#bag"); const k = D && D.map && D.phase !== "end" ? bagSeat() : -1, list = k < 0 ? [] : D.players[k].items || [], bill = k >= 0 && D.players[k].policy ? `<button data-policy="${k}" aria-label="학생자치회 정책 보기"><i class="im is-bill">${TW.BILL}</i><b>정책</b></button>` : "", h = (bill || list.length) && $(`#plates [data-k="${k}"]`); if (!h) { if (e) e.hidden = true; return; } if (!e) { e = document.createElement("div"); e.id = "bag"; hud.append(e); }
    const on = canBag(), html = SL.bag(list, on && G.items.canTrick(S, S.turn).length, bill), right = h.classList.contains("is-r"), low = /hp--b/.test(h.className); if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; } e.hidden = false; e.classList.toggle("is-on", on);
    const gap = 10, a = h.offsetLeft, b = h.offsetTop; e.style.left = right ? "" : a + h.offsetWidth + gap + "px"; e.style.right = right ? innerWidth - a + gap + "px" : ""; e.style.top = low ? "" : b + "px"; e.style.bottom = low ? innerHeight - b - h.offsetHeight + "px" : "";
  }
  addEventListener("resize", () => setTimeout(() => D && !hud.hidden && drawBag(), 60));
  // 학생자치회가 실시한 정책: 지켜야 하는 동안 늘 위에 보임
  function drawRule() {
    let e = $("#rule"); const r = D && D.phase !== "end" && D.rule; if (!r) { if (e) e.hidden = true; return; } if (!e) { e = document.createElement("div"); e.id = "rule"; hud.append(e); }
    const tl = $(".hp--tl"); e.style.left = tl ? tl.offsetLeft + tl.offsetWidth + 8 + "px" : ""; e.hidden = false; e.style.setProperty("--c", color(r.by)); e.innerHTML = `${TW.AGENDA[r.id].icon}<p><b>${TW.title(r.id, r.lv)}</b><small>${[r.left ? r.left + "라운드 남음" : "", r.out ? esc(name(r.by)) + "만 빠짐" : ""].filter(Boolean).join(" · ")}</small></p>`; e.setAttribute("aria-label", `지금 정책 ${TW.title(r.id, r.lv)}`);
  }
  const roundText = (now) => { const t = U.clock(D, now), a = t.split(" · "), end = D.last || D.phase === "end"; $("#round").textContent = t; // 판 위의 시계에 두 줄로. 마지막 5분은 시간 색만 바뀜
    if (a[1]) scene.clock(a[0], a[1], D.limit - now < 3e5); else if (end && D.limit) scene.clock("마지막", "라운드", true); else scene.clock("라운드", String(D.round), false); };
  const plateXY = HUD.spot, cardXY = (k) => (CM.piles && CM.piles.goal(k)) || plateXY(k); // 산 카드는 현황판이 아니라 게임판 옆 카드 더미로(js/piles.js)
  const landed = (e) => { if (!CM.piles || !CM.piles.land()) return; const g = CM.piles.goal(e.p); if (g && !short()) { scene.burst(g[0], g[1], color(e.p), 10); snd("card", .5); } };
  const best = {}; // 이 판에서 이미 축하한 금액(왔다 갔다 해도 한 번만)
  function cash(k, n, label) { const p = D.players[k], from = p.cash; p.cash += n; HUD.cash(D, k, n, label); if (n > 0) rich(k, from, p.cash); }
  // 현금이 5,000만 · 1억을 처음 넘는 순간(사용자 2026-12-29 「돈도 많이 모이면 뭔가 성취감을」): 현황판 도장 + 돈더미에서 금빛
  function rich(k, from, to) {
    const id = S && S.id + ":" + k, lv = CM.piles ? A.purse().rich.filter((x) => from < x && to >= x).pop() : 0; if (!lv || lv <= (best[id] || 0)) return; best[id] = lv; if (short()) return;
    const g0 = gen, t0 = performance.now(), open1 = () => { const e = document.querySelector(`#plates [data-k="${k}"] .hp__m`), r = e && e.getBoundingClientRect(), x = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(x && x.closest("#plates")); }; // 레벨 업 같은 큰 장면에 가려지지 않게 기다렸다가
    (function go() { if (!D || g0 !== gen) return; if (!open1() && performance.now() - t0 < 12000) return setTimeout(go, 250); stamp(k, `${M(lv)} 돌파!`, "star", "gold"); const at = CM.piles.money(k); if (at) scene.burst(at[0], at[1], "#ffd766", lv > 5000 ? 30 : 18); snd("coinBig", .5); })();
  }
  let logs = []; function note(k, t) { logs.push([k, t]); logs = logs.slice(-80); /* 판 위에는 셋까지, 나머지는 메뉴의 「지난 일」 */ logEl.innerHTML = logs.slice(-3).map(([a, b]) => `<p><i style="background:${a == null ? "#8aa0b8" : color(a)}"></i>${b}</p>`).join(""); }
  let tm = 0; function toast(t, ms = 2300) { say.textContent = t; say.className = "is-on"; clearTimeout(tm); tm = setTimeout(() => { say.className = ""; }, ms); }
  addEventListener("cm:slow", (e) => toast(`화면 여는 데 오래 걸렸어요 (${e.detail})`, 7000));
  // 알림은 pop.js: shout = 가운데 바다 위 큰 글자, stamp = 그 사람 현황판에 찍는 도장. 말은 짧게(사용자 「뭔가 게임성 있게」 2026-12-26)
  const shout = (w, o) => { CM.cast.shut(); return POP.shout(w, o); }, stamp = (k, w, icon, tone) => POP.stamp(k, w, { icon, tone }), pic = (id) => A.mini(id).src, cardPic = (id) => A.chance(id) || "card";
  function open(html, cls = "") { if (cls.includes("is-end") || (cls !== "is-card" && mine())) H.close(); /* 내가 고를 창이 뜨면 부동산 보기는 비킴 */ document.querySelectorAll(".lvup").forEach((x) => x.remove()); if (cls !== "is-card") snd("open", .4); layer.innerHTML = html; layer.className = cls; layer.hidden = false; document.body.classList.add("is-modal"); }
  function shut() { if (!layer.hidden) snd("close", .3); layer.hidden = true; layer.innerHTML = ""; document.body.classList.remove("is-modal"); }
  const setting = () => !layer.hidden && !!$(".set", layer); // 설정 창은 다른 사람이 두어도 닫히지 않음. 닫으면 decide
  function clearUI() { if (ungauge) { ungauge(); ungauge = null; } if (!setting() && !BUY.held && !(kw && kw.box.isConnected) && !MC.keep(S, mine() || seeing())) shut(); LV.stop(); bar.hidden = true; bar.innerHTML = ""; mid.innerHTML = ""; mid.className = ""; scene.pick(null); sold.clear(); choice = swapMine = null; const g = $("#bag"); if (g) g.classList.remove("is-on"); }
  const short = () => pref.cine === "off"; const buzz = (v) => { try { if (navigator.vibrate) navigator.vibrate(v); } catch (e) {} }, overXY = (k) => { const [x, y] = scene.tokenXY(k); return [x, y - scene.unit() * 1.6]; }; // overXY: 말의 머리 위
  // 산 땅의 카드를 보여 주고 그 사람 현황판으로. 연출 끄기면 잠깐 쉬기만
  const deal = (e) => CM.claim.on() && !short() && P.get(G.idOf(e.t)).type === "city" ? claim(e) : short() ? sleep(400) : H.got(D, e, { to: cardXY(e.p), ms: (pref.cine === "short" ? .6 : 1) * TP.got / rate() });
  // 내가 고른 구매 창에서 이어지는 연출(buy.js). 창이 없으면(컴퓨터 · 다른 사람) false
  // 「역전!」: 1위가 바뀌면(현황판이 cm:rank 를 보냄) 가운데에 한 번. 초반에는 1위가 자주 바뀌므로 3라운드부터
  // 후반이 시작된 순간 한 번 알림(다시 들어온 경기에서는 뜨지 않음)
  let half = { id: null, on: false };
  async function halftime() {
    const on = D.phase !== "end" && G.late(D), was = half.id === D.id ? half.on : null; half = { id: D.id, on }; if (was !== false || !on) return;
    const more = [E.late.gold && "황금카드가 쏟아져요", E.late.allIn && !D.map && "마카오 올인 가능"].filter(Boolean).join(" · "); note(null, `후반전 시작${more ? ` · ${more}` : ""}`); snd("half", .65); CM.sound.cry("half"); await shout("후반전!", { sub: more, ms: 1500 });
  }
  let overtake = null; addEventListener("cm:rank", (e) => { if (S && D && D.round >= 3 && !document.hidden) CM.sound.cry("top"), overtake = D.opt.team ? upset(e.detail.seat) : shout("역전!", { sub: `${esc(name(e.detail.seat))} 1위`, ms: 900 }); });
  // 팀전: 이기는 팀이 바뀌면 총자산 명판에서 터지는 연출(js/flip.js). 게임판은 그대로 보임. 연출 끄기 · 짧게면 작은 글자만
  function upset(seat) {
    const win = D.players[seat].team, team = D.players.flatMap((p, k) => (p.team === win && !p.out ? [k] : []));
    if (short() || !CM.flip({ win, snd, hit: () => team.forEach((k) => { const [x, y] = scene.tokenXY(k); scene.burst(x, y, color(k), 16); }) })) return shout("역전!", { sub: `${CM.teamUI.name(win)} 팀 1위`, ms: 900 });
    return ST.wait(TP.flip.ms * .8);
  }
  const bought = (e) => BUY.play(D, e, { to: cardXY(e.k === "build" && e.to != null ? e.to : e.p), k: short() ? 0 : (pref.cine === "short" ? .55 : 1) * (e.k === "build" ? TP.buildCard : 1) / rate(), snd, shut, claim: (x) => claim(e, x) });
  // 공포맵에서 산 순간(js/claim.js): 내 창에서는 카드 자리에서, 다른 사람 차례에는 칸에서 카드가 나옴. 실체(4단계)는 raise 에서 크게
  const claim = (e, x) => { const q = D.own[e.t], lv = e.lv || (e.k === "acquire" ? q.lv : 0), s1 = Object.assign({}, D, { own: Object.assign({}, D.own, { [e.t]: Object.assign({}, q, { lv }) }) }); if (short() || (lv === 4 && e.k !== "acquire")) return Promise.resolve();
    return CM.claim.play(Object.assign({ id: G.idOf(e.t), lv: Math.min(lv, 3), was: e.k === "build" ? q.lv : lv - 1, name: esc(name(e.p)) + (e.to != null && e.k === "build" ? " 도움" : " 소유"), color: color(e.p), toll: M(G.toll(s1, e.t)), from: scene.tileXY(e.t), to: cardXY(e.k === "build" && e.to != null ? e.to : e.p), k: (pref.cine === "short" ? .6 : 1) / rate(), snd, buzz }, x)); };

  // 랜덤으로 고른 사람(온라인에서 안 고른 사람도)에게 어떤 직업이 됐는지 출발할 때 보여 줌 — 사용자 2026-12-31 「랜덤은 게임 시작하면 어떤 직업 골라졌는지 알게하자」
  // 시작하기 전(고르기 · 대기실 · 선공 카드 · 「출발!」)에는 어디에도 보이지 않게 가려 둠(veil): 얼굴은 자리 번호, 말은 아직 안 나옴
  const dealt = new Set(); // 한 기기에서 랜덤을 고른 자리(온라인은 방 정보에 직업이 비어 있음)
  const veil = (s) => { s.players.forEach((p, k) => { if (p.kind !== "com" && (room ? room.seats[k] && !room.seats[k].char : dealt.has(k))) { p.char = null; p.veil = 1; } }); return s; };
  async function lucky() {
    const ks = D.players.map((p, k) => k).filter((k) => D.players[k].veil); dealt.clear(); if (!ks.length) return; const at = S, g = gen; snd("good", .6);
    await X.lucky(ks.map((k) => ({ id: at.players[k].char, name: D.players[k].name, color: color(k) })), TP.lucky / rate()); if (g !== gen || !D) return;
    ks.forEach((k) => { D.players[k].char = at.players[k].char; delete D.players[k].veil; }); scene.redraw(D); drawPlates();
  }

  /* ---------- 일어난 일 연출 ---------- */
  const EV = {
    async begin(e) { if (e.n !== drawn) await shout("출발!", { sub: `${esc(name(e.first))} 먼저`, ms: 1300 }); await lucky(); if (e.hot.length) await trend([], e.hot, true); else if (G.tideOf(S)) await tideCut(true, true); },
    async hot(e) { if (!layer.hidden) shut(); D.hot = { t: e.to, next: e.next }; await trend(e.from, e.to, false); },
    async turn(e) { overtake = null; HUD.settle(D); await overtake; await CM.alert.moment({ rate: rate() }); /* 새로 승리 직전이 된 사람이 있으면 한 장면(js/alert.js) */ D.turn = e.p; D.phase = "roll"; D.players[e.p].fly = false; scene.speed(rate()); scene.clearDice(); scene.focus(null); scene.redraw(D); drawPlates(); snd("turn", .22); if (net.mine === e.p) await shout("내 차례!", { small: true, ms: TP.mine }); else if (act1(e)) { chase(e.p); await sleep(TP.comTurn); } },
    async round(e) { D.round = e.r; drawPlates(); Object.keys(D.x2).forEach((i) => { if (D.x2[i] && D.x2[i] <= e.r) delete D.x2[i]; }); D.oly = D.oly.filter((x) => !x.until || x.until > e.r); D.cuts = D.cuts.filter((c) => !c.until || c.until > e.r); scene.redraw(D); if (D.digs && D.digs.length) await lampsOn(1); },
    async surge(e) { // 용원 후반: 누군가 정해진 바퀴를 마치면 모두의 이용료가 오름(economy.js 의 surge). 지금 배수는 왼쪽 위 알림표(drawTide)에 남음
      if (!layer.hidden && !setting()) shut(); scene.redraw(D); drawPlates(); note(null, `모든 가게 이용료 ${e.rate}배`); snd("chase", .6); if (!short()) ST.shake(4);
      await shout(`이용료 ${e.rate}배!`, { sub: `${esc(name(e.p))} ${e.laps}바퀴 완주 · 지금부터 모든 가게`, ms: short() ? 1100 : 2000 });
    },
    async tide(e) { if (!layer.hidden && !setting()) shut(); await tideCut(e.high); },
    // 용원의 모서리(js/town.js): 도서관 책 · 헬스 404
    async book(e) { const p = D.players[e.p]; p.books = (p.books || []).concat(e.id); drawPlates(); note(e.p, `${TW.name(e.id)} · ${TW.up(e.id)}`); snd("flip", .6); setTimeout(() => snd("good", .5), 320 / rate()); await TW.book({ id: e.id, who: meSeat() === e.p ? "" : p.name, color: color(e.p), ms: (short() ? 1000 : 2300) / rate() }); },
    async libpass(e) { const on = e.c >= e.of; note(e.p, `도서관 지나감 · 도장 ${e.c}/${e.of}`); snd("thud", .45, 1.25); stamp(e.p, on ? "도장 완성! 책 한 권" : `도서관 도장 ${e.c}/${e.of}`, "star", on ? "gold" : "blue"); await sleep(on ? 650 : 420); },
    async nobook(e) { note(e.p, "능력치가 모두 가장 높음"); stamp(e.p, "책을 다 읽었다!", "star", "blue"); await sleep(600); },
    async gym(e) { note(e.p, `헬스 404 · ${e.taps}번 · 성공량 ${M(e.per)}`); snd(e.step > 2 ? "good" : "tick", .5); if (performance.now() - TW.shown > 6000) await shout(`${e.taps}번!`, { sub: `운동 성공량 ${M(e.per)}`, ms: 1100 }); },
    // 용원의 새 칸(js/stall.js): 어시장 · 인형뽑기 · 캡슐뽑기 · 벼룩시장. 통발의 자리는 놓은 사람에게만 보임
    async trap(e) { // 말이 통발을 바다로 던짐. 놓은 사람의 화면에서만 진짜 칸으로, 남에게는 바다 한가운데로(자리는 비밀)
      const own = e.p === meSeat() ? (S.traps || []).filter((x) => x.o === e.p).map((x) => scene.tileXY(x.t)) : null; note(e.p, "통발을 몰래 놓음"); const cry = shout("통발 놓기!", { sub: `${esc(name(e.p))} · ${e.n > 1 ? `${e.n}개를 ` : ""}어디에 놓았을까요?`, ms: 1500 }); snd("fly", .5);
      await scene.sink(SL.pic("trap-set"), e.p, own, e.n || 1, (i) => { snd(i % 2 ? "release" : "arrive", .6); snd("waves", .45); ST.shake(2); }); await cry; },
    async snare(e) { // 발밑이 출렁 → 그물이 덮침(쾅) → 잠깐 멈칫 → 통째로 들어 올려 흔들리는 동안 돈이 빠져나감 → 툭 떨어짐
      const [x, y] = scene.tileXY(e.t); note(e.p, `${esc(name(e.to))}의 통발에 걸림 · ${M(e.amt)}`); snd("waves", .5); let cry = null;
      await scene.cage(SL.pic("trap-set"), e.p, { snap() { snd("hit", .75); ST.shake(7); buzz(30); scene.burst(x, y, "#9fe3ff", 26); cry = shout("통발에 걸렸다!", { sub: `${esc(name(e.to))}에게 ${M(e.amt)}`, ms: 1900 }); }, async up() { cash(e.p, -e.amt, "통발"); await scene.coins(...scene.tokenXY(e.p), ...plateXY(e.to), 16); cash(e.to, e.amt, "통발"); snd("coin", .45); }, land() { snd("thud", .5); ST.shake(3); scene.puff(x, y, "#dff3ff", 7, 1.2); } }); await cry; },
    async gull(e) { D.gull = { on: e.to, by: e.p, left: G.items.gullFee(D).length }; snd("waves", .5); note(e.p, `${esc(name(e.to))}에게 갈매기를 보냄`); const cry = shout("갈매기 출동!", { sub: `${esc(name(e.to))}에게 날아갔어요`, ms: 1500 }); await scene.gull(SL.pic("gull"), ...scene.tokenXY(e.p), ...overXY(e.to), false, 1200); scene.feather(...overXY(e.to), 6); drawPlates(); await cry; },
    async gullmove(e) { note(e.p, `갈매기가 ${esc(name(e.from))}에게서 옮겨 옴`); snd("waves", .5); const cry = shout("갈매기가 옮겨 왔다!", { sub: `${esc(name(e.from))}에게서 ${esc(name(e.p))}에게`, ms: 1300 }); await scene.gull(SL.pic("gull"), ...overXY(e.from), ...overXY(e.p), false, 900); if (D.gull) D.gull.on = e.p; drawPlates(); await cry; },
    async gullbite(e) { // 높이 떠올랐다가 내려꽂혀 낚아챔(멈칫) → 깃털이 흩날리고, 돈을 물고 보낸 사람에게
      note(e.p, `갈매기가 ${M(e.amt)} 물어 감`); const pre = D.gull; delete D.gull; drawPlates(); const big = !e.left; snd("fly", .5); await scene.dive(SL.pic("gull"), e.p, () => { snd("hit", big ? .7 : .5); ST.shake(big ? 6 : 3); buzz(big ? 30 : 15); scene.feather(...scene.tokenXY(e.p), big ? 11 : 7); cash(e.p, -e.amt, "갈매기"); });
      await scene.gull(SL.pic("gull"), ...scene.tokenXY(e.p), ...plateXY(e.to), true); cash(e.to, e.amt, "갈매기"); snd("coin", .4); if (pre) { pre.left = e.left; if (e.left) D.gull = pre; else stamp(e.p, "갈매기가 떠났다!", "star", "blue"); } drawPlates(); await sleep(250); },
    async play(e) { note(e.p, `미니게임 · ${PG.GAMES[e.game].name}`); mid.innerHTML = ""; open(PL.reel(E.play.list), "is-odd"); await PL.spin($(".rl", layer), e.game, { snd, rate: rate(), brief: short() }); },
    async match(e) { // 결과를 보여 주고, 이긴 사람의 현황판에 구슬 하나
      if (e.won != null) D.players[e.won].marbles = e.got; mid.innerHTML = ""; open(PL.result(D, e), "is-odd"); const me = meSeat(); snd(e.won == null ? (e.ghost != null && e.ghost === me ? "win" : "bad") : me < 0 || e.won === me ? "win" : "good", .5); note(e.won == null ? e.p : e.won, `${PG.GAMES[e.game].name} · ${e.won == null ? (e.ghost != null ? `${esc(name(e.ghost))} 님이 구슬을 막음` : "이긴 사람 없음") : `구슬 ${e.got}개`}`); await sleep(2600); shut(); drawPlates(); if (e.won != null) stamp(e.won, `구슬 ${e.got}개!`, "star", "blue");
    },
    async claw(e) { // 누가 하든 같은 기계에서 집어 올림(내 것 · 같이 보던 것은 열린 창 그대로 이어서)
      cash(e.p, -e.cost, "뽑기 값"); if (!(short() && !kw)) { const c = kw && kw.box.isConnected ? kw : cabinet({ cost: e.cost }, e.p, false); await c.play(e); kw = null; shut(); } kw = null;
      if (e.id) { const p = D.players[e.p]; p.items = (p.items || []).concat(e.id); note(e.p, `인형뽑기 · ${SL.who(e.id)} 캡슐`); await CM.summon({ id: e.id, who: p.name, snd, cut: true, rate: rate() }); return drawPlates(); }
      note(e.p, `인형뽑기 · ${e.amt ? M(e.amt) + " 받음" : "빈손"}`); if (!e.amt) { snd("bad", .4); return shout("빈손!", { sub: "아무것도 안 걸렸어요", ms: 1000 }); } const kind = e.kind, [x, y] = scene.tokenXY(e.p), big = e.amt >= 1500; snd(big ? "win" : "good", .5); scene.burst(x, y, "#ffd54a", big ? 30 : 16); scene.lift(SL.pic(SL.DOLL(kind)), x, y - scene.unit() * .5, { w: big ? 1.9 : 1.4, up: 1.1, ms: 1500 }); const cry = shout(E.claw.dolls[kind][0] + "!", { sub: `${M(e.amt)}`, ms: big ? 1500 : 1100 }); await scene.coins(x, y, ...plateXY(e.p), big ? 18 : 9); cash(e.p, e.amt, "인형뽑기"); snd("coin", .45); await cry;
    },
    async item(e) { const p = D.players[e.p]; p.items = (p.items || []).concat(e.id); note(e.p, `캡슐뽑기 · ${SL.who(e.id)}`); const seen1 = !short() && !ownSeat(p, e.p); if (seen1) { const c = kw && kw.finish && kw.box.isConnected ? kw : capsuleBox(e.p, false); await c.finish(); } /* 누가 뽑든 손잡이부터 모두 같이 봄 */ const w0 = CM.summon({ id: e.id, who: p.name, snd, cut: short(), rate: rate() }); kw = null; if (seen1) shut(); await w0; drawPlates(); if (!G.items.choices(D, e.p, e.id) && !short()) { const w = SL.why(D, e.p, e.id); note(e.p, `${SL.name(e.id)} · ${w}`); stamp(e.p, "갖고 있기", SL.orb(e.id), "blue"); if (act1(e)) toast(w); }
      },
    async bagfull(e) { note(e.p, `가방이 가득 차 ${M(e.amt)} 받음`); stamp(e.p, `가방 가득! +${M(e.amt)}`, "star", "green"); await scene.coins(...scene.tokenXY(e.p), ...plateXY(e.p), 7); cash(e.p, e.amt, "캡슐뽑기"); await sleep(400); },
    async useitem(e) { const p = D.players[e.p], a = (p.items || []).slice(), i = a.indexOf(e.id); if (i >= 0) a.splice(i, 1); p.items = a; drawPlates(); const on = e.t != null ? esc(pname(e.t)) : e.to != null ? esc(name(e.to)) : e.side != null ? `${esc(CM.engine.place(e.side * G.N / 4).name)} 다음 줄` : e.back ? "뒤로 한 칸" : ""; note(e.p, `${SL.evil(e.id) ? SL.who(e.id) : SL.name(e.id)} 사용${on ? " · " + on : ""}`);
      const big = grand(); if (big) { CM.strike.dim(); if (BLOW[e.id]) CM.strike.ready(BLOW[e.id]); } await CM.cast.open({ big, id: e.id, who: esc(name(e.p)), sub: e.id === "umbrella" ? `${on} 통행료 없음` : on, rate: rate(), plain: short() }); if (big && BIG[e.id]) await BIG[e.id](e);
      if (e.id === "horn") { D.x2[e.t] = D.round + E.items.rounds; scene.redraw(D); scene.press(e.t); } if (e.id === "lock") { const a = homes(e.p); D.locks = (D.locks || []).filter((x) => x.o !== e.p).concat(a.map((t) => ({ t, o: e.p, until: D.round + E.items.rounds }))); scene.redraw(D); scene.glow(a); } if (e.id === "dash") { D.players[e.p].dash = 1; drawPlates(); } if (big && BIG[e.id] && !GOES[e.id]) await CM.cast.wait(820 / rate()); if (HERE[e.id]) CM.strike.end(); },
    async foil(e) { const a = (D.players[e.p].items || []).slice(); a.splice(a.indexOf("umbrella"), 1); D.players[e.p].items = a; drawPlates(); note(e.p, `${SL.name("umbrella")} 캡슐로 빌런 ${SL.HERO[e.id][0]} 막음`); const big = grand(); CM.cast.shut(); if (big) CM.strike.dim(); await CM.cast.open({ big, id: "umbrella", who: esc(name(e.p)), sub: `빌런 ${SL.name(e.id)}의 공격을 막았어요`, rate: rate(), plain: short() }); if (big) { snd("waves", .5); await blow("still", { a: scene.tokenXY(e.by), b: scene.tokenXY(e.p), pts: [scene.tokenXY(e.by)] }, 1.5); } snd("guard", .5); CM.cast.say(`빌런 ${SL.name(e.id)}의 공격을 막았어요`); await CM.cast.wait(800 / rate()); },
    async vbreak(e) { // 건물이 모두 무너지고, 랜드마크가 아니었으면 깃발까지 바뀜(took)
      const [x, y] = scene.tileXY(e.t), nm = esc(pname(e.t)); const big = CM.strike.on || grand(); if (big) { await CM.strike.aim([[x, y]], 1.9, 240, { u: scene.unit(), up: 1.1 }); snd("fly", .6); await CM.strike.beam([x, y]); snd("slam", .9); snd("hit", .6); await CM.cast.wait(150); } else { snd("slam", .7); ST.shake(10); } const said = CM.cast.say(e.took ? `${nm} 부수고 빼앗기!` : `${nm} 랜드마크 박살! 땅은 남아요`); if (!big) { scene.burst(x, y, "#8fd8ff", 30); scene.burst(x, y, "#c9b79a", 30); scene.press(e.t); } delete D.x2[e.t]; Object.assign(D.own[e.t], { lv: 0, paid: e.paid }); scene.redraw(D); if (big) { await CM.cast.wait(780 / rate()); CM.strike.end(); } await sleep(big ? 260 : 500);
      if (e.took) { await scene.card.pull(e.t, e.to, false, () => snd("flip", .6)); D.own[e.t].o = e.p; await scene.card.plant(e.t, e.p); scene.redraw(D); scene.pop(e.t); scene.burst(x, y, color(e.p)); snd("buy", .7); }
      drawPlates(); note(e.p, `${esc(name(e.to))}의 ${nm} ${e.took ? "부수고 빼앗음" : "랜드마크 부숨"}`); if (said) await CM.cast.wait((e.took ? 150 : 700) / rate()); else await shout(e.took ? "부수고 빼앗기!" : "랜드마크 박살!", { sub: e.took ? `${esc(name(e.to))}의 ${nm}` : `${nm} · 땅은 ${esc(name(e.to))}에게 남아요`, ms: 1400 }); },
    async vcool(e) { const big = CM.strike.on || grand(), b = scene.tokenXY(e.to); if (big) { await CM.strike.aim([b], 1.75, 200, { u: scene.unit(), up: .7 }); snd("zap", .6, 1.2); await CM.strike.block(b); snd("guard", .7, 1.3); Object.assign(D.players[e.to], { nap: 1, ice: 1 }); drawPlates(); note(e.p, `${esc(name(e.to))} · 얼어서 한 차례 쉬고 통행료도 못 받음`); CM.cast.say(`${esc(name(e.to))} · 얼어서 한 차례 쉬고 통행료도 못 받음`); return void await CM.cast.wait(640 / rate()); } snd("zap", .45, 1.2); await hex(e, { nap: 1, ice: 1 }, "얼어서 한 차례 쉬고 통행료도 못 받음"); },
    async vswap(e) { const pts = () => [e.a, e.b].map(scene.tileXY); if (grand()) { setTimeout(() => { snd("pluck", .9); snd("slam", .45, 1.5); }, 250 / rate()); await blow("doors", { b: scene.tokenXY(e.p), pts: [scene.tokenXY(e.p), scene.tokenXY(e.to)] }, 1.25, { at: pts(), r: 4 }); } snd("pluck", .6, .84); snd("fly", .5); D.players[e.p].pos = e.a; D.players[e.to].pos = e.b; await Promise.all([scene.slide(e.p, e.a), scene.slide(e.to, e.b)]); snd("hop", .5, .85); ST.shake(3); note(e.p, `${esc(name(e.to))}와 자리 바꿈`); CM.cast.say(`${esc(name(e.to))}와 자리를 바꿨어요`); await CM.cast.wait(500 / rate()); },
    async slip(e) { castHow = null; D.players[e.p].pos = e.t; snd("fly", .4, 1.3); const end = CM.cast.trail("snake", () => scene.tokenXY(e.p), scene.unit()); await scene.slide(e.p, e.t); end(); snd("hop", .5, .85); note(e.p, `${esc(josaRo(pname(e.t)))} 빠져나감`); await sleep(TP.arrive); mid.innerHTML = ""; },
    async dash(e) { delete D.players[e.p].dash; const hit = e.p === went.p ? Array.from({ length: Math.max(0, went.steps - 1) }, (_, i) => (went.from + i + 1) % G.N).filter((t) => D.own[t] && D.own[t].o === e.to) : []; if (hit.length && grand()) { CM.strike.dim(.7); snd("fly", .7); await blow("flames", { b: scene.tileXY(hit[0]), pts: hit.map(scene.tileXY), col: FIRE }, hit.length > 2 ? 1.15 : 1.4, { r: 6 }); snd("slam", .5); } snd("fly", .5); note(e.p, `${esc(name(e.to))} 가게 ${e.count}곳을 지나 ${M(e.amt)} 받음`); cash(e.to, -e.amt, SL.name("dash")); await scene.coins(...plateXY(e.to), ...plateXY(e.p), 4 + e.count * 2); cash(e.p, e.amt, SL.name("dash")); snd("coin", .45); CM.strike.end(); },
    async purge(e) { const p = D.players[e.p]; ["nap", "ice", "leech", "toxin", "web", "nopay"].forEach((x) => delete p[x]); if (D.bans) { D.bans = D.bans.filter((x) => x.o !== e.p); if (!D.bans.length) delete D.bans; } drawPlates(); const w = { nap: e.ice ? "얼음" : "잠", leech: "돈 뺏기기", toxin: "통행료 2배", web: "거미줄", nopay: "월급 없음", bans: "건물 금지" }, say = `${e.off.map((x) => w[x]).join(", ")} 사라짐!`; if (!CM.cast.on) snd("cure", .6); note(e.p, `${SL.name("cure")} · ${say}`); await tell("말끔해졌어요!", say, say, 900); CM.strike.end(); },
    async toxin(e) { await hex(e, { toxin: 1 }, `다음에 내는 통행료 ${E.items.toxin}배`, 600); },
    async vweb(e) { if (grand()) { snd("fly", .6); await blow("threads", { b: scene.tokenXY(e.to) }, 1.65); snd("hit", .7); } await hex(e, { web: 1 }, "다음은 주사위 한 개만", 760); },
    async web(e) { delete D.players[e.p].web; drawPlates(); note(e.p, `거미줄에 걸려 ${e.steps}칸만 감`); await stopped("web", scene.tokenXY(e.p), true, `거미줄! ${e.steps}칸만`, "주사위 한 개만큼만 가요"); },
    async mirror(e) { const a = (D.players[e.p].items || []).slice(); a.splice(a.indexOf("mirror"), 1); if (e.got) a.push(e.id); D.players[e.p].items = a; const say = `빌런 ${SL.name(e.id)}의 공격을 ${e.got ? "막고 그 캡슐을 가져와요" : "막았어요"}`, big = grand(); note(e.p, `${SL.name("mirror")} 캡슐로 빌런 ${SL.name(e.id)} ${e.got ? "막고 가져옴" : "막음"}`); CM.cast.shut(); if (big) CM.strike.dim(); await CM.cast.open({ big, id: "mirror", who: esc(name(e.p)), sub: say, rate: rate(), plain: short() }); if (big) { snd("hit", .5, .7); await blow("roots", { a: scene.tokenXY(e.by), b: scene.tokenXY(e.p) }, 1.5, { up: 1.6 }); } snd("guard", .6); drawPlates(); CM.cast.say(say); await CM.cast.wait(900 / rate()); },
    async vhalf(e) { if (e.lost) { const a = (D.players[e.to].items || []).slice(); a.splice(a.indexOf(e.lost), 1); D.players[e.to].items = a; } await hex(e, { nopay: 1 }, `다음 월급 없음${e.lost ? ` · ${SL.name(e.lost)} 캡슐 잃음` : ""}`, 560); },
    async vsleep(e) { if (grand()) { snd("wind", .6, .8); await blow("lids", { b: scene.tokenXY(e.to) }, 1.5); } await hex(e, { nap: 1 }, "다음 차례 쉬기", 900); },
    // 막히거나 못 하는 일: 까닭을 모두에게 보임(사용자 2027-01-02 「방어가 되거나 불가능한 상황이 생기면 해당 효과를 보여줘」)
    async deny(e) { const t = e.t == null ? "" : pname(e.t), W = { ban: ["건물을 못 지어요!", `${t} · ${SL.name("vban")}의 띠에 묶여 있어요`], rule: ["건물을 못 지어요!", "학생자치회 정책 · 건물 짓기 금지"], lock: e.id ? ["막아 냈다!", `${t} · ${SL.name("lock")}의 불꽃이 지켰어요`] : ["인수할 수 없어요!", `${t} · ${SL.name("lock")}의 불꽃이 지키고 있어요`] }[e.why]; note(e.p, `${W[0].replace("!", "")} · ${W[1]}`); await stopped(e.why, e.t == null ? scene.tokenXY(e.p) : scene.tileXY(e.t), !e.id, W[0], W[1]); },
    async frozen(e) { note(e.p, `${esc(name(e.to))} 얼음 · ${pname(e.t)} 통행료 없음`); await stopped("ice", scene.tokenXY(e.to), true, "얼어서 통행료를 못 받아요", `${esc(name(e.to))}의 ${pname(e.t)}`); },
    async nap(e) { note(e.p, `${e.ice ? "얼어서" : "잠들어서"} 한 차례 쉼`); await stopped(e.ice ? "ice" : "nap", scene.tokenXY(e.p), false, e.ice ? "꽁꽁… 한 차례 쉬어요" : "쿨쿨… 한 차례 쉬어요", esc(name(e.p))); delete D.players[e.p].nap; delete D.players[e.p].ice; drawPlates(); const [x, y] = scene.tokenXY(e.p); snd(e.ice ? "guard" : "good", .5, 1.3); scene.burst(x, y, e.ice ? "#bdefff" : "#c9b8ff", 26); },
    async vleech(e) { if (grand()) { snd("fly", .6); await blow("poison", { a: scene.tokenXY(e.p), b: scene.tokenXY(e.to) }, 1.6); snd("hit", .7); } await hex(e, { leech: { by: e.p, left: e.left } }, `${e.left}차례 동안 현금 ${E.items.leech.rate * 100}%씩 빼앗김`, 850); },
    async bitten(e) { CM.plight.kick(e.p); if (e.left) D.players[e.p].leech.left = e.left; else delete D.players[e.p].leech; drawPlates(); snd("bad", .4); note(e.p, `${SL.name("vleech")} · ${esc(name(e.to))}에게 ${M(e.amt)} 빼앗김`); cash(e.p, -e.amt, SL.name("vleech")); await scene.coins(...plateXY(e.p), ...plateXY(e.to), 7); cash(e.to, e.amt, SL.name("vleech")); await sleep(300); },
    async vban(e) { const b = scene.tileXY(e.t); if (grand()) { snd("fly", .6); await blow("sash", { b }, 1.55); snd("guard", .6); } D.bans = (D.bans || []).concat({ t: e.t, o: e.to, until: e.until }); drawPlates(); snd("bad", .5); scene.press(e.t); note(e.p, `${pname(e.t)} 건물 금지 · ${E.items.rounds}라운드`); CM.cast.say(`${pname(e.t)} ${E.items.rounds}라운드 동안 건물 금지`); await CM.cast.wait(800 / rate()); },
    async vrain(e) { CM.cast.say(`${esc(name(e.to))}에게 분신 ${e.hits} · ${M(e.amt)}`); note(e.p, `${esc(name(e.to))}에게 분신 ${e.hits} · ${M(e.amt)} 받음`); snd("hit", .5, 1.1); cash(e.to, -e.amt, SL.name("vrain")); await scene.coins(...plateXY(e.to), ...plateXY(e.p), 3 + e.hits * 3); cash(e.p, e.amt, SL.name("vrain")); },
    async vwipe(e) { for (const [k, i] of e.tiles.entries()) { const [x, y] = scene.tileXY(i); D.own[i].lv = e.lv[k]; scene.press(i); scene.burst(x, y, "#c9b79a", 20); scene.redraw(D); snd("hit", .5); ST.shake(4); await sleep(140); } drawPlates(); note(e.p, `${esc(name(e.to))}의 건물 ${e.tiles.length}곳 한 단계씩 무너짐`); await tell(`건물 ${e.tiles.length}곳이 베였어요`, `${esc(name(e.to))}의 건물 ${e.tiles.length}곳이 베였어요`); },
    async snatch(e) { const a = (D.players[e.to].items || []).slice(); a.splice(a.indexOf(e.id), 1); D.players[e.to].items = a; D.players[e.p].items = (D.players[e.p].items || []).concat(e.id); drawPlates(); snd("slam", .45); ST.shake(4); note(e.p, `${esc(name(e.to))}의 ${SL.name(e.id)} 따 옴`); await tell("캡슐 가져오기!", `${esc(name(e.to))}의 ${SL.name(e.id)} 캡슐을 빼앗았어요`); },
    async castle(e) { // 무한성: 모두 끝없는 방들 사이로 떨어졌다가 다른 칸에
      const put = () => e.moves.forEach(([k, , to]) => { D.players[k].pos = to; delete D.players[k].fly; }), names = e.moves.map(([k]) => D.players[k]); note(e.p, `${SL.name("castle")} · 모두 다른 칸으로`);
      if (grand()) { const c = [innerWidth / 2, innerHeight / 2]; snd("pluck", .9, .9); setTimeout(() => snd("slam", .7, .8), 180 / rate()); setTimeout(() => snd("wind", .8, .7), 260 / rate()); await blow("castle", { b: c, who: names.map((p, i) => A.dyed(p.char || "architect", "token", e.moves[i][0])) }, 1, { r: 9, dark: .9 }); put(); scene.setView(D); drawPlates(); snd("slam", .8, 1.1); snd("pluck", .8, 1.2); ST.shake(4); await CM.cast.wait(420 / rate()); } else { snd("fly", .6); put(); await Promise.all(e.moves.map(([k, , to]) => scene.slide(k, to))); }
      e.moves.forEach(([, , to]) => scene.press(to)); CM.cast.say("모두 다른 칸으로 뒤섞였어요"); await CM.cast.wait(600 / rate()); },
    async grab(e) { const b = scene.tileXY(e.t); if (grand()) { snd("fly", .6, 1.2); await blow("ribbon", { a: b, b: () => scene.tokenXY(e.to) }, 1.35, { at: [b, scene.tokenXY(e.to)], r: 4 }); } snd("fly", .6); D.players[e.to].pos = e.t; if (e.from !== e.t) await scene.slide(e.to, e.t); scene.press(e.t); snd("hop", .55); CM.cast.say(`${esc(name(e.to))} ${esc(josaRo(pname(e.t)))} 끌어와 ${M(e.amt)}`); note(e.p, `${esc(name(e.to))} ${esc(josaRo(pname(e.t)))} 끌어와 ${M(e.amt)} 받음`); cash(e.to, -e.amt, SL.name("hand")); await scene.coins(...plateXY(e.to), ...plateXY(e.p), 10); cash(e.p, e.amt, SL.name("hand")); snd("coin", .45); },
    async splash(e) { D.players[e.to].pos = e.t; const [x, y] = scene.tokenXY(e.to); snd("hit", .5); scene.burst(x, y, "#7cc8ff", 26); await scene.slide(e.to, e.t); note(e.p, `${esc(name(e.to))} ${esc(josaRo(pname(e.t)))} 밀려남`); await sleep(300); },
    async noflea(e) { note(e.p, "벼룩시장 · 바꿀 가게 없음"); stamp(e.p, "바꿀 가게 없음", "home", "blue"); await sleep(700); },
    async flea(e) { await EV.swap(e); /* 두 가게가 먼저 떠올라 자리를 바꾸고, 그다음 차액 */ if (!e.amt) return; const [a, b] = e.amt > 0 ? [e.p, e.to] : [e.to, e.p], n = Math.abs(e.amt); note(e.p, `벼룩시장 차액 · ${esc(josa(name(a), "이", "가"))} ${M(n)}`); snd("pay", .5); cash(a, -n, "차액"); await scene.coins(...plateXY(a), ...plateXY(b), 9); cash(b, n, "차액"); snd("coin", .4); },
    async chase(e) { // 추격전(economy.js 의 chase): 1등 현상금 · 1등 따라잡기가 켜지고 꺼짐. 켜져 있는 동안 1등 현황판에 「현상금」 이름표(hud.js)
      const who = D.players.filter((p) => p.alive && p.team === e.team).map((p) => esc(p.name)).join(" · "), K = E.chase; if (e.on) D.chase = e.team; else delete D.chase; drawPlates();
      if (!e.on) { note(null, "추격전 끝"); snd("chaseEnd", .5); return shout("추격전 끝!", { small: true, sub: e.flip ? "1등이 바뀌었어요" : "차이가 좁혀졌어요", ms: 900 }); }
      const side = (own) => D.players.map((p, k) => k).filter((k) => D.players[k].alive && (G.teamOf(D, k) === e.team) === own), top = side(true), face = (k) => A.portrait(D.players[k].char || "architect", k), tint = (k) => color(k);
      note(null, `1등 추격전 · ${who} 낼 통행료 ${K.toll}배`); const up = E.catch && K.catch > E.catch.chance; /* 1등을 잡을 확률이 평소보다 높을 때만 적음 */ snd("chase", .65); if (short()) return shout("1등 추격전!", { sub: `1등이 낼 통행료 ${K.toll}배${up ? ` · 따라잡기 확률 ${K.catch * 100}%` : ""}`, ms: 1300 });
      await CM.cut({ kind: "chase", small: `총자산이 ${D.opt.team ? "상대 편" : "2등"}의 ${K.on}배가 넘어요`, title: ["1등", "추격전!"], pills: [`1등이 낼 통행료 ${K.toll}배`, ...(up ? [`1등 따라잡기 확률 ${K.catch * 100}%`] : [])], hero: top.map((k) => A.pose(D.players[k].char || "architect", "joy", k)), names: top.map(name).join(" "), tint: top.map(tint), foes: side(false).map((k) => ({ src: face(k), name: name(k), tint: tint(k) })), rate: `×${K.toll}`, ms: cutMs("chase"), beats: [[CM.cut.HIT.chase[2], () => { snd("stamp", .55); ST.shake(5); }]] });
    },
    async lastround() { D.last = true; drawPlates(); note(null, "마지막 라운드"); snd("alert", .5); await shout("마지막 라운드!", { ms: 1400 }); },
    /* ---------- 용원의 동아리 ---------- */
    async agenda(e) {
      const t = TW.title(e.id, e.lv); D.players[e.p].policy = 0; note(e.p, `정책 실시 · ${t}`); drawBag(); const on = () => { if (e.left) { D.rule = { id: e.id, by: e.p, lv: e.lv, left: e.left }; drawPlates(); scene.redraw(D); } };
      await CM.decree.enact({ id: e.id, title: t, who: `${esc(name(e.p))} · 학생자치회`, lasts: e.left, rate: rate(), plain: short(), snd, buzz, chip: () => $("#rule"), on }); if (e.amt) { snd("coin", .5); cash(e.p, e.amt, "활동비"); await sleep(420); }
    },
    async adjourn(e) { const t = D.rule ? TW.title(e.id, D.rule.lv) : TW.title(e.id); delete D.rule; note(e.p, `정책 끝 · ${t}`); drawPlates(); scene.redraw(D); },
    async gift(e) { snd("card", .5); if (e.amt) { note(e.p, `캡슐이 가득 차서 ${M(e.amt)}`); cash(e.p, e.amt, "캡슐 대신"); } else { D.players[e.p].items = (D.players[e.p].items || []).concat(e.id); drawPlates(); note(e.p, `${SL.name(e.id)} 캡슐 선물`); stamp(e.p, `${SL.name(e.id)} 캡슐!`, "star", "blue"); } await sleep(420); },
    async allot(e) { const got = e.id === "bonus", w = got ? "지원금" : "회비"; note(null, `${w} · 모두 ${M(e.v)}`); snd(got ? "coin" : "pay", .5); e.all.forEach((x) => cash(x.p, x.amt, w)); await sleep(700); },
    async policy(e) { D.players[e.p].policy = e.list; drawPlates(); note(e.p, `새 정책 ${e.list.length}개`); const b = e.p === bagSeat() && $("#bag [data-policy]"); if (!b || short()) { snd("card", .5); stamp(e.p, `새 정책 ${e.list.length}개!`, "star", "blue"); return sleep(420); } await CM.decree.deal({ list: e.list, lv: G.items.might(D, e.p), from: scene.tokenXY(e.p), to: b, rate: rate(), snd }); },
    async strip(e) { snd("bad", .5); e.all.forEach((x) => { const a = (D.players[x.p].items || []).slice(); x.ids.forEach((id) => a.splice(a.indexOf(id), 1)); D.players[x.p].items = a; stamp(x.p, `캡슐 ${x.ids.length}개 압수`, "empty", "red"); }); note(null, e.all.length ? "모두 캡슐 압수" : "압수할 캡슐이 없음"); drawPlates(); await sleep(e.all.length ? 900 : 200); },
    async onair(e) { D.ads = (D.ads || []).filter((x) => x.by !== e.p).concat(e.tiles.map((t) => ({ t, o: e.p, by: e.p, until: e.until }))); snd("good", .5); scene.redraw(D); scene.glow(e.tiles); const w = e.tiles.map(pname).join(" · "); note(e.p, `방송 홍보 · ${w} 통행료 ${E.clubs.ad.rate}배`); await shout(e.tiles.length > 1 ? "특집 방송!" : "우리 가게 홍보!", { sub: `${esc(w)} 통행료 ${E.clubs.ad.rate}배`, ms: 1400 }); },
    async notrick(e) { note(e.p, `바꿔치기 · ${esc(name(e.to))}의 ${SL.name(e.got)}, 안 바꿈`); await sleep(300); },
    async wincap(e) { D.players[e.p].items = (D.players[e.p].items || []).concat(e.id); drawPlates(); snd("good", .5); const say = e.lap ? "무대 선물" : "승자의 선물"; note(e.p, `${say} · ${SL.name(e.id)} 캡슐`); await shout(`${say}!`, { sub: `${SL.name(e.id)} 캡슐을 ${e.lap ? "받았어요" : "뽑았어요"}`, ms: 1300 }); },
    async recycle(e) { D.players[e.p].items = (D.players[e.p].items || []).concat(e.id); drawPlates(); snd("good", .5); note(e.p, e.from == null ? `재활용 · ${SL.name(e.id)} 캡슐이 돌아옴` : `분리수거 · ${SL.name(e.id)} 캡슐을 주움`); stamp(e.p, e.from == null ? "재활용 성공!" : "분리수거!", "star", "green"); await sleep(500); },
    async ward(e) { CM.cast.shut(); CM.strike.end(); snd("guard", .6); note(e.p, `책의 힘으로 빌런 ${SL.name(e.id)} 막음`); await stopped("book", scene.tokenXY(e.p), false, "책의 힘!", `빌런 ${SL.name(e.id)}의 공격을 막았어요`); },
    async trick(e) { const swap = (k, a, b) => { const l = (D.players[k].items || []).slice(); l.splice(l.indexOf(a), 1); D.players[k].items = l.concat(b); }; swap(e.p, e.id, e.got); swap(e.to, e.got, e.id); drawPlates(); snd("flip", .6); note(e.p, `바꿔치기 · ${SL.name(e.id)} 주고 ${SL.name(e.got)} 받음`); await shout("바꿔치기!", { sub: `${SL.name(e.id)} 주고 ${esc(josa(SL.name(e.got), "을", "를"))} 받았어요`, ms: 1400 }); },
    async dig(e) { D.digs = (D.digs || []).filter((x) => x.o !== e.p).concat({ t: e.t, o: e.p, lv: D.own[e.t].lv, to: e.to, until: D.round + e.left }); scene.redraw(D); snd("build", .5); scene.press(e.t); note(e.p, `${pname(e.t)} 로봇 공사 시작 · ${E.step("levels")[e.to]}`); await shout("로봇 공사 시작!", { sub: `${esc(pname(e.t))} · ${e.left}라운드 뒤 ${E.step("levels")[e.to]}`, ms: 1300 }); },
    async again(e) { scene.clearDice(); if (e.extra) { snd("good", .55); note(e.p, `${moreBy(e.p)} · 한 번 더 굴리기`); } await shout(e.extra || e.spin ? "한 번 더!" : "더블!", { sub: e.spin ? `${SL.name("top")} 캡슐` : e.extra ? `${esc(name(e.p))} · ${moreBy(e.p)}` : "한 번 더", ms: e.extra ? 1000 : 850 }); },
    async dice(e) { // 떨어질 때마다 소리와 흔들림(점점 작게)
      const pow = e.aim == null ? .5 : (e.aim - 2) / 10, sh = .6 + pow * .8; // 세게 던질수록 높이 튀고 먼지 · 흔들림이 큼
      const crew = e.hit && e.ctl > E.dice.control, c = scene.center(), u = scene.unit(), sum = e.d[0] + e.d[1]; let out = false;
      const slam = () => { if (out) return; out = true; mid.innerHTML = `<div class="sum is-art${e.hit ? " is-hit" : ""}${crew ? " is-crew" : ""}" role="img" aria-label="${sum}">${[...String(sum)].map((n) => `<i class="dg" style="--x:${n % 5};--y:${n > 4 ? 1 : 0}"></i>`).join("")}</div>`; CM.sound.count(sum); ST.shake(5); scene.burst(c[0], c[1], "#ffd54a", 16); }; // 합은 마지막으로 튈 때 바로 「팍」 나오며 목소리로 읽음 → 기다리는 시간은 늘지 않음(사용자 「숫자 얼마인지도 뙇 하게 나오면 숫자도 자연스럽게 읽어줘」 2026-12-27)
      await scene.dice(e.d, { pow, from: plateXY(e.p), onHit: (n, k) => { snd("dice", [.75, .5, .3][n], [1, 1.12, 1.26][n] + k * .05); ST.shake([7, 3.5, 1.5][n] * sh); if (n === 2 && k) slam(); } });
      slam(); if (crew) scene.burst(c[0], c[1], CH.of(D.players[e.p].char).color, 26);
      if (e.hit) snd("good", .5); if (e.dbl) { snd("mono", .35, 1.3); [[-1.05, .3], [1.05, .75]].forEach(([a, b]) => { const x = c[0] + a * u, y = c[1] + b * u; scene.ring(x, y); scene.ring(x, y, "#fff3b0", 2.3); scene.burst(x, y - u * .5, "#ffd54a", 12); }); } foresee(e); await sleep(e.hit || e.dbl ? TP.diceBig : TP.dice);
    },
    async toomany(e) { note(e.p, CM.maps.say("더블 세 번 · 리조트행")); await shout("강제 휴식!", { sub: "더블 세 번", ms: 1000 }); },
    async move(e) { went = e; let n = 0; const paid = payday(e), end = D.players[e.p].dash && !short() ? CM.cast.trail("flame", () => scene.tokenXY(e.p), scene.unit()) : () => {}; if (act1(e)) tip(); D.players[e.p].pos = e.to; chase(e.p); await scene.hop(e.p, e.from, e.steps, (i, left) => { n++; paid(i); if (scene.ahead) scene.ahead.pass(left); const at = sideOf(scene.tileXY(i)[0]); if (left) snd("hop", .32, .94 + Math.min(n, 12) * .022, at); else { snd("hop", .55, .82, at); ST.shake(2); } }); end(); await sleep(TP.arrive); mid.innerHTML = ""; scene.clearDice(); await paid(); },
    // 카드로 이동: 말이 판을 직접 달려감(같은 칸이면 한 바퀴 — 사용자 「말이 직접 한바퀴 도는 모습을 보여줘」 2026-12-26). 리조트로 끌려가는 이동(steps 0)만 날아감
    async jump(e) {
      const how = castHow && castHow.p === e.p && !short() ? castHow.k : null; castHow = null; if (how === "spark" && grand()) return bolt(e); if (how) return leap(e, how);
      const paid = payday(e); D.players[e.p].pos = e.to; let n = 0; ST.guard(500); if (!e.steps) { snd("fly", .5); await scene.slide(e.p, e.to); }
      else await scene.run(e.p, e.from, e.steps, (i, left) => { paid(i); if (!left) { snd("hop", .55, .82); ST.shake(2); } else if (++n % 2) snd("hop", .22, .94 + Math.min(n, 20) * .018); });
      ST.next(true); await sleep(TP.arrive); mid.innerHTML = ""; scene.clearDice(); await paid();
    },
    async fly(e) { if (castHow && castHow.k === "spark") { note(e.p, `${SL.name("scooter")} 캡슐로 ${esc(josaRo(pname(e.to)))}`); return EV.jump(e); } const bus = CM.maps.info(D.map).busFare; // 판에서 이륙 → 비행 장면 → 말을 태운 비행기가 칸을 하나씩 지나 착륙. 연출을 끄면 비행 장면만 빠짐
      const p = D.players[e.p], from = e.from, pay = S.log.find((x) => x.n > e.n && x.n <= e.n + 2 && x.k === "salary" && x.p === e.p); p.pos = e.to; note(e.p, `${esc(pname(e.to))}행 ${bus ? "버스" : "비행기"} 탑승`);
      const cut = short() ? null : () => CM.flight({ from: G.idOf(from), to: G.idOf(e.to), name: [pname(from), pname(e.to)], en: P.get(G.idOf(e.to)).en || "", face: CM.assets.face(e.p, p.char), color: color(e.p), pay: pay ? M(pay.amt) : "", ms: (pay ? TP.flightPay : TP.flight) / rate() });
      let paid; const get = () => { if (pay && !paid) { early = pay.n; CM.sound.event(pay); paid = EV.salary(pay); } }; ST.guard(500); let n = 0; if (bus) await scene.bus(e.p, e.to, () => snd("bus", .6), (i, left) => { if (!i && left) get(); if (left && ++n % 3 === 0) snd("hop", .1, .8); }, short()); else await scene.fly(e.p, e.to, () => snd("fly", .6), cut, (i, left) => { if (!i && left) get(); if (left && ++n % 2) snd("hop", .16, 1.1 + Math.min(n, 20) * .018); }); ST.next(true); get(); await paid; // START 위에서 월급을 받음. START 에 내리면 내린 뒤에
    },
    async land(e) { // 칸이 눌리며 빛나고 바로 구매 창 · 올림픽 고르기 …로. 도착만 알리는 전체 화면을 다시 넣지 말 것(사용자 「처음에 드는 컷신 빼고 그냥 바로 주요컷신으로 들어가」 2026-12-27)
      scene.focus(e.t); scene.press(e.t); if (G.TILES[e.t].corner && !short()) { const [x, y] = scene.tileXY(e.t); scene.glow([e.t]); scene.burst(x, y, "#ffd766", 16); } await sleep(TP.land);
    },
    async catch(e) { // 상대 말을 따라잡음: 돈은 상대 현황판에서 내 현황판으로
      const [x, y] = scene.tokenXY(e.p), who = esc(name(e.to)); scene.burst(x, y, color(e.p), 18); ST.shake(3);
      if (!e.ok) { snd("bad", .3); note(e.p, `${e.top ? "1등 " : ""}${who} 따라잡기 · 놓침`); stamp(e.p, e.top ? "1등을 놓쳤다!" : "놓쳤다!", "empty", "blue"); return sleep(500); } // 놓친 쪽은 작게
      snd("hit", .6); snd("gold", .45); note(e.p, `${e.top ? "1등 " : ""}${who} 따라잡기 · ${M(e.amt)}`); const cry = shout(e.top ? "1등을 잡았다!" : "잡았다!", { sub: `${who}${e.rate ? ` 현금의 ${Math.round(e.rate * 100)}%` : ""} · ${M(e.amt)}`, ms: 1500 });
      cash(e.to, -e.amt, "잡힘"); await scene.coins(...plateXY(e.to), ...plateXY(e.p), Math.min(18, 6 + Math.round(e.amt / 40))); cash(e.p, e.amt, "따라잡기"); snd("coin", .45); await cry;
    },
    async level(e) { // 내 레벨 업은 한 장면(js/levelup.js), 다른 사람은 현황판만 빛남. 같은 때 풀린 건물도 여기서 함께 보여 줌
      D.players[e.p].laps = e.lap - 1; drawPlates(); HUD.level(e.p); const p = D.players[e.p], c = CH.of(p.char), own = net.mine == null ? p.kind !== "com" : net.mine === e.p, u = S.log.find((x) => x.n === e.n + 1 && x.k === "unlock" && x.p === e.p);
      snd("good", .5); note(e.p, `${c.name} Lv.${e.lv} · ${c.ability} ${CH.show(p.char, e.lv)}`); if (!own || short()) return;
      if (u) { told = u.n; note(e.p, `${E.step("levels")[u.lv]} 건설 가능`); } await CM.levelup({ char: p.char, lv: e.lv, seat: e.p, build: u ? u.lv : 0, rate: 1 / rate() });
    },
    async salary(e) { if (e.none) { D.players[e.p].laps = e.lap - 1; delete D.players[e.p].nopay; note(e.p, `${e.lap - 1}바퀴 완주 · ${SL.name("vhalf")} 때문에 월급 없음`); await stopped("nopay", scene.tokenXY(e.p), true, "월급이 없어요!", `빌런 ${SL.name("vhalf")}에게 빼앗겼어요`); return drawPlates(); } // START 가 번쩍 → 원화 뭉치가 솟구쳐 현황판으로 → 큰 금액 · 숫자가 촤르륵(js/wage.js). 바퀴가 늘수록 뭉치도 많음
      const done = () => { D.players[e.p].laps = e.lap - 1; HUD.cash(D, e.p, e.amt, "월급", 950); }, own = net.mine == null ? D.players[e.p].kind !== "com" : net.mine === e.p; note(e.p, `${e.lap - 1}바퀴 완주 · 월급 ${M(e.amt)}${e.extra ? ` (${CH.club() ? "책" : "투자자"} +${M(e.extra)})` : ""}`);
      scene.glow([0]); scene.press(0); D.players[e.p].cash += e.amt; await CM.wage({ at: scene.tileXY(0), to: plateXY(e.p), seat: e.p, amt: M(e.amt), extra: e.extra ? M(e.extra) : "", by: CH.club() ? "책" : "투자자", lap: e.lap - 1, big: own && pref.cine !== "off", rate: rate(), snd, land: done }); rich(e.p, D.players[e.p].cash - e.amt, D.players[e.p].cash);
    },
    async unlock(e) { snd("good", .45); note(e.p, `${E.step("levels")[e.lv]} 건설 가능`); if (net.mine == null ? D.players[e.p].kind !== "com" : net.mine === e.p) await shout("건설 해금!", { sub: E.step("levels")[e.lv], ms: 1100 }); },
    async pay(e) {
      const had = D.players[e.p].cash, big = e.why === "toll" && e.amt >= 300 && e.amt >= had * .4; // 큰 통행료는 카드 대신 「통행료 폭탄!」
      if (e.why === "toll" && e.to != null && !big && !short()) H.toll(D, e, 1150 / rate()); // 낸 도시의 카드
      if (e.why === "toll" && e.t != null && !short()) POP.mult(...scene.tileXY(e.t), ...scene.multAt(e.t), scene.unit()); // 배수가 걸린 칸
      // 돈은 실제로 가는 곳으로: 통행료 = 받는 사람 현황판, 항공권 · 리조트 · 카드 비용 = 그 칸. 가운데로 보내지 말 것(사용자 「왜 가운데로 빨려들어가는 느낌이 나는데」 2026-12-26)
      const to = e.to != null ? plateXY(e.to) : scene.tileXY(e.t != null ? e.t : D.players[e.p].pos), n = Math.min(18, 5 + Math.round(e.amt / 40)); snd("pay", .55); const fly = scene.coins(...plateXY(e.p), ...to, n), what = { toll: e.top ? `통행료 ×${E.chase.toll}` : "통행료", airport: AIR(), resort: "체크아웃", chance: "초과 요금" }[e.why] || "";
      cash(e.p, -e.amt, what); if (e.why === "toll" && e.to != null && scene.ahead) { scene.ahead.sulk(e.p); setTimeout(() => D && scene.ahead.cheer(e.to), 420 / rate()); } const boom = big && shout("통행료 폭탄!", { sub: `${esc(pname(e.t))} ${M(e.amt)}${e.top ? ` · 현상금 ×${E.chase.toll}` : ""}`, ms: 1200 }); if (e.top && !big) stamp(e.p, "현상금!", "star", "red"); await fly; if (e.to != null) { cash(e.to, e.amt, what); snd("coin", .45); } await boom; // 낸 쪽은 바로, 받는 쪽은 첫 뭉치가 닿는 순간
      const w = { toll: `${e.to != null ? esc(name(e.to)) + "에게 " : ""}통행료`, airport: AIR(), resort: "체크아웃", chance: "카드 비용" }[e.why] || ""; const fx = e.why === "toll" && X.why(D, e.t); note(e.p, `${w} ${M(e.amt)}${fx || e.top || e.off ? ` (${[fx, e.top && `현상금 ×${E.chase.toll}`, e.off && `변호사 −${M(e.off)}`].filter(Boolean).join(" · ")})` : ""}`); await sleep(220);
    },
    async short(e) { note(e.p, `${M(e.amt)} 부족 · 땅 팔기`); stamp(e.p, "돈 부족!", "empty", "red"); await sleep(500); },
    async bonus(e) { // 만렙 능력으로 받는 돈
      const c = CH.of(D.players[e.p].char), what = e.why === "sold" ? "책 덕분에" : c.top.name, at = e.why === "interest" ? scene.tileXY(0) : scene.tokenXY(e.p); snd("coin", .5); note(e.p, `${e.why === "sold" ? "가게를 넘기고 책 덕분에 더 받음" : c.name + " " + what} · ${M(e.amt)}`); stamp(e.p, what + "!", "star", "gold"); await scene.coins(...at, ...plateXY(e.p), 8); cash(e.p, e.amt, what); await sleep(250);
    },
    async blaze(e) { const [x, y] = scene.tokenXY(e.p); snd("fly", .5); scene.burst(x, y, "#ff7a2e", 30); note(e.p, `${SL.name("dash")} 캡슐로 ${esc(pname(e.t))} 통행료 ${M(e.amt)} 없음`); snd("good", .4); await shout("불꽃 돌파!", { sub: `통행료 ${M(e.amt)} 없음`, ms: 1100 }); },
    async waive(e) { // 변호사: 통행료를 통째로 면제
      const [x, y] = scene.tokenXY(e.p); snd("guard", .65); scene.burst(x, y, CH.CHARS.lawyer.color, 18); note(e.p, `${pname(e.t)} 통행료 ${M(e.amt)} 면제 · 변호사`); await shout("통행료 면제!", { sub: `변호사 ${esc(name(e.p))} · ${M(e.amt)}`, ms: 1500 });
    },
    async poor(e) { note(e.p, `${pname(e.t)} 통과 · 돈 부족`); stamp(e.p, "돈 부족!", "empty", "red"); await sleep(600); },
    // 돈 · 소유권(D)을 먼저 함께 바꾸고 → 창 안의 연출 → 판의 깃발 → 건물 → 현황판(drawPlates). 독점은 다음 사건(mono)
    async buy(e) { const [x, y] = scene.tileXY(e.t); CM.piles && CM.piles.wait(e.p, e.t); D.own[e.t] = { o: e.p, lv: 0, paid: e.amt }; cash(e.p, -e.amt); note(e.p, `${pname(e.t)} 구매${e.lv ? " · " + E.step("levels")[e.lv] : ""}`); const w = await bought(e); if (w) landed(e); if (!w) { await scene.coins(...plateXY(e.p), x, y, 7, TP.coins); snd("buy", .7); } saved(e); const sight = P.get(G.idOf(e.t)).type !== "city" && !short(); scene.redraw(D); if (sight && CM.maps.now === "horror") await CM.cell.play({ id: G.idOf(e.t), name: esc(name(e.p)), color: color(e.p), toll: M(G.toll(D, e.t)), got: `모은 SCP ${G.TILES.filter((t) => t.type === "nature" && D.own[t.i] && D.players[D.own[t.i].o].team === D.players[e.p].team).length}/${G.TILES.filter((t) => t.type === "nature").length}`, k: cutK(), snd, buzz }); else if (sight) await CM.slam({ t: e.t, id: G.idOf(e.t), sight: true, color: color(e.p), face: D.players[e.p].char && A.portrait(D.players[e.p].char, e.p), place: esc(name(e.p)), title: esc(pname(e.t)), now: M(G.toll(D, e.t)), k: cutK(), snd }); else scene.pop(e.t); scene.press(e.t); if (CM.claim.on()) { CM.claim.tile(x, y, scene.unit(), color(e.p)); snd("hz-knock", .6, .8); } else scene.burst(x, y - scene.unit() * .4, color(e.p)); await sleep(sight ? 180 : w ? 320 : 260); if (!w && !sight && !act1(e)) await deal(e); /* 관광지는 쾅 장면, 컴퓨터는 고민하는 카드에서 이미 보여 줌 */ landed(e); if (e.lv) { D.own[e.t].lv = e.lv; await raise(e); } drawPlates(); },
    async build(e) { const was = G.toll(D, e.t); D.own[e.t].paid = (D.own[e.t].paid || 0) + e.amt; /* 단계는 raise 에서 올림 — 창이 열린 동안 판에 새 건물이 먼저 보이지 않게 */ cash(e.p, -e.amt); note(e.p, `${e.to == null ? "" : `팀원 `}${pname(e.t)}에 ${E.step("levels")[e.lv]}`); if (!await bought(e)) await scene.coins(...plateXY(e.p), ...scene.tileXY(e.t), 7, TP.coins); if (e.lv < 4) saved(e); await raise(e, was); if (e.lv === 4) saved(e); drawPlates(); if (e.to != null) { stamp(e.to, "팀원이 지어 줬어요!", "star", "green"); snd("good", .4); await sleep(500); } },
    async acquire(e) { saved(e); const [x, y] = scene.tileXY(e.t); CM.piles && CM.piles.wait(e.p, e.t); D.own[e.t].o = e.p; D.own[e.t].paid = e.amt; cash(e.p, -e.amt); note(e.p, `${pname(e.t)} 인수 ${M(e.amt)}`); const w = await bought(e); if (w) landed(e); snd("pay", .55); const lost = e.to === meSeat(), cry = shout("인수!", { sub: lost ? `내 ${esc(josa(pname(e.t), "을", "를"))} ${esc(name(e.p))}에게 뺏겼어요` : `${esc(josa(name(e.p), "이", "가"))} ${esc(name(e.to))}의 ${esc(josa(pname(e.t), "을", "를"))} 가져갔어요`, ms: lost ? 1400 : 1000 }); await scene.coins(...plateXY(e.p), ...plateXY(e.to), 14); cash(e.to, e.amt); scene.redraw(D); scene.pop(e.t); scene.burst(x, y, color(e.p)); if (!w) snd("buy", .7); await Promise.all([sleep(260), cry]); if (!w) await deal(e); landed(e); drawPlates(); },
    async mono(e) { // 크게: 이긴 캐릭터 + 그 색 도시 카드가 펼쳐짐
      const list = G.groupTiles(e.g), g = P.GROUPS[e.g], p = D.players[e.p]; scene.redraw(D); scene.glow(list.map((x) => x.i)); snd("mono", .6); note(e.p, `${g.name} 컬러 독점`);
      if (short()) return shout("컬러 독점!", { sub: `${esc(g.name)} · 통행료 ×${E.monopoly.rate}`, ms: 900 });
      if (S.win && S.win.why === "color") return sleep(600); // 바로 이기는 독점은 승리 장면에서 한 번만
      await sleep(200); await CM.moment({ kind: "mono", color: g.color, small: `${esc(name(e.p))} · ${esc(g.name)} 그룹`, title: "컬러 독점!", line: `통행료 ×${E.monopoly.rate}`, who: A.pose(p.char || "architect", "joy", e.p), ms: TP.scene.mono * cutK(), snd, cards: list.map((t) => ({ src: A.card(t.id) || A.mini(t.id).src, mini: !A.card(t.id), name: esc(pname(t.i)) })) });
      const at = CM.piles && CM.piles.goal(e.p); if (at) { scene.burst(at[0], at[1], "#ffd766", 22); snd("good", .4); } // 장면이 끝나면 금빛 묶음이 된 카드 더미가 보임
    },
    async meet(e) { // 하이파이브: 팀원이 선 칸에 도착 — 두 사람 현황판으로 돈이 감
      const [x, y] = scene.tokenXY(e.p); scene.burst(x, y, color(e.p), 20); snd("good", .55); snd("gold", .4); note(e.p, `${esc(name(e.to))} 님과 하이파이브 · 둘 다 ${M(e.amt)}`);
      const cry = shout("하이파이브!", { sub: `${esc(name(e.p))} · ${esc(name(e.to))} 둘 다 +${M(e.amt)}`, ms: 1400 });
      await Promise.all([e.p, e.to].map((k) => scene.coins(x, y, ...plateXY(k), 7))); [e.p, e.to].forEach((k) => cash(k, e.amt, "하이파이브")); snd("coin", .45); await cry;
    },
    async friend(e) { stamp(e.p, "팀이라 무료!", "star", "green"); await sleep(600); },
    async visit(e) { D.visits[e.t] = e.c; scene.redraw(D); const [x, y] = scene.tileXY(e.t); scene.float(x, y - scene.unit(), "다음 통행료 " + M(G.toll(D, e.t)), "#b5472d", 200); },
    // 헬스 404 상금: 주사위 합 × 성공량 × 책 × 동아리 만렙을 하나씩 붙이며 셈을 보여 줌(사용자 「계산과정도 보여줘」 2027-01-02). 누르면 바로 답
    // 헬스 404 상금의 보너스 [이름, 화면 글, 곱할 값]. 차례대로 쾅 찍힘(js/gym.js 의 pay)
    bonus: (o) => [o.up > 1 && [`${o.lap}바퀴 보너스`, `${o.up}배`, o.up], o.book && ["책 보너스", `+${Math.round(o.book * 100)}%`, 1 + o.book], o.x > 1 && [CH.of(o.char).top.name, `${o.x}배`, o.x]].filter(Boolean),
    async gain(e) { // 뽑은 카드의 금액만큼 원화 뭉치가 말 둘레에 쏟아진 뒤 현황판으로
      const [x, y] = scene.tokenXY(e.p), big = e.amt >= 3000, n = big ? 46 : Math.min(26, 7 + Math.round(e.amt / 55)); if (e.why === "gym" && e.per) { const char = D.players[e.p].char; if (!short()) await TW.pay(e, { char, seat: e.p, extra: EV.bonus({ ...e, char }), snd, rate: rate(), fly: A.purse().fly }); note(e.p, `헬스 404 · ${e.sum}번 들고 ${M(e.amt)}`); } snd("coin", .45);
      if (!short()) { const word = big && !e.per && shout("잭팟!", { sub: M(e.amt), ms: TP.chance.jackpot }); if (big) snd("firework", .5); await scene.card.rain(big ? scene.center() : [x, y + scene.unit() * .5], n, big ? 13 : e.amt >= 1000 ? 4.4 : 2.6, big ? TP.chance.jackpot : TP.chance.rain); await word; }
      await scene.coins(...(big ? scene.center() : [x, y]), ...plateXY(e.p), big ? 22 : 8); cash(e.p, e.amt); },
    async chance(e) { if (hidden(e)) { snd("card", .6); await scene.drawCard(); open(C.chance(CM.chance.get("shield")), "is-card"); await sleep(1300); shut(); note(e.p, "찬스 · 보관할 카드를 뽑았어요"); return sleep(120); } const c = CM.chance.get(e.id); if (c.grade === "gold" && !short()) CM.golden.load(); snd("card", .6); await scene.drawCard(); open(C.chance(c), "is-card"); await sleep(420); const b = $(".ch", layer); await Promise.race([sleep(1500), Promise.all([...b.querySelectorAll("img")].map((im) => im.decode().catch(() => {})))]); /* 그림을 받은 뒤 뒤집기(늦으면 그냥 뒤집음) */ if (c.grade === "gold" && !short()) await golden(b, e.p); b.classList.add("is-flip"); snd("flip", .7); const ill = c.kind === "fee" || c.kind === "attack"; if (ill || c.grade !== "gold" || short()) setTimeout(() => snd(ill ? "bad" : "good", .4), 350); /* 황금찬스의 금빛 소리는 golden 에서 이미 남 */ await Promise.race([sleep(TP.read), new Promise((k) => layer.addEventListener("click", k, { once: true }))]); shut(); note(e.p, `찬스 · ${esc(c.title)}`); await sleep(120); },
    async hold(e) { const to = plateXY(e.p); if (!short()) { snd("card", .5); await CM.chanceShow.fly(shown(e.p) ? C.front(e.id, "cf--s") : C.closed("cf--s"), [innerWidth / 2, innerHeight / 2], to); } D.players[e.p].card = e.id; drawPlates(); HUD.card(e.p); snd("good", .4); note(e.p, shown(e.p) ? `방어카드 보관 · ${esc(cardName(e.id))}` : "찬스카드 한 장 보관"); stamp(e.p, "카드 획득!", cardPic(shown(e.p) ? e.id : "back-normal"), "blue"); await sleep(600); },
    async kept(e) { note(e.p, shown(e.p) ? `${esc(cardName(e.out))} 버림` : "찬스카드 한 장 버림"); await sleep(200); },
    async aim(e) { aimed = e.tiles; scene.glow(e.tiles); note(e.p, `${esc(cardName(e.id))} → ${e.tiles.map(pname).join(", ")}`); await sleep(650); },
    async mark(e) { const [x, y] = scene.tokenXY(e.to); scene.press(D.players[e.to].pos); scene.burst(x, y, color(e.p), 12); note(e.p, `${esc(cardName(e.id))} → ${esc(name(e.to))}`); await sleep(650); },
    // 찬스카드로 던진 주사위: 여행 지원금(혼자) · 수하물 초과 요금(who = 사람마다 고른 것과 맞았는지)
    async cast(e) {
      const c = scene.center(), sum = e.d[0] + e.d[1]; let out = false; const slam = () => { if (out) return; out = true; mid.className = ""; mid.innerHTML = `<div class="sum is-art" role="img" aria-label="${sum}">${[...String(sum)].map((n) => `<i class="dg" style="--x:${n % 5};--y:${n > 4 ? 1 : 0}"></i>`).join("")}</div>`; CM.sound.count(sum); ST.shake(5); scene.burst(c[0], c[1], "#ffd54a", 16); };
      await scene.dice(e.d, { from: plateXY(e.p), onHit: (n, k) => { snd("dice", [.75, .5, .3][n], [1, 1.12, 1.26][n] + k * .05); ST.shake([7, 3.5, 1.5][n]); if (n === 2 && k) slam(); } }); slam(); await sleep(TP.diceBig);
      if (e.who) { const me = e.who.find((x) => x.p === meSeat()), n = e.who.filter((x) => !x.ok).length; note(e.p, `주사위 ${sum} · ${PAR[e.lit]}`); mid.innerHTML = ""; open(parity(D, e), "is-odd"); snd(me ? (me.ok ? "good" : "bad") : n ? "bad" : "good", .5); await sleep(2400); shut(); } else note(e.p, `주사위 ${sum}`);
      mid.innerHTML = ""; scene.clearDice(); },
    async party(e) { // 생일 파티: 모두의 현황판에서 내 현황판으로 돈이 한꺼번에
      const [x, y] = scene.tokenXY(e.p), mine = e.who.find((v) => v.p === meSeat()); snd("win", .45); scene.burst(x, y, "#ffd54a", 24); scene.fireworks(D.players[e.p].pos); note(e.p, `생일 파티 · ${M(e.amt)} 받음`);
      const cry = shout("생일 파티!", { sub: mine ? `${esc(name(e.p))}에게 ${M(mine.amt)} 선물` : `${esc(name(e.p))} +${M(e.amt)}`, ms: 1600 }); await sleep(300); e.who.forEach((v) => cash(v.p, -v.amt, "선물")); await Promise.all(e.who.map((v) => scene.coins(...plateXY(v.p), ...plateXY(e.p), 10))); cash(e.p, e.amt, "선물"); snd("coin", .5); await cry; },
    async rise(e) { const was = G.toll(D, e.t); if (e.robot) { const g = (D.digs || []).find((x) => x.t === e.t), n = g ? g.until - D.round : 0; if (n > 0) { g.until = D.round; scene.redraw(D); stamp(e.p, "도착! 바로 완성", "hammer", "gold"); await lampsOn(n); } D.digs = (D.digs || []).filter((x) => x.t !== e.t); snd("good", .5); scene.redraw(D); stamp(e.p, "로봇 공사 끝!", "hammer", "gold"); } if (e.job) stamp(e.p, "무료 증축!", "hammer", "gold"); note(e.p, `${pname(e.t)} ${e.robot ? "로봇 공사 끝" : e.job ? "무료 증축 · 건축가" : e.toy ? `${SL.name("block")} 캡슐` : "무료 건설"} · ${E.step("levels")[e.lv]}`); await raise(e, was); drawPlates(); if (e.to != null) { stamp(e.to, "팀원이 올려 줬어요!", "star", "green"); await sleep(500); } },
    async rob(e) { // 현금 강탈: 상대 현황판의 돈이 내 현황판으로 쏟아짐
      const who = esc(name(e.to)), lost = e.to === meSeat(); snd("hit", .6); ST.shake(4); note(e.p, `${who}의 현금 ${M(e.amt)} 강탈`);
      const cry = shout("현금 강탈!", { sub: lost ? `${esc(name(e.p))}에게 ${M(e.amt)} 뺏겼어요` : `${who}의 ${M(e.amt)}`, ms: 1500 }); cash(e.to, -e.amt, "강탈"); await scene.coins(...plateXY(e.to), ...plateXY(e.p), Math.min(20, 8 + Math.round(e.amt / 40))); cash(e.p, e.amt, "강탈"); snd("coin", .5); await cry; },
    async block(e) { // 방패 · 날개가 그 도시 앞을 막아 섬
      D.players[e.p].card = null; drawPlates(); HUD.shield(e.p); note(e.p, `${esc(cardName(e.id))} 사용: ${esc(cardName(e.by))} 막음`); const off = closer([e.t]); if (off) await sleep(260);
      await scene.card.guard(e.t, e.id, () => { snd("good", .5); snd("hit", .45, 1.2); if (!off) ST.shake(2); }); if (off) off(); await shout("방어 성공!", { sub: esc(name(e.p)), ms: 1100 }); },
    async fall(e) { // 지진: 갈라지고 내려앉음 · 외계인 침공: 비행접시가 칸마다 들러 끌어올림
      const alien = e.id === "alien-invasion", more = alien && S.log.some((x) => x.n === e.n + 1 && x.k === "fall"); if (!eye) { eye = closer(alien ? aimed : [e.t]); if (eye) await sleep(260); }
      const [x, y] = scene.tileXY(e.t); await scene.card[alien ? "abduct" : "quake"](e.t, () => snd("build", alien ? .3 : .6, alien ? 1.4 : 1)); D.own[e.t].lv = e.lv; scene.fell(e.t); scene.redraw(D);
      scene.float(x, y - scene.unit() * .9, "통행료 " + M(G.toll(D, e.t)), "#e0573c"); note(e.p, `${esc(josa(pname(e.t), "이", "가"))} ${E.step("levels")[e.lv]}${e.lv === 0 ? "만 남음" : "로"}`); if (more) return;
      if (alien) { snd("ufoOff", .4); await scene.card.leave(); } await sleep(alien ? 350 : 700); blinkEye(); },
    async fizzle(e) { note(e.p, `${esc(cardName(e.id))} · 대상 없음`); stamp(e.p, "대상 없음", cardPic(e.id), "red"); await sleep(800); },
    async reshuffle(e) { note(null, "찬스카드 섞기"); snd("card", .5); await scene.restack(e.c); },
    async nocard() { stamp(D.turn, "카드 없음", "card", "red"); await sleep(600); },
    async home(e) { // 내 랜드마크에 도착: 통행료 2배(독점 · 올림픽 · HOT CITY 와 겹치면 합산이라 꼭 두 배로 보이지는 않음)
      const was = G.due(D, e.t), now = G.due(Object.assign({}, D, { x2: Object.assign({}, D.x2, { [e.t]: 0 }) }), e.t), what = now === was * 2 ? "통행료 2배" : "통행료 상승"; note(e.p, `${esc(pname(e.t))} ${what}`); snd("landmark", .5);
      await near(e.t, now === was ? "통행료 최대" : `통행료 ${M(was)} → ${M(now)}`, `${D.own[e.t].o === e.p ? "내" : "팀원"} 랜드마크 방문 · ${what}`, "#b8860b", async () => { D.x2[e.t] = 0; scene.redraw(D); const [x, y] = scene.tileXY(e.t); scene.burst(x, y - scene.unit() * .5, color(e.p), 18); });
    },
    async cure(e) { // 내 땅에 돌아와 불리한 효과가 풀림(정전 · 황사 · 전염병)
      D.cuts = D.cuts.map((c) => Object.assign({}, c, { tiles: e.ids.includes(c.id) ? c.tiles.filter((i) => i !== e.t) : c.tiles })).filter((c) => c.tiles.length); scene.redraw(D); snd("good", .5); scene.press(e.t);
      const [x, y] = scene.tileXY(e.t), what = e.ids.map((id) => esc(cardName(id))).join(" · "); scene.burst(x, y - scene.unit() * .4, color(e.p)); scene.float(x, y - scene.unit(), "통행료 " + M(G.due(D, e.t)), "#24406b"); note(e.p, `${esc(pname(e.t))} ${what} 해제`); stamp(e.p, `${what} 해제!`, "star", "green"); await sleep(700); },
    async nocity(e) { stamp(e.p == null ? D.turn : e.p, D.opt.team && E.team.host ? "우리 팀 도시 없음" : "내 도시 없음", "home", "red"); await sleep(700); },
    async nofare(e) { stamp(e.p == null ? D.turn : e.p, `${AIR()} 부족!`, pic(G.idOf(CM.board.at.airport)), "red"); await sleep(700); },
    async tax(e) { snd("bad", .4); if (!e.amt) { stamp(e.p, "세금 0원!", pic("tax"), "green"); return sleep(700); } const told = shout("세금!", { sub: `현금의 ${E.tax.rate * 100}%`, ms: 1100 }); await sleep(350); await scene.coins(...plateXY(e.p), ...scene.tileXY(CM.board.at.tax), 10); D.pot = e.amt; cash(e.p, -e.amt, "세금"); drawPlates(); note(e.p, `세금 ${M(e.amt)}`); await told; },
    async refund(e) { const [x, y] = scene.tileXY(CM.board.at.tax); snd("win", .4); scene.burst(x, y, "#ffd766"); const told = shout(`+${M(e.amt)}`, { sub: "13월의 월급!", ms: 1500 }); await sleep(500); await scene.coins(x, y, ...plateXY(e.p), 18); snd("coinBig", .5); D.pot = 0; cash(e.p, e.amt, "환급"); drawPlates(); await told; note(e.p, `연말정산 환급 ${M(e.amt)}`); },
    async nobet(e) { if (D.map === "yongwon") { note(e.p, "인형뽑기 구경"); stamp(e.p, "돈 부족!", "empty", "red"); return sleep(700); } note(e.p, "마카오 구경"); stamp(e.p, "판돈 부족!", pic("casino"), "red"); await sleep(700); },
    async usecard(e) { const from = plateXY(e.p); D.players[e.p].card = null; drawPlates(); snd("good", .45); note(e.p, `${esc(cardName(e.id))} 사용`); if (short()) { stamp(e.p, "카드 사용!", cardPic(e.id), "blue"); return sleep(600); } await CM.chanceShow.fly(C.front(e.id, "cf--s"), from, [innerWidth / 2, innerHeight / 2], true); },
    async slump(e) {
      if (e.off < 0) { // 성수기: 내 도시의 다음 통행료가 커짐
        const off = closer(e.tiles), was = G.due(D, e.tiles[0]); if (off) await sleep(260); D.cuts.push({ id: e.id, tiles: e.tiles, off: e.off, once: e.once, until: e.until }); snd("bad", .45); const fx = scene.card.strike(e.id, e.tiles); scene.redraw(D); await fx; const i = e.tiles[0], [x, y] = scene.tileXY(i); POP.mult(x, y, 1 - e.off, 2, scene.unit());
        note(e.p, `${pname(i)} 다음 통행료 ${1 - e.off}배 · ${M(G.due(D, i))}`); await sleep(1100); scene.float(x, y - scene.unit() * .9, `${M(was)} → ${M(G.due(D, i))}`, "#b86a00"); await sleep(900); if (off) off(); return; }
      // 정전 · 황사 · 전염병: 덮친 뒤 풀릴 때까지 그 칸에 머묾(D.cuts)
      const off = closer(e.tiles); if (off) await sleep(260); D.cuts.push({ id: e.id, tiles: e.tiles, off: e.off, once: e.once, until: e.until }); snd("bad", .45); const hit = scene.card.strike(e.id, e.tiles); scene.redraw(D); await hit;
      e.tiles.forEach((i, n) => { const [x, y] = scene.tileXY(i); scene.float(x, y - scene.unit() * .9, e.off === 1 ? "통행료 면제" : `통행료 ${M(G.due(D, i))}`, "#e0573c", n * 120); }); note(e.p, `${e.tiles.map(pname).join(", ")} 통행료 ${e.off === 1 ? "면제" : "절반"} · ${e.once ? "다음 한 번" : CM.chance.get(e.id).fx.rounds + "라운드"}`); await sleep(1000); if (off) off(); },
    async swap(e) { // 두 도시의 깃발과 카드가 서로 자리를 바꿈
      const gave = e.by == null ? e.p : e.by; // 팀원 도시를 내놓았으면 받은 도시도 그 팀원 것
      const [x, y] = scene.tileXY(e.mine), [a, b] = scene.tileXY(e.t), pic2 = (i) => A.card(G.idOf(i)); scene.focus(null); [e.mine, e.t].forEach((i) => scene.card.warmCard(pic2(i))); snd("flip", .7); setTimeout(() => snd("fly", .5, 1.1), 200); if (D.map) await scene.trade(e.mine, e.t, gave, e.to, () => { snd("fly", .7, .8); snd("hit", .8, .8); ST.shake(4); }, () => { snd("slam", .8); ST.shake(7); [D.own[e.mine].o, D.own[e.t].o] = [e.to, gave]; scene.redraw(D); }); else await scene.card.swap(e.mine, e.t, { seat: gave, card: pic2(e.mine) }, { seat: e.to, card: pic2(e.t) });
      [D.own[e.mine].o, D.own[e.t].o] = [e.to, gave]; scene.redraw(D); scene.pop(e.mine); scene.pop(e.t); scene.burst(x, y, color(e.to)); scene.burst(a, b, color(e.p)); snd("buy", .6); drawPlates(); note(e.p, `${esc(pname(e.mine))} ↔ ${esc(pname(e.t))} 교환`); await shout(D.map === "yongwon" ? "가게 교환!" : D.map ? "땅 교환!" : "도시 교환!", { sub: `${esc(pname(e.mine))} ↔ ${esc(pname(e.t))}`, ms: 1300 }); },
    async forcesell(e) { // 깃발이 뽑히고 건물이 내려앉아 빈 땅이 됨 → 매각한 돈이 주인에게
      const [x, y] = scene.tileXY(e.t), off = closer([e.t]); if (off) await sleep(260); await scene.card.pull(e.t, e.to, true, () => snd("bad", .45)); delete D.own[e.t]; scene.fell(e.t); scene.redraw(D); if (off) { await sleep(250); off(); await sleep(200); }
      await scene.coins(x, y, ...plateXY(e.to), 10); snd("coin", .45); cash(e.to, e.amt); note(e.p, `${esc(name(e.to))}의 ${esc(pname(e.t))} 강제 매각 · ${M(e.amt)}`); await shout("강제 매각!", { sub: `${esc(name(e.to))}의 ${esc(pname(e.t))}`, ms: 1200 }); },
    async seize(e) { // 돈을 건네고(부동산 강탈은 free 라 공짜) → 옛 깃발이 튕겨 나가고 새 깃발이 꽂힘
      const [x, y] = scene.tileXY(e.t); const act = e.free ? "부동산 강탈" : "강제 인수"; if (e.amt) { snd("pay", .55); cash(e.p, -e.amt); await scene.coins(...plateXY(e.p), ...plateXY(e.to), 14); cash(e.to, e.amt); } const off = closer([e.t]); if (off) await sleep(260); await scene.card.pull(e.t, e.to, false, () => snd("flip", .6)); setTimeout(() => snd("hit", .6, .9), TP.chance.plant * .42 / rate());
      D.own[e.t].o = e.p; D.own[e.t].paid = e.free ? e.paid : e.amt; await scene.card.plant(e.t, e.p); scene.redraw(D); scene.pop(e.t); scene.burst(x, y, color(e.p)); snd("buy", .7); note(e.p, `${esc(pname(e.t))} ${act}${e.free ? "" : " " + M(e.amt)}`); if (e.free) { ST.shake(4); await shout("부동산 강탈!", { sub: e.to === meSeat() ? `내 ${esc(josa(pname(e.t), "을", "를"))} ${esc(name(e.p))}에게 뺏겼어요` : `${esc(name(e.to))}의 ${esc(pname(e.t))}`, ms: 1400 }); } else { stamp(e.p, "강제 인수!", "hammer", "gold"); await sleep(500); } if (off) off(); await deal(e); },
    async cut(e) { if (e.amt > e.from && !short()) POP.mult(...scene.tileXY(e.t), Math.round(e.amt / e.from), 2, scene.unit()); D.cuts = D.cuts.filter((c) => !(c.once && c.tiles.includes(e.t))); scene.redraw(D); note(e.p, `${pname(e.t)} 통행료 ${M(e.from)} → ${M(e.amt)}`); await sleep(400); },
    async casino(e) { if (e.bet) { cash(e.p, -e.bet); note(e.p, `마카오에 ${M(e.bet)} ${e.all ? "올인" : "걸기"}`); if (e.all && layer.hidden) { snd("allin", .6); await shout("올인!", { sub: `${esc(name(e.p))} ${M(e.bet)}`, ms: 900 }); } } await MC.play(D, e, { open, shut, sleep, snd, rate: rate(), ...lidOf(e) }); if (!e.ok) note(e.p, `마카오에서 ${M(e.lost)} 잃음`); },
    async notrick(e) { note(e.p, `바꿔치기 · ${esc(name(e.to))}의 ${SL.name(e.got)}, 안 바꿈`); await sleep(300); },
    async prize(e) { snd("coin", .55); const [x, y] = scene.tileXY(CM.board.at.casino); scene.burst(x, y, "#ffd766"); await scene.coins(x, y, ...plateXY(e.p), 14); cash(e.p, e.amt); note(e.p, `마카오 ${e.step}단계 성공 · ${M(e.amt)}`); await sleep(300); },
    async rest(e) { D.players[e.p].rest = 1; drawPlates(); snd("bad", .35); note(e.p, "리조트에 발이 묶임"); stamp(e.p, "발 묶임!", pic("resort"), "red"); await shout("발 묶임!", { sub: "더블이 나오면 탈출", ms: 900 }); },
    async stay(e) { D.players[e.p].rest++; mid.innerHTML = ""; scene.clearDice(); note(e.p, "더블 실패 · 더 쉬기"); stamp(e.p, "더 쉬기", pic("resort"), "red"); await sleep(600); },
    async checkout(e) { D.players[e.p].rest = 0; drawPlates(); const w = { pay: "체크아웃!", double: "더블 탈출!", ticket: "탈출권 사용!" }[e.how] || "무료 탈출!"; note(e.p, `리조트 · ${w}`); stamp(e.p, w, pic("resort"), "green"); await sleep(500); },
    async ticket(e) { D.players[e.p].fly = true; drawPlates(); stamp(e.p, "탑승 준비!", pic(G.idOf(CM.board.at.airport)), "blue"); await shout("탑승 준비!", { sub: "다음 차례에 어디든", ms: 900 }); },
    async olympics(e) { // 컷신 → 경기장에서 금빛이 날아와 테두리가 켜짐
      scene.olyHold(); D.oly = [{ t: e.t, until: 0 }]; const id = G.idOf(e.t); note(e.p, `${pname(e.t)} 올림픽 개최`); snd("landmark", .5);
      if (short()) await sleep(200); else await CM.cut({ kind: "oly", small: `${name(D.own[e.t] ? D.own[e.t].o : e.p)}의 개최 도시`, title: [pname(e.t), "올림픽 개최!"], pills: [`${pname(e.t)} 통행료 ${E.olympics.rate}배`], cards: [{ src: A.mini(id).src, name: pname(e.t) }], who: [A.pose(D.players[e.p].char || "architect", "joy", e.p)], ms: cutMs("oly"), beats: [[CM.cut.HIT.oly[0], () => snd("thud", .3)]] });
      scene.redraw(D); await scene.relay(e.t); snd("firework", .4); scene.fireworks(e.t); await sleep(260);
    },
    async sell(e) { cash(e.p, e.amt); delete D.own[e.t]; delete D.x2[e.t]; scene.redraw(D); snd("card", .5); const [x, y] = scene.tileXY(e.t); scene.puff(x, y, "#fff", 10, 1.4); scene.float(x, y - scene.unit() * .4, "+" + M(e.amt), "#2f7d4f"); note(e.p, `${pname(e.t)} 매각`); await sleep(420); },
    async bankrupt(e) { // 크게: 캐릭터가 빛을 잃고, 판에서는 땅이 하나씩 사라짐
      const p = D.players[e.p], quit = e.why === "quit", list = G.tilesOf(D, e.p); snd("lose", .5); note(e.p, quit ? "여행을 마침" : "파산");
      if (quit || short()) await shout(quit ? "여행 종료" : "파산!", { sub: esc(name(e.p)), ms: 1300 });
      else await CM.moment({ kind: "broke", color: "#5d6472", small: esc(name(e.p)), title: "파산", line: e.to != null && e.amt ? `남은 ${M(e.amt)}은 ${esc(name(e.to))}에게` : "", who: A.pose(p.char || "architect", "sad", e.p), ms: TP.scene.broke * cutK(), snd });
      list.forEach((i) => { delete D.own[i]; const [x, y] = scene.tileXY(i); scene.puff(x, y, "#fff", 6, 1.2); }); p.cash = 0; p.alive = false; if (e.to != null && e.amt) cash(e.to, e.amt); scene.hide(e.p); scene.redraw(D); drawPlates(); await sleep(420);
      if (D.map && E.play.ghost && !quit && e.p === meSeat() && S.phase !== "end") await shout("아직 안 끝났다!", { sub: D.opt.team ? "미니게임에서 이기면 팀원에게 구슬" : "미니게임에서 이기면 구슬을 막아요", ms: 2000 });
    },
    async quit() {}, async auto(e) { const com = S.players[e.p].away > 1; note(e.p, com ? "컴퓨터 대행 중" : "시간 초과 · 자동 진행"); if (!com) stamp(e.p, "시간 초과!", "clock", "red"); }, async pass(e) { if (e.what === "olympics") note(e.p, "올림픽을 열지 않음"); },
    async aidask(e) { note(e.p, `${esc(name(e.to))}에게 ${M(e.amt)} 지원 부탁`); await sleep(350); },
    async aid(e) { const p = D.players[e.p]; p.aids = e.left; cash(e.p, -e.amt); snd("pay", .5); await scene.coins(...plateXY(e.p), ...plateXY(e.to), 12); cash(e.to, e.amt); snd("good", .5); note(e.p, `${esc(name(e.to))}에게 ${M(e.amt)} 지원 · ${e.left}번 남음`); stamp(e.p, "지원 출동!", "star", "green"); await sleep(900); },
    async coverask(e) { note(e.p, `${esc(name(e.to))}에게 방어 부탁`); await sleep(350); },
    async cover(e) { const p = D.players[e.p]; p.card = null; drawPlates(); HUD.shield(e.p); HUD.shield(e.to); snd("good", .55); note(e.p, `${esc(cardName(e.id))}로 ${esc(name(e.to))}의 통행료 ${M(e.amt)} 막음`); stamp(e.p, "대신 막았다!", cardPic(e.id), "blue"); await sleep(1000); },
    async nohelp(e) { note(e.p, e.what === "aid" ? "지원하지 않음" : "방어카드를 쓰지 않음"); await sleep(300); },
    async win(e) { // 이긴 땅이 빛난 뒤 구름을 지나 승리 화면으로(ending)
      scene.clearDice(); scene.focus(null); const w = S.win; if (!w || short() || e.why === "bankrupt") return;
      const mineT = G.TILES.filter((t) => D.own[t.i] && w.seats.includes(D.own[t.i].o)), pick = { color: (t) => G.monopoly(D, t.i), tour: (t) => G.place(t.i).type === "nature", line: (t) => G.TILES.filter((x) => x.side === t.side && P.buyable(x.id)).every((x) => D.own[x.i] && w.seats.includes(D.own[x.i].o)), marble: () => false }[e.why];
      scene.glow(mineT.filter(pick || (() => true)).map((t) => t.i)); snd("gold", .6); const off = ST.title(esc(w.seats.map((k) => S.players[k].name).join(" · ")), { color: `컬러 그룹 ${E.win.colorGroups}곳 완성!`, tour: "자연 관광지 모두 완성!", line: "한 줄 모두 완성!", asset: "총자산 1위!", marble: V.goal(S) === 7 ? "LUCKY 7!" : `구슬 ${V.goal(S)}개 완성!` }[e.why] || esc(V.RULES[e.why].name), e.why === "marble" ? "#f0a624" : color(w.seats[0])); if (e.why === "marble") { snd("jackpot", .6); w.seats.forEach((k) => { const [x, y] = plateXY(k); scene.burst(x, y, "#ffd766", 30); }); } await sleep(TP.scene.win * cutK()); off();
    },
  };
  const moreBy = (k) => { if (D.rule && G.items.ruleOf(D, k, "more")) return "학생자치회 정책"; const c = CH.of(D.players[k].char); return c && c.kind === "more" ? c.name : "책 능력치"; }; // 한 번 더 굴리기가 어디서 왔는지(용원은 책으로도 생김)
  CM.maps.on((k) => { document.documentElement.dataset.world = k; }); // 맵마다 다른 바탕(css/haunt.css)
  const AIR = () => (CM.maps.info(D.map).busFare ? "버스 요금" : "항공권");
  function saved(e) { if (!e.off) return; const [x, y] = scene.tileXY(e.t), c = CH.of(D.players[e.p].char); if (e.k !== "build" || e.lv < 4) scene.float(x, y - scene.unit() * 1.5, `${(D.players[e.p].books || []).length ? "" : c.name + " "}할인 −${M(e.off)}`, c.color, 250); note(e.p, `${M(e.off)} 할인받아 ${M(e.amt)}`); }
  async function trend(from, to, first) { // 인기 여행지가 바뀜: 옛 불꽃이 꺼지고 가운데에서 새 도시로 날아감
    const place = CM.maps.info(D.map), town = place.hot !== "HOT CITY"; scene.hotHold(from); note(null, `${place.hot}: ${to.map(pname).join(", ")}`); snd("mono", .4, 1.15); scene.redraw(D); const say = [town ? (first ? "지금 가장 붐비는 가게" : "붐비는 가게가 바뀌었어요") : first ? "지금 가장 인기 있는 여행지" : "여행 트렌드가 바뀌었어요", `${E.hot.every}라운드 동안 통행료 ${E.hot.rate}배`];
    if (short()) await shout(place.hot, { sub: to.map((i) => esc(pname(i))).join(" · "), ms: 900 }); else await CM.cut({ kind: "hot", small: say[0], title: ["HOT", town ? "PLACE" : "CITY"], pills: [say[1]], badge: A.hot.emblem, ...A.hot.town, cards: to.map((i) => ({ src: A.mini(G.idOf(i)).src, name: pname(i) })), ms: cutMs("hot"), beats: to.map((_, i) => [CM.cut.HIT.hot[i], () => snd("card", .5, 1 + i * .1)]) });
    await scene.hot(from, to); // 컷신이 걷히면 주황빛이 세 칸으로 날아가 테두리가 켜짐
  }
  // 물때가 바뀜(용원). 바닥의 X2 와 알림표는 라운드에서 저절로 따라감
  async function tideCut(high, first) {
    const D1 = E.tide, side = high ? "바다 쪽" : "뭍 쪽"; scene.redraw(D); drawPlates(); note(null, `${high ? "밀물" : "썰물"} · ${side} 네 색 통행료 ${D1.rate}배`); snd("waves", .6);
    await shout(high ? "밀물!" : "썰물!", { sub: `${side} 네 색 통행료 ${D1.rate}배`, ms: first ? 1700 : 1500 });
  }
  const WAVE = (high) => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="${high ? "#1f8fd6" : "#d9a44a"}"/><path d="M3 ${high ? 12 : 17}q2.2-2.6 4.5 0t4.5 0 4.5 0 4.5 0A10 10 0 0 1 3 ${high ? 12 : 17}z" fill="${high ? "#9be0ff" : "#4db4e6"}"/><path d="${high ? "M12 9V3.6M9.6 6 12 3.6 14.4 6" : "M12 5.5V12M9.6 9.6 12 12l2.4-2.4"}" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function drawTide() {
    let e = $("#tide"); const w = D && G.tideOf(D), up = D && D.phase !== "end" ? G.surge(D) : 1; if (up > 1 && !w) { if (!e) { e = document.createElement("div"); e.id = "tide"; hud.append(e); } const nx = G.surges(D).find((x) => x[1] > up); e.hidden = false; e.className = "is-surge"; const tr = document.querySelector(".hp--tr"); if (tr) e.style.setProperty("--under", `${Math.round(tr.getBoundingClientRect().bottom - hud.getBoundingClientRect().top + 14)}px`); /* 오른쪽 위 현황판 바로 아래: 이름과 돈을 가리지 않게 */ e.innerHTML = `<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M13 3l9 10h-5.500v9h-7v-9H4z"/></svg><p><b>이용료 ×${up}</b><small>${nx ? `${nx[0]}바퀴를 돌면 ×${nx[1]}` : "모든 가게"}</small></p>`; return; } if (!w || D.phase === "end") { if (e) e.hidden = true; return; } if (!e) { e = document.createElement("div"); e.id = "tide"; hud.append(e); }
    const b = [...plates.querySelectorAll("[data-k]")].map((x) => x.getBoundingClientRect()).find((r) => r.width && r.top < innerHeight / 4 && r.left < innerWidth / 4); e.style.left = b ? b.right + 8 + "px" : ""; // 왼쪽 위에 현황판이 있으면 그 옆에
    e.hidden = false; e.className = ""; e.innerHTML = `${WAVE(w.high)}<p><b>${w.high ? "밀물" : "썰물"}</b><small>${w.left}라운드 뒤 ${w.high ? "썰물" : "밀물"}</small></p><span role="img" aria-label="통행료 ${E.tide.rate}배인 색: ${w.groups.map((k) => P.GROUPS[k].name).join(", ")}">${w.groups.map((k) => `<i style="background:${P.GROUPS[k].color}"></i>`).join("")}</span>`;
  }
  // 중간 크기: 그 칸으로 다가가 1초쯤. act 가 칸에서 일어나는 일
  // 말 따라가기: 내 차례는 가까이, 상대 · 컴퓨터 차례는 살짝. 설정 「화면 따라가기」에서 내 차례만 · 끄기
  function chase(k) { const own = net.mine == null ? D.players[k].kind !== "com" : net.mine === k; if (pref.cam === "off" || (pref.cam === "mine" && !own)) return; ST.follow(() => scene.tokenCam(k), own ? pref.cine === "short" ? 1.3 : 1.45 : D.players[k].kind === "com" ? 1.26 : 1.18); }
  // 빌런이 사람에게 건 것: 현황판 표시 + 말 위 불티
  /* ---------- 캡슐을 쓸 때 판 위에서 벌어지는 연출(js/cast.js) ---------- */
  let castHow = null; // 캡슐로 움직일 때 { p 누구, k 꼬리 }
  let went = {}; // 마지막으로 걸어간 길(렌고쿠가 지나친 가게)
  const tell = (big, line, sub, ms) => (CM.cast.say(line) ? CM.cast.wait((ms || 700) / rate()) : shout(big, { sub: sub || line, ms: 1200 })); // 캡슐 이름이 떠 있으면 그 아래 한 줄로, 아니면 큰 글자로
  // 캡슐마다 큰 움직임 하나(js/strike.js · js/blow.js): 화면이 어두워지고 다가가 한 번 크게. 빌런은 맞는 사람마다 EV 의 v… 에서(막힐 수 있음), 여럿을 한꺼번에 덮치는 것은 여기서
  const clamp01 = (v) => Math.max(0, Math.min(1, v)), grand = () => !short() && CM.strike.ok(), rowXY = (k) => G.TILES.filter((t) => t.i > k * G.N / 4 && t.i < (k + 1) * G.N / 4).map((t) => scene.tileXY(t.i)), homes = (k) => G.tilesOf(D, k).filter((i) => P.PLACES[G.idOf(i)].type === "city");
  async function blow(k, o, z, c = {}) { const u = scene.unit(), at = c.at || (o.pts && o.pts.length > 1 ? o.pts : [o.b]); CM.strike.ready(k); await CM.strike.aim(at, z, 200, { u, up: c.up ?? .9, r: c.r || 2.6, dark: c.dark ?? .84 }); const p = CM.strike.play(k, o); await p; return p.item; } // 맞는 순간까지
  const ahead = (e, k) => { const a = []; for (const x of S.log) if (x.n > e.n) { if (x.k === k) a.push(x); else if (x.k !== "mirror" && x.k !== "foil") break; } return a; }; // 이 캡슐로 이어서 맞는 사람들
  const FIRE = ["#8f1404", "#ff6a12", "#fff0a0"], GOES = { castle: 1, scooter: 1, yoyo: 1, home: 1, bookmark: 1, slip: 1, hand: 1, cure: 1, vbreak: 1, vcool: 1, vswap: 1, vweb: 1, vsleep: 1, vleech: 1, vban: 1, vrain: 1, vhalf: 1, vwipe: 1 }, HERE = { top: 1, twice: 1, lock: 1, horn: 1, dash: 1, umbrella: 1, balloon: 1 }; // GOES 뒤따르는 장면이 있음 · HERE 여기서 끝남
  const BLOW = { balloon: "water", lock: "pyre", ttakji: "charge", top: "whirl", yoyo: "fog", home: "surge", bookmark: "pages", horn: "beat", block: "rocks", slip: "serpent", dash: "blaze", toxin: "swarm", twice: "petals", cure: "scent", umbrella: "still", hand: "ribbon", vswap: "doors", castle: "castle", vweb: "threads", vsleep: "lids", vleech: "poison", vban: "sash", vhalf: "whips", vrain: "four", vwipe: "moons" }; // 이름이 떠 있는 동안 미리 만들어 둠
  const me1 = (e) => scene.tokenXY(e.p); let fogZ = null;
  const BIG = {
    async scooter(e) { castHow = { p: e.p, k: "spark" }; snd("zap", .4, 1.3); },
    async vcool(e) { const P = rowXY(e.side); await CM.strike.aim(P, 1.42, 240, { u: scene.unit(), up: 1.5, r: 5 }); snd("wind", .7, 1.2); await CM.strike.ice(P); snd("guard", .8, 1.2); snd("zap", .4, 1.4); await CM.cast.wait(420 / rate()); },
    async balloon(e) { snd("waves", .7); await blow("water", { a: me1(e), b: scene.tileXY(e.t) }, 1.55); snd("hit", .7); snd("fly", .5); },
    async lock(e) { const pts = homes(e.p).map(scene.tileXY); snd("fly", .6, 1.2); await blow("pyre", { b: pts[0], pts }, 1.06, { r: 9, dark: .74 }); snd("guard", .6); },
    async ttakji(e) { const a = me1(e), b = scene.tokenXY(e.to); snd("fly", .6, .8); await blow("charge", { a, b }, 1.5, { at: [b] }); snd("slam", .7); snd("hit", .7); },
    async top(e) { snd("wind", .8); await blow("whirl", { b: me1(e) }, 1.45, { up: 2 }); },
    async yoyo(e) { castHow = { p: e.p, k: "mist" }; fogZ = { at: null }; const z = fogZ, b = () => scene.tokenXY(e.p); snd("wind", .6, .8); await blow("fog", { b, go: (t) => (z.at == null ? clamp01(t / .42) : 1 + clamp01((performance.now() - z.at) / 620)) }, 1.4, { dark: .6 }); },
    async bookmark(e) { castHow = { p: e.p, k: "mist" }; snd("flip", .6, .9); snd("wind", .5, 1.2); await blow("pages", { b: me1(e) }, 1.4, { up: 1.6 }); snd("good", .5); await CM.cast.wait(260 / rate()); },
    async home(e) { castHow = { p: e.p, k: "water" }; snd("waves", .7); await blow("surge", { b: me1(e) }, 1.4, { up: 1.6 }); await CM.cast.wait(260 / rate()); },
    async horn(e) { const b = scene.tileXY(e.t); setTimeout(() => snd("firework", .4, 1.2), 240 / rate()); setTimeout(() => snd("firework", .5, 1.1), 420 / rate()); await blow("beat", { b }, 1.3, { r: 4 }); snd("firework", .8); snd("slam", .5); },
    async block(e) { snd("omen", .3); await blow("rocks", { b: scene.tileXY(e.t) }, 1.5, { up: 3.4 }); snd("slam", .9); },
    async slip(e) { castHow = { p: e.p, k: "snake" }; snd("fly", .6, .8); await blow("serpent", { b: me1(e) }, 1.45); },
    async dash(e) { snd("fly", .8, .8); await blow("blaze", { b: me1(e) }, 1.45, { up: 1.8 }); snd("slam", .6); },
    async toxin(e) { snd("fly", .4, 1.5); await blow("swarm", { b: scene.tokenXY(e.to) }, 1.55); snd("hit", .5, 1.5); },
    async twice(e) { snd("wind", .4, 1.4); await blow("petals", { b: me1(e) }, 1.4); snd("good", .5); await CM.cast.wait(240 / rate()); },
    async umbrella(e) { snd("waves", .5); await blow("still", { b: me1(e) }, 1.45); snd("guard", .4); await CM.cast.wait(240 / rate()); },
    async cure(e) { snd("wind", .5, 1.3); await blow("scent", { b: me1(e) }, 1.6, { up: 1.1 }); snd("cure", .7); snd("good", .4, 1.15); },
    async vhalf(e) { const pts = ahead(e, "vhalf").map((x) => scene.tokenXY(x.to)); if (!pts.length) return; snd("omen", .5); await blow("whips", { a: me1(e), b: pts[0], pts }, 1.12, { at: [me1(e), ...pts], r: 8, dark: .78 }); snd("slam", .9); snd("hit", .6); await CM.cast.wait(420 / rate()); },
    async vrain(e) { const pts = ahead(e, "vrain").flatMap((x) => { const [x0, y0] = scene.tokenXY(x.to), u = scene.unit(); return Array.from({ length: x.hits }, (_, i) => [x0 + (x.hits > 1 ? Math.cos(i * 2.1) * u * 1.1 : 0), y0 + (x.hits > 1 ? Math.sin(i * 2.1) * u * .7 : 0)]); }); snd("omen", .4); await blow("four", { b: me1(e) }, 1.45, { up: 1.4 }); snd("good", .5, .8); if (!pts.length) return; await CM.cast.wait(120 / rate()); snd("fly", .7); await blow("comets", { a: me1(e), b: pts[0], pts }, 1.1, { at: [me1(e), ...pts], r: 8, dark: .76 }); snd("slam", .7); await CM.cast.wait(420 / rate()); },
    async vwipe(e) { const R = rowXY(e.side); snd("fly", .8, .7); await blow("moons", { a: R[0], b: R[R.length - 1] }, 1.3, { at: R, r: 5.5 }); snd("slam", .8); snd("hit", .6); await CM.cast.wait(560 / rate()); },
  };
  // 공포맵의 일들은 js/haunt.js 에(화면 · 연출이 한 파일)
  Object.assign(EV, HT.events({ D: () => D, snd, sleep, buzz, short, note, stamp, shout, cash, open, shut, color, name, pname, plateXY, layer: () => layer, face: (k) => A.face(k, D.players[k].char), plates: () => drawPlates(), get scene() { return scene; } }));
  async function bolt(e) { const a = scene.tokenXY(e.p), b = scene.tileXY(e.to), paid = payday(e); D.players[e.p].pos = e.to; ST.guard(300); scene.speed(rate() * 6); const u = scene.unit(); await CM.strike.aim([a], 1.35, 200, { u, dark: .9 }); CM.strike.charge(a); await CM.cast.wait(240 / rate()); CM.strike.aim([b], 1.5, 200, { u, up: .9, dark: .84 }); snd("fly", .6); const go = scene.slide(e.p, e.to); await CM.strike.bolt(a, b); snd("zap", .9); snd("slam", .6); await go; scene.speed(rate()); await CM.cast.wait(720 / rate()); CM.strike.end(); scene.press(e.to); ST.next(true); await sleep(Math.max(260, TP.arrive)); mid.innerHTML = ""; scene.clearDice(); CM.cast.shut(); await paid(); }
  async function leap(e, how) { // 걸어가지 않고 단숨에: 번개 · 안개는 사라졌다 나타나고, 물결 · 뱀은 미끄러져 감
    const paid = payday(e), quick = how === "spark" || how === "mist", at = () => scene.tokenXY(e.p); D.players[e.p].pos = e.to; ST.guard(300); const end = how === "mist" && fogZ ? () => {} : CM.cast.trail(how, at, scene.unit()); scene.speed(rate() * (quick ? 6 : 2)); snd("fly", .5); const go = scene.slide(e.p, e.to); await go; scene.speed(rate()); end();
    if (how === "spark") { snd("zap", .7); ST.shake(7); } else if (how === "mist") { if (fogZ && CM.strike.on) { await CM.strike.aim([at()], 1.4, 60, { u: scene.unit(), dark: .3 }); fogZ.at = performance.now(); } snd("wind", .5, 1.2); await CM.cast.wait(620 / rate()); fogZ = null; CM.strike.end(); } else if (how === "water" && grand()) { snd("waves", .7); await blow("surge", { b: at() }, 1.4, { up: 1.6, dark: .7 }); await CM.cast.wait(420 / rate()); CM.strike.end(); }
    scene.press(e.to); snd("hop", .55, .82); ST.next(true); await sleep(TP.arrive); mid.innerHTML = ""; scene.clearDice(); CM.cast.shut(); await paid();
  }
  // 막힌 까닭을 크게: m 은 plight.js 의 motif, no = 못 하는 일(X 가 그어짐). 글은 그 위의 큰 글자 한 번
  const WHY = { ban: ["#7a1f4f", "#ff8fc0", "#ffffff"], lock: ["#7a0f3a", "#ff7aa8", "#fff0d8"], ice: ["#0d4a73", "#7fd8ff", "#ffffff"], nap: ["#120a2c", "#8f7fe6", "#e4dbff"], web: ["#5a1020", "#ffd0d6", "#ffffff"], nopay: ["#22030a", "#c0142e", "#ffb3b3"], rule: ["#3a2408", "#ffc861", "#ffffff"], book: ["#5a3a08", "#ffd77a", "#ffffff"] };
  async function stopped(m, b, no, big, sub) { CM.cast.shut(); if (grand()) { snd(no ? "nope" : "guard", .6); await blow("deny", { b, m, no, col: WHY[m] }, 1.5, { up: 1.4, dark: .72 }); snd(no ? "hit" : "slam", no ? .5 : .6, no ? .8 : 1.3); } else snd(no ? "nope" : "guard", .5); await shout(big, { sub, ms: 1300 }); if (CM.strike.on) CM.strike.end(); }
  async function hex(e, o, say, ms) { Object.assign(D.players[e.to], o); drawPlates(); const [x, y] = scene.tokenXY(e.to); snd("bad", .45); if (!CM.cast.on) scene.burst(x, y, "#c9a6ff", 24); note(e.p, `${esc(name(e.to))} · ${say}`); await tell(`${esc(name(e.to))}!`, `${esc(name(e.to))} · ${say}`, say, ms); }
  const act1 = (e) => !!(e && D && !short() && pref.cine !== "off" && D.players[e.p] && D.players[e.p].kind === "com"); // 컴퓨터가 두는 모습(js/comshow.js)을 보여 줄 때
  // 나와 상관없는 컴퓨터 차례는 조금 빠르게: 셋 이상일 때만, 내 땅에 서거나 나와 돈 · 땅이 오가는 일은 원래 박자로. 파산해서 구경할 때는 더 빠르게
  function pace(e) {
    const me = meSeat(), p = D.players[e.p == null ? D.turn : e.p], own = (t) => t != null && D.own[t] && D.own[t].o === me, to = e.k === "dice" ? goal(e) : null; if (me < 0 || !p || p.kind !== "com") return 1; if (!D.players[me].alive) return TP.out;
    return D.players.length < 3 || e.to === me || own(e.t) || own(e.mine) || (e.k === "move" || e.k === "jump" ? own(e.to) : to && own(to.to)) ? 1 : TP.crowd;
  }
  // 주사위가 멈춘 뒤 말이 갈 길: 바로 뒤의 move. 리조트에서 못 나가거나 강제 휴식이면 없음
  const goal = (e) => S.log.find((x) => x.n > e.n && x.n <= e.n + 4 && x.k === "move" && x.p === e.p && !S.log.some((y) => y.n > e.n && y.n < x.n && y.k === "dice"));
  // 기다리지 않고 넘길 수 있다는 것을 이 기기에서 두 번만 알려 줌
  function tip() { let n = 2; try { n = +(localStorage.getItem("cm.tip") || 0); if (n < 2) localStorage.setItem("cm.tip", n + 1); } catch (x) {} if (n < 2) toast("판을 누르면 빨리 넘어가요"); }
  // 도착 예고(js/ahead.js): 칸과 한 줄. 빈 땅은 값, 남의 땅은 통행료, 내 땅에 걸리면 금색. 특수 칸은 이름만
  function foresee(e) {
    const m = goal(e); if (!m || !scene.ahead || pref.cine === "off") return; const t = m.to, o = D.own[t], me = meSeat(), my = me === e.p || (me < 0 && D.players[e.p].kind !== "com"), team = (k) => D.players[k].team; let text = CM.scene.NAME[G.idOf(t)] || pname(t), tone = "plain";
    if (P.buyable(G.idOf(t))) { if (!o) text = `빈 땅 ${M(G.price(t))}`; else if (team(o.o) === team(e.p)) { [text, tone] = my ? [o.o === e.p ? "내 땅" : "우리 팀 땅", "mine"] : [`${name(o.o)} 땅`, "plain"]; } else { const amt = M(G.fare(D, t, e.p)); [text, tone] = my ? [`통행료 ${amt}`, "pay"] : me >= 0 && D.players[me].alive && team(o.o) === team(me) ? [`걸렸다! +${amt}`, "win"] : [`통행료 ${amt}`, "plain"]; } }
    scene.ahead.show(e.p, m.from, m.steps, text, tone);
  }
  const csOpt = { sleep, snd, rate, T: TP, side: (t) => { const a = scene.tileXY(t), c = scene.center(), u = scene.unit(), f = (v, m) => (Math.abs(v) < 1 ? 0 : v < 0 ? m : -m); return [f((a[0] - c[0]) / u, 2.8), f((a[1] - c[1]) / u, 1.3)]; } }, COM = { turn: 1, dice: 1, buy: 1, build: 1, acquire: 1, pass: 1 };
  const STAY = { move: 1, land: 1, trend: 1 }; // 이 일 동안은 다가간 채로. 다른 일이 시작되거나 창 없이 고를 때가 되면 전체 판으로
  async function near(t, text, small, col, act) {
    const [x, y] = scene.tileXY(t), u = scene.unit(); if (short()) { await act(); return sleep(500); }
    const back = ST.look(x, y - u * .5, { r: u * 2.2, zoom: 1.6 }); scene.fade(t, .3); /* 칸에 선 말이 가리지 않게 */ await sleep(300); await act(); const off = ST.title(small, esc(text), col); await sleep(pref.cine === "short" ? 600 : TP.near); off(); back(); scene.fade(t, 1); await sleep(220);
  }
  // 찬스카드 효과가 벌어지는 칸(들)로 다가감. 칸에 선 말은 옅게. 돌려받은 함수로 되돌림(연출을 껐으면 null)
  let eye = null, aimed = []; const blinkEye = () => { if (eye) eye(); eye = null; };
  function closer(list) {
    if (short() || !list.length) return null; const u = scene.unit(), P0 = list.map((i) => scene.tileXY(i)), m = (k) => P0.reduce((a, p) => a + p[k], 0) / P0.length, far = Math.max(...P0.map((p) => Math.hypot(p[0] - m(0), p[1] - m(1)))), off = ST.look(m(0), m(1) - u * .5, { r: u * 2.9 + far, zoom: far > u ? 1.35 : 1.75, dark: .25 }); list.forEach((i) => scene.fade(i, .25)); return () => { off(); list.forEach((i) => scene.fade(i, 1)); };
  }
  /* 황금찬스(사용자 「황금찬스 나올때는 황금찬스라는 이펙트가 있어야되는거 아니가」 2026-12-29): 덮인 금빛 카드가 달아오르며 떨림 → 「황금찬스!」 글자가 쿵 · 금가루 → 뒤집기. 다시 빼지 말 것 */
  let goldSeen = null; // 황금찬스(js/golden.js): 내 차례면 두드려 깨고, 아니면 저절로. 한 경기에서 두 번째부터는 짧게
  function golden(card, p) { const again = goldSeen === D.id; goldSeen = D.id; return CM.golden.open(card, { mine: D.players[p].kind !== "com" && (net.mine == null || net.mine === p), k: again ? TP.golden.again : 1, snd, sleep, shake: ST.shake, shout }); }
  const cutSeen = {}, cutMs = (k) => { const key = D.id + k, again = cutSeen[k] === key; cutSeen[k] = key; return TP.cut[k] * (again ? TP.cut.again : 1) * cutK(); }; // 짧은 컷신: 한 경기에서 두 번째부터는 짧게
  const cutK = () => (pref.cine === "short" ? .6 : 1) / pref.speed / (D.players[D.turn].kind === "com" ? TP.com : 1); // 큰 장면의 길이 배율
  // START 를 지나는 이동이면, 말이 START 를 밟는 순간 월급 장면을 시작(말은 계속 감). 인자 없이 부르면 장면이 끝날 때까지 기다림
  function payday(e) {
    const w = S.log.find((x) => x.n > e.n && x.n <= e.n + 2 && x.k === "salary" && x.p === e.p); let run = null;
    return (i) => { if (w && !run && (i == null || (i === 0 && e.to !== 0))) { early = w.n; CM.sound.event(w); run = EV.salary(w); } return i == null ? run : null; };
  }
  async function lampsOn(n) { for (let k = 0; k < n; k++) { snd("unlock", .4); await sleep(230); } await sleep(short() ? 120 : 420); } // 로봇 공사의 불이 켜짐(그림은 scene.js 의 lampGlow, 간격은 LAMP.gap)
  async function raise(e, was) { // 건물이 올라감 · 랜드마크는 하늘에서 떨어져 놓임
    const [x, y] = scene.tileXY(e.t), toll = () => scene.float(x, y - scene.unit() * .9, "통행료 " + M(G.toll(D, e.t)), "#24406b"); D.own[e.t].lv = e.lv;
    if (e.lv === 4 && !short()) { // 하늘에서 미니어처가 떨어져 쾅 박히는 장면(js/slam.js)
      const p = D.players[e.p], id = G.idOf(e.t); scene.redraw(D); await (CM.claim.on() ? CM.claim.real : CM.slam)({ t: e.t, id, lv: 4, buzz, name: `${esc(name(e.p))} · ${esc(pname(e.t))}`, toll: M(G.toll(D, e.t)), big: true, color: color(e.p), face: p.char && A.portrait(p.char, e.p), place: `${esc(pname(e.t))} · ${esc(P.get(id).mark)}`, was: was && M(was), now: M(G.toll(D, e.t)), k: cutK(), snd });
      if (CM.claim.on()) { scene.pop(e.t); scene.press(e.t); CM.claim.tile(x, y, scene.unit(), color(e.p)); ST.shake(5); } else scene.fireworks(e.t); toll(); return sleep(200);
    }
    if (e.lv === 4) snd("landmark", .6); scene.redraw(D);
    // 작은 건물은 하나씩: 내려앉아 쿵 → 다음 건물. 다 서면 통행료를 띄우고 잠깐 바라봄
    const near = short() ? null : ST.look(x, y - scene.unit() * .4, { r: scene.unit() * 2.6, zoom: 1.5, dark: .35 }); if (near) scene.fade(e.t, 0); // 다가가서 봄(칸에 선 말은 건물을 가려 잠깐 숨김)
    await scene.grow(e.t, (k) => { snd("build", .9, .92 + k * .1); ST.shake(near ? 4 : 2); }, near ? TP.buildLook : 0); toll(); await sleep(TP.built); if (near) { near(); scene.fade(e.t, 1); }
  }

  /* ---------- 진행 ---------- */
  function jumpTo(s) { kw = null; ST.free(true); blinkEye(); scene.card.reset(); BUY.drop(); MC.drop(); D = clone(s); seen = s.seq; scene.clearDice(); if (scene.ahead) scene.ahead.drop(); scene.focus(null); scene.setView(D); drawPlates(); HUD.settle(D, true); clearUI(); }
  function onState(s) {
    CM.maps.use(s.map); G.clean(s); // 칸 이름 · 그림을 이 경기의 맵으로(그리기 전에)
    const fresh = !S || S.id !== s.id; if (!fresh && others(s)) return; S = s; A.team(s.opt.team); if (!fresh) return entering ? undefined : pump(); // 구름을 지나는 동안 온 것은 도착한 뒤에
    CM.cut.warm([A.hot.emblem, ...Object.values(A.hot.town), ...Object.values(CM.cut.STAGE), ...(s.hot ? s.hot.t.map((i) => A.mini(G.idOf(i)).src) : [])]);
    LV.start(net); const g = gen, first = s.log.find((e) => e.k === "begin"), show = DR.reveal(veil(clone(s)), first, (ms) => new Promise((k) => setTimeout(k, ms / (pref.speed * (short() ? 1.8 : 1))))); entering = true; drawn = show ? first.n : 0; // 고르던 카드를 뒤집은 뒤에 구름을 지나 판으로
    at = []; sentV = -1; ST.load.open("게임판을 펼치는 중"); paintLoad(); home.hidden = true; // 고르던 카드 화면 뒤에 미리 깔아 둠(카드가 걷히면 바로 로딩 화면, 대기방은 다시 보이지 않음)
    Promise.resolve(show).then(() => g === gen && enter(g)).catch((e) => { if (g === gen && S) reopen(e); }).then(async () => { if (g !== gen) return; if (S && net) await ready(g); if (g !== gen) return; await ST.load.close(); if (g !== gen) return; entering = false; if (S) pump(); });
  }
  // 로딩 화면 뒤에서 판을 엶: 그림을 다 받고 → 하나씩 그리고 → 화면이 가벼워질 때까지. 로딩률은 실제로 끝난 것의 수(받은 그림 + 그린 것)이고 시간으로 꾸미지 않음(사용자 2027-01-02 「로딩율도 정확하게 보여줘」)
  async function enter(g) {
    const nap = (ms) => new Promise((k) => setTimeout(k, ms)), need = scene.needs(S), A1 = need.length, all = A1 + scene.steps + S.players.length + 1, tell = (n) => { if (g === gen) mineAt(n / all); }; ST.load.step("그림 받기"); tell(0); await nap(60); await scene.arrive(S, need, tell); if (g !== gen) return; ST.load.step("판 그리기"); const s = S;
    hud.hidden = false; document.body.classList.add("is-play"); logs = []; logEl.innerHTML = ""; shut(); fit(); await nap(0); if (g !== gen) return; const first = s.seq <= 3, catchUp = !first && net.mine != null && s.phase !== "end" && CS.isOpening(s, net.now());
    const v = first ? veil(clone(s)) : catchUp ? veil(CS.opening(s)) : clone(s); if (first) v.phase = "roll"; await scene.bake(v, (n) => tell(A1 + n)); if (g !== gen) return;
    if (first) { D = v; seen = 0; drawPlates(); } else if (catchUp) { D = v; seen = 0; drawPlates(); HUD.settle(D, true); } /* 컴퓨터가 먼저 둔 수도 처음부터 보여 줌 */ else { jumpTo(s); if (s.phase === "end") finale = s.id; } CM.sound.state(D);
    await ST.calm(); tell(all);
  }
  // 저마다의 로딩률: 내 것은 마지막으로 보낸 값과 달라졌을 때만 0.4초에 한 번 알림(live.js 와 같은 자리 · 서버 함수는 부르지 않음)
  let at = [], sentAt = 0, sentV = -1; const people = () => (room && net && net.mine != null ? room.seats.map((x, k) => [x, k]).filter(([x]) => x && x.uid) : []);
  function mineAt(p) { const me = net && net.mine != null ? net.mine : 0, n = Math.floor(p * 100 + 1e-6); at[me] = Math.max(at[me] || 0, n); const t = Date.now(); if (room && room.load && at[me] !== sentV && (t - sentAt > 400 || at[me] === 100)) { sentAt = t; sentV = at[me]; net.show("w" + sentV); } paintLoad(); }
  function paintLoad() {
    const ps = people(), ok = (room && room.load && room.load.ok) || [], val = (k) => (ok.includes(k) ? 100 : at[k] || 0), me = net && net.mine != null ? net.mine : 0;
    ST.load.rate(val(me), ps.length > 1 && room.load ? ps.map(([x, k]) => ({ name: x.name, p: val(k), off: k !== me && !here[x.uid], c: color(k), me: k === me })) : []);
  }
  // 온라인: 내 화면이 준비됐다고 알리고, 모두 준비되어 서버가 시작시킬 때까지 한도 없이 기다림(사용자 2027-01-02 「모두 로딩될때까지 기다리자」). 5초 넘게 끊겨 있는 사람만 건너뜀
  async function ready(g) {
    const on = () => g === gen && room && room.status === "play" && room.load; if (!on()) return; ST.load.step("다른 사람 기다리기", true); const gone = {}, t0 = Date.now();
    for (let next = 0; on(); ) {
      const ok = room.load.ok, now = Date.now(), left = people().filter(([x, k]) => k !== net.mine && !ok.includes(k)); left.forEach(([x]) => { if (here[x.uid]) delete gone[x.uid]; else gone[x.uid] = gone[x.uid] || now; }); paintLoad();
      const mine = ok.includes(net.mine), skip = left.length > 0 && left.every(([x]) => gone[x.uid] && now - gone[x.uid] > 5000); if (mine && left.length) ST.load.say(`${left.map(([x]) => x.name).join(", ")} 기다리는 중`);
      if (now >= next && (!mine || skip || !left.length)) { next = now + 2500; net.ask({ op: "loaded", skip }).catch(() => {}); } if (now - t0 > 15000) ST.load.out(() => exit()); await new Promise((k) => setTimeout(k, 120));
    }
  }
  // 판을 여는 중에 오류가 났을 때: 지금 모습으로 한 번 더 열어 보고, 그래도 안 되면 첫 화면으로(온라인은 방에서 나가지 않아 「하던 방으로 돌아가기」로 다시 들어감). 까닭은 글로 남겨 캡처로 알 수 있게
  function reopen(e) {
    console.error("판 열기", e); try { home.hidden = true; hud.hidden = false; document.body.classList.add("is-play"); shut(); jumpTo(S); fit(); if (S.phase === "end") finale = S.id; CM.sound.state(D); } catch (x) { console.error("판 다시 열기", x); giveUp(x); }
  }
  function giveUp(e) { ST.load.drop(); if (net && net.close) net.close(); lost(`화면을 열지 못해 첫 화면으로 왔어요. 다시 들어가 주세요. (${String((e && e.message) || e).slice(0, 60)})`); }
  function lost(t) { ST.load.drop(); CM.talk.clear(); LV.start(null); L.live(null, null); CM.voice.stop(); sigOn = false; TU.stop(); toast(t); gen++; CM.sound.state(null); running = entering = false; net = null; room = null; S = D = null; shut(); clearUI(); hud.hidden = true; document.body.classList.remove("is-play"); menu(); }
  let early = 0, told = 0; const sideOf = (x) => (x / innerWidth) * 2 - 1; // 화면 가로 자리 → 소리가 나는 쪽(-1 ~ 1)
  async function pump() {
    if (running || entering) return; running = true; HUD.time(null); const g = gen; await LV.done(S.log.find((x) => x.n > seen)); if (g !== gen) return; clearUI();
    while (S && g === gen) {
      if (S.log.length && S.log[0].n > seen + 1) { jumpTo(S); break; } // 놓친 일이 많으면 지금 모습으로 바로
      const e = S.log.find((x) => x.n > seen); if (!e) break; seen = e.n; if (e.n === early || e.n === told) continue; // 비행 중 START 에서 보여 준 월급 · 레벨 업 장면에서 보여 준 건물
      if (document.hidden) { jumpTo(S); break; }
      if (BUY.held && !BUY.KINDS[e.k]) { BUY.drop(); shut(); }
      const com = act1(e), b = pace(e); if (b !== brisk) { brisk = b; scene.speed(rate()); } if (!STAY[e.k] && !(com && COM[e.k])) ST.free(); ST.next(true); try { if (e.k === "turn") await sleep(TP.turn);
        if (com && e.k === "dice") await CS.roll(D, e, csOpt); else if (com && CS.has(D, e)) await CS.think(D, e, csOpt); if (com && COM[e.k] && e.k !== "turn" && e.k !== "dice") ST.free(); CM.sound.at(e.t != null ? sideOf(scene.tileXY(e.t)[0]) : 0); CM.sound.event(e.k === "chance" && hidden(e) ? { ...e, id: "shield" } : e); if (EV[e.k]) await EV[e.k](e); if (TP.after[e.k]) await sleep(TP.after[e.k]); } catch (x) { console.error("연출", e.k, x); } if (e.k !== "fall") blinkEye();
    }
    ST.next(false); CM.sound.at(0); if (g !== gen) return; brisk = 1; CM.sound.event({}); if (!S) { running = false; return; }
    D = clone(S); scene.setView(D); drawPlates(); overtake = null; HUD.settle(D); CM.sound.state(D); if (overtake) await overtake; await halftime(); if (!overtake && $(".star")) await ST.wait(1000); /* 1위가 바뀐 것을 본 뒤에 창을 엶 */ if (S && S.pend) await sleep(TP.window);
    if (g !== gen) return; running = false; if (S && S.log.some((x) => x.n > seen)) return pump(); if (!BUY.held || BUY.held.rev !== S.rev) decide(); // 산 결과를 기다리는 동안은 창을 그대로 둠
  }
  let played = null; // 내가 끝낸 미니게임(pend.id)
  async function act(m) {
    if (busy) return; busy = true; snd("tap", .4); if (!BUY.hold(m, S.rev, decide) && !MC.hold(m, decide)) clearUI();
    try { await net.send(m); } catch (e) { snd("nope", .45); toast(e.message); busy = false; played = null; kw = null; MC.drop(); return decide(); } busy = false;
  }
  function wait(t, k = S.turn) { mid.className = "is-wait"; mid.innerHTML = `<div class="tn" style="--c:${color(k)}"><span class="tn__f">${A.face(k, S.players[k].char)}</span>${t}<span class="tn__d">${[0, 1, 2].map((i) => `<i style="--i:${i}"></i>`).join("")}</span></div><span class="clk"></span>`; }
  function clock() { // 고를 사람의 현황판에 남은 시간 막대(온라인만 시간이 있음)
    const k = G.actor(S), help = S.pend && (S.pend.k === "aid" || S.pend.k === "cover"), left = S.due && !G.isCom(S) ? S.due - net.now() : 0;
    HUD.time(left > 0 ? { seat: k, left, all: Math.max(left, (S.players[k].away ? E.awaySeconds : help ? E.team.answerSeconds : E.turnSeconds) * 1000) } : null);
  }
  const gymBest = () => (S && S.gymTop ? { n: S.gymTop.n, name: S.players[S.gymTop.p].name } : null); // 헬스 404: 이 판의 최고 기록
  function decide() { CM.cast.shut(); choose(); if (layer.hidden && !(S && net && net.com && G.isCom(S))) ST.free(); }
  function choose() {
    if (!S || running || entering) return; BUY.drop(); clock(); if (setting()) return; clearUI(); if (S.phase === "end") return ending();
    const q = S.pend, me = S.players[S.turn], nm = esc(me.name);
    if (net.com && G.isCom(S)) { const soon = act1({ p: S.turn }) && (S.phase === "roll" || (q && ["buy", "build", "acquire"].includes(q.k))); if (!soon) wait(TU.waiting(S) || `${nm} 차례`); const g = gen, r = S.rev; return void setTimeout(() => { if (g === gen && S && S.rev === r && net && net.com) net.com().catch((e) => toast(e.message)); }, (soon ? TP.comWait : 650) / pref.speed); }
    if (q && q.wait && (!mine() || ((q.k === "match" || q.k === "cam") && played === q.id && net.mine != null))) return wait(`${q.wait.filter((k) => k !== net.mine).map((k) => esc(S.players[k].name)).join(" · ") || nm} ${q.k === "match" ? PG.GAMES[q.game].name + " 하는 중" : q.k === "cam" ? "프레디를 찾는 중" : "홀짝 고르는 중"}`, q.seat);
    if (seeing() && peer()) return;
    if (!mine()) { if (q && q.seat != null) { if (TU.waiting(S)) return wait(TU.waiting(S)); return wait(`${esc(S.players[q.seat].name)} 방어 고민 중`, q.seat); } return wait(S.phase === "roll" ? `${nm} 차례` : `${nm} ${{ shelf: "책 고르는 중", agenda: "정책 고르는 중", robot: "공사할 가게 고르는 중", ...HT.WAIT }[q.k] || "고민 중"}`); }
    if (S.phase === "roll") { mid.className = ""; mid.innerHTML = `<div class="tn" style="--c:${color(S.turn)}">${nm} 차례</div>${U.gaugeHtml(color(S.turn))}<span class="clk"></span>`; ungauge = U.gauge($(".gg", mid), (aim) => act(aim == null ? { k: "roll" } : { k: "roll", aim }), LV.tell); drawBag(); return; }
    if (HT.has(q.k)) return haunted(q);
    if (q.k === "buy" || q.k === "build") { open(C.deed(S, q.t, q.k, q, S.turn), "is-deed"); return; }
    if (q.k === "acquire") { if (!q.can && !q.canLess) { toast(`${pname(q.t)} 인수는 ${M(q.cost)}, 돈이 모자라요`); return act({ k: "pass" }); } return open(C.deed(S, q.t, "acquire", q, S.turn), "is-deed"); }
    if (q.k === "toll") return open(C.deed(S, q.t, "toll", q, S.turn), "is-deed");
    if (q.k === "casino") return MC.ask(S, q, open);
    if (q.k === "gym") { open(TW.gymHtml({ char: me.char, seat: S.turn, best: gymBest(), lap: G.lapOf(S, S.turn), up: G.gymUp(S, S.turn) }), "is-gym"); return TW.mash($(".gy", layer), { snd, tell: LV.tell, done: (taps) => { if (S && S.pend && S.pend.k === "gym") act({ k: "gym", taps }); } }); }
    if (q.k === "lift") { open(TW.gymHtml({ char: me.char, seat: S.turn, best: gymBest(), extra: EV.bonus({ char: me.char, up: G.gymUp(S, S.turn), lap: G.lapOf(S, S.turn), book: G.gain(S, S.turn, "gym"), x: G.perk(S, S.turn, "double") }) }, q), "is-gym"); return TW.rest($(".gy", layer), q, snd); }
    if (q.k === "shelf") return open(TW.shelf(S, q), "is-odd"); if (q.k === "agenda") return open(TW.agenda(S, q), "is-odd"); if (q.k === "robot") return place();
    if (q.k === "fish") return open(SL.market(S), "is-odd"); if (q.k === "twice") return open(SL.twice(S, q), "is-odd"); if (q.k === "offer") return open(SL.offer(S, q), "is-odd");
    if (q.k === "capsule") return capsuleBox(S.turn, true, () => { if (!S || !S.pend || S.pend.k !== "capsule") return; if (q.see) open(SL.capsule(q), "is-odd"); else act({ k: "capsule", pick: 0 }); });
    if (q.k === "claw") { cabinet(q, S.turn, true); return; }
    if (q.k === "flea") return aim();
    if (q.k === "play") return act({ k: "play", game: q.list[Math.floor(Math.random() * q.list.length)] }); // 고르던 때에 시작한 판만(지금은 규칙이 뽑음)
    if (q.k === "match") { // 다 같이 하는 미니게임. 한 번 끝낸 놀이(played)는 기다리는 사이 다시 열리지 않음
      const k = net.mine == null ? q.seat : net.mine; open(PL.html(S, q, k, net.mine == null && S.players.filter((p) => p.alive && p.kind !== "com").length > 1), "is-play");
      return PL.run($(".pl", layer), q, { snd, me: { char: S.players[k].char, seat: k }, foe: ((f) => ({ char: S.players[f].char, seat: f }))(q.all.find((x) => x !== k && S.players[x].alive && G.teamOf(S, x) !== G.teamOf(S, k)) ?? k), done: (v) => { if (S && S.pend && S.pend.k === "match" && S.pend.id === q.id) { played = q.id; act({ k: "match", v }); } } });
    }
    if (q.k === "resort") return open(U.resort(S, q, A.mini("resort").src));
    if (q.k === "invite") { const mc = q.t === CM.board.at.casino; scene.pick([q.t], { sel: [q.t], aim: aimAt }); snd("good", .5); return ask(asking(mc ? CM.maps.say("마카오") + " 초대장이 왔어요" : "점술가의 예언", mc ? "주사위 대신 옮겨 갈까요?" : "주사위 대신 찬스 칸으로 갈까요?", "바로 옮겨 가요 · 바퀴와 월급은 그대로"), `<button class="bt" data-m="pass">주사위 굴리기</button><button class="bt bt--go" data-m="invite">${CM.maps.say(mc ? "마카오 가기" : D.map ? "찬스 가기" : "찬스 칸 가기")}</button>`); }
    if (q.k === "usenow") return open(SL.use(S, S.turn, q.id, true), "is-odd");
    if (q.k === "olympics" || q.k === "fly" || q.k === "develop") return place();
    if (q.k === "debt") return debt();
    if (q.k === "aid" || q.k === "cover") return open(TU[q.k](S, q));
    if (q.k === "parity") return open(parity(S, null, net.mine == null ? q.seat : net.mine), "is-odd");
    if (q.k === "throw") return open(`<article class="cs cg"><header><small>${esc(cardName(q.card))}</small><h2>주사위를 던져 주세요</h2></header><div class="th">${C.front(q.card, "cf--s")}<p>나온 합 × <b>${M(CM.chance.get(q.card).fx.per)}</b><small>최소 ${M(CM.chance.get(q.card).fx.per * 2)} · 최대 ${M(CM.chance.get(q.card).fx.per * 12)}</small></p></div><button class="bt bt--go" data-m="throw">주사위 던지기</button></article>`);
    if (q.k === "target") return q.pick === "player" ? victim() : aim();
    if (q.k === "guard") { const p = S.players[q.seat], hit = q.card === "cash-grab" ? `${S.players[q.x.t].name}의 현금 ${M(robAmt(q.x.t))}` : pname(q.x.t); return open(`<article class="cs cg" style="--c:${color(q.seat)}"><header><small>${esc(p.name)}</small><h2>${esc(josa(cardName(q.have), "을", "를"))} 쓸까요?</h2></header><div class="cg__c"><figure>${C.front(q.card, "cf--s")}<figcaption>${nm} → ${esc(hit)}</figcaption></figure><figure>${C.front(q.have, "cf--s")}<figcaption>${q.for !== q.seat ? esc(S.players[q.for].name) + " 대신 쓰기" : "내 방어카드"}</figcaption></figure></div><div class="two"><button class="bt" data-m="guardNo">그냥 받기</button><button class="bt bt--go" data-m="guardYes">막기</button></div></article>`); }
    if (q.k === "omen") { snd("shuffle", .5); return open(`<article class="cs cg"><header><small>점술가의 두 장</small><h2>어느 카드를 펼칠까요?</h2></header><div class="cg__c">${q.cards.map((id, k) => `<figure>${C.front(id, "cf--s")}<button class="bt bt--go" data-m="omen${k}">이 카드로</button></figure>`).join("")}</div></article>`); }
    if (q.k === "keep") return open(`<article class="cs cg"><header><small>방어카드는 한 장만</small><h2>어느 카드를 가질까요?</h2></header><div class="cg__c"><figure>${C.front(q.have, "cf--s")}<button class="bt" data-m="keep">그대로 두기</button></figure><figure>${C.front(q.card, "cf--s")}<button class="bt bt--go" data-m="swap">새 카드로 바꾸기</button></figure></div></article>`);
  }
  /* ---------- 상대 화면 같이 보기(js/live.js) ----------
     온라인에서 상대가 고르는 동안: 주사위 막대 · 살지 고민하는 카드 · 마카오 · 고르는 칸이 상대가 누르는 대로 바뀜. 그 밖의 고르기는 예전처럼 「고민 중」 */
  /* ---------- 공포맵의 특별한 칸(js/haunt.js) ---------- */
  const hauntKit = { snd, buzz, color, open, layer: () => layer, tell: LV.tell, face: (k) => A.face(k, D.players[k].char), name };
  function haunted(q) {
    const k = q.k === "cam" ? (net.mine == null ? q.seat : net.mine) : S.turn, many = net.mine == null && S.players.filter((p) => p.alive && p.kind !== "com").length > 1;
    return HT.ask(q, { ...hauntKit, me: { seat: k, name: S.players[k].name, cash: S.players[k].cash, many }, seats: () => { const a = S.players.map((_, i) => i).filter((i) => S.players[i].alive); return a.length === 2 ? a.concat(-1) : a; }, pick: () => { shut(); ST.free(); place(); },
      act: (m) => { const w = S && S.pend; if (!w || w.k !== q.k || w.id !== q.id) return; if (m.k === "cam") played = q.id; act(m); } });
  }
  let folded = 0; const tellSold = () => LV.tell("s" + [...sold].join(".")); // folded 마카오를 접고 게임판을 보는 중인 판 번호
  function seeing() { return !!(S && net && net.mine != null) && !mine() && (S.phase === "roll" || S.phase === "ask") && !G.isCom(S) && G.actor(S) === S.turn && !S.players[S.turn].away; }
  layer.addEventListener("change", (e) => { if (e.target.name === "lv" && mine()) LV.tell("l" + e.target.value); });
  // 마카오 덮개: 내 것은 미는 만큼 보내고, 상대 것은 상대가 미는 만큼 열림
  function lidOf(e) { const p = D.players[e.p], own = p.kind !== "com" && (net.mine == null || net.mine === e.p); return { mine: own, ...(net.mine != null && p.kind !== "com" && !p.away && (own ? { tell: (v) => LV.tell(`p${e.n}.${Math.round(v * 100)}`) } : { lid: () => LV.lid(e.p, e.n) })) }; }
  // 인형뽑기 기계(js/claw.js). 결과가 나올 때까지 같은 창을 씀(kw)
  function cabinet(q, k, me) { open(CM.claw.html(q, { mine: me, name: D.players[k].name }), "is-odd"); const c = CM.claw.open($(".kw", layer), q, { snd, mine: me, tell: LV.tell, left: () => (S && S.due ? S.due - net.now() : 1e9), drop: () => { if (!S || !S.pend || S.pend.k !== "claw") return; kw = c; act({ k: "claw" }); } }); return c; }
  // 캡슐뽑기 기계(js/gacha.js)
  const ownSeat = (p, k) => p.kind !== "com" && (net.mine == null || net.mine === k);
  function capsuleBox(k, me, done) { CM.summonWarm(); open(CM.gacha.html({ watch: !me, name: D.players[k].name }), "is-odd"); return CM.gacha.run($(".gm", layer), { snd, watch: !me, tell: me ? LV.tell : null, done }); }
  function peer() {
    const q = S.pend, k = S.turn, o = { snd, sleep, T: TP, side: csOpt.side, now: net.now }; if (S.phase === "roll") return LV.see(k, S.rev, LV.gauge(S, k, mid, o)), true;
    if (q.k === "buy" || q.k === "build" || (q.k === "acquire" && (q.can || q.canLess))) { const c = LV.card(S, q, mid, o); return LV.see(k, S.rev, c.put, c.end), true; }
    if (q.k === "casino" && folded !== S.rev) { const c = MC.watch(S, q, open); return LV.see(k, S.rev, c.put, (e) => c.end(e, sleep)), true; }
    if (q.k === "claw") { const c = cabinet(q, k, false); kw = c; return LV.see(k, S.rev, c.put, (e) => { if (e.k !== "claw") kw = null; }), true; }
    if (q.k === "capsule") { const c = capsuleBox(k, false); kw = c; return LV.see(k, S.rev, c.put, (e) => { if (e.k !== "item") kw = null; }), true; }
    if (q.k === "live") { const w = HT.watch(q, { ...hauntKit, me: { name: S.players[k].name } }); return LV.see(k, S.rev, () => {}, w.end), true; }
    if (q.k === "gym") { open(TW.gymHtml({ char: S.players[k].char, seat: k, best: gymBest(), lap: G.lapOf(S, k), up: G.gymUp(S, k) }), "is-gym"); const c = TW.watch($(".gy", layer), S.players[k].name, snd); return LV.see(k, S.rev, c.put, c.end), true; }
    if (!["fly", "olympics", "develop", "debt", "robot", "tales"].includes(q.k) && q.k !== "flea" && !(q.k === "target" && q.pick !== "player")) return false; const f = peerPick(q, k); f("n"); return LV.see(k, S.rev, f), true;
  }
  function peerPick(q, k) {
    const jet = q.k === "fly", at = S.players[k].pos, all = jet ? G.TILES.map((t) => t.i).filter((i) => i !== at) : q.k === "debt" ? G.tilesOf(S, k) : q.tiles, ok = all.concat(q.mine || []);
    const [title, line] = q.k === "target" ? [esc(cardName(q.card)), "어디에 쓸까?"] : { flea: ["벼룩시장", "어떤 가게를 바꿀까?"], fly: [CM.maps.say("가덕도 신공항"), "어디로 떠날까?"], olympics: ["올림픽", "어느 도시에서 열까?"], develop: ["START 도착", "어느 도시를 올릴까?"], robot: ["로봇 공사", "어느 가게를 올릴까?"], tales: [q.ride ? "사자보이즈" : "심야괴담회", "어디로 갈까?"], debt: [`낼 돈 ${M(q.amt || 0)}`, "무엇을 팔까?"] }[q.k];
    return (v) => {
      const a = v.slice(1).split(".").filter(Boolean).map(Number), c = v[0] === "c" ? a[0] : null, own = v[0] === "c" ? a[1] : v[0] === "m" ? a[0] : null, sale = v[0] === "s" ? a : []; if (!a.every((i) => ok.includes(i))) return;
      const sel = c == null ? sale : q.pick === "group" ? region(c) : [c]; scene.pick(q.pick === "pair" && own == null ? q.mine : all, { see: true, sel: own == null ? sel : [...sel, own], from: jet ? at : own, keep: own == null ? [] : [own], jet: jet && !q.per, stop: jet && q.per ? (i) => M(q.per * ((i - at + G.N) % G.N)) : null }); if (a.length) snd("tick", .18);
      ask(CS.who(S.players[k], k, CS.DOTS) + (c == null ? asking(title, line, sale.length ? sale.map((i) => esc(pname(i))).join(" · ") : own != null ? `내놓을 도시 · ${esc(pname(own))}` : "") : spot(c, own != null ? `${esc(pname(own))} 도시와 바꾸기` : "")));
    };
  }
  const cardName = (id) => CM.maps.say(CM.chance.get(id).title);
  // 모두 홀짝(수하물 초과 요금). e 가 있으면 결과. k = 지금 고르는 자리
  const PAR = ["홀", "짝"];
  function parity(s, e, k) {
    const q = s.pend, n = M(CM.chance.get(e ? e.id : q.card).fx.n), art = (v, cls) => `<i class="od__a od__a--${v} ${cls || ""}"></i>`, row = e ? e.who : q.all.filter((x) => s.players[x].alive).map((x) => ({ p: x }));
    const chip = (x) => (e ? `<em class="${x.ok ? "is-ok" : "is-no"}">${PAR[x.pick]} · ${x.ok ? "무료" : "−" + n}</em>` : `<em>${q.wait.includes(x.p) ? "고르는 중" : "골랐어요"}</em>`);
    return `<article class="cs od" style="--btn:url(${new URL(A.macauButtons, location.href)})"><header><small>${esc(cardName(e ? e.id : q.card))}</small><h2>${e ? `${e.d[0] + e.d[1]}, ${PAR[e.lit]}!` : net.mine == null && q.all.length > 1 ? `${esc(s.players[k].name)}, 홀이냐 짝이냐` : "홀이냐, 짝이냐"}</h2></header>
      ${e ? "" : `<p class="od__t">주사위 합을 맞히면 무료, 틀리면 <b>${n}</b></p><div class="od__b"><button data-m="odd" aria-label="홀">${art(0)}</button><button data-m="even" aria-label="짝">${art(1)}</button></div>`}
      <ul class="od__p">${row.map((x) => `<li data-p="${x.p}" style="--c:${color(x.p)}"><span class="vt__f">${A.face(x.p, s.players[x.p].char)}</span><b>${esc(s.players[x.p].name)}</b>${chip(x)}</li>`).join("")}</ul></article>`;
  }
  // 내가 고르는 동안 다른 사람이 먼저 고르면 창은 그대로 두고 표시만 바꿈
  function others(s) {
    const f = S && !running && !busy && $(".cm__g", layer), z = s.pend; if (f && !layer.hidden && z && z.k === "cam" && S.pend && z.id === S.pend.id && z.wait.includes(net.mine) && played !== z.id && !s.log.some((x) => x.n > seen)) { S = s; D = clone(s); return true; }
    const b = S && !running && !busy && $(".pl[data-game]", layer), w = s.pend; if (b && !layer.hidden && w && w.k === "match" && S.pend && S.pend.k === "match" && w.id === S.pend.id && w.wait.includes(net.mine) && !s.log.some((x) => x.n > seen)) { S = s; D = clone(s); PL.marks(b, w); return true; }
    const a = S && !running && !busy && $(".od", layer), q = s.pend; if (!a || layer.hidden || !q || q.k !== "parity" || !S.pend || S.pend.k !== "parity" || !q.wait.includes(net.mine) || s.log.some((x) => x.n > seen)) return false;
    S = s; D = clone(s); q.all.forEach((k) => { const el = $(`[data-p="${k}"] em`, a); if (el) el.textContent = q.wait.includes(k) ? "고르는 중" : "골랐어요"; }); return true;
  }
  // 사람 고르기(현금 강탈): 얼굴 · 이름 · 가져올 돈. 누르면 바로 정해짐
  const robAmt = (k) => G.chanceFx.rob.amount(S, k, CM.chance.get("cash-grab").fx);
  function victim() {
    const q = S.pend; open(`<article class="cs vt"><header><small>${esc(cardName(q.card))}</small><h2>누구의 돈을 가져올까요?</h2></header><div class="vt__c">${q.tiles.map((k) => SL.person(S, k, "data-victim", `+${M(robAmt(k))}`)).join("")}</div></article>`);
  }
  // 공격할 곳 고르기: tile 도시 하나 · group 컬러 지역 · pair 내 도시 먼저, 그다음 상대 도시
  const region = (t) => S.pend.tiles.filter((i) => G.place(i).group === G.place(t).group);
  const up = (i) => { const n = clone(S); n.own[i].lv = E.up(n.own[i].lv); return G.due(n, i); }; // 한 단계 올렸을 때의 통행료
  const our = (word) => (S.opt.team && E.team.share ? "우리 팀 " : "내 ") + word; // 팀전은 팀원 도시도 고를 수 있음
  function aim() {
    const q = S.pend, first = q.pick === "pair" && swapMine == null, flea = q.k === "flea", all = first ? q.mine : flea ? q.tiles.filter((t) => G.items.fair(S, swapMine, t)) : q.tiles, title = flea ? "벼룩시장" : cardName(q.card), no = flea ? `<button class="bt" data-m="pass">안 바꿀래요</button>` : "", again = `<button class="bt" data-m="unpick">다시 고르기</button>`, list = choice == null || first ? [] : q.pick === "group" ? region(choice) : [choice];
    scene.pick(all, { sel: swapMine != null ? [...list, swapMine] : list, from: swapMine, keep: swapMine != null ? [swapMine] : [], aim: first ? null : aimAt });
    if (!list.length) return ask(asking(title, first ? `내놓을 ${our("도시")}를 골라 주세요` : q.pick === "group" ? "지역을 골라 주세요" : q.card === "free-build" ? `올릴 ${our("도시")}를 골라 주세요` : q.card === "peak-season" ? `${our("도시")}를 골라 주세요` : "상대 도시를 골라 주세요", swapMine != null ? `${CM.maps.say("내놓을 도시")} · ${esc(pname(swapMine))}` : ""), swapMine != null ? again : no);
    const group = q.pick === "group" && P.GROUPS[G.place(choice).group];
    ask(group ? asking(`${esc(title)} · 지금 통행료`, `${esc(group.name)} 지역`, list.map((i) => `${esc(pname(i))} ${M(G.due(S, i))}`).join(" · ")) : spot(choice, flea ? gapText(G.items.gap(S, swapMine, choice)) : swapMine != null ? `${S.own[swapMine].o === S.turn ? "내" : "팀원"} ${esc(pname(swapMine))} 도시와 바꾸기` : q.card === "free-build" ? `${E.step("levels")[E.up(S.own[choice].lv)]} · 통행료 ${M(G.due(S, choice))} → <b>${M(up(choice))}</b>` : q.card === "peak-season" ? `통행료 ${M(G.due(S, choice))} → <b>${M(G.due(S, choice) * (1 - CM.chance.get(q.card).fx.off))}</b>` : ""), `${q.pick === "pair" ? again : ""}<button class="bt bt--go" data-m="target">${flea ? "바꾸기" : q.card === "forced-takeover" ? `${M(G.due(S, choice))}에 가져오기` : q.card === "free-build" ? "공짜로 짓기" : `${esc(title)} 쓰기`}</button>`);
  }
  const gapText = (d) => (d > 0 ? `차액 <b>${M(d)}</b> 내기` : d < 0 ? `차액 <b>${M(-d)}</b> 받기` : "차액 없이 바꾸기");
  // 칸 고르는 창: 처음에는 물음 한 줄, 칸을 가리키면 그 칸의 이름 · 주인 · 금액. 마우스는 가리키면 바로 보이고 누르면 결정, 손가락은 한 번 눌러 고르고 한 번 더(또는 단추) 눌러 결정
  const asking = (small, big, sub = "") => `<small class="pk__k">${CM.maps.say(small)}</small><b class="pk__q">${CM.maps.say(big)}</b>${sub ? `<small class="pk__k">${sub}</small>` : ""}`;
  const ABOUT = { start: "월급을 받는 곳", chance: "찬스카드 한 장", casino: "판돈을 고르고 도전", tax: "세금을 내는 곳", resort: "발이 묶이는 곳", library: "책을 읽으면 능력치가 올라요", gym: "빨리 눌러 역기 들기", bus: "다음 차례에 어디든", market: "통발 놓기 · 갈매기 보내기", play: "이기면 구슬 하나", claw: "인형 무더기에서 하나 뽑기", capsule: "손잡이를 돌려 캡슐 뽑기", flea: "상대와 가게 맞바꾸기", olympics: "내 도시에 올림픽 열기", airport: "다음 여행을 떠나는 곳" };
  function spot(i, line) {
    const id = G.idOf(i), p = P.get(id), o = S.own[i], w = o && S.players[o.o], ours = w && w.team === S.players[S.turn].team, buy = P.buyable(id), sale = !o && buy, n = buy ? (o ? G.due(S, i) : G.price(i)) : 0, tag = p.type === "city" && [o && G.monopoly(S, i) && "독점", G.isHot(S, i) && (D.map ? CM.maps.info(D.map).hot : "인기 여행지")].filter(Boolean).join(" · ");
    return `<div class="pk" style="--g:${p.group ? P.GROUPS[p.group].color : "#d9b15a"}"><img src="${A.mini(id).src}" alt=""><div><b>${esc(p.name)}</b>${buy ? `<span${w ? ` style="--c:${color(o.o)}"` : ""} class="pk__o${w ? " is-own" : ""}">${w ? `${o.o === (mine() ? S.turn : net.mine) ? "내 땅" : esc(w.name)}${p.type === "city" ? " · " + E.step("levels")[o.lv] : ""}` : "주인 없음"}</span>` : ""}${line ? `<span class="pk__v">${line}</span>` : buy ? `<span class="pk__v${w && !ours ? " is-pay" : ""}">${sale ? "땅값" : "통행료"} <b>${M(n)}</b>${tag ? `<i>${tag}</i>` : ""}</span>` : `<span class="pk__v">${ABOUT[p.type] || ""}</span>`}</div></div>`;
  }
  const wage = () => { const w = G.salaryOf(S, S.turn, G.lapOf(S, S.turn) + 1); return w.base + w.extra; }; // 이번에 START 를 지나면 받을 월급
  const aimAt = (i) => { if (choice === i || running || !mine()) return; choice = i; LV.tell("c" + i + (swapMine != null ? "." + swapMine : "")); snd("tick", .18); return S.pend.k === "target" || S.pend.k === "flea" ? aim() : place(); };
  function place() { // 비행기 행선지 · 올림픽 개최지 · START 에서 올릴 도시
    if (S.pend.k === "develop") return grow(); if (S.pend.k === "fish") return lay(); if (S.pend.k === "robot") return robot(); if (S.pend.k === "tales") return tale();
    const q = S.pend, fly = q.k === "fly", here = S.players[S.turn].pos, no = fly && q.stay ? `<button class="bt" data-m="pass">안 탈래요</button>` : q.skip ? `<button class="bt" data-m="pass">이번엔 안 열기</button>` : ""; const cost = (i) => (q.per ? q.per * ((i - here + G.N) % G.N) : q.fee), rich = S.players[S.turn].cash; scene.pick(fly ? G.TILES.map((t) => t.i).filter((i) => i !== here && cost(i) <= rich) : q.tiles, { sel: choice == null ? [] : [choice], from: fly ? here : null, jet: fly && !q.per, stop: fly && q.per ? (i) => M(cost(i)) : null, aim: aimAt });
    if (choice == null) return ask(q.bolt ? asking(`${SL.name("scooter")} 캡슐`, "어디로 갈까요?", "원하는 칸 어디든") : fly ? asking("가덕도 신공항", "어디로 떠날까요?", q.per ? `한 칸에 ${M(q.per)}` : q.fee ? `항공권 ${M(q.fee)}` : "") : asking("올림픽", "어느 도시에서 열까요?", S.opt.team && E.team.host ? "팀원 도시도 돼요" : ""), no);
    if (fly) return ask(spot(choice) + (choice < here ? `<small class="pk__s">${choice ? CM.maps.say("START 경유") : CM.maps.say("START 도착")} · 월급 <b>+${M(wage())}</b></small>` : ""), `${no}<button class="bt bt--go" data-m="fly">${q.fee ? `${M(cost(choice))} 내고 출발` : "출발"}</button>`);
    const n = clone(S); n.oly = [{ t: choice, until: 0 }]; ask(spot(choice, `통행료 ${M(G.toll(S, choice))} → <b>${M(G.toll(n, choice))}</b>`), `${no}<button class="bt bt--go" data-m="olympics">여기서 열기</button>`);
  }
  // 통발 놓을 칸. 온라인의 상대에게는 고르는 칸을 보내지 않음(몰래 놓는 것이라)
  function lay() {
    const q = S.pend, no = `<button class="bt" data-fish="back">다시 고르기</button>`; const max = Math.min(E.fish.traps || 1, q.tiles.length), left = max - nets.length; scene.pick(q.tiles, { sel: nets });
    const chips = nets.length ? `<small>${nets.map((i) => `<button class="chip" data-net="${i}">${esc(pname(i))} ×</button>`).join("")}</small>` : "";
    ask(asking(`통발 ${nets.length} / ${max}`, left ? (nets.length ? `${left}개 더 숨겨요` : "어디에 숨길까요?") : "여기에 놓을까요?", nets.length ? "" : `상대가 멈출 때마다 ${M(G.items.trapFee(S))}`) + chips, `${no}<button class="bt bt--go" data-m="trap" ${left ? "disabled" : ""}>통발 놓기</button>`);
  }
  function grow() {
    const q = S.pend, no = `<button class="bt" data-m="pass">그대로 두기</button>`; scene.pick(q.tiles, { sel: choice == null ? [] : [choice], aim: aimAt });
    if (choice == null) return ask(asking(CM.maps.say("START 도착"), "어느 도시를 올릴까요?", `${S.opt.team && E.team.share ? "우리 팀 도시 " : ""}한 곳을 ${q.list[0].free ? "공짜로 " : ""}한 단계 개발해요`), no);
    const x = q.list.find((a) => a.t === choice), n = clone(S); n.own[choice].lv = x.lv;
    ask(spot(choice, `${E.step("levels")[x.lv]} · 통행료 ${M(G.due(S, choice))} → <b>${M(G.due(n, choice))}</b>`), `${no}<button class="bt bt--go" data-m="develop">${x.free ? "공짜로" : M(x.cost) + "에"} 짓기</button>`);
  }
  function robot() { // 로봇코딩부 만렙: 공사할 가게
    const q = S.pend, no = `<button class="bt" data-m="pass">이번엔 안 할래요</button>`; scene.pick(q.tiles, { sel: choice == null ? [] : [choice], aim: aimAt });
    if (choice == null) return ask(asking("로봇 공사", "어느 가게를 올릴까요?", "공짜예요. 그 가게나 용원초에 도착하면 바로 완성돼요"), no);
    const to = E.up(S.own[choice].lv); ask(spot(choice, `${E.clubs.dig[to]}라운드 뒤 <b>${E.step("levels")[to]}</b>`), `${no}<button class="bt bt--go" data-m="robot">공사 시작</button>`);
  }
  function tale() { // 심야괴담회 · 사자보이즈: 들어갈 괴담
    const q = S.pend, here = S.players[S.turn].pos, no = q.ride ? "" : `<button class="bt" data-tales>다시 고르기</button>`; scene.pick(q.tiles.filter((i) => i !== here), { sel: choice == null ? [] : [choice], from: here, aim: aimAt });
    if (choice == null) return ask(asking(q.ride ? "사자보이즈" : "심야괴담회", "어느 괴담으로 들어갈까요?", "땅이나 SCP 한 곳"), no);
    ask(spot(choice) + (choice < here ? `<small class="pk__s">자정 경유 · 월급 <b>+${M(wage())}</b></small>` : ""), `${no}<button class="bt bt--go" data-m="tales">들어가기</button>`);
  }
  function ask(t, btn) { bar.classList.toggle("is-up", !!(S.pend && S.pend.per && choice != null && scene.tileXY(choice)[1] > innerHeight * .68)); bar.innerHTML = `<span>${t}</span>${btn ? `<div class="two">${btn}</div>` : ""}`; bar.hidden = false; tick(); }
  function debt() { // 팔 땅 고르기
    const q = S.pend, all = G.tilesOf(S, S.turn), have = S.players[S.turn].cash + [...sold].reduce((a, i) => a + G.sellValue(S, i), 0), left = q.amt - have; scene.pick(all, { sel: [...sold] });
    ask(`${left > 0 ? asking(`낼 돈 ${M(q.amt)}`, `${M(left)} 더 필요해요`, sold.size ? "" : "팔 땅을 골라 주세요") : asking(`낼 돈 ${M(q.amt)}`, "이제 낼 수 있어요", `내고 나면 ${M(-left)} 남아요`)}${sold.size ? `<small>${[...sold].map((i) => `<button class="chip" data-un="${i}">${esc(pname(i))} ${M(G.sellValue(S, i))} ×</button>`).join("")}</small>` : ""}`, `${TU.debt(S)}<button class="bt" data-auto>알아서 고르기</button><button class="bt bt--go" data-m="debt" ${left > 0 ? "disabled" : ""}>팔고 내기</button>`);
  }
  function onTile(i, can) {
    if (home.hidden === false || !D) return;
    if (can && S.pend && mine() && !running) {
      const k = S.pend.k; snd("tap", .4);
      if (k === "fish") { if (nets.includes(i)) nets = nets.filter((x) => x !== i); else if (nets.length < Math.min(E.fish.traps || 1, S.pend.tiles.length)) nets.push(i); return lay(); }
      if (k === "debt") { sold.has(i) ? sold.delete(i) : sold.add(i); tellSold(); return debt(); }
      if ((k === "target" || k === "flea") && S.pend.pick === "pair" && swapMine == null) { swapMine = i; choice = null; LV.tell("m" + i); return aim(); }
      if (choice !== i && !(k === "target" && S.pend.pick === "group" && choice != null && region(choice).includes(i))) return aimAt(i);
      return act({ fly: { k: "fly", t: choice }, olympics: { k: "olympics", t: choice }, develop: { k: "develop", t: choice }, robot: { k: "robot", t: choice }, tales: { k: "tales", t: choice }, target: { k: "target", t: choice, mine: swapMine }, flea: { k: "flea", t: choice, mine: swapMine } }[k]);
    }
    if (running || !layer.hidden) return; open(C.deed(D, i, "info", null, net && net.mine != null && net.mine >= 0 ? net.mine : D.turn), "is-deed is-info");
  }
  // 현황판을 누르면 그 사람의 부동산. 상대 차례 · 연출 중에도, 창이 떠 있어도(창 뒤의 현황판 자리를 누르면) 바로 열림
  const canPeek = () => D && home.hidden && !hud.hidden && (layer.hidden || !/is-(end|mc|card)/.test(layer.className));
  const peek = (el) => { const p = el && el.closest(".hp"); if (!p || !canPeek()) return false; if (el.closest(".tk")) return CM.talk.toggle(); /* 내 얼굴 = 말풍선, 나머지 = 가진 땅 */ snd("card", .35); H.spot(D, +p.dataset.k, scene); return true; };
  plates.addEventListener("click", (ev) => { if (!ev.target.closest(".vc")) peek(ev.target); });
  layer.addEventListener("click", (ev) => { if (ev.target === layer && document.elementsFromPoint(ev.clientX, ev.clientY).some(peek)) ev.stopPropagation(); });
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("button"); if (layer.classList.contains("is-out") && layer.contains(ev.target)) return; /* 닫히는 모습만 남은 창 */ if (ev.target === layer && layer.classList.contains("is-info")) { const o = setting(); shut(); return o ? decide() : undefined; } if (!b) return;
    if ("x" in b.dataset) { shut(); return decide(); } if ("tales" in b.dataset) { snd("tap", .4); choice = null; return decide(); }
    if (b.dataset.net) { nets = nets.filter((x) => x !== +b.dataset.net); snd("tap", .4); return lay(); }
    if (b.dataset.un) { sold.delete(+b.dataset.un); tellSold(); return debt(); } if ("auto" in b.dataset) { sold = new Set(G.fallback(S).tiles); tellSold(); return debt(); }
    if ("board" in b.dataset) { folded = S.rev; MC.drop(); shut(); return decide(); }
    if (b.dataset.crew) { if (layer.hidden && !running && D) open(X.info(D, +b.dataset.crew), "is-info"); return; } if (b.dataset.odd) return act({ k: "casino", pick: +b.dataset.odd, bet: S.pend && !S.pend.step ? MC.bet : undefined }); /* 0 홀 · 1 짝 */
    if (b.dataset.fish) { const w = b.dataset.fish, q = S.pend; snd("tap", .4); choice = null; bar.hidden = true; scene.pick(null); if (w === "back") return open(SL.market(S), "is-odd"); if (w === "trap") { nets = []; shut(); ST.free(); return lay(); } if (q.who.length === 1) return act({ k: "fish", how: "gull", to: q.who[0] }); return open(SL.gullTo(S, q), "is-odd"); }
    if (b.dataset.gull) return act({ k: "fish", how: "gull", to: +b.dataset.gull }); if (b.dataset.dodge) { const by = +b.dataset.dodge; if (by) return act({ k: "toll", slip: by }); snd("tap", .4); return b.dataset.back ? decide() : open(SL.dodge(S, S.pend), "is-odd"); } if (b.dataset.twice) return act({ k: "twice", pick: +b.dataset.twice }); if (b.dataset.cap) return act({ k: "capsule", pick: +b.dataset.cap });
    if (b.dataset.shelf) return TW.pick(b).then((ok) => { if (ok) act({ k: "shelf", pick: +b.dataset.shelf }); });
    if (b.dataset.policy) { const on = canBag() && S.turn === +b.dataset.policy; snd(on ? "tap" : "card", .4); return on ? open(TW.policy(S, S.turn, true), "is-odd") : H.show(TW.policy(D, +b.dataset.policy, false)); }
    if (b.dataset.agenda) return act({ k: S.pend && S.pend.k === "agenda" ? "agenda" : "policy", id: b.dataset.agenda });
    if (b.dataset.trick) return act({ k: "trick", id: b.dataset.trick }); if ("offer" in b.dataset) return act({ k: "offer", yes: b.dataset.offer ? 1 : 0 });
    if (b.dataset.item) { if (S && mine() && S.phase === "roll" && !running) { snd("tap", .4); open(SL.use(S, S.turn, b.dataset.item), "is-odd"); const x = $(":is(.us, .cpi) [data-x]", layer); if (x && G.items.canTrick(S, S.turn).length) { const w = document.createElement("div"); w.className = "two"; x.replaceWith(w); w.append(x); x.insertAdjacentHTML("beforebegin", `<button class="bt" data-trick="${b.dataset.item}">바꿔치기</button>`); } } else if (S && !layer.contains(b)) { snd("card", .35); H.capsule(b.dataset.item); }; return; } if (b.dataset.use) { const c = b.closest("[data-id]"), m = SL.make(c.dataset.id, +b.dataset.use); return act("now" in c.dataset ? { ...m, k: "usenow" } : m); } if ("keep" in b.dataset) return act({ k: "usenow", skip: 1 });
    if (b.dataset.victim) return act({ k: "target", t: +b.dataset.victim });
    const m = b.dataset.m; if (!m || BUY.held || b.closest(".is-busy")) return; const lv = layer.querySelector("input:checked");
    if ((m === "buy" || m === "build") && P.get(G.idOf(S.pend.t)).type === "city") { if (!lv) return toast("단계를 골라 주세요."); return act({ k: m, lv: +lv.value }); }
    const T = { throw: { k: "throw" }, lift: { k: "lift" }, odd: { k: "parity", pick: 0 }, even: { k: "parity", pick: 1 }, omen0: { k: "omen", pick: 0 }, omen1: { k: "omen", pick: 1 }, pass: { k: "pass" }, invite: { k: "invite" }, buy: { k: "buy", lv: 0 }, acquire: { k: "acquire" }, toll: { k: "toll" }, tollCard: { k: "toll", card: true }, tollUmb: { k: "toll", umb: true }, trap: { k: "fish", how: "trap", tiles: nets.slice() }, acquireCard: { k: "acquire", card: true }, restRoll: { k: "resort", how: "roll" }, restPay: { k: "resort", how: "pay" }, restCard: { k: "resort", how: "ticket" }, fly: { k: "fly", t: choice }, olympics: { k: "olympics", t: choice }, develop: { k: "develop", t: choice }, robot: { k: "robot", t: choice }, tales: { k: "tales", t: choice }, debt: { k: "debt", tiles: [...sold] }, target: { k: S.pend && S.pend.k === "flea" ? "flea" : "target", t: choice, mine: swapMine }, guardYes: { k: "guard", use: true }, guardNo: { k: "guard", use: false }, keep: { k: "keep", swap: false }, swap: { k: "keep", swap: true }, helpAid: { k: "helpAid", lv: lv ? +lv.value : S.pend && S.pend.k === "debt" ? undefined : 0 }, helpGuard: { k: "helpGuard" }, aidYes: { k: "aid", ok: true }, aidNo: { k: "aid", ok: false }, coverYes: { k: "cover", use: true }, coverNo: { k: "cover", use: false } };
    if (m === "unpick") { choice = swapMine = null; LV.tell("n"); scene.focus(null); return aim(); } act(T[m]);
  });
  addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !/INPUT|BUTTON/.test(document.activeElement.tagName)) { const b = $(".bt--go:not(:disabled)", layer); if (b) { e.preventDefault(); b.click(); } } if (e.key === "Escape" && layer.classList.contains("is-info")) { shut(); decide(); } });
  const tick = () => { if (D && net && D.limit) roundText(net.now()); if (!S || !S.due || !net) return; const n = Math.ceil((S.due - net.now()) / 1000), box = !layer.hidden ? $("article", layer) : bar.hidden ? mid : bar; if (!box || (box !== mid && layer.matches(".is-info:not([hidden])"))) return; let c = $(".clk", box); if (!c) { c = document.createElement("span"); c.className = "clk"; box.append(c); } /* 자리를 따로 두지 않은 창에도 */ c.textContent = n <= 20 && n >= 0 ? n + "초" : ""; c.classList.toggle("is-last", n <= 10); }; setInterval(tick, 500);

  /* ---------- 끝 ---------- */
  // 처음 끝났을 때는 구름을 지나 승리 화면으로. 다시 열 때(설정을 닫음 · 새로 들어옴)는 바로
  function ending() {
    if (closing) return; if (finale === S.id) return result(false); finale = S.id; closing = true; const g = gen; ST.through(() => { if (g === gen && S) result(true); }, "up").catch((e) => { console.error("결과 화면", e); if (g === gen && S) giveUp(e); }).then(() => { closing = false; });
  }
  function result(first) {
    const w = S.win, self = meSeat(), r = S.players.map((p, k) => k).sort((a, b) => (w.seats.includes(b) - w.seats.includes(a)) || w.worth[b] - w.worth[a]), won = net.mine == null ? w.seats.some((k) => S.players[k].kind !== "com") : w.seats.includes(net.mine); if (first) { CM.sound.finish(won, w.teams.length > 1); snd(won ? "win" : "lose", .6); }
    const fete = Array.from({ length: 36 }, (_, i) => `<i class="fete" style="--x:${(i * 61) % 100};--d:${((i * 37) % 32) / 10};--k:${["#ffd54a", "#ff6b5e", "#5fc7ff", "#8be07a", "#fff"][i % 5]}"></i>`).join("");
    const who = S.opt.team && w.teams.length === 1 ? TU.name(w.team) + " TEAM" : esc(w.seats.map((k) => S.players[k].name).join(" · "));
    open(`${fete}<article class="end"><header class="end__h"><h2>${A.word("win", "승리!") || "승리!"}</h2><p><b>${who}</b><span>${w.teams.length > 1 ? "공동 " : ""}${esc(V.RULES[w.why].name)}</span></p></header><div class="end__b">${TU.totals(S, w)}<div class="end__r">${r.map((k, n) => `<div class="${w.seats.includes(k) ? "is-win" : ""}" style="--c:${color(k)}"><em>${n + 1}</em><i>${A.face(k, S.players[k].char)}</i><b>${k === self ? `<u class="end__me">나</u>` : ""}${esc(S.players[k].name)}${S.opt.team ? TU.badge(S.players[k].team) : ""}${U.style(S, S.styles || (room && room.styles), k)}</b><span>${S.players[k].alive ? M(w.worth[k]) : "파산"}</span></div>`).join("")}</div><div class="two"><button class="bt" id="goHome">첫 화면으로</button><button class="bt bt--go" id="goAgain">${won ? "한 판 더" : "다시 붙기!"}</button></div></div></article>`, "is-end");
    $("#goHome").onclick = exit; if ($("#goAgain")) $("#goAgain").onclick = async () => { if (room) { try { await net.ask({ op: "again" }); } catch (e) { toast(e.message); } } else startLocal(last); };
  }
  async function exit() { ST.load.drop(); H.close(); CM.talk.clear(); ST.free(); MC.drop(); LV.start(null); L.live(null, null); CM.voice.stop(); sigOn = false; TU.stop(); gen++; CM.sound.state(null); running = entering = false; const n = net, board = !hud.hidden; net = null; room = null; S = D = null; const out = () => { shut(); clearUI(); hud.hidden = true; document.body.classList.remove("is-play"); menu(); }; if (board) await ST.through(out, "up").catch((e) => { console.error("나가기", e); menu(); }); else out(); if (n) await n.leave(); }

  /* ---------- 설정 ---------- */
  const setPref = (k, v) => { pref[k] = v; keepPref(); scene.speed(rate()); };
  $("#gear").onclick = () => {
    const live = S && S.phase !== "end";
    if (!hud.hidden) { const o = { pref, choose: setPref, live, room: !!room, code: room && room.code, log: logs.map(([a, b]) => [a == null ? "#8aa0b8" : color(a), b]) }; open(CM.menu.html(o), "is-info is-side"); CM.menu.bind(layer, o); } // 게임 중: 옆에서 나오는 메뉴(js/menu.js)
    else { // 첫 화면: 가운데 창
      open(`<article class="set"><h2>설정</h2>${room ? `<p class="set__c">방 번호 <b>${room.code}</b></p>` : ""}<div class="opt"><span>소리</span><button class="tg" id="oSnd" aria-pressed="${CM.sound.on}" aria-label="소리 켜고 끄기"></button></div>${CM.soundUI.rows()}<div class="opt"><span>연출</span>${seg("cine", [["all", "모두"], ["short", "짧게"], ["off", "끄기"]], pref.cine)}</div><div class="opt"><span>빠르기</span>${seg("speed", [[1, "보통"], [1.6, "빠르게"]], pref.speed)}</div><div class="opt"><span>화면 따라가기</span>${seg("cam", [["all", "모두"], ["mine", "내 차례만"], ["off", "끄기"]], pref.cam)}</div>${CM.voice.setting()}<div class="two">${live && room ? `<button class="bt" id="oStop">그만두자고 묻기</button>` : ""}${live ? `<button class="bt bt--no" id="oOut">${room ? "기권하고 나가기" : "이 판 끝내기"}</button>` : ""}<button class="bt bt--go" data-x>닫기</button></div></article>`, "is-info");
      $("#oSnd").onclick = (e) => { e.target.setAttribute("aria-pressed", CM.sound.toggle()); }; CM.soundUI.bind(layer);
    }
    if ($("#oStop")) $("#oStop").onclick = () => { shut(); decide(); send({ op: "stop", yes: true }); };
    if (live) twice($("#oOut"), "한 번 더 누르면 나가요", () => { if (!room) localStorage.removeItem("cm.local"); exit(); });
  };
  const seg = (k, a, v) => `<div class="sg" data-seg="${k}">${a.map(([x, t]) => `<button data-v="${x}" aria-pressed="${String(x) === String(v)}">${t}</button>`).join("")}</div>`;
  function twice(b, t, f) { let on = 0; const w = b.querySelector("span") || b, o = w.textContent, set = (x) => { on = x; w.textContent = x ? t : o; b.classList.toggle("is-sure", !!x); }; b.onclick = () => { if (on) return f(); set(1); setTimeout(() => set(0), 2600); }; }
  layer.addEventListener("click", (e) => { const b = e.target.closest("[data-seg] button"); if (!b) return; const k = b.parentNode.dataset.seg; setPref(k, k === "speed" ? +b.dataset.v : b.dataset.v); b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); });

  /* ---------- 첫 화면 ---------- */
  let last = JSON.parse(localStorage.getItem("cm.setup") || "null") || { names: ["여행자 1", "여행자 2", "여행자 3", "여행자 4"], n: 2, team: false }; last.mode = last.mode in E.modes ? last.mode : E.mode; last.map = CM.maps.pick(last.map); last.kinds = last.kinds || ["human", "human", "human", "human"]; last.chars = last.chars || [null, null, null, null];
  const logo = A.logo();
  const show = (h, cls = "") => { home.hidden = false; home.className = cls; home.innerHTML = h; };
  const tap = (id, f) => { const e = $("#" + id); if (e) e.onclick = f; };
  const night = (m) => { if (m === "horror") CM.maps.use(m); else if (CM.maps.now === "horror") CM.maps.use("world"); }; // 공포맵을 고르면 준비 화면부터 공포맵의 옷(js/hz-show.js), 첫 화면으로 나오면 원래대로
  const nick = (v, m = last.map) => v.replace(/^(여행자|목격자) (?=\d$)/, m === "horror" ? "목격자 " : "여행자 "); // 적지 않은 이름
  function menu() { night();
    document.body.classList.remove("is-invite"); DR.shut();    const on = CM.config.online, sv = CM.net.saved(), r = on && CM.net.lastRoom(), env = CM.config.env;
    const back = inv && !(r && r.code === inv.code); // 초대 링크로 왔는데 아직 못 들어간 방
    show(`<section class="hm"><p class="hm__k">WORLD TOUR BOARD GAME</p>${logo}<nav><div id="mOpen"></div>${back ? `<button class="bt bt--go" id="mInv">초대받은 방 들어가기</button>` : ""}${r ? `<button class="bt bt--go" id="mBack">하던 방으로 돌아가기<small>방 번호 ${r.code}</small></button>` : ""}${sv ? `<button class="bt ${r || back ? "" : "bt--go"}" id="mResume">이어서 하기<small>${sv.round}라운드 · ${sv.players.map((p) => esc(p.name)).join(", ")}</small></button>` : ""}<button class="bt ${sv || r || back ? "" : "bt--go"}" id="mPlay">PLAY GAME</button><div class="two"><button class="bt" id="mLog">경기 기록</button><button class="bt" id="mSet">설정</button></div></nav>${env ? `<p class="hm__p">${esc(env)} · ${esc(CM.config.build || "")}</p>` : ""}<div class="hm__f"><button class="hm__b" id="mHow">게임 방법</button><button class="hm__b" id="mNews">업데이트 소식</button>${env || CM.net.guest() ? "" : `<a class="hm__b" href="../../index.html#playroom">놀이 공간으로</a>`}</div></section>`);
    tap("mResume", () => { gen++; room = null; net = CM.net.local({ resume: true, onState }); }); tap("mBack", () => go(r.code, r.name, r.key)); tap("mInv", () => who(inv.code, inv.key)); tap("mPlay", on ? play : () => mapOf(setup, menu)); tap("mLog", () => CM.records.open({ show, home, back: menu, get: CM.net.records })); tap("mSet", () => $("#gear").click()); tap("mNews", () => CM.news.show(open, true)); tap("mHow", () => CM.guide.show(open)); rooms(); CM.news.show(open); // 업데이트한 뒤 처음이면 못 본 소식
  }
  // 상대가 만든 방: 첫 화면 · 방 고르기 화면에 저절로 뜨고, 누르면 방 번호 · 별명 없이 바로 들어감(사용자 「방 만들면 뜨게해줘. 클릭하면 바로할수있게」 2026-12-28)
  let rang = "", inv = null; // inv 초대 링크로 받은 방 { code, key }
  function rooms() {
    const box = $("#mOpen"); if (!box || CM.net.guest()) return; const skip = $("#mBack") && CM.net.lastRoom();
    CM.net.watch((a) => {
      const el = $("#mOpen"); if (!el) return; const list = a.filter((x) => !skip || x.code !== skip.code).slice(0, 2), key = list.map((x) => x.code).join();
      el.innerHTML = list.map((x) => `<button class="bt bt--go hm__r" data-room="${esc(x.code)}"><b>${esc(x.n)} 님의 방</b><small>${x.c}명 대기 중 · 눌러서 들어가기</small></button>`).join(""); 
      const nav = el.parentNode; nav.parentNode.classList.toggle("has-top", !!key); if (key) nav.querySelectorAll(".bt--go:not(.hm__r)").forEach((b) => { b.classList.remove("bt--go"); b.dataset.go = 1; }); else nav.querySelectorAll("[data-go]").forEach((b) => b.classList.add("bt--go")); // 금색은 지금 누를 단추 하나
      el.querySelectorAll("[data-room]").forEach((b) => { b.onclick = () => go(b.dataset.room, localStorage.getItem("cm.name") || ""); }); if (key && key !== rang) snd("good", .5); rang = key;
    }).catch((e) => { const el = $("#mOpen"); if (!el || e.code !== "login") return; el.closest(".hm").classList.add("has-top"); el.innerHTML = `<a class="hm__l" href="../../index.html#playroom">로그인하면 상대가 만든 방이 보여요</a>`; });
  }
  function play() { // 어떻게 함께할지(초대로 온 손님은 방을 만들지 않으므로 온라인 단추가 없음)
    night(); const g = CM.net.guest(); show(`<section class="hm">${logo}<nav><div id="mOpen"></div>${g ? "" : `<button class="bt bt--go" id="mMake">방 만들기</button><button class="bt" id="mJoin">방 번호로 들어가기</button>`}<button class="bt ${g ? "bt--go" : ""}" id="mSolo">컴퓨터와 하기</button><div class="two"><button class="bt" id="mHome">뒤로</button><button class="bt" id="mLocal">한 기기로 하기</button></div></nav></section>`);
    tap("mMake", make); tap("mJoin", () => who("")); tap("mSolo", () => local(true)); tap("mLocal", () => local(false)); tap("mHome", menu); rooms();
  }
  const mapOf = (next, back) => L.maps({ show, sel: last.map, back, done: (m) => { last.map = m; next(); } }), make = () => mapOf(() => who(null), play); // 어떻게 하든 맵부터 따로 한 화면에서 고름(js/lobby.js 의 maps)
  const field = (k) => (A.team(last.team && last.n === 4), `<label class="nm" style="--c:${color(k)}"><i>${A.face(k)}</i><input maxlength="10" value="${esc(nick(last.names[k]))}" data-n="${k}" aria-label="${A.SEATS[k].name} 이름" ${last.kinds[k] === "human" ? "" : "hidden"}>${last.kinds[k] === "human" ? "" : `<b>컴퓨터 ${k + 1}</b>`}${k ? `<button class="kd${last.kinds[k] === "human" ? "" : " is-com"}" type="button" data-kind="${k}">${U.levelName(last.kinds[k])}</button>` : ""}${last.team && last.n === 4 ? TU.badge(k % 2) : ""}</label>`);
  const rules = (o) => `<div class="opt"><span>시간</span>${seg("mode", Object.entries(U.MODES), o.mode)}${o.map === "yongwon" ? `<small class="opt__m">구슬 ${V.goal({ opt: o, n: o.n })}개 모으면 승리</small>` : ""}</div>`;
  function local(solo) { // 컴퓨터와(나머지 자리는 모두 컴퓨터) · 한 기기로(두 번째 자리는 사람부터, 나머지는 하던 대로)
    last.solo = solo; last.kinds = last.kinds.map((x, k) => (!k ? "human" : solo ? (x === "human" ? "normal" : x) : k === 1 ? "human" : x)); mapOf(setup, CM.config.online ? play : menu);
  }
  function setup() {
    const o = last; night(o.map); show(`<section class="st"><h2>${o.solo ? "컴퓨터와 하기" : "누가 함께하나요?"} · ${CM.maps.info(o.map).name}</h2><div class="opt"><span>인원</span>${seg("n", [[2, "2명"], [3, "3명"], [4, "4명"]], o.n)}</div><div class="nms">${Array.from({ length: o.n }, (_, k) => field(k)).join("")}</div>${rules(o)}${o.n === 4 ? `<div class="opt"><span>편</span>${seg("team", [["0", "개인전"], ["1", "2:2 팀전"]], o.team ? "1" : "0")}</div>` : ""}<div class="two"><button class="bt" id="sBack">뒤로</button><button class="bt bt--go" id="sGo">여행 시작</button></div></section>`);
    const read = () => home.querySelectorAll("[data-n]").forEach((e) => { last.names[+e.dataset.n] = nick(e.value.trim() || "여행자 " + (+e.dataset.n + 1)); });
    home.querySelectorAll("[data-seg] button").forEach((b) => { b.onclick = () => { read(); const k = b.parentNode.dataset.seg; last[k] = k === "team" ? b.dataset.v === "1" : k === "mode" ? b.dataset.v : +b.dataset.v; setup(); }; });
    home.querySelectorAll("[data-kind]").forEach((b) => { b.onclick = (e) => { e.preventDefault(); read(); const k = +b.dataset.kind; do last.kinds[k] = U.next(last.kinds[k]); while (last.solo && last.kinds[k] === "human"); setup(); }; });
    $("#sBack").onclick = () => mapOf(setup, CM.config.online ? play : menu); $("#sGo").onclick = () => { read(); crew(0, []); };
  }
  function crew(k, by) { // 사람마다 차례로 캐릭터 고르기(컴퓨터는 아직 안 나온 캐릭터 가운데 무작위)
    const o = last; while (k < o.n && o.kinds[k] !== "human") k++; if (k >= o.n) return startLocal(o);
    CM.maps.use(o.map); X.picker(show, { who: nick(o.names[k]), color: color(k), sel: o.chars[k], by }, (id) => { o.chars[k] = id; crew(k + 1, by.concat([[id, color(k), o.names[k]]])); }, () => { const p = by.length ? o.names.findIndex((n, i) => i < k && o.kinds[i] === "human" && color(i) === by[by.length - 1][1]) : -1; if (p < 0) setup(); else crew(p, by.slice(0, -1)); });
  }
  async function startLocal(o) {
    localStorage.setItem("cm.setup", JSON.stringify(o)); const ch = CH.fill(o.chars.slice(0, o.n).map((c, k) => (o.kinds[k] === "human" ? c : null)), Math.random), team = o.n === 4 && o.team;
    const players = o.names.slice(0, o.n).map((v) => nick(v)).map((name, k) => Object.assign({ char: ch[k] }, o.kinds[k] === "human" ? { name } : { name: "컴퓨터 " + (k + 1), kind: "com", level: o.kinds[k] })), luck = players.map((p, k) => o.kinds[k] === "human" && !CH.has(o.chars[k])), picks = await DR.local(players.map((p, k) => (luck[k] ? Object.assign({}, p, { char: null }) : p)), team); if (!picks) return;
    dealt.clear(); luck.forEach((v, k) => { if (v) dealt.add(k); }); gen++; running = entering = false; S = null; room = null; net = CM.net.local({ players, team, picks, mode: o.mode, map: o.map, onState });
  }

  /* ---------- 온라인 ---------- */
  function who(code, key) { // key 가 있으면 초대 링크: 별명만 적음
    const invited = !!key; document.body.classList.toggle("is-invite", invited);
    show(`<section class="st"><h2>${invited ? "초대받은 방" : code == null ? "방 만들기" : "방 들어가기"}</h2>${code == null || invited ? "" : `<label class="cd"><input id="oCode" inputmode="numeric" maxlength="6" placeholder="방 번호 6자리" value="${esc(code)}"></label>`}<label class="nm" style="--c:${color(0)}"><input id="oName" maxlength="10" placeholder="별명" value="${esc(localStorage.getItem("cm.name") || "")}"></label><div class="two"><button class="bt" id="sBack">뒤로</button><button class="bt bt--go" id="sGo">${code == null ? "만들기" : "들어가기"}</button></div></section>`);
    $("#sBack").onclick = invited ? menu : code == null ? make : play; if (invited) $("#oName").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) $("#sGo").click(); }; $("#sGo").onclick = () => { const n = $("#oName").value.trim(), c = invited ? code : $("#oCode") && $("#oCode").value.trim(); if (!n) return toast("별명을 적어 주세요."); if ($("#oCode") && !/^\d{6}$/.test(c)) return toast("방 번호 6자리를 적어 주세요."); localStorage.setItem("cm.name", n); go(c, n, key); };
  }
  function login() { // 사이트 로그인이 없거나 오래됨 → 놀이 공간(로그인 화면)에 다녀옴
    show(`<section class="hm">${logo}<nav><p class="hm__n">온라인은 사이트에 로그인한 뒤에 할 수 있어요.</p><a class="bt bt--go" href="../../index.html#playroom">로그인하러 가기</a><button class="bt" id="mHome">뒤로</button></nav></section>`);
    tap("mHome", play);
  }
  let sigOn = false; // 온라인 팀전이면 빠른 신호 단추
  let picking = false; // 캐릭터를 고르는 동안 다른 사람이 들어와도 화면을 바꾸지 않음
  async function go(code, nm, key) {
    picking = false; document.body.classList.remove("is-invite");
    show(ST.boot("방에 연결하는 중")); gen++; running = entering = false; S = D = null;
    try { net = await CM.net.online({ code, key, name: nm, opt: { mode: last.mode, map: last.map }, onWait: (c, cancel) => L.wait({ show, home }, c, cancel), onRoom, onState, onSignal: (k, id) => { if (TU.bubble(k, id)) snd("signal", .55); }, onTalk: (k, id) => CM.talk.show(k, id), onShow: (k, x) => { const m = /^w(\d+)$/.exec(x.v); if (!m) return LV.got(k, x); if (S && x.r === S.rev && room && room.load) { at[k] = Math.max(at[k] || 0, Math.min(99, +m[1])); } }, onLost: lost, onLink: (v) => { if (linked && !v) toast("연결이 끊겨 다시 잇는 중이에요."); linked = v; document.body.classList.toggle("is-off", !v); } }); if (room) onRoom(room, here); if (room && room.game) onState(room.game); } catch (e) { if (e.code === "login") return login(); if (e.message) toast(e.message); if (["noroom", "started", "refused", "cancel", "link"].includes(e.code)) CM.net.forget(); if (e.code === "link" || e.code === "noroom") inv = null; const u = new URL(location.href); ["room", "key"].forEach((k) => u.searchParams.delete(k)); history.replaceState(null, "", u); if (root.top.LAND) root.top.history.replaceState(null, "", "land.html" + u.search); menu(); }
  }
  function onRoom(r, h) {
    const from = room && room.status, drew = !!(room && room.draw); room = r; here = h; if (!net) return; A.team(r.opt.team); L.live({ net, send }, r); if (from === "play" && r.status === "lobby") toast("모두 그만두기로 해서 대기실로 돌아왔어요."); if (from === "end" && r.status === "lobby") toast("한 판 더!"); CM.voice.sync(net, r); if (r.status !== "lobby") { if (!sigOn && r.status === "play" && r.game.opt.team) { sigOn = true; TU.signals((id) => net.signal(id).catch(() => toast("신호를 보내지 못했어요."))); } if (sigOn && r.status === "end") { sigOn = false; TU.stop(); } picking = false; if (D && !running) drawPlates(); return; }
    if (S) { gen++; ST.load.drop(); running = entering = false; S = D = null; shut(); clearUI(); hud.hidden = true; document.body.classList.remove("is-play"); }
    if (sigOn) { sigOn = false; TU.stop(); }
    if (r.draw) { picking = false; return DR.room(r, net, toast); } DR.shut(); if (drew) toast("나간 사람이 있어 대기실로 돌아왔어요.");
    if (!picking) L.draw({ net, show, home, send, toast, exit, char, map }, r, h);
  }
  const send = (d) => (net ? net.ask(d).catch((e) => toast(e.message)) : Promise.resolve());
  function char() { // 대기실에서 내 캐릭터 고르기
    const r = room, k = net.mine; picking = true; const end = () => { picking = false; if (room) onRoom(room, here); };
    CM.maps.use(r.opt.map); X.picker(show, { who: r.seats[k].name, color: color(k), sel: r.seats[k].char || (r.seats[k].any ? "random" : null), by: r.seats.map((x, i) => [x && x.char, color(i), x && x.name]).filter((x, i) => x[0] && i !== k) }, async (id) => { await send({ op: "char", char: id }); end(); }, end);
  }

  function map() { // 대기실에서 맵 바꾸기(방장). 고르는 동안 다른 사람이 들어와도 화면을 바꾸지 않음
    picking = true; const end = () => { picking = false; if (room) onRoom(room, here); };
    L.maps({ show, sel: room.opt.map, back: end, done: async (m) => { if (room && m !== room.opt.map) await send({ op: "set", opt: Object.assign({}, room.opt, { map: m }) }); end(); } });
  }

  /* ---------- 시작 ---------- */
  // 판을 잰 뒤에 화면 크기 · 노치 여백이 달라졌는지 보는 값. 아이폰은 화면을 돌리거나 앱을 오갈 때 resize 를 먼저 보내고 실제 크기는 나중에 바꿔, 판이 눌리고 단추가 아래로 밀렸음(사용자 2026-12-26 「이건 가끔 왜이래?」)
  let fitted = ""; const frameKey = () => { const b = $("#board"), c = getComputedStyle(document.documentElement); return [b.offsetWidth, b.offsetHeight, devicePixelRatio, ...["--sl", "--sr", "--st", "--sb"].map((k) => c.getPropertyValue(k))].join(); };
  const recheck = () => { if (!document.hidden && frameKey() !== fitted) dispatchEvent(new Event("resize")); }, recheckLater = () => [0, 120, 400, 1000, 2000].forEach((ms) => setTimeout(recheck, ms)); // 열려 있는 창(부동산 보기 · 마카오)도 같은 신호로 다시 맞춤
  function fit() { // 노치 · 작은 화면 여백을 뺀 자리에 판 전체를 맞춤
    const c = getComputedStyle(document.documentElement), v = (k) => parseFloat(c.getPropertyValue(k)) || 0; const box = $("#board"), low = box.offsetHeight < 520; const key = frameKey(), same = key === fitted; fitted = key; /* 크기가 그대로면 판을 새로 재지 않음(줄여 둔 그림을 모두 버려 구름 뒤에서 다시 만드느라 멈췄음) */ if (!same) scene.resize({ l: v("--sl"), r: v("--sr"), t: v("--st") + (low ? 0 : 4), b: low ? v("--sb") * .3 : v("--sb") + 4 }); // 휴대폰: 홈 표시줄은 START 앞 옆면 위에만 걸침
    const [x, y] = scene.center(); document.documentElement.style.setProperty("--u", scene.unit() + "px"); document.documentElement.style.setProperty("--mx", x + "px"); document.documentElement.style.setProperty("--my", y + "px"); if (D) U.pot(scene, D);
    // 오른쪽 가장자리의 단추(설정 · 빠른 신호) 자리: 판 끝과 화면 끝 사이가 넉넉하면 세로 가운데, 판이 너비를 다 쓰면(아이패드) 판 끝을 비켜 위 · 아래로
    const u = scene.unit(), edge = v("--sr") + (v("--sr") ? 0 : 4), room = box.offsetWidth - edge - (x + u * 9.35), slim = room < 34, up = slim ? Math.max(24, (44 - room) * .58 + u * .75 + 20) : 0, set = (k, n) => document.documentElement.style.setProperty(k, n + "px");
    set("--side-x", edge); set("--side-a", y - up); set("--side-b", y - Math.max(up, 25)); set("--side-c", y + (slim ? up + u * .7 : 25));
  }
  (async () => {
    ST.mode = () => pref.cine; await Promise.all([A.local(), ST.first()]); scene = ST.scene = CM.scene.create($("#board"), onTile); scene.speed(pref.speed); scene.coins = POP.coins; POP.rate = rate; /* 돈은 현황판 위로도 보이게 pop.js 가 날림 */
    await Promise.all([scene.prepare((p) => ST.progress(.06 + p * .94)), ST.clouds()]); await ST.wait(320); ST.warm(); // 비행기가 끝까지 간 뒤에 첫 화면으로
    fit(); addEventListener("resize", (e) => { fit(); if (e.isTrusted) recheckLater(); }); new ResizeObserver(recheck).observe($("#board")); addEventListener("orientationchange", recheckLater); addEventListener("pageshow", recheckLater); document.addEventListener("visibilitychange", recheckLater); if (root.visualViewport) visualViewport.addEventListener("resize", recheckLater); scene.setView({ players: [], own: {}, visits: {}, x2: {}, hot: { t: [], next: 0 }, oly: [], cuts: [], pot: 0, phase: "end", round: 1 });
    const stuck = ST.stuck(); if (stuck) setTimeout(() => toast(`지난번 화면을 여는 중에 멈췄어요 (${stuck})`, 7000), 900); // 까닭을 찾으려고 남기는 글(js/stage.js NOTE)
    CM.app = { get S() { return S; }, get D() { return D; }, get busy() { return running; }, get net() { return net; }, scene, stopped, cabinet, load(s) { gen++; running = entering = false; S = null; room = null; dealt.clear(); clearUI(); net = CM.net.local({ state: s, onState }); } }; // load: 개발 확인용
    const q = new URLSearchParams(location.search), j = q.get("room"), key = (/^[\w-]{8,40}$/.exec(q.get("key") || "") || [])[0]; if (j && key) { inv = { code: j, key }; if (CM.config.google && !localStorage.getItem("jj.idToken")) localStorage.setItem("cm.guest", "1"); } if (localStorage.getItem("jj.idToken")) localStorage.removeItem("cm.guest"); if (j && CM.config.online) { const r = CM.net.lastRoom(); if (r && r.code === j) go(j, r.name, key || r.key); else who(j, key); } else menu();
  })();
})(globalThis);
