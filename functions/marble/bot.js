// 복사본 — 고치지 말 것. 원본: assets/marble/js/bot.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 컴퓨터 상대의 판단 (규칙 기반 순수 함수 · 외부 AI 없음)
 * choose(s, seat, level, style, rnd) → 엔진에 넣을 수 하나. 가중치는 com.js, 계산은 engine.js 의 같은 함수
 * 보는 것은 판에 공개된 것뿐: 찬스카드 덱(s.deck)은 읽지 않고, 다음 주사위 · 카드는 상태에 없어 볼 수 없음
 *   사람에게 안 보이는 것도 읽지 않음: 상대가 놓은 통발(s.traps) · 상대가 가진 캡슐과 보관한 찬스카드의 종류(몇 개인지만 봄)
 * 난이도 셋(com.js 의 LEVELS): 보통은 지금 판만, 어려움은 다음 차례까지, 매우 어려움은 세 차례 앞까지 저마다 어느 칸에 설지 확률로 셈함. 손으로 하는 놀이는 hand 의 솜씨만큼 어긋남
 * rnd 는 판단 전용 난수(주사위 난수와 따로) → 컴퓨터가 몇 번 고민해도 주사위는 그대로
 * 모든 점수의 단위는 만원. 「그 수를 두면 앞으로 얼마나 이로운가 − 드는 돈의 부담」
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const need = (n) => (node ? require("./" + n + ".js") : root.CM[n]);
  const G = need("engine"), E = need("economy"), D = need("dice"), W = need("com"), P = need("places"), B = need("board");
  const TOP = 4; let N, BUY, COLORS, NATURE, LINES, STARS; // 맵마다 칸 수가 달라 맵이 바뀌면 새로
  const type = (i) => G.TILES[i].type, isCity = (i) => type(i) === "city";
  need("maps").on(() => {
    N = G.N; BUY = G.TILES.filter((t) => P.buyable(t.id)); COLORS = [...new Set(G.TILES.filter((t) => t.type === "city").map((t) => t.group))].map((g) => G.groupTiles(g).map((t) => t.i));
    NATURE = BUY.filter((t) => t.type === "nature").map((t) => t.i); LINES = [0, 1, 2, 3].map((k) => BUY.filter((t) => t.side === k).map((t) => t.i)); STARS = BUY.filter((t) => G.place(t.i).planet).map((t) => t.i); // 우주맵의 행성
  });

  // 소유 · 단계만 바꾼 가상 판
  const withOwn = (s, i, o, lv) => Object.assign({}, s, { own: Object.assign({}, s.own, { [i]: { o, lv } }) });
  function sellAll(s, a) { const own = Object.assign({}, s.own); a.forEach((i) => delete own[i]); return Object.assign({}, s, { own }); }
  const rivals = (s, seat) => s.players.map((p, k) => k).filter((k) => s.players[k].alive && G.teamOf(s, k) !== G.teamOf(s, seat));

  function make(s, seat, level, style) {
    const L = W.LEVELS[level] || W.LEVELS.normal, T = W.STYLES[style] || W.STYLES.builder, me = s.players[seat], lap = G.lapOf(s, seat), foes = rivals(s, seat), mate = G.mateOf(s, seat);
    const reps = foes.filter((k, n) => foes.findIndex((x) => G.teamOf(s, x) === G.teamOf(s, k)) === n); // 상대 편마다 한 명(팀전은 두 사람의 목표가 같음)
    const early = lap <= 3, spend = early ? T.spend : 1, late = early ? 1 : T.late || 1;
    const dist = D.odds(null), keen = L.see >= 1, deep = L.see >= 3, near = (n) => W.near[n] || 0;
    let laps = L.laps; if (s.limit) { const left = Math.max(0, s.limit - s.seen) / 60000, turns = left * 3 / s.players.filter((p) => p.alive).length; laps = Math.max(.5, Math.min(L.laps, turns / 5)); } // 남은 시간이 짧으면 본전을 찾기 어려움

    /* ---------- 앞으로 누가 어느 칸에 설까 ---------- */
    // trail(k)[n][i]: k 가 지금부터 n + 1 번째 차례에 칸 i 에 설 어림(더블로 한 번 더 가는 것까지). 모두가 보는 자리와 보통 주사위의 확률만 씀
    const trails = {};
    function trail(k) {
      if (trails[k]) return trails[k]; const p = s.players[k], out = []; let at = Array(N).fill(0), nap = p.nap ? 1 : 0, fly = p.fly; at[p.pos] = 1;
      const step = (a, one) => { const b = Array(N).fill(0); for (let i = 0; i < N; i++) if (a[i]) { if (one) for (let d = 1; d <= 6; d++) b[(i + d) % N] += a[i] / 6; else for (let n = 2; n <= 12; n++) b[(i + n) % N] += a[i] * dist.sum[n]; } return b; };
      for (let n = 0; n < W.ahead; n++) {
        if (nap) { nap = 0; out.push(Array(N).fill(0)); continue; } if (fly) { fly = false; at = Array(N).fill(1 / N); out.push(Array(N).fill(0)); continue; } // 타고 갈 곳은 그 사람이 고름
        const stay = Array(N).fill(0); for (let i = 0; i < N; i++) if (at[i]) { const ty = type(i); if (ty === "resort" && (n || p.rest)) { stay[i] = at[i] * .6; at[i] *= .4; } else if (n && (ty === "airport" || ty === "bus")) { const v = at[i] / N; at[i] = 0; for (let j = 0; j < N; j++) stay[j] += v; } }
        const a = step(at, !n && p.web), b = step(a.map((v) => v * dist.double)); out.push(a.map((v, i) => v + b[i])); at = a.map((v, i) => v * (1 - dist.double) + b[i] + stay[i]);
      }
      return (trails[k] = out);
    }
    const soon = (k, i, n) => { if (!keen) return W.visit * n / W.lapTurns; let v = 0; for (let j = 0; j < n; j++) v += trail(k)[j][i]; return v; }, soonAll = (i, n) => foes.reduce((a, k) => a + soon(k, i, n), 0); // n 차례 안에 설 횟수(보통은 어느 칸이나 같다고 봄)
    const seen = {}, crowd = (i) => (i in seen ? seen[i] : (seen[i] = (soonAll(i, L.see) + W.visit * foes.length * Math.max(0, laps - L.see / W.lapTurns)) / laps)); // 상대들이 한 바퀴에 그 칸에 서는 횟수(내다보는 차례만큼은 지금 자리로, 그 뒤는 평균)

    /* ---------- 한 바퀴에 받을 통행료 ---------- */
    const taste = (i, lv) => (isCity(i) ? (lv ? T.build : 1) : T.sight) * late;
    const cool = Object.assign({}, s.hot, { t: [] }), warm = Math.min(1, Math.max(0, s.hot.next - s.round) / Math.max(1, laps * W.lapTurns)); // 인기 여행지는 다시 뽑힐 때까지만이라 내다보는 기간 가운데 그만큼만 셈
    const wave = !!G.tideOf(s), flow = Object.keys(E.tide || {}).length ? Math.max(1, E.tide.every) : 1; // 물때는 되풀이되므로 밀물 때와 썰물 때의 통행료를 반씩 셈
    const lasting = (v, i) => { if (wave && isCity(i)) return (G.toll(Object.assign({}, v, { round: 1 }), i) + G.toll(Object.assign({}, v, { round: 1 + flow }), i)) / 2; const t = G.toll(v, i); if (!G.isHot(v, i)) return t; const c = G.toll(Object.assign({}, v, { hot: cool }), i); return c + (t - c) * warm; };
    const earn = (v, k) => { let sum = 0; for (const i of G.tilesOf(v, k)) sum += lasting(v, i) * taste(i, v.own[i].lv) * crowd(i); return sum; };
    const income = (v) => earn(v, seat) + (mate != null ? earn(v, mate) * L.mate : 0); // 팀전: 팀원 땅의 수입이 느는 것도 셈
    const base = income(s);

    /* ---------- 승리까지 남은 칸 ---------- */
    // 그 사람에게 필요한 칸이 상대 것이면: 인수할 수 있으면 두 칸만큼, 없으면 불가능
    function lack(v, k, tiles) {
      let n = 0; const team = G.teamOf(v, k);
      for (const i of tiles) { const o = v.own[i]; if (o && G.teamOf(v, o.o) === team) continue; if (!o) n += 1; else if (isCity(i) && o.lv < TOP) n += 2; else return 99; }
      return n;
    }
    function goals(v, k) {
      const c = COLORS.map((g) => lack(v, k, g)).sort((a, b) => a - b), line = Math.min(...LINES.map((g) => lack(v, k, g)));
      const star = STARS.length && E.space ? STARS.map((i) => lack(v, k, [i])).sort((a, b) => a - b).slice(0, E.space.goal).reduce((a, b) => a + b, 0) : 99; // 행성 여덟 가운데 모자란 것
      return near(c[0] + c[1] + c[2]) + (NATURE.length || !STARS.length ? near(lack(v, k, NATURE)) : 0) + near(line) + near(star);
    }
    const mine = goals(s, seat), theirs = reps.map((k) => goals(s, k)), rich = s.players.map((p, k) => (p.alive ? G.worth(s, k) : 0)), mean = rich.reduce((a, b) => a + b, 0) / s.players.filter((p) => p.alive).length || 1;
    const balls = (k) => s.players.reduce((a, p) => a + (p.team === G.teamOf(s, k) ? p.marbles || 0 : 0), 0), GOAL = (E.play || {}).goal || 0;
    // 1등이거나 이기기 직전인 상대일수록 크게 봄(보통은 누구나 1)
    const threat = (k) => 1 + L.lead * (Math.max(-.5, Math.min(1.5, rich[k] / mean - 1)) + Math.min(2, (theirs[reps.findIndex((x) => G.teamOf(s, x) === G.teamOf(s, k))] + (GOAL && balls(k) ? near(GOAL - balls(k)) : 0)) / near(1)));
    // 칸 i 가 seat 것이 되는 판 v 의 값(돈 부담은 뺀 것)
    function gain(v, i, was) {
      let g = (income(v) - base) * laps + (goals(v, seat) - mine) * L.win * T.mono;
      reps.forEach((k, n) => { // 막지 않으면 상대가 얻을 것(빈 땅) · 잃을 것(인수. 맞바꾸기에서는 상대가 얻는 것도)
        const d = was == null ? goals(withOwn(s, i, k, 0), k) - theirs[n] : theirs[n] - goals(v, k); if (d > 0 || (was != null && d < 0)) g += d * L.deny * T.mono * threat(k) / (was == null ? 2 * reps.length : 1);
      });
      if (was != null && foes.includes(was)) g += lasting(s, i) * W.visit * laps * L.hit * threat(was); // 내가 더는 내지 않을 통행료 · 상대가 잃는 벌이
      return g;
    }

    /* ---------- 돈이 줄었을 때의 위험 ---------- */
    const danger = (v, i) => { const j = G.sky.drag(v, i, seat); if (j != null) i = j; const o = v.own[i]; // 우주맵: 센 중력이 끌어가는 칸
       return o && foes.includes(o.o) ? G.fare(v, i, seat) : 0; };
    const ahead = []; for (let n = 1; n <= 12; n++) ahead.push(danger(s, (me.pos + n) % N));
    const tolls = BUY.map((t) => [t.i, danger(s, t.i)]).filter((x) => x[1]), most = Math.max(0, ...tolls.map((x) => x[1])), sellable = G.tilesOf(s, seat).reduce((a, i) => a + G.sellValue(s, i), 0);
    function risk(cash) { // 현금이 cash 만 남았을 때 잃을 것으로 보는 돈
      let r = 0; const wealth = rich[seat] || 1, lapPay = G.salaryOf(s, seat, lap + 1).base;
      if (deep) { // 세 차례를 차례대로: 앞에서 낼 통행료와 받을 월급까지 셈한 현금으로
        let c = cash; trail(seat).forEach((p) => { let out = 0; for (const [i, v] of tolls) { const q = p[i]; if (!q) continue; out += q * v; if (v > c) r += q * (v - c); if (v > c + sellable) r += q * wealth * W.ruin; } c += lapPay / W.lapTurns - out; });
      } else for (let n = 2; n <= 12; n++) { const v = ahead[n - 1]; if (v > cash) r += dist.sum[n] * (v - cash); } // 바로 다음 이동에서 모자랄 돈(반값에 팔아야 함)
      const rest = deep ? 1 - W.ahead / W.lapTurns : 1; for (const [, v] of tolls) if (v > cash) r += W.visit * .7 * rest * (v - cash); // 이번 바퀴 안에 만날 큰 통행료
      return r * T.risk * L.risk * (1 + .6 * Math.max(0, Math.min(1, r / wealth * 2.5 - .5))); // 총자산에 견주어 클수록 더 조심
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
        const d = G.toll(Object.assign({}, s, { oly: [{ t, until: 0 }] }), t) - G.toll(none, t); return d * crowd(t) * laps;
      };
      return worth(i) - (from != null && s.own[from] && !foes.includes(s.own[from].o) ? worth(from) : 0);
    }
    const grow = (x) => bestLevel(x.t, [x], s.own[x.t].lv)[0]; // START 에서 그 도시를 한 단계 올리면
    const site = (s.digs || []).find((x) => x.o === seat && s.own[x.t] && s.own[x.t].o === seat && s.own[x.t].lv === x.lv), sooner = site ? gain(withOwn(s, site.t, seat, site.to), site.t, null) * Math.min(1, Math.max(0, site.until - s.round) * .15) : 0; // 로봇 공사: 그 가게나 용원초에 서면 공짜로 바로 완성 → 앞당긴 라운드만큼의 값
    const memo = {};
    // 그 칸에 서면 얼마나 이로운가(주사위 목표 · 공항 · 리조트가 같이 씀)
    function landing(i) {
      if (i in memo) return memo[i]; const pull = G.sky.drag(s, i, seat); if (pull != null) return (memo[i] = landing(pull)); const t = type(i), o = s.own[i]; let v = 0;
      if (P.buyable(G.idOf(i))) {
        if (!o) v = bestLevel(i, G.levels(s, i, seat, -1), -1)[0];
        else if (o.o === seat || (o.o === mate && E.team.share && E.team.joint)) v = isCity(i) ? bestLevel(i, G.levels(s, i, seat, o.lv), o.lv)[0] + (E.homeCure ? (G.toll(s, i) - G.due(s, i)) * W.visit * foes.length : 0) + (G.canX2(s, i) ? (G.toll(Object.assign({}, s, { x2: Object.assign({}, s.x2, { [i]: 0 }) }), i) - G.toll(s, i)) * W.visit * foes.length : 0) : 0;
        else if (o.o === mate) v = E.team.joint && isCity(i) ? bestLevel(i, G.levels(s, i, seat, o.lv), o.lv)[0] : 0;
        else if (foes.includes(o.o)) { const c = G.fare(s, i, seat); v = -c * (c > me.cash ? 1.8 : 1); if (keen) { if (c >= bar() && G.items.holds(s, seat, "umbrella")) v *= .3; if (isCity(i) && o.lv < TOP && !G.items.locked(s, i)) { const cost = G.takeCost(s, i, seat); if (me.cash - c >= cost) v += Math.max(0, takeOver(i, cost)); } } } // 통행료를 낸 뒤 인수할 수 있으면 그 값까지
      } else if (t === "tax") v = s.pot > 0 ? s.pot : -G.taxOf(s, seat);
      else if (t === "olympics") v = Math.max(0, ...G.hostTiles(s, seat).map(hostGain));
      else if (t === "start" && E.startBuild) v = Math.max(0, ...G.growable(s, seat).map(grow));
      else if (t === "capsule" && (me.items || []).length >= E.items.max) v = E.items.full;
      else if (t === "play" && keen && GOAL) { // 구슬: 내가 이길 몫 − 거의 다 모은 상대에게 기회를 주는 것
        const up = (k) => near(GOAL - balls(k) - 1) - near(GOAL - balls(k)), odd = 1 / s.players.filter((p) => p.alive).length; v = 40 + up(seat) * odd * L.win - foes.reduce((a, k) => a + up(k) * odd * L.deny, 0);
      } else if (deep && (t === "airport" || t === "bus")) { memo[i] = W.square[t]; const far = (x) => (G.place(x.i).type && me.cash > 0 ? landing(x.i) : 0); v = Math.max(W.square[t], .6 * Math.max(...BUY.map(far))); } // 다음 차례에 원하는 곳으로
      else v = W.square[t] || 0;
      if (s.facts) { // 우주맵: 발견 상금의 어림, 햇빛 에너지, 가까이서 날아갈 곳
        if (G.sky.foggy(s, i)) v += E.space.find * .6; else if (t === "start") v = G.tilesOf(s, seat).reduce((a, k) => a + E.space.sun[G.TILES[k].side], 0);
        else if (t === "swing") { const [lo, hi] = E.space.swing; memo[i] = 0; let sum = 0; for (let n = lo; n <= hi; n++) sum += type((i + n) % N) === "swing" ? 0 : landing((i + n) % N); v = sum / (hi - lo + 1); } else if (t === "voyager") v = E.space.mail.cash * .9; else if (t === "scope") v = 200; else if (t === "quiz") v = E.space.quiz.win / s.players.length;
        else if (t === "dim") v = E.space.film.dim.win * .9; else if (t === "rose") v = G.sky.wild(s, seat).length ? 120 : E.space.film.rose.empty; else if (t === "farm") v = G.sky.crop(s); else if (t === "wreck") v = 110; else if (t === "train") { memo[i] = 0; v = Math.max(...G.TILES.filter((x) => x.corner).map((x) => landing(x.i))); }
        if (me.alien != null && G.TILES[i].corner) v += E.space.film.wreck.eat.slice(me.alien).reduce((a, x) => a + x, 0); // 외계 생물을 내보낼 모서리
      }
      if (sooner && (i === site.t || t === "start")) v += sooner;
      return (memo[i] = v);
    }
    const bar = () => (keen ? Math.max(100, most * L.save) : 150); // 통행료를 막는 캡슐 · 카드를 쓸 만한 금액(더 큰 통행료가 판에 있으면 아껴 둠)
    // 그 칸에 선 다음 차례에 만날 것(매우 어려움만): 상대 가게가 늘어선 줄 앞에는 서지 않고, 좋은 칸이 모인 곳 앞에 섬
    const then = {}, after = (i) => { if (!deep) return 0; i %= N; if (i in then) return then[i]; if (["resort", "airport", "bus"].includes(type(i))) return (then[i] = 0); let v = 0; for (let n = 2; n <= 12; n++) v += dist.sum[n] * (landing((i + n) % N) + (i + n >= N ? pay : 0)); return (then[i] = v * W.then); };
    const go = (n) => landing((me.pos + n) % N) + (me.pos + n >= N ? pay : 0) + after(me.pos + n);
    const AIMS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], turn = (v) => Math.max(2, Math.min(12, v > 12 ? 25 - v : v < 2 ? 3 - v : v)); // 막대는 끝에서 되돌아옴
    function rollValue(aim, dbl) { // 목표를 aim 으로 했을 때의 기댓값
      const o = D.odds(aim, G.control(s, seat)); let v = 0; for (let n = 2; n <= 12; n++) v += (o.sum[n] - (dbl === 2 ? o.dbl[n] : 0)) * go(n);
      return v + o.double * (dbl === 2 ? W.square.resort : W.again);
    }
    // 목표마다의 값. 어려움부터는 손이 어긋나 옆 칸에 멈추는 것까지 생각해, 양옆도 좋은 숫자를 노림
    function aims(dbl) {
      const raw = AIMS.map((n) => rollValue(n, dbl)); if (!keen) return raw; const sd = L.hand.aim, w = [-3, -2, -1, 0, 1, 2, 3].map((e) => [e, Math.exp(-e * e / (2 * sd * sd))]), sum = w.reduce((a, x) => a + x[1], 0);
      return AIMS.map((n) => w.reduce((a, [e, q]) => a + q * raw[turn(n + e) - 2], 0) / sum);
    }
    let top0 = null; const walk = () => (top0 == null ? (top0 = Math.max(...aims(s.dbl))) : top0); // 그냥 주사위를 굴릴 때의 값
    const lossOf = (a) => { const v = sellAll(s, a); return (base - income(v)) * laps + Math.max(0, mine - goals(v, seat)) * L.win; }; // 그 땅들이 사라지면 내가 잃는 것
    function sell(q) { // 받는 돈에 견주어 덜 아까운 것부터, 다 고른 뒤 없어도 되는 것은 뺌
      const loss = (i) => { const v = sellAll(s, [i]); return lossOf([i]) + G.sellValue(s, i) * .3 + reps.reduce((a, k, n) => a + Math.max(0, goals(v, k) - theirs[n]) * L.deny * .5, 0); }; // 상대가 그 땅을 사서 이길 수 있게 되면 더 아까움
      const a = G.tilesOf(s, seat).map((i) => ({ i, v: G.sellValue(s, i), l: loss(i) })).sort((x, y) => x.l / x.v - y.l / y.v), pick = []; let have = me.cash;
      for (const x of a) { if (have >= q.amt) break; pick.push(x); have += x.v; }
      for (const x of pick.slice()) if (have - x.v >= q.amt) { have -= x.v; pick.splice(pick.indexOf(x), 1); }
      return pick.map((x) => x.i);
    }
    /* ---------- 팀원 돕기 ---------- */
    const lose = (k) => lossOf(G.tilesOf(s, k)); // k 의 땅이 모두 사라지면 잃는 것
    function aidWorth(q) { // 지원했을 때 팀이 얻는 것 − 내 돈이 줄어드는 부담
      const left = G.aidsLeft(s, seat) === 1 && q.why !== "broke" ? W.team.last : 0, cost = pain(q.amt) + left;
      if (q.why === "broke") return W.team.alive + lose(q.from) - cost;
      if (q.why === "toll") return q.amt * .9 - cost; // 팀원이 땅을 반값에 팔지 않아도 됨
      return gain(withOwn(s, q.t, q.from, q.lv), q.t, q.why === "build" ? q.from : null) - (q.total - q.amt) * .3 - cost;
    }
    function wish(offers, best, from, t) { // 지원을 받아 사거나 지을 때: 혼자 할 때보다 확실히 나으면 그 단계
      const ok = offers.filter((x) => s.players[mate].cash - x.amt >= W.team.spare).map((x) => [gain(withOwn(s, t, seat, x.lv), t, from < 0 ? null : seat) - pain(me.cash) - x.amt * .5, x.lv]).sort((a, b) => b[0] - a[0])[0];
      return ok && ok[0] > Math.max(0, best) + L.ask ? ok[1] : null;
    }
    /* ---------- 캡슐(용원) ---------- */
    // 지금 쓰면 얼마나 이로운가 → [값, 수]. 쓸 수 없으면 null. 저절로 쓰이는 것(우산 · 거울 · 미끄러지기)은 여기 없음
    const pickOf = (list, f) => list.map((x) => [f(x), x]).sort((a, b) => b[0] - a[0])[0];
    const weigh = (i, lv) => (G.toll(s, i) - (lv == null ? 0 : G.toll(withOwn(s, i, s.own[i].o, lv), i))) * W.visit * laps * (L.hit + .3) * threat(s.own[i].o); // 상대 가게의 통행료가 그만큼 줄면 내게 이로운 정도
    const USE = {
      balloon: (c) => { const [v, t] = pickOf(c.tiles, (i) => takeOver(i, G.items.half(s, i, seat))); return [v, { t }]; },
      lock: () => [G.tilesOf(s, seat).filter(isCity).reduce((a, i) => a + Math.min(1, soonAll(i, 3)) * .3 * lossOf([i]), 0) + 25 * G.tilesOf(s, seat).length],
      scooter: () => [Math.max(...Array.from({ length: N }, (_, n) => (n ? landing((me.pos + n) % N) + (me.pos + n >= N ? pay : 0) + after(me.pos + n) : -1e9))) - walk()],
      twice: () => { let a = 0, b = 0; for (const x of AIMS) for (const y of AIMS) { const p = dist.sum[x] * dist.sum[y]; a += p * Math.max(go(x), go(y)); b += p * go(x); } return [a - b]; },
      top: () => [board()], yoyo: () => [board() + pay * me.pos / N - walk()], home: () => [landing(0) + pay + after(0) - walk()],
      horn: (c) => { const [v, t] = pickOf(c.tiles, (i) => (G.due(Object.assign({}, s, { x2: Object.assign({}, s.x2, { [i]: s.round + 9 }) }), i) - G.due(s, i)) * soonAll(i, E.items.rounds)); return [v, { t }]; },
      block: (c) => { const [v, t] = pickOf(c.tiles, lift); return [v, { t }]; },
      dash: () => { let v = 0; for (const n of AIMS) { let sum = 0; for (let i = 1; i < n; i++) sum += G.due(s, (me.pos + i) % N) * (foeAt(me.pos + i) ? E.items.dash.rate : 0); v += dist.sum[n] * (Math.min(E.items.dash.max, sum) + ahead[n - 1]); } return [v]; },
      toxin: (c) => { const [v, to] = pickOf(c.who, (k) => G.tilesOf(s, seat).reduce((a, i) => a + soon(k, i, 3) * G.fare(s, i, k), 0) + 20 * threat(k)); return [v, { to }]; },
      hand: (c) => { const [v, to] = pickOf(c.who, (k) => G.items.pull(s, seat, k).amt); return [v, { to }]; },
      cure: () => { const l = me.leech, V = { toxin: ahead.reduce((a, v, n) => a + v * (dist.sum[n + 1] || 0), 40), leech: l ? l.left * Math.max(E.items.leech.min, me.cash * E.items.leech.rate) : 0, nopay: wage.base * .9, web: 40, bans: 70, nap: 120 }; return [G.items.ill(s, seat).reduce((a, x) => a + (V[x] || 0), 0)]; },
      ttakji: (c) => { const [v, to] = pickOf(c.who, (k) => ((s.players[k].items || []).length ? 170 : 15) + 15 * threat(k)); return [v, { to }]; },
      vbreak: (c) => { const [v, t] = pickOf(c.tiles, (i) => (s.own[i].lv === TOP ? weigh(i, 0) : gain(withOwn(s, i, seat, 0), i, s.own[i].o)) + (G.invested(i, s.own[i].lv) - G.price(i)) * .25 * threat(s.own[i].o)); return [v, { t }]; },
      vwipe: (c) => { const [v, side] = pickOf(c.sides, (x) => G.items.lines(s, seat, "vwipe", x).reduce((a, i) => { const lv = E.down(s.own[i].lv); return a + weigh(i, lv) + (G.buildCost(i, s.own[i].lv) - G.buildCost(i, lv)) * .25; }, 0)); return [v, { side }]; },
      vcool: (c) => { const [v, side] = pickOf(c.sides, (x) => G.items.rowWho(s, seat, x).reduce((a, k) => a + 110 * threat(k) + tolls.reduce((b, [i, d]) => b + (s.own[i] && s.own[i].o === k ? d * (keen ? trail(seat)[0][i] : W.visit / W.lapTurns) : 0), 0), 0)); return [v, { side }]; },
      vsleep: (c) => { const [v, to] = pickOf(c.who, (k) => 110 * threat(k)); return [v, { to }]; }, vweb: (c) => { const [v, to] = pickOf(c.who, (k) => 45 * threat(k)); return [v, { to }]; },
      vleech: (c) => { const L1 = E.items.leech, [v, to] = pickOf(c.who, (k) => Math.min(s.players[k].cash, L1.turns * Math.max(L1.min, s.players[k].cash * L1.rate)) * (.9 + .1 * threat(k))); return [v, { to }]; },
      vban: (c) => { const [v, t] = pickOf(c.tiles, (i) => 30 * threat(s.own[i].o) + (G.toll(s, i, E.up(s.own[i].lv), s.own[i].o) - G.toll(s, i)) * W.visit * .5); return [v, { t }]; },
      vhalf: () => [foes.reduce((a, k) => a + (s.players[k].nopay ? 0 : G.salaryOf(s, k, G.lapOf(s, k) + 1).base * .35 * threat(k)) + (s.players[k].items || []).length * 50, 0)],
      vrain: () => [Math.min(E.items.rain[0] * E.items.rain[1], foes.reduce((a, k) => a + s.players[k].cash, 0))],
      vswap: (c) => { const [v, to] = pickOf(c.who, (k) => (s.players[k].pos - me.pos) / N * pay * (1 + .3 * threat(k)) + after(s.players[k].pos) - after(me.pos)); return [v, { to }]; },
    };
    const foeAt = (i) => { const o = s.own[i % N]; return !!o && foes.includes(o.o); }, lift = (t) => bestLevel(t, [{ lv: E.up(s.own[t].lv), cost: 0 }], s.own[t].lv)[0]; let flat = null; const board = () => (flat == null ? (flat = Array.from({ length: N }, (_, i) => landing(i)).reduce((a, b) => a + b, 0) / N) : flat); // board 아무 칸에나 설 때의 평균
    const useValue = (id) => { const c = USE[id] && G.items.choices(s, seat, id); return c ? USE[id](c) : null; };
    /* ---------- 도서관 책(용원): 남은 경기 동안 그 능력치가 벌어 줄 돈 ---------- */
    function bookWorth(up) {
      const u = E.bookUp[up], turns = laps * W.lapTurns, mineT = G.tilesOf(s, seat).reduce((a, i) => a + G.due(s, i) * crowd(i), 0) * laps, gos = AIMS.map((n) => landing((me.pos + n) % N));
      const V = { take: mineT, give: tolls.reduce((a, x) => a + x[1], 0) * W.visit * laps, salary: wage.base * laps, land: BUY.filter((t) => !s.own[t.i]).reduce((a, t) => a + G.price(t.i), 0) * .35, build: G.tilesOf(s, seat).filter(isCity).reduce((a, i) => a + G.buildCost(i, TOP) - G.buildCost(i, s.own[i].lv), 0) * .5,
        mark: G.tilesOf(s, seat).filter((i) => s.own[i].lv === TOP).reduce((a, i) => a + G.due(s, i) * crowd(i), 0) * laps, aim: (Math.max(...gos) - gos.reduce((a, b) => a + b, 0) / 11) * turns * .5, more: Math.max(60, board()) * turns, deal: 500 * laps, sold: 200 * laps, play: 300 * laps, claw: 250 * laps, gym: 200 * laps, gold: 250 * laps, ward: 150 * laps };
      return u * (V[up] || 0);
    }
    return { L, me, foes, mate, keen, deep, near, threat, soon, soonAll, lossOf, bar, aims, walk, after, lift, buyAt, useValue, bookWorth, AIMS, turn, rich, aidWorth, wish, bestLevel, grow, takeOver, hostGain, landing, rollValue, go, pay, pain, sell, gain, goals };
  }

  const CM_CARD = (id) => need("chance").get(id);
  const CARD = ["angel", "shield", "discount-coupon", "takeover-coupon", "resort-escape"]; // 두 장 가운데 남길 카드
  const want = (id) => W.items[id] || 150;
  const MOVES = ["scooter", "twice", "yoyo", "home"]; // 쓰면 바로 움직이므로 다른 캡슐 뒤에
  // 주사위를 던지기 전에 쓸 캡슐(용원). W.items 만큼 이로울 때까지 아껴 두고(난이도마다 기다리는 정도 L.wait), 가방이 가득하거나 경기가 얼마 안 남으면 덜 좋은 때라도 씀
  function item(s, seat, A, rnd) {
    const have = s.players[seat].items || []; if (!have.length) return null; const { L } = A, sly = G.items.canTrick(s, seat), poor = have.slice().sort((a, b) => want(a) - want(b))[0];
    if (sly.length && want(poor) < W.trick && rnd() < L.wait) return { k: "trick", id: poor, to: sly.slice().sort((a, b) => A.threat(b) - A.threat(a))[0] };
    const need = L.wait * (have.length >= E.items.max ? .5 : 1) * (s.last ? .2 : 1), all = have.map((id) => [id, A.useValue(id)]).filter(([id, u]) => u && u[0] > 0 && u[0] >= want(id) * need);
    all.sort((a, b) => MOVES.includes(a[0]) - MOVES.includes(b[0]) || b[1][0] - a[1][0]); return all.length ? Object.assign({ k: "item", id: all[0][0] }, all[0][1][1]) : null;
  }
  const norm = (rnd) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); // 손이 어긋나는 정도(표준정규)
  function pick(s, seat, level, style, rnd) {
    const q = s.pend, A = make(s, seat, level, style), { L, me } = A, wob = (v) => v * (1 + (rnd() * 2 - 1) * L.noise), top = (list, f) => { const a = list.map((x) => [wob(f(x)), x]).sort((a, b) => b[0] - a[0]); return a[a.length > 1 && L.slip && rnd() < L.slip ? 1 : 0]; }; // slip: 드물게 두 번째로 좋은 것을 고름
    if (s.phase === "roll") { const it = item(s, seat, A, rnd); if (it) return it; // 주사위 목표를 정하고, 사람처럼 손이 어긋남
      const v = A.aims(s.dbl), aim = top(A.AIMS, (n) => v[n - 2])[1]; return { k: "roll", aim: A.turn(aim + Math.round(L.hand.aim * norm(rnd))) };
    }
    if (q.k === "find") return { k: "find" }; if (q.k === "swing") { const [lo, hi] = E.space.swing; return { k: "swing", n: lo + Math.min(hi - lo, Math.floor(rnd() * (hi - lo + 1))) }; }
    if (q.k === "scope") { const star = (i) => (G.place(i).planet ? 60 : 0); return { k: "scope", t: top(q.tiles, (i) => (G.price(i) <= me.cash ? Math.max(0, A.buyAt(i, 0, G.price(i))) : 0) + star(i) + 1)[1] }; }
    if (q.k === "signal") { const up = G.growable(s, seat).map(A.grow), v = { cash: E.space.mail.cash, build: up.length ? Math.max(...up) * .8 : 0, rose: G.sky.wild(s, seat).length ? 120 : 0 }; return { k: "signal", what: top(q.see, (x) => v[x])[1] }; }
    if (q.k === "dim") return { k: "dim", to: top(q.to, (k) => 40 + s.players[k].pos - (A.foes.includes(k) ? G.worth(s, k) / 400 : -20))[1] }; // 태양이 가까운 사람, 그 가운데 덜 앞선 사람
    if (q.k === "rose") return { k: "rose", t: top(q.tiles, (i) => (G.place(i).planet ? 400 : 0) + G.toll(s, i) * (isCity(i) ? 1 : .5) + 1)[1] };
    if (q.k === "train") return { k: "train", t: top(q.tiles, (i) => A.landing(i) + (i === 0 ? 900 : 0) + 1)[1] }; if (q.k === "wreck") return me.cash < 300 || wob(110) > 0 && rnd() < .8 ? { k: "wreck" } : { k: "pass" };
    if (q.k === "meteor") { // 상대의 높은 건물을 겨누지만 손이 어긋나 옆 칸에 떨어지기도 함
      const t = top(BUY.map((x) => x.i), (i) => { const o = s.own[i]; return !o || !A.foes.includes(o.o) || o.lv < 1 || o.lv > 3 ? 0 : (G.toll(s, i) - G.toll(withOwn(s, i, o.o, E.down(o.lv)), i)) * A.threat(o.o); }), side = G.TILES[t[1]].side, row = G.TILES.filter((x) => x.side === side && !x.corner).map((x) => x.i); if (t[0] <= 0) return { k: "pass" };
      const at = row.indexOf(t[1]) + Math.round(norm(rnd) * L.hand.aim * .7); return { k: "meteor", t: row[Math.max(0, Math.min(row.length - 1, at))] };
    }
    if (q.k === "buy" || q.k === "build") {
      const from = q.k === "buy" ? -1 : s.own[q.t].lv, b = A.bestLevel(q.t, q.lv.map((x) => Object.assign({}, x)), from), of = G.aidOffer(s), lv = of.length ? A.wish(of, b[0], from, q.t) : null; if (lv != null) return { k: "helpAid", lv };
      return b[1] == null || wob(b[0]) <= 0 || (L.slip && b[0] < 200 && rnd() < L.slip) ? { k: "pass" } : { k: q.k, lv: b[1] };
    }
    if (q.k === "acquire") { const cost = q.canLess ? q.less : q.can ? q.cost : 0; return cost && wob(A.takeOver(q.t, cost)) > 0 ? { k: "acquire", card: !!q.canLess } : { k: "pass" }; }
    if (q.k === "toll") {
      const big = q.amt >= A.bar() || q.amt > me.cash, by = q.slip ? [1, -1].filter((d) => d > 0 || q.slip > 1).map((d) => [A.landing((me.pos + d) % N) + (me.pos + d >= N ? A.pay : 0), d]).sort((a, b) => b[0] - a[0])[0] : null, out = by && by[0] > -q.amt * .5; // 미끄러진 칸이 더 비싸면 쓰지 않음
      if (A.keen && out && big && by[0] >= 0) return { k: "toll", slip: by[1] }; if (q.umb && big) return { k: "toll", umb: true }; if (out && big) return { k: "toll", slip: by[1] };
      if (q.card && (q.amt - q.less >= Math.max(100, A.bar() * .5) || q.amt > me.cash)) return { k: "toll", card: true };
      return G.guardOffer(s) != null && (q.amt > me.cash || q.amt >= W.team.cover) ? { k: "helpGuard" } : { k: "toll", card: false };
    }
    if (q.k === "shelf" && A.keen) return { k: "shelf", pick: top(q.see.map((id, k) => k), (k) => A.bookWorth(E.books[q.see[k]][1]))[1] };
    if (q.k === "shelf") { const w = ["take", "build", "mark", "aim", "more", "salary", "land", "give", "deal", "gold", "play", "gym", "ward", "claw", "sold"]; return { k: "shelf", pick: q.see.map((id, k) => [w.indexOf(E.books[id][1]), k]).sort((a, b) => a[0] - b[0])[0][1] }; }
    if (q.k === "robot") return { k: "robot", t: top(q.tiles, (t) => A.grow({ t, lv: E.up(s.own[t].lv), cost: 0, toll: G.toll(s, t, E.up(s.own[t].lv), seat) }))[1] };
    if (q.k === "agenda") { // 내 가게가 벌어 줄 돈과 내가 낼 돈을 견줌
      const mineT = G.tilesOf(s, seat).reduce((a, i) => a + G.due(s, i), 0), foeT = A.foes.reduce((a, k) => a + G.tilesOf(s, k).reduce((v, i) => v + G.due(s, i), 0) / A.foes.length, 0), up = (mineT - foeT) * W.visit, last = A.foes.every((k) => G.worth(s, k) >= G.worth(s, seat));
      const v = { half: -up / 2 + (q.out ? mineT * W.visit / 2 : 0), twofold: up + (q.out ? foeT * W.visit : 0), nobuild: q.out ? 120 : 10, nocap: q.out && (me.items || []).length ? 90 : 20, gift: 60, fund: last ? E.clubs.fund * A.foes.length : q.out ? 0 : -E.clubs.fund }, id = top(q.list, (x) => v[x])[1];
      return { k: "agenda", id, ...(q.out && id !== "gift" && { out: 1 }) };
    }
    if (q.k === "gym") return { k: "gym", taps: Math.max(5, Math.min(E.gym.max, Math.round(L.hand.tap[0] + L.hand.tap[1] * norm(rnd)))) }; // 난이도마다의 손 빠르기
    if (q.k === "lift") return { k: "lift" };
    if (q.k === "fish") { // 통발은 상대들이 곧 지나갈 칸에, 갈매기는 현금이 가장 많은 사람에게
      const left = (v, k) => Math.min(v, s.players[k].cash), all = E.fish.gull.reduce((a, b) => a + b, 0), gull = top(q.who, (k) => left(all, k) * (.9 + .1 * A.threat(k))), old = (s.traps || []).some((x) => x.o === seat); // old: 이미 놓은 내 통발(옮기면 사라짐)
      const hit = (t) => 1 - Math.exp(-q.who.reduce((v, k) => v + A.soon(k, t, W.ahead) + W.visit * W.again2, 0)), trap = top(q.tiles, (t) => hit(t) * q.who.reduce((v, k) => v + left(E.fish.trap, k), 0) / q.who.length * (old ? .4 : 1) + rnd() * 6);
      return (A.keen ? gull[0] >= trap[0] : rnd() < .5) ? { k: "fish", how: "gull", to: gull[1] } : { k: "fish", how: "trap", t: trap[1] };
    }
    if (q.k === "claw") return me.cash < L.hand.rich ? { k: "pass" } : { k: "claw", off: Math.min(100, Math.abs(L.hand.claw * norm(rnd))) }; // 어긋남만 정함. 상금과 성공 폭은 economy.js 의 claw
    if (q.k === "twice") { const v = q.see.map((x) => A.go(x[0] + x[1])); return { k: "twice", pick: v[1] > v[0] ? 1 : 0 }; }
    if (q.k === "capsule") return { k: "capsule", pick: q.see ? top([0, 1, 2], (k) => { const u = A.keen && A.useValue(q.see[k]); return want(q.see[k]) + (u ? Math.max(0, Math.min(1500, u[0])) * .5 : 0); })[1] : Math.floor(rnd() * 3) };
    if (q.k === "flea") { // 바꾼 뒤 판이 확실히 나아질 때만
      const all = q.mine.flatMap((m) => q.tiles.filter((t) => G.items.fair(s, m, t)).map((t) => [m, t])); const b = top(all, ([m, t]) => { const v = withOwn(withOwn(s, m, s.own[t].o, s.own[m].lv), t, seat, s.own[t].lv), d = G.items.gap(s, m, t); return A.gain(v, t, s.own[t].o) - (d > 0 ? A.pain(d) : d * .4); });
      return b && b[0] > 60 ? { k: "flea", mine: b[1][0], t: b[1][1] } : { k: "pass" };
    }
    if (q.k === "aid") return { k: "aid", ok: wob(A.aidWorth(q)) > 0 };
    if (q.k === "cover") return { k: "cover", use: q.amt >= W.team.cover || q.amt > s.players[q.from].cash };
    if (q.k === "debt" && G.aidOffer(s).some((x) => s.players[A.mate].cash - x.amt >= W.team.spare)) return { k: "helpAid" };
    if (q.k === "debt") return { k: "debt", tiles: A.sell(q) };
    if (q.k === "resort") {
      if (q.ticket) return { k: "resort", how: "ticket" }; if (me.cash < q.fee) return { k: "resort", how: "roll" };
      const v = A.rollValue(null, 0) + A.pay * .15; // 나가서 얻을 것 (머물면 1/6 로 나감)
      const turn = Math.max(0, wob(v)) * .54; let wait = 0; // 한 차례를 놓치는 값 · 내지 않고 더블에 도전할 때의 손해(다음 차례에 싸진 요금을 내거나 무료로 나가는 것까지)
      for (let n = E.resort.maxTurns; n >= q.nth; n--) wait = 5 / 6 * (turn + (n < E.resort.maxTurns ? Math.min(G.resortFee(s, seat, n + 1), wait) : 0));
      return { k: "resort", how: wait > q.fee ? "pay" : "roll" };
    }
    if (q.k === "olympics") { const b = top(q.tiles, A.hostGain); return q.skip && b[0] <= 0 ? { k: "pass" } : { k: "olympics", t: b[1] }; }
    if (q.k === "develop") { const b = top(q.list, A.grow); return b[0] <= 0 ? { k: "pass" } : { k: "develop", t: b[1].t }; }
    if (q.k === "invite" && A.keen) return (G.TILES[q.t].type !== "casino" || me.cash >= 1500) && A.landing(q.t) + A.after(q.t) > A.walk() ? { k: "invite" } : { k: "pass" };
    if (q.k === "invite") return (["chance", "capsule"].includes(G.TILES[q.t].type) || me.cash >= 1500) && rnd() < .6 ? { k: "invite" } : { k: "pass" };
    if (q.k === "fly") {
      const cost = (t) => (q.per ? q.per * ((t - me.pos + N) % N) : q.fee), worth = (t) => { const n = (t - me.pos + N) % N; return (q.per ? -cost(t) : 0) + A.landing(t) + A.after(t) + (me.pos + n >= N ? A.pay : 0); }, b = top([...Array(N).keys()].filter((t) => t !== me.pos && type(t) !== "resort" && cost(t) <= me.cash), worth);
      return !q.stay || b[0] - (q.per ? 0 : q.fee) > A.walk() ? { k: "fly", t: b[1] } : { k: "pass" };
    }
    if (q.k === "casino") { // 평균은 본전이라 돈이 넉넉할 때만 재미로. 결과는 미리 볼 수 없음
      const st = G.standing(s), behind = st.length > 1 && (st.find((x) => x[0] === G.teamOf(s, seat)) || [0, 0])[1] < st[0][1] * W.macau.behind; if (!q.step && q.all && W.macau.all) { if (behind && rnd() < W.macau.all) return { k: "casino", pick: rnd() < .5 ? 0 : 1, bet: me.cash }; } // 크게 뒤졌으면 올인으로 역전을 노림
      const can = q.step ? [] : (q.bets || [q.bet]).filter((b) => me.cash >= b * W.macau.rich), M = E.macau.mult, fair = G.odds(q.step, q.luck, q.whole) * M[q.step] / (q.step ? M[q.step - 1] : 1), more = A.keen ? (fair > 1.02 || (behind && rnd() < .6) || (!q.step && rnd() < .35)) && (q.step || can.length) : q.step ? rnd() < W.macau.on[q.step - 1] : can.length && rnd() < W.macau.join; if (!more) return { k: "pass" };
      const pick = rnd() < .5 ? 0 : 1; return q.step ? { k: "casino", pick } : { k: "casino", pick, bet: A.keen ? can[fair > 1.02 || behind ? can.length - 1 : 0] : can[Math.floor(rnd() * can.length)] }; // 어려움부터는 이로울 때와 크게 뒤졌을 때만 크게 걸고 이어 감
    }
    if (q.k === "guard") return { k: "guard", use: (q.for === seat && (!A.keen || q.card === "cash-grab" || A.lossOf([q.x.t]) * .5 + G.due(s, q.x.t) >= W.team.guard)) || (q.card === "cash-grab" ? G.chanceFx.rob.amount(s, q.x.t, CM_CARD(q.card).fx) >= W.team.cover : G.toll(s, q.x.t) >= W.team.cover || E.up(s.own[q.x.t].lv) >= 4) }; // 팀원 대신은 지킬 만한 도시일 때만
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
    if (q.k === "target" && q.pick === "player") return top(G.chanceMoves(s), (m) => s.players[m.t].cash * A.threat(m.t))[1];
    if (q.k === "target" && q.card === "free-build") return top(G.chanceMoves(s), (m) => A.grow({ t: m.t, lv: E.up(s.own[m.t].lv), cost: 0, toll: G.toll(s, m.t, E.up(s.own[m.t].lv), seat) }))[1];
    if (q.k === "target") { // 통행료가 크고 주인이 이기는 데 필요한 도시부터
      const area = (t) => (q.pick === "group" ? q.tiles.filter((i) => G.place(i).group === G.place(t).group) : [t]), late = q.card !== "earthquake" && q.card !== "alien-invasion"; // 통행료를 줄이거나 빼앗는 카드는 이미 줄어든 도시의 값을 낮게 봄
      const hurt = (m) => area(m.t).reduce((a, i) => a + (late ? G.due(s, i) : G.toll(s, i)) * (1 + A.goals(s, s.own[i].o) / W.hurt) * A.threat(s.own[i].o), 0) - (m.mine == null ? 0 : G.due(s, m.mine)) + (q.card === "forced-takeover" ? A.takeOver(m.t, G.due(s, m.t)) : q.card === "land-grab" ? A.takeOver(m.t, 0) : 0); return top(G.chanceMoves(s), hurt)[1];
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
