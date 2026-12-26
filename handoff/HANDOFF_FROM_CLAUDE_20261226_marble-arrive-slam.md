# CREW MARBLE 도착 장면 · 랜드마크 「쾅!」 장면 (v7.4.9)

- 사용자 요청: 도시 · 관광지에 도착할 때 뜨는 장면을 영상 없이 바꾸기, 랜드마크 건설 때 「랜드마크 건설!」 글자와 미니어처가 판에 쾅 떨어지는 쾌감.
- 구조는 `assets/marble/README.md` 「도착 장면 · 쾅 장면」. PR #306(작은 건물)을 합쳐 두었음: `raze(칸)` → 낙하 순서.
- 첫 판(확대한 게임판 + 캐릭터)은 사용자가 「어색하다」 「이펙트 별로다」 → 사용자 그림 네 장으로 다시 만듦. 원본은 프로젝트 파일 `crew-marble/assets/originals/`(landmark-stage · arrive-desk · impact-burst · impact-dust, v1), 굽는 도구 `scripts/marble/cineart.py`.
- `slam.css` 의 `slset` 은 `forwards` 만 쓸 것(`both` 면 떨어지는 움직임이 사라짐).
- 확인: 844x390(노치 여백 포함) · 1080x810 · 1440x900, 눌러 넘기기, 짧게 · 끄기 · 움직임 줄이기. 실제 휴대폰은 확인 못 함.
