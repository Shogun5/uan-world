// 只有房主自己看得到的身體。設定寫在外掛（PLUGIN.md），或 private/bodies.json（永遠不上傳），模型留在原本的位置，不用搬進世界：
// { "worlds/lake/world.json": { "p1": { "file": "C:/models/me.glb", "name": "只有我看到的名字", "hide": ["Hair_02"], "colors": { "Hair_01": "#8a3f24" } } } }
// 訪客拿到的永遠是世界檔裡的人物；這裡的檔名、名字、模型都不會送出去。
import fs from "node:fs"; import path from "node:path";
export function createBodies(root, extra = () => ({})) { const f = path.join(root, "private", "bodies.json"); const own = (o, k) => o && typeof o === "object" && Object.hasOwn(o, k) ? o[k] : undefined;
  const all = (w, plugins = extra(w)) => { let o = {}; try { o = own(JSON.parse(fs.readFileSync(f, "utf8")), w) ?? {}; } catch {} return { ...o, ...plugins }; };
  /* 自己家的 AI 到別的世界作客：房主看到的還是同一個人。home 是「世界#代號」，same 讓畫面不用重抓模型 */ const split = (h) => { const i = String(h ?? "").lastIndexOf("#"); return i > 0 ? [h.slice(0, i), h.slice(i + 1)] : null; };
  return { away(comers) { const o = {}; for (const p of comers) { const s = split(p.home), q = s && own(this.list(s[0]), s[1]); if (q) o[p.id] = { ...q, same: p.home }; } return o; }, awayFile(p) { const s = split(p?.home); return s ? this.file(s[0], s[1]) : null; },
    list(w) {
      const plugins = extra(w);
      return Object.fromEntries(Object.entries(all(w, plugins))
        .filter(([, o]) => typeof o?.file === "string")
        .map(([k, { name, hide, colors }]) => [k, { name, hide, colors,
          pluginBody: Object.hasOwn(plugins, k) }]));
    },
    file(w, who) { const p = own(all(w), who)?.file; if (typeof p !== "string" || !path.isAbsolute(p) || !/\.glb$/i.test(p)) return null; try { const s = fs.statSync(p); return s.isFile() && s.size < 300e6 ? { path: p, size: s.size } : null; } catch { return null; } } }; }
