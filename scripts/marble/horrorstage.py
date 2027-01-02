"""공포맵 장소 땅의 단계 그림(다섯 장 + 만화 칸 다섯)을 게임 크기로 줄여 넣는다.
쓰는 법: python3 scripts/marble/horrorstage.py <단계 그림 폴더>  → casefile.js 의 DRAWN 판번호를 올릴 것"""
import sys, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S = sys.argv[1]; D = os.path.join(os.path.dirname(__file__), "../../assets/marble/art/casefile")
IDS = {"jayuro": "jayuro", "hostel": "hostel", "amity": "amityville", "kisaragi": "kisaragi", "inunaki": "inunaki", "salmokji": "salmokji", "oksu": "oksu", "redmask": "red-mask"}
def one(a):
    s, d, k = a
    im = Image.open(f"{S}/{s}-{k}.webp").convert("RGB")
    if k[0] != "s": w, h = im.size; c = .055; im = im.crop((round(w * c), round(h * c), round(w * (1 - c)), round(h * (1 - c))))  # 왼쪽 위의 도구 표시를 잘라 냄
    im.resize((300, 300) if k[0] == "s" else (720, 1080), Image.LANCZOS).save(f"{D}/{d}-{k}.webp", quality=74, method=6)
with ThreadPoolExecutor(8) as p: list(p.map(one, [(s, d, f"{x}{k}") for s, d in IDS.items() for x in ("", "s") for k in range(5)]))
