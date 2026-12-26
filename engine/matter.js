// 會回應的世界：水、溫度、火、煮熟。只用物性和能量計算，不知道什麼叫「煮飯」「倒水」。
// 伺服器每半秒算一次，沒有人開著畫面也會繼續。單位：公斤、公升、公尺、攝氏、秒、焦耳。
const AIR = 22, EVAP = 2.26e6, FUSE = 3.34e5, WATER = 4186, RAD = Math.PI / 180;

// 能不能裝水由形狀決定：旋轉體（lathe）內側有底，就留得住水；方的水槽用 can 的 hold 寫出內側大小
export function vessel(t) {
  const s = t.scale ?? 1; let best = null;
  for (const c of t.can ?? []) if (c.do === "hold") { const [w, h, d] = c.size.map((v) => v * s); best = { at: c.at, rows: [[0, w, d], [h, w, d]], h, cap: w * h * d * 1000, rx: w / 2, rz: d / 2, leak: c.leak ?? 0, full: !!c.full, box: true, k: c.of ? { n: c.of, c: c.tint } : undefined }; }
  if (!best) for (const q of t.parts ?? []) {
    if (q.shape !== "lathe" || q.tilt) continue; const Y = q.profile.map((p) => p[1]), top = Math.max(...Y), mid = (top + Math.min(...Y)) / 2, i = Y.lastIndexOf(top), inner = q.profile.slice(i);
    if (inner.length < 2 || inner.at(-1)[0] > .002 || top - inner.at(-1)[1] < .006) continue;
    const y0 = inner.at(-1)[1], rows = inner.slice().reverse().map(([r, y]) => [(y - y0) * s, r * s]); let cap = 0; for (let k = 1; k < rows.length; k++) { const [a, r] = rows[k - 1], [b, u] = rows[k]; cap += Math.max(0, b - a) * (r * r + r * u + u * u) / 3 * Math.PI * 1000; }
    if (cap > .02 && cap > (best?.cap ?? 0)) best = { at: [q.at[0], q.at[1] - mid + y0, q.at[2]], rows, h: (top - y0) * s, cap, rx: rows.at(-1)[1], rz: rows.at(-1)[1], leak: 0 };
  }
  return best;
}
// 這麼多水，水面有多高、多寬
export function level(v, litres) {
  if (v.box) return [Math.min(v.h, litres / v.cap * v.h), v.rx, v.rz]; let left = litres;
  for (let k = 1; k < v.rows.length; k++) { const [a, r] = v.rows[k - 1], [b, u] = v.rows[k], vol = Math.max(0, b - a) * (r * r + r * u + u * u) / 3 * Math.PI * 1000; if (left <= vol || k === v.rows.length - 1) { const f = vol ? Math.min(1, left / vol) : 1, w = r + (u - r) * f; return [a + (b - a) * f, w, w]; } left -= vol; } return [0, v.rx, v.rz];
}
const turnBy = (q, p) => { const [x, y, z, w] = q, [a, b, c] = p, i = w * a + y * c - z * b, j = w * b + z * a - x * c, k = w * c + x * b - y * a, l = -x * a - y * b - z * c; return [i * w - l * x - j * z + k * y, j * w - l * y - k * x + i * z, k * w - l * z - i * y + j * x]; };

// host：things() 世界裡的東西、mats() 材質、place(t) → {p, q, held}、feel(t) → 重量、air() 氣溫、tell(kind, t, text, at) 發生了什麼
export function createMatter(host, saved = {}) {
  const S = new Map(Object.entries(saved)), info = new WeakMap();
  const of = (t) => { let o = info.get(t); if (!o) { const M = host.mats(), parts = t.parts.map((q) => M[q.mat]).filter(Boolean), food = t.parts.find((q) => M[q.mat]?.food)?.mat, kg = Math.max(.005, host.feel(t).kg), burns = parts.map((m) => m.burn).filter(Boolean), has = (k) => t.can.find((c) => c.do === k);
    o = { v: vessel(t), food, kg, ice: t.parts.some((q) => M[q.mat]?.melt !== undefined), burn: t.loose && burns.length > parts.length / 2 ? Math.min(...burns) : 0, cp: food ? 3500 : parts[0]?.metal ? 460 : 900, grip: t.parts.some((q) => q.name === "把手" && !M[q.mat]?.metal), heat: has("heat"), flow: has("flow"), cool: has("cool"), lamp: has("light") }; info.set(t, o); } return o; };
  const get = (t) => { let s = S.get(t.id); if (!s) { const o = of(t); s = { T: t.temp ?? host.air?.() ?? AIR, w: o.v?.full ? o.v.cap * (t.loose ? .8 : 1) : 0, ice: 0, wet: 0, c: 0, left: 1 }; if (o.v?.k && s.w) s.k = o.v.k; if (o.heat?.on) s.on = true; S.set(t.id, s); } return s; };
  const world = (t, p, P = host.place(t)) => { const s = t.scale ?? 1, l = p.map((v) => v * s); if (P.q) { const r = turnBy(P.q, l); return r.map((v, i) => v + P.p[i]); } const a = (t.turn ?? 0) * RAD; return [P.p[0] + l[0] * Math.cos(a) + l[2] * Math.sin(a), P.p[1] + l[1], P.p[2] - l[0] * Math.sin(a) + l[2] * Math.cos(a)]; };
  const upright = (P) => P.q ? 1 - 2 * (P.q[0] ** 2 + P.q[2] ** 2) : 1;
  const inside = (t, v, x, z, P, pad = 0) => { const c = world(t, v.at, P); let dx = x - c[0], dz = z - c[2]; if (v.box) { const a = -(t.turn ?? 0) * RAD; [dx, dz] = [dx * Math.cos(a) + dz * Math.sin(a), -dx * Math.sin(a) + dz * Math.cos(a)]; return Math.abs(dx) <= v.rx + pad && Math.abs(dz) <= v.rz + pad ? c : null; } return Math.hypot(dx, dz) <= v.rx + pad ? c : null; };
  const alive = () => host.things().filter((t) => !S.get(t.id)?.gone), mat = (t) => S.get(t.id)?.m ?? of(t).food;
  /* 倒進來的比原來多，就變成倒進來的那種（茶、水） */ const water = (s) => s.k?.n ?? "水", mix = (s, L, T, kgC, k) => { if (L > s.w) { if (k) s.k = k; else delete s.k; } const C = kgC + s.w * WATER + s.ice * 2100; s.T = (s.T * C + T * L * WATER) / (C + L * WATER); s.w += L; };
  const wetIt = (t, s) => { s.wet = 1; if (s.fire) { s.fire = 0; s.T = 60; host.tell("doused", t, `${t.name}上的火熄了，冒出一陣白煙`); } };

  // 水從某一點落下來：先碰到最高的東西；裝得住就留下，裝不下的繼續往下流
  function pour(x, y, z, L, T, skip = new Set(), out = [], k) {
    if (L <= 1e-6) return out; let hit = null;
    for (const t of alive()) { if (skip.has(t.id)) continue; const o = of(t), P = host.place(t); if (Math.abs(P.p[0] - x) > 4 || Math.abs(P.p[2] - z) > 4) continue;
      if (o.v && upright(P) > .7) { const c = inside(t, o.v, x, z, P, P.held ? .1 : 0); if (c && c[1] < y) { const q = S.get(t.id), top = c[1] + (q ? level(o.v, q.w + q.ice)[0] : 0); if (!hit || top > hit.y) hit = { t, v: o.v, y: top, low: c[1] }; } }
      else if (o.heat && o.lamp) { const c = world(t, o.heat.at, P); if (Math.hypot(c[0] - x, c[2] - z) < o.heat.r && c[1] < y + .3 && (!hit || c[1] > hit.y)) hit = { t, y: c[1], low: P.p[1], flame: true }; }
      else if (t.loose && t.box) { const r = Math.max(t.box[1][0] - t.box[0][0], t.box[1][2] - t.box[0][2]) / 2 * (t.scale ?? 1), top = P.p[1] + t.box[1][1] * (t.scale ?? 1); if (Math.hypot(P.p[0] - x, P.p[2] - z) < r && P.p[1] < y && (!hit || top > hit.y)) hit = { t, y: top, low: P.p[1] }; } }
    if (!hit) { host.ground?.(x, z, L); out.push({ L }); return out; } const { t } = hit, s = get(t); skip.add(t.id);
    if (hit.v) { const room = Math.max(0, hit.v.cap - s.w - s.ice), n = Math.min(room, L), was = s.w; mix(s, n, T, of(t).kg * of(t).cp, k); s.dirty = 1; if (n > 0) out.push({ t, L: n }); if (was < .01 && s.w >= .01) host.tell("fill", t, `${t.name}裡開始有${water(s)}了`); if (L - n > 1e-6) { if (was + s.ice >= hit.v.cap - .001) host.tell("over", t, `${water(s)}從${t.name}滿出來了`); pour(x, hit.low + .001, z, L - n, T, skip, out, k); } return out; }
    if (hit.flame) { if (s.on && (s.soak = (s.soak ?? 0) + L) > .15) { s.on = false; s.soak = 0; host.tell("doused", t, `${t.name}的火被水澆熄了`); } out.push({ t, L, fire: true }); return out; }
    wetIt(t, s); out.push({ t, L: 0 }); return pour(x, hit.low, z, L, T, skip, out, k);
  }

  const spilt = new Map(); function step(dt) {
    const L = alive(), air = host.air?.() ?? AIR, now = host.now?.() ?? Date.now(), hot = [], cold = [], pots = [], at = new Map(L.map((t) => [t, host.place(t)]));
    for (const t of host.things()) { const s = S.get(t.id); if (s?.gone && t.again && now - s.gone > t.again * 3600e3) { S.delete(t.id); host.back?.(t); } /* 咬過或燒焦的，放著沒人理就壞掉、收走，之後會有新的 */ else if (s && !s.gone && t.again && (s.left < .97 && !of(t).ice || s.m === "焦炭")) { s.bit ??= now; if (at.get(t)?.held) s.bit = Math.max(s.bit, now - t.again * 1800e3); else if (now - s.bit > t.again * 3600e3) { gone(t, s); host.tell("rot", t, `${t.name}壞掉，收走了`); } } }
    for (const t of L) { const o = of(t), P = at.get(t), s = S.get(t.id); if (o.heat && get(t).on) { const p = world(t, o.heat.at, P); hot.push({ t, p, r: o.heat.r * (t.scale ?? 1), T: o.heat.temp, k: o.heat.power ?? 10, up: o.lamp ? .55 : .1 }); } if (o.cool) cold.push({ p: world(t, o.cool.at, P), s: o.cool.size.map((v) => v * (t.scale ?? 1) / 2 + .02), T: o.cool.temp }); if (s?.fire) hot.push({ t, p: P.p, r: .22, T: 620, k: .8, up: .3 }); if (o.v && upright(P) > .7) pots.push([t, o.v, P]); }
    for (const t of L) { const o = of(t); if (o.flow && S.get(t.id)?.run) { const p = world(t, o.flow.at, at.get(t)); pour(...p, (o.flow.rate ?? .08) * dt, o.flow.temp ?? 18, new Set([...(o.v ? [] : [t.id])])); } }
    for (const t of L) { const o = of(t), P = at.get(t); if (!t.loose && !o.v) continue; const s = get(t), T0 = s.T;
      /* 還在攤子上沒被拿走的小吃，攤子會一直保溫或保冷；拿走以後才慢慢變成跟空氣一樣 */ if (t.loose && t.again && t.temp !== undefined && !P.q && !P.held) { s.T = Math.min(t.temp, 56); if (!o.v) continue; }
      if (o.v?.leak && s.w) s.w = Math.max(0, s.w - o.v.leak * dt);
      // 固定的石井持續供水。可移動的壺只在 get 建立或補貨時裝八分滿。
      if (o.v?.full && !t.loose) s.w = Math.max(0, o.v.cap - s.ice);
      if (o.v && host.deep?.(P.p)) { s.w = o.v.cap; s.T = Math.min(s.T, 18); } else if (o.v && s.w > 0 && P.q && !P.held) { const c = Math.max(.01, upright(P)), tan = Math.sqrt(Math.max(0, 1 - c * c)) / c, keep = upright(P) <= .05 ? 0 : o.v.cap * Math.max(0, 1 - o.v.rx * tan / o.v.h); if (s.w > keep + .003) { const n = s.w - keep, up = turnBy(P.q, [0, 1, 0]), h = Math.hypot(up[0], up[2]) || 1, r = world(t, [o.v.at[0], o.v.at[1] + o.v.h / (t.scale ?? 1), o.v.at[2]], P); s.w = keep; pour(r[0] + up[0] / h * o.v.rx, r[1], r[2] + up[2] / h * o.v.rx, n, s.T, new Set([t.id]), [], s.k); if (n > .01 && now - (spilt.get(t.id) ?? -1e12) > 60e3) { spilt.set(t.id, now); host.tell("spill", t, `${t.name}裡的${water(s)}灑出來了`); } } }
      let Te = air, k = .5 + (s.w ? .3 : 0); const p = P.p;
      if (t.loose && p[1] < -.12 && host.wet?.(p)) { Te = 18; k = 40; wetIt(t, s); if (o.v) { s.w = o.v.cap - s.ice; } }
      else { const z = cold.find((z) => z.p.every((v, i) => Math.abs(v - p[i]) <= z.s[i])); if (z) { Te = z.T; k = 2; } const h = t.loose && hot.filter((h) => h.t !== t && Math.hypot(h.p[0] - p[0], h.p[2] - p[2]) < h.r && p[1] > h.p[1] - .35 && p[1] < h.p[1] + h.up).sort((a, b) => b.T * b.k - a.T * a.k)[0]; const pot = t.loose && !P.held && pots.find(([u, v, U]) => { if (u === t || v.cap <= (o.v?.cap ?? 0)) return false; const c = inside(u, v, p[0], p[2], U); return c && p[1] > c[1] - .04 && p[1] < c[1] + v.h; });
        if (pot) { const u = get(pot[0]); Te = u.T; k = u.w > .05 ? 6 : 3; if (u.w > .05) s.wet = Math.max(s.wet, .3); } else if (h) { Te = h.T; k = h.k; } }
      const C = o.kg * s.left * o.cp + s.w * WATER + s.ice * 2100; let T = s.T + (Te - s.T) * (1 - Math.exp(-k * dt / C));
      if (s.w > 0 && T > 100) { const e = Math.min(s.w, (T - 100) * C / EVAP); s.w -= e; T = 100; if (T0 < 100) host.tell("boil", t, `${t.name}裡的水在滾，冒出白煙`); if (s.w < .004) { s.w = 0; host.tell("dry", t, `${t.name}裡的水燒乾了`); } }
      if (s.w > 0 && T < 0) { const n = Math.min(s.w, -T * C / FUSE); s.w -= n; s.ice += n; T = s.w > .001 ? 0 : T; if (s.w <= .001 && n) { s.ice += s.w; s.w = 0; host.tell("freeze", t, `${t.name}裡的水整個變硬了，半透明、很冰`); } }
      if (s.ice > 0 && T > 0) { const n = Math.min(s.ice, T * C / FUSE); s.ice -= n; s.w += n; T = s.ice > 1e-4 ? 0 : T; if (s.ice <= 1e-4) { s.w += s.ice; s.ice = 0; host.tell("melt", t, `${t.name}裡的冰化成水了`); } }
      if (o.ice && T > 0) { const m = Math.min(o.kg * s.left, T * C / FUSE); s.left -= m / o.kg; T = 0; pour(p[0], p[1] + .01, p[2], m, 0, new Set([t.id])); if (s.left < .03) { gone(t, s); host.tell("melt", t, `${t.name}全部化成水了`); continue; } }
      if (s.wet > 0) { s.wet = Math.max(0, s.wet - dt / 400 - (T > 60 ? dt / 60 : 0)); if (!o.v && !s.fire) T = Math.min(T, 100); }
      const cook = o.food && host.mats()[mat(t)]?.cook; if (cook && T >= cook[0]) { s.c += dt; if (s.c >= cook[1]) { s.c = 0; s.m = cook[2]; host.tell("cook:" + cook[2], t, `${t.name}變了樣子：${host.mats()[cook[2]].seen ?? cook[2]}`); } }
      if (o.burn && !s.fire && !s.wet && T >= o.burn) { s.fire = 1; s.fuel = Math.max(20, Math.min(1800, o.kg * s.left * 500)); host.tell("burn", t, `${t.name}燒起來了`); }
      if (s.fire) { T = 620; if ((s.fuel -= dt) <= 0) { s.fire = 0; gone(t, s); host.tell("ash", t, `${t.name}燒完了，只剩一點灰`); continue; } }
      s.T = T; }
  }
  function gone(t, s) { s.gone = host.now?.() ?? Date.now(); s.w = 0; s.fire = 0; }
  const warm = (T) => T > 85 ? "很燙" : T > 55 ? "燙手" : T > 40 ? "熱熱的" : T > 30 ? "溫溫的" : T < 1 ? "冰的" : T < 12 ? "涼涼的" : "";
  return { step, pour, S, mat, of, get, world, upright,
    get list() { return alive(); }, isGone: (id) => !!S.get(id)?.gone,
    // 看得到的樣子。溫度要很明顯才看得出來
    seen(t) { const s = S.get(t.id), o = of(t); if (!s) return ""; const a = []; if (s.w + s.ice > .004 && o.v) { const f = (s.w + s.ice) / o.v.cap; a.push(`裡面有${s.ice > s.w ? "冰" : water(s)}${f > .85 ? "，滿滿的" : f > .65 ? "，七八分滿" : f > .4 ? "，大約一半" : "，一點點"}`); } if (s.w && s.T > 99) a.push("水在滾"); else if (s.w && s.T > 60) a.push("冒著煙"); if (s.fire) a.push("正在燒"); if (s.m) a.push(host.mats()[s.m]?.seen ?? s.m); if (s.left < .95) a.push(s.left > .6 ? "少了一塊" : s.left > .3 ? "剩一半左右" : "剩一點點"); if (s.wet > .3 && !s.w) a.push("濕濕的"); if (o.heat) a.push(s.on ? "發著熱" : "沒有熱"); if (o.flow) a.push(s.run ? "正在流水" : "沒有流水"); return a.join("，"); },
    touch(t) { return warm(S.get(t.id)?.T ?? t.temp ?? AIR); },
    burns(t) { const s = S.get(t.id), o = of(t); return !!s && (s.fire || s.T > 58 && !o.grip); },
    turn(t, k, on) { const s = get(t); s[k] = on; },
    // 手上的東西倒在某一點上方
    empty(t, x, y, z, most = Infinity) { const s = get(t), n = Math.min(s.w, most); if (n < .004) return null; s.w -= n; return { L: n, k: water(s), to: pour(x, y, z, n, s.T, new Set([t.id]), [], s.k) }; },
    dip(t, u) { const s = get(t), o = of(t); if (!o.v) { wetIt(t, s); return 0; } const room = o.v.cap - s.w - s.ice; let n = room, T = 18, k; if (u) { const q = get(u); n = Math.min(room, q.w); T = q.T; k = q.k; q.w -= n; } if (n > 0) mix(s, n, T, o.kg * o.cp, k); s.wet = 1; return n; },
    // 放進嘴裡
    mouth(t) { const s = get(t), o = of(t); if (s.fire || s.T > 62) return { hot: true }; if (o.v && s.w >= .01) { const n = Math.min(.22, s.w); s.w -= n; return { drink: n, T: s.T, k: water(s) }; } const m = mat(t), f = host.mats()[m]?.food; if (!f) return { none: true, ice: s.ice > 0 || o.ice }; const n = Math.min(.34, s.left); s.left -= n; s.bit = host.now?.() ?? Date.now(); const r = { ate: m, fill: f.fill * n, water: (f.water ?? 0) * n, taste: f.taste, T: s.T, end: s.left < .05, left: s.left }; if (r.end) gone(t, s); return r; },
    // 給畫面看的：只送有變的
    view() { const out = {}; for (const t of host.things()) { const s = S.get(t.id); if (!s) continue; const o = of(t), v = o.v && s.w + s.ice > .004 && !s.gone ? level(o.v, s.w + s.ice) : null, k = {}; if (v) k.w = [...v.map((n) => +n.toFixed(3)), s.ice > s.w ? 1 : 0]; if (v && s.k?.c) k.c = s.k.c; if (Math.abs(s.T - AIR) > 4) k.T = Math.round(s.T / 3) * 3; if (s.fire) k.fire = 1; if (s.m) k.m = s.m; if (s.left < .97) k.left = +s.left.toFixed(2); if (s.gone) k.gone = 1; if (o.heat) k.on = !!s.on; if (o.flow) k.run = !!s.run; if (Object.keys(k).length) out[t.id] = k; } return out; },
    save() { const o = {}; for (const [k, s] of S) { const a = {}; for (const n in s) if (n !== "dirty" && s[n] !== undefined) a[n] = typeof s[n] === "number" && n !== "gone" ? +s[n].toFixed(4) : s[n]; o[k] = a; } return o; } };
}
