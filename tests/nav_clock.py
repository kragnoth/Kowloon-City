from navlib import *
def f(pg):
    J=pg.evaluate
    J("W.setMode('ps3');W.tab('past');W.enter();document.getElementById('introgo').click()");J(STEP,3);pg.wait_for_timeout(500)
    h=lambda:J("W.rpg.state.hour")
    def run(name,n=60):
        a=h();J("(n)=>{for(let i=0;i<n;i++)W.step(.033)}",n);b=h();print(name,'%.4f'%(b-a),'busy',J("W.busy()"))
    run('walk');
    J("W.rpg.openTab()");run('menu');pg.keyboard.press('Escape');J(STEP,3)
    J("W.rpg.openTab('map')");run('map');pg.keyboard.press('Escape');J(STEP,3)
    J("W.rpg.talk('kwok')");run('talk');pg.keyboard.press('Escape');J(STEP,3)
    J("W.bag.open?.()");run('bag');pg.keyboard.press('Escape');J(STEP,3);run('after')
    print('stage keys',J("Object.keys(W.stage)"),'hours keys',J("Object.keys(W.hours)"),J("Object.keys(W.hours.test)"))
session(f,900,560)
