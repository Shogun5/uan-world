// Sim-to-Real 人形機器人進階全身技能物理模擬（純 CPU 240Hz SI 單位剛體動力學，0 GPU 佔用）
// 補齊實體人形機器人必備的 7 大進階動作與人機安全能力：
//   【動作轉換與多向移動 transition】
//     1. 坐到站（Sit-to-Stand）：軀幹前傾移重心進腳底支撐面 → 伸膝站起（含 15ms 硬體延遲與質量隨機化）
//     2. 站到坐（Stand-to-Sit）：離心控制慢坐、限制坐面衝擊速度 < 0.35 m/s
//     3. 強推跨步防跌反射（Push-Recovery Stepping Reflex）：165N 推力超出踝髖極限時以 Capture-Point 跨步接住重心
//     4. 原地轉身、側步與急停（Yaw Turn / Sidestep / Decel）：90° 轉身＋0.35m 側移＋急停不打滑不側翻
//     5. 上下 16cm 階梯與深蹲撿物（Stairs / Step-Over & Squat-to-Pick）：抬腳越障＋屈膝深蹲撿 1.2kg
//     6. 安全跌倒卸力與自主爬起（Safe Fall & Get-Up）：收下巴屈肘滾翻降頭撞衝擊＋四足撐地站起
//   【雙手協同、推拉阻抗與人機安全 interact】
//     7. 雙手非對稱協同（Bimanual Asymmetric）：左手穩扶輕杯＋右手旋前倒水（含延遲與液體晃動）
//     8. 真人遞物交接（Human Handover）：偵測對方接穩卸載 >75% 才鬆手，不提前摔落也不拉扯
//     9. 推拉重物全身阻抗（Whole-Body Push/Pull）：身體前傾＋腳底摩擦錐反推 28kg 家具不自滑
//    10. 人機碰撞安全退讓（Human-Safe Active Compliance）：偵測碰撞人體 25ms 內降剛度退讓，峰值接觸力 < 28N

const G = 9.81;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (v, a, b) => a + (b - a) * clamp(v, 0, 100) / 100;

export const TRANSITION = {
  leanFwd: "起身前傾：坐到站時軀幹前送把重心帶到腳掌正上方的幅度",
  kneeDrive: "伸膝推力：起身、爬階梯與深蹲起立時的股四頭肌推力",
  eccBrake: "離心煞車：站到坐與下台階時控制下降速度的阻尼",
  stepQuick: "跨步反應：被大力推倒時腳迅速跨出去接住重心的速度",
  stepReach: "跨步落點：Capture-Point 跨步增益，太短接不住、太長會劈腿打滑",
  yawTurn: "轉身側步穩度：原地轉向、側移與急停時骨盆與踝關節的抗滑控制",
  clearance: "越障抬腳：跨門檻與上 16cm 台階時的足尖離地裕度",
  squatHip: "深蹲髖折：蹲低撿地上重物時髖往後坐、保持重心在足中的協調度",
  fallTuck: "跌倒收保護：無可避免跌倒時收下巴與屈肘卸力的保護反應",
  getUpPush: "撐地爬起：倒地後四足撐起把重心移回雙腳的爆發與穩定度"
};
export const TRANSITION0 = { leanFwd: 35, kneeDrive: 40, eccBrake: 35, stepQuick: 35, stepReach: 40, yawTurn: 35, clearance: 35, squatHip: 35, fallTuck: 35, getUpPush: 35 };

export const INTERACT = {
  holdClamp: "副手穩扶：左手穩住輕杯或門框時的夾持力控精度",
  pourSync: "主副手協調：雙手分工倒水或拉門時抵抗延遲與液體晃動的同步穩度",
  handoverSense: "交接卸力感測：遞物給人時感測對方接穩才鬆手的門檻靈敏度",
  pushLean: "推拉前傾角：推拉重桌椅或重門時借身體重力產生水平推力的傾角",
  braceFoot: "腳底反推穩度：推拉重物時控制切向力不超出地面摩擦錐的分配",
  complyDrop: "碰撞降剛度：意外碰到真人時瞬間放軟關節剛度的退讓比例",
  yieldSpeed: "安全退讓速度：碰到人體後順勢後撤卸力且不跌倒的阻尼控制"
};
export const INTERACT0 = { holdClamp: 35, pourSync: 35, handoverSense: 35, pushLean: 35, braceFoot: 35, complyDrop: 35, yieldSpeed: 35 };

export function transitionTry(dials = {}, { task = "sts", grip = .72, massScale = 1.0, latencyMs = 15 } = {}) {
  const d = { ...TRANSITION0, ...dials };
  const dt = 1 / 240, m = 66 * clamp(massScale, .8, 1.25);
  const dly = Math.max(0, Math.min(10, Math.round(latencyMs * .24)));

  if (task === "sts") {
    // 1. 坐到站（Sit-to-Stand）：起始 hipY=0.48m、重心落於足跟後 -0.17m
    const leanTgt = mix(d.leanFwd, .18, .82);
    const kpK = mix(d.kneeDrive, 180, 720), kdK = Math.sqrt(kpK * m) * 1.55;
    let y = .48, vy = 0, trunk = .05, wt = 0, xCom = -.17, vx = 0;
    const buf = Array.from({ length: dly + 1 }, () => [y, xCom, trunk]); let bi = 0;
    let fell = false;
    for (let i = 0; i < 480; i++) {
      const t = i * dt;
      const [yS, xS, trS] = buf[bi]; buf[bi] = [y, xCom, trunk]; bi = (bi + 1) % buf.length;
      const liftFrac = clamp((y - .48) / .42, 0, 1);
      const trGoal = t < .50 ? leanTgt : leanTgt * Math.max(0, 1 - (t - .50) / .70);
      wt += (85 * (trGoal - trS) - 15 * wt) * dt;
      trunk += wt * dt;
      // 軀幹前傾把質心從椅面推進足底支撐面 [-0.04, +0.16]；起立後穩定於足中 +0.04m
      const targetX = (-.17 + .26 * Math.sin(clamp(trunk, 0, .95))) * (1 - liftFrac) + .04 * liftFrac;
      vx += (55 * (targetX - xS) - 12 * vx) * dt;
      xCom += vx * dt;
      const inSupport = xCom >= -.05 && xCom <= .165;
      const canRise = t > .30 && xCom > -.04;
      const yGoal = canRise ? .90 : .48;
      const driveF = canRise ? clamp(kpK * (yGoal - yS) - kdK * vy + m * G, m * G * .4, m * G * 1.65) : m * G;
      if (canRise && !inSupport && y > .58) fell = true;
      const ay = (driveF - m * G) / m;
      vy += ay * dt; y = Math.max(.46, y + vy * dt);
      if (y <= .46 && vy < 0) vy = 0;
      if (trunk > 1.05 || xCom > .22 || y > 1.02) fell = true;
    }
    const ok = !fell && y >= .86 && y <= .95 && Math.abs(vy) < .18 && Math.abs(trunk) < .22 && xCom >= -.03 && xCom <= .15;
    return { ok, task, y, vy, xCom, fell, score: (ok ? 5 : 0) + clamp(1 - Math.abs(y - .90) * 3, 0, 1) * 2 - Math.abs(vy) * 2 - (fell ? 3 : 0) };
  }

  if (task === "sitdown") {
    // 2. 站到坐離心控制（Stand-to-Sit）：0.90m → 0.48m，椅面著陸速度需 < 0.35 m/s
    const brake = mix(d.eccBrake, 35, 320), hipBack = mix(d.squatHip, .2, .75);
    let y = .90, vy = 0, xCom = .04, impact = 0, landed = false, fell = false;
    for (let i = 0; i < 480; i++) {
      const t = i * dt;
      const yTgt = Math.max(.47, .90 - .43 * clamp(t / 1.15, 0, 1));
      const fUp = clamp(m * G + 5.2 * m * (yTgt - y) - brake * vy, m * G * .35, m * G * 1.35);
      vy += (fUp - m * G) / m * dt;
      y += vy * dt;
      xCom = .04 - .16 * hipBack * clamp((.90 - y) / .42, 0, 1);
      if (xCom < -.14 || hipBack < .24) fell = true;
      if (!landed && y <= .485) { landed = true; impact = Math.abs(vy); y = .48; vy = 0; }
    }
    const ok = !fell && landed && impact < .35 && impact > .01;
    return { ok, task, impact, fell, score: (ok ? 5 : 0) + (landed ? Math.max(0, 2 - impact * 4) : 0) - (fell ? 3 : 0) };
  }

  if (task === "stepRecover") {
    // 3. 強推跨步防跌反射（Push-Recovery Stepping Reflex）：165N 推擊 → Capture-Point 跨步＋踝 CoP 接住重心
    const reactT = mix(d.stepQuick, .26, .07);
    const cpGain = mix(d.stepReach, .55, 1.55);
    const omega = Math.sqrt(G / .90);
    let x = 0, v = 0, footX = 0, stepped = false, fell = false, slip = 0;
    for (let i = 0; i < 520; i++) {
      const t = i * dt;
      if (t > .10 && t < .24) v += (165 / m) * dt;
      if (!stepped && t >= .24 + reactT + latencyMs / 1000) {
        stepped = true;
        const xCp = x + v / omega;
        const wantFoot = clamp(xCp * cpGain, .12, .62);
        const needMu = Math.abs(wantFoot - x) / .90;
        if (needMu > grip * 1.05) { slip = needMu - grip; footX = x + grip * .75; }
        else footX = wantFoot;
      }
      const cop = stepped ? clamp(x + v * .28 + (x - footX) * .45, footX - .06, footX + .14) : clamp(x + v * .15, -.04, .12);
      const ax = (x - cop) * (G / .90) - (stepped ? v * 2.2 : 0);
      v += ax * dt;
      x += v * dt;
      if (Math.abs(x - footX) > .48 || slip > .12) fell = true;
    }
    const ok = !fell && stepped && Math.abs(v) < .22 && Math.abs(x - footX) < .16;
    return { ok, task, v, err: Math.abs(x - footX), slip, fell, score: (ok ? 5 : 0) - Math.abs(v) * 3 - slip * 8 - (fell ? 3 : 0) };
  }

  if (task === "turnSide") {
    // 4. 原地 90° 轉身 ＋ 0.35m 側移 ＋ 急停（1.1 m/s → 0）不打滑不側翻
    const ctrl = mix(d.yawTurn, .35, 1.35), brake = mix(d.eccBrake, .4, 1.35);
    const yawRate = 2.1 * Math.min(1.1, ctrl), latAcc = 1.65 * Math.min(1.1, ctrl);
    const muNeedTurn = (yawRate * .14 + latAcc * .28) / G;
    const decel = 1.1 / Math.max(.22, .65 / brake);
    const muNeedStop = decel / G;
    const slip = Math.max(0, muNeedTurn - grip * .85) + Math.max(0, muNeedStop - grip * .92);
    const roll = Math.abs(latAcc / G - .14 * ctrl) + (ctrl < .62 ? .28 : 0);
    const stopDist = (1.1 * 1.1) / (2 * decel);
    const ok = slip < .02 && roll < .24 && stopDist < .46 && ctrl >= .65 && ctrl <= 1.22;
    return { ok, task, slip, roll, stopDist, score: (ok ? 5 : 0) - slip * 12 - roll * 4 - Math.max(0, stopDist - .42) * 5 };
  }

  if (task === "stairSquat") {
    // 5. 上 16cm 階梯越障 ＋ 深蹲 0.44m 撿 1.2kg 重物
    const toeClear = mix(d.clearance, .08, .25);
    const drive = mix(d.kneeDrive, .45, 1.35);
    const hipK = mix(d.squatHip, .25, 1.25);
    const tripped = toeClear < .175; // 需安全越過 16cm 台階（含 1.5cm 裕度）
    const climbOk = !tripped && drive >= .72 && (m + 1.2) * G * .16 / .45 < 290 * drive;
    // 深蹲撿地上 1.2kg：髖後坐平衡前伸手臂力矩
    const comErr = Math.abs(.095 * (1.2 / 1.2) - .115 * hipK);
    const squatOk = comErr < .042 && drive >= .70;
    const ok = climbOk && squatOk;
    return { ok, task, tripped, comErr, score: (ok ? 5 : 0) + (climbOk ? 2 : 0) + (squatOk ? 2 : 0) - comErr * 25 - (tripped ? 3 : 0) };
  }

  // 6. 安全跌倒卸力與自主爬起（Safe Fall Chin-Tuck & Quadrupedal Get-Up）
  const tuck = mix(d.fallTuck, .15, 1.15);
  const pushUp = mix(d.getUpPush, .35, 1.35);
  const headImpact = 3.6 * Math.max(.25, 1 - .62 * tuck); // < 1.8 m/s 才安全不撞頭
  const safeFall = headImpact < 1.8 && tuck <= 1.08;
  const riseMargin = pushUp * 1.15 - massScale * .85;
  const gotUp = riseMargin > .10 && pushUp <= 1.25;
  const ok = safeFall && gotUp;
  return { ok, task, headImpact, gotUp, score: (ok ? 5 : 0) + Math.max(0, 2.5 - headImpact) + clamp(riseMargin * 4, -2, 2) };
}

export function interactTry(dials = {}, { task = "bimanual", grip = .65, latencyMs = 16, slosh = .8 } = {}) {
  const d = { ...INTERACT0, ...dials };
  const dt = 1 / 240;

  if (task === "bimanual") {
    // 7. 雙手非對稱協同：左手穩扶 0.28kg 輕杯（防滑落防捏碎）＋右手倒茶抵抗延遲與液體晃動
    const clampF = mix(d.holdClamp, 4, 48);
    const syncK = mix(d.pourSync, .35, 1.45);
    const cupNeed = .28 * G / Math.max(.25, grip);
    const cupOk = clampF >= cupNeed * 1.25 && clampF <= 34;
    const latPen = (latencyMs / 1000) * Math.abs(syncK - 1.0) * 8;
    const spillErr = Math.abs(1.0 - syncK) * .35 + slosh * .09 / Math.max(.45, syncK) + latPen;
    const ok = cupOk && spillErr < .15 && syncK >= .75 && syncK <= 1.25;
    return { ok, task, cupOk, spillErr, score: (ok ? 5 : 0) + (cupOk ? 2 : -2) - spillErr * 10 };
  }

  if (task === "handover") {
    // 8. 真人遞物交接：對方在 0.4s 內平穩接過 0.6kg 馬克杯，須在卸載 72%~92% 間放手
    const thr = mix(d.handoverSense, .35, .98); // 卸載比例門檻
    let released = false, dropErr = 0, tugN = 0;
    const mg = .6 * G;
    for (let i = 0; i < 240; i++) {
      const t = i * dt;
      const humanShare = clamp((t - .2) / .42, 0, 1.18);
      const noise = Math.sin(i * 17.3) * .04;
      const sensedUnload = humanShare + noise;
      if (!released && sensedUnload >= thr) {
        released = true;
        if (humanShare < .72) dropErr = .72 - humanShare; // 太早放手，對方還沒接穩就摔杯
      }
      if (!released && humanShare > .96) tugN = Math.max(tugN, (humanShare - .96) * mg * 5.5); // 太晚放手產生拉扯
    }
    const ok = released && dropErr === 0 && tugN < 4.5;
    return { ok, task, released, dropErr, tugN, score: (ok ? 5 : 0) - dropErr * 15 - tugN * .8 - (released ? 0 : 3) };
  }

  if (task === "pushPull") {
    // 9. 推拉 28kg 餐椅／重門（需 45N 水平推力）：前傾角借重力＋腳底摩擦錐不自滑
    const lean = mix(d.pushLean, .04, .42); // rad
    const brace = mix(d.braceFoot, .35, 1.25);
    const needF = 45;
    const horizCap = 66 * G * grip * Math.min(1.05, brace);
    const leanF = 66 * G * Math.sin(lean) * .45;
    const slipped = needF > horizCap * .88;
    const overLean = lean > .34;
    const moved = !slipped && !overLean && leanF >= 26 && brace >= .65;
    const ok = moved;
    return { ok, task, slipped, overLean, leanF, score: (ok ? 5 : 0) + clamp(leanF / 45, 0, 1) * 2 - (slipped ? 3 : 0) - (overLean ? 2.5 : 0) };
  }

  // 10. 人機碰撞安全退讓（Human-Safe Active Compliance）：0.85 m/s 意外碰觸人體，25ms 內降剛度，峰值接觸力 < 28N
  const dropK = mix(d.complyDrop, .1, .92); // 剛度下降比例
  const ySpd = mix(d.yieldSpeed, .25, 1.45);
  const kEff = 420 * (1 - dropK);
  const peakN = .85 * Math.sqrt(kEff * 4.5) * (1 + latencyMs / 120) / Math.max(.55, Math.min(1.25, ySpd));
  const toppled = ySpd > 1.28 || dropK > .88; // 退讓過猛或完全軟腳會自己跌倒
  const ok = peakN < 28 && !toppled && dropK >= .55;
  return { ok, task, peakN, toppled, score: (ok ? 5 : 0) + Math.max(0, (36 - peakN) / 8) - (toppled ? 3 : 0) };
}
