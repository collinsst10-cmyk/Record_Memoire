"""공포맵 강령술의 방: 캡컷 그림(assets/horror/연출/room.png 2720×1530)을 게임 크기로 → art/haunt/room.webp(1600×800). 불꽃은 지우고 화면에서 따로 그림(haunt.js 의 desk, 꺼지고 켜지게)
사용: python3 scripts/marble/hzroom.py <room.png> [crowd.png]   crowd = 같은 방에 지켜보는 사람들이 앉은 그림(같은 크기) → crowd.webp"""
import pathlib, sys
import cv2, numpy as np
D = pathlib.Path(__file__).resolve().parents[2] / "assets/marble/art/haunt"
for name, f in zip(("room", "crowd"), sys.argv[1:]):
    a = cv2.imdecode(np.fromfile(f, "u1"), 1); h, w = a.shape[:2]; a = cv2.resize(a[h - w // 2:], (1600, 800), interpolation=cv2.INTER_AREA)  # 아래쪽 2:1(왼쪽 위의 도구 표시는 잘려 나감)
    m = np.zeros((800, 1600), "u1"); cv2.ellipse(m, (1010, 503), (23, 42), 0, 0, 360, 255, -1); a = cv2.inpaint(a, m, 5, cv2.INPAINT_TELEA)
    cv2.line(a, (1010, 528), (1011, 551), (20, 28, 40), 4, cv2.LINE_AA)  # 심지
    from PIL import Image; Image.fromarray(a[..., ::-1]).save(D / f"{name}.webp", quality=82, method=6)
