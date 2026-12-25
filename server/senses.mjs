// 身體感覺到的環境：這裡幾度、淋到雨沒有、聞到什麼、聽到什麼、靠近熱的東西。
// 全部從世界現在真的樣子算出來（天氣、位置、材質的 smell、東西的溫度），不寫心情，也不叫誰做什麼。
const RAD = Math.PI / 180, clamp = (v) => Math.max(0, Math.min(1, v));
export const warmth = (T) => T < 6 ? "很冷" : T < 13 ? "冷冷的" : T < 19 ? "有點涼" : T < 27 ? "很舒服" : T < 31 ? "有點熱" : "很悶熱";
export const damp = (d) => d > .85 ? "全身都淋濕了" : d > .5 ? "衣服濕了，貼在身上" : d > .15 ? "頭髮和肩膀有點濕" : "";
export function createSenses(w) {
  const things = () => w.built.world?.built ?? [], mats = () => w.built.world?.mats ?? {}, info = new WeakMap(); let built = null, L = [], boxes = [];
  const load = () => { if (built === w.built) return; built = w.built; L = []; boxes = []; for (const t of things()) { const smell = t.parts?.map((q) => mats()[q.mat]?.smell).find(Boolean), boil = t.can.find((c) => c.do === "steam"), flow = t.can.some((c) => c.do === "flow"), heat = t.can.find((c) => c.do === "heat"); if (t.air) boxes.push(t); if (smell || boil || flow || heat || t.temp > 45) L.push(t); info.set(t, { smell, boil, flow, heat }); } };
  const spot = (t) => w.moved[t.id] ?? [t.at[0], t.at.length === 3 ? t.at[1] : w.ys?.[t.id] ?? 0, t.at.at(-1)];
  // 這樣東西裡面的空氣：air: {at, size, temp, under, sound}
  const room = (a) => { let r = null; for (const t of boxes) { const o = t.air, p = spot(t), c = Math.cos((t.turn ?? 0) * RAD), s = Math.sin((t.turn ?? 0) * RAD), dx = a[0] - p[0], dz = a.at(-1) - p[2], x = dx * c - dz * s, z = dx * s + dz * c, y = a.length === 3 ? a[1] - p[1] : 1, q = o.at ?? [0, 0, 0], v = o.size[0] * o.size[1] * o.size[2]; if (Math.abs(x - q[0]) < o.size[0] / 2 && Math.abs(z - q[2]) < o.size[2] / 2 && y > q[1] - .5 && y < q[1] + o.size[1] && (!r || v < r.v)) r = { v, t, ...o }; } return r; };
  function now(p, s) { load(); const a = s.at, x = a[0], z = a.at(-1), y = a.length === 3 ? a[1] : null, r = room(a), out = w.air?.temp, roof = s.roof !== false || !!r, /* 還不知道頭上有沒有屋頂（身體剛醒）就先不算淋雨 */ known = s.roof !== undefined, rain = w.air?.rain || 0, wind = roof ? 0 : w.air?.wind ?? 0; let T = r?.temp ?? out, near = null; const smells = new Map(), sounds = [];
    for (const t of L) { const i = info.get(t), S = w.matter?.S.get(t.id); if (S?.gone) continue; const q = spot(t), dy = y === null ? 0 : q[1] - y; if (Math.abs(dy) > 3) continue; const d = Math.hypot(q[0] - x, q[2] - z); if (d > 9) continue;
      const k = S?.fire ? 300 : i.boil ? 85 : S?.T ?? t.temp ?? 20;
      if (i.smell) { /* 熱的東西味道散得遠，冷的要靠很近；風大就散掉 */ const n = (k > 45 ? 1.6 : k < 12 ? .12 : .4) / (d * d + .5) / (1 + wind * .08); smells.set(i.smell, (smells.get(i.smell) ?? 0) + n); }
      if (i.boil && d < 3) sounds.push([d, "鍋子冒著蒸氣，咕嚕咕嚕地響"]); if (i.flow && S?.run && d < 7) sounds.push([d, "水嘩啦嘩啦地流"]); if (S?.fire && d < 5) sounds.push([d, "火劈劈啪啪地響"]);
      if ((i.boil || S?.fire || i.heat && S?.on) && d < 1.8 && (!near || d < near.d)) near = { d, t }; }
    for (const v of w.temple?.all?.() ?? []) { const n = v.sticks.length, t = n && w.temple.thing(v.id); if (!t) continue; const q = w.temple.spot(t, "censer"), d = Math.hypot(q[0] - x, q[2] - z); if (d < 12) smells.set("檀香的煙", n / (d + 1) * .8); }
    for (const v of w.songs?.all?.() ?? []) { const t = v.now && w.songs.thing(v.id); if (!t) continue; const q = w.songs.spot(t), d = Math.hypot(q[0] - x, q[2] - z); if (d < 22 && (y === null || Math.abs(q[1] - y) < 5)) sounds.push([d, `${d > 13 ? "遠遠的" : ""}有人在放「${String(v.now.title ?? "").slice(0, 40)}」這首歌`]); }
    if (rain && !r?.under) sounds.push([2, r ? rain > .8 ? "外面有雨聲" : "" : roof ? known ? "雨打在頭頂的屋頂上" : "" : rain > 4 ? "大雨嘩嘩地下" : "細細的雨聲"]); if (r?.sound) sounds.push([6, r.sound]);
    let m = 0; for (const q of w.folk()) if (q.id !== p.id && !w.people[q.id]?.away) { const b = w.people[q.id]?.at ?? q.at; if (Math.hypot(b[0] - x, b.at(-1) - z) < 14 && (y === null || b.length < 3 || Math.abs(b[1] - y) < 4)) m++; } for (const q of w.pages.values()) { const b = q.last?.at; if (b && Math.hypot(b[0] - x, b.at(-1) - z) < 14 && (y === null || b.length < 3 || Math.abs(b[1] - y) < 4)) m++; } if (m > 3) sounds.push([4, "旁邊好多人，鬧哄哄的"]);
    const wet = s.damp ?? 0; if (Number.isFinite(T)) { T -= wet * 4 + (wind > 2.5 && T < 26 ? Math.min(4, wind * .4) : 0); if (near) T += 5 * (1 - near.d / 2.4); }
    return { r, roof, out, rain, T, near, wet, smells: [...smells].filter(([, n]) => n > .07).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k), sounds: [...new Set(sounds.sort((a, b) => a[0] - b[0]).map((v) => v[1]).filter(Boolean))].slice(0, 3) }; }
  return { now, ofRoom: (s) => { load(); return s?.at ? room(s.at) : null; },
    say(p, s) { const n = now(p, s), a = []; if (Number.isFinite(n.T)) a.push(`身上${warmth(n.T)}`); if (n.wet > .15) a.push(damp(n.wet)); if (n.near) a.push(`${n.near.t.name}的熱氣撲過來`); if (n.smells.length) a.push("聞到" + n.smells.join("，還有")); if (n.sounds.length) a.push("聽到" + n.sounds.join("、")); return a.length ? `你感覺到：${a.join("；")}。` : ""; },
    // 淋雨會慢慢濕，進到裡面會慢慢乾。變了才說一次，同一種味道十分鐘內不重複
    step(dt, tell) { const n_ = Date.now(); for (const p of w.folk()) { const s = w.people[p.id]; if (!s?.at || s.away) continue; if (s.seen && n_ - s.seen > 600000) continue; const n = now(p, s), was = s.damp ?? 0, open = !n.roof && !(s.at[1] < -.3); s.damp = clamp(was + dt * (s.at.length === 3 && s.at[1] < -.3 ? 1 : open && n.rain ? .0012 + n.rain * .0035 : -(n.near ? 1 / 180 : 1 / 600))); const L = s.felt ??= { smell: {}, rain: 0, warm: "" };
      const say = (t) => tell(p, t); if (open && n.rain && !L.out && n_ - L.rain > 300000) { L.rain = n_; say(n.rain > 4 ? "大大的雨點打在頭上和肩膀上，涼涼的" : "細細的雨落在頭髮和臉上，涼涼的"); } L.out = open && !!n.rain;
      if (damp(s.damp) !== damp(was) && s.damp > was) say(damp(s.damp)); if (was > .15 && s.damp <= .15) say("身上乾了");
      for (const k of n.smells) if (n_ - (L.smell[k] ?? 0) > 600000) { say("聞到" + k); } for (const k of n.smells) L.smell[k] = n_; if (Object.keys(L.smell).length > 40) L.smell = {};
      const T = n.r?.temp ?? (n.roof ? null : n.out), h = Number.isFinite(T) ? warmth(T) : ""; if (h && L.warm && h !== L.warm && n_ - (L.at ?? 0) > 60000) { L.at = n_; say(`這裡的空氣${h}`); } if (h) L.warm = h; } } }; }
