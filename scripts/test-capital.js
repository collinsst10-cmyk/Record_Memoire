#!/usr/bin/env node
/**
 * MÉMOIRE CAPITAL 규칙 엔진 시험 (가짜 시계 · 두 계정 모의 경기)
 *   node scripts/test-capital.js
 * 확인: 카드 106장 구성 · 덱 보존 · 손패/덱 비공개 · 선공 동시 선택 · 명령 중복 · 버전 충돌 · 재접속(저장 → 다시 읽기)
 *       · 방어 창 5초(조기 응답 · 카드 유무와 무관) · 응답 비공개 · 재방어 · 최종 판정 전 자산 이동 없음 · 모의 경기 끝까지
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

ok("카드 구성 106장 (부동산 28 · 와일드 11 · 렌트 13 · 현금 20 · 액션 34)", () => {
  const n = (k) => C.CARDS.filter((c) => c.kind === k).length;
  assert.strictEqual(C.CARDS.length, 106);
  assert.deepStrictEqual([n("prop"), n("wild"), n("rent"), n("cash"), n("action")], [28, 11, 13, 20, 34]);
  assert.strictEqual(C.CARDS.filter((c) => c.kind === "cash").reduce((a, c) => a + c.value, 0), 6 + 10 + 9 + 12 + 10 + 10);
  const act = (a) => C.CARDS.filter((c) => c.act === a).length;
  assert.deepStrictEqual(["buyout", "steal", "swap", "no", "debt", "bday", "draw2", "double", "house", "hotel"].map(act), [2, 3, 3, 3, 3, 3, 10, 2, 3, 2]);
  assert.strictEqual(C.CARDS.filter((c) => c.kind === "wild" && c.colors === "*").length, 2);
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

function started(seed) {
  const s = server(seed);
  s.call(J, { op: "invite", cid: "i" });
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
  assert.strictEqual(g.deckCount, 106 - 12);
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
  g.deck = all.filter((id) => !g.hands[0].includes(id) && !g.hands[1].includes(id) && !g.bank[0].includes(id) && !g.bank[1].includes(id) && !g.field.flat().some((x) => x.cards.includes(id)));
  g.turn = { seat: 0, plays: 0, n: 1 };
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

function debtGame({ joanNo = 1, junhoNo = 0 }) {
  const { s, doc } = scenario(({ g, take }) => {
    g.hands[0] = take((c) => c.act === "debt", 1).concat(take((c) => c.act === "no", junhoNo));
    g.hands[1] = take((c) => c.act === "no", joanNo).concat(take((c) => c.kind === "cash" && c.value === 1, 2));
    g.bank[1] = take((c) => c.kind === "cash" && c.value === 5, 1);
  });
  load(s, doc);
  const debt = st(s).hands[0][0];
  s.at(2_000_000);
  const r = cmd(s, J, { t: "play", card: debt, as: "action" });
  assert.ok(!r.error, r.message);
  return s;
}
const stripVol = (g) => { const o = JSON.parse(JSON.stringify(g)); delete o.now; return o; };

ok("방어 창 5초: 조기 응답해도 마감 전 공격자 화면 · ver · 손패 수가 그대로 (응답 비공개)", () => {
  const s = debtGame({ joanNo: 1 });
  const before = stripVol(G(s, J));
  assert.strictEqual(before.pending.window.deadline - before.pending.window.openedAt, 5000);
  s.add(300);
  const no = st(s).hands[1].find((id) => card(id).act === "no");
  const r = s.call(O, { op: "cmd", cid: "r1", cmd: { t: "respond", answer: "no", card: no, win: G(s, O).pending.win } });
  assert.ok(!r.error, r.message);
  assert.strictEqual(G(s, O).pending.window.answer, "no"); // 본인에게는 보임
  s.add(4699); // 마감 1ms 전 (공격 뒤 4999ms)
  const mid = stripVol(G(s, J));
  assert.deepStrictEqual(mid, before, "마감 전 공격자 화면에 응답 흔적이 있음");
  assert.strictEqual(JSON.stringify(G(s, J)).includes('"answer"'), false);
  assert.strictEqual(G(s, J).bank[1].length, 1, "최종 판정 전 자산 이동");
  s.add(1);
  const after = G(s, J);
  assert.strictEqual(after.pending.kind, "defense");
  assert.strictEqual(after.pending.window.by, 0, "재방어 창은 공격자에게");
  assert.strictEqual(after.pending.window.openedAt, 2_005_000, "재방어 창은 첫 마감 시각부터");
  assert.strictEqual(after.pending.window.deadline, 2_010_000, "재방어도 같은 5초");
  assert.ok(after.log.some((e) => e.type === "defenseResult" && e.answer === "no"));
});

ok("방어 카드가 없어도 같은 5초 · 만료 = 미응답 수락 · 그때서야 지불 요청", () => {
  const s = debtGame({ joanNo: 0 });
  const g = G(s, J);
  assert.strictEqual(g.pending.window.deadline - g.pending.window.openedAt, 5000);
  s.add(4999);
  assert.strictEqual(G(s, O).pending.kind, "defense");
  s.add(1);
  const g2 = G(s, O);
  assert.strictEqual(g2.pending.kind, "pay");
  assert.strictEqual(g2.pending.amount, 5);
  assert.ok(g2.log.some((e) => e.type === "defenseResult" && e.auto === true));
});

ok("조기 수락해도 5초 전에는 판정하지 않음 · 마감 뒤 응답은 거절", () => {
  const s = debtGame({ joanNo: 1 });
  s.add(10);
  s.call(O, { op: "cmd", cid: "acc", cmd: { t: "respond", answer: "accept" } });
  s.add(4000);
  assert.strictEqual(G(s, J).pending.kind, "defense");
  s.add(990);
  assert.strictEqual(G(s, J).pending.kind, "pay");
  const late = s.call(O, { op: "cmd", cid: "late", cmd: { t: "respond", answer: "accept" } });
  assert.strictEqual(late.error, "late");
});

ok("재방어 반복: 거래거부 ↔ 거래거부 → 최종 판정 후에만 자산 이동 · 은행 우선 · 잔돈 없음", () => {
  const s = debtGame({ joanNo: 2, junhoNo: 1 });
  const nos1 = st(s).hands[1].filter((id) => card(id).act === "no");
  const nos0 = st(s).hands[0].filter((id) => card(id).act === "no");
  s.call(O, { op: "cmd", cid: "n1", cmd: { t: "respond", answer: "no", card: nos1[0] } });
  s.add(5000);
  s.call(J, { op: "cmd", cid: "n2", cmd: { t: "respond", answer: "no", card: nos0[0] } });
  s.add(5000);
  assert.strictEqual(G(s, O).pending.window.by, 1);
  s.call(O, { op: "cmd", cid: "n3", cmd: { t: "respond", answer: "no", card: nos1[1] } });
  s.add(4999);
  assert.strictEqual(G(s, J).bank[1].length, 1);
  s.add(1); // 조안 두 번째 거래거부 확정 → 준호 창(카드 없음)
  s.add(5000); // 준호 미응답 = 수락 → 거래거부 3번(홀수) → 공격 취소
  const g = G(s, J);
  assert.strictEqual(g.pending, null);
  assert.ok(g.log.some((e) => e.type === "cancelled"));
  assert.strictEqual(g.bank[1].length, 1, "취소됐는데 돈이 움직임");
  assert.strictEqual(g.discardCount, 4);
});

ok("지불: 은행 먼저 · 모자라면 거절 · 잔돈 없음(초과 지불 몰수)", () => {
  const s = debtGame({ joanNo: 0 });
  s.add(5000);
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
  const p = g.pending;
  const send = (c) => s.call(u, { op: "cmd", cid: s.nextCid(), ver: g.ver, cmd: c });
  if (p && p.kind === "defense") {
    if (p.window.by !== seat || p.window.answer) return false;
    const no = g.hand.find((id) => card(id).act === "no");
    const r = rng();
    if (r < 0.3) return false; // 응답 안 함 → 만료 수락
    send(no != null && r < 0.7 ? { t: "respond", answer: "no", card: no } : { t: "respond", answer: "accept" });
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
    const opp = 1 - seat;
    const oppIncomplete = g.field[opp].filter((x) => !x.complete).flatMap((x) => x.cards);
    const myIncomplete = g.field[seat].filter((x) => !x.complete).flatMap((x) => x.cards);
    for (const id of g.hand) {
      const c = card(id);
      if (c.kind === "prop") tries.push({ t: "play", card: id, as: "prop" });
      if (c.kind === "wild") tries.push({ t: "play", card: id, as: "prop", color: c.colors === "*" ? C.COLOR_KEYS[Math.floor(rng() * 10)] : c.colors[Math.floor(rng() * 2)] });
      if (c.kind === "cash") tries.push({ t: "play", card: id, as: "bank" });
      if (c.kind === "rent") for (const gr of g.field[seat]) { const dbl = g.hand.filter((d) => card(d).act === "double").slice(0, g.turn.left - 1); tries.push({ t: "play", card: id, as: "action", color: gr.color, doubles: rng() < 0.5 ? dbl : [] }); }
      if (c.kind === "action") {
        if (c.act === "draw2" || c.act === "debt" || c.act === "bday") tries.push({ t: "play", card: id, as: "action" });
        if (c.act === "steal" && oppIncomplete.length) tries.push({ t: "play", card: id, as: "action", take: oppIncomplete[0] });
        if (c.act === "swap" && oppIncomplete.length && myIncomplete.length) tries.push({ t: "play", card: id, as: "action", give: myIncomplete[0], take: oppIncomplete[0] });
        if (c.act === "buyout") for (const gr of g.field[opp].filter((x) => x.complete)) tries.push({ t: "play", card: id, as: "action", group: gr.id });
        if (c.act === "house" || c.act === "hotel") for (const gr of g.field[seat]) tries.push({ t: "play", card: id, as: "action", group: gr.id });
        if (c.act !== "no") tries.push({ t: "play", card: id, as: "bank" });
      }
    }
    tries.sort(() => rng() - 0.5);
    for (const t of tries) { const r = send(t); if (!r.error) return true; assert.notStrictEqual(r.error, "server_error", r.message); }
  }
  const extra = g.hand.length - 7;
  const r = send({ t: "end", discard: extra > 0 ? g.hand.slice(0, extra) : [] });
  assert.ok(!r.error, "턴 끝 실패: " + r.message);
  return true;
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let games = 0, wins = 0, attacks = 0, nos = 0;
ok("모의 경기 40판: 매 요청마다 106장 보존 · 비공개 · 끝까지(승리)", () => {
  for (let k = 1; k <= 40; k++) {
    const s = started(1000 + k);
    const rng = mulberry(k);
    const v0 = G(s, J).ver;
    s.call(J, { op: "cmd", cid: "fa", ver: v0, cmd: { t: "pick", slot: k % 5 } });
    s.call(O, { op: "cmd", cid: "fb", ver: v0, cmd: { t: "pick", slot: (k + 1) % 5 } });
    let steps = 0;
    while (steps++ < 4000) {
      const raw = st(s);
      assert.ok(C.census(raw).ok, "카드 수가 106장이 아님");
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
    // 재접속: 저장본만으로 같은 화면
    const a = JSON.stringify(G(s, J)), b = JSON.stringify(C.roomView(JSON.parse(JSON.stringify(s.raw())), J, s.now()).room.game);
    assert.strictEqual(a, b);
  }
  assert.ok(wins >= 30, "승부가 난 경기 수가 적음: " + wins);
});
console.log(`  (모의 ${games}판 · 승부 ${wins} · 마지막 이벤트 80개 기준 공격 ${attacks} · 거래거부 ${nos})`);

ok("재접속: 새 기기(저장본만)에서 같은 손패 · 같은 방어 창 마감", () => {
  const s = debtGame({ joanNo: 1 });
  const v1 = G(s, O);
  const fresh = C.roomView(JSON.parse(JSON.stringify(s.raw())), O, s.now()).room.game;
  assert.deepStrictEqual(fresh.hand, v1.hand);
  assert.strictEqual(fresh.pending.window.deadline, v1.pending.window.deadline);
});

ok("버린 덱 재셔플 · 턴 시작 2장(빈손 5장) · 7장 초과는 골라서 버림", () => {
  const g = C.create([J, O], 42, 0);
  C.apply(g, 0, { t: "pick", slot: 0 }, 0);
  C.apply(g, 1, { t: "pick", slot: 1 }, 0);
  const a = g.turn.seat, b = 1 - a;
  assert.strictEqual(g.hands[a].length, 7);
  g.hands[a].push(g.deck.pop(), g.deck.pop()); // 9장
  g.discard = g.deck.splice(3);                 // 덱 3장만
  assert.throws(() => C.apply(g, a, { t: "end" }, 1), /2장을 골라/);
  C.apply(g, a, { t: "end", discard: g.hands[a].slice(0, 2) }, 1);
  assert.strictEqual(g.hands[a].length, 7);
  assert.strictEqual(g.hands[b].length, 7);     // 5 + 2
  assert.strictEqual(g.deck.length, 1);
  g.discard = g.discard.concat(g.hands[a]);     // 빈손이면 5장 — 덱 1장 + 재셔플
  g.hands[a] = [];
  C.apply(g, b, { t: "end" }, 2);
  assert.strictEqual(g.hands[a].length, 5);
  assert.ok(g.log.some((e) => e.type === "reshuffle"));
  assert.ok(C.census(g).ok);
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
  };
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
  console.log(`통과 ${pass}개 (서버 흉내 포함)`);
}
