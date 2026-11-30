/**
 * 뜨개바늘 추천 자료 (2026-11-29)
 * ---------------------------------------------------------
 * 호수 체계(일본 · 한국 호수, 미국 US, 레이스용)는 서로 다른 것이라 따로 두고, 각각의 mm 를 함께 보여 줌 (같은 숫자라도 합치지 않음)
 *   mm 규격 · US: Craft Yarn Council 「Hooks & Needles」   일본 대바늘: 0호 2.1mm 부터 0.3mm 씩 15호 6.6mm
 *   모사용 코바늘 호수: 국내 판매 표기(2/0호 2.0 … 10/0호 6.0), 7.5/0호 4.5mm · 점보 7 · 8 · 10 · 12mm: 일본 표기
 * 저장은 글자 그대로(작품의 tool, 여러 개는 ", " 로 이음) — 목록에 없는 바늘도 적을 수 있음. 그래서 이름에 쉼표를 쓰지 않음
 */
window.JJ = window.JJ || {};

JJ.knitNeedles = (function () {
  const mm = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n)) + "mm";
  const list = [];
  const add = (cat, label, o) => list.push({ cat, label, mm: null, ho: [], us: [], cm: null, note: "", alias: "", ...o });
  const CATS = ["코바늘", "대바늘", "줄바늘", "장갑바늘(양끝바늘)", "튀니지 코바늘", "기타 바늘"];

  /* 코바늘 */
  [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9, 10, 12, 15].forEach((n) => add("코바늘", `코바늘 ${mm(n)}`, { mm: n }));
  [["2/0", 2], ["3/0", 2.3], ["4/0", 2.5], ["5/0", 3], ["6/0", 3.5], ["7/0", 4], ["7.5/0", 4.5], ["8/0", 5], ["9/0", 5.5], ["10/0", 6]]
    .forEach(([h, n]) => add("코바늘", `모사용 코바늘 ${h}호 (${mm(n)})`, { mm: n, ho: [h, h.replace("/0", "")], note: "한국 · 일본 호수", alias: "모사용" }));
  [7, 8, 10, 12].forEach((n) => add("코바늘", `점보 코바늘 ${mm(n)}`, { mm: n, note: "점보", alias: "점보 왕코바늘" }));
  [["0", 1.75], ["2", 1.5], ["4", 1.25], ["6", 1], ["8", 0.9], ["10", 0.75], ["12", 0.6], ["14", 0.5]]
    .forEach(([h, n]) => add("코바늘", `레이스 코바늘 ${h}호 (${mm(n)})`, { mm: n, ho: [h], note: "레이스용 호수", alias: "레이스" }));
  [["B-1", 2.25], ["C-2", 2.75], ["D-3", 3.25], ["E-4", 3.5], ["F-5", 3.75], ["G-6", 4], ["7", 4.5], ["H-8", 5], ["I-9", 5.5], ["J-10", 6], ["K-10½", 6.5], ["L-11", 8], ["M/N-13", 9], ["N/P-15", 10]]
    .forEach(([u, n]) => add("코바늘", `코바늘 US ${u} (${mm(n)})`, { mm: n, us: [u.toLowerCase(), ...u.toLowerCase().split("-")], note: "미국 호수", alias: "us 미국" }));

  /* 대바늘 */
  const SIZES = [1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9, 10, 12, 15, 20, 25];
  SIZES.forEach((n) => add("대바늘", `대바늘 ${mm(n)}`, { mm: n }));
  for (let h = 0; h <= 15; h++) { const n = Math.round((2.1 + h * 0.3) * 10) / 10; add("대바늘", `대바늘 ${h}호 (${mm(n)} · 일본 호수)`, { mm: n, ho: [String(h)], note: "일본 호수", alias: "일본" }); }
  [["000", 1.5], ["00", 1.75], ["0", 2], ["1", 2.25], ["2", 2.75], ["3", 3.25], ["4", 3.5], ["5", 3.75], ["6", 4], ["7", 4.5], ["8", 5], ["9", 5.5], ["10", 6], ["10½", 6.5], ["11", 8], ["13", 9], ["15", 10], ["17", 12.75], ["19", 15], ["35", 19], ["50", 25]]
    .forEach(([u, n]) => add("대바늘", `대바늘 US ${u} (${mm(n)})`, { mm: n, us: [u, u.replace("½", ".5")], note: "미국 호수", alias: "us 미국" }));

  /* 줄바늘 — 줄 길이는 흔한 것만 (적으면 나옴) */
  SIZES.forEach((n) => add("줄바늘", `줄바늘 ${mm(n)}`, { mm: n, alias: "케이블" }));
  SIZES.forEach((n) => [23, 40, 60, 80, 100, 120].forEach((c) => add("줄바늘", `줄바늘 ${mm(n)} ${c}cm`, { mm: n, cm: c, note: `줄 ${c}cm`, alias: "케이블" })));

  SIZES.filter((n) => n <= 10).forEach((n) => add("장갑바늘(양끝바늘)", `장갑바늘 ${mm(n)}`, { mm: n, alias: "양끝바늘 장갑바늘 dpn" }));
  [2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9, 10, 12].forEach((n) => add("튀니지 코바늘", `튀니지 코바늘 ${mm(n)}`, { mm: n, alias: "아프간바늘 튀니지" }));
  ["꽈배기바늘", "돗바늘", "조립식 줄바늘 팁", "포크바늘(헤어핀 레이스)", "룸 후크(뜨개틀 바늘)"].forEach((t) => add("기타 바늘", t, { alias: "기타" }));

  const flat = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
  list.forEach((x) => { x.text = flat(`${x.cat} ${x.label} ${x.alias}`); });

  // 낱말마다 모두 맞아야 함. 「4mm」 굵기 · 「5호」 호수 · 「us8」 미국 호수 · 「80cm」 줄 길이 · 숫자만이면 굵기나 호수
  function hit(x, w) {
    let m;
    if ((m = w.match(/^(\d+(?:\.\d+)?)mm$/))) return x.mm === Number(m[1]);
    if ((m = w.match(/^(\d+(?:\.\d+)?(?:\/0)?)호$/))) return x.ho.includes(m[1]);
    if ((m = w.match(/^us-?([\w½/.-]+)$/))) return x.us.includes(m[1]);
    if ((m = w.match(/^(\d+)cm$/))) return x.cm === Number(m[1]);
    if (/^\d+(\.\d+)?(\/0)?$/.test(w)) return x.mm === Number(w) || x.ho.includes(w) || x.us.includes(w) || x.cm === Number(w);
    return x.text.includes(flat(w));
  }
  function search(q, max) {
    const words = String(q || "").toLowerCase().replace(/(\d)\s+(mm|호|cm)/g, "$1$2").replace(/us\s+(\S)/g, "us$1").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const first = flat(words[0]);
    const xs = list.filter((x) => words.every((w) => hit(x, w)) && (x.cm == null || words.some((w) => /^\d+(cm)?$/.test(w) && x.cm === parseInt(w, 10))));
    const rank = (x) => (flat(x.label).startsWith(first) ? 0 : x.cat.startsWith(words[0]) ? 1 : 2);
    return xs.map((x, i) => [rank(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max || 40).map((r) => r[2]);
  }
  /* 모바일 선택 화면(knit-pick.js): 종류마다 규격별 묶음 */
  const plain = (x) => ({ label: x.label, big: x.mm == null ? x.label : mm(x.mm).replace("mm", ""), small: x.mm == null ? "" : "mm" });
  const ho = (x) => ({ label: x.label, big: x.ho[0] + "호", small: mm(x.mm) });
  const us = (x) => ({ label: x.label, big: x.label.match(/US (\S+)/)[1], small: mm(x.mm) });
  const KINDS = {
    "코바늘": [["mm", "mm", (x) => !x.note, plain], ["ho", "모사용 호수", (x) => x.alias === "모사용", ho], ["us", "US", (x) => x.us.length, us], ["lace", "레이스", (x) => x.alias === "레이스", ho], ["jumbo", "점보", (x) => x.note === "점보", plain]],
    "대바늘": [["mm", "mm", (x) => !x.note, plain], ["ho", "일본 호수", (x) => x.alias === "일본", ho], ["us", "US", (x) => x.us.length, us]],
  };
  const groups = (cat) => (KINDS[cat] || [["all", "", (x) => x.cm == null, plain]]).map(([key, name, is, show]) => ({ key, name, lens: cat === "줄바늘", wide: cat === "기타 바늘", items: list.filter((x) => x.cat === cat && is(x)).map(show) }));
  const lengths = (label) => { const x = list.find((y) => y.label === label); return x ? list.filter((y) => y.cat === x.cat && y.mm === x.mm && y.cm != null).map((y) => [y.label, y.cm + "cm"]) : []; };
  const catOf = (label) => { const x = list.find((y) => y.label === label); return x ? x.cat : ""; };
  // 저장된 글자 ↔ 태그
  const split = (t) => [...new Set(String(t || "").split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean))];
  return { CATS, groups, lengths, catOf, search, split, join: (xs) => xs.join(", ") };
})();
