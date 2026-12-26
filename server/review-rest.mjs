// Only the think function, no app startup, external models or saved state.
import {bare,quietReport} from "./listen-state.mjs";
import vm from "node:vm";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import {createLife} from "./life.mjs";
const source=fs.readFileSync(new URL("../brain.mjs",import.meta.url),"utf8");
const loop=source.slice(source.indexOf("async function think("),source.indexOf("console.log(`「${model}」"));
assert(loop.startsWith("async function think(")&&loop.trim().endsWith("}"));
for(const mode of ["quiet","once","six","stop"]){
 let calls=0,heard=0;const actions=[];
 const env={talk:[],model:"fixture",llm:"offline:",key:"",base:()=>"",plain:false,slow:false,who:"",tried:new Map(),said:[],all:[],tools:[{function:{name:"body"}}],bare,quietReport,text:x=>x.content[0].text,console:{log(){}},AbortSignal,
  fetch:async()=>{calls++;assert(calls<=10);const run=calls===1||mode!=="stop"&&calls<=9;
   return {ok:true,json:async()=>({choices:[{message:run?{tool_calls:[{id:String(calls),function:{name:"body",arguments:JSON.stringify({do:calls===1?"躺下":"靜坐"})}}]}:{content:"。"}}]})}},
  call:async(name,a)=>{if(name==="body")actions.push(a.do);return {content:[{text:name==="body"?"正在"+a.do:++heard<=(mode==="six"?6:mode==="once"?1:0)?"身體有感覺":"很安靜"}]}}
 };
 await vm.runInNewContext(loop+';think("合成測試")',env);
 assert.equal(calls,({quiet:6,once:6,six:8,stop:2})[mode]);
 console.log(mode,{calls,actions:actions.length,last:actions.at(-1)});
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"uan-rest-fixture-"));
try{
 const l=createLife(tmp);
 for(const pose of ["躺下","靜坐","站立"]){
  l.tick(pose,0,0,pose);const state=l.state(pose),before=state.tired;
  for(let i=0;i<60;i++)l.tick(pose,1,0,pose);
  console.log(pose,"60s delta",+(state.tired-before).toFixed(4));
 }
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
