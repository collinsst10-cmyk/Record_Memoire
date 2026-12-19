/**
 * MÉMOIRE CAPITAL — 대전 신청 푸시 알림 서비스 워커 (2026-12-19)
 * ---------------------------------------------------------
 * 사이트를 닫았거나 휴대폰이 잠겨 있어도 알림을 띄우는 일만 함 — 화면 캐시 · 오프라인 기능은 없음(사이트 동작 그대로).
 *  - 배포가 index.html 과 assets/ 만 올리므로 여기(assets/)에 둠 → 이 워커는 사이트 화면을 제어하지 않음(범위 assets/).
 *  - 서버(Apps Script capPushSend_)가 Firebase Cloud Messaging 으로 데이터만 보냄: { title, body, tag, url }
 *  - 알림을 누르면 열려 있는 사이트 창을 앞으로(PLAY 로 이동), 없으면 새로 엶(아이폰은 홈 화면 앱으로 열림).
 * 등록 · 토큰은 assets/js/capital-push.js.
 */
/* eslint-env serviceworker */
"use strict";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const SITE = new URL("../", self.location.href).href;   // https://…/Record_Memoire/

self.addEventListener("push", (e) => {
  let j = {};
  try { j = e.data ? e.data.json() : {}; } catch (err) { j = {}; }
  // FCM 이 감싸 보낸 모양 { data: {...}, notification?: {...} } · 직접 보낸 모양 { title, body } 모두
  const d = Object.assign({}, j.notification || {}, j.data || {}, j.title ? j : {});
  const title = d.title || "MÉMOIRE CAPITAL";
  // 아이폰은 푸시마다 알림을 꼭 보여야 함(안 보이면 권한이 끊김) → 내용이 비어도 하나는 띄움
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || "새 알림이 있어요.",
    tag: d.tag || "cap",
    renotify: true,
    icon: new URL("img/pwa/icon-192.png", self.location.href).href,
    badge: new URL("img/pwa/icon-192.png", self.location.href).href,
    data: { url: SITE + (d.url || "#play") },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || SITE + "#play";
  e.waitUntil((async () => {
    // 범위 밖(사이트 화면)도 같은 출처면 찾을 수 있음
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const w = wins.find((c) => c.url.indexOf(SITE) === 0);
    if (w) {
      try { w.postMessage({ type: "cap-push-open", url }); } catch (err) {}
      try { return await w.focus(); } catch (err) {}
    }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  })());
});
