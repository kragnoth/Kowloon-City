# renders people.js on its own page, away from main.js
import http.server,threading,functools,io,base64,shutil
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
R='/home/claude/city'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def translate_path(s,p):return R+('/three_pkg/build'+p if p.startswith('/three.module') else p).split('?')[0]
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8131),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
def session(fn):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page()
        pg.on('console',lambda m:print(m.type,m.text[:1500]));pg.on('pageerror',lambda e:print('ERR',e))
        pg.goto('http://127.0.0.1:8131/tests/char_page.html');pg.wait_for_function('window.W',timeout=60000);fn(pg);b.close()
def grab(pg,label='',**o):
    d=pg.evaluate("o=>W.shot(o)",o);m=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
    if label:ImageDraw.Draw(m).text((4,3),label,fill='white')
    return m
def sheet(ims,cols,out):
    w,h=ims[0].size;s=Image.new('RGB',(w*cols,h*-(-len(ims)//cols)))
    for i,m in enumerate(ims):s.paste(m,((i%cols)*w,i//cols*h))
    s.save(out)
