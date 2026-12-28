/**
 * 우리 사이 › 상담실 화면 (2026-12-28) — 애착 유형 #/us/talk?who=0|1|2 · 성격 유형 #/us/typetalk?who= (2 = 둘이 함께)
 * 가상의 상담사와 마주 앉아 묻고 듣는 모양: 묻는 말 하나 = 영역 하나. 글은 us-talk.js · us-deep.js, 틀은 views/us.js 의 JJ.usKit
 * 볼 수 있는 상담은 결과 화면과 같음 — 두 사람이 다 답했으면 모두, 아니면 답한 자기 것만
 */
JJ.usRoom = (function () {
  const U = () => JJ.us, K = () => JJ.usKit, S = () => JJ.usTalk;
  // 닫는 따옴표와 바로 붙은 조사가 줄 끝에서 떨어지지 않게 붙임(폭 없는 이음표)
  const esc = (v) => JJ.esc(v == null ? "" : String(v).replace(/([’”])(?=[가-힣])/g, "$1\u2060"));

  // 묻는 말(오른쪽) → 상담사의 말(왼쪽)
  function part(c, who, i, last) {
    const asker = who === 2 ? `${K().tag(0)}${K().tag(1)}` : K().tag(who);
    const points = c.points ? `<ul class="us-points${c.points.length === 4 ? " us-points--4" : ""}" role="list">${c.points.map((p) => `<li><strong>${esc(p.t)}</strong>${p.x ? `<p>${esc(p.x)}</p>` : ""}${p.rows ? `<dl class="us-rows">${p.rows.map(([l, x]) => `<div><dt>${esc(l)}</dt><dd>${esc(x)}</dd></div>`).join("")}</dl>` : ""}${p.fix ? `<p class="us-points__fix"><small>이렇게 해 보세요</small>${esc(p.fix)}</p>` : ""}${p.warn ? `<p class="us-points__fix"><small>짚고 갈 점</small>${esc(p.warn)}</p>` : ""}</li>`).join("")}</ul>` : "";
    const steps = c.steps ? `<ol class="us-steps" role="list">${c.steps.map((x, n) => `<li><b>${n + 1}</b>${esc(x)}</li>`).join("")}</ol>` : "";
    return `<section class="pg-sec us-pg us-part" data-pg-sec="${esc(c.name)}">
      <div class="us-ask us-ask--p${who}"><p class="us-ask__who">${asker}</p><${i ? "h2" : "h1"}>${esc(c.ask)}</${i ? "h2" : "h1"}></div>
      <div class="us-say"><img src="assets/img/menu/tea.webp" alt="" width="64" height="64"><div class="us-say__b"><p class="us-say__who">상담사</p>${c.say.map((x) => `<p>${esc(x)}</p>`).join("")}${points}${steps}${c.quote ? `<blockquote>${esc(c.quote)}</blockquote>` : ""}</div></div>
      ${last ? `<p class="us-about">가상의 상담사가 검사 답을 바탕으로 들려드리는 이야기예요. 전문가의 상담이나 진단을 대신하지 않아요.</p>` : ""}
    </section>`;
  }
  // rs = 두 사람의 답 · can = 볼 수 있는 사람들 · kind = "talk" | "typetalk"
  function room(kind, who, rs, can) {
    const both = can.length === 2, at = both && who === 2 ? 2 : can.includes(who) ? who : can[0], heart = kind === "talk";
    const parts = heart ? (at === 2 ? S().heartBoth(rs[0], rs[1]) : S().heart(at, rs[at])) : at === 2 ? S().natureBoth(rs[0], rs[1]) : S().nature(at, rs[at], U().latest(at));
    const tabs = can.map((w) => [w, U().name(w)]).concat(both ? [[2, "둘이 함께"]] : []);
    return `<div class="container us-bar" data-pg-tabs><a class="us-back" href="${heart ? "#/us" : "#/us/type"}">결과로</a>
      <nav class="seg us-kinds" aria-label="누구의 상담">${tabs.map(([w, l]) => `<a class="seg__item${w === at ? " is-active" : ""}" href="#/us/${kind}?who=${w}"${w === at ? ' aria-current="page"' : ""}>${esc(l)}</a>`).join("")}</nav></div>
      <div class="container us us--room" data-us>${parts.map((c, i) => part(c, at, i, i === parts.length - 1)).join("")}</div>`;
  }
  // 결과 화면 첫 영역의 「상담 듣기」
  const door = (kind, who, text) => `<div class="us-door"><p>${esc(text)}</p><a class="fam-btn fam-btn--navy" href="#/us/${kind}?who=${who}"><img src="assets/img/menu/tea.webp" alt="" width="32" height="32">상담 듣기</a></div>`;
  return { room, door };
})();
