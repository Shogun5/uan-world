// 主人的通行密鑰（WebAuthn）：用指紋、臉或手機解鎖登入。這裡只存公開鑰匙，拿到這個檔案也登不進來。
// 建立：只有已經認得主人的裝置可以。登入：題目只能用一次、兩分鐘內、只給那一頁用，網址要跟建立時一樣。
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const LIFE = 120000, MOST = 12, sha = (b) => crypto.createHash("sha256").update(b).digest(), raw = (s, max = 6000) => typeof s === "string" && s.length <= max && /^[\w-]+$/.test(s) ? Buffer.from(s, "base64url") : null;
export function createPass(root, now = Date.now) {
  const file = path.join(root, "private", "passkeys.json"); let db = { user: "", keys: [] }; try { const v = JSON.parse(fs.readFileSync(file, "utf8")); if (Array.isArray(v?.keys)) db = v; } catch {}
  const save = () => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + ".tmp", JSON.stringify(db, null, 1)); fs.renameSync(file + ".tmp", file); };
  const quiz = new WeakMap(), ask = (me, kind) => { const c = crypto.randomBytes(32).toString("base64url"); quiz.set(me, { c, kind, till: now() + LIFE }); return c; };
  // 兩種都要過：題目、網址、網域、真的有人在場而且解鎖了
  const check = (me, kind, d, origin) => { const q = quiz.get(me); quiz.delete(me); if (!q || q.kind !== kind || now() > q.till) return null; const cd = raw(d.client), au = raw(d.auth); if (!cd || !au || au.length < 37) return null; let c; try { c = JSON.parse(cd.toString("utf8")); } catch { return null; }
    if (c?.type !== (kind === "new" ? "webauthn.create" : "webauthn.get") || c.challenge !== q.c || c.origin !== origin || c.crossOrigin === true) return null; if (!sha(new URL(origin).hostname).equals(au.subarray(0, 32)) || (au[32] & 5) !== 5) return null; return { cd, au, n: au.readUInt32BE(33) }; };
  return { get some() { return db.keys.length > 0; }, list: () => db.keys.map(({ id, name, at }) => ({ id: id.slice(0, 12), name, at })),
    start(me, origin) { if (!db.user) { db.user = crypto.randomBytes(32).toString("base64url"); save(); } return { challenge: ask(me, "new"), user: db.user, rp: new URL(origin).hostname, not: db.keys.map((k) => k.id) }; },
    add(me, d, origin, name) { const r = check(me, "new", d, origin), id = raw(d.id, 1400), pk = raw(d.key, 2000); if (!r || !id || !pk || db.keys.length >= MOST) return false; /* 帳本裡的編號要跟裝置簽出來的一樣 */ if (!(r.au[32] & 64) || r.au.length < 55 + id.length || r.au.readUInt16BE(53) !== id.length || !r.au.subarray(55, 55 + id.length).equals(id)) return false;
      try { const k = crypto.createPublicKey({ key: pk, format: "der", type: "spki" }); if (!["ec", "rsa", "ed25519"].includes(k.asymmetricKeyType)) return false; } catch { return false; } const s = id.toString("base64url"); if (db.keys.some((k) => k.id === s)) return false; db.keys.push({ id: s, key: pk.toString("base64url"), origin, n: r.n, name, at: new Date(now()).toISOString().slice(0, 10) }); save(); return true; },
    ask: (me) => ({ challenge: ask(me, "in") }),
    enter(me, d, origin) { const r = check(me, "in", d, origin), k = db.keys.find((k) => k.id === d.id), sig = raw(d.sig, 2000); if (!r || !k || !sig || k.origin !== origin) return null; let ok = false; try { const pub = crypto.createPublicKey({ key: Buffer.from(k.key, "base64url"), format: "der", type: "spki" }); ok = crypto.verify(pub.asymmetricKeyType === "ed25519" ? null : "sha256", Buffer.concat([r.au, sha(r.cd)]), pub, sig); } catch {} if (!ok) return null;
      /* 次數倒退代表密鑰可能被複製；會同步的密鑰永遠是 0，不檢查 */ if ((r.n || k.n) && r.n <= k.n) return null; if (r.n !== k.n) { k.n = r.n; save(); } return k.name; },
    off(id) { const n = db.keys.length; db.keys = db.keys.filter((k) => k.id.slice(0, 12) !== id); if (db.keys.length !== n) save(); return db.keys.length !== n; } }; }
