// Residents: one shared mesh, eight scanned builds blended by sliders, swappable clothes and hair, and an IK walk.
import * as T from 'three';
const {sin,cos,PI,abs,min,max,hypot,atan2,acos,floor}=Math;
const lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)},clamp=(x,a,b)=>min(b,max(a,x));
const hex=h=>{const n=parseInt(h.slice(1),16);return new T.Vector3((n>>16)/255,(n>>8&255)/255,(n&255)/255)};
export const OPT={
  skin:['#fff4ea','#f6e0cc','#ecc9a8','#d9ab84','#b98560','#94623f','#6d4530','#4d3024'],
  hair:['Shaved','Crop','Side cut','Bob','Long','Curls','Bun','Ponytail','Mohawk','Side part','Braid','Shoulder waves'],
  hairC:['#1d1a1c','#3a2820','#5e3c26','#8d5a30','#c49a5c','#9a9a98','#e2ded4','#8f2f28','#2f6f78','#7a3f7c'],
  cloth:['#e9e2d0','#b8b4a6','#6d6f70','#2f3338','#a53f33','#d0763a','#d9ab4e','#6f7f4a','#3e7f7c','#38597c','#6b4a72','#7a553c'],
  outer:['None','Jacket','Long coat','Vest','Apron'],hat:['None','Straw hat','Beanie','Flat cap','Headscarf'],top:['T-shirt','Button shirt'],sleeves:['Short','Long'],legs:['Shorts','Trousers','Skirt'],feet:['Barefoot','Shoes','Sandals'],beard:['None','Full'],
  // what the creator offers for each sex: [male, female]
  sex:['Male','Female'],builds:[['Lean','Average','Broad','Stocky'],['Slim','Average','Full','Sturdy']],faces:[[0,1,2,3],[4,5,6,7]],hairs:[[1,9,2,0,5,8,7,4,11],[4,11,3,10,7,6,5,9,2,1,8]],legsFor:[[0,1],[0,1,2]]};
const HG=[null,'h_crop','h_side','h_bob','h_long','h_curly','h_bun','h_tail','h_hawk','h_part','h_braid','h_wave'],HATS=[null,'hat_straw','hat_beanie','hat_flat','hat_scarf'];
const DEF={sex:0,build:1,height:1,face:0,skin:2,hair:1,hairC:0,beard:0,shirt:0,top:0,sleeves:0,legs:1,pants:3,feet:1,shoes:3,outer:0,outerC:1,hat:0,hatC:1};
// rows for the creator, same shape as UI in main.js
export const UI_EXTRA=[{tab:'wear',row:['Shirt style','top','step',OPT.top]}];
const un=(b,A)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new A(u.buffer)};
const SUR=['Chan','Lau','Kwok','Yip','Tsang','Mak','Fung','Lo','Pang','Szeto','Cheung','Leung','Ng','Ho'],GIV=[['Wai','Siu-ming','Ka-fai','Kit','Tin-yau','Chi-keung','Man-wai','Wing-lok','Kwok-wah','Ho-yin','Yiu-tung','Chun','Shing','Pak-ho'],['Mei-ling','Yuk','Lan','Suk-yee','Fong','Wai-ling','Siu-fan','Ka-yan','Oi-lin','Hau-yee','Lai-kuen','Yin-ping','Sau-ying','Bik-ha']];
export const randomName=(f=Math.random,sex=f()<.5?0:1)=>{const g=GIV[sex>=.5?1:0];return `${SUR[floor(f()*SUR.length)]} ${g[floor(f()*g.length)]}`};
export function randomLook(f=Math.random){const i=n=>floor(f()*n),p=a=>a[i(a.length)],c=()=>i(OPT.cloth.length),sex=f()<.5?0:1,old=f()<.2,w=sex==1;
  const l={name:randomName(f,sex),sex,build:p([0,1,1,2,2,3]),height:.94+f()*.12,face:(w?4:0)+i(4),skin:f()<.75?1+i(4):i(8),hair:p(w?(old?[1,3,5,6,6,6,3]:[1,2,3,3,4,4,5,6,7,7,9,10,10,11,11,8]):old?[0,1,1,9,9]:[0,1,1,1,2,2,5,9,9,9,7,11,8]),hairC:old?5+i(2):f()<.08?7+i(3):p([0,0,0,1,1,2,3]),beard:!w&&f()<(old?.4:.2)?1:0,
    shirt:c(),top:f()<(old?.65:.45)?1:0,sleeves:i(2),legs:w&&f()<.38?2:f()<.72?1:0,pants:p([2,3,3,9,11,1,7]),feet:p([1,1,1,1,1,1,2,2,2,0]),shoes:p([3,11,2,0]),outer:p([0,0,0,0,1,1,2,3,3,4]),outerC:c(),hat:0,hatC:p([6,1,2,3,11,8])};
  if(l.legs==1&&l.feet==0)l.feet=2;if(l.outer==4){l.outerC=p([0,1,1,8,9,11]);l.sleeves=f()<.4?1:0}if(l.outer==3)l.top=f()<.85?1:0;if(l.legs==0&&l.outer==2)l.legs=1;
  if(f()<.26)l.hat=w?p(old?[1,4,4,4]:[1,2,3,4,4]):p([1,2,3,3,2]);if(l.hat==4)l.hatC=p([4,5,6,8,9,10,0]);return l}

const VS=`
#include <common>
#include <skinning_pars_vertex>
attribute float slot,tm; uniform vec3 uTint[7]; uniform vec2 uBody,uFace,uSize; uniform vec3 uLp[4],uLc[4],uAmb; uniform float uFogN,uFogF; uniform vec2 uSnap;
varying vec3 vL,vT; varying vec2 vUv; varying float vF;
void main(){ int s=int(slot+.5); vT=uTint[s]; vec2 u=uv+(tm<.5?uBody:tm<1.5?uFace:vec2(0.)); vUv=u/uSize;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w=modelMatrix*vec4(transformed,1.); vec3 n=normalize(mat3(modelMatrix)*objectNormal);
  if(!gl_FrontFacing_dummy()) n=n;
  vec3 e=normalize(cameraPosition-w.xyz); vL=uAmb*(.8+.35*n.y);
  for(int i=0;i<4;i++){vec3 d=uLp[i]-w.xyz;float l=length(d);float a=uLc[i].x+uLc[i].y+uLc[i].z>0.?1.:0.;float k=max(0.,1.-l*l/36.);vL+=a*uLc[i]*k*k*(.22+.95*max(dot(n,d/l),0.));}
  vL+=pow(1.-max(dot(n,e),0.),3.)*uAmb*.9;
  vec4 mv=viewMatrix*w; vF=clamp((length(mv.xyz)-uFogN)/(uFogF-uFogN),0.,1.); vF=1.-(1.-vF)*(1.-vF);
  gl_Position=projectionMatrix*mv; if(uSnap.x>0.){vec2 g=uSnap*.5;gl_Position.xy=floor(gl_Position.xy/gl_Position.w*g+.5)/g*gl_Position.w;}
}`.replace(/.*gl_FrontFacing_dummy.*\n/,'');
const FS=`uniform sampler2D map; uniform vec3 uFog; uniform float uQ; varying vec3 vL,vT; varying vec2 vUv; varying float vF;
float bay(vec2 p){p=floor(mod(p,4.));float a=mod(p.x+p.y*2.,4.);return (mod(p.x*2.+p.y*3.,4.)*4.+a)/16.-.47;}
void main(){vec4 t=texture2D(map,vUv);if(t.a<.5)discard;vec3 c=t.rgb*vT*vL;c=mix(c,uFog,vF);if(uQ>0.)c=floor(c*uQ+.5+bay(gl_FragCoord.xy)*.9)/uQ;gl_FragColor=vec4(c,1.);}`;

export class People{
  constructor(data,tex,G){if(typeof data.uv=='string')data={...data,uv:Float32Array.from(un(data.uv,Uint16Array),x=>x/10),skinIndex:un(data.skinIndex,Uint8Array),skinWeight:Float32Array.from(un(data.skinWeight,Uint8Array),x=>x/255),slot:un(data.slot,Uint8Array),tm:un(data.tm,Uint8Array),groups:Object.fromEntries(Object.entries(data.groups).map(([k,b])=>[k,Array.from(un(b,Uint16Array))])),hair:{...data.hair,lift:un(data.hair.lift,Uint8Array)},builds:data.builds.map(b=>({p:un(b.p,Int16Array),n:un(b.n,Int8Array),j:b.j}))};
    this.d=data;this.G=G;const a=data;for(let i=0;i<a.skinWeight.length;i+=4){const t=a.skinWeight[i]+a.skinWeight[i+1]+a.skinWeight[i+2]+a.skinWeight[i+3];for(let j=0;j<4;j++)a.skinWeight[i+j]/=t}
    this.attr={uv:new T.Float32BufferAttribute(a.uv,2),skinIndex:new T.Uint16BufferAttribute(a.skinIndex,4),skinWeight:new T.Float32BufferAttribute(a.skinWeight,4),slot:new T.Float32BufferAttribute(a.slot,1),tm:new T.Float32BufferAttribute(a.tm,1)};this.tex=tex;this.nv=a.slot.length}
  weights(l){const w=Array(8).fill(0);w[l.sex*4+l.build]=1;return w}
  make(look){return new Person(this,look)}
}
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),q1=new T.Quaternion(),v1=new T.Vector3(),m1=new T.Matrix4(),m2=new T.Matrix4(),[q2,qa,qb,qc]=Array.from({length:4},()=>new T.Quaternion()),[tg,v2,v3,v4,v5,v6,v7,v8,v9,v10,u1,u2,u3]=Array.from({length:13},()=>new T.Vector3());
// rest arms lie along +-X with the back of the hand up
const aim=(q,d,up,sg)=>{u1.copy(d).multiplyScalar(sg);u2.copy(up).addScaledVector(u1,-up.dot(u1)).normalize();u3.crossVectors(u1,u2);return q.setFromRotationMatrix(m2.makeBasis(u1,u2,u3))};
class Person{
  constructor(P,look){this.P=P;this.root=new T.Group();this.B={};this.rest={};this.S={spd:0,ph:Math.random(),t:Math.random()*50,turn:0,look:0,yaw:0,x:0,y:0,z:0,talk:0,sit:0,climb:0};
    const bones=P.d.bones.map(b=>{const o=new T.Bone();o.name=b.name;this.B[b.name]=o;return o});P.d.bones.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i])});this.bones=bones;
    const U=()=>Array.from({length:4},()=>new T.Vector3());
    this.u={map:{value:P.tex},uTint:{value:Array.from({length:7},()=>new T.Vector3(1,1,1))},uBody:{value:new T.Vector2()},uFace:{value:new T.Vector2()},uSize:{value:new T.Vector2(...P.d.size)},uLp:{value:U()},uLc:{value:U()},uAmb:{value:new T.Vector3(.3,.3,.35)},...P.G};
    this.mat=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:this.u,side:T.DoubleSide});
    const g=new T.BufferGeometry();for(const k in P.attr)g.setAttribute(k,P.attr[k]);g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(P.nv*3),3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(P.nv*3),3));this.g=g;
    this.mesh=new T.SkinnedMesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.add(bones[0]);this.root.add(this.mesh);this.set(look)}
  set(l){for(const k in DEF)if(l[k]==null)l[k]=DEF[k];l.sex=l.sex>=.5?1:0;l.build=clamp(Math.round(l.build),0,3);l.face=l.sex*4+l.face%4;this.look=l;const D=this.P.d,w=this.P.weights(l),p=this.g.attributes.position,n=this.g.attributes.normal,N=p.array.length,us=[];p.array.fill(0);n.array.fill(0);
    w.forEach((k,i)=>{if(k<1e-4)return;us.push([k,i]);const a=D.builds[i];for(let j=0;j<N;j++){p.array[j]+=a.p[j]*k*1e-4;n.array[j]+=a.n[j]*k/127}});if(l.hat)this.press(l.hat,p.array);p.needsUpdate=n.needsUpdate=true;
    D.bones.forEach((b,i)=>{const r=new T.Vector3();for(const[k,j]of us)r.addScaledVector(v1.fromArray(D.builds[j].j,i*3),k);this.rest[b.name]=r});
    D.bones.forEach((b,i)=>{this.bones[i].position.copy(this.rest[b.name]);if(b.parent>=0)this.bones[i].position.sub(this.rest[D.bones[b.parent].name]);this.bones[i].quaternion.identity()});
    this.root.scale.setScalar(1);const sv=[this.root.position.clone(),this.root.quaternion.clone()];this.root.position.set(0,0,0);this.root.quaternion.identity();this.root.updateMatrixWorld(true);this.mesh.bind(new T.Skeleton(this.bones),new T.Matrix4());this.root.position.copy(sv[0]);this.root.quaternion.copy(sv[1]);this.root.scale.setScalar(l.height);
    let best=0;w.forEach((k,i)=>{if(k>w[best])best=i});this.u.uBody.value.set(best%4*D.tile[0],floor(best/4)*D.tile[1]);this.u.uFace.value.set(l.face%4*D.tile[0],floor(l.face/4)*D.tile[1]);
    const t=this.u.uTint.value,c=(s,h,k=1.06)=>t[s].copy(hex(h)).multiplyScalar(k);c(0,OPT.skin[l.skin],1.02);c(1,OPT.cloth[l.shirt]);c(2,OPT.cloth[l.pants]);c(3,OPT.hairC[l.hairC],1.4);t[3].addScalar(.035);c(4,OPT.cloth[l.shoes]);c(5,OPT.cloth[l.outerC]);c(6,OPT.cloth[l.hatC]);
    const gs=['base','pelvis',['shorts','trousers','skirt'][l.legs],...(l.legs==2?['shorts']:[]),l.top?'bshirt':'shirt'];if(![3,4,11].includes(l.hair)&&!(l.hair==5&&!l.hat)&&l.hat!=4)gs.push('ears');if(l.outer)gs.push(['','jacket','coat','vest','apron'][l.outer]);if(l.outer==1||l.outer==2)gs.push('jsleeves');else gs.push(l.sleeves?'sleeves':'ssleeve');gs.push(...[['feet'],['shoes'],['feet','sandals']][l.feet]);if(l.beard&&!l.sex)gs.push('beard');
    let h=l.hair;if(l.hat&&[5,6,8].includes(h))h=1;if(HG[h])gs.push(HG[h]);if(l.hat)gs.push(HATS[l.hat]);
    this.g.setIndex(gs.flatMap(k=>D.groups[k]));this.tris=this.g.index.count/3}
  // hats flatten the hair beneath them
  press(hat,p){const H=this.P.d.hair,[ox,oy,oz]=H.o,flat=hat==1?6:3.5;for(let i=0;i<H.lift.length;i++){const j=(H.first+i)*3,x=p[j]-ox,y=p[j+1]-oy,z=p[j+2]-oz,L=H.lift[i]/4;if(L<=flat||L>40)continue;const brim=hat==1?.03:hat==4?lerp(.052,-.062,ss(.06,-.08,z)):lerp(.035,.002,ss(.08,-.08,z)),k=ss(brim-.03,brim-.002,y);if(k>0){const q=1-k*(L-flat)*.0021239/hypot(x,y,z);p[j]=ox+x*q;p[j+1]=oy+y*q;p[j+2]=oz+z*q}}}
  light(city,room){const s=this.S,p=this.root.position,a=city.near(p.x,p.z).filter(l=>l.room===room).map(l=>[l,(l.c[0]+l.c[1]+l.c[2])*max(0,1-((l.p[0]-p.x)**2+(l.p[1]-p.y-1.2)**2+(l.p[2]-p.z)**2)/36)**2]).filter(q=>q[1]>0).sort((a,b)=>b[1]-a[1]);
    const am=city.ambient(p.x,p.y+1.5,p.z,room);this.u.uAmb.value.lerp(v1.set(am[0]*1.5+.07,am[1]*1.5+.06,am[2]*1.45+.07),this.lit?.12:1);
    for(let i=0;i<4;i++){const L=a[i],P=this.u.uLp.value[i],C=this.u.uLc.value[i];if(L){P.fromArray(L[0].p);C.fromArray(L[0].c);const g=(C.x+C.y+C.z)/3;C.lerp(v1.set(g,g,g),.38).multiplyScalar(.82)}else C.set(0,0,0)}this.lit=true}
  foot(p,A,duty,lift,run){p-=floor(p);if(p<duty){const t=p/duty;return{z:lerp(A,-A,t),y:0,pitch:-.34*(1-ss(0,.18,t))*(1-run)+(.62+.2*run)*ss(.58,1,t)}}
    const t=(p-duty)/(1-duty),e=t*t*(3-2*t);return{z:lerp(-A,A,e),y:lift*sin(PI*Math.pow(t,.8)),pitch:lerp(.62+.35*run,-.34*(1-run),ss(0,.85,t))}}
  update(dt){const{B,S,rest,look:l}=this;S.t+=dt;const hs=l.height,v=S.spd/hs;B.hips.position.copy(rest.hips);
    if(S.tp){for(const k in B)B[k].quaternion.identity();return this.place()}
    const mv=ss(0,.5,v),run=ss(1.8,3.3,v),duty=lerp(.61,.38,run),per=lerp(lerp(1.2,.98,ss(.3,1.4,v)),.64,run)*(1-.28*abs(S.climb||0));if(v>.02)S.ph=(S.ph+dt/per)%1;
    const sit=S.sit||0,talk=S.talk||0,cl=clamp(S.climb||0,-1,1)*(1-sit),cu=max(0,cl),cd=max(0,-cl);
    const A=v*duty*per/2,c=2*PI*S.ph,br=sin(S.t*1.7),fem=l.sex,hv=l.build/3;
    B.hips.position.y+=mv*lerp(-.024-.014*cos(2*c-.5),-.055-.035*cos(2*c-1),run)-(1-mv)*(.008+.002*br);B.hips.position.x+=mv*(1-run*.5)*(.016+.008*hv)*sin(c+.5)+(1-mv)*.014*sin(S.t*.5);
    if(cl)B.hips.position.y-=(.02*cu+.045*cd)*mv;if(sit)B.hips.position.lerp(v1.set(rest.hips.x,.44/hs+.082+.02*hv+(rest.hips.y-rest.thighL.y),rest.hips.z-.02),sit);
    const lean=(.035+.15*run)*mv+.17*cu-.03*cd,hy=-.12*mv*cos(c),hr=(.024+.042*fem)*mv*sin(c+.4)+(1-mv)*.02*sin(S.t*.5);
    B.hips.rotation.set(lean*.35,hy,hr);B.spine.rotation.set(lean*.35,-hy*.8,-hr*.9-S.turn*.05);B.chest.rotation.set(lean*.3+.012*br,-hy*(1.35-.35*fem),-hr*.4+(1-fem)*.018*mv*sin(c+.4));B.neck.rotation.set(-lean*.4,hy*.5+S.look*.35,0);
    B.head.rotation.set(-lean*.5+.02*br+mv*.015*cos(2*c),hy*.4+S.turn*.3+S.look*.55+(1-mv)*(1-abs(S.look))*.22*sin(S.t*.37)*ss(.2,.8,sin(S.t*.21)),0);
    if(talk){const n=sin(S.t*2.3)*sin(S.t*.9+1);B.head.rotation.x+=talk*(.035+.075*n*max(0,sin(S.t*3.7)));B.head.rotation.z+=talk*.05*sin(S.t*1.3);B.chest.rotation.y+=talk*.05*sin(S.t*1.1)}
    if(cl){B.head.rotation.x+=.20*cd-.10*cu}if(sit){B.spine.rotation.x+=.05*sit;B.hips.rotation.x-=.06*sit}
    B.hips.updateMatrix();const inv=m1.copy(B.hips.matrix).invert();
    for(const[s,sg,o]of[['L',1,0],['R',-1,.5]]){const f=this.foot(S.ph+o,A,duty,lerp(.075,.2,run)*mv+(.11*cu*(l.legs==2?.35:1)+.035*cd)*mv,run),rf=rest['foot'+s],rt=rest['thigh'+s],rs=rest['shin'+s],pt=f.pitch*mv*(1-.65*abs(cl))*(1-sit),pz=pt>0?.135:-.045,lx=sg*(lerp(.118-.036*fem,.070-.022*fem,mv)+hv*.015+(l.legs==2?-.035:.03)*sit),bz=lerp(rf.z+f.z*mv+(1-mv)*sg*.03+.01,rest.thighL.z+.36+sg*.02,sit),h=rf.y-.02,sy=.62*cl*f.z*mv;
      const an=new T.Vector3(lx,.02+f.y*(1-sit)+sy+h*cos(pt)+pz*sin(pt),bz+pz+h*sin(pt)-pz*cos(pt)).applyMatrix4(inv),d=an.sub(B['thigh'+s].position),a=v1.copy(rs).sub(rt),ay=a.y,az=a.z,ax=a.x,b=v1.copy(rf).sub(rs),l1=hypot(ay,az),l2=hypot(b.y,b.z),ox=ax+b.x,by=b.y,bz2=b.z;
      const roll=atan2(d.x-ox,-d.y),yy=-hypot(d.y,d.x-ox),L=min(hypot(yy,d.z),(l1+l2)*.9985),dir=atan2(d.z,-yy),a1=acos(clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1)),k=acos(clamp((l1*l1+l2*l2-L*L)/(2*l1*l2),-1,1)),th=atan2(az,-ay)-(dir+a1),sh=atan2(bz2,-by)-(dir+a1-(PI-k));
      B['thigh'+s].quaternion.setFromAxisAngle(Z,roll).multiply(q1.setFromAxisAngle(X,th));B['shin'+s].quaternion.setFromAxisAngle(X,sh-th);B['foot'+s].quaternion.setFromAxisAngle(X,pt-sh-B.hips.rotation.x);
      const sw=cos(c+o*2*PI),am=lerp(.40,.85,run)*mv*ss(0,1.2,v),dn=1.375+.045*fem-.12*hv-.08*run-(l.outer?.07:0)+.012*br;
      B['arm'+s].quaternion.setFromAxisAngle(X,sw*am+.04+.1*run).multiply(q1.setFromAxisAngle(Z,-sg*dn));B['fore'+s].quaternion.setFromAxisAngle(Y,-sg*(.2+mv*.12+run*1.1-sw*.16*mv)).multiply(q1.setFromAxisAngle(Z,sg*.05));B['hand'+s].quaternion.setFromAxisAngle(Z,-sg*.08).multiply(q1.setFromAxisAngle(X,-.1));if(sit||talk)this.reach(s,sg,sit,talk,hv)}
    this.place()}
  // hands on the lap, or up and moving while speaking
  reach(s,sg,sit,talk,hv){const{B,S,rest}=this,up=sg>0?.5+.5*sin(S.t*.83):.5+.5*sin(S.t*.61+2.2),g=talk*ss(.25,.7,up),k=max(sit,g);if(k<.001)return;
    qa.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion);const sh=v2.copy(rest['arm'+s]).sub(rest.chest).applyQuaternion(qa),ch=v3.copy(rest.chest).sub(rest.spine).applyQuaternion(q1.copy(B.hips.quaternion).multiply(B.spine.quaternion)).add(v1.copy(rest.spine).sub(rest.hips).applyQuaternion(B.hips.quaternion)).add(B.hips.position);sh.add(ch);
    const t=S.t+(sg>0?0:1.7),hp=B.hips.position,lap=tg.set(sg*(.095+.02*hv),hp.y+.105+.02*hv,hp.z+.25),tk=v4.set(sg*(.155+.04*hv+.035*sin(t*2.1)),sh.y-.27+.05*sin(t*2.9)+.03*sin(t*1.3),sh.z+.33+.03*hv+.03*cos(t*1.9));lap.lerp(tk,sit>0?g*(sit)+(1-sit):1);
    const a=rest['fore'+s].distanceTo(rest['arm'+s]),b=rest['hand'+s].distanceTo(rest['fore'+s])+.03,d=v5.copy(lap).sub(sh),L=min(d.length(),(a+b)*.995);d.normalize();const ca=clamp((a*a+L*L-b*b)/(2*a*L),-1,1),pole=v6.set(sg*lerp(.75+.25*hv,.35+.25*hv,g),-.8,-.5);pole.addScaledVector(d,-pole.dot(d)).normalize();
    const e=v7.copy(d).multiplyScalar(a*ca).addScaledVector(pole,a*Math.sqrt(1-ca*ca)),f=v8.copy(d).multiplyScalar(L).sub(e).normalize();e.normalize();
    // palms face down on the lap and inward in the air
    const pal=v9.set(sg*(.25+.7*g),lerp(1,.45,g),.15*g);aim(qb,e,v10.set(sg*.8,.5,-.3),sg);aim(qc,f,pal,sg);const ia=qa.invert();q2.copy(ia).multiply(qb);B['arm'+s].quaternion.slerp(q2,k);q2.copy(qb).invert().multiply(qc);B['fore'+s].quaternion.slerp(q2,k);
    B['hand'+s].quaternion.slerp(q2.setFromAxisAngle(Z,sg*(-.10*(1-g)+g*(.12+.18*sin(t*2.9+.6)))),k)}
  place(){this.root.position.set(this.S.x,this.S.y||0,this.S.z);this.root.rotation.y=this.S.yaw}
  dispose(){this.g.dispose();this.mat.dispose()}
}
