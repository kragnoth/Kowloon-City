from navlib import *
def f(pg):
    J=pg.evaluate;J("W.setMode('ps3');W.tab('past');W.enter();document.getElementById('introgo').click()");J(STEP,3);pg.wait_for_timeout(6500)
    at="""(id)=>{const c=W.city(),n=W.npcs().find(n=>n.id==id),t=n.p.S,s=W.hero.p.S;for(let i=0;i<12;i++)c.stream({x:t.x,y:t.y,z:t.z});const q={x:t.x+Math.sin(t.yaw)*1.2,z:t.z+Math.cos(t.yaw)*1.2,y:t.y||0};c.collide(q,.22);Object.assign(s,{x:q.x,z:q.z,y:t.y||0,gy:t.y||0,yaw:t.yaw+Math.PI,spd:0});W.cut();W.Cm.yaw=t.yaw+.3;for(let i=0;i<25;i++)W.step(.033);W.hud();W.render();return W.focus()?.id}"""
    for who in('wan','cheung','lau','kwok','raymond'):
        a=J(at,who);l=[a]
        for _ in range(3):J("document.getElementById('c').focus()");pg.keyboard.press('x');J(STEP,2);l.append(J("W.focus()?.id"))
        print(who,l,J("document.getElementById('prompt').textContent"));shot(pg,'sw_'+who)
session(f,900,560)
