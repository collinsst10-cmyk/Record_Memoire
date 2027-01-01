// 복사본 — 고치지 말 것. 원본: assets/marble/js/pack.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 밸런스 숫자 묶음(규칙 버전). 경기를 시작할 때의 숫자를 끝까지 쓰게 함
 * economy.js · characters.js · chance.js 의 숫자를 통째로 읽어 지문(ver)을 만듦 — 숫자를 하나라도 바꾸면 ver 가 저절로 달라짐
 * 온라인: 방은 ver 만 갖고 있고 묶음은 marble/cfg/{ver} 에 한 번 저장. 서버와 화면은 그 방을 다루기 전에 use(ver)
 *   모르는 ver 면 need 오류 → 저장된 묶음을 읽어 learn(ver, 글자) 한 뒤 다시. 진행 중인 경기는 새 배포의 숫자를 쓰지 않음
 * 규칙 코드 자체가 바뀌는 것은 막지 못함 — 진행 방식이 달라지는 배포는 진행 중인 방이 없을 때 할 것
 */
(function (root) {
  const node = typeof module === "object" && module.exports, need = (n) => (node ? require("./" + n + ".js") : root.CM[n]);
  const E = need("economy"), CH = need("characters"), C = need("chance");
  const read = () => JSON.stringify({ economy: E, chars: CH.CHARS, clubs: CH.CLUBS, charRule: CH.RULE, cards: C.CARDS });
  const plain = (v) => v && typeof v === "object" && !Array.isArray(v);
  function put(to, from) { // 다른 파일이 들고 있는 객체 그대로 안의 값만 바꿈(함수는 남음)
    if (Array.isArray(to)) { to.splice(0, to.length, ...from); return; }
    Object.keys(from).forEach((k) => { if (plain(from[k]) && plain(to[k])) put(to[k], from[k]); else to[k] = from[k]; });
    Object.keys(to).forEach((k) => { if (!(k in from) && typeof to[k] !== "function") delete to[k]; });
  }
  function mark(text) { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; } return "r" + (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  const base = read(), ver = mark(base), known = { [ver]: base }; let now = ver;
  function use(v) {
    v = v || ver; if (v === now) return; const t = known[v]; if (!t) throw Object.assign(new Error("이 경기의 규칙 버전을 불러와야 해요."), { code: "need", ver: v });
    const o = JSON.parse(t); put(E, o.economy); put(CH.CHARS, o.chars); put(CH.CLUBS, o.clubs || CH.CLUBS); put(CH.RULE, o.charRule); put(C.CARDS, o.cards); now = v;
  }
  function learn(v, text) { if (mark(String(text)) !== v) throw Object.assign(new Error("규칙 버전이 맞지 않아요."), { code: "badver" }); known[v] = text; }
  const X = { ver, base, use, learn, has: (v) => !!known[v], get now() { return now; } };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).pack = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
