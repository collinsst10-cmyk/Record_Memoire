"""든 것이 이상한 주민 둘(캐릭터팀 14): python3 held.py 원본폴더 결과폴더 [미리보기.png]
  arm  320c-2 가방 대신 사람 팔 · 321-2 그 팔을 들어 인사 → arm.webp + arm-s.webp(인사 · 흔듦 둘)
  case 327-1 지퍼 틈의 손가락 · 328-2 얼굴과 팔 → case.webp(327r-2 닫힌 가방 = 진짜 주민) + case-s.webp(손가락 · 손가락 까딱 · 나옴 · 더 뻗음)
  새 그림체로 나온 원본이라 haze 의 명암 나누기 없이 어둡게 · 색 빼기 · 굵은 점만. 움직이는 조각은 비틀지 않고 통째로 옮기거나 돌림"""
import sys,numpy as np,haze
from PIL import Image
from scipy import ndimage as nd
P,OUT=sys.argv[1]+'/',sys.argv[2]+'/';H,D=640,320;K=np.array([.3,.59,.11]);LV=np.array([6,11,18,27,38,50,64,80,97,114,132.])
def get(n): c,M=haze.cut(P+n+'.png');return np.dstack([np.clip(c,0,255),M*255.])
def pad(a,W,x): o=np.zeros((H,W,4));o[:,x:x+a.shape[1]]=a;return o
def same(a,b):                                                               # 바지와 신발이 가장 잘 겹치게 b 를 a 에 맞춤
    W=max(a.shape[1],b.shape[1])+30;W+=W%2;A=pad(a,W,14);best=min((np.abs((A[...,:3]@K*(A[...,3]>0))[440:636:2]-(pad(b,W,x)[...,:3]@K*(pad(b,W,x)[...,3]>0))[440:636:2]).mean(),x) for x in range(0,W-b.shape[1]+1));print('맞춤',best,W);return A,pad(b,W,best[1])
def tone(a,clue,red=None):
    L=a[...,:3]@K;yy,xx=np.mgrid[:H,:a.shape[1]];M=a[...,3]>120;t=L*np.interp(yy,[60,110,150,300,420,640],[.72,.72,.56,.5,.42,.36]);t=np.where(clue,L*.68,t);W=a.shape[1]//2
    dn=lambda x:np.asarray(Image.fromarray(x.astype(np.float32)).resize((W,D),Image.BOX));m=dn(M.astype(float));q=dn(t*M)/np.maximum(m,.1);q=q+(q-nd.gaussian_filter(q,1.1))*.6;g=LV[np.abs(q[...,None]-LV).argmin(-1)]
    hue=np.dstack([dn(a[...,i]*M)/np.maximum(m,.1) for i in range(3)]);hue=hue/np.maximum(hue@K,8)[...,None]-1;o=g[...,None]*(1+np.clip(hue,-.5,.6)*.14)
    if red is not None:
        r=dn((red&M&(a[...,0]>a[...,1]*1.7)&(a[...,0]>34)).astype(float))>.4;R=np.array([46,78,112,150.])[np.clip((dn(a[...,0])/38).astype(int),0,3)];o=np.where(r[...,None],np.dstack([R,R*.11,R*.1]),o)
    return Image.fromarray(np.dstack([np.clip(o,0,255),(m>.5)*255]).astype(np.uint8),'RGBA').resize((W*2,H),0)
def lay(base,a,m):
    o=base.copy();o[m&(a[...,3]>120)]=a[m&(a[...,3]>120)];return o
def turn(a,m,deg,cx,cy):                                                     # 조각 하나를 통째로 돌림
    p=np.where(m[...,None],a,0);i=[Image.fromarray(p[...,k].astype(np.float32)).rotate(deg,Image.BICUBIC,center=(cx,cy)) for k in range(4)];return np.dstack([np.asarray(x) for x in i])
def save(n,F):
    W=F[0].width;F[0].save(OUT+n+'.webp',lossless=True,quality=90,method=6);S=Image.new('RGBA',(W*(len(F)-1),H))
    for k,i in enumerate(F[1:]): S.paste(i,(k*W,0))
    S.save(OUT+n+'-s.webp',lossless=True,quality=90,method=6);return F
def mid(a): x=np.where((a[20:90,:,3]>120).any(0))[0];b=a[430:470,:,3]>120;return (x[0]+x[-1])/2
def ear(i):                                  # 머리카락 밖으로 나온 귓바퀴 몇 점이 흰 조각처럼 떠 보여서 어둡게
    a=np.array(i).astype(float);yy,xx=np.mgrid[:a.shape[0],:a.shape[1]];a[(yy>40)&(yy<56)&((xx<82)|((xx>111)&(xx<118)))]*=(.4,.4,.4,1);return Image.fromarray(a.astype(np.uint8),'RGBA')
if __name__=='__main__':
    # ---- arm
    A,B=same(get('320c-2'),get('321-2'));yy,xx=np.mgrid[:H,:A.shape[1]]
    piece=(xx>204)&(yy<150);own=(xx>204)&(yy>=150)&(yy<214)                  # 잘린 팔(주먹 위) · 쥔 손
    base=B.copy();base[piece]=0;F=[tone(A,(yy>474)&(xx>176)&(xx<232),(yy>464)&(yy<500)&(xx>176))]
    for g in(0,9,-8):
        p=turn(B,piece,g,243,172) if g else np.where(piece[...,None],B,0);o=base.copy();m=(p[...,3]>120)&~(own&(B[...,3]>120));o[m]=p[m];zone=(xx>196)&(yy<214);F.append(tone(o,zone,zone&(yy>88)&(yy<150)))
    arm=save('arm',F)
    # ---- case
    R=get('327r-2');Z,A=same(R,get('327-1'));_,B=same(R,get('328-2'));yy,xx=np.mgrid[:H,:Z.shape[1]];A=lay(Z,A,(xx>196)&(yy>358));B=lay(lay(Z,B,(xx>196)&(yy>358)),B,(yy<112)&(np.abs(xx-124)<46))      # 여자와 옷은 327r 한 장, 가방과 (내려다보는) 얼굴만 바꿈
    LA,LB=A[...,:3]@K,B[...,:3]@K;box=lambda x0,y0,x1,y1:(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1)
    fing=nd.binary_dilation(nd.binary_opening(box(230,428,270,482)&(LA>66)),iterations=1);A2=A.copy();A2[fing,:3]=A2[fing,:3]*.12
    mv=np.roll(fing,(4,-3),(0,1));A2[mv]=np.roll(A,(4,-3),(0,1))[mv]
    limb=nd.binary_closing(nd.binary_opening(box(234,486,346,566)&(LB>74)),iterations=2);head=box(234,425,268,488)&(LB>40)
    B2=B.copy();ed=nd.binary_dilation(limb,iterations=2)&box(234,486,346,566);B2[ed]=np.where((xx<262)[...,None],B2*np.array([.12,.12,.12,1]),A)[ed];mv=np.roll(limb,(5,6),(0,1))&(B[...,3]>120);B2[mv]=np.roll(B,(5,6),(0,1))[mv]
    case=save('case',[ear(i) for i in [tone(Z,fing&False),tone(A,fing),tone(A2,np.roll(fing,(4,-3),(0,1))),tone(B,limb|head),tone(B2,np.roll(limb,(5,6),(0,1))|head)]])
    for n,F in(('arm',arm),('case',case)): print(n,F[0].size,F[0].width/H)
    if len(sys.argv)>3:
        V=Image.new('RGB',(sum(i.width for i in arm+case),H),(30,33,31));x=0
        for i in arm+case: V.paste(i,(x,0),i);x+=i.width
        V.save(sys.argv[3])
