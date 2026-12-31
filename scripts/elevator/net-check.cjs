/**
 * 심야 승강기 함께 하기의 잇는 길(js/net.js)과 규칙(database.rules.json 의 elevator) 확인 — 에뮬레이터 전용, 실제 서버를 건드리지 않음
 *   에뮬레이터: firebase emulators:start --only auth,database --project demo-ev (저장소 폴더에서) · 로컬 서버 8765 를 켠 뒤
 *   SDK=firebase 패키지 폴더 node scripts/elevator/net-check.cjs
 */
const { chromium } = require("playwright"), A = require("assert"), path = require("path"), fs = require("fs");
const U = "http://localhost:8765/assets/elevator/css/game.css?emu", own = (p, o = {}) => fetch(`http://127.0.0.1:9000/${p}.json?ns=demo-ev`, { headers: { Authorization: "Bearer owner" }, ...o });
(async () => {
  A.ok((await own(".settings/rules", { method: "PUT", body: fs.readFileSync("database.rules.json", "utf8") })).ok);
  const b = await chromium.launch(), open = async (hash = "") => {
    const c = await b.newContext(), p = await c.newPage(); p.on("pageerror", (e) => { console.log("오류", String(e)); process.exitCode = 1; });
    if (process.env.SDK) await c.route(/cdn\.jsdelivr\.net\/npm\/firebase@/, (r) => r.fulfill({ path: path.join(process.env.SDK, path.basename(new URL(r.request().url()).pathname)), contentType: "text/javascript" }));
    await p.goto(U + hash); await p.addScriptTag({ path: "assets/elevator/js/net.js" });
    p.join = () => p.evaluate(async () => { const l = window.L = await EV.net.link(); if (!l) return EV.net.why; window.got = []; l.onPeer((x) => got.push(x)); return { me: l.me, invite: l.invite }; }); return p;
  };
  const wait = (p, f, a) => p.waitForFunction(f, a, { timeout: 8000 });
  const a = await open(), ra = await a.join(); A.equal(ra.me, "a"); const hash = ra.invite.slice(ra.invite.indexOf("#")); A.match(hash, /^#with=[\w-]{20}$/);
  const [g, h] = [await open(hash), await open(hash)]; const r = await Promise.all([g.join(), h.join()]); A.deepEqual(r.map((x) => x.me || x).sort(), ["b", "full"]); console.log("초대 링크로 한 명만 들어오고 셋째는 막힘");
  const [p, x] = r[0].me ? [g, h] : [h, g];
  await a.evaluate(() => L.send({ n: "준호", o: 1 })); await p.evaluate(() => L.send({ n: "조안", o: 1 })); await wait(a, () => got.some((x) => x && x.id === "b" && x.s.n === "조안")); await wait(p, () => got.some((x) => x && x.id === "a" && x.s.n === "준호")); console.log("별명과 상태가 오감");
  await a.evaluate(() => new Promise((ok) => { let i = 0; const t = setInterval(() => { L.send({ u: ++i }); if (i === 120) { clearInterval(t); ok(); } }, 16); })); await wait(p, () => got.length && got[got.length - 1].s.u === 120); const n = await p.evaluate(() => got.length); A.ok(n < 60, "쓴 횟수 " + n); console.log("1초에 60번 불러도 마지막 상태까지, 받은 횟수", n);
  // 셋째 사람이 규칙을 직접 건드려 봄
  const o = await x.evaluate(async (k) => { const db = firebase.app("elevator").database(), t = (q) => q.then(() => "ok", () => "막힘"), T = firebase.database.ServerValue.TIMESTAMP, u = firebase.app("elevator").auth().currentUser.uid, R = "elevator/rooms/"; return { bRead: await t(db.ref(R).get()), root: await t(db.ref("marble/rooms").get()), steal: await t(db.ref(R + k + "/a").set({ u, s: "{}", at: T })), kick: await t(db.ref(R + k + "/a").remove()), third: await t(db.ref(R + k + "/c").set({ u, s: "{}", at: T })), big: await t(db.ref(R + "x".repeat(20) + "/a").set({ u, s: "x".repeat(6001), at: T })), fake: await t(db.ref(R + "x".repeat(20) + "/a").set({ u: "z", s: "{}", at: T })) }; }, hash.slice(6));
  A.ok(Object.values(o).every((v) => v === "막힘"), JSON.stringify(o)); console.log("남의 방 목록 · 자리 빼앗기 · 내보내기 · 셋째 자리 · 큰 글 모두 막힘");
  await p.context().close(); await wait(a, () => got[got.length - 1] === null); const g2 = await open(hash); A.equal((await g2.join()).me, "b"); console.log("창을 닫으면 상대가 알고, 같은 링크로 다시 들어옴");
  await a.evaluate(() => L.close()); await g2.evaluate(() => L.close()); await a.waitForTimeout(400); A.equal(await (await own("elevator")).text(), "null"); console.log("둘 다 나가면 아무것도 안 남음"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
