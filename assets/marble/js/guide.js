/**
 * CREW MARBLE — 게임 방법: 첫 화면의 「게임 방법」. 숫자는 모두 economy.js 에서 읽으므로 규칙을 바꾸면 글도 따라 바뀜(문장이 달라지는 규칙이면 여기도 고칠 것)
 * 주제 하나 = 한 면(그림 + 서너 줄)이라 휴대폰에서도 스크롤 없음. 모양은 css/ease.css. show(open) — open(html, 이름표) 은 app.js 의 창 열기
 */
(function (root) {
  const pct = (v) => `${Math.round(v * 100)}%`;
  function text(E, M) { // [제목, [한 줄씩]]
    const L = E.step("levels"), C = E.chase, K = E.catch, up = E.steps().slice(1).map((lv) => [L[lv], E.step("unlockLap")[lv] - 1]).filter((x) => x[1] > 0);
    return [
      ["이기는 법", ["시간이 끝났을 때 총자산이 가장 많으면 이겨요", "상대가 모두 파산하면 바로 이겨요", `색깔 ${E.win.colorGroups}개, 자연 관광지 4곳, 판의 한 줄을 독점해도 이겨요`, ...(E.play ? [`용원 맵은 관광지 대신 구슬! 미니게임에서 이겨 정해진 수를 먼저 모으면 끝이에요. 모을 수는 게임 시간과 인원마다 달라요`] : [])]],
      ["주사위", ["단추를 꾹 눌러 막대를 맞추고 놓으면 원하는 숫자가 더 잘 나와요", "더블이면 한 번 더 굴리고, 세 번 이어지면 리조트에서 쉬어요"]],
      ["땅과 건물", ["빈 땅은 사고, 내 땅에 다시 오면 건물을 올려요", `한 바퀴 돌 때마다 큰 건물이 풀려요 (${up.map(([n, l]) => `${n} ${l}바퀴`).join(", ")})`, `같은 색을 모두 가지면 통행료가 ${E.monopoly.rate}배예요`, "통행료를 낸 뒤에는 그 도시를 인수할 수 있어요", "관광지는 건물 없이 통행료만 받아요", ...(E.step("sell") ? ["돈이 모자라 땅을 팔면 땅값은 그대로, 건물은 반값을 받아요"] : [])]],
      ["특별한 칸", ["START를 지나면 월급을 받고, 딱 도착하면 내 도시 하나를 키워요", "찬스는 카드 한 장, 국세청은 세금, 공항은 원하는 곳으로", `올림픽은 내 도시 한 곳의 통행료를 ${E.olympics.rate}배로 올려요`, `마카오는 홀짝을 맞혀 건 돈의 ${E.macau.mult.join(", ")}배까지 도전해요`]],
      // 첫 화면에서는 맵이 아직 세계 여행이라 용원 돈(1만 = 50원, maps.js 의 won)으로 직접 적음
      E.gym && ["용원 맵", ["36칸이라 더 빨리 돌고, 용원초에 딱 멈추면 공짜로 하나를 키워요", "어시장은 통발과 갈매기 중 하나, 벼룩시장은 가게 맞바꾸기", `헬스 404는 ${E.gym.seconds}초 연타로 운동하고, 인형뽑기는 단추 한 번! 어떤 인형이 걸릴지 몰라요`, `버스는 다음 차례에 어디든! 요금은 한 칸에 ${(E.bus.per * 50).toLocaleString("ko-KR")}원이에요`, ...(((Y) => (Y && Y.surge ? [`누군가 ${Y.surge.map(([l, r]) => `${l}바퀴를 돌면 ${r}배`).join(", ")}로 모든 이용료가 올라요`, `핫플레이스는 누군가 ${Y.hotAfter}바퀴를 돈 뒤에 열려요`] : []))((E.stages || {}).yongwon))]],
      E.horror && ["공포 맵", ["36칸을 돌며 무서운 곳을 사요. SCP 다섯 곳을 모두 모으면 바로 이겨요", "톡투미에서 손을 잡으면 귀신이 좋은 일이나 나쁜 일을 해요", `백룸은 문 ${E.horror.door.first}개 중 하나만 진짜! 갇히면 다음 차례부터 문 ${E.horror.door.later}개나 ${M(E.horror.door.fee)}`, "피자가게는 모자 쓴 곰을 먼저 찾기, 흉가체험은 귀신이 오기 전에 방송 끄기", "심야괴담회는 쌓인 상금을 받거나, 원하는 땅이나 SCP로 가요", "SCP 출처: SCP 재단 위키 · Moto42, Dr Gears, Epic Phail Spy, Gabriel Jade, djkaktus, Dr Dan, ProfSnider · CC BY-SA 3.0"]],
      E.items && root.CM && root.CM.stall && ((SL) => ["캡슐", ["캡슐뽑기의 손잡이를 돌려 얻고, 내 차례에 주사위 옆 단추로 써요", "황금 캡슐 넷과 검은 캡슐 넷은 드물게 나와요", ...E.items.list.map((id) => `${SL.gold(id) ? "황금 " : SL.dark(id) ? "검은 캡슐 " : ""}${SL.who(id)}: ${SL.ITEMS[id][1]}`)]])(root.CM.stall),
      K && ["따라잡기", [`주사위로 상대 말과 같은 칸에 도착하면 ${pct(K.chance)} 확률로 돈을 뺏어요`, `뺏는 돈은 상대 현금의 ${[].concat(K.rate).map((r) => Math.round(r * 100)).join(", ")}%${[].concat(K.rate).length > 1 ? " 가운데 하나가 무작위로 나와요" : "예요"}`]],
      ["팀전", ["같은 팀은 색도 하나! 땅을 합쳐 독점하고 함께 이겨요", ...(E.team.joint ? [E.team.share ? "팀원 땅도 내 땅처럼! 통행료는 무료, 내 돈으로 건물을 올려 줘요" : "팀원 땅은 무료, 도시라면 내 돈으로 건물을 지어 줘요", ...(E.team.share ? ["START 개발 · 올림픽 · 찬스카드도 팀원 도시에 쓸 수 있어요"] : [])] : ["팀원 땅은 무료예요"]), ...(E.team.meet ? [`주사위로 팀원과 같은 칸에 서면 하이파이브! 둘 다 ${M(E.team.meet)}`] : []), `돈이 모자라면 팀원에게 ${E.team.aidUses}번까지 부탁할 수 있어요`]],
      E.late && ["후반전", [`누군가 ${E.late.laps}바퀴를 돌면 시작돼요`, ...(E.late.gold ? ["황금카드가 먼저 나와요"] : []), ...(E.late.allIn ? ["마카오에서 올인을 할 수 있지만 맞힐 확률은 더 낮아요"] : []), ...(C ? [`1등이 2등보다 ${C.on}배 이상 앞서면 추격전! 1등은 통행료를 ${C.toll}배 ${K && C.catch > K.chance ? `내고, 따라잡힐 확률이 ${pct(C.catch)}가 돼요` : "내요"}`] : [])]],
    ].filter(Boolean);
  }
  if (typeof module === "object" && module.exports) { module.exports = { text }; return; }
  const CM = root.CM, esc = CM.cards.esc;
  // 주제마다 그림 하나(캡컷 guide-v1.png 한 벌, 주사위는 던지기 단추 그림. 제목으로 찾으므로 제목을 바꾸면 여기도)
  const ART = { "이기는 법": "ui/guide-win.webp", "팀전": "ui/guide-win.webp", "주사위": "ui/dice-button.webp?v=2", "땅과 건물": "ui/guide-land.webp", "특별한 칸": "ui/guide-tiles.webp", "따라잡기": "ui/guide-catch.webp", "후반전": "ui/guide-late.webp", "용원 맵": "ui/guide-yongwon.webp", "공포 맵": "ui/guide-horror.webp?v=1" };
  function show(open) {
    const all = text(CM.economy, CM.money); let at = 0;
    open(`<article class="set gd" data-gfx-on><h2>게임 방법</h2><nav class="gd__t" role="tablist">${all.map(([h], k) => `<button role="tab" data-at="${k}">${esc(h)}</button>`).join("")}</nav><div class="gd__b"></div><div class="two"><button class="bt" data-x>닫기</button><button class="bt bt--go" id="gNext">다음</button></div></article>`, "is-info");
    const el = root.document.querySelector("#layer .gd"), box = el.querySelector(".gd__b"), tabs = [...el.querySelectorAll("[data-at]")], next = el.querySelector("#gNext");
    const go = (k) => { at = k; const [h, a] = all[k]; tabs.forEach((b, n) => b.setAttribute("aria-selected", n === k)); next.disabled = k === all.length - 1; box.innerHTML = `<img src="${h === "주사위" && CM.maps.now === "horror" ? "ui/hz-dice-button.webp?v=1" : ART[h] || ART["특별한 칸"]}" alt=""><ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`; };
    tabs.forEach((b) => { b.onclick = () => go(+b.dataset.at); }); next.onclick = () => go(at + 1); go(0);
  }
  CM.guide = { text, show };
})(typeof globalThis === "object" ? globalThis : this);
