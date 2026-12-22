/**
 * PLAY › 주얼 컬렉터 — 컴퓨터 상대 (3~4명 판의 빈자리 · 혼자 연습)
 * ---------------------------------------------------------
 * choose(상태, 자리) → 수 하나. 같은 상태면 늘 같은 수(정해진 씨앗) — 두 휴대폰이 동시에 계산해도 같은 수라 한 번만 저장됨.
 * 엿보지 않음: 남이 덱에서 몰래 찜한 카드 · 덱 순서는 보지 않고 판 위에 보이는 것만 씀.
 * 수준: 1 토끼(쉬움 — 자주 엉뚱한 선택) · 2 너구리(보통 — 목표 카드를 정해 모음) · 3 부엉이(어려움 — 귀빈 · 남의 점수 카드 가로채기까지 봄)
 */
(function (root) {
  "use strict";
  const E = root.JJ ? root.JJ.jewelEngine : require("./jewel-engine.js");
  const { CARDS, PAT, GOLD } = E;

  const LEVELS = {
    1: { face: "rabbit", name: "토끼", noise: 0.45 },
    2: { face: "raccoon", name: "너구리", noise: 0.12 },
    3: { face: "owl", name: "부엉이", noise: 0 },
  };

  function rng(s, i) {
    const st = { r: ((s.r ^ Math.imul(s.n + 7, 2654435761) ^ (i * 97)) >>> 0) || 1 };
    return () => E.rand(st);
  }

  // 카드 값어치: 점수 + 이 색 할인이 판 위 카드 · 귀빈에 얼마나 쓸모 있는지
  function worth(s, p, id, lv) {
    const c = CARDS[id], b = E.bonus(p), pts = E.points(p);
    let v = c.p * (pts > s.target - 6 ? 3.2 : 2.2);
    // 귀빈까지 남은 것 중 이 색이 모자라면 더 좋음
    s.pats.forEach((pid) => { const need = PAT[pid].need[c.c] - b[c.c]; if (need > 0) v += lv >= 3 ? 1.4 / Math.max(1, E.sum(PAT[pid].need.map((x, k) => Math.max(0, x - b[k])))) * 4 : 0.6; });
    // 판 위 다른 카드에 이 색이 많이 들어가면 쓸모 있음(초반일수록)
    let use = 0; s.market.forEach((r) => r.forEach((x) => { if (x && x !== id) use += Math.min(1, CARDS[x].cost[c.c] / 3); }));
    v += use * (pts < 6 ? 0.25 : 0.1);
    return v;
  }
  // 이 카드까지 몇 번 더 가져와야 하나(어림)
  const turns = (p, id) => Math.ceil(E.short(p, id) / 3);

  function visible(s) { const a = []; s.market.forEach((r) => r.forEach((x) => { if (x) a.push(x); })); return a; }

  function choose(s, i) {
    const p = s.players[i], lv = p.level || 2, L = LEVELS[lv] || LEVELS[2], R = rng(s, i);
    const mv = (m) => Object.assign(m, { n: s.n });

    if (s.phase === "discard") {
      const over = E.sum(p.gems) - E.HAND, g = [0, 0, 0, 0, 0, 0];
      // 목표 카드에 덜 쓰는 색부터 돌려줌(황금은 끝까지 지킴)
      const want = need(s, p, lv);
      const order = [0, 1, 2, 3, 4].sort((a, b) => (want[a] - p.gems[a]) - (want[b] - p.gems[b]));
      let left = over;
      for (const c of order) { while (left > 0 && p.gems[c] - g[c] > 0 && (p.gems[c] - g[c] > want[c] || true)) { g[c]++; left--; if (p.gems[c] - g[c] <= want[c]) break; } }
      for (const c of order) while (left > 0 && p.gems[c] - g[c] > 0) { g[c]++; left--; }
      while (left > 0 && p.gems[GOLD] - g[GOLD] > 0) { g[GOLD]++; left--; }
      return mv({ k: "discard", g });
    }
    if (s.phase === "patron") return mv({ k: "patron", id: E.visiting(s, p)[0] });

    const pool = visible(s).concat(p.res);
    const goal = target(s, p, lv, R, L);
    const gl = goal ? E.lack(p, goal) : [0, 0, 0, 0, 0];
    // ① 살 수 있는 카드: 점수 카드는 바로, 0점 카드는 목표에 필요한 색이거나 아주 싸게 살 때만(보석을 아껴야 목표가 빨라짐)
    const buys = pool.filter((id) => E.price(p, id)).map((id) => {
      const c = CARDS[id], spend = E.sum(E.price(p, id)), gold = E.price(p, id)[GOLD];
      let v = worth(s, p, id, lv) + (gl[c.c] > 0 ? 1.6 : 0) + (p.res.indexOf(id) >= 0 ? 0.8 : 0) - spend * 0.22 - gold * 0.35;
      if (id === goal) v += 3;
      return { id, v, p: c.p };
    }).sort((a, b) => b.v - a.v);
    if (buys.length && R() > L.noise) {
      const top = buys[0];
      if (top.p > 0 || top.v > 0.9 || lv === 1) return mv({ k: "buy", id: top.id });
    } else if (buys.length && lv === 1 && R() > 0.4) return mv({ k: "buy", id: buys[Math.floor(R() * buys.length)].id });

    // ② 부엉이: 남이 다음 차례에 4점 이상 카드를 살 수 있으면 가로채기(찜)
    if (lv >= 3 && p.res.length < E.RES) {
      for (const o of s.players) {
        if (o === p) continue;
        const threat = visible(s).filter((id) => CARDS[id].p >= 4 && E.price(o, id)).sort((a, b) => CARDS[b].p - CARDS[a].p)[0];
        if (threat && E.points(o) + CARDS[threat].p >= s.target - 3) return mv({ k: "reserve", id: threat });
      }
    }

    // ③ 목표 카드에 모자란 색을 가져옴
    const want = need(s, p, lv, goal);
    const take = pickGems(s, p, want, R, L);
    if (take) return mv({ k: "take", g: take });

    // ④ 가져올 게 마땅치 않으면 목표 카드를 찜(황금도 받음)
    if (p.res.length < E.RES) {
      if (goal && p.res.indexOf(goal) < 0 && E.where(s, goal)) return mv({ k: "reserve", id: goal });
      const any = visible(s).sort((a, b) => worth(s, p, b, lv) - worth(s, p, a, lv))[0];
      if (any) return mv({ k: "reserve", id: any });
      const t = [3, 2, 1].find((t) => s.decks[t - 1].length); if (t) return mv({ k: "reserve", tier: t });
    }
    if (buys.length) return mv({ k: "buy", id: buys[0].id });
    // 마지막: 아무 보석이라도
    const any = [0, 1, 2, 3, 4].filter((c) => s.bank[c] > 0).slice(0, 3);
    if (any.length && !E.canTake(s, any)) return mv({ k: "take", g: any });
    const one = [0, 1, 2, 3, 4].filter((c) => s.bank[c] > 0);
    for (const c of one) if (!E.canTake(s, [c])) return mv({ k: "take", g: [c] });
    return mv({ k: "reserve", tier: [1, 2, 3].find((t) => s.decks[t - 1].length) || 1 });
  }

  function target(s, p, lv, R, L) {
    const pool = visible(s).concat(p.res).filter((id) => !E.price(p, id));
    if (!pool.length) return null;
    const sc = pool.map((id) => ({ id, v: (worth(s, p, id, lv) + 0.6) / Math.pow(1 + turns(p, id), lv >= 2 ? 1.6 : 1) * (p.res.indexOf(id) >= 0 ? 1.35 : 1) + (R() - 0.5) * L.noise * 3 }));
    sc.sort((a, b) => b.v - a.v);
    return sc[0].id;
  }
  // 색마다 더 필요한 개수(목표 카드 기준, 없으면 판 위 평균)
  function need(s, p, lv, goal) {
    const w = [0, 0, 0, 0, 0];
    if (goal) { const l = E.lack(p, goal); l.forEach((v, c) => { w[c] += v * 3; }); }
    const b = E.bonus(p);
    visible(s).concat(p.res).forEach((id) => { CARDS[id].cost.forEach((v, c) => { w[c] += Math.max(0, v - b[c] - p.gems[c]) * 0.15; }); });
    return w;
  }
  function pickGems(s, p, want, R, L) {
    const room = E.HAND - E.sum(p.gems);
    if (room <= 0) return null;
    const cols = [0, 1, 2, 3, 4].filter((c) => s.bank[c] > 0).sort((a, b) => want[b] - want[a] + (R() - 0.5) * L.noise * 4);
    if (!cols.length) return null;
    // 한 색이 2개 이상 크게 모자라고 넉넉하면 같은 색 두 개
    const top = cols[0];
    if (want[top] >= 6 && s.bank[top] >= 4 && (cols.length < 2 || want[cols[1]] < 2) && room >= 2) return [top, top];
    const g = cols.slice(0, 3);
    if (!E.canTake(s, g)) {
      if (g.length < 3 && room >= 2 && s.bank[top] >= 4 && want[top] >= 3) return [top, top];
      if (want[g[0]] <= 0 && room < 3) return null;
      return g;
    }
    return null;
  }

  const API = { choose, LEVELS };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  root.JJ = root.JJ || {}; root.JJ.jewelBot = API;
})(typeof window !== "undefined" ? window : globalThis);
