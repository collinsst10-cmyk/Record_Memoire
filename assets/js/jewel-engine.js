/**
 * PLAY › 주얼 컬렉터 — 규칙 엔진 (사용자 요청 2026-12-22 「스플렌더 게임 규칙을 기반으로 게임성 있게 모두 바꿔 · 3~4명까지」)
 * ---------------------------------------------------------
 * 보석을 모아 카드를 사고, 산 카드가 다음 구매를 싸게 해 주는 확장형 카드 게임. 규칙 구조만 따르고
 * 카드 목록 · 귀빈 · 이름 · 그림은 이 게임에 맞게 새로 만든 것(다른 게임의 카드 구성을 그대로 옮기지 않음).
 *
 * 상태는 JSON 하나 → apply(상태, 자리, 수) 가 새 상태를 돌려줌(원래 상태는 건드리지 않음). 안 되는 수는 Error(한국어 이유).
 *   화면(views/jewel.js) · 두 휴대폰 잇기(jewel-sync.js) · 컴퓨터(jewel-bot.js) · 시험(scripts/test-jewel.js)이 모두 이 파일 하나를 씀
 *
 * 보석 색 번호: 0 다이아 · 1 사파이어 · 2 에메랄드 · 3 루비 · 4 오닉스 · 5 황금(아무 색 대신 — 찜할 때만 받음)
 * 한 차례에 하나: ① 서로 다른 색 3개 ② 같은 색 2개(그 색이 4개 이상 남았을 때) ③ 카드 찜하기(+황금 1, 최대 3장) ④ 카드 사기
 * 보석은 10개까지 — 넘으면 골라서 돌려줌. 카드 할인으로 귀빈 조건을 채우면 차례 끝에 귀빈이 찾아옴(3점, 한 차례 한 명).
 * 누군가 목표 점수(기본 15)에 닿으면 그 바퀴를 끝까지 하고 끝 — 점수 → 산 카드가 적은 사람 → 그래도 같으면 공동 우승.
 */
(function (root) {
  "use strict";
  const COLORS = ["다이아", "사파이어", "에메랄드", "루비", "오닉스", "황금"];
  const GOLD = 5, HAND = 10, RES = 3;

  /* ---------- 카드 (색 하나마다 같은 모양을 색만 돌려 만듦: 비용은 [자기 색, +1, +2, +3, +4] 순서) ---------- */
  // [점수, 비용 다섯 칸] — 단계마다 색당 8 · 6 · 4장, 모두 90장
  const SHAPES = {
    1: [[0, [0, 1, 1, 1, 1]], [0, [0, 2, 1, 0, 0]], [0, [0, 0, 0, 3, 0]], [0, [1, 0, 2, 0, 1]],
        [0, [0, 2, 0, 2, 0]], [0, [0, 1, 0, 1, 2]], [0, [0, 0, 3, 1, 1]], [1, [0, 0, 0, 0, 4]]],
    2: [[1, [0, 2, 0, 2, 3]], [1, [3, 0, 2, 0, 2]], [2, [0, 0, 4, 2, 1]], [2, [0, 5, 0, 0, 0]],
        [2, [0, 0, 0, 3, 5]], [3, [0, 0, 6, 0, 0]]],
    3: [[3, [0, 3, 3, 3, 5]], [4, [0, 0, 7, 0, 0]], [4, [3, 3, 0, 6, 0]], [5, [3, 0, 0, 7, 0]]],
  };
  const CARDS = {};
  [1, 2, 3].forEach((t) => {
    for (let c = 0; c < 5; c++) SHAPES[t].forEach((sh, k) => {
      const cost = [0, 0, 0, 0, 0];
      sh[1].forEach((v, o) => { cost[(c + o) % 5] += v; });
      const id = `c${t}${c}${k}`;
      CARDS[id] = { id, t, c, p: sh[0], cost };
    });
  });

  /* ---------- 귀빈 (카드 할인 조건 · 3점) — 그림은 공방 사람 다섯(art-2-0 ~ 4), 한 판에 같은 얼굴은 한 번만 ---------- */
  const PATRONS = [
    { id: "p0", face: 0, name: "왕관 장인 루카", need: [4, 0, 0, 4, 0] },
    { id: "p1", face: 1, name: "도안가 엘렌", need: [0, 4, 4, 0, 0] },
    { id: "p2", face: 2, name: "백작 부인 마들렌", need: [4, 4, 0, 0, 0] },
    { id: "p3", face: 3, name: "감정사 오귀스트", need: [0, 0, 0, 4, 4] },
    { id: "p4", face: 4, name: "세공사 앙리", need: [0, 0, 4, 0, 4] },
    { id: "p5", face: 0, name: "금세공 길드장", need: [3, 3, 0, 0, 3] },
    { id: "p6", face: 1, name: "궁정 화가 소피", need: [0, 3, 3, 3, 0] },
    { id: "p7", face: 2, name: "공작 부인 이렌", need: [3, 0, 3, 0, 3] },
    { id: "p8", face: 3, name: "왕실 보석관 장", need: [3, 3, 3, 0, 0] },
    { id: "p9", face: 4, name: "광산 주인 베르", need: [0, 0, 3, 3, 3] },
  ];
  const PAT = {}; PATRONS.forEach((p) => { PAT[p.id] = p; });

  const BANK = { 2: 4, 3: 5, 4: 7 };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  function fail(msg, code) { const e = new Error(msg); e.code = code || "bad"; throw e; }

  // 정해진 씨앗으로 섞기 — 두 휴대폰 · 시험에서 같은 결과
  function rand(st) { // st.r 를 바꿈
    let t = (st.r = (st.r + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(st, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(st) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* seats: [{ kind: "human" | "bot", who?: 0|1(온라인 사람 자리), name, level?: 1~3, face? }] */
  function create(seats, opt) {
    opt = opt || {};
    const n = seats.length;
    if (n < 2 || n > 4) fail("2~4명이 함께해요.");
    const st = { r: (opt.seed >>> 0) || 1 };
    const decks = [1, 2, 3].map((t) => shuffle(st, Object.keys(CARDS).filter((id) => CARDS[id].t === t)));
    const market = decks.map((d) => d.splice(0, 4));
    // 귀빈: 사람 수 + 1, 같은 얼굴 없이
    const used = {}, pats = [];
    shuffle(st, PATRONS.map((p) => p.id)).forEach((id) => { if (pats.length < n + 1 && !used[PAT[id].face]) { used[PAT[id].face] = 1; pats.push(id); } });
    const b = BANK[n];
    const s = {
      v: 1, id: opt.id || "j" + ((opt.seed >>> 0) || 1).toString(36), mode: opt.mode || "local",
      target: opt.target === 10 ? 10 : 15, at: opt.now || 0, r: st.r,
      players: seats.map((x) => ({ kind: x.kind === "bot" ? "bot" : "human", who: x.who == null ? null : x.who, name: String(x.name || "").slice(0, 12), level: x.level || 2, face: x.face || null,
        gems: [0, 0, 0, 0, 0, 0], cards: [], res: [], hid: [], pats: [] })),
      bank: [b, b, b, b, b, 5], decks, market, pats,
      turn: 0, n: 1, phase: "play", last: false, winners: null, log: [],
    };
    return s;
  }

  /* ---------- 계산 ---------- */
  const bonus = (p) => { const b = [0, 0, 0, 0, 0]; p.cards.forEach((id) => { b[CARDS[id].c]++; }); return b; };
  const points = (p) => p.cards.reduce((s, id) => s + CARDS[id].p, 0) + p.pats.length * 3;
  // 낼 보석: 할인 뺀 나머지를 그 색 보석으로, 모자라면 황금 — 못 사면 null
  function price(p, id) {
    const c = CARDS[id], b = bonus(p), pay = [0, 0, 0, 0, 0, 0];
    let gold = 0;
    for (let i = 0; i < 5; i++) {
      const need = Math.max(0, c.cost[i] - b[i]);
      pay[i] = Math.min(need, p.gems[i]); gold += need - pay[i];
    }
    if (gold > p.gems[GOLD]) return null;
    pay[GOLD] = gold; return pay;
  }
  // 아직 모자란 보석(황금으로 채울 수 있는 건 빼고 보면 short, 색별 모자람은 lack)
  function lack(p, id) {
    const c = CARDS[id], b = bonus(p), l = [0, 0, 0, 0, 0];
    for (let i = 0; i < 5; i++) l[i] = Math.max(0, c.cost[i] - b[i] - p.gems[i]);
    return l;
  }
  const short = (p, id) => Math.max(0, sum(lack(p, id)) - p.gems[GOLD]);
  const where = (s, id) => {
    for (let t = 0; t < 3; t++) { const k = s.market[t].indexOf(id); if (k >= 0) return { t, k }; }
    return null;
  };
  const visiting = (s, p) => { const b = bonus(p); return s.pats.filter((id) => PAT[id].need.every((v, i) => b[i] >= v)); };

  // 지금 할 수 있는 보석 가져가기 — 화면의 「가져오기」 · 컴퓨터가 같이 씀
  function canTake(s, g) {
    if (!Array.isArray(g) || !g.length || g.length > 3) return "보석을 골라 주세요.";
    if (g.some((c) => !(c >= 0 && c < 5))) return "황금은 찜할 때만 받아요.";
    if (g.some((c) => s.bank[c] < 1)) return "남은 보석이 없어요.";
    if (g.length === 2 && g[0] === g[1]) return s.bank[g[0]] >= 4 ? "" : "같은 색 두 개는 그 색이 4개 이상 남았을 때만 가져올 수 있어요.";
    if (new Set(g).size !== g.length) return "서로 다른 색을 골라 주세요.";
    if (g.length < 3) { // 서로 다른 색이 그만큼 남아 있지 않을 때만 덜 가져갈 수 있음
      const avail = [0, 1, 2, 3, 4].filter((c) => s.bank[c] > 0).length;
      if (avail > g.length) return "서로 다른 색 세 개를 골라 주세요.";
    }
    return "";
  }
  // 할 수 있는 수가 하나라도 있는지(없으면 넘김)
  function stuck(s, i) {
    const p = s.players[i];
    if ([0, 1, 2, 3, 4].some((c) => s.bank[c] > 0)) return false;
    if (p.res.length < RES && (s.market.some((r) => r.some(Boolean)) || s.decks.some((d) => d.length))) return false;
    return !p.res.concat(...s.market).some((id) => id && price(p, id));
  }

  function note(s, who, k, x) { s.log.push(Object.assign({ who, k, n: s.n }, x || {})); if (s.log.length > 40) s.log.splice(0, s.log.length - 40); }

  function refill(s, t, k) { s.market[t][k] = s.decks[t].length ? s.decks[t].shift() : null; }

  // 차례 마치기: 보석 10개 넘으면 돌려주기 → 귀빈 → 목표 점수 → 다음 사람(한 바퀴 끝이면 끝)
  function finish(s, i) {
    const p = s.players[i];
    if (sum(p.gems) > HAND) { s.phase = "discard"; return; }
    const v = visiting(s, p);
    if (v.length > 1) { s.phase = "patron"; return; }
    if (v.length === 1) welcome(s, i, v[0]);
    next(s, i);
  }
  function welcome(s, i, id) {
    const p = s.players[i];
    s.pats.splice(s.pats.indexOf(id), 1); p.pats.push(id);
    note(s, i, "patron", { id });
  }
  function next(s, i) {
    const p = s.players[i];
    if (points(p) >= s.target && !s.last) { s.last = true; note(s, i, "last"); }
    s.phase = "play";
    const nx = (i + 1) % s.players.length;
    if (s.last && nx === 0) { end(s); return; }
    s.turn = nx; s.n++;
    // 할 수 있는 수가 없으면 넘김 — 모두가 한 바퀴 내내 막히면 그대로 끝(점수로 판정)
    if (stuck(s, nx)) {
      s.pass = (s.pass || 0) + 1; note(s, nx, "pass");
      if (s.pass >= s.players.length) { end(s); return; }
      next(s, nx);
    } else s.pass = 0;
  }
  function end(s) {
    s.phase = "end";
    const sc = s.players.map((p, i) => ({ i, pt: points(p), cards: p.cards.length }));
    const top = Math.max(...sc.map((x) => x.pt));
    const best = sc.filter((x) => x.pt === top), few = Math.min(...best.map((x) => x.cards));
    s.winners = best.filter((x) => x.cards === few).map((x) => x.i);
    note(s, s.winners[0], "end", { winners: s.winners.slice() });
  }

  /* 수: { k: "take", g:[색…] } · { k: "reserve", id } · { k: "reserve", tier: 1~3 } · { k: "buy", id }
         · { k: "discard", g:[6칸 돌려줄 수] } · { k: "patron", id } · { k: "quit" }(아무 사람이나 · 판 끝냄) */
  function apply(s0, i, m, now) {
    if (!s0 || !m) fail("잘못된 수예요.");
    const s = clone(s0);
    if (now) s.at = now;
    if (m.k === "quit") { if (s.phase !== "end") { s.phase = "end"; s.quit = i; s.winners = []; note(s, i, "quit"); } return s; }
    if (s.phase === "end") fail("이미 끝난 판이에요.", "over");
    if (i !== s.turn) fail("지금은 " + (s.players[s.turn].name || "다른 사람") + "의 차례예요.", "turn");
    if (m.n != null && m.n !== s.n) fail("판이 바뀌었어요. 다시 골라 주세요.", "stale");
    const p = s.players[i];

    if (s.phase === "discard") {
      if (m.k !== "discard") fail("보석이 10개를 넘었어요. 돌려줄 보석을 먼저 골라 주세요.");
      const g = (m.g || []).map((v) => Math.max(0, v | 0));
      if (g.length !== 6 || g.some((v, c) => v > p.gems[c])) fail("돌려줄 보석을 다시 골라 주세요.");
      if (sum(p.gems) - sum(g) !== HAND) fail(`10개가 되도록 ${sum(p.gems) - HAND}개를 돌려주세요.`);
      g.forEach((v, c) => { p.gems[c] -= v; s.bank[c] += v; });
      note(s, i, "discard", { g });
      finish(s, i); return s;
    }
    if (s.phase === "patron") {
      if (m.k !== "patron") fail("찾아온 귀빈 중 한 명을 골라 주세요.");
      if (visiting(s, p).indexOf(m.id) < 0) fail("그 귀빈은 아직 올 수 없어요.");
      welcome(s, i, m.id); next(s, i); return s;
    }

    if (m.k === "take") {
      const why = canTake(s, m.g); if (why) fail(why);
      m.g.forEach((c) => { s.bank[c]--; p.gems[c]++; });
      note(s, i, "take", { g: m.g.slice() });
    } else if (m.k === "reserve") {
      if (p.res.length >= RES) fail("찜은 3장까지예요.");
      let id;
      if (m.tier) {
        const d = s.decks[m.tier - 1]; if (!d || !d.length) fail("그 단계 카드 더미가 비었어요.");
        id = d.shift(); p.hid.push(id);
      } else {
        const at = where(s, m.id); if (!at) fail("그 카드는 이제 없어요.");
        id = m.id; refill(s, at.t, at.k);
      }
      p.res.push(id);
      const gold = s.bank[GOLD] > 0; if (gold) { s.bank[GOLD]--; p.gems[GOLD]++; }
      note(s, i, "reserve", { id: m.tier ? null : id, tier: m.tier || CARDS[id].t, gold });
    } else if (m.k === "buy") {
      const ri = p.res.indexOf(m.id), at = ri < 0 ? where(s, m.id) : null;
      if (ri < 0 && !at) fail("그 카드는 이제 없어요.");
      const pay = price(p, m.id); if (!pay) fail("보석이 모자라요.");
      pay.forEach((v, c) => { p.gems[c] -= v; s.bank[c] += v; });
      if (ri >= 0) { p.res.splice(ri, 1); const h = p.hid.indexOf(m.id); if (h >= 0) p.hid.splice(h, 1); } else refill(s, at.t, at.k);
      p.cards.push(m.id);
      note(s, i, "buy", { id: m.id, pay, from: ri >= 0 ? "res" : "market" });
    } else fail("잘못된 수예요.");
    finish(s, i);
    return s;
  }

  // 사람 한 명이 보면 안 되는 것(남의 덱에서 찜한 카드)을 가린 상태 — 화면용
  function seen(s, i, id) { return !s.players.some((p, k) => k !== i && p.hid.indexOf(id) >= 0); }

  const API = { COLORS, GOLD, HAND, RES, CARDS, PATRONS, PAT, create, apply, price, lack, short, bonus, points, visiting, canTake, stuck, where, seen, sum, rand };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  root.JJ = root.JJ || {}; root.JJ.jewelEngine = API;
})(typeof window !== "undefined" ? window : globalThis);
