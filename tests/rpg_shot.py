# screenshots of rpg.js with the fixture (or real) story over a still of the city; port 8132
import sys,http.server,threading,functools,glob,os
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8132),functools.partial(H,directory='/home/claude/city'));threading.Thread(target=srv.serve_forever,daemon=True).start()
F=glob.glob('/tmp/rt/node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-[567]00-normal.woff2')
story=sys.argv[1] if len(sys.argv)>1 else '/tests/rpg_fixture.js'
page='''<!DOCTYPE html><html><head><meta name=viewport content="width=device-width"><link rel=stylesheet href=/site/rpg.css><style>%s
body{margin:0;height:100vh;background:#1c1826 url(/s1.png) center/cover}</style></head><body><canvas tabindex=0 width=1 height=1></canvas><div id=r></div>
<script type=module>import{createRPG}from'/site/rpg.js';import s from'%s';window.S=s;const m={};window.R=.0;window.r=createRPG({story:s,root:document.getElementById('r'),save:{get:k=>m[k],set:(k,v)=>m[k]=v},playerName:()=>'Wing',random:()=>window.R});r.newGame(s.backgrounds[0].id)</script></body></html>'''%(''.join("@font-face{font-family:'Barlow Condensed';font-weight:%s;src:url(/font/%s)}"%(f.split('latin-')[1][:3],os.path.basename(f)) for f in F),story)
def go(w,h,tag):
    pg=b.new_page(viewport={'width':w,'height':h});pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print(m.text))
    pg.route('**/font/*',lambda r:r.fulfill(path=os.path.dirname(F[0])+'/'+r.request.url.split('/')[-1]))
    pg.route('**/page',lambda r:r.fulfill(body=page,content_type='text/html'));pg.goto('http://127.0.0.1:8132/page');pg.wait_for_function('window.r')
    def s(n,js):
        pg.evaluate(js);pg.wait_for_timeout(260);pg.screenshot(path=f'/tmp/rt/{tag}_{n}.png')
        o=pg.evaluate("(()=>{const W=document.querySelector('.rpg-win');if(!W)return[];const a=[];if(document.documentElement.scrollWidth>innerWidth)a.push('page overflow');for(const e of W.querySelectorAll('*'))if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!='inline')a.push('wide '+e.className+e.tagName);for(const e of W.querySelectorAll('button')){const q=e.getBoundingClientRect();if(q.width&&(q.height<44||q.width<44))a.push('small '+e.textContent)}return a})()")
        if o:print(tag,n,o)
    s('talk',"r.talk(Object.keys(S.npcs)[0])");s('ask',"document.querySelector('.rpg-topics button').click()")
    if 'fixture' in story:
        s('fail',"R=.99;document.querySelector('.rpg-replies button').click()")
        s('persuade',"R=0;[...document.querySelectorAll('.rpg-topics button')].at(-1).click()")
        s('comp',"document.querySelector('.rpg-replies button').click()")
        s('shop',"r.talk('lau');r.g.give('key');[...document.querySelectorAll('.rpg-topics button')].at(-2).click()")
        s('look',"r.g.setStage('lamp',20);r.examine('box')");s('bag',"r.openBag()");s('journal',"r.g.setStage('kite',10);r.g.setStage('lamp',100);r.g.setStage('kite',10);r.openJournal()")
    else:
        s('shop',"r.talk(Object.keys(S.npcs).find(i=>S.npcs[i].shop&&r.npcActive(i)));[...document.querySelectorAll('.rpg-topics button')].at(-2).click()")
        s('look',"r.examine(Object.keys(S.objects).find(r.objActive))");s('bag',"r.openBag()");s('journal',"r.openJournal()")
    pg.close()
with sync_playwright() as p:
    b=p.chromium.launch();go(1200,720,'w');go(390,720,'m');go(360,640,'s');b.close()
from PIL import Image
for t,c in(('w',2),('m',4)):
    fs=[f'/tmp/rt/{t}_{n}.png' for n in(['ask','fail','comp','shop','look','bag','journal','talk'] if 'fixture' in story else['talk','ask','shop','look','bag','journal'])];im=[Image.open(f) for f in fs];W,Hh=im[0].size;o=Image.new('RGB',(W*c,Hh*-(-len(im)//c)))
    for i,m in enumerate(im):o.paste(m,(i%c*W,i//c*Hh))
    o.save(f'/tmp/rt/sheet_{t}.png')
