/**
 * CREW MARBLE — 레벨 업 장면: 캐릭터가 튀어나오고 「LEVEL UP!」이 찍힌 뒤 숫자가 바뀌고, 새로 지을 수 있는 건물이 열림. 누르면 넘어감
 * 규칙 · 상태는 모름. 부르는 것은 app.js(내 레벨 업만), 모양과 움직임은 css/levelup.css. 레벨이 오를수록 화려함(is-t2 · t3 · t4)
 *   o = { char, lv: 새 레벨, seat, build: 새로 풀린 건물 단계(없으면 0), rate: 길이 배율 }
 * 글자 그림은 words/levelup.webp(사용자 제작) · lv-1~4.webp(scripts/marble/wordart.py)
 */
(function (root) {
  const CM = root.CM, D = document, A = CM.assets, CH = CM.characters, E = CM.economy;
  const NAME = { build: "건설비", salary: "월급", more: "한 번 더 굴리기", control: "주사위 적중", deal: "인수 비용", fee: "내는 통행료", luck: "마카오 · 따라잡기", omen: "카드 두 장", recycle: "캡슐 재활용", agenda: "안건 고르기", ad: "가게 홍보", wide: "놀이 성공 폭" }, LEN = [0, 0, 2300, 2500, 3000] /* css/levelup.css 가 적힌 길이. 실제 길이는 tempo.js 의 level */;
  const get = (src) => { const im = new Image(); im.src = src; return im.decode ? im.decode().catch(() => {}) : Promise.resolve(); };
  async function levelup(o) {
    if (D.hidden) return; const c = CH.of(o.char), top = o.lv >= CH.MAX, who = A.pose(o.char, "joy", o.seat), house = !o.build ? "" : o.build > 3 ? A.mini(CM.maps.now === "space" ? "saturn" : "paris").src : A.building(null, o.build, o.seat);
    const word = A.art("levelup"), num = (n) => A.art("lv-" + n);
    await Promise.race([Promise.all([get(who), get(word), get(num(o.lv)), house && get(house)]), new Promise((k) => setTimeout(k, 500))]);
    const el = D.createElement("div"), n = [0, 0, 16, 26, 44][o.lv] || 16; el.className = `lvup is-t${o.lv}${top ? " is-top" : ""}`; el.style.setProperty("--k", c.color);
    el.innerHTML = `<i class="lvup__r"></i><i class="lvup__g"></i><i class="lvup__o"></i>${Array.from({ length: n }, (_, i) => `<i class="lvup__s" style="--a:${(i * 137.5) % 360}deg;--l:${38 + (i * 29) % 46};--d:${((i * 7) % 10) / 22}s;--z:${1.1 + ((i * 5) % 7) / 4}vh"></i>`).join("")}
      <img class="lvup__w" src="${who}" alt=""><div class="lvup__t"><img class="lvup__h" src="${word}" alt="LEVEL UP!">
      <div class="lvup__b"><div class="lvup__l"><p class="lvup__n"><small>Lv.</small><span><img src="${num(o.lv - 1)}" alt=""><img src="${num(o.lv)}" alt="${o.lv}"></span></p><p class="lvup__a">${CH.club() ? c.ability : NAME[c.kind]} <b>${CH.show(o.char, o.lv)}</b></p>${top && c.top ? `<p class="lvup__a lvup__x">${c.top.name}<small>${CM.maps.cash(c.top.text)}</small></p>` : ""}</div>
      ${house ? `<figure class="lvup__c"><i></i><img src="${house}" alt=""><img src="${house}" alt=""><figcaption>${E.step("levels")[o.build]}</figcaption></figure>` : ""}</div></div>`;
    D.body.append(el); let over; const tap = new Promise((k) => { over = k; }); el.addEventListener("click", (e) => { e.stopPropagation(); over(); });
    const ms = (CM.tempo.level[o.lv] || CM.tempo.level[2]) * o.rate, k = ms / (LEN[o.lv] || LEN[2]); el.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = 1 / k; });
    if (top) setTimeout(() => el.isConnected && CM.stage.shake(7), 420 * k);
    await Promise.race([CM.stage.wait(ms), tap]); el.classList.add("is-out"); setTimeout(() => el.remove(), 300);
  }
  CM.levelup = levelup;
})(globalThis);
