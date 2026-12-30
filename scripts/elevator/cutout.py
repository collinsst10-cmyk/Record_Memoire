"""심야 승강기 — 나란히 선 사람 그림을 한 명씩 오려 냄. 원본은 프로젝트 폴더 elevator/source/raw
  작업 폴더에서 실행: raw/*.webp · models/isnet.onnx(허깅페이스 isnet-general-use) → cut/*.png, 그다음 people.py"""
import onnxruntime as ort, numpy as np, sys
from PIL import Image
s=ort.InferenceSession('models/isnet.onnx',providers=['CPUExecutionProvider'])
i=s.get_inputs()[0]; print(i.shape,i.type)
def seg(im):
    x=np.asarray(im.convert('RGB').resize((1024,1024),Image.LANCZOS),np.float32)/255
    x=(x-.5).transpose(2,0,1)[None].astype(np.float16 if '16' in i.type else np.float32)
    y=s.run(None,{i.name:x})[0].astype(np.float32).squeeze()
    y=(y-y.min())/(y.max()-y.min())
    return Image.fromarray((np.clip(y,0,1)*255).astype('uint8')).resize(im.size,Image.LANCZOS)
B={'a':[(80,400),(395,725),(740,1080),(1095,1410),(1470,1800)],'b':[(200,497),(494,810),(815,1115),(1125,1460)],'c':[(85,362),(350,607),(604,889),(886,1108),(1105,1430)],'m':[(230,585),(585,915),(925,1275),(1290,1650)]}
for k,bs in B.items():
    im=Image.open(f'raw/{k}.webp').convert('RGB')
    for n,(l,r) in enumerate(bs):
        l2,r2=max(0,l-0),r
        c=im.crop((l2,90,r2,1140)); pad=Image.new('RGB',(1050,1050)); 
        big=im.crop((max(0,(l+r)//2-525),90,max(0,(l+r)//2-525)+1050,1140))
        off=l-max(0,(l+r)//2-525)
        a=seg(big).crop((off,0,off+r-l,1050))
        o=c.convert('RGBA'); o.putalpha(a); o.save(f'cut/{k}{n}.png')
im=Image.open('raw/spider.webp').convert('RGB'); o=im.convert('RGBA'); o.putalpha(seg(im)); o.save('cut/spider.png')
