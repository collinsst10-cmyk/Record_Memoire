/**
 * 가족일기 저장소 (2026-11-29)
 * ---------------------------------------------------------
 *   stories : 가족 이야기 { id, family, title, date, people: [이름], place, catId, body, star(주요 추억),
 *                           photos: [{ id, thumb, w, h, name }], cover(대표 사진 id), createdAt }
 *   cats    : 분류 { id, name, order, removed }  — 기본 분류(BASE)와 합쳐서 씀. 바꾼 것 · 더한 것 · 지운 것만 저장
 *   family  : 어느 가족의 이야기인지. 지금은 "joan"(김조안의 가족) 하나 — 가족이 늘면 다른 값을 쓰면 됨(기존 기록은 그대로)
 *   사진첩은 따로 저장하지 않고 stories 의 사진을 모아 보여 줌
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 familyBulk 로 바뀐 항목만 (드라이브 「Record JJ/family.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(familyVersion 없음)이면 이 기기에만 두고, 업데이트되면 보냄
 *   - 예시 이야기 없음 (처음에는 빈 상태)
 */
window.JJ = window.JJ || {};

JJ.family = (function () {
  const KEY = "jj.family.v1";
  const COLLS = ["stories", "cats"];
  const FAMILY = "joan";
  const BASE = [["gather", "가족 모임"], ["meal", "식사"], ["birthday", "생일"], ["holiday", "명절"], ["trip", "가족여행"], ["daily", "일상"]]
    .map(([id, name], order) => ({ id, name, order }));
  const LOST = { id: "", name: "", order: 9999 };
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
  const setSync = (s) => { sync = s; emit("jj:family-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); return true; } catch (e) { return false; } };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 변경 묶음 적용 (서버 familyBulk_ 와 같은 규칙)
  //   { coll, item, edit? }  edit: 이미 지워진 항목이면 되살리지 않음
  //   { coll: "stories", id, del: true }      { coll: "cats", id, del: true, to }  연결된 이야기를 to 분류로 옮기고 삭제
  function apply(d, ops) {
    ops.forEach((o) => {
      const list = d.items[o.coll];
      if (!list) return;
      if (o.del && o.coll === "stories") { d.items.stories = list.filter((x) => x.id !== o.id); return; }
      const item = o.del ? { id: o.id, removed: true } : o.item;
      if (o.del) d.items.stories.forEach((s) => { if (s.catId === o.id) s.catId = o.to || ""; });
      const i = list.findIndex((x) => x.id === item.id);
      if (i >= 0) list[i] = { ...list[i], ...item };
      else if (!o.edit) list.push(item);
    });
  }
  function adopt(remote) {
    const next = tidy(copy(remote));
    pending.forEach((ops) => apply(next, ops));
    if (JSON.stringify(next) === JSON.stringify(doc)) return;
    doc = next;
    saveLocal();
    emit("jj:family");
  }

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() || {}).email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    version = (pre && pre.familyVersion) || 0;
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
      let res = known && pending.length ? null : await api("familyGet");
      while (pending.length) {
        try { res = await api("familyBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요."); // 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
          res = await api("familyGet");
        }
        pending.shift();
        persistQueue();
      }
      if (!res) res = await api("familyGet"); // 저장이 모두 거절된 경우
      adopt(res.family);
      setSync("drive");
    } catch (e) {
      setSync("error");
    } finally { syncing = false; }
    if (pending.length && sync === "drive") refresh(); // 보내는 사이에 새로 저장한 것
  }
  // 여러 건을 한 번에
  function send(list) {
    const ops = copy(list), before = copy(doc);
    apply(doc, ops);
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요. 사진을 줄여 주세요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:family");
    refresh();
  }

  /* ---------- 조회 ---------- */
  const newest = (a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (a.createdAt || "") < (b.createdAt || "") ? 1 : -1);
  const story = (id) => doc.items.stories.find((x) => x.id === id) || null;
  const stories = () => doc.items.stories.slice().sort(newest);
  function cats() {
    const map = new Map(BASE.map((c) => [c.id, c]));
    doc.items.cats.forEach((c) => map.set(c.id, { ...map.get(c.id), ...c }));
    return [...map.values()].filter((c) => !c.removed && c.name).sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  const cat = (id) => cats().find((c) => c.id === id) || LOST;
  const inCat = (id) => doc.items.stories.filter((s) => s.catId === id);
  // 함께한 사람으로 적어 본 이름 (많이 적은 순)
  function people() {
    const n = new Map();
    doc.items.stories.forEach((s) => (s.people || []).forEach((x) => n.set(x, (n.get(x) || 0) + 1)));
    return [...n.keys()].sort((a, b) => n.get(b) - n.get(a) || a.localeCompare(b, "ko"));
  }
  // 이야기에 올린 사진 전부 (최근 이야기부터)
  const photos = () => stories().flatMap((s) => (s.photos || []).map((p) => ({ p, s })));

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { FAMILY, stories, story, cats, cat, inCat, people, photos, send, newId, attachCloud, refresh, syncState: () => sync };
})();
