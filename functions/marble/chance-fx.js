// 복사본 — 고치지 말 것. 원본: assets/marble/js/chance-fx.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 찬스카드 진행 (덱 · 대상 고르기 · 방어 묻기 · 효과). 순수 함수, engine.js 가 자기 계산 함수(h)를 넘겨 만듦
 * 순서: 뽑기 → (대상 고르기) → (공격이면 막을 수 있는 사람에게 묻기) → 효과 → 버린 더미
 * 덱: s.deck = { draw: 남은 카드, used: 버린 카드 }. 남은 카드 중 하나를 뽑는 순간에 무작위로 고름 —
 *   미리 섞은 유한 덱과 확률이 똑같으면서 「다음 카드」가 어디에도 저장되지 않아 아무도(컴퓨터 상대 포함) 볼 수 없음
 * 카드는 뽑자마자 버린 더미로 가고, 방어카드만 players[].card 로(사람마다 한 장) → 어떤 순간에도 모든 카드의 합이 같음
 * 새 효과 = FX 에 하나 { needs: 필요한 RULES, aim?: 고를 수 있는 것, harm?: 공격(방어를 물음), run(s, x) }. run 이 없으면 아직 만들지 않은 효과(덱에 들어가지 않음)
 *   x = { id, seat 뽑은 사람, t 고른 칸, mine 내 도시(교환), blocked: [막은 자리] }. run 은 끝에 h.done(s) 또는 h.walk · h.pay 처럼 이어지는 것을 부름
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const C = node ? require("./chance.js") : root.CM.chance;

  function make(h) {
    const bad = h.bad, R = (s, k) => C.rule(k, s.opt.deck);
    /* ---------- 고를 수 있는 대상 ---------- */
    const TOP = 4; // 랜드마크: 파괴 · 교환 · 매각 · 인수 면역(확정)
    const rivals = (s, seat, ok) => h.TILES.map((t) => t.i).filter((i) => h.isCity(i) && s.own[i] && h.teamOf(s, s.own[i].o) !== h.teamOf(s, seat) && ok(s.own[i].lv));
    const built = (lv) => lv > 0 && lv < TOP, notTop = (lv) => lv < TOP, any = () => true;
    const tile = (ok) => (s, seat) => ({ pick: "tile", tiles: rivals(s, seat, ok) });
    const group = (ok) => (s, seat) => ({ pick: "group", tiles: rivals(s, seat, ok) }); // 칸 하나를 고르면 그 칸의 컬러 지역 전체
    const pair = (s, seat) => { const mine = h.tilesOf(s, seat).filter((i) => h.isCity(i) && notTop(s.own[i].lv)); return { pick: "pair", mine, tiles: mine.length ? rivals(s, seat, notTop) : [] }; };
    // 고른 칸이 가리키는 칸들
    const hits = (s, seat, fx, t) => { const a = fx.aim(s, seat); return a.pick === "group" ? a.tiles.filter((i) => h.place(i).group === h.place(t).group) : [t]; };

    const FX = {
      gain: { run(s, x) { const n = C.get(x.id).fx.n; h.give(s, x.seat, n); h.log(s, "gain", { p: x.seat, amt: n, why: "chance" }); h.done(s); } },
      fee: { needs: ["payment"], run(s, x) { h.pay(s, x.seat, null, R(s, "payment").amt, "chance"); } },
      go: { needs: ["hometown", "moveStart"], run(s, x) { const fx = C.get(x.id).fx; h.goto(s, fx.to, R(s, fx.rule || "moveStart").salary); } },
      hold: { run(s, x) { // 방어카드: 비어 있으면 보관, 있으면 유지할지 바꿀지
        const p = s.players[x.seat]; if (!p.card) { p.card = x.id; h.log(s, "hold", { p: x.seat, id: x.id }); return h.done(s); }
        h.ask(s, { k: "keep", card: x.id, have: p.card });
      } },
      olympicHost: { needs: ["noTarget"], run(s, x) { // 올림픽 칸과 같은 개최(pend.k = olympics)로 이어짐: 내 일반 도시 하나 · 무료 · 랜드마크 가능
        const mine = h.tilesOf(s, x.seat).filter(h.isCity); if (mine.length) return h.ask(s, { k: "olympics", tiles: mine });
        R(s, "noTarget"); h.log(s, "fizzle", { p: x.seat, id: x.id }); h.done(s);
      } },
      drop: { needs: ["noTarget", "tourist", "guard"], harm: true, aim: tile(built), run(s, x) { fall(s, x, [x.t]); } },

      // 아래는 고르는 대상까지만. 미확정 규칙을 정한 뒤 run 을 만듦
      olympicTour: { needs: ["noOlympics", "moveStart"] },
      tollOnce: { needs: ["noTarget", "tourist", "guard"], harm: true, aim: tile(any) },
      tollGroup: { needs: ["epidemic", "noTarget", "tourist", "guard"], harm: true, aim: group(any) },
      dropGroup: { needs: ["noTarget", "tourist", "guard"], harm: true, aim: group(built) },
      swap: { needs: ["noTarget", "tourist", "guard"], harm: true, aim: pair },
      sell: { needs: ["forcedSale", "noTarget", "tourist", "guard"], harm: true, aim: tile(notTop) },
      seize: { needs: ["forcedTakeover", "noTarget", "tourist", "guard"], harm: true, aim: tile(notTop) },
    };
    const fxOf = (id) => FX[C.get(id).fx.k];
    const ready = (c) => !!(FX[c.fx.k] && FX[c.fx.k].run);
    // 건물 한 단계 내리기(막은 사람의 도시는 그대로)
    function fall(s, x, tiles) {
      tiles.forEach((i) => { const o = s.own[i]; if (!o || !built(o.lv) || x.blocked.includes(o.o)) return; o.lv--; h.log(s, "fall", { p: x.seat, t: i, lv: o.lv, id: x.id }); });
      h.done(s);
    }

    /* ---------- 덱 ---------- */
    const open = (deck) => ({ draw: C.list(deck, ready), used: [] });
    function take(s, rnd) {
      const d = s.deck; if (!d.draw.length) { d.draw = d.used; d.used = []; h.log(s, "reshuffle", { c: d.draw.length }); }
      return d.draw.length ? d.draw.splice(Math.floor(rnd() * d.draw.length), 1)[0] : null; // 모두 보관 중이면 없음
    }
    const toss = (s, id) => { s.deck.used.push(id); };

    /* ---------- 진행 ---------- */
    function draw(s, rnd, legacy) {
      const id = take(s, rnd); if (!id) { h.log(s, "nocard", { p: s.turn }); return h.done(s); }
      const c = C.get(id); h.log(s, "chance", { p: s.turn, id });
      if (c.test) { toss(s, id); return legacy(s, c.fx, rnd); }
      if (c.fx.k !== "hold") toss(s, id);
      play(s, { id, seat: s.turn, blocked: [] });
    }
    function play(s, x) {
      const fx = fxOf(x.id); if (!fx || !fx.run) bad("아직 쓸 수 없는 카드예요.");
      if (!fx.aim) return fx.run(s, x);
      const a = fx.aim(s, x.seat);
      if (!a.tiles.length) { R(s, "noTarget"); h.log(s, "fizzle", { p: x.seat, id: x.id }); return h.done(s); }
      h.ask(s, Object.assign({ k: "target", card: x.id }, a));
    }
    const canBlock = (s, seat) => { const p = s.players[seat]; return p.alive && p.card && (C.get(p.card).use || []).includes("attack"); };
    // 물을 차례 [도시 주인, 카드를 쓸 사람]: 주인들이 먼저, 그다음 팀원이 대신(팀전). 막은 주인은 다시 묻지 않음
    const line = (s, all) => { const o = [...new Set(all.map((i) => s.own[i].o))]; return o.map((k) => [k, k]).concat(o.map((k) => [k, h.mateOf(s, k)]).filter((a) => a[1] != null)); };
    function next(s, x) { // 막을 수 있는 다음 사람에게 묻고, 없으면 효과
      while (x.wait.length) { const [who, seat] = x.wait.shift(); if (!x.blocked.includes(who) && s.players[who].alive && canBlock(s, seat)) return h.ask(s, { k: "guard", seat, for: who, card: x.id, have: s.players[seat].card, x }); }
      s.pend = null; fxOf(x.id).run(s, x);
    }
    const ACT = {
      target(s, m) {
        const q = s.pend, fx = fxOf(q.card), a = fx.aim(s, s.turn);
        if (!a.tiles.includes(m.t)) bad("고를 수 없는 도시예요.");
        if (a.pick === "pair" && !a.mine.includes(m.mine)) bad("바꿀 내 도시를 골라 주세요.");
        const x = { id: q.card, seat: s.turn, t: m.t, mine: a.pick === "pair" ? m.mine : null, blocked: [] }, all = hits(s, s.turn, fx, m.t);
        h.log(s, "aim", { p: s.turn, id: q.card, t: m.t, tiles: all });
        x.wait = fx.harm ? line(s, all) : []; next(s, x);
      },
      guard(s, m) {
        const q = s.pend, x = q.x, p = s.players[q.seat];
        if (m.use) { toss(s, p.card); h.log(s, "block", { p: q.seat, id: p.card, by: x.id, t: x.t, for: q.for }); p.card = null; x.blocked.push(q.for); }
        next(s, x);
      },
      keep(s, m) {
        const q = s.pend, p = s.players[s.turn], out = m.swap ? p.card : q.card;
        toss(s, out); if (m.swap) p.card = q.card; s.pend = null; h.log(s, m.swap ? "hold" : "kept", { p: s.turn, id: p.card, out }); h.done(s);
      },
    };
    // 지금 고를 수 있는 모든 수 — 화면 · 컴퓨터 상대가 같은 목록을 씀
    function moves(s) {
      const q = s.pend; if (!q) return null;
      if (q.k === "guard") return [{ k: "guard", use: true }, { k: "guard", use: false }];
      if (q.k === "keep") return [{ k: "keep", swap: false }, { k: "keep", swap: true }];
      if (q.k === "target") return q.pick === "pair" ? q.mine.flatMap((mine) => q.tiles.map((t) => ({ k: "target", mine, t }))) : q.tiles.map((t) => ({ k: "target", t }));
      return null;
    }
    // 시간이 지났을 때: 카드는 그대로 두고, 공격은 통행료가 가장 큰 곳, 방어는 RULES.guard
    function fallback(s) {
      const q = s.pend;
      if (q.k === "keep") return { k: "keep", swap: false };
      if (q.k === "guard") return { k: "guard", use: q.for === q.seat && R(s, "guard").onTimeout === "use" }; // 팀원 카드는 답이 없으면 쓰지 않음
      if (q.k === "target") { const by = (a, d) => a.slice().sort((x, y) => d * (h.toll(s, y) - h.toll(s, x)))[0]; return { k: "target", t: by(q.tiles, 1), mine: q.mine ? by(q.mine, -1) : undefined }; }
      return null;
    }
    // 보관한 카드를 쓸 수 있는지 · 쓰기(버린 더미로). use: resort · toll · acquire
    const holds = (s, seat, use) => { const p = s.players[seat]; return !!p.card && (C.get(p.card).use || []).includes(use); };
    function spend(s, seat) { const p = s.players[seat], id = p.card; toss(s, id); p.card = null; h.log(s, "usecard", { p: seat, id }); return id; }
    // 파산 · 나가기: 가진 카드와 고르던 카드를 버린 더미로
    function release(s, seat) { const p = s.players[seat], q = s.pend; if (p.card) { toss(s, p.card); p.card = null; } if (q && q.k === "keep" && seat === s.turn) { toss(s, q.card); s.pend = null; } }
    // 다른 사람이 나간 뒤에도 묻던 일을 이어 감
    function resume(s) {
      const q = s.pend; if (q.k === "guard") { if (!s.players[q.seat].alive || !s.players[q.for].alive) next(s, q.x); return; }
      if (q.k === "target") { s.pend = null; play(s, { id: q.card, seat: s.turn, blocked: [] }); }
    }
    return { FX, ACT, ready, open, draw, moves, fallback, release, resume, holds, spend };
  }
  const X = { make };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).chanceFx = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
