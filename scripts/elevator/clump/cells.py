import numpy as np, sys, pickle
from multiprocessing import Pool
import paint as K, roll as Q
from door243 import step
def grade(o,t):
    a=o[...,3]; m=a>.45; c=o[...,:3]/np.maximum(a,.45)[...,None]; L=c@np.array([.3,.59,.11]); sk=np.clip((c[...,0]/(c[...,2]+6)-1.32)/.3,0,1)*np.clip((L-34)/24,0,1)
    v=step(np.clip(L*1.12-1.5,0,130)*(1+.12*sk)); hue=np.dstack([v*1.03,v,v*.93])*(1-sk[...,None]*.5)+np.dstack([v*1.09,v*.99,v*.88])*sk[...,None]*.5
    return np.dstack([np.clip(hue,0,255)*m[...,None],m*255.]).round().astype(np.uint8)
def one(a): return a[0],a[1],grade(K.render(a),a[0])
if __name__=='__main__':
    fr,hits=Q.sim(); Q.choose(fr); fr=K.angles(fr); 
    with Pool() as p: im=p.map(one,[f for f in fr if f[0]<=3.95],chunksize=2)
    pickle.dump((im,[(float(h[0]),str(h[1]),float(h[2])) for h in hits]),open('cells.pkl','wb')); print(len(im),im[0][2].shape,len(hits))
