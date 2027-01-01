// CREW MARBLE 규칙 시험용 고정 숫자. 밸런스 숫자(economy.js)를 바꿔도 규칙 시험의 계산 예가 흔들리지 않게 함
// const real = require("./marble/fixed-numbers.js")(E) → 고정 숫자로 바꾸고, real() 을 부르면 게임의 실제 숫자로 되돌림
const CITY = {
  shanghai: 100, taipei: 120, osaka: 140, kyoto: 160, singapore: 200, tokyo: 220, istanbul: 240, athens: 260, dubai: 280, sydney: 300,
  prague: 320, vienna: 340, berlin: 360, rome: 380, barcelona: 400, amsterdam: 420, paris: 460, london: 490, lucerne: 520, santorini: 560, "new-york": 600,
};
const GROW = { architect: [.10, .12, .14, .16], investor: [.10, .12, .14, .16], strategist: [.02, .04, .05, .07] }, TOP = {}; // 만렙 능력은 끄고 따로 시험함(시험 안에서 E.top 을 켬)
module.exports = (E) => {
  const was = {}; Object.keys(GROW).forEach((k) => { was[k] = E.grow[k].slice(); E.grow[k].splice(0, 4, ...GROW[k]); }); // characters.js 가 같은 배열을 들고 있어 안의 값만 바꿈
  const names = ["startCash", "salary", "pair", "quad", "build", "toll", "unlockLap", "price", "acquire", "landmarkAfter", "startBuild", "homeCure", "resort", "tollBase", "sell", "nature", "premium", "macau", "early", "late", "chase", "catch", "x2", "top", "dice", "team"], keep = {}; names.forEach((k) => { keep[k] = E[k]; });
  Object.assign(E, { team: Object.assign({}, E.team, { aidUses: 3, joint: false, meet: 0 }), dice: Object.assign({}, E.dice, { control: .3 }), startCash: 1500, salary: [300, 400, 600, 800, 1000], pair: null, quad: null, build: [0, .5, 1, 2, 3], toll: [.2, .5, 1, 2, 3.5], unlockLap: [1, 1, 2, 3, 4], price: Object.assign({}, E.price, CITY), acquire: Object.assign({}, E.acquire, { rate: 1.5 }), landmarkAfter: 0, startBuild: false, homeCure: false, resort: Object.assign({}, E.resort, { feeStep: null }), tollBase: null, sell: null, top: TOP, early: null, late: null, chase: null, catch: null, x2: { rate: 2 }, nature: Object.assign({}, E.nature, { toll: { uyuni: 100, "grand-canyon": 140, jungfrau: 180, lofoten: 220 } }), premium: Object.assign({}, E.premium, { toll: { ryokan: 150, "universal-studios": 200, disneyland: 300 } }), macau: Object.assign({}, E.macau, { allIn: true, chance: .5, stake: [100, 300, 500], least: 0 }) }); // 뒤에 더한 규칙(랜드마크 순서 · START 개발 · 내 땅 해제 · 요금 줄이기)은 끄고, 따로 시험함
  return () => { Object.keys(was).forEach((k) => E.grow[k].splice(0, 4, ...was[k])); return Object.assign(E, keep); };
};
