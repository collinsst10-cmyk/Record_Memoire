"""구르는 덩어리 → 게임 그림 한 장(clump.webp)과 칸 표(clump-at.js 줄)"""
import pickle, numpy as np, json, sys
from multiprocessing import Pool
from PIL import Image
import roll as Q
X0,Y0,W,H=16,12,174,521; FPS=12.5
def ss(a,b,t): t=np.clip((t-a)/(b-a),0,1); return t*t*(3-2*t)
KNOCK=(4.40,4.78,5.12)
def ap(t): return .30*np.clip((t-4.4)/.4,0,1)+.75*ss(4.76,4.88,t)+.35*np.clip((t-4.88)/.3,0,1)+.4*ss(5.10,5.2,t)
def door(i):
    import door as D
    t=4.40+i/FPS; r=np.clip((t-4.36)/.8,0,1); re=[r*.75,r*.95,r*.8,r*.8]; return D.shot(ap(t),re,t*6.5,x0=.195,x1=.875)
def near(i):
    import door as D
    a,r,ph=[(1.7,.85,33.5),(2.3,1.0,34.6),(2.3,.92,36.4),(1.9,.9,38.1)][i]; return D.shot(a,[r*.9,r,r*.95,r*.85],ph,W=268,H=583,x0=.10,x1=.917,gain=1.08)
def shadow(c,z):
    f=1.1*Q.FO/z; y,x=np.mgrid[:583,:268]; s=np.exp(-(((x-Q.VX)/(f*.62))**2+((y-Q.VY-f)/(f*.13))**2))*.85; B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16; s=np.floor(s*5+B[y%4,x%4])/5
    c=c.copy(); m=c[...,3]==0; c[m,3]=(np.clip(s,0,1)*255)[m]; return c
if __name__=='__main__':
    im,hits=pickle.load(open('cells.pkl','rb')); cells=[]
    for t,z,c in im[::2]:
        c=shadow(c,z)[Y0:Y0+H,X0:X0+W]; a=c[...,3]>0; ys,xs=np.where(a); x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1; cells.append((x0,y0,c[y0:y1,x0:x1]))
    nr=len(cells)
    with Pool(4) as p: d=p.map(door,range(10)); n=p.map(near,range(4))
    op=lambda a:np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
    cells+=[(0,0,op(a)) for a in d]+[(0,0,op(a)) for a in n]; pickle.dump((d,n),open('dn.pkl','wb'))
    order=sorted(range(len(cells)),key=lambda i:-cells[i][2].shape[0]); WW=2048; x=y=rh=0; at=[None]*len(cells); pos=[]
    for i in order:
        h,w=cells[i][2].shape[:2]
        if x+w>WW: x=0; y+=rh; rh=0
        pos.append((i,x,y)); at[i]=[int(v) for v in (x,y,w,h,cells[i][0],cells[i][1])]; x+=w; rh=max(rh,h)
    S=np.zeros((y+rh,WW,4),np.uint8)
    for i,x,y in pos: c=cells[i][2]; S[y:y+c.shape[0],x:x+c.shape[1]]=c
    Image.fromarray(S).save('clump.webp',lossless=True,quality=100,method=6); Image.fromarray(S).save('clump-q.webp',quality=82,method=6,alpha_quality=100); print(S.shape,nr,len(d),len(n))
    pad=[]; 
    for t,k,z in sorted(hits):
        if .3<t<4.4 and (not pad or t-pad[-1][0]>=.13) and all(abs(t-q)>.07 for q in (.54,.97,1.38,1.77,2.17,2.57,2.96,3.34,3.67,3.98,4.40)): pad.append([round(t,2)])
    json.dump(dict(at=at,roll=nr,pad=[p[0] for p in pad],z=[round(float(im[min(98,int(q*25))][1]),1) for q in (.54,.97,1.38,1.77,2.17,2.57,2.96,3.34,3.67,3.98)]),open('clump.json','w')); print(len(pad))
