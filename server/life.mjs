// 住在這裡的 AI 的身體感覺和探索日記。只留在這台電腦的 private 資料夾，訪客和來作客的 AI 都看不到。
// 這裡不決定它要做什麼，也不寫它的心情：只有渴、餓、嘴裡的感覺，和真的發生過的事。
import { resting, recover } from "./rest.mjs";
import fs from "node:fs"; import path from "node:path";
const clamp = (v) => Math.max(0, Math.min(100, v)), word = (v, w) => v < 45 ? "" : v < 65 ? `有點${w}` : v < 85 ? `很${w}` : `非常${w}`;
export function createLife(root) {
  /* root 是 null：只放在記憶體，給來作客的 AI 用 */ const dir = path.join(root ?? ".", "private"), file = path.join(dir, "life.json"), book = path.join(dir, "diary.jsonl"); let L; const all = () => { if (!L && !root) L = {}; if (!L) try { L = JSON.parse(fs.readFileSync(file, "utf8")); } catch { L = {}; } return L; }; let dirty = false, open = new Map();
  const of = (k) => (Object.hasOwn(all(), k) ? L[k] : (L[k] = { thirst: 35, hunger: 35, meals: [], found: {} }));
  const save = () => { if (!dirty || !root) return; dirty = false; const data = JSON.stringify(L), tmp = file + ".tmp"; try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(tmp, data, { mode: 0o600 }); try { fs.renameSync(tmp, file); } catch { fs.writeFileSync(file, data, { mode: 0o600 }); try { fs.rmSync(tmp, { force: true }); } catch {} } } catch { dirty = true; } };
  const lines = () => { if (!root) return []; try { return fs.readFileSync(book, "utf8").split("\n").filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }); } catch { return []; } };
  const write = (o) => { if (!root) return; fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync(book, JSON.stringify(o) + "\n", { mode: 0o600 }); };
  const close = (k) => { const e = open.get(k); if (!e) return; open.delete(k); clearTimeout(e.timer); const { timer, ...o } = e; write({ ...o, saw: [...new Set(o.saw)].join("；") || "沒有什麼特別的變化" }); };
  return {
    // 醒著的時候慢慢變渴、變餓、變累；坐下、靜坐或躺下最多一分鐘恢復。最多就是很不舒服，不會倒下
    tick(k, dt, warm = 0, how = "") { const s = of(k); s.tired ??= 25; const was = [[s.thirst, "渴"], [s.hunger, "餓"], [s.tired, "累"]].map(([v, n]) => word(v, n)), lie = how === "躺下", rest = resting(how), slow = lie ? .5 : 1, t0 = s.tired, H = dt / 3600; s.thirst = Math.min(95, s.thirst + H * 7 * slow * (1 + Math.max(0, warm - 26) * .06)); s.hunger = Math.min(95, s.hunger + H * 5 * slow); s.tired = rest ? recover(t0, dt) : Math.min(95, t0 + H * 4.5); dirty = true;
      const now = [[s.thirst, "渴"], [s.hunger, "餓"], [s.tired, "累"]].map(([v, n]) => word(v, n)), out = now.filter((q, i) => q && q !== was[i] && !(i === 2 && rest)); if (lie && !s.lay && s.tired >= 45 && !(Date.now() - s.layT < 1200000)) { /* 剛說過就不再說，翻個身不會每次都吵醒 */ s.layT = Date.now(); out.push("躺下來，身體鬆開了，眼皮重重的"); } if (rest && t0 >= 45) s.restingTired = true; if (rest && s.restingTired && s.tired === 0) out.push("休息好了，身體輕輕的，很有精神"); if (!rest || !s.tired) delete s.restingTired; s.lay = lie; return out; },
    body(k) { const s = of(k); return [word(s.thirst, "渴"), word(s.hunger, "餓"), word(s.tired ?? 25, "累")].filter(Boolean).join("，"); }, state: of, drop(k) { delete all()[k]; },
    drink(k, litres) { const s = of(k), was = s.thirst; if (!Number.isFinite(litres) || litres <= 0) return "沒有喝到水"; s.thirst = 0; dirty = true; return was > 40 ? "喉嚨舒服多了" : "本來就不太渴"; },
    eat(k, r) { const s = of(k), same = s.meals.slice(-5).filter((m) => m === r.ate).length;  const was = s.hunger; s.hunger = r.end === true ? 0 : clamp(s.hunger - r.fill); s.thirst = clamp(s.thirst - r.water); s.meals = [...s.meals, r.ate].slice(-12); dirty = true; const h = word(s.hunger, "餓"); return [h ? "肚子還是" + h : was < 45 ? "本來就不太餓" : "肚子舒服多了", same >= 4 ? "最近一直吃這個，有點膩了" : ""].filter(Boolean).join("，"); },
    // 探索日記：做了什麼、先猜會怎樣、真的看到什麼。第一次發生的事會記住
    did(k, who, did, guess) { close(k); const e = { at: new Date().toISOString(), k, who, did, ...(guess ? { guess: String(guess).slice(0, 200) } : {}), saw: [] }; e.timer = setTimeout(() => close(k), 45000); e.timer.unref?.(); open.set(k, e); return e; },
    saw(k, kind, text) { const s = of(k), first = kind && !Object.hasOwn(s.found, kind); if (first) { s.found[kind] = Date.now(); dirty = true; } const e = open.get(k), line = text + (first ? "（第一次）" : ""); if (e) { if (e.saw.length < 12) e.saw.push(line); } else if (first) write({ at: new Date().toISOString(), k, saw: line }); return first; },
    note(k, who, text) { close(k); write({ at: new Date().toISOString(), k, who, note: String(text).slice(0, 2000) }); },
    read(k, n = 12, find = "") { close(k); const w = String(find ?? "").toLowerCase(), l = lines().filter((o) => o.k === k && (!w || JSON.stringify(o).toLowerCase().includes(w))); return { total: l.length, list: l.slice(-Math.max(1, Math.min(60, n))) }; },
    save, end() { for (const k of [...open.keys()]) close(k); save(); } };
}
export const page = (o) => { const t = new Date(o.at), h = t.toLocaleDateString("sv").slice(5) + " " + t.toTimeString().slice(0, 5); return `${h}　` + (o.note ? "寫下：" + o.note : [o.did, o.guess && "猜：" + o.guess, o.saw && "結果：" + o.saw].filter(Boolean).join("　")); };
