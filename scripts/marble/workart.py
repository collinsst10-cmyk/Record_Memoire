"""용원 로봇 공사 · 방송 홍보 표시(모형) 굽기: assets/marble/board/work/*.webp
실물: 공사장 강판 가설울타리(세로 골 + 기둥), 경고등 단 안전 난간, 교실 코딩 로봇 교구(흰 몸 · 하늘색 바퀴 · 노란 집게). 그림 생성 아님.
  python scripts/marble/workart.py [이름 …]
그림 가운데 = 바닥 원점에서 화면 위로 UP[이름] 칸. PPU 점 = 한 칸. scene.js 의 WORK 와 맞출 것
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board/work'); TMP = os.environ.get('WORK_TMP', '/tmp/fen')
PPU = 300; L = .92


def beam(m, a, b, r, mt): m.tube([a, b], r, mt)


def fence(m):  # x 방향으로 선 강판 울타리, 앞 = -y
    st = mat('#b9c6d2', .42, .03, .003, edge=.5, dirt=.35, metal=.15); po = mat('#7d8c9b', .45, .03, edge=.4, dirt=.4); y1, bk = mat('#ffc81e', .5, .03, edge=.25, dirt=.2), mat('#20242b', .5, .03, edge=.3, dirt=.1)
    H = .47; n = 12; w = L / n
    m.box((L, .016, H - .03), (0, .012, .03), st, bev=.003, base=True)
    for i in range(n): m.box((w * .5, .03, H - .035), (-L / 2 + w * (i + .5), -.002, .03), st, bev=.008, base=True)
    for z in (.035, H): m.box((L + .01, .05, .032), (0, 0, z), po, bev=.006)
    for x in (-L / 2, 0, L / 2): m.box((.034, .056, H + .05), (x, 0, 0), po, bev=.006, base=True)
    k = 14; s = L / k; z0 = .315; h = .085  # 노랑 · 검정 빗금 띠
    m.box((L, .01, h), (0, -.022, z0), y1, bev=.002)
    for i in range(0, k, 2):
        x = -L / 2 + s * i
        m.prism([(x, 0), (x + s, 0), (x + s * 1.9 if x + s * 1.9 < L / 2 else L / 2, h), (x + s * .9, h)], .006, (0, -.026, z0 - h / 2), bk, rot=(90, 0, 0), bev=0)


def rail(m, c1, c2):  # 낮은 안전 난간: 위에 등이 올라감
    a, b, g = mat(c1, .45, .02, edge=.3, dirt=.2), mat(c2, .45, .02, edge=.3, dirt=.15), mat('#5d6875', .5, .03, edge=.4)
    k = 8; s = L / k
    for i in range(k): m.box((s + .001, .03, .075), (-L / 2 + s * (i + .5), 0, .125), a if i % 2 else b, bev=.004)
    for x in (-L * .42, L * .42): m.box((.03, .03, .13), (x, 0, 0), g, bev=.005, base=True); m.box((.045, .17, .022), (x, 0, 0), g, bev=.006, base=True)


def board(m):  # 방송부 홍보판: 파란 판 + 흰 확성기 부조
    fr, bl, wh, ye = mat('#f4f7fb', .45, .02, edge=.2, dirt=.25), mat('#2f74d0', .5, .03, edge=.2, dirt=.15), mat('#ffffff', .5, .01, edge=.1, dirt=.1), mat('#ffd23f', .5, .02, edge=.1, dirt=.1); H = .46
    for x in (-L * .4, L * .4): m.box((.03, .04, .1), (x, .01, 0), mat('#5d6875'), bev=.004, base=True)
    m.box((L, .04, H - .06), (0, .01, .06), fr, bev=.012, base=True); m.box((L - .06, .03, H - .12), (0, -.002, .09), bl, bev=.006, base=True)
    R = (90, 0, 0)
    for x in (-.29, .29):
        f = 1 if x < 0 else -1; P = [(-.1, -.035), (-.05, -.035), (.035, -.1), (.035, .1), (-.05, .035), (-.1, .035)]; P = [(p * f, q) for p, q in P]
        m.prism(P if f > 0 else P[::-1], .02, (x, -.016, .262), wh, rot=R, bev=.004)
        for r in (.085, .125): m.ring(r, .009, (x + .01 * f, -.024, .262), ye, rot=R, a0=-38 if f > 0 else 142, a1=38 if f > 0 else 218, seg=10)


def lamp(m, on, blue=False):
    bk = mat('#2a2f38', .5, .02, edge=.35, dirt=.2); m.cyl(.06, .035, (0, 0, 0), bk, bev=.008)
    g = mat('#ffb000', .25, 0, 0, edge=0, dirt=0, emit=.55, coat=.6) if on else mat('#39424f', .25, 0, 0, edge=.25, dirt=.2, coat=.8)
    m.lathe([(.054, .03), (.056, .07), (.05, .1), (.034, .122), (0, .13)], (0, 0, 0), g)


def horn(m):  # 세워 둔 확성기
    wh, bl, g = mat('#f6f8fb', .4, .02, edge=.2, dirt=.15, emit=.22), mat('#2f74d0', .4, .02, edge=.25, dirt=.2, coat=.3), mat('#4d5764', .5)
    for a in (90, 210, 330): beam(m, (0, 0, .3), (.13 * math.cos(math.radians(a)), .13 * math.sin(math.radians(a)), .01), .011, g)
    m.push((0, 0, .37), (0, 74, -22)); m.lathe([(0, -.1), (.045, -.1), (.05, -.02), (.05, 0), (.07, .06), (.135, .15), (.145, .155), (.125, .15), (.06, .06), (0, .03)], (0, 0, 0), wh); m.lathe([(0, -.14), (.055, -.14), (.06, -.13), (.06, -.05), (.052, -.045)], (0, 0, 0), bl); m.ring(.14, .012, (0, 0, .153), bl); m.pop()


def robot(m, up):  # 앞 = 화면 정면. 몸을 -45도 돌려 카메라를 봄
    wh, ye, sk, pu, g, bk = mat('#f7f8fa', .38, .01, edge=.2, dirt=.3, coat=.3), mat('#ffc61a', .4, .02, edge=.25, dirt=.25, coat=.3), mat('#35b9e6', .4, .02, edge=.25, dirt=.25), mat('#a3278f', .42, .02, edge=.25, dirt=.2), mat('#9aa5b1', .45, .02, edge=.3), mat('#23272f', .5, .01, edge=.3, dirt=.1)
    eye = mat('#58e6ff', .3, 0, 0, edge=0, dirt=0, emit=.7); rd = mat('#e2412f', .4, .02, edge=.25, dirt=.2, coat=.3)
    m.push((0, 0, 0), (0, 0, 45))  # 로컬 앞 = -y → 화면 정면(+x, -y)
    for s in (-1, 1):
        x = s * .165; m.cyl(.125, .07, (x - .035, .01, .125), sk, rot=(0, 90, 0), bev=.022, seg=32); m.cyl(.07, .078, (x - .039, .01, .125), bk, rot=(0, 90, 0), bev=.005); m.cyl(.03, .09, (x - .045, .01, .125), g, rot=(0, 90, 0), bev=.005)
    m.box((.24, .15, .07), (0, .01, .15), pu, bev=.012); m.cyl(.045, .05, (-.025, .1, .05), g, rot=(0, 90, 0))
    m.box((.25, .15, .22), (0, 0, .19), wh, bev=.022, base=True); m.box((.256, .156, .035), (0, 0, .385), ye, bev=.01)
    for i in range(3):
        for j in range(3): m.box((.034, .01, .034), ((i - 1) * .05, -.077, .29 + (j - 1) * .05), ye if (i, j) != (1, 1) else sk, bev=.004)
    m.cyl(.03, .06, (0, 0, .4), g, bev=.005)
    m.box((.3, .16, .15), (0, -.01, .445), wh, bev=.03, base=True); m.box((.25, .012, .1), (0, -.09, .52), bk, bev=.02)
    for s in (-1, 1): m.cyl(.034, .012, (s * .06, -.094, .52), eye, rot=(90, 0, 0), bev=.003); m.cyl(.03, .02, (s * .15 - .01, -.01, .52), sk, rot=(0, 90, 0), bev=.005)
    m.push((0, .012, .028), (-8, 0, 0)); m.lathe([(.19, .59), (.19, .605), (.15, .61), (.143, .66), (.11, .71), (.055, .738), (0, .744)], (0, -.01, 0), ye); m.box((.035, .25, .03), (0, -.01, .735), ye, bev=.014); m.pop()  # 안전모
    # 왼팔(내림) · 오른팔(벽돌을 들었다 놓음)
    m.push((-.15, 0, .36), (0, 12, 0)); m.ball(.035, (0, 0, 0), g); m.box((.045, .05, .15), (0, 0, -.08), sk, bev=.012); m.box((.05, .05, .05), (0, 0, -.17), ye, bev=.014); m.pop()
    m.push((.15, 0, .36), (0, -(128 if up else 78), 0)); m.ball(.037, (0, 0, 0), g); m.box((.045, .05, .15), (0, 0, -.08), sk, bev=.012); m.pop()
    a = math.radians(128 if up else 78); ex, ez = .15 + math.sin(a) * .17, .36 - math.cos(a) * .17
    m.push((ex, 0, ez)); m.ball(.03, (0, 0, 0), g); m.box((.05, .05, .07), (.01, 0, .03), ye, bev=.012); m.box((.14, .1, .07), (.02, 0, .1), rd, bev=.01)
    for i in (-1, 1): m.cyl(.022, .018, (.02 + i * .034, 0, .134), rd, bev=.004, seg=16)
    m.pop(); m.pop()


TURN = {'x': 0, 'y': 90}  # y = +x 를 보는 벽
ALL = {}
for d, r in TURN.items():
    ALL['fence-' + d] = (fence, r, 1.0, .9, .2); ALL['board-' + d] = (board, r, 1.0, .9, .2)
    ALL['rail-' + d] = (lambda m: rail(m, '#ffc81e', '#20242b'), r, 1.0, .7, .05); ALL['post-' + d] = (lambda m: rail(m, '#f4f7fb', '#2f74d0'), r, 1.0, .7, .05)
ALL['lamp-on'] = (lambda m: lamp(m, True), 0, .24, .24, .05); ALL['lamp-off'] = (lambda m: lamp(m, False), 0, .24, .24, .05)
ALL['robot-0'] = (lambda m: robot(m, False), 0, 1.0, 1.0, .3); ALL['robot-1'] = (lambda m: robot(m, True), 0, 1.0, 1.0, .3); ALL['horn'] = (horn, 0, .7, .7, .2)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k in (sys.argv[1:] or ALL):
        f, r, w, h, up = ALL[k]; scene(40); m = Model(); m.push((0, 0, 0), (0, 0, r)); f(m); m.pop(); m.build()
        q = 900 if k.startswith('lamp') else PPU; p = f'{TMP}/{k}.png'; shoot(p, q, round(w * q), round(h * q), (0, up)); Image.open(p).save(f'{OUT}/{k}.webp', quality=90, method=6)
