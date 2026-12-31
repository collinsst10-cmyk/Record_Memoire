"""심야 승강기 — 오려 낸 사람 그림(<폴더>/*.png)을 게임용으로 다듬음
  python3 scripts/elevator/people.py <오려 낸 그림 폴더> <괴성 그림>
  assets/elevator/img/who/이름.webp(640px 높이) · face/이름.webp(얼굴) · js/rig.js(목 · 골반 자리)"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage
SRC, SCREAM = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "elevator")
os.makedirs(f"{OUT}/img/who", exist_ok=True); os.makedirs(f"{OUT}/img/face", exist_ok=True); os.makedirs(f"{OUT}/js", exist_ok=True)
NAMES = {"a0": "jieun", "a1": "park", "a2": "granny", "a3": "minjae", "a4": "doyun", "b0": "nurse", "b1": "guard", "b2": "auntie", "b3": "grandpa",
         "c0": "pajama", "c1": "coat", "c2": "uncle", "c3": "sua", "c4": "hood", "m0": "wet", "m1": "grin", "m2": "back", "m3": "gaunt", "spider": "spider"}
H = 640; rig = {}
def clean(im):
    a = np.asarray(im).copy(); al = a[..., 3]
    lab, n = ndimage.label(al > 40)
    big = 1 + np.argmax(ndimage.sum(al > 40, lab, range(1, n + 1)))
    keep = ndimage.binary_dilation(lab == big, iterations=2)
    al = np.where(keep, al, 0).astype(np.float32)
    al = np.clip((ndimage.gaussian_filter(ndimage.minimum_filter(al, 3), .7) - 40) / 200, 0, 1)      # 밝은 배경이 묻은 가장자리를 한 겹 깎음
    # 가장자리 색은 안쪽 색으로
    solid = al > .96; idx = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = a[..., :3][idx[0], idx[1]]
    out = np.dstack([rgb, (al * 255).astype(np.uint8)])
    return Image.fromarray(out.astype(np.uint8))
def trim(im, k):
    """옆 사람 소매가 묻은 가장자리(원본 그림에서 붙어 서 있던 사람들)"""
    a = np.asarray(im).copy()
    if k == "c1": a[:560, :17, 3] = 0; a[:, :2, 3] = 0; a[:, -5:, 3] = 0
    if k == "c0": a[555:, -14:, 3] = 0; a[:, -4:, 3] = 0
    if k in ("c2", "c3"): a[:, :7, 3] = 0; a[:, -6:, 3] = 0
    return Image.fromarray(a)
def save(im, name): im.save(f"{OUT}/img/{name}.webp", quality=84, alpha_quality=90, method=6)
for k, name in NAMES.items():
    im = clean(trim(Image.open(f"{SRC}/{k}.png"), k)); im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 30 else 0).getbbox())
    s = H / im.height; im = im.resize((round(im.width * s), H), Image.LANCZOS)
    if name == "spider":                                            # 눈 밑 붉은 자국은 뺌(피 표현 없음)
        a = np.asarray(im).astype(np.float32); r = a[..., 0] - (a[..., 1] + a[..., 2]) / 2; m = np.clip((r - 8) / 20, 0, 1)[..., None]
        a[..., :3] = a[..., :3] * (1 - m) + (a[..., :3].mean(-1, keepdims=True) * .9) * m; im = Image.fromarray(a.astype(np.uint8))
        save(im, "who/spider"); rig[name] = dict(w=round(im.width / H, 3)); continue
    al = np.asarray(im.getchannel("A")) > 100
    wid = al.sum(1); lo, hi = int(H * .09), int(H * .22)
    neck = lo + int(np.argmin(ndimage.gaussian_filter1d(wid[lo:hi].astype(float), 2)))
    if name in ("wet", "back", "sua"): neck = int(H * .15)
    xs = np.where(al[:neck])[1]; cx = xs.mean() / im.width                # 머리 가운데 = 몸 가운데
    rig[name] = dict(w=round(im.width / H, 3), c=round(float(cx), 3), neck=round(1 - neck / H, 3))
    save(im, f"who/{name}")
    r = int(neck * .75); fx = int(cx * im.width); f = Image.new("RGB", (2 * r, 2 * r), (24, 26, 25)); q = im.crop((fx - r, int(neck * .56) - r, fx + r, int(neck * .56) + r)); f.paste(q, (0, 0), q)
    f.resize((112, 112), Image.LANCZOS).save(f"{OUT}/img/face/{name}.webp", quality=82)
    if name in ("nurse", "grandpa", "jieun", "uncle", "coat", "minjae"):                # 얼굴 없는 것: 얼굴을 살결로 덮음
        hw = np.asarray(im.getchannel("A"))[int(neck * .55)] > 100; ww = hw.sum()
        fy, rx, ry = neck * .6, ww * .27, neck * .3
        a = np.asarray(im.convert("RGB")).astype(np.float32); yy, xx = np.mgrid[:H, :im.width]
        d = ((xx - fx) / rx) ** 2 + ((yy - fy) / ry) ** 2
        cheek = a[(d < 1) & (a.sum(-1) > np.percentile(a[d < 1].sum(-1), 45)) & (a.sum(-1) < np.percentile(a[d < 1].sum(-1), 85))].mean(0)
        shade = 1.06 - .22 * ((xx - fx) / rx + 1) / 2 - .16 * np.clip((yy - fy) / ry, 0, 1)
        n = ndimage.gaussian_filter(np.random.default_rng(3).normal(0, 9, d.shape), 1.2)
        skin = cheek * shade[..., None] + n[..., None]
        m = ndimage.gaussian_filter(np.clip((1.12 - d) / .4, 0, 1), 2)[..., None]
        a = a * (1 - m) + skin * m
        g = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA"); g.putalpha(im.getchannel("A")); save(g, f"who/{name}-x")
Image.open(SCREAM).convert("RGB").resize((900, 1200), Image.LANCZOS).save(f"{OUT}/img/scream.webp", quality=78)
open(f"{OUT}/js/rig.js", "w").write("/* scripts/elevator/people.py 가 만듦 — 직접 고치지 말 것. w = 너비/키, c = 몸 가운데, neck = 목 높이(바닥 0 · 정수리 1) */\nwindow.EV = window.EV || {};\nEV.RIG = " + json.dumps(rig) + ";\n")
print(rig)
