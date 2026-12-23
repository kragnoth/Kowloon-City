from up import *
def f(pg):
    o=[];pg.evaluate("W.tab&&W.tab('past');W.enter();document.getElementById('intro')&&(document.getElementById('intro').style.display='none')");pg.wait_for_timeout(2500)
    for i,(k,yaw,pit,d) in enumerate(((3,0,-.35,2.4),(17,1.57,-.1,2.4),(40,3.14,-.3,2.4),(71,-1.57,-.2,2.4),(110,0,-.5,2.4),(150,1.57,-.15,2.4),(200,0,-.3,2.4),(260,3.14,-.1,2.4))):
        o.append(grab(pg,f"const c=W.city(),q=c.open.filter(([x,z])=>!c.cover[z*32+x])[{k}%c.open.length],s=W.hero.p.S;W.setMode('ps3');Object.assign(s,{{x:(q[0]+.5)*2.8,z:(q[1]+.5)*2.8,y:0,gy:0,spd:0}});W.Cm.yaw={yaw};W.Cm.pitch={pit};W.Cm.dist={d};W.Cm.cur=.5;for(let i=0;i<25;i++)W.step(.03)").resize((960,540)))
    sheet(o,2,'../b.png')
if __name__=='__main__':session2(f,1280,720)
