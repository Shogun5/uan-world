// 私用的衣服：只給本機進階模式穿在自己身上看動作，不給別人看。
// 別人送來的樣子（訪客頁面、存起來的人物、廣播）一律拿掉；名單要和 body.js 裡標 priv 的一致（test.mjs 會比對）。
export const PRIV_WEAR = ["兩截式泳衣", "運動泳褲"];
export function noPriv(look) {
  if (!look || typeof look !== "object") return look;
  let o = look;
  for (const k of ["top", "legs"]) if (PRIV_WEAR.includes(o[k])) { if (o === look) o = { ...look }; delete o[k]; }
  return o;
}
