/**
 * 우리 사이 저장소 · 문항 · 계산 (2026-12-28, 사용자 「우리 관계의 긍정성을 위한 검사」)
 * ---------------------------------------------------------
 *   results : 한 사람이 한 번 답한 검사 { id: 'us-p0-2026-12-28', who(0 = config.people[0], 1 = [1]), date, ans: { 문항키: 1~7 }, thanks(고마웠던 일), wish(같이 하고 싶은 일 키) }
 *             같은 날 다시 하면 바뀌고, 다른 날 다시 하면 새로 쌓임 → 화면에는 사람마다 가장 최근 것만
 *   types   : 성격 유형 답 { id: 'ut-p0-2026-12-28', who, date, ans: { q1: 1~5 … q32 } } — 문항 · 채점은 us16.js
 *   did     : 함께 해 본 일 { id: 'ud-키', act, date }
 *   - 점수 · 유형 · 강점은 저장하지 않고 답에서 계산
 *   - 유형 문항 36개는 성인 애착 연구의 ECR-R(Fraley · Waller · Brennan 2000)을 우리말로 옮긴 것 — 원저자가 비상업 연구에 허락 없이 쓰고 고칠 수 있게 공개함
 *     https://labs.psychology.illinois.edu/~rcfraley/measures/ecrr.htm (a1~a18 = 원문 1~18번, v1~v18 = 19~36번. 뜻 · 거꾸로 세는 문항을 바꾸지 말 것)
 *   - 우리의 힘 10문항 · 별명 · 설명은 새로 쓴 것
 *   - 문항 키(a1 · v1 · thx1 …)와 해 볼 일 키는 저장되므로 바꾸지 말 것(글만 바꾸기)
 * 저장: 드라이브 「Record JJ/us.json」 (서버 usGet / usBulk, usVersion 2), 미리보기는 이 브라우저. 방식은 diary.js 와 같음
 */
window.JJ = window.JJ || {};

JJ.us = (function () {
  const KEY = "jj.us.v1";
  const COLLS = ["results", "did", "types"];
  const copy = (v) => JSON.parse(JSON.stringify(v));

  /* ---------- 문항 ----------
   * 묶음: a = 불안(사랑을 잃을까 걱정하는 정도) · v = 회피(가까워지고 기대는 것이 불편한 정도) · 나머지 = 우리의 힘(AREAS)
   * 네 번째 값 1 = 거꾸로 셈. {P} = 상대 이름. 순서는 두 묶음을 섞고 우리의 힘을 사이사이에 */
  const AREAS = [["thx", "고마움 나누기"], ["joy", "기쁨 함께하기"], ["safe", "마음 기대기"], ["mend", "다시 이어지기"], ["play", "함께 놀기"]];
  const QUESTIONS = [
    ["play1", "play", "우리는 함께 있으면 자주 웃는다."],
    ["v2", "v", "나만의 생각과 감정을 {P}에게 편하게 이야기한다.", 1],
    ["a9", "a", "{P}가 나를 떠날까 봐 걱정하는 일은 거의 없다.", 1],
    ["v11", "v", "힘들 때 {P}에게 기대면 도움이 된다.", 1],
    ["a4", "a", "내가 {P}를 아끼는 만큼 {P}가 나를 아끼지 않을까 봐 걱정된다."],
    ["thx1", "thx", "우리는 작은 일에도 서로 고맙다고 말한다."],
    ["v1", "v", "마음 깊은 곳의 감정은 {P}에게 드러내지 않는 편이 좋다."],
    ["a6", "a", "우리 관계에 대해 걱정을 많이 한다."],
    ["v17", "v", "{P}에게 다정하게 애정을 표현하는 것이 쉽다.", 1],
    ["joy1", "joy", "{P}는 내 좋은 소식을 자기 일처럼 기뻐해 준다."],
    ["a3", "a", "{P}가 나를 진심으로 사랑하지 않는 것 같아 자주 걱정된다."],
    ["v3", "v", "{P}에게 의지하는 것이 나에게는 어려운 일이다."],
    ["a11", "a", "버림받을까 봐 걱정하는 일이 자주 있지는 않다.", 1],
    ["v13", "v", "{P}와 여러 가지 일을 터놓고 상의한다.", 1],
    ["safe1", "safe", "힘들 때 {P}가 내 편이라고 느낀다."],
    ["a12", "a", "{P}는 내가 바라는 만큼 가까워지고 싶어 하지 않는 것 같다."],
    ["v6", "v", "{P}와 너무 가까워지지 않는 편이 좋다."],
    ["a17", "a", "내가 다른 사람들보다 부족할까 봐 걱정된다."],
    ["v8", "v", "{P}와 가까워지는 것이 비교적 쉽다.", 1],
    ["a1", "a", "{P}의 사랑을 잃을까 봐 두렵다."],
    ["mend1", "mend", "다투더라도 우리는 다시 웃으며 이야기할 수 있다."],
    ["v10", "v", "고민이나 걱정이 있으면 보통 {P}와 이야기한다.", 1],
    ["a5", "a", "{P}의 마음이 내 마음만큼 컸으면 하고 자주 바란다."],
    ["v7", "v", "{P}가 아주 가까워지고 싶어 하면 불편하다."],
    ["a13", "a", "{P}가 뚜렷한 이유 없이 나에 대한 마음을 바꿀 때가 있다고 느낀다."],
    ["thx2", "thx", "우리는 서로의 좋은 점을 자주 말해 준다."],
    ["v15", "v", "{P}에게 의지하는 것이 편안하다.", 1],
    ["a2", "a", "{P}가 나와 함께 있고 싶어 하지 않을까 봐 자주 걱정한다."],
    ["v5", "v", "{P}에게 마음을 여는 것이 편하지 않다."],
    ["a16", "a", "{P}에게 필요한 애정과 지지를 받지 못하면 화가 난다."],
    ["play2", "play", "우리는 새로운 것을 같이 해 보기를 좋아한다."],
    ["v4", "v", "{P}와 아주 가깝게 지내는 것이 매우 편안하다.", 1],
    ["a8", "a", "내 마음을 표현할 때 {P}는 나와 같은 마음이 아닐까 봐 두렵다."],
    ["v12", "v", "{P}에게 거의 모든 것을 이야기한다.", 1],
    ["a10", "a", "{P}와 있으면 나 자신에 대한 확신이 흔들린다."],
    ["mend2", "mend", "우리는 서로에게 미안하다고 말할 수 있다."],
    ["v14", "v", "{P}가 너무 가까이 다가오면 긴장된다."],
    ["a7", "a", "{P}가 눈에 보이지 않으면 다른 사람에게 관심이 생길까 봐 걱정된다."],
    ["v9", "v", "{P}와 가까워지는 것이 나에게 어렵지 않다.", 1],
    ["a14", "a", "아주 가까워지고 싶은 내 마음이 때로 사람들을 물러나게 한다."],
    ["joy2", "joy", "좋은 일이 생기면 {P}에게 가장 먼저 말하고 싶다."],
    ["v16", "v", "{P}에게 기대는 것이 쉽다.", 1],
    ["a18", "a", "{P}는 내가 화를 낼 때만 나에게 관심을 보이는 것 같다."],
    ["v18", "v", "{P}는 나와 내가 바라는 것을 정말 잘 이해한다.", 1],
    ["a15", "a", "{P}가 내 진짜 모습을 알게 되면 좋아하지 않을까 봐 두렵다."],
    ["safe2", "safe", "{P} 앞에서는 꾸미지 않은 내 모습이어도 괜찮다."],
  ].map(([key, set, text, flip]) => ({ key, set, text, flip: !!flip }));
  const MAX = 7;
  const SCALE = ["전혀 그렇지 않다", "그렇지 않다", "별로 그렇지 않다", "보통이다", "조금 그렇다", "그렇다", "매우 그렇다"];

  /* ---------- 유형을 가르는 기준 ----------
   * 이 검사에는 공식 기준점이 없고(원저자도 유형보다 점수를 권함), 유형을 나눌 때는 비교 집단의 가운데를 씀
   *   cut = 한국 기혼 직장인 370명의 평균(Jeong 2017, 한국산학기술학회논문지 18-2, 기혼 직장인의 성인애착이 직무동기에 미치는 영향, 같은 36문항 · 7점) — 주 기준
   *   alt = 미국 자료의 기혼자 평균(위 ECR-R 안내) · err = 한 번 잰 점수의 오차(표준편차 × √(1 − 신뢰도))
   * 점수가 cut 에서 오차 안에 있거나 두 기준의 판정이 갈리면 「경계」로 알림 */
  const REF = { a: { cut: 2.80, alt: 3.26, err: 0.37 }, v: { cut: 3.76, alt: 2.86, err: 0.34 } };
  // 어느 부분에서 두드러지는지 — 문항을 뜻이 비슷한 것끼리 묶은 것(설명용, 유형 판정에는 쓰지 않음). tip = 상대가 해 주면 좋은 것
  const FACETS = [
    { set: "a", label: "사랑이 변할까 하는 걱정", ease: "사랑이 변하지 않는다는 믿음", keys: ["a1", "a2", "a3", "a7", "a9", "a11"], tip: "“내일도 사랑해”처럼 앞날까지 담긴 말을 자주 해 주세요." },
    { set: "a", label: "내 마음만큼 받고 싶은 바람", ease: "마음을 주고받는 만족", keys: ["a4", "a5", "a8", "a12", "a16", "a18"], tip: "부탁하기 전에 먼저 안아 주거나 연락해 주세요." },
    { set: "a", label: "나에 대한 걱정", ease: "스스로에 대한 믿음", keys: ["a6", "a10", "a13", "a14", "a15", "a17"], tip: "잘한 일보다 “너라서 좋아” 하고 사람 자체를 칭찬해 주세요." },
    { set: "v", label: "속마음을 아껴 두는 마음", ease: "속마음을 나누는 힘", keys: ["v1", "v2", "v5", "v10", "v12", "v13"], tip: "캐묻지 말고 내 이야기를 먼저 꺼낸 다음 기다려 주세요." },
    { set: "v", label: "가까움이 벅찬 마음", ease: "가까이 있는 편안함", keys: ["v4", "v6", "v7", "v8", "v9", "v14", "v17"], tip: "혼자 쉬는 시간을 미리 정해 두고 마음 편히 보내 주세요." },
    { set: "v", label: "혼자 해내려는 마음", ease: "기대고 의지하는 힘", keys: ["v3", "v11", "v15", "v16", "v18"], tip: "“이건 내가 할게” 하고 작은 일 하나를 맡아 주세요." },
  ];

  /* ---------- 유형 (좋은 점이 먼저) ---------- */
  // about: 이 유형의 뜻 · when: 마음이 힘들 때 · dos/dont: 상대가 해 주면 좋은 것과 피하면 좋은 것 · mine: 스스로 해 볼 것
  const TYPES = {
    S: { nick: "편안한 항구", formal: "안정형", line: "가까이 있어도, 떨어져 있어도 마음이 편안해요.",
      good: ["상대의 말을 있는 그대로 믿어 줘요", "힘들 때 기대고, 기댈 곳도 되어 줘요"],
      when: "속상하면 말로 풀고 도움을 청할 수 있어요. 다만 괜찮아 보여서 힘든 마음을 상대가 놓치기 쉬워요.",
      dos: ["“오늘 어땠어?” 하고 먼저 물어봐 주세요", "늘 해 주던 일에도 고맙다고 말해 주세요"], dont: "“너는 늘 괜찮잖아” 하고 넘기는 것",
      say: "늘 든든하게 있어 줘서 고마워. 오늘은 내가 들어 줄게.", mine: "괜찮은 날에도 바라는 것 하나를 말해 보기" },
    A: { nick: "다정한 등대", formal: "불안 몰입형", line: "상대의 작은 변화도 먼저 알아채고 마음을 써요.",
      good: ["상대의 기분을 누구보다 빨리 알아줘요", "사랑을 아끼지 않고 표현해요"],
      when: "마음이 멀어진 것 같으면 자꾸 확인하고 싶어져요. 사랑이 부족해서가 아니라 안심하고 싶다는 신호예요.",
      dos: ["늦어질 때는 언제쯤인지 먼저 알려 주세요", "이유를 따지기 전에 “괜찮아, 나 여기 있어”부터 말해 주세요"], dont: "말없이 자리를 뜨거나 답을 미루는 것",
      say: "지금은 바빠도 마음은 그대로야. 저녁에 꼭 이야기하자.", mine: "걱정이 커질 때 짐작하지 말고 “안아 줘”처럼 바라는 것을 말해 보기" },
    V: { nick: "든든한 나무", formal: "거부 회피형", line: "말보다 행동으로, 조용히 자리를 지켜요.",
      good: ["급한 일이 생겨도 침착하게 풀어 가요", "서로의 시간과 공간을 존중해요"],
      when: "감정이 커지면 말수가 줄고 혼자 있고 싶어져요. 관심이 없어서가 아니라 마음을 정리하는 방법이에요.",
      dos: ["생각할 시간을 주고, 언제 다시 이야기할지 정해 주세요", "행동으로 해 준 일을 콕 집어 고마워해 주세요"], dont: "“왜 말을 안 해?” 하고 그 자리에서 답을 재촉하는 것",
      say: "천천히 말해도 돼. 네가 해 준 그 일, 정말 고마웠어.", mine: "혼자 있고 싶을 때 “한 시간 뒤에 이야기하자”처럼 돌아올 시간을 말해 보기" },
    F: { nick: "섬세한 달빛", formal: "공포 회피형", line: "가까워지고 싶은 마음과 조심스러운 마음이 함께 있어요.",
      good: ["마음의 결을 깊고 섬세하게 느껴요", "상대의 아픈 마음을 잘 헤아려요"],
      when: "다가가고 싶다가도 상처받을까 봐 물러날 수 있어요. 변덕이 아니라 두 마음이 함께 있는 거예요.",
      dos: ["작은 약속을 하고 꼭 지켜 주세요", "마음이 오가도 같은 목소리로 곁에 있어 주세요"], dont: "“대체 어느 쪽이야?” 하고 몰아붙이는 것",
      say: "마음이 왔다 갔다 해도 괜찮아. 나는 여기 있을게.", mine: "“가까이 있고 싶은데 조금 겁나”처럼 두 마음을 함께 말해 보기" },
  };
  // 두 유형이 만났을 때 — 키는 S · A · V · F 순서. {x} = 앞 글자 유형인 사람, {y} = 뒤 글자 유형인 사람
  const PAIRS = {
    SS: ["편안함이 닮은 두 사람", "서로를 믿고 각자의 하루도 응원해 줄 수 있어요.", "편안한 만큼 표현이 줄어들 수 있어요. 당연해진 고마움을 말로 꺼내 보세요.", "요즘 말하지 않고 지나간 고마운 일은?"],
    SA: ["다정함과 편안함이 만난 두 사람", "{y}의 표현이 사이를 따뜻하게 하고, {x}의 한결같음이 마음을 놓이게 해요.", "{y}의 걱정을 “별일 아니야”로 넘기지 말고, 먼저 안심시켜 준 다음 이야기해 보세요.", "어떤 말을 들을 때 가장 사랑받는다고 느껴?"],
    SV: ["편안함과 든든함이 만난 두 사람", "{x}의 믿음 덕분에 {y}는 자기 속도로 마음을 열 수 있어요.", "{y}가 조용해지면 기다려 주되, 언제 다시 이야기할지 함께 정해 보세요.", "혼자 있고 싶을 때 내가 어떻게 해 주면 좋아?"],
    SF: ["한결같음과 섬세함이 만난 두 사람", "{y}의 깊은 마음과 {x}의 꾸준함이 서로를 단단하게 해요.", "{y}의 마음이 오갈 때 이유를 따지기보다 곁에 있다는 것을 먼저 알려 주세요.", "내가 어떻게 할 때 마음이 가장 놓여?"],
    AA: ["마음을 아끼지 않는 두 사람", "서로의 기분을 금세 알아채고 사랑도 듬뿍 표현해요.", "둘 다 불안한 날에는 말이 빨라질 수 있어요. 손을 잡고 한 사람씩 이야기해 보세요.", "불안할 때 서로에게 보낼 우리만의 신호를 정한다면?"],
    AV: ["다정함과 든든함이 만난 두 사람", "{x}는 마음을 잇고 {y}는 중심을 잡아 줘요. 서로에게 없는 힘을 나눠 가졌어요.", "{x}가 다가갈수록 {y}는 물러나고 싶을 수 있어요. 잠깐 쉬되, 다시 이야기할 시간을 꼭 정해 보세요.", "혼자 쉬고 싶은 날에는 서로 어떻게 말해 주면 좋을까?"],
    AF: ["깊이 느끼는 두 사람", "서로의 작은 마음까지 소중히 여기고 진심으로 들어 줄 수 있어요.", "확인하고 싶은 마음과 조심스러운 마음이 엇갈릴 수 있어요. 짧고 분명한 말로 바라는 것을 알려 주세요.", "요즘 서로에게 가장 듣고 싶은 말은?"],
    VV: ["서로의 공간을 지켜 주는 두 사람", "믿고 맡길 줄 알고, 각자의 시간도 편안하게 존중해요.", "둘 다 괜찮다고 넘기다 멀어질 수 있어요. 일주일에 한 번은 마음 이야기를 하는 시간을 가져 보세요.", "이번 주에 혼자 참고 넘어간 일이 있었어?"],
    VF: ["조용히 곁을 지키는 두 사람", "{x}의 차분함과 {y}의 섬세함이 서로를 편하게 쉬게 해요.", "둘 다 말이 줄어들면 오해가 쌓일 수 있어요. 말이 어려우면 쪽지나 메시지로 전해 보세요.", "말로 하기 어려운 마음은 어떻게 전하면 좋을까?"],
    FF: ["서로의 마음을 헤아리는 두 사람", "조심스러운 마음을 잘 알기에 누구보다 다정하게 기다려 줄 수 있어요.", "둘 다 다가가기를 망설일 수 있어요. 작은 약속 하나를 정하고 지켜 가면 마음이 놓여요.", "우리가 매일 지킬 수 있는 작은 약속은?"],
  };

  /* ---------- 함께 해 볼 일 (area = 이 일이 키워 주는 우리의 힘) ---------- */
  const ACTS = [
    ["note", "thx", "고마운 일 세 가지 말하기", "잠들기 전에 오늘 고마웠던 일을 번갈아 말해요."],
    ["praise", "thx", "좋은 점 하나 적어 주기", "쪽지에 적어 상대가 볼 곳에 붙여 둬요."],
    ["news", "joy", "좋은 소식 끝까지 듣기", "“어떤 점이 제일 좋았어?”라고 한 번 더 물어봐요."],
    ["party", "joy", "작은 일 축하하기", "이번 주에 잘 해낸 일을 맛있는 것으로 축하해요."],
    ["ask", "safe", "“오늘 뭐가 힘들었어?”", "10분 동안 해결해 주려 하지 말고 들어만 줘요."],
    ["hug", "safe", "만나면 20초 안아 주기", "하루의 처음과 끝에 말없이 꼭 안아 줘요."],
    ["pause", "mend", "우리만의 쉬는 신호 정하기", "다툴 때 쓸 말과 다시 이야기할 시간을 정해요."],
    ["sorry", "mend", "“그때 미안했어” 하나씩", "지나간 일 중 마음에 남은 것 하나를 전해요."],
    ["new", "play", "처음 해 보는 일 하나", "안 가 본 동네, 안 먹어 본 음식, 안 해 본 놀이도 좋아요."],
    ["song", "play", "추억의 노래 들으며 산책", "처음 만났을 때 듣던 노래를 함께 들어요."],
  ].map(([key, area, title, text]) => ({ key, area, title, text }));
  const TALKS = ["우리가 가장 많이 웃었던 날은 언제였을까?", "내가 해 준 일 중에 오래 기억에 남는 건?", "처음 만났을 때와 지금, 서로 가장 달라진 점은?", "요즘 하루 중 가장 기다려지는 시간은?",
    "내년 이맘때 우리는 무엇을 하고 있으면 좋겠어?", "서로에게 배운 것이 있다면?", "둘이서 꼭 다시 가고 싶은 곳은?", "힘든 날 내가 해 줄 수 있는 가장 작은 일은?"];

  /* ---------- 저장 ---------- */
  function tidy(d) {
    const items = (d && d.items) || {};
    return { version: 1, items: Object.fromEntries(COLLS.map((c) => [c, Array.isArray(items[c]) ? items[c].filter((x) => x && x.id) : []])) };
  }
  function load() { try { return tidy(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return tidy(); } }

  let doc = load();
  let api = null, version = 0, sync = "local", syncing = false;
  let pending = [], queueKey = KEY + ".pending";
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const setSync = (s) => { sync = s; emit("jj:us-sync", { state: s }); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); return true; } catch (e) { return false; } };
  const persistQueue = () => { try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch (e) {} };

  // 변경 묶음 적용 (서버 usBulk_ 와 같은 규칙)
  function apply(d, ops) {
    ops.forEach((o) => {
      const list = d.items[o.coll];
      if (!list) return;
      if (o.del) { d.items[o.coll] = list.filter((x) => x.id !== o.id); return; }
      const i = list.findIndex((x) => x.id === o.item.id);
      if (i >= 0) list[i] = { ...list[i], ...o.item }; else list.push(o.item);
    });
  }
  function adopt(remote) {
    const next = tidy(copy(remote));
    pending.forEach((ops) => apply(next, ops));
    if (JSON.stringify(next) === JSON.stringify(doc)) return;
    doc = next;
    saveLocal();
    emit("jj:us");
  }
  async function attachCloud(apiFn, pre) {
    api = apiFn;
    queueKey = KEY + ".pending." + ((JJ.cloud.user() || {}).email || "");
    try { pending = JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (e) { pending = []; }
    version = (pre && pre.usVersion) || 0;
    if (pre && pre.error) version = 1; // 설정 응답을 못 받았을 뿐이면 저장 서버에 직접 물어봄
    if (version < 1) { setSync("unsupported"); return; }
    window.addEventListener("online", refresh);
    JJ.cloud.onReturn(refresh);
    await refresh();
  }
  async function refresh() {
    if (!api || version < 1 || syncing) return;
    syncing = true;
    try {
      const known = sync === "drive";
      if (pending.length) setSync("saving");
      let res = known && pending.length ? null : await api("usGet");
      while (pending.length) {
        try { res = await api("usBulk", { ops: pending[0] }); }
        catch (e) {
          if (e.code !== "bad_request") throw e;
          JJ.toast(e.message || "저장할 수 없는 내용이 있어요.");
          res = null;
        }
        pending.shift();
        persistQueue();
      }
      if (!res) res = await api("usGet");
      adopt(res.us);
      setSync("drive");
    } catch (e) {
      setSync("error");
    } finally { syncing = false; }
    if (pending.length && sync === "drive") refresh();
  }
  function send(list) {
    const ops = copy(list), before = copy(doc);
    apply(doc, ops);
    if (!saveLocal() && !api) { doc = before; throw new Error("이 브라우저의 저장 공간이 부족해요."); }
    if (api) { pending.push(ops); persistQueue(); }
    emit("jj:us");
    refresh();
  }

  /* ---------- 이름 ---------- */
  const name = (who) => JJ.config.people[who] || "";
  // 받침이 있으면 「조안이」처럼 — 뒤에 가 · 는 · 를 · 와 · 에게를 바로 붙일 수 있음
  function call(who) {
    const n = name(who), c = n.charCodeAt(n.length - 1) - 0xac00;
    return c >= 0 && c < 11172 && c % 28 ? n + "이" : n;
  }
  const fill = (text, who) => text.replaceAll("{P}", call(1 - who));

  /* ---------- 계산 ---------- */
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const complete = (ans) => QUESTIONS.every((q) => ans && ans[q.key] >= 1 && ans[q.key] <= MAX);
  const value = (ans, q) => (q.flip ? MAX + 1 - ans[q.key] : ans[q.key]);
  const average = (ans, set) => mean(QUESTIONS.filter((q) => q.set === set).map((q) => value(ans, q)));
  const typeOf = (a, v) => (a ? (v ? "F" : "A") : v ? "V" : "S");
  // 유형 판정: 두 점수를 기준(REF.cut)과 비교. maybe = 경계에 있을 때 될 수 있는 다른 유형들(없으면 뚜렷함)
  // flat = 거의 모든 문항에 같은 번호를 골라 판정하기 어려움 (거꾸로 묻는 문항이 섞여 있어 정말 그럴 수는 거의 없음)
  function score(ans) {
    const a = average(ans, "a"), v = average(ans, "v");
    const side = (k, x) => {
      const r = REF[k], hi = x > r.cut;
      return x >= Math.min(r.cut - r.err, r.alt) && x <= Math.max(r.cut + r.err, r.alt) ? [hi, !hi] : [hi];
    };
    const as = side("a", a), vs = side("v", v), all = as.flatMap((x) => vs.map((y) => typeOf(x, y)));
    const raw = QUESTIONS.filter((q) => q.set === "a" || q.set === "v").map((q) => ans[q.key]);
    const facets = FACETS.map((f) => { const n = mean(f.keys.map((k) => value(ans, QUESTIONS.find((q) => q.key === k)))); return { ...f, n, off: n - REF[f.set].cut }; }).sort((x, y) => y.off - x.off);
    return { a, v, type: all[0], maybe: all.slice(1), flat: Math.max(...SCALE.map((_, i) => raw.filter((x) => x === i + 1).length)) >= raw.length - 2,
      facets, areas: Object.fromEntries(AREAS.map(([k]) => [k, average(ans, k)])) };
  }
  const num = (n) => n.toFixed(1);
  // 왜 이 유형인지 — 점수를 평균과 견준 한 문단
  function why(s) {
    const cmp = (k, x) => { const d = x - REF[k].cut; return Math.abs(d) <= REF[k].err ? 0 : Math.sign(d); };
    const word = { "-1": "낮아요", 0: "비슷해요", 1: "높아요" }, link = { "-1": "낮고", 0: "비슷하고", 1: "높고" };
    const ca = cmp("a", s.a), cv = cmp("v", s.v);
    return `불안은 평균${ca ? "보다" : "과"} ${link[ca]}, 회피는 평균${cv ? "보다" : "과"} ${word[cv]}.`;
  }
  // 두 사람의 유형 → { title, good, care, talk }
  function pair(t0, t1) {
    const order = "SAVF", first = order.indexOf(t0) <= order.indexOf(t1) ? 0 : 1;
    const p = PAIRS[first === 0 ? t0 + t1 : t1 + t0];
    const put = (s) => s.replaceAll("{x}", call(first)).replaceAll("{y}", call(1 - first));
    return { title: p[0], good: put(p[1]), care: put(p[2]), talk: p[3] };
  }
  // 두 사람이 느낀 우리의 힘 — 높은 순서. gap: 두 사람이 다르게 느끼는 정도
  function areas(s0, s1) {
    return AREAS.map(([key, label]) => ({ key, label, by: [s0.areas[key], s1.areas[key]], avg: (s0.areas[key] + s1.areas[key]) / 2, gap: Math.abs(s0.areas[key] - s1.areas[key]) }))
      .sort((x, y) => y.avg - x.avg);
  }
  const act = (key) => ACTS.find((x) => x.key === key) || null;
  // 함께 해 볼 일 세 가지: 두 사람이 고른 것 먼저 → 더 키워 갈 힘(낮은 순서)에서 아직 안 해 본 것
  function plan(r0, r1, list) {
    const out = [];
    const add = (x) => { if (x && out.length < 3 && !out.includes(x)) out.push(x); };
    [r0, r1].forEach((r) => add(act(r.wish)));
    const grow = list.slice().reverse().flatMap((a) => ACTS.filter((x) => x.area === a.key));
    grow.filter((x) => !did(x.key)).forEach(add);
    grow.forEach(add);
    return out;
  }

  /* ---------- 조회 ---------- */
  const of = (who) => doc.items.results.filter((r) => r.who === who && complete(r.ans)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const latest = (who) => of(who)[0] || null;
  const latestType = (who) => doc.items.types.filter((r) => r.who === who && JJ.us16.complete(r.ans)).sort((a, b) => (a.date < b.date ? 1 : -1))[0] || null;
  const did = (key) => doc.items.did.find((x) => x.act === key) || null;
  const didCount = () => doc.items.did.length;
  const me = () => JJ.diary.me();   // 로그인한 사람 (모르면 -1)
  function save(who, ans, thanks, wish) {
    const date = JJ.date.toISO(JJ.date.today());
    send([{ coll: "results", item: { id: `us-p${who}-${date}`, who, date, ans, thanks: String(thanks || "").trim().slice(0, 300), wish: act(wish) ? wish : "" } }]);
  }
  function saveType(who, ans) {
    const date = JJ.date.toISO(JJ.date.today());
    send([{ coll: "types", item: { id: `ut-p${who}-${date}`, who, date, ans } }]);
  }
  function toggle(key) {
    if (did(key)) send([{ coll: "did", id: `ud-${key}`, del: true }]);
    else send([{ coll: "did", item: { id: `ud-${key}`, act: key, date: JJ.date.toISO(JJ.date.today()) } }]);
  }

  return { AREAS, QUESTIONS, SCALE, MAX, REF, FACETS, num, why, TYPES, PAIRS, ACTS, TALKS, name, call, fill, complete, score, pair, areas, plan, act, of, latest, latestType, saveType, did, didCount, me, save, toggle, attachCloud, refresh, syncState: () => sync };
})();
