/**
 * MÉMOIRE CAPITAL — 규칙 엔진 · 방(초대 · 수락 · 명령) (Part 1, 2026-12-19)
 * ---------------------------------------------------------
 * 이 파일 하나가 「서버 판정」의 원본입니다.
 *  - 운영: apps-script/Code.gs 안에 이 파일이 그대로 복사되어 서버에서만 판정합니다.
 *    (복사는 `node scripts/sync-capital.mjs`, scripts/check.sh 가 두 곳이 같은지 확인)
 *  - 미리보기 · 서버 미지원: assets/js/capital-net.js 의 에뮬레이터가 같은 함수를 부릅니다.
 *  - 시험: scripts/test-capital.js (가짜 시계)
 * 상태(state)에는 덱 순서 · 두 사람 손패 · 난수 씨앗이 모두 있으므로 밖으로는 view() 결과만 내보냅니다.
 * 시간은 모두 호출하는 쪽이 넘기는 now(밀리초, 서버 시계) — 엔진 안에서 Date.now() 를 쓰지 않습니다.
 * 아직 정해지지 않은 규칙(미정 예외)은 아래 RULES 에만 두고 docs/CAPITAL_RULES.md 에 적었습니다.
 */
var CapitalCore = (function () {
  'use strict';

  /* ---------- 설정 (임시 · 미정 값은 여기서만 바꿈) ---------- */
  var RULES = {
    handStart: 5,             // 처음 나눠 주는 장수
    drawPerTurn: 2,           // 턴 시작에 뽑는 장수
    drawEmptyHand: 5,         // 손이 비었으면 뽑는 장수
    playsPerTurn: 3,          // 한 턴에 쓸 수 있는 장수 (0~3)
    handLimit: 7,             // 턴 끝 손패 한도 — 넘으면 골라서 버림
    setsToWin: 3,             // 다른 색 완성 세트 수
    defenseMs: 5000,          // 대인 공격 · 재방어 창 (서버 시계, 조기 응답과 무관하게 같음)
    firstValues: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    firstShown: 5,            // 선공 카드 중 뒷면으로 보여 줄 장수 (서로 다른 금액)
    houseBonus: 3,
    hotelBonus: 4,
    maxDoubles: 2,            // 임대료 2배 겹쳐 쓰기 최대 장수
    // ---- 미정 예외 (임시 적용) ----
    bankFirst: true,          // 지불: 은행 카드를 모두 내야 필드 자산을 낼 수 있음 (사용자 「은행 우선 임시」)
    rainbowPayable: false,    // 전색 와일드는 지불 자산이 아님 (가치 0)
    rainbowAloneCompletes: false, // 전색 와일드만 모인 묶음은 세트로 치지 않음 (임시)
    brokenSetBuildings: 'bank',   // 세트가 깨지면 그 위 건물은 주인의 은행으로 (임시)
    receivedBuildings: 'bank',    // 지불 · 인수로 받은 건물: 지불로 받으면 받는 사람 은행 (인수는 세트째)
    counterCountsAsPlay: false,   // 재방어(내 턴에 쓰는 거래거부)는 3장에 세지 않음 (임시)
    payTimeoutMs: 0,          // 지불 고르기 시간 제한 (0 = 없음, 임시)
    winCheckBoth: true,       // 맞교환으로 상대가 3세트가 되면 상대도 이김 (공격자 먼저 확인)
    logKeep: 80,              // 상태에 남기는 연출 이벤트 수
  };

  /* ---------- 카드 (106장) ---------- */
  // 도시 = 색 A~J: 가치 · 보유 장수별 임대료(마지막 칸 = 완성, 그 장수만큼 발행)
  var COLORS = {
    A: { name: '리스본', value: 1, rent: [1, 2] },
    B: { name: '방콕', value: 1, rent: [1, 2, 3] },
    C: { name: '바르셀로나', value: 2, rent: [1, 2, 4] },
    D: { name: '로마', value: 2, rent: [1, 3, 5] },
    E: { name: '도쿄', value: 3, rent: [2, 3, 6] },
    F: { name: '파리', value: 3, rent: [2, 4, 6] },
    G: { name: '서울', value: 4, rent: [2, 4, 7] },
    H: { name: '뉴욕', value: 4, rent: [3, 8] },
    I: { name: '공항', value: 2, rent: [1, 2, 3, 4], noBuild: true },
    J: { name: '인프라', value: 2, rent: [1, 2], noBuild: true },
  };
  var COLOR_KEYS = 'ABCDEFGHIJ'.split('');
  var WILDS = [['GH', 4, 1], ['AB', 1, 1], ['CD', 2, 2], ['GI', 4, 1], ['BI', 4, 1], ['IJ', 2, 1], ['EF', 3, 2], ['*', 0, 2]];
  var RENTS = [['GH', 1, 2], ['AB', 1, 2], ['CD', 1, 2], ['IJ', 1, 2], ['EF', 1, 2], ['*', 3, 3]];
  var CASH = [[1, 6], [2, 5], [3, 3], [4, 3], [5, 2], [10, 1]];
  // 액션: 종류 · 이름 · 장수 · 은행 가치
  var ACTIONS = [
    ['buyout', '매수', 2, 5],       // 완성 세트(건물 포함) 인수
    ['steal', '강탈', 3, 3],        // 미완성 세트의 1장 강탈
    ['swap', '맞교환', 3, 3],       // 미완성 세트끼리 1장 맞교환
    ['no', '거래거부', 3, 4],       // 방어 · 재방어
    ['debt', '5M 청구', 3, 3],
    ['bday', '2M 청구', 3, 2],
    ['draw2', '추가 2장 뽑기', 10, 1],
    ['double', '임대료 2배', 2, 1],
    ['house', '주택', 3, 3],
    ['hotel', '호텔', 2, 4],        // 106장 기준 임시값
  ];
  var ATTACKS = { rent: 1, debt: 1, bday: 1, steal: 1, swap: 1, buyout: 1 };

  var CARDS = (function () {
    var out = [];
    var add = function (c) { c.id = out.length; out.push(c); };
    COLOR_KEYS.forEach(function (k) {
      for (var i = 0; i < COLORS[k].rent.length; i++) add({ kind: 'prop', color: k, value: COLORS[k].value, name: COLORS[k].name });
    });
    WILDS.forEach(function (w) {
      for (var i = 0; i < w[2]; i++) add({ kind: 'wild', colors: w[0], value: w[1], name: w[0] === '*' ? '전색 와일드' : '와일드 ' + w[0] });
    });
    RENTS.forEach(function (r) {
      for (var i = 0; i < r[2]; i++) add({ kind: 'rent', colors: r[0], value: r[1], name: r[0] === '*' ? '전색 렌트' : '렌트 ' + r[0] });
    });
    CASH.forEach(function (c) {
      for (var i = 0; i < c[1]; i++) add({ kind: 'cash', value: c[0], name: c[0] + 'M' });
    });
    ACTIONS.forEach(function (a) {
      for (var i = 0; i < a[2]; i++) add({ kind: 'action', act: a[0], value: a[3], name: a[1], amount: a[0] === 'debt' ? 5 : a[0] === 'bday' ? 2 : 0 });
    });
    return out;
  })();
  var card = function (id) { return CARDS[id]; };
  var wildFits = function (c, color) { return c.colors === '*' || c.colors.indexOf(color) >= 0; };
  var setSize = function (color) { return COLORS[color].rent.length; };

  /* ---------- 오류 ---------- */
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
    for (var i = xs.length - 1; i > 0; i--) {
      var j = Math.floor(rnd(st) * (i + 1)), t = xs[i];
      xs[i] = xs[j]; xs[j] = t;
    }
    return xs;
  }

  /* ---------- 연출 이벤트 (화면 연출과 분리: 상태 변화와 함께 쌓이고, view 에서 사람마다 가려서 나감) ---------- */
  function emit(st, now, type, data, priv) {
    var e = { seq: ++st.seq, t: now, type: type };
    for (var k in data) e[k] = data[k];
    if (priv) e.priv = priv;          // { seat, ...내용 } — 그 사람에게만
    st.log.push(e);
    if (st.log.length > RULES.logKeep) st.log.splice(0, st.log.length - RULES.logKeep);
  }
  function bump(st) { st.ver++; }

  /* ---------- 새 경기 ---------- */
  function create(players, seed, now) {
    var st = {
      v: 1, phase: 'first', ver: 1, pv: [0, 0], seq: 0, rng: seed >>> 0, gid: 0, startedAt: now,
      players: players.map(function (p) { return { email: p.email, name: p.name || p.email }; }),
      first: null, deck: [], discard: [], hands: [[], []], bank: [[], []], field: [[], []],
      turn: null, pending: null, winner: null, log: [],
    };
    var vals = shuffle(st, RULES.firstValues.slice()).slice(0, RULES.firstShown);
    st.first = { values: vals, picks: [null, null], firstSeat: null };
    st.deck = shuffle(st, CARDS.map(function (c) { return c.id; }));
    emit(st, now, 'firstOpen', { shown: RULES.firstShown });
    return st;
  }

  /* ---------- 뽑기 · 버린 덱 재셔플 ---------- */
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
  function startTurn(st, seat, now) {
    st.turn = { seat: seat, plays: 0, n: (st.turn ? st.turn.n : 0) + 1 };
    emit(st, now, 'turn', { seat: seat, n: st.turn.n });
    draw(st, seat, st.hands[seat].length ? RULES.drawPerTurn : RULES.drawEmptyHand, now);
  }

  /* ---------- 필드 ---------- */
  function groupRent(g) {
    var r = COLORS[g.color].rent, n = Math.min(g.cards.length, r.length);
    if (!n) return 0;
    var base = r[n - 1];
    if (g.house != null) base += RULES.houseBonus;
    if (g.hotel != null) base += RULES.hotelBonus;
    return base;
  }
  function complete(g) {
    if (g.cards.length < setSize(g.color)) return false;
    if (!RULES.rainbowAloneCompletes && g.cards.every(function (id) { return card(id).kind === 'wild' && card(id).colors === '*'; })) return false;
    return true;
  }
  function findGroup(st, seat, gid) {
    var gs = st.field[seat];
    for (var i = 0; i < gs.length; i++) if (gs[i].id === gid) return gs[i];
    return null;
  }
  function groupOf(st, seat, cardId) {
    var gs = st.field[seat];
    for (var i = 0; i < gs.length; i++) if (gs[i].cards.indexOf(cardId) >= 0) return gs[i];
    return null;
  }
  // 색 묶음에 카드 놓기: gid 를 주면 그 묶음, 아니면 같은 색의 미완성 묶음 → 없으면 새 묶음
  function place(st, seat, cardId, color, gid) {
    var g = gid ? findGroup(st, seat, gid) : null;
    if (g && g.color !== color) fail('bad_move', '다른 색 묶음에는 놓을 수 없어요.');
    if (!g) g = st.field[seat].filter(function (x) { return x.color === color && x.cards.length < setSize(color); })[0];
    if (!g) { g = { id: 'g' + (++st.gid), color: color, cards: [], house: null, hotel: null }; st.field[seat].push(g); }
    g.cards.push(cardId);
    return g;
  }
  // 세트가 깨지거나 비면 정리: 건물은 주인 은행으로(RULES), 빈 묶음은 지움
  function tidy(st, seat, now) {
    st.field[seat] = st.field[seat].filter(function (g) {
      var moved = [];
      var ok = complete(g) && !COLORS[g.color].noBuild;
      if (g.hotel != null && (!ok || g.house == null)) { moved.push(g.hotel); g.hotel = null; }
      if (g.house != null && !ok) { moved.push(g.house); g.house = null; }
      if (moved.length) {
        if (RULES.brokenSetBuildings === 'bank') st.bank[seat] = st.bank[seat].concat(moved);
        else st.discard = st.discard.concat(moved);
        emit(st, now, 'buildingsMoved', { seat: seat, cards: moved, to: RULES.brokenSetBuildings });
      }
      return g.cards.length > 0;
    });
  }
  function fullColors(st, seat) {
    var set = {};
    st.field[seat].forEach(function (g) { if (complete(g)) set[g.color] = 1; });
    return Object.keys(set);
  }
  function checkWin(st, order, now) {
    for (var i = 0; i < order.length; i++) {
      if (fullColors(st, order[i]).length >= RULES.setsToWin) {
        st.phase = 'over'; st.winner = order[i]; st.pending = null;
        emit(st, now, 'win', { seat: order[i], colors: fullColors(st, order[i]) });
        return true;
      }
    }
    return false;
  }

  /* ---------- 지불 자산 ---------- */
  // 은행 카드 · 필드 카드(전색 와일드 제외) · 건물
  function assets(st, seat) {
    var bank = st.bank[seat].slice(), field = [];
    st.field[seat].forEach(function (g) {
      g.cards.forEach(function (id) {
        var c = card(id);
        if (c.kind === 'wild' && c.colors === '*' && !RULES.rainbowPayable) return;
        field.push(id);
      });
      if (g.house != null) field.push(g.house);
      if (g.hotel != null) field.push(g.hotel);
    });
    return { bank: bank, field: field };
  }
  function sum(ids) { return ids.reduce(function (s, id) { return s + card(id).value; }, 0); }
  function checkPayment(st, seat, amount, ids) {
    if (!Array.isArray(ids)) fail('bad_move', '낼 카드를 골라 주세요.');
    var a = assets(st, seat), all = a.bank.concat(a.field), seen = {};
    ids.forEach(function (id) {
      if (seen[id]) fail('bad_move', '같은 카드를 두 번 골랐어요.');
      seen[id] = 1;
      if (all.indexOf(id) < 0) fail('bad_move', '낼 수 없는 카드가 있어요.');
    });
    var usesField = ids.some(function (id) { return a.field.indexOf(id) >= 0; });
    if (RULES.bankFirst && usesField && a.bank.some(function (id) { return !seen[id]; })) fail('bank_first', '은행 카드를 먼저 모두 내야 필드 자산을 낼 수 있어요.');
    var total = sum(ids), everything = all.length === ids.length;
    if (total < amount && !everything) fail('short', '금액이 모자라요. 잔돈은 없어요(' + total + 'M / ' + amount + 'M).');
    return total;
  }
  // 받는 쪽으로 옮기기: 은행 카드 → 은행, 필드 카드 → 같은 색 묶음, 건물 → 받는 사람 은행
  function transfer(st, from, to, ids, now) {
    var a = assets(st, from);
    ids.forEach(function (id) {
      var bi = st.bank[from].indexOf(id);
      if (bi >= 0) { st.bank[from].splice(bi, 1); st.bank[to].push(id); return; }
      var gs = st.field[from];
      for (var i = 0; i < gs.length; i++) {
        var g = gs[i], ci = g.cards.indexOf(id);
        if (ci >= 0) { g.cards.splice(ci, 1); place(st, to, id, g.color); return; }
        if (g.house === id) { g.house = null; st.bank[to].push(id); return; }
        if (g.hotel === id) { g.hotel = null; st.bank[to].push(id); return; }
      }
    });
    void a;
    tidy(st, from, now);
  }

  /* ---------- 손패에서 꺼내기 ---------- */
  function takeFromHand(st, seat, id) {
    var h = st.hands[seat], i = h.indexOf(id);
    if (i < 0) fail('bad_move', '손에 없는 카드예요.');
    h.splice(i, 1);
  }
  function inHand(st, seat, id) { return st.hands[seat].indexOf(id) >= 0; }

  /* ---------- 공격 · 방어 창 ---------- */
  function openWindow(st, by, openedAt, now) {
    var w = { by: by, openedAt: openedAt, deadline: openedAt + RULES.defenseMs, resp: null };
    st.pending.chain.push(w);
    emit(st, now, 'defenseOpen', { by: by, idx: st.pending.chain.length, openedAt: w.openedAt, deadline: w.deadline });
  }
  // 창 마감 처리: 마감 시각이 지난 창을 차례로 정리 (요청이 늦게 와도 결과는 같음)
  function tick(st, now) {
    var changed = false;
    while (st.phase === 'play' && st.pending && st.pending.kind === 'defense') {
      var p = st.pending, w = p.chain[p.chain.length - 1];
      if (now < w.deadline) break;
      changed = true;
      if (w.resp && w.resp.no != null && inHand(st, w.by, w.resp.no)) {
        takeFromHand(st, w.by, w.resp.no);
        st.discard.push(w.resp.no);
        p.nos++;
        emit(st, w.deadline, 'defenseResult', { by: w.by, idx: p.chain.length, answer: 'no', card: w.resp.no });
        openWindow(st, w.by === p.attacker ? p.target : p.attacker, w.deadline, w.deadline);
      } else {
        emit(st, w.deadline, 'defenseResult', { by: w.by, idx: p.chain.length, answer: 'accept', auto: !w.resp });
        finalize(st, w.deadline);
      }
      bump(st);
    }
    if (st.phase === 'play' && st.pending && st.pending.kind === 'pay' && RULES.payTimeoutMs > 0 && now >= st.pending.deadline) {
      autoPay(st, now); bump(st); changed = true;
    }
    return changed;
  }
  function finalize(st, now) {
    var p = st.pending, a = p.action, att = p.attacker, tg = p.target;
    st.pending = null;
    if (p.nos % 2 === 1) { emit(st, now, 'cancelled', { seat: att, act: a.type }); return; }
    if (a.type === 'rent' || a.type === 'debt' || a.type === 'bday') {
      var as = assets(st, tg);
      if (!as.bank.length && !as.field.length) { emit(st, now, 'nothingToPay', { seat: tg, amount: a.amount }); return; }
      st.pending = { kind: 'pay', id: p.id, from: tg, to: att, amount: a.amount, reason: a.type, openedAt: now, deadline: RULES.payTimeoutMs ? now + RULES.payTimeoutMs : 0 };
      emit(st, now, 'payAsk', { from: tg, to: att, amount: a.amount, reason: a.type });
      return;
    }
    if (a.type === 'steal') {
      var g = groupOf(st, tg, a.take);
      g.cards.splice(g.cards.indexOf(a.take), 1);
      place(st, att, a.take, g.color);
      tidy(st, tg, now);
      emit(st, now, 'steal', { seat: att, from: tg, card: a.take });
    } else if (a.type === 'swap') {
      var g1 = groupOf(st, att, a.give), g2 = groupOf(st, tg, a.take), c1 = g1.color, c2 = g2.color;
      g1.cards.splice(g1.cards.indexOf(a.give), 1);
      g2.cards.splice(g2.cards.indexOf(a.take), 1);
      place(st, tg, a.give, c1);
      place(st, att, a.take, c2);
      tidy(st, att, now); tidy(st, tg, now);
      emit(st, now, 'swap', { seat: att, from: tg, give: a.give, take: a.take });
    } else if (a.type === 'buyout') {
      var gb = findGroup(st, tg, a.group);
      st.field[tg].splice(st.field[tg].indexOf(gb), 1);
      st.field[att].push(gb);
      emit(st, now, 'buyout', { seat: att, from: tg, group: gb.id, color: gb.color, cards: gb.cards.slice(), house: gb.house, hotel: gb.hotel });
    }
    checkWin(st, RULES.winCheckBoth ? [att, tg] : [att], now);
  }
  function autoPay(st, now) {
    // 시간 제한이 켜졌을 때만: 은행 큰 카드부터 → 필드 순서로 금액이 찰 때까지
    var p = st.pending, a = assets(st, p.from), pick = [], tot = 0;
    var bank = a.bank.slice().sort(function (x, y) { return card(y).value - card(x).value; });
    bank.concat(a.field).forEach(function (id) { if (tot < p.amount) { pick.push(id); tot += card(id).value; } });
    doPay(st, p.from, pick, now);
  }
  function doPay(st, seat, ids, now) {
    var p = st.pending;
    var total = checkPayment(st, seat, p.amount, ids);
    st.pending = null;
    transfer(st, p.from, p.to, ids, now);
    emit(st, now, 'pay', { from: p.from, to: p.to, cards: ids.slice(), total: total, amount: p.amount });
    checkWin(st, [p.to, p.from], now);
  }

  /* ---------- 명령 ---------- */
  // cmd: { t: 'pick'|'play'|'arrange'|'respond'|'pay'|'end'|'resign', ... }
  function apply(st, seat, cmd, now) {
    tick(st, now);
    if (seat !== 0 && seat !== 1) fail('forbidden', '이 경기의 참가자가 아니에요.');
    if (!cmd || typeof cmd.t !== 'string') fail('bad_request', '명령이 비어 있어요.');
    if (st.phase === 'over') fail('over', '이미 끝난 경기예요.');
    if (cmd.t === 'resign') {
      st.phase = 'over'; st.winner = 1 - seat; st.pending = null;
      emit(st, now, 'resign', { seat: seat });
      emit(st, now, 'win', { seat: 1 - seat, colors: fullColors(st, 1 - seat), byResign: true });
      bump(st); return;
    }
    if (st.phase === 'first') { if (cmd.t !== 'pick') fail('bad_phase', '선공을 먼저 정해요.'); return pick(st, seat, cmd, now); }
    if (cmd.t === 'respond') return respond(st, seat, cmd, now);
    if (cmd.t === 'pay') {
      if (!st.pending || st.pending.kind !== 'pay' || st.pending.from !== seat) fail('bad_phase', '지금 낼 금액이 없어요.');
      doPay(st, seat, cmd.cards, now); bump(st); return;
    }
    if (st.pending) fail('wait', st.pending.kind === 'pay' ? '지불이 끝날 때까지 기다려요.' : '방어 시간이 끝날 때까지 기다려요.');
    if (!st.turn || st.turn.seat !== seat) fail('not_turn', '상대 차례예요.');
    if (cmd.t === 'play') { play(st, seat, cmd, now); bump(st); return; }
    if (cmd.t === 'arrange') { arrange(st, seat, cmd, now); bump(st); return; }
    if (cmd.t === 'end') { endTurn(st, seat, cmd, now); bump(st); return; }
    fail('bad_request', '알 수 없는 명령이에요.');
  }

  function pick(st, seat, cmd, now) {
    var f = st.first, slot = cmd.slot;
    if (!(slot >= 0 && slot < f.values.length) || slot !== Math.floor(slot)) fail('bad_move', '카드를 다시 골라 주세요.');
    if (f.picks[seat] != null) fail('already', '이미 골랐어요.');
    if (f.picks[1 - seat] === slot) fail('taken', '상대가 먼저 고른 카드예요. 다른 카드를 골라 주세요.');
    f.picks[seat] = slot;
    emit(st, now, 'firstPick', { seat: seat, slot: slot });
    if (f.picks[0] != null && f.picks[1] != null) {
      var v0 = f.values[f.picks[0]], v1 = f.values[f.picks[1]];
      f.firstSeat = v0 > v1 ? 0 : 1;
      emit(st, now, 'firstReveal', { values: f.values.slice(), picks: f.picks.slice(), first: f.firstSeat });
      st.phase = 'play';
      for (var i = 0; i < RULES.handStart; i++) { draw(st, f.firstSeat, 1, now); draw(st, 1 - f.firstSeat, 1, now); }
      startTurn(st, f.firstSeat, now);
    }
    bump(st);
  }

  function usePlays(st, n) {
    if (st.turn.plays + n > RULES.playsPerTurn) fail('no_plays', '이번 턴에는 ' + RULES.playsPerTurn + '장까지만 쓸 수 있어요.');
    st.turn.plays += n;
  }

  function play(st, seat, cmd, now) {
    var id = cmd.card, c = card(id), opp = 1 - seat;
    if (!c || !inHand(st, seat, id)) fail('bad_move', '손에 없는 카드예요.');
    var as = cmd.as;
    if (as === 'bank') {
      if (c.kind === 'prop' || c.kind === 'wild') fail('bad_move', '부동산은 은행에 넣을 수 없어요.');
      usePlays(st, 1); takeFromHand(st, seat, id); st.bank[seat].push(id);
      emit(st, now, 'bank', { seat: seat, card: id });   // 액션 · 렌트는 효과 없이 금액만
      return;
    }
    if (as === 'prop') {
      var color = c.kind === 'prop' ? c.color : cmd.color;
      if (c.kind !== 'prop' && c.kind !== 'wild') fail('bad_move', '부동산 카드가 아니에요.');
      if (!COLORS[color] || (c.kind === 'wild' && !wildFits(c, color))) fail('bad_move', '그 색으로 놓을 수 없어요.');
      usePlays(st, 1); takeFromHand(st, seat, id);
      var g = place(st, seat, id, color, cmd.group);
      emit(st, now, 'prop', { seat: seat, card: id, color: color, group: g.id });
      checkWin(st, [seat], now);
      return;
    }
    if (as !== 'action') fail('bad_move', '카드를 쓰는 방법을 골라 주세요.');
    if (c.kind === 'rent') return playRent(st, seat, cmd, now);
    if (c.kind !== 'action') fail('bad_move', '액션 카드가 아니에요.');
    var act = c.act;
    if (act === 'no') fail('bad_move', '거래거부는 상대 공격을 막을 때만 써요.');
    if (act === 'double') fail('bad_move', '임대료 2배는 렌트와 함께 써요.');
    if (act === 'draw2') {
      usePlays(st, 1); takeFromHand(st, seat, id); st.discard.push(id);
      emit(st, now, 'action', { seat: seat, card: id, act: act });
      draw(st, seat, 2, now);
      return;
    }
    if (act === 'house' || act === 'hotel') {
      var g2 = findGroup(st, seat, cmd.group);
      if (!g2 || !complete(g2)) fail('bad_move', '완성된 세트에만 지을 수 있어요.');
      if (COLORS[g2.color].noBuild) fail('bad_move', COLORS[g2.color].name + '에는 건물을 지을 수 없어요.');
      if (act === 'house' && g2.house != null) fail('bad_move', '주택이 이미 있어요.');
      if (act === 'hotel' && (g2.house == null || g2.hotel != null)) fail('bad_move', g2.hotel != null ? '호텔이 이미 있어요.' : '주택을 먼저 지어요.');
      usePlays(st, 1); takeFromHand(st, seat, id);
      g2[act] = id;
      emit(st, now, 'build', { seat: seat, card: id, act: act, group: g2.id });
      return;
    }
    var action = { type: act, card: id };
    if (act === 'debt' || act === 'bday') action.amount = c.amount;
    else if (act === 'steal') {
      var tg = groupOf(st, opp, cmd.take);
      if (!tg || complete(tg)) fail('bad_move', '상대의 미완성 세트에서 한 장을 골라요.');
      action.take = cmd.take;
    } else if (act === 'swap') {
      var mine = groupOf(st, seat, cmd.give), theirs = groupOf(st, opp, cmd.take);
      if (!mine || complete(mine)) fail('bad_move', '내 미완성 세트에서 줄 카드를 골라요.');
      if (!theirs || complete(theirs)) fail('bad_move', '상대 미완성 세트에서 받을 카드를 골라요.');
      action.give = cmd.give; action.take = cmd.take;
    } else if (act === 'buyout') {
      var gb = findGroup(st, opp, cmd.group);
      if (!gb || !complete(gb)) fail('bad_move', '상대의 완성 세트를 골라요.');
      action.group = gb.id;
    } else fail('bad_move', '쓸 수 없는 카드예요.');
    usePlays(st, 1); takeFromHand(st, seat, id); st.discard.push(id);
    attack(st, seat, action, now);
  }

  function playRent(st, seat, cmd, now) {
    var id = cmd.card, c = card(id), color = cmd.color;
    if (!COLORS[color] || (c.colors !== '*' && c.colors.indexOf(color) < 0)) fail('bad_move', '이 렌트로 받을 수 없는 색이에요.');
    var gs = st.field[seat].filter(function (g) { return g.color === color; });
    if (!gs.length) fail('bad_move', '그 색 부동산이 없어요.');
    var g = cmd.group ? findGroup(st, seat, cmd.group) : null;
    if (cmd.group && (!g || g.color !== color)) fail('bad_move', '그 묶음으로는 받을 수 없어요.');
    if (!g) g = gs.slice().sort(function (x, y) { return groupRent(y) - groupRent(x); })[0];
    var doubles = Array.isArray(cmd.doubles) ? cmd.doubles : [];
    if (doubles.length > RULES.maxDoubles) fail('bad_move', '임대료 2배는 ' + RULES.maxDoubles + '장까지예요.');
    var seen = {};
    doubles.forEach(function (d) {
      if (seen[d] || d === id || !inHand(st, seat, d) || card(d).act !== 'double') fail('bad_move', '임대료 2배 카드를 다시 골라 주세요.');
      seen[d] = 1;
    });
    usePlays(st, 1 + doubles.length);
    takeFromHand(st, seat, id); st.discard.push(id);
    doubles.forEach(function (d) { takeFromHand(st, seat, d); st.discard.push(d); });
    var amount = groupRent(g) * Math.pow(2, doubles.length);
    attack(st, seat, { type: 'rent', card: id, color: color, group: g.id, doubles: doubles.slice(), amount: amount }, now);
  }

  function attack(st, seat, action, now) {
    st.pending = { kind: 'defense', id: 'a' + st.seq + '-' + now, attacker: seat, target: 1 - seat, action: action, chain: [], nos: 0, handAtOpen: [st.hands[0].length, st.hands[1].length] };
    emit(st, now, 'attack', { seat: seat, target: 1 - seat, act: action.type, card: action.card, color: action.color, amount: action.amount, take: action.take, give: action.give, group: action.group, doubles: action.doubles });
    openWindow(st, 1 - seat, now, now);
  }

  // 방어 응답: 마감 전 · 한 번만, 결과 · 시각 · 손패 수는 마감까지 상대에게 안 보임(공개 ver 도 그대로)
  function respond(st, seat, cmd, now) {
    var p = st.pending;
    if (!p || p.kind !== 'defense') fail('late', '응답할 공격이 없어요.');
    var w = p.chain[p.chain.length - 1];
    if (cmd.win != null && cmd.win !== p.id + ':' + p.chain.length) fail('late', '이미 지난 방어 창이에요.');
    if (w.by !== seat) fail('not_turn', '지금은 상대가 응답할 차례예요.');
    if (now >= w.deadline) fail('late', '응답 시간이 지났어요.');
    if (w.resp) fail('already', '이미 응답했어요.');
    if (cmd.answer === 'no') {
      if (!inHand(st, seat, cmd.card) || card(cmd.card).act !== 'no') fail('bad_move', '거래거부 카드가 없어요.');
      w.resp = { no: cmd.card, at: now };
    } else if (cmd.answer === 'accept') w.resp = { accept: true, at: now };
    else fail('bad_move', '응답을 골라 주세요.');
    if (RULES.counterCountsAsPlay && seat === p.attacker && cmd.answer === 'no') { /* 임시 규칙: 세지 않음 */ }
    st.pv[seat]++;   // 응답한 사람의 화면만 바뀜
  }

  function arrange(st, seat, cmd, now) {
    var id = cmd.card, c = card(id);
    if (!c || c.kind !== 'wild') fail('bad_move', '와일드만 옮길 수 있어요.');
    var g = groupOf(st, seat, id);
    if (!g) fail('bad_move', '내 필드의 와일드가 아니에요.');
    if (!COLORS[cmd.color] || !wildFits(c, cmd.color)) fail('bad_move', '그 색으로 놓을 수 없어요.');
    g.cards.splice(g.cards.indexOf(id), 1);
    var ng = place(st, seat, id, cmd.color, cmd.group);
    tidy(st, seat, now);
    emit(st, now, 'arrange', { seat: seat, card: id, color: cmd.color, group: ng.id });
    checkWin(st, [seat], now);
  }

  function endTurn(st, seat, cmd, now) {
    var h = st.hands[seat], extra = h.length - RULES.handLimit, ds = Array.isArray(cmd.discard) ? cmd.discard : [];
    if (extra > 0) {
      if (ds.length !== extra) fail('discard', '손패가 ' + RULES.handLimit + '장이 되도록 ' + extra + '장을 골라 버려요.');
      var seen = {};
      ds.forEach(function (id) { if (seen[id] || !inHand(st, seat, id)) fail('discard', '버릴 카드를 다시 골라 주세요.'); seen[id] = 1; });
      ds.forEach(function (id) { takeFromHand(st, seat, id); st.discard.push(id); });
    } else if (ds.length) fail('discard', '버릴 필요가 없어요.');
    emit(st, now, 'end', { seat: seat, discarded: ds.slice() });
    startTurn(st, 1 - seat, now);
  }

  /* ---------- 보이는 것만 (사람마다) ---------- */
  function view(st, seat, now) {
    var f = st.first, p = st.pending, revealed = f.firstSeat != null;
    var out = {
      ver: st.ver, pv: st.pv[seat], me: seat, phase: st.phase, now: now, seq: st.seq,
      players: st.players.map(function (x) { return { name: x.name, email: x.email }; }),
      first: {
        shown: f.values.length,
        mine: f.picks[seat],
        other: f.picks[1 - seat],              // 고른 자리만(금액은 둘 다 고른 뒤)
        values: revealed ? f.values.slice() : null,
        firstSeat: revealed ? f.firstSeat : null,
      },
      hand: st.hands[seat].slice(),
      handCount: [st.hands[0].length, st.hands[1].length],
      deckCount: st.deck.length,
      discardCount: st.discard.length,
      discardTop: st.discard.length ? st.discard[st.discard.length - 1] : null,
      bank: [st.bank[0].slice(), st.bank[1].slice()],
      field: [0, 1].map(function (s) {
        return st.field[s].map(function (g) { return { id: g.id, color: g.color, cards: g.cards.slice(), house: g.house, hotel: g.hotel, complete: complete(g), rent: groupRent(g) }; });
      }),
      sets: [fullColors(st, 0), fullColors(st, 1)],
      turn: st.turn ? { seat: st.turn.seat, plays: st.turn.plays, left: RULES.playsPerTurn - st.turn.plays, n: st.turn.n } : null,
      pending: null,
      winner: st.winner,
      log: st.log.map(function (e) {
        var o = {};
        for (var k in e) if (k !== 'priv') o[k] = e[k];
        if (e.priv && e.priv.seat === seat) o.mine = e.priv;
        return o;
      }),
    };
    if (p && p.kind === 'defense') {
      var w = p.chain[p.chain.length - 1];
      out.pending = {
        kind: 'defense', id: p.id, win: p.id + ':' + p.chain.length, attacker: p.attacker, target: p.target, action: p.action, nos: p.nos,
        window: { by: w.by, idx: p.chain.length, openedAt: w.openedAt, deadline: w.deadline },
      };
      if (w.by === seat && w.resp) out.pending.window.answer = w.resp.no != null ? 'no' : 'accept';
      if (w.by === seat && w.resp && w.resp.no != null) out.pending.window.card = w.resp.no;
    } else if (p && p.kind === 'pay') {
      out.pending = { kind: 'pay', id: p.id, from: p.from, to: p.to, amount: p.amount, reason: p.reason, deadline: p.deadline };
      if (p.from === seat) out.pending.assets = assets(st, seat);
    }
    return out;
  }

  /* ---------- 카드 보존 확인 (시험 · 서버 저장 전 안전장치) ---------- */
  function census(st) {
    var all = [].concat(st.deck, st.discard, st.hands[0], st.hands[1], st.bank[0], st.bank[1]);
    [0, 1].forEach(function (s) {
      st.field[s].forEach(function (g) { all = all.concat(g.cards); if (g.house != null) all.push(g.house); if (g.hotel != null) all.push(g.hotel); });
    });
    var seen = {};
    for (var i = 0; i < all.length; i++) { if (seen[all[i]]) return { ok: false, dup: all[i] }; seen[all[i]] = 1; }
    return { ok: all.length === CARDS.length, n: all.length };
  }

  /* =========================================================
   * 방: 준호 · 조안 둘만 — 초대 · 수락 · 재접속 · 명령 중복 방지 · 버전 충돌
   * doc = { room: null | Room, past: [요약] } — 서버가 통째로 저장(자동저장)
   * ========================================================= */
  var CID_KEEP = 40;

  function seatOf(room, email) {
    if (!room || !room.game) return -1;
    var ps = room.game.players;
    return ps[0].email === email ? 0 : ps[1].email === email ? 1 : -1;
  }
  function roomView(doc, user, now) {
    var r = doc.room, me = user.email;
    var base = { now: now, me: { email: me, name: user.name }, past: (doc.past || []).slice(-5) };
    if (!r || r.status === 'closed') return Object.assign(base, { room: null });
    if (r.host !== me && r.guest !== me) return Object.assign(base, { room: { status: 'busy' } });
    var v = { id: r.id, status: r.status, host: r.host, guest: r.guest, names: r.names, createdAt: r.createdAt, iAmHost: r.host === me };
    if (r.game) v.game = view(r.game, seatOf(r, me), now);
    return Object.assign(base, { room: v });
  }

  // req: { op, cid, ver, cmd, guest }, allowed: 허용된 두 이메일(서버 설정), seed: 서버가 만든 난수
  function handle(doc, user, req, now, allowed, seed) {
    if (!doc.past) doc.past = [];
    var email = String(user && user.email || '').toLowerCase();
    var ok = (allowed || []).map(function (x) { return String(x).toLowerCase(); });
    if (!email || ok.indexOf(email) < 0) fail('forbidden', '준호 · 조안만 참여할 수 있어요.');
    var me = { email: email, name: user.name || email };
    var r = doc.room, changed = false;
    if (r && r.game && r.status === 'active') {
      if (tick(r.game, now)) changed = true;
      if (r.game.phase === 'over') { finish(doc, now); changed = true; }
    }
    var op = req && req.op;
    if (op === 'state') return { changed: changed, view: roomView(doc, me, now) };

    // 같은 명령을 두 번 보내면(네트워크 재시도 · 두 번 누름) 다시 적용하지 않음
    if (req.cid) {
      if (typeof req.cid !== 'string' || req.cid.length > 64) fail('bad_request', '명령 번호가 올바르지 않아요.');
      var cids = (doc.cids = doc.cids || {})[email] || [];
      if (cids.indexOf(req.cid) >= 0) return { changed: changed, dup: true, view: roomView(doc, me, now) };
    }
    var done = function () {
      if (req.cid) { var xs = doc.cids[email] = (doc.cids[email] || []).concat(req.cid); if (xs.length > CID_KEEP) xs.splice(0, xs.length - CID_KEEP); }
      return { changed: true, view: roomView(doc, me, now) };
    };

    if (op === 'invite') {
      if (r && r.status !== 'closed' && r.status !== 'over') fail('busy', r.status === 'invited' ? '이미 보낸 초대가 있어요.' : '진행 중인 경기가 있어요.');
      var others = ok.filter(function (x) { return x !== email; });
      var guest = req.guest ? String(req.guest).toLowerCase() : (others.length === 1 ? others[0] : '');
      if (!guest || others.indexOf(guest) < 0) fail('bad_request', '초대할 사람을 찾지 못했어요.');
      if (r && r.status === 'over') archive(doc, now);
      doc.room = { id: 'r' + now.toString(36) + (seed >>> 0).toString(36), status: 'invited', host: email, guest: guest, names: {}, createdAt: now, game: null };
      doc.room.names[email] = me.name;
      return done();
    }
    if (!r || r.status === 'closed') fail('no_room', '열린 초대가 없어요.');
    if (r.host !== email && r.guest !== email) fail('forbidden', '이 경기의 참가자가 아니에요.');
    if (op === 'accept' || op === 'decline') {
      if (r.status !== 'invited') fail('bad_phase', '이미 처리된 초대예요.');
      if (r.guest !== email) fail('forbidden', '초대받은 사람만 수락할 수 있어요.');
      if (op === 'decline') { r.status = 'closed'; r.endedAt = now; r.result = 'declined'; archive(doc, now); return done(); }
      r.names[email] = me.name;
      r.status = 'active'; r.acceptedAt = now;
      r.game = create([{ email: r.host, name: r.names[r.host] }, { email: r.guest, name: me.name }], seed, now);
      return done();
    }
    if (op === 'cancel') {
      if (r.status !== 'invited' || r.host !== email) fail('bad_phase', '보낸 초대만 취소할 수 있어요.');
      r.status = 'closed'; r.result = 'cancelled'; r.endedAt = now; archive(doc, now); return done();
    }
    if (op === 'close') {
      if (r.status !== 'over') fail('bad_phase', '끝난 경기만 닫을 수 있어요.');
      archive(doc, now); return done();
    }
    if (op === 'cmd') {
      if (r.status !== 'active' || !r.game) fail('bad_phase', '진행 중인 경기가 없어요.');
      var t = req.cmd && req.cmd.t;
      // 버전 충돌: 화면이 본 판(ver)이 지금과 다르면 거절하고 최신 화면을 돌려줌
      // (선공 고르기는 자리 확인으로, 방어 응답은 창 번호로 따로 확인 — 동시에 눌러도 되게)
      if (t !== 'pick' && t !== 'respond' && t !== 'resign' && req.ver !== r.game.ver) {
        var e = new Error('화면이 최신이 아니라 다시 불러왔어요.'); e.code = 'conflict'; e.view = roomView(doc, me, now); throw e;
      }
      apply(r.game, seatOf(r, email), req.cmd, now);
      var cs = census(r.game);
      if (!cs.ok) fail('server_error', '카드 수가 맞지 않아 저장하지 않았어요.');
      if (r.game.phase === 'over') finish(doc, now);
      return done();
    }
    fail('bad_request', '알 수 없는 요청이에요.');
  }
  function finish(doc, now) {
    var r = doc.room;
    if (r.status !== 'active') return;
    r.status = 'over'; r.endedAt = now; r.result = 'win';
  }
  function archive(doc, now) {
    var r = doc.room;
    if (!r) return;
    var g = r.game;
    doc.past.push({ id: r.id, host: r.host, guest: r.guest, result: r.result || 'closed', winner: g && g.winner != null ? g.players[g.winner].email : null, at: r.endedAt || now, turns: g && g.turn ? g.turn.n : 0 });
    if (doc.past.length > 30) doc.past.splice(0, doc.past.length - 30);
    doc.room = null;
  }

  return {
    RULES: RULES, COLORS: COLORS, COLOR_KEYS: COLOR_KEYS, CARDS: CARDS, ACTIONS: ACTIONS, ATTACKS: ATTACKS,
    create: create, apply: apply, tick: tick, view: view, census: census, assets: assets,
    groupRent: groupRent, complete: complete, handle: handle, roomView: roomView,
  };
})();
if (typeof window !== 'undefined') { window.JJ = window.JJ || {}; window.JJ.capitalCore = CapitalCore; }
if (typeof module !== 'undefined' && module.exports) module.exports = CapitalCore;
