/**
 * 캐피탈 딜 — 혼자 하기 (#play--solo, 사용자 2026-12-22 「게임의 관점에서 개선 · 상업용 퀄리티」)
 * ---------------------------------------------------------
 * 컴퓨터 상대(capital-bot.js) 세 명 중 하나와 이 기기 안에서 한 판. 규칙 판정은 둘이 할 때와 똑같은 엔진(CapitalCore.handle).
 *  - 저장은 이 기기 localStorage 에만(jj.capital.solo = 하던 판, jj.capital.solo.rec = 상대마다 승 · 패 · 연승). 서버 · 둘의 승패 기록과 무관.
 *  - 둘이 할 때와 다른 점: 차례 시간 제한 없음(생각할 시간) · 방어 응답을 하면 5초를 다 기다리지 않고 바로 진행 · 카드 고르기 60초.
 *  - 컴퓨터는 사람처럼 뜸을 들이고, 가끔 감정 표현을 보냄.
 */
window.JJ = window.JJ || {};
JJ.capitalSolo = (function () {
  const KEY = "jj.capital.solo", REC = "jj.capital.solo.rec", LAST = "jj.capital.solo.level";
  const ME = "me@solo.local", BOT = 1;
  const net = () => JJ.capitalNet, B = () => JJ.capitalBot;
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let on = false, timer = 0, planned = "", spoke = 0;

  const levels = () => Object.keys(B().LEVELS).map((id) => Object.assign({ id, img: `assets/img/capital/actions/${B().LEVELS[id].art}.webp` }, B().LEVELS[id]));
  const level = () => { const k = localStorage.getItem(LAST); return B().LEVELS[k] ? k : "easy"; };
  const setLevel = (k) => { try { localStorage.setItem(LAST, k); } catch (e) {} };
  function record(k) { const r = (read(REC) || {})[k] || {}; return { w: r.w || 0, l: r.l || 0, streak: r.streak || 0, best: r.best || 0 }; }
  function myName() {
    const u = JJ.cloud && JJ.cloud.user && JJ.cloud.user(), ps = (JJ.config && JJ.config.people) || ["준호", "조안"];
    return (u && ps.find((p) => String(u.name).includes(p))) || (u && u.name) || ps[0];
  }
  const users = (k) => [{ email: ME, name: myName() }, { email: `${k}@solo.local`, name: B().LEVELS[k].name }];
  const doc = () => read(KEY) || { room: null, past: [] };
  // 하던 판의 상대(없으면 고른 상대)
  function rival() { const r = doc().room, k = r && String(r.guest).split("@")[0]; return B().LEVELS[k] ? k : level(); }

  /* 명령 하나가 처리될 때마다(내 것 · 컴퓨터 것 · 주기 확인): 시간 규칙을 혼자 하기에 맞추고, 컴퓨터가 할 일이 있으면 예약 */
  function after(d, now) {
    const r = d.room, g = r && r.game;
    if (!g) return;
    if (g.turn) { g.turn.deadline = 0; delete g.turn.paused; }
    const p = g.pending;
    if (p && p.kind === "defense") {
      const w = p.chain[p.chain.length - 1];
      if (w.resp && w.closeAt > now + 400) w.endAt = w.closeAt = now + 400;
    } else if (p && (p.kind === "draft" || p.kind === "opening") && !p.eased) { p.eased = true; p.deadline = now + 60000; }
    else if (p && p.kind === "pay") p.deadline = 0;
    if (r.status === "over" && !d.counted) {
      d.counted = true;
      const all = read(REC) || {}, k = String(r.guest).split("@")[0], x = record(k), won = g.winner === 0;
      if (g.winner != null) { won ? x.w++ : x.l++; x.streak = won ? x.streak + 1 : 0; x.best = Math.max(x.best, x.streak); all[k] = x; write(REC, all); }
    }
    plan(d, now);
  }
  function wait(g, lv, now) {
    const p = g.pending, jit = Math.random() * 500;
    let ms = 1250;
    if (g.phase === "first") ms = 700;
    else if (g.turn && g.turn.n <= 1 && now - g.startedAt < 60000 && (!p || p.kind === "opening") && !g.turn.plays) ms = 4200;   // 선공 대결 · 첫 패 돌리기가 끝난 뒤
    else if (p && p.kind === "defense") ms = 1100 + jit;
    else if (p && p.kind === "pay") ms = 1200;
    else if (p) ms = 1900;
    else if (g.turn && g.turn.plays === 0) ms = 1700;
    ms = ms * lv.pace + jit;
    const rs = g.turn && g.turn.reserve;
    return rs && rs.until > now ? rs.until - now + 900 : ms;
  }
  function plan(d, now) {
    const g = d.room && d.room.game;
    if (!on || !g || g.phase === "over") { clearTimeout(timer); planned = ""; return; }
    const w = g.pending && g.pending.kind === "defense" ? g.pending.chain.length + (g.pending.chain[g.pending.chain.length - 1].resp ? "r" : "") : "";
    const key = [g.id, g.ver, g.pv.join("."), w].join(":");
    if (key === planned) return;
    planned = key;
    clearTimeout(timer);
    timer = setTimeout(act, wait(g, B().LEVELS[rival()], now));
  }
  function act() {
    if (!on) return;
    const now = Date.now(), d = doc(), g = d.room && d.room.game, k = rival();
    if (!g || g.phase === "over") return;
    const v = CapitalCore.view(g, BOT, now), cmd = B().decide(v, k);
    if (!cmd) { if (v.turn && v.turn.reserve && now < v.turn.reserve.until) { planned = ""; plan(d, now); } return; }
    try { net().local.call(BOT, { op: "cmd", cmd, ver: g.ver }); } catch (e) {
      // 막힌 수(그 사이 판이 바뀜 등): 내 차례를 붙잡아 두지 않게 다시 생각하고, 그래도 안 되면 차례를 넘김
      console.warn("[capital] 컴퓨터 수", e.message, cmd);
      if (e.code !== "conflict") try { net().local.call(BOT, { op: "cmd", cmd: B().decide(Object.assign({}, v, { turn: Object.assign({}, v.turn, { left: 0 }) }), k), ver: g.ver }); } catch (x) {}
    }
    chat(g);
    net().local.changed();
  }
  // 감정 표현: 새로 생긴 큰일에만, 뜸하게 (말 번호는 capital-juice.js 의 EMOTES)
  function chat(before) {
    const now = Date.now(), g = doc().room && doc().room.game;
    if (!g || now - spoke < 14000) return;
    const fresh = g.log.filter((e) => e.seq > before.seq - 3), has = (f) => fresh.some(f), need = CapitalCore.modeOf(g).setsToWin, sets = CapitalCore.view(g, BOT, now).sets;
    let k = null;
    if (g.turn && g.turn.n <= 1) k = 0;
    else if (has((e) => e.type === "pay" && e.to === BOT && e.total >= 5)) k = 5;
    else if (has((e) => e.type === "pay" && e.from === BOT && e.total >= 5) || has((e) => (e.type === "buyout" || e.type === "steal") && e.from === BOT)) k = 2;
    else if (sets[0].length === need - 1 && Math.random() < 0.4) k = 3;
    if (k == null || Math.random() < 0.35) return;
    spoke = now;
    setTimeout(() => { if (on) try { net().local.call(BOT, { op: "cmd", cmd: { t: "emote", k } }); net().local.changed(); } catch (e) {} }, 700);
  }

  function start(k, mode) {
    setLevel(k);
    const us = users(k), A = us.map((u) => u.email), now = Date.now(), seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
    const d = { room: null, past: (read(KEY) || {}).past || [] };
    CapitalCore.handle(d, us[0], { op: "invite", mode }, now, A, seed());
    CapitalCore.handle(d, us[1], { op: "accept" }, now, A, seed());
    planned = "";
    write(KEY, d);
  }
  return {
    levels, level, setLevel, record, rival, start,
    mount() { on = true; planned = ""; net().local.on({ key: KEY, users: () => users(rival()), after }); },
    unmount() { on = false; clearTimeout(timer); net().local.off(); },
  };
})();
