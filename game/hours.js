// The clock of Kam Shing: daylight, weather, who is where, the meeting in the square. Installed by agents/hours/apply.py.
// Light changes through shader uniforms only. city.js bakes, for every vertex, how much of its light is sky (sk.x), how open it is (sk.y) and which lamp or window it is (sk.z).
import * as T from 'three';
import {C,H,BID,DAY,rng} from './city.js';
const {sin,cos,PI,abs,min,max,hypot,atan2,exp,floor}=Math,clamp=(x,a,b)=>min(b,max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},V=(...a)=>new T.Vector3(...a);
export const START=18,MORNING=7,DAWN=5;
/* ---------- shader pieces, put into main.js's materials ---------- */
export const U={uAir:{value:V(.15,.125,.215)},uZen:{value:V(.36,.29,.47)},uHor:{value:V(.13,.06,.03)},uSky:{value:V(1,1,1)},uSun:{value:V()},uSunD:{value:V(0,1,0)},uLamp:{value:new T.Vector4(1,1,1,0)},uDeep:{value:1},uStar:{value:0},uHigh:{value:0}};
// air near the ground stays the colour of the alleys; the more open a place, the more of the real sky it sees
export const SKYC=`uniform vec3 uAir,uZen,uHor,uSky,uSun,uSunD;uniform vec4 uLamp;uniform float uDeep,uStar;
vec3 skyc(vec3 n,float o){float h=max(n.y,0.);vec3 a=mix(uFog,uAir,o),z=mix(vec3(.36,.29,.47)*uDeep,uZen,o),r=mix(vec3(.13,.06,.03),uHor,o);return mix(a*1.15,z,smoothstep(0.,.9,h))+r*(1.-smoothstep(0.,.5,abs(n.y-.05)));}
`;
// uLamp: street lamps in the open, lit windows, signs, share of windows that are dark
export const LIT=`
vec3 daylight(){float g=vK.z;if(g>.01){if(g>.9)return vec3(1.);if(g>.7)return vec3(uLamp.z);return mix(vec3(uLamp.y),vec3(.07,.085,.12)+.09*uSky,step((g-.1)/.5,uLamp.w));}
 vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(N,vW-cameraPosition)>0.)N=-N;
 vec3 k=mix(vec3(1.),uSky,vK.y)+uSun*max(dot(N,uSunD),0.)*smoothstep(.25,.8,vK.y);return vK.x*k+(1.-vK.x)*mix(1.,uLamp.x*mix(1.,.62,clamp((uSky.g-1.)*.5,0.,1.)),smoothstep(.06,.36,vK.y));}
// a courtyard gets real daylight on top of its lamps; alleys do not, roofs have theirs already
vec3 skyfill(){return vK.z>.01?vec3(0.):mix(vec3(.94,1.,1.10)*max(uSky.g-1.,0.),max(uSky-1.,vec3(0.)),.4)*(.05*smoothstep(.02,.16,vK.y)+.27*smoothstep(.14,.46,vK.y))*(1.-.85*smoothstep(.6,.95,vK.y));}
`;
export const DOME=`varying vec3 d;uniform vec3 uFog;uniform float uHigh;${SKYC}
float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
void main(){vec3 n=normalize(d);float s=sin(n.x*6.+n.z*3.)*sin(n.z*7.-n.y*5.)+.5*sin(n.x*13.-n.z*9.)*sin(n.z*15.+n.y*11.);/* low down, what shows at eye level is a doorway or a gap, not a horizon */float lo=max(uHigh,smoothstep(.25,.6,n.y));vec3 c=skyc(n,lo);float up=smoothstep(.06,.4,n.y);c+=(uAir*.35+.012)*s*.32*up;
 float u=max(dot(n,uSunD),0.);c+=uSun*(.16*pow(u,24.)+.5*smoothstep(.9985,.9992,u))*smoothstep(-.02,.1,n.y);
 vec3 q=floor(n*210.);float st=hs(q);c+=vec3(.8,.82,.95)*uStar*step(.9985,st)*up*(.4+.6*fract(st*771.));gl_FragColor=vec4(c,1.);}`;
/* ---------- the day in keyframes: hour, air, top of the sky, horizon, sky light, sun, [lamps, windows, signs, dark windows], alley air ---------- */
const K=[[0,[.062,.070,.122],[.060,.070,.150],[.040,.028,.022],[.80,.90,1.18],[0,0,0],[1,1,1,.80],.55],[4.4,[.062,.070,.122],[.060,.070,.150],[.040,.028,.022],[.80,.90,1.18],[0,0,0],[1,1,1,.86],.55],
 [5.6,[.20,.17,.23],[.17,.20,.36],[.20,.09,.05],[.95,.92,.98],[0,0,0],[1,1,1,.66],.8],[7,[.54,.45,.37],[.36,.47,.62],[.26,.14,.02],[2.8,2.35,1.55],[1.7,1.05,.45],[.72,.85,.85,.55],1.12],[9,[.60,.61,.58],[.36,.53,.72],[.10,.06,.02],[3.8,3.65,2.4],[1.6,1.3,.85],[.5,.7,.68,.6],1.3],
 [12.5,[.64,.68,.68],[.33,.54,.78],[.05,.04,.02],[4.3,4.3,2.95],[1.7,1.55,1.15],[.42,.6,.62,.62],1.4],[16,[.62,.60,.53],[.36,.51,.70],[.12,.08,.02],[3.7,3.4,2.2],[1.8,1.35,.7],[.55,.7,.7,.55],1.3],[17.4,[.42,.30,.29],[.38,.36,.54],[.34,.14,.03],[2.0,1.55,1.3],[1.5,.65,.2],[.9,.9,.9,.25],1.1],
 [18.3,[.15,.125,.215],[.36,.29,.47],[.13,.06,.03],[1,1,1],[0,0,0],[1,1,1,0],1],[20,[.085,.076,.140],[.13,.115,.235],[.09,.045,.03],[.88,.86,1.0],[0,0,0],[1,1.03,1.05,0],.8],[22.5,[.066,.070,.124],[.066,.074,.158],[.06,.035,.025],[.82,.88,1.12],[0,0,0],[1,1.03,1.05,.35],.62],[24,[.062,.070,.122],[.060,.070,.150],[.040,.028,.022],[.80,.90,1.18],[0,0,0],[1,1,1,.80],.55]];
const mixv=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*t):a+(b-a)*t;
export const sample=h=>{h=((h%24)+24)%24;let i=1;while(K[i][0]<h)i++;const a=K[i-1],b=K[i],t=(h-a[0])/(b[0]-a[0]||1);return a.slice(1).map((v,j)=>mixv(v,b[j+1],t))};
/* ---------- weather: the first evening is wet, later about two days in five have a spell of rain. Same day, same city, same rain ---------- */
const spell=(day,seed)=>{if(day<=1)return[-9,30];const f=rng(seed*7+day*131);f();f();if(f()>.42)return null;const a=5+f()*15;return[a,a+3+f()*7]};
export function weather(day,hour,seed){const t=hour<DAWN?hour+24:hour,fall=(d,t)=>{const s=spell(d,seed);return s?ss(s[0],s[0]+.7,t)*(1-ss(s[1]-.7,s[1],t)):0},at=(d,t)=>t<DAWN?fall(d-1,t+24):fall(d,t);let wet=0;for(let k=0;k<=12;k++)wet=max(wet,min(1,at(day,t-k*.5)*1.6)*(1-k/12*.96));const grey=max(...[-1.2,-.6,0,.6,1.2].map(k=>at(day,clamp(t+k,DAWN,29))));return{rain:at(day,t),wet,grey}}

const JOBS_ALLEY=.55,CROWD=11,LEAN=6;
const SAY_MEET=['Is it starting? I left rice on.','I came for the noodles. I stayed for the pump.','Whatever it costs, say the number slowly.','I can see. I don\'t need to be in front.','If it goes past nine, I want a stool.','Someone at the back always shouts 1971. Wait for it.','My hand is up when it is up. Don\'t hurry it.','Last time we voted, it was about a cat.'];

export function createHours({rpg,scene,settings,city,npcs,people,hero,cam,ctl,rainMesh,GW,G,wetOf,adder,remove,seedOf}){
  const S=()=>rpg.state,st={t:0,w:0,rain:0,wet:1,grey:1,shown:null,force:null};let jobs=null,lines=null;
  fetch('schedules.json').then(r=>r.ok?r.json():null).then(d=>{if(d?.jobs){jobs=d.jobs;lines=d.lines;settle()}}).catch(e=>console.warn('no timetable:',e.message));
  const hour=()=>st.force??S().hour??START,day=()=>S().day||1;
  // push the hour into the uniforms; cheap, a few times a second
  function paint(){const h=hour(),w=weather(day(),h,city()?.seed||1),[air,zen,hor,sky,sun,lamp,deep]=sample(h),g=w.grey,gr=v=>{const m=(v[0]+v[1]+v[2])/3;return v.map(x=>x+(m*.86-x)*g*.7)},dusk=1-ss(2,3.2,sky[0]);
    // the wet dusk of the first evening is the look the game was painted for: grey only bites by day
    const q=1-dusk,bite=(v,k)=>v.map(x=>x*(1-(1-k)*g*q));Object.assign(st,w);U.uAir.value.fromArray(mixv(air,bite(gr(air),.8),q));U.uZen.value.fromArray(mixv(zen,bite(gr(zen),.75),q));U.uHor.value.fromArray(hor).multiplyScalar(1-.8*g*q);U.uSky.value.fromArray(bite(sky,.62));U.uSun.value.fromArray(sun).multiplyScalar(1-g);
    const a=(h-6)/12.6*PI;U.uSunD.value.set(cos(a)*.8,max(.05,sin(a)),.42).normalize();U.uLamp.value.fromArray(lamp);if(st.dim&&st.dimW){const v=U.uLamp.value;v.w=st.dim>=1?1.01:st.dim*.93}else if(st.dim){const v=U.uLamp.value,k=st.dim;v.x+=(.4-v.x)*k;v.y+=(.5-v.y)*k;v.z+=(.06-v.z)*k;v.w+=(1.01-v.w)*k}U.uDeep.value=deep;U.uStar.value=(1-g)*ss(.93,.82,sky[0]);G.uFog.value.set(.150,.125,.215).multiplyScalar(deep);
    GW.uWet.value=wetOf()*w.wet;for(let i=0;i<3;i++)DAY.sky[i]=U.uSky.value.getComponent(i)+U.uSun.value.getComponent(i)*.3}
  function tick(dt,paused){const s=S();U.uHigh.value=ss(5,11,cam.position.y);s.hour??=START;
    if(!paused){const a=s.hour,b=a+dt/60;s.hour=b>=24?b-24:b;if(a<DAWN&&b>=DAWN&&s.started)rpg.newDay?.()}
    if((st.w-=dt)<0||st.shown!==s.hour&&abs((st.shown??-9)-s.hour)>.05){st.w=.2;st.shown=s.hour;paint()}
    const m=rainMesh;if(m.visible&&st.rain<.04)m.visible=false;m.material.uniforms.uA.value=.35+.65*st.rain;
    if((st.t-=dt)<0){st.t=.35;move()}meeting(dt)}

  /* ---------- residents without a name follow their trade ---------- */
  const eye=V(),dir=V(),fw=V();
  // can the player see this spot? Far off, behind the camera, or with a wall between, it does not count
  function hidden(x,y,z){const s=hero().p.S;if(!st.live)return true;const c=cam.position,dx=x-c.x,dy=y+1-c.y,dz=z-c.z,d=hypot(dx,dy,dz);if(d>33)return true;if(d<3)return false;cam.getWorldDirection(fw);if((dx*fw.x+dy*fw.y+dz*fw.z)/d<.45&&hypot(x-s.x,z-s.z)>5)return true;
    for(const e of[.5,1.5]){eye.copy(c);dir.set(dx,y+e-c.y,dz);const L=dir.length();dir.divideScalar(L);if(city().clear(eye,dir,L)>=L-.45)return false}return true}
  const block=(job,h)=>{const l=jobs?.[job];return l?.find(b=>b[0]<b[1]?h>=b[0]&&h<b[1]:h>=b[0]||h<b[1])||null};
  const near=(x,y,z,r,not)=>npcs().some(n=>n!=not&&abs((n.p.S.y||0)-y)<1.5&&hypot(n.p.S.x-x,n.p.S.z-z)<r);
  const taken=(x,y,z)=>Object.values(city().places).some(p=>abs(p.level*H-y)<1.5&&[...p.npc,...p.obj.map(o=>o.surf)].some(q=>hypot(q.x-x,q.z-z)<.85));
  const clearOf=(x,y,z)=>{const q={x,y,z};city().collide(q,.24);return hypot(q.x-x,q.z-z)<.05&&city().floorY(x,z,y)!==null};
  // one place for a block: {x,y,z,yaw,room,cell?}
  function spot(n,b){const c=city(),R=n.R,j=()=>R.r(-.8,.8),cel=([x,z],w)=>({x:(x+.5)*C+j(),y:0,z:(z+.5)*C+j(),yaw:R()*6,room:-1,cell:w&&[x,z]});let[,,pl,at,pose]=b;const h=c.houses[n.hs%c.houses.length];
    if(pl=='roof'&&st.rain>.3)pl='corridor';if(pl=='corridor'&&(pose=='walk'?n.hs%20<20*JOBS_ALLEY:n.hs%3==0)){pl='alley';pose='walk'}
    const wide=c.open.filter(([x,z])=>x>=c.sq[0]&&x<c.sq[2]&&z>=c.sq[1]&&z<c.sq[3]),kind={'tea house':'tea',workshop:'workshop',clinic:'clinic',shop:'shop'}[pl];
    if(pl=='square')return cel(R.p(wide),0);
    if(pl=='alley'){if(at=='passage'){const p=c.places.passage.c;return cel(R.p(c.open.filter(([x,z])=>hypot((x+.5)*C-p[0],(z+.5)*C-p[2])<7)),pose=='walk')}return cel(R.p(c.open.filter(q=>!wide.includes(q))),pose=='walk')}
    if(pl=='lobby'){const p=h.SF.at(R.c(.5)?2.3:.5,0,R.r(.8,2.1));return{x:p[0],y:0,z:p[2],yaw:atan2(h.SF.nx,h.SF.nz)+R.r(-.6,.6),room:BID+h.i*16}}
    if(pl=='corridor'){const f=R.i(1,h.h-1),[x,z]=R.p(h.cor);return{x:(x+.5)*C+j(),y:f*H,z:(z+.5)*C+j(),yaw:R()*6,room:BID+h.i*16+f}}
    if(pl=='roof'){const q=R.p(c.roofCells);return{x:(q[0]+.5)*C+j(),y:q[2]*H,z:(q[1]+.5)*C+j(),yaw:R()*6,room:-1}}
    if(kind){const l=c.rooms.filter(r=>r.kind==kind&&!r.level&&!r.place);if(!l.length)return null;const r=R.p(l),p=r.F.at(...(r.depth>1?[R.r(1.2,1.6),0,R.r(-3,-2)]:[2.35,0,-1.0]));return{x:p[0],y:0,z:p[2],yaw:atan2(-r.nx,-r.nz),room:r.id}}return null}
  function put(n,p){const q=n.p.S;n.to=n.prev=null;n.wait=0;if(!p){Object.assign(q,{x:-900,y:0,z:-900,spd:0});n.cell=null;n.off=true;return}n.off=false;Object.assign(q,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,spd:0});n.room=p.room;n.home=p.cell?null:p.yaw;n.cell=p.cell||null;n.walk??=.75+n.R()*.5;n.p.lit=false}
  const mineToo=n=>!n.id&&!n.nb&&!n.meet&&jobs?.[n.job];
  // the block this person should be in, with a personal quarter of an hour either way
  const due=n=>{n.off0??=(rng(floor(n.R()*1e6)+3)()-.5)*50/60;const b=block(n.job,(hour()+(/shop|clinic|tea/.test(n.base?.kind||'')?0:n.off0)+24)%24);return b};
  function send(n,b){const own_=n.base;if(!own_){n.base={x:n.p.S.x,y:n.p.S.y||0,z:n.p.S.z,yaw:n.p.S.yaw,room:n.room,cell:n.cell,kind:n.room>=0&&n.room<BID?city().rooms[n.room].kind:''}}const o=n.base,cur=n.off||hidden(n.p.S.x,n.p.S.y||0,n.p.S.z);if(!cur)return false;
    n.hs??=floor(n.R()*city().houses.length*7);
    // street people spend much of their time on the way somewhere, and a few never seem to go home
    if(o.cell){const k=(n.hs*7+b[0]*5)%20;if(b[2]=='flat'||b[2]=='away'?n.hs%7==0:!/square|roof/.test(b[2])&&k<14)b=[b[0],b[1],'alley','','walk',b[5],0]}
    if(b[2]=='flat'||b[2]=='away'){put(n,null);return true}const works={tea:'tea house',shop:'shop',clinic:'clinic',workshop:'workshop'}[o.kind];if(works&&b[2]==works||b[3]=='cart'){if(!hidden(o.x,o.y,o.z)||near(o.x,o.y,o.z,.6,n))return false;put(n,{...o,cell:null});return true}
    for(let i=0;i<7;i++){const p=spot(n,b);if(!p)break;if(!near(p.x,p.y,p.z,.8,n)&&!taken(p.x,p.y,p.z)&&clearOf(p.x,p.y,p.z)&&hidden(p.x,p.y,p.z)){put(n,p);return true}}if(st.live)return false;put(n,null);return true}
  function speak(n,b){const t=b[5].filter(k=>lines?.[k]);if(t.length)n.say=n.R.p(lines[n.R.p(t)])}
  let turn=0;function move(){if(!jobs||!city())return;const l=npcs();for(let k=0;k<6&&l.length;k++){const n=l[turn++%l.length];if(!mineToo(n))continue;const b=due(n);if(b&&n.blk!==b&&send(n,b)){n.blk=b;speak(n,b)}}}
  // at a new city, a loaded game or after sleep everybody is simply where the hour wants them
  function settle(){if(!jobs||!city())return;const was=st.live;st.live=false;homes.clear();for(const n of npcs())if(mineToo(n)){const b=due(n);if(b&&n.blk!==b&&send(n,b)){n.blk=b;speak(n,b)}}st.live=was;paint()}
  // flats: is the tenant in, awake? Decided once while the floor stands, so nobody pops in or out beside you
  const homes=new Map();function atHome(r,list){const key=r.house*16+r.level;for(const k of homes.keys())if(!city().built.has(city().rooms[k].house*16+city().rooms[k].level))homes.delete(k);if(homes.has(r.id))return homes.get(r.id);if(!jobs)return true;const f=rng(r.seed);f();const b=block(f.p(list),(hour()+(f()-.5)*.8+24)%24),ok=!b||!b[6]&&(b[2]=='flat'||r.kind!='flat'&&b[2]=='workshop');homes.set(r.id,ok);return ok}

  /* ---------- the meeting: they come out of the alleys, and lean out of the windows round the square ---------- */
  let crowd=null,build_=0;const on=()=>{return!!st.crowd||S().started&&S().story=='tap'&&S().quests?.[rpg.story.main]?.s===80&&day()>=(+rpg.g.flag('meetday')||0)};
  const cellOf=p=>[floor(p.x/C),floor(p.z/C)];
  function path(from,to){const c=city(),k=(x,z)=>x*64+z,q=[to],P=new Map([[k(...to),null]]);while(q.length){const a=q.shift();if(a[0]==from[0]&&a[1]==from[1])break;for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const b=[a[0]+i,a[1]+j];if(!c.cellFree(...b)||P.has(k(...b)))continue;P.set(k(...b),a);q.push(b)}}const o=[];let a=from;while(a&&P.has(k(...a))){a=P.get(k(...a));if(a)o.push(a)}return o}
  function gather(now){const c=city(),ng=c.places.square.npc[0],R=rng(c.seed+80),spots=[],mid=[c.spawn[0],c.spawn[1]],a0=atan2(mid[0]-ng.x,mid[1]-ng.z);
    // rows of listeners in front of the speaker, with a way through for the player
    for(let r=1.75;r<5.6&&spots.length<CROWD;r+=.95)for(let i=-3;i<=3&&spots.length<CROWD;i++){const a=a0+i*.9/r+R.r(-.06,.06);if(i==0&&r<3.4)continue;const x=ng.x+sin(a)*r,z=ng.z+cos(a)*r;if(c.cellFree(floor(x/C),floor(z/C))&&clearOf(x,0,z)&&!taken(x,0,z)&&!spots.some(s=>hypot(s.x-x,s.z-z)<.62))spots.push({x,z,yaw:atan2(ng.x-x,ng.z-z)})}
    const inS=(p,m)=>{const x=p[0]/C,z=p[2]/C;return x>c.sq[0]-m&&x<c.sq[2]+m&&z>c.sq[1]-m&&z<c.sq[3]+m},w=c.wins.map(w=>{const s=inS(w.F.at(w.u,0,1.4),0)?inS(w.F.at(w.u,0,3.6),0)?0:1:inS(w.F.at(w.u,0,1.4),1)?3:9;return[w,s+w.lv*.9+R()*.8]}).filter(q=>q[1]<7).sort((a,b)=>a[1]-b[1]).map(q=>q[0]).slice(0,LEAN);
    crowd={walk:[],lean:[],todo:[...spots.map(s=>['walk',s]),...w.map(s=>['lean',s])],now,ng,R}}
  function meeting(dt){const want=on()&&!!city();if(want&&(!crowd||crowd.seed!=city().seed)){gather(!st.live);crowd.seed=city().seed}
    if(!crowd)return;const c=city(),R=crowd.R;
    // one new face per frame at most, so nothing stutters
    if(want&&crowd.todo.length){const n=crowd.now?crowd.todo.length:1;for(let i=0;i<n;i++){const[k,s]=crowd.todo.shift();if(k=='walk'){let p=s,rt=[];if(!crowd.now){const far=c.open.map(q=>[q,hypot((q[0]+.5)*C-s.x,(q[1]+.5)*C-s.z)]).filter(([q,d])=>d>7&&d<20&&hidden((q[0]+.5)*C,0,(q[1]+.5)*C)).sort((a,b)=>a[1]-b[1]),q=far.length?far[floor(R()*min(far.length,9))][0]:null;if(q){p={x:(q[0]+.5)*C+R.r(-.5,.5),z:(q[1]+.5)*C+R.r(-.5,.5),yaw:0};rt=path(q,cellOf(s)).slice(0,-1).map(([x,z])=>[(x+.5)*C+R.r(-.5,.5),(z+.5)*C+R.r(-.5,.5)])}}
          const n=adder(p.x,p.z,p.yaw||0,R.p(['Porter','Seamstress','Student','Water carrier','Cook','Electrician']),{meet:true,room:-1,goal:s,rt:[...rt,[s.x,s.z]],pace:R.r(1.1,1.6)});n.say=SAY_MEET[crowd.walk.length%SAY_MEET.length];n.p.auto=false;crowd.walk.push(n)}
        else{const p=people().make(adder.look(R)),w=s;p.auto=false;scene.add(p.root);crowd.lean.push({p,w,k:crowd.now?1:0,wait:R()*3,t:R()*9,n:floor(R()*3)})}}crowd.now=false}
    for(const n of crowd.walk){const q=n.p.S;if(!n.rt?.length||n.p.root.parent!==scene){if(n.goal&&want){n.home=n.goal.yaw}continue}const[x,z]=n.rt[0],dx=x-q.x,dz=z-q.z,d=hypot(dx,dz);if(d<.22){n.rt.shift();if(!n.rt.length)q.spd=0;continue}const y=atan2(dx,dz),e=atan2(sin(y-q.yaw),cos(y-q.yaw));q.yaw+=clamp(e*5,-5,5)*dt;q.spd=n.pace*(abs(e)>1?.4:1);n.home=q.yaw}
    let i=0;for(const l of crowd.lean){const{p,w}=l,at0=l.at??=w.F.at(w.u,0,0),d=hypot(at0[0]-cam.position.x,at0[2]-cam.position.z);if((l.wait-=dt)>0){p.root.visible=false;continue}l.k=clamp(l.k+(want?dt*.7:-dt*.5),0,1);p.root.visible=l.k>.02&&d<32;l.t+=dt;if(!p.root.visible)continue;
      // up from below the sill, then the elbows come forward; far away the pose is refreshed only now and then
      const e=ss(0,1,l.k),a=w.F.at(w.u+(l.n-1)*.1,w.y-.27-(1-e)*1.0,-.40+.10*e),g=crowd.ng,yaw=atan2(w.F.nx,w.F.nz),to=atan2(g.x-a[0],g.z-a[2]);Object.assign(p.S,{x:a[0],y:a[1],z:a[2],yaw:yaw+clamp(atan2(sin(to-yaw),cos(to-yaw)),-.5,.5)*.6,spd:0,look:clamp(atan2(sin(to-yaw),cos(to-yaw)),-1,1)*.6});
      if(l.k<1||d<10||(floor(l.t*8)+i)%2!=l.f){l.f=(floor(l.t*8)+i)%2;p.update(min(.12,dt*(d<10?1:4)));p.root.rotation.order='YXZ';p.root.rotation.x=.27*e}if(!l.lit||floor(l.t)!=l.lt){l.lt=floor(l.t);l.lit=true;p.root.position.set(a[0]+w.F.nx*.5,a[1],a[2]+w.F.nz*.5);p.light(c,-1);p.root.position.set(a[0],a[1],a[2])}i++}
    if(!want){// over: they stroll off and are gone once nobody is looking
      crowd.todo=[];for(const n of crowd.walk){if(!n.cell){n.cell=cellOf(n.p.S);n.walk=.9;n.wait=R()*4;n.rt=null;n.home=null}else if(hidden(n.p.S.x,0,n.p.S.z)){remove(n);n.dead=true}}crowd.walk=crowd.walk.filter(n=>!n.dead);if(crowd.lean.every(l=>l.k<=.02)){for(const l of crowd.lean){scene.remove(l.p.root);remove.scrap(l.p)}crowd.lean=[]}if(!crowd.walk.length&&!crowd.lean.length)crowd=null}}
  function clearCrowd(){if(crowd)for(const l of crowd.lean){scene.remove(l.p.root);remove.scrap(l.p)}crowd=null}

  const text=()=>{const h=hour(),m=floor(h*60+.001);return`${floor(m/60)%24}:${String(m%60).padStart(2,'0')}`};
  // a slept night: the light turns at once, people are at their morning places
  let slept=false;rpg.onSleep?.(()=>{slept=true;st.shown=null});
  return{tick(dt,p){tick(dt,p);if(slept){slept=false;settle()}st.live=true},settle(only){clearCrowd();st.live=false;if(!only)settle()},atHome,text,paint,dim(v,only){v=v||0;st.dimW=!!only;if(v!==(st.dim||0)){st.dim=v;paint()}},at(h){S().hour=h;st.shown=null;paint()},get rain(){return st.rain},get wet(){return st.wet},get hour(){return hour()},
    save:()=>({h:S().hour,d:S().day}),load(o){if(o&&o.d===S().day&&o.h>=0&&o.h<24)S().hour=o.h;st.shown=null},test:{set(h,d){S().hour=h;if(d)S().day=d;st.shown=null;paint()},settle:()=>{st.live=false;settle();st.live=true},crowd:v=>{st.crowd=v},get c(){return crowd},hidden,due,st}}}
