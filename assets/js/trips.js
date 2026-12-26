/**
 * 여행 계획 저장소
 * ---------------------------------------------------------
 * Trip: { id, title, destination, start, end, memo, checklist: [{ id, text, done }] }
 * - 상태: 다가오는 여행(출발까지 N일) · 여행 중(N일째) · 다녀온 여행 — 날짜만으로 자동 계산
 * - 저장: 이 브라우저(localStorage) + 클라우드 모드에서는 드라이브 settings.trips 와 동기화
 * - 미리보기 모드에서는 예시 여행 2개를 보여주되, 예시(sample)는 드라이브에 올리지 않음
 */
window.JJ = window.JJ || {};

JJ.trips = (function () {
  const KEY = "jj.trips.v1";
  const LIMITS = { title: 40, destination: 40, memo: 1000, item: 60 };

  /* ---------- 날짜 (UTC 자정 기준, 시간대 오차 없음) ---------- */
  const utcDay = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
  const today = () => JJ.anniv.todayISO();
  const addDays = (iso, n) => {
    const t = new Date((utcDay(iso) + n) * 86400000);
    return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
  };
  const uid = () => "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  function status(t, at) {
    const now = utcDay(at || today());
    const s = utcDay(t.start), e = utcDay(t.end || t.start);
    const nights = e - s;
    if (now < s) return { state: "upcoming", daysUntil: s - now, nights };
    if (now > e) return { state: "past", daysAgo: now - e, nights };
    return { state: "ongoing", dayN: now - s + 1, days: nights + 1, nights };
  }

  /* ---------- 예시 (미리보기 모드) ---------- */
  function samples() {
    const t = today();
    return [
      {
        id: "sample-jeju", sample: true, title: "겨울 제주, 3박 4일", destination: "제주 애월",
        start: addDays(t, 23), end: addDays(t, 26),
        memo: "첫날은 공항 근처에서 쉬고, 둘째 날 아침 일찍 한라산 영실 코스.",
        checklist: [
          { id: "c1", text: "항공권 예약", done: true },
          { id: "c2", text: "렌터카 예약", done: true },
          { id: "c3", text: "숙소 체크인 시간 확인", done: false },
          { id: "c4", text: "등산화 챙기기", done: false },
        ],
      },
      {
        id: "sample-jinhae", sample: true, title: "봄, 벚꽃 보러", destination: "경남 진해",
        start: addDays(t, 125), end: addDays(t, 126),
        memo: "여좌천은 아침 일찍. 경화역도 들르기.",
        checklist: [{ id: "c1", text: "KTX 예매", done: false }],
      },
    ];
  }

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(v)) return v.filter((t) => t && t.id && t.title && t.start);
    } catch (e) {}
    return samples();
  }
  let list = load();

  /* ---------- 드라이브 동기화 ---------- */
  let sync = "local";
  let api = null;
  let planSupported = false;
  let pushing = Promise.resolve();
  const setSync = (s) => { sync = s; document.dispatchEvent(new CustomEvent("jj:trips-sync", { detail: { state: s } })); };

  // 지난번 기록으로 먼저 열 때 (cloud.js): 보여 주기만 하고 서버에는 보내지 않음(api 없음).
  // 그 사이 고친 것은 새 기록이 오면 attachCloud 가 그 위에 얹어 보냄 — 옛 목록 전체를 올려 상대가 바꾼 것을 덮지 않게
  let shownBase = null;
  function showSaved(remote) {
    list = remote || [];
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
      const remote = data.settings && Array.isArray(data.settings.trips) ? data.settings.trips : null;
      planSupported = data.tripPlanVersion === 1;
      if (!planSupported && list.some((t) => t.plan)) { setSync("unsupported"); return; }
      setSync("drive");
      if (remote) {
        list = mergeShown(remote);
        saveLocal();
        if (list !== remote) push();
      } else {
        list = list.filter((t) => !t.sample); // 예시는 버림
        saveLocal();
        if (list.length) push();
      }
    } catch (e) {
      list = list.filter((t) => !t.sample);
      setSync(e && e.code === "bad_request" ? "unsupported" : "error");
    }
  }
  function push() {
    if (!api || sync === "unsupported") return pushing;
    const snapshot = list.filter((t) => !t.sample).map((t) => ({ ...t, checklist: (t.checklist || []).map((c) => ({ ...c })) }));
    if (!planSupported && snapshot.some((t) => t.plan)) { setSync("unsupported"); return pushing; }
    pushing = pushing
      .then(() => api("saveSettings", { settings: { trips: snapshot } }))
      .then((res) => {
        // 예전 서버는 trips 를 모르고 그냥 넘어감 → 응답에 trips 가 없으면 '서버 업데이트 필요'
        setSync(res && res.settings && Array.isArray(res.settings.trips) ? "drive" : "unsupported");
      })
      .catch((e) => {
        setSync(e.code === "bad_request" ? "unsupported" : "error");
        if (JJ.toast) JJ.toast("드라이브에 저장하지 못했어요. 이 기기에는 저장되어 있어요.");
      });
    return pushing;
  }
  function saveLocal() {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }
  function persist() {
    saveLocal();
    document.dispatchEvent(new CustomEvent("jj:trips"));
    push();
  }

  /* ---------- 공개 API ---------- */
  const byStart = (a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0);
  function all() { return list.slice().sort(byStart); }
  function get(id) { return list.find((t) => t.id === id) || null; }
  function upcoming() { return all().filter((t) => status(t).state !== "past"); }    // 여행 중 포함, 가까운 순
  function past() { return all().filter((t) => status(t).state === "past").reverse(); } // 최근 다녀온 순
  function next() { return upcoming()[0] || null; }

  function parseChecklist(text, prev) {
    const old = new Map((prev || []).map((c) => [c.text, c]));
    return String(text || "").split(/\n+/).map((s) => s.trim().slice(0, LIMITS.item)).filter(Boolean).slice(0, 50)
      .map((s) => old.get(s) ? { ...old.get(s) } : { id: uid(), text: s, done: false });
  }
  function validate(input) {
    const title = String(input.title || "").trim();
    if (!title) return { field: "title", message: "여행 이름을 입력해 주세요." };
    if (!JJ.anniv.isValidISO(input.start)) return { field: "start", message: "출발 날짜를 선택해 주세요." };
    if (input.end && !JJ.anniv.isValidISO(input.end)) return { field: "end", message: "돌아오는 날짜를 확인해 주세요." };
    if (input.end && input.end < input.start) return { field: "end", message: "돌아오는 날은 출발일과 같거나 그 뒤여야 해요." };
    return null;
  }
  function fromInput(input, prev) {
    return {
      title: String(input.title).trim().slice(0, LIMITS.title),
      destination: String(input.destination || "").trim().slice(0, LIMITS.destination),
      start: input.start,
      end: input.end || input.start,
      memo: String(input.memo || "").trim().slice(0, LIMITS.memo),
      plan: input.plan ?? prev?.plan,
      checklist: parseChecklist(input.checklist, prev && prev.checklist),
    };
  }
  function add(input) {
    const err = validate(input);
    if (err) throw Object.assign(new Error(err.message), { field: err.field });
    const t = { id: uid(), ...fromInput(input) };
    list.push(t);
    persist();
    return t;
  }
  function update(id, input) {
    const t = get(id);
    if (!t) throw new Error("이미 삭제된 여행이에요.");
    const err = validate(input);
    if (err) throw Object.assign(new Error(err.message), { field: err.field });
    Object.assign(t, fromInput(input, t));
    delete t.sample; // 고치면 예시가 아니라 내 여행
    persist();
    return t;
  }
  function remove(id) {
    list = list.filter((t) => t.id !== id);
    persist();
  }
  function toggleItem(id, itemId) {
    const t = get(id);
    const c = t && (t.checklist || []).find((x) => x.id === itemId);
    if (!c) return;
    c.done = !c.done;
    persist();
  }

  return {
    all, get, upcoming, past, next, status, add, update, remove, toggleItem, validate,
    attachCloud, showSaved, syncState: () => sync, LIMITS,
  };
})();
