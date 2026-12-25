"""임시 그림 굽기: python bake.py 나올폴더 [이름…] — 그림 규격(640, 바닥 중심 50% · 82%)은 assets/marble/README.md"""
import sys, os, time, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, kit, models as Q
PX, SPAN = 640, 2.0     # 그림 한 변 = 게임판 2칸
MINI = {**{'cities/' + k: k.replace('-', '_') for k in 'shanghai taipei osaka kyoto singapore tokyo istanbul athens dubai sydney prague vienna berlin rome barcelona amsterdam paris london lucerne santorini new-york'.split()},
        'attractions/uyuni': 'uyuni', 'attractions/grand-canyon': 'grand_canyon', 'attractions/jungfrau': 'jungfrau', 'attractions/lofoten': 'lofoten', 'attractions/ryokan': 'ryokan', 'attractions/universal-studios': 'globe_park', 'attractions/disneyland': 'castle',
        'corners/start': 'start', 'corners/resort': 'resort', 'corners/olympics': 'olympics', 'corners/airport': 'airport', 'specials/tax': 'tax', 'specials/casino': 'casino', 'specials/chance': 'chance'}
ONE = {f'{k}/mini': (lambda f=f: getattr(Q, f)()) for k, f in MINI.items()}
for i, c in enumerate(Q.OWN):
    for st in ('asia', 'europe', 'medi', 'modern'):
        for lv, n in enumerate(('airbnb', 'boutique-hotel', 'grand-hotel'), 1): ONE[f'buildings/{st}-{n}-{i}'] = lambda st=st, lv=lv, c=c: getattr(Q, st)(lv, c)
    for v in ('front', 'back'): ONE[f'characters/{i}-{v}'] = lambda i=i, v=v: Q.traveler(i, v == 'back')
UP = {1: (0, 0, 0), 2: (-90, 0, 0), 3: (0, -90, 0), 4: (0, 90, 0), 5: (90, 0, 0), 6: (180, 0, 0)}
def plane(): m = Q.Model(); Q.plane(m, (0, 0, .5), (0, 0, 0), 2.2); return m
ONE['effects/plane'] = plane
def plane_back(): m = Q.Model(); Q.plane(m, (0, 0, .5), (0, 0, 90), 2.2); return m
ONE['effects/plane-back'] = plane_back   # 오른쪽 위로 나는 뒷모습


def die(out):
    """주사위 그림 한 장(6 x 5, 한 칸 192): 첫 줄 1~6 눈, 아래 네 줄 구르는 모습 24장"""
    kit.scene(40); w = 1.3
    from mathutils import Euler
    for k in range(30):
        r, c = divmod(k, 6); X, Y = (c - 2.5) * w, (2 - r) * w / kit.SY
        for o in (Q.die3(UP[k + 1]) if r == 0 else Q.die3()).build():
            if r: t = (k - 6) / 24 * 2 * math.pi; o.rotation_euler = Euler((t, t * 2, .4 + t), 'XYZ')
            o.location = ((X - Y) * .7071, (X + Y) * .7071, 0)
    kit.shoot(f'{out}/effects-dice.png', 192 / w, 1152, 960)


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or [*ONE, 'effects/dice', 'globe', 'board']:
        t = time.time()
        if n == 'effects/dice': die(out); continue
        if n == 'globe':   # 지구본 돌기 24장(6 x 4, 한 장 256)
            from PIL import Image
            W = Image.new('RGBA', (256 * 6, 256 * 4))
            for k in range(24):
                kit.scene(16); Q.globe_park(k * 15).build(); kit.shoot('/tmp/globe1.png', 128, 256, 256, (0, .64)); W.paste(Image.open('/tmp/globe1.png'), (k % 6 * 256, k // 6 * 256))
            W.save(f'{out}/attractions-universal-studios-spin.png'); continue
        if n == 'board': kit.scene(24); Q.board().build(); kit.shoot(f'{out}/board.png', 150, 2880, 1760, (0, -.12)); continue
        big = int(os.environ.get('PX', PX)); kit.scene(int(os.environ.get('SPP', 40))); ONE[n]().build(); ppu = big / SPAN
        kit.shoot(f"{out}/{n.replace('/', '-')}.png", ppu, big, big, (0, .32 * SPAN)); print(n, round(time.time() - t), flush=True)
