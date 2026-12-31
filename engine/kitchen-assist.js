/** Assist only portable ingredients and tools. No changes to voluntary release or throws. */
export function steady(t,mats){
  return t.loose && t.feel.kg<=3 && (t.serving || ['turner','pot','platter'].includes(t.id) ||
    t.parts?.some(p=>mats[p.mat]?.food)) ? true : false;
}
export function gripLoad(strain,gap,limit,assisted){
  const ratio=gap/Math.max(.2,limit);
  if(ratio<=1)return Math.max(0,strain-(assisted?3:1.4)/60);
  // Discount brief lag from turning. Sustained obstruction still breaks the grasp.
  return strain+ratio/60*(assisted && gap<1.15?.42:1);
}
export function coolingTime(t,o,s){
  if(s.fire||o.ice||!t.loose)return 0;
  if(o.food)return s.cut==='dice'?14:s.cut?18:24;
  if(o.v)return s.w>.05?36:22;
  return 0;
}
export function waitHint(T,air,tau){
  if(!tau||T<=58||air>=58)return '';
  return '離火後約 '+Math.ceil(tau*Math.log((T-air)/(58-air)))+' 秒可拿（若留在熱鍋裡會更久）';
}
