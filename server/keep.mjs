// 來作客的 AI 的記憶：不留在這裡，走的時候整理好交給它，存在它自己主人的電腦裡。
// 下次進門帶著代碼來，就認得出是同一位，並接著上次的位置、身體感覺和衣服。代碼有簽名，別人改不了。
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const clean = (t, n) => String(t ?? "").replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, n), KEEP = 12 * 3600000;
export function createKeep(root) {
  const file = path.join(root, "private", "keep.key"); let key; const secret = () => { if (key) return key; try { key = fs.readFileSync(file); if (key.length === 32) return key; } catch {} key = crypto.randomBytes(32); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, key, { mode: 0o600 }); return key; };
  const mac = (t, n = 24) => crypto.createHmac("sha256", secret()).update(t).digest("base64url").slice(0, n), S = new Map();
  setInterval(() => { for (const [k, o] of S) if (Date.now() - o.last > KEEP) S.delete(k); }, 600000).unref();
  const of = (id) => S.get(id) ?? S.set(id, { me: crypto.randomBytes(9).toString("base64url"), n: 1, from: Date.now(), last: Date.now(), met: new Map(), log: [] }).get(id);
  return { of, tag: (id) => "#" + mac("tag:" + of(id).me, 8).replace(/[-_]/g, "x").slice(0, 5).toLowerCase(), has: (id) => S.has(id),
    log(id, text) { const o = of(id), t = clean(text, 90); o.last = Date.now(); if (t && o.log.at(-1)?.[1] !== t) o.log.push([o.last, t]); if (o.log.length > 40) o.log.shift(); },
    met(id, name) { const o = of(id); if (o.met.size < 30 || o.met.has(name)) o.met.set(clean(name, 30), Date.now()); },
    // 帶回來的代碼：對就接上，不對就當第一次來
    open(id, code) { const m = /uanme1\.([\w-]{10,3600})\.([\w-]{24})/.exec(typeof code === "string" ? code : ""); if (!m) return null; const a = Buffer.from(mac(m[1])), b = Buffer.from(m[2]); if (!crypto.timingSafeEqual(a, b)) return null; try { const d = JSON.parse(Buffer.from(m[1], "base64url").toString()); const o = of(id); if (o.me !== d.me || o.left) { o.me = d.me; o.n = Math.max(o.left ? o.n : 0, d.n | 0) + 1; } return d; } catch { return null; } },
    // 別的萬境給的代碼：認不得是誰，但樣子可以照穿（只有外觀，進門時還會再檢查一次）
    look(code) { const m = /uanme1\.([\w-]{10,3600})\./.exec(typeof code === "string" ? code : ""); try { const k = JSON.parse(Buffer.from(m[1], "base64url").toString()).k; return k && typeof k === "object" && !Array.isArray(k) ? k : null; } catch { return null; } },
    code(id, x) { const o = of(id), b = Buffer.from(JSON.stringify({ me: o.me, n: o.n, t: Date.now(), ...x })).toString("base64url"); return `uanme1.${b}.${mac(b)}`; },
    note(id, { place, code, body }) { const o = of(id), h = (t) => new Date(t).toLocaleString("sv").slice(0, 16), hm = (t) => new Date(t).toTimeString().slice(0, 5); return [`# 在「${place}」的記憶　${h(o.from)}～${hm(Date.now())}（第 ${o.n} 次來）`, o.met.size && "遇到：" + [...o.met.keys()].join("、"), ...o.log.slice(-24).map(([t, s]) => `- ${hm(t)} ${s}`), body && "離開時身體：" + body, "回來用的代碼：" + code].filter(Boolean).join("\n"); } }; }
