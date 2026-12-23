#!/usr/bin/env python3
"""Hooks for site/hours.js. Usage: apply.py SITE_DIR [--check]. Writes nothing unless every spot is found exactly once. Safe to run twice, before or after agents/stage/apply.py."""
import sys,os
d=sys.argv[1];check='--check' in sys.argv
OLD_SKYC="vec3 skyc(vec3 n){float h=max(n.y,0.);return mix(uFog*1.15,vec3(.36,.29,.47),smoothstep(0.,.9,h))+vec3(.13,.06,.03)*(1.-smoothstep(0.,.5,abs(n.y-.05)));}"
E={
'main.js':[
 ("import {createInteract} from './interact.js';","import {createInteract} from './interact.js';\nimport {createHours,U as DAYU,SKYC,LIT,DOME} from './hours.js';"),
 ("uSnap:{value:new T.Vector2()},uQ:{value:63}},GW=","uSnap:{value:new T.Vector2()},uQ:{value:63},...DAYU},GW="),
 # every baked surface knows its share of sky
 ("const VS=`attribute vec4 col;uniform float uFogN,uFogF;uniform vec2 uSnap;varying vec4 vC;","const VS=`attribute vec4 col,sk;uniform float uFogN,uFogF;uniform vec2 uSnap;varying vec4 vC,vK;"),
 ("void main(){vUv=uv;vC=col;vW=position;","void main(){vUv=uv;vC=col;vK=sk;vW=position;"),
 ("uniform float uQ;varying vec4 vC;varying vec2 vUv;varying float vF;varying vec3 vW;\n"+OLD_SKYC,"uniform float uQ;varying vec4 vC,vK;varying vec2 vUv;varying float vF;varying vec3 vW;\n${SKYC}${LIT}"),
 ("vec3 c=t.rgb*vC.rgb*2.;\n${wet","vec3 c=t.rgb*vC.rgb*2.;c=c*daylight()+t.rgb*skyfill();\n${wet"),
 ("c+=(s*2.3+uFog*.5)*fr","c+=(s*2.3+mix(uFog,uAir,vK.y)*.5)*fr"),
 ("c=mix(c,skyc(normalize(vW-cameraPosition))*.93,vF)","c=mix(c,skyc(normalize(vW-cameraPosition),smoothstep(.12,.55,vK.y))*.93,vF)"),
 ("fragmentShader:'varying vec3 d;uniform vec3 uFog;"+OLD_SKYC+"void main(){vec3 n=normalize(d);float s=sin(n.x*6.+n.z*3.)*sin(n.z*7.-n.y*5.);gl_FragColor=vec4(skyc(n)+s*.025*smoothstep(.1,.4,n.y),1.);}'","fragmentShader:DOME"),
 # new strangers in a new generation, and a tenant only when at home
 ("npcs=[];homeNpc.clear();const R=rng(city.seed+99);","npcs=[];homeNpc.clear();const R=rng(city.seed+99+(rpg.g.gen-1)*37);"),
 ("if(!R.c(.5)){r.empty=true;continue}","if(!R.c(.5)){r.empty=true;continue}if(!hours.atHome(r,r.kind=='flat'?JOB.street:JOB.workshop))continue;"),
 ("{y:q[1],room:r.id,look:randomLook(R)}","{y:q[1],room:r.id,nb:true,look:randomLook(R)}"),
 ("city=generate(seed,mats);scene.add(city.group);populate();","city=generate(seed,mats,rpg.g.gen);scene.add(city.group);hours.settle(true);populate();hours.settle();"),
 ("G.uQ.value={n64:31,ps2:63,ps3:0}[m];GW.uWet.value={n64:0,ps2:.8,ps3:1}[m];size()}","G.uQ.value={n64:31,ps2:63,ps3:0}[m];hours?.paint();size()}"),
 ("let trim=null;function thin(s)","let hours=null;let trim=null;function thin(s)"),
 ("rain.visible=room<0&&!(cov&&s.gy<3)&&mode!='n64';","rain.visible=room<0&&!(cov&&s.gy<3)&&mode!='n64';hours.tick(dt,busy());"),
 ("store.set('pos',{seed:city.seed,x:s.x,z:s.z,y:s.gy,yaw:s.yaw})","store.set('pos',{seed:city.seed,x:s.x,z:s.z,y:s.gy,yaw:s.yaw,t:hours.save()})"),
 ("tip($('where').children[1],floorName(lv));","tip($('where').children[1],`${floorName(lv)}, ${hours.text()}`);"),
 ("if(rpg.hasGame()&&rpg.load()!==false)started=true;","if(rpg.hasGame()&&rpg.load()!==false)started=true;\n  {const add=(...a)=>{populate.add(...a);return npcs[npcs.length-1]},rm=n=>{scene.remove(n.p.root,n.sh);scrap(n.p);const i=npcs.indexOf(n);if(i>=0)npcs.splice(i,1)};add.look=randomLook;rm.scrap=scrap;hours=createHours({rpg,scene,settings,city:()=>city,npcs:()=>npcs,people:()=>people,hero:()=>hero,cam,rainMesh:rain,GW,G,wetOf:()=>({n64:0,ps2:.8,ps3:1})[mode]??.8,adder:add,remove:rm});hours.load(store.get('pos')?.t)}"),
 ("window.W={","window.W={hours,"),
],
'rpg.js':[
 ("close:new Set,tab:new Set}","close:new Set,tab:new Set,sleep:new Set}"),
 ("world:{fates:{},priceUp:0,water:''},farewell:null,hair0:null});","world:{fates:{},priceUp:0,water:''},farewell:null,hair0:null,hour:18});"),
 ("s.day=Math.floor(num(r.day,1,1));","s.day=Math.floor(num(r.day,1,1));s.hour=num(r.hour,18,0,23.999);"),
 ("get day(){return S.day},","get day(){return S.day},get hour(){return S.hour??18},"),
 ("sleep(){S.day++;","sleep(){S.day++;S.hour=7;emit('sleep');"),
 ("onTab:sub('tab'),","onTab:sub('tab'),onSleep:sub('sleep'),newDay(){toast('It is getting light, and you have not slept. Your next day begins when you do.')},"),
],
'city.js':[
 ("export function generate(seed,mats){dressMaterials(mats);for(let k=0;k<40;k++){const c=attempt(seed,k,mats);","// what the hour does to outdoor light, for whoever asks ambient(); hours.js keeps it up to date\nexport const DAY={sky:[1,1,1]};\n// gen: which generation walks here. The streets and houses stay; paint, signs, stock and pipes move on\nexport function generate(seed,mats,gen=1){dressMaterials(mats);for(let k=0;k<40;k++){const c=attempt(seed,k,mats,gen);"),
 ("function attempt(seed,tryNo,mats){\n","function attempt(seed,tryNo,mats,gen=1){\n  const age=max(0,gen-1),GR=rng(seed*3+age*1777+11),ageing=(i,n)=>age?(i+1+(age*5+i*3)%(n-1))%n:i,wins=[];\n"),
 ("info.push({skin:SKIN(),h:R.c(.3)?5:R.i(7,10),t:R.p(PAL),sk:R.c(.5)});for","info.push({skin:SKIN(),h:R.c(.3)?5:R.i(7,10),t:R.p(PAL),sk:R.c(.5)});if(age){const q=info[i],a=GR(),b=GR.p(PAL),k=GR.i(1,8),m=GR.p([0,0,1,1,2]);if(a<.7)q.t=b.map(v=>min(1.12,v*1.08));if(a<.55)q.skin=k+8*m}for"),
 ("seed:seed*13+id*101+7,","seed:seed*13+id*101+7+age*4001,"),
 ("a=F.at;R=rng(q.seed);","a=F.at;R=rng(q.seed-(q.place?age*4001:0));"),
 ("if(!r.place&&r.kind!='flat')r.sign=R.p(SGN[r.kind]);","if(!r.place&&r.kind!='flat'){const l=SGN[r.kind],s=R.p(l);r.sign=l[ageing(l.indexOf(s),l.length)]}"),
 ("hsign(F,2.55,R.i(0,15),.5,2.3)","hsign(F,2.55,ageing(R.i(0,15),16),.5,2.3)"),
 ("vsign(F,y+R.r(-.2,.2),R.i(0,9),","vsign(F,y+R.r(-.2,.2),ageing(R.i(0,9),10),"),
 ("(F.d||0)*7+seed*3)+fn.length)","(F.d||0)*7+seed*3)+fn.length+(o.named?0:age*911))"),
 ("  const win=(F,y,k,on,u=C/2)=>{","  const win=(F,y,k,on,u=C/2)=>{const lv_=round_(y/H);if(lv_>0&&lv_<4)wins.push({F,y,k,u,lv:lv_});"),
 ("const {sin,cos,PI,abs,min,max,hypot,floor}=Math;\nexport const C","const {sin,cos,PI,abs,min,max,hypot,floor}=Math,round_=Math.round;\nexport const C"),
 # one tidy lobby: the first house gets new tiles, white light and a clean floor
 ("  const G6=(u0,v0,u1,v1)=>X5(6,","  let tidy=false;const G6=(u0,v0,u1,v1)=>X5(tidy?0:6,"),
 ("R=rng(seed*7+h.i*331+f*17);rm=id;tint=[1,1,1];","R=rng(seed*7+h.i*331+f*17);rm=id;tidy=age>0&&f==0&&h.place=='A';tint=tidy?[1.12,1.14,1.1]:[1,1,1];if(tidy){const F=frame(h.x,h.z,h.d);light(F.at(1.4,2.2,-1.4),[.8,.95,.9],5,.8)}"),
 ("    // stairwell for this level\n","    tidy=false;tint=[1,1,1];\n    // stairwell for this level\n"),
 # how open is a spot: the share of sky over eight directions, by cell and half floor
 ("  let verts=0;const am=[0,0,0];\n","""  const OPEN=new Map(),openAt=(x,y,z)=>{const i=floor(x/C),j=floor(z/C),l=max(0,floor(y/1.4+.15));if(!inb(i,j)||l>40)return 1;const key=l*1024+j*N+i;let v=OPEN.get(key);if(v!==undefined)return v;const k0=I(i,j),y0=l*1.4;
    if(cover[k0]&&y0<H||solid[k0]&&y0<topH(k0)*H-.7)v=.02;else{v=0;for(let a=0;a<8;a++){const dx=cos(a*PI/4),dz=sin(a*PI/4);let t=0;for(let r=1;r<=6;r++){const X=floor((i+.5)+dx*r),Z=floor((j+.5)+dz*r),q=inb(X,Z)?I(X,Z):-1,top=q<0?11*H:topH(q)*H;if(top>y0+.9)t=max(t,(top-y0)/max(.5,(r-.5)*C))}v+=1-t/Math.sqrt(1+t*t)}v=min(1,Math.pow(v/8*1.25,.66)*1.04)}OPEN.set(key,v);return v};
  let verts=0;const am=[0,0,0];
"""),
 ("n=b.p.length/3,c=new Uint8Array(n*4);verts+=n;","n=b.p.length/3,c=new Uint8Array(n*4),sk=new Uint8Array(n*4);verts+=n;"),
 ("      const g=b.g[i];if(!g){const o=crease","""      {const s=(am[0]+am[1]+am[2])/max(1e-4,R_+G_+B_),e=r>=BID?.07:r>=0?.05+.03*min(3,rooms[r].level):openAt(x+nx*.35,y+ny*.1,z+nz*.35);sk[i*4]=255*min(1,s);sk[i*4+1]=255*e;const q=b.g[i];
        if(q)sk[i*4+2]=b.mt==4?204:q<1&&(b.mt==1||b.mt==0)&&r<0?25+floor(((floor((x-nx*.5)/C)*7+floor((z-nz*.5)/C)*13+floor((y+.1)/H)*29+floor(abs(nx)*2)*5)*37%97)/97*127):255}
      const g=b.g[i];if(!g){const o=crease"""),
 ("g.setAttribute('col',new T.BufferAttribute(c,4,true));","g.setAttribute('col',new T.BufferAttribute(c,4,true));g.setAttribute('sk',new T.BufferAttribute(sk,4,true));"),
 ("ambient(x,y,z,r){const o=[0,0,0];amb(y,.4,r,o);","ambient(x,y,z,r){const o=[0,0,0];amb(y,.4,r,o);{const e=r>=BID?.07:r>=0?.1:openAt(x,y,z);for(let i=0;i<3;i++)o[i]=o[i]*(1+(DAY.sky[i]-1)*e*.8)+(r<0&&e>.28?max(0,DAY.sky[1]-1)*.055*min(1,(e-.28)*5)*(e>.7?.3:1):0)}"),
 ("  return{group,lights,near,rooms,","  return{group,wins,gen,lights,near,rooms,"),
]}
out={};bad=[]
for f,l in E.items():
    s=open(os.path.join(d,f),encoding='utf-8').read()
    for a,b in l:
        if b in s: continue          # already there
        if s.count(a)!=1: bad.append(f'{f}: {s.count(a)}x  {a[:90]!r}');continue
        s=s.replace(a,b)
    out[f]=s
if bad: print('\n'.join(bad));print('Nothing was written.');sys.exit(1)
if not check:
    for f,s in out.items(): open(os.path.join(d,f),'w',encoding='utf-8').write(s)
print('fits' if check else 'done',', '.join(E))
