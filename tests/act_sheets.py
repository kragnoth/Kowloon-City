# every acting clip at a few moments, front and side: act_sheets.py OUT [clip ...]
import sys,math;sys.path.insert(0,'../tests')
from face_shot import *
O=sys.argv[1] if len(sys.argv)>1 else '/tmp/act';os.makedirs(O,exist_ok=True)
MOK=dict(sex=0,build=2,height=1.14,muscle=1,face=28,eyes=1,skin=2,hair=9,shirt=12,top=0,sleeves=0,legs=1,pants=1,feet=1,shoes=12,outer=0,hat=0)
A=dict(sex=1,build=1,face=5,hair=6,skin=2,shirt=0,top=1,sleeves=1,legs=1,pants=9,feet=1,shoes=3);B=dict(sex=0,build=3,face=2,hair=9,hairC=5,skin=2,shirt=6,top=0,sleeves=0,legs=1,pants=2,feet=1,shoes=3)
T_=dict(solo=[1,1.9,2.8,3.8,6.2,7.4,8.2,9.6,11.2,12.6],ballet=[2.6,6,10,16],bow=[1],wave=[.45,.7],nod=[.25],no=[.25],laugh=[.5,1.2],shrug=[.8],point=[1],give=[1],take=[.9,1.8],clap=[.6,.8],sit=[1],eat=[.6,1.2],carry=[1],reach=[1.4],sweep=[.65,1.35],counter=[.7,1.5,2.4],wipe=[.5,1],hammer=[.5,1.55],write=[.8,1.8],hips=[2],fold=[3],behind=[2],neck=[1.1],stretch=[1.7],watch=[1.2],look=[1.4,3.4],shift=[2])
def run(pg):
    n=sys.argv[2:] or list(T_);ims=[]
    for c in n:
        for i,t in enumerate(T_[c]):
            l=MOK if c in('solo','ballet') else B if n.index(c)%2 else A
            for y in(0,1.57):ims.append(grab(pg,f'{c} {t}' if y==0 else '',look=l,clip=c,n=int(t/.02),dt=.02,yaw=y,y=1.08,d=5,fov=31,w=240,h=320,S=dict(spd=0)))
    sheet(ims,10,O+'/act.png')
session(run)
