import { supports } from "../engine/lakehome.js";

function radius(t) {
  if (!t.box) return .1;
  const [lo,hi]=t.box;
  return Math.hypot(...[0,2].map(i=>Math.max(Math.abs(lo[i]),Math.abs(hi[i]))))*(t.scale??1);
}

// Use the same support in server motion and in the rendered physics client.
// Find a free patch on the near side instead of stacking everything at the centre.
export function landing(table,item,from,things,moved) {
  const shape=table.base && supports.get(table.id);
  if (!shape) return;
  const [x,y,z]=table.at, top=y+shape.height;
  const size=radius(item), margin=size+.035;
  const occupied=[];
  for(const t of things) {
    if (!t.loose || t.id===item.id) continue;
    const pos=moved[t.id]??t.at;
    if (pos.length>=3 && Math.abs(pos[1]-top)<.12) occupied.push([pos[0],pos[2],radius(t)]);
  }
  let best=null, score=Infinity;
  for(let i=-10;i<=10;i++) for(let j=-5;j<=5;j++) {
    const dx=i*.09, dz=j*.09;
    if(Math.abs(dx)+margin>shape.x || Math.abs(dz)+margin>shape.z) continue;
    if(shape.shape==="circle" && Math.hypot(dx,dz)+margin>shape.x) continue;
    const a=x+dx,b=z+dz;
    if(occupied.some(([u,v,r])=>Math.hypot(a-u,b-v)<margin+r)) continue;
    const cost=Math.hypot(a-from[0],b-from.at(-1))+.6*Math.hypot(dx,dz);
    if(cost<score){score=cost;best=[a,top+.02,b];}
  }
  return best;
}
