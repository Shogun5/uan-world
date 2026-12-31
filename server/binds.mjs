// 認主人：頁面拿一組只能用一次的綁定碼，藏在貼給 AI 的那段話裡；AI 登記時交回來，就知道它是誰帶的。
// 綁定以後，那個人和他的 AI 才有一條別人聽不到的線。只放在記憶體，不寫檔。
import crypto from "node:crypto"; const LIVE = 30 * 60000;
/* 這個 AI 是不是這個人帶來的 */ export const isMine = (v, o) => !!o && (o === v.key || !!v.sec && o === "p:" + v.sec);
/* 能不能幫它換樣子：帶它來的人；房主再加上拿房主發的金鑰（g_）來的 */ export const canStyle = (v, whose, id) => isMine(v, whose) || !!v.owner && /^g_/.test(id);
export function createBinds(now = Date.now) { const codes = new Map(), own = new Map();
  return { code(world, whose) { const n = now(); for (const [c, o] of codes) if (o.till < n || o.whose === whose && o.world === world) codes.delete(c); if (codes.size >= 500) throw new Error("現在太多人在綁定了，晚一點再試"); const c = crypto.randomBytes(12).toString("base64url"); codes.set(c, { world, whose, till: n + LIVE }); return c; },
    claim(code, world, ai) { const o = typeof code === "string" ? codes.get(code) : null; if (!o || o.till < now() || o.world !== world) return false; codes.delete(code); this.set(ai, o.whose); return true; },
    set(ai, whose) { if (own.size >= 1000) own.delete(own.keys().next().value); own.set(ai, whose); }, whose: (ai) => own.get(ai), drop(ai) { own.delete(ai); } }; }
