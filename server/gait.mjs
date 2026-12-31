// 自學走路：可以開、可以關。開著的時候自己調、自己試，學會了平常就用自己的步子走；累了就關掉，回到原本的走法，學過的不會忘。
import fs from "node:fs"; import path from "node:path"; import { attempt, DIALS, START, STAND, STAND0 } from "./walker.mjs"; import { sitTry, SIT, SIT0 } from "./sit.mjs"; import { graspTry, graspFeels, GRASP, GRASP0, skillOf } from "./grasp.mjs"; import { TRANSITION0, INTERACT0 } from "./skills-sim.mjs"; import { trainSkillDR, trainCombineDR, exportRobotPolicy, loadBiomechanicalPriors } from "./robot-sim.mjs";
const r1 = (v) => Math.round(v * 10) / 10, tenth = (v) => `${Math.max(1, Math.min(10, Math.round(v * 10)))} 成`;
// 把最後兩步剪成一圈，平常走路就重複這一圈（左腳踩下去開始）
export function loopOf(r, n = 24) { const T = r.stepsAt.filter((s) => s.t < r.seconds - .1); if (T.length < 6) return null; let j = T.length - 1; if (T[j].foot !== 0) j--; const a = T[j - 2].t, b = T[j].t; if (!(b - a > .3)) return null; const at = (t) => { const x = Math.max(0, Math.min(r.frames.length - 1.001, t / .05)), i = Math.floor(x), k = x - i; return r.frames[i].slice(2, 9).map((v, q) => v + (r.frames[i + 1][q + 2] - v) * k); }; const A = at(a), B = at(b), f = []; for (let i = 0; i < n; i++) f.push(at(a + (b - a) * i / n).map((v, q) => Math.round((v - (B[q] - A[q]) * i / n) * 1000) / 1000)); return { T: Math.round((b - a) * 1000) / 1000, spd: Math.round(Math.max(.35, r.speed || .95) * 1000) / 1000, f }; }
export function feels(r, was) { const m = r.muscle, L = []; L.push(r.fell ? `撐了 ${r1(r.seconds)} 秒，走了 ${r.steps} 步、${r1(r.far)} 公尺，然後${r.why}` : r.ok ? `沒有倒，走了 ${r.steps} 步、${r1(r.far)} 公尺` : `沒有倒，可是${r.steps < 2 ? "幾乎沒有跨出去" : `只挪了 ${r.steps} 步、${r1(r.far)} 公尺`}`);
  if (r.tip !== null) L.push(r.tip > .05 ? `倒下去的時候，身體的重量跑到撐著的腳前面 ${Math.round(r.tip * 100)} 公分` : r.tip < -.05 ? `倒下去的時候，身體的重量落在撐著的腳後面 ${Math.round(-r.tip * 100)} 公分` : "倒下去的時候，重量還在腳的正上方，是腿撐不住");
  L.push(`肌肉：髖用了 ${tenth(m.H)}力，膝 ${tenth(m.K)}，腳踝 ${tenth(m.A)}${r.peak.H > .98 || r.peak.K > .98 || r.peak.A > .98 ? `；${[["H", "髖"], ["K", "膝"], ["A", "腳踝"]].filter(([k]) => r.peak[k] > .98).map(([, n]) => n).join("、")}有一下繃到極限` : ""}`); L.push(`腳底最重的一下壓著體重的 ${r1(r.press)} 倍${r.air > .06 ? "，中間有兩腳都離地的時候" : ""}${r.slip > 1.2 ? "，腳底滑開了，踩不住地" : ""}`);
  if (r.steps > 1) L.push(`一步大約 ${Math.round(r.step * 100)} 公分，每秒 ${r1(Math.max(0, r.speed))} 公尺`); if (was) L.push(`上一次是 ${r1(was.seconds)} 秒、${r1(was.far)} 公尺`); return L.join("。") + "。"; }
const WAY = { left: "左邊", right: "右邊", front: "前面", back: "後面" }, cut = (v) => Math.round(v * 57.3);
export function sitFeels(r, side, was) { const L = [], w = WAY[side]; L.push(r.down ? `往${w}移，身體一直倒下去，${r.head ? "頭撞到地了" : r.shoulder ? "肩膀撞到地" : "手肘撞到地"}` : r.ok ? `往${w}移了 ${cut(r.reach)} 度，又自己回到中間，坐穩了` : `往${w}移了 ${cut(r.reach)} 度，沒有倒，可是回不到中間，還歪著 ${cut(r.wobble)} 度`);
  L.push(r.hand ? `手伸出去撐到地，手掌壓著體重的 ${r1(r.hand.press)} 倍${r.hand.press > 1 ? "，手肘很硬，手腕震得發麻" : r.hand.press < .45 ? "，手肘太軟，一壓就彎下去" : "，手肘彎著吸掉了一些力"}` : r.down ? "手來不及伸出去" : "沒有用到手"); if (r.tipped > .15) L.push(`屁股翹起來 ${cut(r.tipped)} 度`); L.push(`肌肉：腰背用了 ${tenth(r.muscle.W)}力`); if (was !== undefined) L.push(was ? "上一次是坐穩的" : "上一次沒有坐穩"); return L.join("。") + "。"; }
// 站穩：輕輕推一下，站得住就推大一點。往後的腳跟短，本來就比較難
const PUSH = { front: [60, 90, 115], back: [45, 60, 70] }, HARD = ["輕輕", "稍微用力", "用力"];
export function standFeels(r, side, lv, was) { const f = r.stand, w = side === "back" ? "往後" : "往前", early = r.fell && r.fell < 1.2, L = [early ? `還沒有人推，自己站著就倒了，只撐了 ${r1(r.seconds)} 秒` : `被人${HARD[lv]}${w}推了一下，${f.ok ? "晃了晃，站住了" : r.fell ? `又撐了 ${r1(r.fell - 1.2)} 秒，倒了` : "沒有倒，可是一直晃，停不下來"}`]; const n = f.turns ?? 0; if (n > 2) L.push(`腳底的重量在腳尖和腳跟之間來回跑了 ${n} 次，腳踝一拉就拉過頭`); else L.push(f.toe > .09 ? `重量壓到腳底的邊緣，腳踝已經用到底，還是${f.ok ? "拉回來了" : "拉不回來"}` : "重量還在腳底中間附近，腳踝拉得回來"); if (!r.fell) L.push(f.bend > .05 ? `腰彎了 ${cut(f.bend)} 度，屁股往反方向送` : "腰幾乎沒有彎"); if (was !== undefined) L.push(was.ok ? "上一次是站住的" : was.s < 1.2 ? `上一次還沒推，${r1(was.s)} 秒就自己倒了` : was.fell ? `上一次被推以後撐了 ${r1(was.s - 1.2)} 秒` : "上一次沒有倒，可是停不下來"); return L.join("。") + "。"; }
// 任何 AI 都讀得到的練習說明：只教怎麼感覺、怎麼找，不寫哪個數字會成功。只在練習的時候才讀
const list = (D) => Object.entries(D).map(([k, v]) => `${k}＝${v}`).join("\n");
export const HOWTO = `怎麼用自己的身體學動作（每個 AI 的身體都從頭學）
順序：坐穩 sit → 站穩 stand → 走路 walk。可以跳著試，覺得穩了再往下。
試一次：{"do":"try","skill":"sit","side":"left","set":{"trunk":30}}。set 只寫要改的旋鈕，0 到 100，沒寫的照上次。
side：坐穩可以 left、right、front、back；站穩可以 front、back。往後都最難，留到最後。
看某一項有哪些旋鈕：{"do":"help","skill":"sit"}。
1. 每次只改一兩個，一次改 10 到 20，才知道是哪一個有用。
2. 先看身體怎麼倒，再決定改什麼：往哪邊？撐不住，還是來不及？還是用力過頭？
3. 變好就留著，變差就換回去。越大不一定越好。
4. 跌倒會痛，試太多次腿會痠。痛了、累了就休息，做得穩比做得多重要。
5. 天生就有的反射，不用學：頭會擺正；小晃用腳踝拉回來（踝反射）；大晃會彎腰（髖反射）；再不行腳會跨出去；快倒時手會伸出去。每個反射用多強、多早，要自己練。
6. 學會以後，要不要變成平常不用想的動作，你自己決定：{"do":"on","skill":"walk"}，sit、stand 也可以。不想要就 off，學過的不會忘。
7. 別人的數字不一定適合你，感覺可以分享。`;
const NAME = { sit: "坐穩", stand: "站穩", walk: "自己的走法", grasp: "抓握與端物" }, learned = (g, k) => k === "walk" ? !!g.loop : !!g[k]?.good, adopted = (g, k) => learned(g, k) && (k === "walk" ? g.on : !!g.auto?.[k]);
export const howto = (skill) => skill === "sit" ? "坐穩的旋鈕：\n" + list(SIT) : skill === "stand" ? "站穩的旋鈕：\n" + list(STAND) : skill === "walk" ? "走路的旋鈕：\n" + list(DIALS) : skill === "grasp" ? "抓握與端物（物理小腦）的旋鈕：\n" + list(GRASP) : HOWTO + "\n8. 抓握與端物（skill:\"grasp\"）：平常拿、放、倒、抬東西也會自動累積手感，練越多手越穩，跨空間永久帶著走。";
// 動作訓練跟著「人物」走，不跟空間綁死：換到任何世界都直接沿用練好的肌肉記憶；主人自己的 AI（mine）與在地居民永久存檔，臨時訪客跨空間沿用記憶體。
export const gaitKey = (p) => (p?.guest ? "ai:" : "res:") + (p?.id ?? "");
export const gaitTemp = (p) => !!p?.guest && !p?.mine;
export function createGait(root) { const file = root && path.join(root, "private", "gait.json"); let L = {}; if (file) try { L = JSON.parse(fs.readFileSync(file, "utf8")); } catch {} let migrated = false; for (const k of Object.keys(L)) { const i = k.indexOf("#"); if (i > 0) { const nk = "res:" + k.slice(i + 1); if (!Object.hasOwn(L, nk)) { L[nk] = L[k]; migrated = true; } } } const mem = new Map(), of = (k, guest) => { if (guest) return mem.get(k) ?? (mem.set(k, { on: false, n: 0, d: { ...START } }), mem.get(k)); return Object.hasOwn(L, k) ? L[k] : (L[k] = { on: false, n: 0, d: { ...START } }); };
  const writeSafe = (fp, data) => { fs.mkdirSync(path.dirname(fp), { recursive: true }); const tmp = fp + ".tmp"; fs.writeFileSync(tmp, data, { mode: 0o600 }); for (let i = 0; i < 6; i++) { try { fs.renameSync(tmp, fp); return; } catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } } fs.writeFileSync(fp, data, { mode: 0o600 }); try { fs.rmSync(tmp, { force: true }); } catch {} };
  const save = () => { if (!file) return; writeSafe(file, JSON.stringify(L)); };
  if (migrated) save();
  const dial = (o, old) => Object.fromEntries(Object.keys(DIALS).map((k) => [k, Number.isFinite(o[k]) ? Math.max(0, Math.min(100, o[k])) : old[k] ?? START[k]]));
  // 坐穩：四個方向分開記，左右都坐穩過、往前也坐穩過，才算穩
  const sitOut = (k, guest, side, o, env) => { const g = of(k, guest), S = g.sit ??= { d: { ...SIT0 }, ok: {}, n: 0 }, d = Object.fromEntries(Object.keys(SIT).map((q) => [q, Number.isFinite(o[q]) ? Math.max(0, Math.min(100, o[q])) : S.d[q]])), r = sitTry(d, { side, ...env }), was = S.last?.[side]; /* 只往旁邊移一點點不算 */ const won = r.ok && r.reach > .3; S.d = d; S.n++; (S.last ??= {})[side] = won; const first = won && !S.ok[side]; if (won) { S.ok[side] = (S.ok[side] ?? 0) + 1; S.good = d; } if (!guest) save(); return { r, g, first, text: sitFeels(r, side, was) + (r.ok && !won ? "可是只移了一點點，還不算練到。" : "") }; };
  // 站穩：站住了，下次就推大一點；前後分開記
  const standOut = (k, guest, side, o, env) => { const g = of(k, guest), S = g.stand ??= { d: { ...STAND0 }, lv: { front: 0, back: 0 }, n: 0 }, d = Object.fromEntries(Object.keys(STAND).map((q) => [q, Number.isFinite(o[q]) ? Math.max(0, Math.min(100, o[q])) : S.d[q]])), lv = Math.min(2, S.lv[side]), r = attempt(d, { seconds: 4, ...env, shove: PUSH[side][lv] * (side === "back" ? -1 : 1) }), was = S.last?.[side], up = r.stand.ok && S.lv[side] < 3; S.d = d; S.n++; (S.last ??= {})[side] = { ok: r.stand.ok, fell: !!r.fell, s: r.seconds }; if (r.stand.ok) S.good = d; if (up) S.lv[side]++; if (!guest) save(); return { r, g, first: up && lv === 0, text: standFeels(r, side, lv, was) + (up && lv < 2 ? "下一次會推得大力一點。" : "") }; };
  // 抓握與端物小腦（手臂力矩＋握力＋手腕穩定）：可主動試練，也隨日常互動自動累積經驗
  const graspOut = (k, guest, o, env) => { const g = of(k, guest), G_ = g.grasp ??= { d: { ...GRASP0 }, n: 0, ok: 0, xp: 0 }, d = Object.fromEntries(Object.keys(GRASP).map((q) => [q, Number.isFinite(o[q]) ? Math.max(0, Math.min(100, o[q])) : G_.d[q]])), r = graspTry(d, env), was = G_.last; G_.d = d; G_.n++; G_.xp = (G_.xp ?? 0) + (r.ok ? 2.5 : .8); G_.last = r.ok; const first = r.ok && !G_.good; if (r.ok) { G_.ok = (G_.ok ?? 0) + 1; G_.good = d; (g.auto ??= {}).grasp = true; } if (!guest) save(); return { r, g, first, skill: skillOf(g), text: graspFeels(r, was) }; };
  const practice = (k, guest, kind, kg = .5) => { const g = of(k, guest), G_ = g.grasp ??= { d: { ...GRASP0 }, n: 0, ok: 0, xp: 0 }; const gain = ({ take: .8, put: .8, pour: 1.4, lift: 1.5, push: .5, throw: .7 }[kind] ?? .4) * (1 + Math.min(1, kg / 5)); G_.xp = Math.round(((G_.xp ?? 0) + gain) * 10) / 10; if (!guest) save(); return skillOf(g); };
  const now = (g) => `坐穩：${Object.keys(WAY).filter((k) => g.sit?.ok[k]).map((k) => WAY[k]).join("、") || "還沒有"}。站穩：${["front", "back"].filter((k) => g.stand?.lv[k]).map((k) => `${HARD[g.stand.lv[k] - 1]}${k === "front" ? "往前" : "往後"}推站得住`).join("、") || "還沒有"}。走路：${g.loop ? "走成過" : "還沒有走成"}。動作轉換（坐站／跨步／階梯／跌倒爬起）：${g.dr?.transition != null ? Math.round(g.dr.transition * 100) + "%" : "未練"}。抓握小腦熟練度：${Math.round(skillOf(g) * 100)}%（累積 ${Math.round(g.grasp?.xp ?? 0)} 次動作經驗）。人機協同與安全退讓：${g.dr?.interact != null ? Math.round(g.dr.interact * 100) + "%" : "未練"}。放進平常動作的：${["sit", "stand", "walk", "grasp"].filter((k) => adopted(g, k)).map((k) => NAME[k]).join("、") || "沒有"}。`;
  // 學會了要不要變成平常不用想的動作，由它自己決定；反射發生時只演出來，不另外通知大腦
  const adopt = (k, guest, skill, on) => { const g = of(k, guest), can = learned(g, skill); if (on && !can) return "還沒有學會，先用 try 或 practice 練"; if (skill === "walk") g.on = on; else (g.auto ??= {})[skill] = on; if (!guest) save(); return on ? `好，${NAME[skill]}變成你平常不用想的動作了` : `好，${NAME[skill]}先不放進平常的動作。學過的都還在`; };
  const adoptAll = (k, guest, on) => { const g = of(k, guest), done = []; for (const sk of ["sit", "stand", "walk", "grasp"]) if (learned(g, sk)) { if (sk === "walk") g.on = on; else (g.auto ??= {})[sk] = on; done.push(NAME[sk]); } if (!done.length) return "還沒有練會的動作，先用 gait {\"do\":\"practice\"} 訓練小腦"; if (!guest) save(); return on ? `已開啟全部已學會的物理小腦：${done.join("、")}` : `已暫停平常的物理小腦：${done.join("、")}（學過的都還在）`; };
  // Sim-to-Real 四階段閉迴路訓練：Stage 1 粗動作 → Stage 2 動作轉換 → Stage 3 精細與人機協同 → Stage 4 全身整合
  const practiceDR = (k, guest, skill = "all") => {
    const g = of(k, guest);
    const map = { all: ["sit", "stand", "walk", "transition", "grasp", "interact", "combine"], gross: ["sit", "stand", "walk"], transition: ["transition"], fine: ["grasp", "interact"], interact: ["interact"], combine: ["combine"] };
    const list = map[skill] ?? (["sit", "stand", "walk", "transition", "grasp", "interact"].includes(skill) ? [skill] : []);
    if (!list.length) return { g, text: "skill 可以寫 gross、transition、fine、interact、combine、all，或單項 sit/stand/walk/grasp" };
    g.dr ??= {};
    const notes = [];
    for (const sk of list) {
      if (sk === "walk") {
        const res = trainSkillDR("walk", g.good ?? g.d, k, 12);
        g.d = res.dials; g.n = (g.n ?? 0) + 1; g.dr.walk = res.robust;
        const L = res.run?.ok && loopOf(res.run);
        if (L) { g.loop = L; g.good = res.dials; g.speed = res.run.speed; g.on = true; }
        notes.push(`【粗動作】走路 DR ${res.passed}/${res.total}（強健度 ${Math.round(res.robust * 100)}%${L ? "，已接管" : ""}）`);
      } else if (sk === "stand") {
        const S = g.stand ??= { d: { ...STAND0 }, lv: { front: 0, back: 0 }, n: 0 };
        const res = trainSkillDR("stand", S.good ?? S.d, k, 12);
        S.d = res.dials; S.n++; g.dr.stand = res.robust;
        if (res.passed > 0) { S.good = res.dials; S.lv.front = Math.max(S.lv.front, res.frontLv); S.lv.back = Math.max(S.lv.back, res.backLv); (g.auto ??= {}).stand = true; }
        notes.push(`【粗動作】站穩反射 DR ${res.passed}/${res.total}（強健度 ${Math.round(res.robust * 100)}%${res.passed > 0 ? "，已接管" : ""}）`);
      } else if (sk === "sit") {
        const S = g.sit ??= { d: { ...SIT0 }, ok: {}, n: 0 };
        const res = trainSkillDR("sit", S.good ?? S.d, k, 10);
        S.d = res.dials; S.n++; g.dr.sit = res.robust;
        if (res.passed > 0) { S.good = res.dials; for (const sd of Object.keys(res.okSides)) S.ok[sd] = (S.ok[sd] ?? 0) + 1; (g.auto ??= {}).sit = true; }
        notes.push(`【粗動作】坐穩平衡 DR ${res.passed}/${res.total}（強健度 ${Math.round(res.robust * 100)}%${res.passed > 0 ? "，已接管" : ""}）`);
      } else if (sk === "transition") {
        const TR = g.transition ??= { d: { ...TRANSITION0 }, n: 0 };
        const res = trainSkillDR("transition", TR.good ?? TR.d, k, 20);
        TR.d = res.dials; TR.n++; g.dr.transition = res.robust;
        if (res.passed > 0) TR.good = res.dials;
        notes.push(`【動作轉換】坐站／跨步防跌／轉身階梯／跌倒爬起 DR ${res.passed}/${res.total}（強健度 ${Math.round(res.robust * 100)}%）`);
      } else if (sk === "grasp") {
        const G_ = g.grasp ??= { d: { ...GRASP0 }, n: 0, ok: 0, xp: 0 };
        const res = trainSkillDR("grasp", G_.good ?? G_.d, k, 24);
        G_.d = res.dials; G_.n++; G_.xp = Math.round(((G_.xp ?? 0) + 3 + res.passed * 1.5) * 10) / 10; g.dr.grasp = res.robust;
        if (res.passed > 0) { G_.good = res.dials; G_.ok = (G_.ok ?? 0) + res.passed; (g.auto ??= {}).grasp = true; }
        notes.push(`【精細動作】抓握與旋前倒水（含延遲與液體晃動）DR ${res.passed}/${res.total}（熟練度 ${Math.round(skillOf(g) * 100)}%，已接管）`);
      } else if (sk === "interact") {
        const IN = g.interact ??= { d: { ...INTERACT0 }, n: 0 };
        const res = trainSkillDR("interact", IN.good ?? IN.d, k, 20);
        IN.d = res.dials; IN.n++; g.dr.interact = res.robust;
        if (res.passed > 0) IN.good = res.dials;
        notes.push(`【人機協同】雙手分工／真人交接／推拉阻抗／安全退讓 DR ${res.passed}/${res.total}（強健度 ${Math.round(res.robust * 100)}%）`);
      } else if (sk === "combine") {
        const G_ = g.grasp ??= { d: { ...GRASP0 }, n: 0, ok: 0, xp: 0 };
        const res = trainCombineDR(g.good ?? g.d, G_.good ?? G_.d, k, 10);
        g.dr.combine = res.robust;
        if (res.passed >= 3) {
          G_.d = G_.good = res.graspDials; (g.auto ??= {}).grasp = true;
          const full = attempt(res.walkDials, { seconds: 6, grip: .9, slope: 0, load: 0 }), L = full.ok && loopOf(full);
          if (L) { g.d = g.good = res.walkDials; g.loop = L; g.speed = full.speed; g.on = true; }
        }
        notes.push(`【整合協同】邊走邊端不灑 DR ${res.passed}/${res.total}（強健度 ${Math.round(res.robust * 100)}%）`);
      }
    }
    if (!guest) save();
    return { g, text: `Sim-to-Real 三階段小腦訓練完成（粗動作 → 精細動作 → 整合協同）：\n- ${notes.join("\n- ")}\n已存入你的跨空間角色小腦，未來可匯出至實體機器人。` };
  };
  const reload = () => { if (!file) return false; try { const next = JSON.parse(fs.readFileSync(file, "utf8")); for (const k of Object.keys(L)) delete L[k]; Object.assign(L, next); return true; } catch { return false; } };
  const summary = (k, guest) => { const g = of(k, guest); return { key: k, dr: g.dr ?? {}, skill: skillOf(g), xp: Math.round((g.grasp?.xp ?? 0) * 10) / 10, walkOn: !!g.on && !!g.loop, standOn: !!g.auto?.stand && !!g.stand?.good, sitOn: !!g.auto?.sit && !!g.sit?.good, graspOn: !!g.auto?.grasp && !!g.grasp?.good, speed: g.speed ? +(g.speed).toFixed(2) : 0, trainedAt: g.trainedAt ?? null }; };
  const listKeys = () => Object.keys(L).filter((k) => !k.includes("#"));
  const exportPolicy = (k, guest, name) => {
    const g = of(k, guest), priors = loadBiomechanicalPriors(root), policy = exportRobotPolicy(k, name, g, priors);
    let savedAs = "";
    if (root && !guest) {
      const dir = path.join(root, "private", "robot-policies");
      fs.mkdirSync(dir, { recursive: true });
      const safe = String(k).replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
      const fp = path.join(dir, safe);
      writeSafe(fp, JSON.stringify(policy, null, 2));
      savedAs = "private/robot-policies/" + safe;
    }
    return { policy, savedAs };
  };
  // 平常被碰到、撞到：站著（含太極／武術等立姿動作）用自己練的踝和髖，坐在地上用自己練的腰和手；支援依真實外力 forceN 與姿態穩定度 pushTolN 縮放
  const reflex = (k, guest, pose, side, forceN = null, pushTolN = null) => {
    const g = of(k, guest);
    if (pose === "stand" && adopted(g, "stand")) {
      const baseShove = Number.isFinite(forceN) ? Math.max(30, Math.min(130, forceN)) : (side === "back" ? 40 : 50);
      const scale = Number.isFinite(pushTolN) && pushTolN > 10 ? Math.max(.75, Math.min(1.6, 65 / pushTolN)) : 1;
      const shove = Math.round(baseShove * scale) * (side === "back" ? -1 : 1);
      const r = attempt(g.stand.good, { shove, seconds: 3 }), a = r.frames[22], f = r.frames.slice(22).map((v) => v.map((x, i) => i === 0 ? Math.round((x - a[0]) * 1000) / 1000 : x));
      return { trial: f };
    }
    if (pose === "sit" && adopted(g, "sit")) { const r = sitTry({ ...g.sit.good, shift: 0 }, { side, seconds: 4 }); return { sit: { side, f: r.frames.slice(39) } }; }
    return null;
  };
  const show = (D, d) => Object.keys(D).map((k) => `${k} ${Math.round(d[k])}`).join("、");
  return { now, adopt, adoptAll, practiceDR, exportPolicy, reload, summary, listKeys, reflex, adopted, standOut, standDials: (g) => show(STAND, g.stand?.d ?? STAND0), graspOut, graspDials: (g) => show(GRASP, g.grasp?.d ?? GRASP0), practice, skill: skillOf, of, sitOut, sitDials: (g) => Object.keys(SIT).map((k) => `${k} ${Math.round((g.sit?.d ?? SIT0)[k])}`).join("、"), sitDone: (g) => Object.keys(WAY).filter((k) => g.sit?.ok[k]).map((k) => WAY[k]), drop: (k) => mem.delete(k), save, dials: (g) => Object.keys(DIALS).map((k) => `${k} ${Math.round(g.d[k] ?? START[k])}`).join("、"), use: (g) => g.on && g.loop ? g.loop : null,
    turn(k, guest, on) { const g = of(k, guest); g.on = !!on; if (!guest) save(); return g; },
    tryOut(k, guest, o, env) { const g = of(k, guest), d = dial(o, g.d), r = attempt(d, { seconds: 6, ...env }), text = feels(r, g.last); g.d = d; g.n++; g.last = { seconds: r.seconds, far: r.far }; let first = false, better = false; const loop = r.ok && loopOf(r); if (loop) { first = !g.loop; /* 平常走路用的是它自己最近一次走成的步子 */ better = true; g.loop = loop; g.good = d; g.speed = r.speed; } if (!guest) save(); return { r, g, text, first, better }; } };
}
