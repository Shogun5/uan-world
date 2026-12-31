// AI 身體四周看不見的空間（公尺、度）。伺服器用它算感覺，畫面用它畫給人看，兩邊同一份。
// 視覺：從眼睛往前張開的大氣泡，頭轉到哪裡就掃到哪裡，東西進到裡面就有感覺。觸覺：真的碰到才有。person：有人走近，看得到就看，在背後就聽腳步聲
export const FIELD = { eye: 1.5, person: 1.8, far: 3, wide: 42, neck: 65, /* 遠看：只看得出大東西和人 */ view: 28, broad: 55, big: 1.1 };
// 眼睛看的方向（單位向量）。脖子有極限，轉不到背後
export function sight(at, turn, gaze) { const R = Math.PI / 180, e = [at[0], at[1] + FIELD.eye, at[2]]; let a = turn * R, p = -.2; if (gaze) { const dx = gaze[0] - e[0], dy = gaze[1] - e[1], dz = gaze[2] - e[2], w = Math.atan2(Math.sin(Math.atan2(dx, dz) - a), Math.cos(Math.atan2(dx, dz) - a)), n = FIELD.neck * R; a += Math.max(-n, Math.min(n, w)); p = Math.max(-.9, Math.min(.6, Math.atan2(dy, Math.hypot(dx, dz)))); } return { e, d: [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)] }; }
export const inside = (s, q, far = FIELD.far, wide = FIELD.wide) => { const v = [q[0] - s.e[0], q[1] - s.e[1], q[2] - s.e[2]], l = Math.hypot(...v); return l < .05 || l < far && (v[0] * s.d[0] + v[1] * s.d[1] + v[2] * s.d[2]) / l > Math.cos(wide * Math.PI / 180); };
