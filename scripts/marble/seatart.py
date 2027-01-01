# 캐릭터 옷을 자리 색으로 물들인 그림을 구움(사용자 2026-12-28 「캐릭터도 색이 확실히 구분되게해」)
#   python scripts/marble/seatart.py [캐릭터 …]  →  assets/marble/characters/{캐릭터}/seat/{그림}-{자리 0~3}.webp
# 새로 그리지 않고 원본 그림의 겉옷 색만 바꿈: 옷 색에 해당하는 점을 골라 명암은 그대로 두고 자리 색을 입힘. 얼굴 · 머리 · 소품은 원본 그대로.
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/characters')
SEATS = ['#3d7fd6', '#e2574c', '#35a56f', '#e79a1f']  # assets.js 의 SEATS 와 같게
CLOTH = {'#3d7fd6': (47, 118, 226), '#e2574c': (226, 52, 44), '#35a56f': (30, 160, 88), '#e79a1f': (248, 178, 24)}  # 옷은 조금 더 또렷하게(작게 보여도 넷이 갈리게)
# 겉옷 색: 확실한 옷(핵심)과 거기에 이어진 밝은 곳 · 그늘(느슨함). 색상 시작 · 끝, 최소 채도, 최소 밝기(0~1)
WEAR = {
    'investor': ((.88, 1, .45, .10), (.84, 1, .24, .05)),     # 자주 코트
    'traveler': ((.47, .57, .40, .12), (.42, .60, .16, .08)),  # 청록 점퍼
    'strategist': ((.66, .80, .25, .16), (.635, .85, .13, .10)),  # 보라 코트
    'architect': ((.02, .10, .50, .25), None),                 # 주황 재킷: 살색과 비슷해 아래 SKIN 안은 빼고 고름
    # 새 직업 넷(캡컷으로 만든 그림, 2026-12-28)
    'negotiator': ((.955, 1.02, .70, .14), (.93, 1.03, .62, .07)),    # 진홍 조끼(1 을 넘는 값 = 빨강 0 쪽으로 이어짐)
    'lawyer': ((.25, .47, .27, .13), (.22, .50, .16, .07)),    # 초록 코트
    'gambler': ((.080, .125, .66, .42), (.066, .135, .60, .24)),  # 겨자색 점퍼
    'fortuneteller': ((.54, .62, .45, .16), (.51, .645, .22, .08)),  # 파란 망토
    # 용원 맵의 동아리 여덟(사용자가 만든 그림, 2027-01-01). 경로는 characters/club/{직업 아이디}
    'club/architect': ((.47, .535, .36, .44), (.455, .55, .26, .27)),      # 청록 집업
    'club/investor': ((.030, .062, .58, .40), (.015, .070, .50, .22)),   # 적갈색 집업
    'club/traveler': ((.035, .085, .70, .55), (.015, .095, .62, .30)),   # 주황 점퍼
    'club/strategist': ((.55, .62, .38, .42), (.54, .64, .30, .26)),     # 하늘색 니트
    'club/negotiator': ((.965, 1.022, .60, .40), (.955, 1.028, .55, .22)),  # 빨간 맨투맨
    'club/lawyer': ((.58, .66, .42, .28), (.57, .68, .34, .15)),         # 파란 점퍼
    'club/gambler': ((.095, .135, .55, .60), (.070, .150, .42, .26)),    # 노란 후드
    'club/fortuneteller': ((.60, .68, .33, .34), (.58, .70, .26, .20)),  # 남색 집업
}
FILES = ('token', 'token-back', 'portrait', 'joy', 'sad')
# 건축가 그림에서 옷이 아닌 곳(얼굴 · 목 · 손 · 허리띠 아래)
SKIN = {
    'token': [[(180, 0), (470, 0), (470, 280), (380, 290), (352, 288), (347, 293), (346, 303), (330, 313), (300, 314), (288, 306), (284, 300), (260, 290), (180, 280)], [(190, 380), (220, 383), (232, 392), (250, 399), (255, 402), (252, 440), (190, 440)], [(377, 407), (388, 406), (410, 403), (428, 396), (450, 393), (450, 460), (377, 460)], [(0, 428), (640, 428), (640, 640), (0, 640)]],
    'token-back': [[(190, 0), (480, 0), (480, 297), (345, 297), (340, 294), (190, 290)], [(200, 386), (216, 386), (232, 393), (256, 399), (256, 435), (200, 435)], [(383, 413), (396, 410), (417, 400), (440, 400), (440, 460), (383, 460)], [(0, 420), (640, 420), (640, 640), (0, 640)]],
    'portrait': [[(100, 0), (540, 0), (540, 330), (420, 430), (362, 442), (362, 460), (330, 478), (282, 478), (280, 460), (262, 452), (180, 440), (100, 330)]],
    'joy': [[(240, 60), (540, 60), (530, 330), (470, 350), (432, 375), (420, 383), (419, 400), (380, 407), (360, 400), (358, 390), (335, 378), (300, 350), (240, 300)], [(100, 130), (205, 130), (203, 245), (198, 254), (180, 268), (162, 274), (155, 262), (140, 250), (100, 220)], [(590, 160), (720, 160), (720, 300), (665, 330), (645, 347), (640, 350), (634, 361), (620, 355), (606, 345), (602, 330), (607, 320), (590, 300)], [(256, 604), (368, 604), (372, 628), (450, 626), (800, 640), (800, 1200), (0, 1200), (0, 640), (222, 598), (238, 610)]],
    'sad': [[(200, 260), (560, 260), (560, 480), (553, 484), (535, 505), (525, 512), (517, 517), (500, 540), (478, 555), (455, 575), (440, 592), (430, 610), (400, 624), (380, 620), (370, 613), (340, 604), (318, 592), (290, 585), (280, 540), (272, 490), (262, 500), (258, 518), (240, 518), (222, 510), (221, 498), (225, 485), (200, 470)], [(0, 770), (322, 770), (326, 798), (366, 806), (446, 806), (450, 818), (500, 813), (536, 794), (800, 794), (800, 1200), (0, 1200)]],
}
STRIPE = {'token': (300, 0, 400, 156), 'token-back': (190, 0, 380, 222), 'portrait': (315, 0, 440, 168), 'joy': (400, 0, 500, 170), 'sad': (350, 0, 480, 388)}  # 안전모 줄
BAG = [(205, 328), (330, 338), (336, 380), (334, 420), (300, 434), (260, 430), (205, 412), (198, 370)]  # 여행가 뒷모습은 배낭이 몸을 가려 배낭도 물들임


def poly(shape, pts):
    im = Image.new('1', shape[::-1]); ImageDraw.Draw(im).polygon(pts, fill=1); return np.asarray(im)


def pick(h, s, v, r):
    if r[1] > 1: h = np.where(h < .5, h + 1, h)
    return (h >= r[0]) & (h <= r[1]) & (s >= r[2]) & (v >= r[3])


def tidy(m, least=60):  # 작은 조각은 버리고, 옷 안의 작은 구멍(반사광)은 메움
    lab, _ = nd.label(m); size = np.bincount(lab.ravel()); keep = size >= least; keep[0] = False; m = keep[lab]
    lab, _ = nd.label(~m); size = np.bincount(lab.ravel()); hole = size < 40; hole[0] = False; return m | hole[lab]


def masks(char, name, a):
    """물들일 곳들(따로 명암을 잼)"""
    im = Image.fromarray(a[..., :3]).convert('HSV'); h, s, v = [x / 255 for x in np.moveaxis(np.asarray(im, float), -1, 0)]; on = a[..., 3] > 8; core, soft = WEAR[char]
    if char == 'architect':
        m = pick(h, s, v, core) & ~((v < .42) & (s < .72)) & on
        for p in SKIN[name]: m &= ~poly(m.shape, p)
        x0, y0, x1, y1 = STRIPE[name]; box = np.zeros_like(m); box[y0:y1, x0:x1] = True
        return [tidy(m, 300), tidy(pick(h, s, v, (.02, .12, .28, .3)) & box & on)]
    m = nd.binary_propagation(nd.binary_opening(pick(h, s, v, core) & on), mask=pick(h, s, v, soft) & on); out = [tidy(m, 200)]
    if char.startswith('club/'):  # 눈동자 · 모자 띠 · 바퀴처럼 옷과 떨어진 작은 조각은 원래 색 그대로
        lab, _ = nd.label(out[0]); size = np.bincount(lab.ravel()); size[0] = 0; out = [(size >= size.max() * .035)[lab]]
    if char == 'traveler' and name == 'token-back': out.append(tidy(pick(h, s, v, (.07, .13, .3, .42)) & poly(m.shape, BAG)))
    return out


def dye(a, ms, seat):
    b = a.astype(float); lum = b[..., :3] @ np.array([.3, .59, .11]); c = np.array(CLOTH[seat], float)
    for m in ms:
        if not m.any(): continue
        r = (lum / np.percentile(lum[m], 55))[..., None]; hi = np.clip((r - 1) * .38, 0, .6); d = c * np.clip(r, 0, 1) ** .85; out = d + (255 - d) * hi
        w = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)), float)[..., None] / 255
        b[..., :3] = b[..., :3] * (1 - w) + out * w
    return Image.fromarray(b.round().astype('uint8'), 'RGBA')


if __name__ == '__main__':
    for char in sys.argv[1:] or WEAR:  # 뒤에 이름을 적으면 그 캐릭터만
        if not os.path.exists(f'{ROOT}/{char}/token.webp'): continue  # 아직 그림이 없는 직업
        os.makedirs(f'{ROOT}/{char}/seat', exist_ok=True)
        for name in FILES:
            a = np.asarray(Image.open(f'{ROOT}/{char}/{name}.webp').convert('RGBA')); ms = masks(char, name, a)
            for k, seat in enumerate(SEATS): dye(a, ms, seat).save(f'{ROOT}/{char}/seat/{name}-{k}.webp', quality=84, method=4)
