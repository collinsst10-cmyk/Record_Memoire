"""건물 · 소품 · 주민 그림 굽기: python bake.py 나올폴더 이름…  (이름 없으면 전부)"""
import sys, os, math, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bpy, kit, models
PPU = 112
ONE = {   # 이름: (모형, 너비, 높이(칸), 위로 옮김)
    'townhall': ('townhall()', 7.6, 8.8, 2.05), 'cafe': ('cafe()', 6.6, 6.4, 1.5), 'yarnshop': ('yarnshop()', 6.2, 6.8, 1.9), 'windmill': ('windmill(0,"body")', 5.4, 5.8, 1.4),
    'house1': ('house1()', 4, 3.8, .7), 'house2': ('house2()', 5.4, 5.2, 1.1), 'house3': ('house3()', 6.4, 6.8, 1.8), 'fountain': ('fountain()', 4.4, 3.6, .5), 'market': ('market()', 5, 4, .6), 'wheat': ('wheat()', 3.6, 2.8, .2),
    'pen': ('pen()', 6, 4.6, .3), 'pond': ('pond()', 4.4, 3.4, .2),
    'tree1': ('tree(0,1)', 4, 3.4, .8), 'tree2': ('tree(0,2,"leafD")', 4, 3.4, .8), 'blossom': ('tree(1,5,"blossom")', 4, 3.6, .9), 'pine': ('pine(1)', 4, 3.4, .8), 'bush': ('bush(2,"flR")', 2, 1.6, .2), 'bench': ('bench()', 2.2, 1.6, .2), 'lamp': ('lamp()', 2.8, 2.4, .6), 'boat': ('boat()', 5, 5.2, 1.3),
    **{'i_' + k: (f'icon("{k}")', 1.5, 1.5, 0) for k in ('coin', 'wood', 'star', 'hammer', 'map')},
    'cob1': ('cobble(1)', 1.7, 1.2, 0), 'cob2': ('cobble(2)', 1.7, 1.2, 0), 'cob3': ('cobble(3)', 1.7, 1.2, 0),
}
SHEET = {   # 여러 장을 한 번에: (모형 식, 열, 행, 칸 너비, 칸 높이, 위로)
    'sail': (lambda c, r: models.windmill((r * 6 + c) * 5, 'sail'), 6, 3, 5.2, 4.1, 1.87),
    **{w: ((lambda w: lambda c, r: models.person(w, c / 8))(w), 8, 4, 2.0, 1.7, .5) for w in ('junho', 'joan', 'rabbit')},
}


def one(n, out):
    e, w, h, up = ONE[n]; kit.scene(40); eval('models.' + e).build()
    if n == 'boat': 
        for o in bpy.context.scene.objects:
            if o.type == 'MESH': o.rotation_euler = (0, 0, math.radians(-8))
    elif not n.startswith(('cob', 'i_')): kit.catcher()
    kit.shoot(f'{out}/{n}.png', PPU, round(w * PPU), round(h * PPU), (0, up))


def sheet(n, out):
    f, C, R, w, h, up = SHEET[n]; kit.scene(24)
    if n != 'sail': kit.catcher(60)
    for r in range(R):
        for c in range(C):
            X, Y = (c - (C - 1) / 2) * w, ((R - 1) / 2 - r) * h / kit.SY
            for o in f(c, r).build(): o.location = ((X - Y) * .7071, (X + Y) * .7071, 0); o.rotation_euler = (0, 0, math.radians(90 * r if n != 'sail' else 0))
    kit.shoot(f'{out}/{n}.png', PPU, round(C * w * PPU), round(R * h * PPU), (0, up))


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or [*ONE, *SHEET]:
        t = time.time(); (one if n in ONE else sheet)(n, out); print('구움', n, round(time.time() - t), '초', flush=True)
