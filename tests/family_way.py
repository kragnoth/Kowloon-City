import os,sys
os.environ.setdefault('PORT','8173');os.environ['SITEDIR']='../game';sys.path.insert(0,'/tmp/nav/tests')
from lib import *
STEP="(n)=>{for(let i=0;i<n;i++)W.step(.033);W.render()}"
def run(w,h,tag,touch):
    def f(pg):
        def s(n):pg.evaluate(STEP,3);pg.wait_for_timeout(250);pg.screenshot(path=f'/tmp/{tag}_{n}.png')
        use=(lambda q:pg.locator(q).first.tap()) if touch else (lambda q:pg.locator(q).first.click())
        pg.fill('#name','Lam Siu-fan')
        for _ in range(4):pg.click('#go')
        pg.click('#introgo')
        pg.evaluate("()=>{const g=W.rpg.g;g.earn(100);g.give('waterbook');g.give('bearing');for(const n of['kwok','lau','fung','mak','cheung','tsang'])g.addLike(n,20+n.length);g.setFlag('leungpays');g.setFlag('told');g.setStage('water',80)}")
        pg.evaluate("W.story.npcs.ng.topics.push({id:'zz',label:'Zz end',node:'e100'});W.rpg.talk('ng')")
        pg.evaluate("[...document.querySelectorAll('.rpg-topics button')].find(b=>b.textContent.includes('Zz')).click()");s('0end');n=0
        while pg.evaluate("!!document.querySelector('.rpg-win.talk .rpg-replies button')&&!W.rpg.state.flags.zzz") and n<14:
            t=pg.evaluate("document.querySelector('.rpg-replies').innerText+' | cut '+Math.round(document.querySelector('.rpg-line:last-child').getBoundingClientRect().bottom-document.querySelector('.rpg-log').getBoundingClientRect().bottom)");print(tag,repr(t[:170]));n+=1
            if n<6:s(f'1page{n}')
            if touch:use('.rpg-replies button')
            else:pg.keyboard.press('1')
        if pg.evaluate("W.rpg.isOpen()"):pg.evaluate("W.rpg.close()")
        pg.wait_for_timeout(700);s('2told');print(pg.evaluate("[document.querySelector('.fam h2')?.textContent,W.rpg.objective()?.text]"))
        use('.fam-foot .go');pg.evaluate(STEP,30);s('3street');print(pg.evaluate("[document.querySelector('#track').innerText,W.aims().map(a=>a.key),!!W.route()]"))
        pg.evaluate("W.rpg.talk('ng')");s('4ask');use('.fam-foot .go');s('5notice');use('.fam-foot .first');pg.evaluate(STEP,30);s('6goodbyes');print(pg.evaluate("[document.querySelector('#track').innerText,W.aims().map(a=>a.key),!!W.route()]"))
        pg.evaluate("W.rpg.talk(W.aims()[0].key)");s('7bye');pg.evaluate("W.rpg.close();W.family.jump('heir')");pg.evaluate(STEP,40);s('8heir')
    session(f,w,h,touch=touch)
run(1240,760,'w',False);run(390,780,'v',True)
