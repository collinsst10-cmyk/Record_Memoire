/**
 * MÉMOIRE CAPITAL — 규칙 엔진 · 방(초대 · 수락 · 명령) (Part 1, 2026-12-19)
 * ---------------------------------------------------------
 * 이 파일 하나가 「서버 판정」의 원본입니다.
 *  - 운영: apps-script/Code.gs 안에 이 파일이 그대로 복사되어 서버에서만 판정합니다.
 *    (복사는 `node scripts/sync-capital.mjs`, scripts/check.sh 가 두 곳이 같은지 확인)
 *  - 미리보기 · 서버 미지원: assets/js/capital-net.js 의 에뮬레이터가 같은 함수를 부릅니다.
 *  - 시험: scripts/test-capital.js (가짜 시계)
 * 상태(state)에는 덱 순서 · 두 사람 손패 · 난수 씨앗이 모두 있으므로 밖으로는 view() 결과만 내보냅니다.
 * 시간은 모두 호출하는 쪽이 넘기는 now(밀리초, 서버 시계) — 엔진 안에서 Date.now() 를 쓰지 않습니다.
 * 아직 정해지지 않은 규칙(미정 예외)은 아래 RULES 에만 두고 docs/CAPITAL_RULES.md 에 적었습니다.
 */
var CapitalCore = (function () {
  'use strict';

  /* ---------- 설정 (임시 · 미정 값은 여기서만 바꿈) ---------- */
  var RULES = {
    handStart: 5,             // 처음 나눠 주는 장수
    drawPerTurn: 2,           // 턴 시작에 뽑는 장수
    drawEmptyHand: 5,         // 손이 비었으면 뽑는 장수
    playsPerTurn: 3,          // 한 턴에 쓸 수 있는 장수 (0~3)
    handLimit: 8,             // 턴 끝 손패 한도 — 넘으면 골라서 버림
    setsToWin: 3,             // 다른 색 완성 세트 수
    defenseMs: 10000,         // 대인 공격 · 재방어 창 (서버 시계, 「받기」를 누르면 바로 끝 · 5 → 10초 사용자 2026-12-23)
    // 방어 프로토콜 (Part 1.5): ATTACK → PREPARING(받는 기기가 방어 화면 준비 → ACK) → DEFENDING(10초) → 유예 → RESOLVED
    ackMaxMs: 2000,           // ACK 를 기다리는 최대 시간 — 넘으면 서버가 그 시각에 강제로 시작
    graceMs: 300,             // 통신 지연 유예 (서버 수신 시각 기준, 이 동안 결과 공개 보류) — 상한 500
    viewLog: 20,              // 화면에 보내는 최근 이벤트 수 (전체 기록은 logKeep)
    // 연출 이벤트: playAt = serverTime + lead (두 기기 동시 시작), duration(ms)
    fx: { lead: 250, firstReveal: 1400, draw: 450, reshuffle: 700, bank: 450, prop: 450, action: 600, build: 600, attack: 700,
          defenseOpen: 0, defenseStart: 0, defenseResult: 900, cancelled: 700, payAsk: 0, pay: 800, steal: 800, swap: 900,
          buyout: 1000, arrange: 350, end: 300, turn: 400, win: 2400, resign: 600, emote: 0,
          auction: 900, bid: 0, auctionResult: 1200, auctionNone: 700, guard: 600, insured: 1000, demolish: 1000, sell: 700, toHand: 600 },
    emotes: 8,                // 감정 표현 가짓수(말은 화면 capital-juice.js) · 보내는 간격
    emoteGapMs: 1500,
    firstValues: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    firstShown: 5,            // 선공 카드 중 뒷면으로 보여 줄 장수 (서로 다른 금액)
    houseBonus: 3,
    hotelBonus: 4,            // 호텔은 주택 없이 완성 세트에 바로 · 둘 다 있으면 +3 +4 = +7 (사용자 2026-12-20 「호텔 1번」)
    maxDoubles: 2,            // 임대료 2배 겹쳐 쓰기 최대 장수
    // ---- 미정 예외 (임시 적용) ----
    bankFirst: true,          // 지불: 은행 카드를 모두 내야 필드 자산을 낼 수 있음 (사용자 「은행 우선 임시」)
    rainbowPayable: false,    // 전색 와일드는 지불 자산이 아님 (가치 0)
    rainbowAloneCompletes: false, // 전색 와일드만 모인 묶음은 세트로 치지 않음 (임시)
    brokenSetBuildings: 'bank',   // 세트가 깨지면 그 위 건물은 주인의 은행으로 (임시)
    receivedBuildings: 'bank',    // 지불 · 인수로 받은 건물: 지불로 받으면 받는 사람 은행 (인수는 세트째)
    counterCountsAsPlay: false,   // 재방어(내 턴에 쓰는 거래거부)는 3장에 세지 않음 (임시)
    payTimeoutMs: 60000,      // 지불 고르기 시간 제한 — 넘기면 은행 큰 카드부터 자동으로 냄 (사용자 「시간제한」 2026-12-19 v6.1)
    turnMs: 60000,            // 차례 시간 제한(서버 시계) — 넘기면 차례가 저절로 끝남, 한도 초과분은 금액 낮은 카드부터 버림 (0 = 없음)
    resumeMinMs: 15000,       // 공격 · 지불로 멈췄던 차례 시계가 다시 갈 때 적어도 남겨 주는 시간
    winCheckBoth: true,       // 맞교환으로 상대가 3세트가 되면 상대도 이김 (공격자 먼저 확인)
    logKeep: 80,              // 상태에 남기는 연출 이벤트 수
    // ---- 새 액션 3종 (사용자 2026-12-20 「경매 · 보험 · 시타델처럼 부동산을 부수는 카드」) ----
    auctionMs: 15000,         // 경매 입찰 시간(서버 시계) — 안 걸면 $0
    auctionTie: 'auctioneer', // 같은 금액이면 경매를 연 사람이 가져감
    guardMax: 1,              // 깔아 둘 수 있는 보험 장수
    insured: { rent:1, debt:1, bday:1, steal:1, swap:1, buyout:1, demolish:1 },
    staleMs: 10000,           // 이보다 오래된 명령(오프라인 뒤 도착)은 실행하지 않음
    // ---- 장기전 도시 7종 제한 (사용자 2026-12-21 「7종으로 제한하자」 · 넘치는 카드는 「1번」 손패로) ----
    // 장기전 단계 [성장기, 호황기, 과열기] — 시작 조건은 advance()(둘이 합친 세트 수). 규칙은 두 사람에게 똑같이:
    // 뒤처진 사람에게 이점을 주지 않고(사용자 2026-12-22 「어드밴티지를 주면 안 된다」), 단계가 오를수록 판이 크게 움직여 언제든 뒤집힐 수 있게.
    stagePlays: [3, 3, 4],              // 한 턴에 쓸 수 있는 장수
    bankOver: 10, bankPct: [0, 30, 40], // 차례를 시작할 때 bankOver 를 넘는 돈에서 중앙은행이 떼는 비율(%, 올림) — 인프라를 완성했으면 안 냄
    levy: [0, 1, 2],                    // 채권 회수 · 생일을 낼 때 더 내는 돈 — 받는 사람은 원래 금액만, 늘어난 만큼은 중앙은행(현금에서만)
    cityMax: 7,               // 장기전만: 한 사람 판에 놓이는 도시 묶음 수(같은 색 둘째 묶음도 한 칸 — 지금은 완성한 도시를 한 묶음 더 못 놓음) — 손에서 놓을 때는 막고, 받은 카드는 판 대신 손패로
  };

  /* ---------- 카드 (기본 113장 · 장기 148장 · 인프라를 한 장 더하기 전에 시작한 판 112 · 147장 · 이전 장기 156장) ---------- */
  // 도시 = 색 A~J: 가치 · 보유 장수별 임대료(마지막 칸 = 완성, 그 장수만큼 발행)
  var COLORS = {
    K: {"name":"런던","value":4,"rent":[2,4,7]},
    L: {"name":"베네치아","value":2,"rent":[1,3,5]},
    M: {"name":"시드니","value":3,"rent":[1,3,6]},
    N: {"name":"두바이","value":4,"rent":[3,5,8]},
    A: { name: '빈', value: 1, rent: [1, 2] },
    B: { name: '루체른', value: 1, rent: [1, 2, 3] },
    C: { name: '바르셀로나', value: 2, rent: [1, 2, 4] },
    D: { name: '로마', value: 2, rent: [1, 3, 5] },
    E: { name: '도쿄', value: 3, rent: [2, 3, 6] },
    F: { name: '파리', value: 3, rent: [2, 4, 6] },
    G: { name: '서울', value: 4, rent: [2, 4, 7] },
    H: { name: '뉴욕', value: 4, rent: [3, 8] },
    I: { name: '공항', value: 2, rent: [1, 2, 3, 4], noBuild: true },
    J: { name: '인프라', value: 2, rent: [1, 2], noBuild: true },
  };
  var COLOR_KEYS = 'ABCDEFGHIJ'.split('');
  var MODES = {
    classic: { size:113, setsToWin:3, handStart:5, handLimit:8, colors:COLOR_KEYS },
    long: { size:148, setsToWin:5, handStart:5, handLimit:9, colors:COLOR_KEYS.concat(['K','N']) },
    legacyLong: { size:156, setsToWin:5, handStart:7, handLimit:9, colors:COLOR_KEYS.concat(['K','L','M','N']) }
  };
  MODES.long66 = Object.assign({}, MODES.long, {setsToWin:4});
  function modeOf(st) {
    if (st.mode !== 'long') return MODES.classic;
    var game=st.game || st;
    if(game.economy && !game.economy.draft) return MODES.long66;
    return st.economy || (!st.phase && !st.game) || (st.game && st.game.economy) ? MODES.long : MODES.legacyLong;
  }
  // 덱 장수 — infra3 표시(인프라 3장)가 없는 판은 인프라를 한 장 더하기 전에 시작한 판
  function sizeOf(st) { var m = modeOf(st); return m.size - (st.infra3 || m === MODES.legacyLong ? 0 : 1); }
  var WILDS = [['GH', 4, 1], ['AB', 1, 1], ['CD', 2, 2], ['GI', 4, 1], ['BI', 4, 1], ['IJ', 2, 1], ['EF', 3, 2], ['*', 0, 2]];
  var RENTS = [['GH', 1, 2], ['AB', 1, 2], ['CD', 1, 2], ['IJ', 1, 2], ['EF', 1, 2], ['*', 3, 3]];
  var CASH = [[1, 6], [2, 5], [3, 3], [4, 3], [5, 2], [10, 1]];
  // 액션: 종류 · 이름 · 장수 · 은행 가치
  var ACTIONS = [
    ['buyout', '매수', 2, 5],       // 완성 세트(건물 포함) 인수
    ['steal', '강탈', 3, 3],        // 미완성 세트의 1장 강탈
    ['swap', '맞교환', 3, 3],       // 미완성 세트끼리 1장 맞교환
    ['no', '거래거부', 3, 4],       // 방어 · 재방어
    ['debt', '$5 청구', 3, 3],
    ['bday', '$2 청구', 3, 2],
    ['draw2', '추가 2장 뽑기', 10, 1],
    ['double', '임대료 2배', 2, 1],
    ['house', '주택', 3, 3],
    ['hotel', '호텔', 2, 4],        // 106장 기준 임시값
    // ['auction', '경매', 2, 2],   // 사용자 2026-12-20 「경매는 어렵다 · 다음에 넣자」 → 덱에서 뺌(규칙 코드는 그대로 둠)
    ['guard', '보험', 2, 3],        // 내 앞에 깔아 두면 다음 내 턴 전까지 첫 직접 공격을 자동 방어
    ['demolish', '파괴', 2, 3],     // 상대 미완성 세트의 부동산 한 장 또는 건물 하나를 부숨(버린 덱으로)
  ];
  var ATTACKS = { rent: 1, debt: 1, bday: 1, steal: 1, swap: 1, buyout: 1, demolish: 1 };

  var CARDS = (function () {
    var out = [];
    var add = function (c) { c.id = out.length; out.push(c); };
    COLOR_KEYS.forEach(function (k) {
      for (var i = 0; i < COLORS[k].rent.length; i++) add({ kind: 'prop', color: k, value: COLORS[k].value, name: COLORS[k].name });
    });
    WILDS.forEach(function (w) {
      for (var i = 0; i < w[2]; i++) add({ kind: 'wild', colors: w[0], value: w[1], name: w[0] === '*' ? '전색 와일드' : '와일드 ' + w[0] });
    });
    RENTS.forEach(function (r) {
      for (var i = 0; i < r[2]; i++) add({ kind: 'rent', colors: r[0], value: r[1], name: r[0] === '*' ? '전색 렌트' : '렌트 ' + r[0] });
    });
    CASH.forEach(function (c) {
      for (var i = 0; i < c[1]; i++) add({ kind: 'cash', value: c[0], name: '$' + c[0] });
    });
    ACTIONS.forEach(function (a) {
      for (var i = 0; i < a[2]; i++) add({ kind: 'action', act: a[0], value: a[3], name: a[1], amount: a[0] === 'debt' ? 5 : a[0] === 'bday' ? 2 : 0 });
    });
    // 기존 110장 ID 유지. 기본형은 앞 112장, 이전 장기전은 앞 156장.
    function copies(test,n) {
      var src = out.filter(test)[0];
      for(var j=0;j<n;j++) add(Object.assign({},src));
    }
    function actionCopies(act,n) { copies(function(c){return c.act===act;},n); }
    actionCopies('guard',2);
    MODES.legacyLong.colors.slice(10).forEach(function(k){
      COLORS[k].rent.forEach(function(){add({kind:'prop', color:k, value:COLORS[k].value, name:COLORS[k].name});});
    });
    ['KL','MN','KF','*'].forEach(function(k,i){add({kind:'wild',colors:k,value:[3,4,4,0][i],name:k==='*'?'전색 와일드':'와일드 '+k});});
    ['KL','MN','*'].forEach(function(k){
      for(var i=0;i<2;i++) add({kind:'rent',colors:k,value:k==='*'?3:1,name:k==='*'?'전색 렌트':'렌트 '+k});
    });
    [1,1,2,2,3,3,4,5,5,10].forEach(function(v){add({kind:'cash',value:v,name:'$'+v});});
    var extras={no:1,guard:2,demolish:1,draw2:4,house:1,hotel:1,double:1,swap:1};
    Object.keys(extras).forEach(function(k){actionCopies(k,extras[k]);});
    // Preserve IDs 0–155 for existing games and their logs.
    MODES.long.colors.forEach(function(k, tile) {
      add({kind:'prop', color:k, value:COLORS[k].value, name:COLORS[k].name, tile:tile});
    });
    add({kind:'wild', colors:'KN', value:4, name:'와일드 KN'});
    for(var j=0;j<2;j++) add({kind:'rent', colors:'KN', value:1, name:'렌트 KN'});
    actionCopies('steal',3);
    actionCopies('swap',1);
    actionCopies('buyout',1);
    // 인프라 한 장 더(사용자 2026-12-24 「2장이면 완성되는데 출현빈도를 조금만 높이자」): 덱에 기본형 3장 · 장기전 4장, 세트는 그대로 2장. 맨 끝에 붙여 이전 판의 카드 번호를 지킴
    add({kind:'prop', color:'J', value:COLORS.J.value, name:COLORS.J.name, extra:true});
    return out;
  })();
  var card = function (id) { return CARDS[id]; };
  var wildFits = function (c, color) { return c.colors === '*' || c.colors.indexOf(color) >= 0; };
  var setSize = function (color) { return COLORS[color].rent.length; };

  /* ---------- 오류 ---------- */
  function fail(code, msg) { var e = new Error(msg); e.code = code; throw e; }

  /* ---------- 난수 (씨앗은 상태 안에만) ---------- */
  function rnd(st) {
    st.rng = (st.rng + 0x6D2B79F5) >>> 0;
    var t = st.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(st, xs) {
    for (var i = xs.length - 1; i > 0; i--) {
      var j = Math.floor(rnd(st) * (i + 1)), t = xs[i];
      xs[i] = xs[j]; xs[j] = t;
    }
    return xs;
  }

  /* ---------- 연출 이벤트 (화면 연출과 분리: 상태 변화와 함께 쌓이고, view 에서 사람마다 가려서 나감) ---------- */
  function emit(st, now, type, data, priv) {
    var e = { seq: ++st.seq, t: now, type: type };
    for (var k in data) e[k] = data[k];
    if (priv) e.priv = priv;          // { seat, ...내용 } — 그 사람에게만
    st.log.push(e);
    if (st.log.length > RULES.logKeep) st.log.splice(0, st.log.length - RULES.logKeep);
  }
  function bump(st) { st.ver++; }

  /* ---------- 새 경기 ---------- */
  function create(players, seed, now, id, mode) {
    var st = {
      birthdayDraw:true, infra3:true, v: 1, mode: mode === "long" ? "long" : "classic", id: id || ('g' + now.toString(36)), phase: 'first', ver: 1, pv: [0, 0], seq: 0, rng: seed >>> 0, gid: 0, startedAt: now,
      players: players.map(function (p) { return { email: p.email, name: p.name || p.email }; }),
      first: null, deck: [], discard: [], hands: [[], []], bank: [[], []], field: [[], []], guard: [[], []],
      turn: null, pending: null, winner: null, log: [],
    };
    var vals = shuffle(st, RULES.firstValues.slice()).slice(0, RULES.firstShown);
    st.first = { values: vals, picks: [null, null], firstSeat: null };
    if (st.mode === 'long') {
      st.economy = {draft:true, stage:0, cash:[0,0], exempt:[false,false], collected:0, issued:0,
        recycled:false, remaining:null, history:[], reason:null};
      st.vault = [];
      st.deck = shuffle(st, longDeck());
    } else st.deck = shuffle(st, CARDS.filter(function (c) { return c.id < 112 || c.extra; }).map(function (c) { return c.id; }));
    emit(st, now, 'firstOpen', { shown: RULES.firstShown });
    return st;
  }

  /* ---------- 뽑기 · 버린 덱 재셔플 ---------- */
  var LONG_RENT = {
    A:[1,2,4], B:[1,2,3,5], C:[1,2,4,6], D:[1,3,5,7], E:[2,3,6,8], F:[2,4,6,8],
    G:[2,4,7,9], H:[3,6,8], I:[1,2,3,4,8], J:[1,2,4], K:[2,4,7,10], N:[3,5,8,11]
  };
  var SHORT_RENT = {};
  Object.keys(LONG_RENT).forEach(function(k){
    var row=LONG_RENT[k];
    SHORT_RENT[k]=row.slice(0,-2).concat(row.slice(-1));
  });
  function rents(st, color) {
    if(st && st.economy && st.economy.draft) return SHORT_RENT[color];
    return st && st.economy ? LONG_RENT[color] : COLORS[color].rent; }
  function longDeck() {
    var cash = {1:4,2:5,3:5,4:4,5:4,10:2}, rainbowRent = 3, limits={guard:3,draw2:12};
    return CARDS.filter(function(c) {
      if (c.kind === 'cash') return cash[c.value]-- > 0;
      if (c.kind === 'action') return c.act !== 'demolish' && (!(c.act in limits) || limits[c.act]-- > 0);
      if (c.kind === 'prop') return !!LONG_RENT[c.color];
      if (c.colors === '*') return c.kind === 'wild' || rainbowRent-- > 0;
      return ['KL','MN','KF'].indexOf(c.colors) < 0;
    }).map(function(c){return c.id;});
  }

  // Digital deposits remain in custody, separate from the spendable balance.
  function balance(st, seat) { return st.economy ? st.economy.cash[seat] : sum(st.bank[seat]); }
  function change(st, seat, delta, reason) {
    if (!delta) return;
    var e = st.economy;
    e.cash[seat] += delta;
    e.history.push({seat:seat, delta:delta, reason:reason, turn:st.turn.n});
    if (e.history.length > 20) e.history.shift();
  }
  function deposit(st, seat, id) {
    if (!st.economy) { st.bank[seat].push(id); return; }
    st.vault.push(id);
    change(st, seat, card(id).value, 'deposit');
  }
  function moveCash(st, from, amount, reason) {
    var paid = Math.min(balance(st,from), amount);
    change(st,from,-paid,reason);
    change(st,1-from,paid,reason);
    return paid;
  }
  function fee(cash, stage, entry, infra) {
    var excess = Math.max(0,cash-10);
    if (!stage) return 0;
    if (entry) return Math.ceil(excess*(stage===1?20:30)/100);
    return Math.max(0,Math.min(stage===1?3:5,Math.ceil(excess*(stage===1?10:15)/100))-(infra?1:0));
  }
  // 지금 단계에서 돈을 낼 때 중앙은행이 더 떼는 금액 — 화면(view)에서도 그대로 씀
  function levy(st) { return stageRule(st, 'levy') || 0; }
  // 차례 시작에 중앙은행이 떼는 돈
  function tax(st, seat) {
    var pct = stageRule(st, 'bankPct');
    if (!pct || (st.sets ? st.sets[seat] : fullColors(st, seat)).indexOf('J') >= 0) return 0;
    return Math.ceil(Math.max(0, st.economy.cash[seat] - RULES.bankOver) * pct / 100);
  }
  // 새 장기전(draft)의 지금 단계 규칙 하나 — 다른 모드 · 파이널 라운드에서는 null
  function stageRule(st, key) {
    var e = st.economy;
    return e && e.draft && e.remaining === null ? RULES[key][e.stage] : null;
  }
  function collect(st, seat, entry) {
    var e = st.economy, amount = e.draft ? tax(st,seat) : fee(e.cash[seat],e.stage,entry,fullColors(st,seat).indexOf('J')>=0);
    change(st,seat,-amount,entry?'stage':'fee');
    e.collected += amount;
    return amount;
  }
  function upkeep(st, seat, now) {
    var e = st.economy, airport = 0;
    if (e.exempt[seat] && !e.draft) e.exempt[seat]=false;
    else {
      var cost=collect(st,seat,false);
      if (cost) emit(st,now,'fee',{seat:seat,amount:cost});
    }
    if (e.cash[seat] && fullColors(st,1-seat).indexOf('I')>=0) {
      airport=1;
      moveCash(st,seat,1,'airport');
      emit(st,now,'airport',{seat:seat,amount:1});
    }
    return {cost:cost || 0, airport:airport};
  }
  function advance(st, now) {
    var e=st.economy, a=fullColors(st,0).length, b=fullColors(st,1).length;
    var stage=e.draft ? (a+b>=6 || Math.max(a,b)>=4 ? 2 : a+b>=3 ? 1 : 0) : a+b>=4 || Math.max(a,b)>=3 ? 2 : a+b>=2 ? 1 : 0;
    if (stage<=e.stage) return;
    e.stage=stage;
    if (e.draft) { emit(st,now,'stage',{stage:stage}); return; }   // 돈은 다음 차례부터 tax 로만
    e.exempt=[true,true];
    var amounts=[collect(st,0,true),collect(st,1,true)];
    emit(st,now,'stage',{stage:stage,amounts:amounts});
    return amounts;
  }
  // Largest attainable reissue within the limit. Each physical bill is used once.
  function reopen(st) {
    var e=st.economy, limit=Math.floor(e.collected*3/10), choices=[[]];
    e.recycled=true;
    st.vault.forEach(function(id){
      var c=card(id);
      if(c.kind!=='cash') return;
      for(var t=limit;t>=c.value;t--) {
        if(!choices[t] && choices[t-c.value]) choices[t]=choices[t-c.value].concat(id);
      }
    });
    e.issued=choices.length-1;
    choices[e.issued].forEach(function(id){
      st.vault.splice(st.vault.indexOf(id),1);
      st.discard.push(id);
    });
  }
  function refill(st,now) {
    if(st.deck.length) return true;
    var e=st.economy;
    if(e && e.remaining!==null) return false;
    if(e && !e.recycled) reopen(st);
    else if(e) return false;
    if(!st.discard.length) return false;
    st.deck=shuffle(st,st.discard.splice(0));
    emit(st,now,'reshuffle',{n:st.deck.length,issued:e?e.issued:0});
    return true;
  }
  function draw(st, seat, n, now, offer) {
    var got=[];
    for(var i=0;i<n;i++){
      if(!refill(st,now)) break;
      got.push(st.deck.pop());
    }
    if(offer && got.length===3) {
      st.pending={kind:'draft',by:seat,cards:got,deadline:now+15000+(st.turn.reserve?st.turn.reserve.duration:0)};
      st.turn.deadline=0;
    } else st.hands[seat]=st.hands[seat].concat(got);
    if(got.length && !(offer && got.length===3)) emit(st,now,'draw',{seat:seat,n:got.length},{seat:seat,cards:got});
    if(st.economy && st.economy.remaining===null && !refill(st,now)){
      st.economy.remaining=2;
      emit(st,now,'finalRound',{seat:seat});
    }
    return got;
  }
  function score(st,seat) {
    var buildings=0, props=0;
    st.field[seat].forEach(function(g){
      buildings+=Number(g.house!=null)+Number(g.hotel!=null);
      props+=g.cards.length;
    });
    return [fullColors(st,seat).length,balance(st,seat),buildings,props];
  }
  function settle(st,now) {
    var a=score(st,0), b=score(st,1), reason='draw';
    for(var i=0;i<a.length;i++) if(a[i]!==b[i]){
      reason=['sets','cash','buildings','props'][i];
      st.winner=a[i]>b[i]?0:1;
      break;
    }
    st.phase='over';
    st.economy.reason=reason;
    emit(st,now,st.winner==null?'drawGame':'win',{seat:st.winner,reason:reason,colors:st.winner==null?[]:fullColors(st,st.winner)});
  }
  function passTurn(st,seat,now) {
    var e=st.economy;
    var entry;
    if(claimWin(st,1-seat,now)) return;
    if(e && e.remaining===null) entry=advance(st,now);
    else if(e && st.turn.final && --e.remaining===0) return settle(st,now);
    startTurn(st,1-seat,now,entry);
  }
  function startTurn(st, seat, now, entry) {
    if (st.mode && guards(st)[seat].length) {
      var expired = guards(st)[seat].shift(); st.discard.push(expired);
      emit(st,now,"guardExpired",{seat:seat,card:expired});
    }
    st.turn = { seat: seat, plays: 0, n: (st.turn ? st.turn.n : 0) + 1, deadline: RULES.turnMs ? now + RULES.turnMs : 0 };
    if (stageRule(st, 'stagePlays')) st.turn.max = stageRule(st, 'stagePlays');
    emit(st, now, 'turn', { seat: seat, n: st.turn.n });
    merge(st, 0); merge(st, 1);
    if (st.economy) {
      if (st.economy.remaining!==null) { st.turn.final=true; return; }
      var cash=st.economy.cash.slice(), fees=upkeep(st,seat,now);
      var amounts=entry || [0,0];
      if(!entry) amounts[seat]=fees.cost;
      if(st.economy.draft && (amounts[0] || amounts[1])) {
        var duration=entry ? 2500 : 1500;
        if(entry) cash=[cash[0]+entry[0],cash[1]+entry[1]];
        st.turn.reserve={until:now+duration,duration:duration,before:cash,amounts:amounts,airport:fees.airport};
        if(st.turn.deadline) st.turn.deadline+=duration;
      }
    }
    draw(st, seat, st.hands[seat].length ? (st.economy?3:RULES.drawPerTurn) : RULES.drawEmptyHand, now, !!(st.economy && st.economy.draft));
  }

  /* ---------- 필드 ---------- */
  function groupRent(g) {
    var r = g.shortSet ? SHORT_RENT[g.color] : g.long2 ? LONG_RENT[g.color] : COLORS[g.color].rent, n = Math.min(g.cards.length, r.length);
    if (!n) return 0;
    var base = r[n - 1];
    if (g.house != null) base += RULES.houseBonus;
    if (g.hotel != null) base += RULES.hotelBonus;
    return base;
  }
  function complete(g) {
    if (g.cards.length < (g.shortSet ? SHORT_RENT[g.color].length : g.long2 ? LONG_RENT[g.color].length : setSize(g.color))) return false;
    // 장기전도 와일드만 모인 묶음이 완성(사용자 2026-12-21 「서울은 2로」 — 전 v6.6 「일반 부동산 없는 묶음은 완성 불가」). 전색 와일드만은 아래 규칙대로 미완성.
    if (!RULES.rainbowAloneCompletes && g.cards.every(function (id) { return card(id).kind === 'wild' && card(id).colors === '*'; })) return false;
    return true;
  }
  function findGroup(st, seat, gid) {
    var gs = st.field[seat];
    for (var i = 0; i < gs.length; i++) if (gs[i].id === gid) return gs[i];
    return null;
  }
  function groupOf(st, seat, cardId) {
    var gs = st.field[seat];
    for (var i = 0; i < gs.length; i++) if (gs[i].cards.indexOf(cardId) >= 0) return gs[i];
    return null;
  }
  // 색 묶음에 카드 놓기: gid 를 주면 그 묶음(이미 찬 묶음이면 무시 — 같은 색 넘침은 늘 새 묶음), 아니면 같은 색의 미완성 묶음 → 없으면 새 묶음
  function place(st, seat, cardId, color, gid) {
    var g = joinable(st, seat, color, card(cardId), gid);
    if (!g) { g = { id: 'g' + (++st.gid), color: color, cards: [], house: null, hotel: null }; st.field[seat].push(g); }
    if (st.economy) g.long2=true;
    if(st.economy && st.economy.draft) g.shortSet=true;
    g.cards.push(cardId);
    return g;
  }
  // 고른 묶음의 색이 다르면 판을 건드리기 전에 거절
  function wrongPile(st, seat, gid, color) {
    var g = gid ? findGroup(st, seat, gid) : null;
    if (g && g.color !== color) fail('bad_move', '다른 색 묶음에는 놓을 수 없어요.');
  }
  // 세트가 깨지거나 비면 정리: 건물은 주인 은행으로(RULES), 빈 묶음은 지움
  function tidy(st, seat, now) {
    st.field[seat] = st.field[seat].filter(function (g) {
      var moved = [];
      var ok = complete(g) && !COLORS[g.color].noBuild;
      if (g.hotel != null && !ok) { moved.push(g.hotel); g.hotel = null; }   // 호텔은 주택 없이도 섬 (사용자 2026-12-20 「호텔 1번」)
      if (g.house != null && !ok) { moved.push(g.house); g.house = null; }
      if (moved.length) {
        if (RULES.brokenSetBuildings === 'bank') moved.forEach(function(id){deposit(st,seat,id);});
        else st.discard = st.discard.concat(moved);
        emit(st, now, 'buildingsMoved', { seat: seat, cards: moved, to: RULES.brokenSetBuildings });
      }
      return g.cards.length > 0;
    });
    merge(st, seat);
  }
  // 세트가 깨져 같은 색 미완성 묶음이 둘이 되면 하나로 — 가진 카드로 세트가 되는데도 갈라져 있지 않게(일반 부동산은 손으로 못 옮김)
  function merge(st, seat) {
    var wild = function (id) { return card(id).kind === 'wild' && card(id).colors === '*'; };
    Object.keys(COLORS).forEach(function (k) {
      for (;;) {
        var gs = st.field[seat].filter(function (g) { return g.color === k && !complete(g); });
        if (gs.length < 2) return;
        var a = gs[0], b = gs[1], size = rents(st, k).length, all = a.cards.concat(b.cards);
        if (all.length > size && all.every(wild)) return;   // 전색 와일드만으로는 세트가 안 됨
        all.sort(function (x, y) { return wild(x) - wild(y); });
        a.cards = all.slice(0, size); b.cards = all.slice(size);
        if (!b.cards.length) st.field[seat].splice(st.field[seat].indexOf(b), 1);
      }
    });
  }
  function fullColors(st, seat) {
    var set = {};
    st.field[seat].forEach(function (g) { if (complete(g)) set[g.color] = 1; });
    return Object.keys(set);
  }
  /* 장기전 마지막 턴(사용자 2026-12-22 「시타델처럼 5개 다 지으면 상대 턴도 기다려주자」):
   * 목표 세트를 채워도 바로 끝나지 않고, 상대의 턴이 끝나 내 차례가 돌아왔을 때도 지키고 있으면 승리(passTurn 의 claimWin).
   * 그때 둘 다 채웠으면 settle 의 순서(세트 → 현금 → 건물 → 부동산 장수). 그 사이 세트가 깨지면 경기는 이어짐. economy.last = 먼저 채운 자리 */
  function reached(st, seat) { return fullColors(st, seat).length >= modeOf(st).setsToWin; }
  function lastTurn(st, now) {
    var e = st.economy;
    if (e.last != null && !reached(st, e.last)) e.last = null;
    if (e.last != null) return;
    var who = [st.turn.seat, 1 - st.turn.seat].filter(function (s) { return reached(st, s); })[0];
    if (who == null) return;
    e.last = who;
    emit(st, now, 'lastTurn', { seat: who });
  }
  function claimWin(st, next, now) {
    if (!st.economy || !st.economy.draft || !reached(st, next)) return false;
    if (reached(st, 1 - next)) { settle(st, now); return true; }
    st.phase = 'over'; st.winner = next; st.pending = null;
    emit(st, now, 'win', { seat: next, colors: fullColors(st, next) });
    return true;
  }
  function checkWin(st, order, now) {
    if (st.economy && st.economy.draft) { lastTurn(st, now); return false; }
    for (var i = 0; i < order.length; i++) {
      if (fullColors(st, order[i]).length >= modeOf(st).setsToWin) {
        st.phase = 'over'; st.winner = order[i]; st.pending = null;
        emit(st, now, 'win', { seat: order[i], colors: fullColors(st, order[i]) });
        return true;
      }
    }
    return false;
  }

  /* ---------- 장기전 판 7칸 제한 · 파괴 (사용자 2026-12-21, 묶음 수로 셈 2026-12-22) ----------
   * 내 손에서 새 색을 놓을 때만 막고, 강탈 · 맞교환 · 매수 · 지불로 받은 8종째 카드는 판 대신 받는 사람 손패로.
   * 파괴(raze) = 행동 1번으로 내 미완성 도시 하나를 통째로 버린 덱에(돈은 안 받음 — 사용자 2026-12-22 「은행에 넣는 건 오히려 좋다, 그냥 파괴」). 완성 세트는 파괴 불가. */
  function cityCap(st) { return st.mode === 'long' ? RULES.cityMax : 0; }
  function cityTypes(st, seat) {
    var set = {};
    st.field[seat].forEach(function (g) { if (g.cards.length) set[g.color] = 1; });
    return Object.keys(set);
  }
  // 빈 칸: 사용자 2026-12-22 「7개만 깔 수 있는데 8개 깔린 건 뭐야」 — 색 종류가 아니라 판에 놓인 묶음 수로 셈
  function slotFree(st, seat) {
    var cap = cityCap(st);
    return !cap || st.field[seat].filter(function (g) { return g.cards.length; }).length < cap;
  }
  // 이 색 카드(c)가 들어갈 수 있는 기존 묶음 — place() 도 같은 기준을 씀
  function joinable(st, seat, color, c, gid) {
    var open = st.field[seat].filter(function (x) { return x.color === color && (x.cards.length < rents(st,color).length || (st.economy && !(x.complete != null ? x.complete : complete(x)) && c && c.kind==='prop')); });
    return open.filter(function (x) { return x.id === gid; })[0] || open[0];
  }
  // 이미 완성한 도시(색)는 한 묶음 더 못 놓음 — 겹친 세트는 승리에 안 세므로 헷갈리기만 함(사용자 2026-12-24 「중복되는건 애초에 게임판에 못 놓게」)
  function doneCity(st, seat, color) {
    return st.field[seat].some(function (x) { return x.color === color && (x.complete != null ? x.complete : complete(x)); });
  }
  function roomFor(st, seat, color, c) {
    return !doneCity(st, seat, color) && (slotFree(st, seat) || !!joinable(st, seat, color, c));
  }
  function noRoom(st, seat, color, verb) {
    if (doneCity(st, seat, color)) fail('city_done', '이미 완성한 도시예요. 같은 도시는 한 묶음만 놓을 수 있어요.');
    fail('city_max', '판에는 ' + RULES.cityMax + '칸까지예요. 미완성 도시를 파괴하면 ' + verb + ' 수 있어요.');
  }
  function toHand(st, seat, id, color, now) {
    st.hands[seat].push(id);
    emit(st, now, 'toHand', { seat: seat, card: id, color: color, done: doneCity(st, seat, color) });
  }
  // 손의 부동산 · 와일드를 놓을 수 있는 색(7칸 안 · 아직 완성 안 한 도시)이 하나라도 있는지
  function placeable(st, seat, c) {
    var ks = c.kind === 'prop' ? [c.color] : c.colors === '*' ? modeOf(st).colors : c.colors.split('');
    return ks.some(function (k) { return modeOf(st).colors.indexOf(k) >= 0 && roomFor(st, seat, k, c); });
  }
  // 받은 카드 놓기: 자리가 있으면 판, 8종째거나 이미 완성한 도시면 손패로
  function receive(st, seat, id, color, now) {
    if (roomFor(st, seat, color, card(id))) return place(st, seat, id, color);
    toHand(st, seat, id, color, now);
    return null;
  }
  function raze(st, seat, cmd, now) {
    if (!cityCap(st)) fail('bad_move', '파괴는 장기전에서만 할 수 있어요.');
    var g = findGroup(st, seat, cmd.group);
    if (!g || !g.cards.length) fail('bad_move', '파괴할 내 도시를 골라 주세요.');
    if (complete(g)) fail('bad_move', '완성 세트는 파괴할 수 없어요.');
    usePlays(st, 1);
    var ids = g.cards.slice();
    st.field[seat].splice(st.field[seat].indexOf(g), 1);
    st.discard = st.discard.concat(ids);
    if (g.house != null) st.discard.push(g.house);
    if (g.hotel != null) st.discard.push(g.hotel);
    emit(st, now, 'raze', { seat: seat, group: g.id, color: g.color, cards: ids });
  }

  /* ---------- 첫 차례 보호 (사용자 2026-12-24 「첫판의 선공이 후공에게 주어진 부동산 바로 뺏는 상황은 막아줘」) ----------
   * 선공의 첫 차례(turn.n 1)에는 후공 앞의 부동산을 강탈 · 맞교환 · 철거할 수 없고, 임대료 · 청구를 못 내도 부동산으로 물지 않음 */
  function firstShield(st, seat) { return !!(st.turn && st.turn.n === 1 && st.turn.seat !== seat); }

  /* ---------- 지불 자산 ---------- */
  // 은행 카드 · 필드 카드(전색 와일드 제외) · 건물
  function assets(st, seat) {
    var bank = st.bank[seat].slice(), field = [];
    if (firstShield(st, seat)) return { bank: bank, field: field };
    st.field[seat].forEach(function (g) {
      g.cards.forEach(function (id) {
        var c = card(id);
        if (c.kind === 'wild' && c.colors === '*' && !RULES.rainbowPayable) return;
        field.push(id);
      });
      if (g.house != null) field.push(g.house);
      if (g.hotel != null) field.push(g.hotel);
    });
    return { bank: bank, field: field };
  }
  function sum(ids) { return ids.reduce(function (s, id) { return s + card(id).value; }, 0); }
  function checkPayment(st, seat, amount, ids) {
    if (!Array.isArray(ids)) fail('bad_move', '낼 카드를 골라 주세요.');
    var a = assets(st, seat), all = a.bank.concat(a.field), seen = {};
    ids.forEach(function (id) {
      if (seen[id]) fail('bad_move', '같은 카드를 두 번 골랐어요.');
      seen[id] = 1;
      if (all.indexOf(id) < 0) fail('bad_move', '낼 수 없는 카드가 있어요.');
    });
    var usesField = ids.some(function (id) { return a.field.indexOf(id) >= 0; });
    if (RULES.bankFirst && usesField && a.bank.some(function (id) { return !seen[id]; })) fail('bank_first', '은행 카드를 먼저 모두 내야 필드 자산을 낼 수 있어요.');
    var total = sum(ids), everything = all.length === ids.length;
    if (total < amount && !everything) fail('short', '금액이 모자라요. 잔돈은 없어요(' + total + 'M / ' + amount + 'M).');
    return total;
  }
  // 받는 쪽으로 옮기기: 은행 카드 → 은행, 필드 카드 → 같은 색 묶음, 건물 → 받는 사람 은행
  function transfer(st, from, to, ids, now) {
    var a = assets(st, from);
    ids.forEach(function (id) {
      var bi = st.bank[from].indexOf(id);
      if (bi >= 0) { st.bank[from].splice(bi, 1); deposit(st,to,id); return; }
      var gs = st.field[from];
      for (var i = 0; i < gs.length; i++) {
        var g = gs[i], ci = g.cards.indexOf(id);
        if (ci >= 0) { g.cards.splice(ci, 1); receive(st, to, id, g.color, now); return; }
        if (g.house === id) { g.house = null; deposit(st,to,id); return; }
        if (g.hotel === id) { g.hotel = null; deposit(st,to,id); return; }
      }
    });
    void a;
    tidy(st, from, now);
  }

  /* ---------- 손패에서 꺼내기 ---------- */
  function takeFromHand(st, seat, id) {
    var h = st.hands[seat], i = h.indexOf(id);
    if (i < 0) fail('bad_move', '손에 없는 카드예요.');
    h.splice(i, 1);
  }
  function inHand(st, seat, id) { return st.hands[seat].indexOf(id) >= 0; }

  /* ---------- 공격 · 방어 창 (Part 1.5 프로토콜) ----------
   * 창 하나: openedAt(공격 · 이전 창 결과 시각) → ACK 를 받거나 ackBy 가 되면 startAt → endAt = startAt + 10초
   *   → closeAt = endAt + 유예(graceMs). 응답은 서버가 받은 시각이 closeAt 전이면 인정(기기 클릭 시각은 쓰지 않음).
   *   결과는 closeAt 에 정해지고, 다음 창(재방어)은 그 시각부터. 요청이 늦게 와도 결과 · 시각은 같음. */
  function grace() { return Math.max(0, Math.min(500, RULES.graceMs)); }
  function openWindow(st, by, openedAt) {
    var w = { by: by, openedAt: openedAt, ackBy: openedAt + RULES.ackMaxMs, startAt: null, endAt: null, closeAt: null, resp: null };
    st.pending.chain.push(w);
    emit(st, openedAt, 'defenseOpen', { by: by, idx: st.pending.chain.length, openedAt: openedAt, ackBy: w.ackBy });
  }
  function startWindow(st, w, t, forced) {
    w.startAt = t; w.endAt = t + RULES.defenseMs; w.closeAt = w.endAt + grace();
    emit(st, t, 'defenseStart', { by: w.by, idx: st.pending.chain.length, startAt: w.startAt, endAt: w.endAt, closeAt: w.closeAt, forced: !!forced });
  }
  function curWindow(st) { var p = st.pending; return p && p.kind === 'defense' ? p.chain[p.chain.length - 1] : null; }
  // 시간이 지난 단계를 차례로 정리 — 서버 타이머 · 두 기기의 마감 요청 · 다른 명령 어느 것이 먼저 와도 결과는 같음
  function tick(st, now) {
    var changed = false;
    if (choosing(st) && now>=st.pending.deadline) {
      var p0=st.pending;
      choose(st,p0.by,p0.cards.slice(0,p0.kind==='opening'?1:2),now);
      changed=true;
    }
    while (st.phase === 'play' && st.pending && st.pending.kind === 'defense') {
      var p = st.pending, w = curWindow(st);
      if (w.startAt == null) {
        if (now < w.ackBy) break;
        startWindow(st, w, w.ackBy, true); bump(st); changed = true;
      }
      if (now < w.closeAt) break;
      changed = true;
      if (w.resp && w.resp.no != null && inHand(st, w.by, w.resp.no)) {
        takeFromHand(st, w.by, w.resp.no);
        st.discard.push(w.resp.no);
        p.nos++;
        emit(st, w.closeAt, 'defenseResult', { by: w.by, idx: p.chain.length, answer: 'no', card: w.resp.no });
        openWindow(st, w.by === p.attacker ? p.target : p.attacker, w.closeAt);
      } else {
        emit(st, w.closeAt, 'defenseResult', { by: w.by, idx: p.chain.length, answer: 'accept', auto: !w.resp });
        finalize(st, w.closeAt);
      }
      bump(st);
    }
    if (st.phase === 'play' && st.pending && st.pending.kind === 'auction' && now >= st.pending.deadline) {
      closeAuction(st, st.pending.deadline); bump(st); changed = true;
    }
    if (st.phase === 'play' && st.pending && st.pending.kind === 'pay' && RULES.payTimeoutMs > 0 && st.pending.deadline && now >= st.pending.deadline) {
      autoPay(st, now); bump(st); changed = true;
    }
    if (clock(st, now)) changed = true;
    // 차례 시간이 다 되면 저절로 끝 (공격 · 지불 중에는 멈춰 있음)
    if (st.phase === 'play' && !st.pending && st.turn && st.turn.deadline && now >= st.turn.deadline) {
      autoEnd(st, now); bump(st); changed = true;
    }
    return changed;
  }
  // 차례 시계: 공격 · 지불(pending)이 열리면 남은 시간을 접어 두고, 끝나면 다시 (적어도 resumeMinMs)
  function clock(st, now) {
    var t = st.turn;
    if (!t || !t.deadline || st.phase !== 'play') return false;
    if (st.pending && t.paused == null) { t.paused = Math.max(0, t.deadline - now); return true; }
    if (!st.pending && t.paused != null) { t.deadline = now + Math.max(t.paused, RULES.resumeMinMs); delete t.paused; return true; }
    return false;
  }
  function autoEnd(st, now) {
    var seat = st.turn.seat, h = st.hands[seat], extra = h.length - modeOf(st).handLimit, ds = [];
    if (extra > 0) ds = h.slice().sort(function (a, b) { return card(a).value - card(b).value || a - b; }).slice(0, extra);
    ds.forEach(function (id) { takeFromHand(st, seat, id); st.discard.push(id); });
    emit(st, now, 'end', { seat: seat, discarded: ds.slice(), auto: true });
    passTurn(st, seat, now);
  }
  // 다음에 서버가 스스로 깨어나야 할 시각 (기기가 이 시각에 tick 을 보냄) — 없으면 null
  function nextDue(st) {
    if (!st || st.phase !== 'play') return null;
    if(choosing(st)) return st.pending.deadline;
    var w = curWindow(st);
    if (w) return w.startAt == null ? w.ackBy : w.closeAt;
    if (st.pending && st.pending.kind === 'pay') return st.pending.deadline || null;
    if (st.pending && st.pending.kind === 'auction') return st.pending.deadline;
    if (!st.pending && st.turn && st.turn.deadline) return st.turn.deadline;
    return null;
  }
  function finalize(st, now) {
    var p = st.pending, a = p.action, att = p.attacker, tg = p.target;
    st.pending = null;
    if (p.nos % 2 === 1) { emit(st, now, 'cancelled', { seat: att, act: a.type }); return; }
    if (a.type === 'rent' || a.type === 'debt' || a.type === 'bday') {
      if(a.type==='bday' && st.birthdayDraw && !(st.economy && st.economy.remaining!==null)) draw(st,att,1,now);
      var as = assets(st, tg);
      if (st.economy) {
        var cash=moveCash(st,tg,a.amount,a.type);
        if(cash) emit(st,now,'pay',{from:tg,to:att,cards:[],total:cash,amount:a.amount,cash:true});
        if(cash===a.amount) {
          var cut=Math.min(a.type==='rent' ? 0 : levy(st),balance(st,tg));   // 중앙은행 몫은 남은 현금에서만 — 부동산으로는 받지 않음
          if(cut) { change(st,tg,-cut,'levy'); st.economy.collected+=cut; emit(st,now,'levy',{seat:tg,amount:cut}); }
          return;
        }
        a=Object.assign({},a,{amount:a.amount-cash});
      }
      if (!as.bank.length && !as.field.length) { emit(st, now, 'nothingToPay', { seat: tg, amount: a.amount }); return; }
      st.pending = { kind: 'pay', id: p.id, from: tg, to: att, amount: a.amount, reason: a.type, openedAt: now, deadline: RULES.payTimeoutMs ? now + RULES.payTimeoutMs : 0 };
      emit(st, now, 'payAsk', { from: tg, to: att, amount: a.amount, reason: a.type });
      return;
    }
    if (a.type === 'steal') {
      var g = groupOf(st, tg, a.take);
      g.cards.splice(g.cards.indexOf(a.take), 1);
      receive(st, att, a.take, g.color, now);
      tidy(st, tg, now);
      emit(st, now, 'steal', { seat: att, from: tg, card: a.take });
    } else if (a.type === 'swap') {
      var g1 = groupOf(st, att, a.give), g2 = groupOf(st, tg, a.take), c1 = g1.color, c2 = g2.color;
      g1.cards.splice(g1.cards.indexOf(a.give), 1);
      g2.cards.splice(g2.cards.indexOf(a.take), 1);
      receive(st, tg, a.give, c1, now);
      receive(st, att, a.take, c2, now);
      tidy(st, att, now); tidy(st, tg, now);
      emit(st, now, 'swap', { seat: att, from: tg, give: a.give, take: a.take });
    } else if (a.type === 'buyout') {
      var gb = findGroup(st, tg, a.group);
      st.field[tg].splice(st.field[tg].indexOf(gb), 1);
      // 같은 도시를 모으던 내 묶음은 손패로 — 인수한 세트와 겹치지 않게
      var loose = doneCity(st, att, gb.color) ? [] : st.field[att].filter(function (x) { return x.color === gb.color; });
      st.field[att] = st.field[att].filter(function (x) { return loose.indexOf(x) < 0; });
      var full = slotFree(st, att) && !doneCity(st, att, gb.color);   // 8칸째 · 이미 완성한 도시: 카드는 손패로, 건물은 받는 사람 은행으로
      if (full) st.field[att].push(gb);
      emit(st, now, 'buyout', { seat: att, from: tg, group: gb.id, color: gb.color, cards: gb.cards.slice(), house: gb.house, hotel: gb.hotel });
      if (!full) {
        gb.cards.forEach(function (id) { toHand(st, att, id, gb.color, now); });
        [gb.house, gb.hotel].forEach(function (id) { if (id != null) deposit(st, att, id); });
      }
      loose.forEach(function (x) { x.cards.forEach(function (id) { toHand(st, att, id, x.color, now); }); });
    } else if (a.type === 'demolish') {
      if (a.take != null) {
        var gd = groupOf(st, tg, a.take);
        gd.cards.splice(gd.cards.indexOf(a.take), 1);
        st.discard.push(a.take);
        emit(st, now, 'demolish', { seat: att, from: tg, card: a.take, color: gd.color });
        tidy(st, tg, now);
      } else {
        var gh = findGroup(st, tg, a.group), bld = gh.hotel != null ? gh.hotel : gh.house;
        if (gh.hotel != null) gh.hotel = null; else gh.house = null;
        st.discard.push(bld);
        emit(st, now, 'demolish', { seat: att, from: tg, card: bld, color: gh.color, group: gh.id, building: card(bld).act });
      }
    }
    checkWin(st, RULES.winCheckBoth ? [att, tg] : [att], now);
  }
  function autoPay(st, now) {
    // 시간 제한이 켜졌을 때만: 은행 큰 카드부터 → 필드 순서로 금액이 찰 때까지
    var p = st.pending, a = assets(st, p.from), pick = [], tot = 0;
    var bank = a.bank.slice().sort(function (x, y) { return card(y).value - card(x).value; });
    bank.concat(a.field).forEach(function (id) { if (tot < p.amount) { pick.push(id); tot += card(id).value; } });
    doPay(st, p.from, pick, now);
  }
  function doPay(st, seat, ids, now) {
    var p = st.pending;
    var total = checkPayment(st, seat, p.amount, ids);
    st.pending = null;
    transfer(st, p.from, p.to, ids, now);
    emit(st, now, 'pay', { from: p.from, to: p.to, cards: ids.slice(), total: total, amount: p.amount });
    checkWin(st, [p.to, p.from], now);
  }

  /* ---------- 명령 ---------- */
  // cmd: { t: 'pick'|'play'|'arrange'|'raze'|'respond'|'bid'|'pay'|'end'|'resign', ... }
  function apply(st, seat, cmd, now) {
    var r = apply0(st, seat, cmd, now);
    clock(st, now);   // 명령으로 공격 · 지불이 열리거나 닫혔으면 차례 시계를 멈추거나 다시
    return r;
  }
  function apply0(st, seat, cmd, now) {
    tick(st, now);
    if (seat !== 0 && seat !== 1) fail('forbidden', '이 경기의 참가자가 아니에요.');
    if (!cmd || typeof cmd.t !== 'string') fail('bad_request', '명령이 비어 있어요.');
    if (st.phase === 'over') fail('over', '이미 끝난 경기예요.');
    // 감정 표현(v6.2): 정해진 말 중 하나를 연출 이벤트로만 알림 — 판 · 차례 · 버전은 그대로(상대 조작과 부딪히지 않음)
    if (cmd.t === 'emote') {
      var k = Number(cmd.k);
      if (!(k >= 0 && k < RULES.emotes) || k !== Math.floor(k)) fail('bad_request', '보낼 수 없는 말이에요.');
      var ea = st.emoteAt = st.emoteAt || [0, 0];
      if (now - ea[seat] < RULES.emoteGapMs) fail('wait', '조금 뒤에 다시 보내요.');
      ea[seat] = now;
      emit(st, now, 'emote', { seat: seat, k: k });
      return;
    }
    if(st.turn && st.turn.reserve && now<st.turn.reserve.until && cmd.t!=='resign')
      fail('wait','중앙은행 정산 중이에요.');
    if(cmd.t==='choose') return choose(st,seat,cmd.cards,now);
    if (cmd.t === 'resign') {
      if(choosing(st)) st.deck=st.deck.concat(st.pending.cards);
      st.phase = 'over'; st.winner = 1 - seat; st.pending = null;
      emit(st, now, 'resign', { seat: seat });
      emit(st, now, 'win', { seat: 1 - seat, colors: fullColors(st, 1 - seat), byResign: true });
      bump(st); return;
    }
    if (st.phase === 'first') { if (cmd.t !== 'pick') fail('bad_phase', '선공을 먼저 정해요.'); return pick(st, seat, cmd, now); }
    if (cmd.t === 'respond') return respond(st, seat, cmd, now);
    if (cmd.t === 'ack') { if (ack(st, seat, cmd, now)) bump(st); return; }
    if (cmd.t === 'bid') { bid(st, seat, cmd, now); bump(st); return; }
    if (cmd.t === 'pay') {
      if (!st.pending || st.pending.kind !== 'pay' || st.pending.from !== seat) fail('bad_phase', '지금 낼 금액이 없어요.');
      doPay(st, seat, cmd.cards, now); bump(st); return;
    }
    if (st.pending) fail('wait', st.pending.kind === 'pay' ? '지불이 끝날 때까지 기다려요.' : st.pending.kind === 'auction' ? '경매가 끝날 때까지 기다려요.' : '방어 시간이 끝날 때까지 기다려요.');
    if (!st.turn || st.turn.seat !== seat) fail('not_turn', '상대 차례예요.');
    if (cmd.t === 'play') { play(st, seat, cmd, now); bump(st); return; }
    if (cmd.t === 'arrange') { arrange(st, seat, cmd, now); bump(st); return; }
    if (cmd.t === 'raze') { raze(st, seat, cmd, now); bump(st); return; }
    if (cmd.t === 'end') { endTurn(st, seat, cmd, now); bump(st); return; }
    fail('bad_request', '알 수 없는 명령이에요.');
  }

  function choosing(st) {
    return st.pending && (st.pending.kind==='opening' || st.pending.kind==='draft');
  }
  function deal(st,now) {
    var first=st.first.firstSeat;
    for(var i=0;i<modeOf(st).handStart;i++) {
      draw(st,first,1,now);
      draw(st,1-first,1,now);
    }
    startTurn(st,first,now);
  }
  function choose(st,seat,ids,now) {
    var p=st.pending;
    if(!choosing(st) || p.by!==seat) fail('bad_phase','선택할 차례가 아니에요.');
    var opening=p.kind==='opening';
    if(!Array.isArray(ids) || ids.length!==(opening?1:2) || ids.some(function(id,i){
      return p.cards.indexOf(id)<0 || ids.indexOf(id)!==i;
    })) fail('bad_move','받을 카드를 다시 골라 주세요.');
    var rest=p.cards.filter(function(id){return ids.indexOf(id)<0;});
    st.pending=null;
    if(opening) {
      var id=ids[0];
      place(st,seat,id,card(id).color);
      emit(st,now,'opening',{seat:seat,card:id});
      if(rest.length===2) st.pending={kind:'opening',cards:rest,by:1-seat,deadline:now+15000};
      else {
        st.deck=shuffle(st,st.deck.concat(rest));
        deal(st,now);
      }
    } else {
      st.discard.push(rest[0]);
      st.hiddenDiscard=rest[0];
      st.hands[seat]=st.hands[seat].concat(ids);
      emit(st,now,'draw',{seat:seat,n:2},{seat:seat,cards:ids.slice()});
      st.turn.deadline=RULES.turnMs ? now+RULES.turnMs : 0;
    }
    bump(st);
  }
  function pick(st, seat, cmd, now) {
    var f = st.first, slot = cmd.slot;
    if (!(slot >= 0 && slot < f.values.length) || slot !== Math.floor(slot)) fail('bad_move', '카드를 다시 골라 주세요.');
    if (f.picks[seat] != null) fail('already', '이미 골랐어요.');
    if (f.picks[1 - seat] === slot) fail('taken', '상대가 먼저 고른 카드예요. 다른 카드를 골라 주세요.');
    f.picks[seat] = slot;
    emit(st, now, 'firstPick', { seat: seat, slot: slot });
    if (f.picks[0] != null && f.picks[1] != null) {
      var v0 = f.values[f.picks[0]], v1 = f.values[f.picks[1]];
      f.firstSeat = v0 > v1 ? 0 : 1;
      emit(st, now, 'firstReveal', { values: f.values.slice(), picks: f.picks.slice(), first: f.firstSeat });
      st.phase = 'play';
      if(st.economy && st.economy.draft) {
        var offers=[], colors=[];
        for(var i=st.deck.length-1;i>=0 && offers.length<3;i--) {
          var c=card(st.deck[i]);
          if(c.kind!=='prop' || colors.indexOf(c.color)>=0) continue;
          colors.push(c.color);
          offers.push(st.deck.splice(i,1)[0]);
        }
        st.turn={n:0,seat:f.firstSeat,plays:0,deadline:0};
        st.pending={kind:'opening',by:1-f.firstSeat,cards:offers,deadline:now+15000};
      } else deal(st,now);
    }
    bump(st);
  }

  // 이번 턴에 쓸 수 있는 장수 — 턴을 시작할 때 정해져 턴 안에서는 바뀌지 않음
  function playsMax(st) { return st.turn.max || RULES.playsPerTurn; }
  function usePlays(st, n) {
    if (st.turn.plays + n > playsMax(st)) fail('no_plays', '이번 턴에는 ' + playsMax(st) + '장까지만 쓸 수 있어요.');
    st.turn.plays += n;
  }

  function play(st, seat, cmd, now) {
    var id = cmd.card, c = card(id), opp = 1 - seat;
    if (!c || !inHand(st, seat, id)) fail('bad_move', '손에 없는 카드예요.');
    var as = cmd.as;
    if (as === 'bank') {
      // 놓을 곳이 없는(7칸이 다 참 · 이미 완성한 도시) 부동산 · 와일드만 은행에 넣을 수 있음
      if ((c.kind === 'prop' || c.kind === 'wild') && placeable(st, seat, c)) fail('bad_move', '부동산은 은행에 넣을 수 없어요.');
      usePlays(st, 1); takeFromHand(st, seat, id); deposit(st,seat,id);
      emit(st, now, 'bank', { seat: seat, card: id });   // 액션 · 렌트는 효과 없이 금액만
      return;
    }
    if (as === 'prop') {
      var color = c.kind === 'prop' ? c.color : cmd.color;
      if (c.kind !== 'prop' && c.kind !== 'wild') fail('bad_move', '부동산 카드가 아니에요.');
      if (modeOf(st).colors.indexOf(color)<0 || (c.kind === 'wild' && !wildFits(c, color))) fail('bad_move', '그 색으로 놓을 수 없어요.');
      if (!roomFor(st, seat, color, c)) noRoom(st, seat, color, '놓을');
      wrongPile(st, seat, cmd.group, color);
      usePlays(st, 1); takeFromHand(st, seat, id);
      var g = place(st, seat, id, color, cmd.group);
      emit(st, now, 'prop', { seat: seat, card: id, color: color, group: g.id });
      checkWin(st, [seat], now);
      return;
    }
    if (as !== 'action') fail('bad_move', '카드를 쓰는 방법을 골라 주세요.');
    if (c.kind === 'rent') return playRent(st, seat, cmd, now);
    if (c.kind !== 'action') fail('bad_move', '액션 카드가 아니에요.');
    var act = c.act;
    if (act === 'no') fail('bad_move', '거래거부는 상대 공격을 막을 때만 써요.');
    if (act === 'double') fail('bad_move', '임대료 2배는 렌트와 함께 써요.');
    if (act === 'draw2') {
      if (st.economy && st.economy.remaining!==null) fail('bad_move','파이널 라운드에는 입금만 가능해요.');
      usePlays(st, 1); takeFromHand(st, seat, id); st.discard.push(id);
      emit(st, now, 'action', { seat: seat, card: id, act: act });
      draw(st, seat, 2, now);
      return;
    }
    if (act === 'guard') {
      var gs0 = guards(st)[seat];
      if (gs0.length >= RULES.guardMax) fail('bad_move', '보험은 ' + RULES.guardMax + '장까지만 깔아 둘 수 있어요.');
      usePlays(st, 1); takeFromHand(st, seat, id);
      gs0.push(id);
      emit(st, now, 'guard', { seat: seat, card: id });
      return;
    }
    if (act === 'auction') {
      usePlays(st, 1); takeFromHand(st, seat, id); st.discard.push(id);
      emit(st, now, 'action', { seat: seat, card: id, act: act });
      openAuction(st, seat, id, now);
      return;
    }
    if (act === 'house' || act === 'hotel') {
      var g2 = findGroup(st, seat, cmd.group);
      if (!g2 || !complete(g2)) fail('bad_move', '완성된 세트에만 지을 수 있어요.');
      if (COLORS[g2.color].noBuild) fail('bad_move', COLORS[g2.color].name + '에는 건물을 지을 수 없어요.');
      if (act === 'house' && g2.house != null) fail('bad_move', '주택이 이미 있어요.');
      if (act === 'hotel' && g2.hotel != null) fail('bad_move', '호텔이 이미 있어요.');   // 주택 없이도 바로 (사용자 2026-12-20)
      usePlays(st, 1); takeFromHand(st, seat, id);
      g2[act] = id;
      emit(st, now, 'build', { seat: seat, card: id, act: act, group: g2.id });
      return;
    }
    var action = { type: act, card: id };
    if ((act === 'steal' || act === 'swap' || act === 'demolish') && firstShield(st, opp)) fail('first_turn', '첫 차례에는 상대의 시작 부동산을 건드릴 수 없어요.');
    if (act === 'debt' || act === 'bday') action.amount = c.amount;
    else if (act === 'steal') {
      var tg = groupOf(st, opp, cmd.take);
      if (!tg || complete(tg)) fail('bad_move', '상대의 미완성 세트에서 한 장을 골라요.');
      action.take = cmd.take;
    } else if (act === 'swap') {
      var mine = groupOf(st, seat, cmd.give), theirs = groupOf(st, opp, cmd.take);
      if (!mine || complete(mine)) fail('bad_move', '내 미완성 세트에서 줄 카드를 골라요.');
      if (!theirs || complete(theirs)) fail('bad_move', '상대 미완성 세트에서 받을 카드를 골라요.');
      action.give = cmd.give; action.take = cmd.take;
    } else if (act === 'buyout') {
      var gb = findGroup(st, opp, cmd.group);
      if (!gb || !complete(gb)) fail('bad_move', '상대의 완성 세트를 골라요.');
      action.group = gb.id;
    } else if (act === 'demolish') {
      // 미완성 세트의 부동산 한 장 · 또는 세트 위 건물 하나(호텔이 있으면 호텔부터) — 완성 세트의 부동산은 못 부숨
      if (cmd.take != null) {
        var gt = groupOf(st, opp, cmd.take);
        if (!gt || complete(gt)) fail('bad_move', '상대 미완성 세트의 부동산이나 건물을 골라요.');
        action.take = cmd.take;
      } else {
        var gw = findGroup(st, opp, cmd.group);
        if (!gw || (gw.house == null && gw.hotel == null)) fail('bad_move', '상대 미완성 세트의 부동산이나 건물을 골라요.');
        action.group = gw.id; action.building = gw.hotel != null ? 'hotel' : 'house';
      }
    } else fail('bad_move', '쓸 수 없는 카드예요.');
    usePlays(st, 1); takeFromHand(st, seat, id); st.discard.push(id);
    attack(st, seat, action, now);
  }

  function playRent(st, seat, cmd, now) {
    var id = cmd.card, c = card(id), color = cmd.color;
    if (modeOf(st).colors.indexOf(color)<0 || (c.colors !== '*' && c.colors.indexOf(color) < 0)) fail('bad_move', '이 렌트로 받을 수 없는 색이에요.');
    var gs = st.field[seat].filter(function (g) { return g.color === color; });
    if (!gs.length) fail('bad_move', '그 색 부동산이 없어요.');
    var g = cmd.group ? findGroup(st, seat, cmd.group) : null;
    if (cmd.group && (!g || g.color !== color)) fail('bad_move', '그 묶음으로는 받을 수 없어요.');
    if (!g) g = gs.slice().sort(function (x, y) { return groupRent(y) - groupRent(x); })[0];
    var doubles = Array.isArray(cmd.doubles) ? cmd.doubles : [];
    var maxDoubles=st.economy?1:RULES.maxDoubles;
    if (doubles.length > maxDoubles) fail('bad_move', '임대료 2배는 ' + maxDoubles + '장까지예요.');
    var seen = {};
    doubles.forEach(function (d) {
      if (seen[d] || d === id || !inHand(st, seat, d) || card(d).act !== 'double') fail('bad_move', '임대료 2배 카드를 다시 골라 주세요.');
      seen[d] = 1;
    });
    usePlays(st, 1 + doubles.length);
    takeFromHand(st, seat, id); st.discard.push(id);
    doubles.forEach(function (d) { takeFromHand(st, seat, d); st.discard.push(d); });
    var amount = groupRent(g) * Math.pow(2, doubles.length);
    attack(st, seat, { type: 'rent', card: id, color: color, group: g.id, doubles: doubles.slice(), amount: amount }, now);
  }

  function attack(st, seat, action, now) {
    emit(st, now, 'attack', { seat: seat, target: 1 - seat, act: action.type, card: action.card, color: action.color, amount: action.amount, take: action.take, give: action.give, group: action.group, doubles: action.doubles, building: action.building });
    // 보험: 첫 직접 공격이면 깔아 둔 보험 한 장이 대신 사라지고 공격은 끝(방어 창 없음)
    var gd = guards(st)[1 - seat];
    if (gd.length && (st.mode ? ATTACKS[action.type] : ['steal','swap','buyout','demolish'].indexOf(action.type)>=0)) {
      var gid = gd.shift();
      st.discard.push(gid);
      emit(st, now, 'insured', { seat: 1 - seat, attacker: seat, act: action.type, card: gid, attackCard: action.card });
      return;
    }
    st.pending = { kind: 'defense', id: 'a' + st.seq + '-' + now, attacker: seat, target: 1 - seat, action: action, chain: [], nos: 0, handAtOpen: [st.hands[0].length, st.hands[1].length] };
    openWindow(st, 1 - seat, now);
  }

  // 방어 화면 준비 완료(ACK): 받는 사람의 기기가 방어 화면을 띄우면 자동으로 보냄. 두 번 와도 한 번만.
  function ack(st, seat, cmd, now) {
    var p = st.pending, w = curWindow(st);
    if (!w) return false;                       // 이미 끝난 창 — 조용히 무시
    if (cmd.win != null && cmd.win !== p.id + ':' + p.chain.length) return false;
    if (w.by !== seat || w.startAt != null) return false;
    startWindow(st, w, now, false);
    return true;
  }
  // 방어 응답: 서버가 받은 시각이 closeAt(마감 + 유예) 전이고 한 번만. 결과 · 시각 · 손패 수는 결과 공개까지 상대에게 안 보임
  function respond(st, seat, cmd, now) {
    var p = st.pending;
    if (!p || p.kind !== 'defense') fail('late', '응답할 공격이 없어요.');
    var w = curWindow(st);
    if (cmd.win != null && cmd.win !== p.id + ':' + p.chain.length) fail('late', '이미 지난 방어 창이에요.');
    if (w.by !== seat) fail('not_turn', '지금은 상대가 응답할 차례예요.');
    if (w.closeAt != null && now >= w.closeAt) fail('late', '응답 시간이 지났어요.');
    if (w.resp) fail('already', '이미 응답했어요.');
    if (cmd.answer === 'no') {
      if (!inHand(st, seat, cmd.card) || card(cmd.card).act !== 'no') fail('bad_move', '거래거부 카드가 없어요.');
    } else if (cmd.answer !== 'accept') fail('bad_move', '응답을 골라 주세요.');
    if (w.startAt == null) { startWindow(st, w, now, false); bump(st); }   // ACK 가 빠졌으면 응답이 곧 ACK
    w.resp = cmd.answer === 'no' ? { no: cmd.card, at: now } : { accept: true, at: now };
    st.pv[seat]++;   // 응답한 사람의 화면만 바뀜 (공개 ver 그대로)
    // 고르면 남은 시간을 기다리지 않고 바로 판정(「받기」 사용자 2026-12-23 · 「막기」 사용자 2026-12-24 「선택하면 바로 적용되게하자」)
    w.endAt = w.closeAt = now; tick(st, now);
  }

  /* ---------- 보험 · 경매 (2026-12-20) ---------- */
  function guards(st) { if (!st.guard) st.guard = [[], []]; return st.guard; }   // 이 기능 전에 시작한 경기도 그대로
  // 경매 열기: 덱 맨 위부터 부동산(와일드 포함)이 나올 때까지 뒤집음 — 다른 카드는 버린 덱으로. 하나도 없으면 그냥 끝.
  function openAuction(st, seat, cardId, now) {
    var skipped = [], lot = null;
    for (var i = 0; i < CARDS.length && lot == null; i++) {
      if (!st.deck.length) {
        if (!st.discard.length) break;
        st.deck = shuffle(st, st.discard.splice(0));
        emit(st, now, 'reshuffle', { n: st.deck.length });
      }
      var id = st.deck.pop(), k = card(id).kind;
      if (k === 'prop' || k === 'wild') lot = id; else { skipped.push(id); st.discard.push(id); }
    }
    if (lot == null) { emit(st, now, 'auctionNone', { seat: seat, card: cardId, skipped: skipped }); return; }
    st.pending = { kind: 'auction', id: 'u' + st.seq + '-' + now, by: seat, card: cardId, lot: lot, bids: [null, null], openedAt: now, deadline: now + RULES.auctionMs };
    emit(st, now, 'auction', { seat: seat, card: cardId, lot: lot, skipped: skipped, deadline: st.pending.deadline });
  }
  // 입찰: 내 은행 돈 안에서 한 번만, 금액은 마감까지 상대에게 안 보임. 둘 다 걸면 바로 결과.
  function bid(st, seat, cmd, now) {
    var p = st.pending;
    if (!p || p.kind !== 'auction') fail('late', '진행 중인 경매가 없어요.');
    if (cmd.id != null && cmd.id !== p.id) fail('late', '이미 끝난 경매예요.');
    if (p.bids[seat] != null) fail('already', '이미 입찰했어요.');
    var v = Number(cmd.amount), max = sum(st.bank[seat]);
    if (!(v >= 0) || v !== Math.floor(v)) fail('bad_move', '입찰 금액을 다시 골라 주세요.');
    if (v > max) fail('bad_move', '은행에 있는 돈($' + max + ')까지만 걸 수 있어요.');
    p.bids[seat] = v;
    emit(st, now, 'bid', { seat: seat });
    if (p.bids[0] != null && p.bids[1] != null) closeAuction(st, now);
  }
  function closeAuction(st, now) {
    var p = st.pending, b = [p.bids[0] || 0, p.bids[1] || 0];
    var win = b[0] === b[1] ? p.by : b[0] > b[1] ? 0 : 1, lose = 1 - win, c = card(p.lot);
    // 와일드는 낙찰한 사람의 미완성 묶음 중 가장 많이 모인 색으로(나중에 내 차례에 돌릴 수 있음)
    var color = c.kind === 'prop' ? c.color : null;
    if (!color) {
      var ks = c.colors === '*' ? COLOR_KEYS : c.colors.split(''), best = -1;
      st.field[win].forEach(function (g) { if (ks.indexOf(g.color) >= 0 && !complete(g) && g.cards.length > best) { best = g.cards.length; color = g.color; } });
      if (!color) color = ks.filter(function (k) { return roomFor(st, win, k, c); })[0] || ks[0];
    }
    st.pending = null;
    var g = receive(st, win, p.lot, color, now);
    emit(st, now, 'auctionResult', { seat: p.by, winner: win, bids: b, auto: [p.bids[0] == null, p.bids[1] == null], card: p.lot, lot: p.lot, color: color, group: g ? g.id : null });
    if (checkWin(st, [win], now)) return;
    if (b[win] > 0) {
      st.pending = { kind: 'pay', id: p.id, from: win, to: lose, amount: b[win], reason: 'auction', openedAt: now, deadline: RULES.payTimeoutMs ? now + RULES.payTimeoutMs : 0 };
      emit(st, now, 'payAsk', { from: win, to: lose, amount: b[win], reason: 'auction' });
    }
  }

  function arrange(st, seat, cmd, now) {
    var id = cmd.card, c = card(id);
    if (!c || c.kind !== 'wild') fail('bad_move', '와일드만 옮길 수 있어요.');
    var g = groupOf(st, seat, id);
    if (!g) fail('bad_move', '내 필드의 와일드가 아니에요.');
    if (modeOf(st).colors.indexOf(cmd.color)<0 || !wildFits(c, cmd.color)) fail('bad_move', '그 색으로 놓을 수 없어요.');
    wrongPile(st, seat, cmd.group, cmd.color);
    var at = g.cards.indexOf(id);
    g.cards.splice(at, 1);
    if (!roomFor(st, seat, cmd.color, c)) { g.cards.splice(at, 0, id); noRoom(st, seat, cmd.color, '옮길'); }
    var ng = place(st, seat, id, cmd.color, cmd.group);
    tidy(st, seat, now);
    emit(st, now, 'arrange', { seat: seat, card: id, color: cmd.color, group: (groupOf(st, seat, id) || ng).id });
    checkWin(st, [seat], now);
  }

  function endTurn(st, seat, cmd, now) {
    var h = st.hands[seat], extra = h.length - modeOf(st).handLimit, ds = Array.isArray(cmd.discard) ? cmd.discard : [];
    if (extra > 0) {
      if (ds.length !== extra) fail('discard', '손패가 ' + modeOf(st).handLimit + '장이 되도록 ' + extra + '장을 골라 버려요.');
      var seen = {};
      ds.forEach(function (id) { if (seen[id] || !inHand(st, seat, id)) fail('discard', '버릴 카드를 다시 골라 주세요.'); seen[id] = 1; });
      ds.forEach(function (id) { takeFromHand(st, seat, id); st.discard.push(id); });
    } else if (ds.length) fail('discard', '버릴 필요가 없어요.');
    emit(st, now, 'end', { seat: seat, discarded: ds.slice() });
    passTurn(st, seat, now);
  }

  /* ---------- 보이는 것: 공개 상태 · 사람마다 비공개 · 연출 이벤트로 나눔 (Part 1.5) ----------
   * Firebase 는 pub(두 사람 모두) · priv/{사람}(본인만) · events(두 사람 모두)를 따로 저장하고,
   * 화면은 mergeView(pub, priv) 로 예전과 같은 모양을 만듦. Apps Script · 에뮬레이터는 view() 를 그대로 씀. */
  // 로그 한 줄 → 연출 이벤트 { eventId, seq, serverTime, type, actor, payload, playAt, duration, priority } (+ 예전 평평한 칸도 유지)
  function fxEvent(st, e) {
    var o = {}, payload = {};
    for (var k in e) if (k !== 'priv') { o[k] = e[k]; if (k !== 'seq' && k !== 't' && k !== 'type') payload[k] = e[k]; }
    var actor = e.seat != null ? e.seat : e.by != null ? e.by : e.from != null ? e.from : null;
    var dur = RULES.fx[e.type] != null ? RULES.fx[e.type] : 300;
    o.eventId = (st.id || 'g') + ':' + e.seq;
    o.serverTime = e.t; o.actor = actor; o.payload = payload;
    o.playAt = e.t + (dur ? RULES.fx.lead : 0); o.duration = dur;
    if (e.type === 'defenseOpen' || e.type === 'defenseStart' || e.type === 'defenseResult' || e.type === 'emote') o.priority = 'high';
    return o;
  }
  function publicGame(st, now) {
    var f = st.first, p = st.pending, revealed = f.firstSeat != null, n = RULES.viewLog;
    var out = {
      birthdayDraw:!!st.birthdayDraw, mode:st.mode || 'classic', deckSize:st.mode ? sizeOf(st) : 110, id: st.id || null, ver: st.ver, phase: st.phase, seq: st.seq,
      players: st.players.map(function (x) { return { name: x.name, email: x.email }; }),
      first: { shown: f.values.length, picks: f.picks.slice(), values: revealed ? f.values.slice() : null, firstSeat: revealed ? f.firstSeat : null },
      handCount: [st.hands[0].length, st.hands[1].length],
      deckCount: st.deck.length,
      discardCount: st.discard.length,
      discardTop: st.discard.length && st.discard[st.discard.length-1]!==st.hiddenDiscard ? st.discard[st.discard.length - 1] : null,
      bank: [st.bank[0].slice(), st.bank[1].slice()],
      field: [0, 1].map(function (s) {
        return st.field[s].map(function (g) { return { id: g.id, color: g.color, cards: g.cards.slice(), house: g.house, hotel: g.hotel, complete: complete(g), rent: groupRent(g) }; });
      }),
      sets: [fullColors(st, 0), fullColors(st, 1)],
      guard: [guards(st)[0].slice(), guards(st)[1].slice()],
      turn: st.turn ? { seat: st.turn.seat, plays: st.turn.plays, max: playsMax(st), left: playsMax(st) - st.turn.plays, n: st.turn.n, deadline: st.turn.deadline || 0, paused: st.turn.paused != null ? st.turn.paused : null } : null,
      pending: null,
      winner: st.winner,
      due: nextDue(st),
      log: st.log.slice(-n).map(function (e) { return fxEvent(st, e); }),
    };
    if(st.economy) {
      out.economy=JSON.parse(JSON.stringify(st.economy));
      if(out.turn) out.turn.final=!!st.turn.final;
      if(out.turn && st.turn.reserve) out.turn.reserve=JSON.parse(JSON.stringify(st.turn.reserve));
    }
    if(choosing(st)) {
      out.pending={kind:p.kind,by:p.by,deadline:p.deadline};
      if(p.kind==='opening') out.pending.cards=p.cards.slice();
    }
    void now;
    if (p && p.kind === 'defense') {
      var w = curWindow(st);
      out.pending = {
        kind: 'defense', id: p.id, win: p.id + ':' + p.chain.length, attacker: p.attacker, target: p.target, action: p.action, nos: p.nos,
        window: { by: w.by, idx: p.chain.length, state: w.startAt == null ? 'preparing' : 'defending', openedAt: w.openedAt, ackBy: w.ackBy,
          startAt: w.startAt, endAt: w.endAt, closeAt: w.closeAt, deadline: w.endAt != null ? w.endAt : w.ackBy + RULES.defenseMs },
      };
    } else if (p && p.kind === 'auction') {
      out.pending = { kind: 'auction', id: p.id, by: p.by, card: p.card, lot: p.lot, openedAt: p.openedAt, deadline: p.deadline, done: [p.bids[0] != null, p.bids[1] != null] };
    } else if (p && p.kind === 'pay') {
      out.pending = { kind: 'pay', id: p.id, from: p.from, to: p.to, amount: p.amount, reason: p.reason, deadline: p.deadline };
    }
    return out;
  }
  function privateGame(st, seat) {
    var p = st.pending, out = { seat: seat, pv: st.pv[seat], hand: st.hands[seat].slice(), mine: {} };
    if(p && p.kind==='draft' && p.by===seat) out.offer=p.cards.slice();
    st.log.slice(-RULES.viewLog).forEach(function (e) { if (e.priv && e.priv.seat === seat) out.mine[e.seq] = e.priv; });
    var w = curWindow(st);
    if (w && w.by === seat && w.resp) { out.answer = w.resp.no != null ? 'no' : 'accept'; if (w.resp.no != null) out.answerCard = w.resp.no; }
    if (p && p.kind === 'pay' && p.from === seat) out.assets = assets(st, seat);
    if (p && p.kind === 'auction' && p.bids[seat] != null) out.bid = p.bids[seat];
    return out;
  }
  // 공개 + 내 비공개 → 화면 하나 (예전 view 와 같은 모양)
  function mergeView(pub, priv, now) {
    var seat = priv.seat, out = {};
    for (var k in pub) out[k] = pub[k];
    out.me = seat; out.pv = priv.pv; out.now = now; out.hand = (priv.hand || []).slice();
    out.first = { shown: pub.first.shown, mine: pub.first.picks[seat], other: pub.first.picks[1 - seat], values: pub.first.values, firstSeat: pub.first.firstSeat };
    out.log = (pub.log || []).map(function (e) { var mine = priv.mine && priv.mine[e.seq]; if (!mine) return e; var o = {}; for (var k2 in e) o[k2] = e[k2]; o.mine = mine; return o; });
    if (pub.pending) {
      var pp = JSON.parse(JSON.stringify(pub.pending));
      if (pp.kind === 'defense' && pp.window.by === seat && priv.answer) { pp.window.answer = priv.answer; if (priv.answerCard != null) pp.window.card = priv.answerCard; }
      if (pp.kind === 'pay' && pp.from === seat && priv.assets) pp.assets = priv.assets;
      if (pp.kind === 'auction' && priv.bid != null) pp.myBid = priv.bid;
      if(pp.kind==='draft' && pp.by===seat && priv.offer) pp.cards=priv.offer.slice();
      out.pending = pp;
    }
    return out;
  }
  function view(st, seat, now) { return mergeView(publicGame(st, now), privateGame(st, seat), now); }

  /* ---------- 카드 보존 확인 (시험 · 서버 저장 전 안전장치) ---------- */
  function census(st) {
    var all = [].concat(st.vault || [], st.deck, st.discard, st.hands[0], st.hands[1], st.bank[0], st.bank[1], guards(st)[0], guards(st)[1]);
    if(choosing(st)) all=all.concat(st.pending.cards);
    if (st.pending && st.pending.kind === 'auction') all.push(st.pending.lot);
    [0, 1].forEach(function (s) {
      st.field[s].forEach(function (g) { all = all.concat(g.cards); if (g.house != null) all.push(g.house); if (g.hotel != null) all.push(g.hotel); });
    });
    var seen = {};
    for (var i = 0; i < all.length; i++) { if (seen[all[i]]) return { ok: false, dup: all[i] }; seen[all[i]] = 1; }
    return { ok: all.length === (st.mode ? sizeOf(st) : 110), n: all.length };
  }

  /* =========================================================
   * 방: 준호 · 조안 둘만 — 초대 · 수락 · 재접속 · 명령 중복 방지 · 버전 충돌
   * doc = { room: null | Room, past: [요약] } — 서버가 통째로 저장(자동저장)
   * ========================================================= */
  var CID_KEEP = 40;

  function seatOf(room, email) {
    if (!room || !room.game) return -1;
    var ps = room.game.players;
    return ps[0].email === email ? 0 : ps[1].email === email ? 1 : -1;
  }
  function roomView(doc, user, now) {
    var sp = split(doc, now);
    return assemble(sp.pub, sp.priv[String(user.email).toLowerCase()] || null, user, now);
  }
  // 저장용으로 나누기: pub(공개 방 · 공개 게임) · priv[이메일](손패 등) — 서버만 doc 전체를 가짐
  function split(doc, now) {
    var r = doc.room, pub = { past: (doc.past || []).slice(-5), stats: doc.stats || {}, room: null }, priv = {};
    if (r && r.status !== 'closed') {
      pub.room = { id: r.id, mode:r.mode || "classic", status: r.status, host: r.host, guest: r.guest, names: r.names, createdAt: r.createdAt, game: r.game ? publicGame(r.game, now) : null };
      if (r.game) [0, 1].forEach(function (s) { priv[r.game.players[s].email] = privateGame(r.game, s); });
    }
    return { pub: pub, priv: priv };
  }
  // pub + 내 priv → 화면이 쓰는 방 화면 (예전 roomView 와 같은 모양)
  function assemble(pub, priv, user, now) {
    var me = String(user.email).toLowerCase();
    var base = { now: now, me: { email: me, name: user.name }, past: (pub && pub.past) || [], stats: (pub && pub.stats) || {} };
    var r = pub && pub.room;
    if (!r) return Object.assign(base, { room: null });
    if (r.host !== me && r.guest !== me) return Object.assign(base, { room: { status: 'busy' } });
    var v = { id: r.id, mode:r.mode || "classic", status: r.status, host: r.host, guest: r.guest, names: r.names || {}, createdAt: r.createdAt, iAmHost: r.host === me };
    if (r.game && priv) v.game = mergeView(r.game, priv, now);
    return Object.assign(base, { room: v });
  }

  // req: { op, cid, ver, cmd, guest }, allowed: 허용된 두 이메일(서버 설정), seed: 서버가 만든 난수
  function handle(doc, user, req, now, allowed, seed) {
    if (!doc.past) doc.past = [];
    if (!doc.stats) doc.stats = seedStats(doc);
    // 마감 신호(tick) — 사람 조작 없이 마감만 처리
    if (user && user.system) {
      var rr = doc.room, ch = false;
      if (rr && rr.game && rr.status === 'active') { ch = tick(rr.game, now); if (rr.game.phase === 'over') { finish(doc, now); ch = true; } }
      return { changed: ch, view: null };
    }
    var email = String(user && user.email || '').toLowerCase();
    var ok = (allowed || []).map(function (x) { return String(x).toLowerCase(); });
    if (!email || ok.indexOf(email) < 0) fail('forbidden', '준호 · 조안만 참여할 수 있어요.');
    var me = { email: email, name: user.name || email };
    var r = doc.room, changed = false;
    if (r && r.game && r.status === 'active') {
      if (tick(r.game, now)) changed = true;
      if (r.game.phase === 'over') { finish(doc, now); changed = true; }
    }
    var op = req && req.op;
    if (op === 'state' || op === 'tick') return { changed: changed, view: roomView(doc, me, now) };
    // 오프라인이던 명령이 뒤늦게 도착하면 실행하지 않음 (at = 기기가 어림한 서버 시각)
    if (req.at != null && now - Number(req.at) > RULES.staleMs) fail('stale', '오래전에 보낸 명령이라 실행하지 않았어요.');

    // 같은 명령을 두 번 보내면(네트워크 재시도 · 두 번 누름) 다시 적용하지 않음
    if (req.cid) {
      if (typeof req.cid !== 'string' || req.cid.length > 64) fail('bad_request', '명령 번호가 올바르지 않아요.');
      var cids = (doc.cids = doc.cids || {})[email] || [];
      if (cids.indexOf(req.cid) >= 0) return { changed: changed, dup: true, view: roomView(doc, me, now) };
    }
    var done = function () {
      if (req.cid) { var xs = doc.cids[email] = (doc.cids[email] || []).concat(req.cid); if (xs.length > CID_KEEP) xs.splice(0, xs.length - CID_KEEP); }
      return { changed: true, view: roomView(doc, me, now) };
    };

    if (op === 'invite') {
      if(req.mode != null && req.mode !== 'classic' && req.mode !== 'long') fail('bad_request','경기 종류를 확인해 주세요.');
      if (r && r.status !== 'closed' && r.status !== 'over') fail('busy', r.status === 'invited' ? '이미 보낸 초대가 있어요.' : '진행 중인 경기가 있어요.');
      var others = ok.filter(function (x) { return x !== email; });
      var guest = req.guest ? String(req.guest).toLowerCase() : (others.length === 1 ? others[0] : '');
      if (!guest || others.indexOf(guest) < 0) fail('bad_request', '초대할 사람을 찾지 못했어요.');
      if (r && r.status === 'over') archive(doc, now);
      doc.room = { id: 'r' + now.toString(36) + (seed >>> 0).toString(36), status: 'invited', mode:req.mode || 'classic', host: email, guest: guest, names: {}, createdAt: now, game: null };
      doc.room.names[email] = me.name;
      return done();
    }
    if (!r || r.status === 'closed') fail('no_room', '열린 초대가 없어요.');
    if (r.host !== email && r.guest !== email) fail('forbidden', '이 경기의 참가자가 아니에요.');
    if (op === 'accept' || op === 'decline') {
      if (r.status !== 'invited') fail('bad_phase', '이미 처리된 초대예요.');
      if (r.guest !== email) fail('forbidden', '초대받은 사람만 수락할 수 있어요.');
      if (op === 'decline') { r.status = 'closed'; r.endedAt = now; r.result = 'declined'; archive(doc, now); return done(); }
      r.names[email] = me.name;
      r.status = 'active'; r.acceptedAt = now;
      r.game = create([{ email: r.host, name: r.names[r.host] }, { email: r.guest, name: me.name }], seed, now, r.id, r.mode);
      return done();
    }
    if (op === 'cancel') {
      if (r.status !== 'invited' || r.host !== email) fail('bad_phase', '보낸 초대만 취소할 수 있어요.');
      r.status = 'closed'; r.result = 'cancelled'; r.endedAt = now; archive(doc, now); return done();
    }
    if (op === 'close') {
      if (r.status !== 'over') fail('bad_phase', '끝난 경기만 닫을 수 있어요.');
      archive(doc, now); return done();
    }
    if (op === 'cmd') {
      if (r.status !== 'active' || !r.game) fail('bad_phase', '진행 중인 경기가 없어요.');
      var t = req.cmd && req.cmd.t;
      // 버전 충돌: 화면이 본 판(ver)이 지금과 다르면 거절하고 최신 화면을 돌려줌
      // (선공 고르기는 자리 확인으로, 방어 응답은 창 번호로 따로 확인 — 동시에 눌러도 되게)
      if (t !== 'pick' && t !== 'respond' && t !== 'ack' && t !== 'resign' && t !== 'emote' && t !== 'bid' && req.ver !== r.game.ver) {
        var e = new Error('화면이 최신이 아니라 다시 불러왔어요.'); e.code = 'conflict'; e.view = roomView(doc, me, now); throw e;
      }
      apply(r.game, seatOf(r, email), req.cmd, now);
      var cs = census(r.game);
      if (!cs.ok) fail('server_error', '카드 수가 맞지 않아 저장하지 않았어요.');
      if (r.game.phase === 'over') finish(doc, now);
      return done();
    }
    fail('bad_request', '알 수 없는 요청이에요.');
  }
  function finish(doc, now) {
    var r = doc.room;
    if (r.status !== 'active') return;
    r.status = 'over'; r.endedAt = now; r.result = 'win';
    var g = r.game;
    if (g && g.winner==null) r.result='draw';
    if (g && g.winner != null) countWin(doc, g.players[g.winner].email, g.players[1 - g.winner].email);
  }
  // 승패 기록(사용자 「승패도 기록하게」 2026-12-19 v6.1): 이메일마다 { w, l } — 끝난 순간 한 번만 셈(기권 포함)
  function countWin(doc, win, lose) {
    var st = doc.stats = doc.stats || {};
    st[win] = st[win] || { w: 0, l: 0 }; st[lose] = st[lose] || { w: 0, l: 0 };
    st[win].w++; st[lose].l++;
  }
  // 기록이 생기기 전에 끝난 경기(지난 경기 목록 · 지금 끝나 있는 방)로 처음 값을 만듦
  function seedStats(doc) {
    var tmp = { stats: {} };
    (doc.past || []).forEach(function (x) {
      if (x.result === 'win' && x.winner) countWin(tmp, x.winner, x.winner === x.host ? x.guest : x.host);
    });
    var r = doc.room, g = r && r.game;
    if (r && r.status === 'over' && g && g.winner != null) countWin(tmp, g.players[g.winner].email, g.players[1 - g.winner].email);
    return tmp.stats;
  }
  function archive(doc, now) {
    var r = doc.room;
    if (!r) return;
    var g = r.game;
    doc.past.push({ id: r.id, host: r.host, guest: r.guest, result: r.result || 'closed', winner: g && g.winner != null ? g.players[g.winner].email : null, at: r.endedAt || now, turns: g && g.turn ? g.turn.n : 0 });
    if (doc.past.length > 30) doc.past.splice(0, doc.past.length - 30);
    doc.room = null;
  }

  return {
    rents:rents, balance:balance, fee:fee, score:score, MODES: MODES, modeOf:modeOf, firstShield: firstShield, RULES: RULES, COLORS: COLORS, COLOR_KEYS: COLOR_KEYS, CARDS: CARDS, ACTIONS: ACTIONS, ATTACKS: ATTACKS,
    cityTypes: cityTypes, roomFor: roomFor, slotFree: slotFree, placeable: placeable, doneCity: doneCity,
    create: create, apply: apply, tick: tick, view: view, census: census, assets: assets,
    levy: levy, tax: tax, stageRule: stageRule, groupRent: groupRent, complete: complete, handle: handle, roomView: roomView,
    split: split, assemble: assemble, mergeView: mergeView, publicGame: publicGame, privateGame: privateGame,
    fxEvent: fxEvent, nextDue: function (doc) { return doc && doc.room && doc.room.game && doc.room.status === 'active' ? nextDue(doc.room.game) : null; },
  };
})();
if (typeof window !== 'undefined') { window.JJ = window.JJ || {}; window.JJ.capitalCore = CapitalCore; }
if (typeof module !== 'undefined' && module.exports) module.exports = CapitalCore;
