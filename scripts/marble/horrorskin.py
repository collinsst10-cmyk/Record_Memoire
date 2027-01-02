"""CREW MARBLE — 공포맵의 옷: 다른 맵이 함께 쓰는 화면(현황판 · 창 · 단추 · 알림 · 순위표 …)의 남색 · 금색 · 아이보리를 밤의 먹색 · 쇳빛 · 바랜 종이로 바꾼 css/horror-skin.css 를 만듦
사용: pip install tinycss2 → python3 scripts/marble/horrorskin.py   (css 를 고치면 다시 돌릴 것. 결과 파일은 직접 고치지 말 것)
- 색을 적은 선언만 모두 옮김(바뀌지 않는 색도 함께: 안 그러면 나중 규칙이 덮던 것이 풀림). 크기 · 배치는 건드리지 않음
- 선택자 앞은 :where() 라 힘의 세기가 같음. 공포맵을 고르면 js/hz-show.js 가 맨 뒤에 붙임 → 다른 맵은 그대로
"""
import re, colorsys, pathlib, tinycss2
from tinycss2.color3 import parse_color
css = pathlib.Path(__file__).resolve().parents[2] / "assets/marble/css"; html = (css.parent / "index.html").read_text()
SKIP = {"haunt", "casefile", "claim", "cell", "horror-skin", "summon", "cast", "strike", "deed", "macau", "orb", "yongwon", "stall", "town", "play", "flea", "claw", "gacha", "strings"}
files = [f for f in re.findall(r'css/([a-z0-9-]+)\.css', html) if f not in SKIP and (css / f"{f}.css").exists()]; files = list(dict.fromkeys(files))
W, W2 = ':where(html[data-world="horror"])', ':where([data-world="horror"])'
PAIR = ["effects/rays", "effects/mult", "effects/impact", "effects/fx-bits", "effects/digits", "rank/1", "rank/2", "rank/3", "rank/4", "board/victory"]  # 짝이 있는 그림
SWAP = {"board/center": "board/hz-floor", "board/sky": "board/hz-title", "board/title": "board/hz-title", "board/title-tall": "board/hz-title", **{k: "/hz-".join(k.split("/")) for k in PAIR}}
def shade(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r, g, b); d = h * 360; c = max(r, g, b) - min(r, g, b)
    if c < .05 and l > .97: return (.91, .93, .88) if l < .999 else (r, g, b)
    if 185 <= d <= 262 and c > .05:  # 남색 · 하늘색 → 밤의 먹색(밝은 것은 흐린 청록 잿빛)
        return colorsys.hls_to_rgb(190 / 360, l * .62 + .01 if l < .5 else l * .9, min(s, .2 if l < .5 else .14))
    if 28 <= d <= 58 and c > .05:    # 금색 · 아이보리
        if s > .45 and c > .25:
            if l > .62: return colorsys.hls_to_rgb(64 / 360, min(.86, l + .02), .55)  # 누를 것 · 고른 것: 병든 형광등
            if l > .34: return colorsys.hls_to_rgb(185 / 360, l * 1.08, .1)            # 가는 금색 선 → 쇠
            return colorsys.hls_to_rgb(75 / 360, l * .75, .28)                         # 금색 위의 짙은 글자
        return colorsys.hls_to_rgb(75 / 360, l * (.9 if l > .6 else .85), .12)          # 아이보리 면 → 바랜 종이
    return r, g, b
TOK = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)')
def one(m):
    c = parse_color(m.group(0))
    if c is None or not hasattr(c, "red"): return m.group(0)
    r, g, b = (min(1, max(0, v)) for v in shade(c.red, c.green, c.blue)); a = f"{round(c.alpha * 255):02x}" if c.alpha < 1 else ""
    return "#%02x%02x%02x%s" % (round(r * 255), round(g * 255), round(b * 255), a)
def tint(v):
    v = re.sub(r'url\(\.\./([\w/-]+)\.webp(\?v=\w+)?\)', lambda m: f"url(../{SWAP[m[1]]}.webp?v=2)" if m[1] in SWAP else m[0], v)
    return re.sub(r'url\([^)]*\)|' + TOK.pattern, lambda m: m.group(0) if m.group(0).startswith("url") else one(m), v)
NAMED = re.compile(r'\b(white|black|gold|navy|ivory)\b'); PROP = re.compile(r'^(color|fill|stroke|background.*|border(?!.*radius).*|box-shadow|text-shadow|outline.*|caret-color|-webkit-text-stroke.*|-webkit-text-fill-color|accent-color)$')
text = {f: (css / f"{f}.css").read_text() for f in files}
VARS = {m for t in text.values() for m, v in re.findall(r'(--[\w-]+)\s*:\s*([^;}]+)', t) if TOK.search(v)}
def split(sel):
    out, d, cur = [], 0, ""
    for ch in sel:
        d += ch in "(["; d -= ch in ")]"
        if ch == "," and not d: out.append(cur); cur = ""
        else: cur += ch
    return [x.strip() for x in out + [cur] if x.strip()]
def pre(s):
    m = re.match(r'^(:root|html)([^\s>+~]*)(.*)$', s, re.S); return f"{m[1]}{m[2]}{W2}{m[3]}" if m else f"{W} {s}"
def rules(nodes):
    out = ""
    for n in nodes:
        if n.type == "qualified-rule":
            ds = [x for x in tinycss2.parse_declaration_list(n.content, True, True) if x.type == "declaration"]; body = ""
            for x in ds:
                if PROP.match(x.lower_name) or x.name in VARS: body += f"{x.name}: {tint(tinycss2.serialize(x.value).strip())}{' !important' if x.important else ''}; "
            if body: out += f"{', '.join(pre(s) for s in split(tinycss2.serialize(n.prelude)))} {{ {body.strip()} }}\n"
        elif n.type == "at-rule" and n.lower_at_keyword in ("media", "supports") and n.content:
            b = rules(tinycss2.parse_rule_list(n.content, True, True))
            if b: out += f"@{n.at_keyword}{tinycss2.serialize(n.prelude).rstrip()} {{\n{b}}}\n"
    return out
res = "/* 저절로 만든 파일 — 고치지 말 것: scripts/marble/horrorskin.py (공포맵에서만 켜짐) */\n" + "".join(f"/* {f} */\n{r}" for f in files if (r := rules(tinycss2.parse_stylesheet(text[f], True, True))))
res = re.sub(r'\s*/\*(?! 저절로).*?\*/', "", res, flags=re.S) + "\n"
(css / "horror-skin.css").write_text(res); print(len(files), "파일 ·", len(res) // 1024, "KB")
