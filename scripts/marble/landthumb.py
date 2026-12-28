"""CREW MARBLE — 부동산 모아 보기(js/holdings.js)의 작은 그림: 소유권 카드 28장을 한 줄 그림 하나로 → assets/marble/board/lands.webp
순서는 places.js 에 적힌 차례(부동산만). 소유권 카드 그림이나 그 차례를 바꾸면 다시 실행. 사용: python3 scripts/marble/landthumb.py"""
import json, subprocess
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]; M = ROOT / "assets/marble"; W, H = 108, 132
JS = "const P=require('./assets/marble/js/places.js');console.log(JSON.stringify(Object.keys(P.PLACES).filter(P.buyable)))"
ids = json.loads(subprocess.run(["node", "-e", JS], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
out = Image.new("RGB", (W * len(ids), H))
for k, i in enumerate(ids):
    im = Image.open(next(M.glob(f"*/{i}/card.webp"))).convert("RGB"); w = im.width; h = round(w * H / W); y = round((im.height - h) * .55)
    out.paste(im.crop((0, y, w, y + h)).resize((W, H), Image.LANCZOS), (k * W, 0))
out.save(M / "board/lands.webp", quality=82, method=6); print(len(ids), out.size, (M / "board/lands.webp").stat().st_size)
