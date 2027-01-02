/**
 * CREW MARBLE — 결정적 순간: 컬러 독점 · 파산 · 승리 화면의 등장(사용자 2026-12-26 「2, 3번으로 가자」). 랜드마크 「쾅!」(js/slam.js)과 같은 방식 — 배경 그림 + 움직임, 영상 아님
 *   독점  그 색 도시 카드가 무대 뒤에 하나씩 꽂힘 → 캐릭터가 뛰어내려 쾅 → 「컬러 독점!」 → 통행료
 *   파산  불빛이 꺼지고 캐릭터가 주저앉음 → 돈이 바람에 날아감 → 「파산」이 떨어져 쿵 → 남은 돈
 *   승리  land(): 승리 화면(result.js)의 시상대에 캐릭터가 뛰어내리는 순간의 빛 · 먼지
 * 규칙 · 상태는 모름. 부르는 것은 app.js, 모양은 css/moment.css, 길이는 js/tempo.js 의 scene. 누르면 넘어감(stage.js)
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)");
  // 배경 그림과 무대 윗면의 가운데 x · y, 윗면 너비 w(그림 크기에 대한 비율). 그림을 바꾸면 여기만 맞춤(굽기 scripts/marble/cineart.py)
  const ART = {
    mono: { src: "board/mono-stage.webp", x: .73, y: .715, w: .37 },
    broke: { src: "board/broke-stage.webp", x: .745, y: .765, w: .31 },
  };
  const HZ = { mono: { src: "board/hz-mono-stage.webp?v=2", x: .73, y: .93, w: .37 }, broke: { src: "board/hz-broke-stage.webp?v=2", x: .7, y: .88, w: .31 } }, set = () => (CM.maps.now === "horror" ? HZ : ART); // 공포맵: 사건 벽 · 형광등 복도
  const LEN = { mono: 3800, broke: 3600 }, HIT = { mono: 1500, broke: 700 }; // css/moment.css 가 이 길이에 맞춰 적혀 있음. HIT = 캐릭터가 무대에 닿는 순간
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  // 닿는 순간의 충격 빛 · 먼지(slam.css 의 것을 낮은 눈높이에 맞춰 납작하게). k = back · front
  const blast = (k, dust = true) => `<div class="mm__fx"><i class="slam__fx slam__fx--${k}"><img src="${CM.assets.fx("effects/impact")}" alt=""><img src="${CM.assets.fx("effects/impact")}" alt=""></i>${dust ? `<i class="slam__fx slam__fx--${k} is-dust"><img src="effects/impact-dust.webp" alt=""></i>` : ""}</div>`;

  /** o = { kind, color, small, title, line, who: 캐릭터 그림, cards: [{ src, mini, name }], ms, snd } */
  async function moment(o) {
    const ST = CM.stage, a = set()[o.kind], W = innerWidth, H = innerHeight; if (D.hidden) return ST.wait(700); if (still.matches) return CM.pop.shout(o.title, { sub: o.line || o.small, ms: 1300 }); // 움직임 줄이기면 글자만
    const sw = Math.max(W, H * 1.06 * 16 / 9) /* 흔들려도 위가 비지 않게 조금 크게 */, sh = sw * 9 / 16, sx = (W - sw) * .82, sy = (H - sh) * .8, x = sx + sw * a.x, y = sy + sh * a.y, w = sw * a.w, rate = LEN[o.kind] / o.ms, mono = o.kind === "mono";
    const n = (o.cards || []).length, ch = Math.min((y - H * .05) * .74, w * .92), cw = ch * 2 / 3, room = W - x - cw * .66, gap = Math.min(cw * .94, w * (n > 2 ? .5 : .84), room / Math.max(1, (n - 1) / 2)), left = x - (n ? (n - 1) / 2 * gap + cw * .72 : w * .5); // 카드 높이 · 너비 · 간격, 글자가 쓸 수 있는 오른쪽 끝
    const el = D.createElement("div"); el.className = `mm is-${o.kind}`;
    el.style.cssText = `--x:${x}px;--y:${y}px;--w:${w}px;--who:${Math.min(y - H * .04, w * 1.25) / .89}px;--ch:${ch}px;--cw:${cw}px;--left:${left}px;--c:${o.color};--hit:${HIT[o.kind] / 1000}s`;
    el.innerHTML = `<div class="mm__s"><img class="mm__bg" src="${a.src}" alt="" style="left:${sx}px;top:${sy}px;width:${sw}px;height:${sh}px;"><i class="mm__tone"></i><i class="mm__beam"></i>`
      + (o.cards || []).map((c, i) => { const p = i - (n - 1) / 2; return `<figure style="--i:${i};--px:${p * gap}px;--py:${Math.abs(p) * ch * .05}px;--r:${p * 5}deg;--up:${n > 2 && !p ? -ch * .16 : 0}px"><img src="${c.src}"${c.mini ? ' class="is-mini"' : ""} alt="">${c.mini ? `<figcaption>${c.name}</figcaption>` : ""}</figure>`; }).join("")
      + (mono ? blast("back") : "") + `<i class="mm__sh"></i><img class="mm__who" src="${o.who}" alt="">` + (mono ? blast("front") + many(18, (i) => `<i class="mm__sp" style="--sx:${(i * 41) % 100 - 50};--z:${.5 + (i * 29) % 10 / 9};--d:${(i * 17) % 20 / 10}s"></i>`) : `<i class="mm__rain"></i><i class="mm__rain is-near"></i>` + many(11, (i) => `<i class="mm__won" style="--sx:${(i % 2 ? 1 : -1) * (24 + (i * 7) % 22)};--ex:${i % 2 ? 18 + (i * 23) % 50 : -14 - (i * 23) % 34};--ey:${-30 - (i * 31) % 70};--z:${.7 + (i * 7) % 6 / 10};--d:${.55 + i * .13}s"></i>`))
      + `</div>${mono ? many(22, (i) => `<i class="conf" style="--x:${(i * 61) % 100};--y:0;--d:${((i * 37) % 50) / 10}s;--s:${.5 + (i % 5) * .18}"></i>`) : ""}<div class="mm__t"><small>${o.small}</small>${CM.assets.word(o.kind, o.title) || `<b>${o.title}</b>`}${o.line ? `<span>${o.line}</span>` : ""}</div><i class="mm__flash"></i>`;
    const snd = o.snd, at = (t, f) => setTimeout(f, t / rate), jobs = mono
      ? [...(o.cards || []).map((c, i) => at(520 + i * 230, () => snd("card", .6, 1 + i * .1))), at(1240, () => snd("fly", .35, .8)), at(HIT.mono, () => { snd("slam", .65); buzz(50); }), at(1950, () => snd("stamp", .55)), at(2050, () => snd("firework", .45))]
      : [at(HIT.broke, () => snd("thud", .35, .85)), at(900, () => snd("fly", .3, .6)), at(1640, () => { snd("slam", .45, .85); buzz(70); })];
    await Promise.race([Promise.all([...el.querySelectorAll(".mm__bg, .mm__who, figure img")].map((im) => im.decode().catch(() => {}))), new Promise((k) => setTimeout(k, 500))]);
    D.body.append(el); D.body.classList.add("is-slam"); el.getAnimations({ subtree: true }).forEach((v) => { v.playbackRate = rate; });
    if (CM.sound) CM.sound.hold("scene", true); await ST.wait(o.ms); jobs.forEach(clearTimeout); if (CM.sound) CM.sound.hold("scene", false);
    el.classList.add("is-out"); D.body.classList.remove("is-slam"); setTimeout(() => el.remove(), 380); await ST.wait(260);
  }
  const buzz = (ms) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 진동 없는 기기 */ } };

  // 승리 화면의 시상대(.vic): 캐릭터 뒤 · 앞에 충격 빛을 끼움
  moment.land = (v) => { if (still.matches) return; v.insertAdjacentHTML("afterbegin", `<i class="vic__lamp"></i>${blast("back")}`); v.insertAdjacentHTML("beforeend", blast("front")); };
  Object.defineProperty(moment, "art", { get: set }); CM.moment = moment;
})(globalThis);
