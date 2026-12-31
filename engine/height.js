// 地形的高度公式。畫面和伺服器共用這一份：伺服器知道哪裡是水，才不會叫人直直涉水過去。
// 這裡不可以 import three，伺服器沒有它。
export function createHeight(WORLD) {
  const globalThis = { WORLD };   // 原本直接讀全域，改成一個世界一份
  let seed = 20261224; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const h1 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h1(i, j), b = h1(i + 1, j), c = h1(i, j + 1), d = h1(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
  const fbm = (x, y, o = 5) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n2(x, y); [x, y] = [1.6 * x + 1.2 * y + 3.1, -1.2 * x + 1.6 * y]; a *= .5; } return s; };
  const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const HUT = { x: 13, z: -53 }, DOCK = { x: 2, z0: -47.5, z1: -35.5, w: 1.9, y: .52 };
  // 世界檔說的地形；base 是 lake 就用原本的湖
  const W0 = globalThis.WORLD.land, LAKE = globalThis.WORLD.lake; if (!LAKE) { Object.assign(HUT, { x: 9e3, z: 9e3 }); Object.assign(DOCK, { x: 9e3, z0: 9e3, z1: 9010 }); }
  const pond = (x, z) => { let b = 1e3; for (const w of W0.waters) { const d = Math.hypot((x - w.at[0]) / w.r[0], (z - w.at[1]) / w.r[1]), m = Math.min(...w.r), a = Math.atan2(z - w.at[1], x - w.at[0]); b = Math.min(b, (d - 1) * m - Math.min(m * .07, 2.4) * (Math.sin(3 * a + w.at[0]) + .6 * Math.sin(5 * a + 2.3 + w.at[1]))); } return b; };
  const rim = LAKE ? (x, z) => { const a = Math.atan2(z, x); return Math.hypot(x / 1.24, z) - (45 + 4.5 * Math.sin(3 * a + 1) + 2.6 * Math.sin(5 * a + 2.3) + 1.4 * Math.sin(9 * a) + 1.2 * Math.sin(14 * a + 1)) + /* 露臺正前方的湖岸往外一點，石板路才走得乾 */ 1.1 * Math.exp(-Math.pow((x + 9) / 3.6, 2) - Math.pow((z + 49) / 2.2, 2)); } : pond;
  const PADS = LAKE ? [[-59.5, -4, 10.5, 11.5], [63, -26, 13, 10.5]] : W0.flats.map((f) => [f.at[0], f.at[1], f.size[0] / 2, f.size[1] / 2, f.y ?? W0.height ?? .6]), PATHS = LAKE ? [[[-49.8, 5], [-55, -17], [-49, -28], [-39, -39], [-26, -49.5], [-17, -53], [-14.7, -49.8], [-13.6, -48.95], [-1, -49.05], [2, -48.8], [7, -51.5], [15, -47.8], [24, -47], [35, -41.5], [44, -36], [50, -30], [51.3, -26]].slice(1, -1)] : W0.paths;
  const onPath = (x, z) => { let b = 1e9; for (const PATH of PATHS) for (let i = 0; i < PATH.length - 1; i++) { const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); b = Math.min(b, Math.hypot(x - ax - ux * t, z - az - uz * t)); } return b; };
  const SIZE = W0.size ?? 90, EDGE = W0.edge ?? "hills", BASE = W0.height ?? .6, ROUGH = W0.rough ?? 1;
  function land(x, z) { const n = fbm(x * .09, z * .09) - .5, d = Math.hypot(x, z); let y = BASE + n * .5 * ROUGH; for (const h of W0.hills) { const q = Math.hypot(x - h.at[0], z - h.at[1]) / h.r; if (q < 3) y += h.h * Math.exp(-q * q * 2.2) * (1 + n * .3 * ROUGH); }
    if (d > SIZE * .7) { const s = d - SIZE * .7; if (EDGE === "hills") y += (1 - Math.exp(-Math.pow(Math.max(0, s) / 60, 1.7))) * 34 * Math.pow(fbm(x * .013 + 5, z * .013), 1.4) * 1.5; else if (EDGE === "sea") { const c = d + (fbm(x * .03 + 9, z * .03) - .5) * SIZE * .28 - SIZE * .92, k = sm(-13, 3, c); y = y * (1 - k) + (c < 0 ? .12 - c * .01 : .12 - Math.min(6, c * .13)) * k; } }
    for (const [a, b, w, h, py] of PADS) { const k = sm(6, .5, Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - h))); y += (py - y) * k; }
    for (const w of W0.waters) { const s = pond(x, z); if (s > 7) break; const deep = w.deep ?? 3, bed = s < 0 ? -.1 - deep * (1 - Math.exp(s / Math.max(2, Math.min(...w.r) * .3))) * (1 + n * .4) : -.1; y = s < 0 ? Math.min(y, bed) : bed + (y - bed) * sm(0, 7, s) + Math.min(.1 + s * .05, .2) * (1 - sm(0, 7, s)); break; } return y; }
  function H(x, z) { if (!LAKE) return land(x, z);
    const s = rim(x, z), n = fbm(x * .09, z * .09) - .5; let y;
    if (s < 0) y = -5.4 * (1 - Math.exp(s / 11)) * (1 + n * .5) + s * .012 - .08; else y = -.08 + .16 * s * Math.exp(-s / 9) + Math.min(s, 60) * .025 + (1 - Math.exp(-Math.pow(Math.max(0, s - 14) / 70, 1.7))) * 34 * Math.pow(fbm(x * .013 + 5, z * .013), 1.4) * 1.5 + n * sm(3, 26, s) * 3.2;
    const d = Math.max(...PADS.map(([a, b, w, h]) => sm(5, .5, Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - h)))), sm(3.5, .5, Math.hypot(Math.max(0, Math.abs(x + 4) - 10.8), Math.max(0, Math.abs(z + 56.5) - 6.5))), sm(17, 9, Math.hypot(x - HUT.x, z - HUT.z)), sm(6, 2.5, Math.hypot(x - DOCK.x, z + 50))); return y + (.62 - y) * d * sm(-1.5, 1.2, s);
  }
  const onDock = (x, z) => Math.abs(x - DOCK.x) < DOCK.w / 2 + .05 && z > DOCK.z0 - .1 && z < DOCK.z1 + .05;
  return { rnd, fbm, HUT, DOCK, W0, LAKE, rim, PADS, PATHS, onPath, SIZE, land, H, onDock };
}
