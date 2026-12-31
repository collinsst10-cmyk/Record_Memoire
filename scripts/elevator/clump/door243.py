"""243-2 → 확정 그림체(잿빛, 테두리 선 없음, 딱 끊기는 명암, 가슴 아래는 어둠). 문 안쪽 크기 점판(174×521)로"""
import numpy as np, cv2, sys
from scipy import ndimage as nd
LV=np.array([6,10,16,24,34,46,60,76,94,112.])
def style(a,gain=1.,punch=1.,lines=9):
    """a: float RGB. 검은 테두리와 잔주름을 뭉치고 색을 뺌(원본 크기에서)"""
    L=a@np.array([.3,.59,.11],np.float32); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(lines,lines)); C=cv2.morphologyEx(L,cv2.MORPH_CLOSE,k); L2=np.where(C-L<60,C*.8+L*.2,L)
    return cv2.bilateralFilter(L2.astype(np.float32),13,26,9)
def step(p,seed=5):
    u=p+(p-nd.gaussian_filter(p,1.1))*1.2; v=LV[np.abs(u[...,None]-LV).argmin(-1)]
    for _ in range(2):
        md=nd.median_filter(v,3); lone=sum((np.roll(v,q,(0,1))==v).astype(int) for q in ((0,1),(0,-1),(1,0),(-1,0)))==0; v=np.where(lone,md,v)
    return v
def main(n=2,x0=.10,x1=.80,W=174,H=521):
    a=cv2.imread(f'/mnt/project-files/243-{n}.png')[:,:,::-1].astype(np.float32); h,w=a.shape[:2]
    a[:int(.045*h),:int(.09*w)]*=.12
    L=style(a); cw=h*W/H; cx=(x0+x1)/2*w; s=int(np.clip(cx-cw/2,0,w-cw)); L=L[:,s:s+int(cw)]; c=a[:,s:s+int(cw)]
    p=cv2.resize(L,(W,H),interpolation=cv2.INTER_AREA); c=cv2.resize(c,(W,H),interpolation=cv2.INTER_AREA)
    y=np.linspace(0,1,H)[:,None]; x=np.linspace(-1,1,W)[None]
    skin=np.clip((c[...,0]/(c[...,2]+8)-1.28)/.25,0,1)*np.clip((p-70)/30,0,1)*np.clip((c[...,0]-110)/40,0,1); skin=nd.gaussian_filter(nd.median_filter(skin,3),.6)
    lit=np.interp(y,[0,.08,.25,.45,.7,1],[.55,1,1,.72,.5,.3])*(1-.55*np.abs(x)**2.2)
    q=np.clip((p-14)/150,0,1.1); v=5+92*q**1.45*lit; v=v*(1-skin)+np.maximum(v,(16+92*np.clip((p-50)/150,0,1)**1.3)*np.interp(y,[0,.6,1],[1,.95,.95]))*skin
    v=step(v); hue=np.dstack([v*1.03,v,v*.93]); hue=hue*(1-skin[...,None]*.5)+np.dstack([v*1.09,v*.99,v*.88])*skin[...,None]*.5
    return np.clip(hue,0,255),skin
if __name__=='__main__':
    import tangle  # noqa
