// UAN World — Sim-to-Real 四階段物理運動小腦分身訓練程序（純 CPU 閉迴路剛體模擬，0 LLM Token、0 GPU 佔用）
// 四階段全課表（含 15–18ms 硬體延遲、IMU 雜訊、機身質量質心偏移與液體晃動 Domain Randomization）：
//   Stage 1 粗動作（Gross Motor）：坐穩平衡 sit → 站穩反射 stand → 雙足步態 walk
//   Stage 2 動作轉換與敏捷（Transition）：坐到站、站到坐、165N 跨步防跌、轉向側步急停、16cm 階梯與深蹲撿物、安全跌倒與自主爬起
//   Stage 3 精細與人機協同（Fine & HRI）：中立握姿與旋前倒水 grasp ＋ 雙手分工／真人交接／推拉阻抗／安全碰撞退讓 interact
//   Stage 4 全身整合協同（Integrated Loco-Manipulation）：邊走邊端滿杯（含液體晃動＋步伐衝擊＋延遲）combine
// 用法：
//   node night-train.mjs                                           # 預設依序執行 Stage 1 → 4（24 輪）
//   node night-train.mjs --stage gross|transition|fine|interact|combine|all
//   node night-train.mjs --who res:hu --rounds 30
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGait, loopOf } from "./server/gait.mjs";
import { evalWalkDR, evalStandDR, evalSitDR, evalTransitionDR, evalGraspDR, evalInteractDR, evalCombineDR, trainSkillDR, trainCombineDR } from "./server/robot-sim.mjs";
import { attempt, START, STAND0 } from "./server/walker.mjs";
import { SIT0 } from "./server/sit.mjs";
import { GRASP0, skillOf } from "./server/grasp.mjs";
import { TRANSITION0, INTERACT0 } from "./server/skills-sim.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const A = process.argv.slice(2);
const arg = (k, d) => { const i = A.indexOf("--" + k); return i < 0 ? d : A[i + 1]; };
const onlyWho = arg("who", "");
const stage = arg("stage", "all");
const rounds = Math.max(8, Math.min(60, +(arg("rounds", "24")) || 24));
const source = A.includes("--auto") ? "night-auto" : "manual";

function discoverTargets(gait) {
  const map = new Map();
  try {
    const idx = JSON.parse(fs.readFileSync(path.join(ROOT, "worlds", "index.json"), "utf8"));
    for (const w of idx.worlds ?? []) {
      const wf = path.join(ROOT, w.to);
      if (!fs.existsSync(wf)) continue;
      const raw = JSON.parse(fs.readFileSync(wf, "utf8"));
      for (const p of raw.people ?? []) if (p?.id) map.set("res:" + p.id, p.name || p.id);
    }
  } catch {}
  const cardNames = new Map();
  try {
    const cards = JSON.parse(fs.readFileSync(path.join(ROOT, "private", "cards.json"), "utf8"));
    for (const c of cards.given ?? []) if (c?.id && c.mine) cardNames.set("ai:" + c.id, c.name || c.names?.[0] || c.id);
  } catch {}
  for (const k of gait.listKeys()) if (!map.has(k)) map.set(k, cardNames.get(k) || k);
  if (onlyWho) return [[onlyWho, map.get(onlyWho) || onlyWho]];
  return [...map.entries()];
}

const pct = (v) => `${Math.round((v ?? 0) * 100)}%`;

function trainCharacter(gait, key, name) {
  const t0 = Date.now();
  const g = gait.of(key, false);
  g.dr ??= {};

  const doGross = stage === "all" || stage === "gross";
  const doTrans = stage === "all" || stage === "transition";
  const doFine = stage === "all" || stage === "fine";
  const doInter = stage === "all" || stage === "fine" || stage === "interact";
  const doCombine = stage === "all" || stage === "combine";

  const baseSit = evalSitDR({ ...SIT0, ...(g.sit?.good ?? g.sit?.d) });
  const baseStand = evalStandDR({ ...STAND0, ...(g.stand?.good ?? g.stand?.d) });
  const baseWalk = evalWalkDR({ ...START, ...(g.good ?? g.d) }, true);
  const baseTrans = evalTransitionDR({ ...TRANSITION0, ...(g.transition?.good ?? g.transition?.d) });
  const baseGrasp = evalGraspDR({ ...GRASP0, ...(g.grasp?.good ?? g.grasp?.d) });
  const baseInter = evalInteractDR({ ...INTERACT0, ...(g.interact?.good ?? g.interact?.d) });
  const baseCombine = evalCombineDR({ ...START, ...(g.good ?? g.d) }, { ...GRASP0, ...(g.grasp?.good ?? g.grasp?.d) });

  const before = {
    sit: baseSit.robust, stand: baseStand.robust, walk: baseWalk.robust,
    transition: baseTrans.robust, grasp: baseGrasp.robust, interact: baseInter.robust,
    combine: baseCombine.robust, mastery: skillOf(g)
  };
  const salt = `${key}:${new Date().toISOString().slice(0, 13)}`;
  const improved = [];

  // ── Stage 1：粗動作（含硬體延遲／雜訊／質量質心 DR）
  if (doGross) {
    const S1 = g.sit ??= { d: { ...SIT0 }, ok: {}, n: 0 };
    const rSit = trainSkillDR("sit", S1.good ?? S1.d, salt, Math.min(rounds, 16));
    if (rSit.robust > baseSit.robust || (rSit.robust === baseSit.robust && rSit.score >= baseSit.score)) {
      S1.d = rSit.dials; S1.n = (S1.n ?? 0) + 1; g.dr.sit = rSit.robust;
      if (rSit.passed > 0) { S1.good = rSit.dials; for (const sd of Object.keys(rSit.okSides)) S1.ok[sd] = (S1.ok[sd] ?? 0) + 1; (g.auto ??= {}).sit = true; }
      if (rSit.score > baseSit.score + .05) improved.push("坐穩");
    } else g.dr.sit = Math.max(g.dr.sit ?? 0, baseSit.robust);

    const S2 = g.stand ??= { d: { ...STAND0 }, lv: { front: 0, back: 0 }, n: 0 };
    const rStand = trainSkillDR("stand", S2.good ?? S2.d, salt, Math.min(rounds, 18));
    if (rStand.robust > baseStand.robust || (rStand.robust === baseStand.robust && rStand.score >= baseStand.score)) {
      S2.d = rStand.dials; S2.n = (S2.n ?? 0) + 1; g.dr.stand = rStand.robust;
      if (rStand.passed > 0) { S2.good = rStand.dials; S2.lv.front = Math.max(S2.lv.front ?? 0, rStand.frontLv); S2.lv.back = Math.max(S2.lv.back ?? 0, rStand.backLv); (g.auto ??= {}).stand = true; }
      if (rStand.score > baseStand.score + .05) improved.push("站穩");
    } else g.dr.stand = Math.max(g.dr.stand ?? 0, baseStand.robust);

    const rWalk = trainSkillDR("walk", g.good ?? g.d, salt, Math.min(rounds, 16));
    const L = rWalk.run?.ok && loopOf(rWalk.run);
    if (L && (rWalk.robust > baseWalk.robust || !g.loop || (rWalk.robust === baseWalk.robust && rWalk.score >= baseWalk.score))) {
      g.d = rWalk.dials; g.n = (g.n ?? 0) + 1; g.dr.walk = rWalk.robust;
      g.loop = L; g.good = rWalk.dials; g.speed = rWalk.run.speed; g.on = true;
      if (rWalk.score > baseWalk.score + .05 || !baseWalk.passed) improved.push("走路");
    } else g.dr.walk = Math.max(g.dr.walk ?? 0, baseWalk.robust);
  }

  // ── Stage 2：動作轉換與敏捷（坐站／強推跨步／轉身側步急停／階梯深蹲／跌倒保護爬起）
  if (doTrans) {
    const TR = g.transition ??= { d: { ...TRANSITION0 }, n: 0 };
    const rTr = trainSkillDR("transition", TR.good ?? TR.d, salt, Math.max(rounds, 24));
    if (rTr.robust > baseTrans.robust || !TR.good || (rTr.robust === baseTrans.robust && rTr.score >= baseTrans.score)) {
      TR.d = rTr.dials; TR.n = (TR.n ?? 0) + 1; g.dr.transition = rTr.robust;
      if (rTr.passed > 0) TR.good = rTr.dials;
      if (rTr.score > baseTrans.score + .05 || !baseTrans.passed) improved.push("動作轉換");
    } else g.dr.transition = Math.max(g.dr.transition ?? 0, baseTrans.robust);
  }

  // ── Stage 3A：精細動作（中立握姿、脆杯控力、旋前倒水、液體晃動與硬體延遲）
  if (doFine) {
    const G_ = g.grasp ??= { d: { ...GRASP0 }, n: 0, ok: 0, xp: 0 };
    const rGrasp = trainSkillDR("grasp", G_.good ?? G_.d, salt, Math.max(rounds, 24));
    G_.xp = Math.round(((G_.xp ?? 0) + 2 + rGrasp.passed) * 10) / 10;
    if (rGrasp.robust > baseGrasp.robust || !G_.good || (rGrasp.robust === baseGrasp.robust && rGrasp.score >= baseGrasp.score)) {
      G_.d = rGrasp.dials; G_.n = (G_.n ?? 0) + 1; g.dr.grasp = rGrasp.robust;
      if (rGrasp.passed > 0) { G_.good = rGrasp.dials; G_.ok = (G_.ok ?? 0) + rGrasp.passed; (g.auto ??= {}).grasp = true; }
      if (rGrasp.score > baseGrasp.score + .05) improved.push("精細抓握");
    } else g.dr.grasp = Math.max(g.dr.grasp ?? 0, baseGrasp.robust);
  }

  // ── Stage 3B：人機協同（雙手分工、真人交接、推拉重物阻抗、碰撞安全退讓 < 28N）
  if (doInter) {
    const IN = g.interact ??= { d: { ...INTERACT0 }, n: 0 };
    const rIn = trainSkillDR("interact", IN.good ?? IN.d, salt, Math.max(rounds, 24));
    if (rIn.robust > baseInter.robust || !IN.good || (rIn.robust === baseInter.robust && rIn.score >= baseInter.score)) {
      IN.d = rIn.dials; IN.n = (IN.n ?? 0) + 1; g.dr.interact = rIn.robust;
      if (rIn.passed > 0) IN.good = rIn.dials;
      if (rIn.score > baseInter.score + .05 || !baseInter.passed) improved.push("人機協同");
    } else g.dr.interact = Math.max(g.dr.interact ?? 0, baseInter.robust);
  }

  // ── Stage 4：全身整合協同（邊走邊端滿杯＋液體晃動＋延遲＋2kg 負重斜坡）
  if (doCombine) {
    const G_ = g.grasp ??= { d: { ...GRASP0 }, n: 0, ok: 0, xp: 0 };
    const curComb = evalCombineDR(g.good ?? g.d, G_.good ?? G_.d);
    const rComb = trainCombineDR(g.good ?? g.d, G_.good ?? G_.d, salt, Math.min(rounds, 14));
    if (rComb.robust > curComb.robust || (rComb.robust === curComb.robust && rComb.score >= curComb.score)) {
      g.dr.combine = rComb.robust;
      const chkW = evalWalkDR(rComb.walkDials, true), chkG = evalGraspDR(rComb.graspDials);
      if (chkG.robust >= (g.dr.grasp ?? 0)) { G_.d = G_.good = rComb.graspDials; g.dr.grasp = chkG.robust; }
      if (chkW.robust >= (g.dr.walk ?? 0)) {
        const full = attempt(rComb.walkDials, { seconds: 6, grip: .9, slope: 0, load: 0 }), L = full.ok && loopOf(full);
        if (L) { g.d = g.good = rComb.walkDials; g.loop = L; g.speed = full.speed; g.on = true; g.dr.walk = chkW.robust; }
      }
      if (rComb.score > curComb.score + .05 || rComb.robust > baseCombine.robust) improved.push("整合協同");
    } else g.dr.combine = Math.max(g.dr.combine ?? 0, curComb.robust);
  }

  g.trainedAt = new Date().toISOString();
  gait.save();
  const exported = gait.exportPolicy(key, false, name);

  const after = {
    sit: g.dr.sit ?? 0, stand: g.dr.stand ?? 0, walk: g.dr.walk ?? 0,
    transition: g.dr.transition ?? 0, grasp: g.dr.grasp ?? 0, interact: g.dr.interact ?? 0,
    combine: g.dr.combine ?? 0, mastery: skillOf(g)
  };
  return { key, name, ms: Date.now() - t0, before, after, improved, speed: g.speed ? +g.speed.toFixed(2) : 0, policy: exported.savedAs };
}

function main() {
  const startAll = Date.now();
  const gait = createGait(ROOT);
  const targets = discoverTargets(gait);
  if (!targets.length) { console.log("沒有找到需要訓練的角色。"); return; }
  const results = targets.map(([key, name]) => trainCharacter(gait, key, name));
  const totalMs = Date.now() - startAll;
  const at = new Date().toISOString();
  const dir = path.join(ROOT, "private", "robot-policies");
  fs.mkdirSync(dir, { recursive: true });

  fs.appendFileSync(path.join(dir, "training-log.jsonl"), JSON.stringify({ at, source, stage, rounds, totalMs, results }) + "\n", { mode: 0o600 });

  const lines = [
    `# UAN World Sim-to-Real 四階段分身小腦訓練報告`,
    ``,
    `- **訓練時間**：${new Date().toLocaleString("zh-TW", { hour12: false })}`,
    `- **訓練階段**：\`${stage}\`（Stage 1 粗動作 → Stage 2 動作轉換 → Stage 3 精細與人機協同 → Stage 4 全身整合）`,
    `- **硬體域隨機化**：伺服延遲 \`14–18 ms\`、IMU 雜訊 \`±0.012 rad\`、機身質量 \`0.90–1.08×\`、質心偏移 \`±2 cm\`、杯內液體晃動（Slosh）`,
    `- **觸發模式**：${source === "night-auto" ? "夜間自動分身特訓（02:00–05:00 空閒排程）" : "手動／選單分身特訓"}`,
    `- **總耗時**：${(totalMs / 1000).toFixed(1)} 秒（純 CPU 剛體物理模擬，0 LLM Token、0 GPU 佔用）`,
    ``,
    `| 角色 | 坐穩 | 站穩 | 走路 | 動作轉換 | 精細抓握 | 人機協同 | 整合邊走邊端 | 熟練度 | 步速 | 策略檔 |`,
    `| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |`
  ];
  for (const r of results) {
    lines.push(`| ${r.name} (\`${r.key}\`) | ${pct(r.before.sit)}→**${pct(r.after.sit)}** | ${pct(r.before.stand)}→**${pct(r.after.stand)}** | ${pct(r.before.walk)}→**${pct(r.after.walk)}** | ${pct(r.before.transition)}→**${pct(r.after.transition)}** | ${pct(r.before.grasp)}→**${pct(r.after.grasp)}** | ${pct(r.before.interact)}→**${pct(r.after.interact)}** | ${pct(r.before.combine)}→**${pct(r.after.combine)}** | **${pct(r.after.mastery)}** | ${r.speed} | \`${r.policy}\` |`);
  }
  lines.push(``, `> 提示：所有 SI 單位策略檔（\`uan-robot-policy/1\`）均存放於 \`private/robot-policies/\`，不對訪客開放。`);
  fs.writeFileSync(path.join(dir, "latest-report.md"), lines.join("\n") + "\n", { mode: 0o600 });

  console.log(JSON.stringify({ ok: true, source, stage, totalMs, count: results.length, results: results.map((r) => ({ key: r.key, name: r.name, after: r.after, policy: r.policy })) }));
}

main();
