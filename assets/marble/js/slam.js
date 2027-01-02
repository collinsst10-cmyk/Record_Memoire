/**
 * CREW MARBLE — 미니어처가 쾅! (2026-12-26, 사용자 「랜드마크 건설! 하는 표현 · 미니어처가 보드판에 쾅하고 등장」 「뒤가 어색하다 · 쾅 이펙트도 별로」 → 무대와 충격 빛은 사용자가 만든 그림)
 *   big(랜드마크, 1.75초)  칸으로 다가가며 작은 건물이 사라짐 → 전용 무대(board/landmark-stage)로 바뀜 → 하늘에서 떨어짐 → 쾅(눌림 · 충격 빛 · 먼지구름 · 흔들림) → 「랜드마크 / 건설!」 → 통행료 → 판의 그 칸에 놓여 있음
 *   sight(산 관광지, 1.6초)  해 뜨는 전망대(board/stage-sight)로 바뀜 → 그 관광지가 내려앉음 → 그곳만의 효과(js/sights.js)와 이름 · 통행료(사용자 2026-12-28 「관광지 부분도 개선 필요함」)
 *   작게  판에서 살짝 다가감 → 떨어짐 → 쿵 → 바로 돌아옴
 * 충격 빛(effects/impact)은 뒤쪽 절반을 미니어처 뒤, 앞쪽 절반을 앞에 겹침. 누르면 넘어감(stage.js 의 wait · skip)
 * o = { t 칸, id 장소, big, color, face 지은 사람 얼굴, place, was · now 통행료 글, k 길이 배율(1 = 보통), snd(이름, 크기, 높이) }
 */
(function (root) {
  const CM = root.CM, A = CM.assets, D = document, cv = D.getElementById("board"), still = matchMedia("(prefers-reduced-motion: reduce)");
  // 무대 그림(16:9)에서 윗면 마름모의 가운데 x · y 와 너비(그림 크기에 대한 비율)
  const HZ = { src: "board/hz-landmark-stage.webp", x: .687, y: .8, w: .5, at: .78, r: 9 / 16 }, CELL = { ...HZ, w: .4 }, LAND = { src: "board/landmark-stage.webp", x: .687, y: .556, w: .528, at: .78, r: 9 / 16 }, VIEW = { src: "board/stage-sight.webp", x: .7125, y: .556, w: .4, at: .8, r: 81 / 160 }, BASE = 448 / 640; // at = 화면이 그림보다 좁을 때 보여 줄 가로 자리, BASE = 미니어처 그림에서 받침이 차지하는 너비
  const burst = (k) => `<i class="slam__fx slam__fx--${k}"><img src="${A.fx("effects/impact")}" alt=""><img src="${A.fx("effects/impact")}" alt=""></i>`;
  const dust = (k) => `<i class="slam__fx slam__fx--${k} is-dust"><img src="effects/impact-dust.webp" alt=""></i>`; // 바닥을 따라 밀려나는 먼지구름
  const conf = (n) => Array.from({ length: n }, (_, i) => `<i class="conf" style="--x:${(i * 61) % 100};--y:0;--d:${((i * 37) % 50) / 10}s;--s:${.5 + (i % 5) * .18}"></i>`).join("");

  // 미니어처 그림에서 꼭대기가 시작되는 높이(0~1). 탑의 높이에 맞춰 화면에 꽉 차게 키우려고 봄
  async function tip(src) { const im = new Image(), n = 48, c = D.createElement("canvas"); im.src = src; try { await im.decode(); c.width = c.height = n; const q = c.getContext("2d"); q.drawImage(im, 0, 0, n, n); const a = q.getImageData(0, 0, n, n).data; for (let i = 3; i < a.length; i += 4) if (a[i] > 14) return Math.max(0, (i >> 2) / n / n - .035); /* 가는 첨탑 끝 여유 */ } catch (e) { /* 못 읽으면 가장 높은 탑으로 봄 */ } return .04; }

  const ready = () => ["landmark", "build"].forEach((k) => { const i = D.createElement("template"); i.innerHTML = A.word(k, ""); new Image().src = i.content.firstChild.src; }); // 글자 그림(사용자 제작)을 떨어지는 동안 미리 받음
  CM.slam = async function (o) {
    const ST = CM.stage, scene = ST.scene, big = !!(o.big || o.sight), dark = CM.maps.now === "horror", file = dark && o.big && CM.casefile.DRAWN[o.id] ? { src: CM.casefile.art(o.id, 4), anchor: [.5, .97] } : null /* 공포맵: 그림이 있는 땅은 건물 대신 「실체」 사건 사진이 떨어짐 */, STAGE = dark ? (o.sight ? CELL : file ? { ...HZ, y: .97 } : HZ) : o.sight ? VIEW : LAND; if (still.matches || D.hidden) { scene.redraw(); scene.pop(o.t); return; }
    ST.free(true); scene.hideMini(o.t); if (o.big) scene.raze(o.t); /* 서 있던 작은 건물이 먼저 톡톡 사라짐(약 0.4초) */ scene.fade(o.t, .25);
    if (o.big) ready(); const top = file ? 0 : big ? await tip(A.mini(o.id).src) : 0, b = scene.miniBox(o.t), W = innerWidth, H = innerHeight, z = big ? 1.9 : Math.max(1.6, Math.min(3, H * .46 / b.s)), bx = W * .5, by = H * (big ? .56 : .64);
    const sw = Math.max(W, H / STAGE.r), sh = sw * STAGE.r, sx = (W - sw) * STAGE.at, sy = Math.max(H - sh, (H - sh) * .1), m = file || A.mini(o.id); // 무대 그림이 화면을 채우는 크기 · 자리
    const ax = big ? sx + sw * STAGE.x : bx, ay = big ? sy + sh * STAGE.y : by, an = big ? m.anchor : b.anchor, size = big ? Math.min(sw * STAGE.w * .8 / BASE, (ay - H * .03) / (an[1] - top)) : b.s * z /* 높은 탑도 화면 위로 잘리지 않게 */, base = size * (big ? BASE : .62);
    const LEN = o.sight ? 3000 : big ? 3600 : 1350, HIT = o.sight ? 780 : big ? 1050 : 520, /* css/slam.css 가 적힌 길이. 실제 길이는 tempo.js 의 scene 이고 움직임이 그만큼 빨라짐 */ k = o.k * CM.tempo.scene[o.big ? "landmark" : "sight"] / LEN, ms = LEN * k, rate = 1 / k, el = D.createElement("div");
    el.className = `slam${big ? " is-big" : ""}${o.sight ? " is-sight" : ""}${file ? " is-case" : ""}`; el.style.cssText = `--x:${ax}px;--y:${ay}px;--m:${size}px;--w:${base}px;--mx:${-an[0] * 100}%;--my:${-an[1] * 100}%;--ox:${an[0] * 100}%;--oy:${an[1] * 100}%;--c:${o.color};--hit:${HIT / 1000}s`;
    el.innerHTML = `<div class="slam__s">${big ? `<img class="slam__bg" src="${STAGE.src}" alt="" style="left:${sx}px;top:${sy}px;width:${sw}px;height:${sh}px">` : `<i class="slam__dark"></i>`}<i class="slam__beam"></i><i class="slam__sh"></i>${burst("back")}${dust("back")}${o.sight ? `<canvas class="slam__sg"></canvas>` : ""}<div class="slam__m">${big ? `<img src="${m.src}" alt="">` : "<canvas></canvas>"}</div>${burst("front")}${dust("front")}${o.sight ? `<canvas class="slam__sg"></canvas>` : ""}</div>`
      + (big ? `${conf(26)}<div class="slam__t"><small>${o.face ? `<img src="${o.face}" alt="">` : ""}${o.place}</small>${o.sight ? `<b>${o.title}</b>` : `<b>${A.word("landmark", "랜드마크")}</b><em>${A.word("build", "건설!")}</em>`}${o.now ? `<span>통행료 ${o.was ? `<s>${o.was}</s>` : ""}<strong>${o.now}</strong></span>` : ""}</div>` : "") + (dark && o.sight ? CM.hauntfx.seal : "") + `<i class="slam__flash"></i>`;
    // 관광지마다의 효과(js/sights.js)를 큰 그림에서도: 뒤 · 앞 두 장
    if (o.sight) { const c = [...el.querySelectorAll(".slam__sg")], dp = Math.min(1.5, root.devicePixelRatio || 1), f = [CM.sights.back[o.id], CM.sights.front[o.id]], t0 = performance.now(); c.forEach((v) => { v.width = W * dp; v.height = H * dp; }); const go = (now) => { if (!el.isConnected) return; f.forEach((g, i) => { if (!g) return; const q = c[i].getContext("2d"); q.setTransform(dp, 0, 0, dp, 0, 0); q.clearRect(0, 0, W, H); q.save(); g(q, ax, ay, size, (now - t0) / 1000 + 1, true); q.restore(); }); requestAnimationFrame(go); }; requestAnimationFrame(go); }
    const pic = el.querySelector(".slam__m canvas"); if (pic && b.img) { pic.width = b.img.width; pic.height = b.img.height; pic.getContext("2d").drawImage(b.img, 0, 0); } // 판에 놓일 그림 그대로
    D.body.append(el); D.body.classList.add("is-look"); if (big) D.body.classList.add("is-slam"); ST.view(b.x, b.y, z, bx - b.x, by - b.y);
    el.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = rate; });
    const at = (t, f) => setTimeout(f, t * k), jobs = [
      at(big ? 560 : 40, () => o.snd(big ? "drop" : "fly", big ? .4 : .25, .7)),
      at(HIT, () => { if (o.big) { o.snd("landmark", .75); o.snd("hit", .69, .8); } else o.snd("thud", .5); if (navigator.vibrate) try { navigator.vibrate(big ? 60 : 25); } catch (e) { /* 진동 없는 기기 */ } }),
    ].concat(o.big ? [at(1350, () => o.snd("pop", .45)), at(1680, () => o.snd("press", .57, .7))] : []);
    await ST.wait(ms); jobs.forEach(clearTimeout);
    el.classList.add("is-out"); D.body.classList.remove("is-look", "is-slam"); cv.style.transform = "";
    if (big) { scene.hideMini(-1); scene.fade(o.t, 1); await ST.wait(300); el.remove(); return; } // 무대가 걷히면 판의 그 칸에 놓여 있음
    // 작게: 판으로 돌아가며 미니어처도 제자리로
    const f = el.querySelector(".slam__m");
    f.getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { a.cancel(); } });
    f.animate([{ transform: "none" }, { transform: `translate(${b.x - ax}px, ${b.y - ay}px) scale(${b.s / size})` }], { duration: 480, easing: "cubic-bezier(.2, .85, .25, 1)", fill: "both" });
    await ST.wait(470); scene.hideMini(-1); scene.fade(o.t, 1); requestAnimationFrame(() => requestAnimationFrame(() => el.remove()));
  };
})(globalThis);
