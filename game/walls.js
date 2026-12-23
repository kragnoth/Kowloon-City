// Procedural wall finish. Paint and plaster peel back to mosaic, brick, concrete or old paper, following noise in world space,
// so no two walls match. Also adds grime under ledges, damp at street level and slow colour drift on every built surface.
import * as T from 'three';
const NOISE=`
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float peel(vec3 p){return vn(p*.75)*.55+vn(p*2.1+7.)*.27+vn(p*6.3)*.12+vn(p*17.)*.06;}
`;
const WALL=`
 { float id=floor(vC.a*255.+.5); if(id>.5){ id-=1.; float k=mod(id,8.),mostly=floor(id/8.);
   vec2 q=vUv*2.; vec2 cell=vec2(mod(k,4.),floor(k/4.)); vec2 f=clamp(fract(q),.003,.997);
   vec3 skin=texture2DGradEXT(uSkin,(cell+f)/vec2(4.,2.),dFdx(q)/vec2(4.,2.),dFdy(q)/vec2(4.,2.)).rgb;
   float n=peel(vW),th=mostly>1.5?.36:mostly>.5?.47:.60, d=n-th, w=max(fwidth(n),.004);
   float bare=smoothstep(-w,w,d);                         // 1 = the skin shows
   vec3 e=normalize(cross(dFdx(vW),dFdy(vW))); vec3 side=normalize(cross(vec3(0.,1.,0.),e)+vec3(1e-4));
   float up=peel(vW+vec3(0.,.035,0.)+side*.02)-th;       // plaster edge above and to the side casts a shadow
   vec3 paint=t.rgb; vec3 col=mix(paint,skin,bare);
   col*=1.-.42*bare*(1.-smoothstep(0.,.03,up));          // shadow under the lip
   col=mix(col,vec3(.17,.12,.10),(1.-smoothstep(w*.5,w*1.6+.0015,abs(d)))*.7); // painted outline
   col*=1.+.16*(1.-bare)*(1.-smoothstep(0.,.03,-d));      // lit rim of the plaster
   t.rgb=col; } }
`;
const GRIME=`
 { float wall=1.-smoothstep(.3,.7,abs(normalize(cross(dFdx(vW),dFdy(vW))).y));
   float m=vn(vW*.23+3.)*.6+vn(vW*.9)*.4; t.rgb*=.80+.40*m; t.rgb=mix(t.rgb,t.rgb*vec3(.86,1.,.93),smoothstep(.5,.8,vn(vW*.31+19.))*.55);
   float fl=fract(vW.y/2.8), s=vn(vec3((vW.x+vW.z)*7.,vW.y*.35,(vW.x-vW.z)*7.)); float run=smoothstep(.52,.85,s)*smoothstep(.45,1.,fl);
   t.rgb*=1.-.34*run*wall;
   float damp=wall*(1.-smoothstep(.05,.9+.5*vn(vW*1.7),vW.y)); t.rgb=mix(t.rgb,t.rgb*vec3(.55,.62,.50),damp*.75);
   float moss=damp*smoothstep(.62,.70,vn(vW*5.)*.6+vn(vW*13.)*.4); t.rgb=mix(t.rgb,vec3(.23,.31,.17)*(.7+.6*vn(vW*30.)),moss*.8); }
`;
export function dressMaterials(mats){if(mats.skinned||!mats[0]?.fragmentShader)return;mats.skinned=true;
  const px=()=>{const t=new T.DataTexture(new Uint8Array([150,140,125,255]),1,1);t.needsUpdate=true;return t};
  const load=(u,set)=>{if(typeof createImageBitmap=='undefined')return;fetch(u).then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:'none'})).then(b=>{const t=new T.Texture(b);t.flipY=false;t.colorSpace=T.NoColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;set(t)}).catch(e=>console.warn(u,e))};
  const mark='vec3 c=t.rgb*vC.rgb*2.;';
  [0,1,2,3,5,6].forEach(i=>{const m=mats[i];if(!m||!m.fragmentShader.includes(mark))return;let f=m.fragmentShader.replace('void main(){',NOISE+(i==0?'uniform sampler2D uSkin;\n':'')+'void main(){');f=f.replace(mark,(i==0?WALL:'')+(i==0||i==5?GRIME:' t.rgb*=.86+.28*vn(vW*.6+5.);')+mark);m.fragmentShader=f;if(i==0)m.uniforms.uSkin={value:px()};m.needsUpdate=true});
  load('skins.webp',t=>mats[0].uniforms.uSkin.value=t);
  const g=mats[4].clone();g.uniforms={...mats[4].uniforms,map:{value:px()}};mats[7]=g;load('goods.webp',t=>g.uniforms.map.value=t)}
