// 湖邊的家自帶的家具。畫面由 house.js 蓋，這裡只寫「是什麼、在哪裡、能做什麼」，讓住在裡面的 AI 也認得，不會再畫一次。
// 位置是房子自己的座標（公尺），跟 house.js 的座位一致；y 是那一層的地板：一樓 0、二樓 3.05、閣樓 5.9
const H = [-7, .95, -58], F2 = 3.05, F3 = 5.9, r3 = (v) => Math.round(v * 1000) / 1000;
// Same floor heights and footprint as house.js. Don't assign outdoor points a floor.
export function lakeLevel(at) {
  if (at?.length !== 3) return "";
  const [x,y,z] = at.map((v,i)=>v-H[i]);
  if (Math.abs(x)>5.8 || Math.abs(z)>4.3) return "";
  if (Math.abs(y)<.8) return "一樓";
  if (x<.6 && z>.2) return "";
  if (Math.abs(y-F2)<.8) return "二樓";
  if (Math.abs(y-F3)<.8) return "三樓閣樓";
  return "";
}
const one = (id, name, about, [x, y, z], turn, size, mat, can = [], more = {}) => ({ id, name, about, at: [r3(x + H[0]), r3(y + H[1]), r3(z + H[2])], turn, solid: false, can, parts: [{ shape: "box", size, at: [0, r3(size[1] / 2), 0], mat, solid: false }], ...more });
const sit = (y, x = 0, z = .06, turn) => ({ do: "sit", at: [x, y, z], ...(turn ? { turn } : {}) }), lie = (y, x = 0, z = 0, turn) => ({ do: "lie", at: [x, y, z], ...(turn ? { turn } : {}) });
const chair = (id, x, z, turn, name = "餐椅", y = 0) => one(id, name, "橡木椅子，椅面是軟墊", [x, y, z], turn, [.43, .84, .46], "橡木", [sit(.51)]);
// Flat supports in house.js. Keep these separate from walk obstacles.
export const supports = new Map([
  ["teatable", { shape:"circle", x:.40, z:.40, height:.40 }],
  ["dtable", { shape:"rect", x:1.025, z:.45, height:.745 }]
]);
export const LAKEHOME = [
  one("hearth", "壁爐", "客廳沙發正對面的石頭火爐，點著的時候可以烤火取暖", [-5.2, 0, 2.3], 90, [1.5, 1.2, .5], "石頭", [{ do: "heat", at: [0, .4, .1], r: .3, temp: 600, power: 6, on: true }]),
  one("sofa", "沙發", "客廳的長沙發，正對著壁爐", [-1.75, 0, 2.3], -90, [2.3, .85, .88], "棉麻布", [sit(.5, -.45), sit(.5, .45)]),
  one("armchair", "單人椅", "壁爐旁邊的單人沙發椅", [-3.55, 0, .72], 6, [.92, .85, .88], "棉麻布", [sit(.52)]),
  one("teatable", "圓茶几", "沙發前的小圓桌，放著書和馬克杯", [-3.45, 0, 2.4], 0, [.9, .4, .9], "胡桃木"),
  one("piano", "鋼琴", "靠牆的黑色鋼琴", [-2.1, 0, -2.23], 180, [1.45, 1.22, .6], "黑木"),
  one("dtable", "餐桌", "四個人坐的胡桃木餐桌", [3.2, 0, 2.1], 0, [2.1, .76, .95], "胡桃木"),
  chair("dchair1", 2.7, 1.42, 0), chair("dchair2", 2.7, 2.8, 180), chair("dchair3", 3.7, 1.42, 0), chair("dchair4", 3.7, 2.8, 180),
  ...[2.55, 3.2, 3.85].map((x, i) => one("stool" + (i + 1), "吧台椅", "廚房吧台前的高腳椅", [x, 0, -1.17], 180, [.4, .78, .4], "橡木", [sit(.78, 0, 0)])),
  chair("guestchair", 9.72, -.12, -138, "客房的椅子"),
  one("bed", "臥室的床", "二樓臥室的雙人床", [3.95, F2, .72], 0, [1.98, .65, 2.16], "棉麻布", [lie(.64, -.43, -.05), lie(.64, .43, -.05)]),
  one("deskchair", "畫桌前的椅子", "三樓閣樓，畫桌前面", [3.3, F3, -.82], 180, [.43, .84, .46], "橡木", [sit(.51)]),
  one("beanbag", "懶骨頭", "三樓閣樓的懶骨頭，坐下去會整個陷進去", [-2.6, F3, -1.1], 0, [1, .5, 1], "棉麻布", [sit(.38, 0, 0)]),
  one("lounger1", "露台躺椅", "屋外露台上的木躺椅，看得到湖", [2.3, -.03, 6.3], 7, [.76, .9, 1], "橡木", [sit(.38)]),
  one("lounger2", "露台躺椅", "屋外露台上的木躺椅，看得到湖", [3.6, -.03, 6.3], -7, [.76, .9, 1], "橡木", [sit(.38)]),
];
export const BUILTIN = new Set(LAKEHOME.map((t) => t.id));
// 地毯：[x, 最上面的高度, z, 半寬, 半長]，走在上面腳會踩在毯子上，不會陷進去
export const RUGS = [[-3.3, .021, 2.25, 1.5, 1.25], [-5.25, .018, -1.55, .3, .45], [3.95, F2 + .023, 1.62, 1.5, 1], [3.1, F3 + .023, 2.45, 1.3, 1], [8.75, .023, -2.15, 1.35, 1], [-2.3, F3 + .02, -.95, 1.1, .9]].map(([x, y, z, a, b]) => [x + H[0], y + H[1], z + H[2], a, b]);
