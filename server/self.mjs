// 主人自己的樣子、衣服、名字和臉：存在這台電腦的 private/，主人的每一台裝置都拿同一份。
// 只有主人的頁面（這台電腦，或配對過的裝置）拿得到；不進 Git，也不給訪客和 AI。
import fs from "node:fs"; import path from "node:path"; import { cleanFace } from "./persons.mjs";
export const SELF_MAX = 2.6e6;
export function createSelf(root) {
  const dir = path.join(root, "private"), file = path.join(dir, "self.json"), pic = path.join(dir, "self-face.bin"); let v = null; try { v = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  const swap = (f, b) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f + ".tmp", b); fs.renameSync(f + ".tmp", f); };
  return { get rev() { return v?.rev ?? 0; },
    get() { if (!v) return { rev: 0 }; let face = null; try { face = fs.readFileSync(pic).toString("base64"); } catch {} return { ...v, face }; },
    put(d) { const look = d?.look; if (!look || typeof look !== "object" || Array.isArray(look) || JSON.stringify(look).length > 60000) return null; let face = null; if (typeof d.face === "string") { face = cleanFace(Buffer.from(d.face, "base64")); if (!face) return null; }
      if (face) swap(pic, face); else fs.rmSync(pic, { force: true });
      v = { rev: (v?.rev ?? 0) + 1, look, name: typeof d.name === "string" ? d.name.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 20) : "", wear: /^wear_[\w-]{32}$/.test(d.wear ?? "") ? d.wear : "" }; swap(file, JSON.stringify(v)); return v.rev; } }; }
