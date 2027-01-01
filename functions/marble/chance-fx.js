// 복사본 — 고치지 말 것. 원본: assets/marble/js/chance-fx.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 찬스카드 진행 (덱 · 대상 고르기 · 방어 묻기 · 효과). 순수 함수, engine.js 가 자기 계산 함수(h)를 넘겨 만듦
 * 순서: 뽑기 → (대상 고르기) → (공격이면 막을 수 있는 사람에게 묻기) → 효과 → 버린 더미
 * 덱: s.deck = { draw: 남은 카드, used: 버린 카드 }. 남은 카드 중 하나를 뽑는 순간에 무작위로 고름 —
 *   미리 섞은 유한 덱과 확률이 똑같으면서 「다음 카드」가 어디에도 저장되지 않아 아무도(컴퓨터 상대 포함) 볼 수 없음
 * 카드는 뽑자마자 버린 더미로 가고, 방어카드만 players[].card 로(사람마다 한 장) → 어떤 순간에도 모든 카드의 합이 같음
 * 새 효과 = FX 에 하나 { aim?: 고를 수 있는 것(없으면 효과 없이 버림), harm?: 공격(방어를 물음), run(s, x) }
 *   x = { id, seat 뽑은 사람, t 고른 칸, mine 내 도시(교환), blocked: [막은 자리] }. run 은 끝에 h.done(s) 또는 h.walk · h.pay 처럼 이어지는 것을 부름
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const C = node ? require("./chance.js") : root.CM.chance, E = node ? require("./economy.js") : root.CM.economy;

  function make(h) {
    const bad = h.bad;
    /* ---------- 고를 수 있는 대상 ---------- */
    const TOP = 4; // 랜드마크: 파괴 · 교환 · 매각 · 인수 면역. 관광지는 모든 공격에 면역(rivals 가 일반 도시만 고름)
    const rivals = (s, seat, ok) => h.TILES.map((t) => t.i).filter((i) => h.isCity(i) && s.own[i] && h.teamOf(s, s.own[i].o) !== h.teamOf(s, seat) && ok(s.own[i].lv));
    const built = (lv) => lv > 0 && lv < TOP, notTop = (lv) => lv < TOP, any = () => true;
    const tile = (ok) => (s, seat) => ({ pick: "tile", tiles: rivals(s, seat, ok) });
    const group = (ok) => (s, seat) => ({ pick: "group", tiles: rivals(s, seat, ok) }); // 칸 하나를 고르면 그 칸의 컬러 지역 전체
    const pair = (s, seat) => { const mine = h.ourTiles(s, seat).filter((i) => h.isCity(i) && notTop(s.own[i].lv)); return { pick: "pair", mine, tiles: mine.length ? rivals(s, seat, notTop) : [] }; };
    // 고른 칸이 가리키는 칸들
    const hits = (s, seat, fx, t) => { const a = fx.aim(s, seat); return a.pick === "group" ? a.tiles.filter((i) => h.place(i).group === h.place(t).group) : [t]; };

    const fxOf = (id) => C.get(id).fx, hitBy = (s, x) => hits(s, x.seat, FX[fxOf(x.id).k], x.t).filter((i) => s.own[i] && !x.blocked.includes(s.own[i].o)); // 막은 사람의 도시는 뺌(고르는 사이 나간 사람의 땅도)

    const FX = {
      gain: { run(s, x) { const n = fxOf(x.id).n; h.give(s, x.seat, n); h.log(s, "gain", { p: x.seat, amt: n, why: "chance" }); h.done(s); } },
      throw: { run(s, x) { h.ask(s, { k: "throw", card: x.id }); } }, // 여행 지원금: 주사위를 직접 던짐
      // 수하물 초과 요금: 살아 있는 모두가 함께 홀짝을 고르고(wait 아직 안 고른 사람 · seat 는 그 맨 앞), 다 고르면 주사위 한 번. 컴퓨터는 바로 고름
      parity: { run(s, x) {
        const n = s.players.length, all = s.players.map((_, k) => (x.seat + k) % n).filter((k) => s.players[k].alive), picks = {}, wait = all.filter((k) => s.players[k].kind !== "com");
        all.forEach((k) => { if (!wait.includes(k)) picks[k] = coin(s); }); parity(s, { k: "parity", card: x.id, all, wait, picks });
      } },
      // 성수기: 내 도시 하나에 붙어 다음에 상대가 낼 통행료를 늘림
      boost: { aim: (s, seat) => ({ pick: "tile", tiles: h.ourTiles(s, seat).filter(h.isCity) }), run: slump },
      go: { run(s, x) { h.goto(s, fxOf(x.id).to); } }, // 앞으로 이동 · START 를 지나거나 도착하면 월급 한 번 · 중간 칸은 지나가기만
      hold: { run(s, x) { // 방어카드: 비어 있으면 보관, 있으면 유지할지 바꿀지
        const p = s.players[x.seat]; if (!p.card) { p.card = x.id; h.log(s, "hold", { p: x.seat, id: x.id }); return h.done(s); }
        h.ask(s, { k: "keep", card: x.id, have: p.card });
      } },
      olympicTour: { run(s) { h.goto(s, s.oly.length ? h.TILES[s.oly[0].t].id : "olympics"); } }, // 개최 도시로(도착 효과 그대로), 없으면 올림픽 칸으로 가서 개최
      olympicHost: { aim: (s, seat) => ({ tiles: h.hostTiles(s, seat) }), run(s, x) { h.ask(s, { k: "olympics", tiles: this.aim(s, x.seat).tiles }); }, direct: true }, // 올림픽 칸과 같은 개최로 이어짐: 내 일반 도시 하나 · 무료 · 랜드마크 가능

      // 앞으로 가장 가까운 랜드마크로(내 것 · 상대 것 모두, 도착 효과 그대로). 하나도 없으면 통행료가 가장 큰 도시, 주인 있는 도시도 없으면 효과 없음
      landmark: { aim: (s, seat) => { const i = sight(s, seat); return { tiles: i == null ? [] : [i] }; }, run(s, x) { h.goto(s, h.TILES[sight(s, x.seat)].id); }, direct: true },

      // 공격. 통행료 감소는 도시에 붙고(주인이 바뀌어도 남음) 랜드마크에도 걸림
      drop: { harm: true, aim: tile(built), run: fall }, dropGroup: { harm: true, aim: group(built), run: fall },
      tollOnce: { harm: true, aim: tile(any), run: slump }, tollGroup: { harm: true, aim: group(any), run: slump },
      swap: { harm: true, aim: pair, run(s, x) {
        if (!hitBy(s, x).length) return h.done(s);
        const who = s.own[x.t].o, from = s.own[x.mine].o; h.log(s, "swap", { p: x.seat, to: who, t: x.t, mine: x.mine, ...(from !== x.seat && { by: from }) }); // by: 팀원 도시를 내놓음 → 받은 도시도 그 팀원 것
         h.swap(s, x.t, x.mine); h.done(s);
      } },
      sell: { harm: true, aim: tile(notTop), run(s, x) { // 주인이 매각가를 받고 주인 없는 땅으로
        if (!hitBy(s, x).length) return h.done(s);
        const who = s.own[x.t].o, amt = h.sellValue(s, x.t); h.give(s, who, amt); h.log(s, "forcesell", { p: x.seat, to: who, t: x.t, amt }); h.transfer(s, x.t, null); h.done(s);
      } },
      // 지금 통행료(감소 포함)를 주인에게 주고 건물째 가져옴. 낼 수 있는 도시만 고를 수 있고, 붙어 있던 한 번짜리 감소는 쓰이지 않음
      seize: { harm: true, aim: (s, seat) => ({ pick: "tile", tiles: rivals(s, seat, notTop).filter((i) => s.players[seat].cash >= h.due(s, i)) }), run(s, x) {
        if (!hitBy(s, x).length) return h.done(s);
        const who = s.own[x.t].o, amt = h.due(s, x.t); h.give(s, x.seat, -amt); h.give(s, who, amt); h.log(s, "seize", { p: x.seat, to: who, t: x.t, amt }); h.transfer(s, x.t, x.seat, amt); h.done(s);
      } },
      // 부동산 강탈: 돈을 내지 않고 건물째. 낸 돈이 없어 취득원가는 도시를 따라감(도시 교환과 같음)
      grab: { harm: true, aim: tile(notTop), run(s, x) {
        if (!hitBy(s, x).length) return h.done(s);
        const o = s.own[x.t]; h.log(s, "seize", { p: x.seat, to: o.o, t: x.t, amt: 0, free: 1, paid: o.paid || 0 }); h.transfer(s, x.t, x.seat); h.done(s);
      } },
      // 현금 강탈: 칸이 아니라 사람을 고름(person — t 와 tiles 가 자리 번호). 상대가 한 명이면 고르지 않고 바로
      rob: { harm: true, person: true, amount: (s, k, f) => Math.min(f.max, h.won(s.players[k].cash * f.rate)), aim: (s, seat) => ({ pick: "player", tiles: s.players.map((_, k) => k).filter((k) => s.players[k].alive && h.teamOf(s, k) !== h.teamOf(s, seat) && s.players[k].cash > 0) }), run(s, x) {
        const amt = x.blocked.includes(x.t) || !s.players[x.t].alive ? 0 : this.amount(s, x.t, fxOf(x.id)); if (amt <= 0) return h.done(s);
        h.give(s, x.t, -amt); h.give(s, x.seat, amt); h.log(s, "rob", { p: x.seat, to: x.t, amt }); h.done(s);
      } },
    };
    // 생일 파티: 편이 다른 모두에게서 받음(공격이 아니라 방패로 못 막음). 모자란 사람은 가진 만큼만 내고 파산하지 않음
    FX.party = { direct: true, amount: (s, k, f) => Math.min(s.players.length === 2 ? f.duo : f.each, s.players[k].cash), aim: (s, seat) => ({ tiles: s.players.map((_, k) => k).filter((k) => s.players[k].alive && h.teamOf(s, k) !== h.teamOf(s, seat) && s.players[k].cash > 0) }), run(s, x) {
      const who = this.aim(s, x.seat).tiles.map((k) => ({ p: k, amt: this.amount(s, k, fxOf(x.id)) })), amt = who.reduce((a, v) => a + v.amt, 0);
      who.forEach((v) => h.give(s, v.p, -v.amt)); h.give(s, x.seat, amt); h.log(s, "party", { p: x.seat, amt, who }); h.done(s);
    } };
    // 무료 건설: 내 도시 하나를 한 단계. 그랜드 호텔이면 랜드마크(바퀴 수로 잠긴 단계도 됨). 낸 돈이 없어 취득원가는 그대로
    FX.rise = { aim: (s, seat) => ({ pick: "tile", tiles: h.ourTiles(s, seat).filter((i) => h.isCity(i) && s.own[i].lv < TOP) }), run(s, x) {
      const o = s.own[x.t]; o.lv = E.up(o.lv); h.log(s, "rise", { p: x.seat, t: x.t, lv: o.lv, ...(o.o !== x.seat && { to: o.o }) }); h.done(s);
    } };
    const die = (s) => 1 + Math.floor(s.rnd() * 6), coin = (s) => (s.rnd() < .5 ? 0 : 1); // 0 홀 · 1 짝(마카오와 같음)
    function parity(s, q) {
      if (q.wait.length) { q.seat = q.wait[0]; return h.ask(s, q); }
      const d = [die(s), die(s)], lit = (d[0] + d[1]) % 2 ? 0 : 1, all = q.all.filter((k) => s.players[k].alive), n = fxOf(q.card).n;
      s.pend = null; h.log(s, "cast", { p: s.turn, id: q.card, d, lit, amt: n, who: all.map((k) => ({ p: k, pick: q.picks[k], ok: q.picks[k] === lit })) });
      h.bill(s, all.filter((k) => q.picks[k] !== lit), n);
    }
    // 랜드마크 방문으로 갈 칸
    function sight(s, seat) {
      const own = h.TILES.map((t) => t.i).filter((i) => h.isCity(i) && s.own[i]), top = own.filter((i) => s.own[i].lv === TOP), n = h.TILES.length, far = (i) => (i - s.players[seat].pos + n) % n || n;
      return (top.length ? top.sort((a, b) => far(a) - far(b)) : own.sort((a, b) => h.due(s, b) - h.due(s, a) || far(a) - far(b)))[0];
    }
    // 건물 한 단계 내리기
    function fall(s, x) { hitBy(s, x).forEach((i) => { const o = s.own[i]; o.lv = E.down(o.lv); h.log(s, "fall", { p: x.seat, t: i, lv: o.lv, id: x.id }); }); h.done(s); }
    // 통행료 줄이기: rounds 가 있으면 이번 라운드의 남은 차례 + 다음 rounds 라운드 전체, 없으면 다음에 상대가 낼 통행료 한 번
    function slump(s, x) {
      const f = fxOf(x.id), tiles = hitBy(s, x), until = f.rounds ? s.round + f.rounds + 1 : 0; if (!tiles.length) return h.done(s);
      const cut = { id: x.id, tiles, off: f.off, once: !f.rounds, until }; s.cuts.push(cut); h.log(s, "slump", Object.assign({ p: x.seat }, cut)); h.done(s);
    }

    /* ---------- 덱 ---------- */
    const open = (skip) => ({ draw: C.list().filter((id) => !(skip || []).includes(id)), used: [] }); // skip: 그 맵에 없는 칸의 카드(maps.js)
    // 초반에는 E.early.ban 카드를 빼고 뽑음 — 뺀 카드는 더미에 그대로 남음
    function take(s, rnd) {
      const d = s.deck, ban = E.early && h.early(s) ? E.early.ban : [], ok = (id) => !ban.includes(id);
      const pull = (from, ok) => { const a = from.map((_, i) => i).filter((i) => ok(from[i])); return a.length ? from.splice(a[Math.floor(rnd() * a.length)], 1)[0] : null; };
      if (E.late && E.late.gold && h.late(s)) { const id = pull(d.draw, (x) => C.get(x).grade === "gold"); if (id) return id; } // 후반: 누구나 남은 황금카드부터(다 나가면 보통처럼)
      if (!d.draw.some(ok) && d.used.length) { d.draw = d.draw.concat(d.used); d.used = []; h.log(s, "reshuffle", { c: d.draw.length }); }
      return pull(d.draw, ok); // 모두 보관 중이면 없음
    }
    const toss = (s, id) => { s.deck.used.push(id); };

    /* ---------- 진행 ---------- */
    function draw(s, rnd) {
      const id = take(s, rnd); if (!id) { h.log(s, "nocard", { p: s.turn }); return h.done(s); }
      const see = h.perk ? h.perk(s, s.turn, "omen") : 0, two = see && rnd() < see ? take(s, rnd) : null; // 점술가: 두 장을 보고 하나를 고름
      if (two) return h.ask(s, { k: "omen", cards: [id, two] });
      show(s, id);
    }
    function show(s, id) {
      const c = C.get(id); h.log(s, "chance", { p: s.turn, id });
      if (c.fx.k !== "hold") toss(s, id);
      play(s, { id, seat: s.turn, blocked: [] });
    }
    function play(s, x) {
      const fx = FX[fxOf(x.id).k]; if (!fx.aim) return fx.run(s, x);
      const a = fx.aim(s, x.seat);
      if (!a.tiles.length) { h.log(s, "fizzle", { p: x.seat, id: x.id }); return h.done(s); }
      if (fx.direct) return fx.run(s, x);
      if (fx.person && a.tiles.length === 1) return strike(s, Object.assign(x, { t: a.tiles[0] }));
      h.ask(s, Object.assign({ k: "target", card: x.id }, a));
    }
    const canBlock = (s, seat) => { const p = s.players[seat]; return p.alive && p.card && (C.get(p.card).use || []).includes("attack"); };
    // 물을 차례 [도시 주인, 카드를 쓸 사람]: 주인들이 먼저, 그다음 팀원이 대신(팀전). 막은 주인은 다시 묻지 않음
    const line = (s, o) => { return o.map((k) => [k, k]).concat(o.map((k) => [k, h.mateOf(s, k)]).filter((a) => a[1] != null)); };
    function next(s, x) { // 막을 수 있는 다음 사람에게 묻고, 없으면 효과
      while (x.wait.length) { const [who, seat] = x.wait.shift(); if (!x.blocked.includes(who) && s.players[who].alive && canBlock(s, seat)) return h.ask(s, { k: "guard", seat, for: who, card: x.id, have: s.players[seat].card, x }); }
      s.pend = null; FX[fxOf(x.id).k].run(s, x);
    }
    // 대상이 정해짐: 알리고, 공격이면 막을 사람에게 묻고, 효과
    function strike(s, x) {
      const fx = FX[fxOf(x.id).k], all = fx.person ? [] : hits(s, x.seat, fx, x.t);
      if (fx.person) h.log(s, "mark", { p: x.seat, id: x.id, to: x.t }); else h.log(s, "aim", { p: x.seat, id: x.id, t: x.t, tiles: all });
      x.wait = fx.harm ? line(s, fx.person ? [x.t] : [...new Set(all.map((i) => s.own[i].o))]) : []; next(s, x);
    }
    const ACT = {
      omen(s, m) { // 고른 카드가 그대로 펼쳐지고 남은 카드는 버린 더미로
        const a = s.pend.cards; if (m.pick !== 0 && m.pick !== 1) bad("카드를 한 장 골라 주세요.");
        s.pend = null; toss(s, a[1 - m.pick]); show(s, a[m.pick]);
      },
      target(s, m) {
        const q = s.pend, fx = FX[fxOf(q.card).k], a = fx.aim(s, s.turn);
        if (!a.tiles.includes(m.t)) bad("고를 수 없는 도시예요.");
        if (a.pick === "pair" && !a.mine.includes(m.mine)) bad("바꿀 내 도시를 골라 주세요.");
        const x = { id: q.card, seat: s.turn, t: m.t, mine: a.pick === "pair" ? m.mine : null, blocked: [] };
        strike(s, x);
      },
      throw(s) {
        const q = s.pend, d = [die(s), die(s)], amt = (d[0] + d[1]) * fxOf(q.card).per; s.pend = null;
        h.log(s, "cast", { p: s.turn, id: q.card, d }); h.give(s, s.turn, amt); h.log(s, "gain", { p: s.turn, amt, why: "chance" }); h.done(s);
      },
      parity(s, m, rnd, seat, late) { // late: 시간이 지남 → 아직 안 고른 사람은 모두 무작위
        const q = s.pend; if (late) { q.wait.forEach((k) => { q.picks[k] = coin(s); }); q.wait = []; return parity(s, q); }
        if (m.pick !== 0 && m.pick !== 1) bad("홀이나 짝을 골라 주세요.");
        q.picks[seat] = m.pick; q.wait = q.wait.filter((k) => k !== seat); parity(s, q);
      },
      guard(s, m) {
        const q = s.pend, x = q.x, p = s.players[q.seat];
        if (m.use) { toss(s, p.card); h.log(s, "block", { p: q.seat, id: p.card, by: x.id, t: FX[fxOf(x.id).k].person ? s.players[x.t].pos : x.t, for: q.for }); p.card = null; x.blocked.push(q.for); }
        next(s, x);
      },
      keep(s, m) {
        const q = s.pend, p = s.players[s.turn], out = m.swap ? p.card : q.card;
        toss(s, out); if (m.swap) p.card = q.card; s.pend = null; h.log(s, m.swap ? "hold" : "kept", { p: s.turn, id: p.card, out }); h.done(s);
      },
    };
    // 지금 고를 수 있는 모든 수 — 화면 · 컴퓨터 상대가 같은 목록을 씀
    function moves(s) {
      const q = s.pend; if (!q) return null;
      if (q.k === "omen") return [{ k: "omen", pick: 0 }, { k: "omen", pick: 1 }];
      if (q.k === "guard") return [{ k: "guard", use: true }, { k: "guard", use: false }];
      if (q.k === "keep") return [{ k: "keep", swap: false }, { k: "keep", swap: true }];
      if (q.k === "parity") return [{ k: "parity", pick: 0 }, { k: "parity", pick: 1 }];
      if (q.k === "throw") return [{ k: "throw" }];
      if (q.k === "target") return q.pick === "pair" ? q.mine.flatMap((mine) => q.tiles.map((t) => ({ k: "target", mine, t }))) : q.tiles.map((t) => ({ k: "target", t }));
      return null;
    }
    // 시간이 지났을 때: 방어카드는 쓰지 않고 그대로 둠, 공격은 통행료가 가장 큰 곳
    function fallback(s) {
      const q = s.pend;
      if (q.k === "keep") return { k: "keep", swap: false };
      if (q.k === "omen") return { k: "omen", pick: C.get(q.cards[0]).kind === "fee" ? 1 : 0 };
      if (q.k === "guard") return { k: "guard", use: false };
      if (q.k === "throw") return { k: "throw" };
      if (q.k === "parity") return { k: "parity", pick: s.seq % 2 }; // 온라인에서 시간이 지나면 이 값 대신 모두 무작위(ACT.parity 의 late)
      if (q.k === "target" && q.pick === "player") return { k: "target", t: q.tiles.slice().sort((a, b) => s.players[b].cash - s.players[a].cash)[0] }; // 돈이 가장 많은 상대
      if (q.k === "target") { const by = (a, d) => a.slice().sort((x, y) => d * (h.toll(s, y) - h.toll(s, x)))[0]; return { k: "target", t: by(q.tiles, 1), mine: q.mine ? by(q.mine, -1) : undefined }; }
      return null;
    }
    // 보관한 카드를 쓸 수 있는지 · 쓰기(버린 더미로). use: resort · toll · acquire
    const holds = (s, seat, use) => { const p = s.players[seat]; return !!p.card && (C.get(p.card).use || []).includes(use); };
    function spend(s, seat) { const p = s.players[seat], id = p.card; toss(s, id); p.card = null; h.log(s, "usecard", { p: seat, id }); return id; }
    // 파산 · 나가기: 가진 카드와 고르던 카드를 버린 더미로
    function release(s, seat) { const p = s.players[seat], q = s.pend; if (p.card) { toss(s, p.card); p.card = null; } if (q && q.k === "keep" && seat === s.turn) { toss(s, q.card); s.pend = null; } if (q && q.k === "omen" && seat === s.turn) { q.cards.forEach((c) => toss(s, c)); s.pend = null; } }
    // 다른 사람이 나간 뒤에도 묻던 일을 이어 감
    function resume(s) {
      const q = s.pend; if (q.k === "guard") { if (!s.players[q.seat].alive || !s.players[q.for].alive) next(s, q.x); return; }
      if (q.k === "parity") { q.wait = q.wait.filter((k) => s.players[k].alive); return parity(s, q); }
      if (q.k === "target") { s.pend = null; play(s, { id: q.card, seat: s.turn, blocked: [] }); }
    }
    return { FX, ACT, open, draw, moves, fallback, release, resume, holds, spend };
  }
  const X = { make };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).chanceFx = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
