/**
 * CREW MARBLE — 캐릭터 · 인기 여행지 · 마카오의 화면 조각. 규칙과 숫자는 characters.js · hot.js · engine.js · economy.js 에서만 읽음
 * app.js 가 부르고 모양은 css/crew.css. 캐릭터 그림(assets.js 의 portrait · full)이 없으면 색 바탕 + 도구 아이콘으로 임시 표시
 */
(function (root) {
  const CM = root.CM, G = CM.engine, E = CM.economy, P = CM.places, A = CM.assets, CH = CM.characters, M = CM.money, esc = CM.cards.esc, IDS = Object.keys(CH.CHARS);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 능력 아이콘(24x24): 안전모 · 서류가방 · 카메라 · 나침반
  const ICON = {
    architect: '<path d="M3.5 17.5h17M5 17.5v-2.2a7 7 0 0 1 14 0v2.2M10 8.8V5.5h4v3.3"/>', investor: '<rect x="3.5" y="8" width="17" height="11" rx="2"/><path d="M9 8V5.5h6V8M3.5 13h17M12 12v2.4"/>',
    traveler: '<path d="M4 8h3.6L9 5.8h6L16.4 8H20v10.5H4z"/><circle cx="12" cy="13" r="3.2"/>', strategist: '<circle cx="12" cy="12" r="8.5"/><path d="M15.6 8.4l-2.2 5-5 2.2 2.2-5z"/>',
  };
  const icon = (id) => `<svg class="ci" viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg>`, FLAME = '<svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 2c.6 3.6-1 5.2-2.7 7.2C8 11.400 6 13 6 16a6 6 0 0 0 12 0c0-2.600-1.200-4.400-2.400-5.900-.3 1.300-1 2.200-2 2.600.8-3.700.6-7.300-1-10.700z" fill="#ff7a1f"/><path d="M12 21a3.300 3.300 0 0 1-3.300-3.300c0-2 1.700-3 2.600-5 .4 1.500 4 2.800 4 5.200A3.200 3.200 0 0 1 12 21z" fill="#ffe066"/></svg>';
  const art = (id, full) => { const src = (full && A.full(id)) || A.portrait(id); return `<span class="ca${src ? " is-pic" : ""}" style="--k:${CH.CHARS[id].color}">${src ? `<img src="${src}" alt="">` : icon(id)}</span>`; };

  /* ---------- 고르기 ---------- */
  // o: { who, color, sel, by: [[캐릭터, 색, 이름]] 이미 고른 사람 } — 같은 캐릭터를 함께 골라도 됨
  // 고른 캐릭터의 설명과 레벨별 숫자(고르기 · 설명 창이 같이 씀)
  const steps = (id, lv) => `<ol class="lv">${CH.CHARS[id].grow.map((v, i) => `<li class="${i + 1 === lv ? "is-on" : ""}"><small>Lv.${i + 1}</small><b>${CH.show(id, i + 1)}</b></li>`).join("")}</ol>`;
  const detail = (id) => (id ? `<p style="--k:${CH.CHARS[id].color}">${CH.CHARS[id].text}<small>한 바퀴 돌 때마다 레벨이 올라요</small></p><div style="--k:${CH.CHARS[id].color}">${steps(id)}</div>` : "<p>캐릭터를 누르면 능력을 볼 수 있어요.</p>");
  const pickHtml = (o) => `<section class="st cp" style="--c:${o.color}"><h2><i></i>${esc(o.who)}의 캐릭터</h2><div class="cp__g">${IDS.map((id) => { const c = CH.CHARS[id], by = o.by.filter((x) => x[0] === id); return `<button class="cc" data-char="${id}" aria-pressed="${o.sel === id}" style="--k:${c.color}">${art(id)}<span class="cc__b"><b>${c.name}</b><span>${c.ability}</span></span>${by.length ? `<span class="cc__w">${by.map((x) => `<i style="background:${x[1]}">${esc(x[2])}</i>`).join("")}</span>` : ""}</button>`; }).join("")}</div><div class="cp__d" aria-live="polite">${detail(o.sel)}</div><div class="two"><button class="bt" data-cp="back">뒤로</button><button class="bt bt--go" data-cp="ok" ${o.sel ? "" : "disabled"}>${o.sel ? CH.CHARS[o.sel].name + "로 결정" : "캐릭터를 골라 주세요"}</button></div></section>`;
  // 고를 때는 다시 그리지 않고 표시만 바꿈(새로 그리면 창 여는 효과가 되풀이됨)
  function picker(show, o, done, back) {
    const draw = () => { show(pickHtml(o)); const h = document.querySelector(".cp"); h.querySelectorAll("[data-char]").forEach((b) => { b.onclick = () => { o.sel = b.dataset.char; h.querySelectorAll("[data-char]").forEach((x) => x.setAttribute("aria-pressed", x === b)); h.querySelector(".cp__d").innerHTML = detail(o.sel); const k = h.querySelector('[data-cp="ok"]'); k.disabled = false; k.textContent = CH.CHARS[o.sel].name + "로 결정"; }; }); h.querySelector('[data-cp="back"]').onclick = back; h.querySelector('[data-cp="ok"]').onclick = () => done(o.sel); };
    draw();
  }
  const tag = (id) => (id ? `<span class="ct" style="--k:${CH.CHARS[id].color}">${icon(id)}${CH.CHARS[id].name}</span>` : `<span class="ct is-none">캐릭터 고르기</span>`);

  /* ---------- 사람 판 ---------- */
  function plate(s, k) {
    const p = s.players[k]; if (!p.char || !p.alive) return ""; const c = CH.CHARS[p.char], lv = G.levelOf(s, k);
    return `<button class="cb" data-crew="${k}" style="--k:${c.color}" aria-label="${c.name} 레벨 ${lv}, ${c.ability} ${CH.show(p.char, lv)}">${icon(p.char)}<b>Lv.${lv}</b><span>${CH.show(p.char, lv)}</span></button>`;
  }
  const monos = (s, k) => [...new Set(G.tilesOf(s, k).filter((i) => G.monopoly(s, i)).map((i) => G.place(i).group))].map((g) => `<i class="mg" style="--g:${P.GROUPS[g].color}">★ ${esc(P.GROUPS[g].name[0])}<span>${esc(P.GROUPS[g].name.slice(1))}</span></i>`);
  function info(s, k) {
    const p = s.players[k], c = CH.CHARS[p.char], lv = G.levelOf(s, k);
    return `<article class="cs cx" style="--k:${c.color}">${art(p.char, true)}<div><small>${esc(p.name)}의 캐릭터</small><h2>${c.name} <b>Lv.${lv}</b></h2><p class="cx__v">${c.ability} <b>${CH.show(p.char, lv)}</b></p><p>${WHERE[c.kind]}${c.kind === "control" ? ` 지금 확률은 ${pct(G.control(s, k))}예요.` : ""}</p>${steps(p.char, lv)}<button class="bt" data-x>닫기</button></div></article>`;
  }
  const pct = (v) => Math.round(v * 100) + "%";
  const WHERE = { build: "건물을 지을 때 건설비를 깎아 줘요. 땅값과 인수 비용은 그대로예요.", salary: "출발점을 지날 때 받는 월급에 더해져요.", sight: "자연 · 프리미엄 관광지를 살 때 깎아 줘요. 일반 도시와 항공권은 그대로예요.", control: "주사위 목표 숫자를 맞힐 확률이 올라가요. 리조트 탈출 주사위에는 쓰이지 않아요." };

  /* ---------- 할인 · 통행료 안내(소유권 카드) ---------- */
  const price = (x) => (x.off ? `<s>${M(x.base)}</s> ${M(x.cost)}` : M(x.cost));
  function offNote(s, seat, q) { const r = q && q.lv && q.lv.find((x) => x.off), p = s.players[seat]; if (!r || !p || !p.char) return ""; const c = CH.CHARS[p.char]; return `<p class="off" style="--k:${c.color}">${icon(p.char)}${c.name} ${c.ability} ${CH.show(p.char, G.levelOf(s, seat))}${c.kind === "build" ? " · 땅값은 그대로" : ` · ${M(r.off)} 절약`}</p>`; }
  const FXN = { mono: "컬러 독점", hot: "HOT CITY", x2: "관광객", olympics: "올림픽" };
  // 통행료가 달라지는 까닭을 같은 모양의 칸으로: 까닭 · 값 · 남은 기간, 맨 끝은 모두 합친 배율(단계 표의 통행료에도 이미 들어 있음)
  function tolls(s, i) {
    const a = G.effects(s, i), cuts = G.cutsOn(s, i); if (!a.length && !cuts.length) return "";
    const cell = (k, name, v, left) => `<span class="fx-${k}"><small>${name}</small><b>${v}</b>${left ? `<i>${left}</i>` : ""}</span>`;
    const all = Math.min(E.tollCap, 1 + a.reduce((v, x) => v + x.rate - 1, 0)) * cuts.reduce((v, c) => v * (1 - c.off), 1);
    return `<div class="fx">${a.map((x) => cell(x.k, FXN[x.k], `+${x.rate - 1}배`, x.left > 0 && x.left < 1e6 ? `${x.left}라운드` : "")).join("")}${cuts.map((c) => { const d = CM.chance.get(c.id); return cell("cut", d.title, `−${c.off * 100}%`, c.once ? "한 번" : `${Math.min(d.fx.rounds, c.until - s.round)}라운드`); }).join("")}${cell("all", "통행료", all ? `×${+all.toFixed(2)}` : "무료")}</div>`;
  }
  const why = (s, i) => G.effects(s, i).map((x) => FXN[x.k]).join(" + ");

  /* ---------- 연출 ---------- */
  const root2 = document.body; let up = null;
  // 레벨업: 진행을 막지 않고 위에 떠 있다 사라짐. 같은 때 풀린 건물은 아래 한 줄로(also)
  function level(p, e, ms) {
    if (up) up.remove(); const c = CH.CHARS[p.char], el = (up = document.createElement("div")); el.className = "lu"; el.style.setProperty("--k", c.color); el.style.setProperty("--ms", ms + "ms");
    el.innerHTML = `${art(p.char)}<div><small>${esc(p.name)} · ${c.name}</small><strong>LEVEL UP <em>Lv.${e.lv}</em></strong><span>${c.ability} <s>${CH.show(p.char, e.lv - 1)}</s> <em>${CH.show(p.char, e.lv)}</em></span></div>`;
    root2.append(el); setTimeout(() => { el.classList.add("is-out"); setTimeout(() => { el.remove(); if (up === el) up = null; }, 300); }, ms); return el;
  }
  const also = (t) => { if (!up || !up.isConnected || up.classList.contains("is-out")) return false; const x = document.createElement("span"); x.className = "lu__a"; x.textContent = t; up.lastElementChild.append(x); return true; };
  function hot(names, first, ms) { const el = document.createElement("div"); el.className = "hc"; el.style.setProperty("--ms", ms + "ms"); el.innerHTML = `<small>${first ? "지금 가장 인기 있는 여행지" : "여행 트렌드가 바뀌었어요"}</small><strong>${FLAME}HOT CITY${FLAME}</strong><div>${names.map((n, i) => `<b style="--i:${i}">${esc(n)}</b>`).join("")}</div><span>통행료 +${E.hot.rate - 1}배 · ${E.hot.every}라운드 동안</span>`; root2.append(el); setTimeout(() => { el.classList.add("is-out"); setTimeout(() => el.remove(), 300); }, ms); }

  /* ---------- 마카오: 야경 속 두 등불 가운데 불이 켜질 쪽을 맞힘 ---------- */
  const seeded = (i) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
  const city = () => { let h = "", w = ""; for (let i = 0; i < 26; i++) { const x = i * 16 - 6, t = 26 + seeded(i) * 58 + (i === 12 ? 44 : 0), c = i % 3 ? "#3b3485" : "#5b4488"; h += `<path d="M${x} 150V${150 - t}h14V150z" fill="${c}"/>`; if (i === 12) h += `<path d="M${x - 5} ${152 - t}q12-10 24 0l-5 7h-14z" fill="#e8b93c"/><path d="M${x + 7} ${148 - t}v-16" stroke="#ffd766" stroke-width="2"/>`; for (let j = 0; j < 7; j++) if (seeded(i * 9 + j) > .45) w += `<rect x="${x + 3 + (j % 2) * 5}" y="${156 - t + Math.floor(j / 2) * 9}" width="3" height="4" rx=".6"/>`; } return `<svg class="mc__c" viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${h}<g fill="#ffd766">${w}</g><path d="M0 150h400v20H0z" fill="#17143c"/><g stroke="#ffcf5a" stroke-opacity=".5" stroke-width="1.4">${Array.from({ length: 30 }, (_, i) => `<path d="M${seeded(i + 60) * 400} ${153 + seeded(i + 90) * 14}h${6 + seeded(i) * 16}"/>`).join("")}</g></svg>`; };
  const LAMP = '<svg viewBox="0 0 60 84" aria-hidden="true"><path d="M30 0v10" stroke="#c99b3b" stroke-width="3"/><path class="glow" d="M10 18h40q8 22 0 44H10q-8-22 0-44z"/><path d="M20 18q-5 22 0 44M30 18v44M40 18q5 22 0 44" stroke="#0003" stroke-width="1.500" fill="none"/><path d="M14 10h32v9H14zM14 61h32v8H14z" fill="#d9a531"/><path d="M30 69v13M24 69v9M36 69v9" stroke="#d9a531" stroke-width="2.200"/></svg>';
  function macau(s, q, mode) { // mode: ask 고르기 | show 연출
    const mult = E.macau.mult, on = mode === "ask";
    const head = !on ? "어느 쪽에 불이 켜질까요?" : q.step ? "맞혔어요! 더 도전할까요?" : "불이 켜질 등불을 맞혀요", sub = `${on && q.step ? "또 맞히면" : "맞히면"} <b>${M(q.bet * mult[q.step])}</b>, 틀리면 ${q.step ? "0원" : `건 돈 ${M(q.bet)}을 잃어요`}`;
    return `<article class="cs mc${on ? "" : " is-show"}"><div class="mc__s">${city()}<h2>MACAU</h2><ol class="mc__l">${mult.map((m, i) => `<li class="${i < q.step ? "is-done" : i === q.step ? "is-now" : ""}"><small>${m}배</small><b>${M(q.bet * m)}</b></li>`).join("")}</ol></div><div class="mc__r"><p class="mc__m"><strong>${head}</strong><span>${sub}</span></p><div class="mc__g">${[0, 1].map((k) => `<button class="lp" ${on ? `data-lamp="${k}"` : "disabled"} aria-label="${k ? "오른쪽" : "왼쪽"} 등불">${LAMP}<span>${k ? "오른쪽" : "왼쪽"}</span></button>`).join("")}</div><button class="bt${on && q.step ? " bt--go" : ""}" ${on ? 'data-m="pass"' : "disabled"}>${on && q.step ? `${M(q.win)} 받고 멈추기` : "야경만 보고 지나가기"}</button></div></article>`;
  }
  async function macauShow(layer, e, sleep, snd) { // 두 등불이 번갈아 깜빡이다 한쪽에 켜짐
    const b = [...layer.querySelectorAll(".lp")]; b[e.pick].classList.add("is-pick"); for (let n = 0; n < (still ? 1 : 7); n++) { b.forEach((x, k) => x.classList.toggle("is-lit", k === n % 2)); snd("tick", .35, 1 + n * .05); await sleep(95 + n * 18); }
    b.forEach((x, k) => x.classList.toggle("is-lit", k === e.lit)); const m = layer.querySelector(".mc__m"); layer.querySelector(".mc").classList.add(e.ok ? "is-ok" : "is-no"); m.innerHTML = e.ok ? `<strong>맞혔어요!</strong><span><b>${M(e.win)}</b>이 됐어요</span>` : `<strong>아쉬워요</strong><span>건 돈 <b>${M(e.lost)}</b>을 잃었어요</span>`; snd(e.ok ? "good" : "bad", .55); await sleep(e.ok ? 850 : 1200);
  }
  CM.crewUI = { picker, tag, plate, monos, info, price, offNote, tolls, why, level, also, hot, macau, macauShow, icon, pct };
})(globalThis);
