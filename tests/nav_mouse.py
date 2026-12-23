from navlib import *
def f(pg):
    J=pg.evaluate
    J("W.tab('past');W.enter();document.getElementById('introgo').click()");J(STEP,30)
    print(J("document.elementFromPoint(700,300).id"),J("[W.ctl.enabled,W.busy(),JSON.stringify(W.ctl.pick(700,300))]"))
    J("window.L=[];const o=W.ctl.capture.bind(W.ctl);W.ctl.capture=()=>{L.push('cap '+!!document.getElementById('c').requestPointerLock);o()};document.addEventListener('pointerlockerror',()=>L.push('err'));document.addEventListener('pointerlockchange',()=>L.push('chg'+!!document.pointerLockElement))")
    pg.mouse.click(700,300);pg.wait_for_timeout(600);print(J("L"),J("!!document.pointerLockElement"));J(STEP,3);print(J("[document.getElementById('dot').hidden,document.getElementById('dot').textContent]"))
    y=J("W.ctl.yaw");pg.mouse.move(760,300);pg.wait_for_timeout(200);print('turned',J("W.ctl.yaw")-y)
    pg.mouse.click(760,300,button='right');pg.wait_for_timeout(300);print('ring',J("W.ix.isOpen()"),J("L"));pg.keyboard.press('Escape');J(STEP,2);pg.wait_for_timeout(300);print(J("L"),J("[W.busy(),W.rpg.isOpen(),!!document.pointerLockElement]"))
_f=f
def f(pg):
    _f(pg);J=pg.evaluate;J(STEP,3);pg.wait_for_timeout(400);print('recaptured',J('!!document.pointerLockElement'));J("document.getElementById('c').focus()");pg.keyboard.press('b');pg.wait_for_timeout(300);print('bag',J('[W.bag.isOpen(),W.rpg.isOpen(),!!document.pointerLockElement]'));pg.keyboard.press('b');J(STEP,3);pg.wait_for_timeout(300);print('back',J('[W.busy(),!!document.pointerLockElement]'));J('document.exitPointerLock()');pg.wait_for_timeout(300);print('let go',J('[W.rpg.isOpen(),!!document.pointerLockElement]'));pg.keyboard.press('Escape');J(STEP,3);pg.wait_for_timeout(300);print('menu shut',J('[W.busy(),!!document.pointerLockElement]'))
session(f,1200,720)
