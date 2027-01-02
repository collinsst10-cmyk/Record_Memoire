/**
 * CREW MARBLE — 도서관 책으로 오른 능력치가 쌓이는 모습(사용자 2027-01-03 「책 읽고 나면 내 능력치가 얼마나 쌓여가는지 보여주는 것도 넣자. 뭔가 감이 안온다. 막대그래프를 쓸까?」)
 * 막대 = 한 능력치를 올릴 수 있는 책 수(economy.js 의 bookMax)만큼의 칸. 한 권에 한 칸. 나오는 곳: 책 고르기(town.js 의 shelf) · 읽은 순간(book) · 현황판 옆 「책」 단추(sheet) · 가진 땅 창(chips, holdings.js)
 * 능력치의 이름 · 부호는 town.js 의 UP, 숫자는 모두 economy.js. 모양은 css/reads.css
 */
(function (root) {
  const CM = root.CM, E = CM.economy, D = document, esc = CM.cards.esc, T = () => CM.town, pct = (v) => Math.round(v * 1000) / 10 + "%";
  const stat = (id) => E.books[id][1], know = (id) => !!(E.books[id] && E.bookUp[E.books[id][1]]);
  const count = (s, seat, u) => Math.round(CM.engine.gain(s, seat, u) / E.bookUp[u]), sum = (u, n) => (n ? T().UP[u][1] : "") + pct(E.bookUp[u] * n);
  // on 찬 칸 · add 이제 찰 칸(next 고르기 전 · new 방금 읽음)
  const bar = (n, add = "") => `<span class="rdb" role="img" aria-label="${E.bookMax}칸 가운데 ${n}칸">${Array.from({ length: E.bookMax }, (_, i) => `<u class="${i < n - (add === "new" ? 1 : 0) ? "on" : i === n - 1 && add === "new" ? "on new" : i === n && add === "next" ? "next" : ""}"></u>`).join("")}</span>`;
  const GO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M12.500 5.500L19 12l-6.500 6.500"/></svg>';
  const step = (u, n) => `<span class="rdv">${n > 1 ? `<small>${sum(u, n - 1)}</small>${GO}` : ""}<em>${sum(u, n)}</em></span>`; // 전 → 지금
  // 퍼센트가 무슨 뜻인지 한 줄로. 돈은 10,000원으로 셈해 보여 줌
  const won = (v) => Math.round(v).toLocaleString("ko-KR") + "원", A = 10000, MEAN = {
    aim: (v) => `100번 굴리면 ${Math.round(v * 100)}번 더 노린 숫자가 나와요`, more: (v) => `100번 중 ${Math.round(v * 100)}번은 한 번 더 굴려요`,
    land: (v) => `${won(A)} 가게를 ${won(A * (1 - v))}에 사요`, build: (v) => `${won(A)} 공사를 ${won(A * (1 - v))}에 해요`,
    take: (v) => `${won(A)} 받을 때 ${won(A * (1 + v))} 받아요`, give: (v) => `${won(A)} 낼 때 ${won(A * (1 - v))}만 내요`,
    salary: (v) => `용돈 ${won(A * 5)}이 ${won(A * 5 * (1 + v))}이 돼요`, deal: (v) => `${won(A)} 인수를 ${won(A * (1 - v))}에 해요`, sold: (v) => `${won(A)} 받을 때 ${won(A * (1 + v))} 받아요`,
    play: (v) => `성공하는 자리가 ${pct(v)} 넓어져요`, claw: (v) => `희귀 이상 인형이 ${pct(v)} 더 잘 나와요`, gym: (v) => `상금 ${won(A)}이 ${won(A * (1 + v))}이 돼요`,
    mark: (v) => `랜드마크에서 ${won(A)} 대신 ${won(A * (1 + v))} 받아요`, gold: (v) => `캡슐 100번 중 ${Math.round(v * 100)}번은 꼭 황금 캡슐이에요`, ward: (v) => `빌런이 10번 오면 ${Math.round(v * 10)}번은 막아요`,
  };
  const mean = (u, n) => (MEAN[u] ? MEAN[u](E.bookUp[u] * n) : "");
  const have = (s, seat) => Object.keys(T().UP).filter((u) => E.bookUp && E.bookUp[u]).map((u) => [u, count(s, seat, u)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const row = ([u, n]) => `<li><span>${T().UP[u][0]}</span><b>${sum(u, n)}</b>${bar(n)}</li>`;
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.500C9.500 4.800 6.500 4.500 3.500 5v13.500c3-.5 6-.2 8.500 1.500 2.500-1.700 5.500-2 8.500-1.500V5c-3-.5-6-.2-8.500 1.500zM12 6.500V20"/></svg>';

  // 책 고르기에서 표지 아래: 읽으면 몇 칸째가 되는지
  const offer = (s, id) => { const u = stat(id), n = count(s, s.turn, u); return `<b>${T().UP[u][0]}</b>${step(u, n + 1)}${bar(n, "next")}`; };

  // 읽은 순간. o = { s 읽은 뒤의 판, p 자리, id, mine, name, color, ms, snd }. 누르면 바로 넘어감
  async function read(o) {
    const u = stat(o.id), n = count(o.s, o.p, u), rest = have(o.s, o.p).filter((x) => x[0] !== u), b = D.createElement("div"); b.className = "tb rdm"; b.style.setProperty("--c", o.color); b.setAttribute("role", "status");
    b.innerHTML = `<div><span class="sf__b">${T().glow(o.id)}${T().cover(o.id)}</span><section><small>${o.mine ? "" : `${esc(o.name)} · `}${esc(T().name(o.id))}</small><h2>${T().UP[u][0]}</h2>${step(u, n)}${bar(n, "new")}<p>${n >= E.bookMax ? "이 능력치는 끝까지 다 올렸어요!" : mean(u, n)}</p>${rest.length ? `<ul>${rest.slice(0, rest.length > 4 ? 3 : 4).map(row).join("")}</ul>${rest.length > 4 ? `<small>그 밖에 ${rest.length - 3}가지 더</small>` : ""}` : ""}</section></div>`;
    D.body.append(b); const t = setTimeout(() => o.snd(n >= E.bookMax ? "gold" : "good", .5), 420);
    await Promise.race([new Promise((r) => setTimeout(r, o.ms)), new Promise((r) => b.addEventListener("click", r, { once: true }))]); clearTimeout(t); b.classList.add("is-out"); setTimeout(() => b.remove(), 220);
  }

  // 현황판 옆 「책」 단추와 그 창. 상대 차례에도 열림
  const button = (s, seat) => { const n = (s.players[seat].books || []).filter(know).length; return n ? `<button data-books="${seat}" aria-label="읽은 책 ${n}권, 오른 능력치 보기"><i class="im is-book">${ICON}</i><b>책 ${n}</b></button>` : ""; };
  function sheet(s, seat) {
    const ids = s.players[seat].books.filter(know);
    return `<article class="cs rdl"><header><h2>책으로 오른 능력치</h2><small>읽은 책 ${ids.length}권 · 한 능력치에 ${E.bookMax}권까지</small><button class="bt" data-x>닫기</button></header><ul style="--n:${Math.min(2, have(s, seat).length)}">${have(s, seat).map(([u, n]) => `<li>${T().cover(ids.find((x) => stat(x) === u))}<div><p><span>${T().UP[u][0]}</span><b>${sum(u, n)}</b></p>${bar(n)}<small>${mean(u, n)}</small></div></li>`).join("")}</ul></article>`;
  }
  const chips = (s, seat) => { const a = have(s, seat); return a.length ? `<ul class="bk__up" aria-label="책으로 오른 능력치">${a.map(row).join("")}</ul>` : ""; };
  CM.reads = { offer, read, button, sheet, chips, count };
})(globalThis);
