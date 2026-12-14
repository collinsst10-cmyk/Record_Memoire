/**
 * 카페탐방 저장소 (2026-11-29)
 * ---------------------------------------------------------
 *   cafes   : 카페 한 곳 { id, name, address, lat, lng, image, link, reason, wish, by, byName, createdAt }
 *             wish = 「가보고 싶은 카페」로 등록했는지. 방문 기록이 있으면 방문한 카페, 없고 wish 면 가보고 싶은 카페
 *   visits  : 방문 한 번 { id, cafeId, date, menu, cost, media: [{ id, thumb, type, name }], cover }  — 같은 카페에 여러 건
 *   reviews : 방문 · 사람마다 한 건 { id: 방문id--p0|p1, visitId, person, stars, text, again }  — 두 사람이 동시에 써도 덮어쓰지 않음
 *   marks   : 처음 달성한 날 { id: bd-챌린지 | rg-시도번호, at }  — 성취도는 저장하지 않고 JJ.cafeQuest 가 계산. 서버 cafeVersion 2 부터 드라이브에 저장
 *   카페에 더 두는 값(2026-11-30): sido · sigungu(지역), types[](유형), art(그림), category(검색 분류 글자), ext(검색 출처 id), src
 *   방문에 더 두는 값: with(함께 방문한 사람), note(기타 메모)
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 cafeBulk 로 바뀐 항목만 (드라이브 「Record JJ/cafes.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(cafeVersion 없음)이면 이 기기에만 두고, 업데이트되면 보냄
 *   - 예시 데이터 없음 (처음에는 빈 상태)
 */
window.JJ = window.JJ || {};

JJ.cafes = (function () {
  const KEY = "jj.cafes.v1";
  const COLLS = ["cafes", "visits", "reviews", "marks"];
  const copy = (v) => JSON.parse(JSON.stringify(v));
  function tidy(d) {
    const items = (d && d.items) || {};
    return { version: 1, items: Object.fromEntries(COLLS.map((c) => [c, Array.isArray(items[c]) ? items[c].filter((x) => x && x.id) : []])) };
  }
  function load() { try { return tidy(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return tidy(); } }

  let doc = load();
  let api = null, version = 0, sync = "local", syncing = false, searchReady = false;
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
      if (o.coll === "cafes" || o.coll === "visits") { const ids = new Set(d.items.visits.map((v) => v.id)); d.items.reviews = d.items.reviews.filter((r) => ids.has(r.visitId)); }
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
    searchReady = !!(pre && pre.cafeSearch);
    if (pre && pre.error) version = 1; // 설정 응답을 못 받았을 뿐이면 저장 서버에 직접 물어봄
    if (version < 1) { setSync("unsupported"); return; }
    window.addEventListener("online", refresh);
    JJ.cloud.onReturn(refresh); // 다녀오면 다시 불러옴 (30초 안에 또 오면 건너뜀)
    await refresh();
  }
  async function refresh() {
    if (!api || version < 1 || syncing) return;
    syncing = true;
    try {
      const known = sync === "drive"; // 이번 접속에서 서버와 이미 맞춘 상태
      if (pending.length) setSync("saving");
      // 저장만 남았으면 먼저 읽지 않음 — 저장 응답이 서버의 최신 전체 자료(읽기 한 번 절약)
      let res = known && pending.length ? null : await api("cafeGet");
      while (pending.length) {
        try { res = await api("cafeBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요."); // 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
        }
        pending.shift();
        persistQueue();
      }
      if (!res) res = await api("cafeGet"); // 저장이 모두 거절된 경우
      adopt(res.cafes);
      setSync("drive");
    } catch (e) {
      setSync("error");
    } finally { syncing = false; }
  }
  // 여러 건을 한 번에: [{ coll, item } | { coll, id, del: true }]
  function send(list) {
    let ops = copy(list);
    const before = copy(doc);
    apply(doc, ops);
    const more = markOps(); // 이번 변경으로 새로 이룬 배지 · 지역 정복의 날짜
    apply(doc, more);
    if (!api || version >= 2) ops = ops.concat(more); // 옛 서버는 marks 를 받지 않음 → 이 기기에서만 계산
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요. 사진을 줄여 주세요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:cafes");
    refresh();
  }

  // 처음 달성한 날 기록: 새로 이룬 것은 오늘 날짜로 남기고, 방문 기록을 지워 더는 아닌 배지는 뺌 (지역 정복 기록은 남김)
  function markOps() {
    const Q = JJ.cafeQuest, want = Q.achieved(Q.stats(pub)), have = new Set(doc.items.marks.map((m) => m.id)), ops = [];
    const at = JJ.date.toISO(JJ.date.today());
    want.forEach((id) => { if (!have.has(id)) ops.push({ coll: "marks", item: { id, at } }); });
    have.forEach((id) => { if (id.startsWith("bd-") && !want.has(id)) ops.push({ coll: "marks", id, del: true }); });
    return ops;
  }
  const marks = () => new Map(doc.items.marks.map((m) => [m.id, m]));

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

  // 검색 · 유명 카페 자료의 한 곳이 이미 내 카페인지: 출처 id 가 같거나, 이름이 같고 (좌표가 둘 다 있으면 150m 안 · 아니면 same 의 기준)
  function match(x) {
    const n = norm(x.name);
    return doc.items.cafes.find((c) => x.ext && c.ext === x.ext) || doc.items.cafes.find((c) => norm(c.name) === n && (x.lat != null && c.lat != null ? near(x, c) : same(x) === c)) || null;
  }

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const pub = { cafes, cafe, visits, visit, reviews, wishes, visited, isVisited, again, visitStars, cafeStars, same, match, norm, send, newId, attachCloud, refresh, marks, syncState: () => sync, searchReady: () => searchReady };
  return pub;
})();
