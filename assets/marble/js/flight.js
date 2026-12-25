/**
 * CREW MARBLE — 비행 장면: 공항을 떠나 구름 위를 날아 도착지가 보일 때까지(영상 없이 그림 몇 장 + 움직임)
 * 판 위의 이륙과 착륙 사이에 끼움(scene.fly 의 cut). 부르는 것은 app.js, 모양과 움직임은 css/flight.css. 누르면 바로 착륙으로
 *   o = { from: 출발 장소 id, to: 도착 장소 id, name: [출발 이름, 도착 이름], en: 도착 영어 이름, face: 탄 사람 얼굴, color, pay: START 를 지나며 받는 월급(없으면 안 지남), ms }
 */
(function (root) {
  const CM = root.CM, D = document, A = CM.assets, esc = (t) => CM.cards.esc(t);
  // 구름: 그림 번호, 층(far · mid · near), 처음 왼쪽 vw, 위 vh, 너비 vw
  const CLOUDS = [[1, "far", 2, 40, 44], [2, "far", 52, 46, 40], [0, "far", 104, 38, 46], [2, "mid", 26, 80, 58], [0, "mid", 48, 72, 66], [1, "mid", 112, 64, 60], [0, "near", 70, 80, 78], [1, "near", 196, -52, 84]];
  const get = (src) => { const im = new Image(); im.src = src; return im.decode ? im.decode().catch(() => {}) : Promise.resolve(); };
  const land = (id) => CM.places.get(id).type !== "chance"; // 찬스 칸은 미니어처가 없음
  async function flight(o) {
    if (D.hidden) return;
    const mini = (id, cls) => (land(id) ? `<img class="trip__m ${cls}" src="${A.mini(id).src}" alt="">` : "");
    await Promise.race([Promise.all([get(A.plane), get(A.mini(o.from).src), land(o.to) ? get(A.mini(o.to).src) : 0]), new Promise((k) => setTimeout(k, 600))]);
    const el = D.createElement("div"); el.className = `trip${o.pay && o.to !== "start" ? " is-via" : ""}`; el.style.cssText = `--ms:${Math.round(o.ms)}ms;--c:${o.color}`;
    const cl = (layer) => CLOUDS.filter((c) => c[1] === layer).map(([n, l, x, y, w]) => `<img class="trip__c is-${l}" src="effects/cloud-${n}.webp" alt="" style="left:${x}vw;top:${y}vh;width:${w}vw">`).join("");
    el.innerHTML = `<i class="trip__sun"></i>${cl("far")}${mini(o.from, "is-from")}${mini(o.to, "is-to")}${cl("mid")}${o.pay && o.to !== "start" ? mini("start", "is-via") : ""}${Array.from({ length: 7 }, (_, i) => `<i class="trip__w" style="top:${12 + (i * 37) % 62}vh;--d:${((i * 5) % 7) / 7}"></i>`).join("")}<div class="trip__p"><i></i><i></i><img src="${A.plane}" alt=""></div>${cl("near")}
      <div class="trip__t"><small>${esc(o.en)}</small><b>${esc(o.name[1])}</b><p><span>${esc(o.name[0])}</span><i>${o.pay && o.to !== "start" ? "<u>START</u>" : ""}<em>${o.face}</em></i><span>${esc(o.name[1])}</span></p></div>${o.pay ? `<div class="trip__s">${Array.from({ length: 9 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}<b>START ${o.to === "start" ? "도착" : "경유"}</b><span>월급 +${o.pay}</span></div>` : ""}<i class="trip__f"></i>`;
    D.body.append(el); let over; const tap = new Promise((k) => { over = k; }); el.addEventListener("click", (e) => { e.stopPropagation(); over(); });
    await Promise.race([CM.stage.wait(o.ms), tap]); el.classList.add("is-out"); setTimeout(() => el.remove(), 340);
  }
  CM.flight = flight;
})(globalThis);
