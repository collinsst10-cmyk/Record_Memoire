# CREW MARBLE 소리 파일

모두 게임에 넣어 배포해도 되는 것만(CC0 · 퍼블릭 도메인, 표시 의무 없음). 게임 안 표기는 설정 창의 「음악 · 효과음 출처」(`js/sound-ui.js`). 자르고 섞은 과정은 `scripts/marble/sound.py` 에 그대로 있음 — 파일을 직접 고치지 말고 그 코드를 고쳐 다시 구움.

## 배경음악 `bgm/`
| 파일 | 쓰는 때 | 곡 · 연주 | 원본 파일 | 사용권 |
| --- | --- | --- | --- | --- |
| `tour.mp3` WORLD TOUR | 첫 화면 · 초반 | 모차르트 「피가로의 결혼」 서곡 · Musopen | `Mozart_MarriageOfFigaro/….flac` (`assets/audio/capital/mozart-figaro-overture.mp3` 와 같은 녹음) | Public Domain Mark 1.0 |
| `compete.mp3` COMPETITION | 중반 뒤 | 멘델스존 교향곡 4번 「이탈리아」 4악장 살타렐로 · Musopen | `Mendelssohn_ItalianSymphony/…-04-Saltarellopresto.flac` | Public Domain Mark 1.0 |
| `final.mp3` FINAL MOMENT | 독점 임박 · 파산 위기 · 마지막 1분 | 그리그 「페르 귄트」 산왕의 궁전에서 · Musopen | `Greig_PeerGynt/…-04-InTheHallOfTheMountainKing.flac` | Public Domain Mark 1.0 |

원본: https://archive.org/details/MusopenCollectionAsFlac (확인 2026-12-26). 되돌아가는 자리(초)는 `js/sound.js` 의 `BGM`.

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
