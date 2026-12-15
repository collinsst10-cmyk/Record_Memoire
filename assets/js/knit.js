/**
 * 조안코안 저장소 (2026-11-29) — 완성한 뜨개 작품 · 도안
 * ---------------------------------------------------------
 *   works : 작품 { id, status: wip(제작 중)|done(완성, 없으면 완성), name, catId, start(시작일, ""이면 날짜 미상), date(완성일 — 제작 중이면 ""), photos: [{ id, thumb, name }], cover(대표 사진 id),
 *                  maker: 0|1|null, method: crochet|needle|etc, yarn, tool, pattern, link, startNote(제작 메모), refs(직접 올린 참고 사진), refMode: pattern|upload(어느 쪽을 보여 줄지), purpose: gift|me|junho, note(완성 소감), extra(추가 메모), patternId(연결한 도안), createdAt }
 *                  again(「같은 작품 만들기」로 시작한 처음 작품) · groupId(같은 작품 묶음 — 반복 제작 횟수. 한 번에 만든 수량 qty 와 다름)
 *   cats  : 작품 종류 { id, name, color, order, removed }  — 기본 분류(BASE)와 합쳐서 씀. 바꾼 것 · 더한 것 · 지운 것만 저장
 *   patterns : 도안 { id, name, catId, source, files: [{ id, name, type, size, pages }], pages(전체 쪽), thumb: { id | src }(첫 쪽), cover: { id, thumb, kind: photo|page, page }(따로 정한 대표 사진, 없으면 첫 쪽), createdAt(등록일) }
 *   notes    : 정리본 { id: 도안 id, patternId, body, edited(사용자가 고침), model, at, draft(다시 생성한 정리본), draftAt, prev(바꾸기 전) }
 *   memos    : 사용자 메모 { id: 도안 id, patternId, text }  — 정리본과 따로 저장
 *   marks    : 단수 { id: 도안 id, patternId, n } · 마지막 쪽 { id: 도안id--p0|p1|me, patternId, page } (사람마다 한 건) · 뜨개질 시간 { id: tm-도안id-날짜-사람, patternId, kind: "time", date, who, sec } (knit-time.js)
 *   journals : 제작 일지 { id, workId, date, photos, text, createdAt }
 *   challenges : 챌린지 { id, name, type: count|period|habit|piece|collection|total, catId, art(그림 키), goal, start, end, unit: day|week|month, per(주기마다 횟수), items: [{ id, name }], workId(작품 완성형), note, again(다시 도전한 원본), createdAt }
 *   records  : 챌린지 기록 { id, challengeId, date, qty, photos, note, itemId(컬렉션 항목), createdAt }
 *              workId 가 있으면 작품과의 「연결」 — 날짜 · 수량 · 사진 · 메모는 작품이 원본이라 여기에 복사하지 않음(중복 집계 없음). id 는 lk-챌린지-작품 이라 두 번 연결되지 않음
 *              달성 현황(progress)은 저장하지 않고 기록에서 매번 계산
 *   works 추가 칸: qty(묶음 수량, 없으면 1), gift: { to, date, note, n(실제로 전한 수량) }, quick(챌린지에서 사진 없이 등록), again(다시 만든 원본)
 *              alloc: { me, gift, junho } 제작 목적별 수량(합 = qty, 2026-12-04). 없는 예전 기록은 purpose 하나에 qty 를 모두 둔 것으로 봄. purpose 는 가장 많은 목적(예전 화면 · 걸러 보기용)
 *              run: true 「추가 제작」으로 더한 기록(대표 사진을 함께 가리킴 — 파일은 복사하지 않음) · fav: true 좋아하는 작품(묶음의 모든 기록에 같이 둠)
 *   wishes   : 뜨개 위시리스트 { id, name, catId, photos(참고 사진), link, patternId(도안 보기의 도안), yarn, note, prio: must|soon|someday, aim: me|gift|junho, who: p0|p1|me(담은 사람), workId(뜨기 시작한 작품), startedAt, createdAt }
 *              상태(위시 · 뜨는 중 · 완성)는 저장하지 않고 workId 의 작품에서 계산. 작품을 지우면 다시 위시로 (서버 knitVersion 5, 2026-12-11)
 *   컬렉션: 같은 작품 묶음(groupKey) 하나가 카드 하나. 누적 수량 · 목적별 수량 · 전한 선물 · 꽃 단계는 저장하지 않고 기록에서 계산
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 knitBulk 로 바뀐 항목만 (드라이브 「Record JJ/knit.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(knitVersion 없음)이면 이 기기에만 두고, 업데이트되면 보냄
 *   - 예시 작품 없음 (처음에는 빈 상태). 하나의 기록이 시작 → 완성으로 이어지고 완성할 때 새로 만들지 않음. 통계는 저장하지 않고 등록된 작품에서 매번 계산
 */
window.JJ = window.JJ || {};

JJ.knit = (function () {
  const KEY = "jj.knit.v1";
  const COLLS = ["works", "cats", "patterns", "notes", "memos", "marks", "journals", "challenges", "records", "wishes"];
  const OF_PATTERN = ["notes", "memos", "marks"];
  const NEW = new Set(["patterns", ...OF_PATTERN]); // 서버 knitVersion 2 부터
  const NEW4 = new Set(["journals", "challenges", "records"]); // 서버 knitVersion 4 부터
  const needs = (ops) => Math.max(1, ...ops.map((o) => (o.coll === "wishes" ? 5 : NEW4.has(o.coll) || (o.item && o.item.quick) ? 4 : o.item && o.item.status === "wip" ? 3 : NEW.has(o.coll) ? 2 : 1))); // 제작 중 작품은 knitVersion 3 부터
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
      if (o.del && o.coll === "works") { // 일지 · 챌린지 연결도 함께
        d.items.works = list.filter((x) => x.id !== o.id);
        ["journals", "records"].forEach((c) => { d.items[c] = d.items[c].filter((x) => x.workId !== o.id); });
        d.items.challenges.forEach((c) => { if (c.workId === o.id) c.workId = ""; });
        return;
      }
      if (o.del && o.coll === "challenges") { // 작품은 남기고 기록 · 연결만
        d.items.challenges = list.filter((x) => x.id !== o.id);
        d.items.records = d.items.records.filter((x) => x.challengeId !== o.id);
        return;
      }
      if (o.del && (o.coll === "journals" || o.coll === "records" || o.coll === "wishes")) { d.items[o.coll] = list.filter((x) => x.id !== o.id); return; }
      if (o.del && o.coll === "patterns") {
        d.items.patterns = list.filter((x) => x.id !== o.id);
        OF_PATTERN.forEach((c) => { d.items[c] = d.items[c].filter((x) => x.patternId !== o.id); });
        d.items.works.forEach((w) => { if (w.patternId === o.id) w.patternId = ""; });
        return;
      }
      const item = o.del ? { id: o.id, removed: true } : o.item;
      if (!o.del && OF_PATTERN.includes(o.coll) && !d.items.patterns.some((x) => x.id === item.patternId)) return;
      if (!o.del && (o.coll === "journals" || o.coll === "records")) {
        const full = { ...list.find((x) => x.id === item.id), ...item }, has = (c, id) => d.items[c].some((x) => x.id === id);
        if (o.coll === "journals" ? !has("works", full.workId) : !has("challenges", full.challengeId) || (full.workId && !has("works", full.workId))) return;
      }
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
    if (pre && pre.error) version = 5; // 설정 응답을 못 받았을 뿐이면 저장 서버에 직접 물어봄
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
      let res = known && pending.length ? null : await api("knitGet");
      while (pending.length) {
        if (version < needs(pending[0])) { if (res) adopt(res.knit); setSync("unsupported"); return; } // 서버가 모르는 종류는 보내지 않고 둠
        try { res = await api("knitBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          emit("jj:knit-reject", { message: e.message }); // 화면(knit-parts.js)에서 알림. 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
          res = await api("knitGet");
        }
        pending.shift();
        persistQueue();
      }
      if (!res) res = await api("knitGet"); // 저장이 모두 거절된 경우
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
  const marksOf = (patternId) => doc.items.marks.filter((x) => x.patternId === patternId); // 뜨개질 시간(kind: "time") 등 — knit-time.js

  /* ---------- 같은 작품 묶음 (반복 제작) ---------- */
  // groupId 가 있으면 그것, 없으면 「같은 작품 만들기」로 이어진 처음 작품(again). 이름이 같다고 묶지 않음
  function groupKey(w) {
    for (let x = w, n = 0; x && n < 60; n++) {
      if (x.groupId) return x.groupId;
      if (!x.again || x.again === x.id) return x.id;
      const up = work(x.again);
      if (!up) return x.again;
      x = up;
    }
    return w.id;
  }
  const runs = (key) => doc.items.works.filter((w) => groupKey(w) === key).sort((a, b) => ((a.date || "9") < (b.date || "9") ? 1 : (a.date || "9") > (b.date || "9") ? -1 : newest(a, b))); // 제작 중인 것 먼저, 최근 것부터
  // 완성한 묶음 [{ key, n 반복 제작 횟수(완성 기록 수), last 가장 최근, rep 대표(사진이 있는 최근 것), works }] — 최근에 완성한 순서
  function groups() {
    const map = new Map();
    works().forEach((w) => { const k = groupKey(w); if (!map.has(k)) map.set(k, []); map.get(k).push(w); });
    return [...map].map(([key, ws]) => ({ key, n: ws.length, last: ws[0], rep: ws.find((w) => (w.photos || []).length && !w.run) || ws.find((w) => (w.photos || []).length) || ws[0], works: ws,
      pieces: pieces(ws), alloc: sumAlloc(ws), given: ws.reduce((s, w) => s + givenOf(w), 0), fav: ws.some((w) => w.fav), first: ws[ws.length - 1].date }));
  }
  // 묶음 정보: 누적 수량(pieces) · 목적별 누적(alloc) · 전한 선물(given) · 좋아하는 작품(fav) · 처음 완성일(first)
  const group = (key) => groups().find((g) => g.key === key) || null;
  const times = (key) => works().filter((w) => groupKey(w) === key).length;

  /* ---------- 제작 일지 · 챌린지 ---------- */
  const qtyOf = (w) => Math.max(1, Math.floor(Number(w.qty)) || 1);
  const pieces = (xs) => xs.reduce((s, w) => s + qtyOf(w), 0); // 묶음까지 센 실제 수량

  /* ---------- 제작 목적별 수량 · 선물 · 꽃 단계 (2026-12-04) ---------- */
  const AIMS = ["me", "gift", "junho"]; // 저장 값 (이름은 knit-parts.js 의 PURPOSES)
  const cnt = (v) => Math.max(0, Math.floor(Number(v)) || 0);
  // 목적별 수량 { me, gift, junho } — 예전 기록(alloc 없음)은 purpose 하나에 수량을 모두 둔 것으로 봄
  function allocOf(w) {
    const out = {};
    if (w.alloc && typeof w.alloc === "object") AIMS.forEach((k) => { if (cnt(w.alloc[k])) out[k] = cnt(w.alloc[k]); });
    else if (AIMS.includes(w.purpose)) out[w.purpose] = qtyOf(w);
    return out;
  }
  function sumAlloc(ws) { const out = {}; ws.forEach((w) => Object.entries(allocOf(w)).forEach(([k, n]) => { out[k] = (out[k] || 0) + n; })); return out; }
  const mainAim = (a) => AIMS.reduce((best, k) => ((a[k] || 0) > (a[best] || 0) ? k : best), "") || ""; // 가장 많은 목적 (같으면 앞 순서)
  // 실제로 전한 선물 수 — 목적을 선물용으로 정한 것만으로는 세지 않음. n 이 없던 예전 기록은 전달 날짜가 있으면 1
  function givenOf(w) {
    const g = w.gift;
    if (!g || typeof g !== "object") return 0;
    return g.n != null ? cnt(g.n) : g.date ? 1 : 0;
  }
  // 카드 꽃 단계: 누적 수량 기준 (숫자를 바꾸면 화면이 같이 바뀜 · 사용자에게 단계 이름은 보이지 않음)
  const BLOOM = [1, 3, 5, 10]; // 0 새싹 · 1 꽃봉오리 · 2 꽃 · 3 작은 정원
  const bloomOf = (n) => BLOOM.reduce((s, min, i) => (n >= min ? i : s), 0);
  const byDate = (a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : (a.createdAt || "") < (b.createdAt || "") ? -1 : 1);
  const journals = (workId) => doc.items.journals.filter((x) => x.workId === workId).sort(byDate);
  const challenge = one("challenges");
  const challenges = () => doc.items.challenges.slice().sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  const linkId = (chId, workId) => `lk-${chId}-${workId}`;
  const linksOf = (workId) => doc.items.records.filter((r) => r.workId === workId);
  // 작품과 이어진 챌린지 (작품 완성형 포함)
  const challengesOf = (workId) => challenges().filter((c) => c.workId === workId || doc.items.records.some((r) => r.challengeId === c.id && r.workId === workId));
  // 기록을 화면에서 쓸 모양으로: 연결된 기록은 작품 값
  function resolve(r) {
    if (!r.workId) return { ...r, qty: qtyOf(r), photos: r.photos || [] };
    const w = work(r.workId);
    if (!w || isWip(w)) return null;
    return { ...r, date: w.date, qty: qtyOf(w), photos: w.photos || [], cover: w.cover, note: w.note || "", work: w, createdAt: r.createdAt || w.createdAt };
  }
  const recordsOf = (chId) => doc.items.records.filter((r) => r.challengeId === chId).map(resolve).filter(Boolean).sort(byDate);
  const record = (id) => { const r = doc.items.records.find((x) => x.id === id); return r ? resolve(r) : null; };
  const pad = (n) => String(n).padStart(2, "0");
  const isoOf = (n) => { const d = new Date(n * 86400000); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
  // 날짜가 속한 주기 (주는 월요일 시작)
  const unitKey = (iso, unit) => (unit === "month" ? iso.slice(0, 7) : unit === "day" ? iso : isoOf(dayNo(iso) - ((dayNo(iso) + 3) % 7)));
  // 달성 현황 { value, goal(없으면 null), rate(없으면 null), left, done, doneAt, ended, status: active|done|ended, records(전체), counted(집계된 기록), steps: [{ date, value }], filled(컬렉션 항목 · 주기), now(이번 주기 횟수), extra(기간 밖 수량) }
  function progress(c) {
    const t = today(), all = recordsOf(c.id), ended = isDay(c.end) && t > c.end;
    const inside = (r) => (!isDay(c.start) || r.date >= c.start) && (!isDay(c.end) || r.date <= c.end);
    const counted = c.type === "period" || c.type === "habit" ? all.filter(inside) : all;
    let goal = Number(c.goal) > 0 ? Number(c.goal) : null, value = 0, filled = null, now = 0, done = false, doneAt = "";
    const steps = [];
    const push = (date) => { const last = steps[steps.length - 1]; if (last && last.date === date) last.value = value; else steps.push({ date, value }); if (goal && value >= goal && !doneAt) doneAt = date; };
    if (c.type === "piece") {
      const w = c.workId && work(c.workId);
      goal = 1;
      if (w && !isWip(w)) { value = 1; push(w.date); }
    } else if (c.type === "collection") {
      const items = c.items || [];
      goal = items.length || null; filled = new Map();
      counted.forEach((r) => { if (!items.some((x) => x.id === r.itemId)) return; if (!filled.has(r.itemId)) { filled.set(r.itemId, r); value++; } push(r.date); });
    } else if (c.type === "habit") {
      const per = Math.max(1, Number(c.per) || 1), n = new Map();
      filled = [];
      counted.forEach((r) => { const k = unitKey(r.date, c.unit); n.set(k, (n.get(k) || 0) + 1); if (n.get(k) === per) { filled.push(k); value++; } push(r.date); });
      now = n.get(unitKey(t, c.unit)) || 0;
    } else {
      if (c.type === "total") goal = null;
      counted.forEach((r) => { value += r.qty; push(r.date); });
    }
    if (goal) done = value >= goal;
    else if (c.type === "period" && ended && value > 0) { done = true; doneAt = c.end; }
    const sum = (xs) => xs.reduce((s, r) => s + r.qty, 0);
    return { value, goal, rate: goal ? Math.min(100, Math.floor((value / goal) * 100)) : null, left: goal ? Math.max(0, goal - value) : null, done, doneAt: done ? doneAt : "", ended, status: done ? "done" : ended ? "ended" : "active",
      records: all, counted, steps, filled, now, extra: c.type === "period" ? sum(all) - sum(counted) : 0 };
  }

  /* ---------- 뜨개 위시리스트 (2026-12-11) ---------- */
  const PRIOS = [["must", "꼭 뜰래요"], ["soon", "곧 뜰래요"], ["someday", "언젠가"]];
  const prioRank = (w) => { const i = PRIOS.findIndex(([k]) => k === w.prio); return i < 0 ? 1 : i; }; // 모르는 값은 「곧」
  const wish = one("wishes");
  // 상태: wish(아직) · wip(뜨는 중) · done(완성) — 연결한 작품이 지워졌으면 다시 위시
  function wishState(w) { const x = w.workId && work(w.workId); return !x ? "wish" : isWip(x) ? "wip" : "done"; }
  // 우선순위 → 최근에 담은 순
  const wishes = () => doc.items.wishes.slice().sort((a, b) => prioRank(a) - prioRank(b) || ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { PRIOS, wish, wishes, wishState, AIMS, allocOf, sumAlloc, mainAim, givenOf, BLOOM, bloomOf, group, groupKey, groups, runs, times, qtyOf, pieces, journals, challenge, challenges, challengesOf, linkId, linksOf, recordsOf, record, progress, unitKey, dayNo, works, wips, work, isWip, isDay, span, period, elapsed, average, today, commit, cats, cat, inCat, patterns, pattern, patternsInCat, note, memo, mark, marksOf, worksOf, send, newId, attachCloud, refresh, syncState: () => sync };
})();
