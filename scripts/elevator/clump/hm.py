import numpy as np, cv2
from scipy import ndimage as nd
A=cv2.imread('/mnt/project-files/243-2.png'); A=cv2.resize(A,(765,1360),interpolation=cv2.INTER_AREA); h,w=A.shape[:2]
R=[(.235,.315,.45,.425),(.36,.622,.59,.725),(.255,.850,.48,.975)]
out=[];sh=[]
F=A[...,::-1].astype(float); L=F@[.3,.59,.11]; r=F[...,0]/(F[...,2]+8)
for a0,b0,a1,b1 in R:
    x0,y0,x1,y1=int(a0*w)-12,int(b0*h)-12,int(a1*w)+12,int(b1*h)+12; c=A[y0:y1,x0:x1]; c4=cv2.resize(c,None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC); l=L[y0:y1,x0:x1]; q=r[y0:y1,x0:x1]
    m=np.full(l.shape,cv2.GC_PR_BGD,np.uint8); m[(q>1.22)&(l>55)]=cv2.GC_PR_FGD; m[(q>1.35)&(l>85)]=cv2.GC_FGD; m[l<20]=cv2.GC_BGD; m[:6]=m[-6:]=0; m[:,:6]=m[:,-6:]=0
    m4=cv2.resize(m,(c4.shape[1],c4.shape[0]),interpolation=cv2.INTER_NEAREST); cv2.grabCut(c4,m4,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); k=((m4==1)|(m4==3)).astype(np.uint8); k=cv2.morphologyEx(k,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); n,lb,st,_=cv2.connectedComponentsWithStats(k); k=(lb==1+st[1:,4].argmax()); k=nd.binary_fill_holes(k).astype(np.uint8)
    M=np.zeros((h,w),np.float32); M[y0:y1,x0:x1]=cv2.resize(k.astype(np.float32),(c.shape[1],c.shape[0]),interpolation=cv2.INTER_AREA); out.append(M)
    v=np.hstack([c4,np.where(k[...,None]>0,c4,(0,0,160)).astype(np.uint8)]); sh.append(cv2.copyMakeBorder(v,0,0,0,1300-v.shape[1],0)); print(x0,y0,x1,y1)
np.save('hm.npy',np.array(out)); cv2.imwrite('hm.png',np.vstack(sh))
