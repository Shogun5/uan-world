import * as T from 'three';
import {overSupport} from './placement.js';
const V=T.Vector3;
// The blade sits 10 cm in front of the handle origin. Keep the turner in hand.
export function scoopStep(e,j,ph,dt,palm,local,done){
  const id='scoop:'+e.id,body=ph.bodies.get(j.thing.id),blade=ph.bodies.get('turner');
  const stop=msg=>{
    if(j.loaded)ph.release(id,new V());
    e.pose.reach(j.s,null);done(e,msg);
  };
  if(!body||!blade||!ph.holds(e.id)||e.holding?.t.id!=='turner')return stop('鍋鏟或食材不在了');
  j.t+=dt;
  if(j.rest){if(j.t>j.rest)stop('放手了');return}
  if(j.t>5)return stop('鏟子還沒對準，請檢查食材落點');
  if(!j.src){
    if(body.by||!ph.can(j.thing))return stop('食材正在被拿取或太重');
    j.src=new V().copy(body.b.translation());j.dst=new V(...j.at);
    if(j.src.distanceTo(j.dst)>1.25)return stop('太遠，請把盤子移近');
    j.axis=e.P.root.position.clone().sub(j.src).setY(0).normalize();
    j.rot=new T.Quaternion().setFromAxisAngle(new V(0,1,0),Math.atan2(j.axis.x,j.axis.z));
  }
  const u=j.loaded?Math.min(1,(j.t-j.start)/1.65):0;
  const p=j.src.clone().lerp(j.dst,u*u*(3-2*u));
  p.y+=.23*Math.sin(Math.PI*u);
  const handle=p.clone().addScaledVector(j.axis,.1);handle.q=j.rot;
  e.pose.reach(j.s,local(e,handle.clone().addScaledVector(j.axis,.1)),'in',.64);
  const gap=palm(e,j.s).distanceTo(handle);
  if(gap>.42){if(j.loaded||j.t>2)return stop('離握柄太遠，請靠近鍋盤中間');return}
  j.handle=handle;
  j.food=p.clone();j.food.y+=.014;j.food.q=j.rot;
  if(!j.loaded){
    if(j.t<.55||handle.distanceTo(blade.b.translation())>.058)return;
    if(body.by||j.src.distanceTo(body.b.translation())>.07)return stop('食材移動了，請再看位置');
    j.loaded=true;j.start=j.t;
    ph.grab(id,j.thing,()=>j.food,1);
  }else if(!ph.holds(id))return stop('食材離開鍋鏟，請檢查落點');
  else if(u===1 && overSupport(body.b,j.food)){
    ph.release(id,new V());j.loaded=false;j.rest=j.t+.95;
    j.handle=handle.clone().addScaledVector(j.axis,.19);j.handle.q=j.rot;
  }
}
