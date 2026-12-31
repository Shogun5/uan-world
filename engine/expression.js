// MediaPipe 52 Blendshape 活表情核心：把 52 個 ARKit 臉部權重轉成萬境人物的表情、眼神、頭勢，
// 也提供照片表情健檢、預設測試表情、講話自動對嘴，以及 VRM / 自帶人物表情驅動。全部在瀏覽器本地運算。

export const ARKIT_52 = [
  "browDownLeft", "browDownRight", "browInnerUp", "browOuterUpLeft", "browOuterUpRight",
  "cheekPuff", "cheekSquintLeft", "cheekSquintRight",
  "eyeBlinkLeft", "eyeBlinkRight", "eyeLookDownLeft", "eyeLookDownRight",
  "eyeLookInLeft", "eyeLookInRight", "eyeLookOutLeft", "eyeLookOutRight",
  "eyeLookUpLeft", "eyeLookUpRight", "eyeSquintLeft", "eyeSquintRight",
  "eyeWideLeft", "eyeWideRight",
  "jawForward", "jawLeft", "jawOpen", "jawRight",
  "mouthClose", "mouthDimpleLeft", "mouthDimpleRight", "mouthFrownLeft", "mouthFrownRight",
  "mouthFunnel", "mouthLeft", "mouthLowerDownLeft", "mouthLowerDownRight",
  "mouthPressLeft", "mouthPressRight", "mouthPucker", "mouthRight",
  "mouthRollLower", "mouthRollUpper", "mouthShrugLower", "mouthShrugUpper",
  "mouthSmileLeft", "mouthSmileRight", "mouthStretchLeft", "mouthStretchRight",
  "mouthUpperUpLeft", "mouthUpperUpRight",
  "noseSneerLeft", "noseSneerRight",
  "tongueOut"
];

const ARKIT_SET = new Set(ARKIT_52);

export const BLENDSHAPE_LABELS = {
  eyeBlinkLeft: "左眨眼", eyeBlinkRight: "右眨眼",
  eyeWideLeft: "左張大眼", eyeWideRight: "右張大眼",
  eyeSquintLeft: "左瞇眼", eyeSquintRight: "右瞇眼",
  browInnerUp: "內抬眉", browOuterUpLeft: "左挑眉", browOuterUpRight: "右挑眉",
  browDownLeft: "左皺眉", browDownRight: "右皺眉",
  jawOpen: "張嘴", mouthSmileLeft: "左微笑", mouthSmileRight: "右微笑",
  mouthFrownLeft: "左撇嘴", mouthFrownRight: "右撇嘴",
  mouthPucker: "噘嘴", mouthFunnel: "圓唇", mouthClose: "抿嘴",
  cheekPuff: "鼓臉頰", cheekSquintLeft: "左笑肌", cheekSquintRight: "右笑肌",
  noseSneerLeft: "左皺鼻", noseSneerRight: "右皺鼻",
  eyeLookUpLeft: "向上看", eyeLookUpRight: "向上看",
  eyeLookDownLeft: "向下看", eyeLookDownRight: "向下看",
  eyeLookInLeft: "往內看", eyeLookOutLeft: "往外看",
  eyeLookInRight: "往內看", eyeLookOutRight: "往外看"
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clamp01 = (v) => (Number.isFinite(v) ? clamp(v, 0, 1) : 0);

/**
 * 把 MediaPipe faceBlendshapes[0].categories 或一般物件正規化成 52 鍵的 [0, 1] 物件。
 */
export function normalizeBlendshapes(raw) {
  const out = {};
  for (const k of ARKIT_52) out[k] = 0;
  if (!raw) return out;
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const k = item?.categoryName ?? item?.name;
      if (k && ARKIT_SET.has(k)) out[k] = clamp01(item.score ?? item.value);
    }
    return out;
  }
  if (Array.isArray(raw.categories)) return normalizeBlendshapes(raw.categories);
  if (typeof raw === "object") {
    for (const k of ARKIT_52) if (k in raw) out[k] = clamp01(raw[k]);
  }
  return out;
}

/**
 * 把 MediaPipe 4x4 臉部變換矩陣轉成 { yaw, pitch, roll }（弳度），限制在自然脖子活動範圍。
 */
export function matrixToHeadPose(mat, { mirror = true } = {}) {
  const d = Array.isArray(mat) || ArrayBuffer.isView(mat) ? mat : mat?.data;
  if (!d || d.length < 16) return null;
  const colMajor = (Math.abs(d[12]) + Math.abs(d[13]) + Math.abs(d[14])) >= (Math.abs(d[3]) + Math.abs(d[7]) + Math.abs(d[11]));
  const at = (r, c) => (colMajor ? d[c * 4 + r] : d[r * 4 + c]);
  const r02 = at(0, 2), r10 = at(1, 0), r11 = at(1, 1), r12 = at(1, 2), r22 = at(2, 2);
  if (![r02, r10, r11, r12, r22].every(Number.isFinite)) return null;
  const pitch = clamp(-Math.asin(clamp(-r12, -1, 1)), -.42, .42);
  const rawYaw = clamp(Math.atan2(r02, r22), -.75, .75);
  const rawRoll = clamp(Math.atan2(r10, r11), -.45, .45);
  return {
    yaw: mirror ? -rawYaw : rawYaw,
    pitch,
    roll: mirror ? -rawRoll : rawRoll
  };
}

/**
 * 將 52 個 ARKit Blendshape 映射到萬境 GNM 人物的臉部通道：
 * - blL / blR：左右眼皮閉合（可獨立眨單眼；微負值代表驚訝睜大眼）
 * - brow：眉毛高低（正值抬眉、微負值皺眉）
 * - smile：嘴角表情（正值微笑、微負值撇嘴／難過）
 * - open：下巴張開（連動牙齒與牙齦顯示）
 * - kiss：噘嘴與圓唇
 * - gx / gy：左右眼珠視線方向
 */
export function mapBlendshapesToRig(raw, { mirror = false } = {}) {
  const b = normalizeBlendshapes(raw);
  const L = (a, c) => (mirror ? c : a);
  const R = (a, c) => (mirror ? a : c);

  const blinkL = L(b.eyeBlinkLeft, b.eyeBlinkRight);
  const blinkR = R(b.eyeBlinkLeft, b.eyeBlinkRight);
  const squintL = L(b.eyeSquintLeft, b.eyeSquintRight);
  const squintR = R(b.eyeSquintLeft, b.eyeSquintRight);
  const wideL = L(b.eyeWideLeft, b.eyeWideRight);
  const wideR = R(b.eyeWideLeft, b.eyeWideRight);

  // MediaPipe 的 eyeBlink 在完全閉眼時常落在 0.72~0.95，稍微拉抬讓閉眼乾脆
  const lidCurve = (bl, sq, wd) => {
    const shut = clamp(bl * 1.18 + sq * .26 - wd * .32, -.28, 1.05);
    return shut > .65 ? clamp(shut + (shut - .65) * .35, -.28, 1.05) : shut;
  };
  const blL = lidCurve(blinkL, squintL, wideL);
  const blR = lidCurve(blinkR, squintR, wideR);

  const browUp = b.browInnerUp * .65 + (b.browOuterUpLeft + b.browOuterUpRight) * .28;
  const browDown = (b.browDownLeft + b.browDownRight) * .5;
  const brow = clamp(browUp * 1.15 - browDown * .38, -.35, 1.18);
  const furrow = clamp(browDown * 1.15 + (b.noseSneerLeft + b.noseSneerRight) * .18, 0, 1.15);

  const smileAvg = (b.mouthSmileLeft + b.mouthSmileRight) * .5;
  const cheekSq = (b.cheekSquintLeft + b.cheekSquintRight) * .5;
  const frownAvg = (b.mouthFrownLeft + b.mouthFrownRight) * .5;
  const pressAvg = (b.mouthPressLeft + b.mouthPressRight) * .5;
  const sneerAvg = (b.noseSneerLeft + b.noseSneerRight) * .5;
  const smile = clamp(smileAvg * 1.08 + cheekSq * .24 - frownAvg * .35 - pressAvg * .15, -.25, 1.2);
  const frown = clamp(frownAvg * 1.12 + pressAvg * .28 + sneerAvg * .14 - smileAvg * .35, 0, 1.1);

  const open = clamp(b.jawOpen * 1.22 - b.mouthClose * .62 + b.mouthFunnel * .14 + (b.mouthLowerDownLeft + b.mouthLowerDownRight) * .08, 0, 1.1);
  const kiss = clamp(b.mouthPucker * 1.05 + b.mouthFunnel * .48 + b.cheekPuff * .18 - smileAvg * .25, 0, 1.1);

  // 視線方向：左右眼平均，避免鬥雞眼
  const gazeLeftX = b.eyeLookOutLeft - b.eyeLookInLeft;
  const gazeRightX = b.eyeLookInRight - b.eyeLookOutRight;
  const rawGx = (gazeLeftX + gazeRightX) * .5;
  const rawGy = ((b.eyeLookUpLeft + b.eyeLookUpRight) - (b.eyeLookDownLeft + b.eyeLookDownRight)) * .5;
  const gx = clamp((mirror ? -rawGx : rawGx) * .42, -.42, .42);
  const gy = clamp(rawGy * .30, -.28, .28);

  return { blL, blR, brow, smile, open, kiss, gx, gy, furrow, frown };
}

/**
 * 將即時表情通道與頭勢壓成 13 個小數（約 65 bytes），透過 /api/here 同步給同世界的其他訪客。
 */
export function packFaceRig(rig, headPose) {
  if (!rig) return null;
  const r2 = (v) => Math.round((Number.isFinite(v) ? v : 0) * 100) / 100;
  return [
    r2(clamp(rig.blL, -.3, 1.1)),
    r2(clamp(rig.blR, -.3, 1.1)),
    r2(clamp(rig.brow, -.4, 1.2)),
    r2(clamp(rig.smile, -.3, 1.25)),
    r2(clamp(rig.open, 0, 1.15)),
    r2(clamp(rig.kiss, 0, 1.15)),
    r2(clamp(rig.gx, -.45, .45)),
    r2(clamp(rig.gy, -.32, .32)),
    r2(clamp(headPose?.yaw ?? 0, -.75, .75)),
    r2(clamp(headPose?.pitch ?? 0, -.42, .42)),
    r2(clamp(headPose?.roll ?? 0, -.45, .45)),
    r2(clamp(rig.furrow ?? 0, 0, 1.15)),
    r2(clamp(rig.frown ?? 0, 0, 1.15))
  ];
}

/**
 * 解開同世界訪客送來的精簡表情陣列（相容 11 或 13 欄）。
 */
export function unpackFaceRig(arr) {
  if (!Array.isArray(arr) || arr.length < 11 || !arr.every((v) => Number.isFinite(v))) return null;
  return {
    rig: {
      blL: clamp(arr[0], -.3, 1.1),
      blR: clamp(arr[1], -.3, 1.1),
      brow: clamp(arr[2], -.4, 1.2),
      smile: clamp(arr[3], -.3, 1.25),
      open: clamp(arr[4], 0, 1.15),
      kiss: clamp(arr[5], 0, 1.15),
      gx: clamp(arr[6], -.45, .45),
      gy: clamp(arr[7], -.32, .32),
      furrow: clamp(arr[11] ?? 0, 0, 1.15),
      frown: clamp(arr[12] ?? 0, 0, 1.15)
    },
    headPose: {
      yaw: clamp(arr[8], -.75, .75),
      pitch: clamp(arr[9], -.42, .42),
      roll: clamp(arr[10], -.45, .45)
    }
  };
}

/**
 * 疊加「情緒基底」與「講話嘴型」：讓 AI 可以一邊害羞、驚訝或皺眉，一邊自然對嘴說話。
 */
export function combineMoodAndSpeech(moodBs, speechBs) {
  if (!moodBs) return speechBs;
  if (!speechBs) return moodBs;
  const out = normalizeBlendshapes(moodBs);
  const sp = normalizeBlendshapes(speechBs);
  for (const k of ["jawOpen", "mouthFunnel", "mouthPucker", "mouthClose", "mouthLowerDownLeft", "mouthLowerDownRight"]) {
    out[k] = clamp01(Math.max(out[k] * .4, sp[k]));
  }
  out.mouthSmileLeft = clamp01(out.mouthSmileLeft * .75 + sp.mouthSmileLeft * .35);
  out.mouthSmileRight = clamp01(out.mouthSmileRight * .75 + sp.mouthSmileRight * .35);
  out.browInnerUp = clamp01(Math.max(out.browInnerUp, sp.browInnerUp));
  return out;
}

/**
 * 檢查照片裡是否帶有明顯表情（微笑、張嘴、瞇眼、挑眉或皺眉、噘嘴）。
 * 越接近自然放鬆的中性表情，做成 3D 後再用 52 Blendshape 驅動活表情會越自然。
 */
export function checkPhotoExpression(raw) {
  const b = normalizeBlendshapes(raw);
  const issues = [];
  let penalty = 0;

  const smile = (b.mouthSmileLeft + b.mouthSmileRight) * .5;
  if (smile > .36) {
    const pct = Math.round(smile * 100);
    issues.push({ key: "smile", level: smile > .6 ? "warn" : "info", score: smile, text: `照片裡有明顯微笑（約 ${pct}%），做成 3D 後不笑時也會帶著笑意；想讓表情變化更自然，可換一張放鬆正面照。` });
    penalty += Math.min(35, Math.round((smile - .25) * 55));
  }
  if (b.jawOpen > .18) {
    const pct = Math.round(b.jawOpen * 100);
    issues.push({ key: "jawOpen", level: "warn", score: b.jawOpen, text: `照片裡嘴巴有張開（約 ${pct}%），建議換一張自然閉嘴的照片，講話對嘴會更自然。` });
    penalty += Math.min(35, Math.round((b.jawOpen - .1) * 70));
  }
  const blink = Math.max(b.eyeBlinkLeft, b.eyeBlinkRight);
  if (blink > .42) {
    issues.push({ key: "blink", level: "warn", score: blink, text: "照片裡眼睛偏瞇或閉著，換一張自然睜眼的照片，眨眼和眼神會更生動。" });
    penalty += Math.min(30, Math.round((blink - .3) * 50));
  }
  const browMove = Math.max(b.browInnerUp, (b.browDownLeft + b.browDownRight) * .5);
  if (browMove > .44) {
    issues.push({ key: "brow", level: "info", score: browMove, text: "照片裡眉毛有明顯挑起或皺眉，表情放鬆一點會更像平常的你。" });
    penalty += Math.min(20, Math.round((browMove - .35) * 35));
  }
  if (b.mouthPucker > .40) {
    issues.push({ key: "pucker", level: "info", score: b.mouthPucker, text: "照片裡有噘嘴，換一張嘴唇放鬆的照片會更自然。" });
    penalty += Math.min(20, Math.round((b.mouthPucker - .3) * 35));
  }

  const score = clamp(100 - penalty, 15, 100);
  const ok = issues.every((x) => x.level !== "warn");
  const summary = issues.length ? issues.map((x) => x.text).join(" ") : "照片表情自然放鬆，很適合做 52 活表情基底。";
  return { ok, score, issues, summary };
}

/**
 * 列出目前數值最高的幾個 Blendshape（給預覽畫面即時顯示用）。
 */
export function topBlendshapes(raw, limit = 4, minScore = .08) {
  const b = normalizeBlendshapes(raw);
  return ARKIT_52
    .map((key) => ({ key, label: BLENDSHAPE_LABELS[key] ?? key, score: b[key] }))
    .filter((x) => x.score >= minScore)
    .sort((a, c) => c.score - a.score)
    .slice(0, limit);
}

/**
 * 講話自動對嘴＋語氣微表情：根據正在說的文字與播放時間產生 52 Blendshape。
 * 讓萬境裡每個開口說話的 AI（小湖、Muse、Gemini）或訪客都有自然的嘴型、停頓與神情。
 */
export function speechBlendshapes(text, elapsed, total) {
  const bs = normalizeBlendshapes(null);
  const s = String(text ?? "").trim();
  if (!s || elapsed < 0 || total <= 0 || elapsed > total) return bs;

  // 說話總長：字數越多節奏越自然；最後收尾時讓嘴巴平順合起來
  const speakEnd = Math.min(total * .86, Math.max(.9, s.length * .145 + .35));
  if (elapsed >= speakEnd) return bs;

  const fadeIn = clamp(elapsed / .12, 0, 1);
  const fadeOut = clamp((speakEnd - elapsed) / .24, 0, 1);
  const env = fadeIn * fadeOut;

  // 依目前時間對應到的字元決定嘴型與標點停頓
  const pos = clamp(elapsed / Math.max(.2, speakEnd), 0, .9999) * s.length;
  const idx = Math.floor(pos);
  const frac = pos - idx;
  const ch = s[idx] ?? "";

  const isPause = /[\s，,、；;。\.！？!?…—\-：:「」『』（）()]/.test(ch);
  const isRound = /[喔哦噢嗚烏湖屋路露都多做坐走口歐優有魚雨雲運oOuUwW0]/.test(ch);
  const isWide = /[啊阿哈大發他她家下花茶嗎吧啦哪呀aAeE]/.test(ch);
  const isClose = /[嗯唔姆門媽美每比不把白爬怕平朋mMbBpP]/.test(ch);

  // 每個音節內有自然的開合波峰（不會僵硬定格）
  const pulse = Math.sin(frac * Math.PI);
  const shimmer = .82 + .18 * Math.sin(elapsed * 19.3 + idx * 1.7);

  if (!isPause) {
    const baseOpen = isWide ? .62 : isRound ? .38 : isClose ? .18 : .44;
    bs.jawOpen = clamp01(baseOpen * pulse * shimmer * env);
    bs.mouthFunnel = clamp01((isRound ? .55 : .14) * pulse * env);
    bs.mouthPucker = clamp01((isRound ? .42 : .06) * pulse * env);
    bs.mouthClose = clamp01((isClose ? .45 * (1 - pulse) : .05) * env);
    bs.mouthLowerDownLeft = bs.mouthLowerDownRight = clamp01(bs.jawOpen * .35);
  } else {
    bs.mouthClose = clamp01(.2 * env);
  }

  // 依整句語氣帶一點溫和的微表情
  const happy = /[哈呵嘻笑開心喜歡太棒讚晚安早安謝謝～~！!♡♥]/.test(s);
  const ask = /[？?嗎呢吧]/.test(s);
  const shy = /害羞|臉紅|不好意思|嘿嘿|人家/.test(s);
  const surprise = /驚訝|真的假的|天啊|哇|嚇|居然|竟然/.test(s);
  const sad = /抱歉|對不起|難過|可惜|委屈|嗚|累/.test(s);
  const angry = /生氣|討厭|哼|太過分/.test(s);
  const soft = /[…嗯想覺得好像]/.test(s);

  const smileAmt = (happy || shy ? .45 : sad || angry ? .02 : .20) * (1 - bs.jawOpen * .25) * env;
  bs.mouthSmileLeft = bs.mouthSmileRight = clamp01(smileAmt);
  bs.cheekSquintLeft = bs.cheekSquintRight = clamp01(smileAmt * .5);

  const browWave = (.5 + .5 * Math.sin(elapsed * 2.4)) * env;
  if (surprise) {
    bs.eyeWideLeft = bs.eyeWideRight = clamp01(.55 * env);
    bs.browInnerUp = clamp01(.58 * env);
    bs.browOuterUpLeft = bs.browOuterUpRight = clamp01(.48 * env);
  } else if (angry) {
    bs.browDownLeft = bs.browDownRight = clamp01(.58 * env);
    bs.mouthFrownLeft = bs.mouthFrownRight = clamp01(.28 * env);
  } else if (sad) {
    bs.browInnerUp = clamp01(.45 * env);
    bs.browDownLeft = bs.browDownRight = clamp01(.22 * env);
    bs.mouthFrownLeft = bs.mouthFrownRight = clamp01(.38 * env);
  } else if (ask) {
    bs.browInnerUp = clamp01(.28 * browWave + .10 * env);
    bs.browOuterUpLeft = bs.browOuterUpRight = clamp01(.18 * browWave);
  } else if (happy) {
    bs.browInnerUp = clamp01(.16 * browWave);
    bs.browOuterUpLeft = bs.browOuterUpRight = clamp01(.16 * browWave);
  } else if (soft) {
    bs.browInnerUp = clamp01(.10 * browWave);
  }
  if (shy) {
    bs.eyeLookOutLeft = bs.eyeLookInRight = clamp01(.28 * env);
    bs.eyeLookDownLeft = bs.eyeLookDownRight = clamp01(.22 * env);
  }

  return bs;
}

export const AI_MOODS = ["自然", "微笑", "開心", "驚訝", "眨眼", "思考", "害羞", "委屈", "生氣"];
export const EXPRESSION_PRESETS = ["自然", "微笑", "開心", "驚訝", "眨眼", "思考", "害羞", "委屈", "生氣", "說話"];

/**
 * 預覽用活表情預設（依時間 t 秒產生微動態 52 Blendshape 與選用頭勢）。
 * 「自然」回傳 null，代表交還給角色本身的呼吸與自動眨眼。
 */
export function presetBlendshapes(name, t = 0) {
  if (!name || name === "自然") return null;
  if (name === "說話") {
    const sample = "嗨，很高興在萬境見到你！今天的湖邊微風很舒服，要一起散步嗎？";
    const dur = 6.2;
    return { bs: speechBlendshapes(sample, t % dur, dur), headPose: { yaw: Math.sin(t * .9) * .08, pitch: Math.sin(t * 1.5) * .04, roll: Math.sin(t * .7) * .04 } };
  }
  const bs = normalizeBlendshapes(null);
  const breath = .5 + .5 * Math.sin(t * 2.1);
  let headPose = null;
  if (name === "微笑") {
    const s = .55 + .10 * breath;
    bs.mouthSmileLeft = bs.mouthSmileRight = s;
    bs.cheekSquintLeft = bs.cheekSquintRight = .32 + .08 * breath;
    bs.eyeSquintLeft = bs.eyeSquintRight = .18;
    bs.browInnerUp = .10;
    headPose = { yaw: Math.sin(t * .8) * .06, pitch: .02, roll: .04 * Math.sin(t * .6) };
  } else if (name === "開心") {
    const s = .82 + .10 * breath;
    bs.mouthSmileLeft = bs.mouthSmileRight = s;
    bs.cheekSquintLeft = bs.cheekSquintRight = .58;
    bs.eyeSquintLeft = bs.eyeSquintRight = .34;
    bs.jawOpen = .22 + .08 * breath;
    bs.browInnerUp = .24;
    bs.browOuterUpLeft = bs.browOuterUpRight = .26;
    headPose = { yaw: Math.sin(t * 1.1) * .08, pitch: -.03, roll: .06 * Math.sin(t * .9) };
  } else if (name === "驚訝") {
    const k = .82 + .12 * Math.sin(t * 2.8);
    bs.eyeWideLeft = bs.eyeWideRight = .88 * k;
    bs.browInnerUp = .85 * k;
    bs.browOuterUpLeft = bs.browOuterUpRight = .78 * k;
    bs.jawOpen = .68 * k;
    bs.mouthFunnel = .35 * k;
    headPose = { yaw: 0, pitch: -.08, roll: .03 * Math.sin(t * 1.3) };
  } else if (name === "眨眼") {
    // 週期性左眼俏皮眨眼，右眼保持張開
    const cyc = t % 2.4;
    const wink = cyc < 1.25 ? Math.sin(clamp(cyc / 1.25, 0, 1) * Math.PI) : 0;
    bs.eyeBlinkLeft = clamp01(wink * .98);
    bs.cheekSquintLeft = clamp01(wink * .55);
    bs.mouthSmileLeft = clamp01(.52 + wink * .28);
    bs.mouthSmileRight = clamp01(.32 + wink * .15);
    bs.browOuterUpRight = clamp01(.22 + wink * .25);
    headPose = { yaw: .07 * wink, pitch: .02, roll: -.10 * wink };
  } else if (name === "思考") {
    bs.browDownLeft = .58;
    bs.browDownRight = .62;
    bs.browInnerUp = .15;
    bs.eyeLookUpLeft = bs.eyeLookUpRight = .45;
    bs.eyeLookOutRight = bs.eyeLookInLeft = .38;
    bs.mouthPucker = .36 + .08 * breath;
    bs.mouthFrownLeft = bs.mouthFrownRight = .35;
    headPose = { yaw: -.12, pitch: -.05, roll: .11 };
  } else if (name === "害羞") {
    bs.mouthSmileLeft = bs.mouthSmileRight = .56 + .08 * breath;
    bs.cheekSquintLeft = bs.cheekSquintRight = .46;
    bs.eyeSquintLeft = bs.eyeSquintRight = .24;
    bs.eyeLookOutLeft = bs.eyeLookInRight = .42;
    bs.eyeLookDownLeft = bs.eyeLookDownRight = .30;
    bs.browInnerUp = .18;
    headPose = { yaw: .11, pitch: .08, roll: -.10 + .03 * Math.sin(t * 1.1) };
  } else if (name === "委屈") {
    bs.browInnerUp = .72 + .08 * breath;
    bs.browDownLeft = bs.browDownRight = .32;
    bs.mouthFrownLeft = bs.mouthFrownRight = .78 + .08 * breath;
    bs.mouthPucker = .24;
    bs.eyeLookDownLeft = bs.eyeLookDownRight = .32;
    headPose = { yaw: -.04, pitch: .09, roll: .08 };
  } else if (name === "生氣") {
    bs.browDownLeft = bs.browDownRight = .92;
    bs.eyeSquintLeft = bs.eyeSquintRight = .42;
    bs.noseSneerLeft = bs.noseSneerRight = .45;
    bs.mouthFrownLeft = bs.mouthFrownRight = .64;
    bs.mouthPressLeft = bs.mouthPressRight = .55;
    headPose = { yaw: 0, pitch: .06, roll: -.03 * Math.sin(t * 2.2) };
  }
  return { bs, headPose };
}

/**
 * 替自帶的 .glb / .vrm 角色建立可驅動的 Morph Target 索引（相容 ARKit 52 與 VRM 0.x/1.0 命名）。
 */
export function collectMorphTargets(model) {
  const list = [];
  if (!model?.traverse) return list;
  model.traverse((o) => {
    if (!o.isMesh || !o.morphTargetDictionary || !o.morphTargetInfluences) return;
    const dict = o.morphTargetDictionary;
    const lower = new Map();
    for (const [name, idx] of Object.entries(dict)) lower.set(name.toLowerCase().replace(/[^a-z0-9]/g, ""), idx);
    if (lower.size) list.push({ mesh: o, dict, lower });
  });
  return list;
}

const VRM_ALIASES = {
  eyeBlinkLeft: ["eyeblinkleft", "blinkleft", "blinkl", "winkleft"],
  eyeBlinkRight: ["eyeblinkright", "blinkright", "blinkr", "winkright"],
  jawOpen: ["jawopen", "aa", "a", "fclmtha", "mouthopen"],
  mouthFunnel: ["mouthfunnel", "oh", "o", "fclmtho"],
  mouthPucker: ["mouthpucker", "ou", "u", "fclmthu"],
  mouthSmileLeft: ["mouthsmileleft", "happy", "joy", "smile", "fclalljoy"],
  mouthSmileRight: ["mouthsmileright", "happy", "joy", "smile"],
  mouthFrownLeft: ["mouthfrownleft", "sad", "sorrow", "fclallsorrow"],
  browDownLeft: ["browdownleft", "angry", "fclallangry"],
  eyeWideLeft: ["eyewideleft", "surprised", "fclallsurprised"]
};

/**
 * 將 52 Blendshape 套用到自帶的 .glb / .vrm 模型的 Morph Targets。
 */
export function applyBlendshapesToTargets(targets, raw, alpha = 1) {
  if (!targets?.length) return;
  const bs = raw ? normalizeBlendshapes(raw) : null;
  for (const { mesh, dict, lower } of targets) {
    const inf = mesh.morphTargetInfluences;
    if (!inf) continue;
    const touched = new Set();
    // 1. 直接比對 52 個 ARKit 標準名稱
    for (const k of ARKIT_52) {
      let idx = dict[k];
      if (idx === undefined) idx = lower.get(k.toLowerCase());
      if (idx === undefined) continue;
      const want = bs ? bs[k] : 0;
      inf[idx] = inf[idx] + (want - inf[idx]) * alpha;
      touched.add(idx);
    }
    // 2. 相容 VRM 常見命名（沒被 ARKit 寫到才寫）
    for (const [arkit, aliases] of Object.entries(VRM_ALIASES)) {
      for (const al of aliases) {
        const idx = lower.get(al);
        if (idx === undefined || touched.has(idx)) continue;
        let want = 0;
        if (bs) {
          if (al === "happy" || al === "joy" || al === "smile" || al === "fclalljoy") want = (bs.mouthSmileLeft + bs.mouthSmileRight) * .5;
          else if (al === "sad" || al === "sorrow" || al === "fclallsorrow") want = (bs.mouthFrownLeft + bs.mouthFrownRight) * .5;
          else if (al === "angry" || al === "fclallangry") want = (bs.browDownLeft + bs.browDownRight) * .5;
          else if (al === "surprised" || al === "fclallsurprised") want = Math.max(bs.eyeWideLeft, bs.eyeWideRight, bs.browInnerUp) * .8;
          else want = bs[arkit] ?? 0;
        }
        inf[idx] = inf[idx] + (want - inf[idx]) * alpha;
        touched.add(idx);
      }
    }
    // 3. 常見單一 Blink（左右眼一起眨）
    const blinkAll = lower.get("blink") ?? lower.get("fcleyeclose");
    if (blinkAll !== undefined && !touched.has(blinkAll)) {
      const want = bs ? (bs.eyeBlinkLeft + bs.eyeBlinkRight) * .5 : 0;
      inf[blinkAll] = inf[blinkAll] + (want - inf[blinkAll]) * alpha;
    }
  }
}
