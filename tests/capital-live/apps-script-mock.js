/**
 * MÉMOIRE CAPITAL — Apps Script 서버 흉내 (시험 전용)
 * apps-script/Code.gs 를 그대로 읽어 capital_ 을 부름(스크립트 속성 · 캐시 · 잠금 흉내).
 * Code.gs 의 UrlFetchApp.fetch(동기)는 보낼 내용만 모아 두었다가, capital_ 이 끝나면 Firebase 에뮬레이터에 실제로 씀.
 * 요청은 한 줄로(ScriptLock 처럼) 처리. lag = 요청이 서버에 닿기까지 걸리는 시간 흉내(ms, 한쪽 방향).
 *   - 브라우저 시험: node apps-script-mock.js 8790  → POST /capital { as: 0|1, data }
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "../..");
const USERS = [
  { email: "junho@test.local", name: "준호" },
  { email: "joan@test.local", name: "조안" },
];
const DB = process.env.CAPITAL_DB || "http://127.0.0.1:9000";
const NS = process.env.CAPITAL_NS || "demo-memoire";

function create(opt) {
  opt = opt || {};
  const props = new Map(), cache = new Map();
  let outbox = [];
  const ctx = {
    console, Math, Date, JSON,
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => (props.has(k) ? props.get(k) : null),
      setProperty: (k, v) => props.set(k, String(v)),
      setProperties: (o) => Object.keys(o).forEach((k) => props.set(k, String(o[k]))),
      deleteProperty: (k) => props.delete(k) }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k) || null, put: (k, v) => cache.set(k, v), remove: (k) => cache.delete(k) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    UrlFetchApp: { fetch: (url, o) => { outbox.push({ url, o }); return { getResponseCode: () => (opt.pushFail ? 500 : 200) }; } },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "apps-script/Code.gs"), "utf8") +
    "\n;this.capital_ = capital_; this.CONFIG = CONFIG; this.capitalRead_ = capitalRead_; this.capitalWrite_ = capitalWrite_; this.capitalPush_ = capitalPush_;", ctx);
  ctx.CONFIG.ALLOWED_EMAILS = USERS.map((u) => u.email);
  if (opt.live !== false) { props.set("CAPITAL_FB_URL", `${DB}`); props.set("CAPITAL_FB_SECRET", "test-secret"); }

  // Code.gs 가 보낸 PATCH 를 에뮬레이터에(비밀값 대신 에뮬레이터 관리자 권한)
  async function flush() {
    const box = outbox; outbox = [];
    for (const { url, o } of box) {
      if (!/\?auth=test-secret$/.test(url)) throw new Error("비밀값 붙이는 방식이 다름: " + url);
      const res = await fetch(`${DB}/.json?ns=${NS}`, { method: "PATCH", headers: { Authorization: "Bearer owner" }, body: o.payload });
      if (!res.ok) throw new Error("에뮬레이터 쓰기 실패 " + res.status + " " + (await res.text()));
    }
  }
  let chain = Promise.resolve();
  const stats = { n: 0, pushes: 0 };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function call(user, p) {
    const lag = opt.lag || 0;
    const run = async () => {
      if (lag) await sleep(lag);                     // 요청이 서버에 닿기까지
      const job = chain.then(async () => {
        const r = ctx.capital_(JSON.parse(JSON.stringify(p)), user);
        stats.n++; if (outbox.length) stats.pushes++;
        await flush();
        return r;
      });
      chain = job.catch(() => {});
      const r = await job;
      if (lag) await sleep(lag);                     // 응답이 돌아오기까지
      return r;
    };
    return run();
  }
  // JJ.cloud.api 와 같은 모양: ok 가 아니면 code · message · view 를 단 오류
  async function api(user, p) {
    const r = await call(user, p);
    if (!r.ok) { const e = new Error(r.error || "처리하지 못했어요."); e.code = r.code; e.view = r.capital || null; throw e; }
    return r;
  }
  return {
    call, api, stats, users: USERS,
    readDoc: () => { cache.clear(); return ctx.capitalRead_(); },
    // 시험용: 저장본을 직접 고친 뒤 Code.gs 와 같은 방식으로 저장 + Firebase 에 씀
    async writeDoc(doc, prevGid, prevSeq) {
      const r = await (chain = chain.then(async () => { ctx.capitalWrite_(doc); ctx.capitalPush_(doc, prevGid, prevSeq); await flush(); }));
      return r;
    },
    reset() { [...props.keys()].filter((k) => /^capital_/.test(k)).forEach((k) => props.delete(k)); cache.clear(); },
  };
}

module.exports = { create, USERS };

// 브라우저 시험용 HTTP 서버
if (require.main === module) {
  const http = require("http");
  const port = Number(process.argv[2] || 8790);
  const m = create({ lag: Number(process.env.LAG || 0) });
  http.createServer((req, res) => {
    const head = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Content-Type": "application/json" };
    if (req.method === "OPTIONS") { res.writeHead(204, head); return res.end(); }
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { as, data } = JSON.parse(body || "{}");
        const r = await m.call(USERS[as ? 1 : 0], data || {});
        res.writeHead(200, head); res.end(JSON.stringify(r));
      } catch (e) { res.writeHead(200, head); res.end(JSON.stringify({ ok: false, code: "server_error", message: String(e.message || e) })); }
    });
  }).listen(port, "127.0.0.1", () => console.log(`Apps Script 흉내 서버 http://127.0.0.1:${port}/capital`));
}
