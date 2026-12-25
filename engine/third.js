// 第三人稱視角：鏡頭跟在身後，可以繞著自己的角色轉；角色朝走的方向轉身。
// 只在畫圖那一刻把鏡頭移到身後，畫完放回眼睛。所以拿東西、碰東西、說話的對象都照原本的眼睛和方向算。
import * as T from "three";
const KEY = "uan-third", wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function createThird({ me, clear, ground, can, holding }) {
  let on = false, far = 3.2, d = 0, face = null, inside = 0; try { on = localStorage.getItem(KEY) === "1"; } catch {}
  const p0 = new T.Vector3(), q0 = new T.Quaternion(), dir = new T.Vector3(), side = new T.Vector3(), pivot = new T.Vector3(), way = new T.Vector3();
  const live = () => on && can();
  return {
    get on() { return on; }, get live() { return live(); }, get face() { return face ?? 0; }, get near() { return d < .75; }, get d() { return d; },
    toggle() { on = !on; d = 0; face = null; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch {} return on; },
    wheel(v) { far = Math.min(8, Math.max(1.4, far * Math.exp(v * .001))); },
    // 角色面向：坐著照椅子，拿著東西照看的方向，走路照走的方向，站著不動就維持原樣
    step(dt, yaw) {
      if (!live()) { d = 0; face = null; return; } face ??= yaw;
      const v = Math.hypot(me.v.x, me.v.z), want = me.seat ? me.seat.turn ?? yaw : holding() ? yaw : v > .25 ? Math.atan2(me.v.x, me.v.z) : face;
      face = wrap(face + wrap(want - face) * Math.min(1, dt * 11));
    },
    // 移到身後。回傳的函式把鏡頭放回去
    push(cam, dt = 0) {
      if (!live() || inside) return () => {}; inside++; p0.copy(cam.position); q0.copy(cam.quaternion);
      cam.getWorldDirection(dir); side.set(1, 0, 0).applyQuaternion(cam.quaternion); pivot.copy(p0); pivot.y += .3;
      way.copy(dir).negate().addScaledVector(side, .1).normalize(); let max = Math.max(.3, clear(pivot, way, far + .2) - .2);
      const floor = ground(p0) + .22; if (way.y < -.01) max = Math.min(max, Math.max(.3, (pivot.y - floor) / -way.y));
      if (dt) d = Math.min(max, d + (Math.min(max, far) - d) * (1 - Math.exp(-dt * 6))); else d = Math.min(d, max);
      cam.position.copy(pivot).addScaledVector(way, Math.min(d, far)); cam.updateMatrixWorld(true);
      return () => { inside--; cam.position.copy(p0); cam.quaternion.copy(q0); cam.updateMatrixWorld(true); };
    },
  };
}
