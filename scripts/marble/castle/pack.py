"""구운 장면(exr)에 빛 번짐 · 필름 색을 입혀 게임용 webp 로: python pack.py 구운폴더 나올폴더 [품질] → 두 자리 번호로 assets/marble/effects/castle/ 에(고치면 castle.js 의 ?v= 도)"""
import cv2, numpy as np, sys, glob, os, OpenEXR  # pip install opencv-python-headless OpenEXR
src, dst, q = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 62; os.makedirs(dst, exist_ok=True)
for f in sorted(glob.glob(src + "/*.exr")):
    a = OpenEXR.File(f).channels()["RGB"].pixels[..., ::-1].astype(np.float32); h, w = a.shape[:2]; a = np.minimum(a, 18)
    hot = np.maximum(a - .9, 0); glow = sum(cv2.GaussianBlur(hot, (0, 0), w * s) * k for s, k in ((.003, .5), (.009, .38), (.03, .28))); a = a * 1.35 + glow * .95
    a = (a * (2.51 * a + .03)) / (a * (2.43 * a + .59) + .14); a = np.clip(a, 0, 1) ** (1 / 2.2)  # 필름 톤
    y, x = np.mgrid[0:h, 0:w]; v = np.hypot((x / w - .5) * 1.0, (y / h - .5) * .8); a *= (1 - .75 * np.clip((v - .28) / .4, 0, 1) ** 1.5)[..., None]
    a[..., 1] = a[..., 1] * (1.05 - .2 * a[..., 1]) + .07 * a[..., 2] * (1 - a[..., 1]); a[..., 2] *= .97; a = np.clip((a - .035) * 1.12, 0, 1); lum = a.mean(2, keepdims=True); a = lum + (a - lum) * 1.06; cv2.imwrite(f"{dst}/{os.path.basename(f)[:-4]}.webp", (np.clip(a, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
