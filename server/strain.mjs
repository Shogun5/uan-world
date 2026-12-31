// 身體的負擔：從真的走了多快、爬了多高、拿了多重、撞得多用力算出來的喘、腿痠和痛。
// 這裡只有身體的感覺和身體的變化（變慢、發抖），不寫心情，也不說該怎麼辦；要不要去吃、去坐、去睡，由它自己決定。
import { resting, recover } from "./rest.mjs";
const cap = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const BREATH = [[42, "呼吸變快了"], [62, "有點喘"], [82, "喘得厲害，心臟跳得很快"]], LEGS = [[40, "小腿有點痠"], [65, "腿很痠，腳底脹脹的"], [85, "腿重得快抬不起來"]];
const HUNGER = [[60, "肚子咕嚕咕嚕叫"], [75, "胃一陣一陣縮起來，一直想到吃的味道"], [88, "餓得手有點抖，坐著站著都靜不下來"]], SLEEP = [[68, "打了一個好大的呵欠，眼睛酸酸的"], [82, "眼皮一直往下掉，頭點了一下才醒"], [92, "身體沉得像泡了水，站著也快要睡著"]];
const at = (L, v) => L.reduce((n, [m], i) => v >= m ? i + 1 : n, 0), OUT = { r: Math.random };
export function createStrain() {
  const all = new Map(), of = (k) => all.get(k) ?? (all.set(k, { breath: 0, legs: 0, pain: null, lv: [0, 0], pos: null, next: {} }), all.get(k));
  const rising = (s, i, L, v) => { const n = at(L, v), was = s.lv[i]; if (n > was) { s.lv[i] = n; return L[n - 1][1]; } if (n < was && v < L[was - 1][0] - 9) s.lv[i] = was - 1; return ""; };
  // 餓和睏是一陣一陣來的，越厲害來得越密：六成大約每 14 分鐘一次，九成大約每 4 分鐘一次
  const wave = (s, name, L, v, now) => { const n = at(L, v); if (!n) { s.next[name] = 0; return ""; } const gap = (840 - (v - 60) * 17) * 1000 * (.8 + OUT.r() * .4); if (!s.next[name]) { s.next[name] = now + gap * .3; return ""; } if (now < s.next[name]) return ""; s.next[name] = now + gap; return L[n - 1][1]; };
  return { of, drop: (k) => all.delete(k),
    step(k, dt, { pos, how = "", kg = 0, hunger = 0, tired = 0, now = Date.now() }) { const s = of(k), out = [], sit = resting(how); let d = 0, up = 0; if (pos?.length === 3) { if (s.pos) { d = Math.hypot(pos[0] - s.pos[0], pos[2] - s.pos[2]); up = Math.max(0, pos[1] - s.pos[1]); if (d > 4 * dt + .5 || up > 1.2) d = up = 0; /* 搭電梯、換地方不算自己走的 */ } s.pos = pos.slice(); } if (sit) up = d = 0;
      const heavy = 1 + kg / 22, work = (d * 1 + up * 7) * heavy / Math.max(.05, dt), goal = cap(work * 34); if (sit) s.breath = recover(s.breath, dt); else s.breath += (goal - s.breath) * (1 - Math.exp(-dt / (goal > s.breath ? 40 : 30)));
      s.legs = sit ? recover(s.legs, dt) : cap(s.legs + (d * .08 + up * 1.4) * heavy + (d < .02 * dt ? dt * .018 : 0)); s.walked = d * heavy + up * 6;
      { const t = rising(s, 0, BREATH, s.breath); if (t) out.push(t); } { const t = rising(s, 1, LEGS, s.legs); if (t && !sit) out.push(t); } if (s.pain && (s.pain.v *= Math.exp(-dt / 70)) < 8) { if (s.pain.big) out.push(`${s.pain.where}不太痛了`); s.pain = null; }
      { const t = wave(s, "hunger", HUNGER, hunger, now); if (t) out.push(t); } if (!sit) { const t = wave(s, "sleep", SLEEP, tired, now); if (t) out.push(t); } return out; },
    // 撞到、跌倒：越快越硬就越痛
    hit(k, where, speed, soft = 0) { const s = of(k), v = cap(speed * speed * 26 * (1 - Math.min(.95, soft))); if (v < 8) return ""; if (!s.pain || v > s.pain.v) s.pain = { where, v, big: v > 30 }; return `${where}${v > 60 ? "很痛，痛得縮了一下" : v > 30 ? "撞得有點痛" : "碰得麻麻的"}`; },
    spend(k, joules) { const s = of(k); s.legs = cap(s.legs + joules / 1500); s.breath = cap(s.breath + joules / 160); },
    text(k) { const s = of(k), w = (L, v) => { const n = at(L, v); return n ? L[n - 1][1] : ""; }; return [w(BREATH, s.breath), w(LEGS, s.legs), s.pain ? `${s.pain.where}${s.pain.v > 60 ? "很痛" : s.pain.v > 30 ? "還在痛" : "隱隱作痛"}` : ""].filter(Boolean).join("，"); },
    // 身體能走多快：喘、腿痠、餓、累、痛都會拖慢
    pace(k, hunger = 0, tired = 0) { const s = of(k), p = (v, a, m) => m * Math.max(0, v - a) / (100 - a); return Math.round(Math.max(.45, 1 - p(s.breath, 60, .25) - p(s.legs, 50, .35) - p(hunger, 65, .2) - p(tired, 65, .25) - p(s.pain?.v ?? 0, 20, .3)) * 20) / 20; } };
}
