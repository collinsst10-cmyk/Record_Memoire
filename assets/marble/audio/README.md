# CREW MARBLE 소리 파일

모두 게임에 넣어 배포해도 되는 것만(CC0 · 퍼블릭 도메인, 표시 의무 없음). 게임 안 표기는 설정 창의 「음악 · 효과음 출처」(`js/sound-ui.js`). 자르고 섞은 과정은 `scripts/marble/sound.py` 에 그대로 있음 — 파일을 직접 고치지 말고 그 코드를 고쳐 다시 구움.

## 배경음악 `bgm/`
| 파일 | 쓰는 때 | 곡 · 연주 | 원본 파일 | 사용권 |
| --- | --- | --- | --- | --- |
| `tour.mp3` WORLD TOUR | 첫 화면 · 초반 | 모차르트 「피가로의 결혼」 서곡 · 체코 내셔널 심포니(Musopen 녹음) | `Mozart_MarriageOfFigaro/….flac` (`assets/audio/capital/mozart-figaro-overture.mp3` 와 같은 녹음) | CC0 1.0 |
| `compete.mp3` COMPETITION | 중반 뒤 | 멘델스존 교향곡 4번 「이탈리아」 4악장 살타렐로 · 체코 내셔널 심포니(Musopen 녹음) | `Mendelssohn_ItalianSymphony/…-04-Saltarellopresto.flac` | CC0 1.0 |
| `final.mp3` FINAL MOMENT | 독점 임박 · 파산 위기 · 마지막 1분 | 그리그 「페르 귄트」 산왕의 궁전에서 · 체코 내셔널 심포니(Musopen 녹음) | `Greig_PeerGynt/…-04-InTheHallOfTheMountainKing.flac` | CC0 1.0 |

**곡과 녹음을 따로 확인함(2026-12-26)**
- **곡**: 모차르트(1791 사망) · 멘델스존(1847) · 그리그(1907) — 저작권이 끝남.
- **녹음**: Musopen 이 후원금으로 2012년에 직접 녹음한 것. Musopen 을 만든 Aaron Dunn 이 직접 올린 https://archive.org/details/MusopenKickstarterRecordings 에 **CC0 1.0** 으로 공개돼 있음(상업 이용 · 편집 · 배포 가능, 표시 의무 없음). 그 묶음(`Musopen DVD.zip`) 안의 세 곡과 게임 파일의 소리 물결을 맞춰 보아 같은 녹음임을 확인함(닮음 0.93~0.99).
- 받은 곳은 같은 녹음을 다른 사람이 FLAC 으로 다시 올린 https://archive.org/details/MusopenCollectionAsFlac (Public Domain Mark 표시 — 남이 붙인 표시라 근거로 삼지 않음).
- 참고: musopen.org 의 이용 약관은 그 사이트에서 내려받는 자료를 개인 · 비상업용으로 제한함. 새 곡은 그 사이트가 아니라 CC0 로 공개된 위 묶음에서 받을 것.

되돌아가는 자리(초)는 `js/sound.js` 의 `BGM`.

## 효과음 `sfx/` · 아나운서 `voice/`
아래 표는 제작자 Kenney, 모두 CC0 1.0(각 묶음의 License.txt 로 확인, 2026-12-26). 어느 원본을 겹쳤는지는 `sound.py` 의 `SFX` · `VOICE`.

| 묶음 | 주소 | 쓰는 곳 |
| --- | --- | --- |
| Casino Audio | https://kenney.nl/assets/casino-audio | 주사위 · 말 · 카드 · 동전 |
| Impact Sounds | https://kenney.nl/assets/impact-sounds | 건설 · 도장 · 공격 · 방어 · 헬스 404 쇳소리 |
| Interface Sounds · UI Audio | https://kenney.nl/assets/interface-sounds · https://kenney.nl/assets/ui-audio | 단추 · 반짝임 |
| Music Jingles | https://kenney.nl/assets/music-jingles | 스틸 드럼 · 피치카토 가락 |
| RPG Audio | https://kenney.nl/assets/rpg-audio | 동전 · 책장(창 열고 닫기) |
| Sci-fi Sounds | https://kenney.nl/assets/sci-fi-sounds | 비행기 · 파도 · 불꽃놀이 |
| Voiceover Pack | https://kenney.nl/assets/voiceover-pack | 아나운서(여자 `이름.mp3` · 남자 `이름-m.mp3`) |

아나운서는 성우가 녹음한 말만 씀. YOUR TURN · DOUBLE · HOT CITY · LANDMARK · GOLDEN CHANCE 는 녹음이 없어서 비워 둠(랜드마크 CONGRATULATIONS, 골든 찬스 POWER UP 으로 대신).

주사위 합 읽기 `voice/num-2~12.mp3`(「둘!」~「열둘!」)와 진행자 외침 `voice/cry-*.mp3`(더블 · 잭팟 · 독점 · 랜드마크 건설 · 후반전 시작 · 마지막 라운드 · 1등을 잡아라 · 황금찬스 · 파산 · 승리)는 녹음이 아니라 **AI 로 만든 목소리**(사용자 허락 2026-12-27 숫자, 2026-12-28 더블, 2026-12-29 필요한 외침). 모델 VoxCPM2(OpenBMB, Apache 2.0)를 컨테이너에서 무료로 돌림. 숫자는 차분하고 낮은 여자 목소리(VoxCPM2), 외침은 예능 게임쇼 남자 MC 목소리(사용자 「2번이 좋다」 2026-12-29 — 「더블!」은 Qwen3-TTS VoiceDesign(Apache 2.0)으로 만들고, 나머지는 그 목소리를 기준으로 VoxCPM2 가 읽음). 둘 다 말로 설명해 만든 목소리로 실제 사람을 본뜨지 않음. 사용자 「너무 목소리가 쎈데? 귀 아프다」 「더블은 숫자 말하지말고 그냥 떠블!」 — 음량을 다시 키우거나 더블에 다른 말을 덧붙이지 말 것. 더블 · 독점 · 랜드마크 건설 · 잭팟은 행운이 터진 듯 신나게 연기하되 그 말만 함(사용자 2026-12-29 「그냥 더블! 만 해」 — 와 · 와우 · 웃음소리를 덧붙이지 말 것).

### Freesound 녹음(2026-12-28)
모두 CC0 1.0 — 녹음마다 `https://freesound.org/s/번호/` 쪽의 사용권 표시를 직접 확인함. 파일은 그 쪽의 미리듣기 mp3(hq)를 `freesound/번호.mp3` 로 받아 씀. AI 로 만들었다고 적힌 녹음은 쓰지 않음.

| 번호 | 제목 | 올린 사람 | 쓰는 효과음 |
| --- | --- | --- | --- |
| 18623 | money count.aif | Walter_Odington | tax |
| 22440 | Single Heartbeat Clean HQ_BeatSmith.wav | Lunardrive | heart |
| 51751 | UFO Sweep 01.wav | erkanozan | beam · ufo · ufo-off |
| 83482 | ufo landing.wav | mlestn1 | beam |
| 146932 | Wind Gust | crashoverride6 | wind |
| 182571 | Short Crowd Cheer.flac | qubodup | half, home, jackpot, olympics, win |
| 209578 | Cash Register Purchase | Zott820 | buy, home, refund, salary |
| 222521 | Cracking Earthquake (cracking soil, cracking stone) | uagadugu | fall · quake |
| 244583 | A320 tritone chime.wav | nachosose | boarding |
| 244982 | Wing Flap (Flag Flapping) 5a | ani_music | flag |
| 265003 | two knocks.wav | sethlind | knock |
| 334969 | Many Coins Dumped on a Wooden Surface.mp3 | dominictreis | coin-big, jackpot, refund |
| 361346 | slot machine payout.wav | jack126guy | jackpot, step2 |
| 361557 | applause006.mp3 | tec_studio | win |
| 362624 | Stamp | kermite607 | buy |
| 395378 | MachinePowerOff.flac | Skylar1146 | zap |
| 397355 | Tada Fanfare A | plasterbrain | crown |
| 442944 | Ocean Wave | qubodup | waves |
| 462095 | Sparkling Star 01.wav | LilMati | cure |
| 470710 | traditional stamp.wav | I.fekry | stamp, tax |
| 486140 | taiko.wav | Anuj_Shrestha1 | attack, half, omen, thud |
| 507466 | Clean fast Swoosh.aiff | Danjocross | flag, miss |
| 513694 | impact-stone-heavy.wav | kasparsj | slam, thud |
| 538422 | Referee whistle sound.wav | Rosa-Orenes256 | olympics, whistle |
| 539823 | Bubbles 001.wav | ristooooo1 | germ |
| 559529 | Cinematic Boom | Rizzard | slam |
| 567249 | Bricks/Stones/Rocks/Gravel Falling | iwanPlays | fall · quake |
| 588198 | Fireworks - Pop Pop Crackle | el_boss | firework, olympics, win |
| 619007 | crowd `oh - - disappointed.mp3 | mrrap4food | bankrupt, lose, sweep |
| 668355 | single-tick.wav | DeltaCode | count |
| 683179 | Fireball | NearTheAtmoshphere | hot |
| 703247 | Big falling debris (crash) | xkeril | bankrupt, slam |
| 719636 | Fast whoosh, bamboo swoosh through air, version 1 | zapsplat.com | attack, catch |
| 805169 | Jet Flyby 02 | mrspivey | plane |
| 842173 | Coins Fall on Table Free | AardsReal | catch, coin-big, step |
| 873133 | Light Metal Deadbolt Lock Unlock | loganzsound | unlock |
| 877978 | Whoosh Fast Pass-By | Qvantor | whoosh |
| 878614 | Gem Sparkle | Qvantor | crown, unlock |
| 879808 | Service Bell Ding | Qvantor | free, myturn |

`dice-1` · `dice-2` · `build` · `landmark` · `drop` · `pop`(랜드마크 장면의 바람 · 불꽃)은 처음 소리 그대로 둠(사용자 「주사위 던지는거랑 건물지을때 소리는 이전이 나은데」 2026-12-28). 굽는 법은 `sound.py` 의 `AS_IS`, 다시 고르게 굽지 말 것. 나머지 효과음은 모두 휴대폰 스피커에서 같은 크기로 들리게 구움(`sound.py` 의 `even`). 크고 작음은 `js/sound.js` 의 `SFX` 표에서만 정함.

### 우주맵 소리(2027-01-02)
음악 `bgm/sp-tour.mp3`(ORBIT) · `sp-compete.mp3`(VOYAGE) · `sp-final.mp3`(COUNTDOWN)과 효과음 `sfx/space/`(salary 월급 · plane 날아가기 · whoosh 화면 바뀜 · found 발견 · buy 땅 사기 · turn · myturn 차례)은 `scripts/marble/spacesound.py` 가 사인파와 잡음으로 처음부터 만들어 낸 소리. 가져온 녹음도, 남의 곡도, AI 가 만든 소리도 없어 사용권을 따질 것이 없음. 가락도 이 코드에 적힌 것이 전부.
주사위와 건물 짓는 소리는 우주맵에서도 그대로(사용자 2026-12-28).
미술팀 제안은 홀스트 「행성」(곡의 저작권은 끝남). 쓸 수 있는 **녹음**이 확인되면 같은 이름의 파일을 바꾸고 `js/sound.js` 의 `BGM` 에서 되돌아가는 자리(a · b)만 고치면 됨.
