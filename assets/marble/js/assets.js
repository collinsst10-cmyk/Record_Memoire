/**
 * CREW MARBLE — 그림 연결표. 게임 규칙 · 화면 코드는 여기서 돌려주는 주소만 씀 → 그림을 바꿀 때 이 파일만 고침
 * 규격(README.md): 미니어처 640x640 투명 WebP, 바닥 중심이 가로 50% · 세로 82%(최종 도시 그림은 받침 너비 448 · 가운데 (320, 440)) / 카드 그림 800x1200
 * 최종 그림이 오면: 같은 자리에 파일을 넣고 READY 에 id 를 적음(카드 · 시네마틱은 READY 에 있을 때만 불러옴)
 * ASSET STUDIO 에서 「내 화면에 적용」한 파일은 이 기기(IndexedDB)에서만 먼저 보임
 */
(function (root) {
  const V = "?v=61";                                    // 그림을 바꾸면 올림(브라우저 캐시)
  const P = root.CM.places.PLACES, TWIN = { customs: "tax" }; // TWIN: 다른 맵에서 같은 그림을 쓰는 칸
  const FOLDER = { city: "cities", nature: "attractions", premium: "attractions", start: "corners", resort: "corners", olympics: "corners", airport: "corners", tax: "specials", casino: "specials", market: "specials", library: "corners", gym: "corners", bus: "specials", chance: "specials", backroom: "corners", tales: "corners", doll: "corners", hand: "specials", freddy: "specials", live: "specials" };
  // 맵마다 다른 돈 그림. 없는 것은 원화 뭉치 그대로. one = 한 뭉치(만원) · coin = 남은 돈 이만큼마다 동전 한 더미 · rich = 금빛 띠지 · 번짐
  //   용원(사용자 2027-01-01 「돈도 바꿔야지. 천원, 동전인데」): 한 뭉치 = 25,000원(500), 많아도 열둘(세 줄 네 층: 더 높으면 뒤의 땅 카드를 가림) · 동전 한 더미 = 4,000원(80). 그림이 오면 네 자리에 주소만 적을 것(규격 assets/marble/README.md)
  const WON = { btn: "ui/dice-button.webp?v=2", gauge: "ui/dice-gauge.webp?v=1", dice: "effects/dice.webp" + V, clock: "board/clock.webp" + V, stack: "effects/cash-stack.webp?v=2", fly: "effects/cash.webp?v=2", icon: "ui/coin.webp?v=1", coins: null, one: 400, most: 32, cents: null, rich: [5000, 10000] };
  // 용원: 큰돈은 천 원 묶음, 천 원이 못 된 나머지는 500원 · 100원 동전(cents = [천 원, 500원, 100원]을 만원 단위로). 동전 그림 coins 는 정면에서 본 둥근 앞면 [500, 100], 없으면 코드로 그림. btn · gauge · dice · clock = 그 맵의 주사위 버튼 · 세기 막대 · 주사위 · 시계(자리와 크기는 모두 같음), bus = 마을버스 네 방향(scene.js 의 drawCar)
  const PURSE = { yongwon: { one: 500, most: 12, cents: [20, 10, 2], stack: "effects/yw-note.webp?v=2", fly: "effects/yw-fly.webp?v=2", coins: ["effects/yw-coin-500.webp?v=1", "effects/yw-coin-100.webp?v=1"], icon: "ui/yw-coin.webp?v=1", btn: "ui/yw-dice-button.webp?v=1", gauge: "ui/yw-dice-gauge.webp?v=1", dice: "effects/yw-dice.webp?v=1", clock: "board/yw-clock.webp?v=1", bus: (k) => `effects/bus-${k}.webp?v=1` },
    horror: { stack: "effects/hz-cash-stack.webp?v=1", fly: "effects/hz-cash.webp?v=1", icon: "ui/hz-coin.webp?v=2", btn: "ui/hz-dice-button.webp?v=2", gauge: "ui/hz-dice-gauge.webp?v=1", dice: "effects/hz-dice.webp?v=1", clock: "board/hz-clock.webp?v=2" } }; // 공포맵: 낡은 지폐 · 뼈 주사위 · 녹슨 쇠(scripts/marble/hzprops.cjs)
  const purse = () => ({ ...WON, ...(root.CM.maps && PURSE[root.CM.maps.now]) });
  const BARE = new Set(["yw-gacha", "yw-claw", "yw-flea", "yw-play", "fish-market", "hz-hand"]), EMPTY = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"; // 미니어처 그림이 없는 특별한 칸
  // 그 칸에 세우는 미니어처(사용자 2027-01-01 「가능한 미니어처 느낌을 많이 활용하자」): cities/{id}/mini.webp 를 넣고 여기에 { id: [판번호, 크기, 바닥 너비(점)] } 를 적으면 섬. 640 정사각 · 투명 · 받침 없이 · 바닥 맨 아래 y = 560 · 가로 가운데 320
  const PROPS = {};
  const LENT = {}, HAUNT = new Set(root.CM.maps ? root.CM.maps.info("horror").sides.flatMap((s) => s.tiles) : []); // 그림이 올 때까지 빌려 쓰는 그림(사용자가 만들 예정): cities/{id}/mini.webp 를 넣고 여기서 지우면 됨
  const hz = () => !!root.CM.maps && root.CM.maps.now === "horror", hzf = (n) => `${n.replace(/([^/]+)$/, hz() ? "hz-$1" : "$1")}.webp`; // 공포맵: 함께 쓰는 그림마다 hz- 로 시작하는 짝이 있음(글자 · 순서 카드 · 무대 · 충격 빛 · 순위 배지)
  const shops = () => !!root.CM.maps && root.CM.maps.now === "yongwon", shop = (lv) => Math.min(lv, 3); // 1 · 2 · 3호점이 있는 맵: 건물 그림은 buildings/store-{1 · 2 · 3}-{자리 색}
  const dir = (id) => FOLDER[P[id].type] + "/" + (TWIN[id] || id);

  // 최종 그림이 들어온 에셋 id. 여기에 없으면 미니어처는 임시 그림(Blender 코드), 카드 · 시네마틱은 화면에서 합성
  // 아직 그림이 없는 직업은 판 위의 말 · 장면에서 다른 직업의 그림을 빌려 씀(고르기 화면은 아이콘). 그림이 들어오면 DRAWN 에 이름만 옮기면 됨
  const DRAWN = ["architect", "investor", "traveler", "strategist", "negotiator", "lawyer", "gambler", "fortuneteller"], LEND = {}, body = (c) => (DRAWN.includes(c) ? c : LEND[c] || DRAWN[0]);
  const at = (c) => (shops() ? "club/" : "") + c; // 용원 맵은 같은 직업 아이디라도 동아리 여덟 명의 그림(characters/club/{직업 아이디}, 사용자가 만든 그림 2027-01-01)
  const READY = new Set([
    ...DRAWN.concat(DRAWN.map((c) => "club/" + c)).flatMap((c) => ["portrait", "full", "token"].map((f) => `characters/${c}/${f}`)),
    ...["shanghai", "taipei", "osaka", "kyoto", "singapore", "tokyo", "istanbul", "athens", "dubai", "sydney", "prague", "vienna", "berlin", "barcelona", "amsterdam", "london", "lucerne", "paris", "new-york", "santorini"].map((c) => `cities/${c}/mini`),"attractions/uyuni/mini","attractions/lofoten/mini","attractions/ryokan/mini","attractions/universal-studios/mini","attractions/disneyland/mini","corners/resort/mini","corners/olympics/mini","corners/start/mini","corners/airport/mini","specials/tax/mini","cities/rome/mini","attractions/jungfrau/mini","specials/casino/mini","attractions/grand-canyon/mini",
    // 소유권 카드 그림 28장(컷신에도 씀)
    ...("attractions/disneyland attractions/grand-canyon attractions/jungfrau attractions/lofoten attractions/ryokan attractions/universal-studios attractions/uyuni cities/amsterdam cities/athens cities/barcelona cities/berlin cities/dubai cities/istanbul cities/kyoto cities/london cities/lucerne cities/new-york cities/osaka cities/paris cities/prague cities/rome cities/santorini cities/shanghai cities/singapore cities/sydney cities/taipei cities/tokyo cities/vienna").split(" ").map((d) => d + "/card"),
    // 찬스카드 32장(앞 30 · 뒤 2). 뽑힌 카드만 불러옴
    ...("travel-grant foreign-investment olympic-tour olympic-host tax-collection world-tour resort-visit hometown payment earthquake blackout yellow-dust epidemic discount-coupon shield resort-escape takeover-coupon "
      + "global-investment jackpot alien-invasion city-swap forced-sale forced-takeover land-grab cash-grab landmark-visit peak-season birthday-party free-build angel back-normal back-gold").split(" ").map((id) => `chance/${id}/art`),
  ]);
  Object.keys(P).forEach((id) => { if (P[id].as && !TWIN[id] && !BARE.has(id)) READY.add(dir(id) + "/mini"); if (P[id].as && P[id].type === "city" && !HAUNT.has(id)) READY.add(dir(id) + "/card"); }); // 용원처럼 maps.js 가 더한 장소. 가게 21곳은 카드 그림도 있음
  // 공포맵: 땅 · SCP 미니어처는 먹선 그림체 말고 입체 모형으로 다시 만드는 중(사용자 2027-01-03). 오기 전에는 빈 건물 · 격리실(scripts/marble/horrorart.py). 그림이 오면 DONE 에 아이디만 적음, 카드는 아직 없음
  const DONE = "juon hz-it annabelle the-nun conjuring train-busan walking-dead daruma red-mask jangsan siren-head dracula diablo jayuro hostel amityville kisaragi inunaki salmokji oksu gonjiam scp-999 scp-049 scp-096 scp-173 scp-682".split(" "); HAUNT.forEach((id) => { const k = P[id].type; if (k === "nature") READY.add(dir(id) + "/mini"); if (!DONE.includes(id) && (k === "city" || k === "nature")) LENT[id] = k === "city" ? "cities/hz-house/mini" : "attractions/hz-cell/mini"; });
  // 그림마다 다른 바닥 중심 · 크기(기본 anchor [.5, .82], scale 1)
  const TUNE = {}; // 그림마다의 크기 · 기준점 보정(용원 모서리는 scripts/marble/cornerart.py 가 그림 안에서 맞춤)
  const CITY_ANCHOR = [.5, .6875];                    // 최종 도시 디오라마: 받침 너비 448 · 받침 가운데 (320, 440)
  // 임시 그림에만 얹는 움직임(최종 그림이 오면 READY 로 저절로 꺼짐 — 계속 쓰려면 KEEP_FX 에). 관광지마다의 특수 효과는 sights.js
  const FX = { "attractions/lofoten": "aurora", "attractions/jungfrau": "train", "attractions/uyuni": "mirror", "attractions/universal-studios": "spin", "corners/start": "petals", "attractions/ryokan": "steam" };
  const KEEP_FX = new Set(["attractions/lofoten", "corners/start"]);

  // 건물 단계 그림(모든 도시 공통 한 벌 · 주인 색 4벌, scripts/marble/buildart.py 로 구움): buildings/{이름}-{자리}.webp. 받침 자리는 도시 미니어처와 같음
  const BUILD = ["land", "airbnb", "boutique-hotel", "grand-hotel"];

  const SEATS = [ // 자리마다 색 · 말
    { name: "파랑", color: "#3d7fd6" }, { name: "빨강", color: "#e2574c" }, { name: "초록", color: "#35a56f" }, { name: "노랑", color: "#e79a1f" },
  ];
  // 팀전이면 같은 팀은 색도 하나(사용자 2026-12-31 「같은 팀이면 같은 팀색 통일하고」): 자리 0 · 2 는 파랑, 1 · 3 은 빨강. 말의 옷 · 건물 · 깃발 · 현황판이 모두 SEATS 와 hue 를 거침
  let teamed = false; const hue = (seat) => (teamed ? seat % 2 : seat), OWN = SEATS.map((x) => x.color);
  SEATS.forEach((x, k) => Object.defineProperty(x, "color", { get: () => OWN[hue(k)], enumerable: true }));
  const over = {}; // 에셋 id → blob 주소(ASSET STUDIO 미리 적용)
  const url = (id, f) => over[id] || f + V;
  const X = {
    dir, READY, SEATS, over, hue, team(on) { teamed = !!on; }, // team: 지금 보여 주는 방 · 경기가 팀전인지
    PIECE: { span: 2.32, anchor: [.5, .7008] }, // 판 위 건물 그림 한 변 = 바닥(마당) 한 변의 몇 배 · 바닥 가운데(scripts/marble/yardart.py)
    PROPS, mini(id) { const pr = PROPS[id]; if (pr) return { id, src: `cities/${id}/mini.webp?v=${pr[0]}`, anchor: [.5, (560 - .27 * pr[2]) / 640], scale: .9 * pr[1], fx: null }; if (BARE.has(id)) return { id, src: EMPTY, anchor: [.5, .82], scale: 1, fx: null }; const a = dir(id) + "/mini", t = TUNE[a] || {}, fin = over[a] || READY.has(a); return { id: a, src: LENT[id] ? LENT[id] + ".webp" + V : url(a, a + ".webp"), anchor: t.anchor || (fin ? CITY_ANCHOR : [.5, .82]), scale: t.scale || 1, fx: fin ? (KEEP_FX.has(dir(id)) ? FX[dir(id)] : null) : FX[dir(id)] }; },
    tile: (id) => (["start", "resort", "olympics", "airport"].includes(id) ? `board/corner-${id}.webp?v=17` : X.mini(id).src), // 판 위 칸에 세울 그림. 세계 여행의 모서리는 판에 맞춰 구운 그림이 따로
    spin: { src: "attractions/universal-studios/spin.webp" + V, cols: 6, frames: 24, size: 256 },
    card(id) { const a = dir(id) + "/card"; return over[a] || READY.has(a) ? url(a, a + ".webp") : null; },
    chance(id) { const a = `chance/${id}/art`; return over[a] || READY.has(a) ? url(a, a + ".webp") : null; }, // 찬스카드 그림 · back-normal · back-gold (2:3, 글자와 테두리 없음)
    pieceFit: () => X.PIECE, // 판 위 작은 건물의 크기 · 바닥 가운데
    piece: (lv, seat) => (hz() && lv ? `buildings/hz-${shop(lv)}-${hue(seat)}.webp` + V : shops() && lv ? `buildings/cut-store-${shop(lv)}-${hue(seat)}.webp` + V : `buildings/cut-${BUILD[lv]}-${hue(seat)}.webp` + V), lawn: "board/lawn.webp" + V, // 판 위 칸에 세우는 그림: 받침을 뗀 건물 · 마당 잔디(scripts/marble/yardart.py)
    building: (id, lv, seat) => (hz() && lv ? `buildings/hz-${shop(lv)}-${hue(seat)}.webp` + V : shops() && lv ? `buildings/store-${shop(lv)}-${hue(seat)}.webp` + V : `buildings/${BUILD[lv]}-${hue(seat)}.webp` + V),
    // 옷을 자리 색으로 물들인 그림(사용자 2026-12-28 「캐릭터도 색이 확실히 구분되게해」, 굽기 scripts/marble/seatart.py). 자리를 넘기면 이것을, 안 넘기면(캐릭터 고르기 · 설명) 원래 옷
    dyed: (char, f, seat) => `characters/${at(body(char))}/seat/${f}-${hue(seat)}.webp` + V,
    portrait(id, seat) { if (seat != null) id = body(id); const a = `characters/${at(id)}/portrait`; if (seat != null && READY.has(a) && !over[a]) return X.dyed(id, "portrait", seat); return over[a] || READY.has(a) ? url(a, a + ".webp") : null; }, // 캐릭터 상반신(1:1) · full 전신(2:3), 투명 바탕
    full(id) { const a = `characters/${at(id)}/full`; return over[a] || READY.has(a) ? url(a, a + ".webp") : null; },
    PAWN_BACK: DRAWN.concat(Object.keys(LEND)), pawnBack: (char) => `characters/${at(body(char))}/token-back.webp` + V, // 걸어 올라갈 때 쓰는 뒷모습. 그림이 들어온 캐릭터 이름만 PAWN_BACK 에 적음
    PAWN_SPAN: Object.fromEntries(DRAWN.concat(Object.keys(LEND)).map((c) => [c, 1.92])), PAWN_ANCHOR: Object.fromEntries(DRAWN.concat(Object.keys(LEND)).map((c) => [c, [.5, .83]])), // 모두 모두 같은 비율의 2등신 말(발끝 자리 · 앞뒤 크기 같음)
    // 장면마다 바꿔 끼우는 그림. 파일을 넣고 여기에 이름을 적으면 쓰임(없으면 full.webp · 글꼴 그대로)
    POSES: { joy: DRAWN, sad: DRAWN }, pose(who, k, seat) { const char = body(who); return !this.POSES[k].includes(char) ? this.full(char) : seat != null ? X.dyed(char, k, seat) : `characters/${at(char)}/${k}.webp` + V; }, // joy = 독점 · 승리 · 시상대, sad = 파산
    WORDS: ["logo", "mono", "broke", "win", "alert", "landmark", "build", "payday"], word(k, text) { return this.WORDS.includes(k) ? `<img class="word word--${k}" src="${k === "payday" && shops() ? "words/yw-payday.webp" : hzf("words/" + k)}${V}" alt="${text}">` : ""; }, // logo · mono · broke · win · alert
    art: (k) => (k === "jackpot" ? X.macauJackpot : hzf("words/" + k) + V), // 글자 그림 하나의 주소: levelup · lv-1~4(레벨 업 장면)
    order: (n) => (hz() ? `board/hz-order-${n}.webp?v=2` : `board/${shops() ? "yw-" : ""}order-${n}.webp`), // 순서 정하기 카드: n = 1~6 또는 back. 용원은 동네 그림(굽기 scripts/marble/orderart.py)
    fx: hzf, vic: () => (shops() ? " is-yw" : ""), // 승리 화면 배경: 용원은 신항(css/victory.css)
    logo() { return `<h1 class="logo${this.WORDS.includes("logo") ? " is-art" : ""}">${this.word("logo", "CREW MARBLE") || "<span>CREW</span><span>MARBLE</span>"}</h1>`; },
    crew: at, pawn: (char) => `characters/${at(body(char))}/token.webp` + V, // 판 위의 말. 사람 구분은 자리 색 옷(dyed) + 발밑 고리(scene.js)
    rank: (n) => (hz() ? `rank/hz-${n}.webp` + V : url(`rank/${n}`, `rank/${n}.webp`)), // 순위 배지 1~4(메달 가운데 50% · 58%, 숫자는 화면이 얹음)
    face: (seat, char) => (char && X.portrait(char, seat) ? `<img class="is-face" src="${X.portrait(char, seat)}" alt="">` : `<b class="is-seat">${seat + 1}</b>`), // 동그라미 · 네모 칸 안의 얼굴. 캐릭터를 고르기 전에는 자리 번호
    frames: "effects/frames.webp" + V, // 배수 칸의 통짜 테두리 네 장. 사용자 그림, scripts/marble/frameart.py
    aurora: "effects/aurora.webp" + V, chanceTile: "board/tile-chance.webp" + V, macauTile: "board/tile-macau.webp" + V, natureTile: "board/nature-tile.webp" + V, themeTile: "board/theme-tile.webp" + V, macauStage: "board/macau-stage.webp" + V, macauButtons: "board/macau-buttons.webp" + V, macauWords: "board/macau-words.webp" + V, macauJackpot: "board/macau-jackpot.webp" + V, taxTile: "board/tile-tax.webp" + V, tileRim: "board/tile-rim.webp" + V, get cash() { return purse().fly; }, get cashStack() { return purse().stack; }, /* 원화 지폐 뭉치: 도는 모습 16칸 · 누운 뭉치 두 방향. scripts/marble/cash.py */ deck: { stack: "board/chance-deck.webp" + V, tray: "board/chance-tray.webp" + V, full: 45 }, clock: "board/clock.webp" + V,
    hot: { flame: "effects/hot-flame.webp" + V, emblem: "effects/hot-emblem.webp" + V, get town() { return shops() ? { badge: "effects/yw-hot-emblem.webp?v=1", stage: "board/stage-yw-hot.webp?v=1" } : {}; } }, // 인기 여행지: 날아가는 불꽃 · 발표 문장
    board: { src: "board/board.webp" + V, ppu: 150, origin: [1440, 862] },
    base: { src: "board/base.webp?v=20261229-base", ppu: 89.25, origin: [1360, 733.1], half: 9.35, back: 1.5, low: .74 }, // 게임판 받침(사용자 제작). half 가운데에서 변까지 칸 수 · back 뒤쪽 두 변을 더 넓힌 칸 수(위쪽 두 자리의 돈 · 카드 자리) · low 판 옆면만큼 아래
    plane: "effects/plane.webp" + V, planeBack: "effects/plane-back.webp" + V, PLANE_AT: { plane: [.57, .55], "plane-back": [.57, .47] }, /* 동체 한가운데 */ dice: { src: "effects/dice.webp" + V, size: 256 }, diceFace: "effects/dice-face.webp" + V,
    // ASSET STUDIO 가 이 기기에 넣어 둔 파일 불러오기
    async local() {
      if (localStorage.getItem("cm.studio.apply") !== "1") return;
      try { (await X.files()).forEach((f) => { over[f.id] = URL.createObjectURL(f.blob); }); } catch (e) {}
    },
    db() { return new Promise((ok, no) => { const q = indexedDB.open("crew-marble-studio", 1); q.onupgradeneeded = () => q.result.createObjectStore("files", { keyPath: "id" }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); },
    async files() { const d = await X.db(); return new Promise((ok, no) => { const q = d.transaction("files").objectStore("files").getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); },
  };
  X.purse = purse;
  // 현황판의 돈 아이콘 · 날아가는 돈(css 의 --coin · --fly)도 지금 맵의 그림으로
  let worn = ""; const dress = () => { const w = purse(), key = ["icon", "fly", "btn", "gauge"], k = key.map((x) => w[x]).join(); if (k === worn) return; worn = k; document.documentElement.classList.toggle("is-sea", shops()); const c = document.documentElement.style; ["--coin", "--fly", "--dice-btn", "--dice-gauge"].forEach((n, i) => { const u = w[key[i]]; u === WON[key[i]] ? c.removeProperty(n) : c.setProperty(n, `url("${new URL(u, location.href).href}")`); }); }; document.addEventListener("cm:plates", dress);
  root.CM.assets = X;
})(globalThis);
