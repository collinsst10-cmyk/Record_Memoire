"""공포맵 땅 카드 그림 한 장 넣기(단계 그림이 따로 없는 땅): 832x1248 로 줄여 art/casefile/<아이디>.webp. 그다음 js/casefile.js 의 PHOTO 에 아이디 한 줄
사용: python3 scripts/marble/horrorcase.py <아이디> <캡컷 원본 2:3>   단계(소문 → 실체)에 따른 밝기와 사람 그림자는 css/casefile.css 의 .is-pic"""
import pathlib, sys
from PIL import Image
im = Image.open(sys.argv[2]).convert("RGB"); w, h = im.size; im = im.crop((round(w * .05), round(h * .05), w - round(w * .05), h - round(h * .05)))  # 가장자리 다듬기(모서리의 도구 표시 포함)
im.resize((832, 1248), Image.LANCZOS).save(pathlib.Path(__file__).resolve().parents[2] / f"assets/marble/art/casefile/{sys.argv[1]}.webp", quality=80, method=6)
