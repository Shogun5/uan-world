// 湖裡的魚：每一種的參數。純資料和算式，網頁和伺服器共用。
// a、b：體重（公克）＝ a × 體長（公分）^ b，是常見淡水魚的約略值；pull 力氣、wary 膽小、quick 咬了多快跑掉
export const KINDS = {
  crucian: { name: "鯽魚", n: 11, len: [12, 32], a: .017, b: 3.02, pull: .9, wary: .5, quick: .9, deep: [1, 2.5], when: "dim", bait: { 蚯蚓: 1, 玉米: .7, 小魚: .05 }, soft: .55, scale: "中等的圓鱗", color: ["#8d8a62", "#d9d2ad"], tall: .36, about: "背厚肚圓，喜歡在水底慢慢找東西吃" },
  zacco: { name: "溪哥", n: 10, len: [8, 17], a: .009, b: 3.08, pull: .8, wary: .35, quick: 1.5, deep: [.5, 1.5], when: "day", bait: { 蚯蚓: .9, 玉米: .45, 小魚: .1 }, soft: .5, scale: "細小的銀鱗", color: ["#6f9aa0", "#e6ecea"], tall: .24, about: "小小的，游得很快，身上有淡淡的藍綠色橫紋" },
  tilapia: { name: "吳郭魚", n: 9, len: [14, 42], a: .019, b: 3, pull: 1.05, wary: .3, quick: 1, deep: [1, 3], when: "day", bait: { 蚯蚓: .9, 玉米: .8, 小魚: .2 }, soft: .45, scale: "硬硬的大鱗", color: ["#6b6a62", "#c9b9a6"], tall: .4, about: "背鰭有硬刺，抓的時候要小心" },
  carp: { name: "鯉魚", n: 6, len: [28, 78], a: .015, b: 3, pull: 1.15, wary: .65, quick: .7, deep: [1.5, 4], when: "dim", bait: { 蚯蚓: .7, 玉米: 1, 小魚: .05 }, soft: .45, scale: "大片的金色鱗", color: ["#8a6a34", "#e0bd78"], tall: .32, about: "嘴邊有兩對鬍鬚，力氣很大，會一直往深處鑽" },
  culter: { name: "曲腰魚", n: 5, len: [25, 68], a: .0065, b: 3.05, pull: 1.1, wary: .6, quick: 1.4, deep: [1, 4], when: "dim", bait: { 蚯蚓: .35, 玉米: .05, 小魚: 1 }, soft: .5, scale: "細細的銀白鱗", color: ["#6d7f86", "#eef1ee"], tall: .22, about: "嘴巴往上翹，背有點弓，南投日月潭有名的魚" },
  catfish: { name: "鯰魚", n: 4, len: [22, 62], a: .0075, b: 3.02, pull: 1.2, wary: .4, quick: .8, deep: [1.5, 5], when: "night", bait: { 蚯蚓: 1, 玉米: .05, 小魚: .9 }, soft: .8, scale: "沒有鱗，滑滑黏黏的", color: ["#3d3d33", "#a59f84"], tall: .2, about: "頭扁扁的，有長鬍鬚，晚上才出來" },
  grass: { name: "草魚", n: 2, len: [45, 98], a: .0115, b: 3.02, pull: 1.3, wary: .7, quick: .9, deep: [1.5, 4], when: "day", bait: { 蚯蚓: .3, 玉米: .9, 小魚: .02 }, soft: .45, scale: "大片的青灰鱗", color: ["#5f6e55", "#cfcdae"], tall: .24, about: "又長又重，拉起來像在拔樹" } };
export const BAITS = ["蚯蚓", "玉米", "小魚"], LINE = 40, FULL = 45; // LINE：線能承受的力（牛頓）
export const kgOf = (k, len) => KINDS[k].a * len ** KINDS[k].b / 1000;
export const age = (k, len) => { const [a, b] = KINDS[k].len, x = Math.min(.96, len / (b * 1.12)); return Math.max(.5, Math.round(-Math.log(1 - x) / (b > 60 ? .16 : .3) * 2) / 2); };
export const pullOf = (k, kg) => 9 * kg ** .62 * KINDS[k].pull; // 平常的拉力；衝的時候是 1.6 倍
export const newFish = (k, R, id) => { const [a, b] = KINDS[k].len, len = Math.round((a + (b - a) * R() ** 1.9) * 10) / 10, fat = .9 + R() * .22; return { id, k, len, kg: Math.round(kgOf(k, len) * fat * 1000) / 1000, wary: Math.min(.95, Math.max(.05, KINDS[k].wary + (R() - .5) * .3)), full: R() * .5, n: 0 }; };
// 現在有多想吃：看時間、下雨
export const active = (k, el, rain) => { const w = KINDS[k].when, dim = Math.exp(-(((el - 2) / 9) ** 2)); return Math.min(1.2, (w === "dim" ? .35 + .75 * dim : w === "night" ? el < -4 ? 1 : .12 + .4 * dim : el > 0 ? .8 : .1) * (rain ? 1.25 : 1)); };
export const sizeWord = (k, len) => { const [a, b] = KINDS[k].len, x = (len - a) / (b - a); return x > .75 ? "很大" : x > .4 ? "不小" : x > .15 ? "中等" : "還小"; };
export const water = (air) => Math.round(((air?.temp ?? 22) * .7 + 6) * 10) / 10; // 湖水溫，用氣溫估
export function card(f, x = {}) { const K = KINDS[f.k]; return { id: f.id, k: f.k, name: K.name, len: f.len, kg: f.kg, girth: Math.round(f.len * K.tall * 2.4 * 10) / 10, age: age(f.k, f.len), size: sizeWord(f.k, f.len), soft: K.soft, scale: K.scale, pull: Math.round(pullOf(f.k, f.kg) * 1.6), about: K.about, n: f.n, last: f.last, ...x }; }
// 變成一樣真的東西（可以拿、可以煮）
export function asThing(f, id, at, turn) { const K = KINDS[f.k], L = f.len / 100, h = L * K.tall, w = h * .55, y = w / 2; return { id, name: K.name, about: `${K.name}，${f.len} 公分，${f.kg} 公斤`, at, turn, loose: true, weight: Math.max(.02, f.kg), parts: [{ shape: "ball", size: [L * .82, w, h], at: [0, y, 0], mat: "生魚", color: K.color[0] }, { shape: "ball", size: [L * .7, w * .92, h * .7], at: [L * .02, y * .96, h * .1], mat: "生魚", color: K.color[1] }, { shape: "box", size: [L * .16, w * .14, h * .8], at: [-L * .43, y, 0], mat: "生魚", color: K.color[0], round: Math.min(.004, w * .05) }] }; }
