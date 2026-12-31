// 沙漏的樣子和選單。只出現在主人的畫面。這個檔案要自己一份寫完，不能 import 別的檔案；three.js 從 T 拿。
export default ({ T, scene, me, yaw, keep, api, hush, ground }) => {
  const G = new T.Group(), H = .15, R = .075;
  const glass = new T.MeshStandardMaterial({ color: 0xcfe8ee, transparent: true, opacity: .16, roughness: .1, depthWrite: false });
  const wood = new T.MeshStandardMaterial({ color: 0x7a5233, roughness: .7 }), sand = new T.MeshStandardMaterial({ color: 0xe6c27a, roughness: 1 });
  const add = (geo, mat, y, up = 1) => { const m = new T.Mesh(geo, mat); m.position.y = y; m.scale.y = up; m.layers.enable(1); m.castShadow = mat !== glass; G.add(m); return m; };
  for (const y of [.01, H * 2 + .03]) add(new T.CylinderGeometry(R * 1.25, R * 1.25, .02, 28), wood, y);
  for (const a of [0, 1, 2]) { const p = add(new T.CylinderGeometry(.006, .006, H * 2, 8), wood, H + .02); p.position.x = Math.cos(a * 2.094) * R * 1.12; p.position.z = Math.sin(a * 2.094) * R * 1.12; }
  const cone = new T.ConeGeometry(R, H, 28, 1, true); cone.translate(0, -H / 2, 0);         // 尖端在原點
  add(cone, glass, H + .02); add(cone, glass, H + .02, -1);
  const fill = new T.ConeGeometry(R * .93, H * .96, 28); fill.translate(0, -H * .48, 0);
  const top = add(fill, sand, H + .02, -1), heap = new T.ConeGeometry(R * .93, H * .8, 28); heap.translate(0, H * .4, 0);
  const low = add(heap, sand, .021), stream = add(new T.CylinderGeometry(.0018, .0018, H, 6), sand, H / 2 + .02);
  const BASE = .72; for (const m of G.children) m.position.y += BASE;                             // 放在小木架上，站著就看得到
  add(new T.CylinderGeometry(.14, .14, .03, 28), wood, BASE - .015); for (const a of [0, 1, 2]) { const p = add(new T.CylinderGeometry(.013, .013, BASE - .03, 8), wood, (BASE - .03) / 2); p.position.x = Math.cos(a * 2.094) * .1; p.position.z = Math.sin(a * 2.094) * .1; }
  scene.add(G);

  let s = { start: 0, end: 0, what: "" }, skew = 0, last = -1;
  const left = () => Math.max(0, s.end - Date.now() - skew);
  const take = (d) => { if (!d || !Number.isFinite(d.end)) return; s = d; skew = (d.now ?? Date.now()) - Date.now(); last = -1; if (d.done) hush(`沙漏漏完了${d.what ? "：" + d.what : ""}`); };
  const ask = async (o) => { const r = await api(o); if (r?.state) take(r.state); hush(r?.text ?? "沙漏沒有回應"); };
  const place = (at) => { G.position.set(...at); };
  const front = () => { const a = yaw?.() ?? 0, x = me.p.x + Math.sin(a) * 1.6, z = me.p.z + Math.cos(a) * 1.6; return [x, ground(x, z, me.p.y) ?? 0, z]; };
  const load = async () => { let k = {}; try { k = await keep.get(); } catch { /* 還沒存過 */ } place(Array.isArray(k.at) && k.at.length === 3 && k.at.every(Number.isFinite) ? k.at : front()); };
  setTimeout(load, 1500);                                                                          // 剛載入時主人還沒走到門口，等一下再擺

  const clock = () => { const n = Math.ceil(left() / 1000); return n ? `還剩 ${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : "現在停著"; };
  return {
    on: take, kept: load,
    step() {
      const f = s.end > s.start ? left() / (s.end - s.start) : 0, q = Math.round(f * 400);
      if (q === last) return; last = q;
      const u = Math.cbrt(Math.max(f, 1e-6)), v = Math.cbrt(Math.max(1 - f, 1e-6));       // 體積照時間變，高度是立方根
      top.visible = f > 0; top.scale.set(u, -u, u); low.scale.set(1, Math.max(.02, v * v), 1); stream.visible = f > 0;
    },
    spots: () => [{ at: G.position.clone().setY(G.position.y + BASE + H), say: left() ? `看沙漏（${clock()}）` : "把沙漏翻過來（25 分鐘）", fn: () => left() ? hush(clock()) : ask({ do: "turn", minutes: 25 }) }],
    menu: () => [{ t: "沙漏", s: clock, items: () => [
      ...[5, 15, 25, 50].map((m) => ({ t: `${m} 分鐘`, s: "翻過來重新計時", fn: () => ask({ do: "turn", minutes: m }) })),
      { t: "停下來", s: clock, fn: () => ask({ do: "stop" }) },
      { t: "放到我面前", s: "記住這個位置", fn: async () => { const at = front(); place(at); try { await keep.set({ at }); hush("沙漏放好了"); } catch { hush("位置沒有存起來"); } } },
    ] }],
  };
};
