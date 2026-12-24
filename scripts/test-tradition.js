// 가족 전통 시험 — Code.gs 를 가짜 드라이브에서 그대로 돌림 (저장 · 권한 · 중복 · 사진 정리) + 내려받기 조각
const fs = require("fs"), vm = require("vm"), crypto = require("crypto"), assert = require("assert"), path = require("path");
const root = path.join(__dirname, "..");
function server() {
  const props = {}, files = new Map(), folders = {};
  let n = 0;
  const iter = (xs) => { let i = 0; return { hasNext: () => i < xs.length, next: () => xs[i++] }; };
  function folder(name) {
    const id = "fold_" + name;
    return folders[id] || (folders[id] = {
      getId: () => id, isTrashed: () => false,
      createFile(a, text) {
        const f = { id: "file_" + ++n, name: a.name || a, type: a.type || "application/json", body: a.bytes ? Buffer.from(a.bytes) : Buffer.from(text), trashed: false, at: new Date() };
        const api = { getId: () => f.id, getName: () => f.name, getDateCreated: () => f.at, isTrashed: () => f.trashed, setTrashed(v) { f.trashed = v; }, getSize: () => f.body.length, getParents: () => iter([folders[id]]), setContent(t) { f.body = Buffer.from(t); }, getBlob: () => ({ getContentType: () => f.type, getBytes: () => f.body, getDataAsString: () => f.body.toString("utf8") }) };
        files.set(f.id, { ...f, api, raw: f });
        return api;
      },
      getFilesByName: (nm) => iter([...files.values()].filter((x) => x.raw.name === nm && !x.raw.trashed).map((x) => x.api)),
      searchFiles: () => iter([...files.values()].filter((x) => x.raw.name.startsWith("family-portrait-part-") && !x.raw.trashed).map((x) => x.api)),
      getFoldersByName: (nm) => iter([]), createFolder: (nm) => folder(nm),
    });
  }
  const ctx = vm.createContext({
    console,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: (k) => { delete props[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
    DriveApp: { getFileById: (id) => { if (!files.has(id)) throw new Error("없음"); return files.get(id).api; }, getFolderById: (id) => folders[id], getRootFolder: () => folder("root"), getStorageUsed: () => 1e9, getStorageLimit: () => 15e9 },
    Utilities: { getUuid: () => crypto.randomUUID(), base64Decode: (t) => Buffer.from(t, "base64"), base64Encode: (b) => Buffer.from(b).toString("base64"), newBlob: (bytes, type, name) => ({ bytes, type, name }), formatDate: () => "20261224-120000", DigestAlgorithm: { SHA_256: 1 }, computeDigest: (_, t) => crypto.createHash("sha256").update(t).digest(), base64EncodeWebSafe: (b) => Buffer.from(b).toString("base64url") },
  });
  vm.runInContext(fs.readFileSync(path.join(root, "apps-script/Code.gs"), "utf8"), ctx);
  ctx.json_ = (o) => JSON.parse(JSON.stringify(o));
  const real = ctx.verifyToken_;
  ctx.verifyToken_ = (t) => {
    const e = { login: "me@example.com", login2: "joan@example.com" }[t] || (String(t || "").includes(".") && JSON.parse(Buffer.from(t.split(".")[1], "base64url")).email);
    if (!e) return real(t);
    if (!["me@example.com", "joan@example.com"].includes(e)) throw Object.assign(new Error("접근할 수 없어요."), { code: "forbidden" });
    return { email: e, name: e.split("@")[0] };
  };
  return { files, props, post: (body) => ctx.doPost({ postData: { contents: JSON.stringify(body) } }) };
}
module.exports = { server };

if (require.main === module) {
  const S = server(), call = (action, payload, token = "login") => S.post({ action, token, payload });
  const live = () => [...S.files.values()].filter((f) => !f.raw.trashed && /^family-portrait/.test(f.raw.name)).length;
  const hash = (c) => c.repeat(64), b = (t) => Buffer.from(t).toString("base64");
  const up = (id, h, extra = {}, token) => call("traditionUpload", { id, pid: "fp-2026", hash: hash(h), name: "a.jpg", type: "image/jpeg", w: 4000, h: 3000, order: 1, data: b("orig" + h), view: b("view" + h), thumb: b("s" + h), taken: "2026-12-26", ...extra }, token);

  // 권한: 로그인하지 않았거나 허용되지 않은 사람은 읽기 · 쓰기 · 사진 모두 거절
  const outsider = `x.${Buffer.from(JSON.stringify({ email: "other@example.com" })).toString("base64url")}.x`;
  for (const a of ["traditionGet", "traditionBulk", "traditionUpload", "photos"]) { assert.equal(call(a, {}, "").code, "auth"); assert.equal(call(a, {}, outsider).code, "forbidden"); }

  // 올리기: 세 파일, 그해 기록이 저절로 생김. 다시 보내기 · 같은 사진은 한 번만
  let r = up("ft-a", "a");
  assert(r.ok && !r.dup); assert.equal(live(), 3);
  assert.deepEqual(r.tradition.items.portraits.map((x) => x.id), ["fp-2026"]);
  assert.equal(up("ft-a", "a").dup, false); assert.equal(up("ft-a2", "a").dup, true); assert.equal(live(), 3);
  assert(up("ft-b", "b", { type: "image/heic" }, "login2").ok); assert.equal(live(), 6);
  const a = r.photo;
  assert.equal(Buffer.from(call("photos", { ids: [a.orig] }).photos[a.orig].split(",")[1], "base64").toString(), "origa", "원본 그대로");

  // 잘못된 값
  assert.equal(up("ft-c", "c", { pid: "fp-1999" }).code, "bad_request"); assert.equal(up("ft-c", "c", { type: "text/html" }).code, "bad_file"); assert.equal(up("ft-c", "c", { type: "constructor" }).code, "bad_file"); assert.equal(up("x", "c").code, "bad_request");
  assert.equal(live(), 6);

  // 대표 · 기준 · 순서를 바꿔도 파일은 그대로, 파일 id 는 바꿀 수 없음
  r = call("traditionBulk", { ops: [{ coll: "portraits", item: { id: "fp-2026", cover: "ft-b", story: " 첫해 ", people: ["준호", "", "조안"], takenAt: "엉뚱" } }, { coll: "traditions", item: { id: "portrait", base: "ft-a" } }, { coll: "photos", item: { id: "ft-a", order: 9, orig: "남의파일" } }, { coll: "photos", item: { id: "ft-없음", orig: "x" } }] });
  const it = r.tradition.items;
  assert.equal(it.portraits[0].story, "첫해"); assert.deepEqual(it.portraits[0].people, ["준호", "조안"]); assert.equal(it.portraits[0].takenAt, "");
  assert.equal(it.photos.length, 2); assert.equal(it.photos.find((p) => p.id === "ft-a").orig, a.orig); assert.equal(it.photos.find((p) => p.id === "ft-a").order, 9);
  assert.equal(live(), 6);

  // 다른 기기에서도 같은 자료
  assert.equal(call("traditionGet", {}, "login2").tradition.items.portraits[0].cover, "ft-b");
  // 사진 하나 지우기 → 그 파일 셋만 휴지통, 지운 해는 되살아나지 않음
  call("traditionBulk", { ops: [{ coll: "photos", id: "ft-a", del: true }] }); assert.equal(live(), 3);
  r = call("traditionBulk", { ops: [{ coll: "portraits", id: "fp-2026", del: true }, { coll: "portraits", item: { id: "fp-2026", story: "늦게 온 글" }, edit: true }] });
  assert.equal(r.tradition.items.portraits.length + r.tradition.items.photos.length, 0); assert.equal(live(), 0);

  // 큰 원본: 조각으로 올리고 이어 받음. 다시 보내면 있는 조각을 쓰고, 남의 파일 · 빠진 조각 · 틀린 크기는 거절
  const H = hash("d"), part = (no, t, token) => call("traditionPart", { hash: H, no, of: 2, size: t.length, data: b(t) }, token);
  assert.equal(part(1, "AAAA", "").code, "auth"); assert.equal(part(1, "AAAA", outsider).code, "forbidden"); assert.equal(call("traditionPart", { hash: H, no: 3, of: 2, size: 1, data: b("x") }).code, "bad_request");
  const p1 = part(1, "AAAA").id, p2 = part(2, "BB").id;
  assert.equal(part(1, "AAAA").id, p1); assert.equal(live(), 2);
  const big = (ids, size, id = "ft-d") => up(id, "d", { data: undefined, parts: ids, size });
  assert.equal(big([p2, p1], 6).code, "bad_request"); assert.equal(big([p1, a.orig], 6).code, "bad_request"); assert.equal(big([p1, p2], 7).code, "bad_file"); assert.equal(live(), 2);
  r = big([p1, p2], 6);
  assert.deepEqual([r.ok, r.photo.parts, r.photo.size], [true, [p1, p2], 6]); assert.equal(live(), 4);
  assert(big([p1, p2], 6).ok); assert.equal(live(), 4);
  assert.equal(big([part(1, "AAAA").id, part(2, "BB").id], 6, "ft-d2").dup, true); assert.equal(live(), 4, "겹친 사진의 조각은 정리");
  call("traditionBulk", { ops: [{ coll: "photos", id: "ft-d", del: true }] }); assert.equal(live(), 0);
  S.files.get(part(2, "BB").id).raw.at = new Date(Date.now() - 3 * 86400000); part(1, "AAAA"); assert.equal(live(), 1, "버려진 조각은 이틀 뒤 정리");

  // 내려받는 사본: 위치만 비우고 크기 · 날짜 · 나머지 바이트는 그대로
  const ctx = vm.createContext({ window: { addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, document: {}, TextEncoder, Blob, DataView, Uint8Array, Uint32Array, ArrayBuffer });
  ctx.window.JJ = ctx.JJ = {};
  vm.runInContext(fs.readFileSync(path.join(root, "assets/js/tradition.js"), "utf8"), ctx);
  const T = ctx.JJ.tradition;
  for (const le of [true, false]) {
    const t = Buffer.alloc(120), w16 = (v, p) => (le ? t.writeUInt16LE(v, p) : t.writeUInt16BE(v, p)), w32 = (v, p) => (le ? t.writeUInt32LE(v, p) : t.writeUInt32BE(v, p));
    t.write(le ? "II" : "MM", 0, "latin1"); w16(42, 2); w32(8, 4); w16(2, 8);
    w16(0x0132, 10); w16(2, 12); w32(20, 14); w32(80, 18);            // 날짜
    w16(0x8825, 22); w16(4, 24); w32(1, 26); w32(40, 30);             // GPS 묶음
    w16(1, 40); w16(2, 42); w16(5, 44); w32(3, 46); w32(100, 50); t.write("2026:12:26 14:00:00\0", 80, "latin1"); t.fill(7, 100, 120);
    const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 0]), Buffer.from("Exif\0\0"), t.subarray(0, 120), Buffer.from('<x exif:GPSLatitude="37,30.5N"/><exif:GPSLongitude>127,1E</exif:GPSLongitude>PIXELS')]);
    const out = Buffer.from(T._hidePlace(new Uint8Array(jpg)));
    assert.equal(out.length, jpg.length); assert(out.includes("2026:12:26 14:00:00")); assert(out.includes("PIXELS")); assert(!out.includes("37,30.5N") && !out.includes("127,1E"));
    assert(out.subarray(12 + 100, 12 + 104).every((x) => x === 0)); assert.equal(out.subarray(12 + 40, 12 + 54).reduce((s, x) => s + x, 0), 0);
  }
  T._zip([["기록.txt", new TextEncoder().encode("안녕")], ["b.bin", new Uint8Array(1000).fill(5)]]).arrayBuffer().then((z) => {
    const f = path.join(require("os").tmpdir(), "tradition-test.zip");
    fs.writeFileSync(f, Buffer.from(z));
    const out = require("child_process").execFileSync("python3", ["-I", "-c", "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print('|'.join(z.namelist())); print(z.read('기록.txt').decode())", f], { encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" } });
    assert.equal(out.trim(), "기록.txt|b.bin\n안녕");
    console.log("가족 전통 시험 통과");
  }).catch((e) => { console.error(e); process.exit(1); });
}
