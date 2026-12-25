"""배경 그림 두 장을 게임용으로 굽기. 사용: python backdrop.py <sky.png> <map.png> <지도 없는 board.webp>
sky → board/sky.webp(화면 전체 배경), map → board/board.webp 의 가운데 마름모에 얹음(대륙 자리는 처음 판 그림과 같음)"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter
sky, world, board = sys.argv[1:4]; dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board')
Image.open(sky).convert('RGB').resize((2560, 1440), Image.LANCZOS).save(f'{dst}/sky.webp', quality=84, method=6)
b = Image.open(board).convert('RGBA'); w = Image.open(world).convert('RGB').resize((1920, 1080), Image.LANCZOS).point(lambda v: min(255, int(v * 1.1 + 4)))  # 글자 뒤가 너무 어둡지 않게 조금 밝게
D = [(1440, 337), (2369, 870), (1440, 1404), (511, 870)]                                     # 금색 테두리 바로 안쪽(판 그림 좌표)
S = 3; m = Image.new('L', (1920 * S, 1080 * S), 0)
ImageDraw.Draw(m).polygon([((x - 480) * S, (y - 328) * S) for x, y in D], fill=255); m = m.resize((1920, 1080), Image.LANCZOS)
edge = Image.new('L', m.size, 255); edge.paste(0, (0, 0), m); edge = edge.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .55))  # 판보다 살짝 낮아 보이게 안쪽 그늘
w.paste((10, 44, 88), (0, 0), edge); b.paste(w, (480, 328), m)
b.save(f'{dst}/board.webp', quality=90, alpha_quality=92, method=6)
