/** 캐피탈 딜 2 규칙 시험 — node scripts/test-capital2.js (가짜 시계) */
const assert = require("assert"), C = require("../assets/js/capital2-core.js");
const id = (f, n = 0) => C.CARDS.filter(f)[n].id, prop = (k, n) => id((c) => c.kind === "prop" && c.color === k, n), trap = (k, n) => id((c) => c.trap === k, n), act = (a, n) => id((c) => c.act === a, n), rent = (k) => id((c) => c.kind === "rent" && c.colors === k);
let now, count = 0;
// 두 사람 손 · 판을 원하는 대로 놓은 경기(0번 자리 차례). 남은 카드는 모두 덱에
function game(o = {}) {
  now = 1e6;
  const st = C.create([{ email: "a" }, { email: "b" }], 7, now, "t");
  st.first = 0; st.heroes = o.heroes || ["detective", "banker"]; st.phase = "play";
  st.turn = { seat: 0, n: 1, plays: 0, extra: 0, freeProp: false, trade: false, coin: false, dark: false, sprung: false, deadline: now + C.RULES.turnMs };
  st.hands = (o.hands || [[], []]).map((h) => h.slice()); st.cash = (o.cash || [0, 0]).slice(); st.news = o.news || null; st.traps = (o.traps || [[], []]).map((h) => h.slice());
  st.field = (o.field || [[], []]).map((f, s) => f.map((cards, i) => ({ id: `s${s}${i}`, color: C.CARDS[cards[0]].color, cards: cards.slice(), house: null, hotel: null })));
  const used = new Set([...st.hands.flat(), ...st.traps.flat(), ...st.field.flat().flatMap((g) => g.cards)]);
  st.deck = C.CARDS.map((c) => c.id).filter((x) => !used.has(x));
  return st;
}
const set = (k) => Array.from({ length: C.size(k) }, (_, i) => prop(k, i));
const go = (st, s, cmd) => { C.apply(st, s, cmd, (now += 100)); assert(C.census(st).ok, "카드 보존"); };
const no = (st, s, cmd, code) => assert.throws(() => C.apply(st, s, cmd, (now += 100)), (e) => e.code === code, code);
const wait = (st, ms) => { C.tick(st, (now += ms)); assert(C.census(st).ok); };
const test = (name, f) => { try { f(); count++; } catch (e) { console.error("✗ " + name); throw e; } };

test("카드 121장", () => assert.equal(C.CARDS.length, 121));
test("인물을 고르면 5장씩, 먼저 하는 사람은 첫 차례에 1장", () => {
  const st = C.create([{ email: "a" }, { email: "b" }], 3, 1e6, "x");
  assert.equal(new Set(st.offers.flat()).size, 6);
  C.apply(st, 0, { t: "hero", hero: st.offers[0][1] }, 1e6 + 1);
  assert.equal(C.view(st, 1, 1e6).heroes[0], null);
  C.tick(st, 1e6 + C.RULES.chooseMs);
  assert.equal(st.phase, "play"); assert.equal(st.hands[st.first].length, 6); assert.equal(st.hands[1 - st.first].length, 5);
});
test("가려진 화면: 상대 손패 · 덱 · 엿본 카드 · 막기 응답", () => {
  const st = game({ hands: [[act("spy")], [act("no"), act("debt")]] });
  go(st, 0, { t: "play", card: act("spy"), as: "action" });
  go(st, 1, { t: "respond", answer: "no", card: act("no") });
  assert(!C.view(st, 0, now).pending.w.resp); assert(C.view(st, 1, now).pending.w.resp);
  const v = C.view(st, 0, now); assert(!("deck" in v) && !("hands" in v) && !("newsDeck" in v));
  const s2 = game({ hands: [[act("spy")], [act("debt")]] });
  go(s2, 0, { t: "play", card: act("spy"), as: "action" }); go(s2, 1, { t: "respond", answer: "accept" });
  assert(C.view(s2, 0, now).pending.cards); assert(!C.view(s2, 1, now).pending.cards);
  go(s2, 0, { t: "choose", x: act("debt") });
  assert.deepEqual(s2.hands, [[act("debt")], []]);
});
test("돈은 딱 그만큼, 모자라면 도시 카드로", () => {
  const st = game({ hands: [[act("debt"), act("debt", 1)], []], cash: [0, 7], field: [[], [[prop("G")]]] });
  go(st, 0, { t: "play", card: act("debt"), as: "action" }); go(st, 1, { t: "respond", answer: "accept" });
  assert.deepEqual(st.cash, [5, 2]);
  go(st, 0, { t: "play", card: act("debt", 1), as: "action" }); go(st, 1, { t: "respond", answer: "accept" });
  assert.equal(st.pending.amount, 3); no(st, 1, { t: "pay", cards: [] }, "short");
  go(st, 1, { t: "pay", cards: [prop("G")] });
  assert.equal(st.field[0][0].cards[0], prop("G"));
});
test("함정: 상대에게는 장수만, 두 장까지, 안개 낀 밤에는 행동 없이", () => {
  const st = game({ hands: [[trap("bait"), trap("tax"), trap("dark")], []] });
  go(st, 0, { t: "play", card: trap("bait"), as: "trap" }); go(st, 0, { t: "play", card: trap("tax"), as: "trap" });
  assert.equal(st.turn.plays, 2); no(st, 0, { t: "play", card: trap("dark"), as: "trap" }, "bad_move");
  const v = C.view(st, 1, now); assert.equal(v.traps[0], null); assert.equal(v.trapCount[0], 2);
  assert(!JSON.stringify(v.log).includes('"card"')); assert.equal(C.view(st, 0, now).traps[0].length, 2);
  const f = game({ news: "fog", hands: [[trap("bait")], []] }); go(f, 0, { t: "play", card: trap("bait"), as: "trap" }); assert.equal(f.turn.plays, 0);
});
test("함정 6종이 터지는 때", () => {
  let st = game({ hands: [[act("steal")], []], traps: [[], [trap("bait")]], field: [[[prop("E")]], [[prop("F")]]] });
  go(st, 0, { t: "play", card: act("steal"), as: "action", take: prop("F") });
  assert.equal(st.pending, null); assert.equal(st.field[0].length, 0); assert.equal(st.field[1].length, 2);
  st = game({ hands: [[act("debt")], []], traps: [[], [trap("mirror")]], cash: [9, 9] });
  go(st, 0, { t: "play", card: act("debt"), as: "action" }); assert.equal(st.pending.target, 0);
  go(st, 0, { t: "respond", answer: "accept" }); assert.deepEqual(st.cash, [4, 14]);
  st = game({ hands: [[act("draw2")], []], traps: [[], [trap("tap")]] });
  go(st, 0, { t: "play", card: act("draw2"), as: "action" }); assert.deepEqual(st.hands.map((h) => h.length), [0, 2]);
  st = game({ hands: [[act("debt")], []], traps: [[], [trap("fake")]] });
  go(st, 0, { t: "play", card: act("debt"), as: "bank" }); assert.deepEqual(st.cash, [0, 3]);
  st = game({ hands: [[prop("H", 1)], []], traps: [[], [trap("tax")]], cash: [9, 0], field: [[[prop("H")]], []] });
  go(st, 0, { t: "play", card: prop("H", 1), as: "prop" }); go(st, 0, { t: "respond", answer: "accept" });
  assert.deepEqual(st.cash, [4, 5]); assert.equal(C.view(st, 0, now).sets[0].length, 1);
  st = game({ hands: [[prop("A"), prop("C"), prop("E")], []], traps: [[], [trap("dark")]] });
  go(st, 0, { t: "play", card: prop("A"), as: "prop" }); assert.equal(C.view(st, 0, now).turn.left, 2);
  go(st, 0, { t: "play", card: prop("C"), as: "prop" }); assert.equal(C.view(st, 0, now).turn.left, 0);
  no(st, 0, { t: "play", card: prop("E"), as: "prop" }, "no_plays"); go(st, 0, { t: "end" });
});
test("한 행동에 함정 하나, 내 차례에는 내 함정이 터지지 않음, 잠입으로 없애기", () => {
  let st = game({ hands: [[prop("A"), act("debt")], []], traps: [[], [trap("fake"), trap("dark")]] });
  go(st, 0, { t: "play", card: prop("A"), as: "prop" }); go(st, 0, { t: "play", card: act("debt"), as: "bank" });
  assert.deepEqual(st.traps[1], [trap("dark")]); assert.equal(C.view(st, 0, now).turn.left, 1);
  st = game({ hands: [[act("debt")], []], traps: [[trap("fake")], []] });
  go(st, 0, { t: "play", card: act("debt"), as: "bank" }); assert.equal(st.traps[0].length, 1);
  st = game({ hands: [[act("spy")], []], traps: [[], [trap("fake"), trap("dark")]] });
  go(st, 0, { t: "play", card: act("spy"), as: "action", on: "trap" }); go(st, 1, { t: "respond", answer: "accept" });
  assert.deepEqual(C.view(st, 0, now).pending.cards, [trap("fake"), trap("dark")]);
  go(st, 0, { t: "choose", x: trap("dark") }); assert.deepEqual(st.traps[1], [trap("fake")]);
});
test("도시 능력", () => {
  let st = game({ field: [[set("H")], []] }); assert.equal(C.view(st, 0, now).turn.max, 4);
  st = game({ hands: [[prop("A"), prop("C")], []], field: [[set("F")], []] });
  go(st, 0, { t: "play", card: prop("A"), as: "prop" }); assert.equal(st.turn.plays, 0);
  go(st, 0, { t: "play", card: prop("C"), as: "prop" }); assert.equal(st.turn.plays, 1);
  st = game({ hands: [[act("buyout")], []], field: [[], [set("B")]] });
  no(st, 0, { t: "play", card: act("buyout"), as: "action", group: "s10" }, "bad_move");
  st = game({ field: [[], [set("E"), set("A")]] }); st.hands[1] = [st.deck.pop()];
  go(st, 0, { t: "end" }); assert.equal(st.hands[1].length, 4); assert.equal(st.cash[1], 1);
  st = game({ hands: [[act("draw2")], []], cash: [5, 0], field: [[set("C"), set("D")], []] });
  go(st, 0, { t: "power", k: "coin" }); assert([4, 8].includes(st.cash[0])); no(st, 0, { t: "power", k: "coin" }, "already");
  go(st, 0, { t: "power", k: "trade", card: act("draw2") }); assert.equal(st.hands[0].length, 1);
  st = game({ field: [[set("J")], []] }); st.hands[0] = st.deck.splice(0, 12); go(st, 0, { t: "end" });
  st = game({ field: [[set("G"), set("I")], []], hands: [[act("house")], []] });
  go(st, 0, { t: "play", card: act("house"), as: "action", group: "s00" });
  assert.equal(C.view(st, 0, now).field[0][0].rent, 7 + 3 + 2 + 1);
});
test("신문: 한 바퀴마다, 두 사람에게 똑같이", () => {
  const st = game({ field: [[set("H")], []] }), next = st.nextNews; st.hands = [[st.deck.pop()], [st.deck.pop()]];
  go(st, 0, { t: "end" }); assert.equal(st.news, null); go(st, 1, { t: "end" });
  assert.equal(st.news, next); assert.notEqual(st.nextNews, next);
  let s = game({ news: "boom", hands: [[rent("GH")], []], cash: [0, 20], field: [[set("H")], []] });
  go(s, 0, { t: "play", card: rent("GH"), as: "action", color: "H" }); assert.equal(s.pending.action.amount, 16);
  s = game({ news: "holiday", hands: [[act("debt")], []] }); no(s, 0, { t: "play", card: act("debt"), as: "action" }, "banned");
  s = game({ news: "strike", hands: [[rent("IJ")], []], field: [[set("I")], []] }); no(s, 0, { t: "play", card: rent("IJ"), as: "action", color: "I" }, "bad_move");
  s = game({ news: "build", hands: [[act("house")], []], field: [[set("E")], []] }); go(s, 0, { t: "play", card: act("house"), as: "action", group: "s00" }); assert.equal(s.turn.plays, 0);
});
test("특기는 한 판에 한 번", () => {
  let st = game({ heroes: ["architect", "banker"], field: [[set("E")], []], hands: [[act("debt")], []], cash: [0, 9] });
  go(st, 0, { t: "skill", group: "s00" }); assert.equal(C.view(st, 0, now).field[0][0].rent, 10); no(st, 0, { t: "skill", group: "s00" }, "already");
  go(st, 0, { t: "play", card: act("debt"), as: "action" }); go(st, 1, { t: "respond", answer: "skill" }); wait(st, 10400);
  assert.equal(st.pending, null); assert.deepEqual(st.cash, [0, 9]); assert(st.heroUsed[1]);
  st = game({ heroes: ["actress", "gambler"] }); go(st, 0, { t: "skill" }); assert.equal(C.view(st, 0, now).turn.left, 5);
  st = game({ heroes: ["reporter", "gambler"] }); go(st, 0, { t: "skill" }); const x = st.pending.cards; assert.equal(new Set(x).size, 3);
  go(st, 0, { t: "choose", x: x[1] }); assert.equal(st.news, x[1]); assert.equal(st.hands[0].length, 2);
  st = game({ hands: [[], [act("no"), act("debt")]] }); go(st, 0, { t: "skill" }); go(st, 0, { t: "choose", x: act("no") }); assert.deepEqual(st.hands[1], [act("debt")]);
});
test("마지막 차례: 지키면 승리, 깨지면 계속", () => {
  const field = [[set("A"), set("H"), [prop("J")]], []];
  let st = game({ field, hands: [[prop("J", 1)], []] });
  go(st, 0, { t: "play", card: prop("J", 1), as: "prop" }); assert.equal(st.phase, "play"); assert.equal(st.last, 0);
  go(st, 0, { t: "end" }); const h = C.view(st, 1, now).hand; go(st, 1, { t: "end", discard: h.slice(0, Math.max(0, h.length - 8)) }); assert.equal(st.winner, 0);
  st = game({ field, hands: [[prop("J", 1)], [act("buyout")]] });
  go(st, 0, { t: "play", card: prop("J", 1), as: "prop" }); go(st, 0, { t: "end" });
  go(st, 1, { t: "play", card: act("buyout"), as: "action", group: "s01" }); go(st, 0, { t: "respond", answer: "accept" });
  assert.equal(st.last, null); go(st, 1, { t: "end" }); assert.equal(st.phase, "play");
});
test("시간이 지나면 저절로: 차례 · 막기 창", () => {
  const st = game({ hands: [[act("debt")], []], cash: [0, 9] });
  go(st, 0, { t: "play", card: act("debt"), as: "action" }); wait(st, 13000); assert.equal(st.cash[0], 5);
  wait(st, 61000); assert.equal(st.turn.seat, 1);
});
console.log(`캐피탈 딜 2 규칙 시험 ${count}개 통과`);
