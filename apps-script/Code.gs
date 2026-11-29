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
 *        cafes.json        카페탐방 (카페 · 방문 기록 · 평가)
 *        knit.json         조안코안 (뜨개 작품 · 작품 종류)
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
      case 'settings':     return json_({ ok: true, settings: readDoc_().settings || {}, tripPlanVersion: 1, eventsVersion: 1, coverVersion: 1, travelVersion: 3, cafeVersion: 1, knitVersion: 1 });
      case 'cafeGet':      return json_({ ok: true, cafes: readCafes_() });
      case 'cafeBulk':     return json_({ ok: true, cafes: cafeBulk_(p, user) });
      case 'knitGet':      return json_({ ok: true, knit: readKnit_() });
      case 'knitBulk':     return json_({ ok: true, knit: knitBulk_(p, user) });
      case 'travelBulk':   return json_({ ok: true, travel: travelBulk_(p, user) });
      case 'travelGet':    return json_({ ok: true, travel: readTravel_() });
      case 'travelPut':    return json_({ ok: true, travel: travelPut_(p, user) });
      case 'travelDelete': return json_({ ok: true, travel: travelDelete_(p, user) });
      case 'travelSeed':   return json_({ ok: true, travel: travelSeed_(p, user) });
      case 'saveSettings': return json_({ ok: true, settings: saveSettings_(p.settings, user) });
      case 'eventSave':    return json_({ ok: true, events: saveEvent_(p.event, user) });
      case 'eventDelete':  return json_({ ok: true, events: deleteEvent_(p.id) });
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
    const protectedIds = new Set((doc.majiRecords || []).concat(doc.memories).reduce((out,r)=>out.concat((r.files || []).map(f=>f.id),(r.photos || []).map(f=>f.id)),[]));
    ((doc.settings || {}).cover?.items || []).forEach(p => { protectedIds.add(p.id); protectedIds.add(p.thumb); protectedIds.add(p.originalId); });
    trashFiles_(ids.filter(id=>!protectedIds.has(id)));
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
          originalId: /^[\w-]{1,150}$/.test(p.originalId) ? p.originalId : '',
          hash: /^[a-f0-9]{64}$/.test(p.hash) ? p.hash : '',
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

/* ---------------------------------------------------------
 * 여행 관리 (신혼여행 등) — 드라이브 「Record JJ/travel.json」 에 따로 저장
 *   { version: 1, trips: { <tripId>: { id, kind, info, items: { <coll>: [ {id, ...}, ... ] } } } }
 *   - 두 사람이 동시에 고쳐도 덮어쓰지 않도록 항목 「한 건씩」 저장 · 삭제 (잠금 안에서)
 *   - travelSeed 는 같은 여행이 이미 있으면 아무것도 하지 않음 (최초 이전 중복 · 사용자 수정 덮어쓰기 방지)
 * --------------------------------------------------------- */
// food · foodVotes: 맛집탐방 (travelVersion 3). foodVotes 는 사람마다 한 건(id = 맛집id--p0/p1)이라 두 사람이 동시에 골라도 덮어쓰지 않음
var TRAVEL_COLLS_ = ['days', 'schedule', 'transport', 'budget', 'tasks', 'packing', 'cart', 'places', 'bookings', 'notes', 'food', 'foodVotes'];

function getTravelFile_() {
  const id = props_().getProperty('TRAVEL_ID');
  if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const root = getRoot_();
  const it = root.getFilesByName('travel.json');
  const file = it.hasNext() ? it.next()
    : root.createFile('travel.json', JSON.stringify({ version: 1, trips: {} }, null, 2), 'application/json');
  props_().setProperty('TRAVEL_ID', file.getId());
  return file;
}

function readTravel_() {
  try {
    const doc = JSON.parse(getTravelFile_().getBlob().getDataAsString('UTF-8') || '{}');
    if (!doc.trips || typeof doc.trips !== 'object') doc.trips = {};
    return doc;
  } catch (e) {
    throw codeError_('server_error', 'travel.json 파일을 읽을 수 없어요. 드라이브에서 파일 내용을 확인해 주세요.');
  }
}

function writeTravel_(doc) {
  doc.version = 1;
  doc.updatedAt = new Date().toISOString();
  const text = JSON.stringify(doc);
  if (text.length > 4000000) throw codeError_('bad_request', '여행 자료가 너무 커요.');
  getTravelFile_().setContent(text);
}

// 받은 값을 안전한 JSON 으로 (글자 4000자 · 배열 200개 · 깊이 4단계까지, 키는 영문 · 숫자 · _ 만)
function cleanTravelValue_(v, depth) {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v === 'string') return v.slice(0, 4000);
  if (depth >= 4) return null;
  if (Array.isArray(v)) return v.slice(0, 200).map(function (x) { return cleanTravelValue_(x, depth + 1); });
  if (typeof v === 'object') {
    const out = {};
    Object.keys(v).slice(0, 60).forEach(function (k) {
      if (/^[A-Za-z][A-Za-z0-9_]{0,29}$/.test(k)) out[k] = cleanTravelValue_(v[k], depth + 1);
    });
    return out;
  }
  return null;
}

function travelTripId_(id) {
  const s = String(id || '');
  if (!/^[a-z][a-z0-9-]{0,39}$/.test(s)) throw codeError_('bad_request', '여행 정보를 확인해 주세요.');
  return s;
}

function withTravel_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readTravel_();
    const changed = fn(doc);
    if (changed !== false) writeTravel_(doc);
    return doc;
  } finally {
    lock.releaseLock();
  }
}

function ensureTrip_(doc, tripId) {
  const trip = doc.trips[tripId] || (doc.trips[tripId] = { id: tripId, kind: tripId, info: {}, items: {} });
  if (!trip.items || typeof trip.items !== 'object') trip.items = {};
  return trip;
}

// p: { trip, coll, item }  — coll 이 'info' 면 여행 기본 정보 통째로
function travelPut_(p, user) {
  const tripId = travelTripId_(p.trip);
  return withTravel_(function (doc) {
    const trip = ensureTrip_(doc, tripId);
    const now = new Date().toISOString();
    if (p.coll === 'info') {
      const info = cleanTravelValue_(p.item || {}, 0) || {};
      info.updatedAt = now; info.updatedBy = user.email;
      trip.info = info;
      return;
    }
    if (TRAVEL_COLLS_.indexOf(p.coll) < 0) throw codeError_('bad_request', '알 수 없는 항목 종류입니다.');
    const item = cleanTravelValue_(p.item || {}, 0) || {};
    if (!/^[\w-]{1,60}$/.test(String(item.id || ''))) throw codeError_('bad_request', '항목 정보를 확인해 주세요.');
    const list = Array.isArray(trip.items[p.coll]) ? trip.items[p.coll] : (trip.items[p.coll] = []);
    const i = list.findIndex(function (x) { return x && x.id === item.id; });
    item.updatedAt = now; item.updatedBy = user.email;
    if (i >= 0) { item.createdBy = list[i].createdBy || user.email; list[i] = item; }
    else {
      if (list.length >= 1000) throw codeError_('bad_request', '항목이 너무 많아요.');
      item.createdBy = user.email; list.push(item);
    }
  });
}

// p: { trip, coll, id }
function travelDelete_(p, user) {
  const tripId = travelTripId_(p.trip);
  return withTravel_(function (doc) {
    const trip = doc.trips[tripId];
    if (!trip || TRAVEL_COLLS_.indexOf(p.coll) < 0 || !Array.isArray(trip.items[p.coll])) return false;
    trip.items[p.coll] = trip.items[p.coll].filter(function (x) { return x && x.id !== p.id; });
  });
}

// p: { trip: { id, kind, info, items } } — 이미 있으면 그대로 둠
function travelSeed_(p, user) {
  const src = p.trip || {};
  const tripId = travelTripId_(src.id);
  return withTravel_(function (doc) {
    if (doc.trips[tripId]) return false;
    const trip = cleanTravelValue_({ id: tripId, kind: src.kind || tripId, info: src.info || {} }, 0);
    trip.items = {};
    TRAVEL_COLLS_.forEach(function (c) {
      const list = (src.items && Array.isArray(src.items[c])) ? src.items[c].slice(0, 1000) : [];
      trip.items[c] = list.map(function (x) { return cleanTravelValue_(x, 1); })
        .filter(function (x) { return x && /^[\w-]{1,60}$/.test(String(x.id || '')); });
    });
    trip.seededAt = new Date().toISOString();
    trip.seededBy = user.email;
    doc.trips[tripId] = trip;
  });
}

// p: { trip, ops: [{ coll, item } | { coll, id, del: true }] } — 여러 건을 잠금 한 번 · 파일 쓰기 한 번에 (시트 자료 적용 · 해제)
function travelBulk_(p, user) {
  const tripId = travelTripId_(p.trip);
  const ops = Array.isArray(p.ops) ? p.ops.slice(0, 300) : [];
  return withTravel_(function (doc) {
    const trip = ensureTrip_(doc, tripId);
    const now = new Date().toISOString();
    ops.forEach(function (o) {
      if (!o || TRAVEL_COLLS_.indexOf(o.coll) < 0) return;
      const list = Array.isArray(trip.items[o.coll]) ? trip.items[o.coll] : (trip.items[o.coll] = []);
      if (o.del) { trip.items[o.coll] = list.filter(function (x) { return x && x.id !== o.id; }); return; }
      const item = cleanTravelValue_(o.item || {}, 0) || {};
      if (!/^[\w-]{1,60}$/.test(String(item.id || ''))) return;
      const i = list.findIndex(function (x) { return x && x.id === item.id; });
      item.updatedAt = now; item.updatedBy = user.email;
      if (i >= 0) { item.createdBy = list[i].createdBy || user.email; list[i] = item; }
      else if (list.length < 1000) { item.createdBy = user.email; list.push(item); }
    });
  });
}


/* ---------------------------------------------------------
 * 카페탐방 — 드라이브 「Record JJ/cafes.json」 에 따로 저장 (cafeVersion 1)
 *   { version: 1, items: { cafes: [], visits: [], reviews: [] } }
 *   - 바뀐 항목만 저장 · 삭제 (잠금 안에서) → 두 사람이 동시에 써도 서로의 기록을 덮어쓰지 않음
 *   - reviews 는 방문 · 사람마다 한 건 (id = 방문id--p0/p1)
 *   - 카페를 지우면 그 방문 · 평가까지, 방문을 지우면 그 평가까지. 더 이상 쓰지 않는 사진은 휴지통으로
 * --------------------------------------------------------- */
var CAFE_COLLS_ = ['cafes', 'visits', 'reviews'];

function getCafeFile_() {
  const id = props_().getProperty('CAFES_ID');
  if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const root = getRoot_();
  const it = root.getFilesByName('cafes.json');
  const file = it.hasNext() ? it.next()
    : root.createFile('cafes.json', JSON.stringify({ version: 1, items: {} }), 'application/json');
  props_().setProperty('CAFES_ID', file.getId());
  return file;
}

function readCafes_() {
  let doc;
  try {
    doc = JSON.parse(getCafeFile_().getBlob().getDataAsString('UTF-8') || '{}');
  } catch (e) {
    throw codeError_('server_error', 'cafes.json 파일을 읽을 수 없어요. 드라이브에서 파일 내용을 확인해 주세요.');
  }
  if (!doc.items || typeof doc.items !== 'object') doc.items = {};
  CAFE_COLLS_.forEach(function (c) { if (!Array.isArray(doc.items[c])) doc.items[c] = []; });
  return doc;
}

// 카페 대표 사진 · 방문 사진/영상의 파일 id
function cafeFileIds_(doc) {
  const ids = new Set();
  const add = function (f) { if (f && typeof f === 'object') { if (f.id) ids.add(String(f.id)); if (f.thumb) ids.add(String(f.thumb)); } };
  doc.items.cafes.forEach(function (c) { add(c.image); });
  doc.items.visits.forEach(function (v) { (Array.isArray(v.media) ? v.media : []).forEach(add); });
  return ids;
}

// p: { ops: [{ coll, item } | { coll, id, del: true }] }
function cafeBulk_(p, user) {
  const ops = Array.isArray(p.ops) ? p.ops.slice(0, 50) : [];
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readCafes_();
    const before = cafeFileIds_(doc);
    const now = new Date().toISOString();
    ops.forEach(function (o) {
      if (!o || CAFE_COLLS_.indexOf(o.coll) < 0) throw codeError_('bad_request', '알 수 없는 항목 종류입니다.');
      const list = doc.items[o.coll];
      if (o.del) {
        doc.items[o.coll] = list.filter(function (x) { return x.id !== o.id; });
        if (o.coll === 'cafes') doc.items.visits = doc.items.visits.filter(function (v) { return v.cafeId !== o.id; });
        if (o.coll !== 'reviews') {
          const live = new Set(doc.items.visits.map(function (v) { return v.id; }));
          doc.items.reviews = doc.items.reviews.filter(function (r) { return live.has(r.visitId); });
        }
        return;
      }
      const item = cleanTravelValue_(o.item || {}, 0) || {};
      if (!/^[\w-]{1,60}$/.test(String(item.id || ''))) throw codeError_('bad_request', '항목 정보를 확인해 주세요.');
      if (o.coll === 'cafes' && !String(item.name || '').trim()) throw codeError_('bad_request', '카페명을 입력해 주세요.');
      if (o.coll === 'visits' && !/^\d{4}-\d{2}-\d{2}$/.test(String(item.date || ''))) throw codeError_('bad_request', '방문일을 확인해 주세요.');
      if (o.coll === 'reviews' && ((item.person !== 0 && item.person !== 1) || item.id !== item.visitId + '--p' + item.person)) throw codeError_('bad_request', '평가 정보를 확인해 주세요.');
      const i = list.findIndex(function (x) { return x.id === item.id; });
      item.updatedAt = now; item.updatedBy = user.email;
      if (i >= 0) { item.createdBy = list[i].createdBy || user.email; list[i] = Object.assign({}, list[i], item); }
      else {
        if (list.length >= 3000) throw codeError_('bad_request', '항목이 너무 많아요.');
        item.createdBy = user.email; list.push(item);
      }
    });
    doc.version = 1;
    doc.updatedAt = now;
    const text = JSON.stringify(doc);
    if (text.length > 4000000) throw codeError_('bad_request', '카페 자료가 너무 커요.');
    getCafeFile_().setContent(text);
    // 더 이상 쓰지 않는 사진 정리 (추억 · 마지 · 표지에서 쓰는 파일은 남김, 30일 안에 복구 가능)
    const after = cafeFileIds_(doc);
    const gone = Array.from(before).filter(function (id) { return !after.has(id); });
    if (gone.length) {
      const main = getDataFile_().getBlob().getDataAsString('UTF-8');
      trashFiles_(gone.filter(function (id) { return main.indexOf(id) < 0; }));
    }
    return doc;
  } finally {
    lock.releaseLock();
  }
}


/* ---------------------------------------------------------
 * 조안코안(뜨개 작품) — 드라이브 「Record JJ/knit.json」 에 따로 저장 (knitVersion 1)
 *   { version: 1, items: { works: [], cats: [] } }
 *   - 바뀐 항목만 저장 · 삭제 (잠금 안에서) → 두 사람이 동시에 써도 서로의 기록을 덮어쓰지 않음
 *   - cats 는 기본 분류(사이트 knit.js)에서 바꾼 것만. 지운 분류는 removed 로 남기고, 연결된 작품은 to 분류로 옮김
 *   - 더 이상 쓰지 않는 작품 사진은 휴지통으로
 * --------------------------------------------------------- */
var KNIT_COLLS_ = ['works', 'cats'];

function getKnitFile_() {
  const id = props_().getProperty('KNIT_ID');
  if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const root = getRoot_();
  const it = root.getFilesByName('knit.json');
  const file = it.hasNext() ? it.next()
    : root.createFile('knit.json', JSON.stringify({ version: 1, items: {} }), 'application/json');
  props_().setProperty('KNIT_ID', file.getId());
  return file;
}

function readKnit_() {
  let doc;
  try {
    doc = JSON.parse(getKnitFile_().getBlob().getDataAsString('UTF-8') || '{}');
  } catch (e) {
    throw codeError_('server_error', 'knit.json 파일을 읽을 수 없어요. 드라이브에서 파일 내용을 확인해 주세요.');
  }
  if (!doc.items || typeof doc.items !== 'object') doc.items = {};
  KNIT_COLLS_.forEach(function (c) { if (!Array.isArray(doc.items[c])) doc.items[c] = []; });
  return doc;
}

function knitFileIds_(doc) {
  const ids = new Set();
  doc.items.works.forEach(function (w) {
    (Array.isArray(w.photos) ? w.photos : []).forEach(function (f) { if (f && f.id) ids.add(String(f.id)); if (f && f.thumb) ids.add(String(f.thumb)); });
  });
  return ids;
}

// p: { ops: [{ coll, item, edit? } | { coll: 'works', id, del: true } | { coll: 'cats', id, del: true, to }] }
function knitBulk_(p, user) {
  const ops = Array.isArray(p.ops) ? p.ops : [];
  if (ops.length > 50) throw codeError_('bad_request', '한 번에 저장할 수 있는 양을 넘었어요.');
  const idOk = function (v) { return /^[\w-]{1,60}$/.test(String(v || '')); };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const doc = readKnit_();
    const before = knitFileIds_(doc);
    const now = new Date().toISOString();
    ops.forEach(function (o) {
      if (!o || KNIT_COLLS_.indexOf(o.coll) < 0) throw codeError_('bad_request', '알 수 없는 항목 종류입니다.');
      const list = doc.items[o.coll];
      if (o.del && o.coll === 'works') { doc.items.works = list.filter(function (x) { return x.id !== o.id; }); return; }
      const item = o.del ? { id: String(o.id || ''), removed: true } : (cleanTravelValue_(o.item || {}, 0) || {});
      if (!idOk(item.id)) throw codeError_('bad_request', '항목 정보를 확인해 주세요.');
      if (o.del) {
        if (o.to && (!idOk(o.to) || o.to === o.id)) throw codeError_('bad_request', '옮길 분류를 확인해 주세요.');
        doc.items.works.forEach(function (w) { if (w.catId === o.id) { w.catId = o.to || ''; w.updatedAt = now; w.updatedBy = user.email; } });
      } else if (!String(item.name || '').trim()) throw codeError_('bad_request', o.coll === 'works' ? '작품명을 입력해 주세요.' : '분류 이름을 입력해 주세요.');
      if (o.coll === 'works') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(item.date || ''))) throw codeError_('bad_request', '완성일을 확인해 주세요.');
        if (!Array.isArray(item.photos) || !item.photos.length) throw codeError_('bad_request', '작품 사진을 등록해 주세요.');
      }
      const i = list.findIndex(function (x) { return x.id === item.id; });
      item.updatedAt = now; item.updatedBy = user.email;
      if (i >= 0) { item.createdBy = list[i].createdBy || user.email; list[i] = Object.assign({}, list[i], item); }
      else if (!o.edit) { // edit: 그사이 지워진 작품은 되살리지 않음
        if (list.length >= 3000) throw codeError_('bad_request', '항목이 너무 많아요.');
        item.createdBy = user.email; list.push(item);
      }
    });
    doc.version = 1;
    doc.updatedAt = now;
    const text = JSON.stringify(doc);
    if (text.length > 4000000) throw codeError_('bad_request', '작품 자료가 너무 커요.');
    getKnitFile_().setContent(text);
    // 더 이상 쓰지 않는 사진 정리 (추억 · 마지 · 표지에서 쓰는 파일은 남김, 30일 안에 복구 가능)
    const after = knitFileIds_(doc);
    const gone = Array.from(before).filter(function (id) { return !after.has(id); });
    if (gone.length) {
      const main = getDataFile_().getBlob().getDataAsString('UTF-8');
      trashFiles_(gone.filter(function (id) { return main.indexOf(id) < 0; }));
    }
    return doc;
  } finally {
    lock.releaseLock();
  }
}
