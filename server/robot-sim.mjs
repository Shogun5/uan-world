// Sim-to-Real 人形機器人運動小腦訓練與可攜策略匯出（Domain Randomization + SI 單位控制參數）
// 讓 AI 在萬境裡練出的走路、平衡、坐穩、抓握策略，具備跨摩擦／坡度／負重／干擾的強健度，
// 未來可直接對應匯出至 ROS 2 / MuJoCo / Isaac Lab / 實體人形機器人（Unitree G1、Figure 等）。
import fs from "node:fs";
import path from "node:path";
import { attempt, DIALS, START, STAND, STAND0 } from "./walker.mjs";
import { sitTry, SIT, SIT0 } from "./sit.mjs";
import { graspTry, GRASP, GRASP0, skillOf } from "./grasp.mjs";
import { TRANSITION, TRANSITION0, transitionTry, INTERACT, INTERACT0, interactTry } from "./skills-sim.mjs";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (v, a, b) => a + (b - a) * clamp(v, 0, 100) / 100;

function makeRng(seedStr) {
  let h = 2166136261;
  for (const c of String(seedStr)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
}

// ── Stage 1 粗動作（Gross Motor）：步態移動（要求清晰擺盪期屈膝、真實地面反作用力與零打滑）、站姿抗干擾、坐姿平衡
export function evalWalkDR(d, fast = true) {
  const sec0 = fast ? 4.5 : 6.0, secDR = fast ? 3.5 : 4.5;
  const envs = [
    { seconds: sec0, grip: .90, slope: 0, load: 0 },     // 乾燥木地板
    { seconds: secDR, grip: .62, slope: 0, load: 0 },    // 較滑磁磚
    { seconds: secDR, grip: .85, slope: .025, load: 0 }, // 緩坡
    { seconds: secDR, grip: .82, slope: .015, load: 0, latencyMs: 16, noise: .012, massScale: 1.08, comShift: .02 } // 硬體延遲＋IMU雜訊＋質量質心偏移
  ];
  let score = 0, passed = 0, bestRun = null;
  for (let i = 0; i < envs.length; i++) {
    const r = attempt(d, envs[i]);
    if (i === 0) bestRun = r;
    // 量測擺盪期最大屈膝角（rad）與自然步行節奏：拒絕碎步滑行，要求真實抬腿屈膝擺盪期與合理 GRF
    let maxKnee = 0;
    const midStart = Math.floor(r.frames.length * .35);
    for (let j = midStart; j < r.frames.length; j++) {
      const f = r.frames[j];
      maxKnee = Math.max(maxKnee, f[4] - f[3], f[7] - f[6]);
    }
    const swingOk = maxKnee >= .68 && r.step >= .40 && r.slip < .14;
    const ok = r.ok && (i > 0 || swingOk);
    if (ok) passed++;
    const speedFit = r.speed > .75 && r.speed < 1.25 ? 2.5 : -Math.abs(r.speed - 1.0) * 2.5;
    const grfPen = Math.max(0, (r.press ?? 1.4) - 1.65) * 2.8;
    const swingBonus = Math.min(1.1, maxKnee) * 3.2 + Math.min(.62, r.step) * 3.5;
    score += r.seconds + speedFit + swingBonus + (ok ? 5.0 : 0) - r.slip * 6.5 - grfPen - (r.fell ? 2.5 : 0);
    // 早退剪枝：連乾燥平地都站不穩，就不必浪費算力跑其餘隨機域
    if (i === 0 && !r.ok) break;
  }
  return { score, passed, total: envs.length, run: bestRun, robust: +(passed / envs.length).toFixed(2) };
}

export function evalStandDR(d) {
  const tests = [
    { shove: 75, grip: .9, seconds: 3.2 },
    { shove: 105, grip: .7, seconds: 3.2 },
    { shove: -55, grip: .9, seconds: 3.2 },
    { shove: -68, grip: .65, seconds: 3.2 },
    { shove: 85, grip: .78, seconds: 3.2, latencyMs: 16, noise: .012, massScale: .90, comShift: -.02 } // 硬體延遲＋機身質量偏移
  ];
  let score = 0, passed = 0, frontLv = 0, backLv = 0;
  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    const r = attempt(d, t);
    const ok = !!r.stand?.ok;
    if (ok) {
      passed++;
      if (t.shove > 0) frontLv++; else backLv++;
    }
    score += (ok ? 6 : 0) + r.seconds - (r.stand?.bend ?? 0) * 1.5 - (r.stand?.turns ?? 0) * .4;
    if (i === 0 && !ok) break;
  }
  return { score, passed, total: tests.length, frontLv, backLv, robust: +(passed / tests.length).toFixed(2) };
}

export function evalSitDR(d) {
  const sides = ["front", "left", "right"];
  let score = 0, passed = 0;
  const okSides = {};
  for (const side of sides) {
    const r = sitTry(d, { side });
    const won = r.ok && r.reach > .3;
    if (won) { passed++; okSides[side] = true; }
    score += (won ? 5 : 0) - r.head * 2 - (r.down ? 2.5 : 0) - r.wobble;
  }
  return { score, passed, total: sides.length, okSides, robust: +(passed / sides.length).toFixed(2) };
}

// ── Stage 2 動作轉換與多向移動（Transitions）：坐到站、站到坐、強推跨步、轉向側步急停、階梯深蹲、安全跌倒爬起
export function evalTransitionDR(d) {
  const tasks = [
    { task: "sts", grip: .75, massScale: 1.08, latencyMs: 15 },
    { task: "sitdown", grip: .75, massScale: 1.05, latencyMs: 15 },
    { task: "stepRecover", grip: .65, massScale: 1.04, latencyMs: 15 },
    { task: "turnSide", grip: .68, massScale: 1.00, latencyMs: 15 },
    { task: "stairSquat", grip: .72, massScale: 1.06, latencyMs: 15 },
    { task: "safeFall", grip: .70, massScale: 1.08, latencyMs: 15 }
  ];
  let score = 0, passed = 0;
  for (const t of tasks) {
    const r = transitionTry(d, t);
    if (r.ok) passed++;
    score += r.score;
  }
  return { score, passed, total: tasks.length, robust: +(passed / tasks.length).toFixed(2) };
}

// ── Stage 3A 精細動作（Fine Motor）：中立握姿、觸覺捏力、手腕旋前倒水、液體晃動與延遲控穩
export function evalGraspDR(d) {
  const tasks = [
    { kg: .35, grip: .35, fragile: true, twoHand: false },                                  // 滑溜脆弱馬克杯（防捏碎）
    { kg: .90, grip: .45, pour: true, twoHand: false },                                     // 精準茶壺旋前倒水（防灑出）
    { kg: 1.4, grip: .50, fragile: false, twoHand: false },                                 // 單手水壺（穩腕輕放）
    { kg: 4.5, grip: .45, fragile: false, twoHand: true },                                  // 雙手餐椅（重力配重防滑）
    { kg: .75, grip: .42, pour: true, twoHand: false, latencyMs: 16, slosh: .85, noise: .015 } // 硬體延遲＋液體晃動倒水
  ];
  let score = 0, passed = 0;
  for (const t of tasks) {
    const r = graspTry(d, t);
    if (r.ok) passed++;
    score += (r.ok ? 4 : 0) + r.steady * 3 - (r.dropped ? 3 : 0) - (r.crushed ? 2.5 : 0) - (r.knocked ? 2 : 0) - (r.spilled ? 2.5 : 0);
  }
  return { score, passed, total: tasks.length, robust: +(passed / tasks.length).toFixed(2) };
}

// ── Stage 3B 雙手協同、推拉阻抗與人機安全退讓（Bimanual, Handover, Push/Pull & Active Compliance）
export function evalInteractDR(d) {
  const tasks = [
    { task: "bimanual", grip: .62, latencyMs: 16, slosh: .85 },
    { task: "handover", grip: .65, latencyMs: 14, slosh: .40 },
    { task: "pushPull", grip: .65, latencyMs: 15, slosh: 0 },
    { task: "comply", grip: .70, latencyMs: 18, slosh: 0 }
  ];
  let score = 0, passed = 0;
  for (const t of tasks) {
    const r = interactTry(d, t);
    if (r.ok) passed++;
    score += r.score;
  }
  return { score, passed, total: tasks.length, robust: +(passed / tasks.length).toFixed(2) };
}

// ── Stage 4 全身整合協同（Whole-Body Loco-Manipulation）：將步態衝擊、液體晃動與硬體延遲耦合到手腕控穩
export function evalCombineDR(walkDials, graspDials) {
  const w1 = attempt(walkDials, { seconds: 3.6, grip: .85, slope: 0, load: 2.0, latencyMs: 14 });
  const w2 = attempt(walkDials, { seconds: 3.2, grip: .68, slope: .02, load: 1.2, massScale: 1.06 });
  // 由該角色真實步態的落地衝擊倍數推算步伐震動加速度（m/s^2）
  const shock1 = Math.max(.6, ((w1.press ?? 1.4) - 1) * 3.4);
  const shock2 = Math.max(.8, ((w2.press ?? 1.5) - 1) * 3.8);
  const g1 = graspTry(graspDials, { kg: .45, grip: .42, fragile: true, strideShock: shock1, slosh: .75, latencyMs: 14, noise: .012, twoHand: false }); // 邊走邊端滿杯（含液體晃動＋延遲）
  const g2 = graspTry(graspDials, { kg: 2.0, grip: .48, strideShock: shock2, latencyMs: 14, twoHand: true });                // 邊走斜坡邊搬 2kg 重物
  const checks = [w1.ok, w2.ok, g1.ok, g2.ok];
  const passed = checks.filter(Boolean).length;
  const score = (w1.ok ? 5 : w1.seconds) + (w2.ok ? 5 : w2.seconds) + (g1.ok ? 4 : 0) + (g2.ok ? 4 : 0) + (g1.steady + g2.steady) * 3 - (g1.spilled ? 2 : 0) - (g2.dropped ? 3 : 0);
  return { score, passed, total: checks.length, walkOk: w1.ok && w2.ok, graspOk: g1.ok && g2.ok, robust: +(passed / checks.length).toFixed(2) };
}

export function trainCombineDR(walkDials, graspDials, seedKey, rounds = 10) {
  const rng = makeRng(seedKey + ":combine:" + rounds);
  let bestW = { ...START, ...walkDials }, bestG = { ...GRASP0, ...graspDials };
  let best = evalCombineDR(bestW, bestG);
  for (let i = 0; i < rounds; i++) {
    if (best.passed === best.total && i >= 2) break;
    const candW = { ...bestW }, candG = { ...bestG };
    // 整合階段只微調耦合旋鈕（步態剛性／前傾／平衡 ＋ 手臂配重／手腕穩度／旋前控制），不破壞單項根基
    for (const k of ["lean", "balance", "stiff"]) if (rng() < .45) candW[k] = clamp(Math.round(candW[k] + (rng() - .5) * 14), 5, 95);
    for (const k of ["wrist", "pronation", "brace", "grip"]) if (rng() < .55) candG[k] = clamp(Math.round(candG[k] + (rng() - .5) * 18), 5, 95);
    const r = evalCombineDR(candW, candG);
    if (r.score > best.score) { bestW = candW; bestG = candG; best = r; }
  }
  return { walkDials: bestW, graspDials: bestG, ...best };
}

// ── 閉迴路小腦自主訓練（依角色 ID 獨立種子演化，每個 AI 練出獨一無二的強健策略）
export function trainSkillDR(skill, baseDials, seedKey, rounds = 12) {
  const rng = makeRng(seedKey + ":" + skill + ":" + rounds);
  const spec = {
    walk: { keys: Object.keys(DIALS), def: START, evalFn: (d) => evalWalkDR(d, true), seedGood: { lift: 56, bend: 68, pace: 34, reach: 30, lean: 40, push: 24, balance: 50, wide: 38, stiff: 58 } },
    stand: { keys: Object.keys(STAND), def: STAND0, evalFn: evalStandDR, seedGood: { ankle: 32, hip: 26, stiff: 22 } },
    sit: { keys: Object.keys(SIT), def: SIT0, evalFn: evalSitDR, seedGood: { shift: 45, trunk: 58, settle: 48, wide: 35, hand: 72, elbow: 52 } },
    transition: { keys: Object.keys(TRANSITION), def: TRANSITION0, evalFn: evalTransitionDR, seedGood: { leanFwd: 62, kneeDrive: 74, eccBrake: 68, stepQuick: 78, stepReach: 55, yawTurn: 62, clearance: 72, squatHip: 58, fallTuck: 78, getUpPush: 72 } },
    grasp: { keys: Object.keys(GRASP), def: GRASP0, evalFn: evalGraspDR, seedGood: { grip: 52, shoulder: 70, elbow: 64, wrist: 76, pronation: 50, brace: 72, reach: 42 } },
    interact: { keys: Object.keys(INTERACT), def: INTERACT0, evalFn: evalInteractDR, seedGood: { holdClamp: 44, pourSync: 60, handoverSense: 72, pushLean: 52, braceFoot: 76, complyDrop: 74, yieldSpeed: 64 } }
  }[skill];
  if (!spec) return null;

  let best = { ...spec.def, ...baseDials };
  let bestRes = spec.evalFn(best);
  // 若目前參數未完全通過，先測試生物先驗基準與角色個性偏移，避免卡在零通關局部谷底
  if (bestRes.passed < bestRes.total) {
    const exact = { ...spec.def, ...spec.seedGood };
    const er = spec.evalFn(exact);
    if (er.score > bestRes.score) { best = exact; bestRes = er; }
    const prior = {};
    for (const k of spec.keys) prior[k] = clamp(Math.round((spec.seedGood[k] ?? spec.def[k]) + (rng() - .5) * 16), 5, 95);
    const pr = spec.evalFn(prior);
    if (pr.score > bestRes.score) { best = prior; bestRes = pr; }
  }

  for (let i = 0; i < rounds; i++) {
    if (bestRes.passed === bestRes.total && i >= 2) break;
    const step = i < rounds * .6 ? 22 : 10;
    const cand = { ...best };
    for (const k of spec.keys) {
      if (k === "shift") continue;
      if (rng() < .45) cand[k] = clamp(Math.round(cand[k] + (rng() - .5) * step * 2), 0, 100);
    }
    const r = spec.evalFn(cand);
    if (r.score > bestRes.score) {
      best = cand;
      bestRes = r;
    }
  }
  // 走路最終以完整 6 秒穩態驗證一次，確保步態循環 loopOf 擷取穩定流暢
  if (skill === "walk" && bestRes.passed > 0) {
    const full = attempt(best, { seconds: 6, grip: .90, slope: 0, load: 0 });
    if (full.ok) bestRes = { ...bestRes, run: full };
  }
  return { dials: best, ...bestRes };
}

// ── 通用讀取外掛動作庫內之人類生物力學先驗（任何符合 uan-gnm-motion/1 的私有外掛 motions/ 皆自動匯入）
export function loadBiomechanicalPriors(root) {
  if (!root) return null;
  const dirs = [];
  const plugBase = path.join(root, "private", "plugins");
  try {
    for (const d of fs.readdirSync(plugBase, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const md = path.join(plugBase, d.name, "motions");
      if (fs.existsSync(md)) dirs.push(md);
    }
  } catch {}
  const legacyDir = path.join(root, "private", "martial-motions");
  if (fs.existsSync(legacyDir)) dirs.push(legacyDir);
  if (!dirs.length) return null;
  const clips = [], seen = new Set();
  let minPushTol = Infinity, maxZmp = 0, scoreSum = 0, scoreN = 0, muscleClips = 0, muscleFeasible = 0;
  const worstDofs = {};
  const cerebellumGains = [];
  try {
    for (const dir of dirs) {
      for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith(".json") || f === "index.json") continue;
        let d;
        try { d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch { continue; }
        if (d?.schema !== "uan-gnm-motion/1" || !d.biomechanical_priors) continue;
        const key = `${d.name || f}:${d.version || ""}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const bp = d.biomechanical_priors, rb = bp.rigid_body, ms = bp.musculoskeletal, cb = bp.cerebellum;
        clips.push({ name: d.name, version: d.version, frames: d.frames, physics_score: rb?.physics_score ?? null, push_tolerance_N: rb?.push_tolerance_N ?? null });
        if (rb) {
          if (Number.isFinite(rb.physics_score)) { scoreSum += rb.physics_score; scoreN++; }
          if (Number.isFinite(rb.zmp_out_cm_p95)) maxZmp = Math.max(maxZmp, rb.zmp_out_cm_p95);
          if (Number.isFinite(rb.push_tolerance_N)) minPushTol = Math.min(minPushTol, rb.push_tolerance_N);
        }
        if (ms) {
          muscleClips++;
          if (ms.muscles_feasible) muscleFeasible++;
          for (const x of ms.worst_unmet_dofs ?? []) {
            if (x?.dof && Number.isFinite(x.max_Nm)) worstDofs[x.dof] = Math.max(worstDofs[x.dof] ?? 0, x.max_Nm);
          }
        }
        if (cb && Number.isFinite(cb.torque_reduction_pct)) cerebellumGains.push(cb.torque_reduction_pct);
      }
    }
  } catch { return null; }
  if (!clips.length) return null;
  return {
    source: "Plugin Motion Library (Google GNM Body v4 + MuJoCo biomechanical priors)",
    verified_clips_count: clips.length,
    clips: clips.slice(0, 12),
    mean_physics_score: scoreN ? +(scoreSum / scoreN).toFixed(1) : null,
    max_zmp_out_cm_p95: +maxZmp.toFixed(1),
    min_push_tolerance_n: Number.isFinite(minPushTol) ? +minPushTol.toFixed(1) : null,
    musculoskeletal_summary: muscleClips ? {
      analyzed_clips: muscleClips,
      feasible_ratio: +(muscleFeasible / muscleClips).toFixed(2),
      peak_unmet_dofs_nm: worstDofs
    } : null,
    cerebellum_mean_torque_reduction_pct: cerebellumGains.length ? +(cerebellumGains.reduce((a, b) => a + b, 0) / cerebellumGains.length).toFixed(1) : null
  };
}

// ── 匯出標準 Sim-to-Real 人形機器人可攜策略（SI 單位：m, kg, rad, N, N·m）
export function exportRobotPolicy(characterId, name, g, priors = null) {
  const wd = { ...START, ...(g.good ?? g.d) };
  const sd = { ...STAND0, ...(g.stand?.good ?? g.stand?.d) };
  const sitd = { ...SIT0, ...(g.sit?.good ?? g.sit?.d) };
  const trd = { ...TRANSITION0, ...(g.transition?.good ?? g.transition?.d) };
  const gd = { ...GRASP0, ...(g.grasp?.good ?? g.grasp?.d) };
  const ind = { ...INTERACT0, ...(g.interact?.good ?? g.interact?.d) };
  const sk = skillOf(g);

  return {
    schema: "uan-robot-policy/1",
    exported_at: new Date().toISOString(),
    character: { id: characterId, name: name || characterId },
    units: { length: "m", mass: "kg", angle: "rad", force: "N", torque: "N*m", freq: "Hz" },
    embodiment: {
      type: "biped_humanoid",
      dof: 18,
      control_hz: 60,
      sim_physics_hz: 240,
      mass_kg: 66.0,
      single_hand_limit_kg: 7.0,
      two_hand_lift_limit_kg: 30.0,
      joint_torque_limits_nm: {
        hip_pitch: 210, knee_pitch: 190, ankle_pitch: 130,
        shoulder_pitch: 38, elbow_pitch: 25, wrist_pitch: 8.5
      },
      gripper_max_pinch_n: 95
    },
    domain_randomization: {
      walk_robustness: g.dr?.walk ?? null,
      stand_robustness: g.dr?.stand ?? null,
      sit_robustness: g.dr?.sit ?? null,
      transition_robustness: g.dr?.transition ?? null,
      grasp_robustness: g.dr?.grasp ?? null,
      interact_robustness: g.dr?.interact ?? null,
      combine_robustness: g.dr?.combine ?? null,
      sim2real_hardware_dr: {
        actuator_latency_ms: [0, 18],
        imu_noise_rad: 0.012,
        mass_scale_range: [0.90, 1.08],
        com_shift_m: [-0.02, 0.02],
        liquid_slosh_enabled: true
      }
    },
    controllers: {
      locomotion: {
        active: !!g.on && !!g.loop,
        learned: !!g.loop,
        nominal_speed_mps: +(g.speed ?? 0).toFixed(3),
        pd_stiffness_nm_per_rad: +mix(wd.stiff, 80, 480).toFixed(1),
        pd_damping_nms_per_rad: +(mix(wd.stiff, 80, 480) * .1).toFixed(2),
        stride_period_s: g.loop?.T ?? null,
        stance_width_m: +mix(wd.wide, .015, .2).toFixed(3),
        dials: wd,
        gait_loop_24: g.loop ?? null
      },
      balance_reflex: {
        active: !!g.auto?.stand && !!g.stand?.good,
        learned: !!g.stand?.good,
        ankle_cop_gain: +mix(sd.ankle, 0, 2.6).toFixed(3),
        hip_strategy_gain: +mix(sd.hip, 0, 9.0).toFixed(3),
        front_disturbance_level: g.stand?.lv?.front ?? 0,
        back_disturbance_level: g.stand?.lv?.back ?? 0,
        dials: sd
      },
      seated_balance: {
        active: !!g.auto?.sit && !!g.sit?.good,
        learned: !!g.sit?.good,
        directions_mastered: Object.keys(g.sit?.ok ?? {}),
        dials: sitd
      },
      manipulation: {
        active: true,
        mastery_0_1: sk,
        experience_xp: +(g.grasp?.xp ?? 0).toFixed(1),
        pinch_force_n: +mix(gd.grip, 12, 95).toFixed(1),
        shoulder_kp_n_per_m: +mix(gd.shoulder, 35, 220).toFixed(1),
        elbow_kd_ns_per_m: +mix(gd.elbow, 6, 48).toFixed(1),
        wrist_kp_nm_per_rad: +mix(gd.wrist, 8, 65).toFixed(1),
        forearm_neutral_gain: +mix(gd.pronation ?? 50, .45, 1.55).toFixed(2),
        torso_counterbalance_k: +mix(gd.brace, .15, 1.0).toFixed(2),
        dials: gd
      },
      transitions_and_agility: {
        active: !!g.transition?.good,
        sit_to_stand_lean_rad: +mix(trd.leanFwd, .18, .82).toFixed(2),
        knee_drive_kp: +mix(trd.kneeDrive, 110, 420).toFixed(1),
        stand_to_sit_eccentric_kd: +mix(trd.eccBrake, 18, 120).toFixed(1),
        push_recovery_reaction_s: +mix(trd.stepQuick, .26, .07).toFixed(3),
        capture_point_step_gain: +mix(trd.stepReach, .55, 1.55).toFixed(2),
        stair_toe_clearance_m: +mix(trd.clearance, .08, .25).toFixed(3),
        safe_fall_chin_tuck_k: +mix(trd.fallTuck, .15, 1.15).toFixed(2),
        dials: trd
      },
      human_robot_interaction: {
        active: !!g.interact?.good,
        bimanual_assist_clamp_n: +mix(ind.holdClamp, 4, 48).toFixed(1),
        handover_unload_release_ratio: +mix(ind.handoverSense, .35, .98).toFixed(2),
        push_pull_lean_rad: +mix(ind.pushLean, .04, .42).toFixed(2),
        active_compliance_stiffness_drop: +mix(ind.complyDrop, .1, .92).toFixed(2),
        human_safe_contact_limit_n: 28.0,
        dials: ind
      },
      whole_body_coordination: {
        stage_hierarchy: ["gross_motor", "transitions_and_agility", "fine_and_hri", "integrated_loco_manipulation"],
        active: !!(g.on && g.loop && g.auto?.grasp),
        combine_robustness: g.dr?.combine ?? null
      },
      biomechanical_balance_reflex: {
        enabled: !!priors,
        source_model: "Google GNM Body v4 (Apache 2.0)",
        zmp_safety_envelope_cm: priors?.max_zmp_out_cm_p95 ?? 12.0,
        push_tolerance_n: priors?.min_push_tolerance_n ?? 65.0,
        cerebellum_torque_reduction_pct: priors?.cerebellum_mean_torque_reduction_pct ?? null
      }
    },
    biomechanical_priors: priors ?? null
  };
}
