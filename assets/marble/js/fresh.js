/**
 * 새 파일 확인: 배포한 뒤에도 오래 열어 둔 창이나 브라우저가 기억한 index.html 때문에 옛 화면이 남는 것을 막음.
 * 지금 서버의 index.html 을 새로 받아 파일 목록(?v=)이 다르면, 경기 중이 아닐 때(불러오는 화면 · 첫 화면) 한 번 새로 고침.
 * 버전 글자는 사이트의 assets/js/config.js 한 곳에서 읽어 첫 화면과 설정 창에 보임(css/pop.css 의 --ver)
 */
(function (root) {
  const D = root.document, KEY = "cm.fresh", home = D.getElementById("home"); if (!root.fetch || !home) return;
  const list = (html) => [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+\?v=[^"]+)"/g)].map((m) => m[1]).join(" ");
  const mine = () => [...D.querySelectorAll("script[src], link[rel=stylesheet]")].map((e) => e.getAttribute("src") || e.getAttribute("href")).filter((u) => /^(js|css)\/.+\?v=/.test(u)).sort().join(" ");
  const free = () => !home.hidden && !!home.querySelector(".boot, .hm");
  let stale = "", last = 0;
  const tried = () => { try { return sessionStorage.getItem(KEY); } catch (e) { return stale; } };
  function turn() { if (!stale || !free() || tried() === stale) return; try { sessionStorage.setItem(KEY, stale); } catch (e) { return; } root.location.reload(); }
  async function check() {
    if (D.hidden || Date.now() - last < 60000) return; last = Date.now();
    try {
      const r = await fetch(root.location.pathname, { cache: "reload" }), now = r.ok ? list(await r.text()).split(" ").sort().join(" ") : ""; if (!now) return;
      stale = now === mine() ? "" : now; if (stale) { D.documentElement.style.setProperty("--ver", '"새 버전이 있어요"'); return turn(); }
      const c = await fetch("../js/config.js", { cache: "no-cache" }), v = c.ok && /version:\s*"([\d.]+)"/.exec(await c.text()); if (v) D.documentElement.style.setProperty("--ver", `"v${v[1]}"`);
    } catch (e) { /* 인터넷이 끊겼으면 다음에 */ }
  }
  new MutationObserver(turn).observe(home, { attributes: true, attributeFilter: ["hidden"], childList: true });
  D.addEventListener("visibilitychange", check); root.addEventListener("pageshow", (e) => { if (e.persisted) { last = 0; check(); } }); setInterval(check, 300000); D.addEventListener("DOMContentLoaded", check); // 뒤쪽 파일까지 다 적힌 뒤에 견줌
})(window);
