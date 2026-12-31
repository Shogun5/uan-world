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
    return [this.thing.name,cuts[s.cut]?.[0],this.material,m?.seen,Math.round(s.T)+'°C',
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
const recipes=[
  ['番茄蛋湯','番茄肉 生蛋','湯鍋裝水，番茄切丁，放入蛋煮熟'],
  ['南瓜玉米飯','生南瓜 生玉米 生米','南瓜切丁，玉米切片，與米加水同煮'],
  ['香煎肉排','生肉','切片，乾鍋加熱至熟，移開放涼'],
  ['雙色烤蔬菜','生馬鈴薯 蘿蔔肉','切條，放烤盤加熱至金黃'],
  ['青菜肉絲湯','青菜葉 生肉','肉切條，湯鍋加水煮熟再放青菜'],
  ['水果拼盤','蘋果肉 草莓肉','蘋果切片，草莓切丁，同放瓷盤'],
  ['煎蛋吐司','生蛋 麵包','乾鍋煎蛋，麵包烘至金黃，盛盤'],
  ['湖畔魚湯','生魚 蘿蔔肉','魚與蘿蔔切片，加水煮熟'],
  ['午後紅茶','茶葉','水壺加水加熱，放入茶葉浸泡']
];
export function kitchenHand(w,s,action,id){
  const all=w.built.world.built, board=all.find(t=>t.id==='prep-board'), M=w.matter;
  if(!board)return '這裡沒有備料台';
  if(action==='menu'){
    const stock=new Map();
    for(const t of all){
      if(!t.loose || M.S.get(t.id)?.gone)continue;
      const raw=M.of(t).food;
      if(raw && M.mat(t)===raw && !stock.has(raw))stock.set(raw,t.id);
    }
    return ['湖畔小廚｜自由搭配，列出尚有原料的做法。拿食材走近 prep-board，用 hand slice／strip／dice，再 put 到鍋裡。爐 stove、烤盤 griddle，記得關火。',...recipes.flatMap(([name,need,how])=>{
      const ids=need.split(' ').map(x=>stock.get(x));
      return ids.every(Boolean)?[name+' ('+ids.join(',')+') '+how]:[];
    }),'現有原料 '+[...stock.values()].join(' ')].join('\n');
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
