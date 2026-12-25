// 查得到內容的書，和抽得出來的牌。只給原文和牌義，怎麼解釋由讀的人自己想。
export const BOOKS = { 易經: "books/iching.json", 塔羅: "books/tarot.json" };
const clean = (q) => String(q ?? "").trim().slice(0, 60);
export function lookup(book, data, query) { const q = clean(query);
  if (book === "易經") { const by = (b) => data.find((g) => g.bits === b), pos = ["初", "二", "三", "四", "五", "上"], name = (i, y) => i === 0 || i === 5 ? pos[i] + (y ? "九" : "六") : (y ? "九" : "六") + pos[i], full = (g) => `第 ${g.n} 卦　${g.full}\n卦辭：${g.guaci}`;
    if (/^[6-9]{6}$/.test(q)) { const L = [...q].map(Number), a = by(L.map((v) => v % 2).join("")), to = by(L.map((v) => v === 9 ? 0 : v === 6 ? 1 : v % 2).join("")), ch = L.flatMap((v, i) => v === 6 || v === 9 ? [i] : []); return [full(a), ...ch.map((i) => { const k = name(i, L[i] === 9); return `動爻 ${k}：${a.yaos[k] ?? ""}`; }), ch.length ? "變成 " + full(to) : "沒有動爻"].join("\n"); }
    const g = /^[01]{6}$/.test(q) ? by(q) : /^\d{1,2}$/.test(q) ? data.find((g) => g.n === +q) : q && (data.find((g) => g.name === q || g.full === q) ?? data.find((g) => g.full.includes(q))); if (g) return [full(g), ...Object.entries(g.yaos).map(([k, v]) => `${k}：${v}`), g.tuan, g.xiang].join("\n");
    return "這本書有六十四卦。可以翻卦名（例如 乾）、第幾卦（例如 12），或擲六次銅錢得到的六個數字，由下往上（例如 789687）。\n三枚銅錢擲一次得一爻：有字的一面算 2，沒有字的一面算 3，加起來是 6 老陰、7 少陽、8 少陰、9 老陽。6 和 9 是會變的爻。"; }
  if (book === "塔羅") { const c = q && (data.cards.find((c) => c.n === q) ?? data.cards.find((c) => c.n.includes(q))); if (c) return `${c.n}\n正位：${c.up}\n逆位：${c.rev}`; const s = data.suits[q]; return s ? `${q}：${s}` : `這本書有 ${data.cards.length} 張牌的意思，寫牌名就能翻到。\n` + Object.entries(data.suits).map(([k, v]) => `${k}：${v}`).join("\n"); }
  return ""; }
export function drawCards(data, n = 1) { const rnd = (m) => { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] % m; }, L = [...data.cards], out = []; for (let i = 0; i < Math.max(1, Math.min(10, Math.round(n) || 1)); i++) { const c = L.splice(rnd(L.length), 1)[0], rev = rnd(2) === 1; out.push({ name: c.n, rev, mean: rev ? c.rev : c.up }); } return out; }
