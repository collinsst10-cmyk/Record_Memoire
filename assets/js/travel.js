/**
 * 여행 관리 저장소 (신혼여행 · 이후 국내/해외 여행 공용)
 * ---------------------------------------------------------
 * Trip: { id, kind, info, items: { days, schedule, transport, budget, tasks, packing, cart, places, bookings, notes } }
 *   - 모든 항목은 고유 id 로 서로 연결 (예: schedule.transportId → transport.id, transport.budgetId → budget.id)
 *   - 금액의 원본은 「경비(budget)」 하나 → 교통 · 예약 · 장바구니는 budgetId 로만 가리켜 중복 집계하지 않음
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage). 처음엔 시트에서 옮긴 신혼여행 자료(travel-seed.js)
 *   - 클라우드 모드: 서버 travelPut / travelDelete 로 「한 건씩」 (두 사람이 동시에 써도 덮어쓰지 않음)
 *     서버에 신혼여행이 없을 때만 travelSeed 로 최초 자료를 한 번 올림 (서버가 중복을 막음)
 *     보내지 못한 변경은 기기에 쌓아 두었다가 다시 보냄
 */
window.JJ = window.JJ || {};

JJ.travel = (function () {
  const KEY = "jj.travel.v1";
  const COLLS = ["days", "schedule", "transport", "budget", "tasks", "packing", "cart", "places", "bookings", "notes"];

  function seedDoc() { return { version: 1, trips: { honeymoon: JJ.travelSeed.honeymoon() } }; }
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
    } else if (op.action === "travelDelete") {
      trip.items[p.coll] = (trip.items[p.coll] || []).filter((x) => x.id !== p.id);
    }
  }
  function adopt(remote) {
    const next = JSON.parse(JSON.stringify(remote));
    pending.forEach((op) => apply(next, op));
    if (JSON.stringify(next) === JSON.stringify(doc)) return;
    doc = next;
    saveLocal();
    emit("jj:travel");
  }

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + (JJ.cloud.user()?.email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    if (pre?.travelVersion !== 1) { setSync("unsupported"); return; } // 서버가 아직 옛 버전 → 이 기기에만
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    await refresh();
  }
  async function refresh() {
    if (!api || syncing) return;
    syncing = true;
    try {
      if (pending.length) setSync("saving");
      let res = await api("travelGet");
      // 서버에 신혼여행이 없으면 최초 자료를 한 번 올림 (이미 있으면 서버가 무시)
      if (!res.travel?.trips?.honeymoon && !pending.some((o) => o.action === "travelSeed")) {
        pending.unshift({ action: "travelSeed", payload: { trip: JJ.travelSeed.honeymoon() } });
        persistQueue();
      }
      while (pending.length) {
        res = await api(pending[0].action, pending[0].payload);
        pending.shift();
        persistQueue();
      }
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
    pending.push(op);
    persistQueue();
    refresh();
  }

  /* ---------- 조회 · 변경 ---------- */
  const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
  function trip(id) { return doc.trips[id] || null; }
  function items(id, coll) { const t = trip(id); return ((t && t.items && t.items[coll]) || []).slice().sort(byOrder); }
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

  return { trip, items, get, put, remove, setInfo, move, newId, attachCloud, syncState: () => sync, COLLS };
})();
