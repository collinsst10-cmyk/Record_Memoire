/**
 * 맛집탐방 저장소 (2026-12-05) — 여행과 상관없이 평소에 다니는 맛집
 * ---------------------------------------------------------
 *   places  : 맛집 한 곳 { id, name, kind(음식 종류), area(동네), address, link, ext(검색 결과 키), lat, lng,
 *                          wish(가고 싶은 목록), why(가고 싶은 이유 · 메모), by(0 준호 · 1 조안 · 없으면 모름), createdAt }
 *   visits  : 방문 한 번 { id, placeId, date, menus: [이름], cost(원, 없으면 미기록), note, photos: [{ id, thumb, w, h, name }], cover, createdAt }
 *   reviews : 사람마다 한 건 { id: "방문id--p0|p1", visitId, placeId, who: 0|1, star(1~5), note, again(true · false · 없음) }
 *             → 두 사람이 같은 방문에 동시에 평가를 남겨도 서로 덮어쓰지 않음
 *   통계(평균 별점 · 방문 횟수 · 다시 갈래요)는 저장하지 않고 계산. 예시 데이터 없음(처음에는 빈 상태)
 *   여행계획 › 맛집탐방(JJ.travel 의 food)과는 다른 저장소 — 여행 맛집은 여행 안에서만 다룸
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 eatBulk 로 바뀐 항목만 (드라이브 「Record JJ/eats.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(eatGet 을 모름)이면 이 기기에만 두고, 업데이트되면 보냄
 *   - 공통 파일(cloud.js)을 고치지 않도록 로그인이 끝난 뒤(jj:auth) 스스로 서버에 연결함
 */
window.JJ = window.JJ || {};

JJ.eats = (function () {
  const KEY = "jj.eats.v1";
  const COLLS = ["places", "visits", "reviews"];
  // 음식 종류 — 순서대로 화면에 나옴. 바꾸려면 이 줄만 (지운 종류의 기록은 「기타」로 보임)
  const KINDS = [["korean", "한식"], ["meat", "고기 · 구이"], ["seafood", "해산물"], ["japanese", "일식"], ["chinese", "중식"], ["western", "양식"], ["asian", "아시아"], ["snack", "분식"], ["noodle", "면 요리"], ["pub", "술집"], ["etc", "기타"]]
    .map(([id, name]) => ({ id, name }));
  const copy = (v) => JSON.parse(JSON.stringify(v));
  function tidy(d) {
    const items = (d && d.items) || {};
    return { version: 1, items: Object.fromEntries(COLLS.map((c) => [c, Array.isArray(items[c]) ? items[c].filter((x) => x && x.id) : []])) };
  }
  function load() { try { return tidy(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return tidy(); } }

  let doc = load();
  let api = null, sync = "local", syncing = false, attached = false;
  let pending = [], queueKey = KEY + ".pending";
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const setSync = (s) => { sync = s; emit("jj:eats-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); return true; } catch (e) { return false; } };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 변경 묶음 적용 (서버 eatBulk_ 와 같은 규칙)
  //   { coll, item, edit? }  edit: 이미 지워진 항목이면 되살리지 않음
  //   { coll: "places", id, del: true }  맛집과 그 방문 · 평가까지 삭제
  //   { coll: "visits", id, del: true }  방문과 그 평가 삭제
  //   { coll: "reviews", id, del: true }
  function apply(d, ops) {
    ops.forEach((o) => {
      const it = d.items, list = it[o.coll];
      if (!list) return;
      if (o.del) {
        if (o.coll === "places") {
          it.places = it.places.filter((x) => x.id !== o.id);
          it.visits = it.visits.filter((x) => x.placeId !== o.id);
          it.reviews = it.reviews.filter((x) => x.placeId !== o.id);
        } else if (o.coll === "visits") {
          it.visits = it.visits.filter((x) => x.id !== o.id);
          it.reviews = it.reviews.filter((x) => x.visitId !== o.id);
        } else it.reviews = it.reviews.filter((x) => x.id !== o.id);
        return;
      }
      const i = list.findIndex((x) => x.id === o.item.id);
      if (i >= 0) list[i] = { ...list[i], ...o.item };
      else if (!o.edit) list.push(o.item);
    });
  }
  function adopt(remote) {
    const next = tidy(copy(remote));
    pending.forEach((ops) => apply(next, ops));
    if (JSON.stringify(next) === JSON.stringify(doc)) return;
    doc = next;
    saveLocal();
    emit("jj:eats");
  }

  async function attachCloud(apiFn) {
    if (attached) return;
    attached = true;
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() || {}).email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    window.addEventListener("online", refresh);
    JJ.cloud.onReturn(refresh); // 다녀오면 다시 불러옴 (30초 안에 또 오면 건너뜀)
    await refresh();
  }
  async function refresh() {
    if (!api || syncing || sync === "unsupported") return;
    syncing = true;
    try {
      const known = sync === "drive"; // 이번 접속에서 서버와 이미 맞춘 상태
      if (pending.length) setSync("saving");
      // 저장만 남았으면 먼저 읽지 않음 — 저장 응답이 서버의 최신 전체 자료(읽기 한 번 절약)
      let res = known && pending.length ? null : await api("eatGet");
      while (pending.length) {
        try { res = await api("eatBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요."); // 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
          res = await api("eatGet");
        }
        pending.shift();
        persistQueue();
      }
      if (!res) res = await api("eatGet"); // 저장이 모두 거절된 경우
      adopt(res.eats);
      setSync("drive");
    } catch (e) {
      // 서버가 eatGet 을 모르면(옛 버전) 이 기기에만 보관 — 서버가 업데이트되면 다음 접속 때 보냄
      setSync(e.code === "bad_request" && /알 수 없는 요청/.test(e.message || "") ? "unsupported" : "error");
    } finally { syncing = false; }
    if (pending.length && sync === "drive") refresh(); // 보내는 사이에 새로 저장한 것
  }
  // 여러 건을 한 번에
  function send(list) {
    const ops = copy(list), before = copy(doc);
    apply(doc, ops);
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요. 사진을 줄여 주세요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:eats");
    refresh();
  }
  // 로그인이 끝나면 스스로 연결 (cloud.js 는 그대로)
  document.addEventListener("jj:auth", () => { if (JJ.cloud && JJ.cloud.enabled) attachCloud(JJ.cloud.api); });

  /* ---------- 조회 ---------- */
  const byDate = (a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (a.createdAt || "") < (b.createdAt || "") ? 1 : -1);
  const place = (id) => doc.items.places.find((x) => x.id === id) || null;
  const places = () => doc.items.places.slice();
  const visit = (id) => doc.items.visits.find((x) => x.id === id) || null;
  const visits = (placeId) => doc.items.visits.filter((v) => !placeId || v.placeId === placeId).sort(byDate);
  const reviewId = (visitId, who) => `${visitId}--p${who}`;
  const review = (visitId, who) => doc.items.reviews.find((r) => r.id === reviewId(visitId, who)) || null;
  const reviewsOf = (visitId) => doc.items.reviews.filter((r) => r.visitId === visitId);
  const kind = (id) => KINDS.find((k) => k.id === id) || KINDS[KINDS.length - 1];
  const avg = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

  // 맛집 한 곳의 계산된 현황
  function stats(placeId) {
    const vs = visits(placeId), rs = doc.items.reviews.filter((r) => r.placeId === placeId && r.star > 0);
    const per = [0, 1].map((w) => avg(rs.filter((r) => r.who === w).map((r) => r.star)));
    // 다시 갈래요: 사람마다 가장 최근 방문의 답
    const again = [0, 1].map((w) => {
      for (const v of vs) { const r = review(v.id, w); if (r && typeof r.again === "boolean") return r.again; }
      return null;
    });
    return { count: vs.length, last: vs[0] ? vs[0].date : "", first: vs.length ? vs[vs.length - 1].date : "", per, star: avg(rs.map((r) => r.star)), reviews: rs.length, again };
  }
  const isVisited = (placeId) => doc.items.visits.some((v) => v.placeId === placeId);
  // 다시 가고 싶은 곳: 마지막 답이 「다시 갈래요」인 사람이 한 명 이상, 「아니요」인 사람은 없음
  const loved = (s) => s.again.includes(true) && !s.again.includes(false);
  const wishes = () => doc.items.places.filter((p) => p.wish);

  const norm = (s) => String(s || "").toLowerCase().replace(/[\s·・.,'"()\-_/]/g, "");
  // 같은 맛집이 이미 있는지 (이름이 같고, 주소 · 동네 중 하나라도 같거나 비어 있음)
  function same(x, skipId) {
    const n = norm(x.name);
    if (!n) return null;
    return doc.items.places.find((p) => p.id !== skipId && ((x.ext && p.ext === x.ext) || (norm(p.name) === n
      && (!p.address || !x.address || norm(p.address) === norm(x.address))
      && (!p.area || !x.area || norm(p.area) === norm(x.area))))) || null;
  }
  // 동네로 적어 본 이름 (많이 적은 순)
  function areas() {
    const n = new Map();
    doc.items.places.forEach((p) => { const a = String(p.area || "").trim(); if (a) n.set(a, (n.get(a) || 0) + 1); });
    return [...n.keys()].sort((a, b) => n.get(b) - n.get(a) || a.localeCompare(b, "ko"));
  }
  // 먹어 본 메뉴 이름 (많이 적은 순) — 입력 추천용
  function menus(placeId) {
    const n = new Map();
    doc.items.visits.filter((v) => !placeId || v.placeId === placeId).forEach((v) => (v.menus || []).forEach((m) => n.set(m, (n.get(m) || 0) + 1)));
    return [...n.keys()].sort((a, b) => n.get(b) - n.get(a) || a.localeCompare(b, "ko"));
  }

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return {
    KINDS, kind, place, places, visit, visits, review, reviewId, reviewsOf, stats, isVisited, loved, wishes,
    same, norm, areas, menus, send, newId, attachCloud, refresh, syncState: () => sync,
  };
})();
