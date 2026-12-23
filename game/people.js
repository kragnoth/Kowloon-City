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
// dance clips for play(name): steps of [arms, up on the toes, turning, seconds]
const ARMS={first:[[.50,-.80,.30],[-.40,-.52,.62],[.8,.2,-.4],[.75,.25,.6]],second:[[.93,-.20,.28],[.86,-.05,.48],[0,1,0],[.1,.9,-.2]],over:[[.50,.84,.20],[-.46,.88,.10],[.8,-.4,-.3],[.85,.45,-.1]]};
export const CLIPS={first:[['first',0,0,4]],overhead:[['over',1,0,4]],turn:[['over',1,1,6]],ballet:[['first',0,0,2.8],['second',0,0,2.6],['over',1,0,2.6],['over',1,1,6.6],['second',0,0,2.8]]};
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
    const talk=S.talk||0,syl=abs(sin(t*9.1)+.55*sin(t*14.7+1)+.3*sin(t*5.3))*.62,phr=ss(-.55,-.2,sin(t*1.9)+.5*sin(t*.83)),want=talk>.02?talk*min(1,syl)*phr:0;f.mouth+=(want-f.mouth)*min(1,dt*22);
    M.set(max(bl,.06+.05*sin(t*.3)),f.mouth,.0042*(1+min(1.4,v*.35))*sin(S.t*1.7+.3),.004*min(1,v)*sin(S.t*7));
    const c=2*PI*S.ph,mv=ss(0,.6,v),L=f.lag,V=f.lv,tz=-min(.075,v*.030)+.014*mv*cos(2*c),tx=.024*mv*sin(c+.9)-clamp(S.turn,-1,1)*.03,ty=.008*mv*cos(2*c-.8);if(dt>0){const h=min(dt,.04);V.x+=((tx-L.x)*120-V.x*13)*h;V.y+=((ty-L.y)*140-V.y*14)*h;V.z+=((tz-L.z)*110-V.z*12)*h;L.addScaledVector(V,h)}this.u.uLag.value.copy(L)}
  foot(p,A,duty,lift,run){p-=floor(p);if(p<duty){const t=p/duty;return{z:lerp(A,-A,t),y:0,pitch:-.34*(1-ss(0,.18,t))*(1-run)+(.62+.2*run)*ss(.58,1,t)}}
    const t=(p-duty)/(1-duty),e=t*t*(3-2*t);return{z:lerp(-A,A,e),y:lift*sin(PI*Math.pow(t,.8)),pitch:lerp(.62+.35*run,-.34*(1-run),ss(0,.85,t))}}
  // start a clip by name; play(null) ends it. Walking also ends it
  play(name,loop=true){this.c=CLIPS[name]?{n:CLIPS[name],i:0,t:0,loop}:null;if(!this.cv&&this.c)this.cv={w:0,rel:0,spd:0,ang:0,a:ARMS.first.map(v=>new T.Vector3(...v))}}
  dance(dt){const v=this.cv;if(!v)return;let c=this.c;if(c&&this.S.spd>.15)c=this.c=null;const s=c&&c.n[c.i];if(s&&(c.t+=dt)>s[3]){c.t=0;if(++c.i>=c.n.length){c.i=0;if(!c.loop)this.c=null}}const e=k=>1-Math.exp(-dt*k);v.w+=((s?1:0)-v.w)*e(3);v.rel+=((s?s[1]:0)-v.rel)*e(3);v.spd+=((s?s[2]:0)*1.25-v.spd)*e(2);v.ang+=v.spd*dt;if(!s||!s[2]){const g=Math.round(v.ang/(2*PI)+.12)*2*PI;v.ang+=(g-v.ang)*e(1.6)}if(s)ARMS[s[0]].forEach((a,i)=>v.a[i].lerp(v1.set(...a),e(2.4)));if(!s&&v.w<.004)this.cv=null}
  update(dt){const{B,S,rest,look:l}=this;S.t+=dt;const hs=l.height,v=S.spd/hs;this.live(dt,v);this.dance(dt);const cv=this.cv,cw=cv?ss(0,1,cv.w):0,rel=cv?cv.rel*cw:0;B.hips.position.copy(rest.hips);
    if(S.tp){for(const k in B)B[k].quaternion.identity();return this.place()}
    const mv=ss(0,.5,v),run=ss(1.8,3.3,v),duty=lerp(.61,.38,run),per=lerp(lerp(1.2,.98,ss(.3,1.4,v)),.64,run)*(1-.28*abs(S.climb||0));if(v>.02)S.ph=(S.ph+dt/per)%1;
    const sit=S.sit||0,talk=S.talk||0,cl=clamp(S.climb||0,-1,1)*(1-sit),cu=max(0,cl),cd=max(0,-cl);
    const A=v*duty*per/2,c=2*PI*S.ph,br=sin(S.t*1.7),fem=l.sex,hv=l.build/3;
    B.hips.position.y+=mv*lerp(-.024-.014*cos(2*c-.5),-.055-.035*cos(2*c-1),run)-(1-mv)*(.008+.002*br);B.hips.position.x+=mv*(1-run*.5)*(.016+.008*hv)*sin(c+.5)+(1-mv)*.014*sin(S.t*.5);
    if(cw)B.hips.position.y+=.012*cw+.074*rel;if(cl)B.hips.position.y-=(.02*cu+.045*cd)*mv;if(sit)B.hips.position.lerp(v1.set(rest.hips.x,.44/hs+.082+.02*hv+(rest.hips.y-rest.thighL.y),rest.hips.z-.02),sit);
    const lean=(.035+.15*run)*mv+.17*cu-.03*cd,hy=-.12*mv*cos(c),hr=(.024+.042*fem)*mv*sin(c+.4)+(1-mv)*.02*sin(S.t*.5);
    B.hips.rotation.set(lean*.35,hy,hr);B.spine.rotation.set(lean*.35,-hy*.8,-hr*.9-S.turn*.05);B.chest.rotation.set(lean*.3+.012*br,-hy*(1.35-.35*fem),-hr*.4+(1-fem)*.018*mv*sin(c+.4));B.neck.rotation.set(-lean*.4,hy*.5+S.look*.35,0);
    B.head.rotation.set(-lean*.5+.02*br+mv*.015*cos(2*c),hy*.4+S.turn*.3+S.look*.55+(1-mv)*(1-abs(S.look))*.22*sin(S.t*.37)*ss(.2,.8,sin(S.t*.21)),0);
    if(talk){const n=sin(S.t*2.3)*sin(S.t*.9+1);B.head.rotation.x+=talk*(.035+.075*n*max(0,sin(S.t*3.7)));B.head.rotation.z+=talk*.05*sin(S.t*1.3);B.chest.rotation.y+=talk*.05*sin(S.t*1.1)}
    if(cl){B.head.rotation.x+=.20*cd-.10*cu}if(sit){B.spine.rotation.x+=.05*sit;B.hips.rotation.x-=.06*sit}
    B.hips.updateMatrix();const inv=m1.copy(B.hips.matrix).invert();
    for(const[s,sg,o]of[['L',1,0],['R',-1,.5]]){const f=this.foot(S.ph+o,A,duty,lerp(.075,.2,run)*mv+(.11*cu*(l.legs==2?.35:1)+.035*cd)*mv,run),rf=rest['foot'+s],rt=rest['thigh'+s],rs=rest['shin'+s],pt=f.pitch*mv*(1-.65*abs(cl))*(1-sit)+.62*rel,pz=pt>0?.135:-.045,lx=sg*(lerp(1,.74,cw)+.42*rel)*(lerp(.118-.036*fem,.070-.022*fem,mv)+hv*.015+(l.legs==2?-.035:.03)*sit),bz=lerp(rf.z+f.z*mv+(1-mv)*sg*.03+.01,rest.thighL.z+.36+sg*.02,sit),h=rf.y-.02,sy=.62*cl*f.z*mv;
      const an=new T.Vector3(lx,.02+f.y*(1-sit)+sy+h*cos(pt)+pz*sin(pt),bz+pz+h*sin(pt)-pz*cos(pt)).applyMatrix4(inv),d=an.sub(B['thigh'+s].position),a=v1.copy(rs).sub(rt),ay=a.y,az=a.z,ax=a.x,b=v1.copy(rf).sub(rs),l1=hypot(ay,az),l2=hypot(b.y,b.z),ox=ax+b.x,by=b.y,bz2=b.z;
      const roll=atan2(d.x-ox,-d.y),yy=-hypot(d.y,d.x-ox),L=min(hypot(yy,d.z),(l1+l2)*.9985),dir=atan2(d.z,-yy),a1=acos(clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1)),k=acos(clamp((l1*l1+l2*l2-L*L)/(2*l1*l2),-1,1)),th=atan2(az,-ay)-(dir+a1),sh=atan2(bz2,-by)-(dir+a1-(PI-k));
      B['thigh'+s].quaternion.setFromAxisAngle(Z,roll).multiply(q1.setFromAxisAngle(X,th));if(cw)B['thigh'+s].quaternion.multiply(q1.setFromAxisAngle(Y,sg*(.72-.30*rel)*cw));B['shin'+s].quaternion.setFromAxisAngle(X,sh-th);B['foot'+s].quaternion.setFromAxisAngle(X,pt-sh-B.hips.rotation.x);
      const sw=cos(c+o*2*PI),am=lerp(.40,.85,run)*mv*ss(0,1.2,v),dn=1.375+.045*fem-.12*hv-.08*run-(l.outer?.07:0)+.012*br;
      B['arm'+s].quaternion.setFromAxisAngle(X,sw*am+.04+.1*run).multiply(q1.setFromAxisAngle(Z,-sg*dn));B['fore'+s].quaternion.setFromAxisAngle(Y,-sg*(.2+mv*.12+run*1.1-sw*.16*mv)).multiply(q1.setFromAxisAngle(Z,sg*.05));B['hand'+s].quaternion.setFromAxisAngle(Z,-sg*.08).multiply(q1.setFromAxisAngle(X,-.1));if(sit||talk)this.reach(s,sg,sit,talk,hv);if(cw)this.port(s,sg,cw,cv.a)}
    if(cw){B.head.rotation.x-=.10*cw+.10*rel;B.head.rotation.y*=1-cw}
    this.place()}
  // carry of the arms in a dance clip
  port(s,sg,w,a){const{B}=this,f=(o,i)=>o.set(a[i].x*sg,a[i].y,a[i].z).normalize();qa.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion).invert();aim(qb,f(v7,0),f(v9,2),sg);aim(qc,f(v8,1),f(v10,3),sg);q2.copy(qa).multiply(qb);B['arm'+s].quaternion.slerp(q2,w);q2.copy(qb).invert().multiply(qc);B['fore'+s].quaternion.slerp(q2,w);B['hand'+s].quaternion.slerp(q2.setFromAxisAngle(Z,sg*.16),w)}
  // hands on the lap, or up and moving while speaking
  reach(s,sg,sit,talk,hv){const{B,S,rest}=this,up=sg>0?.5+.5*sin(S.t*.83):.5+.5*sin(S.t*.61+2.2),g=talk*ss(.25,.7,up),k=max(sit,g);if(k<.001)return;
    qa.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion);const sh=v2.copy(rest['arm'+s]).sub(rest.chest).applyQuaternion(qa),ch=v3.copy(rest.chest).sub(rest.spine).applyQuaternion(q1.copy(B.hips.quaternion).multiply(B.spine.quaternion)).add(v1.copy(rest.spine).sub(rest.hips).applyQuaternion(B.hips.quaternion)).add(B.hips.position);sh.add(ch);
    const t=S.t+(sg>0?0:1.7),hp=B.hips.position,lap=tg.set(sg*(.095+.02*hv),hp.y+.105+.02*hv,hp.z+.25),tk=v4.set(sg*(.155+.04*hv+.035*sin(t*2.1)),sh.y-.27+.05*sin(t*2.9)+.03*sin(t*1.3),sh.z+.33+.03*hv+.03*cos(t*1.9));lap.lerp(tk,sit>0?g*(sit)+(1-sit):1);
    const a=rest['fore'+s].distanceTo(rest['arm'+s]),b=rest['hand'+s].distanceTo(rest['fore'+s])+.03,d=v5.copy(lap).sub(sh),L=min(d.length(),(a+b)*.995);d.normalize();const ca=clamp((a*a+L*L-b*b)/(2*a*L),-1,1),pole=v6.set(sg*lerp(.75+.25*hv,.35+.25*hv,g),-.8,-.5);pole.addScaledVector(d,-pole.dot(d)).normalize();
    const e=v7.copy(d).multiplyScalar(a*ca).addScaledVector(pole,a*Math.sqrt(1-ca*ca)),f=v8.copy(d).multiplyScalar(L).sub(e).normalize();e.normalize();
    // palms face down on the lap and inward in the air
    const pal=v9.set(sg*(.25+.7*g),lerp(1,.45,g),.15*g);aim(qb,e,v10.set(sg*.8,.5,-.3),sg);aim(qc,f,pal,sg);const ia=qa.invert();q2.copy(ia).multiply(qb);B['arm'+s].quaternion.slerp(q2,k);q2.copy(qb).invert().multiply(qc);B['fore'+s].quaternion.slerp(q2,k);
    B['hand'+s].quaternion.slerp(q2.setFromAxisAngle(Z,sg*(-.10*(1-g)+g*(.12+.18*sin(t*2.9+.6)))),k)}
  place(){this.root.position.set(this.S.x,this.S.y||0,this.S.z);this.root.rotation.y=this.S.yaw+(this.cv?this.cv.ang:0)}
  dispose(){this.g.dispose();this.mat.dispose()}
}
