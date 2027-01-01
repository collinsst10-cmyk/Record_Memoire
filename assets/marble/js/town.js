/**
 * CREW MARBLE — 용원 맵의 동부도서관: 책(book · 이름과 능력 글). 헬스 404 는 gym.js 가 여기에 더함. 규칙과 숫자는 economy.js 의 books, 진행은 engine.js. 모양은 css/town.css
 */
(function (root) {
  const CM = root.CM, E = CM.economy, esc = CM.cards.esc, D = document;
  // 능력치의 이름과 부호. 책 제목 · 표지는 economy.js 의 books(표지 그림은 2:3, 글자 없이 · 제목은 여기서 얹음)
  const UP = { aim: ["주사위 성공률", "+"], land: ["가게 살 때", "−"], build: ["건축비", "−"], take: ["받는 통행료", "+"], give: ["내는 통행료", "−"] };
  const pct = (v) => Math.round(v * 1000) / 10 + "%", of = (id) => E.books[id] || ["책", "aim", "#2c64b8"], name = (id) => of(id)[0], up = (id) => { const u = of(id)[1]; return `${UP[u][0]} ${UP[u][1]}${pct(E.bookUp[u])}`; };
  const cover = (id) => { const b = of(id), n = Math.max(...b[0].split(" ").map((x) => x.length)); return `<div class="tb__c" style="--b:${b[2]};--n:${Math.max(4, n)}${b[3] ? `;background-image:url(${b[3]})` : ""}"><b>${b[0].split(" ").map((x) => `<i>${esc(x)}</i>`).join(" ")}</b></div>`; };
  // 지금까지 오른 능력치: [[이름, +6%]] — 현황판을 누르면 보임(holdings.js)
  const gains = (s, seat) => Object.keys(UP).map((u) => [UP[u], CM.engine.gain(s, seat, u)]).filter((x) => x[1]).map(([u, v]) => [u[0], u[1] + pct(v)]);
  // 책 한 권이 나오고 오른 능력치가 크게 뜸. 누르면 바로 넘어감
  async function book(o) { // o = { id, sum 지금까지 합, who, color, ms }
    const b = D.createElement("div"), [, u] = of(o.id), k = UP[u], v = E.bookUp[u], more = o.sum > v + 1e-6; b.className = "tb"; b.style.setProperty("--c", o.color); b.setAttribute("role", "status");
    b.innerHTML = `<div>${cover(o.id)}<p><small>${esc(o.who)} · ${esc(name(o.id))}</small><b>${k[0]}<em>${k[1]}${pct(v)}!</em></b>${more ? `<span>모두 더해 ${k[1]}${pct(o.sum)}</span>` : "<span>경기가 끝날 때까지 남아요</span>"}</p></div>`; D.body.append(b);
    await Promise.race([new Promise((r) => setTimeout(r, o.ms)), new Promise((r) => b.addEventListener("click", r, { once: true }))]); b.classList.add("is-out"); setTimeout(() => b.remove(), 220);
  }
  CM.town = { book, name, up, gains, cover };
})(globalThis);
