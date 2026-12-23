import os,sys
os.environ.setdefault('PORT','8172');os.environ['SITEDIR']=os.environ.get('SITEDIR','../game');sys.path.insert(0,'/tmp/nav/tests')
from lib import *
STEP="(n)=>{for(let i=0;i<n;i++)W.step(.033);W.render()}"
def boot(pg):
    pg.reload();pg.wait_for_function("document.getElementById('msg').style.display=='none'",timeout=90000)
def life(pg,use,end):
    pg.evaluate("e=>W.family.jump('ended',{end:e})",end) if end else pg.evaluate("W.family.jump('ended')")
    pg.evaluate("W.rpg.openTab('family')");go=lambda:use(pg,'.go')
    go();go();use(pg,'.fam-foot button:nth-child(2)');pg.wait_for_timeout(400);pg.evaluate('for(let i=0;i<14;i++)W.step(.033);W.stage.skip();W.step(.033)');pg.wait_for_timeout(200) # the staged table, skipped
    while pg.evaluate("document.querySelector('.fam-foot .go').textContent")!='Clear the plates':go()
    for _ in range(60):
        if not pg.evaluate('!!window.W?.stage?.on'):break
        pg.wait_for_timeout(300);pg.evaluate('W.stage.skip();W.step(.033)')
    go()
    boot(pg);assert pg.evaluate("W.family.stage()")=='keep';pg.evaluate("W.enter();W.rpg.openTab('family')");go()
    use(pg,'.fam-thing button');go();go();go()
    pg.wait_for_function("(b=>b&&!b.disabled)(document.querySelector('.fam-foot .go:not([hidden])'))",timeout=60000)
    while pg.evaluate("document.querySelector('.fam-foot .go:not([hidden])').textContent")=='Read on':use(pg,'.fam-foot .go:not([hidden])');pg.wait_for_timeout(200)
    pg.wait_for_function("!document.querySelector('.fam-foot .go').disabled",timeout=60000);go()
    pg.evaluate(STEP,5);assert not pg.evaluate("W.busy()")
def key(pg,sel):
    # reach the control with Tab alone, press Enter
    for i in range(60):
        if pg.evaluate("s=>document.activeElement.matches(s)",sel):break
        pg.keyboard.press('Tab')
    else:raise Exception('cannot reach '+sel)
    pg.keyboard.press('Enter')
def f(use):
    def g(pg):
        for _ in range(4):pg.click('#go')
        pg.click('#introgo');st=[]
        for e in(110,None,None):
            life(pg,use,e);a=pg.evaluate("[W.rpg.state.gen,W.rpg.state.story,W.city().seed,W.look().name,W.rpg.objective()?.text.slice(0,60)]");boot(pg);b=pg.evaluate("[W.rpg.state.gen,W.rpg.state.story,W.city().seed,W.look().name,W.rpg.objective()?.text.slice(0,60)]");assert a==b,(a,b);print(b);pg.evaluate("W.enter()")
        print('npcs',pg.evaluate("[W.npcs().filter(n=>n.id).length,Object.keys(W.story.npcs).length,W.busy()]"))
        # a file goes out and comes back
        with pg.expect_download() as d:pg.evaluate("W.family.exportFile()")
        p=d.value.path();print(d.value.suggested_filename,os.path.getsize(p))
        pg.evaluate("W.family.newFamily()");pg.click('.bad');pg.evaluate(STEP,3);print('new family',pg.evaluate("[W.rpg.hasGame(),W.story.id,W.busy(),document.body.className]"))
        boot(pg);pg.evaluate("W.rpg.openTab('family')");pg.set_input_files('input[type=file]',p);pg.wait_for_function("W.rpg.state.gen==4");pg.evaluate(STEP,5);print('loaded',pg.evaluate("[W.rpg.state.gen,W.look().name,W.busy()]"))
        pg.evaluate("localStorage.setItem('walled.rpg','{oops')");boot(pg);print('broken',pg.evaluate("document.querySelector('.fam h2')?.textContent"));pg.evaluate(STEP,3);pg.screenshot(path='/tmp/broken_%d.png'%pg.viewport_size['width']);use(pg,'.go');pg.wait_for_function("W.rpg.state.gen==4");pg.evaluate(STEP,3);print('back',pg.evaluate("[W.rpg.state.gen,W.busy()]"))
    return g
session(f(key),1240,760);session(f(lambda pg,s:pg.locator(s).first.tap()),390,780,touch=True)
