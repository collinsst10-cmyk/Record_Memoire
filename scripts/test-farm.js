// 조안이네 농장 규칙 시험 (node scripts/test-farm.js)
//  - 둘이 물 주기 · 수확 · 주문 · 꾸미기 규칙 + 무작위로 오래 가꿔도 코인 · 창고가 음수가 되거나 막히지 않는지
const assert = require("assert");
const E = require("../assets/js/farm-engine.js");
const MIN = 60000, HOUR = 60 * MIN;
const T0 = Date.UTC(2026, 11, 22, 3); // 한국 12월 22일 낮 12시
const no = (fn, re) => assert.throws(fn, re);

let s = E.newFarm(T0, 7);
assert.equal(s.orders.length, 3);
assert.equal(new Set(s.orders.map((o) => o.who)).size, 3, "주문한 이웃이 겹치지 않음");
s.deco.forEach((d) => assert(E.canPlace(s, d.x, d.z, d.id), "처음 장식 자리 " + d.kind));

// 심기 → 혼자 물 주면 3/4, 둘이 주면 절반
const before = JSON.stringify(s);
s = E.apply(s, 0, { k: "plant", p: 0, c: "carrot" }, T0);
assert.notEqual(before, JSON.stringify(s));
assert.equal(s.coins, 48);
no(() => E.apply(s, 1, { k: "plant", p: 0, c: "carrot" }, T0), /이미/);
no(() => E.apply(s, 1, { k: "plant", p: 1, c: "pumpkin" }, T0), /레벨/);
no(() => E.apply(s, 1, { k: "plant", p: 1, c: "constructor" }, T0), /없는/);
no(() => E.apply(s, 1, { k: "plant", p: 99, c: "carrot" }, T0), /없는 밭/);
s = E.apply(s, 0, { k: "water", p: 0 }, T0);
assert.equal(E.readyAt(s.plots[0]), T0 + 1.3 * MIN);
assert.equal(s.hearts, 0);
no(() => E.apply(s, 0, { k: "water", p: 0 }, T0), /이미 물/);
s = E.apply(s, 1, { k: "water", p: 0 }, T0);
assert.equal(E.readyAt(s.plots[0]), T0 + .6 * MIN);
assert.equal(s.hearts, 1, "상대 작물에 물을 주면 하트");
no(() => E.apply(s, 0, { k: "harvest", p: 0 }, T0 + .6 * MIN - 1), /자라는 중/);
s = E.apply(s, 0, { k: "harvest", p: 0 }, T0 + 400 * 24 * HOUR); // 1년 넘게 두어도 시들지 않음
assert.equal(s.items.carrot, 3, "둘이 돌본 작물은 하나 더");
no(() => E.apply(s, 0, { k: "sell", i: "carrot", n: 4 }, T0), /없어요/);
no(() => E.apply(s, 0, { k: "sell", i: "carrot", n: -1 }, T0), /없어요/);
no(() => E.apply(s, 0, { k: "sell", i: "carrot", n: 0.5 }, T0), /없어요/);
s = E.apply(s, 0, { k: "sell", i: "carrot", n: 3 }, T0);
assert.equal(s.coins, 57);
assert(!("carrot" in s.items));

// 쓰다듬기는 하루 한 번 하트(한국 날짜), 선물은 기다려 줌
const hen = s.animals.find((a) => a.kind === "hen");
let h = s.hearts;
s = E.apply(s, 0, { k: "pet", id: hen.id }, T0);
no(() => E.apply(s, 0, { k: "pet", id: hen.id }, T0 + 11 * HOUR), /이미/);
s = E.apply(s, 0, { k: "pet", id: hen.id }, T0 + 12 * HOUR);
s = E.apply(s, 1, { k: "pet", id: hen.id }, T0);
assert.equal(s.hearts, h + 3);
no(() => E.apply(s, 0, { k: "gift", id: hen.id }, T0 + 59 * MIN), /준비/);
no(() => E.apply(s, 0, { k: "gift", id: s.animals[0].id }, T0 + 9e12), /준비/);
s = E.apply(s, 0, { k: "gift", id: hen.id }, T0 + HOUR);
assert.equal(s.items.egg, 1);

// 같은 날 둘 다 들르면 하트 5 한 번만
h = s.hearts;
s = E.apply(s, 0, { k: "visit" }, T0); s = E.apply(s, 1, { k: "visit" }, T0); s = E.apply(s, 0, { k: "visit" }, T0);
assert.equal(s.hearts, h + 5);

// 꾸미기: 막힌 자리 · 겹침 · 계절, 치우면 그대로 환불
s.coins = 500;
no(() => E.apply(s, 0, { k: "place", kind: "stone", x: 0, z: 0 }, T0), /놓을 수/);
no(() => E.apply(s, 0, { k: "place", kind: "stone", x: 9, z: 0 }, T0), /놓을 수/);
s = E.apply(s, 0, { k: "place", kind: "snowman", x: 1, z: 6 }, T0);
no(() => E.apply(s, 0, { k: "place", kind: "stone", x: 1, z: 6 }, T0), /놓을 수/);
no(() => E.apply(s, 0, { k: "place", kind: "snowman", x: 1, z: 7 }, Date.UTC(2026, 6, 1)), /계절/);
const sm = s.deco[s.deco.length - 1];
s = E.apply(s, 1, { k: "move", id: sm.id, x: 1, z: 7, r: 1 }, T0);
s = E.apply(s, 1, { k: "remove", id: sm.id }, T0);
assert.equal(s.coins, 500);
s = E.apply(s, 1, { k: "note", t: "가".repeat(500) }, T0);
assert.equal(s.notes[1].t.length, E.NOTE_MAX);

// 작물 특기: 옆 밭 · 다시 열림 · 왕 · 뽑기 · 아기 버섯 · 밤
s = E.newFarm(T0, 3); s.hearts = 9000; s.coins = 9999;
const sow = (p, c, t, w) => { s = E.apply(s, w || 0, { k: "plant", p, c }, t || T0); return s.plots[p]; };
sow(0, "corn"); const r0 = E.readyAt(s.plots[0]); sow(1, "tulip"); sow(4, "sunflower");
assert(E.readyAt(s.plots[0]) < r0, "옆에 튤립을 심으면 빨라짐"); assert.equal(s.plots[0].f, .9); assert.equal(sow(3, "corn").f, .8);
s.plots.fill(null); sow(0, "tomato");
let at = T0; for (let i = 0; i < 3; i++) { at = E.readyAt(s.plots[0]); s = E.apply(s, 0, { k: "harvest", p: 0 }, at); }
assert.equal(s.plots[0], null); assert.equal(s.book.tomato, 6);
sow(0, "mushroom"); s = E.apply(s, 0, { k: "harvest", p: 0 }, T0 + 9e9); assert.equal(s.plots.filter(Boolean).length, 1); assert(s.plots.find(Boolean).kid);
s.plots.fill(null); assert.equal(sow(0, "eggplant", T0 + 9 * HOUR).f, .7); assert.equal(sow(1, "cabbage").f, .7); // 저녁 9시 · 12월
const Y = (c, r, w) => E.yieldOf({ c, r, w: w ? [0, 1] : [], f: 1 });
assert.equal(Y("radish", .1).n, 6); assert.equal(Y("radish", .5).n, 2); assert.equal(Y("potato", 0).n, 1); assert.equal(Y("potato", .99).n, 5); assert.equal(Y("pea", .5, 1).n, 5); assert.equal(Y("corn", .1).coins, 12); assert.equal(Y("heartberry", .5, 1).hearts, 6);
Object.values(E.CROPS).forEach((c) => assert(c.nick && c.trait && c.say.length > 1 && c.sell * 2 > c.seed, c.name));

// 공방: 짓기 → 차례로 만들어짐 → 꺼내면 도감
s = E.newFarm(T0, 3); s.hearts = 40; s.coins = 500; s.items = { wheat: 20 };
no(() => E.apply(s, 0, { k: "make", r: "bread" }, T0), /먼저 지어/);
s = E.apply(s, 0, { k: "build", b: "kitchen" }, T0);
no(() => E.apply(s, 1, { k: "build", b: "kitchen" }, T0), /이미/);
s = E.apply(s, 0, { k: "make", r: "bread" }, T0); s = E.apply(s, 1, { k: "make", r: "bread" }, T0);
assert.equal(s.items.wheat, 10);
assert.equal(s.shops.kitchen.q[1].end, T0 + 10 * MIN);
no(() => E.apply(s, 0, { k: "take", b: "kitchen" }, T0 + MIN), /만드는 중/);
s = E.apply(s, 0, { k: "take", b: "kitchen" }, T0 + 5 * MIN);
assert.equal(s.items.bread, 1); assert.equal(s.shops.kitchen.q.length, 1);
s = E.apply(s, 0, { k: "make", r: "bread" }, T0 + 6 * MIN); s = E.apply(s, 0, { k: "make", r: "bread" }, T0 + 6 * MIN);
s.items.wheat = 9; no(() => E.apply(s, 0, { k: "make", r: "bread" }, T0 + 6 * MIN), /꽉/);

// 음식점: 짓기 → 메뉴(재료를 미리 씀) → 굽기 → 금빛에 내기 → 값 → 다음 손님 → 문 닫기
s = E.newFarm(T0, 5); s.hearts = 60; s.coins = 500; s.items = { carrot: 14, wheat: 4, egg: 3 };
no(() => E.apply(s, 0, { k: "open", menu: { carrotsoup: 1 } }, T0), /먼저 지어/);
s = E.apply(s, 0, { k: "build", b: "bistro" }, T0);
assert.deepEqual(E.menuFor(s, 5), { omurice: 3, carrotsoup: 2 }); assert.equal(E.portions(s, "carrotsoup"), 5); assert.equal(E.cafeCap(s), 8);
no(() => E.apply(s, 0, { k: "open", menu: {} }, T0), /메뉴/); no(() => E.apply(s, 0, { k: "open", menu: { carrotsoup: 9 } }, T0), /자리/); no(() => E.apply(s, 0, { k: "open", menu: { carrotsoup: 6 } }, T0), /모자란/);
no(() => E.apply(s, 0, { k: "open", menu: { lovecake: 1 } }, T0), /레벨/); no(() => E.apply(s, 0, { k: "open", menu: { constructor: 1 } }, T0), /없는/); no(() => E.apply(s, 0, { k: "open", menu: { carrotsoup: .5 } }, T0), /없는/);
s = E.apply(s, 0, { k: "open", menu: { carrotsoup: 2, omurice: 3 } }, T0);
assert.equal(s.items.carrot, 3); assert(!s.items.egg); assert.equal(s.cafe.run.tables.length, 2); assert.equal(s.cafe.run.queue.length, 3);
no(() => E.apply(s, 1, { k: "open", menu: { carrotsoup: 1 } }, T0), /이미/); no(() => E.apply(s, 1, { k: "close" }, T0), /손님이/); no(() => E.apply(s, 1, { k: "seats" }, T0), /닫고/); no(() => E.apply(s, 1, { k: "serve", t: 0 }, T0), /만들지/); no(() => E.apply(s, 1, { k: "cook", t: 7 }, T0), /없는 자리/);
let tc = T0 + 1000, c0 = s.coins, served = 0;
while (s.cafe.run.done < 5) {
  const i = s.cafe.run.tables.findIndex(Boolean), t = s.cafe.run.tables[i], late = served === 3;
  s = E.apply(s, served % 2, { k: "cook", t: i }, tc); no(() => E.apply(s, 1, { k: "cook", t: i }, tc), /이미/); no(() => E.apply(s, 0, { k: "serve", t: i }, tc + 100), /기다려/);
  tc = s.cafe.run.tables[i].end + (late ? 864e5 : 500); s = E.apply(s, 1, { k: "serve", t: i }, tc);    // 하루 뒤에 내도 타지 않음
  const b = s.cafe.run.tables[i]; assert.equal(b.gold, late ? 0 : 1); assert(b.tip >= (late ? 0 : Math.round(b.coins * .25))); no(() => E.apply(s, 0, { k: "pay", t: i }, tc + 100), /먹는/);
  tc += E.EAT; s = E.apply(s, 0, { k: "pay", t: i }, tc); served++;
}
const rn = s.cafe.run; assert.equal(s.coins - c0, rn.coins + rn.tip); assert.equal(rn.gold, 4); assert.equal(rn.combo, 1); assert.equal(Object.values(s.cafe.reg).reduce((a, b) => a + b), 5);
s = E.apply(s, 1, { k: "close" }, tc); no(() => E.apply(s, 0, { k: "close" }, tc), /이미/); assert.equal(s.cafe.run, null); assert(s.cafe.best > 0); assert.equal(s.stat.guest, 5);
s.coins = 2000; s.hearts = 700; s = E.apply(s, 0, { k: "seats" }, tc); s = E.apply(s, 0, { k: "pans" }, tc); assert.equal(s.cafe.seats, 3); assert.equal(s.cafe.pans, 3);
const cl = s.coins; s = E.apply(s, 0, { k: "look", w: "wall", i: "pink" }, tc); s = E.apply(s, 0, { k: "look", w: "wall", i: "cream" }, tc); s = E.apply(s, 0, { k: "look", w: "wall", i: "pink" }, tc); assert.equal(cl - s.coins, 80, "벽지는 한 번만 삼");
s = E.apply(s, 0, { k: "look", w: "prop", i: "cf_plant" }, tc); s = E.apply(s, 0, { k: "look", w: "prop", i: "cf_plant" }, tc); assert.equal(E.charm(s), 2); no(() => E.apply(s, 0, { k: "look", w: "wall", i: "toString" }, tc), /없는/);

// 낚시: 밤 물고기는 밤에만, 하루 열 번
const night = Date.UTC(2026, 11, 22, 12);
for (let i = 0; i < 100; i++) assert(E.fishFor(i / 100, T0) !== "fish_moon");
assert(Array.from({ length: 100 }, (_, i) => E.fishFor(i / 100, night)).includes("fish_moon"));
for (let i = 0; i < E.FISH_DAY; i++) s = E.apply(s, 0, { k: "fish", r: .1 }, T0);
no(() => E.apply(s, 0, { k: "fish", r: .1 }, T0), /내일/);
s = E.apply(s, 1, { k: "fish", r: .1 }, T0); s = E.apply(s, 0, { k: "fish", r: .1 }, T0 + 24 * HOUR);

// 이웃 이야기 네 단계 → 장식 선물, 치우면 선물로 돌아옴
s = E.newFarm(T0, 3); s.hearts = 3000;
E.STORY[0].forEach((q, i) => { s.items = Object.assign({}, q.need); no(() => E.apply(s, 0, { k: "story", w: 0, i: i + 1 }, T0), /이미/); s = E.apply(s, 0, { k: "story", w: 0, i }, T0); });
assert.equal(s.gifts.teatable, 1);
no(() => E.apply(s, 0, { k: "story", w: 0, i: 4 }, T0), /이미/);
s = E.apply(s, 0, { k: "place", kind: "teatable", x: 1, z: 6 }, T0); assert(!s.gifts.teatable);
no(() => E.apply(s, 0, { k: "place", kind: "teatable", x: 2, z: 6 }, T0), /이웃 이야기/);
s = E.apply(s, 0, { k: "remove", id: s.deco[s.deco.length - 1].id }, T0); assert.equal(s.gifts.teatable, 1);

// 길잡이 · 오늘의 부탁은 한 번만 받음
s = E.newFarm(T0, 3);
no(() => E.apply(s, 0, { k: "claim", i: 0 }, T0), /남았/);
for (let i = 0; i < 3; i++) s = E.apply(s, 0, { k: "plant", p: i, c: "carrot" }, T0);
s = E.apply(s, 0, { k: "claim", i: 0 }, T0); no(() => E.apply(s, 1, { k: "claim", i: 0 }, T0), /이미/);
const d0 = s.daily.d; s = E.apply(s, 0, { k: "visit" }, T0 + 24 * HOUR); assert(s.daily.d > d0);
no(() => E.apply(s, 0, { k: "daily", d: d0, i: 0 }, T0 + 24 * HOUR), /새로운/);

// 표에 적힌 것들이 서로 맞는지: 재료는 그 레벨에 구할 수 있고, 아이콘 파일이 있음
const fs = require("fs"), path = require("path");
const lvOf = (k) => (E.CROPS[k] || E.RECIPES[k] || Object.values(E.TREES).find((t) => t.fruit === k) || {}).lv || (E.FISH[k] ? E.FISH_LV : Math.min(...Object.values(E.ANIMALS).filter((a) => a.item === k).map((a) => a.lv)));
const okNeed = (n, lv, tag) => Object.keys(n).forEach((k) => assert(E.item(k) && lvOf(k) <= lv, `${tag}: ${k} 는 ${lvOf(k)}레벨`));
Object.entries(E.RECIPES).forEach(([k, r]) => { okNeed(r.need, r.lv, k); assert(E.SHOPS[r.at].lv <= r.lv, k); });
Object.entries(E.SHOPS).forEach(([k, b]) => okNeed(b.need, b.lv, k));
Object.entries(E.DISHES).forEach(([k, d]) => { okNeed(d.need, d.lv, k); const w = Object.keys(d.need).reduce((n, i) => n + E.item(i).sell * d.need[i], 0); assert(d.price >= w * 1.7 && d.price <= w * 2.6, `${k} 값 ${d.price} · 재료 ${w}`); });
Object.values(E.GUESTS).forEach((g) => assert(E.DISHES[g.love], g.name));
E.STORY.forEach((l, w) => l.forEach((q, i) => { okNeed(q.need, q.lv, E.NEIGHBORS[w].name + i); assert(!i || q.lv >= l[i - 1].lv); if (q.gift) assert(E.DECO[q.gift].gift); }));
const icon = (k) => assert(fs.existsSync(path.join(__dirname, "../assets/farm/icons", k + ".webp")), "아이콘 없음 " + k);
[E.CROPS, E.GOODS, E.RECIPES, E.FISH, E.DECO, E.SHOPS, E.DISHES, E.GUESTS, E.LOOKS].forEach((t) => Object.keys(t).forEach(icon));
E.NEIGHBORS.forEach((n) => icon(n.id)); Object.keys(E.ANIMALS).forEach((k) => icon(k === "bee" ? "beehive" : k));

// v6.10: 예전에 저장된 농장(새 칸이 없음)도 그대로 열림 · 가구는 겹치지 않음 · 놀이 보상은 하루 한도까지
{
  let o = E.newFarm(T0, 5); ["find", "bal", "trees", "home", "box", "ach", "games"].forEach((k) => delete o[k]);
  o = E.apply(o, 0, { k: "visit" }, T0); assert(o.find.list.length >= 5 && Array.isArray(o.trees));
  o.coins = 9999; o = E.apply(o, 0, { k: "furn", f: "f_rug", x: 0, z: 0, r: 0 }, T0); o = E.apply(o, 0, { k: "furn", f: "f_plush", x: 0, z: 0, r: 0 }, T0); // 러그 위에는 놓을 수 있음
  no(() => E.apply(o, 0, { k: "furn", f: "f_table", x: 0, z: 0, r: 0 }, T0), /놓을 수 없/); no(() => E.apply(o, 0, { k: "furn", f: "f_table", x: 3, z: 4, r: 0 }, T0), /놓을 수 없/);
  const c0 = o.coins; o = E.apply(o, 0, { k: "unfurn", id: o.home.f[1].id }, T0); o = E.apply(o, 0, { k: "furn", f: "f_plush", x: 2, z: 2, r: 0 }, T0); assert.equal(o.coins, c0, "보관함 가구는 값을 내지 않음");
  no(() => E.apply(o, 0, { k: "play", g: "catch", n: 10 }, T0), /레벨/);
  o.hearts = 100; let c = o.coins; for (let i = 0; i < 7; i++) o = E.apply(o, 0, { k: "play", g: "catch", n: 999 }, T0);
  assert.equal(o.coins - c, E.GAMES.catch.max * E.GAMES.catch.day); assert.equal(E.gamesLeft(o, 1, T0), E.GAMES.catch.day);
  o = E.apply(o, 0, { k: "box" }, T0); no(() => E.apply(o, 0, { k: "box" }, T0), /이미/); o = E.apply(o, 1, { k: "box" }, T0);
  let rain = 0; for (let h = 0; h < 2000; h += 2) if (E.weather(o, T0 + h * HOUR) !== "sun") rain++; assert(rain > 100 && rain < 240, "비 오는 때 " + rain);
}

// 90일 동안 무작위로 가꾸기 — 하루 여섯 번 들러 밭의 절반쯤을 가꿈
let seed = 99;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = (a) => a[Math.floor(rnd() * a.length)];
s = E.newFarm(T0, 1234);
let now = T0, did = {};
const lvDay = {};
for (let d = 0; d < 90; d++) {
  for (let v = 0; v < 6; v++) {          // 하루 여섯 번(둘이 세 번씩) 들름
    const who = v % 2;
    now += 4 * HOUR;
    const run = (m) => { try { s = E.apply(s, who, m, now); did[m.k] = (did[m.k] || 0) + 1; } catch (e) { if (!/[가-힣]/.test(e.message)) throw e; } };
    run({ k: "visit" });
    for (let i = 0; i < s.plots.length; i++) run({ k: "harvest", p: i });
    s.animals.forEach((a) => { run({ k: "gift", id: a.id }); run({ k: "pet", id: a.id }); });
    s.orders.slice().forEach((o) => run({ k: "order", id: o.id }));
    run({ k: "claim", i: s.main }); [0, 1, 2].forEach((i) => run({ k: "daily", d: s.daily.d, i }));
    s.story.forEach((i, w) => run({ k: "story", w, i }));
    Object.keys(E.SHOPS).forEach((b) => { run({ k: "build", b }); run({ k: "take", b }); });
    Object.keys(E.RECIPES).sort(() => rnd() - .5).slice(0, 3).forEach((r) => run({ k: "make", r }));
    if (s.cafe && !s.cafe.run && rnd() < .5) run({ k: "open", menu: E.menuFor(s, E.cafeCap(s)) });
    if (s.cafe && s.cafe.run) { for (let g = 0; g < 200 && s.cafe.run.done < s.cafe.run.n; g++) { now += 2000; s.cafe.run.tables.forEach((t, i) => { if (t) run({ k: ["cook", "serve", "pay"][t.st], t: i }); }); } run({ k: "close" }); }
    ["seats", "pans"].forEach((k) => run({ k })); if (s.cafe) run({ k: "look", w: "prop", i: pick(Object.keys(E.LOOKS)) });
    if (rnd() < 0.4) run({ k: "fish", r: rnd() });
    // v6.10: 줍기 · 풍선 · 선물 상자 · 비 · 도장 · 과일나무 · 우리 집 · 놀이
    (s.find ? s.find.list.slice() : []).forEach((f) => { if (rnd() < .7) run({ k: "pick", id: f.id }); });
    run({ k: "balloon" }); run({ k: "box" }); run({ k: "rain" });
    E.ACH.forEach((a) => run({ k: "ach", a: a.k }));
    Object.keys(E.TREES).forEach((t) => run({ k: "tree", kind: t, x: Math.floor(rnd() * 17) - 8, z: Math.floor(rnd() * 17) - 8 }));
    (s.trees || []).forEach((t) => run({ k: "shake", id: t.id }));
    if (rnd() < .5) run({ k: "furn", f: pick(Object.keys(E.FURN)), x: Math.floor(rnd() * 7) - 3, z: Math.floor(rnd() * 7) - 3, r: Math.floor(rnd() * 4) });
    if (s.home && s.home.f.length && rnd() < .1) run({ k: "unfurn", id: pick(s.home.f).id });
    if (rnd() < .1) run({ k: "paper", w: "wall", i: pick(Object.keys(E.WALLS)) });
    run({ k: "play", g: pick(["catch", "match"]), n: Math.floor(rnd() * 80) });
    if (rnd() < 0.2) run({ k: "skip", id: pick(s.orders).id });
    Object.keys(s.items).forEach((k) => { if (s.items[k] > 8) run({ k: "sell", i: k, n: s.items[k] - 8 }); });
    if (s.coins < 10) Object.keys(s.items).forEach((k) => run({ k: "sell", i: k, n: s.items[k] }));
    run({ k: "expand" });
    run({ k: "adopt", kind: pick(Object.keys(E.ANIMALS)) });
    const open = Object.keys(E.CROPS).filter((k) => E.CROPS[k].lv <= E.level(s));
    for (let i = 0; i < s.plots.length; i++) if (rnd() < .5) { run({ k: "plant", p: i, c: pick(open) }); run({ k: "water", p: i }); }
    if (rnd() < 0.3) run({ k: "place", kind: pick(Object.keys(E.DECO)), x: Math.floor(rnd() * 17) - 8, z: Math.floor(rnd() * 17) - 8, r: 1 });
    const l = E.level(s); if (!lvDay[l]) lvDay[l] = d + 1;
    assert(Number.isInteger(s.coins) && s.coins >= 0, "코인");
    assert(Number.isInteger(s.hearts), "하트");
    Object.values(s.items).forEach((n) => assert(Number.isInteger(n) && n > 0, "창고"));
    assert.equal(s.orders.length, 3);
    assert(JSON.stringify(s).length < 40000, "상태 크기");
  }
}
Object.keys({ harvest: 1, order: 1, gift: 1, adopt: 1, expand: 1, place: 1, build: 1, make: 1, take: 1, fish: 1, story: 1, claim: 1, daily: 1, open: 1, cook: 1, serve: 1, pay: 1, close: 1, seats: 1, pans: 1, look: 1, pick: 1, balloon: 1, box: 1, rain: 1, ach: 1, tree: 1, shake: 1, furn: 1, unfurn: 1, paper: 1, play: 1 }).forEach((k) => assert(did[k] > 0, k + " 가 한 번도 안 됨"));
assert.equal(s.plots.length, 24);
console.log("농장 규칙 시험 통과 · 단계별 처음 도달한 날", JSON.stringify(lvDay), "코인", s.coins, "길잡이", s.main + "/" + E.MAIN.length, "이야기", s.story.join(""), "도감", Object.keys(s.book).length, "상태", JSON.stringify(s).length + "자");
