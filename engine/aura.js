// 把 AI 的氣場畫出來給人看：網址加 &aura=1。平常不畫。
import * as T from "three"; import { FIELD, sight } from "./field.js";
export function createAura(scene) {
  const all = new Map(), W = FIELD.wide * Math.PI / 180, Z = new T.Vector3(0, 0, 1), dir = new T.Vector3(), want = new T.Quaternion();
  const mat = (color, opacity, wire) => new T.MeshBasicMaterial({ color, transparent: true, opacity, side: T.DoubleSide, depthWrite: false, fog: false, wireframe: !!wire });
  // 眼睛往前張開的氣泡：尖端在眼睛，前面是圓的
  const bubble = () => { const P = [], N = 14; for (let i = 0; i <= N; i++) P.push(new T.Vector2(Math.sin(W * (1 - i / N)) * FIELD.far, Math.cos(W * (1 - i / N)) * FIELD.far)); return new T.LatheGeometry([new T.Vector2(.001, 0), ...P], 28).rotateX(Math.PI / 2); };
  const make = () => { const g = new T.Group(), v = new T.Group(), geo = bubble(); for (const m of [mat("#8a6a30", .07), mat("#8a6a30", .05, 1)]) { const o = new T.Mesh(geo, m); o.renderOrder = 6; o.frustumCulled = false; v.add(o); }
    scene.add(g, v); return { g, v }; };
  return (e, dt) => { let o = all.get(e); if (!o) { all.set(e, o = make()); o.g.userData.e = e; } const p = e.P.root.position, y = e.P.st.floor, s = sight([p.x, y, p.z], e.P.root.rotation.y * 180 / Math.PI, e.srv && e.fix?.[5] || null); o.g.visible = o.v.visible = e.P.root.visible; o.g.position.set(p.x, y, p.z); o.v.position.set(...s.e); want.setFromUnitVectors(Z, dir.set(...s.d)); o.v.quaternion.slerp(want, Math.min(1, dt * 4)); };
}
