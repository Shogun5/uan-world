import {servingSize} from "./food-body.js";
import * as T from 'three';
const sphere=new T.SphereGeometry(.5,24,14), disc=new T.CylinderGeometry(.5,.5,1,32);
const crumb=new T.SphereGeometry(.5,8,5),pore=new T.CylinderGeometry(.5,.5,1,9);
const paints=new Map();
function paint(color,roughness){
  const key=color+'-'+roughness;
  if(!paints.has(key)){
    const material=new T.MeshStandardMaterial({color,roughness});
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 foodP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfoodP=position;');
      shader.fragmentShader='varying vec3 foodP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float grain=fract(sin(dot(floor(foodP*110.),vec3(13.37,53.2,91.17)))*43758.54);
        float veins=sin(foodP.x*27.+sin(foodP.z*17.)*3.+foodP.y*15.);
        diffuseColor.rgb*=.94+.13*grain+.042*veins;
      `);
    };
    paints.set(key,material);
  }
  return paints.get(key);
}
// Shared geometry; group dimensions in metres, origin at the countertop.
function piece(parent,color,x,y,z,w,h,d,rough=.52,geo=sphere){
  if(Math.max(w,h,d)<.012)geo=geo===sphere?crumb:geo===disc?pore:geo;
  const m=new T.Mesh(geo,paint(color,rough));
  m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;
  parent.add(m);return m;
}
// One draw per shared mesh/material pair. Keep the original shapes cached.
function batch(g){
  g.updateWorldMatrix(true,true);
  const groups=new Map(),inverse=g.matrixWorld.clone().invert();
  g.traverse(m=>{
    if(!m.isMesh)return;
    const key=m.geometry.uuid+m.material.uuid;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(m);
  });
  for(const parts of groups.values()){
    if(parts.length<3)continue;
    const inst=new T.InstancedMesh(parts[0].geometry,parts[0].material,parts.length);
    parts.forEach((p,i)=>{inst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,p.matrixWorld));p.removeFromParent()});
    inst.castShadow=inst.receiveShadow=true;g.add(inst);
  }
}
function egg(g){
  for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7;
    for(const edge of [true,false]){
      const diameter=.062+.008*Math.sin(3*a)-(edge?0:.005);
      piece(g,edge?0xbb702d:0xfff9e7,.023*Math.cos(a),edge?.002:.004,.019*Math.sin(a),diameter,edge?.004:.007,diameter,.33);
    }
  }
  piece(g,0xff9d0a,.005,.011,-.002,.043,.021,.042,.21);
  for(let i=0;i<22;i++){
    const a=i*2.4,r=.038+.007*Math.sin(i*9);
    piece(g,0xffefc5,Math.cos(a)*r,.006,Math.sin(a)*r,.003,.002,.003,.3);
  }
  for(let i=0;i<9;i++)piece(g,0x65442c,.036*Math.cos(i*4),.007,.034*Math.sin(i*4),.0016,.001,.001);
}
function tomato(g){
  for(let i=0;i<3;i++){
    const s=new T.Group();g.add(s);s.position.set((i-1)*.024,.005+i*.004,(1-i)*.009);
    s.rotation.z=i?-.10:0;
    piece(s,0xb51e12,0,0,0,.068,.008,.067,.27,disc);
    piece(s,0xff6544,0,.004,0,.062,.001,.061,.34,disc);
    piece(s,0xffb374,0,.0046,0,.012,.001,.012);
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2+.4,x=Math.cos(a),z=Math.sin(a);
      piece(s,0xd42e14,x*.018,.0046,z*.018,.016,.001,.021,.18).rotation.y=-a;
      for(const k of [-1,1])piece(s,0xffdc97,x*.018+k*z*.004,.0052,z*.018-k*x*.004,.004,.0009,.002,.35).rotation.y=-a;
    }
  }
}
function seared(g,color,sliced){
  const count=sliced?4:1;
  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*.026,z=Math.sin(i*2)*.005,w=sliced?.029:.11;
    piece(g,0x66321b,x,.011,z,w,.022,.074,.41);
    piece(g,color,x,.015,z,w*.91,.016,.069,.33);
    for(let j=-2;j<=2;j++){
      const y=.023-.00098*j*j;
      piece(g,0x53200e,x,y,z+j*.011,w*(.92-.11*Math.abs(j)),.0018,.003,.46).rotation.y=.09;
    }
    for(let j=0;j<6;j++)piece(g,j%2?0x54722b:0xf2b36c,x+w*.18*Math.sin(j*8),.023,.012*Math.cos(j*3.7)+z,.002,.0015,.003).rotation.y=j;
  }
}
const cube=new T.BoxGeometry(1,1,1,6,6,6);
const pos=cube.attributes.position;
for(let i=0;i<pos.count;i++){
  const v=new T.Vector3().fromBufferAttribute(pos,i),c=v.clone().clampScalar(-.36,.36);
  v.sub(c).normalize().multiplyScalar(.14).add(c);pos.setXYZ(i,v.x,v.y,v.z);
}
cube.computeVertexNormals();
function corn(g,cooked){
  for(let i=0;i<4;i++){
    const part=new T.Group();g.add(part);
    part.position.set((i%2-.5)*.052,.011,(Math.floor(i/2)-.5)*.052);
    piece(part,0xffe2a5,0,0,0,.035,.02,.035,.62,disc);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      piece(part,cooked?0xf6ad22:0xffd952,.018*Math.cos(a),0,.018*Math.sin(a),.011,.022,.009,.28).rotation.y=-a;
    }
  }
}
function berry(g){
  for(let i=0;i<7;i++){
    const a=i*Math.PI/3, x=i===6?0:.016*Math.cos(a),z=i===6?0:.016*Math.sin(a);
    piece(g,i%2?0xcd1e32:0xe3373b,x,.006,z,.016,.012,.014,.28);
    piece(g,0xff9b90,x,.011,z,.011,.003,.009,.32);
    piece(g,0xffda7f,x+.006,.009,z,.0015,.002,.001);
  }
}
function chopped(g,t,s,color){
  const dice=s.cut==='dice', strip=s.cut==='strip', nx=dice?3:5, nz=dice?3:1;
  const size=Math.min(.15,Math.max(.05,Math.cbrt((t.weight||.15)/850)*1.6));
  const h=size*(dice?.26:strip?.16:.32);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const a=i*13+j*7, x=size*((i+.5)/nx-.5),z=size*((j+.5)/nz-.5);
    const bit=piece(g,color,x,h/2,z+.002*Math.sin(a),size/nx*.91,h*(1+.1*Math.sin(a)),size/nz*.85,.43,cube);
    bit.rotation.y=.09*Math.sin(a);
    if(/烤|煎/.test(s.m))for(let n=0;n<3;n++)
      piece(g,0x844020,x,h*(1+.05*Math.sin(a)),z+(n-1)*size/nz*.22,.006,.0015,.004,.62);
  }
}
export function showFood(t,s,V,mats){
  const special=['煎蛋','煎熟肉','烤麵包','白飯','熟蛋'].includes(s.m);
  if(!t.g || !(s.cut || special || V.pieces))return;
  const key=[s.cut,s.m,s.left].join('/');
  if(key===V.cutKey)return;
  V.cutKey=key;V.pieces?.traverse(o=>{if(o.isInstancedMesh)o.dispose()});V.pieces?.removeFromParent();V.pieces=null;
  const whole=t.g.children[0];if(!whole)return;
  whole.visible=!(special||s.cut);
  if(whole.visible){delete t.serving;return;}
  const raw=t.parts.find(p=>mats[p.mat]?.food)?.mat;
  t.serving=servingSize(t,s,raw);
  const color=mats[s.m||raw]?.color||'#b67244';
  const g=V.pieces=new T.Group();t.g.add(g);
  if(s.cut==='slice' && raw==='番茄肉' && !s.m)tomato(g);
  else if(s.cut==='slice' && raw==='生玉米' && s.m!=='焦炭')corn(g,!!s.m);
  else if(s.cut==='dice' && raw==='草莓肉' && !s.m)berry(g);
  else if(s.m==='煎熟肉' && (!s.cut || s.cut==='slice'))seared(g,color,!!s.cut);
  else if(s.cut)chopped(g,t,s,color);
  else if(s.m==='煎蛋')egg(g);
  else if(s.m==='熟蛋'){
    for(const x of [-.024,.024]){
      piece(g,0xfffcf0,x,.011,0,.043,.022,.058);
      piece(g,0xffbf39,x,.021,0,.026,.006,.027);
    }
  }else if(s.m==='白飯'){
    piece(g,0xfff9ef,0,.020,0,.103,.04,.097);
    for(let i=0;i<96;i++){
      const r=.96*Math.sqrt(i/96),a=i*2.4;
      piece(g,i%2?0xfffef8:0xeee6d4,.051*r*Math.cos(a),.020+.02*Math.sqrt(1-r*r),.048*r*Math.sin(a),.008,.0035,.0038,.36).rotation.y=a+.7*Math.sin(i*13);
    }
  }else if(s.m==='烤麵包'){
    piece(g,0x954619,0,.016,0,.125,.032,.087,.7,cube);
    piece(g,0xe1a454,0,.032,0,.114,.003,.076,.72,cube);
    for(let i=0;i<72;i++){
      const a=i*2.4,r=Math.sqrt(i/72),d=.0015+.001*(1+Math.sin(i*7));
      piece(g,i%3?0xc5813f:0xf4c77e,.053*r*Math.cos(a),.03345,.034*r*Math.sin(a),d,.0006,d*.65,.85,disc).rotation.y=a;
    }
    for(let j=-2;j<=2;j++){
      piece(g,0x995522,j*.019,.0338,0,.003,.0006,.063,.76,cube).rotation.y=.28;
    }
  }
  batch(g);
  g.scale.setScalar((s.left??1)**.7);
}
