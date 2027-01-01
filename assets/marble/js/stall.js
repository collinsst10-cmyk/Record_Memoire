/**
 * CREW MARBLE — 용원 맵의 새 칸 창: 용원어시장(통발 · 갈매기) · 인형뽑기(움직이는 집게) · 캡슐뽑기(캡슐 셋)와 아이템 가방. 규칙은 yongwon.js, 숫자는 economy.js, 모양은 css/stall.css
 *   벼룩시장과 통발 자리는 판 위에서 고르므로 app.js 의 aim · place 를 같이 씀. 창은 모두 html 만 돌려주고 누르는 것은 app.js 가 받음(data-fish · data-gull · data-cap · data-use · data-item)
 */
(function (root) {
  const CM = root.CM, A = CM.assets, G = CM.engine, E = CM.economy, P = CM.places, M = (n) => CM.money(n), esc = CM.cards.esc, I = E.items, F = E.fish;
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ITEMS = {
    // 황금 캡슐(사용자 2027-01-01 「주인공 네 명이랑 나머지 네 명 다 바꿔줘」)
    balloon: ["반값에 인수", "상대 가게 하나를 골라 바로 반값에 인수해요. 랜드마크는 안 돼요", "#2f7fe0", svg('<path d="M3 9c3-4 6-4 9 0s6 4 9 0M3 15c3-4 6-4 9 0s6 4 9 0"/>')],
    lock: ["내 가게 모두 지키기", `내 가게 모두를 ${I.rounds}라운드 동안 인수와 빌런 공격에서 지켜요`, "#e0609a", svg('<path d="M12 3l7.500 3v5.500c0 4.500-3 7.500-7.500 9.500-4.500-2-7.500-5-7.500-9.500V6z"/>')],
    scooter: ["원하는 칸으로 이동", "주사위 대신 판 위의 원하는 칸 어디든 바로 가요", "#e0a90f", svg('<path d="M13 2.500L5.500 13.500H11L10 21.500 18.500 10H13z"/>')],
    ttakji: ["캡슐 뺏고 밀어내기", `상대 한 명의 캡슐 하나를 빼앗고 ${I.push}칸 뒤로 밀어내요`, "#56789a", svg('<path d="M7 4l2.500 16M12 3.500l2 17M17 4l1.500 16"/>')],
    // 주인공 편
    top: ["한 번 더 굴리기", "이번 차례에 주사위를 한 번 더 굴려요", "#3fa873", svg('<path d="M4 9h10a3 3 0 1 0-3-3M4 13h14a3 3 0 1 1-3 3M4 17h7"/>')],
    yoyo: ["아무 칸으로 가기", "주사위 대신 판 위의 아무 칸으로나 가요. 어디일지는 몰라요", "#7fa9b0", svg('<path d="M4 9h12M8 13h12M5 17h11M9 5h9"/>')],
    home: ["용원초로 가기", "용원초등학교로 바로 가서 용돈을 받아요", "#3b7fae", svg('<path d="M4 11.500L12 4.500l8 7M6 10v9.500h12V10M10 19.500v-5h4v5"/>')],
    horn: ["통행료 2배", `내 가게 하나의 통행료를 ${I.rounds}라운드 동안 ${E.x2.rate}배로 올려요`, "#e0563f", svg('<path d="M4 10v4h3l9 4.500v-13L7 10z"/><path d="M19 9.500v5M8 14.500l1.2 5h2.6"/>')],
    block: ["공짜 건물", "내 가게 하나를 공짜로 한 단계 올려요. 랜드마크도 돼요", "#8c7355", svg('<path d="M3.500 19.500L9 8l4 6 2.500-4 5 9.500z"/>')],
    slip: ["통행료 피해 가기", "통행료를 낼 칸에 멈추면 앞이나 뒤 한 칸으로 빠져나가요", "#5b7f95", svg('<path d="M5 5c9-2 10 5 4 6.500S6 19 13 19s7-3 5-5"/>')],
    get dash() { return ["불꽃 돌파", `이번에 지나친 상대 가게마다 통행료 절반을 받고, 멈춘 곳은 공짜예요. 최대 ${M(I.dash.max)}`, "#e8622a", svg('<path d="M12 3c1 4 5.500 6 5.500 11a5.500 5.500 0 0 1-11 0c0-2.500 1.500-4 2.500-5 .5 2 1.500 2.500 2 2.500 0-3-1-5 1-8.500z"/>')]; }, // 금액은 맵을 고른 뒤의 돈 단위로
    toxin: ["상대 통행료 2배", `상대 한 명이 다음에 내는 통행료가 ${I.toxin}배가 돼요`, "#8e6fd0", svg('<path d="M12 3.500c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11zM9.500 15h5"/>')],
    twice: ["주사위 골라 가기", "주사위를 두 번 굴려 보고 마음에 드는 쪽으로 가요", "#e07aa0", svg('<rect x="3.500" y="4" width="9.500" height="9.500" rx="2"/><rect x="11" y="11" width="9.500" height="9.500" rx="2"/><path d="M8.200 8.800h.01M14 14h.01M17.500 17.500h.01"/>')],
    umbrella: ["한 번 막기", "통행료를 한 번 막아요. 빌런의 공격은 저절로 막아요", "#3d7fd6", svg('<path d="M3 12h18M6 8.500h12M6 15.500h12M9.500 5h5M9.500 19h5"/>')],
    mirror: ["빌런 막고 빼앗기", "나를 노린 빌런의 공격을 저절로 막고, 그 빌런 캡슐을 내가 가져요", "#7c6b9e", svg('<path d="M9 7L4.500 11.500 9 16M4.500 11.500H15a4.500 4.500 0 0 1 0 9h-2"/>')],
    hand: ["내 가게로 끌어오기", "상대 한 명을 가장 가까운 내 가게로 끌어와 통행료의 절반을 받아요", "#e0669a", svg('<path d="M12 19.500s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 7.500 2.500c0 5.400-7.500 10-7.500 10z"/>')],
    cure: ["나쁜 효과 없애기", "나에게 걸린 잠, 거미줄, 독 같은 나쁜 효과를 모두 없애요. 잠들거나 얼면 저절로 써서 깨어나요", "#c8385f", svg('<path d="M12 11.5c-2-3-5-2.500-5 0s3 3 5 0zM12 11.500c2-3 5-2.500 5 0s-3 3-5 0zM12 11.500c-3-2-2.500-5.500 0-5.500s3 3.500 0 5.500zM12 11.500V20M12 17c2.500 0 4-1 4.500-2.500"/>')],
    // 빌런(v 로 시작): 상대를 공격
    vbreak: ["가게 박살내기", "상대 가게 하나의 건물을 모두 부수고 땅까지 빼앗아요. 랜드마크는 부수기만 해요", "#c22f6b", svg('<path d="M5 20V8h6l-1.500 4 3 2-1.500 6zM14.500 20l1-5-2.500-2 1.500-5H19v12z"/>')],
    vcool: ["한 줄 얼리기", "판 한 줄에 서 있는 상대를 모두 얼려요. 한 차례 쉬고, 그동안 통행료도 못 받아요", "#3f9fc4", svg('<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>')],
    vswap: ["자리 바꾸기", "상대 한 명과 서 있는 자리를 바꿔요", "#7a5aa6", svg('<path d="M4 9h14l-3.500-3.500M20 15H6l3.500 3.500"/>')],
    vweb: ["주사위 한 개만", "상대 한 명은 다음에 주사위 한 개만큼만 가요", "#8d93a8", svg('<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M12 7.500l4 2.300v4.400l-4 2.300-4-2.300V9.800z"/>')],
    vhalf: ["월급 없애기", "상대 모두가 다음 월급을 못 받고 캡슐도 하나씩 잃어요", "#a81e32", svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M12 7h5M12 11h7.500M12 15h7"/>')],
    vsleep: ["한 차례 쉬기", "상대 한 명은 다음 차례를 쉬어요", "#5d5fa8", svg('<path d="M19.500 14.500A8 8 0 1 1 9.500 4.500a6.500 6.500 0 0 0 10 10zM14 5h4.500L14 10h4.500"/>')],
    get vleech() { return ["차례마다 돈 빼앗기", `상대 한 명의 현금을 ${I.leech.turns}차례 동안 ${I.leech.rate * 100}%씩 빼앗아요. 적어도 ${M(I.leech.min)}씩이에요`, "#4f8f4a", svg('<path d="M18 4C9 4 5 9.500 6.500 16M18 4c-3 2-6 5-6.500 9M6.500 16L4.500 20.500"/>')]; },
    vban: ["건물 못 짓기", `상대 가게 하나에 ${I.rounds}라운드 동안 건물을 못 지어요`, "#d0568e", svg('<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12M9 15.500V9.500h6"/>')],
    get vrain() { return ["분신 넷 보내기", `분신 넷이 아무 상대에게나 흩어져 ${M(I.rain[0])}씩, 모두 ${M(I.rain[0] * I.rain[1])}을 가져와요`, "#b9962a", svg('<path d="M13 2.500L5.500 13.500H11L10 21.500 18.500 10H13z"/>')]; },
    vwipe: ["한 줄 베기", "판 한 줄의 상대 건물을 모두 한 단계씩 부숴요. 랜드마크는 안 돼요", "#8a3fb0", svg('<path d="M6 4c9 1 13 7 12 16-2.500-7-6-11-12-16zM5 11c4 1 6.500 3.500 7.500 8"/>')],
  };
  // 캡슐에서 나오는 캐릭터: [이름, 한마디]. 화면에는 이 이름만 나오고 ITEMS 의 첫 말은 능력을 짧게 적은 것(사용자 「아이템이 뭔데」 → 화면 말은 「캡슐」로 통일). 바꾸려면 여기만 고치면 됨(사용자 2027-01-01 「귀멸의칼날 컨셉으로 하자」 「이름만 쓰면 안되나 … 교육용인데」)
  //   빌려 온 것은 이름뿐 — 원작의 그림 · 로고 · 대사 · 기술 이름 · 무기 모양 · 옷 무늬는 넣지 않고 인물도 그리지 않음. 이름에 새 글자가 들어가면 붓글씨 글꼴을 다시 추림(scripts/marble/brushfont.py)
  const HERO = {
    balloon: ["탄지로", "빈틈을 찾았다!"], lock: ["네즈코", "모두 지켜 줄게!"], scooter: ["젠이츠", "번개처럼 단번에!"], ttakji: ["이노스케", "돌진해서 들이받기!"],
    top: ["사네미", "바람 타고 한 번 더!"], yoyo: ["무이치로", "안개 속으로 훌쩍!"], home: ["우로코다키", "학교로 가자!"], horn: ["텐겐", "화려하게 두 배!"], block: ["교메이", "차곡차곡 쌓기!"], slip: ["오바나이", "스르륵 빠져나가기!"],
    dash: ["렌고쿠", "불꽃처럼 달리기!"], toxin: ["시노부", "따끔하게 콕!"], twice: ["카나오", "두 눈으로 꿰뚫기!"], umbrella: ["기유", "잔잔하게 막기!"], mirror: ["겐야", "그대로 빼앗기!"], hand: ["미츠리", "두근두근 끌어오기!"], cure: ["타마요", "향기로 말끔하게!"],
    vbreak: ["아카자", "산산조각 내기!"], vcool: ["도우마", "한 줄 모두 꽁꽁!"], vswap: ["나키메", "자리 바꾸기!"], vweb: ["루이", "거미줄 치기!"], vhalf: ["무잔", "모두 빼앗는다!"],
    vsleep: ["엔무", "스르르 잠들기!"], vleech: ["규타로", "야금야금 빼앗기!"], vban: ["다키", "꽁꽁 묶기!"], vrain: ["한텐구", "모두 내놔!"], vwipe: ["코쿠시보", "한 줄을 벤다!"],
  };
  const ART = Object.keys(HERO); // 그림(사용자가 고른 견본대로 만든 26장, 2027-01-01): items/{캡슐}.webp, 640 정사각형 · 투명 바탕. 바꾸면 art 의 ?v= 를 올릴 것
  const art = (id) => `items/${id}.webp?v=1`, orb = (id) => `items/orbs/${id}.webp?v=1`, gold = (id) => I.gold.includes(id), dark = (id) => I.dark.includes(id), evil = (id) => id[0] === "v", name = (id) => HERO[id][0], who = (id) => `${evil(id) ? "빌런 " : ""}${name(id)}`, icon = (id) => `<i class="im is-orb"><img src="${orb(id)}" alt=""></i>`;

  /* 누르면 아이폰도 「톡」: 웹에서 진동을 부를 수 없어 단추 위에 투명한 스위치를 덮고 손가락이 스위치를 직접 누르게 함(심야 승강기와 같은 방법, 사용자 아이폰에서 확인).
     hit(단추) = 단추 + 스위치 한 상자. 눌림 모양은 feel.js, 누른 일은 단추의 click 으로 넘김. 상자에서 pointerdown 의 preventDefault 를 부르지 말 것(스위치가 안 눌림) */
  const TAP = !navigator.vibrate && navigator.maxTouchPoints > 0 ? '<input class="tap" type="checkbox" switch tabindex="-1" aria-hidden="true">' : "", hit = (b) => `<span class="kpad">${b}${TAP}</span>`;
  document.addEventListener("click", (e) => { const t = e.target; if (!t.matches || !t.matches("input.tap")) return; e.stopPropagation(); t.previousElementSibling.click(); }, true);

  /* 어시장: 둘 중 하나 */
  const T = (n) => `town/${n}.webp?v=1`, DOLL = ["doll-big", "doll-mid", "doll-small"];
  function market(s) {
    const g = s.gull, mine = (s.traps || []).some((x) => x.o === s.turn), sum = F.gull.reduce((a, b) => a + b, 0);
    return `<article class="cs fs"><span class="clk"></span><header><small>용원어시장</small><h2>무엇을 할까요?</h2></header><div class="fs__c">
      ${hit(`<button class="ps" data-fish="trap"><img src="${T("trap-set")}" alt=""><b>통발 놓기</b><strong>${M(F.trap)}</strong><span>${mine ? "먼저 놓은 통발은 거둬요" : "멈춘 상대가 줘요"}</span></button>`)}
      ${hit(`<button class="ps" data-fish="gull"><i class="gul is-cash"></i><b>갈매기 보내기</b><strong>모두 ${M(sum)}</strong><span>${g ? "지금 있는 갈매기는 떠나요" : `${F.gull.length}번 물어 와요`}</span></button>`)}</div></article>`;
  }
  const person = (s, k, attr, sub) => hit(`<button class="vt__p ps" ${attr}="${k}" style="--c:${A.SEATS[k].color}"><span class="vt__f">${A.face(k, s.players[k].char)}</span><b>${esc(s.players[k].name)}</b><small>${sub}</small></button>`);
  const gullTo = (s, q) => `<article class="cs vt"><span class="clk"></span><header><small>갈매기 보내기</small><h2>누구에게 보낼까요?</h2></header><div class="vt__c">${q.who.map((k) => person(s, k, "data-gull", `현금 ${M(s.players[k].cash)}`)).join("")}</div><button class="bt" data-fish="back">다시 고르기</button></article>`;

  /* 인형뽑기: 집게가 들쭉날쭉한 빠르기로 좌우를 오가고, 누르면 그 자리에서 내려가 집어 올림. 맞는 곳은 아래 막대가 기준 */
  const C = E.claw, zone = (w, k) => `<i class="kw__z kw__z--${k}" style="--w:${w}%"></i>`;
  const claw = (q) => ((f) => `<article class="cs kw"><span class="clk"></span><header><h2>가운데에서 멈춰요!</h2><ul>${C.steps.map(([, v], k) => `<li class="kw__l--${k}"><img src="${T(DOLL[k])}" alt="">${M(v)}</li>`).reverse().join("")}</ul></header>
    <div class="kw__m"><div class="kw__r"><div class="kw__n"><div class="kw__a"><u></u><img class="kw__d" alt="" hidden><img src="${T("claw-open")}" alt=""><img src="${T("claw-shut")}" alt="" hidden></div><div class="kw__f">${C.steps.map(([w], k) => zone(Math.min(100, w * f), k)).reverse().join("")}<b></b></div></div></div>
    <div class="kw__s">${hit(`<button class="kw__b" data-claw aria-label="${M(q.cost)} 내고 뽑기"><i>뽑기</i></button>`)}<b>${M(q.cost)}</b><button class="bt" data-m="pass">안 할래요</button></div></div></article>`)(1 + (q.wide || 0)); // wide: 교실놀이부와 책이 넓혀 준 폭
  function sweep(box, o) { // o = { done(어긋남 0~100), snd, wide, left() 남은 시간(ms) }
    const $ = (q) => box.querySelector(q), a = $(".kw__a"), b = $("[data-claw]"), [open, shut] = a.querySelectorAll("img:not(.kw__d)"), doll = $(".kw__d"), pin = $(".kw__f b"), t0 = performance.now(), R = Math.random, TAU = Math.PI * 2; let x = 0, over = false;
    // 빠르기 = 1 + 두 물결. 자리는 그 적분이라 튀지 않고, 평균 빠르기는 늘 같음
    const W = [[1500 + R() * 500, C.sway || 0, R() * TAU], [560 + R() * 240, (C.sway || 0) * .55, R() * TAU]], run = (t) => t + W.reduce((n, [T, k, f]) => n + k * T / TAU * (Math.cos(f) - Math.cos(f + t / T * TAU)), 0);
    const at = () => { const u = (run(performance.now() - t0) / C.sweep) % 2; return u < 1 ? u : 2 - u; }, put = (y, r = 0) => { a.style.transform = `translateY(calc(var(--h) * ${y.toFixed(4)})) rotate(${r.toFixed(2)}deg)`; }, TOP = .07, LOW = .25, UP = -.15;
    DOLL.forEach((n) => { new Image().src = T(n); }); put(TOP);
    (function go() { if (over || !box.isConnected) return; x = at(); a.style.left = pin.style.left = x * 100 + "%"; requestAnimationFrame(go); })();
    const stop = () => {
      if (over) return; over = true; b.classList.add("is-in"); setTimeout(() => b.classList.remove("is-in"), 190); try { navigator.vibrate && navigator.vibrate(14); } catch (err) {} /* x = 화면에 마지막으로 그린 자리(본 그대로) */ b.disabled = true; $("[data-m]").disabled = true; pin.classList.add("is-hit"); o.snd("press", .6); const off = Math.round(Math.abs(x - .5) * 200), k = C.steps.findIndex(([w]) => off <= w * (1 + (o.wide || 0))), end = () => box.isConnected && o.done(off);
      if (o.left && o.left() < 3200) return setTimeout(end, 200); // 시간이 얼마 없으면 움직임 없이 바로
      const slip = k < 0 && off < 45, kind = k < 0 ? 2 : k, D1 = 380, D2 = 150, D3 = k < 0 ? 620 : 900, s0 = performance.now(); let held = 0;
      (function move() {
        if (!box.isConnected) return; const t = performance.now() - s0;
        if (t < D1) put(TOP + (LOW - TOP) * (t / D1) ** 2);
        else if (t < D1 + D2) { if (!held) { held = 1; o.snd("hit", .5); try { navigator.vibrate && navigator.vibrate(18); } catch (e) {} if (k >= 0 || slip) { doll.src = T(DOLL[kind]); doll.className = "kw__d is-" + kind; doll.hidden = false; } else { open.hidden = true; shut.hidden = false; } } put(LOW + .012 * Math.sin((t - D1) / D2 * Math.PI)); }
        else {
          const u = Math.min(1, (t - D1 - D2) / D3), e = u * u * (3 - 2 * u), sw = Math.sin(u * 15) * (k < 0 ? 5 : 7 * (1 - u)); put(LOW + ((k < 0 ? TOP : UP) - LOW) * e, sw);
          if (slip && u > .42) { const f = (u - .42) / .58; if (held < 2) { held = 2; open.hidden = true; shut.hidden = false; o.snd("bad", .3); } doll.style.transform = `translate(-50%, calc(var(--h) * ${(f * f * 1.5).toFixed(3)})) rotate(${(f * 50).toFixed(1)}deg)`; }
          if (u >= 1) return setTimeout(end, k < 0 ? 60 : 260);
        }
        requestAnimationFrame(move);
      })();
    };
    b.parentNode.addEventListener("pointerdown", stop); b.addEventListener("click", stop);
  }

  /* 캡슐뽑기: 기계는 gacha.js. 이 창은 점술가에게 속이 보이는 캡슐 셋이 나왔을 때만 */
  const capsule = (q) => `<article class="cs gp"><span class="clk"></span><header><small>${q.see ? "마술공연부라서 속이 보여요" : "캡슐뽑기"}</small><h2>캡슐 하나를 골라요</h2></header><div class="gp__c">${[0, 1, 2].map((k) => `<button class="ps" data-cap="${k}" aria-label="${k + 1}번 캡슐" style="--h:${["#e2574c", "#f2b632", "#3d7fd6"][k]}"><i class="gp__o">${q.see ? icon(q.see[k]) : ""}</i>${q.see ? `<b>${who(q.see[k])}</b><small>${ITEMS[q.see[k]][0]}</small>` : ""}</button>`).join("")}</div></article>`;
  /* 아이템 가방: 주사위 옆 단추 → 쓰는 창 */
  const SWAP = svg('<path d="M4 9h14l-3.500-3.500M20 15H6l3.500 3.500"/>'), bag = (list, trick) => `<div class="bag">${list.map((id) => `<button data-item="${id}" aria-label="${name(id)} 쓰기${trick ? " · 바꿔치기" : ""}">${icon(id)}${trick ? `<i class="bag__s">${SWAP}</i>` : ""}<b>${name(id)}</b></button>`).join("")}</div>`; // trick = 마술공연부 만렙: 누르면 뜨는 창에 「바꿔치기」가 함께 나옴(app.js)
  // 판 네 줄 가운데 어디인지: 마름모 판에서 그 변만 굵게(0 = 출발점 다음 줄)
  const side = (x) => `<svg viewBox="0 0 44 26" aria-hidden="true"><path d="M22 2L42 13 22 24 2 13z"/><path class="on" d="${SIDES[x]}"/></svg>`, SIDES = ["M22 24L2 13", "M2 13L22 2", "M22 2L42 13", "M42 13L22 24"];
  function use(s, k, id) {
    const c = G.items.choices(s, k, id); let list = "";
    if (c && c.who) list = `<div class="vt__c">${c.who.map((x) => person(s, x, "data-use", id === "hand" ? ((g) => `${esc(G.place(g.t).name)} · ${M(g.amt)}`)(G.items.pull(s, k, x)) : id === "vswap" ? esc(G.place(s.players[x].pos).name) : evil(id) ? `현금 ${M(s.players[x].cash)}` : id === "ttakji" ? (s.players[x].items || []).map(name).join(" · ") || "캡슐 없음" : `현금 ${M(s.players[x].cash)}`)).join("")}</div>`;
    else if (c && c.tiles) list = `<div class="us__t">${c.tiles.slice().sort((a, b) => G.due(s, b) - G.due(s, a)).map((t) => `<button data-use="${t}" style="--g:${P.GROUPS[G.place(t).group].color}"><b>${esc(G.place(t).name)}</b><small>${evil(id) ? `${esc(s.players[s.own[t].o].name)} · ${id === "vbreak" ? (s.own[t].lv === 4 ? "랜드마크 부수기" : "땅까지 빼앗기") : M(G.due(s, t))}` : id === "block" ? E.step("levels")[E.up(s.own[t].lv)] : id === "balloon" ? `인수 <s>${M(G.takeCost(s, t, k))}</s> <b>${M(G.items.half(s, t, k))}</b>` : `통행료 ${M(G.due(s, t))}`}</small></button>`).join("")}</div>`;
    else if (c && c.sides) list = `<div class="us__t us__l">${c.sides.map((x) => { const a = id === "vcool" ? null : G.items.lines(s, k, id, x); return `<button data-use="${x}">${side(x)}<span><b>${esc(G.place(x * G.N / 4).name)} 다음 줄</b><small>${a ? `상대 가게 ${a.length}곳 · 통행료 ${M(a.reduce((v, i) => v + G.due(s, i), 0))}` : esc(G.items.rowWho(s, k, x).map((i) => s.players[i].name).join(" · "))}</small></span></button>`; }).join("")}</div>`;
    else if (c) list = `<button class="bt bt--go" data-use="0">쓰기</button>`;
    return `<article class="cs us" data-id="${id}"><span class="clk"></span><header>${icon(id)}<div><h2>${name(id)} <i>${dark(id) ? "검은 캡슐 · " : evil(id) ? "빌런 · " : gold(id) ? "황금 캡슐 · " : ""}${ITEMS[id][0]}</i></h2><small>${ITEMS[id][1]}</small></div></header>${list || `<p>${id === "umbrella" || id === "slip" ? "통행료를 낼 때 쓰기 단추가 나와요." : id === "mirror" ? "빌런이 공격하면 저절로 써요." : id === "cure" ? "지금은 걸린 나쁜 효과가 없어요." : id === "hand" && !G.tilesOf(s, k).length ? "내 가게가 있어야 쓸 수 있어요." : "지금은 쓸 곳이 없어요."}</p>`}<button class="bt" data-x>닫기</button></article>`;
  }
  // 마술공연부 만렙: 내놓을 내 캡슐 하나 → 바꿀 사람(상대 캡슐은 아무거나 하나)
  const trick = (s, k, id) => `<article class="cs us tk2" data-id="${id}"><span class="clk"></span><header><div><h2>바꿔치기</h2><small>내 캡슐 하나를 상대 것과 바꿔요. 무엇이 올지는 몰라요</small></div></header><div class="tk2__m">${s.players[k].items.map((x) => `<button data-trick="${x}" aria-pressed="${x === id}">${icon(x)}<b>${name(x)}</b></button>`).join("")}</div><div class="vt__c">${G.items.canTrick(s, k).map((x) => person(s, x, "data-trickto", `캡슐 ${s.players[x].items.length}개`)).join("")}</div><button class="bt" data-x>닫기</button></article>`;
  const TO = { who: ["ttakji", "hand", "toxin", "vswap", "vweb", "vsleep", "vleech"], tile: ["balloon", "horn", "block", "vbreak", "vban"], side: I.dark.filter((id) => id === "vcool" || id === "vwipe") }, make = (id, v) => ({ k: "item", id, ...(TO.who.includes(id) ? { to: v } : TO.tile.includes(id) ? { t: v } : TO.side.includes(id) ? { side: v } : {}) });
  /* 카나오: 주사위 두 벌 가운데 하나 */
  const PIP = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }, die = (n) => `<i class="dd">${PIP[n].map((k) => `<u style="grid-area:${Math.ceil(k / 3)}/${(k - 1) % 3 + 1}"></u>`).join("")}</i>`;
  const twice = (s, q) => `<article class="cs tw"><span class="clk"></span><header><small>${name("twice")} · 주사위 골라 가기</small><h2>어느 쪽으로 갈까요?</h2></header><div class="tw__c">${q.see.map((d, k) => { const n = s.players[s.turn].web ? Math.ceil((d[0] + d[1]) * I.web) : d[0] + d[1]; return `<button data-twice="${k}"><span>${die(d[0])}${die(d[1])}</span><b>${n}칸</b><small>${esc(G.place((s.players[s.turn].pos + n) % G.N).name)}${d[0] === d[1] ? " · 더블" : ""}</small></button>`; }).join("")}</div></article>`;
  /* 오바나이: 앞뒤 한 칸 가운데 하나. 그 칸에서 낼 통행료도 보여 줌 */
  const dodge = (s, q) => `<article class="cs tw"><span class="clk"></span><header><small>${name("slip")} · 통행료 피해 가기</small><h2>어느 쪽으로 빠져나갈까요?</h2></header><div class="tw__c">${(q.slip > 1 ? [-1, 1] : [1]).map((by) => { const t = (s.players[s.turn].pos + by + G.N) % G.N, o = s.own[t], foe = o && G.teamOf(s, o.o) !== G.teamOf(s, s.turn); return `<button data-dodge="${by}"><b>${by < 0 ? "뒤로" : "앞으로"} 한 칸</b><small>${esc(G.place(t).name)}</small><small class="${foe ? "is-foe" : ""}">${foe ? `통행료 ${M(G.fare(s, t, s.turn))}` : "통행료 없음"}</small></button>`; }).join("")}</div><button class="bt" data-dodge="0" data-back="1">돌아가기</button></article>`;
  CM.stall = { pic: T, DOLL, ITEMS, HERO, ART, art, orb, gold, dark, evil, who, name, icon, market, gullTo, claw, sweep, capsule, bag, trick, use, make, twice, dodge };
})(globalThis);
