import * as T from 'three';
const sphere=new T.SphereGeometry(.5,24,14), disc=new T.CylinderGeometry(.5,.5,1,32);
const paints=new Map();
function paint(color,roughness){
  const key=color+'-'+roughness;
  if(!paints.has(key))paints.set(key,new T.MeshStandardMaterial({color,roughness}));
  return paints.get(key);
}
// Shared geometry; group dimensions in metres, origin at the countertop.
function piece(parent,color,x,y,z,w,h,d,rough=.52,geo=sphere){
  const m=new T.Mesh(geo,paint(color,rough));
  m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;
  parent.add(m);return m;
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
function seared(g,color){
  piece(g,0x67301b,0,.012,0,.111,.024,.074,.45,disc);
  piece(g,color,0,.024,0,.104,.004,.069,.38);
  for(let i=-2;i<=2;i++)piece(g,0x502315,i*.018,.0255,0,.004,.0015,.059-Math.abs(i)*.01,.54).rotation.y=.38;
}
const cube=new T.BoxGeometry(1,1,1);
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
    const bit=piece(g,color,x,h/2,z,size/nx*.82,h*(1+.05*Math.sin(a)),size/nz*.85,.43,cube);
    bit.rotation.y=.07*Math.sin(a);
  }
}
export function showFood(t,s,V,mats){
  const special=['煎蛋','煎熟肉','烤麵包','白飯','熟蛋'].includes(s.m);
  if(!t.g || !(s.cut || special || V.pieces))return;
  const key=[s.cut,s.m,s.left].join('/');
  if(key===V.cutKey)return;
  V.cutKey=key;V.pieces?.removeFromParent();V.pieces=null;
  const whole=t.g.children[0];if(!whole)return;
  whole.visible=!(special||s.cut);
  if(whole.visible)return;
  const raw=t.parts.find(p=>mats[p.mat]?.food)?.mat;
  const color=mats[s.m||raw]?.color||'#b67244';
  const g=V.pieces=new T.Group();t.g.add(g);
  if(s.cut==='slice' && raw==='番茄肉' && !s.m)tomato(g);
  else if(s.cut==='slice' && raw==='生玉米' && s.m!=='焦炭')corn(g,!!s.m);
  else if(s.cut==='dice' && raw==='草莓肉' && !s.m)berry(g);
  else if(s.cut)chopped(g,t,s,color);
  else if(s.m==='煎蛋')egg(g);
  else if(s.m==='熟蛋'){
    for(const x of [-.024,.024]){
      piece(g,0xfffcf0,x,.011,0,.043,.022,.058);
      piece(g,0xffbf39,x,.021,0,.026,.006,.027);
    }
  }else if(s.m==='白飯'){
    piece(g,0xfff9ef,0,.020,0,.103,.04,.097);
    for(let i=0;i<32;i++){
      const r=.045*Math.sqrt(i/32),a=i*2.4;
      piece(g,i%2?0xfffef8:0xeee6d4,r*Math.cos(a),.018+.02*Math.sqrt(1-(r/.05)**2),r*Math.sin(a),.009,.004,.004,.36).rotation.y=a;
    }
  }else if(s.m==='烤麵包'){
    piece(g,0x954619,0,.016,0,.125,.032,.087,.7,cube);
    piece(g,0xe1a454,0,.032,0,.114,.003,.076,.72,cube);
  }else seared(g,color);
  g.scale.setScalar((s.left??1)**.7);
}
