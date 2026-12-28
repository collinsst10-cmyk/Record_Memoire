"""관광지 칸에 서는 입체 조각을 구움 → assets/marble/board/piece-*.webp        python3 scripts/marble/pieceart.py   (pip install opencv-python-headless pillow numpy)
   사용자 2026-12-28 「게임판에 관광지들 진짜 그렇게 둘거야? 조잡하게?」 → 납작한 아이콘 대신, 산 뒤에 서는 미니어처(attractions/*/mini.webp)에서 받침 · 잔장식을 뗀 덩어리 하나.
   같은 그림에서 오려 각도 · 빛 · 재질이 도시 랜드마크와 똑같음. 산 뒤에는 온전한 미니어처(받침 + 장식)가 서므로 둘이 구분됨
   점은 480x480 으로 줄인 미니어처 위의 자리. 오린 선은 grabCut 으로 그림의 윤곽에 맞춤"""
import cv2, numpy as np
from pathlib import Path
R = Path(__file__).resolve().parents[2] / "assets/marble"
OUT = 512
CUT = { # 이름: 덩어리의 둘레
  "disneyland": [(172,286),(172,236),(180,206),(200,205),(212,150),(236,122),(250,92),(262,92),(272,130),(284,150),(286,212),(300,204),(313,206),(319,286),(286,309),(246,318),(200,308)],
  "grand-canyon": [(198,322),(204,300),(210,262),(224,220),(256,220),(268,255),(278,300),(290,326),(262,340),(226,336)],
  "jungfrau": [(110,292),(128,262),(165,232),(185,188),(205,158),(228,140),(250,158),(264,172),(292,184),(322,198),(322,235),(347,262),(372,298),(330,318),(300,322),(284,330),(236,322),(200,300),(165,292),(140,288)],
  "lofoten": [(138,266),(158,215),(173,180),(188,134),(207,134),(227,170),(247,210),(262,232),(285,208),(300,186),(320,205),(337,245),(354,290),(342,300),(300,322),(288,330),(180,338),(172,306)],
  "ryokan": [(191,216),(203,200),(216,184),(196,170),(236,128),(257,130),(353,178),(355,192),(342,206),(342,240),(357,262),(354,282),(346,302),(318,314),(280,302),(235,287),(205,267),(203,228)],
  "universal-studios": [(168,262),(168,210),(196,198),(196,160),(285,160),(285,198),(312,206),(312,262),(302,290),(304,330),(272,353),(240,360),(198,352),(176,326),(180,290)],
  "uyuni": [(120,258),(122,224),(150,210),(190,213),(200,183),(245,176),(277,193),(287,213),(327,213),(360,244),(357,268),(345,279),(322,289),(290,297),(240,301),(190,297),(160,289),(136,279),(124,268)],
}
def put(im, s, x, y):                                   # 가운데 아래(256, 497)를 (x, y)로, 크기 s 배
    return cv2.warpAffine(im, np.float32([[s, 0, x - 256 * s], [0, s, y - 497 * s]]), (OUT, OUT), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
def over(b, a):
    u, v = a[..., 3:] / 255, b[..., 3:] / 255; w = u + v * (1 - u); return np.dstack([np.where(w > 0, (a[..., :3] * u + b[..., :3] * v * (1 - u)) / np.maximum(w, 1e-4), 0), w * 255]).astype(np.float32)
for name, pts in CUT.items():
    im = cv2.imread(str(R / f"attractions/{name}/mini.webp"), cv2.IMREAD_UNCHANGED); k = im.shape[1] / 480; a0 = im[..., 3].astype(float) / 255
    poly = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(poly, [np.int32([(x * k, y * k) for x, y in pts])], 255); poly[a0 < .1] = 0
    n = max(3, int(9 * k)) | 1; el = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); core, wide = cv2.erode(poly, el), poly
    m = np.full(poly.shape, cv2.GC_BGD, np.uint8); m[wide > 0] = cv2.GC_PR_FGD; m[core > 0] = cv2.GC_FGD
    bg, fg = np.zeros((1, 65)), np.zeros((1, 65)); rgb = im[..., :3].copy(); rgb[a0 < .1] = (224, 224, 224); cv2.grabCut(rgb, m, None, bg, fg, 4, cv2.GC_INIT_WITH_MASK)
    f = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8); f = cv2.morphologyEx(f, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); c = cv2.connectedComponentsWithStats(f)
    f = np.where(c[1] == 1 + np.argmax(c[2][1:, 4]), 255, 0).astype(np.uint8); f = cv2.GaussianBlur(cv2.GaussianBlur(f, (0, 0), 1.6) , (0, 0), .6).astype(float) / 255; f = np.clip((f - .35) / .3, 0, 1) * a0
    ys, xs = np.where(f > .5); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; w, h = x1 - x0, y1 - y0
    s = min(OUT * .94 / w, OUT * .9 / h); px = np.dstack([im[..., :3] * f[..., None], f * 255])[y0:y1, x0:x1].astype(np.float32)
    px[..., :3] = np.clip(128 * f[y0:y1, x0:x1, None] + (px[..., :3] - 128 * f[y0:y1, x0:x1, None]) * 1.08, 0, 255)       # 작게 보여도 또렷하게
    px = cv2.resize(px, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); o = np.zeros((OUT, OUT, 4), np.float32)
    X, Y = (OUT - px.shape[1]) // 2, round(OUT * .97) - px.shape[0]; o[Y:Y + px.shape[0], X:X + px.shape[1]] = px; al = np.clip(o[..., 3:], 0, 255)
    o[..., :3] = np.where(al > 0, o[..., :3] * 255 / np.maximum(al, 1), 0); o[..., 3:] = al
    if name == "grand-canyon":                          # 봉우리 하나는 흙더미처럼 보임 → 작은 봉우리를 옆에 하나 더
        o = over(put(cv2.flip(o, 1), .62, 372, 468), put(o, .86, 196, 497))
    if name == "uyuni":                                 # 구름만 보이지 않게, 하늘이 비치는 소금 호수를 아래에
        lake = np.zeros((OUT * 2, OUT * 2, 4), np.float32); c = (512, 850)
        cv2.ellipse(lake, c, (470, 160), 0, 0, 360, (250, 246, 240, 255), -1, cv2.LINE_AA); cv2.ellipse(lake, (c[0], c[1] - 6), (436, 138), 0, 0, 360, (246, 196, 120, 255), -1, cv2.LINE_AA)
        g = np.linspace(0, 1, OUT * 2)[:, None]; w0 = (np.abs(lake[..., 0] - 246) < 1) & (np.abs(lake[..., 2] - 120) < 1); sky = np.array([238, 178, 96]) * (1 - np.clip((g - .7) / .25, 0, 1))[..., None] + np.array([226, 214, 255]) * np.clip((g - .7) / .25, 0, 1)[..., None]
        lake[..., :3] = np.where(w0[..., None], np.broadcast_to(sky, lake[..., :3].shape), lake[..., :3]); lake = cv2.resize(lake, (OUT, OUT), interpolation=cv2.INTER_AREA); al = lake[..., 3:]; lake[..., :3] = np.where(al > 0, lake[..., :3] * 255 / np.maximum(al, 1), 0)
        o = over(lake, put(o, .9, 256, 452))
    cv2.imwrite(str(R / f"board/piece-{name}.webp"), np.clip(o, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90]); print(name, w, h, round(s, 2))
