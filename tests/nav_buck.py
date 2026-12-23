from navlib import *
def f(pg):
    J=pg.evaluate;J("W.tab('past');W.enter();document.getElementById('introgo').click()");J(STEP,3);pg.wait_for_timeout(300)
    J("W.rpg.g.give('bucket');W.bag.refresh?.()");pg.wait_for_timeout(100)
    for k in '123456789':
        pg.keyboard.press(k)
        if J("W.bag.held()")=='bucket':break
    print('held',J("W.bag.held()"))
    for id in J("W.props().filter(p=>p.q.place=='home').map(p=>p.id)"):
        J("""(id)=>{const p=W.props().find(p=>p.id==id),s=W.hero.p.S,c=W.city(),y=c.places.home.level*2.8;for(let i=0;i<9;i++)c.stream({x:p.x,y,z:p.z});const a=c.places.home.at||[p.x,y,p.z],l=Math.hypot(a[0]-p.x,a[2]-p.z)||1,q={x:p.x+(a[0]-p.x)/l*.9,z:p.z+(a[2]-p.z)/l*.9,y};c.collide(q,.22);Object.assign(s,{x:q.x,z:q.z,y,gy:y,yaw:Math.atan2(p.x-q.x,p.z-q.z)});W.cut();for(let i=0;i<5;i++)W.step(.033)}""",id)
        f0=J("[W.focus()?.id,document.getElementById('prompt').hidden,document.getElementById('prompt').textContent]");pg.keyboard.press('e');J(STEP,2);print(id,f0,'opened',J("W.rpg.isOpen()"));pg.keyboard.press('Escape');J(STEP,3)
session(f,900,560)
