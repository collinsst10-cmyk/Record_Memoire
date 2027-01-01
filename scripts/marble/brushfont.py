"""CREW MARBLE — 캡슐 이름에 쓰는 붓글씨 글꼴(East Sea Dokdo, OFL)을 쓰는 글자만 남겨 추림
사용: pip install fonttools brotli → python3 scripts/marble/brushfont.py EastSeaDokdo-Regular.ttf  (원본: github.com/google/fonts 의 ofl/eastseadokdo)
이름과 기술 한마디(assets/marble/js/stall.js 의 HERO)를 바꿔 새 글자가 생기면 다시 돌리고 css/summon.css 의 ?v= 를 올릴 것
"""
import re, subprocess, sys, pathlib
root = pathlib.Path(__file__).resolve().parents[2] / "assets/marble"; js = (root / "js/stall.js").read_text(); part = js[js.index("const HERO = {"):js.index("const ART")]
text = "".join(sorted(set("".join(re.findall(r'"([^"]+)"', part)) + " !빌런")))
subprocess.run([sys.executable, "-m", "fontTools.subset", sys.argv[1], f"--text={text}", "--flavor=woff2", "--no-hinting", f"--output-file={root / 'fonts/east-sea-dokdo.woff2'}"], check=True); print(len(text), "글자")
