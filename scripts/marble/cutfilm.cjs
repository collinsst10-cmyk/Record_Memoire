/**
 * CREW MARBLE 짧은 컷신(assets/marble/js/cut.js)을 브라우저 없이 그대로 그려 보기 — 게임과 같은 그리기 함수라 자리 · 글자 · 움직임이 같음
 *   node scripts/marble/cutfilm.cjs 나갈폴더 [가로x세로x배율] [shots | film] [hot,oly,chase]
 *   shots 시각 몇 곳을 한 장씩 · film 초당 60장(ffmpeg 로 이어 붙임). @napi-rs/canvas 와 글꼴(TTF 로 푼 것) 폴더 FONTS 가 있어야 함. 바탕 판 그림은 BACK
 */
const fs = require("fs"), path = require("path"), { createCanvas, GlobalFonts, loadImage } = require(process.env.CANVAS || "@napi-rs/canvas");
const M = path.join(__dirname, "../../assets/marble/"), [, , OUT, SIZE = "844x390x2", MODE = "shots", WHICH = "hot,oly,chase"] = process.argv, [W, H, K] = SIZE.split("x").map(Number), N = +process.env.FOES || 3, FPS = 60;
globalThis.CM = {}; require(M + "js/places.js"); require(M + "js/assets.js"); require(M + "js/tempo.js"); require(M + "js/cut.js"); const A = CM.assets, name = (id) => CM.places.PLACES[id].name, CUT = CM.cut, C = ["architect", "investor", "traveler", "strategist"], WHO = (process.env.WHO || "콜린스,조안,민준,서연").split(",");
[["black-han-sans", "Black Han Sans"], ["do-hyeon", "Do Hyeon"], ["do-hyeon-latin", "Do Hyeon Latin"], ["bebas-neue", "Bebas Neue"]].forEach(([f, n]) => GlobalFonts.registerFromPath(path.join(process.env.FONTS, f + ".ttf"), n));
const TEAM = process.env.TEAM, HOT = (process.env.HOT || "tokyo,rome,new-york").split(","), OLY = process.env.OLY || "berlin", foe = (TEAM ? [1, 3] : [1, 2, 3].slice(0, N)), top = TEAM ? [0, 2] : [0];
const card = (id) => ({ src: A.card(id), name: name(id) }), SPEC = {
  hot: { kind: "hot", small: "지금 가장 인기 있는 여행지", title: ["HOT", "CITY"], pills: ["5라운드 동안 통행료 2배"], badge: A.hot.emblem, cards: HOT.map(card), ms: CM.tempo.cut.hot },
  oly: { kind: "oly", small: `${WHO[0]}의 개최 도시`, title: [name(OLY), "올림픽 개최!"], pills: [`${name(OLY)} 통행료 2배`], place: A.mini("olympics").src, cards: [card(OLY)], who: [A.pose(C[0], "joy", 0)], ms: CM.tempo.cut.oly },
  chase: { kind: "chase", small: "총자산이 2등의 2배가 넘어요", title: ["1등", "추격전!"], names: top.map((k) => WHO[k]).join(" "), pills: ["1등이 낼 통행료 1.5배", "1등 따라잡기 확률 50%"], who: top.map((k) => A.portrait(C[k], k)), tint: top.map((k) => A.SEATS[k].color), foes: foe.map((k) => ({ src: A.portrait(C[k], k), name: WHO[k], tint: A.SEATS[k].color })), rate: "×1.5", ms: CM.tempo.cut.chase },
};
const get = (s) => loadImage(M + s.split("?")[0]), all = (a) => Promise.all((a || []).map(get));
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const back = process.env.BACK && (await loadImage(process.env.BACK)), PAD = (process.env.PAD || "0,0").split(",").map(Number); let f = 0;
  const base = createCanvas(W * K, H * K), b = base.getContext("2d"), over = createCanvas(W * K, H * K), c = over.getContext("2d"), save = (n, type) => fs.writeFileSync(path.join(OUT, n), type ? base.toBuffer("image/png") : base.toBuffer("image/jpeg", 95));
  const frame = () => { b.fillStyle = "#7fb6d8"; b.fillRect(0, 0, W * K, H * K); if (back) b.drawImage(back, 0, 0, W * K, H * K); };
  for (const w of WHICH.split(",")) {
    const o = SPEC[w], im = { cards: await all((o.cards || []).map((x) => x.src)), place: o.place && (await get(o.place)), badge: o.badge && (await get(o.badge)), who: await all(o.who), foes: await all((o.foes || []).map((x) => x.src)) }, t0 = Date.now(), draw = CUT.film(o, im, W, H, K, createCanvas, PAD), ready = Date.now() - t0;
    if (MODE === "shots") for (const t of (process.env.AT || "250,450,700,1050,1900").split(",").map(Number)) { frame(); draw(c, t); b.drawImage(over, 0, 0); save(`${w}-${String(t).padStart(4, "0")}.png`, 1); }
    else { const ms = o.ms * (+process.env.PACE || 1), rate = CUT.LEN / ms, gap = 500; for (let t = -gap; t < ms + CUT.SHUT + 250; t += 1000 / FPS) { frame(); if (t >= 0 && t < ms + CUT.SHUT) { draw(c, Math.min(t, ms) * rate, Math.max(0, (t - ms) / CUT.SHUT)); b.drawImage(over, 0, 0); } save(`f${String(f++).padStart(5, "0")}.jpg`); } }
    console.log(w, "준비", ready, "ms");
  }
})();
