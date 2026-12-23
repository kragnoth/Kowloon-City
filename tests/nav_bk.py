# holds a bucket in front of every vendor and uses the ring key, as a player would
from navlib import *
def f(pg):
    J=pg.evaluate;J("W.setMode('ps3');W.tab('past');W.enter();document.getElementById('introgo').click();W.rpg.g.give('bucket')");J(STEP,3)
    for who in('wan','lau','chan','siulan','bing'):
        J("""(id)=>{for(const n of W.npcs())if(!n.id)n.p.S.x+=300;W.bag.select(W.bag.slots.findIndex(s=>s&&s.id=='bucket'));const c=W.city(),n=W.npcs().find(n=>n.id==id),t=n.p.S,s=W.hero.p.S;for(let i=0;i<12;i++)c.stream({x:t.x,y:t.y,z:t.z});const q={x:t.x+Math.sin(t.yaw)*1.5,z:t.z+Math.cos(t.yaw)*1.5,y:t.y||0};c.collide(q,.22);Object.assign(s,{x:q.x,z:q.z,y:t.y||0,gy:t.y||0,yaw:t.yaw+Math.PI,spd:0});W.cut();W.Cm.yaw=t.yaw+.3;for(let i=0;i<25;i++)W.step(.033);W.hud();W.render()}""",who)
        J("document.getElementById('c').focus()");pg.keyboard.press('r');a=J("document.querySelector('.ix-ring .t')?.textContent");pg.wait_for_timeout(250);J("document.querySelector('.ix-ring [data-v=item]')?.click()");J(STEP,3);on=J("W.ix.bucket()?.who")
        if who=='lau':shot(pg,'bk')
        print(who,'ring on',a,'| bucket on',on);J("id=>W.use(W.npcs().find(n=>n.id==id))",who);pg.keyboard.press('Escape');J(STEP,2)
    # a staged moment
    J("""()=>{const c=W.city(),n=W.npcs().find(n=>n.id=='mok'),t=n.p.S,s=W.hero.p.S;for(let i=0;i<12;i++)c.stream({x:t.x,y:t.y,z:t.z});const q={x:t.x+1.3,z:t.z,y:t.y};c.collide(q,.22);Object.assign(s,{x:q.x,z:q.z,y:t.y,gy:t.y});W.cut();W.step(.03);W.use(n);window.R0=W.rpg.stage({fx:'jet',actor:'mok'})}""")
    for i,k in enumerate((60,190,150)):J(STEP,k);shot(pg,f'st{i}')
    print('scene',J("[R0,W.stage.on]"));pg.keyboard.press('Space');J(STEP,3);print('after skip',J("[W.stage.on,W.rpg.isOpen(),W.busy()]"));pg.keyboard.press('Escape');J(STEP,10);shot(pg,'st3')
session(f,900,560)
