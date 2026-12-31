// 「我」跟著主人走：樣子、衣服、名字和照片的臉放在萬境那邊，每台認得主人的裝置都用同一份。
// 訪客沒有這一份，還是只存在自己的瀏覽器。
const LOOK = "lake-person", WEAR = "uan-wear", NAME = "uan-name", AT = "uan-person-at", MINE = "uan-self", OLD = "uan-self-before", AUTO = "uan-auto-look";
const g = (k) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } }, s = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
const b64 = (b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => ok(""); r.readAsDataURL(b); }), raw = (t) => new Blob([Uint8Array.from(atob(t), (c) => c.charCodeAt(0))]);
// 第一次進門時系統隨機給的樣子，不算主人選的
export const autoLook = (t) => s(AUTO, t);
export function createSelf(ctx) { let on = false, busy = false, ready = false, rev = 0; const now = () => JSON.stringify([g(LOOK), g(WEAR), g(NAME), g(AT)]), memo = () => { try { return JSON.parse(g(MINE) || "{}"); } catch { return {}; } }, keep = () => s(MINE, JSON.stringify({ rev, was: now() }));
  const get = async () => { const r = await ctx.link()?.api("self"); if (!r?.ok) throw Error("讀不到"); return r.json(); };
  async function put() { const look = JSON.parse(g(LOOK) || "null"); if (!look) return; const was = now(), f = await ctx.store.get("face:me"), r = await ctx.link()?.send("self", { id: ctx.link().id, look, wear: g(WEAR), name: g(NAME), ...(f ? { face: await b64(f instanceof Blob ? f : new Blob([f])) } : {}) }); if (!r?.ok) throw Error("存不進去 " + r?.status); rev = (await r.json()).rev; s(MINE, JSON.stringify({ rev, was })); }
  async function wear(d) { if (d.face) await ctx.store.put("face:me", raw(d.face)); else await ctx.store.del("face:me"); s(LOOK, JSON.stringify(d.look)); s(WEAR, d.wear); s(NAME, d.name); s(AT, String(Date.now())); ctx.worn(); }
  async function pull(first) { const d = await get(); rev = d.rev; if (!rev) return false; const m = memo(); if (m.rev === rev) return true; /* 換上之前先留一份，後悔可以換回來 */ if (!m.rev && g(LOOK) && g(LOOK) !== g(AUTO) && g(LOOK) !== JSON.stringify(d.look)) { const f = await ctx.store.get("face:me"); if (f) await ctx.store.put("face:before", f); else await ctx.store.del("face:before"); s(OLD, JSON.stringify({ look: JSON.parse(g(LOOK)), wear: g(WEAR), name: g(NAME) })); } await wear(d); keep(); if (first && !m.rev) ctx.hush("換成你在萬境的樣子了"); return true; }
  const run = async (f) => { if (busy) return; busy = true; try { await f(); } catch (e) { console.warn("樣子同步：" + e.message); } busy = false; };
  async function first() { const m = memo(); if (!(await pull(true))) { /* 萬境還沒有主人的樣子：用這台電腦的；手機、頭盔要等主人真的改了才存 */ if (ctx.link().hi.local && g(LOOK) && g(LOOK) !== g(AUTO)) await put(); else keep(); } else if (m.rev === rev && m.was !== now()) await put(); ready = true; }
  let gap = 0, tries = 0; const turn = () => run(async () => { if (ctx.editing()) return; if (tries && ++gap < tries) return; gap = 0; try { /* 還沒讀到萬境那一份之前，絕對不能寫，不然會蓋掉主人的樣子 */ if (!ready) await first(); if (ctx.behind) { await pull(); ctx.behind = false; } if (now() !== memo().was) await put(); tries = 0; } catch (e) { tries = Math.min(20, tries * 2 + 1); throw e; } });
  return { get on() { return on; }, get before() { return !!g(OLD); },
    start() { if (on) return; on = true; turn(); setInterval(turn, 2500); },
    told(d) { if (on && d.rev !== rev) { ctx.behind = true; turn(); } },
    back: () => run(async () => { const o = JSON.parse(g(OLD) || "null"); if (!o) return; const f = await ctx.store.get("face:before"); if (f) await ctx.store.put("face:me", f); else await ctx.store.del("face:me"); s(LOOK, JSON.stringify(o.look)); s(WEAR, o.wear); s(NAME, o.name); s(AT, String(Date.now())); s(OLD, ""); ctx.worn(); await put(); ctx.hush("換回這台原本的樣子，其他裝置也會跟著換"); }) }; }
