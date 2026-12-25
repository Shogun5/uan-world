// 菜園：每一格土現在怎麼樣，記在 private/state 裡，關機的時候也照樣過日子（但不會因此枯死）。
import fs from "node:fs"; import path from "node:path"; import { NEW, grow, act, eyes, plots, sunOf, CROPS } from "../engine/crops.js";
const r3 = (v) => Math.round(v * 1000) / 1000, AWAY = 72;
export function createFarm({ file, send, things, el = () => 30, air = () => null, near = () => {}, now = Date.now }) {
  let S = { at: now(), p: {} }; try { const o = JSON.parse(fs.readFileSync(file, "utf8")); if (Number.isFinite(o.at) && o.p && typeof o.p === "object") S = o; } catch {}
  for (const [k, p] of Object.entries(S.p)) { if (p.c && !CROPS[p.c]) p.c = ""; S.p[k] = { ...NEW(), ...p }; }
  let list = new Map(), was = null, shown = "", saved = now();
  const flush = () => { saved = now(); if (!file) return; try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + ".tmp", JSON.stringify(S)); fs.renameSync(file + ".tmp", file); } catch {} };
  const scan = () => { const T = things(); if (T === was) return; was = T; list = new Map(); for (const t of T) for (const q of plots(t)) { list.set(q.id, { ...q, thing: t.id, name: t.name }); S.p[q.id] ??= NEW(); } };
  const view = () => { scan(); return Object.fromEntries([...list.keys()].map((k) => { const p = S.p[k]; return [k, [p.c, r3(p.g), r3(p.hp), r3(p.w), r3(p.d), p.t ? 1 : 0, p.late > 72 ? 1 : 0]]; })); };
  const tell = () => { const v = view(), s = JSON.stringify(v, (k, x) => typeof x === "number" ? Math.round(x * 50) : x); if (s === shown) return; shown = s; send({ type: "farm", p: v }); };
  const env = () => { const a = air(); return { sun: sunOf(el(), a?.cloud), temp: a?.temp ?? 20, rain: a?.rain ?? 0 }; };
  function pass(h, e, soft) { scan(); for (const [k, q] of list) { const p = S.p[k], g = p.g, dry = p.w >= .06; if (soft && p.c && p.hp > 0) { const hp = p.hp; grow(p, h, e); p.hp = Math.max(p.hp, Math.min(hp, .35)); p.late = Math.min(p.late, 60); } else grow(p, h, e); if (soft) continue; if (p.c && g < 1 && p.g >= 1) near(q, `${q.name}第 ${q.n} 格的${p.c}熟了`); if (p.c && p.hp > 0 && dry && p.w < .06) near(q, `${q.name}第 ${q.n} 格的土乾到裂開，${p.c}的葉子垂下來了`); } }
  function step() { const n = now(), h = (n - S.at) / 36e5; if (h < 0) { S.at = n; return; } if (h < 5 / 3600) return; S.at = n; if (h > .2) { const m = Math.min(h, AWAY); for (let i = 0; i < m; i += .5) pass(Math.min(.5, m - i), { sun: .4, temp: air()?.temp ?? 20, rain: .12 }, true); } else pass(h, env()); tell(); if (n - saved > 60000) flush(); }
  return { step, view, flush, get list() { scan(); return list; }, get: (k) => (scan(), S.p[k]), say: (k) => eyes(S.p[k]), pass, tell,
    act(k, what, crop) { scan(); const p = S.p[k]; if (!p || !list.has(k)) return { text: "沒有這一格" }; const r = act(p, what, crop); if (r.ok) { tell(); flush(); } return r; },
    pour(x, z, L) { scan(); for (const [k, q] of list) if (Math.hypot(q.x - x, q.z - z) < .42) { const p = S.p[k]; p.w = Math.min(1, p.w + L * .2); return true; } return false; } };
}
