/**
 * 도시별 추천 관광지 (여행장소 화면)
 * ---------------------------------------------------------
 *   일본: assets/data/spots/도시.json — 도시를 고를 때 한 번만 읽음. 도시를 늘릴 때는 파일 + JAPAN 한 줄
 *     한 줄: [고유 id, 한글, 일본어, 영문, 유형 기호, 테마 기호, 권장 시간, 소개, 위도, 경도, 주소, 사진(Commons 경로), 저작자, 라이선스]
 *     고유 id = Wikidata 번호(없으면 osm-번호). 위치 · 존재는 Wikidata · 일본어 위키백과 · OpenStreetMap, 사진은 Commons 자유 라이선스와 대조
 *   국내: assets/data/spots/kr-시도.json — 시 · 도마다 한 파일, 한 줄 끝에 시 · 군 · 구 번호(cities 의 순서). 국내는 시 · 도 + 시 · 군 · 구 이름으로 찾음(Wikidata 번호 없이도)
 *   프랑스 · 스위스: assets/data/spots/fr-도시.json · ch-도시.json (일본과 같은 모양, 세 번째 칸은 현지어 이름). 도시를 늘릴 때는 파일 + EUROPE 한 줄
 *   다른 나라: 아래 CITIES (처음 자료 그대로). 나중에 같은 파일 구조로 옮길 수 있음
 *   공개 데이터 추가 탐색 · 이름 검색은 사용자가 누를 때만(자료가 10곳보다 적은 일본 · 프랑스 · 스위스 도시는 처음 한 번), 찾은 곳은 JJ.travel 의 spots 에 쌓아 다시 부르지 않음
 * 키 · 결제가 필요한 서비스는 쓰지 않음
 */
window.JJ = window.JJ || {};

JJ.spots = (function () {
  const JAPAN = [
    { q: "Q35765", ko: "오사카", en: "Osaka", file: "osaka" }, // 68곳
    { q: "Q34600", ko: "교토", en: "Kyoto", file: "kyoto" }, // 103곳
    { q: "Q1490", ko: "도쿄", en: "Tokyo", file: "tokyo" }, // 74곳
    { q: "Q38283", ko: "요코하마", en: "Yokohama", file: "yokohama" }, // 30곳
    { q: "Q200267", ko: "가마쿠라", en: "Kamakura", file: "kamakura" }, // 26곳
    { q: "Q671040", ko: "하코네", en: "Hakone", file: "hakone" }, // 21곳
    { q: "Q235753", ko: "닛코", en: "Nikkō", file: "nikko" }, // 23곳
    { q: "Q319740", ko: "가와고에", en: "Kawagoe", file: "kawagoe" }, // 14곳
    { q: "Q11751", ko: "나고야", en: "Nagoya", file: "nagoya" }, // 42곳
    { q: "Q622594", ko: "다카야마", en: "Takayama", file: "takayama" }, // 19곳
    { q: "Q191130", ko: "가나자와", en: "Kanazawa", file: "kanazawa" }, // 24곳
    { q: "Q174691", ko: "시즈오카", en: "Shizuoka", file: "shizuoka" }, // 21곳
    { q: "Q213324", ko: "마쓰모토", en: "Matsumoto", file: "matsumoto" }, // 21곳
    { q: "Q1004231", ko: "후지카와구치코", en: "Fujikawaguchiko", file: "fujikawaguchiko" }, // 21곳
    { q: "Q48320", ko: "고베", en: "Kobe", file: "kobe" }, // 34곳
    { q: "Q169134", ko: "나라", en: "Nara", file: "nara" }, // 31곳
    { q: "Q326956", ko: "우지", en: "Uji", file: "uji" }, // 16곳
    { q: "Q209801", ko: "히메지", en: "Himeji", file: "himeji" }, // 20곳
    { q: "Q200747", ko: "와카야마", en: "Wakayama", file: "wakayama" }, // 22곳
    { q: "Q26600", ko: "후쿠오카", en: "Fukuoka", file: "fukuoka" }, // 42곳
    { q: "Q990455", ko: "유후인", en: "Yufu", file: "yufu" }, // 12곳
    { q: "Q273880", ko: "벳푸", en: "Beppu", file: "beppu" }, // 21곳
    { q: "Q38234", ko: "나가사키", en: "Nagasaki", file: "nagasaki" }, // 29곳
    { q: "Q199889", ko: "구마모토", en: "Kumamoto", file: "kumamoto" }, // 24곳
    { q: "Q15674", ko: "가고시마", en: "Kagoshima", file: "kagoshima" }, // 24곳
    { q: "Q188806", ko: "기타큐슈", en: "Kitakyushu", file: "kitakyushu" }, // 26곳
    { q: "Q204308", ko: "미야자키", en: "Miyazaki", file: "miyazaki" }, // 16곳
    { q: "Q37951", ko: "삿포로", en: "Sapporo", file: "sapporo" }, // 42곳
    { q: "Q242108", ko: "오타루", en: "Otaru", file: "otaru" }, // 17곳
    { q: "Q26418", ko: "하코다테", en: "Hakodate", file: "hakodate" }, // 26곳
    { q: "Q1355491", ko: "비에이", en: "Biei", file: "biei" }, // 17곳
    { q: "Q654738", ko: "후라노", en: "Furano", file: "furano" }, // 12곳
    { q: "Q200740", ko: "아사히카와", en: "Asahikawa", file: "asahikawa" }, // 20곳
    { q: "Q428989", ko: "노보리베쓰", en: "Noboribetsu", file: "noboribetsu" }, // 18곳
    { q: "Q34664", ko: "히로시마", en: "Hiroshima", file: "hiroshima" }, // 28곳
    { q: "Q200078", ko: "오카야마", en: "Okayama", file: "okayama" }, // 22곳
    { q: "Q467487", ko: "구라시키", en: "Kurashiki", file: "kurashiki" }, // 20곳
    { q: "Q696694", ko: "오노미치", en: "Onomichi", file: "onomichi" }, // 19곳
    { q: "Q200707", ko: "다카마쓰", en: "Takamatsu", file: "takamatsu" }, // 25곳
    { q: "Q200022", ko: "마쓰야마", en: "Matsuyama", file: "matsuyama" }, // 23곳
    { q: "Q46747", ko: "센다이", en: "Sendai", file: "sendai" }, // 35곳
    { q: "Q146790", ko: "아오모리", en: "Aomori", file: "aomori" }, // 22곳
    { q: "Q200077", ko: "모리오카", en: "Morioka", file: "morioka" }, // 23곳
    { q: "Q205526", ko: "야마가타", en: "Yamagata", file: "yamagata" }, // 17곳
    { q: "Q17139", ko: "아키타", en: "Akita", file: "akita" }, // 23곳
    { q: "Q181966", ko: "나하", en: "Naha", file: "naha" }, // 25곳
    { q: "Q1202976", ko: "온나", en: "Onna", file: "onna" }, // 17곳
    { q: "Q117604", ko: "나고", en: "Nago", file: "nago" }, // 22곳
    { q: "Q838366", ko: "이시가키", en: "Ishigaki", file: "ishigaki" }, // 20곳
    { q: "Q714636", ko: "미야코지마", en: "Miyakojima", file: "miyakojima" }, // 22곳
  ];
  // 프랑스 · 스위스 (assets/data/spots/fr-….json · ch-….json)
  const EUROPE = [
    { q: "Q90", cc: "FR", ko: "파리", en: "Paris", file: "fr-paris" }, // 104곳
    { q: "Q33959", cc: "FR", ko: "니스", en: "Nice", file: "fr-nice" }, // 27곳
    { q: "Q39984", cc: "FR", ko: "칸", en: "Cannes", file: "fr-cannes" }, // 18곳
    { q: "Q23482", cc: "FR", ko: "마르세유", en: "Marseille", file: "fr-marseille" }, // 24곳
    { q: "Q47465", cc: "FR", ko: "엑상프로방스", en: "Aix-en-Provence", file: "fr-aixenprovence" }, // 16곳
    { q: "Q6397", cc: "FR", ko: "아비뇽", en: "Avignon", file: "fr-avignon" }, // 18곳
    { q: "Q48292", cc: "FR", ko: "아를", en: "Arles", file: "fr-arles" }, // 22곳
    { q: "Q456", cc: "FR", ko: "리옹", en: "Lyon", file: "fr-lyon" }, // 30곳
    { q: "Q50189", cc: "FR", ko: "안시", en: "Annecy", file: "fr-annecy" }, // 17곳
    { q: "Q83236", cc: "FR", ko: "샤모니", en: "Chamonix", file: "fr-chamonix" }, // 18곳
    { q: "Q6602", cc: "FR", ko: "스트라스부르", en: "Strasbourg", file: "fr-strasbourg" }, // 23곳
    { q: "Q130994", cc: "FR", ko: "콜마르", en: "Colmar", file: "fr-colmar" }, // 18곳
    { q: "Q41876", cc: "FR", ko: "랭스", en: "Reims", file: "fr-reims" }, // 17곳
    { q: "Q1479", cc: "FR", ko: "보르도", en: "Bordeaux", file: "fr-bordeaux" }, // 25곳
    { q: "Q7880", cc: "FR", ko: "툴루즈", en: "Toulouse", file: "fr-toulouse" }, // 21곳
    { q: "Q6582", cc: "FR", ko: "카르카손", en: "Carcassonne", file: "fr-carcassonne" }, // 12곳
    { q: "Q6441", cc: "FR", ko: "몽펠리에", en: "Montpellier", file: "fr-montpellier" }, // 15곳
    { q: "Q7003", cc: "FR", ko: "디종", en: "Dijon", file: "fr-dijon" }, // 17곳
    { q: "Q30974", cc: "FR", ko: "루앙", en: "Rouen", file: "fr-rouen" }, // 15곳
    { q: "Q231720", cc: "FR", ko: "옹플뢰르", en: "Honfleur", file: "fr-honfleur" }, // 14곳
    { q: "Q163108", cc: "FR", ko: "생말로", en: "Saint-Malo", file: "fr-saintmalo" }, // 18곳
    { q: "Q12191", cc: "FR", ko: "낭트", en: "Nantes", file: "fr-nantes" }, // 14곳
    { q: "Q647", cc: "FR", ko: "렌", en: "Rennes", file: "fr-rennes" }, // 13곳
    { q: "Q648", cc: "FR", ko: "릴", en: "Lille", file: "fr-lille" }, // 17곳
    { q: "Q288", cc: "FR", ko: "투르", en: "Tours", file: "fr-tours" }, // 20곳
    { q: "Q132790", cc: "FR", ko: "비아리츠", en: "Biarritz", file: "fr-biarritz" }, // 14곳
    { q: "Q72", cc: "CH", ko: "취리히", en: "Zurich", file: "ch-zurich" }, // 29곳
    { q: "Q4191", cc: "CH", ko: "루체른", en: "Lucerne", file: "ch-lucerne" }, // 24곳
    { q: "Q68103", cc: "CH", ko: "인터라켄", en: "Interlaken", file: "ch-interlaken" }, // 23곳
    { q: "Q64004", cc: "CH", ko: "그린델발트", en: "Grindelwald", file: "ch-grindelwald" }, // 16곳
    { q: "Q64011", cc: "CH", ko: "라우터브루넨", en: "Lauterbrunnen", file: "ch-lauterbrunnen" }, // 13곳
    { q: "Q27494", cc: "CH", ko: "체르마트", en: "Zermatt", file: "ch-zermatt" }, // 19곳
    { q: "Q70", cc: "CH", ko: "베른", en: "Bern", file: "ch-bern" }, // 25곳
    { q: "Q78", cc: "CH", ko: "바젤", en: "Basel", file: "ch-basel" }, // 25곳
    { q: "Q71", cc: "CH", ko: "제네바", en: "Geneva", file: "ch-geneva" }, // 30곳
    { q: "Q807", cc: "CH", ko: "로잔", en: "Lausanne", file: "ch-lausanne" }, // 21곳
    { q: "Q69354", cc: "CH", ko: "몽트뢰", en: "Montreux", file: "ch-montreux" }, // 19곳
    { q: "Q36378", cc: "CH", ko: "프리부르", en: "Fribourg", file: "ch-fribourg" }, // 10곳
    { q: "Q69345", cc: "CH", ko: "뇌샤텔", en: "Neuchâtel", file: "ch-neuchatel" }, // 14곳
    { q: "Q68986", cc: "CH", ko: "생모리츠", en: "St. Moritz", file: "ch-stmoritz" }, // 20곳
    { q: "Q7024", cc: "CH", ko: "루가노", en: "Lugano", file: "ch-lugano" }, // 20곳
    { q: "Q11935", cc: "CH", ko: "로카르노", en: "Locarno", file: "ch-locarno" }, // 17곳
    { q: "Q25607", cc: "CH", ko: "장크트갈렌", en: "St. Gallen", file: "ch-stgallen" }, // 16곳
    { q: "Q9009", cc: "CH", ko: "샤프하우젠", en: "Schaffhausen", file: "ch-schaffhausen" }, // 11곳
  ];
  // 국내 시 · 도 → 파일 이름 (assets/data/spots/kr-….json)
  const KOREA = { 서울: "seoul", 부산: "busan", 대구: "daegu", 인천: "incheon", 광주: "gwangju", 대전: "daejeon", 울산: "ulsan", 세종: "sejong", 경기: "gyeonggi", 강원: "gangwon", 충북: "chungbuk", 충남: "chungnam", 전북: "jeonbuk", 전남: "jeonnam", 경북: "gyeongbuk", 경남: "gyeongnam", 제주: "jeju" };
  const CITIES = [
    { q: "Q1492", cc: "ES", ko: "바르셀로나", en: "Barcelona", spots: [
      ["Q48435","사그라다 파밀리아","Sagrada Família","h","1시간 30분~2시간","가우디가 설계하고 지금도 짓고 있는 대성당이에요.","thumb/7/78/SF_maig_2026.jpg/960px-SF_maig_2026.jpg","Canaan","CC BY-SA 4.0",41.40369,2.17433],
      ["Q212867","구엘 공원","Park Güell","n","1시간 30분~2시간","모자이크 벤치와 도마뱀 조형물이 있는 가우디의 공원이에요.","thumb/d/da/Reptil_Parc_Guell_Barcelona.jpg/960px-Reptil_Parc_Guell_Barcelona.jpg","Baikonur","CC BY-SA 3.0",41.41361,2.15278],
      ["Q461371","카사 바트요","Casa Batlló","h","1시간~1시간 30분","바다를 떠올리게 하는 곡선과 색유리의 가우디 건축이에요.","thumb/b/bf/Casa_Batllo_Overview_Barcelona_Spain_cut.jpg/960px-Casa_Batllo_Overview_Barcelona_Spain_cut.jpg","ChristianSchd","CC BY-SA 3.0",41.39158,2.16492],
      ["Q207870","카사 밀라","La Pedrera, Barcelona","h","1시간~1시간 30분","물결치는 돌 외벽과 독특한 옥상 굴뚝이 인상적이에요.","thumb/d/de/Casa_Mil%C3%A0%2C_general_view.jpg/960px-Casa_Mil%C3%A0%2C_general_view.jpg","Thomas Ledl","CC BY-SA 4.0",41.39528,2.16167],
      ["Q850593","람블라스 거리","La Rambla, Barcelona","s","1~2시간","가로수와 노점이 이어지는 바르셀로나의 보행 거리예요.","thumb/f/f2/15-10-27-Vista_des_de_l%27est%C3%A0tua_de_Colom_a_Barcelona-WMA_2791.jpg/960px-15-10-27-Vista_des_de_l%27est%C3%A0tua_de_Colom_a_Barcelona-WMA_2791.jpg","Ralf Roletschek","GFDL 1.2",41.38139,2.17306],
      ["Q1334899","보케리아 시장","La Boqueria","s","1시간","과일과 하몬, 타파스를 맛보는 활기찬 시장이에요.","thumb/a/aa/Front_of_Mercat_de_Boqueria.jpg/960px-Front_of_Mercat_de_Boqueria.jpg","Thingstodoinbarcelona","CC BY-SA 4.0",41.38194,2.17194],
      ["Q17154","고딕 지구","Gothic Quarter, Barcelona","s","2시간","중세 골목과 작은 광장이 얽힌 구시가지예요.","thumb/8/8c/Palau_Reial_Major_2574.jpg/960px-Palau_Reial_Major_2574.jpg","C messier","CC BY-SA 4.0",41.38278,2.17694],
      ["Q17155","바르셀로나 대성당","Barcelona Cathedral","h","1시간","고딕 지구 중심의 대성당. 거위가 사는 안뜰이 있어요.","thumb/6/63/Barcelona_Cathedral_Saint_Eulalia.jpg/960px-Barcelona_Cathedral_Saint_Eulalia.jpg","Fernando","CC BY-SA 4.0",41.38389,2.17639],
      ["Q2500125","몬주익성","Montjuïc Castle","v","1시간 30분","언덕 위 요새에서 항구와 시내를 내려다봐요.","thumb/d/de/%CE%9A%CE%AC%CF%83%CF%84%CF%81%CE%BF_%CE%9C%CE%BF%CE%BD%CE%B6%CE%BF%CF%85%CE%AF%CE%BA_3231_-_3233.jpg/960px-%CE%9A%CE%AC%CF%83%CF%84%CF%81%CE%BF_%CE%9C%CE%BF%CE%BD%CE%B6%CE%BF%CF%85%CE%AF%CE%BA_3231_-_3233.jpg","C messier","CC BY-SA 4.0",41.36333,2.16611],
      ["Q11953660","벙커 델 카르멜","Turó de la Rovira","v","1시간","옛 방공포 진지에서 바르셀로나 전경과 노을을 봐요.","thumb/b/b8/Vista_Barcelona_des_del_Tur%C3%B3_de_la_Rovira.jpg/960px-Vista_Barcelona_des_del_Tur%C3%B3_de_la_Rovira.jpg","Toniher","CC BY-SA 3.0",41.4194,2.16174],
      ["Q377070","바르셀로네타 해변","La Barceloneta, Barcelona","n","1~2시간","시내에서 걸어갈 수 있는 지중해 해변 지구예요.","thumb/2/2b/Aerial_view_of_Barceloneta_Beach_and_Port_Vell_in_Barcelona%2C_Spain_%2851226238126%29.jpg/960px-Aerial_view_of_Barceloneta_Beach_and_Port_Vell_in_Barcelona%2C_Spain_%2851226238126%29.jpg","dronepicr","CC BY 2.0",41.37989,2.18936],
      ["Q159848","캄 노우","Camp Nou","f","1시간 30분~2시간","FC 바르셀로나의 홈구장이에요.","thumb/f/fc/Camp_Nou_aerial_%28cropped%29.jpg/960px-Camp_Nou_aerial_%28cropped%29.jpg","Oh-Barcelona.com from Barcelona, Spain","CC BY 2.0",41.3808,2.1228],
    ] },
    { q: "Q8717", cc: "ES", ko: "세비야", en: "Seville", spots: [
      ["Q231606","세비야 대성당","Seville Cathedral","h","1시간 30분~2시간","콜럼버스의 묘가 있는 세계 최대급 고딕 성당이에요.","thumb/f/f1/Exterior_of_the_Cathedral_of_Seville_20180719.jpg/960px-Exterior_of_the_Cathedral_of_Seville_20180719.jpg","Suicasmo","CC BY-SA 4.0",37.38589,-5.99306],
      ["Q834479","히랄다 탑","Giralda","v","1시간","이슬람 첨탑을 고친 종탑. 경사로를 올라 시내를 내려다봐요.","thumb/2/2c/Giralda_de_Sevilla_%283%29.jpg/960px-Giralda_de_Sevilla_%283%29.jpg","Alberto-g-rovi","CC BY 4.0",37.38619,-5.99242],
      ["Q498261","세비야 알카사르","Alcázar of Seville","h","2시간","무데하르 양식 궁전과 아름다운 정원이 있는 왕궁이에요.","thumb/5/5d/Patio_de_las_doncellas001.JPG/960px-Patio_de_las_doncellas001.JPG","لا روسا","CC BY-SA 3.0",37.38443,-5.99119],
      ["Q956018","스페인 광장","Plaza de España, Seville","h","1시간","반원형 건물과 타일 벤치, 운하가 있는 광장이에요.","thumb/b/b6/Plaza_de_Espa%C3%B1a_%28Sevilla%29_-_01.jpg/960px-Plaza_de_Espa%C3%B1a_%28Sevilla%29_-_01.jpg","Carlos Delgado","CC BY-SA 4.0",37.37694,-5.98694],
      ["Q3087671","메트로폴 파라솔","Metropol Parasol","v","1시간","거대한 목조 구조물 위 산책로에서 노을과 야경을 봐요.","thumb/4/40/Setas_2022An006.jpg/960px-Setas_2022An006.jpg","Anual","CC BY-SA 4.0",37.39325,-5.99188],
      ["Q2627907","마리아 루이사 공원","Parque de María Luisa","n","1시간","분수와 타일 벤치, 나무 그늘이 있는 큰 공원이에요.","thumb/4/48/Parque_de_Maria_Luisa%2C_Sevilla.jpg/960px-Parque_de_Maria_Luisa%2C_Sevilla.jpg","Roberta Morea from Madrid","CC BY-SA 2.0",37.37482,-5.98857],
      ["Q943873","황금의 탑","Torre del Oro","h","30분","과달키비르 강가를 지키던 13세기 망루예요.","thumb/e/e3/Torre_del_oro_laurels_Seville_Andalusia_Spain.jpg/960px-Torre_del_oro_laurels_Seville_Andalusia_Spain.jpg","Jebulon","CC0",37.38244,-5.99647],
      ["Q957828","트리아나","Triana, Seville","s","1~2시간","도자기와 플라멩코 전통이 살아 있는 강 건너 동네예요.","thumb/7/78/Seville_%28Spain%29_-_48502181917.jpg/960px-Seville_%28Spain%29_-_48502181917.jpg","Jose A.","CC BY 2.0",37.38358,-6.0052],
    ] },
    { q: "Q2807", cc: "ES", ko: "마드리드", en: "Madrid", spots: [
      ["Q160112","프라도 미술관","Museo del Prado","h","2~3시간","벨라스케스와 고야의 작품을 소장한 스페인 대표 미술관이에요.","thumb/6/68/Museo_del_Prado_2016_%2825185969599%29.jpg/960px-Museo_del_Prado_2016_%2825185969599%29.jpg","Emilio J. Rodríguez Posada","CC BY-SA 2.0",40.4139,-3.6922],
      ["Q171517","마드리드 왕궁","Royal Palace of Madrid","h","1시간 30분~2시간","화려한 방이 이어지는 서유럽 최대급 왕궁이에요.","thumb/9/9b/Palacio_Real_de_Madrid_Julio_2016_%28cropped%29.jpg/960px-Palacio_Real_de_Madrid_Julio_2016_%28cropped%29.jpg","Tim Adams","CC BY-SA 4.0",40.41806,-3.71417],
      ["Q1131807","레티로 공원","Parque del Buen Retiro","n","1시간 30분~2시간","호수에서 배를 타고 수정궁을 볼 수 있는 공원이에요.","thumb/0/02/June_Parc_Retiro_Madrid_-_Mythos_Spain_Photography_2014_-_panoramio_%288%29.jpg/960px-June_Parc_Retiro_Madrid_-_Mythos_Spain_Photography_2014_-_panoramio_%288%29.jpg","pictures Jettcom","CC BY 3.0",40.415,-3.68389],
      ["Q1123493","마요르 광장","Plaza Mayor, Madrid","s","30분~1시간","붉은 건물로 둘러싸인 마드리드의 중심 광장이에요.","thumb/1/18/Madrid%2C_Plaza_Mayor%2C_2016%2C_%2802%29.jpg/960px-Madrid%2C_Plaza_Mayor%2C_2016%2C_%2802%29.jpg","Draceane","CC BY-SA 4.0",40.41536,-3.70739],
      ["Q427163","푸에르타 델 솔","Puerta del Sol","s","30분~1시간","곰과 마드로뇨 나무 동상이 있는 도심 광장이에요.","thumb/3/31/Puerta_del_Sol_%28Madrid%29_10.jpg/960px-Puerta_del_Sol_%28Madrid%29_10.jpg","Tomás Fano","CC BY-SA 2.0",40.41694,-3.70361],
      ["Q460889","레이나 소피아 미술관","Museo Nacional Centro de Arte Reina Sofía","h","2시간","피카소의 게르니카를 전시하는 현대 미술관이에요.","thumb/9/97/MNCARS_05.jpg/960px-MNCARS_05.jpg","Luis García (Zaqarbal)","CC BY-SA 3.0",40.4086,-3.694],
      ["Q6770825","산미겔 시장","Market of San Miguel","s","1시간","유리와 철로 지은 건물에서 타파스를 즐기는 시장이에요.","thumb/6/6e/Mercado_de_San_Miguel_%28Madrid%29_04.jpg/960px-Mercado_de_San_Miguel_%28Madrid%29_04.jpg","Juan Antonio Flores Segal from Madrid (Spain)","CC BY 2.0",40.41544,-3.70887],
      ["Q1140249","데보드 신전","Temple of Debod","v","1시간","이집트에서 옮겨 온 신전. 노을 명소로 유명해요.","5/51/Templo_de_Debod_Madrid.JPG","작자 미상","CC BY-SA 2.0",40.42405,-3.71778],
      ["Q1324163","그란 비아","Gran Vía, Madrid","s","1시간 30분","극장과 상점이 이어지는 마드리드의 번화가예요.","thumb/9/92/Gran_V%C3%ADa_%28Madrid%29_1.jpg/960px-Gran_V%C3%ADa_%28Madrid%29_1.jpg","Felipe Gabaldón","CC BY 2.0",40.42,-3.70361],
    ] },
    { q: "Q220", cc: "IT", ko: "로마", en: "Rome", spots: [
      ["Q10285","콜로세움","Colosseum","h","1시간 30분~2시간","고대 로마 검투 경기가 열리던 거대한 원형 경기장이에요.","thumb/d/de/Colosseo_2020.jpg/960px-Colosseo_2020.jpg","FeaturedPics","CC BY-SA 4.0",41.8903,12.4922],
      ["Q180212","포로 로마노","Roman Forum","h","1시간 30분~2시간","고대 로마의 정치와 생활 중심지 유적이에요.","thumb/6/6a/Foro_Romano_Musei_Capitolini_Roma.jpg/960px-Foro_Romano_Musei_Capitolini_Roma.jpg","This Photo was taken by Wolfgang Moroder. Feel free to use m","CC BY-SA 3.0",41.8922,12.4852],
      ["Q99309","판테온","Pantheon, Rome","h","30분~1시간","돔 천장의 구멍으로 빛이 드는 고대 신전이에요.","thumb/7/7b/Pantheon_%28Rome%29_-_Right_side_and_front.jpg/960px-Pantheon_%28Rome%29_-_Right_side_and_front.jpg","NikonZ7II","CC BY-SA 4.0",41.8986,12.4768],
      ["Q185382","트레비 분수","Trevi Fountain","s","30분","동전을 던지면 로마에 다시 온다는 이야기로 유명해요.","thumb/c/c7/Trevi_Fountain_-_Roma.jpg/960px-Trevi_Fountain_-_Roma.jpg","NikonZ7II","CC BY-SA 4.0",41.90083,12.48306],
      ["Q848072","스페인 계단","Spanish Steps","s","30분~1시간","트리니타 데이 몬티 성당으로 이어지는 135개의 계단이에요.","thumb/4/4b/Scalinata_della_Trinit%C3%A0_dei_Monti.jpg/960px-Scalinata_della_Trinit%C3%A0_dei_Monti.jpg","Hugo DK","CC BY-SA 4.0",41.9061,12.4828],
      ["Q463400","나보나 광장","Piazza Navona","s","30분~1시간","베르니니의 4대강 분수가 있는 바로크 광장이에요.","thumb/2/20/Piazza_Navona_Gange_fontana_dei_Fiumi_Roma.jpg/960px-Piazza_Navona_Gange_fontana_dei_Fiumi_Roma.jpg","This Photo was taken by Wolfgang Moroder. Feel free to use m","CC BY-SA 3.0",41.899,12.4731],
      ["Q841506","보르게세 미술관","Galleria Borghese","h","2시간","베르니니 조각과 카라바조 그림을 소장한 미술관이에요.","thumb/5/50/Roma_Museo_Borghese.jpg/960px-Roma_Museo_Borghese.jpg","Blackcat","CC BY-SA 4.0",41.9142,12.4922],
      ["Q486382","산탄젤로성","Castel Sant'Angelo","v","1시간 30분","황제의 무덤에서 요새가 된 성. 옥상 전망이 좋아요.","thumb/5/57/Castel_Sant%27Angelo_at_Night.jpg/960px-Castel_Sant%27Angelo_at_Night.jpg","Livioandronico2013","CC BY-SA 4.0",41.9031,12.4663],
      ["Q12512","성 베드로 대성당","St. Peter's Basilica","h","1시간 30분~2시간","미켈란젤로의 피에타와 돔이 있는 바티칸의 대성당이에요.","thumb/f/f5/Basilica_di_San_Pietro_in_Vaticano_September_2015-1a.jpg/960px-Basilica_di_San_Pietro_in_Vaticano_September_2015-1a.jpg","Alvesgaspar","CC BY-SA 4.0",41.90222,12.45333],
      ["Q182955","바티칸 박물관","Vatican Museums","h","3~4시간","시스티나 성당 천장화까지 이어지는 방대한 미술관이에요.","thumb/0/0e/Mura_vaticane_-_ingresso_ai_Musei_00410.JPG/960px-Mura_vaticane_-_ingresso_ai_Musei_00410.JPG","user:Lalupa","CC BY-SA 3.0",41.9064,12.4544],
      ["Q914255","트라스테베레","Trastevere","s","2시간","담쟁이 골목과 식당이 많은 강 건너 동네예요.","thumb/d/de/Santa_Maria_in_Trastevere_fountain.jpg/960px-Santa_Maria_in_Trastevere_fountain.jpg","Jensens","Public domain",41.88722,12.46556],
    ] },
    { q: "Q2044", cc: "IT", ko: "피렌체", en: "Florence", spots: [
      ["Q191739","피렌체 대성당","Florence Cathedral","h","1시간 30분~2시간","브루넬레스키의 붉은 돔이 돋보이는 두오모예요.","thumb/7/77/Florence_Duomo_from_Michelangelo_hill.jpg/960px-Florence_Duomo_from_Michelangelo_hill.jpg","Petar Milošević","CC BY-SA 4.0",43.77306,11.25694],
      ["Q51252","우피치 미술관","Uffizi","h","2~3시간","보티첼리의 비너스의 탄생을 만나는 르네상스 미술관이에요.","thumb/d/d7/Florence%2C_Italy_-_panoramio_%28125%29.jpg/960px-Florence%2C_Italy_-_panoramio_%28125%29.jpg","Arek N.","CC BY-SA 3.0",43.7683,11.2553],
      ["Q208633","베키오 다리","Ponte Vecchio","s","30분","보석 가게가 늘어선 아르노강의 오래된 다리예요.","thumb/2/20/Ponte_Vecchio_sobre_el_r%C3%ADo_Arno%2C_Florencia%2C_Italia%2C_2022-09-19%2C_DD_02.jpg/960px-Ponte_Vecchio_sobre_el_r%C3%ADo_Arno%2C_Florencia%2C_Italia%2C_2022-09-19%2C_DD_02.jpg","Diego Delso","CC BY-SA 4.0",43.76799,11.25316],
      ["Q271928","베키오 궁전","Palazzo Vecchio","h","1시간 30분","시뇨리아 광장에 선 피렌체의 옛 시청사예요.","thumb/b/b3/Piazza_della_signoria%2C_palazzo_vecchio%2C_veduta_01.jpg/960px-Piazza_della_signoria%2C_palazzo_vecchio%2C_veduta_01.jpg","Francesco Bini","CC BY-SA 4.0",43.7694,11.2561],
      ["Q1348158","미켈란젤로 광장","Piazzale Michelangelo","v","1시간","피렌체 전경과 노을을 바라보는 언덕 위 광장이에요.","thumb/d/da/Blick_auf_und_vom_Piazzale_Michelangelo_%28LM28908%29.jpg/960px-Blick_auf_und_vom_Piazzale_Michelangelo_%28LM28908%29.jpg","Michael Wittwer","CC BY-SA 4.0",43.76278,11.26506],
      ["Q10855544","아카데미아 미술관","Galleria dell'Accademia","h","1시간~1시간 30분","미켈란젤로의 다비드상 원작이 있는 미술관이에요.","thumb/d/d1/Florence_13_09_07_817000.jpeg/960px-Florence_13_09_07_817000.jpeg","Robot8A","CC BY-SA 4.0",43.7769,11.2589],
      ["Q888825","보볼리 정원","Boboli Gardens","n","1시간 30분~2시간","피티 궁전 뒤로 펼쳐진 이탈리아식 정원이에요.","thumb/7/7e/Jard%C3%ADn_de_B%C3%B3boli%2C_Florencia%2C_Italia%2C_2022-09-19%2C_DD_26.jpg/960px-Jard%C3%ADn_de_B%C3%B3boli%2C_Florencia%2C_Italia%2C_2022-09-19%2C_DD_26.jpg","Diego Delso","CC BY-SA 4.0",43.7625,11.24833],
      ["Q51177","산타 크로체 성당","Santa Croce, Florence","h","1시간","미켈란젤로와 갈릴레이가 잠든 성당이에요.","thumb/b/b7/ITA_Firenze_Basilica_di_Santa_Croce_2.jpg/960px-ITA_Firenze_Basilica_di_Santa_Croce_2.jpg","Grueslayer","CC BY-SA 4.0",43.76842,11.26272],
    ] },
    { q: "Q641", cc: "IT", ko: "베네치아", en: "Venice", spots: [
      ["Q217527","산마르코 광장","Piazza San Marco","s","1시간","회랑으로 둘러싸인 베네치아의 중심 광장이에요.","thumb/1/17/Piazza_San_Marco_%28Venice%29_at_night-msu-2021-6449-.jpg/960px-Piazza_San_Marco_%28Venice%29_at_night-msu-2021-6449-.jpg","Matthias Süßen","CC BY-SA 4.0",45.43389,12.33806],
      ["Q172988","산마르코 대성당","St Mark's Basilica","h","1시간","황금빛 모자이크로 덮인 비잔틴 양식 성당이에요.","thumb/5/51/Venice_-_St._Marc%27s_Basilica_01.jpg/960px-Venice_-_St._Marc%27s_Basilica_01.jpg","Nino Barbieri","CC BY-SA 2.5",45.43444,12.33972],
      ["Q189883","두칼레 궁전","Doge's Palace","h","1시간 30분~2시간","베네치아 총독이 머물던 고딕 궁전이에요.","thumb/4/4d/%28Venice%29_Doge%27s_Palace_facing_the_sea.jpg/960px-%28Venice%29_Doge%27s_Palace_facing_the_sea.jpg","Didier Descouens","CC BY-SA 4.0",45.4337,12.3405],
      ["Q52505","리알토 다리","Rialto Bridge","s","30분","대운하에서 가장 오래된 하얀 돌다리예요.","thumb/0/0b/Rialto_2025_4.jpg/960px-Rialto_2025_4.jpg","kallerna","CC BY-SA 4.0",45.438,12.336],
      ["Q754194","산마르코 종탑","St Mark's Campanile","v","1시간","높이 약 99m 종탑에서 석호와 지붕을 내려다봐요.","thumb/8/8c/Campanile_of_St._Mark%27s_Basilica_-_remote_view.jpg/960px-Campanile_of_St._Mark%27s_Basilica_-_remote_view.jpg","Orlando Paride","CC BY-SA 4.0",45.434,12.339],
      ["Q309243","대운하","Grand Canal (Venice)","f","1시간","수상버스나 곤돌라를 타고 궁전들을 보는 큰 물길이에요.","thumb/1/17/Panorama_of_Canal_Grande_and_Ponte_di_Rialto%2C_Venice_-_September_2017.jpg/960px-Panorama_of_Canal_Grande_and_Ponte_di_Rialto%2C_Venice_-_September_2017.jpg","Martin Falbisoner","CC BY-SA 4.0",45.44222,12.32639],
      ["Q52439","부라노섬","Burano","s","2~3시간","알록달록한 집과 레이스로 유명한 섬이에요.","thumb/c/c4/Burano_Vendig_Aug_2021_4.jpg/960px-Burano_Vendig_Aug_2021_4.jpg","Kasa Fue","CC BY-SA 4.0",45.486,12.417],
      ["Q52437","무라노섬","Murano","f","2시간","유리 공예 공방을 구경할 수 있는 섬이에요.","thumb/9/98/Aerial_photographs_of_Venice_2013%2C_Anton_Nossik%2C_009.jpg/960px-Aerial_photographs_of_Venice_2013%2C_Anton_Nossik%2C_009.jpg","Anton Nosik","CC BY 3.0",45.4575,12.35361],
    ] },
    { q: "Q84", cc: "GB", ko: "런던", en: "London", spots: [
      ["Q6373","대영박물관","British Museum","h","2~3시간","로제타석을 비롯한 세계 문명 유물을 전시해요.","thumb/1/1b/British_Museum_from_NE_2_%28cropped%29.JPG/960px-British_Museum_from_NE_2_%28cropped%29.JPG","Ham","CC BY-SA 3.0",51.5194,-0.1269],
      ["Q62378","런던 탑","Tower of London","h","2~3시간","왕관 보석을 전시하는 천 년 역사의 요새예요.","thumb/2/2c/Tower_of_London_viewed_from_the_River_Thames.jpg/960px-Tower_of_London_viewed_from_the_River_Thames.jpg","Bob Collowan","CC BY-SA 3.0",51.50806,-0.07611],
      ["Q83125","타워 브리지","Tower Bridge","v","1시간","다리가 열리는 템스강의 상징. 유리 바닥 통로도 있어요.","thumb/7/71/London_-_London_Tower_Bridge_-_140806_171049.jpg/960px-London_-_London_Tower_Bridge_-_140806_171049.jpg","Barcex","CC BY-SA 3.0",51.5056,-0.0753],
      ["Q42182","버킹엄 궁전","Buckingham Palace","h","1시간","근위병 교대식으로 유명한 영국 왕실 궁전이에요.","thumb/b/b4/Buckingham_Palace%2C_London_-_April_2009.jpg/960px-Buckingham_Palace%2C_London_-_April_2009.jpg","Diliff","CC BY-SA 3.0",51.50083,-0.14194],
      ["Q5933","웨스트민스터 사원","Westminster Abbey","h","1시간 30분~2시간","왕의 대관식이 열리는 고딕 성당이에요.","thumb/4/47/Westminster-Abbey.JPG/960px-Westminster-Abbey.JPG","Σπάρτακος","CC BY-SA 3.0",51.49944,-0.1275],
      ["Q41225","빅 벤","Big Ben","h","30분","국회의사당 옆 엘리자베스 타워의 종과 시계예요.","thumb/0/05/Elizabeth_Tower_and_the_north_front_of_the_Palace_of_Westminster%2C_London.jpg/960px-Elizabeth_Tower_and_the_north_front_of_the_Palace_of_Westminster%2C_London.jpg","Christian David","CC BY-SA 4.0",51.5007,-0.1245],
      ["Q160659","런던 아이","London Eye","v","1시간","템스강변의 대관람차에서 런던을 둘러봐요.","thumb/a/a8/London_Eye_seen_from_the_north_bank_of_the_Thames%2C_London.jpg/960px-London_Eye_seen_from_the_north_bank_of_the_Thames%2C_London.jpg","Christian David","CC BY-SA 4.0",51.5033,-0.1194],
      ["Q123738","하이드 파크","Hyde Park, London","n","1시간 30분","서펜타인 호수가 있는 런던 도심의 넓은 공원이에요.","thumb/4/49/Hyde_Park_July_2015-1.jpg/960px-Hyde_Park_July_2015-1.jpg","Alvesgaspar","CC BY-SA 4.0",51.50861,-0.16361],
      ["Q894072","버로우 마켓","Borough Market","s","1시간 30분","치즈와 빵, 길거리 음식이 모인 오래된 식품 시장이에요.","thumb/b/bf/Borough_Market_%284701274756%29.jpg/960px-Borough_Market_%284701274756%29.jpg","Jeremy Keith from Brighton & Hove, United Kingdom","CC BY 2.0",51.50556,-0.09083],
      ["Q55019","코번트 가든","Covent Garden","s","1~2시간","상점과 거리 공연이 이어지는 옛 시장 건물이에요.","thumb/6/6d/%E6%9F%AF%E8%8A%AC%E5%9C%92_%2840400019900%29.jpg/960px-%E6%9F%AF%E8%8A%AC%E5%9C%92_%2840400019900%29.jpg","Wei-Te Wong from Taipei City, Taiwan, Republic of China","CC BY-SA 2.0",51.5125,-0.1225],
      ["Q180788","내셔널 갤러리","National Gallery","h","2시간","고흐의 해바라기를 볼 수 있는 트라팔가 광장의 미술관이에요.","thumb/f/f6/Galer%C3%ADa_Nacional%2C_Londres%2C_Inglaterra%2C_2014-08-07%2C_DD_036.JPG/960px-Galer%C3%ADa_Nacional%2C_Londres%2C_Inglaterra%2C_2014-08-07%2C_DD_036.JPG","Diego Delso","CC BY-SA 4.0",51.5089,-0.1283],
    ] },
    { q: "Q1085", cc: "CZ", ko: "프라하", en: "Prague", spots: [
      ["Q204871","카를교","Charles Bridge","v","30분~1시간","성인 조각상이 늘어선 블타바강의 옛 돌다리예요.","thumb/2/20/Prague_07-2016_View_from_Petrinska_Tower_img2.jpg/960px-Prague_07-2016_View_from_Petrinska_Tower_img2.jpg","A.Savin","FAL",50.08639,14.41194],
      ["Q193369","프라하성","Prague Castle","h","2~3시간","언덕 위에 성당과 궁전이 모여 있는 거대한 성이에요.","thumb/8/80/Castillo_de_Praga%2C_Praga%2C_Rep%C3%BAblica_Checa%2C_2022-07-02%2C_DD_209.jpg/960px-Castillo_de_Praga%2C_Praga%2C_Rep%C3%BAblica_Checa%2C_2022-07-02%2C_DD_209.jpg","Diego Delso","CC BY-SA 4.0",50.09,14.4],
      ["Q5949","성 비투스 대성당","St. Vitus Cathedral","h","1시간","무하의 스테인드글라스가 있는 프라하성의 고딕 성당이에요.","thumb/9/99/Praha%2C_Katedr%C3%A1la%2C_JV_01.jpg/960px-Praha%2C_Katedr%C3%A1la%2C_JV_01.jpg","o¬.","CC BY 2.0",50.09083,14.40056],
      ["Q421678","구시가지 광장","Old Town Square","s","1시간","파스텔빛 건물로 둘러싸인 프라하의 중심 광장이에요.","thumb/4/44/Prague_07-2016_View_from_Old_Town_Hall_Tower_img3.jpg/960px-Prague_07-2016_View_from_Old_Town_Hall_Tower_img3.jpg","A.Savin","FAL",50.0875,14.4214],
      ["Q729370","프라하 천문시계","Prague astronomical clock","h","30분","정각마다 인형이 움직이는 1410년의 시계예요.","f/f4/Prague_Clock_Tower.jpg","James Grimmelmann","CC BY 2.0",50.08701,14.42092],
      ["Q12256","페트르진 전망탑","Petřín Lookout Tower","v","1시간 30분","언덕 위 에펠탑을 닮은 전망탑이에요.","thumb/1/1d/Prague_07-2016_View_from_Lesser_Town_Nicholas_Church_img5.jpg/960px-Prague_07-2016_View_from_Lesser_Town_Nicholas_Church_img5.jpg","A.Savin","FAL",50.08354,14.39505],
      ["Q1630131","존 레논 벽","Lennon Wall","s","30분","노랫말과 그래피티로 뒤덮인 벽이에요.","thumb/a/a3/JohnLennonWall.jpg/960px-JohnLennonWall.jpg","Adam Zivner","CC BY-SA 3.0",50.08624,14.40695],
      ["Q244816","댄싱 하우스","Dancing House","h","30분","춤추는 남녀를 닮은 현대 건축물이에요.","thumb/4/42/La_Casa_Danzante_de_Praga_1.JPG/960px-La_Casa_Danzante_de_Praga_1.JPG","No machine-readable author provided. Chosovi assumed (based ","CC BY-SA 2.5",50.07556,14.41417],
      ["Q616334","비셰흐라드","Vyšehrad","n","1시간 30분","강이 내려다보이는 언덕 요새와 공원이에요.","thumb/e/e6/Praha_2%2C_Pevnost_Vy%C5%A1ehrad_20170808_014.jpg/960px-Praha_2%2C_Pevnost_Vy%C5%A1ehrad_20170808_014.jpg","Tilman2007","CC BY-SA 4.0",50.06417,14.41944],
    ] },
    { q: "Q1741", cc: "AT", ko: "빈", en: "Vienna", spots: [
      ["Q131330","쇤브룬 궁전","Schönbrunn Palace","h","2~3시간","합스부르크 왕가의 여름 궁전과 큰 정원이에요.","thumb/c/c9/Wien_-_Schloss_Sch%C3%B6nbrunn.JPG/960px-Wien_-_Schloss_Sch%C3%B6nbrunn.JPG","C.Stadler/Bwag","CC BY-SA 4.0",48.18452,16.31187],
      ["Q211818","벨베데레 궁전","Belvedere, Vienna","h","2시간","클림트의 키스를 소장한 바로크 궁전이에요.","thumb/c/c1/Wien_-_Schloss_Belvedere%2C_oberes_%282%29.JPG/960px-Wien_-_Schloss_Belvedere%2C_oberes_%282%29.JPG","C.Stadler/Bwag","CC BY-SA 4.0",48.19417,16.38028],
      ["Q5943","슈테판 대성당","St. Stephen's Cathedral, Vienna","h","1시간","모자이크 지붕이 아름다운 빈의 상징이에요.","thumb/d/dd/Wien_-_Stephansdom_%281%29.JPG/960px-Wien_-_Stephansdom_%281%29.JPG","C.Stadler/Bwag","CC BY-SA 4.0",48.2085,16.373],
      ["Q46242","호프부르크 왕궁","Hofburg","h","2시간","합스부르크 왕가가 머물던 겨울 궁전이에요.","thumb/3/31/Wien_-_Neue_Hofburg.JPG/960px-Wien_-_Neue_Hofburg.JPG","C.Stadler/Bwag","CC BY-SA 3.0 at",48.20639,16.36528],
      ["Q95569","빈 미술사 박물관","Kunsthistorisches Museum","h","2~3시간","브뤼헐 컬렉션으로 유명한 웅장한 미술관이에요.","thumb/3/32/Wien_Kunsthistorisches_Museum.jpg/960px-Wien_Kunsthistorisches_Museum.jpg","Andrzej Otrębski","CC BY-SA 3.0",48.20388,16.3616],
      ["Q209937","빈 국립 오페라 극장","Vienna State Opera","f","1~3시간","공연과 내부 투어를 즐기는 세계적인 오페라 극장이에요.","thumb/9/9a/Staatsoper_Wien_DSC_5273w.jpg/960px-Staatsoper_Wien_DSC_5273w.jpg","P e z i","CC BY-SA 3.0 at",48.20333,16.36917],
      ["Q264752","프라터","Prater","f","2시간","오래된 대관람차가 있는 공원이에요.","thumb/b/b2/13-05-24-wien-RalfR-200.jpg/960px-13-05-24-wien-RalfR-200.jpg","Ralf Roletschek","CC BY 3.0",48.21611,16.39556],
      ["Q417645","나슈마르크트","Naschmarkt","s","1시간","식재료와 음식점이 모인 빈의 대표 시장이에요.","thumb/d/dc/Wien_-_Naschmarkt.JPG/960px-Wien_-_Naschmarkt.JPG","C.Stadler/Bwag","CC BY-SA 4.0",48.19889,16.36361],
    ] },
    { q: "Q1861", cc: "TH", ko: "방콕", en: "Bangkok", spots: [
      ["Q873769","방콕 왕궁","Grand Palace","h","2시간","금빛 건축이 화려한 태국 왕실의 궁전이에요.","thumb/8/85/0005574-%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%9A%E0%B8%A3%E0%B8%A1%E0%B8%A1%E0%B8%AB%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%8A%E0%B8%A7%E0%B8%B1%E0%B8%87%E0%B9%81%E0%B8%A5%E0%B8%B0%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%A8%E0%B8%A3%E0%B8%B5%E0%B8%A3%E0%B8%B1%E0%B8%95%E0%B8%99%E0%B8%A3%E0%B8%B2%E0%B8%A8%E0%B8%94%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%A1.jpg/960px-0005574-%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%9A%E0%B8%A3%E0%B8%A1%E0%B8%A1%E0%B8%AB%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%8A%E0%B8%A7%E0%B8%B1%E0%B8%87%E0%B9%81%E0%B8%A5%E0%B8%B0%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%A8%E0%B8%A3%E0%B8%B5%E0%B8%A3%E0%B8%B1%E0%B8%95%E0%B8%99%E0%B8%A3%E0%B8%B2%E0%B8%A8%E0%B8%94%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%A1.jpg","Preecha.MJ","CC BY-SA 4.0",13.7501,100.492],
      ["Q1045876","왓 프라깨우","Wat Phra Kaew","h","1시간","에메랄드 불상을 모신 왕궁 안의 사원이에요.","thumb/e/e8/%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%A8%E0%B8%A3%E0%B8%B5%E0%B8%A3%E0%B8%B1%E0%B8%95%E0%B8%99%E0%B8%A8%E0%B8%B2%E0%B8%AA%E0%B8%94%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%A1_%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B9%81%E0%B8%81%E0%B9%89%E0%B8%A7_%E0%B8%81%E0%B8%A3%E0%B8%B8%E0%B8%87%E0%B9%80%E0%B8%97%E0%B8%9E%E0%B8%A1%E0%B8%AB%E0%B8%B2%E0%B8%99%E0%B8%84%E0%B8%A3_-_Wat_Phra_Kaew%2C_Temple_of_Emerald_Buddha%2C_Bangkok%2C_Thailand.jpg/960px-thumbnail.jpg","Basile Morin","CC BY-SA 4.0",13.75139,100.4925],
      ["Q1059910","왓 포","Wat Pho","h","1시간","길이 46m 와불과 전통 마사지로 유명한 사원이에요.","thumb/9/9e/Outside_wall_Wat_Pho.jpg/960px-Outside_wall_Wat_Pho.jpg","Emielwiki","CC BY-SA 3.0",13.74639,100.49361],
      ["Q724970","왓 아룬","Wat Arun","v","1시간","강 건너에서 보는 노을과 야경이 아름다운 새벽 사원이에요.","thumb/b/bd/Wat_Arun_from_Chao_Phraya_River.jpg/960px-Wat_Arun_from_Chao_Phraya_River.jpg","Diliff","CC BY 2.5",13.74361,100.48889],
      ["Q1068311","짜뚜짝 주말시장","Chatuchak Weekend Market","s","2~3시간","수많은 가게가 모인 태국 최대급 주말시장이에요.","thumb/e/e9/%D0%A0%D1%8B%D0%BD%D0%BE%D0%BA_%D0%A7%D0%B0%D1%82%D1%83%D1%87%D0%B0%D0%BA_%2820250329152435%29.jpg/960px-%D0%A0%D1%8B%D0%BD%D0%BE%D0%BA_%D0%A7%D0%B0%D1%82%D1%83%D1%87%D0%B0%D0%BA_%2820250329152435%29.jpg","MikSed","CC BY-SA 4.0",13.80083,100.55139],
      ["Q1203550","카오산 로드","Khaosan Road","s","1~2시간","여행자들이 모이는 활기찬 거리예요.","thumb/b/b0/Kohsan_Road_Bangkok.JPG/960px-Kohsan_Road_Bangkok.JPG","Mr Bullitt","CC BY 2.5",13.75889,100.49722],
      ["Q977437","룸피니 공원","Lumphini Park","n","1시간","호수와 나무가 있는 도심 공원이에요.","thumb/4/48/Lumphini_Park_as_seen_from_Dusit_Arun_%282025%29_-_img_01.jpg/960px-Lumphini_Park_as_seen_from_Dusit_Arun_%282025%29_-_img_01.jpg","Chainwit.","CC BY 4.0",13.73056,100.54167],
      ["Q2916351","짐 톰슨의 집","Jim Thompson House","h","1시간","티크나무 전통 가옥을 모아 만든 박물관이에요.","thumb/c/c0/Main_House_of_Jim_Thompson_photo_Don_Ramey_Logan.jpg/960px-Main_House_of_Jim_Thompson_photo_Don_Ramey_Logan.jpg","Don Ramey Logan","CC BY-SA 3.0",13.74917,100.52833],
      ["Q1640197","킹 파워 마하나콘","King Power Mahanakhon","v","1시간~1시간 30분","유리 바닥 전망대가 있는 초고층 빌딩이에요.","thumb/2/29/Bangkok_-_King_Power_Mahanakhon_%E0%B8%84%E0%B8%B4%E0%B8%87_%E0%B9%80%E0%B8%9E%E0%B8%B2%E0%B9%80%E0%B8%A7%E0%B8%AD%E0%B8%A3%E0%B9%8C_%E0%B8%A1%E0%B8%AB%E0%B8%B2%E0%B8%99%E0%B8%84%E0%B8%A3_2021_May.jpg/960px-Bangkok_-_King_Power_Mahanakhon_%E0%B8%84%E0%B8%B4%E0%B8%87_%E0%B9%80%E0%B8%9E%E0%B8%B2%E0%B9%80%E0%B8%A7%E0%B8%AD%E0%B8%A3%E0%B9%8C_%E0%B8%A1%E0%B8%AB%E0%B8%B2%E0%B8%99%E0%B8%84%E0%B8%A3_2021_May.jpg","Chainwit.","CC BY-SA 4.0",13.72361,100.52833],
    ] },
    { q: "Q334", cc: "SG", ko: "싱가포르", en: "Singapore", spots: [
      ["Q548679","마리나 베이 샌즈","Marina Bay Sands","v","1시간~1시간 30분","배 모양 옥상 전망대가 있는 싱가포르의 상징이에요.","thumb/3/33/Marina_Bay_Sands_Hotel_3_%2831345110894%29.jpg/960px-Marina_Bay_Sands_Hotel_3_%2831345110894%29.jpg","Tony Hisgett from Birmingham, UK","CC BY 2.0",1.2825,103.86],
      ["Q630135","가든스 바이 더 베이","Gardens by the Bay","n","2~3시간","거대한 슈퍼트리와 유리 온실이 있는 정원이에요.","thumb/5/5d/Supertree_Grove%2C_Gardens_by_the_Bay%2C_Singapore_-_20120712-02.jpg/960px-Supertree_Grove%2C_Gardens_by_the_Bay%2C_Singapore_-_20120712-02.jpg","Shiny Things.","CC BY 2.0",1.28472,103.865],
      ["Q6819812","머라이언 파크","Merlion Park","s","30분","물을 뿜는 머라이언 동상과 마리나 베이를 감상해요.","thumb/8/81/Singapore_Merlion_BCT.jpg/960px-Singapore_Merlion_BCT.jpg","Bjørn Christian Tørrissen","CC BY-SA 3.0",1.28683,103.85453],
      ["Q3046409","싱가포르 식물원","Singapore Botanic Gardens","n","2시간","난초 정원으로 유명한 세계유산 식물원이에요.","thumb/e/e2/Singapore_Botanic_Gardens_Palm_Valley.jpg/960px-Singapore_Botanic_Gardens_Palm_Valley.jpg","Calvin teo","CC BY-SA 3.0",1.3151,103.8162],
      ["Q1186714","유니버설 스튜디오 싱가포르","Universal Studios Singapore","f","하루","센토사섬에 있는 영화 테마파크예요.","thumb/4/47/Universal_Studios_lake_%286952709373%29.jpg/960px-Universal_Studios_lake_%286952709373%29.jpg","Ivan Bandura","CC BY 2.0",1.254,103.824],
      ["Q2709506","싱가포르 동물원","Singapore Zoo","f","3~4시간","열대 숲에 자연스럽게 꾸민 동물원이에요.","thumb/c/cb/Singapore_Zoo.JPG/960px-Singapore_Zoo.JPG","No machine-readable author provided. Terence assumed (based ","CC BY 2.5",1.40378,103.79414],
      ["Q752407","싱가포르 플라이어","Singapore Flyer","v","1시간","높이 165m 대관람차에서 만과 도심을 둘러봐요.","thumb/5/53/Dikaiosp_210819_6963.jpg/960px-Dikaiosp_210819_6963.jpg","Dikaiosp","CC BY-SA 4.0",1.2894,103.86323],
      ["Q1318670","차이나타운","Chinatown, Singapore","s","1~2시간","사원과 옛 상점 건물이 이어지는 거리예요.","thumb/0/08/Pagoda_Street_Chinatown_Singapore.jpg/960px-Pagoda_Street_Chinatown_Singapore.jpg","kallerna","CC BY-SA 4.0",1.28361,103.84417],
      ["Q2392844","리틀 인디아","Little India, Singapore","s","1~2시간","알록달록한 건물과 힌두 사원이 있는 동네예요.","thumb/1/13/Singapore_Little_India.jpg/960px-Singapore_Little_India.jpg","Nachoman-au","CC BY-SA 3.0",1.3065,103.8518],
    ] },
    { q: "Q1867", cc: "TW", ko: "타이베이", en: "Taipei", spots: [
      ["Q83101","타이베이 101","Taipei 101","v","1시간~1시간 30분","높이 508m 초고층 빌딩의 전망대예요.","thumb/d/dd/Taipei_101_from_Xiangshan_20250731.jpg/960px-Taipei_101_from_Xiangshan_20250731.jpg","User:Sinsyuan","CC BY-SA 4.0",25.0336,121.5647],
      ["Q540668","국립고궁박물원","National Palace Museum","h","2~3시간","중국 황실의 보물을 소장한 박물관이에요.","thumb/b/b4/NationalPalace_MuseumFrontView.jpg/960px-NationalPalace_MuseumFrontView.jpg","Peellden","CC BY 3.0",25.1022,121.5486],
      ["Q540794","중정기념당","Chiang Kai-shek Memorial Hall","h","1시간","넓은 광장과 하얀 기념당, 근위병 교대식으로 유명해요.","thumb/d/d2/Chiang_Kai-shek_memorial_amk.jpg/960px-Chiang_Kai-shek_memorial_amk.jpg","AngMoKio","CC BY-SA 3.0",25.03444,121.52167],
      ["Q706761","룽산사","Longshan Temple (Taipei)","h","30분~1시간","화려한 조각이 돋보이는 1738년 창건 사원이에요.","thumb/1/13/%E5%8F%B0%E5%8C%97%E5%B8%82%E8%89%8B%E8%88%BA%E9%BE%8D%E5%B1%B1%E5%AF%BA.jpg/960px-%E5%8F%B0%E5%8C%97%E5%B8%82%E8%89%8B%E8%88%BA%E9%BE%8D%E5%B1%B1%E5%AF%BA.jpg","Goranq","CC BY-SA 3.0",25.03722,121.49944],
      ["Q697118","스린 야시장","Shilin Night Market","s","2시간","먹거리와 놀거리가 가득한 타이베이 대표 야시장이에요.","thumb/7/71/ShiLin.jpg/960px-ShiLin.jpg","작자 미상","CC BY-SA 2.0 tw",25.0866,121.5254],
      ["Q63227","시먼딩","Ximending","s","2시간","젊은이들이 모이는 보행자 쇼핑 거리예요.","thumb/2/26/Ximending_rainbow_crossing_201910.jpg/960px-Ximending_rainbow_crossing_201910.jpg","Volksabstimmung","CC BY-SA 2.0",25.04264,121.50754],
      ["Q15919621","샹산","Xiangshan, Taipei","v","1시간 30분","타이베이 101 야경을 보는 등산 명소예요.","thumb/e/e8/Taipei101-Night_view.jpg/960px-Taipei101-Night_view.jpg","Zion C","CC0",25.0269,121.5766],
      ["Q252864","베이터우 온천","Beitou District","f","2~3시간","온천 박물관과 노천탕이 있는 온천 지구예요.","thumb/d/d3/2018-01-13_Skyline_in_Beitou.jpg/960px-2018-01-13_Skyline_in_Beitou.jpg","shih-chen yang","CC BY-SA 2.0",25.1167,121.5],
    ] },
    { q: "Q8646", cc: "HK", ko: "홍콩", en: "Hong Kong", spots: [
      ["Q17541","빅토리아 피크","Victoria Peak","v","2시간","피크 트램을 타고 올라 홍콩 야경을 보는 산이에요.","thumb/7/7d/High_West_and_Victoria_Peak_from_Victoria_Gap_%28crop1%29.jpg/960px-High_West_and_Victoria_Peak_from_Victoria_Gap_%28crop1%29.jpg","Daniel Case","CC BY-SA 3.0",22.27556,114.14389],
      ["Q155643","빅토리아 하버","Victoria Harbour","v","1시간","마천루가 늘어선 항구. 밤 조명 쇼가 유명해요.","thumb/8/84/HK_YTM_%E8%A5%BF%E4%B9%9D%E9%BE%8D%E6%96%87%E5%8C%96%E5%8D%80_West_Kowloon_Cultural_District_M%2B_Plus_Museum_%E5%A4%A9%E5%8F%B0%E8%8A%B1%E5%9C%92_roof_garden_view_Victoria_Harbour_July_2022_Px3_13.jpg/960px-HK_YTM_%E8%A5%BF%E4%B9%9D%E9%BE%8D%E6%96%87%E5%8C%96%E5%8D%80_West_Kowloon_Cultural_District_M%2B_Plus_Museum_%E5%A4%A9%E5%8F%B0%E8%8A%B1%E5%9C%92_roof_garden_view_Victoria_Harbour_July_2022_Px3_13.jpg","Bkemaoe HOMA","CC BY-SA 4.0",22.29,114.17],
      ["Q15022","침사추이","Tsim Sha Tsui","s","2시간","쇼핑몰과 해변 산책로가 있는 번화가예요.","thumb/d/d8/Tsim_Sha_Tsui_Overview_2018.jpg/960px-Tsim_Sha_Tsui_Overview_2018.jpg","Wpcpey","CC BY-SA 4.0",22.29389,114.17111],
      ["Q1116359","웡타이신 사원","Wong Tai Sin Temple (Hong Kong)","h","1시간","소원을 비는 사람들로 붐비는 도교 사원이에요.","thumb/2/2e/HK_WongTaiSinTemple.JPG/960px-HK_WongTaiSinTemple.JPG","Chong Fat","Public domain",22.34257,114.19365],
      ["Q1984341","옹핑 360","Ngong Ping 360","f","2~3시간","란타우섬 산과 바다 위를 지나는 케이블카예요.","thumb/e/ef/Ngong_Ping_360_Cable_Car_Ngong_Ping_Lantau_Island_Hong_Kong_-_panoramio.jpg/960px-Ngong_Ping_360_Cable_Car_Ngong_Ping_Lantau_Island_Hong_Kong_-_panoramio.jpg","Hiroki Ogawa","CC BY 3.0",22.2565,113.902],
      ["Q528079","천단대불","The Big Buddha (Hong Kong)","h","1시간","268개 계단 위에 앉은 거대한 청동 불상이에요.","thumb/1/13/Tian_Tan_Buddha_by_Beria.jpg/960px-Tian_Tan_Buddha_by_Beria.jpg","Béria Lima de Rodríguez","CC BY-SA 3.0",22.25411,113.90514],
      ["Q605959","홍콩 디즈니랜드","Hong Kong Disneyland","f","하루","란타우섬에 있는 디즈니 테마파크예요.","thumb/c/cd/20201019_Castle_of_Magical_Dreams.jpg/960px-20201019_Castle_of_Magical_Dreams.jpg","Ngchikit","CC BY-SA 4.0",22.31333,114.04333],
      ["Q7698673","템플 스트리트 야시장","Temple Street, Hong Kong","s","1~2시간","노점과 길거리 음식이 이어지는 야시장이에요.","thumb/a/a6/GateOfTempleInHongKong.jpg/960px-GateOfTempleInHongKong.jpg","hkgalbert","CC0",22.30589,114.16987],
      ["Q1859131","스타 페리","Star Ferry","f","30분","빅토리아 하버를 건너는 오래된 여객선이에요.","thumb/5/5b/Solar_Star_20110730.jpg/960px-Solar_Star_20110730.jpg","颐园新居","CC BY-SA 3.0",null,null],
    ] },
    { q: "Q25282", cc: "VN", ko: "다낭", en: "Da Nang", spots: [
      ["Q5305270","용다리","Dragon Bridge (Da Nang)","v","1시간","용 모양 다리. 주말 밤 불과 물을 뿜는 쇼로 유명해요.","thumb/4/4a/C%E1%BA%A7u_R%E1%BB%93ng.jpg/960px-C%E1%BA%A7u_R%E1%BB%93ng.jpg","Bùi Thụy Đào Nguyên","CC BY-SA 3.0",16.06111,108.22667],
      ["Q6755207","오행산","Ngũ Hành Sơn","n","1시간 30분~2시간","동굴과 사원이 있는 다섯 개의 대리석 봉우리예요.","thumb/7/70/Marble_Mountains_View_3.JPG/960px-Marble_Mountains_View_3.JPG","Dragfyre","CC BY-SA 3.0",16,108.26],
      ["Q5004763","바나힐","Bà Nà Hills","f","5시간~하루","케이블카와 골든 브리지가 있는 산 위 테마파크예요.","2/21/Panoramic_View_2.jpg","Thevu69","CC BY-SA 3.0",15.99556,107.99417],
      ["Q55954790","골든 브리지","Golden Bridge (Vietnam)","v","1시간","거대한 두 손이 받치는 바나힐의 다리예요.","thumb/a/a5/The_Golden_Bridge%2C_Ba_Na_Hills%2C_Vietnam.jpg/960px-The_Golden_Bridge%2C_Ba_Na_Hills%2C_Vietnam.jpg",". Ray in Manila","CC BY 2.0",15.99486,107.99625],
      ["Q6940790","참 조각 박물관","Museum of Cham Sculpture","h","1시간","참파 왕국의 조각을 모은 박물관이에요.","thumb/f/fe/Ganesha%2C_Champa_Hindu_artwork%2C_Museum_of_Cham_Sculpture%2C_Da_Nang_Vietnam.jpg/960px-Ganesha%2C_Champa_Hindu_artwork%2C_Museum_of_Cham_Sculpture%2C_Da_Nang_Vietnam.jpg","Ms Sarah Welch","CC0",16.05989,108.22264],
      ["Q5965459","호이안 올드타운","Hội An Ancient Town","s","3~4시간","등불이 켜지는 옛 항구 도시. 다낭 근교 나들이 코스예요.","thumb/d/d5/Boat_by_the_water_-_Hoi_An_%2816922189291%29.jpg/960px-Boat_by_the_water_-_Hoi_An_%2816922189291%29.jpg","Ryan Milani","CC BY-SA 2.0",15.87714,108.32863],
    ] },
    { q: "Q60", cc: "US", ko: "뉴욕", en: "New York City", spots: [
      ["Q9202","자유의 여신상","Statue of Liberty","h","3~4시간","페리를 타고 찾아가는 미국의 상징이에요.","thumb/9/93/Statue_of_Liberty_and_a_sightseeing_boat%2C_Liberty_Island%2C_New_York.jpg/960px-Statue_of_Liberty_and_a_sightseeing_boat%2C_Liberty_Island%2C_New_York.jpg","Christian David","CC BY-SA 4.0",40.68917,-74.04444],
      ["Q160409","센트럴 파크","Central Park","n","2시간","호수와 잔디밭이 있는 맨해튼 한가운데의 공원이에요.","thumb/0/05/Southwest_corner_of_Central_Park%2C_looking_east%2C_NYC.jpg/960px-Southwest_corner_of_Central_Park%2C_looking_east%2C_NYC.jpg","Ed Yourdon from New York City, USA","CC BY-SA 2.0",40.78222,-73.96528],
      ["Q9188","엠파이어 스테이트 빌딩","Empire State Building","v","1시간 30분","맨해튼을 360도로 내려다보는 전망대예요.","1/10/Empire_State_Building_%28aerial_view%29.jpg","Sam Valadi","Public domain",40.7483,-73.9856],
      ["Q11259","타임스 스퀘어","Times Square","s","1시간","전광판이 빛나는 뉴욕의 번화가예요.","thumb/4/47/New_york_times_square-terabass.jpg/960px-New_york_times_square-terabass.jpg","Terabass","CC BY-SA 3.0",40.7575,-73.9858],
      ["Q125006","브루클린 브리지","Brooklyn Bridge","v","1시간","걸어서 건너며 맨해튼 스카이라인을 보는 다리예요.","thumb/f/f9/NYCBrooklynBridge.jpg/960px-NYCBrooklynBridge.jpg","Taken by Jeffrey Bary, uploaded by CPacker","CC BY 2.0",40.7057,-73.9964],
      ["Q160236","메트로폴리탄 미술관","Metropolitan Museum of Art","h","3시간","고대 유물부터 현대 미술까지 아우르는 미술관이에요.","thumb/3/30/Metropolitan_Museum_of_Art_%28The_Met%29_-_Central_Park%2C_NYC.jpg/960px-Metropolitan_Museum_of_Art_%28The_Met%29_-_Central_Park%2C_NYC.jpg","Hugo Schneider","CC BY-SA 2.0",40.7794,-73.9631],
      ["Q188740","뉴욕 현대 미술관","Museum of Modern Art","h","2시간","고흐의 별이 빛나는 밤을 소장한 미술관이에요.","thumb/8/8b/MoMa_NY_USA_1.jpg/960px-MoMa_NY_USA_1.jpg","hibino","CC BY 2.0",40.7617,-73.9775],
      ["Q843869","하이라인","High Line","n","1시간","옛 고가 철로를 꾸민 산책 공원이에요.","thumb/1/1a/Highline_02.jpg/960px-Highline_02.jpg","Wil Fyfordy","CC BY-SA 4.0",40.7483,-74.005],
      ["Q11277","록펠러 센터","Rockefeller Center","v","1시간 30분","탑 오브 더 록 전망대가 있는 복합 건물이에요.","thumb/d/db/GE_Building_by_David_Shankbone.JPG/960px-GE_Building_by_David_Shankbone.JPG","David Shankbone","Public domain",40.75861,-73.97917],
      ["Q5090112","첼시 마켓","Chelsea Market","s","1시간","옛 과자 공장을 고친 먹거리 시장이에요.","thumb/1/14/Chesea_Market_from_south.jpg/960px-Chesea_Market_from_south.jpg","Beyond My Ken","CC BY-SA 4.0",40.7425,-74.00611],
    ] },
    { q: "Q18094", cc: "US", ko: "호놀룰루", en: "Honolulu", spots: [
      ["Q254861","와이키키 해변","Waikīkī","n","2시간","수영과 서핑을 즐기는 하와이 대표 해변이에요.","thumb/2/28/Waikiki_Beach_%282024%29-L1004709.jpg/960px-Waikiki_Beach_%282024%29-L1004709.jpg","Frank Schulenburg","CC BY-SA 4.0",21.2752,-157.8312],
      ["Q944686","다이아몬드 헤드","Diamond Head, Hawaii","v","2시간","분화구 정상에서 와이키키를 내려다보는 등산 명소예요.","9/9f/Diamond_Head_Kapiolani_Park.jpg","작자 미상","CC BY-SA 3.0",21.26194,-157.80556],
      ["Q1574284","하나우마 베이","Hanauma Bay","f","3시간","스노클링을 즐기는 해양 보호 구역이에요.","thumb/e/ec/Hanauma_Bay.JPG/960px-Hanauma_Bay.JPG","ErgoSum88","Public domain",21.27139,-157.69444],
      ["Q64396787","진주만 국립기념관","Pearl Harbor National Memorial","h","3시간","애리조나 기념관이 있는 역사 유적이에요.","thumb/8/85/USS_Arizona_Memorial_is_on_display_during_Secretary_of_Defense_Ash_Carter%27s_visit_to_Pearl_Harbor%2C_Hawaii%2C_Sept._30%2C_2016.jpg/960px-USS_Arizona_Memorial_is_on_display_during_Secretary_of_Defense_Ash_Carter%27s_visit_to_Pearl_Harbor%2C_Hawaii%2C_Sept._30%2C_2016.jpg","Ash Carter","CC BY 2.0",21.36709,-157.93857],
      ["Q423525","이올라니 궁전","ʻIolani Palace","h","1시간 30분","하와이 왕국의 왕이 살던 궁전이에요.","thumb/8/8e/Iolani_Palace_%2851872681413%29.jpg/960px-Iolani_Palace_%2851872681413%29.jpg","Gage Skidmore from Surprise, AZ, United States of America","CC BY-SA 2.0",21.30667,-157.85889],
      ["Q826520","비숍 박물관","Bishop Museum","h","2시간","하와이와 폴리네시아 문화를 소개하는 박물관이에요.","1/1c/Bishop_Museum_front-600px.jpg","User:Stan Shebs","CC BY-SA 3.0",21.33333,-157.87061],
      ["Q1431609","알라모아나 센터","Ala Moana Center","s","2시간","하와이 최대급 야외 쇼핑몰이에요.","7/75/Ala_Moana.JPG","Jmcstrav at English Wikipedia","Public domain",21.29111,-157.84361],
    ] },
  ];
  // 유형 — 한 곳에 여러 개. h n s v f 는 처음 자료(다른 나라)와 같은 기호
  const KINDS = { b: "대표 명소", h: "역사 · 문화", t: "사찰 · 신사", n: "자연 · 풍경", s: "거리 · 쇼핑", v: "전망 · 야경", m: "미술관 · 박물관", f: "체험 · 즐길 거리", o: "온천 · 휴양", p: "감성 · 사진 명소", x: "숨은 명소" };
  // 커플 여행 테마. 자료의 기호(w 걷기 u 노을 r 쉬기 l 현지 i 실내 S A U W 계절) + 유형에서 바로 알 수 있는 것(대표 명소 · 사진 명소 · 숨은 명소 · 미술관은 실내)
  const THEMES = { first: (c) => `${c}에 처음 간다면`, walk: () => "우리 둘이 걷기 좋은 곳", photo: () => "사진 남기기 좋은 곳", sunset: () => "노을이 아름다운 곳", rest: () => "여유롭게 쉬기 좋은 곳", local: () => "현지 분위기를 느끼기 좋은 곳", rain: () => "비 오는 날 가기 좋은 곳", quiet: () => "관광객이 비교적 적은 곳", season: () => "계절별로 방문하기 좋은 곳" };
  const SEASONS = { S: "봄", U: "여름", A: "가을", W: "겨울" };
  // 테마별 추천 묶음 [테마, 문구]
  const BUNDLES = [["first", (c) => `${c}에 처음 간다면`], ["walk", () => "우리 둘이 걷기 좋은 곳"], ["photo", () => "사진으로 남기고 싶은 곳"], ["quiet", (c) => `잘 알려지지 않은 ${c}`]];
  // 공개 데이터를 찾는 나라: Wikidata 국가 번호 · 현지어(이름 순서) · 로마자로 검색할 때의 언어
  const PUB = { JP: { q: "Q17", langs: ["ja"], find: "en" }, FR: { q: "Q142", langs: ["fr"], find: "fr" }, CH: { q: "Q39", langs: ["de", "fr", "it"], find: "de" } };
  const kindName = (k, cc) => (k === "t" ? (cc === "KR" ? "사찰" : PUB[cc] && cc !== "JP" ? "성당 · 교회" : KINDS[k]) : k === "o" && PUB[cc] && cc !== "JP" ? "휴양" : KINDS[k]);
  const BASE = "https://upload.wikimedia.org/wikipedia/commons/";
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").normalize("NFC").replace(/[\s·・()（）'’.,-]+/g, "").toLowerCase();
  const cnorm = (s) => norm(s).replace(/(특별|광역)?시$/, "").replace(/^(도쿄)도$/, "$1").replace(/(.{2,})(정|초|촌|손)$/, "$1");
  const sameCity = (x, c) => [c.ko, c.en].some((n) => n && [x.ko, x.en].some((m) => cnorm(m) === cnorm(n)));
  // 선택한 도시(여행장소의 city) → 자료의 도시. Wikidata 번호가 먼저, 없으면 같은 국가의 이름
  const find = (xs, cc, c) => xs.find((x) => c.qid && x.q === c.qid) || xs.find((x) => cc(x) === c.country && sameCity(x, c));
  // 국내: 「강원 · 강릉시」 처럼 시 · 도와 이름으로. 시 · 도가 없으면(해외여행 방식으로 등록한 도시) 이름이 하나뿐일 때만. 특별시 · 광역시 전체는 그 안의 모든 구
  const krNorm = (x) => String(x || "").replace(/\s+/g, "").replace(/(특별자치시|특별시|광역시|특별자치도)$/, "");
  function krOf(c) {
    if (!c || c.country !== "KR" || !JJ.krRegions) return null;
    const ko = krNorm(c.ko), L = JJ.krRegions.list, ad = krNorm(c.admin);
    const regs = L.filter((r) => ad && (ad === r.name || ad.startsWith(JJ.krRegions.full(r.name)) || ad.startsWith(r.name)));
    const hits = (regs.length ? regs : L).flatMap((r) => r.cities.map((x, n) => ({ r, x, n })).filter((y) => y.x === ko || y.x === ko + "시" || y.x === ko + "군" || y.x === ko + "구"));
    const h = hits.find((y) => y.x === y.r.name) || (hits.length === 1 || regs.length ? hits[0] : null);
    if (!h || !KOREA[h.r.name]) return null;
    const file = "kr-" + KOREA[h.r.name];
    return { q: file + "-" + h.n, cc: "KR", ko: h.x, en: "", file, key: file, n: h.n, whole: h.x === h.r.name };
  }
  const jpOf = (c) => (c && (c.country === "KR" ? krOf(c) : c.country === "JP" || !c.country ? find(JAPAN, () => "JP", c) : find(EUROPE, (x) => x.cc, c))) || null; // 파일로 된 자료(일본 · 프랑스 · 스위스 · 국내)
  const oldOf = (c) => (c && find(CITIES, (x) => x.cc, c)) || null;
  const keyOf = (c) => { const x = jpOf(c) || oldOf(c); return x ? x.q : (c && c.qid) || ""; };

  function image(img, author, license) {
    if (!img) return null;
    const p = img.split("/"), file = p[0] === "thumb" ? p[3] : p[2];
    return { thumb: BASE + img, page: "https://commons.wikimedia.org/wiki/File:" + file, author, license };
  }
  function themesOf(kinds, codes) {
    const t = [];
    if (kinds.includes("b")) t.push("first");
    if (codes.includes("w")) t.push("walk");
    if (kinds.includes("p")) t.push("photo");
    if (codes.includes("u")) t.push("sunset");
    if (codes.includes("r")) t.push("rest");
    if (codes.includes("l")) t.push("local");
    if (codes.includes("i") || kinds.includes("m")) t.push("rain");
    if (kinds.includes("x")) t.push("quiet");
    if (/[SUAW]/.test(codes)) t.push("season");
    return t;
  }
  // 화면에서 쓰는 모양으로
  function make(x) {
    const kinds = x.kinds.split("").filter((k) => KINDS[k]);
    const codes = x.codes || "";
    return { ...x, kinds, themes: themesOf(x.kinds, codes), seasons: codes.split("").filter((k) => SEASONS[k]).map((k) => SEASONS[k]),
      kindName: kinds.slice(0, 2).map((k) => kindName(k, x.cc)).join(" · ") || "관광지", key: [x.name, x.ja, x.en].map(norm) };
  }

  /* ---------- 자체 자료 (assets/data/spots/*.json — 도시를 고를 때 한 번만 읽음) ---------- */
  const VER = "20261130-eu";
  const osmSrc = (id) => ({ source: "OpenStreetMap", sourceUrl: `https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[id[4]]}/${id.slice(5)}` });
  const loaded = {}; // 도시 q → { state, spots, at }
  const ROOT = "assets/data/spots/";
  function load(city) {
    const x = jpOf(city);
    if (!x) return Promise.resolve();
    const k = x.key || x.q, now = loaded[k];
    if (now && now.state !== "error") return now.promise;
    const it = loaded[k] = { state: "loading", spots: [] };
    it.promise = fetch(`${ROOT}${x.file}.json?v=${VER}`).then((r) => { if (!r.ok) throw new Error("자료 없음"); return r.json(); }).then((j) => {
      it.at = j.at; it.cities = j.cities || null;
      it.spots = j.spots.map(([id, name, ja, en, kinds, codes, time, desc, lat, lng, address, img, author, license, n]) => make({ cc: j.cc, n, id, name, ja, en, kinds, codes, time, desc, lat, lng, address, image: image(img, author, license), ...(/^osm-/.test(id) ? osmSrc(id) : { source: "Wikidata", sourceUrl: "https://www.wikidata.org/wiki/" + id }), checked: j.checked }));
      it.state = "ready";
    }).catch(() => { it.state = "error"; });
    return it.promise;
  }
  const state = (city) => { const x = jpOf(city); const it = x && loaded[x.key || x.q]; return !x ? "ready" : it ? it.state : "idle"; };
  const memo = {};
  // 국내: 고른 시 · 군 · 구의 관광지. 자료가 적은 구(8곳 미만)는 같은 시의 8km 안쪽을 「가까운 중구」처럼 밝혀서 뒤에 이어 붙임
  function krBase(j) {
    const it = loaded[j.key] || {}, xs = it.spots || [];
    if (j.whole) return xs;
    const own = xs.filter((x) => x.n === j.n), at = it.cities && it.cities[j.n];
    if (own.length >= 8 || !at || !/구$/.test(j.ko)) return own;
    if (memo[j.q]) return memo[j.q];
    const pos = { lat: at[0], lng: at[1] }, names = JJ.krRegions.list.find((r) => KOREA[r.name] === j.file.slice(3)).cities;
    return (memo[j.q] = own.concat(xs.filter((x) => x.n !== j.n).map((x) => ({ x, d: dist(pos, x) })).filter((y) => y.d < 8).sort((a, b) => a.d - b.d).slice(0, 12).map(({ x }) => ({ ...x, kindName: `가까운 ${names[x.n]} · ${x.kindName}` }))));
  }
  function base(city) {
    const j = jpOf(city);
    if (j) { return j.cc === "KR" ? krBase(j) : (loaded[j.q] || {}).spots || []; }
    const x = oldOf(city);
    if (!x) return [];
    return memo[x.q] || (memo[x.q] = x.spots.map(([id, name, en, kind, time, desc, img, author, license, lat, lng]) =>
      make({ id, name, ja: "", en, kinds: kind, codes: "", time, desc, lat, lng, address: "", image: image(img, author, license), source: "Wikidata", sourceUrl: "https://www.wikidata.org/wiki/" + id, checked: "2026-11-29" })));
  }

  /* ---------- 공개 데이터에서 찾아 쌓아 둔 곳 (JJ.travel 의 spots — 여행이 달라도 같은 도시면 함께 씀) ---------- */
  const rows = () => JJ.travel.trips().flatMap((t) => JJ.travel.items(t.id, "spots"));
  function found(city) {
    const k = keyOf(city), seen = new Set();
    if (!k) return [];
    return rows().filter((r) => r.cityQ === k && r.spotId && !seen.has(r.spotId) && seen.add(r.spotId))
      .map((r) => make({ cc: city.country, id: r.spotId, name: r.name, ja: r.ja || "", en: r.en || "", kinds: r.kinds || "", codes: "", time: r.time || "", desc: r.desc || "", lat: r.lat, lng: r.lng, address: r.address || "", image: r.image || null, source: r.source || "", sourceUrl: r.sourceUrl || "", checked: r.checked || "", found: true }));
  }
  const dist = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  // 같은 곳인지: 고유 번호 → 이름이 같고 600m 안
  const same = (a, b) => a.id === b.id || (a.key.some((k) => k && b.key.includes(k)) && (a.lat == null || b.lat == null || dist(a, b) < 0.6));
  function of(city) {
    const out = base(city).slice();
    found(city).forEach((f) => { if (!out.some((x) => same(x, f))) out.push(f); });
    return out;
  }
  // 저장된 자료 안에서 검색 (한글 · 현지어 · 영문 · 소개)
  function filter(xs, text) {
    const k = norm(text);
    return k ? xs.filter((x) => x.key.some((y) => y.includes(k)) || norm(x.desc).includes(k) || norm(x.address).includes(k)) : xs;
  }

  /* ---------- 공개 데이터 (누를 때만 · 한 번에 한 요청 · 실패해도 자체 자료는 그대로) ----------
     Wikivoyage(CC BY-SA, 어떤 곳이 실려 있는지만) → Wikidata(CC0, 이름 · 위치 · 분류) → Commons(사진 · 라이선스)
     이름 검색에서 Wikidata 에 없으면 OpenStreetMap Nominatim(ODbL) 한 번 */
  const TYPES = { Q5393308: "t", Q845945: "t", Q22698: "n", Q22746: "n", Q108804646: "n", Q1107656: "n", Q15835: "n", Q167346: "n", Q34038: "n", Q40080: "n", Q23397: "n", Q35509: "n", Q185113: "n", Q8502: "n", Q92026: "h", Q23413: "h", Q1141225: "h", Q839954: "h", Q33506: "m", Q207694: "m", Q16735822: "m", Q588140: "m", Q1865249: "m", Q756102: "m", Q655311: "o", Q177380: "o", Q43501: "f", Q2281788: "f", Q194195: "f", Q2416723: "f", Q1440300: "v", Q177305: "v", Q202570: "v", Q96288394: "s", Q330284: "s", Q21000333: "s", Q570116: "b" };
  // 프랑스 · 스위스에서 더 보는 유형 (대성당 · 수도원 · 성 · 광장 · 빙하 · 골짜기 · 고개)
  const TYPES_EU = { ...TYPES, Q2977: "t", Q163687: "t", Q56242215: "t", Q44613: "t", Q751876: "h", Q16560: "h", Q57821: "h", Q174782: "s", Q35666: "n", Q39816: "n", Q133056: "n" };
  const typesOf = (cc) => (PUB[cc] && cc !== "JP" ? TYPES_EU : TYPES);
  let last = 0, chain = Promise.resolve();
  const once = new Map(); // 같은 주소는 이 화면에서 한 번만
  function ask(url) {
    if (once.has(url)) return once.get(url);
    const p = chain = chain.catch(() => {}).then(async () => {
      const wait = last + 1100 - Date.now(); // 제공처마다 초당 1회 이하
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
      try {
        const r = await fetch(url, { signal: ctl.signal, headers: { Accept: "application/json" } });
        if (!r.ok) throw new Error(r.status === 429 ? "요청이 많아 잠시 뒤에 다시 시도해 주세요." : "공개 데이터에 연결하지 못했어요.");
        return await r.json();
      } catch (e) { throw new Error(/[가-힣]/.test(e.message) ? e.message : "공개 데이터에 연결하지 못했어요."); } finally { clearTimeout(tm); }
    });
    once.set(url, p);
    p.catch(() => once.delete(url));
    return p;
  }
  const wiki = (host, p) => ask(`https://${host}/w/api.php?` + new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...p }));
  const claim = (e, p) => ((e.claims && e.claims[p]) || []).map((c) => c.mainsnak.datavalue && c.mainsnak.datavalue.value).filter((v) => v != null);
  const label = (e, l) => ((e.labels && e.labels[l]) || {}).value || "";
  const isoDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
  async function entities(ids) {
    const j = await wiki("www.wikidata.org", { action: "wbgetentities", ids: ids.slice(0, 50).join("|"), props: "labels|claims", languages: "ko|ja|fr|de|it|en" });
    return Object.values(j.entities || {});
  }
  // 도시 중심 좌표
  async function center(city) {
    const j = jpOf(city);
    const it = j && loaded[j.key || j.q], pos = it && (j.cc === "KR" ? it.cities && it.cities[j.n] : it.at);
    if (pos) return { lat: pos[0], lng: pos[1] };
    if (j && j.cc === "KR") return null;
    const q = keyOf(city);
    if (!q) return null;
    const p = claim((await entities([q]))[0] || {}, "P625")[0];
    return p ? { lat: p.latitude, lng: p.longitude } : null;
  }
  // Wikidata 항목 → 관광지 (그 나라 안 · 좌표 · 없어지지 않은 곳 · 사람/도시/역 같은 것 제외)
  function parse(e, at, maxKm, cc) {
    const kr = cc === "KR", pub = PUB[cc], local = pub ? pub.langs.map((l) => label(e, l)).find(Boolean) || "" : "";
    const p = claim(e, "P625")[0], cty = claim(e, "P17").map((v) => v.id), types = claim(e, "P31").map((v) => v.id);
    const name = label(e, "ko") || (kr ? label(e, "ja") : local) || label(e, "en");
    if (!p || !name || (cty.length && !cty.includes(kr ? "Q884" : pub ? pub.q : "Q17")) || (kr && !label(e, "ko")) || claim(e, "P576").length || claim(e, "P1082").length || claim(e, "P585").length) return null;
    const pos = { lat: p.latitude, lng: p.longitude };
    if (dist(pos, at) > maxKm) return null;
    const kinds = [...new Set(types.map((t) => typesOf(cc)[t]).filter(Boolean))].sort((a) => (a === "b" ? 1 : 0)).filter((k) => k !== "b").join("");
    const tour = types.includes("Q570116");
    if (!kinds && !tour && maxKm < 20) return null;
    return { id: e.id, name, ja: local, en: label(e, "en"), kinds, lat: +pos.lat.toFixed(5), lng: +pos.lng.toFixed(5), address: "", file: (claim(e, "P18")[0] || "").replace(/ /g, "_"), source: "Wikidata", sourceUrl: "https://www.wikidata.org/wiki/" + e.id, checked: isoDay(), time: "",
      desc: `공개 데이터에서 찾은 곳이에요${local && local !== name ? ` (${local})` : ""}. 자세한 소개는 아직 없어요.` };
  }
  async function photos(xs) {
    const fs = [...new Set(xs.map((x) => x.file).filter((f) => f && !/\.(svg|png|gif|pdf|tiff?)$/i.test(f)))];
    const got = {};
    if (fs.length) {
      try {
        const j = await wiki("commons.wikimedia.org", { action: "query", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "960", iiextmetadatafilter: "Artist|LicenseShortName", titles: fs.slice(0, 50).map((f) => "File:" + f).join("|") });
        ((j.query || {}).pages || []).forEach((pg) => {
          const ii = pg.imageinfo && pg.imageinfo[0], m = (ii && ii.extmetadata) || {}, lic = (m.LicenseShortName || {}).value;
          if (ii && lic) got[pg.title.replace(/^File:/, "").replace(/ /g, "_")] = { thumb: String(ii.thumburl).split("?")[0], page: ii.descriptionurl, author: String((m.Artist || {}).value || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, 50) || "작자 미상", license: lic };
        });
      } catch (e) { /* 사진을 못 받으면 사진 없이 */ }
    }
    return xs.map(({ file, ...x }) => ({ ...x, image: got[file] || null }));
  }
  const pools = {}; // 도시 q → 아직 보지 않은 항목 번호 (이 화면에서만)
  async function pool(city) {
    const q = keyOf(city);
    if (pools[q]) return pools[q];
    const ids = [], add = (id) => { if (/^Q\d+$/.test(id) && !ids.includes(id)) ids.push(id); };
    let fail = 0;
    if (city.country === "KR") { // 국내: 한국어 위키백과에 실린 가까운 곳 (목록만)
      const at = await center(city), names = {};
      if (!at) return { ids, whole: false };
      const j = await wiki("ko.wikipedia.org", { action: "query", generator: "geosearch", ggscoord: `${at.lat}|${at.lng}`, ggsradius: "10000", ggslimit: "200", prop: "pageprops", ppprop: "wikibase_item" });
      ((j.query || {}).pages || []).filter((p) => !/(역|동|읍|면|리|학교|병원|시청|군청|구청|아파트)$/.test(p.title.replace(/\s*\(.*/, ""))).sort((a, b) => a.index - b.index).forEach((p) => add((p.pageprops || {}).wikibase_item || ""));
      return (pools[q] = { ids, whole: true });
    }
    const en = (jpOf(city) || {}).en || city.en || "";
    if (en) {
      try {
        const j = await wiki("en.wikivoyage.org", { action: "parse", page: en, prop: "wikitext", redirects: "1" });
        const txt = (j.parse && j.parse.wikitext) || "";
        (txt.match(/\{\{\s*(see|do)\s*\|[\s\S]*?\n?\}\}/gi) || []).forEach((l) => { const m = l.match(/wikidata\s*=\s*(Q\d+)/i); if (m) add(m[1]); });
      } catch (e) { fail++; }
    }
    try {
      const j = await ask("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(`SELECT DISTINCT ?s ?n WHERE { wd:${q} wdt:P625 ?c. SERVICE wikibase:around { ?s wdt:P625 ?co. bd:serviceParam wikibase:center ?c. bd:serviceParam wikibase:radius "25". } VALUES ?t { ${Object.keys(typesOf(city.country)).map((t) => "wd:" + t).join(" ")} } ?s wdt:P31 ?t; wdt:P131* wd:${q}; wikibase:sitelinks ?n; wdt:P18 ?im. FILTER(?n > 1) } ORDER BY DESC(?n) LIMIT 300`));
      j.results.bindings.forEach((b) => add(b.s.value.split("/").pop()));
    } catch (e) { fail++; if (fail > 1 || !ids.length) throw e; }
    const p = { ids, whole: fail === 0 };
    if (p.whole) pools[q] = p; // 한 곳이라도 연결하지 못했으면 다음에 다시 부름
    return p;
  }
  const DAY = 86400000;
  const metaOf = (city) => rows().find((r) => r.meta && r.cityQ === keyOf(city)) || null;
  // 더 찾아볼 수 있는지: 30일 안에 끝까지 찾아봤으면 다시 부르지 않음
  const exhausted = (city) => { const m = metaOf(city); return !!(m && m.done && Date.now() - Date.parse(m.at) < 30 * DAY); };
  const canExplore = (city) => !!city && ((PUB[city.country] && /^Q\d+$/.test(keyOf(city))) || !!krOf(city));
  let busy = null;
  // 추가 탐색: 새로 찾은 곳 수를 돌려줌 (저장은 trip 의 spots — 같은 id 라 두 사람이 함께 눌러도 한 건)
  function explore(trip, city) {
    if (busy) return busy;
    const q = keyOf(city);
    busy = (async () => {
      await load(city);
      const p = await pool(city), at = await center(city);
      if (!at) throw new Error("이 도시의 위치를 확인하지 못했어요.");
      const got = [];
      for (let turn = 0; turn < 4 && got.length < 12 && p.ids.length; turn++) {
        const have = of(city).concat(got.map(make)), ids = [];
        while (ids.length < 40 && p.ids.length) { const id = p.ids.shift(); if (!have.some((x) => x.id === id)) ids.push(id); }
        if (!ids.length) break;
        let es;
        try { es = await entities(ids); } catch (e) { p.ids.unshift(...ids); if (got.length) break; throw e; }
        const order = new Map(ids.map((id, n) => [id, n]));
        es.sort((a, b) => order.get(a.id) - order.get(b.id)).map((e) => parse(e, at, 30, city.country)).filter(Boolean).filter((x) => x.kinds).forEach((x) => { const m = make({ ...x, codes: "" }); if (!have.some((y) => same(y, m)) && !got.some((y) => same(make({ ...y, codes: "" }), m))) got.push(x); });
      }
      const list = await photos(got);
      const ops = list.map((x) => ({ coll: "spots", item: row(q, x) }));
      ops.push({ coll: "spots", item: { id: `fx-${q}`, cityQ: q, meta: true, at: new Date().toISOString(), done: !p.ids.length && p.whole } });
      JJ.travel.bulk(trip, ops);
      return list.length;
    })().finally(() => { busy = null; });
    return busy;
  }
  function row(q, x) {
    const { id, ...rest } = x;
    return { id: `fs-${q}-${String(id).replace(/[^\w-]/g, "")}`.slice(0, 60), cityQ: q, spotId: id, ...rest };
  }
  // 이름으로 찾기 (한글 · 현지어 · 영문) — 저장하지 않고 결과만. 사용자가 추가할 때 keep()
  async function lookup(city, text) {
    const t = String(text || "").trim();
    if (!t) return [];
    await load(city);
    const at = await center(city);
    if (!at) throw new Error("이 도시의 위치를 확인하지 못했어요.");
    const lang = /[가-힣]/.test(t) ? "ko" : /[぀-ヿ㐀-鿿]/.test(t) ? "ja" : (PUB[city.country] || {}).find || "en";
    const have = of(city);
    let out = [], err = null;
    try {
      const j = await wiki("www.wikidata.org", { action: "wbsearchentities", search: t, language: lang, uselang: lang, limit: "15", type: "item" });
      const ids = (j.search || []).map((x) => x.id);
      if (ids.length) out = await photos((await entities(ids)).map((e) => parse(e, at, 40, city.country)).filter(Boolean));
    } catch (e) { err = e; }
    if (!out.length) {
      try {
        const d = 0.4, j = await ask("https://nominatim.openstreetmap.org/search?" + new URLSearchParams({ format: "jsonv2", q: t, limit: "6", countrycodes: city.country.toLowerCase(), bounded: "1", namedetails: "1", "accept-language": ["ko", ...((PUB[city.country] || {}).langs || []), "en"].join(","), viewbox: `${at.lng - d},${at.lat + d},${at.lng + d},${at.lat - d}` }));
        out = j.filter((x) => x.name && !["boundary", "place", "highway", "shop", "office"].includes(x.category) && !["restaurant", "cafe", "fast_food", "bar", "pub"].includes(x.type)).map((x) => { const n = x.namedetails || {}; return { id: `osm-${x.osm_type[0]}${x.osm_id}`, name: n["name:ko"] || x.name, ja: ((PUB[city.country] || {}).langs || []).map((l) => n["name:" + l]).find(Boolean) || n.name || "", en: n["name:en"] || "", kinds: "", lat: +(+x.lat).toFixed(5), lng: +(+x.lon).toFixed(5), address: x.display_name || "", image: null, source: "OpenStreetMap", sourceUrl: `https://www.openstreetmap.org/${x.osm_type}/${x.osm_id}`, checked: isoDay(), time: "", desc: "OpenStreetMap 지도에서 찾은 곳이에요. 자세한 소개는 아직 없어요." }; });
      } catch (e) { err = err || e; }
    }
    const res = [];
    out.map((x) => make({ ...x, cc: city.country, codes: "" })).forEach((m) => { const old = have.find((y) => same(y, m)); const z = old || m; if (!res.some((y) => same(y, z))) res.push(z); });
    if (!res.length && err) throw err;
    return res;
  }
  // 검색 결과를 자료에 쌓음
  function keep(trip, city, x) {
    const q = keyOf(city);
    if (!q || of(city).some((y) => y.id === x.id)) return;
    const { key, kindName, themes, seasons, codes, found: f, kinds, ...rest } = x;
    JJ.travel.put(trip, "spots", row(q, { ...rest, kinds: kinds.join("") }));
  }
  return { of, load, state, filter, explore, canExplore, exhausted, explored: (c) => !!metaOf(c), lookup, keep, kindName, KINDS, THEMES, BUNDLES, SEASONS, busy: () => !!busy, cities: () => JAPAN.concat(EUROPE, CITIES).map((x) => x.ko) };
})();
