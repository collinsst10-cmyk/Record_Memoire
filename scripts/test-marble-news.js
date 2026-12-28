// CREW MARBLE 업데이트 소식(assets/marble/js/news.js): 최신 먼저 · 사이트 버전보다 앞서지 않음 · 짧은 문장
const assert = require("assert"), fs = require("fs"), path = require("path"), R = path.join(__dirname, "..");
const LIST = require("../assets/marble/js/news.js"), num = (v) => v.split(".").reduce((t, n) => t * 1000 + +n, 0);
const site = /version:\s*"([\d.]+)"/.exec(fs.readFileSync(path.join(R, "assets/js/config.js"), "utf8"))[1];
assert(num(LIST[0][0]) <= num(site), `소식 버전 ${LIST[0][0]} 이 사이트 버전 ${site} 보다 앞섬`);
LIST.forEach(([v, d, t], i) => {
  assert(/^\d+\.\d+\.\d+$/.test(v) && /^\d{4}-\d\d-\d\d$/.test(d), `${v}: 버전 · 날짜 모양`);
  if (i) assert(num(LIST[i - 1][0]) > num(v) && LIST[i - 1][1] >= d, `${v}: 최신이 위로 오게`);
  assert(t.length >= 1 && t.length <= 2, `${v}: 한두 줄만`);
  t.forEach((x) => assert(x.length <= 34, `${v}: ${x.length}자 — 34자까지 「${x}」`));
});
console.log(`소식 ${LIST.length}개 통과`);
