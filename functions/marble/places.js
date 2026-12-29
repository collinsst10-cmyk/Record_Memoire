// 복사본 — 고치지 말 것. 원본: assets/marble/js/places.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 도시 · 관광지 · 특수 칸 자료(이름 · 랜드마크 · 색 그룹)
 * type: city 일반 도시 | nature 자연 관광지 | premium 프리미엄 관광지 | 그 밖은 특수 칸
 * short: 작은 화면 게임판에 쓰는 짧은 이름
 * 브랜드 이름: BRAND_SAFE 를 true 로 바꾸면 safe 이름으로 표시(공개 배포 전 사용 권리 검토용 — 규칙 · 그림 경로는 그대로)
 */
(function (root) {
  const BRAND_SAFE = false;
  // 색 그룹 = 컬러 독점 단위 · 구성과 색은 확정(2026-12-26 지시서 3절), 색은 읽기 쉽게 미세 조정 가능
  // 색은 서로 확실히 구분되게(사용자 2026-12-26 「색을 확실히 구분하자」): 도시 여덟 색은 색상 고리에서 멀리 떨어진 값, ink = 그 위 글자색(없으면 흰색), deep = 소유권 카드처럼 남색과 섞는 자리(노랑은 섞으면 풀색이 됨)
  // 관광지 두 묶음은 칸 전체 · 창 · 목록이 모두 아래 두 색(사용자 2026-12-28 「관광지 부분들 색이 2개 잖아. 그거 확실히 구분되게 해줘」): 자연 = 밝은 민트, 테마 = 짙은 보라. 바닥 그림(scripts/marble/sightart.py)의 색과 같이 고칠 것
  const GROUPS = {
    a1: { name: "갈색", color: "#7B4526" }, a2: { name: "하늘색", color: "#35BDF2", ink: "#0B2447" },
    b1: { name: "분홍색", color: "#F2559F" }, b2: { name: "주황색", color: "#FF7A12" },
    c1: { name: "빨간색", color: "#D91E2E" }, c2: { name: "노란색", color: "#FFD91A", ink: "#3A2B00", deep: "#E08A00" },
    d1: { name: "초록색", color: "#12994A" }, d2: { name: "파란색", color: "#2340D0" },
    nature: { name: "자연 관광지", color: "#2FD6B8", ink: "#06302B", deep: "#0E8F7E" }, premium: { name: "프리미엄 관광지", color: "#6F2BD0" },
  };
  const city = (group, name, en, mark) => ({ type: "city", group, name, en, mark });
  const PLACES = {
    shanghai: city("a1", "상하이", "SHANGHAI", "동방명주"), taipei: city("a1", "타이베이", "TAIPEI", "타이베이 101"),
    osaka: city("a2", "오사카", "OSAKA", "오사카성"), kyoto: city("a2", "교토", "KYOTO", "청수사"), singapore: city("a2", "싱가포르", "SINGAPORE", "마리나 베이 샌즈"),
    tokyo: city("b1", "도쿄", "TOKYO", "도쿄타워"), istanbul: city("b1", "이스탄불", "ISTANBUL", "아야 소피아"),
    athens: city("b2", "아테네", "ATHENS", "파르테논 신전"), dubai: city("b2", "두바이", "DUBAI", "부르즈 할리파"), sydney: city("b2", "시드니", "SYDNEY", "오페라하우스"),
    prague: city("c1", "프라하", "PRAGUE", "틴 성당"), vienna: city("c1", "비엔나", "VIENNA", "쇤브룬 궁전"), berlin: city("c1", "베를린", "BERLIN", "브란덴부르크 문"),
    rome: city("c2", "로마", "ROME", "콜로세움"), barcelona: city("c2", "바르셀로나", "BARCELONA", "사그라다 파밀리아"), amsterdam: city("c2", "암스테르담", "AMSTERDAM", "데 호이어 풍차와 운하"),
    paris: city("d1", "파리", "PARIS", "에펠탑"), london: city("d1", "런던", "LONDON", "빅벤"),
    lucerne: city("d2", "루체른", "LUCERNE", "카펠교"), santorini: city("d2", "산토리니", "SANTORINI", "이아 마을과 푸른 지붕"), "new-york": city("d2", "뉴욕", "NEW YORK", "자유의 여신상"),

    uyuni: { type: "nature", group: "nature", name: "우유니", en: "UYUNI", mark: "하늘을 비추는 소금사막" },
    "grand-canyon": { type: "nature", group: "nature", name: "그랜드캐니언", short: "캐니언", en: "GRAND CANYON", mark: "거대한 붉은 협곡" },
    jungfrau: { type: "nature", group: "nature", name: "융프라우", en: "JUNGFRAU", mark: "설산과 산악열차" },
    lofoten: { type: "nature", group: "nature", name: "로포텐", en: "LOFOTEN", mark: "오로라와 붉은 어촌 마을" },

    // 료칸 · 놀이공원의 지역은 정하지 않음(특정 지점에 묶이지 않게)
    ryokan: { type: "premium", group: "premium", name: "일본 료칸", short: "료칸", en: "RYOKAN", mark: "전통 온천 숙소" },
    "universal-studios": { type: "premium", group: "premium", name: "유니버설 스튜디오", short: "유니버설", en: "UNIVERSAL STUDIOS", mark: "회전하는 지구본", safe: { name: "스튜디오 파크", short: "스튜디오", en: "STUDIO PARK" } },
    disneyland: { type: "premium", group: "premium", name: "디즈니랜드", en: "DISNEYLAND", mark: "동화 속 성", safe: { name: "동화의 성", en: "FAIRYTALE PARK" } },

    start: { type: "start", name: "START", en: "START", mark: "벚꽃과 기차" },
    resort: { type: "resort", name: "리조트", en: "RESORT", mark: "고급 휴양지" },
    olympics: { type: "olympics", name: "올림픽", en: "OLYMPICS", mark: "경기장과 성화" },
    airport: { type: "airport", name: "가덕도 신공항", en: "AIRPORT", mark: "세계로 가는 비행기" },
    casino: { type: "casino", name: "마카오", en: "MACAU", mark: "황금빛 야경의 도시" },
    tax: { type: "tax", name: "국세청", en: "TAX", mark: "세금과 연말정산" },
    chance: { type: "chance", name: "찬스카드", en: "CHANCE", mark: "무슨 일이 생길까" },
  };
  const get = (id) => { const p = PLACES[id]; return BRAND_SAFE && p.safe ? Object.assign({}, p, p.safe) : p; };
  const X = { PLACES, GROUPS, get, BRAND_SAFE, buyable: (id) => ["city", "nature", "premium"].includes(PLACES[id].type) };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).places = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
