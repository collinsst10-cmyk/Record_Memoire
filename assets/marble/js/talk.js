/**
 * CREW MARBLE — 말풍선: 내 현황판의 얼굴을 누르면 짧은 말이 뜨고, 하나를 누르면 얼굴 옆에 말풍선으로 모두에게 보임
 *   (사용자 2026-12-29 「음성대화를 못하는경우에도 간단한 의사소통은 할 수 있게. 캐릭터 얼굴 누르면 여러가지 뜨고」 「이모티콘은 빼고. 일반, 놀리기, 응원하기」 「이 게임에서 느끼는 감정들을 표현할 수 있어야」 「속상함」 「대박 나면 기분좋은것도」 — 이모티콘을 다시 넣지 말 것)
 *  at     현황판을 고칠 때마다 app.js 가 부름: 내 얼굴에 누르는 자리(.tk)를 얹음. 없는 자리(-1)면 떼어 냄
 *  toggle 고르는 판 열고 닫기   show 말풍선 띄우기(모르는 이름이면 아무 일도 없음)
 * 보내는 것은 net.js 의 talk — 게임 상태 · 판정 서버를 거치지 않고, 저장하지 않음(사람마다 마지막 하나만). 팀에게만 보내는 빠른 신호는 team-ui.js 그대로
 * 말을 바꾸거나 늘릴 때는 아래 SETS 만. 이름(key)은 영어 소문자 2~8자(database.rules.json), 겹치지 않게. 놀리기는 손님과도 하니 기분 상하지 않는 말로. 모양은 css/talk.css
 */
(function (root) {
  const CM = root.CM, D = document, GAP = 1800; // 이어 보내기까지 쉬는 시간(규칙은 1.5초)
  const SETS = {
    plain: ["일반", { hi: "안녕!", thanks: "고마워", sorry: "미안해", okay: "좋아!", nope: "싫어!", good: "좋은데?", close: "아깝다!", wait: "잠깐만!", slowly: "천천히 해", yours: "네 차례야", soon: "금방 올게", again: "한 판 더?" }],
    joy: ["기쁨", { jackpot: "대박 났다!", yay: "신난다!", feelgood: "기분 최고!", rich: "나 부자다!", mycity: "드디어 내 땅!", asplan: "계획대로야", works: "이게 되네?", luckyme: "오늘 운 좋네", saved: "살았다!", comeback: "역전이다!", dance: "춤추고 싶어", bestday: "최고의 날!" }],
    sad: ["속상함", { upset: "속상해", cry: "울고 싶다", whyme: "왜 나만?", doomed: "망했다", broke: "돈이 없어", mymoney: "내 돈 어디 갔어", lostcity: "내 땅 돌려줘", unfair: "너무해!", regret: "그때 살걸", mercy: "한 번만 봐줘", comfort: "위로해 줘", hatedice: "주사위 미워" }],
    wow: ["놀람", { gasp: "헉!", wow: "우와!", noway: "말도 안 돼", forreal: "진짜야?", howmuch: "얼마라고?", double: "또 더블이야?", onehit: "한 방이네", chills: "소름이야", eyes: "내 눈을 의심해", sudden: "갑자기?", twist: "이런 반전이!", respect: "인정!" }],
    tense: ["긴장", { shaking: "떨린다", please: "제발!", notthere: "거기만은 안 돼", scared: "무서워", heart: "심장 터지겠다", help: "살려 줘~", danger: "나 위험해", cantlook: "못 보겠어", onemore: "한 칸만 더!", thinking: "고민되네", careful: "조심해야지", focus: "집중하자" }],
    tease: ["놀리기", { welcome: "어서 와~", back: "또 왔어?", mine: "거기 내 땅인데", toll: "통행료 고마워", wallet: "지갑 괜찮아?", really: "그걸 산다고?", nervous: "긴장했어?", dice: "주사위 탓이지?", ahead: "내가 앞서는데?", pricey: "여기 좀 비싸", plan: "속셈 다 보여", caught: "딱 걸렸네" }],
    cheer: ["응원하기", { cando: "할 수 있어!", notyet: "아직 몰라", turnit: "역전 가자!", next: "다음엔 될 거야", doing: "잘하고 있어", nice: "멋진 수였어", congrats: "축하해!", hold: "조금만 버텨!", almost: "거의 다 왔어", calm: "침착하게!", lucky: "운이 따르네", believe: "너라면 되지" }],
  };
  const WORDS = Object.assign({}, ...Object.values(SETS).map((x) => x[1])), kindOf = (id) => Object.keys(SETS).find((k) => id in SETS[k][1]);
  // 말할 때 얼굴도 함께 움직임
  const MOVE = {
    plain: [{ translate: "0 0" }, { translate: "0 -6%" }, { translate: "0 0" }],
    tease: [{ rotate: "0deg" }, { rotate: "-6deg" }, { rotate: "6deg" }, { rotate: "-4deg" }, { rotate: "0deg" }],
    cheer: [{ translate: "0 0" }, { translate: "0 -9%" }, { translate: "0 0" }, { translate: "0 -6%" }, { translate: "0 0" }],
    joy: [{ translate: "0 0" }, { translate: "0 -12%", rotate: "-5deg" }, { translate: "0 0" }, { translate: "0 -12%", rotate: "5deg" }, { translate: "0 0" }],
    sad: [{ translate: "0 0", rotate: "0deg" }, { translate: "0 7%", rotate: "-5deg", offset: .35 }, { translate: "0 7%", rotate: "-5deg", offset: .7 }, { translate: "0 0", rotate: "0deg" }],
    wow: [{ scale: 1 }, { scale: 1.14 }, { scale: 1.08 }, { scale: 1 }],
    tense: [{ translate: "0 0" }, { translate: "-3% 0" }, { translate: "3% 0" }, { translate: "-3% 0" }, { translate: "3% 0" }, { translate: "-2% 0" }, { translate: "0 0" }],
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const MARK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7.5L6.5 21.5V17H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/><circle cx="7.5" cy="10.5" r="1.5"/><circle cx="12" cy="10.5" r="1.5"/><circle cx="16.5" cy="10.5" r="1.5"/></svg>`;
  let me = -1, send = null, btn = null, box = null, last = 0, timer = 0, tab = localStorage.getItem("cm.talk"); if (!SETS[tab]) tab = "plain"; // 마지막에 고른 종류를 기억
  const plate = (k) => D.querySelector(`#plates .hp[data-k="${k}"]`);

  function at(seat, f) {
    send = f; if (seat === me && btn && btn.isConnected) return; if (btn) btn.remove(); btn = null; close(); me = seat; const el = seat >= 0 && plate(seat); if (!el) return;
    btn = D.createElement("button"); btn.className = "tk"; btn.type = "button"; btn.setAttribute("aria-label", "말풍선 보내기"); btn.setAttribute("aria-expanded", "false"); btn.innerHTML = MARK; el.querySelector(".hp__o").append(btn);
  }
  /* 얼굴 옆 자리: 아래쪽 현황판은 얼굴 위, 위쪽 현황판은 얼굴 아래. 화면 끝에 맞춤 */
  function place(el, k) {
    const r = plate(k).querySelector(".hp__f").getBoundingClientRect(), up = r.top > innerHeight / 2, right = r.left > innerWidth / 2, s = el.style;
    el.classList.add(up ? "is-up" : "is-down", right ? "is-right" : "is-left"); s[up ? "bottom" : "top"] = (up ? innerHeight - r.top + 6 : r.bottom + 14) + "px";
    s[right ? "right" : "left"] = Math.max(8, right ? innerWidth - r.right : r.left) + "px"; s.setProperty("--tail", Math.round(r.width / 2) + "px");
  }
  function toggle() {
    if (box) { close(); return true; } if (me < 0 || !plate(me)) return false;
    CM.sound.play("open", .4); box = D.createElement("div"); box.className = "tkp"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "말풍선 고르기");
    draw();
    const rest = last + GAP - Date.now(); if (rest > 0) { box.classList.add("is-rest"); timer = setTimeout(() => box && box.classList.remove("is-rest"), rest); }
    box.addEventListener("click", (e) => { e.stopPropagation(); const t = e.target.closest("[data-tab]"); if (t) { tab = t.dataset.tab; localStorage.setItem("cm.talk", tab); CM.sound.play("tap", .4); draw(); return box.querySelector(`[data-tab="${tab}"]`).focus({ preventScroll: true }); } const b = e.target.closest("[data-say]"); if (b && Date.now() - last >= GAP) say(b.dataset.say); }); // 게임의 단추 처리(app.js)로 넘기지 않음
    D.body.append(box); place(box, me); btn.setAttribute("aria-expanded", "true"); return true;
  }
  function draw() { // 위: 종류 · 아래: 그 종류의 말
    box.innerHTML = `<div class="tkp__t">${Object.entries(SETS).map(([k, x]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${x[0]}</button>`).join("")}</div><div class="tkp__w">${Object.entries(SETS[tab][1]).map(([k, t]) => `<button type="button" data-say="${k}">${t}</button>`).join("")}</div>`;
  }
  function close() { clearTimeout(timer); if (box) box.remove(); box = null; if (btn) btn.setAttribute("aria-expanded", "false"); }
  function say(id) { last = Date.now(); close(); show(me, id); if (send) send(id); }

  function show(k, id) {
    const el = plate(k); if (!el || D.getElementById("hud").hidden || !Object.hasOwn(WORDS, id)) return false;
    D.querySelectorAll(`.tkb[data-k="${k}"]`).forEach((x) => x.remove()); const b = D.createElement("div"); b.className = "tkb"; b.dataset.k = k; b.setAttribute("role", "status");
    b.textContent = WORDS[id];
    D.body.append(b); place(b, k); CM.sound.play("signal", .5); setTimeout(() => b.classList.add("is-out"), 2900); setTimeout(() => b.remove(), 3150);
    const im = el.querySelector(".hp__f img"); if (im && !still.matches) im.animate(MOVE[kindOf(id)], { duration: 700, easing: "ease-in-out" });
    return true;
  }
  const clear = () => { close(); D.querySelectorAll(".tkb").forEach((x) => x.remove()); };
  D.addEventListener("pointerdown", (e) => { if (box && !box.contains(e.target) && !D.elementsFromPoint(e.clientX, e.clientY).includes(btn)) close(); }, true);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && box) { e.stopPropagation(); close(); btn.focus(); } }, true); addEventListener("resize", clear);
  CM.talk = { at, toggle, show, clear, SETS };
})(globalThis);
