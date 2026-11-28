/**
 * 신혼여행 최초 데이터 — 구글 스프레드시트 「신혼여행」 탭(gid 1203627778)을 구조화한 것
 * ---------------------------------------------------------
 * - 원본: https://docs.google.com/spreadsheets/d/1c7jFDOK8J1r7AcyiKC7xz1uxE_nHVNgxbyJJ9Ggv6ZI (읽기만, 수정하지 않음)
 * - 시트에 없는 정보는 만들지 않음. 결제 · 예약 상태는 모두 "unknown"(미확인).
 * - 세부 설명 · 비고는 detail / note 에 원문 그대로 보존 (줄바꿈 포함).
 * - 서버(travelSeed)는 같은 여행이 이미 있으면 아무것도 하지 않음 → 중복 이전 · 덮어쓰기 방지.
 * - 도시별 체류 기간 · 숙박 일수는 사용자 지시서(2026-11-28)와 시트의 숙소 항목이 일치.
 */
window.JJ = window.JJ || {};

JJ.travelSeed = (function () {
  const SOURCE = { sheet: "1c7jFDOK8J1r7AcyiKC7xz1uxE_nHVNgxbyJJ9Ggv6ZI", gid: "1203627778", version: 1 };

  // 쉼표로 나열된 항목을 하나씩 (괄호 안 쉼표는 나누지 않음)
  function splitList(text, sep) {
    const out = []; let cur = ""; let depth = 0;
    for (const ch of String(text)) {
      if ("([".includes(ch)) depth++;
      if (")]".includes(ch)) depth = Math.max(0, depth - 1);
      if (sep.includes(ch) && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
    }
    out.push(cur);
    return out.map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  }

  /* ---------- 1. 비용 및 세부내용 (금액은 모두 원화 예상 금액) ---------- */
  const budget = [
    ["b01", "항공권", "아시아나", 4649400, "출국[07:00(일)~08:05(일), 10:05(일)~17:20(일)]\n귀국[20:50(금)~16:20(토), 18:25(토)~19:35(토)]\n- 기내식 2회 제공, 간식 O, 생수 많이 챙기기\n- 귀국_엑스트라 레그룸(\n- 귀국시 sala joan miro 라운지 이용(뷔페, 샤워, 4시간 이용)", ""],
    ["b02", "교통", "TGV기차", 840000, "- 파리 리옹역 ~ 바르셀로나 산츠역(7시간 소요_06:42~13:31)", "1등석"],
    ["b03", "교통", "IRYO기차", 994000, "- 바르셀로나 산츠역 ~ 세비야 산타 후스타역(6시간 소요)\n  *바르셀로나 → 세비야_08:45~15:04\n  *세비야 → 바르셀로나_06:54~13:24\n- 스페인역은 짐검사 필수, 식사제공(intinita Bistro 좌석)", ""],
    ["b04", "교통", "우버/볼트", 100000, "예비비", ""],
    ["b05", "교통", "나비고", 120000, "- 아이폰 지갑에서 구매 or IDF Mocilities 어플 이용, (32.4 €)\n- Navigo 7-Day Pass(주간권): 무제한, 공항 이동 O, 월요일부터 카운트", ""],
    ["b06", "교통", "T-Familiar", 50000, "- 바르셀로나 교통권(8회), zone 1 선택, 다인용\n- 12.55 €+카드 발급수수료 1€", ""],
    ["b07", "교통", "몬세라트", 100000, "- 몬세라트 왕복 교통(R5 기차 왕복 25€ + 산악열차 29€ = 54 €)", ""],
    ["b08", "교통", "세비야 교통", 50000, "- 세비야는 1회권/1일권 등 자동판매기 구매 or 지하철만 타면 트래블월렛", ""],
    ["b09", "숙소", "파리", 1787936, "16일(일) ~ 22일(토)_6박 / 루브르박물관 근처(교통권 좋음)", ""],
    ["b10", "숙소", "바르셀로나", 1292978, "22일(토) ~ 25일(화)_3박", "관광세 1박당 7유로*2인"],
    ["b11", "숙소", "세비야", 445883, "25일(화) ~ 28일(금)_3박", ""],
    ["b12", "관광 및 티켓", "뮤지엄패스", 400000, "- 루브르 박물관, 오르세 미술관, 베르사유 궁전 등 각종 관광지\n- 4일권(20만원*2인)", ""],
    ["b13", "관광 및 티켓", "지베르니 & 몽생미셸", 584000, "고흐마을-지베르니-몽생미셸\n지베르니 입장료(13.5€*2인), 몽생미셸 입장료(16€*2인)", "숙소무료샌딩"],
    ["b14", "관광 및 티켓", "가우디 코스", 250000, "- 구엘공원(36€), 까사바트요(58€), 사그라다  파밀리아(52€) = 146€", "사전예약 필수"],
    ["b15", "관광 및 티켓", "몬세라트", 80000, "- 통합권(30€) / 개별권(검은 성모상 22€ + 소년합창단 22€ = 44€)\n- 통합권 구매시, 검은 성모상은 15:30 관람", ""],
    ["b16", "관광 및 티켓", "세비야", 100000, "- 알카사르(53,000원_한달 전 사전예약)\n- 대성당(45,000원_한달 전 사전예약)", ""],
    // 시트의 「식비 및 쇼핑 (+예비비)」 한 줄 — 나누지 않고 그대로 (분류는 식비)
    ["b17", "식비", "식비 및 쇼핑 (+예비비)", 4000000, "", "시트 원문: 식비 및 쇼핑 (+예비비)"],
  ].map(([id, category, title, estimate, detail, note], i) => ({
    id, order: i + 1, category, title, currency: "KRW", estimate, foreignAmount: null, fxRate: null,
    actual: null, payer: "", status: "unknown", paidAt: "", detail, note, source: "sheet",
  }));
  // 시트에 적힌 합계 (세부 합계와 비교용)
  const sheetTotals = { subtotal: 11844197, foodShopping: 4000000, total: 15844197 };

  /* ---------- 2. 대충 짜보는 일정표 (14일) ---------- */
  const plan = [
    ["16", "일", "파리", "파리", "샤를 드 골 공항 도착-숙소-센 강 산책"],
    ["17", "월", "파리", "", "지베르니+몽생미셸 당일투어"],
    ["18", "화", "파리", "", "늦잠-점심-오르세미술관-카페-개선문(노을)"],
    ["19", "수", "파리", "", "베르사유 궁전[월 휴무]-에펠탑&마르스광장(노을 피크닉)"],
    ["20", "목", "파리", "", "루브르박물관[화 휴무]-생트샤펠&노트르담 대성당-센 강"],
    ["21", "금", "파리", "", "몽마르뜨(대성당, 사랑해벽, 점심&카페)-오랑주리(뛸르리 정원)\n-마레지구(유동적이게)-루브르 뷰 식당(19시)"],
    ["22", "토", "바르셀로나", "파리/스페인", "파리 → 바르셀로나(7시간 06:42~13:31), 숙소 짐보관\n람블라스 거리-바르셀로나 대성당-개선문-시우타데야 공원"],
    ["23", "일", "바르셀로나", "스페인", "웨딩스냅-가우디투어(까사바뜨요-구엘공원-사그라다  파밀리아-그리시아 거리)-몬주익 마법의 분수"],
    ["24", "월", "바르셀로나", "", "몬세라트 수도원"],
    ["25", "화", "세비야", "", "바르셀로나 → 세비야(6시간 08:45~15:04), 숙소이동\n이사벨 2세 다리-스페인 광장(노을&야경)"],
    ["26", "수", "세비야", "", "알카사르 궁전-메트로폴 파라솔(노을보기)"],
    ["27", "목", "세비야", "", "세비야 대성당-히랄다 탑-마리아 루이사 공원-스페인 광장(야경) "],
    ["28", "금", "바르셀로나", "", "세비야 → 바르셀로나(6시간 06:54~13:24), 바르셀로나 공항"],
    ["29", "토", "한국", "한국", "한국 도착(19:35)-집으로!"],
  ];
  // 날짜별 원문 한 줄은 days[].source 에 그대로 보존 (country 는 시트의 「국가」 칸, 빈 칸은 위 칸과 같음)
  const days = plan.map(([d, wd, city, country, text], i) => ({
    id: `d-05${d}`, date: `2027-05-${d}`, weekday: wd, dayN: i + 1, city, country, source: text, order: i + 1,
  }));
  // 「-」 · 「,」 · 줄바꿈으로 이어진 일정을 하나씩 (괄호 안은 나누지 않음, 글자는 바꾸지 않음), 시간은 미정
  const schedule = [];
  plan.forEach(([d, , city, , text]) => {
    const parts = splitList(text, "-,\n");
    parts.forEach((title, j) => schedule.push({
      id: `s-05${d}-${j + 1}`, date: `2027-05-${d}`, city, order: j + 1, title,
      start: "", end: "", place: "", placeId: "", duration: "", memo: "", transportId: "", bookingId: "", source: "sheet",
    }));
  });
  // 이동 일정은 교통과 연결
  const link = (id, tid) => { const s = schedule.find((x) => x.id === id); if (s) s.transportId = tid; };
  link("s-0522-1", "t-tgv"); link("s-0525-1", "t-iryo1"); link("s-0528-1", "t-iryo2");

  /* ---------- 3. 이동 경로 및 방법 + 비용 표의 교통 설명 ---------- */
  const transport = [
    { id: "t-flight-out", kind: "flight", title: "아시아나 출국", from: "인천", to: "파리", date: "2027-05-16", depTime: "07:00", arrDate: "2027-05-16", arrTime: "17:20", carrier: "아시아나", duration: "", seat: "", budgetId: "b01", detail: "출국[07:00(일)~08:05(일), 10:05(일)~17:20(일)]\n- 기내식 2회 제공, 간식 O, 생수 많이 챙기기", caution: "", link: "" },
    { id: "t-flight-in", kind: "flight", title: "아시아나 귀국", from: "바르셀로나", to: "인천", date: "2027-05-28", depTime: "20:50", arrDate: "2027-05-29", arrTime: "19:35", carrier: "아시아나", duration: "", seat: "", budgetId: "b01", detail: "귀국[20:50(금)~16:20(토), 18:25(토)~19:35(토)]\n- 귀국_엑스트라 레그룸(\n- 귀국시 sala joan miro 라운지 이용(뷔페, 샤워, 4시간 이용)", caution: "", link: "" },
    { id: "t-tgv", kind: "train", title: "TGV", from: "파리 리옹역", to: "바르셀로나 산츠역", date: "2027-05-22", depTime: "06:42", arrDate: "2027-05-22", arrTime: "13:31", carrier: "TGV", duration: "7시간", seat: "1등석", budgetId: "b02", detail: "- 파리 리옹역 ~ 바르셀로나 산츠역(7시간 소요_06:42~13:31)", caution: "", link: "" },
    { id: "t-iryo1", kind: "train", title: "IRYO", from: "바르셀로나 산츠역", to: "세비야 산타 후스타역", date: "2027-05-25", depTime: "08:45", arrDate: "2027-05-25", arrTime: "15:04", carrier: "IRYO", duration: "6시간", seat: "", budgetId: "b03", detail: "*바르셀로나 → 세비야_08:45~15:04\n- 식사제공(intinita Bistro 좌석)", caution: "스페인역은 짐검사 필수", link: "" },
    { id: "t-iryo2", kind: "train", title: "IRYO", from: "세비야 산타 후스타역", to: "바르셀로나 산츠역", date: "2027-05-28", depTime: "06:54", arrDate: "2027-05-28", arrTime: "13:24", carrier: "IRYO", duration: "6시간", seat: "", budgetId: "b03", detail: "*세비야 → 바르셀로나_06:54~13:24\n- 식사제공(intinita Bistro 좌석)", caution: "스페인역은 짐검사 필수", link: "" },
    { id: "t-navigo", kind: "pass", title: "나비고", city: "파리", budgetId: "b05", detail: "- 아이폰 지갑에서 구매 or IDF Mocilities 어플 이용, (32.4 €)\n- Navigo 7-Day Pass(주간권): 무제한, 공항 이동 O, 월요일부터 카운트", caution: "", link: "" },
    { id: "t-tfamiliar", kind: "pass", title: "T-Familiar", city: "바르셀로나", budgetId: "b06", detail: "- 바르셀로나 교통권(8회), zone 1 선택, 다인용\n- 12.55 €+카드 발급수수료 1€", caution: "", link: "" },
    { id: "t-sevilla", kind: "pass", title: "세비야 교통", city: "세비야", budgetId: "b08", detail: "- 세비야는 1회권/1일권 등 자동판매기 구매 or 지하철만 타면 트래블월렛", caution: "", link: "" },
    { id: "t-uber", kind: "local", title: "우버/볼트", city: "", budgetId: "b04", detail: "예비비", caution: "", link: "" },
    { id: "t-r01", kind: "route", title: "", from: "파리 공항", to: "파리 시내", duration: "4~50분", detail: "- 샤를드골 공항  → 파리 시내 (RER B선 추천_40분 이내)\n  1터미널에서 CDGVAL 타고 3터미널에서 하차 후 탑승\n- 한인택시(사전예약가능, 비쌈)", caution: "", link: "" },
    { id: "t-r02", kind: "route", title: "", from: "숙소", to: "베르사유 궁전", duration: "1시간 10분", detail: "", caution: "", link: "" },
    { id: "t-r03", kind: "route", title: "", from: "숙소", to: "바르셀로나", duration: "", detail: "", caution: "", link: "" },
    { id: "t-r04", kind: "route", title: "", from: "바르셀로나 산츠역", to: "스페인 시내", duration: "", detail: "", caution: "", link: "" },
    { id: "t-r05", kind: "route", title: "", from: "바르셀로나 에스파냐역", to: "몬세라트", duration: "", budgetId: "b07", detail: "- FGC R5 기차 탑승(연두색 마크_배차 간격 1시간)\n- 케이블카(Montserrat aeri역에서 환승_5분 소요)\n- 산악열차(Monistrol de Mintserrat_5분 소요), 올라갈때 왼쪽좌석이 풍경 좋음", caution: "", link: "" },
    { id: "t-r06", kind: "route", title: "", from: "바르셀로나 산츠역", to: "세비야 산타 후스타", duration: "", detail: "", caution: "", link: "" },
    { id: "t-r07", kind: "route", title: "", from: "바르셀로나 산츠역", to: "스페인 공항", duration: "", detail: "", caution: "", link: "" },
  ].map((t, i) => ({ order: i + 1, source: "sheet", ...t }));

  /* ---------- 4. 준비물 (쉼표 나열 → 하나씩) ---------- */
  const packingSrc = [
    ["기내용", "원타임 클리너 칫솔, 인공눈물, 티슈, 생수, 미스트, 선크림, 립밤, 휴족시간(+압박스타킹), 핸드크림,\n목베개, 겉옷, 보조배터리(+절연테이프), 충전기, 가습마스크"],
    ["필수품", "여권, 신분증, 마스터카드, 트래블카드, 현금(조금), 충전기, 보조배터리, 손목스트랩(도난방지)"],
    ["화장용품", "칫솔, 치약, 치실, 치간칫솔, 가글포, 클렌징폼, 클렌징티슈, 교정세척폼, 설화수샘플(스킨로션), 수분크림, 선크림, 선스틱, 파운데이션(+쿠션), 아이브로우, 아이섀도우, 블러셔, 기름종이, 틴트, 립밤, 마스크팩, 미스트, 헤어에센스, 헤어오일, 샴푸, 트리트먼트, 바디워시, 바디타올, 바디로션, 여유분 수건, 손톱깎이, 눈썹칼, 면봉, 인공눈물, 핸드크림, 향수, 렌즈식염수, 빗, 샤워필터기, 헤어롤, 거울"],
    ["의약품", "타이레놀, 파브론골드, 비타민C, 락토핏, 질유산균, 철분제, 연고, 밴드, 비염스프레이, 버물리, 베드버그 퇴치"],
    ["의류", "속옷, 옷, 겉옷, 신발, 슬리퍼, 모자, 선글라스, 렌즈, 안경, 양말, 세탁용 세제(+섬유유연제)"],
    ["식용품", "신라면(봉지라면), 진라면 스프스틱, 진미채볶음(여행용), 햇반, 계란국 블럭, 버거킹 감자양념스프, 포켓 일회용장갑, 일회용수저, 지퍼백"],
    ["기타", "책, 접이우산, 드라이기"],
  ];
  const PACK_CATS = packingSrc.map(([c]) => c);
  const packing = [];
  packingSrc.forEach(([category, text], ci) => {
    splitList(text.replace(/\n/g, " "), ",").forEach((name, j) => packing.push({
      id: `pk-${ci + 1}-${String(j + 1).padStart(2, "0")}`, category, order: j + 1, name, qty: "", owner: "", packed: false, memo: "", source: "sheet",
    }));
  });

  /* ---------- 4-1. 장바구니 ---------- */
  const cart = [
    ["여권지갑", 58000, "에가든 트래블러 pro 여행용 여권지갑(RFID 차단)"],
    ["압축파우치+워시백", 117000, "브랜든 여행 압축파우치세트(S+S+M+M+L)"],
    ["멀티탭 어댑터", 43800, "주파집 여행용 멀티탭 어댑터 컴팩트 1.8m, 옐로우"],
    ["화장대 거울", 29060, "(쿠팡) NURFIVIO LED 화장대거울 접이식"],
    ["지퍼 잠금고리", 6800, "(쿠팡) 도나토르 도난방지 양방향 S자형 지퍼 잠금고리"],
    ["캐리어 잠금장치", 7980, "(쿠팡) 랑고 캐리어 잠금장치 TSA 자물쇠+와이어세트"],
    ["접이식 슬리퍼", 9780, "(쿠팡) 티엔티트래블기어 남녀공용 접이식 슬리퍼_2"],
    ["샤워필터기", null, ""],
    ["가글포", null, ""],
    ["가습마스크", null, ""],
    ["목베개", null, ""],
    ["한식", null, "신라면(봉지라면), 짜파게티 범벅, 사리곰탕, 진라면 스프스틱, 김자반, 진미채볶음, 미역국블럭, 계란국블럭, 햇반, 버거킹 감자양념스프"],
    ["생필품", null, "포켓 일회용장갑, 일회용수저, 지퍼백"],
  ].map(([name, estimate, memo], i) => ({
    id: `c-${String(i + 1).padStart(2, "0")}`, order: i + 1, name, estimate, actual: null, link: "", owner: "",
    bought: false, memo, detail: "", photo: null, packingId: "", budgetId: "", source: "sheet",
  }));

  /* ---------- 개요 ---------- */
  const info = {
    title: "신혼여행",
    destination: "프랑스&바르셀로나",
    start: "2027-05-16",
    end: "2027-05-29",
    route: ["집", "인천", "파리", "바르셀로나", "세비야", "바르셀로나", "인천", "집"],
    cities: [
      { id: "paris", name: "파리", start: "2027-05-16", end: "2027-05-22", nights: 6, photo: null },
      { id: "barcelona", name: "바르셀로나", start: "2027-05-22", end: "2027-05-25", nights: 3, photo: null },
      { id: "sevilla", name: "세비야", start: "2027-05-25", end: "2027-05-28", nights: 3, photo: null },
    ],
    budgetLimit: null, // 전체 여행 예산 — 시트에 없음 (사용자가 입력)
    packCategories: PACK_CATS,
    sheetTotals,
    seed: SOURCE,
  };

  function honeymoon() {
    // 매번 새 사본 (원본 상수가 바뀌지 않게)
    return JSON.parse(JSON.stringify({
      id: "honeymoon", kind: "honeymoon", info,
      items: { days, schedule, transport, budget, packing, cart, tasks: [], places: [], bookings: [], notes: [] },
    }));
  }

  return { honeymoon, SOURCE };
})();
