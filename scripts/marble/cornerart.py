"""용원 맵 모서리 넷: 사용자가 만든 그림을 자리에 맞춰 줄이고 · 뒤집고, 세계 여행 모서리와 같은 간판(남색 판 · 금테 · 크림 글자)을 세움
사용자 2027-01-01 「도미노 피자 가리는데」 「버스가 왼쪽에」 「동부도서관도 회전하자. 하나로 마트랑 겹친다」 「이름 넣어야지. 세계모험맵 처럼」
쓰는 법: python3 scripts/marble/cornerart.py 원본폴더   (yw-school.webp 640 정사각 · yw-library · yw-bus · yw-gym.png 2048) → corners/{아이디}/mini.webp · specials/yw-bus/mini.webp
간판 글자는 Chromium 으로 찍음. 글꼴은 세계 여행 간판과 같은 계열(npm @fontsource/noto-sans-kr 을 풀어 둔 폴더를 둘째 값으로)
"""
import sys, os, re, base64, json, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageOps, ImageEnhance
from scipy import ndimage
SRC, FONT = sys.argv[1:3]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/'); N = 640
# 아이디: 나갈 곳 · 뒤집기 · 크기 · 옮기기(px) · 간판 [글자, 가운데 x, 아래 y, 다리 길이] · 뒤집은 뒤 바로 읽히게 되돌릴 글자 자리(원본의 네 꼭짓점: 왼위 · 오위 · 오아래 · 왼아래)
SET = {
    'yw-school': dict(out='corners', fit=1, front=1, sign=['START', 540, 513, 10]),
    # 아래 셋은 2027-01-01 새 그림(사용자 「게임판이랑 안어울리는데 … 새로 만들어올래?」): 받침까지 그려진 2048 원본 png 를 세계 여행 모서리와 같은 받침 자리에 맞춤
    'yw-library': dict(out='corners', fit=1, sign=['동부도서관', 134, 300, 0]),
    'yw-bus': dict(out='specials', fit=1, sign=['버스 정류장', 500, 318, 0]),
    'yw-gym': dict(out='corners', fit=1, sign=['헬스 404', 520, 306, 0]),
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
def fit(f):  # 받침 가로 92~550 · 맨 아래 578 에 맞춤. 옅은 안개는 지우고 색을 세계 여행 쪽 밝기로 조금 올림
    a = Image.open(f).convert('RGBA'); p = np.asarray(a).copy(); al = p[..., 3]; al[al < 40] = 0; lab, n = ndimage.label(al > 0); big = np.bincount(lab.ravel()); big[0] = 0; al[lab != big.argmax()] = 0
    m = al > 128; xs = np.where(m.sum(0) > 12)[0]; bot = np.where(m.sum(1) > 12)[0].max(); k = 458 * S / (xs[-1] - xs[0]); a = Image.fromarray(p)
    rgb = ImageEnhance.Color(ImageEnhance.Brightness(a.convert('RGB')).enhance(1.06)).enhance(1.1); rgb.putalpha(a.getchannel('A')); a = rgb.convert('RGBa').resize((round(a.width * k), round(a.height * k)), Image.LANCZOS).convert('RGBA')
    c = Image.new('RGBA', (N * S, N * S)); c.paste(a, (round(92 * S - xs[0] * k), round(578 * S - bot * k))); return c
BIG = 1.6  # 간판 크기: 글자 높이를 세계 여행 모서리(올림픽)와 같게. 사용자 2027-01-01 「모서리 있는 애들은 글자가 좀더 커야지」
S = 4; S4 = signs()
for id, o in SET.items():
    if o.get('fit'): c = fit(f'{SRC}/{id}.png')
    else: c = None
    a = c or Image.open(f'{SRC}/{id}.webp').convert('RGBA').resize((N * S, N * S), Image.LANCZOS)
    if 'wall' in o:  # 벽을 붉은 띠 높이로 낮춤
        W = [(x * S, y * S) for x, y in o['wall']]; m = Image.new('L', a.size, 255); ImageDraw.Draw(m).polygon([(0, 0), (0, W[0][1]), *W, (N * S, W[-1][1]), (N * S, 0)], fill=0)
        al = a.getchannel('A'); e = Image.new('RGBA', a.size); ImageDraw.Draw(e).line(W, fill=(92, 96, 102, 255), width=6 * S); e.putalpha(ImageChops.multiply(e.getchannel('A'), al)); a.alpha_composite(e); a.putalpha(ImageChops.multiply(al, m))
    if o.get('flip'):
        b = ImageOps.mirror(a)
        for q in o.get('fix', []):
            q = [(x * S, y * S) for x, y in q]; f = [(N * S - x, y) for x, y in (q[1], q[0], q[3], q[2])]  # 뒤집힌 그림에서 읽는 순서대로의 네 꼭짓점
            p = a.transform(a.size, Image.PERSPECTIVE, homo(q, f), Image.BICUBIC); m = Image.new('L', a.size); ImageDraw.Draw(m).polygon(f, fill=255); b.paste(p, (0, 0), m)
        a = b
    if c is None:
        k = o['k']; w = round(N * S * k); c = Image.new('RGBA', a.size); cx, cy = 320 * S, 460 * S  # 칸 한가운데(가로 320, 세로 460)를 두고 줄임
        c.alpha_composite(a.resize((w, w), Image.LANCZOS), (max(0, round(cx - cx * k + o['by'][0] * S)), round(cy - cy * k + o['by'][1] * S)), (max(0, -round(cx - cx * k + o['by'][0] * S)), 0))
    t, x, y, leg = o['sign']; s = S4[id]; s = s.resize((round(s.width * BIG), round(s.height * BIG)), Image.LANCZOS) if o.get('fit') else s; W, H = s.size; d = ImageDraw.Draw(c)
    back = o.get('fit') and not o.get('front')
    if back: art = c; c = Image.new('RGBA', art.size); d = ImageDraw.Draw(c)  # 기둥은 그림 뒤에서 받침 뒤쪽 모서리에 꽂힘
    for dx in (-.28, .28): X = (x + dx * W / S) * S; leg = 322 + abs(X / S - 321) * .56 - y if back else leg; d.rectangle([X - 2.4 * S, (y - 4) * S, X + 2.4 * S, (y + leg) * S], fill=(122, 86, 36, 255)); d.rectangle([X - 2.4 * S, (y - 4) * S, X - .4 * S, (y + leg) * S], fill=(214, 172, 96, 255))
    if back: c.alpha_composite(art)
    c.alpha_composite(s, (round(x * S - W / 2), round(y * S - H))); c = c.resize((N, N), Image.LANCZOS); c.save(f'{ROOT}{o["out"]}/{id}/mini.webp', quality=90, method=6); print(id, c.getbbox())
