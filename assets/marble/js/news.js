/**
 * CREW MARBLE — 업데이트 소식. 배포한 뒤 게임에 처음 들어오면 못 본 소식만 한 번 뜨고, 첫 화면의 「업데이트 소식」에서 지난 것까지 다시 봄
 * 새 소식 넣기: LIST 맨 위에 한 줄 — [사이트 버전(config.js 의 version), 날짜, [소식 한두 줄]]
 *   · 하는 사람이 느끼는 변화만, 게임에서 쓰는 말로 짧게(한 줄 34자까지). 파일 이름 · 원인 · 확인 과정은 쓰지 않음. 느낄 수 없는 수정이면 안 넣어도 됨
 *   · 버전이 다른 작업과 겹쳐 바뀌면 여기 버전도 같이 바꿈. 시험 node scripts/test-marble-news.js
 */
(function (root) {
  const LIST = [
    ["8.6.2", "2026-12-29", ["승리 직전이 되면 모은 도시와 트로피가 떠요"]],
    ["8.6.1", "2026-12-29", ["핫플레이스 · 올림픽 도시의 테두리와 벽이 새로워요", "공항이 가덕도 신공항으로, 모서리 그림도 새로워요"]],
    ["8.6.0", "2026-12-29", ["초대 링크를 보내면 누구나 함께 할 수 있어요", "받은 사람은 별명만 적으면 바로 들어와요"]],
    ["8.5.10", "2026-12-29", ["아나운서 목소리가 편안해졌어요", "잭팟 · 독점 같은 큰 순간도 외쳐요"]],
    ["8.5.9", "2026-12-29", ["황금카드는 톡톡 쳐서 깨고 열어요"]],
    ["8.5.7", "2026-12-29", ["말이 움직이고 땅을 살 때 덜 버벅거려요", "2와 12를 노릴 때 더블이 덜 나와요"]],
    ["8.5.6", "2026-12-28", ["주사위 · 도착 · 통행료를 볼 시간이 넉넉해졌어요", "상대 차례도 천천히 따라볼 수 있어요"]],
    ["8.5.4", "2026-12-28", ["통행료 배수가 걸린 칸은 테두리가 빛나요", "몇 배인지 건물 위 배지에서 바로 보여요"]],
    ["8.5.3", "2026-12-28", ["진주와 사파이어로 만든 새 주사위가 나왔어요", "게임판 바닥 40칸을 깔끔하게 새로 깔았어요"]],
    ["8.5.2", "2026-12-28", ["숫자와 「더블!」을 게임 아나운서가 외쳐요"]],
    ["8.5.1", "2026-12-28", ["30분 경기가 생기고, 컴퓨터와 바로 할 수 있어요", "지나간 일은 메뉴의 「지난 일」에서 다시 봐요"]],
    ["8.5.0", "2026-12-28", ["새 직업 넷! 협상가 · 변호사 · 승부사 · 점술가", "올림픽 · 관광지 장면과 주사위 숫자가 새로워요"]],
    ["8.4.0", "2026-12-28", ["황동과 에나멜로 새 단장하고 소리도 새로 했어요", "1등이 2배 앞서면 추격전! 현상금이 붙어요"]],
    ["8.3.6", "2026-12-28", ["후반전에는 마카오에서 올인할 수 있어요", "첫 화면에 「게임 방법」이 생겼어요"]],
    ["8.3.5", "2026-12-28", ["내 랜드마크에 도착하면 통행료가 2배!", "결과 화면에서 이 판의 명장면을 보여 줘요"]],
    ["8.3.4", "2026-12-28", ["캐릭터 옷이 자기 색이라 누구 말인지 바로 보여요"]],
    ["8.3.1", "2026-12-28", ["상대 말을 따라잡으면 25% 확률로 현금 15%를 가져와요", "마카오 판돈은 1,000만까지, 올인은 없어요"]],
    ["8.0.25", "2026-12-28", ["마카오는 배수가 클수록 맞히기 어려워요"]],
    ["8.0.23", "2026-12-28", ["3 · 4명 경기는 돈을 더 넉넉하게 시작해요"]],
    ["8.0.22", "2026-12-28", ["누군가 세 바퀴를 돌면 후반전! 황금카드가 쏟아져요"]],
    ["8.0.18", "2026-12-28", ["현황판을 누르면 가진 땅이 한눈에 보여요"]],
    ["8.0.17", "2026-12-28", ["건물 짓는 장면이 빨라졌어요"]],
    ["8.0.15", "2026-12-28", ["상대가 만든 방이 첫 화면에 떠요. 누르면 바로 입장"]],
    ["8.0.14", "2026-12-28", ["둘이서 할 때 음성대화를 할 수 있어요"]],
    ["8.0.11", "2026-12-27", ["주사위 합을 크게 보여 주고 읽어 줘요"]],
    ["8.0.9", "2026-12-27", ["마카오에서 판돈을 고르고 둘째 주사위를 들춰 봐요"]],
    ["8.0.8", "2026-12-27", ["내 말과 내 땅에 「나」 표시가 붙어요"]],
    ["8.0.6", "2026-12-27", ["랜드마크는 그랜드 호텔 다음에 지을 수 있어요", "START에 딱 도착하면 내 도시 하나를 키울 수 있어요"]],
  ];
  if (typeof module === "object" && module.exports) { module.exports = LIST; return; }
  const CM = root.CM, KEY = "cm.news", MAX = 5, esc = CM.cards.esc, num = (v) => v.split(".").reduce((t, n) => t * 1000 + +n, 0);
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return LIST[0][0]; } }, keep = () => { try { localStorage.setItem(KEY, LIST[0][0]); } catch (e) {} };
  const known = () => { try { return Object.keys(localStorage).some((k) => k.startsWith("cm.")); } catch (e) { return false; } }; // 전에 해 본 기기인지
  // 못 본 소식. 이 기능이 처음 생긴 기기는 가장 최근 날짜의 것, 게임이 처음인 기기는 없음
  function fresh() {
    const s = read(); if (s) return LIST.filter((x) => num(x[0]) > num(s));
    if (!known()) { keep(); return []; } return LIST.filter((x) => x[1] === LIST[0][1]);
  }
  const day = (d) => { const [, m, n] = d.split("-"); return `${+m}월 ${+n}일`; };
  // 창 재질은 설정 창(.set)과 같고, data-gfx-on 은 feel.js 가 「그래픽」 줄을 끼우지 않게
  function html(a, all) {
    const by = new Map(); let n = 0; a.forEach(([, d, t]) => t.forEach((x) => { if (!all && n++ >= MAX) return; if (!by.has(d)) by.set(d, []); by.get(d).push(x); }));
    return `<article class="set nw" data-gfx-on><h2>${all ? "업데이트 소식" : "새로워졌어요"}</h2><div class="nw__l" tabindex="0">${[...by].map(([d, t]) => `<section><h3>${day(d)}</h3><ul>${t.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>`).join("")}</div><div class="two">${all ? "" : `<button class="bt" id="nAll">지난 소식</button>`}<button class="bt bt--go" data-x>${all ? "닫기" : "확인"}</button></div></article>`;
  }
  // open(html, 이름표) = app.js 의 창 열기. 창을 건드린 뒤에야 본 것으로 적음(새 버전을 받느라 저절로 새로 고쳐지면 다시 뜨게)
  function show(open, all) {
    const a = all ? LIST : fresh(); if (!a.length) return; open(html(a, all), "is-info");
    const layer = root.document.getElementById("layer"), el = layer.querySelector(".nw"); layer.addEventListener("click", keep, { once: true, capture: true });
    const b = el.querySelector("#nAll"); if (b) b.onclick = () => show(open, true);
  }
  CM.news = { LIST, show };
})(typeof globalThis === "object" ? globalThis : this);
