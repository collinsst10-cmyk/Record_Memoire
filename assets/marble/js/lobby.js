/**
 * CREW MARBLE — 온라인 대기실 화면과 경기 중 알림 띠. 판정은 모두 서버(functions/marble/room.js), 여기는 보여 주고 보내기만
 *   draw(o, 방, 접속) 대기실 · live(o, 방) 경기 중 띠(대신 두는 중 · 그만두기 묻기 · 방장 이어받기) · wait(o, 방 번호, 그만) 방장이 받아 주기를 기다림 · duel(...) 선공 대결
 *   o = { net, show, home, send(보낼 것), toast, exit, char(캐릭터 고르기), name(자리) }
 */
(function (root) {
  const CM = root.CM, esc = CM.cards.esc, A = CM.assets, U = CM.rulesUI, TU = CM.teamUI, X = CM.crewUI, color = (k) => A.SEATS[k].color, face = (k, c) => `<i>${A.face(k, c)}</i>`;
  const link = (code) => location.origin + location.pathname + "?room=" + code;
  async function invite(code, toast) {
    const url = link(code); if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { return await navigator.share({ title: "CREW MARBLE", text: `CREW MARBLE 같이 해요. 방 번호 ${code}`, url }); } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); toast("초대 링크를 복사했어요."); } catch (e) { toast("방 번호 " + code + " 를 알려 주세요."); }
  }
  const seg = (k, a, v, on) => `<div class="sg" data-set="${k}">${a.map(([x, t]) => `<button data-v="${x}" aria-pressed="${String(x) === String(v)}" ${on ? "" : "disabled"}>${t}</button>`).join("")}</div>`;

  /* ---------- 대기실 ---------- */
  function seat(r, h, k, host, me) {
    const x = r.seats[k], team = r.opt.team, side = team ? TU.badge(k % 2) : "";
    if (!x) return `<div class="lb__s is-empty${team ? TU.side(k % 2) : ""}">${side}${host ? `<button class="lb__add" data-com="${k}">컴퓨터 넣기</button>` : "<span>빈자리</span>"}</div>`;
    const mine = x.uid === me, on = x.com || h[x.uid], st = x.com ? "" : !on ? `<em class="is-off">연결 끊김</em>` : x.uid === r.host ? "<em>방장</em>" : x.ready ? `<em class="is-ok">준비 완료</em>` : `<em class="is-no">준비 전</em>`;
    return `<div class="lb__s${mine ? " is-me" : ""}${team ? TU.side(k % 2) : ""}" style="--c:${color(k)}">${face(k, x.char)}<div><b>${esc(x.name)}</b>${st}</div>${x.uid ? CM.voice.seat(k) : ""}${x.com ? (host ? `<button class="kd is-com" data-com="${k}" aria-label="난이도 바꾸기">${U.levelName(x.com)}</button>` : `<span class="kd is-com">${U.levelName(x.com)}</span>`) : mine ? `<button class="kc" id="lChar">${X.tag(x.char)}</button>` : x.char ? X.tag(x.char) : ""}${team && host ? `<button class="lb__sw" data-side="${k}" aria-label="편 바꾸기">${side}</button>` : side}${host && !mine ? `<button class="kick" data-kick="${k}" aria-label="내보내기">×</button>` : ""}</div>`;
  }
  // 시작하지 못하는 까닭(없으면 빈 글자)
  function why(r) {
    const s = r.seats.filter(Boolean); if (r.opt.team && s.length !== 4) return `팀전은 네 명이 필요해요 (${s.length}/4)`; if (s.length < 2) return "두 명부터 시작할 수 있어요";
    const no = s.filter((x) => x.uid && x.uid !== r.host && !x.ready); return no.length ? `${no.map((x) => x.name).join(", ")} 준비를 기다려요` : "";
  }
  function draw(o, r, h) {
    const net = o.net, host = net.host, me = r.seats[net.mine], stop = why(r), gone = !host && !h[r.host], wait = r.wait || [];
    const html = `<div class="lb__l"><small>방 번호</small><b class="lb__n">${r.code.slice(0, 3)} ${r.code.slice(3)}</b><button class="bt" id="lInvite">초대 링크 보내기</button>
      <div class="opt"><span>시간</span>${seg("mode", Object.entries(U.MODES), r.opt.mode, host)}</div><div class="opt"><span>방식</span>${seg("team", [["0", "개인전"], ["1", "2:2 팀전"]], r.opt.team ? "1" : "0", host)}</div></div>
      <div class="lb__r"><div class="lb__g">${[0, 1, 2, 3].map((k) => seat(r, h, k, host, net.uid)).join("")}</div>
      ${wait.length ? `<div class="lb__w">${wait.map((v) => `<p><span><b>${esc(v.name)}</b> 님이 들어오고 싶어 해요</span>${host ? `<button class="bt" data-no="${esc(v.uid)}">거절</button><button class="bt bt--go" data-yes="${esc(v.uid)}">받기</button>` : ""}</p>`).join("")}</div>` : ""}
      <p class="lb__t">${esc(gone ? "방장의 연결이 끊겼어요" : host ? stop || "모두 준비됐어요" : !me.ready ? "준비되면 눌러 주세요" : stop || "방장이 시작하기를 기다려요")}</p>
      <div class="two"><button class="bt" id="lOut">나가기</button>${gone ? `<button class="bt" id="lClaim">방장 이어받기</button>` : ""}${host ? `<button class="bt bt--go" id="lGo" ${stop ? "disabled" : ""}>시작하기</button>` : `<button class="bt ${me.ready ? "" : "bt--go"}" id="lReady">${me.ready ? "준비 취소" : "준비 완료"}</button>`}</div></div>`;
    const old = o.home.querySelector(".lb:not(.lb--w)"); if (old && !o.home.hidden) old.innerHTML = html; else o.show(`<section class="st lb">${html}</section>`);
    const box = o.home.querySelector(".lb"), on = (q, f) => box.querySelectorAll(q).forEach((b) => { b.onclick = () => f(b); }), once = (d) => (b) => { b.disabled = true; o.send(d).finally(() => { b.disabled = false; }); };
    on("#lInvite", () => invite(r.code, o.toast)); on("#lOut", o.exit); on("#lChar", o.char); on("#lGo", once({ op: "start" })); on("#lReady", once({ op: "ready", on: !me.ready })); on("#lClaim", once({ op: "claim" }));
    on("[data-yes]", (b) => once({ op: "let", uid: b.dataset.yes, yes: true })(b)); on("[data-no]", (b) => once({ op: "let", uid: b.dataset.no, yes: false })(b));
    on("button[data-com]", (b) => { const x = r.seats[+b.dataset.com]; o.send({ op: "com", seat: +b.dataset.com, level: x && x.com === "normal" ? "smart" : "normal" }); });
    on("[data-side]", (b) => o.send({ op: "swap", a: +b.dataset.side, b: (+b.dataset.side + 1) % 4 })); on("[data-kick]", (b) => o.send({ op: "kick", seat: +b.dataset.kick }));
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

  /* ---------- 선공 대결: 서버가 정한 눈을 순서대로 보여 줌 ---------- */
  const PIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const die = (n) => `<i class="dd">${Array.from({ length: 9 }, (_, i) => `<u${PIP[n].includes(i) ? ' class="on"' : ""}></u>`).join("")}</i>`;
  async function duel(s, e, sleep, snd) {
    const b = document.createElement("div"), n = s.players.length, box = (k) => b.querySelector(`[data-s="${k}"]`), cut = e.rolls.slice(0, 3); // 같은 합이 길게 이어지면 세 번까지만 보여 줌
    b.className = "duel"; b.innerHTML = `<h2>선공 정하기</h2><div>${s.players.map((p, k) => `<section data-s="${k}" style="--c:${color(k)}">${face(k, p.char)}<b>${esc(p.name)}</b>${s.opt.team ? TU.badge(p.team) : ""}<p></p><em class="sm"></em></section>`).join("")}</div>`; b.style.setProperty("--n", n); document.body.append(b); await sleep(450);
    for (const [i, r] of cut.entries()) {
      const ks = Object.keys(r).map(Number); if (i) { b.querySelector("h2").textContent = "같은 합끼리 한 번 더"; s.players.forEach((_, k) => box(k).classList.toggle("is-dim", !ks.includes(k))); await sleep(500); }
      ks.forEach((k) => { const x = box(k); x.querySelector("p").innerHTML = die(r[k][0]) + die(r[k][1]); x.querySelector(".sm").textContent = ""; x.classList.remove("is-roll"); void x.offsetWidth; x.classList.add("is-roll"); }); snd("dice", .7); await sleep(620);
      ks.forEach((k) => { box(k).querySelector(".sm").textContent = r[k][0] + r[k][1]; }); await sleep(650);
    }
    b.querySelector("h2").textContent = s.players[e.order[0]].name + " 먼저 출발!"; s.players.forEach((_, k) => box(k).classList.remove("is-dim"));
    e.order.forEach((k, i) => { const x = box(k); x.classList.toggle("is-first", !i); x.insertAdjacentHTML("beforeend", `<strong>${i + 1}</strong>`); }); snd("good", .5); await sleep(1500); b.classList.add("is-out"); setTimeout(() => b.remove(), 260);
  }
  CM.lobby = { draw, wait, live, duel, invite };
})(globalThis);
