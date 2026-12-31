"""끝 화면의 주민 얼굴 점 그림(28x28)을 서 있는 그림에서 만듦(화면팀 9). python3 scripts/elevator/dot.py parcel case … [--box x,y,w]
얼굴만 자르고 밝게, 살빛을 되돌려 있는 얼굴들과 맞춤. 자리는 그림 폭의 가운데 · 위에서부터. 어긋나면 --box 로 직접."""
import sys, numpy as np
from PIL import Image
R = "assets/elevator/img/"
a = [x for x in sys.argv[1:] if not x.startswith("--box")]; box = next((list(map(int, x[6:].split(","))) for x in sys.argv if x.startswith("--box=")), None)
for n in a:
    m = Image.open(f"{R}who/{n}.webp").convert("RGBA"); A = np.asarray(m)[..., 3] > 90; top = int(np.argmax(A.any(1))); row = A[top + 6:top + 70]; xs = np.where(row.any(0))[0]; x = int(np.median(np.where(row)[1])); w = 122
    if box: x0, y0, w = box
    else: x0, y0 = x - w // 2, top - 3
    c = m.crop((x0, y0, x0 + w, y0 + w)).resize((28, 28), Image.BOX); p = np.asarray(c).astype(float); al = p[..., 3:] / 255; v = p[..., :3] @ [.3, .59, .11]; q = np.clip((v / np.percentile(v[al[..., 0] > .6], 97)) ** .7, 0, 1)[..., None]
    face = np.zeros((28, 28, 1)); yy, xx = np.mgrid[:28, :28]; face[(((xx - 13.5) / 7.6) ** 2 + ((yy - 14.5) / 8.4) ** 2 < 1)] = 1; face *= (q > .2) & (yy > 9)[..., None]
    rgb = q * (face * [224, 170, 124] + (1 - face) * [150, 138, 118]); out = al * rgb + (1 - al) * [30, 36, 34]
    Image.fromarray(out.clip(0, 255).astype("uint8")).quantize(20, dither=0).save(f"{R}dot/{n}.png", optimize=True)
