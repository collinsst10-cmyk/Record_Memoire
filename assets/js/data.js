/**
 * 예시 데이터 (화면 확인용)
 * ---------------------------------------------------------
 * 실제 저장소(데이터베이스·클라우드)가 연결되기 전까지 사용하는 정적 데이터입니다.
 * 나중에 API로 교체할 때는 JJ.store 의 함수들만 바꾸면 화면 코드는 그대로 쓸 수 있습니다.
 *
 * Memory 구조
 *   id         고유 식별자 (URL에 사용)
 *   title      추억 제목
 *   date       "YYYY-MM-DD"
 *   place      장소
 *   album      앨범 id (albums 참고)
 *   excerpt    카드에 보이는 짧은 설명
 *   story      상세 화면 본문 (문단 배열)
 *   photos     실제 사진 URL 배열 — 비어 있으면 tone 색으로 임시 표시
 *   photoCount 앨범 사진 개수 표시용 (예시 값)
 *   tone       임시 사진 톤 (sand | clay | sage | dusk | stone | sea | night)
 *   featured   홈 대표 추억 여부
 */
window.JJ = window.JJ || {};

JJ.data = {
  albums: [
    { id: "travel",      name: "여행",   en: "Journeys",     tone: "sea",   description: "낯선 곳에서 함께 걸었던 길들" },
    { id: "date",        name: "데이트", en: "Dates",        tone: "clay",  description: "평범한 날을 특별하게 만든 시간" },
    { id: "daily",       name: "일상",   en: "Everyday",     tone: "stone", description: "아무 일 없던 날의 소소한 장면" },
    { id: "anniversary", name: "기념일", en: "Anniversaries", tone: "dusk",  description: "숫자로 남기고 싶은 날들" },
  ],

  memories: [
    {
      id: "first-walk",
      title: "벚꽃이 지던 날의 첫 산책",
      date: "2023-04-08",
      place: "서울 석촌호수",
      album: "anniversary",
      excerpt: "꽃잎이 거의 다 떨어진 호숫가를 한 바퀴 반이나 돌았다. 서로 말이 끊기지 않았던 첫날.",
      story: [
        "벚꽃 축제가 막 끝난 주말이었다. 사람도 꽃도 조금씩 빠져나간 호숫가를 생각보다 오래 걸었다.",
        "어색할 줄 알았는데 이상하게 말이 끊기지 않았다. 해가 지고 나서야 한 바퀴 반을 돌았다는 걸 알았다.",
      ],
      photos: [], photoCount: 8, tone: "dusk",
    },
    {
      id: "rainy-bookstore",
      title: "비 오는 오후, 동네 책방",
      date: "2023-06-17",
      place: "서울 연희동",
      album: "date",
      excerpt: "우산 하나로 둘이 걷다 피신한 작은 책방. 서로에게 한 권씩 골라주기로 했다.",
      story: [
        "갑자기 쏟아진 비를 피해 들어간 책방에서 서로에게 책을 한 권씩 골라주기로 했다.",
        "고른 이유는 집에 가서 첫 장을 펼칠 때까지 비밀로 하기로.",
      ],
      photos: [], photoCount: 5, tone: "stone",
    },
    {
      id: "jeju-summer",
      title: "여름의 제주, 동쪽 해안 따라",
      date: "2023-08-12",
      place: "제주 구좌읍",
      album: "travel",
      excerpt: "렌터카 창문을 내리고 해안도로를 달렸다. 목적지보다 길 위의 시간이 더 좋았던 첫 여행.",
      story: [
        "처음으로 함께 떠난 여행. 계획은 느슨하게, 동쪽 해안도로를 따라 마음에 드는 곳마다 멈췄다.",
        "세화 바다 앞에서 한참을 앉아 있었다. 바다 색이 시간마다 달라진다는 걸 그날 처음 알았다.",
        "숙소로 돌아오는 길, 노을이 너무 예뻐서 차를 세우고 둘 다 아무 말도 하지 않았다.",
      ],
      photos: [], photoCount: 42, tone: "sea",
    },
    {
      id: "day-100",
      title: "백 일, 작은 케이크 하나",
      date: "2023-07-16",
      place: "우리 동네 빵집",
      album: "anniversary",
      excerpt: "거창한 계획 대신 작은 케이크와 손편지. 촛불은 하나만 꽂았다.",
      story: [
        "백 일이라고 특별한 걸 하기보다는, 늘 가던 빵집에서 제일 작은 케이크를 샀다.",
        "서로에게 쓴 편지를 바꿔 읽었다. 생각보다 비슷한 문장이 많아서 웃었다.",
      ],
      photos: [], photoCount: 6, tone: "clay",
    },
    {
      id: "autumn-market",
      title: "가을 플리마켓에서 산 머그컵",
      date: "2023-10-21",
      place: "서울 성수동",
      album: "date",
      excerpt: "모양이 조금씩 다른 머그컵 두 개. 지금도 아침마다 쓰는 그 컵.",
      story: [
        "손으로 빚은 컵이라 모양이 조금씩 다 달랐다. 한참 고민하다 서로 어울리는 두 개를 골랐다.",
      ],
      photos: [], photoCount: 11, tone: "sand",
    },
    {
      id: "first-winter",
      title: "첫눈 오던 밤의 붕어빵",
      date: "2023-12-02",
      place: "서울 망원동",
      album: "daily",
      excerpt: "첫눈 소식에 나갔다가 붕어빵 한 봉지를 사서 돌아왔다. 슈크림 파와 팥 파의 대결.",
      story: [
        "첫눈이 온다는 소식에 늦은 밤 산책을 나갔다. 눈은 금방 그쳤지만 붕어빵은 따뜻했다.",
      ],
      photos: [], photoCount: 4, tone: "night",
    },
    {
      id: "gyeongju-spring",
      title: "경주, 천천히 걷는 봄",
      date: "2024-04-06",
      place: "경북 경주",
      album: "travel",
      excerpt: "대릉원 돌담길과 황리단길. 자전거를 빌렸지만 결국 대부분은 걸었다.",
      story: [
        "일 년을 맞아 떠난 경주. 자전거를 빌렸지만 풍경이 아까워서 결국 끌고 걸었다.",
        "밤의 동궁과 월지는 사진보다 훨씬 조용하고 따뜻했다.",
      ],
      photos: [], photoCount: 37, tone: "sage",
    },
    {
      id: "one-year",
      title: "일 년, 같은 호숫가로",
      date: "2024-04-08",
      place: "서울 석촌호수",
      album: "anniversary",
      excerpt: "처음 걸었던 길을 다시 걸었다. 이번엔 정확히 한 바퀴만.",
      story: [
        "경주에서 돌아온 다음 날, 처음 만났던 호숫가를 다시 찾았다. 같은 벤치는 찾지 못했지만 괜찮았다.",
      ],
      photos: [], photoCount: 14, tone: "dusk",
    },
    {
      id: "sunday-kitchen",
      title: "일요일 아침의 서툰 브런치",
      date: "2024-09-15",
      place: "우리 집 부엌",
      album: "daily",
      excerpt: "레시피 영상을 세 번 돌려보고 만든 프렌치토스트. 조금 탔지만 맛있었다.",
      story: [
        "늦잠을 자고 일어난 일요일, 처음으로 같이 브런치를 만들었다.",
        "프렌치토스트는 조금 탔고, 커피는 조금 진했다. 그래도 창가에서 먹으니 근사했다.",
      ],
      photos: [], photoCount: 7, tone: "sand",
    },
    {
      id: "busan-winter",
      title: "겨울 바다, 부산 영도",
      date: "2025-01-18",
      place: "부산 영도",
      album: "travel",
      excerpt: "흰여울마을 골목 끝에서 본 겨울 바다. 바람이 차서 오히려 더 또렷했다.",
      story: [
        "골목을 따라 내려가다 보면 갑자기 바다가 열린다. 차가운 바람에 둘 다 코끝이 빨개졌다.",
        "따뜻한 어묵 국물로 몸을 녹이고 나서야 사진을 찍을 여유가 생겼다.",
      ],
      photos: [], photoCount: 29, tone: "sea",
    },
    {
      id: "two-years",
      title: "두 번째 봄, 손으로 쓴 편지",
      date: "2025-04-08",
      place: "서울 북촌",
      album: "anniversary",
      excerpt: "한옥 찻집에서 서로에게 쓴 편지를 읽었다. 내년의 우리에게도 한 장씩.",
      story: [
        "이 년째 되는 날은 조용한 찻집에서 보냈다. 서로에게 한 장, 내년의 우리에게 한 장씩 편지를 썼다.",
        "내년의 편지는 봉투에 넣어 이 아카이브 어딘가에 함께 보관하기로 했다.",
      ],
      photos: [], photoCount: 9, tone: "clay",
    },
    {
      id: "night-picnic",
      title: "한강 밤 피크닉",
      date: "2025-06-28",
      place: "서울 반포한강공원",
      album: "date",
      excerpt: "돗자리 하나, 김밥 두 줄, 이어폰 한쪽씩. 분수 쇼가 끝날 때까지 앉아 있었다.",
      story: [
        "퇴근 후 급하게 떠난 피크닉. 준비물은 단출했지만 바람이 딱 좋았다.",
      ],
      photos: [], photoCount: 12, tone: "night",
    },
    {
      id: "kyoto-autumn",
      title: "교토의 가을, 단풍 사이로",
      date: "2025-11-08",
      place: "일본 교토",
      album: "travel",
      excerpt: "첫 해외여행. 이른 아침의 철학의 길은 생각보다 고요했고, 단풍은 생각보다 붉었다.",
      story: [
        "사람이 몰리기 전에 보자며 새벽같이 숙소를 나섰다. 철학의 길은 물소리만 들릴 만큼 조용했다.",
        "작은 절 마당에서 단풍잎 하나를 주워 수첩에 끼웠다. 이 기록의 표지가 될 사진도 그날 찍었다.",
        "돌아오는 비행기에서 다음 여행지를 벌써 정했다.",
      ],
      photos: [], photoCount: 64, tone: "clay", featured: true,
    },
    {
      id: "plants",
      title: "베란다에 들인 첫 화분",
      date: "2026-03-22",
      place: "우리 집 베란다",
      album: "daily",
      excerpt: "이름은 '초록이'. 물 주는 요일을 정하고 달력에 표시했다.",
      story: [
        "화원에서 한참을 고르다 키우기 쉽다는 작은 올리브 나무를 데려왔다.",
      ],
      photos: [], photoCount: 5, tone: "sage",
    },
    {
      id: "three-years",
      title: "세 번째 봄, 작년의 편지를 열다",
      date: "2026-04-08",
      place: "서울 석촌호수",
      album: "anniversary",
      excerpt: "작년에 써 둔 편지를 꺼내 읽었다. 그때의 바람 중 몇 가지는 정말 이루어졌다.",
      story: [
        "일 년 전 북촌에서 써 둔 편지를 열었다. 읽는 내내 둘 다 웃다가 조금 울었다.",
        "그리고 다시, 내년의 우리에게 편지를 썼다.",
      ],
      photos: [], photoCount: 10, tone: "dusk",
    },
    {
      id: "gangneung-coffee",
      title: "강릉, 바다 앞 커피 한 잔",
      date: "2026-08-15",
      place: "강원 강릉",
      album: "travel",
      excerpt: "안목해변 카페 거리에서 시작해 경포호까지. 하루에 커피를 네 잔이나 마셨다.",
      story: [
        "여름휴가는 가까운 바다로. 커피 거리의 창가 자리를 몇 번이나 옮겨 다녔다.",
        "저녁에는 경포호를 따라 자전거를 탔다. 이번에는 정말로 탔다.",
      ],
      photos: [], photoCount: 33, tone: "sea",
    },
    {
      id: "autumn-hike",
      title: "가을 산행, 북한산 둘레길",
      date: "2026-10-25",
      place: "서울 북한산",
      album: "date",
      excerpt: "정상 대신 둘레길을 택한 날. 천천히 걸으니 단풍이 더 잘 보였다.",
      story: [
        "정상까지 오르자는 계획은 출발 10분 만에 둘레길로 바뀌었다. 덕분에 단풍은 실컷 봤다.",
      ],
      photos: [], photoCount: 18, tone: "sand",
    },
    {
      id: "first-cold",
      title: "올해 첫 추위, 같이 뜬 목도리",
      date: "2026-11-21",
      place: "우리 집 거실",
      album: "daily",
      excerpt: "유튜브를 보며 같이 뜨기 시작한 목도리. 한쪽은 촘촘하고 한쪽은 느슨하다.",
      story: [
        "갑자기 추워진 주말, 털실 두 뭉치를 사 와서 목도리를 뜨기 시작했다.",
        "누가 뜬 부분인지 한눈에 보이는 목도리가 되었다. 그래서 더 마음에 든다.",
      ],
      photos: [], photoCount: 6, tone: "stone",
    },
  ],

  // 우리의 이야기 — 기억하고 싶은 순간 (짧은 문장)
  moments: [
    { date: "2023-04-08", text: "\"한 바퀴만 더 걸을까?\" — 처음 만난 날, 해가 지기 직전" },
    { date: "2023-08-12", text: "세화 바다 앞에서 말없이 앉아 있던 삼십 분" },
    { date: "2024-09-15", text: "조금 탄 프렌치토스트를 서로 맛있다고 우기던 아침" },
    { date: "2025-11-08", text: "철학의 길에서 주운 단풍잎 한 장" },
  ],
};
