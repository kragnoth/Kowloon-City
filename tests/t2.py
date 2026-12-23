from shot import *
import json
def f(pg):
    o=[]
    base={'sex':0,'build':1,'height':1,'face':1,'skin':2,'hair':1,'hairC':0,'beard':0,'shirt':0,'sleeves':0,'legs':0,'pants':2,'feet':0,'shoes':3,'outer':0,'outerC':8,'hat':0,'hatC':6}
    V=[({},.3,'body'),({'face':5,'sex':1,'hair':3,'legs':1,'feet':1,'shirt':4,'sleeves':1},1.2,'body'),({'build':3,'face':3,'beard':1,'outer':1,'legs':1,'feet':1},-.4,'body'),({'sex':1,'build':3,'face':7,'hair':4,'outer':2,'legs':1,'feet':1},2.5,'body'),({'sex':1,'build':0,'face':4,'hair':7,'legs':0,'feet':1,'skin':5,'shirt':6},-.3,'body'),
       ({'face':3,'beard':1,'hat':3},.6,'head'),({'face':5,'sex':1,'hair':6},.9,'head'),({'face':6,'sex':1,'hair':5,'skin':5},.0,'head'),({'face':0,'hat':2,'hair':1},.4,'head'),({'face':7,'sex':1,'hair':3,'hairC':7},-.4,'head')]
    pg.evaluate("W.setMode('ps3')")
    for l,y,t in V:
        o.append(grab(pg,f"W.setLook({json.dumps({**base,**l})});W.tab('{t}');W.Cm.yaw={y};W.Cm.pitch=.04;for(let i=0;i<40;i++)W.step(.03)").crop((150,0,570,720)).resize((400,686)))
    sheet(o,5,'../a.png')
    pg.evaluate("W.enter()");o=[]
    # rooms by kind, then alleys while walking
    print(pg.evaluate("W.city().rooms.reduce((a,r)=>(a[r.kind]=(a[r.kind]||0)+1,a),{})"))
    for i,k in enumerate(('flat','shop','tea','clinic')):
        o.append(grab(pg,f"const r=W.city().rooms.find(r=>r.kind=='{k}'&&r.cells.length>1),q=r.F.at(1.4,0,1.6);W.setMode('ps3');const s=W.hero.p.S;s.x=q[0];s.z=q[2];W.Cm.yaw=Math.atan2(r.nx,r.nz);W.Cm.pitch=.16;W.K.KeyW=1;W.Cm.dist=2.4;for(let i=0;i<66;i++)W.step(.03);W.K.KeyW=0;for(let i=0;i<20;i++)W.step(.03);document.title=W.city().region(s.x,s.z)+' '+W.Cm.cur.toFixed(2)").resize((960,540)));print(k,pg.title())
    for i in range(4):
        o.append(grab(pg,f"const c=W.city(),q=c.open.filter(([x,z])=>!c.cellFree(x-1,z)&&!c.cellFree(x+1,z)&&c.cellFree(x,z-1)&&c.cellFree(x,z-2))[{i*9+2}],s=W.hero.p.S;W.setMode('{['ps3','ps2','n64','ps3'][i]}');s.x=(q[0]+.5)*2.8;s.z=(q[1]+.5)*2.8;W.Cm.yaw=0;W.Cm.pitch={[-.1,.05,.05,-.45][i]};W.Cm.dist=2.7;W.K.KeyW=1;for(let i=0;i<40;i++)W.step(.03)").resize((960,540)))
    sheet(o,2,'../b.png');print(pg.evaluate("JSON.stringify(W.info())"))
session(f,1280,720)
