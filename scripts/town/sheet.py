import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kit, models, bpy
out, ppu, spp, gx, cols = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5])
kit.scene(spp); kit.catcher(80)
for i, e in enumerate(sys.argv[6:]):
    c, r = i % cols, i // cols; a = (c - (cols - 1) / 2) * gx; b = -r * gx * 1.25; m = models.Model(); 
    # 화면 오른쪽 = (1,1)/√2, 화면 위 = (-1,1)/√2/SY
    x, y = (a - b) * .7071, (a + b) * .7071
    o = eval('models.' + e).build()
    for ob in o: ob.location = (x, y, 0)
rows = (len(sys.argv) - 6 + cols - 1) // cols
kit.shoot(out, ppu, int(cols * gx * ppu), int((rows * gx * 1.25 * kit.SY + 1.6) * ppu), (0, -(rows - 1) * gx * 1.25 * kit.SY / 2 + .8))
