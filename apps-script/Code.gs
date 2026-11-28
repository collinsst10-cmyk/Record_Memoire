/**
 * Record JJ — 구글 드라이브 저장 서버 (Google Apps Script)
 * =========================================================
 * 이 파일 전체를 script.google.com 의 새 프로젝트(Code.gs)에 붙여 넣어 사용합니다.
 * 설정 방법은 저장소의 「구글드라이브_설정_안내.md」를 따라 주세요.
 *
 * 동작
 *  - 사이트가 보낸 구글 로그인 토큰(ID 토큰)을 구글 서버로 확인하고,
 *    아래 ALLOWED_EMAILS 에 있는 사람만 요청을 처리합니다.
 *  - 기록과 사진은 이 스크립트를 만든 계정의 구글 드라이브 「Record JJ」 폴더에 저장됩니다.
 *      Record JJ/
 *        memories.json     추억 기록 목록
 *        photos/           사진 원본(최대 1920px)과 작은 사진(480px)
 *
 * ⚠️ 아래 두 값은 이 Apps Script 편집기 안에서만 채우세요. (GitHub 저장소에는 올리지 않습니다)
 */
const CONFIG = {
  // 구글 클라우드 콘솔에서 만든 OAuth 클라이언트 ID (…apps.googleusercontent.com)
  CLIENT_ID: 'PASTE_CLIENT_ID_HERE',

  // 접속을 허용할 구글 계정 이메일 (소문자)
  ALLOWED_EMAILS: [
    'me@example.com',
    'joan@example.com',
  ],

  ROOT_FOLDER_NAME: 'Record JJ',
};

/* ---------------------------------------------------------
 * 처음 한 번 실행: 드라이브 권한 승인 + 폴더 만들기
 * (편집기 위쪽에서 함수 「setup」을 고르고 ▶ 실행)
 * --------------------------------------------------------- */
function setup() {
  const root = getRoot_();
  getPhotosFolder_();
  getDataFile_();
  Logger.log('준비 완료: 드라이브 폴더 ' + root.getUrl());
}

/* ---------------------------------------------------------
 * 웹 앱 진입점 — 모든 요청은 POST (text/plain JSON)
 * --------------------------------------------------------- */
function doGet() {
  return json_({ ok: true, service: 'Record JJ', message: '동작 중입니다.' });
}

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const user = verifyToken_(req.token);
    const p = req.payload || {};

    switch (req.action) {
      case 'majiList': return json_({ok:true, archive:majiSnapshot_(readDoc_())});
      case 'majiWrite': return json_({ok:true, archive:majiWrite_(p,user)});
      case 'majiUpload': return json_({ok:true, file:majiUpload_(p)});
      case 'me':     return json_({ ok: true, user: user });
      case 'list':   return json_({ ok: true, memories: readMemories_() });
      case 'save':   return json_({ ok: true, memory: saveMemory_(p.memory, user) });
      case 'delete': return json_({ ok: true, deleted: deleteMemory_(p.id) });
      case 'upload': return json_({ ok: true, photo: uploadPhoto_(p) });
      case 'photos': return json_({ ok: true, photos: readPhotos_(p.ids) });
      case 'discard': return json_({ ok: true, discarded: trashFiles_(p.ids) });
      case 'settings':     return json_({ ok: true, settings: readDoc_().settings || {}, tripPlanVersion: 1, eventsVersion: 1, coverVersion: 1, cafesVersion: 1 });
      case 'saveSettings': return json_({ ok: true, settings: saveSettings_(p.settings, user) });
      case 'eventSave':    return json_({ ok: true, events: saveEvent_(p.event, user) });
      case 'eventDelete':  return json_({ ok: true, events: deleteEvent_(p.id) });
      case 'cafeSave':     return json_({ ok: true, cafes: saveCafe_(p.cafe, user) });
      case 'cafeDelete':   return json_({ ok: true, cafes: deleteCafe_(p.id) });
      default:       throw codeError_('bad_request', '알 수 없는 요청입니다: ' + req.action);
    }
  } catch (err) {
    return json_({ ok: false, code: err.code || 'server_error', error: String(err.message || err) });
  }
}

/* ---------------------------------------------------------
 * 로그인 확인
 * --------------------------------------------------------- */
function verifyToken_(token) {
  if (!token) throw codeError_('auth', '로그인이 필요합니다.');

  const cache = CacheService.getScriptCache();
  const key = 'tok_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  const hit = cache.get(key);
  if (hit) return JSON.parse(hit);

  const res = UrlFetchApp.fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
    { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw codeError_('auth', '로그인이 만료되었어요. 다시 로그인해 주세요.');

  const info = JSON.parse(res.getContentText());
  if (info.aud !== CONFIG.CLIENT_ID) throw codeError_('auth', '이 사이트용 로그인이 아닙니다.');
  if (String(info.email_verified) !== 'true') throw codeError_('forbidden', '확인되지 않은 이메일입니다.');

  const email = String(info.email || '').toLowerCase();
  const allowed = CONFIG.ALLOWED_EMAILS.map(function (x) { return String(x).toLowerCase(); });
  if (allowed.indexOf(email) === -1) throw codeError_('forbidden', email + ' 계정은 이 기록집에 접근할 수 없어요.');

  const user = { email: email, name: info.name || email.split('@')[0], picture: info.picture || '' };
  // 토큰 만료 전까지만 캐시 (최대 10분)
  const ttl = Math.max(0, Math.min(600, Number(info.exp) - Math.floor(Date.now() / 1000) - 30));
  if (ttl > 0) cache.put(key, JSON.stringify(user), ttl);
  return user;
}

/* ---------------------------------------------------------
 * 드라이브 폴더 / 파일
 * --------------------------------------------------------- */
function props_() { return PropertiesService.getScriptProperties(); }

function getRoot_() {
  const id = props_().getProperty('ROOT_ID');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const it = DriveApp.getRootFolder().getFoldersByName(CONFIG.ROOT_FOLDER_NAME);
  const folder = it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(CONFIG.ROOT_FOLDER_NAME);
  props_().setProperty('ROOT_ID', folder.getId());
  return folder;
}

function getPhotosFolder_() {
  const id = props_().getProperty('PHOTOS_ID');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const root = getRoot_();
  const it = root.getFoldersByName('photos');
  const folder = it.hasNext() ? it.next() : root.createFolder('photos');
  props_().setProperty('PHOTOS_ID', folder.getId());
  return folder;
}

function getDataFile_() {
  const id = props_().getProperty('DATA_ID');
  if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const root = getRoot_();
  const it = root.getFilesByName('memories.json');
  const file = it.hasNext() ? it.next()
    : root.createFile('memories.json', JSON.stringify({ version: 1, memories: [] }, null, 2), 'application/json');
  props_().setProperty('DATA_ID', file.getId());
  return file;
}

function readDoc_() {
  const text = getDataFile_().getBlob().getDataAsString('UTF-8');
  try {
    const doc = JSON.parse(text || '{}');
    if (!Array.isArray(doc.memories)) doc.memories = [];
    return doc;
  } catch (e) {
    throw codeError_('server_error', 'memories.json 파일을 읽을 수 없어요. 드라이브에서 파일 내용을 확인해 주세요.');
  }
}

function writeDoc_(doc) {
  doc.updatedAt = new Date().toISOString();
  getDataFile_().setContent(JSON.stringify(doc, null, 2));
}

function readMemories_() { return readDoc_().memories; }

/* ---------------------------------------------------------
 * 기록 저장 / 삭제
 * --------------------------------------------------------- */
const ALBUMS = ['travel', 'date', 'daily', 'anniversary'];

function cleanMemory_(m) {
  const str = function (v, max) { return String(v == null ? '' : v).trim().slice(0, max); };
  const date = str(m.date, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw codeError_('bad_request', '날짜 형식이 올바르지 않아요.');
  const title = str(m.title, 40);
  if (!title) throw codeError_('bad_request', '제목이 비어 있어요.');
  const story = (Array.isArray(m.story) ? m.story : String(m.story || '').split(/\n+/))
    .map(function (p) { return str(p, 2000); }).filter(Boolean).slice(0, 50);
  const photos = (Array.isArray(m.photos) ? m.photos : []).slice(0, 20)
    .filter(function (p) { return p && p.id; })
    .map(function (p) { return { id: str(p.id, 100), thumb: str(p.thumb, 100) }; });
  return {
    title: title,
    date: date,
    place: str(m.place, 40),
    album: ALBUMS.indexOf(m.album) >= 0 ? m.album : 'daily',
    story: story,
    excerpt: str(m.excerpt || story[0] || '', 120),
    photos: photos,
  };
}

function saveMemory_(input, user) {
  if (!input) throw codeError_('bad_request', '저장할 내용이 없어요.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readDoc_();
    const clean = cleanMemory_(input);
    const now = new Date().toISOString();
    let memory;
    const idx = input.id ? doc.memories.findIndex(function (x) { return x.id === input.id; }) : -1;
    if (idx >= 0) {
      memory = Object.assign({}, doc.memories[idx], clean, { updatedAt: now, updatedBy: user.email });
      doc.memories[idx] = memory;
    } else {
      memory = Object.assign({ id: newId_(clean.date) }, clean, {
        createdAt: now, createdBy: user.email, updatedAt: now, updatedBy: user.email,
      });
      doc.memories.push(memory);
    }
    writeDoc_(doc);
    return memory;
  } finally {
    lock.releaseLock();
  }
}

function deleteMemory_(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readDoc_();
    const target = doc.memories.find(function (x) { return x.id === id; });
    if (!target) throw codeError_('not_found', '이미 삭제된 기록이에요.');
    doc.memories = doc.memories.filter(function (x) { return x.id !== id; });
    writeDoc_(doc);
    // 사진은 휴지통으로 (30일 안에 드라이브에서 복구 가능)
    const ids = [];
    (target.photos || []).forEach(function (p) { ids.push(p.id); if (p.thumb) ids.push(p.thumb); });
    const protectedIds = collectProtectedPhotoIds_(doc);
    trashFiles_(ids.filter(function (fid) { return !protectedIds.has(fid); }));
    return id;
  } finally {
    lock.releaseLock();
  }
}

/* ---------------------------------------------------------
 * 관리자 설정 (memories.json 안의 settings)
 *   anniversaries: [{ id, name, date, primary }]  — 기념일 · 경과 일수(D+)
 *   trips:         [{ id, title, destination, start, end, memo, checklist }] — 여행 계획
 * --------------------------------------------------------- */
function saveSettings_(input, user) {
  if (!input || typeof input !== 'object') throw codeError_('bad_request', '저장할 설정이 없어요.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readDoc_();
    const settings = doc.settings || {};
    if (Array.isArray(input.anniversaries)) {
      settings.anniversaries = cleanAnniversaries_(input.anniversaries);
    }
    if (Array.isArray(input.trips)) {
      settings.trips = cleanTrips_(input.trips);
    }
    if (input.cover) {
      const current = settings.cover || {};
      if ((current.revision || 0) !== input.cover.revision) throw codeError_('conflict', '다른 기기에서 변경했어요. 다시 불러와 주세요.');
      const cover = input.cover;
      const items = Array.isArray(cover.items) ? cover.items.slice(0, 40) : [];
      const clamp = (n, min, max, fallback) => Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
      const date = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
      settings.cover = {
        revision: (current.revision || 0) + 1,
        auto: cover.auto !== false,
        delay: [5,8,10,15,30].includes(cover.delay) ? cover.delay : 8,
        random: cover.random === true,
        items: items.filter(p => p && /^[\w-]{1,150}$/.test(p.id)).map(p => ({
          id: p.id, thumb: /^[\w-]{1,150}$/.test(p.thumb) ? p.thumb : '',
          title: String(p.title || '').slice(0,80), active: p.active !== false,
          x: clamp(p.x,0,100,50), y: clamp(p.y,0,100,30), zoom: clamp(p.zoom,1,2,1),
          start: date(p.start), end: date(p.end), annual: p.annual === true
        }))
      };
    }
    settings.updatedAt = new Date().toISOString();
    settings.updatedBy = user.email;
    doc.settings = settings;
    writeDoc_(doc);
    return settings;
  } finally {
    lock.releaseLock();
  }
}

function cleanAnniversaries_(list) {
  let primarySeen = false;
  const out = list.slice(0, 30).map(function (a) {
    const name = String((a && a.name) || '').trim().slice(0, 20);
    const date = String((a && a.date) || '');
    if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const primary = !!a.primary && !primarySeen;
    if (primary) primarySeen = true;
    return { id: String(a.id || Utilities.getUuid().slice(0, 8)).slice(0, 40), name: name, date: date, primary: primary };
  }).filter(Boolean);
  if (out.length && !primarySeen) out[0].primary = true;
  return out;
}

/*   trips: [{ id, title, destination, start, end, memo, checklist: [{ id, text, done }] }] — 여행 계획 */
function cleanTrips_(list) {
  const isDate = function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); };
  const str = function (v, max) { return String(v == null ? '' : v).trim().slice(0, max); };
  return list.slice(0, 50).map(function (t) {
    if (!t) return null;
    const title = str(t.title, 40);
    if (!title || !isDate(t.start)) return null;
    const end = isDate(t.end) && t.end >= t.start ? t.end : t.start;
    const checklist = (Array.isArray(t.checklist) ? t.checklist : []).slice(0, 50).map(function (c) {
      const text = str(c && c.text, 60);
      return text ? { id: str(c.id || Utilities.getUuid().slice(0, 8), 40), text: text, done: !!c.done } : null;
    }).filter(Boolean);
    return {
      id: str(t.id || Utilities.getUuid().slice(0, 8), 40),
      title: title,
      destination: str(t.destination, 40),
      start: t.start,
      end: end,
      memo: str(t.memo, 1000),
      checklist: checklist,
      plan: cleanTripPlan_(t.plan),
    };
  }).filter(Boolean);
}

function cleanTripPlan_(plan) {
  if (!plan || typeof plan !== 'object') return undefined;
  const str = (value, max) => String(value == null ? '' : value).trim().slice(0, max);
  const rows = (key) => (Array.isArray(plan[key]) ? plan[key] : []).slice(0, 150).filter(Boolean);
  return {
    routes: rows('routes')
      .filter((r) => Number.isInteger(r.day) && r.day >= 1 && r.day <= 366 && str(r.route, 200))
      .map((r) => ({ day: r.day, route: str(r.route, 200), note: str(r.note, 500) })),
    budget: rows('budget')
      .filter((r) => ['교통', '숙박', '티켓', '식비', '기타'].includes(r.category) && str(r.title, 80)
        && Number.isSafeInteger(r.amount) && r.amount >= 0 && r.amount <= 999999999999)
      .map((r) => ({ category: r.category, title: str(r.title, 80), amount: r.amount, note: str(r.note, 500) })),
    packing: rows('packing').filter((r) => str(r.category, 40) && str(r.text, 60))
      .map((r) => ({ category: str(r.category, 40), text: str(r.text, 60) })),
  };
}

/* 일정은 두 사람이 동시에 고칠 수 있으므로 목록 통째로가 아니라 「한 건씩」 저장 · 삭제 (잠금 안에서) */
function saveEvent_(input, user) {
  const clean = cleanEvents_([input || {}])[0];
  if (!clean) throw codeError_('bad_request', '일정 제목과 날짜를 확인해 주세요.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readDoc_();
    const settings = doc.settings || {};
    const events = Array.isArray(settings.events) ? settings.events : [];
    const i = events.findIndex(function (e) { return e.id === clean.id; });
    if (i >= 0) { clean.createdBy = events[i].createdBy || clean.createdBy; clean.createdByName = events[i].createdByName || clean.createdByName; events[i] = clean; }
    else { clean.createdBy = clean.createdBy || user.email; clean.createdByName = clean.createdByName || String(user.name || '').slice(0, 40); events.push(clean); }
    settings.events = events;
    settings.updatedAt = new Date().toISOString();
    settings.updatedBy = user.email;
    doc.settings = settings;
    writeDoc_(doc);
    return events;
  } finally {
    lock.releaseLock();
  }
}

function deleteEvent_(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readDoc_();
    const settings = doc.settings || {};
    settings.events = (Array.isArray(settings.events) ? settings.events : []).filter(function (e) { return e.id !== id; });
    doc.settings = settings;
    writeDoc_(doc);
    return settings.events;
  } finally {
    lock.releaseLock();
  }
}

/*   events: [{ id, title, date, end, time, endTime, who, place, memo, createdBy }] — 일정 (두 사람 공유) */
function cleanEvents_(list) {
  const isDate = function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); };
  const isTime = function (t) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || '')); };
  const str = function (v, max) { return String(v == null ? '' : v).trim().slice(0, max); };
  const WHO = ['both', 'p1', 'p2'];
  return list.slice(0, 500).map(function (e) {
    if (!e) return null;
    const title = str(e.title, 40);
    if (!title || !isDate(e.date)) return null;
    const end = isDate(e.end) && e.end >= e.date ? e.end : e.date;
    return {
      id: str(e.id || Utilities.getUuid().slice(0, 8), 40),
      title: title,
      date: e.date,
      end: end,
      time: isTime(e.time) ? e.time : '',
      endTime: isTime(e.endTime) ? e.endTime : '',
      who: WHO.indexOf(e.who) >= 0 ? e.who : 'both',
      place: str(e.place, 40),
      memo: str(e.memo, 500),
      petCategory: str(e.petCategory,20),
      createdBy: str(e.createdBy, 80),
      createdByName: str(e.createdByName, 40),
    };
  }).filter(Boolean);
}

/* ---------------------------------------------------------
 * 카페 기록 (두 사람이 동시에 올려도 덮어쓰지 않도록 한 건씩 저장 · 삭제)
 *   cafes: [{ id, name, visitDate, address, area, lat, lng, placeUrl,
 *             rating, favoriteMenu, mood, notes, photos: [{ id, thumb }],
 *             createdBy, createdByName, updatedAt }]
 * --------------------------------------------------------- */
function collectProtectedPhotoIds_(doc) {
  const ids = new Set();
  const addPhoto = function (p) {
    if (!p) return;
    if (p.id) ids.add(p.id);
    if (p.thumb) ids.add(p.thumb);
    if (p.originalId) ids.add(p.originalId);
  };
  (doc.memories || []).forEach(function (m) { (m.photos || []).forEach(addPhoto); });
  (doc.majiRecords || []).forEach(function (r) { (r.files || []).forEach(addPhoto); (r.photos || []).forEach(addPhoto); });
  const settings = doc.settings || {};
  (settings.cover && settings.cover.items || []).forEach(addPhoto);
  (settings.cafes || []).forEach(function (c) { (c.photos || []).forEach(addPhoto); });
  return ids;
}

function cleanCafes_(list) {
  const isDate = function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); };
  const str = function (v, max) { return String(v == null ? '' : v).trim().slice(0, max); };
  const coord = function (v, min, max) {
    if (v === '' || v == null) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 1000000) / 1000000 : null;
  };
  return list.slice(0, 500).map(function (c) {
    if (!c) return null;
    const name = str(c.name, 60);
    if (!name || !isDate(c.visitDate)) return null;
    const lat = coord(c.lat, -90, 90);
    const lng = coord(c.lng, -180, 180);
    const hasCoords = lat !== null && lng !== null;
    const ratingNum = Number(c.rating);
    const rating = Number.isInteger(ratingNum) && ratingNum >= 1 && ratingNum <= 5 ? ratingNum : 0;
    const urlRaw = str(c.placeUrl, 240);
    const placeUrl = /^https?:\/\//i.test(urlRaw) ? urlRaw : '';
    const photos = (Array.isArray(c.photos) ? c.photos : []).slice(0, 10).map(function (p) {
      const id = p && str(p.id, 100);
      if (!id) return null;
      return { id: id, thumb: str(p.thumb, 100) };
    }).filter(Boolean);
    return {
      id: str(c.id || Utilities.getUuid().slice(0, 8), 40),
      name: name,
      visitDate: c.visitDate,
      address: str(c.address, 120),
      area: str(c.area, 30),
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      placeUrl: placeUrl,
      rating: rating,
      favoriteMenu: str(c.favoriteMenu, 80),
      mood: str(c.mood, 60),
      notes: str(c.notes, 2000),
      photos: photos,
      createdBy: str(c.createdBy, 80),
      createdByName: str(c.createdByName, 40),
      updatedAt: str(c.updatedAt, 40) || new Date().toISOString(),
    };
  }).filter(Boolean);
}

function saveCafe_(input, user) {
  const clean = cleanCafes_([input || {}])[0];
  if (!clean) throw codeError_('bad_request', '카페 이름과 방문 날짜를 확인해 주세요.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readDoc_();
    const settings = doc.settings || {};
    const cafes = Array.isArray(settings.cafes) ? settings.cafes : [];
    const idx = cafes.findIndex(function (c) { return c.id === clean.id; });
    const oldPhotos = idx >= 0 ? (cafes[idx].photos || []) : [];
    if (idx >= 0) {
      clean.createdBy = cafes[idx].createdBy || clean.createdBy || user.email;
      clean.createdByName = cafes[idx].createdByName || clean.createdByName || String(user.name || '').slice(0, 40);
      clean.updatedAt = new Date().toISOString();
      cafes[idx] = clean;
    } else {
      clean.createdBy = clean.createdBy || user.email;
      clean.createdByName = clean.createdByName || String(user.name || '').slice(0, 40);
      clean.updatedAt = new Date().toISOString();
      cafes.push(clean);
    }
    settings.cafes = cafes;
    settings.updatedAt = new Date().toISOString();
    settings.updatedBy = user.email;
    doc.settings = settings;
    writeDoc_(doc);

    // 수정 중 뺀 사진이 다른 곳에서도 쓰이지 않으면 휴지통으로 정리
    if (oldPhotos.length) {
      const protectedIds = collectProtectedPhotoIds_(doc);
      const removed = [];
      oldPhotos.forEach(function (p) {
        if (p && p.id && !protectedIds.has(p.id)) removed.push(p.id);
        if (p && p.thumb && !protectedIds.has(p.thumb)) removed.push(p.thumb);
      });
      if (removed.length) trashFiles_(removed);
    }
    return cafes;
  } finally {
    lock.releaseLock();
  }
}

function deleteCafe_(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readDoc_();
    const settings = doc.settings || {};
    const cafes = Array.isArray(settings.cafes) ? settings.cafes : [];
    const target = cafes.find(function (c) { return c.id === id; });
    if (!target) return cafes;
    settings.cafes = cafes.filter(function (c) { return c.id !== id; });
    settings.updatedAt = new Date().toISOString();
    doc.settings = settings;
    writeDoc_(doc);

    const protectedIds = collectProtectedPhotoIds_(doc);
    const ids = [];
    (target.photos || []).forEach(function (p) {
      if (p && p.id && !protectedIds.has(p.id)) ids.push(p.id);
      if (p && p.thumb && !protectedIds.has(p.thumb)) ids.push(p.thumb);
    });
    if (ids.length) trashFiles_(ids);
    return settings.cafes;
  } finally {
    lock.releaseLock();
  }
}

function newId_(date) {
  return date.replace(/-/g, '') + '-' + Utilities.getUuid().slice(0, 8);
}

/* ---------------------------------------------------------
 * 사진
 * --------------------------------------------------------- */
function uploadPhoto_(p) {
  if (!p || !p.data) throw codeError_('bad_request', '사진 데이터가 없어요.');
  const folder = getPhotosFolder_();
  const stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd-HHmmss');
  const base = stamp + '-' + Utilities.getUuid().slice(0, 6);
  const full = folder.createFile(Utilities.newBlob(Utilities.base64Decode(p.data), 'image/jpeg', base + '.jpg'));
  let thumbId = '';
  if (p.thumb) {
    const t = folder.createFile(Utilities.newBlob(Utilities.base64Decode(p.thumb), 'image/jpeg', base + '_s.jpg'));
    thumbId = t.getId();
  }
  return { id: full.getId(), thumb: thumbId };
}

function readPhotos_(ids) {
  const out = {};
  const photosFolderId = getPhotosFolder_().getId();
  (ids || []).slice(0, 12).forEach(function (id) {
    try {
      const f = DriveApp.getFileById(id);
      // Record JJ 사진 폴더 안의 파일만 돌려줌
      const parents = f.getParents();
      let inside = false;
      while (parents.hasNext()) { if (parents.next().getId() === photosFolderId) inside = true; }
      if (!inside || f.isTrashed()) return;
      const blob = f.getBlob();
      out[id] = 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
    } catch (e) { /* 없는 파일은 건너뜀 */ }
  });
  return out;
}

function trashFiles_(ids) {
  const photosFolderId = getPhotosFolder_().getId();
  let n = 0;
  (ids || []).forEach(function (id) {
    try {
      const f = DriveApp.getFileById(id);
      const parents = f.getParents();
      while (parents.hasNext()) {
        if (parents.next().getId() === photosFolderId) { f.setTrashed(true); n++; break; }
      }
    } catch (e) {}
  });
  return n;
}

/* ---------------------------------------------------------
 * 도우미
 * --------------------------------------------------------- */
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function codeError_(code, message) {
  const e = new Error(message);
  e.code = code;
  return e;
}


/* 기존 JSON 안에서 일상은 추억으로, 개인 건강·생활 정보는 별도 목록으로 관리한다. */
function majiSnapshot_(doc) {
  return {records: doc.majiRecords || [], stories: doc.memories.filter(m => m.kind === 'diary')};
}

function majiWrite_(p, user) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readDoc_();
    const r = p.record || {};
    const kinds = ['profile','diary','weight','visit','vaccine','observation','product'];
    if (!kinds.includes(r.kind) || !/^maji-[a-zA-Z0-9-]{1,64}$/.test(r.id) ||
        (r.kind === 'profile') !== (r.id === 'maji-profile')) throw new Error('기록 정보를 확인해 주세요.');
    const list = r.kind === 'diary' ? doc.memories : (doc.majiRecords || (doc.majiRecords = []));
    const index = list.findIndex(x => x.id === r.id);
    const old = list[index];
    if (old && old.kind !== r.kind) throw new Error('기록 종류를 확인해 주세요.');
    if (old && old.lastRequest === p.request) return majiSnapshot_(doc);
    if ((old && old.updatedAt || '') !== (r.updatedAt || '')) throw new Error('다른 사용자가 변경했어요. 다시 열어 확인해 주세요.');
    if (p.remove) {
      if (old) list.splice(index,1);
    } else {
      if (r.kind !== 'profile' && !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) throw new Error('날짜를 확인해 주세요.');
      if (r.kind === 'weight' && !(Number(r.weight)>0)) throw new Error('체중을 확인해 주세요.');
      const clean = {id:r.id, kind:r.kind, createdAt:old ? old.createdAt : new Date().toISOString(),
        createdBy:old ? old.createdBy : user.email, updatedBy:user.email, updatedAt:new Date().toISOString(), lastRequest:p.request};
      const fields = 'name birth joined breed sex neutered personality likes notes date title category weight clinic reason treatment prescription cost next appetite water stool activity grooming symptoms price'.split(' ');
      fields.forEach(k => { if(typeof r[k] === 'string') clean[k] = r[k].trim().slice(0,4000); });
      clean.files = (r.files || []).slice(0,20).map(f => ({id:String(f.id).slice(0,100),type:String(f.type).slice(0,80),name:String(f.name).slice(0,150),caption:String(f.caption || '').slice(0,200)}));
      if (r.kind === 'diary') {
        clean.album='daily'; clean.story=[clean.notes || '']; clean.excerpt=(clean.notes || '').slice(0,120);
        clean.photos=clean.files.filter(f=>f.type.indexOf('image/')===0).map(f=>({id:f.id,thumb:''}));
        if (!clean.title) throw new Error('제목을 입력해 주세요.');
      }
      if(index<0) list.push(clean); else list[index]=clean;
    }
    writeDoc_(doc);
    if (old && old.files && old.files.length) {
      const retained = new Set();
      (doc.majiRecords || []).concat(doc.memories).forEach(item => {
        (item.files || []).concat(item.photos || []).forEach(f => { retained.add(f.id); retained.add(f.thumb); });
      });
      trashFiles_(old.files.map(f => f.id).filter(id => !retained.has(id)));
    }
    return majiSnapshot_(doc);
  } finally { lock.releaseLock(); }
}

function majiUpload_(p) {
  if (!/^(image\/(jpeg|png|webp|gif|heic|heif)|video\/(mp4|quicktime|webm)|application\/pdf)$/.test(p.type) ||
      !p.data || p.data.length > 8*1024*1024) throw new Error('지원하는 파일 형식과 6MB 제한을 확인해 주세요.');
  const file = getPhotosFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(p.data),p.type,String(p.name).slice(0,150)));
  return {id:file.getId(),type:p.type,name:file.getName()};
}
