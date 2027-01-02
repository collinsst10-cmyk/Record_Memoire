/**
 * CREW MARBLE — 맵마다 다른 돈의 이름. 화면에 글이 나타나는 순간 maps.js 의 money 로 바꿈(용원: 통행료 → 이용료)
 * 사용자 2027-01-01 「여기선 통행료가 아니고 다른 명칭을 써야겠는데」 「이용료로 하자」. 코드에는 어디서나 「통행료」라고 쓰면 됨
 * 캔버스에 그리는 글(떠오르는 금액 · 도착 명패 · 큰 장면)은 그리는 쪽에서 CM.maps.money 를 부름. 지난 소식(.nw)은 그대로 둠
 */
(function (root) {
  const D = root.document, CM = root.CM, had = new Map(); // 바꾼 글 → 원래 글(맵을 바꾸면 되돌림)
  const text = (n) => { const a = n.data, b = CM.maps.money(a); if (a !== b && !(n.parentElement && n.parentElement.closest(".nw, .lb--m, [data-raw]"))) { had.set(n, [a, b]); n.data = b; } };
  const name = (e) => { const a = e.getAttribute("aria-label"), b = a && CM.maps.money(a); if (a !== b && a) e.setAttribute("aria-label", b); };
  function sweep(n) {
    if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return;
    const w = D.createTreeWalker(n, 4); while (w.nextNode()) text(w.currentNode); name(n); n.querySelectorAll("[aria-label]").forEach(name);
  }
  const eye = new MutationObserver((l) => { had.forEach((v, n) => { if (!n.isConnected) had.delete(n); }); l.forEach((m) => { if (m.type === "childList") m.addedNodes.forEach(sweep); else if (m.type === "attributes") name(m.target); else text(m.target); }); });
  CM.maps.on((id) => {
    eye.disconnect(); had.forEach(([a, b], n) => { if (n.data === b) n.data = a; }); had.clear();
    if (!CM.maps.info(id).money && !CM.maps.info(id).swap) return; sweep(D.body); eye.observe(D.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["aria-label"] });
  });
})(window);
