/**
 * 카페 기록 저장소 — 함께 다녀온 카페의 위치 · 사진 · 느낌
 * ---------------------------------------------------------
 * Cafe: {
 *   id, name, visitDate, address, area, lat, lng, placeUrl,
 *   rating, favoriteMenu, mood, notes,
 *   photos: [{ id, thumb }], createdBy, createdByName, updatedAt
 * }
 * - 미리보기 모드: localStorage + 예시 카페 3곳 (예시는 드라이브에 올리지 않음)
 * - 클라우드 모드: 서버 cafeSave / cafeDelete 로 한 건씩 저장 (두 사람이 동시 작성해도 충돌 방지)
 */
window.JJ = window.JJ || {};

JJ.cafes = (function () {
  const KEY = "jj.cafes.v1";
  const MAX_PHOTOS = 10;
  const LIMITS = {
    name: 60,
    address: 120,
    area: 30,
    favoriteMenu: 80,
    mood: 60,
    notes: 2000,
  };
  const TONES = ["sea", "clay", "sand", "dusk"];

  /* ---------- 미리보기 전용 메모리 사진(blob URL) ---------- */
  const previewUrls = new Map();
  function registerPreviewPhoto(url) {
    const id = "preview-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    previewUrls.set(id, url);
    return { id, thumb: "" };
  }
  function previewSrc(id) {
    return previewUrls.get(id) || "";
  }

  /* ---------- 주소 → 짧은 지역명 추출 ---------- */
  function extractArea(address) {
    const raw = String(address || "").trim();
    if (!raw) return "";
    const parts = raw.split(/\s+/);
    if (parts[0] && /제주/.test(parts[0])) {
      const town = parts.find((p) => /[읍면동]$/.test(p));
      return town ? `제주 ${town.replace(/[읍면]$/, "")}` : "제주";
    }
    if (parts[0] && /^(서울|부산|대구|인천|광주|대전|울산)/.test(parts[0])) {
      const city = parts[0].replace(/(특별시|광역시|특별자치시|시)$/, "");
      const gu = parts[1] ? parts[1].replace(/[구군]$/, "") : "";
      return gu ? `${city} ${gu}` : city;
    }
    if (parts.length >= 2) {
      return `${parts[0].replace(/(도|특별시|광역시)$/, "")} ${parts[1].replace(/[시군구]$/, "")}`.trim().slice(0, LIMITS.area);
    }
    return raw.slice(0, LIMITS.area);
  }

  /* ---------- 예시 (미리보기 모드) ---------- */
  function samples() {
    const today = JJ.anniv.todayISO();
    const shift = (n) => JJ.date.addDays(today, n);
    return [
      {
        id: "sample-cafe-seongsu",
        sample: true,
        tone: "clay",
        name: "어니언 성수",
        visitDate: shift(-14),
        address: "서울 성동구 아차산로9길 8",
        area: "서울 성동",
        lat: 37.544672,
        lng: 127.058182,
        placeUrl: "https://map.kakao.com/link/map/어니언 성수,37.544672,127.058182",
        rating: 5,
        favoriteMenu: "아인슈페너, 팡도르",
        mood: "햇살 들어오는 빈티지 붉은 벽돌",
        notes: "오전 일찍 갔더니 2층 테라스 자리가 비어 있어서 좋았어요. 햇살 받으며 오래 이야기 나눈 날.",
        photos: [],
        createdByName: (JJ.config.people || [])[0] || "",
      },
      {
        id: "sample-cafe-yeonnam",
        sample: true,
        tone: "sand",
        name: "테일러커피 연남점",
        visitDate: shift(-42),
        address: "서울 마포구 성미산로 189",
        area: "서울 마포",
        lat: 37.564226,
        lng: 126.925431,
        placeUrl: "https://map.kakao.com/link/map/테일러커피 연남점,37.564226,126.925431",
        rating: 5,
        favoriteMenu: "크림모카, 코코프레도",
        mood: "차분한 우드톤, 진한 크림 커피",
        notes: "비 오는 날 우산 접고 들어가서 마신 크림모카가 유독 진하고 따뜻했어요. 산책 후 다시 들르고 싶은 곳.",
        photos: [],
        createdByName: (JJ.config.people || [])[1] || "",
      },
      {
        id: "sample-cafe-aewol",
        sample: true,
        tone: "sea",
        name: "랜디스도넛 애월점",
        visitDate: shift(-95),
        address: "제주 제주시 애월읍 애월로 27-1",
        area: "제주 애월",
        lat: 33.462847,
        lng: 126.310658,
        placeUrl: "https://map.kakao.com/link/map/랜디스도넛 애월점,33.462847,126.310658",
        rating: 4,
        favoriteMenu: "글레이즈드 도넛, 아이스 아메리카노",
        mood: "바다 바람과 푸른 하늘",
        notes: "바다 바로 앞에서 파도 보면서 도넛 한 입. 바람이 많이 불었지만 사진이 다 예쁘게 나왔던 기억.",
        photos: [],
        createdByName: (JJ.config.people || [])[0] || "",
      },
    ];
  }

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(v)) {
        return v
          .filter((c) => c && c.id && c.name && c.visitDate)
          .map((c) => ({
            ...c,
            photos: (c.photos || []).filter((p) => p && p.id && !String(p.id).startsWith("preview-")),
          }));
      }
    } catch (e) {}
    return samples();
  }
  let list = load();

  /* ---------- 드라이브 동기화 ---------- */
  let sync = "local";
  let api = null;
  let pending = [];
  let queueKey = "";
  let syncing = false;

  const setSync = (s) => {
    sync = s;
    document.dispatchEvent(new CustomEvent("jj:cafes-sync", { detail: { state: s } }));
  };
  const changed = () => document.dispatchEvent(new CustomEvent("jj:cafes"));

  function saveLocal() {
    try {
      const serializable = list.map((c) => ({
        ...c,
        photos: (c.photos || []).filter((p) => p && p.id && !String(p.id).startsWith("preview-")),
      }));
      localStorage.setItem(KEY, JSON.stringify(serializable));
    } catch (e) {}
  }

  function persistQueue() {
    if (!queueKey) return;
    localStorage.setItem(queueKey, JSON.stringify(pending));
  }

  function overlay(remote) {
    const byId = new Map((remote || []).map((cafe) => [cafe.id, cafe]));
    for (const { action, payload } of pending) {
      if (action === "cafeDelete") byId.delete(payload.id);
      else if (payload && payload.cafe) byId.set(payload.cafe.id, payload.cafe);
    }
    const next = [...byId.values()];
    if (JSON.stringify(next) === JSON.stringify(list)) return;
    list = next;
    saveLocal();
    changed();
  }

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() && JJ.cloud.user().email) || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    list = [];
    overlay(pre && pre.cafesVersion === 1 ? (pre.settings && pre.settings.cafes) || [] : []);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    await refresh(pre);
  }

  async function refresh(preData) {
    if (!api || syncing) return;
    syncing = true;
    try {
      if (pending.length) setSync("saving");
      const data = preData && preData.settings ? preData : await api("settings");
      if (data.cafesVersion !== 1) {
        setSync("unsupported");
        return;
      }
      let remote = (data.settings && data.settings.cafes) || [];
      while (pending.length) {
        const { action, payload } = pending[0];
        const res = await api(action, payload);
        remote = res.cafes;
        pending.shift();
        persistQueue();
        overlay(remote);
      }
      overlay(remote);
      setSync("drive");
    } catch (e) {
      setSync(e && e.code === "bad_request" ? "unsupported" : "error");
    } finally {
      syncing = false;
    }
  }

  function send(action, payload) {
    if (!api) return;
    pending.push({ action, payload: JSON.parse(JSON.stringify(payload)) });
    try { persistQueue(); } catch (e) { JJ.toast("이 기기에 재시도 목록을 보관할 수 없어요."); }
    refresh();
  }

  /* ---------- 조회 ---------- */
  function assignTone(c, idx) {
    return c.tone || TONES[idx % TONES.length];
  }
  function all(opts) {
    const o = opts || {};
    const order = o.order || "date-desc";
    let items = list.map((c, i) => ({ ...c, tone: assignTone(c, i) }));
    if (o.area) items = items.filter((c) => (c.area || "") === o.area);
    if (o.query) {
      const q = String(o.query).trim().toLowerCase();
      items = items.filter((c) =>
        [c.name, c.address, c.area, c.favoriteMenu, c.mood, c.notes]
          .some((v) => String(v || "").toLowerCase().includes(q))
      );
    }
    items.sort((a, b) => {
      if (order === "rating") return (b.rating || 0) - (a.rating || 0) || (a.visitDate < b.visitDate ? 1 : -1);
      if (order === "name") return a.name.localeCompare(b.name, "ko");
      if (order === "date-asc") return a.visitDate < b.visitDate ? -1 : a.visitDate > b.visitDate ? 1 : 0;
      return a.visitDate < b.visitDate ? 1 : a.visitDate > b.visitDate ? -1 : 0;
    });
    return items;
  }

  function get(id) {
    const i = list.findIndex((c) => c.id === id);
    if (i < 0) return null;
    return { ...list[i], tone: assignTone(list[i], i) };
  }

  function areas() {
    const counts = new Map();
    list.forEach((c) => {
      const a = String(c.area || "").trim();
      if (a) counts.set(a, (counts.get(a) || 0) + 1);
    });
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ko"));
  }

  /* ---------- 검증 · 등록 · 수정 · 삭제 ---------- */
  function parseCoord(val, min, max) {
    if (val === "" || val == null) return null;
    const n = Number(val);
    return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 1000000) / 1000000 : NaN;
  }

  function validate(input) {
    if (!String(input.name || "").trim()) return { field: "name", message: "카페 이름을 입력해 주세요." };
    if (!JJ.anniv.isValidISO(input.visitDate)) return { field: "visitDate", message: "방문한 날짜를 선택해 주세요." };
    const lat = parseCoord(input.lat, -90, 90);
    const lng = parseCoord(input.lng, -180, 180);
    if (Number.isNaN(lat) || Number.isNaN(lng) || (lat === null) !== (lng === null)) {
      return { field: "lat", message: "지도 위치를 검색하거나 위도·경도를 모두 올바르게 입력해 주세요." };
    }
    return null;
  }

  function fromInput(input) {
    const address = String(input.address || "").trim().slice(0, LIMITS.address);
    const areaInput = String(input.area || "").trim().slice(0, LIMITS.area);
    const lat = parseCoord(input.lat, -90, 90);
    const lng = parseCoord(input.lng, -180, 180);
    const hasCoords = lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng);
    const ratingNum = Number(input.rating);
    const rating = Number.isInteger(ratingNum) && ratingNum >= 1 && ratingNum <= 5 ? ratingNum : 0;
    const urlRaw = String(input.placeUrl || "").trim().slice(0, 240);
    const placeUrl = /^https?:\/\//i.test(urlRaw) ? urlRaw : "";
    const photos = Array.isArray(input.photos)
      ? input.photos.slice(0, MAX_PHOTOS).filter((p) => p && p.id).map((p) => ({ id: String(p.id), thumb: String(p.thumb || "") }))
      : [];
    return {
      name: String(input.name).trim().slice(0, LIMITS.name),
      visitDate: input.visitDate,
      address,
      area: areaInput || extractArea(address),
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      placeUrl,
      rating,
      favoriteMenu: String(input.favoriteMenu || "").trim().slice(0, LIMITS.favoriteMenu),
      mood: String(input.mood || "").trim().slice(0, LIMITS.mood),
      notes: String(input.notes || "").trim().slice(0, LIMITS.notes),
      photos,
    };
  }

  function add(input) {
    const err = validate(input);
    if (err) throw Object.assign(new Error(err.message), { field: err.field });
    const me = JJ.cloud && JJ.cloud.user && JJ.cloud.user();
    const cafe = {
      id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      ...fromInput(input),
      createdBy: (me && me.email) || "",
      createdByName: ((me && me.name) || "").trim().slice(0, 40),
      updatedAt: new Date().toISOString(),
    };
    list.push(cafe);
    saveLocal();
    changed();
    send("cafeSave", { cafe });
    return cafe;
  }

  function update(id, input) {
    const idx = list.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error("이미 삭제된 카페 기록이에요.");
    const err = validate(input);
    if (err) throw Object.assign(new Error(err.message), { field: err.field });
    const updated = {
      ...list[idx],
      ...fromInput(input),
      updatedAt: new Date().toISOString(),
    };
    delete updated.sample;
    list[idx] = updated;
    saveLocal();
    changed();
    send("cafeSave", { cafe: updated });
    return updated;
  }

  function remove(id) {
    list = list.filter((c) => c.id !== id);
    saveLocal();
    changed();
    send("cafeDelete", { id });
  }

  function creatorName(c) {
    if (!c) return "";
    if (c.createdByName) return c.createdByName;
    if (!c.createdBy) return "";
    const me = JJ.cloud && JJ.cloud.user && JJ.cloud.user();
    if (!me) return "";
    if (c.createdBy === me.email) return me.name || "";
    const people = JJ.config.people || [];
    const mine = me.name || "";
    if (people.length === 2) {
      if (mine.includes(people[0])) return people[1];
      if (mine.includes(people[1])) return people[0];
    }
    return "";
  }

  return {
    all, get, areas, add, update, remove, validate,
    attachCloud, syncState: () => sync, creatorName, extractArea,
    registerPreviewPhoto, previewSrc, LIMITS, MAX_PHOTOS,
  };
})();
