/**
 * 일정 저장소 — 두 사람이 함께 보는 일정
 * ---------------------------------------------------------
 * Event: { id, title, date, end, time, endTime, who: "both"|"p1"|"p2", place, memo, createdBy }
 *   - date/end: "YYYY-MM-DD" (여러 날 일정 가능), time/endTime: "HH:MM" (비우면 종일)
 *   - who: 함께 / config.people[0] / config.people[1]
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage) + 예시 일정
 *   - 클라우드 모드: 서버의 eventSave / eventDelete 로 「한 건씩」 저장 (두 사람이 동시에 써도 서로 덮어쓰지 않음)
 *     저장 후 서버가 돌려준 전체 목록으로 교체. 탭으로 돌아오면 최신 목록을 다시 불러옴.
 * 주차: 일요일 시작(v3.8), 그 주의 목요일이 속한 달의 N주 (예: 11/29~12/5 → 12월 1주)
 */
window.JJ = window.JJ || {};

JJ.events = (function () {
  const KEY = "jj.events.v1";
  const LIMITS = { title: 40, place: 40, memo: 500 };

  /* ---------- 날짜 도우미 (UTC 자정 기준) ---------- */
  const day = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
  const iso = (n) => { const t = new Date(n * 86400000); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`; };
  const addDays = (d, n) => iso(day(d) + n);
  const today = () => JJ.anniv.todayISO();
  const weekday = (d) => (new Date(day(d) * 86400000).getUTCDay() + 6) % 7; // 월=0 … 일=6

  // 한 주는 일요일 시작 — 일 월 화 수 목 금 토 (사용자 요청 2026-12-05, v3.8 · 달력 · HOME 「이번 주 일정」 공통)
  // weekday() 는 요일 이름용으로 그대로 월=0 … 일=6
  function weekStart(d) { return addDays(d, -((weekday(d) + 1) % 7)); }
  // 그 주(일~토)의 목요일이 속한 달 기준 N주
  function weekInfo(d) {
    const start = weekStart(d);
    const thu = addDays(start, 4);
    const [y, m, dd] = thu.split("-").map(Number);
    const weekNo = Math.ceil(dd / 7);
    return { start, end: addDays(start, 6), year: y, month: m, weekNo, label: `${m}월 ${weekNo}주`, key: `${y}-${m}-${weekNo}` };
  }

  /* ---------- 예시 (미리보기) ---------- */
  function samples() {
    const t = today();
    const ws = weekStart(t);
    return [
      { id: "s-e1", sample: true, title: "저녁 데이트", date: addDays(ws, 4), end: addDays(ws, 4), time: "19:00", endTime: "21:00", who: "both", place: "성수동", memo: "예약해 둔 파스타집" },
      { id: "s-e2", sample: true, title: "조안 회사 워크숍", date: addDays(ws, 2), end: addDays(ws, 3), time: "", endTime: "", who: "p2", place: "가평", memo: "" },
      { id: "s-e3", sample: true, title: "준호 병원 예약", date: addDays(ws, 1), end: addDays(ws, 1), time: "10:30", endTime: "", who: "p1", place: "", memo: "" },
      { id: "s-e4", sample: true, title: "주말 영화", date: addDays(ws, 6), end: addDays(ws, 6), time: "14:00", endTime: "", who: "both", place: "", memo: "" },
      { id: "s-e5", sample: true, title: "부모님과 저녁", date: addDays(ws, 9), end: addDays(ws, 9), time: "18:30", endTime: "", who: "both", place: "", memo: "" },
    ];
  }

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(v)) return v.filter((e) => e && e.id && e.title && e.date);
    } catch (e) {}
    return samples();
  }
  let list = load();

  /* ---------- 동기화 ---------- */
  let sync = "local";
  let api = null;
  const setSync = (s) => { sync = s; document.dispatchEvent(new CustomEvent("jj:events-sync", { detail: { state: s } })); };
  const changed = () => document.dispatchEvent(new CustomEvent("jj:events"));
  function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }

  let pending = [];
  let queueKey;
  let syncing = false;
  function persistQueue() {
    localStorage.setItem(queueKey, JSON.stringify(pending));
  }
  function overlay(remote) {
    const byId = new Map(remote.map(event => [event.id, event]));
    for (const { action, payload } of pending) {
      if (action === "eventDelete") byId.delete(payload.id);
      else byId.set(payload.event.id, payload.event);
    }
    const next = [...byId.values()];
    if (JSON.stringify(next) === JSON.stringify(list)) return;
    list = next;
    saveLocal();
    changed();
  }
  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + (JJ.cloud.user()?.email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) {}
    list = [];
    overlay(pre?.eventsVersion === 1 ? pre.settings?.events || [] : []);
    window.addEventListener("online", refresh);
    JJ.cloud.onReturn(refresh); // 다녀오면 다시 불러옴 (30초 안에 또 오면 건너뜀)
    setInterval(() => { if (!document.hidden) refresh(); }, 60000);
    // 로그인 때 방금 받은 설정(pre)에 일정이 들어 있으므로 같은 읽기를 바로 또 하지 않음 (로그인 대기 한 번 줄임)
    if (pre?.eventsVersion === 1 && !pending.length) setSync("drive");
    else await refresh();
  }
  async function refresh() {
    if (!api || syncing) return;
    syncing = true;
    try {
      if (pending.length) setSync("saving");
      const settings = await api("settings");
      if (settings.eventsVersion !== 1) { setSync("unsupported"); return; }
      let remote = settings.settings?.events || [];
      while (pending.length) {
        const { action, payload } = pending[0];
        const res = await api(action, payload);
        remote = res.events;
        pending.shift();
        sent++; // 이 저장보다 먼저 읽은 목록(fresh)은 옛것
        persistQueue();
        overlay(remote);
      }
      overlay(remote);
      setSync("drive");
    } catch (e) {
      setSync("error");
    } finally { syncing = false; }
  }
  // 지난번 기록으로 먼저 연 뒤(cloud.js) 새 기록이 왔을 때. 그 사이 일정을 고치거나 저장이 끝났으면(sent) 받은 것이 옛것일 수 있어 다시 읽음
  let sent = 0;
  function fresh(pre, mark) {
    if (syncing || pending.length || sent !== mark || pre?.eventsVersion !== 1) { refresh(); return; }
    overlay(pre.settings?.events || []);
    setSync("drive");
  }
  function send(action, payload) {
    if (!api) return;
    sent++;
    pending.push({ action, payload: JSON.parse(JSON.stringify(payload)) });
    try { persistQueue(); } catch (e) { JJ.toast("이 기기에 재시도 목록을 보관할 수 없어요."); }
    refresh();
  }

  /* ---------- 조회 ---------- */
  const sortKey = (e) => `${e.date} ${e.time || "00:00"}`;
  function all() { return list.slice().sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : 1)); }
  function get(id) { return list.find((e) => e.id === id) || null; }
  // a~b 사이에 하루라도 걸치는 일정
  function inRange(a, b) { return all().filter((e) => e.date <= b && (e.end || e.date) >= a); }
  function onDay(d) { return inRange(d, d); }
  function thisWeek(at) { const w = weekInfo(at || today()); return { ...w, events: inRange(w.start, w.end) }; }

  // C. STUDIO 에서 보낸 일정 — 여기서는 보기만, 고치기 · 지우기는 C. STUDIO 에서 (docs/STUDIO_LINK.md)
  const fromStudio = (e) => String(e?.id || "").startsWith("cs-");

  function whoLabel(who) {
    const p = JJ.config.people || ["", ""];
    return who === "p1" ? p[0] : who === "p2" ? p[1] : "함께";
  }
  function timeLabel(e) {
    if (!e.time) return "종일";
    return e.endTime ? `${e.time}–${e.endTime}` : e.time;
  }

  /* ---------- 등록 · 수정 · 삭제 ---------- */
  function validate(input) {
    if (!String(input.title || "").trim()) return { field: "title", message: "일정 이름을 입력해 주세요." };
    if (!JJ.anniv.isValidISO(input.date)) return { field: "date", message: "날짜를 선택해 주세요." };
    if (input.end && input.end < input.date) return { field: "end", message: "끝나는 날은 시작일과 같거나 그 뒤여야 해요." };
    if (input.time && input.endTime && (input.end || input.date) === input.date && input.endTime < input.time) {
      return { field: "endTime", message: "끝나는 시간이 시작 시간보다 빨라요." };
    }
    return null;
  }
  function fromInput(input) {
    const allDay = !!input.allDay;
    return {
      petCategory: String(input.petCategory || "").slice(0,20),
      title: String(input.title).trim().slice(0, LIMITS.title),
      date: input.date,
      end: input.end && input.end >= input.date ? input.end : input.date,
      time: allDay ? "" : input.time || "",
      endTime: allDay ? "" : input.endTime || "",
      who: ["both", "p1", "p2"].includes(input.who) ? input.who : "both",
      place: String(input.place || "").trim().slice(0, LIMITS.place),
      memo: String(input.memo || "").trim().slice(0, LIMITS.memo),
    };
  }
  // id: 정해진 이름으로 등록할 때만 (가족 전통의 촬영 일정 — 한 해에 하나)
  function add(input, id) {
    const err = validate(input);
    if (err) throw Object.assign(new Error(err.message), { field: err.field });
    const me = JJ.cloud && JJ.cloud.user && JJ.cloud.user();
    const e = { id: id || (input.maji ? "maji-" : "e") + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...fromInput(input), createdBy: (me && me.email) || "", createdByName: ((me && me.name) || "").trim().slice(0, 40) };
    list.push(e);
    saveLocal(); changed();
    send("eventSave", { event: e });
    return e;
  }
  function update(id, input) {
    const e = get(id);
    if (!e) throw new Error("이미 삭제된 일정이에요.");
    const err = validate(input);
    if (err) throw Object.assign(new Error(err.message), { field: err.field });
    Object.assign(e, fromInput(input));
    delete e.sample;
    saveLocal(); changed();
    send("eventSave", { event: e });
    return e;
  }
  function remove(id) {
    list = list.filter((e) => e.id !== id);
    saveLocal(); changed();
    send("eventDelete", { id });
  }

  /* 등록자 이름 — 이메일은 화면에 보이지 않게.
     ① 저장된 이름 ② 내가 등록한 일정이면 내 구글 계정 이름
     ③ 상대가 등록한 예전 일정이면 config.people 중 내가 아닌 사람 ④ 모르면 빈 값(표시 안 함) */
  function creatorName(e) {
    if (!e) return "";
    if (e.createdByName) return e.createdByName;
    if (!e.createdBy) return "";
    const me = JJ.cloud && JJ.cloud.user && JJ.cloud.user();
    if (!me) return "";
    if (me.email && me.email === e.createdBy) return (me.name || "").trim();
    const p = JJ.config.people || [];
    const mine = p.findIndex((n) => n && (me.name || "").includes(n));
    return mine >= 0 && p.length === 2 ? p[1 - mine] : "";
  }

  return {
    all, get, inRange, onDay, thisWeek, weekInfo, weekStart, addDays, weekday,
    whoLabel, timeLabel, creatorName, fromStudio, validate, add, update, remove, refresh,
    attachCloud, fresh, sent: () => sent, syncState: () => sync, LIMITS,
  };
})();

