/**
 * CREW MARBLE — 용원 맵의 동부도서관: 책(book · 이름과 능력 글). 헬스 404 는 gym.js 가 여기에 더함. 규칙과 숫자는 economy.js 의 books, 진행은 engine.js. 모양은 css/town.css
 */
(function (root) {
  const CM = root.CM, E = CM.economy, esc = CM.cards.esc, D = document;
  // 책 제목 · 오르는 능력치 · 부호 · 표지 색(바탕, 제목). 표지 그림이 오면 COVER 에 주소만 적을 것(2:3, 글자 없이 · 제목은 여기서 얹음)
  const BOOKS = {
    rabbit: ["토끼와 거북이", "주사위 성공률", "+", "#2f8f57", "#fff6cf"],
    heungbu: ["흥부와 놀부", "가게 살 때", "−", "#d98a1e", "#fff8e2"],
    pigs: ["아기 돼지 삼 형제", "건축비", "−", "#d9607f", "#fff3f0"],
    goblin: ["도깨비방망이", "받는 통행료", "+", "#6a4bb5", "#ffe9a6"],
    hong: ["홍길동전", "내는 통행료", "−", "#2c64b8", "#fff3d6"],
  };
  const COVER = {};
  const pct = (v) => Math.round(v * 1000) / 10 + "%", name = (id) => (BOOKS[id] || [""])[0], up = (id, v = E.books[id]) => `${BOOKS[id][1]} ${BOOKS[id][2]}${pct(v)}`;
  const cover = (id) => { const b = BOOKS[id]; return `<div class="tb__c" style="--b:${b[3]};--t:${b[4]}${COVER[id] ? `;background-image:url(${COVER[id]})` : ""}"><b>${b[0].replace("방망이", " 방망이").split(" ").map((x) => `<i>${x}</i>`).join(" ")}</b></div>`; };
  // 지금까지 오른 능력치: [[이름, +6%]] — 현황판을 누르면 보임(holdings.js)
  const gains = (s, seat) => Object.keys(BOOKS).map((id) => [id, CM.engine.gain(s, seat, id)]).filter((x) => x[1]).map(([id, v]) => [BOOKS[id][1], BOOKS[id][2] + pct(v)]);
  // 책 한 권이 나오고 오른 능력치가 크게 뜸. 누르면 바로 넘어감
  async function book(o) { // o = { id, sum 지금까지 합, who, color, ms }
    const b = D.createElement("div"), k = BOOKS[o.id], more = o.sum > E.books[o.id] + 1e-6; b.className = "tb"; b.style.setProperty("--c", o.color); b.setAttribute("role", "status");
    b.innerHTML = `<div>${cover(o.id)}<p><small>${esc(o.who)} · ${k[0]}</small><b>${k[1]}<em>${k[2]}${pct(E.books[o.id])}!</em></b>${more ? `<span>모두 더해 ${k[2]}${pct(o.sum)}</span>` : "<span>경기가 끝날 때까지 남아요</span>"}</p></div>`; D.body.append(b);
    await Promise.race([new Promise((r) => setTimeout(r, o.ms)), new Promise((r) => b.addEventListener("click", r, { once: true }))]); b.classList.add("is-out"); setTimeout(() => b.remove(), 220);
  }
  CM.town = { BOOKS, book, name, up, gains, cover };
})(globalThis);
