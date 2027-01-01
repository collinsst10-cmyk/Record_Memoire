"""용원 맵 모서리 넷: 사용자가 만든 그림을 자리에 맞춰 줄이고 · 뒤집고, 세계 여행 모서리와 같은 간판(남색 판 · 금테 · 크림 글자)을 세움
사용자 2027-01-01 「도미노 피자 가리는데」 「버스가 왼쪽에」 「동부도서관도 회전하자. 하나로 마트랑 겹친다」 「이름 넣어야지. 세계모험맵 처럼」
쓰는 법: python3 scripts/marble/cornerart.py 원본폴더   (yw-school · yw-library · yw-bus · yw-gym.webp, 640 정사각) → corners/{아이디}/mini.webp · specials/yw-bus/mini.webp
간판 글자는 Chromium 으로 찍음. 글꼴은 세계 여행 간판과 같은 계열(npm @fontsource/noto-sans-kr 을 풀어 둔 폴더를 둘째 값으로)
"""
import sys, os, re, base64, json, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageOps
SRC, FONT = sys.argv[1:3]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/'); N = 640
# 아이디: 나갈 곳 · 뒤집기 · 크기 · 옮기기(px) · 간판 [글자, 가운데 x, 아래 y, 다리 길이] · 뒤집은 뒤 바로 읽히게 되돌릴 글자 자리(원본의 네 꼭짓점: 왼위 · 오위 · 오아래 · 왼아래)
SET = {
    'yw-school': dict(out='corners', flip=0, k=1, by=(0, 0), sign=['START', 430, 374, 14]),
    'yw-library': dict(out='corners', flip=1, k=.84, by=(-30, 13), sign=['동부도서관', 170, 400, 14], fix=[
        [(312.5, 423.7), (359.4, 417.5), (359.4, 426.9), (312.5, 432.7)], [(313, 458.7), (361.2, 451.9), (361.2, 459.4), (313, 465)]]),
    'yw-bus': dict(out='specials', flip=1, k=.9, by=(0, 8), sign=['버스 정류장', 452, 364, 12], fix=[
        [(305.4, 429), (331.6, 435.8), (331.6, 445.2), (305.4, 438.4)], [(364.6, 425.7), (388.3, 416.4), (388.3, 422.3), (364.6, 432.8)], [(363.2, 334.8), (403.7, 321.2), (403.7, 331.5), (363.2, 344.5)]]),
    'yw-gym': dict(out='corners', flip=0, k=.72, by=(36, 11), sign=['헬스 404', 450, 348, 16], wall=[(90, 342), (322, 279), (560, 346)]),
}
def signs():  # 간판 그림을 4배로
    d = tempfile.mkdtemp(); js = os.path.join(d, 's.cjs')
    css = open(FONT + '/900.css').read(); css = re.sub(r'url\(\./files/([^)]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode(open(f'{FONT}/files/{m[1]}', 'rb').read()).decode() + ')', css); css = '\n'.join(b for b in re.findall(r'@font-face \{.*?\}', css, re.S))
    open(js, 'w').write("""const { chromium } = require('playwright'); (async () => { const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 4 }), L = %s;
    await p.setContent(`<style>%s*{margin:0}body{background:transparent}p{display:inline-block;margin:6px;padding:5px 12px 6px;border-radius:6px;font:900 27px/1.15 'Noto Sans KR';letter-spacing:.3px;color:#fffdf6;white-space:nowrap;background:linear-gradient(#25396b,#16264d);border:3px solid #cfa257;box-shadow:0 0 0 1.5px #5b3d12,inset 0 0 0 1px #0b1733;text-shadow:0 1.5px 0 #0a1530}</style>` + L.map(([k, t]) => `<div><p id=${k}>${t}</p></div>`).join('')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    for (const [k] of L) { const r = await p.locator('#' + k).boundingBox(); await p.screenshot({ path: '%s/' + k + '.png', omitBackground: true, clip: { x: r.x - 3, y: r.y - 3, width: r.width + 6, height: r.height + 6 } }); } await b.close(); })();""" % (
        json.dumps([[k, v['sign'][0]] for k, v in SET.items()], ensure_ascii=False), css, d))
    subprocess.run(['node', js], check=True); return {k: Image.open(f'{d}/{k}.png').convert('RGBA') for k in SET}
def homo(src, dst):  # dst → src 로 가는 여덟 수(PIL PERSPECTIVE)
    A = [];
    for (x, y), (u, v) in zip(dst, src): A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
    return np.linalg.solve(np.array(A, float), np.array([c for p in src for c in p], float))
S = 4; S4 = signs()
for id, o in SET.items():
    a = Image.open(f'{SRC}/{id}.webp').convert('RGBA').resize((N * S, N * S), Image.LANCZOS)
    if 'wall' in o:  # 벽을 붉은 띠 높이로 낮춤
        W = [(x * S, y * S) for x, y in o['wall']]; m = Image.new('L', a.size, 255); ImageDraw.Draw(m).polygon([(0, 0), (0, W[0][1]), *W, (N * S, W[-1][1]), (N * S, 0)], fill=0)
        al = a.getchannel('A'); e = Image.new('RGBA', a.size); ImageDraw.Draw(e).line(W, fill=(92, 96, 102, 255), width=6 * S); e.putalpha(ImageChops.multiply(e.getchannel('A'), al)); a.alpha_composite(e); a.putalpha(ImageChops.multiply(al, m))
    if o['flip']:
        b = ImageOps.mirror(a)
        for q in o.get('fix', []):
            q = [(x * S, y * S) for x, y in q]; f = [(N * S - x, y) for x, y in (q[1], q[0], q[3], q[2])]  # 뒤집힌 그림에서 읽는 순서대로의 네 꼭짓점
            p = a.transform(a.size, Image.PERSPECTIVE, homo(q, f), Image.BICUBIC); m = Image.new('L', a.size); ImageDraw.Draw(m).polygon(f, fill=255); b.paste(p, (0, 0), m)
        a = b
    k = o['k']; w = round(N * S * k); c = Image.new('RGBA', a.size); cx, cy = 320 * S, 460 * S  # 칸 한가운데(가로 320, 세로 460)를 두고 줄임
    c.alpha_composite(a.resize((w, w), Image.LANCZOS), (max(0, round(cx - cx * k + o['by'][0] * S)), round(cy - cy * k + o['by'][1] * S)), (max(0, -round(cx - cx * k + o['by'][0] * S)), 0))
    t, x, y, leg = o['sign']; s = S4[id]; W, H = s.size; d = ImageDraw.Draw(c)
    for dx in (-.28, .28): X = (x + dx * W / S) * S; d.rectangle([X - 2.4 * S, (y - 4) * S, X + 2.4 * S, (y + leg) * S], fill=(122, 86, 36, 255)); d.rectangle([X - 2.4 * S, (y - 4) * S, X - .4 * S, (y + leg) * S], fill=(214, 172, 96, 255))
    c.alpha_composite(s, (round(x * S - W / 2), round(y * S - H))); c = c.resize((N, N), Image.LANCZOS); c.save(f'{ROOT}{o["out"]}/{id}/mini.webp', quality=90, method=6); print(id, c.getbbox())
