// 從周圍選一個看得到腳到頭的位置，優先站在人物正前方，其次側面與背面。
export function fullBodyCamera(p, turn, clear, visible = () => 0) {
  const origin = [p.x, p.y + 1.05, p.z];
  const look = [p.x, p.y + .87, p.z];
  let best = null;
  for (const offset of [0, Math.PI, -.65, .65, -Math.PI / 2, Math.PI / 2]) {
    const a = turn + offset, v = [Math.sin(a), .12, Math.cos(a)];
    const k = Math.hypot(...v); v[0] /= k; v[1] /= k; v[2] /= k;
    const d = Math.max(.3, Math.min(4.2, clear(origin, v, 4.2)));
    const at = origin.map((x, i) => x + v[i] * d), score = visible(at) * 2 + d / 4.2;
    if (!best || score > best.score) best = { at, look, distance: d, score };
  }
  // 室內牆邊即使只能後退一點，也盡量把腳和頭放進鏡頭。
  best.fov = Math.min(110, Math.max(58, 2 * Math.atan(1.22 / best.distance) * 180 / Math.PI + 10));
  return best;
}
