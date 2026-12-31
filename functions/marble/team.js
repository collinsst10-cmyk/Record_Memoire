// 복사본 — 고치지 말 것. 원본: assets/marble/js/team.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 2대2 팀전의 협력 규칙 (2026-12-26 팀전 지시서 1~6절). 순수 함수, engine.js 가 자기 함수(h)를 넘겨 만듦
 * 공동 독점 · 관광지 합산 · 승리는 engine.js · victory.js 가 「편」으로 계산하고(개인전은 한 사람이 한 편), 여기는 팀원에게 부탁하는 일만:
 *   자금 지원  helpAid → 팀원에게 묻기(pend aid) → 승인하면 지원금 이동과 그 거래를 같은 수 안에서 함께 처리(따로 남는 돈 없음)
 *   팀원 방어  helpGuard → 팀원에게 묻기(pend cover) → 팀원의 천사 카드로 통행료 면제. 찬스카드 공격을 대신 막는 것은 chance-fx.js 의 guard
 *   파산 위기  다 팔아도 모자라는데 지원을 받으면 낼 수 있으면, 저절로 팀원에게 물음(거절하면 파산)
 * 한 거래에 지원 · 방어 부탁은 한 번씩(거절 · 시간 초과면 횟수는 줄지 않고 원래 고르던 화면으로 — pend.asked 로 기억). 자유 송금 · 땅과 카드 양도는 없음
 * 숫자는 economy.js 의 team. 지원 횟수는 players[].aids(남은 수, 주는 사람 기준)
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const E = node ? require("./economy.js") : root.CM.economy;

  function make(h) {
    const bad = h.bad, T = E.team, me = (s) => s.players[s.turn];
    const mateOf = (s, seat) => { const k = s.players.findIndex((p, i) => i !== seat && p.alive && p.team === s.players[seat].team); return k < 0 ? null : k; }; // 살아 있는 팀원(없으면 null)
    const aidsLeft = (s, seat) => (s.players[seat].aids == null ? T.aidUses : s.players[seat].aids);
    // 팀원이 지금 한 번에 줄 수 있는 돈
    const aidMax = (s, seat) => { const k = mateOf(s, seat); return k == null || aidsLeft(s, k) <= 0 ? 0 : Math.min(T.aidMax, s.players[k].cash); };
    // 살 돈이 모자라도 지원을 받으면 되는지(구매 · 건설 창을 열지)
    const reach = (s, seat) => s.players[seat].cash + aidMax(s, seat);
    const asked = (q, k) => !!(q.asked && q.asked[k]);

    /* ---------- 부탁할 수 있는 것(화면 · 컴퓨터가 같은 목록을 씀) ---------- */
    // 자금 지원: [{ lv(구매 · 건설), total 낼 돈, short 모자란 돈, amt 지원금 }]
    function aidOffer(s) {
      const q = s.pend; if (!q || s.phase !== "ask" || q.mate || asked(q, "aid")) return []; // mate: 팀원 도시에 짓는 것은 내 돈으로만
      const cash = me(s).cash, max = aidMax(s, s.turn); if (!max) return [];
      const one = (total, lv) => ({ lv, total, short: total - cash, amt: Math.min(total - cash, max) });
      if (q.k === "buy" || q.k === "build") return q.lv.filter((x) => x.cost > cash && x.cost - cash <= max).map((x) => one(x.cost, x.lv));
      if (q.k === "debt" && q.why === "toll" && q.amt > cash) return [one(q.amt)]; // 모자란 돈이 상한보다 크면 나머지는 땅을 팔아서
      return [];
    }
    // 통행료를 팀원 카드로 막기: 대신 쓸 수 있는 카드를 가진 팀원 자리(없으면 null)
    const canCover = (s, seat) => { const k = mateOf(s, seat); return k != null && T.guardCards.includes(s.players[k].card) && h.holds(s, k, "toll") ? k : null; };
    const guardOffer = (s) => (s.pend && s.pend.k === "toll" && !asked(s.pend, "guard") ? canCover(s, s.turn) : null);

    /* ---------- 묻기 ---------- */
    const mark = (q, k) => { q.asked = Object.assign({}, q.asked, { [k]: true }); return q; };
    function askAid(s, why, o, back) {
      const seat = mateOf(s, s.turn), t = back.t != null ? back.t : me(s).pos;
      h.log(s, "aidask", { p: s.turn, to: seat, why, t, amt: o.amt });
      h.ask(s, { k: "aid", seat, from: s.turn, why, t, lv: o.lv, total: o.total, short: o.short, amt: o.amt, back: mark(back, "aid") });
    }
    // 파산하기 직전: 땅을 모두 판 돈(can)에 지원을 더하면 낼 수 있을 때만 물음
    function rescue(s, seat, can, debt) {
      const cash = s.players[seat].cash, max = seat === s.turn && !asked(debt, "aid") ? aidMax(s, seat) : 0; if (!max || can + max < debt.amt) return false;
      askAid(s, "broke", { total: debt.amt, short: debt.amt - cash, amt: Math.min(debt.amt - cash, max) }, debt); return true;
    }
    const ACT = {
      helpAid(s, m) { // lv: 사거나 지을 단계
        const o = aidOffer(s).find((x) => x.lv === (m.lv == null ? undefined : m.lv)); if (!o) bad("지금은 팀원에게 지원을 부탁할 수 없어요.");
        askAid(s, s.pend.k === "debt" ? "toll" : s.pend.k, o, s.pend);
      },
      helpGuard(s) {
        const q = s.pend, seat = guardOffer(s); if (seat == null) bad("지금은 팀원에게 방어를 부탁할 수 없어요.");
        h.log(s, "coverask", { p: s.turn, to: seat, t: q.t });
        h.ask(s, { k: "cover", seat, from: s.turn, t: q.t, to: q.to, amt: q.amt, have: s.players[seat].card, back: mark(q, "guard") });
      },
      aid(s, m) {
        const q = s.pend, b = q.back, g = s.players[q.seat]; if (!m.ok) return refuse(s);
        if (g.cash < q.amt || aidsLeft(s, q.seat) <= 0) bad("지원할 수 없어요.");
        g.aids = aidsLeft(s, q.seat) - 1; g.cash -= q.amt; h.give(s, q.from, q.amt);
        h.log(s, "aid", { p: q.seat, to: q.from, amt: q.amt, why: q.why, t: q.t, left: g.aids });
        s.pend = b; if (b.k === "debt") return h.pay(s, s.turn, b.to, b.amt, b.why, b.after, b.asked);
        h.act(b.k)(s, { k: b.k, lv: q.lv });
      },
      cover(s, m) {
        const q = s.pend; if (!m.use) return refuse(s);
        const id = h.spend(s, q.seat); h.log(s, "cover", { p: q.seat, to: q.from, id, t: q.t, amt: q.amt }); s.pend = null; h.afterFree(s);
      },
    };
    // 거절 · 시간 초과 · 팀원이 나감: 횟수와 카드는 그대로, 고르던 곳으로
    function refuse(s) {
      const q = s.pend, b = q.back; h.log(s, "nohelp", { p: q.seat, to: q.from, what: q.k, why: q.why });
      if (q.why === "broke") { s.pend = null; return h.bankrupt(s, q.from, b.to, b.why); }
      s.phase = "ask"; s.pend = b;
      if (b.k === "toll" && !b.card) h.pay(s, s.turn, b.to, b.amt, "toll", "acquire"); // 다른 방법이 없으면 바로 냄
    }
    // 차례가 아닌 사람(seat)이 나갔을 때
    function left(s, seat) {
      const q = s.pend, b = q.back; if (b.to === seat) { if (q.k === "cover") { s.pend = null; return h.done(s); } b.to = null; }
      if (q.seat === seat) refuse(s);
    }
    const fallback = (s) => (s.pend.k === "aid" ? { k: "aid", ok: false } : s.pend.k === "cover" ? { k: "cover", use: false } : null);
    return { ACT, mateOf, aidsLeft, aidMax, reach, aidOffer, canCover, guardOffer, rescue, left, fallback };
  }
  const X = { make };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).team = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
