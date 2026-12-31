// 山根：兩眼中間那段鼻樑的高低。只往前或往後推鼻樑中線附近的點，眼角、鼻頭、額頭不動。
import { MAP } from "./photomap.js";
export const BRIDGE = "山根高度"; const MOST = .004; // 拉到 1 是 0.4 公分
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export function createBridge(P) { const at = (i) => { const [p, q, r, u, v] = MAP.slice(i * 5, i * 5 + 5); return [0, 1, 2].map((k) => P[p * 3 + k] * u + P[q * 3 + k] * v + P[r * 3 + k] * (1 - u - v)); }, top = at(9)[1], hi = at(168)[1], lo = at(6)[1], tip = at(4)[1], z0 = at(168)[2] - .02, wide = Math.min(Math.abs(at(133)[0]), Math.abs(at(362)[0])) * .92, I = [], K = [];
  for (let i = 0; i < P.length / 3; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1]; if (x >= wide || y >= top || y <= tip || P[i * 3 + 2] < z0) continue; const k = (y > hi ? ease((top - y) / (top - hi)) : y < lo ? ease((y - tip) / (lo - tip)) : 1) * ease((wide - x) / (wide * .85)); if (k > .001) { I.push(i); K.push(k); } }
  return (C, s) => { const d = Math.max(-3, Math.min(3, s)) * MOST; for (let n = 0; n < I.length; n++) C[I[n] * 3 + 2] += d * K[n]; }; }
// 眼睛高低：眼珠、眼皮整組上下移，眉毛和鼻子不動。拉到 1 是 0.25 公分
export const EYEUP = "眼睛高低"; const LIFT = .0025;
export function createEyeUp(P, eyes) { const I = [], K = []; for (let i = 0; i < P.length / 3; i++) { let k = 0; for (const [x, y, z] of eyes) if (P[i * 3 + 2] > z - .02) k = Math.max(k, ease((.031 - Math.hypot(P[i * 3] - x, (P[i * 3 + 1] - y) * 1.35)) / .014)); if (k > .001) { I.push(i); K.push(k); } } return (C, s) => { const d = Math.max(-3, Math.min(3, s)) * LIFT; for (let n = 0; n < I.length; n++) C[I[n] * 3 + 1] += d * K[n]; return d; }; }
