from navlib import *
import runpy
def go(w,h,touch,tag):
    def f(pg):
        J=pg.evaluate
        for _ in range(4):pg.locator('#go').click()
        pg.locator('#introgo').click();J(STEP,3)
        use=lambda pg,s:pg.locator(s).first.click()
        for life,end in((2,110),(3,100)):
            J("e=>W.family.jump('ended',{end:e})",end);J("W.rpg.openTab('family')")
            g=lambda:use(pg,'.go');g();g();use(pg,'.fam-foot button:nth-child(2)');pg.wait_for_timeout(300)
            J('for(let i=0;i<14;i++)W.step(.033);W.stage.skip();W.step(.033)');pg.wait_for_timeout(150)
            n=0
            while J("document.querySelector('.fam-foot .go').textContent")!='Clear the plates':g();n+=1
            for i in range(80):
                if not J('W.stage.on'):break
                if i==0:print('table film after',n,'guests');J(STEP,40);shot(pg,f'ar_t{tag}{life}');J('W.stage.skip()')
                pg.wait_for_timeout(300);J('W.stage.skip();W.step(.033)')
            g();pg.wait_for_timeout(100)
            if J("!!document.querySelector('.fam-thing button')"):use(pg,'.fam-thing button')
            g();g();g();pg.wait_for_timeout(300)
            k=0
            while True:
                pg.wait_for_function("!document.querySelector('.fam-foot .go:not([hidden])').disabled",timeout=60000);pg.wait_for_timeout(100);shot(pg,f'ar_{tag}{life}_{k}')
                t=J("document.querySelector('.fam-foot .go:not([hidden])').textContent");print(tag,life,k,t,J("(()=>{const o=[...document.querySelectorAll('.rpg-layer *')].filter(e=>e.scrollHeight>e.clientHeight+3&&/auto|scroll|hidden/.test(getComputedStyle(e).overflowY)).map(e=>e.className+' '+e.scrollHeight+'/'+e.clientHeight);return o})()"))
                k+=1;use(pg,'.fam-foot .go:not([hidden])');pg.wait_for_timeout(100)
                if t=='Step inside' or k>6:break
            J(STEP,5)
    session(f,w,h,touch=touch)
if __name__=='__main__':
    go(1200,720,False,'d');go(390,780,True,'p')
