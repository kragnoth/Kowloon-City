import sys,http.server,threading,functools,io
from playwright.sync_api import sync_playwright
from PIL import Image
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8140),functools.partial(H,directory='../game'));threading.Thread(target=srv.serve_forever,daemon=True).start()
def session(fn,w=900,h=700):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':w,'height':h})
        pg.on('console',lambda m:print(m.type,m.text[:1500]));pg.on('pageerror',lambda e:print('ERR',e))
        js=open('../three_pkg/build/three.module.js').read()
        pg.route('**/*three.module.js',lambda r:r.fulfill(body=js,content_type='text/javascript'));pg.route('**/fonts.g*/**',lambda r:r.abort())
        pg.goto('http://127.0.0.1:8140/#test');pg.wait_for_function('window.W',timeout=60000)
        fn(pg);b.close()
def grab(pg,js):
    d=pg.evaluate("(()=>{%s;W.render();return document.getElementById('c').toDataURL('image/png')})()"%js)
    import base64;return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
def sheet(ims,cols,out):
    w,h=ims[0].size;s=Image.new('RGB',(w*cols,h*-(-len(ims)//cols)))
    for i,m in enumerate(ims): s.paste(m,((i%cols)*w,i//cols*h))
    s.save(out)
