// 복사본 — 고치지 말 것. 원본: assets/marble/js/horror.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 공포맵만의 규칙 (순수 함수, engine.js 가 자기 계산 함수 h 를 넘겨 만듦). 숫자는 economy.js 의 horror, 칸은 maps.js, 화면은 haunt.js, 결정과 까닭은 docs/marble/HORROR.md
 *   hand 강령술: 손을 잡으면 아직 안 나온 귀신 하나가 빙의해 대신 움직임(지나가도 됨) · s.ghosts = 나온 귀신들(다 나오면 처음부터)
 *   backroom 백룸: 도착하면 문 다섯, 틀리면 갇힘(p.rest = 몇 번째 묶인 차례). 다음부터 문 셋이나 돈 · tales 심야괴담회: 땅 · SCP 로 이동하거나 상금(s.jar) · doll 저주 인형: 한 사람이 돈을 잃음(s.stared = 지난번 사람)
 *   freddy 프레디: 모두가 감시 화면을 보고 가장 먼저 누른 한 사람이 상금(k cam · wait · got 저마다의 밀리초) · live 흉가체험: 들키기 전에 끄면 쌓인 돈
 *   사람에게 걸린 것: p.one 다음 주사위 하나 · p.twin 다음 이동 두 배 · p.skip 한 차례 쉼 · p.veil 다음 통행료 공짜 · p.fame 다음 받을 통행료 두 배
 *   잃는 돈은 가진 만큼만(파산하지 않음), 그 절반이 상금에 쌓임
 */
(function (root) {
  const node = typeof module === "object" && module.exports, need = (n) => (node ? require("./" + n + ".js") : root.CM[n]), E = need("economy"), W = need("com"), MP = need("maps");
  // 귀신 24종 + 빈손(사용자 확정 2027-01-02). [이름, 나온 곳, 하는 일, 좋은지(1) 나쁜지(-1) 아닌지(0)]. 이름을 바꾸거나 더할 때 여기와 아래 DO 에 한 줄씩. 아이디는 경기 상태에 남음
  const g = E.horror.ghost, GHOSTS = {
    saja: ["사자보이즈", "케이팝 데몬 헌터스", "원하는 곳으로 가요", 1], grim: ["험한 것", "파묘", "내 땅이 한 단계 내려가요", -1], sadako: ["사다코", "링", `뒤로 ${g.back}칸 가요`, 0], kaonashi: ["가오나시", "센과 치히로의 행방불명", `${g.give}만을 줘요`, 1],
    hanako: ["하나코", "화장실의 하나코", "내 땅이 한 단계 올라가요", 1], ryuk: ["류크", "데스노트", `가장 부자에게서 ${g.give}만을 가져와요`, 1], sukuna: ["스쿠나", "주술회전", "주사위를 한 번 더 굴려요", 1], rika: ["리카", "주술회전", "다음에 받을 통행료가 두 배예요", 1],
    beelzebub: ["벨제붑", "악마", `모두 ${g.all}만을 잃어요`, -1], mammon: ["마몬", "악마", `${g.lose}만을 잃어요`, -1], granny: ["그래니", "그래니", "나 빼고 모두 다음 주사위가 하나예요", 1], aooni: ["아오오니", "아오오니", "가장 가까운 빈 땅으로 가요", 1],
    huggy: ["허기워기", "파피 플레이타임", "내 다음 주사위가 하나예요", -1], slender: ["슬렌더맨", "슬렌더맨", "다음에 낼 통행료가 공짜예요", 1], rush: ["러시", "도어즈", `앞으로 ${g.rush}칸 가요`, 0], chucky: ["처키", "사탄의 인형", "가장 먼 사람과 자리를 바꿔요", 0],
    ghostface: ["고스트페이스", "스크림", "심야괴담회로 끌려가요", 1], dementor: ["디멘터", "해리 포터", "한 차례 쉬어요", -1], demogorgon: ["데모고르곤", "기묘한 이야기", "백룸에 갇혀요", -1], valak: ["수녀 귀신 발라크", "더 넌", "가장 가까운 내 땅으로 가요", 1],
    pennywise: ["페니와이즈", "그것", `앞으로 ${g.front}칸 가요`, 0], jason: ["제이슨", "13일의 금요일", "자정으로 가요", 1], megan: ["메간", "메간", `모두에게서 ${g.all}만씩 받아요`, 1], venom: ["베놈", "베놈", "다음에 두 배로 가요", 0], empty: ["빈손", "", "아무도 없었어요", 0],
  };
  const LATE = ["megan", "venom"]; // 그림이 아직 없어 나오지 않는 귀신(사용자가 정하면 여기서 지움)
  // 심야괴담회에서 들려주는 첫 줄. 이동을 고르면 그 땅의 한 줄(maps.js 의 mark)이 이어짐
  const ROOMS = ["무대", "홀", "주방", "오락실", "커튼 뒤", "파티룸", "왼쪽 복도", "오른쪽 복도", "화장실", "환풍구", "사무실", "부품실"]; // 차례 = art/haunt/cam-0~11
  const mix = (a) => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // 감시 화면의 모습: 씨앗 하나로 어느 기기나 같음 → { rooms 방 아홉, at 프레디가 나올 자리, ms 나오는 때, fakes [{ at, ms }] 가짜 인형 }
  function scan(seed) { let n = seed * 31; const r = () => mix(n++), C = E.horror.cam, bag = ROOMS.map((_, i) => i), rooms = []; while (rooms.length < C.rooms) rooms.push(bag.splice(Math.floor(r() * bag.length), 1)[0]); const at = Math.floor(r() * C.rooms), ms = Math.round((C.from + r() * (C.to - C.from)) * 1000), fakes = [], k = r() < .5 ? 1 : 2; while (fakes.length < k) { const a = Math.floor(r() * C.rooms); if (a !== at && !fakes.some((x) => x.at === a)) fakes.push({ at: a, ms: Math.round(900 + r() * (ms + 400)) }); } return { rooms, at, ms, fakes }; }

  function make(h) {
    const { bad, log, ask, done, give, won, TILES } = h, K = () => E.horror, on = (s) => s.map === "horror", N = () => TILES.length, at = (ty) => TILES.findIndex((t) => t.type === ty), me = (s) => s.players[s.turn];
    const live = (s) => s.players.map((_, i) => i).filter((i) => s.players[i].alive), foes = (s, k) => live(s).filter((i) => h.teamOf(s, i) !== h.teamOf(s, k)), dist = (s, k, i) => (i - s.players[k].pos + N()) % N() || N();
    const one = (s, a) => a[Math.min(a.length - 1, Math.floor(s.rnd() * a.length))], stuck = (s, k) => s.players[k].rest > 0;
    function lose(s, k, amt) { const v = Math.min(s.players[k].cash, amt); give(s, k, -v); s.jar = (s.jar || 0) + won(v * K().keep); return v; }
    const grabs = () => TILES.filter((t) => t.type === "city" || t.type === "nature").map((t) => t.i);
    const near = (s, k, f) => grabs().filter(f).sort((a, b) => dist(s, k, a) - dist(s, k, b))[0];
    const drag = (s, to) => { const p = me(s), from = p.pos; p.pos = to; log(s, "jump", { p: s.turn, from, to, steps: 0 }); h.land(s); }, walk = (s, to) => h.walk(s, dist(s, s.turn, to), "jump"); // drag 끌려감(월급 없음) · walk 걸어감(자정을 지나면 월급)

    /* ---------- 강령술 ---------- */
    const lower = (s, k) => near(s, k, (i) => s.own[i] && s.own[i].o === k && s.own[i].lv > 0), higher = (s, k) => near(s, k, (i) => h.isCity(i) && s.own[i] && s.own[i].o === k && s.own[i].lv < 3 && h.unlocked(s, k, E.up(s.own[i].lv)));
    const others = (s, k) => foes(s, k).sort((a, b) => s.players[b].cash - s.players[a].cash), apart = (s, k, i) => Math.min(dist(s, k, i), N() - dist(s, k, i) || N()), swapee = (s, k) => live(s).filter((i) => i !== k && !stuck(s, i) && s.players[i].pos !== s.players[k].pos).sort((a, b) => apart(s, k, s.players[b].pos) - apart(s, k, s.players[a].pos))[0];
    // 지금 할 일이 있는 귀신만 나옴(없는 것은 늘 됨)
    const CAN = { grim: (s, k) => lower(s, k) != null, hanako: (s, k) => higher(s, k) != null, aooni: (s, k) => near(s, k, (i) => !s.own[i]) != null, valak: (s, k) => near(s, k, (i) => s.own[i] && s.own[i].o === k) != null, chucky: (s, k) => swapee(s, k) != null, ryuk: (s, k) => others(s, k).some((i) => s.players[i].cash > 0) };
    const DO = {
      saja(s) { ask(s, { k: "tales", tiles: grabs(), ride: 1 }); return true; },
      grim(s, k) { const t = lower(s, k); s.own[t].lv = E.down(s.own[t].lv); log(s, "sink", { p: k, t, lv: s.own[t].lv }); }, hanako(s, k) { const t = higher(s, k); s.own[t].lv = E.up(s.own[t].lv); log(s, "rise", { p: k, t, lv: s.own[t].lv }); },
      sadako(s, k) { const p = s.players[k]; drag(s, (p.pos - K().ghost.back + N()) % N()); return true; }, rush(s) { h.walk(s, K().ghost.rush, "jump"); return true; }, pennywise(s) { h.walk(s, K().ghost.front, "jump"); return true; }, jason(s) { walk(s, 0); return true; },
      kaonashi(s, k) { move(s, "kaonashi", [{ p: k, amt: K().ghost.give }]); }, ryuk(s, k) { const to = others(s, k)[0], amt = Math.min(s.players[to].cash, K().ghost.give); move(s, "ryuk", [{ p: to, amt: -amt }, { p: k, amt }]); },
      megan(s, k) { const a = foes(s, k).map((i) => ({ p: i, amt: -Math.min(s.players[i].cash, K().ghost.all) })); move(s, "megan", a.concat({ p: k, amt: -a.reduce((n, x) => n + x.amt, 0) })); },
      beelzebub(s) { hurt(s, "beelzebub", live(s).map((i) => [i, K().ghost.all])); }, mammon(s, k) { hurt(s, "mammon", [[k, K().ghost.lose]]); },
      sukuna(s) { s.spin = 1; }, rika(s, k) { s.players[k].fame = 1; }, granny(s, k) { live(s).forEach((i) => { if (i !== k) s.players[i].one = 1; }); }, huggy(s, k) { s.players[k].one = 1; }, slender(s, k) { s.players[k].veil = 1; }, venom(s, k) { s.players[k].twin = 1; },
      dementor(s, k) { s.players[k].skip = 1; s.again = false; }, demogorgon(s) { drag(s, at("backroom")); return true; }, ghostface(s) { drag(s, at("tales")); return true; },
      aooni(s, k) { walk(s, near(s, k, (i) => !s.own[i])); return true; }, valak(s, k) { walk(s, near(s, k, (i) => s.own[i] && s.own[i].o === k)); return true; },
      chucky(s, k) { const to = swapee(s, k), a = s.players[k].pos, b = s.players[to].pos; s.players[k].pos = b; s.players[to].pos = a; log(s, "trade", { p: k, to, a, b }); }, // 자리만 바뀌고 도착한 칸의 일은 없음
      empty() {},
    };
    function move(s, id, all) { all = all.filter((x) => x.amt); all.forEach((x) => give(s, x.p, x.amt)); log(s, "drift", { p: s.turn, id, all }); }
    function hurt(s, id, list) { const all = list.map(([p, amt]) => ({ p, amt: -lose(s, p, amt) })).filter((x) => x.amt); log(s, "drift", { p: s.turn, id, all, jar: s.jar }); }
    function draw(s, k) {
      let seen = s.ghosts || [], left = Object.keys(GHOSTS).filter((id) => id !== "empty" && !seen.includes(id)); if (!left.length) { seen = seen.filter((id) => id === "empty"); s.ghosts = seen.slice(); if (!seen.length) delete s.ghosts; left = Object.keys(GHOSTS).filter((id) => id !== "empty"); }
      for (let n = seen.filter((id) => id === "empty").length; n < K().ghost.none; n++) left.push("empty"); const ok = left.filter((id) => !LATE.includes(id) && (!CAN[id] || CAN[id](s, k))); return one(s, ok.length ? ok : ["empty"]);
    }

    /* ---------- 칸 ---------- */
    const LAND = {
      hand(s) { const k = s.turn, w = h.perk(s, k, "omen"), see = w && s.rnd() < w ? draw(s, k) : null; ask(s, { k: "hand", ...(see && { see }) }); }, // 점술가: 누가 기다리는지 미리 보임
      backroom(s) { s.again = false; delete s.spin; const p = me(s); p.rest = 0; ask(s, { k: "door", n: K().door.first, first: 1 }); },
      tales(s) { ask(s, { k: "tales", tiles: grabs(), jar: s.jar, sec: K().sec }); },
      doll(s) { ask(s, { k: "doll" }); },
      live(s) { const L = K().live; let end = 2; while (end < L.sec && s.rnd() >= L.risk) end++; ask(s, { k: "live", end: end < L.sec ? Math.round((end + s.rnd()) * 1000) : 0 }); }, // end = 귀신이 나타나는 때(밀리초), 0 이면 끝까지 안 나타남
      freddy(s) {
        const seed = Math.floor(s.rnd() * 1e6), n = s.players.length, all = s.players.map((_, i) => (s.turn + i) % n).filter((k) => s.players[k].alive), com = (k) => s.players[k].kind === "com", got = {};
        all.filter(com).forEach((k) => { const L = (W.LEVELS[s.players[k].level] || W.LEVELS.normal).hand.play; got[k] = s.rnd() < L.miss * 2 ? 0 : Math.round(900 + L.off * 900 + s.rnd() * 2200); }); // 컴퓨터도 놓치거나 늦음
        cam(s, { k: "cam", seed, id: s.seq, sec: K().cam.sec + 14, all, wait: all.filter((k) => !com(k)), got });
      },
    };
    function cam(s, q) { // 모두 끝나면 가장 빨리 찾은 한 사람(같으면 멈춘 사람부터)
      q.wait = q.wait.filter((k) => s.players[k].alive); if (q.wait.length) { q.seat = q.wait[0]; return ask(s, q); }
      const who = q.all.filter((k) => s.players[k].alive).map((k) => ({ p: k, v: q.got[k] || 0 })), best = who.filter((x) => x.v > 0).sort((a, b) => a.v - b.v)[0], amt = best ? K().cam.prize : 0; s.pend = null; if (best) give(s, best.p, amt); log(s, "cam", { p: s.turn, seed: q.seed, who, won: best ? best.p : -1, amt }); done(s);
    }
    const ACT = {
      hand(s, m) {
        const k = s.turn, q = s.pend; s.pend = null; if (m.no) { log(s, "nohand", { p: k }); return done(s); }
        const id = q.see || draw(s, k); s.ghosts = (s.ghosts || []).concat(id); log(s, "ghost", { p: k, id }); if (!DO[id](s, k)) done(s);
      },
      door(s, m) {
        const q = s.pend, k = s.turn, p = me(s), D = K().door;
        if (m.pay) { if (q.first || p.cash < q.fee) bad("지금은 돈으로 나갈 수 없어요."); lose(s, k, q.fee); s.pend = null; p.rest = 0; s.phase = "roll"; return log(s, "door", { p: k, pay: q.fee, ok: 1, jar: s.jar }); }
        if (!Number.isInteger(m.pick) || m.pick < 0 || m.pick >= q.n) bad("문을 하나 골라 주세요."); const ok = s.rnd() < 1 / q.n + h.perk(s, k, "luck"), exit = ok ? m.pick : (m.pick + 1 + Math.floor(s.rnd() * (q.n - 1))) % q.n; s.pend = null; // 승부사는 나가는 문을 더 잘 찾음
        log(s, "door", { p: k, of: q.n, pick: m.pick, exit, ok: ok ? 1 : 0, ...(q.first && { first: 1 }), ...(!ok && { left: D.turns - p.rest }) });
        if (q.first) { p.rest = ok ? 0 : 1; return done(s); } if (ok) { p.rest = 0; s.phase = "roll"; return; } p.rest++; h.next(s);
      },
      tales(s, m) {
        const q = s.pend, k = s.turn; if (m.prize) { if (q.ride) bad("갈 곳을 골라 주세요."); const amt = s.jar || 0; s.pend = null; s.jar = K().jar; give(s, k, amt); log(s, "jar", { p: k, amt, jar: s.jar }); return done(s); }
        if (!q.tiles.includes(m.t) || m.t === me(s).pos) bad("갈 수 없는 곳이에요."); s.pend = null; log(s, "tale", { p: k, t: m.t, ...(q.ride && { ride: 1 }) }); walk(s, m.t);
      },
      doll(s) { // 지난번 사람은 빠짐. 둘뿐이면 빈자리를 하나 더함
        const all = live(s), a = all.filter((k) => k !== s.stared || all.length < 2), to = one(s, all.length === 2 ? a.concat(-1) : a), amt = to < 0 ? 0 : lose(s, to, K().doll); s.pend = null; if (to < 0) delete s.stared; else s.stared = to; log(s, "doll", { p: s.turn, to, amt, seats: all.length === 2 ? all.concat(-1) : all, jar: s.jar }); done(s);
      },
      live(s, m) { const L = K().live, q = s.pend, k = s.turn, ms = Math.max(0, Math.min(L.sec * 1000, Math.floor(+m.ms) || 0)), hit = q.end > 0 && ms >= q.end, t = Math.floor((hit ? q.end : ms) / 1000), amt = hit ? 0 : t * L.per, lost = hit ? lose(s, k, L.lose) : 0; s.pend = null; give(s, k, amt); log(s, "live", { p: k, ms: hit ? q.end : ms, hit: hit ? 1 : 0, amt: hit ? -lost : amt, jar: s.jar }); done(s); },
      cam(s, m, rnd, seat, late) { const q = s.pend; if (late) { q.wait = []; return cam(s, q); } if (!q.wait.includes(seat)) bad("이미 끝났어요."); q.got[seat] = Math.max(0, Math.min(K().cam.sec * 1000, Math.floor(+m.v) || 0)); q.wait = q.wait.filter((k) => k !== seat); cam(s, q); },
    };
    // 차례가 시작될 때: 쉬는 차례면 true(넘김)
    function wake(s) { const p = me(s); if (!p.skip) return false; delete p.skip; log(s, "skipped", { p: s.turn }); return true; }
    function room(s) { const p = me(s), D = K().door; if (!on(s) || !p.rest) return false; if (p.rest > D.turns) { p.rest = 0; log(s, "door", { p: s.turn, ok: 1, free: 1 }); return true; } ask(s, { k: "door", n: D.later, fee: D.fee, nth: p.rest }); return true; } // 갇힌 차례
    function steps(s, d) { const p = me(s); let n = d[0] + d[1]; if (p.one) { delete p.one; n = d[0]; log(s, "onedie", { p: s.turn, steps: n }); } if (p.twin) { delete p.twin; n *= 2; log(s, "stride", { p: s.turn, steps: n }); } return n; }
    const fame = (s, i) => (s.own[i] && s.players[s.own[i].o].fame ? 2 : 1);
    function veiled(s, t, to, amt) { if (!me(s).veil) return false; delete me(s).veil; log(s, "veiled", { p: s.turn, t, to, amt }); return true; }
    function gone(s, k) { ["one", "twin", "skip", "veil", "fame"].forEach((x) => delete s.players[k][x]); if (s.stared === k) delete s.stared; }
    function fallback(s) { const q = s.pend; if (q.k === "hand") return { k: "hand", no: 1 }; if (q.k === "door") return { k: "door", pick: 0 }; if (q.k === "tales") return q.ride ? { k: "tales", t: q.tiles.filter((i) => i !== me(s).pos).sort((a, b) => cost(s, a) - cost(s, b))[0] } : { k: "tales", prize: 1 }; if (q.k === "doll") return { k: "doll" }; if (q.k === "live") return { k: "live", ms: 0 }; if (q.k === "cam") return { k: "cam", v: 0 }; return null; }
    const cost = (s, i) => (s.own[i] && h.teamOf(s, s.own[i].o) !== h.teamOf(s, s.turn) ? h.fare(s, i, s.turn) : s.own[i] ? 0 : 1);
    function left(s) { const q = s.pend; if (!["hand", "door", "tales", "doll", "live", "cam"].includes(q.k)) return false; if (q.k === "cam") cam(s, q); return true; }
    return { on, LAND, ACT, wake, room, steps, fame, veiled, gone, fallback, left, draw, lose };
  }
  const X = { make, GHOSTS, LATE, ROOMS, scan };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).horror = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
