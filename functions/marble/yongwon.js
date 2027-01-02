// 복사본 — 고치지 말 것. 원본: assets/marble/js/yongwon.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 용원 맵만의 규칙 (순수 함수, engine.js 가 자기 계산 함수 h 를 넘겨 만듦). 숫자는 economy.js, 칸은 maps.js, 화면은 town.js · app.js, 결정과 까닭은 docs/marble/RULES.md
 *   market 용원어시장: 통발(아무 칸에나 한 번에 fish.traps 개까지)과 갈매기(상대 한 명에게 보냄) 중 하나 · s.traps = [{ o 주인, t 칸 }] · s.gull = { on 따라다니는 사람, by 보낸 사람, left 남은 차례 }
 *   claw 인형뽑기: 놓인 인형 q.dolls = [[종류, 자리 0~100]], 사람이 집게를 내린 자리 x 를 보내면 그 아래 인형과 확률로 판정(뽑혔는지는 규칙이 정함) · capsule 캡슐뽑기: 화면에서 손잡이를 돌리면 아이템 하나(점술가 능력이 나오면 속이 보이는 셋 중 하나) → p.items(두 개까지, 빈 목록은 두지 않음) · flea 벼룩시장: 가게를 맞바꾸고 차액을 주고받음
 *   play 미니게임: 놀이 하나가 저절로 뽑히고(기록 play) 살아 있는 모두가 함께 겨룸(k match · wait 아직 안 한 사람 · got 저마다의 값). 1등이 구슬 하나(p.marbles), victory.js 의 goal(s) 개면 승리(victory.js 의 marble)
 *   아이템은 내 차례에 주사위를 던지기 전에 씀(우산만 통행료를 낼 때). s.locks = [{ t, o 주인, until }](주인이 바뀌면 풀림)
 *   통발의 자리는 상태에 그대로 있고 화면이 주인에게만 보여 줌(engine.js 처럼 숨길 정보를 따로 두지 않음)
 */
(function (root) {
  const node = typeof module === "object" && module.exports, need = (n) => (node ? require("./" + n + ".js") : root.CM[n]), E = need("economy"), PG = need("games"), W = need("com");
  const POL0 = E.clubs && E.clubs.policy, PLAY0 = E.play, PL = () => E.play || PLAY0, CLAW0 = E.claw, CL = () => (E.claw.prize ? E.claw : CLAW0); // 예전 숫자 묶음(pack.js)으로 이어 하는 판에는 play 가 없음
  function make(h) {
    const { bad, log, ask, done, give, won } = h, foes = (s, k) => s.players.map((_, i) => i).filter((i) => s.players[i].alive && h.teamOf(s, i) !== h.teamOf(s, k));
    const items = (s, k) => s.players[k].items || [], holds = (s, k, id) => items(s, k).includes(id);
    function drop(s, k, id) { const p = s.players[k], a = items(s, k).slice(); a.splice(a.indexOf(id), 1); if (a.length) p.items = a; else delete p.items; }

    /* ---------- 어시장 ---------- */
    const spots = (s) => h.TILES.map((t) => t.i).filter((i) => !h.TILES[i].corner && i !== s.players[s.turn].pos);
    function market(s) { ask(s, { k: "fish", tiles: spots(s), who: foes(s, s.turn) }); }
    // 도착한 칸의 통발. 가진 만큼만 내고 파산하지 않음
    const trapFee = (s) => (s.players.length === 2 ? E.fish.trapPair : s.players.length === 4 && !s.opt.team ? E.fish.trapQuad : 0) || E.fish.trap; // 통발 하나에 받는 돈
    const gullFee = () => E.fish.gull; // 갈매기가 차례마다 물어 오는 돈
    function snare(s, k = s.turn) {
      const p = s.players[k], x = (s.traps || []).find((v) => v.t === p.pos && s.players[v.o].alive && h.teamOf(s, v.o) !== h.teamOf(s, k)); if (!x) return;
      s.traps = s.traps.filter((v) => v !== x); if (!s.traps.length) delete s.traps; const amt = Math.min(p.cash, trapFee(s)); give(s, k, -amt); give(s, x.o, amt); log(s, "snare", { p: k, to: x.o, t: x.t, amt });
    }
    // 같은 칸에 다른 사람이 서면 갈매기가 옮겨 감(보낸 편에게는 가지 않음)
    function gullMove(s, k = s.turn) {
      const g = s.gull; if (!g) return; const at = s.players[k].pos, ok = (i) => i !== g.on && s.players[i].alive && s.players[i].pos === at && h.teamOf(s, i) !== h.teamOf(s, g.by);
      const to = g.on === k ? s.players.findIndex((_, i) => ok(i)) : s.players[g.on].pos === at && ok(k) ? k : -1; if (to < 0) return; const from = g.on; g.on = to; log(s, "gullmove", { p: to, from, by: g.by });
    }
    function gullBite(s) {
      const g = s.gull; if (!g || g.on !== s.turn) return; const amt = Math.min(s.players[g.on].cash, gullFee(s)[gullFee(s).length - g.left]); g.left--; give(s, g.on, -amt); give(s, g.by, amt); log(s, "gullbite", { p: g.on, to: g.by, amt, left: g.left }); if (!g.left) delete s.gull;
    }
    function gone(s, k) { // 파산 · 나감
      delete s.players[k].items; if (s.rule && s.rule.by === k) delete s.rule; if (s.digs) { s.digs = s.digs.filter((x) => x.o !== k); if (!s.digs.length) delete s.digs; } if (s.ads) { s.ads = s.ads.filter((x) => x.o !== k); if (!s.ads.length) delete s.ads; } delete s.players[k].vote; delete s.players[k].policy; ["web", "half", "nap", "ice", "leech", "toxin", "dash"].forEach((x) => delete s.players[k][x]); s.players.forEach((p) => { if (p.leech && p.leech.by === k) delete p.leech; }); if (s.bans) { s.bans = s.bans.filter((x) => x.o !== k); if (!s.bans.length) delete s.bans; } if (s.gull && (s.gull.on === k || s.gull.by === k)) delete s.gull; if (s.traps) { s.traps = s.traps.filter((x) => x.o !== k); if (!s.traps.length) delete s.traps; }
    }

    /* ---------- 캡슐뽑기 ---------- */
    function capsule(s) {
      const k = s.turn; if (items(s, k).length >= E.items.max) { give(s, k, E.items.full); log(s, "bagfull", { p: k, amt: E.items.full }); return done(s); }
      const omen = h.perk(s, k, "omen"), see = omen && s.rnd() < omen ? [0, 1, 2].map(() => roll(s, k)) : null; ask(s, { k: "capsule", ...(see && { see }) }); // 점술가: 캡슐 안이 보임
    }
    const ODD = (id) => (E.items.odds && E.items.odds[id]) || 10;
    const roll = (s, k) => { const a = E.items.list.filter((id) => !holds(s, k, id)); const top = h.gain(s, k, "gold"), rich = top ? a.filter((id) => E.items.gold.includes(id)) : []; if (rich.length) { const sum = (l) => l.reduce((n, id) => n + ODD(id), 0), g = sum(rich) / sum(a), now = Math.min(1, g + top); let r = s.rnd(); const pool = r < now ? rich : a.filter((id) => !rich.includes(id)); r = (r < now ? r / now : (r - now) / (1 - now)) * sum(pool); for (const id of pool) { r -= ODD(id); if (r < 0) return id; } return pool[pool.length - 1]; } /* 도깨비 식당: 황금 캡슐이 나올 확률에 그대로 더함 */ let v = s.rnd() * a.reduce((n, id) => n + ODD(id), 0); for (const id of a) { v -= ODD(id); if (v < 0) return id; } return a[a.length - 1]; };

    /* ---------- 벼룩시장 ---------- */
    const shop = (s, i) => h.isCity(i) && s.own[i].lv < 4 && !locked(s, i), gap = (s, mine, t) => h.invested(t, s.own[t].lv) - h.invested(mine, s.own[mine].lv); // 0 보다 크면 내가, 작으면 상대가 냄
    const fair = (s, mine, t) => { const d = gap(s, mine, t); return d > 0 ? s.players[s.turn].cash >= d : s.players[s.own[t].o].cash >= -d; };
    function flea(s) {
      const mine = h.tilesOf(s, s.turn).filter((i) => shop(s, i)), all = foes(s, s.turn).flatMap((k) => h.tilesOf(s, k)).filter((i) => shop(s, i)), a = mine.filter((m) => all.some((t) => fair(s, m, t)));
      if (!a.length) { log(s, "noflea", { p: s.turn }); return done(s); } ask(s, { k: "flea", pick: "pair", mine: a, tiles: all.filter((t) => a.some((m) => fair(s, m, t))) });
    }
    const locked = (s, i) => (s.locks || []).some((x) => x.t === i && s.own[i] && s.own[i].o === x.o);
    function expire(s) { if (s.locks) { s.locks = s.locks.filter((x) => x.until > s.round); if (!s.locks.length) delete s.locks; } if (s.bans) { s.bans = s.bans.filter((x) => x.until > s.round); if (!s.bans.length) delete s.bans; } if (s.ads) { s.ads = s.ads.filter((x) => x.until > s.round); if (!s.ads.length) delete s.ads; } }

    /* ---------- 동아리(characters.js 의 CLUBS) ---------- */
    // 학생자치회의 정책(사용자 2027-01-02 「한 바퀴 도는 중에 실시여부 정할 스 있게하자 … 라운드 수는 제한되고, 한바퀴돌면 새로운 정책이야」 「정책은 랜덤으로 2개 뜨고 선택이야」)
    //   p.policy = [좋은 것, 힘든 것](만렙은 셋): 경기를 시작할 때 받고, 용원초를 지날 때마다 새로 받음(안 쓴 것은 사라짐). 0 = 이번 바퀴 것을 이미 실시함. 내 차례에 주사위를 던지기 전에 하나만 실시
    //   s.rule = { id, by 실시한 사람, lv 세기, left 남은 라운드, out 그 사람은 빠짐(예전에 시작한 판만) }. 그 사람의 차례가 돌아올 때마다 한 라운드씩 줄어듦. 한 번에 하나만
    const halted = (s, k, id) => !!s.rule && s.rule.id === id && !(s.rule.out && s.rule.by === k);
    const polOf = () => (E.clubs && E.clubs.policy) || POL0 /* 예전 숫자 묶음으로 이어 하는 판 */, ONCE = ["gift", "bonus", "fee", "seize"]; // 바로 끝나는 것
    const might = (s, k) => Math.max(1, Math.min(4, h.lapOf(s, k))), force = (id, lv) => polOf()[id][lv - 1], lasts = (id, lv) => (ONCE.includes(id) ? 0 : id === "nobuild" || id === "nocap" ? force(id, lv) : polOf().rounds); // 정책의 세기 = 실시한 사람의 레벨
    const ruleOf = (s, k, id) => (halted(s, k, id) ? force(id, s.rule.lv || 3) : 0); // 그 사람에게 걸린 정책의 값(없으면 0). lv 가 없으면 세기가 생기기 전에 시작한 판(절반 · 두 배)
    function deal(s, k, hush) { const P = polOf(), a = [one(s, P.good), one(s, P.bad)]; if (h.perk(s, k, "choice")) { const x = one(s, P.good.concat(P.bad).filter((id) => !a.includes(id))); a.splice(P.good.includes(x) ? 1 : 2, 0, x); } /* 만렙은 셋(좋은 것부터) */ s.players[k].policy = a; if (!hush) log(s, "policy", { p: k, list: s.players[k].policy }); }
    function vote(s) { const k = s.turn; delete s.players[k].vote; return plan(s); }
    function open(s) { s.players.forEach((_, k) => { if (h.perk(s, k, "agenda")) deal(s, k, 1); }); } // 경기를 시작할 때
    const policies = (s, k) => (s.phase === "roll" && s.turn === k && h.perk(s, k, "agenda") ? s.players[k].policy || [] : []).filter((id) => !s.rule || s.rule.by === k || ONCE.includes(id)); // 지금 실시할 수 있는 것. 내가 실시한 정책은 새 정책으로 바꿀 수 있음
    function policy(s, m) { const k = s.turn; if (!policies(s, k).includes(m.id)) bad(s.rule ? "지금 정책이 끝나야 새 정책을 실시할 수 있어요." : "지금은 실시할 수 없는 정책이에요."); s.players[k].policy = 0; enact(s, k, m.id); }
    const actFee = (s, k) => ((s.players.length === 2 && polOf().wagePair) || polOf().wage || 0) * foes(s, k).length; // 회장 활동비: 상대 수만큼
    function enact(s, k, id) {
      const lv = might(s, k), v = force(id, lv), left = lasts(id, lv), who = s.players.map((_, i) => i).filter((i) => s.players[i].alive); amt = actFee(s, k); log(s, "agenda", { p: k, id, lv, ...(left && { left }), ...(amt && { amt }) }); give(s, k, amt);
      if (id === "gift") who.forEach((i) => { for (let n = 0; n < v; n++) { if (items(s, i).length >= E.items.max) { give(s, i, E.items.full); log(s, "gift", { p: i, amt: E.items.full }); } else { const x = roll(s, i); s.players[i].items = items(s, i).concat(x); log(s, "gift", { p: i, id: x }); } } });
      else if (id === "seize") { const all = who.map((i) => { const ids = []; while (ids.length < v && items(s, i).length) { const x = one(s, items(s, i)); drop(s, i, x); ids.push(x); } return { p: i, ids }; }).filter((x) => x.ids.length); log(s, "strip", { p: k, all }); }
      else if (id === "bonus" || id === "fee") { const all = who.map((i) => ({ p: i, amt: id === "bonus" ? v : -Math.min(s.players[i].cash, v) })).filter((x) => x.amt); all.forEach((x) => give(s, x.p, x.amt)); log(s, "allot", { p: k, id, v, all }); } // 회비는 가진 만큼만(파산하지 않음)
      else s.rule = { id, by: k, lv, left };
    }
    const payMul = (s, k) => 1 + ruleOf(s, k, "raise") - ruleOf(s, k, "cut"), buildMul = (s, k) => 1 - ruleOf(s, k, "cheap") + ruleOf(s, k, "costly"); // 용돈 · 건축비에 곱하는 수
    // 로봇코딩부 만렙: s.digs = [{ t, o 주인, lv 지금 단계, to 새 단계, until }]. 한 사람에 한 곳. 주인이나 단계가 바뀌면 취소, 공사 중 통행료는 지금 단계 그대로
    const digOf = (s, i) => (s.digs || []).find((x) => x.t === i && s.own[i] && s.own[i].o === x.o && s.own[i].lv === x.lv);
    function plan(s) { const k = s.turn; if (halted(s, k, "nobuild") && h.perk(s, k, "robot")) log(s, "deny", { p: k, why: "rule" }); const tiles = halted(s, k, "nobuild") || (s.digs || []).some((x) => x.o === k && digOf(s, x.t)) ? [] : h.tilesOf(s, k).filter((i) => h.isCity(i) && s.own[i].lv < 4 && !banned(s, i) && h.unlocked(s, k, E.up(s.own[i].lv))); if (!h.perk(s, k, "robot") || !tiles.length) return done(s); ask(s, { k: "robot", tiles }); }
    function finish(s) { const a = (s.digs || []).filter((x) => digOf(s, x.t)), end = a.filter((x) => x.until <= s.round); s.digs = a.filter((x) => !end.includes(x)); if (!s.digs.length) delete s.digs; end.forEach((x) => { s.own[x.t].lv = x.to; log(s, "rise", { p: x.o, t: x.t, lv: x.to, robot: 1 }); }); }
    // 주인이 공사 중인 가게에 도착하거나 용원초에 멈추면 남은 라운드와 상관없이 공짜로 바로 완성(사용자 2027-01-01 「건설비 없이 공짜로 완성시키자」). 로봇은 다음에 용원초를 지날 때 다시 씀
    function hurry(s) { const k = s.turn, i = s.players[k].pos, x = (s.digs || []).find((v) => v.o === k && digOf(s, v.t)), home = h.place(i).type === "start"; if (!x || (!home && x.t !== i)) return; x.until = s.round; finish(s); if (home) delete s.players[k].vote; }
    function adjourn(s) { const k = s.turn; if (h.perk(s, k, "agenda") && s.players[k].policy == null) deal(s, k, 1); /* 이 규칙이 생기기 전에 시작한 판 */ if (s.rule && s.rule.by === k && !(--s.rule.left > 0)) { const id = s.rule.id; delete s.rule; log(s, "adjourn", { p: s.turn, id }); } }
    // 정책이 통행료에 곱하는 수: 할인이면 빠진 사람의 가게는 제값을 받고, 인상이면 빠진 사람은 제값만 냄
    const ruled = (s, i, seat) => { const r = s.rule; if (!r) return 1; const v = r.id === "half" || r.id === "twofold" ? force(r.id, r.lv || 3) : 0; if (r.id === "half") return r.out && s.own[i] && s.own[i].o === r.by ? 1 : 1 - v; return v && !(r.out && seat === r.by) ? v : 1; };
    // 용원방송부: s.ads = [{ t, o 주인, by 방송한 사람, until }]. 내 차례가 시작될 때 홍보 중인 가게가 없으면 확률로(무작위)
    const adOf = (s, i) => (s.ads || []).find((x) => x.t === i && s.own[i] && s.own[i].o === x.o && x.until > s.round);
    function onAir(s) {
      const k = s.turn, p = h.perk(s, k, "ad"); if (!p || (s.ads || []).some((x) => x.by === k && adOf(s, x.t))) return; const a = h.tilesOf(s, k).filter((i) => h.isCity(i) && !adOf(s, i)); if (!a.length || s.rnd() >= p) return;
      const tiles = [], n = h.perk(s, k, "spots") || 1, until = s.round + E.clubs.ad.rounds; while (a.length && tiles.length < n) tiles.push(...a.splice(Math.floor(s.rnd() * a.length), 1)); s.ads = (s.ads || []).filter((x) => x.by !== k).concat(tiles.map((t) => ({ t, o: k, by: k, until }))); log(s, "onair", { p: k, tiles, until });
    }
    const wide = (s, k, id) => +(h.perk(s, k, "wide") + h.gain(s, k, id)).toFixed(4); // 미니게임(play) · 인형뽑기(claw)의 성공 폭
    // 에코드림부: 내가 쓴 캡슐이 돌아옴(recycle). 만렙은 상대가 쓴 캡슐도(scoop). 이노스케는 빼앗은 캡슐이 들어올 자리를 남김. 이미 가진 캡슐은 안 주움
    function recycle(s, k, id) {
      const back = (i, p, room, from) => { if (!p || items(s, i).length >= room || holds(s, i, id) || s.rnd() >= p) return false; s.players[i].items = items(s, i).concat(id); log(s, "recycle", { p: i, id, ...(from != null && { from }) }); return true; };
      if (!back(k, h.perk(s, k, "recycle"), E.items.max - (id === "ttakji" ? 1 : 0))) foes(s, k).some((i) => back(i, h.perk(s, i, "scoop"), E.items.max, k));
    }
    const one = (s, a) => a[Math.min(a.length - 1, Math.floor(s.rnd() * a.length))], rich = (s, k) => foes(s, k).filter((i) => items(s, i).length);
    function pocket(s, k) { const r = E.clubs && ((s.players.length === 2 && E.clubs.pocketPair) || E.clubs.pocket); if (!r || s.map !== "yongwon" || h.charKind(s, k) !== "omen" || items(s, k).length >= E.items.max || s.rnd() >= r) return; const id = roll(s, k); s.players[k].items = items(s, k).concat(id); log(s, "wincap", { p: k, id, lap: 1 }); } // 마술공연부: 용원초를 지날 때 가끔 캡슐 하나
    function prize(s, k) { if (items(s, k).length >= E.items.max || s.rnd() >= h.perk(s, k, "prize")) return; const id = roll(s, k); s.players[k].items = items(s, k).concat(id); log(s, "wincap", { p: k, id }); } // 교실놀이부 만렙
    const canTrick = (s, k) => h.perk(s, k, "trick") && s.players[k].trick !== h.lapOf(s, k) && items(s, k).length && !halted(s, k, "nocap") ? rich(s, k) : []; // 마술공연부 만렙: 바꿀 수 있는 사람들
    // 내 캡슐 하나를 내놓으면 상대 캡슐 하나가 무작위로 나오고, 보고 나서 바꿀지 정함. 안 바꿔도 그 바퀴의 기회는 씀
    function trick(s, m) {
      const k = s.turn; if (s.phase !== "roll" || !canTrick(s, k).length) bad("지금은 바꿀 수 없어요."); if (!holds(s, k, m.id)) bad("내 캡슐을 골라 주세요.");
      const to = one(s, canTrick(s, k)), got = one(s, items(s, to)); s.players[k].trick = h.lapOf(s, k); ask(s, { k: "offer", id: m.id, to, got });
    }
    const sold = (s, to, amt) => { const up = won(amt * h.gain(s, to, "sold")); if (up > 0) { give(s, to, up); log(s, "bonus", { p: to, amt: up, why: "sold" }); } }; // 와니니: 은행이 더 줌

    /* ---------- 미니게임 ---------- */
    function play(s) { begin(s, one(s, PL().list)); } // 놀이는 고르지 않고 뽑음(사용자 2027-01-02 「미니게임은 고르는게 아니고 랜덤으로 정해지게 해줘」)
    function begin(s, game) {
      const n = s.players.length, seats = s.players.map((_, i) => (s.turn + i) % n), ghost = seats.filter((k) => haunt(s, k)), all = seats.filter((k) => s.players[k].alive).concat(ghost), got = {}, seed = Math.floor(s.rnd() * 1e6), com = (k) => s.players[k].kind === "com";
      all.filter(com).forEach((k) => { got[k] = PG.clean(game, PG.ease(game, PG.GAMES[game].bot(s.rnd, (W.LEVELS[s.players[k].level] || W.LEVELS.normal).hand.play, seed), wide(s, k, "play"))); }); log(s, "play", { p: s.turn, game }); match(s, { k: "match", game, sec: PL().sec, id: s.seq, seed, all, wait: all.filter((k) => !com(k)), got, ...(ghost.length && { ghost }), ...(all.some((k) => wide(s, k, "play")) && { wide: all.map((k) => [k, wide(s, k, "play")]).filter((x) => x[1]) }) });
    }
    // 컴퓨터는 바로 하고, 사람을 기다림. 다 끝나면 가장 잘한 한 사람(같으면 멈춘 사람부터 차례 순서로 앞)이 구슬을 받음
    // 파산한 사람(컴퓨터 · 나간 사람 · 자리를 비운 사람 빼고)도 같이 겨룸: 가장 잘하면 살아 있는 팀원이 구슬을 받고, 팀원이 없으면 아무도 못 받음. 기다리기만 하지 않게(사용자 2027-01-02 「아쉬운점 개선하고」)
    function haunt(s, k) { const p = s.players[k]; return !!E.play.ghost && !p.alive && p.kind !== "com" && !p.quit && !(p.away > 0); }
    function match(s, q) {
      const on = (k) => s.players[k].alive || ((q.ghost || []).includes(k) && !s.players[k].quit); q.wait = q.wait.filter(on); if (q.wait.length) { q.seat = q.wait[0]; return ask(s, q); }
      const g = PG.GAMES[q.game], who = q.all.filter(on).map((k) => ({ p: k, v: q.got[k] || 0 })), top = who.reduce((a, b) => (g.score(b.v) > g.score(a.v) ? b : a)), best = g.score(top.v) > 0 ? top.p : null, ghost = best != null && !s.players[best].alive ? best : null, mate = ghost == null ? -1 : s.players.findIndex((p) => p.alive && p.team === s.players[ghost].team), won = ghost == null ? best : mate < 0 ? null : mate;
      s.pend = null; if (won != null) s.players[won].marbles = (s.players[won].marbles || 0) + 1; log(s, "match", { p: s.turn, game: q.game, who, won, ...(ghost != null && { ghost }), ...(won != null && { got: s.players[won].marbles }) }); if (won != null && h.perk(s, won, "prize")) prize(s, won); done(s);
    }

    /* ---------- 인형뽑기 ---------- */
    // 인형을 섞어 빈틈 없이 고르게 늘어놓음. 폭은 잡히는 폭(half)의 두 배
    function rack(s) { const C = CL(), a = C.list.slice(), out = []; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(s.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (items(s, s.turn).length >= E.items.max || !C.belt) a.forEach((k, i) => { if (k === 3) a[i] = 2; }); const room = (C.belt ? C.belt.long : 100) - a.reduce((n, k) => n + C.half[k] * 2, 0), gap = room / (a.length + (C.belt ? 0 : 1)); let x = C.belt ? gap / 2 : gap; a.forEach((k) => { out.push([k, Math.round((x + C.half[k]) * 10) / 10, ...(k === 3 ? [roll(s, s.turn)] : [])]); x += C.half[k] * 2 + gap; }); return out; }
    // 벨트를 타고 ms 만큼 간 인형들의 자리(-25 ~ 125, 기계 안은 0 ~ 100). 화면(claw.js) · 컴퓨터(bot.js)도 이 셈을 씀
    const ride = (dolls, ms) => { const b = CL().belt, m = b ? (b.long - 100) / 2 : 0; return b ? dolls.map((d) => [d[0], Math.round(((d[1] + b.speed * ms / 1000) % b.long - m) * 10) / 10, ...d.slice(2)]) : dolls; };
    const far = (d, x) => Math.abs(d[1] - x) / CL().half[d[0]]; // 0 한가운데 ~ 1 끝
    const under = (dolls, x) => dolls.reduce((b, d, i) => (far(d, x) <= 1 && (b < 0 || far(d, x) < far(dolls[b], x)) ? i : b), -1); // 집게 아래 인형(없으면 -1)
    const grip = (d, x, luck = 0) => { const f = far(d, x); return Math.min(1, CL().odds[d[0]] * (1 + luck)) * (f <= .35 ? 1 : Math.max(0, (1 - f) / .65)); }; // 뽑힐 확률: 가운데 3분의 1은 그대로, 끝으로 갈수록 줄어듦

    const LAND = {
      market, capsule, flea, play,
      claw(s) { if (s.players[s.turn].cash < E.claw.cost) { log(s, "nobet", { p: s.turn, bet: E.claw.cost }); return done(s); } const w = wide(s, s.turn, "claw"), dolls = rack(s); ask(s, { k: "claw", cost: E.claw.cost, dolls, ...(E.claw.belt && { belt: 1 }), ...(w && { wide: w }) }); },
    };
    const ACT = {
      play(s, m) { if (!s.pend.list.includes(m.game)) bad("놀이를 하나 골라 주세요."); begin(s, m.game); }, // 고르던 때에 시작해 묻는 중이던 판만
      match(s, m, rnd, seat, late) { // late: 시간이 지남 → 아직 안 한 사람은 0
        const q = s.pend; if (late) { q.wait = []; return match(s, q); } q.got[seat] = PG.clean(q.game, m.v); q.wait = q.wait.filter((k) => k !== seat); match(s, q);
      },
      robot(s, m) { const k = s.turn; if (!s.pend.tiles.includes(m.t)) bad("공사할 가게를 골라 주세요."); const lv = s.own[m.t].lv, to = E.up(lv), left = E.clubs.dig[to]; s.pend = null; s.digs = (s.digs || []).filter((x) => x.o !== k).concat({ t: m.t, o: k, lv, to, until: s.round + left }); log(s, "dig", { p: k, t: m.t, to, left }); done(s); },
      agenda(s, m) { const q = s.pend, k = s.turn; if (!q.list.includes(m.id)) bad("정책을 하나 골라 주세요."); s.pend = null; enact(s, k, m.id); done(s); }, // 용원초에서만 고르던 때에 시작해 묻는 중이던 판만
      fish(s, m) {
        const q = s.pend, k = s.turn;
        if (m.how === "trap") { const n = E.fish.traps || 1, a = [...new Set(Array.isArray(m.tiles) ? m.tiles : [m.t])]; if (!a.length || a.length > n || !a.every((t) => q.tiles.includes(t))) bad("통발을 놓을 수 없는 칸이에요."); s.traps = (s.traps || []).filter((x) => x.o !== k).concat(a.map((t) => ({ o: k, t }))); log(s, "trap", { p: k, n: a.length }); }
        else if (m.how === "gull") { if (!q.who.includes(m.to)) bad("보낼 수 없는 사람이에요."); s.gull = { on: m.to, by: k, left: E.fish.gull.length }; log(s, "gull", { p: k, to: m.to }); }
        else bad("통발과 갈매기 중에 골라 주세요."); s.pend = null; done(s);
      },
      claw(s, m) {
        const q = s.pend, C = CL(), x = Number.isFinite(+m.x) && m.x != null ? Math.max(0, Math.min(100, Math.round(+m.x * 10) / 10)) : -99, k = s.turn, at = q.belt && Number.isFinite(+m.at) ? Math.max(0, Math.min(3e5, Math.round(+m.at))) : 0, raw = q.dolls || [[1, 50]], dolls = q.belt ? ride(raw, at + C.fall) : raw, i = under(dolls, x), won = i >= 0 && s.rnd() < grip(dolls[i], x, h.perk(s, k, "luck") + (q.wide || 0)), amt = won ? C.prize[dolls[i][0]] : 0, id = won && dolls[i][0] === 3 ? dolls[i][2] : null;
        s.pend = null; give(s, k, amt - q.cost); if (id) s.players[k].items = items(s, k).concat(id); log(s, "claw", { p: k, x, dolls: raw, i, cost: q.cost, amt, ...(q.belt && { at, near: i < 0 ? 9 : Math.round(far(dolls[i], x) * 100) / 100 }), ...(id && { id }) }); return id && choices(s, k, id) ? ask(s, { k: "usenow", id }) : done(s);
      },
      capsule(s, m) {
        const q = s.pend, k = s.turn; if (![0, 1, 2].includes(m.pick)) bad("캡슐을 하나 골라 주세요."); const id = q.see ? q.see[m.pick] : roll(s, k); s.pend = null;
        s.players[k].items = items(s, k).concat(id); log(s, "item", { p: k, id, pick: m.pick }); return choices(s, k, id) ? ask(s, { k: "usenow", id }) : done(s); // 뽑자마자 쓸 수 있음(사용자 2027-01-02 「캡슐뽑고 바로 쓰고싶음 써도 되게 해줘」). 지금 못 쓰는 캡슐은 묻지 않음
      },
      usenow(s, m) { const id = s.pend.id; if (m.skip) { s.pend = null; return done(s); } useItem(s, { ...m, id }, true); },
      offer(s, m) {
        const { id, to, got } = s.pend, k = s.turn; s.pend = null; s.phase = "roll"; if (!m.yes || !holds(s, to, got)) return log(s, "notrick", { p: k, to, got });
        drop(s, k, id); drop(s, to, got); s.players[k].items = items(s, k).concat(got); s.players[to].items = items(s, to).concat(id); log(s, "trick", { p: k, to, id, got });
      },
      twice(s, m) { const d = s.pend.see[m.pick]; if (m.pick !== 0 && m.pick !== 1) bad("둘 가운데 하나를 골라 주세요."); s.pend = null; h.go(s, d); },
      flea(s, m) {
        const q = s.pend, k = s.turn; if (!q.mine.includes(m.mine) || !q.tiles.includes(m.t)) bad("바꿀 가게를 골라 주세요."); if (!fair(s, m.mine, m.t)) bad("차액을 낼 돈이 모자라요.");
        const to = s.own[m.t].o, d = gap(s, m.mine, m.t); give(s, k, -d); give(s, to, d); s.pend = null; log(s, "flea", { p: k, to, t: m.t, mine: m.mine, amt: d }); h.swap(s, m.t, m.mine); done(s);
      },
    };
    // 미츠리: 그 사람에게서 가장 가까운 내 가게로 끌어와 통행료의 몫을 받음. 출발점은 넘지 않음(월급이 꼬이지 않게), 거리가 같으면 비싼 쪽. 낼 수 있는 만큼만
    function pull(s, k, i) { const at = s.players[i].pos, far = (t) => Math.abs(t - at), t = h.tilesOf(s, k).filter(h.isCity).sort((a, b) => far(a) - far(b) || h.due(s, b) - h.due(s, a))[0]; return t == null || s.players[i].fly ? null : { t, amt: Math.min(s.players[i].cash, won(h.due(s, t) * E.items.hand)) }; }
    // 아이템마다 고를 수 있는 것: { tiles } 칸 · { who } 사람 · { steps } 칸 수. 그냥 쓰는 것은 {} · 쓸 수 없으면 null
    const lib = () => h.TILES.findIndex((t) => t.type === "library");
    function choices(s, k, id) {
      if (halted(s, k, "nocap") || (id === "block" && halted(s, k, "nobuild"))) return null; const own = h.tilesOf(s, k).filter(h.isCity), or = (o, a) => (a.length ? o : null);
      if (id === "scooter" || id === "twice" || id === "castle") return {}; if (id === "dash") return s.players[k].dash ? null : {}; if (id === "toxin") { const who = foes(s, k).filter((i) => !s.players[i].toxin); return or({ who }, who); }
      if (id === "balloon") { const tiles = foes(s, k).flatMap((i) => h.tilesOf(s, i)).filter((i) => h.isCity(i) && s.own[i].lv < 4 && !locked(s, i) && half(s, i, k) <= s.players[k].cash); return or({ tiles }, tiles); }
      if (id === "cure") return ill(s, k).length ? {} : null; if (id === "top") return s.spin ? null : {}; if (id === "yoyo") return {};
      if (id === "ttakji") { const who = foes(s, k).filter((i) => items(s, i).length || (s.players[i].pos > 0 && !s.players[i].fly)); return or({ who }, who); } if (id === "hand") { const who = foes(s, k).filter((i) => pull(s, k, i)); return or({ who }, who); }
      if (id === "block") { const tiles = own.filter((i) => s.own[i].lv < 4 && !banned(s, i) && h.unlocked(s, k, E.up(s.own[i].lv))); return or({ tiles }, tiles); } // 랜드마크까지 됨(사용자 2027-01-01). 바퀴 수로 풀리는 것은 그대로
      if (id === "home") return s.players[k].pos ? {} : null; if (id === "bookmark") return lib() < 0 || s.players[k].pos === lib() ? null : {};
      const foe = foes(s, k); // 빌런은 상대 편에게만
      if (ONSIDE[id]) { const sides = [0, 1, 2, 3].filter((x) => (id === "vcool" ? foe.some((i) => rowed(s, i, x)) : foe.some((i) => line(s, i, id, x).length))); return or({ sides }, sides); }
      if (ONTILE[id]) { const tiles = foe.flatMap((i) => h.tilesOf(s, i)).filter((i) => weak(s, i, id)); return or({ tiles }, tiles); } if (id === "vhalf") return foe.some((i) => robbed(s, i)) ? {} : null; if (id === "vrain") return foe.some((i) => s.players[i].cash > 0) ? {} : null;
      if (id[0] === "v") { const who = foe.filter((i) => ({ vswap: !s.players[i].fly && s.players[i].pos !== s.players[k].pos, vweb: !s.players[i].web, vsleep: !s.players[i].nap, vleech: !s.players[i].leech })[id]); return or({ who }, who); }
      if (id === "lock") return own.some((i) => !locked(s, i)) ? {} : null; if (id === "horn") { const tiles = own.filter((i) => !(i in s.x2)); return or({ tiles }, tiles); } return null;
    }
    const RUNS = ["scooter", "twice", "yoyo", "home", "bookmark"]; // 쓰면 바로 움직이거나 더 묻는 것: 그 뒤는 도착한 칸이 이어 감
    function useItem(s, m, now) { spend(s, m, now); if (now && !RUNS.includes(m.id)) done(s); } // now = 방금 뽑은 캡슐을 그 자리에서
    function spend(s, m, now) { // 주사위를 던지기 전에만(now 는 예외)
      const k = s.turn, id = m.id; if ((s.phase !== "roll" && !now) || !holds(s, k, id)) bad("지금은 쓸 수 없는 캡슐이에요."); const c = choices(s, k, id); if (!c) bad("지금은 쓸 곳이 없어요.");
      if (c.tiles && !c.tiles.includes(m.t)) bad("고를 수 없는 가게예요."); if (c.who && !c.who.includes(m.to)) bad("고를 수 없는 사람이에요."); if (c.sides && !c.sides.includes(m.side)) bad("고를 수 없는 줄이에요.");
      if (now) s.pend = null; drop(s, k, id); log(s, "useitem", { p: k, id, ...(c.tiles && { t: m.t }), ...(c.who && { to: m.to }), ...(c.sides && { side: m.side }) }); recycle(s, k, id);
      if (id === "scooter") { s.again = false; s.dbl = 0; return ask(s, { k: "fly", fee: 0, bolt: 1 }); } // 원하는 칸 어디든(버스처럼 판에서 고름)
      if (id === "twice") return ask(s, { k: "twice", see: [h.dice(s), h.dice(s)] }); if (id === "dash") s.players[k].dash = 1; if (id === "toxin") { s.players[m.to].toxin = 1; log(s, "toxin", { p: k, to: m.to }); }
      if (id === "yoyo") { s.again = false; s.dbl = 0; return h.walk(s, 1 + Math.floor(s.rnd() * (h.TILES.length - 1)), "jump"); } /* 아무 칸으로나(사용자 2027-01-01). 앞으로 가는 셈이라 출발점을 지나면 월급 */
      if (id === "castle") return castle(s, k); if (id === "cure") purge(s, k); if (id === "top") s.spin = 1; if (id[0] === "v") return villain(s, k, id, m); if (id === "bookmark") { s.again = false; s.dbl = 0; return h.walk(s, (lib() - s.players[k].pos + h.TILES.length) % h.TILES.length, "jump"); } /* 카가야: 도서관으로. 용원초를 지나면 월급도 */ if (id === "home") { s.again = false; s.dbl = 0; return h.walk(s, h.TILES.length - s.players[k].pos, "jump"); }
      if (id === "ttakji" && items(s, m.to).length) { const a = items(s, m.to), got = a[Math.min(a.length - 1, Math.floor(s.rnd() * a.length))]; drop(s, m.to, got); s.players[k].items = items(s, k).concat(got); log(s, "snatch", { p: k, to: m.to, id: got }); }
      if (id === "hand") { const { t, amt } = pull(s, k, m.to), from = s.players[m.to].pos; s.players[m.to].pos = t; give(s, m.to, -amt); give(s, k, amt); log(s, "grab", { p: k, to: m.to, from, t, amt }); }
      if (id === "block") { s.own[m.t].lv = E.up(s.own[m.t].lv); log(s, "rise", { p: k, t: m.t, lv: s.own[m.t].lv, toy: 1 }); }
      if (id === "lock") s.locks = (s.locks || []).filter((x) => x.o !== k).concat(h.tilesOf(s, k).filter(h.isCity).map((t) => ({ t, o: k, until: s.round + E.items.rounds }))); if (id === "horn") s.x2[m.t] = s.round + E.items.rounds;
      if (id === "balloon") { const o = s.own[m.t], to = o.o, lv = o.lv, full = h.takeCost(s, m.t, k), amt = half(s, m.t, k); give(s, k, -amt); give(s, to, amt); log(s, "acquire", { p: k, t: m.t, to, amt, off: full - amt }); h.own(s, m.t, k, lv, amt); sold(s, to, amt); }
      if (id === "ttakji" && s.players[m.to].pos > 0 && !s.players[m.to].fly) { const p = s.players[m.to], from = p.pos; p.pos = Math.max(0, from - E.items.push); log(s, "splash", { p: k, to: m.to, from, t: p.pos }); } // 출발점 뒤로는 안 밀림(월급을 두 번 받지 않게)
    }
    // 캡슐로 자리가 옮겨진 사람이 그 칸에서 받는 것(사용자 2027-01-02 「자리 바꾸면 상대방이 옮긴자리의 효과를 받게해줘」): 통발 · 갈매기 · 상대 가게의 통행료. 자기 차례가 아니므로 고르거나 놀이를 하는 칸 · 월급 · 땅 사기는 없고, 돈은 가진 만큼만(땅을 팔거나 파산하지 않음)
    function touch(s, k) {
      snare(s, k); gullMove(s, k); const p = s.players[k], i = p.pos, o = s.own[i]; if (!o || h.teamOf(s, o.o) === h.teamOf(s, k)) return; const all = h.fare(s, i, k); if (all <= 0) return; if (s.players[o.o].ice) return log(s, "frozen", { p: k, to: o.o, t: i });
      const amt = Math.min(p.cash, all); delete p.toxin; if (amt <= 0) return; give(s, k, -amt); give(s, o.o, amt); log(s, "pay", { p: k, to: o.o, amt, why: "toll", t: i, moved: 1, ...(amt < all && { part: all }) });
    }
    // 무한성(사용자 2027-01-02 「캡슐 중에 무한성도 넣자. 쓰면 모두다 랜덤으로 위치 이동되는걸로」): 쓴 사람까지 모두 서로 다른 칸으로. 월급 없음, 버스를 기다리던 것은 취소. 그 뒤 쓴 사람부터 차례로 touch
    function castle(s, k) {
      const n = s.players.length, who = s.players.map((_, i) => (k + i) % n).filter((i) => s.players[i].alive), used = [], moves = who.map((i) => { const p = s.players[i], from = p.pos, to = one(s, h.TILES.map((x) => x.i).filter((x) => x !== from && !used.includes(x))); used.push(to); p.pos = to; delete p.fly; return [i, from, to]; });
      log(s, "castle", { p: k, moves }); who.forEach((i) => touch(s, i));
    }
    // 빌런: 겐야는 막고 그 빌런 캡슐을 가짐, 기유는 한 번 막기만(둘 다 있으면 겐야 먼저). 저절로 씀. 여럿을 때린 공격을 여럿이 겐야로 막으면 캡슐은 차례가 먼저 오는 한 사람만(u.got). 겐야를 쓴 자리에 들어가므로 가방은 넘치지 않음
    function guard(s, to, by, id, u) {
      if (holds(s, to, "mirror")) { drop(s, to, "mirror"); const got = !u.got; if (got) { u.got = 1; s.players[to].items = items(s, to).concat(id); } log(s, "mirror", { p: to, by, id, ...(got && { got: 1 }) }); return true; }
      if (holds(s, to, "umbrella")) { drop(s, to, "umbrella"); log(s, "foil", { p: to, by, id }); recycle(s, to, "umbrella"); return true; } const w = h.gain(s, to, "ward"); if (w && s.rnd() < w) { log(s, "ward", { p: to, by, id }); return true; } return false;
    }
    const weak = (s, i, id) => h.isCity(i) && s.own[i] && !locked(s, i) && (id === "vbreak" ? true : id === "vwipe" ? s.own[i].lv > 0 && s.own[i].lv < 4 : s.own[i].lv < 4 && !banned(s, i)); // 빌런이 건드릴 수 있는 가게(아카자만 랜드마크까지)
    const sideAt = (i) => Math.floor(i / (h.TILES.length / 4)), line = (s, to, id, side) => h.tilesOf(s, to).filter((i) => sideAt(i) === side && weak(s, i, id)), rowed = (s, i, side) => { const n = h.TILES.length / 4, p = s.players[i].pos, d = p - side * n; return !s.players[i].ice && ((d >= 0 && d <= n) || (side === 3 && p === 0)); } /* 그 줄에 선 사람(모서리는 양쪽 줄 모두) */, robbed = (s, i) => !s.players[i].nopay || items(s, i).length > 0; // 한 줄 = 모서리와 모서리 사이 여덟 칸(0 = 출발점 다음)
    const banned = (s, i) => (s.bans || []).some((x) => x.t === i && s.own[i] && s.own[i].o === x.o), ONTILE = { vbreak: 1, vban: 1 }, ONSIDE = { vcool: 1, vwipe: 1 };
    // 타마요(사용자 2027-01-01 「타마요 넣어줘」): 캡슐로 걸린 나쁜 효과를 모두 없앰. 이미 잃은 돈 · 캡슐 · 건물은 돌아오지 않고, 어시장의 갈매기 · 통발은 캡슐이 아니라 그대로
    const SICK = ["nap", "leech", "toxin", "web", "nopay"], ill = (s, k) => SICK.filter((x) => s.players[k][x]).concat((s.bans || []).some((x) => x.o === k) ? "bans" : []);
    function purge(s, k) { const off = ill(s, k), p = s.players[k], ice = p.ice; SICK.concat("ice").forEach((x) => delete p[x]); if (s.bans) { s.bans = s.bans.filter((x) => x.o !== k); if (!s.bans.length) delete s.bans; } log(s, "purge", { p: k, off, ...(ice && { ice: 1 }) }); }
    // k 가 to 를 때림. t 가게 · side 줄 · hits 한텐구의 분신 수
    function strike(s, k, to, id, { t, side, hits }) {
      const q = s.players[to], until = s.round + E.items.rounds, out = (d) => log(s, id, { p: k, to, ...d });
      if (id === "vwipe") { const tiles = line(s, to, id, side); 
        tiles.forEach((i) => { s.own[i].lv = E.down(s.own[i].lv); }); out({ tiles, side, lv: tiles.map((i) => s.own[i].lv) }); }
      if (id === "vbreak") { // 사용자 2027-01-01 「아카자는 랜드마크를 부술수 있어. 대신 랜드마크 부수면 땅은 그대로 주는거고, 그 전단계는 그냥 소유권까지 뺏자」: 건물은 늘 모두 부서짐. 랜드마크면 땅은 주인에게, 아니면 쓴 사람에게
        const o = s.own[t], keep = o.lv === 4, paid = Math.min(o.paid, h.invested(t, 0)); delete s.x2[t]; out({ t, paid, ...(!keep && { took: 1 }) }); if (keep) { o.lv = 0; o.paid = paid; } else { h.own(s, t, k, 0, paid); } }
      if (id === "vban") { s.bans = (s.bans || []).concat({ t, o: to, until }); out({ t, until }); }
      if (id === "vswap") { const p = s.players[k]; [p.pos, q.pos] = [q.pos, p.pos]; out({ a: p.pos, b: q.pos }); touch(s, to); } // 쓴 사람은 그 칸의 일이 없고(이어서 주사위를 던짐), 옮겨진 상대는 touch
      if (id === "vweb") { q.web = 1; out(); } if (id === "vsleep") { q.nap = 1; out(); } if (id === "vcool") { q.nap = q.ice = 1; out(); } if (id === "vleech") { q.leech = { by: k, left: E.items.leech.turns }; out({ left: q.leech.left }); }
      if (id === "vhalf") { const a = items(s, to), lost = a.length ? a[Math.min(a.length - 1, Math.floor(s.rnd() * a.length))] : null; q.nopay = 1; if (lost) drop(s, to, lost); out(lost ? { lost } : {}); } if (id === "vrain") { const amt = Math.min(q.cash, E.items.rain[0] * hits); give(s, to, -amt); give(s, k, amt); out({ amt, hits }); }
    }
    function villain(s, k, id, m) {
      const n = s.players.length, all = foes(s, k).sort((a, b) => (a - k + n) % n - (b - k + n) % n), hits = {}, u = {}; // 차례가 먼저 오는 사람부터
      if (id === "vrain") { const rich = all.filter((i) => s.players[i].cash > 0); for (let i = 0; i < E.items.rain[1]; i++) { const to = rich[Math.min(rich.length - 1, Math.floor(s.rnd() * rich.length))]; hits[to] = (hits[to] || 0) + 1; } } // 분신마다 아무에게나, 한 사람에게 몰리기도 함
      const who = id === "vcool" ? all.filter((i) => rowed(s, i, m.side)) : id === "vwipe" ? all.filter((i) => line(s, i, id, m.side).length) : id === "vrain" ? all.filter((i) => hits[i]) : id === "vhalf" ? all.filter((i) => robbed(s, i)) : [ONTILE[id] ? s.own[m.t].o : m.to];
      for (const to of who) if (!guard(s, to, k, id, u)) strike(s, k, to, id, { t: m.t, side: m.side, hits: hits[to] });
      if (id === "vwipe") all.forEach((to) => h.tilesOf(s, to).filter((i) => sideAt(i) === m.side && h.isCity(i) && s.own[i].lv > 0 && s.own[i].lv < 4 && locked(s, i)).forEach((t) => log(s, "deny", { p: to, t, why: "lock", id }))); // 네즈코가 지켜 낸 가게
    }
    // 차례가 시작될 때: 잠들었거나 얼었어도 타마요가 있으면 저절로 써서 깨어남(규타로가 물기 전에). 그 밖에는 규타로를 쓴 사람에게 현금의 몫을 주고, 잠들었으면 true(차례를 넘김)
    function wake(s) {
      const k = s.turn, p = s.players[k]; if (p.nap && holds(s, k, "cure")) { drop(s, k, "cure"); log(s, "useitem", { p: k, id: "cure", auto: 1 }); purge(s, k); } if (p.leech) { const L = E.items.leech, to = p.leech.by, amt = Math.min(p.cash, Math.max(L.min, won(p.cash * L.rate))), left = --p.leech.left; give(s, k, -amt); give(s, to, amt); log(s, "bitten", { p: k, to, amt, left }); if (!left) delete p.leech; }
      if (!p.nap) return false; const ice = p.ice; delete p.nap; delete p.ice; log(s, "nap", { p: k, ...(ice && { ice: 1 }) }); return true;
    }
    // 탄지로가 낼 값: 그 사람이 낼 인수 비용의 절반
    const half = (s, i, k) => won(h.takeCost(s, i, k) * E.items.take);
    // 오바나이: 통행료를 내지 않고 앞뒤 한 칸으로. 도착한 칸의 일은 그대로(거기도 상대 가게면 거기 통행료)
    function slip(s, by) { const p = s.players[s.turn], from = p.pos; drop(s, s.turn, "slip"); log(s, "useitem", { p: s.turn, id: "slip", ...(by < 0 && { back: 1 }) }); recycle(s, s.turn, "slip"); if (by > 0) return h.walk(s, 1, "jump"); p.pos = from - 1; log(s, "slip", { p: s.turn, from, t: p.pos }); h.land(s); }
    // 렌고쿠(사용자 2027-01-01 「렌고쿠는 이름값 못하는 느낌이다」): 주사위로 지나친 상대 가게마다 그 가게 통행료의 몫을 주인에게서(모두 더해 max 까지). 멈춘 곳은 통행료 없음(engine.js 의 blaze)
    function dash(s, from, steps) {
      const k = s.turn, n = {}; let room = E.items.dash.max; delete s.players[k].dash; for (let i = 1; i < steps; i++) { const t = (from + i) % h.TILES.length, o = s.own[t]; if (o && foes(s, k).includes(o.o)) { const x = n[o.o] = n[o.o] || { sum: 0, count: 0 }; x.sum += won(h.due(s, t) * E.items.dash.rate); x.count++; } }
      for (const to of Object.keys(n).map(Number)) { const amt = Math.min(s.players[to].cash, n[to].sum, room); if (amt <= 0) continue; room -= amt; give(s, to, -amt); give(s, k, amt); log(s, "dash", { p: k, to, amt, count: n[to].count }); } return 1;
    }
    const umbrella = (s) => { drop(s, s.turn, "umbrella"); log(s, "useitem", { p: s.turn, id: "umbrella", t: s.players[s.turn].pos }); recycle(s, s.turn, "umbrella"); };
    function fallback(s) { // 시간이 지났을 때
      const q = s.pend; if (q.k === "robot") return { k: "robot", t: q.tiles.slice().sort((a, b) => h.invested(b, 0) - h.invested(a, 0))[0] }; if (q.k === "agenda") return { k: "agenda", id: q.list[0] }; if (q.k === "fish") return { k: "fish", how: "gull", to: q.who.slice().sort((a, b) => s.players[b].cash - s.players[a].cash)[0] };
      if (q.k === "claw" || q.k === "flea") return { k: "pass" }; if (q.k === "capsule") return { k: "capsule", pick: 0 }; if (q.k === "usenow") return { k: "usenow", skip: 1 }; if (q.k === "twice") return { k: "twice", pick: 0 }; if (q.k === "offer") return { k: "offer" }; if (q.k === "play") return { k: "play", game: q.list[s.seq % q.list.length] }; if (q.k === "match") return { k: "match", v: 0 }; return null;
    }
    // 고르는 사이 다른 사람이 나감 → 고를 것을 다시 만듦
    function left(s) { const k = s.pend.k; if (k === "match") { match(s, s.pend); return true; } if (k === "play" || k === "agenda" || k === "robot" || k === "shelf" || k === "claw" || k === "capsule" || k === "usenow" || k === "twice" || k === "offer") return true; if (k !== "fish" && k !== "flea") return false; s.pend = null; (k === "fish" ? market : flea)(s); return true; }
    return { pocket, actFee, grip, under, ride, clawOf: CL, digOf, finish, hurry, halted, vote, open, deal, policy, policies, might, force, lasts, polOf, ruleOf, payMul, buildMul, adjourn, ruled, adOf, onAir, wide, trick, canTrick, sold, LAND, ACT, trapFee, gullFee, snare, gullMove, gullBite, gone, expire, locked, holds, choices, useItem, umbrella, fallback, left, gap, fair, pull, half, banned, lines: (s, k, id, side) => foes(s, k).flatMap((i) => line(s, i, id, side)), rowWho: (s, k, side) => foes(s, k).filter((i) => rowed(s, i, side)), wake, slip, dash, ill };
  }
  const X = { make };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).yongwon = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
