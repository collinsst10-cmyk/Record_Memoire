/**
 * CREW MARBLE 상대 화면 같이 보기 확인 (에뮬레이터 전용) — 준호와 초대 링크 손님이 1:1 로 시작해, 한쪽이 고르는 과정이 다른 쪽에 그대로 보이는지 · 방 밖 사람과 남의 이름이 막히는지 · 얼마나 보내는지
 *   켜는 법은 invite-check.cjs 와 같음(MARBLE_TWO=1). SDK=폴더 node scripts/marble/live-check.cjs [찍은 화면을 둘 폴더]. 장면은 데이터베이스의 판을 바꿔 만듦
 */
const { chromium } = require("playwright"), fs = require("fs"), A = require("assert"), path = require("path");
const URL0 = "http://localhost:8765/assets/marble/?emu&two", DB = "http://127.0.0.1:9000", NS = "?ns=demo-marble", OUT = process.argv[2];
const own = (p, method, body) => fetch(`${DB}/${p}.json${NS}`, { method, headers: { Authorization: "Bearer owner" }, body: JSON.stringify(body) }).then(async (r) => { A.ok(r.ok, p + " " + (await r.clone().text())); return r.json(); });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), now = Math.floor(Date.now() / 1000), token = (email, sub) => `${b64({ alg: "none" })}.${b64({ sub, email, email_verified: true, iss: "https://accounts.google.com", aud: "x", exp: now + 3600, iat: now })}.`;
(async () => {
  await own(".settings/rules", "PUT", JSON.parse(fs.readFileSync("database.rules.json", "utf8"))); await own("", "PUT", { capital: { game: { allowed: JSON.stringify(["junho@test.local", "joan@test.local"]) } } });
  const b = await chromium.launch(), bad = [];
  const open = async (url, tk = "", vp = { width: 844, height: 390 }) => {
    const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: vp.width < 1000, hasTouch: vp.width < 1000, permissions: ["clipboard-read", "clipboard-write"] });
    if (process.env.SDK) await c.route(/cdn\.jsdelivr\.net\/npm\/firebase@/, (r) => r.fulfill({ path: path.join(process.env.SDK, path.basename(new URL(r.request().url()).pathname)), contentType: "text/javascript" }));
    await c.addInitScript((t) => { if (t) localStorage.setItem("jj.idToken", t); localStorage.setItem("cm.pref", '{"cine":"off","speed":1}'); localStorage.setItem("cm.news", "99.0.0"); if (navigator.share) Object.defineProperty(navigator, "share", { value: undefined }); }, tk);
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.live = { n: 0, bytes: 0 }; p.on("websocket", (w) => w.on("framereceived", (f) => { if (String(f.payload).includes("marble/live")) { p.live.n++; p.live.bytes += Buffer.byteLength(f.payload); } }));
    p.on("pageerror", (e) => bad.push(String(e))); p.on("console", (m) => { if (m.type() === "error" && /연출/.test(m.text())) bad.push(m.text()); }); await p.goto(url); return p;
  };
  const shot = async (p, n) => { if (OUT) { await p.addStyleTag({ content: ".firebase-emulator-warning { display: none !important }" }); await p.screenshot({ path: path.join(OUT, n + ".png") }); } };
  const a = await open(URL0, token("junho@test.local", "111")); await a.click("#mPlay", { timeout: 40000 }); await a.click("#mMake"); await a.click("[data-ok]"); await a.fill("#oName", "준호"); await a.click("#sGo"); await a.waitForSelector(".lb__n"); await a.click("#lInvite");
  const link = (await a.evaluate(() => navigator.clipboard.readText())).replace("?room", "?emu&two&room"), code = /room=(\d+)/.exec(link)[1], g = await open(link);
  await g.fill("#oName", "조안", { timeout: 40000 }); await g.click("#sGo"); await g.click("#lReady"); await a.click("#lGo:not(:disabled)");
  await Promise.all([a.click('[data-pick="1"]:not(:disabled)', { timeout: 20000 }), g.click('[data-pick="4"]:not(:disabled)', { timeout: 20000 })]); await Promise.all([a, g].map((p) => p.waitForSelector("#mid .gg", { timeout: 20000 }))); await a.waitForTimeout(800);
  const turn = await a.evaluate(() => CM.app.S.turn), [me, you] = turn === 0 ? [a, g] : [g, a], uid = (p) => p.evaluate(() => firebase.app("crew-marble").auth().currentUser.uid);

  /* 주사위: 누름 → 밖으로 빼기 → 다시 → 놓기 */
  A.equal(await you.locator("#mid.is-com .roll:disabled").count(), 1); const r = await me.locator(".roll").boundingBox(), cx = r.x + r.width / 2, cy = r.y + r.height / 2, bar = (p) => p.evaluate(() => +getComputedStyle(document.querySelector("#mid .gg")).getPropertyValue("--p"));
  await me.mouse.move(cx, cy); await me.mouse.down(); await you.waitForSelector(".gg.is-hold", { timeout: 3000 }); const gap = []; for (let i = 0; i < 6; i++) { const [x, y] = await Promise.all([bar(me), bar(you)]); gap.push(Math.abs(x - y)); await me.waitForTimeout(140); }
  await Promise.all([shot(me, "1-dice-me"), shot(you, "1-dice-you")]); await me.mouse.move(cx + 260, cy); await you.waitForSelector(".gg.is-away", { timeout: 3000 }); await me.mouse.move(cx, cy); await you.waitForSelector(".gg.is-hold", { timeout: 3000 }); console.log("주사위 막대가 함께 오르내림 · 두 화면의 차이 최대", Math.max(...gap).toFixed(2), "· 밖으로 빼면 같이 비워짐");
  A.ok(gap.sort((x, y) => x - y)[2] < .3, "막대가 어긋남 " + gap); await me.mouse.move(cx + 260, cy); await me.mouse.up(); await me.waitForTimeout(400); A.equal(await you.locator(".gg.is-hold").count(), 0);

  /* 장면 만들기: 서버의 판을 바꿔 두 화면에 보냄 */
  const set = async (f, arg) => { const j = JSON.parse(await own(`marble/rooms/${code}/j`, "GET")), s = j.game; f(s, arg); s.rev++; j.rev++; await own(`marble/rooms/${code}/j`, "PUT", JSON.stringify(j)); await a.waitForFunction((n) => CM.app.S.rev === n, s.rev); await g.waitForFunction((n) => CM.app.S.rev === n, s.rev); await a.waitForTimeout(900); };
  const pend = (q, f) => set((s) => { s.turn = turn; s.phase = "ask"; s.pend = q; s.due = Date.now() + 60000; if (f) f(s); }), at = await a.evaluate(() => { const T = CM.engine.TILES, of = (k) => T.filter((t) => CM.engine.place(t.i).type === k).map((t) => t.i); return { city: of("city"), casino: CM.board.at.casino == null ? T.find((t) => t.id === "casino" || t.id === "macau").i : CM.board.at.casino, air: CM.board.at.airport }; });

  /* 땅 살지 */
  const t0 = at.city[3], lv = await a.evaluate((t) => [0, 1, 2].map((l) => ({ lv: l, cost: CM.engine.price(t) + l * 60 })), t0); await pend({ k: "buy", t: t0, lv }, (s) => { s.players[turn].pos = t0; }); await me.waitForSelector(".deed"); await you.waitForSelector(".ct"); A.equal(await you.textContent(".ct .is-look"), await me.evaluate(() => CM.economy.levels[0]));
  await me.locator('.bs__i:has(input[value="2"])').click(); await you.waitForFunction(() => (document.querySelector(".ct .is-look") || {}).dataset.v === "2", null, { timeout: 3000 }); await me.waitForTimeout(400); await Promise.all([shot(me, "2-buy-me"), shot(you, "2-buy-you")]); await me.click(".deed .bt--go"); await you.waitForSelector(".ct .is-hit", { timeout: 4000 }); A.equal(await you.getAttribute(".ct .is-hit", "data-v"), "2"); await you.waitForFunction((t) => CM.app.D.own[t] && !document.querySelector(".ct"), t0); await a.waitForTimeout(2500); console.log("고른 건설 단계가 함께 바뀌고, 산 단추가 눌림");

  /* 비행기 */
  await pend({ k: "fly", fee: 0 }, (s) => { s.players[turn].pos = at.air; }); await me.waitForSelector("#bar .pk__q"); await you.waitForSelector("#bar .cw"); await me.evaluate((i) => { const [x, y] = CM.app.scene.tileXY(i); document.getElementById("board").dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y, pointerType: "mouse", bubbles: true })); }, at.city[6]); await me.waitForTimeout(200);
  if (!(await me.locator("#bar .pk").count())) await me.evaluate((i) => CM.app.pickTile && CM.app.pickTile(i), at.city[6]); await you.waitForSelector("#bar .pk", { timeout: 3000 }); await me.waitForTimeout(700); A.equal(await you.textContent("#bar .pk b"), await me.textContent("#bar .pk b")); A.equal(await you.locator("#bar .bt").count(), 0); await Promise.all([shot(me, "3-fly-me"), shot(you, "3-fly-you")]); console.log("가리킨 여행지가 함께 보임 · 상대 화면에는 누를 단추가 없음");

  /* 마카오: 판돈 → 접기 · 다시 → 홀 → 덮개 */
  await pend({ k: "casino", bet: 200, bets: [200, 500, 1000], step: 0, win: 0 }, (s) => { s.players[turn].pos = at.casino; s.players[turn].cash = 5000; }); await you.waitForSelector(".mc [data-board]"); A.equal(await you.locator(".mc__k:not(:disabled), button[data-bet]:not(:disabled)").count(), 0);
  await me.click('[data-bet="1000"]'); await you.waitForSelector('[data-bet="1000"][aria-pressed="true"]', { timeout: 3000 }); await me.waitForTimeout(500); await Promise.all([shot(me, "4-macau-me"), shot(you, "4-macau-you")]);
  await you.click("[data-board]"); await you.waitForFunction(() => document.getElementById("layer").hidden); await you.waitForSelector("#mid .tn"); console.log("판돈이 함께 바뀜 · 접고 게임판을 볼 수 있음");
  await me.click('.mc__k[data-odd="1"]'); await Promise.all([me, you].map((p) => p.waitForSelector(".mc__q", { timeout: 9000 }))); const q = await me.locator(".mc__q").boundingBox(); await me.mouse.move(q.x + 20, q.y + 30); await me.mouse.down(); await me.mouse.move(q.x + 20 + q.width * .36, q.y + 30, { steps: 6 }); await me.waitForTimeout(700);
  const lid = (p) => p.evaluate(() => +document.querySelector(".mc__q").style.getPropertyValue("--p")), [l1, l2] = [await lid(me), await lid(you)]; await Promise.all([shot(me, "5-lid-me"), shot(you, "5-lid-you")]); console.log("덮개를 민 만큼", l1.toFixed(2), "상대 화면", l2.toFixed(2)); A.ok(l1 > .2 && Math.abs(l1 - l2) < .06, "덮개가 어긋남"); A.ok(!(await you.locator(".mc__q.is-open").count()));
  await me.waitForTimeout(1800); A.ok(Math.abs((await lid(you)) - l1) < .06, "상대가 멈춰 있는데 저절로 열림"); await me.mouse.up(); await Promise.all([me, you].map((p) => p.waitForFunction(() => document.querySelector(".mc__p.is-sum") || document.getElementById("layer").hidden, null, { timeout: 9000 }))); console.log("상대가 붙잡고 있으면 기다렸다가 함께 열림"); await me.waitForTimeout(4500);

  /* 이어서 도전 */
  await pend({ k: "casino", bet: 500, step: 1, win: 1000 }); await you.waitForSelector(".mc [data-board]"); await me.click("button[data-dare]"); await you.waitForSelector(".mc.is-dare", { timeout: 3000 }); await shot(you, "6-dare-you"); await set((s) => { s.pend = null; s.phase = "roll"; s.turn = 1 - turn; }); await a.waitForTimeout(500); A.equal(await a.evaluate(() => document.getElementById("layer").hidden), true); console.log("4배 도전도 보임 · 끝나면 창이 닫힘");
  A.equal(await me.locator("#mid.is-com .roll:disabled").count(), 1); await you.click(".roll"); await me.waitForFunction(() => CM.app.S.log.some((e) => e.k === "dice"), null, { timeout: 8000 });

  /* 규칙 */
  const w = await open(URL0, token("joan@test.local", "222")); await w.click("#mPlay", { timeout: 40000 }); await w.waitForFunction(() => window.firebase && firebase.apps.length && firebase.app("crew-marble").auth().currentUser);
  const put = (p, o) => p.evaluate(async ({ code, o }) => { const u = firebase.app("crew-marble").auth().currentUser, r = await fetch(`http://127.0.0.1:9000/marble/live/${code}/${o.uid || u.uid}.json?ns=demo-marble&auth=${await u.getIdToken()}`, o.get ? {} : { method: "PUT", body: JSON.stringify(Object.assign({ r: 1, v: "h", at: { ".sv": "timestamp" } }, o.v)) }); return r.status; }, { code, o });
  await a.waitForTimeout(300); A.equal(await put(a, {}), 200); A.equal(await put(a, { uid: await uid(g) }), 401); A.equal(await put(w, {}), 401); A.equal(await put(w, { get: 1 }), 401); await a.waitForTimeout(100); A.equal(await put(a, { v: { v: "아무 글" } }), 401); A.equal(await put(a, { v: { at: 1 } }), 401); console.log("방 밖 사람 · 남의 이름 · 다른 글은 막힘");
  console.log(`받은 양: ${you.live.n}번 · ${you.live.bytes}바이트(한 번에 ${Math.round(you.live.bytes / you.live.n)}바이트)`);
  await Promise.all([a, g].map((p) => p.evaluate(() => CM.app.net.leave()))); await a.waitForTimeout(800); A.equal(await own("marble/live/" + code, "GET"), null); A.equal(bad.join(" | "), ""); await b.close(); console.log("상대 화면 같이 보기 확인 통과");
})().catch((e) => { console.error(e); process.exit(1); });
