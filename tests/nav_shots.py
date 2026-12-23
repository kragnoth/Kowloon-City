# every screen at one size: python3 shots.py W H tag [touch]
from navlib import *
W_,H_,tag=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];tc=len(sys.argv)>4
def f(pg):
    s=lambda n:shot(pg,f'{tag}_{n}');step=lambda n=20:pg.evaluate(STEP,n)
    pg.evaluate("W.setMode('ps3')");step(30);s('maker')
    pg.evaluate("W.tab('past');W.enter()");pg.wait_for_timeout(200);s('intro');pg.evaluate("document.getElementById('introgo').click()");step(20);s('street')
    pg.evaluate("()=>{const r=W.route();const o={};W.K.KeyW=1;for(let i=0;i<70;i++){W.nav().posAt(W.route(),W.along()+.9,o);const s=W.hero.p.S;W.Cm.yaw=Math.atan2(o.x-s.x,o.z-s.z)+Math.PI;W.step(.033)}W.K.KeyW=0;W.Cm.pitch=.2;for(let i=0;i<20;i++)W.step(.033);W.render()}");s('walk')
    pg.evaluate("document.getElementById('track').click()");pg.wait_for_timeout(200);s('picker');pg.keyboard.press('Escape')
    pg.evaluate("()=>{const g=W.rpg.g;g.setStage('water',70);g.setStage('kite',10);g.setStage('cert',10);g.setStage('fund',10);g.setStage('fund',50);g.give('teatin');W.rpg.track('kite')}")
    for i in('journal','map','bag','you','set','help'):pg.evaluate(f"W.rpg.openTab('{i}')");pg.wait_for_timeout(250);s(i)
    pg.evaluate("W.rpg.close();document.getElementById('track').click()");pg.wait_for_timeout(200);s('picker2')
session(f,W_,H_,touch=tc)
