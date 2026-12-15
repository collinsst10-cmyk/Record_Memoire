// 준비물 일러스트의 정적 카탈로그. 이미지 파일은 제작 후 별도로 추가한다.
JJ.packingIllustrations = (() => {
  const entries = [
    ["neck-pillow","목베개","기내용",["목쿠션","여행용 베개"]],
    ["eye-mask","안대","기내용",["수면안대"]],
    ["headphones","헤드폰","기내용",["헤드셋"]],
    ["earphones","이어폰","기내용",["에어팟","무선이어폰"]],
    ["power-bank","보조배터리","기내용",["휴대용 배터리","배터리팩"]],
    ["charging-cable","충전케이블","기내용",["충전선","USB케이블"]],
    ["charger","충전기","기내용",["휴대폰 충전기"]],
    ["tablet","태블릿","기내용",["아이패드","갤럭시탭"]],
    ["laptop","노트북","기내용",["랩탑","맥북"]],
    ["phone-stand","휴대폰 거치대","기내용",["스마트폰 거치대"]],
    ["book","책","기내용",["소설","읽을 책"]],
    ["pen","볼펜","기내용",["펜"]],
    ["memo-pad","메모장","기내용",["수첩"]],
    ["tissue","휴지","기내용",["티슈"]],
    ["wet-tissue","물티슈","기내용",["웻티슈"]],
    ["hand-sanitizer","손소독제","기내용",["손 세정제"]],
    ["cabin-slippers","기내용 슬리퍼","기내용",["실내화","실내슬리퍼"]],
    ["earplugs","귀마개","기내용",["소음방지 귀마개"]],
    ["blanket","담요","기내용",["무릎담요"]],
    ["passport-holder","여권지갑","기내용",["여권케이스"]],
    ["passport","여권","필수품",["passport"]],
    ["airplane-ticket","항공권","필수품",["비행기표","비행기 티켓"]],
    ["wallet","지갑","필수품",["월렛"]],
    ["credit-card","신용카드","필수품",["체크카드","해외결제카드"]],
    ["cash","현금","필수품",["외화","유로","달러"]],
    ["id-card","신분증","필수품",["주민등록증"]],
    ["travel-insurance","여행자보험","필수품",["보험증서"]],
    ["reservation-doc","예약서류","필수품",["예약확인서"]],
    ["hotel-voucher","숙소 바우처","필수품",["호텔바우처"]],
    ["sim-card","유심","필수품",["USIM","심카드"]],
    ["wifi-router","와이파이 도시락","필수품",["포켓와이파이"]],
    ["adapter","멀티 어댑터","필수품",["돼지코","변환플러그"]],
    ["lock","자물쇠","필수품",["캐리어 자물쇠"]],
    ["luggage-tag","캐리어 태그","필수품",["네임택"]],
    ["suitcase","캐리어","필수품",["여행용 캐리어"]],
    ["backpack","백팩","필수품",["배낭"]],
    ["cross-bag","크로스백","필수품",["숄더백"]],
    ["folding-bag","접이식 가방","필수품",["보조가방"]],
    ["itinerary","여행 일정표","필수품",["일정표"]],
    ["emergency-contact","비상연락처","필수품",["긴급연락처"]],
    ["smartphone","휴대폰","필수품",["스마트폰","아이폰"]],
    ["driver-license","운전면허증","필수품",["면허증"]],
    ["international-license","국제운전면허증","필수품",["국제면허증"]],
    ["passport-copy","여권 사본","필수품",["여권 복사본"]],
    ["visa","비자","필수품",["입국비자"]],
    ["transit-pass","교통패스","필수품",["교통카드"]],
    ["train-ticket","기차표","필수품",["열차표","기차 티켓"]],
    ["admission-ticket","입장권","필수품",["관람권"]],
    ["money-belt","복대","필수품",["소매치기 방지 복대"]],
    ["power-strip","멀티탭","필수품",["연장콘센트"]],
    ["toothbrush","칫솔","화장용품",[]],
    ["toothpaste","치약","화장용품",[]],
    ["floss","치실","화장용품",[]],
    ["mouthwash","가글","화장용품",["구강청결제"]],
    ["shampoo","샴푸","화장용품",[]],
    ["conditioner","린스","화장용품",["컨디셔너"]],
    ["body-wash","바디워시","화장용품",["샤워젤"]],
    ["soap","비누","화장용품",[]],
    ["cleansing-foam","클렌징폼","화장용품",["세안제","폼클렌징"]],
    ["cleansing-oil","클렌징오일","화장용품",[]],
    ["toner","토너","화장용품",["스킨"]],
    ["lotion","로션","화장용품",[]],
    ["face-cream","크림","화장용품",["보습크림","수분크림"]],
    ["sunscreen","선크림","화장용품",["썬크림","자외선 차단제"]],
    ["lip-balm","립밤","화장용품",[]],
    ["perfume","향수","화장용품",[]],
    ["deodorant","데오드란트","화장용품",["데오도란트"]],
    ["razor","면도기","화장용품",[]],
    ["shaving-foam","쉐이빙폼","화장용품",["면도폼"]],
    ["comb","빗","화장용품",["헤어브러시"]],
    ["hair-dryer","드라이기","화장용품",["헤어드라이어"]],
    ["hair-tie","머리끈","화장용품",["고무줄"]],
    ["cotton-pad","화장솜","화장용품",[]],
    ["cotton-swab","면봉","화장용품",[]],
    ["foundation","파운데이션","화장용품",["쿠션팩트"]],
    ["lipstick","립스틱","화장용품",["틴트"]],
    ["mirror","손거울","화장용품",["휴대용 거울"]],
    ["cosmetic-pouch","화장품 파우치","화장용품",[]],
    ["contact-lens","콘택트렌즈","화장용품",["렌즈"]],
    ["lens-solution","렌즈 세척액","화장용품",["렌즈용액"]],
    ["medicine-pouch","상비약 파우치","의약품",["비상약 파우치"]],
    ["painkiller","진통제","의약품",[]],
    ["cold-medicine","감기약","의약품",[]],
    ["digestive-medicine","소화제","의약품",[]],
    ["anti-diarrheal","지사제","의약품",["설사약"]],
    ["motion-sickness","멀미약","의약품",[]],
    ["allergy-medicine","알레르기약","의약품",[]],
    ["prescription","처방약","의약품",["복용약"]],
    ["vitamin","비타민","의약품",[]],
    ["bandage","밴드","의약품",["반창고"]],
    ["disinfectant","소독약","의약품",[]],
    ["ointment","연고","의약품",[]],
    ["thermometer","체온계","의약품",[]],
    ["face-mask","마스크","의약품",[]],
    ["nasal-spray","코 스프레이","의약품",[]],
    ["eye-drops","안약","의약품",[]],
    ["mosquito-repellent","모기기피제","의약품",["벌레퇴치제"]],
    ["itch-cream","벌레물림약","의약품",[]],
    ["compression-patch","파스","의약품",[]],
    ["gauze","거즈","의약품",[]],
    ["t-shirt","반팔티","의류",["티셔츠"]],
    ["long-sleeve","긴팔티","의류",["긴팔옷"]],
    ["shirt","셔츠","의류",[]],
    ["blouse","블라우스","의류",[]],
    ["knitwear","니트","의류",["스웨터"]],
    ["hoodie","후드티","의류",[]],
    ["jacket","재킷","의류",["자켓"]],
    ["coat","코트","의류",[]],
    ["windbreaker","바람막이","의류",[]],
    ["cardigan","가디건","의류",[]],
    ["pants","긴바지","의류",["바지"]],
    ["shorts","반바지","의류",[]],
    ["skirt","치마","의류",["스커트"]],
    ["onepiece","원피스","의류",[]],
    ["pajamas","잠옷","의류",[]],
    ["underwear","속옷","의류",["팬티"]],
    ["bra","브라","의류",[]],
    ["socks","양말","의류",[]],
    ["compression-socks","압박양말","의류",[]],
    ["scarf","스카프","의류",["목도리"]],
    ["hat","모자","의류",[]],
    ["cap","볼캡","의류",["캡모자"]],
    ["beanie","비니","의류",[]],
    ["sunglasses","선글라스","의류",["썬글라스"]],
    ["swimsuit","수영복","의류",[]],
    ["rashguard","래시가드","의류",["래쉬가드"]],
    ["beach-robe","비치가운","의류",[]],
    ["sneakers","운동화","의류",[]],
    ["sandals","샌들","의류",[]],
    ["outdoor-slippers","슬리퍼","의류",[]],
    ["dress-shoes","구두","의류",[]],
    ["room-socks","수면양말","의류",[]],
    ["laundry-bag","세탁망","의류",[]],
    ["clothes-pouch","의류 파우치","의류",["패킹큐브"]],
    ["raincoat","우비","의류",[]],
    ["gloves","장갑","의류",[]],
    ["thermal-innerwear","내복","의류",["히트텍"]],
    ["belt","벨트","의류",["허리띠"]],
    ["hairband","헤어밴드","의류",[]],
    ["jewelry-pouch","액세서리 파우치","의류",[]],
    ["instant-rice","즉석밥","식용품",["햇반"]],
    ["ramen-cup","컵라면","식용품",[]],
    ["snacks","과자","식용품",["스낵"]],
    ["candy","사탕","식용품",[]],
    ["jelly","젤리","식용품",[]],
    ["chocolate","초콜릿","식용품",[]],
    ["nuts","견과류","식용품",[]],
    ["protein-bar","에너지바","식용품",["프로틴바"]],
    ["coffee-mix","커피","식용품",["커피믹스"]],
    ["tea-bag","차","식용품",["티백"]],
    ["tumbler","텀블러","식용품",[]],
    ["water-bottle","생수","식용품",["생수병","물병"]],
    ["fork-spoon-set","수저세트","식용품",[]],
    ["portable-cup","휴대용 컵","식용품",[]],
    ["instant-soup","즉석수프","식용품",["스프"]],
    ["kimchi-pack","김치","식용품",[]],
    ["gochujang","고추장","식용품",[]],
    ["seaweed","김","식용품",["도시락김"]],
    ["chopsticks","휴대용 젓가락","식용품",[]],
    ["supplements","영양제","식용품",["건강보조제"]],
    ["camera","카메라","기타",[]],
    ["tripod","삼각대","기타",[]],
    ["selfie-stick","셀카봉","기타",[]],
    ["memory-card","메모리카드","기타",["SD카드"]],
    ["battery-extra","여분 배터리","기타",[]],
    ["umbrella","우산","기타",[]],
    ["folding-umbrella","접이식 우산","기타",[]],
    ["travel-pouch","멀티 파우치","기타",[]],
    ["ziplock","지퍼백","기타",[]],
    ["laundry-detergent","여행용 세제","기타",[]],
    ["towel","수건","기타",["타월"]],
    ["beach-towel","비치타월","기타",[]],
    ["sewing-kit","바느질 세트","기타",[]],
    ["mini-fan","손선풍기","기타",["휴대용 선풍기"]],
    ["flashlight","손전등","기타",[]],
    ["notebook-travel","여행노트","기타",["여행 다이어리"]],
    ["guidebook","가이드북","기타",[]],
    ["map","지도","기타",[]],
    ["eco-bag","에코백","기타",["장바구니"]],
    ["gift-pouch","선물 파우치","기타",[]],
    ["nail-clipper","손톱깎이","기타",[]],
    ["hair-straightener","고데기","기타",[]],
    ["lint-remover","보풀제거기","기타",[]],
    ["travel-hanger","휴대용 옷걸이","기타",[]],
    ["compression-bag","압축팩","기타",[]],
    ["luggage-scale","캐리어 저울","기타",[]],
    ["suitcase-cover","캐리어 커버","기타",[]],
    ["camera-bag","카메라 가방","기타",[]],
    ["camera-film","필름","기타",[]],
    ["film-camera","필름카메라","기타",[]],
    ["instant-camera","폴라로이드","기타",[]],
    ["bluetooth-speaker","블루투스 스피커","기타",[]],
    ["smartwatch","스마트워치","기타",["애플워치"]],
    ["glasses","안경","기타",[]],
    ["glasses-case","안경케이스","기타",[]],
    ["waterproof-phone-case","휴대폰 방수팩","기타",[]],
    ["raincoat-pouch","우비 파우치","기타",[]],
    ["handkerchief","손수건","기타",[]],
    ["ring","반지","기타",[]],
    ["necklace","목걸이","기타",[]]
  ].map(([key, label, category, aliases]) => ({
    key, label, category, aliases, image: key + ".webp", keywords: [label, key.replaceAll("-", " "), key]
  }));
  const normalize = (text) => String(text ?? "").normalize("NFKC").toLowerCase().trim().replace(/\s+/g, "");
  const index = entries.map((entry) => ({
    entry,
    label: normalize(entry.label),
    words: [...new Set([...entry.keywords, ...entry.aliases].map(normalize))]
  }));
  function match(name, category) {
    const input = normalize(name);
    if (!input) return null;
    const term = input.replace(/\d+(?:개|장|벌|켤레|병|통|세트|팩|권|쌍|pcs?)?$/, "");
    let best = null, score = 0;
    for (const item of index) {
      const exact = item.label === input ? 400 : item.words.includes(input) ? 300 : 0;
      const quantity = term && term !== input && item.words.includes(term) ? 200 : 0;
      const compound = item.words.reduce((max, word) =>
        word.length >= 3 && input.includes(word) ? Math.max(max, word.length) : max, 0);
      const rank = Math.max(exact, quantity, compound);
      if (rank && (rank > score || (rank === score && item.entry.category === category && best.category !== category))) {
        best = item.entry;
        score = rank;
      }
    }
    return best;
  }
  // 아틀라스의 각 칸과 준비물 식별자를 연결한다. 배열 순서는 왼쪽에서 오른쪽, 위에서 아래다.
  const atlasKeys = [
    "passport", "neck-pillow", "power-bank", "sunscreen",
    "toothbrush", "sunglasses", "suitcase", "earphones",
    "adapter", "camera", "folding-umbrella", "socks",
    "toothpaste", "water-bottle", "headphones", "t-shirt"
  ];
  const artworkByKey = new Map();
  const atlases = [
    ["packing-stickers.webp", atlasKeys],
    ["packing-stickers-02.webp", [
      "eye-mask", "charging-cable", "charger", "tablet",
      "laptop", "phone-stand", "book", "pen",
      "memo-pad", "tissue", "wet-tissue", "hand-sanitizer",
      "cabin-slippers", "earplugs", "blanket", "passport-holder"
    ]],
    ["packing-stickers-03.webp", [
      "airplane-ticket", "wallet", "credit-card", "cash",
      "id-card", "travel-insurance", "reservation-doc", "hotel-voucher",
      "sim-card", "wifi-router", "lock", "luggage-tag",
      "backpack", "cross-bag", "folding-bag", "itinerary"
    ]],
    ["packing-stickers-04.webp", [
      "emergency-contact", "smartphone", "driver-license", "international-license",
      "passport-copy", "visa", "transit-pass", "train-ticket",
      "admission-ticket", "money-belt", "power-strip", "floss",
      "mouthwash", "shampoo", "conditioner", "body-wash"
    ]],
    ["packing-stickers-05.webp", [
      "soap", "cleansing-foam", "cleansing-oil", "toner",
      "lotion", "face-cream", "lip-balm", "perfume",
      "deodorant", "razor", "shaving-foam", "comb",
      "hair-dryer", "hair-tie", "cotton-pad", "cotton-swab"
    ]],
    ["packing-stickers-06.webp", [
      "foundation", "lipstick", "mirror", "cosmetic-pouch",
      "contact-lens", "lens-solution", "medicine-pouch", "painkiller",
      "cold-medicine", "digestive-medicine", "anti-diarrheal", "motion-sickness",
      "allergy-medicine", "prescription", "vitamin", "bandage"
    ]],
    ["packing-stickers-07.webp", [
      "disinfectant", "ointment", "thermometer", "face-mask",
      "nasal-spray", "eye-drops", "mosquito-repellent", "itch-cream",
      "compression-patch", "gauze", "long-sleeve", "shirt",
      "blouse", "knitwear", "hoodie", "jacket"
    ]],
    ["packing-stickers-08.webp", [
      "coat", "windbreaker", "cardigan", "pants",
      "shorts", "skirt", "onepiece", "pajamas",
      "underwear", "bra", "compression-socks", "scarf",
      "hat", "cap", "beanie", "swimsuit"
    ]],
    ["packing-stickers-09.webp", [
      "rashguard", "beach-robe", "sneakers", "sandals",
      "outdoor-slippers", "dress-shoes", "room-socks", "laundry-bag",
      "clothes-pouch", "raincoat", "gloves", "thermal-innerwear",
      "belt", "hairband", "jewelry-pouch", "instant-rice"
    ]],
    ["packing-stickers-10.webp", [
      "ramen-cup", "snacks", "candy", "jelly",
      "chocolate", "nuts", "protein-bar", "coffee-mix",
      "tea-bag", "tumbler", "fork-spoon-set", "portable-cup",
      "instant-soup", "kimchi-pack", "gochujang", "seaweed"
    ]],
    ["packing-stickers-11.webp", [
      "chopsticks", "supplements", "tripod", "selfie-stick",
      "memory-card", "battery-extra", "umbrella", "travel-pouch",
      "ziplock", "laundry-detergent", "towel", "beach-towel",
      "sewing-kit", "mini-fan", "flashlight", "notebook-travel"
    ]],
    ["packing-stickers-12.webp", [
      "guidebook", "map", "eco-bag", "gift-pouch",
      "nail-clipper", "hair-straightener", "lint-remover", "travel-hanger",
      "compression-bag", "luggage-scale", "suitcase-cover", "camera-bag",
      "camera-film", "film-camera", "instant-camera", "bluetooth-speaker"
    ]],
    ["packing-stickers-13.webp", [
      "smartwatch", "glasses", "glasses-case", "waterproof-phone-case",
      "raincoat-pouch", "handkerchief", "ring", "necklace"
    ]]
  ];
  for (const [file, keys] of atlases) {
    keys.forEach((key, position) => artworkByKey.set(key, { file, column: position % 4, row: Math.floor(position / 4) }));
  }

  function imageFor(entry) {
    return artworkByKey.get(entry?.key) || null;
  }
  function exactName(name, category) {
    const input = normalize(name);
    return index.find((item) => item.label === input)?.entry
      || index.find((item) => item.entry.category === category && item.words.includes(input))?.entry
      || index.find((item) => item.words.includes(input))?.entry || null;
  }

  function suggest(name, category) {
    const input = normalize(name);
    if (!input) return [];
    return index.map((item) => {
      const rank = item.label === input ? 5 : item.words.includes(input) ? 4
        : item.label.startsWith(input) ? 3 : item.words.some((word) => word.startsWith(input)) ? 2
        : item.words.some((word) => word.includes(input)) ? 1 : 0;
      return { entry: item.entry, score: rank ? rank * 2 + Number(item.entry.category === category) : 0 };
    }).filter((item) => item.score).sort((a, b) => b.score - a.score).slice(0, 6).map((item) => item.entry);
  }
  return { entries, match, imageFor, exactName, suggest };
})();

