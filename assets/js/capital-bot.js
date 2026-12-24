/**
 * 캐피탈 딜 — 혼자 하기의 컴퓨터 상대 (사용자 2026-12-22 「게임의 관점에서 · 상업용으로 써도 손색없게」)
 * ---------------------------------------------------------
 * JJ.capitalBot.decide(view, level, rnd) → 엔진 명령 하나 { t, ... } 또는 null(내 할 일 없음)
 *  - view = CapitalCore.view(상태, 컴퓨터 자리): 사람과 똑같이 가려진 화면만 봄 — 상대 손패 · 덱 순서를 훔쳐보지 않음.
 *  - 규칙 판정은 엔진(capital-core.js)이 함. 여기는 「무엇을 낼지」만 고름.
 *  - 방법: 낼 수 있는 수마다 판 점수(세트 진행 · 임대료 · 돈)가 얼마나 좋아지는지 재고, 그 카드를 아껴 둘 값(HOLD)을 뺀 것이 가장 큰 수.
 *  - level(LEVELS): noise = 판단 흔들림, deny = 상대를 막는 데 두는 무게, block = 거래거부를 쓰는 기준(낮을수록 잘 막음), slip = 남은 행동을 두고 끝내는 버릇, hold = 카드를 아끼는 정도, pace = 뜸 들이는 시간.
 * 힌트(hint)도 같은 머리를 씀. 시험 · 균형 확인: node scripts/test-capital-bot.js [판 수]
 */
var CapitalBot = (function () {
  'use strict';
  var C = typeof CapitalCore !== 'undefined' ? CapitalCore : require('./capital-core.js');

  var LEVELS = {
    easy:   { name: '토끼',   tag: '쉬움',   art: 'rabbit',  noise: 12,  deny: 0,    block: 14,  slip: 0.4,  hold: 1,   pace: 1.15 },
    normal: { name: '너구리', tag: '보통',   art: 'raccoon', noise: 6,   deny: 0.3,  block: 7,   slip: 0.15, hold: 0.8, pace: 1 },
    hard:   { name: '부엉이', tag: '어려움', art: 'owl',     noise: 0,   deny: 0.9,  block: 3.5, slip: 0,    hold: 0.5, pace: 0.85 },
  };
  // 손에 아껴 둘 값: 이보다 좋아지지 않으면 쓰지 않음(은행에 넣기도 마찬가지)
  var HOLD = { no: 8, buyout: 8, steal: 4, swap: 3, demolish: 3, debt: 2.4, bday: 1.6, draw2: 1.5, 'double': 2.5, house: 3, hotel: 3.4, guard: 2.4, auction: 1 };

  var card = function (id) { return C.CARDS[id]; };
  var isRainbow = function (id) { var c = card(id); return c.kind === 'wild' && c.colors === '*'; };
  function size(v, color) { return C.rents(v, color).length; }
  function full(v, g) { return g.cards.length >= size(v, g.color) && !g.cards.every(isRainbow); }
  function rentOf(v, g) {
    var r = C.rents(v, g.color), n = Math.min(g.cards.length, r.length);
    return n ? r[n - 1] + (g.house != null ? C.RULES.houseBonus : 0) + (g.hotel != null ? C.RULES.hotelBonus : 0) : 0;
  }
  function copy(field) { return field.map(function (g) { return { id: g.id, color: g.color, cards: g.cards.slice(), house: g.house, hotel: g.hotel }; }); }

  /* ---------- 판 점수 ---------- */
  function money(v, cash) {
    var top = v.economy ? 10 : 12;   // 장기전은 과열기에 $10 을 넘으면 세금이라 그 위는 거의 값이 없음
    return Math.min(cash, 5) + Math.max(0, Math.min(cash, top) - 5) * 0.55 + Math.max(0, cash - top) * 0.15;
  }
  function board(v, field) {
    var need = C.modeOf(v).setsToWin, done = {}, s = 0;
    field.forEach(function (g) {
      if (!g.cards.length) return;
      var k = Math.min(1, g.cards.length / size(v, g.color)), ok = full(v, g);
      if (ok && !done[g.color]) { done[g.color] = 1; s += 18; }
      else s += 1.2 * Math.min(g.cards.length, size(v, g.color)) + 9 * k * k * (ok ? 0.5 : 1);
      s += rentOf(v, g) * 0.45;
    });
    var n = Object.keys(done).length;
    s += 5 * n * n;                    // 승리에 가까울수록 한 세트가 더 무거움
    if (n >= need) s += 1000;
    return s;
  }
  function put(v, field, id, color) {
    var c = card(id), g = field.filter(function (x) { return x.color === color && (x.cards.length < size(v, color) || (v.economy && !full(v, x) && c.kind === 'prop')); })[0];
    if (!g) { g = { id: null, color: color, cards: [], house: null, hotel: null }; field.push(g); }
    g.cards.push(id);
    return field;
  }
  function pull(field, id) {
    for (var i = 0; i < field.length; i++) { var at = field[i].cards.indexOf(id); if (at >= 0) { field[i].cards.splice(at, 1); return field[i].color; } }
    return null;
  }
  // 두 사람 판이 이렇게 바뀌면 내게 얼마나 좋은가
  function gain(v, lv, mine, theirs) {
    var me = v.me, a = mine ? board(v, mine) - board(v, v.field[me]) : 0;
    var b = theirs ? board(v, v.field[1 - me]) - board(v, theirs) : 0;
    return a + b * lv.deny;
  }
  function colorsOf(v, c) { return c.kind === 'prop' ? [c.color] : c.colors === '*' ? C.modeOf(v).colors : c.colors.split(''); }
  function canPut(v, seat, color, c) { return C.modeOf(v).colors.indexOf(color) >= 0 && C.roomFor(v, seat, color, c); }

  // 낼 돈 amount 를 seat 가 물면 얼마나 아픈가(돈 + 모자라면 부동산)
  function hurt(v, seat, amount) {
    var cash = C.balance(v, seat), pay = Math.min(cash, amount), s = money(v, cash) - money(v, cash - pay), short = amount - pay;
    if (short > 0 && v.field[seat].length && !C.firstShield(v, seat)) s += 3 + short * 1.6;
    return s;
  }
  function takeable(v, seat, amount) {
    var cash = C.balance(v, seat), props = C.firstShield(v, seat) ? 0 : v.field[seat].reduce(function (n, g) { return n + g.cards.reduce(function (m, id) { return m + card(id).value; }, 0); }, 0);
    return Math.min(amount, cash + props);
  }
  function hit(v, lv, amount) {
    var me = v.me, op = 1 - me, got = takeable(v, op, amount);
    if (!got) return -1;
    return money(v, C.balance(v, me) + got) - money(v, C.balance(v, me)) + hurt(v, op, amount) * (0.35 + lv.deny * 0.65);
  }

  /* ---------- 낼 수 있는 수 ---------- */
  function moves(v, lv) {
    var me = v.me, op = 1 - me, out = [], cash = C.balance(v, me), left = v.turn.left, last = v.economy && v.economy.remaining != null;
    var insured = v.guard && v.guard[op] && v.guard[op].length > 0;
    // 공격이 통할 어림: 상대 손이 비면 확실 · 보험이 있으면 이번 한 번은 막힘(값싼 공격으로 벗기는 값만)
    var p = insured ? 0.12 : v.handCount[op] === 0 ? 1 : 0.85;
    var add = function (score, cmd, why) { out.push({ s: score, cmd: cmd, why: why }); };
    var attack = function (g, hold, cmd, why) { if (g > 0) add(g * p + (insured ? 1.6 : 0) - hold * (insured ? 0.6 : 1), cmd, why); };
    var crowded = v.hand.length - left > C.modeOf(v).handLimit - 2 ? 0.45 : 1;   // 손이 넘치면 아끼지 않음

    v.hand.forEach(function (id) {
      var c = card(id), hold = (c.kind === 'action' ? HOLD[c.act] || 0 : c.kind === 'rent' ? 1.6 : 0) * crowded * lv.hold;
      if (c.act === 'no' && v.hand.filter(function (x) { return card(x).act === 'no'; }).length > 1) hold *= 0.5;
      var free = c.kind === 'prop' || c.kind === 'wild';
      if (free) {
        var ks = colorsOf(v, c).filter(function (k) { return canPut(v, me, k, c); });
        ks.forEach(function (k) {
          var s = gain(v, lv, put(v, copy(v.field[me]), id, k), null) + 1;
          // 와일드는 새 색을 혼자 여는 데 쓰지 않고 아껴 둠
          if (c.kind === 'wild' && !v.field[me].some(function (g) { return g.color === k; })) s -= c.colors === '*' ? 9 : 2.5;
          add(s, { t: 'play', card: id, as: 'prop', color: k }, 'prop');
        });
        if (ks.length) return;
      }
      add(money(v, cash + c.value) - money(v, cash) + 0.3 - hold, { t: 'play', card: id, as: 'bank' }, 'bank');
      if (c.kind === 'rent') {
        var dbl = v.hand.filter(function (x) { return card(x).act === 'double'; });
        colorsOf(v, c).forEach(function (k) {
          var r = Math.max.apply(null, [0].concat(v.field[me].filter(function (g) { return g.color === k; }).map(function (g) { return rentOf(v, g); })));
          if (!r) return;
          attack(hit(v, lv, r), hold, { t: 'play', card: id, as: 'action', color: k }, 'rent');
          if (dbl.length && left >= 2 && r >= 3 && !insured) attack(hit(v, lv, r * 2), hold + HOLD['double'] * crowded, { t: 'play', card: id, as: 'action', color: k, doubles: [dbl[0]] }, 'rent');
        });
      }
      if (c.kind !== 'action') return;
      var act = c.act, mineOpen = v.field[me].filter(function (g) { return !full(v, g); }), theirOpen = v.field[op].filter(function (g) { return !full(v, g); });
      if (act === 'draw2' && !last) add(5.5, { t: 'play', card: id, as: 'action' }, 'draw2');
      if (act === 'debt' || act === 'bday') attack(hit(v, lv, c.amount) + (act === 'bday' && v.birthdayDraw && !last ? 2 : 0), hold, { t: 'play', card: id, as: 'action' }, act);
      if (act === 'guard' && !(v.guard && v.guard[me].length)) add(1.2 + v.sets[me].length * 2.2 + (cash < 3 ? 0 : 0.6) - hold * 0.4, { t: 'play', card: id, as: 'action' }, 'guard');
      if (act === 'house' || act === 'hotel') v.field[me].forEach(function (g) {
        if (full(v, g) && !C.COLORS[g.color].noBuild && g[act] == null) add(3.6 + rentOf(v, g) * 0.15 - hold * 0.3, { t: 'play', card: id, as: 'action', group: g.id }, 'build');
      });
      if (C.firstShield(v, op)) theirOpen = [];   // 선공 첫 차례에는 상대 부동산을 못 건드림
      if (act === 'steal') theirOpen.forEach(function (g) { g.cards.forEach(function (x) {
        var th = copy(v.field[op]), k = pull(th, x), mi = canPut(v, me, k, card(x)) ? put(v, copy(v.field[me]), x, k) : null;
        attack(gain(v, lv, mi, th), hold, { t: 'play', card: id, as: 'action', take: x }, 'steal');
      }); });
      if (act === 'swap') mineOpen.forEach(function (a) { a.cards.forEach(function (give) { theirOpen.forEach(function (b) { b.cards.forEach(function (take) {
        var mi = copy(v.field[me]), th = copy(v.field[op]), k1 = pull(mi, give), k2 = pull(th, take);
        put(v, mi, take, k2); put(v, th, give, k1);
        attack(gain(v, lv, mi, th), hold, { t: 'play', card: id, as: 'action', give: give, take: take }, 'swap');
      }); }); }); });
      if (act === 'buyout') v.field[op].forEach(function (g) {
        if (!full(v, g)) return;
        var th = v.field[op].filter(function (x) { return x !== g; }), mi = copy(v.field[me]);
        if (!C.doneCity(v, me, g.color)) { mi = mi.filter(function (x) { return x.color !== g.color; }); if (mi.length < v.field[me].length || C.slotFree(v, me)) mi.push(g); }
        attack(gain(v, lv, mi, th) + 2, hold * 0.6, { t: 'play', card: id, as: 'action', group: g.id }, 'buyout');
      });
      if (act === 'demolish' && !C.firstShield(v, op)) v.field[op].forEach(function (g) {
        if (g.house != null || g.hotel != null) attack(2 + lv.deny * 3, hold, { t: 'play', card: id, as: 'action', group: g.id }, 'demolish');
        if (full(v, g)) return;
        g.cards.forEach(function (x) { var th = copy(v.field[op]); pull(th, x); attack(gain(v, lv, null, th), hold, { t: 'play', card: id, as: 'action', take: x }, 'demolish'); });
      });
    });
    // 장기전 7종 제한: 손에 놓을 곳 없는 부동산이 있으면 가장 값 없는 도시를 파괴해 자리를 냄
    if (v.mode === 'long' && !C.slotFree(v, me) && v.hand.some(function (id) { var c = card(id); return c.kind === 'prop' && !C.doneCity(v, me, c.color) && !C.placeable(v, me, c); })) v.field[me].forEach(function (g) {
      if (full(v, g) || g.cards.length > 1) return;
      var rest = v.field[me].filter(function (x) { return x !== g; });
      add(board(v, rest) - board(v, v.field[me]) + 2, { t: 'raze', group: g.id }, 'raze');
    });
    return out;
  }
  // 판의 와일드 색 바꾸기(행동을 쓰지 않음) — 판 점수가 분명히 오를 때만(같은 자리를 오가지 않음)
  function turnWild(v) {
    var me = v.me, now = board(v, v.field[me]), best = null;
    v.field[me].forEach(function (g) { g.cards.forEach(function (id) {
      var c = card(id);
      if (c.kind !== 'wild') return;
      colorsOf(v, c).forEach(function (k) {
        if (k === g.color || !canPut(v, me, k, c) || !v.field[me].some(function (x) { return x.color === k; })) return;
        var f = copy(v.field[me]); pull(f, id); put(v, f, id, k);
        var s = board(v, f) - now;
        if (s > 1.5 && (!best || s > best.s)) best = { s: s, cmd: { t: 'arrange', card: id, color: k }, why: 'arrange' };
      });
    }); });
    return best;
  }

  /* ---------- 카드 한 장의 값(버리기 · 고르기) ---------- */
  function worth(v, lv, id) {
    var c = card(id);
    if (c.kind === 'cash') return c.value * 0.7;
    if (c.kind === 'rent') return 2.6;
    if (c.kind === 'action') return HOLD[c.act] || 1;
    var ks = colorsOf(v, c).filter(function (k) { return canPut(v, v.me, k, c); });
    if (!ks.length) return 0.5;
    return Math.max.apply(null, ks.map(function (k) { return gain(v, lv, put(v, copy(v.field[v.me]), id, k), null); })) + (c.kind === 'wild' ? 2 : 0);
  }

  /* ---------- 지불 ---------- */
  var sum = function (ids) { return ids.reduce(function (n, id) { return n + card(id).value; }, 0); };
  // 합이 need 이상인 것 중 가장 적게 내는 묶음(금액이 같으면 장 수가 적은 쪽)
  function cover(ids, need) {
    var best = { 0: [] };
    ids.forEach(function (id) {
      var next = {}; Object.keys(best).forEach(function (k) { next[k] = best[k]; });
      Object.keys(best).forEach(function (k) { var t = Number(k) + card(id).value, x = best[k].concat(id); if (!next[t] || next[t].length > x.length) next[t] = x; });
      best = next;
    });
    var ok = Object.keys(best).map(Number).filter(function (t) { return t >= need; }).sort(function (a, b) { return a - b; });
    return ok.length ? best[ok[0]] : null;
  }
  function payWith(v) {
    var p = v.pending, a = p.assets || C.assets(v, v.me), all = a.bank.concat(a.field), me = v.me;
    if (sum(a.bank) >= p.amount) return cover(a.bank, p.amount);
    if (sum(all) <= p.amount) return all;
    var need = p.amount - sum(a.bank), pick = [], f = copy(v.field[me]);
    var lose = function (field, id) {
      var g = copy(field), hitB = false;
      g.forEach(function (x) { if (x.house === id) { x.house = null; hitB = true; } if (x.hotel === id) { x.hotel = null; hitB = true; } });
      if (!hitB) pull(g, id);
      return g;
    };
    // 한 장으로 되면 가장 덜 아픈 한 장, 아니면 금액 대비 덜 아픈 것부터
    while (need > 0) {
      var rest = a.field.filter(function (id) { return pick.indexOf(id) < 0; }), one = null, per = null, now = board(v, f);
      if (!rest.length) break;
      rest.forEach(function (id) {
        var s = now - board(v, lose(f, id)), val = card(id).value;
        if (val >= need && (!one || s < one.s)) one = { id: id, s: s };
        if (val > 0 && (!per || s / val < per.s)) per = { id: id, s: s / val, full: s };
      });
      var go = one && (!per || one.s <= per.full * 1.6) ? one.id : per ? per.id : rest[0];
      pick.push(go); need -= card(go).value; f = lose(f, go);
    }
    return a.bank.concat(pick);
  }

  /* ---------- 막기 ---------- */
  function stake(v, lv) {
    var a = v.pending.action, me = v.me, tg = v.pending.target, at = v.pending.attacker, asTarget = tg === me;
    if (a.amount) return asTarget ? hurt(v, me, a.amount) : hit(v, lv, a.amount);
    var mine = copy(v.field[at]), theirs = copy(v.field[tg]);
    if (a.type === 'steal') { var k = pull(theirs, a.take); put(v, mine, a.take, k); }
    else if (a.type === 'swap') { var k1 = pull(mine, a.give), k2 = pull(theirs, a.take); put(v, mine, a.take, k2); put(v, theirs, a.give, k1); }
    else if (a.type === 'buyout') { theirs = theirs.filter(function (g) { if (g.id === a.group) { mine.push(g); return false; } return true; }); }
    else if (a.type === 'demolish') { if (a.take != null) pull(theirs, a.take); else return 3; }
    var up = board(v, mine) - board(v, v.field[at]), down = board(v, v.field[tg]) - board(v, theirs);
    return asTarget ? down + up * lv.deny : up + down * lv.deny;
  }

  /* ---------- 한 수 고르기 ---------- */
  function decide(v, level, rnd) {
    var lv = typeof level === 'string' ? LEVELS[level] : level, me = v.me, p = v.pending;
    rnd = rnd || Math.random;
    if (v.phase === 'first') {
      if (v.first.mine != null) return null;
      var open = [];
      for (var i = 0; i < v.first.shown; i++) if (i !== v.first.other) open.push(i);
      return { t: 'pick', slot: open[Math.floor(rnd() * open.length)] };
    }
    if (v.phase !== 'play') return null;
    if (v.turn && v.turn.reserve && v.now < v.turn.reserve.until) return null;   // 중앙은행 회수 연출 중
    if (p) {
      if (p.kind === 'opening' || p.kind === 'draft') {
        if (p.by !== me || !p.cards) return null;
        var n = p.kind === 'opening' ? 1 : 2;
        return { t: 'choose', cards: p.cards.slice().map(function (id) { return { id: id, s: worth(v, lv, id) + (rnd() - 0.5) * lv.noise * 0.5 }; }).sort(function (a, b) { return b.s - a.s; }).slice(0, n).map(function (x) { return x.id; }) };
      }
      if (p.kind === 'defense') {
        if (p.window.by !== me || p.window.answer) return null;
        var no = v.hand.filter(function (id) { return card(id).act === 'no'; });
        var s = stake(v, lv) + (rnd() - 0.5) * lv.noise + (no.length > 1 ? 1.5 : 0);
        return no.length && s >= lv.block ? { t: 'respond', answer: 'no', card: no[0], win: p.win } : { t: 'respond', answer: 'accept', win: p.win };
      }
      if (p.kind === 'pay' && p.from === me) return { t: 'pay', cards: payWith(v) };
      if (p.kind === 'auction' && p.myBid == null) return { t: 'bid', id: p.id, amount: Math.min(C.balance(v, me), 2) };
      return null;
    }
    if (!v.turn || v.turn.seat !== me) return null;
    var best = best1(v, lv, rnd);
    if (best) return best.cmd;
    var extra = v.hand.length - C.modeOf(v).handLimit;
    if (extra <= 0) return { t: 'end' };
    return { t: 'end', discard: v.hand.slice().map(function (id) { return { id: id, s: worth(v, lv, id) }; }).sort(function (a, b) { return a.s - b.s; }).slice(0, extra).map(function (x) { return x.id; }) };
  }
  function best1(v, lv, rnd) {
    var w = lv.noise > 5 ? null : turnWild(v);
    if (w) return w;
    if (v.turn.left <= 0 || (v.turn.plays > 0 && rnd() < lv.slip)) return null;
    var best = null;
    moves(v, lv).forEach(function (m) {
      var s = m.s + (m.s < 500 ? (rnd() - 0.5) * lv.noise : 0);
      if (s > 0 && (!best || s > best.s)) best = { s: s, cmd: m.cmd, why: m.why };
    });
    return best;
  }
  // 힌트: 내 차례에 가장 좋은 수 하나 { cmd, why } — 낼 것이 없으면 { cmd: { t: 'end' } }
  function hint(v) {
    if (v.phase !== 'play' || v.pending || !v.turn || v.turn.seat !== v.me) return null;
    return best1(v, LEVELS.hard, function () { return 0.5; }) || { cmd: { t: 'end' }, why: 'end' };
  }
  return { LEVELS: LEVELS, decide: decide, hint: hint };
})();
if (typeof window !== 'undefined') { window.JJ = window.JJ || {}; window.JJ.capitalBot = CapitalBot; }
if (typeof module !== 'undefined' && module.exports) module.exports = CapitalBot;
