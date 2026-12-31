# 심야 승강기 (assets/elevator)

혼자 하는 공포 게임. 문이 열리면 누가 걸어오고, 사람이면 태우고 아니면 문턱을 넘기 전에 「문 닫기」. 사이트 다른 메뉴와 코드 · 데이터를 나누지 않는 독립 페이지.

| 파일 | 하는 일 |
| --- | --- |
| `js/data.js` | 주민 · 괴물 · 근무 수칙 · 층마다 일어나는 일(한 줄씩 추가) |
| `js/game.js` | 진행 · 걸음 · 문 · 장면(`ACT`) · 끝 화면 · 끝없는 밤 |
| `js/stage.js` | WebGL 그리기. 등마다 한 장인 복도 그림을 더하고, 앞모습 한 장을 꼭짓점 셰이더로 걷게 함 |
| `js/sound.js` | 소리 |
| `js/rig.js` · `img/` · `audio/` | 아래 코드가 만든 결과 — 직접 고치지 말 것 |

## 지금 상태(2026-12-31)
도트 화면 + 「보통」(첫 난이도 = 옛 어려움, 코드 이름은 그대로 `data.js` 의 `EASY`)만 화면에서 시작됨. 예전 30층 이야기 · 끝없는 밤은 코드만 남아 있고 그림을 불러오지 않음(새 기획이 정해지면 지움).
- `js/cab.js`: 콜린스 그림 `img/closed.webp` 한 장을 잘라 문 · 틀 · 버튼판 · CLOSE 로 다시 놓음. 폰 가로는 복도 65%. 그림을 바꾸면 자리표 `A` 만 맞춤
- `js/stage.js`: 모두 그린 뒤 세로 270점 도트로 줄임. 글자 크기는 CSS `--dot` 의 12배
- 글꼴 `font/`: Galmuri11(보통) · Galmuri11 Bold(제목 · 이름 · 숫자 · 단추) · Galmuri9(작은 설명) · 송명(모두 OFL). 크기는 `--fd` × 12 · 24, 작은 설명은 × 10 — 다른 배수를 쓰면 획이 뭉개짐. 임시 괴물 그림 `who/park-x` · `who/granny-b`

- `js/fx.js`: 내려가는 동안의 창문(층 사이 벽 · 창밖 사람 · 유리 얼굴 · 비친 얼굴)
- `js/sound.js` 와 새 소리는 음향팀 것(프로젝트 폴더 `elevator/sound/game`). 새 출처: Freesound CC0 166326 · 478076 · 732563 · 188063 · 275630 · 275631 · 426586 · 564392 · 369887 · 495475 · 465299 · 698697 · 801039 · 403559 · 639658 · 467134 · 583220 · 524779 · 529720 · 685782 · 767056 · 653113 · 343897 · 757217 · 578493 · 814365 · 656439 · 341841 · 547013 · 199919 · 786915 · 637484 · 275679 · 405613 · 751966 · 581125 · 815100 · 218299 · 553257 · 582921 · 482118 · 648958 · 330638 · 330639 · 365413 · 828778 · 762775 · 826689 · 789762 · 842777 · 646874 · 배경음 402276 · 432152 · 436678 · 322975. 복도 9~24번 소리는 그 복도를 넣을 때 음향팀 폴더에서 가져올 것. 새 판을 복사하면 `press = (k = 1)` 과 `shut: .45` 두 곳을 다시 고칠 것
- `js/walk.js`(걸음, 캐릭터팀 3) → `js/body.js`(그림을 다섯 조각으로 잘라 관절에 맞춤. 새 사람은 `CUT` 과 `rig.js` 에 한 줄씩) → `stage.js`
- `js/vid.js` + `img/walk/`: 걷는 영상으로 만든 걸음(시민 여섯과 얼굴만 다른 -x). 뛰기 · 손 뻗기 · 뒷모습은 `body.js` 로 넘어감. 걸음만으로는 괴물을 알 수 없음
- `js/gait.js`: 괴물마다의 걸음(`tall` 너무 큰 주민 · `grin` 웃는 경비원 · `hag` 뛰어오는 할머니 · `back` 등을 보인 할머니). `f.path` 에 넣음. 층에는 `M:big` · `M:smile` · `H:granny:turn` · `M:back:turn` · 태운 할머니 `M:dup:run` · 시민 바로 뒤에 붙어 오기 `H:cello M:smile:tail`(`game.js` 의 `follow` · `TAIL`) · 여럿이 함께 `H:이름:with`(1초 뒤) · `H:이름:late`(2.5초 더, `company` · `PARTY`). 고개가 꺾인 주민 `M:grin` 은 `game.js` 의 `snap`
- `js/turn.js`: 문 앞 변신. `easyMonster` 에서 `wear: true` 인 괴물(smile · dup · back)만 `EASY.wear.at` m 에서 등이 두 번 나간 사이에 바뀜. 그림을 늘리거나 접지 않음. 얼굴은 `img/who/이름-z.webp`(등을 보인 것 `이름-b-z`, 코앞 얼굴이 따로 있으면 `이름-zz`) — 파일만 바꾸면 됨
- 휴대폰은 세로(`cab.js` 의 `tall`, 콜린스 결정 2026-12-31: 버튼판 오른쪽), PC 는 가로(`build`). 태블릿 세로는 안내만
- 복도 그림은 한 장(세로용 · 가로용 따로, 소실점 위에서 42%)을 `scripts/elevator/hall.py` 로 여섯 장으로 나누고 `stage.js` 의 `HALLS` 에 벽선 · 옆문 자리를 적음. 사람은 프로젝트 폴더 `elevator/people/`(캡컷 AI로 만든 그림, 캐릭터팀 1 이 오림)
- 걸어올 때는 검은 윤곽 → `stage.js` 의 `SHOW` 깊이에서 드러남(드러난 뒤 문턱까지 3.2초 이상)
- 버튼 판은 `cab.js` 의 `board` 가 철판 한 장으로 그림. 문 · 문틀 · 층 사이 벽은 `js/door.js`(화면팀 5)
- 닫은 뒤 창문: 두고 온 주민은 유리를 두드리고(`plead`), 괴물은 문을 치거나(`pound`) 가만히 서 있음(`lurk`)
- `js/cross.js`: 복도를 가로질러 지나가는 검은 옆모습(층의 `X:`)
- 긴박감(기획팀 3): 값은 `data.js` 의 `tense`, 진행은 `game.js` 의 「긴박감」 묶음. CLOSE 를 누른 뒤에만 괴물이 달려들고(`charge` · `lunge`), 늦게 눌렀으면 두 손이 문을 잡아 연달아 눌러야 닫힘(`grab` · `grip`). 걸어오는 도중 등이 나갔다 켜짐(`blackout`), 아래로 갈수록 빨라짐(`pace`), 심장(`pulse`)은 시민과 괴물이 똑같음. 다가올수록 먼 등부터 꺼지고(`lamps`), 6층부터 한 판에 한 번은 손이 문을 다시 잡음(`again`)
- 어둠(기획팀 3): `tense.gloom` 만큼 복도 등을 줄이고(`murk` · `lightAt`), 얼굴은 승강기 불빛이 닿는 3.5m 안에서 드러남(stage.js `NEAR` · `lit`). 복도 끝에서는 다가온 만큼 짙어지고(`dawn`) 처음부터 같은 빠르기로 걸음. 실루엣 층은 닿기 전부터 서 있음(`early`). 태우고 문을 안 닫으면 등이 하나씩 꺼짐(`dying`)
- 잿빛(기획팀 3): `st.grey` 1이면 복도 그림의 색을 빼고 중간 밝기를 누름(stage.js `GREY`). 목표는 복도 평균 밝기 32~37(0~255), 채도 0.11. CLOSE를 누르면 괴물이 한 손을 뻗고(fx.js `claw`), 문을 잡으면 두 팔이 문 가장자리까지 이어지며(`pry`) `f.loom` 만큼 크게 보임
- `js/end.js`: 끝 화면 장면 · `js/button.js`: CLOSE 누르는 느낌과 아이폰 진동
- 보통: 25층에서 16번 멈춤, 주민 11 · 괴물 8, 괴물을 한 번 태우면 끝. 첫 판은 `EASY.floors` · `halls` · `cues`(연출 자리) · `ride`(창문), 두 번째 판부터 `game.js` 의 `mixed()` 가 층을, `deal()` 이 복도를 섞음(이 기기 `ev.runs`)
- `js/act.js`: 덮치는 몸짓(지금은 얼굴 없는 회사원). 그림을 키우지 않고 마디마다 거리를 달리한 원근으로 그림. 문틀을 붙듦 → 넘어옴 → 부딪힘 → 함께 넘어짐 → 암전. 쓰려면 `pounce.js` `LOOK` 의 줄에 `act: "그림 이름"`, 그림은 `scripts/elevator/clerk.py`
- `js/pounce.js`: 마지막 괴물이 덮치는 장면(화면팀 10). 정적 .4초 → 암전 → 덮침 → 검붉게 멈춘 화면이 결과 배경이 됨, 부딪힌 뒤 누르면 건너뜀. 한 장 그림으로 바꾸려면 `LOOK` 의 그 줄에 `pose: ["파일", 얼굴 x, y, 얼굴 높이]`. 겹 그림은 `scripts/elevator/pounce.py`. `pose` 그림은 두 배 곱게 나옴. 소리는 `EV.sound.pounce(kind)`(없으면 `gore`), 뒤의 결과 음악은 1초 쉬고 시작
- 보통: 25층에서 16번 멈춤, 주민 10 · 괴물 8, 괴물을 한 번 태우면 끝. 첫 판은 `EASY.floors` · `halls` · `cues`(연출 자리) · `ride`(창문), 두 번째 판부터 `game.js` 의 `mixed()` 가 층을, `deal()` 이 복도를 섞음(이 기기 `ev.runs`)
- 근무 수칙은 시작할 때 두 줄, 나머지는 내려가는 동안 쪽지(`#note`)로. 문구 `EASY.rules`, 첫 판의 때 `EASY.notes`, 본 줄은 `ev.notes`
- 괴물: `easyMonster`(그림) · `EASY.tell`(이름 · 수칙). 고개 꺾임 `snap`, 나머지 움직임 `js/gait.js`

## 다시 만들기
- 복도 · 엘리베이터: `EV_FONT=한글글꼴.ttf python scripts/elevator/scene.py 폴더 hall|ruin|cab|doors 표본수 px/m`(Blender 의 bpy) → `python scripts/elevator/pack.py 폴더`
- 사람: 오려 낸 PNG 폴더 → `python3 scripts/elevator/people.py 폴더 괴성그림` (원본은 프로젝트 폴더 `elevator/source/`)
- 소리: `python3 scripts/elevator/sound.py 폴더`(아래 번호.mp3)
- 그림 · 소리를 바꾸면 각 js 의 `V` 와 `index.html` 의 `?v=` 를 바꿀 것

## 출처
- 시민 다섯 · 얼굴 없는 회사원 · 복도 `h01`: 캡컷 AI로 만든 그림(2026-12-31)
- 나머지 주민 · 괴물 그림: Z-Image-Turbo(Apache 2.0, 허깅페이스 무료)로 말로 설명해 만든 그림. 실제 사람을 본뜨지 않음
- 소리: Freesound 의 CC0 1.0 녹음(2026-12-30 각 쪽에서 확인) — 588718 collierhs_colinlib · 434571 gamedog74 · 828119 Mihacappy · 841263 tonijsstrods · 864808 kkenny101 · 777053 kentspublicdomain · 193812 geoneo0 · 705784 Marvin_Chiriguaya · 366168 Unaxete · 879263 Qvantor · 636880 MathewHenry · 540213 Za-Games · 592449 Baconation · 496836 hinchinbrook · 878048 AyaDrevis · 264995 sethlind · 365412 RutgerMuller · 22440 Lunardrive

## 확인용
localhost 에서 `EV.debug.easy(번호)`(0부터) 로 그 층부터 시작.

## 2026-12-31 밤에 더한 것
- 복도 그림은 `h번호t-0~5`(세로) · `h번호w-0~5`(가로, 1 · 8번만). 옆문 자리 · 쓸 수 없는 쪽(`no`) · 안개(`mist`) · 짐(`box`)은 `stage.js` 의 `HALLS`. 그래픽 메모리에는 지금 층과 다음 층만 올림(`hang`)
- `js/blood.js` 피: 문짝 자국 · 튀는 순간 · 빈 층의 끌린 자국. 순서는 `game.js` 의 `gore`
- `memorial` 결과 앞에 두고 온 사람(문구 `EASY.memo`) · `gate` 19세 안내(`ev.adult`) · `calm` 깜박임 줄이기 · `bright` 밝기
- 세로 첫 화면과 1층 로비 그림은 `img/screen/`(front · dawn · morning · fog, 로비 셋은 같은 구도), 그리는 곳은 `js/end.js`. 가로는 코드로 그린 로비를 씀.
- 목줄 끝의 손과 천장의 이웃은 `js/beast.js`, 함께 걷는 강아지 · 손은 인물의 `pet`.

## 첫 화면(화면팀 7, 2026-12-31)
- `js/front.js`: 등이 나갔다 들어올 때마다 안에 선 것이 가까워짐. 순서와 길이는 `PLAY`, 자리는 `TALL` · `WIDE`. 「덜 놀라게」면 마지막 얼굴이 없고, 「깜박임 줄이기」면 등이 꺼지지 않고 문턱에 선 모습 하나만 보임
- 소리 · 놀람 · 깜박임 · 밝기 단추는 `#opts`(「설정」을 누르면 열림). localhost 에서 `EV.front.at(줄, 초)` 로 그 장면부터
- 불러오는 화면도 `front.js`(`EV.front.progress(0~1)`): 닫힌 문 유리로 승강기가 지나갈 때마다 안의 모습이 달라지고, 다 받으면 멈춰 문이 열리며 그대로 첫 화면. 게임이 쓰는 `img/closed.webp` 만 더 먼저 받음(주소 `?v=3` 을 stage.js 와 같게 둘 것). 얼굴은 19세 확인을 누른 뒤부터만, 「덜 놀라게」면 안 나옴

## 게임 중 표시 · 멈춤 · 결과 (화면팀 8, 2026-12-31)
- `js/hud.js`: 버튼 판 위 작은 창의 사람 모양 등(시민 10 · 14명까지)과 스피커 아래 승객 화면(콜린스 선택, 세로에서 자리가 있을 때만 · 자리는 `cab.js` board 의 `mon`). 문 위에 태운 주민 얼굴을 띄우지 말 것
- 층 화살표는 까딱이기만 함(흘러내리면 「-14」로 읽힘). 멈춤 판은 `game.js` 의 `stopped`, 모양은 `game.css` 의 `.plate` · `.paper` · `.end`
- 설정 창은 `game.js` 의 `settings`(항목 `SET` 한 줄씩), 첫 화면 「설정」과 멈춤 판이 같이 씀. 「덜 놀라게」 · 「깜박임 줄이기」는 빼지 말 것
- **갑자기 튀어나오는 괴물(기획팀 3)**: 층에 `M:이름:pop`(문틀의 손끝 → 문 옆) · `:popside`(덜컥이는 손잡이 → 옆문, 옆문이 없으면 pop) · `:popceil`(먼지와 그림자 → 천장, `ceil` 만 · 다른 괴물은 pop) · `:poplamp`(등이 꺼졌다 켜지면 문 앞, 키 큰 `big` 에 맞음). 단서만 나오는 층은 `E:` + `cues` 의 `clue: "popceil"`. 시간은 `data.js` 의 `tense.pop`, 코드는 `game.js` 의 `popStart` · `popClue`. 「덜 놀라게」면 단서 2초 · 천천히 · 얼굴 작게. `hand` 에는 쓰지 않음. 그림을 바꿔도 `who` 만 바뀌면 그대로 씀.
- **등이 꺼질 때마다 가까워지다 달려오기(기획팀 3)**: `M:이름:stalk`. 멀리 가만히 섬 → 등 꺼짐 → 같은 자세로 가까이(두 번) → 등이 안 돌아온 채 전력으로. 값은 `tense.stalk`(at 자리 · stand 서 있는 초 · off 꺼진 초 · run 오는 초 · rv/face 몸이 보이는 정도). 끝까지 얼굴을 또렷이 보이지 않음.
- **코앞 그림(기획팀 3)**: `img/near/이름.webp`(9:16, 투명, 문 너비를 채움)가 있고 `tense.card.pics` 에 이름이 있으면 그 괴물의 튀어나오기는 단서 → 빈 순간 → 단서 반대편에서 두 장 만에 코앞 → 가만히 → 등이 꺼졌다 켜지면 두 걸음 앞에서 들어옴. 멈춘 사이에 닫으면 유리에 쿵. 정비공은 달려와 문에 닿는 순간에 씀. 들어오는 쪽은 `card.cut`, 이름-2 가 있으면 멈춘 동안 한 번 바꿈. 콜린스가 너무 사실적인 그림은 싫다고 해서 지금은 그림이 없음(pics 가 빔, 예전 움직임대로 나옴)
- **또각또각(기획팀 3)**: `:heel` 을 회사원(`H:park:heel`)과 얼굴 없는 회사원(`M:noface:heel`) 둘에게만. 두 번째 판부터. 값 `tense.heel`
- **순간 어둠(기획팀 3)**: cues 의 `snuff: "none" | "pose" | "behind"`(등만 깜박 · 자세만 바뀜 · 뒤에 하나 더, behind 는 다음 줄이 `M:이름:tail`), `clue: "gone"`(서 있던 윤곽이 없어짐), 더 가까이는 `cut` · `stalk`. 완전히 까맣게 하지 않고 1초에 한 번을 넘지 않음. 등이 깜박인다고 괴물이라는 뜻이 되지 않게 주민 층에도 `none`
- `X:watch` 가로지르던 윤곽이 멈춰 고개만 돌려 보다가 사라짐. cues 의 `slit: "gaunt"` 닫히는 문틈 옆의 얼굴 반쪽(큰 소리 없음)
- **알아보고 닫을 시간(콜린스 「저 거리에서 날라오는건 반칙이지 대응이 안되잖아」)**: 괴물인 것이 분명해진 때부터 문턱까지 가장 빠른 층에서도 2.1초를 지킴(`tense.near` · `fair` · `pop.go` · `stalk.run`). 달려오는 것은 그 앞에 소리나 멈춤이 먼저. 새 괴물을 넣으면 다시 잴 것
- **아끼기(무서움_점검.md)**: 닫힌 문을 치는 것은 `cues` 의 `pane: "slam"` 층만, 나머지는 소리 없이 어둠으로 물러남(`rush.hush`). 문을 잡는 거리는 `tense.grab`(첫 층 → 마지막 층), 한 판 `tense.grabs` 번까지(새 괴물 셋은 셈 밖), 뒤로 걷는 할머니는 안 잡음. 떨어지는 손가락은 `pinch` 층만.
- 소리 출처 더함(Freesound, CC0 1.0, 음향팀이 각 쪽에서 확인. 전체 목록은 프로젝트 폴더 `elevator/sound/game/쓰는법.md`):
  - 16 · 17판: 234236 ProductionNow(찢어짐) · 257358 Kodack(으르렁) · 547826 Karma-Ron(숨)
  - 19판: 721498 synth2 · 844112 perspektywa_tn · 319258 The_Sound_Side · 344056 Reitanna · 652470 mediagruppen · 243382 JohnsonBrandEditing(비명) · 520286 hisoul(막힌 숨) · 523974 unfa(으르렁) · 528690 nicksta18 · 844737 riippumattog(웃음) · 827504 heidicolorado(열쇠) · 453382 kyles(쇠사슬) · 210302 Soundscape_Leuphana(승강기 천장을 긁는 손톱) · 498707 16G_Panska_Dolezal_Stepan(목줄)
  - 20판: 508410 dlanders와 480677 craigsmith(여럿이 뜀) · 764141 ShangusBurger · 612699 spootyskater · 500555 agaudiodesigns · 666618 drdock(목소리) · 826999 JadeW40(목 끓음) · 232540 arnaump · 647762 rabban625 · 338116 SpliceSound(토함) · 877938 DontCallMeTwinky(들숨) · 440172 shadownote0828(손바닥) · 219674 harrietniamh(손잡이) · 536967 dynamique(중얼거림)
  - 21판 좀비 목소리(모두 CC0 1.0, 올린 사람이 직접 낸 목소리라고 적은 것 위주. 257358만 설명이 짧아 「남자의 공격적인 으르렁」이라고만 되어 있음): 450875 Mundogoth · 381784 fattirewhitey · 179345 lolamadeus · 245223 Thanra · 257358 Kodack · 769200 Xfrtrex · 612699 spootyskater · 464993 usamah · 804460과 804461 OozerName · 847400 Mr_Maple2678 · 634699 robert18productions · 512741 exe2be(숨)
  - 21판 발: 480619 craigsmith(구두) · 272302와 272287과 272300과 272084 sturmankin(장화, 맨발, 운동화) · 218291 SpliceSound(또각또각) · 611276 xkeril(옷)

## 뜻밖의 장소(화면팀 12, 2026-12-31)
- `h31` 눈 쌓인 복도(두 번째 판부터 한 판에 한 번, `EASY.odd`) · `h32` 불 꺼진 객석(첫 판 8층). 세로만 있고 PC 는 `h01`. 그림은 `scripts/elevator/odd.py`(값 `P` 한 줄씩)로 굽고, 그곳의 색 빛은 여섯째 장(5)에 담아 복도가 어두워져도 남음
- `HALLS` 의 `hue`(잿빛을 덜 씌움) · `aisle`(옆문 없이 `X:` 가 가로 통로로 지나감) · `front`(`box` 가 통로 앞 의자) · `wet: 0`(바닥에 안 비침) · `snow`(눈이 내림, 사람 앞뒤로 나눠 그림)
- 사진 그림은 `odd.py` 의 `paint` 로 지금 복도와 같은 손그림 느낌으로 바꿔 구움(콜린스 「너무 사실적인건 싫어」 「배경은 지금 좋아」). 사진 그대로 넣지 말 것

## 옆에서 나온 머리(화면팀 13, 2026-12-31)
- `js/hair.js` + 층의 `X:hair`(판단 없음, 다음은 `E:` 를 둠). 복도 2번(난간 너머 밤)에서만. 문이 열릴 때 이미 있고, 등이 꺼졌다 켜질 때마다 더 나와 있다가 세 번째에는 없음. 머리는 움직이지 않고 머리카락만 흔들리다 멎음. 값은 `data.js` 의 `tense.hair`(at 줄마다 머리 자리 · 목 길이 · 처진 각도 · 끌린 정도)
- 새 그림 없이 가닥마다 선으로 그림. 얼굴은 보이지 않게 둘 것. 첫 판 17층, 섞은 판에서는 빈 층 하나에 `X:watch` 와 번갈아

## 거꾸로 매달린 주민(그림 캐릭터팀 4, 넣기 화면팀 9, 2026-12-31)
- `js/hang.js` + 층의 `M:hang`(혼자만 둠). 첫 판 7층, 섞은 판은 빈 층 둘 가운데 하나. 빈 층과 똑같이(끌린 자국까지) 시작함. 박자는 `data.js` 의 `tense.hang`(`stay` 가 CLOSE 를 누를 시간, 2.1초보다 길게)
- 그림은 `img/hang/hang.webp` 한 장(268 x 583점 칸 일곱). 점 크기 그대로 얹고 키우지 말 것(콜린스가 거인 같다고 함). 천천히 내려오게 하지 말 것
- 창문의 거꾸로 주민(`jump: "drop"`)은 문 앞보다 먼저, 세 층 넘게 떨어뜨림(game.js 의 `hung`)
- 깜박였다가 문턱 앞에 서 있는 사람은 `M:blink`(그림 `img/hang/blink.webp`, 값 `tense.blink`). 조용한 빈 복도 → 깜박, 아무 일 없음 → 또 깜박, 켜지는 순간 이미 서 있음(큰 소리는 이때 한 번) → 2.62초 꼼짝 않음 → 덮침. 새 그림은 268x583점 칸 넷(문 앞 · 덮칠 때 석 장)을 `img/hang/이름.webp` 로 넣고 `tense.blink.art` 에 이름을 더함. 지금 얼굴은 거꾸로 주민과 같아 한 판에 하나만
- 몸이 뒤로 꺾인 주민은 `M:bend`(그림 `img/hang/bend.webp`, 코드 같은 파일, 값 `tense.bend`). 첫 판 22층, 섞은 판은 거꾸로 주민과 다섯 층 넘게 떨어진 괴물 층 하나

## 서지 않고 지나가는 층(창은 화면팀 3 `js/passby.js`, 순서는 화면팀 9, 2026-12-31)
- 25층 건물에 4층이 없어 서는 층 열여섯과 1층을 빼면 일곱 층을 지나감. 첫 판은 23 · 19 · 18 · 14 · 11 · 5 · 2층(`data.js` 의 `floors` 번호와 `passby`), 두 번째 판부터는 game.js 의 `stops` 가 한 층씩 · 두 층씩 섞음

## 붉은 비상등 · 얼굴이 안 보이는 주민(화면팀 14, 2026-12-31)
- `js/red.js`, 숫자는 맨 위 `T` 한 줄. 새 그림 생성 없음. 붉은 비상등은 층에 `E:red` 로 적음(첫 판 9층, 섞은 판은 `X:watch` · `X:hair` 와 번갈아). `M:shade` 는 그림을 고치는 중이라 끔(`looks` 와 `mixed` 에서 뺌)
- 붉은 비상등: 빈 층(`E:`)의 `cues` 에 `red: true`. 문이 열린 복도와 닫힌 문 창에서 한 번씩 이어지므로 한 판에 한 층만. 사람은 어른 넷의 윤곽만(학생 · 강아지 안 씀)
- 얼굴이 안 보이는 주민: 층에 `M:shade`. 그림은 `scripts/elevator/shade.py` 가 `grin-calm` 의 목 위를 어둠에 묻은 것. 문 앞 2.75m 에 켜진 뒤 문턱까지 2.85초
