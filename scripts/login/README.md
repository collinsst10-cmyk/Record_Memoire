# 접속 화면 하늘 영상

`pip install numba scipy pillow` 와 ffmpeg 가 필요합니다. 결과는 `OUT` 폴더에 생깁니다.

1. `OUT=/tmp/login python video.py` → `master-wide.mp4`(PC · 아이패드) · `master-tall.mp4`(휴대폰). `video.py wide` 처럼 하나만 구울 수도 있음
2. ffmpeg 로 줄여 `assets/img/login/sky-wide.mp4` · `sky-tall.mp4` (H.264, 소리 없음)
3. 각 영상의 첫 장면을 `sky-wide.webp` · `sky-tall.webp` 로 저장 (영상이 뜨기 전 · 움직임 줄이기에서 보임)

구도(높이 · 해의 방향 · 수평선 자리)는 `sky.py` 의 `VIEWS` 에서 바꿉니다.
