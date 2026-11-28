/**
 * 항공사 목록 — 예산관리 › 경비 계획 › 항공권의 「항공사」 자동 추천용 (2026-11-29)
 * [IATA 코드, 한글 이름, 영문 이름]. 한국 출발 · 신혼여행에서 자주 쓰는 항공사 위주 — 없는 항공사는 직접 입력하면 됨
 * 로고: pics.avs.io (무료 공개 이미지 · 키 없음, 주소에 IATA 코드만 들어감). 못 불러오면 코드 글자로 대신 표시
 */
window.JJ = window.JJ || {};

JJ.airlines = (function () {
  const LIST = [
    // 한국
    ["KE", "대한항공", "Korean Air"], ["OZ", "아시아나항공", "Asiana Airlines"], ["7C", "제주항공", "Jeju Air"], ["LJ", "진에어", "Jin Air"],
    ["TW", "티웨이항공", "T'way Air"], ["BX", "에어부산", "Air Busan"], ["RS", "에어서울", "Air Seoul"], ["ZE", "이스타항공", "Eastar Jet"],
    ["YP", "에어프레미아", "Air Premia"], ["RF", "에어로케이", "Aero K"],
    // 일본 · 중화권 · 몽골
    ["JL", "일본항공", "Japan Airlines"], ["NH", "전일본공수(ANA)", "All Nippon Airways"], ["MM", "피치항공", "Peach Aviation"], ["ZG", "집에어 도쿄", "ZIPAIR Tokyo"],
    ["CX", "캐세이퍼시픽", "Cathay Pacific"], ["HX", "홍콩항공", "Hong Kong Airlines"], ["UO", "홍콩익스프레스", "HK Express"], ["NX", "에어마카오", "Air Macau"],
    ["CI", "중화항공", "China Airlines"], ["BR", "에바항공", "EVA Air"], ["JX", "스타럭스항공", "STARLUX Airlines"],
    ["CA", "중국국제항공", "Air China"], ["MU", "중국동방항공", "China Eastern Airlines"], ["CZ", "중국남방항공", "China Southern Airlines"], ["OM", "몽골항공", "MIAT Mongolian Airlines"],
    // 동남아 · 남아시아
    ["SQ", "싱가포르항공", "Singapore Airlines"], ["TR", "스쿠트", "Scoot"], ["TG", "타이항공", "Thai Airways"], ["VN", "베트남항공", "Vietnam Airlines"],
    ["VJ", "비엣젯항공", "VietJet Air"], ["QH", "뱀부항공", "Bamboo Airways"], ["PR", "필리핀항공", "Philippine Airlines"], ["5J", "세부퍼시픽", "Cebu Pacific"],
    ["MH", "말레이시아항공", "Malaysia Airlines"], ["AK", "에어아시아", "AirAsia"], ["D7", "에어아시아 X", "AirAsia X"], ["GA", "가루다인도네시아", "Garuda Indonesia"],
    ["AI", "에어인디아", "Air India"], ["UL", "스리랑카항공", "SriLankan Airlines"],
    // 중동 · 아프리카
    ["EK", "에미레이트항공", "Emirates"], ["QR", "카타르항공", "Qatar Airways"], ["EY", "에티하드항공", "Etihad Airways"], ["TK", "터키항공", "Turkish Airlines"],
    ["ET", "에티오피아항공", "Ethiopian Airlines"], ["SV", "사우디아항공", "Saudia"],
    // 유럽
    ["AF", "에어프랑스", "Air France"], ["KL", "KLM 네덜란드항공", "KLM Royal Dutch Airlines"], ["LH", "루프트한자", "Lufthansa"], ["LX", "스위스항공", "Swiss International Air Lines"],
    ["OS", "오스트리아항공", "Austrian Airlines"], ["SN", "브뤼셀항공", "Brussels Airlines"], ["BA", "영국항공", "British Airways"], ["VS", "버진애틀랜틱", "Virgin Atlantic"],
    ["AY", "핀에어", "Finnair"], ["SK", "스칸디나비아항공(SAS)", "Scandinavian Airlines"], ["FI", "아이슬란드항공", "Icelandair"], ["LO", "폴란드항공(LOT)", "LOT Polish Airlines"],
    ["AZ", "ITA항공", "ITA Airways"], ["IB", "이베리아항공", "Iberia"], ["VY", "부엘링", "Vueling"], ["TP", "TAP 포르투갈항공", "TAP Air Portugal"],
    ["A3", "에게안항공", "Aegean Airlines"], ["OU", "크로아티아항공", "Croatia Airlines"], ["U2", "이지젯", "easyJet"], ["FR", "라이언에어", "Ryanair"],
    ["DY", "노르웨이지안", "Norwegian Air"], ["EW", "유로윙스", "Eurowings"], ["W6", "위즈에어", "Wizz Air"],
    // 미주 · 대양주
    ["DL", "델타항공", "Delta Air Lines"], ["UA", "유나이티드항공", "United Airlines"], ["AA", "아메리칸항공", "American Airlines"], ["AS", "알래스카항공", "Alaska Airlines"],
    ["HA", "하와이안항공", "Hawaiian Airlines"], ["WN", "사우스웨스트항공", "Southwest Airlines"], ["B6", "제트블루", "JetBlue"], ["AC", "에어캐나다", "Air Canada"],
    ["WS", "웨스트젯", "WestJet"], ["AM", "아에로멕시코", "Aeroméxico"], ["LA", "라탐항공", "LATAM Airlines"], ["CM", "코파항공", "Copa Airlines"],
    ["QF", "콴타스항공", "Qantas"], ["JQ", "젯스타", "Jetstar"], ["VA", "버진오스트레일리아", "Virgin Australia"], ["NZ", "에어뉴질랜드", "Air New Zealand"],
    ["FJ", "피지항공", "Fiji Airways"], ["UJ", "에어칼린", "Aircalin"],
  ].map(([code, ko, en]) => ({ code, ko, en }));

  const norm = (s) => String(s || "").toLowerCase().replace(/[\s()'·.-]/g, "");
  // 검색: 이름 · 영문 · 코드. 앞부분이 맞는 것을 먼저
  function search(q, limit) {
    const k = norm(q);
    if (!k) return [];
    const score = (a) => {
      const ko = norm(a.ko), en = norm(a.en), code = a.code.toLowerCase();
      if (code === k) return 0;
      if (ko.startsWith(k) || en.startsWith(k)) return 1;
      if (ko.includes(k) || en.includes(k)) return 2;
      return 9;
    };
    return LIST.map((a) => [score(a), a]).filter(([s]) => s < 9).sort((x, y) => x[0] - y[0]).slice(0, limit || 6).map(([, a]) => a);
  }
  // 입력한 이름이 목록과 정확히 같으면 그 항공사
  function find(name) {
    const k = norm(name);
    return LIST.find((a) => norm(a.ko) === k || norm(a.en) === k || a.code.toLowerCase() === k) || null;
  }
  const byCode = (code) => LIST.find((a) => a.code === code) || null;
  const logo = (code) => (code ? `https://pics.avs.io/al_square/64/64/${encodeURIComponent(code)}.png` : "");

  return { LIST, search, find, byCode, logo };
})();
