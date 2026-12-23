/**
 * 조안코안 › 도안 보기 › AI 추천 — 옷 · 아기 · 소품 도안 (게이지로 계산)
 * ---------------------------------------------------------
 * 코 수를 적어 둔 글이 아니라 치수(cm) × 게이지로 그 자리에서 계산하는 도안. 내 게이지를 넣으면 코 · 단이 다시 나옴.
 * 계산이 맞지 않으면(코가 남거나 모자라면) 오류를 내서 잘못된 도안을 보여 주지 않음. 시험: scripts/test-knit-ai.js
 *   각 도안 = { id, n, g, c, craft, lv, sizes: [[키, 이름]], gauge: [10cm 코, 10cm 단], make(치수 키, 코/cm, 단/cm) → { sz, steps, area, tips } }
 */
(function (root) {
  const JJ = (root.JJ = root.JJ || {});
  const list = [];
  const ck = (ok, why) => { if (!ok) throw new Error(why); };
  // 가장 가까운 「m 의 배수 + a」
  const near = (v, m = 1, a = 0) => Math.max(m + a, Math.round((v - a) / m) * m + a);
  const even = (v) => near(v, 2);
  const r1 = (v) => Math.round(v * 10) / 10;
  const cm = (v) => `${Math.round(v * 2) / 2}cm`;
  // rows 단 안에서 n 번 고르게: 「6단마다 5번, 8단마다 3번」. step: 간격의 배수(앞면에서만 하려면 2)
  function spread(rows, n, step = 2) {
    if (n <= 0) return { text: "", used: 0 };
    const k = Math.floor(rows / n / step) * step;
    ck(k >= step, `단이 모자람 (${rows}단에 ${n}번)`);
    const more = Math.min(n, Math.floor((rows - n * k) / step)), less = n - more;
    return { used: less * k + more * (k + step), text: [less ? `${k}단마다 ${less}번` : "", more ? `${k + step}단마다 ${more}번` : ""].filter(Boolean).join(", ") };
  }
  // n 코에 k 코를 고르게 늘리기: 「(9코 뜨고 1코 늘리기) × 8번, 나머지 3코」
  // 나누어떨어지지 않으면 간격을 두 가지로 섞어, 늘리지 않는 자리가 한쪽에 몰리지 않게 함
  const mix = (n, k, f) => { const a = Math.floor(n / k), rest = n - a * k; return !rest ? `(${f(a)}) × ${k}번` : rest <= a ? `(${f(a)}) × ${k}번, 남은 ${rest}코 뜨기` : `(${f(a)}) × ${k - rest}번과 (${f(a + 1)}) × ${rest}번을 고르게 섞어요`; };
  function incEven(n, k) { if (!k) return "늘림 없이 한 단"; ck(n >= k, "한 단에 늘릴 코가 너무 많음"); return mix(n, k, (a) => `${a}코 뜨고 1코 늘리기`); }
  function decEven(n, k) { if (!k) return "줄임 없이 한 단"; ck(n >= 2 * k, "한 단에 줄일 코가 너무 많음"); return mix(n, k, (a) => `${a - 2 ? `${a - 2}코 뜨고 ` : ""}2코 모아뜨기`); }
  const RIB = "1코 고무뜨기(겉뜨기 1 · 안뜨기 1)", RIB2 = "2코 고무뜨기(겉뜨기 2 · 안뜨기 2)";
  const K2 = "왼코 겹쳐 2코 모아뜨기", SK = "오른코 겹쳐 2코 모아뜨기";
  const END = "실 끝을 숨기고, 미지근한 물에 적셔 치수대로 펴서 말려요.";

  /* ---------- 치수 (cm) ---------- */
  // b 가슴 · nk 목둘레 · up 위팔 · wr 손목 · yo 진동 깊이 · len 진동 아래 길이 · sl 소매(진동 아래) · sh 어깨 너비 · nw 목 너비 · hp 엉덩이 · ws 허리
  const Z = (b, nk, up, wr, yo, len, sl, sh, nw, ws, hp, ht) => ({ b, nk, up, wr, yo, len, sl, sh, nw, ws, hp, ht });
  const WOMAN = { S: Z(84, 46, 28, 19, 19.5, 36, 43, 36, 18, 66, 90, 55), M: Z(90, 47, 30, 19.5, 20, 37, 43.5, 37.5, 18.5, 72, 96, 56), L: Z(96, 48, 32, 20, 21, 38, 44, 39, 19, 78, 102, 57), XL: Z(104, 50, 35, 21, 22, 39, 44.5, 40.5, 19.5, 86, 110, 57) };
  const MAN = { S: Z(92, 47, 32, 20, 22, 40, 47, 42, 18, 78, 94, 57), M: Z(98, 48, 34, 21, 23, 41, 48, 44, 18.5, 84, 98, 58), L: Z(106, 50, 36.5, 22, 24, 42, 49, 46, 19, 92, 104, 59), XL: Z(114, 52, 39, 23, 25, 43, 50, 48, 19.5, 100, 112, 60) };
  const KID = { 90: Z(52, 39, 18, 13.5, 12.5, 20, 20, 22, 13, 49, 53, 49), 100: Z(54, 40, 19, 14, 13, 22, 24, 23.5, 13.5, 51, 56, 50), 110: Z(58, 41, 20, 14.5, 14, 25, 28, 25, 14, 53, 60, 51), 120: Z(62, 42, 21, 15, 15, 27, 31, 26.5, 14.5, 55, 64, 52), 130: Z(66, 43, 22, 15.5, 16, 29, 34, 28, 15, 58, 69, 53), 140: Z(70, 44, 23.5, 16, 17, 31, 37, 30, 15.5, 61, 74, 54) };
  const BABY = { 60: Z(42, 36, 15, 12, 10.5, 14, 13, 18.5, 11.5, 42, 44, 41), 70: Z(45, 37, 16, 12.5, 11, 16, 15.5, 19.5, 12, 44, 46, 44), 80: Z(48, 38, 17, 13, 12, 18, 18, 21, 12.5, 46, 49, 47) };
  const headOf = (z) => (z.b >= 80 ? 26 : z.b >= 50 ? 23 : 20); // 앞뒤가 같은 옷의 목 너비: 머리가 들어가게
  const BTN = (z) => { const m = Object.values(MAN).includes(z); return { on: m ? "왼쪽" : "오른쪽", off: m ? "오른쪽" : "왼쪽", n: z.b < 50 ? 4 : z.b < 75 ? 5 : 7 }; }; // 단춧구멍: 남성은 왼쪽 앞
  const lab = (t) => Object.keys(t).map((k) => [k, t === WOMAN || t === MAN ? `${k} (가슴 ${t[k].b})` : t === BABY ? `${k} (${{ 60: "3~6개월", 70: "6~12개월", 80: "12~24개월" }[k]})` : `${k} (키 ${k})`]);
  const WHO = { w: ["여성", WOMAN, [22, 30]], m: ["남성", MAN, [20, 27]], k: ["아이", KID, [22, 30]], b: ["아기", BABY, [26, 36]] };
  // 바늘 굵기 어림: 10cm 코 수로
  const needle = (g) => (g >= 30 ? "2.5mm (1호)" : g >= 26 ? "3.0mm (3호)" : g >= 23 ? "3.5mm (5호)" : g >= 20 ? "4.0mm (6호)" : g >= 17 ? "5.0mm (8~10호)" : g >= 14 ? "6.0mm (13호)" : "8.0mm (점보)");
  const yarnName = (g) => (g >= 30 ? "가는 실 (핑거링)" : g >= 25 ? "조금 가는 실 (스포츠)" : g >= 21 ? "보통 실 (DK)" : g >= 17 ? "조금 굵은 실 (워스티드 · 아란)" : g >= 13 ? "굵은 실 (청키)" : "아주 굵은 실 (슈퍼벌키)");

  const add = (o) => list.push({ craft: "대바늘", lv: 2, ...o });

  /* ========== 1. 탑다운 래글런 (목에서 아래로 한 판) ========== */
  function raglan(t, S, R, o) {
    const z = t, ease = o.ease, body = near((z.b + ease) * S, 4), arm = near((z.up + (o.armEase || 5)) * S, 2);
    let u = Math.max(4, near((z.b + ease) * 0.05 * S, 2));
    const s0 = Math.max(6, even(z.nk * S * 0.15)), f0 = even(z.nk * S * 0.35), co = 2 * f0 + 2 * s0;
    let nb = (body / 2 - u - f0) / 2;
    if (!Number.isInteger(nb)) { u += 1; nb = (body / 2 - u - f0) / 2; if (!Number.isInteger(nb)) { u -= 1; } nb = Math.floor(nb); }
    const half = f0 + 2 * nb + u; // 앞(뒤) 한 판
    let ns = Math.max(0, Math.round((arm - u - s0) / 2));
    const armN = s0 + 2 * ns + u, bodyN = 2 * half, both = Math.min(nb, ns), more = Math.abs(nb - ns), who = nb > ns ? "몸판" : "소매";
    const yr0 = even(z.yo * R), yr = Math.max(yr0, 2 * Math.max(nb, ns) + 2), rest = yr - 2 * Math.max(nb, ns);
    ck(yr <= yr0 * 1.45, "래글런 단 수가 너무 길어짐");
    const card = o.open, short = o.short, front = card ? f0 / 2 : f0;
    ck(!card || f0 % 2 === 0, "앞판 반");
    const ribN = near(2.5 * R, 2), bl = even((z.len + (o.crop || 0)) * R) - (o.rib || ribN * 2), seam = card ? "단" : "단(원통이라 늘 겉뜨기)";
    const neckXs = card
      ? [`${co}코를 느슨하게 잡아 편물을 뒤집어 가며 ${RIB}로 ${ribN}단 떠요.`]
      : [`${co}코를 느슨하게 잡아 원통으로 잇고 ${RIB}로 ${o.turtle ? even(z.nk > 45 ? 18 * R : 12 * R) : ribN}단 떠요.${o.turtle ? " 반으로 접어 입는 터틀넥이에요." : ""}`];
    const order = card ? `왼쪽 앞 ${front}코 · 소매 ${s0}코 · 뒤 ${f0}코 · 소매 ${s0}코 · 오른쪽 앞 ${front}코` : `뒤 ${f0}코 · 소매 ${s0}코 · 앞 ${f0}코 · 소매 ${s0}코`;
    ck((card ? front * 2 : f0) + f0 + 2 * s0 === co, "래글런 나눔 코 수");
    const total1 = co + 8 * both, total2 = total1 + 4 * more;
    ck(total2 === 2 * (f0 + 2 * nb) + 2 * (s0 + 2 * ns), "요크 코 수");
    const steps = [{ h: "목", xs: neckXs },
      { h: "요크", xs: [`경계 네 곳에 마커를 걸어 나눠요: ${order}.`, `늘림단: 마커 앞뒤에서 1코씩 늘려요 (한 단에 8코). ${card ? "앞면 단마다" : "2단마다"} ${both}번 되풀이해요 → ${total1}코`, ...(more ? [`이어서 ${who}에서만 마커 옆 1코씩 늘려요 (한 단에 4코). ${card ? "앞면 단마다" : "2단마다"} ${more}번 → ${total2}코`] : []), ...(rest > 0 ? [`늘림 없이 ${rest}단 더 떠요. 요크는 모두 ${yr}단 (약 ${cm(yr / R)})이에요.`] : [])] },
      { h: "소매와 몸판 나누기", xs: [`${card ? `앞 ${front + nb}코` : `뒤 ${f0 + 2 * nb}코`}를 뜨고, 소매 ${s0 + 2 * ns}코는 다른 실에 쉬게 두고, 겨드랑이에 감아코 ${u}코를 만들어요. 같은 방법으로 반대쪽 소매도 쉬게 두고 이어 떠요 → 몸판 ${bodyN}코`] },
      { h: "몸판", xs: [`늘림 · 줄임 없이 ${bl}단 (약 ${cm(bl / R)}) 떠요.${o.stripe ? ` ${o.stripe}` : ""}`, `${RIB}로 ${o.rib || ribN * 2}단 뜨고 느슨하게 코막음해요.`] }];
    ck(2 * (f0 + 2 * nb) + 2 * u === bodyN && bl > 0, "몸판 코 수");
    let sleeveArea, skirtArea = 0;
    if (o.dress) { // 허리에서 네 코마다 1코 늘려 치마로
      const top = even(z.len * 0.32 * R), add = Math.floor(bodyN / 4), hem = bodyN + add, sk = even(o.dress(z) * R), edge = near(2 * R, 2);
      steps.pop();
      steps.push({ h: "윗몸판", xs: [`늘림 · 줄임 없이 ${top}단 (약 ${cm(top / R)}) 떠요.`] }, { h: "치마", xs: [`한 단에서 고르게 늘려요: ${incEven(bodyN, add)} → ${hem}코`, `늘림 없이 ${sk}단 (약 ${cm(sk / R)}) 떠요. 길이는 입힐 사람에게 맞춰 더 뜨거나 덜 떠도 돼요.`, `가터뜨기(원통에서는 안뜨기 1단 · 겉뜨기 1단 번갈아)로 ${edge}단 뜨고 느슨하게 코막음해요.`] });
      skirtArea = (bodyN / S) * (top / R) + (hem / S) * ((sk + edge) / R) - (bodyN / S) * z.len;
      o = { ...o, total: yr / R + (top + sk + edge) / R + 3 };
    }
    if (short) { const n = even(4 * R); steps.push({ h: "소매 (2개)", xs: [`쉬게 둔 ${s0 + 2 * ns}코와 겨드랑이에서 주운 ${u}코로 원통을 만들어요 → ${armN}코`, `늘림 · 줄임 없이 ${n}단, ${RIB} ${ribN}단을 뜨고 코막음해요.`] }); sleeveArea = 2 * (armN / S) * ((n + ribN) / R); }
    else {
      const w = near((z.wr + 2) * S, 2), nd = Math.floor((armN - w) / 2), wn = armN - 2 * nd, rows = even(z.sl * R) - ribN * 2, sp = spread(rows - 4, nd, 1);
      ck(nd >= 0 && wn >= 2, "소매 줄임");
      steps.push({ h: "소매 (2개)", xs: [`쉬게 둔 ${s0 + 2 * ns}코와 겨드랑이에서 주운 ${u}코로 원통을 만들어요 → ${armN}코. 겨드랑이 가운데에 마커를 걸어요.`, nd ? `줄임단: 마커 앞에서 ${K2}, 마커 뒤에서 ${SK} (한 단에 2코). ${sp.text} → ${wn}코` : "줄임 없이 떠요.", `소매가 ${rows}단 (약 ${cm(rows / R)})이 될 때까지 떠요.`, `${RIB}로 ${ribN * 2}단 뜨고 느슨하게 코막음해요.`] });
      sleeveArea = 2 * ((armN + wn) / 2 / S) * (z.sl);
    }
    if (card) { const pick = near((z.yo + z.len + (o.crop || 0)) * R * 0.75, 2, 1); if (o.hood) { // 후드: 목에서 주워 위로 떠서 반으로 접어 잇기
        const hn = near((z.nk + 8) * S, 4), hh = even((z.b < 50 ? 21 : z.b < 75 ? 26 : 31) * R), up = Math.round(hh * 0.75);
        ck(hn > co * 0.8, "후드 코 수");
        steps.push({ h: "후드", xs: [`코를 잡은 목단에서 ${hn}코를 고르게 주워요. 양 끝 4코는 늘 겉뜨기, 나머지는 메리야스뜨기로 ${hh}단 (약 ${cm(hh / R)}) 떠요.`, `${hn / 2}코씩 반으로 나눠 겉끼리 맞대고 함께 코막음해요. 이 선이 머리 위 가운데가 돼요.`] },
          { h: "앞단", xs: [`긴 줄바늘로 오른쪽 앞 ${pick}코, 후드 둘레 ${2 * up}코, 왼쪽 앞 ${pick}코를 이어서 주워요 → ${2 * pick + 2 * up}코. ${RIB}로 ${near(3 * R, 2)}단 떠요.`, `가운데 단에서 ${BTN(z).on} 앞에 단춧구멍을 고르게 ${BTN(z).n}개 내고 (2코 모아뜨기, 걸기코), 반대쪽에 단추를 달아요.`] });
        sleeveArea += (hn / S) * (hh / R);
      } else steps.push({ h: "앞단", xs: [`${BTN(z).on} 앞 가장자리에서 4단에 3코꼴로 ${pick}코를 주워 ${RIB}로 ${near(3 * R, 2)}단 떠요. 가운데 단에서 단춧구멍을 고르게 ${BTN(z).n}개 내요 (2코 모아뜨기, 걸기코).`, `${BTN(z).off} 앞도 ${pick}코를 주워 단춧구멍 없이 떠요. 단추를 달아요.`] }); }
    if (o.backUp && !card) steps.splice(1, 0, { h: "뒷목 올리기 (골라서)", xs: [`뒷목이 조금 더 높으면 편해요. 뒤판 ${f0}코와 양쪽 소매에서 3코씩만 되돌아뜨기 2단, 이어서 3코씩 더 넓혀 2단을 더 뜬 뒤 요크로 들어가요. 하지 않아도 입을 수 있어요.`] });
    steps.push({ h: "마무리", xs: ["겨드랑이 구멍을 꿰매요.", END] });
    const area = (bodyN / S) * (z.len + (o.crop || 0)) + ((co + total2) / 2 / S) * z.yo + sleeveArea + skirtArea + 60;
    return { sz: `가슴둘레 ${cm(bodyN / S)} · 길이 약 ${cm(o.total || yr / R + z.len + (o.crop || 0) + 3)}`, steps, area, tips: [] };
  }
  const wear = (id, n, w, c, o, f, more = {}) => add({ id: `w-${id}-${w}`, n: `${WHO[w][0]} ${n}`, g: w === "b" ? "baby" : "wear", c, sizes: lab(WHO[w][1]), gauge: WHO[w][2], make: (k, S, R) => f(WHO[w][1][k], S, R, o), ...more });
  const RG = (w) => ({ w: 10, m: 12, k: 9, b: 7 }[w]);
  ["w", "m", "k", "b"].forEach((w) => {
    wear("raglan", "탑다운 래글런 스웨터", w, "스웨터", { ease: RG(w), backUp: w !== "b" }, raglan, { pic: { k: "wear", t: "sweater", rag: 1, c: { w: "a8c6e7", m: "5f7a99", k: "f6d35f", b: "fbeaa6" }[w] } });
    wear("raglancardi", "탑다운 래글런 가디건", w, "가디건", { ease: RG(w) + 2, open: 1 }, raglan, { lv: 3, pic: { k: "wear", t: "cardigan", rag: 1, c: { w: "f0a9b8", m: "7c828b", k: "b7d583", b: "a9ddcb" }[w] } });
  });
  wear("raglantee", "래글런 반소매 니트", "w", "스웨터", { ease: 6, short: 1, armEase: 4 }, raglan, { pic: { k: "wear", t: "tee", rag: 1, c: "a9ddcb" } });
  wear("raglantee", "래글런 반소매 니트", "k", "스웨터", { ease: 6, short: 1, armEase: 4 }, raglan, { pic: { k: "wear", t: "tee", rag: 1, c: "f7c79e" } });
  wear("raglancrop", "짧은 래글런 스웨터", "w", "스웨터", { ease: 14, crop: -10, armEase: 7 }, raglan, { pic: { k: "wear", t: "crop", rag: 1, c: "d3c3ea" } });
  wear("raglanturtle", "래글런 터틀넥 스웨터", "w", "스웨터", { ease: 10, turtle: 1 }, raglan, { pic: { k: "wear", t: "turtle", rag: 1, c: "fbf3dc" } });
  wear("raglanturtle", "래글런 터틀넥 스웨터", "m", "스웨터", { ease: 12, turtle: 1 }, raglan, { pic: { k: "wear", t: "turtle", rag: 1, c: "1f3a5f" } });
  wear("raglanstripe", "마린 줄무늬 스웨터", "w", "스웨터", { ease: 10, stripe: "몸판과 소매는 크림 6단 · 네이비 2단을 되풀이해요." }, raglan, { pic: { k: "wear", t: "sweater", rag: 1, c: "fbf3dc", s: "1f3a5f" } });
  wear("raglanstripe", "마린 줄무늬 스웨터", "k", "스웨터", { ease: 9, stripe: "몸판과 소매는 크림 4단 · 네이비 2단을 되풀이해요." }, raglan, { pic: { k: "wear", t: "sweater", rag: 1, c: "fbf3dc", s: "d5535a" } });

  wear("hoodcardi", "후드 가디건", "w", "가디건", { ease: 14, open: 1, hood: 1 }, raglan, { lv: 3, pic: { k: "wear", t: "cardigan", rag: 1, hood: 1, c: "e6d3b3" } });
  wear("hoodcardi", "후드 가디건", "k", "가디건", { ease: 12, open: 1, hood: 1 }, raglan, { lv: 3, pic: { k: "wear", t: "cardigan", rag: 1, hood: 1, c: "f6d35f" } });
  wear("hoodcardi", "후드 가디건", "b", "가디건", { ease: 9, open: 1, hood: 1 }, raglan, { lv: 3, pic: { k: "wear", t: "cardigan", rag: 1, hood: 1, c: "a8c6e7" } });
  wear("dress", "래글런 원피스", "w", "원피스", { ease: 8, dress: () => 55 }, raglan, { pic: { k: "wear", t: "dress", rag: 1, c: "7fa8d6" } });
  wear("dress", "나들이 원피스", "k", "원피스", { ease: 7, short: 1, armEase: 4, dress: (z) => z.len * 1.15 }, raglan, { pic: { k: "wear", t: "dress", tee: 1, rag: 1, c: "f0a9b8" } });
  wear("dress", "포동포동 원피스", "b", "원피스", { ease: 6, short: 1, armEase: 4, dress: (z) => z.len * 1.05 }, raglan, { pic: { k: "wear", t: "dress", tee: 1, rag: 1, c: "fbeaa6" } });

  /* ---------- 둥근 요크 (목에서 세 번 크게 늘리며 배색 띠를 넣기) ---------- */
  function yoke(z, S, R) {
    const bodyN = near((z.b + (z.b < 50 ? 7 : 10)) * S, 8), u = near(bodyN * 0.045, 2), armN = near((z.up + 6) * S, 4), c0 = near(z.nk * S, 8);
    const T = bodyN - 2 * u + 2 * (armN - u); ck(T % 8 === 0 && T > c0, "둥근 요크 코 수");
    const t1 = Math.min(c0 * 2, near(c0 + (T - c0) * 0.45, 8)), t2 = near(t1 + (T - t1) * 0.55, 8);
    const yr = Math.max(26, even(z.yo * 1.12 * R)), a = Math.max(4, Math.round(yr * 0.16)), b = Math.max(7, Math.round(yr * 0.24)), c = Math.max(9, Math.round(yr * 0.3)), d = yr - a - b - c - 3; ck(d >= 1, "둥근 요크 단 수");
    const ribN = near(2.5 * R, 2), bl = even(z.len * R) - ribN * 2, bh = bodyN / 2 - u, sv = armN - u; ck(2 * bh + 2 * sv === T, "둥근 요크 나눔");
    const w = near((z.wr + 2) * S, 2), nd = Math.floor((armN - w) / 2), wn = armN - 2 * nd, rows = even(z.sl * R) - ribN * 2, sp = spread(rows - 4, nd, 1);
    const steps = [{ h: "목", xs: [`${c0}코를 느슨하게 잡아 원통으로 잇고 ${RIB}로 ${ribN}단 떠요.`] },
      { h: "요크", xs: [`겉뜨기 ${a}단을 떠요.`, `첫 늘림단: ${incEven(c0, t1 - c0)} → ${t1}코`, `점무늬 띠: (무늬색 1코, 바탕색 3코)를 1단 뜨고, 겉뜨기 ${b - 1}단을 떠요.`, `둘째 늘림단: ${incEven(t1, t2 - t1)} → ${t2}코`, `마름모 띠 7단을 뜨고, 겉뜨기 ${c - 7}단을 떠요.`, `셋째 늘림단: ${incEven(t2, T - t2)} → ${T}코`, `겉뜨기 ${d}단. 요크는 늘림단까지 모두 ${yr}단 (약 ${cm(yr / R)})이에요.`] },
      { h: "마름모 띠 (8코 한 무늬)", xs: ["1단: 바탕 3, 무늬 1, 바탕 4", "2단: 바탕 2, 무늬 3, 바탕 3", "3단: 바탕 1, 무늬 5, 바탕 2", "4단: 무늬 7, 바탕 1", "5단: 3단과 같게 · 6단: 2단과 같게 · 7단: 1단과 같게", `한 바퀴에 ${t2 / 8}번 되풀이해요. 쓰지 않는 실은 뒤에서 느슨하게 걸쳐 둬요.`] },
      { h: "소매와 몸판 나누기", xs: [`뒤 ${bh}코를 뜨고, 소매 ${sv}코는 다른 실에 쉬게 두고, 겨드랑이에 감아코 ${u}코를 만들어요. 앞 ${bh}코와 반대쪽 소매도 같은 방법으로 → 몸판 ${bodyN}코`] },
      { h: "몸판", xs: [`바탕색으로 늘림 · 줄임 없이 ${bl}단 (약 ${cm(bl / R)}) 떠요.`, `${RIB}로 ${ribN * 2}단 뜨고 느슨하게 코막음해요.`] },
      { h: "소매 (2개)", xs: [`쉬게 둔 ${sv}코와 겨드랑이에서 주운 ${u}코로 원통을 만들어요 → ${armN}코. 겨드랑이 가운데에 마커를 걸어요.`, `줄임단: 마커 앞에서 ${K2}, 마커 뒤에서 ${SK} (한 단에 2코). ${sp.text} → ${wn}코`, `소매가 ${rows}단 (약 ${cm(rows / R)})이 될 때까지 떠요.`, `${RIB}로 ${ribN * 2}단 뜨고 느슨하게 코막음해요.`] },
      { h: "마무리", xs: ["겨드랑이 구멍을 꿰매요.", END] }];
    return { sz: `가슴둘레 ${cm(bodyN / S)} · 길이 약 ${cm(yr / R + z.len + 3)}`, steps, area: (bodyN / S) * z.len + ((c0 + T) / 2 / S) * z.yo * 1.2 + 2 * ((armN + wn) / 2 / S) * z.sl + 60, tips: ["무늬색 실은 25g쯤이면 넉넉해요. 요크에 들어가는 만큼만 있으면 돼요."] };
  }
  for (const [w, c, f] of [["w", "a8c6e7", "fbf3dc"], ["m", "1f3a5f", "fbf3dc"], ["k", "ef9a52", "fbf3dc"], ["b", "fbeaa6", "dd7a94"]]) wear("yoke", "둥근 요크 배색 스웨터", w, "스웨터", {}, yoke, { lv: 3, pic: { k: "wear", t: "sweater", yk: f, c } });

  /* ========== 2. 드롭숄더 (판으로 떠서 잇기) ========== */
  function drop(z, S, R, o) {
    const half = near(((z.b + o.ease) / 2) * S, 2) + 2, rib = near((o.ribCm || 5) * R, 2), total = z.len + (o.crop || 0) + z.yo + 3, rows = even(total * R) - rib;
    const neck = near((o.plain ? headOf(z) : z.nw) * S, 2), sh = (half - neck) / 2;
    ck(Number.isInteger(sh) && sh > 3, "어깨 코 수");
    const drops = o.plain ? 0 : even(z.yo * 0.35 * R), mid = near(neck * 0.45, 2), sd = (neck - mid) / 2, armD = z.yo + 2.5, armRows = even(armD * R);
    const steps = [{ h: "뒤판", xs: [`${half}코를 잡아 ${o.garter ? "가터뜨기(모든 단 겉뜨기)" : RIB}로 ${rib}단 떠요.`, `${o.garter ? "가터뜨기" : "메리야스뜨기(앞면 겉뜨기 · 뒷면 안뜨기)"}로 ${rows}단 (약 ${cm(rows / R)}) 떠요.${o.stripe ? ` ${o.stripe}` : ""}`, `진동 자리(아래에서 ${rib + rows - armRows}단)에 실로 표시해 둬요.`, ...(o.plain ? [...(o.garter ? [] : [`마지막 6단은 ${RIB}로 떠서 목선이 말리지 않게 해요.`]), `느슨하게 모두 코막음해요. 가운데 ${neck}코 (약 ${cm(neck / S)})가 목, 양옆 ${sh}코씩이 어깨예요 (${sh} + ${neck} + ${sh} = ${half}코).`] : [`어깨 ${sh}코 코막음, 목 ${neck}코는 쉬게 두고, 어깨 ${sh}코 코막음해요 (${sh} + ${neck} + ${sh} = ${half}코).`])] }];
    if (o.plain) steps.push({ h: "앞판", xs: ["뒤판과 똑같이 한 장 더 떠요. 앞뒤 구분이 없는 옷이에요."] });
    else {
      const each = Math.max(1, Math.floor((drops / 2 - 1) / 1)), n1 = Math.min(sd, each), first = sd - n1;
      if (o.open) {
        const fh = (half - 0) / 2, mh = mid / 2;
        ck(Number.isInteger(fh) && fh - mh - sd === sh, "앞판 반");
        steps.push({ h: "앞판 (2장, 서로 대칭)", xs: [`${fh}코를 잡아 ${RIB}로 ${rib}단, 메리야스뜨기로 ${rows - drops}단 떠요.`, `목 쪽에서 ${mh}코를 코막음하고, ${first ? `다음 목 쪽 단에서 ${first}코 코막음, ` : ""}앞면 단마다 목 쪽 1코씩 ${n1}번 줄여요 → 어깨 ${sh}코`, `모두 ${rows}단이 되면 어깨 ${sh}코를 코막음해요.`] });
      } else steps.push({ h: "앞판", xs: [`뒤판과 같게 ${rows - drops}단까지 떠요.`, `왼쪽 ${sh + sd}코를 뜨고 가운데 ${mid}코는 쉬게 두고, 오른쪽 ${sh + sd}코와 나눠 떠요 (${sh + sd} + ${mid} + ${sh + sd} = ${half}코).`, `목 쪽에서 ${first ? `${first}코 코막음하고, ` : ""}앞면 단마다 1코씩 ${n1}번 줄여요 → 어깨 ${sh}코`, `모두 ${rows}단이 되면 어깨 ${sh}코를 코막음하고, 반대쪽도 대칭으로 떠요.`] });
      ck(sh + sd - first - n1 === sh && 2 * n1 <= drops, "앞목 줄임");
    }
    const topN = near(armD * 2 * S, 2), slRows = even((z.sl - 3 - Math.max(0, (half / S - z.sh) / 2 - 3)) * R) - rib;
    const cuff = Math.max(near((z.wr + 3) * S, 2), topN - 2 * Math.floor((slRows - 2) / 2)), ni = Math.max(0, (topN - cuff) / 2); // 소매가 짧으면 늘릴 단이 모자라지 않게 처음부터 넓게
    ck(slRows > 6, "소매 단 수");
    const sp = spread(slRows - 2, ni, 2);
    steps.push({ h: "소매 (2장)", xs: [`${cuff}코를 잡아 ${o.garter ? "가터뜨기" : RIB}로 ${rib}단 떠요.`, `${ni ? `양 끝에서 1코씩 늘려요 (한 단에 2코): ${sp.text} → ${cuff + 2 * ni}코` : "늘림 없이 떠요."}`, `소매가 ${slRows + rib}단 (약 ${cm((slRows + rib) / R)})이 되면 느슨하게 코막음해요.`] });
    steps.push({ h: "잇기", xs: [o.plain ? `양 어깨 ${sh}코씩만 이어요. 가운데는 목이라 틔워 둬요. 머리가 들어가는지 입어 보고 더 이어도 돼요.` : "어깨를 이어요.", `소매 코막음 가운데를 어깨선에 맞추고, 표시한 진동 자리 사이에 꿰매 달아요.`, "소매 옆선과 몸판 옆선을 한 번에 이어요."] });
    if (o.open) { const pick = near((total * R - drops) * 0.75, 2, 1); steps.push({ h: "목단 · 앞단", xs: [`목둘레에서 ${near(z.nk * 1.05 * S, 2, 1)}코를 주워 ${RIB}로 ${near(2.5 * R, 2)}단 뜨고 코막음해요.`, `앞 가장자리에서 ${pick}코씩 주워 ${RIB}로 ${near(3 * R, 2)}단 떠요. ${BTN(z).on} 앞에는 가운데 단에서 단춧구멍을 고르게 ${BTN(z).n}개 내고 (2코 모아뜨기, 걸기코), 반대쪽에 단추를 달아요.`] }); }
    else if (!o.plain) steps.push({ h: "목단", xs: [`목둘레에서 ${near(z.nk * 1.02 * S, 2)}코를 주워 원통으로 ${RIB}로 ${near((o.turtle ? 18 : 2.5) * R, 2)}단 뜨고 느슨하게 코막음해요.${o.turtle ? " 접어 입어요." : ""}`] });
    steps.push({ h: "마무리", xs: [END] });
    return { sz: `가슴둘레 ${cm((2 * (half - 2)) / S)} · 길이 약 ${cm((rib + rows) / R)}`, steps, area: 2 * (half / S) * total + 2 * ((cuff + topN) / 2 / S) * ((slRows + rib) / R), tips: o.cable ? ["꽈배기는 편물을 2~3cm 당겨 좁혀요. 그만큼 여유를 더 넣어 계산했어요.", "소매는 꽈배기 없이 메리야스뜨기예요."] : [] };
  }
  const D = (id, n, w, c, o, pic, more = {}) => wear(id, n, w, c, o, drop, { pic: { k: "wear", ...pic }, ...more });
  D("drop", "드롭숄더 기본 스웨터", "w", "스웨터", { ease: 16 }, { t: "sweater", c: "f7c79e" });
  D("drop", "드롭숄더 기본 스웨터", "m", "스웨터", { ease: 18 }, { t: "sweater", c: "78ab65" });
  D("drop", "드롭숄더 기본 스웨터", "k", "스웨터", { ease: 14 }, { t: "sweater", c: "ef9a52" });
  const CB = (w) => ({ ease: w === "k" ? 17 : 20, cable: 1, stripe: "한가운데 26코는 끝까지 꽈배기로 떠요: 안뜨기 2, (겉뜨기 6, 안뜨기 2) × 3번. 뒷면은 보이는 대로 뜨고, 8단마다 겉뜨기 6코 기둥에서 3코를 꽈배기바늘로 앞에 둔 채 다음 3코를 먼저 뜨고 앞의 3코를 떠요." });
  for (const [w, c] of [["w", "fbf3dc"], ["m", "7c828b"], ["k", "dd7a94"]]) D("cable", "꽈배기 기둥 스웨터", w, "스웨터", CB(w), { t: "sweater", c, cab: 1 }, { lv: 3 });
  D("over", "헐렁한 오버핏 스웨터", "w", "스웨터", { ease: 28, ribCm: 7 }, { t: "sweater", c: "e6d3b3", wide: 1 }, { gauge: [16, 22] });
  D("dropcardi", "드롭숄더 가디건", "w", "가디건", { ease: 18, open: 1 }, { t: "cardigan", c: "9c6b45" });
  D("dropcardi", "드롭숄더 가디건", "m", "가디건", { ease: 20, open: 1 }, { t: "cardigan", c: "1f3a5f" });
  D("dropcardi", "드롭숄더 가디건", "k", "가디건", { ease: 14, open: 1 }, { t: "cardigan", c: "d5535a" });
  D("chunky", "굵은 실 사흘 가디건", "w", "가디건", { ease: 24, open: 1, ribCm: 7 }, { t: "cardigan", c: "d3c3ea", wide: 1 }, { gauge: [11, 15] });
  D("boat", "줄임 없는 네모 스웨터", "w", "스웨터", { ease: 18, plain: 1 }, { t: "sweater", c: "a9ddcb", boat: 1 }, { lv: 1 });
  D("boat", "줄임 없는 네모 스웨터", "k", "스웨터", { ease: 14, plain: 1 }, { t: "sweater", c: "a8c6e7", boat: 1 }, { lv: 1 });
  D("garter", "가터뜨기 폭신 스웨터", "w", "스웨터", { ease: 18, plain: 1, garter: 1 }, { t: "sweater", c: "b5b9bf", boat: 1, garter: 1 }, { lv: 1, gauge: [17, 32] });
  D("block", "세 가지 색 스웨터", "w", "스웨터", { ease: 18, stripe: "길이를 셋으로 나눠 아래부터 네이비 · 하늘 · 크림으로 색을 바꿔요. 소매도 같은 높이에서 바꿔요." }, { t: "sweater", c: "fbf3dc", tri: ["1f3a5f", "a8c6e7", "fbf3dc"] });
  D("turtledrop", "폭신한 터틀넥 스웨터", "w", "스웨터", { ease: 20, turtle: 1 }, { t: "turtle", c: "cfa377" }, { gauge: [16, 22] });

  /* ========== 3. 조끼 ========== */
  function vest(z, S, R, o) {
    const half = near(((z.b + o.ease) / 2) * S, 2) + 2, rib = near((o.ribCm || 5) * R, 2), low = even((z.len + (o.crop || 0)) * R) - rib;
    const up = near((z.sh - (o.narrow || 3)) * S, 2), cut = (half - up) / 2, bo = Math.max(2, Math.round(cut * 0.45)), dn = cut - bo, yr = even((z.yo + 2) * R);
    ck(Number.isInteger(cut) && dn >= 0, "진동 코 수");
    const neck = near(z.nw * S, 2), sh = (up - neck) / 2;
    ck(Number.isInteger(sh) && sh >= 3 && 2 * dn <= yr - 4, "조끼 어깨 코 수");
    const st = o.stitch || "메리야스뜨기";
    const arm = [`진동: 다음 두 단의 처음에 ${bo}코씩 코막음하고, 앞면 단마다 양 끝 1코씩 ${dn}번 줄여요 → ${up}코 (${half} − ${2 * bo} − ${2 * dn})`];
    ck(half - 2 * bo - 2 * dn === up, "진동 줄임");
    const steps = [{ h: "뒤판", xs: [`${half}코를 잡아 ${RIB2}로 ${rib}단 떠요.`, `${st}로 ${low}단 (약 ${cm(low / R)}) 떠요.${o.stripe ? ` ${o.stripe}` : ""}`, ...arm, `진동에서 ${yr}단이 되면 어깨 ${sh}코 코막음, 목 ${neck}코 쉬게 두기, 어깨 ${sh}코 코막음해요.`] }];
    const v = o.neck !== "round", nl = v ? even((z.yo + 2 - 1) * R) : even(z.yo * 0.45 * R), hn = neck / 2;
    if (o.open) {
      const fh = half / 2, sp = v ? spread(nl, hn, 2) : null;
      ck(Number.isInteger(fh) && fh - cut - hn === sh, "앞판 반");
      steps.push({ h: "앞판 (2장, 서로 대칭)", xs: [`${fh}코를 잡아 ${RIB2}로 ${rib}단, ${st}로 ${low}단 떠요.`, `진동 쪽에서 ${bo}코 코막음, 앞면 단마다 1코씩 ${dn}번 줄여요.`, `같은 때 목 쪽에서 1코씩 줄여요: ${sp.text} (모두 ${hn}코) → 어깨 ${sh}코`, `진동에서 ${yr}단이 되면 코막음해요.`] });
    } else if (v) {
      const sp = spread(nl, hn, 2);
      steps.push({ h: "앞판", xs: [`뒤판과 같게 떠서 진동을 시작해요. 진동 ${yr - nl}단을 뜬 뒤 가운데에서 둘로 나눠요.`, `V 목: 가운데 쪽에서 1코씩 줄여요: ${sp.text} (한쪽에 ${hn}코). 진동 줄임도 같은 때 이어 해요 → 어깨 ${sh}코`, `진동에서 ${yr}단이 되면 코막음하고, 반대쪽도 대칭으로 떠요.`] });
    } else {
      const mid = near(neck * 0.45, 2), sd = (neck - mid) / 2, n1 = Math.min(sd, nl / 2 - 1), first = sd - n1;
      steps.push({ h: "앞판", xs: [`뒤판과 같게 떠서 진동에서 ${yr - nl}단까지 떠요.`, `${sh + sd}코를 뜨고 가운데 ${mid}코는 쉬게 두고 나눠 떠요 (${sh + sd} + ${mid} + ${sh + sd} = ${up}코).`, `목 쪽에서 ${first ? `${first}코 코막음하고, ` : ""}앞면 단마다 1코씩 ${n1}번 줄여요 → 어깨 ${sh}코`, `진동에서 ${yr}단이 되면 코막음하고, 반대쪽도 대칭으로 떠요.`] });
      ck(2 * (sh + sd) + mid === up && sd - first - n1 === 0, "앞목");
    }
    steps.push({ h: "잇기", xs: ["어깨와 옆선을 이어요."] });
    const an = near((yr / R) * 2 * S * 0.95 + 2 * bo, 4);
    steps.push({ h: "진동단 · 목단", xs: [`진동 둘레에서 ${an}코를 주워 ${RIB2}로 ${near(2 * R, 2)}단 뜨고 코막음해요.`, o.open ? `앞 가장자리와 목을 이어 한 번에 주워 ${RIB2}로 ${near(3 * R, 2)}단 뜨고, ${BTN(z).on} 앞의 V 아래쪽에 단춧구멍을 고르게 ${BTN(z).n - 2}개 내요 (2코 모아뜨기, 걸기코). 앞 가장자리는 4단에 3코꼴로 주워요.` : v ? `목둘레에서 ${near((neck / S + (2 * nl) / R) * S, 4, 3)}코를 주워 ${RIB2}로 ${near(2 * R, 2)}단 뜨고 코막음해요. V 끝 가운데 1코는 겉뜨기, 그 양옆은 안뜨기 2코로 두고, 단마다 가운데에서 3코 모아뜨기해요.` : `목둘레에서 ${near(z.nk * S, 4)}코를 주워 ${RIB2}로 ${near(2 * R, 2)}단 뜨고 코막음해요.`] }, { h: "마무리", xs: [END] });
    return { sz: `가슴둘레 ${cm((2 * (half - 2)) / S)} · 길이 약 ${cm((rib + low + yr) / R)}`, steps, area: 2 * (half / S) * ((rib + low) / R) + 2 * (up / S) * (yr / R) * 0.85, tips: [] };
  }
  const V = (id, n, w, o, pic, more = {}) => wear(id, n, w, "조끼", o, vest, { pic: { k: "wear", t: "vest", ...pic }, ...more });
  V("vneck", "V넥 조끼", "w", { ease: 10 }, { c: "e6d3b3", v: 1 });
  V("vneck", "V넥 조끼", "m", { ease: 12 }, { c: "4c7d52", v: 1 });
  V("vneck", "V넥 조끼", "k", { ease: 9, narrow: 2 }, { c: "1f3a5f", v: 1 });
  V("vneck", "V넥 조끼", "b", { ease: 7, narrow: 1.5 }, { c: "f6d35f", v: 1 });
  V("rvest", "둥근 목 조끼", "w", { ease: 12, neck: "round" }, { c: "f0a9b8" });
  V("rvest", "둥근 목 조끼", "k", { ease: 9, neck: "round", narrow: 2 }, { c: "b7d583" });
  V("cropvest", "짧은 조끼", "w", { ease: 12, neck: "round", crop: -9 }, { c: "d3c3ea", crop: 1 });
  V("openvest", "앞트임 조끼", "w", { ease: 12, open: 1 }, { c: "9c6b45", open: 1 });
  V("openvest", "앞트임 조끼", "m", { ease: 14, open: 1 }, { c: "7c828b", open: 1 });
  V("openvest", "앞트임 조끼", "k", { ease: 10, open: 1, narrow: 2 }, { c: "d5535a", open: 1 });
  V("stripevest", "줄무늬 조끼", "w", { ease: 10, stripe: "4단마다 크림과 하늘색을 번갈아요." }, { c: "fbf3dc", s: "a8c6e7", v: 1 });
  V("chunkyvest", "굵은 실 도톰 조끼", "w", { ease: 16, neck: "round" }, { c: "b5b9bf" }, { gauge: [12, 17] });

  /* ========== 4. 치마 · 바지 · 케이프 · 판초 ========== */
  function skirt(z, S, R, o) {
    const w = near((z.ws + 2) * S, 8), hem = near((z.hp + o.flare) * S, 8, w % 8), n = (hem - w) / 8, len = even(o.len(z) * R), band = near(3 * R, 2), sp = spread(len - 4, n, 1);
    ck(Number.isInteger(n) && w + 8 * n === hem, "치마 늘림");
    return { sz: `허리 ${cm(w / S)} · 밑단 ${cm(hem / S)} · 길이 약 ${cm((len + band) / R)}`, area: ((w + hem) / 2 / S) * (len / R) + (w / S) * (band / R) * 2, tips: [], steps: [{ h: "허리", xs: [`${w}코를 잡아 원통으로 잇고 겉뜨기 ${band}단, 접는 선으로 안뜨기 1단, 겉뜨기 ${band}단을 떠요.`, "접어서 고무줄이 들어갈 창구멍을 남기고 안쪽에 감침질해요."] }, { h: "치마 몸통", xs: [`${w / 8}코마다 마커 8개를 걸어요.`, `늘림단: 마커마다 1코씩 늘려요 (한 단에 8코). ${sp.text} → ${hem}코`, `치마가 ${len}단 (약 ${cm(len / R)})이 될 때까지 떠요.${o.stripe || ""}`] }, { h: "밑단", xs: [`가터뜨기(원통에서는 안뜨기 1단 · 겉뜨기 1단 번갈아)로 ${near(2 * R, 2)}단 뜨고 느슨하게 코막음해요.`] }, { h: "마무리", xs: [`${cm(z.ws * 0.9)} 길이 고무줄을 넣고 창구멍을 막아요.`, END] }] };
  }
  wear("skirt", "에이라인 치마", "w", "치마 · 바지", { flare: 24, len: (z) => z.ht }, skirt, { pic: { k: "wear", t: "skirt", c: "9c6b45" } });
  wear("skirt", "에이라인 치마", "k", "치마 · 바지", { flare: 26, len: (z) => z.len * 1.15 }, skirt, { pic: { k: "wear", t: "skirt", c: "dd7a94" } });
  wear("miniskirt", "무릎 위 치마", "w", "치마 · 바지", { flare: 14, len: () => 42 }, skirt, { pic: { k: "wear", t: "skirt", c: "1f3a5f", short: 1 } });
  wear("skirt", "나풀나풀 치마", "b", "치마 · 바지", { flare: 26, len: (z) => z.len * 1.1 }, skirt, { pic: { k: "wear", t: "skirt", c: "f9d5dc" } });
  function pants(z, S, R, o) {
    const n = near((z.hp + 5) * S, 4), band = near(2.5 * R, 2), rise = even((o.rise(z)) * R), gus = Math.max(4, near(n * 0.05, 2)), leg = n / 2 + gus, ank = near((z.wr + 7) * S, 2), nd = o.puff ? 0 : Math.max(0, Math.floor((leg - ank) / 2)), len = even(o.leg(z) * R), cuff = near(3 * R, 2), sp = spread(len - 2, nd, 1);
    return { sz: `엉덩이 ${cm(n / S)} · 다리 안쪽 ${cm((len + cuff) / R)}`, area: (n / S) * (rise / R) + 2 * ((leg + ank) / 2 / S) * (len / R), tips: [], steps: [{ h: "허리", xs: [`${n}코를 잡아 원통으로 잇고 ${RIB2}로 ${band * 2}단 떠요. 반으로 접어 안쪽에 감침질하고 고무줄 넣을 구멍을 남겨요.`] }, { h: "엉덩이", xs: [`겉뜨기로 ${rise}단 (약 ${cm(rise / R)}) 떠요.`, `기저귀를 차는 아기라면 뒤쪽 ${n / 2}코에서만 되돌아뜨기를 6단 더 해 뒤를 높여요.`] }, { h: "다리 나누기", xs: [`${n / 2}코를 다른 실에 쉬게 두고, 나머지 ${n / 2}코에 가랑이 감아코 ${gus}코를 만들어 원통으로 이어요 → ${leg}코`] }, { h: "다리 (2개)", xs: [`${nd ? `안쪽 선에서 양옆 1코씩 줄여요 (한 단에 2코): ${sp.text} → ${leg - 2 * nd}코` : o.puff ? `줄임 없이 떠요. 마지막 단에서 주름을 잡아요: ${decEven(leg, 2 * Math.floor(leg / 8))} → ${leg - 2 * Math.floor(leg / 8)}코` : "줄임 없이 떠요."}`, `${len}단 (약 ${cm(len / R)})이 되면 ${RIB}로 ${cuff}단 뜨고 코막음해요.`, `두 번째 다리는 쉬게 둔 ${n / 2}코에 가랑이에서 ${gus}코를 주워 같은 방법으로 떠요.`] }, { h: "마무리", xs: [END] }] };
  }
  wear("pants", "포근한 바지", "b", "치마 · 바지", { rise: (z) => z.hp * 0.4, leg: (z) => z.len * 1.05 }, pants, { pic: { k: "wear", t: "pants", c: "a8c6e7" } });
  wear("bloomer", "짧은 블루머", "b", "치마 · 바지", { rise: (z) => z.hp * 0.42, leg: () => 3, puff: 1 }, pants, { pic: { k: "wear", t: "pants", c: "fbeaa6", short: 1 } });
  function cape(z, S, R, o) {
    const c = near(z.nk * S, 8), hem = near(o.hem(z) * S, 8, 0), n = (hem - c) / 8, len = Math.max(even(o.len(z) * R), 2 * n + 2), sp = spread(len, n, o.open ? 2 : 2), rib = near(4 * R, 2);
    ck(c % 8 === 0 && Number.isInteger(n), "케이프");
    return { sz: `밑단 둘레 ${cm(hem / S)} · 길이 약 ${cm(len / R + 2)}`, area: ((c + hem) / 2 / S) * (len / R), tips: [], steps: [{ h: "목", xs: [`${c}코를 느슨하게 잡아 ${o.open ? "편물을 뒤집어 가며" : "원통으로 잇고"} ${RIB}로 ${rib}단 떠요.`] }, { h: "몸통", xs: [`${c / 8}코마다 마커를 ${o.open ? 7 : 8}개 걸어 여덟 칸으로 나눠요.`, `늘림단: 칸마다 1코씩 늘려요 (한 단에 8코). ${sp.text} → ${hem}코`, `모두 ${len}단 (약 ${cm(len / R)})이 될 때까지 떠요.`] }, { h: "밑단", xs: [`가터뜨기로 ${near(2 * R, 2)}단 뜨고 느슨하게 코막음해요.`] }, { h: "마무리", xs: [o.open ? "앞 가장자리를 짧은뜨기로 한 단 정리하고, 목에 단추나 끈을 달아요." : "목에 끈을 꿰거나 방울을 달아도 예뻐요.", END] }] };
  }
  wear("cape", "둥근 케이프", "w", "케이프 · 숄", { hem: () => 140, len: () => 38 }, cape, { pic: { k: "wear", t: "cape", c: "b83b45" } });
  wear("cape", "둥근 케이프", "k", "케이프 · 숄", { hem: (z) => z.b * 1.7, len: (z) => z.yo + 14 }, cape, { pic: { k: "wear", t: "cape", c: "a9ddcb" } });
  wear("cape", "앞트임 케이프", "b", "케이프 · 숄", { hem: (z) => z.b * 1.8, len: () => 21, open: 1 }, cape, { pic: { k: "wear", t: "cape", c: "f9d5dc", open: 1 } });
  function poncho(z, S, R, o) {
    const w = near(o.w(z) * S, 2, 1), l = o.l(z), rows = even(l * R);
    return { sz: `네모 ${cm(w / S)} × ${cm(rows / R)} 두 장`, area: 2 * (w / S) * l, tips: ["네모 두 장만 뜨면 되는 가장 쉬운 겉옷이에요."], steps: [{ h: "네모 (2장)", xs: [`${w}코를 잡아 양 끝 4코는 늘 겉뜨기, 가운데 ${w - 8}코는 메리야스뜨기로 ${rows}단 (약 ${cm(l)}) 떠요. 처음과 마지막 6단은 모두 겉뜨기로 떠요.`, "느슨하게 코막음해요."] }, { h: "잇기", xs: [`한 장의 짧은 변(${cm(w / S)})을 다른 장의 긴 변 한쪽 끝에 맞춰 꿰매요. 반대쪽도 같은 방법으로 꿰매면 가운데에 V 모양 목이 생겨요.`] }, { h: "마무리", xs: ["밑단에 술을 달고 싶으면 20cm 실 두 가닥을 접어 2코마다 걸어요.", END] }] };
  }
  wear("poncho", "네모 두 장 판초", "w", "케이프 · 숄", { w: () => 42, l: () => 72 }, poncho, { lv: 1, pic: { k: "wear", t: "poncho", c: "d9b25a" }, gauge: [16, 22] });
  wear("poncho", "네모 두 장 판초", "k", "케이프 · 숄", { w: (z) => z.b * 0.45, l: (z) => z.b * 0.78 }, poncho, { lv: 1, pic: { k: "wear", t: "poncho", c: "a8c6e7" }, gauge: [18, 24] });
  const SH = [["S", "작게 (너비 120)"], ["M", "보통 (너비 150)"], ["L", "크게 (너비 180)"]], SW = { S: 120, M: 150, L: 180 };
  const acc = (id, n, c, o) => add({ id: "a-" + id, n, g: o.g || "acc", c, ...o });
  acc("shawl3", "위에서 뜨는 세모 숄", "케이프 · 숄", { g: "wear", sizes: SH, gauge: [20, 32], pic: { k: "wear", t: "shawl", c: "9a7cc0" }, make: (k, S) => { const n = Math.round((SW[k] * S - 9) / 4), end = 9 + 4 * n; return { sz: `너비 약 ${cm(end / S)} · 가터뜨기`, area: (SW[k] * SW[k]) / 4, tips: ["실이 떨어질 때까지 떠도 되는 도안이에요. 4코씩 늘기만 하면 돼요."], steps: [{ h: "시작", xs: ["9코를 잡아 겉뜨기로 2단 떠요. 가운데 코에 마커를 걸어요."] }, { h: "몸통 (가터뜨기)", xs: ["늘림단(앞면): 겉뜨기 3코, 걸기코, 가운데 코 앞까지 겉뜨기, 걸기코, 가운데 1코, 걸기코, 마지막 3코 앞까지 겉뜨기, 걸기코, 겉뜨기 3코 (한 단에 4코 늘어남)", "뒷면: 모두 겉뜨기", `두 단을 ${n}번 되풀이해요 → ${end}코 (9 + 4 × ${n})`] }, { h: "마무리", xs: ["아주 느슨하게 코막음하고, 물에 적셔 세 꼭짓점을 핀으로 당겨 말려요."] }] }; } });
  acc("shawlside", "한쪽으로 늘리는 스카프 숄", "케이프 · 숄", { g: "wear", lv: 1, sizes: SH, gauge: [20, 32], pic: { k: "wear", t: "shawl", c: "f7c79e", side: 1 }, make: (k, S, R) => { const n = Math.round(((SW[k] * 0.45) * S - 4)), end = 4 + n; return { sz: `긴 변 약 ${cm((2 * n) / R + 10)} · 깊이 약 ${cm(end / S)}`, area: ((end / S) * ((2 * n) / R)) / 2, tips: [], steps: [{ h: "시작", xs: ["4코를 잡아 겉뜨기 1단 떠요."] }, { h: "몸통 (가터뜨기)", xs: ["앞면: 겉뜨기 2코, 1코 늘리기, 끝까지 겉뜨기", "뒷면: 모두 겉뜨기", `두 단을 ${n}번 되풀이해요 → ${end}코 (4 + ${n})`] }, { h: "마무리", xs: ["느슨하게 코막음해요.", END] }] }; } });

  /* ========== 5. 모자 ========== */
  const HEAD = { baby: [41, 13], tod: [46, 15], kid: [51, 17.5], s: [54, 19.5], l: [58, 21] };
  const HS = [["baby", "아기 (머리 41)"], ["tod", "유아 (머리 46)"], ["kid", "아이 (머리 51)"], ["s", "어른 (머리 54)"], ["l", "큰 어른 (머리 58)"]];
  function beanie(k, S, R, o) {
    const [hd, ht] = HEAD[k], m = o.fair || 8, n = near(hd * (o.loose || 0.88) * S, m), rib = near((o.brim || 4) * R, 2), dec = n / 8, crown = o.gather ? 2 : 2 * (dec - 1), body = Math.max(4, Math.round((ht + (o.long || 0)) * R) + (o.fold ? rib : 0) - rib - crown);
    ck(n % 8 === 0, "모자 코 수");
    const xs = [];
    if (o.gather) xs.push(`한 단: 모두 2코 모아뜨기 → ${n / 2}코`, `한 단 더 2코 모아뜨기 → ${Math.ceil(n / 4)}코. 실을 꿰어 조여요.`);
    else {
      let c = n;
      xs.push(`첫 줄임단: (겉뜨기 ${dec - 2}코, 2코 모아뜨기) × 8번 → ${n - 8}코. 다음 단은 줄임 없이 떠요.`);
      c -= 8;
      if (dec > 3) xs.push(`줄임단마다 겉뜨기가 1코씩 적어져요. 한 단 걸러 되풀이해서 16코가 남을 때까지 떠요. (줄임단 모두 ${dec - 2}번)`);
      xs.push("마지막 줄임단: 모두 2코 모아뜨기 → 8코. 실을 꿰어 조여요.");
      ck(n - 8 * (dec - 2) === 16 && c >= 8, "정수리 줄임");
    }
    return { sz: `둘레 약 ${cm(n / S)} (머리 ${hd}cm용)`, area: (n / S) * ((rib + body + crown * 0.6) / R), tips: o.tips || [], steps: [{ h: "단", xs: [`${n}코를 잡아 원통으로 잇고 ${o.rib || RIB2}로 ${rib}단 (약 ${cm(rib / R)}) 떠요.${o.fold ? " 입을 때 반으로 접어요." : ""}`] }, { h: "몸통", xs: [`${o.st || "겉뜨기"}로 ${body}단 (약 ${cm(body / R)}) 떠요.${o.stripe || ""}`] }, { h: "정수리", xs }, { h: "마무리", xs: [...(o.end || []), END] }] };
  }
  const hat = (id, n, o, pic, more = {}) => acc(id, n, "모자", { sizes: HS, gauge: [20, 28], lv: 1, pic: { k: "wear", t: "hat", ...pic }, make: (k, S, R) => beanie(k, S, R, o), ...more });
  hat("beanie", "기본 비니", {}, { c: "ef9a52" });
  hat("pombeanie", "방울 비니", { end: ["지름 7cm 방울을 만들어 맨 위에 달아요."] }, { c: "d5535a", pom: "fbf3dc" });
  hat("watch", "접어 쓰는 골지 비니", { brim: 12, fold: 1, st: RIB2 }, { c: "1f3a5f", rib: 1 });
  hat("stripebeanie", "줄무늬 비니", { stripe: " 4단마다 색을 바꿔요." }, { c: "a8c6e7", s: "fbf3dc" });
  hat("slouch", "늘어지는 비니", { long: 6, loose: 0.95 }, { c: "9a7cc0", slouch: 1 });
  hat("chunkyhat", "굵은 실 한나절 비니", { brim: 6 }, { c: "e6d3b3", pom: "cfa377" }, { gauge: [11, 15] });
  hat("ears", "네모 귀 모자", { st: "겉뜨기", end: ["정수리를 줄이지 않는 대신, 몸통을 다 뜬 뒤 남은 코를 반으로 나눠 앞뒤를 맞대어 이어요. 양쪽 끝이 고양이 귀처럼 서요.", "양쪽 귀 아래를 실로 한 번 묶어 귀 모양을 잡아요."], gather: 1 }, { c: "b5b9bf", ears: 1 }, { make: (k, S, R) => { const [hd, ht] = HEAD[k], n = near(hd * 0.9 * S, 4), rib = near(4 * R, 2), body = Math.round((ht + 1) * R) - rib; return { sz: `둘레 약 ${cm(n / S)}`, area: (n / S) * ht, tips: ["줄임이 하나도 없어서 처음 뜨는 모자로 좋아요."], steps: [{ h: "단", xs: [`${n}코를 잡아 원통으로 잇고 ${RIB2}로 ${rib}단 떠요.`] }, { h: "몸통", xs: [`겉뜨기로 ${body}단 (약 ${cm(body / R)}) 떠요. 줄이지 않아요.`] }, { h: "귀 만들기", xs: [`${n}코를 앞 ${n / 2}코 · 뒤 ${n / 2}코로 나눠 맞대고 함께 코막음해요. 네모난 양쪽 끝이 귀가 돼요.`, "귀 아래를 실로 살짝 묶으면 고양이 귀가 또렷해져요."] }, { h: "마무리", xs: [END] }] }; } });
  acc("bonnet", "아기 보닛", "모자", { g: "baby", sizes: [["60", "3~6개월"], ["70", "6~12개월"], ["80", "12~24개월"]], gauge: [24, 46], pic: { k: "wear", t: "bonnet", c: "fbf3dc" }, make: (k, S, R) => {
    const hd = { 60: 41, 70: 44, 80: 47 }[k], n = near(hd * 0.8 * S, 3), t = n / 3, side = even((hd * 0.3) * R), back = 2 * t;
    ck(3 * t === n, "보닛"); const pick = near((side / R) * S, 1);
    return { sz: `얼굴 둘레 ${cm(n / S)}`, area: (n / S) * (side / R) + (t / S) * ((2 * t) / R), tips: [], steps: [{ h: "앞 · 옆", xs: [`${n}코를 잡아 가터뜨기(모든 단 겉뜨기)로 ${side}단 (약 ${cm(side / R)}) 떠요.`] }, { h: "뒤통수", xs: [`${t}코씩 셋으로 나눠요. 가운데 ${t}코만 뜨면서, 단 끝마다 옆 코 하나와 함께 2코 모아뜨기해요.`, `양옆 ${t}코씩이 모두 없어질 때까지 ${back}단 떠요 → 가운데 ${t}코`] }, { h: "목단", xs: [`옆선에서 ${pick}코 줍기, 가운데 ${t}코, 반대 옆선에서 ${pick}코 줍기 → ${2 * pick + t}코`, `${RIB}로 ${near(2 * R, 2)}단 뜨고 코막음해요.`] }, { h: "마무리", xs: ["양 끝에 25cm 끈을 달아요.", END] }] }; } });
  acc("headband", "꼬임 머리띠", "모자", { lv: 1, sizes: HS, gauge: [20, 28], pic: { k: "wear", t: "headband", c: "dd7a94" }, make: (k, S, R) => { const h = HEAD[k][0], w = near(9 * S, 2), rows = even(h * 0.88 * R); return { sz: `너비 ${cm(w / S)} · 둘레 ${cm(rows / R)}`, area: (w / S) * (rows / R), tips: [], steps: [{ h: "띠", xs: [`${w}코를 잡아 ${RIB}로 ${rows}단 (약 ${cm(rows / R)}) 떠요. 코막음해요.`] }, { h: "꼬아 잇기", xs: ["두 끝을 각각 반으로 접어 서로 끼워 물리게 겹치고, 네 겹을 한꺼번에 꿰매요. 뒤집으면 앞에 매듭 같은 꼬임이 생겨요."] }, { h: "마무리", xs: [END] }] }; } });
  acc("balaclava", "바라클라바", "모자", { lv: 2, sizes: HS.slice(2), gauge: [20, 28], pic: { k: "wear", t: "balaclava", c: "a9ddcb" }, make: (k, S, R) => {
    const [hd, ht] = HEAD[k], nk = near(hd * 0.9 * S, 4), rib = even(14 * R), face = near(nk * 0.22, 2), hood = nk - face, up = even((ht + 6) * R), t = near(hood / 3, 1), mid = hood - 2 * t;
    ck(2 * t + mid === hood && mid > 4, "바라클라바"); const pick = 2 * near((up / R) * S * 0.95, 1) + mid + face, pickN = near(pick, 4);
    return { sz: `머리 ${hd}cm용`, area: (nk / S) * 14 + (hood / S) * (up / R) + 60, tips: [], steps: [{ h: "목", xs: [`${nk}코를 잡아 원통으로 잇고 ${RIB2}로 ${rib}단 (약 14cm) 떠요.`] }, { h: "얼굴 트기", xs: [`앞 가운데 ${face}코를 쉬게 두고, 남은 ${hood}코로 편물을 뒤집어 가며 메리야스뜨기 ${up}단 (약 ${cm(up / R)}) 떠요.`] }, { h: "정수리", xs: [`${t}코 · ${mid}코 · ${t}코로 나눠요. 가운데 ${mid}코만 가터뜨기로 뜨면서 단 끝마다 옆 코 하나와 2코 모아뜨기해요. 양옆이 없어질 때까지 ${2 * t}단 떠요.`] }, { h: "얼굴단", xs: [`얼굴 둘레에서 ${pickN}코(쉬게 둔 ${face}코 포함)를 주워 ${RIB2}로 ${near(3 * R, 2)}단 뜨고 코막음해요.`] }, { h: "마무리", xs: [END] }] }; } });

  /* ========== 6. 목도리 · 넥워머 · 담요 (무늬 바꿔 뜨기) ========== */
  // [이름, 배수, 더하는 코, 되풀이하는 단, 뜨는 법]
  const PAT = {
    garter: ["가터뜨기", 1, 0, 2, ["모든 단을 겉뜨기로 떠요."]],
    rib: ["2코 고무뜨기", 4, 2, 2, ["1단: (겉뜨기 2, 안뜨기 2)를 되풀이하고 겉뜨기 2코로 끝내요.", "2단: (안뜨기 2, 겉뜨기 2)를 되풀이하고 안뜨기 2코로 끝내요."]],
    seed: ["멍석뜨기", 2, 1, 2, ["1단: (겉뜨기 1, 안뜨기 1)를 되풀이하고 겉뜨기 1코로 끝내요.", "2단: 1단과 똑같이 떠요. 겉코 위에 안뜨기, 안코 위에 겉뜨기가 와요."]],
    fisher: ["영국식 고무뜨기", 2, 1, 2, ["준비단: 모두 안뜨기로 한 단 떠요.", "1단: 겉뜨기 1, (다음 코의 한 단 아래에 바늘을 넣어 겉뜨기, 겉뜨기 1)을 되풀이해요.", "2단: 모두 안뜨기로 떠요."]],
    basket: ["바구니뜨기", 8, 0, 12, ["1~6단: (겉뜨기 4, 안뜨기 4)를 되풀이해요.", "7~12단: (안뜨기 4, 겉뜨기 4)를 되풀이해요."]],
    fan: ["부채꼴 물결무늬", 18, 0, 4, ["1단(앞면): 모두 겉뜨기", "2단: 모두 안뜨기", "3단: (2코 모아뜨기 3번, 걸기코 · 겉뜨기 1을 6번, 2코 모아뜨기 3번)을 되풀이해요. 18코가 그대로 18코예요.", "4단: 모두 겉뜨기"]],
    cable: ["꽈배기 기둥", 12, 2, 8, ["앞면 단: 안뜨기 2, (겉뜨기 4, 안뜨기 2)를 되풀이해요. 겉뜨기 기둥은 4코, 사이는 2코예요.", "뒷면 단: 보이는 대로 떠요 (겉코는 겉뜨기, 안코는 안뜨기).", "8단마다 앞면에서 겉뜨기 4코 기둥을 꼬아요: 2코를 꽈배기바늘로 앞에 두고 다음 2코를 뜬 뒤, 앞에 둔 2코를 떠요."]],
    zig: ["지그재그 셰브론", 14, 3, 2, ["앞면: 겉뜨기 1, 오른코 겹쳐 2코 모아뜨기, (겉뜨기 5, 걸기코, 겉뜨기 1, 걸기코, 겉뜨기 5, 3코 모아뜨기)를 되풀이하고, 마지막은 3코 대신 왼코 겹쳐 2코 모아뜨기, 겉뜨기 1", "뒷면: 모두 안뜨기", "늘림과 줄임이 같은 수라 코 수는 늘 그대로예요."]],
    lace: ["구멍무늬 레이스", 6, 1, 4, ["1단(앞면): 겉뜨기 1, (걸기코, 오른코 겹쳐 2코 모아뜨기, 겉뜨기 1, 왼코 겹쳐 2코 모아뜨기, 걸기코, 겉뜨기 1)을 되풀이해요.", "2단: 모두 안뜨기", "3단: 모두 겉뜨기", "4단: 모두 안뜨기"]],
  };
  const jo = (w) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? "을" : "를");
  const borders = (p, n) => `양 끝 4코는 늘 겉뜨기로 떠요. 가운데 ${n}코에 ${p[0]}${jo(p[0])} 넣어요${p[1] > 1 ? ` (${p[1]}의 배수${p[2] ? ` + ${p[2]}` : ""})` : ""}.`;
  function flat(p, w, l, S, R, o = {}) {
    const n = near(w * S - 8, p[1], p[2]), all = n + 8, rows = near(l * R, p[3]);
    ck((n - p[2]) % p[1] === 0 && all > 10, "무늬 배수");
    return { sz: `약 ${cm(all / S)} × ${cm(rows / R)}`, area: (all / S) * (rows / R), tips: [], steps: [{ h: "코잡기", xs: [`${all}코를 잡아 겉뜨기 6단으로 시작해요.`] }, { h: "무늬", xs: [borders(p, n), ...p[4], `무늬를 되풀이해 모두 ${rows}단 (약 ${cm(rows / R)}) 떠요.`] }, { h: "마무리", xs: ["겉뜨기 6단을 뜨고 느슨하게 코막음해요.", ...(o.end || []), END] }] };
  }
  const SCZ = [["kid", "아이 (15 × 110)"], ["w", "보통 (20 × 160)"], ["l", "넓고 길게 (28 × 190)"]], SCS = { kid: [15, 110], w: [20, 160], l: [28, 190] };
  const scarf = (key, n, c, g, lv, fr) => acc("scarf-" + key, n, "목도리", { sizes: SCZ, gauge: g, lv, pic: { k: "wear", t: "scarf", c, pat: key, fr }, make: (k, S, R) => flat(PAT[key], ...SCS[k], S, R, { end: fr ? ["25cm로 자른 실을 세 가닥씩 접어 양 끝에 술을 달아요."] : [] }) });
  scarf("garter", "처음 뜨는 가터 목도리", "f6d35f", [17, 32], 1, 1);
  scarf("rib", "골지 목도리", "7c828b", [22, 28], 1);
  scarf("seed", "멍석무늬 목도리", "a9ddcb", [18, 28], 1);
  scarf("fisher", "폭신한 고무뜨기 목도리", "fbf3dc", [15, 30], 2);
  scarf("basket", "바구니무늬 목도리", "cfa377", [20, 28], 1, 1);
  scarf("fan", "부채 물결 목도리", "d3c3ea", [22, 28], 3);
  scarf("cable", "꽈배기 목도리", "4c7d52", [24, 28], 3, 1);
  scarf("zig", "지그재그 목도리", "dd7a94", [20, 28], 3);
  scarf("lace", "레이스 목도리", "f9d5dc", [22, 30], 3);
  const cowl = (key, n, c, g, lv, rnd) => acc("cowl-" + key, n, "목도리", { sizes: [["one", "한 번 (둘레 60)"], ["two", "두 번 감기 (둘레 120)"], ["kid", "아이 (둘레 50)"]], gauge: g, lv, pic: { k: "wear", t: "cowl", c }, make: (k, S, R) => { const [q, h] = { one: [60, 24], two: [120, 26], kid: [50, 18] }[k], n0 = near(q * S, rnd[1]), rows = near(h * R, rnd[2]); return { sz: `둘레 ${cm(n0 / S)} · 높이 ${cm(rows / R)}`, area: (n0 / S) * (rows / R), tips: ["원통으로 이을 때 코가 꼬이지 않았는지 꼭 확인해요."], steps: [{ h: "코잡기", xs: [`${n0}코를 잡아 원통으로 이어요.${rnd[1] > 1 ? ` (${rnd[1]}의 배수)` : ""}`] }, { h: "몸통", xs: [...rnd[0], `모두 ${rows}단 (약 ${cm(rows / R)}) 떠요.`] }, { h: "마무리", xs: ["느슨하게 코막음해요.", END] }] }; } });
  cowl("rib", "골지 넥워머", "1f3a5f", [20, 26], 1, [["모든 단: (겉뜨기 2, 안뜨기 2)를 되풀이해요."], 4, 2]);
  cowl("seed", "멍석무늬 넥워머", "e6d3b3", [16, 26], 1, [["1단: (겉뜨기 1, 안뜨기 1)을 되풀이해요.", "2단: (안뜨기 1, 겉뜨기 1)을 되풀이해요."], 2, 2]);
  cowl("welt", "가로 골 넥워머", "ef9a52", [18, 26], 1, [["1~4단: 모두 겉뜨기", "5~8단: 모두 안뜨기", "여덟 단이 한 무늬예요."], 1, 8]);
  cowl("lace", "구멍무늬 넥워머", "f0a9b8", [20, 28], 2, [["1단: (걸기코, 2코 모아뜨기, 겉뜨기 2)를 되풀이해요. 코 수는 그대로예요.", "2~4단: 모두 겉뜨기"], 4, 4]);
  const BLZ = [["s", "유모차 (70 × 80)"], ["m", "아기 침대 (85 × 100)"], ["l", "무릎 담요 (100 × 130)"]], BLS = { s: [70, 80], m: [85, 100], l: [100, 130] };
  const blanket = (key, n, c, g, lv) => acc("blanket-" + key, n, "담요", { g: "baby", sizes: BLZ, gauge: g, lv, pic: { k: "wear", t: "blanket", c, pat: key }, make: (k, S, R) => flat(PAT[key], ...BLS[k], S, R) });
  blanket("garter", "가터 아기 담요", "fbeaa6", [18, 34], 1);
  blanket("basket", "바구니무늬 담요", "a8c6e7", [18, 26], 1);
  blanket("fan", "부채 물결 담요", "f9d5dc", [20, 28], 3);
  blanket("zig", "지그재그 담요", "b7d583", [18, 26], 3);
  acc("blanket-corner", "모서리에서 시작하는 담요", "담요", { g: "baby", sizes: BLZ.map(([k]) => [k, { s: "작게 (70 × 70)", m: "보통 (85 × 85)", l: "크게 (100 × 100)" }[k]]), gauge: [18, 34], lv: 1, pic: { k: "wear", t: "blanket", c: "a9ddcb", pat: "garter" }, make: (k, S) => { const d = BLS[k][0] * Math.SQRT2, n = Math.round(d * S) - 4; return { sz: `한 변 약 ${cm((n + 4) / S / Math.SQRT2)}`, area: BLS[k][0] ** 2, tips: ["실이 반쯤 남았을 때 줄이기 시작하면 실에 맞춰 크기를 정할 수도 있어요."], steps: [{ h: "늘리기", xs: ["4코를 잡아 겉뜨기 1단 떠요.", "모든 단: 겉뜨기 2코, 걸기코, 끝까지 겉뜨기 (단마다 1코 늘어남)", `${n}번 되풀이해요 → ${n + 4}코`] }, { h: "줄이기", xs: ["모든 단: 겉뜨기 1코, 2코 모아뜨기, 걸기코, 2코 모아뜨기, 끝까지 겉뜨기 (단마다 1코 줄어듦)", `5코가 남을 때까지 ${n - 1}번 되풀이하고 코막음해요.`] }, { h: "마무리", xs: [END] }] }; } });

  /* ========== 7. 양말 · 장갑 · 워머 ========== */
  const FT = { baby: [11, 10, 4], tod: [14, 14, 6], kid: [17, 19, 9], w: [21, 23.5, 14], m: [24, 27, 16] };
  const FS = [["baby", "아기 (발 10)"], ["tod", "유아 (발 14)"], ["kid", "아이 (발 19)"], ["w", "여성 (발 23.5)"], ["m", "남성 (발 27)"]];
  function sock(k, S, R, o) {
    const [c, len, leg] = FT[k], n = near(c * 0.9 * S, 4), h = n / 2, hr = even(h * (R / S > 1.25 ? 1 : 0.9)), sl = hr / 2, rib = near((o.rib || 3) * R, 2), legR = even(leg * (o.leg || 1) * R);
    // 뒤꿈치 되돌리기: 가운데 코를 남기고 양쪽에서 모아 줄임
    const t0 = Math.floor(h / 3), mid0 = h - 2 * t0, first = t0 + mid0 - 0; // 앞면에서 (t0 + mid0) 뜨고 줄임
    const left = mid0 % 2 === h % 2 ? mid0 : mid0, turn = 2 * t0; ck(first + t0 === h, "뒤꿈치");
    const after = left + 0, pick = sl + 1, sole = after + 2 * pick, all = sole + h, gd = Math.max(0, Math.ceil((all - n) / 2)), foot = sole - 2 * gd;
    const odd = foot + h; // 줄인 뒤 전체 코
    const toeS = near(odd * 0.2, 4) < 8 ? 8 : near(odd * 0.25, 4), base = odd - (odd % 4), td = Math.max(1, Math.round((base - toeS) / 4)), end = base - 4 * td, ft = Math.max(2, Math.round(len * 0.93 * R) - hr * 0 - Math.round((h * 0.42)) - 2 * td - 2 * gd);
    ck(end >= 4 && Number.isInteger(sl) && all - 2 * gd === odd, "양말 코 수");
    return { sz: `발둘레 ${cm(n / S)} · 발길이 ${len}cm`, area: 2 * ((n / S) * (legR / R + rib / R + len) + 20), tips: ["두 짝을 뜨는 양이에요. 뒤꿈치 실을 다른 색으로 바꿔도 예뻐요."], steps: [
      { h: "발목", xs: [`${n}코를 느슨하게 잡아 원통으로 잇고 ${RIB2}로 ${rib}단 떠요.`, legR ? `${o.st || "겉뜨기"}로 ${legR}단 (약 ${cm(legR / R)}) 떠요.` : "바로 뒤꿈치로 가요."] },
      { h: "뒤꿈치 판", xs: [`${h}코만으로 편물을 뒤집어 가며 ${hr}단 떠요. 단의 첫 코는 뜨지 않고 걸러요. 나머지 ${h}코(발등)는 쉬게 둬요.`] },
      { h: "뒤꿈치 돌리기", xs: [`앞면: ${t0 + mid0 - 1}코 뜨고 ${SK}, 뒤집기 · 뒷면: 첫 코 거르고 ${mid0 - 2}코 안뜨기, 안뜨기로 2코 모아뜨기, 뒤집기`, `가운데 ${mid0}코 폭을 그대로 두고 끝에서 옆 코와 하나씩 모아 떠요. 양옆 ${t0}코씩이 모두 없어질 때까지 되풀이해요 (모두 ${turn}단) → ${after}코`] },
      { h: "발등 삼각", xs: [`뒤꿈치 ${after}코를 뜨고, 옆선에서 ${pick}코 줍기, 발등 ${h}코, 반대 옆선에서 ${pick}코 줍기 → ${all}코`, gd ? `발등 양옆에서 한 단 걸러 1코씩 줄여요 (한 번에 2코) ${gd}번 → ${odd}코` : "줄임 없이 이어 떠요."] },
      { h: "발", xs: [`줄임 없이 ${ft}단 더 떠요. 발끝까지 ${cm((2 * td) / R)}가 남을 때 멈추면 돼요.`] },
      { h: "발끝", xs: [...(odd % 4 ? [`첫 단에서 고르게 ${odd % 4}코 줄여 ${base}코로 맞춰요.`] : []), `발등과 발바닥 ${base / 2}코씩, 양 끝에서 1코씩 줄여요 (한 단에 4코). 한 단 걸러 ${td}번 → ${end}코`, `${end / 2}코씩 맞대어 메리야스 잇기로 이어요.`] }, { h: "마무리", xs: ["같은 방법으로 한 짝 더 떠요."] }] };
  }
  const sk = (id, n, o, pic, g, lv = 3) => acc(id, n, "양말 · 장갑", { sizes: FS, gauge: g, lv, pic: { k: "wear", t: "sock", ...pic }, make: (k, S, R) => sock(k, S, R, o) });
  sk("sock", "기본 긴 양말", {}, { c: "a8c6e7", toe: "1f3a5f" }, [30, 42]);
  sk("anklesock", "발목 양말", { leg: 0.3, rib: 2.5 }, { c: "fbeaa6", toe: "ef9a52", short: 1 }, [30, 42]);
  sk("bedsock", "폭신한 수면 양말", { leg: 0.6, rib: 4 }, { c: "f9d5dc", toe: "dd7a94" }, [20, 28], 2);
  sk("ribsock", "골지 양말", { st: "다리는 " + RIB2 }, { c: "fbf3dc", toe: "9c6b45", rib: 1 }, [30, 42]);
  const HD = { baby: [11, 9, 0], kid: [15, 13, 4], w: [18.5, 17.5, 6], m: [21.5, 20, 7] };
  const HDS = [["kid", "아이 (손둘레 15)"], ["w", "여성 (손둘레 18.5)"], ["m", "남성 (손둘레 21.5)"]];
  function mitten(k, S, R, o) {
    const [c, len, th] = HD[k], n = near(c * S, 4), rib = near((o.cuff || 6) * R, 2), g = near(c * 0.32 * S, 2, 1), inc = (g - 1) / 2, gr = 2 * inc + 2, gapR = Math.max(gr, even(len * 0.33 * R)), up = Math.max(2, Math.round(len * R * (o.tipless ? 0.62 : 1)) - gapR), over = 1;
    ck(Number.isInteger(inc) && inc >= 1, "엄지 늘림");
    const body = n - 1 + g, rest = body - g + over; ck(rest === n, "장갑 코 수");
    const top = o.tipless ? [`${up - near(3 * R, 2) > 0 ? `겉뜨기 ${up - near(3 * R, 2)}단, ` : ""}${RIB2}로 ${near(3 * R, 2)}단 뜨고 코막음해요.`] : (() => { const td = Math.floor((n - 8) / 4), e = n - 4 * td, u2 = up - 2 * td; ck(e >= 8 && e < 12 && u2 > 0, "장갑 끝"); return [`줄임 없이 ${u2}단 떠요.`, `앞뒤 ${n / 2}코씩, 양 끝에서 1코씩 줄여요 (한 단에 4코). 한 단 걸러 ${td}번 → ${e}코`, "실을 꿰어 조여요."]; })();
    const tn = g + 2, tr = Math.max(2, Math.round((o.tipless ? 2 : th) * R));
    return { sz: `손둘레 ${cm(n / S)} · 손 길이 ${cm(len * (o.tipless ? 0.62 : 1))}`, area: 2 * (n / S) * (rib / R + len) * 1.15, tips: ["좌우 구분이 없는 모양이에요. 똑같이 두 짝을 떠요."], steps: [{ h: "손목", xs: [`${n}코를 잡아 원통으로 잇고 ${RIB2}로 ${rib}단 (약 ${cm(rib / R)}) 떠요.`] }, { h: "엄지 늘림", xs: [`첫 코 양옆에 마커를 걸어요. 한 단 걸러 마커 안쪽 양 끝에서 1코씩 늘려요 (한 번에 2코) ${inc}번 → 마커 안 ${g}코, 모두 ${body}코`, ...(gapR > gr ? [`늘림 없이 ${gapR - gr}단 더 떠요.`] : []), `마커 안 ${g}코를 다른 실에 쉬게 두고, 그 자리에 감아코 ${over}코를 만들어요 → ${rest}코`] }, { h: "손", xs: top }, { h: "엄지", xs: [`쉬게 둔 ${g}코에 구멍 둘레에서 2코를 더 주워 원통으로 만들어요 → ${tn}코`, o.tipless ? `겉뜨기 ${tr}단 뜨고 코막음해요.` : `겉뜨기 ${tr}단, 다음 단은 2코 모아뜨기를 되풀이해 ${Math.ceil(tn / 2)}코로 줄이고 실을 꿰어 조여요.`] }, { h: "마무리", xs: [END] }] };
  }
  acc("mitten", "벙어리장갑", "양말 · 장갑", { sizes: HDS, gauge: [22, 30], lv: 2, pic: { k: "wear", t: "mitten", c: "d5535a" }, make: (k, S, R) => mitten(k, S, R, {}) });
  acc("longmitten", "손목 긴 벙어리장갑", "양말 · 장갑", { sizes: HDS, gauge: [20, 28], lv: 2, pic: { k: "wear", t: "mitten", c: "a9ddcb" }, make: (k, S, R) => mitten(k, S, R, { cuff: 12 }) });
  acc("fingerless", "손가락 없는 장갑", "양말 · 장갑", { sizes: HDS, gauge: [22, 30], lv: 2, pic: { k: "wear", t: "fingerless", c: "7c828b" }, make: (k, S, R) => mitten(k, S, R, { tipless: 1 }) });
  const tube = (id, n, c0, ZZ, f, more) => acc(id, n, "양말 · 장갑", { sizes: ZZ.map((z) => z.slice(0, 2)), lv: 1, pic: { k: "wear", t: c0[0], c: c0[1] }, make: (k, S, R) => { const [, , q, l] = ZZ.find((z) => z[0] === k), n0 = near(q * S, 4), rib = near(4 * R, 2), rows = even(l * R) - 2 * rib; return { sz: `둘레 ${cm(n0 / S)} · 길이 ${cm((rows + 2 * rib) / R)}`, area: 2 * (n0 / S) * l, tips: ["두 짝을 뜨는 양이에요."], steps: f(n0, rib, rows, R) }; }, ...more });
  const LEG = [["kid", "아이", 22, 24], ["w", "여성", 30, 38], ["l", "넉넉하게", 34, 42]];
  tube("legwarmer", "골지 레그워머", ["leg", "d3c3ea"], LEG, (n, rib, rows, R) => [{ h: "뜨기", xs: [`${n}코를 잡아 원통으로 잇고 ${RIB}로 ${rib}단 떠요.`, `${RIB2}로 ${rows}단 (약 ${cm(rows / R)}), 다시 ${RIB}로 ${rib}단 떠요.`, "아주 느슨하게 코막음하고 한 짝 더 떠요."] }], { gauge: [20, 28] });
  tube("legstripe", "줄무늬 레그워머", ["leg", "f0a9b8"], LEG, (n, rib, rows, R) => [{ h: "뜨기", xs: [`${n}코를 잡아 원통으로 잇고 ${RIB2}로 ${rib}단 떠요.`, `겉뜨기로 6단마다 색을 바꾸며 ${rows}단 (약 ${cm(rows / R)}) 떠요.`, `${RIB2}로 ${rib}단 뜨고 느슨하게 코막음해요. 한 짝 더 떠요.`] }], { gauge: [22, 30] });
  const WR = [["kid", "아이", 13, 13], ["w", "여성", 17, 18], ["m", "남성", 20, 20]];
  tube("wrist", "손목 워머", ["wrist", "f6d35f"], WR, (n, rib, rows, R) => { const a = Math.max(2, Math.round(rows * 0.55)), hole = Math.max(4, even(4 * R)); return [{ h: "뜨기", xs: [`${n}코를 잡아 원통으로 잇고 ${RIB2}로 ${rib + a}단 떠요.`, `엄지 구멍: 편물을 뒤집어 가며 ${hole}단을 납작하게 떠서 옆을 터 둬요.`, `다시 원통으로 이어 ${rib}단 뜨고 코막음해요. 한 짝 더 떠요.`] }]; }, { gauge: [24, 32] });
  acc("babymitt", "엄지 없는 아기 장갑", "양말 · 장갑", { g: "baby", sizes: [["s", "0~3개월"], ["m", "3~6개월"], ["l", "6~12개월"]], gauge: [28, 38], lv: 1, pic: { k: "wear", t: "babymitt", c: "fbeaa6" }, make: (k, S, R) => { const [q, l] = { s: [11, 7], m: [12, 8], l: [13, 9.5] }[k], n = near(q * S, 8), rib = near(3 * R, 2), d = n / 8, body = Math.max(4, Math.round(l * R) - 2 * (d - 1)); return { sz: `둘레 ${cm(n / S)} · 길이 ${cm(l + 3)}`, area: 2 * (n / S) * (l + 3), tips: [], steps: [{ h: "손목", xs: [`${n}코를 잡아 원통으로 잇고 ${RIB}로 ${rib}단 떠요.`, "끈 구멍 단: (겉뜨기 2, 걸기코, 2코 모아뜨기)를 되풀이해요. 코 수는 그대로예요."] }, { h: "손", xs: [`겉뜨기로 ${body}단 떠요.`, `(겉뜨기 ${d - 2}코, 2코 모아뜨기) × 8번 → ${n - 8}코. 한 단 걸러 줄임단마다 겉뜨기를 1코씩 줄이며 16코가 될 때까지 떠요.`, "모두 2코 모아뜨기 → 8코. 실을 꿰어 조여요."] }, { h: "마무리", xs: ["구멍에 30cm 끈을 꿰요. 같은 방법으로 한 짝 더 떠요."] }] }; } });
  acc("bootee", "가터 아기 부티", "양말 · 장갑", { g: "baby", sizes: [["s", "0~3개월 (발 9)"], ["m", "3~6개월 (발 10)"], ["l", "6~12개월 (발 11.5)"]], gauge: [24, 46], lv: 2, pic: { k: "wear", t: "bootee", c: "a9ddcb" }, make: (k, S, R) => {
    const f = { s: 9, m: 10, l: 11.5 }[k], half = near(f * 0.92 * S, 1), n = 2 * half + 1, up = near(1.6 * R, 2), full = n + 16, tn = near(4 * S, 2, 1), side = (full - tn) / 2, take = Math.min(side - 2, Math.round((full - near(13.5 * S, 2, 1)) / 2)), left = full - 2 * take;
    ck(Number.isInteger(side) && take > 2 && left > tn, "부티 코 수");
    return { sz: `발바닥 약 ${cm(f)}`, area: 2 * (full / S) * 7, tips: [], steps: [{ h: "발바닥 (가터뜨기)", xs: [`${n}코를 잡아요.`, `한 단 걸러 네 곳(처음 · 가운데 코 양옆 · 끝)에서 1코씩 늘려요 (한 번에 4코) 4번 → ${full}코`] }, { h: "옆", xs: [`늘림 없이 ${up}단 떠요.`] }, { h: "발등", xs: [`${side}코 · 가운데 ${tn}코 · ${side}코로 나눠요. 가운데 ${tn}코만 뜨면서 단 끝마다 옆 코 하나와 2코 모아뜨기해요. 양쪽에서 ${take}코씩 없어질 때까지 ${2 * take}단 떠요 → ${left}코`] }, { h: "발목", xs: [`${left}코로 끈 구멍 한 단, ${RIB}로 ${near(4 * R * 0.75, 2)}단 뜨고 느슨하게 코막음해요.`] }, { h: "마무리", xs: ["바닥과 뒤를 꿰매고 끈을 꿰요. 한 짝 더 떠요."] }] }; } });
  acc("bib", "아기 턱받이", "소품", { g: "baby", sizes: [["one", "한 가지"]], gauge: [20, 38], lv: 1, pic: { k: "wear", t: "bib", c: "a8c6e7" }, make: (k, S, R) => { const n = near(18 * S, 2, 1), rows = even(18 * R), nk = near(7 * S, 2, 1), s = (n - nk) / 2, strap = even(18 * R); ck(Number.isInteger(s), "턱받이"); return { sz: `약 ${cm(n / S)} × 18cm`, area: 18 * 18 + 2 * (s / S) * 18, tips: ["면실로 떠야 잘 마르고 세탁이 쉬워요."], steps: [{ h: "몸판 (가터뜨기)", xs: [`${n}코를 잡아 ${rows}단 (약 18cm) 떠요.`] }, { h: "목과 끈", xs: [`${s}코 뜨고 가운데 ${nk}코 코막음, ${s}코 뜨기 (${s} + ${nk} + ${s} = ${n}코)`, `한쪽 ${s}코로 목 쪽에서 한 단 걸러 1코씩 줄여 ${Math.max(4, Math.round(s / 2))}코로 만들고, 끈이 ${strap}단 (약 18cm)이 될 때까지 떠요. 반대쪽도 대칭으로 떠요.`] }, { h: "마무리", xs: ["한쪽에 단춧구멍(걸기코, 2코 모아뜨기)을 내고 단추를 단단히 달아요."] }] }; } });

  /* ========== 8. 집 · 가방 ========== */
  acc("cushion", "쿠션 커버", "집 · 가방", { sizes: [["40", "40 × 40"], ["45", "45 × 45"], ["50", "50 × 50"]], gauge: [18, 24], lv: 1, pic: { k: "wear", t: "cushion", c: "ef9a52" }, make: (k, S, R) => { const w = Number(k) - 1, n = near(w * S, 8, 2), rows = even(w * 2.35 * R); return { sz: `${k} × ${k}cm 솜용`, area: w * w * 2.35, tips: [], steps: [{ h: "한 장으로 뜨기", xs: [`${n}코를 잡아 ${RIB2} 8단으로 시작해요.`, `메리야스뜨기로 ${rows - 16}단 떠요. 바구니무늬나 줄무늬로 바꿔도 좋아요.`, `${RIB2} 8단을 뜨고 코막음해요 (모두 ${rows}단, 약 ${cm(rows / R)}).`] }, { h: "접어 잇기", xs: [`뒤에서 ${cm(rows / R - 2 * w)} 겹치도록 양 끝을 접어 옆선을 꿰매요. 겹친 곳으로 솜을 넣어요.`] }] }; } });
  acc("bottle", "보온 물주머니 커버", "집 · 가방", { sizes: [["s", "1L (17 × 24)"], ["l", "2L (21 × 30)"]], gauge: [20, 28], lv: 2, pic: { k: "wear", t: "bottle", c: "d5535a" }, make: (k, S, R) => { const [w, h] = k === "s" ? [17, 24] : [21, 30], n = near(w * 2 * S, 8), body = even(h * R), d = Math.max(1, Math.round((n - near(16 * S, 8)) / 8)), nn = n - 8 * d, cu = near(9 * R, 2); ck(nn > 8 && nn % 8 === 0, "물주머니"); return { sz: `${w} × ${h}cm`, area: 2 * w * h + 140, tips: ["물주머니는 목이 접혀 들어가야 해서 목 부분은 꼭 고무뜨기로 떠요."], steps: [{ h: "바닥", xs: [`${n / 2}코씩 앞뒤로 나눠 맞닿은 코잡기로 ${n}코를 잡아 원통으로 떠요. 일반 코잡기로 뜨고 나중에 바닥을 꿰매도 돼요.`] }, { h: "몸통", xs: [`겉뜨기로 ${body}단 (약 ${cm(body / R)}) 떠요.`] }, { h: "어깨", xs: [`한 단에 8코씩 고르게, 한 단 걸러 ${d}번 줄여요 → ${nn}코`] }, { h: "목", xs: [`${RIB2}로 ${cu}단 (약 9cm) 뜨고 느슨하게 코막음해요.`] }] }; } });
  acc("tote", "가터 손가방", "집 · 가방", { sizes: [["s", "작게 (24 × 22)"], ["l", "크게 (34 × 32)"]], gauge: [15, 28], lv: 1, pic: { k: "wear", t: "bag", c: "cfa377" }, make: (k, S, R) => { const [w, h] = k === "s" ? [24, 22] : [34, 32], n = near(w * S, 2), rows = even((2 * h + 6) * R), hw = near(4 * S, 1), hl = even((k === "s" ? 30 : 50) * R); return { sz: `${w} × ${h}cm`, area: w * (2 * h + 6) + 8 * 50, tips: ["안감을 덧대면 늘어나지 않아요."], steps: [{ h: "몸판", xs: [`${n}코를 잡아 가터뜨기로 ${rows}단 (약 ${cm(rows / R)}) 떠요. 가운데 6cm가 바닥이 돼요.`] }, { h: "손잡이 (2개)", xs: [`${hw}코를 잡아 가터뜨기로 ${hl}단 떠요.`] }, { h: "잇기", xs: ["반으로 접어 옆선을 꿰매고, 바닥 모서리를 세모로 접어 3cm 안쪽을 꿰매요.", "손잡이를 양 끝에서 1/4 자리에 단단히 달아요."] }] }; } });
  acc("cup", "컵 싸개", "집 · 가방", { sizes: [["s", "작은 컵 (둘레 21)"], ["l", "큰 컵 (둘레 25)"]], gauge: [20, 28], lv: 1, pic: { k: "wear", t: "cup", c: "9c6b45" }, make: (k, S, R) => { const q = k === "s" ? 21 : 25, n = near(q * 0.92 * S, 4), rows = even(7 * R); return { sz: `둘레 ${cm(n / S)} · 높이 7cm`, area: (n / S) * 7, tips: [], steps: [{ h: "뜨기", xs: [`${n}코를 잡아 원통으로 잇고 ${RIB2}로 6단 떠요.`, `겉뜨기 ${rows - 12}단, ${RIB2} 6단을 뜨고 코막음해요 (모두 ${rows}단).`] }] }; } });
  acc("dog", "강아지 스웨터", "집 · 가방", { sizes: [["s", "소형 (가슴 36 · 등 26)"], ["m", "중형 (가슴 48 · 등 34)"], ["l", "대형 (가슴 62 · 등 44)"]], gauge: [20, 28], lv: 2, pic: { k: "wear", t: "dog", c: "5f8fc9" }, make: (k, S, R) => { const [b, l, nk] = { s: [36, 26, 26], m: [48, 34, 33], l: [62, 44, 42] }[k], n = near(nk * S, 4), w = near((b + 3) * S, 4), inc = w - n, half = inc / 2, neck = near(6 * R, 2), y = even(l * 0.25 * R), leg = near(b * 0.09 * S, 2), gap = near(b * 0.13 * S, 2), back = w - 2 * leg - gap, lr = even(b * 0.16 * R), rest = even(l * R) - y - lr, belly = near(b * 0.3 * S, 2); ck(back > gap && rest > 6 && inc > 0 && 2 * half <= n, "강아지 옷"); return { sz: `가슴둘레 ${cm(w / S)} · 등 길이 ${l}cm`, area: (w / S) * l + (n / S) * 6, tips: ["가슴의 가장 굵은 곳을 재서 고르세요."], steps: [{ h: "목", xs: [`${n}코를 잡아 원통으로 잇고 ${RIB2}로 ${neck}단 떠요.`] }, { h: "가슴", xs: [`${y}단을 뜨면서 두 번에 나눠 고르게 ${half}코씩 늘려요 → ${w}코 (${n} + ${inc})`] }, { h: "앞다리 구멍", xs: [`배 ${gap}코 · 다리 ${leg}코 · 등 ${back}코 · 다리 ${leg}코로 나눠요 (모두 ${w}코).`, `다리 ${leg}코씩은 코막음하고, 배와 등을 따로 ${lr}단씩 떠요. 다음 단에서 다리 자리에 ${leg}코씩 감아코로 다시 만들어 원통으로 이어요 → ${w}코`] }, { h: "몸통", xs: [`${even(rest / 2)}단 떠요. 배 가운데 ${belly}코를 코막음하고, 남은 ${w - belly}코로 뒤집어 가며 ${rest - even(rest / 2)}단 더 떠요.`, `${RIB2}로 6단 뜨고 코막음해요.`] }, { h: "마무리", xs: ["다리 구멍 둘레를 짧은뜨기로 한 단 정리해요.", END] }] }; } });

  /* ========== 9. 코바늘 옷 · 소품 ========== */
  const hook = (g) => (g >= 22 ? "4/0호 (2.5mm)" : g >= 18 ? "6/0호 (3.5mm)" : g >= 15 ? "7/0호 (4.0mm)" : "8/0호 (5.0mm)");
  const cro = (id, n, g, c, o) => add({ id: "c-" + id, n, g, c, craft: "코바늘", ...o });
  // 한길긴뜨기 비니: 12코씩 늘려 원판 → 그대로
  cro("dcbeanie", "코바늘 비니", "acc", "모자", { sizes: HS, gauge: [15, 8], lv: 1, pic: { k: "wear", t: "hat", c: "b7d583", cro: 1 }, make: (k, S, R) => { const [hd, ht] = HEAD[k], n = near(hd * 0.94 * S, 12), up = n / 12, rows = Math.max(up + 2, Math.round(ht * R)); return { sz: `둘레 약 ${cm(n / S)}`, area: (n / S) * ht, tips: [], steps: [{ h: "정수리", xs: ["1단: 매직링에 한길긴뜨기 12코 → 12코", ...Array.from({ length: up - 1 }, (_, i) => `${i + 2}단: ${i ? `(${i}코, 한 코에 2코) × 12번` : "모든 코에 2코씩"} → ${12 * (i + 2)}코`)] }, { h: "옆", xs: [`${up + 1}~${rows}단: 늘림 없이 한길긴뜨기 ${n}코씩`] }, { h: "단", xs: [`짧은뜨기 ${n}코로 4단 뜨고 마무리해요.`] }] }; } });
  cro("bucket", "버킷햇", "acc", "모자", { sizes: HS.slice(1), gauge: [17, 18], lv: 2, pic: { k: "wear", t: "bucket", c: "fbeaa6" }, make: (k, S, R) => { const [hd, ht] = HEAD[k], n = near(hd * 1.01 * S, 6), up = n / 6, side = Math.max(4, Math.round(ht * 0.48 * R)), br = near(6 * R, 3) / 3; const steps = [{ h: "정수리 (짧은뜨기)", xs: ["1단: 매직링에 짧은뜨기 6코 → 6코", `2~${up}단: 단마다 6코씩 고르게 늘려요 → ${n}코 (6 × ${up})`, "늘리는 자리를 단마다 조금씩 옮기면 육각이 아니라 둥글게 떠져요."] }, { h: "옆", xs: [`늘림 없이 짧은뜨기 ${n}코씩 ${side}단`] }]; let c = n; const xs = []; for (let i = 0; i < 3; i++) { const a = near(n / 6, 6), k0 = Math.floor(c / a); xs.push(`${incEven(c, a)} → ${c + a}코, 이어서 늘림 없이 ${Math.max(1, br - 1)}단`); c += a; ck(k0 >= 1, "챙"); } steps.push({ h: "챙", xs: [...xs, "빼뜨기로 한 바퀴 둘러 마무리해요."] }); return { sz: `둘레 약 ${cm(n / S)}`, area: (n / S) * (ht + 9) , tips: ["면실이나 라피아 실로 뜨면 여름 모자가 돼요."], steps }; } });
  // 그래니 스퀘어로 잇는 옷: 장 수 계산
  const granny = (u) => ({ h: `모티프 한 장 (약 ${u}cm)`, xs: ["1단: 매직링에 (한길긴뜨기 3코, 사슬 2코) × 4번 → 한길긴뜨기 12코", "2단: 모서리마다 (한길긴뜨기 3 · 사슬 2 · 한길긴뜨기 3), 변 사이는 사슬 1코 → 한길긴뜨기 24코", "3단: 모서리는 같게, 변 사이 공간마다 한길긴뜨기 3코씩 → 한길긴뜨기 36코", `4단부터 한 단에 12코씩 늘어요. 한 변이 ${u}cm가 될 때까지 떠요.`] });
  const sq = (id, n, w, o, pic) => wear(id, n, w, o.c, o, (z, S) => { const u = w === "k" ? 9 : 12, across = near((z.b + o.ease) / 2 / u, o.open ? 2 : 1), up = near((z.len + z.yo + (o.crop || 0)) / u, 1), gap = across % 2 ? 1 : 2, wid = across * u, body = 2 * across * up - (o.v ? gap : 0), sl = o.sleeve ? near(z.sl * 0.75 / u, 1) * near((z.up + 8) / u, 1) : 0, total = body + 2 * sl; return { sz: `가슴둘레 ${2 * wid}cm · 길이 ${up * u}cm`, area: total * u * u, tips: ["자투리 실로 가운데 색을 장마다 바꾸면 화사해요."], steps: [granny(u), { h: "장 수", xs: [`앞판 · 뒤판: 가로 ${across}장 × 세로 ${up}장씩 → ${2 * across * up}장`, ...(o.v ? [`앞판 맨 윗줄 가운데 ${gap}장은 비워 목을 만들어요.`] : []), ...(sl ? [`소매: 한쪽에 둘레 ${near((z.up + 8) / u, 1)}장 × 길이 ${near(z.sl * 0.75 / u, 1)}장 → 두 쪽 ${2 * sl}장`] : []), `모두 ${total}장`] }, { h: "잇기", xs: ["안쪽끼리 맞대고 뒤쪽 반 코만 주워 빼뜨기로 이어요. 가로줄을 모두 이은 뒤 세로줄을 이어요.", o.open ? `앞판은 가운데에서 ${across / 2}장씩 나눠 틔워 두고, 어깨는 바깥쪽 모티프만 이어요.` : "어깨는 바깥쪽 모티프만 잇고 목을 틔워 두어요."] }, { h: "가장자리", xs: ["목 · 밑단 · 소매 끝을 짧은뜨기로 3단 둘러요."] }] }; }, { craft: "코바늘", gauge: [18, 9], lv: 2, noGauge: 1, pic: { k: "wear", ...pic, granny: 1 } });
  sq("grannyvest", "그래니 스퀘어 조끼", "w", { c: "조끼", ease: 12, v: 1 }, { t: "vest", c: "f0a9b8" });
  sq("grannycardi", "그래니 스퀘어 가디건", "w", { c: "가디건", ease: 20, open: 1, sleeve: 1 }, { t: "cardigan", c: "a8c6e7" });
  sq("grannyvest", "그래니 스퀘어 조끼", "k", { c: "조끼", ease: 10, v: 1 }, { t: "vest", c: "f6d35f" });
  cro("netbag", "그물 장바구니", "acc", "집 · 가방", { sizes: [["m", "보통"]], gauge: [18, 9], lv: 1, noGauge: 1, pic: { k: "wear", t: "net", c: "a9ddcb" }, make: () => ({ sz: "약 32 × 36cm", area: 1500, tips: ["면실로 떠야 무거운 것을 담아도 덜 늘어나요."], steps: [{ h: "바닥", xs: ["1단: 매직링에 한길긴뜨기 12코 → 12코", "2단: 모든 코에 2코씩 → 24코", "3단: (1코, 한 코에 2코) × 12번 → 36코", "4단: (2코, 한 코에 2코) × 12번 → 48코", "5단: (3코, 한 코에 2코) × 12번 → 60코"] }, { h: "그물", xs: ["6단: (사슬 5코, 1코 건너뛰고 다음 코에 짧은뜨기) × 30번 → 고리 30개", "7~24단: (사슬 5코, 앞단 고리 가운데에 짧은뜨기) × 30번"] }, { h: "입구", xs: ["25단: 고리마다 짧은뜨기 2코씩 → 60코", "26~28단: 짧은뜨기 60코씩"] }, { h: "손잡이", xs: ["29단: 짧은뜨기 10코, 사슬 50코, 10코 건너뛰고 짧은뜨기 20코, 사슬 50코, 10코 건너뛰고 짧은뜨기 10코 → 코 40코와 사슬 100코, 모두 140코", "30~32단: 짧은뜨기 140코씩"] }] }) });
  cro("coaster", "꽃 컵받침", "acc", "집 · 가방", { sizes: [["one", "지름 11cm"]], gauge: [18, 9], lv: 1, noGauge: 1, pic: { k: "wear", t: "coaster", c: "f6d35f" }, make: () => ({ sz: "지름 약 11cm", area: 95, tips: [], steps: [{ h: "뜨기", xs: ["1단: 매직링에 한길긴뜨기 12코 → 12코", "2단: 모든 코에 한길긴뜨기 2코씩 → 24코", "3단: (한길긴뜨기 1코, 한 코에 2코) × 12번 → 36코", "4단: (빼뜨기 1코, 1코 건너뛰고 다음 코에 한길긴뜨기 7코, 1코 건너뛰기) × 9번 → 꽃잎 9장 (36코를 4코씩)"] }] }) });
  cro("babyblanket", "그래니 큰 네모 담요", "baby", "담요", { sizes: BLZ.map(([k]) => [k, { s: "70 × 70", m: "90 × 90", l: "110 × 110" }[k]]), gauge: [16, 8], lv: 1, pic: { k: "wear", t: "blanket", c: "f7c79e", granny: 1 }, make: (k, S, R) => { const w = { s: 70, m: 90, l: 110 }[k], n = Math.round((w / 2) * R); return { sz: `한 변 약 ${cm((2 * n) / R)}`, area: w * w, tips: ["단마다 색을 바꿔 남은 실을 쓰기 좋아요."], steps: [{ h: "가운데에서 바깥으로", xs: ["1단: 매직링에 (한길긴뜨기 3코, 사슬 2코) × 4번 → 3코 묶음 4개", "2단: 모서리마다 (3코 · 사슬 2 · 3코) → 묶음 8개", "다음 단부터: 모서리는 같게, 변의 공간마다 한길긴뜨기 3코씩. 단마다 묶음이 4개씩 늘어요.", `${n}단까지 떠요 → 마지막 단 묶음 ${4 * n}개, 한길긴뜨기 ${12 * n}코`] }, { h: "가장자리", xs: ["짧은뜨기로 한 바퀴, 되돌아 짧은뜨기로 한 바퀴 둘러요."] }] }; } });
  cro("cshawl", "코바늘 세모 숄", "wear", "케이프 · 숄", { sizes: SH, gauge: [16, 8], lv: 1, pic: { k: "wear", t: "shawl", c: "a8c6e7", granny: 1 }, make: (k, S, R) => { const n = Math.round((SW[k] / 2) * R * 1.0); return { sz: `너비 약 ${cm((2 * n) / R)}`, area: (SW[k] ** 2) / 4, tips: ["원하는 크기에서 멈추면 돼요."], steps: [{ h: "뜨기", xs: ["1단: 매직링에 기둥코 사슬 4코, 한길긴뜨기 3코, 사슬 2코, 한길긴뜨기 3코, 사슬 1코, 한길긴뜨기 1코 → 묶음 2개", "2단부터: 첫 공간에 3코 묶음, 변의 공간마다 3코 묶음, 가운데 모서리에 (3코 · 사슬 2 · 3코), 마지막 공간에 3코 묶음. 단마다 묶음이 2개씩 늘어요.", `${n}단까지 떠요 → 묶음 ${2 * n}개`] }, { h: "가장자리", xs: ["윗변을 짧은뜨기로 정리하고, 아래 두 변에 술이나 조개뜨기를 둘러요."] }] }; } });

  /* 실 길이 어림: 넓이(cm²) × 1cm² 의 코 × 한 코에 드는 실(코 너비의 3.6배) + 10% */
  // 코바늘은 넓이 1cm² 에 약 13cm (10cm 18코 기준, 실이 굵을수록 적게)
  const meters = (area, S, R, c) => Math.max(20, Math.ceil(((c ? area * 13 * (1.8 / S) : area * R * 3.6) * 1.1) / 100 / 10) * 10);
  // 한 벌 계산: { sz, steps, tips, need }
  function build(x, key, g) {
    const [a, b] = g || x.gauge, S = a / 10, R = b / 10, r = x.make(key, S, R), c = x.craft === "코바늘";
    r.steps.forEach((s) => s.xs.forEach((t) => ck(!/NaN|undefined|Infinity|-\d+코|null/.test(t), `${x.n}: ${t}`)));
    const all = JSON.stringify(r.steps);
    return { ...r, need: [["실", `${yarnName(c ? a * 1.25 : a)} 약 ${meters(r.area, S, R, c)}m (어림값, 10% 넉넉히)`], ["바늘", c ? `모사용 코바늘 ${hook(a)} 안팎` : `대바늘 ${needle(a)} 안팎, 고무단은 한 치수 가늘게`], ["그 밖에", (c ? "돗바늘 · 가위 · 마커" : "마커 · 돗바늘 · 쉼코용 실") + (/단추를/.test(all) ? " · 단추" : "") + (/꽈배기바늘/.test(all) ? " · 꽈배기바늘" : "") + (/무늬색/.test(all) ? " · 무늬색 실 조금" : "")]], gauge: `10cm에 ${a}코 · ${b}단` };
  }
  JJ.knitAiWear = { list: () => list, build, near, spread };
})(typeof window === "undefined" ? globalThis : window);
