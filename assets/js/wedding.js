/**
 * 결혼준비 저장소 (2026-12-04)
 * ---------------------------------------------------------
 *   info    : 예식 정보 한 건 { id: "info", date, time, hall, place, budget(총 예산), note }
 *   tasks   : 할 일 { id, title, phase(시기 키 — PHASES), due(직접 정한 날짜, 없으면 시기로 계산), who("both"|0|1),
 *                    done, doneAt, memo, order, createdAt }
 *   costs   : 예산 줄 { id, cat, name, budget(예상), amount(확정 · 계약), paid(지급한 금액), payer(PAYERS), due(잔금일), vendorId, memo }
 *   vendors : 업체 { id, cat, name, status(STATUS), price, contact, link, visit(상담 · 방문일), memo }
 *   guests  : 하객 { id, side(0 신랑측 | 1 신부측), group(GROUPS), name, count, invite(INVITES), attend(ATTEND), gift(축의금), memo }
 *   합계 · 진행률 · D-day 는 저장하지 않고 화면에서 계산
 *   업체를 「계약」으로 저장하면 같은 분류의 예산 줄(id `wc-업체id`)에 계약 금액을 넣어 줌 — 예상 · 지급 금액은 그대로
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 weddingBulk 로 바뀐 항목만 (드라이브 「Record JJ/wedding.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(weddingVersion 없음)이면 이 기기에만 두고, 업데이트되면 보냄
 *   - 예시 데이터 없음. 기본 할 일 목록(TEMPLATE)은 사용자가 「기본 할 일 넣기」를 눌렀을 때만 넣음
 */
window.JJ = window.JJ || {};

JJ.wedding = (function () {
  const KEY = "jj.wedding.v1";
  const COLLS = ["info", "tasks", "costs", "vendors", "guests"];

  /* ---------- 고정 목록 (한 줄씩 고치면 화면 전체에 반영) ---------- */
  // 시기: 예식일로부터 며칠 전까지 끝내면 좋은지 (after 는 예식 뒤)
  const PHASES = [
    ["m12", "12~7개월 전", -180], ["m6", "6~5개월 전", -120], ["m4", "4~3개월 전", -60],
    ["m2", "2개월 전", -30], ["m1", "1개월 전", -14], ["w2", "2주 전", -3], ["d0", "예식 주간", 0], ["after", "예식 후", 30],
  ].map(([id, name, by]) => ({ id, name, by }));
  const CATS = [
    ["hall", "예식장"], ["studio", "스튜디오"], ["dress", "드레스"], ["makeup", "메이크업"], ["snap", "본식 스냅 · 영상"],
    ["ring", "예물 · 예단"], ["hanbok", "한복 · 예복"], ["invite", "청첩장 · 답례품"], ["home", "신혼집 · 혼수"], ["trip", "신혼여행"], ["etc", "기타"],
  ].map(([id, name]) => ({ id, name }));
  const P = (JJ.config && JJ.config.people) || ["준호", "조안"];
  const PAYERS = [["both", "함께"], ["p0", P[0]], ["p1", P[1]], ["f0", `${P[0]}네`], ["f1", `${P[1]}네`]].map(([id, name]) => ({ id, name }));
  const STATUS = [["cand", "후보"], ["meet", "상담 · 투어"], ["booked", "계약"], ["drop", "제외"]].map(([id, name]) => ({ id, name }));
  const GROUPS = [["family", "가족 · 친척"], ["friend", "친구"], ["work", "직장"], ["school", "학교"], ["etc", "기타"]].map(([id, name]) => ({ id, name }));
  const INVITES = [["none", "아직"], ["mobile", "모바일"], ["paper", "종이"], ["hand", "직접 전달"]].map(([id, name]) => ({ id, name }));
  const ATTEND = [["tbd", "미정"], ["yes", "참석"], ["no", "불참"]].map(([id, name]) => ({ id, name }));
  // 기본 할 일 (사용자가 넣기를 눌렀을 때만, 넣은 뒤에는 자유롭게 고치고 지움)
  const TEMPLATE = {
    m12: ["양가 상견례", "결혼 예산 정하기", "예식 날짜 · 지역 정하기", "예식장 투어 · 계약"],
    m6: ["스튜디오 · 드레스 · 메이크업 계약", "본식 스냅 · 영상 업체 정하기", "신혼여행지 정하기", "신혼집 알아보기"],
    m4: ["웨딩 촬영", "예물 · 예단 정하기", "한복 · 예복 맞추기", "혼수 가전 · 가구 고르기"],
    m2: ["본식 드레스 고르기", "청첩장 만들기", "하객 명단 정리", "사회자 · 축가 부탁하기"],
    m1: ["청첩장 전하기", "식순 · 식전 영상 준비", "예식장 식사 인원 · 메뉴 확인", "신혼여행 예약 확인"],
    w2: ["잔금 · 남은 결제 정리", "답례품 준비", "축의대 · 도움 줄 사람 부탁하기"],
    d0: ["당일 준비물 챙기기", "당일 동선 · 시간표 확인", "부모님 한복 · 꽃 준비 확인"],
    after: ["혼인신고", "감사 인사 전하기", "축의금 정리"],
  };
  const LOST = { id: "", name: "" };
  const byId = (xs, id) => xs.find((x) => x.id === id) || LOST;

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
  const setSync = (s) => { sync = s; emit("jj:wedding-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); return true; } catch (e) { return false; } };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 변경 묶음 적용 (서버 weddingBulk_ 와 같은 규칙)
  //   { coll, item, edit? }  edit: 이미 지워진 항목이면 되살리지 않음      { coll, id, del: true }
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
    emit("jj:wedding");
  }

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() || {}).email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    version = (pre && pre.weddingVersion) || 0;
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
      let res = known && pending.length ? null : await api("weddingGet");
      while (pending.length) {
        try { res = await api("weddingBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요."); // 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
          res = await api("weddingGet");
        }
        pending.shift();
        persistQueue();
      }
      if (!res) res = await api("weddingGet"); // 저장이 모두 거절된 경우
      adopt(res.wedding);
      setSync("drive");
    } catch (e) {
      setSync("error");
    } finally { syncing = false; }
    if (pending.length && sync === "drive") refresh(); // 보내는 사이에 새로 저장한 것
  }
  function send(list) {
    const ops = copy(list), before = copy(doc);
    apply(doc, ops);
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:wedding");
    refresh();
  }

  /* ---------- 조회 ---------- */
  const all = (c) => doc.items[c];
  const get = (c, id) => doc.items[c].find((x) => x.id === id) || null;
  const info = () => get("info", "info") || { id: "info" };
  const n = (v) => (Number(v) > 0 ? Number(v) : 0);
  // 예식까지 남은 날 (예식일이 없으면 null) — 0 이면 오늘, 음수면 지난 날
  const dday = () => (info().date ? JJ.date.diffDays(info().date) : null);
  // 할 일의 마감일: 직접 정한 날 > 예식일 기준 시기 끝
  function dueOf(t) {
    if (t.due) return t.due;
    const p = PHASES.find((x) => x.id === t.phase);
    return p && info().date ? JJ.date.addDays(info().date, p.by) : "";
  }
  const phaseIdx = (t) => { const i = PHASES.findIndex((p) => p.id === t.phase); return i < 0 ? PHASES.length : i; };
  const tasks = () => all("tasks").slice().sort((a, b) => phaseIdx(a) - phaseIdx(b) || (dueOf(a) || "9").localeCompare(dueOf(b) || "9") || (a.order || 0) - (b.order || 0) || String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
  // 지금 챙길 일: 끝내지 않은 일을 마감이 가까운 순서로 (마감이 없는 일은 시기 순서로 뒤에)
  function soon(limit) {
    const open = tasks().filter((t) => !t.done);
    if (!info().date) return open.slice(0, limit);
    return open.filter((t) => dueOf(t)).sort((a, b) => dueOf(a).localeCompare(dueOf(b))).concat(open.filter((t) => !dueOf(t))).slice(0, limit);
  }
  function costSum() {
    const xs = all("costs");
    const s = { budget: 0, amount: 0, paid: 0, plan: 0 };
    xs.forEach((c) => { s.budget += n(c.budget); s.amount += n(c.amount); s.paid += n(c.paid); s.plan += n(c.amount) || n(c.budget); });
    s.left = Math.max(0, s.plan - s.paid); // 앞으로 낼 돈 (확정 금액이 없으면 예상 금액 기준)
    return s;
  }
  // 분류 · 결제자별 합계 (확정 금액이 있으면 확정, 없으면 예상)
  function costBy(key) {
    const m = new Map();
    all("costs").forEach((c) => { const k = c[key] || ""; m.set(k, (m.get(k) || 0) + (n(c.amount) || n(c.budget))); });
    return m;
  }
  const vendors = () => all("vendors").slice().sort((a, b) => STATUS.findIndex((s) => s.id === a.status) - STATUS.findIndex((s) => s.id === b.status) || String(a.name).localeCompare(String(b.name), "ko"));
  const booked = (cat) => all("vendors").filter((v) => v.status === "booked" && v.cat === cat);
  const guests = () => all("guests").slice().sort((a, b) => (a.side - b.side) || GROUPS.findIndex((g) => g.id === a.group) - GROUPS.findIndex((g) => g.id === b.group) || String(a.name).localeCompare(String(b.name), "ko"));
  function guestSum() {
    const s = { rows: 0, people: [0, 0], invited: 0, yes: 0, no: 0, gift: [0, 0] };
    all("guests").forEach((g) => {
      const k = g.side === 1 ? 1 : 0, c = Math.max(1, n(g.count) || 1);
      s.rows++;
      if (g.attend !== "no") s.people[k] += c;
      if (g.invite && g.invite !== "none") s.invited++;
      if (g.attend === "yes") s.yes += c;
      if (g.attend === "no") s.no += c;
      s.gift[k] += n(g.gift);
    });
    return s;
  }

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  // 기본 할 일 묶음 (이미 같은 제목이 있으면 넣지 않음)
  function templateOps() {
    const have = new Set(all("tasks").map((t) => String(t.title).replace(/\s+/g, "")));
    const at = new Date().toISOString(), ops = [];
    Object.entries(TEMPLATE).forEach(([phase, xs]) => xs.forEach((title, i) => {
      if (have.has(title.replace(/\s+/g, ""))) return;
      ops.push({ coll: "tasks", item: { id: newId("wt"), title, phase, who: "both", done: false, order: i, createdAt: at } });
    }));
    return ops;
  }

  return {
    PHASES, CATS, PAYERS, STATUS, GROUPS, INVITES, ATTEND, TEMPLATE,
    phase: (id) => byId(PHASES, id), cat: (id) => byId(CATS, id), payer: (id) => byId(PAYERS, id), status: (id) => byId(STATUS, id),
    group: (id) => byId(GROUPS, id), invite: (id) => byId(INVITES, id), attend: (id) => byId(ATTEND, id),
    all, get, info, dday, dueOf, tasks, soon, costSum, costBy, vendors, booked, guests, guestSum, templateOps,
    send, newId, attachCloud, refresh, syncState: () => sync,
  };
})();
