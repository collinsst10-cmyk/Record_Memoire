import numpy as np
from PIL import Image, ImageFilter
import os
# 용원 핫플레이스 발표 무대와 표식: 판의 신항 그림을 밤으로 바꾸고 부두에 불을 켬(사용자 2027-01-01 「용원맵에 맞게」). 실행: python3 scripts/marble/ywhot.py
A0=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/marble/')
im=Image.open(A0+'board/yw-port.webp').convert('RGB')
X0,Y0,CW=0,0,1360;CH=round(CW*810/1600)
a=im.crop((X0,Y0,X0+CW,Y0+CH)).resize((1600,810),Image.LANCZOS)
A=(np.asarray(a).astype(float)/255)**2.0
k=1600/CW; yy,xx=np.mgrid[0:810,0:1600].astype(float)
L=np.zeros((810,1600,3))+np.array([.045,.06,.13])
def lamp(x,y,r,c,s): # 누운 바닥의 빛 웅덩이
    global L; d=((xx-x)/r)**2+((yy-y)/(r*.62))**2; L+=np.exp(-d*1.6)[...,None]*np.array(c)*s
W=(1.,.62,.26)
# 부두 가장자리의 가로등: 왼쪽 부두와 배 쪽
def line(p,q,n):
    for i in range(n):
        t=i/(n-1); yield p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t
pts=[*line((20,620),(660,255),7),*line((700,275),(810,330),2),*line((880,350),(1190,170),4),*line((330,120),(980,40),6),*line((60,330),(420,170),4)]
pts=[(x*k,y*k) for x,y in pts]
for x,y in pts: lamp(x,y-18,125,W,1.25)
lamp(1180,900,560,W,.34)
O=A*L*1.75
# 물에 비친 불빛: 가로등 아래로 길게
R=np.zeros((810,1600))
for x,y in pts[:13]:
    dy=(yy-y-20)/210; w=9+np.clip(dy,0,2)*16
    R+=np.where((dy>0)&(dy<1.6),np.exp(-((xx-x)/w)**2)*np.clip(1-dy/1.5,0,1)*.5,0)
rng=np.random.default_rng(4); n=np.asarray(Image.fromarray((rng.random((150,60))*255).astype('uint8')).resize((1600,810),Image.BICUBIC)).astype(float)/255
water=np.clip((A[...,1]-A[...,0]*1.6)*6,0,1); water=np.asarray(Image.fromarray((water*255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float)/255
O+=(R*water*np.clip(n*2.2-.55,0,1.3))[...,None]*np.array(W)
# 불 켜진 등
for x,y in pts:
    d=np.hypot(xx-x,yy-(y-30)); O+=(np.exp(-(d/5)**2)*1.5+np.exp(-(d/26)**2)*.35)[...,None]*np.array([1,.8,.5])
O=1-np.exp(-O*1.25); O=np.clip(O,0,1)**(1/2.0)
f=np.clip((xx-330)/680,0,1); f=f*f*(3-2*f); navy=np.array([6,18,46])/255; O=O*f[...,None]+navy*(1-f[...,None])
Image.fromarray((np.clip(O,0,1)*255).astype('uint8')).save(A0+'board/stage-yw-hot.webp',quality=86,method=6)

# 표식: 금테 안의 빌딩 숲을 지우고 불꽃 하나만
e=Image.open(A0+'effects/hot-emblem.webp').convert('RGBA'); w,h=e.size; E=np.asarray(e).astype(float).copy(); cx,cy,r=263.,301.,246.
ys,xs=np.mgrid[0:h,0:w].astype(float); d=np.hypot(xs-cx,ys-cy); inn=np.clip(r+.5-d,0,1)[...,None]
g=np.clip(1-np.hypot(xs-cx+70,ys-cy+110)/430,0,1)[...,None]; disc=np.array([12,30,68])*(1-g)+np.array([40,74,132])*g; disc*=(.72+.28*np.clip((r-d)/16,0,1))[...,None]
ring=(np.clip(d-r+.5,0,1)*np.clip(263-d,0,1))[...,None]; bad=(ys<66)&(xs>190)&(xs<310)
src=E.copy(); m=E[:,::-1]; src[bad]=np.roll(E,0,1)[bad]
out=np.zeros_like(E); out[...,:3]=disc*inn+E[...,:3]*(1-inn); out[...,3]=np.maximum(inn[...,0],np.clip(263-d,0,1))*255
# 불꽃이 가리던 금테 윗부분은 아래쪽 금테를 돌려 채움
rot=np.asarray(e.rotate(90,center=(cx,cy),resample=Image.BICUBIC)).astype(float); t=bad&(d>r-1); out[t,:3]=rot[t,:3]
o=Image.fromarray(np.clip(out,0,255).astype('uint8'),'RGBA'); fl=Image.open(A0+'effects/hot-flame.webp').convert('RGBA'); z=470/fl.height; fl=fl.resize((round(fl.width*z),470),Image.LANCZOS); o.alpha_composite(fl,(round(cx-fl.width/2),30)); o.save(A0+'effects/yw-hot-emblem.webp',quality=90,method=6)
