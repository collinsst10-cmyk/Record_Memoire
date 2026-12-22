/**
 * 조안이네 농장 — 규칙 (사용자 요청 2026-12-22 「조안이와 힐링하는 게임 · 농장 키우기」)
 * ---------------------------------------------------------
 * 준호 · 조안이 농장 하나를 함께 가꿈. 힐링이 목적이라 지는 일이 없음:
 *   작물은 시들지 않고 · 동물은 배고파하지 않고 · 부탁에 마감이 없고 · 둘을 비교하는 순위도 없음. 다시 넣지 말 것
 * 둘이 하면 더 좋은 점: 작물마다 두 사람이 한 번씩 물을 줄 수 있어 둘 다 주면 절반 시간에 자라고 하나 더 수확함
 * 자라는 재미(사용자 「레벨이 오를수록 할 수 있는 것도 많아지면」 · 「퀘스트」 · 「만들어 나가고」):
 *   하트를 모으면 농장 레벨 → 새 작물 · 동물 · 건물 · 만들기 · 장식이 열림(아래 표의 lv)
 *   할 일 셋 — 길잡이(MAIN 차례로 하나씩) · 오늘의 부탁(날마다 셋, 못 해도 그만) · 이웃 이야기(STORY 네 번씩 이어지고 끝나면 장식 선물)
 * 상태는 JSON 하나, 수는 apply(상태, 누구 0|1, 수, 지금 ms) → 새 상태(원본은 안 바꿈). 안 되는 수는 Error
 * 화면 · 저장과 무관한 순수 함수 — 시험 node scripts/test-farm.js
 */
(function (root) {
  const MIN = 60000, HOUR = 60 * MIN;

  // 작물(사용자 「종류도 다양하고 다 귀엽게 · 특징과 효과」): 모두 얼굴이 있는 친구 — 자는 동안 자라고 다 자라면 눈을 뜸
  //   min 자라는 분 · seed 씨앗 값 · sell 한 개 값 · xp 하트 · lv 열리는 레벨 · nick 별명 · trait 특기 글 · say 누르면 하는 말
  //   특기: sip 물 한 번에 줄어드는 비율(보통 .25) · more 하나 더 · big 왕이 될 확률(세 배) · near 옆 밭도 빨리 · again 다시 열리는 횟수
  //         luck 몇 개일지 뽑기 · pair 둘이 물 주면 더 · dark 밤에 / cold 겨울에 심으면 빨리 · heart 하트 더 · pop 코인 팡 · spread 옆 빈 밭에 아기 · wish 선물
  const CROPS = {
    carrot:     { name: "당근",     min: 2,   seed: 2,  sell: 3,  xp: 1, lv: 1, sip: .35, nick: "달리기 선수 당글이", trait: "물을 주면 남들보다 더 빨리 자라요", say: ["준비, 땅!", "흙 이불 최고!"] },
    wheat:      { name: "밀",       min: 4,   seed: 2,  sell: 3,  xp: 1, lv: 1, more: 1,  nick: "바람 춤꾼 밀리", trait: "인심이 좋아 늘 하나 더 줘요", say: ["살랑살랑~", "바람이 간지러워"] },
    radish:     { name: "무",       min: 8,   seed: 4,  sell: 5,  xp: 1, lv: 2, big: .2,  nick: "힘자랑 무무", trait: "가끔 왕무가 되어 세 배로 나와요", say: ["영차! 힘세지?", "나 좀 뽑아 봐"] },
    tulip:      { name: "튤립",     min: 10,  seed: 4,  sell: 5,  xp: 1, lv: 2, near: .1, nick: "다정한 튤튤이", trait: "옆 밭 친구들도 조금 빨리 자라요", say: ["옆에 있어 줄게", "오늘도 예쁘다"] },
    strawberry: { name: "딸기",     min: 30,  seed: 7,  sell: 8,  xp: 2, lv: 3, again: 1, nick: "부끄럼쟁이 딸꾸", trait: "거두고 나면 한 번 더 열려요", say: ["보, 보지 마…", "나 빨개졌어?"] },
    potato:     { name: "감자",     min: 25,  seed: 6,  sell: 6,  xp: 2, lv: 3, luck: 5,  nick: "잠꾸러기 감자몽", trait: "한 개일까 다섯 개일까, 캐 봐야 알아요", say: ["5분만 더…", "음냐음냐"] },
    tomato:     { name: "토마토",   min: 60,  seed: 12, sell: 10, xp: 2, lv: 4, again: 2, nick: "방긋 토토", trait: "두 번이나 더 열려요", say: ["햇볕 좋다!", "또 만나!"] },
    pea:        { name: "완두콩",   min: 45,  seed: 7,  sell: 7,  xp: 2, lv: 4, pair: 2,  nick: "콩콩콩 세쌍둥이", trait: "둘이 함께 물 주면 두 개 더 줘요", say: ["콩!", "콩!", "콩콩!"] },
    corn:       { name: "옥수수",   min: 120, seed: 11, sell: 16, xp: 3, lv: 5, pop: .3,  nick: "두근두근 콘이", trait: "가끔 팝콘이 팡! 터져 코인이 나와요", say: ["나 터질 것 같아!", "톡, 톡, 톡"] },
    eggplant:   { name: "가지",     min: 150, seed: 12, sell: 18, xp: 3, lv: 5, dark: .3, nick: "밤 산책가 가지가지", trait: "밤에 심으면 훨씬 빨리 자라요", say: ["밤공기가 좋아", "별 보러 갈래?"] },
    blueberry:  { name: "블루베리", min: 100, seed: 22, sell: 13, xp: 2, lv: 6, again: 3, nick: "올망졸망 블루베베", trait: "세 번이나 더 열려요", say: ["우리 꼭 붙어 있자", "데굴데굴"] },
    cabbage:    { name: "양배추",   min: 200, seed: 12, sell: 22, xp: 3, lv: 6, cold: .3, nick: "겹겹이 포근이", trait: "겨울에 심으면 훨씬 빨리 자라요", say: ["이불 밖은 추워", "한 겹만 더"] },
    lavender:   { name: "라벤더",   min: 240, seed: 14, sell: 22, xp: 4, lv: 7, heart: 3, nick: "토닥토닥 라벤", trait: "거두면 마음이 편안해져 하트를 더 줘요", say: ["숨을 크게 쉬어 봐", "오늘도 수고했어"] },
    watermelon: { name: "수박",     min: 300, seed: 18, sell: 26, xp: 4, lv: 8, big: .25, nick: "통통 수박이", trait: "가끔 왕수박이 되어 세 배로 나와요", say: ["통통, 잘 익었나?", "배가 불러"] },
    mushroom:   { name: "버섯",     min: 180, seed: 16, sell: 20, xp: 3, lv: 8, spread: 1, nick: "반딧불 버섯송이", trait: "거두면 옆 빈 밭에 아기 버섯이 톡 솟아요", say: ["밤에 보면 더 예뻐", "톡!"] },
    sunflower:  { name: "해바라기", min: 360, seed: 18, sell: 28, xp: 5, lv: 9, near: .2, nick: "해맑은 해바", trait: "옆 밭을 환하게 비춰 훨씬 빨리 자라게 해요", say: ["너희가 내 햇님이야", "활짝!"] },
    pumpkin:    { name: "호박",     min: 480, seed: 22, sell: 36, xp: 6, lv: 10, big: .3, nick: "느긋한 호박 대장", trait: "왕호박이 될 확률이 가장 높아요", say: ["천천히 해도 돼", "허허허"] },
    star:       { name: "별꽃",     min: 420, seed: 26, sell: 40, xp: 6, lv: 11, wish: 1, nick: "소원 별이", trait: "거두면 소원을 들어줘 선물을 하나 더 놓고 가요", say: ["소원 하나 말해 봐", "반짝!"] },
    heartberry: { name: "하트베리", min: 540, seed: 30, sell: 48, xp: 7, lv: 12, pair: 2, heart: 5, nick: "꼭 붙은 하트하트", trait: "둘이 함께 물 주면 두 개 더, 하트도 듬뿍 줘요", say: ["둘이라서 좋아", "우리 닮았지?"] },
  };
  // 작물과 친해지기: 이만큼 거두면 별이 하나씩(하트 STAR_HEART)
  const STARS = [10, 40, 120], STAR_HEART = [5, 15, 30];
  // 밭 칸 자리 [줄, 칸]: 넓힐 때마다 네모 모양이 유지되는 순서
  const CELLS = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) CELLS.push([r, c]);
  for (let c = 3; c < 6; c++) for (let r = 0; r < 3; r++) CELLS.push([r, c]);
  for (let c = 0; c < 6; c++) CELLS.push([3, c]);
  const beside = (i, n) => CELLS.slice(0, n).map((_, j) => j).filter((j) => Math.abs(CELLS[i][0] - CELLS[j][0]) + Math.abs(CELLS[i][1] - CELLS[j][1]) === 1);
  // 동물: 한 번에 하나씩, min 분마다 선물(item)을 줌. 안 가져가도 그대로 기다림
  const ANIMALS = {
    cat:   { name: "고양이", max: 1 },
    hen:   { name: "닭",     max: 4, cost: 40,  lv: 1, item: "egg",    min: 60 },
    puppy: { name: "강아지", max: 1, cost: 120, lv: 4, item: "clover", min: 240 },
    sheep: { name: "양",     max: 3, cost: 260, lv: 5, item: "wool",   min: 180 },
    bee:   { name: "벌통",   max: 2, cost: 600, lv: 7, item: "honey",  min: 180 },
    cow:   { name: "젖소",   max: 2, cost: 1100, lv: 8, item: "milk",   min: 240 },
  };
  const GOODS = {
    egg: { name: "달걀", sell: 7 }, wool: { name: "양털", sell: 24 }, milk: { name: "우유", sell: 34 }, honey: { name: "꿀", sell: 28 }, clover: { name: "네잎클로버", sell: 15 },
  };
  // 공방: 레벨이 되면 코인 + 재료로 지음. 칸(SLOTS)마다 하나씩 차례로 만들어짐
  const SHOPS = {
    kitchen: { name: "부엌",   lv: 2, cost: 60,  need: { wheat: 4 } },
    florist: { name: "꽃집",   lv: 4, cost: 180, need: { tulip: 5 } },
    knithut: { name: "뜨개방", lv: 6, cost: 600, need: { wool: 2 } },
  };
  const RECIPES = {
    bread:      { name: "갓 구운 빵",     at: "kitchen", lv: 2,  min: 5,   need: { wheat: 3 }, sell: 14, xp: 1 },
    jam:        { name: "딸기잼",         at: "kitchen", lv: 3,  min: 15,  need: { strawberry: 3 }, sell: 36, xp: 2 },
    carrotcake: { name: "당근 케이크",     at: "kitchen", lv: 4,  min: 30,  need: { carrot: 3, wheat: 2, egg: 1 }, sell: 38, xp: 3 },
    pizza:      { name: "토마토 피자",     at: "kitchen", lv: 5,  min: 40,  need: { tomato: 3, wheat: 2 }, sell: 56, xp: 3 },
    cornsoup:   { name: "옥수수 수프",     at: "kitchen", lv: 8,  min: 60,  need: { corn: 2, milk: 1 }, sell: 95, xp: 5 },
    muffin:     { name: "블루베리 머핀",   at: "kitchen", lv: 6,  min: 45,  need: { blueberry: 3, wheat: 2 }, sell: 72, xp: 4 },
    stew:       { name: "버섯 감자 스튜",  at: "kitchen", lv: 8,  min: 60,  need: { mushroom: 2, potato: 2 }, sell: 84, xp: 5 },
    punch:      { name: "수박 화채",       at: "kitchen", lv: 9,  min: 30,  need: { watermelon: 2, strawberry: 2 }, sell: 105, xp: 5 },
    pie:        { name: "호박 파이",       at: "kitchen", lv: 10, min: 120, need: { pumpkin: 2, wheat: 2, egg: 1 }, sell: 125, xp: 7 },
    bouquet:    { name: "튤립 꽃다발",     at: "florist", lv: 4,  min: 10,  need: { tulip: 3 }, sell: 24, xp: 2 },
    candle:     { name: "라벤더 양초",     at: "florist", lv: 7,  min: 60,  need: { lavender: 3, honey: 1 }, sell: 130, xp: 5 },
    wreath:     { name: "해바라기 리스",   at: "florist", lv: 9,  min: 90,  need: { sunflower: 3 }, sell: 120, xp: 6 },
    starcandy:  { name: "별사탕",          at: "kitchen", lv: 11, min: 90,  need: { star: 2, honey: 1 }, sell: 165, xp: 8 },
    scarf:      { name: "포근한 목도리",   at: "knithut", lv: 6,  min: 60,  need: { wool: 2 }, sell: 72, xp: 4 },
    beanie:     { name: "방울 털모자",     at: "knithut", lv: 6,  min: 90,  need: { wool: 3 }, sell: 108, xp: 5 },
    blanket:    { name: "라벤더빛 담요",   at: "knithut", lv: 11, min: 180, need: { wool: 4, lavender: 2 }, sell: 210, xp: 9 },
  };
  // 낚시: 놓치는 일 없음 · 하루 사람마다 FISH_DAY 번. night 는 저녁 7시 ~ 새벽 6시에만
  const FISH = {
    fish_bung: { name: "붕어", sell: 5, w: 40 }, fish_song: { name: "산천어", sell: 9, w: 24 }, fish_cat: { name: "메기", sell: 12, w: 14 },
    boot: { name: "낡은 장화", sell: 1, w: 8 }, fish_koi: { name: "비단잉어", sell: 24, w: 7 }, fish_moon: { name: "달빛 물고기", sell: 30, w: 14, night: true },
  };
  const FISH_LV = 3, FISH_DAY = 10;
  // 장식: gift 는 이웃 이야기를 끝내면 받는 것(살 수 없음), months 는 그 달에만 살 수 있음
  const DECO = {
    stone:      { name: "디딤돌",     cost: 4,   lv: 1 },
    fence:      { name: "울타리",     cost: 5,   lv: 1 },
    flowers:    { name: "꽃밭",       cost: 12,  lv: 1 },
    bush:       { name: "수국",       cost: 18,  lv: 1 },
    tree:       { name: "나무",       cost: 30,  lv: 1 },
    snowman:    { name: "눈사람",     cost: 30,  lv: 1, months: [12, 1, 2] },
    xmas:       { name: "크리스마스 트리", cost: 60, lv: 1, months: [12] },
    bench:      { name: "벤치",       cost: 40,  lv: 2 },
    lamp:       { name: "가로등",     cost: 45,  lv: 3 },
    scarecrow:  { name: "허수아비",   cost: 50,  lv: 3 },
    cherry:     { name: "벚나무",     cost: 60,  lv: 4 },
    picnic:     { name: "피크닉 매트", cost: 70, lv: 5 },
    swing:      { name: "그네",       cost: 250, lv: 6 },
    tent:       { name: "텐트",       cost: 500, lv: 8 },
    windmill:   { name: "풍차",       cost: 1200, lv: 9 },
    fountain:   { name: "분수",       cost: 2400, lv: 11 },
    gazebo:     { name: "정자",       cost: 3600, lv: 12 },
    teatable:   { name: "할머니의 찻상",   gift: true },
    campfire:   { name: "곰 아저씨의 모닥불", gift: true },
    breadcart:  { name: "다람쥐네 빵 수레", gift: true },
    yarnbasket: { name: "양 선생님의 실 바구니", gift: true },
    balloon:    { name: "여우네 열기구",   gift: true },
  };
  const NEIGHBORS = [
    { id: "rabbit",   name: "토끼 할머니",     lines: ["손주들이 놀러 온단다.", "오늘은 따뜻한 걸 해 먹으려고."] },
    { id: "bear",     name: "곰 아저씨",       lines: ["자고 일어났더니 배가 고프네요.", "천천히 주셔도 괜찮아요."] },
    { id: "squirrel", name: "다람쥐 제빵사",   lines: ["새 메뉴를 굽는 중이에요!", "가게에 좋은 냄새가 가득해요."] },
    { id: "lamb",     name: "뜨개방 양 선생님", lines: ["한 코 한 코 뜨다가 들렀어요.", "창가를 예쁘게 꾸미고 싶어요."] },
    { id: "fox",      name: "여우 우체부",     lines: ["배달 가는 길에 들렀어요.", "산 너머 친구에게 전해 줄게요."] },
  ];
  // 이웃 이야기: 이웃마다 네 번 이어짐. 마지막 단계에 장식 선물
  const STORY = [
    [ { lv: 1, need: { carrot: 4 }, coins: 20, hearts: 5, say: "허리가 아파 장을 못 봤단다. 당근 네 개만 나눠 줄 수 있겠니?", bye: "고맙구나. 덕분에 오늘은 따뜻한 수프를 먹겠어." },
      { lv: 2, need: { tulip: 3 }, coins: 30, hearts: 6, say: "수프가 참 맛있었단다. 창가에 튤립을 꽂아 두면 봄이 온 것 같을 텐데.", bye: "아이고 고와라. 볼 때마다 너희 생각이 나겠구나." },
      { lv: 3, need: { jam: 2 }, coins: 70, hearts: 8, say: "주말에 손주들이 온다는구나! 딸기잼이 있으면 아이들이 참 좋아할 텐데.", bye: "손주들이 숟가락을 놓지 않더구나. 호호." },
      { lv: 4, need: { carrotcake: 1 }, coins: 60, hearts: 12, gift: "teatable", say: "당근 케이크를 부탁해도 될까? 우리 할아버지가 제일 좋아하던 거란다.", bye: "이 찻상은 할아버지와 마주 앉던 자리란다. 이제 너희 둘이 앉아 주렴." } ],
    [ { lv: 2, need: { wheat: 6 }, coins: 25, hearts: 5, say: "겨울잠 베개가 납작해졌어요. 밀짚을 조금 넣으면 폭신할 것 같은데…", bye: "음… 벌써 졸린데요. 고마워요." },
      { lv: 3, need: { bread: 3 }, coins: 50, hearts: 7, say: "자다 깼는데 빵 냄새가 났어요. 꿈이 아니었으면 좋겠어요.", bye: "꿈보다 맛있어요!" },
      { lv: 6, need: { scarf: 1 }, coins: 90, hearts: 9, say: "밤 산책을 좋아하는데 목이 시려요. 저한테 맞는 목도리가 있을까요?", bye: "딱 맞아요. 오늘은 별을 오래 볼 수 있겠어요." },
      { lv: 7, need: { honey: 2 }, coins: 80, hearts: 14, gift: "campfire", say: "별을 보며 먹을 꿀이 있다면 더 바랄 게 없겠어요.", bye: "제가 만든 모닥불 자리예요. 추운 날 둘이 나란히 앉아 보세요." } ],
    [ { lv: 2, need: { egg: 2, wheat: 3 }, coins: 35, hearts: 5, say: "새벽 반죽을 엎질렀어요! 달걀이랑 밀 좀 빌려 주실래요?", bye: "살았다! 오늘 가게 문 열 수 있어요." },
      { lv: 4, need: { tomato: 5 }, coins: 75, hearts: 7, say: "토마토로 새 메뉴를 연구 중이에요. 빨갛게 잘 익은 걸로 부탁해요.", bye: "이 색깔이에요, 이 색깔!" },
      { lv: 8, need: { cornsoup: 2 }, coins: 220, hearts: 11, say: "가게 옆에 수프 가게가 생긴다는데… 진짜 맛있는 수프가 뭔지 알고 싶어요.", bye: "제가 졌어요. 이건 못 이겨요." },
      { lv: 10, need: { pie: 2 }, coins: 280, hearts: 18, gift: "breadcart", say: "마을 잔치에 낼 호박 파이, 같이 구워 주실 거죠?", bye: "우리 셋이 만든 거라고 자랑했어요. 이 수레는 이제 두 분 거예요!" } ],
    [ { lv: 5, need: { wool: 2 }, coins: 60, hearts: 6, say: "이 농장 양털은 결이 참 곱다면서요? 조금만 만져 봐도 될까요?", bye: "세상에, 구름 같아요." },
      { lv: 6, need: { beanie: 1 }, coins: 130, hearts: 9, say: "뜨개 교실 견본으로 쓸 털모자가 필요해요. 방울은 꼭 달아 주세요.", bye: "학생들이 다들 이것부터 뜨겠대요." },
      { lv: 7, need: { lavender: 6 }, coins: 160, hearts: 10, say: "실을 라벤더로 물들여 보고 싶어요. 향기도 남을까요?", bye: "은은하게 남았어요. 맡아 보실래요?" },
      { lv: 11, need: { blanket: 1 }, coins: 260, hearts: 20, gift: "yarnbasket", say: "제 첫 제자가 시집을 간대요. 둘이 덮을 담요를 선물하고 싶어요.", bye: "제가 처음 쓰던 실 바구니예요. 두 분이 오래오래 이어 떠 주세요." } ],
    [ { lv: 3, need: { fish_bung: 2 }, coins: 30, hearts: 5, say: "배달하다 점심을 놓쳤어요. 저 연못에 붕어가 산다던데요?", bye: "든든하다! 오후 배달도 문제없어요." },
      { lv: 4, need: { bouquet: 1 }, coins: 60, hearts: 8, say: "산 너머에 늘 편지를 기다리는 친구가 있어요. 꽃다발도 같이 전하고 싶어요.", bye: "문을 열더니 한참을 웃더라고요." },
      { lv: 7, need: { candle: 1 }, coins: 170, hearts: 10, say: "친구네 집은 밤이 일찍 와요. 창가에 켜 둘 양초가 있으면 좋겠어요.", bye: "멀리서도 불빛이 보였어요. 길을 잃지 않겠어요." },
      { lv: 9, need: { wreath: 1 }, coins: 190, hearts: 16, gift: "balloon", say: "이번엔 편지 말고 제 마음을 전하려고요. 문에 걸 리스, 만들어 주실래요?", bye: "같이 여행 가기로 했어요! 우리가 타던 열기구, 농장에 놓아 주세요." } ],
  ];
  // 길잡이: 차례로 하나씩. k 는 지금까지 한 횟수(stat) 또는 plots · shop: · animal: · level · book
  const MAIN = [
    { t: "첫 씨앗", d: "아래 「씨앗」에서 당근을 골라 밭 세 칸에 심어 보세요", k: "plant", n: 3, coins: 10, hearts: 2 },
    { t: "쑥쑥 자라라", d: "물방울이 뜬 밭을 눌러 물을 세 번 주세요", k: "water", n: 3, coins: 10, hearts: 2 },
    { t: "첫 수확", d: "다 자란 작물을 세 번 거둬 보세요", k: "harvest", n: 3, coins: 15, hearts: 3 },
    { t: "반가워", d: "고양이와 닭을 쓰다듬어 주세요", k: "pet", n: 2, coins: 10, hearts: 3 },
    { t: "첫 주문", d: "게시판의 주문을 하나 들어주세요", k: "order", n: 1, coins: 20, hearts: 4 },
    { t: "우리 부엌", d: "집 옆 빈터에 부엌을 지어 보세요", k: "shop:kitchen", n: 1, coins: 20, hearts: 5 },
    { t: "빵 굽는 냄새", d: "부엌에서 빵을 하나 구워 보세요", k: "make:bread", n: 1, coins: 20, hearts: 4 },
    { t: "조금 더 넓게", d: "밭을 아홉 칸으로 넓혀 보세요", k: "plots", n: 9, coins: 25, hearts: 5 },
    { t: "연못가에서", d: "연못에서 낚시를 한 번 해 보세요", k: "fish", n: 1, coins: 20, hearts: 5 },
    { t: "달콤한 병", d: "딸기잼을 두 병 만들어 보세요", k: "make:jam", n: 2, coins: 40, hearts: 6 },
    { t: "우리 취향대로", d: "「꾸미기」에서 장식을 세 개 놓아 보세요", k: "place", n: 3, coins: 40, hearts: 6 },
    { t: "새 식구", d: "강아지를 데려와 주세요", k: "animal:puppy", n: 1, coins: 40, hearts: 8 },
    { t: "꽃집을 열자", d: "꽃집을 지어 보세요", k: "shop:florist", n: 1, coins: 50, hearts: 8 },
    { t: "같이 하면 두 배", d: "둘이 함께 물 준 작물을 다섯 번 거둬 보세요", k: "both", n: 5, coins: 60, hearts: 10 },
    { t: "구름 같은 친구", d: "양을 데려와 주세요", k: "animal:sheep", n: 1, coins: 60, hearts: 8 },
    { t: "뜨개방의 불빛", d: "뜨개방을 지어 보세요", k: "shop:knithut", n: 1, coins: 80, hearts: 10 },
    { t: "한 코 한 코", d: "목도리를 떠 보세요", k: "make:scarf", n: 1, coins: 80, hearts: 10 },
    { t: "붕붕붕", d: "벌통을 놓아 보세요", k: "animal:bee", n: 1, coins: 80, hearts: 10 },
    { t: "수집가", d: "도감을 서른 가지 채워 보세요", k: "book", n: 30, coins: 120, hearts: 15 },
    { t: "아침 우유", d: "젖소를 데려와 주세요", k: "animal:cow", n: 1, coins: 100, hearts: 12 },
    { t: "믿음직한 농장", d: "주문을 서른 번 들어주세요", k: "order", n: 30, coins: 200, hearts: 20 },
    { t: "가을의 맛", d: "호박 파이를 구워 보세요", k: "make:pie", n: 1, coins: 150, hearts: 15 },
    { t: "끝없는 밭", d: "밭을 스물네 칸으로 넓혀 보세요", k: "plots", n: 24, coins: 300, hearts: 25 },
    { t: "우리가 만든 풍경", d: "농장을 12레벨까지 키워 보세요", k: "level", n: 12, coins: 500, hearts: 50 },
  ];
  const DAILY = [
    { id: "water", t: "작물에 물 주기", k: "water", n: 8, lv: 1 }, { id: "harvest", t: "작물 거두기", k: "harvest", n: 8, lv: 1 }, { id: "pet", t: "동물 쓰다듬기", k: "pet", n: 3, lv: 1 },
    { id: "order", t: "주문 들어주기", k: "order", n: 2, lv: 1 }, { id: "gift", t: "동물 선물 받기", k: "gift", n: 3, lv: 1 }, { id: "both", t: "함께 물 준 작물 거두기", k: "both", n: 3, lv: 2 },
    { id: "make", t: "무엇이든 만들기", k: "make", n: 2, lv: 3 }, { id: "fish", t: "낚시하기", k: "fish", n: 3, lv: 3 }, { id: "note", t: "서로에게 쪽지 남기기", k: "note", n: 1, lv: 1 }, { id: "plant", t: "씨앗 심기", k: "plant", n: 10, lv: 2 },
  ];
  // 농장 레벨: 두 사람이 함께 모은 하트의 합. 표가 끝난 뒤에는 TAIL 마다 한 레벨
  const LEVELS = [0, 12, 45, 120, 260, 500, 900, 1500, 2300, 3300, 4500, 6000], TAIL = 2000;
  const FIELD = [{ n: 6 }, { n: 9, cost: 40, lv: 2 }, { n: 12, cost: 90, lv: 3 }, { n: 15, cost: 300, lv: 5 }, { n: 18, cost: 900, lv: 7 }, { n: 24, cost: 2200, lv: 9 }];
  // 꾸미기 자리: -8 ~ 8 칸. 아래 네모(집 · 공방 · 밭 · 우리 · 연못 · 길)에는 놓지 못함 [x1, z1, x2, z2]
  const EDGE = 8;
  const RESERVED = [[-8, -8, -3, -3], [-3, -2, 5, 3], [2, -8, 8, -4], [-8, 1, -5, 5], [-2, -8, 1, -3], [6, -3, 8, 2], [-8, -2, -5, 0]];
  const NOTE_MAX = 120, DECO_MAX = 120, LOG_MAX = 24, NAME_MAX = 8;

  const err = (m) => { throw new Error(m); };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const item = (k) => [CROPS, GOODS, RECIPES, FISH].reduce((r, t) => r || (own(t, k) ? t[k] : null), null);
  function level(s) {
    const last = LEVELS.length - 1;
    if (s.hearts >= LEVELS[last]) return LEVELS.length + Math.floor((s.hearts - LEVELS[last]) / TAIL);
    let l = 1; LEVELS.forEach((x, i) => { if (s.hearts >= x) l = i + 1; }); return l;
  }
  const levelAt = (l) => (l <= LEVELS.length ? LEVELS[l - 1] : LEVELS[LEVELS.length - 1] + (l - LEVELS.length) * TAIL);
  const nextLevel = (s) => { const l = level(s); return { from: levelAt(l), to: levelAt(l + 1) }; };
  // 하루의 기준은 한국 날짜
  const day = (now) => new Date(now + 9 * HOUR).toISOString().slice(0, 10);
  const month = (now) => Number(day(now).slice(5, 7));
  const hour = (now) => new Date(now + 9 * HOUR).getUTCHours();
  const isNight = (now) => hour(now) >= 19 || hour(now) < 6;
  // 그 레벨에 새로 열리는 것 [{ icon, name, kind }]
  function unlocks(lv) {
    const r = [], add = (t, kind) => Object.keys(t).forEach((k) => { if (t[k].lv === lv && !t[k].months) r.push({ icon: k === "bee" ? "beehive" : k, name: t[k].name, kind }); });
    add(CROPS, "작물"); add(SHOPS, "건물"); add(RECIPES, "만들기"); add(ANIMALS, "동물");
    if (lv === FISH_LV) r.push({ icon: "fish_bung", name: "연못 낚시", kind: "놀이" });
    FIELD.forEach((f) => { if (f.lv === lv) r.push({ icon: "plot_sign", name: `밭 ${f.n}칸`, kind: "넓히기" }); });
    add(DECO, "장식");
    return r;
  }

  // f: 심을 때 정해지는 빠르기(옆 친구 · 밤 · 겨울 · 다시 열림). 물을 준 사람마다 또 줄어듦(둘 다 주면 절반)
  const readyAt = (p) => p.at + Math.round(CROPS[p.c].min * MIN * p.f * (1 - (CROPS[p.c].sip || 0.25) * p.w.length));
  const starsOf = (n) => STARS.filter((x) => (n || 0) >= x).length;
  const progress = (p, now) => Math.max(0, Math.min(1, (now - p.at) / (readyAt(p) - p.at)));
  const giftAt = (a) => (ANIMALS[a.kind].item ? a.at + ANIMALS[a.kind].min * MIN : Infinity);
  const slots = (s) => (level(s) >= 8 ? 4 : 3);
  const expand = (s) => FIELD.find((f) => f.n > s.plots.length) || null;
  const inSeason = (d, now) => !d.months || d.months.includes(month(now));
  const has = (s, need) => Object.keys(need).every((k) => (s.items[k] || 0) >= need[k]);
  const count = (s, k) => {
    if (k === "plots") return s.plots.length;
    if (k === "level") return level(s);
    if (k === "book") return Object.keys(s.book).length;
    if (k.startsWith("shop:")) return s.shops[k.slice(5)] ? 1 : 0;
    if (k.startsWith("animal:")) return s.animals.filter((a) => a.kind === k.slice(7)).length;
    return s.stat[k] || 0;
  };
  const mainQuest = (s) => MAIN[s.main] || null;
  const storyStep = (s, i) => STORY[i][s.story[i]] || null;
  // 오늘 농장에 와 있는 이웃: 지금 부탁이 있는 이웃 가운데 날짜로 하나
  function visitor(s, now) {
    const l = NEIGHBORS.map((_, i) => i).filter((i) => { const q = storyStep(s, i); return q && q.lv <= level(s); });
    return l.length ? l[Number(day(now).replace(/-/g, "")) % l.length] : -1;
  }
  const dailyN = (s, i) => { const q = DAILY.find((d) => d.id === s.daily.q[i].id); return { q, n: Math.min(q.n, (s.stat[q.k] || 0) - s.daily.q[i].base), done: s.daily.q[i].done }; };

  function rnd(s) { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed / 4294967296; }

  function newOrder(s) {
    const lv = level(s);
    const kinds = Object.keys(CROPS).filter((k) => CROPS[k].lv <= lv)
      .concat(s.animals.map((a) => ANIMALS[a.kind].item).filter((k, i, l) => k && k !== "clover" && l.indexOf(k) === i))
      .concat(Object.keys(RECIPES).filter((k) => RECIPES[k].lv <= lv && s.shops[RECIPES[k].at]));
    const need = {};
    const want = kinds.length > 3 && rnd(s) < 0.45 ? 2 : 1;
    while (Object.keys(need).length < want) {
      const k = kinds[Math.floor(rnd(s) * kinds.length)];
      if (!own(need, k)) need[k] = own(CROPS, k) ? 2 + Math.floor(rnd(s) * 4) : 1 + Math.floor(rnd(s) * 1.5);
    }
    const worth = Object.keys(need).reduce((n, k) => n + item(k).sell * need[k], 0);
    const used = s.orders.map((o) => o.who);
    const free = NEIGHBORS.map((_, i) => i).filter((i) => !used.includes(i));
    const who = free[Math.floor(rnd(s) * free.length)];
    return { id: "o" + s.n++, who, line: Math.floor(rnd(s) * NEIGHBORS[who].lines.length), need, coins: Math.round(worth * 1.5), hearts: 3 + Math.floor(worth / 40) };
  }
  // 날이 바뀌면 오늘의 부탁 셋을 새로
  function roll(s, now) {
    const d = day(now);
    if (s.daily && s.daily.d >= d) return; // 기기 시계가 조금 달라도 되돌아가지 않게
    const pool = DAILY.filter((q) => q.lv <= level(s)), q = [];
    while (q.length < 3) { const i = Math.floor(rnd(s) * pool.length), x = pool.splice(i, 1)[0]; q.push({ id: x.id, base: s.stat[x.k] || 0, done: false }); }
    s.daily = { d, q };
  }

  function newFarm(now, seed) {
    const s = {
      v: 1, seed: (seed || now) >>> 0, n: 1, born: now, coins: 50, hearts: 0,
      plots: Array.from({ length: FIELD[0].n }, () => null),
      items: {}, book: {}, stat: {}, animals: [], shops: {}, deco: [], gifts: {}, orders: [], main: 0, story: STORY.map(() => 0), daily: null,
      fish: [{ d: "", n: 0 }, { d: "", n: 0 }], notes: [null, null], seen: ["", ""], both: "", five: "", log: [],
    };
    s.animals.push({ id: "a" + s.n++, kind: "cat", at: now, pet: ["", ""] });
    s.animals.push({ id: "a" + s.n++, kind: "hen", at: now, pet: ["", ""] });
    for (const [kind, x, z] of [["tree", -7, 7], ["tree", 7, 6], ["bush", -4, 6], ["flowers", 2, 5], ["bench", -2, 5]]) s.deco.push({ id: "d" + s.n++, kind, x, z, r: 0 });
    while (s.orders.length < 3) s.orders.push(newOrder(s));
    roll(s, now);
    return s;
  }

  // 같은 사람이 잇달아 한 같은 일은 한 줄로 셈
  function log(s, who, k, what, now, n) {
    const l = s.log[0];
    if (l && l.who === who && l.k === k && l.what === what && now - l.t < 30 * MIN) { l.t = now; l.n += n || 1; return; }
    s.log.unshift({ t: now, who, k, what, n: n || 1 });
    s.log.length = Math.min(s.log.length, LOG_MAX);
  }
  const did = (s, k, n) => { s.stat[k] = (s.stat[k] || 0) + (n || 1); };
  // 창고에 넣기 — 처음 얻은 것은 도감에 오르고 하트 2
  const gain = (s, k, n) => { s.items[k] = (s.items[k] || 0) + n; if (!s.book[k]) s.hearts += 2; s.book[k] = (s.book[k] || 0) + n; };
  const use = (s, need) => { if (!has(s, need)) err("아직 창고에 모자란 것이 있어요."); Object.keys(need).forEach((k) => { s.items[k] -= need[k]; if (!s.items[k]) delete s.items[k]; }); };
  function spend(s, n) { if (s.coins < n) err("코인이 조금 모자라요."); s.coins -= n; }
  const needLv = (s, lv) => { if (level(s) < lv) err(`농장 ${lv}레벨이 되면 할 수 있어요.`); };
  const blocked = (x, z) => RESERVED.some((r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
  function canPlace(s, x, z, id) {
    return Number.isInteger(x) && Number.isInteger(z) && Math.abs(x) <= EDGE && Math.abs(z) <= EDGE &&
      !blocked(x, z) && !s.deco.some((d) => d.id !== id && d.x === x && d.z === z);
  }
  const plotOf = (s, i) => (Number.isInteger(i) && i >= 0 && i < s.plots.length ? s.plots[i] : err("없는 밭이에요."));
  const animalOf = (s, id) => s.animals.find((x) => x.id === id) || err("동물이 보이지 않아요.");

  // 심기 — 뽑기 값 r 은 심을 때 정해 둠(두 기기에서 같은 결과 · 왕이 될 작물이 미리 정해짐)
  function sow(s, i, k, who, now) {
    const c = CROPS[k], side = beside(i, s.plots.length).map((j) => s.plots[j]).filter(Boolean);
    let f = 1 - Math.min(0.4, side.reduce((n, p) => n + (CROPS[p.c].near || 0), 0));
    if (c.dark && isNight(now)) f -= c.dark;
    if (c.cold && [12, 1, 2].includes(month(now))) f -= c.cold;
    s.plots[i] = { c: k, at: now, by: who, w: [], f: Math.round(Math.max(0.4, f) * 100) / 100, r: Math.round(rnd(s) * 100) / 100 };
    if (c.again) s.plots[i].left = c.again;
    if (c.near) side.forEach((p) => { if (now < readyAt(p)) p.f = Math.round(Math.max(0.4, p.f - c.near) * 100) / 100; });
  }
  const isBig = (p) => p.r < (CROPS[p.c].big || 0);
  // 거두면 얻는 것
  function yieldOf(p) {
    const c = CROPS[p.c], both = p.w.length === 2;
    let n = (c.luck ? 1 + Math.floor(p.r * c.luck) : 2) + (c.more || 0) + (both ? 1 + (c.pair || 0) : 0);
    if (isBig(p)) n *= 3;
    return { n, both, big: isBig(p), hearts: (both ? 1 : 0) + (c.heart || 0), coins: p.r < (c.pop || 0) ? 12 : 0, gift: c.wish ? ["egg", "clover", "honey"][Math.floor(p.r * 3)] : "" };
  }

  const MOVES = {
    // 오늘 들름 — 같은 날 두 사람이 모두 들르면 하트 5
    visit(s, who, m, now) {
      const d = day(now);
      s.seen[who] = d;
      if (s.seen[1 - who] === d && s.both !== d) { s.both = d; s.hearts += 5; log(s, who, "both", "", now); }
    },
    plant(s, who, m, now) {
      if (plotOf(s, m.p)) err("이미 자라고 있어요.");
      if (!own(CROPS, m.c)) err("없는 씨앗이에요.");
      needLv(s, CROPS[m.c].lv);
      spend(s, CROPS[m.c].seed);
      sow(s, m.p, m.c, who, now);
      did(s, "plant"); log(s, who, "plant", m.c, now);
    },
    water(s, who, m, now) {
      const p = plotOf(s, m.p) || err("아직 아무것도 심지 않았어요.");
      if (now >= readyAt(p)) err("다 자랐어요. 거둬 주세요.");
      if (p.w.includes(who)) err("이미 물을 줬어요.");
      p.w.push(who);
      if (p.by !== who) s.hearts += 1;
      did(s, "water"); log(s, who, "water", p.c, now);
    },
    harvest(s, who, m, now) {
      const p = plotOf(s, m.p) || err("아직 아무것도 심지 않았어요.");
      if (now < readyAt(p)) err("아직 자라는 중이에요.");
      const y = yieldOf(p), c = CROPS[p.c], had = starsOf(s.book[p.c]);
      gain(s, p.c, y.n);
      s.hearts += c.xp + y.hearts; s.coins += y.coins;
      if (y.gift) gain(s, y.gift, 1);
      for (let i = had; i < starsOf(s.book[p.c]); i++) { s.hearts += STAR_HEART[i]; log(s, who, "star", p.c, now); }
      // 다시 열리는 작물은 잎이 남아 있어 60% 시간만에 또 열림
      s.plots[m.p] = p.left ? { c: p.c, at: now, by: p.by, w: [], f: 0.6, left: p.left - 1, r: p.r, re: 1 } : null;
      if (c.spread) { const e = beside(m.p, s.plots.length).find((j) => !s.plots[j]); if (e != null && !p.kid) { sow(s, e, p.c, who, now); s.plots[e].kid = 1; } }
      did(s, "harvest"); if (y.both) did(s, "both");
      log(s, who, "harvest", p.c, now, y.n);
    },
    expand(s, who, m, now) {
      const f = expand(s) || err("밭을 다 넓혔어요.");
      needLv(s, f.lv); spend(s, f.cost);
      while (s.plots.length < f.n) s.plots.push(null);
      log(s, who, "expand", "", now);
    },
    sell(s, who, m, now) {
      const n = m.n, k = m.i, it = item(k) || err("없는 물건이에요.");
      if (!Number.isInteger(n) || n < 1 || (s.items[k] || 0) < n) err("창고에 그만큼 없어요.");
      s.items[k] -= n; if (!s.items[k]) delete s.items[k];
      s.coins += it.sell * n;
      log(s, who, "sell", k, now, n);
    },
    order(s, who, m, now) {
      const i = s.orders.findIndex((o) => o.id === m.id);
      const o = i < 0 ? err("이미 끝난 주문이에요.") : s.orders[i];
      use(s, o.need);
      s.coins += o.coins; s.hearts += o.hearts;
      s.orders[i] = newOrder(s);
      did(s, "order"); log(s, who, "order", NEIGHBORS[o.who].name, now);
    },
    skip(s, who, m) {
      const i = s.orders.findIndex((o) => o.id === m.id);
      if (i < 0) err("이미 끝난 주문이에요.");
      s.orders[i] = newOrder(s);
    },
    build(s, who, m, now) {
      const b = own(SHOPS, m.b) ? SHOPS[m.b] : err("없는 건물이에요.");
      if (s.shops[m.b]) err("이미 지었어요.");
      needLv(s, b.lv);
      if (s.coins < b.cost) err("코인이 조금 모자라요.");
      use(s, b.need); s.coins -= b.cost;
      s.shops[m.b] = { q: [] }; s.hearts += 5;
      log(s, who, "build", m.b, now);
    },
    make(s, who, m, now) {
      const r = own(RECIPES, m.r) ? RECIPES[m.r] : err("없는 만들기예요.");
      const shop = s.shops[r.at] || err(`${SHOPS[r.at].name}을 먼저 지어 주세요.`);
      needLv(s, r.lv);
      if (shop.q.length >= slots(s)) err("자리가 꽉 찼어요. 다 된 것부터 꺼내 주세요.");
      use(s, r.need);
      const last = shop.q[shop.q.length - 1];
      shop.q.push({ r: m.r, by: who, end: Math.max(now, last ? last.end : 0) + r.min * MIN });
    },
    // 다 된 것을 모두 꺼내기
    take(s, who, m, now) {
      const shop = own(s.shops, m.b) ? s.shops[m.b] : err("아직 짓지 않았어요.");
      const done = shop.q.filter((x) => x.end <= now);
      if (!done.length) err("아직 만드는 중이에요.");
      shop.q = shop.q.filter((x) => x.end > now);
      done.forEach((x) => { gain(s, x.r, 1); s.hearts += RECIPES[x.r].xp; did(s, "make"); did(s, "make:" + x.r); log(s, who, "make", x.r, now); });
    },
    // r: 화면이 뽑은 0 ~ 1 (두 기기에서 같은 결과가 나오도록 수에 담아 보냄)
    fish(s, who, m, now) {
      needLv(s, FISH_LV);
      const d = day(now), f = s.fish[who];
      if (f.d !== d) { f.d = d; f.n = 0; }
      if (f.n >= FISH_DAY) err("오늘은 물고기들도 쉬고 싶대요. 내일 또 만나요.");
      if (!(m.r >= 0 && m.r < 1)) err("다시 던져 주세요.");
      f.n++;
      const k = fishFor(m.r, now);
      gain(s, k, 1); did(s, "fish"); log(s, who, "fish", k, now);
    },
    adopt(s, who, m, now) {
      const a = own(ANIMALS, m.kind) && ANIMALS[m.kind];
      if (!a || !a.cost) err("없는 동물이에요.");
      needLv(s, a.lv);
      if (s.animals.filter((x) => x.kind === m.kind).length >= a.max) err("더 데려올 자리가 없어요.");
      spend(s, a.cost);
      s.animals.push({ id: "a" + s.n++, kind: m.kind, at: now, pet: ["", ""] });
      log(s, who, "adopt", m.kind, now);
    },
    name(s, who, m, now) {
      const a = animalOf(s, m.id), t = String(m.t == null ? "" : m.t).trim().slice(0, NAME_MAX);
      if (t) { a.name = t; log(s, who, "name", t, now); } else delete a.name;
    },
    // 쓰다듬기 — 하트는 사람마다 · 동물마다 하루 한 번
    pet(s, who, m, now) {
      const a = animalOf(s, m.id);
      if (a.kind === "bee") err("꿀벌들이 바쁘게 일하고 있어요.");
      if (a.pet[who] === day(now)) err("오늘은 이미 하트를 받았어요.");
      a.pet[who] = day(now); s.hearts += 1;
      did(s, "pet"); log(s, who, "pet", a.kind, now);
    },
    gift(s, who, m, now) {
      const a = animalOf(s, m.id);
      if (now < giftAt(a)) err("아직 준비하는 중이에요.");
      a.at = now; s.hearts += 1; gain(s, ANIMALS[a.kind].item, 1);
      did(s, "gift"); log(s, who, "gift", ANIMALS[a.kind].item, now);
    },
    // 하이파이브 — 둘이 같은 때 농장에 있으면, 하루 한 번 하트 3
    five(s, who, m, now) {
      if (s.five === day(now)) err("오늘은 이미 하트를 받았어요.");
      s.five = day(now); s.hearts += 3; log(s, who, "five", "", now);
    },
    claim(s, who, m, now) {
      const q = mainQuest(s) || err("길잡이를 모두 끝냈어요.");
      if (m.i !== s.main) err("이미 받았어요.");
      if (count(s, q.k) < q.n) err("아직 조금 남았어요.");
      s.main++; s.coins += q.coins; s.hearts += q.hearts; log(s, who, "quest", q.t, now);
    },
    daily(s, who, m, now) {
      if (m.d !== s.daily.d || !s.daily.q[m.i]) err("새로운 하루의 부탁이 왔어요.");
      const x = dailyN(s, m.i);
      if (x.done) err("이미 받았어요.");
      if (x.n < x.q.n) err("아직 조금 남았어요.");
      s.daily.q[m.i].done = true; s.coins += 10 + 5 * level(s); s.hearts += 4; log(s, who, "daily", x.q.t, now);
    },
    story(s, who, m, now) {
      const q = STORY[m.w] && storyStep(s, m.w);
      if (!q || m.i !== s.story[m.w]) err("이미 들어준 부탁이에요.");
      needLv(s, q.lv); use(s, q.need);
      s.story[m.w]++; s.coins += q.coins; s.hearts += q.hearts;
      if (q.gift) s.gifts[q.gift] = (s.gifts[q.gift] || 0) + 1;
      did(s, "story"); log(s, who, "story", NEIGHBORS[m.w].name, now);
    },
    place(s, who, m, now) {
      const d = own(DECO, m.kind) ? DECO[m.kind] : err("없는 장식이에요.");
      if (s.deco.length >= DECO_MAX) err("장식이 가득 찼어요.");
      if (!canPlace(s, m.x, m.z)) err("여기에는 놓을 수 없어요.");
      if (d.gift) { if (!s.gifts[m.kind]) err("이웃 이야기를 끝내면 받을 수 있어요."); if (!--s.gifts[m.kind]) delete s.gifts[m.kind]; }
      else { needLv(s, d.lv); if (!inSeason(d, now)) err("지금 계절에는 살 수 없어요."); spend(s, d.cost); }
      s.deco.push({ id: "d" + s.n++, kind: m.kind, x: m.x, z: m.z, r: (m.r | 0) & 3 });
      did(s, "place"); log(s, who, "place", m.kind, now);
    },
    move(s, who, m) {
      const d = s.deco.find((x) => x.id === m.id) || err("장식이 보이지 않아요.");
      if (!canPlace(s, m.x, m.z, d.id)) err("여기에는 놓을 수 없어요.");
      d.x = m.x; d.z = m.z; d.r = (m.r | 0) & 3;
    },
    // 치우면 산 값을 그대로 돌려받음(마음껏 바꿔 보기)
    remove(s, who, m) {
      const i = s.deco.findIndex((x) => x.id === m.id);
      if (i < 0) err("장식이 보이지 않아요.");
      const k = s.deco[i].kind;
      if (DECO[k].gift) s.gifts[k] = (s.gifts[k] || 0) + 1; else s.coins += DECO[k].cost;
      s.deco.splice(i, 1);
    },
    note(s, who, m, now) {
      const t = String(m.t == null ? "" : m.t).trim().slice(0, NOTE_MAX);
      s.notes[who] = t ? { t, at: now } : null;
      if (t) { did(s, "note"); log(s, who, "note", "", now); }
    },
  };
  function fishFor(r, now) {
    const night = isNight(now), l = Object.keys(FISH).filter((k) => !FISH[k].night || night);
    let t = r * l.reduce((n, k) => n + FISH[k].w, 0);
    for (const k of l) { t -= FISH[k].w; if (t < 0) return k; }
    return l[0];
  }

  function apply(state, who, m, now) {
    if (who !== 0 && who !== 1) err("누구인지 알 수 없어요.");
    if (!m || !own(MOVES, m.k)) err("할 수 없는 일이에요.");
    const s = JSON.parse(JSON.stringify(state));
    roll(s, now);
    const lv = level(s);
    MOVES[m.k](s, who, m, now);
    for (let l = lv + 1; l <= level(s); l++) { s.coins += 15 * l; s.log.unshift({ t: now, who, k: "level", what: String(l), n: 1 }); } // 레벨이 오르면 축하 코인
    s.log.length = Math.min(s.log.length, LOG_MAX);
    return s;
  }

  const api = {
    CROPS, CELLS, STARS, ANIMALS, GOODS, SHOPS, RECIPES, FISH, FISH_LV, FISH_DAY, DECO, NEIGHBORS, STORY, MAIN, DAILY, LEVELS, FIELD, EDGE, RESERVED, NOTE_MAX, NAME_MAX,
    item, isNight, isBig, yieldOf, starsOf, beside, level, levelAt, nextLevel, unlocks, day, month, hour, readyAt, progress, giftAt, slots, expand, inSeason, has, count, mainQuest, storyStep, visitor, dailyN, fishFor, canPlace, newFarm, apply,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.JJ = root.JJ || {}; root.JJ.farmEngine = api; }
})(typeof window !== "undefined" ? window : this);
