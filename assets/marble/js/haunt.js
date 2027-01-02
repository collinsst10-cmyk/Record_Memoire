/**
 * CREW MARBLE — 공포맵의 특별한 칸 화면과 연출: 강령술 · 백룸 · 심야괴담회 · 저주 인형 · 프레디 · 흉가체험. 규칙은 horror.js, 색과 모양은 css/haunt.css(맨 위의 변수 한 곳)
 *   has(k) 이 파일이 여는 창인지 · ask(q, c) 내가 고를 창 · watch(q, c) 상대가 하는 모습(흉가체험만) · events(c) 일어난 일마다의 연출(app.js 의 EV 에 더함) · WAIT 기다리는 사람에게 보일 말
 *   그림은 모두 먹선 SVG(ART). 사용자가 만든 그림이 오면 PIC 에 이름을 적으면 그 그림으로 바뀜(art/haunt/이름.webp)
 * 무서움은 어둠 · 정적 · 하나만 어긋난 것으로. 피 · 잔인한 것 · 붉은 번쩍임 없음, 깜박임은 1초에 한 번까지
 */
(function (root) {
  const CM = root.CM || (root.CM = {}), HZ = CM.horror, K = () => CM.economy.horror, M = (n) => CM.money(n), esc = (v) => String(v).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const PIC = new Set(); // 도착한 그림 이름

  /* ---------- 먹선 그림 ---------- */
  const svg = (box, body, cls = "") => `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
  const limb = (d, w, fill = "var(--hz-bone)") => `<path d="${d}" stroke="var(--hz-line)" stroke-width="${w + 5}"/><path d="${d}" stroke="${fill}" stroke-width="${w}"/>`;
  const ART = {
    // 탁자 위에 세워 둔 손. 아래에서 올라와 이쪽으로 벌어짐
    // 강령술의 손: 글씨가 가득 적힌 석고 손이 손목에서 꺾여 탁자 위에 서 있고 옆에 촛불(사용자 2027-01-03 이 준 장면의 자세. 글은 우리 것)
    hand: () => svg("0 0 340 270", `<defs><linearGradient id="hzh" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#b9c0b4"/><stop offset=".6" stop-color="#d3d6c8"/><stop offset=".92" stop-color="#e4d3a4"/></linearGradient><radialGradient id="hzc"><stop offset="0" stop-color="#ffd875" stop-opacity=".55"/><stop offset="1" stop-color="#ffb83e" stop-opacity="0"/></radialGradient></defs><ellipse cx="222" cy="241" rx="50" ry="5" fill="#05090b" opacity=".8"/><path d="M198 246h54l-3 22h-48z" fill="#e4d3a4" opacity=".1"/><path d="M280 246h42l-3 22h-36z" fill="#ffc34a" opacity=".22"/><g class="hh__g"><path d="M72.8 45.8C73.7 44.3 79.2 45.4 85.0 46.5C90.8 47.6 101.1 49.5 106.6 52.2C112.1 54.9 118.6 61.0 117.4 62.3C116.2 63.7 105.9 61.4 99.4 60.2C92.9 58.9 83.8 57.6 79.2 55.1C74.7 52.7 71.8 47.2 72.8 45.8Z" fill="#8f9a92" stroke="var(--hz-line)" stroke-width="2.6"/><path d="M28.8 23.4C34.5 21.0 49.6 19.3 63.4 20.6C77.2 21.8 95.5 27.2 110.2 31.0C124.9 34.8 136.6 38.7 149.8 42.9C163.0 47.1 177.1 51.4 187.6 55.8C198.1 60.2 205.4 62.7 211.7 68.8C218.0 74.9 221.5 81.3 224.7 91.8C227.9 102.4 227.6 114.9 230.4 130.7C233.3 146.5 237.3 166.7 241.2 184.7C245.2 202.8 253.5 236.9 253.5 236.9C253.5 236.9 193.7 240.5 193.7 240.5C193.7 240.5 192.1 211.7 190.8 195.5C189.6 179.3 188.5 156.7 186.5 145.1C184.6 133.5 184.2 131.0 179.3 127.1C174.4 123.2 165.5 122.4 157.7 122.1C149.9 121.7 141.7 122.3 133.6 125.0C125.5 127.7 117.5 133.8 110.2 137.9C102.9 142.1 96.6 146.7 90.4 149.4C84.2 152.1 77.7 154.4 73.5 153.8C69.3 153.1 64.8 149.0 65.6 145.8C66.3 142.7 72.5 139.2 77.8 135.0C83.1 130.9 91.3 125.9 96.5 121.4C101.8 116.8 108.9 110.1 108.8 108.4C108.6 106.7 102.0 109.4 95.8 111.3C89.6 113.1 81.5 117.0 72.4 119.2C63.3 121.4 49.4 124.9 42.5 124.2C35.6 123.6 31.2 118.7 31.7 115.6C32.2 112.5 37.6 109.4 45.4 106.2C53.2 103.1 68.3 100.4 77.8 96.9C87.3 93.3 99.7 87.2 101.6 85.4C103.4 83.5 95.7 84.9 88.6 86.1C81.5 87.3 69.8 90.5 59.8 92.6C49.8 94.6 36.2 98.9 29.6 98.3C23.0 97.7 20.1 92.0 20.9 89.0C21.8 85.9 26.5 83.5 34.6 80.3C42.7 77.1 58.4 73.3 68.8 70.2C79.2 67.2 88.8 65.0 95.8 62.3C102.8 59.6 110.2 57.2 110.2 54.4C110.2 51.6 101.3 48.1 95.8 45.8C90.3 43.4 84.8 41.9 77.8 40.7C70.8 39.5 62.5 39.5 54.4 38.6C46.3 37.6 34.6 37.5 30.3 35.0C25.9 32.4 23.2 25.9 28.8 23.4Z" fill="url(#hzh)" stroke="var(--hz-line)" stroke-width="3.2" stroke-linejoin="round"/><path d="M191.6 159.5L200.9 163.1M192.3 168.2L203.1 172.5M193.0 176.8L205.2 181.1M193.0 185.4L203.8 189.8M193.7 195.5L206.7 199.8M193.7 204.9L204.5 208.5M193.7 214.2L207.4 218.6M194.4 224.3L206.7 227.9M142.6 122.8L145.5 113.4M151.2 122.1L154.8 110.6M160.6 122.8L164.2 110.6M170.0 124.2L173.6 113.4M178.6 127.1L182.2 118.5M81.4 150.2L82.1 144.4M90.4 146.6L91.8 140.1M99.4 141.5L100.8 135.0M52.6 122.8L53.7 117.8M62.0 121.4L63.0 115.6M71.3 119.2L72.8 113.4M45.4 95.4L46.5 90.4M56.2 93.3L57.3 87.5M67.0 91.1L68.4 85.4M49.0 37.8L50.1 32.8M59.8 38.6L61.2 32.8" stroke="var(--hz-line)" stroke-width="1.3" stroke-linecap="round"/><path d="M62.0 22.0L64.8 29.9M67.0 24.9L69.2 31.4M58.4 73.8L61.2 82.5M64.8 101.9L68.4 109.8M87.9 127.8L92.9 135.0M135.4 58.7L117.4 60.5L105.9 65.9M142.6 76.7L124.6 77.4L110.2 82.5M149.8 94.7L131.8 98.3L115.6 104.8M193.0 76.7L207.4 87.5L214.6 103.7M185.8 87.5L199.5 98.3L204.5 112.7" fill="none" stroke="var(--hz-line)" stroke-width="1.5" stroke-linecap="round" opacity=".75"/><path d="M221.8 92.9L227.6 130.7L238.0 184.7L249.2 233.3" fill="none" stroke="#ffc95f" stroke-width="3.4" stroke-linecap="round" opacity=".8"/><g fill="#1b2528" opacity=".82" font-family="Hz Brush, sans-serif"><text x="212" y="232" font-size="11" transform="rotate(-97 212 232)">거기 누구 있어요</text><text x="225" y="233" font-size="9" transform="rotate(-98 225 233)">HELLO? HELLO?</text><text x="239" y="232" font-size="11" transform="rotate(-99 239 232)">돌아와 줘</text><text x="128" y="51" font-size="11" transform="rotate(17 128 51)">나를 봐 나를 봐</text><text x="135" y="71" font-size="13" transform="rotate(8 135 71)">누구세요</text><text x="132" y="88" font-size="9" transform="rotate(3 132 88)">WHO ARE YOU</text><text x="139" y="105" font-size="11" transform="rotate(-4 139 105)">들려요</text><text x="171" y="113" font-size="9" transform="rotate(10 171 113)">촛불 꺼</text><text x="69" y="32" font-size="8" transform="rotate(9 69 32)">여기 있어</text><text x="35" y="90" font-size="8" transform="rotate(-13 35 90)">잡지 마 잡지 마</text><text x="45" y="117" font-size="8" transform="rotate(-13 45 117)">지금 뒤에</text><text x="83" y="142" font-size="7" transform="rotate(-32 83 142)">안녕</text><text x="186" y="71" font-size="9" transform="rotate(38 186 71)">I HEAR YOU</text></g></g><circle cx="300" cy="186" r="62" fill="url(#hzc)"/><path d="M278 206Q282 198 290 201 300 196 308 200 320 197 323 206V240H278Z" fill="#e9b53c" stroke="var(--hz-line)" stroke-width="2.4"/><path d="M278 222H323V240H278Z" fill="#a8651f" opacity=".6"/><path d="M286 202v14M316 201v9" stroke="#fff3c4" stroke-width="3" stroke-linecap="round" opacity=".8"/><path d="M300 199v-7" stroke="#14191a" stroke-width="2.4"/><path class="hh__c" d="M300 160Q310 176 307 186 300 198 293 186 290 176 300 160Z" fill="#fff2b0" stroke="#ffc34a" stroke-width="2"/>`),
    // 사람보다 조금 길다. 눈은 없음
    figure: () => svg("0 0 220 430", `<defs><linearGradient id="hzf" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#fff"/><stop offset=".98" stop-color="#000"/></linearGradient><mask id="hzm"><rect width="220" height="430" fill="url(#hzf)"/></mask></defs><g mask="url(#hzm)"><g fill="#020506" stroke="var(--hz-edge)" stroke-width="1.6" stroke-linejoin="round"><path d="M84 132Q58 138 52 172Q40 250 44 330Q40 362 48 384L54 356 58 388 64 354 70 380Q72 352 66 334Q66 270 80 214Q78 320 66 430H160Q146 320 144 214Q160 270 158 340Q154 360 160 386L165 358 171 390 176 354 183 372Q184 348 178 330Q182 246 168 170Q162 138 138 132Z"/><path d="M78 76Q70 18 112 16Q154 20 148 82Q156 140 150 190Q146 224 138 236Q140 190 132 150L126 214Q122 232 117 244Q120 190 113 148L104 222Q100 240 95 246Q98 186 92 146L84 196Q80 214 74 222Q68 140 78 76Z" transform="rotate(9 112 120)"/></g><g stroke="var(--hz-edge)" stroke-width="1" fill="none" opacity=".45" transform="rotate(9 112 120)"><path d="M112 18Q92 66 92 146M112 18Q106 76 113 148M112 18Q132 70 132 150M112 18Q82 54 82 130M112 18Q144 60 142 150"/></g><circle cx="121" cy="92" r="2.6" fill="var(--hz-lamp)"/></g>`),
    doll: () => svg("0 0 160 210", `<g stroke="var(--hz-line)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M44 70Q30 26 80 18Q130 26 116 70Q124 104 112 118H48Q36 104 44 70Z" fill="#3a2a26"/><path d="M36 196Q44 122 80 116Q116 122 124 196Q80 210 36 196Z" fill="#b9b3a2"/><path d="M50 140 30 176M110 140 130 176" fill="none" stroke-width="15"/><path d="M50 140 30 176M110 140 130 176" fill="none" stroke="#cfc8b4" stroke-width="10"/><path d="M52 72Q50 40 80 40Q110 40 108 72Q106 108 80 110Q54 108 52 72Z" fill="var(--hz-bone)"/><path d="M50 62Q62 34 80 46Q98 34 110 62Q104 30 80 30Q56 30 50 62Z" fill="#3a2a26"/><circle cx="67" cy="74" r="8" fill="#f4f2e4"/><circle cx="94" cy="74" r="8" fill="#f4f2e4"/><path d="M73 98Q80 101 88 98" fill="none" stroke-width="2.4"/><path d="M80 82v5M94 86 100 100M64 120 80 132 96 120M58 160Q80 168 102 160M62 176Q80 184 98 176" fill="none" stroke-width="2"/></g><circle class="ey" cx="67" cy="74" r="4.4" fill="#0b1113"/><circle class="ey" cx="94" cy="74" r="4.4" fill="#0b1113"/>`),
    freddy: () => svg("0 0 120 170", `<g fill="#6b4a30" stroke="var(--hz-line)" stroke-width="3" stroke-linejoin="round"><circle cx="28" cy="42" r="13"/><circle cx="92" cy="42" r="13"/><path d="M26 170Q20 116 60 106Q100 116 94 170Z"/><path d="M24 66Q24 32 60 32Q96 32 96 66Q96 100 60 102Q24 100 24 66Z"/><path d="M36 82Q38 70 60 70Q82 70 84 82Q82 98 60 99Q38 98 36 82Z" fill="#9a7450"/></g><path d="M40 32V8H80V32M30 33H90" fill="#0c1012" stroke="#0c1012" stroke-width="6" stroke-linejoin="round"/><path d="M60 112 42 104V122ZM60 112 78 104V122Z" fill="#0c1012"/><path d="M52 74H68L60 82ZM42 88H78M50 88v6M60 88v7M70 88v6" fill="#0c1012" stroke="#0c1012" stroke-width="2"/><circle cx="44" cy="58" r="8" fill="#0c1012"/><circle cx="76" cy="58" r="8" fill="#0c1012"/><circle class="lit" cx="44" cy="58" r="3.4"/><circle class="lit" cx="76" cy="58" r="3.4"/>`),
    // 가짜 인형: 귀가 길거나(토끼) 부리가 있음(병아리). 모자가 없음
    bunny: () => svg("0 0 120 170", `<g fill="#566683" stroke="var(--hz-line)" stroke-width="3" stroke-linejoin="round"><path d="M38 46Q22 4 36 2Q52 6 52 42ZM82 46Q98 4 84 2Q68 6 68 42Z"/><path d="M26 170Q20 116 60 106Q100 116 94 170Z"/><path d="M26 70Q26 38 60 38Q94 38 94 70Q94 102 60 104Q26 102 26 70Z"/></g><path d="M40 88H80M50 88v7M60 88v8M70 88v7" stroke="#0c1012" stroke-width="2"/><circle cx="45" cy="64" r="8" fill="#e9ecdf"/><circle cx="75" cy="64" r="8" fill="#e9ecdf"/><circle cx="45" cy="64" r="3" fill="#0c1012"/><circle cx="75" cy="64" r="3" fill="#0c1012"/>`),
    chick: () => svg("0 0 120 170", `<g fill="#b39a45" stroke="var(--hz-line)" stroke-width="3" stroke-linejoin="round"><path d="M56 40Q50 20 42 18M60 38V14M64 40Q70 20 78 18" fill="none"/><path d="M26 170Q20 116 60 106Q100 116 94 170Z"/><circle cx="60" cy="70" r="35"/><path d="M42 80Q60 66 78 80Q60 98 42 80Z" fill="#b8692f"/></g><path d="M40 128H80V148Q60 158 40 148Z" fill="#d7d5c4"/><circle cx="46" cy="60" r="7" fill="#e9ecdf"/><circle cx="74" cy="60" r="7" fill="#e9ecdf"/><circle cx="46" cy="60" r="3" fill="#0c1012"/><circle cx="74" cy="60" r="3" fill="#0c1012"/>`),
    // 흉가 복도: 한 점으로 모이는 마루, 끝에 열린 문
    hall: () => svg("0 0 640 300", `<path d="M0 0H640V300H0Z" fill="#1a2628"/><path d="M0 300 262 176H378L640 300Z" fill="#36443f"/><path d="M0 0 262 84V176L0 300ZM640 0 378 84V176L640 300Z" fill="#2a3937"/><path d="M262 84H378V176H262Z" fill="#22302f"/><path d="M299 100H341V176H299Z" fill="#05090a"/><path d="M286 50H354L346 62H294Z" fill="var(--hz-lamp)"/><path d="M294 62H346L470 300H170Z" fill="var(--hz-lamp)" opacity=".09"/><g stroke="var(--hz-line)" stroke-width="2.4" fill="none"><path d="M0 0 262 84H378L640 0M262 84V176H378V84M0 300 262 176M378 176 640 300M299 176V100H341V176"/><path d="M130 238H510M196 207H444M232 190H408M60 272H580M320 176V300M292 176 200 300M348 176 440 300"/><path d="M60 19V272M150 48V229M206 66V202M580 19V272M490 48V229M434 66V202"/><path d="M84 88 126 97V178L84 196ZM556 88 514 97V178L556 196Z"/><path d="M341 100 360 94V184L341 176"/></g><path d="M84 88 126 97V178L84 196ZM556 88 514 97V178L556 196Z" fill="#0a1214" opacity=".75"/>`),
    mic: () => svg("0 0 200 220", `<g stroke="var(--hz-line)" stroke-width="3" stroke-linejoin="round"><path d="M70 26Q100 4 130 26V92Q100 112 70 92Z" fill="var(--hz-bone)"/><path d="M58 84Q58 128 100 130Q142 128 142 84" fill="none" stroke="var(--hz-bone)" stroke-width="7"/><path d="M100 130V190" stroke="var(--hz-bone)" stroke-width="8"/><path d="M56 206Q60 188 100 188Q140 188 144 206Z" fill="var(--hz-bone)"/><path d="M70 46H130M70 62H130M70 78H130M86 16V102M100 12V106M114 16V102" stroke-width="2"/></g>`),
  };
  const art = (n) => (PIC.has(n) ? `<img src="art/haunt/${n}.webp" alt="">` : ART[n] ? ART[n]() : ART.figure());
  const face = (id) => (PIC.has(id) ? art(id) : art("figure"));
  const head = (small, big) => `<header>${small ? `<small>${small}</small>` : ""}<h2>${big}</h2></header>`;
  const now = () => performance.now(), FX = () => CM.hauntfx;

  /* ---------- 내가 고를 창 ---------- */
  // c = { open, layer(), snd, act, tell, pick(말) 칸 고르기로, me { name, seat, cash } }
  const ASK = {
    hand(q, c) {
      warm();
      const g = q.see && HZ.GHOSTS[q.see]; c.open(`<article class="cs hz hh">${head("강령술", "손을 잡으면 누군가 들어와요")}<div class="hh__s"><span class="hh__h">${art("hand")}</span>${g ? `<p class="hh__o"><small>점술가의 눈에 보인 것</small><b>${g[0]}</b>${g[2]}</p>` : ""}</div><div class="hz__b"><button class="bt ps" data-hz="no">그냥 지나가기</button><button class="bt bt--go ps" data-hz="ok">손 잡기</button></div></article>`, "is-odd");
      tap(c, { no: () => c.act({ k: "hand", no: 1 }), ok: (b) => { const h = b.closest(".hh"); h.classList.add("is-held"); c.snd("hz-breath", .6); c.buzz(18); setTimeout(() => c.act({ k: "hand" }), 420); } });
    },
    door(q, c) {
      c.open(rooms(q.n, q.first ? "백룸" : `백룸 · ${q.nth}번째`, "나가는 문은 하나", { btn: true, foot: q.first ? "" : `<div class="hz__b"><button class="bt ps" data-hz="pay" ${c.me.cash < q.fee ? "disabled" : ""}>${M(q.fee)} 내고 나가기</button></div>` }), "is-odd");
      tap(c, { pay: () => c.act({ k: "door", pay: 1 }), door: (b) => { b.classList.add("is-hit"); c.snd("hz-handle", .7); c.buzz(12); setTimeout(() => c.act({ k: "door", pick: +b.dataset.n }), 260); } });
    },
    tales(q, c) {
      if (q.ride) return c.pick();
      c.open(`<article class="cs hz tl">${head("심야괴담회", "둘 중 하나만 고를 수 있어요")}<div class="tl__c"><button class="ps" data-hz="prize"><span>${art("mic")}</span><b>상금 받기</b><strong>+${M(q.jar || 0)}</strong></button><button class="ps" data-hz="go"><span class="tl__d"><i></i></span><b>괴담 속으로</b><strong>땅이나 SCP 한 곳</strong></button></div></article>`, "is-odd");
      tap(c, { prize: () => c.act({ k: "tales", prize: 1 }), go: () => c.pick() });
    },
    doll(q, c) {
      c.open(ring(c.seats(), c, `<div class="hz__b"><button class="bt bt--go ps" data-hz="ok">인형 돌리기</button></div>`, `눈이 마주치면 −${M(K().doll)}`), "is-odd"); tap(c, { ok: () => c.act({ k: "doll" }) });
    },
    live(q, c) { c.open(phone(c.me.name, true), "is-odd"); return air(c.layer(), q, c, (ms) => c.act({ k: "live", ms })); },
    cam(q, c) { c.open(wall(q.seed, c.me.many ? c.me.name : ""), "is-odd"); return guard(c.layer(), q, c, (v) => c.act({ k: "cam", v })); },
  };
  function tap(c, on) { // 한 번 누르면 창이 잠김(두 번 보내지 않게)
    const box = c.layer(); box.querySelectorAll("[data-hz]").forEach((b) => b.addEventListener("click", () => { if (box.classList.contains("is-sent")) return; const f = on[b.dataset.hz]; if (!f) return; box.classList.add("is-sent"); c.snd("tap", .4); f(b); }));
  }

  /* ---------- 백룸 ---------- */
  const rooms = (n, small, big, o = {}) => `<article class="cs hz dr">${head(small, big)}<div class="dr__r" style="--n:${n}">${Array.from({ length: n }, (_, i) => `<${o.btn ? `button data-hz="door" data-n="${i}" aria-label="${i + 1}번 문"` : "span"} class="dr__d"><i class="dr__in"></i><i class="dr__l"></i></${o.btn ? "button" : "span"}>`).join("")}</div>${o.foot || ""}</article>`;

  /* ---------- 저주 인형: 둘러앉은 사람들 가운데에서 도는 인형 ---------- */
  function ring(seats, c, foot = "", sub = "") { const n = seats.length; return `<article class="cs hz dl">${head("저주 인형", sub)}<div class="dl__t"><i class="dl__g"></i><span class="dl__d">${art("doll")}</span>${seats.map((k, i) => `<div class="dl__p" data-i="${i}" style="--a:${(360 / n) * i + 90 + (n % 2 ? 0 : 180 / n)}deg;${k < 0 ? "" : `--c:${c.color(k)}`}">${k < 0 ? `<span class="dl__e"></span><b>빈자리</b>` : `<span>${c.face(k)}</span><b>${esc(c.name(k))}</b>`}</div>`).join("")}</div>${foot}</article>`; }

  /* ---------- 흉가체험: 켜 둘수록 후원금이 쌓임 ---------- */
  const phone = (who, mine) => `<article class="cs hz lv"><div class="lv__v">${art("hall")}<i class="lv__f">${art("figure")}</i><i class="lv__n"></i></div><header><em><i></i>LIVE</em><small>${esc(who)}의 흉가체험</small><small class="lv__w"></small></header><div class="lv__m"><small>후원금</small><strong>0</strong></div><ul class="lv__c"></ul>${mine ? `<button class="lv__b ps" data-hz="off"><i></i>방송 끄기</button>` : ""}</article>`;
  const CHAT = ["방금 뒤에 뭐 지나감", "문 원래 열려 있었어요?", "소리 들렸어", "이제 나와요 제발", "저기 누구예요", "혼자 간 거 맞죠?", "화면 왼쪽 봐요", "조금만 더!"];
  function air(box, q, c, done) {
    const el = box.querySelector(".lv"), L = K().live, t0 = now(), end = q.end || L.sec * 1000, $ = (s) => el.querySelector(s), sum = $(".lv__m strong"), chat = $(".lv__c"); let over = false, sec = -1;
    const fin = (ms) => { if (over) return; over = true; if (done) { el.classList.add("is-off"); c.snd("press", .6); c.buzz(15); done(ms); } };
    const b = $(".lv__b"); if (b) b.addEventListener("pointerdown", (e) => { e.preventDefault(); fin(now() - t0); });
    if (b) b.addEventListener("click", (e) => { if (!e.detail) fin(now() - t0); });
    (function go() {
      if (over || !el.isConnected) return; const t = now() - t0, n = Math.floor(t / 1000);
      if (n !== sec) { sec = n; sum.textContent = M(n * L.per); $(".lv__w").textContent = `${(1204 + n * n * 97).toLocaleString()}명 보는 중`; if (n) { sum.classList.remove("is-up"); void sum.offsetWidth; sum.classList.add("is-up"); c.snd("coin", Math.min(.5, .2 + n * .025), 1 + n * .03); } if (n % 2) { const li = document.createElement("li"); li.textContent = CHAT[(n * 5 + (q.end || 3)) % CHAT.length]; chat.append(li); while (chat.children.length > 3) chat.firstChild.remove(); } if (n > 1) c.snd("heart", Math.min(.6, .12 + n * .045)); el.style.setProperty("--near", Math.min(1, n / L.sec)); }
      if (t >= end) return fin(q.end ? end + 1 : L.sec * 1000); requestAnimationFrame(go);
    })();
    return { end: () => { over = true; } };
  }

  /* ---------- 프레디의 피자가게: 감시 화면 아홉 ---------- */
  const wall = (seed, who) => `<article class="cs hz cm">${head(who ? `${esc(who)} 차례` : "프레디의 피자가게", "모자 쓴 곰을 먼저 찾기")}<div class="cm__g">${HZ.scan(seed).rooms.map((r, i) => `<button class="cm__c" data-i="${i}" aria-label="${HZ.ROOMS[r]}" style="--x:${(r * 37) % 100}%;--s:${r % 3}"><i class="cm__r"></i><span></span><small>CAM ${i + 1} ${HZ.ROOMS[r]}</small></button>`).join("")}</div><div class="cm__i"><span>${art("freddy")}</span><b>이 얼굴이에요</b></div></article>`;
  function guard(box, q, c, done) {
    const el = box.querySelector(".cm"), m = HZ.scan(q.seed), cells = [...el.querySelectorAll(".cm__c")], all = [{ at: m.at, ms: m.ms, id: "freddy" }, ...m.fakes.map((f, i) => ({ ...f, id: (q.seed + i) % 2 ? "bunny" : "chick" }))].sort((a, b) => a.ms - b.ms); let t0 = 0, lock = 0, over = false;
    const show = (x) => { const e = cells[x.at], s = e.querySelector("span"); e.classList.add("is-blip"); setTimeout(() => e.classList.remove("is-blip"), 260); s.innerHTML = art(x.id); e.dataset.who = x.id; c.snd("tick", .25, .6); };
    const fin = (v) => { if (over) return; over = true; done(v); };
    cells.forEach((e) => e.addEventListener("pointerdown", (ev) => {
      ev.preventDefault(); const t = now(); if (!t0 || over || t < lock) return;
      if (e.dataset.who === "freddy") { e.classList.add("is-hit"); c.snd("good", .55); c.buzz(25); const v = Math.max(1, t - t0 - m.ms); setTimeout(() => fin(v), 420); over = false; lock = Infinity; } else { lock = t + 900; e.classList.add("is-miss"); c.snd("nope", .4); c.buzz(8); setTimeout(() => e.classList.remove("is-miss"), 900); }
    }));
    setTimeout(() => { if (!el.isConnected) return; el.classList.add("is-on"); c.snd("hz-lamp", .5); t0 = now(); (function go() { if (!el.isConnected || over) return; const t = now() - t0; while (all.length && all[0].ms <= t) show(all.shift()); if (t > K().cam.sec * 1000 && lock !== Infinity) return fin(0); requestAnimationFrame(go); })(); }, 1500);
    return { end: () => { over = true; } };
  }

  const NEAR = "art/haunt/near.svg?v=1", warm = () => { new Image().src = NEAR; }; // 코앞에 온 얼굴(scripts/marble/hznear.py). 그 귀신의 그림이 있으면 그 그림이 다가옴
  const HOW = Object.fromEntries([["hang", "grim hanako huggy dementor demogorgon aooni sukuna"], ["feet", "sadako slender jason ghostface kaonashi granny valak rika"]].flatMap(([k, v]) => v.split(" ").map((id) => [id, k])));

  /* ---------- 귀신이 들어오는 장면: 어두워짐 → 정적 → 그림자 → 이름과 하는 일 ---------- */
  function scene(html, cls) { const b = document.createElement("div"); b.id = "haunt"; b.className = cls; b.innerHTML = html; document.querySelectorAll("#haunt").forEach((x) => x.remove()); document.body.append(b); return { b, end() { b.classList.add("is-out"); setTimeout(() => b.remove(), 300); } }; }

  // c = { D(), snd, sleep, note, stamp, shout, cash, plates, open, shut, layer, scene, name, pname, color, face, short, buzz, plateXY, raise, toll }
  function events(c) {
    const P = (e) => c.D().players[e.p], who = (e) => esc(c.name(e.p)), at = (k) => c.scene.tokenXY(k), from = async (x, y, list) => { await Promise.all(list.filter((a) => a.amt > 0).map(async (a) => { await c.scene.coins(x, y, ...c.plateXY(a.p), 12); })); };
    const res = (html, cls = "") => c.open(html, "is-odd is-cut " + cls), box = () => c.layer();
    return {
      async nohand(e) { c.note(e.p, "강령술 · 그냥 지나감"); await c.sleep(150); },
      async ghost(e) {
        const g = HZ.GHOSTS[e.id], none = e.id === "empty"; (c.D().ghosts = c.D().ghosts || []).push(e.id); c.note(e.p, `강령술 · ${g[0]}${none ? "" : ` · ${g[2]}`}`); if (c.short()) return void (await c.shout(g[0], { sub: g[2], ms: 1100, small: true }));
        const s = scene(`<div class="gh__k">${art("hand")}</div><div class="gh__f">${none ? art("hand") : face(e.id)}</div>${none || PIC.has(e.id) ? "" : `<div class="gh__n"><img src="${NEAR}" alt=""></div>`}<div class="gh__t"><small>${none ? "" : esc(g[1])}</small><b>${g[0]}</b><p>${g[2]}</p></div>`, `gh is-seance ${none ? "is-none" : g[3] < 0 ? "is-bad" : g[3] > 0 ? "is-good" : ""}`); if (!none) s.b.dataset.how = HOW[e.id] || "rush";
        // 손과 촛불 → 불이 꺼짐 → 아무것도 안 보이는 틈, 귓가의 숨소리 → 코앞 → 깜깜 → 이름. 나오는 모습 셋: rush 코앞으로 · hang 천장에서 거꾸로 · feet 발소리마다 가까이(HOW). 빈손도 불이 꺼질 때까지는 똑같아서 미리 알 수 없음
        const how = none ? "none" : HOW[e.id] || "rush", calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cls = s.b.classList;
        CM.sound.hush(true); c.snd("hz-whisper", .5); await c.sleep(340); cls.add("is-dark"); c.snd("hz-blow", .7); await c.sleep(200); c.snd(how === "feet" ? "hz-feet" : how === "hang" ? "hz-crack" : "hz-behind", .8);
        if (none) { await c.sleep(820); cls.remove("is-dark"); cls.add("is-in"); c.snd("hz-slam", .55); c.buzz(40); await c.sleep(1100); }
        else {
          if (how === "feet" && !calm) { cls.add("is-far"); await c.sleep(330); cls.replace("is-far", "is-near"); await c.sleep(270); cls.remove("is-near"); await c.sleep(110); } else await c.sleep(how === "hang" ? 520 : 440);
          if (!calm) { cls.add("is-hit"); c.snd("hz-ghost", .95, .96 + (e.id.length % 4) * .03); c.buzz(70); await c.sleep(460); cls.remove("is-hit"); await c.sleep(90); } else c.snd("hz-ghost", .5);
          cls.add("is-in"); await c.sleep(1480);
        }
        CM.sound.hush(false); s.end(); await c.sleep(180);
      },
      async drift(e) { // 귀신이 옮긴 돈
        if (e.jar != null) c.D().jar = e.jar; const [x, y] = at(e.p), out = e.all.filter((a) => a.amt < 0), into = e.all.filter((a) => a.amt > 0); if (!e.all.length) return c.sleep(200);
        if (out.length) { c.snd("pay", .55); out.forEach((a) => c.cash(a.p, a.amt, HZ.GHOSTS[e.id][0])); await c.sleep(500); } if (into.length) { c.snd("coin", .55); await from(x, y, into); into.forEach((a) => c.cash(a.p, a.amt, HZ.GHOSTS[e.id][0])); } await c.sleep(700);
      },
      async sink(e) { const o = c.D().own[e.t]; c.note(e.p, `${esc(c.pname(e.t))} 한 단계 내려감`); c.scene.focus(e.t); c.snd("crumble", .6); if (o) o.lv = e.lv; c.scene.redraw(c.D()); const [x, y] = c.scene.tileXY(e.t); c.scene.burst(x, y, "#9fb0b0", 14); c.stamp(e.p, "한 단계 내려감", "", "red"); await c.sleep(900); c.scene.focus(null); c.plates(); },
      async trade(e) { c.note(e.p, `${esc(c.name(e.to))}와 자리 바꿈`); c.snd("whoosh", .5); const d = c.D().players; d[e.p].pos = e.b; d[e.to].pos = e.a; await Promise.all([c.scene.slide(e.p, e.b), c.scene.slide(e.to, e.a)]); c.snd("thud", .5); await c.sleep(500); },
      async door(e) {
        const p = P(e); if (e.jar != null) c.D().jar = e.jar;
        if (e.pay || e.free) { p.rest = 0; c.note(e.p, e.pay ? `백룸 탈출 · ${M(e.pay)}` : "백룸에서 나감"); if (e.pay) { c.snd("pay", .5); c.cash(e.p, -e.pay, "백룸"); } c.snd("free", .5); c.plates(); await c.shout("탈출", { sub: e.pay ? "" : "벽 사이로 길이 보였어요", ms: 900, small: true }); return; }
        res(rooms(e.of, "백룸", `${who(e)}의 문`), ""); const d = [...box().querySelectorAll(".dr__d")]; d[e.pick].classList.add("is-hit"); c.snd("hz-handle", .7); await c.sleep(520);
        d[e.pick].classList.add(e.ok ? "is-out" : "is-same"); setTimeout(() => FX().through(box(), d[e.pick], e.ok), 260); c.snd(e.ok ? "unlock" : "slam", .6, e.ok ? 1 : .7); c.buzz(e.ok ? 10 : 30); await c.sleep(e.ok ? 500 : 620); if (!e.ok) d[e.exit].classList.add("is-was");
        box().querySelector("h2").textContent = e.ok ? "나왔어요!" : "또 같은 방이에요"; p.rest = e.ok ? 0 : e.first ? 1 : p.rest + 1; c.note(e.p, e.ok ? "백룸에서 바로 나감" : "백룸에 갇힘"); c.snd(e.ok ? "good" : "bad", .5); await c.sleep(1100); c.shut(); c.plates(); if (!e.ok) c.stamp(e.p, "백룸에 갇힘", "", "red");
      },
      async tale(e) { const p = CM.places.get(CM.engine.idOf(e.t)); c.note(e.p, `${e.ride ? "사자보이즈" : "심야괴담회"} · ${esc(c.pname(e.t))}`); c.snd("hz-far", .45); if (c.short()) return; const s = scene(`<div class="gh__c">${FX().CANDLE}</div><div class="gh__t is-tale"><b>${esc(c.pname(e.t))}</b><p>${esc(p.mark || "")}</p></div>`, "gh is-in is-word is-tell"); await c.sleep(520); s.b.classList.add("is-blown"); c.snd("hz-breath", .6); await c.sleep(1380); s.end(); await c.sleep(150); },
      async jar(e) { c.D().jar = e.jar; c.note(e.p, `심야괴담회 상금 ${M(e.amt)}`); c.snd("gold", .5); const [x, y] = at(e.p); c.scene.burst(x, y, "#e3ea9c"); if (c.short()) await c.shout("괴담 상금", { sub: `+${M(e.amt)}`, ms: 900 }); else { const s = scene(`<div class="gh__c">${FX().CANDLE}</div><div class="gh__t is-tale"><small>심야괴담회</small><b>괴담 상금</b><p>+${M(e.amt)}</p></div>`, "gh is-in is-word is-tell is-prize"); c.snd("hz-note", .5); await c.sleep(1250); s.end(); } await c.scene.coins(x, y, ...c.plateXY(e.p), 16); c.cash(e.p, e.amt, "상금"); await c.sleep(600); },
      async doll(e) {
        c.D().jar = e.jar; const n = e.seats.length, i = e.seats.indexOf(e.to); c.note(e.to < 0 ? e.p : e.to, e.to < 0 ? "저주 인형 · 빈자리" : `저주 인형 · −${M(e.amt)}`);
        res(ring(e.seats, c, "", "인형이 돌아요")); const el = box().querySelector(".dl"), t = el.querySelector(".dl__t"), turn = (360 / n) * i + 90 + (n % 2 ? 0 : 180 / n), ms = c.short() ? 700 : 2600, t0 = now(), to = 720 + turn - 90; let last = -1;
        await Promise.race([c.sleep(ms), new Promise((ok) => (function go() { if (!el.isConnected) return ok(); const u = Math.min(1, (now() - t0) / (ms * .97)), a = to * (1 - Math.pow(1 - u, 3)) + 90; t.style.setProperty("--t", a + "deg"); t.style.setProperty("--lx", Math.cos(a * Math.PI / 180)); t.style.setProperty("--ly", Math.sin(a * Math.PI / 180)); const k = Math.floor(a / (360 / n)); if (k !== last) { last = k; c.snd("hz-doll", .28, 1.1); } if (u < 1) requestAnimationFrame(go); else ok(); })())]);
        t.style.setProperty("--t", to + 90 + "deg"); await c.sleep(420); const s = el.querySelector(`[data-i="${i}"]`); s && s.classList.add("is-it"); el.classList.add("is-seen"); el.querySelector("h2").textContent = e.to < 0 ? "빈자리를 보고 있어요" : `${c.name(e.to)}, 눈이 마주쳤어요`; c.snd(e.to < 0 ? "good" : "slam", .6, .8); c.buzz(e.to < 0 ? 0 : 35); if (e.to >= 0 && !c.short()) FX().stare(art("doll")); await c.sleep(1350); c.shut(); if (e.amt) { c.snd("pay", .5); c.cash(e.to, -e.amt, "저주 인형"); await c.sleep(700); }
      },
      async live(e) {
        c.D().jar = e.jar; c.note(e.p, e.hit ? `흉가체험 · 들킴 −${M(-e.amt)}` : `흉가체험 · +${M(e.amt)}`); res(phone(c.name(e.p))); const el = box().querySelector(".lv"); el.classList.add(e.hit ? "is-hit" : "is-end"); el.querySelector(".lv__m small").textContent = e.hit ? "들켰어요" : "후원금"; el.querySelector(".lv__m strong").textContent = (e.hit ? "−" : "+") + M(Math.abs(e.amt));
        c.snd(e.hit ? "slam" : e.amt ? "good" : "nope", .65, e.hit ? .75 : 1); if (e.hit) { c.buzz(45); setTimeout(() => { el.classList.add("is-lost"); c.snd("hz-lamp", .4); }, 760); } await c.sleep(1400); c.shut(); if (e.amt) { c.snd(e.hit ? "pay" : "coinBig", .5); if (!e.hit) { const [x, y] = at(e.p); await c.scene.coins(x, y, ...c.plateXY(e.p), 14); } c.cash(e.p, e.amt, "흉가체험"); } await c.sleep(600);
      },
      async cam(e) {
        const row = e.who.slice().sort((a, b) => (a.v || 1e9) - (b.v || 1e9)); c.note(e.won < 0 ? null : e.won, e.won < 0 ? "피자가게 · 아무도 못 찾음" : `프레디를 가장 먼저 찾음 · +${M(e.amt)}`);
        if (e.won >= 0 && !c.short()) { FX().found(art("freddy")); c.snd("hz-slam", .45); await c.sleep(600); } res(`<article class="cs hz cm is-end">${head("프레디의 피자가게", e.won < 0 ? "아무도 못 찾았어요" : `${esc(c.name(e.won))}, 가장 빨랐어요`)}<div class="cm__e"><span>${art("freddy")}</span><ol>${row.map((x) => `<li class="${x.p === e.won ? "is-win" : ""}" style="--c:${c.color(x.p)}"><span>${c.face(x.p)}</span><b>${esc(c.name(x.p))}</b><em>${x.v ? (x.v / 1000).toFixed(2) + "초" : "못 찾음"}</em></li>`).join("")}</ol></div></article>`);
        c.snd(e.won < 0 ? "bad" : "win", .5); await c.sleep(1600); c.shut(); if (e.won >= 0) { c.snd("coin", .5); const [x, y] = at(e.won); await c.scene.coins(x, y, ...c.plateXY(e.won), 14); c.cash(e.won, e.amt, "피자가게"); await c.sleep(600); }
      },
      async skipped(e) { delete P(e).skip; c.note(e.p, "한 차례 쉼 · 디멘터"); c.snd("nope", .5); c.stamp(e.p, "한 차례 쉬어요", "", "red"); await c.sleep(1000); c.plates(); },
      async onedie(e) { delete P(e).one; c.note(e.p, `주사위 하나 · ${e.steps}칸`); c.stamp(e.p, `하나만 · ${e.steps}칸`, "", "red"); await c.sleep(700); },
      async stride(e) { delete P(e).twin; c.note(e.p, `두 배 이동 · ${e.steps}칸`); c.snd("whoosh", .5); c.stamp(e.p, `두 배 · ${e.steps}칸`, "star", "gold"); await c.sleep(700); },
      async veiled(e) { delete P(e).veil; c.note(e.p, `${esc(c.pname(e.t))} 통행료 공짜 · 슬렌더맨`); c.snd("guard", .55); c.stamp(e.p, "통행료 공짜", "shield", "green"); await c.sleep(1000); c.plates(); },
    };
  }
  const WAIT = { hand: "손을 잡을까 고민 중", door: "문 고르는 중", tales: "심야괴담회에서 고르는 중", doll: "인형 돌리는 중", live: "흉가 방송 중" };
  CM.haunt = { has: (k) => k in ASK, ask: (q, c) => ASK[q.k](q, c), watch(q, c) { c.open(phone(c.me.name, false), "is-odd"); return air(c.layer(), q, c, null); }, events, WAIT, art };
})(globalThis);
