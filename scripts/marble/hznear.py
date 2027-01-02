"""공포맵 강령술: 코앞에 다가온 얼굴(먹선 SVG)을 만들어 assets/marble/art/haunt/near.svg 로 적음. 귀신마다의 그림(haunt.js 의 PIC)이 오기 전까지 모두 이 얼굴. 피 · 상처 없음"""
import random, math, os
R = random.Random(13); INK = "#04080a"; o = []
P = lambda d, f, x="": o.append(f'<path d="{d}" fill="{f}" {x}/>')
def lock(x0, y0, x1, y1, w, bend, f, edge=""):  # 위는 굵고 끝이 가는 머리카락 한 가닥
    mx, my = (x0 + x1) / 2 + bend, (y0 + y1) / 2
    P(f"M{x0-w:.0f} {y0:.0f}Q{mx-w*.9:.0f} {my:.0f} {x1:.0f} {y1:.0f}Q{mx+w*.9:.0f} {my:.0f} {x0+w:.0f} {y0:.0f}Z", f, edge)
def hatch(x, y, dx, dy, n, sx, sy, w=2.4):
    for i in range(n):
        j = R.uniform(-3, 3); k = R.uniform(.7, 1.15); a, b = x + sx * i + j, y + sy * i + j
        P(f"M{a:.0f} {b:.0f}L{a+dx*k:.0f} {b+dy*k:.0f}L{a+dx*.5+w:.0f} {b+dy*.5+w:.0f}Z", INK)
o.append('<defs><radialGradient id="a" cx=".46" cy=".8" r=".85"><stop offset="0" stop-color="#e6ead2"/><stop offset=".36" stop-color="#a9b5a6"/><stop offset=".6" stop-color="#4c5d5c"/><stop offset=".8" stop-color="#1b2827"/><stop offset="1" stop-color="#16211f"/></radialGradient><radialGradient id="b"><stop offset=".55" stop-color="#eef0dc"/><stop offset="1" stop-color="#8c9a8d"/></radialGradient><radialGradient id="c"><stop offset=".45" stop-color="#04080a"/><stop offset="1" stop-color="#04080a" stop-opacity="0"/></radialGradient></defs>')
for i in range(26):  # 뒤쪽 머리
    x = 90 + i * 24; lock(300 + (x - 400) * .55 + 100, -60, x + R.uniform(-30, 30), 860 + R.uniform(0, 80), 26, (x - 400) * .5, INK)
P("M238 250Q232 70 400 62Q570 70 562 262Q562 420 512 520Q462 622 402 626Q338 622 290 518Q240 420 238 250Z", "url(#a)", f'stroke="{INK}" stroke-width="7"')
# 눈가의 그늘 · 눈 둘: 크게 뜬 흰자에 아주 작은 눈동자(정면을 봄)
for cx, cy, r in ((322, 292, 1), (480, 286, 1.08)):
    o.append(f'<ellipse cx="{cx}" cy="{cy+6}" rx="{86*r:.0f}" ry="{84*r:.0f}" fill="url(#c)"/><ellipse cx="{cx}" cy="{cy}" rx="{44*r:.0f}" ry="{41*r:.0f}" fill="url(#b)" stroke="{INK}" stroke-width="6"/><circle cx="{cx+(400-cx)*.05:.0f}" cy="{cy+2}" r="{8.5*r:.1f}" fill="{INK}"/>')
    for k in range(7): a = math.radians(200 + k * 23); x, y = cx + math.cos(a) * 52 * r, cy + math.sin(a) * 50 * r; P(f"M{x:.0f} {y:.0f}L{x+math.cos(a)*22:.0f} {y+math.sin(a)*20:.0f}L{x+6:.0f} {y+4:.0f}Z", INK)
    for k in (0, 1): P(f"M{cx-46*r:.0f} {cy+50*r+k*15:.0f}Q{cx} {cy+70*r+k*18:.0f} {cx+44*r:.0f} {cy+48*r+k*15:.0f}Q{cx} {cy+76*r+k*18:.0f} {cx-46*r:.0f} {cy+50*r+k*15:.0f}Z", INK)
P("M392 372Q384 402 376 408Q388 416 398 410Q410 418 424 407Q414 400 410 372Q414 404 400 404Q388 402 392 372Z", INK)
# 입: 길게 벌어진 어둠
P("M352 452Q400 430 452 450Q474 500 456 556Q428 602 400 602Q368 600 346 554Q330 500 352 452Z", "#020506", f'stroke="{INK}" stroke-width="6"'); P("M366 462Q400 448 440 460Q400 456 366 462Z", "#5f6f69")
hatch(296, 430, 34, 22, 9, 4, 11); hatch(508, 424, -34, 24, 9, -4, 11); hatch(352, 606, 8, 16, 11, 9, 0); hatch(270, 360, 26, 8, 7, 2, 10); hatch(540, 356, -26, 10, 7, -2, 10)
E_ = 'stroke="#5d706f" stroke-width="1.6"'
for i in range(34):  # 얼굴을 덮은 젖은 머리
    t = i / 33; x = 205 + t * 390; c = (x - 400)
    if 452 < x < 520 or 352 < x < 372: continue
    lock(400 + c * .22 + R.uniform(-8, 8), 20 + abs(c) * .12, x + R.uniform(-16, 16) + c * .12, R.uniform(560, 860) if abs(c) > 84 else R.uniform(300, 470), R.uniform(5, 15) if abs(c) > 84 else R.uniform(3, 7), c * .72, INK, E_)
P("M196 300Q176 20 400 4Q628 20 606 310Q588 130 520 84Q446 46 400 52Q350 46 284 88Q214 140 196 300Z", INK)
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 20 680 620">{"".join(o)}</svg>'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/marble/art/haunt/near.svg"), "w").write(svg); print(len(svg))
