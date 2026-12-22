"""조안이네 농장 3D 모형 · 아이콘 만들기 (Blender 5 의 bpy — pip install bpy)
  python scripts/farm/build.py            모형 → assets/farm/models.bin
  python scripts/farm/build.py icons      아이콘 → assets/farm/icons/*.webp (Cycles 로 그림)
  python scripts/farm/build.py sheet 파일  모형 전부를 한 장으로 미리 보기
"""
import os, sys, math, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import kit, models, crops, cafe

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'assets', 'farm')
ICONS = [n for n in models.ALL if n.startswith(('item_', 'solo_'))] + ['stone', 'fence', 'flowers', 'bush', 'tree', 'bench', 'lamp', 'scarecrow', 'cherry', 'picnic', 'swing', 'tent', 'snowman', 'xmas', 'hen', 'sheep', 'cow', 'cat', 'junho', 'joan', 'mailbox', 'can', 'board', 'coop', 'kitchen', 'florist', 'knithut', 'rabbit', 'bear', 'squirrel', 'lamb', 'fox', 'puppy', 'beehive', 'teatable', 'campfire', 'breadcart', 'yarnbasket', 'balloon', 'fountain', 'gazebo', 'plot_sign', 'bistro', 'penguin', 'panda', 'pig', 'hedgehog', 'frog'] + [n for n in models.ALL if n in ('cf_plant', 'cf_shelf', 'cf_piano', 'cf_fire', 'cf_clock', 'cf_cake')]

DISH = [n for n in vars(cafe) if n.startswith('item_')]
SOFT = {'sprout': .4, 'grass': .4, 'daisy': .5, 'house': .6, 'coop': .7, 'windmill': .6, 'tree': .7, 'cherry': .6, 'bush': .7, 'flowers': .6, 'breadcart': .5, 'gazebo': .5, 'fountain': .5, 'campfire': .5, 'balloon': .5, 'teatable': .6, 'yarnbasket': .6, 'fence': .6, 'picnic': .6,
        'item_blanket': .6, 'item_pizza': .5, 'item_cornsoup': .5, 'item_carrotcake': .6}   # 그늘을 옅게


def make(names):
    r = []
    for n in names:
        m = kit.Model(n, ground=not n.startswith(('item_', 'solo_')) and n not in ('blades', 'bobber')); models.ALL[n](m)
        if n in SOFT or n[-2:] in ('_1', '_2') or n.startswith('solo_') or n in DISH: m.soft = SOFT.get(n, .4)
        r.append(m.bake())
    return r


def to_scene(m, at=(0, 0, 0)):
    me = bpy.data.meshes.new(m.name)
    me.from_pydata([tuple(v[0]) for v in m.V], [], [m.I[i:i + 3] for i in range(0, len(m.I), 3)])
    assert len(me.vertices) == len(m.V), m.name
    ca = me.color_attributes.new('c', 'BYTE_COLOR', 'POINT')
    ca.data.foreach_set('color_srgb', [x for v in m.V for x in (*[min(1, c) for c in v[2]], 1)])
    for p in me.polygons: p.use_smooth = True
    me.materials.append(MAT)
    o = bpy.data.objects.new(m.name, me); o.location = at; bpy.context.scene.collection.objects.link(o)
    return o


def studio(size, samples):
    global MAT
    sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    MAT = bpy.data.materials.new('clay'); MAT.use_nodes = True; nt = MAT.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; nt.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .62
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4
    sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = size; sc.view_settings.view_transform = 'Standard'
    w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.86, .92, 1, 1); bg.inputs[1].default_value = .75
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 2.6; l.angle = .35; l.color = (1, .93, .8); lo = bpy.data.objects.new('sun', l); sc.collection.objects.link(lo)
    lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = Vector((-.55, -1, -.75)).to_track_quat('-Z', 'Y')
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_mode = 'QUATERNION'
    return sc, cam


def look(cam, center, d, scale):
    d = Vector(d).normalized(); cam.location = Vector(center) + d * 30
    right = Vector((0, 1, 0)).cross(d).normalized(); up = d.cross(right)
    from mathutils import Matrix
    cam.rotation_quaternion = Matrix((right, up, d)).transposed().to_quaternion(); cam.data.ortho_scale = scale


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'models'
    os.makedirs(os.path.join(OUT, 'icons'), exist_ok=True)
    if cmd == 'models':
        ms = make([n for n in models.ALL if not n.startswith(('item_', 'solo_'))]); kit.pack(ms, os.path.join(OUT, 'models.bin'))
        print(' '.join(f'{m.name}:{len(m.I) // 3}' for m in ms))
    elif cmd == 'icons':
        only = sys.argv[2:] or ICONS
        sc, cam = studio((224, 224), 48)
        for m in make(only):
            o = to_scene(m); P = [v[0] for v in m.V]; item = m.name.startswith(('item_', 'solo_'))
            d = Vector((.35, .45, 1) if item else (.55, .5, 1)).normalized(); r = Vector((0, 1, 0)).cross(d).normalized(); u = d.cross(r)
            xs = [p.dot(r) for p in P]; ys = [p.dot(u) for p in P]; cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
            look(cam, r * cx + u * cy, d, max(max(xs) - min(xs), max(ys) - min(ys)) * 1.08)
            sc.render.filepath = f'/tmp/farm_{m.name}.png'; bpy.ops.render.render(write_still=True)
            subprocess.run(['python3', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],quality=88,method=6)', sc.render.filepath, os.path.join(OUT, 'icons', m.name.replace('item_', '').replace('solo_', '') + '.webp')], check=True)
            bpy.data.objects.remove(o)
    elif cmd == 'sheet':
        names = sys.argv[3:] or list(models.ALL); sc, cam = studio((1800, 1300), 24); n = math.ceil(math.sqrt(len(names) * 1.6)); gap = 1.7 if 'house' not in names else 2.4
        for i, m in enumerate(make(names)): to_scene(m, ((i % n) * gap, -(i // n) * gap * 1.15, 0))
        rows = math.ceil(len(names) / n); look(cam, ((n - 1) * gap / 2, -(rows - 1) * gap * .575 + .5, 0), (.35, .42, 1), n * gap * 1.02)
        sc.render.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True)


main()
