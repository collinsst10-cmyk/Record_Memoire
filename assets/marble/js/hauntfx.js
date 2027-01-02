/**
 * CREW MARBLE — 공포맵 모서리 · 특별한 칸의 짧은 장면들(사용자 2027-01-03 「모서리, 특수기능칸들에 들어가는 연출들도 다 만들어」). 규칙 · 상태는 모름, 부르는 것은 haunt.js · wage.js, 모양은 css/hauntfx.css
 *   midnight 자정(월급): 종이 울리고 바늘이 열두 시로 · stare 저주 인형이 이쪽을 봄 · found 프레디 얼굴이 화면 가득 · candle 심야괴담회 촛불 · through 백룸 문을 지나감 · lost 흉가 방송이 끊김
 *   모두 1초 안팎, 지금 일이 끝나는 시간 안에 겹쳐 놓음(게임을 더 기다리게 하지 않음). 배경 그림이 오면 haunt.js 의 PIC 에 sc-… 를 적으면 뒤에 깔림
 * 어둠 · 정적 · 하나만 어긋난 것으로. 피 · 잔인한 것 · 붉은 번쩍임 · 빠른 깜박임 넣지 말 것
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)"), L = 'stroke="#0a1114" stroke-linejoin="round" stroke-linecap="round"';
  const add = (cls, html, ms, css = "") => { const e = D.createElement("div"); e.className = `hx ${cls}`; e.setAttribute("aria-hidden", "true"); e.style.cssText = css; e.innerHTML = html; D.body.append(e); setTimeout(() => e.classList.add("is-out"), ms); setTimeout(() => e.remove(), ms + 260); return e; };
  const CLOCK = `<svg viewBox="-110 -110 220 220"><circle r="104" fill="#2a3638" ${L} stroke-width="5"/><circle r="90" fill="#dfe3d2" ${L} stroke-width="4"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0 -84V${i % 3 ? -76 : -68}" transform="rotate(${i * 30})" ${L} stroke-width="${i % 3 ? 4 : 8}"/>`).join("")}<path d="M-36 20Q-30 52 -48 74M22 -60Q40 -40 34 -18" fill="none" stroke="#0a1114" stroke-width="2" opacity=".5"/><path class="hx__h" d="M0 10V-44" ${L} stroke-width="10"/><path class="hx__m" d="M0 14V-72" ${L} stroke-width="6"/><circle r="7" fill="#0a1114"/></svg>`;
  const CANDLE = `<svg viewBox="0 0 120 220"><radialGradient id="hxg"><stop offset="0" stop-color="#e3ea9c" stop-opacity=".55"/><stop offset="1" stop-color="#e3ea9c" stop-opacity="0"/></radialGradient><circle class="hx__glow" cx="60" cy="56" r="120" fill="url(#hxg)"/><path class="hx__flame" d="M60 20Q84 56 60 82Q36 56 60 20Z" fill="#f0f4b8" ${L} stroke-width="3"/><path class="hx__smoke" d="M60 78Q44 60 62 44Q78 30 60 8" fill="none" stroke="#a9bab8" stroke-width="5" stroke-linecap="round"/><path d="M60 80V94" ${L} stroke-width="4"/><path d="M36 96Q48 88 60 96Q72 106 84 96V186H36Z" fill="#d9ddcc" ${L} stroke-width="4"/><path d="M44 100V134M76 104V122" stroke="#8fa3a4" stroke-width="4" stroke-linecap="round"/><path d="M14 186H106L92 208H28Z" fill="#3a4c4f" ${L} stroke-width="4"/></svg>`;
  const X = {
    CANDLE,
    midnight(at, big) { if (still.matches || D.hidden) return; add(`hx--mid${big ? " is-big" : ""}`, `${big ? `<i class="hx__bg" style="background-image:url(${CM.haunt.src("sc-midnight")})"></i>` : ""}<span>${CLOCK}</span>`, big ? 1250 : 900, `--x:${at[0]}px;--y:${at[1]}px`); CM.sound.play("hz-far", .6); },
    stare(art, ms = 760) { if (still.matches || D.hidden) return; add("hx--stare", `<span>${art}</span>`, ms); },
    found(art, ms = 620) { if (still.matches || D.hidden) return; add("hx--found", `<span>${art}</span><i></i>`, ms); },
    // 고른 문으로 화면이 다가감. same = 들어가 보니 같은 방, out = 빛
    through(box, door, out) { if (still.matches) return; const a = box.querySelector(".dr"), r = a.getBoundingClientRect(), d = door.getBoundingClientRect(); a.style.setProperty("--ox", `${d.left + d.width / 2 - r.left}px`); a.style.setProperty("--oy", `${d.top + d.height / 2 - r.top}px`); a.classList.add(out ? "is-light" : "is-again"); },
  };
  CM.hauntfx = X;
})(globalThis);
