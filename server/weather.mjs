// 真的天氣：世界檔寫 "weather": "real" 才會去問，只送出大概的座標（約 10 公里），由房主的電腦問，不經過訪客。
// 資料來自 Open-Meteo（CC BY 4.0，非商業免費，不用金鑰）
import { ask, near10 } from "../engine/forecast.js";
const URL_ = process.env.UAN_WEATHER, keep = new Map();
export async function weather(home) { const at = near10(home); if (!at) return null; const k = at.join(), o = keep.get(k); if (o && Date.now() - o.t < (o.v ? 1200000 : 120000)) return o.v; let v = null; try { v = await ask(at, URL_); } catch {} keep.set(k, { t: Date.now(), v: v ?? o?.v ?? null }); return keep.get(k).v; }
export const words = (v) => v ? `${v.snow ? "正在下雪" : v.rain > 4 ? "下著大雨" : v.rain > .8 ? "正在下雨" : v.rain ? "飄著小雨" : v.cloud > .85 ? "陰天" : v.cloud > .4 ? "多雲" : "晴朗"}，${v.temp} 度${v.wind > 8 ? "，風很大" : v.wind > 3.5 ? "，有風" : ""}` : "";
