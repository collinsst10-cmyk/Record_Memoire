/**
 * 카페탐방 저장소 (2026-11-29)
 * ---------------------------------------------------------
 *   cafes   : 카페 한 곳 { id, name, address, lat, lng, image, link, reason, wish, by, byName, createdAt }
 *             wish = 「가보고 싶은 카페」로 등록했는지. 방문 기록이 있으면 방문한 카페, 없고 wish 면 가보고 싶은 카페
 *   visits  : 방문 한 번 { id, cafeId, date, menu, cost, media: [{ id, thumb, type, name }], cover }  — 같은 카페에 여러 건
 *   reviews : 방문 · 사람마다 한 건 { id: 방문id--p0|p1, visitId, person, stars, text, again }  — 두 사람이 동시에 써도 덮어쓰지 않음
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 cafeBulk 로 바뀐 항목만 (드라이브 「Record JJ/cafes.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(cafeVersion 없음)이면 이 기기에만 두고, 업데이트되면 보냄
 *   - 예시 데이터 없음 (처음에는 빈 상태)
 */
window.JJ = window.JJ || {};

JJ.cafes = (function () {
  const KEY = "jj.cafes.v1";
  const COLLS = ["cafes", "visits", "reviews"];
  const copy = (v) => JSON.parse(JSON.stringify(v));
  function tidy(d) {
    const items = (d && d.items) || {};
    return { version: 1, items: Object.fromEntries(COLLS.map((c) => [c, Array.isArray(items[c]) ? items[c].filter((x) => x && x.id) : []])) };
  }
  function load() { try { return tidy(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return tidy(); } }

  let doc = load();
  let api = null, version = 0, sync = "local", syncing = false;
  let pending = [], queueKey = KEY + ".pending";
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const setSync = (s) => { sync = s; emit("jj:cafes-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); return true; } catch (e) { return false; } };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 변경 묶음 적용 (서버 cafeBulk_ 와 같은 규칙: 카페를 지우면 방문 · 평가까지, 방문을 지우면 평가까지)
  function apply(d, ops) {
    ops.forEach((o) => {
      const list = d.items[o.coll];
      if (!list) return;
      if (!o.del) {
        const i = list.findIndex((x) => x.id === o.item.id);
        if (i >= 0) list[i] = { ...list[i], ...o.item }; else list.push(o.item);
        return;
      }
      d.items[o.coll] = list.filter((x) => x.id !== o.id);
      if (o.coll === "cafes") d.items.visits = d.items.visits.filter((v) => v.cafeId !== o.id);
      if (o.coll !== "reviews") { const ids = new Set(d.items.visits.map((v) => v.id)); d.items.reviews = d.items.reviews.filter((r) => ids.has(r.visitId)); }
    });
  }
  function adopt(remote) {
    const next = tidy(copy(remote));
    pending.forEach((ops) => apply(next, ops));
    if (JSON.stringify(next) === JSON.stringify(doc)) return;
    doc = next;
    saveLocal();
    emit("jj:cafes");
  }

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() || {}).email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    version = (pre && pre.cafeVersion) || 0;
    if (pre && pre.error) version = 1; // 설정 응답을 못 받았을 뿐이면 저장 서버에 직접 물어봄
    if (version < 1) { setSync("unsupported"); return; }
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    await refresh();
  }
  async function refresh() {
    if (!api || version < 1 || syncing) return;
    syncing = true;
    try {
      if (pending.length) setSync("saving");
      let res = await api("cafeGet");
      while (pending.length) {
        try { res = await api("cafeBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요."); // 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
        }
        pending.shift();
        persistQueue();
      }
      adopt(res.cafes);
      setSync("drive");
    } catch (e) {
      setSync("error");
    } finally { syncing = false; }
  }
  // 여러 건을 한 번에: [{ coll, item } | { coll, id, del: true }]
  function send(list) {
    const ops = copy(list);
    const before = copy(doc);
    apply(doc, ops);
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요. 사진을 줄여 주세요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:cafes");
    refresh();
  }

  /* ---------- 조회 ---------- */
  const cafe = (id) => doc.items.cafes.find((x) => x.id === id) || null;
  const visit = (id) => doc.items.visits.find((x) => x.id === id) || null;
  const newest = (a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (a.createdAt || "") < (b.createdAt || "") ? 1 : -1);
  const visits = (cafeId) => doc.items.visits.filter((v) => (cafeId ? v.cafeId === cafeId : cafe(v.cafeId))).sort(newest);
  const reviews = (visitId) => [0, 1].map((p) => doc.items.reviews.find((r) => r.visitId === visitId && r.person === p) || null);
  const cafes = () => doc.items.cafes.slice();
  const isVisited = (c) => doc.items.visits.some((v) => v.cafeId === c.id);
  const wishes = () => cafes().filter((c) => !isVisited(c)).sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  const visited = () => cafes().filter(isVisited).sort((a, b) => newest(visits(a.id)[0], visits(b.id)[0]));
  const avg = (xs) => (xs.length ? xs.reduce((s, n) => s + n, 0) / xs.length : null);
  const visitStars = (id) => avg(reviews(id).filter((r) => r && r.stars).map((r) => r.stars));
  const cafeStars = (id) => avg(visits(id).flatMap((v) => reviews(v.id)).filter((r) => r && r.stars).map((r) => r.stars));
  // 다시 가고 싶은 카페: 두 사람 각자의 가장 최근 재방문 의사 중 한 명이라도 「다시 갈래요」
  const again = (id) => [0, 1].some((p) => { const r = visits(id).map((v) => reviews(v.id)[p]).find((x) => x && x.again); return !!r && r.again === "yes"; });

  const norm = (s) => String(s || "").toLowerCase().replace(/[\s·・.,'"()\-_/]/g, "");
  function near(a, b) {
    if (a.lat == null || b.lat == null) return false;
    const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r;
    return Math.hypot(x, y) * 6371000 < 150;
  }
  // 같은 카페로 보는 기준: 이름이 같고 (주소가 같거나, 150m 안이거나, 한쪽이라도 위치 정보가 없음)
  function same(x, skipId) {
    const n = norm(x.name);
    if (!n) return null;
    return doc.items.cafes.find((c) => c.id !== skipId && norm(c.name) === n &&
      ((!x.address && x.lat == null) || (!c.address && c.lat == null) || (x.address && norm(x.address) === norm(c.address)) || near(x, c))) || null;
  }

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { cafes, cafe, visits, visit, reviews, wishes, visited, isVisited, again, visitStars, cafeStars, same, norm, send, newId, attachCloud, refresh, syncState: () => sync };
})();
