/**
 * CREW MARBLE — 공포맵에서 SCP 를 산 순간 = 격리(사용자 2027-01-03 「scp 전부다 만들어」). 모양은 css/cell.css, 부르는 곳은 app.js
 *   격리실의 불이 켜짐 → 유리 너머의 그것이 저마다 다른 짓을 함 → 격리문이 쾅 → 주인 색 봉인과 이용료
 *     999 통통 튀며 반김(안전) · 049 불이 꺼졌다 켜질 때마다 한 걸음 · 096 얼굴이 검게 가려진 채 떨다가 멈춤 · 173 눈을 깜박일 때만 다가옴 · 682 유리를 세 번 들이받아 금이 감
 *   화면으로 튀어나오는 얼굴 · 비명 · 흰 번쩍임 · 피는 넣지 않음. 그림은 art/haunt/scp-번호.webp(없으면 게임판 미니어처), 방은 sc-scp.webp. SCP 재단 · CC BY-SA 3.0
 * play(o) o = { id, name, color, toll 글, got 모은 수 글, k 길이 배율, snd, buzz }. 누르면 넘어감
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)"), HIT = 2150, END = 3350;
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const CRACK = `<svg class="ce__c" viewBox="-200 -200 400 400" aria-hidden="true">${[1, 2, 3].map((n) => `<g style="--n:${n}">${Array.from({ length: 5 }, (_, i) => { const a = i * 1.257 + n * .42, p = (r, d) => `${(Math.cos(a + d) * r).toFixed(0)} ${(Math.sin(a + d) * r).toFixed(0)}`; return `<path d="M${p(n * 8, 0)}L${p(50 + n * 16, .16)}L${p(88 + n * 22, -.1)}L${p(120 + n * 24, .1)}M${p(50 + n * 16, .16)}L${p(84 + n * 9, .5)}"/>`; }).join("")}</g>`).join("")}</svg>`;
  // 때(ms) · 소리 · 크기 · 높이 · 진동
  const DO = {
    999: [[300, "pop", .4, 1.1], [760, "pop", .45, 1.3], [1220, "pop", .5, 1.5]],
    "049": [[260, "hz-breath", .5, 1], [700, "hz-lamp", .5, 1], [1300, "hz-lamp", .6, .9], [1360, "hz-feet", .6, 1]],
    "096": [[200, "hz-breath", .6, 1.2], [1000, "hz-breath", .7, 1.4], [1720, "hz-lamp", .5, .7]],
    173: [[420, "hz-knock", .5, .8], [960, "hz-knock", .7, .7], [1500, "hz-knock", .9, .6]],
    682: [[520, "hz-slam", .45, .9, 20], [1060, "hz-slam", .6, .85, 30], [1600, "hz-slam", .8, .8, 40], [1610, "hz-crack", .6, 1]],
  };
  const pic = (no) => (CM.haunt.PIC.has("scp-" + no) ? CM.haunt.src("scp-" + no) : CM.assets.mini("scp-" + no).src);
  const files = (no) => [pic(no), CM.haunt.PIC.has("sc-scp") && CM.haunt.src("sc-scp")].filter(Boolean);
  const load = (u) => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); };
  const ready = (id) => Promise.race([Promise.all(files(id.slice(4)).map(load)), new Promise((r) => setTimeout(r, 600))]);

  async function play(o) {
    if (still.matches || D.hidden || !o.k) return; const no = o.id.slice(4), [grade, line] = CM.places.get(o.id).mark.split(/\. (.*)/), F = files(no), el = D.createElement("div"), mini = !CM.haunt.PIC.has("scp-" + no);
    el.className = `ce is-${no}${mini ? " is-mini" : ""}`; el.style.cssText = `--c:${o.color};--hit:${HIT}ms`;
    el.innerHTML = `<div class="ce__r"><div class="ce__w" style="background-image:url(${F[1] || ""})"><div class="ce__x"><div class="ce__f"><img src="${F[0]}" alt=""></div>${no === "682" ? CRACK : ""}<i class="ce__g"></i></div><i class="ce__k"></i></div></div><div class="ce__i"><small>${esc(grade)}</small><b>SCP-${no}</b><p>${esc(line)}</p></div><i class="ce__d"></i><i class="ce__d is-r"></i>`
      + `<div class="ce__t"><small>${o.name}</small><b>격리 완료</b><span>${o.got}</span><span>이용료 <strong>${o.toll}</strong></span></div>`;
    await ready(o.id); D.body.append(el); el.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = 1 / o.k; });
    const jobs = [], at = (ms, f) => jobs.push(setTimeout(f, ms * o.k)); let ok; const tap = new Promise((r) => { ok = r; }); el.addEventListener("pointerdown", () => ok(), { once: true });
    o.snd("hz-lamp", .5); DO[no].forEach(([ms, n, v, p, b]) => at(ms, () => { o.snd(n, v, p); if (b) o.buzz(b); })); at(HIT, () => { o.snd("hz-slam", .9, .75); o.buzz(50); }); at(HIT + 420, () => o.snd("press", .5, .7));
    await Promise.race([new Promise((r) => at(END, r)), tap]); jobs.forEach(clearTimeout); el.classList.add("is-out"); await new Promise((r) => setTimeout(r, 240)); el.remove();
  }
  CM.cell = { play, ready };
})(globalThis);
