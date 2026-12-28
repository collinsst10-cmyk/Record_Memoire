"""모서리 간판이 말에 가리지 않게: 미니어처(corners/*/mini.webp)에서 간판만 떼어 말 위에 덮을 한 장(board/sign-*.webp)으로 구움      python3 scripts/marble/cornersign.py
   인천공항은 간판이 낮아 혼자 선 말에도 가림 → 간판을 위로 올리고, 간판이 있던 자리의 건물은 둘레에서 이어 채운 그림(board/corner-airport.webp)을 판에서만 씀. 원본 mini.webp 는 그대로"""
import cv2, numpy as np
from pathlib import Path
R = Path(__file__).resolve().parents[2] / "assets/marble"
BOX = {"start": (215, 188, 430, 256), "resort": (90, 212, 308, 296), "olympics": (205, 215, 430, 302), "airport": (300, 292, 580, 372)}  # 640 그림에서 간판 둘레
UP = {"airport": (-34, -52)}                                                                                                          # 옮길 만큼
for k, (x0, y0, x1, y1) in BOX.items():
    im = cv2.imread(str(R / f"corners/{k}/mini.webp"), cv2.IMREAD_UNCHANGED); c = im[y0:y1, x0:x1].astype(int); b, g, r, a = [c[..., i] for i in range(4)]; lum = (r * 3 + g * 6 + b) / 10
    dark = ((lum < 62) & (a > 120)).astype(np.uint8)                        # 글자를 두른 짙은 테
    dark = cv2.morphologyEx(dark, cv2.MORPH_CLOSE, np.ones((7, 7) if k == "airport" else (3, 3), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(dark); keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 260]).astype(np.uint8)
    cs, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = np.zeros_like(keep); cv2.drawContours(m, cs, -1, 1, -1)
    full = np.zeros(im.shape[:2], np.uint8); full[y0:y1, x0:x1] = m; soft = cv2.GaussianBlur(full.astype(np.float32), (0, 0), .7)
    s = im.copy(); s[..., 3] = (im[..., 3] * np.clip(soft * 1.25, 0, 1)).astype(np.uint8); dx, dy = UP.get(k, (0, 0)); s = np.roll(s, (dy, dx), (0, 1)); cv2.imwrite(str(R / f"board/sign-{k}.webp"), s, [cv2.IMWRITE_WEBP_QUALITY, 92])
    if k in UP:
        hole = cv2.dilate(full, np.ones((7, 7), np.uint8)); o = im.copy(); o[hole > 0, 3] = 0
        solid = cv2.morphologyEx((o[..., 3] > 128).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)), borderValue=0); fill = ((solid > 0) & (hole > 0)).astype(np.uint8)
        rgb = cv2.inpaint(o[..., :3], ((hole > 0) | (o[..., 3] < 128)).astype(np.uint8), 5, cv2.INPAINT_TELEA); o[fill > 0, :3] = rgb[fill > 0]; o[fill > 0, 3] = 255
        cv2.imwrite(str(R / f"board/corner-{k}.webp"), o, [cv2.IMWRITE_WEBP_QUALITY, 92])
    print(k, int(full.sum()))
