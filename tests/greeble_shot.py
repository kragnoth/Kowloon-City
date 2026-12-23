# Pictures of the greebles. python3 tests/greeble_shot.py sheet | scenes [names...]   SITE=folder to test another copy; port 8136
import sys,os,io,base64,json,http.server,threading,functools
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));SITE=os.environ.get('SITE',ROOT+'/site');OUT=os.environ.get('OUT','/tmp/gr');os.makedirs(OUT,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8136),functools.partial(H,directory=SITE));threading.Thread(target=srv.serve_forever,daemon=True).start()
PAGE='''<canvas id=c></canvas><script type="importmap">{"imports":{"three":"./three.module.js"}}</script><script type=module>
import * as T from 'three';import {parts,list} from './greebles.js';
const W=1500,H=1500,r=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.outputColorSpace=T.LinearSRGBColorSpace;r.setClearColor(0x6d675f);
const L=async u=>{const t=new T.Texture(await createImageBitmap(await(await fetch(u)).blob(),{premultiplyAlpha:'none'}));t.flipY=false;t.wrapS=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
const tex={2:await L('trims.webp'),6:await L('greebles.webp')};
window.draw=(from,to,cols,items)=>{const S=new T.Scene();const l=items||list.slice(from,to).map(q=>[q.name,q.name.length%q.n]);const rows=Math.ceil(l.length/cols),cam=new T.OrthographicCamera(0,cols,0,-rows,-20,20);const c=1/1.0;
 l.forEach(([name,v],i)=>{const g=parts[name](v),G=new T.Group(),s=.74/Math.max(g.w*.9+g.d*.4,g.h*.95+g.d*.35,.05);for(const q of g.parts){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(q.p,3));b.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));const col=[];for(let k=0;k<q.p.length/3;k++){const n=[q.n[k*3],q.n[k*3+1],q.n[k*3+2]],d=Math.max(0,n[0]*-.45+n[1]*.62+n[2]*.62),f=q.glow?1.3:.42+.85*d;col.push(q.t[0]*f,q.t[1]*f,q.t[2]*f)}b.setAttribute('color',new T.Float32BufferAttribute(col,3));b.setIndex(q.ix);G.add(new T.Mesh(b,new T.MeshBasicMaterial({map:tex[q.mt],vertexColors:true,alphaTest:.45,side:T.DoubleSide,toneMapped:false})))}
  const I=new T.Group();G.position.set(-(g.bb[0]+g.bb[3])/2,-(g.bb[1]+g.bb[4])/2,-(g.bb[2]+g.bb[5])/2);I.add(G);const J=new T.Group();J.add(I);I.rotation.set(.42,-.55,0,'XYZ');J.scale.setScalar(s);J.position.set(i%cols+.5,-Math.floor(i/cols)-.47,0);S.add(J)});r.setSize(W,Math.round(W*rows/cols));r.render(S,cam);return r.domElement.toDataURL()};
window.list=list.map(q=>[q.name,q.n]);window.ok=1</script>'''
def img(d):return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
def session(fn,w=1280,h=720,url='#test',wait='window.W'):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':w,'height':h})
        pg.on('console',lambda m:print(m.type,m.text[:500]) if 'Driver' not in m.text and 'ERR_FAILED' not in m.text else 0);pg.on('pageerror',lambda e:print('ERR',e))
        js=open(ROOT+'/three_pkg/build/three.module.js').read()
        pg.route('**/*three.module.js',lambda r:r.fulfill(body=js,content_type='text/javascript'));pg.route('**/sheet.html',lambda r:r.fulfill(body=PAGE,content_type='text/html'));pg.route('**/main.js',lambda r:r.fulfill(body=open(SITE+'/main.js').read().replace('window.W={','window.W={cam:()=>cam,'),content_type='text/javascript'));pg.route('**/fonts.g*/**',lambda r:r.abort())
        pg.goto('http://127.0.0.1:8136/'+url);pg.wait_for_function(wait,timeout=90000);fn(pg);b.close()
def sheet(pg,names=None):
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);l=pg.evaluate('list')
    if names:l=[[a,v] for a,n in l if a in names for v in range(n)];groups=[l]
    else:groups=[[[a,len(a)%n] for a,n in l[i:i+42]] for i in range(0,len(l),42)]
    for k,g in enumerate(groups):
        cols=min(7,max(3,len(g)));im=img(pg.evaluate('a=>draw(0,0,a[0],a[1])',[cols,g]));d=ImageDraw.Draw(im);c=im.width/cols
        for i,(a,v) in enumerate(g):d.text((i%cols*c+6,(i//cols+1)*c-20),a,font=f,fill=(255,245,225))
        im.save(f'{OUT}/sheet{k}.png');print('sheet',k,im.size)
def grab(pg,js):return img(pg.evaluate("(()=>{%s;W.render();return document.getElementById('c').toDataURL('image/png')})()"%js))
# a free camera: eye and target in world space, or in the local frame of a wall, room or cell
CAM='''window.gshot=(eye,at,fov,space)=>{const c=W.city();for(let i=0;i<3;i++)W.step(.001);const m=W.cam();m.clearViewOffset();m.fov=fov||62;m.aspect=innerWidth/innerHeight;m.updateProjectionMatrix();m.position.set(...eye);m.lookAt(...at);m.updateMatrixWorld();W.hero.p.root.visible=false;W.render();const d=document.getElementById('c').toDataURL('image/jpeg',.9);W.hero.p.root.visible=true;return d}'''
# a free camera inside the real game: eye and target in world space
CAM='''window.gshot=(eye,at,fov)=>{for(let i=0;i<3;i++)W.step(.001);const m=W.cam();m.clearViewOffset();m.fov=fov||62;m.aspect=innerWidth/innerHeight;m.updateProjectionMatrix();m.position.set(...eye);m.lookAt(...at);m.updateMatrixWorld();W.hero.p.root.visible=false;if(W.hero.sh)W.hero.sh.visible=false;W.render();const d=document.getElementById('c').toDataURL('image/jpeg',.9);W.hero.p.root.visible=true;return d}'''
SCN='''
const c=W.city(),C=2.8,H=2.8,Rm=(kind,lev,deep,named,k=0)=>{const l=c.rooms.filter(r=>r.kind==kind&&(lev?r.level>0:r.level==0)&&(deep?r.depth>1:r.depth==1)&&!!r.place==!!named);return l[k%l.length]};
const inR=(r,u0,v0,n0,u1,v1,n1)=>{if(r.level)c.buildLevel(c.houses[r.house],r.level);return[r.F.at(u0,v0,n0),r.F.at(u1,v1,n1)]};
const front=r=>inR(r,1.2,1.62,-.45,1.35,.95,-r.D),rear=r=>inR(r,1.0,1.7,-r.D*.62,2.0,.9,-.2),A=c.houses.find(h=>h.place=='A');
const across=(cov,k)=>{const l=c.open.filter(([x,z])=>!!c.cover[z*32+x]==cov&&!c.cellFree(x+1,z)&&!c.cellFree(x-1,z)&&c.cellFree(x,z+1)&&c.cellFree(x,z-1));return l[(k*7)%l.length]},al=(cov,k,lo=1)=>{const[x,z]=across(cov,k);return[[(x+.5)*C,1.65,(z+.1)*C],[(x+.5)*C+(k%2?.5:-.5),lo,(z+3)*C]]};
const F_=(h,f,u,v,n)=>{const p=h.SF.at(u,0,n);return[p[0],f*H+v,p[2]]};
const roofs=k=>{const l=c.roofCells.filter(r=>c.roofCells.some(q=>q[0]==r[0]+1&&q[1]==r[1]&&q[2]==r[2])&&c.roofCells.some(q=>q[0]==r[0]+2&&q[1]==r[1]&&q[2]==r[2]));const r=l[(k*13)%l.length];return[[(r[0]+.05)*C,r[2]*H+1.75,(r[1]+.12)*C],[(r[0]+3)*C,r[2]*H+.6,(r[1]+.7)*C]]};
const cor=(h,f,rev)=>{c.buildLevel(h,f);const s=[...h.cor].sort((a,b)=>(a[0]-b[0])||(a[1]-b[1]));if(rev)s.reverse();const a=s[0],b=s[s.length-1],P=(q,y)=>[(q[0]+.5)*C,f*H+y,(q[1]+.5)*C];return[P(a,1.65),a==b?F_(h,f,1.4,1,3):P(b,1.0)]};
const sp=c.spawn,sc={alley1:()=>al(false,1),alley2:()=>al(false,3),alley3:()=>al(false,6),alleyUp:()=>al(false,2,5),covered1:()=>al(true,0,1.6),covered2:()=>al(true,2,1.6),
 shops1:()=>[[sp[0],1.65,sp[1]],[sp[0]+6,1.4,sp[1]-4]],shops2:()=>[[sp[0],1.65,sp[1]],[sp[0]-6,1.5,sp[1]+4]],
 lobbyOut:()=>[F_(A,0,2.6,1.6,5.2),F_(A,0,1.2,1.3,2.8)],lobbyIn:()=>{c.buildLevel(A,0);return[F_(A,0,1.4,1.6,2.6),F_(A,0,.9,1.1,.2)]},
 stairs:()=>{c.buildLevel(A,0);c.buildLevel(A,1);return[F_(A,0,.7,1.75,-.25),F_(A,0,.9,2.0,-2.8)]},corridor1:()=>cor(A,1,0),corridor2:()=>cor(A,2,1),corridor3:()=>cor(c.houses[6],3,0),
 tea:()=>front(Rm('tea',0,1,1)),tea2:()=>front(Rm('tea',0,1,0,1)),clinic:()=>front(Rm('clinic',0,1,1)),clinic2:()=>front(Rm('clinic',0,1,0)),shop:()=>front(Rm('shop',0,1,1)),shopLite:()=>front(Rm('shop',0,1,0,3)),work:()=>front(Rm('workshop',0,1,1)),workUp:()=>front(Rm('workshop',1,1,0,1)),workLite:()=>front(Rm('workshop',0,1,0,1)),
 flatHome:()=>front(Rm('flat',1,1,1)),flat1:()=>front(Rm('flat',1,1,0,2)),flat2:()=>front(Rm('flat',1,1,0,5)),flat1r:()=>rear(Rm('flat',1,1,0,2)),flat2r:()=>rear(Rm('flat',1,1,0,5)),flatS:()=>front(Rm('flat',1,0,0,1)),
 roof1:()=>roofs(1),roof2:()=>roofs(3),roof3:()=>roofs(5),roof4:()=>roofs(8)};
window.SCENES=Object.keys(sc);window.scene_=n=>{const[e,a]=sc[n]();const s=W.hero.p.S;Object.assign(s,{x:e[0],z:e[2],gy:Math.floor(e[1]/H+.02)*H,spd:0});s.y=s.gy;return gshot(e,a,64)};
'''
def boot(pg):
    pg.add_script_tag(content=CAM);pg.evaluate("W.tab('past');W.enter();{const i=document.getElementById('intro');if(i)i.style.display='none'};W.setMode('ps3')");seed=os.environ.get('SEED')
    if seed:pg.evaluate(f'W.build({seed})')
    pg.evaluate('()=>{'+SCN+'}')
def scenes(pg,names,cols=2,out='scenes.png'):
    boot(pg);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);ims=[]
    for n in names or pg.evaluate('SCENES'):
        im=img(pg.evaluate('n=>scene_(n)',n));im.save(f'{OUT}/s_{n}.png');ImageDraw.Draw(im).text((10,8),n,font=f,fill=(255,240,200),stroke_width=2,stroke_fill=(20,10,10));ims.append(im)
    w,h=ims[0].size;s=Image.new('RGB',(w*cols,h*-(-len(ims)//cols)));[s.paste(m,(i%cols*w,i//cols*h)) for i,m in enumerate(ims)];s.save(f'{OUT}/{out}');print(out,s.size)
if __name__=='__main__':
    a=sys.argv
    if len(a)<2 or a[1]=='sheet':session(lambda pg:sheet(pg,a[2:]),1500,900,'sheet.html','window.ok')
    else:session(lambda pg:scenes(pg,a[2:],2,a[1]+'.png'),960,600)
