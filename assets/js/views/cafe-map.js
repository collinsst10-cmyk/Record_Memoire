/**
 * 카페탐방 › 카페 지도 (2026-11-30, PC 기준)
 * ---------------------------------------------------------
 * 전국의 카페 탐험 현황을 보는 단순화된 지도 — 시 · 도 경계(kr-map-data.js, 통계청 원본)만 그리고 도로 · 건물은 없음
 *   지역: 전국 / 시 · 도 하나 / 여러 시 · 도 동시 선택. 고른 지역이 화면에 들어오도록 보는 범위를 자동으로 맞춤, 나머지는 흐리게
 *   표식 3종 (모양 · 색을 모두 다르게): 가보고 싶은 카페 = 네이비 커피잔 · 유명 카페 = 골드 별 · 방문 완료 = 세이지 체크 스탬프
 *     한 카페에는 표식 하나 (방문 완료 > 가보고 싶은 카페 > 유명 카페). 가까이 몰린 곳은 숫자 묶음 → 누르면 확대
 *   표식을 누르면 오른쪽 패널에 정보 · 다음 행동(추가 · 방문 기록)
 * 표식 자리는 카페의 실제 좌표를 지도와 같은 식으로 투영 (좌표가 없는 카페는 패널 아래 목록으로)
 * 유명 카페: assets/data/cafes/famous-<시도>.json — 보는 지역의 파일만 읽음 (README 참고)
 * 네이버 지도 보기(2026-12-01): 같은 카페를 실제 네이버 지도(JJ.maps, Maps JavaScript API) 위에 표시 — 확대 · 이동, 표식을 누르면 오른쪽 패널 · 상세 기록으로
 *   표식 색은 사용자 지정: 가보고 싶은 카페 머스터드 옐로 · 방문한 카페 네이비 (cafes.css 의 .cf-pin). 지도를 못 불러와도 탐험 지도 · 목록은 그대로
 *   지도는 「네이버 지도」를 눌렀을 때만 불러옴 (지도 API 사용량을 쓰지 않게)
 */
window.JJ = window.JJ || {};
JJ.cafeParts = JJ.cafeParts || {};

JJ.cafeParts.map = (function () {
  const D = () => JJ.cafes, Q = () => JJ.cafeQuest, M = () => JJ.krMapData;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const SLUG = { 서울: "seoul", 부산: "busan", 대구: "daegu", 인천: "incheon", 광주: "gwangju", 대전: "daejeon", 울산: "ulsan", 세종: "sejong", 경기: "gyeonggi", 강원: "gangwon", 충북: "chungbuk", 충남: "chungnam", 전북: "jeonbuk", 전남: "jeonnam", 경북: "gyeongbuk", 경남: "gyeongnam", 제주: "jeju" };
  const FAMOUS_READY = ["서울", "경기", "제주", "경남"]; // 자료 파일이 있는 시 · 도
  const KINDS = [["wish", "가보고 싶은 카페"], ["famous", "유명 카페"], ["seen", "방문 완료"]];
  const st = { sel: [], show: { wish: true, famous: true, seen: true }, pick: "", zoom: null, mode: "kr" }; // mode: kr 탐험 지도 · naver 네이버 지도, // zoom: 묶음을 눌러 더 들어간 범위
  const famous = new Map(); // 시 · 도 → [유명 카페] (읽은 것만)

  const xy = (lat, lng) => [(lng - M().lng0) * M().cos * M().k, (M().lat0 - lat) * M().k];
  const inSel = (sido) => !st.sel.length || st.sel.includes(sido);

  /* ---------- 유명 카페 자료 ---------- */
  async function loadFamous(names) {
    const need = names.filter((n) => FAMOUS_READY.includes(n) && !famous.has(n));
    if (!need.length) return false;
    await Promise.all(need.map(async (n) => {
      try {
        const r = await fetch(`assets/data/cafes/famous-${SLUG[n]}.json`);
        const list = r.ok ? await r.json() : [];
        famous.set(n, (Array.isArray(list) ? list : []).filter((x) => x && x.id && x.name && isFinite(x.lat) && isFinite(x.lng)));
      } catch (e) { famous.set(n, []); }
    }));
    return true;
  }
  const famousList = () => [...famous.entries()].filter(([n]) => inSel(n)).flatMap(([, xs]) => xs);
  // 이미 내 카페로 있는 곳인지 (있으면 유명 카페 표식을 따로 두지 않음)
  const mine = (f) => D().match({ ...f, ext: f.id });

  /* ---------- 표식 목록 ---------- */
  function pins() {
    const out = [];
    D().cafes().forEach((c) => {
      const kind = D().isVisited(c) ? "seen" : c.wish ? "wish" : "";
      if (!kind || !st.show[kind] || c.lat == null || c.lng == null || !inSel(Q().sidoOf(c))) return;
      const [x, y] = xy(c.lat, c.lng);
      out.push({ id: c.id, kind, name: c.name, x, y, lat: c.lat, lng: c.lng });
    });
    if (st.show.famous) famousList().forEach((f) => { if (mine(f)) return; const [x, y] = xy(f.lat, f.lng); out.push({ id: f.id, kind: "famous", name: f.name, x, y, lat: f.lat, lng: f.lng }); });
    return out;
  }
  // 화면에서 22px 안에 모인 표식을 묶음
  function cluster(list, s) {
    const R = 22 * s, groups = [];
    list.forEach((p) => {
      const g = groups.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < R);
      if (!g) { groups.push({ x: p.x, y: p.y, items: [p] }); return; }
      g.items.push(p);
      g.x = g.items.reduce((a, b) => a + b.x, 0) / g.items.length;
      g.y = g.items.reduce((a, b) => a + b.y, 0) / g.items.length;
    });
    return groups;
  }

  /* ---------- 보는 범위 ---------- */
  function boxOf(names) {
    const rs = M().regions.filter((r) => !names.length || names.includes(r.name));
    const b = rs.reduce((a, r) => [Math.min(a[0], r.box[0]), Math.min(a[1], r.box[1]), Math.max(a[2], r.box[2]), Math.max(a[3], r.box[3])], [1e9, 1e9, -1e9, -1e9]);
    return pad(b);
  }
  function pad(b) {
    const w = Math.max(b[2] - b[0], 40), h = Math.max(b[3] - b[1], 40), m = Math.max(w, h) * 0.08 + 6;
    return [b[0] - m, b[1] - m, w + m * 2, h + m * 2];
  }
  const target = () => st.zoom || boxOf(st.sel);

  /* ---------- 그리기 ---------- */
  const SHAPE = {
    wish: '<circle r="11"/><path class="cq-pin__in" d="M-5.5-3.5h8v4.2a4 4 0 0 1-8 0zM2.5-2.2h1.6a1.9 1.9 0 0 1 0 3.8H2.5M-6 5.6h9"/>',
    famous: '<path d="M0-12.5l3.5 7.6 8.3 1-6.1 5.7 1.6 8.2L0 5.5l-7.3 4.1 1.6-8.2-6.1-5.7 8.3-1z"/>',
    seen: '<circle class="cq-pin__ring" r="13.5"/><circle r="10.5"/><path class="cq-pin__in" d="M-4.6.2l3.2 3.3 6-6.8"/>',
  };
  function html() {
    const m = M();
    return `<div class="cq-mapbar" role="group" aria-label="지역 선택"><button type="button" data-sido="" aria-pressed="${!st.sel.length}">전국</button>${Q().SIDO.map((s) => `<button type="button" data-sido="${s}" aria-pressed="${st.sel.includes(s)}">${s}</button>`).join("")}</div>
      <div class="cq-maprow" data-maprow>
        <div class="cq-mapbox" data-mapbox>
          <div class="cq-keysbar" role="group" aria-label="지도에 표시할 카페">${KINDS.map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="${st.show[k]}"><svg class="cq-pin cq-pin--${k}" viewBox="-15 -15 30 30" aria-hidden="true">${SHAPE[k]}</svg>${l}</button>`).join("")}</div>
          <div class="cf-seg cq-modes" role="group" aria-label="지도 종류"><button type="button" data-mode="kr" aria-pressed="${st.mode === "kr"}">탐험 지도</button><button type="button" data-mode="naver" aria-pressed="${st.mode === "naver"}">네이버 지도</button></div>
          <button class="cq-zoomout" type="button" data-zoomout hidden>전체 보기</button>
          <div class="cq-naver" data-naver hidden><div class="jj-map" data-naver-map></div></div>
          <svg class="cq-kr" data-kr viewBox="${target().join(" ")}" role="group" aria-label="대한민국 카페 지도">
            <g class="cq-kr__land">${m.regions.map((r) => `<path d="${r.d}" data-region="${r.name}"><title>${r.full}</title></path>`).join("")}</g>
            <g class="cq-kr__names" aria-hidden="true">${m.regions.map((r) => `<text data-name="${r.name}" style="transform:translate(${r.at[0]}px,${r.at[1]}px) scale(var(--s,1))">${r.name}</text>`).join("")}</g>
            <g data-pins></g>
          </svg>
          <div class="cq-tip" data-tip hidden></div>
          <p class="cq-credit">경계: 통계청 행정구역경계(2013)</p>
        </div>
        <aside class="cq-side" data-side aria-label="지역 현황"></aside>
      </div>`;
  }

  function mount(body, ctx) {
    const row = body.querySelector("[data-maprow]"), wrap = body.querySelector("[data-mapbox]"), svg = body.querySelector("[data-kr]");
    const pinsEl = svg.querySelector("[data-pins]"), side = body.querySelector("[data-side]"), tip = body.querySelector("[data-tip]"), bar = body.querySelector(".cq-mapbar");
    let alive = true, view = target(), goal = view, raf = 0, groups = []; // goal: 옮겨 가는 중의 도착 범위
    const scale = (v) => { const r = svg.getBoundingClientRect(); return r.width && r.height ? Math.max(v[2] / r.width, v[3] / r.height) : 1; };
    const setView = (v) => { view = v; svg.setAttribute("viewBox", v.map((n) => Math.round(n * 100) / 100).join(" ")); svg.style.setProperty("--s", scale(v)); };

    function moveTo(to) {
      cancelAnimationFrame(raf);
      const from = view, ms = JJ.motion ? JJ.motion.ms("move") : 0, t0 = performance.now();
      goal = to;
      drawPins();
      if (!ms) { setView(to); return; }
      const step = (now) => {
        const t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 3);
        setView(from.map((n, i) => n + (to[i] - n) * e));
        if (t < 1 && alive) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }

    function drawLand() {
      const s = Q().stats(D());
      svg.querySelectorAll("[data-region]").forEach((p) => {
        const r = s.regions.find((x) => x.name === p.dataset.region);
        p.classList.toggle("is-dim", !inSel(p.dataset.region));
        p.classList.toggle("is-on", st.sel.includes(p.dataset.region));
        p.classList.toggle("is-conquered", !!r && r.conquered); // 목표 카페를 모두 방문한 지역
        p.classList.toggle("has-goal", !!r && r.goal > 0);
      });
      svg.querySelectorAll("[data-name]").forEach((t) => t.classList.toggle("is-dim", !inSel(t.dataset.name)));
      bar.querySelectorAll("[data-sido]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sido ? st.sel.includes(b.dataset.sido) : !st.sel.length)));
      body.querySelector("[data-zoomout]").hidden = !st.zoom;
    }
    function drawPins() {
      groups = cluster(pins(), scale(goal)); // 묶음은 도착 범위의 축척으로
      pinsEl.innerHTML = groups.map((g, i) => {
        const at = `style="transform:translate(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px) scale(var(--s,1))"`;
        if (g.items.length > 1) return `<g class="cq-pin cq-pin--many" data-group="${i}" tabindex="0" role="button" aria-label="카페 ${g.items.length}곳 — 눌러서 확대" ${at}><circle r="14"/><text dy="4.5">${g.items.length}</text></g>`;
        const p = g.items[0];
        return `<g class="cq-pin cq-pin--${p.kind}${p.id === st.pick ? " is-picked" : ""}" data-pin="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.name)} — ${KINDS.find(([k]) => k === p.kind)[1]}" ${at}>${SHAPE[p.kind]}</g>`;
      }).join("");
    }

    /* ---------- 오른쪽 패널 ---------- */
    const num = (label, n, cls) => `<div${cls ? ` class="${cls}"` : ""}><dt>${label}</dt><dd>${n}</dd></div>`;
    function drawSide() {
      const s = Q().stats(D()), rs = s.regions.filter((r) => inSel(r.name));
      const goal = rs.reduce((a, r) => a + r.goal, 0), done = rs.reduce((a, r) => a + r.done, 0);
      const fam = famousList().filter((f) => !mine(f)).length;
      const noloc = D().cafes().filter((c) => (c.wish || D().isVisited(c)) && (c.lat == null || c.lng == null) && inSel(Q().sidoOf(c)));
      const pct = goal ? Math.round((done / goal) * 100) : 0;
      side.innerHTML = `<h2 class="cq-h">${st.sel.length ? esc(st.sel.join(" · ")) : "전국"}</h2>
        <dl class="cq-nums">${num("목표 카페", goal)}${num("미방문", goal - done)}${num("방문 완료", done)}${num("유명 카페", fam)}${num("달성률", `${pct}%`, pct === 100 && goal ? "is-gold" : "")}</dl>
        <div class="cq-info" data-info>${info()}</div>
        ${noloc.length ? `<p class="cq-noloc">위치가 없는 카페 ${noloc.length}곳 ${noloc.map((c) => `<button class="cf-link" type="button" data-cafe="${esc(c.id)}">${esc(c.name)}</button>`).join(" ")}</p>` : ""}`;
    }
    const link = (c) => JJ.maps.links("naver", { name: c.name, address: c.address, lat: c.lat, lng: c.lng, link: (JJ.maps.parseNaverLink(c.naverLink) || {}).url }).place;
    function info() {
      const c = st.pick && D().cafe(st.pick), f = !c && st.pick ? [...famous.values()].flat().find((x) => x.id === st.pick) : null;
      if (c) {
        const n = D().visits(c.id).length, seen = n > 0, types = Q().typesOf(c).map(Q().typeLabel).join(" · ");
        return `<p class="cq-info__state cq-info__state--${seen ? "seen" : "wish"}">${seen ? `방문 완료 · ${n}회` : "가보고 싶은 카페"}</p>
          <h3>${esc(c.name)}</h3>
          <p>${esc([Q().regionText(c), types].filter(Boolean).join(" · "))}</p>
          ${c.address ? `<p>${esc(c.address)}</p>` : ""}
          <div class="cq-info__acts"><button class="cf-btn cf-btn--navy" type="button" data-new-visit="${esc(c.id)}">${seen ? "재방문 기록 추가" : "방문 기록 추가"}</button><button class="cf-btn" type="button" data-cafe="${esc(c.id)}">${seen ? "방문 기록 보기" : "카페 상세정보"}</button></div>
          <p><a class="cf-link" href="${esc(link(c))}" target="_blank" rel="noopener">네이버 지도에서 보기</a></p>`;
      }
      if (f) {
        const types = (f.types || []).map(Q().typeLabel).filter(Boolean).join(" · ");
        return `<p class="cq-info__state cq-info__state--famous">유명 카페</p>
          <h3>${esc(f.name)}</h3>
          <p>${esc([f.sido, f.sigungu, types].filter(Boolean).join(" · "))}</p>
          ${f.address ? `<p>${esc(f.address)}</p>` : ""}${f.feature ? `<p>${esc(f.feature)}</p>` : ""}
          <p class="cf-small">${esc([f.basis, f.source].filter(Boolean).join(" · "))}</p>
          <div class="cq-info__acts"><button class="cf-btn cf-btn--navy" type="button" data-take="${esc(f.id)}">가보고 싶은 카페에 추가</button></div>
          <p><a class="cf-link" href="${esc(link(f))}" target="_blank" rel="noopener">네이버 지도에서 보기</a></p>`;
      }
      return '<p class="cq-info__hint">지도의 표식을 누르면 카페 정보가 여기에 보여요.</p>';
    }

    /* ---------- 네이버 지도 보기 ---------- */
    let nmap = null, nmarks = [], nfail = "", nloading = false;
    const nbox = body.querySelector("[data-naver]");
    const HOME = { center: [35.95, 127.75], zoom: 7 }; // 전국
    const ll = (x, y) => [M().lat0 - y / M().k, M().lng0 + x / (M().cos * M().k)]; // 지도 좌표 → 위도 · 경도
    const star = `<svg class="cq-pin cq-pin--famous" viewBox="-15 -15 30 30" width="26" height="26">${SHAPE.famous}</svg>`;
    function drawNaver(fit) {
      if (st.mode !== "naver") return;
      if (nfail) { if (nmap) { try { nmap.destroy(); } catch (e) {} nmap = null; } nmarks = []; nbox.innerHTML = `<p class="cq-naver__off">${esc(nfail)}<br>탐험 지도와 카페 목록 · 기록은 그대로 쓸 수 있어요.</p>`; return; }
      if (!nmap) return;
      nmap.closePopup();
      nmarks.forEach((m) => m.remove());
      const list = pins();
      nmarks = list.map((p) => nmap.marker({ at: [p.lat, p.lng], html: p.kind === "famous" ? star : `<span class="cf-pin cf-pin--${p.kind}"></span>`, size: p.kind === "famous" ? [26, 26] : [26, 32], title: p.name, onClick: () => { st.pick = st.pick === p.id ? "" : p.id; drawSide(); } }));
      if (!fit) return;
      const one = st.pick && list.find((p) => p.id === st.pick);
      if (one) nmap.view([one.lat, one.lng], 15);
      else if (list.length) nmap.fit(list.map((p) => [p.lat, p.lng]), { pad: 70, max: 15 });
      else if (st.sel.length) { const b = boxOf(st.sel); nmap.view(ll(b[0] + b[2] / 2, b[1] + b[3] / 2), 9); }
      else nmap.view(HOME.center, HOME.zoom);
    }
    async function showMode() {
      const on = st.mode === "naver";
      wrap.classList.toggle("is-naver", on);
      nbox.hidden = !on;
      body.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === st.mode)));
      if (!on) { setView(goal); drawPins(); drawLand(); return; }
      body.querySelector("[data-zoomout]").hidden = true;
      if (!nmap && !nfail && !nloading) {
        nloading = true;
        try {
          const m = await JJ.maps.create(nbox.querySelector("[data-naver-map]"), { provider: "naver", ...HOME, wheel: true }); // 지도가 상자의 position 을 바꾸므로 안쪽 상자에
          if (!alive) { m.destroy(); return; }
          nmap = m;
        } catch (e) { if (e.code !== "gone") nfail = e.message || "네이버 지도를 불러오지 못했어요."; }
        finally { nloading = false; }
      }
      if (nmap) nmap.resize();
      drawNaver(true);
    }
    const onMapFail = (e) => { if (e.detail.provider === "naver" && alive) { nfail = e.detail.error.message; drawNaver(); } };
    document.addEventListener("jj:maps-fail", onMapFail);

    function draw() {
      if (st.pick && !D().cafe(st.pick) && ![...famous.values()].flat().some((x) => x.id === st.pick && !mine(x))) {
        const f = [...famous.values()].flat().find((x) => x.id === st.pick), c = f && mine(f);
        st.pick = c ? c.id : ""; // 유명 카페를 추가했으면 내 카페로 이어서 보여 줌
      }
      drawLand(); drawPins(); drawSide(); drawNaver();
    }
    // 폰: 고른 지역 버튼이 줄 밖에 있으면 보이는 자리로
    function showBar() { const on = bar.querySelector('[aria-pressed="true"]'); if (on && bar.scrollWidth > bar.clientWidth) { const x = on.offsetLeft - bar.offsetLeft; if (x < bar.scrollLeft || x + on.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = x - 40; } }
    function refocus() { st.zoom = null; draw(); showBar(); moveTo(target()); drawNaver(true); loadFamous(st.sel.length ? st.sel : FAMOUS_READY).then((got) => { if (got && alive) draw(); }); }

    function take(id) {
      const f = [...famous.values()].flat().find((x) => x.id === id);
      if (!f) return;
      const c = mine(f), u = JJ.cloud.user && JJ.cloud.user();
      const item = c ? { id: c.id, name: c.name, wish: true }
        : { id: D().newId("cf"), name: f.name, address: f.address || "", lat: f.lat, lng: f.lng, sido: f.sido || "", sigungu: f.sigungu || "", types: f.types || [], ext: f.id, src: "famous", link: "", reason: "", image: null, wish: true, by: ctx.me(), byName: (u && u.name) || "", createdAt: new Date().toISOString() };
      try { ctx.commit([{ coll: "cafes", item }]); st.pick = item.id; JJ.toast("가보고 싶은 카페에 추가했어요."); draw(); }
      catch (e) { JJ.toast(e.message || "추가하지 못했어요."); }
    }

    function hit(el) {
      const g = el.closest("[data-group]"), p = el.closest("[data-pin]");
      if (g) {
        const items = groups[Number(g.dataset.group)].items;
        const b = items.reduce((a, q) => [Math.min(a[0], q.x), Math.min(a[1], q.y), Math.max(a[2], q.x), Math.max(a[3], q.y)], [1e9, 1e9, -1e9, -1e9]);
        st.zoom = pad(b); tip.hidden = true;
        drawLand(); moveTo(st.zoom);
      } else if (p) { st.pick = st.pick === p.dataset.pin ? "" : p.dataset.pin; drawPins(); drawSide(); }
    }
    const onClick = (e) => {
      const b = e.target.closest("button");
      if (b && b.closest(".cq-mapbar")) {
        const s = b.dataset.sido;
        if (!s) st.sel = []; else st.sel = st.sel.includes(s) ? st.sel.filter((x) => x !== s) : st.sel.concat(s);
        refocus();
      } else if (b && b.dataset.kind) { st.show[b.dataset.kind] = !st.show[b.dataset.kind]; b.setAttribute("aria-pressed", String(st.show[b.dataset.kind])); drawPins(); drawNaver(); }
      else if (b && b.dataset.mode) { st.mode = b.dataset.mode; showMode(); }
      else if (b && "zoomout" in b.dataset) refocus();
      else if (b && b.dataset.take) take(b.dataset.take);
      else if (b && b.dataset.newVisit) ctx.editVisit(null, b.dataset.newVisit);
      else if (e.target.closest("[data-pins]")) hit(e.target);
      else if (e.target.closest("[data-region]")) { const s = e.target.closest("[data-region]").dataset.region; st.sel = st.sel.includes(s) ? st.sel.filter((x) => x !== s) : st.sel.concat(s); refocus(); }
    };
    const onKey = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".cq-pin")) { e.preventDefault(); hit(e.target); } };
    const onOver = (e) => {
      const p = e.target.closest && e.target.closest("[data-pin]");
      if (!p) { tip.hidden = true; return; }
      const a = p.getBoundingClientRect(), w = wrap.getBoundingClientRect(), id = p.dataset.pin, c = D().cafe(id), f = c ? null : [...famous.values()].flat().find((x) => x.id === id);
      const x = c || f;
      if (!x) return;
      tip.innerHTML = `<strong>${esc(x.name)}</strong><span>${esc([c ? Q().regionText(c) : [f.sido, f.sigungu].filter(Boolean).join(" "), c ? (D().isVisited(c) ? `방문 ${D().visits(c.id).length}회` : "미방문") : "유명 카페"].filter(Boolean).join(" · "))}</span>`;
      tip.hidden = false;
      tip.style.left = `${a.left + a.width / 2 - w.left}px`;
      tip.style.top = `${a.top - w.top - 8}px`;
    };
    const onResize = () => { cancelAnimationFrame(raf); setView(goal); drawPins(); if (nmap) nmap.resize(); };
    row.addEventListener("click", onClick);
    bar.addEventListener("click", onClick);
    svg.addEventListener("keydown", onKey);
    svg.addEventListener("mouseover", onOver);
    svg.addEventListener("focusin", onOver);
    svg.addEventListener("mouseleave", () => { tip.hidden = true; });
    window.addEventListener("resize", onResize);
    setView(view);
    draw();
    showBar();
    if (st.mode === "naver") showMode();
    loadFamous(st.sel.length ? st.sel : FAMOUS_READY).then((got) => { if (got && alive) draw(); });
    return { update: draw, resize: onResize, free() { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); document.removeEventListener("jj:maps-fail", onMapFail); if (nmap) { nmap.destroy(); nmap = null; } } };
  }

  // 다른 화면에서: 이 지역을 고른 채로 · 이 카페를 가리킨 채로 지도를 열기
  function open(o) { st.sel = (o && o.sido) ? [o.sido] : []; st.pick = (o && o.cafe) || ""; st.zoom = null; if (o && o.cafe) st.show = { wish: true, famous: true, seen: true }; }

  return { html, mount, open };
})();
