// 복사본 — 고치지 말 것. 원본: assets/marble/js/yongwon.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 용원 맵만의 규칙 (순수 함수, engine.js 가 자기 계산 함수 h 를 넘겨 만듦). 숫자는 economy.js, 칸은 maps.js, 화면은 town.js · app.js, 결정과 까닭은 docs/marble/RULES.md
 *   market 용원어시장: 통발(판 위 한 칸에 놓음)과 갈매기(상대 한 명에게 보냄) 중 하나 · s.traps = [{ o 주인, t 칸 }] · s.gull = { on 따라다니는 사람, by 보낸 사람, left 남은 차례 }
 *   claw 인형뽑기: 화면이 잰 집게의 어긋남(off 0~100)으로 상금 · capsule 문방구 뽑기: 화면에서 손잡이를 돌리면 아이템 하나(점술가 능력이 나오면 속이 보이는 셋 중 하나) → p.items(두 개까지, 빈 목록은 두지 않음) · flea 벼룩시장: 가게를 맞바꾸고 차액을 주고받음
 *   play 미니게임: 멈춘 사람이 놀이를 고르고(k play) 살아 있는 모두가 함께 겨룸(k match · wait 아직 안 한 사람 · got 저마다의 값). 1등이 구슬 하나(p.marbles), economy.js 의 play.goal 개면 승리(victory.js 의 marble)
 *   아이템은 내 차례에 주사위를 던지기 전에 씀(우산만 통행료를 낼 때). s.locks = [{ t, o 주인, until }](주인이 바뀌면 풀림)
 *   통발의 자리는 상태에 그대로 있고 화면이 주인에게만 보여 줌(engine.js 처럼 숨길 정보를 따로 두지 않음)
 */
(function (root) {
  const node = typeof module === "object" && module.exports, need = (n) => (node ? require("./" + n + ".js") : root.CM[n]), E = need("economy"), PG = need("games");
  const PLAY0 = E.play, PL = () => E.play || PLAY0; // 예전 숫자 묶음(pack.js)으로 이어 하는 판에는 play 가 없음
  function make(h) {
    const { bad, log, ask, done, give, won } = h, foes = (s, k) => s.players.map((_, i) => i).filter((i) => s.players[i].alive && h.teamOf(s, i) !== h.teamOf(s, k));
    const items = (s, k) => s.players[k].items || [], holds = (s, k, id) => items(s, k).includes(id);
    function drop(s, k, id) { const p = s.players[k], a = items(s, k).slice(); a.splice(a.indexOf(id), 1); if (a.length) p.items = a; else delete p.items; }

    /* ---------- 어시장 ---------- */
    const spots = (s) => h.TILES.map((t) => t.i).filter((i) => !h.TILES[i].corner && i !== s.players[s.turn].pos);
    function market(s) { ask(s, { k: "fish", tiles: spots(s), who: foes(s, s.turn) }); }
    // 도착한 칸의 통발. 가진 만큼만 내고 파산하지 않음
    function snare(s) {
      const k = s.turn, p = s.players[k], x = (s.traps || []).find((v) => v.t === p.pos && s.players[v.o].alive && h.teamOf(s, v.o) !== h.teamOf(s, k)); if (!x) return;
      s.traps = s.traps.filter((v) => v !== x); if (!s.traps.length) delete s.traps; const amt = Math.min(p.cash, E.fish.trap); give(s, k, -amt); give(s, x.o, amt); log(s, "snare", { p: k, to: x.o, t: x.t, amt });
    }
    // 같은 칸에 다른 사람이 서면 갈매기가 옮겨 감(보낸 편에게는 가지 않음)
    function gullMove(s) {
      const g = s.gull, k = s.turn; if (!g) return; const at = s.players[k].pos, ok = (i) => i !== g.on && s.players[i].alive && s.players[i].pos === at && h.teamOf(s, i) !== h.teamOf(s, g.by);
      const to = g.on === k ? s.players.findIndex((_, i) => ok(i)) : s.players[g.on].pos === at && ok(k) ? k : -1; if (to < 0) return; const from = g.on; g.on = to; log(s, "gullmove", { p: to, from, by: g.by });
    }
    function gullBite(s) {
      const g = s.gull; if (!g || g.on !== s.turn) return; const amt = Math.min(s.players[g.on].cash, E.fish.gull[E.fish.gull.length - g.left]); g.left--; give(s, g.on, -amt); give(s, g.by, amt); log(s, "gullbite", { p: g.on, to: g.by, amt, left: g.left }); if (!g.left) delete s.gull;
    }
    function gone(s, k) { // 파산 · 나감
      delete s.players[k].items; if (s.gull && (s.gull.on === k || s.gull.by === k)) delete s.gull; if (s.traps) { s.traps = s.traps.filter((x) => x.o !== k); if (!s.traps.length) delete s.traps; }
    }

    /* ---------- 문방구 뽑기 ---------- */
    function capsule(s) {
      const k = s.turn; if (items(s, k).length >= E.items.max) { give(s, k, E.items.full); log(s, "bagfull", { p: k, amt: E.items.full }); return done(s); }
      const omen = h.perk(s, k, "omen"), see = omen && s.rnd() < omen ? [0, 1, 2].map(() => roll(s, k)) : null; ask(s, { k: "capsule", ...(see && { see }) }); // 점술가: 캡슐 안이 보임
    }
    const roll = (s, k) => { const a = E.items.list.filter((id) => !holds(s, k, id)); return a[Math.min(a.length - 1, Math.floor(s.rnd() * a.length))]; };

    /* ---------- 벼룩시장 ---------- */
    const shop = (s, i) => h.isCity(i) && s.own[i].lv < 4 && !locked(s, i), gap = (s, mine, t) => h.invested(t, s.own[t].lv) - h.invested(mine, s.own[mine].lv); // 0 보다 크면 내가, 작으면 상대가 냄
    const fair = (s, mine, t) => { const d = gap(s, mine, t); return d > 0 ? s.players[s.turn].cash >= d : s.players[s.own[t].o].cash >= -d; };
    function flea(s) {
      const mine = h.tilesOf(s, s.turn).filter((i) => shop(s, i)), all = foes(s, s.turn).flatMap((k) => h.tilesOf(s, k)).filter((i) => shop(s, i)), a = mine.filter((m) => all.some((t) => fair(s, m, t)));
      if (!a.length) { log(s, "noflea", { p: s.turn }); return done(s); } ask(s, { k: "flea", pick: "pair", mine: a, tiles: all.filter((t) => a.some((m) => fair(s, m, t))) });
    }
    const locked = (s, i) => (s.locks || []).some((x) => x.t === i && s.own[i] && s.own[i].o === x.o);
    function expire(s) { if (s.locks) { s.locks = s.locks.filter((x) => x.until > s.round); if (!s.locks.length) delete s.locks; } }

    /* ---------- 미니게임 ---------- */
    function play(s) { ask(s, { k: "play", list: PL().list.slice() }); }
    // 컴퓨터는 바로 하고, 사람을 기다림. 다 끝나면 가장 잘한 한 사람(같으면 멈춘 사람부터 차례 순서로 앞)이 구슬을 받음
    function match(s, q) {
      q.wait = q.wait.filter((k) => s.players[k].alive); if (q.wait.length) { q.seat = q.wait[0]; return ask(s, q); }
      const g = PG.GAMES[q.game], who = q.all.filter((k) => s.players[k].alive).map((k) => ({ p: k, v: q.got[k] || 0 })), top = who.reduce((a, b) => (g.score(b.v) > g.score(a.v) ? b : a)), won = g.score(top.v) > 0 ? top.p : null;
      s.pend = null; if (won != null) s.players[won].marbles = (s.players[won].marbles || 0) + 1; log(s, "match", { p: s.turn, game: q.game, who, won, ...(won != null && { got: s.players[won].marbles }) }); done(s);
    }

    const LAND = {
      market, capsule, flea, play,
      claw(s) { if (s.players[s.turn].cash < E.claw.cost) { log(s, "nobet", { p: s.turn, bet: E.claw.cost }); return done(s); } ask(s, { k: "claw", cost: E.claw.cost }); },
    };
    const ACT = {
      play(s, m) {
        const q = s.pend, n = s.players.length; if (!q.list.includes(m.game)) bad("놀이를 하나 골라 주세요."); const all = s.players.map((_, i) => (s.turn + i) % n).filter((k) => s.players[k].alive), got = {}, com = (k) => s.players[k].kind === "com";
        all.filter(com).forEach((k) => { got[k] = PG.clean(m.game, PG.GAMES[m.game].bot(s.rnd)); }); log(s, "play", { p: s.turn, game: m.game }); match(s, { k: "match", game: m.game, sec: PL().sec, id: s.seq, seed: Math.floor(s.rnd() * 1e6), all, wait: all.filter((k) => !com(k)), got });
      },
      match(s, m, rnd, seat, late) { // late: 시간이 지남 → 아직 안 한 사람은 0
        const q = s.pend; if (late) { q.wait = []; return match(s, q); } q.got[seat] = PG.clean(q.game, m.v); q.wait = q.wait.filter((k) => k !== seat); match(s, q);
      },
      fish(s, m) {
        const q = s.pend, k = s.turn;
        if (m.how === "trap") { if (!q.tiles.includes(m.t)) bad("통발을 놓을 수 없는 칸이에요."); s.traps = (s.traps || []).filter((x) => x.o !== k).concat({ o: k, t: m.t }); log(s, "trap", { p: k }); }
        else if (m.how === "gull") { if (!q.who.includes(m.to)) bad("보낼 수 없는 사람이에요."); s.gull = { on: m.to, by: k, left: E.fish.gull.length }; log(s, "gull", { p: k, to: m.to }); }
        else bad("통발과 갈매기 중에 골라 주세요."); s.pend = null; done(s);
      },
      claw(s, m) {
        const C = E.claw, off = Number.isFinite(+m.off) && m.off != null ? Math.max(0, Math.min(100, Math.round(Math.abs(+m.off)))) : 100, luck = h.perk(s, s.turn, "luck"), hit = C.steps.find(([w]) => off <= w * (1 + luck)), amt = hit ? hit[1] : 0; // 승부사: 맞는 폭이 넓어짐
        s.pend = null; give(s, s.turn, amt - C.cost); log(s, "claw", { p: s.turn, off, cost: C.cost, amt }); done(s);
      },
      capsule(s, m) {
        const q = s.pend, k = s.turn; if (![0, 1, 2].includes(m.pick)) bad("캡슐을 하나 골라 주세요."); const id = q.see ? q.see[m.pick] : roll(s, k); s.pend = null;
        if (id === "choco") { give(s, k, E.items.choco); log(s, "item", { p: k, id, amt: E.items.choco }); return done(s); } s.players[k].items = items(s, k).concat(id); log(s, "item", { p: k, id, pick: m.pick }); done(s);
      },
      flea(s, m) {
        const q = s.pend, k = s.turn; if (!q.mine.includes(m.mine) || !q.tiles.includes(m.t)) bad("바꿀 가게를 골라 주세요."); if (!fair(s, m.mine, m.t)) bad("차액을 낼 돈이 모자라요.");
        const to = s.own[m.t].o, d = gap(s, m.mine, m.t); give(s, k, -d); give(s, to, d); s.pend = null; log(s, "flea", { p: k, to, t: m.t, mine: m.mine, amt: d }); h.swap(s, m.t, m.mine); done(s);
      },
    };
    const grab = (s, i) => Math.min(E.items.hand.max, won(s.players[i].cash * E.items.hand.rate));
    // 아이템마다 고를 수 있는 것: { tiles } 칸 · { who } 사람 · { steps } 칸 수. 그냥 쓰는 것은 {} · 쓸 수 없으면 null
    function choices(s, k, id) {
      const own = h.tilesOf(s, k).filter(h.isCity), or = (o, a) => (a.length ? o : null);
      if (id === "scooter") return { steps: E.items.scooter }; if (id === "balloon") { const who = foes(s, k).filter((i) => s.players[i].pos > 0 && !s.players[i].fly); return or({ who }, who); }
      if (id === "top") return s.spin ? null : {}; if (id === "yoyo") { const n = Math.min(E.items.yoyo, s.players[k].pos - 1); return n > 0 ? { steps: n } : null; } // 출발점으로는 안 물러남
      if (id === "ttakji") { const who = foes(s, k).filter((i) => items(s, i).length); return or({ who }, who); } if (id === "hand") { const who = foes(s, k).filter((i) => grab(s, i) > 0); return or({ who }, who); }
      if (id === "block") { const tiles = own.filter((i) => s.own[i].lv < 3 && h.unlocked(s, k, s.own[i].lv + 1)); return or({ tiles }, tiles); } // 랜드마크로는 안 올라감
      if (id === "lock") { const tiles = own.filter((i) => s.own[i].lv < 4 && !locked(s, i)); return or({ tiles }, tiles); } if (id === "horn") { const tiles = own.filter((i) => !(i in s.x2)); return or({ tiles }, tiles); } return null;
    }
    function useItem(s, m) { // 주사위를 던지기 전에만
      const k = s.turn, id = m.id; if (s.phase !== "roll" || !holds(s, k, id)) bad("지금은 쓸 수 없는 아이템이에요."); const c = choices(s, k, id); if (!c) bad("지금은 쓸 곳이 없어요.");
      if (c.tiles && !c.tiles.includes(m.t)) bad("고를 수 없는 가게예요."); if (c.who && !c.who.includes(m.to)) bad("고를 수 없는 사람이에요."); if (c.steps && !(Number.isInteger(m.n) && m.n >= 1 && m.n <= c.steps)) bad("갈 칸 수를 골라 주세요.");
      drop(s, k, id); log(s, "useitem", { p: k, id, ...(c.tiles && { t: m.t }), ...(c.who && { to: m.to }), ...(c.steps && { steps: m.n }) });
      if (id === "scooter") { s.again = false; s.dbl = 0; return h.walk(s, m.n, "jump"); }
      if (id === "yoyo") { const p = s.players[k], from = p.pos; s.again = false; s.dbl = 0; p.pos = from - m.n; log(s, "yoyo", { p: k, from, t: p.pos }); return h.land(s); } if (id === "top") s.spin = 1;
      if (id === "ttakji") { const a = items(s, m.to), got = a[Math.min(a.length - 1, Math.floor(s.rnd() * a.length))]; drop(s, m.to, got); s.players[k].items = items(s, k).concat(got); log(s, "snatch", { p: k, to: m.to, id: got }); }
      if (id === "hand") { const amt = grab(s, m.to); give(s, m.to, -amt); give(s, k, amt); log(s, "grab", { p: k, to: m.to, amt }); }
      if (id === "block") { s.own[m.t].lv++; log(s, "rise", { p: k, t: m.t, lv: s.own[m.t].lv, toy: 1 }); }
      if (id === "lock") s.locks = (s.locks || []).concat({ t: m.t, o: k, until: s.round + E.items.rounds }); if (id === "horn") s.x2[m.t] = s.round + E.items.rounds;
      if (id === "balloon") { const p = s.players[m.to], from = p.pos; p.pos = Math.max(0, from - E.items.balloon); log(s, "splash", { p: k, to: m.to, from, t: p.pos }); } // 출발점 뒤로는 안 밀림(월급을 두 번 받지 않게)
    }
    const umbrella = (s) => { drop(s, s.turn, "umbrella"); log(s, "useitem", { p: s.turn, id: "umbrella", t: s.players[s.turn].pos }); };
    function fallback(s) { // 시간이 지났을 때
      const q = s.pend; if (q.k === "fish") return { k: "fish", how: "gull", to: q.who.slice().sort((a, b) => s.players[b].cash - s.players[a].cash)[0] };
      if (q.k === "claw" || q.k === "flea") return { k: "pass" }; if (q.k === "capsule") return { k: "capsule", pick: 0 }; if (q.k === "play") return { k: "play", game: q.list[s.seq % q.list.length] }; if (q.k === "match") return { k: "match", v: 0 }; return null;
    }
    // 고르는 사이 다른 사람이 나감 → 고를 것을 다시 만듦
    function left(s) { const k = s.pend.k; if (k === "match") { match(s, s.pend); return true; } if (k === "play") return true; if (k !== "fish" && k !== "flea") return false; s.pend = null; (k === "fish" ? market : flea)(s); return true; }
    return { LAND, ACT, snare, gullMove, gullBite, gone, expire, locked, holds, choices, useItem, umbrella, fallback, left, gap, fair, grab };
  }
  const X = { make };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).yongwon = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
