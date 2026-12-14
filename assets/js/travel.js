/**
 * 여행 관리 저장소 (신혼여행 · 이후 국내/해외 여행 공용)
 * ---------------------------------------------------------
 * Trip: { id, kind, info, items: { days, schedule, transport, budget, tasks, packing, cart, places, bookings, notes } }
 *   - 모든 항목은 고유 id 로 서로 연결 (예: schedule.transportId → transport.id, transport.budgetId → budget.id)
 *   - 금액의 원본은 「경비(budget)」 하나 → 교통 · 예약 · 장바구니는 budgetId 로만 가리켜 중복 집계하지 않음
 * 저장
 *   - 처음에는 빈 여행. 구글 시트 자료(travel-seed.js)는 개요의 「시트 자료」에서 적용 · 해제 (사용자 선택)
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 travelPut / travelDelete 로 「한 건씩」 (두 사람이 동시에 써도 덮어쓰지 않음)
 *     여러 건을 한 번에 바꿀 때(시트 자료 적용 · 해제)는 travelBulk 하나로 (서버 travelVersion 2)
 *     보내지 못한 변경은 기기에 쌓아 두었다가 다시 보냄
 *   - 맛집탐방(food · foodVotes)은 서버 travelVersion 3 부터 저장. 그 전 서버면 이 기기에만 보관했다가(localOps)
 *     서버가 업데이트되면 그때 한 번에 보냄 (옛 서버에 보내면 「알 수 없는 항목」 오류로 대기열이 막히므로)
 *   - 예산관리 공동 잔액(fund — 환불 · 사용 · 보관자 변경 · 조정, views/budget-fund.js)은 서버 travelVersion 5 부터. 같은 방식으로 기다림
 *   - 예산관리 지출 분담(split — 예산 줄마다 준호 · 조안 부담, views/budget-split.js)은 서버 travelVersion 6 부터. 같은 방식으로 기다림
 */
window.JJ = window.JJ || {};

JJ.travel = (function () {
  const KEY = "jj.travel.v1";
  const COLLS = ["days", "schedule", "transport", "budget", "tasks", "packing", "cart", "places", "bookings", "notes", "food", "foodVotes", "spots", "fund", "split"];
  const NEED = { food: 3, foodVotes: 3, spots: 4, fund: 5, split: 6 }; // 이 항목을 받는 서버 travelVersion (없으면 처음부터)

  // 빈 신혼여행 (기간 · 도시 · 일정 없음)
  function emptyTrip() { return { id: "honeymoon", kind: "honeymoon", info: { title: "신혼여행" }, items: {} }; }
  function seedDoc() { return { version: 1, trips: { honeymoon: emptyTrip() } }; }
  function load() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && v.trips) return v; } catch (e) {}
    return seedDoc();
  }
  let doc = load();

  /* ---------- 동기화 ---------- */
  let sync = "local";
  let api = null;
  let pending = [];
  let queueKey = KEY + ".pending";
  let syncing = false;
  let version = 0;
  let localOps = []; // 서버가 아직 받지 못하는 항목(NEED)의 변경 — 이 기기에만
  let localKey = KEY + ".v3local";
  const needOf = (op) => { const p = op.payload || {}; return op.action === "travelBulk" ? Math.max(0, ...(p.ops || []).map((o) => NEED[o.coll] || 0)) : op.action === "travelSeed" ? 0 : NEED[p.coll] || 0; };
  const persistLocal = () => { try { localStorage.setItem(localKey, JSON.stringify(localOps)); } catch (e) {} };
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const setSync = (s) => { sync = s; emit("jj:travel-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); } catch (e) {} };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 로컬에서 한 건 적용 (서버 응답 위에 아직 못 보낸 변경을 다시 얹을 때도 사용)
  function apply(d, op) {
    const p = op.payload;
    if (op.action === "travelSeed") { if (!d.trips[p.trip.id]) d.trips[p.trip.id] = JSON.parse(JSON.stringify(p.trip)); return; }
    const trip = d.trips[p.trip] || (d.trips[p.trip] = { id: p.trip, kind: p.trip, info: {}, items: {} });
    trip.items = trip.items || {};
    if (op.action === "travelPut") {
      if (p.coll === "info") { trip.info = p.item; return; }
      const list = trip.items[p.coll] || (trip.items[p.coll] = []);
      const i = list.findIndex((x) => x.id === p.item.id);
      if (i >= 0) list[i] = { ...list[i], ...p.item }; else list.push(p.item);
    } else if (op.action === "travelBulk") {
      p.ops.forEach((o) => apply(d, { action: o.del ? "travelDelete" : "travelPut", payload: { trip: p.trip, coll: o.coll, item: o.item, id: o.id } }));
    } else if (op.action === "travelDelete") {
      trip.items[p.coll] = (trip.items[p.coll] || []).filter((x) => x.id !== p.id);
    }
  }
  function adopt(remote) {
    const next = JSON.parse(JSON.stringify(remote));
    pending.forEach((op) => apply(next, op));
    localOps.forEach((op) => apply(next, op));
    if (JSON.stringify(next) === JSON.stringify(doc)) return;
    doc = next;
    saveLocal();
    emit("jj:travel");
  }

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + (JJ.cloud.user()?.email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    version = pre?.travelVersion || 0;
    localKey = KEY + ".v3local." + (JJ.cloud.user()?.email || "");
    try { localOps = JSON.parse(localStorage.getItem(localKey) || "[]"); } catch (e) { localOps = []; }
    if (localOps.some((o) => needOf(o) <= version)) { pending.push(...localOps.filter((o) => needOf(o) <= version)); localOps = localOps.filter((o) => needOf(o) > version); persistQueue(); persistLocal(); } // 서버가 업데이트됨 → 모아 둔 맛집 변경 보내기
    if (version < 1) { setSync("unsupported"); return; } // 서버가 아직 옛 버전 → 이 기기에만
    window.addEventListener("online", refresh);
    JJ.cloud.onReturn(refresh); // 다녀오면 다시 불러옴 (30초 안에 또 오면 건너뜀)
    await refresh();
  }
  async function refresh() {
    if (!api || syncing) return;
    syncing = true;
    try {
      const known = sync === "drive"; // 이번 접속에서 서버와 이미 맞춘 상태
      if (pending.length) setSync("saving");
      // 저장만 남았으면 먼저 읽지 않음 — 저장 응답이 서버의 최신 전체 자료(읽기 한 번 절약)
      let res = known && pending.length ? null : await api("travelGet");
      while (pending.length) {
        res = await api(pending[0].action, pending[0].payload);
        pending.shift();
        persistQueue();
      }
      if (!res) res = await api("travelGet"); // 저장이 모두 거절된 경우
      adopt(res.travel);
      setSync("drive");
    } catch (e) {
      setSync("error");
    } finally { syncing = false; }
  }
  function send(action, payload) {
    const op = { action, payload: JSON.parse(JSON.stringify(payload)) };
    apply(doc, op);
    saveLocal();
    emit("jj:travel");
    if (!api || sync === "unsupported") return;
    if (needOf(op) > version) { localOps.push(op); persistLocal(); return; } // 옛 서버 → 이 기기에만
    pending.push(op);
    persistQueue();
    refresh();
  }

  /* ---------- 조회 · 변경 ---------- */
  const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
  function trip(id) { return doc.trips[id] || null; }
  function trips() { return Object.values(doc.trips || {}); } // 모든 여행 (신혼여행이 여러 개일 수 있음)
  const rows = (id, coll) => { const t = trip(id); return ((t && t.items && t.items[coll]) || []).slice().sort(byOrder); };
  // 삭제한 분류와 함께 보관 중인 경비(trash)는 어느 화면에서도 보이지 않음 — 복구할 때만 trashed() 로 읽음 (budget.js)
  function items(id, coll) { const xs = rows(id, coll); return coll === "budget" ? xs.filter((x) => !x.trash) : xs; }
  function trashed(id) { return rows(id, "budget").filter((x) => x.trash && x.trash.key); }
  function get(id, coll, itemId) { return items(id, coll).find((x) => x.id === itemId) || null; }
  function newId(prefix) { return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`; }
  function put(id, coll, item) {
    if (!COLLS.includes(coll)) throw new Error("알 수 없는 항목");
    const list = items(id, coll);
    if (!item.id) item.id = newId(coll.slice(0, 2));
    if (item.order == null) item.order = (list.length ? Math.max(...list.map((x) => x.order || 0)) : 0) + 1;
    send("travelPut", { trip: id, coll, item });
    return item;
  }
  function remove(id, coll, itemId) { send("travelDelete", { trip: id, coll, id: itemId }); }
  // 여러 건 한 번에: ops = [{ coll, item } | { coll, id, del: true }]. 옛 서버(travelVersion 1)는 한 건씩
  function bulk(id, ops) {
    if (!ops.length) return;
    if (api && version < 2) { ops.forEach((o) => (o.del ? remove(id, o.coll, o.id) : send("travelPut", { trip: id, coll: o.coll, item: o.item }))); return; }
    for (let i = 0; i < ops.length; i += 300) send("travelBulk", { trip: id, ops: ops.slice(i, i + 300) });
  }
  function setInfo(id, info) { send("travelPut", { trip: id, coll: "info", item: info }); }
  // 같은 목록 안에서 위/아래로 (order 를 서로 바꿔 두 건만 저장)
  function move(id, coll, itemId, dir, filter) {
    const list = items(id, coll).filter(filter || (() => true));
    const i = list.findIndex((x) => x.id === itemId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const a = { ...list[i] }, b = { ...list[j] };
    [a.order, b.order] = [b.order, a.order];
    if (a.order === b.order) b.order = a.order + dir * -1;
    send("travelPut", { trip: id, coll, item: a });
    send("travelPut", { trip: id, coll, item: b });
  }

  return { trip, trips, items, trashed, get, put, remove, bulk, setInfo, move, newId, attachCloud, syncState: () => sync, COLLS,
    // 이 항목이 드라이브에 저장되는지 (맛집탐방은 서버 travelVersion 3 부터)
    collSync: (coll) => (api && version >= 1 && version < (NEED[coll] || 0) ? "unsupported" : sync) };
})();
