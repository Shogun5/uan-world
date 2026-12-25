// 菜園的規律：土會乾、草會長、作物照太陽、溫度、水慢慢長。伺服器和畫面共用，不碰 three。
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// hours：陽光、水都剛好時要長幾小時（比真的菜快很多）；warm：喜歡的溫度；gives：收成幾個、變成什麼東西
export const CROPS = {
  小白菜: { hours: 4, warm: [8, 28], gives: ["青菜", 2] }, 蘿蔔: { hours: 6, warm: [6, 25], gives: ["蘿蔔", 1] }, 草莓: { hours: 10, warm: [8, 25], gives: ["草莓", 5] },
  馬鈴薯: { hours: 9, warm: [8, 24], gives: ["馬鈴薯", 3] }, 番茄: { hours: 11, warm: [15, 32], gives: ["番茄", 4] }, 玉米: { hours: 12, warm: [16, 34], gives: ["玉米", 2] }, 南瓜: { hours: 15, warm: [14, 32], gives: ["南瓜", 1] },
};
export const DO = ["till", "sow", "water", "weed", "harvest"], NEW = () => ({ c: "", g: 0, hp: 1, w: .35, d: 0, r: .7, t: false, late: 0 });
export const sunOf = (el, cloud = .3) => cl(Math.sin(Math.max(0, el) * Math.PI / 180) / .5) * (1 - .55 * cl(cloud));
// 過了 h 小時：e = { sun 0–1, temp 度, rain 毫米／小時 }
export function grow(p, h, e) {
  const sun = cl(e.sun ?? .5), temp = e.temp ?? 20, rain = Math.max(0, e.rain ?? 0), alive = p.c && p.hp > 0;
  p.w = cl(p.w + h * (rain * .15 - (.012 + .045 * sun + .03 * cl((temp - 12) / 18) + (alive ? .012 * p.g : 0))));
  p.d = cl(p.d + h / 60 * (.25 + p.w) * (.3 + .7 * sun) * sm(0, 14, temp)); if (!p.c) { p.r = cl(p.r + h / 200); return p; } if (!alive) return p;
  const C = CROPS[p.c], [lo, hi] = C.warm, fit = cl(Math.min(sm(lo - 8, lo + 2, temp), 1 - sm(hi - 1, hi + 9, temp)), .15), wet = p.w < .3 ? cl(p.w / .3) : 1 - .5 * sm(.88, 1, p.w);
  if (p.g < 1) p.g = cl(p.g + h / C.hours * (.25 + .75 * sun) * wet * fit * (1 - .65 * p.d) * (.55 + .45 * p.r) * (.3 + .7 * p.hp)); else p.late += h;
  const hurt = (p.w < .06 ? 1 / 30 : 0) + (p.late > 72 ? 1 / 60 : 0); p.hp = cl(hurt ? p.hp - h * hurt : p.hp + h / 10); return p;
}
export const stage = (p) => !p.c ? "" : p.hp <= 0 ? "枯了" : p.g >= 1 ? (p.late > 72 ? "熟過頭了" : "熟了") : p.g < .06 ? "種子還在土裡" : p.g < .25 ? "剛冒出芽" : p.g < .55 ? "長葉子" : p.g < .75 ? "開始開花或變大" : "快熟了";
export const soil = (w) => w < .06 ? "乾到裂開" : w < .3 ? "乾乾的，顏色發白" : w < .6 ? "有點濕" : w < .9 ? "濕濕黑黑的" : "泡在水裡";
export const eyes = (p) => [p.c ? `${p.c}，${stage(p)}` : p.t ? "翻鬆的空土" : "硬硬的空土", "土" + soil(p.w), p.c && p.hp > 0 && p.w < .06 ? "葉子垂下來了" : p.c && p.hp > 0 && p.hp < .6 ? "葉子發黃" : "", p.d > .7 ? "雜草快把它蓋住了" : p.d > .35 ? "長了雜草" : ""].filter(Boolean).join("，");
// 做一件事。回 { ok, text, gives }
export function act(p, what, crop) {
  if (what === "till") { if (p.c && p.hp > 0) return { text: "這裡種著東西，翻土會把它挖掉" }; const old = p.c, much = p.d > .35; p.r = cl(p.r + .06 + p.d * .12 + (old ? .1 : 0)); Object.assign(p, { c: "", g: 0, hp: 1, late: 0, d: 0, t: true }); return { ok: 1, text: "土翻鬆了，聞起來有泥土的味道" + (old ? "，枯掉的菜埋進土裡了" : much ? "，雜草也埋進去了" : "") }; }
  if (what === "sow") { if (!CROPS[crop]) return { text: "沒有這種種子。有：" + Object.keys(CROPS).join("、") }; if (p.c) return { text: p.hp > 0 ? `這裡已經種了${p.c}` : "枯掉的還在土裡，要先翻土" }; if (!p.t) return { text: "土太硬了，種子放不進去" }; Object.assign(p, { c: crop, g: 0, hp: 1, late: 0 }); return { ok: 1, text: `把${crop}的種子埋進土裡了，土${soil(p.w)}` }; }
  if (what === "water") { if (p.w > .95) return { text: "土已經泡在水裡，喝不下了" }; p.w = cl(p.w + .3); return { ok: 1, text: "水滲進去了，土" + soil(p.w) }; }
  if (what === "weed") { if (p.d < .08) return { text: "沒什麼雜草" }; p.d = 0; return { ok: 1, text: "把雜草拔乾淨了，手上有青草味" }; }
  if (what === "harvest") { if (!p.c) return { text: "這裡沒有種東西" }; if (p.hp <= 0) return { text: "已經枯了，收不到東西" }; if (p.g < 1) return { text: `${p.c}還沒熟，${stage(p)}` }; const c = p.c, [is, n] = CROPS[c].gives, k = Math.max(1, Math.round(n * (.4 + .6 * p.hp))); p.r = cl(p.r - .18); Object.assign(p, { c: "", g: 0, hp: 1, late: 0, t: false }); return { ok: 1, gives: { is, n: k }, text: `收成了 ${k} 個${is}` }; }
  return { text: "要寫 till、sow、water、weed 或 harvest" };
}
// 一塊菜畦有幾格、每格在世界的哪裡（t：世界檔裡的東西，c：它的 grow）
export function plots(t, c = (t.can ?? []).find((c) => c.do === "grow")) { if (!c) return []; const n = c.cols ?? 4, gap = (c.gap ?? .6) * (t.scale ?? 1), a = (t.turn ?? 0) * Math.PI / 180, x = t.at[0], z = t.at.at(-1); return Array.from({ length: n }, (_, i) => { const d = (i - (n - 1) / 2) * gap; return { id: t.id + ":" + (i + 1), n: i + 1, d, x: x + Math.cos(a) * d, z: z - Math.sin(a) * d, side: [Math.sin(a), Math.cos(a)] }; }); }
