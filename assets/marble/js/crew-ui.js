/**
 * CREW MARBLE — 캐릭터 · 인기 여행지의 화면 조각. 규칙과 숫자는 characters.js · hot.js · engine.js · economy.js 에서만 읽음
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
  // 악수 · 저울 · 주사위 두 개 · 수정 구슬
  Object.assign(ICON, {
    negotiator: '<path d="M2.5 8.5l4-2 5 1.6L16 6.5l5.5 2v7h-2.6l-5 4.2-7-4.7H2.5z"/><path d="M11.5 8.1l-2.7 3.3c1.2 1.5 3 1.2 4.2-.2l5.2 4.3"/>',
    lawyer: '<path d="M12 4v15.5M7.5 19.5h9M5 7.2h14M5 7.2l-2.7 6.3h5.4zM19 7.2l-2.7 6.3h5.4z"/><path d="M2.3 13.5a2.7 2.2 0 0 0 5.4 0M16.3 13.5a2.7 2.2 0 0 0 5.4 0"/>',
    gambler: '<rect x="3" y="10" width="11" height="11" rx="2.5"/><path d="M9.8 6.7l4.5-3.3a2 2 0 0 1 2.8.4l4 5.4a2 2 0 0 1-.4 2.8l-3.3 2.4"/><g fill="currentColor" stroke="none"><circle cx="6.4" cy="13.4" r="1.2"/><circle cx="10.6" cy="17.6" r="1.2"/><circle cx="15.6" cy="8.6" r="1.2"/></g>',
    fortuneteller: '<circle cx="12" cy="10.5" r="6.8"/><path d="M6.8 19.8h10.4M8 17l-1.2 2.8M16 17l1.2 2.8M9.2 8.6a3.6 3.6 0 0 1 2.8-1.9"/>',
  });
  ICON.any = '<circle cx="12" cy="8.6" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>'; // 아이콘을 아직 안 그린 캐릭터
  // 용원의 동아리: 로봇 · 새싹 화살표 · 줄넘기 · 더하기 나누기 · 손 든 회장 · 확성기 · 집게 · 마술 모자
  const CLUB = {
    architect: '<rect x="5" y="8.500" width="14" height="10.500" rx="3"/><path d="M12 8.500V5M9.500 15.800h5M2.800 12v4M21.200 12v4"/><g fill="currentColor" stroke="none"><circle cx="12" cy="4" r="1.500"/><circle cx="9.200" cy="12.500" r="1.300"/><circle cx="14.800" cy="12.500" r="1.300"/></g>',
    investor: '<path d="M12 20.500v-8M12 14c0-4 2.500-6.500 7.500-6.500C19.500 12 17 14 12 14zM12 12C12 8.500 9.800 6 4.500 6c0 4.500 2.500 6 7.500 6z"/>',
    traveler: '<circle cx="12" cy="6.500" r="2.200"/><path d="M12 9v5.500M12 14.500l-2.200 4M12 14.500l2.200 4M7.500 12.500l4.500-2 4.500 2M7.500 12.500C1 3 9 2 12 2s11 1 4.500 10.500"/>',
    strategist: '<path d="M4 7.500h6M7 4.500v6M14 7.500h6M5 14.500l4.500 4.500M9.500 14.500L5 19M14 17h6"/><g fill="currentColor" stroke="none"><circle cx="17" cy="14.200" r="1.200"/><circle cx="17" cy="19.800" r="1.200"/></g>',
    negotiator: '<path d="M4 20v-9.500h16V20M4 14.500h16M12 10.500V7.500"/><circle cx="12" cy="5" r="2.500"/>',
    lawyer: '<path d="M4 10v4h3.500L16 18.500v-13L7.500 10z"/><path d="M19 9a4.500 4.500 0 0 1 0 6M8.500 14.500l1.300 4.500h2.500"/>',
    gambler: '<path d="M12 2.500v5M8 8h8l3.500 5.500L16 19M8 8l-3.500 5.500L8 19"/><circle cx="12" cy="16" r="2.800"/>',
    fortuneteller: '<path d="M7.500 10v9.500h9V10M3.500 10h17"/><path d="M12 7.500V3M9 6.500L7.500 4M15 6.500L16.500 4"/>',
  };
  const icon = (id) => `<svg class="ci" viewBox="0 0 24 24" aria-hidden="true">${(CH.club() && CLUB[id]) || ICON[id] || ICON.any}</svg>`;
  const art = (id, full) => { const src = (full && A.full(id)) || A.portrait(id); return `<span class="ca${src ? " is-pic" : ""}" style="--k:${CH.of(id).color}">${src ? `<img src="${src}" alt="">` : icon(id)}</span>`; };

  /* ---------- 고르기 ---------- */
  // o: { who, color, sel, by: [[캐릭터, 색, 이름]] 이미 고른 사람 } — 같은 캐릭터를 함께 골라도 됨
  // 고른 캐릭터의 설명과 레벨별 숫자(고르기 · 설명 창이 같이 씀)
  const best = (id, lv) => { const t = CH.of(id).top; return t ? `<p class="lvx${lv === CH.MAX ? " is-on" : ""}"><b>만렙 · ${t.name}</b> ${CM.maps.cash(t.text)}</p>` : ""; }; // 만렙(Lv.4)에 얻는 능력
  const steps = (id, lv) => `<ol class="lv">${CH.of(id).grow.map((v, i) => `<li class="${i + 1 === lv ? "is-on" : ""}"><small>Lv.${i + 1}</small><b>${CH.show(id, i + 1)}</b></li>`).join("")}</ol>`;
  // 고르기 화면: 왼쪽은 고른 캐릭터를 크게, 오른쪽은 세 칸씩 모든 캐릭터 + 맨 끝 「랜덤」(여덟 명까지 휴대폰 한 화면, 사용자 2026-12-28 「직업 종류 더 다양하게 하고. 랜덤도 넣어줘」). 랜덤은 여기서 뽑지 않고 「랜덤」으로만 넘김 — 누가 됐는지는 게임이 시작된 뒤 lucky 에서 처음 보임(사용자 2026-12-31)
  const ANY = "random", die = '<img src="ui/random.webp?v=1" alt="">';
  const okText = (id) => (id === ANY ? "랜덤으로 결정" : id ? CH.of(id).name + "로 결정" : "캐릭터를 골라 주세요");
  const hero = (id) => { if (id === ANY || !id) return `<div class="cp__i"><span class="ca is-any is-pic">${die}</span></div><div class="cp__t"><h3>${id ? "랜덤" : "누구로 떠날까요?"}</h3><p>${id ? "게임이 시작되면 알려 드려요." : "캐릭터를 누르면 능력을 볼 수 있어요."}</p></div>`; const c = CH.of(id); return `<div class="cp__i">${art(id, true)}</div><div class="cp__t"><h3>${c.name}<small>${c.ability}</small></h3><p>${c.text}</p>${steps(id)}${best(id)}</div>`; };
  const pickHtml = (o) => `<section class="st cp" style="--c:${o.color}"><h2><i></i>${esc(o.who)}의 캐릭터</h2><div class="cp__m"><div class="cp__d" aria-live="polite" style="--k:${o.sel && o.sel !== ANY ? CH.of(o.sel).color : "#28528f"}">${hero(o.sel)}</div><div class="cp__g" data-n="${IDS.length + 1}">${IDS.map((id) => { const c = CH.of(id), by = o.by.filter((x) => x[0] === id); return `<button class="cc" data-char="${id}" aria-pressed="${o.sel === id}" aria-label="${c.name}, ${c.ability}" style="--k:${c.color}">${art(id)}<b>${c.name}</b>${by.length ? `<span class="cc__w">${by.map((x) => `<i style="background:${x[1]}">${esc(x[2])}</i>`).join("")}</span>` : ""}</button>`; }).join("")}<button class="cc cc--any" data-char="${ANY}" aria-pressed="${o.sel === ANY}"><span class="ca is-any is-pic">${die}</span><b>랜덤</b></button></div></div><div class="two"><button class="bt" data-cp="back">뒤로</button><button class="bt bt--go" data-cp="ok" ${o.sel ? "" : "disabled"}>${okText(o.sel)}</button></div></section>`;
  // 고를 때는 다시 그리지 않고 표시만 바꿈(새로 그리면 창 여는 효과가 되풀이됨)
  function picker(show, o, done, back) {
    show(pickHtml(o)); const h = document.querySelector(".cp"), d = h.querySelector(".cp__d"), k = h.querySelector('[data-cp="ok"]'), all = h.querySelectorAll("[data-char]");
    all.forEach((b) => { b.onclick = () => { o.sel = b.dataset.char; all.forEach((x) => x.setAttribute("aria-pressed", x === b)); d.style.setProperty("--k", o.sel === ANY ? "#28528f" : CH.of(o.sel).color); d.innerHTML = hero(o.sel); k.disabled = false; k.textContent = okText(o.sel); }; });
    h.querySelector('[data-cp="back"]').onclick = back; k.onclick = () => done(o.sel);
  }
  // 출발할 때 「랜덤으로 뽑힌 직업」 한 장면. who = [{ id, name, color }], 누르면 넘어감
  async function lucky(who, ms) {
    const el = document.createElement("div"); el.className = "lk"; el.setAttribute("role", "status"); el.innerHTML = `<h2>랜덤으로 뽑힌 ${CH.club() ? "동아리" : "직업"}</h2><div class="lk__r" data-n="${who.length}">${who.map((p, i) => { const c = CH.of(p.id); return `<article style="--k:${c.color};--c:${p.color};--i:${i}">${art(p.id, true)}<div><small><i></i>${esc(p.name)}</small><h3>${c.name}</h3><p><b>${c.ability} ${CH.show(p.id, 1)}</b></p>${who.length < 3 ? `<p>${c.text}</p>` : ""}</div></article>`; }).join("")}</div>`;
    await Promise.race([Promise.all([...el.querySelectorAll("img")].map((im) => im.decode().catch(() => {}))), new Promise((f) => setTimeout(f, 800))]);
    document.body.append(el); await Promise.race([new Promise((f) => setTimeout(f, ms)), new Promise((f) => el.addEventListener("click", f))]); el.classList.add("is-out"); setTimeout(() => el.remove(), 260);
  }
  const tag = (id) => (id ? `<span class="ct" style="--k:${CH.of(id).color}">${icon(id)}${CH.of(id).name}</span>` : `<span class="ct is-none">캐릭터 고르기</span>`);

  /* ---------- 부동산 창 머리의 캐릭터 단추 · 설명 창 ---------- */
  function plate(s, k) {
    const p = s.players[k]; if (!p.char || !p.alive) return ""; const c = CH.of(p.char), lv = G.levelOf(s, k);
    return `<button class="cb" data-crew="${k}" style="--k:${c.color}" aria-label="${c.name} 레벨 ${lv}, ${c.ability} ${CH.show(p.char, lv)}">${icon(p.char)}<b>${c.name} Lv.${lv}</b><span>${c.ability} ${CH.show(p.char, lv)}</span></button>`;
  }
  function info(s, k) {
    const p = s.players[k], c = CH.of(p.char), lv = G.levelOf(s, k);
    return `<article class="cs cx" style="--k:${c.color}">${art(p.char, true)}<div><small>${esc(p.name)}의 캐릭터</small><h2>${c.name} <b>Lv.${lv}</b></h2><p class="cx__v">${c.ability} <b>${CH.show(p.char, lv)}</b></p><p>${CH.club() ? c.text : (CM.maps.now === "space" && SPACE[c.kind]) || WHERE[c.kind]}${c.kind === "control" ? ` 지금 확률은 ${pct(G.control(s, k))}예요.` : ""}</p>${steps(p.char, lv)}${best(p.char, lv)}<button class="bt" data-x>닫기</button></div></article>`;
  }
  const pct = (v) => Math.round(v * 100) + "%";
  const SPACE = { salary: "태양을 지날 때 받는 월급에 더해져요.", more: "차례가 끝날 때 이 확률로 주사위를 한 번 더 굴려요. 한 차례에 한 번까지예요.", control: "주사위를 던질 때 노린 숫자가 더 잘 나와요.", deal: "남의 땅을 인수할 때 깎아 줘요. 통행료와 건설비는 그대로예요.", luck: "같은 칸에서 상대를 따라잡을 확률에 더해져요.", omen: "안개를 걷을 때 힘이 센 사실이 나올 확률이에요." }; // 우주맵에 없는 것(리조트 · 마카오 · 찬스카드)을 뺀 말
  const WHERE = { build: "건물을 지을 때 건설비를 깎아 줘요. 땅값과 인수 비용은 그대로예요.", salary: "출발점을 지날 때 받는 월급에 더해져요.", more: "차례가 끝날 때 이 확률로 주사위를 한 번 더 굴려요. 한 차례에 한 번까지이고, 리조트에 들어갔거나 비행기를 기다릴 때는 없어요.", control: "주사위를 던질 때 노린 숫자가 더 잘 나와요. 리조트 탈출 주사위에는 쓰이지 않아요.",
    deal: "남의 도시를 인수할 때 깎아 줘요. 통행료와 건설비는 그대로예요.", fee: "내가 내는 통행료만 줄어요. 내 땅이 받는 통행료는 그대로예요.", luck: "마카오에서 맞힐 확률과 상대 말을 따라잡을 확률에 더해져요.", omen: "찬스 칸에서 이 확률로 카드 두 장을 보고 하나를 골라요." };

  /* ---------- 통행료 안내(소유권 카드) ---------- */
  const FXN = { mono: "컬러 독점", x2: "주인 방문", olympics: "올림픽", tide: "물때", ad: "방송부 홍보", storm: "거센 폭풍", heat: "뜨거운 열" };
  const fxn = (x) => (x.k === "x2" && x.left > 0 ? CM.stall.name("horn") : x.k === "hot" ? CM.maps.info(CM.maps.now).hot : FXN[x.k]); // 끝나는 때가 있는 2배는 용원의 확성기
  // 통행료가 달라지는 까닭을 같은 모양의 칸으로: 까닭 · 값 · 남은 기간, 맨 끝은 모두 합친 배율(단계 표의 통행료에도 이미 들어 있음)
  function tolls(s, i) {
    const a = G.effects(s, i), cuts = G.cutsOn(s, i), o = s.own[i], up = o && P.get(G.idOf(i)).type === "city" ? G.lift(s, i, o.o, o.lv) : 0; const dig = (s.digs || []).find((x) => x.t === i && o && x.o === o.o && x.lv === o.lv); const surge = o ? G.surge(s) : 1; if (!a.length && !cuts.length && !up && !dig && surge === 1) return "";
    const cell = (k, name, v, left) => `<span class="fx-${k}"><small>${name}</small><b>${v}</b>${left ? `<i>${left}</i>` : ""}</span>`;
    const all = Math.min(E.tollCap, 1 + a.reduce((v, x) => v + x.rate - 1, 0)) * (1 + up) * cuts.reduce((v, c) => v * (1 - c.off), 1) * surge;
    return `<div class="fx">${a.map((x) => cell(x.k, fxn(x), `+${x.rate - 1}배`, x.left > 0 && x.left < 1e6 ? `${x.left}라운드` : "")).join("")}${up ? cell("up", "도서관 책", `+${pct(up)}`) : ""}${surge > 1 ? cell("surge", "후반 이용료", `×${surge}`) : ""}${cuts.map((c) => { const d = CM.chance.get(c.id) || { title: CM.stall.name(c.id), fx: { rounds: E.items.rounds } }; return cell("cut", d.title, c.off < 0 ? `×${1 - c.off}` : `−${c.off * 100}%`, c.once ? "한 번" : `${Math.min(d.fx.rounds, c.until - s.round)}라운드`); }).join("")}${dig ? cell("dig", "로봇 공사", E.step("levels")[dig.to], `${dig.until - s.round}라운드 뒤`) : ""}${cell("all", "통행료", all ? `×${+all.toFixed(2)}` : "무료")}</div>`;
  }
  const why = (s, i) => G.effects(s, i).map(fxn).concat(G.surge(s) > 1 && P.get(G.idOf(i)).type === "city" ? [`후반 ${G.surge(s)}배`] : []).join(" + ");

  /* ---------- 연출 ---------- */
  const root2 = document.body;
  CM.crewUI = { picker, lucky, tag, plate, info, tolls, why, icon, pct };
})(globalThis);
