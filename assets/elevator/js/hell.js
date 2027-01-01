/**
 * 심야 승강기 — 헬의 층 구성(기획팀 13, 콜린스 2026-12-31 「더 복잡한 상황이 나오게」 · 「3, 4번은 헬」 · 「헬도 만들어」)
 * 뽑아 둔 층 표(js/deal.js)에서 한 사람만 걸어오는 층 가운데 자리를 골라 표시함. 표시한 층에는 다른 연출(등 꺼짐 · 얼굴 반쪽 · 손가락 · 벨 · 뻑뻑한 문 · 돌아오는 사람)을 겹치지 않음
 *   f.dark  불 꺼진 층(화면팀 23) 진짜 하나 · 귀신 하나     f.lie  믿었던 단서가 거짓인 층(기획팀 14) 주민 하나 · 귀신 하나 · 주민 둘
 *   f.both  "hatch" · "box"  복도에서 걸어오는 동안 등 뒤에서 승강기 안 이벤트가 같이 남(game.js 의 amid). 진짜 하나 · 귀신 하나라 이것이 답을 알려 주지 않음
 * 귀신 둘이 겹쳐 오는 층은 deal.js 의 gang, 두고 온 사람이 같이 돌아오는 층은 back.js 의 gang
 * 무작위는 Math.random 만, 화면 크기는 쓰지 않음(함께 하기에서 두 휴대폰이 같음)
 */
window.EV = window.EV || {};
EV.hell = (function () {
  const AS = /^(noface|grin|dup|mask|nunas)$/, ODD = /^(hat|carry|walker|nun|parcel|case|granny|grandpa)$/;          // ODD 단서가 거짓일 수 없거나(든 것 · 모자 · 강아지) 이미 달라 보이는 주민. 불 꺼진 층의 귀신은 거기서 새로 정해지므로 이름은 아무거나
  /** 맡길 자리 [무엇, H 주민 · M 귀신 · P 주민 둘]. 층은 deal.js 가 뽑을 때 미리 떼어 둠 */
  const roles = (L) => [...["M", "H"].slice(0, L.both).map((k) => ["both", k]), ...["H", "M"].slice(0, L.dark).map((k) => ["dark", k]), ...["M", "H", "P"].slice(0, L.lie).map((k) => ["lie", k])];
  const may = (kind, what, x) => (kind === "M" ? (what === "dark" ? !AS.test(x) && !/^(arm|bend|hand|back)$/.test(x) && EV.deal.GHOST[x].kind === "as" && !EV.deal.GHOST[x].tail : (what === "lie" ? /^(arm|bend)$/ : AS).test(x)) : !(what === "dark" ? /^(hat|carry|walker)$/ : ODD).test(x));
  /** 이 층들과 겹쳐 오는 둘에 필요한 귀신을 앞으로: AS 넷, 단서가 거짓일 귀신 하나, 주민 뒤에 올 하나. 나머지는 뽑힌 순서 그대로 */
  function front(keys) { const a = keys.filter((k) => AS.test(k)).slice(0, 4), b = keys.filter((k) => /^(arm|bend)$/.test(k)).slice(0, 1), c = keys.filter((k) => !a.includes(k) && (EV.deal.GHOST[k] || {}).duo).slice(0, 1), top = [...a, ...b, ...c]; return top.concat(keys.filter((k) => !top.includes(k))); }
  /** 뽑힌 자리(r.roles)를 층 표에 적음. 천장이 뚫리는 판에는 뚜껑을 넣지 않음 */
  function plan(list, at = []) {
    const kinds = Math.random() < .5 ? ["hatch", "box"] : ["box", "hatch"]; if (list.flat().some((x) => /:breakceil$/.test(x))) kinds.fill("box"); let n = 0;
    list.forEach((f, i) => { const w = at[i]; if (w) { f[w] = w === "both" ? kinds[n++ % 2] : true; f.hell = true; } if (/^M:\w+:with$/.test(f[f.length - 1])) f.hell = true; });
  }
  return { plan, roles, may, front };
})();
