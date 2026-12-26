// node server/review-tea.mjs — 只載入本機物件定義與物理引擎。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMatter } from "../engine/matter.js";
import { MORE } from "../engine/makes.js";

const { makes } = JSON.parse(readFileSync(new URL("../worlds/taipei/world.json", import.meta.url)));
const thing = (id, def, x) => ({ can: [], ...def, id, name: id, p: [x, 0, 0] });
const pot = thing("tea", makes.茶壺, 1), cup = thing("cup", makes.茶杯, 0);
const well = thing("well", MORE.石井, 4), can = thing("can", MORE.澆水壺, 6);
let held = true, spill = 0;
const host = {
  things: () => [pot, cup, well, can], mats: () => ({}), feel: () => ({ kg: .2 }),
  place: t => ({ p: t.p, held: held && (t === pot || t === cup) }),
  tell() {}, ground(_x, _z, L) { spill += L; }
};
let m = createMatter(host);
const volume = t => m.get(t).w, capacity = t => m.of(t).v.cap;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, actual + " != " + expected);
const start = volume(pot);
near(start, capacity(pot) * .8);
const pour = m.empty(pot, 0, 1, 0, .05);
assert.equal(pour.to[0].t, cup);
assert.equal(m.get(cup).k.n, "高山茶");
for (let i = 0; i < 60; i++) {
  held = i < 30;
  m.step(.5);
  near(volume(pot), start - .05);
  near(volume(pot) + volume(cup) + spill, start);
}
const drink = m.mouth(cup).drink;
near(drink, .05);
m = createMatter(host, m.save());
m.step(.5);
near(volume(pot), start - drink);
m.empty(pot, 0, 1, 0);
m.step(.5);
near(volume(pot), 0);
assert.ok(spill > 0);
const cupAndOverflow = volume(cup) + spill;
near(cupAndOverflow + drink, start);
m = createMatter(host, m.save());
m.step(.5);
near(volume(pot), 0);
// 整理或補貨明確清除物件狀態後，重新建立預設內容。
m.S.delete(pot.id);
m.step(.5);
near(volume(pot), start);
const initial = volume(can);
m.empty(can, 12, 1, 0, .1);
m.step(.5);
near(volume(can), initial - .1);
const taken = m.dip(can, well);
near(volume(well), capacity(well) - taken);
m.step(.5);
near(volume(well), capacity(well));
near(volume(can), capacity(can));
const ml = litres => +(litres * 1000).toFixed(3);
console.log("PASS tea mL", { initial: ml(start), drank: ml(drink), cupAndOverflow: ml(cupAndOverflow), restocked: ml(volume(pot)) });
