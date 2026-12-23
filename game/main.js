import * as T from 'three';
import {generate,signTexture,SIGNS,C,H,N,rng} from './city.js';
import {People,OPT,randomLook,randomName} from './people.js';
const $=i=>document.getElementById(i),{sin,cos,PI,abs,min,max,hypot,atan2,exp,floor}=Math,clamp=(x,a,b)=>min(b,max(a,x)),wrap=a=>atan2(sin(a),cos(a)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const store={get(k){try{return JSON.parse(localStorage.getItem('walled.'+k))}catch{return null}},set(k,v){try{localStorage.setItem('walled.'+k,JSON.stringify(v))}catch{}}};
const touch=matchMedia('(pointer:coarse)').matches;$('help').textContent=touch?'Left side: move. Right side: look. Walk through any open door.':'WASD to walk, Shift to run, drag to look, scroll to zoom. Walk through any open door.';
/* ---------- renderer and static materials ---------- */
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});ren.outputColorSpace=T.LinearSRGBColorSpace;ren.setPixelRatio(1);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.06,130),FOG=new T.Vector3(.150,.125,.215);ren.setClearColor(new T.Color(FOG.x,FOG.y,FOG.z));
const vs=()=>Array.from({length:8},()=>new T.Vector3());
const G={uFog:{value:FOG},uFogN:{value:7},uFogF:{value:46},uSnap:{value:new T.Vector2()},uQ:{value:63}},GW={uWet:{value:1},uWp:{value:vs()},uWc:{value:vs()},uT:{value:0}};
const VS=`attribute vec4 col;uniform float uFogN,uFogF;uniform vec2 uSnap;varying vec4 vC;varying vec2 vUv;varying float vF;varying vec3 vW;
void main(){vUv=uv;vC=col;vW=position;vec4 mv=viewMatrix*vec4(position,1.);vF=clamp((length(mv.xyz)-uFogN)/(uFogF-uFogN),0.,1.);vF=1.-(1.-vF)*(1.-vF);gl_Position=projectionMatrix*mv;
if(uSnap.x>0.){vec2 g=uSnap*.5;gl_Position.xy=floor(gl_Position.xy/gl_Position.w*g+.5)/g*gl_Position.w;}}`;
const FS=(wet,cut)=>`uniform sampler2D map;uniform vec3 uFog;uniform float uQ;varying vec4 vC;varying vec2 vUv;varying float vF;varying vec3 vW;
${wet?'uniform float uWet,uT;uniform vec3 uWp[8],uWc[8];':''}
float bay(vec2 p){p=floor(mod(p,4.));float a=mod(p.x+p.y*2.,4.);return (mod(p.x*2.+p.y*3.,4.)*4.+a)/16.-.47;}
void main(){vec4 t=texture2D(map,vUv);${cut?'if(t.a<.45)discard;':''}vec3 c=t.rgb*vC.rgb*2.;
${wet?`if(uWet>0.){vec3 V=normalize(vW-cameraPosition);vec3 r=vec3(V.x,-V.y,V.z);vec2 w=vec2(sin(vW.x*9.+uT*1.3)+sin(vW.z*13.-uT*1.9),cos(vW.z*11.+uT*1.6)+sin(vW.x*15.+uT))*.010;r.xz+=w;float rl=length(r.xz)+1e-4;vec3 s=vec3(0.);
for(int i=0;i<8;i++){vec3 d=uWp[i]-vW;float dl=length(d.xz)+1e-4;float h=1.-dot(d.xz/dl,r.xz/rl);float e=atan(d.y,dl)-atan(r.y,rl);s+=uWc[i]*exp(-h*dl*dl*5.-e*e*5.)*max(0.,1.-dl/16.);}
float fr=.25+.75*pow(1.-max(-V.y,0.),3.);c+=(s*2.3+uFog*.5)*fr*(.22+.78*t.a)*uWet;}`:''}
c=mix(c,uFog,vF);if(uQ>0.)c=floor(c*uQ+.5+bay(gl_FragCoord.xy)*.9)/uQ;gl_FragColor=vec4(c,1.);}`;
const TEX=[],mat=(map,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS(o.wet,o.cut),side:T.DoubleSide,uniforms:{...G,...(o.wet?GW:{}),map:{value:map}}});
const load=async(u,x,y)=>{const b=await createImageBitmap(await(await fetch(u)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});const t=new T.Texture(b);t.flipY=false;t.colorSpace=T.NoColorSpace;if(x)t.wrapS=T.RepeatWrapping;if(y)t.wrapT=T.RepeatWrapping;t.needsUpdate=true;TEX.push(t);return t};
/* ---------- sky and rain ---------- */
const sky=new T.Mesh(new T.SphereGeometry(100,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:G,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 uFog;void main(){vec3 n=normalize(d);float s=sin(n.x*6.+n.z*3.)*sin(n.z*7.-n.y*5.);gl_FragColor=vec4(mix(uFog*1.15,vec3(.36,.29,.47),smoothstep(0.,.9,n.y))+s*.03+vec3(.12,.05,.02)*smoothstep(.6,0.,abs(n.y-.15)),1.);}'}));sky.renderOrder=-1;scene.add(sky);
const rain=(()=>{const n=420,p=[],a=[];for(let i=0;i<n;i++){const s=[Math.random(),Math.random(),Math.random()];p.push(...s,...s);a.push(0,1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('e',new T.Float32BufferAttribute(a,1));
  const m=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:GW.uT,uA:{value:1}},vertexShader:'attribute float e;uniform float uT;varying float v;void main(){vec3 b=vec3(14.,9.,14.);vec3 p=position*b;p.y-=uT*9.;p=mod(p-cameraPosition,b)-b*.5+cameraPosition;p.y+=e*.32;v=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float uA;varying float v;void main(){gl_FragColor=vec4(.7,.72,.9,.20*uA*v);}'}));m.frustumCulled=false;scene.add(m);return m})();
const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,3,32,32,31);g.addColorStop(0,'#000b');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,64,64);const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});const q=new T.PlaneGeometry(1,1).rotateX(-PI/2);return()=>{const s=new T.Mesh(q,m);s.position.y=.012;s.scale.set(.85,1,.85);return s}})();

/* ---------- state ---------- */
let city,mats,people,hero,npcs=[],mode,play=false,tab='body',look=store.get('look')||randomLook(),runLock=false,room=-1,mapBase;
if(look.outerC==null||look.legs==null)look=randomLook();
const K={},st={x:0,y:0,id:null},Cm={yaw:0,pitch:.10,dist:2.7,cur:2.7,drag:0};
const JOB={street:['Water carrier','Rubbish collector','Rent collector','Schoolteacher','Electrician','Postal worker','Seamstress','Porter','Fortune teller','Night watchman','Student','Cook','Locksmith','Nurse'],tea:['Tea house keeper'],clinic:['Dentist','Herbalist'],shop:['Shopkeeper'],workshop:['Metalworker','Tailor']};
const SAY=['Mind the drip.','Third floor lost its lights again.','The noodles are good today.','You are new on this stair.','Roof is quieter than down here.','Watch your head on the pipes.','Rent is due, friend.','The kettle is always on.'];
function populate(){for(const n of npcs){scene.remove(n.p.root,n.sh);n.p.dispose()}npcs=[];const R=rng(city.seed+99);
  const add=(x,z,yaw,job,o={})=>{const l=randomLook(R),p=people.make(l);p.S.x=x;p.S.z=z;p.S.yaw=yaw;const sh=blob();scene.add(p.root,sh);npcs.push({p,sh,job,say:R.p(SAY),R:rng(npcs.length*77+city.seed+5),room:-1,...o})};
  const far=city.open.filter(([x,z])=>hypot((x+.5)*C-city.spawn[0],(z+.5)*C-city.spawn[1])>5);
  for(let i=0;i<20;i++){const c=R.p(far);add((c[0]+.5)*C,(c[1]+.5)*C,R()*6,R.p(JOB.street),{cell:c,walk:.75+R()*.5,wait:R()*3})}
  add(city.spawn[0]-3.4,city.spawn[1]-2.3,.2,'Food cart owner');
  for(const r of city.rooms)if(r.keep&&R.c(.55)){const q=r.F.at(r.keep[0],0,r.keep[1]);add(q[0],q[2],atan2(r.nx,r.nz),R.p(JOB[r.kind]),{room:r.id})}}
function build(seed){if(city){scene.remove(city.group);city.group.traverse(o=>o.geometry?.dispose())}city=generate(seed,mats);scene.add(city.group);populate();
  hero.p.S.x=city.spawn[0];hero.p.S.z=city.spawn[1];hero.p.S.yaw=0;room=-1;hero.p.lit=false;
  mapBase=document.createElement('canvas');mapBase.width=mapBase.height=N*20;const x=mapBase.getContext('2d');for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;x.fillStyle=city.solid[k]?(city.room[k]>=0?'#8a5a3c':'#3a2c38'):city.cover[k]?'#5f8f8a':'#e8d9bd';x.fillRect(i*20,j*20,20,20)}
  for(const r of city.rooms){x.fillStyle='#ffb347';x.beginPath();x.arc(r.door[0]/C*20,r.door[1]/C*20,3.5,0,7);x.fill()}}
/* ---------- character creator ---------- */
const FACE=['Face 1','Face 2','Face 3','Face 4','Face 5','Face 6','Face 7','Face 8'];
const UI={body:[['Frame','sex','range',0,1,.01,'Masculine','Feminine'],['Build','build','range',0,3,.01],['Height','height','range',.88,1.12,.005],['Skin','skin','sw',OPT.skin]],
  head:[['Face','face','step',FACE],['Hair','hair','step',OPT.hair],['Hair color','hairC','sw',OPT.hairC],['Beard','beard','step',OPT.beard],['Hat','hat','step',OPT.hat],['Hat color','hatC','sw',OPT.cloth]],
  wear:[['Shirt','shirt','sw',OPT.cloth],['Sleeves','sleeves','step',OPT.sleeves],['Outerwear','outer','step',OPT.outer],['Color','outerC','sw',OPT.cloth],['Legs','legs','step',OPT.legs],['Color','pants','sw',OPT.cloth],['Feet','feet','step',OPT.feet],['Shoe color','shoes','sw',OPT.cloth]]};
const changed=()=>{hero.p.set(look);store.set('look',look)};
function rows(){document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==tab));$('name').value=look.name;const box=$('rows');box.replaceChildren();
  for(const[lab,key,type,a,b,s]of UI[tab]){const r=document.createElement('div');r.className='r';const t=document.createElement('label');t.textContent=lab;r.append(t);
    if(type=='range'){const i=document.createElement('input');i.type='range';i.id='f-'+key;t.htmlFor=i.id;i.min=a;i.max=b;i.step=s;i.value=look[key];i.oninput=()=>{look[key]=+i.value;changed()};r.append(i)}
    else if(type=='step'){const d=document.createElement('div'),v=document.createElement('span');d.className='st';const go=k=>{look[key]=(look[key]+k+a.length)%a.length;v.textContent=a[look[key]];changed()};const mk=(x,k,n)=>{const e=document.createElement('button');e.textContent=x;e.setAttribute('aria-label',n+' '+lab.toLowerCase());e.onclick=()=>go(k);return e};v.textContent=a[look[key]];d.append(mk('‹',-1,'Previous'),v,mk('›',1,'Next'));r.append(d)}
    else{const d=document.createElement('div');d.className='sw';a.forEach((c,k)=>{const e=document.createElement('button');e.style.background=c;e.setAttribute('aria-label',lab+' '+(k+1));e.setAttribute('aria-pressed',look[key]==k);e.onclick=()=>{look[key]=k;[...d.children].forEach((q,j)=>q.setAttribute('aria-pressed',j==k));changed()};d.append(e)});r.append(d)}
    box.append(r)}}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;rows()});
$('name').oninput=()=>{look.name=$('name').value;store.set('look',look)};$('rnd').onclick=()=>{look=randomLook();changed();rows()};
const enter=()=>{play=true;document.body.classList.add('play');Cm.yaw=hero.p.S.yaw+PI;Cm.pitch=.1;Cm.dist=2.7;$('c').focus();size()};
$('go').onclick=enter;$('edit').onclick=()=>{play=false;document.body.classList.remove('play');Cm.yaw=hero.p.S.yaw+.35;Cm.pitch=.04;rows();size()};
$('newc').onclick=()=>{const s=1+floor(Math.random()*99999);store.set('seed',s);$('msg').hidden=false;$('msg').style.display='';setTimeout(()=>{build(s);Cm.yaw=PI;$('msg').style.display='none';$('c').focus()},40)};
$('run').onclick=()=>{runLock=!runLock;$('run').setAttribute('aria-pressed',runLock)};
/* ---------- input ---------- */
const code={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',ShiftRight:'ShiftLeft'},typing=e=>/INPUT/.test(e.target.tagName);
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||typing(e)||!play)return;K[code[e.code]||e.code]=1;if(/^Arrow/.test(e.code))e.preventDefault();if(/^Digit[123]$/.test(e.code))setMode(['n64','ps2','ps3'][e.code[5]-1])});
addEventListener('keyup',e=>{K[code[e.code]||e.code]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});
const cv=$('c'),pt={};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);cv.focus();if(play&&e.pointerType=='touch'&&e.clientX<innerWidth*.5&&st.id==null){st.id=e.pointerId;st.ox=e.clientX;st.oy=e.clientY;$('stick').style.cssText=`display:block;left:${st.ox}px;top:${st.oy}px`}else pt[e.pointerId]=[e.clientX,e.clientY]});
cv.addEventListener('pointermove',e=>{if(e.pointerId==st.id){const x=(e.clientX-st.ox)/50,y=(e.clientY-st.oy)/50,l=max(1,hypot(x,y));st.x=x/l;st.y=y/l;$('stick').firstChild.style.transform=`translate(${st.x*40}px,${st.y*40}px)`}else if(pt[e.pointerId]){const q=pt[e.pointerId];Cm.yaw-=(e.clientX-q[0])*.0065;Cm.pitch=clamp(Cm.pitch+(e.clientY-q[1])*.005,-.75,1.1);q[0]=e.clientX;q[1]=e.clientY;Cm.drag=1.5}});
const up=e=>{if(e.pointerId==st.id){st.id=null;st.x=st.y=0;$('stick').style.display='none'}delete pt[e.pointerId]};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();Cm.dist=clamp(Cm.dist*(1+e.deltaY*.001),1,6)},{passive:false});
/* ---------- display modes ---------- */
function setMode(m){mode=m;store.set('mode',m);document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==m));
  for(const t of TEX){t.magFilter=T.LinearFilter;t.minFilter=t.hero?T.LinearFilter:m=='ps3'?T.LinearMipmapLinearFilter:T.LinearMipmapNearestFilter;t.anisotropy=m=='ps3'?8:1;t.needsUpdate=true}
  G.uQ.value={n64:31,ps2:63,ps3:0}[m];GW.uWet.value={n64:0,ps2:.8,ps3:1}[m];size()}
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{setMode(b.dataset.m);cv.focus()});
function size(){const w=innerWidth,h=innerHeight,a=w/h,rh=mode=='n64'?240:mode=='ps2'?448:min(1080,h*min(2,devicePixelRatio));ren.setSize(max(2,Math.round(rh*a)),Math.round(rh),false);cam.aspect=a;cam.fov=a<.8?70:58;const W=Math.round(rh*a),HH=Math.round(rh);
  if(play)cam.clearViewOffset();else if(w>760)cam.setViewOffset(W,HH,W*min(400,w*.46)/w/2,0,W,HH);else cam.setViewOffset(W,HH,0,HH*.29,W,HH);cam.updateProjectionMatrix();G.uSnap.value.set(mode=='n64'?W:0,mode=='n64'?HH:0)}
addEventListener('resize',size);
/* ---------- loop ---------- */
const o=new T.Vector3(),dir=new T.Vector3(),ct=new T.Vector3(),cp=new T.Vector3();let near8=0;
function turn(p,t,dt,k=9){const d=wrap(t-p.S.yaw),r=clamp(d*k,-5.5,5.5)*dt;p.S.yaw=wrap(p.S.yaw+(abs(r)>abs(d)?d:r));p.S.turn+=(clamp(d*2,-1,1)-p.S.turn)*(1-exp(-dt*7))}
function step(dt){GW.uT.value+=dt;const h=hero.p,s=h.S;
  let ix=(K.KeyD||0)-(K.KeyA||0)+st.x,iz=(K.KeyS||0)-(K.KeyW||0)+st.y,m=min(1,hypot(ix,iz));if(m<.12||!play)m=0;
  const want=m*(K.ShiftLeft||runLock?3.9:1.45);s.spd+=(want-s.spd)*(1-exp(-dt*(want>s.spd?6:9)));if(s.spd<.02&&!m)s.spd=0;
  if(m)turn(h,atan2(ix,iz)+Cm.yaw,dt);else s.turn*=exp(-dt*6);
  const px=s.x,pz=s.z;s.x+=sin(s.yaw)*s.spd*dt;s.z+=cos(s.yaw)*s.spd*dt;for(const n of npcs){const dx=s.x-n.p.S.x,dz=s.z-n.p.S.z,d=hypot(dx,dz);if(d<.45&&d>1e-4){s.x=n.p.S.x+dx/d*.45;s.z=n.p.S.z+dz/d*.45}}city.collide(s,.22);
  const mvd=hypot(s.x-px,s.z-pz)/max(dt,1e-4);if(mvd<s.spd*.6)s.spd+=(mvd-s.spd)*(1-exp(-dt*8));
  const rg=city.region(s.x,s.z);if(rg>-2)room=rg;h.update(dt);h.light(city,room);hero.sh.position.set(s.x,room>=0?.02:.012,s.z);
  // residents wander from cell to cell
  let best=null,bd=2.6;for(const n of npcs){const q=n.p.S,dx=s.x-q.x,dz=s.z-q.z,d=hypot(dx,dz),vis=d<(n.cell?32:9);n.p.root.visible=n.sh.visible=vis;let w=0;
    if(n.cell){n.wait-=dt;if(d<1.5&&play){n.wait=max(n.wait,.6)}else if(n.wait<0){if(!n.to){const op=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[n.cell[0]+a,n.cell[1]+b]).filter(([a,b])=>city.cellFree(a,b)),f=op.filter(c=>!n.prev||c[0]!=n.prev[0]||c[1]!=n.prev[1]);const c=n.R.p(f.length?f:op.length?op:[n.cell]);n.prev=n.cell;n.cell=c;n.to=[(c[0]+.5+n.R.r(-.2,.2))*C,(c[1]+.5+n.R.r(-.2,.2))*C]}
        const ex=n.to[0]-q.x,ez=n.to[1]-q.z;if(hypot(ex,ez)<.25){n.to=null;if(n.R.c(.1))n.wait=n.R.r(1.5,6)}else{w=n.walk;turn(n.p,atan2(ex,ez),dt,5)}}}
    q.spd+=(w-q.spd)*(1-exp(-dt*5));if(q.spd<.02&&!w)q.spd=0;q.x+=sin(q.yaw)*q.spd*dt;q.z+=cos(q.yaw)*q.spd*dt;if(n.cell&&q.spd)city.collide(q,.22);
    const a=wrap(atan2(dx,dz)-q.yaw),lk=d<3&&abs(a)<1.7?clamp(a,-1,1):0;q.look+=(lk-q.look)*(1-exp(-dt*4));if(d<1.5&&abs(a)>.7&&!q.spd&&n.cell)turn(n.p,atan2(dx,dz),dt,3);
    if(vis){n.p.update(dt);n.p.light(city,n.room);n.sh.position.set(q.x,n.room>=0?.02:.012,q.z);if(d<bd&&n.room==room&&play){bd=d;best=n}}else q.t+=dt}
  // camera
  const hh=look.height,face=!play&&tab=='head';
  if(play){if(m&&(Cm.drag-=dt)<0&&!Object.keys(pt).length)Cm.yaw+=wrap(s.yaw+PI-Cm.yaw)*(1-exp(-dt*1.5))*max(0,ss(-.9,.4,cos(s.yaw+PI-Cm.yaw)));ct.set(s.x,1.42*hh,s.z)}else ct.set(s.x,(face?1.5:.93)*hh,s.z);
  const D=play?Cm.dist*(room>=0?.8:1):face?(innerWidth>760?1.15:1.0):innerWidth>760?2.55:3.9;dir.set(sin(Cm.yaw)*cos(Cm.pitch),sin(Cm.pitch),cos(Cm.yaw)*cos(Cm.pitch));o.copy(ct);
  const cl=play?max(.25,city.clear(o,dir,D)):D;Cm.cur=cl<Cm.cur?cl:Cm.cur+(cl-Cm.cur)*(1-exp(-dt*4));if(!play)Cm.cur+=(D-Cm.cur)*(1-exp(-dt*9));
  cam.position.copy(ct).addScaledVector(dir,Cm.cur);if(play&&Cm.cur>1.2){/* a touch over the shoulder */}cam.lookAt(ct);h.root.visible=Cm.cur>.55;sky.position.copy(cam.position);
  const cov=city.cover[floor(cam.position.z/C)*N+floor(cam.position.x/C)];rain.visible=room<0&&!cov&&mode!='n64';
  if((near8-=dt)<0){near8=.15;const L=city.lights.filter(l=>l.room<0).map(l=>[l,(l.p[0]-s.x)**2+(l.p[2]-s.z)**2]).sort((a,b)=>a[1]-b[1]);for(let i=0;i<8;i++){const l=L[i]?.[0];if(l){GW.uWp.value[i].fromArray(l.p);GW.uWc.value[i].fromArray(l.c)}else GW.uWc.value[i].set(0,0,0)}
    if(play){hud()}}
  const w=$('who');if(best){cp.set(best.p.S.x,1.92*best.p.look.height,best.p.S.z).project(cam);if(cp.z<1){w.style.display='block';w.style.left=clamp((cp.x*.5+.5)*innerWidth,110,innerWidth-110)+'px';w.style.top=max(120,(-cp.y*.5+.5)*innerHeight)+'px';if(w.n!=best){w.n=best;w.children[0].textContent=best.p.look.name+', '+best.job.toLowerCase();w.children[1].textContent=best.say}}}else{w.style.display='none';w.n=null}}
function hud(){const s=hero.p.S,x=$('map').getContext('2d'),k=280/9;x.save();x.clearRect(0,0,280,280);x.imageSmoothingEnabled=false;x.translate(140,140);x.scale(k/20,k/20);x.drawImage(mapBase,-s.x/C*20,-s.z/C*20);x.restore();x.save();x.translate(140,140);x.rotate(PI-s.yaw);x.fillStyle='#d9402a';x.beginPath();x.moveTo(0,-15);x.lineTo(10,11);x.lineTo(0,5);x.lineTo(-10,11);x.fill();x.restore();
  const r=city.rooms[room];$('place').textContent=r?(r.sign>=0?SIGNS.h[r.sign].join(' · '):'Private flat'):city.cover[floor(s.z/C)*N+floor(s.x/C)]?'Covered passage':(s.x/C>=city.sq[0]&&s.x/C<city.sq[2]&&s.z/C>=city.sq[1]&&s.z/C<city.sq[3])?'The square':'Alley'}
let last=0;function loop(t){const dt=min(.05,(t-last)/1000||0);last=t;step(dt);ren.render(scene,cam);requestAnimationFrame(loop)}
try{
  const[data,wall,cityT,trims,ground,ppl,sign]=await Promise.all([fetch('people.json').then(r=>{if(!r.ok)throw Error('people');return r.json()}),load('wall.webp',1,1),load('city.webp'),load('trims.webp',1),load('ground.webp',1,1),load('people.webp'),signTexture()]);
  ppl.hero=true;ppl.generateMipmaps=false;TEX.push(sign);mats=[mat(wall),mat(cityT,{cut:1}),mat(trims,{cut:1}),mat(ground,{wet:1}),mat(sign)];people=new People(data,ppl,G);
  hero={p:people.make(look),sh:blob()};scene.add(hero.p.root,hero.sh);build(store.get('seed')||1987);Cm.yaw=.35;Cm.pitch=.04;setMode(store.get('mode')||'ps2');rows();$('msg').style.display='none';
  if(location.hash=='#test')window.W={city:()=>city,hero,npcs:()=>npcs,Cm,K,step,enter,build,setMode,size,setLook:l=>{look={...look,...l};changed()},tab:t=>{tab=t;rows()},room:v=>{room=v},render:()=>ren.render(scene,cam),info:()=>ren.info.render};else requestAnimationFrame(loop);
}catch(e){console.error(e);$('msg').style.display='';$('msg').textContent='The city could not start. Check that WebGL is turned on in this browser, then reload.'}
