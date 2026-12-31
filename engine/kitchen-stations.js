// Local work surfaces (metres). Add another station by registering its usable
// top and slot offsets. World poses are resolved again after release.
const stations=new Map([
  ['platter',{height:.024,slots:[-.078,.078],radius:.068}],
  ['prep-board',{height:.031,slots:[-.07,.05],radius:.085}],
  ['griddle',{height:.065,slots:[0,-.115,.115],radius:.09}]
]);
export function stationPlan(M,target,item,things){
  const o=M.of(target), food=M.of(item).food;
  // The back counter next to the lake griddle. Never put the serving plate on heat.
  if(target.id==='griddle' && item.id==='platter'){
    const local=[-.36,.009,-.66],at=M.world(target,local);
    if(things.some(t=>{
      if(!t.loose||t===item||M.isGone(t.id))return false;
      const q=M.world(t,[0,0,0]);return Math.abs(q[1]-at[1])<.13 && Math.hypot(q[0]-at[0],q[2]-at[2])<.29;
    }))return null;
    return {target,local,at,r:.105,side:true};
  }
  const config=stations.get(target.id);
  if(config && food){
    for(const x of config.slots){
      const at=M.world(target,[x,config.height,0]);
      const blocked=things.some(t=>{
        if(!t.loose || t===item || t===target || M.isGone(t.id))return false;
        const q=M.world(t,[0,0,0]);
        return Math.abs(q[1]-at[1])<.085 && Math.hypot(q[0]-at[0],q[2]-at[2])<config.radius+.02;
      });
      if(!blocked)return {target,at,local:[x,config.height,0],r:config.radius};
    }
    return null;
  }
  if(o.heat && o.heat.temp>=100 && M.of(item).v){
    const [x,y,z]=o.heat.at;
    return {target,at:M.world(target,[x,y+.014,z]),local:[x,y+.014,z],r:o.heat.r*(target.scale??1)};
  }
  if(o.v && food && !o.v.box && o.v.rx>=.075){
    const [x,y,z]=o.v.at;
    return {target,at:M.world(target,[x,y+o.v.h/(target.scale||1)+.008,z]),r:Math.min(o.v.rx,o.v.rz)};
  }
}
export function heatSource(M,t,things){
  const p=M.world(t,[0,0,0]);
  const sources=things.filter(u=>{
    const h=M.of(u).heat;
    if(!h||u===t||h.temp<100||M.isGone(u.id))return false;
    const c=M.world(u,h.at);
    return Math.hypot(c[0]-p[0],c[2]-p[2])<h.r*(u.scale??1) && p[1]>c[1]-.35 && p[1]<c[1]+(M.of(u).lamp?.55:.1);
  });
  return sources.find(u=>M.get(u).on)??sources[0];
}
export function stationResult(M,item,plan,things){
  const t=plan.target;
  if(M.isGone(item.id)||M.isGone(t.id))return '放手後未能確認位置';
  const p=M.world(item,[0,0,0]);
  const vessel=M.of(t).v;
  const center=M.world(t,vessel?vessel.at:plan.local);
  if(![...p,...center].every(Number.isFinite))return '放手後未能確認位置';
  const low=center[1]-(vessel?.015:.04), high=center[1]+(vessel?.h??.035)+.015;
  if(p[1]<low || p[1]>high || Math.hypot(p[0]-center[0],p[2]-center[2])>plan.r)
    return '放手後偏離'+t.name+'的落點，'+(p[1]<low-.3?'掉到下方，靠近後用 hand take '+item.id+' 撿回':'水平偏離 '+Math.round(100*Math.hypot(p[0]-center[0],p[2]-center[2]))+' 公分，請重新拿起');
  if(plan.side)return '瓷盤已放在烤盤旁的檯面，可用鍋鏟盛菜';
  const heater=M.of(t).heat?heatSource(M,item,[t]):heatSource(M,t,things);
  if(M.of(t).heat && !heater)return '已放手，食物在加熱範圍外';
  const inPan=M.of(t).v;
  const suffix=heater ? (M.get(heater).on?'，熱源已開':'，熱源未開') : inPan?'，鍋下沒有爐火':'';
  return item.name+'已放在'+t.name+(inPan?'裡':'上')+suffix;
}
