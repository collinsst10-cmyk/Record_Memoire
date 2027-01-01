/** CREW MARBLE — 설정 창의 소리 줄(음악 · 효과음 · 숫자 읽기 · 아나운서 막대)과 소리 출처. 창 배치는 app.js, 모양은 css/sound.css */
(function (root) {
  const CM = root.CM, ROWS = [["bgm", "배경음악"], ["sfx", "효과음"], ["num", "숫자 읽기"], ...(CM.sound.cries ? [["cry", "진행자 외침"]] : []), ["voice", "아나운서"]], TRY = { sfx: () => CM.sound.play("coin", .5), num: () => CM.sound.count(7), cry: () => CM.sound.say("cry-double", 0, "cry"), voice: () => CM.sound.say("levelup") };
  const text = (v) => (v ? Math.round(v * 100) : "끔");
  const rows = () => ROWS.map(([k, t]) => `<label class="opt vo"><span>${t}</span><input type="range" min="0" max="100" step="5" value="${Math.round(CM.sound.get(k) * 100)}" data-vol="${k}" style="--v:${CM.sound.get(k)}"><b>${text(CM.sound.get(k))}</b></label>`).join("") + `<details class="cr"><summary>음악 · 효과음 출처</summary><p>WORLD TOUR — 모차르트 「피가로의 결혼」 서곡<br>COMPETITION — 멘델스존 교향곡 4번 「이탈리아」 4악장<br>FINAL MOMENT — 그리그 「산왕의 궁전에서」<br>연주 체코 내셔널 심포니 · 녹음 Musopen(CC0)</p>${CM.maps.now === "space" ? "<p>우주맵 음악 ORBIT · VOYAGE · COUNTDOWN 과 우주 효과음: 이 게임을 위해 코드로 새로 만든 소리</p>" : ""}<p>효과음 — Kenney · Freesound 의 녹음(CC0) · 아나운서 Kenney<br>주사위 숫자 · 진행자 외침 — AI 목소리, VoxCPM2 · Qwen3-TTS(Apache 2.0)</p></details>`;
  function bind(el) {
    el.querySelectorAll("[data-vol]").forEach((i) => {
      const k = i.dataset.vol;
      i.oninput = () => { const v = i.value / 100; CM.sound.set(k, v); i.style.setProperty("--v", v); i.nextElementSibling.textContent = text(v); };
      i.onchange = () => { if (TRY[k]) setTimeout(TRY[k], 120); }; // 손을 떼면 그 크기로 한 번 들려 줌
    });
  }
  CM.soundUI = { rows, bind };
})(globalThis);
