import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from names import fs
import numpy as np
from PIL import Image
from scipy import ndimage as nd
# (front, side, back) sheets for each build: men lean->stocky, then women lean->sturdy
SETS=[(30,11,26),(28,10,25),(18,9,23),(17,8,22),(3,5,19),(2,6,20),(1,12,27),(14,7,21)]
def img(i): return np.asarray(Image.open(fs[i]).convert('RGB')).astype(np.float32)
def edges(a,x0,x1,th=11):
    """outermost silhouette edges per row inside [x0,x1], robust to the grey shorts"""
    bg=np.median(np.concatenate([a[:,4:20],a[:,-20:-4]],1),1); bg=nd.gaussian_filter1d(bg,25,axis=0)[:,None]
    d=nd.gaussian_filter(np.abs(a-bg).max(2),.8); q=d>th; q=nd.binary_opening(q,np.ones((2,3)))
    L=np.full(len(a),np.nan);R=L.copy()
    for y in range(180,1015):
        w=np.where(q[y,x0:x1])[0]
        if len(w): L[y]=x0+w[0];R[y]=x0+w[-1]+1
    return nd.median_filter(L,9),nd.median_filter(R,9)
# ================= heads: one sculpted topology, every face moves its own vertices. Units are sheet px: x sideways, y down, s towards the back
import cv2,numba as nb
def ss(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def skull(sex,_c={}):
    """width, front and back of the skull per row, from the average build of each sex, without the nose"""
    if sex in _c:return _c[sex]
    f,sd,_=[img(i) for i in SETS[1+4*sex]];L,_=edges(f,250,614);A,_=edges(sd,350,560);_,B=edges(sd,380,560)
    sm=lambda v,y,k=4:float(np.nanmedian(v[int(y)-k:int(y)+k+1]));W=lambda y,k=4:432-sm(L,y,k)
    wy=[186,190,197,208,222,236,250,262,272,281,289,296,301];wh=[4,W(191),W(198),W(208),W(222),W(230)+.5,(W(230)+W(268))/2,W(267),W(272),W(280),W(286)-3,18,7]
    Af=lambda y:sm(A,y,1);fy=[186,190,195,202,211,220,230,240,250,262,270,280,288,295,301];n=Af(226);fv=[436,Af(190),Af(195),Af(202),Af(211),Af(220),n,n+1,n+.4,n-.4,n-1,n+.6,n+1.4,n+8,n+27]
    by=[186,190,198,206,216,226,238,250,262,272,282,290,297,301];bv=[440,sm(B,190,1),sm(B,198,1),sm(B,206,2),sm(B,216,2),sm(B,226,2),sm(B,238,2),sm(B,250,2),470,462,450,438,426,418]
    _c[sex]=(lambda y:np.interp(y,wy,wh),lambda y:np.interp(y,fy,fv),lambda y:np.interp(y,by,bv),sm(L,284,2));return _c[sex]
NR=20;EYE=(3,7);LIPC=4     # rows and columns of the front patch; columns run -8..8
BR=[0,1,2,4,8,11,15,18,19];BA=[79,100,125,152,180]
def topo():
    V=[];T_=[];rc=[];uv=[];kd=[];cid={}
    def v(r,c,u,w,k=0):V.append(1);rc.append((r,c));uv.append((u,w));kd.append(k);return len(V)-1
    Y0=[189,198,212,229.5,237,242.4,243.4,243.4,247.5,252.5,257.6,262.2,266.4,270.2,270.2,274.6,279.4,287,294.5,300]
    vy=lambda y:float(np.interp(y,[186,212,226,290,301],[0,24,52,196,207.5]))
    X0=[[0,3,6,9.3,13,16.7,20.5,24.4,29.5]]*20
    for r in range(NR):
        for c in range(-8,9):cid[r,c]=v(r,c,128+np.sign(c)*X0[r][abs(c)]*2.5,vy(Y0[r]))
    quad=lambda a,b,c,d:T_.extend([[a,b,c],[b,d,c]])
    for r in range(NR-1):
        if r in(6,13):continue
        for c in range(-8,8):
            if r==5 and not(EYE[0]<=min(abs(c),abs(c+1)) and max(abs(c),abs(c+1))<=EYE[1]):continue
            a,b,d,e=cid[r,c],cid[r+1,c],cid[r,c+1],cid[r+1,c+1]
            # flip the diagonal so the two halves mirror each other
            if c<0:T_.extend([[a,b,d],[b,e,d]])
            else:T_.extend([[a,b,e],[a,e,d]])
    for sg in(-1,1):
        for r in BR:
            for k in range(5):cid[r,sg*(9+k)]=v(r,sg*(9+k),128+sg*(73.7+(127.3-73.7)*[.24,.46,.66,.84,1][k]),vy(Y0[r]))
        for i in range(len(BR)-1):
            a,b=BR[i],BR[i+1];x,y=cid[a,sg*9],cid[b,sg*9];col=[cid[r,sg*8] for r in range(a,b+1) if r not in(5,6,13)];h=len(col)//2;q=[]
            for j in range(len(col)-1):q.append([col[j],col[j+1],x if j<h else y])
            q.append([col[h],y,x])
            for k in range(9,13):
                p,s_,t,u=cid[a,sg*k],cid[b,sg*k],cid[a,sg*(k+1)],cid[b,sg*(k+1)];q+=[[p,s_,t],[s_,u,t]]
            T_.extend(q if sg>0 else [[a_,c_,b_] for a_,b_,c_ in q])
    top=v(-1,0,128,0);ring=[cid[0,c] for c in range(-13,14)]
    for a,b in zip(ring[:-1],ring[1:]):T_.append([top,a,b])
    # eyeballs: 5x3 patches with their own texture; mouth: a pocket behind the lips
    eye={}
    for sg in(-1,1):
        for j in range(3):
            for i in range(5):eye[sg,j,i]=v(30+j,sg*i,32+(i-2)*14*sg,232+(j-1)*18,1)
        for j in range(2):
            for i in range(4):
                a,b,d,e=eye[sg,j,i],eye[sg,j+1,i],eye[sg,j,i+1],eye[sg,j+1,i+1];q=[[a,b,d],[b,e,d]];T_.extend(q if sg>0 else [[x,z,y] for x,y,z in q])
    mo={}
    for j in range(3):
        for c in range(-4,5):mo[j,c]=v(40+j,c,112+c*11,210+[2,22,42][j],2)
    for j in range(2):
        for c in range(-4,4):quad(mo[j,c],mo[j+1,c],mo[j,c+1],mo[j+1,c+1])
    nskin=len(V);E_=[]
    # ear: root, back of the rim, rim edge, inside of the rim, bowl
    ear={}
    for sg in(-1,1):
        for j in range(4):
            for k in range(9):
                a=np.radians(-100+k*40);R=[23,21,17,10][j];ear[sg,j,k]=v(50+j,sg*(k+1),186+np.cos(a)*R*.72*1,232+np.sin(a)*R)
        ear[sg,4,0]=v(54,sg,186,232)
        for j in range(3):
            for k in range(8):
                a,b,d,e=ear[sg,j,k],ear[sg,j+1,k],ear[sg,j,k+1],ear[sg,j+1,k+1];q=[[a,d,b],[b,d,e]];E_.extend(q if sg>0 else [[x,z,y] for x,y,z in q])
        for k in range(8):q=[ear[sg,3,k],ear[sg,3,k+1],ear[sg,4,0]];E_.append(q if sg>0 else [q[0],q[2],q[1]])
    return dict(n=len(V),rc=np.array(rc),uv=np.array(uv,float),k=np.array(kd),tri=np.array(T_),ear=np.array(E_),id=cid,eye=eye,mo=mo,eid=ear,top=top,nskin=nskin)
TP=topo()
XS=np.array([[0,3,6,9,12.5,16,20,24,28]]*3+[[0,3.4,6.8,10.2,14,18,22,25.6,29.6],[0,2.8,5.4,8.8,12.6,16.4,20.2,24,29.6],[0]*9,[0]*9,[0]*9,[0,3,6,9.4,13,16.8,20.7,24.8,30.2],
 [0,3.1,6.2,9.8,13.6,17.4,21.4,25.6,30.6],[0,3.6,7.3,9.4,13.6,17.6,21.6,25.8,30.6],[0,2.9,7.0,9.2,13.2,17.4,21.4,25.6,30.2],[0,2.1,5.2,8.6,12.6,16.8,21,25,29.6],[0,2.6,5.6,8.7,11.8,16.2,20.4,24.6,29.2],[0,2.6,5.6,8.7,11.8,16.2,20.4,24.6,29.2],
 [0,2.8,5.8,8.8,12.2,16,20,24,28.4],[0,3,6,9,12.4,15.8,19.5,23.3,27.4],[0,3.3,6.5,9.6,12.8,15.8,18.9,22,25.2],[0,3.0,5.9,8.6,11.2,13.8,16.4,19,21.6],[0,2,4,6,8,9.6,11,12.4,13.6]],float)
# relief in px towards the viewer over the plain skull
FS=np.array([[0]*9]*3+[[.6,1.0,1.6,2.2,2.5,2.4,2.1,1.5,.1],[1.0,-.2,-2.0,-3.4,-3.2,-2.7,-2.5,-1.9,-.2],[0]*9,[0]*9,[0]*9,[4.4,2.5,-1.0,-2.0,-1.6,-1.2,-1.0,-.3,.5],
 [7.4,5.0,1.0,-.7,-.3,.5,1.2,1.7,1.1],[11.0,8.4,4.2,-.4,.0,.6,1.1,1.2,.5],[7.2,5.8,3.9,-.5,.1,.4,.5,.2,.0],[3.2,3.4,2.6,1.1,.3,.1,0,0,0],[4.5,4.2,2.9,1.2,-.9,-.3,0,0,0],[4.1,3.8,2.6,1.0,-.9,-.3,0,0,0],
 [3.2,3.1,2.2,.8,-.3,-.1,0,0,0],[-.4,-.3,-.2,-.3,-.3,-.1,0,0,0],[2.8,2.6,2.0,1.2,.4,0,0,0,0],[1.4,1.2,.8,.4,0,0,0,0,0],[0]*9],float)
def SK(P):return dict(w=0,h=0,d=0)|{k:P[k] for k in('w','h','d') if k in P}
def warp(q,P):
    """whole-head proportions, shared with hair, hats and the game code"""
    w,h,d=[P.get(k,0) for k in('w','h','d')];q=np.array(q,float);m=1-ss(286,335,q[...,1]);q[...,0]*=1+w*m;y=q[...,1];q[...,1]=np.where(y<238,238+(y-238)*(1+h),y);q[...,2]=440+(q[...,2]-440)*(1+d*m);return q
def face(P):
    """positions of every head vertex for one set of traits, plus the closed-lid and open-jaw offsets"""
    g=lambda k,d=0.:P.get(k,d);sex=P['sex'];W,Cf,B,_=skull(sex);X_=XS.copy();F=FS.copy();n=TP['n'];q=np.zeros((n,3));mo=np.zeros((n,3));C=TP['id'];rng=np.random.default_rng(P.get('seed',1)*7+3);age=g('age')
    ex,ey=16.2+g('ex'),242+g('ey');ew,eo=7.4*(1+g('ew')),2.75*(1+g('eo'))*(1.08 if sex else 1);tl=.9+g('et')
    tip,bas=257.6+g('nl'),262.2+g('nl');my=270.4+g('my')+.35*g('nl');ch=g('cl')
    Y=np.repeat(np.array([189,198,212,229.5+g('by'),ey-4.9-g('lid'),0,0,0,ey+5.4,ey+10.4,tip,bas,my-3.6*(1+g('mu')),my,my,my+4.3*(1+g('ml')),my+8.8+ch*.3,287+ch,294.6+ch*1.1,300+ch*.6])[:,None],9,1).astype(float)
    # lids: edge rows follow the eye outline; elsewhere the rows meet
    ec=np.array([-1,-.44,.08,.58,1.]);t=np.array([0,.80,1.,.86,0]);
    X_[4,3:8]=ex+ec*ew*1.05;
    for r in(5,6,7):X_[r]=np.r_[0,2.6,5.2-.0*ex,ex+ec*ew,30.];X_[r,2]=(X_[r,3]+2.6)/2
    tilt=np.r_[1.0*tl,0,0,0,-1.2*tl];tilt[1:4]=np.interp(ec[1:4],[-1,1],[1.0*tl,-1.2*tl])
    ye=np.r_[ey+.8,ey+.8,ey+.8,ey+tilt,ey]
    up=np.r_[0,0,0,t*eo*(1+g('up')),0];dn=np.r_[0,0,0,np.array([0,.62,.78,.66,0])*eo,0]
    Y[6]=ye-up;Y[7]=ye+dn;Y[5]=Y[6]-np.r_[0,0,0,.25,1.,1.15,1.15,.8,0]*(1.12 if sex else .95)
    Y[4,3:8]=np.minimum(Y[4,3:8]+tilt*.8+np.array([1.6,.4,0,.3,1.4]),Y[5,3:8]-.5);Y[4,:3]+=[.5,.5,.8]
    Y[3]+=np.array([1.2,1.,.4,0,-.5,-.8,-.5,.6,2.])*(1+g('ba'));Y[8,3:8]+=tilt*.4+[-.6,.2,.4,.2,-.4];Y[8,:3]-=[1.5,1.2,.4]
    Y[9,4:]+=[.2,.4,.4,.2,-.4];Y[10,1:3]+=[.3,.7];Y[10,0]-=g('nu')*1.3;Y[11,0]+=.4-g('nu')*.4;Y[11,1]+=.1;Y[11,2]-=.2;Y[11,3:]-=.4
    Y[12]+=np.array([.75,.0,.25,1.1,2.2,2.0,1.5,1,.5]);Y[13]+=np.array([.1,-.15,0,.1,.3-g('mc'),.3,0,0,0]);Y[14]=Y[13];Y[15]+=np.array([.1,0,-.3,-.9,-2.0,-1.4,-1,-.6,0])
    Y[17]-=np.array([0,0,.1,.3,.7,1.3,2.,3.,4.]);Y[18]-=np.array([0,0,.2,.6,1.3,2.5,4.,5.6,7.4]);Y[19]-=np.array([0]*5+[.5,1,1.5,2])
    # widths
    X_[10,1:3]*=1+g('nw')*np.array([.7,1.]);X_[11,1:3]*=1+g('nw');X_[9,1:3]*=1+g('nw')*.6+g('bw');X_[8,1:3]*=1+g('bw');X_[10:12,3]=np.maximum(X_[10:12,3],X_[10:12,2]+1.8)
    mw=1+g('mw');X_[12:16,1:5]*=np.array([1+g('mw')*.5,1+g('mw')*.8,mw,mw]);X_[12:16,5]=np.maximum(X_[12:16,5],X_[12:16,4]+3)
    jw=1+g('jw');cw=1+g('cw');X_[15,6:]*=1+(jw-1)*.6;X_[16,5:]*=1+(jw-1)*.8;X_[17]*=np.interp(np.arange(9),[0,4,8],[cw,cw,(jw+cw)/2]);X_[18]*=np.interp(np.arange(9),[0,4,8],[cw,cw,jw]);X_[9:12,7:]*=1+g('cb')*.012
    # depth
    F[3]+=g('br')*np.array([.7,.9,1,1.1,1.1,1,.9,.6,0])-.9*sex*np.array([.5,.7,.9,1,1,.9,.7,.4,0]);so=g('so');F[4]-=so*np.array([.3,.5,.8,1,1,1,.9,.6,0]);F[4,3:8]+=g('puff')*np.array([.6,1.2,1.4,1.3,.7]);F[8,3:7]+=g('bag')*np.array([.4,.8,.8,.5])
    nb_=g('nb');F[4,:2]+=[nb_*1.0,nb_*.5];F[8,:3]+=[nb_*1.3+g('hump'),nb_*.8+g('hump')*.5,nb_*.3];F[9,:3]+=[nb_*.8+g('hump')*.9,nb_*.4+g('hump')*.4,0];F[10,:3]+=g('nt')*np.array([1.,.8,.4]);F[9,0]+=g('nt')*.4;F[11,:3]+=g('nt')*np.array([.7,.6,.4])+g('nu')*np.array([.6,.3,0])
    cb=g('cb');F[8,5:]+=cb*np.array([.2,.5,.8,.5]);F[9,4:]+=cb*np.array([.2,.6,1,1.1,.8]);F[10,5:]+=cb*np.array([.2,.4,.5,.3])
    cf=g('cf');F[10,4:8]+=cf*.4;F[11,4:]+=cf*np.array([.6,1,1.1,.9,.5]);F[12,5:]+=cf*np.array([.9,1.2,1.1,.8]);F[13:16,5:]+=cf*np.array([.8,1.2,1.2,.9])
    mp=g('mp');F[12,:4]+=mp*np.array([.8,.8,.6,.3]);F[13:16,:4]+=mp*np.array([1.,1,.8,.4]);F[13,:3]+=g('mu')*1.0;F[14:16,:3]+=g('ml')*1.0
    cp=g('cp');F[17,:5]+=cp*np.array([1,1,.9,.6,.3]);F[18,:5]+=cp*np.array([.9,.9,.8,.5,.2]);F[16,:4]-=max(0,cp)*.15
    # age: sagging cheek and jowl, thinner lips
    F[12,4:6]+=age*np.array([.5,.7]);F[15,4:7]+=age*np.array([.5,1.,.7]);F[16,4:7]+=age*np.array([.6,1.4,.9]);F[13:16,:3]-=age*.5;F[9,5:8]-=age*.4;F[11,3]-=age*.4;Y[17,4:7]+=age*np.array([.5,1.2,.9]);F[4,3:8]+=age*.3
    def surf(x,y):
        w=W(y)*(1+(g('jw')*ss(262,284,y)) );c=Cf(np.minimum(y,301));b=B(y);cz=np.where(y<270,c*.5+b*.5,c*.45+b*.55);sn=np.clip(np.abs(x)/w,0,.985)**(1/.86);return cz-np.sqrt(1-sn**2)**.92*(cz-c)
    for r in range(NR):
        for c in range(9):
            if r<3:
                y=Y[r,c];a=np.radians([0,6.5,13,20,27,34.5,42.5,51,60][c]);x=np.sin(a)**.86*W(y) if c else 0.;s_=float(surf(x,y))
            else:
                y=Y[r,c];x=min(X_[r,c],W(min(y,296))*(1+g('jw')*ss(262,284,y))*(.9 if r<18 else 1.2));s_=float(surf(x,min(y,293 if r<18 else 296)))-F[r,c]
                if r==18:s_=float(surf(x,292))+1.5-F[r,c]
                if r==19:s_=float(surf(0,292))+17+c*.8
            for sg in((1,-1) if c else (1,)):q[C[r,sg*c]]=[x*sg,y,s_]
    # eye rows sit on the ball
    er=9.6;bz=[]
    base=float(surf(ex,ey))+2.5+so*.7-g('puff')*.2
    ball=lambda x,y,g_=0:base+er-np.sqrt(np.maximum((er+g_)**2-(x-ex)**2*.72-(y-ey)**2,4))
    for r in(5,6,7):
        for c in range(9):
            p=q[C[r,c]]
            if 3<=c<=7:s_=ball(p[0],p[1],[1.5,1.25,1.0][r-5]);
            elif c==0:s_=q[C[4,0]][2]*.55+q[C[8,0]][2]*.45
            elif c==1:s_=q[C[4,1]][2]*.55+q[C[8,1]][2]*.45
            elif c==2:s_=q[C[4,2]][2]*.5+q[C[8,2]][2]*.5+.2
            else:s_=(q[C[4,8]][2]+q[C[8,8]][2])/2;p[0]=q[C[4,8]][0]
            for sg in(1,-1):q[C[r,sg*c]][2]=s_;q[C[r,sg*c]][0]=abs(q[C[r,sg*c]][0])*(sg if c else 0) if c!=8 else sg*p[0] if sg>0 else -abs(p[0])
    for c in(3,4,5,6,7):  # the crease never sinks behind the ball
        for sg in(1,-1):p=q[C[4,sg*c]];p[2]=min(p[2],ball(abs(p[0]),p[1],.7)+.6)
    # sides and back
    for r in BR:
        for k,a in enumerate(BA):
            y={0:189,1:198,2:212,4:237,8:248,11:262,15:273,18:285,19:297}[r]+(0 if r<15 else ch*.3);aa=np.radians(a);
            if r==18:y=[281,277,280,286,288][k]+g('jl')
            if r==15:y=[272.5,270,272,275,276][k]
            jj=1+g('jw')*ss(262,284,y)*(1 if k<2 else .3);w=float(W(y))*jj;c_=float(Cf(min(y,290)));b=float(B(y));cz=c_*.5+b*.5 if y<270 else c_*.45+b*.55;sa,ca=np.sin(aa),np.cos(aa);x=np.sign(sa)*abs(sa)**.86*w;s_=cz-np.sign(ca)*abs(ca)**.92*((cz-c_) if ca>0 else (b-cz))
            if r==18 and k<2:x*=[.97,.98][k];s_+=[0,2][k]
            if r==19:x=[13.5,13,12,8,0][k];s_=[424,432,440,447,450][k]
            if r in(8,11) and k==0:x+=cb*.25
            if k==4:x=0.
            for sg in(1,-1):q[C[r,sg*(9+k)]]=[x*sg,y,s_]
    q[TP['top']]=[0,185.6,435]
    # eyeballs
    for sg in(-1,1):
        for j in range(3):
            for i in range(5):x=ex+(i-2)*ew*.56;y=ey+(j-1)*eo*1.35+np.interp(i,[0,4],[tl*.8,-tl]);q[TP['eye'][sg,j,i]]=[sg*x,y,ball(x,y,0)]
    # mouth pocket
    for c in range(-4,5):
        u,l=q[C[13,c]],q[C[14,c]];k=1-abs(c)/4.6;q[TP['mo'][0,c]]=u+[0,0,.5];q[TP['mo'][1,c]]=(u+l)/2+[0,1.5*k,1+6*k];q[TP['mo'][2,c]]=l+[0,0,.5]
    # ears, set into the skull behind the jaw
    es=1+g('ear');eo_=1+g('eout')
    for sg in(-1,1):
        cx,cy,cs=float(W(248))-1.,249.5+age*.8,441.5
        for j in range(4):
            for k in range(9):
                a=np.radians(-100+k*40);lob=1-.28*max(0,np.sin(a));R=[7.2,8.6,8.9,6.2][j]*es;H=[10.2,12.2,12.8,8.8][j]*es*(1.05 if np.sin(a)<0 else 1);out=[-1.2,1.8,3.6,3.0][j]*eo_;bk=.5-.5*np.cos(a)
                u=-np.cos(a)*R*lob;zz=np.sin(a)*H;o=out*(.45+.75*(1 if u>0 else .35))+max(0,u)*.38*eo_*(j>0)
                q[TP['eid'][sg,j,k]]=[sg*(cx+o),cy+zz+u*-.12,cs+u+1.5]
        q[TP['eid'][sg,4,0]]=[sg*(cx+.7),cy+1.5,cs-1.]
    # nobody is perfectly even
    as_=P.get('as',.35)*rng.normal(size=6);d=np.exp(-((q[:,1]-264)/16)**2)*(q[:,2]<420);sk=TP['k']==0
    q[:,0]+=as_[0]*.55*d;q[:,1]+=np.where(q[:,0]>0,1,-1)*np.minimum(1,np.abs(q[:,0])/8)*(as_[1]*.6*np.exp(-((q[:,1]-229)/6)**2)+as_[2]*.4*np.exp(-((q[:,1]-271)/4)**2))*(q[:,2]<420)
    # closing the lids: slide down the ball to meet the lower lid
    for sg in(-1,1):
        for c in range(3,8):
            lo=q[C[7,sg*c]]
            for r,l in((6,.92),(5,.86),(4,.10)):
                p=q[C[r,sg*c]];ty=p[1]+(lo[1]-q[C[6,sg*c]][1])*l;tx=p[0];mo[C[r,sg*c]]=[0,ty-p[1],(ball(abs(tx),ty,[.9,1.5,1.35][r-4])-p[2]) if r>4 else -.2]
            mo[C[7,sg*c]]=[0,-.35 if 3<c<7 else 0,0];mo[C[3,sg*c]]=[0,.35,0]
    # opening the jaw: turn about the hinge in front of the ear
    hy,hs_=258.,438.;an=.17
    def jaw(p,w):
        dy,ds=p[1]-hy,p[2]-hs_;c,s=np.cos(an*w),np.sin(an*w);return np.array([0,dy*c-ds*s-dy,ds*c+dy*s-ds])
    for r in range(14,NR):
        for c in range(-8,9):
            p=q[C[r,c]];a=abs(c);w={14:[1,1,.95,.75,.22,.12,.06,0,0],15:[1,1,1,.9,.6,.4,.25,.1,.03],16:[1,1,1,.95,.85,.7,.5,.3,.14],17:[1,1,1,1,.95,.85,.7,.5,.3],18:[1,1,1,1,.95,.9,.78,.6,.4],19:[.4]*4+[.35,.3,.25,.2,.15]}[r][a];mo[C[r,c]]=jaw(p,w)
            if r==14 and a==4:mo[C[13,c]]=mo[C[14,c]]=jaw(p,.2)+[-.5*np.sign(c),0,0]
    for c in range(-3,4):mo[C[13,c]]=[0,-.55*(1-abs(c)/4),0];mo[C[12,c]]=[0,-.35*(1-abs(c)/4),0]
    for sg in(-1,1):mo[C[18,sg*9]]=jaw(q[C[18,sg*9]],.2);mo[C[12,sg*5]]=[0,.4,0];mo[C[13,sg*5]]=jaw(q[C[13,sg*5]],.12)
    for c in range(-4,5):
        mo[TP['mo'][0,c]]=mo[C[13,c]];mo[TP['mo'][2,c]]=mo[C[14,c]];mo[TP['mo'][1,c]]=mo[C[14,c]]*.5
    e=warp(q+mo,P);q=warp(q,P);return q,e-q
@nb.njit(cache=True)
def _ras(uv,tri,att,w,h,sc,out,ok,zb,zc):
    for t in range(len(tri)):
        a,b,c=tri[t];x0,y0=uv[a,0]*sc,uv[a,1]*sc;x1,y1=uv[b,0]*sc,uv[b,1]*sc;x2,y2=uv[c,0]*sc,uv[c,1]*sc;d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9:continue
        for y in range(max(0,int(min(y0,y1,y2)-.5)),min(h,int(max(y0,y1,y2)+1.5))):
            for x in range(max(0,int(min(x0,x1,x2)-.5)),min(w,int(max(x0,x1,x2)+1.5))):
                px,py=x+.5,y+.5;l1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/d;l2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/d;l0=1-l1-l2
                if l0<-1e-4 or l1<-1e-4 or l2<-1e-4:continue
                if zc>=0:
                    z=l0*att[a,zc]+l1*att[b,zc]+l2*att[c,zc]
                    if z>=zb[y,x]:continue
                    zb[y,x]=z
                ok[y,x]=True
                for k in range(att.shape[1]):out[y,x,k]=l0*att[a,k]+l1*att[b,k]+l2*att[c,k]
def ras(uv,tri,att,w,h,sc=1.,zc=-1):
    out=np.zeros((h,w,att.shape[1]));ok=np.zeros((h,w),bool);zb=np.full((h,w),1e9);_ras(np.asarray(uv,float),np.asarray(tri,np.int64),np.asarray(att,float),w,h,float(sc),out,ok,zb,zc);return out,ok
def normals(q,tri):
    """smooth normals, welded by position; q in sheet px, result in x right, y up, z forward"""
    p=q*[1,-1,-1];_,ix=np.unique(np.round(p,3),axis=0,return_inverse=True);ix=ix.ravel();fn=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]]);a=np.zeros((ix.max()+1,3))
    for k in range(3):np.add.at(a,ix[tri[:,k]],fn)
    n=a[ix];return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
if __name__=='__main__':
    for s in SETS:
        f,sd,b=[img(i) for i in s]
        L,R=edges(f,250,614); A,Bk=edges(sd,380,560)
        print(s)
        for n,v in(('L',L),('R',R),('A',A),('B',Bk)): print(' ',n,[int(v[y]) if v[y]==v[y] else -1 for y in (190,200,212,224,234,244,254,264,274,284,294,304,314,324,410,440,470,500,540,575,600,640,680,720,745,770,800,840,880,920,950,970,985,1000)])
