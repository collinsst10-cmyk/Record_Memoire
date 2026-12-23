/**
 * 조안코안 › 도안 보기 › AI 추천 — 수세미 도안 (코바늘)
 * ---------------------------------------------------------
 * 모두 여기서 새로 계산해 만든 도안. 단마다 「앞단에서 쓰는 코 수 = 앞단 코 수」 를 확인하고(어긋나면 오류),
 * 글로 쓴 코 수 · 그림 · 도안 칸이 모두 같은 숫자에서 나옴. 시험: scripts/test-knit-ai.js
 *   disc()  둥근 수세미(동물 얼굴 · 과일 · 꽃)     poly() 각진 수세미(네모 · 육각)
 *   sil()   모양 수세미(단마다 칸 수를 줄이고 늘림) — 칸 도안이라 「칸 세기」로 뜰 수 있음
 */
(function (root) {
  const JJ = (root.JJ = root.JJ || {});
  const C = { 빨강: "d5535a", 진빨강: "b83b45", 분홍: "f0a9b8", 진분홍: "dd7a94", 연분홍: "f9d5dc", 주황: "ef9a52", 살구: "f7c79e", 노랑: "f6d35f", 연노랑: "fbeaa6", 크림: "fbf3dc", 흰색: "ffffff",
    연두: "b7d583", 초록: "78ab65", 진초록: "4c7d52", 민트: "a9ddcb", 하늘: "a8c6e7", 파랑: "5f8fc9", 네이비: "1f3a5f", 연보라: "d3c3ea", 보라: "9a7cc0", 진보라: "6a4f91", 베이지: "e6d3b3", 연갈색: "cfa377", 갈색: "9c6b45", 진갈색: "6b4630", 회색: "b5b9bf", 진회색: "7c828b", 검정: "33343a", 금색: "d9b25a" };
  const col = (n) => { if (!C[n]) throw new Error("없는 색: " + n); return C[n]; };
  const out = [];
  const ck = (ok, why) => { if (!ok) throw new Error(why); };

  /* ---------- 코 계산 ---------- */
  // [이름, 앞단에서 쓰는 코, 새로 생기는 코]
  const K = {
    sc: { n: "짧은뜨기", h: 0.55, base: 6, ch: 1 }, hdc: { n: "긴뜨기", h: 0.8, base: 8, ch: 2 }, dc: { n: "한길긴뜨기", h: 1.15, base: 12, ch: 3 },
  };
  // 한 단: (앞쪽 코 a 코 + 한 코에 2코) × 반복. 쓰는 코 · 생기는 코를 앞단과 맞춰 봄
  function incRound(prev, times, k) {
    const a = prev / times - 1;
    ck(Number.isInteger(a) && a >= 0, `늘림이 나누어떨어지지 않음 ${prev}/${times}`);
    return { n: prev + times, text: a ? `(${k.n} ${a}코, 한 코에 2코) × ${times}번` : `모든 코에 ${k.n} 2코씩` };
  }
  const hang = (c, n = 14) => `실을 끊지 않고 사슬 ${n}코를 뜬 뒤 시작한 코에 빼뜨기해서 걸이 고리를 만들고 실을 정리해요.${c ? ` (${c})` : ""}`;
  const NEED = (cols, hook = "모사용 코바늘 5/0호 (3.0mm)") => [["실", `수세미 실 (폴리에스터 반짝이 실) — ${cols.join(" · ")}`], ["바늘", hook], ["그 밖에", "돗바늘 · 가위"]];

  /* ---------- 둥근 수세미 ---------- */
  // o: { id, n, c(소분류), st, rings: [색 이름…], back, extra: [{h, xs}], pic, edge }
  function discRounds(st, rings) {
    const k = K[st], xs = [], counts = [];
    let n = k.base;
    rings.forEach((c, i) => {
      const swap = i && rings[i - 1] !== c ? `${c} 실로 바꿔 ` : "";
      if (!i) xs.push(`1단 (${c}): 매직링에 ${st === "sc" ? "" : `기둥코 사슬 ${k.ch}코를 세우고 `}${k.n} ${n}코 → ${n}코${st === "sc" ? "" : " (기둥코도 1코로 셈)"}`);
      else { const r = incRound(n, k.base, k); n = r.n; xs.push(`${i + 1}단: ${swap}${r.text} → ${n}코`); }
      ck(n === k.base * (i + 1), "둥근 단 코 수");
      counts.push(n);
    });
    xs.push("단마다 첫 코에 빼뜨기로 이어 마무리하고 다음 단을 시작해요.");
    return { xs, counts, n };
  }
  const EDGE = {
    // 꽃잎: 앞단 use 코마다 꽃잎 하나
    petal: (n, use, sts, name) => { ck(n % use === 0, `꽃잎이 나누어떨어지지 않음 ${n}/${use}`); const a = Math.floor((use - 2) / 2), b = use - 2 - a; return { p: n / use, t: `(빼뜨기 1코, ${a ? `${a}코 건너뛰고 ` : ""}다음 코에 ${name} ${sts}코${b ? `, ${b}코 건너뛰기` : ""}) × ${n / use}번 → 꽃잎 ${n / use}장` }; },
  };
  function disc(o) {
    const st = o.st || "sc", f = discRounds(st, o.rings), k = K[st], steps = [{ h: "앞판", xs: f.xs }];
    const cols = [...new Set([...o.rings, ...(o.cols || [])])], back = o.back || o.rings[o.rings.length - 1];
    (o.extra || []).forEach((e) => steps.push(e));
    let edge = null;
    if (o.single) {
      if (o.edge) { edge = EDGE.petal(f.n, ...o.edge.slice(1)); steps.push({ h: "가장자리", xs: [`${o.edge[0]} 실로 ${edge.t}`] }); cols.push(o.edge[0]); }
      steps.push({ h: "마무리", xs: [hang()] });
    } else {
      steps.push({ h: "뒤판", xs: [`${back} 실로 앞판과 똑같이 ${o.rings.length}단까지 떠요. (마지막 단 ${f.n}코)`] });
      const j = [`앞판과 뒤판을 안쪽끼리 맞대고, 마지막 단의 코를 두 장 함께 주워 ${o.join || back} 실로 짧은뜨기 ${f.n}코를 한 바퀴 떠요.`];
      if (o.edge) { edge = EDGE.petal(f.n, ...o.edge.slice(1)); j.push(`${o.edge[0]} 실로 바꿔 ${edge.t}`); cols.push(o.edge[0]); }
      j.push(hang());
      steps.push({ h: "두 장 잇기", xs: j });
    }
    const all = [...new Set([...cols, back, ...(o.join ? [o.join] : [])])], dia = Math.round((2 * k.h * o.rings.length + (o.single ? 0 : 1.1) + (o.edge ? 2 * (o.edge[4] || 1.1) : 0)) * 10) / 10;
    all.forEach(col);
    out.push({ id: "s-" + o.id, n: o.n, g: "scrub", c: o.c, craft: "코바늘", lv: o.lv || 1, sz: `지름 약 ${Math.round(dia)}cm`, colors: all.map((x) => [x, col(x)]), need: NEED(all), gauge: `${k.n} 한 단이 약 ${k.h}cm`, steps, tips: o.tips || [],
      pic: { k: "disc", st, rings: o.rings.map((c, i) => [col(c), f.counts[i]]), join: o.single ? null : col(o.join || back), edge: o.edge ? { c: col(o.edge[0]), p: edge.p } : null, ...(o.pic || {}) } });
  }

  /* 부품: 귀 · 주둥이 */
  const part = {
    // 둥근 귀: 매직링 6 → 12 (→ 18), 반으로 접어 꿰맴
    round: (c, r = 2, what = "귀") => ({ h: `${what} (${c}, 2개)`, xs: [...discRounds("sc", Array(r).fill(c)).xs.slice(0, r), `반으로 접어 ${what} 모양을 만들고, 열린 쪽을 앞판 마지막 단에 꿰매 달아요.`] }),
    // 세모 귀: 사슬 n+1 에서 짧은뜨기 n 코, 단마다 1코씩 줄여 1코
    tri: (c, n = 7, what = "귀") => { const xs = [`사슬 ${n + 1}코, 바늘에서 2번째 사슬부터 짧은뜨기 ${n}코 → ${n}코`]; for (let i = n - 1; i >= 1; i--) xs.push(`${n - i + 1}단: 처음 2코 모아뜨기, 나머지 ${i - 1 ? `짧은뜨기 ${i - 1}코` : "없음"} → ${i}코`.replace(", 나머지 없음", "")); xs.push("넓은 쪽을 앞판 마지막 단에 꿰매 달아요."); return { h: `${what} (${c}, 2개)`, xs }; },
    // 긴 귀: 6 → 12, 늘림 없이 even 단
    long: (c, even = 7, what = "귀") => ({ h: `${what} (${c}, 2개)`, xs: [`1단: 매직링에 짧은뜨기 6코 → 6코`, `2단: 모든 코에 짧은뜨기 2코씩 → 12코`, `3~${even + 2}단: 늘림 없이 짧은뜨기 12코씩`, "납작하게 눌러 열린 쪽을 앞판 마지막 단에 꿰매 달아요."] }),
    snout: (c, r = 3, what = "주둥이") => ({ h: `${what} (${c})`, xs: [...discRounds("sc", Array(r).fill(c)).xs.slice(0, r), "앞판 가운데보다 조금 아래에 꿰매 달아요."] }),
    face: (...xs) => ({ h: "얼굴 수놓기", xs }),
    sew: (h, ...xs) => ({ h, xs }),
  };
  const EYES = "검정 실로 5단 자리에 눈 두 개를 매듭수로 놓아요. 두 눈 사이는 8코쯤 띄워요.";
  const animal = (id, n, c, ear, extra, pic, more = {}) => disc({ id, n, c: "동물 얼굴", rings: Array(more.r || 10).fill(c), cols: ["검정", ...(more.cols || [])], back: more.back, extra: [...ear, ...extra], pic: { ear: pic.ear, face: pic }, lv: 2, edge: more.edge, join: more.join });

  animal("bear", "꼬마 곰 수세미", "갈색", [part.round("갈색")], [part.snout("크림"), part.face(EYES, "주둥이 위쪽에 검정 실로 코를 세모로 채우고, 아래로 짧은 선을 그어 입을 놓아요.")], { ear: ["round", col("갈색")], snout: col("크림") }, { cols: ["크림"] });
  animal("polar", "북극곰 수세미", "흰색", [part.round("흰색")], [part.snout("연노랑"), part.face(EYES, "주둥이 위에 검정 코를 놓아요.")], { ear: ["round", col("흰색")], snout: col("연노랑") }, { cols: ["연노랑", "하늘"], join: "하늘" });
  animal("panda", "판다 수세미", "흰색", [part.round("검정")], [part.sew("눈 무늬 (검정, 2개)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: 모든 코에 짧은뜨기 2코씩 → 12코", "조금 길쭉하게 눌러 눈 자리에 비스듬히 꿰매요."), part.face("눈 무늬 가운데에 흰 실로 점을 하나씩 놓아요.", "가운데 아래에 검정 코와 입을 놓아요.")], { ear: ["round", col("검정")], patch: col("검정") });
  animal("bunny", "토끼 수세미", "크림", [part.long("크림", 8)], [part.face(EYES, "분홍 실로 코를 작은 세모로, 볼에 둥근 점을 하나씩 놓아요.")], { ear: ["long", col("크림")], cheek: col("분홍"), nose: col("진분홍") }, { cols: ["분홍", "진분홍"] });
  animal("pinkbunny", "분홍 토끼 수세미", "분홍", [part.long("분홍", 8)], [part.snout("흰색", 2), part.face(EYES, "주둥이 위에 진분홍 코를 놓아요.")], { ear: ["long", col("분홍")], snout: col("흰색"), nose: col("진분홍") }, { cols: ["흰색", "진분홍"] });
  animal("cat", "회색 고양이 수세미", "회색", [part.tri("회색")], [part.face(EYES, "분홍 실로 코를 놓고, 검정 실로 양쪽 볼에 수염을 세 줄씩 놓아요.")], { ear: ["tri", col("회색")], whisk: 1, nose: col("진분홍") }, { cols: ["진분홍"] });
  animal("cheese", "치즈 고양이 수세미", "주황", [part.tri("주황")], [part.snout("흰색", 2), part.face(EYES, "이마에 갈색 실로 줄무늬를 세 줄 놓고 수염을 놓아요.")], { ear: ["tri", col("주황")], whisk: 1, snout: col("흰색"), brow: col("갈색") }, { cols: ["흰색", "갈색"] });
  animal("blackcat", "까만 고양이 수세미", "검정", [part.tri("검정")], [part.face("노랑 실로 5단 자리에 눈을 둥글게 채워 놓아요. 두 눈 사이는 8코쯤 띄워요.", "분홍 코와 흰 수염을 놓아요.")], { ear: ["tri", col("검정")], whisk: 2, eye: col("노랑"), nose: col("분홍") }, { cols: ["노랑", "분홍", "흰색"] });
  animal("pig", "아기 돼지 수세미", "분홍", [part.tri("분홍", 5)], [part.snout("진분홍", 3, "코"), part.face(EYES, "코 위에 갈색 실로 콧구멍 두 개를 놓아요.")], { ear: ["tri", col("분홍")], snout: col("진분홍"), nostril: 1 }, { cols: ["진분홍", "갈색"] });
  animal("chick", "병아리 수세미", "노랑", [], [part.sew("부리 (주황)", "사슬 4코, 2번째 사슬부터 짧은뜨기 3코 → 3코", "2단: 3코 모아뜨기 → 1코", "가운데에 꿰매 달아요."), part.sew("머리 깃 (노랑)", "맨 위 코에 (사슬 5코, 빼뜨기) × 3번"), part.face(EYES, "볼에 살구색 점을 하나씩 놓아요.")], { beak: col("주황"), cheek: col("살구"), tuft: col("노랑") }, { cols: ["주황", "살구"] });
  animal("frog", "개구리 수세미", "초록", [part.sew("눈 (초록, 2개)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: 모든 코에 짧은뜨기 2코씩 → 12코", "3단: 늘림 없이 짧은뜨기 12코", "흰 실로 가운데를 채우고 검정 점을 놓은 뒤 맨 위에 나란히 꿰매요.")], [part.face("검정 실로 옆으로 긴 웃는 입을 놓고, 볼에 분홍 점을 놓아요.")], { ear: ["frog", col("초록")], cheek: col("분홍"), smile: 1, noeye: 1 }, { cols: ["흰색", "분홍"] });
  animal("lion", "사자 수세미", "노랑", [], [part.snout("크림"), part.face(EYES, "주둥이 위에 갈색 코와 입을 놓아요.")], { snout: col("크림") }, { cols: ["크림"], edge: ["갈색", 4, 5, "긴뜨기", 0.8] });
  animal("koala", "코알라 수세미", "회색", [part.round("회색", 3)], [part.sew("코 (검정)", "사슬 4코, 2번째 사슬부터 짧은뜨기 2코, 마지막 사슬에 3코, 반대쪽으로 돌아 짧은뜨기 1코, 같은 코에 1코 더 → 7코", "세로로 길게 가운데에 꿰매 달아요."), part.face(EYES)], { ear: ["big", col("회색")], longnose: 1 });
  animal("dog", "바둑이 수세미", "크림", [part.long("갈색", 6)], [part.snout("흰색"), part.face(EYES, "주둥이 위에 검정 코를 놓고, 아래로 빨간 혀를 조그맣게 놓아요.")], { ear: ["drop", col("갈색")], snout: col("흰색"), tongue: col("빨강") }, { cols: ["갈색", "흰색", "빨강"] });
  animal("mouse", "생쥐 수세미", "회색", [part.round("회색", 3)], [part.face(EYES, "분홍 실로 동그란 코를 놓고 수염을 두 줄씩 놓아요.")], { ear: ["big", col("회색")], nose: col("진분홍"), whisk: 1 }, { cols: ["진분홍"] });
  animal("fox", "여우 수세미", "주황", [part.tri("주황", 8)], [part.sew("볼 (흰색, 2개)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: 모든 코에 짧은뜨기 2코씩 → 12코", "3단: (짧은뜨기 1코, 한 코에 2코) × 6번 → 18코", "아래쪽 양옆에 꿰매요."), part.face(EYES, "두 볼이 만나는 곳에 검정 코를 놓아요.")], { ear: ["tri", col("주황")], jowl: col("흰색") }, { cols: ["흰색"] });
  animal("sheep", "양 수세미", "베이지", [part.long("베이지", 4)], [part.face(EYES, "갈색 실로 코와 입을 Y 모양으로 놓아요.")], { ear: ["side", col("베이지")] }, { cols: ["갈색"], edge: ["흰색", 4, 5, "한길긴뜨기", 1.1] });
  animal("penguin", "펭귄 수세미", "네이비", [], [part.sew("얼굴 무늬 (흰색, 2개)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: 모든 코에 짧은뜨기 2코씩 → 12코", "3단: (짧은뜨기 1코, 한 코에 2코) × 6번 → 18코", "나란히 가운데에 꿰매요."), part.face("흰 무늬 안에 검정 눈을 놓고, 가운데에 주황 부리를 놓아요.")], { goggles: col("흰색"), beak: col("주황") }, { cols: ["흰색", "주황"] });
  animal("monkey", "원숭이 수세미", "갈색", [part.round("살구", 3)], [part.snout("살구", 5, "얼굴"), part.face("얼굴판 위쪽에 눈, 가운데에 코, 아래에 웃는 입을 놓아요.")], { ear: ["sidebig", col("살구")], mask: col("살구"), smile: 1 }, { cols: ["살구"] });
  animal("tiger", "호랑이 수세미", "주황", [part.round("주황")], [part.snout("흰색"), part.face(EYES, "이마에 검정 줄 세 개, 양 볼에 두 줄씩 놓고 검정 코를 놓아요.")], { ear: ["round", col("주황")], snout: col("흰색"), brow: col("검정"), whisk: 1 }, { cols: ["흰색"] });
  animal("cow", "젖소 수세미", "흰색", [part.tri("검정", 5)], [part.snout("분홍", 4), part.face("한쪽 눈 둘레를 검정으로 넓게 채워 얼룩을 만들어요.", EYES, "주둥이에 콧구멍 두 개를 놓아요.")], { ear: ["side", col("검정")], snout: col("분홍"), nostril: 1, spot: col("검정") }, { cols: ["분홍"] });
  animal("owl", "부엉이 수세미", "연갈색", [part.tri("갈색", 5)], [part.sew("눈 (크림, 2개)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: 모든 코에 짧은뜨기 2코씩 → 12코", "3단: (짧은뜨기 1코, 한 코에 2코) × 6번 → 18코", "가운데에 검정 점을 크게 놓고 나란히 꿰매요."), part.face("두 눈 사이에 주황 부리를 세모로 놓아요.", "아래쪽에 갈색 V 무늬를 여러 개 놓아 깃털을 만들어요.")], { ear: ["tri", col("갈색")], goggles: col("크림"), beak: col("주황") }, { cols: ["갈색", "크림", "주황"] });
  animal("raccoon", "너구리 수세미", "진회색", [part.round("진회색")], [part.sew("눈 무늬 (검정, 2개)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: 모든 코에 짧은뜨기 2코씩 → 12코", "옆으로 조금 길쭉하게 눌러 꿰매요."), part.snout("크림", 3), part.face("눈 무늬 안에 흰 점을 놓고, 주둥이 위에 검정 코를 놓아요.")], { ear: ["round", col("진회색")], patch: col("검정"), snout: col("크림") }, { cols: ["크림", "흰색"] });
  animal("hippo", "하마 수세미", "연보라", [part.round("연보라")], [part.snout("보라", 5), part.face(EYES, "주둥이에 콧구멍 두 개를 크게 놓아요.")], { ear: ["round", col("연보라")], snout: col("보라"), snoutr: 0.5, nostril: 1 }, { cols: ["보라"] });

  /* 과일 단면 · 먹거리 */
  const seeds = (c, n, r) => part.sew("씨 수놓기", `${c} 실로 ${r}단 위에 씨 ${n}개를 같은 간격으로 놓아요.`);
  const lines = (c, n, a, b) => part.sew("과육 줄 수놓기", `${c} 실로 가운데에서 ${b}단까지 곧은 줄을 ${n}개, 같은 간격으로 놓아요.`);
  const food = (id, n, rings, o = {}) => disc({ id, n, c: "과일 · 먹거리", rings, ...o });
  food("watermelon", "수박 수세미", [...Array(8).fill("빨강"), "흰색", "초록", "진초록"], { cols: ["검정"], extra: [seeds("검정", 10, 6)], pic: { seeds: { c: col("검정"), n: 10, r: 0.55 } } });
  food("yellowmelon", "노란 수박 수세미", [...Array(8).fill("노랑"), "크림", "초록"], { cols: ["검정"], extra: [seeds("검정", 9, 5)], pic: { seeds: { c: col("검정"), n: 9, r: 0.5 } } });
  food("orange", "오렌지 수세미", [...Array(8).fill("살구"), "흰색", "주황"], { extra: [lines("흰색", 8, 1, 8)], pic: { spokes: { c: col("흰색"), n: 8, r: 0.78 } } });
  food("lemon", "레몬 단면 수세미", [...Array(8).fill("연노랑"), "흰색", "노랑"], { extra: [lines("흰색", 8, 1, 8)], pic: { spokes: { c: col("흰색"), n: 8, r: 0.78 } } });
  food("lime", "라임 수세미", [...Array(8).fill("연두"), "흰색", "진초록"], { extra: [lines("흰색", 8, 1, 8)], pic: { spokes: { c: col("흰색"), n: 8, r: 0.78 } } });
  food("grapefruit", "자몽 수세미", [...Array(8).fill("진분홍"), "흰색", "살구"], { extra: [lines("흰색", 10, 1, 8)], pic: { spokes: { c: col("흰색"), n: 10, r: 0.78 } } });
  food("kiwi", "키위 수세미", ["크림", "크림", ...Array(6).fill("연두"), "초록", "갈색"], { cols: ["검정"], extra: [seeds("검정", 14, 4)], pic: { seeds: { c: col("검정"), n: 14, r: 0.4 } } });
  food("dragon", "용과 수세미", [...Array(8).fill("흰색"), "진분홍", "진분홍"], { cols: ["검정"], extra: [seeds("검정", 16, 5)], pic: { seeds: { c: col("검정"), n: 16, r: 0.48 } } });
  food("tomato", "토마토 단면 수세미", [...Array(3).fill("분홍"), ...Array(5).fill("진빨강"), "빨강", "빨강"], { cols: ["연노랑"], extra: [seeds("연노랑", 12, 5)], pic: { seeds: { c: col("연노랑"), n: 12, r: 0.5 } } });
  food("cucumber", "오이 수세미", [...Array(3).fill("크림"), ...Array(4).fill("연두"), "진초록"], { cols: ["흰색"], extra: [seeds("흰색", 8, 3)], pic: { seeds: { c: col("흰색"), n: 8, r: 0.36 } } });
  food("egg", "달걀 프라이 수세미", [...Array(4).fill("노랑"), ...Array(6).fill("흰색")], { tips: ["흰자 색 실이 너무 밝으면 크림색으로 바꿔도 예뻐요."] });
  food("donutpink", "딸기 도넛 수세미", ["크림", "크림", ...Array(6).fill("분홍"), "베이지", "연갈색"], { cols: ["노랑", "하늘", "흰색"], extra: [part.sew("토핑 수놓기", "분홍 부분에 노랑 · 하늘 · 흰색 실로 짧은 막대를 스물네 개쯤 흩어 놓아요.")], pic: { sprinkle: [col("노랑"), col("하늘"), col("흰색")] } });
  food("donutchoco", "초코 도넛 수세미", ["크림", "크림", ...Array(6).fill("진갈색"), "베이지", "연갈색"], { cols: ["노랑", "분홍", "흰색"], extra: [part.sew("토핑 수놓기", "초코 부분에 노랑 · 분홍 · 흰색 실로 짧은 막대를 스물네 개쯤 흩어 놓아요.")], pic: { sprinkle: [col("노랑"), col("분홍"), col("흰색")] } });
  food("cookie", "초코칩 쿠키 수세미", Array(10).fill("연갈색"), { cols: ["진갈색"], extra: [part.sew("초코칩 수놓기", "진갈색 실로 도톰한 매듭을 열두 개쯤 흩어 놓아요.")], pic: { seeds: { c: col("진갈색"), n: 12, r: 0.6, big: 1 } } });
  food("pizza", "피자 수세미", [...Array(8).fill("노랑"), "빨강", "연갈색", "연갈색"], { cols: ["진빨강", "초록"], extra: [part.sew("페퍼로니 (진빨강, 5개)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: 모든 코에 짧은뜨기 2코씩 → 12코", "치즈 위에 고르게 꿰매고, 사이사이에 초록 실로 짧은 줄을 놓아요.")], pic: { pep: col("진빨강") } });
  food("macaron", "마카롱 수세미", Array(9).fill("민트"), { back: "민트", join: "크림", tips: ["잇는 단을 크림색으로 두 단 뜨면 마카롱 속이 더 도톰해 보여요."] });
  food("sushi", "김밥 수세미", ["노랑", "노랑", "분홍", "초록", ...Array(4).fill("흰색"), "검정"], {});
  food("pancake", "팬케이크 수세미", [...Array(8).fill("베이지"), "연갈색", "연갈색"], { cols: ["노랑"], extra: [part.sew("버터 (노랑)", "사슬 6코, 2번째 사슬부터 짧은뜨기 5코 → 5코", "2~5단: 짧은뜨기 5코씩", "가운데에 꿰매 달아요.")], pic: { butter: col("노랑") } });
  /* 얼굴 · 계절 */
  const season = (id, n, rings, o = {}) => disc({ id, n, c: "계절", rings, ...o });
  season("snowman", "눈사람 얼굴 수세미", Array(10).fill("흰색"), { cols: ["주황", "검정"], join: "하늘", lv: 2, extra: [part.sew("당근 코 (주황)", "사슬 6코, 2번째 사슬부터 빼뜨기 1코, 짧은뜨기 2코, 긴뜨기 2코 → 5코", "가운데에 옆으로 눕혀 꿰매요."), part.face(EYES, "검정 점 다섯 개를 둥글게 놓아 웃는 입을 만들어요.")], pic: { face: { carrot: col("주황"), dots: 1 } } });
  season("santa", "산타 수세미", [...Array(8).fill("살구"), "흰색", "빨강"], { cols: ["검정", "진분홍"], lv: 2, extra: [part.sew("수염 (흰색)", "앞판 아래쪽 8단에서 24코를 주워 (빼뜨기 1코, 1코 건너뛰고 다음 코에 한길긴뜨기 5코, 1코 건너뛰기) × 6번"), part.face(EYES, "진분홍 실로 동그란 코를 놓아요.")], pic: { face: { beard: col("흰색"), nose: col("진분홍") } } });
  season("rudolph", "루돌프 수세미", Array(10).fill("연갈색"), { cols: ["진갈색", "빨강", "검정"], lv: 2, extra: [part.sew("뿔 (진갈색, 2개)", "사슬 9코, 2번째 사슬부터 빼뜨기 3코, 사슬 4코, 그 사슬 2번째부터 빼뜨기 3코, 이어서 원래 사슬에 빼뜨기 5코", "맨 위 양쪽에 꿰매 달아요."), part.sew("코 (빨강)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: 모든 코에 짧은뜨기 2코씩 → 12코", "가운데에 꿰매요."), part.face(EYES)], pic: { face: { rednose: col("빨강") }, ear: ["antler", col("진갈색")] } });
  season("pumpkinface", "호박 얼굴 수세미", Array(10).fill("주황"), { cols: ["검정", "초록"], lv: 2, extra: [part.sew("꼭지 (초록)", "사슬 6코, 2번째 사슬부터 짧은뜨기 5코 → 5코", "2단: 짧은뜨기 5코", "맨 위에 꿰매요."), part.face("검정 실로 세모 눈 두 개와 이빨이 난 웃는 입을 채워 놓아요.")], pic: { face: { jack: 1 }, stem: col("초록") } });
  season("sun", "해님 수세미", [...Array(8).fill("노랑")], { cols: ["검정", "살구"], edge: ["주황", 4, 5, "한길긴뜨기", 1.1], lv: 2, extra: [part.face(EYES, "볼에 살구색 점, 가운데에 웃는 입을 놓아요.")], pic: { face: { smile: 1, cheek: col("살구") } } });
  season("moon", "보름달 토끼 수세미", [...Array(9).fill("연노랑"), "네이비"], { cols: ["금색"], extra: [part.sew("달 무늬 (금색, 3개)", "크기가 다르게 매직링 6코, 매직링 6코에 12코까지, 매직링 6코에 12코 · 18코까지 하나씩 떠서 흩어 꿰매요.")], pic: { craters: col("금색") } });
  season("wreath", "크리스마스 리스 수세미", ["크림", "크림", "크림", "크림", ...Array(5).fill("진초록")], { cols: ["빨강", "금색"], extra: [part.sew("장식", "초록 부분에 빨강 매듭 열 개를 고르게 놓고, 아래쪽에 금색 사슬 40코로 리본을 묶어 달아요.")], pic: { seeds: { c: col("빨강"), n: 10, r: 0.72, big: 1 } } });
  season("snowflake", "눈송이 수세미", ["하늘", "하늘", "흰색", "하늘", "하늘", "흰색", "하늘", "하늘"], { cols: ["흰색"], extra: [part.sew("눈꽃 수놓기", "흰 실로 가운데에서 가장자리까지 곧은 줄을 6개 놓고, 줄마다 바깥쪽에 V 를 두 개씩 놓아요.")], pic: { flake: col("흰색") } });

  /* 꽃: 둥근 바탕 + 꽃잎 단 */
  const flower = (id, n, rings, edge, o = {}) => disc({ id, n, c: "꽃", rings, edge, single: o.single !== false, lv: 1, ...o });
  // 짧은뜨기 r 단 = 6r 코, 꽃잎 하나가 use 코
  flower("daisy", "데이지 수세미", ["노랑", "노랑", "노랑", "노랑"], ["흰색", 3, 7, "두길긴뜨기", 2]);
  flower("sunflower", "해바라기 수세미", [...Array(6).fill("진갈색")], ["노랑", 3, 7, "두길긴뜨기", 2]);
  flower("cherry", "벚꽃 수세미", ["진분홍", "연분홍", "연분홍", "연분홍", "연분홍"], ["연분홍", 6, 9, "두길긴뜨기", 2], { tips: ["꽃잎 가운데 코에서 사슬 2코 피코를 넣으면 벚꽃처럼 끝이 갈라져 보여요."] });
  flower("cosmos", "코스모스 수세미", ["노랑", "노랑", "분홍", "분홍"], ["진분홍", 3, 7, "한길긴뜨기", 1.2]);
  flower("violet", "보라 꽃 수세미", ["노랑", "보라", "보라", "보라", "보라"], ["연보라", 5, 9, "한길긴뜨기", 1.2]);
  flower("bluebell", "파란 꽃 수세미", ["연노랑", "하늘", "하늘", "하늘", "하늘", "하늘"], ["파랑", 4, 7, "한길긴뜨기", 1.2]);
  flower("camellia", "동백꽃 수세미", ["노랑", "노랑", "빨강", "빨강", "빨강", "빨강"], ["진빨강", 6, 9, "두길긴뜨기", 2]);
  flower("mumm", "소국 수세미", ["주황", "주황", "노랑", "노랑", "노랑", "노랑", "노랑"], ["노랑", 3, 5, "한길긴뜨기", 1.2]);
  flower("double", "겹꽃 수세미", ["노랑", "분홍", "분홍", "분홍", "분홍", "분홍", "진분홍", "진분홍"], ["연분홍", 6, 9, "한길긴뜨기", 1.2], { single: false, lv: 2 });
  flower("mint", "민트 꽃 도톰 수세미", ["크림", "크림", "민트", "민트", "민트", "민트", "민트", "민트", "민트"], ["민트", 6, 9, "한길긴뜨기", 1.2], { single: false, lv: 2 });
  flower("lace", "물결 가장자리 수세미", ["크림", "하늘", "크림", "하늘", "크림", "하늘", "크림", "하늘"], ["네이비", 4, 5, "긴뜨기", 0.8], { single: false });

  /* 무늬 원: 한길긴뜨기 · 긴뜨기로 빨리 뜨는 것 */
  const plain = (id, n, st, rings, o = {}) => disc({ id, n, c: "기본", st, rings, ...o });
  plain("easydc", "가장 쉬운 동그라미 수세미", "dc", Array(5).fill("하늘"), { single: true, tips: ["처음 뜬다면 이 도안부터 시작해 보세요. 5단이면 끝나요."] });
  plain("target", "과녁 줄무늬 수세미", "dc", ["빨강", "흰색", "빨강", "흰색", "빨강"], {});
  plain("pastel", "파스텔 무지개 수세미", "sc", ["분홍", "분홍", "살구", "살구", "연노랑", "연노랑", "민트", "민트", "하늘", "하늘", "연보라", "연보라"], {});
  plain("rainbow", "무지개 동그라미 수세미", "dc", ["보라", "파랑", "초록", "노랑", "주황", "빨강"], {});
  plain("sea", "바다 물결 수세미", "hdc", ["크림", "민트", "하늘", "하늘", "파랑", "파랑", "네이비"], {});
  plain("forest", "숲 그러데이션 수세미", "hdc", ["연노랑", "연두", "연두", "초록", "초록", "진초록", "진초록"], {});
  plain("peach", "복숭아빛 수세미", "hdc", ["크림", "연분홍", "연분홍", "분홍", "분홍", "진분홍"], {});
  plain("tree", "나이테 수세미", "sc", ["베이지", "연갈색", "베이지", "베이지", "연갈색", "베이지", "베이지", "연갈색", "베이지", "진갈색"], {});
  plain("navy", "네이비 크림 수세미", "dc", ["크림", "네이비", "크림", "네이비", "네이비"], {});
  plain("thick", "두 장 도톰 수세미", "sc", Array(11).fill("민트"), { tips: ["잇기 전에 자투리 수세미 실을 조금 넣으면 폭신해져요."] });
  plain("mini", "컵 닦는 작은 수세미", "sc", ["흰색", "흰색", "분홍", "분홍", "분홍", "분홍", "분홍"], {});
  plain("big", "냄비용 큰 수세미", "dc", ["크림", "살구", "주황", "살구", "주황", "주황"], {});

  /* ---------- 각진 수세미 ---------- */
  // 한길긴뜨기로 꽉 찬 다각형: 1단 sides*3 코 + 모서리 사슬 2코, 단마다 변마다 +4코 (모서리 사슬에 2코 · 사슬2 · 2코)
  // 육각은 모서리에 (1코 · 사슬1 · 1코) 를 넣어 변마다 +2코
  function poly(o) {
    const s = o.sides, q = s === 4, xs = [], counts = [];
    let side = q ? 3 : 2; // 변마다 코 수
    o.rings.forEach((c, i) => {
      const swap = i && o.rings[i - 1] !== c ? `${c} 실로 바꿔 ` : "";
      if (!i) xs.push(`1단 (${c}): 매직링에 (한길긴뜨기 ${side}코, 사슬 ${q ? 2 : 1}코) × ${s}번 → 한길긴뜨기 ${side * s}코`);
      else {
        const was = side; side += q ? 4 : 2;
        xs.push(`${i + 1}단: ${swap}(코마다 한길긴뜨기 ${was}코, 모서리 사슬에 한길긴뜨기 ${q ? 2 : 1}코 · 사슬 ${q ? 2 : 1}코 · 한길긴뜨기 ${q ? 2 : 1}코) × ${s}번 → 변마다 ${side}코, 모두 ${side * s}코`);
      }
      counts.push(side * s);
    });
    xs.push("첫 기둥코는 사슬 3코로 세워 한길긴뜨기 1코로 세고, 단 끝은 빼뜨기로 이어요.");
    const last = o.rings[o.rings.length - 1], all = [...new Set([...o.rings, o.join || last])], steps = [{ h: "앞판", xs }];
    if (!o.single) steps.push({ h: "뒤판", xs: [`${last} 실로 같은 방법으로 한 장 더 떠요.`] }, { h: "두 장 잇기", xs: [`안쪽끼리 맞대고 ${o.join || last} 실로 두 장을 함께 짧은뜨기로 돌아가요. 변마다 ${side}코, 모서리 사슬에는 3코씩 → 모두 ${side * s + 3 * s}코`, hang()] });
    else steps.push({ h: "마무리", xs: [hang()] });
    const w = Math.round((q ? 2 : 1.9) * 1.15 * o.rings.length + (o.single ? 0 : 1));
    out.push({ id: "s-" + o.id, n: o.n, g: "scrub", c: "기본", craft: "코바늘", lv: 1, sz: q ? `약 ${w} × ${w}cm` : `지름 약 ${w}cm`, colors: all.map((x) => [x, col(x)]), need: NEED(all), gauge: "한길긴뜨기 한 단이 약 1.15cm", steps, tips: [], pic: { k: "poly", sides: s, rings: o.rings.map((c, i) => [col(c), counts[i]]), join: o.single ? null : col(o.join || last) } });
  }
  poly({ id: "sq1", n: "꽉 찬 네모 수세미", sides: 4, rings: Array(5).fill("분홍"), single: true });
  poly({ id: "sq2", n: "네모 줄무늬 수세미", sides: 4, rings: ["노랑", "흰색", "하늘", "흰색", "네이비"] });
  poly({ id: "sq3", n: "딸기우유 네모 수세미", sides: 4, rings: ["빨강", "진분홍", "분홍", "연분홍", "흰색"], join: "진분홍" });
  poly({ id: "sq4", n: "가을 네모 수세미", sides: 4, rings: ["크림", "노랑", "주황", "갈색", "진갈색"] });
  poly({ id: "sq5", n: "풀밭 네모 수세미", sides: 4, rings: ["노랑", "흰색", "연두", "초록", "초록"], join: "진초록" });
  poly({ id: "hex1", n: "벌집 육각 수세미", sides: 6, rings: ["연노랑", "노랑", "노랑", "주황", "금색"] });
  poly({ id: "hex2", n: "라벤더 육각 수세미", sides: 6, rings: ["크림", "연보라", "연보라", "보라", "진보라"] });
  poly({ id: "hex3", n: "꽃타일 육각 수세미", sides: 6, rings: ["노랑", "흰색", "흰색", "하늘", "파랑"], join: "네이비" });
  poly({ id: "hex4", n: "한 장 육각 수세미", sides: 6, rings: Array(5).fill("민트"), single: true });

  /* ---------- 모양 수세미 (칸 도안) ---------- */
  // 그림판: 단(아래 → 위)마다 폭. w: 폭 배열, 가운데 맞춤. paint 로 색을 칠함
  function board(ws, main) {
    const W = Math.max(...ws) + 2, H = ws.length, g = Array.from({ length: H }, () => Array(W).fill(null));
    ws.forEach((w, y) => { ck((W - w) % 2 === 0, `폭이 홀짝이 안 맞음 ${w}`); for (let i = 0; i < w; i++) g[y][(W - w) / 2 + i] = main; });
    const cx = (W - 1) / 2;
    const b = {
      g, W, H, cx,
      // f(x, y): x 는 가운데 기준, y 는 아래에서 1단부터
      paint(c, f) { g.forEach((r, y) => r.forEach((v, x) => { if (v && f(x - cx, y + 1)) r[x] = c; })); return b; },
      rows(c, a, z = a) { return b.paint(c, (x, y) => y >= a && y <= z); },
      dots(c, ps) { ps.forEach(([x, y]) => { const X = Math.round(x + cx); if (g[y - 1] && g[y - 1][X]) g[y - 1][X] = c; }); return b; },
      oval(c, x0, y0, rx, ry) { return b.paint(c, (x, y) => ((x - x0) / rx) ** 2 + ((y - y0) / ry) ** 2 <= 1); },
      cut(f) { g.forEach((r, y) => r.forEach((v, x) => { if (v && f(x - cx, y + 1)) r[x] = null; })); return b; },
      add(c, f) { g.forEach((r, y) => r.forEach((v, x) => { if (!v && f(x - cx, y + 1)) r[x] = c; })); return b; },
    };
    return b;
  }
  const runs = (r) => { const o = []; r.forEach((v, x) => { if (!v) return; const l = o[o.length - 1]; if (l && l[1] === x - 1) l[1] = x; else o.push([x, x]); }); return o; };
  const tint = (r, a, z, left) => { const o = []; for (let i = 0; i <= z - a; i++) { const c = r[left ? z - i : a + i], l = o[o.length - 1]; if (l && l[0] === c) l[1]++; else o.push([c, 1]); } return o; };
  // 한 덩어리(단마다 이어진 칸 하나)를 글로. no0: 시작 단 번호, ltr0: 첫 단의 방향
  function tellPiece(g, list, y0, manyColors) {
    const xs = [];
    let prev = null, hold = null;
    const flush = () => { if (!hold) return; xs.push(hold.a === hold.z ? `${hold.a}단: 늘림 · 줄임 없이 ${hold.w}코${hold.c}` : `${hold.a}~${hold.z}단: 늘림 · 줄임 없이 ${hold.w}코씩${hold.c}`); hold = null; };
    list.forEach(([a, z], i) => {
      const y = y0 + i, no = y + 1, w = z - a + 1, right = y % 2 === 0; // 홀수 단은 오른쪽에서 시작(앞면)
      const t = tint(g[y], a, z, right), c = manyColors ? (t.length === 1 ? ` · ${t[0][0]}` : ` · ${t.map(([k, n]) => `${k} ${n}`).join(", ")}`) : "", even = JSON.stringify(t) === JSON.stringify(t.slice().reverse());
      if (!prev) { xs.push(y0 ? `${no}단: ${w}코${c}` : `1단: 사슬 ${w + 1}코를 만들고 바늘에서 2번째 사슬부터 짧은뜨기 ${w}코 → ${w}코${c}`); prev = [a, z]; return; }
      const ds = right ? z - prev[1] : prev[0] - a, de = right ? prev[0] - a : z - prev[1];
      ck(prev[1] - prev[0] + 1 + ds + de === w, "모양 수세미 코 수가 안 맞음");
      if (!ds && !de) {
        if (hold && hold.c === c && even) hold.z = no; else { flush(); hold = { a: no, z: no, w, c }; }
        prev = [a, z]; return;
      }
      flush();
      const s = ds > 1 ? `앞단 끝에서 사슬 ${ds + 1}코를 더 떠서 ${ds}코 늘리고 시작` : ds === 1 ? "첫 코에 2코" : ds === -1 ? "처음 2코 모아뜨기" : ds < -1 ? `처음 ${-ds}코는 빼뜨기로 지나가기` : "";
      const e = de > 2 ? `끝에서 기초 짧은뜨기로 ${de}코 늘리기` : de === 2 ? "마지막 코에 3코" : de === 1 ? "마지막 코에 2코" : de === -1 ? "마지막 2코 모아뜨기" : de < -1 ? `마지막 ${-de}코는 뜨지 않고 돌리기` : "";
      const n = prev[1] - prev[0] + 1; // 한 코에서 3코로 · 3코에서 한 코로 바뀔 때는 양끝이 같은 코라 따로 적음
      xs.push(`${no}단: ${n === 1 && ds === 1 && de === 1 ? "한 코에 3코" : n === 3 && ds === -1 && de === -1 ? "3코 모아뜨기" : [s, e].filter(Boolean).join(", ")} → ${w}코${c}`);
      prev = [a, z];
    });
    flush();
    return xs;
  }
  function sil(o) {
    const { g, W, H } = o.b, used = [...new Set(g.flat().filter(Boolean))], many = used.length > 1;
    used.forEach(col);
    const rr = g.map(runs);
    rr.forEach((r, y) => ck(r.length >= 1 && r.length <= 2, `${o.n} ${y + 1}단이 ${r.length}조각`));
    const at = rr.findIndex((r) => r.length === 2), steps = [];
    if (at < 0) steps.push({ h: "앞판", xs: tellPiece(g, rr.map((r) => r[0]), 0, many) });
    else {
      ck(at > 0 && rr.slice(at).every((r) => r.length === 2), `${o.n} 갈라지는 자리`);
      steps.push({ h: "앞판 아래쪽", xs: tellPiece(g, rr.slice(0, at).map((r) => r[0]), 0, many) });
      const first = at % 2 === 0 ? 1 : 0; // 갈라지는 단의 방향: 실이 달려 있는 쪽부터
      [first, 1 - first].forEach((i, no) => { const side = i ? "오른쪽" : "왼쪽", l = rr.slice(at).map((r) => r[i]), n = l[0][1] - l[0][0] + 1; steps.push({ h: `앞판 위 ${side}`, xs: [`앞면에서 볼 때 ${side} ${n}코만 이어서 떠요.${no ? " 실을 새로 걸어 시작해요." : ""}`, ...tellPiece(g, l, at, many)] }); });
    }
    const main = o.back || used.map((c) => [c, g.flat().filter((v) => v === c).length]).sort((a, b) => b[1] - a[1])[0][0];
    steps.push({ h: "뒤판", xs: [`${main} 한 가지 색으로 같은 모양을 한 장 더 떠요.`] });
    (o.extra || []).forEach((e) => steps.push(e));
    steps.push({ h: "두 장 잇기", xs: [`두 장을 안쪽끼리 맞대고 ${o.join || main} 실로 가장자리를 함께 주워 짧은뜨기로 한 바퀴 돌아요. 옆선은 한 단에 1코, 뾰족한 모서리에는 3코씩 떠요.`, hang()] });
    const pal = [...new Set([...used, main, ...(o.join ? [o.join] : []), ...(o.cols || [])])];
    out.push({ id: "s-" + o.id, n: o.n, g: "scrub", c: o.c, craft: "코바늘", lv: many ? 2 : 1, sz: `약 ${Math.round((W - 2) * 0.55 + 1)} × ${Math.round(H * 0.55 + 1)}cm`, colors: pal.map((x) => [x, col(x)]), need: NEED(pal), gauge: "짧은뜨기 18코 · 18단이 약 10cm", steps, tips: ["단을 시작할 때마다 사슬 1코를 세워요. 이 사슬은 코 수에 넣지 않아요.", ...(many ? ["색 이름 옆 숫자는 뜨는 순서대로 적은 코 수예요. 그림에서는 홀수 단을 오른쪽부터, 짝수 단을 왼쪽부터 읽어요.", "색이 바뀌는 코의 마지막 고리를 뺄 때 다음 색 실로 바꿔 걸면 경계가 깔끔해요."] : [])],
      chart: { g: g.slice().reverse().map((r) => r.map((v) => (v ? used.indexOf(v) + 1 : 0))), pal: used.map(col), names: used }, voidBlank: true, pic: { k: "chart" } });
  }
  const seq = (...xs) => xs.flatMap((x) => (Array.isArray(x) ? Array(x[1]).fill(x[0]) : [x]));
  const obj = (id, n, c, b, o = {}) => sil({ id, n, c, b, ...o });
  const F = "과일 · 먹거리", T = "물건 · 옷", N = "동물 모양", SN = "계절";
  const heart = (c) => board(seq(1, 3, 5, 7, 9, 11, 13, 15, 17, 19, [21, 6], 19), c).cut((x, y) => (y === 15 && Math.abs(x) < 1) || (y === 16 && Math.abs(x) < 2) || (y === 17 && Math.abs(x) < 3)).cut((x, y) => y === 17 && Math.abs(x) > 8);
  obj("heart", "하트 수세미", "하트 · 별", heart("빨강"));
  obj("heartpink", "두 색 하트 수세미", "하트 · 별", heart("분홍").paint("진분홍", (x, y) => x > 0));
  obj("heartdot", "물방울 하트 수세미", "하트 · 별", heart("진분홍").paint("흰색", (x, y) => (x + 12) % 4 === 0 && y % 4 === 2));
  obj("heartstripe", "줄무늬 하트 수세미", "하트 · 별", heart("하늘").paint("흰색", (x, y) => y % 4 < 2));
  obj("diamond", "마름모 수세미", "하트 · 별", board(seq(1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1), "연보라").paint("보라", (x, y) => Math.abs(x) + Math.abs(y - 11) <= 5));
  obj("gem", "보석 수세미", "하트 · 별", board(seq(1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 21, 19, 17), "하늘").paint("민트", (x, y) => y >= 11).paint("흰색", (x, y) => y < 11 && Math.abs(x) === Math.round((y - 1) / 2)));
  const straw = (c) => board(seq(3, 5, 7, 9, 11, 13, 13, 15, 15, 17, 17, 19, 19, 19, 17, 13, 7, 3, 3), c).rows("초록", 16, 19).paint("초록", (x, y) => y === 15 && Math.abs(x) % 4 === 0);
  obj("straw", "딸기 수세미", F, straw("빨강").paint("연노랑", (x, y) => y < 15 && y > 2 && y % 3 === 0 && (x + 20) % 4 === (y % 2 ? 0 : 2)));
  obj("strawpink", "분홍 딸기 수세미", F, straw("분홍").paint("흰색", (x, y) => y < 15 && y > 2 && y % 3 === 0 && (x + 20) % 4 === (y % 2 ? 0 : 2)));
  const apple = (c, h) => board(seq(9, 13, 15, 17, 19, [21, 7], 19, 17, 13, 3, 3, 3), c).rows("갈색", 16, 18).oval(h, -5, 11, 1.6, 2.4);
  obj("apple", "사과 수세미", F, apple("빨강", "연분홍"));
  obj("greenapple", "풋사과 수세미", F, apple("연두", "크림"));
  obj("pear", "서양배 수세미", F, board(seq(9, 13, 15, 17, [19, 5], 17, 15, 13, 11, 9, 9, 9, 7, 3, 3), "노랑").rows("갈색", 18, 19).oval("연노랑", -5, 7, 1.6, 2.6));
  obj("lemonside", "레몬 수세미", F, board(seq(3, 5, 9, 13, 15, 17, [19, 6], 17, 15, 13, 9, 5, 3), "노랑").oval("크림", -5, 11, 1.4, 2.6));
  obj("peachside", "복숭아 수세미", F, board(seq(3, 7, 11, 15, 17, 19, [21, 6], 19, 15, 9), "살구").paint("분홍", (x, y) => x + y > 14).paint("진분홍", (x, y) => x === 0 && y > 9), { cols: ["초록"], extra: [part.sew("잎 (초록, 2개)", "사슬 7코, 2번째 사슬부터 짧은뜨기 1코, 긴뜨기 1코, 한길긴뜨기 2코, 긴뜨기 1코, 짧은뜨기 1코 → 6코", "맨 위에 꿰매 달아요.")] });
  obj("avocado", "아보카도 수세미", F, board(seq(9, 13, 15, 17, [19, 6], 17, 17, 15, 13, 13, 11, 9, 5), "진초록").paint("연두", (x, y) => ((x) / 7.6) ** 2 + ((y - 7.5) / 6) ** 2 <= 1 || (Math.abs(x) <= 4 && y > 11 && y < 17)).oval("갈색", 0, 7, 3.6, 3.6));
  obj("carrot", "당근 수세미", F, board(seq(1, 3, 3, 5, 5, 7, 7, 9, 9, 11, 11, 13, 13, 13, 11, 7, 9, 9, 7), "주황").rows("초록", 16, 19).paint("갈색", (x, y) => (y === 6 && x > 0 && x < 3) || (y === 10 && x < -1 && x > -5) || (y === 13 && x > 2)));
  obj("eggplant", "가지 수세미", F, board(seq(5, 9, 11, [13, 6], 11, 11, 11, 9, 9, 9, 7, 3, 3), "진보라").rows("초록", 14, 17).oval("연보라", -3, 6, 1, 2.6));
  obj("corn", "옥수수 수세미", F, board(seq(5, 9, 11, [13, 9], 11, 11, 9, 7, 5), "노랑").paint("금색", (x, y) => (Math.round(x) + y + 40) % 2 === 0 && y > 9).paint("초록", (x, y) => y <= 9 && Math.abs(x) >= y / 2 - 1));
  obj("pineapple", "파인애플 수세미", F, board(seq(7, 11, 13, [15, 8], 13, 11, 5, 9, 11, 7, 3), "노랑").paint("갈색", (x, y) => y < 14 && ((x + y + 40) % 5 === 0 || (x - y + 80) % 5 === 0)).rows("초록", 14, 18));
  obj("grape", "포도 수세미", F, board(seq(3, 5, 7, 9, 11, 13, 15, 15, 17, 17, 17, 15, 11, 3, 3), "보라").paint("연보라", (x, y) => y < 14 && y % 3 === 0 && (x + 30) % 3 === 0).rows("초록", 13, 13).rows("갈색", 14, 15));
  obj("mushroom", "버섯 수세미", F, board(seq(7, 9, [9, 5], 21, 21, 21, 19, 19, 17, 15, 13, 9), "크림").paint("빨강", (x, y) => y > 7).dots("흰색", [[-6, 10], [-5, 10], [-6, 11], [-5, 11], [2, 9], [3, 9], [2, 10], [3, 10], [-1, 13], [0, 13], [-1, 14], [0, 14], [6, 12], [7, 12]]));
  obj("icecream", "아이스크림 수세미", F, board(seq(1, 3, 3, 5, 5, 7, 7, 9, 9, 11, 11, 13, 17, [17, 4], 15, 13, 9), "연갈색").paint("갈색", (x, y) => y < 13 && (x + y + 40) % 4 === 0).paint("분홍", (x, y) => y >= 13).dots("흰색", [[-5, 16], [2, 15], [5, 18], [-2, 18]]));
  obj("popsicle", "막대 아이스크림 수세미", F, board(seq([3, 5], [13, 15], 11, 7), "베이지").paint("하늘", (x, y) => y > 5).paint("흰색", (x, y) => y > 5 && y < 9).paint("분홍", (x, y) => y > 15));
  obj("cupcake", "컵케이크 수세미", F, board(seq(11, 11, 13, 13, 13, 15, 19, 19, 17, 15, 13, 11, 9, 5, 3), "연갈색").paint("갈색", (x, y) => y < 7 && Math.abs(x) % 3 === 0).paint("연분홍", (x, y) => y >= 7).paint("진분홍", (x, y) => y > 7 && y < 14 && (x + y * 2 + 40) % 7 === 0).rows("빨강", 14, 15));
  obj("bread", "식빵 수세미", F, board(seq([17, 12], 19, 21, 21, 21, 19, 15), "크림").paint("연갈색", (x, y) => y === 1 || (y <= 12 && Math.abs(x) >= 8) || (y > 12 && Math.abs(x) >= (y === 13 ? 9 : y === 17 ? 8 : 10)) || y === 18), { cols: ["검정"], extra: [part.face("검정 실로 눈 두 개와 웃는 입을 놓아 주면 더 귀여워요.")] });
  obj("onigiri", "주먹밥 수세미", F, board(seq(17, 19, 21, 21, 19, 19, 17, 17, 15, 13, 13, 11, 9, 7, 5), "흰색").paint("검정", (x, y) => y < 6 && Math.abs(x) <= 4), { join: "회색" });
  obj("chili", "고추 수세미", F, board(seq(1, 1, 3, 3, 5, 5, 5, 7, 7, 7, 7, 9, 9, 9, 7, 3, 3, 3), "빨강").rows("초록", 14, 18).oval("연분홍", -1.5, 9, 0.7, 2.2));
  obj("radish", "무 수세미", F, board(seq(1, 1, 3, 5, 7, 9, 11, 11, [13, 7], 11, 7, 9, 11, 9), "흰색").paint("연두", (x, y) => y > 11 && y < 17).rows("초록", 17, 20), { join: "연두" });
  obj("acorn", "도토리 수세미", SN, board(seq(1, 5, 9, 11, 13, [15, 5], 19, 19, 17, 13, 3, 3), "연갈색").rows("갈색", 11, 16).paint("진갈색", (x, y) => y > 10 && y < 15 && (x + y + 40) % 2 === 0));
  obj("chestnut", "밤 수세미", SN, board(seq(13, 17, 19, 21, 21, 21, 19, 19, 17, 15, 13, 9, 5, 1), "진갈색").rows("베이지", 1, 4).oval("연갈색", -4, 8, 1, 2));
  obj("squash", "단호박 수세미", SN, board(seq(13, 17, 21, [23, 7], 21, 17, 13, 3, 3), "주황").paint("갈색", (x, y) => y < 14 && (x === 0 || Math.abs(x) === (y > 3 && y < 11 ? 5 : 4))).rows("진초록", 14, 15));
  obj("leaf", "나뭇잎 수세미", SN, board(seq(1, 1, 1, 5, 9, 13, 15, 17, [17, 4], 15, 13, 11, 9, 7, 5, 3, 1), "초록").paint("진초록", (x, y) => x === 0 || (y > 4 && Math.abs(x) === (y % 4) * 1.0 + 1 && y < 17)));
  obj("autumn", "단풍빛 잎 수세미", SN, board(seq(1, 1, 1, 5, 9, 13, 15, 17, [17, 4], 15, 13, 11, 9, 7, 5, 3, 1), "주황").paint("빨강", (x, y) => x > 0).paint("갈색", (x) => x === 0));
  obj("xmas", "크리스마스트리 수세미", SN, board(seq([5, 3], 21, 19, 17, 15, 13, 17, 15, 13, 11, 9, 13, 11, 9, 7, 5, 3, 1), "진초록").rows("갈색", 1, 3).dots("빨강", [[-7, 4], [2, 5], [-3, 7], [5, 9], [-4, 11], [1, 14], [-2, 17]]).dots("노랑", [[6, 5], [-1, 9], [4, 12], [-3, 14], [0, 20], [0, 19]]));
  obj("bell", "종 수세미", SN, board(seq(3, 3, 21, 19, 17, 15, 15, 15, 13, 13, 13, 11, 9, 5, 3, 3), "금색").rows("갈색", 1, 2).rows("빨강", 5, 6).rows("초록", 15, 16));
  obj("ghost", "꼬마 유령 수세미", SN, board(seq([17, 10], 15, 15, 13, 11, 7), "흰색").paint("흰색", () => false).dots("검정", [[-3, 11], [-3, 10], [3, 11], [3, 10], [0, 8]]).dots("분홍", [[-5, 9], [5, 9]]), { join: "연보라" });
  obj("snowbody", "눈사람 수세미", SN, board(seq(9, 13, 15, [17, 5], 15, 11, 9, 11, [13, 4], 11, 13, 7, 7, 7), "흰색").rows("빨강", 11, 11).rows("검정", 18, 21).dots("검정", [[-2, 15], [2, 15], [0, 5], [0, 8]]).dots("주황", [[0, 14], [1, 14]]), { join: "하늘" });
  obj("house", "작은 집 수세미", T, board(seq([17, 9], 23, 21, 19, 17, 15, 13, 11, 9, 7, 5, 3), "크림").paint("빨강", (x, y) => y > 9).paint("갈색", (x, y) => y < 6 && Math.abs(x) <= 1).paint("하늘", (x, y) => y > 3 && y < 8 && Math.abs(Math.abs(x) - 5) <= 1));
  obj("tee", "티셔츠 수세미", T, board(seq([13, 10], 23, 23, 25, 23, 19, 13), "하늘").paint("흰색", (x, y) => y < 11 && y % 3 === 0).cut((x, y) => (y === 16 && Math.abs(x) < 3) || (y === 15 && Math.abs(x) < 2)));
  const dress = (a, b, c) => board(seq(23, 23, 21, 21, 19, 19, 17, 17, 15, 13, 11, 9, 9, 11, 13, 15, 13, 11), a).rows(c, 1, 2).rows(b, 12, 13).cut((x, y) => (y === 18 && Math.abs(x) < 3) || (y === 17 && Math.abs(x) < 2));
  obj("dress", "꼬마 원피스 수세미", T, dress("분홍", "흰색", "진분홍"));
  obj("dressdot", "물방울 원피스 수세미", T, dress("네이비", "빨강", "네이비").paint("흰색", (x, y) => y < 11 && y % 3 === 2 && (x + 20) % 4 === (y % 2 ? 0 : 2)));
  obj("dressyellow", "노란 원피스 수세미", T, dress("노랑", "초록", "흰색"));
  obj("mitten", "벙어리장갑 수세미", T, board(seq([11, 4], [15, 11], 13, 9, 5), "빨강").rows("흰색", 1, 4).paint("흰색", (x, y) => (y === 9 && Math.abs(x) % 4 === 0) || (y === 10 && Math.abs(x) % 4 === 1) || (y === 8 && Math.abs(x) % 4 === 1)), { extra: [part.sew("엄지 (빨강)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: (짧은뜨기 1코, 한 코에 2코) × 3번 → 9코", "3~6단: 늘림 없이 짧은뜨기 9코씩", "납작하게 눌러 옆선 6단 자리에 끼워 함께 이어요.")] });
  obj("umbrella", "우산 수세미", T, board(seq([3, 7], 23, 23, 21, 21, 19, 17, 13, 9, 3), "연갈색").paint("노랑", (x, y) => y > 7).paint("하늘", (x, y) => y > 7 && y < 16 && Math.abs(Math.round(x / 3)) % 2 === 1));
  obj("teapot", "머그잔 수세미", T, board(seq(13, 15, [17, 13]), "민트").rows("흰색", 13, 15).paint("진분홍", (x, y) => Math.abs(x) + Math.abs(y - 7) <= 2), { extra: [part.sew("손잡이 (민트)", "사슬 13코, 2번째 사슬부터 짧은뜨기 12코 → 12코", "2단: 짧은뜨기 12코", "둥글게 휘어 오른쪽 옆선 4단과 12단에 꿰매 달아요.")] });
  obj("cloud", "구름 수세미", T, board(seq(19, 23, 23, 23, 21, 17, 15, 13, 9), "흰색").paint("하늘", (x, y) => y < 3), { join: "하늘", cols: ["검정", "분홍"], extra: [part.face("검정 실로 감은 눈 두 개를 놓고, 볼에 분홍 점을 놓아요.")] });
  obj("balloon", "열기구 수세미", T, board(seq([5, 3], 3, 3, 5, 9, 13, 15, 17, [19, 5], 17, 13, 9), "연갈색").paint("빨강", (x, y) => y > 5).paint("노랑", (x, y) => y > 5 && Math.abs(x) >= 3 && Math.abs(x) <= 5).paint("흰색", (x, y) => y === 13));
  obj("rocket", "로켓 수세미", T, board(seq(5, 7, 17, 15, 13, [11, 9], 9, 7, 5, 3, 1), "흰색").rows("주황", 1, 2).paint("빨강", (x, y) => (y > 2 && y < 7 && Math.abs(x) > 4) || y > 15).oval("파랑", 0, 11, 2.3, 2.3), { join: "하늘" });
  obj("star2", "별빛 네모 수세미", "하트 · 별", board(seq([19, 19]), "네이비").paint("노랑", (x, y) => { const Y = y - 10; return (Math.abs(x) + Math.abs(Y) <= 4) || (x === 0 && Math.abs(Y) <= 7) || (Y === 0 && Math.abs(x) <= 7) || (Math.abs(x) === Math.abs(Y) && Math.abs(x) <= 4); }));
  obj("fish", "물고기 수세미", N, board(seq(3, 9, 13, 17, 19, 21, [23, 3], 21, 19, 17, 13, 9, 3), "하늘").paint("파랑", (x, y) => x > 4 && (x + y) % 3 === 0).paint("네이비", (x) => x > 9).dots("검정", [[-7, 9]]), { extra: [part.sew("꼬리 (네이비)", "사슬 6코, 2번째 사슬부터 짧은뜨기 5코 → 5코", "2단: 첫 코와 마지막 코에 2코씩 → 7코", "3단: 첫 코와 마지막 코에 2코씩 → 9코", "좁은 쪽을 오른쪽 옆선에 꿰매요.")] });
  obj("ladybug", "무당벌레 수세미", N, board(seq(9, 13, 17, 19, [21, 6], 19, 17, 13, 9), "빨강").rows("검정", 13, 14).paint("검정", (x, y) => x === 0 && y < 13).oval("검정", -5, 5, 1.6, 1.6).oval("검정", 5, 5, 1.6, 1.6).oval("검정", -5, 10, 1.6, 1.6).oval("검정", 5, 10, 1.6, 1.6));
  obj("bee", "꿀벌 수세미", N, board(seq(5, 9, 11, 13, [15, 9], 13, 9, 5), "노랑").paint("검정", (x, y) => y < 12 && y % 4 < 2).dots("검정", [[-3, 14], [3, 14]]), { cols: ["흰색"], extra: [part.sew("날개 (흰색, 2개)", "1단: 매직링에 짧은뜨기 6코 → 6코", "2단: 모든 코에 짧은뜨기 2코씩 → 12코", "3단: (짧은뜨기 1코, 한 코에 2코) × 6번 → 18코", "반으로 접어 양옆 9단 자리에 끼워 함께 이어요.")] });
  obj("kitty", "고양이 얼굴 네모 수세미", N, board(seq(15, 19, 21, [21, 9], 21, 21, 21), "베이지").cut((x, y) => y === 13 && Math.abs(x) < 6 || y === 14 && (Math.abs(x) < 7 || Math.abs(x) > 9.5) || y === 15 && (Math.abs(x) < 8 || Math.abs(x) > 9.5)).dots("검정", [[-5, 8], [-5, 7], [5, 8], [5, 7]]).dots("진분홍", [[0, 5], [-1, 6], [0, 6], [1, 6]]));
  obj("bunnyface", "토끼 얼굴 수세미", N, board(seq(13, 17, 19, [19, 7], 17, 15, [15, 8]), "흰색").cut((x, y) => y > 12 && Math.abs(x) < 2 || (y === 20 && (Math.abs(x) < 3 || Math.abs(x) > 6))).paint("분홍", (x, y) => y > 13 && y < 20 && Math.abs(Math.abs(x) - 4.5) < 1).dots("검정", [[-4, 8], [-4, 7], [4, 8], [4, 7]]).dots("진분홍", [[0, 5], [-1, 6], [0, 6], [1, 6]]), { join: "연분홍" });

  /* 공 모양: 6 → 늘림 → 그대로 → 줄임 → 6 */
  function ball(id, n, cs, m, extra, sub) {
    const up = m / 6, xs = [`1단: 매직링에 짧은뜨기 6코 → 6코`];
    let c = 6;
    for (let i = 2; i <= up; i++) { const r = incRound(c, 6, K.sc); c = r.n; xs.push(`${i}단: ${r.text} → ${c}코`); }
    ck(c === m, "공 가장 넓은 단");
    xs.push(`${up + 1}~${up * 2}단: 늘림 없이 짧은뜨기 ${m}코씩`);
    for (let i = up * 2 + 1; c > 6; i++) { const a = c / 6 - 2; ck(Number.isInteger(a) && a >= 0, "공 줄임"); xs.push(`${i}단: ${a ? `(짧은뜨기 ${a}코, 2코 모아뜨기) × 6번` : "모두 2코 모아뜨기"} → ${c - 6}코`); c -= 6; if (c === 12) xs.push("여기서 자투리 수세미 실을 속에 채워요. 솜은 물이 잘 안 빠지니 쓰지 않는 편이 좋아요."); }
    xs.push("남은 6코를 돗바늘로 꿰어 조여요.");
    out.push({ id: "s-" + id, n, g: "scrub", c: sub, craft: "코바늘", lv: 2, sz: `지름 약 ${Math.round((m * 0.55) / Math.PI)}cm`, colors: cs.map((x) => [x, col(x)]), need: NEED(cs), gauge: "짧은뜨기 18코 · 18단이 약 10cm", steps: [{ h: "몸통", xs }, ...extra, { h: "마무리", xs: ["맨 위에 사슬 16코로 걸이 고리를 만들어 달아요."] }], tips: [], pic: { k: "ball", c: col(cs[0]), leaf: cs[1] ? col(cs[1]) : null } });
  }
  ball("ball", "동글이 병 수세미", ["하늘"], 42, [], "기본");
  ball("tangerine", "귤 수세미", ["주황", "초록"], 42, [{ h: "잎 (초록)", xs: ["사슬 6코, 2번째 사슬부터 짧은뜨기 1코, 긴뜨기 1코, 한길긴뜨기 1코, 긴뜨기 1코, 짧은뜨기 1코 → 5코", "맨 위에 꿰매 달아요."] }], F);
  ball("cherrytomato", "방울토마토 수세미", ["빨강", "초록"], 36, [{ h: "꼭지 (초록)", xs: ["매직링에 (사슬 5코, 2번째 사슬부터 빼뜨기 4코, 링에 짧은뜨기 1코) × 5번 → 잎 5장", "맨 위에 꿰매 달아요."] }], F);
  ball("minipumpkin", "꼬마 호박 수세미", ["주황", "진초록"], 48, [{ h: "골 만들기", xs: ["주황 실로 위에서 아래로 여섯 번 감아 당겨 호박 골을 만들어요."] }, { h: "꼭지 (진초록)", xs: ["사슬 5코, 2번째 사슬부터 짧은뜨기 4코 → 4코", "2~3단: 짧은뜨기 4코씩", "돌돌 말아 맨 위에 꿰매요."] }], SN);

  /* 그림 네모 수세미: 색 도안 중 작은 그림을 네모 바탕에 — knit-ai.js 가 도안 자료를 읽은 뒤 부름 */
  function square(x) {
    const h0 = x.chart.g.length, w0 = x.chart.g[0].length, side = Math.max(w0, h0, 18) + 4, cols = side + ((side - w0) % 2), rows = side, top = Math.floor((rows - h0) / 2), left = (cols - w0) / 2;
    const g = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, i) => (x.chart.g[y - top] || [])[i - left] || 0));
    return { id: "q-" + x.id, n: `${x.n} 네모 수세미`, g: "scrub", c: "그림 네모", craft: "코바늘", lv: x.chart.pal.length > 4 ? 3 : 2, sz: `약 ${Math.round(cols * 0.5 + 1)} × ${Math.round(rows * 0.5 + 1)}cm`, bg: x.bg, colors: x.colors, src: x.src, note: x.note,
      need: [["실", `수세미 실 — 바탕색 1가지와 그림 색 ${x.chart.pal.length}가지`], ["바늘", "모사용 코바늘 4/0~5/0호 (2.5~3.0mm)"], ["그 밖에", "돗바늘 · 가위"]], gauge: "짧은뜨기 20코 · 20단이 약 10cm",
      steps: [{ h: "앞판", xs: [`1단: 바탕색으로 사슬 ${cols + 1}코를 만들고 바늘에서 2번째 사슬부터 짧은뜨기 ${cols}코 → ${cols}코`, `2~${rows}단: 도안의 한 칸을 짧은뜨기 한 코로 보고, 아래에서 위로 ${cols}코씩 떠요. 홀수 단은 오른쪽에서 왼쪽으로, 짝수 단은 왼쪽에서 오른쪽으로 읽어요.`, "쓰지 않는 색 실은 코 안에 감싸 넣으며 떠요."] }, { h: "뒤판", xs: [`바탕색으로 짧은뜨기 ${cols}코 × ${rows}단을 떠요.`] }, { h: "두 장 잇기", xs: [`안쪽끼리 맞대고 짧은뜨기로 한 바퀴 돌아요. 위 · 아래는 ${cols}코씩, 옆선은 ${rows}코씩, 모서리 네 곳은 2코씩 더해요 → 모두 ${2 * cols + 2 * rows + 8}코`, hang()] }], tips: [], chart: { g, pal: x.chart.pal }, pic: { k: "chart" } };
  }
  JJ.knitAiScrub = { list: () => out, square, runs, col };
})(typeof window === "undefined" ? globalThis : window);
