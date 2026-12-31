// 短髮的剪法：用「短髮」那一批髮根重新長一次，不用多下載髮型檔。
// 每一根從髮根出發，照各款要梳的方向一節一節長，碰到頭皮就貼著走。單位是公尺，臉朝 +z。
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
// 每款回傳：len 長度、go 要往哪梳（x 左右、y 上下、z 前後）、up 往外站多少、mess 亂度、curl 捲度
export const CUTS = {
  平頭: (h) => ({ len: mix(.007, .016, h.top), go: [0, -.3, .35], up: .9, mess: .25 }),
  /* 一般男生的短髮：上面兩三公分，往前往旁邊服貼，兩側和後面剪短 */ 男生短髮: (h) => ({ len: mix(.009, .027, h.top), go: h.top > .45 ? [-.65, -.1, .75] : [0, -.95, -.1], up: mix(.12, .30, h.top), mess: .2 }),
  漸層短髮: (h) => ({ len: mix(.008, .05, h.top), go: h.top > .5 ? [h.r2 * .5, 0, 1] : [0, -.9, -.2], up: mix(.5, .75, h.top), mess: .5 }),
  側分: (h) => { const L = h.x > .032 ? 1 : -1; return { len: mix(.016, h.x > .032 ? .045 : .088, h.top), go: h.top > .35 ? [L, -.05, .28] : [0, -.9, -.35], up: h.top * .5 * (1 - h.t * 1.6) - .22, mess: .12 }; },
  油頭: (h) => ({ len: mix(.022, .095, h.top), go: [0, h.top > .4 ? 0 : -.35, -1], up: h.top * ss(0, .08, h.z) * .8 * (1 - h.t * 3) - .28, mess: .08 }),
  刺蝟頭: (h) => ({ len: mix(.012, .048, h.top), go: [h.r2 * .5, .2, .7], up: mix(.3, 1., h.top), mess: .42 }),
  中分: (h) => { const L = h.x >= 0 ? 1 : -1; return { len: mix(.055, .125, h.top), go: h.top > .3 ? [L, -.25 - h.t, h.z > 0 ? .55 - h.t * .7 : -.3] : [0, -1, -.15], up: h.top * .55 * (1 - h.t * 2.4) - .35, mess: .1 }; },
  短捲髮: (h) => ({ len: mix(.018, .046, h.top), go: [h.r2 * .4, -.35, .3], up: .45, mess: .3, curl: .005 }),
  狼尾: (h) => ({ len: h.nape ? .12 : mix(.045, .075, h.top), go: h.nape ? [h.x * 3, -1, -.12] : h.top > .4 ? [h.x * 9 + h.r2 * .3, -.35, h.z > 0 ? .8 : -.6] : [0, -.7, -.7], up: h.top * .4 * (1 - h.t * 2) - .2, mess: .26 }),
  逗號瀏海: (h) => { const L = h.x > .024 ? 1 : -1, fr = h.z > .02 && h.top > .35; return { len: mix(.015, fr ? .092 : .064, h.top), go: fr ? [L * (1 - h.t * 1.45), -.22 - h.t * .55, .65 - h.t * .35] : h.top > .35 ? [L * .85, -.25, .2] : [0, -.95, -.25], up: h.top * .46 * (1 - h.t * 2.1) - .24, mess: .14 }; },
  蓬鬆微捲: (h) => ({ len: mix(.020, .062, h.top), go: h.top > .35 ? [h.x * 5 + h.r2 * .4, -.18 - h.t * .35, .45] : [0, -.9, -.2], up: mix(.22, .62, h.top) * (1 - h.t * 1.4), mess: .34, curl: .0065 }) };
export const CUT_NAMES = Object.keys(CUTS);
export function cut(name, R, n, s, V) { const F = CUTS[name], D = new Float32Array(n * (s - 1) * 3), N = new Float32Array(n * s * 3); let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z0 = 9, z1 = -9; for (let a = 0; a < n; a++) { x0 = Math.min(x0, R[a * 3]); x1 = Math.max(x1, R[a * 3]); y0 = Math.min(y0, R[a * 3 + 1]); y1 = Math.max(y1, R[a * 3 + 1]); z0 = Math.min(z0, R[a * 3 + 2]); z1 = Math.max(z1, R[a * 3 + 2]); }
  const cx = (x0 + x1) / 2, cy = y1 - .105, cz = (z0 + z1) / 2, AZ = 40, EL = 24, map = new Float32Array(AZ * EL), at = (x, y, z) => { const r = Math.hypot(x, y, z) || 1; return [(Math.atan2(x, z) / Math.PI / 2 + 1) % 1 * AZ, Math.acos(Math.max(-1, Math.min(1, y / r))) / Math.PI * (EL - 1), r]; };
  /* 頭的形狀：每個方向離中心多遠 */
  for (let i = 0; i < V.length; i += 3) { if (V[i + 1] < cy - .09 || Math.abs(V[i]) > .1) continue; const [a, e, r] = at(V[i] - cx, V[i + 1] - cy, V[i + 2] - cz), k = Math.round(e) * AZ + Math.round(a) % AZ; if (r < .2) map[k] = Math.max(map[k], r); }
  for (let q = 0; q < 6; q++) for (let e = 0; e < EL; e++) for (let a = 0; a < AZ; a++) if (!map[e * AZ + a]) { let m = 0, c = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = map[Math.max(0, Math.min(EL - 1, e + j)) * AZ + (a + i + AZ) % AZ]; if (v) { m += v; c++; } } if (c) map[e * AZ + a] = m / c; }
  const rad = (a, e) => { const a0 = Math.floor(a), e0 = Math.floor(e), u = a - a0, v = e - e0, g = (i, j) => map[Math.min(EL - 1, j) * AZ + i % AZ] || .1; return mix(mix(g(a0, e0), g(a0 + 1, e0), u), mix(g(a0, e0 + 1), g(a0 + 1, e0 + 1), u), v); };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let a = 0; a < n; a++) { let x = R[a * 3], y = R[a * 3 + 1], z = R[a * 3 + 2]; const h = { x: x - cx, z: z - cz, t: 0, r2: rnd() * 2 - 1, top: ss(cy + .028, cy + .064, y), nape: y < cy + .012 && z < cz - .02 }, jx = rnd() * 2 - 1, jy = rnd() * 2 - 1, jz = rnd() * 2 - 1, lay = .0015 + rnd() * .006, ph = rnd() * 6.283, vary = .8 + rnd() * .35; let dx = 0, dy = 0, dz = 0, ox = 0, oy = 0, oz = 0;
    for (let i = 0; i < s; i++) { let nx = x - cx, ny = y - cy, nz = z - cz, l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; N.set([nx, ny, nz], (a * s + i) * 3); if (i === s - 1) break; h.t = i / (s - 1); const f = F(h); let gx = f.go[0] + jx * f.mess, gy = f.go[1] + jy * f.mess, gz = f.go[2] + jz * f.mess; const dn = gx * nx + gy * ny + gz * nz; gx += nx * (f.up - dn); gy += ny * (f.up - dn); gz += nz * (f.up - dn); l = Math.hypot(gx, gy, gz) || 1; const k = i ? .55 : 1; dx = mix(dx, gx / l, k); dy = mix(dy, gy / l, k); dz = mix(dz, gz / l, k); l = Math.hypot(dx, dy, dz) || 1; const seg = f.len * vary / (s - 1); let px = x + dx / l * seg, py = y + dy / l * seg, pz = z + dz / l * seg;
      const [ga, ge, r] = at(px - cx, py - cy, pz - cz), want = rad(ga, ge) + lay * ss(0, .4, h.t + .1); if (r < want && py > cy - .08) { const q = Math.min(want, r + .004) / r; px = cx + (px - cx) * q; py = cy + (py - cy) * q; pz = cz + (pz - cz) * q; }
      let qx = 0, qy = 0, qz = 0; if (f.curl) { const w = ph + (i + 1) * 1.5, c = f.curl * ss(0, .3, h.t + .1), e1 = Math.cos(w) * c, e2 = Math.sin(w) * c; l = Math.hypot(nx, nz) || 1; qx = nz / l * e1 + nx * (e2 + c); qy = e2 * .8 + ny * c; qz = -nx / l * e1 + nz * (e2 + c); }
      D.set([px + qx - x - ox, py + qy - y - oy, pz + qz - z - oz], (a * (s - 1) + i) * 3); ox = qx; oy = qy; oz = qz; x = px; y = py; z = pz; } }
  return { D, N }; }
