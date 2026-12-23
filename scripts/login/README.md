# 접속 화면 비행기 창가 그림

`pip install bpy numba scipy pillow` 와 ffmpeg 가 필요합니다. 결과는 `OUT` 폴더에 생깁니다.

1. `OUT=/tmp/login python sky.py 0` → `t.png` (창밖 한 장면, 객실에 비치는 빛으로도 씀)
2. `OUT=/tmp/login python cabin.py pc 100 40` · `… ph 100 40` → 창 자리가 투명한 객실 그림. 함께 나오는 `VIDEO` 숫자가 components.css `.gate__sky` 의 자리(%)
3. `OUT=/tmp/login python video.py` → `master.mp4` → ffmpeg 로 `assets/img/login/sky.mp4` (H.264, 소리 없음)

그림은 `cabin-wide.webp`(가로) · `cabin-tall.webp`(세로) · `sky.webp`(영상 첫 장면)로 저장합니다.
