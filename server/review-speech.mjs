import assert from "node:assert/strict";
import {speak} from "./speech-fallback.mjs";
// 每一種情況：主要的服務怎麼壞，最後聽到的是誰的聲音
for(const [mode,want] of [["main","primary"],["empty","backup"],["broken","backup"],["status","backup"],["only","primary"],["normal","backup"],["slow",""],["bothEmpty",""]]){
  const heard=[];
  await speak({text:"今天天氣很好，我想去湖邊走一走，看看貓在做什麼。",
    main:mode==="normal"?undefined:{url:"primary",voice:"special"},spare:mode==="only"?undefined:{url:"backup",voice:"usual"},
    send:b=>heard.push(b.toString()),
    ask:async url=>{
      if(mode==="slow") throw Object.assign(Error("慢"),{name:"TimeoutError"});
      if(mode==="broken"&&url==="primary") throw Error("斷線");
      return {ok:mode!=="status"||url==="backup",arrayBuffer:async()=>mode==="bothEmpty"||mode==="empty"&&url==="primary"?new ArrayBuffer(0):Buffer.from(url)};
    }});
  assert.deepEqual([...new Set(heard)],want?[want]:[],mode);
  console.log(mode,"OK");
}
