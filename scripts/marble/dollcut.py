# 사용: 그림 다섯 장(1~5.webp)과 isnet-general-use.onnx 가 있는 폴더에서 실행
# 인형 사진(단색 바탕)을 오림: isnet 으로 윤곽, GrabCut 으로 털끝, 가장자리에 밴 바탕색 제거
import numpy as np, cv2, onnxruntime as ort
from PIL import Image
S=ort.InferenceSession('isnet.onnx'); nm=S.get_inputs()[0].name
def mask(im):
    x=np.asarray(im.resize((1024,1024),Image.LANCZOS)).astype('float32')/255-.5; p=S.run(None,{nm:x.transpose(2,0,1)[None]})[0][0,0]; p=(p-p.min())/(p.max()-p.min()); return np.asarray(Image.fromarray((p*255).astype('uint8')).resize(im.size,Image.LANCZOS)).astype(float)/255
def key(im):
    a=np.asarray(im).astype(float)/255; k=np.clip(1-(a[...,1]-a[...,0]-.02)/.14,0,1); h=k.shape[0]; k[225:,:46]=0; k[225:,462:]=0; return cv2.GaussianBlur(k,(3,3),0)
def cut(f,names,boxes,green):
    I=Image.open(f).convert('RGB')
    for n,(x0,x1,y0) in zip(names,boxes):
        im=I.crop((x0,y0,x1,830)); al=key(im) if n=='axolotl' else mask(im); A=np.asarray(im).astype(float)/255
        m=(al>.5).astype('uint8'); k,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+np.argmax(st[1:,4])).astype('uint8'); al*=cv2.dilate(m,np.ones((7,7)))
        al=np.clip((al-.25)/.6,0,1); core=cv2.erode(m,np.ones((9,9)))
        bg=np.median(A[:6].reshape(-1,3),0); far=cv2.dilate(m,np.ones((11,11)))==0
        B=np.array([np.median(A[y][far[y]],0) if far[y].sum()>8 else bg for y in range(A.shape[0])])
        c=np.clip((A-(1-al[...,None])*B[:,None])/np.maximum(al[...,None],.2),0,1); e=core==0
        if green: t=np.maximum(c[...,1]-np.maximum(c[...,0],c[...,2])*1.0,0); c[...,1]-=t*(t<.1)
        else: t=np.maximum(np.minimum(c[...,0],c[...,2])-c[...,1],0)*e; c[...,0]-=t*.9; c[...,2]-=t*.9
        q=Image.fromarray((np.dstack([c,al])*255).round().astype('uint8'),'RGBA'); b=Image.fromarray(((al>.3)*255).astype('uint8')).getbbox(); q=q.crop(b); r=400/max(q.size); q=q.resize((round(q.width*r),round(q.height*r)),Image.LANCZOS); q.save(f'doll-{n}.webp',quality=88); print(n,q.size)
cut('1.webp',['axolotl'],[(512,1028,225)],True)
cut('2.webp',['dino','dumpling','shark'],[(10,534,230),(524,1024,270),(1006,1520,220)],False)
cut('3.webp',['capy','hamster','bunny'],[(30,540,140),(540,1012,240),(985,1525,250)],False)
cut('4.webp',['monster','panda','pig'],[(20,552,225),(548,1012,240),(1012,1500,255)],True)
cut('5.webp',['cat','duck','penguin'],[(50,534,175),(522,1040,145),(1006,1500,190)],True)
N=['axolotl','dino','dumpling','shark','capy','hamster','bunny','monster','panda','pig','cat','duck','penguin']
o=Image.new('RGB',(2100,870),(120,100,160))
for i,n in enumerate(N): im=Image.open(f'doll-{n}.webp'); im.thumbnail((290,400)); o.paste(im,(5+i%7*300,20+i//7*430),im)
o.save('see.jpg')
