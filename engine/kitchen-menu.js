
const recipes=[
  ['番茄蛋湯','番茄肉 生蛋','湯鍋裝水，番茄切丁，放入蛋煮熟'],
  ['南瓜玉米飯','生南瓜 生玉米 生米','南瓜切丁，玉米切片，與米加水同煮'],
  ['香煎肉排','生肉','切片，乾鍋加熱，用 inspect 指定肉查看，已熟可盛盤，想要焦香可再煎'],
  ['雙色烤蔬菜','生馬鈴薯 蘿蔔肉','切條，放烤盤加熱至金黃'],
  ['青菜肉絲湯','青菜葉 生肉','肉切條，湯鍋加水煮熟再放青菜'],
  ['水果拼盤','蘋果肉 草莓肉','蘋果切片，草莓切丁，同放瓷盤'],
  ['煎蛋吐司','生蛋 麵包','乾鍋煎蛋，麵包烘至金黃，盛盤'],
  ['湖畔魚湯','生魚 蘿蔔肉','魚與蘿蔔切片，加水煮熟'],
  ['午後紅茶','茶葉','水壺加水加熱，放入茶葉浸泡']
];
export function kitchenMenu(all,M){
    const stock=new Map();
    for(const t of all){
      if(!t.loose || M.isGone(t.id))continue;
      const raw=M.of(t).food;
      if(raw && M.mat(t)===raw && !stock.has(raw))stock.set(raw,t.id);
    }
    return ['湖畔小廚｜自由搭配，列出尚有原料的做法。拿食材走近 prep-board，用 hand slice／strip／dice，再 put 到鍋裡。爐 stove、烤盤 griddle，記得關火。可等放涼後 take、mouth。盛熱食：先拿 platter 用 put 指定 griddle（會放在旁邊），再拿 turner，hand scoop 的 thing 填食材、to 填 platter 或 pot。',...recipes.flatMap(([name,need,how])=>{
      const ids=need.split(' ').map(x=>stock.get(x));
      return ids.every(Boolean)?[name+' ('+ids.join(',')+') '+how]:[];
    }),'現有原料 '+[...stock.values()].join(' ')].join('\n');
}
