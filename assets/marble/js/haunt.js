/**
 * CREW MARBLE — 공포맵의 특별한 칸 화면과 연출: 강령술 · 백룸 · 심야괴담회 · 저주 인형 · 프레디 · 흉가체험. 규칙은 horror.js, 색과 모양은 css/haunt.css(맨 위의 변수 한 곳)
 *   has(k) 이 파일이 여는 창인지 · ask(q, c) 내가 고를 창 · watch(q, c) 상대가 하는 모습(흉가체험만) · events(c) 일어난 일마다의 연출(app.js 의 EV 에 더함) · WAIT 기다리는 사람에게 보일 말
 *   그림은 모두 먹선 SVG(ART). 사용자가 만든 그림이 오면 PIC 에 이름을 적으면 그 그림으로 바뀜(art/haunt/이름.webp)
 * 무서움은 어둠 · 정적 · 하나만 어긋난 것으로. 피 · 잔인한 것 · 붉은 번쩍임 없음, 깜박임은 1초에 한 번까지
 */
(function (root) {
  const CM = root.CM || (root.CM = {}), HZ = CM.horror, K = () => CM.economy.horror, M = (n) => CM.money(n), esc = (v) => String(v).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
  // 강령술의 귀신 그림(scripts/marble/horrorghost.py)과 앉을 자리: 방 그림(1000×500) 안의 [가운데 x, 위 y, 너비]. 사다코는 그림 속 의자가 방의 의자에 겹침
  const SIT = { sadako: [500, 0, 362], hanako: [512, -12, 400], kaonashi: [500, 2, 290], aooni: [492, -12, 374], ryuk: [500, -20, 372], grim: [502, 29, 340], sukuna: [500, 7, 340], rika: [500, -49, 349], beelzebub: [501, -19, 330], mammon: [500, -1, 340], granny: [504, -6, 378], huggy: [502, 13, 344], slender: [500, 5, 335], rush: [500, 30, 262], chucky: [500, 21, 320], ghostface: [505, -5, 359], dementor: [503, 7, 344], demogorgon: [500, 27, 330], valak: [500, -3, 359], pennywise: [484, 26, 344], jason: [500, 16, 344], saja: [500, -7, 359] };
  const PIC = new Set([...Object.keys(SIT), ..."sc-midnight sc-backroom sc-tales sc-doll sc-pizza sc-live sc-scp scp-999 scp-049 scp-096 scp-173 scp-682 door doll live-far live-near freddy-stand freddy-sit freddy-lean freddy-peek freddy-party freddy-bust mascot-elephant mascot-giraffe mascot-crocodile cam-0 cam-1 cam-2 cam-3 cam-4 cam-5 cam-6 cam-7 cam-8 cam-9 cam-10 cam-11".split(" ")]), VER = 3; // 도착한 그림 이름(귀신 말고는 뒤에 적음). sc-… = 장면 배경, cam-0~11 = 감시 화면 방, scp-번호 = 격리 장면
  const src = (n) => `art/haunt/${n}.webp?v=${VER}`, back = (n) => (PIC.has(n) ? `<i class="hz__bg" style="background-image:url(${src(n)})"></i>` : "");

  /* ---------- 먹선 그림 ---------- */
  const svg = (box, body, cls = "") => `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
  const limb = (d, w, fill = "var(--hz-bone)") => `<path d="${d}" stroke="var(--hz-line)" stroke-width="${w + 5}"/><path d="${d}" stroke="${fill}" stroke-width="${w}"/>`;
  const ART = {
    // 탁자 위에 세워 둔 손. 아래에서 올라와 이쪽으로 벌어짐
    // 강령술의 손: 글씨가 가득 적힌 석고 손이 손목에서 꺾여 탁자 위에 서 있고 옆에 촛불(사용자 2027-01-03 이 준 장면의 자세. 글은 우리 것)
    // 강령술의 방: 뒤(방 · 지켜보는 사람들) → 맞은편 빈 의자에 앉을 귀신 → 앞(탁자 · 촛불 · 손). 두 장은 같은 좌표(1000×500)
    room: () => `<svg class="hh__bk" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><image href="art/haunt/room.webp?v=2" width="1000" height="500"/><image class="hh__pp" href="art/haunt/crowd.webp" width="1000" height="500"/></svg>`,
    desk: () => `<svg class="hh__fr" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="hzc"><stop offset="0" stop-color="#ffd875" stop-opacity=".55"/><stop offset="1" stop-color="#ffb83e" stop-opacity="0"/></radialGradient><linearGradient id="hzx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe45c"/><stop offset=".45" stop-color="#f0b429"/><stop offset="1" stop-color="#8a4c12"/></linearGradient><radialGradient id="hzl"><stop offset="0" stop-color="#ffc95f" stop-opacity=".55"/><stop offset="1" stop-color="#ffb43c" stop-opacity="0"/></radialGradient><linearGradient id="hzr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="hzq"><rect x="0" y="0" width="1000" height="90" fill="url(#hzr)"/></mask></defs><clipPath id="hzd"><path d="M215 374.6H607V344Q607 332 631 332Q657 332 658 344V374.6H800L1000 500H0Z"/></clipPath><g class="hh__all"><image href="art/haunt/room.webp?v=2" width="1000" height="500" clip-path="url(#hzd)"/><circle class="hh__gl" cx="631" cy="330" r="150" fill="url(#hzl)"/><g class="hh__g"><image href="art/haunt/hand.webp" x="750" y="212" width="206" height="332"/></g></g><g transform="translate(631 430) scale(.82)"><path class="hh__c" d="M1 -160Q18 -128 13 -116Q7 -103 -1 -104Q-13 -107 -11 -120Q-8 -136 1 -160Z" fill="#ffe9a0" stroke="#ffb93c" stroke-width="2.6"/><circle class="hh__em" cx="1" cy="-112" r="3.4" fill="#ff8a3c"/><path class="hh__sm" d="M1 -116C-7 -142 13 -160 3 -186S15 -226 5 -252" fill="none" stroke="#b9c4c0" stroke-width="3" stroke-linecap="round" opacity="0"/></g></svg>`,
    // 사람보다 조금 길다. 눈은 없음
    figure: () => svg("0 0 220 430", `<defs><linearGradient id="hzf" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#fff"/><stop offset=".98" stop-color="#000"/></linearGradient><mask id="hzm"><rect width="220" height="430" fill="url(#hzf)"/></mask></defs><g mask="url(#hzm)"><g fill="#020506" stroke="var(--hz-edge)" stroke-width="1.6" stroke-linejoin="round"><path d="M84 132Q58 138 52 172Q40 250 44 330Q40 362 48 384L54 356 58 388 64 354 70 380Q72 352 66 334Q66 270 80 214Q78 320 66 430H160Q146 320 144 214Q160 270 158 340Q154 360 160 386L165 358 171 390 176 354 183 372Q184 348 178 330Q182 246 168 170Q162 138 138 132Z"/><path d="M78 76Q70 18 112 16Q154 20 148 82Q156 140 150 190Q146 224 138 236Q140 190 132 150L126 214Q122 232 117 244Q120 190 113 148L104 222Q100 240 95 246Q98 186 92 146L84 196Q80 214 74 222Q68 140 78 76Z" transform="rotate(9 112 120)"/></g><g stroke="var(--hz-edge)" stroke-width="1" fill="none" opacity=".45" transform="rotate(9 112 120)"><path d="M112 18Q92 66 92 146M112 18Q106 76 113 148M112 18Q132 70 132 150M112 18Q82 54 82 130M112 18Q144 60 142 150"/></g><circle cx="121" cy="92" r="2.6" fill="var(--hz-lamp)"/></g>`),
    // 가짜 인형: 귀가 길거나(토끼) 부리가 있음(병아리). 모자가 없음
    // 흉가 복도: 한 점으로 모이는 마루, 끝에 열린 문
    mic: () => svg("0 0 200 220", `<g stroke="var(--hz-line)" stroke-width="3" stroke-linejoin="round"><path d="M70 26Q100 4 130 26V92Q100 112 70 92Z" fill="var(--hz-bone)"/><path d="M58 84Q58 128 100 130Q142 128 142 84" fill="none" stroke="var(--hz-bone)" stroke-width="7"/><path d="M100 130V190" stroke="var(--hz-bone)" stroke-width="8"/><path d="M56 206Q60 188 100 188Q140 188 144 206Z" fill="var(--hz-bone)"/><path d="M70 46H130M70 62H130M70 78H130M86 16V102M100 12V106M114 16V102" stroke-width="2"/></g>`),
  };
  const art = (n) => (PIC.has(n) ? `<img src="${src(n)}" alt="">` : ART[n] ? ART[n]() : ART.figure());
  const seat = (id) => { const v = SIT[id]; return v ? `<div class="gh__f is-pic"><svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><image href="${src(id)}" x="${v[0] - v[2] / 2}" y="${v[1]}" width="${v[2]}" height="${v[2] * 1.5}"/></svg></div>` : `<div class="gh__f">${face(id)}</div>`; };
  const face = (id) => (PIC.has(id) ? art(id) : art("figure"));
  const head = (small, big) => `<header>${small ? `<small>${small}</small>` : ""}<h2>${big}</h2></header>`;
  const now = () => performance.now(), FX = () => CM.hauntfx;

  /* ---------- 내가 고를 창 ---------- */
  // c = { open, layer(), snd, act, tell, pick(말) 칸 고르기로, me { name, seat, cash } }
  const ASK = {
    hand(q, c) {
      const g = q.see && HZ.GHOSTS[q.see]; c.open(`<article class="cs hz hh"><div class="hh__s">${ART.room()}${ART.desk()}</div>${head("강령술", "손을 잡으면<br>누군가 들어와요")}${g ? `<p class="hh__o"><small>점술가의 눈에 보인 것</small><b>${g[0]}</b>${g[2]}</p>` : ""}<div class="hz__b"><button class="bt ps" data-hz="no">그냥 지나가기</button><button class="bt bt--go ps" data-hz="ok">손 잡기</button></div></article>`, "is-odd");
      tap(c, { no: () => c.act({ k: "hand", no: 1 }), ok: (b) => { const h = b.closest(".hh"); h.classList.add("is-held"); c.snd("hz-breath", .6); c.buzz(18); setTimeout(() => c.act({ k: "hand" }), 420); } });
    },
    door(q, c) {
      c.open(rooms(q.n, q.first ? "백룸" : `백룸 · ${q.nth}번째`, "나가는 문은 하나", { btn: true, foot: q.first ? "" : `<div class="hz__b"><button class="bt ps" data-hz="pay" ${c.me.cash < q.fee ? "disabled" : ""}>${M(q.fee)} 내고 나가기</button></div>` }), "is-odd");
      tap(c, { pay: () => c.act({ k: "door", pay: 1 }), door: (b) => { b.classList.add("is-hit"); c.snd("hz-handle", .7); c.buzz(12); setTimeout(() => c.act({ k: "door", pick: +b.dataset.n }), 260); } });
    },
    tales(q, c) {
      if (q.ride) return c.pick();
      c.open(`<article class="cs hz tl">${back("sc-tales")}${head("심야괴담회", "둘 중 하나만 고를 수 있어요")}<div class="tl__c"><button class="ps" data-hz="prize"><span>${art("mic")}</span><b>상금 받기</b><strong>+${M(q.jar || 0)}</strong></button><button class="ps" data-hz="go"><span class="tl__d"><i></i></span><b>괴담 속으로</b><strong>땅이나 SCP 한 곳</strong></button></div></article>`, "is-odd");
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
  const rooms = (n, small, big, o = {}) => `<article class="cs hz dr">${back("sc-backroom")}${head(small, big)}<div class="dr__r" style="--n:${n}">${Array.from({ length: n }, (_, i) => `<${o.btn ? `button data-hz="door" data-n="${i}" aria-label="${i + 1}번 문"` : "span"} class="dr__d"><i class="dr__in"></i><i class="dr__l"></i></${o.btn ? "button" : "span"}>`).join("")}</div>${o.foot || ""}</article>`;

  /* ---------- 저주 인형: 둘러앉은 사람들 가운데에서 도는 인형 ---------- */
  function ring(seats, c, foot = "", sub = "") { const n = seats.length; return `<article class="cs hz dl">${back("sc-doll")}${head("저주 인형", sub)}<div class="dl__t"><i class="dl__g"></i><span class="dl__d">${art("doll")}</span>${seats.map((k, i) => `<div class="dl__p" data-i="${i}" style="--a:${(360 / n) * i + 90 + (n % 2 ? 0 : 180 / n)}deg;${k < 0 ? "" : `--c:${c.color(k)}`}">${k < 0 ? `<span class="dl__e"></span><b>빈자리</b>` : `<span>${c.face(k)}</span><b>${esc(c.name(k))}</b>`}</div>`).join("")}</div>${foot}</article>`; }

  /* ---------- 흉가체험: 켜 둘수록 후원금이 쌓임 ---------- */
  const phone = (who, mine) => `<article class="cs hz lv"><div class="lv__v">${art("sc-live")}<i class="lv__a">${art("live-far")}</i><i class="lv__f">${art("live-near")}</i><i class="lv__n"></i></div><header><em><i></i>LIVE</em><small>${esc(who)}의 흉가체험</small><small class="lv__w"></small></header><div class="lv__m"><small>후원금</small><strong>0</strong></div><ul class="lv__c"></ul>${mine ? `<button class="lv__b ps" data-hz="off"><i></i>방송 끄기</button>` : ""}</article>`;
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
  const wall = (seed, who) => `<article class="cs hz cm">${back("sc-pizza")}${head(who ? `${esc(who)} 차례` : "프레디의 피자가게", "모자 쓴 곰을 먼저 찾기")}<div class="cm__g">${HZ.scan(seed).rooms.map((r, i) => `<button class="cm__c" data-i="${i}" aria-label="${HZ.ROOMS[r]}" style="--x:${(r * 37) % 100}%;--s:${r % 3}"><i class="cm__r${PIC.has("cam-" + r) ? ` is-pic" style="background-image:url(${src("cam-" + r)})` : ""}"></i><span></span><small>CAM ${i + 1} ${HZ.ROOMS[r]}</small></button>`).join("")}</div><div class="cm__i"><span>${art("freddy-bust")}</span><b>이 얼굴이에요</b></div></article>`;
  function guard(box, q, c, done) {
    const el = box.querySelector(".cm"), m = HZ.scan(q.seed), cells = [...el.querySelectorAll(".cm__c")], all = [{ at: m.at, ms: m.ms, id: "freddy" }, ...m.fakes.map((f, i) => ({ ...f, n: i, id: "fake" }))].sort((a, b) => a.ms - b.ms); let t0 = 0, lock = 0, over = false;
    const PEEK = ["커튼 뒤", "환풍구"], MAS = ["elephant", "giraffe", "crocodile"], look = (x) => (x.id !== "freddy" ? "mascot-" + MAS[(q.seed + x.n) % 3] : PEEK.includes(HZ.ROOMS[m.rooms[x.at]]) ? "freddy-peek" : "freddy-" + ["stand", "sit", "lean", "party"][q.seed % 4]); // 프레디의 자세 · 가짜 인형은 씨앗에서 정해 어느 기기나 같음
    const show = (x) => { const e = cells[x.at], s = e.querySelector("span"); e.classList.add("is-blip"); setTimeout(() => e.classList.remove("is-blip"), 260); const n = look(x); s.className = "is-" + n; s.innerHTML = art(n); e.dataset.who = x.id; c.snd("tick", .25, .6); };
    const fin = (v) => { if (over) return; over = true; done(v); };
    cells.forEach((e) => e.addEventListener("pointerdown", (ev) => {
      ev.preventDefault(); const t = now(); if (!t0 || over || t < lock) return;
      if (e.dataset.who === "freddy") { e.classList.add("is-hit"); c.snd("good", .55); c.buzz(25); const v = Math.max(1, t - t0 - m.ms); setTimeout(() => fin(v), 420); over = false; lock = Infinity; } else { lock = t + 900; e.classList.add("is-miss"); c.snd("nope", .4); c.buzz(8); setTimeout(() => e.classList.remove("is-miss"), 900); }
    }));
    setTimeout(() => { if (!el.isConnected) return; el.classList.add("is-on"); c.snd("hz-lamp", .5); t0 = now(); (function go() { if (!el.isConnected || over) return; const t = now() - t0; while (all.length && all[0].ms <= t) show(all.shift()); if (t > K().cam.sec * 1000 && lock !== Infinity) return fin(0); requestAnimationFrame(go); })(); }, 1500);
    return { end: () => { over = true; } };
  }

  const HOW = Object.fromEntries([["hang", "grim huggy dementor demogorgon sukuna"], ["feet", "sadako slender jason ghostface kaonashi granny valak rika"]].flatMap(([k, v]) => v.split(" ").map((id) => [id, k])));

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
        const s = scene(`<div class="gh__k">${ART.room()}${none ? "" : seat(e.id)}${ART.desk()}</div><div class="gh__t"><small>${none ? "" : esc(g[1])}</small><b>${g[0]}</b><p>${g[2]}</p></div>`, `gh is-seance ${none ? "is-none" : g[3] < 0 ? "is-bad" : g[3] > 0 ? "is-good" : ""}`); if (!none) s.b.dataset.how = HOW[e.id] || "rush";
        // 손과 촛불 → 불이 꺼짐 → 아무것도 안 보이는 틈, 숨소리 → 귀신과 이름. 나오는 모습 셋: rush 스윽 · hang 위에서 내려옴 · feet 발소리마다 가까이(HOW). 코앞에 튀어나오는 얼굴 · 비명은 넣지 않음(사용자 2027-01-03 「강령술 너무 무섭게 연출하지 마」). 빈손도 불이 꺼질 때까지는 똑같아서 미리 알 수 없음
        const how = none ? "none" : HOW[e.id] || "rush", calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cls = s.b.classList;
        CM.sound.hush(true); c.snd("hz-whisper", .5); await c.sleep(340); cls.add("is-dark"); c.snd("hz-blow", .7); await c.sleep(200); c.snd(how === "feet" ? "hz-feet" : how === "hang" ? "hz-crack" : "hz-behind", .8);
        if (none) { await c.sleep(820); cls.remove("is-dark"); cls.add("is-in"); c.snd("hz-slam", .55); c.buzz(40); await c.sleep(1100); }
        else {
          if (how === "feet" && !calm) { cls.add("is-far"); await c.sleep(330); cls.replace("is-far", "is-near"); await c.sleep(270); cls.remove("is-near"); await c.sleep(110); } else await c.sleep(how === "hang" ? 520 : 440);
          c.snd("hz-ghost", .5); c.buzz(25);
          cls.remove("is-dark"); cls.add("is-in"); await c.sleep(1480);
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
      async tale(e) { const p = CM.places.get(CM.engine.idOf(e.t)); c.note(e.p, `${e.ride ? "사자보이즈" : "심야괴담회"} · ${esc(c.pname(e.t))}`); c.snd("hz-far", .45); if (c.short()) return; const s = scene(`${back("sc-tales")}<div class="gh__c">${FX().CANDLE}</div><div class="gh__t is-tale"><b>${esc(c.pname(e.t))}</b><p>${esc(p.mark || "")}</p></div>`, "gh is-in is-word is-tell"); await c.sleep(520); s.b.classList.add("is-blown"); c.snd("hz-breath", .6); await c.sleep(1380); s.end(); await c.sleep(150); },
      async jar(e) { c.D().jar = e.jar; c.note(e.p, `심야괴담회 상금 ${M(e.amt)}`); c.snd("gold", .5); const [x, y] = at(e.p); c.scene.burst(x, y, "#e3ea9c"); if (c.short()) await c.shout("괴담 상금", { sub: `+${M(e.amt)}`, ms: 900 }); else { const s = scene(`${back("sc-tales")}<div class="gh__c">${FX().CANDLE}</div><div class="gh__t is-tale"><small>심야괴담회</small><b>괴담 상금</b><p>+${M(e.amt)}</p></div>`, "gh is-in is-word is-tell is-prize"); c.snd("hz-note", .5); await c.sleep(1250); s.end(); } await c.scene.coins(x, y, ...c.plateXY(e.p), 16); c.cash(e.p, e.amt, "상금"); await c.sleep(600); },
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
        if (e.won >= 0 && !c.short()) { FX().found(art("freddy-bust")); c.snd("hz-slam", .45); await c.sleep(600); } res(`<article class="cs hz cm is-end">${head("프레디의 피자가게", e.won < 0 ? "아무도 못 찾았어요" : `${esc(c.name(e.won))}, 가장 빨랐어요`)}<div class="cm__e"><span>${art("freddy-bust")}</span><ol>${row.map((x) => `<li class="${x.p === e.won ? "is-win" : ""}" style="--c:${c.color(x.p)}"><span>${c.face(x.p)}</span><b>${esc(c.name(x.p))}</b><em>${x.v ? (x.v / 1000).toFixed(2) + "초" : "못 찾음"}</em></li>`).join("")}</ol></div></article>`);
        c.snd(e.won < 0 ? "bad" : "win", .5); await c.sleep(1600); c.shut(); if (e.won >= 0) { c.snd("coin", .5); const [x, y] = at(e.won); await c.scene.coins(x, y, ...c.plateXY(e.won), 14); c.cash(e.won, e.amt, "피자가게"); await c.sleep(600); }
      },
      async skipped(e) { delete P(e).skip; c.note(e.p, "한 차례 쉼 · 디멘터"); c.snd("nope", .5); c.stamp(e.p, "한 차례 쉬어요", "", "red"); await c.sleep(1000); c.plates(); },
      async onedie(e) { delete P(e).one; c.note(e.p, `주사위 하나 · ${e.steps}칸`); c.stamp(e.p, `하나만 · ${e.steps}칸`, "", "red"); await c.sleep(700); },
      async stride(e) { delete P(e).twin; c.note(e.p, `두 배 이동 · ${e.steps}칸`); c.snd("whoosh", .5); c.stamp(e.p, `두 배 · ${e.steps}칸`, "star", "gold"); await c.sleep(700); },
      async veiled(e) { delete P(e).veil; c.note(e.p, `${esc(c.pname(e.t))} 통행료 공짜 · 슬렌더맨`); c.snd("guard", .55); c.stamp(e.p, "통행료 공짜", "shield", "green"); await c.sleep(1000); c.plates(); },
    };
  }
  const WAIT = { hand: "손을 잡을까 고민 중", door: "문 고르는 중", tales: "심야괴담회에서 고르는 중", doll: "인형 돌리는 중", live: "흉가 방송 중" };
  CM.haunt = { has: (k) => k in ASK, ask: (q, c) => ASK[q.k](q, c), watch(q, c) { c.open(phone(c.me.name, false), "is-odd"); return air(c.layer(), q, c, null); }, events, WAIT, art, PIC, src };
})(globalThis);
