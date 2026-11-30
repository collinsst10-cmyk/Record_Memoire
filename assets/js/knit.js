/**
 * 조안코안 저장소 (2026-11-29) — 완성한 뜨개 작품 · 도안
 * ---------------------------------------------------------
 *   works : 작품 { id, status: wip(제작 중)|done(완성, 없으면 완성), name, catId, start(시작일, ""이면 날짜 미상), date(완성일 — 제작 중이면 ""), photos: [{ id, thumb, name }], cover(대표 사진 id),
 *                  maker: 0|1|null, method: crochet|needle|etc, yarn, tool, pattern, link, startNote(제작 메모), refs(직접 올린 참고 사진), refMode: pattern|upload(어느 쪽을 보여 줄지), purpose: gift|me|junho, note(완성 소감), extra(추가 메모), patternId(연결한 도안), createdAt }
 *   cats  : 작품 종류 { id, name, color, order, removed }  — 기본 분류(BASE)와 합쳐서 씀. 바꾼 것 · 더한 것 · 지운 것만 저장
 *   patterns : 도안 { id, name, catId, source, files: [{ id, name, type, size, pages }], pages(전체 쪽), thumb: { id | src }(첫 쪽), cover: { id, thumb, kind: photo|page, page }(따로 정한 대표 사진, 없으면 첫 쪽), createdAt(등록일) }
 *   notes    : 정리본 { id: 도안 id, patternId, body, edited(사용자가 고침), model, at, draft(다시 생성한 정리본), draftAt, prev(바꾸기 전) }
 *   memos    : 사용자 메모 { id: 도안 id, patternId, text }  — 정리본과 따로 저장
 *   marks    : 단수 { id: 도안 id, patternId, n } · 마지막 쪽 { id: 도안id--p0|p1|me, patternId, page } (사람마다 한 건)
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 knitBulk 로 바뀐 항목만 (드라이브 「Record JJ/knit.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(knitVersion 없음)이면 이 기기에만 두고, 업데이트되면 보냄
 *   - 예시 작품 없음 (처음에는 빈 상태). 하나의 기록이 시작 → 완성으로 이어지고 완성할 때 새로 만들지 않음. 통계는 저장하지 않고 등록된 작품에서 매번 계산
 */
window.JJ = window.JJ || {};

JJ.knit = (function () {
  const KEY = "jj.knit.v1";
  const COLLS = ["works", "cats", "patterns", "notes", "memos", "marks"];
  const OF_PATTERN = ["notes", "memos", "marks"];
  const NEW = new Set(["patterns", ...OF_PATTERN]); // 서버 knitVersion 2 부터
  const needs = (ops) => Math.max(1, ...ops.map((o) => (o.item && o.item.status === "wip" ? 3 : NEW.has(o.coll) ? 2 : 1))); // 제작 중 작품은 knitVersion 3 부터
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
  //   { coll: "works", id, del: true }      { coll: "patterns", id, del: true } 정리본 · 메모 · 단수까지 지우고 작품은 연결만 끊음
  //   { coll: "cats", id, del: true, to }  연결된 작품을 to 분류로 옮기고 삭제
  function apply(d, ops) {
    ops.forEach((o) => {
      const list = d.items[o.coll];
      if (!list) return;
      if (o.del && o.coll === "works") { d.items.works = list.filter((x) => x.id !== o.id); return; }
      if (o.del && o.coll === "patterns") {
        d.items.patterns = list.filter((x) => x.id !== o.id);
        OF_PATTERN.forEach((c) => { d.items[c] = d.items[c].filter((x) => x.patternId !== o.id); });
        d.items.works.forEach((w) => { if (w.patternId === o.id) w.patternId = ""; });
        return;
      }
      const item = o.del ? { id: o.id, removed: true } : o.item;
      if (!o.del && OF_PATTERN.includes(o.coll) && !d.items.patterns.some((x) => x.id === item.patternId)) return;
      if (o.del) [...d.items.works, ...d.items.patterns].forEach((w) => { if (w.catId === o.id) w.catId = o.to || ""; });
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
    if (pre && pre.error) version = 3; // 설정 응답을 못 받았을 뿐이면 저장 서버에 직접 물어봄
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
        if (version < needs(pending[0])) { adopt(res.knit); setSync("unsupported"); return; } // 서버가 모르는 종류는 보내지 않고 둠
        try { res = await api("knitBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          emit("jj:knit-reject", { message: e.message }); // 화면(knit-parts.js)에서 알림. 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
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
    if (pending.length && sync === "drive") refresh(); // 보내는 사이에 새로 저장한 것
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

  // 완성 처리 · 완성 작품 직접 등록: 서버 저장이 끝난 것을 확인한 뒤에만 반영 (실패하면 아무것도 바꾸지 않음)
  async function commit(list) {
    const ops = copy(list);
    if (!api) { send(ops); return; }
    const down = () => Object.assign(new Error("드라이브에 저장하지 못했어요. 연결 상태를 확인한 후 다시 시도해 주세요."), { code: "down" });
    if (version < Math.max(3, needs(ops))) throw new Error("서버 업데이트가 끝난 뒤 다시 해 주세요.");
    for (let i = 0; syncing && i < 120; i++) await new Promise((ok) => setTimeout(ok, 250));
    if (pending.length) await refresh(); // 앞서 저장한 시작 기록이 먼저 올라가야 함
    if (pending.length || syncing) throw down();
    syncing = true;
    setSync("saving");
    try {
      const res = await api("knitBulk", { ops });
      adopt(res.knit);
      setSync("drive");
    } catch (e) {
      setSync("error");
      throw e.code === "network" || !e.code ? down() : e;
    } finally { syncing = false; }
    if (pending.length) refresh();
  }

  /* ---------- 날짜 (한국 날짜 기준, 시각과 상관없이 날짜만) ---------- */
  const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const dayNo = (iso) => { const [y, m, d] = String(iso || "").split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "") && !isNaN(dayNo(v));
  // a → b 날짜 차이(일). 알 수 없거나 거꾸로면 null
  const span = (a, b) => { if (!isDay(a) || !isDay(b)) return null; const n = dayNo(b) - dayNo(a); return n >= 0 ? n : null; };
  const isWip = (w) => w.status === "wip";
  const period = (w) => (isWip(w) ? null : span(w.start, w.date));   // 제작 기간
  const elapsed = (w) => span(w.start, today());                     // 제작 경과
  // 평균 제작 기간: 시작일을 아는 완성 작품만. 소수 첫째 자리(정수면 생략), 없으면 "—"
  function average() {
    const xs = works().map(period).filter((n) => n != null);
    return xs.length ? String(Math.round((xs.reduce((s, n) => s + n, 0) / xs.length) * 10) / 10) : "—";
  }

  /* ---------- 조회 ---------- */
  const work = (id) => doc.items.works.find((x) => x.id === id) || null;
  const newest = (a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (a.createdAt || "") < (b.createdAt || "") ? 1 : -1);
  const works = () => doc.items.works.filter((w) => !isWip(w)).sort(newest); // 완성 작품만
  const wips = () => doc.items.works.filter(isWip).sort((a, b) => (a.start !== b.start ? (a.start < b.start ? 1 : -1) : (a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  function cats() {
    const map = new Map(BASE.map((c) => [c.id, c]));
    doc.items.cats.forEach((c) => map.set(c.id, { ...map.get(c.id), ...c }));
    return [...map.values()].filter((c) => !c.removed && c.name).sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  const cat = (id) => cats().find((c) => c.id === id) || LOST;
  const inCat = (id) => doc.items.works.filter((w) => w.catId === id);
  const patternsInCat = (id) => doc.items.patterns.filter((p) => p.catId === id);
  const pattern = (id) => doc.items.patterns.find((x) => x.id === id) || null;
  const patterns = () => doc.items.patterns.slice().sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  const one = (coll) => (id) => doc.items[coll].find((x) => x.id === id) || null;
  const note = one("notes"), memo = one("memos"), mark = one("marks");
  const worksOf = (patternId) => works().filter((w) => w.patternId === patternId);

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { works, wips, work, isWip, isDay, span, period, elapsed, average, today, commit, cats, cat, inCat, patterns, pattern, patternsInCat, note, memo, mark, worksOf, send, newId, attachCloud, refresh, syncState: () => sync };
})();
