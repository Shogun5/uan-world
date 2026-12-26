import assert from "node:assert/strict";
import {speechBytes} from "./speech-fallback.mjs";
for(const mode of ["main","empty","broken","status","only","normal","expired","bothEmpty"]){
  const sent=[];
  let time=0;
  const result=speechBytes({
    main:mode==="normal"?null:"primary",fallback:mode==="only"?null:"backup",
    voice:"usual",primaryVoice:"special",now:()=>time,warn(){},
    ask:async(url,voice,budget)=>{
      sent.push([url,voice,budget]);
      time+=mode==="expired"?25001:8000;
      return {ok:mode!=="status"||url==="backup",arrayBuffer:async()=>{
        if(mode==="bothEmpty"||mode==="empty"&&url==="primary") return new ArrayBuffer(0);
        if(["broken","expired"].includes(mode)&&url==="primary") throw Error("斷線");
        return Buffer.from(url);
      }};
    }
  });
  if(["bothEmpty","expired"].includes(mode)) await assert.rejects(result);
  else assert.equal((await result).toString(),["only","main"].includes(mode)?"primary":"backup");
  if(mode!=="normal") assert.deepEqual(sent[0],["primary","special",mode==="only"?25000:12000]);
  if(["main","only","normal","expired"].includes(mode))assert.equal(sent.length,1);
  else assert.deepEqual(sent[1],["backup","usual",17000]);
  console.log(mode,"OK");
}
