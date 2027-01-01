/**
 * CREW MARBLE 시험 서버 확인 — 따로 떨어진 두 화면(준호 · 조안 역할)이 진짜 시험 서버로 한 판을 끝까지 (marble-alpha.yml 이 배포 뒤에 돌림)
 *   node scripts/marble/alpha-check.cjs <주소> [최대 초]   · 로컬 에뮬레이터는 http://localhost:8765/assets/marble/?emu
 * 고르기는 컴퓨터 상대의 판단(bot.js)을 빌려 화면에서 보냄. 중간에 한 화면의 인터넷을 끊었다 잇고 한 번 새로고침함
 * 누가 방을 쓰고 있으면 건드리지 않고 건너뜀. 실제 휴대폰을 대신하는 시험은 아님
 */
const { chromium } = require(process.env.PW || "playwright-core"); const URL0 = process.argv[2], LIM = (+process.argv[3] || 480) * 1000;
const T0 = Date.now(), log = (...a) => console.log(`- ${((Date.now() - T0) / 1000).toFixed(0)}초 ·`, ...a), wait = (ms) => new Promise((k) => setTimeout(k, ms));
(async () => {
  const b = await chromium.launch(process.env.PW ? {} : { channel: "chrome" });
  const open = async (name, q = "") => {
    const c = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); await c.addInitScript((n) => { localStorage.setItem("cm.name", n); localStorage.setItem("cm.news", "99.0.0"); localStorage.setItem("cm.pref", '{"cine":"off","speed":8}'); }, name);
    const p = await c.newPage(); p.nm = name; p.got = p.sent = p.calls = 0; p.bad = []; p.on("pageerror", (e) => p.bad.push(String(e)));
    p.on("websocket", (w) => { w.on("framereceived", (f) => { p.got += Buffer.byteLength(f.payload); }); w.on("framesent", (f) => { p.sent += Buffer.byteLength(f.payload); }); });
    p.on("request", (r) => { if (r.method() === "POST" && /marble/i.test(r.url())) p.calls++; }); await p.goto(URL0 + q); return p;
  };
  const say = (p) => p.textContent("#say");
  const a = await open("시험 하나"); await a.click("#mPlay", { timeout: 60000 }); await a.click("#mMake"); await a.click("[data-ok]"); await a.click("#sGo");
  for (let i = 0; !(await a.$(".lb__n")); i++) { if (/열린 방/.test(await say(a))) { log("누가 방을 쓰는 중이라 건너뜀"); return b.close(); } if (i > 80) throw new Error("방을 만들지 못함: " + await say(a)); await wait(500); }
  const code = (await a.textContent(".lb__n")).replace(/\D/g, ""); log("방 만들기");
  const c = await open("시험 둘", (URL0.includes("?") ? "&" : "?") + "room=" + code); await c.click("#sGo", { timeout: 60000 }); await a.click("[data-yes]"); const ok = (p, f, what) => p.waitForFunction(f, null, { timeout: 20000 }).catch(async () => { throw new Error(what + " 안 됨 · " + await say(a) + " / " + await say(c)); });
  const readyIs = (t) => `(document.querySelector("#lReady") || {}).textContent === "${t}"`; await c.click("#lReady"); await ok(c, readyIs("준비 취소"), "준비"); await a.click("#lSet"); await a.click('[data-set="mode"] [data-v="QUICK"]'); await a.click(".lb__z"); await ok(c, readyIs("준비 완료"), "설정 바꾸면 준비 풀기"); await c.click("#lReady"); await ok(c, readyIs("준비 취소"), "다시 준비"); await a.click("#lGo:not(:disabled)"); await a.click('[data-pick="1"]:not(:disabled)', { timeout: 20000 }); await c.click('[data-pick="4"]:not(:disabled)', { timeout: 10000 }); await ok(a, "!!(window.CM && CM.app && CM.app.S)", "시작"); log("참가 승인 · 준비 · 선공 카드 · 시작 (설정을 바꾸면 준비가 풀리는 것도)");
  let ms = [], hold = false, done = 0, bad = 0;
  const step = (p) => p.evaluate(async () => { const A = CM.app, S = A.S, G = CM.engine; if (!S) return null; if (S.phase === "end") return "end"; if (A.busy || !A.net || G.actor(S) !== A.net.mine) return null; const t = performance.now(); await A.net.send(CM.bot.choose(S, A.net.mine, "smart", Object.keys(CM.com.STYLES)[0], Math.random)); return performance.now() - t; });
  const play = async (p) => { while (Date.now() - T0 < LIM) { if (hold && p === c) { await wait(200); continue; } let k = null; try { k = await step(p); } catch (e) { if (++bad < 6) log(p.nm, "오류", e.message.split("\n")[0]); } if (k === "end") { done++; return; } if (typeof k === "number") ms.push(k); await wait(200); } };
  const rev = (p) => p.evaluate(() => (CM.app.S ? CM.app.S.rev : 0));
  const cut = async () => { await wait(12000); hold = true; await wait(500); await c.context().setOffline(true); await wait(4000); await c.context().setOffline(false); hold = false; await wait(5000); log("인터넷을 끊었다 이음 · 두 화면 번호", await rev(a), await rev(c)); hold = true; await wait(500); await c.reload(); await c.waitForFunction(() => CM.app && CM.app.S, null, { timeout: 60000 }); /* 초대 링크로 다시 열면 하던 방으로 바로 */ hold = false; log("새로고침 뒤 이어서"); };
  await Promise.all([play(a), play(c), cut()]); await wait(1500);
  const at = (p) => p.evaluate(() => { const s = CM.app.S; return JSON.stringify([s.rev, s.phase, s.win && s.win.why, s.round, s.players.map((x) => x.cash), s.own]); }), [x, y] = [await at(a), await at(c)], v = JSON.parse(x); ms.sort((p, q) => p - q);
  log(done === 2 ? `한 판 끝 · ${v[3]}라운드 · ${v[2]}` : "시간 안에 끝나지 않음"); log("두 화면의 판이", x === y ? "같음" : "다름"); log(`누르고 답이 오기까지 가운데값 ${Math.round(ms[ms.length >> 1])}ms · 느린 쪽(95%) ${Math.round(ms[Math.floor(ms.length * .95)])}ms · ${ms.length}번`);
  log(`한 화면이 받은 양 ${[a, c].map((p) => Math.round(p.got / 1024) + "KB").join(" / ")} · 서버 함수 부른 횟수 ${a.calls + c.calls}`);
  if (done === 2) { const n = await c.evaluate(async () => (await CM.net.records()).length); log("경기 기록", n, "건"); if (!n) bad = 99; }
  for (const p of [a, c]) await p.evaluate(() => CM.app.net && CM.app.net.leave()).catch(() => {}); const err = a.bad.concat(c.bad); if (err.length) log("화면 오류", err.slice(0, 3).join(" | "));
  await b.close(); if (done !== 2 || x !== y || err.length || bad > 5) process.exit(1);
})().catch((e) => { console.error("::error::" + e.message); process.exit(1); });
