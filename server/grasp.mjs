// System 1 物理運動小腦（手臂、手腕與抓握）：
// 模擬真實上臂、前臂、手腕與手指握力，帶有關節最大力矩與摩擦滑落物理。
// 同時支援主動練習（gait skill:"grasp"）與日常生活累積的肌肉記憶（跨空間跟隨人物）。
export const GRASP = {
  grip: "握力：手指夾住物品的力道，太輕會從手中滑落，太重會把軟物捏扁或手痠",
  shoulder: "肩膀出力：抬起手臂與重物的力矩，太弱舉不起來，太猛會往上甩飛",
  elbow: "手肘緩衝：放下物品時的吸震阻尼，太硬會重重敲到桌面，太軟會垂下去",
  wrist: "手腕穩度：維持杯碗水平的力道，太弱容易晃灑",
  pronation: "前臂旋前旋後：中立握姿（大拇指朝上）與倒水傾角的微調精度，太偏會手腕翻轉過頭或灑出",
  brace: "核心配重：端重物或邊走邊端時吸收步伐震動的平衡力",
  reach: "出手節奏：伸手靠近物品的快慢，太急容易撞翻"
};
export const GRASP0 = { grip: 35, shoulder: 30, elbow: 30, wrist: 25, pronation: 45, brace: 25, reach: 45 };

const G = 9.81;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (v, a, b) => a + (b - a) * clamp(v, 0, 100) / 100;
const r1 = (v) => Math.round(v * 10) / 10;

// 物理模擬一次精細操控（伸手抓握 → 抬起維持／精準倒水／步行防震 → 輕放桌面，240Hz，耗時 < 1ms）
export function graspTry(dials = {}, { kg = 1.2, grip = .5, fragile = false, pour = false, strideShock = 0, tired = 0, twoHand = kg >= 1.5, seconds = 2.6, latencyMs = 0, slosh = 0, noise = 0 } = {}) {
  const d = { ...GRASP0, ...dials };
  const weak = 1 - .42 * clamp(tired, 0, 100) / 100;
  const hands = twoHand ? 2 : 1;
  // 關節最大力矩（N·m）與握力上限（N）
  const capS = (twoHand ? 68 : 38) * weak;
  const capE = (twoHand ? 46 : 25) * weak;
  const capW = (twoHand ? 15 : 8.5) * weak;
  const slipNeed = kg * G / Math.max(.18, grip);
  // 觸覺力控夾爪（Tactile-Adaptive Pinch）：依物品重量估測所需止滑力再乘上握力安全係數，
  // 握力旋鈕太低會滑落、太高會把脆弱杯具捏碎，居中才能同時穩拿輕脆馬克杯與 4.5kg 雙手餐椅
  const safety = mix(d.grip, .55, 3.6);
  const pinch = Math.min(95 * hands, Math.max(mix(d.grip, 10, 42) * hands, slipNeed * safety)) * weak;

  // 模擬手臂抬升高度 y（目標 0.32m）、手腕傾角 tilt、前臂旋前旋後誤差 proErr、緩衝與步行步伐震動
  const dt = 1 / 240, N = Math.round(seconds / dt);
  const effMass = kg + 1.4 * hands;
  const kpS = mix(d.shoulder, 35, 220) * hands * weak;
  const kdE = mix(d.elbow, 6, 48) * hands * weak;
  const kpW = mix(d.wrist, 8, 65) * hands * weak;
  const kdW = Math.sqrt(kpW) * 1.4;
  const braceK = mix(d.brace, .15, 1.0);
  const speedK = mix(d.reach, .6, 2.2);
  // 前臂中立位／旋前控制：50 附近最貼近自然中立握姿，過高過低會在倒水或端杯時出現過度旋後／旋前
  const proGain = mix(d.pronation ?? 45, .45, 1.55);
  const proErr = Math.abs(proGain - 1.0) * (pour ? .42 : .16);

  let y = 0, vy = 0, tilt = (kg * .06) / (hands * braceK) + proErr * .5, wt = 0;
  let sloshA = 0, sloshV = 0;
  const dlyN = Math.max(0, Math.min(12, Math.round((latencyMs || 0) * .24))), wBuf = dlyN ? Array.from({ length: dlyN }, () => [tilt, 0]) : null; let wIdx = 0;
  let maxTilt = Math.abs(tilt), maxImpact = 0, dropped = false, crushed = false, knocked = false, spilled = false;
  let peakS = 0, peakE = 0, peakW = 0, joules = 0, settled = 0;

  // 檢驗出手是否過急撞倒輕物
  if (speedK > 1.85 && kg < .6 && d.elbow < 35) knocked = true;
  // 檢驗過猛捏扁脆弱品
  if (fragile && pinch > Math.max(45, slipNeed * 3.2)) crushed = true;

  for (let i = 0; i < N; i++) {
    const t = i * dt;
    // 0..0.9s 抬起，0.9..1.7s 穩端（或精準倒水／步行防震），1.7..2.6s 放回桌面
    const targetY = t < .9 ? .32 * Math.min(1, t / (.85 / Math.max(.65, speedK * .65)))
      : t < 1.7 ? .32
      : Math.max(0, .32 * (1 - (t - 1.7) / .7));
    const gravF = effMass * G;
    // 整合階段：步伐垂直衝擊透過核心配重 braceK 衰減後傳到手臂
    const walkBump = strideShock > 0 ? Math.sin(t * 17.5) * strideShock * effMass * (1 - .62 * braceK) : 0;
    const rawF = kpS * (targetY - y) - kdE * vy + gravF * (.65 + .35 * braceK);
    const maxLiftF = Math.min(capS, capE * 1.45) / .36;
    const F = clamp(rawF, -maxLiftF * .4, maxLiftF);
    const ay = (F - gravF + walkBump) / effMass;
    vy += ay * dt;
    y += vy * dt;

    // 接觸桌面時的撞擊檢查
    if (y <= 0 && vy < 0) {
      if (t > 1.5) maxImpact = Math.max(maxImpact, -vy * Math.max(.5, kg));
      y = 0; vy = 0;
    }

    // 動態加速度過大或握力不足會導致脫手滑落
    const dynNeed = kg * Math.max(G, G + Math.abs(ay) * 1.4) / Math.max(.18, grip);
    if (t > .12 && y > .05 && pinch < dynNeed * .88) dropped = true;

    // 手腕水平／倒水傾角穩定度（受重心、前臂旋前誤差與步伐震動影響；PD 軌跡追蹤含目標角速度 targetVel，避免阻尼拖慢正常倒水動作）
    const pourPhase = pour ? clamp((t - .88) / .30, 0, 1) * clamp((1.78 - t) / .24, 0, 1) : 0;
    const pourVel = pour ? (t > .88 && t < 1.18 ? 1 / .30 : t > 1.54 && t < 1.78 ? -1 / .24 : 0) : 0;
    const idealTilt = .58 * pourPhase;
    const targetTilt = idealTilt * proGain, targetVel = .58 * pourVel * proGain;
    // 液體晃動（Slosh）：二階阻尼鐘擺模擬杯／壺中液體慣性晃動回傳手腕力矩
    let sloshTq = 0;
    if (slosh > 0) {
      const sAcc = -380 * (sloshA - tilt * .5) - 6.5 * sloshV - ay * 1.4 - (strideShock > 0 ? Math.sin(t * 17.5) * strideShock * 1.8 : 0);
      sloshV += sAcc * dt;
      sloshA = clamp(sloshA + sloshV * dt, -.6, .6);
      sloshTq = slosh * kg * G * .042 * Math.sin(sloshA);
    }
    let tiltS = tilt, wtS = wt;
    if (dlyN || noise > 0) {
      const nz = noise ? Math.sin(i * 19.37 + 1.1) * noise : 0;
      if (dlyN) { const old = wBuf[wIdx]; tiltS = old[0]; wtS = old[1]; wBuf[wIdx] = [tilt + nz, wt + nz * 3]; wIdx = (wIdx + 1) % dlyN; }
      else { tiltS += nz; wtS += nz * 3; }
    }
    const distTorque = kg * G * .06 * (1 - .45 * braceK) + (ay * kg * .025) + sloshTq + (strideShock > 0 ? Math.cos(t * 17.5) * strideShock * kg * .028 * (1 - .55 * braceK) : 0);
    const wCtrl = clamp(-kpW * (tiltS - targetTilt) - kdW * (wtS - targetVel), -capW, capW);
    const I = Math.max(.02, kg * .04 + .03);
    wt += (distTorque + wCtrl) / I * dt;
    tilt += wt * dt;
    const errTilt = Math.abs(tilt - idealTilt);
    if (y > .08) maxTilt = Math.max(maxTilt, errTilt);
    if ((pour && t >= 1.05 && t <= 1.60 && errTilt > .16) || (strideShock > 0 && t >= .95 && t <= 1.65 && errTilt > .20)) spilled = true;
    if (t >= .9 && t <= 1.7 && Math.abs(y - .32) < .055 && errTilt < .24 && !dropped) settled += dt;

    peakS = Math.max(peakS, Math.abs(F * .36) / capS);
    peakE = Math.max(peakE, Math.abs(kdE * vy * .28) / capE);
    peakW = Math.max(peakW, Math.abs(wCtrl) / capW);
    joules += Math.abs(F * vy) * dt + Math.abs(wCtrl * wt) * dt;
  }

  const ok = !dropped && !knocked && !crushed && !spilled && settled >= .45 && maxTilt < .28 && maxImpact < 1.35;
  const steady = clamp(1 - maxTilt * 2.2 - maxImpact * .28 - (dropped ? .6 : 0) - (knocked ? .4 : 0) - (spilled ? .35 : 0), 0, 1);
  return {
    ok, dropped, knocked, crushed, spilled, twoHand, kg,
    steady: +steady.toFixed(3),
    tiltDeg: Math.round(maxTilt * 57.3),
    impact: +maxImpact.toFixed(2),
    peak: { S: +peakS.toFixed(2), E: +peakE.toFixed(2), W: +peakW.toFixed(2) },
    joules: +Math.max(1, joules).toFixed(1)
  };
}

export function graspFeels(r, was) {
  const L = [];
  if (r.knocked) L.push("出手太急，手指還沒張穩就把東西撞歪了");
  else if (r.dropped) L.push(`拿起來沒多久就從手裡滑掉了（${r1(r.kg)} 公斤，握力不夠或加速度太猛）`);
  else if (r.crushed) L.push("握力下得太重，差點把東西捏壞，手掌也緊繃");
  else if (r.ok) L.push(`${r.twoHand ? "雙手" : "單手"}穩穩端起 ${r1(r.kg)} 公斤又輕輕放好（手腕最大傾斜 ${r.tiltDeg} 度）`);
  else if (r.impact >= 1.35) L.push(`端得起來，可是放下時手肘緩衝不夠，「叩」地一聲敲到桌面（傾斜 ${r.tiltDeg} 度）`);
  else L.push(`勉強端起 ${r1(r.kg)} 公斤，手腕一直晃（傾斜 ${r.tiltDeg} 度），還不夠穩`);
  if (r.peak.S > .92) L.push("肩膀肌肉幾乎繃到極限");
  else if (r.peak.W > .92) L.push("手腕有點吃力");
  if (was !== undefined) L.push(was ? "上一次有拿穩" : "上一次還不夠穩");
  return L.join("。") + "。";
}

// 綜合主動練習與日常生活經驗，算出人物目前的「運動小腦熟練度」（0.15 新手 → 1.0 熟練）
export function skillOf(g) {
  const gr = g?.grasp;
  const xp = gr?.xp ?? 0;
  const okN = gr?.ok ?? 0;
  const practiced = gr?.good ? .35 : 0;
  const fromXp = Math.min(.50, Math.log1p(xp) / Math.log(46) * .50);
  const fromOk = Math.min(.20, okN * .06);
  const bonus = g?.loop ? .06 : 0;
  return +clamp(.18 + practiced + fromXp + fromOk + bonus, .18, 1).toFixed(3);
}
