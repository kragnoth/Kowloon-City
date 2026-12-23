#!/usr/bin/env python3
"""Pack the game into one HTML file that opens by double-click, offline.
usage: pack.py <game dir> <three.module.js> <node_modules with esbuild and @fontsource fonts> <out.html>"""
import sys,os,re,glob,base64,json,subprocess,tempfile
game,three,nm,out=[os.path.abspath(a) for a in sys.argv[1:5]]
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
tmp=tempfile.mkdtemp()
js=os.path.join(tmp,'g.js')
subprocess.run([nm+'/.bin/esbuild',game+'/main.js','--bundle','--format=esm','--minify','--charset=utf8','--target=es2022','--alias:three='+three,'--outfile='+js,'--log-level=warning'],check=True)
code=open(js).read().replace('</script','<\\/script').replace('<!--','<\\!--')
text=''.join(open(f).read() for f in glob.glob(game+'/*.js')+[game+'/index.html'])
han=''.join(sorted({c for c in text if ord(c)>0x2e7f}))
tc=glob.glob(nm+'/@fontsource/noto-sans-tc/files/*chinese-traditional-900-normal.woff2')[0]
sub=os.path.join(tmp,'tc.woff2')
subprocess.run([sys.executable,'-m','fontTools.subset',tc,'--text='+han,'--flavor=woff2','--output-file='+sub],check=True)
face=lambda fam,w,p:f"@font-face{{font-family:'{fam}';font-weight:{w};src:url(data:font/woff2;base64,{b64(p)}) format('woff2')}}"
css=''.join(face('Barlow Condensed',w,f'{nm}/@fontsource/barlow-condensed/files/barlow-condensed-latin-{w}-normal.woff2') for w in(500,600,700))+face('Noto Sans TC',900,sub)
page=open(game+'/index.html').read()
for m in re.findall(r'<link rel="stylesheet" href="([^":]+\.css)">',page): css+='\n'+open(f'{game}/{m}').read()
css=css.replace('url(icons.webp)',f'url(data:image/webp;base64,{b64(game+"/icons.webp")})')
page=re.sub(r'<link rel="stylesheet"[^>]*>','',page)
page=re.sub(r'<script type="importmap">.*?</script>','',page,flags=re.S)
page=page.replace('</head>',lambda m:'<style>'+css+'</style></head>') if False else page.replace('</head>','<style>'+css+'</style></head>',1)
files={os.path.basename(f):b64(f) for f in glob.glob(game+'/*.webp')+glob.glob(game+'/*.json')}
shim='const F='+json.dumps(files)+''';const T={webp:'image/webp',json:'application/json'},net=window.fetch.bind(window);
window.fetch=(u,o)=>{const k=String(u);if(!(k in F))return net(u,o);const s=atob(F[k]),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return Promise.resolve(new Response(new Blob([a],{type:T[k.split('.').pop()]})))};'''
tag='<script type="module" src="main.js"></script>'
assert tag in page
page=page.replace(tag,'<script>{'+shim+'}</script><script type="module">'+code+'</script>')
open(out,'w').write(page);print(out,os.path.getsize(out)//1024,'KB',len(han),'han glyphs')
