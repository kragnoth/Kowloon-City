import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from names import fs
import numpy as np,cv2
from PIL import Image
from scipy import ndimage as nd
L=lambda i:np.asarray(Image.open(fs[i]).convert('RGB')).astype(np.float32)
fac,trim,prop,inte,wall=L(15),L(16),L(0),L(29),L(13)
# ---- 2048 atlas: facade 0,0 | interiors 1024,0 | props 0,1024 (1152x864) | lit windows 1152,1024
A=np.zeros((2048,2048,4),np.float32);A[...,3]=255
A[:1024,:1024,:3]=fac;A[:1024,1024:,:3]=inte
def key(a,bg,lo,hi):
    d=np.abs(a-bg).max(2);al=np.clip((d-lo)/(hi-lo),0,1);ok=al>.95;i=nd.distance_transform_edt(~ok,return_indices=True)[1];return np.where((al<.95)[...,None],a[i[0],i[1]],a),al
bg=np.median(prop.reshape(-1,3),0);c,al=key(prop,bg,12,30)
lab,_n=nd.label(al<.6);edge=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]);out=np.isin(lab,edge[edge>0])
yy,xx=np.mgrid[0:864,0:1152]
for x0,y0,x1,y1 in((94,500,500,622),(640,690,1080,844),(60,250,530,420),(630,155,1060,225),(636,250,830,325),(640,38,680,200),(780,38,810,180),(1030,38,1060,180),(376,115,480,216)):
    out|=(al<.5)&(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1)
for x0,y0,x1,y1 in((652,768,824,828),(738,724,792,768),(668,746,714,768),(962,768,1030,826),(1000,724,1030,768)):out[y0:y1,x0:x1]=0
al=np.where(nd.binary_dilation(out,iterations=2),al,1.);c=np.where((al>=1)[...,None],prop,c)
hole=nd.binary_opening(al<.5,iterations=1);al=np.where(nd.binary_dilation(hole,iterations=1)&(al<.9),0,al)
A[1024:1888,:1152,:3]=c;A[1024:1888,:1152,3]=al*255
rng=np.random.default_rng(2)
for k,(t,box) in enumerate(((0,(80,45,176,208)),(1,(66,40,192,218)),(2,(80,58,176,212)),(3,(66,52,188,198)),(4,(74,316-256,176,470-256)),(5,(74,316-256,176,440-256)),(12,(34,70,220,212)),(13,(34,80,222,200)))):
    a=fac[t//4*256:t//4*256+256,t%4*256:t%4*256+256].copy();l=a.mean(2);x0,y0,x1,y1=box
    b=np.zeros((256,256),bool);b[y0:y1,x0:x1]=1
    pane=b&(l<118)&(a[...,2]>a[...,0]-9);pane=nd.binary_opening(pane,iterations=1);m=cv2.GaussianBlur(pane.astype(np.float32),(0,0),.9)
    yy,xx=np.mgrid[0:256,0:256];g=1-.45*np.hypot((xx-(x0+x1)/2)/(x1-x0),(yy-(y0+(y1-y0)*.4))/(y1-y0))*1.6
    cur=.86+.14*np.sin(xx*.42);warm=np.array([255,196,104])*np.clip(g*(.8+l/260)*cur,.25,1.1)[...,None]
    sil=nd.gaussian_filter(((np.hypot((xx-x0-(x1-x0)*rng.uniform(.3,.7))/16,(yy-y1+rng.uniform(10,40))/34)<1)).astype(float),2.5)[...,None]*.6 if k in(0,2,5) else 0
    warm=warm*(1-sil);o=a*(1-m[...,None])+warm*m[...,None];o=cv2.resize(o.astype(np.float32),(224,224),interpolation=cv2.INTER_AREA)
    x,y=1152+(k%4)*224,1024+(k//4)*224;A[y:y+224,x:x+224,:3]=o
Image.fromarray(np.clip(A,0,255).astype(np.uint8),'RGBA').save('../game/city.webp',quality=86,method=6)
# ---- trims repeat sideways; grey behind railings, cables and tin becomes transparent
bg=np.median(trim[128:140].reshape(-1,3),0);c,al=key(trim,bg,9,24)
for a,b in((258,382),(642,768),(26,100)):al[a:b]=1
al[528:612]=1;al[790:876]=1;al[934:1006]=1
Image.fromarray(np.dstack([c,al*255]).clip(0,255).astype(np.uint8),'RGBA').save('../game/trims.webp',quality=86,method=6)
def seam(a,n=64):  # cross-fade so the tile wraps
    for ax in(0,1):
        a=np.moveaxis(a,ax,0);w=np.linspace(0,1,n).reshape(-1,1,1);h=len(a);t=a[:n]*w+a[h-n:]*(1-w);a=np.concatenate([t,a[n:h-n]]);a=np.moveaxis(a,0,ax)
    return a
w=cv2.resize(seam(wall).astype(np.float32),(512,512),interpolation=cv2.INTER_AREA)
l=w.mean(2,keepdims=True);w=l+(w-l)*.8;Image.fromarray(w.clip(0,255).astype(np.uint8)).save('../game/wall.webp',quality=86)
# wet paving made from the stained tile sheet and the cracked wall
g=cv2.resize(inte[514:1022,516:1022],(512,512)).astype(np.float32);gl=g.mean(2);w2=np.roll(w,(130,77),(0,1)).mean(2)
pav=np.clip((gl*.75+w2*.35-95)*.62+34,10,170);pav=np.stack([pav*.98,pav*1.0,pav*1.03],2)
n=lambda s:(lambda q:q/q.std())(nd.gaussian_filter(rng.normal(size=(512,512)),s,mode='wrap'))
pud=1/(1+np.exp(-(n(26)*1.0+n(9)*.35-(gl-gl.mean())/28-.35)*4))
Image.fromarray(np.dstack([pav*(1-.38*pud[...,None]),40+215*pud]).clip(0,255).astype(np.uint8),'RGBA').save('../game/ground.webp',quality=88,exact=True)
Image.fromarray(np.clip(A[...,:3]*(A[...,3:]/255)+np.array([255,0,255])*(1-A[...,3:]/255),0,255).astype(np.uint8)).resize((1024,1024)).save('a1.png')
t=np.asarray(Image.open('../game/trims.webp').convert('RGBA')).astype(float);Image.fromarray((t[...,:3]*t[...,3:]/255+np.array([255,0,255])*(1-t[...,3:]/255)).astype(np.uint8)).save('a2.png')
z=Image.new('RGB',(1536,768));z.paste(Image.open('a1.png').resize((768,768)),(0,0));z.paste(Image.open('a2.png').resize((768,768)),(768,0));z.save('a.png')
