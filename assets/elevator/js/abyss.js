/**
 * 심야 승강기 — 심연(헬 다음 난이도)의 1층 장면(기획팀 15, 기획: 프로젝트 폴더 elevator/plan/심연.md). 콜린스 2027-01-01 「둘 다 추천대로. 1층 장면부터 만들어」
 * 1층에 닿아 도착음이 나고 복도가 밝아짐 → 문이 열리려다 걸림 → 복도 등이 먼 쪽부터 꺼짐 → 덜컹 → 층 숫자가 꺼지고 화살표만 흐르며 계속 내려감
 * 글 · 새 그림 · 새 소리 없음. 아직 난이도로는 고를 수 없음. localhost 에서 EV.debug.ground() 로 봄
 * 값은 모두 시작값(초). 무작위를 쓰지 않아 함께 하기에서도 두 휴대폰이 같음
 */
window.EV = window.EV || {};
EV.abyss = (function () {
  const T = {
    hall: "h40", ride: 3.2,                       // 1층 복도 · 2층에서 내려오는 초
    warm: 1, hope: 1.9, catch: [.028, 1.1],       // 복도가 밝아지는 초 · 밝은 복도를 보고 기다리는 초 · 문이 벌어지다 걸리는 틈(0~1)과 그 길이(초)
    still: 1.3, lamp: [.62, .54, .46, .4, .34],   // 걸린 뒤의 정적 · 등이 하나씩 꺼지는 사이
    dark: 1.1, flick: [.09, .12, .07], off: .9,   // 다 꺼진 뒤 · 숫자가 깜박이는 사이 · 숫자가 꺼진 채 멈춰 있는 초
    down: { n: 5, d: 13 },                        // 지하로 지나가는 층 수 · 초
  };
  /* 지하로 지나가는 층의 등(가까운 등 → 먼 등 · 비상구). 내려갈수록 어두워지고 마지막은 캄캄함 */
  const DEEP = [null, [.05, .2, .35, .5, .6, .8], [0, .08, .2, .3, .45, .7], [0, 0, .08, .16, .3, .6], [0, 0, 0, 0, .12, .5], [0, 0, 0, 0, 0, 0]];
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /* ---------- 지하 층(콜린스 2027-01-01 「좋아. 지하 층 만들어」) ----------
   * 층 숫자는 꺼진 채라 몇 층 남았는지 모름. 두고 온 주민들이 문 앞에 옴. 덮치는 것과, 유리를 가볍게 두드리기만 하는 것이 섞임
   *   tap  두드리기만 함: 내려가는 동안부터 작은 「톡, 톡」이 들리고, 닿으면 닫힌 문 너머에 이미 서서 한 손으로 유리를 두드림. 문이 열리면 손을 내리고 가만히 봄. 닫으면 다시 두드림. 절대 안 덮침. 얼굴은 살아 있을 때 그대로
   *   take 덮침: 두드리는 소리가 없음. 문이 열린 뒤 멀리서 걸어와 문 앞에서 변함(js/back.js 의 ret). 멈추지 않음. 헬의 마지막 빠르기
   * 첫 층과 셋째 층은 tap 뿐이라 두 번은 안 덮치는 것을 먼저 겪음. 맨 아래(다음 단계)의 단서가 됨 */
  const FLOORS = [{ tap: 1, hall: "h01", n: 2, d: 6 }, { take: 1, hall: "h05", n: 3, d: 7.5 }, { tap: 2, hall: "h10", n: 2, d: 6.5 }, { take: 1, hall: "h15", n: 4, d: 8 }, { tap: 1, take: 1, hall: "h06", n: 2, d: 6 }, { take: 2, hall: "h33", n: 3, d: 7 }];
  const LAMP = [.5, .34, .2, .12, .08, .05, .45], GLOOM = .6;          // 지하 복도의 등(가까운 등 → 먼 등 · 비상구)
  const KNOCK = { every: 2.3, at: [0, .36], v: .34, far: .14, early: 2.4, still: 3, hand: .5, stay: 5 };          // 한 번에 두 번씩 · 사이(초) · 세기 · 내려가는 동안의 세기와 도착 몇 초 전부터 · 도착해서 문이 열릴 때까지 · 손을 내리는 초 · 문이 저절로 닫힐 때까지
  const TAP = ["nurse", "tall", "guard", "grandpa", "granny"], TAKE = ["park", "hood", "jogger", "mover"];          // 학생 · 강아지 주민 · 짐이 큰 주민은 나오지 않음. jogger · mover 는 두고 왔을 때만
  /** 누가 오는지: 이번 판에 두고 온 사람부터, 모자라면 태우지 않은 사람. 층마다 { tap: [이름], take: [괴물 이름] }. 한 층에 같은 사람이 둘 오지 않음 */
  function cast(left, aboard) {
    const was = (L) => [...new Set(left.filter((h) => L.includes(h)))], P = was(TAP), K = was(TAKE); for (const h of TAP) if (P.length < 3 && !P.includes(h) && !aboard.includes(h)) P.push(h); for (const h of TAP) if (P.length < 2 && !P.includes(h)) P.push(h);
    for (const h of ["park", "hood"]) if (K.length < 2 && !K.includes(h) && !aboard.includes(h)) K.push(h); const M = K.map((h) => "ret-" + h); if (M.length < 2) M.push("noface"); let i = 0, j = 0;
    return FLOORS.map((f) => Object.assign({}, f, { tap: Array.from({ length: f.tap || 0 }, () => P[i++ % P.length]), take: Array.from({ length: Math.min(f.take || 0, M.length) }, () => M[j++ % M.length]).sort((a, b) => /jogger|mover/.test(b) - /jogger|mover/.test(a)) }));          // 단계로 변하는 두 사람은 앞에(js/back.js gang 과 같음)
  }
  /** 한 손으로 유리를 두드리는 몸짓. s 손(0 왼 · 1 오른), t 두드리기 시작한 뒤의 초, up 0~1 손을 든 정도. 유리에 닿는 순간이면 true. 가벼워서 손자국은 안 남음 */
  function knock(f, t, up, s) {
    const u = ((t % KNOCK.every) + KNOCK.every) % KNOCK.every; let d = 9, n = 0; for (const a of KNOCK.at) { if (u >= a) { d = u - a; n++; } } const next = KNOCK.at.map((a) => (a > u ? a - u : a + KNOCK.every - u)).reduce((a, b) => Math.min(a, b)), off = d < .07 ? 0 : Math.max(.35, 1 - Math.exp(-(d - .07) * 9)) * (1 - ss((.09 - next) / .09));
    f.tilt = .05 * (s ? 1 : -1); f.breath = .008 * Math.sin(t * 1.6); EV.fx.hands(f, up, { off: [off, off], k: .12 });
    if (f.palms) { delete f.palms[1 - s]; f.palms[s].on = false; f.noArm = s + 1; } const k = Math.floor(t / KNOCK.every) * KNOCK.at.length + n, hit = t >= 0 && k !== f.knocks; f.knocks = k; return hit && up >= 1;
  }
  return { T, DEEP, ss, FLOORS, LAMP, GLOOM, KNOCK, cast, knock };
})();
