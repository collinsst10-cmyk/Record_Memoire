"""덮치는 몸짓(js/act.js)에 쓰는 회사원 그림을 오림. 프로젝트 폴더의 gen/121b-4.png 를 people/src/cut.py 로 높이 2260 에 맞춰 p_full.png 로 오린 뒤, real.py 를 cutw/ 에 두고 실행 → clerk/*.webp"""
import sys;sys.path.insert(0,'cutw')
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
import real
a=np.asarray(Image.open('p_full.png').convert('RGBA')).astype(np.float32); H,W,_=a.shape; k=2260/1500
e0=real.ell
# 얼굴 덮기: 1500 높이의 값을 그대로 키워 씀
small=Image.fromarray(a.astype('uint8')).resize((round(W/k),1500),1); s=real.face(np.asarray(small).astype(np.float32))
b=np.asarray(Image.fromarray(np.clip(s,0,255).astype('uint8')).resize((W,H),3)).astype(np.float32)
m=nd.gaussian_filter(e0((H,W),216*k,162*k,60*k,66*k,-8,.45),3)[...,None]
rng=np.random.default_rng(4); pore=nd.gaussian_filter(rng.normal(0,1,(H,W)),1.3)[...,None]*16
a[...,:3]=a[...,:3]*(1-m)+(b[...,:3]+pore)*m
c=a[...,:3]/255; g=(c@np.array([.3,.59,.11]))[...,None]; c=(g+(c-g)*.42)**1.12*np.array([.94,1,1])*1.02; a[...,:3]=np.clip(c*255,0,255)
im=Image.fromarray(a.astype('uint8'))
def mask(polys,blur=2,inv=False):
    q=Image.new('L',(W,H),0); d=ImageDraw.Draw(q)
    for p in polys: d.polygon(p,fill=255)
    q=np.asarray(q.filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)/255; return 1-q if inv else q
def part(mk,box,n,scale=1):
    z=a.copy(); z[...,3]*=mk; i=Image.fromarray(z.astype('uint8')).crop(box); i=i.resize((round(i.width*scale),round(i.height*scale)),1); i.save('clerk/'+n+'.webp',quality=88); print(n,i.size)
import os; os.makedirs('clerk',exist_ok=True)
armL=[(66,425),(112,470),(124,560),(126,1010),(117,1165),(134,1230),(135,1335),(120,1385),(0,1390),(0,560),(30,470)]
part(mask([armL],1.5),(0,420,150,1390),'arm')
armR=[(610,425),(596,520),(592,1290),(530,1310),(530,1800),(768,1800),(768,425)]
body=mask([[(0,520),(112,520),(122,560),(125,1200),(136,1230),(136,1400),(0,1400)],armR,[(150,0),(480,0),(480,330),(430,372),(330,400),(250,372),(150,330)]],2,True)
part(body,(0,330,W,H),'body',.6)
part(mask([[(150,0),(480,0),(480,320),(440,380),(330,410),(255,385),(150,330)]],7),(160,0,480,420),'head')
part(np.ones((H,W)),(0,0,W,H),'stand',.45)
part(mask([[(540,1295),(768,1270),(768,1800),(540,1800)]],2),(530,1260,W,1800),'case',.6)
