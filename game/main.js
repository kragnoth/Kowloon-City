import * as T from 'three';
import {generate,signTexture,SIGNS,HOUSES,C,H,N,BID,rng} from './city.js';
import {People,OPT,UI_EXTRA,randomLook,randomName} from './people.js';
import {createRPG} from './rpg.js';
import story from './story.js';
const $=i=>document.getElementById(i),{sin,cos,PI,abs,min,max,hypot,atan2,exp,floor}=Math,clamp=(x,a,b)=>min(b,max(a,x)),wrap=a=>atan2(sin(a),cos(a)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const store={get(k){try{return JSON.parse(localStorage.getItem('walled.'+k))}catch{return null}},set(k,v){try{localStorage.setItem('walled.'+k,JSON.stringify(v))}catch{}}};
const touch=matchMedia('(pointer:coarse)').matches;$('help').textContent=touch?'Left side: move. Right side: look. Tap a name to talk.':'WASD walk, Shift run, drag to look, E talk or use, J journal, B bag';
/* ---------- renderer and static materials ---------- */
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:false,stencil:true,powerPreference:'high-performance'});ren.outputColorSpace=T.LinearSRGBColorSpace;ren.setPixelRatio(1);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.06,130),FOG=new T.Vector3(.150,.125,.215);ren.setClearColor(new T.Color(FOG.x,FOG.y,FOG.z));
const vs=()=>Array.from({length:8},()=>new T.Vector3());
const G={uFog:{value:FOG},uFogN:{value:7},uFogF:{value:46},uSnap:{value:new T.Vector2()},uQ:{value:63}},GW={uWet:{value:1},uWp:{value:vs()},uWc:{value:vs()},uT:{value:0}};
const VS=`attribute vec4 col;uniform float uFogN,uFogF;uniform vec2 uSnap;varying vec4 vC;varying vec2 vUv;varying float vF;varying vec3 vW;
void main(){vUv=uv;vC=col;vW=position;vec4 mv=viewMatrix*vec4(position,1.);vF=clamp((length(mv.xyz)-uFogN)/(uFogF-uFogN),0.,1.);vF=1.-(1.-vF)*(1.-vF);gl_Position=projectionMatrix*mv;
if(uSnap.x>0.){vec2 g=uSnap*.5;gl_Position.xy=floor(gl_Position.xy/gl_Position.w*g+.5)/g*gl_Position.w;}}`;
const FS=(wet,cut)=>`uniform sampler2D map;uniform vec3 uFog;uniform float uQ;varying vec4 vC;varying vec2 vUv;varying float vF;varying vec3 vW;
vec3 skyc(vec3 n){float h=max(n.y,0.);return mix(uFog*1.15,vec3(.36,.29,.47),smoothstep(0.,.9,h))+vec3(.13,.06,.03)*(1.-smoothstep(0.,.5,abs(n.y-.05)));}
${wet?'uniform float uWet,uT;uniform vec3 uWp[8],uWc[8];':''}
float bay(vec2 p){p=floor(mod(p,4.));float a=mod(p.x+p.y*2.,4.);return (mod(p.x*2.+p.y*3.,4.)*4.+a)/16.-.47;}
void main(){vec4 t=texture2D(map,vUv);${cut?'if(t.a<.45)discard;':''}vec3 c=t.rgb*vC.rgb*2.;
${wet?`if(uWet>0.){vec3 V=normalize(vW-cameraPosition);vec3 r=vec3(V.x,-V.y,V.z);vec2 w=vec2(sin(vW.x*9.+uT*1.3)+sin(vW.z*13.-uT*1.9),cos(vW.z*11.+uT*1.6)+sin(vW.x*15.+uT))*.010;r.xz+=w;float rl=length(r.xz)+1e-4;vec3 s=vec3(0.);
for(int i=0;i<8;i++){vec3 d=uWp[i]-vW;float dl=length(d.xz)+1e-4;float h=1.-dot(d.xz/dl,r.xz/rl);float e=atan(d.y,dl)-atan(r.y,rl);s+=uWc[i]*exp(-h*dl*dl*5.-e*e*5.)*max(0.,1.-dl/16.);}
float fr=.25+.75*pow(1.-max(-V.y,0.),3.);c+=(s*2.3+uFog*.5)*fr*(.22+.78*t.a)*uWet;}`:''}
c=mix(c,skyc(normalize(vW-cameraPosition))*.93,vF);if(uQ>0.)c=floor(c*uQ+.5+bay(gl_FragCoord.xy)*.9)/uQ;gl_FragColor=vec4(c,1.);}`;
const TEX=[],mat=(map,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS(o.wet,o.cut),side:T.DoubleSide,uniforms:{...G,...(o.wet?GW:{}),map:{value:map}}});
const load=async(u,x,y)=>{const b=await createImageBitmap(await(await fetch(u)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});const t=new T.Texture(b);t.flipY=false;t.colorSpace=T.NoColorSpace;if(x)t.wrapS=T.RepeatWrapping;if(y)t.wrapT=T.RepeatWrapping;t.needsUpdate=true;TEX.push(t);return t};
/* ---------- sky and rain ---------- */
const sky=new T.Mesh(new T.SphereGeometry(100,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:G,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 uFog;vec3 skyc(vec3 n){float h=max(n.y,0.);return mix(uFog*1.15,vec3(.36,.29,.47),smoothstep(0.,.9,h))+vec3(.13,.06,.03)*(1.-smoothstep(0.,.5,abs(n.y-.05)));}void main(){vec3 n=normalize(d);float s=sin(n.x*6.+n.z*3.)*sin(n.z*7.-n.y*5.);gl_FragColor=vec4(skyc(n)+s*.025*smoothstep(.1,.4,n.y),1.);}'}));sky.renderOrder=-1;scene.add(sky);
const rain=(()=>{const n=420,p=[],a=[];for(let i=0;i<n;i++){const s=[Math.random(),Math.random(),Math.random()];p.push(...s,...s);a.push(0,1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('e',new T.Float32BufferAttribute(a,1));
  const m=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:GW.uT,uA:{value:1}},vertexShader:'attribute float e;uniform float uT;varying float v;void main(){vec3 b=vec3(14.,9.,14.);vec3 p=position*b;p.y-=uT*9.;p=mod(p-cameraPosition,b)-b*.5+cameraPosition;p.y+=e*.32;v=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float uA;varying float v;void main(){gl_FragColor=vec4(.7,.72,.9,.20*uA*v);}'}));m.frustumCulled=false;scene.add(m);return m})();
const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,3,32,32,31);g.addColorStop(0,'#000b');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,64,64);const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});const q=new T.PlaneGeometry(1,1).rotateX(-PI/2);return()=>{const s=new T.Mesh(q,m);s.position.y=.012;s.scale.set(.85,1,.85);return s}})();

// cast shadows: the figure flattened onto the floor, away from the nearest lamp
const shVS=`#include <common>
#include <skinning_pars_vertex>
uniform vec3 uL;uniform float uY;varying float vA;void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);float h=max(w.y-uY,0.);float up=max(uL.y-w.y,.5);vec2 o=(w.xz-uL.xz)*h/up;float l=length(o),m=1.15*h;if(l>m)o*=m/l;vA=1.-clamp(length(o)/1.9,0.,1.)*.85;gl_Position=projectionMatrix*viewMatrix*vec4(w.x+o.x,uY+.018,w.z+o.y,1.);}`;
function caster(p){const u={uL:{value:new T.Vector3(0,4,0)},uY:{value:0},uA:{value:0}},m=new T.SkinnedMesh(p.g,new T.ShaderMaterial({uniforms:u,vertexShader:shVS,fragmentShader:'uniform float uA;varying float vA;void main(){gl_FragColor=vec4(.03,.02,.05,uA*vA);}',transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,stencilWrite:true,stencilFunc:T.EqualStencilFunc,stencilRef:0,stencilZPass:T.IncrementStencilOp}));
  m.frustumCulled=false;m.renderOrder=2;p.root.add(m);p.cast={m,u,upd(dt,on){m.visible=on;if(!on)return;if(m.skeleton!==p.mesh.skeleton)m.bind(p.mesh.skeleton,new T.Matrix4());if(m.geometry!==p.mesh.geometry)m.geometry=p.mesh.geometry;const L=p.u.uLp.value[0],c=p.u.uLc.value[0],s=p.S,st=min(1,(c.x+c.y+c.z)*.55)*max(0,1-hypot(L.x-s.x,L.z-s.z)/6);u.uL.value.lerp(L,1-exp(-dt*6));u.uY.value=s.y||0;u.uA.value+=(st*.62-u.uA.value)*(1-exp(-dt*5))}}}
/* ---------- state ---------- */
let city,mats,people,hero,rpg,npcs=[],props=[],homeNpc=new Map(),focus=null,placeId=null,backgr=store.get('bg')||story.backgrounds[0].id,mode,play=false,tab='body',look=store.get('look')||randomLook(),runLock=false,room=-1,mapBase;
if(look.outerC==null||look.legs==null)look=randomLook();look.sex=Math.round(look.sex);look.build=Math.round(look.build);
const K={},st={x:0,y:0,id:null},Cm={yaw:0,pitch:.10,dist:2.7,cur:2.7,drag:0};
const JOB={street:['Water carrier','Rubbish collector','Rent collector','Schoolteacher','Electrician','Postal worker','Seamstress','Porter','Fortune teller','Night watchman','Student','Cook','Locksmith','Nurse'],tea:['Tea house keeper'],clinic:['Dentist','Herbalist'],shop:['Shopkeeper'],workshop:['Metalworker','Tailor']};
const SAY=['Mind the drip.','Third floor lost its lights again.','The noodles are good today.','You are new on this stair.','Roof is quieter than down here.','Watch your head on the pipes.','Rent is due, friend.','The kettle is always on.'];
function populate(){for(const n of npcs){scene.remove(n.p.root,n.sh);n.p.dispose()}npcs=[];homeNpc.clear();const R=rng(city.seed+99);
  const add=(x,z,yaw,job,o={})=>{const l=o.look||randomLook(R),p=people.make(l);p.S.y=o.y||0;p.S.x=x;p.S.z=z;p.S.yaw=yaw;const sh=blob();caster(p);scene.add(p.root,sh);npcs.push({p,sh,job,say:R.p(SAY),R:rng(npcs.length*77+city.seed+5),room:-1,...o})};
  const far=city.open.filter(([x,z])=>hypot((x+.5)*C-city.spawn[0],(z+.5)*C-city.spawn[1])>5);
  for(let i=0;i<20;i++){const c=R.p(far);add((c[0]+.5)*C,(c[1]+.5)*C,R()*6,R.p(JOB.street),{cell:c,walk:.75+R()*.5,wait:R()*3})}
  populate.add=add;
  // the people of the story stand in their places
  for(const[id,n]of Object.entries(story.npcs)){const pl=city.places[n.place],s=pl?.npc[n.slot||0];if(!s){console.warn('no spot for',id);continue}add(s.x,s.z,s.yaw,n.job,{id,look:{...randomLook(rng(id.length*991+id.charCodeAt(0)*37+id.charCodeAt(id.length-1))),...n.look,name:n.name},y:s.y,room:pl.space,home:s.yaw})}
  if(!Object.values(story.npcs).some(n=>n.place=='cart'&&!(n.slot>0))){const s=city.places.cart.npc[0];add(s.x,s.z,s.yaw,'Food cart owner',{home:s.yaw})}
  // a few people take the air on the roofs
  const named=new Set(['roofA','roofB','roofC'].map(k=>city.places[k].level+':'+city.places[k].at));for(let i=0;i<9;i++){const c=R.p(city.roofCells),x=(c[0]+.5)*C+R.r(-.8,.8),z=(c[1]+.5)*C+R.r(-.8,.8);if(!named.size||Object.values(city.places).some(p=>p.roof&&hypot(p.at[0]-x,p.at[2]-z)<4))continue;add(x,z,R()*6,R.p(['Kite flyer','Gardener','Laundry worker','Student','Night watchman']),{y:c[2]*H})}
  for(const p of props){city.group.remove(p.m.g)}props=[];
  for(const[id,q]of Object.entries(story.objects)){const pl=city.places[q.place],at=pl?.obj[q.slot||0];if(!at){console.warn('no spot for object',id);continue}const m=city.prop(q.look,at,pl.space);props.push({id,q,m,x:m.pos.x,y:m.pos.y,z:m.pos.z,h:['bed','crate','parcel','cat','toolbox'].includes(q.look)?.7:q.look=='watertank'?1.6:m.pos.y%H>.6?.5:1.1})}
  for(const r of city.rooms)if(r.keep&&!r.place&&R.c(.55)){const q=r.F.at(r.keep[0],0,r.keep[1]);add(q[0],q[2],atan2(r.nx,r.nz),R.p(JOB[r.kind]),{room:r.id})}}
// neighbours appear on a floor when it is built and leave when it is dropped
function neighbours(){for(const[id,n]of homeNpc)if(!city.built.has(city.rooms[id].house*16+city.rooms[id].level)){scene.remove(n.p.root,n.sh);n.p.dispose();npcs.splice(npcs.indexOf(n),1);homeNpc.delete(id)}
  for(const key of city.built.keys()){const h=city.houses[key>>4],f=key&15;if(!h.rooms||!f)continue;for(const k in h.rooms){const r=city.rooms[h.rooms[k]];if(r.level!=f||r.place||homeNpc.has(r.id)||r.empty)continue;const R=rng(r.seed);if(!R.c(.5)){r.empty=true;continue}const q=r.F.at(...(r.kind=='flat'?[1.2,0,-(r.D-1.5)]:[1.7,0,-r.D+.72]));populate.add(q[0],q[2],atan2(r.nx,r.nz),R.p(r.kind=='flat'?JOB.street:JOB.workshop),{y:q[1],room:r.id,look:randomLook(R)});homeNpc.set(r.id,npcs[npcs.length-1])}}}
function build(seed){props=[];if(city){scene.remove(city.group);city.group.traverse(o=>o.geometry?.dispose())}city=generate(seed,mats);scene.add(city.group);populate();
  hero.p.S.x=city.spawn[0];hero.p.S.z=city.spawn[1];hero.p.S.yaw=0;hero.p.S.y=hero.p.S.gy=0;room=-1;hero.p.lit=false;Cm.cur=2.5;window.dispatchEvent(new Event('citybuilt'));
  mapBase=document.createElement('canvas');placeId=null;mapBase.width=mapBase.height=N*20;const x=mapBase.getContext('2d');for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;x.fillStyle=city.solid[k]?(city.room[k]>=0?'#8a5a3c':'#3a2c38'):city.cover[k]?'#5f8f8a':'#e8d9bd';x.fillRect(i*20,j*20,20,20)}
  for(const r of city.rooms){x.fillStyle='#ffb347';x.beginPath();x.arc(r.door[0]/C*20,r.door[1]/C*20,3.5,0,7);x.fill()}}
/* ---------- character creator ---------- */
const SK={talk:'Talk',wits:'Wits',nimble:'Nimble',craft:'Craft'};let started=false;
const FACE=['Face 1','Face 2','Face 3','Face 4','Face 5','Face 6','Face 7','Face 8'];
const BYSEX=(k,d)=>()=>OPT[k]?.[look.sex]||d;
const UI={body:[['Sex','sex','pick',['Male','Female']],['Build','build','pick',BYSEX('builds',['Lean','Average','Broad','Stocky'])],['Height','height','range',.88,1.12,.005],['Skin','skin','sw',OPT.skin]],
  head:[['Face','face','step',FACE,BYSEX('faces')],['Hair','hair','step',OPT.hair,BYSEX('hairs')],['Hair color','hairC','sw',OPT.hairC],['Beard','beard','step',OPT.beard,null,()=>look.sex==0],['Hat','hat','step',OPT.hat],['Hat color','hatC','sw',OPT.cloth]],
  wear:[['Shirt','shirt','sw',OPT.cloth],['Sleeves','sleeves','step',OPT.sleeves],['Outerwear','outer','step',OPT.outer],['Color','outerC','sw',OPT.cloth],['Legs','legs','step',OPT.legs,BYSEX('legsFor')],['Color','pants','sw',OPT.cloth],['Feet','feet','step',OPT.feet],['Shoe color','shoes','sw',OPT.cloth]]};
for(const e of UI_EXTRA||[]){const l=UI[e.tab]||UI.wear;l.splice(e.at??0,0,e.row)}
const changed=()=>{hero.p.set(look);store.set('look',look)};
// when the sex changes, swap whatever no longer belongs for something that does, and rename unless the player typed a name
function suit(){const f=OPT.faces?.[look.sex]||(look.sex?[4,5,6,7]:[0,1,2,3]),h=OPT.hairs?.[look.sex],l=OPT.legsFor?.[look.sex];if(!f.includes(look.face))look.face=f[look.face%f.length];if(h&&!h.includes(look.hair))look.hair=h[0];if(l&&!l.includes(look.legs))look.legs=1;if(look.sex)look.beard=0;if(!look.own)look.name=randomName(Math.random,look.sex)}
function rows(){document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==tab));label();$('name').value=look.name;const box=$('rows');box.replaceChildren();
  if(tab=='past'){for(const b of story.backgrounds){const e=document.createElement('button'),n=document.createElement('b'),d=document.createElement('span'),k=document.createElement('small');e.className='bg';e.setAttribute('aria-pressed',b.id==backgr);n.textContent=b.name;d.textContent=b.desc;k.textContent=Object.entries(b.skills).map(([s,v])=>SK[s]+' '+v).join('   ');e.append(n,d,k);e.disabled=started&&b.id!=backgr;e.onclick=()=>{backgr=b.id;store.set('bg',backgr);rows()};box.append(e)}return}
  for(const[lab,key,type,a_,b,s]of UI[tab]){const a=typeof a_=='function'?a_():a_;if(type=='step'&&s&&!s())continue;const r=document.createElement('div');r.className='r';const t=document.createElement('label');t.textContent=lab;r.append(t);
    if(type=='range'){const i=document.createElement('input');i.type='range';i.id='f-'+key;t.htmlFor=i.id;i.min=a;i.max=b;i.step=s;i.value=look[key];i.oninput=()=>{look[key]=+i.value;changed()};r.append(i)}
    else if(type=='pick'){const d=document.createElement('div');d.className='pick';a.forEach((c,k)=>{const e=document.createElement('button');e.textContent=c;e.setAttribute('aria-pressed',Math.round(look[key])==k);e.onclick=()=>{if(look[key]==k)return;look[key]=k;if(key=='sex')suit();changed();rows()};d.append(e)});r.append(d)}
    else if(type=='step'){const d=document.createElement('div'),v=document.createElement('span');d.className='st';const set=typeof b=='function'&&b()||a.map((_,k)=>k),nm=()=>key=='face'?`Face ${set.indexOf(look.face)+1}`:a[look[key]],go=k=>{look[key]=set[(set.indexOf(look[key])+k+set.length)%set.length];v.textContent=nm();changed()};const mk=(x,k,n)=>{const e=document.createElement('button');e.textContent=x;e.setAttribute('aria-label',n+' '+lab.toLowerCase());e.onclick=()=>go(k);return e};v.textContent=nm();d.append(mk('‹',-1,'Previous'),v,mk('›',1,'Next'));r.append(d)}
    else{const d=document.createElement('div');d.className='sw';a.forEach((c,k)=>{const e=document.createElement('button');e.style.background=c;e.setAttribute('aria-label',lab+' '+(k+1));e.setAttribute('aria-pressed',look[key]==k);e.onclick=()=>{look[key]=k;[...d.children].forEach((q,j)=>q.setAttribute('aria-pressed',j==k));changed()};d.append(e)});r.append(d)}
    box.append(r)}}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;rows()});
$('name').oninput=()=>{look.name=$('name').value;look.own=true;store.set('look',look)};$('rnd').onclick=()=>{look=randomLook();changed();rows()};
const TABS=['body','head','wear','past'];
const enter=()=>{if(!started&&tab!='past'){tab=TABS[TABS.indexOf(tab)+1];rows();return}if(!started){started=true;rpg.newGame(backgr);showIntro()}play=true;label();document.body.classList.add('play');Cm.yaw=hero.p.S.yaw+PI;Cm.pitch=.1;Cm.dist=2.7;$('c').focus();size()};
const label=()=>{$('go').textContent=started?'Back to the city':tab=='past'?'Begin':'Next';$('again').hidden=!started;document.querySelector('#maker h1').textContent=started?look.name:'Who are you?'};
function showIntro(){const d=$('intro'),t=$('introtext');t.replaceChildren();const h=document.createElement('h1');h.textContent=story.title;t.append(h);for(const p of story.intro){const e=document.createElement('p');e.textContent=p;t.append(e)}d.style.display='grid';$('introgo').focus()}
$('introgo').onclick=()=>{$('intro').style.display='none';$('c').focus()};
$('again').onclick=()=>{const b=$('again');if(b.dataset.sure){rpg.reset();store.set('pos',null);started=false;delete b.dataset.sure;b.textContent='New life';const s=city.spawn;Object.assign(hero.p.S,{x:s[0],z:s[1],y:0,gy:0});tab='body';label();rows()}else{b.dataset.sure=1;b.textContent='Erase this life?';setTimeout(()=>{delete b.dataset.sure;b.textContent='New life'},4000)}};
$('go').onclick=enter;$('edit').onclick=()=>{play=false;document.body.classList.remove('play');Cm.yaw=hero.p.S.yaw+.35;Cm.pitch=.04;label();rows();size()};
$('newc').onclick=()=>{const s=1+floor(Math.random()*99999);store.set('seed',s);store.set('pos',null);$('msg').hidden=false;$('msg').style.display='';setTimeout(()=>{build(s);Cm.yaw=PI;$('msg').style.display='none';$('c').focus()},40)};
$('run').onclick=()=>{runLock=!runLock;$('run').setAttribute('aria-pressed',runLock)};
/* ---------- input ---------- */
const code={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',ShiftRight:'ShiftLeft'},typing=e=>/INPUT/.test(e.target.tagName);
const busy=()=>!play||rpg.isOpen()||$('intro').style.display=='grid';
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||typing(e)||busy())return;if(!e.repeat&&(e.code=='KeyE'||e.code=='KeyF'||e.code=='Enter'&&document.activeElement==$('c'))&&focus){e.preventDefault();e.stopImmediatePropagation();use();return}if(!e.repeat&&e.code=='KeyJ'){e.preventDefault();rpg.openJournal();return}if(!e.repeat&&(e.code=='KeyB'||e.code=='KeyI')){e.preventDefault();rpg.openBag();return}K[code[e.code]||e.code]=1;if(/^Arrow/.test(e.code))e.preventDefault();if(/^Digit[123]$/.test(e.code))setMode(['n64','ps2','ps3'][e.code[5]-1])});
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
const o=new T.Vector3(),dir=new T.Vector3(),ct=new T.Vector3(),cp=new T.Vector3();let near8=0,strm=0,tk=0;
function use(){const f=focus;if(!f)return;if(f.p){const s=hero.p.S,a=atan2(s.x-f.p.S.x,s.z-f.p.S.z);let d=wrap(Cm.yaw-a);const side=d<0?-1:1;Cm.yaw=a+side*.55;Cm.pitch=.1;Cm.drag=3}for(const k in K)K[k]=0;if(f.id&&f.p)rpg.talk(f.id);else if(f.p)rpg.talkResident({name:f.p.look.name,job:f.job,say:f.say});else rpg.examine(f.id);talking=f.p?f:null}
let talking=null;$('who').onclick=()=>{if(!busy())use()};$('bj').onclick=()=>rpg.openJournal();$('bb').onclick=()=>rpg.openBag();
function turn(p,t,dt,k=9){const d=wrap(t-p.S.yaw),r=clamp(d*k,-5.5,5.5)*dt;p.S.yaw=wrap(p.S.yaw+(abs(r)>abs(d)?d:r));p.S.turn+=(clamp(d*2,-1,1)-p.S.turn)*(1-exp(-dt*7))}
function step(dt){GW.uT.value+=dt;const h=hero.p,s=h.S;
  let ix=(K.KeyD||0)-(K.KeyA||0)+st.x,iz=(K.KeyS||0)-(K.KeyW||0)+st.y,m=min(1,hypot(ix,iz));if(m<.12||busy())m=0;
  const want=m*(K.ShiftLeft||runLock?3.9:1.45);s.spd+=(want-s.spd)*(1-exp(-dt*(want>s.spd?6:9)));if(s.spd<.02&&!m)s.spd=0;
  if(m)turn(h,atan2(ix,iz)+Cm.yaw,dt);else s.turn*=exp(-dt*6);
  const px=s.x,pz=s.z;s.x+=sin(s.yaw)*s.spd*dt;s.z+=cos(s.yaw)*s.spd*dt;for(const n of npcs){if(abs((n.p.S.y||0)-s.gy)>1.2||n.id&&!rpg.npcActive(n.id)){n.sq=0;continue}const dx=s.x-n.p.S.x,dz=s.z-n.p.S.z,d=hypot(dx,dz),r=.45*(1-.95*ss(.35,.9,n.sq||0));n.sq=d<.5&&m?(n.sq||0)+dt:max(0,(n.sq||0)-dt*2);if(d<r&&d>1e-4){s.x=n.p.S.x+dx/d*r;s.z=n.p.S.z+dz/d*r}}{const q={x:s.x,z:s.z,y:s.gy};city.collide(q,.22);const fy=city.floorY(q.x,q.z,s.gy);if(fy===null){s.x=px;s.z=pz}else{s.x=q.x;s.z=q.z;s.gy=fy}}
  const oy=s.y||0;s.y=oy+clamp(s.gy-oy,-3.2*dt-abs(s.gy-oy)*dt*10,3.2*dt+abs(s.gy-oy)*dt*10);const vy=(s.y-oy)/max(dt,1e-4);s.climb=(s.climb||0)+(clamp(vy/.8,-1,1)*(s.spd>.2?1:0)-(s.climb||0))*(1-exp(-dt*8));
  if((strm-=dt)<0){strm=.12;if(city.stream({x:s.x,y:s.gy,z:s.z})!=null||homeNpc.size)neighbours()}
  const mvd=hypot(s.x-px,s.z-pz)/max(dt,1e-4);if(mvd<s.spd*.6)s.spd+=(mvd-s.spd)*(1-exp(-dt*8));
  const rg=city.space(s.x,s.gy+.1,s.z);if(rg>-2)room=rg;h.update(dt);h.light(city,room);h.cast.upd(dt,abs(vy)<.3&&mode!='n64');hero.sh.position.set(s.x,s.y+(abs(vy)>.3?.12:.02),s.z);
  // residents wander from cell to cell
  let best=null,bd=1.9;const lvl=v=>abs((v||0)-s.gy)<1.2;for(const n of npcs){const q=n.p.S,dx=s.x-q.x,dz=s.z-q.z,d=hypot(dx,dz),on=!n.id||rpg.npcActive(n.id),vis=on&&d<(n.room<0?32:9)&&(n.room<0||abs((q.y||0)-s.gy)<3.2);n.p.root.visible=n.sh.visible=vis;let w=0;
    q.talk=(q.talk||0)+((talking==n&&rpg.isOpen()?1:0)-(q.talk||0))*(1-exp(-dt*5));if(n.cell){n.wait-=dt;if(talking==n&&rpg.isOpen())n.wait=max(n.wait,1);if(d<1.5&&play){n.wait=max(n.wait,.6)}else if(n.wait<0){if(!n.to){const op=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[n.cell[0]+a,n.cell[1]+b]).filter(([a,b])=>city.cellFree(a,b)),f=op.filter(c=>!n.prev||c[0]!=n.prev[0]||c[1]!=n.prev[1]);const c=n.R.p(f.length?f:op.length?op:[n.cell]);n.prev=n.cell;n.cell=c;n.to=[(c[0]+.5+n.R.r(-.2,.2))*C,(c[1]+.5+n.R.r(-.2,.2))*C]}
        const ex=n.to[0]-q.x,ez=n.to[1]-q.z;if(hypot(ex,ez)<.25){n.to=null;if(n.R.c(.1))n.wait=n.R.r(1.5,6)}else{w=n.walk;turn(n.p,atan2(ex,ez),dt,5)}}}
    q.spd+=(w-q.spd)*(1-exp(-dt*5));if(q.spd<.02&&!w)q.spd=0;q.x+=sin(q.yaw)*q.spd*dt;q.z+=cos(q.yaw)*q.spd*dt;if(n.cell&&q.spd)city.collide(q,.22);
    const a=wrap(atan2(dx,dz)-q.yaw),lk=d<3&&abs(a)<1.7?clamp(a,-1,1):0;q.look+=(lk-q.look)*(1-exp(-dt*4));if(d<1.7&&lvl(q.y)&&abs(a)>.5&&!q.spd)turn(n.p,atan2(dx,dz),dt,3);else if(d>3&&n.home!=null&&abs(wrap(n.home-q.yaw))>.05)turn(n.p,n.home,dt,2);
    if(vis){n.p.update(dt);n.p.light(city,n.room);n.p.cast.upd(dt,d<9&&mode!='n64');n.sh.position.set(q.x,(q.y||0)+.02,q.z);const fc=cos(wrap(atan2(-dx,-dz)-s.yaw)),sc=d-fc*.5-(n.id?.25:0);if(d<2.1&&lvl(q.y)&&n.room==room&&play&&sc<bd){bd=sc;best=n}}else q.t+=dt}
  for(const p of props){const on=rpg.objActive(p.id);p.m.g.visible=on;if(!on||!play)continue;const dx=p.x-s.x,dz=p.z-s.z,d=hypot(dx,dz);if(d>1.75||s.gy>p.y+.3||s.gy<p.y-1.6)continue;const sc=d-cos(wrap(atan2(dx,dz)-s.yaw))*.6;if(sc<bd){bd=sc;best=p}}
  focus=busy()?null:best;if(!rpg.isOpen())talking=null;if(talking)turn(h,atan2(talking.p.S.x-s.x,talking.p.S.z-s.z),dt,6);
  // camera
  const hh=look.height,face=!play&&tab=='head';
  if(play){if(m&&(Cm.drag-=dt)<0&&!Object.keys(pt).length)Cm.yaw+=wrap(s.yaw+PI-Cm.yaw)*(1-exp(-dt*1.5))*max(0,ss(-.9,.4,cos(s.yaw+PI-Cm.yaw)));ct.set(s.x,s.y+1.42*hh,s.z)}else ct.set(s.x,s.y+(face?1.5:.93)*hh,s.z);
  tk+=((rpg.isOpen()?1:0)-tk)*(1-exp(-dt*7));document.body.classList.toggle('busy',rpg.isOpen());ct.y-=tk*(innerWidth>760?.42:.62);
  const D=play?Cm.dist*(room>=0?.72:1):face?(innerWidth>760?1.15:1.0):innerWidth>760?2.55:3.9;dir.set(sin(Cm.yaw)*cos(Cm.pitch),sin(Cm.pitch),cos(Cm.yaw)*cos(Cm.pitch));o.copy(ct);
  const cl=play?max(.25,city.clear(o,dir,D)):D;Cm.cur=cl<Cm.cur?cl:Cm.cur+(cl-Cm.cur)*(1-exp(-dt*4));if(!play)Cm.cur+=(D-Cm.cur)*(1-exp(-dt*9));
  cam.position.copy(ct).addScaledVector(dir,Cm.cur);if(play&&Cm.cur>1.2){/* a touch over the shoulder */}cam.lookAt(ct);h.root.visible=Cm.cur>.55;sky.position.copy(cam.position);
  const cov=city.cover[floor(cam.position.z/C)*N+floor(cam.position.x/C)];rain.visible=room<0&&!(cov&&s.gy<3)&&mode!='n64';
  if((near8-=dt)<0){near8=.15;const L=s.gy>4?[]:city.lights.filter(l=>l.room<0).map(l=>[l,(l.p[0]-s.x)**2+(l.p[2]-s.z)**2]).sort((a,b)=>a[1]-b[1]);for(let i=0;i<8;i++){const l=L[i]?.[0];if(l){GW.uWp.value[i].fromArray(l.p);GW.uWc.value[i].fromArray(l.c)}else GW.uWc.value[i].set(0,0,0)}
    if(play){hud()}}
  const w=$('who');best=focus;if(best){if(best.p)cp.set(best.p.S.x,(best.p.S.y||0)+1.95*best.p.look.height,best.p.S.z);else cp.set(best.x,best.y+best.h,best.z);cp.project(cam);if(cp.z<1){w.style.display='block';w.style.left=clamp((cp.x*.5+.5)*innerWidth,110,innerWidth-110)+'px';w.style.top=max(120,(-cp.y*.5+.5)*innerHeight)+'px';if(w.n!=best){w.n=best;w.children[0].textContent=best.p?best.p.look.name:best.q.name;w.children[1].textContent=best.p?best.job:best.q.verb||'Look';w.children[2].textContent=touch?'Tap':'E'}}}else{w.style.display='none';w.n=null}}
const FL=f=>f?f+'/F':'G/F';
// draw one storey: the street plan at ground level, the house plan above it, the roofs at the top
function levelMap(f){const k='m'+f;if(mapBase[k])return mapBase[k];const c=mapBase[k]=document.createElement('canvas');c.width=c.height=N*20;const x=c.getContext('2d');x.fillStyle='#1d1620';x.fillRect(0,0,N*20,N*20);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,v=city.iv.get(f*1024+q),t=city.topH(q),roof=(city.solid[q]||city.cover[q])&&t==f&&!city.stairOf.has(q),br=city.bridge.get(q);x.fillStyle=v?{cor:'#e8d9bd',stair:'#3fd6c4',room:'#8a5a3c'}[v.t]:roof?'#a99f8f':br&&(br.h0==f||br.h1==f)?'#d9a05a':t>f?'#3a2c38':'#1d1620';x.fillRect(i*20,j*20,20,20)}
  x.fillStyle='#ffb347';for(const r of city.rooms)if(r.level==f){x.beginPath();x.arc(r.door[0]/C*20,r.door[1]/C*20,3,0,7);x.fill()}return c}
const placeOf=()=>{const s=hero.p.S,r=city.rooms[room];if(r?.place)return r.place;let b=null,bd=3.4;for(const p of Object.values(city.places)){if(p.room||abs(p.level*H-s.gy)>1)continue;if(p.id.startsWith('lobby')){if(room==p.space)return p.id;continue}if(room>=0)continue;const d=hypot(p.c[0]-s.x,p.c[2]-s.z);if(d<bd+(p.id=='square'?2:0)&&!(p.id=='square'&&b)){bd=d;b=p.id}}return b};
// where to point: the thing itself on this floor, otherwise the next stairs or the right front door
function guide(id){const p=city.places[id],s=hero.p.S;if(!p)return null;const hs=p.room?.house>=0?city.houses[p.room.house]:p.id.startsWith('lobby')||p.roof?city.houses.find(h=>h.place==p.id.slice(-1)):null,mine=room>=BID?city.houses[(room-BID)>>4]:room>=0&&city.rooms[room].house>=0?city.houses[city.rooms[room].house]:null,lv=Math.round(s.gy/H);
  const st=h=>{const q=h.SF.at(p.level>lv?.7:2.1,0,-.2);return[q[0],q[2]]},door=h=>{const l=city.places['lobby'+h.place]?.at;return l?[l[0],l[2]]:null};
  let t=[p.at[0],p.at[2]],dir=0;if(hs&&hs==mine){if(p.level!=lv){t=st(hs);dir=p.level-lv}}else if(mine&&lv>0&&!(p.roof&&lv>=5)){const q=mine.SF.at(p.roof?.7:2.1,0,-.2);t=[q[0],q[2]];dir=p.roof?1:-1}else if(hs&&p.level>0&&s.gy<2)t=door(hs)||t;
  else if(!hs&&lv>0)dir=-1;return{t,d:hypot(t[0]-s.x,t[1]-s.z),dir,name:p.name}}
function hud(){const s=hero.p.S,x=$('map').getContext('2d'),k=280/9,lv=Math.round(s.gy/H),src=lv?levelMap(lv):mapBase,ob=rpg.objective(),g=ob?.place?guide(ob.place):null;x.save();x.clearRect(0,0,280,280);x.imageSmoothingEnabled=false;x.translate(140,140);x.scale(k/20,k/20);x.drawImage(src,-s.x/C*20,-s.z/C*20);x.restore();
  if(g){let mx=(g.t[0]-s.x)/C*k,mz=(g.t[1]-s.z)/C*k;const l=max(abs(mx),abs(mz))/126;if(l>1){mx/=l;mz/=l}x.fillStyle='#ff5a3c';x.strokeStyle='#1d0d08';x.lineWidth=3;x.beginPath();x.moveTo(140+mx,140+mz-13);x.lineTo(140+mx+11,140+mz);x.lineTo(140+mx,140+mz+13);x.lineTo(140+mx-11,140+mz);x.closePath();x.fill();x.stroke()}
  x.save();x.translate(140,140);x.rotate(PI-s.yaw);x.fillStyle='#1f7f74';x.strokeStyle='#fff6e6';x.lineWidth=3;x.beginPath();x.moveTo(0,-15);x.lineTo(10,11);x.lineTo(0,5);x.lineTo(-10,11);x.closePath();x.fill();x.stroke();x.restore();
  const r=city.rooms[room],hs=room>=BID?city.houses[(room-BID)>>4]:r?.house>=0?city.houses[r.house]:null,id=placeOf();if(id!==placeId){placeId=id;rpg.setPlace(id)}
  const hn=h=>h.name||'Unnamed house';$('place').textContent=r?(r.place?city.places[r.place].name:hs?`Flat in ${hs.name||'a side house'}, ${FL(r.level)}`:r.sign>=0?SIGNS.h[r.sign].join(' · '):'Private flat'):hs?(lv>=hs.h?`Roof of ${hs.name||'a side house'}`:`${hs.name||'Side house'}, ${lv?FL(lv):'lobby'}`):lv?(id?city.places[id].name:'Rooftops'):id?city.places[id].name:city.cover[floor(s.z/C)*N+floor(s.x/C)]?'Covered passage':'Alley';
  $('cash').textContent='$'+rpg.g.money;const o=$('obj');if(ob){o.style.display='';o.children[0].textContent=ob.title;o.children[1].textContent=ob.text;o.children[2].textContent=g?(id==ob.place?'You are here':`${g.name}, ${g.dir?`take the stairs ${g.dir>0?'up':'down'}, `:''}${Math.round(g.d)} m`):''}else o.style.display='none';
  if((hud.n=(hud.n||0)+1)%12==0)store.set('pos',{seed:city.seed,x:s.x,z:s.z,y:s.gy,yaw:s.yaw})}
let last=0;function loop(t){const dt=min(.05,(t-last)/1000||0);last=t;step(dt);ren.render(scene,cam);requestAnimationFrame(loop)}
try{
  const[data,wall,cityT,trims,ground,ppl,sign,extra,greeb]=await Promise.all([fetch('people.json').then(r=>{if(!r.ok)throw Error('people');return r.json()}),load('wall.webp',1,1),load('city.webp'),load('trims.webp',1),load('ground.webp',1,1),load('people.webp'),signTexture(),load('extra.webp'),load('greebles.webp')]);
  ppl.hero=true;ppl.generateMipmaps=false;TEX.push(sign);mats=[mat(wall),mat(cityT,{cut:1}),mat(trims,{cut:1}),mat(ground,{wet:1}),mat(sign),mat(extra,{cut:1}),mat(greeb,{cut:1})];people=new People(data,ppl,G);
  hero={p:people.make(look),sh:blob()};caster(hero.p);scene.add(hero.p.root,hero.sh);rpg=createRPG({story,root:$('ui'),save:store,playerName:()=>look.name});rpg.onClose?.(()=>setTimeout(()=>{if(play)cv.focus()},0));if(rpg.hasGame()&&rpg.load()!==false)started=true;
  build(store.get('seed')||1987);{const p=store.get('pos');if(started&&p&&p.seed==city.seed&&isFinite(p.x+p.y+p.z)){for(let i=0;i<4;i++)city.stream({x:p.x,y:p.y,z:p.z});if(city.floorY(p.x,p.z,p.y)!==null)Object.assign(hero.p.S,{x:p.x,z:p.z,y:p.y,gy:p.y,yaw:p.yaw})}}tab='body';label();Cm.yaw=.35;Cm.pitch=.04;setMode(store.get('mode')||'ps2');rows();$('msg').style.display='none';
  if(location.hash=='#test')window.W={rpg,story,busy,use,focus:()=>focus,room_:()=>room,props:()=>props,guide,city:()=>city,hero,npcs:()=>npcs,Cm,K,step,enter,build,setMode,size,setLook:l=>{look={...look,...l};changed()},tab:t=>{tab=t;rows()},room:v=>{room=v},render:()=>ren.render(scene,cam),info:()=>ren.info.render};else requestAnimationFrame(loop);
}catch(e){console.error(e);$('msg').style.display='';$('msg').textContent='The city could not start. Check that WebGL is turned on in this browser, then reload.'}
