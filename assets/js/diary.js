/**
 * 일기장 저장소 (2026-12-05)
 * ---------------------------------------------------------
 *   entries : 하루 한 사람의 일기 { id, date, who(0 = config.people[0], 1 = [1]), title, body, mood, weather, tags: [글자],
 *                                   photos: [{ id, thumb, w, h, name }], cover(대표 사진 id), createdAt }
 *   - id 는 날짜와 쓴 사람으로 정해짐(`dy-2026-12-05-p0`) → 같은 날 같은 사람의 일기는 하나뿐, 두 기기에서 써도 겹치지 않음
 *   - 두 사람이 같은 날 각자 쓰면 그날 페이지에 나란히 보임 (교환일기)
 *   - 통계(기록한 날 · 연속 기록)는 저장하지 않고 entries 에서 계산
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 diaryBulk 로 바뀐 항목만 (드라이브 「Record JJ/diary.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(diaryVersion 없음)이면 이 기기에만 두고, 업데이트되면 보냄
 *   - 예시 일기 없음 (처음에는 빈 상태)
 */
window.JJ = window.JJ || {};

JJ.diary = (function () {
  const KEY = "jj.diary.v1";
  const COLLS = ["entries"];
  // 기분 · 날씨 — 순서를 바꾸면 화면 순서도 바뀜. 키는 저장되므로 바꾸지 말 것(이름만 바꾸기)
  const MOODS = [["happy", "행복"], ["flutter", "설렘"], ["calm", "평온"], ["tired", "피곤"], ["blue", "속상"]];
  const WEATHERS = [["sun", "맑음"], ["cloud", "흐림"], ["rain", "비"], ["snow", "눈"], ["wind", "바람"]];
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
  const setSync = (s) => { sync = s; emit("jj:diary-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); return true; } catch (e) { return false; } };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 변경 묶음 적용 (서버 diaryBulk_ 와 같은 규칙)
  //   { coll: "entries", item, edit? }  edit: 이미 지워진 일기면 되살리지 않음
  //   { coll: "entries", id, del: true }
  function apply(d, ops) {
    ops.forEach((o) => {
      const list = d.items[o.coll];
      if (!list) return;
      if (o.del) { d.items[o.coll] = list.filter((x) => x.id !== o.id); return; }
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
    emit("jj:diary");
  }

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() || {}).email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    version = (pre && pre.diaryVersion) || 0;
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
      let res = known && pending.length ? null : await api("diaryGet");
      while (pending.length) {
        try { res = await api("diaryBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요."); // 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
          res = await api("diaryGet");
        }
        pending.shift();
        persistQueue();
      }
      if (!res) res = await api("diaryGet"); // 저장이 모두 거절된 경우
      adopt(res.diary);
      setSync("drive");
    } catch (e) {
      setSync("error");
    } finally { syncing = false; }
    if (pending.length && sync === "drive") refresh(); // 보내는 사이에 새로 저장한 것
  }
  function send(list) {
    const ops = copy(list), before = copy(doc);
    apply(doc, ops);
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요. 사진을 줄여 주세요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:diary");
    refresh();
  }

  /* ---------- 조회 ---------- */
  const idOf = (date, who) => `dy-${date}-p${who}`;
  const byDate = (a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.who - b.who);
  const entries = () => doc.items.entries.slice().sort(byDate);
  const entry = (id) => doc.items.entries.find((x) => x.id === id) || null;
  const of = (date, who) => entry(idOf(date, who));
  const onDay = (date) => doc.items.entries.filter((x) => x.date === date).sort((a, b) => a.who - b.who);
  // 일기가 있는 날 (최근부터, 중복 없이)
  const days = () => [...new Set(entries().map((x) => x.date))];
  const tags = () => {
    const n = new Map();
    doc.items.entries.forEach((x) => (x.tags || []).forEach((t) => n.set(t, (n.get(t) || 0) + 1)));
    return [...n.keys()].sort((a, b) => n.get(b) - n.get(a) || a.localeCompare(b, "ko"));
  };
  const name = (who) => JJ.config.people[who] || "";
  // 로그인한 사람이 누구인지 (헤더 배지와 같은 규칙: 계정 이름에 config.people 의 이름이 있으면). 모르면 -1
  function me() {
    const u = (JJ.cloud && JJ.cloud.user && JJ.cloud.user()) || null;
    const n = u ? String(u.name || "") : "";
    return JJ.config.people.findIndex((p) => p && n.includes(p));
  }
  // 오늘까지 이어서 기록한 날 수 (둘 중 한 사람이라도 쓰면 기록한 날, 오늘 아직 안 썼으면 어제부터 셈)
  function streak(todayISO) {
    const set = new Set(days());
    const d = JJ.date.parse(todayISO);
    if (!set.has(todayISO)) d.setDate(d.getDate() - 1);
    let n = 0;
    while (set.has(JJ.date.toISO(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  return { MOODS, WEATHERS, entries, entry, of, onDay, days, tags, name, me, streak, idOf, send, attachCloud, refresh, syncState: () => sync };
})();
