import { createHeight } from '../engine/height.js';

const terrain = new WeakMap();

export function waterContact(w, at, wasWet = false) {
  if (!Array.isArray(at) || at.length !== 3 || !at.every(Number.isFinite)) return false;
  const world = w.built?.world, land = world?.land;
  if (!land || land.base !== 'lake' && !land.waters?.length) return false;
  let height = terrain.get(world);
  if (!height) {
    try { height = createHeight({ ...world, lake: land.base === 'lake' }); }
    catch { return false; }
    terrain.set(world, height);
  }
  if (height.onDock(at[0], at[2])) return false;
  const floor = height.H(at[0], at[2]);
  return floor < (wasWet ? .12 : -.12) && at[1] < (wasWet ? .2 : .08);
}

// 水邊只停一次。下一次明確選擇水中的目的地就能繼續，退回乾地後才重新觸發。
export function waterStep(w, id, body, at, arrived) {
  const wet = waterContact(w, at, body.waterWet === true);
  if (!wet) { body.waterWet = false; return false; }
  if (body.waterWet) return false;
  body.waterWet = true;
  const message = '腳碰到水，先停在這裡。你可以再指定水中的目的地繼續下水，或改走乾地。';
  const moving = !!body.going && !!body.goN, waiting = typeof body.done === 'function';
  if (moving) {
    w.send({ type: 'people', id, halt: 1 });
    arrived(w, id, body.goN, message);
  }
  if (!waiting) w.hear({ kind: 'sense', to: id, text: message });
  return true;
}
