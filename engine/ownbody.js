// 用自己的人物：選一個有骨架的 .glb 或 .vrm 就穿上。檔案只存在這個瀏覽器，不會送出去；別人看到的還是原本的人物。
import * as T from "three"; import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"; import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js"; import { mine as store } from "./media.js"; import { glbInfo } from "./glbinfo.js"; import { lang } from "./i18n.js"; import { TRIPO_JA } from "./aiword.js";
export const TAB = "自己的人物";
const PROMPT = `請幫我做一個能走動的 3D 人物，我要在「UAN World 萬境」裡穿上它。

1. 先問我想要什麼樣子，或跟我要一張全身圖。不要照著真實的人或別人有版權的角色做。
2. 用我自己的 Tripo 帳號（或類似的服務）產生：一個人形、全身、站直、雙手向兩側張開、手指分開、不拿東西、沒有底座。五萬面以下，貼圖 2048 以下。
3. 綁骨架：類型選人形（biped），骨架格式選 Mixamo，輸出 GLB。用 Tripo API 的話，先做 rig-check，再用 rig_type=biped、spec=mixamo、out_format=glb。參數以官方文件為準：https://developers.tripo3d.ai/en/docs/animations-rig
4. 這些會用掉點數或錢。每一步先告訴我要花多少，我答應才做。
5. API 金鑰只放在我電腦的環境變數，不要叫我貼在對話裡，也不要寫進檔案。
6. 做好後檢查：是 .glb、60 MB 以下、裡面有骨架（skin）、骨頭有 Hips、Head、LeftArm、LeftUpLeg 這類名字。
7. 存在我的電腦，告訴我檔案在哪裡，還有這個人物的授權（能不能公開、要不要註明來源）。不要上傳到別的地方。

我會自己到萬境按「選單 → 我 → 用自己的人物」選這個檔案。`;
const PROMPT_EN = `Please make me a 3D character that can walk, so I can wear it in UAN World.

1. First ask what I want it to look like, or ask me for a full-body picture. Do not copy a real person or a character someone else owns.
2. With my own Tripo account (or a similar service), make one humanoid: full body, standing straight, arms out to the sides, fingers apart, holding nothing, no base. Under 50,000 faces, textures 2048 or smaller.
3. Rig it: type biped, skeleton format Mixamo, output GLB. With the Tripo API, run rig-check first, then rig_type=biped, spec=mixamo, out_format=glb. Follow the official docs: https://developers.tripo3d.ai/en/docs/animations-rig
4. This uses credits or money. Before each step tell me what it costs, and wait for my yes.
5. Keep the API key in an environment variable on my computer. Do not ask me to paste it in the chat and do not write it to a file.
6. Then check: it is a .glb, under 60 MB, it has a skeleton (skin), and bones named like Hips, Head, LeftArm, LeftUpLeg.
7. Save it on my computer, tell me where it is, and tell me its licence (can it be public, does it need credit). Do not upload it anywhere else.

I will choose the file myself in UAN World: Menu → Me → Use my own character.`;
export const prompt = () => lang === "en" ? PROMPT_EN : lang === "ja" ? TRIPO_JA : PROMPT;
const loader = () => new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(new URL("./vendor/draco/", import.meta.url).href));
const maps = (m) => Object.values(m).filter((v) => v?.isTexture);
export async function read(file, low) { const buf = await file.arrayBuffer(), info = glbInfo(buf); const g = await loader().parseAsync(buf, ""); const max = low ? 1024 : 2048, done = new Set(); g.scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) for (const t of maps(m)) { const i = t.image; if (done.has(t) || !i || Math.max(i.width, i.height) <= max) continue; done.add(t); const k = max / Math.max(i.width, i.height), c = document.createElement("canvas"); c.width = Math.max(1, i.width * k | 0); c.height = Math.max(1, i.height * k | 0); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); i.close?.(); t.image = c; t.needsUpdate = true; } }); return { scene: g.scene, json: g.parser.json, info }; }
export function free(scene) { scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); o.skeleton?.dispose(); for (const m of [].concat(o.material)) { for (const t of maps(m)) { t.image?.close?.(); t.dispose(); } m.dispose(); } }); }
// 第一人稱：自己的頭不能擋住眼睛。多做一份沒有頭的給自己看，完整的留給鏡子
export function firstPerson(av) { const head = new Set(); av.bones.head.traverse((o) => head.add(o)); const L = []; av.model.traverse((o) => { if (o.isMesh) L.push(o); }); for (const m of L) { m.name = "skin"; if (!m.isSkinnedMesh) continue; const g = m.geometry, I = g.attributes.skinIndex, W = g.attributes.skinWeight, idx = g.index, n = idx ? idx.count : g.attributes.position.count, at = (i) => idx ? idx.getX(i) : i, H = m.skeleton.bones.map((b) => head.has(b)), hot = new Uint8Array(g.attributes.position.count); for (let v = 0; v < hot.length; v++) { let s = 0; for (let k = 0; k < 4; k++) if (H[I.getComponent(v, k)]) s += W.getComponent(v, k); hot[v] = s > .3 ? 1 : 0; } const one = (a, b) => { const out = []; for (let i = a; i < b; i += 3) { const x = at(i), y = at(i + 1), z = at(i + 2); if (!(hot[x] || hot[y] || hot[z])) out.push(x, y, z); } return out; }; const c = new T.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.morphAttributes = g.morphAttributes; c.morphTargetsRelative = g.morphTargetsRelative; if (g.groups.length) { const all = []; for (const q of g.groups) { const o = one(q.start, Math.min(n, q.start + q.count)); c.addGroup(all.length, o.length, q.materialIndex); for (const i of o) all.push(i); } c.setIndex(all); } else c.setIndex(one(0, n)); const s = new T.SkinnedMesh(c, m.material); s.name = "手腳"; s.bind(m.skeleton, m.bindMatrix); s.position.copy(m.position); s.quaternion.copy(m.quaternion); s.scale.copy(m.scale); s.frustumCulled = false; s.castShadow = false; s.receiveShadow = true; s.layers.set(4); m.parent.add(s); } }
export function createOwnBody({ people, low, hush }) { const have = new Map(), key = (o) => "body:" + (o.id === "me" ? "me" : "ai:" + o.name), rec = async (o) => { const k = key(o); if (!have.has(k)) have.set(k, await store.get(k) ?? null); return have.get(k); }, save = async (o, r) => { have.set(key(o), r); try { r ? await store.put(key(o), r) : await store.del(key(o)); return true; } catch { return false; } };
  const put = (o, r) => people.mine(o.id, { name: o.id === "me" ? undefined : o.name, fit: r.h, get: () => read(r.file, low), first: o.id === "me" });
  return { state: (o) => have.get(key(o)) ?? null, worn: (id) => !!people.all.get(id)?.av?.own, peek(id, on) { const a = people.all.get(id)?.av; if (a?.own) a.show(on); },
    // 進門或 AI 來的時候，把上次穿的穿回去
    async back(o) { const r = await rec(o); if (!r?.on) return; const x = await put(o, r); if (x) hush(`${o.id === "me" ? "你" : o.name}的人物穿不上：${x.message}`); },
    async wear(o, file) { const r = { file, name: String(file.name ?? "").slice(0, 80), h: 1.65, on: true }; const info = glbInfo(await file.arrayBuffer()); /* 先檢查，不合的不動原本的樣子 */ const was = await rec(o); const x = await put(o, r); if (x) { if (was?.on) await put(o, was); else people.bare(o.id); throw x; } const ok = await save(o, r); return { info, kept: ok }; },
    async on(o, v) { const r = await rec(o); if (!r) return; r.on = v; if (v) { const x = await put(o, r); if (x) throw x; } else people.bare(o.id); await save(o, r); },
    async drop(o) { people.bare(o.id); await save(o, null); },
    size(o, h, done) { const r = have.get(key(o)); if (!r) return; r.h = h; people.all.get(o.id)?.av?.size(h); if (done) save(o, r); } }; }
