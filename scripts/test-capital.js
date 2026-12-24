#!/usr/bin/env node
/**
 * MÉMOIRE CAPITAL 규칙 엔진 시험 (가짜 시계 · 두 계정 모의 경기)
 *   node scripts/test-capital.js
 * 확인: 카드 113장 구성 · 덱 보존 · 손패/덱 비공개 · 선공 동시 선택 · 명령 중복 · 버전 충돌 · 재접속(저장 → 다시 읽기)
 *       · 방어 창 10초(조기 응답 · 카드 유무와 무관) · 응답 비공개 · 재방어 · 최종 판정 전 자산 이동 없음 · 모의 경기 끝까지
 */
const C = require("../assets/js/capital-core.js");
const assert = require("assert");

const J = { email: "junho@test.local", name: "준호" };
const O = { email: "joan@test.local", name: "조안" };
const X = { email: "stranger@test.local", name: "남" };
const ALLOWED = [J.email, O.email];
let pass = 0;
const ok = (name, fn) => { fn(); pass++; console.log("  ✓ " + name); };

// 서버 흉내: 요청마다 저장본(JSON)을 다시 읽고(재접속 · 자동저장과 같음) 바뀌면 저장
function server(seed0 = 7) {
  let saved = JSON.stringify({ room: null, past: [] });
  let seed = seed0;
  let clock = 1_000_000;
  let cid = 0;
  return {
    now: () => clock,
    at: (t) => (clock = t),
    add: (ms) => (clock += ms),
    raw: () => JSON.parse(saved),
    nextCid: () => "c" + ++cid,
    call(user, req) {
      const doc = JSON.parse(saved);
      try {
        const r = C.handle(doc, user, req, clock, ALLOWED, ++seed * 2654435761);
        if (r.changed) saved = JSON.stringify(doc);
        return r;
      } catch (e) {
        return { error: e.code || "err", message: e.message, view: e.view };
      }
    },
  };
}
const st = (s) => s.raw().room.game;
const V = (s, u) => s.call(u, { op: "state" }).view;
const G = (s, u) => V(s, u).room.game;
const cmd = (s, u, c, extra = {}) => s.call(u, Object.assign({ op: "cmd", cid: s.nextCid(), ver: G(s, u).ver, cmd: c }, extra));
const card = (id) => C.CARDS[id];

console.log("MÉMOIRE CAPITAL 시험");

ok("카드 구성 113장 (부동산 29 · 와일드 11 · 렌트 13 · 현금 20 · 액션 40 — 경매는 덱에서 뺌)", () => {
  const base = C.create([J,O],1,0,"c","classic").deck.map((id) => C.CARDS[id]);
  const n = (k) => base.filter((c) => c.kind === k).length;
  assert.strictEqual(base.length, 113);
  assert.deepStrictEqual([n("prop"), n("wild"), n("rent"), n("cash"), n("action")], [29, 11, 13, 20, 40]);
  assert.strictEqual(base.filter((c) => c.kind === "cash").reduce((a, c) => a + c.value, 0), 6 + 10 + 9 + 12 + 10 + 10);
  const act = (a) => base.filter((c) => c.act === a).length;
  assert.deepStrictEqual(["buyout", "steal", "swap", "no", "debt", "bday", "draw2", "double", "house", "hotel", "auction", "guard", "demolish"].map(act), [2, 3, 3, 3, 3, 3, 10, 2, 3, 2, 0, 4, 2]);
  assert.strictEqual(base.filter((c) => c.kind === "wild" && c.colors === "*").length, 2);
});

ok("참여자 검증: 허용되지 않은 계정 · 초대받지 않은 사람", () => {
  const s = server();
  assert.strictEqual(s.call(X, { op: "state" }).error, "forbidden");
  assert.ok(!s.call(J, { op: "invite", cid: "i1" }).error);
  assert.strictEqual(s.call(J, { op: "accept", cid: "a0" }).error, "forbidden"); // 초대한 사람은 수락 못 함
  assert.strictEqual(s.call(X, { op: "accept", cid: "a1" }).error, "forbidden");
  assert.strictEqual(V(s, O).room.status, "invited");
  assert.ok(!s.call(O, { op: "accept", cid: "a2" }).error);
  assert.strictEqual(V(s, J).room.status, "active");
});

ok("초대 거절 · 취소 · 중복 초대 막기", () => {
  const s = server();
  s.call(J, { op: "invite", cid: "1" });
  assert.strictEqual(s.call(O, { op: "invite", cid: "2" }).error, "busy");
  s.call(O, { op: "decline", cid: "3" });
  assert.strictEqual(V(s, J).room, null);
  s.call(O, { op: "invite", cid: "4" });
  assert.strictEqual(s.call(O, { op: "cancel", cid: "5" }).error, undefined);
  assert.strictEqual(V(s, O).past.length, 2);
});

function started(seed, mode="classic") {
  const s = server(seed);
  s.call(J, { op: "invite", mode, cid: "i" });
  s.call(O, { op: "accept", cid: "a" });
  return s;
}

ok("선공: 5장 서로 다른 금액 · 둘 다 고르기 전엔 금액 비공개 · 같은 자리 동시 선택 막기 · 큰 금액 선공", () => {
  const s = started(3);
  const g0 = G(s, J);
  assert.strictEqual(g0.phase, "first");
  assert.strictEqual(g0.first.values, null);
  const vals = st(s).first.values;
  assert.strictEqual(new Set(vals).size, 5);
  // 두 사람이 같은 판(ver)을 보고 같은 자리를 거의 동시에 누름 → 먼저 처리된 쪽만
  const ver = g0.ver;
  const a = s.call(J, { op: "cmd", cid: "p1", ver, cmd: { t: "pick", slot: 2 } });
  const b = s.call(O, { op: "cmd", cid: "p2", ver, cmd: { t: "pick", slot: 2 } });
  assert.ok(!a.error);
  assert.strictEqual(b.error, "taken");
  const half = G(s, O);
  assert.strictEqual(half.first.values, null, "한 사람만 골랐을 때 금액이 보이면 안 됨");
  assert.strictEqual(half.first.other, 2);
  assert.strictEqual(half.hand.length, 0);
  const c = s.call(O, { op: "cmd", cid: "p3", ver, cmd: { t: "pick", slot: 4 } }); // 예전 ver 여도 자리만 다르면 됨
  assert.ok(!c.error, c.message);
  const g = G(s, J);
  assert.strictEqual(g.phase, "play");
  const first = vals[2] > vals[4] ? 0 : 1;
  assert.strictEqual(g.first.firstSeat, first);
  assert.strictEqual(g.turn.seat, first);
  assert.deepStrictEqual(g.handCount, first === 0 ? [7, 5] : [5, 7]);
  assert.strictEqual(g.deckCount, 113 - 12);
});

ok("명령 중복(같은 cid 두 번)은 한 번만 적용", () => {
  const s = started(5);
  const ver = G(s, J).ver;
  s.call(J, { op: "cmd", cid: "x1", ver, cmd: { t: "pick", slot: 0 } });
  s.call(O, { op: "cmd", cid: "y1", ver, cmd: { t: "pick", slot: 1 } });
  const seat = st(s).turn.seat, U = seat === 0 ? J : O;
  const g = G(s, U);
  const c = g.hand.find((id) => card(id).kind === "cash" || card(id).kind === "action" || card(id).kind === "rent");
  if (c == null) return; // 이 씨앗에서 은행에 넣을 카드가 없으면 건너뜀(아래 모의 경기에서 다시 확인)
  const req = { op: "cmd", cid: "dup-1", ver: g.ver, cmd: { t: "play", card: c, as: "bank" } };
  const r1 = s.call(U, req), r2 = s.call(U, req);
  assert.ok(!r1.error && r2.dup);
  const after = G(s, U);
  assert.strictEqual(after.turn.plays, 1);
  assert.strictEqual(after.bank[seat].length, 1);
});

ok("버전 충돌: 예전 판을 보고 보낸 명령은 거절 + 최신 화면", () => {
  const s = started(5);
  const ver = G(s, J).ver;
  s.call(J, { op: "cmd", cid: "x1", ver, cmd: { t: "pick", slot: 0 } });
  s.call(O, { op: "cmd", cid: "y1", ver, cmd: { t: "pick", slot: 1 } });
  const seat = st(s).turn.seat, U = seat === 0 ? J : O;
  const r = s.call(U, { op: "cmd", cid: "old", ver: ver, cmd: { t: "end" } });
  assert.strictEqual(r.error, "conflict");
  assert.ok(r.view && r.view.room.game.ver > ver);
});

ok("감정 표현: 판 · 버전은 그대로, 두 사람에게 이벤트만 · 연달아 · 없는 말 · 남의 차례에도", () => {
  const s = started(5);
  const ver = G(s, J).ver;
  s.call(J, { op: "cmd", cid: "x1", ver, cmd: { t: "pick", slot: 0 } });
  s.call(O, { op: "cmd", cid: "y1", ver, cmd: { t: "pick", slot: 1 } });
  const seat = st(s).turn.seat, U = seat === 0 ? J : O, W = seat === 0 ? O : J;
  const before = G(s, U), seq = before.seq;
  // 차례가 아닌 사람이 예전 ver 로 보내도 됨
  let r = s.call(W, { op: "cmd", cid: "e1", ver: 0, cmd: { t: "emote", k: 2 } });
  assert.ok(!r.error, r.message);
  const after = G(s, U);
  assert.strictEqual(after.ver, before.ver);
  assert.deepStrictEqual(after.hand, before.hand);
  const e = after.log.filter((x) => x.seq > seq);
  assert.strictEqual(e.length, 1);
  assert.strictEqual(e[0].type, "emote"); assert.strictEqual(e[0].seat, 1 - seat); assert.strictEqual(e[0].k, 2); assert.strictEqual(e[0].priority, "high");
  // 내 차례 명령은 그대로 통함(버전 충돌 없음)
  assert.strictEqual(s.call(W, { op: "cmd", cid: "e2", ver: 0, cmd: { t: "emote", k: 1 } }).error, "wait");
  s.add(C.RULES.emoteGapMs);
  assert.ok(!s.call(W, { op: "cmd", cid: "e3", ver: 0, cmd: { t: "emote", k: 1 } }).error);
  assert.strictEqual(s.call(U, { op: "cmd", cid: "e4", ver: 0, cmd: { t: "emote", k: C.RULES.emotes } }).error, "bad_request");
  assert.strictEqual(s.call(U, { op: "cmd", cid: "e5", ver: 0, cmd: { t: "emote", k: 1.5 } }).error, "bad_request");
  assert.strictEqual(s.call(X, { op: "cmd", cid: "e6", ver: 0, cmd: { t: "emote", k: 1 } }).error, "forbidden");
  const g2 = G(s, U), disc = g2.hand.length > C.RULES.handLimit ? g2.hand.slice(0, g2.hand.length - C.RULES.handLimit) : [];
  assert.ok(!s.call(U, { op: "cmd", cid: "e7", ver: g2.ver, cmd: { t: "end", discard: disc } }).error);
  assert.ok(C.census(st(s)).ok);
});

// ---------- 방어 창: 상태를 직접 짜서 시험 ----------
function scenario(setup) {
  const s = started(11);
  const ver = G(s, J).ver;
  s.call(J, { op: "cmd", cid: "x", ver, cmd: { t: "pick", slot: 0 } });
  s.call(O, { op: "cmd", cid: "y", ver, cmd: { t: "pick", slot: 1 } });
  // 저장본을 고쳐 원하는 판 만들기 (준호 차례 · 손패 지정)
  const doc = s.raw();
  const g = doc.room.game;
  const all = [].concat(g.deck, g.hands[0], g.hands[1]);
  const take = (pred, n) => { const out = []; for (let i = 0; i < all.length && out.length < n; i++) if (pred(card(all[i]))) out.push(all.splice(i--, 1)[0]); return out; };
  g.hands = [[], []];
  setup({ g, take });
  g.deck = all.filter((id) => !g.hands[0].includes(id) && !g.hands[1].includes(id) && !g.bank[0].includes(id) && !g.bank[1].includes(id) && !g.field.flat().some((x) => x.cards.includes(id) || x.house === id || x.hotel === id) && !(g.guard || [[], []]).flat().includes(id));
  g.turn = { seat: 0, plays: 0, n: 3 };
  g.ver += 1;
  assert.ok(C.census(g).ok, "시나리오 카드 수");
  s.call(J, { op: "state" });
  // eslint-disable-next-line no-underscore-dangle
  s._doc = doc;
  return { s, doc };
}
function load(s, doc) {
  // 시험용: 고친 저장본을 서버에 넣기
  const raw = JSON.stringify(doc);
  const orig = s.call;
  let saved = raw;
  s.call = function (user, req) {
    const d = JSON.parse(saved);
    try {
      const r = C.handle(d, user, req, s.now(), ALLOWED, 99);
      if (r.changed) saved = JSON.stringify(d);
      return r;
    } catch (e) { return { error: e.code, message: e.message, view: e.view }; }
  };
  s.raw = () => JSON.parse(saved);
  void orig;
  return s;
}

const T0 = 2_000_000, D = C.RULES.defenseMs, GR = C.RULES.graceMs, ACK = C.RULES.ackMaxMs;
const ack = (s, u) => s.call(u, { op: "cmd", cid: s.nextCid(), cmd: { t: "ack", win: G(s, u).pending.win } });
function debtGame({ joanNo = 1, junhoNo = 0, noAck = false } = {}) {
  const { s, doc } = scenario(({ g, take }) => {
    g.hands[0] = take((c) => c.act === "debt", 1).concat(take((c) => c.act === "no", junhoNo));
    g.hands[1] = take((c) => c.act === "no", joanNo).concat(take((c) => c.kind === "cash" && c.value === 1, 2));
    g.bank[1] = take((c) => c.kind === "cash" && c.value === 5, 1);
  });
  load(s, doc);
  const debt = st(s).hands[0][0];
  s.at(T0);
  const r = cmd(s, J, { t: "play", card: debt, as: "action" });
  assert.ok(!r.error, r.message);
  if (!noAck) assert.ok(!ack(s, O).error); // 받는 기기가 방어 화면을 띄우자마자 ACK (실제 화면은 자동)
  return s;
}
const stripVol = (g) => { const o = JSON.parse(JSON.stringify(g)); delete o.now; return o; };

ok("차례 시간제한 60초(v6.1): 넘기면 저절로 차례 끝 · 마감 시각을 due 로 알려 줌", () => {
  const s = started(21);
  const ver = G(s, J).ver;
  s.call(J, { op: "cmd", cid: "x", ver, cmd: { t: "pick", slot: 0 } });
  s.call(O, { op: "cmd", cid: "y", ver, cmd: { t: "pick", slot: 1 } });
  const g = st(s), seat = g.turn.seat, dl = g.turn.deadline;
  assert.ok(dl > s.now() && dl - s.now() <= C.RULES.turnMs, "마감 시각");
  assert.strictEqual(G(s, J).due, dl, "기기가 마감에 tick 을 보내도록");
  s.at(dl - 1); s.call(J, { op: "state" });
  assert.strictEqual(st(s).turn.seat, seat, "마감 전에는 그대로");
  s.at(dl + 1); s.call(J, { op: "state" });
  const g2 = st(s);
  assert.strictEqual(g2.turn.seat, 1 - seat, "차례가 넘어감");
  assert.ok(g2.log.some((e) => e.type === "end" && e.auto && e.seat === seat), "자동 끝 기록");
  assert.ok(g2.hands[seat].length <= C.RULES.handLimit, "한도 이하");
  assert.ok(C.census(g2).ok);
});
ok("호텔: 주택 없이 완성 세트에 바로(+$4) · 주택과 함께면 +$7 · 같은 건물 두 번 안 됨", () => {
  const { s, doc } = scenario(({ g, take }) => {
    g.field[0] = [{ id: "gh", color: "H", cards: take((c) => c.kind === "prop" && c.color === "H", 2), house: null, hotel: null }];
    g.hands[0] = take((c) => c.act === "hotel", 2).concat(take((c) => c.act === "house", 1));
  });
  load(s, doc);
  const [h1, h2, ho] = st(s).hands[0];
  const r = cmd(s, J, { t: "play", card: h1, as: "action", group: "gh" });
  assert.ok(!r.error, r.message);
  let gr = G(s, J).field[0].find((x) => x.id === "gh");
  assert.strictEqual(gr.hotel, h1);
  assert.strictEqual(gr.house, null);
  assert.strictEqual(gr.rent, 8 + C.RULES.hotelBonus);
  assert.strictEqual(cmd(s, J, { t: "play", card: h2, as: "action", group: "gh" }).error, "bad_move");
  assert.ok(!cmd(s, J, { t: "play", card: ho, as: "action", group: "gh" }).error);
  gr = G(s, J).field[0].find((x) => x.id === "gh");
  assert.strictEqual(gr.rent, 8 + C.RULES.houseBonus + C.RULES.hotelBonus);
  assert.ok(C.census(st(s)).ok);
});
ok("차례 시계는 공격 · 지불 동안 멈추고, 끝나면 적어도 15초 남김", () => {
  const { s, doc } = scenario(({ g, take }) => {
    g.hands[0] = take((c) => c.act === "debt", 1);
    g.hands[1] = take((c) => c.kind === "cash" && c.value === 1, 2);
    g.bank[1] = take((c) => c.kind === "cash" && c.value === 5, 1);
  });
  doc.room.game.turn.deadline = T0 + 8000;
  load(s, doc);
  s.at(T0);
  assert.ok(!cmd(s, J, { t: "play", card: st(s).hands[0][0], as: "action" }).error);
  assert.ok(!ack(s, O).error);
  s.at(T0 + 30000); s.call(J, { op: "state" });   // 마감(8초)이 지났지만 지불 중이라 그대로
  assert.strictEqual(st(s).turn.seat, 0);
  assert.strictEqual(st(s).pending && st(s).pending.kind, "pay");
  const five = st(s).bank[1][0];
  assert.ok(!s.call(O, { op: "cmd", cid: s.nextCid(), ver: G(s, O).ver, cmd: { t: "pay", cards: [five] } }).error);
  const t = st(s).turn;
  assert.strictEqual(t.seat, 0);
  assert.ok(t.deadline >= s.now() + C.RULES.resumeMinMs, "다시 갈 때 15초 이상");
});
ok("「막기」를 누르면 10초를 기다리지 않고 바로 판정 → 곧바로 공격자에게 같은 10초 재방어 창", () => {
  const s = debtGame({ joanNo: 1 });
  const before = stripVol(G(s, J));
  const w = before.pending.window;
  assert.strictEqual(w.state, "defending");
  assert.strictEqual(w.endAt - w.startAt, D);
  assert.strictEqual(w.closeAt - w.endAt, GR);
  s.add(300);
  const no = st(s).hands[1].find((id) => card(id).act === "no");
  const r = s.call(O, { op: "cmd", cid: "r1", cmd: { t: "respond", answer: "no", card: no, win: G(s, O).pending.win } });
  assert.ok(!r.error, r.message);
  assert.strictEqual(G(s, J).bank[1].length, 1, "최종 판정 전 자산 이동");
  const after = G(s, J);
  assert.strictEqual(after.pending.kind, "defense");
  assert.strictEqual(after.pending.window.by, 0, "재방어 창은 공격자에게");
  assert.strictEqual(after.pending.window.state, "preparing");
  assert.strictEqual(after.pending.window.openedAt, s.now(), "재방어 창은 누른 시각부터");
  ack(s, J);
  const w2 = G(s, J).pending.window;
  assert.strictEqual(w2.endAt - w2.startAt, D, "재방어도 같은 10초");
  assert.ok(after.log.some((e) => e.type === "defenseResult" && e.answer === "no"));
});

ok("방어 카드가 없어도 같은 10초 · 만료 = 미응답 수락 · 그때서야 지불 요청", () => {
  const s = debtGame({ joanNo: 0 });
  const w = G(s, J).pending.window;
  assert.strictEqual(w.endAt - w.startAt, D);
  s.at(w.closeAt - 1);
  assert.strictEqual(G(s, O).pending.kind, "defense");
  s.add(1);
  const g2 = G(s, O);
  assert.strictEqual(g2.pending.kind, "pay");
  assert.strictEqual(g2.pending.amount, 5);
  assert.ok(g2.log.some((e) => e.type === "defenseResult" && e.auto === true));
});

ok("「받기」를 누르면 10초를 기다리지 않고 바로 판정 · 두 번 눌러도 한 번만 · 그 뒤 응답은 거절", () => {
  const s = debtGame({ joanNo: 1 });
  s.add(10);
  const acc = { op: "cmd", cid: "acc", cmd: { t: "respond", answer: "accept", win: G(s, O).pending.win } };
  assert.ok(!s.call(O, acc).error);
  const g = G(s, J);
  assert.strictEqual(g.pending.kind, "pay");
  assert.ok(g.log.some((e) => e.type === "defenseResult" && e.answer === "accept" && !e.auto));
  assert.ok(!s.call(O, acc).error, "같은 명령을 다시 보내도 오류 없음");
  assert.strictEqual(G(s, J).ver, g.ver, "다시 보낸 명령이 판을 바꿈");
  assert.strictEqual(s.call(O, { op: "cmd", cid: "late", cmd: { t: "respond", answer: "accept" } }).error, "late");
});
ok("재방어도 「받기」면 바로 끝 → 거래거부 한 번이면 공격 취소", () => {
  const s = debtGame({ joanNo: 1, junhoNo: 1 });
  const no = st(s).hands[1].find((id) => card(id).act === "no");
  s.call(O, { op: "cmd", cid: "b1", cmd: { t: "respond", answer: "no", card: no } });
  ack(s, J); s.add(20);
  assert.ok(!s.call(J, { op: "cmd", cid: "b2", cmd: { t: "respond", answer: "accept" } }).error);
  const g = G(s, O);
  assert.strictEqual(g.pending, null);
  assert.ok(g.log.some((e) => e.type === "cancelled"));
});

ok("재방어 반복: 거래거부 ↔ 거래거부 → 최종 판정 후에만 자산 이동 · 은행 우선 · 잔돈 없음", () => {
  const s = debtGame({ joanNo: 2, junhoNo: 1 });
  const nos1 = st(s).hands[1].filter((id) => card(id).act === "no");
  const nos0 = st(s).hands[0].filter((id) => card(id).act === "no");
  s.call(O, { op: "cmd", cid: "n1", cmd: { t: "respond", answer: "no", card: nos1[0] } });
  ack(s, J);
  s.call(J, { op: "cmd", cid: "n2", cmd: { t: "respond", answer: "no", card: nos0[0] } });
  assert.strictEqual(G(s, O).pending.window.by, 1);
  ack(s, O);
  s.call(O, { op: "cmd", cid: "n3", cmd: { t: "respond", answer: "no", card: nos1[1] } });
  assert.strictEqual(G(s, J).bank[1].length, 1); // 조안 두 번째 거래거부 확정 → 준호 창(카드 없음, ACK 도 없음)
  s.add(ACK + D + GR); // ACK 없으면 2초 뒤 강제 시작 → 미응답 = 수락 → 거래거부 3번(홀수) → 공격 취소
  const g = G(s, J);
  assert.strictEqual(g.pending, null);
  assert.ok(g.log.some((e) => e.type === "cancelled"));
  assert.ok(g.log.some((e) => e.type === "defenseStart" && e.forced === true));
  assert.strictEqual(g.bank[1].length, 1, "취소됐는데 돈이 움직임");
  assert.strictEqual(g.discardCount, 4);
});

ok("지불: 은행 먼저 · 모자라면 거절 · 잔돈 없음(초과 지불 몰수)", () => {
  const s = debtGame({ joanNo: 0 });
  s.at(G(s, J).pending.window.closeAt);
  const g = G(s, O);
  const five = g.bank[1][0];
  // 조안 필드에 부동산 하나 넣어 은행 우선 확인
  const doc = s.raw();
  const prop = doc.room.game.deck.find((id) => card(id).kind === "prop");
  doc.room.game.deck.splice(doc.room.game.deck.indexOf(prop), 1);
  doc.room.game.field[1].push({ id: "gx", color: card(prop).color, cards: [prop], house: null, hotel: null });
  load(s, doc);
  assert.strictEqual(s.call(O, { op: "cmd", cid: "p0", ver: G(s, O).ver, cmd: { t: "pay", cards: [prop] } }).error, "bank_first");
  assert.strictEqual(s.call(O, { op: "cmd", cid: "p1", ver: G(s, O).ver, cmd: { t: "pay", cards: [] } }).error, "short");
  const r = s.call(O, { op: "cmd", cid: "p2", ver: G(s, O).ver, cmd: { t: "pay", cards: [five] } });
  assert.ok(!r.error, r.message);
  const g2 = G(s, J);
  assert.ok(g2.bank[0].includes(five));
  assert.strictEqual(g2.pending, null);
});

// ---------- Part 1.5: 방어 프로토콜 ----------
ok("ACK 지연 100/300/500/1000/2000ms · 누락: 시작 = ACK 받은 서버 시각(최대 2초), 방어 시간은 늘 10초", () => {
  for (const delay of [100, 300, 500, 1000, 2000, 2500, null]) {
    const s = debtGame({ joanNo: 0, noAck: true });
    assert.strictEqual(G(s, J).pending.window.state, "preparing");
    if (delay != null) { s.at(T0 + delay); ack(s, O); }
    else s.at(T0 + ACK);
    const w = G(s, J).pending.window;
    assert.strictEqual(w.state, "defending", "delay " + delay);
    assert.strictEqual(w.startAt, T0 + Math.min(delay == null ? ACK : delay, ACK), "delay " + delay);
    assert.strictEqual(w.endAt - w.startAt, D);
    assert.strictEqual(w.closeAt - w.endAt, GR);
  }
});

ok("ACK · 응답 중복은 한 번만 · 다른 사람의 ACK 는 무시 · 응답이 곧 ACK", () => {
  const s = debtGame({ joanNo: 1, noAck: true });
  ack(s, J); // 공격자의 ACK — 무시
  assert.strictEqual(G(s, J).pending.window.state, "preparing");
  s.add(150);
  const v0 = G(s, J).ver;
  ack(s, O); ack(s, O);
  assert.strictEqual(G(s, J).ver, v0 + 1, "ACK 두 번에 ver 가 두 번 오름");
  const s2 = debtGame({ joanNo: 1, noAck: true });
  s2.add(400);
  const no = st(s2).hands[1].find((id) => card(id).act === "no");
  assert.ok(!s2.call(O, { op: "cmd", cid: "q1", cmd: { t: "respond", answer: "no", card: no } }).error);
  assert.strictEqual(s2.call(O, { op: "cmd", cid: "q2", cmd: { t: "respond", answer: "accept" } }).error, "not_turn");   // 이미 판정돼 공격자 창
  assert.ok(G(s2, J).log.some((e) => e.type === "defenseStart" && e.startAt === T0 + 400));
});

ok("마감 직전 입력: 서버 수신이 마감+유예 전이면 인정, 지연돼 그 뒤 도착하면 거절 (기기 클릭 시각은 안 믿음)", () => {
  for (const [arrive, okExpected] of [[D - 1, true], [D + GR - 1, true], [D + GR, false], [D + 1000, false], [D + 2000, false]]) {
    const s = debtGame({ joanNo: 1 });
    const w = G(s, J).pending.window;
    const no = st(s).hands[1].find((id) => card(id).act === "no");
    s.at(w.startAt + arrive);
    const r = s.call(O, { op: "cmd", cid: "x", cmd: { t: "respond", answer: "no", card: no, clickAt: w.startAt + 100 } });
    assert.strictEqual(!r.error, okExpected, "도착 " + arrive + "ms: " + (r.error || "인정"));
  }
});

ok("중복 공격 막기: 같은 cid 는 한 번 · 방어 중 새 공격은 대기", () => {
  const { s, doc } = scenario(({ g, take }) => {
    g.hands[0] = take((c) => c.act === "debt", 2);
    g.hands[1] = take((c) => c.kind === "cash", 2);
  });
  load(s, doc);
  const [d1, d2] = st(s).hands[0];
  const ver = G(s, J).ver;
  const req = { op: "cmd", cid: "atk-1", ver, cmd: { t: "play", card: d1, as: "action" } };
  assert.ok(!s.call(J, req).error);
  assert.ok(s.call(J, req).dup);
  assert.strictEqual(st(s).turn.plays, 1);
  assert.strictEqual(s.call(J, { op: "cmd", cid: "atk-2", ver: G(s, J).ver, cmd: { t: "play", card: d2, as: "action" } }).error, "wait");
});

ok("서버 타이머: 두 기기가 아무 요청도 안 해도 만료 처리 (system tick)", () => {
  const s = debtGame({ joanNo: 0, noAck: true });
  const doc = s.raw();
  assert.strictEqual(C.nextDue(doc), T0 + ACK);
  let r = C.handle(doc, { system: true }, { op: "tick" }, T0 + ACK, ALLOWED, 1);
  assert.ok(r.changed);
  const due = C.nextDue(doc);
  assert.strictEqual(due, T0 + ACK + D + GR);
  r = C.handle(doc, { system: true }, { op: "tick" }, due, ALLOWED, 1);
  assert.ok(r.changed);
  assert.strictEqual(doc.room.game.pending.kind, "pay");
  assert.strictEqual(C.handle(doc, { system: true }, { op: "tick" }, due + 5, ALLOWED, 1).changed, false);
});

ok("오프라인 뒤 늦게 도착한 명령은 실행 안 함(stale)", () => {
  const s = started(5);
  s.at(5_000_000);
  const r = s.call(J, { op: "cmd", cid: "old1", at: 5_000_000 - C.RULES.staleMs - 1, ver: G(s, J).ver, cmd: { t: "pick", slot: 0 } });
  assert.strictEqual(r.error, "stale");
  assert.ok(!s.call(J, { op: "cmd", cid: "new1", at: 5_000_000 - 800, ver: G(s, J).ver, cmd: { t: "pick", slot: 0 } }).error);
});

ok("연출 이벤트: eventId · seq 순서 · serverTime · actor · payload · playAt · duration, 방어 이벤트 우선", () => {
  const s = debtGame({ joanNo: 0 });
  const log = G(s, J).log;
  const ids = new Set();
  log.forEach((e, k) => {
    assert.ok(e.eventId && !ids.has(e.eventId)); ids.add(e.eventId);
    if (k) assert.ok(e.seq > log[k - 1].seq);
    assert.strictEqual(typeof e.serverTime, "number");
    assert.ok(e.playAt >= e.serverTime && typeof e.duration === "number" && e.payload);
  });
  assert.ok(log.some((e) => e.type === "attack" && e.actor === 0));
  assert.ok(log.filter((e) => /^defense/.test(e.type)).every((e) => e.priority === "high"));
});

ok("저장 분리: 공개(pub)에는 손패 · 덱 · 난수 · 응답이 없고, 비공개(priv)는 그 사람 것만", () => {
  const s = debtGame({ joanNo: 1 });
  const no = st(s).hands[1].find((id) => card(id).act === "no");
  s.call(O, { op: "cmd", cid: "z", cmd: { t: "respond", answer: "no", card: no } });
  const doc = s.raw(), sp = C.split(doc, s.now()), raw = doc.room.game;
  const pub = JSON.stringify(sp.pub);
  assert.ok(!/"hand"|"deck"|"rng"|"hands"|"resp"|"cids"/.test(pub));
  const handIn = (txt, ids) => ids.some((id) => new RegExp(`"hand":\\[[^\\]]*\\b${id}\\b`).test(txt));
  assert.ok(!handIn(JSON.stringify(sp.priv[J.email]), raw.hands[1].filter((id) => !raw.hands[0].includes(id))));
  assert.deepStrictEqual(sp.priv[O.email].hand, raw.hands[1]);
  // pub + priv 를 합치면 예전 화면과 같음
  assert.deepStrictEqual(C.assemble(sp.pub, sp.priv[O.email], O, s.now()), C.roomView(doc, O, s.now()));
});

// ---------- 모의 경기: 두 계정 · 무작위 합법 수 · 매 수마다 덱 보존 · 비공개 확인 ----------
function privacyCheck(raw, v, seat) {
  const txt = JSON.stringify(v);
  assert.ok(!/"deck"|"rng"|"hands"|"values":\[\d/.test(txt) || v.first.firstSeat != null, "숨긴 값이 보임");
  assert.ok(!txt.includes('"rng"') && !txt.includes('"deck"') && !txt.includes('"hands"'));
  assert.deepStrictEqual(v.hand, raw.hands[seat]);
  const opp = raw.hands[1 - seat];
  // 상대 손패 카드 번호는 내 화면의 손패 · 내 몫 이벤트에 없어야 함
  v.log.forEach((e) => { if (e.mine) assert.ok(!(e.mine.cards || []).some((id) => opp.includes(id)) || e.mine.seat === seat); });
  assert.ok(!v.log.some((e) => e.priv), "다른 사람 몫 이벤트가 그대로 나감");
}

function bot(s, u, seat, rng) {
  const g = G(s, u);
  if (g.phase !== "play") return false;
  if(g.turn?.reserve?.until>s.now()) return false;
  const p = g.pending;
  const send = (c) => s.call(u, { op: "cmd", cid: s.nextCid(), ver: g.ver, cmd: c });
  if(p && ["opening","draft"].includes(p.kind)){
    if(p.by!==seat) return false;
    const result=send({t:"choose",cards:p.cards.slice(0,p.kind==="draft"?2:1)});
    assert.ok(!result.error,result.message);
    return true;
  }
  if (p && p.kind === "defense") {
    if (p.window.by !== seat || p.window.answer) return false;
    const no = g.hand.find((id) => card(id).act === "no");
    const r = rng();
    if (r < 0.3) return false; // 응답 안 함 → 만료 수락
    send(no != null && r < 0.7 ? { t: "respond", answer: "no", card: no } : { t: "respond", answer: "accept" });
    return true;
  }
  if (p && p.kind === "auction") {
    if (p.myBid != null || p.done[seat]) return false;
    if (rng() < 0.2) return false; // 입찰 안 함 → 마감에 $0
    const max = g.bank[seat].reduce((a, id) => a + card(id).value, 0);
    const r = send({ t: "bid", amount: Math.floor(rng() * (max + 1)), id: p.id });
    assert.ok(!r.error, "입찰 실패: " + r.message);
    return true;
  }
  if (p && p.kind === "pay") {
    if (p.from !== seat) return false;
    const a = p.assets, pick = [];
    let tot = 0;
    for (const id of a.bank.slice().sort((x, y) => card(y).value - card(x).value)) { if (tot >= p.amount) break; pick.push(id); tot += card(id).value; }
    if (tot < p.amount) for (const id of a.field) { if (tot >= p.amount) break; pick.push(id); tot += card(id).value; }
    if (tot < p.amount) { pick.length = 0; pick.push(...a.bank, ...a.field); }
    const r = send({ t: "pay", cards: pick });
    assert.ok(!r.error, "지불 실패: " + r.message);
    return true;
  }
  if (!g.turn || g.turn.seat !== seat) return false;
  if (g.turn.left > 0) {
    const tries = [];
    const wildColor=()=>{
      const colors=C.modeOf(g).colors;
      if(g.economy && process.env.CAPITAL_STRATEGY==="develop"){
        const open=k=>g.field[seat].filter(x=>x.color===k&&!x.complete).length;
        return colors.slice().sort((a,b)=>open(b)-open(a))[0];
      }
      return colors[Math.floor(rng()*colors.length)];
    };
    const opp = 1 - seat;
    const oppIncomplete = g.field[opp].filter((x) => !x.complete).flatMap((x) => x.cards);
    const myIncomplete = g.field[seat].filter((x) => !x.complete).flatMap((x) => x.cards);
    for (const id of g.hand) {
      const c = card(id);
      if (c.kind === "prop") tries.push({ t: "play", card: id, as: "prop" });
      if (c.kind === "wild") tries.push({ t: "play", card: id, as: "prop", color: c.colors === "*" ? wildColor() : c.colors[Math.floor(rng() * 2)] });
      if (c.kind === "cash") tries.push({ t: "play", card: id, as: "bank" });
      if (c.kind === "rent") for (const gr of g.field[seat]) { const dbl = g.hand.filter((d) => card(d).act === "double").slice(0, g.turn.left - 1); tries.push({ t: "play", card: id, as: "action", color: gr.color, doubles: rng() < 0.5 ? dbl : [] }); }
      if (c.kind === "action") {
        if (c.act === "demolish") { if (oppIncomplete.length) tries.push({ t: "play", card: id, as: "action", take: oppIncomplete[0] }); for (const gr of g.field[opp].filter((x) => x.house != null)) tries.push({ t: "play", card: id, as: "action", group: gr.id }); }
        if (c.act === "draw2" || c.act === "debt" || c.act === "bday" || c.act === "auction" || c.act === "guard") tries.push({ t: "play", card: id, as: "action" });
        if (c.act === "steal" && oppIncomplete.length) tries.push({ t: "play", card: id, as: "action", take: oppIncomplete[0] });
        if (c.act === "swap" && oppIncomplete.length && myIncomplete.length) tries.push({ t: "play", card: id, as: "action", give: myIncomplete[0], take: oppIncomplete[0] });
        if (c.act === "buyout") for (const gr of g.field[opp].filter((x) => x.complete)) tries.push({ t: "play", card: id, as: "action", group: gr.id });
        if (c.act === "house" || c.act === "hotel") for (const gr of g.field[seat]) tries.push({ t: "play", card: id, as: "action", group: gr.id });
        if (c.act !== "no") tries.push({ t: "play", card: id, as: "bank" });
      }
    }
    tries.sort(() => rng() - 0.5);
    if(g.economy && process.env.CAPITAL_STRATEGY==="develop"){
      const rank=t=>t.as==="prop"?10:t.as==="action"?(card(t.card).act==="buyout"?20:6):card(t.card).kind==="cash"?2:0;
      tries.sort((a,b)=>rank(b)-rank(a));
    }
    for (const t of tries) { const r = send(t); if (!r.error) return true; assert.notStrictEqual(r.error, "server_error", r.message); }
  }
  const extra = g.hand.length - C.modeOf(g).handLimit;
  const r = send({ t: "end", discard: extra > 0 ? g.hand.slice(0, extra) : [] });
  assert.ok(!r.error, "턴 끝 실패: " + r.message);
  return true;
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let games = 0, wins = 0, attacks = 0, nos = 0, newActs = 0;
ok("모의 경기 40판: 매 요청마다 113장 보존 · 비공개 · 끝까지(승리)", () => {
  for (let k = 1; k <= 40; k++) {
    const s = started(1000 + k);
    const rng = mulberry(k);
    const v0 = G(s, J).ver;
    s.call(J, { op: "cmd", cid: "fa", ver: v0, cmd: { t: "pick", slot: k % 5 } });
    s.call(O, { op: "cmd", cid: "fb", ver: v0, cmd: { t: "pick", slot: (k + 1) % 5 } });
    let steps = 0;
    while (steps++ < 4000) {
      const raw = st(s);
      assert.ok(C.census(raw).ok, "카드 수가 113장이 아님");
      if (raw.phase === "over") break;
      const vj = G(s, J), vo = G(s, O), now = st(s);
      privacyCheck(now, vj, 0);
      privacyCheck(now, vo, 1);
      const moved = bot(s, J, 0, rng) || bot(s, O, 1, rng);
      if (!moved) s.add(1000); // 아무도 할 일이 없으면 시계만 감 (방어 창 만료)
    }
    const fin = st(s);
    games++;
    if (fin.phase === "over") wins++;
    attacks += fin.log.filter((e) => e.type === "attack").length;
    nos += fin.log.filter((e) => e.type === "defenseResult" && e.answer === "no").length;
    newActs += fin.log.filter((e) => ["auctionResult", "auctionNone", "guard", "insured", "demolish"].includes(e.type)).length;
    // 재접속: 저장본만으로 같은 화면
    const a = JSON.stringify(G(s, J)), b = JSON.stringify(C.roomView(JSON.parse(JSON.stringify(s.raw())), J, s.now()).room.game);
    assert.strictEqual(a, b);
  }
  assert.ok(wins >= 30, "승부가 난 경기 수가 적음: " + wins);
});
console.log(`  (모의 ${games}판 · 승부 ${wins} · 마지막 이벤트 80개 기준 공격 ${attacks} · 거래거부 ${nos} · 경매/보험/철거 ${newActs})`);

ok("재접속: 새 기기(저장본만)에서 같은 손패 · 같은 방어 창 마감", () => {
  const s = debtGame({ joanNo: 1 });
  const v1 = G(s, O);
  const fresh = C.roomView(JSON.parse(JSON.stringify(s.raw())), O, s.now()).room.game;
  assert.deepStrictEqual(fresh.hand, v1.hand);
  assert.strictEqual(fresh.pending.window.deadline, v1.pending.window.deadline);
});

ok("버린 덱 재셔플 · 턴 시작 2장(빈손 5장) · 한도 초과는 골라서 버림", () => {
  const g = C.create([J, O], 42, 0);
  C.apply(g, 0, { t: "pick", slot: 0 }, 0);
  C.apply(g, 1, { t: "pick", slot: 1 }, 0);
  const a = g.turn.seat, b = 1 - a;
  assert.strictEqual(g.hands[a].length, 7);
  assert.strictEqual(C.RULES.handLimit, 8);     // 사용자 2026-12-20 「한도는 8장」
  g.hands[a].push(g.deck.pop(), g.deck.pop(), g.deck.pop()); // 10장
  g.discard = g.deck.splice(3);                 // 덱 3장만
  assert.throws(() => C.apply(g, a, { t: "end" }, 1), /2장을 골라/);
  C.apply(g, a, { t: "end", discard: g.hands[a].slice(0, 2) }, 1);
  assert.strictEqual(g.hands[a].length, 8);
  assert.strictEqual(g.hands[b].length, 7);     // 5 + 2
  assert.strictEqual(g.deck.length, 1);
  g.discard = g.discard.concat(g.hands[a]);     // 빈손이면 5장 — 덱 1장 + 재셔플
  g.hands[a] = [];
  C.apply(g, b, { t: "end" }, 2);
  assert.strictEqual(g.hands[a].length, 5);
  assert.ok(g.log.some((e) => e.type === "reshuffle"));
  assert.ok(C.census(g).ok);
});
ok("기존·장기전 부동산 화면 자료: 카드 번호 53개 모두 그림 · 금액 · 임대료가 판정 값과 같음 · 그림 파일 있음", () => {
  const A = require("../assets/js/capital-cards.js");
  const fs = require("fs"), path = require("path");
  const all = A.all(C);
  const props = C.CARDS.map((c, id) => [c, id]).filter(([c]) => c.kind === "prop");
  assert.strictEqual(props.length, 53);
  assert.strictEqual(new Set(props.map(([, id]) => all[id] && all[id].id)).size, 53, "중복 또는 빠진 그림");
  props.forEach(([c, id]) => {
    const a = all[id];
    assert.strictEqual(a.set.value, c.value, "금액 충돌 " + a.id);
    assert.deepStrictEqual(a.rents, C.rents({economy:c.tile!=null},c.color), "임대료 충돌 " + a.id);
    assert.ok(fs.existsSync(path.join(__dirname, "..", a.img)), "그림 없음 " + a.img);
  });
  const src = JSON.parse(fs.readFileSync(path.join(__dirname, "../assets/data/capital/cards.json"), "utf8"));
  src.forEach((x) => { const a = Object.values(all).find((y) => y.id === x.id); assert.ok(a && a.landmark === x.landmark && a.title === x.title, "cards.json 과 다름 " + x.id); });
  assert.strictEqual(C.COLORS.A.name, "빈");
  assert.strictEqual(C.COLORS.B.name, "루체른");
});
ok("전체 177장 매핑(manifest): 모든 카드에 디자인 하나 · 중복은 같은 에셋 · 이름 kebab-case · 그림 파일 있음 · 렌트 색/대상 · 와일드 임대료 = 엔진", () => {
  const fs = require("fs"), path = require("path");
  const A = require("../assets/js/capital-cards.js"), m = A.manifest(C);
  assert.strictEqual(m.total, 177);
  assert.ok(m.cards.every(Boolean), "디자인 없는 카드");
  assert.strictEqual(Object.values(m.designs).filter((d) => d.kind !== "back").reduce((a, d) => a + d.count, 0), 177);
  assert.strictEqual(m.unique, 93, "앞면 92 + 뒷면 1 (경매 제외)");
  Object.values(m.designs).forEach((d) => {
    assert.ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.key), "kebab-case 아님 " + d.key);
    [].concat(d.asset || []).forEach((f) => assert.ok(fs.existsSync(path.join(__dirname, "..", f)), "에셋 없음 " + f));
    if (d.status !== "temp" && d.kind !== "back") assert.ok(d.kind === "money" || (d.status === "coded" && ["rent","rent-all"].includes(d.kind)) || d.asset, "확정인데 에셋 없음 " + d.key);
  });
  const nRent = C.CARDS.filter((c) => c.kind === "rent" && c.colors !== "*");
  assert.strictEqual(nRent.length, 16);
  assert.ok(nRent.every((c) => c.value === 1));
  assert.deepStrictEqual([...new Set(nRent.map((c) => c.colors))].sort(), ["AB", "CD", "EF", "GH", "IJ", "KL", "KN", "MN"]);
  const allRent = C.CARDS.filter((c) => c.kind === "rent" && c.colors === "*");
  assert.ok(allRent.length === 5 && allRent.every((c) => c.value === 3));
  assert.ok(/모든 상대/.test(A.RENT.desc) && /상대 한 명/.test(A.ALL_RENT.desc), "렌트 대상 문구");
  assert.strictEqual(A.RENT.target, "모든 상대"); assert.strictEqual(A.ALL_RENT.target, "상대 1명");
  // 와일드: 반쪽 임대료는 엔진 COLORS 를 그대로 그림 · 만능 와일드는 지불 불가 문구와 규칙이 같음
  assert.strictEqual(C.RULES.rainbowPayable, false);
  assert.ok(/지불에는 쓸 수 없/.test(A.ALL_WILD.desc));
  C.CARDS.forEach((c, id) => { if (c.kind === "cash") assert.ok(A.MONEY[c.value], "돈 색 없음 $" + c.value); assert.ok(A.name(C, id), "이름 없음 " + id); });
  assert.ok(fs.existsSync(path.join(__dirname, "..", A.BACK.img)));
});
/* ---------- 새 액션 3종: 경매 · 보험 · 철거 (사용자 2026-12-20) ---------- */
const propsOf = (k, n) => (c) => c.kind === "prop" && c.color === k;
ok("보험: 깔아 두면 강탈 · 철거를 한 번 막고 사라짐(방어 창 없음) · 두 번째 공격은 평소처럼 · 한 장까지만", () => {
  const { s, doc } = scenario(({ g, take }) => {
    g.hands[0] = take((c) => c.act === "steal", 2).concat(take((c) => c.act === "guard", 2));
    g.guard = [[], take((c) => c.act === "guard", 0)];
    g.field[1] = [{ id: "gx", color: "C", cards: take(propsOf("C"), 2), house: null, hotel: null }];
  });
  // 조안 앞에 보험 한 장 깔기(시나리오: 준호 손의 보험 한 장을 조안 앞으로)
  const gd = doc.room.game.hands[0].splice(2, 1)[0];
  doc.room.game.guard = [[], [gd]];
  load(s, doc);
  s.at(T0);
  const [s1, s2] = st(s).hands[0].filter((id) => card(id).act === "steal");
  const target = st(s).field[1][0].cards[0];
  assert.deepStrictEqual(G(s, J).guard[1], [gd], "보험은 둘 다 볼 수 있음");
  assert.ok(!cmd(s, J, { t: "play", card: s1, as: "action", take: target }).error);
  let g = st(s);
  assert.strictEqual(g.pending, null, "보험이 막으면 방어 창 없음");
  assert.strictEqual(g.field[1][0].cards.length, 2, "부동산 그대로");
  assert.deepStrictEqual(g.guard[1], [], "보험은 사라짐");
  assert.ok(g.discard.includes(gd) && g.discard.includes(s1));
  assert.ok(g.log.some((e) => e.type === "insured" && e.seat === 1 && e.card === gd && e.attackCard === s1));
  assert.ok(!cmd(s, J, { t: "play", card: s2, as: "action", take: target }).error);
  assert.strictEqual(st(s).pending.kind, "defense", "보험이 없으면 평소 공격");
  assert.ok(C.census(st(s)).ok);
});
ok("보험: 내 앞에 한 장까지 · 임대료 · 청구도 방어", () => {
  const { s, doc } = scenario(({ g, take }) => {
    g.hands[0] = take((c) => c.act === "guard", 2);
    g.hands[1] = [];
  });
  load(s, doc);
  const [a, b] = st(s).hands[0];
  assert.ok(!cmd(s, J, { t: "play", card: a, as: "action" }).error);
  assert.deepStrictEqual(st(s).guard[0], [a]);
  assert.strictEqual(cmd(s, J, { t: "play", card: b, as: "action" }).error, "bad_move");
  assert.ok(!cmd(s, J, { t: "play", card: b, as: "bank" }).error, "은행에는 넣을 수 있음");
  assert.ok(C.RULES.insured.rent && C.RULES.insured.debt && C.RULES.insured.bday);
  assert.strictEqual(st(s).turn.plays, 2);
});
ok("철거: 미완성 세트의 부동산 한 장 → 버린 덱 · 완성 세트는 건물만(호텔부터) · 거래거부로 막을 수 있음", () => {
  const { s, doc } = scenario(({ g, take }) => {
    g.hands[0] = take((c) => c.act === "demolish", 2);
    g.hands[1] = [];
    const fz = take(propsOf("F"), 3), bl = take((c) => c.act === "house", 1).concat(take((c) => c.act === "hotel", 1));
    g.field[1] = [{ id: "gd", color: "D", cards: take(propsOf("D"), 2), house: null, hotel: null }, { id: "gf", color: "F", cards: fz, house: bl[0], hotel: bl[1] }];
  });
  load(s, doc);
  s.at(T0);
  const [d1, d2] = st(s).hands[0];
  const g0 = st(s), dCard = g0.field[1][0].cards[0], fCard = g0.field[1][1].cards[0], hotel = g0.field[1][1].hotel, house = g0.field[1][1].house;
  assert.strictEqual(cmd(s, J, { t: "play", card: d1, as: "action", take: fCard }).error, "bad_move", "완성 세트의 부동산은 못 부숨");
  assert.ok(!cmd(s, J, { t: "play", card: d1, as: "action", take: dCard }).error);
  assert.strictEqual(st(s).pending.kind, "defense", "대인 공격 → 10초 방어 창");
  assert.ok(!ack(s, O).error);
  s.at(T0 + ACK + D + GR + 50); s.call(J, { op: "state" });
  let g = st(s);
  assert.strictEqual(g.pending, null);
  assert.strictEqual(g.field[1][0].cards.length, 1);
  assert.ok(g.discard.includes(dCard), "부서진 카드는 버린 덱으로");
  assert.ok(g.log.some((e) => e.type === "demolish" && e.card === dCard));
  assert.ok(!cmd(s, J, { t: "play", card: d2, as: "action", group: "gf" }).error);
  assert.strictEqual(st(s).pending.action.building, "hotel");
  assert.ok(!ack(s, O).error);
  s.at(s.now() + D + GR + 50); s.call(J, { op: "state" });
  g = st(s);
  const gf = g.field[1].find((x) => x.id === "gf");
  assert.strictEqual(gf.hotel, null); assert.strictEqual(gf.house, house, "호텔부터");
  assert.ok(g.discard.includes(hotel));
  assert.ok(C.census(g).ok);
});
// 경매 시험은 경매를 덱에서 뺀 동안 쉼(사용자 2026-12-20 「다음에 넣자」) — 다시 넣을 때 PR #228 의 시험을 되살릴 것.
ok("승패 기록(v6.1): 끝난 순간 한 번만 · 닫고 새로 해도 쌓임 · 예전 기록으로 처음 값", () => {
  const s = started(5);
  const ver = G(s, J).ver;
  s.call(J, { op: "cmd", cid: "p1", ver, cmd: { t: "pick", slot: 0 } });
  s.call(O, { op: "cmd", cid: "p2", ver, cmd: { t: "pick", slot: 1 } });
  assert.ok(!cmd(s, O, { t: "resign" }).error);
  let v = V(s, J);
  assert.deepStrictEqual(v.stats[J.email], { w: 1, l: 0 });
  assert.deepStrictEqual(v.stats[O.email], { w: 0, l: 1 });
  V(s, O); V(s, J);   // 다시 읽어도 늘지 않음
  s.call(J, { op: "close", cid: "x1" });
  assert.strictEqual(V(s, O).stats[J.email].w, 1);
  // 기록 칸이 없던 저장본: 지난 경기 목록으로 처음 값
  const doc = { room: null, past: [{ result: "win", host: J.email, guest: O.email, winner: O.email }, { result: "declined", host: J.email, guest: O.email, winner: null }] };
  const r = C.handle(doc, J, { op: "state" }, 1, ALLOWED, 1);
  assert.deepStrictEqual(r.view.stats[O.email], { w: 1, l: 0 });
  assert.deepStrictEqual(r.view.stats[J.email], { w: 0, l: 1 });
});

console.log(`통과 ${pass}개`);

// ---------- Apps Script 서버 흉내: Code.gs 를 그대로 읽어 capital_ (속성 나눠 저장 · 캐시 · 잠금) ----------
{
  const fs = require("fs"), vm = require("vm");
  const props = new Map(), cache = new Map();
  const ctx = {
    console, Math, Date, JSON,
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => (props.has(k) ? props.get(k) : null),
      setProperties: (o) => Object.keys(o).forEach((k) => { assert.ok(String(o[k]).length * 3 <= 9216, "속성 한 칸이 9KB 를 넘음"); props.set(k, String(o[k])); }),
      deleteProperty: (k) => props.delete(k) }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k) || null, put: (k, v) => cache.set(k, v), remove: (k) => cache.delete(k) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    UrlFetchApp: { fetch: (url, o) => { pushes.push({ url, body: JSON.parse(o.payload), method: o.method }); return { getResponseCode: () => 200 }; } },
  };
  const pushes = [];
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + "/../apps-script/Code.gs", "utf8") + "\n;this.capital_ = capital_; this.CONFIG = CONFIG;", ctx);
  ctx.CONFIG.ALLOWED_EMAILS = ALLOWED;
  ok("Apps Script 서버 흉내: 초대 → 수락 → 선공 → 캐시 지워도(재시작) 같은 판 · 덱/손패는 응답에 없음", () => {
    const call = (u, p) => ctx.capital_(p, u);
    assert.ok(call(J, { op: "invite", cid: "s1" }).ok);
    assert.ok(call(O, { op: "accept", cid: "s2" }).ok);
    let v = call(J, { op: "state" }).capital.room.game;
    assert.ok(call(J, { op: "cmd", cid: "s3", ver: v.ver, cmd: { t: "pick", slot: 0 } }).ok);
    assert.ok(call(O, { op: "cmd", cid: "s4", ver: v.ver, cmd: { t: "pick", slot: 0 } }).code === "taken");
    assert.ok(call(O, { op: "cmd", cid: "s5", ver: v.ver, cmd: { t: "pick", slot: 3 } }).ok);
    const dup = call(O, { op: "cmd", cid: "s5", ver: v.ver, cmd: { t: "pick", slot: 3 } });
    assert.ok(dup.ok && dup.dup);
    const a = JSON.stringify(call(O, { op: "state" }).capital.room.game.hand);
    cache.clear(); // 캐시가 사라져도 속성 저장본에서 다시
    const b = JSON.stringify(call(O, { op: "state" }).capital.room.game.hand);
    assert.strictEqual(a, b);
    assert.ok(Number(props.get("capital_n")) >= 1);
    const txt = JSON.stringify(call(J, { op: "state" }));
    assert.ok(!txt.includes('"deck"') && !txt.includes('"rng"') && !txt.includes('"hands"'));
    v = call(J, { op: "state" }).capital.room.game;
    const bad = call(J, { op: "cmd", cid: "s6", ver: v.ver - 1, cmd: { t: "end" } });
    assert.strictEqual(bad.code, "conflict");
    assert.ok(bad.capital && bad.capital.room.game.ver === v.ver);
    assert.strictEqual(call(X, { op: "state" }).code, "forbidden");
  });
  ok("무료 실시간: 비밀값 없으면 Firebase 에 안 씀(live=false) · 있으면 공개/사람별/이벤트를 한 번에 · 상대 손패 · 덱은 안 보냄", () => {
    const call = (u, p) => ctx.capital_(p, u);
    let r = call(J, { op: "state" });
    assert.strictEqual(r.live, false);
    assert.strictEqual(pushes.length, 0);
    props.set("CAPITAL_FB_URL", "https://x.firebasedatabase.app/");
    props.set("CAPITAL_FB_SECRET", "sec");
    r = call(J, { op: "hello", sid: "dev-1" });
    assert.ok(r.ok && r.live === true);
    assert.strictEqual(pushes.length, 1);
    const p0 = pushes[0];
    assert.strictEqual(p0.method, "patch");
    assert.strictEqual(p0.url, "https://x.firebasedatabase.app/.json?auth=sec");
    const kJ = "capital/game/priv/" + J.email.replace(/\./g, ","), kO = "capital/game/priv/" + O.email.replace(/\./g, ",");
    assert.ok(p0.body["capital/game/pub"] && p0.body[kJ] && p0.body[kO]);
    assert.strictEqual(JSON.parse(p0.body[kJ]).sid, "dev-1");
    const handO = JSON.stringify(call(O, { op: "state" }).capital.room.game.hand);
    assert.ok(!p0.body["capital/game/pub"].includes('"deck"') && !p0.body["capital/game/pub"].includes(handO.slice(1, -1)));
    assert.ok(!p0.body[kJ].includes(handO.slice(1, -1)), "준호 몫에 조안 손패");
    const g = call(J, { op: "state" }).capital.room.game;
    pushes.length = 0;
    // 같은 계정 다른 기기(sid 다름)는 거절, 지금 기기는 됨 → 새 이벤트만 보냄
    assert.strictEqual(call(J, { op: "cmd", sid: "dev-0", cid: "p1", ver: g.ver, cmd: { t: "end", discard: [] } }).code, "other_session");
    const me = g.turn.seat === 0 ? J : O;
    if (me === O) call(O, { op: "hello", sid: "dev-o" });
    pushes.length = 0;
    const g2 = call(me, { op: "state" }).capital.room.game;
    const disc = g2.hand.length > C.RULES.handLimit ? g2.hand.slice(0, g2.hand.length - C.RULES.handLimit) : [];
    r = call(me, { op: "cmd", sid: me === J ? "dev-1" : "dev-o", cid: "p2", ver: g2.ver, cmd: { t: "end", discard: disc } });
    assert.ok(r.ok, r.error);
    const ev = Object.keys(pushes[0].body).filter((k) => k.startsWith("capital/game/events/"));
    assert.ok(ev.length >= 1 && ev.every((k) => /\/\d{9}$/.test(k)), "이벤트 키");
    ev.forEach((k) => { const e = JSON.parse(pushes[0].body[k]); assert.ok(e.seq > g2.seq && e.eventId && "playAt" in e); });
    props.delete("CAPITAL_FB_URL"); props.delete("CAPITAL_FB_SECRET");
  });
  console.log(`통과 ${pass}개 (서버 흉내 포함)`);
}

ok("기본형 · 장기전 초대와 손패, 서버 판정, 덱 보존",()=>{
  for(const mode of ["classic","long"]){
    const s=server(), long=mode==="long";
    assert.ok(!s.call(J,{op:"invite",mode,cid:"mi"}).error);
    assert.strictEqual(V(s,O).room.mode,mode);
    s.call(O,{op:"accept",mode:long?"classic":"long",cid:"ma"});
    const g=st(s);
    assert.strictEqual(g.mode,mode);
    assert.strictEqual(g.deck.length,long?148:113);
    assert.strictEqual(g.deck.filter(id=>card(id).act==="guard").length,long?3:4);
    assert.strictEqual(C.modeOf(g).setsToWin,long?5:3);
    C.apply(g,0,{t:"pick",slot:0},0); C.apply(g,1,{t:"pick",slot:1},0);
    if(long){
      const first=g.first.firstSeat;
      assert.strictEqual(g.pending.by,1-first);
      assert.strictEqual(new Set(g.pending.cards.map(id=>card(id).color)).size,3);
      for(const seat of [1-first,first]) C.apply(g,seat,{t:"choose",cards:g.pending.cards.slice(0,1)},1);
      assert.deepStrictEqual(g.field.map(f=>f.length),[1,1]);
      assert.deepStrictEqual(g.hands.map(h=>h.length),[5,5]);
      assert.ok(!C.view(g,1-first,2).pending.cards);
      assert.deepStrictEqual(C.view(g,first,2).pending.cards,g.pending.cards);
      const [x,y,z]=g.pending.cards;
      for(const cards of [[x],[x,x],[x,y,z]]) assert.throws(()=>C.apply(g,first,{t:"choose",cards},2));
      C.apply(g,first,{t:"choose",cards:[x,z]},3);
      assert.deepStrictEqual(g.hands[first].slice(-2),[x,z]);
      assert.strictEqual(C.view(g,1-first,3).discardTop,null);
      assert.strictEqual(g.turn.deadline,3+C.RULES.turnMs);
    }
    assert.strictEqual(g.hands[g.turn.seat].length,7);
    assert.ok(C.census(g).ok);
  }
});
ok("보험: 4배 임대료와 두 종류 청구를 한 번만 막고 미사용 시 만료",()=>{
  for(const kind of ["rent","debt","bday","expiry"]){
    const {s,doc}=scenario(({g,take})=>{
      g.hands[0]=kind==="expiry"?[]:take(c=>kind==="rent"?c.kind==="rent"&&c.colors==="*":c.act===kind,1).concat(take(c=>c.act==="double",2));
      g.guard=[[],take(c=>c.act==="guard",1)];
      g.field[0]=[{id:"fa",color:"A",cards:take(propsOf("A"),1),house:null,hotel:null}];
    });
    load(s,doc);
    const [id,...doubles]=st(s).hands[0];
    const r=cmd(s,J,kind==="expiry"?{t:"end"}:{t:"play",card:id,as:"action",color:"A",doubles:kind==="rent"?doubles:[]});
    assert.ok(!r.error,r.error);
    assert.strictEqual(st(s).pending,null);
    assert.strictEqual(st(s).guard[1].length,0);
    assert.ok(C.census(st(s)).ok);
  }
});

ok("장기전 4세트는 계속, 5세트는 승리. 기본형 만능은 장기전 도시 금지",()=>{
  for(const n of [4,5,0]){
    const g=C.create([J,O],37,0,"test",n?"long":"classic");
    C.apply(g,0,{t:"pick",slot:0},0);C.apply(g,1,{t:"pick",slot:1},0);
    if(n) {g.deck.push(...g.pending.cards);g.pending=null;}
    const a=g.turn.seat;
    g.deck.push(...g.hands[0],...g.hands[1]);g.hands=[[],[]];
    if(!n){
      const id=g.deck.splice(g.deck.findIndex(i=>card(i).kind==="wild"&&card(i).colors==="*"),1)[0];
      g.hands[a].push(id);
      assert.throws(()=>C.apply(g,a,{t:"play",card:id,as:"prop",color:"K"},1),/색/);
      continue;
    }
    for(const color of "KNABC".slice(0,n)){
      const cards=g.deck.filter(i=>card(i).color===color).slice(0,C.rents(g,color).length);
      g.deck=g.deck.filter(i=>!cards.includes(i));
      g.field[a].push({long2:true,shortSet:true,id:"s"+color,color,cards,house:null,hotel:null});
    }
    const target=g.field[a].at(-1),id=target.cards.pop();g.hands[a].push(id);
    C.apply(g,a,{t:"play",card:id,as:"prop",group:target.id},1);
    // 5세트를 채워도 상대의 한 턴을 기다림(사용자 2026-12-22 「시타델처럼」) — 지키면 승리
    assert.strictEqual(g.phase,"play");
    assert.strictEqual(g.log.some(e=>e.type==="lastTurn"),n===5);
    const pass=()=>{ const s=g.turn.seat,t=2+g.turn.n; C.apply(g,s,{t:"end",discard:g.hands[s].slice(9)},t); if(g.pending) C.apply(g,1-s,{t:"choose",cards:g.pending.cards.slice(0,2)},t); };
    pass();assert.strictEqual(g.phase,"play");
    pass();
    assert.strictEqual(g.phase,n===5?"over":"play");
    assert.strictEqual(g.winner,n===5?a:null);
    assert.ok(C.census(g).ok);
  }
});


ok("장기전 마지막 턴 · 둘 다 5세트면 점수, 세트가 깨지면 이어짐",()=>{
  for(const kind of ["both","broken"]){
    const {g,a,b,take,set,end}=longFixture();
    for(const c of "ABCDE") set(a,c);
    g.economy.stage=2;g.economy.cash=[5,5];g.economy.cash[b]=9;
    end(1);assert.strictEqual(g.phase,"play");
    if(kind==="both") for(const c of "FGHIJ") set(b,c);
    if(kind==="broken"){
      const id=take(c=>c.act==="buyout");g.hands[b].push(id);
      C.apply(g,b,{t:"play",as:"action",card:id,group:g.field[a][0].id},2);C.tick(g,30000);
    }
    end(30001);
    assert.strictEqual(g.phase,kind==="both"?"over":"play");
    if(kind==="both"){ assert.strictEqual(g.winner,b);assert.strictEqual(g.economy.reason,"cash"); }
    assert.ok(C.census(g).ok);
  }
});
ok("장기전 40판 · 양쪽 시점, 카드 보존, 재접속, 정상 종료", () => {
  let final=0, turns=0, hot=0, firstWins=0, cash=0, samples=0;
  for(let k=1;k<=40;k++){
    const s=started(2000+k,"long"), rng=mulberry(2000+k);
    cmd(s,J,{t:"pick",slot:0});cmd(s,O,{t:"pick",slot:1});
    let last=0;
    for(let step=0;step<3000;step++){
      const views=[G(s,J),G(s,O)];
      const raw=st(s), e=raw.economy;
      assert.ok(C.census(raw).ok);
      assert.ok(e.stage>=last && e.cash.every(v=>v>=0 && Number.isInteger(v)));
      last=e.stage;
      if(raw.phase==="over") break;
      for(const [seat,u] of [J,O].entries()){
        const v=views[seat];
        privacyCheck(raw,v,seat);
        assert.ok(!("vault" in v));
      }
      if(!bot(s,J,0,rng)&&!bot(s,O,1,rng)) s.add(1000);
    }
    const g=st(s);
    assert.strictEqual(g.phase,"over");
    turns+=g.turn.n;
    if(g.economy.reason) final++;
    if(g.economy.stage===2){hot++;cash+=g.economy.cash[0]+g.economy.cash[1];samples+=2;}
    if(g.first.firstSeat===g.winner) firstWins++;
  }
  console.log({final,hot,firstWins,meanTurns:turns/40,endCash:samples?cash/samples:0});
});

function longFixture() {
  const g=C.create([J,O],81,0,"long-test","long");
  C.apply(g,0,{t:"pick",slot:0},0);
  C.apply(g,1,{t:"pick",slot:1},0);
  g.deck.push(...g.pending.cards);g.pending=null;
  const a=g.turn.seat,b=1-a;
  g.deck.push(...g.hands[0],...g.hands[1]);g.hands=[[],[]];
  const take=fn=>{
    const i=g.deck.findIndex(id=>fn(card(id)));
    assert.ok(i>=0);
    return g.deck.splice(i,1)[0];
  };
  const set=(seat,color)=>{
    const cards=C.rents(g,color).map(()=>take(c=>c.color===color));
    g.field[seat].push({id:"s"+color,color,cards,house:null,hotel:null,long2:true,shortSet:true});
  };
  const end=(time=1)=>{
    time=Math.max(time,g.turn.reserve?.until||0);
    C.apply(g,g.turn.seat,{t:"end",discard:g.hands[g.turn.seat].slice(9)},time);
    if(g.pending?.kind==="draft") C.apply(g,g.turn.seat,{t:"choose",cards:g.pending.cards.slice(0,2)},g.turn.reserve?.until||time);
  };
  return {g,a,b,take,set,end};
}
ok("LONG · 구성, 소액 결제, 초과분 회수와 면제, 공항과 인프라",()=>{
  const {g,a,b,take,set,end}=longFixture(), e=g.economy;
  assert.deepStrictEqual(["prop","wild","rent","cash","action"].map(kind=>g.deck.filter(id=>card(id).kind===kind).length),[47,13,15,24,49]);
  assert.strictEqual(g.deck.filter(id=>card(id).kind==="cash").reduce((n,id)=>n+card(id).value,0),85);
  assert.ok(!g.deck.some(id=>["L","M"].includes(card(id).color)||card(id).act==="demolish"));
  assert.deepStrictEqual(C.modeOf({mode:"long",phase:"play"}),C.MODES.legacyLong);
  assert.strictEqual(C.fee(10,2,true,false),0);
  assert.strictEqual(C.fee(100,2,false,false),5);
  assert.strictEqual(C.fee(100,1,false,true),2);
  // 합쳐 3세트 = 호황기: 차례 시작에 $10 넘는 돈의 30%(올림), 인프라를 완성한 쪽은 안 냄. 공항은 $1 이 따로 옮겨 감
  set(a,"I");set(b,"J");set(b,"B");
  e.cash[a]=35;e.cash[b]=33;
  end();
  assert.strictEqual(e.stage,1);
  assert.deepStrictEqual([e.cash[a],e.cash[b],e.collected],[36,32,0]);
  end(2);assert.deepStrictEqual([e.cash[a],e.collected],[36-8,8]);
  e.stage=2;end(3);end(4);
  assert.strictEqual(e.cash[a],29-8);
  assert.ok(C.census(g).ok);
});
ok("LONG · 은행 입금은 덱에서 격리, 방어 종료 후 정확히 청구",()=>{
  const {g,a,b,take}=longFixture();
  const id=take(c=>c.kind==="cash"&&c.value===3), debt=take(c=>c.act==="debt");
  g.hands[a].push(id,debt);
  C.apply(g,a,{t:"play",as:"bank",card:id},1);
  assert.strictEqual(C.balance(g,a),3);
  assert.deepStrictEqual(g.vault,[id]);
  g.economy.cash[b]=7;
  C.apply(g,a,{t:"play",as:"action",card:debt},2);
  assert.strictEqual(C.balance(g,b),7);
  C.tick(g,30000);
  assert.strictEqual(C.balance(g,b),2);
  assert.strictEqual(C.balance(g,a),8);
  assert.strictEqual(g.pending,null);
  assert.ok(C.census(g).ok);
});
ok("LONG · 현금 부족분만 자산 지불, 두 배 중첩 금지",()=>{
  const {g,a,b,take,set}=longFixture();
  set(a,"A");set(b,"B");
  const rent=take(c=>c.kind==="rent"&&c.colors==="AB");
  const dbl=[take(c=>c.act==="double"),take(c=>c.act==="double")];
  g.hands[a].push(rent,...dbl);
  assert.throws(()=>C.apply(g,a,{t:"play",as:"action",card:rent,color:"A",doubles:dbl},1),/1장/);
  g.economy.cash[b]=3;
  C.apply(g,a,{t:"play",as:"action",card:rent,color:"A"},2);
  C.tick(g,30000);
  assert.strictEqual(g.pending.amount,1);
  assert.strictEqual(C.balance(g,a),3);
  C.apply(g,b,{t:"pay",cards:[g.field[b][0].cards[0]]},30001);
  assert.strictEqual(g.pending,null);
  assert.ok(C.census(g).ok);
});
ok("LONG · 재발행 한도와 한 번의 재셔플, 마지막 두 턴과 현금 우선 정산",()=>{
  for(const tie of [true,false]){
    const {g,a,b,take,end}=longFixture(), e=g.economy;
    e.collected=17;e.stage=2;e.cash[a]=20;e.cash[b]=tie?20:23;
    e.exempt=[true,true];
    g.vault.push(take(c=>c.kind==="cash"&&c.value===5),take(c=>c.kind==="cash"&&c.value===10));
    g.discard.push(...g.deck.splice(0,g.deck.length-5));
    end();
    assert.strictEqual(e.issued,5);
    assert.strictEqual(g.vault.length,1);
    g.discard.push(...g.deck.splice(0,g.deck.length-1));
    end(2);
    assert.strictEqual(e.remaining,2);
    const hand=g.hands.map(h=>h.length);
    end(3);assert.strictEqual(g.turn.seat,b);
    end(4);assert.strictEqual(g.turn.seat,a);
    end(5);
    assert.deepStrictEqual(g.hands.map(h=>h.length),hand);
    assert.strictEqual(e.reason,tie?"draw":"cash");
    assert.strictEqual(g.winner,tie?null:b);
    assert.strictEqual(g.phase,"over");
    assert.ok(C.census(g).ok);
  }
});

ok("LONG · 직전 버전의 진행 중인 156장 방은 5세트와 카드 은행 유지",()=>{
  const g=C.create([J,O],23,0,"old","long");
  delete g.economy; delete g.vault; delete g.infra3;
  g.deck=Array.from({length:156},(_,i)=>i);
  C.apply(g,0,{t:"pick",slot:0},0); C.apply(g,1,{t:"pick",slot:1},0);
  const a=g.turn.seat;
  assert.strictEqual(g.hands[a].length,9);
  const id=g.hands[a][0];
  C.apply(g,a,{t:"play",card:id,as:"bank"},1);
  assert.deepStrictEqual(g.bank[a],[id]);
  assert.strictEqual(C.modeOf(C.view(g,a,1)).setsToWin,5);
  assert.ok(C.census(g).ok);
});
ok("선택 시간 초과 · 이전 147장 판 규칙 유지",()=>{
  for(const legacy of [false,true]){
    const g=C.create([J,O],17,0,"timer","long");
    if(legacy){ delete g.economy.draft; delete g.infra3; g.deck=g.deck.filter(id=>!card(id).extra); }
    C.apply(g,0,{t:"pick",slot:0},1);
    C.apply(g,1,{t:"pick",slot:1},2);
    if(legacy){
      assert.strictEqual(C.modeOf(g).setsToWin,4);
      assert.strictEqual(C.rents(g,"A").length,3);
      assert.strictEqual(g.hands[g.turn.seat].length,8);
    }else{
      for(const kind of ["opening","opening","draft"]){
        const p=g.pending;
        assert.strictEqual(p.kind,kind);
        assert.throws(()=>C.apply(g,1-p.by,{t:"choose",cards:p.cards.slice(0,1)},3));
        C.tick(g,p.deadline);
        assert.ok(C.census(g).ok);
      }
      assert.strictEqual(g.pending,null);
      assert.strictEqual(g.hands[g.turn.seat].length,7);
    }
  }
});
ok("생일 축하 두 모드 · 무자산도 한 장, 보험·거래 거부 시 무효",()=>{
  for(const mode of ["classic","long"]) for(const defense of ["none","guard","no"]){
    const g=C.create([J,O],17,0,"gift",mode);
    C.apply(g,0,{t:"pick",slot:0},0);
    C.apply(g,1,{t:"pick",slot:1},0);
    const a=g.turn.seat,b=1-a;
    if(g.pending) g.deck.push(...g.pending.cards);
    g.pending=null;
    g.deck.push(...g.hands.flat());g.hands=[[],[]];
    const take=k=>g.deck.splice(g.deck.findIndex(i=>card(i).act===k),1)[0];
    const id=take("bday");
    g.hands[a].push(id);
    if(defense==="guard") g.guard[b].push(take("guard"));
    if(defense==="no") g.hands[b].push(take("no"));
    C.apply(g,a,{t:"play",as:"action",card:id},1);
    if(defense==="no") C.apply(g,b,{t:"respond",answer:"no",card:g.hands[b][0]},2);
    C.tick(g,30000);
    assert.strictEqual(g.hands[a].length,defense==="none"?1:0);
    assert.ok(C.census(g).ok);
  }
});
ok("장기전 공격·방어 구성과 단계별 중앙은행 몫",()=>{
  for(const stage of [0,1,2]){
    const {g,a,b,take}=longFixture();
    for(const [act,n] of Object.entries({steal:6,swap:5,buyout:3,no:4,guard:3,draw2:12}))
      assert.strictEqual(g.deck.filter(i=>card(i).act===act).length,n);
    const id=take(c=>c.act==="debt");
    g.economy.stage=stage;g.economy.cash[b]=20;
    g.hands[a].push(id);
    C.apply(g,a,{t:"play",as:"action",card:id},1);
    C.tick(g,30000);
    // 받는 사람은 원래 금액만, 늘어난 만큼은 중앙은행(사용자 2026-12-22)
    assert.strictEqual(g.economy.cash[a],5);
    assert.strictEqual(g.economy.cash[b],15-[0,1,2][stage]);
    assert.strictEqual(g.economy.collected,[0,1,2][stage]);
  }
});
ok("중앙은행 · 차례 시작 회수를 양쪽에 공개, 공항 분리, 정산 후 선택 시간 보장",()=>{
  const {g,a,b,set,take}=longFixture();
  set(a,"I");set(a,"B");set(b,"A");
  g.economy.cash=[30,30];
  g.hands[b].push(take(c=>c.kind==="cash"));
  C.apply(g,a,{t:"end"},100);
  const fx=g.turn.reserve;
  assert.deepStrictEqual(C.view(g,a,101).turn.reserve,C.view(g,b,101).turn.reserve);
  assert.strictEqual(fx.duration,1500);
  assert.strictEqual(fx.airport,1);
  assert.strictEqual(fx.amounts[b],6);
  assert.strictEqual(g.economy.cash[b],23);
  assert.strictEqual(g.pending.deadline,fx.until+15000);
  assert.throws(()=>C.apply(g,b,{t:"choose",cards:g.pending.cards.slice(0,2)},101),/중앙은행/);
  C.apply(g,b,{t:"choose",cards:g.pending.cards.slice(0,2)},fx.until);
  const f=longFixture();
  f.set(f.a,"I");f.g.economy.cash=[5,5];f.end();
  assert.ok(!f.g.turn.reserve);
});
ok("LONG · 단계 규칙은 두 사람에게 똑같이 — 과열기 4번 · 완성 세트는 과열기에도 강탈 · 맞교환 불가",()=>{
  for(const stage of [0,1,2]) for(const ahead of [true,false]){
    const {g,a,b,take,set}=longFixture();
    g.economy.stage=stage;
    set(ahead?b:a,"A");
    const keep=take(c=>c.kind==="cash");g.hands[b].push(keep);
    C.apply(g,a,{t:"end"},1);
    assert.strictEqual(g.pending.kind,"draft");
    assert.strictEqual(C.view(g,b,2).turn.left,stage===2?4:3);
  }
  for(const stage of [1,2]) for(const act of ["steal","swap"]){
    const {g,a,b,take,set}=longFixture();
    g.economy.stage=stage;set(b,"A");set(a,"B");
    const id=take(c=>c.act===act);g.hands[a].push(id);
    const cmd={t:"play",as:"action",card:id,take:g.field[b][0].cards[0],give:g.field[a][0].cards[0]};
    assert.throws(()=>C.apply(g,a,cmd,1),/미완성/);
    assert.strictEqual(C.view(g,a,2).sets[b].length,1);
  }
});
ok("LONG · 도시 7종 제한 · 파괴 · 받은 8종째 카드는 손패로",()=>{
  const {g,a,b,take}=longFixture(), e=g.economy;
  const seven=["A","B","C","D","E","F","G"];
  const one=(seat,color)=>{ const id=take(c=>c.kind==="prop"&&c.color===color); g.field[seat].push({id:"o"+seat+color,color,cards:[id],house:null,hotel:null,long2:true,shortSet:true}); return id; };
  seven.forEach(k=>one(a,k));
  assert.strictEqual(C.cityTypes(g,a).length,7);
  // 손에서 새 색(8종째)은 못 놓음 · 있는 색은 놓임
  const h=take(c=>c.kind==="prop"&&c.color==="H"), same=take(c=>c.kind==="prop"&&c.color==="A");
  g.hands[a].push(h,same);
  assert.throws(()=>C.apply(g,a,{t:"play",as:"prop",card:h},1),/7칸/);
  C.apply(g,a,{t:"play",as:"prop",card:same},2);
  // 놓을 곳 없는 부동산만 은행에 · 놓을 수 있는 건 그대로 금지
  const ok2=take(c=>c.kind==="prop"&&c.color==="B");
  g.hands[a].push(ok2);
  assert.throws(()=>C.apply(g,a,{t:"play",as:"bank",card:ok2},3),/은행/);
  const before=C.balance(g,a);
  C.apply(g,a,{t:"play",as:"bank",card:h},3);
  assert.strictEqual(C.balance(g,a),before+card(h).value);
  // 파괴: 미완성 도시를 통째로 버린 덱에(돈은 그대로) · 행동 1번 · 완성 세트는 불가
  g.turn.plays=0;
  const grp=g.field[a].find(x=>x.color==="C"), cash=C.balance(g,a);
  C.apply(g,a,{t:"raze",group:grp.id},4);
  assert.strictEqual(C.balance(g,a),cash);
  assert.ok(grp.cards.every(id=>g.discard.includes(id)));
  assert.strictEqual(g.turn.plays,1);
  assert.ok(!g.field[a].some(x=>x.color==="C"));
  assert.strictEqual(C.cityTypes(g,a).length,6);
  const done=g.field[a].find(x=>x.color==="A");
  while(!C.complete(done)) done.cards.push(take(c=>c.kind==="prop"&&c.color==="A"));
  assert.throws(()=>C.apply(g,a,{t:"raze",group:done.id},5),/완성/);
  // 다시 7종 → 강탈로 받은 8종째 카드는 손패로
  one(a,"K");
  const mine=one(b,"N"), steal=take(c=>c.act==="steal");
  g.hands[a].push(steal);
  const hand=g.hands[a].length;
  C.apply(g,a,{t:"play",as:"action",card:steal,take:mine},6);
  C.tick(g,30000);
  assert.ok(g.hands[a].includes(mine));
  assert.strictEqual(g.hands[a].length,hand);
  assert.ok(!g.field[a].some(x=>x.cards.includes(mine)));
  assert.ok(g.log.some(x=>x.type==="toHand"&&x.card===mine));
  // 기본전은 그대로: 파괴 없음
  assert.ok(C.census(g).ok);
  const cg=C.create([J,O],5,0,"c","classic");
  assert.ok(C.roomFor(cg,0,"Z"));
});
ok("이미 완성한 도시는 한 묶음 더 못 놓음 — 손 · 와일드 옮기기는 거절, 은행은 됨, 뺏은 카드 · 인수한 세트는 손패로",()=>{
  const {g,a,b,take,set}=longFixture();
  const put=(s,k,id)=>g.field[s].push({id:"q"+s+k,color:k,cards:[id],house:null,hotel:null,long2:true,shortSet:true});
  set(a,"A");
  const w=take(c=>c.kind==="wild"&&c.colors==="AB"); g.hands[a].push(w);
  assert.throws(()=>C.apply(g,a,{t:"play",as:"prop",card:w,color:"A"},1),/이미 완성한 도시/);
  C.apply(g,a,{t:"play",as:"prop",card:w,color:"B"},1);
  assert.throws(()=>C.apply(g,a,{t:"arrange",card:w,color:"A"},2),/이미 완성한 도시/);
  // 인수: 모으던 같은 도시 카드는 손패로, 세트는 판에
  g.turn.plays=0; set(b,"C");
  const mineC=take(c=>c.kind==="prop"&&c.color==="C"); 
  if(mineC!=null) put(a,"C",mineC);
  const buy=take(c=>c.act==="buyout"); g.hands[a].push(buy);
  const gid=g.field[b].find(x=>x.color==="C").id;
  C.apply(g,a,{t:"play",as:"action",card:buy,group:gid},3); C.tick(g,30000);
  assert.strictEqual(g.field[a].filter(x=>x.color==="C").length,1);
  assert.ok(C.doneCity(g,a,"C"));
  if(mineC!=null) assert.ok(g.hands[a].includes(mineC));
  assert.ok(C.census(g).ok);
});
ok("LONG · 같은 색 둘째 묶음도 한 칸 — 판에는 7묶음까지",()=>{
  const {g,a,take,set}=longFixture();
  set(a,"A");
  ["B","C","D","E","F","G"].forEach(k=>{ const id=take(c=>c.kind==="prop"&&c.color===k); g.field[a].push({id:"o"+k,color:k,cards:[id],house:null,hotel:null,long2:true,shortSet:true}); });
  assert.strictEqual(g.field[a].length,7);
  // A 세트는 완성 → 같은 색 와일드는 못 놓음
  const w=take(c=>c.kind==="wild"&&c.colors==="AB"); g.hands[a].push(w);
  assert.ok(!C.roomFor(g,a,"A",card(w)));
  assert.throws(()=>C.apply(g,a,{t:"play",as:"prop",card:w,color:"A"},1),/이미 완성한 도시/);
  // 완성 세트 위로 끌어다 놓아도(group) 끼워 넣을 수 없음 · 거절된 명령은 판을 바꾸지 않음
  const full=g.field[a].find(x=>x.color==="A").id, before=JSON.stringify([g.field,g.hands,g.turn.plays]);
  assert.throws(()=>C.apply(g,a,{t:"play",as:"prop",card:w,color:"A",group:full},1),/이미 완성한 도시/);
  assert.throws(()=>C.apply(g,a,{t:"play",as:"prop",card:w,color:"B",group:full},1),/다른 색/);
  assert.strictEqual(JSON.stringify([g.field,g.hands,g.turn.plays]),before);
  C.apply(g,a,{t:"play",as:"prop",card:w,color:"B"},1);   // 미완성 B 에는 들어감
  const mid=JSON.stringify(g.field);
  assert.throws(()=>C.apply(g,a,{t:"arrange",card:w,color:"A",group:"oB"},2),/다른 색/);
  assert.strictEqual(JSON.stringify(g.field),mid);
  assert.strictEqual(g.field[a].length,7);
  assert.throws(()=>C.apply(g,a,{t:"arrange",card:w,color:"A"},2),/이미 완성한 도시/);
  assert.strictEqual(g.field[a].length,7);
});
ok("세트가 깨져 갈라진 같은 색 묶음은 하나로 합쳐짐",()=>{
  const {g,a,take}=longFixture();
  const cs=[take(c=>c.kind==="prop"&&c.color==="B"),take(c=>c.kind==="prop"&&c.color==="B")];
  g.field[a]=cs.map((id,i)=>({id:"p"+i,color:"B",cards:[id],house:null,hotel:null,long2:true,shortSet:true}));
  const w=take(c=>c.kind==="wild"&&c.colors==="AB"); g.hands[a].push(w);
  C.apply(g,a,{t:"play",as:"prop",card:w,color:"A"},1);
  C.apply(g,a,{t:"arrange",card:w,color:"B"},2);
  const bs=g.field[a].filter(x=>x.color==="B");
  assert.strictEqual(bs.length,1);
  assert.deepStrictEqual(bs[0].cards.slice().sort(),cs.concat(w).sort());
});
ok("LONG · 8종째 세트를 매수하면 카드는 손패, 건물은 은행",()=>{
  const {g,a,b,take,set}=longFixture();
  ["A","B","C","D","E","F","G"].forEach(k=>{ const id=take(c=>c.kind==="prop"&&c.color===k); g.field[a].push({id:"o"+k,color:k,cards:[id],house:null,hotel:null,long2:true,shortSet:true}); });
  set(b,"K");
  const gk=g.field[b].find(x=>x.color==="K"), house=take(c=>c.act==="house"), buy=take(c=>c.act==="buyout");
  gk.house=house;
  g.hands[a].push(buy);
  const cash=C.balance(g,a), cards=gk.cards.slice();
  C.apply(g,a,{t:"play",as:"action",card:buy,group:gk.id},1);
  C.tick(g,30000);
  assert.ok(cards.every(id=>g.hands[a].includes(id)));
  assert.ok(!g.field[a].some(x=>x.color==="K"));
  assert.strictEqual(C.balance(g,a),cash+card(house).value);
  assert.ok(C.census(g).ok);
});
ok("선공 첫 차례: 후공의 시작 부동산은 강탈 · 맞교환 · 철거 · 지불로 못 가져감, 다음 차례부터는 가능",()=>{
  const make=(act)=>{
    const g=C.create([J,O],17,0,"first","long");
    C.apply(g,0,{t:"pick",slot:0},1);C.apply(g,1,{t:"pick",slot:1},2);
    let now=3;
    while(g.pending){ now=Math.max(now,g.pending.deadline); C.tick(g,now); }
    const a=g.turn.seat,b=1-a;
    g.economy.cash=[0,0];
    g.deck.push(...g.hands[0],...g.hands[1],...g.discard);g.hands=[[],[]];g.discard=[];   // 상대 손에 거래거부가 없게
    const id=g.deck.splice(g.deck.findIndex(i=>card(i).act===act),1)[0];
    g.hands[a].push(id);
    return {g,a,b,id,now};
  };
  for(const act of ["steal","swap"]){
    const {g,a,b,id,now}=make(act), take=g.field[b][0].cards[0], cmd={t:"play",as:"action",card:id,take,give:g.field[a][0].cards[0]};
    assert.strictEqual(g.turn.n,1);
    const before=JSON.stringify([g.field,g.hands,g.turn.plays]);
    assert.throws(()=>C.apply(g,a,cmd,now),e=>e.code==="first_turn");
    assert.strictEqual(JSON.stringify([g.field,g.hands,g.turn.plays]),before);
    g.turn.n=3;
    C.apply(g,a,cmd,now); C.tick(g,now+30000);
    assert.ok(!g.field[b].some(x=>x.cards.includes(take)));
    assert.ok(C.census(g).ok);
  }
  const {g,a,b,id,now}=make("debt"), take=g.field[b][0].cards[0];
  C.apply(g,a,{t:"play",as:"action",card:id},now); C.tick(g,now+30000);
  assert.ok(g.field[b][0].cards.includes(take));
  assert.ok(g.log.some(e=>e.type==="nothingToPay"));
  assert.ok(!g.pending);
  assert.ok(C.census(g).ok);
});
console.log("전체 통과",pass);
