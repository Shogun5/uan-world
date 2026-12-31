// Check the rigid body, not just the hand animation, before releasing on a table.
export function overSupport(body, target) {
  if (!body) return false;
  const p = body.translation(), v = body.linvel(), q = body.rotation();
  return Math.hypot(p.x-target.x,p.z-target.z) <= .03 &&
    p.y >= target.y-.035 && p.y <= target.y+.12 &&
    Math.hypot(v.x,v.y,v.z) < .18 && 1-2*(q.x*q.x+q.z*q.z) > .97;
}
export function placementResult(p, target) {
  if (!p) return "放手了，還不能確認落點";
  if (p.y < target.y-.1) return "放手後掉下去了";
  return Math.hypot(p.x-target.x,p.z-target.z)<.06 && p.y<target.y+.06
    ? "放好了，在桌面上" : "放手後偏離了原本的位置";
}
