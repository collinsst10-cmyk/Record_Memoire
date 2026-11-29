/**
 * 지도 공통 연동 (2026-11-29)
 * ---------------------------------------------------------
 * 어떤 지도를 쓰는지: JJ.maps.providerFor({ scope: "cafe" })            → "naver"
 *                     JJ.maps.providerFor({ scope: "trip", country })  → 국내(KR) "naver" · 해외 "google"
 * 화면은 지도 회사의 API 를 직접 부르지 않고 아래 어댑터만 씀 → 지도를 바꿔도 화면 코드는 그대로
 *   const map = await JJ.maps.create(el, { provider, center: [위도, 경도], zoom, wheel })
 *     map.marker({ at, html, size: [너비, 높이], title, draggable, onClick, onDrag }) → { move(at), remove() }   (기준점: 아래 가운데)
 *     map.popup(표식, 요소, 높이보정) · map.closePopup() · map.view(at, zoom, 부드럽게) · map.fit([at, …], { pad, max }) · map.onClick(fn) · map.resize() · map.destroy()
 *   JJ.maps.geocode(provider, 주소) → [{ lat, lng, address }]
 *   JJ.maps.links(provider, { name, address, lat, lng, link }) → { place, route }  (API 호출 없이 지도 사이트로 보내는 주소)
 * 불러오기: 지도가 필요한 화면을 열 때 한 번만. 실패(키 없음 · 인증 실패 · 네트워크)는 { code, message } 오류로 알리고
 *   이미 그린 뒤에 인증이 실패하면 document 에 "jj:maps-fail" 이벤트
 *   google 어댑터에는 map.bounds() · map.onDrag(fn) · map.wheel(켜기) 가 더 있음 (여행 계획 › 맛집탐방)
 *     지도는 페이지를 여는 동안 하나만 만들어 다시 씀 (지도 열기 1회 = Dynamic Maps 1건) · 장소 검색은 gplaces.js
 */
window.JJ = window.JJ || {};

JJ.maps = (function () {
  const cfg = () => window.JJ_MAPS || {};
  const fail = (code, message) => Object.assign(new Error(message), { code });
  const MSG = {
    nokey: "네이버 지도 인증키가 아직 등록되지 않았어요.",
    auth: "네이버 지도 인증에 실패했어요. 콘솔의 Client ID · Web 서비스 URL · 사용 한도를 확인해 주세요.",
    network: "지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.",
  };
  const state = {}; // provider → { promise, failed }

  /* ---------- 네이버 지도 (NAVER Maps JavaScript API v3 · 독립 상품 Maps) ---------- */
  const naver = {
    load() {
      const key = cfg().naverKeyId;
      if (!/^[\w-]{4,60}$/.test(key || "")) return Promise.reject(fail("nokey", MSG.nokey));
      const st = state.naver || (state.naver = {});
      if (st.failed) return Promise.reject(st.failed); // 인증 실패를 되풀이해 호출하지 않음 (새로고침하면 다시 시도)
      if (st.promise) return st.promise;
      st.promise = new Promise((ok, no) => {
        const sc = document.createElement("script");
        const timer = setTimeout(() => bad("network"), 12000);
        function bad(code) { clearTimeout(timer); st.promise = null; sc.remove(); no(fail(code, MSG[code])); }
        window.navermap_authFailure = () => {
          clearTimeout(timer);
          st.failed = fail("auth", MSG.auth);
          no(st.failed);
          document.dispatchEvent(new CustomEvent("jj:maps-fail", { detail: { provider: "naver", error: st.failed } }));
        };
        window.jjNaverMapsReady = () => { clearTimeout(timer); if (st.failed) no(st.failed); else ok(window.naver.maps); };
        sc.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(key)}&submodules=geocoder&callback=jjNaverMapsReady`;
        sc.async = true;
        sc.onerror = () => bad("network");
        document.head.appendChild(sc);
      });
      return st.promise;
    },
    async create(el, o) {
      const N = await this.load();
      if (!el || !el.isConnected) throw fail("gone", "");
      const LL = (p) => new N.LatLng(p[0], p[1]);
      const at = (c) => [c.lat(), c.lng()];
      const map = new N.Map(el, {
        center: LL(o.center), zoom: o.zoom, minZoom: 6, scrollWheel: !!o.wheel,
        zoomControl: true, zoomControlOptions: { position: N.Position.TOP_RIGHT, style: N.ZoomControlStyle.SMALL },
        mapDataControl: false, scaleControl: false,
      });
      let info = null;
      return {
        provider: "naver",
        marker(m) {
          const mk = new N.Marker({
            map, position: LL(m.at), title: m.title || "", draggable: !!m.draggable,
            icon: { content: m.html, size: new N.Size(m.size[0], m.size[1]), anchor: new N.Point(m.size[0] / 2, m.size[1]) },
          });
          const handle = { raw: mk, move: (p) => mk.setPosition(LL(p)), remove: () => mk.setMap(null) };
          if (m.onClick) N.Event.addListener(mk, "click", () => m.onClick(handle));
          if (m.onDrag) N.Event.addListener(mk, "dragend", () => m.onDrag(at(mk.getPosition())));
          return handle;
        },
        popup(handle, content, dy) {
          if (info) info.close();
          info = new N.InfoWindow({ content, borderWidth: 0, backgroundColor: "transparent", disableAnchor: true, pixelOffset: new N.Point(0, dy || 0) });
          info.open(map, handle.raw);
        },
        closePopup() { if (info) { info.close(); info = null; } },
        view(p, zoom, smooth) { if (smooth) map.morph(LL(p), zoom); else { map.setCenter(LL(p)); map.setZoom(zoom); } },
        fit(points, f) {
          const pad = (f && f.pad) || 60, max = (f && f.max) || 15;
          const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
          const lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)];
          if (hi[0] - lo[0] < 1e-5 && hi[1] - lo[1] < 1e-5) { this.view(lo, max); return; } // 한 곳뿐
          map.fitBounds(new N.LatLngBounds(LL(lo), LL(hi)), { top: pad, right: pad, bottom: pad, left: pad });
          if (map.getZoom() > max) map.setZoom(max);
        },
        onClick(fn) { N.Event.addListener(map, "click", (e) => fn(at(e.coord))); },
        resize() { map.autoResize(); },
        destroy() { this.closePopup(); try { map.destroy(); } catch (e) {} },
      };
    },
    // 주소 → 좌표 (Geocoding). 콘솔에서 Geocoding 을 함께 선택했을 때만 동작
    async geocode(q) {
      const N = await this.load();
      const no2 = () => fail("geocode", "주소로 찾기를 쓸 수 없어요. 지도를 눌러 위치를 정해 주세요.");
      for (let i = 0; i < 20 && !(N.Service && N.Service.geocode); i++) await new Promise((r) => setTimeout(r, 100));
      if (!N.Service || !N.Service.geocode) throw no2();
      return new Promise((ok, no) => {
        const timer = setTimeout(() => no(no2()), 8000);
        N.Service.geocode({ query: q, count: 5 }, (status, res) => {
          clearTimeout(timer);
          if (status !== N.Service.Status.OK) return no(no2());
          ok((((res || {}).v2 || {}).addresses || []).slice(0, 5).map((a) => ({ lat: Number(a.y), lng: Number(a.x), address: a.roadAddress || a.jibunAddress })).filter((a) => isFinite(a.lat) && isFinite(a.lng)));
        });
      });
    },
    links(c) {
      const enc = encodeURIComponent, has = c.lat != null && c.lng != null;
      const place = c.link || `https://map.naver.com/p/search/${enc([c.name, c.address].filter(Boolean).join(" "))}`;
      if (!has) return { place, route: "" };
      const R = 20037508.34 / 180; // 네이버 지도 길찾기 주소는 EPSG:3857 좌표를 씀
      const x = c.lng * R, y = (Math.log(Math.tan(((90 + c.lat) * Math.PI) / 360)) / (Math.PI / 180)) * R;
      return { place, route: `https://map.naver.com/p/directions/-/${x.toFixed(2)},${y.toFixed(2)},${enc(String(c.name).replace(/[,/]/g, " "))},,/-/transit` };
    },
  };

  /* ---------- Google Maps (Maps JavaScript API) ---------- */
  const GMSG = {
    nokey: "Google Maps 키가 아직 등록되지 않았어요. 저장 목록은 그대로 쓸 수 있어요.",
    auth: "Google Maps 인증에 실패했어요. 키 · 웹사이트 제한 · 사용 설정한 API 를 확인해 주세요.",
    network: MSG.network,
  };
  let poolJob = null; // 만드는 중 (동시에 열어도 한 번만)
  let pool = null; // { el, map } — 하나를 만들어 화면을 오갈 때 다시 씀
  const google = {
    load() {
      const key = cfg().googleKey;
      if (!/^[\w-]{20,80}$/.test(key || "")) return Promise.reject(fail("nokey", GMSG.nokey));
      const st = state.google || (state.google = {});
      if (st.failed) return Promise.reject(st.failed);
      if (st.promise) return st.promise;
      st.promise = new Promise((ok, no) => {
        const sc = document.createElement("script");
        const timer = setTimeout(() => bad("network"), 15000);
        function bad(code) { clearTimeout(timer); st.promise = null; sc.remove(); no(fail(code, GMSG[code])); }
        window.gm_authFailure = () => {
          clearTimeout(timer);
          st.failed = fail("auth", GMSG.auth);
          no(st.failed);
          document.dispatchEvent(new CustomEvent("jj:maps-fail", { detail: { provider: "google", error: st.failed } }));
        };
        window.jjGoogleMapsReady = async () => {
          try { await window.google.maps.importLibrary("maps"); clearTimeout(timer); if (st.failed) no(st.failed); else ok(window.google.maps); } catch (e) { bad("network"); }
        };
        sc.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&language=ko&callback=jjGoogleMapsReady`;
        sc.async = true;
        sc.onerror = () => bad("network");
        document.head.appendChild(sc);
      });
      return st.promise;
    },
    async create(el, o) {
      let G = null;
      const LL = (p) => new G.LatLng(p[0], p[1]);
      if (!pool) {
        if (!poolJob) {
          poolJob = (async () => {
            if (!JJ.gplaces.hasKey()) throw fail("nokey", GMSG.nokey);
            await JJ.gplaces.reserve("load"); // 서버에서 한도 확인 · 집계가 먼저 (안 되면 Google 스크립트도 불러오지 않음)
            G = await this.load();
            const box = document.createElement("div");
            box.style.cssText = "position:absolute;inset:0";
            pool = { el: box, map: new G.Map(box, { center: LL(o.center), zoom: o.zoom, gestureHandling: "cooperative", clickableIcons: false, mapTypeControl: false, streetViewControl: false, fullscreenControl: false, zoomControl: true }) };
          })().finally(() => { poolJob = null; });
        }
        await poolJob;
      }
      G = await this.load();
      if (!el || !el.isConnected) throw fail("gone", "");
      el.appendChild(pool.el);
      pool.map.setCenter(LL(o.center));
      pool.map.setZoom(o.zoom);
      pool.map.setOptions({ gestureHandling: "cooperative" });
      const map = pool.map, box = pool.el, offs = [], pins = new Set();
      const on = (ev, fn) => offs.push(map.addListener(ev, fn));
      // HTML 표식 (지도 ID 없이 쓸 수 있는 OverlayView)
      class Pin extends G.OverlayView {
        constructor(m) { super(); this.m = m; this.at = m.at; }
        onAdd() {
          const b = (this.node = document.createElement("button"));
          b.type = "button";
          b.title = this.m.title || "";
          b.setAttribute("aria-label", this.m.title || "");
          b.style.cssText = `position:absolute;padding:0;border:0;background:none;cursor:pointer;width:${this.m.size[0]}px;height:${this.m.size[1]}px;z-index:${this.m.z || 0}`;
          b.innerHTML = this.m.html;
          b.addEventListener("click", (e) => { e.stopPropagation(); if (this.m.onClick) this.m.onClick(this); });
          G.OverlayView.preventMapHitsAndGesturesFrom(b);
          this.getPanes().overlayMouseTarget.appendChild(b);
        }
        draw() {
          const pr = this.node && this.getProjection();
          const p = pr && pr.fromLatLngToDivPixel(LL(this.at));
          if (p) { this.node.style.left = `${p.x - this.m.size[0] / 2}px`; this.node.style.top = `${p.y - this.m.size[1]}px`; }
        }
        onRemove() { if (this.node) this.node.remove(); this.node = null; }
      }
      return {
        provider: "google",
        marker(m) {
          const pin = new Pin(m);
          pin.setMap(map);
          pins.add(pin);
          return { move: (p) => { pin.at = p; pin.draw(); }, remove: () => { pin.setMap(null); pins.delete(pin); } };
        },
        view(p, zoom, smooth) { if (smooth) map.panTo(LL(p)); else map.setCenter(LL(p)); if (zoom && map.getZoom() !== zoom) map.setZoom(zoom); },
        zoom: () => map.getZoom(),
        center() { const c = map.getCenter(); return c ? [c.lat(), c.lng()] : null; },
        fit(points, f) {
          const max = (f && f.max) || 16, b = new G.LatLngBounds();
          points.forEach((p) => b.extend(LL(p)));
          if (points.length < 2) { map.setCenter(LL(points[0])); map.setZoom(max); return; }
          map.fitBounds(b, (f && f.pad) || 48);
          G.event.addListenerOnce(map, "idle", () => { if (map.getZoom() > max) map.setZoom(max); });
        },
        fitBounds(b) { map.fitBounds({ south: b.s, west: b.w, north: b.n, east: b.e }, 0); },
        bounds() { const b = map.getBounds(); if (!b) return null; const s = b.getSouthWest(), n = b.getNorthEast(); return { s: s.lat(), w: s.lng(), n: n.lat(), e: n.lng() }; },
        has(p) { const b = map.getBounds(); return !!b && b.contains(LL(p)); },
        onDrag(fn) { on("dragend", fn); },
        wheel(free) { map.setOptions({ gestureHandling: free ? "greedy" : "cooperative" }); },
        closePopup() {},
        resize() { G.event.trigger(map, "resize"); },
        destroy() { offs.forEach((x) => x.remove()); pins.forEach((p) => p.setMap(null)); pins.clear(); if (box.parentElement === el) box.remove(); },
      };
    },
    async geocode(q) { const v = await JJ.gplaces.geocode(q); return v ? [{ lat: v.at[0], lng: v.at[1], address: q }] : []; },
    links(c) {
      const enc = encodeURIComponent, has = c.lat != null && c.lng != null, text = enc([c.name, c.address].filter(Boolean).join(" "));
      return { place: c.link || `https://www.google.com/maps/search/?api=1&query=${text}`, route: `https://www.google.com/maps/dir/?api=1&destination=${has ? `${c.lat},${c.lng}` : text}` };
    },
  };

  const providers = { naver, google };
  const geoCache = new Map(); // 같은 주소는 다시 묻지 않음
  function providerFor(o) { return o && o.scope === "trip" && o.country && String(o.country).toUpperCase() !== "KR" ? "google" : "naver"; }
  async function geocode(name, q) {
    const key = name + "|" + q;
    if (!geoCache.has(key)) geoCache.set(key, await providers[name].geocode(q));
    return geoCache.get(key);
  }
  // 네이버 지도 · 플레이스 링크인지, 주소 안에 좌표가 있으면 좌표까지 (링크를 열어 보지는 않음)
  function parseNaverLink(v) {
    const t = String(v || "").trim();
    if (!t) return null;
    let u;
    try { u = new URL(/^https?:\/\//i.test(t) ? t : "https://" + t); } catch (e) { return { bad: true }; }
    if (!/(^|\.)(naver\.com|naver\.me)$/.test(u.hostname)) return { bad: true };
    const n = (k) => (u.searchParams.get(k) ? Number(u.searchParams.get(k)) : NaN);
    const lat = n("lat"), lng = n("lng");
    return { url: u.href, at: lat > 32 && lat < 40 && lng > 123 && lng < 133 ? [lat, lng] : null };
  }

  return { providerFor, load: (name) => providers[name].load(), create: (el, o) => providers[o.provider].create(el, o), geocode, links: (name, c) => providers[name].links(c), parseNaverLink };
})();
