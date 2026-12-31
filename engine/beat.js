// 布和頭髮固定每秒算 60 次，畫面不一定剛好 60 格。這裡讓兩邊對得上：
// 每次計算都用「那一刻」身體的位置；畫的時候，拿身體現在的位置加上布離開身體的量，才不會一格快一格慢。
const H = 1 / 60;
export function createBeat(n) { const O = new Float32Array(n), P = new Float32Array(n), out = new Float32Array(n); let acc = 0, a0 = 0, d = H;
  return { out,
    // 這一格要算幾次
    tick(dt) { d = Math.max(1e-4, Math.min(dt, .05)); a0 = Math.min(acc, .05 - d); const t = a0 + d, num = Math.floor(t * 60 + .001); acc = Math.max(0, t - num * H); return num; },
    // 第 q 次計算落在上一格到這一格之間的哪裡（0～1）
    at: (q) => Math.max(0, Math.min(1, (q * H - a0) / d)),
    // 算完一次：記下布離開身體多少
    note(X, S) { P.set(O); for (let i = 0; i < n; i++) O[i] = X[i] - S[i]; },
    reset(X, S) { acc = 0; for (let i = 0; i < n; i++) O[i] = P[i] = X[i] - S[i]; },
    // 現在要畫在哪裡
    show(now) { const k = Math.min(1, acc / H); for (let i = 0; i < n; i++) out[i] = now[i] + P[i] + (O[i] - P[i]) * k; return out; } }; }
