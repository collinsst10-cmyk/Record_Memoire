/**
 * CREW MARBLE — 온라인 대기실 화면과 경기 중 알림 띠. 판정은 모두 서버(functions/marble/room.js), 여기는 보여 주고 보내기만
 *   draw(o, 방, 접속) 대기실 · live(o, 방) 경기 중 띠(대신 두는 중 · 그만두기 묻기 · 방장 이어받기) · wait(o, 방 번호, 그만) 방장이 받아 주기를 기다림
 *   대기실: 머리 [나가기 · 맵 이름표(방장은 누르면 맵 고르기) · 방 번호와 초대] / 자리 넷 / [시간과 편(방장은 누르면 설정) · 음성 · 지금 할 일 · 시작]. 배경과 캐릭터는 고른 맵 것(2027-01-02 「용원맵 … 방 입장했을때의 uiux 개선하고 싶음」)
 *   o = { net, show, home, send(보낼 것), toast, exit, char(캐릭터 고르기), map(맵 고르기), name(자리) }
 */
(function (root) {
  const CM = root.CM, esc = CM.cards.esc, A = CM.assets, U = CM.rulesUI, TU = CM.teamUI, X = CM.crewUI, color = (k) => A.SEATS[k].color;
  const link = (code, key) => location.origin + location.pathname + "?room=" + code + (key ? "&key=" + key : ""); // 열쇠가 든 링크는 별명만 적으면 바로 들어옴
  async function invite(code, toast, key) {
    const url = link(code, key); if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { return await navigator.share({ title: "CREW MARBLE", text: key ? "CREW MARBLE 같이 해요. 별명만 적으면 들어와요." : `CREW MARBLE 같이 해요. 방 번호 ${code}`, url }); } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); toast("초대 링크를 복사했어요. 받은 사람은 별명만 적으면 들어와요."); } catch (e) { toast(key ? "링크를 복사하지 못했어요. 다시 눌러 주세요." : "방 번호 " + code + " 를 알려 주세요."); }
  }
  const seg = (k, a, v) => `<div class="sg" data-set="${k}">${a.map(([x, t]) => `<button data-v="${x}" aria-pressed="${String(x) === String(v)}">${t}</button>`).join("")}</div>`;

  /* ---------- 대기실 ---------- */
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, SWAP = svg("M4 8h15l-4-4M20 16H5l4 4"), PLUS = svg("M12 5v14M5 12h14"), SHARE = svg("M12 15V4M8 7.5 12 3.5l4 4M5 12v7.5h14V12"), BACK = svg("M15 5l-7 7 7 7"), EDIT = svg("M9 5l7 7-7 7"), CHECK = svg("M5 12.500l4.500 4.500L19 7.500"), COM = svg("M4 5.500h16v10.500H4zM9 20h6M12 16v4");
  const GEAR = svg("M4 7h9M19 7h1M4 17h1M11 17h9M13 4.500v5h3v-5zM5 14.500v5h3v-5z");
  const SHAPE = ["architect", "investor", "strategist", "traveler"]; // 아직 고르지 않은 자리에 비치는 그림자
  // 맵마다의 그림과 소개: pic 미니어처 셋 [뒤 왼쪽, 뒤 오른쪽, 앞 가운데] — 앞 가운데 것은 대기실의 맵 이름표에도 섬 · say 맵 고르기의 한 줄 소개. 소개에 나오는 곳을 그대로 그림으로 세울 것(사용자 2027-01-02 「맵에 대한 간단한 설명과 그림은 거기에 맞게 보여줘야함」)
  //   배경은 lobby.css 의 --pic(맵 아이디마다 한 줄). 새 맵은 두 곳에 한 줄씩, 없으면 세계 여행의 배경에 그림 없이 maps.js 의 note 로
  const ROOM = {
    world: { pic: ["new-york", "london", "paris"], say: "파리, 뉴욕, 런던 같은 세계 도시를 사며 돌아요" },
    yongwon: { pic: ["cu", "daiso", "yw-school"], say: "용원초에서 출발해 CU, 다이소 같은 가게를 사요" },
  }, mini = (id) => `<img src="${A.mini(id).src}" alt="">`, pics = (m) => (ROOM[m] ? ROOM[m].pic.map(mini).join("") : ""), count = (m) => CM.maps.info(m).sides.reduce((n, x) => n + x.tiles.length, 0) + "칸";
  let open = false, fresh = false, sure = "", tSure = 0, again = () => {}; // open 게임 설정 창(방장) · sure 내보내기를 한 번 누른 사람(잘못 눌러 바로 나가지 않게 두 번)
  // 캐릭터 한 줄: 이름 아래에 능력(용원이면 동아리). 부르기 전에 그 방의 맵으로 바꿔 둘 것(draw)
  const two = (b, small) => `<span><b>${b}</b>${small ? `<small>${small}</small>` : ""}</span>`, job = (x) => { const c = x.char && CM.characters.of(x.char); return c ? X.icon(x.char) + two(c.name, c.ability) : x.any ? two("랜덤", "시작하면 알려 줘요") : two("고르는 중", "안 고르면 랜덤"); };
  // 자리 하나 = 세로 카드: 위에 상태 · 편 · 내보내기, 가운데 캐릭터 전신, 아래 이름과 단추 한 줄(네 자리가 같은 높이)
  function seat(r, h, k, host, me) {
    const x = r.seats[k], team = r.opt.team, cls = `lb__s${team ? TU.side(k % 2) : ""}`, side = team ? TU.badge(k % 2) : "", at = `style="--c:${color(k)}"`;
    const body = (id, no) => `<span class="lb__p${no ? " is-shape" : ""}"><img src="${A.full(id) || A.portrait(id)}" alt="">${x && no ? "<b>?</b>" : ""}</span>`;
    if (!x) return `<div class="${cls} is-empty" ${at}>${body(SHAPE[k], true)}<div class="lb__k">${side}</div><div class="lb__e">${host ? `${k === r.seats.indexOf(null) ? `<button data-invite>${SHARE}친구 초대</button>` : ""}<button data-com="${k}">${COM}컴퓨터 넣기</button>` : `<span>빈자리</span>`}</div></div>`;
    const mine = x.uid === me, on = x.com || h[x.uid], ok = on && x.ready && x.uid !== r.host, st = x.com ? "<em>컴퓨터</em>" : !on ? `<em class="is-off">연결 끊김</em>` : x.uid === r.host ? "<em>방장</em>" : ok ? `<em class="is-ok">${CHECK}준비 완료</em>` : `<em class="is-no">준비 전</em>`;
    const act = x.com ? (host ? `<button class="lb__a" data-com="${k}" aria-label="난이도 바꾸기">${two(U.levelName(x.com), "난이도")}${SWAP}</button>` : `<span class="lb__a">${two(U.levelName(x.com), "난이도")}</span>`)
      : mine ? `<button class="lb__a${x.char || x.any ? "" : " is-pick"}" id="lChar">${x.char || x.any ? job(x) : two("캐릭터 고르기")}${EDIT}</button>` : `<span class="lb__a">${job(x)}</span>`;
    const id = x.uid || "com" + k, ask = sure === id;
    return `<div class="${cls}${mine ? " is-me" : ""}${ok ? " is-go" : ""}" ${at}>${body(x.char || SHAPE[k], !x.char)}<div class="lb__k">${st}${side}</div>${x.uid ? CM.voice.seat(k) : ""}${host && !mine ? `<button class="kick${ask ? " is-sure" : ""}" data-kick="${k}" data-who="${esc(id)}" aria-label="${esc(x.name)} 내보내기">${ask ? "내보내기" : "×"}</button>` : ""}${team && host ? `<button class="lb__sw" data-side="${k}" aria-label="편 바꾸기">${SWAP}</button>` : ""}<div class="lb__b"><b>${mine ? "<i>나</i>" : ""}${esc(x.name)}</b>${act}</div></div>`;
  }
  // 게임 설정(방장): 시간 · 편. 아래 줄의 단추를 누르면 열림
  const TEAM = [["0", "개인전"], ["1", "2:2 팀전"]];
  const setup = (r) => `<div class="lb__d${fresh ? " is-new" : ""}" data-shut><div class="lb__v" role="dialog" aria-label="게임 설정"><h2>게임 설정</h2><button class="lb__z" data-shut aria-label="닫기">×</button>
      <div class="lb__r"><span>시간</span>${seg("mode", Object.entries(U.MODES), r.opt.mode)}</div><div class="lb__r"><span>편</span>${seg("team", TEAM, r.opt.team ? "1" : "0")}</div>${r.seats.some((x) => x && x.ready) ? "<p>바꾸면 준비를 다시 눌러야 해요</p>" : ""}</div></div>`;
  // 맵 고르기: 따로 한 화면(사용자 2027-01-02 「맵 고르기가 따로 있으면 좋겠다」). 방을 만들기 전과 대기실의 맵 이름표에서 같은 화면을 씀. 맵이 늘면 카드가 저절로 한 칸 늘어남(maps.js 의 ids)
  //   o = { show, sel, back, done(맵 아이디) }
  function maps(o) {
    let sel = CM.maps.pick(o.sel); const go = () => CM.maps.info(sel).name + (/[가-힣]$/.test(CM.maps.info(sel).name) ? ((c) => (c && c !== 8 ? "으로" : "로"))((CM.maps.info(sel).name.slice(-1).charCodeAt(0) - 0xac00) % 28) : "로") + " 결정";
    o.show(`<section class="st lb lb--r lb--m" data-map="${sel}"><header><button class="lb__x" data-back>${BACK}뒤로</button><h2>어느 맵에서 놀까요?</h2></header>
      <div class="lb__ms">${CM.maps.ids.map((k) => { const m = CM.maps.info(k); return `<button data-v="${k}" data-map="${k}" aria-pressed="${k === sel}"><i>${pics(k)}</i><b>${m.name}<em>${count(k)}</em></b><small>${ROOM[k] ? ROOM[k].say : m.note}</small></button>`; }).join("")}</div>
      <footer><button class="bt bt--go" data-ok>${go()}</button></footer></section>`);
    const box = document.querySelector(".lb--m"), all = box.querySelectorAll("[data-v]"), ok = box.querySelector("[data-ok]");
    all.forEach((b) => { b.onclick = () => { sel = b.dataset.v; box.dataset.map = sel; all.forEach((x) => x.setAttribute("aria-pressed", x === b)); ok.textContent = go(); }; }); box.querySelector("[data-back]").onclick = o.back; ok.onclick = () => done();
    const done = () => o.done(sel);
  }
  // 시작하지 못하는 까닭(없으면 빈 글자)
  function why(r) {
    const s = r.seats.filter(Boolean); if (r.opt.team && s.length !== 4) return `팀전은 네 명이 필요해요 (${s.length}/4)`; if (s.length < 2) return "친구를 초대하거나 컴퓨터를 넣어 주세요";
    const no = s.filter((x) => x.uid && x.uid !== r.host && !x.ready); return no.length ? `${no.map((x) => x.name).join(", ")} 님의 준비를 기다려요` : "";
  }
  // 들어옴 · 나감 · 준비 · 들어오고 싶어 하는 사람(방장) — 앞서 그린 방과 견주어 소리 하나만
  let last = null; const hear = (r, host) => {
    const now = { code: r.code, in: r.seats.map((x) => (x ? x.uid || "com" : "")), ok: r.seats.map((x) => !!(x && x.ready)), wait: (r.wait || []).length }, a = last; last = now; if (!a || a.code !== r.code || !CM.sound) return;
    const some = (f) => now.in.some((_, k) => f(k)), k = now.wait > a.wait && host ? "knock" : now.in.filter(Boolean).length > a.in.filter(Boolean).length ? "join" : now.in.filter(Boolean).length < a.in.filter(Boolean).length ? "leave" : some((i) => now.ok[i] && !a.ok[i] && now.in[i] === a.in[i]) ? "ready" : ""; if (k) CM.sound.play(k, .55);
  };
  function draw(o, r, h) {
    CM.maps.use(r.opt.map); // 그 맵의 캐릭터(용원이면 동아리) · 낱말로 보여 줌
    hear(r, o.net.host); again = () => draw(o, r, h);
    const net = o.net, host = net.host, me = r.seats[net.mine], stop = why(r), gone = !host && !h[r.host], wait = r.wait || [], map = CM.maps.pick(r.opt.map), info = CM.maps.info(map); if (!host) open = false;
    const word = gone ? "방장의 연결이 끊겼어요" : host ? stop || "모두 준비됐어요" : me.ready ? stop || "방장이 시작하기를 기다려요" : "준비되면 눌러 주세요", v = wait[0], team = r.opt.team;
    const ask = v ? `<p class="lb__w"><span><b>${esc(v.name)}</b> 님이 들어오고 싶어 해요${wait.length > 1 ? ` <small>+${wait.length - 1}</small>` : ""}</span>${host ? `<button class="bt" data-no="${esc(v.uid)}">거절</button><button class="bt" data-yes="${esc(v.uid)}">받기</button>` : ""}</p>` : "";
    const plate = `<i>${ROOM[map] ? mini(ROOM[map].pic[2]) : ""}</i><span><small>${count(map)} 맵</small><b>${info.name}</b></span>`, rule = `${U.MODES[r.opt.mode] || ""} · ${TEAM[team ? 1 : 0][1]}`;
    const html = `<header><button class="lb__x" id="lOut">${BACK}나가기</button>${host ? `<button class="lb__m" id="lMap" aria-label="맵 바꾸기">${plate}<em>${SWAP}바꾸기</em></button>` : `<div class="lb__m">${plate}</div>`}<div class="lb__c"><span><small>방 번호</small><b class="lb__n">${r.code.slice(0, 3)} ${r.code.slice(3)}</b></span><button id="lInvite">${SHARE}초대</button></div></header>
      <div class="lb__g${team ? " is-team" : ""}">${(team ? [0, 2, 1, 3] : [0, 1, 2, 3]).map((k) => seat(r, h, k, host, net.uid)).join("")}${team ? "<i>VS</i>" : ""}</div>
      <footer>${host ? `<button class="lb__o2" id="lSet" aria-label="시간과 편 바꾸기">${GEAR}${rule}</button>` : `<span class="lb__o2">${rule}</span>`}${CM.voice.dock()}${ask || `<p class="lb__t" aria-live="polite">${esc(word)}</p>`}${gone && !me.g ? `<button class="bt bt--go" id="lClaim">방장 이어받기</button>` : host ? `<button class="bt bt--go" id="lGo" ${stop ? "disabled" : ""}>시작하기</button>` : `<button class="bt ${me.ready ? "" : "bt--go"}" id="lReady">${me.ready ? "준비 취소" : "준비 완료"}</button>`}</footer>${open ? setup(r) : ""}`;
    const old = o.home.querySelector(".lb--r:not(.lb--m)"); if (old && !o.home.hidden) { old.innerHTML = html; old.dataset.map = map; } else { o.show(`<section class="st lb lb--r" data-map="${map}">${html}</section>`); } fresh = false;
    const box = o.home.querySelector(".lb"), on = (q, f) => box.querySelectorAll(q).forEach((b) => { b.onclick = (e) => f(b, e); }), once = (d) => (b) => { b.disabled = true; o.send(d).finally(() => { b.disabled = false; }); };
    on("#lInvite, [data-invite]", () => invite(r.code, o.toast, r.key)); on("#lOut", o.exit); on("#lChar", o.char); on("#lGo", once({ op: "start" })); on("#lReady", once({ op: "ready", on: !me.ready })); on("#lClaim", once({ op: "claim" }));
    on("#lMap", o.map); on("#lSet", () => { open = fresh = true; again(); }); on("[data-shut]", (b, e) => { if (e.target !== b) return; open = false; again(); });
    on("[data-yes]", (b) => once({ op: "let", uid: b.dataset.yes, yes: true })(b)); on("[data-no]", (b) => once({ op: "let", uid: b.dataset.no, yes: false })(b));
    on("button[data-com]", (b) => { const x = r.seats[+b.dataset.com]; o.send({ op: "com", seat: +b.dataset.com, level: U.nextCom(x && x.com) }); });
    on("[data-side]", (b) => o.send({ op: "swap", a: +b.dataset.side, b: (+b.dataset.side + 1) % 4 }));
    on("[data-kick]", (b) => { clearTimeout(tSure); if (sure === b.dataset.who || b.dataset.who.startsWith("com")) { sure = ""; return o.send({ op: "kick", seat: +b.dataset.kick }); } sure = b.dataset.who; again(); tSure = setTimeout(() => { sure = ""; const e = box.isConnected && box.querySelector(".kick.is-sure"); if (e) again(); }, 2600); });
    on("[data-set] button", (b) => { const k = b.parentNode.dataset.set, v = k === "team" ? b.dataset.v === "1" : b.dataset.v; if (r.opt[k] !== v) o.send({ op: "set", opt: Object.assign({}, r.opt, { [k]: v }) }); });
  }
  function wait(o, code, cancel) {
    o.show(`<section class="st lb lb--w"><small>방 번호 ${esc(code)}</small><h2>방장이 받아 주기를 기다려요</h2><i class="lb__o"></i><button class="bt" id="wOut">그만 기다리기</button></section>`);
    o.home.querySelector("#wOut").onclick = cancel;
  }

  /* ---------- 경기 중 띠 ---------- */
  const STOP = 60000; let strip = null, tm = 0, was = "";
  function live(o, r) {
    clearTimeout(tm); if (!strip) { strip = document.createElement("div"); strip.id = "live"; strip.setAttribute("aria-live", "polite"); document.body.append(strip); }
    let h = ""; const g = r && r.game, me = o && o.net && o.net.mine;
    if (r && r.status === "play" && g) {
      const left = r.stop ? STOP - (o.net.now() - r.stop.at) : 0, all = r.seats.filter((x, k) => x && x.uid && g.players[k] && !g.players[k].away).length;
      if (left > 0) { const ok = r.stop.ok.includes(me); h = `<span><b>${esc(r.seats[r.stop.by] ? r.seats[r.stop.by].name : "")}</b> 님이 이 판을 그만두자고 해요 <small>${r.stop.ok.length}/${all}</small></span>${ok ? `<button class="bt" data-l="no">취소</button>` : `<button class="bt" data-l="no">계속하기</button><button class="bt bt--go" data-l="yes">그만두기</button>`}`; tm = setTimeout(() => live(o, r), left + 200); }
      else if (g.players[me] && g.players[me].alive && g.players[me].away) h = `<span>컴퓨터가 대신 두는 중</span><button class="bt bt--go" data-l="back">이어서 하기</button>`;
    }
    if (h === was) return; was = h; strip.innerHTML = h; strip.className = h ? "is-on" : "";
    strip.querySelectorAll("[data-l]").forEach((b) => { b.onclick = () => { b.disabled = true; o.send(b.dataset.l === "back" ? { op: "back" } : { op: "stop", yes: b.dataset.l === "yes" }).finally(() => { b.disabled = false; }); }; });
  }

  CM.lobby = { draw, maps, wait, live, invite };
})(globalThis);
