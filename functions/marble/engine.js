// 복사본 — 고치지 말 것. 원본: assets/marble/js/engine.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 규칙 엔진 (화면 · 서버 공용, 순수 함수)
 * ---------------------------------------------------------
 * create(opt, rnd, now) → 상태 s · apply(s, 자리, 수, { rnd, now }) → 새 상태(원본은 그대로) · 안 되는 수면 Error
 * 주사위 · 카드는 rnd(서버에서는 crypto 로 만든 씨앗)로만 뽑음 → 숨길 정보가 없어 상태를 그대로 모두에게 보여 줌
 * s.log = 방금 일어난 일(번호 n 순서) — 화면은 자기가 본 번호 다음부터 차례로 연출만 재생
 * 돈 단위는 만원(정수). 숫자는 economy.js, 배치는 board.js, 카드는 chance.js(진행 chance-fx.js), 승리 조건은 victory.js
 * 온라인 판정은 functions/marble 의 복사본 — 고치면 `node scripts/sync-marble.mjs`
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const need = (n) => (node ? require("./" + n + ".js") : root.CM[n.replace(/-(.)/g, (m, c) => c.toUpperCase())]);
  const B = need("board"), P = need("places"), E = need("economy"), C = need("chance"), CF = need("chance-fx"), V = need("victory");
  const N = B.SIZE, KEEP = 80;
  const place = (i) => P.PLACES[B.TILES[i].id];
  const idOf = (i) => B.TILES[i].id;
  const isCity = (i) => place(i).type === "city";
  const buyable = (i) => P.buyable(idOf(i));
  const TILES = B.TILES.map((t) => ({ i: t.i, id: t.id, side: t.side, type: P.PLACES[t.id].type, group: P.PLACES[t.id].group || null }));
  const bad = (m, code) => { const e = new Error(m); e.code = code || "rule"; throw e; };

  // 씨앗 하나로 난수 만들기(서버 트랜잭션이 다시 돌아도 같은 결과)
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- 계산(저장하지 않음) ---------- */
  const price = (i) => E.price[idOf(i)] || 0;
  const buildCost = (i, lv) => Math.round(price(i) * E.build[lv]);          // 그 단계까지의 누적 건설비
  const invested = (i, lv) => price(i) + buildCost(i, lv);                  // 토지 + 건물에 들인 돈
  const sellValue = (s, i) => Math.floor(invested(i, s.own[i].lv) * E.sellRate);
  const teamOf = (s, seat) => s.players[seat].team;
  const tilesOf = (s, seat) => Object.keys(s.own).map(Number).filter((i) => s.own[i].o === seat);
  const groupTiles = (g) => TILES.filter((t) => t.group === g);
  function monopoly(s, i) { // 같은 색 도시를 한 사람이 모두
    const o = s.own[i]; if (!o || !isCity(i)) return false;
    return groupTiles(place(i).group).every((t) => s.own[t.i] && s.own[t.i].o === o.o);
  }
  const hasX2 = (s, i) => i in s.x2;
  const hosting = (s, i) => s.oly.some((x) => x.t === i);
  const premiumStage = (s, i) => { const g = E.premium.growthById[idOf(i)] || E.premium.growth; return Math.min(s.visits[i] || 0, g.length - 1); };
  function stack(list) {
    const v = E.tollStack === "add" ? 1 + list.reduce((a, r) => a + r - 1, 0) : E.tollStack === "max" ? Math.max(1, ...list) : list.reduce((a, r) => a * r, 1);
    return Math.min(v, E.tollCap);
  }
  // lv · seat 을 주면 「지으면 얼마」 미리 보기
  function toll(s, i, lv, seat) {
    if (seat != null) return toll(Object.assign({}, s, { own: Object.assign({}, s.own, { [i]: { o: seat, lv: lv || 0 } }) }), i); // 산 뒤의 모습으로 계산(독점 완성까지)
    const o = s.own[i], L = o ? o.lv : 0, who = o ? o.o : null, type = place(i).type;
    if (type === "nature") {
      const n = who == null ? 1 : tilesOf(s, who).filter((t) => place(t).type === "nature" && t !== i).length + 1;
      return Math.round(E.nature.toll[idOf(i)] * E.nature.growth[Math.min(n, E.nature.growth.length) - 1]);
    }
    if (type === "premium") { const g = E.premium.growthById[idOf(i)] || E.premium.growth; return Math.round(E.premium.toll[idOf(i)] * g[premiumStage(s, i)]); }
    if (type !== "city") return 0;
    const base = Math.round(price(i) * E.toll[L]);
    const m = [];
    if (o && monopoly(s, i)) m.push(E.monopoly.rate);
    if (hasX2(s, i)) m.push(E.x2.rate);
    if (hosting(s, i)) m.push(E.olympics.rate);
    return Math.round(base * stack(m));
  }
  const worth = (s, seat) => s.players[seat].cash + tilesOf(s, seat).reduce((a, i) => a + invested(i, s.own[i].lv), 0);
  function taxOf(s, seat) {
    const c = E.tax.include; let v = c.cash ? s.players[seat].cash : 0;
    tilesOf(s, seat).forEach((i) => { if (c.land) v += price(i); if (c.building) v += invested(i, s.own[i].lv) - price(i); });
    return { base: v, amt: Math.round(v * E.tax.rate) };
  }
  const acquireCost = (s, i) => Math.round(invested(i, s.own[i].lv) * E.acquire.rate);
  const unlocked = (s, seat, lv) => s.players[seat].laps + 1 >= E.unlockLap[lv];
  // 살 때(from = -1) · 지을 때 고를 수 있는 단계: [{ lv, cost(차액), toll }]
  function levels(s, i, seat, from) {
    const out = [], paid = from < 0 ? 0 : invested(i, from);
    for (let lv = from + 1; lv < E.levels.length; lv++) {
      if (lv && !isCity(i)) break;
      if (unlocked(s, seat, lv)) out.push({ lv, cost: invested(i, lv) - paid, toll: toll(s, i, lv, seat) });
    }
    return out;
  }

  /* ---------- 진행 ---------- */
  const log = (s, k, d) => { s.log.push(Object.assign({ n: ++s.seq, k }, d)); if (s.log.length > KEEP) s.log.splice(0, s.log.length - KEEP); };
  const me = (s) => s.players[s.turn];
  const actor = (s) => (s.pend && s.pend.seat != null ? s.pend.seat : s.turn); // 지금 고를 사람(공격을 막을지 묻는 동안은 상대)
  const give = (s, seat, n) => { s.players[seat].cash += n; };

  function create(opt, rnd, now) {
    const ps = opt.players; if (!Array.isArray(ps) || ps.length < E.players.min || ps.length > E.players.max) bad("2~4명이 필요해요.");
    if (opt.team && ps.length !== 4) bad("2:2 팀전은 4명이 필요해요.");
    const s = {
      v: 2, id: opt.id || Math.floor(rnd() * 1e9).toString(36), at: now, rev: 1, seq: 0, log: [],
      opt: { rounds: opt.rounds == null ? E.rounds : opt.rounds, team: !!opt.team, win: opt.win || {}, timer: !!opt.timer, deck: opt.deck || C.DECK },
      players: ps.map((p, i) => ({ name: String(p.name || "여행자 " + (i + 1)).slice(0, 10), team: opt.team ? i % 2 : i, cash: E.startCash, kind: p.kind === "com" ? "com" : "human", pos: 0, laps: 0, alive: true, rest: 0, fly: false, shield: 0, card: null, away: 0 })),
      own: {}, visits: {}, x2: {}, oly: [], deck: F.open(opt.deck || C.DECK), turn: 0, round: 1, dbl: 0, again: false, phase: "roll", pend: null, win: null, due: 0,
    };
    const cities = TILES.filter((t) => t.type === "city").map((t) => t.i);
    for (let k = 0; k < E.x2.count && cities.length; k++) s.x2[cities.splice(Math.floor(rnd() * cities.length), 1)[0]] = E.x2.rounds ? 1 + E.x2.rounds : 0;
    s.turn = s.first = Math.floor(rnd() * ps.length);
    log(s, "begin", { first: s.first, x2: Object.keys(s.x2).map(Number) });
    log(s, "turn", { p: s.turn });
    arm(s, now); return s;
  }
  function arm(s, now) { s.due = s.opt.timer && s.phase !== "end" ? now + (s.players[actor(s)].away ? E.awaySeconds : E.turnSeconds) * 1000 : 0; }

  function startTurn(s) {
    const p = me(s); s.dbl = 0; s.again = false; s.phase = "roll"; s.pend = null; log(s, "turn", { p: s.turn });
    if (p.rest === 2) { p.rest = 0; log(s, "checkout", { p: s.turn, fee: 0 }); }        // 연장한 다음 턴: 무료 자동 퇴실
    else if (p.rest === 1) ask(s, { k: "resort", fee: E.resort.earlyFee });
    else if (p.fly) { p.fly = false; if (p.cash >= E.airport.fee) ask(s, { k: "fly", fee: E.airport.fee, stay: true }); }
  }
  function nextTurn(s) {
    if (s.phase === "end") return;
    let i = s.turn;
    do {
      i = (i + 1) % s.players.length;
      if (i === s.first) { s.round++; expire(s); log(s, "round", { r: s.round }); }
    } while (!s.players[i].alive);
    if (judge(s)) return;
    s.turn = i; startTurn(s);
  }
  function expire(s) {
    Object.keys(s.x2).forEach((i) => { if (s.x2[i] && s.x2[i] <= s.round) delete s.x2[i]; });
    s.oly = s.oly.filter((x) => !x.until || x.until > s.round);
  }
  function done(s) { // 도착한 칸의 일이 모두 끝남
    if (s.phase === "end" || s.pend) return;
    if (me(s).alive && s.again) { s.again = false; s.phase = "roll"; log(s, "again", { p: s.turn }); return; }
    nextTurn(s);
  }
  const ask = (s, pend) => { s.phase = "ask"; s.pend = pend; };

  // 돈 내기. 모자라면 팔 것을 고르게 하고(debt), 다 팔아도 모자라면 파산. after: 낸 뒤 이어질 일
  function pay(s, seat, to, amt, why, after) {
    const p = s.players[seat];
    if (amt <= 0) return cont(s, after);
    if (p.cash >= amt) {
      p.cash -= amt; if (to != null) give(s, to, amt);
      log(s, "pay", { p: seat, to, amt, why, t: p.pos }); return cont(s, after);
    }
    const can = p.cash + tilesOf(s, seat).reduce((a, i) => a + sellValue(s, i), 0);
    if (can >= amt) { log(s, "short", { p: seat, amt, why }); return ask(s, { k: "debt", amt, to, why, after }); }
    bankrupt(s, seat, to, why);
  }
  function cont(s, after) {
    s.pend = null;
    if (after === "acquire") { // 통행료를 정상으로 낸 뒤: 프리미엄 관광지는 방문 +1(다음 방문부터 오름)
      if (place(me(s).pos).type === "premium") visit(s, me(s).pos);
      return offerAcquire(s);
    }
    if (after === "roll") { s.phase = "roll"; return; }
    done(s);
  }
  function free(s, i) { delete s.own[i]; if (E.premium.resetOnSell) delete s.visits[i]; } // 주인 없는 땅으로
  function clearTiles(s, seat) { tilesOf(s, seat).forEach((i) => { free(s, i); s.oly = s.oly.filter((x) => x.t !== i); }); }
  function bankrupt(s, seat, to, why) {
    const p = s.players[seat]; let left = p.cash + tilesOf(s, seat).reduce((a, i) => a + sellValue(s, i), 0);
    F.release(s, seat); clearTiles(s, seat); p.cash = 0; p.alive = false; p.rest = 0; p.fly = false; if (seat === s.turn) s.pend = null;
    if (to == null || !E.bankruptToCreditor) left = 0; else give(s, to, left);
    log(s, "bankrupt", { p: seat, to, amt: left, why });
    if (!judge(s) && seat === s.turn) nextTurn(s);
  }

  function salary(s, seat) { give(s, seat, E.salary); s.players[seat].laps++; log(s, "salary", { p: seat, amt: E.salary }); }
  // 앞으로 steps 칸. 출발점을 지나거나 도착하면 월급 한 번
  function walk(s, steps, how, pays) {
    const p = me(s), from = p.pos, to = (from + steps) % N, pass = from + steps >= N;
    p.pos = to; log(s, how, { p: s.turn, from, to, steps });
    if (pass && pays !== false) salary(s, s.turn);
    land(s);
  }
  function land(s) {
    const seat = s.turn, p = me(s), i = p.pos, t = place(i).type;
    log(s, "land", { p: seat, t: i });
    if (P.buyable(idOf(i))) return landProperty(s, i);
    if (t === "resort") { p.rest = 1; if (E.resort.endsDouble) s.again = false; log(s, "rest", { p: seat }); return done(s); }
    if (t === "olympics") {
      const mine = tilesOf(s, seat).filter(isCity);
      if (!mine.length) { log(s, "nocity", { p: seat }); return done(s); }
      return ask(s, { k: "olympics", tiles: mine });
    }
    if (t === "airport") {
      if (E.airport.when === "next") { p.fly = true; log(s, "ticket", { p: seat }); return done(s); }
      if (p.cash < E.airport.fee) { log(s, "nofare", { p: seat }); return done(s); }
      return ask(s, { k: "fly", fee: E.airport.fee, stay: E.airport.allowStay });
    }
    if (t === "tax") { const x = taxOf(s, seat); log(s, "tax", { p: seat, base: x.base, amt: x.amt }); return pay(s, seat, null, x.amt, "tax"); }
    if (t === "casino") return ask(s, { k: "casino" });
    if (t === "chance") return s.draw(s);
    done(s);
  }
  function landProperty(s, i) {
    const seat = s.turn, o = s.own[i];
    if (!o) {
      const lv = levels(s, i, seat, -1);
      if (me(s).cash < lv[0].cost) { log(s, "poor", { p: seat, t: i }); return done(s); }
      return ask(s, { k: "buy", t: i, lv });
    }
    if (o.o === seat) {
      const lv = isCity(i) ? levels(s, i, seat, o.lv) : [];
      if (!lv.length || me(s).cash < lv[0].cost) return done(s);
      return ask(s, { k: "build", t: i, lv });
    }
    if (teamOf(s, o.o) === teamOf(s, seat)) { log(s, "friend", { p: seat, t: i }); return done(s); } // 같은 편 땅은 무료
    const amt = toll(s, i);
    if (me(s).shield) return ask(s, { k: "toll", t: i, amt, to: o.o });
    pay(s, seat, o.o, amt, "toll", "acquire");
  }
  function visit(s, i) { s.visits[i] = (s.visits[i] || 0) + 1; log(s, "visit", { t: i, c: s.visits[i] }); }
  function offerAcquire(s) {
    const i = me(s).pos, o = s.own[i], A = E.acquire;
    if (!A.enabled || !o || o.o === s.turn || !A.types.includes(place(i).type) || o.lv > A.maxLevel) return done(s);
    const cost = acquireCost(s, i);
    ask(s, { k: "acquire", t: i, cost, to: o.o, can: me(s).cash >= cost }); // 돈이 모자라면 단추만 꺼 둠
  }
  function own(s, i, seat, lv) { const was = monopoly(s, i); s.own[i] = { o: seat, lv }; if (!was && monopoly(s, i)) log(s, "mono", { p: seat, g: place(i).group }); }

  // 그 칸으로 앞으로 이동(같은 칸이면 한 바퀴)
  function goto(s, id, pays) { walk(s, ((B.at[id] - me(s).pos + N) % N) || N, "jump", pays); }
  // 찬스카드 24종은 chance-fx.js. 아래 CHANCE 는 시험용 카드(chance.js 의 TEST)만
  const F = CF.make({ log, ask, done, pay, give, goto, toll, tilesOf, teamOf, isCity, place, TILES, bad });
  const CHANCE = {
    cash(s, f) { if (f.n >= 0) { give(s, s.turn, f.n); log(s, "gain", { p: s.turn, amt: f.n, why: "chance" }); done(s); } else pay(s, s.turn, null, -f.n, "chance"); },
    go(s, f) { goto(s, f.to); },
    shield(s) { me(s).shield++; log(s, "shield", { p: s.turn }); done(s); },
    boost(s, f, rnd) {
      const a = tilesOf(s, s.turn).filter((i) => isCity(i) && !hasX2(s, i));
      if (a.length) { const t = a[Math.floor(rnd() * a.length)]; s.x2[t] = s.round + f.rounds; log(s, "boost", { p: s.turn, t }); } else log(s, "nocity", { p: s.turn });
      done(s);
    },
    all(s, f) { s.players.forEach((p, i) => { if (p.alive) { give(s, i, f.n); log(s, "gain", { p: i, amt: f.n, why: "chance" }); } }); done(s); },
  };

  function judge(s) {
    if (s.phase === "end") return true;
    const live = [...new Set(s.players.filter((p) => p.alive).map((p) => p.team))];
    const seats = (t) => s.players.map((p, i) => i).filter((i) => s.players[i].team === t && s.players[i].alive);
    const h = {
      sides: live, tiles: TILES, owner: (i) => (s.own[i] ? teamOf(s, s.own[i].o) : null),
      groups: (t) => Object.keys(P.GROUPS).filter((g) => { const a = groupTiles(g); return a[0].type === "city" && seats(t).some((q) => a.every((x) => s.own[x.i] && s.own[x.i].o === q)); }).length,
      worth: (t) => seats(t).reduce((a, i) => a + worth(s, i), 0),
    };
    for (const k in V.RULES) {
      const r = V.RULES[k], on = r.fixed ? r.on : k in s.opt.win ? s.opt.win[k] : r.on;
      if (!on) continue;
      const t = r.check(s, h, r.cfg || {});
      if (t != null) {
        s.phase = "end"; s.pend = null; s.again = false;
        s.win = { team: t, seats: s.players.map((p, i) => i).filter((i) => s.players[i].team === t), why: k, worth: s.players.map((p, i) => worth(s, i)) };
        log(s, "win", { team: t, why: k }); return true;
      }
    }
    return false;
  }

  /* ---------- 수 ---------- */
  const die = (rnd) => 1 + Math.floor(rnd() * 6);
  const ACT = {
    roll(s, m, rnd) {
      if (s.phase !== "roll") bad("지금은 주사위를 굴릴 때가 아니에요.");
      const d = [die(rnd), die(rnd)], dbl = d[0] === d[1]; s.dice = d;
      s.dbl = dbl ? s.dbl + 1 : 0; s.again = dbl;
      log(s, "dice", { p: s.turn, d, dbl: s.dbl });
      if (dbl && E.dice.doublesLimit && s.dbl >= E.dice.doublesLimit) {
        s.again = false; log(s, "toomany", { p: s.turn });
        if (E.dice.onLimit !== "resort") return done(s);
        const p = me(s), from = p.pos; p.pos = B.at.resort; log(s, "jump", { p: s.turn, from, to: p.pos, steps: 0 }); return land(s); // 끌려가는 이동이라 월급 없음
      }
      walk(s, d[0] + d[1], "move");
    },
    buy(s, m) {
      const q = s.pend, o = q.lv.find((x) => x.lv === m.lv); if (!o) bad("지을 수 없는 단계예요.");
      if (me(s).cash < o.cost) bad("돈이 모자라요.");
      me(s).cash -= o.cost; s.pend = null; log(s, "buy", { p: s.turn, t: q.t, lv: o.lv, amt: o.cost }); own(s, q.t, s.turn, o.lv); done(s);
    },
    build(s, m) {
      const q = s.pend, o = q.lv.find((x) => x.lv === m.lv); if (!o) bad("지을 수 없는 단계예요.");
      if (me(s).cash < o.cost) bad("돈이 모자라요.");
      me(s).cash -= o.cost; s.own[q.t].lv = o.lv; s.pend = null; log(s, "build", { p: s.turn, t: q.t, lv: o.lv, amt: o.cost }); done(s);
    },
    acquire(s) {
      const q = s.pend; if (me(s).cash < q.cost) bad("돈이 모자라요.");
      me(s).cash -= q.cost; give(s, q.to, q.cost); s.pend = null;
      log(s, "acquire", { p: s.turn, t: q.t, to: q.to, amt: q.cost });
      const lv = s.own[q.t].lv; own(s, q.t, s.turn, lv); 
      const next = E.acquire.buildAfter ? levels(s, q.t, s.turn, lv) : [];
      if (next.length && me(s).cash >= next[0].cost) return ask(s, { k: "build", t: q.t, lv: next });
      done(s);
    },
    toll(s, m) {
      const q = s.pend;
      if (m.shield) { me(s).shield--; s.pend = null; log(s, "guard", { p: s.turn, t: q.t, amt: q.amt }); return offerAcquire(s); }
      pay(s, s.turn, q.to, q.amt, "toll", "acquire");
    },
    debt(s, m) {
      const q = s.pend, a = [...new Set(m.tiles || [])]; if (!a.length || a.some((i) => !s.own[i] || s.own[i].o !== s.turn)) bad("팔 수 없는 땅이에요.");
      const sum = a.reduce((x, i) => x + sellValue(s, i), 0);
      if (me(s).cash + sum < q.amt) bad("아직 모자라요. 더 골라 주세요.");
      a.forEach((i) => { const v = sellValue(s, i); give(s, s.turn, v); free(s, i); s.oly = s.oly.filter((x) => x.t !== i); log(s, "sell", { p: s.turn, t: i, amt: v }); });
      pay(s, s.turn, q.to, q.amt, q.why, q.after);
    },
    resort(s, m) {
      const p = me(s);
      if (m.stay) { p.rest = 2; s.pend = null; log(s, "stay", { p: s.turn }); return nextTurn(s); }
      if (p.cash < s.pend.fee) bad("조기 퇴실 비용이 모자라요.");
      p.rest = 0; log(s, "checkout", { p: s.turn, fee: s.pend.fee }); pay(s, s.turn, null, s.pend.fee, "resort", "roll");
    },
    olympics(s, m) {
      if (!s.pend.tiles.includes(m.t)) bad("내 도시만 고를 수 있어요.");
      const O = E.olympics; if (O.single) s.oly = []; s.oly = s.oly.filter((x) => x.t !== m.t);
      s.oly.push({ t: m.t, until: O.rounds ? s.round + O.rounds : 0 }); s.pend = null; log(s, "olympics", { p: s.turn, t: m.t }); done(s);
    },
    fly(s, m) {
      const q = s.pend, p = me(s), here = p.pos;
      if (!Number.isInteger(m.t) || m.t < 0 || m.t >= N || m.t === here) bad("갈 수 없는 곳이에요.");
      if (p.cash < q.fee) bad("이용료가 모자라요.");
      if (q.fee) { p.cash -= q.fee; log(s, "pay", { p: s.turn, to: null, amt: q.fee, why: "airport", t: here }); }
      s.pend = null; walk(s, (m.t - here + N) % N, "fly", E.airport.salaryOnPass);
    },
    casino(s, m, rnd) {
      const d = [die(rnd), die(rnd)], amt = E.casino.reward[d[0] + d[1]];
      give(s, s.turn, amt); s.pend = null; log(s, "casino", { p: s.turn, d, amt }); done(s);
    },
  };
  Object.assign(ACT, F.ACT);
  const PASS = { buy: 1, build: 1, acquire: 1, fly: 1 };
  function pass(s) {
    const q = s.pend; if (!q || !PASS[q.k] || (q.k === "fly" && !q.stay)) bad("그냥 지나갈 수 없어요.");
    s.pend = null; log(s, "pass", { p: s.turn, what: q.k });
    if (q.k === "fly" && place(me(s).pos).type === "airport" && E.airport.when === "next") { s.phase = "roll"; return; }
    done(s);
  }
  // 시간이 지났을 때 대신 두는 수(가장 무난한 것)
  function fallback(s) {
    if (s.phase === "roll") return { k: "roll" };
    const q = s.pend, f = F.fallback(s); if (f) return f;
    if (q.k === "toll") return { k: "toll", shield: true };
    if (q.k === "resort") return { k: "resort", stay: true };
    if (q.k === "olympics") return { k: "olympics", t: q.tiles.slice().sort((a, b) => toll(s, b) - toll(s, a))[0] };
    if (q.k === "casino") return { k: "casino" };
    if (q.k === "fly" && !q.stay) return { k: "fly", t: (me(s).pos + 1) % N };
    if (q.k === "debt") {
      const a = tilesOf(s, s.turn).sort((x, y) => sellValue(s, x) - sellValue(s, y)), pick = []; let c = me(s).cash;
      for (const i of a) { if (c >= q.amt) break; pick.push(i); c += sellValue(s, i); }
      return { k: "debt", tiles: pick };
    }
    return { k: "pass" };
  }

  // 차례가 아닌 사람이 나갔을 때 묻던 일 마무리
  function left(s, seat) {
    const q = s.pend; if (!q) return done(s);
    if (q.k === "acquire" || q.k === "toll") { if (q.to === seat) { s.pend = null; done(s); } return; }
    if (q.k === "debt") { if (q.to === seat) q.to = null; return; }
    F.resume(s);
  }

  function apply(s0, seat, m, o) {
    const now = o.now, rnd = o.rnd, s = JSON.parse(JSON.stringify(s0));
    if (s.phase === "end") bad("이미 끝난 게임이에요.");
    if (!m || typeof m !== "object") bad("알 수 없는 요청이에요.");
    if (m.k === "quit") { // 나가기(언제든 자기 자리만)
      if (!s.players[seat] || !s.players[seat].alive) bad("이미 나갔어요.");
      const cur = seat === s.turn; log(s, "quit", { p: seat }); bankrupt(s, seat, null, "quit"); if (!cur && s.phase === "ask") left(s, seat);
    } else {
      if (m.k === "timeout") {
        if (!s.due || now < s.due) bad("아직 시간이 남았어요.", "early");
        seat = actor(s); s.players[seat].away++; m = fallback(s); log(s, "auto", { p: seat });
      } else { if (seat !== actor(s)) bad("아직 내 차례가 아니에요.", "turn"); s.players[seat].away = 0; }
      s.draw = (x) => F.draw(x, rnd, (y, f) => CHANCE[f.k](y, f, rnd));
      if (m.k === "roll") ACT.roll(s, m, rnd);
      else if (m.k === "pass") pass(s);
      else { if (!s.pend || s.pend.k !== m.k || !ACT[m.k]) bad("지금은 할 수 없는 일이에요."); ACT[m.k](s, m, rnd); }
      delete s.draw;
      if (s.phase !== "end") judge(s);
    }
    s.rev++; arm(s, now); return s;
  }

  const X = { create, apply, fallback, actor, chanceMoves: F.moves, chanceFx: F.FX, rng, toll, price, buildCost, invested, sellValue, acquireCost, worth, taxOf, tilesOf, monopoly, hasX2, hosting, premiumStage, unlocked, levels, place, idOf, TILES, N, groupTiles };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).engine = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
