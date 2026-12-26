/**
 * 공통 유틸리티 + 데이터 접근 계층(store)
 */
window.JJ = window.JJ || {};

/* ---------- 날짜 ---------- */
JJ.date = (function () {
  const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

  // "YYYY-MM-DD" → 로컬 자정 Date (타임존 밀림 방지)
  function parse(iso) {
    const [y, m, d] = String(iso).split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }
  function today() {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function toISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  // 2025년 11월 8일
  function long(iso) {
    const d = parse(iso);
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  }
  // 2025. 11. 08 — 칸이 좁아도 날짜 가운데서 줄이 바뀌지 않게 끊기지 않는 빈칸(\u00a0)을 씀
  function dot(iso) {
    const d = parse(iso);
    return `${d.getFullYear()}.\u00a0${String(d.getMonth() + 1).padStart(2, "0")}.\u00a0${String(d.getDate()).padStart(2, "0")}`;
  }
  // 11월 8일 토요일
  function monthDay(iso, withWeekday) {
    const d = parse(iso);
    const base = `${d.getMonth() + 1}월 ${d.getDate()}일`;
    return withWeekday ? `${base} ${WEEKDAYS[d.getDay()]}요일` : base;
  }
  function weekday(iso) { return WEEKDAYS[parse(iso).getDay()] + "요일"; }
  function year(iso) { return parse(iso).getFullYear(); }

  // 두 날짜 사이 일수 (start 당일 = 1일째)
  function daysTogether(startISO, until) {
    const ms = (until || today()) - parse(startISO);
    return Math.floor(ms / 86400000) + 1;
  }
  function addDays(iso, n) {
    const d = parse(iso);
    d.setDate(d.getDate() + n);
    return toISO(d);
  }
  function diffDays(iso, from) {
    return Math.round((parse(iso) - (from || today())) / 86400000);
  }

  return { parse, today, toISO, long, dot, monthDay, weekday, year, daysTogether, addDays, diffDays };
})();

/* ---------- 문자열 ---------- */
JJ.esc = function (str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

JJ.num = function (n) { return Number(n).toLocaleString("ko-KR"); };

/* ---------- 아이콘 (inline SVG) ---------- */
JJ.icon = function (name) {
  const paths = {
    plus:     '<path d="M12 5v14M5 12h14"/>',
    arrow:    '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back:     '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    pin:      '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    image:    '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><circle cx="9" cy="10" r="1.8"/><path d="m20.5 16-4.5-4.5L7 19.5"/>',
    camera:   '<path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13" r="3.4"/>',
    close:    '<path d="M6 6l12 12M18 6 6 18"/>',
    info:     '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    book:     '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    star:     '<path d="m12 4 2.3 4.9 5.2.6-3.9 3.6 1.1 5.2L12 15.7l-4.7 2.6 1.1-5.2-3.9-3.6 5.2-.6z"/>',
    check:    '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    // 빈티지 장식 일러스트 (가는 선)
    sun:      '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    flower:   '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8C10.5 7 10.5 4.5 12 3.5c1.5 1 1.5 3.5 0 6.3ZM12 14.2c1.5 2.8 1.5 5.3 0 6.3-1.5-1-1.5-3.5 0-6.3ZM9.8 12C7 13.5 4.5 13.5 3.5 12c1-1.5 3.5-1.5 6.3 0ZM14.2 12c2.8-1.5 5.3-1.5 6.3 0-1 1.5-3.5 1.5-6.3 0Z"/>',
    boat:     '<path d="M11 3v12M11 4l7 10h-7M11 6l-5 8h5M3 16h18l-2.5 3.5h-13z"/>',
    edit:     '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  };
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
};

/* ---------- Store: 데이터 접근 계층 ----------
 * 화면 코드는 JJ.data 를 직접 읽지 않고 반드시 store 를 거칩니다.
 * 추후 실제 DB/API 를 붙일 때 이 객체만 교체하면 됩니다.
 */
// 같은 출발점(base)에서 내가 고친 것(mine)만 새로 받은 목록(remote) 위에 얹음 — 항목마다 id 로 비교. 고친 것이 없으면 remote 그대로
JJ.mergeById = function (base, mine, remote) {
  const was = new Map(base.map((x) => [x.id, JSON.stringify(x)])), now = new Map(mine.map((x) => [x.id, x]));
  const edits = mine.filter((x) => was.get(x.id) !== JSON.stringify(x)), gone = base.filter((x) => !now.has(x.id));
  if (!edits.length && !gone.length) return remote;
  const out = new Map(remote.map((x) => [x.id, x]));
  gone.forEach((x) => out.delete(x.id));
  edits.forEach((x) => out.set(x.id, x));
  return [...out.values()];
};

JJ.store = (function () {
  const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

  function memories(opts) {
    const o = opts || {};
    let list = JJ.data.memories.slice().sort(byDateDesc);
    if (o.album) list = list.filter((m) => m.album === o.album);
    if (o.order === "asc") list.reverse();
    if (o.limit) list = list.slice(0, o.limit);
    return list;
  }
  function memory(id) { return JJ.data.memories.find((m) => m.id === id) || null; }
  function featured() {
    return JJ.data.memories.find((m) => m.featured) || memories({ limit: 1 })[0];
  }
  // 날짜순 기준 이전/다음 추억
  function neighbors(id) {
    const list = memories({ order: "asc" });
    const i = list.findIndex((m) => m.id === id);
    return { prev: list[i - 1] || null, next: list[i + 1] || null };
  }
  function albums() {
    return JJ.data.albums.map((a) => {
      const items = memories({ album: a.id });
      return {
        ...a,
        memoryCount: items.length,
        photoCount: items.reduce((s, m) => s + (m.photoCount || 0), 0),
        cover: items[0] || null,
      };
    });
  }
  function album(id) { return albums().find((a) => a.id === id) || null; }
  function albumName(id) { const a = JJ.data.albums.find((x) => x.id === id); return a ? a.name : ""; }

  // 연도별 그룹 (타임라인)
  function byYear(order) {
    const groups = {};
    memories({ order: order || "desc" }).forEach((m) => {
      const y = JJ.date.year(m.date);
      (groups[y] = groups[y] || []).push(m);
    });
    const years = Object.keys(groups).sort((a, b) => (order === "asc" ? a - b : b - a));
    return years.map((y) => ({ year: Number(y), items: groups[y] }));
  }
  function stats() {
    const list = JJ.data.memories;
    return {
      memories: list.length,
      photos: list.reduce((s, m) => s + (m.photoCount || 0), 0),
      trips: list.filter((m) => m.album === "travel").length,
      places: new Set(list.map((m) => m.place)).size,
    };
  }
  function moments() { return JJ.data.moments.slice(); }

  return { memories, memory, featured, neighbors, albums, album, albumName, byYear, stats, moments };
})();

/* ---------- Toast ---------- */
JJ.toast = (function () {
  let timer;
  return function (message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove("is-visible"), 2800);
  };
})();
