#   놓친 목검은 맞은 그림에서 떼어 냄(게임이 따로 날림): gambler 의 것을 모두가 같이 씀 → play/duel/sword.webp(칼끝이 위로 똑바로)
# 순간 승부의 상대: 동아리마다 한 장(왼쪽 목검을 쥔 준비 · 오른쪽 맞고 날아감, 캡컷 2027-01-02)을 오려 자리 색 옷을 입힘 → assets/marble/play/duel/{직업}-{ready|fall}-{자리}.webp
#   사용: python3 scripts/marble/duelart.py 원본폴더 fx-key.py [직업 …]. 준비 그림은 두 발 가운데가 그림의 가로 한가운데 · 발끝이 맨 아래, 둘의 배율은 같음(준비 키 = 420px)
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import seatart as S
def wear(c, a): # 겉옷: seatart 의 색 고르기 그대로, 칼에 가려 떨어진 소매 · 옷자락 조각(목 아래)도 함께
    h, s, v = [x / 255 for x in np.moveaxis(np.asarray(Image.fromarray(a[..., :3]).convert('HSV'), float), -1, 0)]; on = a[..., 3] > 40; lab, _ = nd.label(on); size = np.bincount(lab.ravel()); size[0] = 0; on = lab == size.argmax(); core, soft = S.WEAR['club/' + c]
    if c == "architect": soft = (*soft[:3], .40)  # 머리끝의 청록은 옷이 아님
    m = S.tidy(nd.binary_propagation(nd.binary_opening(S.pick(h, s, v, core) & on), mask=S.pick(h, s, v, soft) & on), 40); lab, n = nd.label(m); size = np.bincount(lab.ravel()); size[0] = 0; big = size >= size.max() * .035; ys = np.where(big[lab])[0]
    for i, b in enumerate(nd.find_objects(lab), 1):
        if not big[i] and size[i] > 40 and b[0].start > ys.min() + (ys.max() - ys.min()) * .2: big[i] = True
    return big[lab]
FLIP = ['fortuneteller', 'negotiator', 'strategist']  # 칼을 반대쪽에 든 그림: 여덟 모두 칼이 그림의 왼쪽(화면에서는 뒤집어 오른쪽)에 오게
src, key, *names = sys.argv[1:]; out = 'assets/marble/play/duel/'; tmp = tempfile.mkdtemp(); os.makedirs(out, exist_ok=True)
for c in names or [k[5:] for k in S.WEAR if k.startswith('club/')]:
    f = f'{src}/duel-{c}.png'
    if not os.path.exists(f): continue
    subprocess.run([sys.executable, key, f, f'{tmp}/a.webp', 'pink' if np.ptp(Image.open(f).convert('RGB').getpixel((9, 999))) and Image.open(f).convert('RGB').getpixel((9, 999))[0] > 150 else 'green', '2496'], check=True, stdout=subprocess.DEVNULL); im = Image.open(f'{tmp}/a.webp').convert('RGBA'); a = np.asarray(im).copy(); on = a[..., 3] > 40
    col = on.sum(0); W = a.shape[1]; mid = range(int(W * .36), int(W * .64)); cut = min(mid, key=lambda x: (col[max(0, x - 12):x + 12].sum(), abs(x - W / 2)))
    k = None
    for pose, part in (('ready', a[:, :cut]), ('fall', a[:, cut:])):
        m = part[..., 3] > 40; lab, n = nd.label(nd.binary_dilation(m, iterations=3)); size = np.bincount(lab.ravel()); size[0] = 0; part = part.copy(); part[~(size > size.max() * .01)[lab]] = 0; m = part[..., 3] > 40
        if pose == 'fall':
            lab, n = nd.label(nd.binary_dilation(m, iterations=2)); size = np.bincount(lab.ravel()); size[0] = 0; big = size.argmax()
            if c == 'gambler': size[big] = 0; sw = part.copy(); sw[lab != size.argmax()] = 0; t = Image.fromarray(sw); yy, xx = np.where(sw[..., 3] > 40); ang = np.degrees(np.arctan2(*np.linalg.eigh(np.cov(xx, yy))[1][:, 1])); t = t.rotate(-ang if abs(ang) <= 90 else 180 - ang, Image.BICUBIC, expand=True); t = t.crop(t.getbbox()); t = t.resize((round(t.width * 300 / t.height), 300), Image.LANCZOS); t.save(f'{out}sword.webp', quality=86, method=6)
            part[lab != big] = 0; m = part[..., 3] > 40
        ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; k = k or 420 / (y1 - y0)
        mx = (np.median(xs[ys > y1 - (y1 - y0) * .1]) if pose == 'ready' else (x0 + x1) / 2)
        if pose == 'ready': feet = xs[ys > y1 - (y1 - y0) * .1]; mx = (feet.min() + feet.max()) / 2
        r = int(max(mx - x0, x1 - mx)) + 4; cv = Image.new('RGBA', (2 * r, y1 - y0)); cv.paste(Image.fromarray(part[y0:y1, x0:x1]), (int(x0 - mx + r), 0)); cv = cv.resize((round(2 * r * k), round((y1 - y0) * k)), Image.LANCZOS)
        if c in FLIP: cv = cv.transpose(Image.FLIP_LEFT_RIGHT)
        b = np.asarray(cv); ms = [wear(c, b)]
        for s, seat in enumerate(S.SEATS): S.dye(b, ms, seat).save(f'{out}{c}-{pose}-{s}.webp', quality=84, method=6)
        print(c, pose, cv.size)
