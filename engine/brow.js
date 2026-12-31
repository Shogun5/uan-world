// 調照片上的眉毛：眉毛是貼上去的照片，所以改的是「這一點要去照片的哪裡拿顏色」。只動眉毛那一圈，外圍慢慢接回原樣。
import { MAP } from "./photomap.js";
export const BROW = ["眉毛厚度", "眉毛角度", "眉毛寬度"];
// 由內到外，上緣和下緣各五點
const SIDE = [[[107, 55], [66, 65], [105, 52], [63, 53], [70, 46]], [[336, 285], [296, 295], [334, 282], [293, 283], [300, 276]]];
const H = .0045, UP = .0140, DOWN = .0115, ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// 中間照倍數放大縮小，到 R 為止接回原來的位置，不會翻過來
const zoom = (s, h, k, R) => { const a = Math.abs(s), T = Math.min(h * k, R * .85); return a >= R ? s : Math.sign(s) * (a <= T ? a * h / T : h + (a - T) * (R - h) / (R - T)); };
// uv：每個點的照片位置（原本的，不會改到）；C：現在的臉型。回傳新的 uv，沒調就回傳原本那份
export function browUV(uv, C, s) { const [t, a, w] = BROW.map((k) => Math.max(-3, Math.min(3, +s[k] || 0))); if (!t && !a && !w) return uv; const out = uv.slice(), kt = Math.pow(1.7, t), kw = Math.pow(1.22, w), tan = Math.tan(a * .17), at = (i) => { const [p, q, r, u, v] = MAP.slice(i * 5, i * 5 + 5); return [0, 1, 2].map((k) => C[p * 3 + k] * u + C[q * 3 + k] * v + C[r * 3 + k] * (1 - u - v)); };
  for (const S of SIDE) { const L = S.map(([p, q]) => { const m = at(p), n = at(q); return [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2, (m[2] + n[2]) / 2]; }), sg = Math.sign(L[4][0]) || 1, X = L.map((p) => p[0] * sg), x0 = X[0], x1 = X[4], cx = (x0 + x1) / 2, half = (x1 - x0) / 2, inR = Math.max(half + .002, cx - .001), outR = half + .016, z0 = Math.min(...L.map((p) => p[2])) - .02, line = (x) => { let i = 1; while (i < 4 && X[i] < x) i++; const f = Math.max(-.3, Math.min(1.3, (x - X[i - 1]) / ((X[i] - X[i - 1]) || 1e-6))); return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * f; };
    // 這一帶臉上移動一點點，照片上差多少
    const I = []; for (let i = 0; i < C.length / 3; i++) { const x = C[i * 3] * sg, y = C[i * 3 + 1]; if (C[i * 3 + 2] < z0 || x < cx - inR || x > cx + outR || uv[i * 3 + 2] <= 0) continue; const d = y - line(x); if (d < UP * 1.6 && d > -DOWN * 1.6) I.push(i); } if (I.length < 12) continue;
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [[0, 0, 0], [0, 0, 0]], cy = L[2][1]; for (const i of I) { const q = [C[i * 3] * sg - cx, C[i * 3 + 1] - cy, 1]; for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) M[r][c] += q[r] * q[c]; B[0][r] += q[r] * uv[i * 3]; B[1][r] += q[r] * uv[i * 3 + 1]; } }
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = det(M); if (!D) continue; const A = B.map((b) => [0, 1].map((c) => det(M.map((r, i) => r.map((v, j) => (j === c ? b[i] : v)))) / D));
    for (const i of I) { const x = C[i * 3] * sg - cx, y = C[i * 3 + 1], c0 = line(cx + x), d = y - c0, R = d > 0 ? UP : DOWN, near = (x < 0 ? ease((inR + x) / (inR - half * .8)) : ease((outR - x) / .014)); if (near <= 0) continue; const dx = (zoom(x, half, kw, x < 0 ? inR : outR) - x) * ease((R * 1.5 - Math.abs(d)) / (R * .8)); const x2 = x + dx, lift = tan * Math.max(-half * 1.2, Math.min(half * 1.2, x2)) * ease((R * 1.35 - Math.abs(d)) / (R * .9)) * near; const e = d - lift, e2 = e + (zoom(e, H, kt, R) - e) * near, dy = line(cx + x2) + e2 - y; for (const k of [0, 1]) out[i * 3 + k] = uv[i * 3 + k] + A[k][0] * dx + A[k][1] * dy; } }
  return out; }
