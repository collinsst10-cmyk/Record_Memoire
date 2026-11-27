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
 * 주차: 월요일 시작, 그 주의 목요일이 속한 달의 N주 (예: 11/30~12/6 → 12월 1주)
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

  function weekStart(d) { return addDays(d, -weekday(d)); }
  // 그 주의 목요일이 속한 달 기준 N주
  function weekInfo(d) {
    const start = weekStart(d);
    const thu = addDays(start, 3);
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

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    list = list.filter((e) => !e.sample); // 클라우드 모드에서는 예시를 쓰지 않음
    try {
      if (pre && pre.error) throw pre.error;
      const data = pre && pre.settings ? pre : await api("settings");
      if (data.eventsVersion !== 1) { setSync("unsupported"); saveLocal(); return; }
      list = Array.isArray(data.settings && data.settings.events) ? data.settings.events : [];
      saveLocal();
      setSync("drive");
      // 다른 사람이 추가한 일정을 보려고 탭으로 돌아올 때마다 새로 불러옴
      document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    } catch (e) {
      setSync(e && e.code === "bad_request" ? "unsupported" : "error");
      saveLocal();
    }
  }
  async function refresh() {
    if (!api || sync !== "drive") return;
    try {
      const data = await api("settings");
      if (Array.isArray(data.settings && data.settings.events)) {
        list = data.settings.events;
        saveLocal();
        changed();
      }
    } catch (e) {}
  }
  async function send(action, payload) {
    if (!api || sync === "unsupported") return;
    try {
      const res = await api(action, payload);
      if (Array.isArray(res.events)) { list = res.events; saveLocal(); setSync("drive"); changed(); }
    } catch (e) {
      setSync(e.code === "bad_request" ? "unsupported" : "error");
      if (JJ.toast) JJ.toast("드라이브에 저장하지 못했어요. 이 기기에는 저장되어 있어요.");
    }
  }

  /* ---------- 조회 ---------- */
  const sortKey = (e) => `${e.date} ${e.time || "00:00"}`;
  function all() { return list.slice().sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : 1)); }
  function get(id) { return list.find((e) => e.id === id) || null; }
  // a~b 사이에 하루라도 걸치는 일정
  function inRange(a, b) { return all().filter((e) => e.date <= b && (e.end || e.date) >= a); }
  function onDay(d) { return inRange(d, d); }
  function thisWeek(at) { const w = weekInfo(at || today()); return { ...w, events: inRange(w.start, w.end) }; }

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
  function add(input) {
    const err = validate(input);
    if (err) throw Object.assign(new Error(err.message), { field: err.field });
    const me = JJ.cloud && JJ.cloud.user && JJ.cloud.user();
    const e = { id: (input.maji ? "maji-" : "e") + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...fromInput(input), createdBy: (me && me.email) || "" };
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

  return {
    all, get, inRange, onDay, thisWeek, weekInfo, weekStart, addDays, weekday,
    whoLabel, timeLabel, validate, add, update, remove, refresh,
    attachCloud, syncState: () => sync, LIMITS,
  };
})();

