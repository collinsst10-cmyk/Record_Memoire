/**
 * 대표 메뉴 일러스트 (여행 계획 › 맛집탐방, 사용자 요청 2026-11-29)
 * ---------------------------------------------------------
 * 그림: assets/img/menu/<키>.webp — 사용자가 준비한 수채화(투명 배경). 코드로 그리지 않음. 목록 · 제작 안내는 그 폴더의 README.md
 *   READY 에 적힌 키만 그림을 불러오고, 아직 없는 키는 메뉴 이름 칸으로 보임 → 그림을 넣으면 READY 에 키를 추가
 * 고르는 순서 (JJ.menuArt.of): ① 사용자가 고른 art ② 저장한 종류 cuisine ③ 저장할 때 정한 artAuto ④ 추천 메뉴 · 매장명 ⑤ 분류(category) ⑥ 기타
 *   저장된 값만 봄 — Google · 외부 요청 없음. 새 종류는 LIST 한 줄 + 그림 한 장
 */
window.JJ = window.JJ || {};

JJ.menuArt = (function () {
  const READY = "ramen sushi udon soba tempura tonkatsu yakiniku izakaya okonomiyaki takoyaki curry brunch dessert food coffee matcha cake bakery tea dessertcafe brunchcafe cafe".split(" ");
  const DIR = "assets/img/menu/";
  const VER = "3"; // 그림을 바꾸면 올림 (캐시)
  // [키, 이름, food | cafe, 찾을 말] — 위에서부터 먼저 맞는 것. 영어는 Google 매장 유형에도 맞춤
  const LIST = [
    ["takoyaki", "타코야키", "food", /타코야키|다코야키|takoyaki/],
    ["okonomiyaki", "오코노미야키", "food", /오코노미야키|몬자|okonomiyaki|monja/],
    ["tempura", "덴푸라", "food", /덴푸라|뎀푸라|템푸라|텐푸라|텐동|튀김|tempura|tendon\b/],
    ["tonkatsu", "돈카츠", "food", /돈카츠|돈가츠|돈까스|돈가스|규카츠|가츠동|카츠동|tonkatsu|katsu/],
    ["ramen", "라멘", "food", /라멘|라면|중화\s?소바|츠케멘|ramen/],
    ["udon", "우동", "food", /우동|udon/],
    ["soba", "소바", "food", /(^|[^끼키화])소바|메밀|(^|[^a-z])soba/],
    ["sushi", "스시", "food", /스시|초밥|사시미|sushi|sashimi/],
    ["yakiniku", "야키니쿠", "food", /야키니쿠|고기\s?구이|숯불|호르몬|불고기|갈비|yakiniku|barbecue/],
    ["curry", "카레", "food", /카레|커리|curry/],
    ["izakaya", "이자카야", "food", /이자카야|주점|술집|선술집|izakaya|^pub$|(^|_)bar$|wine_bar|sake/],
    ["brunch", "브런치", "food", /브런치|팬케이크|brunch|breakfast|pancake/],
    ["matcha", "말차", "cafe", /말차|맛차|녹차|matcha/],
    ["cake", "케이크", "cafe", /케이크|케익|타르트|(^|[^n])cake/],
    ["bakery", "베이커리", "cafe", /베이커리|제과|크루아상|빵집|빵|bakery|bagel|boulangerie/],
    ["brunchcafe", "브런치 카페", "cafe", /브런치|샌드위치|토스트|팬케이크|brunch|breakfast|sandwich/],
    ["tea", "차", "cafe", /홍차|티룸|티하우스|찻집|전통차|애프터눈\s?티|밀크티|버블티|tea_house|tea_shop|tea_store|bubble_tea|tea\s?room/],
    ["dessertcafe", "디저트 카페", "cafe", /디저트|젤라토|아이스크림|빙수|파르페|크레페|dessert|ice_cream|gelato|confectionery|donut|chocolate/],
    ["coffee", "커피", "cafe", /커피|카페|로스터|에스프레소|coffee|^cafe$|espresso/],
    ["dessert", "디저트", "food", /디저트|젤라토|아이스크림|빙수|파르페|dessert|ice_cream|gelato/],
    ["food", "기타 맛집", "food", null],
    ["cafe", "기타 카페", "cafe", null],
  ];
  const by = new Map(LIST.map((x) => [x[0], x]));
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const isCafe = (c) => c === "cafe" || c === "dessert" || c === "bakery";
  const group = (x) => (isCafe(x.category) ? "cafe" : "food");
  // 말에서 찾기. 매장의 쪽(맛집 · 카페)에 속한 그림만 — 카페로 나눈 곳에 라멘 그림이 나오지 않게
  function match(text, g) {
    const t = String(text || "").toLowerCase();
    const hit = t && (LIST.find((x) => x[2] === g && x[1] === t) || LIST.find((x) => x[2] === g && x[3] && x[3].test(t))); // 이름 그대로면 먼저
    return hit ? hit[0] : "";
  }
  const CAT = { bakery: "bakery", dessert: "dessertcafe", bar: "izakaya" };
  function auto(x) {
    const g = group(x);
    const kept = by.get(x.artAuto);
    return match(x.cuisine, g) || (kept && kept[2] === g ? x.artAuto : "") || match(x.recMenu, g) || match([x.name, x.nameLocal, x.nameEn].filter(Boolean).join(" "), g) || CAT[x.category] || g;
  }
  const of = (x) => (by.has(x.art) ? x.art : auto(x));
  // 저장할 때: 검색한 말 · Google 매장 유형으로 한 번 정해 둠 (우리 분류 키만 저장)
  const guess = (category, q, type) => match(q, isCafe(category) ? "cafe" : "food") || match(type, isCafe(category) ? "cafe" : "food");
  const label = (k) => (by.get(k) || ["", ""])[1];
  const list = (g) => LIST.filter((x) => x[2] === g).map((x) => [x[0], x[1]]);
  // 그림 칸: 그림이 없는 키는 이름만
  function tile(k, cls) {
    const ok = READY.includes(k);
    return `<span class="fd-art ${cls || ""}${ok ? "" : " fd-art--text"}" data-art="${esc(k)}">${ok ? `<img src="${DIR}${esc(k)}.webp?v=${VER}" alt="" width="232" height="232" loading="lazy" decoding="async">` : `<span>${esc(label(k))}</span>`}</span>`;
  }
  return { of, auto, guess, label, list, tile, READY };
})();
