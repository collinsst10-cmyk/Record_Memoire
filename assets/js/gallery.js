/**
 * 우리의 앨범 저장소 (2026-12-05, 사용자 요청 「우리의 이야기는 그냥 앨범으로 바꾸자. 사진 찍은 거 올릴 수 있게」)
 * ---------------------------------------------------------
 *   albums : 앨범 { id: "ga-…", title, note, cover(대표 사진 항목 id, 없으면 첫 사진), createdAt }
 *   photos : 사진 한 장 = 항목 하나 { id: "gp-…", albumId, fid(드라이브 큰 사진), thumb(작은 사진), w, h, name,
 *                                    taken(사진 속 촬영일 "YYYY-MM-DD", 모르면 ""), caption, at(올린 때) }
 *            미리보기 모드에서는 fid 대신 src(줄인 사진 글자)
 *   - 사진마다 따로 저장 → 두 사람이 같은 앨범에 동시에 올려도 서로 덮어쓰지 않음
 *   - 앨범을 지우면 그 앨범의 사진도 함께 지움(서버도 같은 규칙, 드라이브 파일은 휴지통 — 30일 안에 복구 가능)
 *   - 사진 수 · 기간 · 최근 사진은 저장하지 않고 계산
 * 저장
 *   - 미리보기 모드: 이 브라우저(localStorage)
 *   - 클라우드 모드: 서버 galleryBulk 로 바뀐 항목만 (드라이브 「Record JJ/gallery.json」). 보내지 못한 변경은 기기에 두었다가 다시 보냄
 *   - 서버가 아직 옛 버전(galleryVersion 없음)이면 사진을 올리지 않음 (화면이 안내)
 *   - 예시 앨범 없음 (처음에는 빈 상태)
 */
window.JJ = window.JJ || {};

JJ.gallery = (function () {
  const KEY = "jj.gallery.v1";
  const COLLS = ["albums", "photos"];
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
  const setSync = (s) => { sync = s; emit("jj:gallery-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); return true; } catch (e) { return false; } };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 변경 묶음 적용 (서버 galleryBulk_ 와 같은 규칙)
  //   { coll, item, edit? }  edit: 이미 지워진 항목이면 되살리지 않음
  //   { coll, id, del: true } 앨범을 지우면 그 앨범의 사진도 함께
  function apply(d, ops) {
    ops.forEach((o) => {
      const list = d.items[o.coll];
      if (!list) return;
      if (o.del) {
        d.items[o.coll] = list.filter((x) => x.id !== o.id);
        if (o.coll === "albums") d.items.photos = d.items.photos.filter((p) => p.albumId !== o.id);
        return;
      }
      const i = list.findIndex((x) => x.id === o.item.id);
      if (o.coll === "photos" && i < 0 && !d.items.albums.some((a) => a.id === o.item.albumId)) return; // 그사이 지워진 앨범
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
    emit("jj:gallery");
  }

  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() || {}).email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    version = (pre && pre.galleryVersion) || 0;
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
      let res = known && pending.length ? null : await api("galleryGet");
      while (pending.length) {
        try { res = await api("galleryBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요."); // 서버가 받지 않는 내용은 대기열을 막지 않게 뺌
          res = await api("galleryGet");
        }
        pending.shift();
        persistQueue();
      }
      if (!res) res = await api("galleryGet"); // 저장이 모두 거절된 경우
      adopt(res.gallery);
      setSync("drive");
    } catch (e) {
      if (e && e.code === "bad_request" && /알 수 없는 요청/.test(e.message || "")) { version = 0; setSync("unsupported"); }
      else setSync("error");
    } finally { syncing = false; }
    if (pending.length && sync === "drive") refresh(); // 보내는 사이에 새로 저장한 것
  }
  function send(list) {
    const ops = copy(list), before = copy(doc);
    apply(doc, ops);
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요. 미리보기에서는 사진을 조금만 올려 주세요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:gallery");
    refresh();
  }

  /* ---------- 조회 ---------- */
  const newId = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  // 사진 순서: 찍은 날 → 올린 때 (찍은 날을 모르면 올린 날로 셈)
  const dayOf = (p) => p.taken || String(p.at || "").slice(0, 10);
  const byTime = (a, b) => (dayOf(a) !== dayOf(b) ? (dayOf(a) < dayOf(b) ? -1 : 1) : String(a.at || "") < String(b.at || "") ? -1 : 1);
  const photosOf = (albumId) => doc.items.photos.filter((p) => p.albumId === albumId).sort(byTime);
  const album = (id) => doc.items.albums.find((a) => a.id === id) || null;
  const photo = (id) => doc.items.photos.find((p) => p.id === id) || null;
  function coverOf(a) {
    const ps = photosOf(a.id);
    return ps.find((p) => p.id === a.cover) || ps[ps.length - 1] || null;
  }
  // 앨범 정보 (계산만): 사진 수 · 첫날 · 마지막 날 · 마지막으로 올린 때
  function info(a) {
    const ps = photosOf(a.id);
    return { n: ps.length, from: ps.length ? dayOf(ps[0]) : "", to: ps.length ? dayOf(ps[ps.length - 1]) : "", last: ps.reduce((m, p) => (String(p.at) > m ? String(p.at) : m), String(a.createdAt || "")) };
  }
  // 앨범 목록: 최근에 사진을 올리거나 만든 앨범부터
  const albums = () => doc.items.albums.slice().sort((a, b) => (info(a).last < info(b).last ? 1 : -1));
  // 최근에 올린 사진 (모든 앨범)
  const recent = (n) => doc.items.photos.filter((p) => album(p.albumId)).sort((a, b) => (String(a.at) < String(b.at) ? 1 : -1)).slice(0, n);
  const count = () => doc.items.photos.filter((p) => album(p.albumId)).length;

  return { albums, album, photo, photosOf, coverOf, info, recent, count, dayOf, newId, send, attachCloud, refresh, ready: () => !api || version >= 1, syncState: () => sync };
})();
