/**
 * 추억 부자 — 카드 게임 규칙 (화면 · 저장 없이 규칙만, 사용자 요청 2026-12-19 「조안이랑 같이하게」)
 * ---------------------------------------------------------
 * 두 사람이 각자 휴대폰으로 함께 하는 카드 게임. 우리가 다닌 곳(카페 · 산책길 · 맛집 …)을 장소 카드로 모아
 * 서로 다른 「추억 세트」 3개를 먼저 완성하면 이김. 돈 카드는 은행에, 행동 카드로 임대료 · 선물을 받음.
 *   - 상태(state)는 JSON 하나. apply(state, who, move) 가 새 상태를 돌려주거나, 안 되는 수면 Error(한국어)를 던짐
 *   - 같은 상태 + 같은 수 → 언제나 같은 결과(섞기도 상태 안의 rng 로) → 두 휴대폰이 같은 규칙으로 계산
 *   - 다른 게임의 이름 · 그림 · 장소를 쓰지 않음 — 카드 이름 · 구성은 Memoire 에 맞게 새로 만든 것
 * 카드 구성을 바꾸려면 아래 SETS · 목록만 고치면 됨 (id 는 순서대로 저절로 붙음, 진행 중인 게임은 새 게임부터 적용)
 */
(function (root) {
  "use strict";

  /* ---------- 추억 세트 (색) ---------- */
  // size: 완성에 필요한 장수 · rent: 가진 장수별 임대료(만) · v: 장소 카드 한 장의 돈 가치
  const SETS = {
    cafe: { name: "카페",     size: 2, rent: [1, 2],       v: 1, places: ["단골 카페", "루프탑 카페"] },
    walk: { name: "산책길",   size: 2, rent: [1, 3],       v: 1, places: ["강변 산책길", "벚꽃길"] },
    eats: { name: "맛집",     size: 3, rent: [1, 2, 4],    v: 2, places: ["국밥집", "파스타집", "야시장"] },
    knit: { name: "뜨개",     size: 3, rent: [1, 2, 4],    v: 2, places: ["털실 가게", "뜨개 카페", "조안코안 작업실"] },
    trip: { name: "여행길",   size: 4, rent: [1, 2, 3, 4], v: 2, places: ["공항", "기차역", "버스터미널", "게스트하우스"] },
    sea:  { name: "바다",     size: 3, rent: [2, 3, 6],    v: 3, places: ["등대", "노을 해변", "바닷가 산책로"] },
    date: { name: "데이트",   size: 3, rent: [2, 4, 6],    v: 3, places: ["영화관", "전시회", "놀이공원"] },
    home: { name: "우리 집",  size: 2, rent: [3, 8],       v: 4, places: ["신혼집", "우리 집 거실"] },
  };
  const COLORS = Object.keys(SETS);
  const WIN = 3;          // 완성 세트 수
  const PLAYS = 3;        // 한 차례에 낼 수 있는 카드
  const HAND_MAX = 7;     // 차례가 끝날 때 손에 남길 수 있는 카드
  const NO_EXTRA = ["trip"]; // 꽃다발 · 케이크를 올릴 수 없는 세트

  // 행동 카드 — act: 규칙 이름 · n: 장수 · v: 돈 가치
  const ACTIONS = [
    { act: "no",     n: 3, v: 4, name: "미안, 안 돼",      text: "나에게 쓴 행동 카드를 막아요. 막은 걸 다시 막을 수도 있어요." },
    { act: "draw",   n: 8, v: 1, name: "한 바퀴 더",        text: "카드 2장을 더 뽑아요." },
    { act: "bday",   n: 3, v: 2, name: "기념일 선물",       text: "상대에게 2만을 받아요." },
    { act: "debt",   n: 3, v: 3, name: "데이트 비용 정산",  text: "상대에게 5만을 받아요." },
    { act: "sly",    n: 3, v: 3, name: "살짝 가져가기",     text: "상대의 완성되지 않은 세트에서 장소 1장을 가져와요." },
    { act: "swap",   n: 3, v: 3, name: "서로 바꾸기",       text: "완성되지 않은 세트끼리 장소 1장씩 바꿔요." },
    { act: "break",  n: 2, v: 5, name: "통째로 이사",       text: "상대가 완성한 세트 하나를 통째로 가져와요." },
    { act: "double", n: 2, v: 1, name: "두 배로!",          text: "임대료 카드와 함께 내면 임대료가 두 배예요. (2장 낸 걸로 셈)" },
    { act: "house",  n: 3, v: 3, name: "꽃다발",            text: "완성한 세트에 올리면 임대료 +3만. (여행길 제외)" },
    { act: "hotel",  n: 2, v: 4, name: "케이크",            text: "꽃다발이 있는 세트에 올리면 임대료 +4만." },
  ];
  // 임대료 카드: colors 중 하나를 골라 받음 (any = 아무 세트)
  const RENTS = [
    { colors: ["cafe", "walk"], n: 2, v: 1 },
    { colors: ["eats", "knit"], n: 2, v: 1 },
    { colors: ["sea", "date"],  n: 2, v: 1 },
    { colors: ["trip", "home"], n: 2, v: 1 },
    { colors: "any",            n: 3, v: 3 },
  ];
  // 두 가지 세트 중 하나로 쓰는 만능 장소, rainbow = 아무 세트 (돈 가치 없음 · 은행에 못 넣음)
  const WILDS = [
    { colors: ["cafe", "walk"], v: 1 },
    { colors: ["eats", "knit"], v: 2 },
    { colors: ["trip", "walk"], v: 2 },
    { colors: ["sea", "date"],  v: 3 },
    { colors: ["date", "home"], v: 4 },
    { colors: ["trip", "sea"],  v: 4 },
    { colors: "any", v: 0 },
    { colors: "any", v: 0 },
  ];
  const MONEY = [[1, 6], [2, 5], [3, 3], [4, 3], [5, 2], [10, 1]];

  /* ---------- 카드 목록 (id: c0, c1 …) ---------- */
  const CARDS = {};
  (function build() {
    let i = 0;
    const add = (c) => { const id = "c" + i++; CARDS[id] = Object.assign({ id }, c); };
    COLORS.forEach((k) => SETS[k].places.forEach((name) => add({ t: "prop", color: k, v: SETS[k].v, name })));
    WILDS.forEach((w) => add({ t: "wild", colors: w.colors, v: w.v, name: w.colors === "any" ? "어디든 추억" : "만능 장소" }));
    MONEY.forEach(([v, n]) => { for (let j = 0; j < n; j++) add({ t: "money", v, name: v + "만" }); });
    ACTIONS.forEach((a) => { for (let j = 0; j < a.n; j++) add({ t: "action", act: a.act, v: a.v, name: a.name, text: a.text }); });
    RENTS.forEach((r) => { for (let j = 0; j < r.n; j++) add({ t: "rent", colors: r.colors, v: r.v, name: "임대료", text: r.colors === "any" ? "아무 세트나 골라 상대에게 임대료를 받아요." : "고른 세트의 임대료를 상대에게 받아요." }); });
  })();

  /* ---------- 도움 함수 ---------- */
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const fail = (msg) => { const e = new Error(msg); e.game = true; throw e; };
  const card = (id) => CARDS[id] || fail("없는 카드예요.");
  const other = (who) => 1 - who;
  const canBe = (c, color) => c.t === "prop" ? c.color === color
    : c.t === "wild" ? (c.colors === "any" || c.colors.includes(color)) : false;

  // 섞기 · 뽑기에 쓰는 난수 (상태 안에 저장 → 두 기기가 같은 결과)
  function rand(s) {
    s.rng = (Math.imul(s.rng ^ (s.rng >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0;
    let t = s.rng;
    t = Math.imul(t ^ (t >>> 12), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(s, list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand(s) * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  function draw(s, who, n) {
    const p = s.p[who];
    for (let k = 0; k < n; k++) {
      if (!s.deck.length) {
        if (!s.discard.length) break;
        s.deck = shuffle(s, s.discard);
        s.discard = [];
        log(s, "버린 카드를 섞어 다시 뽑을 더미로 만들었어요.");
      }
      p.hand.push(s.deck.pop());
    }
  }
  // 「준호가 · 조안이」처럼 받침에 맞는 조사 (이(가) · 을(를) · 은(는) · 으로(로))
  function josa(text) {
    return text.replace(/(이\(가\)|을\(를\)|은\(는\)|으\(로\))/g, (m, _x, at) => {
      let i = at - 1;
      while (i >= 0 && !/[가-힣0-9A-Za-z]/.test(text[i])) i--;
      const ch = text[i] || "";
      const code = ch.charCodeAt(0) - 0xac00;
      const has = code >= 0 && code < 11172 ? code % 28 !== 0 : /[013678]/.test(ch);
      const pair = { "이(가)": ["이", "가"], "을(를)": ["을", "를"], "은(는)": ["은", "는"], "으(로)": ["으로", "로"] }[m];
      return has ? pair[0] : pair[1];
    });
  }
  function log(s, text, who) {
    text = josa(text);
    s.log.push({ n: ++s.seq, who: who == null ? -1 : who, text });
    if (s.log.length > 40) s.log.splice(0, s.log.length - 40);
  }
  const nm = (s, who) => s.names[who];

  /* ---------- 세트 계산 ---------- */
  const pile = (p, color) => p.sets[color] || [];
  const isFull = (p, color) => {
    const ids = pile(p, color);
    // 어디든 추억(만능)만으로는 완성으로 치지 않음 — 진짜 장소가 한 장은 있어야
    return ids.length >= SETS[color].size && ids.some((id) => CARDS[id].t === "prop" || CARDS[id].colors !== "any");
  };
  const fullSets = (p) => COLORS.filter((k) => isFull(p, k));
  function rentOf(p, color) {
    const n = pile(p, color).length;
    if (!n) return 0;
    const set = SETS[color];
    let r = set.rent[Math.min(n, set.size) - 1];
    if (isFull(p, color)) (p.extra[color] || []).forEach((id) => { r += CARDS[id].act === "hotel" ? 4 : 3; });
    return r;
  }
  const bankTotal = (p) => p.bank.reduce((t, id) => t + CARDS[id].v, 0);
  const tableIds = (p) => COLORS.flatMap((k) => pile(p, k).concat(p.extra[k] || []));
  const assets = (p) => p.bank.concat(tableIds(p));
  const worth = (ids) => ids.reduce((t, id) => t + CARDS[id].v, 0);
  function whereColor(p, id) { return COLORS.find((k) => pile(p, k).includes(id)) || null; }

  // 세트가 완성에서 내려가면 올려 둔 꽃다발 · 케이크는 은행으로 (돈 가치 그대로)
  function tidy(s) {
    s.p.forEach((p) => {
      COLORS.forEach((k) => {
        if (!pile(p, k).length) delete p.sets[k];
        const ex = p.extra[k] || [];
        if (ex.length && !isFull(p, k)) { p.bank.push(...ex); delete p.extra[k]; }
        else if (!ex.length) delete p.extra[k];
      });
    });
  }
  function putProp(p, id, color) {
    (p.sets[color] = p.sets[color] || []).push(id);
  }
  function takeFrom(p, id) {
    const h = p.hand.indexOf(id);
    if (h >= 0) { p.hand.splice(h, 1); return "hand"; }
    const b = p.bank.indexOf(id);
    if (b >= 0) { p.bank.splice(b, 1); return "bank"; }
    for (const k of COLORS) {
      const i = pile(p, k).indexOf(id);
      if (i >= 0) { p.sets[k].splice(i, 1); return k; }
      const e = (p.extra[k] || []).indexOf(id);
      if (e >= 0) { p.extra[k].splice(e, 1); return "extra"; }
    }
    return null;
  }
  function checkWin(s) {
    if (s.winner != null) return;
    // 지금 차례인 사람을 먼저 봄 (돈으로 받은 장소로 상대가 완성할 수도 있음)
    [s.turn, other(s.turn)].some((w) => {
      if (fullSets(s.p[w]).length >= WIN) {
        s.winner = w;
        s.phase = "over";
        s.pending = null;
        log(s, `${nm(s, w)}이(가) 추억 세트 ${WIN}개를 모았어요!`, w);
        return true;
      }
      return false;
    });
  }

  /* ---------- 새 게임 ---------- */
  function newGame(opt) {
    const seed = (opt && opt.seed) | 0 || (Date.now() & 0x7fffffff);
    const s = {
      v: 1,
      seq: 0,
      rng: seed,
      names: (opt && opt.names) || ["준호", "조안"],
      deck: [],
      discard: [],
      p: [0, 1].map(() => ({ hand: [], bank: [], sets: {}, extra: {} })),
      turn: 0,
      plays: 0,
      phase: "play",
      pending: null,
      winner: null,
      log: [],
      startedAt: (opt && opt.now) || "",
    };
    s.deck = shuffle(s, Object.keys(CARDS));
    s.turn = opt && (opt.first === 0 || opt.first === 1) ? opt.first : (rand(s) < 0.5 ? 0 : 1);
    draw(s, 0, 5);
    draw(s, 1, 5);
    log(s, `새 게임! ${nm(s, s.turn)}부터 시작해요.`);
    startTurn(s);
    return s;
  }
  function startTurn(s) {
    const p = s.p[s.turn];
    draw(s, s.turn, p.hand.length ? 2 : 5);
    s.plays = 0;
    s.phase = "play";
  }

  /* ---------- 수 두기 ---------- */
  // 지금 누가 무엇을 해야 하는지
  function actor(s) {
    if (s.phase === "over") return -1;
    if (s.pending) return s.pending.wait;
    return s.turn;
  }

  function apply(state, who, move) {
    const s = clone(state);
    if (s.phase === "over") fail("게임이 끝났어요. 새 게임을 시작해 주세요.");
    if (who !== actor(s)) fail(s.pending ? `${nm(s, s.pending.wait)}의 대답을 기다리고 있어요.` : `${nm(s, s.turn)}의 차례예요.`);
    const p = s.p[who];
    const m = move || {};
    const inHand = (id) => p.hand.includes(id) || fail("손에 없는 카드예요.");

    if (s.pending) {
      if (s.pending.kind === "respond") respond(s, who, m);
      else if (s.pending.kind === "pay") pay(s, who, m);
      else fail("알 수 없는 상태예요.");
      tidy(s);
      checkWin(s);
      return s;
    }

    if (s.phase === "discard") {
      if (m.t !== "discard") fail(`손에 카드가 ${HAND_MAX}장이 되도록 버려 주세요.`);
      const ids = Array.from(new Set(m.ids || []));
      if (p.hand.length - ids.length !== HAND_MAX) fail(`${p.hand.length - HAND_MAX}장을 골라 주세요.`);
      ids.forEach((id) => { inHand(id); takeFrom(p, id); s.discard.push(id); });
      log(s, `${nm(s, who)}이(가) 카드 ${ids.length}장을 버렸어요.`, who);
      passTurn(s);
      return s;
    }

    switch (m.t) {
      case "end":
        if (p.hand.length > HAND_MAX) { s.phase = "discard"; return s; }
        passTurn(s);
        return s;

      case "recolor": { // 내 차례에 만능 장소 색 바꾸기 — 낸 카드로 세지 않음
        const c = card(m.id);
        const from = whereColor(p, m.id);
        if (c.t !== "wild" || !from) fail("내 세트에 놓인 만능 장소만 옮길 수 있어요.");
        if (!SETS[m.color] || !canBe(c, m.color) || m.color === from) fail("옮길 수 없는 세트예요.");
        takeFrom(p, m.id);
        putProp(p, m.id, m.color);
        log(s, `${nm(s, who)}이(가) 만능 장소를 ${SETS[m.color].name} 세트로 옮겼어요.`, who);
        break;
      }

      case "bank": {
        inHand(m.id);
        const c = card(m.id);
        if (c.t === "prop" || c.t === "wild") fail("장소 카드는 은행에 넣을 수 없어요.");
        if (s.plays >= PLAYS) fail(`한 차례에 ${PLAYS}장까지 낼 수 있어요.`);
        takeFrom(p, m.id);
        p.bank.push(m.id);
        s.plays++;
        log(s, `${nm(s, who)}이(가) ${c.t === "money" ? c.name : `「${c.name}」`}을(를) 은행에 넣었어요. (${c.v}만)`, who);
        break;
      }

      case "place": {
        inHand(m.id);
        const c = card(m.id);
        if (c.t !== "prop" && c.t !== "wild") fail("장소 카드만 세트에 놓을 수 있어요.");
        const color = c.t === "prop" ? c.color : m.color;
        if (!SETS[color] || !canBe(c, color)) fail("놓을 세트를 골라 주세요.");
        if (s.plays >= PLAYS) fail(`한 차례에 ${PLAYS}장까지 낼 수 있어요.`);
        takeFrom(p, m.id);
        putProp(p, m.id, color);
        s.plays++;
        log(s, `${nm(s, who)}이(가) ${c.t === "prop" ? `「${c.name}」` : "만능 장소"}을(를) ${SETS[color].name} 세트에 놓았어요.`, who);
        break;
      }

      case "act":
        play(s, who, m);
        break;

      default:
        fail("알 수 없는 수예요.");
    }
    tidy(s);
    checkWin(s);
    return s;
  }

  function passTurn(s) {
    s.turn = other(s.turn);
    s.pending = null;
    startTurn(s);
    log(s, `${nm(s, s.turn)}의 차례예요.`, s.turn);
  }

  // 행동 · 임대료 카드 내기
  function play(s, who, m) {
    const p = s.p[who];
    const o = s.p[other(who)];
    if (!p.hand.includes(m.id)) fail("손에 없는 카드예요.");
    const c = card(m.id);
    if (c.t !== "action" && c.t !== "rent") fail("행동 카드가 아니에요.");
    if (c.act === "no") fail("「미안, 안 돼」는 상대가 행동 카드를 쓸 때 막는 카드예요.");
    if (c.act === "double") fail("「두 배로!」는 임대료 카드를 낼 때 함께 골라 주세요.");
    let cost = 1;
    let act;

    if (c.t === "rent") {
      const color = m.color;
      if (!SETS[color] || !(c.colors === "any" || c.colors.includes(color))) fail("임대료를 받을 세트를 골라 주세요.");
      if (!pile(p, color).length) fail(`${SETS[color].name} 세트에 장소가 없어 임대료를 받을 수 없어요.`);
      let amount = rentOf(p, color);
      if (m.double) {
        if (!p.hand.includes(m.double) || CARDS[m.double].act !== "double") fail("「두 배로!」 카드가 손에 없어요.");
        amount *= 2;
        cost = 2;
      }
      act = { kind: "rent", color, amount, double: m.double || null };
    } else if (c.act === "draw") {
      act = null;
    } else if (c.act === "bday") {
      act = { kind: "pay", amount: 2 };
    } else if (c.act === "debt") {
      act = { kind: "pay", amount: 5 };
    } else if (c.act === "sly") {
      const k = whereColor(o, m.take);
      if (!k) fail("가져올 장소를 골라 주세요.");
      if (isFull(o, k)) fail("완성된 세트에서는 가져올 수 없어요.");
      act = { kind: "sly", take: m.take };
    } else if (c.act === "swap") {
      const mine = whereColor(p, m.give), theirs = whereColor(o, m.take);
      if (!mine || !theirs) fail("바꿀 장소를 한 장씩 골라 주세요.");
      if (isFull(p, mine) || isFull(o, theirs)) fail("완성된 세트의 장소는 바꿀 수 없어요.");
      act = { kind: "swap", give: m.give, take: m.take };
    } else if (c.act === "break") {
      if (!SETS[m.color] || !isFull(o, m.color)) fail("상대가 완성한 세트를 골라 주세요.");
      act = { kind: "break", color: m.color };
    } else if (c.act === "house" || c.act === "hotel") {
      const k = m.color;
      if (!SETS[k] || !isFull(p, k)) fail("완성한 세트에만 올릴 수 있어요.");
      if (NO_EXTRA.includes(k)) fail(`${SETS[k].name} 세트에는 올릴 수 없어요.`);
      const ex = p.extra[k] || [];
      const hasHouse = ex.some((id) => CARDS[id].act === "house");
      const hasHotel = ex.some((id) => CARDS[id].act === "hotel");
      if (c.act === "house" && hasHouse) fail("이 세트에는 이미 꽃다발이 있어요.");
      if (c.act === "hotel" && !hasHouse) fail("꽃다발을 먼저 올려 주세요.");
      if (c.act === "hotel" && hasHotel) fail("이 세트에는 이미 케이크가 있어요.");
      if (s.plays + 1 > PLAYS) fail(`한 차례에 ${PLAYS}장까지 낼 수 있어요.`);
      takeFrom(p, m.id);
      (p.extra[k] = ex).push(m.id);
      s.plays++;
      log(s, `${nm(s, who)}이(가) ${SETS[k].name} 세트에 「${c.name}」을(를) 올렸어요.`, who);
      return;
    } else {
      fail("쓸 수 없는 카드예요.");
    }

    if (s.plays + cost > PLAYS) fail(`이번 차례에 낼 수 있는 카드가 ${PLAYS - s.plays}장 남았어요.`);
    takeFrom(p, m.id);
    s.discard.push(m.id);
    if (act && act.double) { takeFrom(p, act.double); s.discard.push(act.double); }
    s.plays += cost;

    if (!act) {
      draw(s, who, 2);
      log(s, `${nm(s, who)}이(가) 「${c.name}」으(로) 카드 2장을 더 뽑았어요.`, who);
      return;
    }
    const what = c.t === "rent"
      ? `${SETS[act.color].name} 임대료 ${act.amount}만${act.double ? " (두 배)" : ""}`
      : c.name;
    log(s, `${nm(s, who)}이(가) 「${what}」을(를) 냈어요.`, who);
    // 상대는 「미안, 안 돼」로 막을지 받아들일지 정함
    s.pending = { kind: "respond", by: who, to: other(who), wait: other(who), card: m.id, act, blocked: false, chain: [] };
  }

  function respond(s, who, m) {
    const pd = s.pending;
    const p = s.p[who];
    if (m.t === "no") {
      if (!p.hand.includes(m.id) || CARDS[m.id].act !== "no") fail("「미안, 안 돼」 카드가 손에 없어요.");
      takeFrom(p, m.id);
      s.discard.push(m.id);
      pd.blocked = !pd.blocked;
      pd.chain.push(who);
      pd.wait = other(who);
      log(s, `${nm(s, who)}이(가) 「미안, 안 돼」! ${pd.blocked ? "막았어요." : "막은 걸 되돌렸어요."}`, who);
      return;
    }
    if (m.t !== "accept") fail("「미안, 안 돼」를 내거나 받아들여 주세요.");
    s.pending = null;
    if (pd.blocked) { log(s, "행동 카드가 막혔어요."); return; }
    resolve(s, pd);
  }

  function resolve(s, pd) {
    const a = pd.act, by = s.p[pd.by], to = s.p[pd.to];
    if (a.kind === "rent" || a.kind === "pay") {
      const have = worth(assets(to));
      if (!have) { log(s, `${nm(s, pd.to)}은(는) 낼 것이 없어요.`, pd.to); return; }
      s.pending = { kind: "pay", by: pd.by, to: pd.to, wait: pd.to, amount: a.amount };
      return;
    }
    if (a.kind === "sly") {
      const k = whereColor(to, a.take);
      if (!k || isFull(to, k)) { log(s, "그사이 가져올 수 없게 됐어요."); return; }
      takeFrom(to, a.take);
      putProp(by, a.take, k);
      log(s, `${nm(s, pd.by)}이(가) 「${CARDS[a.take].name}」을(를) 가져왔어요.`, pd.by);
      return;
    }
    if (a.kind === "swap") {
      const mk = whereColor(by, a.give), tk = whereColor(to, a.take);
      if (!mk || !tk) { log(s, "그사이 바꿀 수 없게 됐어요."); return; }
      takeFrom(by, a.give); takeFrom(to, a.take);
      putProp(to, a.give, mk); putProp(by, a.take, tk);
      log(s, `「${CARDS[a.give].name}」 ↔ 「${CARDS[a.take].name}」 서로 바꿨어요.`, pd.by);
      return;
    }
    if (a.kind === "break") {
      const k = a.color;
      if (!isFull(to, k)) { log(s, "그사이 세트가 바뀌었어요."); return; }
      by.sets[k] = pile(by, k).concat(to.sets[k]);
      by.extra[k] = (by.extra[k] || []).concat(to.extra[k] || []);
      delete to.sets[k]; delete to.extra[k];
      log(s, `${nm(s, pd.by)}이(가) ${SETS[k].name} 세트를 통째로 가져왔어요!`, pd.by);
    }
  }

  // 낼 카드 고르기: 은행 · 세트 카드만 (손 카드 X). 거스름돈 없음. 가진 게 모자라면 전부
  function pay(s, who, m) {
    if (m.t !== "pay") fail("낼 카드를 골라 주세요.");
    const pd = s.pending;
    const from = s.p[who], to = s.p[pd.by];
    const all = assets(from);
    const ids = Array.from(new Set(m.ids || []));
    ids.forEach((id) => all.includes(id) || fail("은행이나 세트에 있는 카드만 낼 수 있어요."));
    const sum = worth(ids);
    if (sum < pd.amount && ids.length < all.filter((id) => CARDS[id].v > 0).length) fail(`${pd.amount}만 이상 골라 주세요. (지금 ${sum}만)`);
    ids.forEach((id) => {
      const where = takeFrom(from, id);
      const c = CARDS[id];
      if (c.t === "prop") putProp(to, id, c.color);
      else if (c.t === "wild") putProp(to, id, SETS[where] ? where : (c.colors === "any" ? COLORS[0] : c.colors[0]));
      else to.bank.push(id);
    });
    s.pending = null;
    log(s, `${nm(s, who)}이(가) ${sum}만을 냈어요.${sum > pd.amount ? " (거스름돈은 없어요)" : ""}`, who);
  }

  /* ---------- 화면이 쓰는 계산 ---------- */
  const api = {
    josa,
    SETS, COLORS, CARDS, WIN, PLAYS, HAND_MAX, NO_EXTRA,
    newGame, apply, actor, rentOf, isFull, fullSets, bankTotal, worth, assets, whereColor, canBe,
    count: () => Object.keys(CARDS).length,
  };
  root.JJ = root.JJ || {};
  root.JJ.gameEngine = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
