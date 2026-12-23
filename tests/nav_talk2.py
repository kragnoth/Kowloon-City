from navlib import *
W_,H_,tag=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];tc=len(sys.argv)>4
near="""(id)=>{const c=W.city(),s=W.hero.p.S,n=W.npcs().find(n=>n.id==id),t=n.p.S;for(let i=0;i<10;i++)c.stream({x:t.x,y:t.y,z:t.z});const q={x:t.x+Math.sin(t.yaw)*1.2,z:t.z+Math.cos(t.yaw)*1.2,y:t.y||0};c.collide(q,.22);Object.assign(s,{x:q.x,z:q.z,y:t.y||0,gy:t.y||0,spd:0,yaw:t.yaw+Math.PI});W.Cm.yaw=t.yaw+.35;W.Cm.pitch=.12;for(let i=0;i<30;i++)W.step(.03);W.hud();W.render()}"""
def f(pg):
    s=lambda n:shot(pg,f'{tag}_{n}')
    pg.evaluate("W.setMode('ps3');W.tab('past');W.enter();document.getElementById('introgo').click()");pg.evaluate(STEP,5);pg.wait_for_timeout(6500)
    pg.evaluate(near,'kwok');s('near');pg.evaluate("document.getElementById('prompt').click()");pg.evaluate(STEP,30);pg.wait_for_timeout(200);s('talk1')
    pg.keyboard.press('1');pg.wait_for_timeout(100);s('talk2');pg.keyboard.press('1');pg.wait_for_timeout(100);pg.evaluate(STEP,1);s('talk3');pg.keyboard.press('Escape')
    pg.evaluate(near,'wan');pg.evaluate("W.use()");pg.evaluate(STEP,30);pg.evaluate("document.querySelector('[data-k=\"~shop\"]').click()");pg.wait_for_timeout(100);s('shop');pg.keyboard.press('Escape')
    pg.evaluate("W.rpg.openTab('map');[...document.querySelectorAll('.floors button')][0].click()");pg.wait_for_timeout(300);s('map6');pg.evaluate("[...document.querySelectorAll('.floors button')].at(-4).click();document.querySelectorAll('.spotrow')[3].click();[...document.querySelectorAll('.floors button')].at(-4).click()");pg.wait_for_timeout(300);s('map3')
    pg.evaluate("W.rpg.openTab('set');document.querySelector('.opts').scrollTop=9999");pg.wait_for_timeout(200);s('set2');pg.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith('Begin a new life')).click()");pg.wait_for_timeout(200);s('sure')
session(f,W_,H_,touch=tc)
