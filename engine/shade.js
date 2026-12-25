// 共用的光與水：天空（真的大氣散射）、水面的波、水裡的光。所有材質都吃同一份，水上水下才會對得起來。
import * as T from "three"; import { STARS, eqDir } from "./sky.js";
export const WAVES = [[.35, 8.2, .026], [-.5, 5.6, .02], [1.1, 3.7, .013], [-1.35, 2.5, .009], [.1, 1.6, .0055], [2.1, 1.05, .0035]]   // 方向、波長、振幅（公尺）
  .map(([a, l, h], i) => { const k = 2 * Math.PI / l; return { x: Math.cos(a) * k, z: Math.sin(a) * k, w: Math.sqrt(9.81 * k), h, p: i * 1.7 }; });
export const waveAt = (x, z, t, wind) => { let y = 0; for (const q of WAVES) y += q.h * wind * Math.sin(q.x * x + q.z * z - q.w * t + q.p); return y; };
const f = (n) => { const s = String(+n.toFixed(6)); return /[.e]/.test(s) ? s : s + "."; };
const LAKE = globalThis.WORLD.lake;
export const LAMPS = 16, V = (n, c) => [...Array(n)].map(() => new c());
export const U = {uCut: { value: 1e6 }, 
  uGI: { value: null }, uHouse: { value: LAKE ? new T.Vector3(-7, .95, -58) : new T.Vector3() }, uVM: { value: 0 }, uVA: { value: new T.Vector3() }, uVB: { value: new T.Vector3() }, uLP: { value: V(LAMPS, T.Vector4) }, uLC: { value: V(LAMPS, T.Color) }, uLA: { value: V(LAMPS, T.Vector3) }, uLB: { value: V(LAMPS, T.Vector3) },
  uT: { value: 0 }, uWind: { value: 1 }, uSun: { value: new T.Vector3(0, 1, 0) }, uSunC: { value: new T.Color(1, 1, 1) }, uSky: { value: null }, uUnder: { value: 0 }, uHaze: { value: .0022 },
  uDetail: { value: null }, uCaus: { value: null }, uSim: { value: null }, uSimSize: { value: 150 }, uBed: { value: null }, uBedSize: { value: 200 }, uScat: { value: new T.Color(.02, .1, .09) }, uNight: { value: 0 }, uWeek: { value: new T.Color(.1, .35, 1) }, uCloud: { value: .5 }, uMoon: { value: 0 }, uSunD: { value: new T.Vector3(0, 1, 0) }, uSunT: { value: new T.Color(0, 0, 0) }, uMoonD: { value: new T.Vector3(0, -1, 0) }, uEq: { value: new T.Matrix3() }, uGlow: { value: 0 }, uDrift: { value: new T.Vector2() },
};
const GX = [-5.6, -4.5, -3.2, -1.9, -.7, .35, .9, 1.75, 2.3, 3.5, 4.7, 5.74, 6.26, 8.2, 10.3], GZ = [-4.1, -3, -1.9, -.85, -.3, .9, 2.1, 3.2, 4.1], GY = [.22, 1.25, 2.5, 3.3, 4.3, 5.35, 6.15, 7.2, 8.4, 9.6];
const axis = (n, a) => `float ${n}(float v){v=clamp(v,${f(a[0])},${f(a.at(-1))});` + a.slice(1).map((b, i) => `${i < a.length - 2 ? `if(v<${f(b)})` : ""}return ${f(i)}+(v-(${f(a[i])}))/${f(b - a[i])};`).join("") + "}";
const ROOMS = globalThis.WORLD.rooms.map(({ at, size }) => `||inBox(w,vec3(${[at[0] - size[0] / 2, at[1], at[2] - size[2] / 2].map(f)}),vec3(${[at[0] + size[0] / 2, at[1] + size[1], at[2] + size[2] / 2].map(f)}))`).join("");
export const COMMON = /* glsl */`
uniform float uT,uWind,uUnder,uHaze,uSimSize,uBedSize,uNight,uCloud,uMoon;uniform vec3 uSun,uSunC,uScat,uWeek;uniform sampler2D uSky,uDetail,uCaus,uSim,uBed;
uniform highp sampler3D uGI;uniform vec3 uHouse,uVA,uVB;uniform float uVM;const vec3 HOME=${LAKE ? "vec3(-7.,.95,-58.)" : "vec3(0.)"};uniform vec4 uLP[16];uniform vec3 uLC[16],uLA[16],uLB[16];
bool inBox(vec3 q,vec3 a,vec3 b){return all(greaterThan(q,a))&&all(lessThan(q,b));}
bool homeIn(vec3 q){return ${LAKE ? "" : "false&&"}((q.x>=5.94&&q.x<10.56&&q.z>-4.46&&q.z<.86&&q.y>-.06&&q.y<2.76)||abs(q.x)<5.96&&abs(q.z)<4.46&&q.y>-.06&&q.y<5.6+(6.-abs(q.x))*.8333+.08);}
bool indoor(vec3 q){return uVM>.5?inBox(q,uVA,uVB):homeIn(q);}bool shut(vec3 w){return homeIn(w-HOME)${LAKE ? "||inBox(w,vec3(-64.2,1.3,-8.4),vec3(-54.5,5.6,.4))||inBox(w,vec3(63.2,1.,-33.),vec3(71.5,5.6,-19.))" : ""}${ROOMS};}
${axis("gX", GX)}${axis("gY", GY)}${axis("gZ", GZ)}
float giV=1.;mat4x3 giAt(vec3 q){vec3 l=clamp((q-uVA)/(uVB-uVA),0.,1.);vec3 c=uVM>.5?vec3((l.x*${GX.length - 1}.+.5)/${GX.length}.,(l.z*${GZ.length - 1}.+.5)/${GZ.length}.,(l.y*${GY.length - 1}.+.5)/${GY.length * 4}.):vec3((gX(q.x)+.5)/${GX.length}.,(gZ(q.z)+.5)/${GZ.length}.,(gY(q.y)+.5)/${GY.length * 4}.);vec4 g0=texture(uGI,c);giV=g0.a;return mat4x3(g0.rgb,texture(uGI,c+vec3(0.,0.,.25)).rgb,texture(uGI,c+vec3(0.,0.,.5)).rgb,texture(uGI,c+vec3(0.,0.,.75)).rgb);}
vec3 giDir(mat4x3 s,vec3 n,float k){return max(s[0]+k*(s[1]*n.x+s[2]*n.y+s[3]*n.z),s[0]*.3);}
vec3 giSoft(mat4x3 s,vec3 n){/* 光從一邊來得很強時，背光面照真實會留下的量算，不會變全黑 */vec3 r0=max(s[0],vec3(1e-4)),x=s[1]/3.,y=s[2]/3.,z=s[3]/3.,m=sqrt(x*x+y*y+z*z)+1e-5,e=min(m/r0,vec3(.95)),q=clamp(.5+.5*(x*n.x+y*n.y+z*n.z)/m,0.,1.),p=1.+2.*e,a=(1.-e)/(1.+e);return r0*(a+(1.-a)*(p+1.)*pow(q,p));}
vec3 lamps(vec3 q,vec3 n,vec3 v,float ro,vec3 alb,out vec3 spec){vec3 s=vec3(0.);spec=vec3(0.);for(int i=0;i<16;i++){if(uLP[i].w<=0.)continue;vec3 e=q+n*.03;if(any(lessThan(e,uLA[i]))||any(greaterThan(e,uLB[i])))continue;vec3 l=uLP[i].xyz-q;float d2=dot(l,l),d=sqrt(d2);l/=d;vec3 c=uLC[i]/(d2+uLP[i].w);s+=c*max(dot(n,l)*.92+.08,0.);float a=ro*ro+.02,nh=max(dot(n,normalize(l+v)),0.);spec+=c*max(dot(n,l),0.)*min(a*a/(3.14*pow(nh*nh*(a*a-1.)+1.,2.)),12.)*.035;}return s*alb;}
const vec3 ABSORB=vec3(.27,.085,.105);
vec2 skyUv(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,.5+.5*sign(d.y)*sqrt(abs(d.y)));}
vec3 skyBase(vec3 d){d.y=max(d.y,.0008);return texture2D(uSky,skyUv(normalize(d))).rgb;}
vec4 wave(vec2 p){float y=0.;vec2 g=vec2(0.);float a;
${WAVES.map((q) => `a=${f(q.x)}*p.x+${f(q.z)}*p.y-${f(q.w)}*uT+${f(q.p)};y+=${f(q.h)}*sin(a);g+=${f(q.h)}*cos(a)*vec2(${f(q.x)},${f(q.z)});`).join("\n")}
return vec4(y*uWind,g*uWind,0.);}
float caustic(vec2 p){float a=texture2D(uCaus,p*.23+vec2(uT*.018,uT*.011)).r,b=texture2D(uCaus,p*.29+vec2(-uT*.015,uT*.017)+.37).r;return pow(min(a,b),1.6)*3.4;}
vec3 inWater(vec3 c,vec3 w,float d){vec3 up=uScat*(.55+.45*exp(min(w.y,0.)*.22));return c*exp(-ABSORB*d)+up*(1.-exp(-d*vec3(.075,.085,.09)));}
vec3 medium(vec3 c,vec3 w){
  float below=-w.y;vec3 v=w-cameraPosition;float d=length(v);
  if(below>0.){float slope=1./max(uSun.y,.3);vec2 q=w.xz+uSun.xz*slope*below;float k=caustic(q)*exp(-below*.16)*smoothstep(0.,.25,below);
    c*=exp(-ABSORB*below*.75)*(.72+k*(.35+.65*smoothstep(0.,.25,uSun.y)));}
  if(uUnder>.5){float in_=w.y>0.?d*clamp(cameraPosition.y/(cameraPosition.y-w.y),0.,1.):d;c=inWater(c,w,in_);}
  else{float h=1.-exp(-max(d-25.,0.)*uHaze);c=mix(c,skyBase(normalize(vec3(v.x,max(v.y,0.)+d*.03,v.z)))*.92,h);}
  return c;}
`;
// 讓一般材質也泡得進水裡：水下的焦散、吸光，水上的空氣感
export function wet(m, more = {}) {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r); Object.assign(s.uniforms, U, more.uniforms ?? {});
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vW;uniform float uT,uWind;${more.vhead ?? ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${more.vertex ?? ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvW=(modelMatrix*q).xyz;}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW;${COMMON}${more.fhead ?? ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${more.color ?? ""}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${more.rough ?? ""}`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${more.normal ?? ""}`)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n{vec3 nw=inverseTransformDirection(normal,viewMatrix),q=vW-uHouse,vw=normalize(cameraPosition-vW);if(indoor(q+nw*.04)){mat4x3 g=giAt(q+nw*.12);/* 還沒算到的點先用一點暖的天光墊著，算好再淡進來 */float gk=smoothstep(.05,.9,giV);g=g*(1./max(giV,.05));vec3 wm=vec3(.46,.37,.27);iblIrradiance=mix(dot(iblIrradiance,vec3(.3,.55,.15))*wm,3.14159*giSoft(g,nw),gk);irradiance=vec3(0.);radiance=mix(dot(radiance,vec3(.3,.55,.15))*wm*.6,giDir(g,reflect(-vw,nw),1.),gk);}else if(shut(vW+nw*.04)){iblIrradiance*=.3;irradiance*=.3;radiance*=.2;}vec3 sp;reflectedLight.directDiffuse+=lamps(vW-HOME,nw,vw,material.roughness,material.diffuseColor/3.14159,sp);reflectedLight.directSpecular+=sp;}`)
      .replace("#include <opaque_fragment>", `${more.light ?? ""}\noutgoingLight=medium(outgoingLight,vW);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => more.key ?? "wet"; return m;
}
export const QUAD = /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Pass {
  constructor(frag, uniforms, extra = {}) { this.scene = new T.Scene(); this.cam = new T.Camera(); this.mat = new T.ShaderMaterial({ vertexShader: QUAD, fragmentShader: "varying vec2 vUv;\n" + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra }); const m = new T.Mesh(new T.PlaneGeometry(2, 2), this.mat); m.frustumCulled = false; this.scene.add(m); }
  render(r, to) { r.setRenderTarget(to); r.render(this.scene, this.cam); }
}
// 大氣：沿著視線一段一段累加散射的陽光（瑞利＋米氏）。換時間時才重算一次。
const ATMOS = /* glsl */`uniform vec3 s;uniform float moon,tw;
const float R=6360e3,A=6420e3;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6);const float bM=9e-6;
float hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,k=b*b-c;return k<0.?-1.:-b+sqrt(k);}
vec3 air(vec3 d,vec3 l,float I){vec3 o=vec3(0.,R+300.,0.);float t=hit(o,d,A),dt=t/24.;float dR=0.,dM=0.;vec3 sR=vec3(0.),sM=vec3(0.);float mu=dot(d,l),g=.78;
 float pR=.0597*(1.+mu*mu),pM=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 for(int i=0;i<24;i++){vec3 p=o+d*dt*(float(i)+.5);float h=length(p)-R,hr=exp(-h/8000.)*dt,hm=exp(-h/1200.)*dt;dR+=hr;dM+=hm;float b=dot(p,l),q=b*b-dot(p,p)+(R*R*.9996);if(b<0.&&q>0.)continue;
  float tl=hit(p,l,A)/8.;float lR=0.,lM=0.;for(int j=0;j<8;j++){float hl=length(p+l*tl*(float(j)+.5))-R;hl=max(hl,0.);lR+=exp(-hl/8000.)*tl;lM+=exp(-hl/1200.)*tl;}
  vec3 at=exp(-(bR*(dR+lR)+bM*1.1*(dM+lM)));sR+=at*hr;sM+=at*hm;}
 return I*(sR*bR*pR*1.0+sM*bM*pM);}
void main(){float a=(vUv.x-.5)*6.2831853,q=vUv.y*2.-1.,y=max(q*abs(q),.002),h=sqrt(1.-y*y);vec3 d=vec3(cos(a)*h,y,sin(a)*h);
 vec3 c=air(d,s,19.);c+=vec3(.0048,.0085,.0175)*(1.-.45*y)*moon;float w=.5+.5*dot(normalize(d.xz+1e-5),normalize(s.xz+1e-5)),g=pow(1.-y,4.)*w*w;c+=tw*mix(vec3(.36,.52,.95)*(.75+.25*w),vec3(2.6,1.05,.45),g);gl_FragColor=vec4(c,1.);}`;
export function createAir(renderer) {
  const rt = new T.WebGLRenderTarget(512, 256, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping }); const p = new Pass(ATMOS, { s: { value: new T.Vector3() }, moon: { value: 0 }, tw: { value: 0 } }); U.uSky.value = rt.texture;
  return { set(sun, night) { p.mat.uniforms.s.value.copy(sun); p.mat.uniforms.moon.value = night; { const e = -Math.asin(sun.y) * 180 / Math.PI; p.mat.uniforms.tw.value = e > 20 ? 0 : .2 * Math.exp(-Math.max(0, e - 2) / 2.5) * T.MathUtils.smoothstep(e, -2, 3); } /* 太陽下山後，高空還被照亮的餘光 */ p.render(renderer, rt); renderer.setRenderTarget(null); } };
}
const PUFF = /* glsl */`uniform vec2 uDrift;float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float cloud(vec2 p){p-=uDrift;float b=fbm(p*.55+uT*.003);return clamp(smoothstep(.62-uCloud*.3,.98-uCloud*.2,b*.62+fbm(p*1.7-uT*.005)*.55)+smoothstep(.72,.95,uCloud)*(.7+b*.3),0.,1.);}
`;
// 星星和行星：位置是真的（sky.js），雲飄過去會遮住；1300 顆小星是隨機的點綴，跟著一起轉
export function createStars() {
  let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647, at = [], k = [], P = 4, D = Math.PI / 180; for (let i = 0; i < P; i++) { at.push(0, 0, 1); k.push(1, 0); }
  for (const [ra, dec, m, c = 0] of STARS) { at.push(...eqDir(ra * 15 * D, dec * D)); k.push(m, c); } for (let i = 0; i < 1300; i++) { at.push(...eqDir(rand() * Math.PI * 2, Math.asin(rand() * 2 - 1))); k.push(3.4 + rand() ** .5 * 2.2, rand() - .5); }
  const g = new T.BufferGeometry(), pos = new T.Float32BufferAttribute(at, 3), kk = new T.Float32BufferAttribute(k, 2); g.setAttribute("position", pos); g.setAttribute("k", kk); const uR = { value: 1 };
  const o = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, uniforms: { ...U, uR }, vertexShader: `attribute vec2 k;uniform float uT,uCloud,uNight,uGlow,uR;uniform vec3 uMoonD;uniform mat3 uEq;varying vec3 c;${PUFF}
void main(){vec3 w=normalize(uEq*position);vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(w,1.);gl_Position=p.xyww;float b=pow(10.,-.32*k.x),seen=smoothstep(.05+max(k.x,0.)*.13,.3+max(k.x,0.)*.13,uNight);
 float tw=gl_VertexID<4?1.:.8+.2*sin(uT*(1.6+fract(position.x*91.)*2.4)+position.z*70.);float a=seen*tw*smoothstep(.0,.2,w.y)*(1.-uGlow*.5*smoothstep(1.5,4.,k.x))*(1.-smoothstep(.9994,.9998,dot(w,uMoonD)));
 if(a>.001&&w.y>.012)a*=1.-.95*cloud(w.xz/(w.y+.09)*1.05)*smoothstep(.012,.13,w.y);gl_PointSize=uR*clamp(2.3+b*2.8,2.3,7.5);c=mix(vec3(.85,.92,1.),k.y>0.?vec3(1.,.68,.42):vec3(.62,.78,1.),abs(k.y))*a*min(b*2.6+.07,2.4);}`, fragmentShader: `varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*smoothstep(1.,.1,r),1.);}` }));
  o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = -9; o.layers.enable(1); o.onBeforeRender = (r) => { const h = r.getRenderTarget()?.height ?? r.domElement.height; uR.value = Math.max(.8, h / 900); };
  return { o, planets(L) { L.forEach((p, i) => { pos.setXYZ(i, ...p.eq); kk.setXY(i, p.mag, p.name === "火星" ? 1 : .15); }); pos.needsUpdate = kk.needsUpdate = true; } };
}
// 天上的雲、太陽、月亮、銀河
export function createDome() {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: U, vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`, fragmentShader: /* glsl */`varying vec3 d;${COMMON}
uniform vec3 uSunD,uSunT,uMoonD;uniform float uGlow;uniform mat3 uEq;
${PUFF}void main(){vec3 v=normalize(d);vec3 c=skyBase(v);float y=v.y,ms=max(dot(v,uSun),0.);
 float sd0=max(dot(v,uSunD),0.);c+=uSunT*(smoothstep(.99985,.99993,sd0)*26.+pow(sd0,900.)*.8+pow(sd0,60.)*.05);
 if(uNight>.3&&y>0.){vec3 e=v*uEq;float g=dot(e,vec3(-.8677,-.1981,.4560));float b=exp(-g*g*22.);if(b>.02)c+=vec3(.75,.85,1.)*b*(.35+fbm(e.xy*5.+e.z*4.)*1.1)*.011*smoothstep(.6,1.,uNight)*(1.-uGlow*.8)*smoothstep(.02,.3,y);}
 float up=smoothstep(-.03,.06,uMoonD.y),md=max(dot(v,uMoonD),0.);c+=vec3(.55,.63,.86)*(pow(md,900.)*.05+pow(md,60.)*.012)*up*uGlow;
 if(md>.9995){vec3 a=normalize(cross(vec3(0,1,0),uMoonD)),b=cross(uMoonD,a);vec2 q=vec2(dot(v,a),dot(v,b))/.0165;float k=dot(q,q);if(k<1.){vec3 n=a*q.x+b*q.y-uMoonD*sqrt(1.-k);float l=smoothstep(-.06,.25,dot(n,uSunD));c=mix(c,c*mix(1.,.2,uNight)+vec3(1.,.965,.86)*(.45+.55*smoothstep(.3,.62,fbm(q*1.7+4.)))*mix(.16,.17,uNight)*(l+.012*uNight),smoothstep(1.,.9,k)*up);}}
 if(y>.012){vec2 p=v.xz/(y+.09)*1.05;float k=cloud(p);if(k>.002){vec2 sd=normalize(uSun.xz+1e-4)*.16;float s=cloud(p+sd)*.7+cloud(p+sd*2.4)*.5;vec3 lit=uSunC*(.10+.62*exp(-s*2.3))*(.6+.9*pow(ms,6.))+skyBase(vec3(v.x,.35,v.z))*.75;lit*=mix(1.,.5+1.05*fbm((p-uDrift)*.9+vec2(uT*.004,3.)),smoothstep(.6,.95,uCloud));c=mix(c,lit,k*.9*smoothstep(.012,.13,y));}}
 if(uUnder>.5)c=uScat*.6;
 gl_FragColor=vec4(c,1.);}` });
  const o = new T.Mesh(new T.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; o.layers.enable(1); return o;
}
// 兩張自己算的、可以無縫拼接的圖：細水紋的斜率、水底的光網
export function bake(U) {
  const N = 256; let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; const det = new Float32Array(N * N * 4), W = [];
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, k = 2 + rnd() ** 1.6 * 26, x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k); if (x || y) W.push([x, y, 1 / Math.hypot(x, y) ** 1.25, rnd() * 6.283]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let gx = 0, gy = 0, h = 0; for (const [x, y, a, p] of W) { const q = 6.2831853 * (x * i + y * j) / N + p, c = Math.cos(q) * a; gx += c * x; gy += c * y; h += Math.sin(q) * a; } det.set([gx * .1, gy * .1, h * .1, 1], (j * N + i) * 4); }
  const half = new Uint16Array(det.length); for (let i = 0; i < det.length; i++) half[i] = T.DataUtils.toHalfFloat(det[i]);
  const D = new T.DataTexture(half, N, N, T.RGBAFormat, T.HalfFloatType); D.wrapS = D.wrapT = T.RepeatWrapping; D.generateMipmaps = true; D.minFilter = T.LinearMipmapLinearFilter; D.magFilter = T.LinearFilter; D.anisotropy = 8; D.needsUpdate = true; U.uDetail.value = D;
  const P = [...Array(44)].map(() => [rnd() * N, rnd() * N]), px = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const wx = i + 7 * Math.sin(j / N * 12.566) + 5 * Math.sin(i / N * 18.85), wy = j + 7 * Math.cos(i / N * 12.566); let a = 1e9, b = 1e9; for (const [x, y] of P) { let dx = Math.abs(wx - x) % N, dy = Math.abs(wy - y) % N; dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const v = Math.exp(-(b - a) / 5.5) * 255; px.set([v, v, v, 255], (j * N + i) * 4); }
  const C = new T.DataTexture(px, N, N); C.wrapS = C.wrapT = T.RepeatWrapping; C.generateMipmaps = true; C.minFilter = T.LinearMipmapLinearFilter; C.magFilter = T.LinearFilter; C.anisotropy = 4; C.needsUpdate = true; U.uCaus.value = C;
}
