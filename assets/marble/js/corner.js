/**
 * CREW MARBLE — 모서리 네 칸 도착 장면: START · 리조트 · 올림픽 · 인천공항(사용자 「모서리에 도착했을 때도 뭔가 도착한 느낌」 「도착했다라는 컷신」 2026-12-26)
 * 영상 없이 배경 그림 한 장 + 움직임. 말이 선 칸에서 장면이 동그랗게 열리고, 곳마다 다르게 도착함
 *   START 벚꽃이 흩날리고 기차 불이 켜짐 / 리조트 물결이 화면을 덮었다가 빠지고 발이 묶여 풀이 죽음(불리한 칸이라 기쁜 포즈 · 폴짝 뛰기 금지 — 사용자 2026-12-26 「리조트에 도착하는데 왜 좋아하냐」) / 올림픽 성화에 불이 붙음 / 인천공항 비행기가 머리 위로 지나가고 이름이 안내판처럼 넘어감
 * 규칙 · 상태는 모름. 부르는 것은 app.js 의 corner, 모양은 css/corner.css, 길이는 js/tempo.js. 누르면 넘어감(stage.js)
 *   o = { id, title: 큰 이름(판 위 간판과 같게, 영어로 바꾸지 말 것 — 사용자 2026-12-26), small: 그 위 작은 글자(없으면 뺌), line, who: 캐릭터 그림, from: [화면 x, y], ms: 머무는 시간, rate: 빠르기, snd }
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)");
  // 배경 그림(없으면 미니어처를 크게 세운 임시 장면), 빛나는 곳의 자리 x · y, 캐릭터가 내려서는 바닥 cx · cy(그림 크기에 대한 비율). whole = 위아래를 자르지 않음(성화와 바닥이 모두 보여야 하는 곳, 모자란 왼쪽은 같은 그림을 늘여 채움). 그림을 바꾸면 여기만 맞춤
  const ART = {
    start: { src: "corners/start/scene.webp", x: .632, y: .49, cx: .865, cy: .85 },
    resort: { src: "corners/resort/scene.webp", x: .1, y: .42, cx: .82, cy: .85 },
    olympics: { src: "corners/olympics/scene.webp", x: .852, y: .17, cx: .655, cy: .935, whole: true },
    airport: { src: "corners/airport/scene.webp", x: .7, y: .6, cx: .8, cy: .85 }
  };
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(""), dot = (cls, n) => many(n, (i) => `<i class="${cls}" style="--x:${(i * 61.8) % 100};--y:${(i * 38.2 + 7) % 100};--z:${.5 + (i * 29) % 10 / 10};--d:${(i * 17) % 20 / 10}s"></i>`);
  const wave = (a, b, k) => `<svg viewBox="0 0 1200 600" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="cvw${k}" x2="0" y2="1"><stop stop-color="${a}" stop-opacity=".78"/><stop offset=".45" stop-color="${b}"/></linearGradient></defs><path d="M0 70C150 10 260 20 400 66S690 130 830 70 1070 10 1200 60V96C1070 40 980 60 830 104S540 160 400 98 150 46 0 104Z" fill="#fff" opacity=".9"/><path d="M0 92C150 32 260 42 400 88S690 152 830 92 1070 32 1200 82V600H0Z" fill="url(#cvw${k})"/><path d="M0 150C170 100 300 120 430 158S720 206 860 158 1080 112 1200 146" fill="none" stroke="#fff" stroke-width="7" opacity=".35"/><path d="M0 226C190 180 280 200 470 232S760 270 900 228 1100 196 1200 220" fill="none" stroke="#fff" stroke-width="4" opacity=".22"/></svg>`;
  const FX = {
    start: () => `<i class="cv__sun"></i>${dot("cv__petal", 34)}`,
    resort: () => `<i class="cv__sun"></i>${dot("cv__glint", 24)}<i class="cv__wave">${wave("#7fe6df", "#2aa9c0", 1)}</i><i class="cv__wave is-back">${wave("#58d0d6", "#1b86ad", 2)}</i>`,
    olympics: () => `<i class="cv__beam"></i><i class="cv__beam is-r"></i><i class="cv__fire"></i>${dot("cv__ember", 26)}${dot("cv__cam", 12)}`,
    airport: () => `<i class="cv__run"></i><img class="cv__plane" src="effects/plane.webp" alt="">`
  };
  const SND = { start: [[150, "fly", .3], [620, "good", .5]], resort: [[60, "waves", .7], [1500, "bad", .5]], olympics: [[420, "olympics", .55], [900, "firework", .4]], airport: [[80, "plane", .75], [1150, "press", .5]] };

  async function corner(o) {
    const ST = CM.stage, a = ART[o.id]; if (!a || still.matches || D.hidden) return;
    const W = innerWidth, H = innerHeight, w = a.whole ? H * 1.03 * 16 / 9 : Math.max(W, H * 16 / 9), h = w * 9 / 16, l = w < W ? W - w : (W - w) * .82, t = (H - h) * .5, el = D.createElement("div"); el.className = `cv is-${o.id}${a.src ? "" : " is-temp"}`;
    el.style.cssText = `--fx:${o.from[0]}px;--fy:${o.from[1]}px;--x:${l + w * a.x}px;--y:${t + h * a.y}px;--fx0:${l + w * a.x}px;--fy0:${t + h * a.y}px;--w:${w}px;--cx:${l + w * a.cx}px;--cy:${t + h * a.cy}px;--ch:${h * .53}px;--ms:${o.ms * o.rate}ms;--n:${o.title.length}`;
    el.innerHTML = `<div class="cv__s"><div class="cv__bg">${a.src ? `${w < W ? `<img src="${a.src}" alt="" style="left:0;top:${t}px;width:${W}px;height:${h}px">` : ""}<img${w < W ? ' class="is-soft"' : ""} src="${a.src}" alt="" style="left:${l}px;top:${t}px;width:${w}px;height:${h}px">` : `<img class="cv__mini" src="${CM.assets.mini(o.id).src}" alt="">`}</div>${FX[o.id]()}<i class="cv__shade"></i>${a.src && o.who ? `<i class="cv__foot"></i><img class="cv__who" src="${o.who}" alt="">` : ""}</div><div class="cv__t${/[가-힣]/.test(o.title) ? " is-ko" : ""}">${o.small ? `<small>${o.small}</small>` : ""}<b aria-label="${o.title}">${[...o.title].map((c, i) => `<i style="--i:${i}">${c}</i>`).join("")}</b><span>${o.line}</span></div>`;
    await Promise.race([Promise.all([...el.querySelectorAll("img")].map((im) => im.decode().catch(() => {}))), new Promise((k) => setTimeout(k, 500))]);
    D.body.append(el); el.getAnimations({ subtree: true }).forEach((v) => { v.playbackRate = o.rate; });
    const jobs = SND[o.id].map(([ms, k, v]) => setTimeout(() => o.snd(k, v), ms / o.rate));
    await ST.wait(o.ms); jobs.forEach(clearTimeout); el.classList.add("is-out"); setTimeout(() => el.remove(), 340); await ST.wait(240);
  }
  corner.art = ART; CM.corner = corner;
})(globalThis);
