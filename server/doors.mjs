// MCP 連線的門：不帶通行證的 AI 先拿一個空白的連線編號，用 join 登記後，那條連線就是它的身分。
// 編號跟通行證一樣要保密。先看有沒有過期，再更新活動時間；不管多活躍，時間到都要重新登記
import { randomBytes } from "node:crypto";
export const DOOR = { blank: 200, each: 10, tries: 40, span: 6e5, wait: 6e5, idle: 18e5, life: 3 * 36e5, known: 300 };
export function createDoors(now = Date.now) {
  const L = new Map(), tries = new Map();
  const dead = (v, n) => n - v.born >= (v.key ? DOOR.life : DOOR.wait) || n - v.t >= (v.key ? DOOR.idle : DOOR.wait);
  const sweep = () => { const n = now(); for (const [k, v] of L) if (dead(v, n)) L.delete(k); for (const [k, a] of tries) if (n - a.at(-1) >= DOOR.span) tries.delete(k); };
  return {
    /** 開一條空白連線。同一個地方太頻繁就先擋；空白的滿了，讓最舊的空白連線讓位，登記過的不受影響 */
    open(from) {
      sweep(); const n = now(), mine = (tries.get(from) ?? []).filter((t) => n - t < DOOR.span);
      if (mine.length >= DOOR.tries) return null;
      if (tries.size >= 5000 && !tries.has(from)) tries.delete(tries.keys().next().value);
      tries.delete(from); tries.set(from, [...mine, n]);
      const blank = [...L].filter(([, v]) => !v.key), own = blank.filter(([, v]) => v.from === from);
      if (own.length >= DOOR.each) L.delete(own[0][0]); else if (blank.length >= DOOR.blank) L.delete(blank[0][0]);
      const id = randomBytes(32).toString("base64url"); L.set(id, { born: n, t: n, key: "", from }); return id;
    },
    get(id) { const v = L.get(id), n = now(); if (!v) return null; if (dead(v, n)) { L.delete(id); return null; } v.t = n; return v; },
    full() { sweep(); return [...L.values()].filter((v) => v.key).length >= DOOR.known; },
    /** 登記好了：換成有身分的連線，時間從這裡重新算 */
    know(id, key) { const v = L.get(id); if (v) { v.key = key; v.born = v.t = now(); } },
    close(id) { const v = L.get(id); L.delete(id); return v ?? null; },
    get size() { return L.size; },
  };
}
