# 미니게임 그림(주먹 · 기와 · 글러브 · 펀치볼 · 방망이 · 칼)을 초록 바탕에서 오려 assets/marble/play/ 로. 사용: playart.py 원본폴더 fx-key.py
#   원본 다섯 장은 캡컷에서 만듦(2027-01-02): hand · tile(위 성한 것, 아래 깨진 반쪽) · glove · ball · bat-sword(위 방망이, 아래 칼)
import subprocess,sys,tempfile
from PIL import Image
src,key=sys.argv[1:3]; out='assets/marble/play/'; tmp=tempfile.mkdtemp()
def cut(n):
    subprocess.run([sys.executable,key,f'{src}/{n}.png',f'{tmp}/{n}.webp','green','2496'],check=True); return Image.open(f'{tmp}/{n}.webp').convert('RGBA')
def box(i,b=None):
    i=i.crop(b) if b else i; return i.crop(i.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox())
def save(i,n,w):
    i.resize((w,round(i.height*w/i.width)),Image.LANCZOS).save(out+n+'.webp',quality=88,method=6); print(n,i.size)
def longer(i,top,k): # 화면 밖까지 이어지도록 끝의 좁은 띠를 k 배로 늘임
    s=round(i.height*.06); strip=i.crop((0,0,i.width,s) if top else (0,i.height-s,i.width,i.height)).resize((i.width,s*k)); o=Image.new('RGBA',(i.width,i.height+s*(k-1)))
    o.paste(strip,(0,0) if top else (0,i.height-s)); o.paste(i.crop((0,s,i.width,i.height)) if top else i.crop((0,0,i.width,i.height-s)),(0,s*k) if top else (0,0)); return o
save(longer(box(cut('hand')),True,4),'fist',420)
t=cut('tile'); W,H=t.size; save(box(t,(0,0,W,H//2)),'tile',900); save(box(t,(W//2,H//2,W,H)),'tile-half',450)
save(longer(box(cut('glove')),False,6),'glove',460); save(box(cut('ball')),'punchball',420)
b=cut('bat-sword'); save(box(b,(0,0,W,H//2)),'bat',520); save(box(b,(0,H//2,W,H)),'sword',900)
# 쥔 손 넉 장 · 공 던지는 기계(2027-01-02 두 번째 부탁)
for n,w in (('bat-ready',640),('bat-hit',1000),('sword-ready',760),('sword-cut',1000),('pitching-machine',320)): i=box(cut(n)); save(i if n[0]=='p' else i.transpose(Image.FLIP_LEFT_RIGHT),n,w) # 원본은 왼손잡이라 뒤집어 오른손잡이로
# 맞은 순간 · 기와 조각 · 받침돌 · 펀치 기계 윗머리(2027-01-02 세 번째 부탁). 터지는 그림은 가운데를 지키려고 자르지 않고 정사각형 그대로
import os
for n,w in (('hit-tile',640),('hit-bat',640),('hit-punch',640),('hit-slash',1400),('kiwa-block',240),('punch-head',640)):
    if os.path.exists(f'{src}/{n}.png'): i=cut(n); save(i if n in ('hit-tile','hit-bat','hit-punch','tile-bits') else box(i),n,w)
if os.path.exists(f'{src}/tile-bits.png'): # 조각 여덟 개를 하나씩 오려 정사각 칸 네 개씩 두 줄로
    import numpy as np
    from scipy import ndimage as nd
    i=cut('tile-bits'); a=np.asarray(i).copy(); lab,n=nd.label(nd.binary_dilation(a[...,3]>40,iterations=6)); o=nd.find_objects(lab); big=sorted(range(n),key=lambda k:-(lab[o[k]]==k+1).sum())[:8]; sheet=Image.new('RGBA',(512,256))
    for m,k in enumerate(big):
        b=a[o[k]].copy(); b[lab[o[k]]!=k+1]=0; p=Image.fromarray(b); p.thumbnail((120,120),Image.LANCZOS); sheet.paste(p,(m%4*128+64-p.width//2,m//4*128+64-p.height//2))
    save(sheet,'tile-bits',512)
