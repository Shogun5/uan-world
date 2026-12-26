import {createMatter} from "../engine/matter.js";
import {check} from "../engine/format.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const world=check(JSON.parse(fs.readFileSync(new URL("../worlds/taipei/world.json",import.meta.url),"utf8"))).world;
const things=["teapot","teacup2"].map(id=>world.built.find(t=>t.id===id));
const [pot,cup]=things;
for (const held of [false,true]){
  const m=createMatter({things:()=>things,mats:()=>({}),feel:()=>({kg:1}),tell(){},place:t=>({p:t===pot?[1,0,0]:[0,0,0],held:t===pot&&held,turn:0})});
  const amount=()=>[m.get(pot).w,m.get(cup).w];
  const before=amount();
  const sent=m.empty(pot,0,.5,0,.02);
  const instant=amount();
  assert.ok(Math.abs(before[0]-instant[0]-instant[1])<1e-8 && instant[1]>.019);
  m.step(.5);
  console.log({held,before,instant,after:amount(),delta:+(amount().reduce((x,y)=>x+y)-before[0]).toFixed(6)});
}
