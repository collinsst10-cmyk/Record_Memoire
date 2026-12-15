/**
 * 조안코안 › 뜨개질 시간 재기 (사용자 요청 2026-12-11, v4.1)
 * ---------------------------------------------------------
 *   JJ.knitTime  도안 보기에서 뜨개질하는 동안 시간을 잼 → 날짜별 · 도안 전체 · 작품 완성까지 걸린 시간
 *
 * 저장: 서버를 바꾸지 않고 조안코안의 marks(도안에 딸린 기록)에 하루 한 건
 *   { id: "tm-도안id-20261211-p1", patternId, kind: "time", date: "2026-12-11", who: "p0|p1|me", sec }
 *   → 드라이브 knit.json 으로 올라가 두 사람 기기에서 같이 보이고, 도안을 지우면 함께 지워짐
 *   합계(오늘 · 전체 · 작품)는 저장하지 않고 계산.
 * 재는 중: 이 기기 localStorage(jj.knit.time) 에 { run: { pid, who, at }, buf: { "pid|날짜|who": 초 } }
 *   at = 마지막으로 센 시각. 지난 시간을 한국 날짜별로 나눠 더함(자정을 넘기면 다음 날 칸으로).
 *   「끝」을 누를 때까지 계속 셈(사용자 요청 2026-12-12, v4.2.1 「끝 버튼 누를 때까지 계속 카운팅」):
 *   화면을 끄거나 · 앱을 닫거나 · 도안 화면을 나가도 멈추지 않고, 다시 열면 그사이 시간까지 이어서 셈.
 *   (예전 v4.1 의 「화면을 나가면 멈춤 · 5분 넘게 떠나 있으면 멈춤」은 없앰 — 깜빡 켜 둔 날은 「시간 기록」에서 고침)
 *   드라이브에는 끝낼 때 · 앱을 내릴 때 · 재는 동안 5분마다 보냄(저장 횟수 줄이기).
 */
(function () {
  const D = () => JJ.knit;
  const KEY = "jj.knit.time";
  const FLUSH = 5 * 60 * 1000; // 재는 동안 드라이브에 보내는 간격
  const DAY_MAX = 24 * 3600;

  const me = () => { const u = JJ.cloud && JJ.cloud.user && JJ.cloud.user(), i = u && u.name ? JJ.config.people.findIndex((p) => p && u.name.includes(p)) : -1; return i >= 0 ? `p${i}` : "me"; };
  const today = () => D().today();
  const recId = (pid, date, who) => `tm-${pid}-${date.replace(/-/g, "")}-${who}`.slice(0, 60);

  function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); return { run: s.run && s.run.pid ? s.run : null, buf: s.buf && typeof s.buf === "object" ? s.buf : {} }; } catch (e) { return { run: null, buf: {} }; } }
  let st = load(), lastFlush = Date.now(), timer = 0;
  const subs = new Set();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const emit = (info) => subs.forEach((f) => { try { f(info || {}); } catch (e) {} });

  /* ---------- 저장된 기록 (계산만) ---------- */
  const recs = (pid) => D().marksOf(pid).filter((x) => x.kind === "time" && D().isDay(x.date));
  // 도안 하나의 날짜별 초 { "2026-12-11": 초 } — 저장된 것 + 아직 안 보낸 것 + 지금 재는 중인 것
  function byDay(pid) {
    const out = {};
    recs(pid).forEach((r) => { out[r.date] = (out[r.date] || 0) + (Number(r.sec) || 0); });
    Object.entries(st.buf).forEach(([k, s]) => { const [p, d] = k.split("|"); if (p === pid) out[d] = (out[d] || 0) + s; });
    if (st.run && st.run.pid === pid) split(st.run.at, Date.now(), (d, s) => { out[d] = (out[d] || 0) + s; }); // 아직 세지 않은 시간도 한국 날짜별로
    return out;
  }
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const days = (pid) => Object.entries(byDay(pid)).filter(([, s]) => s >= 1).map(([date, sec]) => ({ date, sec })).sort((a, b) => (a.date < b.date ? 1 : -1));
  const todayOf = (pid) => byDay(pid)[today()] || 0;
  const total = (pid) => sum(byDay(pid));
  // 모든 도안을 합친 오늘(하루) 뜬 시간
  function todayAll() { return D().patterns().reduce((s, p) => s + todayOf(p.id), 0); }
  // 작품 완성까지 걸린 시간: 연결한 도안의 기록 중 시작일 ~ 완성일(제작 중이면 오늘) 사이. 기록이 없으면 null
  function ofWork(w) {
    if (!w || !w.patternId) return null;
    const end = D().isWip(w) ? today() : w.date, from = D().isDay(w.start) ? w.start : "";
    const s = sum(Object.fromEntries(Object.entries(byDay(w.patternId)).filter(([d]) => d >= from && (!end || d <= end))));
    return s >= 60 ? s : null;
  }

  /* ---------- 재기 ---------- */
  // 한국 날짜(UTC+9) — 앱을 닫아 둔 사이 자정을 넘겼으면 날짜별로 나눠 더함
  const KST = 9 * 3600 * 1000, DAY = 86400 * 1000;
  const dateAt = (t) => new Date(t + KST).toISOString().slice(0, 10);
  // from ~ to(ms)를 한국 날짜별 초로 나눠 fn(날짜, 초)
  function split(from, to, fn) {
    let t = Math.min(from, to); // 기기 시계가 뒤로 간 경우는 0초
    while (t < to) {
      const end = Math.min(to, Math.floor((t + KST) / DAY) * DAY + DAY - KST); // 그날 한국 자정
      fn(dateAt(t), (end - t) / 1000);
      t = end;
    }
  }
  function tick() {
    if (!st.run) return;
    const now = Date.now();
    split(st.run.at, now, (d, s) => { const k = `${st.run.pid}|${d}|${st.run.who}`; st.buf[k] = (st.buf[k] || 0) + s; });
    st.run.at = now;
    save();
    if (now - lastFlush > FLUSH) flush();
  }
  function loop() { tick(); emit(); }
  function wake() {
    if (subs.size && !timer) timer = setInterval(loop, 1000);
    if (!subs.size && timer) { clearInterval(timer); timer = 0; }
  }
  const running = (pid) => !!st.run && (!pid || st.run.pid === pid);
  function start(pid) {
    if (!D().pattern(pid)) return;
    if (st.run && st.run.pid !== pid) stop();
    if (!st.run) { st.run = { pid, who: me(), at: Date.now() }; save(); }
    emit();
  }
  // 끝 → 지금까지를 날짜 칸에 더하고 드라이브로. 돌려주는 값: 이번에 멈춘 도안의 오늘 시간(초)
  function stop() {
    if (!st.run) return 0;
    const pid = st.run.pid;
    tick();
    st.run = null; save(); flush(); emit();
    return todayOf(pid);
  }
  const toggle = (pid) => (running(pid) ? stop() : start(pid));

  // 아직 안 보낸 시간을 marks 로 (하루 · 사람마다 한 건, 저장된 초에 더해 덮어씀)
  function flush() {
    lastFlush = Date.now();
    const ops = [];
    Object.entries(st.buf).forEach(([k, s]) => {
      const [pid, date, who] = k.split("|");
      if (!D().pattern(pid)) { delete st.buf[k]; return; } // 그사이 지워진 도안
      const id = recId(pid, date, who), was = Number((D().mark(id) || {}).sec) || 0;
      ops.push({ coll: "marks", item: { id, patternId: pid, kind: "time", date, who, sec: Math.min(DAY_MAX, Math.round(was + s)) } });
    });
    if (!ops.length) return;
    try {
      for (let i = 0; i < ops.length; i += 40) D().send(ops.slice(i, i + 40));
      st.buf = {}; save();
    } catch (e) { /* 저장 공간 부족 — 다음에 다시 */ }
  }
  // 하루 시간 고치기(깜빡 켜 둔 경우 등): 그날 합계를 sec 로 — 다른 사람 기록은 두고 내 기록만 맞춤
  function setDay(pid, date, sec) {
    if (!D().pattern(pid) || !D().isDay(date)) return;
    if (st.run && st.run.pid === pid && date === today()) stop();
    flush();
    const who = me(), id = recId(pid, date, who);
    const others = recs(pid).filter((r) => r.date === date && r.id !== id).reduce((a, r) => a + (Number(r.sec) || 0), 0);
    D().send([{ coll: "marks", item: { id, patternId: pid, kind: "time", date, who, sec: Math.max(0, Math.min(DAY_MAX, Math.round(sec - others))) } }]);
    emit();
  }

  // 화면이 볼 때만 1초마다 다시 그림. 돌려주는 함수로 그만 봄
  // 보기 시작할 때 한 번 바로 셈 — 앱을 닫아 둔 사이(자정을 넘겼으면 어제 몫까지)를 첫 화면부터 날짜별로 나눠 보여 줌 (버그 수정 2026-12-14: 첫 1초 동안 그사이 시간이 모두 「오늘」로 보였음)
  function watch(fn) { if (st.run && !subs.size) tick(); subs.add(fn); wake(); return () => { subs.delete(fn); wake(); }; }

  /* ---------- 글자 ---------- */
  const two = (n) => String(n).padStart(2, "0");
  // 시계: 0:05:09
  const clock = (sec) => { const s = Math.floor(sec); return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
  // 말: 1시간 5분 · 12분 · 1분 미만
  function text(sec) {
    const m = Math.floor(sec / 60), h = Math.floor(m / 60);
    if (m < 1) return sec >= 1 ? "1분 미만" : "0분";
    return h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ""}` : `${m}분`;
  }

  // 칸 세기 창 위 줄에 넣는 작은 시계(지금 재는 도안 · 오늘 시간 · 멈춤/다시)
  function chip(pid) {
    const el = document.createElement("button");
    el.type = "button"; el.className = "kt-chip";
    const paint = () => {
      const on = running(pid);
      el.setAttribute("aria-pressed", String(on));
      el.setAttribute("aria-label", `오늘 뜬 시간 ${text(todayOf(pid))} — ${on ? "눌러서 끝내기" : "눌러서 다시 재기"}`);
      el.innerHTML = `<i aria-hidden="true">${on ? "끝" : "▶"}</i><b>${clock(todayOf(pid))}</b>`;
    };
    el.addEventListener("click", () => { toggle(pid); paint(); });
    paint();
    let un = null;
    un = watch(() => { if (!el.isConnected && un) { un(); un = null; return; } paint(); });
    return el;
  }

  // 다른 탭 · 창에서 바꾼 상태를 따라감
  window.addEventListener("storage", (e) => { if (e.key === KEY) { st = load(); emit(); } });
  // 앱을 내리면 지금까지 잰 것을 보냄(재기는 「끝」을 누를 때까지 이어짐)
  document.addEventListener("visibilitychange", () => { if (document.hidden) { tick(); flush(); } else if (st.run) loop(); }); // 돌아오면 그사이 시간까지 바로 더함
  window.addEventListener("pagehide", () => { tick(); flush(); });

  JJ.knitTime = { start, stop, toggle, running, todayOf, todayAll, total, days, byDay, ofWork, setDay, flush, watch, clock, text, chip, runningPid: () => (st.run ? st.run.pid : "") };
})();
