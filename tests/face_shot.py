# renders people.js on its own page, away from main.js
import http.server,threading,functools,io,base64,shutil
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
import os
R='/home/claude/city';SITE=os.environ.get('CITY_OUT',R+'/site')   # CITY_OUT tests a build before it is copied over
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def translate_path(s,p):p=p.split('?')[0];return SITE+p[5:] if p.startswith('/site/') else R+('/three_pkg/build'+p if p.startswith('/three.module') else p)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8135),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
def session(fn):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page()
        pg.on('console',lambda m:print(m.type,m.text[:1500]));pg.on('pageerror',lambda e:print('ERR',e))
        pg.goto('http://127.0.0.1:8135/tests/face_page.html');pg.wait_for_function('window.W',timeout=60000);fn(pg);b.close()
def grab(pg,label='',**o):
    d=pg.evaluate("o=>W.shot(o)",o);m=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
    if label:ImageDraw.Draw(m).text((4,3),label,fill='white')
    return m
def sheet(ims,cols,out):
    w,h=ims[0].size;s=Image.new('RGB',(w*cols,h*-(-len(ims)//cols)))
    for i,m in enumerate(ims):s.paste(m,((i%cols)*w,i//cols*h))
    s.save(out)
