// CREW MARBLE 공포맵(36칸 · 강령술 · 백룸 · 심야괴담회 · 저주 인형 · 프레디 · 흉가체험 · SCP) 시험 — node scripts/test-marble-horror.js
const A = require("assert"), D = "../assets/marble/js/";
const B = require(D + "board.js"), P = require(D + "places.js"), E = require(D + "economy.js"), MP = require(D + "maps.js"), G = require(D + "engine.js"), BOT = require(D + "bot.js"), CH = require(D + "characters.js"), H = require(D + "horror.js");
let n = 0; const ok = (name, f) => { try { f(); n++; } catch (e) { console.error("실패: " + name); throw e; } }, K = E.horror;
const seq = (...v) => () => (v.length ? v.shift() : .01), copy = (s) => JSON.parse(JSON.stringify(s)), last = (s, k) => s.log.filter((e) => e.k === k).pop();
const game = (k = 3, o = {}) => { const s = G.create({ map: "horror", players: Array.from({ length: k }, (_, i) => ({ name: "P" + i })), mode: "UNLIMITED", ...o }, G.rng(7), 1000); s.turn = s.first = 0; s.players.forEach((p) => { p.char = null; p.cash = 5000; p.laps = 1; }); return s; };
const clean = (x, at = "") => { if (Array.isArray(x)) { A.ok(x.length, "빈 배열 " + at); x.forEach((v, i) => { A.notEqual(v, null, at + i); clean(v, at + "." + i); }); } else if (x && typeof x === "object") Object.entries(x).forEach(([k, v]) => { A.notEqual(v, undefined, at + k); clean(v, at + "." + k); }); };
const PEND = ["hand", "door", "tales", "doll", "live", "cam"], NEW = ["hand", "nohand", "ghost", "drift", "door", "jar", "tale", "doll", "live", "cam", "skipped", "onedie", "stride", "veiled"];
const go = (s, m, rnd = G.rng(1), seat = G.actor(s)) => { const o = G.apply(s, seat, m, { rnd, now: 1000 }); o.log.reduce((a, e) => (A.ok(e.n > a, "차례 번호를 덮어쓴 일 " + e.k), e.n), 0); o.players.forEach((p) => A.ok(Number.isInteger(p.cash) && (p.cash >= 0 || o.pend), "돈 " + p.cash)); o.log.filter((e) => NEW.includes(e.k)).forEach((e) => clean(e, e.k)); if (o.ghosts) clean(o.ghosts, "ghosts"); if (o.pend && PEND.includes(o.pend.k)) clean(o.pend, "pend"); return o; };
const tile = (ty) => B.TILES.findIndex((t) => P.get(t.id).type === ty), at = (s, i, ...r) => { s = copy(s); s.phase = "roll"; s.pend = null; s.players[s.turn].pos = (i + 33) % 36; return go(s, { k: "roll" }, seq(.1, .3, ...r)); };
const LIVE = 3, CAM = 32;
const own = (s, i, o, lv = 0) => { s.own[i] = { o, lv, paid: 100 }; return s; };
const grab = (s, id, ...r) => { s = at(s, 8); s.pend.see = id; return go(s, { k: "hand" }, seq(...r)); }; // 그 귀신이 나오게

ok("칸: 36칸의 차례와 값이 정한 그대로", () => {
  MP.use("horror"); const price = (i) => (["city", "nature"].includes(P.get(B.TILES[i].id).type) ? G.price(i) : 0), name = (i) => P.get(B.TILES[i].id).short || P.get(B.TILES[i].id).name;
  A.deepEqual(B.TILES.map((_, i) => name(i) + (price(i) || "")), ["자정", "주온100", "그것120", "흉가체험", "SCP-999250", "애나벨160", "더 넌200", "컨저링220", "강령술", "백룸", "SCP-049300", "부산행240", "워킹데드260", "SCP-096350", "다루마280", "빨간마스크300", "장산범320", "강령술", "심야괴담회", "사이렌 헤드330", "SCP-173450", "드라큘라340", "디아블로360", "강령술", "자유로380", "호스텔400", "아미티빌420", "저주 인형", "강령술", "키사라기역460", "이누나키500", "SCP-682550", "피자가게", "살목지540", "옥수역580", "곤지암600"]);
  B.TILES.forEach((t) => A.ok((P.get(t.id).short || P.get(t.id).name).replace(/[ -]/g, "").length <= 6)); const g = {}; B.TILES.forEach((t) => { const p = P.get(t.id); if (p.type === "city") g[p.group] = (g[p.group] || 0) + 1; }); A.deepEqual(Object.values(g).sort(), [2, 2, 2, 3, 3, 3, 3, 3]);
  MP.use("world"); A.equal(B.SIZE, 40); A.equal(E.step("nature").toll["lake-louise"] > 0 || Object.keys(E.nature.toll).length, E.nature.toll["lake-louise"] > 0 || Object.keys(E.nature.toll).length); MP.use("horror");
});
ok("땅: 사고 · 통행료 · 같은 색 두 배는 용원과 같은 표", () => {
  let s = at(game(), 1); A.equal(s.pend.k, "buy"); s = go(s, { k: "buy", lv: 0 }); A.equal(s.own[1].o, 0); const h = G.toll(own(game(), 1, 1, 2), 1); MP.use("yongwon"); const y = G.toll(own(G.create({ map: "yongwon", players: [{}, {}] }, G.rng(1), 0), B.at.kyoto || 1, 1, 2), 1); A.ok(h > 0 && y > 0); MP.use("horror"); A.deepEqual(E.step("toll"), E.stages.yongwon.toll);
});
ok("SCP: 모을수록 통행료가 커지고 다섯을 모으면 승리", () => {
  const scp = B.TILES.map((t, i) => i).filter((i) => P.get(B.TILES[i].id).type === "nature"); A.equal(scp.length, 5); let s = game(); const t = []; scp.slice(0, 4).forEach((i) => { own(s, i, 0); t.push(G.toll(s, scp[0])); }); A.deepEqual(t, [200, 360, 600, 600]);
  s = at(s, scp[4]); s = go(s, { k: "buy", lv: 0 }); A.equal(s.phase, "end"); A.equal(s.win.why, "tour"); 
});
ok("강령술: 지나가도 되고, 스물네 귀신과 빈손이 모두 한 번씩 멈추지 않고 일함", () => {
  let s = at(game(), 8); A.equal(s.pend.k, "hand"); const c = copy(s.players); s = go(s, { k: "hand", no: 1 }); A.deepEqual(s.players, c); A.equal(Object.keys(H.GHOSTS).length, 25);
  const base = () => own(own(own(game(), 1, 0, 2), 5, 1, 1), 35, 0, 1), L = (id, ...r) => grab(base(), id, ...r), cash = (x) => x.players.map((p) => p.cash - 5000);
  s = L("saja"); A.deepEqual([s.pend.k, s.pend.ride], ["tales", 1]); A.throws(() => go(s, { k: "tales", prize: 1 })); s = go(s, { k: "tales", t: 35 }); A.equal(s.players[0].pos, 35);
  A.equal(L("grim").own[35].lv, 0); s = L("sadako"); A.equal(s.players[0].pos, 5); A.ok(last(s, "jump").steps === 0); A.deepEqual(cash(L("kaonashi")), [200, 0, 0]); A.equal(L("hanako").own[35].lv + L("hanako").own[1].lv, 4);
  A.deepEqual(cash(L("ryuk")).sort((a, b) => a - b), [-200, 0, 200]); s = L("sukuna"); A.deepEqual([s.turn, s.phase], [0, "roll"]); A.equal(L("rika").players[0].fame, 1);
  s = L("beelzebub"); A.deepEqual(cash(s), [-100, -100, -100]); A.equal(s.jar, 444 + 150); s = L("mammon"); A.deepEqual([cash(s)[0], s.jar], [-200, 544]); s = L("granny"); A.deepEqual(s.players.map((p) => p.one || 0), [0, 1, 1]); s = go(s, { k: "roll" }, seq(.1, .9)); A.equal(s.players[1].pos, 1); A.ok(!s.players[1].one);
  A.equal(L("aooni").players[0].pos, 10); A.equal(L("huggy").players[0].one, 1); A.equal(L("slender").players[0].veil, 1); A.equal(L("rush").players[0].pos, 13);
  s = base(); s.players[1].pos = 12; s.players[2].pos = 25; s = grab(s, "chucky"); A.deepEqual(s.players.map((p) => p.pos), [25, 12, 8]); s = L("ghostface"); A.deepEqual([s.players[0].pos, s.pend.k, s.pend.jar], [18, "tales", 444]);
  A.equal(L("dementor").players[0].skip, 1); s = L("demogorgon"); A.deepEqual([s.players[0].pos, s.pend.k], [9, "door"]); A.equal(L("valak").players[0].pos, 35); s = L("pennywise"); A.equal(s.players[0].pos, 11); s = L("jason"); A.equal(s.players[0].pos, 0); A.ok(last(s, "salary")); A.deepEqual(H.LATE, ["megan", "venom"]); H.LATE.length = 0; A.deepEqual(cash(L("megan")), [200, -100, -100]); A.equal(L("venom").players[0].twin, 1); H.LATE.push("megan", "venom"); A.deepEqual(cash(L("empty")), [0, 0, 0]);
});
ok("강령술: 나온 귀신은 다 나올 때까지 다시 안 나오고, 할 일이 없는 귀신은 건너뜀", () => {
  let s = game(), ids = Object.keys(H.GHOSTS).filter((x) => x !== "empty"); s.ghosts = ids.slice(1).concat("empty", "empty"); s = go(at(s, 8), { k: "hand" }); A.equal(last(s, "ghost").id, ids[0]); s = copy(s); s.turn = 0; s.ghosts = ids.slice(); s = go(at(s, 8), { k: "hand" }, seq(.01)); A.equal(s.ghosts.length, 1);
  for (let r = 0; r < 60; r++) { const e = last(go(at(game(), 8), { k: "hand" }, seq(r / 60)), "ghost"); A.ok(!["grim", "hanako", "valak"].includes(e.id)); }
});
ok("걸린 것들: 쉬기 · 두 배 이동 · 공짜 통행료 · 두 배로 받기", () => {
  let s = game(); s.players[1].skip = 1; s = go(at(s, 8), { k: "hand", no: 1 }); A.equal(s.turn, 2); A.ok(last(s, "skipped")); s = game(); s.players[0].twin = 1; s.phase = "roll"; s = go(s, { k: "roll" }, seq(.1, .3)); A.equal(s.players[0].pos, 6);
  s = own(game(), 11, 1, 2); s.players[0].veil = 1; s = at(s, 11); A.equal(s.players[0].cash, 5000); A.ok(last(s, "veiled") && !s.players[0].veil); s = own(game(), 11, 1, 2); const t = G.toll(s, 11); s.players[1].fame = 1; A.equal(G.fare(s, 11, 0), t * 2); s = at(s, 11); while (s.pend && s.pend.k === "toll") s = go(s, { k: "toll" }); A.ok(!s.players[1].fame); A.equal(s.players[1].cash, 5000 + t * 2);
});
ok("백룸: 도착하면 문 다섯, 갇히면 문 셋이나 200만, 두 번 더 틀리면 세 번째에는 그냥 나옴", () => {
  let s = at(game(2), 9); A.deepEqual([s.pend.k, s.pend.n], ["door", 5]); A.throws(() => go(s, { k: "door", pay: 1 })); const a = go(s, { k: "door", pick: 2 }, seq(.1)); A.deepEqual([a.players[0].rest, a.turn], [0, 1]); A.equal(last(a, "door").exit, 2);
  s = go(s, { k: "door", pick: 2 }, seq(.9, .5)); A.equal(s.players[0].rest, 1); A.notEqual(last(s, "door").exit, 2); const turn = (x) => { x = copy(x); x.turn = 1; return go(at(x, 8), { k: "hand", no: 1 }); };
  s = turn(s); A.deepEqual([s.turn, s.pend.k, s.pend.n, s.pend.fee], [0, "door", 3, 200]); const p = go(s, { k: "door", pay: 1 }); A.deepEqual([p.phase, p.players[0].cash, p.players[0].rest, p.jar], ["roll", 4800, 0, 544]); A.equal(go(s, { k: "door", pick: 0 }, seq(.1)).phase, "roll");
  s = go(s, { k: "door", pick: 0 }, seq(.9)); A.deepEqual([s.turn, s.players[0].rest], [1, 2]); s = go(turn(s), { k: "door", pick: 1 }, seq(.9)); s = turn(s); A.deepEqual([s.turn, s.phase, s.players[0].rest], [0, "roll", 0]); A.equal(last(s, "door").free, 1);
  s = game(); s.dbl = 2; s.phase = "roll"; s.players[0].pos = 0; s = go(s, { k: "roll" }, seq(.1, .1)); A.deepEqual([s.players[0].pos, s.pend && s.pend.k], [9, "door"]);
});
ok("심야괴담회: 상금을 받거나 이동, 10초 · 시간이 지나면 상금", () => {
  let s = at(game(3, { timer: true }), 18); A.deepEqual([s.pend.k, s.pend.jar, s.pend.sec, s.pend.tiles.length], ["tales", 444, 10, 26]); A.equal(s.due - 1000, 10000); const a = go(s, { k: "tales", prize: 1 }); A.deepEqual([a.players[0].cash, a.jar], [5444, 444]); const m = go(s, { k: "tales", t: 1 }); A.equal(m.players[0].pos, 1); A.ok(last(m, "salary")); A.equal(m.pend.k, "buy"); A.throws(() => go(s, { k: "tales", t: 8 }));
});
ok("저주 인형: 산 사람 하나가 잃고, 지난번 사람은 빠지고, 둘이면 빈자리가 생김", () => {
  let s = at(game(), 27); s = go(s, { k: "doll" }, seq(.5)); const e = last(s, "doll"); A.equal(e.amt, 200); A.equal(s.jar, 544); for (let r = 0; r < 20; r++) { const x = copy(s); x.turn = 0; A.notEqual(last(go(at(x, 27), { k: "doll" }, seq(r / 20)), "doll").to, e.to); } A.deepEqual(last(go(at(game(2), 27), { k: "doll" }, seq(.99)), "doll"), { k: "doll", p: 0, to: -1, amt: 0, seats: [0, 1, -1], jar: 444, ...(({ n, id }) => ({ ...(n && { n }), ...(id && { id }) }))(last(go(at(game(2), 27), { k: "doll" }, seq(.99)), "doll")) });
  const p = game(); p.players.forEach((x) => { x.cash = 30; }); A.ok(go(at(p, 27), { k: "doll" }).players.every((x) => x.alive && x.cash >= 0));
});
ok("흉가체험: 들키기 전에 끄면 1초에 50만, 들키면 200만", () => {
  let s = at(game(), LIVE, .9, .01, .5); A.equal(s.pend.end, 3500); A.equal(go(s, { k: "live", ms: 3400 }).players[0].cash, 5150); const h = go(s, { k: "live", ms: 9000 }); A.deepEqual([h.players[0].cash, h.jar], [4800, 544]); s = at(game(), LIVE, ...Array(12).fill(.9)); A.equal(s.pend.end, 0); A.equal(go(s, { k: "live", ms: 12000 }).players[0].cash, 5600);
});
ok("프레디: 모두가 보고 가장 빠른 한 사람이 300만, 화면은 씨앗 하나로 같음", () => {
  let s = at(game(), CAM); A.deepEqual(s.pend.wait, [0, 1, 2]); const S0 = H.scan(s.pend.seed); A.deepEqual(S0, H.scan(s.pend.seed)); A.equal(new Set(S0.rooms).size, 9); A.ok(S0.ms >= 2000 && S0.ms <= 6000 && S0.fakes.every((f) => f.at !== S0.at)); s = go(s, { k: "cam", v: 900 }, G.rng(1), 1); s = go(s, { k: "cam", v: 0 }, G.rng(1), 0); s = go(s, { k: "cam", v: 700 }, G.rng(1), 2); A.deepEqual(s.players.map((p) => p.cash), [5000, 5000, 5300]);
  s = at(game(), CAM); [0, 1, 2].forEach((k) => { s = go(s, { k: "cam", v: 0 }, G.rng(1), k); }); A.equal(last(s, "cam").won, -1); s = at(game(), CAM); s = go(s, { k: "quit" }, G.rng(1), 1); A.deepEqual(s.pend.wait, [0, 2]);
});
ok("자정: 딱 멈추면 땅 하나가 공짜로 한 단계", () => { const g = own(game(), 1, 0, 0); g.players[0].laps = 3; const s = at(g, 0); A.equal(s.pend.k, "develop"); A.equal(s.pend.list[0].cost, 0); });
ok("말: 화면의 글은 이 맵의 이름으로, 세계 여행은 그대로", () => {
  A.equal(MP.money("관광지 독점"), "SCP 격리 완료"); A.equal(MP.money("내 도시를 골라요"), "내 땅을 골라요"); A.equal(CH.of("gambler").ability, "백룸 탈출 · 따라잡기 확률"); MP.use("world"); A.equal(MP.money("내 도시를 골라요"), "내 도시를 골라요"); A.notEqual(CH.of("gambler").ability, "백룸 탈출 · 따라잡기 확률"); MP.use("horror");
});
ok("한 사람이 아무거나 눌러도 300번 안에 멈추지 않음(대신 두는 손 · 컴퓨터의 손)", () => { // 이기고 지는 것을 재는 시험이 아니라 막히는 칸이 없는지만
  const r = G.rng(5); let s = G.create({ map: "horror", mode: "UNLIMITED", players: [{ name: "a", kind: "com", level: "hard", char: "gambler" }, { name: "b", kind: "com", char: "fortuneteller" }, { name: "c", kind: "com" }] }, r, 0); const seen = new Set();
  for (let i = 0; i < 300 && s.phase !== "end"; i++) { const k = G.actor(s); s = go(s, i % 3 ? BOT.choose(s, k, r) : s.pend ? G.fallback(s) : { k: "roll" }, r, k); if (s.pend) seen.add(s.pend.k); } A.ok(seen.size > 4, [...seen].join());
});
console.log(`공포맵 시험 ${n}개 통과`);
