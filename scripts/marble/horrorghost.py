"""공포맵 강령술의 귀신: 캡컷 그림(초록 바탕 2:3)에서 바탕을 지워 art/haunt/<아이디>.webp(640×960). 그다음 js/haunt.js 의 SIT 에 한 줄(방 그림 1000×500 안의 자리 [x 가운데, 위, 너비])
사용: python3 scripts/marble/horrorghost.py <그림 폴더> <아이디[=파일 이름]> ..."""
import pathlib, sys
import numpy as np
from PIL import Image
D = pathlib.Path(__file__).resolve().parents[2] / "assets/marble/art/haunt"
for v in sys.argv[2:]:
    id, f = (v.split("=") + [v])[:2]; a = np.asarray(Image.open(f"{sys.argv[1]}/{f}.png").convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; top = np.maximum(r, b)
    al = 1 - np.clip((g - top - 28) / 90, 0, 1); al[:round(len(al) * .05), :round(al.shape[1] * .09)] = 0  # 왼쪽 위의 도구 표시
    g = np.where(g > top + 12, top + 12 * al, g); rgb = np.dstack([r, g, b]); im = Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype("u1"), "RGBA").convert("RGBa").resize((640, 960), Image.LANCZOS).convert("RGBA")
    im.save(D / f"{id}.webp", quality=84, method=6); print(id, im.getbbox(), (D / f"{id}.webp").stat().st_size // 1024, "KB")
