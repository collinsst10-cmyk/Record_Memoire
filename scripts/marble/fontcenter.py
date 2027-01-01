#!/usr/bin/env python3
"""CREW MARBLE 글꼴을 줄 한가운데로: 도현 · Bebas 는 글자가 줄 가운데보다 위에 그려져 단추 글자가 떠 보임 → 글꼴의 위 · 아래 높이 값만 내림(글자 모양 그대로)
  pip install fonttools brotli · python scripts/marble/fontcenter.py <새로 받은 글꼴.woff2> [내릴 양, 1000 분의 1em · 도현 95 · Bebas 60]
  지금 assets/marble/fonts 의 do-hyeon · do-hyeon-latin · bebas-neue 는 이미 내려져 있음 — 두 번 돌리지 말 것. 바꾼 뒤 css/marble.css 의 ?v= 도 올림"""
import sys
from fontTools.ttLib import TTFont
path, d = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 95
t = TTFont(path); h, o = t["hhea"], t["OS/2"]
h.ascent += d; h.descent += d; o.sTypoAscender += d; o.sTypoDescender += d; o.usWinAscent += d; o.usWinDescent -= d
t.flavor = "woff2"; t.save(path); print(path, h.ascent, h.descent)
