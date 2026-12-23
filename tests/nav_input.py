# real loop, no test hooks beyond a fake gamepad: keys, mouse, gamepad, rebinding, saved settings
from navlib import *
PAD="window.GP={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.GP];"
def f(pg):
    J=lambda s:pg.evaluate(s);kind=lambda:J("document.querySelector('.rpg-win')?.className||''");vis=lambda s:J(f"getComputedStyle(document.querySelector('{s}')).visibility")
    def btn(i,t=350):
        J(f"GP.buttons[{i}].pressed=true");pg.wait_for_timeout(t);J(f"GP.buttons[{i}].pressed=false");pg.wait_for_timeout(t)
    J(PAD)
    def chk(n,v):print('ok ' if v else 'FAIL',n)
    for _ in range(4):btn(9)
    chk('pad: creator',J("document.body.classList.contains('play')"));btn(0);btn(0);chk('pad: intro',J("document.getElementById('intro').style.display=='none'"))
    pos=lambda:J("JSON.parse(localStorage['walled.pos']||'null')");pg.wait_for_timeout(4000);a=pos();J("GP.axes[1]=-1");pg.wait_for_timeout(5000);J("GP.axes[1]=0");pg.wait_for_timeout(4000);b=pos();chk('pad: walk',a and abs(a['x']-b['x'])+abs(a['z']-b['z'])>.3)
    btn(3);chk('pad: map',' map' in kind());btn(5);bo=lambda:J("!!document.querySelector('.wc-win')");chk('pad: next tab is the bag',bo());J("GP.buttons[13].pressed=true");pg.wait_for_timeout(300);J("GP.buttons[13].pressed=false");chk('pad: moves in bag',J("document.activeElement.classList.contains('wc-slot')"));btn(1);chk('pad: back',not bo() and kind()=='');btn(1);rg=lambda:J("!!document.querySelector('.ix-ring')");chk('pad: ring',rg());btn(1);chk('pad: ring closes',not rg());h0=J("document.querySelector('.wc-bar .sel')?.dataset.i");btn(15);chk('pad: hotbar',J("document.querySelector('.wc-bar .sel')?.dataset.i")!=h0);btn(9);chk('pad: menu','menu' in kind());btn(1)
    J("GP.connected=false")
    pg.mouse.click(520,230);pg.wait_for_timeout(1500);chk('mouse: captured',J('!!document.pointerLockElement'));pg.wait_for_timeout(300);chk('dot shown',not J("document.getElementById('dot').hidden"));pg.mouse.click(520,230,button='right');pg.wait_for_timeout(500);chk('mouse: ring',rg());pg.keyboard.press('Escape');pg.wait_for_timeout(400)
    J('document.exitPointerLock()');pg.wait_for_timeout(600);chk('letting go opens the menu','menu' in kind());pg.keyboard.press('Escape');pg.wait_for_timeout(400);J('document.exitPointerLock()');pg.wait_for_timeout(500)
    if kind():pg.keyboard.press('Escape')
    c=pg.locator('#c');c.focus();pg.keyboard.press('Tab');chk('key: Tab menu','menu' in kind());pg.keyboard.press('Escape');chk('key: Esc closes',kind()=='')
    pg.wait_for_timeout(300);pg.keyboard.press('m');chk('key: map',' map' in kind());pg.keyboard.press('ArrowRight');pg.keyboard.press('Enter');pg.wait_for_timeout(200);chk('key: pin',J("!document.querySelector('.pinbar').hidden"));pg.keyboard.press('m');chk('key: map off',kind()=='')
    pg.wait_for_timeout(600);pg.keyboard.press('g');chk('picker','pick' in kind());pg.click('.ways button:has-text("Food cart")');pg.wait_for_timeout(800);chk('pin followed','Food cart' in J("document.querySelector('#track .q').textContent"));pg.keyboard.press('q');pg.wait_for_timeout(800);chk('Q back to quest','Tap' in J("document.querySelector('#track .q').textContent"))
    pg.wait_for_timeout(300);pg.keyboard.press('Tab');pg.click('text=Controls');pg.click('[data-a=map]');pg.keyboard.press('n');chk('rebind',J("document.querySelector('[data-a=map]').textContent")=='N');pg.click('text=Settings');pg.click('text=Large');chk('text size',J("getComputedStyle(document.documentElement).fontSize")=='21px');pg.keyboard.press('Escape');pg.wait_for_timeout(300);pg.keyboard.press('n');chk('new key opens map',' map' in kind());pg.keyboard.press('Escape')
    pg.reload();pg.wait_for_function("document.getElementById('msg').style.display=='none'",timeout=90000);chk('save kept',J("document.getElementById('go').textContent")=='Back to the city' and J("document.documentElement.dataset.text")=='large')
    pg.click('#go');pg.wait_for_timeout(1500);J("document.exitPointerLock()");chk('no overlap at large text',J("(()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),a=r('#tl'),b=r('#menu');return a.right<b.left&&document.documentElement.scrollWidth<=innerWidth})()"))
session(f,700,440,hash='')
