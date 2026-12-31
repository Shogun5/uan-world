// The kitchen simulates one temperature per serving. Tenderness and browning
// accumulate independently. Thresholds come from the material's reaction data.
export function meatStage(s,raw,mats,T,wet,seconds){
  if(raw!=='生肉'||(s.m && s.m!=='熟肉'))return;
  const rules=mats[raw].react;
  const cook=rules.find(r=>r.mode===(wet?'wet':'warm'));
  const brown=rules.find(r=>r.mode==='dry');
  if(!cook||!brown)return;
  // Prior saves have only one timer. Dry-heat time also counts toward cooking.
  const prev=s.c||0;
  s.cookedFor??=s.m===cook.to?cook.sec:prev;
  s.brownedFor??=s.cTo===brown.to?prev:0;
  if(T>=cook.minT)s.cookedFor=Math.min(cook.sec,s.cookedFor+seconds);
  if(!wet && T>=brown.minT)s.brownedFor=Math.min(brown.sec,s.brownedFor+seconds);
  const done=s.cookedFor+1e-8>=cook.sec;
  const transition=done && !wet && s.brownedFor+1e-8>=brown.sec?brown:done&&!s.m?cook:null;
  return {transition};
}

export function doneness(s,raw,mats){
  if(raw!=='生肉'||s.gone||s.fire)return '';
  if(s.m==='煎熟肉')return '已熟，表面已煎香';
  if(s.m==='熟肉')return s.brownedFor>0?'已熟，可盛盤，繼續乾煎會更香':'已熟，可盛盤';
  if(s.m)return '';
  const rule=mats[raw]?.react?.find(r=>r.mode==='warm');
  if(!rule)return '';
  const pct=Math.min(99,Math.floor(100*(s.cookedFor??s.c??0)/rule.sec));
  return pct?'尚未熟（'+pct+'%），請繼續加熱':'尚未熟';
}
