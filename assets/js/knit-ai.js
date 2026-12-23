/**
 * 조안코안 › 도안 보기 › AI 추천 (사용자 요청 2026-12-22 「조안이가 넣은 게 아니니 다른 목록으로」)
 * ---------------------------------------------------------
 *   JJ.knitAi.load()            도안 자료를 한 번만 불러옴(AI 추천을 처음 열 때) → 목록
 *   JJ.knitAi.html · mount      도안 보기 탭 안의 「AI 추천」 목록 (views/knit-patterns.js 가 부름)
 *   JJ.knitAi.info(도안, 고른 것) 크기 · 게이지에 맞춘 설명 { sz, need, gauge, steps, tips }
 *   JJ.knitAi.sheet · keep      칸 세기 그림 · 「내 도안에 담기」(그림 파일로 만들어 보통 도안으로 저장)
 * 자료: knit-ai-scrub.js(수세미) · knit-ai-wear.js(옷 · 소품, 코수 계산) · knit-ai-old.js(옛 책 옷 · 안뜨기 무늬) ·
 *       assets/data/knit/ai-charts.json(옛 책 그림 도안) · knit-ai-art.js(모양 그림). 고치면 아래 V 를 바꿀 것.
 * 조안이가 올린 도안(드라이브)과 섞지 않음 — 숫자 · 목록에 더하지 말 것. 저장하는 것은 「담기」를 눌렀을 때뿐.
 */
(function () {
  const V = "20261223-ai2";
  const FILES = ["knit-ai-scrub", "knit-ai-wear", "knit-ai-old", "knit-ai-art"];
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const store = { get(k) { try { return JSON.parse(localStorage.getItem("jj.knit.ai." + k) || "null"); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem("jj.knit.ai." + k, JSON.stringify(v)); } catch (e) {} } };

  /* ---------- 자료 ---------- */
  // 옛 그림 도안 책 — 저작권이 끝난 책만. how: 원본 색이 있으면 그대로, 흑백이면 색은 여기서 고른 것이라고 밝힘
  const BOOKS = [
    ["Jenny Brooks, Patterns for Cross Stitch (1910~1913)", ""],
    ["Royal Society Album of Cross Stitch and Embroidery (1915)", ""],
    ["The Priscilla Juniors' Cross Stitch Book (1914)", "원본은 흑백이라 색은 새로 골랐어요."],
    ["The Priscilla Filet Crochet Book (1911)", ""],
    ["New Filet Crochet Book (1912)", ""],
    ["The Priscilla Filet Crochet Book No. 2 (1914)", ""],
  ];
  const GROUPS = [
    ["all", "전체", "s-heart"], ["scrub", "수세미", "s-bunny"], ["wear", "옷", "w-raglan-w"], ["baby", "아기", "o-bootee1912"],
    ["acc", "모자 · 소품", ""], ["pic", "그림 배색", ""], ["filet", "방안뜨기", ""], ["tex", "무늬뜨기", "t-heart"],
  ];
  const FACE = { acc: "방울 비니", pic: "꼬마 곰", filet: "귀 쫑긋 토끼" }; // 분류 칸의 그림(이름으로)
  const SUBS = {
    scrub: ["동물 얼굴", "과일 · 먹거리", "꽃", "하트 · 별", "계절", "동물 모양", "물건 · 옷", "그림 네모", "기본", "행주"],
    wear: ["스웨터", "가디건", "조끼", "원피스", "치마 · 바지", "케이프 · 숄"],
    baby: ["스웨터", "가디건", "조끼", "원피스", "치마 · 바지", "모자", "양말 · 장갑", "담요", "케이프 · 숄", "소품"],
    acc: ["모자", "목도리", "양말 · 장갑", "집 · 가방"],
    pic: ["동물", "꽃", "과일", "나무", "사람", "집", "물건", "띠", "무늬", "글자"],
    filet: ["동물", "꽃", "과일", "물건", "무늬", "띠", "글자"],
    tex: [],
  };
  const LV = ["", "쉬움", "보통", "차근차근"];
  // 네모 수세미로도 만들 작은 그림(26칸 안쪽)
  const SQUARES = "노란 집,빨간 지붕 집,꼬마 강아지,파란 새,장미 화분,히아신스 화분,튤립 화분,물뿌리개,손잡이 장미 바구니,장미 한 송이,리본 맨 장미나무,마름모 안의 장미,꼬마 곰,꼬마 코끼리,작은 교회,분홍 튤립,파란 나비,분홍 나비,제비꽃 한 송이,노란 네 송이 꽃,고개 숙인 제비꽃,패랭이꽃,분홍 앵초,꼬리 편 공작,회색 코끼리,낙타,초록 기린,뿔 달린 사슴,갈색 말,사자,파란 곰,강아지,분홍 다람쥐,웅크린 토끼,아기 오리,노란 암탉,모이 먹는 닭,꼬리 긴 수탉,클로버,다이아몬드,나뭇가지 부엉이,졸린 부엉이,체크 바구니 장미,백조,초록 거위,작은 붉은 나비,웅크린 고양이,앉은 강아지,앉은 토끼,생쥐,멋쟁이 수탉,무당벌레,노란 점 나방,걷는 돼지,젖소,작은 돛단배,눈꽃 별,작은 별꽃".split(",");
  const NAMES = [["흰색", "ffffff"], ["크림", "fbf3dc"], ["연노랑", "fbeaa6"], ["노랑", "f6d35f"], ["머스터드", "d9b25a"], ["살구", "f7c79e"], ["주황", "ef9a52"], ["벽돌", "c96b45"], ["연분홍", "f9d5dc"], ["분홍", "f0a9b8"], ["진분홍", "dd7a94"], ["자주", "9c4a66"], ["빨강", "d5535a"], ["진빨강", "b83b45"], ["갈색", "9c6b45"], ["연갈색", "cfa377"], ["진갈색", "6b4630"], ["베이지", "e6d3b3"], ["연두", "b7d583"], ["올리브", "8f9660"], ["카키", "bfbf8a"], ["초록", "78ab65"], ["진초록", "4c7d52"], ["짙은 초록", "2f4d40"], ["민트", "a9ddcb"], ["하늘", "a8c6e7"], ["파랑", "5f8fc9"], ["진파랑", "3a6ea5"], ["네이비", "1f3a5f"], ["라벤더", "d3c3ea"], ["보라", "9a7cc0"], ["진보라", "5b4a78"], ["연회색", "d3d5d8"], ["회색", "b5b9bf"], ["진회색", "7c828b"], ["검정", "33343a"]];
  const lab = (h) => { let [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92)); const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const NLAB = NAMES.map(([n, h]) => [n, lab(h)]);
  // 색 이름(어림) — 같은 이름이 겹치면 번호를 붙임
  function names(pal) {
    const seen = {}, raw = pal.map((h) => { const a = lab(h); return NLAB.reduce((m, [n, b]) => { const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; return d < m[1] ? [n, d] : m; }, ["", 1e9])[0]; });
    const count = {}; raw.forEach((n) => { count[n] = (count[n] || 0) + 1; });
    return raw.map((n) => (count[n] > 1 ? `${n} ${(seen[n] = (seen[n] || 0) + 1)}` : n));
  }
  const cm = (v) => String(Math.round(v));
  // 옛 책 그림 한 장 → 도안 (빈 칸 여백을 두른 뒤 뜨는 법을 붙임)
  function fromBook(o) {
    const cells = [];
    o.d.replace(/([A-Z])(\d*)/g, (_, k, n) => { for (let i = n ? Number(n) : 1; i--;) cells.push(k.charCodeAt(0) - 65); return ""; });
    const filet = o.b > 2, w0 = o.w, h0 = cells.length / w0, band = o.c === "띠", edge = [...Array(w0).keys()].every((x) => cells[x]) && [...Array(w0).keys()].every((x) => cells[cells.length - 1 - x]);
    const px = band && w0 > h0 ? 0 : edge ? 0 : filet ? 1 : 2, py = band && h0 > w0 ? 0 : edge ? 0 : band || filet ? 1 : 2, w = w0 + px * 2, h = h0 + py * 2;
    const g = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (y < py || y >= h0 + py || x < px || x >= w0 + px ? 0 : cells[(y - py) * w0 + x - px])));
    const pal = filet ? ["1f3a5f"] : o.p, nm = filet ? ["찬 칸"] : names(pal), one = pal.length === 1;
    const x = { id: o.i, n: o.n, g: filet ? "filet" : "pic", c: o.c, craft: filet ? "코바늘" : "대바늘 · 코바늘", lv: filet ? (w * h < 500 ? 1 : w * h < 1700 ? 2 : 3) : pal.length < 3 && w * h < 600 ? 1 : pal.length < 6 && w * h < 1300 ? 2 : 3, sz: `${w} × ${h}칸`, colors: filet ? [["찬 칸", pal[0]], ["빈 칸", "fffaf0"]] : [["바탕", "fffaf0"], ...pal.map((h2, i) => [nm[i], h2])], src: BOOKS[o.b][0], note: BOOKS[o.b][1], chart: { g, pal }, pic: { k: "chart" } };
    if (filet) Object.assign(x, {
      gauge: "모눈 11칸 × 11칸이 약 10cm (레이스실 기준)", need: [["실", "레이스용 면실 한 가지 색"], ["바늘", "레이스 코바늘 0~2호 (1.5~1.75mm)"], ["완성 크기", `약 ${cm(w * 0.9)} × ${cm(h * 0.9)}cm. 굵은 면실에 코바늘 5/0호면 약 ${cm(w * 1.6)} × ${cm(h * 1.6)}cm`]],
      steps: [
        { h: "방안뜨기 읽는 법", xs: ["빈 칸: 한길긴뜨기 1코, 사슬 2코, 아랫단 2코 건너뛰기", "찬 칸: 한길긴뜨기 3코 (옆 칸과 이어질 때 세로줄 1코는 같이 써요)", "맨 아랫줄 오른쪽 끝에서 시작해요. 1단은 오른쪽에서 왼쪽, 2단은 왼쪽에서 오른쪽으로 번갈아 읽어요."] },
        { h: "시작", xs: [`기초 사슬 ${w * 3 + 1}코를 떠요 (${w}칸 × 3코 + 1코).`, g[h - 1][w - 1] ? "첫 칸이 찬 칸이라 사슬 2코를 더 뜨고, 바늘에서 4번째 사슬부터 한길긴뜨기를 해요. 건너뛴 사슬이 첫 코가 돼요." : "첫 칸이 빈 칸이라 사슬 4코를 더 뜨고, 바늘에서 8번째 사슬에 한길긴뜨기를 해요. 건너뛴 사슬이 첫 빈 칸이 돼요.", `도안대로 ${h}단까지 떠요. 찬 칸 하나는 3코, 한 단은 모두 ${w * 3 + 1}코예요.`] },
        { h: "단 시작", xs: ["찬 칸으로 시작할 때는 기둥코 사슬 3코(첫 한길긴뜨기)로, 빈 칸으로 시작할 때는 사슬 5코(한길긴뜨기 1코 + 사슬 2코)로 올라가요.", "찬 칸 아래가 빈 칸이면 사슬 고리 안에 한길긴뜨기 2코를 넣어요."] },
        { h: "마무리", xs: [band ? "원하는 길이가 될 때까지 무늬를 되풀이해요. 커튼 · 수건 끝단에 꿰매면 예뻐요." : "둘레에 짧은뜨기를 두르고, 물에 적셔 핀으로 펴서 말려요. 장식 매트 · 커튼 · 가방 앞판에 어울려요."] },
      ],
    });
    else Object.assign(x, {
      gauge: "한 칸이 한 코 · 한 단", need: [["실", `바탕색 1가지와 그림 색 ${pal.length}가지`], ["바늘", "실에 맞는 대바늘이나 코바늘"], ["완성 크기", `10cm에 22코 · 30단이면 약 ${cm(w / 2.2)} × ${cm(h / 3)}cm, 짧은뜨기(10cm에 18코 · 18단)면 약 ${cm(w / 1.8)} × ${cm(h / 1.8)}cm`]],
      steps: [
        { h: "읽는 법", xs: ["한 칸이 한 코, 한 줄이 한 단이에요. 맨 아랫줄 오른쪽 끝에서 시작해요.", "대바늘로 평평하게 뜰 때: 홀수 단은 겉뜨기로 오른쪽부터, 짝수 단은 안뜨기로 왼쪽부터 읽어요. 원통이면 늘 오른쪽부터 읽어요.", "코바늘 짧은뜨기도 단마다 방향을 바꿔 읽어요."] },
        { h: "넣는 방법 고르기", xs: [one || band ? "배색뜨기: 쓰지 않는 실을 뒤로 느슨하게 걸치며 떠요. 5코 넘게 건너뛸 때는 뒤에서 한 번 감아 줘요." : "인타르시아: 색 덩어리마다 실뭉치를 따로 두고, 색이 바뀌는 자리에서 두 실을 한 번 꼬아요.", "메리야스 자수: 다 뜬 편물 위에 돗바늘로 코 모양을 따라 덧수놓아요. 가장 쉬워요."] },
        { h: "어디에 쓸까요", xs: [band ? `스웨터 밑단 · 소매 · 모자 둘레에 ${w > h ? "가로" : "세로"}로 되풀이해요. 전체 코 수를 무늬 폭으로 나눠 가운데를 맞춰요.` : `그림 폭이 ${w}코예요. 넣을 편물의 코 수에서 ${w}코를 빼고 반으로 나눠 양옆 바탕 코를 정해요.`] },
      ],
    });
    return x;
  }

  const addScript = (n) => new Promise((ok, no) => { const el = document.createElement("script"); el.src = `assets/js/${n}.js?v=${V}`; el.async = false; el.onload = ok; el.onerror = () => { el.remove(); no(new Error("도안을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.")); }; document.head.append(el); });
  let wait = null, all = null, byId = null;
  function load() {
    return (wait = wait || Promise.all([fetch(`assets/data/knit/ai-charts.json?v=${V}`).then((r) => { if (!r.ok) throw new Error("도안을 불러오지 못했어요."); return r.json(); }), ...FILES.map(addScript)]).then(([raw]) => {
      const book = raw.map(fromBook), pick = new Map(book.filter((x) => x.g === "pic").map((x) => [x.n, x]));
      const squares = SQUARES.map((n) => pick.get(n)).filter(Boolean).map((x) => JJ.knitAiScrub.square({ ...x, chart: trim(x.chart), bg: "fbf3dc", colors: [["바탕 크림", "fbf3dc"], ...x.colors.slice(1)] })).map((x) => ({ ...x, chart: { ...x.chart, zero: "fbf3dc" } }));
      const scrub = JJ.knitAiScrub.list();
      scrub.forEach((x) => { if (x.chart) x.voidBlank = 1; });
      all = [...scrub, ...squares, ...JJ.knitAiWear.list(), ...JJ.knitAiOld.list(), ...book, ...JJ.knitAiOld.tex()];
      const at = (x) => { const i = (SUBS[x.g] || []).indexOf(x.c); return i < 0 ? 99 : i; }; // 분류 안에서는 세부 분류 순서대로
      all = all.map((x, i) => [at(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((y) => y[2]);
      byId = new Map(all.map((x) => [x.id, x]));
      return all;
    }).catch((e) => { wait = null; throw e; }));
  }
  // 둘레의 빈 칸을 덜어 냄(네모 수세미는 자기 여백을 두름)
  function trim(c) { let g = c.g; while (g.length && g[0].every((v) => !v)) g = g.slice(1); while (g.length && g[g.length - 1].every((v) => !v)) g = g.slice(0, -1); const on = g[0].map((_, i) => g.some((r) => r[i])), a = on.indexOf(true), b = on.lastIndexOf(true); return { ...c, g: g.map((r) => r.slice(a, b + 1)) }; }

  /* ---------- 크기 · 게이지 ---------- */
  const firstSize = (x) => { const s = x.sizes; return s ? (s[Math.floor((s.length - 1) / 2)] || s[0])[0] : ""; };
  // opt: { size, gauge: [코, 단] } — 옷은 여기서 코 수를 다시 계산
  function info(x, opt = {}) {
    if (!x.make) return { sz: x.sz, need: x.need, gauge: x.gauge, steps: x.steps, tips: x.tips || [] };
    const size = x.sizes && x.sizes.some(([k]) => k === opt.size) ? opt.size : firstSize(x);
    return { tips: [], ...JJ.knitAiWear.build(x, size, x.noGauge ? null : opt.gauge), size };
  }

  /* ---------- 목록 ---------- */
  const f = { g: "all", c: "", q: "", lv: "", craft: "" };
  let kept = { n: 0, y: 0 }; // 도안을 보고 돌아왔을 때 보던 자리
  const hit = (x) => (f.g === "all" || x.g === f.g) && (!f.c || x.c === f.c) && (!f.lv || String(x.lv) === f.lv) && (!f.craft || x.craft.includes(f.craft)) && (!f.q || `${x.n}${x.c}${x.craft}${x.src || ""}`.toLowerCase().replace(/\s+/g, "").includes(f.q.toLowerCase().replace(/\s+/g, "")));
  // 전체: 비슷한 것만 줄지어 나오지 않게 분류를 번갈아 섞음(늘 같은 순서)
  function mixAll(xs) {
    const by = {}; xs.forEach((x) => (by[x.g] = by[x.g] || []).push(x));
    const out = []; GROUPS.forEach(([k]) => (by[k] || []).forEach((x, i, l) => out.push([(i + 0.5) / l.length, x])));
    return out.sort((a, b) => a[0] - b[0]).map((y) => y[1]);
  }
  const found = () => { const xs = all.filter(hit); return f.g === "all" ? mixAll(xs) : xs; };
  const card = (x) => `<li class="kai-item"><a class="kai-card" href="#/knit/ai/${esc(x.id)}" data-ai="${esc(x.id)}"><canvas data-pic="${esc(x.id)}" aria-hidden="true"></canvas><b>${esc(x.n)}</b><small><i class="kai-lv kai-lv--${x.lv}">${LV[x.lv]}</i>${esc(x.g === "pic" || x.g === "filet" ? x.sz : x.craft)}</small></a></li>`;
  const dd = (name, text, on) => `<button class="kn-dd${on ? " is-set" : ""}" type="button" data-aidd="${name}" aria-haspopup="listbox" aria-expanded="false"><span>${esc(text)}</span></button>`;
  function groupsHtml() {
    return GROUPS.map(([k, l, pic]) => { const n = k === "all" ? all.length : all.filter((x) => x.g === k).length, p = pic || (all.find((x) => x.g === k && x.n === FACE[k]) || {}).id || ""; return `<button type="button" class="kai-g${f.g === k ? " is-on" : ""}" data-aig="${k}" aria-pressed="${f.g === k}"><canvas data-pic="${esc(p)}" aria-hidden="true"></canvas><span>${l}<small>${n}</small></span></button>`; }).join("");
  }
  function subsHtml() {
    const xs = (SUBS[f.g] || []).filter((c) => all.some((x) => x.g === f.g && x.c === c));
    return xs.length ? [["", "모두"], ...xs.map((c) => [c, c])].map(([k, l]) => `<button type="button" class="kai-sub${f.c === k ? " is-on" : ""}" data-aic="${esc(k)}" aria-pressed="${f.c === k}">${esc(l)}</button>`).join("") : "";
  }
  // nav: 「내 도안 | AI 추천」 (views/knit-patterns.js) — 찾기 도구와 한 줄에
  const html = (nav) => `<div class="kai" data-kai>
      <div class="kai-top">${nav}<div class="kai-tools"><input class="kn-search" type="search" data-aiq value="${esc(f.q)}" placeholder="도안 이름 검색" aria-label="AI 추천 도안 검색" maxlength="40" autocomplete="off"><span data-aidds></span><button type="button" class="kai-luck" data-ailuck>골라 줘</button></div></div>
      <div class="kai-gs" data-aigs role="group" aria-label="분류">${all ? groupsHtml() : ""}</div>
      <div class="kai-subs" data-aisubs role="group" aria-label="세부 분류">${all ? subsHtml() : ""}</div>
    </div>
    <div class="pg-fill kai-list" data-ailist><p class="kai-wait" role="status">도안을 펼치고 있어요.</p></div>`;

  // 그림: 화면에 보이는 것만 그림
  const PR = () => Math.min(2, window.devicePixelRatio || 1);
  function paintPic(cv) {
    const x = byId.get(cv.dataset.pic), s = Math.round((cv.clientWidth || 120) * PR());
    if (!x || !s) return;
    cv.width = cv.height = s;
    const pad = Math.round(s * (x.chart ? 0.1 : 0.05));
    JJ.knitAiArt.draw(cv.getContext("2d"), cv.closest(".kai-g") ? { ...x, voidBlank: 1 } : x, pad, pad, s - pad * 2);
  }
  function mount({ body }) {
    const $ = (s) => body.querySelector(s), STEP = 48;
    let alive = true, xs = [], shown = 0, tail = null;
    const eye = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { eye.unobserve(e.target); paintPic(e.target); } }), { rootMargin: "300px" });
    const more = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) add(STEP); }, { rootMargin: "600px" });
    const look = (el) => el.querySelectorAll("canvas[data-pic]").forEach((c) => { if (!c.dataset.on) { c.dataset.on = 1; eye.observe(c); } });
    function add(n) {
      const ul = $(".kai-grid"); if (!ul || shown >= xs.length) return;
      ul.insertAdjacentHTML("beforeend", xs.slice(shown, shown + n).map(card).join(""));
      shown = Math.min(xs.length, shown + n); look(ul);
      if (shown >= xs.length && tail) { more.unobserve(tail); tail.textContent = f.g === "pic" || f.g === "filet" ? "저작권이 끝난 옛 도안 책에서 옮겼어요." : "코 수를 계산해 만든 도안이에요. 뜨기 전에 게이지부터 맞춰 주세요."; }
    }
    function list(first) {
      xs = found(); shown = 0;
      const box = $("[data-ailist]");
      box.innerHTML = xs.length ? `<ul class="kai-grid" role="list"></ul><p class="kai-tail" data-aitail></p>` : `<div class="kn-none"><p>${f.q && f.g !== "all" ? "이 분류에는 찾는 도안이 없어요." : "찾는 도안이 없어요."}</p>${f.q && f.g !== "all" ? '<button class="kn-link" type="button" data-aiwide>전체에서 찾기</button>' : '<button class="kn-link" type="button" data-aireset>조건 지우기</button>'}</div>`;
      tail = $("[data-aitail]");
      if (first) { add(Math.max(STEP, kept.n)); box.scrollTop = kept.y; } else { add(STEP); box.scrollTop = 0; }
      if (tail && shown < xs.length) more.observe(tail);
    }
    const dds = () => { $("[data-aidds]").innerHTML = dd("craft", f.craft || "대바늘 · 코바늘", f.craft) + dd("lv", f.lv ? LV[f.lv] : "난이도", f.lv); };
    function head() { const gs = $("[data-aigs]"), x = gs.scrollLeft; gs.innerHTML = groupsHtml(); gs.scrollLeft = x; look(gs); $("[data-aisubs]").innerHTML = subsHtml(); dds(); }
    function boot() {
      load().then(() => {
        if (!alive) return;
        const n = document.querySelector("[data-aicount]"); if (n) n.textContent = all.length;
        head(); list(true);
      }).catch((e) => { if (alive) $("[data-ailist]").innerHTML = `<div class="kn-none"><p>${esc(e.message)}</p><button class="kn-link" type="button" data-airetry>다시 시도</button></div>`; });
    }
    const onClick = (e) => {
      const a = e.target.closest("[data-ai]"), b = e.target.closest("button");
      if (a) { kept = { n: shown, y: $("[data-ailist]").scrollTop }; return; }
      if (!b || !(b.closest("[data-kai]") || b.closest("[data-ailist]"))) return;
      const s = b.dataset;
      if ("airetry" in s) boot();
      else if (!all) return;
      else if (s.aig) { f.g = s.aig; f.c = ""; head(); list(); }
      else if ("aic" in s) { f.c = s.aic; $("[data-aisubs]").querySelectorAll("button").forEach((y) => { const on = y.dataset.aic === f.c; y.classList.toggle("is-on", on); y.setAttribute("aria-pressed", String(on)); }); list(); }
      else if ("ailuck" in s) { const l = xs.length ? xs : all; kept = { n: shown, y: $("[data-ailist]").scrollTop }; JJ.router.go(`/knit/ai/${l[Math.floor(Math.random() * l.length)].id}`); }
      else if ("aiwide" in s) { f.g = "all"; f.c = ""; head(); list(); }
      else if ("aireset" in s) { Object.assign(f, { c: "", q: "", lv: "", craft: "" }); $("[data-aiq]").value = ""; head(); list(); }
      else if (s.aidd) JJ.overlay.menu(b, { items: (s.aidd === "lv" ? [["", "모든 난이도"], ["1", LV[1]], ["2", LV[2]], ["3", LV[3]]] : [["", "대바늘 · 코바늘"], ["대바늘", "대바늘"], ["코바늘", "코바늘"]]).map(([k, l]) => ({ value: k, on: f[s.aidd] === k, html: `<span>${l}</span><em></em>` })), onPick: (v) => { f[s.aidd] = v; dds(); list(); } });
    };
    let t = 0;
    const onInput = (e) => { if (!e.target.matches("[data-aiq]")) return; f.q = e.target.value; clearTimeout(t); t = setTimeout(() => alive && all && list(), 160); };
    body.addEventListener("click", onClick); body.addEventListener("input", onInput);
    dds(); boot();
    return { draw() {}, free() { alive = false; clearTimeout(t); eye.disconnect(); more.disconnect(); body.removeEventListener("click", onClick); body.removeEventListener("input", onInput); } };
  }

  /* ---------- 칸 도안 그림: 칸 경계를 정확히 아는 그림 → 칸 세기 격자를 미리 맞춰 둠 ---------- */
  function sheet(x, long = 2200) {
    const c = x.chart, h = c.g.length, w = c.g[0].length, q = Math.max(12, Math.min(48, Math.floor(long / Math.max(w, h)))), m = Math.round(Math.max(q, 26)), cv = document.createElement("canvas");
    cv.width = w * q + m * 2; cv.height = h * q + m * 2;
    const g = cv.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = `#${c.zero || "fffaf0"}`; g.fillRect(m, m, w * q, h * q);
    c.g.forEach((r, y) => r.forEach((v, i) => { if (v) { g.fillStyle = `#${c.pal[v - 1]}`; g.fillRect(m + i * q, m + y * q, q, q); } }));
    if (x.voidBlank) c.g.forEach((r, y) => r.forEach((v, i) => { if (!v) { g.fillStyle = "#e4e4e0"; g.fillRect(m + i * q, m + y * q, q, q); } })); // 코가 없는 자리
    for (const [n, v] of [[w, 1], [h, 0]]) for (let i = 0; i <= n; i++) { const k = v ? i : h - i, ten = (v ? w - i : i) % 10 === 0, t = ten ? 3 : 1; g.fillStyle = ten ? "#5a6677" : "#a9b0ba"; const p = m + k * q - (ten ? 1 : 0); v ? g.fillRect(p, m, t, h * q + 1) : g.fillRect(m, p, w * q + 1, t); }
    g.fillStyle = "#5a6677"; g.font = `${Math.max(12, Math.min(18, q * 0.6))}px Paperlogy, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 5; i <= w; i += 5) g.fillText(i, m + (w - i + 0.5) * q, m + h * q + m / 2);
    for (let i = 5; i <= h; i += 5) g.fillText(i, m + w * q + m / 2, m + (h - i + 0.5) * q);
    const X = Array.from({ length: w + 1 }, (_, i) => (m + i * q + 0.5) / cv.width), Y = Array.from({ length: h + 1 }, (_, i) => (m + i * q + 0.5) / cv.height);
    return { cv, seed: { g: [X[0], Y[0], X[w], Y[h], w, h], gx: X, gy: Y } };
  }
  function sow(key, seed) { try { const k = `jj.knit.count.${key}`; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(seed)); } catch (e) {} }
  function count(x) {
    const s = sheet(x), key = `ai.${x.id}`;
    sow(key, s.seed);
    JJ.knitCount.open({ title: x.n, key, draw: async () => { const { cv } = sheet(x); return cv; } });
  }

  /* ---------- 내 도안에 담기 ---------- */
  // 설명 쪽(A4 비율): 제목 · 모양 그림 · 준비물 · 뜨는 방법. 글이 길면 다음 쪽으로
  function pages(x, d, title) {
    const W = 1240, H = 1754, M = 90, out = [];
    let g, y;
    const page = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.textBaseline = "top"; out.push(c); y = M; };
    const wrap = (t, w) => { const ls = []; let l = ""; for (const p of String(t).split(/(\s+)/)) { if (g.measureText(l + p).width > w && l.trim()) { ls.push(l.trim()); l = p.trimStart(); } else l += p; while (g.measureText(l).width > w) { let n = l.length - 1; while (g.measureText(l.slice(0, n)).width > w) n--; ls.push(l.slice(0, n)); l = l.slice(n); } } if (l.trim()) ls.push(l.trim()); return ls; };
    const say = (t, o = {}) => { const px = o.px || 27, lh = Math.round(px * 1.55), set = () => { g.font = `${o.w || 300} ${px}px Paperlogy, sans-serif`; g.fillStyle = o.c || "#2A3A50"; }; set(); const left = o.x || M, ls = wrap(t, (o.r || W - M) - left); if (y + Math.min(ls.length, 2) * lh > H - M) { page(); set(); } ls.forEach((l, i) => { if (y + lh > H - M) { page(); set(); } if (o.dot && !i) { g.fillStyle = "#7FA8D6"; g.beginPath(); g.arc(left - 20, y + px * 0.55, 5, 0, 7); g.fill(); set(); } g.fillText(l, left, y); y += lh; }); y += o.after || 0; };
    page();
    JJ.knitAiArt.draw(g, x, W - M - 330, M, 330);
    const R = W - M - 370;
    say(title, { px: 50, w: 400, c: "#1F3A5F", r: R, after: 14 });
    say([d.sz, LV[x.lv], x.craft].join(" · "), { px: 26, r: R, after: 10 });
    if (d.gauge) say(`게이지: ${d.gauge}`, { px: 26, r: R });
    y = Math.max(y, M + 350);
    say("준비물", { px: 34, w: 400, c: "#1F3A5F", after: 8 });
    d.need.forEach(([k, v]) => say(`${k}: ${v}`, { x: M + 30, dot: 1, after: 4 }));
    if (x.colors && x.colors.length > 1) say(`색: ${x.colors.map(([n]) => n).join(", ")}`, { x: M + 30, dot: 1 });
    y += 20;
    d.steps.forEach((s) => { if (y > H - M - 130) page(); say(s.h, { px: 34, w: 400, c: "#1F3A5F", after: 8 }); s.xs.forEach((t) => say(t, { x: M + 30, dot: 1, after: 6 })); y += 18; });
    [...(d.tips || []), x.note, x.src ? `원본: ${x.src}. 저작권이 끝난 책에서 옮겼어요.` : "코 수를 계산해 만든 도안이에요. 뜨기 전에 게이지부터 맞춰 주세요."].filter(Boolean).forEach((t) => say(t, { px: 23, c: "#6B7686", after: 4 }));
    return out;
  }
  const blobOf = (c) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("도안 그림을 만들지 못했어요."))), "image/png"));
  const titleOf = (x, d) => (d.size && x.sizes.length > 1 ? `${x.n} (${x.sizes.find(([k]) => k === d.size)[1]})` : x.n);
  const TAG = "AI 추천";
  const keptAs = (x, d) => JJ.knit.patterns().find((p) => p.name === titleOf(x, d) && String(p.source || "").startsWith(TAG));
  // 작품 종류: 이름이 맞는 종류 → 없으면 「기타」 → 첫 종류
  function catFor(x) {
    const cs = JJ.knit.cats(), want = [x.g === "scrub" ? "수세미" : "", ...(x.c === "집 · 가방" ? [["bag", "net"].includes(x.pic.t) ? "가방" : "소품"] : (x.c || "").split(" · ")), { baby: "아기", wear: "옷", acc: "소품" }[x.g] || "", /스웨터|가디건|조끼|원피스|치마|케이프/.test(x.c) ? "의류" : "", "소품", "기타"].filter(Boolean);
    for (const w of want) { const c = cs.find((y) => y.name.includes(w)); if (c) return c.id; }
    return (cs[0] || {}).id || "";
  }
  async function keep(x, d, say) {
    const D = JJ.knit, K = JJ.knitDoc, up = [], title = titleOf(x, d);
    if (document.fonts) await Promise.all([300, 400].map((w) => document.fonts.load(`${w} 30px Paperlogy`, "뜨개"))).catch(() => {});
    const s = x.chart ? sheet(x) : null, cvs = [...(s ? [s.cv] : []), ...pages(x, d, title)], files = [];
    try {
      let thumb = null;
      for (let i = 0; i < cvs.length; i++) {
        say(`담는 중 ${i + 1}/${cvs.length}`);
        const n = await K.prepare(new File([await blobOf(cvs[i])], `${title} ${i + 1}.png`, { type: "image/png" }));
        files.push(await K.upload(n, () => {}, (id) => up.push(id)));
      }
      const c = document.createElement("canvas"); c.width = c.height = 420;
      const g = c.getContext("2d"); g.fillStyle = "#FFFDF6"; g.fillRect(0, 0, 420, 420); JJ.knitAiArt.draw(g, x, 30, 30, 360);
      thumb = await K.uploadThumb(c.toDataURL("image/jpeg", 0.85)); up.push(thumb.id);
      const id = D.newId("pt");
      D.send([{ coll: "patterns", item: { id, name: title.slice(0, 100), catId: catFor(x), source: `${TAG}${x.src ? ` · ${x.src}` : ""}`.slice(0, 300), date: D.today(), files, pages: files.length, thumb, cover: null, samples: [], createdAt: new Date().toISOString() } }]);
      if (s) sow(JSON.stringify([K.account(), id, JSON.stringify(files.map(K.fileVersion)), 1]), s.seed); // 1쪽 칸 세기 격자
      return id;
    } catch (e) { if (up.length) K.discard(up); throw e; }
    finally { cvs.forEach((c) => { c.width = c.height = 0; }); }
  }

  JJ.knitAi = { load, get: (id) => (byId ? byId.get(id) : null), total: () => (all ? all.length : 0), html, mount, info, sheet, count, keep, keptAs, titleOf, paintPic, pages, firstSize, store, LV, groupName: (x) => (GROUPS.find(([k]) => k === x.g) || ["", ""])[1] };
})();
