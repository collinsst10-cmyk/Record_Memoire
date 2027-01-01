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
