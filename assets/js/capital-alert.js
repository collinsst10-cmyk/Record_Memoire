/**
 * MÉMOIRE CAPITAL — 대전 신청 알림 띠 (사용자 요청 2026-12-19 v6.0.2 「대전 신청하면 상대방에게 알림 뜨게」)
 * 로그인한 뒤 사이트 어느 메뉴에 있든:
 *  - 상대가 나에게 대전을 신청하면 → 「○○님이 대전을 신청했어요 · 수락하러 가기」
 *  - 내가 보낸 신청을 상대가 수락하면 → 「○○님이 수락했어요 · 경기하러 가기」
 * PLAY 화면(#play)에서는 띄우지 않음(로비가 직접 보여 줌). × 로 닫은 알림은 같은 방에서 다시 안 띄움.
 * 받는 방법은 JJ.capitalNet.watch (무료 Firebase 공개 경기판 구독, 안 되면 30초 폴링).
 * 사이트를 닫았거나 휴대폰이 잠겨 있을 때의 푸시 알림은 아님.
 */
(function () {
  "use strict";
  const esc = (s) => (window.JJ && JJ.esc ? JJ.esc(s) : String(s == null ? "" : s));
  const SEEN_KEY = "jj.capital.alert.closed";
  let room = null, el = null, started = false;

  const me = () => String((JJ.cloud && JJ.cloud.user && JJ.cloud.user() && JJ.cloud.user().email) || "").toLowerCase();
  const onPlay = () => /^#play(\b|--|$)/.test(location.hash || "");
  const closed = () => { try { return JSON.parse(sessionStorage.getItem(SEEN_KEY) || "[]"); } catch (e) { return []; } };
  const close = (key) => { try { sessionStorage.setItem(SEEN_KEY, JSON.stringify(closed().concat(key).slice(-20))); } catch (e) {} };
  // 이름: 방에 적힌 구글 이름 → 없으면 config.people 순서(나 아닌 사람)
  function nameOf(email) {
    const n = room && room.names && room.names[email];
    const ps = (JJ.config && JJ.config.people) || ["준호", "조안"];
    if (n) return ps.find((p) => n.includes(p)) || n;
    const mine = ((JJ.cloud.user() || {}).name) || "";
    return ps.find((p) => !mine.includes(p)) || "상대";
  }
  // 지금 띄울 알림: { key, text, action }
  function want() {
    const m = me();
    if (!room || !m || onPlay()) return null;
    if (room.status === "invited" && room.guest === m) return { key: room.id + ":invite", text: `<b>${esc(nameOf(room.host))}</b>님이 MÉMOIRE CAPITAL 대전을 신청했어요`, action: "수락하러 가기" };
    if (room.status === "active" && room.host === m) return { key: room.id + ":accept", text: `<b>${esc(nameOf(room.guest))}</b>님이 대전 신청을 수락했어요`, action: "경기하러 가기" };
    return null;
  }
  function render() {
    const w = want();
    const show = w && closed().indexOf(w.key) < 0 ? w : null;
    if (!show) { if (el) { el.classList.remove("is-in"); el.hidden = true; } return; }
    if (!el) {
      el = document.createElement("div");
      el.className = "cap-alert";
      el.setAttribute("role", "alert");
      el.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const k = el.dataset.key;
        if (b.hasAttribute("data-go")) { location.hash = "#play"; }
        close(k);
        render();
      });
      document.body.appendChild(el);
    }
    if (el.dataset.key !== show.key) {
      el.dataset.key = show.key;
      el.innerHTML = `<span class="cap-alert__dot" aria-hidden="true"></span><p class="cap-alert__t">${show.text}</p>
        <button class="btn btn--primary btn--sm" type="button" data-go>${esc(show.action)}</button>
        <button class="cap-alert__x" type="button" aria-label="알림 닫기">×</button>`;
      try { if (navigator.vibrate) navigator.vibrate(120); } catch (e) {}
    }
    el.hidden = false;
    requestAnimationFrame(() => el && el.classList.add("is-in"));
  }
  function start() {
    if (started || !window.JJ || !JJ.capitalNet || !JJ.capitalNet.watch || !me()) return;
    started = true;
    JJ.capitalNet.watch((r) => { room = r; render(); });
  }
  document.addEventListener("jj:auth", start);
  window.addEventListener("hashchange", render);
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();
