// Device-local. Body metadata has no model path; disabled plugins never request GLBs.
const KEY = "uan-plugin-bodies";
export function pluginBodiesEnabled() {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function togglePluginBodies() {
  const next = !pluginBodiesEnabled();
  try {
    localStorage.setItem(KEY, next ? "on" : "off");
    if (pluginBodiesEnabled() !== next) return false;
  } catch { return false; }
  // Tear down the complete scene so pending model loads and private labels cannot persist.
  location.reload();
  return true;
}
export function useOverride(q, eyes) {
  // An older server has no source flag. In off mode fall back to native avatars.
  return !(q.same && eyes) && (q.pluginBody === false || eyes || pluginBodiesEnabled());
}
