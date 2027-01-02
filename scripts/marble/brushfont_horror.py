"""CREW MARBLE — 공포맵의 붓글씨(East Sea Dokdo, OFL)를 쓰는 글자만 남겨 추림 → fonts/east-sea-dokdo-hz.woff2
사용: pip install fonttools brotli → python3 scripts/marble/brushfont_horror.py <한글 글꼴.ttf | .woff2>  (원본: github.com/google/fonts 의 ofl/eastseadokdo, 또는 npm @fontsource/east-sea-dokdo 의 korean-400-normal.woff2). 영문 · 숫자는 같은 꾸러미의 latin 파일을 그대로 씀(east-sea-dokdo-latin.woff2)
공포맵의 이름 · 한 줄 · 귀신 · 장면 글(maps.js 의 horror, horror.js, haunt.js, casefile.js, hz-show.js)을 바꿔 새 글자가 생기면 다시 돌리고 css/casefile.css 의 ?v= 를 올릴 것
"""
import re, subprocess, sys, pathlib
root = pathlib.Path(__file__).resolve().parents[2] / "assets/marble"
maps = (root / "js/maps.js").read_text(); part = maps[maps.index("    horror: {"):]
for f in ("horror", "haunt", "casefile", "hz-show"):
    p = root / f"js/{f}.js"
    if p.exists(): part += re.sub(r"/\*.*?\*/|(?<!:)//[^\n]*", "", p.read_text(), flags=re.S)
for p in (root / "js").glob("*.js"): part += "".join(re.findall(r"(?<![\w.])(?:CM\.pop\.shout|shout|word)\([^)]*", p.read_text()))  # 크게 뜨는 알림
text = "".join(sorted(set(re.sub(r"[^가-힣]", "", part)) | set("빈땅소문목격담영상실체완성독점파산승리직전컬러관광지라인땅구슬밤해뜰때까지살아남은사람만원")))
out = root / "fonts/east-sea-dokdo-hz.woff2"
subprocess.run([sys.executable, "-m", "fontTools.subset", sys.argv[1], f"--text={text}", "--flavor=woff2", "--no-hinting", f"--output-file={out}"], check=True)
from fontTools.ttLib import TTFont
have = TTFont(out).getBestCmap(); print(len(text), "글자 · 없는 글자:", "".join(c for c in text if ord(c) not in have), out.stat().st_size // 1024, "KB")
