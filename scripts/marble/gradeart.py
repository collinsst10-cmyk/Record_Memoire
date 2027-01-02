# 등급 글자 그림(초록 바탕 원본) → effects/grade-등급.webp. 사용: gradeart.py 원본.png 등급(n·r·e·l)  ※ 오리는 도구는 crew-marble/tools/fx-key.py
import sys, subprocess, tempfile, os
from PIL import Image
src, g = sys.argv[1:3]
tmp = os.path.join(tempfile.mkdtemp(), "k.webp")
subprocess.run([sys.executable, "/mnt/project-files/crew-marble/tools/fx-key.py", src, tmp, "green", "1000"], check=True)
im = Image.open(tmp); a = im.getchannel("A").point(lambda v: 255 if v > 20 else 0); im = im.crop(a.getbbox())
im.thumbnail((760, 760), Image.LANCZOS)
out = os.path.join(os.path.dirname(__file__), "../../assets/marble/effects", f"grade-{g}.webp"); im.save(out, quality=88, method=6); print(im.size, os.path.getsize(out))
