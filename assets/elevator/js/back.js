/**
 * 심야 승강기 — 두고 온 사람이 귀신으로 돌아옴(기획팀 9, 콜린스 2026-12-31 「근데 문을 닫으면 다 막을수있으니 그런 긴장감이 덜한건가?」 → 「가 해」)
 * 진짜 주민을 두고 닫으면 그 사람이 2~5번 뒤에 서는 층에 다시 옴. 단서는 하나: 아까 두고 온 그 얼굴. 진짜는 한 판에 한 번만 나오므로 다시 오면 언제나 귀신
 *   그 층에 주민이 혼자 오면 바로 뒤에 붙어 오고(:tail, 주민만 태우고 닫아야 함), 아무도 안 오는 층이면 혼자 걸어옴. 주민은 빼지 않으므로 두고 올수록 위험한 층이 늘어남. 둘 자리가 없을 때만 주민인 척하는 귀신 하나와 바꿈
 *   변신은 js/turn.js 그대로(멈추지 않고, 변하기 시작해 문턱까지 2.1초 이상). 막으면 창 앞에서 가만히 이쪽을 봄(bang.js 의 WATCH)
 * 학생 · 강아지 주민 · 노인 · 경비원처럼 귀신으로 쓰지 않거나 변한 얼굴 그림이 없는 주민(FACE 에 없는 사람)을 두고 오면 얼굴 없는 회사원이 대신 옴
 * 자리는 층 표 · 두고 온 층 · 이름으로만 정함(Math.random 도 화면 크기도 쓰지 않음). 함께 하기의 두 휴대폰에서 같고, 어긋나 다시 시작해도 g.back 으로 되살아남
 */
window.EV = window.EV || {};
EV.back = (function () {
  /* 돌아올 수 있는 주민: 변한 얼굴(img/who). 비어 있으면 turn.js 가 정함(이름-z · 단계 그림). 첼로 연주자 · 간호사는 변한 얼굴 그림이 생기면 여기에 한 칸씩(코드로 그늘지게 한 눈은 선글라스처럼 보여 안 씀) */
  const FACE = { park: "park-x", hood: "hood-x", jogger: "", mover: "" }, LOOK = { park: "noface", jogger: "blank" };
  const CUE = ["ring", "cut", "snuff", "slit", "pane", "pinch", "clue", "lit", "red", "dark"];          // 다른 연출이 이미 잡힌 층은 피함
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
  /** 이 층에 둘 수 있으면 층에 넣을 글자. 뒤에 붙을 때 앞 주민은 그냥 걸어오게 바꿈. swap: 자리가 없을 때만, 주민인 척하는 귀신 하나를 두고 온 사람으로 바꿈 */
  function slot(f, who, swap) {
    if (!f || CUE.some((k) => f[k]) || f.some((x) => x.includes("ret-"))) return null; const id = who in FACE ? "ret-" + who : "noface", n = f.length - 1; if (!n && /^E:?$/.test(f[0])) return ["M:" + id];
    if (swap) { const G = !n && EV.deal.GHOST[f[0].split(":")[1]]; return G && f[0][0] === "M" && G.kind === "as" ? ["M:" + id] : null; }
    const m = /^H:(\w+)(:(sil|heel|near|far|turn|legs|lurk|linger))?$/.exec(f[n]); if (!m || m[1] === who || /^(walker|hat|carry|parcel|case|doyun)$/.test(m[1]) || (id === "noface" && m[1] === "park")) return null;
    return f.slice(0, n).every((x) => /^(H:\w+|P:.*|D:.*)$/.test(x)) ? [...f.slice(0, n), "H:" + m[1], `M:${id}:tail`] : null;
  }
  /** i 번째 층에 who 를 두고 옴 → 돌아올 자리를 정해 층 표에 넣고 { 층: 글자들 } 을 돌려줌. 남은 층에 자리가 없으면 null */
  function add(list, i, who) {
    const FAR = EV.EASY.L.back.far, free = (a, b, w) => { const o = []; for (let j = a; j <= b && j < list.length - 1; j++) if (slot(list[j], who, w)) o.push([j, w]); return o; }, near = i + FAR[1], end = list.length; let c = free(i + FAR[0], near);
    if (!c.length) c = free(near + 1, near + 2).slice(0, 1); if (!c.length) c = free(i + FAR[0], near, true); if (!c.length) c = free(near + 1, end).slice(0, 1); if (!c.length) return null;
    const [j, w] = c[hash(who + i + list.map((f) => f.join()).join("|")) % c.length], to = slot(list[j], who, w); put(list, { [j]: to }); return { [j]: to };
  }
  /** 난이도의 back.times 번까지: 돌아온 뒤에 또 옴 */
  function come(list, i, who) { const o = {}; for (let n = 0, at = i; n < EV.EASY.L.back.times; n++) { const a = add(list, at, who); if (!a) break; Object.assign(o, a); at = +Object.keys(a)[0]; } return o; }
  const put = (list, o) => { for (const j in o || {}) if (list[j]) list[j].splice(0, list[j].length, ...o[j]); };
  return { add: come, put, FACE, LOOK };
})();
