# Builds one shared body mesh from eight Gemini front/side/back sets. Every build has the same vertices, so they can be blended.
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, json, cv2, os
OUT=os.environ.get('CITY_OUT','../game')
from prof import *
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
rng=np.random.default_rng(3)
SC=1.75/824; CX=432; CZ=440
P=lambda ox,y,sx:np.array([ox*SC,(1010-y)*SC,(CZ-sx)*SC])
X=np.array([1.,0,0]);Y=np.array([0,1.,0]);Z=np.array([0,0,1.])
norm=lambda v:np.asarray(v,float)/np.linalg.norm(v)
BN=['hips','spine','chest','neck','head','armL','foreL','handL','armR','foreR','handR','thighL','shinL','footL','thighR','shinR','footR']
PAR=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
BI={n:i for i,n in enumerate(BN)}
SLOT=dict(skin=0,shirt=1,pants=2,hair=3,shoes=4,jacket=5,hat=6)
BW,BH,GY=512,384,768   # per-build tile; shared art starts at GY
# rects: (x,y,w,h) inside a build tile, or on the full sheet for shared art
Rc=dict(head=(0,0,256,176),neck=(0,176,128,40),arm=(256,0,128,128),sleeve=(384,0,128,64),torso=(0,216,256,168),shorts=(256,216,128,168),leg=(384,216,128,168),foot=(384,64,64,64),finger=(448,64,32,64),palm=(256,128,64,64),ear=(320,128,48,64),
 hair=(0,GY,128,256),cloth=(128,GY,256,256),slv=(128,GY+18,256,238),leather=(384,GY,128,128),straw=(384,GY+128,128,128),knit=(512,GY,128,128),
 hcap=(928,GY,256,256),hpull=(1184,GY,256,256),btorso=(1440,GY,256,168),curl=(1440,GY+168,88,88),braid=(1528,GY+168,64,88),vest=(1696,GY,192,192),apron=(1888,GY,160,256),scarf=(1696,GY+192,128,64),web=(1824,GY+192,64,64),
 **{f'lock{i}':(640+48*i,GY,48,256) for i in range(6)})
class M:
    def __init__(s): s.V=[];s.N=[];s.UV=[];s.SI=[];s.SW=[];s.SL=[];s.TM=[];s.G={};s.grid={}
    def add(s,g,pos,uv,f,wf,slot,tm,mirror=False,nf=None,out=None):
        pos=np.asarray(pos,float);f=np.asarray(f)
        _,ix=np.unique(np.round(pos,7),axis=0,return_inverse=True);ix=ix.ravel()
        fn=np.cross(pos[f[:,1]]-pos[f[:,0]],pos[f[:,2]]-pos[f[:,0]]);acc=np.zeros((ix.max()+1,3));use=f[:nf];ufn=fn[:nf]
        for k in range(3): np.add.at(acc,ix[use[:,k]],ufn)
        if nf: # cap centres take the cap normal
            for a,q in zip(f[nf:],fn[nf:]): acc[ix[a[0]]]+=q
        n=acc[ix];n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        for m in((0,1) if mirror else (0,)):
            b=len(s.V);q=np.array([-1,1,1]) if m else np.ones(3)
            for p,nn,u in zip(pos,n,uv):
                w=sorted(wf(p).items(),key=lambda z:-z[1])[:4];t=sum(v for _,v in w)
                if m:w=[(k[:-1]+'R' if k[-1]=='L' else k,v) for k,v in w]
                s.V.append(p*q);s.N.append(nn*q);s.UV.append(u);s.SL.append(SLOT[slot]);s.TM.append(tm)
                s.SI.append([BI[k] for k,_ in w]+[0]*(4-len(w)));s.SW.append([v/t for _,v in w]+[0]*(4-len(w)))
            s.G.setdefault(g,[]).extend([[b+a[0],b+a[2],b+a[1]] if m else [b+i for i in a] for a in f.tolist()])
        return n
    def tube(s,g,name,G,C,rect,wf,slot,tm,mirror=False,cap=(1,1),closed=True,flip=False,post=None):
        """rings G[r][k] with centres C; the seam column is repeated"""
        G=np.asarray(G);C=np.asarray(C);R,K=G.shape[:2];G0=G
        if post:G=np.array([[post(p) for p in r] for r in G]);C=np.array([post(p) for p in C])
        d=np.r_[0,np.cumsum(np.maximum(np.linalg.norm(np.diff(G.mean(1),axis=0),axis=1),2e-3))];t=d/d[-1];x,y,w,h=rect
        uv=[[x+.5+(w-1)*j/(K-1),y+.5+(h-1)*t[i]] for i in range(R) for j in range(K)]
        f=[]
        for i in range(R-1):
            for j in range(K-1):
                a,b=i*K+j,(i+1)*K+j;f+=[[a,b,a+1],[a+1,b,b+1]]
        nf=len(f);pos=G.reshape(-1,3).tolist()
        for i,on in((0,cap[0]),(R-1,cap[1])):
            if not on:continue
            k=len(pos);pos.append(C[i]);uv.append([x+w/2,y+.5+(h-1)*t[i]])
            for j in range(K-1):a=i*K+j;f.append([k,a,a+1] if i==0 else [k,a+1,a])
        pos=np.array(pos);f=np.array(f);mid=pos[f[:nf]].mean(1);cen=np.repeat((C[:-1]+C[1:])/2,2*(K-1),0)
        fn=np.cross(pos[f[:nf,1]]-pos[f[:nf,0]],pos[f[:nf,2]]-pos[f[:nf,0]])
        if ((fn*(mid-cen)).sum()<0)!=flip:f=f[:,[0,2,1]]
        n=s.add(g,pos,uv,f,wf,slot,tm,mirror,nf if nf<len(f) else None)
        s.grid.setdefault(name,(G0,n[:R*K].reshape(R,K,3),t,rect))
    def loft(s,g,name,rings,sides,rect,wf,slot,tm,mirror=False,start=-np.pi/2,cap=(1,1),arc=None,flip=False,post=None):
        G=[];C=[];a=start+np.arange(sides+1)/sides*2*np.pi if arc is None or np.ndim(arc[0]) else np.linspace(*arc,sides+1)
        for ri,(c,U,W,ru,rp,rm,e) in enumerate(rings):
            if arc is not None and np.ndim(arc[0]):a=np.linspace(*arc[ri],sides+1)
            ca,sa=np.cos(a),np.sin(a);x=np.sign(ca)*abs(ca)**(2/e)*ru;y=np.sign(sa)*abs(sa)**(2/e);y=y*np.where(y>0,rp,rm)
            q=c+x[:,None]*U+y[:,None]*W
            if arc is None:q[-1]=q[0]
            G.append(q);C.append(c)
        s.tube(g,name,G,C,rect,wf,slot,tm,mirror,cap if arc is None else (0,0),flip=flip,post=post)
DN={};DNI=[0]
def dn(R,gap):
    """add rings where neighbours are more than gap px apart, on a smooth curve through the given ones"""
    from scipy.interpolate import PchipInterpolator as PI
    a=np.array([np.r_[c,U,W,[ru,rp,rm,e]] for c,U,W,ru,rp,rm,e in R]);k=np.arange(len(R));t=[0.];cnt=DN.setdefault(DNI[0],[max(1,int(np.ceil(np.linalg.norm(a[i+1,:3]-a[i,:3])/SC/gap-.25))) for i in range(len(R)-1)]);DNI[0]+=1   # same count for every build
    for i in range(len(R)-1):
        n=cnt[i];t+=[i+j/n for j in range(1,n+1)]
    q=PI(k,a)(t);return [(v[:3],v[3:6],v[6:9],*v[9:]) for v in q]
def bands(js):
    def f(p):
        y=1010-p[1]/SC;o={};rem=1.
        for b,lim,sf in js[:-1]:t=ss(lim-sf,lim+sf,y);o[b]=o.get(b,0)+rem*(1-t);rem*=t
        o[js[-1][0]]=o.get(js[-1][0],0)+rem;return {k:v for k,v in o.items() if v>1e-3} or {js[-1][0]:1}
    return f
# the sheets are close to each other, so each sex and build is pushed a little further in the same space for body, clothes, hair and joints
#            shoulder chest waist hip thigh | bust, depth at chest and waist, hands and feet, arms, jaw, brow and chin
SHAPE=[dict(d=(4,2,0,-4,-2),b=0,z=(1.02,.97),h=1.04,a=1.0,j=1.05,c=1.5),dict(d=(8,5,2,-3,-1),b=0,z=(1.05,1.),h=1.06,a=1.05,j=1.06,c=1.8),
 dict(d=(15,11,3,-3,0),b=0,z=(1.10,1.01),h=1.09,a=1.13,j=1.08,c=2.2),dict(d=(10,8,11,3,2),b=0,z=(1.07,1.13),h=1.09,a=1.10,j=1.10,c=1.8),
 dict(d=(-9,-6,-9,4,2),b=7,z=(.94,.90),h=.90,a=.90,j=.93,c=-.8),dict(d=(-7,-4,-9,6,4),b=9,z=(.96,.93),h=.92,a=.94,j=.93,c=-.8),
 dict(d=(-7,-4,-10,9,6),b=12,z=(.97,.95),h=.93,a=.98,j=.94,c=-.8),dict(d=(-3,0,1,7,5),b=11,z=(1.,1.04),h=.95,a=1.04,j=.96,c=-.6)]
def reshape(m,J,si,fo):
    S=SHAPE[si];ds=S['d']
    def warp(p,hd):
        x,y,z=p[:,0]/SC,1010-p[:,1]/SC,CZ-p[:,2]/SC;u=np.abs(x);sg=np.sign(x);x0,z0=u.copy(),z.copy()
        body=ss(304,314,y)*(1-hd);arm=body*ss(72,104,u)*(1-ss(395,420,y))
        d=np.interp(y,[304,318,382,412,505,600,665,775],[0,ds[0],ds[0],ds[1],ds[2],ds[3],ds[4],0]);d=d*(1-arm)+ds[0]*arm;u=u+d*np.minimum(1,x0/62)*(1-hd)
        # depth of the trunk
        k=np.interp(y,[312,390,430,505,570,660],[1,S['z'][0],S['z'][0],S['z'][1],1,1]);t=1-arm;z=z+(446-z)*(1-k)*t*(1-hd)
        if S['b']:
            fr=ss(446,412,z0);v=np.where(y<410,np.exp(-((y-410)/31)**2),np.exp(-((y-410)/24)**2));z=z-S['b']*fr*v*np.exp(-((x0-27)/25)**2)*(1-arm)*(1-hd)
        # arms, hands, feet
        if True:
            a=arm*(1+(S['a']-1)*ss(90,140,x0)-1);cy=np.interp(x0,[60,190,310],[347,347,341]);hk=ss(298,314,x0)*arm;q=a*(1-hk)+(S['h']-1)*hk
            y=y+(y-cy)*q;z=z+(z-446)*q;u=u+np.maximum(0,x0-304)*(S['h']-1)*hk
            f=ss(938,964,y);u=u+(x0-fo)*(S['h']-1)*f;z=z+(z-464)*(S['h']-1)*f
        # jaw width, chin and brow
        jw=0*y;u=u+x0*(S['j']-1)*jw;fr=ss(436,414,z0)*hd*(1-ss(26,40,x0));z=z-0*S['c']*fr*(np.exp(-((y-293)/7)**2)+.9*np.exp(-((y-234)/5)**2))
        return np.stack([sg*u*SC,(1010-y)*SC,(CZ-z)*SC],1)
    V=np.array(m.V);N=np.array(m.N);W_=np.array(m.SW);h=(W_*(np.array(m.SI)==BI['head'])).sum(1);e=1e-4;V2=warp(V,h)
    Jm=np.stack([(warp(V+np.eye(3)[k]*e,h)-warp(V-np.eye(3)[k]*e,h))/(2*e) for k in range(3)],2);on=V[:,0]==0;Jm[on,0]=[1,0,0]
    n=np.linalg.solve(np.transpose(Jm,(0,2,1)),N[...,None])[...,0];n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;m.V=list(V2);m.N=list(n)
    for k in J:J[k]=warp(np.array([J[k]]),np.array([1. if k=='head' else 0.]))[0]
FORM=dict(torso=('shirt','bshirt','jacket','coat','vest','apron'),sleeve=('ssleeve','sleeves','jsleeves'),leg=('trousers','shorts'),skin=('arm','leg','base'),low=('skirt',))
def sculpt(m,si,fo):
    """anatomy and cloth folds: every vertex moves along its own normal, then the normals are rebuilt"""
    fem=si>=4;V=np.array(m.V);N=np.array(m.N);b=[.6,.8,1.,.9,.5,.6,.7,.8][si]
    for g,F in list(m.G.items()):
        if g[:2]=='h_' or g[:3]=='hat' or g in('head','ears','beard','sandals','feet'):continue
        F=np.array(F);ix=np.unique(F);n=rn(V,F);X_,y,z=m.V0[ix].T;x=np.abs(X_);nn=n[ix];fr=ss(-.15,.35,nn[:,2]);bk=1-fr;d=np.zeros(len(ix));e=lambda a,c,w:np.exp(-((a-c)/w)**2)
        def ridge(p,q,w,a,X=None,Y_=None):
            """a fold: a crest with a shallow valley below it, fading at both ends"""
            X=X_ if X is None else X;Y_=y if Y_ is None else Y_;p=np.array(p,float);q=np.array(q,float);v=q-p;l=np.linalg.norm(v);v/=l;t=((X-p[0])*v[0]+(Y_-p[1])*v[1])/l;s_=(X-p[0])*-v[1]+(Y_-p[1])*v[0];c=ss(-.12,.18,t)*ss(1.12,.75,t);return a*c*(e(s_,0,w)-.65*e(np.abs(s_),w*1.7,w))
        if g in FORM['torso']:
            k=dict(shirt=1,bshirt=1,jacket=.9,coat=.9,vest=.9,apron=.6)[g];cl=dict(shirt=1.,bshirt=.9,jacket=1.35,coat=1.35,vest=.35,apron=.8)[g];tr=x<78
            if not fem:d+=fr*k*b*(3.4*e(x,28,20)*e(y,388,20)-1.6*e(y,418,8)*(x<56)-1.5*e(x,0,7)*e(y,388,26))
            else:d+=fr*k*(-1.4*e(x,0,9)*e(y,408,16)-1.0*e(y,436,9)*(x<50))
            d+=fr*k*1.3*e(y,321-.10*x,4)*ss(4,14,x)*ss(62,48,x)
            d+=bk*k*(2.4*b*e(x,29,15)*e(y,372,24)-2.6*e(x,0,9)*ss(335,365,y)*(1-ss(560,590,y))+1.*e(x,14,8)*e(y,480,50))
            if g!='apron':
                d+=fr*cl*(ridge((60,376),(20,424),5,2.0)+ridge((-62,372),(-26,410),5,1.8)+ridge((-60,512),(-14,540),5.5,2.2)+ridge((62,524),(20,552),5.5,2.3)+ridge((-52,556),(6,572),5,2.0)+ridge((50,484),(24,502),5,1.2))*tr
                d+=bk*cl*(ridge((58,468),(12,500),6,2.)+ridge((-58,500),(-6,526),6,2.2)+ridge((54,536),(-8,560),6,2.2)+ridge((-60,380),(-30,430),6,1.6)+ridge((60,384),(34,420),6,1.3))*tr
                d+=(1.2*ss(570,590,y) if g in('shirt','bshirt') else 0)+cl*1.4*np.cos(np.arctan2(X_,446-z)*7+.6)*ss(540,590,y)*(y<600)
            if g=='coat':d+=2.6*np.cos(np.arctan2(X_,446-z)*6+1)*ss(600,800,y)+bk*4*(1+fem*.4)*e(x,28,20)*e(y,612,24)
            if g=='jacket':d+=3.*ss(560,590,y)
            if g=='apron':d+=2.6*np.cos(X_/9.+.7)*ss(522,560,y)+1.6*np.cos(X_/5.5)*e(y,526,12)+(y>690)*1.2*np.sin(X_/12)
        elif g in FORM['sleeve']:
            up=ss(-.2,.6,nn[:,1]);inn=ss(-.3,.5,nn[:,2]);w_=dict(ssleeve=1,sleeves=1,jsleeves=1.3)[g]
            d+=(1.5*b+.2)*e(x,90,17)*np.maximum(up,.35)*(1.2 if not fem else .7)
            d+=w_*(1.2*np.cos((x-76+(z-446)*.5)*.42)*e(x,74,13)*(1-up))
            if g!='ssleeve':
                d+=w_*2.0*np.cos((x-198+(y-347)*.35)*2*np.pi/25)*e(x,198,30)*(.35+.65*inn)+w_*1.3*e(x,199,10)*(1-inn)+w_*1.5*np.cos((x-284-(z-446)*.3)*2*np.pi/24)*ss(246,272,x)*(x<297)+w_*1.*np.cos((x-140+(z-446)*.6)*2*np.pi/30)*e(x,142,20)
            else:d+=1.1*np.cos(np.arctan2(y-347,z-446)*4)*ss(118,146,x)
        elif g in FORM['leg']:
            d+=-3.2*ss(606,594,y)+bk*(3.4+1.6*fem)*e(x,30,17)*e(y,618,20)+1.2*b*fr*e(y,680,40)*e(x,36,16)
            if g=='trousers':
                cx=x-(34+(fo-34)*ss(600,900,y))
                d+=fr*(ridge((14,604),(52,628),5.5,2.2,x)+ridge((16,624),(56,656),6,2.0,x)+ridge((22,650),(50,684),6,1.3,x))
                d+=fr*(2.6*e(y,768,15)-1.6*e(y,798,9)+ridge((x.min(),806),(80,790),6,1.4,x))+bk*2.3*np.cos((y-776+cx*.4)*2*np.pi/27)*e(y,778,28)
                d+=2.3*np.cos((y-944+cx*.35*np.sign(X_))*2*np.pi/30)*ss(890,930,y)*(y<969)*(.6+.4*fr)+bk*1.6*e(y,838,34)
                d+=.9*(np.abs(cx)<3.5)*fr*ss(650,700,y)
            else:d+=1.5*np.cos(np.arctan2(x-40,446-z)*5)*ss(690,745,y)+fr*(ridge((14,604),(52,628),5.5,1.8,x)+ridge((16,628),(56,662),6,1.6,x))
        elif g=='skirt':d+=bk*4.6*e(x,30,18)*e(y,612,24)+fr*(ridge((-40,590),(0,612),6,1.4)+ridge((42,594),(8,622),6,1.3))+1.4*np.cos(np.arctan2(X_,446-z)*6)*ss(690,800,y)
        elif g in('arm','leg','base'):
            up=ss(-.2,.7,nn[:,1]);kb=b*(1.25 if not fem else .7)
            if g=='arm':d+=kb*(2.2*e(x,164,16)*fr+1.6*e(x,160,18)*bk)+(1.6+kb)*e(x,226,17)*(.5+.5*up)-1.3*e(x,186,8)*fr+1.9*e(x,198,7)*bk-1.2*e(x,290,14)*(.4+.6*up)
            elif g=='leg':
                cx=x-fo;d+=fr*(3.0*e(y,770,13)*e(cx,0,12)-1.7*e(y,792,8)+1.5*kb*e(y,735,16)*e(np.abs(cx),11,8))+bk*(4.2*(.7+.3*kb)*e(y,824,30)-1.8*e(y,775,12)-1.8*e(y,925,24))+2.1*e(y,955,8)*e(np.abs(cx),16,8)-1.*e(y,915,30)*(1-fr)*(1-bk)
            else:
                hnd=x>294;nk=(x<60)&(y<340)&(y>250);kn=np.minimum.reduce([np.abs(z-(446-c)) for c in(16,5.6,-5,-15.5)])
                d+=hnd*(1.7*e(x,351,5)*ss(3.4,0,kn)*up-.9*e(x,351,7)*ss(2.5,5,kn)*up+1.8*e(x,326,12)*e(z,433,9)*(1-up)-1.2*e(x,336,12)*e(z,447,8)*(1-up))
                ln_=(y-262)/(314-262);cxn=33-29*ln_;d+=nk*fr*((1.9 if not fem else 1.2)*e(x,cxn,5.5)*ss(268,280,y)-1.6*e(x,0,6)*ss(300,316,y)+(2.4 if not fem else .3)*e(x,0,5)*e(y,297,6)+1.8*e(y,322,4)*ss(5,12,x))+nk*bk*(-.9*e(x,0,6)+.8*e(x,12,7))
        elif g=='shoes':
            sx=z;d+=(y>960)*(1.6*e(sx,388,10)*(nn[:,1]>.2)-1.4*e(sx,410,8)*(nn[:,1]>.2)+1.6*e(y,1006,4)*(np.abs(nn[:,1])<.75)+1.2*e(sx,430,9)*(nn[:,1]>.2))
        if g=='bshirt':d=np.where((ix>=m.col[0])&(ix<m.col[1]),1.2*ss(318,330,y),d*ss(322,350,y))   # the collar lies flat
        V[ix]+=nn*d[:,None]*SC;n=rn(V,F);N[ix]=n[ix]
    m.V=list(V);m.N=list(N)
def rn(V,F):
    """smooth normals for one group, welded by position"""
    F=np.asarray(F);_,ix=np.unique(np.round(V,6),axis=0,return_inverse=True);ix=ix.ravel();a=np.zeros((ix.max()+1,3));q=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3):np.add.at(a,ix[F[:,k]],q)
    n=a[ix];return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def build(si):
    f,sd,bk=[img(i) for i in SETS[si]];m=M();fem=si>=4;DNI[0]=0
    L,_=edges(f,250,614);A,_=edges(sd,350,560);_,B=edges(sd,380,560)
    sm=lambda v,y,k=4:float(np.nanmedian(v[int(y)-k:int(y)+k+1]))
    W=lambda y,k=4:CX-sm(L,y,k)
    # column heights of the arm
    bgc=np.median(f[60:160],0);d=np.abs(f-bgc).max(2)>14;d=nd.binary_opening(d,np.ones((3,3)))
    def col(ox):
        x=int(CX-ox);r=np.where(d[295:392,x-1:x+2].any(1))[0];return 295+r[0],295+r[-1]
    def armc(ox):
        c=[col(ox+k) for k in(-4,0,4)];a,b=np.median(c,0);return (a+b)/2,(b-a)/2
    J=dict(hips=P(0,590,440),spine=P(0,525,440),chest=P(0,440,440),neck=P(0,318,452),head=P(0,284,448),armL=P(70,349,446),foreL=P(197,347,446),handL=P(306,341,446),thighL=P(44,612,440),shinL=P(56,772,446),footL=P(64,962,464))
    for n in('arm','fore','hand','thigh','shin','foot'):J[n+'R']=J[n+'L']*[-1,1,1]
    # ---- torso
    w4=W(414);top=[(306,35,416,476),(312,50,410,484),(321,63,403,491),(333,w4*.88,396,498),(354,w4*.95,389,502),(384,w4*.98,384,505),(407,w4,384,505)]
    fr=np.interp;ya=[430,455,480,510,540,565,584];aa=np.array([sm(A,y,6) for y in ya]);aa=nd.gaussian_filter1d(np.clip(aa,360,392),1.);bb=nd.gaussian_filter1d([sm(B,y,6) for y in ya],.7)
    ww=nd.gaussian_filter1d([W(y,6) for y in ya],.6)
    T=[(y,h,a,b) for y,h,a,b in top]
    for i in range(3,7):T[i]=(T[i][0],T[i][1],float(np.interp(T[i][0],[322,430],[403,aa[0]])),float(np.interp(T[i][0],[322,430],[491,bb[0]])))
    T+=[(y,h,a,b) for y,h,a,b in zip(ya,ww,aa,bb)]+[(582,ww[-1]*.9,aa[-1]+8,bb[-1]-8)]
    hr=lambda y,h,a,b,e=2.3,ox=0,g=0:(P(ox,y,(a+b)/2),X,Z,(h+g)*SC,((b-a)/2+g)*SC,((b-a)/2+g)*SC,e)
    tb=bands([('chest',455,45),('spine',545,35),('hips',0,0)])
    TS=T[:-2]+[(595,T[-2][1]+7,T[-2][2]-6.5,T[-2][3]+6.5),(586,ww[-1]*.9,aa[-1]+8,bb[-1]-8)]
    m.loft('shirt','torso',dn([hr(*r) for r in TS],21),20,Rc['torso'],tb,'shirt',0)
    m.T=T
    m.loft('bshirt','btorso',dn([hr(*r) for r in TS],21),20,Rc['btorso'],tb,'shirt',2)
    # ---- neck and head
    ne=lambda p:{'head':1-ss(270,300,1010-p[1]/SC),'neck':ss(270,300,1010-p[1]/SC)*(1-ss(306,330,1010-p[1]/SC)),'chest':ss(306,330,1010-p[1]/SC)+1e-6}
    nw=W(290)*(.88 if fem else 1.09);nz=-2.5 if fem else 1.5;T[0]=(306,max(35,nw+7),416,476)
    m.loft('base','neck',[hr(258,nw-3,424-nz,466+nz,2),hr(280,nw-1,424-nz,470+nz,2),hr(300,nw+2,419-nz,474+nz,2),hr(309,nw+5,417,479,2),hr(318,nw+12,416,484,2),hr(334,nw+26,412,488,2)],16,Rc['neck'],ne,'skin',0)
    sw,sc_f,sb,_=skull(int(fem));wy=np.arange(186,302,1.);wh=sw(wy);ck=sc_f;bkf=sb   # one skull for each sex, so hair and hats fit every face
    def hs(a,y,g=0.):
        """head surface at angle a (0 = face) and sheet row y"""
        w=float(np.interp(y,wy,wh));c=float(ck(y));b=float(bkf(y));cz=c*.5+b*.5 if y<270 else c*.45+b*.55;sa,ca=np.sin(a),np.cos(a)
        x=np.sign(sa)*abs(sa)**.86*w;dz=(cz-c) if ca>0 else (b-cz);z=cz-np.sign(ca)*abs(ca)**.92*dz
        q=P(x,y,z)
        if g:
            o=np.array([x/w*1.0,np.clip((225-y)/42,-.1,1.4),(cz-z)/40.]);q=q+norm(o)*g*SC
        return q
    hd=lambda p:{'head':1}
    hq,hmo,hn=head({'sex':int(fem)});b=len(m.V);m.h0=b;pq=np.stack([hq[:,0],1010-hq[:,1],CZ-hq[:,2]],1)*SC
    uvh=np.vstack([TP['uv'],np.stack([128+TP['rc'][BI_,1]*11.5,8+BC_*116],1)])
    for i in range(len(pq)):
        bd=i>=TP['n'];m.V.append(pq[i]);m.N.append(hn[i]);m.UV.append(uvh[i]);m.SL.append(3 if bd else 0);m.TM.append(2 if bd else [1,3,4][TP['k'][i]]);m.SI.append([BI['head'],0,0,0]);m.SW.append([1.,0,0,0])
    m.G['head']=(TP['tri'][:,[0,1,2]]+b).tolist();m.G['ears']=(TP['ear']+b).tolist();m.G['beard']=(BT_+b+TP['n']).tolist();m.nh=len(pq)
    # ---- arms
    aw=lambda p:(lambda x:{'chest':1-ss(54,96,x)+1e-6,'armL':ss(54,96,x)*(1-ss(178,216,x)),'foreL':ss(178,216,x)*(1-ss(290,314,x)),'handL':ss(178,216,x)*ss(290,314,x)+1e-6})(p[0]/SC)
    c0,r0=armc(112);c1,r1=armc(136);r1=min(r1,30);sl=[(46,346,20),(56,347,28),(68,347,min(32,r0+3)),(80,348,min(33,r0+3)),(94,349,min(32,r0+1)),(118,c0+1,r0-1),(146,c1,r1),(145,c1,r1-5)]
    ring=lambda o,y,r,g=0:(P(o,y,446),Z,Y,(r+g)*.96*SC,(r+g)*SC,(r+g)*SC,2)
    m.loft('ssleeve','sleeve',[ring(*q) for q in sl],12,Rc['sleeve'],aw,'shirt',0,True)
    ar=[]
    for o in(134,152,174,190,204,222,246,270,292,306):
        c,r=armc(max(o,160)) ;ar.append((o,c,r*(.97 if o>150 else .9)))
    rs=nd.gaussian_filter1d([q[2] for q in ar],.7,mode='nearest');cs=nd.gaussian_filter1d([q[1] for q in ar],.7,mode='nearest');ar=[(a[0],c,r) for a,c,r in zip(ar,cs,rs)]
    m.loft('arm','arm',[ring(*q) for q in ar],10,Rc['arm'],aw,'skin',0,True)
    ls=[(140,ar[0][1],ar[0][2],4)]+[(o,c,r,4.5) for o,c,r in ar[1:8]]+[(298,ar[8][1],ar[8][2],5.5),(297,ar[8][1],ar[8][2],1)]
    for g,sl_,ex in(('sleeves','shirt',0),('jsleeves','jacket',4)):
        q=[ring(o,c,r,e+ex) for o,c,r,e in ls]
        q=[ring(o,y,r-[0,2,5,7,6,3][i],ex) for i,(o,y,r) in enumerate(sl[:6])]+q
        m.loft(g,g,dn(q[:-1],16)+[q[-1]],10,Rc['slv'],aw,sl_,2,True)
    wy_=ar[-1][1];hw=lambda p:{'handL':1};k=.92 if fem else 1.
    m.loft('base','palm',[(P(x,y,446),Z,Y,rz*SC*k,ry*SC*k,ry*SC*k,2.4) for x,y,ry,rz in((296,wy_,8,9.5),(309,wy_,9.6,13),(322,wy_,10.5,18),(338,wy_,10,21.5),(350,wy_+.5,9.4,22),(360,wy_+1,7.4,21))],10,Rc['palm'],hw,'skin',0,True)
    for zo,l,cu in((16,36,.30),(5.6,43,.36),(-5,40,.44),(-15.5,32,.54)):
        x0=354*SC;yb=(1010-wy_-2)*SC;L_=l*SC
        def bend(p,cu=cu,L_=L_,x0=x0,yb=yb):
            t=max(0,(p[0]-x0)/L_);an=cu*(.35+1.35*min(t,1));k_=np.linspace(0,min(t,1),9);k_=(k_[1:]+k_[:-1])/2;q=cu*(.35+2.1*k_);h=p[1]-yb
            if t<=0:return p
            return np.array([x0+np.cos(q).mean()*t*L_+h*np.sin(an),yb-np.sin(q).mean()*t*L_+h*np.cos(an),p[2]*1.])
        m.loft('base','finger',[(P(x,y,446-zo*k),Z,Y,r*SC*.86*k,r*SC*k,r*SC*k,2) for x,y,r in((354,wy_+1,6.5),(354+l*.24,wy_+1.6,5.4),(354+l*.44,wy_+1.7,6.3),(354+l*.72,wy_+2,5.1),(354+l,wy_+2,3.4))],5,Rc['finger'],hw,'skin',0,True,post=bend)
    td=norm([.80,-.42,.46]);tu=norm(np.cross(Y,td));tv=np.cross(td,tu);t0=P(320,wy_+3,433);td2=norm([.93,-.40,.10])
    m.loft('base','finger',[(t0+(td*min(l,17)+td2*max(0,l-17))*SC*k,tu,tv,r*SC*k,r*SC*k,r*SC*k,2) for l,r in((0,8),(10,6.6),(18,7.4),(35,4.2))],5,Rc['finger'],hw,'skin',0,True)
    # ---- shorts, legs, trousers
    def lw(p):
        y=1010-p[1]/SC;a=1-ss(578,612,y);t=ss(748,794,y);r=1-a;return {'hips':a+1e-6,'thighL':r*(1-t),'shinL':r*t}
    hw0=lambda y:float(np.interp(y,[590,640,690,745],nd.gaussian_filter1d([W(590,8),W(640,10),W(690,10),W(738,6)],.6)))
    az=lambda y:float(np.interp(y,[584,640,690,745],[aa[-1]+3,min(sm(A,640,8),394),min(sm(A,690,8),398),min(sm(A,740,6),402)]));bz=lambda y:float(np.interp(y,[584,610,640,690,745],[bb[-1]-3,sm(B,608,5),sm(B,640,6),sm(B,690,6),sm(B,738,6)]))
    sh=[]
    for y in(572,600,630,660,692,722,747):
        o=min(hw0(y),ww[-1]-2) if y<590 else min(hw0(y),ww[-1]+3) if y<620 else hw0(y);i=float(np.interp(y,[572,630,660,747],[-6,-2,4,14]));e_=5 if y==572 else 0;o-=e_;sh.append((y,(o-i)/2,az(y)+e_,bz(y)-e_,2.3,(o+i)/2))
    lo=sh[-1]
    m.loft('shorts','shorts',[hr(*q) for q in sh]+[hr(745,lo[1]-6,lo[2]+7,lo[3]-7,2.2,lo[5])],12,Rc['shorts'],lw,'pants',0,True)
    pel=lambda p:{'hips':1};m.loft('pelvis','pel',[hr(560,ww[-1]-8,aa[-1]+8,bb[-1]-8),hr(610,ww[-1]-10,aa[-1]+8,bb[-1]-4),hr(640,30,400,480),hr(652,10,425,460)],12,Rc['cloth'],pel,'pants',2)
    # bare leg: inner edge from the skin mask
    q=nd.binary_opening(np.abs(f-bgc).max(2)>16,iterations=1)
    def inner(y):
        v=[]
        for yy in range(int(y)-4,int(y)+5):
            r=np.where(q[yy,300:425])[0]
            if len(r):v.append(CX-(300+r[-1]))
        return float(np.median(v))
    lg=[]
    for y in(725,760,782,806,835,865,895,925,948):
        yy=max(y,758);o=W(yy);i=max(inner(yy),12);lg.append((y,(o-i)/2,sm(A,yy,4),sm(B,yy,4),2.1,(o+i)/2))
    ak=lg[-1];fo=ak[5]
    def lw2(p):
        w=lw(p);y=1010-p[1]/SC;t=ss(944,972,y);s_=w.get('shinL',0);w['shinL']=s_*(1-t);w['footL']=s_*t+1e-6;return w
    m.loft('leg','leg',dn([hr(*r) for r in lg],22)+[hr(968,16,448,486,2.1,fo),hr(978,17,446,487,2.1,fo)],10,Rc['leg'],lw2,'skin',0,True)
    tr=[q for q in sh if q[0]<740]
    for y,h,a,b,e,o in lg[1:]+[(972,24,436,492,2.2,fo)]:
        t=(y-747)/225;tr.append((y,max(h+3.5,lo[1]+(27-lo[1])*t),min(a-3.5,lo[2]+3+(430-lo[2])*t),max(b+3.5,lo[3]-3+(499-lo[3])*t),2.2,o))
    tr.append((970,20,440,488,2.1,fo))
    m.loft('trousers','trousers',dn([hr(*r) for r in tr[:-1]],28)+[hr(*tr[-1])],12,Rc['cloth'],lw2,'pants',2,True)
    # ---- feet and shoes: rings run heel to toe
    fw=lambda p:{'footL':1}
    def feet(g,name,rect,slot,tm,e,rows):
        R=[]
        for sx,o,hwid,yt,yb in rows:R.append((P(fo+o,(yt+yb)/2,sx),X,Y,(hwid+e)*SC,((yb-yt)/2+e*.7)*SC,((yb-yt)/2+e*.35)*SC,2.7))
        m.loft(g,name,R,10,rect,fw,slot,tm,True)
    fs_=.94 if fem else 1.;rows=[(489,0,9,984,1006),(481,0,16,966,1009),(464,1,18,958,1010),(446,3,19,960,1010),(428,5,22,975,1009),(408,8,25.5,986,1009),(392,9,25,993,1009),(376,8,19,998,1009),(369,7,11,1002,1008)]
    rows=[(464+(a-464)*fs_,b,c*fs_,d_,e) for a,b,c,d_,e in rows]
    feet('feet','foot',Rc['foot'],'skin',0,0,rows);feet('shoes','shoes',Rc['leather'],'shoes',2,3.5,rows)
    m.loft('shoes','shoeleg',[hr(938,18,444,486,2.1,fo),hr(955,19,443,488,2.1,fo),hr(975,20,440,490,2.1,fo)],10,Rc['leather'],lw2,'shoes',2,True)
    # ---- open jacket and long coat
    def cw(p):
        w=tb(p);y=1010-p[1]/SC;k_=.95*ss(560,690,y);l=ss(-40,40,p[0]/SC)
        if k_>0:w={a:v*(1-k_) for a,v in w.items()};w['thighL']=k_*l+1e-6;w['thighR']=k_*(1-l)+1e-6
        return w
    arc=(np.pi/2+.42,np.pi/2+2*np.pi-.42);ej=6
    jt=[hr(308,40,414,482,2.3,0,ej-2)]+[hr(*T[i][:4],2.3,0,ej+(4 if i==12 else 0)) for i in range(1,13)]
    jk=jt+[hr(598,ww[-1]+4,aa[-1]-3,max(bb[-1]+5,bz(598)+4),2.3,0,ej+3)]
    ct=jt+[hr(620,ww[-1]+5,aa[-1]-2,max(bb[-1]+7,bz(620)+6),2.3,0,ej+5),hr(650,max(ww[-1]+8,W(650,8)+3),aa[-1]-4,max(bb[-1]+11,bz(640)+12),2.3,0,ej+4),hr(690,max(ww[-1]+12,W(690,8)+4),aa[-1]-6,max(bb[-1]+14,bz(690)+14),2.3,0,ej+5),hr(745,max(ww[-1]+17,W(738,8)+6),aa[-1]-9,bb[-1]+17,2.3,0,ej+6),hr(805,ww[-1]+23,aa[-1]-11,bb[-1]+20,2.3,0,ej+7)]
    for g,r_ in(('jacket',jk),('coat',ct)):m.loft(g,g,dn(r_,32),16,Rc['cloth'],cw,'jacket',2,arc=arc)
    # ---- hair: shells grown off the head surface. e(a) is the lower edge, a in degrees from the face
    aa_=np.linspace(0,360,19);b_=lambda a:abs(((a+180)%360)-180)
    def shell(g,edge,th,nv=6,slot='hair',rect='hair',flare=0,wf=hd,clamp=268):
        G=[];C=[]
        for v in np.linspace(0,1,nv):
            r=[]
            for ka,a in enumerate(aa_):
                e=edge(b_(a))+(5.5 if ka%2 and slot=='hair' else 0);y=186+(e-186)*v**1.25 if v>0 else 186;ya_=min(y,clamp);q=hs(np.radians(a),max(ya_,187.),th*(1 if v<.99 else .45)+flare*max(0,v-.4))
                if v==0:q=hs(np.radians(a),187.,0)*[.2,1,0]+[0,th*SC*1.25,P(0,0,436)[2]]
                if y>clamp:q=q-[0,(y-clamp)*SC,0]
                r.append(q)
            r[-1]=r[0];G.append(r);C.append(P(0,min(220,186+(230-186)*v),436))
        m.tube(g,g,G,C,Rc[rect],wf,slot,2,cap=(0,0))
    I=np.interp
#H0
    # ---- hair: a close cap that hides the scalp, then tapered locks laid along the same flow lines
    rh=np.random.default_rng(11);O_=P(0,238,440)
    gd=np.array([hs(np.radians(a),y) for a in range(0,360,6) for y in [186.2,187]+list(np.arange(188,301,3.))])-O_;gr=np.linalg.norm(gd,axis=1);kd=cKDTree(gd/gr[:,None])
    def rad(d):q,i=kd.query(d,k=5);w=1/(q+.02)**2;return (gr[i]*w).sum(-1)/w.sum(-1)
    dr=lambda a,y:norm(hs(np.radians(a%360),y)-O_)
    def slerp(a,b,t):
        w=np.arccos(np.clip(a@b,-1,1));return a if w<1e-3 else (np.sin((1-t)*w)*a+np.sin(t*w)*b)/np.sin(w)
    def keep_out(p,side,mg=11):
        """slide a hanging point in front of or behind the neck and torso"""
        y=1010-p[1]/SC
        if y<264:return p
        w,a,b=[I(y,[264,292,306]+[r[0] for r in T[1:-1]],q+[r[k] for r in T[1:-1]]) for k,q in((1,[W(290)-3,W(290),36]),(2,[430,424,416]),(3,[468,471,476]))];x=abs(p[0])/SC/(w+mg*.7)
        if x>=1:return p
        need=((b-a)/2+mg)*(1-x**2.3)**(1/2.3)*SC;cz=(CZ-(a+b)/2)*SC;return np.array([p[0],p[1],max(p[2],cz+need) if side>0 else min(p[2],cz-need)])
    lwf=lambda p:(lambda t:{'head':1-t,'neck':t*(1-ss(300,350,1010-p[1]/SC)),'chest':t*ss(300,350,1010-p[1]/SC)+1e-6})(ss(275,320,1010-p[1]/SC))
    class Flow:
        """start(az) -> direction at the parting or crown; edge: hairline table az -> sheet row (signed az)"""
        def __init__(s,start,tab,over=0):s.st=start;s.tab=tab;s.ov=over
        def e(s,az):
            z=((az+180)%360)-180;t=s.tab
            return dr(az,I(z,*t) if t[0][0]<0 else I(abs(z),*t))
        def __call__(s,az,f):
            if s.ov:p,q=s.st(az),s.e(az);return norm((1-f)**2*p+2*f*(1-f)*(norm(p+q+Y*.3)+Y*s.ov*(1-p@q)/2)+f*f*q)
            return norm(slerp(s.st(az),s.e(az),f))
    def crown(a,y):d=dr(a,y);return lambda az:d
    def part(a0,y0,a1,y1):
        A_,B_=dr(a0,y0),dr(a1,y1)
        return lambda az:norm(slerp(A_,B_,min(1,(abs(((az-a0+180)%360)-180)/180)**.75*1.15)))
    def cap(g,F,th,nv=5,K=20,rect='hcap',slot='hair',root=.4,jag=3.,wf=None,end=.35):
        G=[];C=[]
        for i,v in enumerate(np.linspace(0,1,nv)):
            r=[]
            for k in range(K):
                az=k*360/K;d=F(az,v+(jag*.01*(1 if k%2 else -1) if i==nv-1 else 0));o=(root+(1-root)*min(1,v*5)) if v<.99 else end
                r.append(O_+d*(rad(d)+th*o*SC))
            r.append(r[0]);G.append(r);C.append(O_)
        G=np.array(G)
        # wide facets cut corners: lift them until none dips into the scalp
        for _ in range(14):
            up=np.zeros(G.shape[:2])
            for i in range(nv-1):
                for u,w in((.5,0),(0,.5),(.5,.5),(.25,.75),(.75,.25),(.25,.25),(.75,.75)):
                    if i==nv-2 and u>.8:continue
                    q=(1-u)*((1-w)*G[i,:-1]+w*G[i,1:])+u*((1-w)*G[i+1,:-1]+w*G[i+1,1:])-O_;l=np.linalg.norm(q,axis=1);df=np.maximum(0,rad(q/l[:,None])+1.7*SC-l)
                    for r_,c_ in((i,0),(i,1),(i+1,0),(i+1,1)):
                        k=np.arange(K)+c_;up[r_,k]=np.maximum(up[r_,k],df)
            up[-1]*=.4;m_=np.maximum(up[:,0],up[:,-1]);up[:,0]=up[:,-1]=m_
            if up.max()<1e-5:break
            v_=G-O_;l=np.linalg.norm(v_,axis=2,keepdims=True);G=O_+v_*(1+up[...,None]*.8/l)
        m.tube(g,g+'cap',G,C,Rc[rect],wf or hd,slot,2,cap=(0,0))
    def strip(g,c,n,w,ridge,var,wf,slot='hair',v=(0,1),flat=.55):
        """one lock: three points across, raised in the middle"""
        c=np.asarray(c);k=len(c);t=np.gradient(c,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9
        s_=np.cross(n,t);s_/=np.linalg.norm(s_,axis=1,keepdims=True)+1e-9;n=np.cross(t,s_);w=np.asarray(w)[:,None]*SC;h=w*ridge
        pos=np.stack([c-s_*w-n*h,c+n*h*.6,c+s_*w-n*h],1).reshape(-1,3);nn=np.stack([n-s_*flat,n,n+s_*flat],1).reshape(-1,3);nn/=np.linalg.norm(nn,axis=1,keepdims=True)
        x,y,W_,H_=Rc[var] if isinstance(var,str) else Rc[f'lock{var%6}'];uv=[[x+1+(W_-2)*u,y+1+(H_-2)*(v[0]+(v[1]-v[0])*i/(k-1))] for i in range(k) for u in(0,.5,1)]
        f=[]
        for i in range(k-1):
            for j in(0,1):a=i*3+j;f+=[[a,a+1,a+3],[a+1,a+4,a+3]]
        b=len(m.V);m.add(g,pos,uv,np.array(f),wf,slot,2)
        for i,q in enumerate(nn):m.N[b+i]=q
    def path(F,az0,az1,f0,f1,g0,g1,drop=0,flare=0,curl=0,wave=0,ph=0,side=-1,mid=0,mg=11):
        """dense centre line and outward normals; past f1 the lock hangs down by drop px"""
        p=[];N=[]
        for t in np.linspace(0,1,14):
            d=F(az0+(az1-az0)*t,f0+(f1-f0)*t);p.append(O_+d*(rad(d)+(g0+(g1-g0)*t+mid*np.sin(np.pi*t))*SC));N.append(d)
        if drop:
            q=p[-1];h=norm((q-O_)*[1,0,1]);sd_=np.cross(Y,h);k=max(6,int(drop/8))
            for t in np.linspace(0,1,k+1)[1:]:
                w_=wave*np.sin(ph+t*drop/15)*min(1,t*3);z=q+h*(flare*np.sin(t*np.pi*.5)-curl*max(0,t-.6)**2*6+w_*.6)*SC+sd_*w_*SC-Y*drop*t*SC
                p.append(keep_out(z,side,mg));N.append(h)
        return np.array(p),np.array(N)
    def lock(g,F,az0,az1,f0,f1,g0,g1,w,n=4,var=0,ridge=.28,tip=.42,wf=None,**k):
        p,N=path(F,az0,az1,f0,f1,g0,g1,**k)
        if k.get('drop'):p=nd.gaussian_filter1d(p,1.,axis=0,mode='nearest')
        s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];s/=s[-1];t=np.linspace(0,1,n)
        c=np.stack([I(t,s,p[:,i]) for i in range(3)],1);q=np.stack([I(t,s,N[:,i]) for i in range(3)],1)
        strip(g,c,q,w*I(t,[0,.3,.65,1],[.6,1,.92,tip]),ridge,var,wf or hd)
    J_=lambda s:rh.uniform(-s,s)
    def ring(g,F,azs,f0,f1,g0,g1,w,n=4,tw=0,jf=.05,**k):
        for i,az in enumerate(azs):
            u={a:(b(az) if callable(b) and a!='wf' else b) for a,b in k.items()};v_=lambda q:q(az) if callable(q) else q
            lock(g,F,az+J_(4),az+v_(tw)+J_(5),max(0,v_(f0)+J_(jf)),v_(f1)+J_(jf),v_(g0),v_(g1)+J_(.6),w*(1+J_(.14)),n,rh.integers(6),**u)
    sg=lambda a:((a+180)%360)-180
    az=lambda n,o=0,a=0,b=360:[a+(b-a)*(i+o)/n for i in range(n)]
    # 1 crop: swirl at the crown, short stacked tufts, ragged fringe
    HL=([0,20,38,56,70,82,96,114,140,180],[213,211,215,227,247,244,238,258,272,277])
    F=Flow(crown(168,191),HL);cap('h_crop',F,3.2)
    ring('h_crop',F,az(17),.52,1.05,2.6,2.2,8,3,tw=14)
    ring('h_crop',F,az(14,.5),.26,.76,3.4,5.5,9.5,3,tw=20,mid=1.5)
    ring('h_crop',F,az(9),.02,.46,3.2,7.5,9.5,3,tw=30,mid=2)
    ring('h_crop',F,[-24,-10,5,19,31],.60,1.0,5,6.5,8,3,tw=-10,mid=2.5)
    # 2 side cut: clipped sides, long top thrown over to one side
    F=Flow(part(28,204,160,190),HL);cap('h_side',F,2.2,root=.6)
    top=Flow(part(28,204,160,190),([-180,-140,-112,-90,-70,-50,-30,0,20,40,60,90,130,180],[238,236,238,240,246,240,226,215,208,210,214,216,222,238]))
    ring('h_side',top,az(9,0,-150,20),.02,1.02,3,6,12,5,mid=6)
    ring('h_side',top,az(8,.5,-150,12),.03,.72,5,9,12,5,mid=6)
    ring('h_side',top,[-84,-68,-52,-37],.25,1.12,7,7,10,5,mid=4,drop=10,flare=1)
    ring('h_side',top,[34,56,82,112,142,172],.05,1.0,3,4,11,4,mid=2.5)
    # 3 bob: centre crown, fringe, ends turned under at the jaw
    F=Flow(crown(180,189),([0,24,40,54,66,90,120,180],[214,213,218,232,248,256,268,276]));cap('h_bob',F,3.4,wf=lwf)
    bd=lambda a:I(abs(sg(a)),[50,64,90,180],[46,48,38,24])
    ring('h_bob',F,az(15,0,52,308),.10,.97,3.5,8,15,6,jf=.03,drop=bd,flare=3,curl=lambda a:I(abs(sg(a)),[70,120],[5,0]),wf=lwf,mg=7,tip=.6)
    ring('h_bob',F,az(9,.5,60,300),.02,.78,6,10,14,4,jf=.05,mid=2,tip=.5)
    ring('h_bob',F,[-42,-28,-14,0,14,28,42],.12,1.09,4.5,4,9,5,jf=.02,mid=3.5,tip=.6)
    # 4 long: centre parting, layered lengths, two locks in front of the shoulders
    F=Flow(part(0,204,180,196),([0,24,40,54,66,90,120,180],[208,212,222,238,252,262,270,278]));cap('h_long',F,3.4,nv=6,K=18,wf=lwf,root=.55)
    back=lambda a:-1 if abs(sg(a))>88 else 1
    dl=lambda a:I(abs(sg(a)),[40,60,85,120,180],[72,88,112,118,132])
    ring('h_long',F,[180,158,202,136,224,114,246,96,264],.06,.96,3.5,8,15,7,jf=.03,drop=dl,flare=3,side=-1,wf=lwf,tip=.34)
    ring('h_long',F,[180,150,210,122,238],.03,.80,6,10,14,6,jf=.04,drop=48,flare=2,side=-1,wf=lwf,tip=.34)
    ring('h_long',F,[72,-72,54,-54],.05,.97,3.5,7,12,8,jf=.02,drop=dl,flare=3,side=1,wf=lwf,tip=.32)
    ring('h_long',F,[30,-30,14,-14],.04,.94,3.2,6,10,5,tw=lambda a:26*np.sign(sg(a)),jf=.02,mid=3,drop=26,flare=3,side=1,wf=lwf,tip=.32)
    # 5 curls: overlapping swirled domes
    F=Flow(crown(180,188),([0,24,42,58,72,88,112,140,180],[214,213,220,236,252,254,266,274,280]));cap('h_curly',F,6,K=16,nv=5,root=.8)
    def dome(g,d,h,r):
        n_=norm(d+rh.normal(size=3)*.12);u=norm(np.cross(n_,X if abs(n_[0])<.8 else Y));v=np.cross(n_,u);c=O_+d*(rad(d)+(h-r*.5)*SC);x,y,w,hh=Rc['curl'];p=[c+n_*r*1.02*SC];uv=[[x+w/2,y+hh/2]];nn=[n_];o=rh.uniform(0,6.28);K=6
        for q,(rr,zz) in enumerate(((.68,.70),(1.,.0))):
            for k in range(K):
                a_=o+k*2*np.pi/K+q*.5;e_=u*np.cos(a_)+v*np.sin(a_);p.append(c+(e_*rr+n_*zz)*r*SC);uv.append([x+w/2+np.cos(a_)*w*(.27+.2*q),y+hh/2+np.sin(a_)*hh*(.27+.2*q)]);nn.append(norm(e_*rr+n_*(zz+.35)))
        f=[[0,1+k,1+(k+1)%K] for k in range(K)]+[z for k in range(K) for z in([1+k,1+K+k,1+(k+1)%K],[1+(k+1)%K,1+K+k,1+K+(k+1)%K])]
        b=len(m.V);m.add(g,p,uv,f,hd,'hair',2)
        for i,q in enumerate(nn):m.N[b+i]=q
    for n_,f_,o_,h_,r_ in((13,.95,0,7,12),(11,.62,.5,11,14.5),(6,.27,.2,13,15),(1,0,0,13,14)):
        for a_ in az(n_,o_):a_=a_+22*np.sin(np.radians(a_));d_=F(a_+J_(6),f_+J_(.05));dome('h_curly',d_,h_+J_(1.5),r_*(1+J_(.12)))
    # pulled back styles share a cap whose strands run from the hairline to the knot
    PL=([0,22,40,56,68,80,96,120,150,180],[207,208,216,229,238,230,238,262,274,279])
    def wisps(g,F,l=32,nape=1):
        for a_,e_ in((66,1.),(-68,1.)):lock(g,F,a_-14*np.sign(a_),a_,.70,e_,3.6,3.4,4,6,int(abs(a_))//10,drop=l+J_(6),flare=2.5,wf=lwf,tip=.15,side=1)
        for a_ in(148,-148,170,-164)*nape:lock(g,F,a_,a_,.8,1.05,2.,2.4,5,3,int(abs(a_)),tip=.2)
    def pulled(g,F,n=11,w=9,K=20,nv=6):
        cap(g,F,4,rect='hpull',root=1,nv=nv,K=K,jag=1.5)
        for a_ in az(n,.5,-105,105):lock(g,F,a_+J_(3),a_+J_(3),.96,.12,2.6,5,w,5,rh.integers(6),mid=2.2,tip=.7,ridge=.2)
    def lobe(g,c,ax,l,r,var='braid',K=6,wf=None,sq=1.,U=None):
        """fat tapered lobe used for buns and plaits"""
        ax=norm(ax);U=norm(np.cross(ax,X if abs(ax[0])<.8 else Z)) if U is None else norm(U-ax*(U@ax));V_=np.cross(ax,U)
        m.loft(g,g+'lobe',[(c+ax*t*l*SC,U,V_,r*k*SC,r*k*sq*SC,r*k*sq*SC,2) for t,k in((-1,.25),(-.45,.9),(.3,1),(1,.25))],K,Rc[var],wf or hd,'hair',2,cap=(0,0))
    # 6 bun: coiled at the back of the crown
    pb=dr(180,203);F=Flow(lambda a:pb,PL);pulled('h_bun',F);wisps('h_bun',F,20)
    bc=O_+pb*(rad(pb)+8*SC);bu=norm(np.cross(pb,X));bv=np.cross(pb,bu)
    for k in range(5):
        a_=k*2*np.pi/5;e_=bu*np.cos(a_)+bv*np.sin(a_);t_=-bu*np.sin(a_)+bv*np.cos(a_);lobe('h_bun',bc+e_*8.5*SC,t_+e_*-.35+pb*.25,12,7.5,K=5)
    lobe('h_bun',bc+pb*5*SC,bu+pb*.2,11,8.5,K=5)
    # 7 ponytail: tied at the back, five tapering strands
    pp=dr(180,226);F=Flow(lambda a:pp,PL);pulled('h_tail',F);wisps('h_tail',F)
    b0=O_+pp*(rad(pp)+3*SC);m.loft('h_tail','band',[(b0+pp*t*SC,X,np.cross(pp,X),r*SC,r*SC,r*SC,2) for t,r in((0,8),(3,8.6),(7,7.6))],7,Rc['web'],hd,'hat',2,cap=(0,0))
    for i,(dx,dz,l,w_) in enumerate(((0,-3,150,11),(-7,0,138,10),(7,0,142,10),(-4,5,120,10),(4,5,128,10),(0,8,104,9))):
        k=7;t=np.linspace(0,1,k);fan=np.sin(np.pi*np.minimum(1,t*1.15))
        c=np.array([b0+pp*(4+16*np.sin(min(1,q*2.2)*np.pi/2)+dz*f_)*SC+X*dx*f_*1.3*SC-Y*(l*q**1.25)*SC for q,f_ in zip(t,fan)]);c=np.array([keep_out(p,-1,9+dz) for p in c])
        strip('h_tail',c,np.array([norm([dx*.07,.35*(1-q),-1]) for q in t]),w_*I(t,[0,.2,.6,1],[.55,1,.9,.25]),.4,i,lwf)
    # 8 mohawk: clipped sides, crest of fanned spikes
    F=Flow(crown(168,191),HL);cap('h_hawk',F,2.3,root=1,end=.3,nv=7,K=22)
    cr=[dr(0,214),dr(0,203),dr(0,192),dr(180,187),dr(180,198),dr(180,214),dr(180,236),dr(180,258),dr(180,274)];sc=lambda t:(lambda i,f:norm(slerp(cr[i],cr[i+1],f)))(min(7,int(t*8)),t*8-min(7,int(t*8)))
    for r_,(n_,dx,l_,w_) in enumerate(((12,0,34,10),(11,6,27,9),(11,-6,27,9))):
        for i in range(n_):
            t=(i+.5*(r_>0)+.2)/n_;t=min(t,.98);d=sc(t);tn=norm(sc(min(1,t+.03))-sc(max(0,t-.03)));l=l_*I(t,[0,.12,.4,.7,1],[.62,.95,1,.75,.4])*(1+J_(.12));b_0=O_+d*(rad(d)-.5*SC)+X*dx*SC
            c=[b_0+(d*l*q+tn*l*.34*q*q+X*dx*(-.55*q))*SC for q in(0,.35,.7,1)];strip('h_hawk',c,np.repeat([X*(1 if dx>=0 else -1)*(1 if dx or i%2 else -1)+d*.15],4,0),w_*np.array([1.,.95,.62,.12]),.25,i+r_,hd,v=(0,1))
    # 9 side part: neat, combed over, tapered sides
    SP=([-180,-140,-114,-96,-82,-70,-56,-38,-20,0,20,38,56,70,82,96,114,140,180],[276,270,257,239,243,243,226,214,211,212,211,213,226,243,243,239,257,270,276])
    F=Flow(part(34,203,165,190),SP);cap('h_part',F,3.6,root=.45,nv=6)
    ring('h_part',F,az(12,0,-165,26),.03,.99,3.6,4.2,11.5,5,mid=5,jf=.03)
    ring('h_part',F,[-46,-30,-14,2,16],.05,.93,4.5,6.5,11,5,mid=6,tw=-16,jf=.03)
    ring('h_part',F,az(8,0,46,190),.05,1.0,3.8,3.4,10.5,4,mid=3,jf=.03)
    ring('h_part',F,az(6,.5,-170,-60),.08,.62,5,6,11,4,mid=3,jf=.03)
    # 10 braid: centre parting, plait down the back
    pn=dr(180,262);HP=([0,22,40,56,68,80,96,120,150,180],[207,209,218,231,240,232,240,262,274,280])
    F=Flow(lambda a:pn,HP,1.6);pulled('h_braid',F,8,11,16,8);wisps('h_braid',F,30,0)
    z0=O_+pn*(rad(pn)+5*SC);cy=[keep_out(z0+pn*[0,0,1]*6*SC-Y*t*SC,-1,10) for t in np.linspace(0,152,40)];cy=nd.gaussian_filter1d(np.array(cy),2,axis=0,mode='nearest')
    for i in range(10):
        t=i/10;c=cy[int(2+t*33)];s_=1 if i%2 else -1;tn=norm(cy[int(4+t*34)]-cy[int(1+t*34)]);lobe('h_braid',c+X*s_*4.6*(1-.35*t)*SC,tn-X*s_*.7,13.5,8.4*(1-.35*t),K=4,wf=lwf,sq=.85)
    e_=cy[-3];m.loft('h_braid','band',[(e_-Y*t*SC,X,Z,r*SC,r*SC,r*SC,2) for t,r in((-3,5),(0,5.8),(4,5))],6,Rc['web'],lwf,'hat',2,cap=(0,0))
    for i,dx in enumerate((-3,3)):strip('h_braid',[keep_out(e_+X*dx*q*SC-Y*(2+24*q)*SC,-1,10) for q in(0,.4,1)],np.repeat([[dx*.1,0,-1.]],3,0),[6,7,2],.3,i+2,lwf,v=(.5,1))
    # 11 shoulder waves
    F=Flow(part(-18,205,175,193),([0,24,40,54,66,90,120,180],[209,212,221,237,252,262,270,278]));cap('h_wave',F,3.6,root=.55,wf=lwf)
    wv=lambda a:I(abs(sg(a)),[40,62,90,180],[56,66,62,54]);kw=dict(wf=lwf,wave=4.2,ph=lambda a:abs(sg(a))*.02,flare=9,jf=.03)
    ring('h_wave',F,[180,157,203,134,226,111,249,92,268],.06,.95,3.5,8,18,8,drop=wv,side=-1,tip=.4,**kw)
    ring('h_wave',F,[70,-70,52,-52],.05,.96,3.5,8,12.5,7,drop=wv,side=1,tip=.36,**kw)
    ring('h_wave',F,[180,146,214,120,240],.03,.80,6,10,15,6,mid=2,jf=.04,wf=lwf,drop=30,flare=3,side=-1,tip=.35)
    ring('h_wave',F,[28,6,-34,-48],.04,.90,3.2,7,11,6,tw=lambda a:22 if a>-18 else -18,mid=5,drop=24,flare=5,wave=3,ph=1.,side=1,wf=lwf,jf=.02,tip=.35)
#H1
    # ---- hats
    hr2=max(W(222),36);cz=436
    rg=lambda y,rx,rz,o=0:(P(0,y,cz+o),X,Z,rx*SC,rz*SC,rz*SC,2)
    m.loft('hat_straw','straw',[rg(158,2,2),rg(184,40,42),rg(212,82,86),rg(222,104,108),rg(221,100,104),rg(196,44,48)],16,Rc['straw'],hd,'hat',2,cap=(1,0))
    shell('hat_beanie',lambda a:I(a,[0,60,90,180],[218,224,234,244]),11,5,'hat','knit')
    m.loft('hat_flat','flat',[rg(183,10,12),rg(186,36,42,-2),rg(194,53,61,-4),rg(206,52,60,-3),rg(212,hr2+9,51),rg(222,hr2+9,51)],14,Rc['cloth'],hd,'hat',2,cap=(1,0))
    m.loft('hat_flat','bill',[(P(0,214,398),X,Y,34*SC,4*SC,3*SC,2.5),(P(0,218,382),X,Y,33*SC,3*SC,3*SC,2.5),(P(0,223,368),X,Y,20*SC,2*SC,2*SC,2.2)],8,Rc['cloth'],hd,'hat',2)
#W0
    # ---- clothes added on top of the first set
    tr_=np.array([r[:4] for r in T[:-1]]);bd_=lambda y:[float(I(y,tr_[:,0],tr_[:,k])) for k in(1,2,3)]
    ctr=np.array([[584,ww[-1],aa[-1],bb[-1]],[620,ww[-1]+5,aa[-1]-2,max(bb[-1]+7,bz(620)+6)],[650,max(ww[-1]+6,W(650,8)+3),aa[-1]-3,max(bb[-1]+9,bz(640)+10)],[690,max(ww[-1]+8,W(690,8)+4),aa[-1]-5,max(bb[-1]+11,bz(690)+12)],[745,max(ww[-1]+13,W(738,8)+6),aa[-1]-8,bb[-1]+14],[790,ww[-1]+19,aa[-1]-10,bb[-1]+17]])
    lowb=lambda y:[float(I(y,ctr[:,0],ctr[:,k])) for k in(1,2,3)]
    fa=lambda *t:[(np.pi/2+q,np.pi/2+2*np.pi-q) for q in t]
    # waistcoat: V neck closing at the chest
    vy=[312,321,333,354,384,407,430,455,480,510,540,565,584]
    m.loft('vest','vest',[hr(y,*bd_(y),2.3,0,3.6 if y<330 else 4.6) for y in vy[:-1]]+[hr(599,*bd_(584),2.3,0,11)],18,Rc['vest'],tb,'jacket',2,arc=fa(.95,.80,.66,.50,.33,.18,.05,.02,.015,.015,.02,.06,.16))
    # apron: bib, neck strap, waist tie with a bow
    def apw(p):
        w=tb(p);y=1010-p[1]/SC;k_=.98*ss(574,622,y);l=ss(-34,34,p[0]/SC)
        if k_>0:w={a:v*(1-k_) for a,v in w.items()};w['thighL']=k_*l+1e-6;w['thighR']=k_*(1-l)+1e-6
        return w
    ay=[(372,.52),(384,.55),(407,.57),(430,.60),(480,.66),(506,.86),(520,1.12),(565,1.18),(610,1.16),(650,1.12),(690,1.08),(728,1.02)]
    m.loft('apron','apron',[hr(y,*(bd_(y) if y<584 else lowb(y)),2.3,0,6.5 if y<584 else 9) for y,_ in ay],10,Rc['apron'],apw,'jacket',2,arc=[(np.pi/2+t,np.pi/2-t) for _,t in ay])
    def tpt(x,y,s,g=5.5):
        w,a,b=bd_(y);w+=g;r=(b-a)/2+g;return np.array([x*SC,(1010-y)*SC,(CZ-(a+b)/2)*SC+s*r*max(0,1-(abs(x)/w)**2.3)**(1/2.3)*SC])
    def tape(g,pts,w,wf,slot='jacket',nrm=None,rect='web'):
        pts=np.array(pts);c0_=np.array([0,pts[:,1].mean(),(CZ-448)*SC]);strip(g,pts,np.array([norm((p-c0_)*[1,.6,1]) for p in pts]) if nrm is None else nrm,np.full(len(pts),w),.12,rect,wf,slot,flat=.2)
    for s_ in(1,-1):
        pts=[tpt(s_*x,y,1) for x,y in((29,374),(31,354),(34,335),(36,320))]+[np.array([s_*37*SC,(1010-301)*SC,(CZ-446)*SC])]+[tpt(s_*x,y,-1,7) for x,y in((33,314),(20,315),(0,317))];tape('apron',pts,3.6,tb)
    m.loft('apron','tie',[hr(y,*bd_(y),2.3,0,g_) for y,g_ in((507,5),(511,6),(517,6),(521,5))],14,Rc['web'],tb,'jacket',2,cap=(0,0))
    bk_=tpt(0,514,-1,7)
    for s_ in(1,-1):
        tape('apron',[bk_+np.array([s_*x,y,-z])*SC for x,y,z in((0,0,1),(9,7,5),(20,5,5),(19,-4,4),(8,-3,5),(0,0,3))],3.6,tb,nrm=np.repeat([[0,.3,-1.]],6,0))
        tape('apron',[bk_+np.array([s_*x,-y,-z])*SC for x,y,z in((1,0,2),(6,20,5),(9,42,9),(11,60,13))],3.4,cw,nrm=np.repeat([[0,0,-1.]],4,0))
    for g in('jacket','coat'):
        for s_ in(1,-1):
            lp=[(313,.60,8),(326,.50,13),(342,.45,17),(350,.45,12),(372,.45,14),(402,.44,10),(436,.43,1.5)];pos=[];uv=[];x_,y_,w_2,h_2=Rc['web']
            for i,(y,a_,wd) in enumerate(lp):
                w,_,_=bd_(y);x=np.sin(a_)**.87*(w+6)*(1 if y>330 else .95)
                for k,(dx,g_) in enumerate(((-1.5,6.2),(0,8.6),(wd*.6,9.4),(wd,7.6))):pos.append(tpt(s_*(x+dx),y,1,g_));uv.append([x_+4+18*k,y_+3+i*9.5])
            lf=[]
            for i in range(len(lp)-1):
                for k in range(3):a=i*4+k;lf+=[[a,a+4,a+1],[a+1,a+4,a+5]] if s_>0 else [[a,a+1,a+4],[a+1,a+5,a+4]]
            m.add(g,pos,uv,np.array(lf),tb,'jacket',2)
        Q=np.radians(np.linspace(38,322,15));rr=lambda y,g_:[np.array([np.sin(a)*(nw+g_+3)*SC,(1010-y-4*max(0,np.cos(a)))*SC,(CZ-446)*SC+np.cos(a)*(31+nz+g_)*SC]) for a in Q]
        m.tube(g,g+'col',[rr(316,5),rr(300,5.5),rr(302,8.5),rr(318,15)],[P(0,y,446) for y in(316,300,302,318)],Rc['web'],lambda p:{'neck':.35,'chest':.65},'jacket',2,cap=(0,0))
    # knee skirt with soft pleats; both thighs share the cloth
    def skw(p):
        w=tb(p);y=1010-p[1]/SC;k_=.92*ss(575,690,y);l=ss(-26,26,p[0]/SC)
        if k_>0:w={a:v*(1-k_) for a,v in w.items()};w['thighL']=k_*l+1e-6;w['thighR']=k_*(1-l)+1e-6
        q=.85*ss(738,800,y)
        if q>0:w['shinL']=w['thighL']*q;w['shinR']=w['thighR']*q;w['thighL']*=1-q;w['thighR']*=1-q
        return w
    sk=[];
    for y in(556,566,586,615,650,690,732,768,802):
        h,a,b=bd_(y) if y<584 else lowb(y);sk.append(hr(y,h,a,b,2.3,0,3 if y<560 else 5 if y<580 else 9 if y<600 else 8.5))
    def pleat(p):
        y=1010-p[1]/SC;t=ss(600,802,y);an=np.arctan2(p[0],p[2]);k_=1+.045*t*np.cos(an*12);return np.array([p[0]*k_,p[1],p[2]*k_])
    m.loft('skirt','skirt',sk,24,Rc['cloth'],skw,'pants',2,cap=(0,0),post=pleat)
    # shirt collar: a stand round the neck folding into two pointed leaves that lie on the shirt
    sl_=[0,.1,.24,.42,.6,.8,1];cs=[(1,q) for q in sl_]+[(-1,q) for q in sl_[-2::-1]];G=[[],[],[],[],[]];C=[]
    for sd_,q in cs:
        a=np.radians(8+172*q)*sd_;ring_=lambda y,g_:np.array([np.sin(a)*(nw+g_)*SC,(1010-y)*SC,(CZ-446)*SC+np.cos(a)*((32 if np.cos(a)>0 else 29)+nz+g_-3)*SC])
        yt_=I(q,[0,.3,1],[311,303,295]);G[0].append(ring_(yt_+13,3.5));G[1].append(ring_(yt_,4.5));G[2].append(ring_(yt_+2.5,8))
        y=I(q,sl_,[324,343,331,319,315,314,315]);w=bd_(y)[0];x=I(q,sl_,[5,25,44,.985*(w+3),.80*w,.42*w,0]);e1=tpt(sd_*x,y,1 if q<.42 else -1,6.4);f_=1 if q<.42 else -1
        for j,t_ in((3,.55),(4,1.)):   # a middle row keeps the fold above the slope of the shoulder
            v_=G[2][-1]*(1-t_)+e1*t_
            if t_<1:z1=tpt(v_[0]/SC,max(309,1010-v_[1]/SC),f_,7.2)[2];v_=np.array([v_[0],v_[1]+1.2*SC,max(v_[2],z1) if f_>0 else min(v_[2],z1)])
            G[j].append(v_)
    c0_=len(m.V);m.tube('bshirt','collar',G,[P(0,y,446) for y in(320,303,305,313,322)],Rc['web'],lambda p:{'neck':.4,'chest':.6} if p[1]/SC>1010-312 else {'chest':1},'shirt',2,cap=(0,0));m.col=(c0_,len(m.V))
    # sandals: sole and crossed straps over the bare foot
    feet('sandals','sole',Rc['leather'],'shoes',2,0,[(490,0,6,1005,1012),(484,0,15,1004,1012.5),(464,1,20.5,1004,1012.5),(428,5,24.5,1004,1012.5),(406,8,28,1004,1012.5),(388,9,26,1003.5,1012.5),(372,8,18,1003.5,1012.5),(365,7,9,1005,1012)])
    rw=np.array(rows)[::-1]
    def fpt(sx,a,g=1.6):
        o,h_,yt,yb=[float(I(sx,rw[:,0],rw[:,k])) for k in(1,2,3,4)];ca,sa=np.cos(a),np.sin(a);return np.array([(fo+o+np.sign(ca)*abs(ca)**(2/2.7)*(h_+g))*SC,(1010-(yt+yb)/2+abs(sa)**(2/2.7)*((yb-yt)/2+g))*SC,(CZ-sx)*SC])
    for x0_,x1_,wd in((420,400,5.5),(398,414,5.5),(452,452,4)):
        pts=[fpt(x0_+(x1_-x0_)*t,np.pi*(1-t)) for t in np.linspace(0,1,8)];c_=np.mean([pts[0],pts[-1]],0);b=len(m.V)
        for mi in(1,-1):
            q=np.array(pts)*[mi,1,1];n_=np.array([norm(p-c_*[mi,1,1]) for p in q]);strip('sandals',q,n_,np.full(8,wd),.08,'web',(lambda p:{'footL':1}) if mi>0 else (lambda p:{'footR':1}),'shoes',flat=.1)
    # headscarf: folded over the hair, knotted at the nape
    F=Flow(crown(180,188),([0,30,50,70,90,112,140,180],[207,209,215,226,238,254,268,272]));cap('hat_scarf',F,8.5,nv=6,K=20,rect='scarf',slot='hat',root=1,jag=0,end=.75)
    G=[];C=[]
    for f_,g_ in((.93,8.5),(.96,10.2),(1.0,8.5),(1.015,3)):
        r=[O_+F(a,f_)*(rad(F(a,f_))+g_*SC) for a in np.arange(0,361,20)];G.append(r);C.append(O_)
    m.tube('hat_scarf','fold',G,C,Rc['web'],hd,'hat',2,cap=(0,0))
    kn=dr(180,266);k0=O_+kn*(rad(kn)+12*SC);lobe('hat_scarf',k0,X,9,6.5,K=6)
    for i in range(len(m.V)-1,-1,-1):
        if i<len(m.V)-4*7:break
        m.SL[i]=SLOT['hat'];x_,y_,_,_=Rc['web'];bx,by,bw,bh=Rc['braid'];m.UV[i]=[x_+(m.UV[i][0]-bx)*.9,y_+(m.UV[i][1]-by)*.7]
    for s_ in(1,-1):
        strip('hat_scarf',[keep_out(k0+np.array([s_*x,-y,-z])*SC,-1,9) for x,y,z in((2,0,1),(9,12,4),(12,28,5),(17,46,5))],np.repeat([[s_*.2,0,-1.]],4,0),[4,8,9,2.5],.15,'web',lwf,'hat')
#W1
    v_=np.array(m.V)-O_;l_=np.linalg.norm(v_,axis=1);m.O=O_;m.lift=(l_-rad(v_/l_[:,None]))/SC
    m.V0=np.stack([np.array(m.V)[:,0]/SC,1010-np.array(m.V)[:,1]/SC,CZ-np.array(m.V)[:,2]/SC],1)
    reshape(m,J,si,fo);sculpt(m,si,fo)
    m.J=J;m.src=(f,sd,bk);m.hsw=lambda y:np.interp(y,wy,wh);m.fo=fo
    return m
Ms=[build(i) for i in range(8)]
n0=len(Ms[0].V);assert all(len(m.V)==n0 for m in Ms);print('verts',n0,{g:len(f) for g,f in Ms[0].G.items()})

# ================= textures
SW_,SH_=2048,2048;FY=1024
sheet=np.full((SH_,SW_,3),180,np.float32)
def fill(im,ok):i=nd.distance_transform_edt(~ok,return_indices=True)[1];return im[i[0],i[1]]
def samp(im,x,y):return cv2.remap(im,np.clip(x,0,863).astype(np.float32),np.clip(y,0,1151).astype(np.float32),cv2.INTER_LINEAR)
cool=np.array([.92,.96,1.05])
LIP=[125,125,126,126]
def bakeone(si):
    m=Ms[si];f,sd,bk=m.src;ox0,oy0=(si%4)*BW,(si//4)*BH
    pt=lambda a:cv2.edgePreservingFilter(np.clip(a,0,255).astype(np.uint8),flags=1,sigma_s=6,sigma_r=.16).astype(np.float32)  # a little painterly, to sit with the city art
    f,sd,bk=pt(f),pt(sd),pt(bk)
    def fgm(a):
        bg=np.median(a[60:160],0);q=np.abs(a-bg).max(2)>14;q=nd.binary_fill_holes(nd.binary_opening(q,iterations=1));return nd.binary_erosion(q,iterations=3)
    skin=lambda a:(a[...,0]-a[...,2])>26
    yy=np.mgrid[0:1152,0:864][0]
    FS=fill(f,fgm(f)&skin(f));BS=fill(bk,fgm(bk)&skin(bk));SS=fill(sd,fgm(sd)&skin(sd)&(yy<305))
    lum=lambda a:a.mean(2);FT=fill(f,~skin(f)&(lum(f)>150)&(yy<585));BT=fill(bk,~skin(bk)&(lum(bk)>150)&(yy<585))
    sat=lambda a:a.max(2)-a.min(2);FP=fill(f,~skin(f)&(lum(f)<175)&(yy>588)&(yy<742)&(sat(f)<14));BP=fill(bk,~skin(bk)&(lum(bk)<175)&(yy>588)&(yy<742)&(sat(bk)<14))
    def grid(name):
        G,N,t,(x,y,w,h)=m.grid[name];r=np.interp(np.linspace(0,1,h),t,np.arange(len(t)));c=np.linspace(0,G.shape[1]-1,w);R,Cc=np.meshgrid(r,c,indexing='ij')
        F=lambda a:np.stack([nd.map_coordinates(a[...,k],[R,Cc],order=1) for k in range(3)],-1);n=F(N);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9;p=F(G)
        return p[...,0]/SC,1010-p[...,1]/SC,CZ-p[...,2]/SC,n
    def put(name,c):x,y,w,h=m.grid[name][3];sheet[oy0+y:oy0+y+h,ox0+x:ox0+x+w]=c
    sh=lambda n,lo:(lo+(1-lo)*ss(-1,.4,n[...,1]))[...,None]
    def fb(name,Fi,Bi,lo=.82,post=None,keep=None):
        o,y,s_,n=grid(name)
        if name=='neck':y=np.maximum(y,301)
        a=ss(-.2,.2,n[...,2])[...,None]
        if keep:o=keep(o,y)
        c=samp(Fi,CX+o,y)*a+samp(Bi,CX+o,y)*(1-a);c=c*sh(n,lo)
        put(name,post(c,o,y,s_,n) if post else c)
    fb('neck',FS,BS,.7,keep=lambda o,y:np.clip(o,-26,26),post=lambda c,o,y,s_,n:c*(1-.25*np.exp(-((y-294)/10)**2))[...,None])
    fb('arm',FS,BS,.8,keep=lambda o,y:np.maximum(o,156));fb('palm',FS,BS,.8);fb('finger',FS,BS,.8);fb('leg',FS,BS,.9,keep=None);fb('foot',FS,BS,.82)
    for nm in('neck','arm','palm','finger','leg','foot'):
        x,y_,w,h=Rc[nm];a=sheet[oy0+y_:oy0+y_+h,ox0+x:ox0+x+w];l=a.mean(2,keepdims=True);t=np.clip(l/l.mean(),.55,1.25);t=.45*t+.55*(np.floor(t*9)+ss(.2,.8,t*9-np.floor(t*9)))/9;t=1+(t-1)*(.35 if nm=='neck' else .8)
        if nm=='neck':t=t*np.interp(np.arange(h),[0,h*.35,h*.6,h],[.88,.90,1,1])[:,None,None]
        sheet[oy0+y_:oy0+y_+h,ox0+x:ox0+x+w]=SKIN*(1-(1-t)*np.array([.9,1.1,1.12])*np.where(t<1,1,.8))*(.95 if nm!='foot' else .93)
    # clothes become light neutral so they can be tinted
    def neut(c,o,y,s_,n,b=0):
        l=c.mean(-1);l=nd.gaussian_filter(l,b) if b else l;l=l/np.median(l)*205;h,w=l.shape;l=l*(1+nd.gaussian_filter(rng.normal(size=(h,w)),.8)*.015);return np.repeat(l[...,None],3,2)
    def torso(c,o,y,s_,n):
        c=neut(c,o,y,s_,n);h,w=y.shape;xs=np.arange(w)/w*2*np.pi;fo=(np.sin(xs*7+y/16)*.5+np.sin(xs*12-y/11)*.4)*ss(470,570,y);c=c*(1+.13*fo)[...,None]
        return c*(1-.22*np.exp(-((y-575)/1.6)**2)-.25*np.exp(-((y-311)/2.2)**2)-.12*np.exp(-((np.abs(o)-70)/6)**2)*(y<400))[...,None]
    fb('torso',FT,BT,.72,torso);fb('sleeve',FT,BT,.78,lambda c,o,y,s_,n:neut(c,o,y,s_,n,9)*(1-.25*np.exp(-((o-140)/1.6)**2))[...,None],keep=lambda o,y:np.clip(o,40,140))
    def sho(c,o,y,s_,n):
        c=neut(c,o,y,s_,n);return c*(1-.3*np.exp(-((y-738)/1.6)**2)-.18*np.exp(-((y-600)/14)**2)-.15*np.exp(-(np.abs(np.arange(y.shape[1])-y.shape[1]*.5)/1.2)**2)*(y>600))[...,None]
    fb('shorts',FP,BP,.8,sho,keep=lambda o,y:np.maximum(o,26))
for i in range(8):bakeone(i)
def G_(name,c):x,y,w,h=Rc[name];sheet[y:y+h,x:x+w]=np.repeat(c[...,None],3,2) if c.ndim==2 else c
N_=lambda h,w,s,seed=None:(lambda a:a/a.std())(nd.gaussian_filter(rng.normal(size=(h,w)),s,mode='wrap'))
v=np.linspace(0,1,256)[:,None];G_('hair',np.clip(168+34*N_(256,128,(14,1.1))+18*N_(256,128,(30,3))+38*np.exp(-((v-.3)/.09)**2)-45*v**3,40,250))
# strands: noise stretched along v, dark roots, two broken light bands, ragged transparent tips
alpha=np.full((SH_,SW_),255,np.float32)
def strands(w,h,conv=0.,seed=0,per=False):
    r=np.random.default_rng(seed);md='wrap' if per else 'nearest';u=np.linspace(-1,1,w)[None];v=np.linspace(0,1,h)[:,None];f=lambda sv,su:(lambda a:a/a.std())(nd.gaussian_filter(r.normal(size=(h,w)),(sv,su),mode=(('nearest',md))))
    c=22*f(40,.7)+20*f(60,2.2);off=(.05*nd.gaussian_filter1d(r.normal(size=w),1.2,mode=md)*1.7)[None]
    if conv:
        q=np.clip((u/(1-conv*v**2)+1)/2*(w-1),0,w-1);c=nd.map_coordinates(c,[np.repeat(np.arange(h)[:,None],w,1),q],order=1)
    return c,u,v,off
for i in range(6):
    c,u,v,off=strands(48,256,.45,20+i);l=150+c+62*np.exp(-((v+off-.30)/.075)**2)+40*np.exp(-((v-off-.64)/.07)**2)-82*(1-ss(0,.2,v+off))-26*ss(.7,1,v);l=l*(1-.42*np.abs(u)**5)
    G_(f'lock{i}',np.clip(l,34,255));x,y,w,h=Rc[f'lock{i}'];e=1-.10*np.abs(u)**1.5-.13*np.random.default_rng(40+i).random(16).repeat(3)[None];alpha[y:y+h,x:x+w]=np.where(v<e,255,0)
c,u,v,off=strands(256,256,0,31,True);l=112+c*.9+34*np.exp(-((v+off*.7-.42)/.09)**2)-58*(1-ss(0,.16,v))-20*ss(.75,1,v);G_('hcap',np.clip(l,26,235))
x,y,w,h=Rc['hcap'];alpha[y:y+h,x:x+w]=np.where(v<1-.05*np.random.default_rng(5).random(64).repeat(4)[None]-.03*(1+np.sin(np.arange(256)/256*2*np.pi*11))[None]/2,255,0)
c,u,v,off=strands(256,256,0,32,True);l=146+c*1.05+58*np.exp(-((v+off*.7-.45)/.10)**2)+18*np.exp(-((v+off-.75)/.06)**2)-50*(1-ss(0,.14,v))-46*ss(.86,1,v);G_('hpull',np.clip(l,30,255))
x,y,w,h=Rc['hpull'];alpha[y:y+h,x:x+w]=np.where(v<1-.05*np.random.default_rng(6).random(64).repeat(4)[None],255,0)
yy,xx=np.mgrid[-1:1:88j,-1:1:88j];rr=np.hypot(xx,yy);th=np.arctan2(yy,xx);sw=th*2+rr*9;G_('curl',np.clip(140+44*np.sin(sw)+16*np.sin(sw*3+1)+42*np.exp(-((rr-.42)/.16)**2)-62*ss(.6,1,rr)-26*np.exp(-(rr/.16)**2),30,250))
c,u,v,off=strands(64,88,0,33,True);G_('braid',np.clip(152+c*.9+55*np.exp(-((v+off-.45)/.13)**2)-66*np.abs(v*2-1)**3,34,255))
# button shirt: the plain torso folds plus a painted placket, buttons and pocket
def lin(a,p,w,d):return a*(1-d*np.exp(-(p/w)**2))
tx=Rc['torso'];ts=np.mean([sheet[(i//4)*BH+tx[1]:(i//4)*BH+tx[1]+tx[3],(i%4)*BW:(i%4)*BW+256,0] for i in range(8)],0);yy,xx=np.mgrid[0:168,0:256].astype(float)
ts=ts*(1+.03*np.sin(xx/2.1)*(np.sin(yy/40)>-2));ts=lin(lin(ts,xx-120.5,.9,.42),xx-136,.8,.24);ts=lin(ts,xx-122.5,.6,.12)
for by in range(20,166,24):q=np.hypot(xx-128,yy-by);ts=np.where(q<2.4,236-50*(q>1.5),ts);ts=np.where((q>=2.4)&(q<3.2),ts*.66,ts);
px,py=(xx-91)/14,(yy-62)/17;bx=np.maximum(np.abs(px),np.abs(py)+.12*np.abs(px)*(py>0));ts=np.where(np.abs(bx-1)<.055,ts*.58,ts);ts=np.where((bx<.95)&(np.abs(py+.68)<.05),ts*.66,ts);ts=np.where(bx<.95,np.minimum(ts*1.03,255),ts)
G_('btorso',np.clip(ts,40,255))
# waistcoat, apron, scarf, webbing
yy,xx=np.mgrid[0:192,0:192].astype(float);vt=196+7*np.sin(xx*np.pi/3)+5*N_(192,192,.8)+9*N_(192,192,(16,8));ex=np.minimum(xx,191-xx)
vt=lin(lin(vt,ex-7,.9,.34),ex,2.2,.5);vt=lin(lin(vt,yy-184,.9,.3),yy,2,.35)
for sx_ in(34,158):
    q=(np.abs(xx-sx_)<15);vt=np.where(q&(np.abs(yy-132)<4.5),vt*1.12,vt);vt=np.where(q&(np.abs(np.abs(yy-132)-5)<.9),vt*.5,vt)
for by in(88,108,128,148,168):
    q=np.hypot(xx-3.6,yy-by);vt=np.where(q<3.,72,vt);vt=np.where(q<1.2,140,vt)
G_('vest',np.clip(vt,40,250))
yy,xx=np.mgrid[0:256,0:160].astype(float);ap=212+5*np.sin(xx*np.pi/2)*np.sin(yy*np.pi/2)+4*N_(256,160,.8)+12*N_(256,160,(26,8));ex=np.minimum(xx,159-xx);ap=lin(lin(ap,ex-6,.8,.3),ex,1.5,.4);ap=lin(lin(lin(ap,yy-7,.8,.3),yy-247,.8,.3),yy-255,1.6,.4)
q=(np.maximum(np.abs(xx-80)/40,np.abs(yy-168)/22));ap=np.where(np.abs(q-1)<.03,ap*.55,ap);ap=np.where((q<.97)&(np.abs(xx-80)<.9),ap*.62,ap);ap=np.where((q<.97)&(np.abs(yy-152)<.8),ap*.72,ap);ap=ap*(1-.13*ss(150,215,yy)*np.exp(-((N_(256,160,14)-1.4)/.5)**2));G_('apron',np.clip(ap,40,250))
yy,xx=np.mgrid[0:64,0:128].astype(float);sf=196+4*N_(64,128,.7)+12*N_(64,128,(10,4))
for j in range(8):
    for i in range(16):sf=np.where(np.hypot(xx-(i*8+4+(j%2)*4)%128,yy-(j*8+4))<1.7,248,sf)
G_('scarf',np.clip(sf,60,250));yy,xx=np.mgrid[0:64,0:64].astype(float);wb=200+6*N_(64,64,.7)+7*N_(64,64,(3,9));G_('web',np.clip(lin(lin(wb,xx-4,1,.3),xx-59,1,.3),60,250))
v=np.linspace(0,1,256)[:,None];cl=200+3*N_(256,256,.8)+13*N_(256,256,(22,7))+8*np.sin(np.arange(256)/256*2*np.pi*9+3*N_(256,256,(40,20)));cl=cl*(1-.3*np.exp(-((v-.965)/.006)**2)-.22*np.exp(-((v-.03)/.012)**2));G_('cloth',np.clip(cl,60,250))
v=np.linspace(0,1,128)[:,None];G_('leather',np.clip((188+7*N_(128,128,.8)+15*N_(128,128,8)),60,250))
xx=np.arange(128)[None];G_('straw',np.clip(196+26*np.sin(xx*np.pi/4+np.sin(np.arange(128)[:,None]/3)*.5)*np.sign(np.sin(np.arange(128)[:,None]*np.pi/8))+10*N_(128,128,1.2),70,250))
G_('knit',np.clip(185+28*np.sin(xx*np.pi/4)+16*np.sin(np.arange(128)[:,None]*np.pi/3+np.abs(np.sin(xx*np.pi/8))*2)+6*N_(128,128,1),60,250))
# ================= the cast: paint every face and store its shape against the plain head of its sex
FN=len(FACES);b64=lambda a,t:base64.b64encode(np.ascontiguousarray(np.asarray(a).astype(t)).tobytes()).decode();import base64
m0=Ms[1];mf=Ms[5];h0,nh=m0.h0,m0.nh;px=lambda V:np.stack([V[:,0],V[:,1],V[:,2]],1)/SC
def occset(m,gs):F=np.vstack([np.array(m.G[g]) for g in gs]);V=np.array(m.V)/SC;return V[F[:,0]],V[F[:,1]],V[F[:,2]]
def one(i):
    P=FACES[i];m=Ms[1+4*P['sex']];q,mo,n=head(P);v=np.stack([q[:,0],1010-q[:,1],CZ-q[:,2]],1);tri=np.vstack([TP['tri'],TP['ear']]);A,B_,C_=occset(m,('base','shirt'));A,B_,C_=[np.vstack([a,v[tri[:,k]]]) for k,a in enumerate((A,B_,C_))]
    pr=v.copy();ao=occl(pr,n,A,B_,C_,16.,64,1);b=TP['n'];ao[b:]=np.minimum(1,ao[BI_]*.5+.55);ao=np.clip(.14+.92*ao,.3,1)
    nc=FACES[i];e=np.isin(TP['k'],(1,));ao[:b][e]=np.maximum(ao[:b][e],.72);t=paint(P,ao[:b]);ref=np.array(m.V)[h0:h0+nh];d=np.round((v*SC-ref)/2e-4);dm=np.round(mo*[1,-1,-1]*SC/2e-4);assert abs(d).max()<=127 and abs(dm).max()<=127,(i,abs(d).max(),abs(dm).max())
    return i,t,dict(p=b64(d,'i1'),m=b64(dm,'i1'),n=b64(np.round(n*127),'i1'),a=b64(np.round(ao*255),'u1'),w=[P.get(k,0) for k in('w','h','d')],h=P['her'],age=P.get('age',0))
from multiprocessing import Pool
fdata=[None]*FN
with Pool(2) as pool:
    # beard: strands along the growth, cut along a ragged edge
    yy,xx=np.mgrid[0:120,0:256];bs=150+20*N_(120,256,(9,.8))+13*N_(120,256,(16,2.4));sheet[4:124,0:256]=np.clip(bs,60,235)[...,None];alpha[4:124,0:256]=np.where(yy-4-58+5*N_(120,256,(.1,2.4))>0,255,0)
    for i,(tx,al),o in pool.imap_unordered(one,range(FN)):fdata[i]=o;x,y=i%8*256,FY+i//8*256;sheet[y:y+256,x:x+256]=tx;alpha[y:y+256,x:x+256]=al
im=Image.fromarray(np.dstack([np.clip(sheet,0,255),alpha]).astype(np.uint8));im.save(OUT+'/../people_full.png');im.save(OUT+'/people.webp',quality=88,method=6,exact=True)
r=lambda a,d:np.round(np.asarray(a,float),d).ravel().tolist()
m=m0;G=m.G;vs=lambda *g:np.unique(np.concatenate([np.array(G[k]).ravel() for k in g]))
HR=[g for g in G if g[:2]=='h_'];HT=[g for g in G if g[:4]=='hat_']
# ================= baked shade: one value per vertex, plus what each outer piece, hat and hairstyle adds to the things under it
def shade(m,tg,oc,far,nr=40):
    ix=np.unique(np.array(m.G[tg]).ravel());return ix,occl(np.array(m.V)[ix]/SC,np.array(m.N)[ix].astype(float),*occset(m,oc),far,nr,2)
TOP=('shirt','bshirt');ARM=('ssleeve','sleeves','jsleeves','arm');LEG=('trousers','shorts','skirt','leg');FT=('shoes','feet','sandals');OUT_=('jacket','coat','vest','apron')
aos=[]
for m in(Ms[1],Ms[5]):
    ao=np.ones(n0);bx=np.array(m.V0)
    for g in m.G:
        if g in('head','ears','beard','pelvis'):continue
        oc={'base','head',g if g in TOP else 'shirt',g if g in ARM else 'ssleeve',g if g in LEG else 'trousers',g if g in FT else 'shoes'}|{g}
        if g in HR+HT:oc={'head','base','shirt',g}
        if g=='leg':oc|={'shorts'};oc-={'trousers'}
        if g=='arm':oc|={'ssleeve'}
        if g in('leg','feet','sandals'):oc={'leg','shorts'} if g=='leg' else {'feet'}
        ix,a=shade(m,g,oc,26. if g not in HR+HT else 14.,28 if g in HR else 40);a=np.clip(.22+.88*a,.25,1)
        x,y,z=np.abs(bx[ix,0]),bx[ix,1],bx[ix,2]
        # the model is baked with its arms out: add the shade under them when they hang
        if g in TOP+OUT_:a=a*(1-.30*ss(44,64,x)*ss(338,352,y)*(1-ss(430,500,y)))
        if g in ARM:n=np.array(m.N)[ix];a=a*(1-.25*ss(0,-.8,n[:,1])*(1-ss(180,250,x)))
        if g in HR+HT:a=.35+.65*a
        if g=='bshirt':a=np.maximum(a,.72*ss(372,350,y))
        if g in('arm','base'):a=np.maximum(a,.86*ss(270,290,x))
        if g in('feet','sandals'):a=np.maximum(a,.8)
        ao[ix]=np.minimum(ao[ix],a) if g not in HR+HT else a
    aos.append(b64(np.round(ao*255),'u1'))
cover={}
for g in OUT_+('skirt',)+tuple(HR)+tuple(HT):
    m=Ms[5] if g in('skirt','h_bob','h_long','h_bun','h_tail','h_braid','h_wave','hat_scarf') else Ms[1];I_=[];A_=[]
    tg=('shirt','bshirt','trousers','shorts','skirt','base','ssleeve') if g in OUT_ else ('leg',) if g=='skirt' else ('head','ears','base','shirt','bshirt')
    for t in tg:
        ix,a=shade(m,t,(g,),24. if g in OUT_+('skirt',) else 15.,32);a=np.clip(.28+.78*a,.3,1)
        if t=='head':
            L_=np.ones(nh);L_[ix-h0]=a;I2=TP['id']
            for _ in range(2):
                M_=L_.copy()
                for (r_,c_),v_ in I2.items():
                    if abs(c_)<8:L_[v_]=(M_[I2[r_,c_-1]]+2*M_[v_]+M_[I2[r_,c_+1]])/4 if c_ else (M_[I2[r_,-1]]+M_[I2[r_,1]])/2
            a=L_[ix-h0]
        k=a<.965;I_.append(ix[k]);A_.append(a[k])
    I_=np.concatenate(I_);I_,u=np.unique(I_,return_index=True);cover[g]=[b64(I_,'<u2'),b64(np.round(np.concatenate(A_)[u]*255),'u1')]
# ================= what moves by itself. 1 lids, 2 jaw, 3 breath, 4 cloth and hair ends that trail
mv=np.zeros((n0,2));m=m0;y=m.V0[:,1];x=np.abs(m.V0[:,0]);z=m.V0[:,2]
hr_=TP['rc'][:,0];mv[h0:h0+TP['n'],0]=np.where(np.isin(hr_,(3,4,5,6,7)),1,2);mv[h0+TP['n']:h0+nh,0]=2
for g,lo,hi,k in(('skirt',610,802,1.),('coat',610,805,1.),('apron',545,728,.9),('jacket',540,598,.25),('shirt',545,595,.18),('bshirt',545,595,.18),('trousers',850,965,.22),('shorts',670,747,.25),('vest',550,599,.12)):
    ix=vs(g);w=k*ss(lo,hi,y[ix])**1.4*np.where(z[ix]<446,.4,1);b=ss(446,420,z[ix])*np.exp(-((y[ix]-400)/45)**2)+.25*(y[ix]>310)*np.exp(-((y[ix]-350)/30)**2);up=(w<.02)&(y[ix]<500);mv[ix]=np.stack([np.where(up,3,4),np.where(up,b,w)],1)
for g in HR+HT:
    ix=vs(g);w=.9*ss(275,420,y[ix])**1.2;mv[ix]=np.stack([np.where(w>.01,4,0),w],1)
# vertices that are the same for all four builds of a sex (hair, hats, head) are stored once per sex
VV=[np.round(np.array(k.V)*1e4) for k in Ms];NN=[np.round(np.array(k.N)*127) for k in Ms];same=np.all([np.abs(VV[s_*4+j]-VV[s_*4+1]).max(1)<=1 for s_ in(0,1) for j in range(4)],0);sh_=np.where(same)[0];ow=np.where(~same)[0];print('shared',len(sh_),'own',len(ow))
bits=np.packbits(same.astype(np.uint8),bitorder='little');wr=np.zeros(n0,np.uint8);wr[vs(*HR,*HT)]=1
hvi=vs(*HR);h_0,h_1=hvi[0],hvi[-1]
json.dump(dict(v=3,n=n0,size=[SW_,SH_],tile=[BW,BH],uv=b64(np.round(np.array(m0.UV)*10),'<u2'),skinIndex=b64(m0.SI,'u1'),skinWeight=b64(np.round(np.array(m0.SW)*255),'u1'),slot=b64(m0.SL,'u1'),tm=b64(m0.TM,'u1'),mv=b64(np.round(mv*[1,250]),'u1'),
 groups={g:b64(np.array(f).ravel(),'<u2') for g,f in m0.G.items()},bones=[dict(name=n,parent=q) for n,q in zip(BN,PAR)],
 hair=dict(first=int(h_0),lift=b64(np.clip(np.round(m0.lift[h_0:h_1+1]*4),0,255),'u1'),o=[round(float(q),4) for q in m0.O]),warp=b64(np.packbits(wr,bitorder='little'),'u1'),
 same=b64(bits,'u1'),sexes=[dict(p=b64(VV[k][sh_],'<i2'),n=b64(NN[k][sh_],'i1'),a=a) for k,a in zip((1,5),aos)],builds=[dict(p=b64(VV[i][ow],'<i2'),n=b64(NN[i][ow],'i1'),j=r([Ms[i].J[n] for n in BN],4)) for i in range(8)],
 cover=cover,faces=dict(first=int(h0),count=int(nh),step=2e-4,x=0,y=FY,w=256,cols=8,list=fdata)),open(OUT+'/people.json','w'),separators=(',',':'))
tc={g:len(f) for g,f in m0.G.items()};print(tc);print('dressed, hidden limbs left out:',sum(tc[k] for k in('base','head','ears','beard','trousers','bshirt','jacket','jsleeves','shoes','h_wave')))
