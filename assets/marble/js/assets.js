/**
 * CREW MARBLE — 그림 연결표. 게임 규칙 · 화면 코드는 여기서 돌려주는 주소만 씀 → 그림을 바꿀 때 이 파일만 고침
 * 규격(README.md): 미니어처 640x640 투명 WebP, 바닥 중심이 가로 50% · 세로 82%(최종 도시 그림은 받침 너비 448 · 가운데 (320, 440)) / 카드 그림 800x1200 / 컷신은 소유권 카드 그림을 같이 씀(cine.webp 1600x900 이 있으면 그것 먼저, 영상 없음 — 움직임은 cards.js 의 cine)
 * 최종 그림이 오면: 같은 자리에 파일을 넣고 READY 에 id 를 적음(카드 · 시네마틱은 READY 에 있을 때만 불러옴)
 * ASSET STUDIO 에서 「내 화면에 적용」한 파일은 이 기기(IndexedDB)에서만 먼저 보임
 */
(function (root) {
  const V = "?v=10";                                    // 그림을 바꾸면 올림(브라우저 캐시)
  const P = root.CM.places.PLACES;
  const FOLDER = { city: "cities", nature: "attractions", premium: "attractions", start: "corners", resort: "corners", olympics: "corners", airport: "corners", tax: "specials", casino: "specials", chance: "specials" };
  const dir = (id) => FOLDER[P[id].type] + "/" + id;

  // 최종 그림이 들어온 에셋 id. 여기에 없으면 미니어처는 임시 그림(Blender 코드), 카드 · 시네마틱은 화면에서 합성
  const READY = new Set([
    ...["architect", "investor", "traveler", "strategist"].flatMap((c) => ["portrait", "full", "token"].map((f) => `characters/${c}/${f}`)),
    ...["shanghai", "taipei", "osaka", "kyoto", "singapore", "tokyo", "istanbul", "athens", "dubai", "sydney", "prague", "vienna", "berlin", "barcelona", "amsterdam", "london", "lucerne", "paris", "new-york", "santorini"].map((c) => `cities/${c}/mini`),"attractions/uyuni/mini","attractions/lofoten/mini","attractions/ryokan/mini","attractions/universal-studios/mini","attractions/disneyland/mini","corners/resort/mini","corners/olympics/mini","corners/start/mini","corners/airport/mini","specials/tax/mini","cities/rome/mini","attractions/jungfrau/mini","specials/casino/mini","attractions/grand-canyon/mini",
    // 소유권 카드 그림 28장(컷신에도 씀)
    ...("attractions/disneyland attractions/grand-canyon attractions/jungfrau attractions/lofoten attractions/ryokan attractions/universal-studios attractions/uyuni cities/amsterdam cities/athens cities/barcelona cities/berlin cities/dubai cities/istanbul cities/kyoto cities/london cities/lucerne cities/new-york cities/osaka cities/paris cities/prague cities/rome cities/santorini cities/shanghai cities/singapore cities/sydney cities/taipei cities/tokyo cities/vienna").split(" ").map((d) => d + "/card"),
    // 찬스카드 26장(앞 24 · 뒤 2). 뽑힌 카드만 불러옴
    ...("travel-grant foreign-investment olympic-tour olympic-host tax-collection world-tour resort-visit hometown payment earthquake blackout yellow-dust epidemic discount-coupon shield resort-escape takeover-coupon "
      + "global-investment jackpot alien-invasion city-swap forced-sale forced-takeover angel back-normal back-gold").split(" ").map((id) => `chance/${id}/art`),
  ]);
  // 그림마다 다른 바닥 중심 · 크기(기본 anchor [.5, .82], scale 1)
  const TUNE = {};
  const CITY_ANCHOR = [.5, .6875];                    // 최종 도시 디오라마: 받침 너비 448 · 받침 가운데 (320, 440)
  // 임시 그림에만 얹는 움직임(최종 그림이 오면 READY 로 저절로 꺼짐 — 계속 쓰려면 KEEP_FX 에)
  const FX = { "attractions/lofoten": "aurora", "attractions/jungfrau": "train", "attractions/uyuni": "mirror", "attractions/universal-studios": "spin", "corners/start": "petals", "attractions/ryokan": "steam" };
  const KEEP_FX = new Set(["attractions/lofoten", "corners/start", "attractions/ryokan"]);

  // 건물 그림 묶음(나라별 건축 양식 · 주인 색 4벌, scripts/marble/models.py 에서 구움): buildings/{묶음}/{이름}-{자리}.webp. 도시를 다른 묶음으로 옮기려면 아래 한 줄만
  const BUILD_SETS = { asia: "shanghai taipei osaka kyoto tokyo", europe: "prague vienna berlin amsterdam paris london lucerne", medi: "istanbul athens rome barcelona santorini", modern: "singapore dubai sydney new-york" };
  const CITY_SET = {}; Object.entries(BUILD_SETS).forEach(([k, v]) => v.split(" ").forEach((c) => { CITY_SET[c] = k; }));
  const BUILD = ["", "airbnb", "boutique-hotel", "grand-hotel"];

  const SEATS = [ // 자리마다 색 · 말
    { name: "파랑", color: "#3d7fd6" }, { name: "빨강", color: "#e2574c" }, { name: "초록", color: "#35a56f" }, { name: "노랑", color: "#e79a1f" },
  ];
  const over = {}; // 에셋 id → blob 주소(ASSET STUDIO 미리 적용)
  const url = (id, f) => over[id] || f + V;
  const X = {
    dir, READY, SEATS, over,
    mini(id) { const a = dir(id) + "/mini", t = TUNE[a] || {}, fin = over[a] || READY.has(a); return { id: a, src: url(a, a + ".webp"), anchor: t.anchor || (fin ? CITY_ANCHOR : [.5, .82]), scale: t.scale || 1, fx: fin ? (KEEP_FX.has(dir(id)) ? FX[dir(id)] : null) : FX[dir(id)] }; },
    spin: { src: "attractions/universal-studios/spin.webp" + V, cols: 6, frames: 24, size: 256 },
    card(id) { const a = dir(id) + "/card"; return over[a] || READY.has(a) ? url(a, a + ".webp") : null; },
    cine(id) { const v = dir(id) + "/cine"; return over[v] || READY.has(v) ? { src: url(v, v + ".webp") } : X.card(id) ? { src: X.card(id), tall: true } : null; },
    chance(id) { const a = `chance/${id}/art`; return over[a] || READY.has(a) ? url(a, a + ".webp") : null; }, // 찬스카드 그림 · back-normal · back-gold (2:3, 글자와 테두리 없음)
    building: (id, lv, seat) => `buildings/${CITY_SET[id] || "modern"}/${BUILD[lv]}-${seat}.webp` + V,
    portrait(id) { const a = `characters/${id}/portrait`; return over[a] || READY.has(a) ? url(a, a + ".webp") : null; }, // 캐릭터 상반신(1:1) · full 전신(2:3), 투명 바탕
    full(id) { const a = `characters/${id}/full`; return over[a] || READY.has(a) ? url(a, a + ".webp") : null; },
    PAWN_BACK: ["architect", "investor", "traveler", "strategist"], pawnBack: (char) => `characters/${char}/token-back.webp` + V, // 걸어 올라갈 때 쓰는 뒷모습. 그림이 들어온 캐릭터 이름만 PAWN_BACK 에 적음
    pawn: (char) => `characters/${char}/token.webp` + V, // 판 위의 말. 사람 구분은 받침 둘레의 자리 색 고리(scene.js)
    face: (seat, char) => (char && X.portrait(char) ? `<img class="is-face" src="${X.portrait(char)}" alt="">` : `<b class="is-seat">${seat + 1}</b>`), // 동그라미 · 네모 칸 안의 얼굴. 캐릭터를 고르기 전에는 자리 번호
    token: (seat, back) => `characters/${seat}-${back ? "back" : "front"}.webp` + V,
    board: { src: "board/board.webp" + V, ppu: 150, origin: [1440, 862] },
    plane: "effects/plane.webp" + V, dice: { src: "effects/dice.webp" + V, size: 160 },
    // 소리: 사이트가 이미 가진 실제 녹음(Kenney CC0, assets/audio/capital/README.md)을 함께 씀. 바꾸려면 audio/ 에 넣고 주소만 고침
    sound: Object.fromEntries(Object.entries({ dice: "chips-2", hop: "place-2", buy: "stamp", build: "wood-heavy-1", coin: "coins-in", pay: "coins-out", card: "slide-2", flip: "paper", good: "sparkle", bad: "jingle-warn", mono: "jingle-set", win: "jingle-win", lose: "jingle-lose", turn: "bell", tap: "tick", fly: "fan", landmark: "jingle-start" }).map(([k, f]) => [k, "../audio/capital/sfx/" + f + ".mp3"])),
    // ASSET STUDIO 가 이 기기에 넣어 둔 파일 불러오기
    async local() {
      if (localStorage.getItem("cm.studio.apply") !== "1") return;
      try { (await X.files()).forEach((f) => { over[f.id] = URL.createObjectURL(f.blob); }); } catch (e) {}
    },
    db() { return new Promise((ok, no) => { const q = indexedDB.open("crew-marble-studio", 1); q.onupgradeneeded = () => q.result.createObjectStore("files", { keyPath: "id" }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); },
    async files() { const d = await X.db(); return new Promise((ok, no) => { const q = d.transaction("files").objectStore("files").getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); },
  };
  root.CM.assets = X;
})(globalThis);
