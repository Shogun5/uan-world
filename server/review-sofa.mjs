import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import http from "node:http"; import { createServer, ROOT } from "./index.mjs";
const SEC = {}, sec = (id) => SEC[id] ??= "s".repeat(32) + id;
const T = async (name,f) => f();
await T("台北三個起點坐 sofa2", async () => { const r = fs.mkdtempSync(path.join(os.tmpdir(), "uan-t-")); fs.mkdirSync(path.join(r, "engine")); fs.copyFileSync(path.join(ROOT, "engine/motion.js"), path.join(r, "engine/motion.js")); fs.cpSync(path.join(ROOT, "worlds/taipei"), path.join(r, "worlds/taipei"), { recursive: true }); fs.writeFileSync(path.join(r, "worlds/index.json"), JSON.stringify({ home: "worlds/taipei/world.json", worlds: [] })); const q = createServer({ root: r, eyes: false }), pt = await q.listen(0), id = "owner-t-0001", es = await new Promise((ok) => http.get({ port: pt, path: `/api/live?id=${id}&s=${sec(id)}`, headers: { host: "localhost" }, agent: false }, (y) => { y.resume(); ok(y); })); const mk = await (await fetch(`http://localhost:${pt}/api/cards`, { method: "POST", headers: { "x-uan-page": id + "." + sec(id) }, body: JSON.stringify({ id, do: "make", names: ["小茶", "小客"], can: { say: true, move: true }, url: "http://localhost:" + pt }) })).json();
  const g = async (i, n, b = {}) => (await (await fetch(`http://localhost:${pt}/guest/${n}`, { method: "POST", headers: { authorization: "Bearer " + mk.made[i].key }, body: JSON.stringify(b) })).json()).text; await g(0, "enter"); await g(1, "enter"); const w = [...q.worlds.all.values()][0], [A, B] = [...w.comers.values()], M = w.matter, t = (id) => w.built.world.built.find((o) => o.id === id); if (process.env.TEA) console.log("  桌面", t("tea").at); Object.assign(w.people[A.id], { at: [6.75, 99.48, .7], turn: -90, going: null }); Object.assign(w.people[B.id], { at: [7.6, 99.48, 1.6], turn: -120, going: null });
  try{
    const {default:assert}=await import("node:assert/strict");
    for (const action of ["pour","dip"]) {
      const check=(at,hold="teapot")=>w.stage.hand(A,{at:[0,99.48,0],hold},{do:action,at});
      const ok=action==="pour"?"倒了":"浸到了";
      for(const at of [[1.7,101.58,0],[0,98.78,1.7],[0,null,0]])assert.equal(check(at),ok);
      for(const at of [[1.71,null,0],[0,101.59,0],[0,98.77,0],[0,1],[NaN,0,0],null])assert.notEqual(check(at),ok);
      for(const id of ["","gone"])assert.notEqual(check([0,null,0],id),ok);
      console.log(action,"公共場所手持及距離邊界通過");
    }
    const chair=t("sofa2");console.log(chair.at,chair.turn,chair.can.filter(o=>o.do==="sit"));
    for(const a of [[4.6,99.48,1],[3.6,99.48,2.5],[6.75,99.48,.7]]){
      const s=w.people[A.id];Object.assign(s,{at:[...a],do:"",on:"",going:null,walk:null});
      const result=await g(0,"body",{to:"sofa2",do:"坐下"});
      assert.equal(s.on,"sofa2");assert.equal(s.do,"坐下");console.log(JSON.stringify({a,at:s.at,do:s.do,on:s.on,result:result?.slice(-130)}));
    }
    // 第二位客人本輪未碰過沙發，避免兩分鐘重複接觸的消音。
    Object.assign(w.people[A.id],{at:[7.6,99.48,1.6],on:"",do:""});
    Object.assign(w.people[B.id],{at:[4.6,99.48,1],on:"",do:""});
    const events=[],hear=w.hear;
    w.hear=(e)=>{if(e.kind==="feel"&&e.to===B.id)events.push(e.kind);return hear(e)};
    const lying=await g(1,"body",{to:"sofa2",do:"躺下"});
    assert.equal(w.people[B.id].do,"躺下");
    assert.match(lying,/正在躺下，躺起來.*，.+：/);
    assert.equal(events.length,0);
    const contact=(temp,inline)=>w.feel(B.id,{key:"l_thigh",u:4,v:1},{newton:224,temp,soft:.7,grip:.5,bounce:.2},"測試",inline);
    contact(60,true);assert.equal(events.length,1);
    contact(20,false);assert.equal(events.length,2);
    console.log("躺下回覆",lying,"一般接觸不再重複通知，異溫及外界接觸保留");
  } finally { es.destroy();q.http.closeAllConnections?.(); q.http.close(); } });
