// Staged moments: a cue in a story node lets the talk window step aside, the camera take a good shot and somebody do the thing.
// cue: {fx?, actor, clip?, secs?, shot?:'wide'|'two'|'face'|'high'|'low'|[[shot,secs],...], cap?:string|[[at,text],...], if?, once?, hide?:true}
import * as T from 'three';
import {CLIPS,randomLook} from './people.js';
const {sin,cos,PI,abs,min,max,hypot,atan2,exp,tan,floor}=Math,clamp=(x,a,b)=>min(b,max(a,x)),wrap=a=>atan2(sin(a),cos(a)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},I4=new T.Matrix4(),UP=new T.Vector3(0,1,0),V=(x,y,z)=>new T.Vector3(x,y,z);
// stand-ins until a clip exists
const FALL={solo:'ballet',pole:'first',kite:'watch'},HOLD=9; // seconds that a jet stops everything
// ready scenes; a cue may override any field
export const SCENES={
  jet:{clip:'solo',secs:23,shot:[['wide',6.4],['low',11.4],['front',5.2]],cap:[[0,'Mok walks to the chalk line, and lifts one arm.'],[7.4,'The jet comes over. The music is gone. He stays up.'],[17.4,'Then the music is back, and he comes down exactly on it.']]},
  plate:{secs:9,shot:'gap',cap:'A plate comes across the gap on a bamboo pole.'},
  kite:{clip:'kite',secs:10,shot:'kite',cap:'The red kite is back above the wires.'},
  tap:{clip:'tap',secs:7,shot:'tap',cap:'A cough of brown. Then the tap runs clear.'},
  letter:{clip:'read'},son:{clip:'behind'},meeting:{clip:'point'},bell:{clip:'ring'},dark:{clip:'write'},last:{clip:'up'},note:{clip:'up'},names:{clip:'read'},windows:{clip:'read',secs:9.5},
  table:{secs:11,shot:[['table',6],['table2',5]],cap:'Everybody has come.'}};
const mat=(c,glow=0,{alpha=1,...o}={})=>new T.ShaderMaterial({side:T.DoubleSide,...o,uniforms:{c:{value:new T.Color(...c)},g:{value:glow},a:{value:alpha}},
  vertexShader:'varying vec3 n;void main(){n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 c;uniform float g,a;varying vec3 n;void main(){vec3 m=normalize(n)*(gl_FrontFacing?1.:-1.);float l=.42+.42*max(dot(m,normalize(vec3(.4,.8,.45))),0.)+.16*max(-m.y,0.);gl_FragColor=vec4(c*mix(l,1.,g),a);}'});

export function createStage({scene,cam,city,npcs,hero,people,rpg,settings,story,room=()=>-1,blob=null,root=document.body,small=false,dim=()=>{},at=()=>{},onEnd=()=>{}}){
  let A=null;const still=()=>!!settings.reducedMotion;
  const css=document.createElement('style');css.textContent='.stage{position:fixed;inset:0;z-index:60;cursor:pointer;background:linear-gradient(#0a070d,#0a070d) top/100% 6vh no-repeat,linear-gradient(#0a070d,#0a070d) bottom/100% 13vh no-repeat;opacity:0;transition:opacity .35s}.stage.on{opacity:1}.stage p{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:min(92vw,46rem);min-height:13vh;margin:0;display:grid;place-items:center;text-align:center;color:#f6ead2;font-size:clamp(1rem,1.1em,1.4rem);line-height:1.35;text-wrap:balance}.stage small{position:absolute;right:1.2rem;top:0;height:6vh;display:grid;place-items:center;color:#cdbb9d;font-size:.85rem}body.still .stage{transition:none}';document.head.append(css);

  /* ---- bits of scenery, all removed again */
  const add=o=>{A.g.add(o);return o},mesh=(geo,m,x=0,y=0,z=0,p=A.g)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.frustumCulled=false;p.add(o);return o};
  const box=(w,h,d,c,x,y,z,p,glow)=>mesh(new T.BoxGeometry(w,h,d),mat(c,glow),x,y,z,p);
  const rod=(a,b,r,c,p=A.g,glow=0)=>{const d=V().subVectors(b,a),o=mesh(new T.CylinderGeometry(r,r,1,6),mat(c,glow),0,0,0,p);o.set=(a,b)=>{d.subVectors(b,a);const l=d.length();o.position.copy(a).addScaledVector(d,.5);o.scale.set(1,l,1);o.quaternion.setFromUnitVectors(UP,d.divideScalar(l||1))};o.set(a,b);return o};
  function extra(look,x,y,z,yaw,o={}){const p=people().make({...look});Object.assign(p.S,{x,y,z,yaw,spd:0,sit:o.sit||0});p.auto=!!o.auto;p.root.position.set(x,y,z);scene.add(p.root);const e={p,room:o.room??-1,warm:o.warm};A.cast.push(e);if(blob&&!o.sit&&!o.bare){const b=blob();b.position.set(x,y+.02,z);add(b)}if(o.clip&&(CLIPS[o.clip]||FALL[o.clip]))p.play(CLIPS[o.clip]?o.clip:FALL[o.clip],true);return p}
  function scrap(p){p.root.removeFromParent();for(const k in people().attr)p.g.deleteAttribute(k);p.dispose()}
  // everyone in the scene gets a little key light, so faces read at night
  function lit(p,rm,warm){p.light(city(),rm);if(warm){p.u.uLp.value[3].copy(warm.p);p.u.uLc.value[3].copy(warm.c)}}

  /* ---- shots: every one is tested against the city, so the camera is never in a wall and always sees its subject */
  const d0=V(),sees=(P,q,slack=.16)=>{d0.subVectors(q,P);const l=d0.length();return l<.05||city().clear(P,d0.divideScalar(l),l)>=l-slack};
  // the feelers know walls and floors; this asks the picture itself, so signs, awnings, tanks and parapets count too
  const rc=new T.Raycaster(),bare=(P,q,slack=.3)=>{const l=P.distanceTo(q);if(l<slack+.05)return true;d0.subVectors(q,P).divideScalar(l);rc.set(P,d0);rc.near=.02;rc.far=l-slack;return A.cue.fx=='plate'||A.cue.fx=='table'?!rc.intersectObjects(near(),false).length:!grid().hit(P,d0,.02,l-slack)},blocked=(P,l,lim=9)=>{let n=0;for(const q of l)if(!bare(P,q)&&++n>lim)break;return n};
  // only what stands around the scene
  const near=()=>{if(A.near)return A.near;const l=[],c=V(A.at.x,A.at.y+1,A.at.z);if(A.cue.fx=='plate'||A.cue.fx=='table')return A.near=city().group.children.flatMap(o=>{const m=[];o.traverse(q=>q.isMesh&&m.push(q));return m});city().group.traverse(o=>{if(!o.isMesh)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const b=o.geometry.boundingSphere;if(b.center.distanceTo(c)-b.radius<16)l.push(o)});return A.near=l};
  // the same question asked of a grid of triangles, a metre to the cell: a raycaster walks every triangle of the block each time, which took seconds on a roof
  function grid(){if(A.grid)return A.grid;const o=A.at,R=16,W=2*R,cells=new Map(),L=[],v=V(),t=[0,0,0,0,0,0,0,0,0],id=(x,y,z)=>x+W*(y+W*z);for(const m of near()){m.updateMatrixWorld();if(!m.visible)continue;const p=m.geometry.attributes.position,ix=m.geometry.index,n=ix?ix.count:p.count,idm=m.matrixWorld.equals(I4);
      for(let i=0;i<n;i+=3){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<3;k++){const j=ix?ix.getX(i+k):i+k;let x,y,z;if(idm){x=p.getX(j);y=p.getY(j);z=p.getZ(j)}else{v.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld);x=v.x;y=v.y;z=v.z}t[k*3]=x;t[k*3+1]=y;t[k*3+2]=z;x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);z0=min(z0,z);z1=max(z1,z)}
        const a0=max(0,floor(x0-o.x+R)),a1=min(W-1,floor(x1-o.x+R)),b0=max(0,floor(y0-o.y+R)),b1=min(W-1,floor(y1-o.y+R)),c0=max(0,floor(z0-o.z+R)),c1=min(W-1,floor(z1-o.z+R));if(a0>a1||b0>b1||c0>c1)continue;const k=L.length;for(let q=0;q<9;q++)L.push(t[q]);for(let z=c0;z<=c1;z++)for(let y=b0;y<=b1;y++)for(let x=a0;x<=a1;x++){const g=id(x,y,z),l=cells.get(g);l?l.push(k):cells.set(g,[k])}}}
    const tri=(i,p,d,lo,hi)=>{const ax=L[i],ay=L[i+1],az=L[i+2],ex=L[i+3]-ax,ey=L[i+4]-ay,ez=L[i+5]-az,fx=L[i+6]-ax,fy=L[i+7]-ay,fz=L[i+8]-az,px=d.y*fz-d.z*fy,py=d.z*fx-d.x*fz,pz=d.x*fy-d.y*fx,det=ex*px+ey*py+ez*pz;if(abs(det)<1e-10)return false;const f=1/det,sx=p.x-ax,sy=p.y-ay,sz=p.z-az,u=(sx*px+sy*py+sz*pz)*f;if(u<0||u>1)return false;const qx=sy*ez-sz*ey,qy=sz*ex-sx*ez,qz=sx*ey-sy*ex,w=(d.x*qx+d.y*qy+d.z*qz)*f;if(w<0||u+w>1)return false;const r=(fx*qx+fy*qy+fz*qz)*f;return r>lo&&r<hi};
    return A.grid={n:L.length/9,hit(p,d,lo,hi){let x=floor(p.x-o.x+R),y=floor(p.y-o.y+R),z=floor(p.z-o.z+R);const sx=d.x<0?-1:1,sy=d.y<0?-1:1,sz=d.z<0?-1:1,ix=abs(1/(d.x||1e-9)),iy=abs(1/(d.y||1e-9)),iz=abs(1/(d.z||1e-9)),fr=(v,s)=>{const f=v-floor(v);return s>0?1-f:f};let tx=fr(p.x-o.x,sx)*ix,ty=fr(p.y-o.y,sy)*iy,tz=fr(p.z-o.z,sz)*iz,t=0;
      while(t<hi){if(x>=0&&y>=0&&z>=0&&x<W&&y<W&&z<W){const l=cells.get(id(x,y,z));if(l)for(const i of l)if(tri(i,p,d,lo,hi))return true}if(tx<ty&&tx<tz){t=tx;tx+=ix;x+=sx}else if(ty<tz){t=ty;ty+=iy;y+=sy}else{t=tz;tz+=iz;z+=sz}}return false}}}
  // the best few by score, then the first of them with nothing in the way
  const clearest=(l,see,n=14)=>{l.sort((a,b)=>b.sc-a.sc);let best=null;for(const c of l.slice(0,n)){const b=blocked(c.p,see(c),best?(c.sc-best.v)/1.5:9);if(!b)return c;if(!best||c.sc-b*1.5>best.v){c.v=c.sc-b*1.5;best=c}}return best};
  const okAt=P=>city().space(P.x,P.y,P.z)!=-2;
  function find(q,h,yaw,{D,ups,front=.6,look=.62,need=[],fov=52,sky=0,feet=.12,side=0,angles=24}){const head=V(q.x,q.y+h*.92,q.z),mid=V(q.x,q.y+h*look,q.z),P=V(),all=[];const asp=cam.aspect<1?1.35:1;
    for(let i=0;i<angles;i++)for(const dd of D)for(const up of ups){const a=yaw+(i%2?-1:1)*floor((i+1)/2)*2*PI/angles,d=dd*asp;P.set(q.x+sin(a)*d,q.y+up,q.z+cos(a)*d);if(!okAt(P)||!sees(P,head)||!sees(P,mid)||!need.every(n=>sees(P,n,.4)))continue;
      let sc=front*cos(a-yaw)+side*abs(sin(a-yaw))-i*.002+min(dd,4)*.12;d0.copy(P).sub(head).setY(0).normalize();
      // nothing hard against the lens: feel round the camera
      for(const s of[-1,1]){d0.set(cos(a)*s,0,-sin(a)*s);sc-=max(0,.5-city().clear(P,d0,.5))*1.6}
      if(sky){d0.set(-sin(a),.62,-cos(a)).normalize();sc+=min(city().clear(head,d0,sky),sky)/sky*2.2}
      for(const n of [...A.cast.map(e=>e.p.S),...npcs().filter(n=>n.p.root.visible).map(n=>n.p.S),...(A.hideHero?[]:[hero().p.S])]){if(n.x===q.x&&n.z===q.z||abs((n.y||0)-q.y)>1.5)continue;const vx=q.x-P.x,vz=q.z-P.z,l=hypot(vx,vz),k=((n.x-P.x)*vx+(n.z-P.z)*vz)/l,off=abs((n.x-P.x)*vz-(n.z-P.z)*vx)/l;{const m=hypot(n.x-P.x,n.z-P.z);if(m<1.5)sc-=(1.5-m)*2.5}if(k>.2&&k<l-.25&&off<.4)sc-=1.4}
      all.push({sc,p:P.clone(),t:mid.clone(),fov,a})}
    const r=V(q.x,q.y+h*.5,q.z),ft=V(q.x,q.y+feet,q.z);// reaching up at the sky: what is behind the head and the hands should be sky, too
    const past=c=>{const dx=head.x-c.p.x,dz=head.z-c.p.z,l=hypot(dx,dz)||1;return(sky?[0,.75,-.75]:[]).map(k=>V(head.x+dx/l*9-dz/l*k*3,q.y+5.6,head.z+dz/l*9+dx/l*k*3)).concat(h>1&&l>1.5?[.7,-.7,1.1,-1.1].map(k=>V(q.x-dz/l*k,q.y+1.45,q.z+dx/l*k)):[])};
    return clearest(all,c=>[head,r,ft,...need,...past(c)],sky?70:50)}
  function shot(kind){const q=A.at,h=A.h,c=A.custom?.[kind];if(c)return c();const f=(o)=>find(q,h,q.yaw||0,o);let r=null;
    if(kind=='wide')r=f({D:[4.4,3.8,3.2,2.6,2.1,1.7],ups:[1.7,1.2,2.3],look:.6,fov:54});
    else if(kind=='front')r=f({D:[3.1,2.7,2.3,1.9],ups:[1.25,1.55],look:.58,front:1,fov:50});
    else if(kind=='high')r=f({D:[3.6,2.9,2.2],ups:[3.6,3,2.3],look:.4,fov:54});
    else if(kind=='low')r=f({D:[3.9,3.4,2.9,2.4,1.9],ups:[.35,.6,1.0],look:.98,front:.15,side:.9,sky:26,fov:64});
    else if(kind=='face')r=f({D:[1.25,1.05],ups:[h*.95],look:.9,front:1.2,fov:42});
    else if(kind=='two'){const s=hero().p.S;const mx={x:(q.x+s.x)/2,y:q.y,z:(q.z+s.z)/2};r=find(mx,h,atan2(q.x-s.x,q.z-s.z)+PI/2,{D:[2.6,2.2,1.8,1.5],ups:[1.45,1.2],look:.85,front:.1,fov:48,need:[V(q.x,q.y+h*.92,q.z),V(s.x,(s.y||0)+1.5,s.z)]})}
    return r||(kind=='wide'?f({D:[1.4,1.1,.85],ups:[1.5,1.9],fov:66}):shot('wide'))}

  // the openest bit of floor near the actor: a dancer needs room, and a kite needs sky. They stand there for the scene only.
  function stand(R){const q=A.at,c=city(),walk=(x,z)=>{const p={x,z,y:q.y};c.collide(p,.26);const f=c.floorY(x,z,q.y);return hypot(p.x-x,p.z-z)<.02&&f!==null&&abs(f-q.y)<.08&&c.space(x,q.y+.5,z)!=-2};let best=null;
    for(let i=-R;i<=R;i+=.5)for(let j=-R;j<=R;j+=.5){const x=q.x+i,z=q.z+j;if(!walk(x,z))continue;let sc=-hypot(i,j)*.22;for(let k=0;k<12;k++){const a=k*PI/6;let d=.4;while(d<3.6&&walk(x+sin(a)*d,z+cos(a)*d))d+=.4;sc+=min(d,3.6)*.5;d0.set(sin(a)*.8,.6,cos(a)*.8);sc+=min(c.clear(V(x,q.y+1.5,z),d0,14),14)/14*.45}
      for(const n of npcs()){const m=n.p.S;if(m!==A.S&&abs((m.y||0)-q.y)<1&&hypot(m.x-x,m.z-z)<1.1)sc-=4}if(!best||sc>best.sc)best={sc,x,z}}
    if(best){q.x=A.S.x=best.x;q.z=A.S.z=best.z}}

  /* ---- the scenes */
  // people come to look: neighbours on free floor in front of the actor, facing the middle of it
  function ring(m,{from=2.4,to=5.4,arc=4.4,clip=null,you=true}={}){const q=A.at,c=city();const taken=[q,...npcs().filter(n=>n.p.root.visible&&abs((n.p.S.y||0)-q.y)<1).map(n=>n.p.S)];if(!A.hideHero)taken.push(hero().p.S);let k=0,seed=c.seed%997;const n=small?Math.ceil(m*.6):m,R=()=>{seed=(seed*16807+11)%2147483647;return seed/2147483647};
      for(let i=0;i<170&&k<n;i++){const a=(q.yaw||0)+(R()-.5)*arc,d=from+R()*(to-from),p={x:q.x+sin(a)*d,z:q.z+cos(a)*d,y:q.y};c.collide(p,.28);const f=c.floorY(p.x,p.z,q.y);if(f===null||abs(f-q.y)>.2||taken.some(t=>hypot(t.x-p.x,t.z-p.z)<.62)||!sees(V(p.x,q.y+1.4,p.z),V(q.x,q.y+1.2,q.z),.3))continue;taken.push(p);
        const l=k==0&&you?hero().p.look:randomLook(R);if(k&&k<4){l.height=.88;l.build=0;l.beard=0}const e=extra(l,p.x,q.y,p.z,atan2(q.x-p.x,q.z-p.z),{clip});if(clip)for(let j=0;j<k%4;j++)e.update(.13);A.crowd=(A.crowd||[]).concat(e);k++}return k}
  // the plane goes over between hold[0] and hold[1], square to the shot of that kind
  function plane(hold,kind,each){const J=add(new T.Group()),dark=mat([.075,.062,.10],.35),belly=mat([.13,.105,.15],.35);J.visible=false;
      const tube=(pts,m)=>{const o=mesh(new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),14),m,0,0,0,J);o.rotation.x=PI/2;return o};tube([[0,-19],[.7,-17.5],[1.9,-12],[2.4,-6],[2.4,9],[1.7,14.5],[.8,17],[0,17.8]],dark);
      const wing=(pts,y,th=.35)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));const o=mesh(new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:false}),belly,0,y,0,J);o.rotation.x=PI/2;return o};
      for(const s of[1,-1]){wing([[0,7],[s*18.5,-4.5],[s*18.5,-6.6],[s*6,-2.2],[0,-2.6]],-1.1);wing([[0,-13.2],[s*7,-17.6],[s*7,-19],[0,-17.6]],.7,.25);for(const[x,z]of[[6.4,2.9],[11.6,-.6]]){const e=tube([[.55,-1.7],[1.05,-1],[1.15,.9],[.95,1.6],[0,1.5]],dark);e.position.set(s*x,-2.5,z)}}
      {const f=mesh(new T.ExtrudeGeometry(new T.Shape([[-12.5,0],[-17.6,6.6],[-19.6,6.6],[-18.4,0]].map(p=>new T.Vector2(...p))),{depth:.3,bevelEnabled:false}),dark,.15,1.4,0,J);f.rotation.y=-PI/2}
      const lamp=(c,r,x,y,z)=>mesh(new T.SphereGeometry(r,8,6),mat(c,1),x,y,z,J),red=lamp([1,.12,.08],.34,18.5,-1,-5.4),green=lamp([.1,1,.35],.34,-18.5,-1,-5.4),strobe=lamp([1,1,1],.42,0,-2.6,-1),beacon=lamp([1,.2,.1],.36,0,2.7,1);for(const s of[1,-1])lamp([1,.95,.8],.55,s*2.4,-1.3,6.4);lamp([1,.95,.8],.4,0,-2.4,11);
      for(let i=0;i<22;i++)for(const s of[1,-1])mesh(new T.BoxGeometry(.05,.3,.24),mat([1,.82,.5],1),s*2.37,.45,8.5-i*.82,J);
      const S=small?.6:1;J.scale.setScalar(S);
      // it crosses square to the shot that looks up, just above the roofs
      A.up.push((t,frozen)=>{const L=A.shots.find(x=>x.kind==kind)||A.shots[0],dx=L.s.t.x-L.s.p.x,dz=L.s.t.z-L.s.p.z,l=hypot(dx,dz)||1,ux=dx/l,uz=dz/l,px=uz,pz=-ux,far=44*S;J.rotation.y=atan2(px*.985+ux*-.17,pz*.985+uz*-.17);const k=frozen?.5:(t-hold[0]+.6)/(hold[1]-hold[0]+1.2);J.visible=k>0&&k<1;const w=(k-.5)*150*S;J.position.set(L.s.p.x+ux*(far-w*.17)+px*w,L.s.p.y+23*S-abs(k-.5)*1.5,L.s.p.z+uz*(far-w*.17)+pz*w);strobe.visible=(t*1.1)%1<.09;beacon.visible=(t*.9+.4)%1<.2;each?.(t,frozen);if(kind=='low'&&!A.clapped&&t>hold[1]+2){A.clapped=true;for(const p of A.crowd||[])if(CLIPS.clap)p.play('clap',true)}A.shake=frozen?0:.011*(1-abs(k*2-1))**1.5;});}
  const free=(x,z,y,r=.26)=>{const p={x,z,y},f=city().floorY(x,z,y);city().collide(p,r);return hypot(p.x-x,p.z-z)<.03&&f!==null&&abs(f-y)<.2};
  // on a roof the washing is in the way: they stand where there is room, for the scene only
  const open_=()=>{if(A.at.y<2.8||room()>=0||city().space(A.at.x,A.at.y+.5,A.at.z)!=-1)return false;stand(8);A.moved=true;return true};
  // the spot in the square from which most windows can be seen
  function facade(){const q=A.at,c=city(),W=c.wins.map(w=>{const p=w.F.at(w.u,w.y,.05);return V(p[0],p[1],p[2])}).filter(p=>hypot(p.x-q.x,p.z-q.z)<17&&p.y>q.y+2.2);let w0=null;const P=V(),D=V(),t=V();
      for(let i=0;i<60;i++){const a=i*2.4,r=.4+i*.075;P.set(q.x+sin(a)*r,q.y+1.0+(i%3)*.5,q.z+cos(a)*r);if(!okAt(P)||c.space(P.x,q.y+.6,P.z)>=0)continue;const v=W.filter(p=>sees(P,p,.5));for(let k=0;k<16;k++)for(const e of[.42,.62,.8]){D.set(sin(k*PI/8)*cos(e),sin(e),cos(k*PI/8)*cos(e));let sc=0;for(const p of v){t.copy(p).sub(P);const l=t.length();if(t.dot(D)/l>.86)sc+=min(1,5/l)}sc-=max(0,2.5-c.clear(P,D,2.5))*1.5;if(!w0||sc>w0.sc)w0={sc,p:P.clone(),t:P.clone().addScaledVector(D,6),fov:cam.aspect<1?78:66}}}return w0&&w0.sc>1?w0:null}
  const FX={
    // an old conductor on the step, a pace and a half from the watchman
    son(){const q=A.at,c=city(),y=q.yaw||0;let b=null;for(let i=0;i<32;i++)for(const d of[1.5,1.8,1.3,2.1]){const a=y+(i%2?-1:1)*floor((i+1)/2)*PI/16,x=q.x+sin(a)*d,z=q.z+cos(a)*d;if(!free(x,z,q.y)||!sees(V(x,q.y+1.4,z),V(q.x,q.y+1.4,q.z),.3)||npcs().some(n=>n.p.S!==A.S&&abs((n.p.S.y||0)-q.y)<1&&hypot(n.p.S.x-x,n.p.S.z-z)<.6))continue;const sc=cos(a-y)-abs(d-1.6);if(!b||sc>b.sc)b={sc,x,z,a}}if(!b)return;
      A.hideHero=true;A.yaw=A.S.yaw=q.yaw=b.a;const old=A.p.look,e=extra({sex:0,build:3,height:1.0,face:old.face,skin:old.skin,hair:1,hairC:6,top:1,shirt:3,sleeves:1,legs:1,pants:3,feet:1,shoes:3,outer:1,outerC:3,hat:3,hatC:3,beard:0},b.x,q.y,b.z,b.a+PI,{room:room()});
      const at={x:(q.x+b.x)/2,y:q.y,z:(q.z+b.z)/2},two=(D,ups,fov)=>find(at,1.62,b.a+PI/2,{D,ups,look:.8,front:.05,side:.3,fov,need:[V(q.x,q.y+1.5,q.z),V(b.x,q.y+1.5,b.z)]}),L=()=>two([2.5,2.1,1.7,1.4],[1.1,.8,1.4],54)||two([1.2,1.0,.8],[1.5,1.8],66);A.custom={low:()=>L()||shot('wide')};
      A.up.push((t,fr)=>{if(!fr&&t>6.5&&!A.said){A.said=true;e.play('nod')}})},
    // the meeting itself is there already (hours.js); if it is not, a few people are
    meeting(){A.hideHero=true;at(12);const q=A.at,m=npcs().filter(n=>n.p!==A.p&&n.p.root.visible&&hypot(n.p.S.x-q.x,n.p.S.z-q.z)<6.5).length;if(m<7)ring(8-m,{you:false});A.up.push((t,fr)=>{if(!fr&&t>10&&!A.rung){A.rung=true;A.p.play('nod')}})},
    // the inspector counts windows: first the windows, all of them, then the inspector
    dark(){at(21);const q=A.at,c=city(),y=q.yaw||0;A.hideHero=true;let b=null;for(let i=0;i<32;i++)for(const d of[1.6,2,2.5,3]){const a=y+(i%2?-1:1)*floor((i+1)/2)*PI/16,x=q.x+sin(a)*d,z=q.z+cos(a)*d;if(!free(x,z,q.y)||npcs().some(n=>n.p.S!==A.S&&abs((n.p.S.y||0)-q.y)<1&&hypot(n.p.S.x-x,n.p.S.z-z)<.8))continue;let open=0;for(let k=0;k<8;k++)open+=min(c.clear(V(x,q.y+1.5,z),d0.set(sin(k*PI/4),0,cos(k*PI/4)),3),3);const sc=open/8+cos(a-y)*.4;if(!b||sc>b.sc)b={sc,x,z}}
      const w0=facade();
      const e=b&&extra({sex:0,build:1,height:1.03,face:0,skin:2,hair:1,hairC:0,top:1,shirt:1,sleeves:1,legs:1,pants:3,feet:1,shoes:3,outer:1,outerC:7,hat:0,beard:0},b.x,q.y,b.z,atan2(q.x-b.x,q.z-b.z)+1.2,{clip:'write'});A.custom={high:()=>w0||shot('wide')};if(e)A.custom.face=()=>find({x:b.x,y:q.y,z:b.z},1.66,e.S.yaw,{D:[1.45,1.25,1.05],ups:[1.6,1.75],look:.84,front:1.2,fov:46})||shot('wide');
      A.up.push((t,fr)=>dim(fr?1:ss(.8,3.6,t)));A.end=()=>dim(0)},
    // forty people in their good clothes, and one of them with a tray
    names(){A.hideHero=true;at(20.8);const mei=npcs().find(n=>n.id=='meifong')?.p.look;ring(14,{from:1.7,to:5.6,you:false});const e=(A.crowd||[])[0];if(!e||!mei)return;e.set({...mei});e.play('carry',true);const S=e.S;S.look=0;A.custom={face:()=>find({x:S.x,y:S.y,z:S.z},1.6,S.yaw,{D:[1.6,1.35,1.15],ups:[1.5,1.7],look:.8,front:1.2,fov:46})||shot('wide')}},
    // a window for every name
    windows(){A.hideHero=true;at(20.8);const w0=facade();if(!w0)return false;const n=9;A.custom={high:()=>w0};A.up.push((t,fr)=>{const k=fr?1:clamp((t-1.6)/6.4,0,1);dim(1-floor(k*n)/n,true)});A.end=()=>dim(0)},
    letter(){A.up.push((t,fr)=>{if(fr)return;A.S.look=0})},
    // one ring of the bell, and people of every age look at their hands
    bell(){A.hideHero=true;ring(8,{from:1.7,to:4.6});A.up.push((t,fr)=>{if((fr||t>3.6)&&!A.hands){A.hands=true;for(const p of A.crowd||[]){p.play('hands');if(fr)for(let i=0;i<8;i++)p.update(.12)}}})},
    last(){A.hideHero=true;at(18.98);open_();ring(8,{from:1.6});plane([6.4,12.4],'high',(t,fr)=>{const h=fr||t>6&&t<12;for(const e of A.cast)e.p.hold=h&&(e.p.c?.t??1)>.8});let up=false;A.up.push((t,fr)=>{if(!up&&(fr||t>4.6)){up=true;for(const p of A.crowd||[]){p.play('up');if(fr)for(let i=0;i<9;i++)p.update(.12)}}});
      const q=A.at;A.custom={high:()=>find(q,A.h,q.yaw||0,{D:[3.9,3.4,2.9,2.4,1.9],ups:[.45,.8,1.1],look:.98,front:.15,side:.9,sky:26,fov:66})||shot('wide')}},
    note(){let up=false;const s=hero().p.S,h0=[s.x,s.z,s.yaw];if(open_()){const q=A.at,y=q.yaw||0;for(let i=0;i<24;i++){const a=y+(i%2?-1:1)*floor((i+1)/2)*PI/12,x=q.x+sin(a)*1.3,z=q.z+cos(a)*1.3;if(!free(x,z,q.y))continue;s.x=x;s.z=z;s.yaw=a+PI;A.yaw=A.S.yaw=q.yaw=a;break}}ring(6,{from:1.5,to:4.2,you:false});A.up.push((t,fr)=>{if(!up&&(fr||t>3.7)){up=true;for(const p of[...(A.crowd||[]),hero().p]){p.play('up');if(fr)for(let i=0;i<9;i++)p.update(.12)}}});A.end=()=>{hero().p.play(null);[s.x,s.z,s.yaw]=h0}},
    jet(){const q=A.at,c=city();
      // people come to look: a ring of neighbours on free roof, facing the chalk line
      A.hideHero=true;{const y=q.yaw||0;q.yaw=y+PI;ring(8);q.yaw=y}
      {const g=add(new T.Group());g.position.set(q.x,q.y+.022,q.z);g.rotation.y=(q.yaw||0)+.06;const l=mesh(new T.PlaneGeometry(2.6,.045),mat([.86,.85,.80],.6,{transparent:true,alpha:.7}),0,0,.24,g);l.rotation.x=-PI/2}
      const h0=CLIPS[A.clip]?.hold||8,hold=[h0,h0+HOLD];plane(hold,'low',(t,fr)=>{A.p.hold=fr||t<hold[1]})},
    plate(){const c=city(),pl=c.places.A3?.at||A.at&&[A.at.x,A.at.y,A.at.z],lv=3,y=lv*2.8,N=Math.sqrt(c.solid.length),I=(i,j)=>j*N+i;let best=null;
      const free=(i,j)=>i>0&&j>0&&i<N-1&&j<N-1&&!c.solid[I(i,j)]&&!(c.cover[I(i,j)]&&c.covH[I(i,j)]>=lv)&&![...[c.bridge.get(I(i,j))]].some(b=>b&&abs(max(b.h0,b.h1)-lv)<1.6),wall=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&c.solid[I(i,j)]&&c.topH(I(i,j))>lv;
      const all=[];for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++)for(const ax of[0,1]){const[a,b]=ax?[0,1]:[1,0];if(!free(i,j)||!wall(i+a,j+b)||!wall(i-a,j-b))continue;for(const s of[1,-1]){let m=0;while(m<3&&free(i+b*s*(m+1),j+a*s*(m+1)))m++;if(m<1)continue;const X=(i+.5)*2.8,Z=(j+.5)*2.8;for(const[D,w,v]of[[3.5,-.25,1.75],[3.5,.3,2.1],[2.7,-.2,1.75],[2.7,.2,1.3],[2.2,0,1.8]]){if(D>m*2.8+1)continue;const p=V(X+a*w+b*s*D,y+v,Z+b*w+a*s*D);if(okAt(p))all.push({sc:-hypot(X-pl[0],Z-pl[2])*.12+D*.3,p,X,Z,a,b,s,m})}}}
      best=clearest(all,c=>[[1.1,1.5],[-1.1,1.5],[1,1],[-1,1],[1.3,1.3],[-1.3,1.3],[0,1.2],[.6,2.0],[-.6,2.0],[.7,.4],[-.7,.4]].map(([g,v])=>V(c.X+c.a*g,y+v,c.Z+c.b*g)),160);
      if(!best)return false;const{X,Z,a,b,s}=best,o=(g,v,l)=>V(X+a*g+b*l,y+v,Z+b*g+a*l),yaw=atan2(a,b),yip=npcs().find(n=>n.id==(A.cue.actor||'yip'))?.p.look,warm={p:V(X,y+2.1,Z),c:V(1.25,.85,.5)};
      // two small balconies, one lit room behind each
      for(const e of[1,-1]){const g=add(new T.Group());g.position.set(X+a*e*1.4,y,Z+b*e*1.4);g.rotation.y=yaw+(e>0?PI:0);const w=[.42,.27,.17],p=e>0?[.36,.5,.44]:[.52,.36,.27];box(1.35,.08,.6,w,0,-.02,.28,g);box(1.35,.74,.05,p,0,.4,.55,g);for(const q of[-.65,.65])box(.05,.74,.55,p,q,.4,.28,g);box(1.45,.06,.1,w,0,.79,.56,g);box(1.1,1.5,.03,e>0?[.95,.66,.34]:[.98,.74,.42],0,1.5,.02,g,1);for(const q of[-.58,.58])box(.08,1.62,.08,w,q,1.5,.05,g);box(1.26,.08,.08,w,0,2.29,.05,g);
        const look=e>0?yip||randomLook():{...randomLook(()=>.37),sex:0,build:2,hair:0,hat:0,beard:0,face:9};extra(look,X+a*e*1.12,y,Z+b*e*1.12,yaw+(e>0?PI:0),{clip:'pole',warm,bare:true})}
      const bam=[.80,.66,.36],pole=rod(o(-.9,1.18,.12),o(.95,1.12,.12),.02,bam),dish=add(new T.Group()),disc=(r1,r2,h,c,yy)=>mesh(new T.CylinderGeometry(r1,r2,h,16),mat(c,.25),0,yy,0,dish);disc(.15,.09,.035,[.95,.93,.86],.02);disc(.115,.115,.03,[.32,.55,.22],.045);for(const[x,z]of[[.03,.02],[-.05,.03],[.0,-.05]]){const m=box(.10,.03,.035,[.42,.66,.26],x,.07,z,dish);m.rotation.y=x*40}for(const z of[.075,.1])rod(V(-.15,.075,z),V(.15,.085,z+.01),.005,[.6,.25,.14],dish);for(const e of[1,-1])rod(V(0,.0,0),V(e*.1,-.06,0),.006,bam,dish);
      A.up.push((t,fr)=>{const k=fr?.5:ss(1.1,6.6,t),sag=.10*sin(k*PI),wob=fr?0:.012*sin(t*5.2)*(k>0&&k<1?1:.2);pole.set(o(-.9,1.18-sag*.3,.12),o(.95,1.12+wob,.12));dish.position.copy(o(-.72+k*1.42,1.225-sag*.55+wob*k,.12));dish.rotation.set(wob*2,yaw,wob*3)});
      A.custom={gap:()=>({p:best.p.clone(),t:o(0,1.22,.1),fov:cam.aspect<1?86:52})};A.noActor=true},
    kite(){const q=A.at,s=[],red=mat([.86,.17,.12],.55),K=add(new T.Group()),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([0,.75,0,-.52,.18,.05,0,.18,.0,.52,.18,.05,0,-.75,0],3));geo.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);geo.computeVertexNormals();mesh(geo,red,0,0,0,K);rod(V(0,.75,-.01),V(0,-.75,-.01),.012,[.75,.6,.32],K);rod(V(-.52,.18,.04),V(.52,.18,.04),.012,[.75,.6,.32],K);K.scale.setScalar(1.5);
      for(let i=0;i<9;i++)s.push(mesh(new T.BoxGeometry(.16,.06,.02),mat(i%2?[.95,.85,.6]:[.25,.35,.6],.5)));const line=rod(V(0,0,0),V(0,1,0),.006,[.95,.92,.85],A.g,.8),H=V(),L=V();
      // it flies where there is sky, seen from behind the flier's shoulder
      const all=[];for(let i=0;i<24;i++){const a=i*PI/12,sa=sin(a),ca=cos(a);for(const D of[3.2,2.5,1.9,1.4])for(const sd of[.8,-.8,.3]){const p=V(q.x-sa*D+ca*sd,q.y+.8,q.z-ca*D-sa*sd);if(okAt(p)&&sees(p,V(q.x,q.y+1.4,q.z)))all.push({sc:D*.4+.4*cos(a-(q.yaw||0)-PI),p,a})}}
      const see=c=>[V(q.x,q.y+1.4,q.z),V(q.x,q.y+.7,q.z),V(q.x+sin(c.a)*8,q.y+9.8,q.z+cos(c.a)*8),V(q.x+sin(c.a)*5,q.y+6,q.z+cos(c.a)*5),V(q.x+sin(c.a)*2.5,q.y+4,q.z+cos(c.a)*2.5)],K0=clearest(all,see,60);if(!K0)return false;const dir=K0.a;A.yaw=A.S.yaw=dir;A.hideHero=true;
      A.up.push((t,fr)=>{const e=fr?.8:ss(.4,6.5,t),h=2.2+e*7.6,d=1.5+e*6.5,sw=fr?.3:sin(t*1.15)*.9*e+sin(t*2.7)*.2;H.set(q.x+sin(dir)*.32+cos(dir)*-.2,q.y+1.72*(A.h/1.65),q.z+cos(dir)*.32+sin(dir)*.2);K.position.set(q.x+sin(dir)*d+cos(dir)*sw,q.y+h+(fr?0:.25*sin(t*1.9)),q.z+cos(dir)*d-sin(dir)*sw);K.rotation.set(.5,dir+PI,(fr?.2:sin(t*1.15+.6)*.35),'YXZ');L.copy(K.position);line.set(H,L);s.forEach((m,i)=>{const u=(i+1)*.26;m.position.set(K.position.x-cos(dir)*sw*.10*i+sin(dir)*u*.3+cos(dir)*(fr?.1:sin(t*3-i*.7)*.10),K.position.y-1.05-u*.9,K.position.z+sin(dir)*sw*.10*i+cos(dir)*u*.3);m.rotation.set(0,dir,fr?.3:sin(t*4-i)*.7)})});
      A.custom={kite:()=>({p:K0.p.clone(),t:V(q.x+sin(dir)*3.4,q.y+4.3,q.z+cos(dir)*3.4),fov:72})}},
    tap(){const c=city(),pr=c.places.home?.obj[1]?.wall;if(!pr)return false;const g=add(new T.Group());g.position.set(pr.x,0,pr.z);const y0=c.places.home.level*2.8;g.position.y=y0;g.rotation.y=pr.yaw;const br=[.82,.62,.27],en=[.90,.89,.82];
      box(.62,.05,.44,[.40,.27,.18],0,.70,.22,g);for(const x of[-.27,.27])box(.05,.70,.05,[.34,.22,.15],x,.35,.38,g);mesh(new T.PlaneGeometry(.95,.72),mat([.62,.70,.60],.3),0,1.12,.012,g);for(let i=0;i<=5;i++)box(.012,.72,.006,[.45,.52,.45],-.475+i*.19,1.12,.018,g,.3);for(let i=0;i<=4;i++)box(.95,.012,.006,[.45,.52,.45],0,.76+i*.18,.018,g,.3);
      mesh(new T.LatheGeometry([[.03,0],[.15,.01],[.2,.09],[.215,.13],[.225,.13],[.205,.08],[.155,0]].map(p=>new T.Vector2(...p)),22),mat(en,.25),0,.727,.24,g);const pool=mesh(new T.CircleGeometry(.17,22),mat([.45,.33,.18],.45),0,.76,.24,g);pool.rotation.x=-PI/2;
      rod(V(0,1.22,0),V(0,1.22,.15),.022,br,g);rod(V(0,1.22,.13),V(0,1.22,.235),.026,br,g);rod(V(0,1.23,.235),V(0,1.155,.24),.021,br,g);rod(V(0,1.22,.13),V(0,1.30,.13),.014,br,g);const cr=add(new T.Group());g.add(cr);cr.position.set(0,1.30,.13);rod(V(-.055,0,0),V(.055,0,0),.011,br,cr);rod(V(0,0,-.055),V(0,0,.055),.011,br,cr);
      const w=mat([.45,.30,.15],.55,{transparent:true,alpha:.85}),st=mesh(new T.CylinderGeometry(.013,.010,1,8),w,0,0,.24,g),dr=[];for(let i=0;i<12;i++)dr.push(mesh(new T.SphereGeometry(.007,5,4),w,0,0,.24,g));const brown=new T.Color(.42,.27,.13),clear=new T.Color(.72,.86,.90);
      A.up.push((t,fr)=>{const T0=fr?6:t;cr.rotation.y=ss(.3,1.3,T0)*4.5;const cough=T0>1.4&&T0<3?(sin(T0*23)+sin(T0*37)>.3?1:0):0,run=T0>=3?1:cough,k=ss(3.2,5.2,T0);w.uniforms.c.value.copy(brown).lerp(clear,k);w.uniforms.a.value=.9-.25*k;const lv=.745+.055*ss(1.4,7,T0),top=1.155;st.visible=!!run;pool.visible=T0>1.5;st.scale.set(T0<3?.7:1+.08*sin(T0*31),top-lv,T0<3?.7:1);st.position.y=(top+lv)/2;pool.position.y=lv;pool.scale.setScalar(.9+.15*ss(1.4,7,T0));pool.material.uniforms.c.value.copy(brown).lerp(clear,k*.8);dr.forEach((m,i)=>{const u=(T0*2.6+i/12)%1,a=i*2.4;m.visible=!!run;m.position.set(cos(a)*u*.09,lv+.06*sin(u*PI),.24+sin(a)*u*.09)})});
      A.custom={tap:()=>{const n=V(sin(pr.yaw),0,cos(pr.yaw)),r=V(cos(pr.yaw),0,-sin(pr.yaw)),q=V(pr.x,y0,pr.z),P=V();for(const D of[1.05,.9,.75])for(const s of[.42,-.42,0]){P.copy(q).addScaledVector(n,D).addScaledVector(r,s);P.y=y0+1.32;if(okAt(P)&&sees(P,V(pr.x+n.x*.24,y0+1.15,pr.z+n.z*.24),.3))break}return{p:P.clone(),t:q.clone().addScaledVector(n,.18).setY(y0+1.02),fov:cam.aspect<1?64:56}}};A.hideHero=true;A.noActor=true},
    table(){const c=city(),sq=c.places.square.at,g=rpg.g,W=small?3:5,ok=t=>{try{return !t.if||t.if(g)}catch{return false}};let l=(story.farewell?.table||[]).filter(ok).map(t=>npcs().find(n=>n.id==t.npc)?.p.look).filter(Boolean);if(!l.length)l=npcs().filter(n=>n.id).map(n=>n.p.look);
      // the best open ground for a long table
      let best=null;for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++)for(const ax of[0,1]){const X=sq[0]+i*.5,Z=sq[2]+j*.5;let bad=hypot(i,j)*.05;for(let u=-W/2-.6;u<=W/2+.6;u+=.4)for(const v of[-1,-.5,0,.5,1]){const p={x:X+(ax?v:u),z:Z+(ax?u:v),y:0},x=p.x,z=p.z;if(c.space(x,.5,z)!=-1){bad+=3;continue}c.collide(p,.2);if(hypot(p.x-x,p.z-z)>.01)bad++}if(!best||bad<best.bad)best={bad,X,Z,ax}}
      const{X,Z,ax}=best,G=add(new T.Group());G.position.set(X,0,Z);G.rotation.y=ax?PI/2:0;const at=(u,y,v)=>V(u,y,v).applyAxisAngle(UP,G.rotation.y).add(G.position),wood=[.50,.31,.19],warm=u=>({p:at(u,1.9,0),c:V(1.5,1.0,.55)});
      for(let i=0;i<W;i++){const u=i-W/2+.5;box(.98,.05,.86,i%2?[.55,.35,.21]:wood,u,.735+(i%2)*.008,0,G,.1);for(const x of[-.42,.42])for(const z of[-.36,.36])box(.05,.72,.05,[.36,.22,.14],u+x,.36,z,G)}
      const food=[[.86,.62,.30],[.92,.90,.84],[.55,.70,.36],[.95,.80,.35],[.80,.45,.28],[.88,.52,.22],[.95,.93,.88]],disc=(r,h,col,u,y,v,gl=.2)=>mesh(new T.CylinderGeometry(r,r*.75,h,14),mat(col,gl),u,y,v,G);
      for(let i=0;i<W*3;i++){const u=-W/2+.3+i*(W-.6)/(W*3-1),v=[-.05,.12,-.14][i%3];disc(.13,.03,[.93,.92,.86],u,.785,v);disc(.10,.05,food[i%food.length],u,.81,v)}
      // paper lanterns on a string
      for(let i=0;i<W+1;i++){const u=-W/2+i,y=2.45-.16*sin(i/W*PI);const o=mesh(new T.SphereGeometry(.13,12,9),mat([1,.52,.25],1),u,y,0,G);o.scale.y=1.15;if(i)rod(V(u-1,2.45-.16*sin((i-1)/W*PI)+.16,0),V(u,y+.16,0),.006,[.16,.12,.14],G)}for(const e of[-1,1])rod(V(e*(W/2+.02),0,0),V(e*(W/2+.02),2.62,0),.025,[.42,.30,.2],G);
      const n=min(l.length,W*2);for(let i=0;i<n;i++){const sd=i%2?1:-1,k=floor(i/2),cnt=Math.ceil(n/2),u=(k-(cnt-1)/2)*(W-.2)/max(cnt,1),p=at(u,0,sd*.72),yw=atan2(X-p.x+at(u,0,0).x-X,Z-p.z+at(u,0,0).z-Z);const q=V(u,.21,sd*.74);box(.32,.42,.32,[.30,.48,.44],q.x,q.y,q.z,G);const e=extra(l[i],p.x,0,p.z,yw,{sit:1,warm:warm(u),clip:'eat'});e.S.t=i*3.1;for(let k=0;k<i%5;k++)e.update(.37);if(!CLIPS.eat&&i%3==0)A.talkers=(A.talkers||[]).concat(e)}
      A.up.push((t,fr)=>{for(const e of A.talkers||[])e.S.talk=fr?.6:.5+.5*sin(t*.9+e.S.ph*6);A.cast.forEach((e,i)=>e.p.S.look=fr?0:.7*sin(t*.5+i*1.7))});
      const see=[at(0,1.0,0),at(-W/2+.4,1.1,.7),at(W/2-.4,1.1,.7),at(-W/2+.4,1.1,-.7),at(W/2-.4,1.1,-.7),at(0,2.3,0)],cs=(us,ys,vs,ty,fov)=>()=>{const l=[];for(const u of us)for(const m of[1,-1])for(const v of vs)for(const z of[1,-1])for(const y of ys){const p=at(u*m,y,v*z);if(okAt(p)&&sees(p,at(0,1.1,0),.4)&&!A.cast.some(e=>hypot(e.p.S.x-p.x,e.p.S.z-p.z)<.75))l.push({sc:-abs(y-1.9)*.3+Math.random()*.01,p,t:at(u*m*.12,ty,0),fov:cam.aspect<1?fov+18:fov})}return clearest(l,()=>see,40)||{p:at(0,3.2,.4),t:at(0,.8,0),fov:75}};
      A.custom={table:cs([W/2+1.9,W/2+1.4,W/2+.9],[1.7,2.1],[1.5,1.0,2.0],.95,56),table2:cs([.6,1.2,0],[1.5,1.9],[2.7,2.3,3.1],.95,58)};A.custom.wide=A.custom.table;A.hideHero=true;A.noActor=true}};

  /* ---- play */
  const el=document.createElement('div');el.className='stage';el.hidden=true;const cap=document.createElement('p'),hint=document.createElement('small');cap.setAttribute('role','status');cap.setAttribute('aria-live','polite');hint.textContent='Any key to skip';el.append(cap,hint);root.append(el);
  let born=0;el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();skip()});
  function play(cue,done){if(A||!cue)return false;if(cue.once&&rpg.g.flag('staged_'+(cue.fx||cue.clip)))return false;
    const q={...(SCENES[cue.fx]||{}),...cue},me=q.actor=='me'||!q.actor,n=me?null:npcs().find(n=>n.id==q.actor);if(!me&&!n&&!/^(plate|table|tap)$/.test(q.fx))return false;const p=me||!n?hero().p:n.p,s=p.S;
    A={cue:q,x0:s.x,z0:s.z,g:new T.Group(),cast:[],up:[],t:0,done,p,S:s,yaw0:s.yaw,h:1.62*p.look.height,at:{x:s.x,y:s.y||0,z:s.z,yaw:s.yaw},clip:q.clip,shake:0,shots:[],frozen:still()};scene.add(A.g);
    try{const plan=()=>{const w=typeof q.shot=='string'||!q.shot?[[q.shot||'wide',q.secs||6]]:q.shot;if(A.frozen){const k=A.custom?Object.keys(A.custom)[0]:q.fx=='jet'?'low':'wide';A.shots=[{kind:k,secs:5.5,s:shot(k)}]}else A.shots=w.map(([kind,secs])=>({kind,secs,s:shot(kind)}))};
      // the jet asks for the shots as it flies; the other scenes bring their own
      if(q.fx=='jet'||q.fx=='kite'){A.moved=!me;if(!me)stand(8)}
      if(q.fx=='jet'){FX.jet();plan()}else{if(FX[q.fx]&&FX[q.fx]()===false){drop();return false}plan()}
      if(A.shots.some(x=>!x.s))throw Error('no shot for '+(q.fx||q.clip))}catch(e){console.error(e);drop();return false}
    A.len=A.frozen?5.5:q.secs||A.shots.reduce((t,x)=>t+x.secs,0);A.caps=typeof q.cap=='string'?[[0,q.cap]]:q.cap||[];if(!A.noActor&&A.clip){const name=A.frozen&&A.clip=='solo'?'overhead':CLIPS[A.clip]?A.clip:FALL[A.clip]||null;if(name){p.play(name,A.clip=='solo'?false:A.cue.clip&&cue.clip?undefined:true);A.playing=true;if(A.frozen){p.hold=true;for(let i=0;i<24;i++)p.update(.35)}}}A.auto=p.auto;p.auto=false;
    if(cue.once)rpg.g.setFlag('staged_'+(cue.fx||cue.clip));el.hidden=false;born=performance.now();cap.textContent='';requestAnimationFrame(()=>el.classList.add('on'));api.on=true;return true}
  function drop(){const a=A;A=null;if(!a)return null;a.end?.();for(const e of a.cast)scrap(e.p);a.g.traverse(o=>{o.geometry?.dispose();if(o.material&&!blobMat(o))o.material.dispose()});a.g.removeFromParent();a.S.yaw=a.yaw0;a.p.hold=false;a.p.auto=a.auto;if(a.moved){a.S.x=a.x0;a.S.z=a.z0}return a}
  // the round shadows share one geometry and material with the rest of the city
  const blobMat=o=>o.material.isMeshBasicMaterial;
  function finish(){const a=A;if(!a)return;api.on=false;if(a.playing)a.p.play(null);drop();el.classList.remove('on');el.hidden=true;try{onEnd()}finally{a.done?.()}}
  function skip(){if(A&&performance.now()-born>250)finish()}
  const M=new T.Matrix4(),P=V(),tg=V();
  function step(dt){const a=A;if(!a)return;try{a.t+=dt;if(a.yaw!=null)a.S.yaw=a.yaw;if(a.t>=a.len)return finish();
      let k=0,t0=0;while(k<a.shots.length-1&&a.t>=t0+a.shots[k].secs)t0+=a.shots[k++].secs;const x=a.shots[k].s,u=a.frozen?0:(a.t-t0)/a.shots[k].secs;
      for(const f of a.up)f(a.t,a.frozen);for(const e of a.cast){e.p.update(a.frozen&&a.t>.1?0:dt);lit(e.p,e.room,e.warm)}
      const c=a.caps.filter(([t])=>a.frozen?true:t<=a.t);const line=a.frozen&&a.cue.fx=='jet'?a.caps[1]||c[0]:c[c.length-1];if(line&&cap.textContent!==line[1])cap.textContent=line[1];
      // a slow push in, along a line that is known to be free
      P.copy(x.p);tg.copy(x.t);if(!a.frozen)P.lerp(tg,.05*u);if(a.shake){P.x+=a.shake*sin(a.t*61);P.y+=a.shake*sin(a.t*73+1);tg.y+=a.shake*2*sin(a.t*67)}
      cam.position.copy(P);M.lookAt(P,tg,UP);cam.quaternion.setFromRotationMatrix(M);if(abs(cam.fov-x.fov)>.01){cam.fov=x.fov;cam.updateProjectionMatrix()}cam.updateMatrixWorld();api.heroSeen=!a.hideHero&&hypot(P.x-hero().p.S.x,P.z-hero().p.S.z)>.6}
    catch(e){console.error(e);finish()}}
  const api={on:false,heroSeen:true,play,skip,step,get shots(){return A?.shots},get len(){return A?.len||0},get caption(){return cap.textContent}};return api}
