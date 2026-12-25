/**
 * CREW MARBLE — 끝난 경기의 기록 한 줄(순수 함수). marble/log/{uid}/{경기 id} 에 참가한 사람마다 같은 내용을 한 번 씀
 * { at, t0 시작, mode, team, why 승리 유형, rounds, odd 누가 기권한 경기(전적에 세지 않음), ver 규칙 버전, ops 서버가 처리한 수, out 화면에 내려보낸 글자 수, me 내 자리,
 *   p: [{ n 이름, c 캐릭터, com 컴퓨터 난이도, s 편, w 총자산, land 지역 수, mark 랜드마크 수, dead, win, u 사람 구분값 }] }
 * 숫자(승률 · 상대 전적)는 저장하지 않고 화면(records.js)이 이 줄들로 계산. 다 함께 그만둔 경기는 기록하지 않음
 */
const G = require("./engine.js");
function score(r, now) {
  const g = r.game, w = g.win; if (!w) return null;
  const p = g.players.map((x, k) => { const own = G.tilesOf(g, k), u = (r.ids || [])[k]; return Object.assign({ n: x.name, c: x.char || "", s: x.team, w: w.worth[k], land: own.length, mark: own.filter((i) => g.own[i].lv === 4).length, dead: !x.alive, win: w.seats.includes(k) }, x.kind === "com" ? { com: x.level } : {}, u ? { u } : {}); });
  const one = { at: now, t0: r.t0 || g.at, mode: g.opt.mode, team: g.opt.team, why: w.why, rounds: g.round, odd: !!r.odd, ver: r.ver || "", ops: r.ops || 0, out: r.out || 0, p }, all = {};
  (r.ids || []).forEach((u, k) => { if (u) all[u] = Object.assign({ me: k }, one); });
  return { id: r.code + "-" + g.id, all };
}
module.exports = { score };
