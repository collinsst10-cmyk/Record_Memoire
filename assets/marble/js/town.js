/**
 * CREW MARBLE — 용원 맵의 동부도서관: 책(book · 이름과 능력 글). 헬스 404 는 gym.js 가 여기에 더함. 규칙과 숫자는 economy.js 의 books, 진행은 engine.js. 모양은 css/town.css
 */
(function (root) {
  const CM = root.CM, E = CM.economy, esc = CM.cards.esc, D = document;
  // 능력치의 이름과 부호. 책 제목 · 표지는 economy.js 의 books(표지 그림은 2:3, 글자 없이 · 제목은 여기서 얹음)
  const UP = {
    aim: ["주사위 성공률", "+"], more: ["한 번 더 굴릴 확률", "+"], land: ["가게 살 때", "−"], build: ["건축비", "−"], take: ["받는 통행료", "+"], give: ["내는 통행료", "−"], salary: ["용돈", "+"], deal: ["인수할 때", "−"], sold: ["가게를 뺏길 때 받는 돈", "+"],
    play: ["미니게임 성공 폭", "+"], claw: ["인형뽑기 성공 폭", "+"], gym: ["헬스 404 상금", "+"], mark: ["내 랜드마크 통행료", "+"], gold: ["황금 캡슐 확률", "+"], ward: ["빌런을 막을 확률", "+"],
  };
  const pct = (v) => Math.round(v * 1000) / 10 + "%", of = (id) => E.books[id] || ["책", "aim", "#2c64b8"], name = (id) => of(id)[0], up = (id) => { const u = of(id)[1]; return `${UP[u][0]} ${UP[u][1]}${pct(E.bookUp[u])}`; };
  // 실제 책의 표지와 정보(사용자 2027-01-01 「표지를 다운 받아오면 되잖아」): id: [지은이, 출판사, 표지 판번호]. 표지는 town/books/{id}.webp(세로 480 안팎, 비율은 책 그대로) 한 장씩. 지은이 · 출판사는 기록만 하고 화면에는 안 보임(사용자 「제목이랑 능력만」). 그림을 바꾸면 판번호를 올림. 판번호가 없으면 색 표지에 제목
  const REAL = {
    jsj: ["설민석 · 조영선 글, 박지영 · 최진규 그림", "단꿈아이", 1],
    timecat: ["박미연 글, 박냠 그림", "이지북", 1],
    nolja: ["신태훈 · 나승훈", "위즈덤하우스", 1],
    hanja: ["스튜디오 시리얼", "아울북", 1],
    kkam: ["홍민정 글, 김재희 그림", "창비", 1],
    avengers: ["고희정 글, 최미란 그림", "가나출판사", 1],
    ttong: ["강효미 글, 김무연 그림", "슈크림북", 1],
    detect: ["서아람 글, 쏘우주 그림", "다산어린이", 1],
    wanini: ["이현 글, 오윤화 그림", "창비", 1],
    egg: ["에그박사 원작, 박송이 글, 홍종현 그림", "미래엔아이세움", 1],
    heun: ["흔한남매 원작, 백난도 글, 유난희 그림", "미래엔아이세움", 1],
    myth: ["최설희 글, 한현동 그림", "미래엔아이세움", 1],
    history: ["설민석 · 스토리박스 글, 정현희 그림", "단꿈아이", 1],
    dokkaebi: ["김용세 · 김병섭 글, 센개 그림", "꿈터", 1],
    night: ["루리", "문학동네", 1],
  };
  const cover = (id) => { const b = of(id), v = (REAL[id] || [])[2]; if (v) return `<div class="tb__c is-real" style="--b:${b[2]}"><img src="town/books/${id}.webp?v=${v}" alt="${esc(b[0])} 표지"></div>`; const n = Math.max(...b[0].split(" ").map((x) => x.length)); return `<div class="tb__c" style="--b:${b[2]};--n:${Math.max(4, n)}${b[3] ? `;background-image:url(${b[3]})` : ""}"><b>${b[0].split(" ").map((x) => `<i>${esc(x)}</i>`).join(" ")}</b></div>`; };
  const gives = (id) => { const u = of(id)[1]; return `<small>${esc(name(id))}</small><b>${UP[u][0]}<em>${UP[u][1]}${pct(E.bookUp[u])}</em></b>`; }, glow = (id) => { const v = (REAL[id] || [])[2]; return `<i class="gl"${v ? ` style="background-image:url(town/books/${id}.webp?v=${v})"` : ""}></i>`; };
  // 책 두 권 가운데 하나 고르기: 표지와 제목, 오르는 능력만
  const shelf = (s, q) => `<article class="cs sf"><span class="clk"></span><h2>어떤 책을 읽을까요?</h2><div class="sf__c">${q.see.map((id, k) => `<button data-shelf="${k}" aria-label="${esc(name(id))}, ${up(id)}"><span class="sf__b">${glow(id)}${cover(id)}</span><span class="sf__t">${gives(id)}</span></button>`).join("")}</div></article>`;
  // 누르는 맛: 댄 쪽으로 책이 기울며 눌리고, 고르면 앞으로 튀어나오고 다른 책은 물러남
  const snd = (k, v, r) => CM.sound && CM.sound.play(k, v, r), buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* 진동 없는 기기 */ } };
  D.addEventListener("pointerdown", (e) => { const b = e.target.closest && e.target.closest("[data-shelf]"); if (!b || b.closest(".is-picked")) return; const r = b.querySelector(".tb__c").getBoundingClientRect(), f = (v) => Math.max(-1, Math.min(1, v)) * 13; b.style.setProperty("--ry", f((e.clientX - r.left) / r.width * 2 - 1) + "deg"); b.style.setProperty("--rx", -f((e.clientY - r.top) / r.height * 2 - 1) + "deg"); b.classList.add("is-down"); snd("press", .6); buzz(10); }, { passive: true });
  function pick(b) { // 고른 모습을 보여 주고 나서 진행. 그사이 창이 바뀌었으면(시간 끝) false
    const a = b.closest(".sf"); if (a.classList.contains("is-picked")) return Promise.resolve(false);
    b.classList.remove("is-down"); b.classList.add("is-on"); a.classList.add("is-picked"); snd("thud", .45, 1.25); snd("card", .6); buzz([14, 30, 26]); return new Promise((r) => setTimeout(() => r(b.isConnected), 430));
  }
  /* 학생자치회의 정책: { good 모두에게 좋은 것, icon, name(값) 세기가 든 이름, say 모두에게, out 나만 빠지면 }. 값과 규칙은 economy.js · yongwon.js, 실시하는 장면은 decree.js, 그림은 town/policy/(아이디).webp */
  const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, pc = (v) => Math.round(v * 100) + "%", AGENDA = {
    half: { good: 1, name: (v) => `통행료 ${pc(v)} 할인`, say: "모든 가게의 통행료가 싸져요", out: "내 가게는 통행료를 다 받아요", icon: ico('<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor"/>') },
    cheap: { good: 1, name: (v) => `건축비 ${pc(v)} 할인`, say: "모두 건물을 싸게 지어요", icon: ico('<path d="M4 20V10l8-6 8 6v10zM9 20v-6h6v6"/>') },
    sale: { good: 1, name: (v) => `가게 값 ${pc(v)} 할인`, say: "모두 빈 가게를 싸게 사요", icon: ico('<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9.500 20v-6h5v6"/>') },
    gift: { good: 1, name: (v) => `캡슐 ${v}개 선물`, say: "모두 받아요. 꽉 차면 돈으로 받아요", icon: ico('<path d="M4 11h16v9H4zM3 7.500h18V11H3zM12 7.500V20M12 7.500C8 7.500 7 3 9.500 3S12 7.500 12 7.500zM12 7.500c4 0 5-4.500 2.500-4.500S12 7.500 12 7.500z"/>') },
    bonus: { good: 1, name: (v) => `지원금 ${CM.money(v)}`, say: "모두 은행에서 돈을 받아요", icon: ico('<rect x="3" y="6.500" width="18" height="11" rx="1.500"/><circle cx="12" cy="12" r="2.600"/><path d="M6.500 12h0M17.500 12h0"/>') },
    raise: { good: 1, name: (v) => `용돈 ${pc(v)} 더`, say: "용원초를 지나면 모두 더 받아요", icon: ico('<path d="M12 20V5M6 11l6-6 6 6M5 20h14"/>') },
    more: { good: 1, name: (v) => `한 번 더 ${pc(v)}`, say: "모두 가끔 주사위를 한 번 더 굴려요", icon: ico('<rect x="4" y="9" width="11" height="11" rx="2"/><path d="M8 13h0M11 16h0M13 4a7 7 0 0 1 7 7M20 11l-2.500-2M20 11l1.500-3"/>') },
    twofold: { name: (v) => `통행료 ${v}배`, say: "모든 가게의 통행료가 올라요", out: "나는 통행료를 제값만 내요", icon: ico('<circle cx="9" cy="14" r="6"/><path d="M12 8.800a6 6 0 1 1 3 11"/>') },
    costly: { name: (v) => `건축비 ${pc(v)} 인상`, say: "모두 건물을 비싸게 지어요", out: "나는 제값에 지어요", icon: ico('<path d="M5 20v-8l7-5 7 5v8zM12 17v-6M9.500 13l2.500-2.500 2.500 2.500"/>') },
    nobuild: { name: () => "건물 짓기 금지", say: "아무도 건물을 못 지어요", out: "나는 건물을 지을 수 있어요", icon: ico('<path d="M5 20v-9l7-5.500 7 5.500v9zM3 3l18 18"/>') },
    nocap: { name: () => "캡슐 쓰기 금지", say: "아무도 캡슐을 못 써요", out: "나는 캡슐을 쓸 수 있어요", icon: ico('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M3 3l18 18"/>') },
    fee: { name: (v) => `회비 ${CM.money(v)}`, say: "모두 은행에 돈을 내요", out: "나는 회비를 내지 않아요", icon: ico('<path d="M4 8h16v12H4zM4 8l2.500-4h11L20 8M9 13h6M9 16.500h6"/>') },
    cut: { name: (v) => `용돈 ${pc(v)} 깎기`, say: "용원초를 지나면 모두 덜 받아요", out: "나는 용돈을 다 받아요", icon: ico('<path d="M12 4v15M6 13l6 6 6-6M5 4h14"/>') },
    seize: { name: (v) => `캡슐 ${v}개 압수`, say: "모두 가진 캡슐을 잃어요", out: "내 캡슐은 그대로예요", icon: ico('<path d="M3 13h18v7H3zM9 16.500h6"/><circle cx="8.500" cy="9" r="3.500"/><circle cx="15.500" cy="9" r="3.500"/>') },
  }, BILL = ico('<path d="M6 3h9l4 4v14H6zM14.500 3v4.500H19M9 12h7M9 16h7"/>');
  const ARTS = [], title = (id, lv) => AGENDA[id].name(CM.engine.items.force(id, lv || 3)), picOf = (id) => (ARTS.includes(id) ? `<img src="town/policy/${id}.webp?v=1" alt="">` : AGENDA[id] ? AGENDA[id].icon : ""); // ARTS: 그림이 있는 정책(없으면 표시 그림)
  const span = (id, lv) => { const n = CM.engine.items.lasts(id, lv); return n ? `${n}라운드 동안` : "바로 한 번"; };
  const sheet = (lv, head, list, can, end) => `<article class="cs ag"><span class="clk"></span><header><small>학생자치회 Lv.${lv}</small><h2>${head}</h2></header><div class="ag__c">${list.map((id) => `<button data-agenda="${id}" class="ps ${AGENDA[id].good ? "is-good" : "is-bad"}"${can(id) ? "" : " disabled"}><em>${AGENDA[id].good ? "모두에게 좋은 정책" : "모두에게 힘든 정책"}</em><u class="ag__p">${picOf(id)}<i>${span(id, lv)}</i></u><b>${title(id, lv)}</b><small>${AGENDA[id].say}</small></button>`).join("")}</div>${end}</article>`;
  // 가진 정책 둘. 굴리기 전 내 차례에만 누를 수 있고, 그 밖에는 무엇인지 보기만 함
  function policy(s, k, mine) {
    const I = CM.engine.items, can = mine ? I.policies(s, k) : [], why = can.length === 2 ? (s.rule && s.rule.by === k ? "지금 내 정책 대신 새 정책이 시작돼요." : "한 바퀴에 하나만 실시해요. 레벨이 오를수록 세져요.") : mine ? "다른 정책이 실시 중이라 바로 끝나는 것만 할 수 있어요." : "내 차례에 주사위를 던지기 전에 하나를 실시해요.";
    return sheet(I.might(s, k), mine ? "어떤 정책을 실시할까요?" : "이번 바퀴의 정책", s.players[k].policy, (id) => can.includes(id), `<footer><p>${why}</p><button class="bt" data-x>${mine ? "나중에" : "닫기"}</button></footer>`);
  }
  const agenda = (s, q) => sheet(CM.engine.items.might(s, s.turn), "어떤 정책을 실시할까요?", q.list.filter((id) => AGENDA[id]), () => true, ""); // 용원초에서 고르던 때에 시작한 판만
  const join = (id, lv) => `<article class="cs ag"><span class="clk"></span><header><small>${title(id, lv)}</small><h2>나도 함께할까요?</h2></header><div class="ag__c"><button class="ps" data-join="${id}"><b>나도 함께</b><small>${AGENDA[id].say}</small></button><button class="ps" data-join="${id}" data-out="1"><b>나만 빠지기</b><small>${AGENDA[id].out}</small></button></div><footer><button class="bt" data-agendas>다시 고르기</button></footer></article>`;
  // 지금까지 오른 능력치: [[이름, +6%]] — 현황판을 누르면 보임(holdings.js)
  const gains = (s, seat) => Object.keys(UP).map((u) => [UP[u], CM.engine.gain(s, seat, u)]).filter((x) => x[1]).map(([u, v]) => [u[0], u[1] + pct(v)]);
  // 책 한 권이 나오고 오른 능력치가 크게 뜸. 누르면 바로 넘어감
  async function book(o) { // o = { id, who 남이 읽을 때 그 이름, color, ms }
    const b = D.createElement("div"); b.className = "tb"; b.style.setProperty("--c", o.color); b.setAttribute("role", "status");
    b.innerHTML = `<div><span class="sf__b">${glow(o.id)}${cover(o.id)}</span><p>${o.who ? `<span>${esc(o.who)}</span>` : ""}${gives(o.id)}</p></div>`; D.body.append(b);
    await Promise.race([new Promise((r) => setTimeout(r, o.ms)), new Promise((r) => b.addEventListener("click", r, { once: true }))]); b.classList.add("is-out"); setTimeout(() => b.remove(), 220);
  }
  CM.town = { REAL, shelf, pick, agenda, policy, BILL, join, AGENDA, title, picOf, span, book, name, up, gains, cover };
})(globalThis);
