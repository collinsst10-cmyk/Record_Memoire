/**
 * PLAY › 주얼 컬렉터 — 판 저장 · 두 휴대폰 잇기
 * ---------------------------------------------------------
 * 온라인(준호 · 조안 각자 휴대폰): 추억 부자 · 농장과 같은 Firebase Realtime Database 의 `memoire-game/jewel`
 *   = { rev, s: 판 상태 JSON 글자, by: 둔 자리, m: 방금 둔 수 JSON, at, hist: 지난 판 결과 JSON 글자 }
 *   (이미 게시된 `memoire-game` 규칙 안이라 새 설정이 필요 없음 · 로그인은 game-sync.js 의 boot 를 그대로 씀)
 *   수를 두면 트랜잭션 안에서 jewel-engine 의 apply 를 다시 적용 → 둘이 동시에 눌러도 하나만 통과.
 *   컴퓨터 차례는 판을 보고 있는 휴대폰이 대신 둠 — 같은 상태면 같은 수라 두 대가 동시에 둬도 한 번만 저장(m.n 확인).
 * 이 기기(한 기기로 함께 · 혼자 연습): localStorage `jj.jewel.local` — 서버에 아무것도 보내지 않음
 * 로컬 미리보기(?preview)는 온라인도 localStorage(`jj.jewel.online`) — 탭 두 개(?preview&as=0 · as=1)로 시험
 * 감정 표현(온라인만, 2026-12-22 밤): `memoire-game/jewel-emo` = { by: 자리, i: 말 번호, at } 한 칸을 덮어씀 — 판 · 전적과 따로, 저장할 것 없음
 */
window.JJ = window.JJ || {};
JJ.jewelSync = (function () {
  const E = JJ.jewelEngine, G = JJ.gameSync;
  const KEY = { local: "jj.jewel.local", online: "jj.jewel.online", emo: "jj.jewel.emo" };
  const HIST = 30;

  const parse = (room) => { if (!room || !room.s) return null; try { const s = JSON.parse(room.s); return s && s.v === 1 ? s : null; } catch (e) { return null; } };
  const hist = (room) => { try { return JSON.parse((room && room.hist) || "[]"); } catch (e) { return []; } };
  // 판이 끝나는 순간 결과 한 줄을 남김(전적 — 계산은 화면에서)
  function addHist(room, s) {
    const h = hist(room);
    if (s.phase === "end" && !h.some((x) => x.id === s.id)) {
      h.push({ id: s.id, at: s.at, quit: s.quit != null, n: s.players.length, target: s.target,
        p: s.players.map((p) => ({ kind: p.kind, who: p.who, name: p.name, level: p.kind === "bot" ? p.level : 0, pt: E.points(p), cards: p.cards.length })), w: s.winners || [] });
      if (h.length > HIST) h.splice(0, h.length - HIST);
    }
    return JSON.stringify(h);
  }

  /* open({ mode: "online" | "local", who(온라인 내 자리 0|1), onState(상태 | null, 방금 수 {by, m} | null, 전적), onOnline(bool), onError(e) })
     → { send(자리, 수), start(새 상태), now(), close() } */
  function open(o) {
    const lkey = o.mode === "online" ? KEY.online : KEY.local;
    const useLocal = o.mode === "local" || G.local;
    let room = null, ref = null, emoRef = null, dead = false, skew = 0, offs = [], busy = false;
    // 감정 표현 받기: 6초보다 오래된 것(들어오기 전 것)은 무시
    const gotEmo = (v) => { if (v && o.onEmote && Math.abs(now() - (v.at || 0)) < 6000) o.onEmote(v.by, v.i); };
    const now = () => Date.now() + skew;

    function got(r, fresh) {
      const prev = room; room = r || null;
      const s = parse(room);
      let mv = null;
      if (fresh && room && prev && room.rev !== prev.rev && room.m) { try { mv = { by: room.by, m: JSON.parse(room.m) }; } catch (e) {} }
      o.onState(s, mv, hist(room));
    }
    function nextRoom(r, s, by, m) {
      return { rev: ((r && r.rev) || 0) + 1, s: JSON.stringify(s), by, m: JSON.stringify(m || null), at: now(), hist: addHist(r, s) };
    }
    async function write(fn) { // fn(지금 방) → 새 방 | undefined(그만둠)
      if (useLocal) {
        let r = null; try { r = JSON.parse(localStorage.getItem(lkey) || "null"); } catch (e) {}
        const nr = fn(r); if (nr === undefined) return false;
        localStorage.setItem(lkey, JSON.stringify(nr)); got(nr, true); return true;
      }
      if (!ref) throw new Error("판을 불러오는 중이에요.");
      let bad = null;
      const res = await ref.transaction((r) => { bad = null; try { return fn(r); } catch (e) { bad = e; return undefined; } }, undefined, false);
      if (bad) throw bad;
      if (!res.committed) return false;
      got(res.snapshot.val(), true); return true;
    }

    // 수 두기 — 안 되는 수면 Error(이유)
    async function send(i, m) {
      const cur = parse(room); if (!cur) throw new Error("판이 없어요.");
      E.apply(cur, i, m); // 먼저 여기서 확인(이유를 바로 알림)
      return write((r) => { const s = parse(r); if (!s) throw new Error("판이 없어요."); return nextRoom(r, E.apply(s, i, m, now()), i, m); });
    }
    function start(s) { return write((r) => nextRoom(r, s, -1, { k: "start" })); }

    // 컴퓨터 차례면 잠깐 뒤 대신 둠(사람이 보고 따라올 시간)
    let botT = 0;
    function botTurn() {
      clearTimeout(botT);
      const s = parse(room);
      if (dead || !s || s.phase === "end" || s.players[s.turn].kind !== "bot" || busy) return;
      const wait = s.phase === "play" ? 1100 : 600;
      botT = setTimeout(async () => {
        const cur = parse(room); if (!cur || cur.n !== s.n || cur.turn !== s.turn || cur.phase !== s.phase) return;
        busy = true;
        try { const m = JJ.jewelBot.choose(cur, cur.turn); await write((r) => { const x = parse(r); if (!x || x.n !== cur.n || x.phase !== cur.phase || x.turn !== cur.turn) return undefined; return nextRoom(r, E.apply(x, x.turn, m, now()), x.turn, m); }); }
        catch (e) { console.warn("컴퓨터 차례", e); }
        busy = false; botTurn();
      }, wait);
    }
    const watchBot = (fn) => (...a) => { fn(...a); botTurn(); };
    got = watchBot(got);

    if (useLocal) {
      const h = (e) => { if (e.key === lkey) { try { got(JSON.parse(e.newValue || "null"), true); } catch (er) {} } };
      window.addEventListener("storage", h); offs.push(() => window.removeEventListener("storage", h));
      const he = (e) => { if (e.key === KEY.emo && o.mode === "online") { try { gotEmo(JSON.parse(e.newValue || "null")); } catch (er) {} } };
      window.addEventListener("storage", he); offs.push(() => window.removeEventListener("storage", he));
      setTimeout(() => { if (dead) return; let r = null; try { r = JSON.parse(localStorage.getItem(lkey) || "null"); } catch (e) {} got(r, false); o.onOnline && o.onOnline(o.mode === "online" ? new URLSearchParams(location.search).get("on") === "1" : true); }, 0);
    } else {
      G.boot().then(() => {
        if (dead) return;
        const db = window.firebase.database(), rootRef = db.ref("memoire-game");
        let first = true;
        const on = (r, cb) => { const f = r.on("value", (sn) => cb(sn.val()), (e) => o.onError(/permission/i.test(e.message || e.code || "") ? new Error("게임에 들어갈 권한이 없어요. 사이트에 로그인한 계정을 확인해 주세요.") : e)); offs.push(() => r.off("value", f)); };
        on(db.ref(".info/serverTimeOffset"), (v) => { skew = v || 0; });
        ref = rootRef.child("jewel");
        on(ref, (v) => { got(v, !first); first = false; });
        emoRef = rootRef.child("jewel-emo"); on(emoRef, gotEmo);
        const mine = rootRef.child("jewel-online/p" + o.who);
        on(db.ref(".info/connected"), (v) => { if (v) mine.onDisconnect().remove().then(() => { if (!dead) mine.set(Date.now()); }); });
        on(rootRef.child("jewel-online/p" + (1 - o.who)), (v) => o.onOnline && o.onOnline(!!v));
        offs.push(() => { mine.onDisconnect().cancel(); mine.remove(); });
      }).catch((e) => { if (!dead) o.onError(e); });
    }
    // 감정 표현 보내기(온라인만 — 한 기기 · 혼자는 화면에서 바로 보여 줌). 실패해도 판에는 영향 없음
    function emote(by, i) {
      const v = { by, i, at: now() };
      if (o.mode !== "online") return Promise.resolve();
      if (useLocal) { try { localStorage.setItem(KEY.emo, JSON.stringify(v)); } catch (e) {} return Promise.resolve(); }
      return emoRef ? emoRef.set(v).catch(() => {}) : Promise.resolve();
    }
    return { send, start, now, emote, close() { dead = true; clearTimeout(botT); offs.forEach((f) => f()); } };
  }

  // 이 기기에 남아 있는 판(한 기기 · 혼자) — 놀이 첫 화면의 「이어 하기」
  function localSaved() { try { return parse(JSON.parse(localStorage.getItem(KEY.local) || "null")); } catch (e) { return null; } }
  return { open, localSaved, local: G.local, ready: G.ready };
})();
