/**
 * 조안코안 저장소 (2026-11-29) — 완성한 뜨개 작품
 * ---------------------------------------------------------
 *   works : 작품 { id, name, catId, date(완성일), photos: [{ id, thumb, name }], cover(대표 사진 id),
 *                  maker: 0|1|null, start(시작일), method: crochet|needle|etc, yarn, tool, pattern, link, note, createdAt }
 *   cats  : 작품 종류 { id, name, color, order, removed }  — 기본 분류(BASE)와 합쳐서 씀. 바꾼 것 · 더한 것 · 지운 것만 저장
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 knitBulk 로 바뀐 항목만 (드라이브 「Record JJ/knit.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(knitVersion 없음)이면 이 기기에만 두고, 업데이트되면 보냄
 *   - 예시 작품 없음 (처음에는 빈 상태). 통계는 저장하지 않고 등록된 작품에서 매번 계산
 */
window.JJ = window.JJ || {};

JJ.knit = (function () {
  const KEY = "jj.knit.v1";
  const COLLS = ["works", "cats"];
  const BASE = [
    ["bag", "가방", "#B99B78"], ["clothes", "의류", "#8FA58A"], ["scarf", "목도리", "#C9A6A0"], ["hat", "모자", "#8FA6BD"],
    ["doll", "인형", "#D3BC84"], ["goods", "소품", "#A79BB0"], ["etc", "기타", "#B5AE9E"],
  ].map(([id, name, color], order) => ({ id, name, color, order }));
  const LOST = { id: "", name: "미분류", color: "#B5AE9E", order: 9999 };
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
  const setSync = (s) => { sync = s; emit("jj:knit-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); return true; } catch (e) { return false; } };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 변경 묶음 적용 (서버 knitBulk_ 와 같은 규칙)
  //   { coll, item, edit? }  edit: 이미 지워진 항목이면 되살리지 않음
  //   { coll: "works", id, del: true }      { coll: "cats", id, del: true, to }  연결된 작품을 to 분류로 옮기고 삭제
  function apply(d, ops) {
    ops.forEach((o) => {
      const list = d.items[o.coll];
      if (!list) return;
      if (o.del && o.coll === "works") { d.items.works = list.filter((x) => x.id !== o.id); return; }
      const item = o.del ? { id: o.id, removed: true } : o.item;
      if (o.del) d.items.works.forEach((w) => { if (w.catId === o.id) w.catId = o.to || ""; });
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
    emit("jj:knit");
  }

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() || {}).email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    version = (pre && pre.knitVersion) || 0;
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
      let res = await api("knitGet");
      while (pending.length) {
        try { res = await api("knitBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요."); // 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
          res = await api("knitGet");
        }
        pending.shift();
        persistQueue();
      }
      adopt(res.knit);
      setSync("drive");
    } catch (e) {
      setSync("error");
    } finally { syncing = false; }
  }
  // 여러 건을 한 번에
  function send(list) {
    const ops = copy(list), before = copy(doc);
    apply(doc, ops);
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요. 사진을 줄여 주세요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:knit");
    refresh();
  }

  /* ---------- 조회 ---------- */
  const work = (id) => doc.items.works.find((x) => x.id === id) || null;
  const newest = (a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (a.createdAt || "") < (b.createdAt || "") ? 1 : -1);
  const works = () => doc.items.works.slice().sort(newest);
  function cats() {
    const map = new Map(BASE.map((c) => [c.id, c]));
    doc.items.cats.forEach((c) => map.set(c.id, { ...map.get(c.id), ...c }));
    return [...map.values()].filter((c) => !c.removed && c.name).sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  const cat = (id) => cats().find((c) => c.id === id) || LOST;
  const inCat = (id) => doc.items.works.filter((w) => w.catId === id);

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { works, work, cats, cat, inCat, send, newId, attachCloud, refresh, syncState: () => sync };
})();
