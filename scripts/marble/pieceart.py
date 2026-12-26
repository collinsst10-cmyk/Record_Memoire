"""CREW MARBLE 건물 말 — 보드게임 말처럼 주인 색 한 가지로 된 집 · 빌딩 · 호텔(buildings/piece-{1|2|3}-{자리}.webp).
판과 같은 각도(45 · 35도), 바닥 한 변 = 1, 그림 한 변 = SPAN. 바닥 가운데는 그림의 (50%, ANCHOR). 실행: python scripts/marble/pieceart.py [나갈 폴더]   (pip install bpy pillow)"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Matrix, Vector
import kit
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/buildings')
SIZE, SPAN, ANCHOR = 384, 2.4, .74
SEATS = ['#1f6fe0', '#e2352b', '#12a05c', '#f59c0a']
s = kit.scene(40) or bpy.context.scene


def mt(name, col, rough, metal=0, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = kit.lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .1
    return m


BODY, ROOF, CREAM, GOLD = mt('body', '#ffffff', .34, 0, .7), mt('roof', '#ffffff', .3, 0, .8), mt('cream', '#fff3d6', .4, 0, .3), mt('gold', '#e0b45c', .22, 1)


def gable(m, w, d, h, z, mat):
    """박공지붕: 앞뒤가 세모"""
    bm = bmesh.new(); v = [bm.verts.new(p) for p in ((-w / 2, -d / 2, z), (w / 2, -d / 2, z), (0, -d / 2, z + h), (-w / 2, d / 2, z), (w / 2, d / 2, z), (0, d / 2, z + h))]
    for f in ((0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (0, 2, 5, 3)): bm.faces.new([v[i] for i in f])
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.035, segments=4, profile=.6, affect='EDGES'); m.add(bm, mat)


def wins(m, w, z, cols, size):
    """보이는 두 벽(-y · +x)의 창"""
    for c in cols:
        m.box((size[0], .05, size[1]), (c, -w / 2, z), CREAM, bev=.015); m.box((.05, size[0], size[1]), (w / 2, c, z), CREAM, bev=.015)


def house(m):
    m.box((.78, .78, .5), (0, 0, 0), BODY, bev=.05, seg=4, base=True); gable(m, 1.02, 1.0, .5, .46, ROOF)
    m.box((.15, .15, .34), (-.24, .2, .66), BODY, bev=.03, base=True)
    m.box((.2, .05, .32), (0, -.39, .16), CREAM, bev=.02); m.box((.05, .2, .2), (.39, -.17, .28), CREAM, bev=.02); m.box((.05, .2, .2), (.39, .17, .28), CREAM, bev=.02)


def block(m):
    m.box((.9, .9, .1), (0, 0, 0), ROOF, bev=.03, seg=3, base=True); m.box((.76, .76, 1.02), (0, 0, .06), BODY, bev=.05, seg=4, base=True)
    m.box((.88, .88, .13), (0, 0, 1.04), ROOF, bev=.045, seg=4, base=True); m.box((.5, .5, .1), (0, 0, 1.15), BODY, bev=.035, seg=3, base=True)
    for z in (.46, .68, .9): wins(m, .76, z, (-.22, 0, .22), (.13, .14))
    m.box((.2, .05, .2), (0, -.38, .2), CREAM, bev=.02)


def hotel(m):
    m.box((1.0, 1.0, .1), (0, 0, 0), ROOF, bev=.03, seg=3, base=True); m.box((.92, .92, .5), (0, 0, .06), BODY, bev=.05, seg=4, base=True); m.box((1.0, 1.0, .1), (0, 0, .54), ROOF, bev=.04, seg=4, base=True)
    m.box((.6, .6, .72), (0, 0, .6), BODY, bev=.05, seg=4, base=True); m.box((.7, .7, .1), (0, 0, 1.28), ROOF, bev=.04, seg=4, base=True)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=.46, radius2=.05, depth=.4, matrix=Matrix.Translation((0, 0, 1.56)) @ Matrix.Rotation(math.pi / 4, 4, 'Z')); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.03, segments=3, affect='EDGES'); m.add(bm, ROOF)
    m.ball(.085, (0, 0, 1.8), GOLD)
    wins(m, .92, .34, (-.32, .32), (.15, .22)); wins(m, .6, .84, (-.15, .15), (.12, .16)); wins(m, .6, 1.1, (-.15, .15), (.12, .16)); m.box((.26, .05, .34), (0, -.46, .24), CREAM, bev=.02); m.box((.05, .15, .22), (.46, 0, .34), CREAM, bev=.02)


e = math.radians(kit.ELEV); r2 = math.sqrt(.5)
D = Vector((math.cos(e) * r2, -math.cos(e) * r2, math.sin(e))); R = Vector((r2, r2, 0)); U = D.cross(R)


def area(at, size, power, col='#ffffff'):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = kit.lin(col)[:3]; o = bpy.data.objects.new('a', l); o.location = at
    o.rotation_euler = (Vector((0, 0, .5)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)


w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = kit.lin('#cfe2f4'); w.node_tree.nodes['Background'].inputs[1].default_value = .55
area((-1.5, -6, 6), 3, 560, '#fff3dc'); area((6, 0, 3), 3, 70, '#dcecff'); area((1, 5, 6), 2, 110)   # 빛은 왼쪽 위(다른 그림과 같음)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = SPAN; cam = bpy.data.objects.new('c', c); s.collection.objects.link(cam); s.camera = cam
cam.matrix_world = Matrix.Translation(U * (ANCHOR - .5) * SPAN + D * 12) @ Matrix((R, U, D)).transposed().to_4x4()
s.render.resolution_x = s.render.resolution_y = SIZE
for n, make in enumerate((house, block, hotel), 1):
    before = set(bpy.data.objects); m = kit.Model(); make(m); m.build('p'); mine = [o for o in bpy.data.objects if o not in before]
    for i, col in enumerate(SEATS):
        a = kit.lin(col); BODY.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = a
        ROOF.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = [*(v * .74 for v in a[:3]), 1]
        s.render.filepath = '/tmp/piece.png'; bpy.ops.render.render(write_still=True); Image.open('/tmp/piece.png').save(os.path.join(OUT, f'piece-{n}-{i}.webp'), quality=90, alpha_quality=100, method=6)
    for o in mine: bpy.data.objects.remove(o)
