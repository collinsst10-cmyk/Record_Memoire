// 복사본 — 고치지 말 것. 원본: assets/marble/js/characters.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 캐릭터 자료와 능력 계산 (2026-12-25 지시서로 확정 · 숫자는 초기 밸런스값이라 시험 뒤 사용자 승인으로만 바꿈)
 * 레벨은 저장하지 않고 바퀴차로 계산(1바퀴차 = Lv.1, 최대 Lv.4) → 매 경기 처음부터 · 두 번 오르는 일이 없음
 * 새 캐릭터 = CHARS 에 한 줄. kind 가 능력이 걸리는 자리: build 건설비 할인 | salary 월급 증가 | sight 관광지 구매 할인 | control 주사위 목표 보정(%p)
 *   deal 인수 비용 할인 | fee 내가 내는 통행료 할인 | luck 마카오 · 따라잡기 확률(%p) | omen 찬스카드를 두 장 뽑아 고를 확률   (2026-12-28 「직업 종류 더 다양하게」, [초기값])
 *   grow = 레벨마다의 값, more 차례가 끝날 때 한 번 더 굴릴 확률 | top 만렙에 얻는 능력(값은 economy.js 의 top), 숫자는 economy.js 의 grow(여행가 · 전략가는 2026-12-26 자동 대전 뒤 사용자 승인으로 조정, 처음 값 10~16% · +5~11%p). 땅의 값 · 도시 통행료 · 단계는 바꾸지 않음
 */
(function (root) {
  const E = typeof module === "object" && module.exports ? require("./economy.js") : root.CM.economy;
  const MAX = E.grow.architect.length;
  const CHARS = {
    architect: { name: "건축가", en: "ARCHITECT", field: "도시 개발", ability: "건설비 할인", kind: "build", grow: E.grow.architect, top: { kind: "extend", name: "무료 증축", text: "월급날마다 도시 하나 공짜 증축(랜드마크 제외)" }, color: "#E8874E", text: "건물을 싸게 올려 통행료를 빨리 키워요." },
    investor: { name: "투자자", en: "INVESTOR", field: "현금 관리", ability: "월급 증가", kind: "salary", grow: E.grow.investor, top: { kind: "interest", name: "예금 이자", text: "월급날 가진 현금의 10% 이자(최대 300만)" }, color: "#8A4F86", text: "월급을 더 받아 넉넉한 현금으로 버텨요." },
    traveler: { name: "여행가", en: "TRAVELER", field: "한 번 더", ability: "한 번 더 굴릴 확률", kind: "more", grow: E.grow.traveler, flat: true, top: { kind: "fund", name: "여행 경비", text: "한 번 더 굴릴 때마다 +150만" }, color: "#1F9C93", text: "차례가 끝날 때 주사위를 한 번 더 굴릴 기회가 와요." },
    strategist: { name: "전략가", en: "STRATEGIST", field: "주사위 컨트롤", ability: "원하는 숫자 확률", kind: "control", grow: E.grow.strategist, point: true, top: { kind: "bull", name: "명중 보너스", text: "노린 숫자가 나오면 +100만" }, color: "#4E56B0", text: "원하는 숫자를 더 잘 맞혀 골라서 도착해요." },
    negotiator: { name: "협상가", en: "NEGOTIATOR", field: "도시 인수", ability: "인수 비용 할인", kind: "deal", grow: E.grow.negotiator, top: { kind: "markup", name: "웃돈", text: "상대가 내 도시를 인수하면 나에게 30% 더 냄" }, color: "#B5483C", text: "남의 도시를 싸게 인수해 독점을 빼앗아요." },
    lawyer: { name: "변호사", en: "LAWYER", field: "통행료 방어", ability: "내는 통행료 할인", kind: "fee", grow: E.grow.lawyer, top: { kind: "free", name: "무죄 판결", text: "20% 확률로 통행료 전액 면제" }, color: "#2F7A4C", text: "통행료를 덜 내서 끝까지 버텨요." },
    gambler: { name: "승부사", en: "GAMBLER", field: "한판 승부", ability: "마카오 · 따라잡기 확률", kind: "luck", grow: E.grow.gambler, point: true, top: { kind: "invite", name: "마카오 초대장", text: "첫 차례엔 꼭, 그 뒤 20%로 마카오 초대" }, color: "#C9982B", text: "마카오와 따라잡기에서 더 잘 이겨 한 번에 뒤집어요." },
    fortuneteller: { name: "점술가", en: "FORTUNE TELLER", field: "찬스카드", ability: "카드 두 장 볼 확률", kind: "omen", grow: E.grow.fortuneteller, flat: true, top: { kind: "vision", name: "예언", text: "첫 차례엔 꼭, 그 뒤 20%로 찬스 칸 초대" }, color: "#3A86C8", text: "찬스카드를 두 장 보고 마음에 드는 쪽을 골라요." },
  };
  // 용원의 동아리: 자리마다 같은 아이디를 쓰고(그림 · 저장된 선택이 그대로 이어짐) 이름과 능력만 다름. 이름은 사용자가 정함(2027-01-01). 글은 초등학생이 한 번에 읽는 짧은 문장
  //   kind: build | recycle 쓴 캡슐이 돌아옴 | more | control | ad 내 가게 홍보 | agenda 용원초를 지나면 안건(값 = 나오는 수) | wide 미니게임 · 인형뽑기 성공 폭 | omen. 진행은 yongwon.js · engine.js
  const K = E.clubs, CLUBS = !K ? {} : {
    architect: { name: "로봇코딩부", en: "ROBOT CODING", field: "로봇", ability: "건축비 할인", kind: "build", grow: K.grow.architect, top: { kind: "robot", name: "로봇 공사", text: "용원초를 지나면 로봇이 가게를 천천히 올려요" }, color: "#E8874E", text: "로봇이 도와줘서 건물을 싸게 지어요. 랜드마크도 돼요." },
    investor: { name: "에코드림부", en: "ECO DREAM", field: "재활용", ability: "캡슐이 돌아올 확률", kind: "recycle", grow: K.grow.investor, flat: true, top: { kind: "even", name: "알뜰 교환", text: "벼룩시장에서 차액 없이 가게를 바꿔요" }, color: "#4E9A52", text: "쓴 캡슐이 가끔 재활용되어 다시 돌아와요." },
    traveler: { name: "음악줄넘기부", en: "JUMP ROPE", field: "한 번 더", ability: "한 번 더 굴릴 확률", kind: "more", grow: K.grow.traveler, flat: true, top: { kind: "double", name: "체력왕", text: "헬스 404 상금이 두 배가 돼요" }, color: "#1F9C93", text: "신나게 뛰다 보면 가끔 주사위를 한 번 더 굴려요." },
    strategist: { name: "창의수학부", en: "MATH CLUB", field: "주사위", ability: "원하는 숫자 확률", kind: "control", grow: K.grow.strategist, point: true, top: { kind: "both", name: "책벌레", text: "동부도서관에서 나온 두 권을 모두 읽어요" }, color: "#4E56B0", text: "노린 주사위 숫자가 더 잘 나와요." },
    negotiator: { name: "학생자치회", en: "STUDENT COUNCIL", field: "안건", ability: "고를 수 있는 안건", kind: "agenda", grow: K.grow.negotiator, unit: "개", top: { kind: "optout", name: "회장의 선택", text: "안건을 나도 함께할지, 나만 빠질지 골라요" }, color: "#B5483C", text: "용원초를 지날 때마다 모두가 지킬 규칙을 하나 정해요." },
    lawyer: { name: "용원방송부", en: "BROADCAST", field: "홍보", ability: "내 가게 홍보 확률", kind: "ad", grow: K.grow.lawyer, flat: true, top: { kind: "spots", name: "특집 방송", text: "가게 두 곳을 한꺼번에 홍보해요" }, color: "#3A78C2", text: `가끔 내 가게 하나를 방송해서 ${K.ad.rounds}라운드 동안 통행료를 ${K.ad.rate}배로 올려요.` },
    gambler: { name: "교실놀이부", en: "PLAY CLUB", field: "놀이", ability: "놀이 성공 폭", kind: "wide", grow: K.grow.gambler, plus: true, top: { kind: "steal", name: "승자의 선물", text: "미니게임에서 이기면 상대 캡슐 하나를 가져와요" }, color: "#C9982B", text: "미니게임과 인형뽑기가 더 쉬워져요." },
    fortuneteller: { name: "마술공연부", en: "MAGIC SHOW", field: "캡슐", ability: "캡슐 속이 보일 확률", kind: "omen", grow: K.grow.fortuneteller, flat: true, top: { kind: "trick", name: "바꿔치기", text: "한 바퀴에 한 번, 내 캡슐을 상대 것과 바꿔요" }, color: "#8A4F9E", text: "캡슐 세 개의 속을 미리 보고 하나를 골라요." },
  };
  // 우주맵: 마카오와 찬스카드가 없으므로 두 사람의 글만 바꿈(숫자와 규칙은 그대로. 점술가는 space.js 의 reveal)
  const SPACE = { ...CHARS,
    architect: { ...CHARS.architect, field: "우주 기지", top: { ...CHARS.architect.top, text: CHARS.architect.top.text.replace("도시 하나", "땅 하나") } },
    negotiator: { ...CHARS.negotiator, field: "땅 인수", top: { ...CHARS.negotiator.top, text: CHARS.negotiator.top.text.replace("내 도시를", "내 땅을") }, text: CHARS.negotiator.text.replace("남의 도시를", "남의 땅을") },
    gambler: { ...CHARS.gambler, ability: "따라잡기 확률", top: { kind: "invite", name: "따라잡기 명수", text: "따라잡을 확률이 가장 높아져요" }, text: "같은 칸에서 만나면 더 잘 이겨 돈을 가져와요." },
    fortuneteller: { ...CHARS.fortuneteller, field: "발견", ability: "힘 있는 땅을 발견할 확률", top: { kind: "vision", name: "예언", text: "첫 차례엔 꼭, 그 뒤 20%로 영화 칸 초대" }, text: "안개를 걷으면 이용료나 힘이 센 사실이 더 잘 나와요." },
  };
  const club = () => E.map() === "yongwon" && !!E.clubs, of = (id) => (club() ? CLUBS : E.map() === "space" ? SPACE : CHARS)[id]; // 지금 맵의 캐릭터. 화면과 규칙은 모두 이것으로 읽음
  const RULE = {
    dup: true, // [확정] 한 판에서 같은 캐릭터를 여러 명이 고를 수 있음
  };
  const has = (id) => Object.prototype.hasOwnProperty.call(CHARS, id);
  const level = (lap) => Math.min(Math.max(lap, 1), MAX);
  // 그 캐릭터가 그 바퀴차에 kind 자리에서 받는 값(없으면 0)
  const rate = (id, lap, kind) => { const c = has(id) && of(id), T = (club() ? E.clubs.top : E.top) || {}; return !c ? 0 : c.kind === kind ? c.grow[level(lap) - 1] : c.top && c.top.kind === kind && level(lap) === MAX ? T[kind] || 0 : 0; };
  // 화면에 쓰는 값: 10% · +5%p · 할인은 앞에 −
  const show = (id, lv) => { const c = of(id), n = Math.round(c.grow[lv - 1] * 1000) / 10; return c.unit ? c.grow[lv - 1] + c.unit : c.plus ? `+${n}%` : c.point ? `+${n}%p` : c.flat ? `${n}%` : c.kind === "salary" ? `+${n}%` : `−${n}%`; };
  // 자리마다의 선택을 채움: 빈 자리는 아직 안 나온 캐릭터 가운데 무작위
  function fill(list, rnd) {
    const out = list.map(() => null), used = () => new Set(out.filter(Boolean));
    list.forEach((id, k) => { if (has(id) && (RULE.dup || !used().has(id))) out[k] = id; });
    return out.map((id, k) => { if (id) return id; const u = used(), a = Object.keys(CHARS).filter((x) => !u.has(x)), b = a.length ? a : Object.keys(CHARS); return (out[k] = b[Math.floor(rnd() * b.length)]); });
  }
  const X = { CHARS, CLUBS, of, club, RULE, MAX, has, level, rate, show, fill };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).characters = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
