/**
 * 캐피탈 딜 2 — 규칙 엔진 (초안, 2026-12-24)
 * ---------------------------------------------------------
 * 1편(capital-core.js)과 따로 도는 새 게임. 1편의 상태 · 카드 · 저장은 건드리지 않음.
 * 컨셉 = 1960 첩보전, 핵심은 함정카드(사용자 2026-12-24). 도시는 1편에 없는 곳만.
 * 함정(trap): 뒤집어 깔아 두면 상대에게는 장수만 보이고, 상대가 조건에 맞는 행동을 하는 순간 저절로 터짐(한 행동에 하나, 먼저 깐 것부터).
 * 새 규칙: 도시를 완성하면 켜지는 능력(power) · 한 바퀴마다 바뀌는 신문(news) · 한 판에 한 번 쓰는 인물 특기(hero)
 *        · 돈은 카드가 아니라 금액(넣은 카드는 버린 더미로 돌아가고, 낼 때는 딱 그만큼) · 마지막 차례.
 * 1편과 같은 약속: 판정은 이 파일에서만, 시간은 부르는 쪽이 넘기는 now(서버 시계), 밖으로는 view() 만 내보냄(상대 손패 · 덱 순서 비공개).
 * 두 사람에게 늘 같은 규칙 — 뒤진 사람에게만 주는 이점은 넣지 않음.
 * 시험: node scripts/test-capital2.js
 */
var Capital2Core = (function () {
  'use strict';

  var RULES = {
    handStart: 5, drawPerTurn: 2, drawEmptyHand: 5, firstDraw: 1, playsPerTurn: 3, handLimit: 8, setsToWin: 3,
    defenseMs: 10000, ackMaxMs: 2000, graceMs: 300,
    turnMs: 60000, resumeMinMs: 15000, chooseMs: 15000, payMs: 60000, staleMs: 10000,
    houseBonus: 3, hotelBonus: 4, maxDoubles: 1, trapMax: 2, taxAmount: 5, darkAfter: 2,
    crashOver: 10, crashPct: 30,          // 증시 폭락: crashOver 를 넘는 돈의 crashPct %(올림)
    safePct: 50, safeMax: 6,              // 금고털이: 상대 돈의 절반(올림), 최대 safeMax
    income: 1, coinWin: 3, coinLose: 1, trainRent: 1, buildPower: 2,
    skillPlays: 2, gambleExtra: 0, reporterDraw: 2, heroOffer: 3, spyCards: 3,
    logKeep: 80, viewLog: 20,
  };

  /* ---------- 카드 121장 ---------- */
  var COLORS = {
    A: { name: '리스본', value: 1, rent: [1, 2], power: 'income' },
    B: { name: '카사블랑카', value: 1, rent: [1, 2, 3], power: 'fort' },
    C: { name: '이스탄불', value: 2, rent: [1, 2, 4], power: 'trade' },
    D: { name: '몬테카를로', value: 2, rent: [1, 3, 5], power: 'coin' },
    E: { name: '홍콩', value: 3, rent: [2, 3, 6], power: 'draw' },
    F: { name: '하바나', value: 3, rent: [2, 4, 6], power: 'freeprop' },
    G: { name: '프라하', value: 4, rent: [2, 4, 7], power: 'build' },
    H: { name: '베를린', value: 4, rent: [3, 8], power: 'plays' },
    I: { name: '야간열차', value: 2, rent: [1, 2, 3, 4], power: 'train', noBuild: true },
    J: { name: '잠수함', value: 2, rent: [1, 2], power: 'cargo', noBuild: true },
  };
  var COLOR_KEYS = Object.keys(COLORS);
  var WILDS = [['GH', 4, 1], ['AB', 1, 1], ['CD', 2, 2], ['GI', 4, 1], ['BI', 4, 1], ['IJ', 2, 1], ['EF', 3, 2], ['*', 0, 2]];
  var RENTS = [['GH', 1, 2], ['AB', 1, 2], ['CD', 1, 2], ['IJ', 1, 2], ['EF', 1, 2], ['*', 3, 3]];
  var CASH = [[1, 6], [2, 5], [3, 3], [4, 3], [5, 2], [10, 1]];
  var ACTIONS = [
    ['buyout', '거점 접수', 2, 5], ['steal', '요원 포섭', 3, 3], ['swap', '스파이 교환', 2, 3], ['no', '작전 취소', 3, 4],
    ['safe', '금고털이', 2, 3], ['spy', '잠입', 2, 3],
    ['debt', '협박 편지', 3, 3], ['bday', '대사관 파티', 3, 2], ['double', '이중 장부', 2, 1],
    ['house', '안가', 3, 3], ['hotel', '본부', 2, 4], ['draw2', '암호 전문', 9, 1],
  ];
  // 상대의 어떤 행동에 터지는지는 spring() 을 부르는 곳에서
  var TRAPS = { bait: '가짜 서류 가방', mirror: '이중 첩자', tap: '도청기', fake: '위조 지폐', tax: '검문소', dark: '연막탄' };
  var TRAP_N = 2, TRAP_VALUE = 2;
  var AMOUNT = { debt: 5, bday: 2 };
  var NEWS = {
    boom: '암시장 호황', crash: '화폐 개혁', holiday: '계좌 동결', build: '안가 확보령', police: '국경 검문 강화',
    expo: '기밀 유출', strike: '교통망 봉쇄', night: '작전 개시', fog: '안개 낀 밤',
  };
  var HEROES = {
    detective: '암호 해독가', banker: '자금책', architect: '본부장', actress: '변장의 명수', gambler: '도박사', reporter: '통신원',
  };
  var FREE_HOTEL = -1;                    // 본부장이 지은 본부(카드 없음)

  var CARDS = (function () {
    var out = [], add = function (n, c) { for (var i = 0; i < n; i++) out.push(Object.assign({ id: out.length }, c, c.kind === 'prop' ? { tile: i } : null)); };
    COLOR_KEYS.forEach(function (k) { add(COLORS[k].rent.length + (k === 'J' ? 1 : 0), { kind: 'prop', color: k, value: COLORS[k].value, name: COLORS[k].name }); });
    WILDS.forEach(function (w) { add(w[2], { kind: 'wild', colors: w[0], value: w[1], name: '와일드' }); });
    RENTS.forEach(function (r) { add(r[2], { kind: 'rent', colors: r[0], value: r[1], name: '임대료' }); });
    CASH.forEach(function (c) { add(c[1], { kind: 'cash', value: c[0], name: '$' + c[0] }); });
    ACTIONS.forEach(function (a) { add(a[2], { kind: 'action', act: a[0], value: a[3], name: a[1] }); });
    Object.keys(TRAPS).forEach(function (k) { add(TRAP_N, { kind: 'trap', trap: k, value: TRAP_VALUE, name: TRAPS[k] }); });
    return out;
  })();
  function card(id) { return CARDS[id]; }
  function colorsOf(c) { return c.kind === 'prop' ? [c.color] : c.colors === '*' ? COLOR_KEYS : c.colors.split(''); }
  function isRainbow(id) { var c = card(id); return c.kind === 'wild' && c.colors === '*'; }
  function size(color) { return COLORS[color].rent.length; }
  function fail(code, msg) { var e = new Error(msg); e.code = code; throw e; }

  /* ---------- 난수 (씨앗은 상태 안에만) ---------- */
  function rnd(st) {
    st.rng = (st.rng + 0x6D2B79F5) >>> 0;
    var t = st.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(st, xs) {
    for (var i = xs.length - 1; i > 0; i--) { var j = Math.floor(rnd(st) * (i + 1)), t = xs[i]; xs[i] = xs[j]; xs[j] = t; }
    return xs;
  }
  function emit(st, now, type, data, priv) {
    var e = Object.assign({ seq: ++st.seq, t: now, type: type }, data);
    if (priv) e.priv = priv;              // { seat, ... } — 그 사람에게만
    st.log.push(e);
    if (st.log.length > RULES.logKeep) st.log.splice(0, st.log.length - RULES.logKeep);
  }

  /* ---------- 새 경기: 인물 고르기 → 나눠 주기 → 차례 ---------- */
  function create(players, seed, now, id) {
    var st = {
      v: 1, id: id || 'c' + now.toString(36), phase: 'hero', ver: 1, pv: [0, 0], seq: 0, rng: seed >>> 0, gid: 0, startedAt: now,
      players: players.map(function (p) { return { email: p.email, name: p.name || p.email }; }),
      deck: [], discard: [], hands: [[], []], cash: [0, 0], field: [[], []], traps: [[], []],
      heroes: [null, null], offers: null, heroUsed: [false, false], heroDeadline: now + RULES.chooseMs,
      news: null, nextNews: null, newsDeck: [], first: null, turn: null, pending: null, last: null, winner: null, reason: null, log: [],
    };
    st.deck = shuffle(st, CARDS.map(function (c) { return c.id; }));
    st.newsDeck = shuffle(st, Object.keys(NEWS));
    st.nextNews = st.newsDeck.pop();
    var hs = shuffle(st, Object.keys(HEROES));
    st.offers = [hs.slice(0, RULES.heroOffer), hs.slice(RULES.heroOffer, RULES.heroOffer * 2)];
    st.first = rnd(st) < 0.5 ? 0 : 1;
    return st;
  }
  function chooseHero(st, seat, key, now) {
    if (st.heroes[seat]) fail('already', '이미 골랐어요.');
    if (st.offers[seat].indexOf(key) < 0) fail('bad_move', '고를 수 없는 인물이에요.');
    st.heroes[seat] = key;
    st.pv[seat]++;                         // 상대에게는 둘 다 고른 뒤에 보임
    if (!st.heroes[0] || !st.heroes[1]) return;
    st.phase = 'play'; st.heroDeadline = 0;
    emit(st, now, 'heroes', { heroes: st.heroes.slice(), first: st.first });
    for (var i = 0; i < RULES.handStart; i++) { draw(st, st.first, 1, now); draw(st, 1 - st.first, 1, now); }
    startTurn(st, st.first, now);
    st.ver++;
  }

  /* ---------- 뽑기 · 돈 ---------- */
  function draw(st, seat, n, now) {
    var got = [];
    for (var i = 0; i < n; i++) {
      if (!st.deck.length) {
        if (!st.discard.length) break;
        st.deck = shuffle(st, st.discard.splice(0));
        emit(st, now, 'reshuffle', { n: st.deck.length });
      }
      got.push(st.deck.pop());
    }
    st.hands[seat] = st.hands[seat].concat(got);
    if (got.length) emit(st, now, 'draw', { seat: seat, n: got.length }, { seat: seat, cards: got });
    return got;
  }
  // 은행에 넣은 카드는 금액만 남기고 버린 더미로
  function deposit(st, seat, id) { if (id !== FREE_HOTEL) { st.cash[seat] += card(id).value; st.discard.push(id); } }
  function moveCash(st, from, n) { var p = Math.min(st.cash[from], n); st.cash[from] -= p; st.cash[1 - from] += p; return p; }

  /* ---------- 도시 · 능력 ---------- */
  function complete(g) { return g.cards.length >= size(g.color) && !g.cards.every(isRainbow); }
  function fullColors(st, seat) {
    var set = {};
    st.field[seat].forEach(function (g) { if (complete(g)) set[g.color] = 1; });
    return Object.keys(set);
  }
  function struck(st, color) { return st.news === 'strike' && (color === 'I' || color === 'J'); }
  // st 자리에 view 를 넣어도 됨(field · news 만 봄)
  function has(st, seat, power) {
    return fullColors(st, seat).some(function (k) { return COLORS[k].power === power && !struck(st, k); });
  }
  function rentOf(st, seat, g) {
    var r = COLORS[g.color].rent, n = Math.min(g.cards.length, r.length);
    if (!n || struck(st, g.color)) return 0;
    var bonus = has(st, seat, 'build') ? RULES.buildPower : 0;
    var v = r[n - 1] + (g.house != null ? RULES.houseBonus + bonus : 0) + (g.hotel != null ? RULES.hotelBonus + bonus : 0);
    if (has(st, seat, 'train')) v += RULES.trainRent;
    return st.news === 'boom' ? v * 2 : v;
  }
  function playsMax(st) {
    var s = st.turn.seat;
    if (st.turn.dark) return st.turn.plays;      // 연막탄: 남은 행동이 사라짐
    return RULES.playsPerTurn + (has(st, s, 'plays') ? 1 : 0) + (st.news === 'night' ? 1 : 0) + (st.turn.extra || 0);
  }
  function handLimit(st, seat) { return has(st, seat, 'cargo') ? 99 : RULES.handLimit; }
  // 이 카드를 내면 행동을 쓰는지
  function isFree(st, kind) {
    if (kind === 'prop') return !st.turn.freeProp && has(st, st.turn.seat, 'freeprop');
    return (kind === 'build' && st.news === 'build') || (kind === 'trap' && st.news === 'fog');
  }
  function banned(st, act) {
    return st.news === 'holiday' ? act === 'debt' || act === 'bday' : st.news === 'police' ? act === 'steal' || act === 'safe' : false;
  }
  function usePlays(st, n) {
    if (st.turn.plays + n > playsMax(st)) fail('no_plays', '이번 차례에는 ' + playsMax(st) + '번까지만 행동할 수 있어요.');
    st.turn.plays += n;
  }

  function findGroup(st, seat, gid) { return st.field[seat].filter(function (g) { return g.id === gid; })[0] || null; }
  function groupOf(st, seat, id) { return st.field[seat].filter(function (g) { return g.cards.indexOf(id) >= 0; })[0] || null; }
  function place(st, seat, id, color, gid) {
    var open = st.field[seat].filter(function (g) { return g.color === color && (g.cards.length < size(color) || (!complete(g) && card(id).kind === 'prop')); });
    var g = open.filter(function (x) { return x.id === gid; })[0] || open[0];
    if (!g) { g = { id: 'g' + (++st.gid), color: color, cards: [], house: null, hotel: null }; st.field[seat].push(g); }
    g.cards.push(id);
    return g;
  }
  // 깨진 도시의 건물은 주인 돈으로, 같은 색 미완성 묶음 둘은 하나로, 빈 묶음은 지움
  function tidy(st, seat, now) {
    st.field[seat].forEach(function (g) {
      if (complete(g)) return;
      ['house', 'hotel'].forEach(function (b) {
        if (g[b] == null) return;
        deposit(st, seat, g[b]);
        emit(st, now, 'buildingsMoved', { seat: seat, card: g[b] });
        g[b] = null;
      });
    });
    COLOR_KEYS.forEach(function (k) {
      for (;;) {
        var gs = st.field[seat].filter(function (g) { return g.color === k && !complete(g) && g.cards.length; });
        if (gs.length < 2) return;
        var all = gs[0].cards.concat(gs[1].cards);
        if (all.length > size(k) && all.every(isRainbow)) return;
        all.sort(function (x, y) { return isRainbow(x) - isRainbow(y); });
        gs[0].cards = all.slice(0, size(k)); gs[1].cards = all.slice(size(k));
      }
    });
    st.field[seat] = st.field[seat].filter(function (g) { return g.cards.length; });
  }

  /* ---------- 차례 · 신문 · 승리 ---------- */
  function startTurn(st, seat, now) {
    var n = (st.turn ? st.turn.n : 0) + 1;
    if (n > 1 && n % 2 === 1) publish(st, now);          // 두 사람이 한 차례씩 마칠 때마다
    st.turn = { seat: seat, n: n, plays: 0, extra: 0, freeProp: false, trade: false, coin: false, dark: false, sprung: false, deadline: now + RULES.turnMs };
    emit(st, now, 'turn', { seat: seat, n: n });
    tidy(st, 0, now); tidy(st, 1, now);
    if (st.news === 'crash') {
      var cut = Math.ceil(Math.max(0, st.cash[seat] - RULES.crashOver) * RULES.crashPct / 100);
      if (cut) { st.cash[seat] -= cut; emit(st, now, 'crash', { seat: seat, amount: cut }); }
    }
    if (has(st, seat, 'income')) { st.cash[seat] += RULES.income; emit(st, now, 'power', { seat: seat, power: 'income', amount: RULES.income }); }
    // 먼저 하는 사람은 첫 차례에 firstDraw 장만(선공이 유리한 만큼 덜기 — 균형 시험)
    draw(st, seat, (n === 1 ? RULES.firstDraw : st.hands[seat].length ? RULES.drawPerTurn : RULES.drawEmptyHand) + (has(st, seat, 'draw') ? 1 : 0) + (st.news === 'expo' ? 1 : 0), now);
  }
  function takeNews(st, a, b) {
    if (!st.newsDeck.length) st.newsDeck = shuffle(st, Object.keys(NEWS).filter(function (k) { return k !== st.news && k !== st.nextNews && k !== a && k !== b; }));
    return st.newsDeck.pop();
  }
  function publish(st, now) {
    st.news = st.nextNews;
    st.nextNews = takeNews(st);
    emit(st, now, 'news', { news: st.news, next: st.nextNews });
  }
  function reached(st, seat) { return fullColors(st, seat).length >= RULES.setsToWin; }
  // 목표를 채우면 상대에게 한 차례를 더 주고, 내 차례가 돌아왔을 때도 지키고 있으면 승리
  function checkLast(st, now) {
    if (st.last != null && !reached(st, st.last)) st.last = null;
    if (st.last != null || !st.turn) return;
    var who = [st.turn.seat, 1 - st.turn.seat].filter(function (s) { return reached(st, s); })[0];
    if (who == null) return;
    st.last = who;
    emit(st, now, 'lastTurn', { seat: who });
  }
  function score(st, s) {
    return [fullColors(st, s).length, st.cash[s], st.field[s].reduce(function (n, g) { return n + (g.house != null) + (g.hotel != null); }, 0),
      st.field[s].reduce(function (n, g) { return n + g.cards.length; }, 0)];
  }
  function passTurn(st, now) {
    var next = 1 - st.turn.seat;
    checkLast(st, now);
    if (reached(st, next)) {
      st.phase = 'over'; st.winner = next; st.reason = 'sets';
      if (reached(st, 1 - next)) {
        var a = score(st, 0), b = score(st, 1), i = 0;
        while (i < a.length && a[i] === b[i]) i++;
        st.winner = i === a.length ? null : a[i] > b[i] ? 0 : 1;
        st.reason = ['sets', 'cash', 'buildings', 'props', 'draw'][i];
      }
      emit(st, now, 'win', { seat: st.winner, reason: st.reason });
      return;
    }
    startTurn(st, next, now);
  }

  /* ---------- 손패 ---------- */
  function inHand(st, seat, id) { return st.hands[seat].indexOf(id) >= 0; }
  function take(st, seat, id) {
    var i = st.hands[seat].indexOf(id);
    if (i < 0) fail('bad_move', '손에 없는 카드예요.');
    st.hands[seat].splice(i, 1);
  }

  /* ---------- 함정 ---------- */
  function spring(st, owner, kind, now) {
    if (st.turn.sprung || st.turn.seat === owner) return false;
    var id = st.traps[owner].filter(function (x) { return card(x).trap === kind; })[0];
    if (id == null) return false;
    st.traps[owner].splice(st.traps[owner].indexOf(id), 1); st.discard.push(id);
    st.turn.sprung = true;
    emit(st, now, 'trap', { seat: owner, target: 1 - owner, trap: kind, card: id });
    return true;
  }
  // 가짜 서류 가방: 공격한 사람의 미완성 도시에서 가장 비싼 한 장
  function baited(st, owner, now) {
    var from = 1 - owner, best = null;
    st.field[from].forEach(function (g) { if (!complete(g)) g.cards.forEach(function (id) { if (best == null || card(id).value > card(best).value) best = id; }); });
    if (best == null) return;
    var g = groupOf(st, from, best);
    g.cards.splice(g.cards.indexOf(best), 1);
    place(st, owner, best, g.color);
    emit(st, now, 'steal', { seat: owner, from: from, take: best });
    tidy(st, 0, now); tidy(st, 1, now);
    checkLast(st, now);
  }
  // 도시가 하나 늘었으면 검문소
  function taxed(st, seat, before, now) {
    if (fullColors(st, seat).length > before && spring(st, 1 - seat, 'tax', now)) attack(st, 1 - seat, { type: 'trap', trap: 'tax', amount: RULES.taxAmount }, now);
  }

  /* ---------- 공격 · 방어 창 (1편과 같은 순서: 준비 확인 → 10초 → 유예 → 판정) ---------- */
  function attack(st, seat, action, now) {
    var tg = 1 - seat;
    emit(st, now, 'attack', Object.assign({ seat: seat, target: tg }, action));
    // 함정이 부른 돈(type: trap)에는 다시 함정이 터지지 않음 — 작전 취소로만 막음
    if (action.type !== 'trap') {
      if (action.amount != null && spring(st, tg, 'mirror', now)) { attack(st, tg, { type: 'trap', trap: 'mirror', amount: action.amount }, now); return; }
      if ((action.take != null || action.group) && spring(st, tg, 'bait', now)) { baited(st, tg, now); return; }
    }
    st.pending = { kind: 'defense', id: 'a' + st.seq, attacker: seat, target: tg, action: action, nos: 0, n: 0, w: null };
    openWindow(st, tg, now);
  }
  function openWindow(st, by, at) {
    var p = st.pending;
    p.n++;
    p.w = { by: by, openedAt: at, ackBy: at + RULES.ackMaxMs, startAt: null, endAt: null, closeAt: null, resp: null };
    emit(st, at, 'defenseOpen', { by: by, idx: p.n });
  }
  function startWindow(st, at) {
    var w = st.pending.w;
    w.startAt = at; w.endAt = at + RULES.defenseMs; w.closeAt = w.endAt + RULES.graceMs;
    emit(st, at, 'defenseStart', { by: w.by, startAt: w.startAt, endAt: w.endAt });
  }
  function respond(st, seat, cmd, now) {
    var p = st.pending;
    if (!p || p.kind !== 'defense') fail('late', '응답할 공격이 없어요.');
    var w = p.w;
    if (cmd.win != null && cmd.win !== p.id + ':' + p.n) fail('late', '이미 지난 방어 창이에요.');
    if (w.by !== seat) fail('not_turn', '지금은 상대가 응답할 차례예요.');
    if (w.resp) fail('already', '이미 응답했어요.');
    var a = p.action, isTarget = seat === p.target;
    if (cmd.answer === 'no') {
      if (!inHand(st, seat, cmd.card) || card(cmd.card).act !== 'no') fail('bad_move', '거래 거부 카드가 없어요.');
    } else if (cmd.answer === 'skill') {
      if (!isTarget || a.amount == null || st.heroes[seat] !== 'banker' || st.heroUsed[seat]) fail('bad_move', '지금은 특기를 쓸 수 없어요.');
    } else if (cmd.answer !== 'accept') fail('bad_move', '응답을 골라 주세요.');
    if (w.startAt == null) { startWindow(st, now); st.ver++; }
    w.resp = { a: cmd.answer, card: cmd.card };
    st.pv[seat]++;
    if (cmd.answer === 'accept') { w.endAt = w.closeAt = now; tick(st, now); }
  }
  function closeWindow(st, at) {
    var p = st.pending, w = p.w, r = w.resp || { a: 'accept', auto: true };
    emit(st, at, 'defenseResult', { by: w.by, answer: r.a, card: r.a === 'no' ? r.card : null, auto: !!r.auto });
    if (r.a === 'no') {
      take(st, w.by, r.card); st.discard.push(r.card);
      p.nos++;
      openWindow(st, 1 - w.by, at);
      return;
    }
    st.pending = null;
    if (r.a === 'skill') { useHero(st, w.by, at); emit(st, at, 'cancelled', { seat: p.attacker, act: p.action.type }); return; }
    if (p.nos % 2) { emit(st, at, 'cancelled', { seat: p.attacker, act: p.action.type }); return; }
    resolve(st, p, at);
  }
  function resolve(st, p, now) {
    var a = p.action, att = p.attacker, tg = p.target, g;
    if (a.amount != null) {
      if (a.type === 'bday') draw(st, att, 1, now);
      var paid = moveCash(st, tg, a.amount), left = a.amount - paid;
      emit(st, now, 'pay', { from: tg, to: att, total: paid, cards: [] });
      if (left > 0 && a.type !== 'safe' && assets(st, tg).length) {
        st.pending = { kind: 'pay', from: tg, to: att, amount: left, deadline: now + RULES.payMs };
        emit(st, now, 'payAsk', { from: tg, to: att, amount: left });
      }
      return;
    }
    if (a.type === 'steal') {
      g = groupOf(st, tg, a.take);
      g.cards.splice(g.cards.indexOf(a.take), 1);
      place(st, att, a.take, g.color);
    } else if (a.type === 'swap') {
      var g1 = groupOf(st, att, a.give), g2 = groupOf(st, tg, a.take), c1 = g1.color, c2 = g2.color;
      g1.cards.splice(g1.cards.indexOf(a.give), 1); g2.cards.splice(g2.cards.indexOf(a.take), 1);
      place(st, tg, a.give, c1); place(st, att, a.take, c2);
    } else if (a.type === 'buyout') {
      g = findGroup(st, tg, a.group);
      st.field[tg].splice(st.field[tg].indexOf(g), 1);
      st.field[att].push(g);
    } else if (a.type === 'spy' && a.on === 'trap') {
      openPeek(st, att, 'trap', st.traps[tg].slice(), now);
      return;
    } else if (a.type === 'spy') {
      openPeek(st, att, 'spy', shuffle(st, st.hands[tg].slice()).slice(0, RULES.spyCards), now);
      return;
    }
    emit(st, now, a.type, { seat: att, from: tg, take: a.take, give: a.give, group: a.group });
    tidy(st, 0, now); tidy(st, 1, now);
    checkLast(st, now);
  }

  /* ---------- 모자란 돈을 도시 카드로 ---------- */
  function assets(st, seat) {
    var out = [];
    st.field[seat].forEach(function (g) {
      g.cards.forEach(function (id) { if (!isRainbow(id)) out.push(id); });
      ['house', 'hotel'].forEach(function (b) { if (g[b] != null && g[b] !== FREE_HOTEL) out.push(g[b]); });
    });
    return out;
  }
  function sum(ids) { return ids.reduce(function (n, id) { return n + card(id).value; }, 0); }
  function pay(st, seat, ids, now) {
    var p = st.pending, all = assets(st, seat);
    if (!Array.isArray(ids) || ids.some(function (id, i) { return all.indexOf(id) < 0 || ids.indexOf(id) !== i; })) fail('bad_move', '낼 카드를 다시 골라 주세요.');
    if (sum(ids) < p.amount && ids.length !== all.length) fail('short', '금액이 모자라요.');
    st.pending = null;
    ids.forEach(function (id) {
      var g = groupOf(st, seat, id);
      if (g) { g.cards.splice(g.cards.indexOf(id), 1); place(st, p.to, id, g.color); return; }
      st.field[seat].forEach(function (x) { if (x.house === id) x.house = null; if (x.hotel === id) x.hotel = null; });
      deposit(st, p.to, id);
    });
    emit(st, now, 'pay', { from: seat, to: p.to, total: sum(ids), cards: ids.slice() });
    tidy(st, 0, now); tidy(st, 1, now);
    checkLast(st, now);
  }

  /* ---------- 엿보기 창: 잠입(가져오기 · 함정 없애기) · 암호 해독가(손패와 함정에서 하나 버리게) · 통신원(지금 속보 바꾸기) ---------- */
  function openPeek(st, by, mode, cards, now) {
    if (!cards.length) return;
    st.pending = { kind: 'peek', by: by, mode: mode, cards: cards, deadline: now + RULES.chooseMs };
    emit(st, now, 'peek', { seat: by, mode: mode });
  }
  function choose(st, seat, x, now) {
    var p = st.pending;
    if (!p || p.kind !== 'peek' || p.by !== seat) fail('bad_phase', '고를 차례가 아니에요.');
    if (p.cards.indexOf(x) < 0) fail('bad_move', '다시 골라 주세요.');
    st.pending = null;
    if (p.mode === 'reporter') {
      st.newsDeck = shuffle(st, st.newsDeck.concat(p.cards.filter(function (k) { return k !== x; })));
      st.news = x;                          // 이번 바퀴 남은 동안 바로 적용, 다음 신문은 그대로
      emit(st, now, 'news', { seat: seat, news: x, next: st.nextNews });
      draw(st, seat, RULES.reporterDraw, now);
      return;
    }
    var ti = st.traps[1 - seat].indexOf(x);
    if (ti >= 0) { st.traps[1 - seat].splice(ti, 1); st.discard.push(x); emit(st, now, 'trapOut', { seat: seat, card: x }); return; }
    take(st, 1 - seat, x);
    if (p.mode === 'spy') { st.hands[seat].push(x); emit(st, now, 'spied', { seat: seat }, { seat: seat, card: x }); }
    else { st.discard.push(x); emit(st, now, 'forced', { seat: seat, card: x }); }
  }

  /* ---------- 인물 특기 ---------- */
  function useHero(st, seat, now) { st.heroUsed[seat] = true; emit(st, now, 'skill', { seat: seat, hero: st.heroes[seat] }); }
  function skill(st, seat, cmd, now) {
    var h = st.heroes[seat];
    if (st.heroUsed[seat]) fail('already', '특기는 한 판에 한 번만 쓸 수 있어요.');
    if (h === 'banker') fail('bad_phase', '자금책의 특기는 돈을 내야 할 때 써요.');
    if (h === 'detective') {
      if (!st.hands[1 - seat].length && !st.traps[1 - seat].length) fail('bad_move', '상대 손패가 비어 있어요.');
      useHero(st, seat, now); openPeek(st, seat, 'detective', st.traps[1 - seat].concat(st.hands[1 - seat]), now);
    } else if (h === 'architect') {
      var g = findGroup(st, seat, cmd.group);
      if (!g || !complete(g) || COLORS[g.color].noBuild || g.hotel != null) fail('bad_move', '호텔이 없는 완성 도시를 골라요.');
      useHero(st, seat, now); g.hotel = FREE_HOTEL;
    } else if (h === 'actress') { useHero(st, seat, now); st.turn.extra += RULES.skillPlays; }
    else if (h === 'gambler') {
      var n = st.hands[seat].length + RULES.gambleExtra;
      useHero(st, seat, now);
      st.discard = st.discard.concat(st.hands[seat].splice(0));
      draw(st, seat, n, now);
    } else if (h === 'reporter') {
      useHero(st, seat, now);
      var a = takeNews(st, null), b = takeNews(st, a);
      openPeek(st, seat, 'reporter', [a, b, takeNews(st, a, b)], now);
    }
  }
  function power(st, seat, cmd, now) {
    if (!has(st, seat, cmd.k)) fail('bad_move', '켜져 있지 않은 능력이에요.');
    if (st.turn[cmd.k]) fail('already', '이번 차례에 이미 썼어요.');
    if (cmd.k === 'trade') {
      take(st, seat, cmd.card); st.discard.push(cmd.card); st.turn.trade = true;
      emit(st, now, 'power', { seat: seat, power: 'trade' });
      draw(st, seat, 1, now);
    } else if (cmd.k === 'coin') {
      var win = rnd(st) < 0.5, d = win ? RULES.coinWin : -Math.min(RULES.coinLose, st.cash[seat]);
      st.turn.coin = true; st.cash[seat] += d;
      emit(st, now, 'power', { seat: seat, power: 'coin', win: win, amount: d });
    } else fail('bad_move', '저절로 켜지는 능력이에요.');
  }

  /* ---------- 카드 쓰기 ---------- */
  function play(st, seat, cmd, now) {
    var id = cmd.card, c = card(id), opp = 1 - seat, g, x;
    if (!c || !inHand(st, seat, id)) fail('bad_move', '손에 없는 카드예요.');
    if (cmd.as === 'bank') {
      if (c.kind === 'prop' || c.kind === 'wild') fail('bad_move', '도시 카드는 은행에 넣을 수 없어요.');
      usePlays(st, 1); take(st, seat, id);
      var to = spring(st, opp, 'fake', now) ? opp : seat;
      deposit(st, to, id);
      emit(st, now, 'bank', { seat: to, by: seat, card: id });
      return;
    }
    if (cmd.as === 'prop') {
      var color = c.kind === 'prop' ? c.color : cmd.color;
      if ((c.kind !== 'prop' && c.kind !== 'wild') || colorsOf(c).indexOf(color) < 0) fail('bad_move', '그 색으로 놓을 수 없어요.');
      if (isFree(st, 'prop')) st.turn.freeProp = true; else usePlays(st, 1);
      take(st, seat, id);
      x = fullColors(st, seat).length;
      g = place(st, seat, id, color, cmd.group);
      emit(st, now, 'prop', { seat: seat, card: id, color: color, group: g.id });
      checkLast(st, now);
      taxed(st, seat, x, now);
      return;
    }
    if (cmd.as === 'trap') {
      if (c.kind !== 'trap') fail('bad_move', '함정 카드가 아니에요.');
      if (st.traps[seat].length >= RULES.trapMax) fail('bad_move', '함정은 ' + RULES.trapMax + '장까지 깔 수 있어요.');
      if (!isFree(st, 'trap')) usePlays(st, 1);
      take(st, seat, id); st.traps[seat].push(id);
      emit(st, now, 'trapSet', { seat: seat }, { seat: seat, card: id });
      return;
    }
    if (cmd.as !== 'action') fail('bad_move', '카드를 쓰는 방법을 골라 주세요.');
    if (c.kind === 'rent') return playRent(st, seat, cmd, now);
    if (c.kind !== 'action') fail('bad_move', '액션 카드가 아니에요.');
    var act = c.act, action = { type: act, card: id };
    if (banned(st, act)) fail('banned', '「' + NEWS[st.news] + '」 동안에는 쓸 수 없어요.');
    if (act === 'no') fail('bad_move', '상대 공격을 받을 때 쓰는 카드예요.');
    if (act === 'double') fail('bad_move', '임대료와 함께 써요.');
    if (act === 'draw2') {
      usePlays(st, 1); take(st, seat, id); st.discard.push(id);
      emit(st, now, 'action', { seat: seat, card: id });
      draw(st, spring(st, opp, 'tap', now) ? opp : seat, 2, now);
      return;
    }
    if (act === 'house' || act === 'hotel') {
      g = findGroup(st, seat, cmd.group);
      if (!g || !complete(g) || COLORS[g.color].noBuild || g[act] != null) fail('bad_move', '지을 수 있는 완성 도시를 골라요.');
      if (!isFree(st, 'build')) usePlays(st, 1);
      take(st, seat, id); g[act] = id;
      emit(st, now, 'build', { seat: seat, card: id, group: g.id });
      return;
    }
    if (AMOUNT[act]) action.amount = AMOUNT[act];
    else if (act === 'safe') {
      action.amount = Math.min(RULES.safeMax, Math.ceil(st.cash[opp] * RULES.safePct / 100));
      if (!action.amount) fail('bad_move', '상대에게 돈이 없어요.');
    } else if (act === 'spy' && cmd.on === 'trap') {
      if (!st.traps[opp].length) fail('bad_move', '깔린 함정이 없어요.');
      action.on = 'trap';
    } else if (act === 'spy') { if (!st.hands[opp].length) fail('bad_move', '상대 손패가 비어 있어요.'); }
    else if (act === 'steal' || act === 'swap') {
      x = groupOf(st, opp, cmd.take);
      if (!x || complete(x)) fail('bad_move', '상대 미완성 도시에서 한 장을 골라요.');
      action.take = cmd.take;
      if (act === 'swap') {
        g = groupOf(st, seat, cmd.give);
        if (!g || complete(g)) fail('bad_move', '내 미완성 도시에서 줄 카드를 골라요.');
        action.give = cmd.give;
      }
    } else if (act === 'buyout') {
      g = findGroup(st, opp, cmd.group);
      if (!g || !complete(g)) fail('bad_move', '상대의 완성 도시를 골라요.');
      if (COLORS[g.color].power === 'fort') fail('bad_move', COLORS[g.color].name + '는 인수할 수 없어요.');
      action.group = g.id;
    }
    usePlays(st, 1); take(st, seat, id); st.discard.push(id);
    attack(st, seat, action, now);
  }
  function playRent(st, seat, cmd, now) {
    var c = card(cmd.card), ds = Array.isArray(cmd.doubles) ? cmd.doubles : [];
    if (colorsOf(c).indexOf(cmd.color) < 0) fail('bad_move', '이 카드로 받을 수 없는 도시예요.');
    var best = Math.max.apply(null, [0].concat(st.field[seat].filter(function (g) { return g.color === cmd.color; }).map(function (g) { return rentOf(st, seat, g); })));
    if (!best) fail('bad_move', '받을 임대료가 없어요.');
    if (ds.length > RULES.maxDoubles || ds.some(function (d) { return !inHand(st, seat, d) || card(d).act !== 'double'; })) fail('bad_move', '임대료 2배 카드를 다시 골라 주세요.');
    usePlays(st, 1 + ds.length);
    [cmd.card].concat(ds).forEach(function (id) { take(st, seat, id); st.discard.push(id); });
    attack(st, seat, { type: 'rent', card: cmd.card, color: cmd.color, doubles: ds.slice(), amount: best * Math.pow(2, ds.length) }, now);
  }
  function arrange(st, seat, cmd, now) {
    var c = card(cmd.card), g = c && c.kind === 'wild' ? groupOf(st, seat, cmd.card) : null;
    if (!g || colorsOf(c).indexOf(cmd.color) < 0) fail('bad_move', '그 색으로 옮길 수 없어요.');
    var before = fullColors(st, seat).length;
    g.cards.splice(g.cards.indexOf(cmd.card), 1);
    place(st, seat, cmd.card, cmd.color, cmd.group);
    tidy(st, seat, now);
    emit(st, now, 'arrange', { seat: seat, card: cmd.card, color: cmd.color });
    checkLast(st, now);
    taxed(st, seat, before, now);
  }
  function endTurn(st, seat, ds, now, auto) {
    var extra = st.hands[seat].length - handLimit(st, seat);
    ds = Array.isArray(ds) ? ds : [];
    if (ds.length !== Math.max(0, extra) || ds.some(function (id, i) { return !inHand(st, seat, id) || ds.indexOf(id) !== i; })) fail('discard', extra > 0 ? extra + '장을 골라 버려요.' : '버릴 필요가 없어요.');
    ds.forEach(function (id) { take(st, seat, id); st.discard.push(id); });
    emit(st, now, 'end', { seat: seat, discarded: ds.slice(), auto: !!auto });
    passTurn(st, now);
  }

  /* ---------- 시간 ---------- */
  function due(st) {
    if (st.phase === 'hero') return st.heroDeadline;
    if (st.phase !== 'play') return null;
    var p = st.pending;
    if (!p) return st.turn.deadline;
    return p.kind === 'defense' ? (p.w.startAt == null ? p.w.ackBy : p.w.closeAt) : p.deadline;
  }
  // 차례 시계: 창이 열려 있는 동안 멈춤
  function clock(st, now) {
    var t = st.turn;
    if (!t || st.phase !== 'play') return;
    if (st.pending && t.paused == null) t.paused = Math.max(0, t.deadline - now);
    else if (!st.pending && t.paused != null) { t.deadline = now + Math.max(t.paused, RULES.resumeMinMs); delete t.paused; }
  }
  function tick(st, now) {
    var changed = false;
    for (;;) {
      var at = due(st), p = st.pending;
      if (at == null || now < at) break;
      changed = true;
      if (st.phase === 'hero') [0, 1].forEach(function (s) { if (!st.heroes[s]) chooseHero(st, s, st.offers[s][0], at); });
      else if (!p) {
        var s = st.turn.seat, h = st.hands[s].slice().sort(function (a, b) { return card(a).value - card(b).value || a - b; });
        endTurn(st, s, h.slice(0, Math.max(0, h.length - handLimit(st, s))), at, true);
      } else if (p.kind === 'defense') { if (p.w.startAt == null) startWindow(st, at); else closeWindow(st, at); }
      else if (p.kind === 'pay') {
        var pick = [], all = assets(st, p.from).sort(function (a, b) { return card(a).value - card(b).value; });
        while (all.length && sum(pick) < p.amount) pick.push(all.pop());
        pay(st, p.from, pick, at);
      } else choose(st, p.by, p.cards[0], at);
      st.ver++;
      clock(st, at);
    }
    return changed;
  }

  /* ---------- 명령 { t: hero|play|arrange|skill|power|ack|respond|choose|pay|end|resign } ---------- */
  function apply(st, seat, cmd, now) {
    tick(st, now);
    if (seat !== 0 && seat !== 1) fail('forbidden', '이 경기의 참가자가 아니에요.');
    if (!cmd || typeof cmd.t !== 'string') fail('bad_request', '명령이 비어 있어요.');
    if (st.phase === 'over') fail('over', '이미 끝난 경기예요.');
    if (cmd.t === 'resign') {
      st.phase = 'over'; st.winner = 1 - seat; st.reason = 'resign'; st.pending = null; st.ver++;
      emit(st, now, 'win', { seat: 1 - seat, reason: 'resign' });
      return;
    }
    if (st.phase === 'hero') { if (cmd.t !== 'hero') fail('bad_phase', '인물을 먼저 골라요.'); return chooseHero(st, seat, cmd.hero, now); }
    var p = st.pending;
    if (cmd.t === 'respond') { respond(st, seat, cmd, now); clock(st, now); return; }
    if (cmd.t === 'ack') {
      if (p && p.kind === 'defense' && p.w.by === seat && p.w.startAt == null) { startWindow(st, now); st.ver++; }
      return;
    }
    if (cmd.t === 'choose') choose(st, seat, cmd.x, now);
    else if (cmd.t === 'pay') {
      if (!p || p.kind !== 'pay' || p.from !== seat) fail('bad_phase', '지금 낼 금액이 없어요.');
      pay(st, seat, cmd.cards, now);
    } else {
      if (p) fail('wait', '진행 중인 일이 끝날 때까지 기다려요.');
      if (st.turn.seat !== seat) fail('not_turn', '상대 차례예요.');
      st.turn.sprung = false;
      if (cmd.t === 'play') {
        var used = st.turn.plays;
        play(st, seat, cmd, now);
        if (used < RULES.darkAfter && st.turn.plays >= RULES.darkAfter && spring(st, 1 - seat, 'dark', now)) st.turn.dark = true;
      } else if (cmd.t === 'arrange') arrange(st, seat, cmd, now);
      else if (cmd.t === 'skill') skill(st, seat, cmd, now);
      else if (cmd.t === 'power') power(st, seat, cmd, now);
      else if (cmd.t === 'end') endTurn(st, seat, cmd.discard, now);
      else fail('bad_request', '알 수 없는 명령이에요.');
    }
    st.ver++;
    clock(st, now);
  }

  /* ---------- 보이는 것: 상대 손패 · 덱 순서 · 신문 더미 · 마감 전 응답 · 엿본 카드는 가림 ---------- */
  function view(st, seat, now) {
    var p = st.pending, pending = null;
    if (p) {
      pending = JSON.parse(JSON.stringify(p));
      if (p.kind === 'peek' && p.by !== seat) delete pending.cards;
      if (p.kind === 'pay' && p.from === seat) pending.assets = assets(st, seat);
      if (p.kind === 'defense') {
        pending.win = p.id + ':' + p.n;
        if (p.w.by !== seat) delete pending.w.resp;
      }
    }
    return {
      id: st.id, me: seat, now: now, ver: st.ver, pv: st.pv[seat], seq: st.seq, phase: st.phase, winner: st.winner, reason: st.reason, due: due(st),
      players: st.players.map(function (x) { return { name: x.name }; }),
      heroes: st.phase === 'hero' ? [0, 1].map(function (s) { return s === seat ? st.heroes[s] : null; }) : st.heroes.slice(),
      offer: st.phase === 'hero' ? st.offers[seat].slice() : null, heroUsed: st.heroUsed.slice(),
      hand: st.hands[seat].slice(), handCount: [st.hands[0].length, st.hands[1].length], deckCount: st.deck.length,
      discardTop: st.discard.length ? st.discard[st.discard.length - 1] : null,
      cash: st.cash.slice(), traps: [0, 1].map(function (s) { return s === seat ? st.traps[s].slice() : null; }), trapCount: [st.traps[0].length, st.traps[1].length],
      field: [0, 1].map(function (s) { return st.field[s].map(function (g) { return { id: g.id, color: g.color, cards: g.cards.slice(), house: g.house, hotel: g.hotel, complete: complete(g), rent: rentOf(st, s, g) }; }); }),
      sets: [fullColors(st, 0), fullColors(st, 1)],
      news: st.news, nextNews: st.nextNews, last: st.last,
      turn: st.turn ? Object.assign({}, st.turn, { max: playsMax(st), left: playsMax(st) - st.turn.plays }) : null,
      pending: pending,
      log: st.log.slice(-RULES.viewLog).map(function (e) {
        var o = Object.assign({}, e); delete o.priv;
        if (e.priv && e.priv.seat === seat) o.mine = e.priv;
        return o;
      }),
    };
  }
  // 카드가 없어지거나 두 장이 되지 않았는지(시험 · 저장 전 확인)
  function census(st) {
    var all = [].concat(st.deck, st.discard, st.hands[0], st.hands[1], st.traps[0], st.traps[1]);
    st.field[0].concat(st.field[1]).forEach(function (g) {
      all = all.concat(g.cards);
      [g.house, g.hotel].forEach(function (b) { if (b != null && b !== FREE_HOTEL) all.push(b); });
    });
    return { ok: all.length === CARDS.length && new Set(all).size === all.length, n: all.length };
  }

  return { RULES: RULES, COLORS: COLORS, COLOR_KEYS: COLOR_KEYS, CARDS: CARDS, NEWS: NEWS, TRAPS: TRAPS, HEROES: HEROES, create: create, apply: apply, tick: tick, due: due, view: view, census: census,
    colorsOf: colorsOf, isRainbow: isRainbow, size: size, complete: complete, has: has, rentOf: rentOf, isFree: isFree, banned: banned, handLimit: handLimit };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Capital2Core;
