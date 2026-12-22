/**
 * 조안이네 농장 — 규칙 (사용자 요청 2026-12-22 「조안이와 힐링하는 게임 · 농장 키우기」)
 * ---------------------------------------------------------
 * 준호 · 조안이 농장 하나를 함께 가꿈. 힐링이 목적이라 지는 일이 없음:
 *   작물은 시들지 않고 · 동물은 배고파하지 않고 · 부탁에 마감이 없고 · 둘을 비교하는 순위도 없음. 다시 넣지 말 것
 * 둘이 하면 더 좋은 점: 작물마다 두 사람이 한 번씩 물을 줄 수 있어 둘 다 주면 절반 시간에 자라고 하나 더 수확함
 * 자라는 재미(사용자 「레벨이 오를수록 할 수 있는 것도 많아지면」 · 「퀘스트」 · 「만들어 나가고」):
 *   하트를 모으면 농장 레벨 → 새 작물 · 동물 · 건물 · 만들기 · 장식이 열림(아래 표의 lv)
 *   할 일 셋 — 길잡이(MAIN 차례로 하나씩) · 오늘의 부탁(날마다 셋, 못 해도 그만) · 이웃 이야기(STORY 네 번씩 이어지고 끝나면 장식 선물)
 * 음식점(사용자 「농장에서 키운 걸로 할 수 있는 콘텐츠 · 음식점 운영」): 재료로 오늘의 메뉴를 정해 문을 열면 손님이 하나씩 옴 → 굽고 → 내고 → 값을 받음
 *   손님은 화내거나 떠나지 않음 · 요리는 타지 않음(금빛일 때 내면 팁이 더 붙을 뿐). 여는 횟수 제한 · 재촉도 없음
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
    bistro:  { name: "음식점", lv: 3, cost: 100, need: { carrot: 4, wheat: 4 } },   // 만들기 대신 손님을 맞는 곳(아래 DISHES · s.cafe)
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
  // 요리: 밭 · 동물에서 얻은 것으로 바로 만듦. cook 굽는 초 · price 값(재료를 그냥 팔 때의 두 배쯤)
  const DISHES = {
    carrotsoup:  { name: "당근 수프",        lv: 3,  need: { carrot: 2 }, cook: 3.5, price: 14 },
    omurice:     { name: "방긋 오므라이스",   lv: 3,  need: { egg: 1, carrot: 1 }, cook: 4, price: 22 },
    fries:       { name: "감자튀김",          lv: 3,  need: { potato: 2 }, cook: 4, price: 26 },
    bingsu:      { name: "딸기 빙수",         lv: 4,  need: { strawberry: 2 }, cook: 3.5, price: 34 },
    pasta:       { name: "토마토 파스타",     lv: 4,  need: { tomato: 2, wheat: 1 }, cook: 5, price: 48 },
    cornbutter:  { name: "콘버터",            lv: 5,  need: { corn: 2 }, cook: 4, price: 64 },
    gratin:      { name: "가지 그라탱",       lv: 5,  need: { eggplant: 1, tomato: 1 }, cook: 5.5, price: 58 },
    pancake:     { name: "블루베리 팬케이크", lv: 6,  need: { blueberry: 2, wheat: 1, egg: 1 }, cook: 5, price: 74 },
    cabbageroll: { name: "양배추 롤",         lv: 6,  need: { cabbage: 2, carrot: 1 }, cook: 6, price: 94 },
    applepie:    { name: "애플파이",          lv: 4,  need: { apple: 2, wheat: 1 }, cook: 5, price: 78 },
    peachice:    { name: "복숭아 빙수",       lv: 7,  need: { peach: 2 }, cook: 4, price: 112 },
    tangtart:    { name: "귤 타르트",         lv: 10, need: { tangerine: 2, wheat: 1, egg: 1 }, cook: 6, price: 150 },
    risotto:     { name: "버섯 리소토",       lv: 8,  need: { mushroom: 2, wheat: 1 }, cook: 6, price: 88 },
    melonade:    { name: "수박 주스",         lv: 8,  need: { watermelon: 1 }, cook: 3, price: 54 },
    pumpkinsoup: { name: "단호박 수프",       lv: 10, need: { pumpkin: 1, milk: 1 }, cook: 6, price: 138 },
    parfait:     { name: "별꽃 파르페",       lv: 11, need: { star: 1, strawberry: 2 }, cook: 5, price: 114 },
    lovecake:    { name: "하트베리 케이크",   lv: 12, need: { heartberry: 1, wheat: 1, egg: 1 }, cook: 6.5, price: 124 },
  };
  // 손님: love 좋아하는 요리(내어 주면 하트 · 팁이 더). 자주 오면 단골 별이 하나씩(REG)
  const GUESTS = {
    rabbit: { name: "토끼 할머니", lv: 3, love: "carrotsoup" }, bear: { name: "곰 아저씨", lv: 3, love: "fries" }, squirrel: { name: "다람쥐 제빵사", lv: 3, love: "omurice" }, frog: { name: "개구리 신사", lv: 3, love: "bingsu" },
    pig: { name: "돼지 아가씨", lv: 4, love: "pasta" }, fox: { name: "여우 우체부", lv: 5, love: "gratin" }, lamb: { name: "양 선생님", lv: 5, love: "cabbageroll" }, penguin: { name: "펭귄 선장", lv: 6, love: "melonade" },
    hedgehog: { name: "고슴도치 꼬마", lv: 6, love: "pancake" }, panda: { name: "판다 화가", lv: 7, love: "risotto" },
  };
  const REG = [3, 10, 25], REG_HEART = [5, 10, 20];
  // 가게 넓히기: 식탁 · 불판을 차례로 하나씩
  const SEATS = [{ n: 2 }, { n: 3, cost: 150, lv: 4 }, { n: 4, cost: 450, lv: 5 }, { n: 5, cost: 1000, lv: 7 }, { n: 6, cost: 2000, lv: 9 }];
  const PANS = [{ n: 2 }, { n: 3, cost: 300, lv: 5 }, { n: 4, cost: 1200, lv: 8 }];
  // 가게 꾸미기: 벽 · 바닥은 바꿔 가며 쓰고, 소품은 사면 제자리에 놓임. 소품마다 팁 2% 더
  const LOOKS = {
    cf_plant:   { name: "웃는 화분", cost: 60,  lv: 3 }, cf_garland: { name: "깃발 줄", cost: 90, lv: 3 }, cf_clock: { name: "방긋 시계", cost: 160, lv: 4 }, cf_lamp: { name: "식탁 등", cost: 260, lv: 5 },
    cf_cake:    { name: "케이크 진열장", cost: 480, lv: 6 }, cf_shelf: { name: "곰돌이 책장", cost: 700, lv: 7 }, cf_fire: { name: "벽난로", cost: 1200, lv: 8 }, cf_piano: { name: "분홍 피아노", cost: 2000, lv: 10 },
  };
  const WALLS = { cream: { name: "크림", c: ["#FFF1D9", "#F8E2BF"] }, pink: { name: "딸기 우유", c: ["#FBDCDC", "#F3BFC2"], cost: 80 }, sky: { name: "맑은 하늘", c: ["#D9E8F6", "#A8C6E7"], cost: 80 }, mint: { name: "민트", c: ["#DCEBDD", "#A9CBB0"], cost: 160 }, lilac: { name: "라벤더", c: ["#E8DFF5", "#C6B3E6"], cost: 240 } };
  const FLOORS = { oak: { name: "나무", c: ["#E0B98C", "#D3A878"] }, check: { name: "버터 체크", c: ["#FFF6E0", "#FFE08A"], cost: 120 }, rose: { name: "장미 체크", c: ["#FFF8F2", "#F2B8BC"], cost: 120 }, walnut: { name: "호두나무", c: ["#A97C5B", "#99694A"], cost: 260 }, blue: { name: "바다 체크", c: ["#F6FAFD", "#9DBFDF"], cost: 260 } };
  const GOLD = 2600, EAT = 3200;      // 금빛 시간(ms) · 먹는 시간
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
    { t: "씨앗 심기", k: "plant", n: 3, coins: 10, hearts: 2 },
    { t: "작물에 물 주기", k: "water", n: 3, coins: 10, hearts: 2 },
    { t: "다 자란 작물 거두기", k: "harvest", n: 3, coins: 15, hearts: 3 },
    { t: "동물 쓰다듬기", k: "pet", n: 2, coins: 10, hearts: 3 },
    { t: "게시판 주문 들어주기", k: "order", n: 1, coins: 20, hearts: 4 },
    { t: "부엌 짓기", k: "shop:kitchen", n: 1, coins: 20, hearts: 5 },
    { t: "빵 굽기", k: "make:bread", n: 1, coins: 20, hearts: 4 },
    { t: "밭 9칸으로 넓히기", k: "plots", n: 9, coins: 25, hearts: 5 },
    { t: "음식점 짓기", k: "shop:bistro", n: 1, coins: 40, hearts: 6 },
    { t: "음식점 손님 맞이하기", k: "guest", n: 6, coins: 40, hearts: 6 },
    { t: "연못에서 낚시하기", k: "fish", n: 1, coins: 20, hearts: 5 },
    { t: "딸기잼 만들기", k: "make:jam", n: 2, coins: 40, hearts: 6 },
    { t: "장식 놓기", k: "place", n: 3, coins: 40, hearts: 6 },
    { t: "강아지 데려오기", k: "animal:puppy", n: 1, coins: 40, hearts: 8 },
    { t: "음식점 넓히기 · 꾸미기", k: "decor", n: 2, coins: 60, hearts: 8 },
    { t: "꽃집 짓기", k: "shop:florist", n: 1, coins: 50, hearts: 8 },
    { t: "둘이 함께 물 준 작물 거두기", k: "both", n: 5, coins: 60, hearts: 10 },
    { t: "양 데려오기", k: "animal:sheep", n: 1, coins: 60, hearts: 8 },
    { t: "뜨개방 짓기", k: "shop:knithut", n: 1, coins: 80, hearts: 10 },
    { t: "목도리 뜨기", k: "make:scarf", n: 1, coins: 80, hearts: 10 },
    { t: "벌통 놓기", k: "animal:bee", n: 1, coins: 80, hearts: 10 },
    { t: "음식점 손님 100명 맞이하기", k: "guest", n: 100, coins: 150, hearts: 15 },
    { t: "도감 30가지 채우기", k: "book", n: 30, coins: 120, hearts: 15 },
    { t: "젖소 데려오기", k: "animal:cow", n: 1, coins: 100, hearts: 12 },
    { t: "주문 30번 들어주기", k: "order", n: 30, coins: 200, hearts: 20 },
    { t: "호박 파이 굽기", k: "make:pie", n: 1, coins: 150, hearts: 15 },
    { t: "밭 24칸으로 넓히기", k: "plots", n: 24, coins: 300, hearts: 25 },
    { t: "농장 12레벨 되기", k: "level", n: 12, coins: 500, hearts: 50 },
    { t: "농장에 떨어진 것 줍기", k: "find", n: 10, coins: 100, hearts: 10 },
    { t: "과일 30개 따기", k: "fruit", n: 30, coins: 200, hearts: 20 },
    { t: "우리 집에 가구 들이기", k: "furn", n: 8, coins: 300, hearts: 25 },
    { t: "과일 받기 놀이 하기", k: "game", n: 10, coins: 200, hearts: 20 },
  ];
  /* ---------- 줍기 · 과일나무 · 도장 · 우리 집 (v6.10) ---------- */
  // 날마다 농장 곳곳에 떨어져 있는 것. w = 나올 비율(네잎클로버는 GOODS 것)
  const FINDS = { acorn: { name: "도토리", sell: 6, w: 34 }, pinecone: { name: "솔방울", sell: 8, w: 26 }, feather: { name: "깃털", sell: 12, w: 18 }, shell: { name: "조개껍데기", sell: 16, w: 14 } };
  const FIND_W = [["acorn", 34], ["pinecone", 26], ["feather", 18], ["shell", 14], ["clover", 8]];
  // 과일나무 친구: 한 번 심으면 min 분마다 열매 n 개. 꾸미기 칸에 심음
  const TREES = {
    apple:     { name: "사과나무",   fruit: "apple",     cost: 150, lv: 4,  min: 180, n: 3, max: 3, nick: "볼 빨간 사과나무", trait: "세 시간마다 사과가 세 알 열려요" },
    peach:     { name: "복숭아나무", fruit: "peach",     cost: 420, lv: 7,  min: 300, n: 3, max: 3, nick: "수줍은 복숭아나무", trait: "다섯 시간마다 복숭아가 세 알 열려요" },
    tangerine: { name: "귤나무",     fruit: "tangerine", cost: 900, lv: 10, min: 420, n: 4, max: 3, nick: "겨울이 좋은 귤나무", trait: "일곱 시간마다 귤이 네 알 열려요" },
  };
  const FRUITS = { apple: { name: "사과", sell: 14 }, peach: { name: "복숭아", sell: 26 }, tangerine: { name: "귤", sell: 32 } };
  // 도장판: 지금까지 한 일(stat)이 n 을 넘을 때마다 도장 하나. 벌 · 기한 없음
  const ACH = [
    { k: "harvest", name: "수확의 기쁨", icon: "carrot", n: [50, 300, 1500] }, { k: "both", name: "둘이서 물 주기", icon: "drop", n: [10, 60, 300] },
    { k: "order", name: "믿음직한 이웃", icon: "board", n: [10, 60, 200] }, { k: "gift", name: "동물들의 단짝", icon: "egg", n: [30, 300, 1000] },
    { k: "pet", name: "쓰담쓰담", icon: "cat", n: [30, 200, 600] }, { k: "make", name: "손재주", icon: "bread", n: [20, 150, 600] },
    { k: "guest", name: "소문난 맛집", icon: "bistro", n: [30, 200, 800] }, { k: "fish", name: "낚시 친구", icon: "fish_bung", n: [10, 50, 150] },
    { k: "find", name: "산책하며 줍기", icon: "acorn", n: [20, 100, 400] }, { k: "fruit", name: "과일 따기", icon: "apple", n: [10, 80, 300] },
    { k: "place", name: "꾸미기 좋아", icon: "flowers", n: [10, 40, 100] }, { k: "furn", name: "우리 집 꾸미기", icon: "f_sofa", n: [5, 15, 30] },
    { k: "game", name: "놀이 시간", icon: "f_plush", n: [5, 30, 100] }, { k: "visit", name: "함께 들른 날", icon: "heart", n: [5, 30, 100] },
  ];
  const ACH_PAY = [{ coins: 50, hearts: 5 }, { coins: 200, hearts: 15 }, { coins: 600, hearts: 40 }];
  // 우리 집: 가구는 칸(-3 ~ 3)에 놓음. size [가로, 세로] 칸 · wall 이면 뒷벽에 붙임
  const HOME = 3, HOME_MAX = 40;
  const FURN = {
    f_rug:      { name: "둥근 러그",     cost: 60,   lv: 1,  size: [2, 2], flat: true },
    f_plush:    { name: "곰 인형",       cost: 80,   lv: 1,  size: [1, 1] },
    cf_plant:   { name: "웃는 화분",     cost: 60,   lv: 1,  size: [1, 1] },
    f_table:    { name: "낮은 찻상",     cost: 120,  lv: 1,  size: [1, 1] },
    f_lamp:     { name: "스탠드 조명",   cost: 150,  lv: 2,  size: [1, 1] },
    f_sofa:     { name: "폭신한 소파",   cost: 320,  lv: 3,  size: [2, 1] },
    f_bed:      { name: "포근한 침대",   cost: 480,  lv: 4,  size: [2, 2] },
    f_shelf:    { name: "책장",          cost: 380,  lv: 5,  size: [1, 1] },
    f_tv:       { name: "작은 텔레비전", cost: 520,  lv: 6,  size: [1, 1] },
    f_wardrobe: { name: "옷장",          cost: 640,  lv: 7,  size: [1, 1] },
    f_cattower: { name: "캣타워",        cost: 700,  lv: 8,  size: [1, 1] },
    cf_fire:    { name: "벽난로",        cost: 1200, lv: 9,  size: [2, 1] },
    cf_piano:   { name: "분홍 피아노",   cost: 2000, lv: 10, size: [2, 1] },
    xmas:       { name: "크리스마스 트리", cost: 300, lv: 1,  size: [1, 1], months: [12, 1] },
  };
  // 미니게임: 하루에 보상 받는 판 수 · 한 판에 받는 코인 한도(그 뒤에도 놀 수는 있음)
  const GAMES = { catch: { name: "과일 받기", lv: 2, max: 60, day: 5, icon: "basket" }, match: { name: "짝 맞추기", lv: 4, max: 40, day: 5, icon: "clover" } };

  const DAILY = [
    { id: "water", t: "작물에 물 주기", k: "water", n: 8, lv: 1 }, { id: "harvest", t: "작물 거두기", k: "harvest", n: 8, lv: 1 }, { id: "pet", t: "동물 쓰다듬기", k: "pet", n: 3, lv: 1 },
    { id: "order", t: "주문 들어주기", k: "order", n: 2, lv: 1 }, { id: "gift", t: "동물 선물 받기", k: "gift", n: 3, lv: 1 }, { id: "both", t: "함께 물 준 작물 거두기", k: "both", n: 3, lv: 2 },
    { id: "make", t: "무엇이든 만들기", k: "make", n: 2, lv: 3 }, { id: "fish", t: "낚시하기", k: "fish", n: 3, lv: 3 }, { id: "note", t: "서로에게 쪽지 남기기", k: "note", n: 1, lv: 1 }, { id: "plant", t: "씨앗 심기", k: "plant", n: 10, lv: 2 }, { id: "guest", t: "음식점 손님 맞이하기", k: "guest", n: 5, lv: 4 },
    { id: "find", t: "떨어진 것 줍기", k: "find", n: 3, lv: 1 }, { id: "game", t: "과일 받기 놀이", k: "game", n: 1, lv: 2 }, { id: "fruit", t: "과일 따기", k: "fruit", n: 6, lv: 5 },
  ];
  // 농장 레벨: 두 사람이 함께 모은 하트의 합. 표가 끝난 뒤에는 TAIL 마다 한 레벨
  const LEVELS = [0, 12, 45, 120, 260, 500, 900, 1500, 2300, 3300, 4500, 6000], TAIL = 2000;
  const FIELD = [{ n: 6 }, { n: 9, cost: 40, lv: 2 }, { n: 12, cost: 90, lv: 3 }, { n: 15, cost: 300, lv: 5 }, { n: 18, cost: 900, lv: 7 }, { n: 24, cost: 2200, lv: 9 }];
  // 꾸미기 자리: -8 ~ 8 칸. 아래 네모(집 · 공방 · 밭 · 우리 · 연못 · 길)에는 놓지 못함 [x1, z1, x2, z2]
  const EDGE = 8;
  const RESERVED = [[-8, -8, -3, -3], [-3, -2, 5, 3], [2, -8, 8, -4], [-8, 1, -5, 5], [-2, -8, 1, -3], [6, -3, 8, 2], [-8, -2, -5, 0], [6, 3, 8, 6]];
  const NOTE_MAX = 120, DECO_MAX = 120, LOG_MAX = 24, NAME_MAX = 8;

  const err = (m) => { throw new Error(m); };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const portions = (s, d) => Math.min(99, ...Object.keys(DISHES[d].need).map((k) => Math.floor((s.items[k] || 0) / DISHES[d].need[k])));
  const seatsNext = (s) => SEATS.find((x) => x.n > s.cafe.seats) || null, pansNext = (s) => PANS.find((x) => x.n > s.cafe.pans) || null;
  const cafeCap = (s) => 4 + s.cafe.seats * 2;                                    // 한 번 열 때 손님 수
  const charm = (s) => s.cafe.looks.length * 2;                                    // 팁 %
  const regOf = (n) => REG.filter((x) => (n || 0) >= x).length;
  // 있는 재료로 메뉴를 고르게 채움(값나가는 요리부터 하나씩 돌아가며)
  function menuFor(s, cap) {
    const l = Object.keys(DISHES).filter((d) => DISHES[d].lv <= level(s)).sort((a, b) => DISHES[b].price - DISHES[a].price), left = Object.assign({}, s.items), menu = {};
    let n = 0, more = true;
    while (n < cap && more) { more = false; for (const d of l) { const need = DISHES[d].need; if (n >= cap || !Object.keys(need).every((k) => (left[k] || 0) >= need[k])) continue; Object.keys(need).forEach((k) => { left[k] -= need[k]; }); menu[d] = (menu[d] || 0) + 1; n++; more = true; } }
    return menu;
  }
  // 손님 한 명 값: 금빛이면 +25%, 잇달아 금빛이면 5% 씩 더(다섯까지), 좋아하는 요리 +30%, 단골 별마다 +5%, 꾸민 가게 +2% 씩
  function billOf(s, t, perfect, combo) {
    const base = DISHES[t.d].price, up = (perfect ? 25 + Math.min(5, Math.max(0, combo - 1)) * 5 : 0) + (GUESTS[t.g].love === t.d ? 30 : 0) + regOf(s.cafe.reg[t.g]) * 5 + charm(s);
    return { coins: base, tip: Math.round(base * up / 100), love: GUESTS[t.g].love === t.d };
  }
  const item = (k) => [CROPS, GOODS, RECIPES, FISH, FINDS, FRUITS].reduce((r, t) => r || (own(t, k) ? t[k] : null), null);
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
    add(CROPS, "작물"); add(SHOPS, "건물"); add(RECIPES, "만들기"); add(DISHES, "요리"); add(ANIMALS, "동물"); Object.keys(TREES).forEach((k) => { if (TREES[k].lv === lv) r.push({ icon: "tree_" + k, name: TREES[k].name, kind: "과일나무" }); }); Object.keys(FURN).forEach((k) => { if (FURN[k].lv === lv && !FURN[k].months && lv > 1) r.push({ icon: k, name: FURN[k].name, kind: "가구" }); });
    Object.keys(GAMES).forEach((g) => { if (GAMES[g].lv === lv) r.push({ icon: GAMES[g].icon, name: GAMES[g].name + " 놀이", kind: "놀이" }); });
    if (lv === FISH_LV) r.push({ icon: "fish_bung", name: "연못 낚시", kind: "놀이" });
    FIELD.forEach((f) => { if (f.lv === lv) r.push({ icon: "plot_sign", name: `밭 ${f.n}칸`, kind: "넓히기" }); });
    Object.keys(GUESTS).forEach((g) => { if (GUESTS[g].lv === lv && lv > 3) r.push({ icon: g, name: GUESTS[g].name, kind: "손님" }); });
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
      .concat(Object.keys(RECIPES).filter((k) => RECIPES[k].lv <= lv && s.shops[RECIPES[k].at]))
      .concat((s.trees || []).map((t) => TREES[t.kind].fruit).filter((k, i, l) => l.indexOf(k) === i));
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
    if (!s.trees) s.trees = [];
    if (s.bal == null) s.bal = now + 15 * MIN;
    if (!s.find || s.find.d < d) scatter(s, d);
    if (s.daily && s.daily.d >= d) return; // 기기 시계가 조금 달라도 되돌아가지 않게
    const pool = DAILY.filter((q) => q.lv <= level(s) && (q.k !== "fruit" || s.trees.length)), q = [];
    while (q.length < 3) { const i = Math.floor(rnd(s) * pool.length), x = pool.splice(i, 1)[0]; q.push({ id: x.id, base: s.stat[x.k] || 0, done: false }); }
    s.daily = { d, q };
  }
  // 오늘 주울 것을 빈 칸에 흩어 둠(레벨이 오르면 조금 더)
  function scatter(s, d) {
    const n = 5 + (level(s) >= 5 ? 1 : 0) + (level(s) >= 10 ? 1 : 0), list = [], all = FIND_W.reduce((a, x) => a + x[1], 0);
    for (let i = 0; i < 80 && list.length < n; i++) {
      const x = Math.floor(rnd(s) * 17) - 8, z = Math.floor(rnd(s) * 17) - 8; let t = rnd(s) * all, k = FIND_W[0][0];
      for (const f of FIND_W) { t -= f[1]; if (t < 0) { k = f[0]; break; } }
      if (canPlace(s, x, z) && !list.some((f) => f.x === x && f.z === z)) list.push({ id: "f" + list.length, k, x, z });
    }
    s.find = { d, list };
  }
  // 날씨: 두 시간마다 정해짐(농장마다 다름). 겨울에는 비 대신 눈 — 눈은 보기만
  function weather(s, now) {
    const b = Math.floor(now / (2 * HOUR)), h = (Math.imul((b ^ (s.born >>> 0)) >>> 0, 2654435761) >>> 0) / 4294967296;
    return h < 0.16 ? ([12, 1, 2].includes(month(now)) ? "snow" : "rain") : "sun";
  }
  const rainbow = (s, now) => weather(s, now) === "sun" && weather(s, now - 2 * HOUR) === "rain" && !isNight(now);
  const treeAt = (t) => t.at + TREES[t.kind].min * MIN;
  const achOf = (s, a) => { const t = (s.ach || {})[a.k] || 0, n = s.stat[a.k] || 0; return { t, n, next: a.n[t] || 0, ready: t < a.n.length && n >= a.n[t] }; };
  const achReady = (s) => ACH.filter((a) => achOf(s, a).ready).length;
  const boxReady = (s, who, now) => ((s.box || [])[who] || "") < day(now);
  const gamesLeft = (s, who, now) => { const g = s.games; return GAMES.catch.day - (g && g.d === day(now) ? g.n[who] : 0); };
  // 우리 집
  const homeIn = (s) => s.home || (s.home = { wall: "cream", floor: "oak", own: ["cream", "oak"], f: [], box: {} });
  const HOME0 = { wall: "cream", floor: "oak", own: ["cream", "oak"], f: [], box: {} }, homeOf = (s) => s.home || HOME0;   // 화면용(상태를 바꾸지 않음)
  const rectOf = (k, x, z, r) => { const sz = FURN[k].size, w = r & 1 ? sz[1] : sz[0], d = r & 1 ? sz[0] : sz[1]; return [x, z, x + w - 1, z + d - 1]; };
  function canFurn(s, k, x, z, r, id) {
    if (!own(FURN, k) || !Number.isInteger(x) || !Number.isInteger(z)) return false;
    const a = rectOf(k, x, z, r | 0);
    if (a[0] < -HOME || a[1] < -HOME || a[2] > HOME || a[3] > HOME) return false;
    return !(s.home ? s.home.f : []).some((f) => { if (f.id === id || (!!FURN[f.k].flat !== !!FURN[k].flat)) return false; const b = rectOf(f.k, f.x, f.z, f.r); return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]; });
  }
  const cozy = (s) => (s.home ? s.home.f.reduce((n, f) => n + Math.round(FURN[f.k].cost / 60), 0) : 0); // 포근함 점수

  function newFarm(now, seed) {
    const s = {
      v: 1, seed: (seed || now) >>> 0, n: 1, born: now, coins: 50, hearts: 0,
      plots: Array.from({ length: FIELD[0].n }, () => null),
      items: {}, book: {}, stat: {}, animals: [], shops: {}, deco: [], gifts: {}, orders: [], main: 0, story: STORY.map(() => 0), daily: null,
      fish: [{ d: "", n: 0 }, { d: "", n: 0 }], notes: [null, null], seen: ["", ""], both: "", five: "", log: [],
    };
    s.animals.push({ id: "a" + s.n++, kind: "cat", at: now, pet: ["", ""] });
    s.animals.push({ id: "a" + s.n++, kind: "hen", at: now, pet: ["", ""] });
    for (const [kind, x, z] of [["tree", -7, 7], ["tree", 0, 8], ["bush", -4, 6], ["flowers", 2, 5], ["bench", -2, 5]]) s.deco.push({ id: "d" + s.n++, kind, x, z, r: 0 });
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
      !blocked(x, z) && !s.deco.some((d) => d.id !== id && d.x === x && d.z === z) && !(s.trees || []).some((t) => t.id !== id && t.x === x && t.z === z);
  }
  const plotOf = (s, i) => (Number.isInteger(i) && i >= 0 && i < s.plots.length ? s.plots[i] : err("없는 밭이에요."));
  const animalOf = (s, id) => s.animals.find((x) => x.id === id) || err("동물이 보이지 않아요.");

  const cafeOf = (s) => s.cafe || err("음식점을 먼저 지어 주세요.");
  const tableOf = (c, i) => (c.run && c.run.tables[i]) || err("손님이 없는 자리예요.");
  const seat = (run, i, at) => { const g = run.queue.shift(); run.tables[i] = g ? { id: run.n - run.queue.length, g: g.g, d: g.d, st: 0, at } : null; };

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
      if (s.seen[1 - who] === d && s.both !== d) { s.both = d; s.hearts += 5; did(s, "visit"); log(s, who, "both", "", now); }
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
      if (m.b === "bistro") s.cafe = { seats: SEATS[0].n, pans: PANS[0].n, wall: "cream", floor: "oak", own: ["cream", "oak"], looks: [], reg: {}, best: 0, run: null };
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
    /* 음식점 — 상태는 s.cafe.run 하나: tables 의 st 0 주문 기다림 · 1 굽는 중 · 2 먹는 중. 기다리는 손님은 queue 에 차례로
       두 사람이 같이 열어 두면 한 사람은 굽고 한 사람은 낼 수 있음(같은 식탁을 동시에 눌러도 한 번만) */
    open(s, who, m, now) {
      const c = cafeOf(s); if (c.run) err("이미 문을 열었어요.");
      const l = Object.keys(m.menu || {}).filter((d) => m.menu[d] > 0), order = [];
      l.forEach((d) => { if (!own(DISHES, d) || !Number.isInteger(m.menu[d])) err("없는 요리예요."); needLv(s, DISHES[d].lv); for (let i = 0; i < m.menu[d]; i++) order.push(d); });
      if (!order.length) err("오늘의 메뉴를 골라 주세요."); if (order.length > cafeCap(s)) err("손님 자리가 모자라요.");
      const need = {}; order.forEach((d) => Object.keys(DISHES[d].need).forEach((k) => { need[k] = (need[k] || 0) + DISHES[d].need[k]; }));
      use(s, need);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const pool = Object.keys(GUESTS).filter((g) => GUESTS[g].lv <= level(s)); let bag = [];
      const queue = order.map((d) => {
        if (!bag.length) bag = pool.slice();
        let i = bag.findIndex((g) => GUESTS[g].love === d); if (i < 0 || rnd(s) < 0.3) i = Math.floor(rnd(s) * bag.length);
        return { g: bag.splice(i, 1)[0], d };
      });
      c.run = { at: now, n: queue.length, done: 0, coins: 0, tip: 0, gold: 0, combo: 0, hearts: 0, queue, tables: Array.from({ length: c.seats }, () => null) };
      c.run.tables.forEach((_, i) => seat(c.run, i, now + 500 + i * 900));
      log(s, who, "open", "", now);
    },
    cook(s, who, m, now) {
      const c = cafeOf(s), t = tableOf(c, m.t);
      if (t.st !== 0) err("이미 만들고 있어요."); if (c.run.tables.filter((x) => x && x.st === 1).length >= c.pans) err("불판이 꽉 찼어요.");
      t.st = 1; t.at = now; t.end = now + DISHES[t.d].cook * 1000; t.by = who; t.pan = [0, 1, 2, 3].find((p) => !c.run.tables.some((x) => x && x !== t && x.st === 1 && x.pan === p));
    },
    serve(s, who, m, now) {
      const c = cafeOf(s), t = tableOf(c, m.t), r = c.run;
      if (t.st !== 1) err("아직 만들지 않았어요."); if (now < t.end) err("조금만 더 기다려 주세요.");
      const gold = now <= t.end + GOLD; r.combo = gold ? r.combo + 1 : 0; if (gold) r.gold++;
      const b = billOf(s, t, gold, r.combo);
      Object.assign(t, { st: 2, at: now, gold: gold ? 1 : 0, coins: b.coins, tip: b.tip, love: b.love ? 1 : 0 });
    },
    pay(s, who, m, now) {
      const c = cafeOf(s), t = tableOf(c, m.t), r = c.run;
      if (t.st !== 2) err("아직 먹지 않았어요."); if (now < t.at + EAT) err("아직 먹는 중이에요.");
      const h = 1 + (t.love ? 1 : 0) + Math.floor(t.coins / 60), was = regOf(c.reg[t.g]);
      s.coins += t.coins + t.tip; r.coins += t.coins; r.tip += t.tip; r.done++;
      c.reg[t.g] = (c.reg[t.g] || 0) + 1;
      const now2 = regOf(c.reg[t.g]), extra = now2 > was ? REG_HEART[now2 - 1] : 0; if (extra) log(s, who, "reg", GUESTS[t.g].name, now);
      s.hearts += h + extra; r.hearts += h + extra; did(s, "guest");
      r.tables[m.t] = null; seat(r, m.t, now + 700);
    },
    // 손님을 다 맞은 뒤 문 닫기
    close(s, who, m, now) {
      const c = cafeOf(s), r = c.run || err("이미 문을 닫았어요.");
      if (r.done < r.n) err("아직 손님이 있어요.");
      c.best = Math.max(c.best, r.coins + r.tip); c.run = null; did(s, "cafe"); log(s, who, "close", "", now, r.coins + r.tip);
    },
    seats(s, who, m, now) { const c = cafeOf(s), x = seatsNext(s) || err("식탁을 다 놓았어요."); if (c.run) err("문을 닫고 놓아 주세요."); needLv(s, x.lv); spend(s, x.cost); c.seats = x.n; did(s, "decor"); log(s, who, "seats", "", now); },
    pans(s, who, m, now) { const c = cafeOf(s), x = pansNext(s) || err("불판을 다 놓았어요."); if (c.run) err("문을 닫고 놓아 주세요."); needLv(s, x.lv); spend(s, x.cost); c.pans = x.n; did(s, "decor"); log(s, who, "pans", "", now); },
    look(s, who, m, now) {
      const c = cafeOf(s), T = m.w === "wall" ? WALLS : m.w === "floor" ? FLOORS : LOOKS, x = own(T, m.i) ? T[m.i] : err("없는 소품이에요.");
      const had = m.w === "prop" ? c.looks.includes(m.i) : c.own.includes(m.i);
      if (!had) { needLv(s, x.lv || 1); spend(s, x.cost || 0); did(s, "decor"); log(s, who, "look", x.name, now); if (m.w === "prop") c.looks.push(m.i); else c.own.push(m.i); }
      if (m.w !== "prop") c[m.w] = m.i;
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
    /* ----- v6.10: 줍기 · 풍선 · 비 · 오늘의 선물 · 도장 · 과일나무 · 우리 집 · 놀이 ----- */
    pick(s, who, m, now) {
      const i = s.find.list.findIndex((f) => f.id === m.id); if (i < 0) err("이미 주웠어요.");
      const f = s.find.list.splice(i, 1)[0]; gain(s, f.k, 1); s.hearts += 1; did(s, "find"); log(s, who, "find", f.k, now);
    },
    // 선물 풍선: 가끔 농장 위로 지나감. 무엇이 들었는지는 열어 봐야 앎(s.won 에 적어 화면이 보여 줌)
    balloon(s, who, m, now) {
      if (now < s.bal) err("풍선이 아직 오지 않았어요.");
      s.bal = now + (90 + Math.floor(rnd(s) * 120)) * MIN; prize(s, who, now, "balloon");
    },
    // 오늘의 선물 상자: 사람마다 하루 한 번
    box(s, who, m, now) {
      if (!boxReady(s, who, now)) err("오늘 선물은 이미 열었어요.");
      s.box = s.box || ["", ""]; s.box[who] = day(now); prize(s, who, now, "box");
    },
    // 비가 오는 동안에는 자라는 작물 모두 둘이 함께 물 준 것으로
    rain(s, who, m, now) {
      if (weather(s, now) !== "rain") err("지금은 비가 오지 않아요.");
      let n = 0; s.plots.forEach((p) => { if (p && now < readyAt(p) && p.w.length < 2) { p.w = [0, 1]; n++; } });
      if (!n) err("이미 촉촉해요."); did(s, "rain", n);
    },
    ach(s, who, m, now) {
      const a = ACH.find((x) => x.k === m.a) || err("없는 도장이에요."), o = achOf(s, a);
      if (!o.ready) err("아직 조금 남았어요.");
      s.ach = s.ach || {}; s.ach[a.k] = o.t + 1; s.coins += ACH_PAY[o.t].coins; s.hearts += ACH_PAY[o.t].hearts; log(s, who, "ach", a.name, now);
    },
    // 과일나무 심기(id 가 있으면 옮기기)
    tree(s, who, m, now) {
      if (m.id) { const t = s.trees.find((x) => x.id === m.id) || err("나무가 보이지 않아요."); if (!canPlace(s, m.x, m.z, t.id)) err("여기에는 심을 수 없어요."); t.x = m.x; t.z = m.z; return; }
      const t = own(TREES, m.kind) ? TREES[m.kind] : err("없는 나무예요.");
      needLv(s, t.lv); if (s.trees.filter((x) => x.kind === m.kind).length >= t.max) err(`${t.name}는 ${t.max}그루까지 심을 수 있어요.`);
      if (!canPlace(s, m.x, m.z)) err("여기에는 심을 수 없어요.");
      spend(s, t.cost); s.trees.push({ id: "t" + s.n++, kind: m.kind, x: m.x, z: m.z, at: now }); did(s, "tree"); log(s, who, "tree", m.kind, now);
    },
    shake(s, who, m, now) {
      const t = s.trees.find((x) => x.id === m.id) || err("나무가 보이지 않아요.");
      if (now < treeAt(t)) err("아직 열매가 익는 중이에요.");
      t.at = now; gain(s, TREES[t.kind].fruit, TREES[t.kind].n); s.hearts += 2; did(s, "fruit", TREES[t.kind].n); log(s, who, "fruit", TREES[t.kind].fruit, now, TREES[t.kind].n);
    },
    // 가구 놓기: id 가 있으면 옮기기, 보관함에 있으면 그것부터, 없으면 삼
    furn(s, who, m, now) {
      const h = homeIn(s), r = (m.r | 0) & 3;
      if (m.id) { const f = h.f.find((x) => x.id === m.id) || err("가구가 보이지 않아요."); if (!canFurn(s, f.k, m.x, m.z, r, f.id)) err("여기에는 놓을 수 없어요."); f.x = m.x; f.z = m.z; f.r = r; return; }
      const x = own(FURN, m.f) ? FURN[m.f] : err("없는 가구예요.");
      if (h.f.length >= HOME_MAX) err("집이 가득 찼어요."); if (!canFurn(s, m.f, m.x, m.z, r)) err("여기에는 놓을 수 없어요.");
      if (h.box[m.f]) { if (!--h.box[m.f]) delete h.box[m.f]; }
      else { needLv(s, x.lv); if (!inSeason(x, now)) err("지금 계절에는 살 수 없어요."); spend(s, x.cost); did(s, "furn"); log(s, who, "furn", x.name, now); }
      h.f.push({ id: "h" + s.n++, k: m.f, x: m.x, z: m.z, r });
    },
    // 가구를 보관함으로(다시 놓을 때 값을 내지 않음)
    unfurn(s, who, m) {
      const h = homeIn(s), i = h.f.findIndex((x) => x.id === m.id); if (i < 0) err("가구가 보이지 않아요.");
      const k = h.f.splice(i, 1)[0].k; h.box[k] = (h.box[k] || 0) + 1;
    },
    paper(s, who, m, now) {
      const h = homeIn(s), T = m.w === "wall" ? WALLS : m.w === "floor" ? FLOORS : err("없는 것이에요."), x = own(T, m.i) ? T[m.i] : err("없는 것이에요.");
      if (!h.own.includes(m.i)) { spend(s, x.cost || 0); h.own.push(m.i); did(s, "furn"); log(s, who, "furn", x.name, now); }
      h[m.w] = m.i;
    },
    // 미니게임 한 판: n = 받은 개수. 하루 day 판까지 코인을 받음
    play(s, who, m, now) {
      const g = own(GAMES, m.g) ? GAMES[m.g] : err("없는 놀이예요."); needLv(s, g.lv);
      const d = day(now); if (!s.games || s.games.d !== d) s.games = { d, n: [0, 0] };
      const n = Math.max(0, Math.min(g.max, Math.floor(Number(m.n) || 0))), paid = s.games.n[who] < g.day;
      s.games.n[who]++; did(s, "game");
      if (paid) { s.coins += n; s.hearts += 1; } s.won = { t: now, who, by: "game", k: paid ? "coin" : "", n: paid ? n : 0 };
      log(s, who, "game", g.name, now);
    },
    note(s, who, m, now) {
      const t = String(m.t == null ? "" : m.t).trim().slice(0, NOTE_MAX);
      s.notes[who] = t ? { t, at: now } : null;
      if (t) { did(s, "note"); log(s, who, "note", "", now); }
    },
  };
  // 풍선 · 선물 상자에서 나오는 것
  function prize(s, who, now, by) {
    const lv = level(s), r = rnd(s); let k = "coin", n = 15 + lv * 4 + Math.floor(rnd(s) * 10);
    if (r > 0.55 && r <= 0.85) { const l = Object.keys(CROPS).filter((c) => CROPS[c].lv <= lv); k = l[Math.floor(rnd(s) * l.length)]; n = 3; gain(s, k, n); }
    else if (r > 0.85 && r <= 0.95) { k = "heart"; n = 3; s.hearts += n; }
    else { if (r > 0.95) n *= 4; s.coins += n; }
    s.won = { t: now, who, by, k, n }; did(s, by);
  }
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
    CROPS, CELLS, STARS, ANIMALS, GOODS, SHOPS, RECIPES, FISH, FISH_LV, FISH_DAY, DECO, NEIGHBORS, STORY, DISHES, GUESTS, REG, SEATS, PANS, LOOKS, WALLS, FLOORS, GOLD, EAT, FINDS, TREES, FRUITS, ACH, ACH_PAY, FURN, HOME, GAMES, weather, rainbow, treeAt, achOf, achReady, boxReady, gamesLeft, canFurn, rectOf, cozy, homeOf, portions, seatsNext, pansNext, cafeCap, charm, regOf, menuFor, billOf, MAIN, DAILY, LEVELS, FIELD, EDGE, RESERVED, NOTE_MAX, NAME_MAX,
    item, isNight, isBig, yieldOf, starsOf, beside, level, levelAt, nextLevel, unlocks, day, month, hour, readyAt, progress, giftAt, slots, expand, inSeason, has, count, mainQuest, storyStep, visitor, dailyN, fishFor, canPlace, newFarm, apply,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.JJ = root.JJ || {}; root.JJ.farmEngine = api; }
})(typeof window !== "undefined" ? window : this);
