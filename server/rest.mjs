// 以實際休息秒數扣除，滿負荷 60 秒，輕度疲勞可以更早恢復。
export const resting = how => how === "坐下" || how === "靜坐" || how === "躺下";
export function recover(value, seconds) {
  const left = value - Math.max(0, seconds) * (100 / 60);
  return left < 1e-9 ? 0 : left;
}
