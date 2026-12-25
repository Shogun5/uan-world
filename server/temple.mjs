// 廟：上香、博杯、抽籤。杯怎麼落、抽到哪一支，由這裡用真正的亂數決定，人和 AI 一樣，誰都不能先知道。
// 想問的事不必寫出來，這裡也不記。只記誰手上拿著哪一支籤，離開就忘了。
import crypto from "node:crypto"; import { lot } from "../engine/lots.js";
const BURN = 20 * 60000, MAX = 60, EACH = 3;
export const CUPS = { "10": "聖杯", "01": "聖杯", "11": "笑杯", "00": "陰杯" };
export function createTemple(w, { at, name, near = () => [], say = () => {}, now = Date.now, pick = (n) => crypto.randomInt(n) }) {
  const S = new Map(), hand = new Map(); let n = 0; const of = (id) => S.get(id) ?? S.set(id, { sticks: [] }).get(id);
  const list = () => (w.built.world?.built ?? []).filter((t) => t.can.some((c) => c.do === "temple")), thing = (id) => id ? list().find((t) => t.id === id || t.name === id) : list()[0];
  const spot = (t, k = "at") => { const c = t.can.find((c) => c.do === "temple"), p = c[k] ?? c.at, a = (t.turn ?? 0) * Math.PI / 180, q = t.scale ?? 1; return [t.at[0] + (p[0] * Math.cos(a) + p[2] * Math.sin(a)) * q, (t.at.length === 3 ? t.at[1] : 0) + p[1] * q, t.at.at(-1) + (p[2] * Math.cos(a) - p[0] * Math.sin(a)) * q]; };
  const close = (me, t, k) => { const a = at(me), b = spot(t, k); return !!a && Math.hypot(a[0] - b[0], a.at(-1) - b[2]) < 5 && (a.length < 3 || Math.abs(a[1] - b[1]) < 3.5); };
  const live = (s) => { const T = now(); s.sticks = s.sticks.filter((o) => o.till > T); return s; }, view = (id) => ({ id, sticks: live(of(id)).sticks.map((o) => ({ k: o.k, x: o.x, z: o.z, left: Math.round((o.till - now()) / 1000) })) }), send = (id, x) => w.send({ type: "temple", t: view(id), ...x });
  const words = (o) => `${o.name}（${o.sub}）\n${o.poem.join("，")}。\n白話：${o.plain}`;
  function act(me, d) { const no = (text) => ({ ok: false, text }), t = thing(d.thing); if (!t) return no("這裡沒有廟"); const s = live(of(t.id)), h = hand.get(me);
    if (d.do === "look") return { ok: true, text: `${t.name}。香爐裡有 ${s.sticks.length} 支香。${h ? h.ok ? `你求到${lot(h.n).name}。` : `你抽了第 ${h.n} 支，還沒有博到聖杯。` : ""}可以上香（incense）、博杯（cast）、抽籤（draw）。心裡想著要問的事就好，不用說出來。` };
    if (d.do === "read") return h?.ok ? { ok: true, lot: h.n, text: words(lot(h.n)) } : no("還沒有求到籤");
    const k = { incense: "censer", cast: "at", draw: "tube" }[d.do]; if (!k) return no("do 只能是 look、incense、cast、draw、read"); if (!close(me, t, k)) return no({ censer: "走到香爐前面再上香", at: "走到神桌前面再博杯", tube: "走到籤筒旁邊再抽籤" }[k]);
    if (d.do === "incense") { if (s.sticks.filter((o) => o.by === me).length >= EACH) return no("你的香還在燒，心意到了就好"); const a = pick(6283) / 1000, r = Math.sqrt(pick(1000) / 1000) * .36; s.sticks.push({ k: ++n, by: me, x: +(Math.cos(a) * r).toFixed(3), z: +(Math.sin(a) * r).toFixed(3), till: now() + BURN }); if (s.sticks.length > MAX) s.sticks.shift(); send(t.id); for (const id of near(spot(t, "censer"), 9)) if (id !== me) say(id, `${name(me)}在${t.name}上了一炷香`); return { ok: true, text: "香插好了，煙慢慢往上飄" }; }
    if (d.do === "draw") { let v = 1 + pick(60); hand.set(me, { n: v, ok: false, t: t.id, at: now() }); send(t.id, { draw: { who: me, n: v } }); return { ok: true, drew: v, text: `抽到第 ${v} 支。到神桌前博杯，得到聖杯就是這一支` }; }
    const a = pick(2), b = pick(2), r = CUPS[`${a}${b}`]; send(t.id, { cast: { who: me, name: name(me), a, b, r, k: ++n } }); if (h && !h.ok) { if (r === "聖杯") { h.ok = true; return { ok: true, cups: r, a, b, lot: h.n, text: `聖杯，就是這一支。\n${words(lot(h.n))}` }; } hand.delete(me); return { ok: true, cups: r, a, b, again: true, text: `${r}，不是這一支。再抽一次` }; }
    return { ok: true, cups: r, a, b, text: { 聖杯: "聖杯：一平一凸，表示答應了", 笑杯: "笑杯：兩個平面朝上，神明笑一笑，還沒決定，想清楚再問", 陰杯: "陰杯：兩個凸面朝上，這次不同意，換個問法或換個時間" }[r] }; }
  return { act, thing, spot, all: () => list().map((t) => view(t.id)), gone(me) { hand.delete(me); }, tick() { for (const [id, s] of S) { const c = s.sticks.length; if (c && live(s).sticks.length !== c) send(id); } const T = now(); for (const [k, h] of hand) if (T - h.at > 36e5) hand.delete(k); } };
}
