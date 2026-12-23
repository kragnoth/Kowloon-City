from navlib import *
import sys
T_=sys.argv[1]
def f(pg):
    J=pg.evaluate;J("W.setMode('ps3');W.tab('past');W.enter();document.getElementById('introgo').click()");J(STEP,3);pg.wait_for_timeout(500);pg.add_style_tag(content='#hud,.wc-bar,.rpg-toasts,#low,#mini{display:none!important}')
    for i,(x,z,y,yaw,pit) in enumerate([('sq',0,0,2.4,.05),('sq',0,0,.6,-.25),('alley',0,0,0,.1)]):
        J("""([w,yaw,pit])=>{const c=W.city(),s=W.hero.p.S;let p=[c.spawn[0],c.spawn[1]];if(w=='alley'){const o=c.open.filter(([x,z])=>!(x>=c.sq[0]-1&&x<=c.sq[2]&&z>=c.sq[1]-1&&z<=c.sq[3]));const q=o[Math.floor(o.length*.37)];p=[(q[0]+.5)*2.8,(q[1]+.5)*2.8]}Object.assign(s,{x:p[0],z:p[1],y:0,gy:0});for(let i=0;i<9;i++)c.stream({x:s.x,y:0,z:s.z});W.cut();W.Cm.yaw=yaw;W.Cm.pitch=pit}""",[x,yaw,pit])
        for h in (7,12,18,22):
            J("([h,yaw,pit])=>{W.hours.test.set(h,3);W.hours.test.settle();for(let i=0;i<12;i++){W.Cm.yaw=yaw;W.Cm.pitch=pit;W.step(.033)}W.render()}",[h,yaw,pit]);shot(pg,f'd{T_}_{i}_{h}')
session(f,900,560)
