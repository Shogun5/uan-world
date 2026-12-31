// 聽覺：聲音離得越遠越小，隔著牆更小，蓋不過背景就聽不清楚。叫到自己的名字，小聲也會注意到。
const R = Math.PI / 180, turn_ = (d) => ((d % 360) + 540) % 360 - 180;
export const HEAR = { say: 62, shout: 70, wall: 10, name: 10, hall: 41, home: 30, faint: 8 };
export const dirOf = (d) => { d = turn_(d); const s = Math.abs(d); return s < 20 ? "正前面" : s < 65 ? (d > 0 ? "左前方" : "右前方") : s < 115 ? (d > 0 ? "左邊" : "右邊") : s < 160 ? (d > 0 ? "左後方" : "右後方") : "後面"; };
// 從自己身體看出去的方向和距離
export function rel(s, q) { const dx = q[0] - s.at[0], dz = q[2] - s.at.at(-1), d = Math.hypot(dx, dz); return d < .7 ? "就在身邊" : `${dirOf(Math.atan2(dx, dz) / R - (s.turn ?? 0))} ${d < 5 ? Math.round(d * 2) / 2 : Math.round(d)} 公尺`; }
export const level = (text, d, wall) => (/[！!]/.test(text ?? "") ? HEAR.shout : HEAR.say) - 20 * Math.log10(Math.max(1, d)) - (wall ? HEAR.wall : 0);
// 2 聽得清楚；1 知道有人在說話，聽不清楚；0 聽不到
export function hears(text, d, { wall, name, hall } = {}) { const v = level(text, d, wall) + (name && String(text ?? "").includes(name) ? HEAR.name : 0), t = hall ? HEAR.hall : HEAR.home; return v >= t ? 2 : v >= t - HEAR.faint ? 1 : 0; }
