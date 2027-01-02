/**
 * CREW MARBLE — 사이드 메뉴: 게임 중 오른쪽 손잡이(#gear)를 누르면 나오는 판. 모양은 css/menu.css, 첫 화면의 설정 창은 app.js 그대로
 *   앞면: 자주 쓰는 것은 둥근 단추(소리 · 음량 · 빠르기 · 음성), 나머지는 고르는 줄, 끝내기는 맨 아래 작게(두 번 눌러야 나감)
 *   음량 면: 소리 막대와 출처(sound-ui.js 의 rows 그대로). 소리를 끄면 막대도 함께 꺼져 보임
 *   지난 일 면: 판 옆에 잠깐 떴다 사라진 진행 글을 최근 것부터(이 화면을 연 뒤의 것만)
 *   html(o) · bind(el, o) — o = { pref, choose(이름, 값), code: 방 번호, live, room, log: [[색, 글]] }
 * 저장값은 그대로: cm.sound · cm.vol · cm.pref · cm.gfx(그래픽 줄은 feel.js 가 듣는 data-gfx)
 */
(function (root) {
  const CM = root.CM, svg = (d, c = "") => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const horn = `<path d="M4 9.5v5h3.2L12 18.6V5.4L7.2 9.5z" fill="currentColor"/>`, I = {
    on: svg(horn + `<path d="M15.2 9a4.2 4.2 0 0 1 0 6M17.9 6.4a8 8 0 0 1 0 11.2"/>`, "i-on"), off: svg(horn + `<path d="m15.6 9.6 4.8 4.8m0-4.8-4.8 4.8"/>`, "i-off"),
    vol: svg(`<path d="M6 4v5.5M6 15v5M12 4v2.5M12 12v8M18 4v8M18 17.5V20"/><circle cx="6" cy="12.2" r="2.3"/><circle cx="12" cy="9.2" r="2.3"/><circle cx="18" cy="14.8" r="2.3"/>`),
    go1: svg(`<path d="M8 5.8v12.4l9.6-6.2z" fill="currentColor"/>`, "i-off"), go2: svg(`<path d="M4 6.2v11.6l7.6-5.8zM12.4 6.2v11.6L20 12z" fill="currentColor"/>`, "i-on"),
    mic: svg(`<rect x="9" y="3.5" width="6" height="10.5" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.8"/>`),
    cine: svg(`<path d="M11 4.5 12.9 10l5.6 2-5.6 2L11 19.5 9.1 14l-5.6-2 5.6-2zM19 3.5v4M17 5.5h4" />`), cam: svg(`<circle cx="12" cy="12" r="3"/><path d="M4 8V4.5h3.5M20 8V4.5h-3.5M4 16v3.5h3.5M20 16v3.5h-3.5"/>`), gfx: svg(`<path d="M7 4.5h10l3.5 5L12 20 3.5 9.5zM3.5 9.5h17M12 20 8.8 9.5 12 4.5l3.2 5z"/>`),
    log: svg(`<circle cx="12" cy="12" r="8.2"/><path d="M12 7.4V12l3.2 2"/>`),
    x: svg(`<path d="M6 6l12 12M18 6 6 18"/>`), back: svg(`<path d="M14.5 5.5 8 12l6.5 6.5"/>`), out: svg(`<path d="M13.5 4.5H6v15h7.5M10.5 12H20m-3.3-3.5L20 12l-3.3 3.5"/>`),
  };
  // 우주맵의 그림 단추(ui/sp-i-*.webp). 그림이 없는 것은 선 그림 그대로
  const PIC = { on: "snd", off: "snd", vol: "vol", go1: "go", go2: "go", mic: "mic", cine: "cine", cam: "cam", gfx: "gfx", log: "log", out: "out" };
  Object.keys(PIC).forEach((k) => { const line = I[k], cls = { on: " i-on", go2: " i-on", off: " i-off is-dim", go1: " i-off" }[k] || "", pic = `<img class="sp-ic${cls}" src="ui/sp-i-${PIC[k]}.webp?v=1" alt="">`; Object.defineProperty(I, k, { get: () => (CM.maps.now === "space" ? pic : line) }); });
  const knob = (o) => `<button class="sm__k" ${o.at}><i>${o.icon}</i><b>${o.name}</b><small>${o.now}</small></button>`; // 둥근 단추: 그림 · 이름 · 지금 값
  const line = (icon, name, seg, a, v) => `<div class="sm__r">${icon}<span>${name}</span><div class="sm__g" ${seg}>${a.map(([x, t]) => `<button data-v="${x}" aria-pressed="${String(x) === String(v)}">${t}</button>`).join("")}</div></div>`;
  const loud = () => (CM.sound.on ? "켜짐" : "꺼짐"), pace = (v) => (v > 1 ? "빠르게" : "보통"), gfx = () => { try { return localStorage.getItem("cm.gfx") || "std"; } catch (e) { return "std"; } };
  const close = `<button class="ib sm__x" data-x aria-label="닫기">${I.x}</button>`;
  function voice() { // 팀 음성(voice.js 의 setting)은 이름과 지금 상태만 꺼내 둥근 단추로
    const h = CM.voice.setting(); if (!h) return ""; const t = document.createElement("template"); t.innerHTML = h; const now = t.content.querySelector("[data-vc]").textContent;
    return knob({ at: `data-vc="panel" aria-pressed="${now !== "꺼짐"}"`, icon: I.mic, name: "음성", now: now.replace("마이크 ", "") });
  }
  const past = (a) => (a && a.length ? `<ul class="sm__o" tabindex="0">${a.slice().reverse().map(([c, t]) => `<li style="--c:${c}">${t}</li>`).join("")}</ul>` : `<p class="sm__n">아직 지난 일이 없어요</p>`);
  function html(o) {
    const p = o.pref, s = CM.sound.on;
    return `<article class="set sm" data-gfx-on data-page="main"${s ? "" : " data-mute"}>
<section class="sm__p sm__p--main"><header class="sm__h"><h2>설정</h2>${o.code ? `<p>방 <b>${o.code}</b></p>` : ""}${close}</header>
<div class="sm__q">${knob({ at: `id="oSnd" data-snd aria-pressed="${s}"`, icon: I.on + I.off, name: "소리", now: loud() })}${knob({ at: `data-go="sound"`, icon: I.vol, name: "음량", now: "조절" })}${knob({ at: `data-pace aria-pressed="${p.speed > 1}"`, icon: I.go1 + I.go2, name: "빠르기", now: pace(p.speed) })}${knob({ at: `data-go="log"`, icon: I.log, name: "지난 일", now: "보기" })}${voice()}</div>
<div class="sm__l">${line(I.cine, "연출", `data-seg="cine"`, [["all", "모두"], ["short", "짧게"], ["off", "끄기"]], p.cine)}${line(I.cam, "화면 따라가기", `data-seg="cam"`, [["all", "모두"], ["mine", "내 차례만"], ["off", "끄기"]], p.cam)}${line(I.gfx, "그래픽", "data-gfx", [["low", "낮음"], ["std", "보통"], ["high", "높음"]], gfx())}</div>
<footer class="sm__f">${o.live && o.room ? `<button id="oStop"><span>그만두자고 묻기</span></button>` : ""}${o.live ? `<button id="oOut" class="sm__out">${I.out}<span>${o.room ? "기권하고 나가기" : CM.maps.now === "space" ? "탐사 마치기" : "이 판 끝내기"}</span></button>` : ""}</footer></section>
<section class="sm__p sm__p--sound" inert><header class="sm__h"><button class="ib sm__x" data-go="main" aria-label="설정으로 돌아가기">${I.back}</button><h2>음량</h2><button class="sm__m" data-snd aria-pressed="${s}" aria-label="소리 켜고 끄기">${I.on + I.off}<span>${loud()}</span></button>${close}</header><div class="sm__v">${CM.soundUI.rows()}</div></section>
<section class="sm__p sm__p--log" inert><header class="sm__h"><button class="ib sm__x" data-go="main" aria-label="설정으로 돌아가기">${I.back}</button><h2>지난 일</h2>${close}</header>${past(o.log)}</section></article>`;
  }
  function bind(layer, o) {
    const el = layer.querySelector(".sm"), all = (q) => el.querySelectorAll(q), bars = () => all("[data-vol]").forEach((i) => { i.disabled = !CM.sound.on; });
    const keep = () => { const c = document.createComment(""); layer.append(c); c.remove(); }; // 닫히는 모습(feel.js 가 남겨 둔 화면)도 지금 보던 면으로
    CM.soundUI.bind(el); bars();
    all("[data-snd]").forEach((b) => { b.onclick = () => { const on = CM.sound.toggle(); el.toggleAttribute("data-mute", !on); all("[data-snd]").forEach((x) => { x.setAttribute("aria-pressed", on); x.querySelector("small, span").textContent = loud(); }); bars(); keep(); }; });
    all("[data-go]").forEach((b) => { b.onclick = () => { const to = b.dataset.go; el.dataset.page = to; all(".sm__p").forEach((p) => { p.inert = !p.classList.contains("sm__p--" + to); }); keep(); }; });
    all("[data-pace]").forEach((b) => { b.onclick = () => { const v = o.pref.speed > 1 ? 1 : 1.6; o.choose("speed", v); b.setAttribute("aria-pressed", v > 1); b.querySelector("small").textContent = pace(v); keep(); }; });
  }
  CM.menu = { html, bind };
})(globalThis);
