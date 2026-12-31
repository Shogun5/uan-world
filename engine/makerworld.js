// 人物生成頁沒有世界，但畫人的程式會讀世界的設定（湖、天氣）：給它一個空白的
import { check, FORMAT } from "./format.js"; const c = check({ format: FORMAT, name: "生成頁", things: [], people: [] }); globalThis.WORLD ??= c.world;
