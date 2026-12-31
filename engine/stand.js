// 起身時先把重心帶到椅面前方（或側邊／後方空地）的腳上，再伸直身體，避免穿進餐桌或椅子。
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

export function standTarget(seat, turn, from, ground, clear = () => true) {
  const fx = Math.sin(turn), fz = Math.cos(turn);
  const front = Math.max(.36, Math.min(.65, seat.front ?? .4));
  const points = [];
  if (from && Number.isFinite(from.x) && Number.isFinite(from.z)) {
    const dist = Math.hypot(from.x - seat.x, from.z - seat.z);
    if (dist >= .36 && dist <= 1.25) points.push([from.x, from.z]);
  }
  const add = (ang, d) => {
    const a = turn + ang;
    points.push([seat.x + Math.sin(a) * d, seat.z + Math.cos(a) * d]);
  };
  // 1. 優先椅面前方與微斜前方（沙發、長椅最自然）
  for (const d of [front + .34, front + .52, front + .72]) {
    for (const ang of [0, .35, -.35]) add(ang, d);
  }
  // 2. 前方被餐桌或書桌擋住時：改往左右兩側抽身而出
  for (const d of [.58, .78, .98]) {
    for (const ang of [1.57, -1.57, 1.15, -1.15, 2.0, -2.0]) add(ang, d);
  }
  // 3. 兩側也狹窄時：往椅背後方退開（配合椅子自動後退）
  for (const d of [.68, .88, 1.08]) {
    for (const ang of [2.55, -2.55, Math.PI]) add(ang, d);
  }
  // 4. 最後保底安全圈
  for (let i = 0; i < 8; i++) add(i * Math.PI / 4, 1.25);

  for (const [x, z] of points) {
    const y = ground(x, z, seat.floor + .25);
    if (Number.isFinite(y) && Math.abs(y - seat.floor) < .24 && clear(x, y, z)) return { x, y, z };
  }
  return null;
}

export function standFrame(start, target, elapsed) {
  const t = clamp(elapsed / .95);
  // 前傾後才移重心；直立時雙腳已在空地上。
  const forward = smooth((t - .18) / .57);
  const lean = smooth(t / .25) * (1 - smooth((t - .55) / .4));
  return { x: start.x + (target.x - start.x) * forward,
    z: start.z + (target.z - start.z) * forward,
    y: start.y + (target.y - start.y) * smooth((t - .48) / .52), lean, done: t >= 1 };
}
