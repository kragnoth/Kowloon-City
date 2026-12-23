// Camera, movement and picking. The rig is a modern third-person one: free look, over the shoulder, never inside a wall.
import * as T from 'three';
import {SIGNS} from './city.js';
const {sin,cos,PI,abs,min,max,hypot,atan2,exp,tan}=Math,clamp=(x,a,b)=>min(b,max(a,x)),wrap=a=>atan2(sin(a),cos(a)),ease=(k,dt)=>1-exp(-k*dt),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const UP=new T.Vector3(0,1,0),DOWN=new T.Vector3(0,-1,0),H28=2.8,TABLE=.86,LIFT=[0,.38,-.3,-.55];
export const DEFAULTS={sensitivity:1,invertY:false,alwaysRun:false,mouseLook:'capture',shoulder:'auto',fov:64,recentre:true,reducedMotion:false};
export class Control{
  constructor({canvas,cam,settings=DEFAULTS,onAct=()=>{},onMenu=()=>{},listen=true}){Object.assign(this,{canvas,cam,set:settings,onAct,onMenu});
    this.yaw=0;this.pitch=.12;this.zoom=2.9;this.len=2.9;this.side=1;this.off=0;this.lift=this.liftT=0;this.v=0;this.y=0;this.fov=settings.fov;this.idle=9;this.talk=0;this.enabled=true;this.ptr=null;this.hold=0;
    this.d=new T.Vector3();this.r=new T.Vector3();this.o=new T.Vector3();this.p=new T.Vector3();this.q=new T.Vector3();this.e=new T.Euler(0,0,0,'YXZ');this.ray=new T.Vector3();if(listen)this.listen()}
  get locked(){return document.pointerLockElement===this.canvas}
  get firstPerson(){return this.zoom<.75}
  look(dx,dy){const k=.0024*this.set.sensitivity;this.yaw=wrap(this.yaw-dx*k);this.pitch=clamp(this.pitch+dy*k*(this.set.invertY?-1:1),-1.15,1.2);this.idle=0}
  capture(){if(this.set.mouseLook!='capture'||this.locked||!this.canvas.requestPointerLock)return;try{this.canvas.requestPointerLock()?.catch?.(()=>{})}catch{}}
  release(){if(this.locked)document.exitPointerLock()}
  listen(){const c=this.canvas,down=new Map();
    c.addEventListener('contextmenu',e=>e.preventDefault());
    c.addEventListener('pointerdown',e=>{if(!this.enabled||e.pointerType=='touch'&&e.clientX<innerWidth*.42)return;c.focus({preventScroll:true});
      if(this.locked){if(e.button==0)this.onAct(this.hit,innerWidth/2,innerHeight/2);else if(e.button==2){this.release();this.onMenu(this.hit,innerWidth/2,innerHeight/2)}return}
      const s={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,b:e.button,t:performance.now(),moved:false,touch:e.pointerType=='touch'};down.set(e.pointerId,s);c.setPointerCapture(e.pointerId);
      if(s.touch)s.timer=setTimeout(()=>{if(!s.moved){s.done=true;this.onMenu(this.pick(s.x,s.y),s.x,s.y)}},450)});
    addEventListener('mousemove',e=>{if(this.enabled&&this.locked&&abs(e.movementX)<400)this.look(e.movementX,e.movementY)});
    c.addEventListener('pointermove',e=>{const s=down.get(e.pointerId);if(!s){if(e.pointerType!='touch')this.ptr=[e.clientX,e.clientY];return}
      if(!s.moved&&hypot(e.clientX-s.x,e.clientY-s.y)>(s.touch?10:5)){s.moved=true;clearTimeout(s.timer)}
      if(s.moved&&this.enabled)this.look((e.clientX-s.lx)*(s.touch?2.6:2),(e.clientY-s.ly)*(s.touch?2.2:1.8));s.lx=e.clientX;s.ly=e.clientY});
    const up=e=>{const s=down.get(e.pointerId);if(!s)return;down.delete(e.pointerId);clearTimeout(s.timer);if(s.moved||s.done||!this.enabled||e.type=='pointercancel')return;const h=this.pick(s.x,s.y);
      if(s.b==2)this.onMenu(h,s.x,s.y);else if(this.set.mouseLook=='capture'&&!s.touch&&(!h||!h.target||h.reach>2.6))this.capture();else this.onAct(h,s.x,s.y)};
    c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('pointerleave',()=>this.ptr=null);
    c.addEventListener('wheel',e=>{if(!this.enabled||e.shiftKey)return;e.preventDefault();this.zoom=clamp(this.zoom*(1+clamp(e.deltaY,-120,120)*.0016)+(this.zoom<.75&&e.deltaY>0?.5:0),.6,5.5);if(this.zoom<1.05&&e.deltaY<0)this.zoom=.6},{passive:false})}

  /* ---------- a pad, if one is plugged in: merge the answer into the input for move() */
  pad(){const g=[...(navigator.getGamepads?.()||[])].find(g=>g&&g.connected&&g.axes.length>3);if(!g)return null;const st=(a,b)=>{const x=g.axes[a],y=g.axes[b],m=hypot(x,y),k=m<.16?0:min(1,(m-.16)/.8)/m;return[x*k,y*k]},[x,y]=st(0,1),[lx,ly]=st(2,3),b=i=>!!g.buttons[i]?.pressed;return{x,y,lookX:lx*abs(lx),lookY:ly*abs(ly),run:b(10)||b(1)||b(7),act:b(0),menu:b(2),bag:b(3)}}

  /* ---------- walking: s is the hero's state {x,z,y,gy,yaw,spd}; input {x,y,run,lookX,lookY} is relative to the camera.
     lookX/lookY: stick position -1..1, turned into radians per second here */
  move(dt,s,input,city,busy){dt=min(dt,.1);let ix=busy?0:input.x||0,iz=busy?0:input.y||0,m=min(1,hypot(ix,iz));if(m<.14)m=0;const S=this.set;
    const wx=busy?0:input.lookX||0,wy=busy?0:input.lookY||0;this.lx=(this.lx||0)+(wx-(this.lx||0))*ease(18,dt);this.ly=(this.ly||0)+(wy-(this.ly||0))*ease(18,dt);
    if(abs(this.lx)+abs(this.ly)>.004){this.yaw=wrap(this.yaw-this.lx*2.9*S.sensitivity*dt);this.pitch=clamp(this.pitch+this.ly*1.9*S.sensitivity*(S.invertY?-1:1)*dt,-1.15,1.2);this.idle=0}
    const run=!!input.run!==!!S.alwaysRun,want=m*(run?4.3:2.05)*(1-.22*abs(s.climb||0)),v0=this.v||0;this.v=v0+(want-v0)*ease(want>v0?15:20,dt);if(!m&&this.v<.12)this.v=0;
    if(m){const t=atan2(ix,iz)+this.yaw,d=wrap(t-s.yaw),r=clamp(d*14,-13,13)*dt;s.yaw=wrap(s.yaw+(abs(r)>abs(d)?d:r));s.turn+=(clamp(d*2,-1,1)-s.turn)*ease(9,dt);
        // go where the stick points at once; the body turns to follow
        this.mx=sin(t);this.mz=cos(t)}else s.turn*=exp(-dt*7);
    const mx=this.mx||0,mz=this.mz||0,x0=s.x,z0=s.z,at=(x,z,y)=>{const q={x,z,y};city.collide(q,.22);q.y=city.floorY(q.x,q.z,y);return q.y===null||city.space(q.x,q.y+.5,q.z)==-2?null:q};
    // short steps, so that nothing thin is ever stepped through at a low frame rate
    let left=this.freeing?0:this.v*dt;for(let n=0;left>1e-5&&n<8;n++){const k=min(left,.09);left-=k;let b=at(s.x+mx*k,s.z+mz*k,s.gy),got=b?(b.x-s.x)*mx+(b.z-s.z)*mz:-1;
      if(got<k*.6&&m){let best=null,bg=max(got,0)+k*.08;
        // an edge with nothing to push against: slide along it
        if(!b)for(const a of[.5,-.5,1,-1,1.4,-1.4]){const q=at(s.x+(mx*cos(a)+mz*sin(a))*k*cos(a),s.z+(mz*cos(a)-mx*sin(a))*k*cos(a),s.gy);if(!q)continue;const g=(q.x-s.x)*mx+(q.z-s.z)*mz;if(g>bg){bg=g;best=q}}
        // caught on a door frame or crate: feel for a way round, a hand's width either side
        if(!best)for(const w of[.07,-.07,.16,-.16,.28,-.28]){const px=-mz,pz=mx,q=at(s.x+px*w,s.z+pz*w,s.gy);if(!q||abs((q.x-s.x)*px+(q.z-s.z)*pz-w)>.02)continue;const f=at(q.x+mx*.16,q.z+mz*.16,q.y);if(!f||(f.x-q.x)*mx+(f.z-q.z)*mz<.13)continue;const g=Math.sign(w)*min(abs(w),k*.9),e=at(s.x+px*g,s.z+pz*g,s.gy);if(e){best=e;break}}
        if(best)b=best}
      if(!b)break;s.x=b.x;s.z=b.z;s.gy=b.y}
    // safety net: held stick, no ground covered, and truly boxed in (not just facing a wall): glide to the nearest open spot
    if(m&&!this.freeing){const a=this.anchor;if(!a||hypot(s.x-a.x,s.z-a.z)>.3||abs(s.gy-a.y)>.5)this.anchor={x:s.x,z:s.z,y:s.gy,t:0,h:[0,0,0,0]};else{a.t+=dt;a.h[Math.round(atan2(mx,mz)/PI*2+4)%4]+=dt;const all=a.h.every(q=>q>.35);if(a.t>1.5){a.t=.75;if(all||!this.roomy(s.x,s.z,s.gy,city)){this.freeing=this.open_(s,city,all?.5:.15);a.h.fill(0)}}}}else if(!m)this.anchor=null;
    if(this.freeing){const g=this.freeing,dx=g.x-s.x,dz=g.z-s.z,l=hypot(dx,dz),k=min(l,1.6*dt);if(l>1e-4){s.x+=dx/l*k;s.z+=dz/l*k}s.gy=g.y;if(l<=k+1e-4){this.freeing=null;this.anchor=null;this.freed=(this.freed||0)+1}}
    const real=min(hypot(s.x-x0,s.z-z0)/max(dt,1e-4),this.v);this.vx=(s.x-x0)/max(dt,1e-4);this.vz=(s.z-z0)/max(dt,1e-4);
    // the legs keep to the ground actually covered: no treading on the spot against a wall
    s.spd=real<this.v*.85?s.spd+(real-s.spd)*ease(16,dt):this.v;if(s.spd<.03)s.spd=0;
    const y0=s.y||0,gap=s.gy-y0;s.y=y0+clamp(gap,-(3.4+abs(gap)*12)*dt,(3.4+abs(gap)*12)*dt);const vy=(s.y-y0)/max(dt,1e-4);s.climb=(s.climb||0)+(clamp(vy/.8,-1,1)*(s.spd>.2?1:0)-(s.climb||0))*ease(8,dt);return{vy,moving:m>0,running:m>0&&run}}

  // can one walk at least .7 m from here, by any path?
  roomy(x,z,y,city){const G=.09,st=[[x,z,y]],seen=new Set(['0,0']);for(let i=0;i<st.length&&i<420;i++){const[a,b,c]=st[i];if(hypot(a-x,b-z)>.7)return true;for(let k=0;k<8;k++){const q={x:a+cos(k*PI/4)*G,z:b+sin(k*PI/4)*G,y:c};city.collide(q,.22);const f=city.floorY(q.x,q.z,c);if(f===null||hypot(q.x-a,q.z-b)>G+.015||city.space(q.x,f+.5,q.z)==-2)continue;const K=Math.round((q.x-x)/.08)+','+Math.round((q.z-z)/.08);if(!seen.has(K)){seen.add(K);st.push([q.x,q.z,f])}}}return false}
  open_(s,city,r0){for(let r=r0;r<3.2;r+=.15)for(let k=0;k<16;k++){const q={x:s.x+cos(k*PI/8)*r,z:s.z+sin(k*PI/8)*r,y:s.gy};city.collide(q,.24);const f=city.floorY(q.x,q.z,s.gy);if(f!==null&&city.space(q.x,f+.5,q.z)!=-2&&this.roomy(q.x,q.z,f,city))return{x:q.x,z:q.z,y:f}}return null}

  /* ---------- feelers for the rig */
  // how far the pivot can slip sideways (k -1 or 1) from the point o
  side_(o,w,k,city){this.q.copy(this.r).multiplyScalar(k);return min(w,max(0,city.clear(o,this.q,w+.2)-.1))}
  // how long the boom can be from the point o along d
  boom(o,d,want,city,n=5){let L=want;const q=this.q,r=this.r;for(let i=0;i<n;i++){const a=i==1?.12:i==2?-.12:0,b=i==3?.12:i==4?-.12:0;q.set(o.x+r.x*a,o.y+b,o.z+r.z*a);if(i&&city.space(q.x,q.y,q.z)==-2)continue;L=min(L,max(0,city.clear(q,d,L+.1)-.03))}return L}
  lifted(f,l,city){return l>=0?f.y+min(l,max(0,city.clear(f,UP,l+.12)-.1)):f.y-min(-l,max(0,city.clear(f,DOWN,.12-l)-.1))}
  axes(yaw,pitch){this.d.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));this.r.set(cos(yaw),0,-sin(yaw))}

  /* ---------- the rig. partner: {x,y,z,h} while talking */
  rig(dt,s,{height=1,indoor=false,moving=false,running=false,partner=null,first=false},city){const c=this.cam,S=this.set;
    if(first||abs(s.y-this.y)>1.6)this.y=s.y;this.y+=(s.y-this.y)*ease(13,dt);this.idle+=dt;
    // with a free mouse, a pad or touch the view drifts round behind you, gently, and never while you are steering it
    if(S.recentre!==false&&!S.reducedMotion&&moving&&!this.locked&&this.idle>1.1&&!partner){const d=wrap(s.yaw+PI-this.yaw);this.yaw=wrap(this.yaw+d*ease(1.5*ss(-.95,.2,cos(d))*ss(1.1,2,this.idle),dt));this.pitch+=(.13-this.pitch)*ease(.5,dt)}
    const eye=this.y+1.55*height,fp=this.firstPerson,o=this.o,f=this.f||(this.f=new T.Vector3()),yr=first||this.yp===undefined?0:clamp(wrap(this.yaw-this.yp)/max(dt,1e-3),-4,4);this.yp=this.yaw;this.yr=first?0:(this.yr||0)+(yr-(this.yr||0))*ease(14,dt);
    const want=fp?0:indoor?min(this.zoom,2.3):this.zoom,w=fp?0:.42*clamp(this.zoom/2.4,.6,1.15);if(first){this.lift=this.liftT=0;this.off=0;this.len=want}
    let Lc=want,oc=w;
    if(!fp){const fix=S.shoulder=='left'?-1:S.shoulder=='right'?1:0,cen=S.shoulder=='centre',V=2.4,W=2.2,N=6,DT=.14;if(fix)this.side=fix;
      // look ahead: where will the head be shortly, and how much room is there? The boom starts to draw in early enough to arrive without a jerk.
      let alt=want,cur=want,px=s.x,pz=s.z,py=s.gy;const odd=(this.fr=(this.fr||0)+1)&1,still=hypot(this.vx||0,this.vz||0)<.05,ls=LIFT.map(l=>-abs(l)*.45-abs(l-(this.liftT||0))*.35);
      for(let i=0;i<N;i++){const t=i*DT;if(i&&!still){const q={x:px+this.vx*DT,z:pz+this.vz*DT,y:py};city.collide(q,.22);const fy=city.floorY(q.x,q.z,py);if(fy===null||city.space(q.x,fy+.5,q.z)==-2)break;px=q.x;pz=q.z;py=fy}else if(i&&abs(this.yr)<.05)break;
        const ey=eye+(py-s.gy);this.axes(this.yaw+this.yr*min(t,.5),this.pitch);
        // the pivot may rise or sink a little when that buys a longer boom: under a stair, below a ceiling, back to a wall
        if(odd&&(i==0||i==2||i==4))LIFT.forEach((l,k)=>{f.set(px,ey,pz);if(l>0&&city.clear(f,UP,l+.12)<l+.1)ls[k]-=1;else{f.y+=l;ls[k]+=min(this.boom(f,this.d,want,city,1),1.7)*(i?.4:.3)}});
        f.set(px,this.lifted(f.set(px,ey,pz),this.lift,city),pz);const a=cen?0:this.side_(f,w,this.side,city);o.copy(f).addScaledVector(this.r,a*this.side);let L=this.boom(o,this.d,want,city,3),at=a;
        if(L<want-.3&&a>.1){const m=this.boom(f,this.d,want,city,3);if(m>L+.3){L=m;at=.06}}oc=min(oc,at+W*t);Lc=min(Lc,L+V*t);
        if(!odd&&!fix&&!cen&&i&&i<4){const b=this.side_(f,w,-this.side,city);o.copy(f).addScaledVector(this.r,-b*this.side);cur=min(cur,L+at*.8);alt=min(alt,this.boom(o,this.d,want,city,3)+b*.8)}}
      if(odd)this.liftT=LIFT[ls.indexOf(max(...ls))];
      // change shoulders when the other one has clearly more room
      if(odd);else if(alt>cur+.3&&alt<want+w){if((this.sideT=(this.sideT||0)+dt*2)>.18){this.side*=-1;this.sideT=0}}else this.sideT=0}
    // now the real thing: pivot up or down, pivot sideways, boom; each eases, and each is held to what is free at this moment
    this.axes(this.yaw,this.pitch);f.set(s.x,eye,s.z);if(fp||first)this.lift=0;else{this.lift+=(this.liftT-this.lift)*ease(5,dt);f.y=this.lifted(f,this.lift,city);this.lift=f.y-eye}
    this.off+=(oc*(S.shoulder=='centre'?0:this.side)-this.off)*ease(9,dt);if(fp)this.off=0;else{const k=Math.sign(this.off)||1;this.off=k*this.side_(f,abs(this.off),k,city)}o.copy(f).addScaledVector(this.r,this.off);
    if(fp)this.len=0;else{let L0=this.boom(o,this.d,want,city);
      // a door frame has come between: slip the pivot in towards the head before giving up length
      if(L0<this.len-.12&&!first){const o0=this.off;for(const k of[.7,.4,0]){f.set(s.x,eye+this.lift,s.z).addScaledVector(this.r,o0*k);const m=this.boom(f,this.d,want,city);if(m>L0+.25){L0=m;this.off=o0*k;o.copy(f)}}}
      const g=min(Lc,L0);if(first)this.len=L0;else if(g<this.len){this.len=max(g,this.len-max(3,(this.len-g)*8)*dt);this.wait=.25}else if((this.wait=(this.wait||0)-dt)<0)this.len+=(g-this.len)*ease(3.6,dt);this.len=min(this.len,L0)}
    this.p.copy(o).addScaledVector(this.d,this.len);{let k=0;if(!fp){const w=.34,a=city.clear(this.p,this.q.copy(this.r),w+.1),b=city.clear(this.p,this.q.copy(this.r).negate(),w+.1);if(a<w&&b>w)k=-min(w-a,b-w+.06);else if(b<w&&a>w)k=min(w-b,a-w+.06)}this.nudge=first?k:(this.nudge||0)+(k-(this.nudge||0))*ease(8,dt);if(this.nudge&&!fp){const g=Math.sign(this.nudge);this.p.addScaledVector(this.r,g*min(abs(this.nudge),max(0,city.clear(this.p,this.q.copy(this.r).multiplyScalar(g),.5)-.08)))}}if(fp)this.p.addScaledVector(this.d,-.06);
    this.e.set(-this.pitch,this.yaw,0);const q0=this.q0||(this.q0=new T.Quaternion()),q1=this.q1||(this.q1=new T.Quaternion());q0.setFromEuler(this.e);
    let tf=0;if(partner||this.talk>0){if(partner&&(!this.shot||hypot(partner.x-this.shot.t.x,partner.z-this.shot.t.z)>.3||hypot(s.x-this.shot.sx,s.z-this.shot.sz)>.3)){this.shot=this.frame(s,partner,height,city);const a=this.shot.p,b=c.position,l=f.subVectors(a,b).length();if(!first&&l>.05&&city.clear(b,f.divideScalar(l),l)<l-.12||S.reducedMotion)this.talk=1}
      // glide to the two-shot; cut instead when a wall is in the way, and always with reduced motion
      if(!partner&&this.talk==1){const l=f.subVectors(this.shot.p,this.p).length();if(S.reducedMotion||l>.05&&city.clear(this.p,f.divideScalar(l),l)<l-.12)this.talk=0}
      this.talk=first?partner?1:0:clamp(this.talk+(partner?dt:-dt)/.45,0,1);const k=ss(0,1,this.talk);if(this.shot&&k){this.p.lerp(this.shot.p,k);q0.slerp(this.shot.q,k);tf=k}if(!partner&&!this.talk)this.shot=null}
    c.position.copy(this.p);c.quaternion.copy(q0);
    const near=fp||S.reducedMotion?0:7*(1-ss(.6,1.5,this.len)),base=(c.aspect<.8?S.fov+8:S.fov)+(indoor?4:0)+(running&&!S.reducedMotion?3:0)+near;this.fov+=(base-this.fov)*(first?1:ease(5,dt));const fv=tf?this.fov+(this.shot.fov-this.fov)*tf:this.fov;if(abs(c.fov-fv)>.02){c.fov=fv;c.updateProjectionMatrix()}
    c.updateMatrixWorld();
    // fade: 1 solid .. 0 gone; hideHero is for callers that cannot fade
    const near2=hypot(this.p.x-s.x,this.p.y-eye,this.p.z-s.z),fade=this.talk>.5?1:fp?0:ss(.34,.62,near2);return{hideHero:fade<.35,fade}}

  // everything the feelers do not know about: signs, aerials, pots, washing. Triangles near a talk, gathered once.
  clutter(city,c,rad){const o=[],sp=new T.Sphere(),v=new T.Vector3(),r2=rad*rad;city.group.updateMatrixWorld();city.group.traverseVisible(m=>{if(!m.isMesh)return;const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();sp.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);if(sp.center.distanceTo(c)>sp.radius+rad)return;const a=g.attributes.position.array,ix=g.index?.array,n=ix?ix.length:a.length/3;
      for(let i=0;i<n;i+=3){const p=(ix?ix[i]:i)*3,q=(ix?ix[i+1]:i+1)*3,r=(ix?ix[i+2]:i+2)*3,x=(a[p]+a[q]+a[r])/3-c.x,y=(a[p+1]+a[q+1]+a[r+1])/3-c.y,z=(a[p+2]+a[q+2]+a[r+2])/3-c.z;if(x*x+y*y+z*z<r2)o.push(a[p],a[p+1],a[p+2],a[q],a[q+1],a[q+2],a[r],a[r+1],a[r+2])}});return o}
  // does anything gathered cross the line from a to b? Stops short of b, so that a collar or a wall behind does not count
  crossed(L,a,b,short=.3){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=hypot(dx,dy,dz),end=1-short/l;for(let i=0;i<L.length;i+=9){const ax=L[i],ay=L[i+1],az=L[i+2],e1x=L[i+3]-ax,e1y=L[i+4]-ay,e1z=L[i+5]-az,e2x=L[i+6]-ax,e2y=L[i+7]-ay,e2z=L[i+8]-az,px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(abs(det)<1e-9)continue;const f=1/det,sx=a.x-ax,sy=a.y-ay,sz=a.z-az,u=(sx*px+sy*py+sz*pz)*f;if(u<0||u>1)continue;const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,w=(dx*qx+dy*qy+dz*qz)*f;if(w<0||u+w>1)continue;const t=(e2x*qx+e2y*qy+e2z*qz)*f;if(t>0&&t<end)return true}return false}
  // a shot with both faces in it: try angles, distances and heights, keep the one that sees both and turns the view least
  frame(s,t,height,city){const hy=s.y+1.52*height,ty=(t.y||0)+1.52*(t.h||1),mx=(s.x+t.x)/2,mz=(s.z+t.z)/2,my=(hy+ty)/2,ang=atan2(t.x-s.x,t.z-s.z),A=this.cam.aspect||1.6,v=new T.Vector3(),P=new T.Vector3(),mid=new T.Vector3(mx,my,mz),all=[];let best=null;
    const sees=(x,y,z)=>{v.set(x-P.x,y-P.y,z-P.z);const l=v.length();return city.clear(P,v.divideScalar(l),l)>=l-.16},half=hypot(t.x-s.x,t.z-s.z)/2;
    for(const a of[.95,-.95,1.3,-1.3,.65,-.65,1.7,-1.7,2.1,-2.1,2.5,-2.5,.4,-.4])for(const up of[.08,.38,-.18])for(const D of[2.05,1.6,1.25,.95]){const y=ang+PI+a;v.set(sin(y)*D,up,cos(y)*D);const l=v.length();v.divideScalar(l);if(city.clear(mid,v,l+.12)<l)continue;P.copy(mid).addScaledVector(v,l);
        const ds=hypot(P.x-s.x,P.z-s.z),dt_=hypot(P.x-t.x,P.z-t.z);if(min(ds,dt_)<.55||!sees(s.x,hy,s.z)||!sees(t.x,ty,t.z))continue;
        // how far apart the two heads look, how much of each face, how near the old view
        const sp=abs(wrap(atan2(s.x-P.x,s.z-P.z)-atan2(t.x-P.x,t.z-P.z))),fs=cos(wrap(atan2(P.x-s.x,P.z-s.z)-ang)),ft=cos(wrap(atan2(P.x-t.x,P.z-t.z)-ang-PI)),sc=min(D,1.8)*.5-abs(up-.08)*.5+ft*.9+min(fs,.2)*1.1-abs(wrap(y-this.yaw))*.12-(sp<.45?1.5:0)-max(0,sp-1.1)*1.2;
        all.push({sc,p:P.clone(),sp,ok:true})}
    // the best of them with a clean line to both heads and both chests
    if(all.length){all.sort((a,b)=>b.sc-a.sc);const L=this.clutter(city,mid,2.4),see=[[s.x,hy,s.z,.24],[t.x,ty,t.z,.24],[s.x,hy-.45,s.z,.35],[t.x,ty-.45,t.z,.35]];for(const c of all.slice(0,36)){if(best&&c.sc<=best.v)break;let bad=0;see.forEach(([x,y,z,k],i)=>{for(const o of i<2?[-.09,.09]:[0]){v.set(x+cos(ang)*o,y,z-sin(ang)*o);if(this.crossed(L,c.p,v,k))bad+=i<2?.7:.35}});c.v=c.sc-bad;if(!best||c.v>best.v)best=c}}
    if(!best){const L=this.boom(this.o.set(s.x,hy+.12,s.z),v.set(sin(ang+PI),.12,cos(ang+PI)).normalize().clone(),1.2,city);best={p:new T.Vector3(s.x,hy+.12,s.z).addScaledVector(v.set(sin(ang+PI),.12,cos(ang+PI)).normalize(),L),sp:0,ok:false}}
    // aim between the heads, a little low, so that they stand above the words
    const p=best.p,as=atan2(s.x-p.x,s.z-p.z),at=best.ok?as+wrap(atan2(t.x-p.x,t.z-p.z)-as)/2:ang,D=max(.6,hypot(mx-p.x,mz-p.z)),need=2*Math.atan(tan(min(1.2,best.sp/2+.2/D+.08))/A)*180/PI;best.fov=clamp(max(need,this.set.fov-14,2*Math.atan(abs(hy-ty)/2/max(.5,D-.35)/.42)*180/PI),36,86);
    const drop=tan(best.fov*PI/360)*.42;best.q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(p,v.set(p.x+sin(at)*D,my-drop*D,p.z+cos(at)*D),UP));best.t={x:t.x,z:t.z};best.sx=s.x;best.sz=s.z;return best}

  /* ---------- what is under the pointer (or the aiming dot): people and things first, then the city itself */
  pick(x,y){const w=this.world;if(!w)return null;const c=this.cam,v=this.ray.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(c).sub(c.position).normalize(),o=c.position,s=w.hero,lim=w.city.clear(o,v,16);let best=null,bt=lim+.45;
    for(const t of w.targets()){ // t: {x,y,z,h,r,...hit}
      let lo=1e9,at=0;for(let i=0;i<=4;i++){const py=t.y+t.h*i/4,dx=t.x-o.x,dy=py-o.y,dz=t.z-o.z,k=dx*v.x+dy*v.y+dz*v.z;if(k<.2)continue;const m=hypot(dx-v.x*k,dy-v.y*k,dz-v.z*k);if(m<lo){lo=m;at=k}}
      const r=t.r+at*.012;if(lo<r&&at-t.r*.5+lo*.4<bt){bt=at-t.r*.5+lo*.4;best=t}}
    const reach=(X,Z)=>hypot(X-s.x,Z-s.z);if(best)return{...best.hit,target:true,dist:bt,reach:reach(best.x,best.z),at:[best.x,best.y+best.h*.8,best.z]};
    const near=this.through(o,v,lim,s,w.city);if(near){const at=[o.x+v.x*near.t,o.y+v.y*near.t,o.z+v.z*near.t];return{...near.hit,dist:near.t,reach:reach(at[0],at[2]),at}}
    const P=[o.x+v.x*lim,o.y+v.y*lim,o.z+v.z*lim];return{...(lim>=15.9&&v.y>.05?{kind:'sky'}:w.city.describe(P,[v.x,v.y,v.z])),dist:lim,reach:hypot(P[0]-s.x,P[2]-s.z),at:P}}
  // what the ray meets on its way that the camera feeler passes through: open doorways and furniture
  through(o,v,lim,s,c){const here=c.space(s.x,(s.gy||0)+.1,s.z),lv=y=>y*H28;let best=null;
    const door=(F,y0,hit,out)=>{const vn=v.x*F.nx+v.z*F.nz;if(abs(vn)<.05)return;const a=F.at(0,0,0),t=-((o.x-a[0])*F.nx+(o.z-a[2])*F.nz)/vn;if(t<.15||t>lim+.12||best&&t>best.t)return;const y=o.y+v.y*t-y0;if(y<.05||y>2.2)return;const b=F.at(1,0,0),u=(o.x+v.x*t-a[0])*(b[0]-a[0])+(o.z+v.z*t-a[2])*(b[2]-a[2]);if(u<.8||u>2)return;if(out!=vn>0)return;best={t,hit:out?{...hit,out:true,name:'the way out'}:hit}};
    for(const r of c.rooms){const dx=r.door[0]-o.x,dz=r.door[1]-o.z,y0=lv(r.level);if(dx*dx+dz*dz>(lim+2)**2||o.y<y0-3||o.y>y0+5)continue;door(r.F,y0,{kind:'door',room:r.id,open:true,name:r.place&&c.places[r.place]?c.places[r.place].name:r.kind=='flat'?'a flat':r.sign>=0?SIGNS.h[r.sign][1]:'a workshop'},here===r.id)}
    for(const h of c.houses)if(h.G&&o.y<5&&hypot((h.x+.5)*H28-o.x,(h.z+.5)*H28-o.z)<lim+3)door(h.G,0,{kind:'door',house:h.i,open:true,name:h.name||'a side house'},here===100000+h.i*16);
    // knee-high to table-high things in the room; from above the ray must dip below the table top
    const end=best?best.t:lim;for(let t=.3;t<end;t+=.08){const x=o.x+v.x*t,y=o.y+v.y*t,z=o.z+v.z*t,r=c.rooms[c.space(x,y,z)];if(!r)continue;const h=y-lv(r.level);if(h>TABLE||h<.04)continue;const a=r.F.at(0,0,0),n=(x-a[0])*r.F.nx+(z-a[2])*r.F.nz;if(n>-.3)continue;const q={x,z,y:lv(r.level)};c.collide(q,.01);if(hypot(q.x-x,q.z-z)>.012)return{t,hit:{kind:'furniture',room:r.kind}}}
    return best}
  aim(){this.hit=this.locked||this.firstPerson||!this.ptr?this.pick(innerWidth/2,innerHeight/2):this.pick(...this.ptr);return this.hit}
}
