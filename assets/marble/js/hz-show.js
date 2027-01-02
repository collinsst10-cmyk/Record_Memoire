/** CREW MARBLE — 공포맵의 옷 갈아입히기: 공포맵을 고르면 함께 쓰는 화면의 색을 바꾼 css/horror-skin.css(scripts/marble/horrorskin.py 가 만듦)를 맨 뒤에 붙이고, 다른 맵이면 끔 */
(function (root) {
  const CM = root.CM, D = document; let css = null;
  CM.maps.on((k) => {
    if (k === "horror" && !css) { css = D.createElement("link"); css.rel = "stylesheet"; css.href = "css/horror-skin.css?v=20270103-v9130"; D.body.append(css); }
    if (css) css.disabled = k !== "horror";
  });
})(globalThis);
