/**
 * 조안코안 그림 (2026-11-30) — 작품 종류 일러스트 · 사진 없는 작품 · 챌린지 달성 현황
 * ---------------------------------------------------------
 * 그림: assets/img/knit/<키>-<번호>.webp (사용자가 준비한 수채화 · 투명 배경). 코드로 그리지 않음. 제작 안내는 그 폴더의 README.md
 *   READY 에 적힌 키만 그림을 불러옴 → 그림을 넣으면 READY 에 { 키: 장수 } 를 추가 (색이 다른 그림을 여러 장 넣으면 번갈아 씀)
 *   아직 없는 키는 「뜨개 스와치」(뜨개 조직을 코드로 짠 편물 견본)로 보임 — 사물 그림을 흉내 내지 않음
 * JJ.knitArt.img(키, { i, color, alt })   <img> · of(작품) 작품에 맞는 키 · suggest(글자) 이름 · 종류 글자로 고르기 · name(키)
 */
window.JJ = window.JJ || {};

JJ.knitArt = (function () {
  const READY = {};
  const VER = "1"; // 그림을 바꾸면 올림 (캐시)
  const DIR = "assets/img/knit/";
  // [키, 이름, 찾을 말, 스와치 조직]
  const KINDS = [
    ["sponge", "수세미", /수세미|sponge/i, "round"],
    ["scarf", "목도리", /목도리|머플러|스카프|숄|넥워머|scarf|shawl/i, "rib"],
    ["hat", "모자", /모자|비니|버킷|햇|베레|hat|beanie/i, "cable"],
    ["cardigan", "카디건", /카디건|가디건|cardigan/i, "stock"],
    ["sweater", "스웨터", /스웨터|니트|풀오버|조끼|베스트|탑|원피스|의류|sweater|vest/i, "cable"],
    ["bag", "가방", /가방|파우치|에코백|네트백|bag|pouch/i, "basket"],
    ["socks", "양말", /양말|덧신|sock/i, "rib"],
    ["gloves", "장갑", /장갑|손모아|글러브|glove|mitten/i, "stock"],
    ["doll", "인형", /인형|토끼|곰돌|아미구루미|doll/i, "round"],
    ["goods", "뜨개 소품", /소품|코스터|받침|담요|블랭킷|쿠션|키링|커버|매트/i, "basket"],
    ["yarn", "털실", /털실|실뭉치|기타|yarn/i, "stock"],
  ];
  const BASE = { bag: "bag", clothes: "sweater", scarf: "scarf", hat: "hat", doll: "doll", goods: "goods", etc: "yarn" };
  const PASTEL = ["#EBD690", "#A9B79E", "#E2B8A6", "#A9C3DD", "#CDB9D3", "#E5CBAE", "#B7CFC4", "#E9C2B8"];
  const COLOR_WORDS = [[/빨|레드|red/i, "#DDA09A"], [/주황|오렌지|orange/i, "#E8BC92"], [/노랑|노란|옐로|yellow/i, "#EBD690"], [/연두|라임/, "#C4D19C"], [/초록|그린|green/i, "#A5BD97"], [/하늘|스카이/, "#A9CBE0"], [/파랑|파란|블루|blue/i, "#93AFD2"], [/남색|네이비|navy/i, "#8090B0"], [/보라|퍼플|라벤더|purple/i, "#BBA6CE"], [/분홍|핑크|pink/i, "#E9BFC0"], [/흰|하양|화이트|아이보리|크림/, "#EFE7D4"], [/갈색|브라운|베이지/, "#CDB294"], [/검정|검은|블랙/, "#8A857F"], [/회색|그레이/, "#C2BEB5"]];
  const kind = (k) => KINDS.find(([x]) => x === k) || KINDS[KINDS.length - 1];
  const suggest = (...texts) => { for (const t of texts) { const f = t && KINDS.find(([, , re]) => re.test(t)); if (f) return f[0]; } return ""; };
  const forCat = (id) => suggest(JJ.knit.cat(id).name) || BASE[id] || "yarn";
  const of = (w) => suggest(w.name) || forCat(w.catId);
  const colorOf = (text, i) => (COLOR_WORDS.find(([re]) => re.test(text || "")) || ["", PASTEL[(i || 0) % PASTEL.length]])[1];

  /* ---------- 뜨개 스와치 ---------- */
  const N = 176, cache = new Map();
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, to, k) => { const b = rgb(to); return "#" + rgb(h).map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
  function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  // 실 한 가닥: 부드러운 명암 + 꼬임
  function strand(g, x, y, rx, ry, rot, color, r) {
    g.save();
    g.translate(x, y); g.rotate(rot);
    const gr = g.createLinearGradient(0, -ry, 0, ry), k = r() * 0.12;
    gr.addColorStop(0, mix(color, "#FFFFFF", 0.42 - k)); gr.addColorStop(0.55, mix(color, "#FFFFFF", 0.06)); gr.addColorStop(1, mix(color, "#6B5A48", 0.22 + k));
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
    g.strokeStyle = mix(color, "#FFFFFF", 0.5); g.globalAlpha = 0.35; g.lineWidth = 0.7;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * rx * 0.36 - ry * 0.5, ry * 0.7); g.lineTo(i * rx * 0.36 + ry * 0.5, -ry * 0.7); g.stroke(); }
    g.restore();
  }
  function swatch(stitch, color) {
    const id = stitch + color;
    if (cache.has(id)) return cache.get(id);
    const c = document.createElement("canvas"), g = c.getContext("2d"), M = 12, S = N - M * 2, mid = N / 2;
    const r = rnd([...id].reduce((s, x) => (s * 31 + x.charCodeAt(0)) & 0x7fffff, 7) || 1);
    c.width = c.height = N;
    const V = (x, y, w, h) => { strand(g, x - w * 0.24, y, h * 0.62, w * 0.25, 1.06, color, r); strand(g, x + w * 0.24, y, h * 0.62, w * 0.25, -1.06, color, r); };
    const gap = mix(color, "#5E4F40", 0.36);
    if (stitch === "round") {
      g.fillStyle = gap;
      g.beginPath(); g.arc(mid, mid, S / 2 - 6, 0, 7); g.fill();
      for (let k = 5; k >= 0; k--) {
        const rad = 8 + k * 12.4, n = Math.max(6, Math.round(rad * 0.52)), col = k % 2 ? color : mix(color, "#FFF7E4", 0.4);
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k * 0.2; strand(g, mid + Math.cos(a) * rad, mid + Math.sin(a) * rad, 7.4, 4.1, a + 0.28, col, r); }
      }
    } else {
      // 가장자리가 살짝 고르지 않은 네모 편물
      g.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a), q = S / 2 - 1 + (r() - 0.5) * 1.6, p = 0.3;
        g[i ? "lineTo" : "moveTo"](mid + Math.sign(cx) * Math.pow(Math.abs(cx), p) * q, mid + Math.sign(sy) * Math.pow(Math.abs(sy), p) * q);
      }
      g.closePath();
      g.fillStyle = gap;
      g.fill();
      g.save(); g.clip();
      const w = stitch === "basket" ? 13 : 15.2, h = 12.2;
      for (let y = M - 4, j = 0; y < N; y += h, j++) {
        for (let x = M + w / 2 - 4, i = 0; x < N; x += w, i++) {
          if (stitch === "rib" && i % 3 === 2) strand(g, x, y + 4, w * 0.34, 2.4, 0, color, r);
          else if (stitch === "basket" && (Math.floor(i / 3) + Math.floor(j / 3)) % 2 === 0) strand(g, x, y + 5, w * 0.52, 4, 0, color, r);
          else if (stitch === "cable" && i % 5 < 2) continue;
          else V(x, y + 5, w, h * 1.12);
        }
      }
      if (stitch === "cable") for (let b = 0; b < 3; b++) { const bx = M + 11 + b * w * 5; for (let y = M - 6; y < N; y += 20) { strand(g, bx + 5, y + 6, 14, 6.4, 0.95, color, r); strand(g, bx - 1, y + 15, 14, 6.4, 2.2, color, r); } }
      g.restore();
    }
    // 수채 얼룩 · 보풀
    g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 9; i++) {
      const x = r() * N, y = r() * N, q = 22 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, q);
      gr.addColorStop(0, i % 2 ? "rgba(255,250,236,.2)" : "rgba(120,96,70,.08)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, N, N);
    }
    g.globalCompositeOperation = "source-over";
    g.strokeStyle = mix(color, "#FFFFFF", 0.45); g.lineWidth = 0.6; g.globalAlpha = 0.5;
    for (let i = 0; i < 70; i++) {
      const a = r() * 7, q = (S / 2) * (0.2 + r() * 0.74), x = mid + Math.cos(a) * q, y = mid + Math.sin(a) * q;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3 * (r() - 0.5), y - 3, x + 7 * (r() - 0.5), y - 6 * r()); g.stroke();
    }
    const u8 = Uint8Array.from(atob(c.toDataURL("image/png").split(",")[1]), (x) => x.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([u8], { type: "image/png" }));
    cache.set(id, url);
    return url;
  }
  /* 스와치는 한 장 그리는 데 오래 걸려(휴대폰에서 메뉴가 늦게 열리던 이유) 빈 그림으로 먼저 화면을 띄우고, 한가할 때 한 장씩 그려 채움 */
  const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const waiting = new Map();
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 50);
  function paintNext() {
    const [id, [stitch, color]] = waiting.entries().next().value;
    const url = swatch(stitch, color);
    waiting.delete(id);
    document.querySelectorAll("img[data-swatch]").forEach((el) => { if (el.dataset.swatch === id) { el.src = url; el.removeAttribute("data-swatch"); } });
    if (waiting.size) idle(paintNext);
  }
  function later(stitch, color) {
    const id = stitch + color;
    if (!waiting.size) idle(paintNext);
    waiting.set(id, [stitch, color]);
    return `${EMPTY}" data-swatch="${id}`;
  }
  // 그림 주소(이미 속성에 넣을 수 있는 글자) — o: { i 몇 번째(색 · 그림을 번갈아), color, alt }
  function src(key, o = {}) {
    const k = kind(key), i = o.i || 0;
    if (READY[k[0]]) return `${DIR}${k[0]}-${(i % READY[k[0]]) + 1}.webp?v=${VER}`;
    const color = o.color || PASTEL[(o.i == null ? KINDS.indexOf(k) : i) % PASTEL.length];
    return cache.get(k[3] + color) || later(k[3], JJ.esc(color));
  }
  const img = (key, o = {}) => `<img class="ka" src="${src(key, o)}" alt="${JJ.esc(o.alt || "")}" draggable="false">`;

  return { KINDS: KINDS.map(([key, name]) => ({ key, name })), name: (k) => kind(k)[1], of, forCat, suggest, colorOf, img, ready: (k) => !!READY[kind(k)[0]] };
})();
