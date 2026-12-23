import * as T from 'three';
import {generate,signTexture,SIGNS,C,H,N,BID,rng} from './city.js';
import * as folk from './people.js';
const {People,OPT,UI_EXTRA,randomLook,randomName,heirLook}=folk;
import {createRPG,placeName,focusMove} from './rpg.js';
import {planner,Trail,drawMap,targetsOf,floorName} from './nav.js';
import {Control,DEFAULTS} from './control.js';
import {parts as greebles} from './greebles.js';
import * as tales from './story.js';
import {library,recover,createFamily} from './family.js';
const story=library({...(tales.stories||{tap:tales.default}),...(tales.free?{free:tales.free}:{})});
import {createBag} from './bag.js';
import {createInteract} from './interact.js';
import {createHours,U as DAYU,SKYC,LIT,DOME} from './hours.js';
import {createStage} from './stage.js';
const $=i=>document.getElementById(i),{sin,cos,PI,abs,min,max,hypot,atan2,exp,floor,round,sign}=Math,clamp=(x,a,b)=>min(b,max(a,x)),wrap=a=>atan2(sin(a),cos(a)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const store={raw(k){try{return localStorage.getItem('walled.'+k)}catch{return null}},get(k){try{return JSON.parse(localStorage.getItem('walled.'+k))}catch{return null}},set(k,v){try{localStorage.setItem('walled.'+k,JSON.stringify(v))}catch{}}};
const touch=matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('touch',touch);
recover(store);
/* ---------- settings: read these anywhere, change them with setOpt ---------- */
const mine=store.get('set')||{};
export const settings={...DEFAULTS,reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches,text:innerWidth>760?'medium':'small',pointer:'full',spin:false,...mine};
export function setOpt(k,v){settings[k]=mine[k]=v;store.set('set',mine);applySettings()}
function applySettings(){document.documentElement.dataset.text=settings.text;document.body.classList.toggle('still',!!settings.reducedMotion);if(mode)size();if(rpg)refresh()}
/* ---------- renderer and static materials ---------- */
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:false,stencil:true,powerPreference:'high-performance'});ren.outputColorSpace=T.LinearSRGBColorSpace;ren.setPixelRatio(1);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.06,130),FOG=new T.Vector3(.150,.125,.215);ren.setClearColor(new T.Color(FOG.x,FOG.y,FOG.z));
const small=matchMedia('(pointer:coarse)').matches;if(small){cam.far=64;cam.updateProjectionMatrix()}
const vs=()=>Array.from({length:8},()=>new T.Vector3());
const G={uFog:{value:FOG},uFogN:{value:7},uFogF:{value:small?34:46},uSnap:{value:new T.Vector2()},uQ:{value:63},...DAYU},GW={uWet:{value:1},uWp:{value:vs()},uWc:{value:vs()},uT:{value:0}};
const VS=`attribute vec4 col,sk;uniform float uFogN,uFogF;uniform vec2 uSnap;varying vec4 vC,vK;varying vec2 vUv;varying float vF;varying vec3 vW;
void main(){vUv=uv;vC=col;vK=sk;vW=position;vec4 mv=viewMatrix*vec4(position,1.);vF=clamp((length(mv.xyz)-uFogN)/(uFogF-uFogN),0.,1.);vF=1.-(1.-vF)*(1.-vF);gl_Position=projectionMatrix*mv;
if(uSnap.x>0.){vec2 g=uSnap*.5;gl_Position.xy=floor(gl_Position.xy/gl_Position.w*g+.5)/g*gl_Position.w;}}`;
const FS=(wet,cut)=>`uniform sampler2D map;uniform vec3 uFog;uniform float uQ;varying vec4 vC,vK;varying vec2 vUv;varying float vF;varying vec3 vW;
${SKYC}${LIT}
${wet?'uniform float uWet,uT;uniform vec3 uWp[8],uWc[8];':''}
float bay(vec2 p){p=floor(mod(p,4.));float a=mod(p.x+p.y*2.,4.);return (mod(p.x*2.+p.y*3.,4.)*4.+a)/16.-.47;}
void main(){vec4 t=texture2D(map,vUv);${cut?'if(t.a<.45)discard;':''}vec3 c=t.rgb*vC.rgb*2.;c=c*daylight()+t.rgb*skyfill();
${wet?`if(uWet>0.){vec3 V=normalize(vW-cameraPosition);vec3 r=vec3(V.x,-V.y,V.z);vec2 w=vec2(sin(vW.x*9.+uT*1.3)+sin(vW.z*13.-uT*1.9),cos(vW.z*11.+uT*1.6)+sin(vW.x*15.+uT))*.010;r.xz+=w;float rl=length(r.xz)+1e-4;vec3 s=vec3(0.);
for(int i=0;i<8;i++){vec3 d=uWp[i]-vW;float dl=length(d.xz)+1e-4;float h=1.-dot(d.xz/dl,r.xz/rl);float e=atan(d.y,dl)-atan(r.y,rl);s+=uWc[i]*exp(-h*dl*dl*5.-e*e*5.)*max(0.,1.-dl/16.);}
float fr=.25+.75*pow(1.-max(-V.y,0.),3.);c+=(s*2.3+mix(uFog,uAir,vK.y)*.5)*fr*(.22+.78*t.a)*uWet;}`:''}
c=mix(c,skyc(normalize(vW-cameraPosition),smoothstep(.12,.55,vK.y))*.93,vF);if(uQ>0.)c=floor(c*uQ+.5+bay(gl_FragCoord.xy)*.9)/uQ;gl_FragColor=vec4(c,1.);}`;
const TEX=[],mat=(map,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS(o.wet,o.cut),side:T.DoubleSide,uniforms:{...G,...(o.wet?GW:{}),map:{value:map}}});
const load=async(u,x,y)=>{const b=await createImageBitmap(await(await fetch(u)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});const t=new T.Texture(b);t.flipY=false;t.colorSpace=T.NoColorSpace;if(x)t.wrapS=T.RepeatWrapping;if(y)t.wrapT=T.RepeatWrapping;t.needsUpdate=true;TEX.push(t);return t};
/* ---------- sky and rain ---------- */
const sky=new T.Mesh(new T.SphereGeometry(100,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:G,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:DOME}));sky.renderOrder=-1;if(small)sky.scale.setScalar(.6);scene.add(sky);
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
let city,mats,people,hero,rpg,npcs=[],props=[],homeNpc=new Map(),focus=null,placeId=null,backgr=store.get('bg')||story.backgrounds[0].id,mode,play=false,tab='body',look=store.get('look')||randomLook(),room=-1;
if(look.outerC==null||look.legs==null)look=randomLook();look.sex=Math.round(look.sex);look.build=Math.round(look.build);
// Mk: the creator's camera. Cm: whichever is in use, so that callers need not care
const K={},Mk={yaw:0,pitch:.1,cur:2.7},Cm={get yaw(){return play?ctl.yaw:Mk.yaw},set yaw(v){if(play)ctl.yaw=v;else Mk.yaw=v},get pitch(){return play?ctl.pitch:Mk.pitch},set pitch(v){if(play)ctl.pitch=v;else Mk.pitch=v},get dist(){return ctl.zoom},set dist(v){ctl.zoom=v},get cur(){return play?ctl.len:Mk.cur},set cur(v){if(play)ctl.len=v;else Mk.cur=v},get drag(){return 0},set drag(v){if(v>5)ctl.idle=0}};
const JOB={street:['Water carrier','Rubbish collector','Rent collector','Schoolteacher','Electrician','Postal worker','Seamstress','Porter','Fortune teller','Night watchman','Student','Cook','Locksmith','Nurse'],tea:['Tea house keeper'],clinic:['Dentist','Herbalist'],shop:['Shopkeeper'],workshop:['Metalworker','Tailor']};
const SAY=['Mind the drip.','Third floor lost its lights again.','The noodles are good today.','You are new on this stair.','Roof is quieter than down here.','Watch your head on the pipes.','Rent is due, friend.','The kettle is always on.'];
// people share most vertex buffers: let go of those first, or everyone else loses them too
function scrap(p){for(const k in people.attr)p.g.deleteAttribute(k);p.dispose()}
function populate(){for(const n of npcs){scene.remove(n.p.root,n.sh);scrap(n.p)}npcs=[];homeNpc.clear();const R=rng(city.seed+99+(rpg.g.gen-1)*37);
  const add=(x,z,yaw,job,o={})=>{const l=o.look||randomLook(R),p=people.make(l);p.job=job;p.S.y=o.y||0;p.S.x=x;p.S.z=z;p.S.yaw=yaw;const sh=blob();caster(p);scene.add(p.root,sh);npcs.push({p,sh,job,say:R.p(SAY),R:rng(npcs.length*77+city.seed+5),room:-1,...o})};
  const far=city.open.filter(([x,z])=>hypot((x+.5)*C-city.spawn[0],(z+.5)*C-city.spawn[1])>5);
  for(let i=0;i<20;i++){const c=R.p(far);add((c[0]+.5)*C,(c[1]+.5)*C,R()*6,R.p(JOB.street),{cell:c,walk:.75+R()*.5,wait:R()*3})}
  populate.add=add;
  // the people of the story stand in their places
  for(const[id,n]of Object.entries(story.npcs)){const pl=city.places[n.place],s=pl?.npc[n.slot||0];if(!s){console.warn('no spot for',id);continue}add(s.x,s.z,s.yaw,n.job,{id,look:{...randomLook(rng(id.length*991+id.charCodeAt(0)*37+id.charCodeAt(id.length-1))),...n.look,name:n.name},y:s.y,room:pl.space,home:s.yaw,clip:n.clip})}
  if(!Object.values(story.npcs).some(n=>n.place=='cart'&&!(n.slot>0))){const s=city.places.cart.npc[0];add(s.x,s.z,s.yaw,'Food cart owner',{home:s.yaw})}
  // a few people take the air on the roofs
  const named=new Set(['roofA','roofB','roofC'].map(k=>city.places[k].level+':'+city.places[k].at));for(let i=0;i<9;i++){const c=R.p(city.roofCells),x=(c[0]+.5)*C+R.r(-.8,.8),z=(c[1]+.5)*C+R.r(-.8,.8);if(!named.size||Object.values(city.places).some(p=>p.roof&&hypot(p.at[0]-x,p.at[2]-z)<4))continue;add(x,z,R()*6,R.p(['Kite flyer','Gardener','Laundry worker','Student','Night watchman']),{y:c[2]*H})}
  for(const p of props){city.group.remove(p.m.g)}props=[];
  for(const[id,q]of Object.entries(story.objects)){const pl=city.places[q.place],at=pl?.obj[q.slot||0];if(!at){console.warn('no spot for object',id);continue}const m=city.prop(q.look,at,pl.space);props.push({id,q,m,x:m.pos.x,y:m.pos.y,z:m.pos.z,h:['bed','crate','parcel','cat','toolbox'].includes(q.look)?.7:q.look=='watertank'?1.6:m.pos.y%H>.6?.5:1.1})}
  for(const r of city.rooms)if(r.keep&&!r.place&&R.c(.55)){const q=r.F.at(r.keep[0],0,r.keep[1]);add(q[0],q[2],atan2(r.nx,r.nz),R.p(JOB[r.kind]),{room:r.id})}}
// neighbours appear on a floor when it is built and leave when it is dropped
function neighbours(){for(const[id,n]of homeNpc)if(!city.built.has(city.rooms[id].house*16+city.rooms[id].level)){scene.remove(n.p.root,n.sh);scrap(n.p);npcs.splice(npcs.indexOf(n),1);homeNpc.delete(id)}
  for(const key of city.built.keys()){const h=city.houses[key>>4],f=key&15;if(!h.rooms||!f)continue;for(const k in h.rooms){const r=city.rooms[h.rooms[k]];if(r.level!=f||r.place||homeNpc.has(r.id)||r.empty)continue;const R=rng(r.seed);if(!R.c(.5)){r.empty=true;continue}if(!hours.atHome(r,r.kind=='flat'?JOB.street:JOB.workshop))continue;const q=r.F.at(...(r.kind=='flat'?[1.2,0,-(r.D-1.5)]:[1.7,0,-r.D+.72]));populate.add(q[0],q[2],atan2(r.nx,r.nz),R.p(r.kind=='flat'?JOB.street:JOB.workshop),{y:q[1],room:r.id,nb:true,look:randomLook(R)});homeNpc.set(r.id,npcs[npcs.length-1])}}}
function build(seed){props=[];if(city){scene.remove(city.group);city.group.traverse(o=>o.geometry?.dispose())}city=generate(seed,mats,rpg.g.gen);scene.add(city.group);hours.settle(true);populate();hours.settle();
  hero.p.S.x=city.spawn[0];hero.p.S.z=city.spawn[1];hero.p.S.yaw=0;hero.p.S.y=hero.p.S.gy=0;room=-1;hero.p.lit=false;Cm.cur=2.5;window.dispatchEvent(new Event('citybuilt'));
  placeId=null;cut=true;nav=planner(city);nav.setNames(id=>placeName(id)||city.places[id].name);const k=store.get('seen');seen=new Set(k?.seed==seed&&Array.isArray(k.l)?k.l:['home','square','cart','lobbyA']);pin=null;route=null;refresh()}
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
const enter=()=>{if(!started&&tab!='past'){tab=TABS[TABS.indexOf(tab)+1];rows();return}if(!started){started=true;rpg.newGame(backgr);showIntro();fresh_=true}play=true;label();document.body.classList.add('play');refresh();Cm.yaw=hero.p.S.yaw+PI;Cm.pitch=.1;Cm.dist=2.9;if(fresh_){fresh_=false;faceWay()}$('c').focus();size()};
// a new life begins looking down the road it has to take
let fresh_=false;function faceWay(){try{plan();if(route&&route.len>1){const q=nav.posAt(route,min(route.len,3));hero.p.S.yaw=atan2(q.x-hero.p.S.x,q.z-hero.p.S.z);Cm.yaw=hero.p.S.yaw+PI}}catch(e){console.error(e)}}
const label=()=>{$('go').textContent=started?'Back to the city':tab=='past'?'Begin':'Next';document.querySelector('#maker h1').textContent=started?look.name:'Who are you?'};
function showIntro(){const d=$('intro'),t=$('introtext');t.replaceChildren();const h=document.createElement('h1');h.textContent=story.title;t.append(h);for(const p of story.intro){const e=document.createElement('p');e.textContent=p;t.append(e)}d.style.display='grid';document.body.classList.add('reading');$('introgo').focus()}
$('introgo').onclick=()=>{$('intro').style.display='none';document.body.classList.remove('reading');$('c').focus({preventScroll:true})};
const edit=()=>{rpg.close();play=false;document.body.classList.remove('play');Cm.yaw=hero.p.S.yaw+.35;Cm.pitch=.04;label();rows();size()};
function newLife(){store.set('pos',null);started=false;tab='body';look=randomLook();changed();build(city.seed);edit()}
/* ---------- family: another life, another city, another face ---------- */
let family=null,shown=false;
function preview(l){const on=!!l;if(on!=shown){shown=on;play=!on;document.body.classList.toggle('heir',on);document.body.classList.toggle('play',!on);if(on){const S=hero.p.S,free=y=>city.clear(o.set(S.x,S.y+.93,S.z),dir.set(sin(y),.04,cos(y)),4);let b=S.yaw+.35,n=free(b);for(let i=1;i<12&&n<3.6;i++){const y=S.yaw+.35+i*PI/6,c=free(y);if(c>n+.2){n=c;b=y}}Cm.yaw=b;Cm.pitch=.04;S.yaw=b-.35;S.spd=0}else{Cm.yaw=hero.p.S.yaw+PI;cut=true}size()}hero.p.set(l?{...l}:look)}
// one face on one canvas, drawn off screen with the game's own renderer
let ptT=null,ptCam=null;function portrait(who,cv,whole){let l=who;if(typeof who=='string'){const n=npcs.find(n=>n.id==who);if(!n)return false;l=n.p.look}if(!l||l.skin==null)return false;const W=cv.width,Hh=cv.height,p=people.make({...l}),sc=new T.Scene(),hh=p.look.height;
  if(!ptT||ptT.width!=W||ptT.height!=Hh)ptT=new T.WebGLRenderTarget(W,Hh);ptCam??=new T.PerspectiveCamera(24,W/Hh,.05,20);const head=1.56*hh;ptCam.position.set(.34,head+.03,1.42);ptCam.lookAt(0,head-.055,0);if(whole){ptCam.position.set(.7,1.15*hh,W/Hh>.72?4.6:4.9);ptCam.lookAt(0,.86*hh,0)}ptCam.aspect=W/Hh;ptCam.updateProjectionMatrix();p.update(.01);p.u.uAmb.value.set(.44,.38,.40);p.u.uLp.value[0].set(1.1,2.3,1.5);p.u.uLc.value[0].set(1.0,.82,.58);p.u.uLp.value[1].set(-1.6,1.7,.6);p.u.uLc.value[1].set(.18,.36,.40);sc.add(p.root);
  const sn=G.uSnap.value.clone(),q=G.uQ.value,cl=ren.getClearColor(new T.Color()),ca=ren.getClearAlpha();G.uSnap.value.set(0,0);G.uQ.value=0;ren.setClearColor(whole?new T.Color(.105,.078,.115):new T.Color(.29,.20,.21),1);ren.setRenderTarget(ptT);ren.clear();ren.render(sc,ptCam);const px=new Uint8Array(W*Hh*4);ren.readRenderTargetPixels(ptT,0,0,W,Hh,px);ren.setRenderTarget(null);ren.setClearColor(cl,ca);G.uSnap.value.copy(sn);G.uQ.value=q;scrap(p);
  const x=cv.getContext('2d'),im=x.createImageData(W,Hh);for(let y=0;y<Hh;y++)im.data.set(px.subarray((Hh-1-y)*W*4,(Hh-y)*W*4),y*W*4);x.putImageData(im,0,0);return true}
function figure(){const f=document.querySelector('.wc-me .fig');if(!f)return;const W=f.clientWidth*2,Hh=f.clientHeight*2;if(!W)return;const key=JSON.stringify(look)+W;if(figure.k!=key){const c=document.createElement('canvas');c.width=W;c.height=Hh;if(!portrait(look,c,true))return;figure.k=key;figure.c=c}f.style.background='none';f.replaceChildren(figure.c);figure.c.style.cssText='width:100%;height:100%;display:block'}
function handed(p){look={...p.look};backgr=p.bg;started=true;pin=null;hero.p.set(look);for(const k in p.settings||{})if(k in settings)setOpt(k,p.settings[k]);if(p.mode)setMode(p.mode);build(p.seed);const o=p.pos;if(o){for(let i=0;i<4;i++)city.stream({x:o.x,y:o.y,z:o.z});if(city.floorY(o.x,o.z,o.y)!==null)Object.assign(hero.p.S,{x:o.x,z:o.z,y:o.y,gy:o.y,yaw:o.yaw})}
  play=true;shown=false;document.body.classList.remove('heir');document.body.classList.add('play');label();Cm.yaw=hero.p.S.yaw+PI;Cm.pitch=.1;Cm.dist=2.7;size()}
function newCity(){rpg.close();const s=1+floor(Math.random()*99999);store.set('seed',s);store.set('pos',null);$('msg').textContent='Stacking the flats…';$('msg').style.display='';setTimeout(()=>{build(s);Cm.yaw=PI;$('msg').style.display='none';$('c').focus()},40)}
$('go').onclick=enter;
/* ---------- INPUT: keys, mouse, touch and gamepad meet in one object, filled once a frame ---------- */
export const input={x:0,y:0,run:false,lookX:0,lookY:0,act:false,alt:false,cycle:0};
// name, id, default keys, gamepad, touch
const ACTIONS=[['Walk forward','up',['KeyW','ArrowUp'],'Left stick','Drag on the left'],['Walk back','down',['KeyS','ArrowDown'],'',''],['Walk left','left',['KeyA','ArrowLeft'],'',''],['Walk right','right',['KeyD','ArrowRight'],'',''],
  ['Run','run',['ShiftLeft','ShiftRight'],'X','Push the stick to its edge'],['Look around','look',null,'Right stick','Drag on the right'],['Talk or use','act',['KeyE','KeyF'],'A','Orange button, or tap it'],['All you can do','alt',['KeyR'],'B','Hold a finger on it'],['The next thing in reach','swap',['KeyX'],'Down','Tap it'],['Next quest','cycle',['KeyQ'],'LB, RB','Tap the quest'],
  ['Choose where to go','pick',['KeyG'],'','Tap the quest'],['Quests','journal',['KeyJ'],'',''],['Map','map',['KeyM'],'Y','Tap the small map'],['Bag','bag',['KeyB','KeyI'],'','Bag button'],['Menu','menu',['Escape','Tab'],'Start','Menu button'],['Back','back',null,'B','Close button']];
const CANON={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',run:'ShiftLeft'},keys=Object.fromEntries(ACTIONS.filter(a=>a[2]).map(a=>[a[1],a[2].slice()]));
{const k=store.get('keys');if(k&&typeof k=='object')for(const a in keys)if(Array.isArray(k[a])&&k[a].every(x=>typeof x=='string'))keys[a]=k[a]}
const actionOf=e=>{for(const a in keys)if(keys[a].includes(e.code))return a;return null};
const keyName=c=>c?({ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right',ShiftLeft:'Shift',ShiftRight:'Right Shift',Escape:'Esc',Space:'Space',ControlLeft:'Ctrl',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`'}[c]||c.replace(/^(Key|Digit)/,'')):'None';
const pend={act:0,alt:0,cycle:0},st={x:0,y:0,id:null},pt={},cv=$('c'),typing=e=>/INPUT|TEXTAREA/.test(e.target.tagName)&&e.target.type!='range';
let dev=touch?'touch':'keys';const setDev=d=>{dev=d};
export const busy=()=>!play||rpg.isOpen()||bag?.isOpen()||ix?.isOpen()||$('intro').style.display=='grid';
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||typing(e)||busy())return;setDev('keys');const a=actionOf(e),onBtn=e.target.tagName=='BUTTON';
  if(e.code=='Enter'&&!onBtn&&focus&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();use();return}
  if(!a||onBtn&&e.code=='Tab')return;e.preventDefault();if(CANON[a]){K[CANON[a]]=1;return}if(e.repeat)return;e.stopImmediatePropagation();
  if(a=='act')use();else if(a=='alt')ring();else if(a=='swap')input.swap=true;else if(a=='cycle')nextQuest(1);else if(a=='bag')bag.open();else if(a=='pick')$('track').onclick();else if(a=='menu')rpg.openTab();else rpg.openTab(a)});
addEventListener('keyup',e=>{const a=actionOf(e);if(CANON[a])K[CANON[a]]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});
// main.js owns the keys, the pad and the thumb stick; control.js owns the mouse, the looking finger, the wheel and picking
const ctl=new Control({canvas:cv,cam,settings,onAct:h=>onAct(h),onMenu:(h,x,y)=>onMenu(h,x,y)});
cv.addEventListener('pointerdown',e=>{cv.focus({preventScroll:true});setDev(e.pointerType=='touch'?'touch':'keys');if(!play){pt[e.pointerId]=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);return}if(e.pointerType=='touch'&&e.clientX<innerWidth*.42&&st.id==null){cv.setPointerCapture(e.pointerId);st.id=e.pointerId;st.ox=clamp(e.clientX,64,innerWidth-64);st.oy=min(e.clientY,innerHeight-64);$('stick').classList.add('on');$('stick').style.left=st.ox+'px';$('stick').style.top=st.oy+'px'}});
cv.addEventListener('pointermove',e=>{if(e.pointerId==st.id){const x=(e.clientX-st.ox)/52,y=(e.clientY-st.oy)/52,l=max(1,hypot(x,y));st.x=x/l;st.y=y/l;$('stick').firstChild.style.transform=`translate(${st.x*42}px,${st.y*42}px)`;$('stick').classList.toggle('run',hypot(st.x,st.y)>.94)}
  else if(!play&&pt[e.pointerId]){const q=pt[e.pointerId];Mk.yaw-=(e.clientX-q[0])*.0065;Mk.pitch=clamp(Mk.pitch+(e.clientY-q[1])*.004,-.3,.6);q[0]=e.clientX;q[1]=e.clientY}});
const up=e=>{if(e.pointerId==st.id){st.id=null;st.x=st.y=0;const s=$('stick');s.classList.remove('on','run');s.style.left=s.style.top='';s.firstChild.style.transform=''}delete pt[e.pointerId]};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
// Esc lets go of a captured mouse before the page hears of it, so letting go is what opens the menu
let held=false,again=false;document.addEventListener('pointerlockchange',()=>{const l=ctl.locked;if(held&&!l&&!again&&play&&!busy()&&document.hasFocus())rpg.openTab();held=l});
// whoever opens a window gets the mouse; when the last one shuts, the city takes it back
const asking=()=>!!document.querySelector('.ix-say.ask:not([hidden])');function letGo(){if(held||ctl.locked){again=true;ctl.release()}}
function holdMouse(){if(ctl.locked&&asking())letGo();else if(again&&!held&&!busy()&&!asking()){again=false;ctl.capture()}}
// gamepad: in the city it walks, in a window it moves the focus
const PB=[];let padHold=0,padDir='';
function pad(dt){const p=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected&&p.buttons.length>9);if(!p)return null;const was=PB.slice(),b=p.buttons.map(b=>b.pressed||b.value>.5);b.forEach((v,i)=>PB[i]=v);const hit=i=>b[i]&&!was[i],dz=v=>abs(v||0)<.18?0:v,[lx,ly,rx,ry]=[0,1,2,3].map(i=>dz(p.axes[i]));if(b.some(Boolean)||lx||ly||rx||ry)setDev('pad');
  if(stage?.on){if([0,1,2,3,9].some(hit))stage.skip();return null}
  const way=b[12]||ly<-.5?'up':b[13]||ly>.5?'down':b[14]||lx<-.5?'left':b[15]||lx>.5?'right':'';
  if(bag.isOpen()){if(way!=padDir){padDir=way;padHold=.32;if(way)bag.nav(way)}else if(way&&(padHold-=dt)<0){padHold=.1;bag.nav(way)}if(hit(0))bag.nav('a');else if(hit(1)||hit(9))bag.nav('b');else if(hit(2))bag.nav('x');else if(hit(3))bag.nav('y');else if((hit(4)||hit(5))&&!document.querySelector('.wc-win.trade')){bag.close();rpg.openTab(hit(4)?'map':'you')}return null}
  if(ix.isOpen()){const key=k=>(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));if(way!=padDir){padDir=way;if(way)key('Arrow'+way[0].toUpperCase()+way.slice(1))}if(hit(0)||hit(7))key('Enter');else if(hit(1))key('Escape');return null}
  if(busy()){const w=rpg.el(),root=w||($('intro').style.display=='grid'?$('intro'):$('maker')),d=way;
    if(d!=padDir){padDir=d;padHold=.38;if(d)focusMove(root,d)}else if(d&&(padHold-=dt)<0){padHold=.11;focusMove(root,d)}
    if(w?.pan&&(rx||ry))w.pan(rx*dt*9,ry*dt*9);else if(ry)[...root.querySelectorAll('.rpg-scroll,#rows')].find(e=>e.scrollHeight>e.clientHeight+4)?.scrollBy(0,ry*dt*900);if(w?.zoom&&(b[6]||b[7]))w.zoom(b[7]?1+dt*1.6:1-dt*1.6);
    if(hit(0)){const a=document.activeElement;if(root.contains(a)&&a!=root&&a.click)a.click();else focusMove(root,'down')}else if(w&&(hit(1)||hit(9)))rpg.close();else if(w?.classList.contains('menu')&&(hit(4)||hit(5)))rpg.stepTab(hit(5)?1:-1);else if(root==$('maker')&&(hit(4)||hit(5))){tab=TABS[(TABS.indexOf(tab)+(hit(5)?1:3))%4];rows()}else if(!w&&hit(9))(root==$('intro')?$('introgo'):$('go')).click();return null}
  const ask=document.querySelector('.ix-say.ask .pick');if(ask&&(hit(14)||hit(15)))focusMove(ask,hit(14)?'left':'right');else if(ask&&hit(0)){(ask.contains(document.activeElement)?document.activeElement:ask.querySelector('button:not(:disabled)')).click();return null}else if(hit(14)||hit(15))bag.select((bag.selected()+(hit(15)?1:-1)+9)%9);
  if(hit(0))use();else if(hit(3))rpg.openTab('map');else if(hit(9))rpg.openTab();else if(hit(1)||hit(7))ring();else if(hit(13))input.swap=true;if(hit(4)||hit(5))nextQuest(hit(5)?1:-1);return{lx,ly,rx,ry,run:b[2]}}
// lookX and lookY are stick positions, -1 to 1; the mouse and the looking finger go straight to the rig
function gather(dt){const p=pad(dt);input.x=clamp((K.KeyD||0)-(K.KeyA||0)+st.x+(p?.lx||0),-1,1);input.y=clamp((K.KeyS||0)-(K.KeyW||0)+st.y+(p?.ly||0),-1,1);input.run=!!(K.ShiftLeft||p?.run||hypot(st.x,st.y)>.94);input.lookX=p?.rx||0;input.lookY=p?.ry||0;input.act=!!pend.act;input.alt=!!pend.alt;input.cycle=pend.cycle;pend.act=pend.alt=pend.cycle=0;return input}
/* ---------- display modes ---------- */
function setMode(m){mode=m;store.set('mode',m);
  for(const t of TEX){t.magFilter=T.LinearFilter;t.minFilter=t.hero?T.LinearFilter:m=='ps3'?T.LinearMipmapLinearFilter:T.LinearMipmapNearestFilter;t.anisotropy=m=='ps3'?8:1;t.needsUpdate=true}
  G.uQ.value={n64:31,ps2:63,ps3:0}[m];hours?.paint();size()}
function size(){const w=innerWidth,h=innerHeight,a=w/h,rh=mode=='n64'?240:mode=='ps2'?448:min(1080,h*min(2,devicePixelRatio));ren.setSize(max(2,Math.round(rh*a)),Math.round(rh),false);cam.aspect=a;cam.fov=play?settings.fov:a<.8?70:58;const W=Math.round(rh*a),HH=Math.round(rh);
  if(play)cam.clearViewOffset();else if(w>760)cam.setViewOffset(W,HH,W*min(400,w*.46)/w/2,0,W,HH);else cam.setViewOffset(W,HH,0,HH*.29,W,HH);cam.updateProjectionMatrix();G.uSnap.value.set(mode=='n64'?W:0,mode=='n64'?HH:0)}
addEventListener('resize',size);
/* ---------- loop ---------- */
const o=new T.Vector3(),dir=new T.Vector3(),ct=new T.Vector3(),cp=new T.Vector3();let near8=0,strm=0,pick8=0;
export function use(f=focus){if(!f||busy())return;pend.act=1;auto=null;for(const k in K)K[k]=0;if(f.id&&f.p)rpg.talk(f.id);else if(f.p)rpg.talkResident({name:f.p.look.name,job:f.job,say:f.say});else rpg.examine(f.id);talking=f.p?f:null;if(f.p)hintDone('talk')}
let talking=null,bag,ix,stage=null,cut=true,other=null,around=0;$('prompt').onclick=()=>use();
function turn(p,t,dt,k=9){const d=wrap(t-p.S.yaw),r=clamp(d*k,-5.5,5.5)*dt;p.S.yaw=wrap(p.S.yaw+(abs(r)>abs(d)?d:r));p.S.turn+=(clamp(d*2,-1,1)-p.S.turn)*(1-exp(-dt*7))}
// phones draw the small dressing only in the blocks around you
let hours=null;let trim=null;function thin(s){if(trim?.city!=city){trim={city,l:city.group.children.filter(m=>m.isMesh&&m.material==mats[6]).map(m=>{m.geometry.computeBoundingBox();return[m,m.geometry.boundingBox]})}}for(const[m,b]of trim.l)m.visible=hypot(max(b.min.x-s.x,0,s.x-b.max.x),max(b.min.z-s.z,0,s.z-b.max.z))<13}
function step(dt){GW.uT.value+=dt;const h=hero.p,s=h.S;gather(dt);
  autoStep(dt);holdMouse();
  /* MOVE */
  ctl.enabled=play&&!busy();const mv=play?ctl.move(dt,s,input,city,busy()):(s.spd=0,s.turn*=exp(-dt*6),{vy:0,moving:false,running:false}),vy=mv.vy;
  // people are solid, but give way if you keep walking into them
  if(play)for(const n of npcs){const q=n.p.S,dx=s.x-q.x,dz=s.z-q.z,d=hypot(dx,dz);if(d>.6||abs((q.y||0)-s.gy)>1.2||n.id&&!rpg.npcActive(n.id)){n.sq=max(0,(n.sq||0)-dt*2);continue}const r=.45*(1-.95*ss(.35,.9,n.sq||0));n.sq=d<.5&&mv.moving?(n.sq||0)+dt:max(0,(n.sq||0)-dt*2);if(d<r&&d>1e-4){const e={x:q.x+dx/d*r,z:q.z+dz/d*r,y:s.gy};city.collide(e,.22);const f=city.floorY(e.x,e.z,s.gy);if(f!==null&&city.space(e.x,f+.5,e.z)!=-2){s.x=e.x;s.z=e.z;s.gy=f}}}
  /* END MOVE */
  if((strm-=dt)<0){strm=.12;if(city.stream({x:s.x,y:s.gy,z:s.z})!=null||homeNpc.size)neighbours()}
  const rg=city.space(s.x,s.gy+.1,s.z);if(rg>-2)room=rg;h.update(dt);h.light(city,room);h.cast.upd(dt,abs(vy)<.3&&mode!='n64');hero.sh.position.set(s.x,s.y+(abs(vy)>.3?.12:.02),s.z);
  // residents wander from cell to cell
  let best=null;const cand=[];const lvl=v=>abs((v||0)-s.gy)<1.2;for(const n of npcs){const q=n.p.S,dx=s.x-q.x,dz=s.z-q.z,d=hypot(dx,dz),on=!n.id||rpg.npcActive(n.id),vis=on&&d<(n.room<0?small?20:32:9)&&(n.room<0||abs((q.y||0)-s.gy)<3.2);n.p.root.visible=n.sh.visible=vis;let w=0;
    q.talk=(q.talk||0)+((talking==n&&rpg.isOpen()&&!stage?.on?1:0)-(q.talk||0))*(1-exp(-dt*5));if(n.cell){n.wait-=dt;if(talking==n&&rpg.isOpen())n.wait=max(n.wait,1);if(d<1.5&&play){n.wait=max(n.wait,.6)}else if(n.wait<0){if(!n.to){const op=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[n.cell[0]+a,n.cell[1]+b]).filter(([a,b])=>city.cellFree(a,b)),f=op.filter(c=>!n.prev||c[0]!=n.prev[0]||c[1]!=n.prev[1]);const c=n.R.p(f.length?f:op.length?op:[n.cell]);n.prev=n.cell;n.cell=c;n.to=[(c[0]+.5+n.R.r(-.2,.2))*C,(c[1]+.5+n.R.r(-.2,.2))*C]}
        const ex=n.to[0]-q.x,ez=n.to[1]-q.z;if(hypot(ex,ez)<.25){n.to=null;if(n.R.c(.1))n.wait=n.R.r(1.5,6)}else{w=n.walk;turn(n.p,atan2(ex,ez),dt,5)}}}
    q.spd+=(w-q.spd)*(1-exp(-dt*5));if(q.spd<.02&&!w)q.spd=0;q.x+=sin(q.yaw)*q.spd*dt;q.z+=cos(q.yaw)*q.spd*dt;if(n.cell&&q.spd)city.collide(q,.22);
    const a=wrap(atan2(dx,dz)-q.yaw),lk=d<3&&abs(a)<1.7?clamp(a,-1,1):0;q.look+=(lk-q.look)*(1-exp(-dt*4));if(n.clip&&!stage?.on){const go=vis&&!(talking==n&&rpg.isOpen());if(go!=!!n.dance){n.dance=go;n.p.play?.(go?n.clip:null,true)}}if(d<1.7&&lvl(q.y)&&abs(a)>.5&&!q.spd&&!n.dance&&!stage?.on)turn(n.p,atan2(dx,dz),dt,3);else if(d>3&&n.home!=null&&!stage?.on&&abs(wrap(n.home-q.yaw))>.05)turn(n.p,n.home,dt,2);
    if(vis){n.p.update(dt);n.p.light(city,n.room);n.p.cast.upd(dt,d<(small?4.5:9)&&mode!='n64');n.sh.position.set(q.x,(q.y||0)+.02,q.z);const fc=cos(wrap(atan2(-dx,-dz)-s.yaw)),sc=d-fc*.5-(n.id?.3:.1);if(d<2.1&&lvl(q.y)&&n.room==room&&play&&sc<1.9)cand.push([sc,n])}else q.t+=dt}
  for(const p of props){const on=rpg.objActive(p.id);p.m.g.visible=on&&!(play&&room>=0&&hypot(cam.position.x-p.x,cam.position.z-p.z)<.72&&abs(cam.position.y-p.y-p.h*.5)<1);if(!on||!play)continue;const dx=p.x-s.x,dz=p.z-s.z,d=hypot(dx,dz);if(d>1.75||s.gy>p.y+.3||s.gy<p.y-1.6)continue;const sc=d-cos(wrap(atan2(dx,dz)-s.yaw))*.6;if(sc<1.9&&!aimHead())cand.push([sc,p])}
  // the nearest thing you face; the swap key steps through the others within reach
  cand.sort((a,b)=>a[0]-b[0]);{const now=cand.map(c=>c[1]);if(other&&!now.includes(other))other=null;if(input.swap){input.swap=false;if(now.length>1){const i=now.indexOf(other||now[0]);other=now[(i+1)%now.length]}}best=other||now[0]||null;around=now.length}
  {const h=ctl.hit;if(h?.target&&h.reach<2.3&&(ctl.locked||ctl.firstPerson)&&(h.n||h.p)&&!other)best=h.n||h.p}focus=busy()?null:best;if(!rpg.isOpen()&&!bag.isOpen())talking=null;if(talking)turn(h,atan2(talking.p.S.x-s.x,talking.p.S.z-s.z),dt,6);
  /* CAMERA */
  if(play){const tp=talking&&(rpg.isOpen()||bag.isOpen())?talking.p:null,rr=ctl.rig(dt,s,{height:look.height,indoor:room>=0,moving:mv.moving,running:mv.running,partner:tp?{x:tp.S.x,y:tp.S.y||0,z:tp.S.z,h:tp.look.height}:null,first:cut},city);cut=false;h.root.visible=!rr.hideHero;if((pick8-=dt)<0){pick8=.07;ctl.world={hero:s,city,targets};ctl.aim();dot()}}
  else{const hh=look.height,face=tab=='head'&&!shown,wide=innerWidth>760,D=face?(wide?1.15:1):wide?2.55:3.9;Mk.cur+=(D-Mk.cur)*(1-exp(-dt*9));ct.set(s.x,s.y+(face?1.5:.93)*hh,s.z);dir.set(sin(Mk.yaw)*cos(Mk.pitch),sin(Mk.pitch),cos(Mk.yaw)*cos(Mk.pitch));if(shown)Mk.cur=min(Mk.cur,max(.9,city.clear(ct,dir,D)));cam.position.copy(ct).addScaledVector(dir,Mk.cur);cam.lookAt(ct);h.root.visible=true;cut=true;$('dot').hidden=true}
  if(stage?.on){stage.step(dt);if(stage.on)h.root.visible=stage.heroSeen}
  // whoever stands against the lens steps out of the picture
  if(play)for(const n of npcs){if(!n.p.root.visible||talking==n)continue;const q=n.p.S;if(hypot(q.x-cam.position.x,q.z-cam.position.z)<.52&&cam.position.y>(q.y||0)-.1&&cam.position.y<(q.y||0)+1.95)n.p.root.visible=false}
  sky.position.copy(cam.position);
  /* END CAMERA */
  document.body.classList.toggle('busy',busy()||!!stage?.on);
  const cov=city.cover[floor(cam.position.z/C)*N+floor(cam.position.x/C)];rain.visible=room<0&&!(cov&&s.gy<3)&&mode!='n64';hours.tick(dt,busy()||!!stage?.on);
  if((near8-=dt)<0){near8=.15;const L=s.gy>4?[]:city.lights.filter(l=>l.room<0).map(l=>[l,(l.p[0]-s.x)**2+(l.p[2]-s.z)**2]).sort((a,b)=>a[1]-b[1]);for(let i=0;i<8;i++){const l=L[i]?.[0];if(l){GW.uWp.value[i].fromArray(l.p);GW.uWc.value[i].fromArray(l.c)}else GW.uWc.value[i].set(0,0,0)}
    if(small)thin(s);if(play)hud()}
  guideTick(dt)}

/* ---------- WORLD: what the pointer and the verbs may do ---------- */
// walk by itself to a spot: {x,y,z,r}. Any steering of your own calls it off.
let auto=null;
function autoTo(t,done){let r=null;try{r=nav.route(here(),[t])}catch(e){console.error(e)}if(!r)return false;auto={r,t,done,s:0,still:0,re:0,run:r.len>9};return true}
function autoStep(dt){if(!auto)return;const s=hero.p.S,a=auto;if(busy()||hypot(input.x,input.y)>.2){auto=null;return}const g=nav.progress(a.r,{x:s.x,y:s.gy,z:s.z},a.s);a.s=g.s;const near=hypot(a.t.x-s.x,a.t.z-s.z)<(a.t.r||.35)&&abs((a.t.y||0)-s.gy)<1.3;
  if(near||a.r.len-a.s<.22){auto=null;if(a.t.look!==false)s.yaw=atan2(a.t.x-s.x,a.t.z-s.z);if(a.done)a.done();return}
  if(g.d>1.8){const re=a.re+1;auto=null;if(re<5&&autoTo(a.t,a.done))auto.re=re;return}
  nav.posAt(a.r,min(a.r.len,a.s+(a.still>.6?.3:.6)),pt3);const w=atan2(pt3.x-s.x,pt3.z-s.z)-ctl.yaw;input.x=sin(w);input.y=cos(w);input.run=(a.run&&a.r.len-a.s>2.5)!=!!settings.alwaysRun;a.still=s.spd<.12?a.still+dt:0;if(a.still>2.6)auto=null}
// a door leads through: in from the street or the corridor, out from inside
function throughDoor(h){let p=null;if(h.room!=null){const r=city.rooms[h.room],q=r.F.at(1.45,0,room==h.room?1:-1.15);p={x:q[0],y:r.level*H,z:q[2]}}else if(h.house!=null){const q=city.houses[h.house].SF.at(1.4,0,room>=BID&&(room-BID)>>4==h.house?C+1:C-1.2);p={x:q[0],y:0,z:q[2]}}return p&&autoTo({...p,free:true,look:false})}
// stairs: up a floor, or down when you point below your feet
function climb(h){const s=hero.p.S,lv=lvl(s.gy),e=h.at||[s.x,s.gy,s.z],b=city.stairOf.get(floor(e[2]/C)*N+floor(e[0]/C));if(!b)return false;const up=e[1]>s.gy-.3||lv==0,f=clamp(up?lv+1:lv-1,0,b.h),q=b.SF.at(up?2.1:.7,0,f==b.h?.8:1.1);return autoTo({x:q[0],y:f*H,z:q[2],free:true,look:false})}
function walkTo(h,done){if(h.kind=='sky')return false;if(!done&&h.kind=='door')return throughDoor(h);if(!done&&h.kind=='stairs')return climb(h);
  const s=hero.p.S,thing=h.kind=='object'?props.find(p=>p.id==h.id):null,q=h.n?h.n.p.S:thing||(h.at?{x:h.at[0],y:h.at[1],z:h.at[2]}:null);if(!q)return false;let y;if(h.n)y=q.y||0;else if(thing)y=city.places[thing.q.place].level*H;else{const f=city.floorY(q.x,q.z,q.y);y=f!=null?f:max(0,floor((q.y+.15)/H))*H}
  const t={x:q.x,y,z:q.z,r:h.n||thing?1.45:done?2:.35,free:!h.n&&!thing&&/^(floor|roof)$/.test(h.kind)};if(hypot(t.x-s.x,t.z-s.z)<t.r&&abs(y-s.gy)<1.3){done?.();return true}return autoTo(t,done)}
function act(verb,h){if(verb!='use')return null;if(h.kind=='door')return throughDoor(h)?true:null;if(h.kind=='stairs')return climb(h)?true:null;return null}
// something in the story may be marked as portable: objects[id].take = item id, or g => item id
function takeable(h){if(h.kind!='object')return null;let t=story.objects[h.id]?.take;if(typeof t=='function')try{t=t(rpg.g)}catch{t=null}return typeof t=='string'&&!rpg.g.flag('took_'+h.id)?{id:t,done:()=>rpg.g.setFlag('took_'+h.id)}:null}
// does anybody else see you? Near enough, turned this way, and nothing in between
const eyeA=new T.Vector3(),eyeD=new T.Vector3();
// people on screen with nothing in between, for interact.js
function inView(){return targets().filter(t=>t.hit.kind=='npc'&&(!t.hit.n.id||rpg.npcActive(t.hit.n.id))).filter(t=>{eyeD.set(t.x,t.y+t.h*.8,t.z);const d=eyeD.distanceTo(cam.position);eyeA.copy(eyeD).project(cam);if(eyeA.z>1||abs(eyeA.x)>1||abs(eyeA.y)>1.2)return false;eyeD.sub(cam.position).normalize();return city.clear(eyeA.copy(cam.position),eyeD,d)>=d-.4}).map(t=>({...t.hit,reach:hypot(t.x-hero.p.S.x,t.z-hero.p.S.z),at:[t.x,t.y+t.h*.8,t.z]}))}
function witness(h){const s=hero.p.S;for(const n of npcs){if(n==h.n||n.id&&!rpg.npcActive(n.id)||!n.p.root.visible)continue;const q=n.p.S,d=hypot(s.x-q.x,s.z-q.z);if(d>7||abs((q.y||0)-s.gy)>1.5||abs(wrap(atan2(s.x-q.x,s.z-q.z)-q.yaw))>1.15)continue;eyeA.set(q.x,(q.y||0)+1.5,q.z);eyeD.set(s.x-q.x,s.gy-(q.y||0),s.z-q.z).normalize();if(city.clear(eyeA,eyeD,d)>=d-.25)return n}return null}
// with the bucket in hand and a head in reach, things step aside; with nobody there the bed and the kettle answer as always
function aimHead(){if(bag.held()!='bucket')return false;const s=hero.p.S;return npcs.some(n=>n.p.root.visible&&!n.p.hat3&&abs((n.p.S.y||0)-s.gy)<1.3&&hypot(n.p.S.x-s.x,n.p.S.z-s.z)<2.3&&cos(wrap(atan2(n.p.S.x-s.x,n.p.S.z-s.z)-s.yaw))>.2)}
// the bucket sits on the head bone, so it nods when they do
let tin=null,tinM=null;function wear(n,what){const p=n?.p;if(!p)return;if(p.hat3){p.hat3.removeFromParent();p.hat3=null}if(what!='bucket')return;
  if(!tin){tin=greebles.looseBucket(0).parts.map(q=>{const b=new T.BufferGeometry(),k=q.p.length/3,c=new Float32Array(k*4);for(let i=0;i<k;i++){const y=.34+.22*max(0,-q.n[i*3+1])+.12*abs(q.n[i*3]);for(let j=0;j<3;j++)c[i*4+j]=(q.t?.[j]??1)*y}b.setAttribute('position',new T.Float32BufferAttribute(q.p,3));b.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));b.setAttribute('col',new T.BufferAttribute(c,4));b.setIndex([...q.ix]);return[b,q.mt]});
    tinM=new Map(tin.map(([,mt])=>[mt,new T.ShaderMaterial({vertexShader:VS.replace('vW=position;vec4 mv=viewMatrix*vec4(position,1.)','vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vec4 mv=viewMatrix*wp'),fragmentShader:FS(false,true),side:T.DoubleSide,uniforms:{...G,map:{value:mats[mt].uniforms.map.value}}})]))}
  const o=new T.Group();for(const[b,mt]of tin){const m=new T.Mesh(b,tinM.get(mt));m.frustumCulled=false;o.add(m)}o.scale.setScalar(1.06);o.rotation.set(PI+.09,0,.05);o.position.set(0,.285,.015);p.B.head.add(o);p.hat3=o}
// pointer targets for control.js: people and the things of the story
function targets(){const s=hero.p.S,l=[];for(const n of npcs)if(n.p.root.visible&&hypot(n.p.S.x-s.x,n.p.S.z-s.z)<18)l.push({x:n.p.S.x,y:n.p.S.y||0,z:n.p.S.z,h:1.68*n.p.look.height,r:.3,hit:{kind:'npc',n,name:n.p.look.name}});
  if(!aimHead())for(const p of props)if(p.m.g.visible&&hypot(p.x-s.x,p.z-s.z)<18&&abs(p.y-s.gy)<4)l.push({x:p.x,y:p.y,z:p.z,h:p.h,r:/watertank|bed|coop/.test(p.q.look)?.75:.36,hit:{kind:'object',id:p.id,q:p.q,p,name:p.q.name}});return l}
// a click: the obvious thing. While the mouse is captured the ground is not a button, or every stray click would send you off.
function onAct(h){if(!play||busy())return;if(!h)return use();const v=ix.defaultVerb(h);if(v=='talk'&&h.kind=='npc'&&(h.reach??9)<3.2)return use(h.n);if(ctl.locked&&focus&&!h.target)return use();if(ctl.locked&&/^(floor|roof)$/.test(h.kind))return;ix.run(v,h)}
function onMenu(h,x,y){if(!play||busy())return;letGo();ix.open(h||ctl.pick(x,y),x,y)}
// the ring from keys or a pad: about whoever you face, or whatever the dot is on
function ring(){const f=focus,h=ctl.hit?.target?ctl.hit:f?f.p?{kind:'npc',n:f,name:f.p.look.name,reach:1.4,at:[f.p.S.x,(f.p.S.y||0)+1.4,f.p.S.z]}:{kind:'object',id:f.id,q:f.q,p:f,reach:1.2,at:[f.x,f.y,f.z]}:ctl.pick(innerWidth/2,innerHeight/2);if(h)onMenu(h,innerWidth/2,innerHeight/2)}
const placeOf=()=>{const s=hero.p.S,r=city.rooms[room];if(r?.place)return r.place;let b=null,bd=3.4;for(const p of Object.values(city.places)){if(p.room||abs(p.level*H-s.gy)>1)continue;if(p.id.startsWith('lobby')){if(room==p.space)return p.id;continue}if(room>=0)continue;const d=hypot(p.c[0]-s.x,p.c[2]-s.z);if(d<bd+(p.id=='square'?2:0)&&!(p.id=='square'&&b)){bd=d;b=p.id}}return b};
/* ---------- GUIDE: what the followed quest is about, the way there, and how it is shown ---------- */
let nav=null,trail=null,route=null,along=0,off=0,need=true,pin=null,aims=[],sig='',chosen=null,seen=new Set(),quests_=[],marked=[],backT=0,insideDone=false;
const here=()=>({x:hero.p.S.x,y:hero.p.S.gy,z:hero.p.S.z}),lvl=y=>round((y||0)/H),tip=(e,t)=>{if(e.textContent!==t)e.textContent=t};
function aimPlace(id){const p=city.places[id];if(!p)return null;const q=id=='cart'?p.npc[1]:{x:p.c[0],z:p.c[2]};return{key:'#'+id,place:id,label:p.name,x:q.x,y:p.level*H,z:q.z,top:p.level*H+1.6,free:!p.room&&id!='cart',space:p.space}}
function aimOne(a){const main=a[0]=='!';if(main)a=a.slice(1);
  if(a[0]=='@'){const p=props.find(p=>p.id==a.slice(1));if(!p||!rpg.objActive(p.id))return null;const pl=city.places[p.q.place];return{key:a,main,obj:p.id,label:p.q.name,verb:p.q.verb||'Look',place:pl.id,x:p.x,y:pl.level*H,z:p.z,top:p.y+p.h}}
  const n=npcs.find(n=>n.id==a);if(!n||!rpg.npcActive(a))return null;return{key:a,main,npc:a,label:n.p.look.name,place:story.npcs[a].place,x:n.p.S.x,y:n.p.S.y||0,z:n.p.S.z,top:(n.p.S.y||0)+1.95*n.p.look.height}}
// see targetsOf in nav.js; if that finds nobody: whoever is named in the journal line, then the place
function aimsOf(q){let l=targetsOf(story,q,{g:rpg.g,heard:rpg.heard,unheard:rpg.unheard,here:k=>k[0]=='@'?rpg.objActive(k.slice(1)):rpg.npcActive(k)}).map(aimOne).filter(Boolean);if(!l.length&&q.place){const at=Object.keys(story.npcs).filter(id=>story.npcs[id].place==q.place&&rpg.npcActive(id));l=(at.filter(id=>story.npcs[id].name.split(' ').some(w=>w.length>1&&q.text.includes(w))).concat(at)).slice(0,1).map(aimOne).filter(Boolean);if(!l.length)l=[aimPlace(q.place)].filter(Boolean)}return l}
function refresh(){if(!city||!nav||!rpg)return;quests_=rpg.quests();for(const q of quests_)if(!q.done)q.aims=aimsOf(q);const f=quests_.find(q=>q.tracked&&!q.done);aims=pin?[pin]:f?.aims||[];const s=(pin?'pin':f?f.id+f.stage:'')+aims.map(a=>a.key);if(s!=sig){sig=s;chosen=null;need=true}
  marked=quests_.filter(q=>!q.done).flatMap(q=>q.aims.map(a=>({...a,main:!pin&&q.tracked,q:q.id})));if(pin)marked.push({...pin,main:true});hud.t=0}
function setPin(p){pin=p&&{main:true,free:true,top:(p.y||0)+1.4,...p};sig='';refresh();if(p)rpg.toast(`Guiding you to ${pin.label}`)}
function nextQuest(d=1){const a=quests_.filter(q=>!q.done);hintDone('swap');input.cycle=pend.cycle=d;if(!a.length)return rpg.toast('No open quests yet. Ask around the square.');if(pin){pin=null;sig='';refresh();return}if(a.length<2)return rpg.toast('This is your only open quest.');rpg.cycle(d)}
function plan(){need=false;off=0;along=0;route=null;insideDone=false;if(!aims.length)return;let i=chosen?aims.findIndex(a=>a.key==chosen):aims.length>1?aims.findIndex(a=>a.main):0;try{route=nav.route(here(),aims,i<0?null:i)}catch(e){console.error(e)}if(route){chosen=route.target.key;const sp=city.space(route.target.x,route.target.y+.1,route.target.z);route.space=sp}}
const v3=new T.Vector3(),pt3={};
function project(x,y,z){v3.set(x,y,z).project(cam);return{x:(v3.x*.5+.5)*innerWidth,y:(-v3.y*.5+.5)*innerHeight,front:v3.z<1}}
function guideTick(dt){const mode_=settings.pointer,s=hero.p.S;showPrompt();if(ctl.idle<.1)hs0.l=(hs0.l||0)+min(.2,abs(wrap(ctl.yaw-(hs0.y??ctl.yaw))));hs0.y=ctl.yaw;if(!play||!nav){trail.update(nav,null);$('mark').hidden=$('edge').hidden=true;return}
  if(!busy()&&(need||mode_!='off'&&route&&off>.4))plan();
  if(route){const g=nav.progress(route,{x:s.x,y:s.gy,z:s.z},along);along=g.s;off=g.d>1.7?off+dt:0;if(route.space>=0&&room===route.space&&!insideDone&&route.pts[0].k!='i'){plan();insideDone=true}}
  const show=!busy()&&route,t=route?.target,left=route?route.len-along:0;trail.update(nav,show&&/full|trail/.test(mode_)&&left>.8?route:null,along,dt,settings.reducedMotion);
  if(pin&&route&&left<1.1&&!busy()){rpg.toast(`You have reached ${pin.label}`);pin=null;sig='';refresh();return}
  const m=$('mark'),e=$('edge');m.hidden=e.hidden=true;if(!show||mode_!='full')return;
  const d=hypot(t.x-s.x,t.y-s.gy,t.z-s.z),p=project(t.x,t.top+.3,t.z),pad=dev=='touch'?46:56,inside=q=>q.front&&q.x>pad&&q.x<innerWidth-pad&&q.y>pad*1.6&&q.y<innerHeight-pad*1.5;
  if(inside(p)){m.hidden=false;m.classList.toggle('far',d>14);m.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;tip(m.children[1],d>14||focus&&(focus.id==t.npc||focus.id==t.obj)?'':t.label);tip(m.children[2],left>2.2?round(left)+' m':'');if(d<=14)return}
  // off screen: point along the way, or straight at the target when it is close by
  let q;if(left<9&&lvl(t.y)==lvl(s.gy))q=[t.x,t.y+1.2,t.z];else{nav.posAt(route,min(route.len,along+4.5),pt3);q=[pt3.x,pt3.y+.6,pt3.z]}const a=project(...q);if(a.front&&a.x>12&&a.x<innerWidth-12&&a.y>12&&a.y<innerHeight+90)return;
  v3.set(...q).applyMatrix4(cam.matrixWorldInverse);let ax=v3.x,ay=-v3.y;if(v3.z>0)ay=abs(ay)+abs(v3.z)*.4;const l=hypot(ax,ay)||1;ax/=l;ay/=l;const W=innerWidth/2-pad-6,h2=innerHeight/2-pad*(dev=='touch'?3.4:2.2),k=min(W/(abs(ax)||1e-6),h2/(abs(ay)||1e-6));e.hidden=false;e.style.transform=`translate(${(innerWidth/2+ax*k).toFixed(1)}px,${(innerHeight/2+ay*k).toFixed(1)}px)`;e.firstChild.style.transform=`rotate(${atan2(ax,-ay)}rad)`;tip(e.lastChild,round(left)+' m')}
const IC={left:'M20 20V13a4 4 0 0 0-4-4H5M10 4 5 9l5 5',right:'M4 20V13a4 4 0 0 1 4-4h11M14 4l5 5-5 5',on:'M12 21V4M6 10l6-6 6 6',back:'M7 20V9a5 5 0 0 1 10 0v9M13 14l4 4 4-4',up:'M3 20h5v-5h5v-5h5V5M13 5h5v5',down:'M3 5h5v5h5v5h5v5M13 20h5v-5',in:'M11 4h8v16h-8M3 12h11M10 8l4 4-4 4',out:'M13 4H5v16h8M10 12h11M17 8l4 4-4 4',bridge:'M2 15c6-5 14-5 20 0M2 15v4M22 15v4M7 12v-5M12 11V6M17 12V7M2 9c6-3 14-3 20 0',end:'M12 3l7 9-7 9-7-9z'},icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
// the next thing to do on the way: {t,text,d}
function nextStep(){if(!route)return null;const s=hero.p.S,t=route.target,left=route.len-along,ends=t.npc?`Talk to ${t.label}`:t.obj?`${t.verb}: ${t.label}`:t.key=='pin'||t.place!=placeId?`Stop at ${t.label.replace(/^The /,'the ')}`:'You are here';
  if(left>5){nav.posAt(route,along+2.2,pt3);const a=wrap(atan2(pt3.x-s.x,pt3.z-s.z)-Cm.yaw-PI);backT=abs(a)>2.2&&!route.steps.some(e=>/up|down/.test(e.t)&&along>e.s0-1&&along<e.s1)?backT+.15:0;if(backT>.5)return{t:'back',text:'Turn around'}}
  const e=route.steps.find(e=>e.s1>along+.3&&e.t!='end');if(!e)return left>7?{t:'on',text:`Straight on to ${t.label.replace(/^The /,'the ')}`,d:left}:{t:'end',text:ends,d:left>2?left:0};const d=e.s0-along;return{t:e.t,text:e.text,d:d>1?d:0}}
function hud(){const s=hero.p.S,lv=lvl(s.gy),r=city.rooms[room],hs=room>=BID?city.houses[(room-BID)>>4]:r?.house>=0?city.houses[r.house]:null,id=placeOf();if(id!==placeId){placeId=id;rpg.setPlace(id)}
  const nm=r?(r.place?city.places[r.place].name:hs?`Flat in ${hs.name||'a side house'}`:r.sign>=0?SIGNS.h[r.sign][1]:'Private flat'):hs?(lv>=hs.h?`Roof of ${hs.name||'a side house'}`:lv?hs.name||'Side house':`${hs.name||'Side house'} lobby`):id?city.places[id].name:lv?'Rooftops':doorstep(lv)||(city.cover[floor(s.z/C)*N+floor(s.x/C)]?'Covered passage':'Alley');
  tip($('where').children[0],nm.replace(/, \d\/F$/,''));tip($('where').children[1],`${floorName(lv)}, ${hours.text()}`);
  if((hud.n=(hud.n||0)+1)%12==0)store.set('pos',{seed:city.seed,x:s.x,z:s.z,y:s.gy,yaw:s.yaw,t:hours.save()});if(busy())return;discover(lv);
  // the followed quest
  const f=quests_.find(q=>q.tracked&&!q.done),b=$('track'),n=nextStep(),full=settings.pointer=='full',comp=settings.pointer=='compass',more=quests_.filter(q=>!q.done).length>1;b.classList.toggle('pinned',!!pin);
  const told=!f&&!pin&&rpg.ended?.()&&!rpg.state.farewell?.stage;b.told=told;tip(b.querySelector('.q'),pin?`To ${pin.label}`:f?f.title:told?'This story is told':'No quest followed');tip(b.querySelector('.m'),route&&(full||comp)?`${round(max(0,route.len-along))} m`:'');tip(b.querySelector('.line'),pin?'Your own pin. Open this to go back to a quest.':f?f.text:told?'Stay as long as you like. When you are ready, open this to hand the key to your heir.':'Talk to people, or choose somewhere to go.');
  const nx=b.querySelector('.next'),t=route?.target;nx.hidden=!(aims.length&&settings.pointer!='trail'&&settings.pointer!='off');if(!nx.hidden){if(comp&&route){nav.posAt(route,min(route.len,along+3),pt3);const i=nx.firstChild;if(i.k!='on'){i.innerHTML=icon('on');i.k='on'}i.style.transform=`rotate(${PI-atan2(pt3.x-s.x,pt3.z-s.z)+Cm.yaw+PI}rad)`;tip(nx.children[1],`${t.label}, ${floorName(lvl(t.y))}`);tip(nx.children[2],'')}
    else{const k=n?n.t:'end',i=nx.firstChild;i.style.transform='';if(i.k!=k){i.innerHTML=icon(k);i.k=k}tip(nx.children[1],n?n.text:'There is no way there on foot');tip(nx.children[2],n?.d>1.5?`${round(n.d)} m`:'')}}
  hints(dt_());mini(lv)}
const doorstep=lv=>{const s=hero.p.S;return Object.values(city.places).find(p=>p.level==lv&&(p.room||p.id.startsWith('lobby'))&&hypot(p.at[0]-s.x,p.at[2]-s.z)<1.5)?.name};
let lastHud=0;const dt_=()=>{const t=performance.now(),d=min(.5,(t-lastHud)/1000);lastHud=t;return d};
function mini(lv){const c=$('map'),w=c.clientWidth;if(!w)return;const u=min(2,devicePixelRatio||1),W=round(w*u);if(c.width!=W)c.width=c.height=W;const s=hero.p.S,x=c.getContext('2d');drawMap(x,W,W,city,{x:s.x,z:s.z,k:W/8.2,f:lv,rot:settings.spin?Cm.yaw:0},{player:{x:s.x,y:s.gy,z:s.z,yaw:s.yaw},route:settings.pointer=='off'?null:route,at:along,goals:settings.pointer=='off'?[]:marked.filter(m=>m.main).filter((m,i,a)=>a.length<2||m.key==chosen||hypot(m.x-s.x,m.z-s.z)<14),small:true,clamp:12*u,known:seen,ui:u})}
function discover(lv){let n=seen.size;const s=hero.p.S;if(placeId)seen.add(placeId);for(const p of Object.values(city.places))if(p.level==lv&&hypot(p.at[0]-s.x,p.at[2]-s.z)<6.5)seen.add(p.id);if(!lv)for(const r of city.rooms)if(!r.level&&r.sign>=0&&!r.place&&hypot(r.door[0]-s.x,r.door[1]-s.z)<6.5)seen.add('r'+r.id);for(const q of quests_)if(q.place)seen.add(q.place);if(seen.size!=n)store.set('seen',{seed:city.seed,l:[...seen]})}
const known=()=>[...seen].map(k=>{if(city.places[k])return aimPlace(k);const r=city.rooms[+k.slice(1)];if(!r)return null;const p=r.F.at(1.45,0,.5);return{key:k,label:SIGNS.h[r.sign][1],x:p[0],y:0,z:p[2],free:true,minor:true}}).filter(Boolean);

// the aiming dot, for a captured mouse, first person or a pad; it names what it is on
function dot(){const d=$('dot'),h=ctl.hit,on=play&&!busy()&&(ctl.locked||ctl.firstPerson||dev=='pad');d.hidden=!on;cv.style.cursor=!on&&h?.target&&h.reach<6?'pointer':'';if(!on)return;const nm=h&&(h.target&&h.reach<7||/^(door|sign|stairs|water tank|stall)$/.test(h.kind)&&h.reach<4);d.classList.toggle('on',!!nm);tip(d.lastChild,nm&&!(focus&&(focus==h.n||focus==h.p))?ix.label(h):'')}
/* ---------- the one prompt: anyone may set it, null gives it back to whatever stands in front of you ---------- */
let prompt_=null;export function setPrompt(p){prompt_=p}
function showPrompt(){const b=$('prompt'),f=focus,p=prompt_||(f?f.p?{text:`Talk to ${f.p.look.name}`,sub:f.job}:{text:f.q.verb||'Look',sub:f.q.name}:null);if(!p||busy()){b.hidden=true;return}b.hidden=false;tip(b.children[0],p.key||(dev=='pad'?'A':dev=='touch'?'':keyName(keys.act[0])));tip(b.children[1].children[0],p.text);tip(b.children[1].children[1],(p.sub||'')+(!prompt_&&around>1&&dev!='touch'?`${p.sub?'. ':''}${dev=='pad'?'Down':keyName(keys.swap[0])} for the next`:''))}
/* ---------- first steps: each hint waits for its moment and goes for good once done ---------- */
const did=store.get('hints')||{},hs0={};function hintDone(k){if(!did[k]){did[k]=1;store.set('hints',did)}}
function hints(dt){const s=hero.p.S,e=$('hint'),key=a=>keyName(keys[a][0]);hs0.p??=[s.x,s.z];hs0.w=(hs0.w||0)+hypot(s.x-hs0.p[0],s.z-hs0.p[1]);hs0.p=[s.x,s.z];
  if(hs0.w>1.6)hintDone('move');if(hs0.l>.5)hintDone('look');if(did.move&&did.look&&route){hs0.f=max(hs0.f||0,along);if(hs0.f0==null)hs0.f0=along;if(along-hs0.f0>7||route.len-along<2.5)hintDone('trail');if(along<hs0.f0)hs0.f0=along}
  const T_={move:[`${key('up')} ${key('left')} ${key('down')} ${key('right')} to walk. Hold ${key('run')} to run.`,'Drag on the left half to walk. Push further to run.','Left stick to walk. Hold X to run.'],look:[settings.mouseLook=='capture'?'Click the city, then move the mouse to look around. Esc lets it go.':'Drag with the mouse to look around.','Drag on the right half to look around.','Right stick to look around.'],trail:Array(3).fill('Follow the glowing arrows on the ground. They lead to your quest.'),talk:[`Stand close to someone and press ${key('act')}.`,'Stand close to someone and tap the orange button.','Stand close to someone and press A.'],swap:[`${key('cycle')} changes the quest you follow. ${key('pick')} lists them all.`,'Tap the quest box to follow another quest.','LB and RB change the quest you follow.']},on={move:1,look:did.move,trail:did.look&&route&&/full|trail/.test(settings.pointer),talk:did.look&&!!focus?.p,swap:did.talk&&quests_.filter(q=>!q.done).length>1};
  const k=['move','look','talk','trail','swap'].find(k=>!did[k]&&on[k]),t=k?T_[k][dev=='touch'?1:dev=='pad'?2:0]:'';if(k=='swap'&&(hs0.s=(hs0.s||0)+dt)>14)hintDone('swap');e.hidden=!t;tip(e,t)}

/* ---------- quest picker ---------- */
const far=l=>isFinite(l)?round(l)+' m':'no way';
function picker(){hintDone('swap');rpg.panel('pick','Where to?','',w=>{const h=rpg.h,act=quests_.filter(q=>!q.done),kn=known(),all=[...act.flatMap(q=>q.aims),...kn],d=all.length?nav.weigh(here(),all).map(x=>x.len):[],D=new Map(all.map((a,i)=>[a,d[i]]));
  const go=(q,a)=>{pin=null;sig='';if(!rpg.quests().find(x=>x.id==q.id).tracked)rpg.track(q.id);refresh();if(a){chosen=a.key;need=true}rpg.close()},where=a=>`${a.label}, ${city.places[a.place]?.name.replace(/, \d\/F$/,'')||''} ${floorName(lvl(a.y))}`.replace(/^([^,]+), \1/,'$1');
  const box=h('div',{cls:'rpg-main rpg-scroll'});w.append(h('div',{cls:'rpg-body'},box));
  if(pin)box.append(h('button',{type:'button',cls:'stop',text:`Stop guiding me to ${pin.label}`,on:()=>{setPin(null);rpg.close()}}));
  for(const q of act){const on=q.tracked&&!pin,near=q.aims.slice().sort((a,b)=>D.get(a)-D.get(b)),a=q.aims.find(a=>on&&a.key==chosen)||q.aims.find(a=>a.main)||near[0];
    box.append(h('button',{type:'button',cls:'quest'+(on?' first':''),'aria-pressed':String(on),on:()=>go(q)},h('b',{text:q.title}),h('em',{text:a?far(D.get(a)):''}),h('span',{text:q.text}),a&&h('small',{text:where(a)})));
    if(q.aims.length>1)box.append(h('div',{cls:'ways'},...near.map(a=>h('button',{type:'button','aria-pressed':String(on&&a.key==chosen),on:()=>go(q,a)},h('span',{text:a.label}),h('em',{text:far(D.get(a))})))))}
  if(!act.length)box.append(h('p',{cls:'dim',text:'No open quests. Talk to people in the square and ask for news.'}));
  box.append(h('h3',{text:'Guide me to'}),h('div',{cls:'ways'},...kn.sort((a,b)=>(a.minor?1:0)-(b.minor?1:0)||D.get(a)-D.get(b)).map(a=>h('button',{type:'button',on:()=>{setPin(a);rpg.close()}},h('span',{text:a.label}),h('em',{text:far(D.get(a))})))));
  const dn=quests_.filter(q=>q.done);if(dn.length)box.append(h('details',{},h('summary',{text:`Completed (${dn.length})`}),...dn.map(q=>h('p',{cls:'dim',text:q.title}))))})}
$('track').onclick=()=>{if(!busy())$('track').told?rpg.openTab('family'):picker()};$('menu').onclick=()=>{if(!busy())rpg.openTab()};$('mini').onclick=()=>{if(!busy())rpg.openTab('map')};

/* ---------- menu tabs: map, character extras, settings, help ---------- */
function menuTabs(){rpg.addTab({id:'map',label:'Map',render:mapTab},'bag');rpg.addTab({id:'bag',label:'Bag',go:()=>bag.open()});rpg.setTrade(o=>bag.trade(o));rpg.addTab({id:'set',label:'Settings',render:setTab});rpg.addTab({id:'help',label:'Controls',render:helpTab});
  rpg.onTab(id=>{if(id=='you')$('youmount').append(rpg.h('p',{cls:'row'},rpg.h('button',{type:'button',text:'Change how you look',on:edit})))});
  rpg.setBeside(id=>{const q=quests_.find(q=>q.id==id);return q?.aims?.length?q.aims.map(a=>a.npc||a.obj?`${a.label}, ${city.places[a.place].name}`:a.label).join('. ')+'.':''})}
function mapTab(body,w){const h=rpg.h,s=hero.p.S,cvs=h('canvas',{tabindex:0,cls:'free','aria-label':'Map of the city. Arrow keys move it, plus and minus zoom, Enter drops a pin in the middle.'}),mv={x:s.x,z:s.z,k:innerWidth>760?44:34,f:lvl(s.gy)};let R=null,sel=null;
  const from=here(),kn=known(),kd=nav.weigh(from,kn).map(x=>x.len),bar=h('div',{cls:'pinbar',hidden:true}),fl=h('div',{cls:'floors','data-list':true,role:'group','aria-label':'Floor'});
  const draw=()=>{if(!cvs.isConnected)return;const u=min(2,devicePixelRatio||1),W=cvs.clientWidth,Hh=cvs.clientHeight;if(!W)return;cvs.width=round(W*u);cvs.height=round(Hh*u);const lab=[];for(const a of kn)if(lvl(a.y)==mv.f&&!(a.minor&&mv.k<26)){const p=a.place&&city.places[a.place];lab.push({x:p?.room?p.c[0]:a.x,z:p?.room?p.c[2]:a.z,text:a.label.replace(/, \d\/F$/,'').replace(/^(.*) (lobby|roof)$/,'$1'),big:!a.minor,color:a.minor?'#e9d8bd':a.place=='home'?'#8ff0e2':'#ffffff',minor:a.minor})}lab.sort((a,b)=>(a.minor?1:0)-(b.minor?1:0));
    R=drawMap(cvs.getContext('2d'),cvs.width,cvs.height,city,{x:mv.x,z:mv.z,k:mv.k*u,f:mv.f},{player:{x:s.x,y:s.gy,z:s.z,yaw:s.yaw},route,at:along,goals:marked,labels:lab,known:seen,ui:u*(settings.text=='large'?1.2:1),pin:sel&&lvl(sel.y)==mv.f?sel:null});R.u=u;[...fl.children].forEach(b=>b.setAttribute('aria-pressed',b.f==mv.f))};
  const pan=(x,z)=>{mv.x=clamp(mv.x+x*C,0,N*C);mv.z=clamp(mv.z+z*C,0,N*C);draw()},zoom=f=>{mv.k=clamp(mv.k*f,12,80);draw()};w.pan=(x,y)=>pan(x*34/mv.k,y*34/mv.k);w.zoom=zoom;
  const choose=t=>{sel=t;bar.hidden=!t;if(t){const l=nav.weigh(from,[t])[0].len;bar.replaceChildren(h('span',{text:t.label+' '}),h('em',{text:`${floorName(lvl(t.y))}, ${far(l)}`}),isFinite(l)&&h('button',{type:'button',cls:'go',text:'Guide me here',on:()=>{setPin(t);rpg.close()}}))}draw()};
  const tap=(x,y)=>{const u=R.u,near=[...marked,...kn].filter(a=>lvl(a.y)==mv.f).map(a=>{const q=R.scr(a.x,a.z);return[a,hypot(q[0]/u-x,q[1]/u-y)]}).filter(a=>a[1]<24).sort((a,b)=>a[1]-b[1])[0];if(near)return choose({...near[0],main:true});const[X,Z]=R.inv(x*u,y*u),p=nav.snap(X,mv.f*H,Z);if(!p){choose(null);bar.hidden=false;bar.replaceChildren(h('span',{text:'You cannot stand there.'}));return}choose({key:'pin',label:'your pin',...p})};
  const P=new Map();let moved=0,pinch=0;cvs.addEventListener('pointerdown',e=>{cvs.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.offsetX,e.offsetY]);moved=P.size>1?99:0;pinch=0});
  cvs.addEventListener('pointermove',e=>{const q=P.get(e.pointerId);if(!q)return;const dx=e.offsetX-q[0],dy=e.offsetY-q[1];P.set(e.pointerId,[e.offsetX,e.offsetY]);moved+=hypot(dx,dy);if(P.size==2){const[a,b]=[...P.values()],l=hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(l/pinch);pinch=l}if(moved>5)pan(-dx/mv.k/P.size,-dy/mv.k/P.size)});
  const pu=e=>{if(P.delete(e.pointerId)&&e.type=='pointerup'&&moved<6)tap(e.offsetX,e.offsetY)};cvs.addEventListener('pointerup',pu);cvs.addEventListener('pointercancel',pu);cvs.addEventListener('wheel',e=>{e.preventDefault();zoom(exp(-e.deltaY*.0014))},{passive:false});
  cvs.addEventListener('click',e=>{if(!e.detail)tap(cvs.clientWidth/2,cvs.clientHeight/2)});
  w.mapKey=e=>{const st={ArrowLeft:[-1.5,0],ArrowRight:[1.5,0],ArrowUp:[0,-1.5],ArrowDown:[0,1.5]}[e.key];if(st)pan(...st);else if(e.key=='+'||e.key=='=')zoom(1.25);else if(e.key=='-')zoom(.8);else if(e.key=='Enter')tap(cvs.clientWidth/2,cvs.clientHeight/2);else return false;return true};
  const top=max(...city.roofCells.map(c=>c[2]));for(let f=top;f>=0;f--){const b=h('button',{type:'button',text:f==top?'Roof':f?f+'/F':'G/F','aria-label':f==top?'Roofs':floorName(f),on:()=>{mv.f=f;draw()}});b.f=f;fl.append(b)}
  const tools=h('div',{cls:'tools'},h('button',{type:'button','aria-label':'Zoom in',text:'+',on:()=>zoom(1.3)}),h('button',{type:'button','aria-label':'Zoom out',text:'−',on:()=>zoom(1/1.3)}),h('button',{type:'button',cls:'me',text:'Me',on:()=>{mv.x=s.x;mv.z=s.z;mv.f=lvl(s.gy);draw()}}));
  const legend=h('p',{cls:'legend'},...[['#d8462f','Your quest'],['#d9a441','Other quests'],['#ff9a35','Your way'],['#2f9d90','Stairs'],['#96613f','Rooms'],['#b3a78f','Roofs']].map(([c,t])=>{const i=h('i');i.style.background=c;return h('span',{},i,t)}));
  const side=h('div',{cls:'rpg-side rpg-scroll'},h('h3',{text:'Guide me to'}),...kn.map((a,i)=>[a,kd[i]]).sort((a,b)=>(a[0].minor?1:0)-(b[0].minor?1:0)||a[1]-b[1]).map(([a,l])=>h('button',{type:'button',cls:'spotrow',on:()=>{mv.x=a.x;mv.z=a.z;mv.f=lvl(a.y);choose({...a,main:true})}},h('span',{text:a.label}),h('em',{text:far(l)}))));
  body.append(h('div',{cls:'mapbox'},cvs,fl,tools,bar,legend),side);cvs.focus({preventScroll:true});draw();const ro=new ResizeObserver(draw);ro.observe(cvs);document.fonts?.ready.then(draw)}
const MODES=[['n64','N64'],['ps2','PS2'],['ps3','PS3']];
function setTab(body){const h=rpg.h,pane=h('div',{cls:'rpg-main rpg-scroll opts'});body.append(pane);let n=0;
  const row=(l,c,note)=>h('div',{cls:'opt'},h('span',{},l,note&&h('small',{text:note})),c),pick=(l,k,o,note,set)=>{const cur=()=>set?mode:settings[k],b=o.map(([v,t])=>h('button',{type:'button','aria-pressed':String(cur()===v),text:t,on:()=>{set?set(v):setOpt(k,v);b.forEach((e,i)=>e.setAttribute('aria-pressed',String(cur()===o[i][0])))}}));return row(l,h('div',{cls:'seg',role:'group','aria-label':l},...b),note)},yes=(l,k,note)=>pick(l,k,[[false,'Off'],[true,'On']],note);
  const range=(l,k,a,b,s,f)=>{const i=h('input',{type:'range',min:a,max:b,step:s,'aria-label':l}),o=h('output',{text:f(settings[k])});i.value=settings[k];i.oninput=()=>{setOpt(k,+i.value);o.textContent=f(+i.value)};return row(l,h('div',{cls:'rng'},i,o))};
  const sure=(t,why,verb,go)=>()=>rpg.panel('sure',t,'',w=>w.append(h('div',{cls:'rpg-main'},h('p',{text:why}),h('p',{cls:'row'},h('button',{type:'button',cls:'first',text:'Keep things as they are',on:()=>rpg.openTab('set')}),h('button',{type:'button',cls:'bad',text:verb,on:go})))));
  pane.append(...[h('h3',{text:'Finding the way'}),pick('Pointer','pointer',[['full','Full'],['trail','Trail only'],['compass','Compass only'],['off','Off']]),yes('Small map turns with you','spin'),
    h('h3',{text:'Walking and looking'}),yes('Always run','alwaysRun','The run key then walks.'),range('Look speed','sensitivity',.3,2.5,.1,v=>v.toFixed(1)+'×'),yes('Invert up and down','invertY'),touch?null:pick('Mouse','mouseLook',[['drag','Drag to look'],['capture','Move to look']]),yes('Camera comes round behind you','recentre'),pick('Camera','shoulder',[['auto','Automatic'],['left','Left shoulder'],['centre','Behind'],['right','Right shoulder']]),range('Field of view','fov',50,80,1,v=>v+'°'),
    h('h3',{text:'Picture and text'}),pick('Text','text',[['small','Small'],['medium','Medium'],['large','Large']]),pick('Picture','',MODES,'',setMode),yes('Less motion','reducedMotion'),
    h('h3',{text:'Sound'}),row('Volume',h('span',{cls:'dim',text:'There is no sound in the game yet.'})),
    h('h3',{text:'Start again'}),row('New city',h('button',{type:'button',text:'Build a new city…',on:sure('Build a new city?','Every street, shop and stair is laid out anew, and you start again in the square. Your quests, your bag and your friendships stay with you.','Build a new city',newCity)}),'Your quests and bag stay.'),row('New family',h('button',{type:'button',text:'Begin a new family…',on:()=>family.newFamily()}),'Erases this family. You can save a copy first.')].filter(Boolean))}
function helpTab(body,w){const h=rpg.h,pane=h('div',{cls:'rpg-main rpg-scroll',tabindex:0,'aria-label':'Controls'}),note=h('p',{cls:'dim',role:'status',text:'Select a key to change it.'});body.append(pane);const saveKeys=()=>store.set('keys',keys);
  const paint=()=>{pane.replaceChildren(note,h('table',{cls:'keys'},h('thead',{},h('tr',{},...['','Keyboard and mouse','Gamepad','Touch'].map(t=>h('th',{text:t})))),h('tbody',{},...ACTIONS.map(([n,a,d,g,t])=>h('tr',{},h('th',{scope:'row',text:n}),h('td',{},d?h('button',{type:'button','data-a':a,'aria-label':`${n}: ${keys[a].map(keyName).join(' or ')}. Change`,text:keys[a].map(keyName).join(' or ')||'None',on:()=>ask(a,n)}):a=='look'?'Mouse':'Esc'),h('td',{text:g}),h('td',{text:t}))))),h('p',{cls:'row'},h('button',{type:'button',text:'Put all keys back',on:()=>{for(const x of ACTIONS)if(x[2])keys[x[1]]=x[2].slice();saveKeys();paint();note.textContent='The keys are back as they were.'}})))};
  const ask=(a,n)=>{note.textContent=`Press the new key for “${n}”. Esc cancels.`;w.querySelector(`[data-a="${a}"]`).textContent='Press a key';w.grab=e=>{if(e.repeat)return;w.grab=null;if(e.code!='Escape'){for(const b in keys)if(b!=a)keys[b]=keys[b].filter(c=>c!=e.code);keys[a]=a=='menu'?['Escape',e.code]:[e.code];saveKeys()}const lost=ACTIONS.filter(x=>x[2]&&!keys[x[1]].length).map(x=>x[0]);paint();note.textContent=e.code=='Escape'?'Nothing changed.':`${n} is now ${keyName(e.code)}.`+(lost.length?` ${lost.join(' and ')} has no key now.`:'');w.querySelector(`[data-a="${a}"]`).focus()}};paint()}

let last=0;function loop(t){const dt=min(.05,(t-last)/1000||0);last=t;step(dt);ren.render(scene,cam);requestAnimationFrame(loop)}
try{
  const[data,wall,cityT,trims,ground,ppl,sign,extra,greeb]=await Promise.all([fetch('people.json').then(r=>{if(!r.ok)throw Error('people');return r.json()}),load('wall.webp',1,1),load('city.webp'),load('trims.webp',1),load('ground.webp',1,1),load('people.webp'),signTexture(),load('extra.webp'),load('greebles.webp')]);
  ppl.hero=true;ppl.generateMipmaps=false;TEX.push(sign);mats=[mat(wall),mat(cityT,{cut:1}),mat(trims,{cut:1}),mat(ground,{wet:1}),mat(sign),mat(extra,{cut:1}),mat(greeb,{cut:1})];people=new People(data,ppl,G);
  hero={p:people.make(look),sh:blob()};caster(hero.p);scene.add(hero.p.root,hero.sh);trail=new Trail(scene);rpg=createRPG({story,root:$('ui'),save:store,playerName:()=>look.name,hotkey:e=>{const a=actionOf(e);return a=='menu'?null:a}});bag=createBag({root:$('ui'),rpg,story,save:store});bag.mount($('ui'));ix=createInteract({root:$('ui'),rpg,story,bag,walkTo,act,takeable,wear,seen:witness,people:inView});
  stage=createStage({dim:(v,w)=>hours?.dim(v,w),at:h=>hours?.at(h),scene,cam,city:()=>city,npcs:()=>npcs,hero:()=>hero,people:()=>people,rpg,settings,story,blob,small,onEnd:()=>{cut=true}});rpg.setStager(stage);
  const hush=()=>{for(const k in K)K[k]=0;auto=null;letGo()};bag.onChange(()=>{if(bag.isOpen()){hush();figure()}});rpg.onOpen(hush);
  rpg.onClose(()=>setTimeout(()=>{if(play)cv.focus({preventScroll:true})},0));rpg.onChange(()=>refresh());menuTabs();family=createFamily({rpg,story,store,look:()=>look,seed:()=>city.seed,people:{heirLook,randomLook},ready:()=>!busy()&&!bag.isOpen(),preview,portrait,onHandover:handed,onNew:newLife});if(rpg.hasGame()&&rpg.load()!==false)started=true;
  {const add=(...a)=>{populate.add(...a);return npcs[npcs.length-1]},rm=n=>{scene.remove(n.p.root,n.sh);scrap(n.p);const i=npcs.indexOf(n);if(i>=0)npcs.splice(i,1)};add.look=randomLook;rm.scrap=scrap;hours=createHours({rpg,scene,settings,city:()=>city,npcs:()=>npcs,people:()=>people,hero:()=>hero,cam,rainMesh:rain,GW,G,wetOf:()=>({n64:0,ps2:.8,ps3:1})[mode]??.8,adder:add,remove:rm});hours.load(store.get('pos')?.t)}
  build(store.get('seed')||1987);{const p=store.get('pos');if(started&&p&&p.seed==city.seed&&isFinite(p.x+p.y+p.z)){for(let i=0;i<4;i++)city.stream({x:p.x,y:p.y,z:p.z});if(city.floorY(p.x,p.z,p.y)!==null)Object.assign(hero.p.S,{x:p.x,z:p.z,y:p.y,gy:p.y,yaw:p.yaw})}}tab='body';label();Cm.yaw=.35;Cm.pitch=.04;setMode(store.get('mode')||'ps2');rows();$('msg').style.display='none';applySettings();if(started)enter();family.start();
  if(location.hash=='#test')window.W={hours,stage,family,store,portrait,look:()=>look,ctl,bag,ix,targets,walkTo,wear,witness,auto:()=>auto,ring,onAct,cut:()=>{cut=true},rpg,story,busy,use,focus:()=>focus,room_:()=>room,props:()=>props,guide:id=>city.places[id]&&{name:city.places[id].name,d:nav.weigh(here(),[aimPlace(id)])[0].len},nav:()=>nav,route:()=>route,along:()=>along,aims:()=>aims,plan:()=>{need=true;guideTick(0);return route},setPin,input,settings,setOpt,pend,gather,hud,seen:()=>seen,city:()=>city,hero,npcs:()=>npcs,Cm,K,step,enter,build,setMode,size,setLook:l=>{look={...look,...l};changed()},tab:t=>{tab=t;rows()},room:v=>{room=v},render:()=>ren.render(scene,cam),info:()=>ren.info.render};else requestAnimationFrame(loop);
}catch(e){console.error(e);$('msg').style.display='';$('msg').textContent='The city could not start. Check that WebGL is turned on in this browser, then reload.'}
