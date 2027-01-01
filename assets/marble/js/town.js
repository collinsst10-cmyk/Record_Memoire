/**
 * CREW MARBLE — 용원 맵의 동부도서관: 책(book · 이름과 능력 글). 헬스 404 는 gym.js 가 여기에 더함. 규칙과 숫자는 economy.js 의 books, 진행은 engine.js. 모양은 css/town.css
 */
(function (root) {
  const CM = root.CM, A = CM.assets, E = CM.economy, M = (n) => CM.money(n), esc = CM.cards.esc, D = document, half = (v) => (v === .5 ? "반값" : `${Math.round((1 - v) * 100)}% 할인`);
  const BOOKS = {
    comic: ["만화책", "주사위를 바로 한 번 더 굴려요"],
    econ: ["경제책", `다음에 사는 땅이 ${half(E.books.econ)}이에요`],
    sci: ["과학책", `다음에 짓는 건물이 ${half(E.books.sci)}이에요`],
    math: ["수학책", `다음에 받는 통행료가 ${E.books.math}배예요`],
    hero: ["위인전", "다음에 낼 통행료를 안 내요"],
  };
  const pic = (id) => `town/${id}.webp?v=1`, name = (id) => BOOKS[id][0];
  // 책 한 권이 펼쳐 나와 능력을 알림. 누르면 바로 넘어감
  async function book(o) { // o = { id, who, color, ms }
    const b = D.createElement("div"); b.className = "tb"; b.style.setProperty("--c", o.color);
    b.innerHTML = `<div><img src="${pic(o.id)}" alt=""><p><small>${esc(o.who)}</small><b>${name(o.id)}</b><span>${BOOKS[o.id][1]}</span></p></div>`; D.body.append(b);
    await Promise.race([new Promise((r) => setTimeout(r, o.ms)), new Promise((r) => b.addEventListener("click", r, { once: true }))]); b.classList.add("is-out"); setTimeout(() => b.remove(), 220);
  }
  CM.town = { BOOKS, book, name, pic };
})(globalThis);
