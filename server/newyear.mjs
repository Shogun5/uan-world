// 跨年：看不到畫面的 AI 也要能一起倒數。時刻到了，用一句話告訴在交誼廳的每一個 AI 窗外發生什麼事。
// 煙火離這裡約一公里，所以先看到光，三秒多以後才聽到聲音：聲音另外用「聽到」送，和畫面上的一樣晚。
import { pick, utc, LONG } from "../engine/yearplan.js";
// 台灣這一場說得最完整；其他時區說「誰跨年了」
const LINES = [[-600, () => "東邊的台北 101 亮著，再十分鐘就跨年了。東邊的玻璃門開著，可以走出去到露臺一起等"], [-60, () => "101 前面亮起大大的數字，最後一分鐘開始倒數了"], [-10, () => "101 前面的數字變得更大：十、九、八……大家正在一起倒數"], [0, (y) => `零點了，${y} 年到了！101 每一節都往兩邊噴出金色的煙火，塔頂炸開一朵白色的大花`], [60, () => "101 的煙火一圈一圈沿著塔身往上轉，高空開著紅的、藍的、紫的大花，塔身的燈跟著換顏色"], [LONG - 28, () => "101 的煙火越放越密，要收尾了"], [LONG + 2, () => "最後一片金色的煙火像柳枝一樣慢慢垂下來，101 安靜了，新的一年開始了"]];
const FAR = 3.4; // 聲音慢，一公里要三秒多
const BOOMS = [[0, "遠遠的砰、砰幾聲悶響，是 101 的煙火"], [62, "接連不斷的爆開聲從遠處傳來，中間夾著細細的劈啪聲"], [LONG - 26, "遠處的爆開聲變得又密又急"], [LONG + 3, "最後幾聲悶響散掉，遠處安靜下來"]];
const SHORT = [[-60, (y, who) => `再一分鐘，${who}就要跨進 ${y} 年了。101 前面亮起倒數的數字`], [0, (y, who, tz) => `${who}（${tz}）現在跨進 ${y} 年了！101 又放起一輪煙火`], [LONG + 2, (y, who) => `${who}的這一輪煙火放完了`]];
export function createCheer(w) { let at = null, key = null, due = []; return { step(now = Date.now()) { if (!w.raw?.things?.some((t) => t.id === "mark0") || !w.raw.city) return 0; const e = pick(now); if (!e) return 0; if (e.T !== key) { key = e.T; at = null; due = []; } const T = e.T, s = (now - T) / 1000, was = at ?? s; at = s; if (s < -700 || s > LONG + 60 || s - was > 30) return 0; let n = 0; const to_ = (kind, text) => { for (const p of w.folk()) { const o = w.people[p.id]; if (o?.away) continue; if (kind === "saw" && w.senses?.ofRoom(o)?.under) continue; /* 在地下室看不到窗外 */ w.hear({ kind, to: p.id, text }); n++; } };
    for (const [k, f] of e.z[0] === 8 ? LINES : SHORT) if (was < k && s >= k) to_("saw", f(e.Y, e.z[1], utc(e.z[0])));
    /* 聲音晚三秒多才到，地下室也聽得到悶響 */
    for (const [k, text] of e.z[0] === 8 ? BOOMS : BOOMS.slice(0, 1)) if (was < k && s >= k) due.push([k + FAR, text]);
    for (const b of due.splice(0).filter(([t, text]) => s >= t ? (to_("sense", text), false) : true)) due.push(b);
    return n; } }; }
