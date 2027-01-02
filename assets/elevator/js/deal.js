/**
 * 심야 승강기 — 한 판의 층을 새로 뽑음(화면팀 9). 콜린스 2026-12-31 「층마다 나오는 귀신이나 패턴, 배경은 매번 달라져야지 로그라이크 형식이야」
 * 규칙은 기획팀 1의 plan/로그라이크.md. 귀신 · 등장 방식 · 배경을 따로 뽑아 섞고, 최근 세 판에 나온 것은 덜, 못 본 것은 더 뽑음
 * EV.deal.run(seen, { first, doors, dress }) → { list 층마다 적는 글자들, halls 복도 번호, mark 이 판에 나온 것 }. 무작위는 모두 Math.random 이라 부르는 쪽이 씨앗을 바꿔 끼우면 같은 판이 나옴
 *
 * 새 귀신은 GHOST 에 한 줄이면 뽑힘. kind as 주민인 척 · open 대놓고 / how 할 수 있는 등장 방식(뒤에 붙는 글자, 여럿이면 하나를 뽑음) / on 그 코드와 그림이 합쳐져 있는지(없으면 안 뽑힘)
 *   one 한 판에 하나만 나오는 묶음(얼굴이나 놀람이 비슷한 것) / real 같은 모습의 진짜 주민 / apart 진짜와 띄울 층 / duo 주민 뒤에 같이 와도 되는지 / hall 나올 수 있는 복도 / at 나올 수 있는 멈춤(0부터) / busy 손으로 떼거나 두드리는 층(busy 끼리는 이웃하지 않음) / dark 등이 꺼지는 층(이웃하지 않음) / no 그 판에서 빼는 주민 / later 첫 판에는 안 나옴
 */
window.EV = window.EV || {};
EV.deal = (function () {
  const has = (h) => () => !!EV.EASY.people[h];
  const GHOST = {
    mask: { kind: "as", duo: 1, one: "mask", how: ["", "", "far", "near"] }, hand: { kind: "as", duo: 1, real: "walker" }, noface: { kind: "as", duo: 1, how: ["", "", "heel", "far", "near"], real: "park" }, back: { kind: "as", duo: 1, one: "backed", how: ["turn"], real: "granny" },
    dup: { kind: "as", duo: 1, how: ["", "run", "far", "near"] }, grin: { kind: "as", duo: 1 }, bend: { kind: "as", on: () => EV.fold }, nunas: { kind: "as", duo: 1, how: ["", "", "far", "near"], real: "nun" },
    dulla: { kind: "as", dark: 1, on: () => EV.tale && EV.tale.SIZE.dulla }, bolong: { kind: "as", dark: 1, one: "backed", on: () => EV.tale && EV.tale.SIZE.bolong }, chang: { kind: "as", dark: 1, on: () => EV.tale && EV.tale.SIZE["chang-t0"] }, slim: { kind: "as", dark: 1, on: () => EV.tale && EV.tale.SIZE.slim && EV.tale.SIZE["slim-l"] }, vamp: { kind: "as", dark: 1, one: "mask", on: () => EV.tale && EV.tale.SIZE.vamp && EV.tale.SIZE["vamp-z"] }, medu: { kind: "as", dark: 1, on: () => EV.tale && EV.tale.SIZE.medu && EV.tale.SIZE["medu-z"] }, wolf: { kind: "as", dark: 1, on: () => EV.tale && EV.tale.SIZE.wolf && EV.tale.SIZE["wolf-z"] }, echo: { kind: "as", how: ["tail"], real: "mover", one: "mover", tail: 1 },
    feign: { kind: "as", duo: 1, on: () => EV.feign, one: "mover", real: "mover" },          // 사람인 척하다 달려드는 좀비(캐릭터팀 16)
    white: { kind: "as", on: () => EV.EASY.tell.white, one: "stare", real: "park" }, parcel: { later: 1, kind: "as", on: () => EV.parcel, one: "held", real: "parcel", apart: 5 }, arm: { later: 1, kind: "as", on: () => EV.EASY.tell.arm, one: "held", real: "park", apart: 5 }, case: { later: 1, kind: "as", on: () => EV.EASY.tell.case, one: "held", real: "case", apart: 5 }, hat: { kind: "as", on: has("hat"), real: "hat", apart: 5 }, carry: { kind: "as", on: has("carry"), real: "carry", apart: 5 },
    dart: { kind: "open", one: "stare" }, crawl: { kind: "open", how: ["popside"], late: 1 }, blink: { kind: "open", dark: 1, how: ["", "wall"], one: "blink" }, nun: { kind: "open", one: "nun" }, peek: { kind: "open" }, hang: { kind: "open", dark: 1 }, lean: { kind: "open" },
    tentacle: { kind: "open", on: () => EV.tentacle, at: [4, 13], busy: 1 }, pry: { kind: "open", on: () => EV.EASY.tense.pry, at: [5, 14], busy: 1 }, limbs: { kind: "open", on: () => EV.EASY.tell.limbs, at: [4, 14], hall: [1], busy: 1 },
    gasp: { kind: "open", on: () => EV.EASY.tell.gasp }, drag: { kind: "open", on: () => EV.EASY.tell.drag, late: 1 }, clump: { kind: "open", on: () => EV.EASY.tell.clump, at: [8, 14], one: "mob", dark: 1 },
    bite: { kind: "open", act: "B:mover", on: () => EV.EASY.bite, at: [5, 14], one: "mover", no: "mover" }, horde: { kind: "open", act: "Z:", on: () => EV.EASY.horde, at: [7, 14], one: ["mob", "mover"] },
    drop: { later: 1, kind: "open", how: ["breakceil"], on: () => EV.EASY.tell.breakceil, one: "burst", at: [5, 11], hall: [1, 3, 4, 7, 8, 12, 13, 15], tail: 1 }, rise: { later: 1, kind: "open", how: ["breakfloor"], on: () => EV.EASY.tell.breakfloor, one: "burst", at: [5, 12], hall: [1, 3, 4, 7, 8, 12, 13, 15] },
    wall: { kind: "open", act: "X:wall", on: () => EV.EASY.tell.wall, one: "burst", hall: [15] }, rail: { kind: "open", act: "X:rail", on: () => EV.EASY.tell.rail, one: "burst", hall: [2] },
  };
  /* 보였다가 사라지고 주민이 옴(gone 은 먼저 사라짐, 없으면 주민이 오는 동안에도 서 있음) · 아무도 안 옴 */
  const GONE = { Sblink: { act: ["S:blink", "S:blink:gone"], one: "blink" }, Snun: { act: ["S:nun", "S:nun:gone"], one: "nun" }, Sdart: { act: ["S:dart", "S:dart:gone"], one: "stare" }, hair: { act: ["X:hair"], on: () => EV.EASY.tense.hair.far, one: "rail" } };
  const NONE = { empty: ["E:"], red: ["E:red"], soak: ["E:soak"], creep: ["E:creep"], sheet: ["E:sheet"], hair: ["X:hair", "E:"], watch: ["X:watch", "E:"] };
  /* 주민의 등장 방식. who 할 수 있는 사람(없으면 not 만 빼고 모두) · p 한 판에 나올 확률 · at 나올 수 있는 멈춤 */
  const WALK = { run: { p: .85, not: /walker|carry/, at: [6, 15] }, lurk: { p: .55, not: /walker|grandpa|granny|hat|nun|parcel|carry/, at: [1, 15] }, linger: { p: .75, who: /^(park|jogger|hood|cello|nurse|mover|guard)$/, at: [2, 14] }, near: { p: .6, who: /^(park|jogger|hood|cello|nurse|mover|guard)$/, at: [1, 15] }, far: { p: .35, who: /^(park|jogger|hood|cello|nurse|mover|guard)$/, at: [1, 15] },
    turn: { p: .9, who: /^granny$/, at: [0, 15] }, legs: { p: .8, who: /^park$/, at: [3, 15], on: () => EV.EASY.tell.white }, heel: { p: .8, who: /^park$/, at: [1, 14] }, sil: { p: .7, not: /walker/, at: [0, 15] } };
  const ODD = [31, 32, 33, 34, 35, 36], SHAPE = /X:|P:|D:|E:(red|soak|creep)|N:|Z:|B:|:far|:near|:linger|:popside|:run|:lurk|:heel|:break|M:(crawl|hand|big|dart|tentacle|bite|pry|limbs|clump|drag)/;          // SHAPE: 배경 모양을 타서 뜻밖의 장소에 두지 않는 층
  const L = () => EV.EASY.L, OLD = [.2, .5, .8], any = (a) => a[Math.random() * a.length | 0], mix = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]), coin = (p) => Math.random() < p;
  const many = (w) => { let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < w.length - 1) i++; return i + 1; };          // 1 · 2 · 3 가운데 하나를 무게대로
  const RARE = /^(pry|drag|gasp|crawl|clump|limbs|tentacle|hang|lean|dulla|chang|hat|carry)$/, TAILS = /^(noface|grin|dup|mask|nunas)$/, TURN = /^(mask|dup|nunas)$/, AGAIN = ["dup", "dup", "nunas", "noface", "grin", "mask"];          // RARE 노말에서 드물게 나오는 귀신(어려운 난이도에서 rare 배) · TURN 보통 주민으로 걸어오다 변하는 귀신(무리 속에 먼저 섞음) · AGAIN 난이도의 more 만큼 더 나오는 주민인 척하는 귀신(한 판에 둘까지. dup 은 올 때마다 다른 얼굴이라 자주) · TAILS 주민 바로 뒤에 붙어 올 수 있는 귀신
  /* 한 판에 두 번 나와도 되는 주민(콜린스 2026-12-31 「사람을 중복해도 되게 하면 되잖아」, 「아니 더 많이 늘려」). 앞에서부터 한 번씩 더, 모자라면 다시 앞에서부터. 회사원 · 배달 기사 · 밤 운동 주민 · 이사 온 청년(js/twin.js 의 WHO)은 넣지 말 것: 귀신이 쓰는 얼굴은 이 넷뿐이라(dup · ret · twin) 이 넷이 또 오면 귀신, 다른 사람이 또 오면 언제나 진짜 */
  const TWICE = [["doyun", "guard", "tall", "cello", "nurse", "nun", "case", "parcel"], ["granny", "grandpa"]], GAP = 4;
  /** 같은 얼굴이 n 층 넘게 떨어져 있는지. F 층마다의 이름들 */
  const spread = (F, n) => { const at = {}; return F.every((f, i) => f.every((h) => { const ok = at[h] == null || i - at[h] >= n; at[h] = i; return ok; })); };
  const live = (T) => Object.keys(T).filter((k) => !T[k].on || T[k].on());
  /** 최근 판에 나온 것일수록 뒤로, 한 번도 못 본 것은 앞으로 오는 줄 세우기 */
  const line = (keys, seen, part) => { const w = (k) => { const i = seen.last.findIndex((r) => (r[part] || []).includes(k)); return (i >= 0 ? OLD[i] : (seen.met[part] || []).includes(k) ? 1 : 3) * (part === "m" && RARE.test(k) ? L().rare : 1); }; return keys.map((k) => [Math.random() ** (1 / w(k)), k]).sort((a, b) => b[0] - a[0]).map((v) => v[1]); };

  function people(seen, first) {
    const E = EV.EASY, opens = many(first ? [.5, .5] : L().opens), used = new Set(), take = (T, keys, n) => { const out = []; for (const k of keys) { if (out.length >= n) break; const o = [].concat(T[k].one || []); if (o.some((x) => used.has(x))) continue; o.forEach((x) => used.add(x)); out.push(k); } return out; };
    const G = live(GHOST).filter((k) => !first || !GHOST[k].later), pool = Object.keys(E.people).filter((h) => E.memo[h]), as0 = line(G.filter((k) => GHOST[k].kind === "as"), seen, "m"), start = first ? any(["mask", "hand"]) : null;
    const vamp = as0.includes("vamp") && coin(.5), party = L().mix ? as0.filter((k) => TURN.test(k) && !(vamp && k === "mask")).slice(0, first ? 1 : L().mix) : [], order = (a) => (vamp ? ["vamp"] : []).concat(party, a.filter((k) => !party.includes(k) && !(vamp && k === "vamp")));
    /* 천장 · 바닥 · 벽 · 난간을 부수고 나오는 것은 판마다 꼭 하나(콜린스 2027-01-02 「나방 연출이랑 천장, 바닥, 벽 부수는 장면 연출 만든건 왜 안보이냐」). 최근에 안 나온 것부터 */
    const open0 = line(G.filter((k) => GHOST[k].kind === "open"), seen, "m"), smash = first ? null : open0.find((k) => GHOST[k].one === "burst"), open = take(GHOST, smash ? [smash, ...open0.filter((k) => k !== smash)] : open0, opens), as = take(GHOST, start ? [start, ...order(as0).filter((k) => k !== start)] : order(L().lie ? EV.hell.front(as0) : as0), L().foes - open.length); if (open.length + as.length < L().foes) return null;
    for (const k of mix(AGAIN).filter((k) => !(k === "mask" && as.includes("vamp"))).sort((a, b) => as.includes(a) - as.includes(b)).slice(0, first ? 0 : L().more || 0)) if (as.filter((x) => x === k).length < 2) as.push(k);          // 시민인 척하는 귀신을 더(콜린스 2027-01-02 「시민인척 하는 귀신이 많아야되는데 많이 못 본듯. 좀 늘려」): 이 판에 아직 없는 것부터, 그다음은 한 번 더
    const no = open.map((k) => GHOST[k].no); let H = line(pool.filter((h) => !no.includes(h)), seen, "h"); { const one = H.filter((h) => /^(walker|hat|carry)$/.test(h)).slice(2); /* 다른 사람과 나란히 걷지 않는 셋은 한 판에 둘까지 */ H = H.filter((h) => !one.includes(h)).slice(0, L().people); } if (as.includes("nunas") && pool.includes("nun") && !H.includes("nun") && coin(.5)) H[H.length - 1] = "nun"; if (as.includes("hand") && first && !H.includes("walker")) H[H.length - 1] = "walker"; for (const T = TWICE.map((t) => t.filter((h) => H.includes(h))); H.length < L().people;) H = H.concat(T.flatMap(mix).slice(0, L().people - H.length)); H = mix(H);
    if (open.includes("rail")) used.add("rail"); const gone = take(GONE, line(live(GONE), seen, "v"), L().gone || many([.3, .45, .25])), none = line(Object.keys(NONE).filter((k) => !(k === "hair" && (gone.includes("hair") || open.includes("rail")))), seen, "v").slice(0, L().none ?? many([.35, .45, .2]));
    return { H, as, open, gone, none, start };
  }
  /** 뽑은 사람과 귀신을 서는 층 수(L().stops)로 묶음. u = { a [[글자, 이름, 방식]...], t 층의 종류 } */
  function units(P, j = 0) {
    const first = !!P.start, H = P.H.slice(), U = [], act = (k) => { const G = GHOST[k]; return G.act ? G.act.split(":") : ["M", k, G.how ? any(G.how) : ""]; }, grab = (ok, ...not) => { const i = H.findIndex((h) => !not.includes(h) && (!ok || ok(h))); return i < 0 ? null : H.splice(i, 1)[0]; };
    let left = P.H.length + P.as.length + P.open.length + P.none.length - L().stops; const behind = (k) => (TAILS.test(k) && L().tail && coin(L().tail) ? "tail" : ""); const M = mix(P.as.concat(P.open)), plain = (h) => h !== "walker" && h !== "hat" && h !== "carry", put = (t, a, g, r) => U.push({ t, a, g, r });
    /* 헬: 불 꺼진 층 · 거짓 단서 · 등 뒤의 일이 겹치는 층에 쓸 한 사람짜리 층을 먼저 떼어 둠(js/hell.js) */
    if (L().lie) { for (const [r, k] of EV.hell.roles(L())) { if (k === "M") { const m = M.findIndex((x) => EV.hell.may(k, r, x)); if (m < 0) return null; const x = M.splice(m, 1)[0]; put("as", [["M", x, ""]], x, r); } else { const h = Array.from({ length: k === "P" ? 2 : 1 }, () => grab((x) => EV.hell.may(k, r, x))); if (h.includes(null)) return null; put(h[1] ? "pair" : "one", h.map((x) => ["H", x, ""]), undefined, r); if (h[1]) left--; } } }
    /* 좀비 몰래 구하기(기획팀 7): 그 판의 밤 운동 주민이 이 장면으로 나옴 */
    if (EV.EASY.sneak && EV.EASY.sneakHalls && coin(.4)) { const h = grab((h) => h === "jogger"); if (h) put("sneak", [["N", h, ""]]); }
    for (const k of ["echo", "drop"]) if (M.includes(k)) { const h = grab((h) => plain(h) && !/mover|doyun/.test(h)); if (!h) return null; M.splice(M.indexOf(k), 1); put(k === "drop" ? "open" : "duo", [["H", h, ""], act(k)], k); left--; }
    /* 주민 셋 · 넷이 함께 */
    const party = (n) => { const h = []; for (let i = 0; i < n; i++) { const x = grab(plain, ...h); if (!x) { H.push(...h); return false; } h.push(x); } if (h.includes("grandpa")) h.push(...h.splice(h.indexOf("grandpa"), 1)); put("trio", h.map((x, i) => ["H", x, ["", "with", "late", "with"][i]])); return true; };
    /* 귀신 둘이 겹쳐 오는 층(헬): 나란히 오는 둘, 또는 주민 바로 뒤의 둘. 뒤의 것은 변신 그림을 쓰지 않는 noface · grin 만(js/turn.js 의 자리가 한 층에 하나) */
    if (L().gang) (coin(.5) ? [0, 1] : [1, 0]).slice(0, L().gang).forEach((k) => { if (left > k) { const b = M.findIndex((x) => /^(noface|grin)$/.test(x) && x !== P.start), a = M.findIndex((x, i) => i !== b && x !== M[b] && /^(noface|grin|dup|mask|nunas)$/.test(x)); if (a < 0 || b < 0) return; const A = M[a], B = M[b], h = k ? grab((h) => plain(h) && h !== GHOST[A].real && h !== GHOST[B].real) : null; if (k && !h) return; M.splice(Math.max(a, b), 1); M.splice(Math.min(a, b), 1); put("gang", k ? [["H", h, ""], ["M", A, "late"], ["M", B, "with"]] : [["M", A, ""], ["M", B, "with"]], A); left -= 1 + k; } });
    /* 무리 속의 귀신(난이도의 mix): 주민 둘이나 셋 사이 또는 맨 뒤에 하나. 다 진짜인 무리도 남으므로 무리만 보고는 알 수 없음. 무리와 같이 걷는 TAILS 만 씀(hand · feign 은 다 탄 뒤에 따로 나와서 섞인 것으로 안 보임) */
    for (let n = 0; n < (first ? 1 : L().mix) && left > 1; n++) {
      const can = (k) => TAILS.test(k) && k !== P.start, m = [(k) => TURN.test(k) && can(k), can].map((f) => M.findIndex(f)).find((i) => i >= 0); if (m == null) break; const k = M.splice(m, 1)[0], three = left > 2 && coin((L().quad ? .5 : .25) + j * .08);          // j 자리가 모자라 다시 나눌 때마다 셋이 타는 무리를 늘림
     
      const h = Array(three ? 3 : 2).fill(0).reduce((a) => a.concat(grab((h) => plain(h) && h !== GHOST[k].real, ...a)), []); if (h.includes(null)) return null;
      /* 맨 뒤(:tail) 아니면 가운데(:ahead, js/twin.js 의 among). 가운데면 마지막 :late 부터가 귀신 뒤에서 오는 주민 */
      const mid = !first && /^(mask|dup|nunas|noface)$/.test(k) && coin(.6), how = mid ? (three ? any([["", "with", "late"], ["", "late", "with"]]) : ["", "late"]) : ["", "with", "late"]; put("mix", [...h.map((x, i) => ["H", x, how[i]]), ["M", k, mid ? "ahead" : TAILS.test(k) ? "tail" : ""]], k); left -= h.length;
    }
    for (let n = 0; n < L().duo[0] && left > 0; n++) { const m = coin(L().duo[1]) ? M.findIndex((k) => GHOST[k].duo && k !== P.start) : -1; if (m < 0) continue; const k = M.splice(m, 1)[0], x = act(k), h = grab((h) => plain(h) && h !== GHOST[k].real); if (!h) return null; if (x[2] !== "turn") x[2] = behind(k); put("duo", [["H", h, ""], x], k); left--; }
    /* 남은 주민을 남은 층 수에 맞게 나눔: 한 층에 셋까지, quad 층만 넷. 한 층은 꼭 혼자(첫 층) */
    const S = Array(Math.max(0, H.length - P.gone.length - left)).fill(1), odd = H.filter((h) => !plain(h)).length, top = (i) => (i ? i < odd ? 2 : 3 : 1); if (left > S.reduce((n, _, i) => n + top(i) - 1, 0) + Math.min(L().quad, Math.max(0, S.length - Math.max(1, odd)))) return null;
    for (let four = 0; left > 0; left--) { const c = S.map((n, i) => i).filter((i) => S[i] < top(i)), i = c.length ? any(c) : S.findIndex((n, i) => i && n === 3 && four++ < L().quad); S[i]++; }
    for (const n of S.sort((x, y) => y - x)) { if (n > 2 && !party(n)) return null; if (n !== 2) continue; const h = grab(plain) || grab(), b = H.filter((x) => !plain(x)).length > S.filter((n) => n < 2).length - 1 && grab((x) => !plain(x), h) || grab(null, h); if (!b) return null; put("pair", [["H", h, ""], ["H", b, plain(h) && plain(b) && coin(.35) ? "with" : ""]]); }          // 나란히 또는 차례로
    for (const k of P.gone) { const h = grab((h) => plain(h)); if (!h) return null; put("gone", [any(GONE[k].act).split(":"), ["H", h, ""]], k); }
    M.forEach((k) => { const x = act(k); put(GHOST[k].kind, x[0] === "X" ? [x, ["E", "", ""]] : [x], k); }); H.forEach((h) => put("one", [["H", h, ""]])); P.none.forEach((k) => put("none", NONE[k].map((x) => x.split(":")), k));
    return U.length === L().stops && U.every((u) => new Set(who(u)).size === who(u).length) ? U : null;
  }
  const who = (u) => u.a.filter((x) => /[HN]/.test(x[0])).map((x) => x[1]), foe = (u) => u.t === "open" || u.t === "as" || u.t === "duo" || u.t === "mix" || u.t === "gang";
  /** 이 순서로 두어도 되는지. bad 처음 걸린 층(-1 양 끝, 층 수면 사이의 거리) */
  let bad = 0, spot = -1;          // spot 층마다의 규칙은 다 맞고 같은 얼굴의 거리만 걸린 층
  function fits(U, P, first, ends, was) {
    bad = spot = -1;
    const N = L().stops, hi = (v) => v + N - 16, at = {}, hat = {}, map = () => U.forEach((u, i) => { if (u.g && u.t !== "gone" && u.t !== "none") (at[u.g] = at[u.g] || []).push(i); who(u).forEach((h) => { (hat[h] = hat[h] || []).push(i); }); }); if (first) map();
    if (first ? U[0].t !== "one" || at[P.start][0] !== 1 : foe(U[0]) !== ends[0] || !/^(one|as)$/.test(U[0].t) || was.includes(U[0].a[0][1])) return false; if (foe(U[N - 1]) !== ends[1] || /none|gone/.test(U[N - 1].t)) return false;
    for (let i = 0; i < N; i++) {
      bad = i; if (U[i].r && (i < (U[i].r === "both" ? 4 : 2) || i > N - 2 || (U[i].r === "both" && [U[i - 1], U[i + 1]].some((q) => q.t === "sneak" || (GHOST[q.g] || {}).busy || /hair|horde|bite|clump/.test(q.g))) || [1, 2, 3].some((d) => U[i + d] && U[i + d].r === U[i].r))) return false;          // 같은 일은 네 층 넘게 떨어뜨림
      const u = U[i], v = U[i + 1] || { t: "" }, w = U[i + 2] || { t: "" }, G = u.t === "open" && GHOST[u.g];
      if (u.t === "open" && (i < 3 || v.t === "open" || v.t === "none" || (G.at && (i < G.at[0] || i > hi(G.at[1]))) || (G.late && i < 5))) return false;
      if (u.t === "none" && (i < 3 || i > N - 3 || /none|open/.test(v.t) || w.t === "none")) return false; if (u.t === "gone" && (i < (first ? 1 : 3) || v.t === "gone")) return false; const big = /mix|trio|gang/, full = !first; if (/pair|duo/.test(u.t) && i < (full ? (u.t === "pair" ? 1 : 2) : 3)) return false; if ((u.t === "trio" && i < (full ? 2 : 4)) || (/mix|gang/.test(u.t) && i < (full ? 3 : 5)) || (big.test(u.t) && big.test(v.t) && big.test(w.t))) return false;          // full 첫 판이 아님. 여럿이 타는 층은 둘까지만 이어짐
      if (u.t === "sneak" && (i < 4 || i > N - 2 || /none|open|trio|mix|sneak/.test(v.t) || (GHOST[(U[i - 1] || {}).g] || {}).busy)) return false;
      const b = GHOST[u.g] || {}, c = GHOST[v.g] || {}; if ((b.busy && (c.busy || v.g === "hair")) || (c.busy && u.g === "hair")) return false; if ((b.dark || /^(red|sheet)$/.test(u.g)) && (c.dark || /^(red|sheet)$/.test(v.g))) return false;
      if ((u.g === "red" && v.g === "white") || (u.g === "white" && v.g === "red")) return false;
    }
    bad = N; if (!first) map(); for (const h in hat) for (let k = 1; k < hat[h].length; k++) if (hat[h][k] - hat[h][k - 1] < GAP) { spot = hat[h][k]; return false; } for (const k in at) for (let j = 1; j < at[k].length; j++) if (at[k][j] - at[k][j - 1] < GAP) { spot = at[k][j]; return false; } if (at.dup && !U.slice(0, at.dup[0]).some((u) => who(u).some((h) => /park|jogger|hood|mover/.test(h)))) return false;
    for (const k in at) { const G = GHOST[k], j = G && hat[G.real]; if (!j) continue; if (j.some((v) => at[k].some((a) => Math.abs(v - a) < (G.apart || 2) || (first && a > v)))) return false; }
    let n = 0, l = ""; for (const x of U.flatMap((u) => u.a)) { if (!/[HM]/.test(x[0])) continue; n = x[0] === l ? n + 1 : 1; l = x[0]; if (n > (l === "M" ? 2 : L().people > 20 ? 9 : 7)) return false; } return !U.some((u, i) => i > 1 && [u, U[i - 1], U[i - 2]].every((v) => /^(open|as)$/.test(v.t)));          // 귀신만 오는 층은 두 번까지만 이어짐
  }
  /** 처음부터 다시 섞지 않고 걸린 층만 다른 층과 바꿔 가며 맞춤 */
  function climb(U, P, first, ends, was) {
    if (fits(U, P, first, ends, was)) return true; let top = bad, at = spot; const N = U.length, rand = () => Math.random() * N | 0;
    for (let n = 0; n < 500; n++) {
      const i = top < 0 ? (coin(.5) ? 0 : N - 1) : at >= 0 && coin(.7) ? at : top < N && coin(.8) ? Math.max(0, Math.min(N - 1, top + any([-1, 0, 0, 1, 1, 2]))) : rand(), j = rand(); if (i === j) continue;
      [U[i], U[j]] = [U[j], U[i]]; if (fits(U, P, first, ends, was)) return true; if (bad < top) [U[i], U[j]] = [U[j], U[i]]; else { top = bad; at = spot; }
    }
    return false;
  }
  /** 혼자 오는 주민에게 등장 방식을 나눠 줌. 같은 방식은 이웃하지 않게 */
  function walks(U, first) {
    const N = L().stops, hi = (v) => v + N - 16;
    const how = (i) => U[i] ? U[i].a.map((x) => x[2]) : [], by = (i, k) => [i - 1, i + 1].some((j) => how(j).includes(k) || (k === "lurk" && U[j] && /dart|Sdart/.test(U[j].g)) || (k === "legs" && U[j] && /white|red/.test(U[j].g))), near = (i, re) => [i - 1, i + 1].some((j) => U[j] && re.test(U[j].t));
    U.forEach((u, i) => { if (u.t !== "as" || u.r) return; const x = u.a[0]; if (/run|heel|far|near/.test(x[2]) && ((x[2] === "run" && i < 7) || (x[2] === "heel" && i > N - 2) || by(i, x[2]))) x[2] = ""; });
    for (const k of mix(live(WALK).concat("sil", "near", "far", "linger", "lurk"))) {          // 수상해 보이는데 진짜인 주민을 자주(콜린스 「다 귀신이라는 확신이 들어서」): 윤곽만 · 옆문 · 늦게 나옴 · 구석에 서 있음은 두 번까지
      const W = WALK[k]; if (!coin(W.p) || (k === "heel" && U.some((u, i) => how(i).includes("heel")))) continue; const c = mix(U.flatMap((u, i) => (u.r ? [] : u.t === "one" ? [[i, 0]] : u.t === "pair" && !u.a[1][2] && !u.a[0][2] ? [[i, 0], [i, 1]] : []))).find(([i, j]) => { const x = U[i].a[j]; return !x[2] && (U[i].t === "one" || /^(sil|near|far|turn|legs)$/.test(k)) && i >= W.at[0] && i <= hi(W.at[1]) && (W.who ? W.who.test(x[1]) : !W.not.test(x[1])) && !by(i, k) && !(k === "linger" && near(i, /none/)) && !(k === "run" && near(i, /none|open/)); }); if (c) U[c[0]].a[c[1]][2] = k; }
    const free = mix(U.filter((u, i) => i && !u.r && u.t === "one" && !u.a[0][2] && u.a[0][1] !== "hat")); [["P", "park-x"], ["D", ""]].forEach((x, k) => { if (free[k] && coin(.7)) free[k].a.unshift(x); });          // 옆문 틈으로 지나가는 것
    const busy = (i) => [i - 1, i + 1].some((j) => U[j] && (U[j].t === "none" || (GHOST[U[j].g] || {}).busy || /hair|horde|bite|red|clump/.test(U[j].g))), solo = (i) => U[i].a.length === 1 && /^(sil|near|far|run|heel)?$/.test(U[i].a[0][2]);
    /* 화면을 덮는 나방(화면팀 20): 뒤에 오는 것은 주민이거나 괴물 */
    if (EV.moth && coin(first ? .6 : .9)) {
      const at = (ok) => mix(U.map((u, i) => i).filter((i) => i >= (first ? 4 : 2) && i <= N - 2 && !U[i].r && ok(U[i], i) && !/white|hat|parcel|arm|case|carry/.test(U[i].g) && !busy(i) && U[i - 1].t !== "sneak" && U[i + 1].t !== "sneak"));
      let c = at((u, i) => /^(one|as)$/.test(u.t) && solo(i)); const kind = coin(.5) ? "one" : "as"; let i = c.find((i) => U[i].t === kind) || c[0];
      if (!i && !first) i = at((u) => /^(pair|trio|mix)$/.test(u.t) && /^(sil|near|far)?$/.test(u.a[0][2]) && !u.a.some((x) => /^(hat|carry|parcel|case)$/.test(x[1]))).sort((a, b) => U[a].a.length - U[b].a.length)[0];          // 헬 · 심연은 혼자 오는 층이 거의 없어 여럿이 오는 층에도. 나방을 못 떼면 그 주민을 모두 두고 오므로 적게 오는 층부터
      if (i) { U[i].a[0][2] = ""; U[i].a.unshift(["X", "moth", ""]); }
    }
  }
  /** 층마다의 배경. 옆문이나 정해진 자리가 필요한 층부터 고름 */
  function rooms(list, seen, doors, first) {
    const E = EV.EASY, all = [...new Set(E.pool.concat(E.last, ODD))], far = (a, b) => b == null || !(E.apart.some((p) => p.includes(a) && p.includes(b))), start = seen.last.slice(0, 2).map((r) => (r.r || [])[0]);
    const need = list.map((f) => { const s = f.join(" "), k = Object.keys(GHOST).find((k) => GHOST[k].hall && f.some((x) => x.split(":")[1] === k)); return { hall: /X:hair/.test(s) ? [2] : /^N:/.test(s) ? E.sneakHalls : k ? GHOST[k].hall : null, two: /X:watch/.test(s), any: /:far|:near|:linger|:popside|P:|D:/.test(s), shape: SHAPE.test(s), no: Object.keys(E.avoid).filter((k) => s.includes("M:" + k)).flatMap((k) => E.avoid[k]) }; });
    const hard = (q) => (q.hall ? 9 - Math.min(8, q.hall.length) / 2 : 0) + q.two * 4 + q.any * 2 + q.shape;
    for (let t = 0; t < 300; t++) {
      let odd = first ? 2 : 1 + many([.35, .4, .25]); const out = [], left = line(all, seen, "r"), order = mix(list.map((f, i) => i)).sort((a, b) => hard(need[b]) - hard(need[a])), max = odd; odd = 0; let ok = true;
      const again = (i, can) => mix([...new Set(out.filter((h) => h != null && !ODD.includes(h)))]).find((h) => can(h) && far(h, out[i - 1]) && far(h, out[i + 1]) && out.every((v, j) => v !== h || Math.abs(j - i) >= 7));          // 서는 층이 복도보다 많으면 일곱 층 넘게 떨어진 곳에 한 번 더
      for (const i of order) {
        const q = need[i], can = (h) => { const o = ODD.includes(h), d = doors(h); if (q.hall) return q.hall.includes(h); if (o && (q.shape || odd >= max || i < (first ? 2 : 1) || ODD.includes(out[i - 1]) || ODD.includes(out[i + 1]) || ((h === 31 || h === 36) && (out.includes(31) || out.includes(36))))) return false; return (!q.two || d.length > 1) && (!q.any || d) && !q.no.includes(h) && !(i === 0 && start.includes(h)); };
        const c = left.filter((h) => can(h) && far(h, out[i - 1]) && far(h, out[i + 1])), h = !q.shape && odd < max && c.find((h) => ODD.includes(h)) || c[0] || (list.length > 16 ? again(i, can) : null); if (h == null) { ok = false; break; } if (ODD.includes(h)) odd++; out[i] = h; if (left.includes(h)) left.splice(left.indexOf(h), 1);
      }
      if (ok && odd >= 2) return out;
    }
    return null;
  }
  /** 한 판. 안 나오면 null(부르는 쪽이 고정된 층 표를 씀) */
  function run(seen, { first, doors, dress }) {
    seen = Object.assign({ last: [], met: {} }, seen); const was = seen.last.slice(0, 2).map((r) => r.f);
    for (let t = 0; t < 60; t++) {
      const P = people(seen, first), ends = [coin(.6), coin(.6)]; if (!P) continue;
      for (let j = 0; j < 12; j++) {
        const U0 = units(P, j); if (!U0) continue; if (!first) { const top = U0.filter((u) => !u.r && /^(one|as)$/.test(u.t) && !was.includes(u.a[0][1])); if (!top.length) continue; if (!top.some((u) => foe(u) === ends[0])) ends[0] = !ends[0]; } let U = null; for (let n = 0; n < 8 && !U; n++) { const c = sort(U0, P, first, ends); if (climb(c, P, first, ends, was)) U = c; } if (!U) continue; walks(U, first);
        const list = U.map((u) => u.a.map((x) => x.join(":").replace(/^([A-Z]:\w+):$/, "$1").replace(/^([A-Z]:):$/, "$1").replace(/^E:?$/, "E:"))); list.forEach((f, i) => { if (U[i].r) f.hell = true; }); if (dress) dress(list); if (!spread(list.map((f) => f.filter((x) => /^[HNB]:/.test(x)).map((x) => x.split(":")[1])), GAP - 1)) continue; const halls = rooms(list, seen, doors, first); if (!halls) continue;
        return { list, halls, roles: U.map((u) => u.r || 0), mark: { f: U[0].a[0][1], m: P.as.concat(P.open), v: P.gone.concat(P.none), h: P.H, r: halls } };
      }
    }
    return null;
  }
  /** 위쪽 세 층에 둘 수 있는 것을 먼저 놓고 나머지를 섞음(무작정 섞으면 거의 다 버리게 되므로) */
  function sort(U, P, first, ends) {
    const R = U.filter((u) => u.r); if (R.length) {          // 헬: 맡은 층부터 서로 떨어진 자리에 놓고, 나머지를 그 사이에 채움
      const N = U.length; for (let t = 0; t < 60; t++) { const at = {}; let ok = true; for (const u of mix(R)) { const c = []; for (let i = u.r === "both" ? 5 : 3; i < N - 1; i++) if (!at[i] && !Object.entries(at).some(([j, v]) => v.r === u.r && Math.abs(j - i) < 4)) c.push(i); if (!c.length) { ok = false; break; } at[any(c)] = u; } if (!ok) continue; const rest = sort(U.filter((u) => !u.r), P, first, ends); return U.map((_, i) => at[i] || rest.shift()); }
    }
    const L = mix(U), pull = (ok) => { const i = L.findIndex(ok); return i < 0 ? L.pop() : L.splice(i, 1)[0]; }, top = first ? [pull((u) => u.t === "one"), pull((u) => u.g === P.start), pull((u) => /one|as|gone/.test(u.t))] : [pull((u) => u.t === (ends[0] ? "as" : "one")), pull((u) => /one|as/.test(u.t)), pull((u) => /one|as/.test(u.t))], end = pull((u) => foe(u) === ends[1] && !/none|gone/.test(u.t)); return top.concat(L, end);
  }
  /** 이 판에 나온 것을 적어 둠: 최근 세 판과 지금까지 본 것 */
  function note(seen, mark) { const met = Object.assign({}, seen && seen.met); for (const k of ["m", "v", "h", "r"]) met[k] = [...new Set((met[k] || []).concat(mark[k]))]; return { last: [mark].concat(seen && seen.last || []).slice(0, 3), met }; }
  return { run, note, GHOST, GONE, NONE, WALK };
})();
