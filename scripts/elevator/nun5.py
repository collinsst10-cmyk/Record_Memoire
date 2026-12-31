"""진짜 수녀(nun)와 주민인 척하는 수녀(nun-p)를 게임 그림으로. 원본은 캐릭터팀 6 의 people/nun5/게임. 이미 어두운 그림이라 haze 를 돌리지 않음
nun 멀리 · nun-1 · nun-2 살빛이 도는 중간 · nun-3 가까이 · nun-4 눈 감고 인사 · nun-p · nun-p-m1 · nun-p-m2 척(js/turn.js)"""
import sys
from PIL import Image
S = sys.argv[1] if len(sys.argv) > 1 else "/mnt/project-files/elevator/people/nun5/게임/"; D = "assets/elevator/img/who/"
o = lambda n: Image.open(f"{S}{n}.png").convert("RGBA"); a, b = o("nun-h"), o("nun-h-near")
for n, i in {"nun": a, "nun-1": Image.blend(a, b, .35), "nun-2": Image.blend(a, b, .7), "nun-3": b, "nun-4": o("nun-h-bow"), "nun-p": o("nun-p"), "nun-p-m1": o("nun-p-m1"), "nun-p-m2": o("nun-p-m2")}.items(): i.save(f"{D}{n}.webp", quality=86, method=6)
