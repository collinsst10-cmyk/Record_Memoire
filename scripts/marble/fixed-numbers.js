// CREW MARBLE 규칙 시험용 고정 숫자. 밸런스 숫자(economy.js)를 바꿔도 규칙 시험의 계산 예가 흔들리지 않게 함
// const real = require("./marble/fixed-numbers.js")(E) → 고정 숫자로 바꾸고, real() 을 부르면 게임의 실제 숫자로 되돌림
module.exports = (E) => {
  const keep = { startCash: E.startCash, salary: E.salary, pair: E.pair, build: E.build, toll: E.toll }, rate = E.acquire.rate;
  Object.assign(E, { startCash: 1500, salary: [300, 400, 600, 800, 1000], pair: null, build: [0, .5, 1, 2, 3], toll: [.2, .5, 1, 2, 3.5] }); E.acquire.rate = 1.5;
  return () => { Object.assign(E, keep); E.acquire.rate = rate; };
};
