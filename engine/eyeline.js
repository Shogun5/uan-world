// 上眼皮的形狀和眼線。眼皮：內側、外側可以各自抬高，閉眼時收回來，才閉得緊。眼線：把上眼皮的邊緣上色，跟著眼皮一起動。
import { RIM, EYE } from "./lidrim.js";
export const LIDIN = "眼皮內側", LIDOUT = "眼皮外側", LINER = "眼線"; const UP = .0015; // 眼皮拉到 1 是 0.15 公分
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, line = (l) => (t) => { let k = 1; while (k < l.length - 1 && l[k][0] < t) k++; const [p, q] = [l[k - 1], l[k]], f = Math.max(0, Math.min(1, (t - p[0]) / ((q[0] - p[0]) || 1e-9))); return p.map((v, i) => v + (q[i] - v) * f); };
// 以內眼角到外眼角為底：t 是走到哪（0 內、1 外），h 是離底線多高，都除以眼寬
const frame = (A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], w = dx * dx + dy * dy, sg = dx > 0 ? 1 : -1; return (p) => [((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / w, ((p[1] - A[1]) * dx - (p[0] - A[0]) * dy) / w * sg]; };
const at3 = (P, i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
export function lidBumps(P) { const a = new Float32Array(P.length), b = new Float32Array(P.length); for (const [up, dn] of RIM) { const U = up.map((i) => at3(P, i)), A = U[0], B = U.at(-1), H = frame(A, B), w = Math.hypot(B[0] - A[0], B[1] - A[1]), hi = line(U.map((p) => H(p)).sort((p, q) => p[0] - q[0])), lo = line(dn.map((i) => H(at3(P, i))).sort((p, q) => p[0] - q[0])), z0 = Math.min(A[2], B[2]) - .006;
  for (let i = 0; i < P.length / 3; i++) { if (P[i * 3 + 2] < z0 || Math.abs(P[i * 3] - A[0]) > w * 1.3 || Math.abs(P[i * 3 + 1] - A[1]) > w) continue; const [t, h] = H(at3(P, i)); if (t <= 0 || t >= 1) continue; const u = hi(t)[1], d = lo(t)[1]; if (h < u - (u - d) * .4) continue; const k = 1 - ease((h - u) / .42); a[i * 3 + 1] = Math.max(a[i * 3 + 1], UP * k * ease(t / .2) * ease((.66 - t) / .4)); b[i * 3 + 1] = Math.max(b[i * 3 + 1], UP * k * ease((1 - t) / .16) * ease((t - .38) / .4)); } } return [a, b]; }
// 上眼皮在四分之一、中間、四分之三的地方多高
const heights = (l) => { const H = frame(l[0], l.at(-1)), f = line(l.map(H).sort((p, q) => p[0] - q[0])); return [.24, .5, .78].map((t) => f(t)[1]); }, both = (f) => { const a = f(0), b = f(1); return a.map((v, i) => (v + b[i]) / 2); };
export const lidPhoto = (L) => both((e) => heights([EYE[e][0], ...EYE[e][2], EYE[e][1]].map((i) => [L[i][0], L[i][1]])));
export function lidMade(P, cam) { const m = P.skinMesh, v = P.joint("head").clone(); return both((e) => heights(RIM[e][0].map((i) => { m.getVertexPosition(i, v); m.localToWorld(v); v.project(cam); return [v.x * 3, v.y * 4]; }))); }
// 內、中、外差多少 → 三支拉桿各要動多少（弧度整片抬，內外側各抬一邊）
const J = [[.026, .057, .001], [.036, .02, .012], [.03, .001, .057]];
export function lidStep(d, keep = 2e-4) { const n = 3, M = [0, 1, 2].map((i) => [...[0, 1, 2].map((j) => J.reduce((t, r) => t + r[i] * r[j], 0) + (i === j ? keep : 0)), J.reduce((t, r, k) => t + r[i] * d[k], 0)]); for (let i = 0; i < n; i++) for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c]; } return M.map((r, i) => r[n] / r[i] * .8); }
// 眼線：上眼皮邊緣那一圈（含眼皮的厚度）上色，內側淡、外側深，閉眼時就是一條睫毛線
export function lineOn(P) { const o = new Float32Array(P.length / 3); for (const [up, dn] of RIM) { const U = up.map((i) => at3(P, i)), A = U[0], B = U.at(-1), H = frame(A, B), w = Math.hypot(B[0] - A[0], B[1] - A[1]), hi = line(U.map((p) => H(p)).sort((p, q) => p[0] - q[0])), lo = line(dn.map((i) => H(at3(P, i))).sort((p, q) => p[0] - q[0])), z0 = Math.min(A[2], B[2]) - .012;
  for (let i = 0; i < o.length; i++) { if (P[i * 3 + 2] < z0 || Math.abs(P[i * 3] - A[0]) > w * 1.4 || Math.abs(P[i * 3 + 1] - A[1]) > w) continue; const [t, h] = H(at3(P, i)); if (t < .02 || t > 1.06) continue; const u = hi(t)[1], d = lo(t)[1]; if (h < d + (u - d) * .5 - .004) continue; o[i] = Math.max(o[i], (h <= u + .002 ? 1 : 1 - ease((h - u) / (.02 + .035 * ease((t - .5) / .5)))) * (.35 * ease((t - .02) / .2) + .65 * ease((t - .3) / .55))); } } return o; }
// 外眼角在哪、眼睛多寬：眼尾從這裡往外畫
export function corner(P) { const u = RIM[0][0], A = at3(P, u[0]), B = at3(P, u.at(-1)); return [Math.abs(B[0]), B[1], Math.hypot(B[0] - A[0], B[1] - A[1]), B[2] - .014]; }
