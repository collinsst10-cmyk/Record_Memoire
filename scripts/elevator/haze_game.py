# 원본은 커밋 00f4038d 의 assets/elevator/img (이미 구운 그림을 다시 굽지 말 것)
# 게임에 있는 그림(img/who · img/walk)을 정해진 그림체로 굽기: python3 haze_game.py 원본폴더 결과폴더 [이름…]
import sys,os,json,glob,numpy as np,haze
from PIL import Image
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
CFG=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'haze_game.json')))
GHOST=lambda n:n[-2:] in('-x','-z') or n.endswith(('-m1','-m2','-o')) or n.startswith('z-') or n in CFG['ghost']
def load(i):
    a=np.asarray(i.convert('RGBA')).astype(np.float32);M=a[...,3]>120;c=a[...,:3];idx=nd.distance_transform_edt(~M,return_distances=False,return_indices=True);return c[idx[0],idx[1]],M
def opt(n):
    k=dict(live=0. if GHOST(n) else 1.);n.endswith(('-b','-b-z')) and k.update(back=True);k.update(CFG['opt'].get(n,{}));return k
def bake(i,n,D,memo=None):
    W,H=i.size;w=round(W*640/H);c,M=load(i.resize((w,640),Image.LANCZOS) if H!=640 else i);o=haze.core(c,M,D=D,memo=memo,**opt(n));return o.resize((W,H),0)
def one(a):
    src,out,n=a;i=Image.open(f'{src}/who/{n}.webp').convert('RGBA');bake(i,n,320).save(f'{out}/who/{n}.webp',lossless=True,quality=90,method=6);return n
ROWS=4;COLS=7
def sheet(a):                                                                                        # 걷는 그림판: 칸마다 따로 굽되 첫 칸의 밝기 기준을 끝까지 씀
    src,out,n=a;i=Image.open(f'{src}/walk/{n}.webp').convert('RGBA');w,h=i.width//COLS,i.height//ROWS;o=Image.new('RGBA',i.size);memo={}
    for k in range(ROWS*COLS):
        x,y=k%COLS*w,k//COLS*h;t=i.crop((x,y,x+w,y+h))
        if np.asarray(t)[...,3].max()<100: continue
        c=t.crop((0,0,w,h));bb=Image.fromarray(((np.asarray(c)[...,3]>120)*255).astype(np.uint8)).getbbox();g=c.crop((0,bb[1],w,bb[3]));gh=g.height;W=round(w*640/gh)
        C,M=load(g.resize((W,640),Image.BICUBIC));p=haze.core(C,M,D=gh,memo=memo,**opt(n)).resize((w,gh),0);o.paste(p,(x,y+bb[1]))
    o.save(f'{out}/walk/{n}.webp',lossless=True,quality=90,method=6);return n
if __name__=='__main__':
    src,out,*N=sys.argv[1:];os.makedirs(out+'/who',exist_ok=True);N=N or [n for n in (os.path.basename(f)[:-5] for f in sorted(glob.glob(src+'/who/*.webp'))) if n not in CFG['skip']]
    with ProcessPoolExecutor() as p:
        print(len(list(p.map(one,[(src,out,n) for n in N]))))
        if len(sys.argv)<4: os.makedirs(out+'/walk',exist_ok=True);print(len(list(p.map(sheet,[(src,out,os.path.basename(f)[:-5]) for f in glob.glob(src+'/walk/*.webp')]))))
