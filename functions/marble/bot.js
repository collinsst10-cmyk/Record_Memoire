// 복사본 — 고치지 말 것. 원본: assets/marble/js/bot.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 컴퓨터 상대의 판단 (규칙 기반 순수 함수 · 외부 AI 없음)
 * choose(s, seat, level, style, rnd) → 엔진에 넣을 수 하나. 가중치는 com.js, 계산은 engine.js 의 같은 함수
 * 보는 것은 판에 공개된 것뿐: 찬스카드 덱(s.deck)은 읽지 않고, 다음 주사위 · 카드는 상태에 없어 볼 수 없음
 * rnd 는 판단 전용 난수(주사위 난수와 따로) → 컴퓨터가 몇 번 고민해도 주사위는 그대로
 * 모든 점수의 단위는 만원. 「그 수를 두면 앞으로 얼마나 이로운가 − 드는 돈의 부담」
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const need = (n) => (node ? require("./" + n + ".js") : root.CM[n]);
  const G = need("engine"), E = need("economy"), D = need("dice"), W = need("com"), P = need("places"), B = need("board");
  const TOP = 4; let N, BUY, COLORS, NATURE, LINES; // 맵마다 칸 수가 달라 맵이 바뀌면 새로
  const type = (i) => G.TILES[i].type, isCity = (i) => type(i) === "city";
  need("maps").on(() => {
    N = G.N; BUY = G.TILES.filter((t) => P.buyable(t.id)); COLORS = [...new Set(G.TILES.filter((t) => t.type === "city").map((t) => t.group))].map((g) => G.groupTiles(g).map((t) => t.i));
    NATURE = BUY.filter((t) => t.type === "nature").map((t) => t.i); LINES = [0, 1, 2, 3].map((k) => BUY.filter((t) => t.side === k).map((t) => t.i));
  });

  // 소유 · 단계만 바꾼 가상 판
  const withOwn = (s, i, o, lv) => Object.assign({}, s, { own: Object.assign({}, s.own, { [i]: { o, lv } }) });
  function sellAll(s, a) { const own = Object.assign({}, s.own); a.forEach((i) => delete own[i]); return Object.assign({}, s, { own }); }
  const rivals = (s, seat) => s.players.map((p, k) => k).filter((k) => s.players[k].alive && G.teamOf(s, k) !== G.teamOf(s, seat));

  function make(s, seat, level, style) {
    const L = W.LEVELS[level] || W.LEVELS.normal, T = W.STYLES[style] || W.STYLES.builder, me = s.players[seat], lap = G.lapOf(s, seat), foes = rivals(s, seat), mate = G.mateOf(s, seat);
    const reps = foes.filter((k, n) => foes.findIndex((x) => G.teamOf(s, x) === G.teamOf(s, k)) === n); // 상대 편마다 한 명(팀전은 두 사람의 목표가 같음)
    const early = lap <= 3, spend = early ? T.spend : 1, late = early ? 1 : T.late || 1;
    const dist = D.odds(null);
    let laps = L.laps; if (L.smart && s.limit) { const left = Math.max(0, s.limit - s.seen) / 60000, turns = left * 3 / s.players.filter((p) => p.alive).length; laps = Math.max(.5, Math.min(L.laps, turns / 5)); } // 남은 시간이 짧으면 본전을 찾기 어려움

    /* ---------- 한 바퀴에 받을 통행료 ---------- */
    const taste = (i, lv) => (isCity(i) ? (lv ? T.build : 1) : T.sight) * late;
    const cool = Object.assign({}, s.hot, { t: [] }), warm = Math.min(1, Math.max(0, s.hot.next - s.round) / Math.max(1, laps * W.lapTurns)); // 인기 여행지는 다시 뽑힐 때까지만이라 내다보는 기간 가운데 그만큼만 셈
    const wave = !!G.tideOf(s), flow = Object.keys(E.tide || {}).length ? Math.max(1, E.tide.every) : 1; // 물때는 되풀이되므로 밀물 때와 썰물 때의 통행료를 반씩 셈
    const lasting = (v, i) => { if (wave && isCity(i)) return (G.toll(Object.assign({}, v, { round: 1 }), i) + G.toll(Object.assign({}, v, { round: 1 + flow }), i)) / 2; const t = G.toll(v, i); if (!G.isHot(v, i)) return t; const c = G.toll(Object.assign({}, v, { hot: cool }), i); return c + (t - c) * warm; };
    const earn = (v, k, fans) => { let sum = 0; for (const i of G.tilesOf(v, k)) sum += lasting(v, i) * taste(i, v.own[i].lv); return sum * W.visit * fans; };
    const income = (v, k, fans) => earn(v, k, fans) + (mate != null && k === seat ? earn(v, mate, fans) * L.mate : 0); // 팀전: 팀원 땅의 수입이 느는 것도 셈
    const base = income(s, seat, foes.length);

    /* ---------- 승리까지 남은 칸 ---------- */
    // 그 사람에게 필요한 칸이 상대 것이면: 인수할 수 있으면 두 칸만큼, 없으면 불가능
    function lack(v, k, tiles) {
      let n = 0; const team = G.teamOf(v, k);
      for (const i of tiles) { const o = v.own[i]; if (o && G.teamOf(v, o.o) === team) continue; if (!o) n += 1; else if (isCity(i) && o.lv < TOP) n += 2; else return 99; }
      return n;
    }
    function goals(v, k) {
      const c = COLORS.map((g) => lack(v, k, g)).sort((a, b) => a - b), line = Math.min(...LINES.map((g) => lack(v, k, g)));
      const val = (n) => W.near[n] || 0; return val(c[0] + c[1] + c[2]) + val(lack(v, k, NATURE)) + val(line);
    }
    const mine = goals(s, seat), theirs = L.smart ? reps.map((k) => goals(s, k)) : null;
    // 칸 i 가 seat 것이 되는 판 v 의 값(돈 부담은 뺀 것)
    function gain(v, i, was) {
      let g = (income(v, seat, foes.length) - base) * laps + (goals(v, seat) - mine) * L.win * T.mono;
      if (L.smart) reps.forEach((k, n) => { // 막지 않으면 상대가 얻을 것(빈 땅) · 잃을 것(인수)
        const d = was == null ? goals(withOwn(s, i, k, 0), k) - theirs[n] : theirs[n] - goals(v, k); if (d > 0) g += d * L.deny * T.mono / (was == null ? 2 * reps.length : 1);
      }); else if (was == null && isCity(i)) { // 보통: 상대가 한 칸만 남긴 색이면 막음
        const g2 = G.groupTiles(G.place(i).group).filter((t) => t.i !== i); if (g2.every((t) => s.own[t.i] && foes.includes(s.own[t.i].o)) && new Set(g2.map((t) => G.teamOf(s, s.own[t.i].o))).size === 1) g += G.price(i) * L.deny;
      }
      return g;
    }

    /* ---------- 돈이 줄었을 때의 위험 ---------- */
    const danger = (v, i) => { const o = v.own[i]; return o && foes.includes(o.o) ? G.fare(v, i, seat) : 0; };
    const ahead = []; for (let n = 1; n <= 12; n++) ahead.push(danger(s, (me.pos + n) % N));
    const calm = ahead.reduce((a, b) => a + b, 0) / 12, allTolls = L.smart ? BUY.map((t) => danger(s, t.i)).filter(Boolean) : null;
    function risk(cash) { // 현금이 cash 만 남았을 때 잃을 것으로 보는 돈
      if (!L.smart) return Math.max(0, Math.min(calm * 2.4, W.reserveMax) * L.reserve - cash) * .8 * T.risk;
      let r = 0; for (let n = 2; n <= 12; n++) { const v = ahead[n - 1]; if (v > cash) r += dist.sum[n] * (v - cash); } // 바로 다음 이동에서 모자랄 돈(반값에 팔아야 함)
      for (const v of allTolls) if (v > cash) r += W.visit * .7 * (v - cash);                                          // 이번 바퀴 안에 만날 큰 통행료
      const wealth = G.worth(s, seat) || 1; return r * T.risk * L.risk * (r > wealth * .5 ? 1.6 : 1);
    }
    const wage = G.salaryOf(s, seat, lap + 1), pay = wage.base + wage.extra + (lap < TOP ? 60 : 0), refill = wage.base / (wage.base + wage.extra); // refill: 월급이 많은 만큼 쓴 돈이 빨리 채워짐(투자자)
    const now = risk(me.cash), pain = (cost) => cost * (1 - W.asset) * .55 * spend * refill + risk(me.cash - cost) - now;

    /* ---------- 수마다 점수 ---------- */
    const buyAt = (i, lv, cost) => gain(withOwn(s, i, seat, lv), i, null) - pain(cost);
    function bestLevel(i, list, from) { // [점수, 단계] — 사거나 지을 때
      let best = [0, null]; for (const x of list) { if (x.cost > me.cash) continue; const v = from < 0 ? buyAt(i, x.lv, x.cost) : gain(withOwn(s, i, s.own[i].o, x.lv), i, seat) - pain(x.cost); /* 팀원 도시면 주인은 팀원 그대로 */ if (v > best[0]) best = [v, x.lv]; }
      return best;
    }
    const takeOver = (i, cost) => gain(withOwn(s, i, seat, s.own[i].lv), i, s.own[i].o) * L.acquire - pain(cost) - (cost - G.invested(i, s.own[i].lv)) * .5;
    function hostGain(i) { // 올림픽을 열면 늘어날 수입 − 이미 우리 편 도시에서 열리고 있었으면 잃을 수입
      const from = s.oly.length ? s.oly[0].t : null, none = Object.assign({}, s, { oly: [] });
      const worth = (t) => { // 올림픽이 그 도시에 있을 때 더 버는 돈
        const d = G.toll(Object.assign({}, s, { oly: [{ t, until: 0 }] }), t) - G.toll(none, t); if (!L.smart) return d;
        let soon = 0; for (const k of foes) { const n = (t - s.players[k].pos + N) % N; soon += dist.sum[n] || 0; } return d * (soon + W.visit * laps * foes.length);
      };
      return worth(i) - (from != null && s.own[from] && !foes.includes(s.own[from].o) ? worth(from) : 0);
    }
    const grow = (x) => bestLevel(x.t, [x], s.own[x.t].lv)[0]; // START 에서 그 도시를 한 단계 올리면
    const memo = {};
    // 그 칸에 서면 얼마나 이로운가(주사위 목표 · 공항 · 리조트가 같이 씀)
    function landing(i) {
      if (i in memo) return memo[i]; const t = type(i), o = s.own[i]; let v = 0;
      if (P.buyable(G.idOf(i))) {
        if (!o) v = bestLevel(i, G.levels(s, i, seat, -1), -1)[0];
        else if (o.o === seat || (o.o === mate && E.team.share && E.team.joint)) v = isCity(i) ? bestLevel(i, G.levels(s, i, seat, o.lv), o.lv)[0] + (E.homeCure ? (G.toll(s, i) - G.due(s, i)) * W.visit * foes.length : 0) + (G.canX2(s, i) ? (G.toll(Object.assign({}, s, { x2: Object.assign({}, s.x2, { [i]: 0 }) }), i) - G.toll(s, i)) * W.visit * foes.length : 0) : 0;
        else if (o.o === mate) v = E.team.joint && isCity(i) ? bestLevel(i, G.levels(s, i, seat, o.lv), o.lv)[0] : 0;
        else if (foes.includes(o.o)) { const c = G.fare(s, i, seat); v = -c * (c > me.cash ? 1.8 : 1); }
      } else if (t === "tax") v = s.pot > 0 ? s.pot : -G.taxOf(s, seat);
      else if (t === "olympics") v = Math.max(0, ...G.hostTiles(s, seat).map(hostGain)) * (L.smart ? 1 : W.visit * laps * foes.length);
      else if (t === "start" && E.startBuild) v = Math.max(0, ...G.growable(s, seat).map(grow));
      else v = W.square[t] || 0;
      return (memo[i] = v);
    }
    const go = (n) => landing((me.pos + n) % N) + (me.pos + n >= N ? pay : 0);
    function rollValue(aim, dbl) { // 목표를 aim 으로 했을 때의 기댓값
      const o = D.odds(aim, G.control(s, seat)); let v = 0; for (let n = 2; n <= 12; n++) v += (o.sum[n] - (dbl === 2 ? o.dbl[n] : 0)) * go(n);
      return v + o.double * (dbl === 2 ? W.square.resort : W.again);
    }
    function sell(q) { // 받는 돈에 견주어 덜 아까운 것부터, 다 고른 뒤 없어도 되는 것은 뺌
      const loss = (i) => { const v = sellAll(s, [i]); return (base - income(v, seat, foes.length)) * laps + Math.max(0, mine - goals(v, seat)) * L.win + G.sellValue(s, i) * .3; };
      const a = G.tilesOf(s, seat).map((i) => ({ i, v: G.sellValue(s, i), l: loss(i) })).sort((x, y) => x.l / x.v - y.l / y.v), pick = []; let have = me.cash;
      for (const x of a) { if (have >= q.amt) break; pick.push(x); have += x.v; }
      for (const x of pick.slice()) if (have - x.v >= q.amt) { have -= x.v; pick.splice(pick.indexOf(x), 1); }
      return pick.map((x) => x.i);
    }
    /* ---------- 팀원 돕기 ---------- */
    const lose = (k) => (base - income(sellAll(s, G.tilesOf(s, k)), seat, foes.length)) * laps + Math.max(0, mine - goals(sellAll(s, G.tilesOf(s, k)), seat)) * L.win; // k 의 땅이 모두 사라지면 잃는 것
    function aidWorth(q) { // 지원했을 때 팀이 얻는 것 − 내 돈이 줄어드는 부담
      const left = G.aidsLeft(s, seat) === 1 && q.why !== "broke" ? W.team.last : 0, cost = pain(q.amt) + left;
      if (q.why === "broke") return W.team.alive + lose(q.from) - cost;
      if (q.why === "toll") return q.amt * .9 - cost; // 팀원이 땅을 반값에 팔지 않아도 됨
      return gain(withOwn(s, q.t, q.from, q.lv), q.t, q.why === "build" ? q.from : null) - (q.total - q.amt) * .3 - cost;
    }
    function wish(offers, best, from, t) { // 지원을 받아 사거나 지을 때: 혼자 할 때보다 확실히 나으면 그 단계
      const ok = offers.filter((x) => !L.smart || s.players[mate].cash - x.amt >= W.team.spare).map((x) => [gain(withOwn(s, t, seat, x.lv), t, from < 0 ? null : seat) - pain(me.cash) - x.amt * .5, x.lv]).sort((a, b) => b[0] - a[0])[0];
      return ok && ok[0] > Math.max(0, best) + L.ask ? ok[1] : null;
    }
    return { L, T, me, foes, mate, aidWorth, wish, bestLevel, grow, takeOver, hostGain, landing, rollValue, go, pay, pain, sell, gain, goals };
  }

  const CM_CARD = (id) => need("chance").get(id);
  const CARD = ["angel", "shield", "discount-coupon", "takeover-coupon", "resort-escape"]; // 두 장 가운데 남길 카드
  // 주사위를 던지기 전에 쓸 아이템(용원). 쓸 만한 때가 아니면 아껴 둠
  function item(s, seat, A, rnd) {
    const sly = G.items.canTrick(s, seat), low = ["vswap", "yoyo", "vweb", "vban", "vleech", "twice", "top", "dash"], poor = (s.players[seat].items || []).find((id) => low.includes(id)); if (sly.length && poor && rnd() < .6) return { k: "trick", id: poor, to: sly[Math.floor(rnd() * sly.length)] };
    for (const id of s.players[seat].items || []) {
      const c = G.items.choices(s, seat, id); if (!c) continue; const best = c.tiles && c.tiles.slice().sort((a, b) => G.due(s, b) - G.due(s, a))[0];
      if (id === "horn" && G.due(s, best) >= 150) return { k: "item", id, t: best }; if (id === "lock" && G.tilesOf(s, seat).length >= 3) return { k: "item", id }; if (id === "balloon" && G.items.half(s, best, seat) <= s.players[seat].cash * .7) return { k: "item", id, t: best }; if (id === "twice" || ((id === "dash" || id === "scooter") && rnd() < .6)) return { k: "item", id };
      if (id === "cure" && (G.items.ill(s, seat).some((x) => x !== "bans") || rnd() < .4)) return { k: "item", id }; if (id === "block") return { k: "item", id, t: best }; if (id === "top") return { k: "item", id }; if (id === "hand" && c.who.some((x) => G.items.pull(s, seat, x).amt >= 60)) return { k: "item", id, to: c.who.slice().sort((a, b) => G.items.pull(s, seat, b).amt - G.items.pull(s, seat, a).amt)[0] };
      if (id === "vcool") { const n = (x) => G.items.rowWho(s, seat, x).length, side = c.sides.slice().sort((a, b) => n(b) - n(a))[0]; if (n(side) > 1 || rnd() < .5) return { k: "item", id, side }; continue; }
      if (c.sides) { const sum = (x) => G.items.lines(s, seat, id, x).reduce((v, i) => v + G.due(s, i), 0), side = c.sides.slice().sort((a, b) => sum(b) - sum(a))[0]; if (sum(side) >= 150) return { k: "item", id, side }; }
      if (id === "vbreak") return { k: "item", id, t: best }; if (id === "vhalf" && rnd() < .7) return { k: "item", id }; if (id === "vweb" && rnd() < .6) return { k: "item", id, to: c.who.slice().sort((a, b) => G.worth(s, b) - G.worth(s, a))[0] };
      if (id === "vrain" || (id === "home" && s.players[seat].pos <= G.N * .75)) return { k: "item", id }; if (id === "vban") return { k: "item", id, t: best };
      if (["vsleep", "vleech", "toxin"].includes(id) && rnd() < .6) return { k: "item", id, to: c.who.slice().sort((a, b) => G.worth(s, b) - G.worth(s, a))[0] };
      if (id === "vswap") { const to = c.who.slice().sort((a, b) => s.players[b].pos - s.players[a].pos)[0]; if (s.players[to].pos - s.players[seat].pos >= 8 && rnd() < .6) return { k: "item", id, to }; }
      if (id === "ttakji") return { k: "item", id, to: c.who[Math.floor(rnd() * c.who.length)] }; if (id === "yoyo" && rnd() < .5) return { k: "item", id };
    }
    return null;
  }
  function pick(s, seat, level, style, rnd) {
    const q = s.pend, A = make(s, seat, level, style), { L, me } = A, wob = (v) => v * (1 + (rnd() * 2 - 1) * L.noise), top = (list, f) => list.map((x) => [wob(f(x)), x]).sort((a, b) => b[0] - a[0])[0];
    if (s.phase === "roll") { const it = item(s, seat, A, rnd); if (it) return it; // 주사위 목표: 사람처럼 게이지를 한 칸 놓칠 때가 있음
      let aim = L.smart ? top([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], (n) => A.rollValue(n, s.dbl))[1] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => [A.go(n), n]).sort((a, b) => b[0] - a[0])[Math.floor(rnd() * 3)][1];
      aim += Math.round(W.hand * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())); // 손이 어긋난 만큼. 막대는 끝에서 되돌아옴
      if (aim > 12) aim = 25 - aim; if (aim < 2) aim = 3 - aim; return { k: "roll", aim: Math.max(2, Math.min(12, aim)) };
    }
    if (q.k === "buy" || q.k === "build") {
      const from = q.k === "buy" ? -1 : s.own[q.t].lv, b = A.bestLevel(q.t, q.lv.map((x) => Object.assign({}, x)), from), of = G.aidOffer(s), lv = of.length ? A.wish(of, b[0], from, q.t) : null; if (lv != null) return { k: "helpAid", lv };
      return b[1] == null || wob(b[0]) <= 0 ? { k: "pass" } : { k: q.k, lv: b[1] };
    }
    if (q.k === "acquire") { const cost = q.canLess ? q.less : q.can ? q.cost : 0; return cost && wob(A.takeOver(q.t, cost)) > 0 ? { k: "acquire", card: !!q.canLess } : { k: "pass" }; }
    if (q.k === "toll") {
      if (q.umb && (q.amt >= 150 || q.amt > me.cash)) return { k: "toll", umb: true }; if (q.slip && (q.amt >= 150 || q.amt > me.cash)) return { k: "toll", slip: q.slip > 1 && A.landing(me.pos - 1) > A.landing((me.pos + 1) % N) ? -1 : 1 };
      if (q.card && (q.amt - q.less >= 100 || q.amt > me.cash)) return { k: "toll", card: true };
      return G.guardOffer(s) != null && (q.amt > me.cash || q.amt >= W.team.cover[level]) ? { k: "helpGuard" } : { k: "toll", card: false };
    }
    if (q.k === "shelf") { const w = ["take", "build", "mark", "aim", "more", "salary", "land", "give", "deal", "gold", "play", "gym", "ward", "claw", "sold"]; return { k: "shelf", pick: q.see.map((id, k) => [w.indexOf(E.books[id][1]), k]).sort((a, b) => a[0] - b[0])[0][1] }; }
    if (q.k === "robot") return { k: "robot", t: top(q.tiles, (t) => A.grow({ t, lv: E.up(s.own[t].lv), cost: 0, toll: G.toll(s, t, E.up(s.own[t].lv), seat) }))[1] };
    if (q.k === "agenda") { // 내 가게가 벌어 줄 돈과 내가 낼 돈을 견줌
      const mineT = G.tilesOf(s, seat).reduce((a, i) => a + G.due(s, i), 0), foeT = A.foes.reduce((a, k) => a + G.tilesOf(s, k).reduce((v, i) => v + G.due(s, i), 0) / A.foes.length, 0), up = (mineT - foeT) * W.visit, last = A.foes.every((k) => G.worth(s, k) >= G.worth(s, seat));
      const v = { half: -up / 2 + (q.out ? mineT * W.visit / 2 : 0), twofold: up + (q.out ? foeT * W.visit : 0), nobuild: q.out ? 120 : 10, nocap: q.out && (me.items || []).length ? 90 : 20, gift: 60, fund: last ? E.clubs.fund * A.foes.length : q.out ? 0 : -E.clubs.fund }, id = top(q.list, (x) => v[x])[1];
      return { k: "agenda", id, ...(q.out && id !== "gift" && { out: 1 }) };
    }
    if (q.k === "gym") return { k: "gym", taps: 12 + Math.floor(rnd() * 26) }; // 사람 아이가 누르는 만큼(12~37번)
    if (q.k === "lift") return { k: "lift" };
    if (q.k === "fish") { // 통발은 상대들이 곧 지나갈 칸에, 갈매기는 현금이 가장 많은 사람에게
      if (rnd() < .5) return { k: "fish", how: "gull", to: top(q.who, (k) => s.players[k].cash)[1] };
      return { k: "fish", how: "trap", t: top(q.tiles, (t) => q.who.reduce((v, k) => v + (D.odds(null).sum[(t - s.players[k].pos + N) % N] || 0), .02) * 100 + rnd() * 6)[1] };
    }
    if (q.k === "claw") return me.cash < W.claw.rich ? { k: "pass" } : { k: "claw", off: Math.min(100, Math.abs(W.claw.miss * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()))) };
    if (q.k === "twice") { const v = q.see.map((x) => A.go(x[0] + x[1])); return { k: "twice", pick: v[1] > v[0] ? 1 : 0 }; }
    if (q.k === "capsule") return { k: "capsule", pick: q.see ? q.see.map((id, k) => [["balloon", "scooter", "lock", "ttakji", "block", "vhalf", "vwipe", "vbreak", "vcool", "vsleep", "home", "horn", "cure", "mirror", "slip", "umbrella", "vrain", "hand", "toxin", "dash", "top", "twice", "vleech", "vban", "vweb", "yoyo", "vswap"].indexOf(id), k]).sort((a, b) => a[0] - b[0])[0][1] : Math.floor(rnd() * 3) };
    if (q.k === "flea") { // 바꾼 뒤 판이 확실히 나아질 때만
      const all = q.mine.flatMap((m) => q.tiles.filter((t) => G.items.fair(s, m, t)).map((t) => [m, t])); const b = top(all, ([m, t]) => { const v = withOwn(withOwn(s, m, s.own[t].o, s.own[m].lv), t, seat, s.own[t].lv), d = G.items.gap(s, m, t); return A.gain(v, t, s.own[t].o) - (d > 0 ? A.pain(d) : d * .4); });
      return b && b[0] > 60 ? { k: "flea", mine: b[1][0], t: b[1][1] } : { k: "pass" };
    }
    if (q.k === "aid") return { k: "aid", ok: L.smart ? A.aidWorth(q) > 0 : me.cash - q.amt >= W.team.keep[q.why] };
    if (q.k === "cover") return { k: "cover", use: q.amt >= W.team.cover[level] || q.amt > s.players[q.from].cash };
    if (q.k === "debt" && G.aidOffer(s).some((x) => !L.smart || s.players[A.mate].cash - x.amt >= W.team.spare)) return { k: "helpAid" };
    if (q.k === "debt") return { k: "debt", tiles: A.sell(q) };
    if (q.k === "resort") {
      if (q.ticket) return { k: "resort", how: "ticket" }; if (me.cash < q.fee) return { k: "resort", how: "roll" };
      const v = L.smart ? A.rollValue(null, 0) + A.pay * .15 : BUY.some((t) => !s.own[t.i] && G.price(t.i) < me.cash) ? A.pay * .5 : 0; // 나가서 얻을 것 (머물면 1/6 로 나감)
      const turn = Math.max(0, wob(v)) * .54; let wait = 0; // 한 차례를 놓치는 값 · 내지 않고 더블에 도전할 때의 손해(다음 차례에 싸진 요금을 내거나 무료로 나가는 것까지)
      for (let n = E.resort.maxTurns; n >= q.nth; n--) wait = 5 / 6 * (turn + (n < E.resort.maxTurns ? Math.min(G.resortFee(s, seat, n + 1), wait) : 0));
      return { k: "resort", how: wait > q.fee ? "pay" : "roll" };
    }
    if (q.k === "olympics") { const b = top(q.tiles, A.hostGain); return q.skip && b[0] <= 0 ? { k: "pass" } : { k: "olympics", t: b[1] }; }
    if (q.k === "develop") { const b = top(q.list, A.grow); return b[0] <= 0 ? { k: "pass" } : { k: "develop", t: b[1].t }; }
    if (q.k === "invite") return (["chance", "capsule"].includes(G.TILES[q.t].type) || me.cash >= 1500) && rnd() < .6 ? { k: "invite" } : { k: "pass" };
    if (q.k === "fly") {
      const cost = (t) => (q.per ? q.per * ((t - me.pos + N) % N) : q.fee), worth = (t) => { const n = (t - me.pos + N) % N; return (q.per ? -cost(t) : 0) + A.landing(t) + (me.pos + n >= N ? A.pay : 0); }, b = top([...Array(N).keys()].filter((t) => t !== me.pos && type(t) !== "resort" && cost(t) <= me.cash), worth);
      return !q.stay || b[0] - (q.per ? 0 : q.fee) > (L.smart ? A.rollValue(null, 0) : 0) ? { k: "fly", t: b[1] } : { k: "pass" };
    }
    if (q.k === "casino") { // 평균은 본전이라 돈이 넉넉할 때만 재미로. 결과는 미리 볼 수 없음
      if (!q.step && q.all && W.macau.all) { const st = G.standing(s), mineW = (st.find((x) => x[0] === G.teamOf(s, seat)) || [0, 0])[1]; if (st.length > 1 && mineW < st[0][1] * W.macau.behind && rnd() < W.macau.all) return { k: "casino", pick: rnd() < .5 ? 0 : 1, bet: me.cash }; } // 크게 뒤졌으면 올인으로 역전을 노림
      const can = q.step ? [] : (q.bets || [q.bet]).filter((b) => me.cash >= b * W.macau.rich), more = q.step ? rnd() < W.macau.on[q.step - 1] : can.length && rnd() < W.macau.join; if (!more) return { k: "pass" };
      const pick = rnd() < .5 ? 0 : 1; return q.step ? { k: "casino", pick } : { k: "casino", pick, bet: can[Math.floor(rnd() * can.length)] };
    }
    if (q.k === "guard") return { k: "guard", use: q.for === seat || (q.card === "cash-grab" ? G.chanceFx.rob.amount(s, q.x.t, CM_CARD(q.card).fx) >= W.team.cover[level] : G.toll(s, q.x.t) >= W.team.cover[level] || E.up(s.own[q.x.t].lv) >= 4) }; // 팀원 대신은 지킬 만한 도시일 때만
    if (q.k === "omen") { // 점술가: 두 장 가운데 더 이로운 카드
      const sure = { angel: 600, shield: 180, "discount-coupon": 250, "takeover-coupon": 200, "resort-escape": 60 }, hit = { drop: 200, dropGroup: 500, tollOnce: 120, tollGroup: 160, swap: 500, sell: 500, seize: 600, grab: 900 };
      const lift = (i) => A.grow({ t: i, lv: E.up(s.own[i].lv), cost: 0, toll: G.toll(s, i, E.up(s.own[i].lv), seat) });
      const val = (id) => { const f = CM_CARD(id).fx; if (f.k === "gain") return f.n; if (f.k === "throw") return f.per * 7; if (f.k === "parity") return -f.n * .2; /* 모두 반반이라 나만 손해가 아님 */ if (f.k === "hold") return me.card ? Math.max(0, (sure[id] || 0) - (sure[me.card] || 0)) : sure[id] || 0;
        if (f.k === "go") return A.landing(B.at[f.to]) + (B.at[f.to] <= me.pos ? A.pay : 0); if (f.k === "olympicTour") { const t = s.oly.length ? s.oly[0].t : B.at.olympics; return A.landing(t) + (t <= me.pos ? A.pay : 0); }
        const a = G.chanceFx[f.k].aim(s, seat); if (!a.tiles.length) return 0; if (f.k === "landmark") return A.landing(a.tiles[0]) + (a.tiles[0] <= me.pos ? A.pay : 0); if (f.k === "party") return a.tiles.reduce((v, k) => v + G.chanceFx.party.amount(s, k, f), 0); if (f.k === "rise") return Math.max(...a.tiles.map(lift)); if (f.k === "boost") return Math.max(...a.tiles.map((i) => G.due(s, i))) * -f.off * .4; if (f.k === "rob") return Math.max(...a.tiles.map((k) => G.chanceFx.rob.amount(s, k, f))); return f.k === "olympicHost" ? Math.max(...a.tiles.map(A.hostGain)) : hit[f.k] || 0; };
      return { k: "omen", pick: wob(val(q.cards[0])) >= wob(val(q.cards[1])) ? 0 : 1 };
    }
    if (q.k === "play") return { k: "play", game: q.list[Math.floor(rnd() * q.list.length)] }; if (q.k === "match") return { k: "match", v: 0 }; // match 는 자리를 비운 사람만(컴퓨터의 값은 yongwon.js 가 미리 정함)
    if (q.k === "parity") return { k: "parity", pick: rnd() < .5 ? 0 : 1 };
    if (q.k === "keep") { const r = (id) => (CARD.indexOf(id) + 1 || 9); return { k: "keep", swap: r(q.card) < r(q.have) }; }
    if (q.k === "target" && q.pick === "player") return top(G.chanceMoves(s), (m) => s.players[m.t].cash)[1];
    if (q.k === "target" && q.card === "free-build") return top(G.chanceMoves(s), (m) => A.grow({ t: m.t, lv: E.up(s.own[m.t].lv), cost: 0, toll: G.toll(s, m.t, E.up(s.own[m.t].lv), seat) }))[1];
    if (q.k === "target") { // 통행료가 크고 주인이 이기는 데 필요한 도시부터
      const area = (t) => (q.pick === "group" ? q.tiles.filter((i) => G.place(i).group === G.place(t).group) : [t]), late = q.card !== "earthquake" && q.card !== "alien-invasion"; // 통행료를 줄이거나 빼앗는 카드는 이미 줄어든 도시의 값을 낮게 봄
      const hurt = (m) => area(m.t).reduce((a, i) => a + (late ? G.due(s, i) : G.toll(s, i)) * (1 + (L.smart ? A.goals(s, s.own[i].o) / W.hurt : 0)), 0) - (m.mine == null ? 0 : G.due(s, m.mine)) + (q.card === "forced-takeover" ? A.takeOver(m.t, G.due(s, m.t)) : q.card === "land-grab" ? A.takeOver(m.t, 0) : 0); return top(G.chanceMoves(s), hurt)[1];
    }
    return G.fallback(s);
  }
  function choose(s, seat, level, style, rnd) { need("maps").use(s.map); try { return pick(s, seat, level, style, rnd); } catch (e) { if (X.strict) throw e; return G.fallback(s); } } // 판단이 잘못돼도 판은 멈추지 않음
  // 성향은 시작할 때 무작위로 한 번. 상태 s 에 넣지 말고 따로 보관(끝난 뒤 공개)
  const styles = (n, rnd) => Array.from({ length: n }, () => { const k = Object.keys(W.STYLES); return k[Math.floor(rnd() * k.length)]; });
  const X = { choose, styles, strict: false };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).bot = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
