/**
 * 기념일 · 경과 일수(D+) 시스템
 * ---------------------------------------------------------
 * - 여러 기념일(첫 만남, 연애 시작일, 결혼기념일 …)을 등록·수정·삭제하고, 하나를 「대표」로 지정
 * - 경과 일수는 기준일을 1일째로 세는 D+ 방식 (기준일 당일 = D+1). 남은 날 세기(D-)는 쓰지 않음
 * - 날짜는 "YYYY-MM-DD" 문자열로만 다루고, 계산은 UTC 자정끼리 빼서 시간대·서머타임 오차가 없음
 * - 화면의 숫자는 data-elapsed 속성으로 표시해 두면 자정에 자동으로 다시 계산됨
 *
 * 저장 위치: 이 브라우저(localStorage). 드라이브 동기화는 다음 단계에서 JJ.anniv 의 load/save 만 바꾸면 됨.
 */
window.JJ = window.JJ || {};

JJ.anniv = (function () {
  const KEY = "jj.anniversaries.v1";
  const MAX_NAME = 20;

  /* ---------- 날짜 계산 (시간대 안전) ---------- */
  function utcDay(iso) {
    const [y, m, d] = String(iso).split("-").map(Number);
    return Date.UTC(y, m - 1, d) / 86400000;
  }
  function todayISO() {
    const n = new Date(); // 사용자의 현지 날짜 기준 "오늘"
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  }
  // 기준일 당일 = 1. 아직 오지 않은 날이면 0 이하
  function elapsed(iso, today) {
    return utcDay(today || todayISO()) - utcDay(iso) + 1;
  }
  function isValidISO(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return false;
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }
  // 다음 100일 단위 · 다음 주년 (표시용, 날짜만 보여주고 D- 로 세지 않음)
  function milestones(iso) {
    const n = elapsed(iso);
    const next100 = Math.max(100, Math.ceil((n + 1) / 100) * 100);
    const at100 = shift(iso, next100 - 1);
    const [y, m, d] = iso.split("-").map(Number);
    const t = todayISO();
    let years = Number(t.slice(0, 4)) - y;
    let at = isoOf(y + years, m, d);
    if (at <= t) { years += 1; at = isoOf(y + years, m, d); }
    return { hundred: { days: next100, date: at100 }, year: { years, date: at } };
  }
  function shift(iso, days) {
    const t = (utcDay(iso) + days) * 86400000;
    const dt = new Date(t);
    return isoOf(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  function isoOf(y, m, d) {
    // 2/29 기념일은 평년에는 2/28 로
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return `${y}-${String(m).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
  }

  /* ---------- 저장 ---------- */
  function defaults() {
    return [{ id: "together", name: "우리가 함께한 날", date: JJ.config.togetherSince, primary: true }];
  }
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(v) && v.length) return v.filter((a) => a && a.id && isValidISO(a.date));
    } catch (e) {}
    return defaults();
  }
  let list = load();
  ensurePrimary();

  /* ---------- 드라이브 동기화 (클라우드 모드) ----------
   * local       : 미리보기 모드 — 이 브라우저에만 저장
   * drive       : 드라이브 memories.json 의 settings.anniversaries 와 동기화
   * unsupported : 서버(Apps Script)가 아직 설정 저장을 지원하지 않음 → 이 브라우저에만 저장
   * error       : 마지막 저장 실패
   */
  let sync = "local";
  let api = null;
  let pushing = Promise.resolve();

  function setSync(s) {
    sync = s;
    document.dispatchEvent(new CustomEvent("jj:anniv-sync", { detail: { state: s } }));
  }
  // pre: cloud.boot 가 한 번 불러온 설정 { settings } 또는 { error } — 없으면 직접 불러옴
  // 지난번 기록으로 먼저 열 때 (cloud.js): 보여 주기만 하고 서버에는 보내지 않음(api 없음).
  // 그 사이 고친 것은 새 기록이 오면 attachCloud 가 그 위에 얹어 보냄 — 옛 목록 전체를 올려 상대가 바꾼 것을 덮지 않게
  let shownBase = null;
  function showSaved(remote) {
    list = (remote || []).filter((a) => a && a.id && isValidISO(a.date));
    if (!list.length) list = defaults();
    ensurePrimary();
    shownBase = JSON.parse(JSON.stringify(list));
  }
  function mergeShown(remote) {
    const base = shownBase, mine = list;
    shownBase = null;
    return base ? JJ.mergeById(base, mine, remote) : remote;
  }
  async function attachCloud(apiFn, pre) {
    api = apiFn;
    try {
      if (pre && pre.error) throw pre.error;
      const data = pre && pre.settings ? pre : await api("settings");
      const remote = data.settings && Array.isArray(data.settings.anniversaries) ? data.settings.anniversaries : null;
      setSync("drive");
      if (remote && remote.length) {
        const clean = remote.filter((a) => a && a.id && isValidISO(a.date));
        list = mergeShown(clean);
        ensurePrimary();
        try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
        if (list !== clean) push();
      } else {
        push(); // 드라이브에 아직 없으면 지금 목록을 처음으로 올림
      }
    } catch (e) {
      // 예전 서버는 "알 수 없는 요청" (bad_request) 으로 응답
      setSync(e.code === "bad_request" ? "unsupported" : "error");
    }
  }
  function push() {
    if (!api || sync === "unsupported") return pushing;
    const snapshot = list.map((a) => ({ ...a }));
    pushing = pushing.then(() => api("saveSettings", { settings: { anniversaries: snapshot } }))
      .then(() => setSync("drive"))
      .catch((e) => {
        setSync(e.code === "bad_request" ? "unsupported" : "error");
        if (JJ.toast) JJ.toast("드라이브에 저장하지 못했어요. 이 기기에는 저장되어 있어요.");
      });
    return pushing;
  }

  function persist() {
    ensurePrimary();
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    document.dispatchEvent(new CustomEvent("jj:anniv"));
    push();
  }
  function ensurePrimary() {
    if (list.length && !list.some((a) => a.primary)) list[0].primary = true;
    let seen = false;
    list.forEach((a) => { if (a.primary) { if (seen) a.primary = false; seen = true; } });
  }

  /* ---------- 공개 API ---------- */
  function all() {
    // 대표 먼저, 나머지는 오래된 날짜순
    return list.slice().sort((a, b) => (b.primary - a.primary) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  function primary() { return list.find((a) => a.primary) || null; }
  function get(id) { return list.find((a) => a.id === id) || null; }

  function validate(input) {
    const name = String(input.name || "").trim();
    const date = String(input.date || "");
    if (!name) return { field: "name", message: "기념일 이름을 입력해 주세요." };
    if (name.length > MAX_NAME) return { field: "name", message: `이름은 ${MAX_NAME}자 이내로 적어 주세요.` };
    if (!isValidISO(date)) return { field: "date", message: "날짜를 선택해 주세요." };
    if (date > todayISO()) return { field: "date", message: "오늘 이전의 날짜만 기준일로 정할 수 있어요." };
    return null;
  }
  function add(input) {
    const err = validate(input);
    if (err) throw Object.assign(new Error(err.message), { field: err.field });
    const a = { id: "a" + Date.now().toString(36), name: input.name.trim(), date: input.date, primary: !!input.primary };
    if (a.primary) list.forEach((x) => (x.primary = false));
    list.push(a);
    persist();
    return a;
  }
  function update(id, input) {
    const a = get(id);
    if (!a) throw new Error("이미 삭제된 기념일이에요.");
    const err = validate(input);
    if (err) throw Object.assign(new Error(err.message), { field: err.field });
    a.name = input.name.trim();
    a.date = input.date;
    persist();
    return a;
  }
  function remove(id) {
    list = list.filter((a) => a.id !== id);
    if (!list.length) list = defaults();
    persist();
  }
  function setPrimary(id) {
    list.forEach((a) => (a.primary = a.id === id));
    persist();
  }

  /* ---------- 화면 숫자 자동 갱신 ---------- */
  function format(n) { return Number(n).toLocaleString("ko-KR"); }
  function refresh(root) {
    (root || document).querySelectorAll("[data-elapsed]").forEach((el) => {
      el.textContent = format(elapsed(el.dataset.elapsed));
    });
  }
  let lastDay = todayISO();
  function startAutoRefresh() {
    const tick = () => {
      const t = todayISO();
      if (t !== lastDay) { lastDay = t; refresh(); }
    };
    // 자정 직후 정확히 갱신 + 1분마다 확인(절전·시계 변경 대비) + 탭으로 돌아올 때 확인
    const scheduleMidnight = () => {
      const n = new Date();
      const next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 2);
      setTimeout(() => { tick(); scheduleMidnight(); }, next - n);
    };
    scheduleMidnight();
    setInterval(tick, 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
  }

  return {
    all, primary, get, add, update, remove, setPrimary, validate,
    elapsed, milestones, isValidISO, todayISO, format, refresh, startAutoRefresh,
    attachCloud, showSaved, syncState: () => sync,
    MAX_NAME,
  };
})();
