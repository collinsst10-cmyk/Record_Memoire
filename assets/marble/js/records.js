/**
 * CREW MARBLE — 경기 기록 화면. 온라인에서 끝까지 한 경기만(marble/log/{내 uid}, 서버가 씀). 승률 · 전적은 저장하지 않고 여기서 계산
 * 개인전과 팀전을 섞지 않음 · 기권한 사람이 있는 경기(odd)는 목록에는 보이지만 전적에 세지 않음 · 사람끼리의 순위 없음
 */
(function (root) {
  const CM = root.CM, esc = CM.cards.esc, WHY = (k) => ((CM.victory.RULES[k] || {}).name || "승리"), min = (x) => Math.max(1, Math.round((x.at - x.t0) / 60000));
  const pct = (a, n) => (n ? Math.round((a / n) * 100) + "%" : "–");
  function sum(rows) {
    const a = rows.filter((x) => !x.odd), won = (x) => !!x.p[x.me].win, wins = a.filter(won), vs = {}, why = {};
    a.forEach((x) => { const me = x.p[x.me]; x.p.forEach((p, k) => { if (k === x.me || p.com || !p.u) return; const mate = x.team && p.s === me.s, v = (vs[p.u + (mate ? "+" : "-")] = vs[p.u + (mate ? "+" : "-")] || { n: 0, w: 0, l: 0, name: p.n, mate }); v.n++; if (me.win) v.w++; if (p.win && !mate) v.l++; }); });
    wins.forEach((x) => { why[x.why] = (why[x.why] || 0) + 1; });
    const all = Object.values(vs).sort((p, q) => q.n - p.n); return { n: a.length, w: wins.length, l: a.length - wins.length, avg: a.length ? Math.round(a.reduce((t, x) => t + min(x), 0) / a.length) : 0, vs: all.filter((v) => !v.mate), mate: all.filter((v) => v.mate), why: Object.entries(why).sort((p, q) => q[1] - p[1]) };
  }
  const day = (t) => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  function row(x) { const me = x.p[x.me]; return `<li class="${x.odd ? "is-odd" : me.win ? "is-win" : ""}"><b>${x.odd ? "중단" : me.win ? "승" : "패"}</b><span>${x.p.map((p, k) => (k === x.me ? "" : esc(p.com ? "컴퓨터" : p.n))).filter(Boolean).join(" · ")}</span><small>${day(x.at)} · ${min(x)}분 · ${x.odd ? "기권한 사람이 있어요" : esc(WHY(x.why))}</small></li>`; }
  function body(rows, team) {
    const a = rows.filter((x) => !!x.team === team).sort((p, q) => q.at - p.at), s = sum(a); if (!a.length) return `<p class="rc__0">아직 끝낸 ${team ? "팀전" : "개인전"}이 없어요</p>`;
    const list = (t, v) => (v.length ? `<section><h3>${t}</h3><dl>${v.join("")}</dl></section>` : ""), one = (n, v) => `<div><dt>${esc(n)}</dt><dd>${v}</dd></div>`;
    return `<div class="rc__n"><p><b>${s.n}</b>경기</p><p><b>${s.w}</b>승</p><p><b>${s.l}</b>패</p><p><b>${pct(s.w, s.n)}</b>승률</p><p><b>${s.avg || "–"}</b>평균 시간(분)</p></div><div class="rc__c"><section><h3>최근 경기</h3><ul>${a.slice(0, 20).map(row).join("")}</ul></section><div>${list("함께한 팀원", s.mate.map((v) => one(v.name, `${v.w}승 ${v.n - v.w}패`)))}${list("상대 전적", s.vs.map((v) => one(v.name, `${v.w}승 ${v.l}패`)))}${list("이긴 방법", s.why.map(([k, n]) => one(WHY(k), n + "번")))}</div></div>`;
  }
  // show(html) 첫 화면 자리에 그리기, back() 첫 화면으로, get() → 기록 배열
  async function open(o, team) {
    o.show(`<section class="st rc"><h2>경기 기록</h2><p class="rc__0">불러오는 중</p></section>`); const box = o.home.querySelector(".rc"); let rows = [], bad = null;
    try { rows = await o.get(); } catch (e) { bad = e; }
    if (!box.isConnected) return; if (team == null) team = rows.length > 0 && !!rows.slice().sort((a, b) => b.at - a.at)[0].team;
    const draw = () => { box.innerHTML = `<header><button class="bt" id="rBack">뒤로</button><h2>경기 기록</h2><div class="sg"><button aria-pressed="${!team}">개인전</button><button aria-pressed="${team}">팀전</button></div></header>${bad ? (bad.code === "login" ? `<div class="rc__0 rc__l"><p>로그인하면 온라인에서 끝낸 경기를 볼 수 있어요</p><a class="bt bt--go" href="../../index.html#playroom">로그인하러 가기</a></div>` : `<p class="rc__0">${esc(bad.message)}</p>`) : body(rows, team)}`; box.querySelector("#rBack").onclick = o.back; box.querySelectorAll(".sg button").forEach((b, i) => { b.onclick = () => { team = !!i; draw(); }; }); }; draw();
  }
  CM.records = { open, sum };
})(globalThis);
