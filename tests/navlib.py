import sys,http.server,threading,functools,glob,os,io
from playwright.sync_api import sync_playwright
from PIL import Image
PORT=int(os.environ.get('PORT',8137))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(H,directory=os.environ.get('SITEDIR','../game')));threading.Thread(target=srv.serve_forever,daemon=True).start()
FD='/tmp/rt/node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-%d00-normal.woff2'
CSS=''.join("@font-face{font-family:'Barlow Condensed';font-weight:%d00;src:url(https://fonts.gstatic.com/bc%d)}"%(w,w) for w in(5,6,7))
def session(fn,w=1200,h=720,hash='#test',touch=False,storage=None,**k):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);cx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=1);pg=cx.new_page()
        pg.on('console',lambda m:print(m.type,m.text[:900]) if 'GL Driver' not in m.text and 'ERR_FAILED' not in m.text else 0);pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:600]))
        js=open('../three_pkg/build/three.module.js').read()
        pg.route('**/*three.module.js',lambda r:r.fulfill(body=js,content_type='text/javascript'))
        def font(r):
            u=r.request.url
            if 'css2' in u:r.fulfill(body=CSS,content_type='text/css',headers={'access-control-allow-origin':'*'})
            elif '/bc' in u:r.fulfill(path=FD%int(u[-1]),headers={'access-control-allow-origin':'*'})
            else:r.abort()
        pg.route('**/fonts.g*/**',font)
        if storage:pg.add_init_script('for(const[k,v]of Object.entries(%s))localStorage.setItem(k,v)'%storage)
        pg.goto(f'http://127.0.0.1:{PORT}/index.html'+hash);pg.wait_for_function("document.getElementById('msg').style.display=='none'",timeout=90000);fn(pg);b.close()
def shot(pg,n):
    p=f'/tmp/{n}.png';pg.screenshot(path=p);return p
STEP="(n)=>{for(let i=0;i<n;i++)W.step(.033);W.render()}"
