"""원화 지폐 뭉치(사용자 2026-12-26 「금화말고 원화니깐. 원화 뭉치가 쌓이면 좋겠는데」). 사용: python cash.py [무늬 그림을 남길 폴더]   (pip install bpy fonttools brotli pillow)
실제 지폐의 도안 · 인물 · 일련번호는 쓰지 않고 우리 무늬에 「만원」 · ₩ 만 넣음.
effects/cash.webp = 160px 칸 16개 한 줄, n번째 칸은 위로 22.5 x n도 돌린 모습(날아가는 돈)
effects/cash-stack.webp = 200px 칸 2개 한 줄, 게임판에 누운 뭉치(0 = 오른쪽 위로, 1 = 왼쪽 위로 놓임). 가운데 = 바닥 중심"""
import bpy, math, os, random, sys, tempfile
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../assets/marble/effects'); TMP = tempfile.mkdtemp()
f = TTFont(os.path.join(HERE, '../../assets/marble/fonts/do-hyeon.woff2')); f.flavor = None; f.save(TMP + '/f.ttf'); font = lambda s: ImageFont.truetype(TMP + '/f.ttf', s)
L, W, H = 1.62, .78, .34   # 뭉치 크기(길이 · 너비 · 두께)

def won(d, x, y, s, col, w):   # ₩ 를 선으로 그림(글꼴에 없음)
    d.line([(x - s, y - s * .8), (x - s * .5, y + s * .8), (x, y - s * .55), (x + s * .5, y + s * .8), (x + s, y - s * .8)], fill=col, width=w, joint='curve')
    for k in (-.22, .16): d.line([(x - s * 1.18, y + s * k), (x + s * 1.18, y + s * k)], fill=col, width=round(w * .8))

def note():
    w, h = 1300, 626; im = Image.new('RGB', (w, h), '#b4e2b4'); d = ImageDraw.Draw(im)
    for i in range(46):   # 물결 무늬
        d.line([(x, h * i / 45 + math.sin(x / 74 + i * .42) * 17) for x in range(0, w + 8, 8)], fill='#79c48b' if i % 2 else '#95d3a0', width=4)
    d.rectangle((0, 0, w - 1, h - 1), outline='#f4fbf0', width=30); d.rounded_rectangle((34, 34, w - 35, h - 35), 26, outline='#12683f', width=17); d.rounded_rectangle((62, 62, w - 63, h - 63), 18, outline='#2c9a63', width=6)
    for x in (258, w - 258):
        for r, c in ((166, '#12683f'), (150, '#eaf8e6'), (138, '#1b8752')): d.ellipse((x - r, h / 2 - r, x + r, h / 2 + r), fill=c)
        d.text((x, h / 2), '만원', font=font(136), fill='#fffbe6', anchor='mm')
    return im.resize((w, h))
def side(n=60):   # 옆면: 종이가 겹친 줄
    random.seed(4); im = Image.new('RGB', (600, n * 5)); d = ImageDraw.Draw(im)
    for i in range(n): d.rectangle((0, i * 5, 600, i * 5 + 5), fill=random.choice(['#e4f0d8', '#b9d9b8', '#86b893', '#d2e6ca']))
    return im
def band():
    im = Image.new('RGB', (300, 700), '#fff8e6'); d = ImageDraw.Draw(im)
    for x in (12, 270): d.rectangle((x, 0, x + 18, 700), fill='#c9962e')
    won(d, 150, 350, 88, '#17335f', 27); return im
tex = {'note': note(), 'side': side(), 'band': band()}
for k, v in tex.items(): v.save(f'{TMP}/{k}.png')
if len(sys.argv) > 1: tex['note'].save(sys.argv[1] + '/cash-note.png')

bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 48; S.cycles.use_denoising = False; S.render.film_transparent = True; S.view_settings.view_transform = 'Standard'
def mat(name, img=None, col=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .62
    if img: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TMP}/{img}.png'); m.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = col
    return m
M = {'note': mat('note', 'note'), 'side': mat('side', 'side'), 'band': mat('band', 'band'), 'plain': mat('plain', col=(1, .93, .78, 1))}
root = bpy.data.objects.new('root', None); S.collection.objects.link(root)
def box(l, w, h, z, top, sides, dx=0, dy=0):
    x, y, a, b = l / 2, w / 2, z, z + h; V = [(-x, -y, a), (x, -y, a), (x, y, a), (-x, y, a), (-x, -y, b), (x, -y, b), (x, y, b), (-x, y, b)]
    F = [(4, 5, 6, 7), (1, 0, 3, 2), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]; me = bpy.data.meshes.new('b'); me.from_pydata([(p + dx, q + dy, r) for p, q, r in V], [], F); uv = me.uv_layers.new()
    for f in me.polygons:
        for k, i in enumerate(f.loop_indices): uv.data[i].uv = [(0, 0), (1, 0), (1, 1), (0, 1)][k]
        f.material_index = 0 if f.index < 2 else 1
    o = bpy.data.objects.new('b', me); me.materials.append(M[top]); me.materials.append(M[sides]); S.collection.objects.link(o); o.parent = root; return o
random.seed(9); N = 7
for i in range(N): box(L - .012 * (i % 2), W, H / N, -H / 2 + i * H / N, 'note', 'side', random.uniform(-.014, .014), random.uniform(-.012, .012))   # 종이가 살짝 어긋난 묶음
box(.36, W + .035, H + .035, -(H + .035) / 2, 'band', 'plain')
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.type = 'ORTHO'
def sun(e, rot, a): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = a; o = bpy.data.objects.new('s', l); o.rotation_euler = rot; S.collection.objects.link(o)
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.86, .92, 1, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .62
sun(1.9, (math.radians(38), math.radians(-34), 0), .25)   # 빛은 왼쪽 위
def shot(px, scale):
    S.render.resolution_x = S.render.resolution_y = px * 2; cam.data.ortho_scale = scale; S.render.filepath = TMP + '/o.png'; bpy.ops.render.render(write_still=True); return Image.open(TMP + '/o.png').convert('RGBa').resize((px, px), Image.LANCZOS).convert('RGBA')
def view(el): a = math.radians(el); cam.location = (0, -10 * math.cos(a), 10 * math.sin(a)); cam.rotation_euler = (math.pi / 2 - a, 0, 0)
view(35); o = Image.new('RGBA', (400, 200))
for k, r in enumerate((45, -45)): root.rotation_euler = (0, 0, math.radians(r)); o.paste(shot(200, 1.9), (k * 200, 0))
o.save(OUT + '/cash-stack.webp', quality=92, method=6)
view(90); o = Image.new('RGBA', (2560, 160))
for n in range(16): root.rotation_mode = 'XYZ'; root.rotation_euler = (math.radians(-22.5 * n), math.radians(14), 0); o.paste(shot(160, 1.75), (n * 160, 0))
o.save(OUT + '/cash.webp', quality=88, method=6)
