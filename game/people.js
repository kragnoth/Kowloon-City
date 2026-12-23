// Residents: one shared mesh, four builds for each sex, 32 sculpted faces, swappable clothes and hair, an IK walk, and lids, jaw, breath and hems moved in the vertex shader.
import * as T from 'three';
const {sin,cos,PI,abs,min,max,hypot,atan2,acos,floor}=Math;
const lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)},clamp=(x,a,b)=>min(b,max(a,x));
const hex=h=>{const n=parseInt(h.slice(1),16);return new T.Vector3((n>>16)/255,(n>>8&255)/255,(n&255)/255)};
export const OPT={
  skin:['#fff4ea','#f6e0cc','#ecc9a8','#d9ab84','#b98560','#94623f','#6d4530','#4d3024'],
  hair:['Shaved','Crop','Side cut','Bob','Long','Curls','Bun','Ponytail','Mohawk','Side part','Braid','Shoulder waves'],
  hairC:['#1d1a1c','#3a2820','#5e3c26','#8d5a30','#c49a5c','#9a9a98','#e2ded4','#8f2f28','#2f6f78','#7a3f7c'],
  cloth:['#e9e2d0','#b8b4a6','#6d6f70','#2f3338','#a53f33','#d0763a','#d9ab4e','#6f7f4a','#3e7f7c','#38597c','#6b4a72','#7a553c','#c9898c'],
  eyes:['#2b1a13','#4a2d1b','#6f4727','#93703a','#61754f','#64809a'],
  outer:['None','Jacket','Long coat','Vest','Apron'],hat:['None','Straw hat','Beanie','Flat cap','Headscarf'],top:['T-shirt','Button shirt'],sleeves:['Short','Long'],legs:['Shorts','Trousers','Skirt'],feet:['Barefoot','Shoes','Sandals'],beard:['None','Full'],
  // what the creator offers for each sex: [male, female]
  sex:['Male','Female'],builds:[['Lean','Average','Broad','Stocky'],['Slim','Average','Full','Sturdy']],faces:[[0,1,2,3,8,9,10,11,12,13,14,15,16,17,28,29,31],[4,5,6,7,18,19,20,21,22,23,24,25,26,27,30]],hairs:[[1,9,2,0,5,8,7,4,11],[4,11,3,10,7,6,5,9,2,1,8]],legsFor:[[0,1],[0,1,2]]};
const HG=[null,'h_crop','h_side','h_bob','h_long','h_curly','h_bun','h_tail','h_hawk','h_part','h_braid','h_wave'],HATS=[null,'hat_straw','hat_beanie','hat_flat','hat_scarf'];
const DEF={sex:0,build:1,muscle:0,height:1,face:0,eyes:0,skin:2,hair:1,hairC:0,beard:0,shirt:0,top:0,sleeves:0,legs:1,pants:3,feet:1,shoes:3,outer:0,outerC:1,hat:0,hatC:1};
// rows for the creator, same shape as UI in main.js
export const UI_EXTRA=[{tab:'head',at:1,row:['Eyes','eyes','sw',OPT.eyes]},{tab:'wear',row:['Shirt style','top','step',OPT.top]},{tab:'body',at:3,row:['Muscle','muscle','range',0,1,.05]}];
const un=(b,A)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new A(u.buffer)};
const SUR=['Chan','Lau','Kwok','Yip','Tsang','Mak','Fung','Lo','Pang','Szeto','Cheung','Leung','Ng','Ho'],GIV=[['Wai','Siu-ming','Ka-fai','Kit','Tin-yau','Chi-keung','Man-wai','Wing-lok','Kwok-wah','Ho-yin','Yiu-tung','Chun','Shing','Pak-ho'],['Mei-ling','Yuk','Lan','Suk-yee','Fong','Wai-ling','Siu-fan','Ka-yan','Oi-lin','Hau-yee','Lai-kuen','Yin-ping','Sau-ying','Bik-ha']];
// where a face's family is from: names, skin tones, eye colors. Anything not listed is Hong Kong Chinese
const KIN={10:'s',20:'s',11:'m',21:'m',25:'m',12:'e',22:'e',14:'x',24:'x',15:'n',29:'n',30:'n',31:'e'},OLD=[2,7,9,15,19,27,1,25,12],MATURE=[3,6,13,17],
  FROM={s:{sur:['Gill','Mehta','Rahman','Khan','Fernandes'],giv:[['Arjun','Imran','Harish','Joseph'],['Anita','Farah','Meena','Teresa']],skin:[4,5,5,6],eyes:[0,0,1,2]},m:{sur:['Santos','Reyes','Nguyen','Tran','Halim'],giv:[['Ramon','Minh','Daniel','Yusof'],['Rosa','Linh','Aminah','Luz']],skin:[3,3,4,4],eyes:[0,0,1]},
    e:{sur:['Marsh','Whitlow','Pereira','Doyle'],giv:[['Peter','Alan','Miguel'],['Helen','Joan','Ines']],skin:[0,0,1],eyes:[2,3,4,5,5]},x:{sur:['Remedios','Xavier','Lau','Chan'],giv:[['Anthony','Victor','Leo'],['Grace','Marie','Irene']],skin:[1,1,2],eyes:[1,2,2,3]},n:{sur:['Gurung','Rai','Thapa'],giv:[['Dil','Hari','Suraj'],['Maya','Sita','Kamala']],skin:[3,4],eyes:[0,1]}};
export const randomName=(f=Math.random,sex=f()<.5?0:1,face)=>{const k=FROM[KIN[face]],S=k?.sur||SUR,g=(k?.giv||GIV)[sex>=.5?1:0],a=S[floor(f()*S.length)],b=g[floor(f()*g.length)];return k?`${b} ${a}`:`${a} ${b}`};
export function randomLook(f=Math.random,want_){const i=n=>floor(f()*n),p=a=>a[i(a.length)],c=()=>i(OPT.cloth.length),sex=want_??(f()<.5?0:1),w=sex==1;
  // about three in four residents are Hong Kong Chinese
  const F=OPT.faces[sex],want=f()<.76,pool=F.filter(k=>!KIN[k]==want),face=p(pool),kin=FROM[KIN[face]],old=OLD.indexOf(face)>=0&&OLD.indexOf(face)<6,grey=old||(OLD.includes(face)&&f()<.5);
  const l={name:randomName(f,sex,face),sex,build:p([0,1,1,2,2,3]),muscle:floor(f()*(w?.25:.5)*20)/20,height:.94+f()*.12,face,eyes:p(kin?.eyes||[0,0,0,1,1]),skin:kin?p(kin.skin):p([1,1,2,2,2,3]),hair:p(w?(old?[1,3,5,6,6,6,3]:[1,2,3,3,4,4,5,6,7,7,9,10,10,11,11,8]):old?[0,1,1,9,9]:[0,1,1,1,2,2,5,9,9,9,7,11,8]),hairC:grey?5+i(2):kin==FROM.e?p([1,2,3,3,4]):f()<.05?7+i(3):p([0,0,0,0,1,1]),beard:!w&&f()<(old?.3:.13)?1:0,
    shirt:c(),top:f()<(old?.65:.45)?1:0,sleeves:i(2),legs:w&&f()<.38?2:f()<.72?1:0,pants:p([2,3,3,9,11,1,7]),feet:p([1,1,1,1,1,1,2,2,2,0]),shoes:p([3,11,2,0]),outer:p([0,0,0,0,1,1,2,3,3,4]),outerC:c(),hat:0,hatC:p([6,1,2,3,11,8])};
  if(l.legs==1&&l.feet==0)l.feet=2;if(l.outer==4){l.outerC=p([0,1,1,8,9,11]);l.sleeves=f()<.4?1:0}if(l.outer==3)l.top=f()<.85?1:0;if(l.legs==0&&l.outer==2)l.legs=1;
  if(f()<.26)l.hat=w?p(old?[1,4,4,4]:[1,2,3,4,4]):p([1,2,3,3,2]);if(l.hat==4)l.hatC=p([4,5,6,8,9,10,0]);return l}

// a suggested heir: 'child' or 'sibling' take after the parent, a 'ward' is simply someone new. hairC0, if set, is the parent's own color before grey or dye
export function heirLook(par,sex,rng=Math.random,kin='child'){sex=sex>=.5?1:0;const l=randomLook(rng,sex);if(kin=='ward')return l;const st=(v,a,b)=>clamp(Math.round(v??a)+floor(rng()*3)-1,a,b),P=OPT.faces[par.sex>=.5?1:0],K=KIN[par.face],F=OPT.faces[sex].filter(k=>KIN[k]==K&&!OLD.includes(k)&&!MATURE.includes(k)),nat=c=>c>=0&&c<=4;
  l.face=F[max(0,P.indexOf(par.face))%4%F.length];l.skin=st(par.skin??2,0,7);l.build=st(par.build??1,0,3);l.height=clamp((par.height??1)+(rng()-.5)*.1,.88,1.12);l.hairC=nat(par.hairC)?par.hairC:nat(par.hairC0)?par.hairC0:floor(rng()*3);l.eyes=st(par.eyes??0,0,OPT.eyes.length-1);
  // the family name comes first in Chinese names and last in the others
  const a=(par.name||'').trim().split(/\s+/),give=randomName(rng,sex,par.face).split(' ');if(a.length>1)l.name=SUR.includes(a[0])?`${a[0]} ${K?give[0]:give[1]}`:`${K?give[0]:give[1]} ${a[a.length-1]}`;return l}

const VS=`
#include <common>
#include <skinning_pars_vertex>
attribute float slot,tm,ao; attribute vec2 mv; attribute vec4 mo; uniform vec4 uMo; uniform vec3 uLag; uniform vec2 uGaze; uniform vec3 uTint[7]; uniform vec2 uBody,uFace,uSize; uniform vec3 uLp[4],uLc[4],uAmb; uniform float uFogN,uFogF; uniform vec2 uSnap;
varying vec3 vL,vT; varying vec2 vUv; varying float vF,vK;
void main(){ int s=int(slot+.5); vT=uTint[s]; vK=tm>2.5?tm-2.:0.; vec2 u=uv+(tm<.5?uBody:tm<1.5||tm>2.5?uFace:vec2(0.)); if(tm>2.5&&tm<3.5)u+=uGaze; vUv=u/uSize;
  // baked shade: warm in the hollows of the skin, cool in the folds of the cloth
  vec3 sh=pow(vec3(ao),s==0?vec3(.86,1.08,1.12):vec3(1.16,1.06,.92));
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  float kd=floor(mv.x*255.+.5),wt=mv.y*1.02; if(kd==1.)transformed+=mo.xyz*.0254*uMo.x; else if(kd==2.)transformed+=mo.xyz*.0254*uMo.y; else if(kd==3.)transformed+=normal*wt*uMo.z;
  #include <skinning_vertex>
  if(kd==4.){transformed+=uLag*wt;transformed.x+=wt*uMo.w*sin(transformed.y*21.+transformed.z*17.);}
  vec4 w=modelMatrix*vec4(transformed,1.); vec3 n=normalize(mat3(modelMatrix)*objectNormal);
  if(!gl_FrontFacing_dummy()) n=n;
  vec3 e=normalize(cameraPosition-w.xyz); vL=uAmb*(.8+.35*n.y);
  for(int i=0;i<4;i++){vec3 d=uLp[i]-w.xyz;float l=length(d);float a=uLc[i].x+uLc[i].y+uLc[i].z>0.?1.:0.;float k=max(0.,1.-l*l/36.);vL+=a*uLc[i]*k*k*(.22+.95*max(dot(n,d/l),0.));}
  vL+=pow(1.-max(dot(n,e),0.),3.)*uAmb*.9; vL*=sh;
  vec4 mv=viewMatrix*w; vF=clamp((length(mv.xyz)-uFogN)/(uFogF-uFogN),0.,1.); vF=1.-(1.-vF)*(1.-vF);
  gl_Position=projectionMatrix*mv; if(uSnap.x>0.){vec2 g=uSnap*.5;gl_Position.xy=floor(gl_Position.xy/gl_Position.w*g+.5)/g*gl_Position.w;}
}`.replace(/.*gl_FrontFacing_dummy.*\n/,'');
const FS=`uniform sampler2D map; uniform vec3 uFog; uniform vec3 uIris; uniform float uQ; varying vec3 vL,vT; varying vec2 vUv; varying float vF,vK;
float bay(vec2 p){p=floor(mod(p,4.));float a=mod(p.x+p.y*2.,4.);return (mod(p.x*2.+p.y*3.,4.)*4.+a)/16.-.47;}
void main(){vec4 t=texture2D(map,vUv);if(t.a<.5)discard;vec3 tn=vK<.5?vT:vK<1.5?mix(vec3(1.02,.98,.94),uIris,clamp((1.-t.a)*3.6,0.,1.)):vec3(.95);vec3 c=t.rgb*tn*vL;c=mix(c,uFog,vF);if(uQ>0.)c=floor(c*uQ+.5+bay(gl_FragCoord.xy)*.9)/uQ;gl_FragColor=vec4(c,1.);}`;

export class People{
  constructor(data,tex,G){const f32=(b,k)=>Float32Array.from(un(b,Uint8Array),x=>x/k),u8=b=>un(b,Uint8Array),i8=b=>un(b,Int8Array);
    const bit=u8(data.same),wb=u8(data.warp),own=[],same=[],warp=[];for(let i=0;i<data.n;i++){(bit[i>>3]>>(i&7)&1?same:own).push(i);if(wb[i>>3]>>(i&7)&1)warp.push(i)}
    this.d=data={...data,uv:Float32Array.from(un(data.uv,Uint16Array),x=>x/10),skinIndex:u8(data.skinIndex),skinWeight:f32(data.skinWeight,255),slot:u8(data.slot),tm:u8(data.tm),groups:Object.fromEntries(Object.entries(data.groups).map(([k,b])=>[k,Array.from(un(b,Uint16Array))])),hair:{...data.hair,lift:u8(data.hair.lift)},own,same,warp,
      sexes:data.sexes.map(b=>({p:un(b.p,Int16Array),n:i8(b.n),a:u8(b.a)})),builds:data.builds.map(b=>({p:un(b.p,Int16Array),n:i8(b.n),j:b.j})),cover:Object.fromEntries(Object.entries(data.cover).map(([k,[i,a]])=>[k,[un(i,Uint16Array),u8(a)]])),faces:{...data.faces,list:data.faces.list.map(f=>({...f,p:i8(f.p),n:i8(f.n),m:i8(f.m),a:u8(f.a)}))}};
    this.G=G;const a=data;for(let i=0;i<a.skinWeight.length;i+=4){const t=a.skinWeight[i]+a.skinWeight[i+1]+a.skinWeight[i+2]+a.skinWeight[i+3];for(let j=0;j<4;j++)a.skinWeight[i+j]/=t}
    this.attr={uv:new T.Float32BufferAttribute(a.uv,2),skinIndex:new T.Uint16BufferAttribute(a.skinIndex,4),skinWeight:new T.Float32BufferAttribute(a.skinWeight,4),slot:new T.Float32BufferAttribute(a.slot,1),tm:new T.Float32BufferAttribute(a.tm,1),mv:new T.BufferAttribute(u8(data.mv),2,true)};this.tex=tex;this.nv=a.slot.length}
  weights(l){const w=Array(8).fill(0);w[l.sex*4+l.build]=1;return w}
  make(look){return new Person(this,look)}
}
// ---------- acting: short clips of poses for play(name). A hand is [out from its own shoulder, up, forward] in metres, with the way the back of the hand faces
const CH={L:0,Lb:3,Lw:6,Le:7,R:8,Rb:11,Rw:14,Re:15,lean:16,twist:17,side:18,head:19,dip:22,shift:23,sit:24,out:25,toes:26,foot:27,fw:30,point:31,spin:32,mouth:33,shake:34},NC=35;
// o: poses given as plain names below; both arms at once with A
const pose=o=>{const v=new Float32Array(NC),set=(k,a)=>[].concat(a).forEach((x,i)=>v[CH[k]+i]=x),arm=(k,a)=>{set(k,a[0]);set(k+'b',a[1]);v[CH[k+'w']]=1;v[CH[k+'e']]=a[2]||0};for(const k in o)if(k=='A'){arm('L',o.A);arm('R',o.A)}else if(k=='L'||k=='R')arm(k,o[k]);else{set(k,o[k]);if(k=='foot')v[CH.fw]=1}return v};
const IN=[.9,.3,.3],DN=[.15,1,.1],UP=[0,-1,.15],FWD=[.25,.15,-1],TAU=2*PI;
const FIRST=[[-.05,-.40,.20],[.7,.1,.7],.9],SECOND=[[.45,-.10,.16],[.1,1,-.25],.5],OVER=[[-.06,.47,.09],[.8,.55,0],1],HIPS=[[.09,-.40,.03],[.5,.2,1],1],BELLY=[[-.10,-.33,.19],[.35,.15,1],.4],FOLD_L=[[-.25,-.21,.21],[.2,.35,1],.35],FOLD_R=[[-.23,-.27,.25],[.2,.35,1],.35],BOWL=[[-.07,-.22,.27],UP,.1],WORK=[[-.05,-.38,.31],DN,.35];
const BR=(x,l,t)=>({L:[[-.10+x,-.46,.30],[.7,.3,.5],.3],R:[[-.17-x*.6,-.12,.27],[.6,.2,.6],.6],twist:x*1.5,lean:l,head:[.28,-x*.8,0],shift:x*.12});
// [seconds, pose] keys; loop: repeats until stopped; walk: arms go on while walking; hold: the second where p.hold=true keeps it; prop: a thing in the hands
export const CLIPS=Object.fromEntries(Object.entries({
  first:{loop:1,k:[[0,{A:FIRST,out:.8,head:[-.1,0,0]}],[4,{A:FIRST,out:.8,head:[-.1,0,0]}]]},
  overhead:{loop:1,k:[[0,{A:OVER,out:.6,toes:1,head:[-.2,0,0]}],[4,{A:OVER,out:.6,toes:1,head:[-.2,0,0]}]]},
  turn:{loop:1,k:[[0,{A:OVER,out:.6,toes:1,head:[-.2,0,0]}],[6,{A:OVER,out:.6,toes:1,head:[-.2,0,0],spin:TAU}]]},
  // practice at the chalk line, round and round
  ballet:{loop:1,k:[[0,{A:FIRST,out:.8}],[2.6,{A:FIRST,out:.8,dip:.05}],[4.4,{A:SECOND,out:.8,head:[-.1,.2,0]}],[6.2,{A:SECOND,out:.8,dip:.09}],[8,{A:OVER,out:.6,toes:1,head:[-.2,0,0]}],[14,{A:OVER,out:.6,toes:1,head:[-.2,0,0],spin:TAU}],[16,{A:SECOND,out:.8,spin:TAU}],[18,{A:FIRST,out:.8,spin:TAU}]]},
  solo:{hold:8.2,k:[[0,{}],[1,{A:FIRST,out:.8,head:[-.08,0,0]}],[1.9,{A:SECOND,out:.8,dip:.09,head:[-.05,.25,0]}],[2.7,{A:OVER,out:.35,toes:1,foot:[0,.44,.15],point:.9,head:[-.18,0,0]}],[5.4,{A:OVER,out:.35,toes:1,foot:[0,.44,.15],point:.9,head:[-.18,0,0],spin:TAU}],[6.2,{A:SECOND,out:.7,dip:.04,spin:TAU}],
    [7.2,{L:[[.05,.17,.46],[.2,1,0],.4],R:[[.47,-.02,-.10],[.1,1,-.2],.4],lean:.30,shift:.075,foot:[0,.72,-.84],point:2.6,head:[-.42,0,0],spin:TAU}],[8.6,{L:[[.04,.21,.46],[.2,1,0],.4],R:[[.47,.0,-.12],[.1,1,-.2],.4],lean:.33,shift:.075,foot:[0,.76,-.86],point:2.65,head:[-.46,0,0],spin:TAU}],
    [9.6,{A:SECOND,out:.7,spin:TAU}],[10.3,{R:[[-.12,-.22,.20],[.4,.4,1],.5],L:SECOND,lean:.1,out:.5,spin:TAU}],[11,{R:[[-.12,-.22,.20],[.4,.4,1],.5],L:SECOND,lean:.75,out:.5,head:[.35,0,0],spin:TAU}],[11.7,{R:[[-.12,-.22,.20],[.4,.4,1],.5],L:SECOND,lean:.75,out:.5,head:[.35,0,0],spin:TAU}],[12.8,{spin:TAU}]]},
  bow:{k:[[0,{}],[.7,{A:[[.02,-.46,.10],IN,0],lean:.55,head:[.3,0,0]}],[1.2,{A:[[.02,-.46,.10],IN,0],lean:.55,head:[.3,0,0]}],[2,{}]]},
  wave:{walk:1,k:[[0,{}],[.45,{R:[[.16,.26,.16],FWD,.1],head:[-.04,0,.06]}],[.7,{R:[[.30,.22,.15],[-.2,.35,-1],.1],head:[-.04,0,.06]}],[.95,{R:[[.13,.27,.16],FWD,.1],head:[-.04,0,.06]}],[1.2,{R:[[.30,.22,.15],[-.2,.35,-1],.1],head:[-.04,0,.06]}],[1.45,{R:[[.15,.26,.16],FWD,.1]}],[2,{}]]},
  nod:{walk:1,k:[[0,{}],[.22,{head:[.24,0,0]}],[.44,{head:[-.03,0,0]}],[.68,{head:[.20,0,0]}],[1.1,{}]]},
  no:{walk:1,k:[[0,{}],[.25,{head:[.04,.34,0]}],[.6,{head:[.04,-.34,0]}],[.95,{head:[.04,.28,0]}],[1.4,{}]]},
  laugh:{k:[[0,{}],[.35,{R:BELLY,lean:-.12,head:[-.24,0,0],mouth:.9,shake:1}],[1.2,{R:BELLY,lean:.10,head:[.06,.1,.05],mouth:.7,shake:1}],[1.9,{R:BELLY,lean:-.03,mouth:.6,shake:.6}],[2.6,{}]]},
  shrug:{k:[[0,{}],[.4,{A:[[.15,-.24,.22],UP,.1],head:[.02,0,.17],shake:0}],[1.1,{A:[[.17,-.22,.22],UP,.1],head:[.02,.1,.17]}],[1.7,{}]]},
  point:{k:[[0,{}],[.45,{R:[[.05,.02,.52],[.3,1,0],.3],twist:.12,head:[-.02,-.1,0]}],[1.8,{R:[[.05,.03,.52],[.3,1,0],.3],twist:.12,head:[-.02,-.1,0]}],[2.4,{}]]},
  give:{k:[[0,{}],[.5,{R:[[-.08,-.24,.42],UP,.1],lean:.07,head:[.12,0,0]}],[1.4,{R:[[-.08,-.23,.44],UP,.1],lean:.08}],[2,{}]]},
  take:{k:[[0,{}],[.45,{R:[[-.06,-.22,.46],UP,.1],lean:.08,head:[.1,0,0]}],[.9,{R:[[-.06,-.22,.46],UP,.1],lean:.08}],[1.5,{R:[[-.12,-.28,.21],UP,.2],L:[[-.10,-.32,.21],UP,.2],head:[.25,0,0]}],[2.1,{R:[[-.12,-.28,.21],UP,.2],L:[[-.10,-.32,.21],UP,.2],head:[.25,0,0]}],[2.7,{}]]},
  clap:{loop:1,k:[[0,{A:[[-.11,-.10,.27],[1,.1,.1],.3]}],[.19,{A:[[.02,-.09,.27],[1,.1,.1],.3]}],[.38,{A:[[-.11,-.10,.27],[1,.1,.1],.3]}]]},
  sit:{loop:1,k:[[0,{sit:1}],[4,{sit:1,head:[.05,.2,0]}],[8,{sit:1}]]},
  eat:{loop:1,prop:'bowl',k:[[0,{L:BOWL,R:[[-.11,-.13,.27],[.5,.8,-.1],.5],head:[.20,0,0]}],[.5,{L:BOWL,R:[[-.12,-.14,.27],[.5,.8,-.1],.5],head:[.22,0,0]}],[1.1,{L:BOWL,R:[[-.13,.09,.23],[.7,.6,-.2],.6],head:[.10,0,0],mouth:.8}],[1.5,{L:BOWL,R:[[-.13,.06,.25],[.7,.6,-.2],.6],head:[.12,0,0]}],[2.2,{L:BOWL,R:[[-.11,-.10,.28],[.5,.8,-.1],.5],head:[.08,.12,0],mouth:.35}],[2.7,{L:BOWL,R:[[-.11,-.12,.28],[.5,.8,-.1],.5],head:[.10,.12,0]}],[3.3,{L:BOWL,R:[[-.11,-.13,.27],[.5,.8,-.1],.5],head:[.20,0,0]}]]},
  carry:{loop:1,walk:1,prop:'box',k:[[0,{A:[[.045,-.35,.31],[1,-.35,.1],.15],lean:-.09,head:[.05,0,0]}],[1.6,{A:[[.045,-.34,.31],[1,-.35,.1],.15],lean:-.10,head:[.05,0,0]}],[3.2,{A:[[.045,-.35,.31],[1,-.35,.1],.15],lean:-.09,head:[.05,0,0]}]]},
  reach:{k:[[0,{}],[.7,{R:[[.0,.46,.19],[.3,.1,-1],.4],toes:.9,head:[-.38,-.1,0],lean:-.03}],[1.3,{R:[[-.03,.49,.21],[.3,.1,-1],.4],toes:1,head:[-.40,-.1,0]}],[1.9,{R:[[.02,.47,.21],[.3,.1,-1],.4],toes:1,head:[-.40,-.1,0]}],[2.7,{}]]},
  sweep:{loop:1,prop:'broom',k:[[0,BR(.10,.16)],[.65,BR(-.10,.2)],[1.35,BR(.10,.16)],[2,BR(-.08,.2)],[2.7,BR(.10,.16)]]},
  counter:{loop:1,k:[[0,{A:WORK,lean:.14,head:[.30,0,0]}],[.7,{L:WORK,R:[[-.13,-.34,.36],DN,.4],lean:.16,head:[.32,.08,0]}],[1.5,{L:[[.03,-.37,.36],DN,.4],R:WORK,lean:.15,twist:.08,head:[.28,.15,0]}],[2.4,{L:[[-.10,-.33,.33],DN,.4],R:[[-.12,-.33,.33],DN,.4],lean:.14,head:[.34,0,0]}],[3.6,{A:WORK,lean:.12,head:[.05,-.1,0]}],[4.6,{A:WORK,lean:.14,head:[.30,0,0]}]]},
  wipe:{loop:1,prop:'cloth',k:[[0,{R:[[.10,-.38,.34],DN,.3],lean:.18,twist:-.08,head:[.28,-.1,0]}],[.5,{R:[[-.04,-.37,.42],DN,.3],lean:.22,twist:.02,head:[.28,0,0]}],[1,{R:[[-.18,-.38,.34],DN,.3],lean:.19,twist:.12,head:[.28,.1,0]}],[1.5,{R:[[-.05,-.39,.27],DN,.3],lean:.16,head:[.28,0,0]}],[2,{R:[[.10,-.38,.34],DN,.3],lean:.18,twist:-.08,head:[.28,-.1,0]}]]},
  hammer:{loop:1,prop:'hammer',k:[[0,{L:WORK,R:[[-.05,-.36,.33],IN,.4],lean:.16,head:[.32,0,0]}],[.45,{L:WORK,R:[[.02,.0,.27],IN,.5],lean:.12,head:[.30,0,0]}],[.62,{L:WORK,R:[[-.05,-.36,.33],IN,.4],lean:.18,head:[.33,0,0]}],[.9,{L:WORK,R:[[-.05,-.34,.33],IN,.4],lean:.17,head:[.33,0,0]}]]},
  write:{loop:1,prop:'pad',k:[[0,{L:[[-.08,-.25,.27],UP,.1],R:[[-.15,-.15,.26],[.6,.8,-.1],.3],head:[.26,.05,0]}],[.4,{L:[[-.08,-.25,.27],UP,.1],R:[[-.13,-.155,.26],[.6,.8,-.1],.3],head:[.26,.03,0]}],[.8,{L:[[-.08,-.25,.27],UP,.1],R:[[-.16,-.16,.255],[.6,.8,-.1],.3],head:[.27,.05,0]}],[1.8,{L:[[-.08,-.25,.27],UP,.1],R:[[-.10,-.14,.27],[.6,.8,-.1],.3],head:[-.05,-.15,0]}],[2.8,{L:[[-.08,-.25,.27],UP,.1],R:[[-.15,-.15,.26],[.6,.8,-.1],.3],head:[.26,.05,0]}]]},
  // for the staged scenes
  read:{loop:1,prop:'paper',k:[[0,{L:[[-.08,-.20,.27],UP,.1],R:[[-.09,-.21,.25],UP,.1],head:[.27,.04,0]}],[2.2,{L:[[-.08,-.19,.27],UP,.1],R:[[-.09,-.20,.25],UP,.1],head:[.31,-.05,0]}],[4.6,{L:[[-.08,-.20,.27],UP,.1],R:[[-.09,-.21,.25],UP,.1],head:[.27,.04,0]}]]},
  ring:{prop:'bell',k:[[0,{}],[.5,{R:[[.10,.10,.30],[.3,1,0],.3],head:[-.03,0,0]}],[.75,{R:[[.18,.13,.26],[.7,.8,0],.3]}],[1,{R:[[.02,.13,.30],[-.7,.8,0],.3]}],[1.25,{R:[[.18,.13,.26],[.7,.8,0],.3]}],[1.5,{R:[[.02,.13,.30],[-.7,.8,0],.3]}],[1.75,{R:[[.18,.13,.26],[.7,.8,0],.3]}],[2,{R:[[.02,.13,.30],[-.7,.8,0],.3]}],[2.6,{R:[[-.05,-.22,.25],[.3,1,0],.3]}],[3.6,{}]]},
  hands:{k:[[0,{}],[.6,{A:[[-.10,-.17,.30],UP,.1],head:[.34,0,0]}],[2,{A:[[-.09,-.16,.31],DN,.1],head:[.34,.08,0]}],[3.4,{A:[[-.10,-.17,.30],UP,.1],head:[.34,-.05,0]}],[6.4,{A:[[-.10,-.17,.30],UP,.1],head:[.30,0,0]}],[7.2,{}]]},
  up:{k:[[0,{}],[.8,{head:[-.46,0,0],lean:-.05}],[4,{head:[-.48,.12,0],lean:-.05}],[9,{head:[-.46,-.08,0],lean:-.05}],[10,{}]]},
  // small idles
  hips:{k:[[0,{}],[.8,{A:HIPS,shift:.03}],[5,{A:HIPS,shift:-.02,head:[0,.25,0]}],[6,{}]]},
  fold:{k:[[0,{}],[.9,{L:FOLD_L,R:FOLD_R,shift:-.03}],[6,{L:FOLD_L,R:FOLD_R,shift:-.02,head:[0,-.25,.03]}],[7,{}]]},
  behind:{k:[[0,{}],[.8,{A:[[-.09,-.43,-.17],[.2,.1,-1],.6],lean:-.03}],[6,{A:[[-.09,-.43,-.17],[.2,.1,-1],.6],lean:-.03,head:[-.05,.2,0]}],[7,{}]]},
  neck:{k:[[0,{}],[.7,{R:[[-.05,.12,-.04],[.5,.1,-1],.9],head:[.15,0,.12]}],[1.1,{R:[[-.04,.10,-.05],[.5,.1,-1],.9],head:[.17,0,.14]}],[1.6,{R:[[-.05,.13,-.04],[.5,.1,-1],.9],head:[.12,0,.10]}],[2.5,{}]]},
  stretch:{k:[[0,{}],[1.1,{A:[[.05,.46,.02],[.3,.2,-1],.8],lean:-.12,head:[-.25,0,0],mouth:.7}],[1.9,{A:[[.08,.47,-.02],[.3,.2,-1],.8],lean:-.14,head:[-.28,0,0],mouth:.8}],[3,{}]]},
  watch:{k:[[0,{}],[.6,{L:[[-.13,-.12,.25],[0,.8,-.6],.4],head:[.28,.18,0]}],[1.6,{L:[[-.13,-.12,.25],[0,.8,-.6],.4],head:[.28,.18,0]}],[2.3,{}]]},
  look:{k:[[0,{}],[.8,{head:[-.05,.6,0],twist:.15,shift:.02}],[1.9,{head:[-.05,.6,0],twist:.15,shift:.02}],[2.9,{head:[-.12,-.5,0],twist:-.12,shift:-.02}],[3.9,{head:[-.12,-.5,0],twist:-.12,shift:-.02}],[4.8,{}]]},
  shift:{k:[[0,{}],[1,{shift:.045,side:-.03,head:[0,0,.04]}],[4.5,{shift:.045,side:-.03,head:[.03,.15,.04]}],[5.5,{}]]}
}).map(([n,c])=>[n,{...c,name:n,k:c.k.map(([t,o])=>[t,pose(o)]),len:c.k[c.k.length-1][0]}]));
// what people do on their own while they stand: their work first, then idles
const WORKS=[[/seller|shopkeep|pharma|herbal|pawn|tea|cook|cart|fish|dentist|nurse/i,['counter','wipe','counter']],[/metal|plumb|hardware|locksmith|electric/i,['hammer','counter','hammer']],[/teacher|account|writer|survey|agent|rent|postal|fortune|student/i,['write','watch','write']],[/seam|tailor/i,['counter','write','stretch']],[/rubbish|watchman|pigeon/i,['sweep','sweep','behind']],[/porter|carrier/i,['stretch','hips','neck']]],IDLES=['hips','fold','behind','neck','watch','look','shift','shift','look'];
// things to hold: made once, lit like the person who holds them
const PVS=`uniform vec3 uLp[4],uLc[4],uAmb;uniform float uFogN,uFogF;varying vec3 vC;varying float vF;attribute vec3 color;
void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal),L=uAmb*(.8+.35*n.y);for(int i=0;i<4;i++){vec3 d=uLp[i]-w.xyz;float l=length(d)+1e-4,k=max(0.,1.-l*l/36.);L+=uLc[i]*k*k*(.22+.95*max(dot(n,d/l),0.));}vC=color*L;vec4 mv=viewMatrix*w;vF=clamp((length(mv.xyz)-uFogN)/(uFogF-uFogN),0.,1.);vF=1.-(1.-vF)*(1.-vF);gl_Position=projectionMatrix*mv;}`,PFS='uniform vec3 uFog;varying vec3 vC;varying float vF;void main(){gl_FragColor=vec4(mix(vC,uFog,vF),1.);}';
const PG={},propGeo=n=>PG[n]??=(()=>{const P=[],N=[],C=[],add=(g,c,m)=>{g=g.toNonIndexed();if(m)g.applyMatrix4(m);P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);const h=hex(c);for(let i=0;i<g.attributes.position.count;i++)C.push(h.x,h.y,h.z)},at=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z);
  if(n=='broom'){add(new T.CylinderGeometry(.012,.012,1.2,5),'#8a6238',at(0,-.38,0));add(new T.CylinderGeometry(.03,.10,.26,6),'#b8934e',at(0,-1.06,0))}
  if(n=='bowl'){add(new T.CylinderGeometry(.068,.036,.052,9),'#cfd6cb');add(new T.CylinderGeometry(.060,.060,.004,9),'#efe6cf',at(0,.026,0));}
  if(n=='sticks')for(const x of[-.007,.007])add(new T.CylinderGeometry(.002,.004,.22,4),'#5a3a22',at(x,-.07,0));
  if(n=='pad'){add(new T.BoxGeometry(.13,.014,.18),'#7d3a30');add(new T.BoxGeometry(.118,.006,.168),'#efe6cf',at(0,.009,0))}
  if(n=='paper'){add(new T.BoxGeometry(.19,.004,.125),'#efe3c6');add(new T.BoxGeometry(.034,.006,.028),'#b8402f',at(.065,.002,-.035))}
  if(n=='hammer'){add(new T.BoxGeometry(.022,.026,.26),'#8a6238',at(0,0,.07));add(new T.BoxGeometry(.036,.10,.040),'#565c60',at(0,-.01,.19))}
  if(n=='bell'){add(new T.CylinderGeometry(.012,.014,.10,6),'#6b3b2a',at(0,.05,0));add(new T.CylinderGeometry(.018,.052,.075,12),'#d0a048',at(0,-.035,0));add(new T.SphereGeometry(.012,6,5),'#5a3a22',at(0,-.075,0))}
  if(n=='cloth')add(new T.BoxGeometry(.17,.018,.14),'#8fa7a0');
  if(n=='box'){add(new T.BoxGeometry(.40,.30,.30),'#a5814f');add(new T.BoxGeometry(.05,.304,.304),'#6e5230')}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g})();
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),q1=new T.Quaternion(),v1=new T.Vector3(),m1=new T.Matrix4(),m2=new T.Matrix4(),[q2,qa,qb,qc]=Array.from({length:4},()=>new T.Quaternion()),[tg,v2,v3,v4,v5,v6,v7,v8,v9,v10,u1,u2,u3]=Array.from({length:13},()=>new T.Vector3());
// rest arms lie along +-X with the back of the hand up
const aim=(q,d,up,sg)=>{u1.copy(d).multiplyScalar(sg);u2.copy(up).addScaledVector(u1,-up.dot(u1)).normalize();u3.crossVectors(u1,u2);return q.setFromRotationMatrix(m2.makeBasis(u1,u2,u3))};
class Person{
  constructor(P,look){this.P=P;this.root=new T.Group();this.B={};this.rest={};this.S={spd:0,ph:Math.random(),t:Math.random()*50,turn:0,look:0,yaw:0,x:0,y:0,z:0,talk:0,sit:0,climb:0};this.f={next:1+Math.random()*3,b:-1,twice:0,mouth:0,seed:Math.random()*99,gx:0,gy:0,gt:0,lag:new T.Vector3(),lv:new T.Vector3()};
    const bones=P.d.bones.map(b=>{const o=new T.Bone();o.name=b.name;this.B[b.name]=o;return o});P.d.bones.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i])});this.bones=bones;
    const U=()=>Array.from({length:4},()=>new T.Vector3());
    this.u={map:{value:P.tex},uTint:{value:Array.from({length:7},()=>new T.Vector3(1,1,1))},uBody:{value:new T.Vector2()},uFace:{value:new T.Vector2()},uSize:{value:new T.Vector2(...P.d.size)},uLp:{value:U()},uLc:{value:U()},uMo:{value:new T.Vector4()},uLag:{value:new T.Vector3()},uGaze:{value:new T.Vector2()},uIris:{value:new T.Vector3()},uAmb:{value:new T.Vector3(.3,.3,.35)},...P.G};
    this.mat=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:this.u,side:T.DoubleSide});
    const g=new T.BufferGeometry();for(const k in P.attr)g.setAttribute(k,P.attr[k]);g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(P.nv*3),3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(P.nv*3),3));g.setAttribute('mo',new T.BufferAttribute(new Int8Array(P.nv*4),4,true));g.setAttribute('ao',new T.BufferAttribute(new Uint8Array(P.nv).fill(255),1,true));this.g=g;
    this.mesh=new T.SkinnedMesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.add(bones[0]);this.root.add(this.mesh);this.set(look)}
  set(l){for(const k in DEF)if(l[k]==null)l[k]=DEF[k];l.sex=l.sex>=.5?1:0;l.build=clamp(Math.round(l.build),0,3);{const F=OPT.faces[l.sex];if(!F.includes(l.face))l.face=F[(abs(floor(l.face))||0)%4]}l.eyes=clamp(floor(l.eyes)||0,0,OPT.eyes.length-1);this.look=l;const D=this.P.d,A=this.g.attributes,p=A.position.array,n=A.normal.array,mo=A.mo.array,ao=A.ao.array,bi=l.sex*4+l.build,put=(ix,b)=>{for(let k=0;k<ix.length;k++)for(let c=0;c<3;c++){p[ix[k]*3+c]=b.p[k*3+c]*1e-4;n[ix[k]*3+c]=b.n[k*3+c]/127}};
    put(D.same,D.sexes[l.sex]);put(D.own,D.builds[bi]);ao.set(D.sexes[l.sex].a);
    if(l.muscle>0)this.bulk(l.muscle,p);
    // hats press the hair flat, then hair and hats take on the proportions of this head
    if(l.hat)this.press(l.hat,p);const F=D.faces,f=F.list[l.face],h0=F.first*3;this.fit(f.w,p);for(let i=0;i<f.p.length;i++){p[h0+i]+=f.p[i]*F.step;n[h0+i]=f.n[i]/127;mo[F.first*4+floor(i/3)*4+i%3]=f.m[i]}ao.set(f.a,F.first);
    D.bones.forEach((b,i)=>{const r=new T.Vector3();r.fromArray(D.builds[bi].j,i*3);if(l.muscle>0&&/^(arm|fore|hand)/.test(b.name))r.x+=Math.sign(r.x)*l.muscle*7*.00212379;this.rest[b.name]=r});
    D.bones.forEach((b,i)=>{this.bones[i].position.copy(this.rest[b.name]);if(b.parent>=0)this.bones[i].position.sub(this.rest[D.bones[b.parent].name]);this.bones[i].quaternion.identity()});
    this.root.scale.setScalar(1);const sv=[this.root.position.clone(),this.root.quaternion.clone()];this.root.position.set(0,0,0);this.root.quaternion.identity();this.root.updateMatrixWorld(true);this.mesh.bind(new T.Skeleton(this.bones),new T.Matrix4());this.root.position.copy(sv[0]);this.root.quaternion.copy(sv[1]);this.root.scale.setScalar(l.height);
    this.u.uBody.value.set(bi%4*D.tile[0],floor(bi/4)*D.tile[1]);this.u.uFace.value.set(F.x+l.face%F.cols*F.w,F.y+floor(l.face/F.cols)*F.w);this.u.uIris.value.copy(hex(OPT.eyes[l.eyes])).multiplyScalar(1.7);
    const t=this.u.uTint.value,c=(s,h,k=1.06)=>t[s].copy(hex(h)).multiplyScalar(k);c(0,OPT.skin[l.skin],1.26);{const k=(t[0].x+t[0].y+t[0].z)/3;t[0].lerp(v1.set(k,k,k),.2)}c(1,OPT.cloth[l.shirt]);c(2,OPT.cloth[l.pants]);c(3,OPT.hairC[l.hairC],[5,6].includes(l.hairC)?.98:1.4);t[3].addScalar(.035);c(4,OPT.cloth[l.shoes]);c(5,OPT.cloth[l.outerC]);c(6,OPT.cloth[l.hatC]);
    // limbs that are fully covered are left out
    const long=l.outer==1||l.outer==2||l.sleeves,cv=[],gs=['base','head','pelvis',['shorts','trousers','skirt'][l.legs],...(l.legs==2?['shorts']:[]),l.top?'bshirt':'shirt'];if(!long)gs.push('arm');if(l.legs!=1)gs.push('leg');if(![3,4,11].includes(l.hair)&&!(l.hair==5&&!l.hat)&&l.hat!=4)gs.push('ears');if(l.outer)cv.push(['','jacket','coat','vest','apron'][l.outer]);if(l.outer==1||l.outer==2)gs.push('jsleeves');else gs.push(l.sleeves?'sleeves':'ssleeve');gs.push(...[['feet'],['shoes'],['feet','sandals']][l.feet]);if(l.beard&&!l.sex)gs.push('beard');
    let h=l.hair;if(l.hat&&[5,6,8].includes(h))h=1;if(HG[h])cv.push(HG[h]);if(l.hat)cv.push(HATS[l.hat]);gs.push(...cv);if(l.legs==2)cv.push('skirt');
    for(const c of cv){const[ix,a]=D.cover[c]||[[],[]];for(let i=0;i<ix.length;i++)ao[ix[i]]=ao[ix[i]]*a[i]/255}
    for(const k of['position','normal','mo','ao'])A[k].needsUpdate=true;this.g.setIndex(gs.flatMap(k=>D.groups[k]));this.tris=this.g.index.count/3}
  // bigger shoulders, arms, chest and thighs, on the skin and on whatever is worn over it
  bulk(k,p){const U=.00212379,E=(a,c,w)=>Math.exp(-(((a-c)/w)**2));for(const i of this.P.d.own){const j=i*3,x=p[j]/U,u=abs(x),y=1010-p[j+1]/U,s=440-p[j+2]/U;let X=u,Y=y,S=s;
      if(y>300&&y<590){const a=ss(52,74,u)*(1-ss(395,425,y)),g=k*a*(.46*E(u,152,40)+.40*E(u,92,26)+.30*E(u,228,28)),b=1-a;Y=347+(y-347)*(1+g);S=446+(s-446)*(1+g);const m=lerp(1-ss(440,560,y),1,a)*ss(300,330,y);X=u+k*7*min(1,u/60)*m;S+=b*k*(s<446?-6.5:3.5)*E(y,385,48)*ss(0,20,abs(s-446))}
      else if(y<=300)X=u*(1+.10*k*ss(262,296,y)*(u<60?1:0));else if(y<790){const q=k*.10*E(y,680,60);X=u+(u-46)*q;S=448+(s-448)*(1+q)}
      p[j]=x<0?-X*U:X*U;p[j+1]=(1010-Y)*U;p[j+2]=(440-S)*U}}
  fit([w,h,d],p){const D=this.P.d,[ox,oy,oz]=D.hair.o;for(const i of D.warp){const j=i*3,m=ss(675,724,p[j+1]/.00212379);p[j]*=1+w*m;if(p[j+1]>oy)p[j+1]=oy+(p[j+1]-oy)*(1+h);p[j+2]=oz+(p[j+2]-oz)*(1+d*m)}}
  // hats flatten the hair beneath them
  press(hat,p){const H=this.P.d.hair,[ox,oy,oz]=H.o,flat=hat==1?6:3.5;for(let i=0;i<H.lift.length;i++){const j=(H.first+i)*3,x=p[j]-ox,y=p[j+1]-oy,z=p[j+2]-oz,L=H.lift[i]/4;if(L<=flat||L>40)continue;const brim=hat==1?.03:hat==4?lerp(.052,-.062,ss(.06,-.08,z)):lerp(.035,.002,ss(.08,-.08,z)),k=ss(brim-.03,brim-.002,y);if(k>0){const q=1-k*(L-flat)*.0021239/hypot(x,y,z);p[j]=ox+x*q;p[j+1]=oy+y*q;p[j+2]=oz+z*q}}}
  light(city,room){const s=this.S,p=this.root.position,a=city.near(p.x,p.z).filter(l=>l.room===room).map(l=>[l,(l.c[0]+l.c[1]+l.c[2])*max(0,1-((l.p[0]-p.x)**2+(l.p[1]-p.y-1.2)**2+(l.p[2]-p.z)**2)/36)**2]).filter(q=>q[1]>0).sort((a,b)=>b[1]-a[1]);
    const am=city.ambient(p.x,p.y+1.5,p.z,room);this.u.uAmb.value.lerp(v1.set(am[0]*1.5+.07,am[1]*1.5+.06,am[2]*1.45+.07),this.lit?.12:1);
    for(let i=0;i<4;i++){const L=a[i],P=this.u.uLp.value[i],C=this.u.uLc.value[i];if(L){P.fromArray(L[0].p);C.fromArray(L[0].c);const g=(C.x+C.y+C.z)/3;C.lerp(v1.set(g,g,g),.38).multiplyScalar(.82)}else C.set(0,0,0)}this.lit=true}
  // blinking, glances, speech, breath, and cloth that lags behind the body: a few uniforms, no geometry work
  live(dt,v){const S=this.S,f=this.f,M=this.u.uMo.value,t=S.t+f.seed;f.next-=dt;if(f.b<0&&f.next<0){f.b=0;if(f.twice)f.twice=0;else f.twice=Math.random()<.18?1:0}
    let bl=0;if(f.b>=0){f.b+=dt;const q=f.b;bl=q<.07?q/.07:q<.11?1:max(0,1-(q-.11)/.13);if(q>.24){f.b=-1;f.next=f.twice?.09:1.4+Math.random()*4.2}}
    if((f.gt-=dt)<0){f.gt=.7+Math.random()*2.6;const c=S.talk>.3?.5:1;f.gx=(Math.random()*2-1)*2.4*c;f.gy=(Math.random()*2-1)*.8*c}const g=this.u.uGaze.value,e=min(1,dt*26);g.x+=(f.gx-g.x)*e;g.y+=(f.gy-g.y)*e;
    // syllables come in short phrases with pauses
    const talk=S.talk||0,syl=abs(sin(t*9.1)+.55*sin(t*14.7+1)+.3*sin(t*5.3))*.62,phr=ss(-.55,-.2,sin(t*1.9)+.5*sin(t*.83)),want=max(talk>.02?talk*min(1,syl)*phr:0,this.a?this.a.v[33]*(.55+.45*abs(sin(t*8))):0);f.mouth+=(want-f.mouth)*min(1,dt*22);
    M.set(max(bl,.06+.05*sin(t*.3)),f.mouth,.0042*(1+min(1.4,v*.35))*sin(S.t*1.7+.3),.004*min(1,v)*sin(S.t*7));
    const c=2*PI*S.ph,mv=ss(0,.6,v),L=f.lag,V=f.lv,tz=-min(.075,v*.030)+.014*mv*cos(2*c),tx=.024*mv*sin(c+.9)-clamp(S.turn,-1,1)*.03,ty=.008*mv*cos(2*c-.8);if(dt>0){const h=min(dt,.04);V.x+=((tx-L.x)*120-V.x*13)*h;V.y+=((ty-L.y)*140-V.y*14)*h;V.z+=((tz-L.z)*110-V.z*12)*h;L.addScaledVector(V,h)}this.u.uLag.value.copy(L)}
  foot(p,A,duty,lift,run){p-=floor(p);if(p<duty){const t=p/duty;return{z:lerp(A,-A,t),y:0,pitch:-.34*(1-ss(0,.18,t))*(1-run)+(.62+.2*run)*ss(.58,1,t)}}
    const t=(p-duty)/(1-duty),e=t*t*(3-2*t);return{z:lerp(-A,A,e),y:lift*sin(PI*Math.pow(t,.8)),pitch:lerp(.62+.35*run,-.34*(1-run),ss(0,.85,t))}}
  // start a clip by name; play(null) ends it. Returns its length in seconds, or 0. Walking ends it too, unless the clip allows that. Set hold=true before a solo to keep its balance until hold=false
  play(name,loop){const c=CLIPS[name];if(!c){if(this.c)this.end();return 0}this.start(c,loop??!!c.loop);return c.len}
  start(c,loop,auto){const a=this.a??={v:new Float32Array(NC),f:new Float32Array(NC),b:1};a.f.set(a.v);a.f[CH.spin]=((a.f[CH.spin]+PI)%TAU+TAU)%TAU-PI;a.b=0;a.d=c.k[0][1][6]||c.k[0][1][14]?.75:.35;this.c={c,t:0,loop,auto}}
  end(){const a=this.a;if(a){a.f.set(a.v);a.f[CH.spin]=((a.f[CH.spin]+PI)%TAU+TAU)%TAU-PI;a.b=0;a.d=.5}this.c=null}
  // moves the clip on and leaves the mixed pose in this.a.v; null when there is nothing to add
  act(dt,v){const S=this.S;let c=this.c;
    if(c&&((v>.15&&!c.c.walk)||(c.auto&&(S.talk>.15||S.climb||S.sit>.1)))){this.end();c=null}
    // left alone and standing still, people find something to do
    if(!c&&this.auto!==false){if(v>.05||S.talk>.05||S.sit>.05||S.climb||S.tp)this.rest_=1.5+Math.random()*4;else if((this.rest_=(this.rest_??Math.random()*6)-dt)<0){const w=this.job&&(this.work_??=(WORKS.find(q=>q[0].test(this.job))||[0,0])[1]),n=w&&Math.random()<.62?w:IDLES,k=CLIPS[n[floor(Math.random()*n.length)]];this.start(k,false,true);if(k.loop)this.c.n=2+floor(Math.random()*4);c=this.c;this.rest_=2+Math.random()*7}}
    const a=this.a;if(!a)return null;const o=a.v;
    if(c){if(!(this.hold&&c.c.hold&&c.t+dt>=c.c.hold))c.t+=dt;else c.t=max(c.t,min(c.c.hold,c.t+dt));if(c.t>=c.c.len){if(c.loop||--c.n>0)c.t%=c.c.len;else{this.end();c=null}}}
    if(c){const k=c.c.k;let i=1;while(i<k.length-1&&k[i][0]<c.t)i++;const p=k[i-1],q=k[i],t=ss(0,1,(c.t-p[0])/(q[0]-p[0]));for(let j=0;j<NC;j++)o[j]=p[1][j]+(q[1][j]-p[1][j])*(j==CH.spin?(c.t-p[0])/(q[0]-p[0]):t);
      // an arm that is only coming or going keeps the target of the other key
      for(const w of[6,14]){const A=p[1][w],Z_=q[1][w];if(A!=Z_)for(let j=w-6;j<w;j++)o[j]=(A?p:q)[1][j]}if(p[1][30]!=q[1][30])for(let j=27;j<30;j++)o[j]=(p[1][30]?p:q)[1][j]}else o.fill(0);
    if(a.b<1){a.b=min(1,a.b+dt/a.d);const b=ss(0,1,a.b);for(let j=0;j<NC;j++)o[j]=a.f[j]+(o[j]-a.f[j])*b;for(const w of[6,14,30])if(!c||!c.c.k.some(k=>k[1][w]))for(let j=w==30?27:w-6;j<(w==30?30:w);j++)o[j]=a.f[j];if(a.b>=1&&!c){this.a=null;if(this.pm)this.pm.visible=false;return null}}
    return o}
  update(dt){const{B,S,rest,look:l}=this;S.t+=dt;const hs=l.height,v=S.spd/hs;this.live(dt,v);const ac=S.tp?null:this.act(dt,v),low=ac?1-ss(0,.4,v):0,rel=ac?ac[26]*low:0,tn=ac?ac[25]*low:0,fr=ac?ac[30]*low:0;B.hips.position.copy(rest.hips);
    if(S.tp){for(const k in B)B[k].quaternion.identity();return this.place()}
    const mv=ss(0,.5,v),run=ss(1.8,3.3,v),duty=lerp(.61,.38,run),per=lerp(lerp(1.2,.98,ss(.3,1.4,v)),.64,run)*(1-.28*abs(S.climb||0));if(v>.02)S.ph=(S.ph+dt/per)%1;
    const sit=max(S.sit||0,ac?ac[24]*low:0),talk=S.talk||0,cl=clamp(S.climb||0,-1,1)*(1-sit),cu=max(0,cl),cd=max(0,-cl);
    const A=v*duty*per/2,c=2*PI*S.ph,br=sin(S.t*1.7),fem=l.sex,hv=l.build/3;
    B.hips.position.y+=mv*lerp(-.024-.014*cos(2*c-.5),-.055-.035*cos(2*c-1),run)-(1-mv)*(.008+.002*br);B.hips.position.x+=mv*(1-run*.5)*(.016+.008*hv)*sin(c+.5)+(1-mv)*.014*sin(S.t*.5);
    if(ac){B.hips.position.y+=.012*tn+.074*rel-ac[22]*low;B.hips.position.x+=ac[23]*low}if(cl)B.hips.position.y-=(.02*cu+.045*cd)*mv;if(sit)B.hips.position.lerp(v1.set(rest.hips.x,.44/hs+.082+.02*hv+(rest.hips.y-rest.thighL.y),rest.hips.z-.02),sit);
    const lean=(.035+.15*run)*mv+.17*cu-.03*cd,hy=-.12*mv*cos(c),hr=(.024+.042*fem)*mv*sin(c+.4)+(1-mv)*.02*sin(S.t*.5);
    B.hips.rotation.set(lean*.35,hy,hr);B.spine.rotation.set(lean*.35,-hy*.8,-hr*.9-S.turn*.05);B.chest.rotation.set(lean*.3+.012*br,-hy*(1.35-.35*fem),-hr*.4+(1-fem)*.018*mv*sin(c+.4));B.neck.rotation.set(-lean*.4,hy*.5+S.look*.35,0);
    B.head.rotation.set(-lean*.5+.02*br+mv*.015*cos(2*c),hy*.4+S.turn*.3+S.look*.55+(1-mv)*(1-abs(S.look))*.22*sin(S.t*.37)*ss(.2,.8,sin(S.t*.21)),0);
    if(talk){const n=sin(S.t*2.3)*sin(S.t*.9+1);B.head.rotation.x+=talk*(.035+.075*n*max(0,sin(S.t*3.7)));B.head.rotation.z+=talk*.05*sin(S.t*1.3);B.chest.rotation.y+=talk*.05*sin(S.t*1.1)}
    if(cl){B.head.rotation.x+=.20*cd-.10*cu}if(sit){B.spine.rotation.x+=.05*sit;B.hips.rotation.x-=.06*sit}
    if(ac){const q=ac[34]*.022*sin(S.t*23);B.hips.rotation.x+=ac[16]*.42*low;B.spine.rotation.x+=ac[16]*(.32+.42*(1-low))+q;B.chest.rotation.x+=ac[16]*.26;B.spine.rotation.y+=ac[17]*.45;B.chest.rotation.y+=ac[17]*.55;B.spine.rotation.z+=ac[18];B.neck.rotation.x+=ac[19]*.35;B.head.rotation.x+=ac[19]*.65+q;B.head.rotation.y=B.head.rotation.y*(1-min(1,abs(ac[20])*3+tn))+ac[20];B.head.rotation.z+=ac[21]}
    B.hips.updateMatrix();const inv=m1.copy(B.hips.matrix).invert();
    for(const[s,sg,o]of[['L',1,0],['R',-1,.5]]){const f=this.foot(S.ph+o,A,duty,lerp(.075,.2,run)*mv+(.11*cu*(l.legs==2?.35:1)+.035*cd)*mv,run),rf=rest['foot'+s],rt=rest['thigh'+s],rs=rest['shin'+s],pt=f.pitch*mv*(1-.65*abs(cl))*(1-sit)+.62*rel*(1-(sg<0?fr:0)),pz=pt>0?.135:-.045,lx=sg*(lerp(1,.74,tn)+.42*rel*tn)*(1-.35*fr)*(lerp(.118-.036*fem,.070-.022*fem,mv)+hv*.015+(l.legs==2?-.035:.03)*sit),bz=lerp(rf.z+f.z*mv+(1-mv)*sg*.03+.01,rest.thighL.z+.36+sg*.02,sit),h=rf.y-.02,sy=.62*cl*f.z*mv;
      const fre=sg<0?fr:0,an=v2.set(lx,.02+f.y*(1-sit)+sy+h*cos(pt)+pz*sin(pt),bz+pz+h*sin(pt)-pz*cos(pt));if(fre)an.lerp(v3.set(ac[27]+rt.x,ac[28],ac[29]),fre);an.applyMatrix4(inv);const d=an.sub(B['thigh'+s].position),a=v1.copy(rs).sub(rt),ay=a.y,az=a.z,ax=a.x,b=v1.copy(rf).sub(rs),l1=hypot(ay,az),l2=hypot(b.y,b.z),ox=ax+b.x,by=b.y,bz2=b.z;
      const roll=atan2(d.x-ox,-d.y),yy=-hypot(d.y,d.x-ox),L=min(hypot(yy,d.z),(l1+l2)*.9985),dir=atan2(d.z,-yy),a1=acos(clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1)),k=acos(clamp((l1*l1+l2*l2-L*L)/(2*l1*l2),-1,1)),th=atan2(az,-ay)-(dir+a1),sh=atan2(bz2,-by)-(dir+a1-(PI-k));
      B['thigh'+s].quaternion.setFromAxisAngle(Z,roll).multiply(q1.setFromAxisAngle(X,th));if(tn)B['thigh'+s].quaternion.premultiply(q1.setFromAxisAngle(v3.copy(d).normalize(),-sg*(.86-.30*rel)*tn*(1-fre)));B['shin'+s].quaternion.setFromAxisAngle(X,sh-th);B['foot'+s].quaternion.setFromAxisAngle(X,lerp(pt,fre?ac[31]:0,fre)-sh-B.hips.rotation.x);
      const sw=cos(c+o*2*PI),am=lerp(.40,.85,run)*mv*ss(0,1.2,v),dn=1.375+.045*fem-.12*hv-.08*run-(l.outer?.07:0)+.012*br;
      B['arm'+s].quaternion.setFromAxisAngle(X,sw*am+.04+.1*run).multiply(q1.setFromAxisAngle(Z,-sg*dn));B['fore'+s].quaternion.setFromAxisAngle(Y,-sg*(.2+mv*.12+run*1.1-sw*.16*mv)).multiply(q1.setFromAxisAngle(Z,sg*.05));B['hand'+s].quaternion.setFromAxisAngle(Z,-sg*.08).multiply(q1.setFromAxisAngle(X,-.1));if(sit||talk)this.reach(s,sg,sit,talk,hv);if(ac&&ac[sg>0?6:14]>.001)this.put(s,sg,ac)}
    this.gear(ac);
    this.place()}
  // where the shoulder is now, in the space of the feet; qa gets the turn of the chest
  shoulder(s,o){const{B,rest}=this;qa.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion);return o.copy(rest['arm'+s]).sub(rest.chest).applyQuaternion(qa).add(v3.copy(rest.chest).sub(rest.spine).applyQuaternion(q1.copy(B.hips.quaternion).multiply(B.spine.quaternion))).add(v1.copy(rest.spine).sub(rest.hips).applyQuaternion(B.hips.quaternion)).add(B.hips.position)}
  // a hand to its place in a clip. The elbow hangs, or lifts outwards when the pose says so
  put(s,sg,o){const{B,rest}=this,i=sg>0?0:8,k=o[i+6],w=ss(0,.35,k),up=o[i+7]*k,sh=this.shoulder(s,v2),a=rest['fore'+s].distanceTo(rest['arm'+s]),b=rest['hand'+s].distanceTo(rest['fore'+s])+.02,bulk=(this.look.build==2?.012:this.look.build==3?.02:0)+.03*(this.look.muscle||0);
    const d=v5.set(sg*o[i],o[i+1],o[i+2]+bulk*(o[i+2]>.1?1:0)).applyQuaternion(qa),bk=this._k??=new T.Vector3();
    // the hand travels from where the arm hangs to its mark, so the arm never swings through the body
    if(k<.999){qb.copy(qa).multiply(B['arm'+s].quaternion);qc.copy(qb).multiply(B['fore'+s].quaternion);v6.set(sg*a,0,0).applyQuaternion(qb).add(v7.set(sg*b,0,0).applyQuaternion(qc));d.lerp(v6,1-k);bk.set(0,1,0).applyQuaternion(qc)}
    const L=clamp(d.length(),.16,(a+b)*.992);d.normalize();const ca=clamp((a*a+L*L-b*b)/(2*a*L),-1,1),pole=v6.set(sg*lerp(.45,1,up),lerp(-1,.05,up),lerp(-.35,-.25,up)).applyQuaternion(qa);pole.addScaledVector(d,-pole.dot(d)).normalize();
    const e=v7.copy(d).multiplyScalar(a*ca).addScaledVector(pole,a*Math.sqrt(1-ca*ca)),f=v8.copy(d).multiplyScalar(L).sub(e).normalize();(this.hp??={L:new T.Vector3(),R:new T.Vector3()})[s].copy(sh).addScaledVector(d,L).addScaledVector(f,.07);e.normalize();
    // qb: upper arm, turned so that the elbow bends as a hinge; qc: forearm, turned so that the back of the hand faces as asked; a little of that turn is left to the wrist
    v10.set(sg*.8,.5,-.3).applyQuaternion(qa).multiplyScalar(.12).addScaledVector(v3.crossVectors(e,f),-sg);aim(qb,e,v10,sg);v9.set(sg*o[i+3],o[i+4],o[i+5]).normalize().applyQuaternion(qa);if(k<.999)v9.lerp(bk,1-k);aim(qc,f,v9,sg);q2.copy(qa).invert().multiply(qb);B['arm'+s].quaternion.slerp(q2,w);q2.copy(qb).invert().multiply(qc);B['fore'+s].quaternion.slerp(q2,w);B['hand'+s].quaternion.slerp(q2.setFromAxisAngle(Z,sg*.10),w)}
  // the thing in the hands follows them
  gear(o){const n=this.c?.c.prop,m=this.pm;if(!o||!n&&!m?.visible)return;if(n&&(!m||m.name!=n)){if(m)this.root.remove(m);this.pmat??=new T.ShaderMaterial({vertexShader:PVS,fragmentShader:PFS,uniforms:this.u,side:T.DoubleSide});const q=this.pm=new T.Mesh(propGeo(n),this.pmat);q.name=n;q.frustumCulled=false;if(n=='bowl'){const k=new T.Mesh(propGeo('sticks'),this.pmat);k.frustumCulled=false;q.add(k)}this.root.add(q)}
    const q=this.pm,h=this.hp,a=q.name=='hammer'||q.name=='cloth'||q.name=='bell'?o[14]:min(o[6],o[14]);q.visible=!!n&&a>.55&&!!h;if(!q.visible)return;if(q.name=='box'){q.position.copy(h.L).lerp(h.R,.5);q.position.y+=.02;q.quaternion.copy(qa).slerp(q2.identity(),.6)}else if(q.name=='bowl'){q.position.copy(h.L);q.position.y+=.045;q.quaternion.identity();const k=q.children[0],u=ss(.1,.28,h.R.y-h.L.y);k.position.copy(h.R).sub(q.position);k.quaternion.setFromUnitVectors(Y,v1.set(-.62,.66-.45*u,.1+.55*u).normalize())}
    else if(q.name=='bell'){q.position.copy(h.R);q.quaternion.setFromAxisAngle(Z,clamp((h.R.x+.2)*3.2,-.7,.7))}else if(q.name=='pad'||q.name=='paper'){q.position.copy(h.L);q.position.y+=.035;q.quaternion.setFromAxisAngle(X,.35)}else if(q.name=='cloth'){q.position.copy(h.R);q.position.y-=.03;q.quaternion.copy(qa).slerp(q2.identity(),.7)}
    else if(q.name=='hammer'){q.position.copy(h.R);q.quaternion.setFromAxisAngle(X,.25-clamp((h.R.y-h.L.y)*3.6,-.1,1.25))}
    else{const d=v1.copy(h.R).sub(h.L).normalize();q.position.copy(h.R);q.quaternion.setFromUnitVectors(Y,d);q.scale.y=clamp(h.R.y/max(.3,d.y)/1.19,.7,1.3)}}
  // hands on the lap, or up and moving while speaking
  reach(s,sg,sit,talk,hv){const{B,S,rest}=this,up=sg>0?.5+.5*sin(S.t*.83):.5+.5*sin(S.t*.61+2.2),g=talk*ss(.25,.7,up),k=max(sit,g);if(k<.001)return;
    qa.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion);const sh=v2.copy(rest['arm'+s]).sub(rest.chest).applyQuaternion(qa),ch=v3.copy(rest.chest).sub(rest.spine).applyQuaternion(q1.copy(B.hips.quaternion).multiply(B.spine.quaternion)).add(v1.copy(rest.spine).sub(rest.hips).applyQuaternion(B.hips.quaternion)).add(B.hips.position);sh.add(ch);
    const t=S.t+(sg>0?0:1.7),hp=B.hips.position,lap=tg.set(sg*(.095+.02*hv),hp.y+.105+.02*hv,hp.z+.25),tk=v4.set(sg*(.155+.04*hv+.035*sin(t*2.1)),sh.y-.27+.05*sin(t*2.9)+.03*sin(t*1.3),sh.z+.33+.03*hv+.03*cos(t*1.9));lap.lerp(tk,sit>0?g*(sit)+(1-sit):1);
    const a=rest['fore'+s].distanceTo(rest['arm'+s]),b=rest['hand'+s].distanceTo(rest['fore'+s])+.03,d=v5.copy(lap).sub(sh),L=min(d.length(),(a+b)*.995);d.normalize();const ca=clamp((a*a+L*L-b*b)/(2*a*L),-1,1),pole=v6.set(sg*lerp(.75+.25*hv,.35+.25*hv,g),-.8,-.5);pole.addScaledVector(d,-pole.dot(d)).normalize();
    const e=v7.copy(d).multiplyScalar(a*ca).addScaledVector(pole,a*Math.sqrt(1-ca*ca)),f=v8.copy(d).multiplyScalar(L).sub(e).normalize();e.normalize();
    // palms face down on the lap and inward in the air
    const pal=v9.set(sg*(.25+.7*g),lerp(1,.45,g),.15*g);aim(qb,e,v10.set(sg*.8,.5,-.3),sg);aim(qc,f,pal,sg);const ia=qa.invert();q2.copy(ia).multiply(qb);B['arm'+s].quaternion.slerp(q2,k);q2.copy(qb).invert().multiply(qc);B['fore'+s].quaternion.slerp(q2,k);
    B['hand'+s].quaternion.slerp(q2.setFromAxisAngle(Z,sg*(-.10*(1-g)+g*(.12+.18*sin(t*2.9+.6)))),k)}
  place(){this.root.position.set(this.S.x,this.S.y||0,this.S.z);this.root.rotation.y=this.S.yaw+(this.a?this.a.v[CH.spin]:0)}
  dispose(){this.g.dispose();this.mat.dispose();this.pmat?.dispose()}
}
