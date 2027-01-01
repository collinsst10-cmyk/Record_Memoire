// 복사본 — 고치지 말 것. 원본: assets/marble/js/space.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 우주맵(태양계 탐험)만의 규칙 (순수 함수, engine.js 가 자기 계산 함수 h 를 넘겨 만듦). 칸은 maps.js 의 space, 숫자는 economy.js 의 space, 화면은 space-ui.js, 결정과 까닭은 docs/marble/RULES.md
 *   발견: 안개 낀 천체에 처음 서면 FACTS 의 두 장 가운데 하나가 나오고(그 순간에 뽑음 → 온라인에서 미리 새지 않음) 경기 끝까지 그 땅에 붙음 · s.facts = { 칸: 몇째 카드 }
 *   힘: storm 폭풍 · heat 뜨거움 이용료 × rate | pull 센 중력: 상대가 바로 앞뒤 칸에 서면 끌려옴 | ice 얼음: 멈춘 상대는 다음에 주사위 하나만 | find 새 발견: 발견한 사람이 바로 상금
 *   태양 sun 햇빛 에너지 · swing 중력 도움(놓은 세기만큼 바로 날아감) · voyager 보이저 1호(신호를 보내면 두 차례 뒤 답장 p.mail) · scope 우주 망원경 · quiz 태양계 퀴즈(games.js 의 quiz, 모두 함께) · meteor 운석. 승리는 victory.js 의 planet
 */
(function (root) {
  const node = typeof module === "object" && module.exports, need = (n) => (node ? require("./" + n + ".js") : root.CM[n]), E = need("economy"), P = need("places");
  // 천체마다 진짜 사실 두 장 [글, 힘]. 출처는 프로젝트 폴더 우주맵/기획안.md 5장. 「있을 것으로 보여요」는 아직 확인 중이라는 뜻이라 「있어요」로 바꾸지 말 것
  const FACTS = {
    mercury: [["낮은 430도, 밤은 영하 180도예요", "heat"], ["하루가 한 해보다 두 배 길어요", "find"]],
    venus: [["태양계에서 가장 뜨거운 행성이에요", "heat"], ["거꾸로 돌아서 해가 서쪽에서 떠요", "find"]],
    earth: [["표면에 물이 출렁이는 단 하나의 행성이에요", "find"], ["바다가 표면의 71%를 덮어요", "find"]],
    moon: [["남극 그늘에 얼음이 있을 것으로 보여요", "ice"], ["중력이 지구의 6분의 1쯤이에요", "find"]],
    mars: [["먼지 폭풍이 행성 전체를 덮기도 해요", "storm"], ["「낙동강」 이름을 딴 골짜기가 있어요", "find"]],
    ceres: [["물이 많을 것으로 보여요", "ice"], ["소행성대에서 가장 커요", "find"]],
    jupiter: [["지구보다 큰 폭풍이 190년 넘게 이어져요", "storm"], ["지구가 1,000개 들어갈 만큼 커요", "pull"]],
    io: [["화산이 수백 개나 있는 위성이에요", "heat"], ["녹은 용암으로 된 호수가 있어요", "find"]],
    europa: [["얼음 밑에 바다가 있을 것으로 보여요", "ice"], ["그 물이 지구 바다의 두 배쯤일 수 있어요", "find"]],
    ganymede: [["태양계에서 가장 큰 위성, 행성인 수성보다 커요", "find"], ["알려진 위성 중 혼자 스스로 자기장을 만들어요", "find"]],
    saturn: [["위성이 290개가 넘어요", "pull"], ["넓은 고리의 두께가 대개 10m쯤이에요", "find"]],
    titan: [["물 대신 메탄 비가 내려요", "find"], ["두꺼운 공기가 감싸고 있어요", "find"]],
    enceladus: [["얼음 틈으로 물을 뿜어요", "ice"], ["얼음 밑에 바다가 있어요", "find"]],
    uranus: [["한쪽 겨울이 21년이나 이어져요", "ice"], ["거의 누워서 돌아요", "find"]],
    neptune: [["시속 2,000km가 넘는 바람이 불어요", "storm"], ["수학으로 자리를 먼저 찾아낸 행성이에요", "find"]],
    triton: [["큰 위성 가운데 혼자 거꾸로 돌아요", "find"], ["질소 얼음 땅에서 검은 먼지가 솟았어요", "ice"]],
    pluto: [["하트 무늬가 있어요", "find"], ["행성이었다가 2006년에 왜행성이 됐어요", "find"]],
    charon: [["지름이 명왕성의 절반이나 돼요", "find"], ["늘 같은 쪽만 명왕성을 바라봐요", "find"]],
    eris: [["가장 따뜻해도 영하 200도보다 추워요", "ice"], ["태양을 한 바퀴 도는 데 557년 걸려요", "find"]],
    sedna: [["영하 240도보다 따뜻해지지 않아요", "ice"], ["태양을 한 바퀴 도는 데 1만 년이 넘게 걸려요", "find"]],
    oort: [["얼음 덩어리들이 모여 있을 것으로 보여요", "ice"], ["아직 아무도 직접 보지 못했어요", "find"]],
  };
  // 힘마다 [이름, 땅에 적는 글, 낼 때 보이는 까닭]
  const POWERS = {
    storm: ["거센 폭풍", "이용료 1.5배", "거센 폭풍을 막는 값까지"], heat: ["뜨거운 열", "이용료 1.5배", "뜨거운 열을 막는 값까지"],
    pull: ["센 중력", "앞뒤 칸에 선 상대를 끌어와요", "센 중력에 끌려왔어요"], ice: ["꽁꽁 얼음", "멈춘 상대는 다음에 주사위 하나만", "꽁꽁 얼음길"], find: ["새 발견", "발견한 사람에게 상금", ""],
  };
  // 영화 칸(사용자 2027-01-02 「영화요소는 … 게임판에 있으면 좋겠는데」 「이대로 넣기」): 칸 종류마다 「진짜는?」 한 줄. 작품의 제목 · 이름 · 대사는 쓰지 않음. 출처는 기획안.md 12장
  const REAL = {
    worm: "이론에는 있지만, 저절로 생긴 것은 지나갈 만큼 오래 버티지 못한대요. 구멍이 아니라 공처럼 보인대요", dim: "진짜 태양은 앞으로 50억 년쯤 더 빛나요", rose: "작은 장미가 우주왕복선을 타고 가서 새로운 향기를 냈어요",
    farm: "우주정거장에서 기른 상추를 2015년에 정말 먹었어요", train: "우리 은하는 빛으로 건너도 10만 년쯤 걸려요", wreck: "사람 몸에 사는 미생물도 우주정거장까지 몰래 따라가 살아요",
  };
  const X2 = { storm: 1, heat: 1 }; // 이용료에 곱하는 힘

  /* ---------- 퀴즈 문제 ---------- 표에서 만듦. 이 판에서 이미 발견한 천체만 나오고, 둘이 안 되면 「행성일까 아닐까」만
     [무엇, 지름(km, 견주기용), 태양에서 가까운 차례(행성만)]. 크기가 5% 안으로 비슷한 것끼리는 묻지 않음(천왕성과 해왕성, 가니메데와 타이탄) */
  const BODY = {
    mercury: ["행성", 4879, 1], venus: ["행성", 12104, 2], earth: ["행성", 12742, 3], moon: ["지구의 위성", 3475], mars: ["행성", 6779, 4], ceres: ["왜행성", 946], jupiter: ["행성", 139820, 5], io: ["목성의 위성", 3643], europa: ["목성의 위성", 3122], ganymede: ["목성의 위성", 5268],
    saturn: ["행성", 116460, 6], titan: ["토성의 위성", 5150], enceladus: ["토성의 위성", 504], uranus: ["행성", 50724, 7], neptune: ["행성", 49244, 8], triton: ["해왕성의 위성", 2707], pluto: ["왜행성", 2377], charon: ["명왕성의 위성", 1212], eris: ["왜행성", 2326],
  };
  // 「이 발견은 어디일까요」의 틀린 보기: 그 사실이 들어맞을 수 없는 천체만(비슷한 천체를 적지 말 것 — 얼음이나 대기가 함께 있는 곳은 답이 둘이 됨)
  const FOIL = {
    mercury: ["earth", "jupiter", "neptune"], venus: ["mars", "jupiter", "earth"], earth: ["mars", "mercury", "saturn"], moon: ["jupiter", "saturn", "venus"], mars: ["mercury", "jupiter"], ceres: ["mercury", "venus"], jupiter: ["mars", "earth", "mercury"], io: ["moon", "earth", "mars"], europa: ["mercury", "venus", "mars"], ganymede: ["moon", "europa"],
    saturn: ["earth", "mars", "venus"], titan: ["moon", "mercury"], enceladus: ["mercury", "venus", "mars"], uranus: ["earth", "jupiter", "venus"], neptune: ["mercury", "earth", "mars"], triton: ["moon", "ganymede"], pluto: ["mars", "mercury", "jupiter"], charon: ["mars", "jupiter"], eris: ["mercury", "venus", "mars"], sedna: ["earth", "mars"], oort: ["mars", "venus", "moon"],
  };
  const nm = (id) => P.PLACES[id].name, josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
  // found = [[천체, 몇째 카드]]. → { q 물음, a [보기 둘], ok 맞는 보기, why 맞힌 뒤의 한 줄 }
  function quiz(rnd, found) {
    const one = (a) => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))], ids = found.map((x) => x[0]), body = ids.filter((id) => BODY[id]), star = ids.filter((id) => BODY[id] && BODY[id][2]), flip = rnd() < .5, pair = (q, good, bad, why) => ({ q, a: flip ? [bad, good] : [good, bad], ok: flip ? 1 : 0, why });
    const two = (list, fit) => { const all = []; list.forEach((x, i) => list.slice(i + 1).forEach((y) => fit(x, y) && all.push([x, y]))); return all.length ? one(all) : null; }, kinds = ["kind"];
    const big = body.length > 1 && two(body, (x, y) => Math.max(BODY[x][1], BODY[y][1]) / Math.min(BODY[x][1], BODY[y][1]) > 1.06), near = star.length > 1 && two(star, () => true); if (ids.length > 1) { if (big) kinds.push("big"); if (near) kinds.push("near"); kinds.push("fact", "fact"); }
    const k = one(kinds);
    if (k === "big") { const [x, y] = BODY[big[0]][1] > BODY[big[1]][1] ? big : [big[1], big[0]]; return pair("어느 쪽이 더 클까요?", nm(x), nm(y), `${nm(x)}${josa(nm(x), "이", "가")} ${nm(y)}보다 커요`); }
    if (k === "near") { const [x, y] = BODY[near[0]][2] < BODY[near[1]][2] ? near : [near[1], near[0]]; return pair("태양에 더 가까운 행성은?", nm(x), nm(y), `${nm(x)}${josa(nm(x), "은", "는")} 태양에서 ${BODY[x][2]}번째 행성이에요`); }
    if (k === "fact") { const [id, c] = one(found); return pair(`「${FACTS[id][c][0]}」 어디일까요?`, nm(id), nm(one(FOIL[id])), `${nm(id)}에서 발견했어요`); }
    const id = body.length ? one(body) : one(["earth", "moon", "mars", "pluto"]), yes = !!BODY[id][2], n = nm(id); return { q: `${n}${josa(n, "은", "는")} 행성일까요?`, a: ["행성이에요", "행성이 아니에요"], ok: yes ? 0 : 1, why: `${n}${josa(n, "은", "는")} ${BODY[id][0]}${josa(BODY[id][0], "이에요", "예요")}` };
  }

  function make(h) {
    const { bad, log, ask, done, give } = h, N = () => h.TILES.length, id = (i) => h.TILES[i].id;
    const card = (s, i) => { const c = s.facts && s.facts[i], f = c != null && FACTS[id(i)]; return f ? { c, text: f[c][0], k: f[c][1] } : null; }; // 그 칸에서 발견한 것. 아직이면 null
    const foggy = (s, i) => !!s.facts && !!FACTS[id(i)] && !(i in s.facts), power = (s, i) => { const f = card(s, i); return f ? f.k : null; }, rate = (s, i) => { const k = power(s, i); return X2[k] && E.space ? { k, rate: E.space.rate } : null; };
    const found = (s) => Object.keys(s.facts || {}).map((i) => [id(+i), s.facts[i]]);
    // 안개를 걷음. by = 발견한 사람(null 이면 운석이 걷음: 상금 없음), far = 망원경으로 멀리서
    function reveal(s, i, by, far) {
      const two = FACTS[id(i)], eye = by != null ? h.perk(s, by, "omen") : 0, c = eye && s.rnd() < eye && (two[0][1] === "find") !== (two[1][1] === "find") ? (two[0][1] === "find" ? 1 : 0) : s.rnd() < .5 ? 0 : 1, k = two[c][1], amt = k === "find" && by != null ? E.space.find : 0; s.facts[i] = c; if (amt) give(s, by, amt); log(s, "find", { p: by == null ? s.turn : by, t: i, c, pw: k, ...(amt && { amt }), ...(far && { far: 1 }), ...(by == null && { rock: 1 }) });
    }
    // 센 중력: 칸 i 에 선 사람이 끌려갈 칸(없으면 null). 모서리에 선 사람은 안 끌림
    function drag(s, i, seat) {
      if (!s.facts || h.TILES[i].corner) return null;
      for (const j of [i - 1, (i + 1) % N()]) { const o = s.own[j]; if (o && power(s, j) === "pull" && s.players[o.o].alive && h.teamOf(s, o.o) !== h.teamOf(s, seat)) return j; } return null;
    }
    function chill(s, i) { const p = s.players[s.turn]; if (power(s, i) !== "ice" || p.web) return; p.web = 2; log(s, "chill", { p: s.turn, t: i }); } // web 2 = 얼음길(1 은 캡슐의 거미줄)
    const fog = (s) => h.TILES.map((t) => t.i).filter((i) => foggy(s, i));
    const far = (i) => h.TILES[i].side > 0 && id(i) !== "oort"; // 망원경은 태양 쪽(첫 줄)을 못 보고, 오르트 구름은 아직 아무도 못 봤음
    const LAND = {
      scope(s) { const tiles = fog(s).filter(far); if (!tiles.length) { give(s, s.turn, E.space.empty); log(s, "sky", { p: s.turn, amt: E.space.empty }); return done(s); } ask(s, { k: "scope", tiles }); },
      meteor(s) { ask(s, { k: "meteor" }); },
      quiz(s) { const q = E.space.quiz, sd = Math.floor(s.rnd() * 1e6); log(s, "play", { p: s.turn, game: "quiz" }); h.match(s, "quiz", { sec: q.sec, prize: q.win, quiz: quiz(h.rng(sd), found(s)) }); },
    };
    /* ---------- 영화 칸 ---------- 땅이 아니고, 이용료를 막거나 깎지 않음 */
    const F = () => E.space.film, kin = (t) => h.TILES.filter((x) => x.type === t).map((x) => x.i), crop = (s) => Math.min(F().farm.max, F().farm.grow * (s.round - (s.farm || 0)));
    const wild = (s, k) => h.tilesOf(s, k).filter((i) => s.own[i].lv < 4 && !h.locked(s, i)); // 장미를 심을 수 있는 내 땅(랜드마크는 이미 안전)
    LAND.worm = (s) => { const k = s.turn, p = s.players[k], from = p.pos, to = kin("worm").find((i) => i !== from); if (to != null) p.pos = to; log(s, "worm", { p: k, from, t: p.pos }); done(s); }; // 반대쪽으로 나오고 차례가 끝남. 태양을 지난 것이 아님
    LAND.dim = (s) => { const to = s.players.map((_, i) => i).filter((i) => i !== s.turn && s.players[i].alive); if (to.length < 2) return dusk(s, to[0]); ask(s, { k: "dim", to }); };
    LAND.rose = (s) => { const tiles = wild(s, s.turn); if (!tiles.length) { give(s, s.turn, F().rose.empty); log(s, "norose", { p: s.turn, amt: F().rose.empty }); return done(s); } ask(s, { k: "rose", tiles }); };
    LAND.farm = (s) => { const amt = crop(s); s.farm = s.round; if (amt) give(s, s.turn, amt); log(s, "farm", { p: s.turn, amt }); done(s); };
    LAND.train = (s) => ask(s, { k: "train", tiles: h.TILES.filter((t) => t.corner).map((t) => t.i) });
    LAND.wreck = (s) => ask(s, { k: "wreck" });
    // 태양 구하기: s.dim = [{ p 고른 사람, to 짝, until 이 라운드까지 }](사람마다 하나)
    function dusk(s, to) { const k = s.turn, left = F().dim.rounds; s.dim = (s.dim || []).filter((x) => x.p !== k).concat({ p: k, to, until: s.round + left }); log(s, "dim", { p: k, to, left }); done(s); }
    function dawn(s) { // 태양을 지나거나 도착함(웜홀은 아님)
      const k = s.turn, hit = (s.dim || []).filter((x) => x.p === k || x.to === k); if (!hit.length) return; s.dim = s.dim.filter((x) => !hit.includes(x)); if (!s.dim.length) delete s.dim;
      hit.forEach((x) => { const pal = x.to != null && s.players[x.to].alive ? x.to : null, { win, pal: half } = F().dim; give(s, x.p, win); if (pal != null) give(s, pal, half); log(s, "dawn", { p: x.p, by: k, amt: win, ...(pal != null && { to: pal, half }) }); });
    }
    function expire(s) { if (!s.dim) return; const out = s.dim.filter((x) => x.until < s.round); s.dim = s.dim.filter((x) => x.until >= s.round); if (!s.dim.length) delete s.dim; out.forEach((x) => log(s, "dimend", { p: x.p, to: x.to })); }
    function gone(s, k) { ["stow", "alien", "mail"].forEach((x) => delete s.players[k][x]); if (s.dim) { s.dim = s.dim.filter((x) => x.p !== k); s.dim.forEach((x) => { if (x.to === k) x.to = null; }); if (!s.dim.length) delete s.dim; } }
    // 버려진 우주선: stow = 탔을지도 모름. 정말 탔는지는 다음 차례가 시작될 때 뽑으므로 숨겨 둔 값이 어디에도 없음. alien = 지금까지 먹은 횟수
    function critter(s) {
      const k = s.turn, p = s.players[k], eat = F().wreck.eat; if (p.stow) { delete p.stow; if (s.rnd() < F().wreck.odds) p.alien = 0; log(s, "stow", { p: k, on: p.alien != null ? 1 : 0 }); } if (p.alien == null) return;
      const amt = Math.min(p.cash, eat[p.alien]); give(s, k, -amt); p.alien++; const full = p.alien >= eat.length; log(s, "munch", { p: k, amt, n: p.alien, ...(full && { full: 1 }) }); if (full) delete p.alien; // 가진 만큼만. 외계 생물 때문에 파산하지 않음
    }
    function dock(s, i) { const p = s.players[s.turn]; if (p.alien == null || !h.TILES[i].corner) return; delete p.alien; log(s, "eject", { p: s.turn, t: i }); } // 모서리에 딱 멈추면 우주 밖으로
    // 태양: 내 땅마다 햇빛 에너지. 태양에서 멀수록 적음
    function sun(s) { const a = h.tilesOf(s, s.turn), amt = a.reduce((n, i) => n + (E.space.sun[h.TILES[i].side] || 0), 0); if (amt) give(s, s.turn, amt); log(s, "sun", { p: s.turn, amt, n: a.length }); done(s); }
    LAND.swing = (s) => ask(s, { k: "swing" });
    LAND.voyager = (s) => ask(s, { k: "signal", see: ["cash", "build", "rose"] });
    // 보이저의 답장: p.mail = [{ k, left }]. 자기 차례가 올 때마다 하나씩 줄고, 0 이 되면 주사위 전에 도착
    function tick(s) { critter(s); (s.players[s.turn].mail || []).forEach((m) => { m.left--; }); }
    function post(s) {
      const k = s.turn, p = s.players[k], i = (p.mail || []).findIndex((m) => m.left <= 0); if (i < 0) return false; const [m] = p.mail.splice(i, 1); if (!p.mail.length) delete p.mail;
      const list = m.k === "build" ? h.growable(s, k) : [], tiles = m.k === "rose" ? wild(s, k) : [], cash = m.k === "cash" || !(list.length || tiles.length); log(s, "reply", { p: k, what: m.k, ...(cash && { amt: E.space.mail.cash }) });
      if (cash) { give(s, k, E.space.mail.cash); return post(s); } s.pre = 1; if (list.length) ask(s, { k: "develop", tiles: list.map((x) => x.t), list }); else ask(s, { k: "rose", tiles }); return true;
    }
    const ACT = {
      dim(s, m) { if (!s.pend.to.includes(m.to)) bad("함께할 사람을 골라 주세요."); s.pend = null; dusk(s, m.to); },
      rose(s, m) { if (!s.pend.tiles.includes(m.t)) bad("내 땅 하나를 골라 주세요."); s.pend = null; const until = s.round + F().rose.rounds; s.locks = (s.locks || []).concat({ t: m.t, o: s.turn, until }); log(s, "rose", { p: s.turn, t: m.t, until }); done(s); },
      train(s, m) { const at = s.players[s.turn].pos; if (!s.pend.tiles.includes(m.t) || m.t === at) bad("갈 역을 골라 주세요."); s.pend = null; log(s, "train", { p: s.turn, t: m.t }); h.walk(s, (m.t - at + N()) % N(), "jump"); },
      wreck(s) { s.pend = null; const p = s.players[s.turn]; give(s, s.turn, F().wreck.win); if (p.alien == null) p.stow = 1; log(s, "wreck", { p: s.turn, amt: F().wreck.win }); done(s); },
      swing(s, m) { const [lo, hi] = E.space.swing, n = m.n; if (!Number.isInteger(n) || n < lo || n > hi) bad("날아갈 수 없는 칸 수예요."); s.pend = null; log(s, "swing", { p: s.turn, n }); h.walk(s, n, "jump"); },
      signal(s, m) { const p = s.players[s.turn]; if (!s.pend.see.includes(m.what)) bad("보낼 수 없는 신호예요."); s.pend = null; (p.mail = p.mail || []).push({ k: m.what, left: E.space.mail.wait }); log(s, "signal", { p: s.turn, what: m.what, left: E.space.mail.wait }); done(s); },
      find(s) { const i = s.pend.t; s.pend = null; reveal(s, i, s.turn); h.property(s, i); },
      scope(s, m) {
        const k = s.turn; if (!s.pend.tiles.includes(m.t)) bad("안개 낀 천체를 골라 주세요."); s.pend = null; log(s, "scope", { p: k, t: m.t }); reveal(s, m.t, k, true);
        const lv = h.levels(s, m.t, k, -1); if (h.reach(s, k) < lv[0].cost) { log(s, "poor", { p: k, t: m.t }); return done(s); } ask(s, { k: "buy", t: m.t, lv, far: 1 });
      },
      meteor(s, m) {
        const t = m.t, k = s.turn; if (!Number.isInteger(t) || t < 0 || t >= N() || h.TILES[t].corner) bad("운석이 떨어질 수 없는 칸이에요."); s.pend = null; const o = s.own[t], city = o && h.isCity(t), hit = city && o.lv > 0 && o.lv < 4 && !h.locked(s, t);
        if (hit) o.lv = E.down(o.lv); log(s, "meteor", { p: k, t, ...(hit && { hit: 1, to: o.o, lv: o.lv }), ...(city && !hit && { safe: o.lv === 4 ? 1 : h.locked(s, t) ? 2 : 0 }), ...(foggy(s, t) && { fog: 1 }) }); if (foggy(s, t)) reveal(s, t, null); done(s);
      },
    };
    const planets = (s) => h.TILES.filter((t) => P.PLACES[t.id].planet).map((t) => t.i);
    function fallback(s) { const q = s.pend; return q.k === "find" ? { k: "find" } : q.k === "scope" ? { k: "scope", t: q.tiles[s.seq % q.tiles.length] } : q.k === "meteor" ? { k: "pass" } : q.k === "swing" ? { k: "swing", n: E.space.swing[0] + (s.seq % (E.space.swing[1] - E.space.swing[0] + 1)) } : q.k === "signal" ? { k: "signal", what: "cash" } : q.k === "dim" ? { k: "dim", to: q.to[s.seq % q.to.length] } : q.k === "rose" ? { k: "rose", t: q.tiles[0] } : q.k === "train" ? { k: "train", t: q.tiles[0] } : q.k === "wreck" ? { k: "pass" } : null; }
    return { far, crop, wild, dawn, dock, expire, gone, card, foggy, power, rate, found, drag, chill, planets, sun, tick, post, LAND, ACT, fallback };
  }
  const X = { FACTS, POWERS, REAL, BODY, FOIL, quiz, make };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).space = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
