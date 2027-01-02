/**
 * CREW MARBLE — 그림 연결표. 게임 규칙 · 화면 코드는 여기서 돌려주는 주소만 씀 → 그림을 바꿀 때 이 파일만 고침
 * 규격(README.md): 미니어처 640x640 투명 WebP, 바닥 중심이 가로 50% · 세로 82%(최종 도시 그림은 받침 너비 448 · 가운데 (320, 440)) / 카드 그림 800x1200
 * 최종 그림이 오면: 같은 자리에 파일을 넣고 READY 에 id 를 적음(카드 · 시네마틱은 READY 에 있을 때만 불러옴)
 * ASSET STUDIO 에서 「내 화면에 적용」한 파일은 이 기기(IndexedDB)에서만 먼저 보임
 */
(function (root) {
  const V = "?v=59";                                    // 그림을 바꾸면 올림(브라우저 캐시)
  const P = root.CM.places.PLACES, TWIN = { customs: "tax" }; // TWIN: 다른 맵에서 같은 그림을 쓰는 칸
  const FOLDER = { city: "cities", nature: "attractions", premium: "attractions", start: "corners", resort: "corners", olympics: "corners", airport: "corners", tax: "specials", casino: "specials", market: "specials", scope: "corners", swing: "corners", voyager: "corners", library: "corners", gym: "corners", bus: "specials", chance: "specials" };
  // 맵마다 다른 돈 그림. 없는 것은 원화 뭉치 그대로. one = 한 뭉치(만원) · coin = 남은 돈 이만큼마다 동전 한 더미 · rich = 금빛 띠지(plain 이면 띠지 없음) · 번짐
  //   용원(사용자 2027-01-01 「돈도 바꿔야지. 천원, 동전인데」): 한 뭉치 = 25,000원(500), 많아도 열둘(세 줄 네 층: 더 높으면 뒤의 땅 카드를 가림) · 동전 한 더미 = 4,000원(80). 그림이 오면 네 자리에 주소만 적을 것(규격 assets/marble/README.md)
  const WON = { btn: "ui/dice-button.webp?v=2", gauge: "ui/dice-gauge.webp?v=1", dice: "effects/dice.webp" + V, clock: "board/clock.webp" + V, stack: "effects/cash-stack.webp?v=2", fly: "effects/cash.webp?v=2", icon: "ui/coin.webp?v=1", coins: null, one: 400, most: 32, cents: null, rich: [5000, 10000] };
  // 용원: 큰돈은 천 원 묶음, 천 원이 못 된 나머지는 500원 · 100원 동전(cents = [천 원, 500원, 100원]을 만원 단위로). 동전 그림 coins 는 정면에서 본 둥근 앞면 [500, 100], 없으면 코드로 그림. btn · gauge · dice · clock = 그 맵의 주사위 버튼 · 세기 막대 · 주사위 · 시계(자리와 크기는 모두 같음), bus = 마을버스 네 방향(scene.js 의 drawCar)
  const PURSE = { yongwon: { one: 500, most: 12, cents: [20, 10, 2], stack: "effects/yw-note.webp?v=2", fly: "effects/yw-fly.webp?v=2", coins: ["effects/yw-coin-500.webp?v=1", "effects/yw-coin-100.webp?v=1"], icon: "ui/yw-coin.webp?v=1", btn: "ui/yw-dice-button.webp?v=1", gauge: "ui/yw-dice-gauge.webp?v=1", dice: "effects/yw-dice.webp?v=1", clock: "board/yw-clock.webp?v=1", bus: (k) => `effects/bus-${k}.webp?v=1` }, space: { one: 500, most: 12, stack: "effects/sp-stack.webp?v=2", fly: "effects/sp-fly.webp?v=2", icon: "ui/sp-coin.webp?v=2", plain: true, btn: "ui/sp-dice-button.webp?v=3", gauge: "ui/sp-dice-gauge.webp?v=2", dice: "effects/sp-dice.webp?v=2", clock: "board/sp-clock.webp?v=2" } };
  const purse = () => ({ ...WON, ...(root.CM.maps && PURSE[root.CM.maps.now]) });
  const BARE = new Set(["yw-gacha", "yw-claw", "yw-flea", "yw-play", "fish-market", "sp-quiz", "sp-meteor", "sp-worm1", "sp-worm2", "sp-dim", "sp-rose", "sp-farm", "sp-train", "sp-wreck"]), EMPTY = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"; // 미니어처 그림이 없는 특별한 칸
  // 그 칸에 세우는 미니어처(사용자 2027-01-01 「가능한 미니어처 느낌을 많이 활용하자」): cities/{id}/mini.webp 를 넣고 여기에 { id: [판번호, 크기, 바닥 너비(점)] } 를 적으면 섬. 640 정사각 · 투명 · 받침 없이 · 바닥 맨 아래 y = 560 · 가로 가운데 320
  const PROPS = {};
  const LENT = {}; // 그림이 올 때까지 빌려 쓰는 그림(사용자가 만들 예정): cities/{id}/mini.webp 를 넣고 여기서 지우면 됨
  const sky = (lv, seat) => root.CM.maps && root.CM.maps.now === "space" && lv > 0 && `buildings/sp-${Math.min(lv, 3)}-${hue(seat)}.webp?v=1`; // 우주맵의 탐사선 · 관측 기지 · 우주 도시(임시 그림)
  const shops = () => !!root.CM.maps && root.CM.maps.now === "yongwon", shop = (lv) => Math.min(lv, 3); // 1 · 2 · 3호점이 있는 맵: 건물 그림은 buildings/store-{1 · 2 · 3}-{자리 색}
  const dir = (id) => FOLDER[P[id].type] + "/" + (TWIN[id] || id);

  // 최종 그림이 들어온 에셋 id. 여기에 없으면 미니어처는 임시 그림(Blender 코드), 카드 · 시네마틱은 화면에서 합성
  // 아직 그림이 없는 직업은 판 위의 말 · 장면에서 다른 직업의 그림을 빌려 씀(고르기 화면은 아이콘). 그림이 들어오면 DRAWN 에 이름만 옮기면 됨
  const DRAWN = ["architect", "investor", "traveler", "strategist", "negotiator", "lawyer", "gambler", "fortuneteller"], LEND = {}, body = (c) => (DRAWN.includes(c) ? c : LEND[c] || DRAWN[0]);
  // 우주맵: 투명 헬멧을 쓴 말(token · token-back)과 기뻐하는 모습(joy)은 characters/space/{직업 아이디}(캡컷 우주복 그림 2027-01-02). 얼굴 · 전신 · 슬픈 모습도 같은 폴더
  const suit = () => !!root.CM.maps && root.CM.maps.now === "space", HELM = /^token|^joy|^portrait|^full|^sad/, at = (c, f) => (shops() ? "club/" : suit() && f && HELM.test(f) ? "space/" : "") + c; // 용원 맵은 같은 직업 아이디라도 동아리 여덟 명의 그림(characters/club/{직업 아이디}, 사용자가 만든 그림 2027-01-01)
  const READY = new Set([
    ...DRAWN.concat(DRAWN.map((c) => "club/" + c), DRAWN.map((c) => "space/" + c)).flatMap((c) => ["portrait", "full", "token"].map((f) => `characters/${c}/${f}`)),
    ...["shanghai", "taipei", "osaka", "kyoto", "singapore", "tokyo", "istanbul", "athens", "dubai", "sydney", "prague", "vienna", "berlin", "barcelona", "amsterdam", "london", "lucerne", "paris", "new-york", "santorini"].map((c) => `cities/${c}/mini`),"attractions/uyuni/mini","attractions/lofoten/mini","attractions/ryokan/mini","attractions/universal-studios/mini","attractions/disneyland/mini","corners/resort/mini","corners/olympics/mini","corners/start/mini","corners/airport/mini","specials/tax/mini","cities/rome/mini","attractions/jungfrau/mini","specials/casino/mini","attractions/grand-canyon/mini",
    // 소유권 카드 그림 28장(컷신에도 씀)
    ...("attractions/disneyland attractions/grand-canyon attractions/jungfrau attractions/lofoten attractions/ryokan attractions/universal-studios attractions/uyuni cities/amsterdam cities/athens cities/barcelona cities/berlin cities/dubai cities/istanbul cities/kyoto cities/london cities/lucerne cities/new-york cities/osaka cities/paris cities/prague cities/rome cities/santorini cities/shanghai cities/singapore cities/sydney cities/taipei cities/tokyo cities/vienna").split(" ").map((d) => d + "/card"),
    // 찬스카드 32장(앞 30 · 뒤 2). 뽑힌 카드만 불러옴
    ...("travel-grant foreign-investment olympic-tour olympic-host tax-collection world-tour resort-visit hometown payment earthquake blackout yellow-dust epidemic discount-coupon shield resort-escape takeover-coupon "
      + "global-investment jackpot alien-invasion city-swap forced-sale forced-takeover land-grab cash-grab landmark-visit peak-season birthday-party free-build angel back-normal back-gold").split(" ").map((id) => `chance/${id}/art`),
  ]);
  Object.keys(P).forEach((id) => { if (P[id].as && !TWIN[id] && !BARE.has(id)) READY.add(dir(id) + "/mini"); if (P[id].as && P[id].type === "city") READY.add(dir(id) + "/card"); }); // 용원처럼 maps.js 가 더한 장소. 가게 21곳은 카드 그림도 있음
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
    piece: (lv, seat) => sky(lv, seat) || (shops() && lv ? `buildings/cut-store-${shop(lv)}-${hue(seat)}.webp` + V : `buildings/cut-${BUILD[lv]}-${hue(seat)}.webp` + V), lawn: "board/lawn.webp" + V, // 판 위 칸에 세우는 그림: 받침을 뗀 건물 · 마당 잔디(scripts/marble/yardart.py)
    building: (id, lv, seat) => sky(lv, seat) || (root.CM.maps && root.CM.maps.now === "space" && lv === 0 && `buildings/sp-0-${hue(seat)}.webp?v=2`) || (shops() && lv ? `buildings/store-${shop(lv)}-${hue(seat)}.webp` + V : `buildings/${BUILD[lv]}-${hue(seat)}.webp` + V),
    // 옷을 자리 색으로 물들인 그림(사용자 2026-12-28 「캐릭터도 색이 확실히 구분되게해」, 굽기 scripts/marble/seatart.py). 자리를 넘기면 이것을, 안 넘기면(캐릭터 고르기 · 설명) 원래 옷
    dyed: (char, f, seat) => `characters/${at(body(char), f)}/seat/${f}-${hue(seat)}.webp` + V,
    portrait(id, seat) { if (seat != null) id = body(id); const a = `characters/${at(id, "portrait")}/portrait`; if (seat != null && READY.has(a) && !over[a]) return X.dyed(id, "portrait", seat); return over[a] || READY.has(a) ? url(a, a + ".webp") : null; }, // 캐릭터 상반신(1:1) · full 전신(2:3), 투명 바탕
    full(id) { const a = `characters/${at(id, "full")}/full`; return over[a] || READY.has(a) ? url(a, a + ".webp") : null; },
    PAWN_BACK: DRAWN.concat(Object.keys(LEND)), pawnBack: (char) => `characters/${at(body(char), "token")}/token-back.webp` + V, // 걸어 올라갈 때 쓰는 뒷모습. 그림이 들어온 캐릭터 이름만 PAWN_BACK 에 적음
    PAWN_SPAN: Object.fromEntries(DRAWN.concat(Object.keys(LEND)).map((c) => [c, 1.92])), PAWN_ANCHOR: Object.fromEntries(DRAWN.concat(Object.keys(LEND)).map((c) => [c, [.5, .83]])), // 모두 모두 같은 비율의 2등신 말(발끝 자리 · 앞뒤 크기 같음)
    // 장면마다 바꿔 끼우는 그림. 파일을 넣고 여기에 이름을 적으면 쓰임(없으면 full.webp · 글꼴 그대로)
    POSES: { joy: DRAWN, sad: DRAWN }, pose(who, k, seat) { const char = body(who); return !this.POSES[k].includes(char) ? this.full(char) : seat != null ? X.dyed(char, k, seat) : `characters/${at(char, k)}/${k}.webp` + V; }, // joy = 독점 · 승리 · 시상대, sad = 파산
    WORDS: ["logo", "mono", "broke", "win", "alert", "landmark", "build", "payday"], word(k, text) { return this.WORDS.includes(k) ? `<img class="word word--${k}" src="words/${k}.webp${V}" alt="${text}">` : ""; }, // logo · mono · broke · win · alert
    art: (k) => (k === "jackpot" ? X.macauJackpot : `words/${k}.webp` + V), // 글자 그림 하나의 주소: levelup · lv-1~4(레벨 업 장면)
    logo() { return `<h1 class="logo${this.WORDS.includes("logo") ? " is-art" : ""}">${this.word("logo", "CREW MARBLE") || "<span>CREW</span><span>MARBLE</span>"}</h1>`; },
    crew: (c) => at(c, "token"), pawn: (char) => `characters/${at(body(char), "token")}/token.webp` + V, // 판 위의 말. 사람 구분은 자리 색 옷(dyed) + 발밑 고리(scene.js)
    rank: (n) => (suit() ? `rank/sp-${n}.webp?v=1` : url(`rank/${n}`, `rank/${n}.webp`)), // 순위 배지 1~4(메달 가운데 50% · 58%, 숫자는 화면이 얹음)
    face: (seat, char) => (char && X.portrait(char, seat) ? `<img class="is-face" src="${X.portrait(char, seat)}" alt="">` : `<b class="is-seat">${seat + 1}</b>`), // 동그라미 · 네모 칸 안의 얼굴. 캐릭터를 고르기 전에는 자리 번호
    frames: "effects/frames.webp" + V, // 배수 칸의 통짜 테두리 네 장. 사용자 그림, scripts/marble/frameart.py
    aurora: "effects/aurora.webp" + V, chanceTile: "board/tile-chance.webp" + V, macauTile: "board/tile-macau.webp" + V, natureTile: "board/nature-tile.webp" + V, themeTile: "board/theme-tile.webp" + V, macauStage: "board/macau-stage.webp" + V, macauButtons: "board/macau-buttons.webp" + V, macauWords: "board/macau-words.webp" + V, macauJackpot: "board/macau-jackpot.webp" + V, taxTile: "board/tile-tax.webp" + V, tileRim: "board/tile-rim.webp" + V, get cash() { return purse().fly; }, get cashStack() { return purse().stack; }, /* 원화 지폐 뭉치: 도는 모습 16칸 · 누운 뭉치 두 방향. scripts/marble/cash.py */ deck: { stack: "board/chance-deck.webp" + V, tray: "board/chance-tray.webp" + V, full: 45 }, clock: "board/clock.webp" + V,
    hot: { flame: "effects/hot-flame.webp" + V, emblem: "effects/hot-emblem.webp" + V, get town() { return shops() ? { badge: "effects/yw-hot-emblem.webp?v=1", stage: "board/stage-yw-hot.webp?v=1" } : {}; } }, // 인기 여행지: 날아가는 불꽃 · 발표 문장
    board: { src: "board/board.webp" + V, ppu: 150, origin: [1440, 862] },
    base: { src: "board/base.webp?v=20261229-base", ppu: 89.25, origin: [1360, 733.1], half: 9.35, back: 1.5, low: .74 }, // 게임판 받침(사용자 제작). half 가운데에서 변까지 칸 수 · back 뒤쪽 두 변을 더 넓힌 칸 수(위쪽 두 자리의 돈 · 카드 자리) · low 판 옆면만큼 아래
    get plane() { return suit() ? "effects/sp-rocket.webp?v=2" : "effects/plane.webp" + V; }, get planeBack() { return suit() ? "effects/sp-rocket-back.webp?v=2" : "effects/plane-back.webp" + V; }, PLANE_AT: { plane: [.57, .55], "plane-back": [.57, .47] }, /* 동체 한가운데 */ dice: { src: "effects/dice.webp" + V, size: 256 }, diceFace: "effects/dice-face.webp" + V,
    // ASSET STUDIO 가 이 기기에 넣어 둔 파일 불러오기
    async local() {
      if (localStorage.getItem("cm.studio.apply") !== "1") return;
      try { (await X.files()).forEach((f) => { over[f.id] = URL.createObjectURL(f.blob); }); } catch (e) {}
    },
    db() { return new Promise((ok, no) => { const q = indexedDB.open("crew-marble-studio", 1); q.onupgradeneeded = () => q.result.createObjectStore("files", { keyPath: "id" }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); },
    async files() { const d = await X.db(); return new Promise((ok, no) => { const q = d.transaction("files").objectStore("files").getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); },
  };
  X.purse = purse;
  // 맵마다 다른 화면 그림: 적힌 것만 바꿔 씀(적히지 않은 그림과 다른 맵은 그대로). css 에서 쓰는 배경은 css/space.css
  const SKIN = { space: { "board/mono-stage.webp": "board/sp-mono.webp?v=2", "board/broke-stage.webp": "board/sp-broke.webp?v=2", "board/landmark-stage.webp": "board/sp-landmark.webp?v=2", "board/stage-lead.webp": "board/sp-lead.webp?v=2", "board/victory.webp": "board/sp-victory.webp?v=2", "board/order-back.webp": "board/sp-order-back.webp?v=2", "board/set-frame.webp": "board/sp-set-frame.webp?v=1", "effects/impact.webp": "effects/sp-impact.webp", "effects/impact-dust.webp": "effects/sp-impact-dust.webp" } };
  for (let n = 1; n < 7; n++) SKIN.space[`board/order-${n}.webp`] = `board/sp-order-${n}.webp`; // 1 수성 ~ 6 토성: 태양에서 가까운 차례
  /* 우주맵에서 아직 코드로 그리는 것들의 그림 자리. 그림이 오면 여기에 { 이름: "파일?v=1" } 만 적으면 그 자리에 나오고, 안 적힌 것은 코드 그림 그대로
     flag 깃발 · film-worm1 film-worm2 film-dim film-rose film-farm film-train film-wreck 영화 칸 바닥 · show-(같은 이름) 영화 칸의 창 · floor-a1~d2 floor-quiz floor-meteor 칸 바닥 · info-(칸 종류) 그 칸을 눌렀을 때의 설명 창 · alien-1~3 외계 생물(처음 · 배부름 · 떠남) · cover 탐사 기록장
     크기 · 여백은 docs/marble/우주맵_그림자리.md */
  const SLOT = { space: { "film-rose": "board/sp-film-rose.webp?v=1", "film-train": "board/sp-film-train.webp?v=1", "film-farm": "board/sp-film-farm.webp?v=1", "show-rose": "board/sp-show-rose.webp?v=1", "show-train": "board/sp-show-train.webp?v=1", "show-farm0": "board/sp-show-farm0.webp?v=1", "show-farm1": "board/sp-show-farm1.webp?v=1", "show-farm2": "board/sp-show-farm2.webp?v=1", "show-farm3": "board/sp-show-farm3.webp?v=1", "show-farm4": "board/sp-show-farm4.webp?v=1", "flag": "ui/sp-flag.webp?v=1", "dock": "board/sp-dock.webp?v=1", "film-worm1": "board/sp-film-worm1.webp?v=1", "film-worm2": "board/sp-film-worm2.webp?v=1", "film-dim": "board/sp-film-dim.webp?v=1", "film-wreck": "board/sp-film-wreck.webp?v=1", "show-wreck": "board/sp-show-wreck.webp?v=1", "show-worm1": "board/sp-film-worm1.webp?v=1", "show-worm2": "board/sp-film-worm2.webp?v=1", "show-dim": "board/sp-film-dim.webp?v=1", "alien-1": "board/sp-alien-1.webp?v=1", "alien-2": "board/sp-alien-2.webp?v=1", "alien-3": "board/sp-alien-3.webp?v=1", "info-meteor": "board/sp-scene-meteor.webp?v=1", body: "board/sp-body.webp?v=2", center: "board/sp-center.webp?v=1", "floor-a1": "board/sp-floor-a1.webp?v=1", "floor-a2": "board/sp-floor-a2.webp?v=1", "floor-b1": "board/sp-floor-b1.webp?v=1", "floor-b2": "board/sp-floor-b2.webp?v=1", "floor-c1": "board/sp-floor-c1.webp?v=1", "floor-c2": "board/sp-floor-c2.webp?v=1", "floor-d1": "board/sp-floor-d1.webp?v=1", "floor-d2": "board/sp-floor-d2.webp?v=1", "floor-quiz": "board/sp-floor-quiz.webp?v=1", "floor-meteor": "board/sp-floor-meteor.webp?v=1" } }; X.slot = (k) => (SLOT[root.CM.maps && root.CM.maps.now] || {})[k] || null;
  X.skin = (src) => (SKIN[root.CM.maps && root.CM.maps.now] || {})[src] || src;
  // 현황판의 돈 아이콘 · 날아가는 돈(css 의 --coin · --fly)도 지금 맵의 그림으로
  const CM0 = root.CM; let worn = "", warm = 0; const dress = () => { document.documentElement.classList.toggle("is-sea", CM0.maps.now !== "world"); document.documentElement.classList.toggle("is-space", CM0.maps.now === "space"); if (CM0.maps.now === "space" && !warm) { warm = setTimeout(() => CM0.board.TILES.forEach((t) => { const u = CM0.assets.card(t.id); if (u) new Image().src = u; }), 2500); } /* 발견 카드의 그림을 미리 받아 둠(스물한 장, 모두 350KB) */ const w = purse(), key = ["icon", "fly", "btn", "gauge"], k = key.map((x) => w[x]).join(); if (k === worn) return; worn = k; const c = document.documentElement.style; ["--coin", "--fly", "--dice-btn", "--dice-gauge"].forEach((n, i) => { const u = w[key[i]]; u === WON[key[i]] ? c.removeProperty(n) : c.setProperty(n, `url("${new URL(u, location.href).href}")`); }); }; document.addEventListener("cm:plates", dress);
  root.CM.assets = X;
})(globalThis);
