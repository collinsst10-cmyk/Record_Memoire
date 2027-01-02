"""빨간 마스크가 달려오는 모습(who/mask-run): 걷는 몸(mask-grab)에 유리 앞 얼굴(pounce/mask)을 얹어, 멀리서부터 코앞까지 같은 얼굴. python3 scripts/elevator/mask_run.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
I = Path(__file__).resolve().parents[2] / "assets/elevator/img"
body = Image.open(I / "who/mask-grab.webp").convert("RGBA"); near = Image.open(I / "pounce/mask.webp").convert("RGBA")
K, CX, NX = .315, 113, 275          # 얼굴 크기 · 몸의 목 가운데 · 얼굴 그림의 가운데
cut = Image.new("L", near.size, 0)
ImageDraw.Draw(cut).polygon([(120, 0), (420, 0), (420, 300), (395, 330), (372, 420), (330, 470), (290, 520), (262, 500), (225, 450), (205, 470), (150, 470), (118, 300)], fill=255)
head = near.copy(); head.putalpha(ImageChops.multiply(near.getchannel("A"), cut.filter(ImageFilter.GaussianBlur(5))))
head = Image.merge("RGBA", [*(c.point(lambda v: min(255, round(255 * (v / 255) ** .72))) for c in head.split()[:3]), head.getchannel("A")])          # 먼 복도는 어두우니 눈 둘레가 까맣게 묻히지 않게 밝힘
head = head.resize((round(near.width * K), round(near.height * K)), Image.LANCZOS)
out = body.copy(); ImageDraw.Draw(out).rectangle((0, 0, out.width, 84), fill=(0, 0, 0, 0))          # 옛 얼굴을 지움
out.alpha_composite(head.crop((max(0, round(NX * K) - CX), 0, head.width, head.height)), (max(0, CX - round(NX * K)), 0))
out.save(I / "who/mask-run.webp", quality=88, method=6, alpha_quality=100)
