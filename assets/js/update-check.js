/**
 * 새 버전 확인 (2026-12-08)
 * 아이패드 · 아이폰의 홈 화면 앱(그리고 오래 열어 둔 Safari 탭)은 배포 뒤에도 옛 index.html 을 들고 있어
 * 옛 화면이 계속 보일 수 있음(예: 고친 칸 세기 화면이 그대로 뿌옇게 보임).
 * 앱을 여는 즉시와 다시 앞으로 가져올 때 config.js 를 캐시 없이 읽어 버전이 다르면 한 번 새로 고침.
 * 팝업이 열려 있거나 입력 중이면 새로 고치지 않고 다음에 다시 확인.
 */
(function () {
  if (!window.fetch || !JJ.config || !JJ.config.version) return;
  const KEY = "jj.update.tried";
  let busy = false, last = 0;
  const editing = () => document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
  async function check() {
    if (busy || document.hidden || Date.now() - last < 60000) return;
    busy = true; last = Date.now();
    try {
      const r = await fetch(`assets/js/config.js?check=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) return;
      const m = /version:\s*"([^"]+)"/.exec(await r.text());
      const now = m && m[1];
      if (!now || now === JJ.config.version) { sessionStorage.removeItem(KEY); return; }
      if (sessionStorage.getItem(KEY) === now || editing()) return; // 같은 버전으로 한 번만 시도
      sessionStorage.setItem(KEY, now);
      location.reload();
    } catch (e) { /* 오프라인이면 다음에 */ } finally { busy = false; }
  }
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", (e) => { if (e.persisted) { last = 0; check(); } }); // 뒤로 가기 캐시에서 돌아온 경우
  check(); // 기록을 불러오기 전에 바로 — 불러오던 중에 새로 고쳐 처음부터 다시 기다리지 않게 (2026-12-26)
})();
