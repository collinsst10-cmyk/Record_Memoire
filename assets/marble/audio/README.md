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
제작자 Kenney, 모두 CC0 1.0(각 묶음의 License.txt 로 확인, 2026-12-26). 어느 원본을 겹쳤는지는 `sound.py` 의 `SFX` · `VOICE`.

| 묶음 | 주소 | 쓰는 곳 |
| --- | --- | --- |
| Casino Audio | https://kenney.nl/assets/casino-audio | 주사위 · 말 · 카드 · 동전 |
| Impact Sounds | https://kenney.nl/assets/impact-sounds | 건설 · 도장 · 공격 · 방어 |
| Interface Sounds · UI Audio | https://kenney.nl/assets/interface-sounds · https://kenney.nl/assets/ui-audio | 단추 · 반짝임 |
| Music Jingles | https://kenney.nl/assets/music-jingles | 스틸 드럼 · 피치카토 가락 |
| RPG Audio | https://kenney.nl/assets/rpg-audio | 동전 · 책장(창 열고 닫기) |
| Sci-fi Sounds | https://kenney.nl/assets/sci-fi-sounds | 비행기 · 파도 · 불꽃놀이 |
| Voiceover Pack | https://kenney.nl/assets/voiceover-pack | 아나운서(여자 `이름.mp3` · 남자 `이름-m.mp3`) |

아나운서는 성우가 녹음한 말만 씀. YOUR TURN · DOUBLE · HOT CITY · LANDMARK · GOLDEN CHANCE 는 녹음이 없어서 비워 둠(랜드마크 CONGRATULATIONS, 골든 찬스 POWER UP 으로 대신).

주사위 합 읽기 `voice/num-2~12.mp3`(「둘!」~「열둘!」)는 녹음이 아니라 **AI 로 만든 목소리**(사용자 허락 2026-12-27, 숫자에만). 모델 Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice(Apache 2.0, 상업 이용 가능), 목소리 sohee, 한 번에 이어 읽게 한 뒤 숫자마다 잘라 크기를 맞춤.
