/**
 * CREW MARBLE ASSET STUDIO — 개발자 전용 그림 관리(게임 화면에는 들어가는 길이 없음)
 * 목록 · 프롬프트 원본은 data/studio.json (저장소에서 고침). 이 화면에서 바꾼 상태 · 메모 · 넣은 파일은 이 기기에만(localStorage · IndexedDB)
 * 모두에게 보이게 하려면: 「게임용 파일 받기」로 받은 파일을 path 자리에 넣고 assets.js 의 READY 에 id 를 적음
 * 문은 화면에서만 잠금(Memoire 로그인 표가 있는지) — 비밀 자료를 두지 말 것. 외부 생성 API 는 쓰지 않음
 */
(function () {
  const A = CM.assets, app = document.getElementById("app"), $ = (q, r = app) => r.querySelector(q), esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const ST = ["제작 대기", "프롬프트 준비", "제작 중", "검토 필요", "수정 필요", "제작 완료", "게임 적용 완료"], DONE = "게임 적용 완료";
  const KIND = {
    miniature: { name: "게임판 미니어처", size: [640, 640], ratio: 1, max: 400e3, type: /webp|png/, alpha: true, guide: "Image · 1:1 · 2K · 배경 Transparent · PNG. 받은 그림은 640 × 640 투명 WebP 로 바꿔 넣어요." },
    card: { name: "소유권 카드", size: [800, 1200], ratio: 2 / 3, max: 600e3, type: /webp|png|jpeg/, guide: "Image · 2:3 · 2K · 배경 있음 · PNG. 글자는 게임이 얹으니 그림에는 글자를 넣지 않아요. 800 × 1200 WebP." },
    cinematic: { name: "시네마틱", size: [1920, 1080], ratio: 16 / 9, max: 4e6, type: /mp4/, video: true, guide: "Video · 16:9 · 1080p · 4~6초 · 소리 없음. MP4 4MB 이하." },
    play: { name: "캐릭터 · 건물 · 효과", size: [640, 640], ratio: 1, max: 400e3, type: /webp|png/, alpha: true, guide: "Image · 1:1 · 2K · 배경 Transparent · PNG." },
  };
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  let list = [], my = read("cm.studio", {}), files = {}, pick = null, f = { kind: "", st: "", q: "" };
  const keep = () => localStorage.setItem("cm.studio", JSON.stringify(my));
  const ready = (a) => A.READY.has(a.id), st = (a) => (ready(a) ? DONE : (my[a.id] && my[a.id].st) || a.status), set = (a, o) => { my[a.id] = Object.assign({}, my[a.id], o); keep(); };
  const mb = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + "MB" : Math.round(n / 1e3) + "KB");
  function allowed() { // Memoire 에 로그인한 기기 또는 개발용 로컬 주소
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return true;
    try { const t = localStorage.getItem("jj.idToken"); return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp > 0; } catch (e) { return false; }
  }
  async function put(row) { const d = await A.db(); return new Promise((ok, no) => { const t = d.transaction("files", "readwrite"); row.blob ? t.objectStore("files").put(row) : t.objectStore("files").delete(row.id); t.oncomplete = ok; t.onerror = () => no(t.error); }); }
  async function load() { Object.values(files).forEach((x) => URL.revokeObjectURL(x.url)); files = {}; (await A.files()).forEach((x) => { files[x.id] = Object.assign({ url: URL.createObjectURL(x.blob) }, x); }); }

  // 파일 검사: 형식 · 크기 · 비율 · 용량 · 투명 배경
  async function check(a, blob) {
    const K = KIND[a.kind], out = [], add = (ok, t) => out.push({ ok, t }); add(K.type.test(blob.type), `형식 ${blob.type.split("/")[1] || "알 수 없음"}`); if (K.video) add(blob.size <= K.max, `용량 ${mb(blob.size)} (기준 ${mb(K.max)} 이하)`);
    const url = URL.createObjectURL(blob);
    try {
      if (K.video) { const v = document.createElement("video"); v.preload = "metadata"; v.src = url; await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = no; }); add(Math.abs(v.videoWidth / v.videoHeight - K.ratio) < .02, `${v.videoWidth} × ${v.videoHeight}`); add(v.duration >= 3.5 && v.duration <= 6.5, `${v.duration.toFixed(1)}초 (기준 4~6초)`); }
      else { const im = await createImageBitmap(blob); add(Math.abs(im.width / im.height - K.ratio) < .02, `비율 ${im.width} × ${im.height}`); add(im.width >= K.size[0], `해상도 (기준 ${K.size.join(" × ")} 이상)`); if (K.alpha) { const c = document.createElement("canvas"); c.width = c.height = 32; const q = c.getContext("2d"); q.drawImage(im, 0, 0, 32, 32); const p = [0, 31, 992, 1023].map((i) => q.getImageData(i % 32, i >> 5, 1, 1).data[3]); add(p.every((x) => x < 20), "투명 배경"); } }
    } catch (e) { add(false, "파일을 열 수 없어요"); }
    URL.revokeObjectURL(url); return out;
  }
  // 게임용으로 맞추기. 미니어처: 여백을 잘라 받침 가운데가 가로 50% · 세로 82%(도시는 받침 너비 448 · 가운데 (320, 440)) 에 오게(받침은 45도 · 35도로 본 정사각형이라 폭으로 가운데를 구함)
  async function fit(a, blob) {
    const K = KIND[a.kind]; if (K.video) return blob; const im = await createImageBitmap(blob), [W, H] = K.size, c = document.createElement("canvas"); c.width = W; c.height = H; const q = c.getContext("2d"); q.imageSmoothingQuality = "high";
    if (K.alpha) {
      const t = document.createElement("canvas"), n = 512; t.width = t.height = n; const z = t.getContext("2d", { willReadFrequently: true }); z.drawImage(im, 0, 0, n, n); const d = z.getImageData(0, 0, n, n).data; let x0 = n, x1 = 0, y0 = n, y1 = 0;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const sx = im.width / n, sy = im.height / n, bw = (x1 - x0 + 1) * sx, cx = (x0 + x1 + 1) / 2 * sx, foot = (y1 + 1) * sy - bw * .287, up = foot - y0 * sy, dn = (y1 + 1) * sy - foot, city = a.id.startsWith("cities/"), s = city ? 448 / bw : Math.min(W * .88 / bw, H * .78 / up, H * .15 / dn); q.drawImage(im, W / 2 - cx * s, H * (city ? .6875 : .82) - foot * s, im.width * s, im.height * s);
    } else { const s = Math.max(W / im.width, H / im.height); q.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); }
    return new Promise((ok) => c.toBlob(ok, "image/webp", .88));
  }

  const now = () => list.filter((a) => a.prompt && !["제작 완료", DONE].includes(st(a))).sort((a, b) => (st(a) === "수정 필요") - (st(b) === "수정 필요") || a.priority - b.priority).slice(0, 2); // 지금 만들 것은 늘 두 개까지
  const cur = (a) => { const x = files[a.id]; if (x) return x.url; if (a.kind === "miniature") return ready(a) ? a.path.replace("assets/marble/", "") : A.mini(a.id.split("/")[1]).src; return ready(a) ? a.path.replace("assets/marble/", "") : null; };
  function show(el) { // 큰 틀은 한 번만, 목록 · 상세는 따로 다시 그림
    const n = list.length, c = (s) => list.filter((a) => st(a) === s).length, ok = c("제작 완료") + c(DONE);
    if (!$("#rows")) app.innerHTML = `<header><h1>ASSET STUDIO</h1><div id="prog"></div><label class="sw"><input type="checkbox" id="apply" ${localStorage.getItem("cm.studio.apply") === "1" ? "checked" : ""}>넣은 파일을 내 게임 화면에 적용</label><button id="out">상태 복사</button><a href="./">게임 열기</a></header><section id="now"></section><div class="cols"><aside><div class="flt"><select id="fk"><option value="">모든 종류</option>${Object.entries(KIND).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join("")}</select><select id="fs"><option value="">모든 상태</option>${ST.map((s) => `<option>${s}</option>`).join("")}</select><input id="fq" type="search" placeholder="이름 찾기"></div><div id="rows"></div></aside><article id="one"></article></div>`;
    $("#prog").innerHTML = `<i style="--p:${ok / n}"></i><b>${ok} / ${n}</b><span>검토 필요 ${c("검토 필요")} · 수정 필요 ${c("수정 필요")} · 게임 적용 ${c(DONE)}</span>`;
    $("#now").innerHTML = `<b>지금 만들 그림</b>${now().map((a) => `<button data-id="${a.id}" class="${pick === a.id ? "is-on" : ""}">${esc(a.name)} <small>${KIND[a.kind].name}</small></button><button class="cp" data-copy="${a.id}">프롬프트 복사</button>`).join("") || "<span>준비된 프롬프트가 없어요</span>"}`;
    const rows = list.filter((a) => (!f.kind || a.kind === f.kind) && (!f.st || st(a) === f.st) && (!f.q || (a.name + a.subject + a.id).includes(f.q)));
    $("#rows").innerHTML = rows.map((a) => `<button data-id="${a.id}" class="row ${pick === a.id ? "is-on" : ""}"><em>${a.priority}순위</em><span><b>${esc(a.name)}</b><small>${KIND[a.kind].name} · ${esc(a.subject)}</small></span><i data-s="${ST.indexOf(st(a))}">${st(a)}</i></button>`).join("") || "<p>찾는 그림이 없어요.</p>"; if (el !== false) one();
  }
  function one() {
    const a = list.find((x) => x.id === pick), box = $("#one"); if (!a) { box.innerHTML = ""; return; } const K = KIND[a.kind], x = files[a.id], src = cur(a), s = a.settings, m = my[a.id] || {};
    box.innerHTML = `<div class="pv ${K.alpha ? "is-a" : ""}">${src ? (K.video ? `<video src="${src}" controls loop muted playsinline></video>` : `<img src="${src}" alt="">`) : "<p>아직 그림이 없어요</p>"}<small>${x ? "이 기기에 넣은 파일" : ready(a) ? "게임에 들어간 최종 그림" : src ? "지금은 임시 그림" : ""}</small></div>
      <div class="dt"><h2>${esc(a.name)}</h2><p>${K.name} · ${esc(a.subject)}</p><div class="ss">${ST.slice(0, 6).map((t) => `<button data-st="${t}" aria-pressed="${st(a) === t}" ${ready(a) ? "disabled" : ""}>${t}</button>`).join("")}</div>
      <h3>파일</h3><p class="path">${esc(a.path)}</p><div class="fl"><label class="bt">${x ? "다른 파일로 바꾸기" : "파일 넣기"}<input type="file" id="file" accept="${K.video ? "video/mp4" : "image/png,image/webp,image/jpeg"}" hidden></label>${x ? `<button id="get">게임용 파일 받기</button><button id="del">빼기</button>` : ""}</div>${x ? `<ul>${x.checks.map((c) => `<li class="${c.ok ? "ok" : "no"}">${esc(c.t)}</li>`).join("")}</ul>` : ""}
      <h3>Higgsfield 설정</h3><p>${s ? esc([s.tool, s.model, s.aspect, s.resolution, "배경 " + s.background, s.format].filter(Boolean).join(" · ")) : K.guide}</p>${a.reference ? `<p>참고 이미지: ${/^https:/.test(a.reference) ? `<a href="${esc(a.reference)}" target="_blank" rel="noopener">열기</a>` : esc(a.reference)}</p>` : ""}
      <h3>영문 프롬프트 ${a.prompt ? `<button data-copy="${a.id}">복사</button>` : ""}</h3>${a.prompt ? `<pre>${esc(a.prompt)}</pre>` : "<p>차례가 되면 준비돼요.</p>"}
      <h3>수정 요청 · 메모</h3><textarea id="note" rows="3" placeholder="다시 만들 때 고칠 점">${esc(m.note)}</textarea></div>`;
    $("#note").onchange = (e) => set(a, { note: e.target.value });
    $("#file").onchange = async (e) => { const raw = e.target.files[0]; if (!raw) return; try { const checks = await check(a, raw), blob = await fit(a, raw); await put({ id: a.id, blob, name: raw.name, at: Date.now(), checks: checks.concat(K.video ? [] : [{ ok: blob.size <= K.max, t: `게임용 ${K.size.join(" × ")} · ${mb(blob.size)}` }]) }); set(a, { st: "검토 필요" }); await load(); say("파일을 넣었어요."); show(); } catch (x) { say("이 파일은 열 수 없어요."); } };
    if (x) { $("#del").onclick = async () => { await put({ id: a.id }); await load(); show(); }; $("#get").onclick = () => { const l = document.createElement("a"); l.href = x.url; l.download = a.id.replace(/\//g, "-") + "." + (x.blob.type.split("/")[1] || "webp"); l.click(); }; }
  }
  let tm; function say(t) { let e = document.getElementById("say"); if (!e) { e = document.createElement("div"); e.id = "say"; e.setAttribute("role", "status"); document.body.append(e); } e.textContent = t; e.className = "is-on"; clearTimeout(tm); tm = setTimeout(() => { e.className = ""; }, 2200); }
  const copy = (t, m) => navigator.clipboard.writeText(t).then(() => say(m), () => say("복사하지 못했어요."));
  app.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const a = list.find((x) => x.id === pick);
    if (b.dataset.copy) { const t = list.find((x) => x.id === b.dataset.copy); copy(t.prompt, `${t.name} 프롬프트를 복사했어요.`); if (st(t) === "프롬프트 준비") { set(t, { st: "제작 중" }); show(); } return; }
    if (b.dataset.id) { pick = b.dataset.id; return show(); } if (b.dataset.st) { set(a, { st: b.dataset.st }); return show(); }
    if (b.id === "out") copy(JSON.stringify(Object.fromEntries(list.filter((x) => my[x.id]).map((x) => [x.id, { status: st(x), note: my[x.id].note || "" }])), null, 1), "바꾼 상태와 메모를 복사했어요.");
  });
  app.addEventListener("input", (e) => { const k = { fk: "kind", fs: "st", fq: "q" }[e.target.id]; if (k) { f[k] = e.target.value.trim(); show(false); } if (e.target.id === "apply") { localStorage.setItem("cm.studio.apply", e.target.checked ? "1" : "0"); say(e.target.checked ? "이 기기의 게임에서만 새 그림이 보여요." : "원래 그림으로 돌아가요."); } });
  (async () => {
    if (!allowed()) { app.innerHTML = `<div class="lock"><h1>개발자 전용 화면이에요</h1><p>Memoire에 로그인한 기기에서 열어 주세요.</p><a href="./">게임으로 가기</a></div>`; return; }
    list = (await (await fetch("data/studio.json", { cache: "no-cache" })).json()).assets; try { await load(); } catch (e) {} const n = now()[0] || list[0]; pick = n && n.id; show();
  })();
})();
