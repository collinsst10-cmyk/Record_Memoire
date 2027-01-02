/**
 * 조안이네 농장 — 두 휴대폰 잇기
 * ---------------------------------------------------------
 * 추억 부자와 같은 Firebase Realtime Database 의 `memoire-game/farm` = { rev, s: 농장 상태 JSON 글자, by, tx, m: 방금 한 일, at }
 *   (이미 게시된 `memoire-game` 규칙 안이라 새 설정이 필요 없음 · 로그인 연결은 game-sync.js 의 boot 를 그대로 씀)
 * 누르면 내 화면에 먼저 보이고, 0.6초 모아서 트랜잭션 한 번으로 저장 — 트랜잭션 안에서 규칙(farm-engine)을 다시 적용하므로
 *   둘이 같은 밭을 동시에 눌러도 하나만 되고 나머지는 조용히 빠짐
 * 로컬 미리보기(?preview)는 Firebase 대신 localStorage — 탭 두 개(?preview&as=0 · as=1)로 시험
 */
window.JJ = window.JJ || {};
JJ.farmSync = (function () {
  const E = JJ.farmEngine, G = JJ.gameSync;
  const local = G.local, LKEY = "jj.farm.local", MAX = 40;

  function parse(room) {
    if (!room || !room.s) return null;
    const s = JSON.parse(room.s);
    if (s.v !== 1) throw new Error("농장이 새 버전이에요. 새로고침해 주세요.");
    return s;
  }
  // 저장된 것 위에 수를 차례로 — 그사이 할 수 없게 된 수는 건너뜀
  function run(state, list) {
    list.forEach((x) => { try { state = E.apply(state, x.who, x.m, x.t); } catch (e) {} });
    return state;
  }

  /* open({ who, onState(상태), onRemote(누구, 수), onOnline(bool), onError(e) }) → { send(수), now(), close() } */
  function open(o) {
    let base = null, wait = [], inflight = null, timer = 0, dead = false, skew = 0, ref = null, offs = [], fails = 0;
    const now = () => Date.now() + skew;
    const view = () => run(base, (inflight ? inflight.list : []).concat(wait));
    const emit = () => { if (!dead && base) o.onState(view()); };

    function next(room, job) {
      const cur = room ? parse(room) : E.newFarm(now());
      const s = run(cur, job.list);
      return { rev: ((room && room.rev) || 0) + 1, s: JSON.stringify(s), by: o.who, tx: job.id, m: JSON.stringify(job.list.map((x) => x.m)), at: now() };
    }
    function got(room) {
      let s;
      try { s = parse(room); } catch (e) { o.onError(e); return; }
      if (!s) { if (!inflight) { inflight = { id: "new" + Math.random().toString(36).slice(2), list: [] }; commit(); } return; } // 첫 농장
      const mine = inflight && room.tx === inflight.id, fresh = base && !mine && room.by !== o.who;
      if (mine) inflight.list = [];   // 저장된 상태에 이미 들어 있으니 두 번 적용하지 않음
      base = s; emit();
      if (fresh) { let ms = []; try { ms = JSON.parse(room.m || "[]"); } catch (e) {} ms.forEach((m) => o.onRemote(room.by, m)); }
    }
    async function commit() {
      const job = inflight;
      try {
        if (local) {
          const room = next(JSON.parse(localStorage.getItem(LKEY) || "null"), job);
          localStorage.setItem(LKEY, JSON.stringify(room)); got(room);
        } else {
          let bad = null;
          const r = await ref.transaction((room) => { bad = null; try { return next(room, job); } catch (e) { bad = e; return undefined; } }, undefined, false);
          if (bad) throw bad;
          if (!r.committed) throw new Error("저장하지 못했어요.");
          if (job.list.length) got(r.snapshot.val());
        }
        fails = 0; inflight = null;
      } catch (e) {
        inflight = null;
        // 잠깐 끊긴 것이면 다시 — 세 번 안 되면 되돌리고 알림
        if (++fails < 3 && !/버전/.test(e.message)) { wait = job.list.concat(wait); timer = setTimeout(flush, 1500 * fails); return; }
        fails = 0; wait = []; emit(); o.onError(new Error("저장하지 못했어요. 인터넷 연결을 확인해 주세요."));
      }
      if (wait.length) flush();
    }
    function flush() {
      clearTimeout(timer); timer = 0;
      if (dead && !wait.length) return;
      if (inflight || !wait.length || (!local && !ref)) return;
      inflight = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), list: wait.splice(0, MAX) };
      commit();
    }
    function send(m) {
      if (!base) throw new Error("농장을 불러오는 중이에요.");
      const x = { who: o.who, m, t: now() };
      const s = E.apply(view(), x.who, x.m, x.t); // 안 되는 수면 여기서 이유를 알림
      wait.push(x); o.onState(s);
      if (!timer && !inflight) timer = setTimeout(flush, local ? 0 : 600);
      return s;
    }

    if (local) {
      const h = (e) => { if (e.key === LKEY && e.newValue) got(JSON.parse(e.newValue)); };
      window.addEventListener("storage", h); offs.push(() => window.removeEventListener("storage", h));
      setTimeout(() => { if (!dead) { got(JSON.parse(localStorage.getItem(LKEY) || "null")); o.onOnline(new URLSearchParams(location.search).get("on") === "1"); } }, 0);
    } else {
      G.boot().then(() => {
        if (dead) return;
        const db = window.firebase.database(), root = db.ref("memoire-game");
        const on = (r, cb) => { const f = r.on("value", (s) => cb(s.val()), (e) => o.onError(/permission/i.test(e.message || e.code || "") ? new Error("농장에 들어갈 권한이 없어요. 사이트에 로그인한 계정을 확인해 주세요.") : e)); offs.push(() => r.off("value", f)); };
        on(db.ref(".info/serverTimeOffset"), (v) => { skew = v || 0; });
        ref = root.child("farm"); on(ref, got);
        const mine = root.child("farm-online/p" + o.who);
        on(db.ref(".info/connected"), (v) => { if (v) mine.onDisconnect().remove().then(() => { if (!dead) mine.set(Date.now()); }); });
        on(root.child("farm-online/p" + (1 - o.who)), (v) => o.onOnline(!!v));
        offs.push(() => { mine.onDisconnect().cancel(); mine.remove(); });
      }).catch((e) => { if (!dead) o.onError(e); });
    }
    const hide = () => { if (document.hidden) flush(); };
    document.addEventListener("visibilitychange", hide); offs.push(() => document.removeEventListener("visibilitychange", hide));
    return { send, now, close() { flush(); dead = true; offs.forEach((f) => f()); } };
  }
  return { open, local, ready: G.ready };
})();
