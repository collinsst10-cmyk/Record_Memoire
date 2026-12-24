/**
 * 캐피탈 딜 2 — 컴퓨터 상대 (초안, 2026-12-24)
 * JJ.capital2Bot.decide(view, level, rnd) → 엔진 명령 하나 또는 null. 사람과 똑같이 가려진 화면(view)만 봄.
 * 방법은 1편 capital-bot.js 와 같음: 수마다 판 점수가 얼마나 좋아지는지에서 그 카드를 아껴 둘 값(HOLD)을 뺀 것이 가장 큰 수.
 */
var Capital2Bot = (function () {
  'use strict';
  var C = typeof Capital2Core !== 'undefined' ? Capital2Core : require('./capital2-core.js');
  var LEVELS = {
    easy: { name: '쉬움', noise: 12, deny: 0, block: 14, slip: 0.4, hold: 1 },
    normal: { name: '보통', noise: 6, deny: 0.3, block: 7, slip: 0.15, hold: 0.8 },
    hard: { name: '어려움', noise: 0, deny: 0.9, block: 3.5, slip: 0, hold: 0.5 },
  };
  var HOLD = { no: 8, buyout: 8, steal: 4, swap: 3, spy: 2, safe: 2.4, debt: 2.4, bday: 1.6, draw2: 1.5, 'double': 2.5, house: 3, hotel: 3.4 };
  var TRAP = { bait: 5.5, mirror: 5.5, tap: 4.5, fake: 4, tax: 5, dark: 4.5 };
  // 완성 도시의 능력이 주는 값(판 점수에 더함)
  var POWER = { income: 1.5, fort: 1.5, trade: 1.5, coin: 1.5, draw: 5, freeprop: 2.5, build: 1.5, plays: 5, train: 2, cargo: 0.5 };

  function card(id) { return C.CARDS[id]; }
  function copy(f) { return f.map(function (g) { return { id: g.id, color: g.color, cards: g.cards.slice(), house: g.house, hotel: g.hotel }; }); }
  function money(n) { return Math.min(n, 5) + Math.max(0, Math.min(n, 12) - 5) * 0.55 + Math.max(0, n - 12) * 0.15; }
  function board(field) {
    var done = {}, s = 0;
    field.forEach(function (g) {
      if (!g.cards.length) return;
      var n = C.size(g.color), k = Math.min(1, g.cards.length / n), ok = C.complete(g), r = C.COLORS[g.color].rent;
      if (ok && !done[g.color]) { done[g.color] = 1; s += 18 + POWER[C.COLORS[g.color].power]; }
      else s += 1.2 * Math.min(g.cards.length, n) + 9 * k * k * (ok ? 0.5 : 1);
      s += (r[Math.min(g.cards.length, r.length) - 1] + (g.house != null ? 3 : 0) + (g.hotel != null ? 4 : 0)) * 0.45;
    });
    var d = Object.keys(done).length;
    return s + 5 * d * d + (d >= C.RULES.setsToWin ? 200 : 0);
  }
  function put(f, id, color) {
    var g = f.filter(function (x) { return x.color === color && (x.cards.length < C.size(color) || (!C.complete(x) && card(id).kind === 'prop')); })[0];
    if (!g) { g = { color: color, cards: [], house: null, hotel: null }; f.push(g); }
    g.cards.push(id);
    return f;
  }
  function pull(f, id) { for (var i = 0; i < f.length; i++) { var at = f[i].cards.indexOf(id); if (at >= 0) { f[i].cards.splice(at, 1); return f[i].color; } } return null; }
  function gain(v, lv, mine, theirs) {
    var me = v.me;
    return (mine ? board(mine) - board(v.field[me]) : 0) + (theirs ? board(v.field[1 - me]) - board(theirs) : 0) * lv.deny;
  }
  function hurt(v, seat, n) {
    var paid = Math.min(v.cash[seat], n), s = money(v.cash[seat]) - money(v.cash[seat] - paid);
    return s + (n > paid && v.field[seat].length ? 3 + (n - paid) * 1.6 : 0);
  }
  function hit(v, lv, n) {
    var me = v.me, op = 1 - me, props = v.field[op].reduce(function (a, g) { return a + g.cards.reduce(function (b, id) { return b + card(id).value; }, 0); }, 0);
    var got = Math.min(n, v.cash[op] + props);
    return got ? money(v.cash[me] + got) - money(v.cash[me]) + hurt(v, op, n) * (0.35 + lv.deny * 0.65) : -1;
  }
  function bestTake(v, lv) {              // 상대 미완성 도시에서 가장 좋은 한 장
    var me = v.me, op = 1 - me, best = null;
    v.field[op].forEach(function (g) {
      if (!C.complete(g)) g.cards.forEach(function (x) {
        var th = copy(v.field[op]), k = pull(th, x), s = gain(v, lv, put(copy(v.field[me]), x, k), th);
        if (!best || s > best.s) best = { s: s, x: x };
      });
    });
    return best;
  }

  function moves(v, lv) {
    var me = v.me, op = 1 - me, out = [], left = v.turn.left, cash = v.cash[me], risk = v.trapCount[op];
    var p = (v.handCount[op] ? 0.85 : 1) * (1 - 0.1 * risk), crowded = v.hand.length - left > C.handLimit(v, me) - 2 ? 0.45 : 1;
    var add = function (s, cmd, free) { if (free || left > 0) out.push({ s: s, cmd: cmd }); };
    var atk = function (g, hold, cmd) { if (g > 0) add(g * p - hold, cmd); };
    v.hand.forEach(function (id) {
      var c = card(id), act = c.act, hold = (c.kind === 'action' ? HOLD[act] : c.kind === 'rent' ? 1.6 : 0) * crowded * lv.hold;
      if (c.kind === 'prop' || c.kind === 'wild') {
        C.colorsOf(c).forEach(function (k) {
          var s = gain(v, lv, put(copy(v.field[me]), id, k), null) + 1;
          if (c.kind === 'wild' && !v.field[me].some(function (g) { return g.color === k; })) s -= c.colors === '*' ? 9 : 2.5;
          add(s, { t: 'play', card: id, as: 'prop', color: k }, C.isFree(v, 'prop'));
        });
        return;
      }
      if (c.kind === 'trap') {
        if (v.traps[me].length < C.RULES.trapMax) add(TRAP[c.trap] * (v.traps[me].some(function (x) { return card(x).trap === c.trap; }) ? 0.7 : 1) - (left < 2 ? 0 : 1), { t: 'play', card: id, as: 'trap' }, C.isFree(v, 'trap'));
        hold = 2;
      }
      add((money(cash + c.value) - money(cash)) * (1 - 0.06 * risk) + 0.3 - hold, { t: 'play', card: id, as: 'bank' });
      if (c.kind === 'rent') {
        var dbl = v.hand.filter(function (x) { return card(x).act === 'double'; })[0];
        C.colorsOf(c).forEach(function (k) {
          var r = Math.max.apply(null, [0].concat(v.field[me].filter(function (g) { return g.color === k; }).map(function (g) { return C.rentOf(v, me, g); })));
          if (!r) return;
          atk(hit(v, lv, r), hold, { t: 'play', card: id, as: 'action', color: k });
          if (dbl != null && left >= 2 && r >= 3) atk(hit(v, lv, r * 2), hold + 2.5 * crowded, { t: 'play', card: id, as: 'action', color: k, doubles: [dbl] });
        });
        return;
      }
      if (c.kind !== 'action' || C.banned(v, act)) return;
      var cmd = { t: 'play', card: id, as: 'action' }, b;
      if (act === 'draw2') add(5.5 - 0.5 * risk, cmd);
      if (act === 'debt') atk(hit(v, lv, 5), hold, cmd);
      if (act === 'bday') atk(hit(v, lv, 2) + 2, hold, cmd);
      if (act === 'safe' && v.cash[op]) atk(hit(v, lv, Math.min(C.RULES.safeMax, Math.ceil(v.cash[op] * C.RULES.safePct / 100))), hold, cmd);
      if (act === 'spy' && v.handCount[op]) atk(3 + Math.min(3, v.handCount[op]) * 0.8, hold, cmd);
      if (act === 'spy' && risk) atk(2.2 + risk * 2, hold, Object.assign({ on: 'trap' }, cmd));
      if (act === 'house' || act === 'hotel') v.field[me].forEach(function (g) {
        if (C.complete(g) && !C.COLORS[g.color].noBuild && g[act] == null) add(4.2 - hold * 0.3, Object.assign({ group: g.id }, cmd), C.isFree(v, 'build'));
      });
      if (act === 'steal' && (b = bestTake(v, lv))) atk(b.s, hold, Object.assign({ take: b.x }, cmd));
      if (act === 'swap') v.field[me].forEach(function (a) { if (!C.complete(a)) a.cards.forEach(function (give) {
        v.field[op].forEach(function (g) { if (!C.complete(g)) g.cards.forEach(function (x) {
          var mi = copy(v.field[me]), th = copy(v.field[op]), k1 = pull(mi, give), k2 = pull(th, x);
          put(mi, x, k2); put(th, give, k1);
          atk(gain(v, lv, mi, th), hold, Object.assign({ give: give, take: x }, cmd));
        }); });
      }); });
      if (act === 'buyout') v.field[op].forEach(function (g) {
        if (C.complete(g) && C.COLORS[g.color].power !== 'fort') atk(gain(v, lv, copy(v.field[me]).concat(g), v.field[op].filter(function (x) { return x !== g; })) + 2, hold * 0.6, Object.assign({ group: g.id }, cmd));
      });
    });
    return out;
  }
  function turnWild(v) {
    var me = v.me, now = board(v.field[me]), best = null;
    v.field[me].forEach(function (g) { g.cards.forEach(function (id) {
      if (card(id).kind === 'wild') C.colorsOf(card(id)).forEach(function (k) {
        if (k === g.color || !v.field[me].some(function (x) { return x.color === k; })) return;
        var f = copy(v.field[me]); pull(f, id); put(f, id, k);
        var s = board(f) - now;
        if (s > 1.5 && (!best || s > best.s)) best = { s: s, cmd: { t: 'arrange', card: id, color: k } };
      });
    }); });
    return best && best.cmd;
  }
  function worth(v, lv, id) {
    var c = card(id);
    if (c.kind === 'cash') return c.value * 0.7;
    if (c.kind === 'rent') return 2.6;
    if (c.kind === 'trap') return TRAP[c.trap] * 0.7;
    if (c.kind === 'action') return HOLD[c.act];
    return Math.max.apply(null, C.colorsOf(c).map(function (k) { return gain(v, lv, put(copy(v.field[v.me]), id, k), null); })) + (c.kind === 'wild' ? 2 : 0);
  }
  // 특기는 값이 클 때
  function skill(v, lv) {
    var me = v.me, h = v.heroes[me];
    if (v.heroUsed[me]) return null;
    if (h === 'detective' && v.handCount[1 - me] >= 4 && v.sets[me].length >= 2) return { t: 'skill' };
    if (h === 'architect') { var g = v.field[me].filter(function (x) { return C.complete(x) && !C.COLORS[x.color].noBuild && x.hotel == null; })[0]; return g ? { t: 'skill', group: g.id } : null; }
    if (h === 'actress' && !v.turn.left && moves(Object.assign({}, v, { turn: Object.assign({}, v.turn, { left: 2 }) }), lv).filter(function (m) { return m.s > 5; }).length >= 2) return { t: 'skill' };
    if (h === 'gambler' && !v.turn.plays && v.hand.length >= 3 && v.hand.reduce(function (n, id) { return n + worth(v, lv, id); }, 0) < v.hand.length * 2.6) return { t: 'skill' };
    if (h === 'reporter' && !v.turn.plays && v.sets[me].length && v.hand.some(function (id) { return card(id).kind === 'rent'; })) return { t: 'skill' };
    return null;
  }
  function cheapest(v, amount) {          // 모자란 돈: 판이 가장 덜 나빠지는 도시 카드부터
    var f = copy(v.field[v.me]), rest = v.pending.assets.slice(), pick = [], need = amount;
    while (need > 0 && rest.length) {
      var best = null, now = board(f);
      rest.forEach(function (id) {
        var g = copy(f); if (pull(g, id) == null) g.forEach(function (x) { if (x.house === id) x.house = null; if (x.hotel === id) x.hotel = null; });
        var s = (now - board(g)) / Math.min(card(id).value, need);
        if (!best || s < best.s) best = { s: s, id: id, f: g };
      });
      pick.push(best.id); rest.splice(rest.indexOf(best.id), 1); need -= card(best.id).value; f = best.f;
    }
    return pick;
  }
  function stake(v, lv) {
    var p = v.pending, a = p.action, me = v.me, mineTurn = p.attacker === me;
    if (a.amount != null) return mineTurn ? hit(v, lv, a.amount) : hurt(v, me, a.amount) * (1 + lv.deny * 0.3);
    if (a.type === 'spy') return 3;
    var at = copy(v.field[p.attacker]), tg = copy(v.field[p.target]), k;
    if (a.type === 'buyout') tg = tg.filter(function (g) { if (g.id !== a.group) return true; at.push(g); return false; });
    else { k = pull(tg, a.take); if (a.type === 'swap') put(tg, a.give, pull(at, a.give)); put(at, a.take, k); }
    var up = board(at) - board(v.field[p.attacker]), down = board(v.field[p.target]) - board(tg);
    return mineTurn ? up + down * lv.deny : down + up * lv.deny;
  }
  function decide(v, level, rnd) {
    var lv = typeof level === 'string' ? LEVELS[level] : level, me = v.me, p = v.pending;
    rnd = rnd || Math.random;
    if (v.phase === 'hero') return v.heroes[me] ? null : { t: 'hero', hero: v.offer[Math.floor(rnd() * v.offer.length)] };
    if (v.phase !== 'play') return null;
    if (p) {
      if (p.kind === 'peek') {
        if (p.by !== me) return null;
        if (p.mode === 'reporter') return { t: 'choose', x: ['boom', 'night', 'build', 'expo'].concat(p.cards).filter(function (k) { return p.cards.indexOf(k) >= 0 && (k !== 'crash' || v.cash[me] < 10); })[0] };
        return { t: 'choose', x: p.cards.slice().sort(function (a, b) { return worth(v, lv, b) - worth(v, lv, a); })[0] };
      }
      if (p.kind === 'pay') return p.from === me ? { t: 'pay', cards: cheapest(v, p.amount) } : null;
      if (p.w.by !== me || p.w.resp) return null;
      var s = stake(v, lv) + (rnd() - 0.5) * lv.noise, of = function (a) { return v.hand.filter(function (id) { return card(id).act === a; })[0]; };
      var r = { t: 'respond', win: p.win, answer: 'accept' };
      if (s < lv.block) return r;
      if (p.target === me && p.action.amount >= 5 && v.heroes[me] === 'banker' && !v.heroUsed[me]) { r.answer = 'skill'; return r; }
      if (of('no') != null) { r.answer = 'no'; r.card = of('no'); }
      return r;
    }
    if (v.turn.seat !== me) return null;
    if (C.has(v, me, 'coin') && !v.turn.coin) return { t: 'power', k: 'coin' };
    var w = lv.noise > 5 ? null : turnWild(v), sk = skill(v, lv);
    if (w) return w;
    if (sk) return sk;
    var low = v.hand.slice().sort(function (a, b) { return worth(v, lv, a) - worth(v, lv, b); });
    if (C.has(v, me, 'trade') && !v.turn.trade && low.length && worth(v, lv, low[0]) < 2.7) return { t: 'power', k: 'trade', card: low[0] };
    if (!(v.turn.plays > 0 && rnd() < lv.slip)) {
      var best = null;
      moves(v, lv).forEach(function (m) { var s2 = m.s + (m.s < 100 ? (rnd() - 0.5) * lv.noise : 0); if (s2 > 0 && (!best || s2 > best.s)) best = { s: s2, cmd: m.cmd }; });
      if (best) return best.cmd;
    }
    return { t: 'end', discard: low.slice(0, Math.max(0, low.length - C.handLimit(v, me))) };
  }
  return { LEVELS: LEVELS, decide: decide };
})();
if (typeof window !== 'undefined') { window.JJ = window.JJ || {}; window.JJ.capital2Bot = Capital2Bot; }
if (typeof module !== 'undefined' && module.exports) module.exports = Capital2Bot;
