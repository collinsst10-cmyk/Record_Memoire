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
 * google 은 자리만 마련 (여행계획에 지도를 붙일 때 load · create · geocode 를 채우면 됨. 지금은 링크만)
 */
window.JJ = window.JJ || {};

JJ.maps = (function () {
  const cfg = () => window.JJ_MAPS || {};
  const fail = (code, message) => Object.assign(new Error(message), { code });
  const MSG = {
    nokey: "네이버 지도 인증키가 아직 등록되지 않았어요.",
    auth: "네이버 지도 인증에 실패했어요. 콘솔의 Client ID · Web 서비스 URL · 사용 한도를 확인해 주세요.",
    network: "지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.",
    later: "이 지도는 아직 연결되지 않았어요.",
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

  /* ---------- Google Maps (해외 여행계획용 자리 — 아직 API 를 불러오지 않음) ---------- */
  const later = () => Promise.reject(fail("later", MSG.later));
  const google = {
    load: later, create: later, geocode: later,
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

  return { providerFor, create: (el, o) => providers[o.provider].create(el, o), geocode, links: (name, c) => providers[name].links(c), parseNaverLink };
})();
