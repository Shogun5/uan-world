import {doneness} from "./kitchen-doneness.js";
import {kitchenMenu} from './kitchen-menu.js';
// 每份食材的可變資料只放在 matter 狀態，避免改動同品種的其他食材。
const cuts={slice:['切片',1.35],strip:['切條',1.55],dice:['切丁',1.8]};
const soft=new Set(['番茄肉','蘋果肉','草莓肉','麵包','青菜葉']);
const firm=new Set(['生南瓜','蘿蔔肉','生馬鈴薯','生肉','生魚','生玉米']);
export class Ingredient {
  constructor(thing,state,raw,mats){
    this.thing=thing; this.state=state; this.raw=raw; this.mats=mats;
  }
  get material(){return this.state.m || this.raw}
  get properties(){return this.mats[this.material]}
  get options(){
    if(this.state.gone || this.state.fire || this.state.T>60 || this.material==='焦炭')return [];
    const styles=firm.has(this.raw)?['slice','strip','dice']:soft.has(this.raw)?['slice','dice']:[];
    return this.state.cut ? styles.filter(k=>k==='dice' && this.state.cut!=='dice') : styles;
  }
  describe(){
    const s=this.state, m=this.properties;
    return [this.thing.name,cuts[s.cut]?.[0],this.material,doneness(s,this.raw,this.mats),m?.seen,Math.round(s.T)+'°C',
      s.left<.99?'剩'+Math.round(s.left*100)+'%':'',this.options.length?'可'+this.options.map(k=>cuts[k][0]).join('、'):''].filter(Boolean).join(' · ');
  }
  prepare(style){
    if(!this.options.includes(style))return '目前不能這樣切。'+this.describe();
    this.state.cut=style;
    return '已在砧板備料，整份仍拿在手上。'+this.describe();
  }
}
export const cutSpeed=state=>cuts[state.cut]?.[1]??1;
export const cutLabel=state=>cuts[state.cut]?.[0];
export function kitchenHand(w,s,action,id){
  const all=w.built.world.built, board=all.find(t=>t.id==='prep-board'), M=w.matter;
  if(action==="inspect"&&id){
    const target=all.find(t=>t.id===id||t.name===id);
    if(target&&M.of(target).food&&!M.isGone(target.id)){
      const p=M.world(target,[0,0,0]);
      if(target.id!==s.hold&&(!s.at||s.at.length!==3||!(Math.hypot(p[0]-s.at[0],p[2]-s.at[2])<=2&&Math.abs(p[1]-s.at[1])<=2)))return "請靠近食材再查看";
      return new Ingredient(target,M.get(target),M.of(target).food,w.built.world.mats).describe();
    }
  }
  if(!board)return '這裡沒有備料台';
  if(action==='menu'){
    return kitchenMenu(all,M);
  }
  const t=all.find(t=>t.id===s.hold);
  if(!t || (id && id!==t.id && id!==t.name && id!==board.id))return '先用 hand take 拿起要處理的食材';
  const raw=M.of(t).food;
  if(!raw || M.S.get(t.id)?.gone)return '手上沒有可處理的食材';
  const item=new Ingredient(t,M.get(t),raw,w.built.world.mats);
  if(action==='inspect')return item.describe();
  if(s.going || s.at?.length!==3 || Math.hypot(...board.at.map((v,i)=>v-s.at[i]))>1.65)return '請先走近備料台 prep-board，站穩後再切';
  return item.prepare(action);
}
