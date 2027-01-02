/**
 * CREW MARBLE — 무대: 화면 전환(구름) · 큰 순간 세 단계 · 눌러서 넘기기 · 첫 로딩
 *   작게(1초 안쪽)  scene.js 의 효과만. 판은 그대로
 *   중간(1.5초쯤)   look(칸으로 다가감) · star(현황판을 비춤) + title
 *   크게(2~3초)     한 장면(js/moment.js · slam.js): 독점 · 파산 · 랜드마크
 * 규칙 · 상태는 모름. 부르는 것은 app.js, 모양은 css/stage.css. 연출 설정(모두 · 짧게 · 끄기)은 app.js 가 mode 에 넣음
 */
(function (root) {
  const CM = root.CM, D = document, cv = D.getElementById("board"), hud = D.getElementById("hud"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const X = { mode: () => "all", scene: null }, off = () => still.matches || X.mode() === "off", add = (cls, html = "", at = D.body) => { const e = D.createElement("div"); e.className = cls; e.innerHTML = html; at.append(e); return e; };

  /* ---------- 기다림 · 넘기기 ---------- */
  // 연출이 도는 동안 판이나 빈 곳을 누르면 지금 일어난 일 하나를 바로 끝까지. 다음 일은 다시 보통 빠르기
  let rush = false, live = false, nth = 0; const waits = new Set();
  X.wait = (ms) => new Promise((ok) => { if (rush) return ok(); const end = () => { clearTimeout(t); waits.delete(end); ok(); }, t = setTimeout(end, ms); waits.add(end); });
  X.skip = () => { if (!live || rush) return; rush = true; if (X.scene) X.scene.rush(true); [...waits].forEach((f) => f()); };
  X.next = (on) => { live = on; nth++; if (!rush) return; rush = false; if (X.scene) X.scene.rush(false); }; // 일 하나가 시작 · 끝날 때마다 app.js 가 부름
  X.guard = (ms) => { X.next(false); const n = nth; setTimeout(() => { if (n === nth) live = true; }, ms); }; // 창 · 카드를 닫으며 한 번 더 누른 것이 다음 일을 통째로 넘기지 않게 잠깐만 막음
  D.addEventListener("click", (e) => { if (e.target === cv || e.target === D.body || e.target === D.documentElement || (e.target.closest && e.target.closest(".mm, .cut, .look, .slam, .shout, .lit"))) X.skip(); });

  /* ---------- 구름 지나기 ----------
     구름이 모여 화면을 덮으면 swap() 으로 화면을 바꾸고, 다시 갈라짐. down = 판으로 내려감, up = 하늘로 올라감 */
  const SKY = [[0, -8, 62, 78], [1, 40, 70, 74], [2, 58, -6, 70], [0, 66, 38, 60], [1, -22, 18, 66], [2, 16, 28, 82], [0, 24, -16, 58]]; // 그림, 왼쪽 vw, 위 vh, 너비 vw
  let going = null;
  function through(swap, dir = "down") {
    if (going) return going.catch(() => {}).then(() => through(swap, dir));
    return (going = pass(swap, dir).finally(() => { going = null; }));
  }
  const nap = (ms) => new Promise((k) => setTimeout(k, ms));
  // 구름은 무슨 일이 있어도 걷힘(사용자 2027-01-01 「이렇게 로딩이 멈추는 이유는 뭐야?」: swap 이나 움직임에서 오류가 나면 구름만 남았음). 화면은 꼭 한 번 바꾸고, 오류는 구름이 걷힌 뒤에 부른 쪽(app.js)으로 넘김
  // 어디서 얼마나 멈췄는지 이 기기에 적어 둠(아이폰에서만 생겨 여기서는 못 봄): 3초 넘게 걸리거나, 걷히기 전에 앱이 닫혔으면 화면에 한 줄로 알림(cm:slow → app.js)
  const NOTE = "cm.sky", note = (v) => { try { if (v) localStorage.setItem(NOTE, v); else localStorage.removeItem(NOTE); } catch (e) {} };
  let step = "", stepT = 0, took = []; const mark = (s) => { const t = performance.now(); if (step) took.push([step, t - stepT]); step = s; stepT = t; note(s); };
  X.stuck = () => { let v = null; try { v = localStorage.getItem(NOTE); } catch (e) {} note(null); return v; };
  async function pass(swap, dir) {
    took = []; step = ""; mark("구름 모으기");
    try { await cover(async () => { mark("판 바꾸기"); await swap(); mark("처음 그리기"); }, dir); }
    finally { mark(""); note(null); const all = took.reduce((n, x) => n + x[1], 0), top = took.slice().sort((a, b) => b[1] - a[1])[0]; if (all > 3000 && !D.hidden) dispatchEvent(new CustomEvent("cm:slow", { detail: `${top[0]} ${(top[1] / 1000).toFixed(1)}초` })); }
  }
  async function cover(swap, dir) {
    let did = false, bad = null; const old = [...D.querySelectorAll(".sky, .fog")], turn = async () => { did = true; try { await Promise.race([swap(), nap(6000)]); } catch (e) { bad = e; } };
    try { await sweep(turn, dir); } catch (e) { console.error("구름", e); D.querySelectorAll(".sky, .fog").forEach((x) => { if (!old.includes(x)) x.remove(); }); if (!did) await turn(); }
    if (bad) throw bad;
  }
  // 판을 두 장면 그릴 때까지 구름을 그대로 둠(무거운 첫 그림이 걷히는 움직임과 겹치지 않게). 길어도 0.6초
  const settled = () => Promise.race([nap(600), new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))]);
  async function sweep(swap, dir) {
    if (D.hidden) return void (await swap());
    if (off()) { const f = add("fog"); f.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, fill: "both" }); await nap(140); await swap(); f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "both" }); await nap(120); setTimeout(() => f.remove(), 100); return; }
    const up = dir === "up", k = X.mode() === "short" ? .7 : 1, IN = 520 * k, OUT = 760 * k, HOLD = 420 * k;
    const w = add("sky", "<i></i>" + SKY.map(([n, x, y, s]) => `<img src="effects/cloud-${n}.webp" alt="" style="left:${x}vw;top:${y}vh;width:${s}vw">`).join("")), fog = w.firstChild, cl = [...w.querySelectorAll("img")];
    if (CM.sound) CM.sound.play("fly", .45, up ? 1.1 : .85);
    const from = (i) => { const [, x, y, s] = SKY[i], dx = x + s / 2 - 50, dy = y + 20 - 50; return up ? `translate(${dx * .5}vw, -130vh) scale(1.15)` : `translate(${dx * 1.7 + Math.sign(dx || 1) * 40}vw, ${dy * .8 + 60}vh) scale(.7)`; };
    const to = (i) => { const [, x, y, s] = SKY[i], dx = x + s / 2 - 50, dy = y + 20 - 50; return up ? `translate(${dx * .6}vw, 135vh) scale(1.25)` : `translate(${dx * 2.4 + Math.sign(dx || 1) * 45}vw, ${dy * 1.5}vh) scale(2.1)`; };
    // 모이고 · 머물고 · 걷히는 것을 처음부터 한 움직임으로 걸어 둠: 판을 그리느라 스크립트가 멈춰도 구름은 화면 쪽에서 혼자 걷힘(아이폰에서 구름만 남던 문제 2027-01-02). 걷히는 때를 스크립트가 정하게 되돌리지 말 것
    const ALL = IN + HOLD + OUT, at = (ms) => ms / ALL, IE = "cubic-bezier(.3, .1, .3, 1)", OE = "cubic-bezier(.5, 0, .75, .5)";
    cl.forEach((c, i) => c.animate([{ transform: from(i), opacity: .5, easing: IE }, { transform: "none", opacity: 1, offset: at(IN - (SKY.length - i) * 12) }, { transform: "none", opacity: 1, offset: at(IN + HOLD), easing: OE }, { transform: to(i), opacity: up ? 1 : 0, offset: at(ALL - 60 + i * 10) }, { transform: to(i), opacity: up ? 1 : 0 }], { duration: ALL, fill: "both" }));
    fog.animate([{ opacity: 0 }, { opacity: .25, offset: at(IN * .45) }, { opacity: 1, offset: at(IN) }, { opacity: 1, offset: at(IN + HOLD) }, { opacity: .3, offset: at(IN + HOLD + OUT * .36) }, { opacity: 0, offset: at(IN + HOLD + OUT * .8) }, { opacity: 0 }], { duration: ALL, fill: "both" });
    const t0 = performance.now(), left = () => Math.max(0, t0 + IN + HOLD - performance.now());
    await nap(IN + 20); await swap(); await nap(0); await settled(); await nap(left()); mark("구름 걷기"); w.style.pointerEvents = "none";
    const see = D.getElementById("layer"), hero = up && !see.hidden ? see.querySelector(".vic") : cv; // 내려가면 판이 다가오고, 올라가면 승리 화면이 자리 잡음
    if (hero) hero.animate(up ? [{ scale: 1.14, translate: "0 -5%" }, { scale: 1, translate: "0 0" }] : [{ scale: .74 }, { scale: 1 }], { duration: OUT + 200, easing: "cubic-bezier(.15, .75, .25, 1)" });
    await nap(Math.max(0, t0 + ALL - 160 * k - performance.now())); setTimeout(() => w.remove(), 220);
  }

  /* ---------- 판 여는 로딩 화면 ----------
     시작 신호를 받는 즉시 화면을 덮고(뒤의 대기방을 가림), 판이 다 그려지고 모두 준비되면 구름이 갈라지며 판으로(사용자 2027-01-02 「화면 차라리 로딩중을 넣어. 지금은 대기방 화면이 멈춰있다」).
     비행기 · 점은 transform · opacity 로만 움직여(css/stage.css) 판을 그리느라 스크립트가 멈춰도 계속 움직임 — left · margin 으로 바꾸지 말 것. 구름만 덮는 through 로 되돌리지 말 것 */
  let ld = null, ldT = [];
  X.load = {
    open(text) { X.load.drop(); ldT = []; ld = add("ld", `<div class="ld__s"><i></i>${SKY.map(([n, x, y, s]) => `<img src="effects/cloud-${n}.webp" alt="" style="left:${x}vw;top:${y}vh;width:${s}vw">`).join("")}</div><div class="ld__b" role="status">${X.boot("", 0)}<div class="ld__n"><strong>0%</strong><span class="ld__d"><s></s><s></s><s></s></span></div><ul class="ld__w"></ul></div>`); X.load.say(text); return ld; },
    say(text) { const b = ld && ld.querySelector(".boot b"); if (b && b.textContent !== text) b.textContent = text; },
    // p = 내 로딩률(0~100), who = [{ name, p, off, c, me }] 온라인이면 사람마다
    rate(p, who = []) {
      if (!ld) return; const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, ul = ld.querySelector(".ld__w"); ld.querySelector(".boot").style.setProperty("--p", p / 100); put(ld.querySelector(".ld__n strong"), p + "%"); if (ul.children.length !== who.length) ul.innerHTML = who.map(() => "<li><b></b><i></i><em></em></li>").join("");
      who.forEach((w, k) => { const li = ul.children[k]; li.className = (w.p >= 100 ? "is-ok" : "") + (w.me ? " is-me" : ""); li.style.cssText = `--c:${w.c};--p:${w.p / 100}`; put(li.children[0], w.name); put(li.children[2], w.off && w.p < 100 ? "연결 끊김" : w.p + "%"); });
    },
    out(f) { if (!ld || ld.querySelector(".ld__x")) return; const b = D.createElement("button"); b.className = "bt ld__x"; b.textContent = "나가기"; b.onclick = f; ld.append(b); }, // 오래 기다리면 나갈 수 있게
    step(name, wait) { const t = performance.now(), v = ldT[ldT.length - 1]; if (v) v.ms = t - v.t; if (name) ldT.push({ name, t, ms: 0, wait }); note(name && !wait ? name : null); }, // 어느 단계가 얼마나 걸렸는지(다른 사람을 기다린 시간은 빼고 셈)
    get took() { return ldT.map((v) => `${v.name} ${(v.ms / 1000).toFixed(1)}초`).join(" · "); },
    drop() { if (ld) ld.remove(); ld = null; note(null); },
    async close() { // 구름이 갈라지고 판이 다가옴
      if (!ld) return; const e = ld; ld = null; X.load.step(null); const mine = ldT.filter((v) => !v.wait), all = mine.reduce((n, v) => n + v.ms, 0); if (all > 8000 && !D.hidden) dispatchEvent(new CustomEvent("cm:slow", { detail: X.load.took }));
      e.style.pointerEvents = "none"; if (D.hidden) return e.remove(); const soft = off(), ms = soft ? 220 : 760 * (X.mode() === "short" ? .7 : 1); setTimeout(() => e.remove(), ms + 60); // 아래에서 오류가 나도 꼭 치워짐
      try {
      e.querySelector(".ld__b").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "both" });
      if (soft) e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: "both" });
      else {
        if (CM.sound) CM.sound.play("fly", .45, .85); e.querySelectorAll(".ld__s img").forEach((c, i) => { const [, x, y, s] = SKY[i], dx = x + s / 2 - 50, dy = y + 20 - 50; c.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx * 2.4 + Math.sign(dx || 1) * 45}vw, ${dy * 1.5}vh) scale(2.1)`, opacity: 0 }], { duration: ms, easing: "cubic-bezier(.5, 0, .75, .5)", fill: "both" }); });
        e.querySelector(".ld__s i").animate([{ opacity: 1 }, { opacity: .3, offset: .36 }, { opacity: 0, offset: .8 }, { opacity: 0 }], { duration: ms, fill: "both" }); cv.animate([{ scale: .74 }, { scale: 1 }], { duration: ms + 200, easing: "cubic-bezier(.15, .75, .25, 1)" });
      }
      } catch (x) { console.error("로딩 걷기", x); } await nap(ms * .8);
    },
  };
  // 판이 다 그려질 때까지: 가벼운 장면이 이어서 세 번 나오면 끝(길어도 max)
  X.calm = (max = 1500) => Promise.race([nap(max), new Promise((ok) => { let n = 0, t = performance.now(); const go = (now) => { n = now - t < 120 ? n + 1 : 0; t = now; if (n >= 3) ok(); else requestAnimationFrame(go); }; requestAnimationFrame(go); })]);

  /* ---------- 중간: 칸 · 현황판으로 시선 ---------- */
  function shake(px) { if (!still.matches && px > .5) [cv, sea].forEach((e) => e.animate([0, 1, -.62, .34, -.16, 0].map((v, i) => ({ translate: `${i % 2 ? px * .35 * v : 0}px ${px * v}px` })), { duration: 250, easing: "ease-out" })); }
  // 판 그림을 옮기고 키움(화면 px). 판을 다시 그리지 않고 그림째 움직여 가벼움
  const sea = D.getElementById("sea"), put = (t) => { cv.style.transform = sea.style.transform = t; }; // sea: 판 위에 놓인 조각(팀 총자산)도 판과 한 몸으로
  const view = (x, y, z, tx, ty) => put(`translate(${x * (1 - z) + tx}px, ${y * (1 - z) + ty}px) scale(${z})`);
  const keep = (v, lo, hi) => Math.max(Math.min(lo, 0), Math.min(Math.max(hi, 0), v)); // 옮기는 폭을 판 그림의 끝이 드러나지 않는 데까지만
  // 말 따라가기: at() = 말 자리. 두 번 걸러 부드럽게 다가가며 따라가다 free() 를 부르면 전체 판으로
  let cam = null;
  function follow(at, zoom) {
    if (off() || D.hidden || (X.scene && X.scene.zoom() > 1.01)) return; const old = cam, c = cam = old || { x: innerWidth / 2, y: innerHeight * .52, z: 1, tx: 0, ty: 0, a: innerWidth / 2, b: innerHeight * .52 }; c.at = at; c.to = zoom; if (old) return;
    cv.classList.add("is-cam"); D.body.classList.add("is-cam"); let last = performance.now();
    const go = (now) => {
      if (cam !== c) return; const dt = Math.min(60, now - last), k = 1 - Math.exp(-dt / 190), [x, y] = c.at(); last = now; c.a += (x - c.a) * k; c.b += (y - c.b) * k; c.x += (c.a - c.x) * k; c.y += (c.b - c.y) * k; c.z += (c.to - c.z) * k;
      const p = (c.z - 1) / Math.max(.01, c.to - 1); c.tx = (innerWidth / 2 - c.x) * .5 * p; c.ty = (innerHeight * .5 - c.y) * .5 * p;
      const z = c.z - 1; c.tx = keep(c.tx, (c.x - innerWidth) * z, c.x * z); c.ty = keep(c.ty, (c.y - innerHeight) * z, c.y * z); /* 판 그림의 끝이 화면 안으로 들어와 잘려 보이지 않게 */ view(c.x, c.y, c.z, c.tx, c.ty); requestAnimationFrame(go);
    }; requestAnimationFrame(go);
  }
  function free(now) { if (!cam) return; cam = null; D.body.classList.remove("is-cam"); cv.classList.remove("is-cam"); if (now) { cv.style.transition = sea.style.transition = "none"; put(""); void cv.offsetWidth; cv.style.transition = sea.style.transition = ""; } else { void cv.offsetWidth; put(""); } }
  // 칸(x, y)으로 다가가며 둘레를 어둡게. 돌려받은 함수를 부르면 원래대로
  function look(x, y, o = {}) {
    if (off()) return () => {}; free(); const e = D.createElement("div"); e.className = "look"; e.style.cssText = `--x:${x}px;--y:${y}px;--r:${o.r || 160}px;--al:${o.dark || .6}`; cv.after(e); D.body.classList.add("is-look");
    const z = o.zoom || 1.35, tx = keep((innerWidth / 2 - x) * .45, (x - innerWidth) * (z - 1), x * (z - 1)), ty = keep((innerHeight * .52 - y) * .55, (y - innerHeight) * (z - 1), y * (z - 1)); view(x, y, z, tx, ty); e.style.setProperty("--tx", tx + "px"); e.style.setProperty("--ty", ty + "px");
    let done = false; return () => { if (done) return; done = true; e.classList.add("is-out"); put(""); D.body.classList.remove("is-look"); setTimeout(() => e.remove(), 320); };
  }
  function star(k, ms = 1500, tag = "") { // 현황판 하나를 비춤(기다리지 않아도 됨)
    const p = hud.querySelector(`#plates [data-k="${k}"]`); if (!p || off()) return X.wait(200); const r = p.getBoundingClientRect(), dim = D.createElement("div"); dim.className = "look look--p"; cv.after(dim);
    const b = add("lit", `<i></i>${tag ? `<b>${tag}</b>` : ""}`); b.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--c:${CM.assets.SEATS[k].color}`; b.classList.toggle("is-low", r.top > innerHeight / 2); b.classList.toggle("is-right", r.left > innerWidth / 2);
    const end = () => { dim.classList.add("is-out"); b.classList.add("is-out"); setTimeout(() => { dim.remove(); b.remove(); }, 320); }; return X.wait(ms).then(end);
  }
  function title(small, text, color) { const t = add("mtitle", `<small>${small}</small><b>${text}</b>`); t.style.setProperty("--c", color); return () => { t.classList.add("is-out"); setTimeout(() => t.remove(), 300); }; }

  /* ---------- 첫 로딩: 비행기가 날아가는 진행 막대 ---------- */
  X.boot = (t, p) => `<div class="boot${p == null ? " is-loop" : ""}"${p == null ? "" : ` style="--p:${p}"`}>${CM.assets.logo()}<div class="boot__f"><i></i><img src="effects/plane.webp" alt=""></div><b>${t}</b></div>`;
  X.progress = (p) => { const b = D.querySelector(".boot"); if (b) b.style.setProperty("--p", p); };
  const get = (src) => { const im = new Image(); im.src = src; return im.decode ? im.decode().catch(() => {}) : Promise.resolve(); };
  X.first = () => { const u = getComputedStyle(D.getElementById("home")).backgroundImage.match(/url\("?([^")]+title[^")]*)"?\)/); return Promise.race([u ? get(u[1]) : 0, nap(2500)]); }; // 대표 그림이 먼저 보인 뒤에 게임 그림을 받기 시작
  X.clouds = () => Promise.all([0, 1, 2].map((n) => get(`effects/cloud-${n}.webp`)));
  let warm = false; X.warm = () => { if (warm) return; warm = true; const go = () => { get(CM.assets.vic() ? "board/yw-victory.webp" : CM.assets.fx("board/victory")); Object.values(CM.moment.art).forEach((a) => get(a.src)); ["board/landmark-stage", "effects/impact"].forEach((n) => get(CM.assets.fx(n))); get("effects/impact-dust.webp"); [1, 2, 3, 4].forEach((n) => get(CM.assets.rank(n))); }; (root.requestIdleCallback || ((f) => setTimeout(f, 1200)))(go, { timeout: 4000 }); }; // 첫 화면이 뜬 뒤 한가할 때

  // 1위가 바뀌면(현황판 쪽에서 보내는 cm:rank) 그 현황판을 잠깐 비춤(팀전은 총자산 명판에서 터지므로 빼고 — flip.js). 진행을 멈추지 않음
  addEventListener("cm:rank", (e) => { const d = e.detail || {}; if (d.to === 1 && d.from > 1 && !D.querySelector(".mm, .sky, .lit, .sco")) star(d.seat, 1500); });
  CM.stage = Object.assign(X, { through, shake, follow, free, view, look, star, title, get busy() { return !!going || !!ld; } });
})(globalThis);
