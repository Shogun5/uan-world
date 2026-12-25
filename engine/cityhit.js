// 真實城市的樓房輪廓擋人：畫面和伺服器用同一套。純計算，沒有畫面。
const CELL = 24, NONE = [];
export function createHit(y = .6) { const cells = new Map();
  const inPoly = (p, x, z) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i].y > z !== p[j].y > z && x < (p[j].x - p[i].x) * (z - p[i].y) / (p[j].y - p[i].y) + p[i].x) k = !k; return k; };
  function add(p, h) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.y); z1 = Math.max(z1, q.y); } const s = { p, x0, x1, z0, z1, top: y + h }; for (let i = Math.floor((x0 - 1) / CELL); i <= Math.floor((x1 + 1) / CELL); i++) for (let j = Math.floor((z0 - 1) / CELL); j <= Math.floor((z1 + 1) / CELL); j++) { const c = i * 4096 + j; cells.has(c) ? cells.get(c).push(s) : cells.set(c, [s]); } }
  const at = (x, z) => cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? NONE;
  // 走進輪廓裡就推回最近的那面牆
  function push(p, r = .3) { for (const s of at(p.x, p.z)) { if (p.y > s.top - .3 || p.x < s.x0 - r || p.x > s.x1 + r || p.z < s.z0 - r || p.z > s.z1 + r) continue; let bd = 1e9, bx = 0, bz = 0; const q = s.p; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const ex = q[i].x - q[j].x, ez = q[i].y - q[j].y, t = Math.max(0, Math.min(1, ((p.x - q[j].x) * ex + (p.z - q[j].y) * ez) / (ex * ex + ez * ez || 1))), x = q[j].x + ex * t, z = q[j].y + ez * t, d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; bx = x; bz = z; } } const inn = inPoly(q, p.x, p.z); if (!inn && bd >= r) continue; const L = bd || 1, k = inn ? -1 : 1; p.x = bx + (p.x - bx) / L * r * k; p.z = bz + (p.z - bz) / L * r * k; } }
  return { add, push, inPoly, blocked: (x, z) => at(x, z).some((s) => inPoly(s.p, x, z)) }; }
