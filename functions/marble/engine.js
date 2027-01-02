// 복사본 — 고치지 말 것. 원본: assets/marble/js/engine.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 규칙 엔진 (화면 · 서버 공용, 순수 함수)
 * ---------------------------------------------------------
 * create(opt, rnd, now) → 상태 s · apply(s, 자리, 수, { rnd, now }) → 새 상태(원본은 그대로) · 안 되는 수면 Error
 * 주사위 · 카드는 rnd(서버에서는 crypto 로 만든 씨앗)로만 뽑음 → 숨길 정보가 없어 상태를 그대로 모두에게 보여 줌
 * s.log = 방금 일어난 일(번호 n 순서) — 화면은 자기가 본 번호 다음부터 차례로 연출만 재생
 * 돈 단위는 만원(정수). 주사위는 dice.js, 숫자는 economy.js, 배치는 board.js, 카드는 chance.js(진행 chance-fx.js), 승리 조건은 victory.js
 * 온라인 판정은 functions/marble 의 복사본 — 고치면 `node scripts/sync-marble.mjs`
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const need = (n) => (node ? require("./" + n + ".js") : root.CM[n.replace(/-(.)/g, (m, c) => c.toUpperCase())]);
  const B = need("board"), P = need("places"), E = need("economy"), C = need("chance"), CF = need("chance-fx"), V = need("victory"), D = need("dice"), CH = need("characters"), HOT = need("hot"), MP = need("maps"), TM = need("team"), YW = need("yongwon"), HR = need("horror"), LEVELS = need("com").LEVELS;
  let N = B.SIZE; const KEEP = 80;
  const place = (i) => P.PLACES[B.TILES[i].id];
  const idOf = (i) => B.TILES[i].id;
  const isCity = (i) => place(i).type === "city";
  const buyable = (i) => P.buyable(idOf(i));
  const TILES = [], CITIES = [];
  MP.on(() => { // 맵이 바뀌면 칸 수까지 새로(배열은 그대로)
    N = B.SIZE; TILES.splice(0, TILES.length, ...B.TILES.map((t) => ({ i: t.i, id: t.id, side: t.side, corner: t.corner, type: place(t.i).type, group: place(t.i).group || null })));
    CITIES.splice(0, CITIES.length, ...TILES.filter((t) => t.type === "city").map((t) => t.i));
  });
  const keyOf = (i) => MP.key(idOf(i)); // 숫자표에서 찾을 이름
  const bad = (m, code) => { const e = new Error(m); e.code = code || "rule"; throw e; };

  // 씨앗 하나로 난수 만들기(서버 트랜잭션이 다시 돌아도 같은 결과)
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- 계산(저장하지 않음) ---------- */
  const whole = (v) => Math[E.rounding](+v.toFixed(6)), won = (v) => { const c = MP.coin(); return whole(v / c) * c; }; // 소수점 처리는 여기 한 곳. 용원은 100원(= 2만) 단위까지만(사용자 2027-01-01 「돈은 100원 단위까지만 표현하자」): 화면이 아니라 계산에서 맞춰 어느 기기나 같음. 금액을 새로 계산하면 꼭 won 을 거칠 것
  const price = (i) => E.step("price")[keyOf(i)] || 0;
  const tollBase = (i) => { const b = E.step("tollBase"); return b ? b.flat + price(i) * b.slope : price(i); }; // 도시 통행료의 기준: 싼 도시와 비싼 도시의 차이를 좁힘. 없으면 땅값 그대로(예전 규칙)
  const tidy = (n) => { const u = E.step("unit") || (E.step("tollBase") || {}).unit || 1; return won(whole(n / u) * u); };
  const buildCost = (i, lv) => { const u = E.step("unit") || 1; return won(whole(price(i) * E.step("build")[lv] / u) * u); };                 // 그 단계까지의 누적 건설비
  const invested = (i, lv) => price(i) + buildCost(i, lv);                  // 토지 + 건물에 들인 돈
  // 부동산의 값 셋: 기본 가치 invested(땅값 + 단계) · 취득원가 own[칸].paid(지금 주인이 사고 짓고 인수하며 낸 돈, 통행료는 넣지 않음) · 매각 기준가(둘 중 낮은 값). 어디에 무엇을 쓰는지는 E.basis
  //   저장하는 것은 paid 하나뿐, 나머지는 늘 계산
  const VALUE = { base: (b) => b, paid: (b, p) => p, min: (b, p) => Math.min(b, p) };
  const valueOf = (s, i, use) => { const o = s.own[i], b = invested(i, o.lv); return VALUE[E.basis[use]](b, o.paid == null ? b : o.paid); };
  const sellValue = (s, i) => { const v = valueOf(s, i, "sell"), R = E.step("sell"), land = R ? Math.min(price(i), v) : 0; return won(R ? land * R.land + (v - land) * R.build : v * E.sellRate); }; // 땅값은 제값, 건물은 반값
  const teamOf = (s, seat) => s.players[seat].team;
  const tilesOf = (s, seat) => Object.keys(s.own).map(Number).filter((i) => s.own[i].o === seat);
  const groupTiles = (g) => TILES.filter((t) => t.group === g);
  const sideTiles = (s, seat) => Object.keys(s.own).map(Number).filter((i) => teamOf(s, s.own[i].o) === teamOf(s, seat)); // 같은 편이 가진 칸(개인전은 자기 것)
  function monopoly(s, i) { // 같은 색 도시를 한 편이 모두(팀전은 두 사람 것을 합쳐서)
    const o = s.own[i]; if (!o || !isCity(i)) return false;
    return groupTiles(place(i).group).every((t) => s.own[t.i] && teamOf(s, s.own[t.i].o) === teamOf(s, o.o));
  }
  const hasX2 = (s, i) => i in s.x2, isHot = (s, i) => s.hot.t.includes(i);
  const canX2 = (s, i) => E.x2.home != null && isCity(i) && s.own[i].lv >= E.x2.home && !hasX2(s, i);
  const hostTiles = (s, seat) => (E.team.host ? sideTiles : tilesOf)(s, seat).filter(isCity); // 올림픽을 열 수 있는 도시(팀전은 팀원 도시까지)
  const ourTiles = (s, seat) => (E.team.share ? sideTiles : tilesOf)(s, seat); // 「내 땅」에 걸리는 규칙이 미치는 칸(팀전은 팀원 땅까지). 돈을 내려고 파는 땅은 자기 것만이라 tilesOf
  const hosting = (s, i) => s.oly.some((x) => x.t === i);
  const premiumStage = (s, i) => { const g = E.premium.growthById[keyOf(i)] || E.premium.growth; return Math.min(s.visits[i] || 0, g.length - 1); };
  const tideOf = (s) => (s.map ? MP.tide(s.map, s.round) : null);
  function stack(list) {
    const v = E.tollStack === "add" ? 1 + list.reduce((a, r) => a + r - 1, 0) : E.tollStack === "max" ? Math.max(1, ...list) : list.reduce((a, r) => a * r, 1);
    return Math.min(v, E.tollCap);
  }
  // 용원: 누군가 마친 바퀴 수에 따라 모두의 통행료에 곱하는 수(없으면 1)
  const farthest = (s) => Math.max(...s.players.map((p) => p.laps)), surges = (s) => (s.players.length === 4 && !s.opt.team && E.step("surgeQuad")) || E.step("surge") || [], surge = (s) => surges(s).reduce((v, [lap, rate]) => (farthest(s) >= lap ? rate : v), 1);
  // lv · seat 을 주면 「지으면 얼마」 미리 보기
  function toll(s, i, lv, seat) {
    if (seat != null) return toll(Object.assign({}, s, { own: Object.assign({}, s.own, { [i]: { o: seat, lv: lv || 0 } }) }), i); // 산 뒤의 모습으로 계산(독점 완성까지)
    const o = s.own[i], L = o ? o.lv : 0, who = o ? o.o : null, type = place(i).type;
    if (type === "nature") {
      const n = who == null ? 1 : sideTiles(s, who).filter((t) => place(t).type === "nature" && t !== i).length + 1;
      const T1 = E.step("nature"); return won(T1.toll[keyOf(i)] * T1.growth[Math.min(n, T1.growth.length) - 1]);
    }
    if (type === "premium") { const g = E.premium.growthById[keyOf(i)] || E.premium.growth; return won(E.premium.toll[keyOf(i)] * g[premiumStage(s, i)]); }
    if (type !== "city") return 0;
    return won(tidy(tollBase(i) * rule(s, "toll")[L]) * stack(effects(s, i).map((x) => x.rate)) * (1 + (who == null ? 0 : lift(s, i, who, L))) * surge(s)); // 도깨비방망이(도서관 책)는 배수를 다 합친 뒤에
  }
  // 도시에 걸린 통행료 효과(계산과 화면의 상세 안내가 같은 목록을 씀)
  function effects(s, i) {
    const m = []; if (!isCity(i)) return m;
    if (monopoly(s, i)) m.push({ k: "mono", rate: E.monopoly.rate });
    if (isHot(s, i)) m.push({ k: "hot", rate: E.hot.rate, left: s.hot.next - s.round });
    const w = tideOf(s); if (w && w.groups.includes(place(i).group)) m.push({ k: "tide", rate: E.tide.rate, left: w.left, high: w.high });
    const ad = Y.adOf(s, i); if (ad) m.push({ k: "ad", rate: E.clubs.ad.rate, left: ad.until - s.round });
    if (hasX2(s, i)) m.push({ k: "x2", rate: E.x2.rate, left: s.x2[i] ? s.x2[i] - s.round : 0 });
    if (hosting(s, i)) m.push({ k: "olympics", rate: E.olympics.rate });
    return m;
  }
  // 카드로 줄어든 통행료: 배율을 모두 합산한 금액에 마지막으로 곱함. s.cuts = [{ id 카드, tiles, off 줄어드는 비율, once 한 번 쓰면 끝, until 라운드(0 = 계속) }]
  const cutsOn = (s, i) => s.cuts.filter((c) => c.tiles.includes(i));
  const due = (s, i) => won(cutsOn(s, i).reduce((v, c) => v * (1 - c.off), toll(s, i)));
  // 그 자리의 사람이 실제로 낼 통행료: 추격전의 1등이면 현상금까지
  const hunted = (s, seat) => !!E.chase && s.chase != null && teamOf(s, seat) === s.chase;
  const fare = (s, i, seat) => { const cut = perk(s, seat, "fee") + gain(s, seat, "give"), v = due(s, i) * (hunted(s, seat) ? E.chase.toll : 1) * (s.players[seat].toxin && E.items ? E.items.toxin : 1) * Y.ruled(s, i, seat) * Z.fame(s, i); return won(cut ? v * (1 - cut) : v); }; // 변호사는 내는 돈만 줄어듦(땅의 통행료는 그대로)
  // 파산 위험(화면의 붉은 테두리는 out 이 E.danger.out 보다 클 때): 다음에 두 주사위로 갈 수 있는 칸의 통행료를 보고 { sell 다 팔면 받을 돈, most 가장 큰 통행료, short 현금으로 못 낼 확률, out 다 팔아도 못 내 파산할 확률 }
  function risk(s, seat) {
    const p = s.players[seat], sell = tilesOf(s, seat).reduce((a, i) => a + sellValue(s, i), 0), o = D.odds(null).sum, r = { sell, most: 0, short: 0, out: 0 };
    for (let n = 2; n <= 12; n++) { const i = (p.pos + n) % N, w = s.own[i]; if (!w || teamOf(s, w.o) === teamOf(s, seat)) continue; const d = fare(s, i, seat); r.most = Math.max(r.most, d); if (d > p.cash) r.short += o[n]; if (d > p.cash + sell) r.out += o[n]; }
    return r;
  }
  const worth = (s, seat) => s.players[seat].cash + tilesOf(s, seat).reduce((a, i) => a + valueOf(s, i, "asset"), 0);
  const lapOf = (s, seat) => s.players[seat].laps + 1;                      // 바퀴차(시작 = 1)
  const taxOf = (s, seat) => Math.min(s.players[seat].cash, won(s.players[seat].cash * E.tax.rate));
  const resortFee = (s, seat, nth) => won(E.at(E.resortFee, lapOf(s, seat)) * (E.resort.feeStep ? E.at(E.resort.feeStep, nth || 1) : 1)), airFare = (s, seat) => E.at(E.airFare, lapOf(s, seat));
  const acquireCost = (s, i) => won(valueOf(s, i, "acquire") * (purse(s.players.length).acquireRate || E.acquire.rate));
  // 캐릭터 능력(characters.js). 값은 캐릭터 id 와 바퀴차로만 계산
  const perk = (s, seat, kind) => CH.rate(s.players[seat].char, lapOf(s, seat), kind);
  const markupOf = (s, i) => (s.own[i] ? Math.max(...s.players.map((p, k) => (k === s.own[i].o || (E.team.share && p.alive && teamOf(s, k) === teamOf(s, s.own[i].o)) ? perk(s, k, "markup") : 0))) : 0); // 협상가 만렙의 웃돈. 팀전은 팀원 도시도(겹쳐도 한 번)
  const takeCost = (s, i, seat) => { const up = markupOf(s, i), v = up ? won(acquireCost(s, i) * (1 + up)) : acquireCost(s, i), cut = perk(s, seat, "deal") + gain(s, seat, "deal"); /* markup: 협상가 만렙의 도시는 웃돈 */ return won(v * (1 - cut)); }; // 그 사람이 낼 인수 비용(협상가 할인)
  const levelOf = (s, seat) => CH.level(lapOf(s, seat));
  const control = (s, seat) => +(E.dice.control + perk(s, seat, "control") + gain(s, seat, "aim")).toFixed(4);
  // lap 바퀴차에 들어설 때의 월급: base 기본 · extra 투자자 추가분(기본 월급의 상한과 따로). 월급과 능력은 같은 바퀴의 값(첫 월급 300 + 10%)
  const rule = (s, k) => (k === "salary" && MP.info(s.map).salary) || (k === "toll" && ((s.players.length === 2 && E.step("tollPair")) || (E.step(k) !== E[k] && E.step(k)))) || purse(s.players.length)[k] || E[k];               // 1:1 · 4명에 따로 정한 숫자가 있으면 그것, 없으면 공통
  const purse = (n) => (n === 2 && E.pair) || (n === 4 && E.quad) || E; // 시작한 사람 수로 정함(중간에 파산해 두 명이 남아도 그대로) · pair · quad 가 없는 예전 규칙 버전도 됨
  function salaryOf(s, seat, lap) { const row = E.salaryAt === "before" ? lap - 1 : lap, pay = E.at(rule(s, "salary"), row), mul = Y.payMul(s, seat), base = mul === 1 ? pay : won(pay * mul); return { base, extra: won(base * (CH.rate(s.players[seat].char, row, "salary") + gain(s, seat, "salary"))) }; }
  // 사거나(from = -1) 지을 때 낼 돈: base 원래 가격 · off 할인. 건축가는 건설비에만(땅값 제외), 여행가는 관광지 구매에만. 인수 비용은 협상가만(takeCost)
  function quote(s, seat, i, from, lv) {
    const base = invested(i, lv) - (from < 0 ? 0 : invested(i, from)), land = from < 0 ? price(i) : 0, less = gain(s, seat, "land"); // 도서관 책의 할인은 캐릭터 할인에 더함
    const own = perk(s, seat, "build") + gain(s, seat, "build"), mul = Y.buildMul(s, seat), sale = Y.ruleOf(s, seat, "sale"), cut = mul === 1 ? own : 1 - (1 - own) * mul, off1 = sale ? 1 - (1 - less) * (1 - sale) : less; // 학생자치회의 정책은 다른 할인을 뺀 값에 곱함
    const off = isCity(i) ? won((base - land) * cut) + won(land * off1) : won(base * (perk(s, seat, "sight") + less));
    return Object.assign({ cost: base - off }, off > 0 ? { base, off } : {}); // 건축비가 오르면 그 값만 보임
  }
  // 동부도서관의 책: p.books = 읽은 책(같은 책도 여러 번). gain = 그 능력치(E.bookUp)가 책으로 오른 만큼(없으면 0). 모르는 책(예전 경기)은 셈하지 않음
  const reads = (s, seat, up) => (s.players[seat].books || []).filter((x) => E.books[x] && E.books[x][1] === up).length, gain = (s, seat, up) => (s.players[seat].books && E.bookUp ? +(Math.min(reads(s, seat, up), E.bookMax) * E.bookUp[up]).toFixed(4) : 0);
  const lift = (s, i, seat, lv) => +(gain(s, seat, "take") + (lv === 4 && isCity(i) ? gain(s, seat, "mark") : 0)).toFixed(4); // 책으로 오른 받는 통행료: 모든 가게 + 내 랜드마크
  const unlocked = (s, seat, lv) => lapOf(s, seat) >= E.step("unlockLap")[lv];
  const ready = (from, lv) => lv < 4 || !E.step("landmarkAfter") || E.up(from) === lv; // 랜드마크는 바로 아래 단계가 이미 선 도시에만
  // 살 때(from = -1) · 지을 때 고를 수 있는 단계: [{ lv, cost(차액 · 할인 뒤), toll, 할인이 있으면 base · off }]
  function levels(s, i, seat, from) {
    const out = []; if (from >= 0 && Y.banned(s, i)) return out; // 용원 빌런: 못 짓는 가게
    for (let lv = from + 1; lv < E.step("levels").length; lv++) { if (!E.steps().includes(lv)) continue;
      if (lv && (!isCity(i) || Y.halted(s, seat, "nobuild"))) break;
      if (unlocked(s, seat, lv) && ready(from, lv)) out.push(Object.assign({ lv, toll: toll(s, i, lv, seat) }, quote(s, seat, i, from, lv)));
    }
    return out;
  }

  // START 에서 올릴 수 있는 우리 도시(팀원 도시도 내 돈으로, 단계와 할인은 짓는 사람 기준): [{ t, lv, toll, cost … }] — 바로 다음 단계가 풀렸고 혼자 낼 수 있는 곳만. free: 용원초에서는 공짜
  const growable = (s, seat) => ourTiles(s, seat).filter(isCity).map((t) => Object.assign({ t }, levels(s, t, seat, s.own[t].lv)[0])).map((x) => (x.lv && MP.info(s.map).free ? { t: x.t, lv: x.lv, toll: x.toll, cost: 0, free: 1 } : x)).filter((x) => x.lv && x.cost <= s.players[seat].cash);

  /* ---------- 진행 ---------- */
  // 결과 화면의 명장면(js/result.js)에 쓸 기록: 기록(s.log)은 80개까지만 남아서 큰 것만 따로 모아 둠. earn 의 이름은 "t칸" · grab 은 "p자리"(숫자 이름이면 저장소가 배열로 바꿈)
  function mark(s, k, d) {
    const h = s.hi || (s.hi = {}), add = (o, n, v) => { (h[o] || (h[o] = {}))[n] = (h[o][n] || 0) + v; };
    if (k === "pay" && d.why === "toll" && d.to != null) { if (!h.toll || d.amt > h.toll.amt) h.toll = { p: d.p, to: d.to, t: d.t, amt: d.amt }; add("earn", "t" + d.t, d.amt); }
    else if (k === "prize") { if (!h.mac || d.amt > h.mac.amt) h.mac = { p: d.p, amt: d.amt }; }
    else if (k === "catch" && d.ok) add("grab", "p" + d.p, d.amt);
    else if (k === "chase" && d.on) h.prey = (h.prey || []).filter((t) => t !== d.team).concat(d.team);
  }
  const BIG = { pay: 1, prize: 1, catch: 1, chase: 1 };
  const log = (s, k, d) => { if (BIG[k]) mark(s, k, d); s.log.push(Object.assign({ n: ++s.seq, k }, d)); if (s.log.length > KEEP) s.log.splice(0, s.log.length - KEEP); };
  const me = (s) => s.players[s.turn];
  const actor = (s) => (s.pend && s.pend.seat != null ? s.pend.seat : s.turn); // 지금 고를 사람(공격을 막을지 묻는 동안은 상대)
  const give = (s, seat, n) => { s.players[seat].cash += n; };
  const isCom = (s) => s.phase !== "end" && s.players[actor(s)].kind === "com"; // 지금 고를 차례가 컴퓨터

  function create(opt, rnd, now) {
    const ps = opt.players; if (!Array.isArray(ps) || ps.length < E.players.min || ps.length > E.players.max) bad("2~4명이 필요해요.");
    if (opt.team && ps.length !== 4) bad("2:2 팀전은 4명이 필요해요.");
    const map = MP.pick(opt.map); MP.use(map);
    const mode = opt.mode in E.modes ? opt.mode : E.mode, com = (p) => (p.kind === "com" ? { kind: "com", level: Object.prototype.hasOwnProperty.call(LEVELS, p.level) ? p.level : "normal" } : { kind: "human" }); // 컴퓨터의 성향은 상태에 넣지 않음(모두가 보는 값)
    const s = {
      v: 6, id: opt.id || Math.floor(rnd() * 1e9).toString(36), at: now, rev: 1, seq: 0, log: [],
      opt: { mode, team: !!opt.team, timer: !!opt.timer },
      players: ps.map((p, i) => Object.assign({ name: String(p.name || "여행자 " + (i + 1)).slice(0, 10), team: opt.team ? i % 2 : i, cash: purse(ps.length).startCash || E.startCash, pos: 0, laps: 0, alive: true, rest: 0, fly: false, card: null, away: 0, char: CH.has(p.char) ? p.char : null }, opt.team ? { aids: E.team.aidUses } : {}, com(p))),
      own: {}, visits: {}, x2: {}, hot: MP.info(map).hot && !E.step("hotAfter") ? HOT.open(CITIES, rnd) : { t: [], next: 1e9 }, oly: [], cuts: [], pot: 0, limit: E.modes[mode] ? now + E.modes[mode] * 60000 : 0, last: false, over: false, seen: now, deck: F.open(MP.info(map).skip), turn: 0, round: 1, dbl: 0, again: false, phase: "roll", pend: null, win: null, due: 0,
    };
    if (map !== "world") s.map = map; // 없으면 세계 여행(예전 경기도)
    if (map === "horror") s.jar = E.horror.jar; // 심야괴담회의 상금
    s.turn = s.first = Math.floor(rnd() * ps.length);
    if (opt.duel) { s.order = opt.duel.order.slice(); s.turn = s.first = s.order[0]; } // 선공 카드(order.js). 없으면 자리 순서대로
    s.rnd = rnd; Y.open(s); delete s.rnd; // 학생자치회의 첫 정책
    log(s, "begin", Object.assign({ first: s.first, hot: s.hot.t }, opt.duel || {}));
    log(s, "turn", { p: s.turn });
    arm(s, now); return s;
  }
  const help = (s) => !!s.pend && (s.pend.k === "aid" || s.pend.k === "cover"); // 팀원의 답을 기다리는 중
  function arm(s, now) {
    const q = s.phase === "ask" && s.pend; if (q && q.wait) { // 다 함께 고르는 중: 처음 정한 시간을 그대로(한 사람이 고를 때마다 늘어나지 않게)
      if (!q.on) { q.on = 1; s.due = s.opt.timer ? now + (q.wait.every((k) => s.players[k].away) ? E.awaySeconds : q.sec || C.get(q.card).fx.sec) * 1000 : 0; } return;
    }
    s.due = s.opt.timer && s.phase !== "end" ? now + (s.players[actor(s)].away || isCom(s) ? E.awaySeconds : help(s) ? E.team.answerSeconds : (q && q.sec) || E.turnSeconds) * 1000 : 0; }

  function startTurn(s) {
    const p = me(s); Y.adjourn(s); s.dbl = 0; s.again = false; delete s.extra; delete s.spin; s.phase = "roll"; s.pend = null; log(s, "turn", { p: s.turn }); Y.gullBite(s); if (Y.wake(s) || Z.wake(s)) return nextTurn(s); Y.onAir(s);
    if (Z.room(s)) { /* 공포맵 백룸 */ }
    else if (p.rest > E.resort.maxTurns) { p.rest = 0; log(s, "checkout", { p: s.turn, fee: 0, how: "free" }); } // rest = 몇 번째 머무는 차례인지. 다 머물렀으면 무료
    else if (p.rest) ask(s, { k: "resort", fee: resortFee(s, s.turn, p.rest), nth: p.rest, ticket: F.holds(s, s.turn, "resort") });
    else if (p.fly) { p.fly = false; const per = MP.info(s.map).busFare ? E.bus.per : 0, fee = per || airFare(s, s.turn); if (p.cash >= fee) ask(s, { k: "fly", fee, ...(per && { per }), stay: E.airport.allowStay }); /* per: 버스는 한 칸마다 */ else log(s, "nofare", { p: s.turn }); }
    else { // 만렙: 주사위 대신 승부사는 마카오, 점술가는 무작위 찬스 칸으로 갈지 고름. 걸어가지 않고 바로 옮김. 만렙이 된 뒤 처음 한 번은 꼭 나옴(p.met)
      const go = (kind) => { const c = perk(s, s.turn, kind); if (!c || (p.met && s.rnd() >= c)) return false; p.met = 1; return true; };
      if (p.pos !== B.at.casino && p.cash >= (E.macau.least || 0) && go("invite")) ask(s, { k: "invite", t: B.at.casino });
      else if (go("vision")) { const a = TILES.filter((t) => (t.type === "chance" || t.type === "capsule" || t.type === "hand") && t.i !== p.pos); ask(s, { k: "invite", t: a[Math.min(a.length - 1, Math.floor(s.rnd() * a.length))].i }); }
    }
  }
  const after = (s, i) => (s.order ? s.order[(s.order.indexOf(i) + 1) % s.order.length] : (i + 1) % s.players.length); // 다음 차례 자리
  function nextTurn(s) {
    if (s.phase === "end") return; if (s.bill) return done(s); // 여럿이 내던 중에 파산 · 나감
    let i = s.turn; delete s.players[i].dash;
    do {
      i = after(s, i);
      if (i === s.first) { if (s.last) { s.over = true; judge(s); return; } s.round++; expire(s); log(s, "round", { r: s.round }); Y.finish(s); if (MP.info(s.map).hot && s.hot.next > 1e8 && farthest(s) >= (E.step("hotAfter") || 0)) s.hot.next = s.round; const h = HOT.turn(s.hot, s.round, CITIES, s.rnd); if (h) log(s, "hot", { from: h.from, to: h.to, next: s.hot.next }); const w = tideOf(s); if (w && w.high !== MP.tide(s.map, s.round - 1).high) log(s, "tide", { high: w.high }); }
    } while (!s.players[i].alive);
    if (judge(s)) return;
    s.turn = i; chase(s); startTurn(s);
  }
  // 편마다의 총자산 순위: [[편, 총자산], …] 많은 쪽부터
  function standing(s) { const m = {}; s.players.forEach((p, k) => { if (p.alive) m[p.team] = (m[p.team] || 0) + worth(s, k); }); return Object.keys(m).map((t) => [+t, m[t]]).sort((a, b) => b[1] - a[1]); }
  // 추격전 켜고 끄기(economy.js 의 chase). s.chase = 쫓기는 1등 편. 켜져 있는 동안 1등이 바뀌면 끝나고, 새 1등이 on 배를 넘으면 다음 차례에 다시 켜짐
  function chase(s) {
    const C1 = E.chase; if (!C1) return; const [a, b] = standing(s); if (!b) return;
    if (s.chase != null) { if (a[0] === s.chase && a[1] >= b[1] * C1.off) return; const t = s.chase; delete s.chase; return log(s, "chase", { on: false, team: t, flip: a[0] !== t }); }
    if (late(s) && a[1] >= b[1] * C1.on && a[1] > b[1]) { s.chase = a[0]; log(s, "chase", { on: true, team: a[0] }); }
  }
  function expire(s) {
    Object.keys(s.x2).forEach((i) => { if (s.x2[i] && s.x2[i] <= s.round) delete s.x2[i]; });
    Y.expire(s); s.oly = s.oly.filter((x) => !x.until || x.until > s.round); s.cuts = s.cuts.filter((c) => !c.until || c.until > s.round);
  }
  function done(s) { // 도착한 칸의 일이 모두 끝남
    if (s.phase === "end" || s.pend || charge(s)) return; if (me(s).alive && me(s).vote) return Y.vote(s); // 용원초를 지난 차례의 일이 끝나면 로봇코딩부 만렙은 공사
    if (me(s).alive && s.again) { s.again = false; s.phase = "roll"; log(s, "again", { p: s.turn }); return; }
    if (s.spin) { delete s.spin; if (me(s).alive && !me(s).rest && !me(s).fly) { s.dbl = 0; s.phase = "roll"; log(s, "again", { p: s.turn, spin: 1 }); return; } } // 용원 아이템 팽이
    const p = me(s), more = p.alive && !s.extra && !p.rest && !p.fly ? perk(s, s.turn, "more") + gain(s, s.turn, "more") + Y.ruleOf(s, s.turn, "more") : 0; if (more && s.rnd() < more) { s.extra = 1; s.dbl = 0; s.phase = "roll"; log(s, "again", { p: s.turn, extra: 1 }); bonus(s, s.turn, perk(s, s.turn, "fund"), "fund"); return; } // 여행가: 차례에 한 번까지
    nextTurn(s);
  }
  // 여러 사람이 차례로 내기(수하물 초과 요금): 내는 동안만 turn 이 그 사람을 가리켜 땅 팔기 · 팀원 지원 · 파산이 자기 차례와 똑같이 되고, 다 내면 카드를 뽑은 사람(home)으로 돌아옴
  function bill(s, list, amt) { s.bill = { home: s.turn, wait: list, amt }; done(s); }
  function charge(s) { // 아직 낼 사람이 있으면 true
    const b = s.bill; if (!b) return false;
    while (b.wait.length) { const k = b.wait.shift(); if (s.players[k].alive) { s.turn = k; pay(s, k, null, b.amt, "chance"); return true; } }
    s.turn = b.home; delete s.bill; return false;
  }
  const ask = (s, pend) => { s.phase = "ask"; s.pend = pend; };

  // 돈 내기. 모자라면 팔 것을 고르게 하고(debt), 다 팔아도 모자라면 파산. after: 낸 뒤 이어질 일
  function pay(s, seat, to, amt, why, after, asked) { // asked: 팀원에게 이미 부탁한 것(team.js)
    const p = s.players[seat];
    if (amt <= 0) return cont(s, after);
    if (p.cash >= amt) {
      p.cash -= amt; if (why === "toll") delete p.toxin; /* 용원: 다음에 내는 통행료 2배는 한 번 */ if (why === "toll" && to != null) delete s.players[to].fame; if (to != null) give(s, to, amt); const cut = why === "toll" ? perk(s, seat, "fee") : 0, off = cut ? won(amt / (1 - cut - gain(s, seat, "give")) * cut) : 0;
      log(s, "pay", Object.assign({ p: seat, to, amt, why, t: p.pos }, why === "toll" && hunted(s, seat) ? { top: 1 } : {}, off > 0 ? { off } : {})); return cont(s, after); // top: 현상금이 붙은 통행료
    }
    const can = p.cash + tilesOf(s, seat).reduce((a, i) => a + sellValue(s, i), 0);
    const debt = Object.assign({ k: "debt", amt, to, why, after }, asked ? { asked } : {});
    if (can >= amt) { log(s, "short", { p: seat, amt, why }); return ask(s, debt); }
    if (T.rescue(s, seat, can, debt)) return;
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
  function free(s, i) { delete s.own[i]; delete s.x2[i]; if (E.premium.resetOnSell) delete s.visits[i]; moved(s, i); } // 주인 없는 땅으로
  function moved(s, i) { if (E.olympics.onOwnerChange === "end") s.oly = s.oly.filter((x) => x.t !== i); } // 주인이 바뀐 칸의 올림픽
  function clearTiles(s, seat) { tilesOf(s, seat).forEach((i) => free(s, i)); }
  function bankrupt(s, seat, to, why) {
    const p = s.players[seat]; let left = p.cash + (E.bankrupt.sellFirst ? tilesOf(s, seat).reduce((a, i) => a + sellValue(s, i), 0) : 0);
    F.release(s, seat); clearTiles(s, seat); p.cash = 0; p.alive = false; p.away = 0; p.rest = 0; p.fly = false; delete p.books; Y.gone(s, seat); Z.gone(s, seat); if (seat === s.turn) s.pend = null;
    if (to == null || !E.bankrupt.toCreditor) left = 0; else give(s, to, left);
    log(s, "bankrupt", { p: seat, to, amt: left, why });
    if (!judge(s) && seat === s.turn) nextTurn(s);
  }

  const bonus = (s, seat, amt, why) => { if (amt > 0) { give(s, seat, amt); log(s, "bonus", { p: seat, amt, why }); } }; // 만렙 능력으로 받는 돈
  // 월급 + 바퀴 수 + 건설 단계 해금(한 묶음 — 출발점을 지나는 모든 길이 여기로)
  function salary(s, seat) {
    const p = s.players[seat], was = lapOf(s, seat), calm = surge(s); p.laps++; const lap = was + 1, pay = salaryOf(s, seat, lap), base = p.nopay ? 0 : pay.base, extra = p.nopay ? 0 : pay.extra, amt = base + extra; // 마친 바퀴의 월급 → 레벨 → 건물 해금
    give(s, seat, amt); log(s, "salary", Object.assign({ p: seat, amt, lap }, extra ? { extra } : {}, p.nopay ? { none: 1 } : {})); delete p.nopay; // 용원 무잔: 월급을 한 번 못 받음(바퀴와 해금은 그대로)
    if (perk(s, seat, "robot")) p.vote = 1; Y.pocket(s, seat); const rich = perk(s, seat, "interest"), had = p.cash - amt;
    if (p.char && CH.level(lap) > CH.level(was)) log(s, "level", { p: seat, lv: CH.level(lap), lap });
    if (perk(s, seat, "agenda")) Y.deal(s, seat); // 학생자치회: 한 바퀴마다 새 정책 둘
    if (rich) bonus(s, seat, Math.min(E.interestMax, won(had * rich)), "interest"); // 투자자: 월급을 받기 전 현금의 이자
    const lv = E.step("unlockLap").lastIndexOf(lap); if (lv > 0) log(s, "unlock", { p: seat, lv, lap });
    if (surge(s) > calm) log(s, "surge", { p: seat, rate: surge(s), laps: p.laps }); // 이용료 상승: 모두에게 똑같이
    if (perk(s, seat, "extend")) { // 건축가 만렙: 월급날 우리 도시 하나(무작위)가 공짜로 한 단계. 랜드마크로는 올라가지 않음(사용자 2026-12-31)
      const a = ourTiles(s, seat).filter((t) => isCity(t) && E.up(s.own[t].lv) < 4 && !Y.banned(s, t) && unlocked(s, seat, E.up(s.own[t].lv))); if (a.length) { const t = a[Math.min(a.length - 1, Math.floor(s.rnd() * a.length))]; s.own[t].lv = E.up(s.own[t].lv); log(s, "rise", { p: seat, t, lv: s.own[t].lv, job: 1, ...(s.own[t].o !== seat && { to: s.own[t].o }) }); }
    }
  }
  // 앞으로 steps 칸. 출발점을 지나거나 도착하면 월급 한 번
  function walk(s, steps, how, pays) {
    const p = me(s), from = p.pos, to = (from + steps) % N, pass = from + steps >= N;
    p.pos = to; log(s, how, { p: s.turn, from, to, steps });
    if (pass && pays !== false) salary(s, s.turn); if (p.dash && how === "move") p.blaze = Y.dash(s, from, steps);
    if (how === "move" && passBook(s, from, steps)) return; land(s, how === "move"); delete p.blaze;
  }
  // 따라잡기: 도착한 칸에 상대 말이 있으면 확률로 현금 일부를 가져옴. 가져올 돈이 없으면 아무 일 없음
  function catchUp(s) {
    const C1 = E.catch, seat = s.turn, i = me(s).pos; if (!C1 || C1.except.includes(idOf(i))) return;
    const to = s.players.map((_, k) => k).filter((k) => s.players[k].alive && s.players[k].pos === i && teamOf(s, k) !== teamOf(s, seat)).sort((a, b) => hunted(s, b) - hunted(s, a) || s.players[b].cash - s.players[a].cash)[0];
    const rates = [].concat(C1.rate), take = (r) => Math.min(C1.max, won(s.players[to].cash * r)); if (to == null || take(Math.min(...rates)) <= 0) return; // 진행 중이던 경기의 예전 묶음은 rate 가 숫자 하나
    const top = hunted(s, to), ok = s.rnd() < (top ? E.chase.catch : C1.chance) + perk(s, seat, "luck"), rate = ok ? rates[rates.length > 1 ? Math.min(rates.length - 1, Math.floor(s.rnd() * rates.length)) : 0] : 0, amt = ok ? take(rate) : 0; if (ok) { give(s, to, -amt); give(s, seat, amt); } log(s, "catch", Object.assign({ p: seat, to, amt, ok, t: i }, ok ? { rate } : {}, top ? { top: 1 } : {})); // rate: 이번에 나온 비율(화면은 이것만 읽음). // top: 추격전의 1등을 잡으려 함
  }
  // 하이파이브: 주사위로 팀원이 서 있는 칸에 도착하면 둘 다 돈을 받음(출발점 제외 — 처음에 모두 서 있는 칸)
  function meet(s) {
    const amt = E.team.meet, i = me(s).pos, to = s.opt.team && amt && place(i).type !== "start" ? T.mateOf(s, s.turn) : null; if (to == null || s.players[to].pos !== i) return;
    give(s, s.turn, amt); give(s, to, amt); log(s, "meet", { p: s.turn, to, amt, t: i });
  }
  function land(s, dice) { // dice: 주사위로 온 것(카드 · 비행기로 오면 따라잡기 없음)
    const seat = s.turn, p = me(s), i = p.pos, t = place(i).type;
    log(s, "land", { p: seat, t: i }); if (dice) { meet(s); catchUp(s); } Y.snare(s); Y.gullMove(s); Y.hurry(s);
    if (P.buyable(idOf(i))) return landProperty(s, i);
    if (t === "resort") { p.rest = 1; s.again = false; log(s, "rest", { p: seat }); return done(s); }
    if (t === "olympics") {
      const mine = hostTiles(s, seat);
      if (!mine.length) { log(s, "nocity", { p: seat }); return done(s); }
      return ask(s, { k: "olympics", tiles: mine, skip: true }); // skip: 안 열어도 됨(칸에 도착했을 때만). 올림픽 개최 카드는 꼭 고름
    }
    if (t === "airport" || t === "bus") {
      p.fly = true; s.again = false; log(s, "ticket", { p: seat }); return done(s);
    }
    if (t === "tax") { // 보관금이 있으면 연말정산(전액 환급), 없으면 현금의 10% 를 내서 보관
      if (s.pot > 0) { const amt = s.pot; s.pot = 0; give(s, seat, amt); log(s, "refund", { p: seat, amt }); return done(s); }
      const amt = taxOf(s, seat); p.cash -= amt; s.pot += amt; log(s, "tax", { p: seat, amt }); return done(s);
    }
    if (t === "casino") { const K = (late(s) && E.late.stake) || purse(s.players.length).stake || E.macau.stake; const low = E.macau.least || K[0], young = early(s), bets = [...new Set(K.map((v) => Math.min(v, young ? E.early.stake : v)).map((v) => (E.macau.allIn === false ? v : Math.min(v, p.cash))).filter((v) => v <= p.cash))], all = late(s) && E.late.allIn; if (all && !bets.includes(p.cash)) bets.push(p.cash); /* 후반전에는 맨 끝이 올인 */ if (p.cash < low) { log(s, "nobet", { p: seat, bet: low }); return done(s); } const luck = perk(s, seat, "luck"); return ask(s, { k: "casino", bets, bet: bets[0], step: 0, win: 0, ...(luck && { luck }), ...(young && { max: E.early.steps }), ...(all && { all: true }) }); }
    if (Y.LAND[t]) return Y.LAND[t](s); if (Z.LAND[t]) return Z.LAND[t](s);
    if (t === "library") return library(s);
    if (t === "gym") return ask(s, { k: "gym" });
    if (t === "bus") { log(s, "bus", { p: seat, t: i }); return walk(s, (MP.corner(i) - i + N) % N, "jump"); } // 마을버스: 다음 모서리까지(도착한 모서리의 일도 그대로)
    if (t === "chance") return s.draw(s);
    if (t === "start" && E.startBuild) { const list = growable(s, seat); if (list.length) return ask(s, { k: "develop", tiles: list.map((x) => x.t), list }); }
    done(s);
  }
  function landProperty(s, i) {
    const seat = s.turn, o = s.own[i];
    if (!o) {
      const lv = levels(s, i, seat, -1);
      if (T.reach(s, seat) < lv[0].cost) { log(s, "poor", { p: seat, t: i }); return done(s); }
      return ask(s, { k: "buy", t: i, lv });
    }
    if (o.o === seat) {
      homecoming(s, i); if (isCity(i) && o.lv < 4) { const why = Y.banned(s, i) ? "ban" : Y.halted(s, seat, "nobuild") ? "rule" : null; if (why) log(s, "deny", { p: seat, t: i, why }); } // 왜 못 짓는지 모두에게 보임
      const lv = isCity(i) ? levels(s, i, seat, o.lv) : [];
      if (!lv.length || T.reach(s, seat) < lv[0].cost) return done(s);
      return ask(s, { k: "build", t: i, lv });
    }
    if (teamOf(s, o.o) === teamOf(s, seat)) { // 같은 편 땅은 무료. 도시면 내 돈으로 건물을 지어 줄 수 있음(주인 · 통행료는 팀원 그대로, 단계와 할인은 짓는 사람 기준)
      const lv = E.team.joint && isCity(i) ? levels(s, i, seat, o.lv).filter((x) => x.cost <= me(s).cash) : [];
      log(s, "friend", { p: seat, t: i }); if (E.team.share) homecoming(s, i); return lv.length ? ask(s, { k: "build", t: i, lv, mate: o.o }) : done(s);
    }
    if (s.players[o.o].ice && fare(s, i, seat) > 0) { log(s, "frozen", { p: seat, to: o.o, t: i }); return offerAcquire(s); } // 용원 도우마: 얼어 있는 주인은 통행료를 못 받음(쿠폰도 안 쓰임)
    const amt = fare(s, i, seat), used = cutsOn(s, i); if (used.length) { log(s, "cut", { p: seat, t: i, from: toll(s, i), amt: due(s, i), ids: used.map((c) => c.id) }); s.cuts = s.cuts.filter((c) => !(c.once && used.includes(c))); }
    if (amt > 0 && me(s).blaze) { log(s, "blaze", { p: seat, to: o.o, t: i, amt }); return offerAcquire(s); } // 용원 렌고쿠: 멈춘 상대 가게도 공짜
    if (amt > 0 && Z.veiled(s, i, o.o, amt)) return offerAcquire(s); // 공포맵 슬렌더맨
    const free = amt > 0 ? perk(s, seat, "free") : 0; if (free && s.rnd() < free) { log(s, "waive", { p: seat, to: o.o, t: i, amt }); return offerAcquire(s); } // 변호사: 카드 · 팀원을 쓰기 전에 면제
    if (amt <= 0) return offerAcquire(s); // 낸 돈이 없으면 방문 수도 오르지 않음
    const card = F.holds(s, seat, "toll") ? me(s).card : null, quiet = Y.halted(s, seat, "nocap"), umb = !quiet && Y.holds(s, seat, "umbrella"), slip = !quiet && Y.holds(s, seat, "slip");
    if (card || umb || slip || T.canCover(s, seat) != null) return ask(s, { k: "toll", t: i, amt, to: o.o, card, ...(umb && { umb }), ...(slip && { slip: i > 1 ? 2 : 1 }), less: card ? won(amt * (1 - C.get(card).fx.off)) : amt }); // less: 카드를 쓰면 낼 돈
    pay(s, seat, o.o, amt, "toll", "acquire");
  }
  // 동부도서관: 아직 오를 수 있는 능력치의 책 가운데 서로 다른 두 권이 나오고 하나를 고름(창의수학부 만렙은 둘 다)
  function library(s) {
    const see = shelfOf(s); if (!see.length) { log(s, "nobook", { p: s.turn }); return done(s); }
    if (see.length < 2 || perk(s, s.turn, "both")) { see.forEach((id) => read(s, id)); return done(s); } ask(s, { k: "shelf", see });
  }
  const shelfOf = (s) => { const open = E.bookUp ? Object.keys(E.books).filter((id) => E.bookUp[E.books[id][1]] && reads(s, s.turn, E.books[id][1]) < E.bookMax) : [], see = []; while (open.length && see.length < 2) see.push(...open.splice(Math.floor(s.rnd() * open.length), 1)); return see; };
  // 도서관을 지나치기만 해도 도장 하나. E.bookPass 개가 모이면 책 한 권을 고르고(on: 고른 뒤에 도착한 칸이 이어 감) 참을 돌려줌. 만렙 「둘 다」는 멈췄을 때만
  function passBook(s, from, steps) {
    const at = TILES.findIndex((t) => t.type === "library"), d = (at - from + N) % N, p = me(s); if (!E.bookPass || at < 0 || !d || d >= steps) return false;
    const see = shelfOf(s); if (!see.length) return false; const c = (p.stamps || 0) + 1, full = c >= E.bookPass; p.stamps = full ? 0 : c; log(s, "libpass", { p: s.turn, c, of: E.bookPass });
    if (!full) return false; if (see.length < 2) { read(s, see[0]); return false; } ask(s, { k: "shelf", see, on: 1 }); return true;
  }
  function read(s, id) { const p = me(s), up = E.books[id][1]; if (reads(s, s.turn, up) >= E.bookMax) return; p.books = (p.books || []).concat(id); log(s, "book", { p: s.turn, id, sum: gain(s, s.turn, up) }); }
  function homecoming(s, i) { // 우리 땅에 도착: 불리한 효과가 풀리고, 랜드마크면 통행료 2배(0 = 끝나는 라운드 없음)
    if (E.homeCure) cure(s, i);
    if (canX2(s, i)) { s.x2[i] = 0; log(s, "home", { p: s.turn, t: i }); }
  }
  function cure(s, i) { // 그 칸에서만 풀림(전염병이 덮은 다른 도시는 그대로)
    const a = cutsOn(s, i).filter((c) => c.off > 0); if (!a.length) return; // 통행료를 늘린 카드(성수기)는 그대로
    s.cuts = s.cuts.map((c) => (a.includes(c) ? Object.assign({}, c, { tiles: c.tiles.filter((x) => x !== i) }) : c)).filter((c) => c.tiles.length);
    log(s, "cure", { p: s.turn, t: i, ids: a.map((c) => c.id) });
  }
  function visit(s, i) { s.visits[i] = (s.visits[i] || 0) + 1; log(s, "visit", { t: i, c: s.visits[i] }); }
  function offerAcquire(s) {
    const i = me(s).pos, o = s.own[i], A = E.acquire;
    if (!A.enabled || !o || o.o === s.turn || !A.types.includes(place(i).type) || o.lv > A.maxLevel) return done(s);
    if (Y.locked(s, i)) { log(s, "deny", { p: s.turn, t: i, why: "lock" }); return done(s); } // 네즈코가 지키는 가게는 인수 못 함
    const up = markupOf(s, i), full = up ? won(acquireCost(s, i) * (1 + up)) : acquireCost(s, i), cost = takeCost(s, i, s.turn), card = F.holds(s, s.turn, "acquire") ? me(s).card : null, less = card ? won(cost * (1 - C.get(card).fx.off)) : cost;
    ask(s, { k: "acquire", t: i, cost, to: o.o, can: me(s).cash >= cost, card, less, canLess: !!card && me(s).cash >= less, ...(full > cost && { full }), ...(up && { up }) }); // full: 협상가가 깎기 전 값 · 돈이 모자라면 단추만 꺼 둠
  }
  function own(s, i, seat, lv, paid) { const was = monopoly(s, i), old = s.own[i]; if (old && old.o !== seat) delete s.x2[i]; s.own[i] = { o: seat, lv, paid }; moved(s, i); if (!was && monopoly(s, i)) log(s, "mono", { p: seat, g: place(i).group }); }

  // 소유권 바꾸기(찬스카드 공용): seat 이 null 이면 주인 없는 땅. 건물 단계는 그대로 · 독점과 승리는 수가 끝날 때 다시 판정
  //   paid: 새 주인이 실제로 낸 돈(강제 인수). 없으면 앞 주인의 취득원가 그대로
  function transfer(s, i, seat, paid) { const o = s.own[i] || { lv: 0, paid: 0 }; if (seat == null) free(s, i); else own(s, i, seat, o.lv, paid == null ? o.paid : paid); }
  // 두 칸의 주인 맞바꾸기(도시 교환). 오간 돈이 없어 취득원가를 어떻게 할지는 E.basis.swap 한 곳
  function swap(s, a, b) { const x = Object.assign({}, s.own[a]), y = Object.assign({}, s.own[b]), mine = E.basis.swap === "owner"; transfer(s, a, y.o, mine ? y.paid : x.paid); transfer(s, b, x.o, mine ? x.paid : y.paid); }
  // 올림픽 개최(도착 · 찬스카드 공용): 전체에서 한 곳뿐이라 예전 개최지는 끝남
  function host(s, t) { const from = s.oly.length ? s.oly[0].t : null; s.oly = [{ t, until: E.olympics.rounds ? s.round + E.olympics.rounds : 0 }]; log(s, "olympics", { p: s.turn, t, from }); }
  // 그 칸으로 앞으로 이동(같은 칸이면 한 바퀴)
  function goto(s, id, pays) { walk(s, ((B.at[id] - me(s).pos + N) % N) || N, "jump", pays); }
  // 찬스카드는 chance-fx.js
  const odds = (step, luck, all) => { const c = [].concat(E.macau.chance); return +(c[Math.min(step, c.length - 1)] + (luck || 0) - (all ? E.macau.allCut || 0 : 0)).toFixed(4); }; // 마카오에서 step 번 맞힌 뒤 다음 도전을 맞힐 확률(예전 규칙 버전은 숫자 하나)
  // 초반: 누군가 E.early.laps 바퀴를 마치기 전(잭팟이 없음)
  const early = (s) => !!E.early && Math.max(...s.players.map((p) => p.laps)) < E.early.laps;
  // 후반: 누군가 E.late.laps 바퀴를 마친 뒤. 모두에게 똑같이 판이 커짐(지는 사람만 돕지 않음)
  const late = (s) => !!E.late && Math.max(...s.players.map((p) => p.laps)) >= E.late.laps;
  const F = CF.make({ early, late, won, log, ask, done, pay, bill, give, goto, toll, tilesOf, ourTiles, hostTiles, teamOf, isCity, place, transfer, swap, due, sellValue, TILES, bad, perk, mateOf: (s, seat) => T.mateOf(s, seat) });
  const T = TM.make({ log, ask, done, pay, give, bankrupt, bad, holds: F.holds, spend: F.spend, afterFree: offerAcquire, act: (k) => ACT[k] });

  const Y = YW.make({ dice: (s) => D.roll(s.rnd), due: (s, i) => due(s, i), fare: (s, i, k) => fare(s, i, k), go: (s, d) => go(s, d, null, control(s, s.turn)), takeCost: (s, i, k) => takeCost(s, i, k), own: (s, ...a) => own(s, ...a), log, ask, done, give, won, bad, teamOf, tilesOf, isCity, invested, swap, walk, land, unlocked, perk, charKind: (s, k) => (CH.of(s.players[k].char) || {}).kind, gain: (...a) => gain(...a), lapOf, worth, place, TILES });
  const Z = HR.make({ log, ask, done, give, won, bad, teamOf, isCity, unlocked, perk, walk, land, fare: (...a) => fare(...a), next: (s) => nextTurn(s), TILES });

  function judge(s) {
    if (s.phase === "end") return true;
    const live = [...new Set(s.players.filter((p) => p.alive).map((p) => p.team))].sort((a, b) => (b === me(s).team) - (a === me(s).team)); // 한 번에 둘이 이루면 지금 차례인 편
    const seats = (t) => s.players.map((p, i) => i).filter((i) => s.players[i].team === t && s.players[i].alive);
    const h = {
      sides: live, tiles: TILES, owner: (i) => (s.own[i] ? teamOf(s, s.own[i].o) : null),
      groups: (t) => Object.keys(P.GROUPS).filter((g) => { const a = groupTiles(g); return a.length && a[0].type === "city" && a.every((x) => s.own[x.i] && teamOf(s, s.own[x.i].o) === t); }).length,
      marbles: (t) => s.players.reduce((a, p) => a + (p.team === t ? p.marbles || 0 : 0), 0),
      worth: (t) => seats(t).reduce((a, i) => a + worth(s, i), 0), cash: (t) => seats(t).reduce((a, i) => a + s.players[i].cash, 0),
      marks: (t) => seats(t).flatMap((i) => tilesOf(s, i)).filter((i) => s.own[i].lv === 4).length, tilesOf: (t) => seats(t).flatMap((i) => tilesOf(s, i)).length,
    };
    for (const k in V.RULES) {
      const r = V.RULES[k], v = r.check(s, h, r.cfg || {}), teams = v == null ? [] : [].concat(v), t = teams[0];
      if (teams.length) {
        s.phase = "end"; s.pend = null; s.again = false;
        s.win = { team: t, teams, seats: s.players.map((p, i) => i).filter((i) => teams.includes(s.players[i].team)), why: k, worth: s.players.map((p, i) => worth(s, i)) };
        log(s, "win", { team: t, why: k }); return true;
      }
    }
    return false;
  }

  /* ---------- 수 ---------- */
  function go(s, d, aim, ctl) { // 나온 주사위로 감(용원의 카나오는 두 벌 가운데 고른 것)
      const dbl = d[0] === d[1]; s.dice = d;
      s.dbl = dbl ? s.dbl + 1 : 0; s.again = dbl;
      log(s, "dice", { p: s.turn, d, dbl: s.dbl, aim, hit: aim != null && d[0] + d[1] === aim, ctl }); if (aim != null && d[0] + d[1] === aim) bonus(s, s.turn, perk(s, s.turn, "bull"), "bull");
      if (dbl && E.dice.doublesLimit && s.dbl >= E.dice.doublesLimit && !("resort" in B.at && ["resort", "backroom"].includes(place(B.at.resort).type))) s.again = false; // 리조트가 없는 맵: 세 번째 더블이면 거기서 차례가 끝남
      else if (dbl && E.dice.doublesLimit && s.dbl >= E.dice.doublesLimit) {
        s.again = false; log(s, "toomany", { p: s.turn });
        if (E.dice.onLimit !== "resort") return done(s);
        const p = me(s), from = p.pos; p.pos = B.at.resort; log(s, "jump", { p: s.turn, from, to: p.pos, steps: 0 }); return land(s); // 끌려가는 이동이라 월급 없음
      }
      let steps = d[0] + d[1]; if (me(s).web) { delete me(s).web; steps = d[0]; log(s, "web", { p: s.turn, steps }); } // 용원 루이: 주사위 한 개만큼만
      if (Z.on(s)) steps = Z.steps(s, d);
      walk(s, steps, "move");
  }
  const ACT = {
    roll(s, m, rnd) {
      if (s.phase !== "roll") bad("지금은 주사위를 굴릴 때가 아니에요.");
      const aim = m.aim == null ? null : m.aim; if (aim != null && !(Number.isInteger(aim) && aim >= 2 && aim <= 12)) bad("목표 숫자는 2~12예요.");
      const ctl = control(s, s.turn); go(s, D.roll(rnd, aim, ctl), aim, ctl);
    },
    buy(s, m) {
      const q = s.pend, o = q.lv.find((x) => x.lv === m.lv); if (!o) bad("지을 수 없는 단계예요.");
      if (me(s).cash < o.cost) bad("돈이 모자라요.");
      me(s).cash -= o.cost; s.pend = null; log(s, "buy", { p: s.turn, t: q.t, lv: o.lv, amt: o.cost, off: o.off || 0 }); own(s, q.t, s.turn, o.lv, o.cost); done(s);
    },
    build(s, m) {
      const q = s.pend, o = q.lv.find((x) => x.lv === m.lv); if (!o) bad("지을 수 없는 단계예요.");
      raise(s, q.t, o);
    },
    develop(s, m) { // START: 고른 도시를 한 단계
      const o = s.pend.list.find((x) => x.t === m.t); if (!o) bad("지금 올릴 수 있는 도시만 고를 수 있어요.");
      raise(s, o.t, o);
    },
    acquire(s, m) { // card: 인수할인 쿠폰 쓰기(통행료는 그대로)
      const q = s.pend, cost = m.card ? q.less : q.cost; if (m.card && !q.card) bad("쓸 수 있는 카드가 없어요."); if (me(s).cash < cost) bad("돈이 모자라요.");
      if (m.card) F.spend(s, s.turn);
      me(s).cash -= cost; give(s, q.to, cost); s.pend = null;
      log(s, "acquire", { p: s.turn, t: q.t, to: q.to, amt: cost, ...(q.full && { off: q.full - q.cost }) }); Y.sold(s, q.to, cost);
      const lv = s.own[q.t].lv; own(s, q.t, s.turn, lv, cost); // 취득원가 = 인수자가 실제로 낸 돈
      const next = E.acquire.buildAfter ? levels(s, q.t, s.turn, lv) : [];
      if (next.length && T.reach(s, s.turn) >= next[0].cost) return ask(s, { k: "build", t: q.t, lv: next });
      done(s);
    },
    toll(s, m) {
      const q = s.pend; if (m.umb) { if (!q.umb) bad("막을 캡슐이 없어요."); Y.umbrella(s); s.pend = null; return offerAcquire(s); }
      if (m.slip) { if (!q.slip || (m.slip !== 1 && m.slip !== -1) || (m.slip === -1 && q.slip < 2)) bad("빠져나갈 수 없어요."); s.pend = null; return Y.slip(s, m.slip); }
      if (m.card) { if (!q.card) bad("쓸 수 있는 카드가 없어요."); F.spend(s, s.turn); if (!q.less) { s.pend = null; return offerAcquire(s); } return pay(s, s.turn, q.to, q.less, "toll", "acquire"); }
      pay(s, s.turn, q.to, q.amt, "toll", "acquire");
    },
    debt(s, m) {
      const q = s.pend, a = [...new Set(m.tiles || [])]; if (!a.length || a.some((i) => !s.own[i] || s.own[i].o !== s.turn)) bad("팔 수 없는 땅이에요.");
      const sum = a.reduce((x, i) => x + sellValue(s, i), 0);
      if (me(s).cash + sum < q.amt) bad("아직 모자라요. 더 골라 주세요.");
      a.forEach((i) => { const v = sellValue(s, i); give(s, s.turn, v); free(s, i); log(s, "sell", { p: s.turn, t: i, amt: v }); });
      pay(s, s.turn, q.to, q.amt, q.why, q.after);
    },
    resort(s, m, rnd) {
      const p = me(s), q = s.pend, R = E.resort, out = (how, fee) => { p.rest = 0; s.pend = null; log(s, "checkout", { p: s.turn, fee: fee || 0, how }); };
      if (m.how === "pay") { if (p.cash < q.fee) bad("체크아웃 비용이 모자라요."); out("pay", q.fee); return pay(s, s.turn, null, q.fee, "resort", "roll"); }
      if (m.how === "ticket") { if (!q.ticket) bad("리조트 탈출권이 없어요."); F.spend(s, s.turn); out("ticket"); s.phase = "roll"; return; }
      if (m.how !== "roll") bad("나갈 방법을 골라 주세요.");
      const d = D.roll(rnd), dbl = d[0] === d[1]; s.dice = d; log(s, "dice", { p: s.turn, d, dbl: dbl ? 1 : 0, aim: null, hit: false, resort: true }); // 목표 숫자를 받지 않음(2 · 12로 더블을 노리지 못하게)
      if (dbl) { out("double"); s.dbl = R.doubleAgain ? 1 : 0; s.again = R.doubleAgain; return walk(s, d[0] + d[1], "move"); }
      if (R.freeOn === "third" && p.rest >= R.maxTurns) { out("free"); return walk(s, d[0] + d[1], "move"); }
      p.rest++; s.pend = null; log(s, "stay", { p: s.turn, left: R.maxTurns + 1 - p.rest }); nextTurn(s);
    },
    olympics(s, m) {
      if (!s.pend.tiles.includes(m.t)) bad("우리 도시만 고를 수 있어요.");
      s.pend = null; host(s, m.t); done(s);
    },
    fly(s, m) {
      const q = s.pend, p = me(s), here = p.pos, fee = q.per ? q.per * ((m.t - here + N) % N) : q.fee;
      if (!Number.isInteger(m.t) || m.t < 0 || m.t >= N || m.t === here) bad("갈 수 없는 곳이에요.");
      if (p.cash < fee) bad("이용료가 모자라요.");
      if (fee) { p.cash -= fee; log(s, "pay", { p: s.turn, to: null, amt: fee, why: "airport", t: here }); }
      s.pend = null; walk(s, (m.t - here + N) % N, q.bolt ? "jump" : "fly"); // 출발점을 지나면 월급 · 바퀴 수 · 해금 모두
    },
    invite(s) { // 마카오 · 찬스 칸으로 바로 감(월급 · 바퀴 없음, 주사위를 굴리지 않고 차례가 끝남)
      const p = me(s), from = p.pos, t = s.pend.t; s.pend = null; p.pos = t; log(s, "jump", { p: s.turn, from, to: p.pos, steps: 0 }); land(s);
    },
    casino(s, m, rnd) { // pick: 0 홀 · 1 짝. bet: 첫 판에만, 고른 판돈(bets 가운데 하나, 없으면 가장 작은 것). 그만두기는 pass. step 맞힌 횟수 · max 초반에 도전할 수 있는 횟수(있을 때만) · win 지금 멈추면 받을 돈
      const q = s.pend, M = E.macau; if (m.pick !== 0 && m.pick !== 1) bad("홀이나 짝을 골라 주세요.");
      if (!q.step) { if (m.bet != null) { if (!(q.bets || [q.bet]).includes(m.bet)) bad("걸 수 없는 금액이에요."); q.bet = m.bet; } if (me(s).cash < q.bet) bad("돈이 모자라요."); if (q.all && me(s).cash === q.bet) q.whole = 1; me(s).cash -= q.bet; } // whole: 올인(화면이 씀)
      const ok = rnd() < odds(q.step, q.luck, q.whole), step = ok ? q.step + 1 : 0, win = ok ? q.bet * M.mult[step - 1] : 0;
      log(s, "casino", { p: s.turn, bet: q.step ? 0 : q.bet, ...(q.whole && { all: 1 }), pick: m.pick, lit: ok ? m.pick : 1 - m.pick, ok, step: q.step + 1, win, lost: q.bet, ...(q.max && { max: q.max }), ...(q.luck && { luck: q.luck }) }); s.pend = null;
      if (!ok) return done(s);
      if (step >= (q.max || M.mult.length)) return prize(s, win, step);
      ask(s, { k: "casino", bet: q.bet, step, win, ...(q.max && { max: q.max }), ...(q.whole && { whole: 1 }), ...(q.luck && { luck: q.luck }) });
    },
  };
  ACT.gym = (s, m) => { // 헬스 404: taps 누른 횟수 → 성공량. 이어서 주사위를 던짐
    const Y = E.gym, taps = Math.max(0, Math.min(Y.max, Math.floor(+m.taps) || 0)), step = Y.steps.filter((x) => taps >= x[0]).length, per = Y.steps[step - 1][1];
    const rec = taps > (s.gymTop ? s.gymTop.n : 0), was = !!s.gymTop; if (rec) s.gymTop = { p: s.turn, n: taps }; // 이 판의 최고 기록(보여 주기만 함)
    log(s, "gym", { p: s.turn, taps, step, per }); ask(s, { k: "lift", per, taps, rec: rec && was });
  };
  ACT.shelf = (s, m) => { const { see, on } = s.pend, id = see[m.pick]; if (!id) bad("책을 하나 골라 주세요."); s.pend = null; read(s, id); if (!on) return done(s); land(s, true); delete me(s).blaze; };
  const gymUp = (s, seat) => E.gym.laps.reduce((v, [n, r]) => (lapOf(s, seat) >= n ? r : v), 1); // 헬스 404 상금 배수: 지금 도는 바퀴
  ACT.lift = (s, m, rnd) => {
    const d = D.roll(rnd), { per, taps } = s.pend, book = gain(s, s.turn, "gym"), x = perk(s, s.turn, "double") || 1, up = gymUp(s, s.turn), amt = won((d[0] + d[1]) * per * up * (1 + book) * x); s.pend = null; log(s, "cast", { p: s.turn, d });
    give(s, s.turn, amt); log(s, "gain", { p: s.turn, amt, why: "gym", sum: d[0] + d[1], per, taps, ...(up > 1 && { up, lap: lapOf(s, s.turn) }), ...(book && { book }), ...(x > 1 && { x }) }); /* 화면이 셈을 차례로 보여 줌 */ done(s);
  };
  function raise(s, t, o) { // 건설비를 내고 o.lv 단계로
    if (me(s).cash < o.cost) bad("돈이 모자라요.");
    me(s).cash -= o.cost; s.own[t].paid = (s.own[t].paid || 0) + o.cost; s.own[t].lv = o.lv; s.pend = null; log(s, "build", Object.assign({ p: s.turn, t, lv: o.lv, amt: o.cost, off: o.off || 0 }, s.own[t].o !== s.turn ? { to: s.own[t].o } : {})); done(s); // to: 팀원 도시에 지어 줌
  }
  function prize(s, amt, step) { give(s, s.turn, amt); log(s, "prize", { p: s.turn, amt, step }); done(s); }
  Object.assign(ACT, F.ACT, T.ACT, Y.ACT, Z.ACT);
  const HELP = { helpAid: 1, helpGuard: 1 }; // 고르던 창(pend)을 둔 채 팀원에게 부탁하는 수
  const PASS = { buy: 1, build: 1, acquire: 1, fly: 1, casino: 1, olympics: 1, develop: 1, invite: 1, claw: 1, flea: 1, robot: 1 };
  function pass(s) {
    const q = s.pend; if (!q || !PASS[q.k] || (q.k === "fly" && !q.stay) || (q.k === "olympics" && !q.skip)) bad("그냥 지나갈 수 없어요.");
    s.pend = null; if (q.k === "casino" && q.step) return prize(s, q.win, q.step); log(s, "pass", { p: s.turn, what: q.k });
    if (q.k === "fly" || q.k === "invite") { s.phase = "roll"; return; }
    done(s);
  }
  // 시간이 지났을 때 대신 두는 수(가장 무난한 것). 방어카드는 저절로 쓰지 않음
  function fallback(s) {
    if (s.phase === "roll") return { k: "roll" };
    const q = s.pend, f = F.fallback(s) || T.fallback(s) || Y.fallback(s) || Z.fallback(s); if (f) return f;
    if (q.k === "toll") return { k: "toll", card: false };
    if (q.k === "shelf") return { k: "shelf", pick: 0 }; if (q.k === "gym") return { k: "gym", taps: 0 }; if (q.k === "lift") return { k: "lift" };
    if (q.k === "resort") return { k: "resort", how: "roll" };
    if (q.k === "olympics") return { k: "olympics", t: q.tiles.slice().sort((a, b) => toll(s, b) - toll(s, a))[0] };
    if (q.k === "fly" && !q.stay) return { k: "fly", t: (me(s).pos + 1) % N };
    if (q.k === "debt") {
      // 덜 아까운 땅부터: 독점이 깨지지 않는 것 → 받는 돈에 견주어 통행료가 적은 것. 다 고른 뒤 없어도 되는 것은 뺌(큰 것부터)
      const sv = (i) => sellValue(s, i), rank = (i) => (monopoly(s, i) ? 1e6 : 0) + toll(s, i) / Math.max(1, sv(i)), a = tilesOf(s, s.turn).sort((x, y) => rank(x) - rank(y) || sv(x) - sv(y)); let pick = [], c = me(s).cash;
      for (const i of a) { if (c >= q.amt) break; pick.push(i); c += sv(i); }
      pick.slice().sort((x, y) => rank(y) - rank(x)).forEach((i) => { if (c - sv(i) >= q.amt) { c -= sv(i); pick = pick.filter((x) => x !== i); } });
      return { k: "debt", tiles: pick };
    }
    return { k: "pass" };
  }

  // 차례가 아닌 사람이 나갔을 때 묻던 일 마무리
  function left(s, seat) {
    const q = s.pend; if (!q) return done(s); if (help(s)) return T.left(s, seat); if (Y.left(s) || Z.left(s)) return; if (q.mate === seat) { s.pend = null; return done(s); }
    if (q.k === "acquire" || q.k === "toll") { if (q.to === seat) { s.pend = null; done(s); } return; }
    if (q.k === "debt") { if (q.to === seat) q.to = null; return; }
    if (q.k === "develop" || q.k === "olympics") { // 고르던 중에 팀원이 나가 그 땅이 없어짐
      q.tiles = q.tiles.filter((i) => s.own[i]); if (q.list) q.list = q.list.filter((x) => s.own[x.t]); if (!q.tiles.length) { s.pend = null; done(s); } return;
    }
    F.resume(s);
  }

  // 배포 전에 시작한 용원 경기: 명소였다가 미니게임이 된 칸의 주인을 지움
  const clean = (s) => { if (s.map) Object.keys(s.own).forEach((i) => { if (!P.buyable(idOf(i))) delete s.own[i]; }); return s; };
  function apply(s0, seat, m, o) {
    MP.use(s0.map); const now = o.now, rnd = o.rnd, s = JSON.parse(JSON.stringify(s0));
    if (s.phase === "end") bad("이미 끝난 게임이에요.");
    if (!m || typeof m !== "object") bad("알 수 없는 요청이에요.");
    clean(s); s.rnd = rnd; s.seen = now; if (s.limit && now >= s.limit && !s.last) { s.last = true; log(s, "lastround", { r: s.round }); } // 시간이 다 되면 이번 라운드까지만
    if (m.k === "quit") { // 나가기(언제든 자기 자리만)
      if (!s.players[seat] || s.players[seat].quit || (!s.players[seat].alive && !s.map)) bad("이미 나갔어요."); s.players[seat].quit = 1;
      if (!s.players[seat].alive) { if (s.pend && s.pend.k === "match") { s.draw = (x) => F.draw(x, rnd); Y.left(s); delete s.draw; if (s.phase !== "end") judge(s); } } // 파산하고 미니게임만 하던 사람
      else { const cur = seat === s.turn; log(s, "quit", { p: seat }); bankrupt(s, seat, null, "quit"); if (!cur && s.phase === "ask") left(s, seat); }
    } else {
      let out = false;
      if (m.k === "timeout") {
        if (!s.due || now < s.due) bad("아직 시간이 남았어요.", "early");
        seat = actor(s); m = o.auto || fallback(s); out = true; (s.pend && s.pend.wait ? s.pend.wait : [seat]).forEach((k) => { s.players[k].away++; log(s, "auto", { p: k }); });
      } else { if (seat !== actor(s) && !(s.pend && s.pend.wait && s.pend.wait.includes(seat))) bad("아직 내 차례가 아니에요.", "turn"); s.players[seat].away = 0; }
      s.draw = (x) => F.draw(x, rnd);
      if (m.k === "roll") ACT.roll(s, m, rnd);
      else if (m.k === "pass") pass(s);
      else if (m.k === "item") Y.useItem(s, m); else if (m.k === "trick") Y.trick(s, m); else if (m.k === "policy") Y.policy(s, m);
      else { if (!s.pend || (s.pend.k !== m.k && !HELP[m.k]) || !ACT[m.k]) bad("지금은 할 수 없는 일이에요."); ACT[m.k](s, m, rnd, seat, out); }
      delete s.draw;
      if (s.phase !== "end") judge(s);
    }
    delete s.rnd; s.rev++; arm(s, now); return s;
  }

  const X = { goal: V.goal, gymUp, surge, surges, lift, items: Y, haunt: Z, clean, early, late, odds, hunted, fare, standing, create, apply, fallback, actor, isCom, chanceMoves: F.moves, chanceFx: F.FX, rng, toll, due, cutsOn, price, buildCost, invested, sellValue, acquireCost, takeCost, worth, risk, swap, transfer, taxOf, lapOf, resortFee, airFare, purse, rule, teamOf, tilesOf, sideTiles, ourTiles, mateOf: T.mateOf, aidOffer: T.aidOffer, aidsLeft: T.aidsLeft, aidMax: T.aidMax, guardOffer: T.guardOffer, monopoly, isHot, tideOf, keyOf, canX2, effects, valueOf, levelOf, perk, gain, control, salaryOf, quote, hosting, hostTiles, premiumStage, unlocked, ready, levels, growable, place, idOf, TILES, get N() { return N; }, groupTiles };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).engine = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
