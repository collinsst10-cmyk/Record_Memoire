/**
 * CREW MARBLE — 미니어처가 게임판에 쾅! (2026-12-26, 사용자 「랜드마크 건설! 하는 표현 · 미니어처가 보드판에 쾅하고 등장」)
 *   big(랜드마크, 3.3초)  칸으로 다가감 → 과녁 빛 → 하늘에서 떨어짐 → 쾅(잠깐 멈춤 · 번쩍 · 흔들림 · 금 · 먼지) → 캐릭터 → 「랜드마크 / 건설!」 → 통행료
 *   작게(산 관광지, 1.3초)  살짝 다가감 → 떨어짐 → 쿵 → 바로 돌아옴
 * 미니어처는 화면 위 그림(.slam__m)으로 떨어지고, 끝나면 판의 그 칸 자리 · 크기로 줄며 판 그림과 바뀜. 누르면 넘어감(stage.js 의 wait · skip)
 * o = { t 칸, big, color, who 캐릭터 그림, place, was · now 통행료 글, k 길이 배율(1 = 보통), snd(이름, 크기, 높이) }
 */
(function (root) {
  const CM = root.CM, D = document, cv = D.getElementById("board"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const boom = (x, y, d, c) => `<i class="slam__boom" style="--bx:${x};--by:${y};--d:${d}s;--k:${c}">${Array.from({ length: 16 }, (_, i) => `<i style="--a:${i * 22.5}deg;--r:${i % 2 ? 1 : .68}"></i>`).join("")}</i>`;
  // 바닥에 퍼지는 금: 가운데에서 들쭉날쭉 뻗는 선(칸마다 같은 모양)
  const crack = () => Array.from({ length: 11 }, (_, i) => { let a = i / 11 * 6.283 + (i * 37 % 10) / 22, r = 16, d = ""; for (let j = 0; j < 4; j++) { d += `${j ? "L" : "M"}${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`; a += ((i * 13 + j * 29) % 11 - 5) / 26; r += 12 + (i * 7 + j * 5) % 15; } return `<path d="${d}"/>`; }).join("");
  const dust = (n) => Array.from({ length: n }, (_, i) => `<i style="--a:${(i / n * 360).toFixed(0)}deg;--r:${.7 + (i * 7 % 10) / 14};--z:${.6 + (i * 3 % 7) / 8}"></i>`).join("");
  const conf = (n) => Array.from({ length: n }, (_, i) => `<i class="conf" style="--x:${(i * 61) % 100};--y:0;--d:${((i * 37) % 50) / 10}s;--s:${.5 + (i % 5) * .18}"></i>`).join("");

  CM.slam = async function (o) {
    const ST = CM.stage, scene = ST.scene, big = !!o.big; if (still.matches || D.hidden) { scene.redraw(); scene.pop(o.t); return; }
    ST.free(true); scene.hideMini(o.t); if (big) scene.raze(o.t); /* 서 있던 작은 건물이 먼저 톡톡 사라짐(약 0.4초) → 빈 칸에 떨어짐 */ scene.fade(o.t, .25);
    const b = scene.miniBox(o.t), W = innerWidth, H = innerHeight, z = big ? Math.min(4.4, H * .8 / b.s) : Math.max(1.6, Math.min(3, H * .46 / b.s)), ax = W * (big ? .7 : .5), ay = H * (big ? .74 : .64), size = b.s * z;
    const LEN = big ? 3300 : 1350, HIT = big ? 760 : 520, ms = LEN * o.k, rate = 1 / o.k, el = D.createElement("div");
    el.className = `slam${big ? " is-big" : ""}`; el.style.cssText = `--x:${ax}px;--y:${ay}px;--m:${size}px;--mx:${-b.anchor[0] * 100}%;--my:${-b.anchor[1] * 100}%;--ox:${b.anchor[0] * 100}%;--oy:${b.anchor[1] * 100}%;--c:${o.color};--hit:${HIT / 1000}s`;
    el.innerHTML = `<i class="slam__dark"></i><i class="slam__beam"></i><div class="slam__s">${big ? `<i class="slam__ray"></i>` : ""}<i class="slam__aim"></i><i class="slam__sh"></i><svg class="slam__crack" viewBox="0 0 200 200" preserveAspectRatio="none">${crack()}</svg><i class="slam__ring"></i><i class="slam__ring slam__ring--2"></i><div class="slam__m"><canvas></canvas></div><div class="slam__dust">${dust(big ? 18 : 12)}</div></div>`
      + (big ? `${boom(56, 22, 1.05, "#ffd54a")}${boom(90, 18, 1.25, "#ff8d7a")}${boom(76, 12, 1.5, "#7fd6ff")}${boom(60, 46, 1.85, "#9be88b")}${boom(93, 48, 2.1, "#ffe9a8")}${conf(24)}${o.who ? `<img class="slam__who" src="${o.who}" alt="">` : ""}<div class="slam__t"><small>${o.place}</small><b>랜드마크</b><em>건설!</em>${o.now ? `<span>통행료 ${o.was ? `<s>${o.was}</s>` : ""}<strong>${o.now}</strong></span>` : ""}</div>` : "") + `<i class="slam__flash"></i>`;
    const pic = el.querySelector(".slam__m canvas"); if (b.img) { pic.width = b.img.width; pic.height = b.img.height; pic.getContext("2d").drawImage(b.img, 0, 0); } // 판에 놓일 그림 그대로
    D.body.append(el); D.body.classList.add("is-look"); if (big) D.body.classList.add("is-slam"); ST.view(b.x, b.y, z, ax - b.x, ay - b.y);
    el.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = rate; });
    const at = (t, f) => setTimeout(f, t * o.k), jobs = [
      at(big ? 300 : 40, () => o.snd("fly", big ? .4 : .25, .7)),
      at(HIT, () => { o.snd("landmark", big ? .75 : .3); o.snd("hit", big ? .6 : .4, .8); if (navigator.vibrate) try { navigator.vibrate(big ? 60 : 25); } catch (e) { /* 진동 없는 기기 */ } }),
    ].concat(big ? [at(1000, () => o.snd("firework", .45)), at(1330, () => o.snd("press", .7, .7))] : []);
    await ST.wait(ms); jobs.forEach(clearTimeout);
    // 판으로 돌아가며 미니어처도 제자리로
    const m = el.querySelector(".slam__m"); el.classList.add("is-out"); D.body.classList.remove("is-look", "is-slam"); cv.style.transform = "";
    m.getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { a.cancel(); } });
    m.animate([{ transform: "none" }, { transform: `translate(${b.x - ax}px, ${b.y - ay}px) scale(${b.s / size})` }], { duration: 480, easing: "cubic-bezier(.2, .85, .25, 1)", fill: "both" });
    await ST.wait(470); scene.hideMini(-1); scene.fade(o.t, 1); requestAnimationFrame(() => requestAnimationFrame(() => el.remove()));
  };
})(globalThis);
