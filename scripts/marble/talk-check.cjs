/**
 * CREW MARBLE 말풍선 확인 (에뮬레이터 전용) — 준호와 초대 링크 손님이 1:1 로 시작해 얼굴을 눌러 서로 보내고, 방 밖 사람 · 남의 이름 · 너무 잦은 보내기가 막히는지
 *   켜는 법은 invite-check.cjs 와 같음(MARBLE_TWO=1). node scripts/marble/talk-check.cjs [찍은 화면을 둘 폴더]
 */
const { chromium } = require("playwright"), fs = require("fs"), A = require("assert"), path = require("path");
const URL0 = "http://localhost:8765/assets/marble/?emu&two", DB = "http://127.0.0.1:9000", NS = "?ns=demo-marble", OUT = process.argv[2];
const own = (p, method, body) => fetch(`${DB}/${p}.json${NS}`, { method, headers: { Authorization: "Bearer owner" }, body: JSON.stringify(body) }).then(async (r) => { A.ok(r.ok, p + " " + (await r.clone().text())); return r.json(); });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), now = Math.floor(Date.now() / 1000), token = (email, sub) => `${b64({ alg: "none" })}.${b64({ sub, email, email_verified: true, iss: "https://accounts.google.com", aud: "x", exp: now + 3600, iat: now })}.`;
(async () => {
  await own(".settings/rules", "PUT", JSON.parse(fs.readFileSync("database.rules.json", "utf8"))); await own("", "PUT", { capital: { game: { allowed: JSON.stringify(["junho@test.local", "joan@test.local"]) } } });
  const b = await chromium.launch(), bad = [];
  const open = async (url, tk = "", vp = { width: 844, height: 390 }) => {
    const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: vp.width < 1000, hasTouch: true, permissions: ["clipboard-read", "clipboard-write"] });
    if (process.env.SDK) await c.route(/cdn\.jsdelivr\.net\/npm\/firebase@/, (r) => r.fulfill({ path: path.join(process.env.SDK, path.basename(new URL(r.request().url()).pathname)), contentType: "text/javascript" }));
    await c.addInitScript((t) => { if (t) localStorage.setItem("jj.idToken", t); localStorage.setItem("cm.pref", '{"cine":"off","speed":8}'); localStorage.setItem("cm.news", "99.0.0"); if (navigator.share) Object.defineProperty(navigator, "share", { value: undefined }); }, tk);
    const p = await c.newPage(); p.on("pageerror", (e) => bad.push(String(e))); await p.goto(url); return p;
  };
  const shot = async (p, n) => { if (OUT) { await p.addStyleTag({ content: ".firebase-emulator-warning { display: none !important }" }); await p.waitForTimeout(450); await p.screenshot({ path: path.join(OUT, n + ".png") }); } };
  const a = await open(URL0, token("junho@test.local", "111")); await a.click("#mPlay", { timeout: 40000 }); await a.click("#mMake"); await a.fill("#oName", "준호"); await a.click("#sGo"); await a.waitForSelector(".lb__n"); await a.click("#lInvite");
  const link = (await a.evaluate(() => navigator.clipboard.readText())).replace("?room", "?emu&two&room"), code = /room=(\d+)/.exec(link)[1], g = await open(link, "", { width: 1440, height: 900 });
  await g.fill("#oName", "조안", { timeout: 40000 }); await g.click("#sGo"); await g.click("#lReady"); await a.click("#lGo:not(:disabled)");
  await Promise.all([a.click('[data-pick="1"]:not(:disabled)', { timeout: 20000 }), g.click('[data-pick="4"]:not(:disabled)', { timeout: 20000 })]); await Promise.all([a, g].map((p) => p.waitForSelector(".tk", { timeout: 20000 }))); await a.waitForTimeout(2500);
  for (const p of [a, g]) { A.equal(await p.locator(".tk").count(), 1); const r = await p.locator(".tk").boundingBox(); A.ok(Math.min(r.width, r.height) >= 44); }
  const say = async (p, k, tab = "plain") => { await p.click(".tk"); await p.waitForSelector(".tkp:not(.is-rest)"); await p.click(`.tkp [data-tab="${tab}"]`); await p.click(`.tkp [data-say="${k}"]`); };
  await a.click(".tk"); const r = await a.locator(".tkp").boundingBox(); A.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= 844 && r.y + r.height <= 390); await shot(a, "1-phone-pick"); for (const [n, t] of [["2", "tease"], ["3", "cheer"]]) { await a.click(`[data-tab="${t}"]`); await shot(a, `1-phone-pick-${n}`); } A.ok(await a.evaluate(() => [...document.querySelectorAll(".tkp button")].every((x) => x.scrollWidth <= x.clientWidth && x.offsetHeight >= 44))); await a.click('[data-tab="plain"]'); await a.click('.tkp [data-say="good"]');
  await g.waitForSelector('.tkb[data-k="0"]', { timeout: 4000 }); A.equal(await g.textContent(".tkb"), "좋은데?"); await Promise.all([shot(a, "2-phone-word-mine"), shot(g, "2-pc-word-theirs")]);
  await say(g, "wallet", "tease"); await a.waitForSelector('.tkb[data-k="1"]', { timeout: 4000 }); A.equal(await a.textContent('.tkb[data-k="1"]'), "지갑 괜찮아?"); await Promise.all([shot(a, "3-phone-tease-theirs"), shot(g, "3-pc-tease-mine")]); await g.click(".tk"); await shot(g, "4-pc-pick"); await g.click("#round, #board", { position: { x: 700, y: 30 }, force: true }).catch(() => {}); console.log("1:1 에서 서로 보임");
  await a.locator('#plates .hp[data-k="1"] .hp__f').click(); A.equal(await a.locator(".tkp").count(), 0); await a.waitForSelector(".peek:not([hidden])"); await a.keyboard.press("Escape"); console.log("상대 얼굴은 예전처럼 가진 땅");
  await a.waitForTimeout(1700); const w = await open(URL0, token("joan@test.local", "222")); await w.click("#mPlay", { timeout: 40000 }); await w.waitForFunction(() => window.firebase && firebase.apps.length && firebase.app("crew-marble").auth().currentUser);
  const put = (p, o) => p.evaluate(async ({ code, o }) => { const u = firebase.app("crew-marble").auth().currentUser, r = await fetch(`http://127.0.0.1:9000/marble/talk/${code}/${o.uid || u.uid}.json?ns=demo-marble&auth=${await u.getIdToken()}`, o.get ? {} : { method: "PUT", body: JSON.stringify(o.v || { k: "hi", at: { ".sv": "timestamp" } }) }); return r.status; }, { code, o }), uid = await g.evaluate(() => firebase.app("crew-marble").auth().currentUser.uid);
  A.equal(await put(a, {}), 200); A.equal(await put(a, {}), 401); /* 잦은 보내기 */ A.equal(await put(a, { uid }), 401); A.equal(await put(w, {}), 401); A.equal(await put(w, { get: 1 }), 401); await a.waitForTimeout(1700); A.equal(await put(a, { v: { k: "직접 쓴 글", at: { ".sv": "timestamp" } } }), 401); A.equal(await put(a, { v: { k: "hi", at: 1 } }), 401); console.log("방 밖 사람 · 남의 이름 · 잦은 보내기 · 다른 글은 막힘");
  await g.reload(); await g.waitForSelector(".tk", { timeout: 40000 }); await a.waitForTimeout(1700); await say(a, "close"); await g.waitForSelector(".tkb", { timeout: 5000 }); console.log("새로고침한 뒤에도 보임");
  await Promise.all([a, g].map((p) => p.evaluate(() => CM.app.net.leave()))); await a.waitForTimeout(800); A.equal(await own("marble/talk/" + code, "GET"), null); console.log("방이 없어지면 말풍선 자료도 지워짐"); A.equal(bad.join(" | "), ""); await b.close(); console.log("말풍선 확인 통과");
})().catch((e) => { console.error(e); process.exit(1); });
