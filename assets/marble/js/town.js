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
  /* 학생자치회의 정책: [이름, 모두에게, 나만 빠지면, 그림, 모두에게 좋은 것이면 1]. 규칙과 나오는 차례는 yongwon.js */
  const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, P0 = () => CM.engine.items.polOf(), AGENDA = {
    half: ["통행료 절반", () => "모든 가게의 통행료가 절반이에요", "내 가게는 통행료를 다 받아요", ico('<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor"/>'), 1],
    cheap: ["건축비 절반", () => "모두 건물을 반값에 지어요", "", ico('<path d="M4 20V10l8-6 8 6v10zM9 20v-6h6v6"/>'), 1],
    gift: ["모두 캡슐 선물", () => "모두 캡슐을 하나씩 받아요", "", ico('<path d="M4 11h16v9H4zM3 7.500h18V11H3zM12 7.500V20M12 7.500C8 7.500 7 3 9.500 3S12 7.500 12 7.500zM12 7.500c4 0 5-4.500 2.500-4.500S12 7.500 12 7.500z"/>'), 1],
    bonus: ["모두 지원금", () => `모두 ${CM.money(P0().bonus)}씩 받아요`, "", ico('<rect x="3" y="6.500" width="18" height="11" rx="1.500"/><circle cx="12" cy="12" r="2.600"/><path d="M6.500 12h0M17.500 12h0"/>'), 1],
    twofold: ["통행료 두 배", () => "모든 가게의 통행료가 두 배예요", "나는 통행료를 두 배로 내지 않아요", ico('<circle cx="9" cy="14" r="6"/><path d="M12 8.800a6 6 0 1 1 3 11"/>')],
    nobuild: ["건물 짓기 금지", () => "아무도 건물을 못 지어요", "나는 건물을 지을 수 있어요", ico('<path d="M5 20v-9l7-5.500 7 5.500v9zM3 3l18 18"/>')],
    nocap: ["캡슐 쓰기 금지", () => "아무도 캡슐을 못 써요", "나는 캡슐을 쓸 수 있어요", ico('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M3 3l18 18"/>')],
    fee: ["모두 회비 내기", () => `모두 은행에 ${CM.money(P0().fee)}씩 내요`, "나는 회비를 내지 않아요", ico('<path d="M4 8h16v12H4zM4 8l2.500-4h11L20 8M9 13h6M9 16.500h6"/>')],
  }, BILL = ico('<path d="M6 3h9l4 4v14H6zM14.500 3v4.500H19M9 12h7M9 16h7"/>');
  const span = (s, k, id) => (["gift", "bonus", "fee"].includes(id) ? "바로 한 번" : `${CM.engine.items.terms(s, k)}라운드 동안`);
  const sheet = (head, list, can, end, say) => `<article class="cs ag"><span class="clk"></span><header><small>학생자치회</small><h2>${head}</h2></header><div class="ag__c">${list.map((id) => `<button data-agenda="${id}" class="${AGENDA[id][4] ? "is-good" : "is-bad"}"${can(id) ? "" : " disabled"}><em>${AGENDA[id][4] ? "모두에게 좋은 정책" : "모두에게 힘든 정책"}</em>${AGENDA[id][3]}<span><b>${AGENDA[id][0]}</b><small>${AGENDA[id][1]()}</small></span>${say(id)}</button>`).join("")}</div>${end}</article>`;
  // 가진 정책 둘. 굴리기 전 내 차례에만 누를 수 있고, 그 밖에는 무엇인지 보기만 함
  function policy(s, k, mine) {
    const can = mine ? CM.engine.items.policies(s, k) : [], why = can.length === 2 ? "한 바퀴에 하나만 실시해요. 안 쓰면 다음 바퀴에 바뀌어요." : mine ? (can.length ? "다른 정책이 실시 중이라 바로 끝나는 것만 할 수 있어요." : "다른 정책이 실시 중이에요. 끝나면 할 수 있어요.") : "내 차례에 주사위를 던지기 전에 하나를 실시해요.";
    return sheet(mine ? "어떤 정책을 실시할까요?" : "이번 바퀴의 정책", s.players[k].policy, (id) => can.includes(id), `<p class="ag__y">${why}</p><button class="bt is-mini" data-x>${mine ? "나중에" : "닫기"}</button>`, (id) => `<i>${span(s, k, id)}</i>`);
  }
  const agenda = (s, q) => sheet("어떤 정책을 실시할까요?", q.list.filter((id) => AGENDA[id]), () => true, "", () => ""); // 용원초에서 고르던 때에 시작한 판만
  const join = (id) => `<article class="cs ag"><span class="clk"></span><header><small>${AGENDA[id][0]}</small><h2>나도 함께할까요?</h2></header><div class="ag__c"><button data-join="${id}"><span><b>나도 함께</b><small>${AGENDA[id][1]()}</small></span></button><button data-join="${id}" data-out="1"><span><b>나만 빠지기</b><small>${AGENDA[id][2]}</small></span></button></div><button class="bt is-mini" data-agendas>다시 고르기</button></article>`;
  // 지금까지 오른 능력치: [[이름, +6%]] — 현황판을 누르면 보임(holdings.js)
  const gains = (s, seat) => Object.keys(UP).map((u) => [UP[u], CM.engine.gain(s, seat, u)]).filter((x) => x[1]).map(([u, v]) => [u[0], u[1] + pct(v)]);
  // 책 한 권이 나오고 오른 능력치가 크게 뜸. 누르면 바로 넘어감
  async function book(o) { // o = { id, who 남이 읽을 때 그 이름, color, ms }
    const b = D.createElement("div"); b.className = "tb"; b.style.setProperty("--c", o.color); b.setAttribute("role", "status");
    b.innerHTML = `<div><span class="sf__b">${glow(o.id)}${cover(o.id)}</span><p>${o.who ? `<span>${esc(o.who)}</span>` : ""}${gives(o.id)}</p></div>`; D.body.append(b);
    await Promise.race([new Promise((r) => setTimeout(r, o.ms)), new Promise((r) => b.addEventListener("click", r, { once: true }))]); b.classList.add("is-out"); setTimeout(() => b.remove(), 220);
  }
  CM.town = { REAL, shelf, pick, agenda, policy, BILL, join, AGENDA, book, name, up, gains, cover };
})(globalThis);
