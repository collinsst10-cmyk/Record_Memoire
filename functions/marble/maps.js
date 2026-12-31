// 복사본 — 고치지 말 것. 원본: assets/marble/js/maps.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 맵(판의 주제). 순수 자료 + 지금 맵 바꾸기 · 화면과 서버가 같이 씀
 * use(id) 가 board.js 의 칸 목록을 그 자리에서 바꿈(배열 · 객체는 그대로, id 만) → 칸 번호로 계산하는 코드는 고칠 것이 없음. 경기 상태 s.map(없으면 world)을 다루기 전에 늘 부를 것
 * 어느 맵이든 칸 번호마다 종류 · 색 그룹이 세계 여행과 같음(마카오 자리의 특별한 칸만 종류가 다름). 새 장소의 땅값 · 통행료는 같은 번호의 세계 여행 도시 것을 씀(as)
 * 맵만의 규칙은 숫자가 economy.js(tide · auction), 진행이 engine.js. 결정과 까닭은 docs/marble/RULES.md
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const need = (n) => (node ? require("./" + n + ".js") : root.CM[n]);
  const B = need("board"), P = need("places"), E = need("economy");
  const L = (id, name, en, mark, more) => Object.assign({ id, name, en, mark }, more); // 장소 하나. short 판 위의 짧은 이름 · type 세계 여행과 종류가 다른 칸만
  const same = B.SIDES.map((s) => s.tiles.slice());
  const LIST = {
    world: { name: "세계 여행", note: "인기 여행지가 바뀌고 마카오에서 홀짝을 걸어요", hot: true, sides: B.SIDES.map((s) => ({ name: s.name, tiles: s.tiles.slice() })) },
    yongwon: { name: "용원", note: "물때마다 비싼 땅이 바뀌고 어시장에서 경매가 열려요", tide: true, sides: [
      { name: "용원 마을", tiles: ["start", L("yongwon-port", "용원항", "YONGWON PORT", "고깃배와 포구"), L("yongwon-bridge", "용원교", "YONGWON BRIDGE", "바다 위 다리"), "chance",
        L("jinhae-cc", "진해신항CC", "JINHAE NEWPORT CC", "바다가 보이는 골프장", { short: "신항CC" }), L("yuju", "유주비각", "YUJU PAVILION", "허황후의 배 이야기"), L("songjeong-park", "송정공원", "SONGJEONG PARK", "마을 곁 공원"), L("mugunghwa-park", "무궁화공원", "MUGUNGHWA PARK", "무궁화 길"),
        L("fish-market", "용원어시장", "FISH MARKET", "새벽 경매가 열리는 곳", { type: "market", short: "어시장" }), L("mangsando", "망산도", "MANGSANDO", "허황후가 닿은 바위섬")] },
      { name: "안골 · 웅동", tiles: ["resort", L("angol", "안골마을", "ANGOL VILLAGE", "굴 양식장 앞 마을"), L("gulgang", "안골포 굴강", "ANGOLPO GULGANG", "옛 수군의 선착장", { short: "굴강" }), "chance",
        L("kimdaljin", "김달진문학관", "KIM DALJIN MUSEUM", "시인의 생가와 문학관", { short: "문학관" }), L("dudong", "두동", "DUDONG", "산 아래 새 동네"), L("sosa", "소사마을", "SOSA VILLAGE", "옛 가게가 남은 마을"), L("hwangpo", "황포돛대 노래비", "HWANGPO SONG", "바닷가 노래비", { short: "황포돛대" }), "chance",
        L("ungdong", "웅동수원지", "UNGDONG RESERVOIR", "벚꽃이 비치는 저수지")] },
      { name: "웅천 · 삼포", tiles: ["olympics", L("ungcheon", "웅천읍성", "UNGCHEON FORTRESS", "돌로 쌓은 옛 성"), L("cespedes", "세스페데스공원", "CESPEDES PARK", "스페인 신부의 기념비", { short: "세스페데스" }), L("jepo", "제포성지", "JEPO FORTRESS", "바다를 지키던 성터"), "chance", L("suchi", "수치해안", "SUCHI COAST", "노을 지는 바닷가"),
        L("hwindolme", "흰돌메공원", "HWINDOLME PARK", "언덕 위 바다 전망"), L("sampo", "삼포마을", "SAMPO VILLAGE", "노래가 된 포구"), L("marine-park", "진해해양공원", "JINHAE MARINE PARK", "돛 모양 솔라타워", { short: "해양공원" }), "chance"] },
      { name: "가덕 · 신항", tiles: ["airport", L("daehang", "대항항", "DAEHANG PORT", "가덕도 끝 포구"), L("gadeok-bridge", "가덕대교", "GADEOK BRIDGE", "섬으로 가는 다리"), "chance", L("geoga", "거가대교", "GEOGA BRIDGE", "바다를 건너는 큰 다리"), L("customs", "세관", "CUSTOMS", "세금과 환급"),
        L("yeondaebong", "연대봉", "YEONDAEBONG", "가덕도에서 가장 높은 봉우리"), L("jinhae-newport", "진해신항", "JINHAE NEWPORT", "새로 짓는 항만"), L("west-terminal", "서컨테이너부두", "WEST TERMINAL", "줄지어 선 컨테이너", { short: "서컨부두" }), L("busan-newport", "부산항 신항", "BUSAN NEWPORT", "거대한 크레인과 배", { short: "신항" })] },
    ] },
  };
  // 새 장소를 places.js 에 등록: 종류 · 색은 같은 번호의 세계 여행 칸을 따름
  Object.values(LIST).forEach((m) => m.sides.forEach((s, a) => { s.tiles = s.tiles.map((t, k) => {
    if (typeof t === "string") return t; const as = same[a][k], w = P.PLACES[as], { id, ...o } = t; P.PLACES[id] = Object.assign({ type: w.type }, w.group ? { group: w.group } : {}, o, { as }); return id;
  }); }));
  const heard = []; let now = "world";
  const pick = (id) => (Object.prototype.hasOwnProperty.call(LIST, id) ? id : "world");
  function use(id) {
    id = pick(id); if (id === now) return false; now = id;
    LIST[id].sides.forEach((s, a) => { B.SIDES[a].name = s.name; B.SIDES[a].tiles.splice(0, 10, ...s.tiles); s.tiles.forEach((t, k) => { B.TILES[a * 10 + k].id = t; }); });
    Object.keys(B.at).forEach((k) => delete B.at[k]); same.flat().concat(LIST[id].sides.flatMap((s) => s.tiles)).forEach((t, i) => { if (!(t in B.at)) B.at[t] = i % 40; }); // 세계 여행 이름으로도 같은 번호를 찾음(찬스카드의 국세청 · 공항)
    heard.forEach((f) => f(id)); return true;
  }
  const on = (f) => { heard.push(f); f(now); }; // 칸 자료를 따로 베껴 둔 파일(engine · scene)이 같이 바꿈
  // 숫자를 찾을 이름(땅값 · 통행료 · 작은 그림 순서)
  const key = (id) => { const p = P.PLACES[id]; return (p && p.as) || id; };
  // 물때: 라운드 r 에 { high 밀물인지, left 다음 물때까지 라운드, groups 통행료가 오르는 색 }. 라운드로만 정해지므로 저장하지 않음
  function tide(id, r) { const D = E.tide, m = LIST[pick(id)]; if (!m.tide || !D) return null; const n = Math.floor((r - 1) / D.every), high = n % 2 === 0; return { high, left: D.every - ((r - 1) % D.every), groups: high ? D.sea : D.land }; }
  // 카드 글처럼 세계 여행 이름이 적힌 글을 지금 맵의 이름으로
  const say = (t) => (now === "world" ? t : String(t).replace(/국세청/g, P.PLACES[B.TILES[same.flat().indexOf("tax")].id].name));
  const X = { LIST, ids: Object.keys(LIST), use, on, pick, key, tide, say, get now() { return now; }, info: (id) => LIST[pick(id)] };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).maps = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
