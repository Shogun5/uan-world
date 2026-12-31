// Metres. The whole serving stays one rigid body even after slicing.
export function servingSize(t,s,raw){
  const length=Math.min(.15,Math.max(.05,Math.cbrt((t.weight||.15)/850)*1.6));
  let dims;
  if(s.cut==='slice' && raw==='番茄肉' && !s.m)dims=[.116,.018,.085];
  else if(s.cut==='slice' && raw==='生玉米' && s.m!=='焦炭')dims=[.099,.022,.099];
  else if(s.cut==='dice' && raw==='草莓肉' && !s.m)dims=[.048,.013,.045];
  else if(s.cut==="slice" && s.m==="煎熟肉")dims=[.11,.025,.084];
  else if(s.cut)dims=[length,length*(s.cut==='dice'?.26:s.cut==='strip'?.16:.32),length*.9];
  else dims=({煎蛋:[.108,.021,.098],熟蛋:[.091,.024,.058],煎熟肉:[.111,.026,.074],白飯:[.103,.042,.097],烤麵包:[.125,.034,.087]})[s.m];
  return dims?.map(v=>v*(s.left??1)**.7);
}

export function syncServing(e,R){
  const size=e.t.serving;
  if(e.appliedSize===size)return;
  const b=e.b;
  if(!b.numColliders())return;
  const first=b.collider(0);
  if(!e.originalFood){
    if(!size)return;
    e.originalFood={total:b.mass(),shape:first.shape,offset:first.translationWrtParent(),rotation:first.rotationWrtParent(),
      friction:first.friction(),bounce:first.restitution(),mass:first.mass(),r:e.r,h:e.h,top:e.top,cy:e.c.y};
  }
  const saved=e.originalFood;
  if(size){
    const [x,y,z]=size.map(n=>Math.max(.004,n*(e.t.s??1)));
    first.setShape(new R.Cuboid(x/2,y/2,z/2));
    first.setTranslationWrtParent({x:0,y:y/2,z:0});
    first.setRotationWrtParent({x:0,y:0,z:0,w:1});
    first.setMass(saved.total);
    first.setFriction(.82);first.setRestitution(.01);
    e.h=e.top=y;e.r=Math.max(x,z)/2;e.c.y=y/2;
  }else{
    first.setShape(saved.shape);first.setTranslationWrtParent(saved.offset);
    first.setRotationWrtParent(saved.rotation);first.setMass(saved.mass);
    first.setFriction(saved.friction);first.setRestitution(saved.bounce);
    e.h=saved.h;e.top=saved.top;e.r=saved.r;e.c.y=saved.cy;
  }
  for(let i=1;i<b.numColliders();i++)b.collider(i).setEnabled(!size);
  b.recomputeMassPropertiesFromColliders();b.wakeUp();
  e.appliedSize=size;
}
