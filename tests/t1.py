from shot import *
import time
def f(pg):
    print(pg.evaluate("(()=>{const t=performance.now();W.build(1987);const c=W.city();return [performance.now()-t,c.verts,c.rooms.length,c.open.length,c.lights.length,W.npcs().length]})()"))
    o=[]
    base={'sex':0,'build':1,'height':1,'face':1,'skin':2,'hair':1,'hairC':0,'beard':0,'shirt':0,'sleeves':0,'legs':0,'pants':2,'feet':0,'shoes':3,'outer':0,'outerC':8,'hat':0,'hatC':6}
    import json
    V=[({},.3,'body'),({},1.7,'body'),({'face':5,'sex':1,'hair':3,'legs':1,'feet':1,'shirt':4},.3,'body'),({'build':3,'face':3,'beard':1,'outer':1,'legs':1,'feet':1},-.5,'body'),({'sex':1,'build':3,'face':7,'hair':4,'outer':2,'legs':1,'feet':1},2.7,'body'),
       ({},.3,'head'),({'face':3,'beard':1,'hat':3},.6,'head'),({'face':5,'sex':1,'hair':6},1.2,'head'),({'face':6,'sex':1,'hair':5,'skin':5},.0,'head'),({'face':2,'hat':1,'hair':3},.4,'head')]
    pg.evaluate("W.setMode('ps3')")
    for l,y,t in V:
        o.append(grab(pg,f"W.setLook({json.dumps({**base,**l})});W.tab('{t}');W.Cm.yaw={y};W.Cm.pitch=.04;for(let i=0;i<40;i++)W.step(.03)").crop((0,0,560,720)).resize((400,514)))
    sheet(o,5,'../a.png')
    pg.evaluate("W.enter()")
    o=[]
    for i,(x,y,p) in enumerate(((0,0,.1),(0,1.6,.1),(0,3.1,-.35),(9,0,.1),(25,1.57,.05),(60,.8,.1))):
        o.append(grab(pg,f"const c=W.city(),q=c.open[{x}*7%c.open.length];if({x}){{W.hero.p.S.x=(q[0]+.5)*2.8;W.hero.p.S.z=(q[1]+.5)*2.8}};W.setMode('{['ps3','ps2'][i%2]}');W.Cm.yaw={y};W.Cm.pitch={p};W.Cm.dist=2.7;for(let i=0;i<30;i++)W.step(.03)").resize((960,540)))
    sheet(o,2,'../b.png');print(pg.evaluate("JSON.stringify(W.info())"))
session(f,1280,720)
