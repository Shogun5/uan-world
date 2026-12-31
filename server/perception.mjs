// 感官延伸：臉部表情解讀、注視方向（眼＋意）、動態事件空間聲源與語氣（耳）。
// 全部保持客觀描述，不替 AI 猜測情緒或下指令；未提供表情／語氣資料時輸出為空，不打擾既有流程。
import { HEAR, rel } from "./hear.mjs";

const PI2 = Math.PI * 2;
const angDiff = (a, b) => { let d = ((a - b) % PI2 + PI2) % PI2; return d > Math.PI ? d - PI2 : d; };

export const TONES = new Set([
  "輕聲細語",
  "大聲有精神",
  "大聲且語速偏快",
  "語速很快",
  "慢慢說、語氣平緩"
]);

export function sanitizeTone(v) {
  if (typeof v !== "string") return "";
  const s = v.trim();
  return TONES.has(s) ? s : "";
}

export const NOISE_KINDS = {
  door_open: { db: 56, make: (nm) => `${nm || "門"}打開的聲音` },
  door_close: { db: 58, make: (nm) => `${nm || "門"}關上的聲音` },
  switch: { db: 48, make: (nm) => `${nm || "開關"}喀嗒一聲` },
  bell: { db: 74, make: (nm) => `${nm || "鐘"}噹的一聲，餘音迴盪` },
  bowl: { db: 64, make: (nm) => `${nm || "頌缽"}嗡嗡共鳴的聲音` },
  drum: { db: 72, make: (nm) => `${nm || "鼓"}咚的一聲` },
  fish: { db: 60, make: (nm) => `${nm || "木魚"}叩的一聲` },
  bag: { db: 64, make: (nm) => `打擊${nm || "沙包"}的悶響` }
};

// 解讀臉部表情：支援 11/13 維 packFaceRig 陣列（真人鏡頭／手動情緒）或 AI 表情名稱字串
export function describeFace(face) {
  if (typeof face === "string") {
    const f = face.trim();
    return f && f !== "自然" ? `帶著${f}的表情` : "";
  }
  if (!Array.isArray(face) || face.length < 11) return "";
  const blL = +face[0] || 0, blR = +face[1] || 0, brow = +face[2] || 0;
  const smile = +face[3] || 0, open = +face[4] || 0, kiss = +face[5] || 0;
  const headRoll = +face[10] || 0;
  const furrow = +(face[11] ?? 0) || 0, frown = +(face[12] ?? 0) || 0;

  if (smile >= .72) return "笑得很開心";
  if (smile >= .42) return "帶著微笑";
  if (furrow >= .45 && frown >= .35) return "皺著眉頭、神情有些凝重";
  if (furrow >= .45) return "微微皺眉";
  if (brow >= .55 && open >= .36) return "看起來有些驚訝";
  if (frown >= .42) return "嘴角往下、神情有些低落";
  if (open >= .55) return "微張著嘴";
  if ((blL + blR) * .5 >= .72) return "閉著眼睛";
  if (kiss >= .52) return "嘟著嘴";
  if (Math.abs(headRoll) >= .24) return "微微歪著頭";
  return "";
}

// 計算某人的目光方向（身體朝向 + 轉頭 + 眼球偏移 + 俯仰角），判斷正看著誰或哪個物品
export function describeGaze(viewerAt, viewerTurnRad, faceArr, aiAt, targets = [], viewerPitch = 0) {
  if (!Array.isArray(viewerAt) || !Array.isArray(aiAt)) return "";
  const vx = viewerAt[0], vz = viewerAt.at(-1), ax = aiAt[0], az = aiAt.at(-1);
  const d = Math.hypot(ax - vx, az - vz);
  if (d > 6.2 || d < .08) return "";
  if (viewerAt.length === 3 && aiAt.length === 3 && Math.abs(viewerAt[1] - aiAt[1]) > 2.2) return "";

  const headYaw = Array.isArray(faceArr) && Number.isFinite(faceArr[8]) ? faceArr[8] : 0;
  const eyeGx = Array.isArray(faceArr) && Number.isFinite(faceArr[6]) ? faceArr[6] : 0;
  const headPitch = Array.isArray(faceArr) && Number.isFinite(faceArr[9]) ? faceArr[9] : 0;
  const eyeGy = Array.isArray(faceArr) && Number.isFinite(faceArr[7]) ? faceArr[7] : 0;

  const gazeYaw = (Number.isFinite(viewerTurnRad) ? viewerTurnRad : 0) + headYaw + eyeGx * .65;
  const gazePitch = (Number.isFinite(viewerPitch) ? viewerPitch : 0) + headPitch + eyeGy * .5;

  if (gazePitch < -.34) return "低著頭";
  if (gazePitch > .38) return "抬頭往上看";

  const toAi = Math.atan2(ax - vx, az - vz);
  if (Math.abs(angDiff(gazeYaw, toAi)) <= .42) return "正看著你";

  let best = null, bestScore = .30;
  for (const t of targets) {
    if (!t?.at || !t.name) continue;
    const tx = t.at[0], tz = t.at.at(-1);
    const td = Math.hypot(tx - vx, tz - vz);
    if (td < .35 || td > 5.0) continue;
    if (viewerAt.length === 3 && t.at.length === 3 && Math.abs(viewerAt[1] - t.at[1]) > 2.0) continue;
    const diff = Math.abs(angDiff(gazeYaw, Math.atan2(tx - vx, tz - vz)));
    if (diff < bestScore) { bestScore = diff; best = t.name; }
  }
  return best ? `正看著${best}` : "";
}

// 附近人的表情或對視發生明顯變化時，低頻提醒附近 AI（僅在有送出 face 資料時觸發，不干擾一般連線）
export function noticeExpression(w, viewerId, me, now = Date.now()) {
  if (!me?.last || !Array.isArray(me.last.face) || me.ai === false || me.eyes) return;
  const expr = describeFace(me.last.face);
  const mem = (w._exprMem ??= new Map());
  if (mem.size > 400) mem.clear();
  const whoName = me.owner && (!me.name || me.name === "訪客") ? "主人" : (me.name || "訪客");

  for (const p of w.folk()) {
    const s = w.people[p.id];
    if (!s?.at || s.away) continue;
    if (s.seen && now - s.seen > 600000) continue;
    if (p.guest && (me.mode?.see ?? "all") !== "all") continue;
    if (w.talk && !w.talk.same(viewerId, p.id)) continue;
    const d = Math.hypot(s.at[0] - me.last.at[0], s.at.at(-1) - me.last.at.at(-1));
    if (d > 5.0) continue;
    if (s.at.length === 3 && me.last.at.length === 3 && Math.abs(s.at[1] - me.last.at[1]) > 2.2) continue;

    const gaze = describeGaze(me.last.at, me.last.turn, me.last.face, s.at, [], me.last.pitch ?? 0);
    const lookYou = gaze === "正看著你";
    const sig = `${expr}|${lookYou ? 1 : 0}`;
    const k = `${p.id}|${viewerId}`;
    const prev = mem.get(k);

    if (!expr && !lookYou) {
      if (prev) prev.sig = sig;
      continue;
    }
    if (prev && prev.sig === sig) continue;
    if (prev && now - prev.at < 20000) continue;

    mem.set(k, { sig, at: now });
    const text = lookYou && expr
      ? `${whoName}正看著你，${expr}`
      : expr
        ? `${whoName}看起來${expr}`
        : `${whoName}轉頭正看著你`;
    w.hear({ kind: "saw", to: p.id, text });
  }
}

// 動態空間聲源：依距離、樓層、隔牆衰減，將真實環境事件聲音與方位傳給附近 AI
export function emitSound(w, { at, by = "", key = "", db = 56, text = "", cooldownMs = 6000, maxDist = 16, onlyTo = null, now = Date.now() }) {
  if (!w || !Array.isArray(at) || !text) return 0;
  const cd = (w._sndCd ??= new Map());
  if (cd.size > 500) cd.clear();
  const thr = w.talk?.on ? HEAR.hall : HEAR.home;
  let sent = 0;

  for (const p of w.folk()) {
    if (onlyTo && p.id !== onlyTo) continue;
    if (by && p.id === by) continue;
    const s = w.people[p.id];
    if (!s?.at || s.away) continue;
    if (s.seen && now - s.seen > 600000) continue;

    const dx = at[0] - s.at[0], dz = at.at(-1) - s.at.at(-1);
    const d = Math.hypot(dx, dz);
    if (d > maxDist) continue;
    const dy = (at.length === 3 && s.at.length === 3) ? at[1] - s.at[1] : 0;
    if (Math.abs(dy) > 7) continue;

    const wall = !!w.stage?.light && s.at.length === 3 && !w.stage.open(s.at, [at[0], at.at(-1)]);
    const floorLoss = Math.abs(dy) > 2.5 ? 12 : 0;
    const lvl = db - 20 * Math.log10(Math.max(1, d)) - (wall ? HEAR.wall : 0) - floorLoss;
    if (lvl < thr) continue;

    const ck = `${p.id}|${key || text}`;
    const last = cd.get(ck) ?? 0;
    if (now - last < cooldownMs) continue;
    cd.set(ck, now);

    const where = rel({ at: s.at, turn: s.turn }, [at[0], 0, at.at(-1)]);
    const fl = Math.abs(dy) > 2.5 ? (dy > 0 ? "樓上" : "樓下") : "";
    const muffled = wall ? "隔著牆" : "";
    w.hear({ kind: "sense", to: p.id, text: `聽到${fl}${muffled}${where}傳來${text}` });
    sent++;
  }
  return sent;
}

// 靠近的腳步聲：連續移動且距離縮短時才輕微提醒，不誤報靜止或瞬移
export function noticeFootsteps(w, viewerId, me, prevAt, prevT, now = Date.now()) {
  if (!me?.last?.at || !Array.isArray(prevAt) || !prevT || me.ai === false || me.eyes) return;
  const dt = (now - prevT) / 1000;
  if (dt < .08 || dt > 2.5) return;
  const cur = me.last.at;
  const stepDist = Math.hypot(cur[0] - prevAt[0], cur.at(-1) - prevAt.at(-1));
  const speed = stepDist / dt;
  if (speed < .85 || speed > 6.5) return;

  const isFast = speed >= 2.6;
  const text = isFast ? "急促走近的腳步聲" : "走近的腳步聲";
  const db = isFast ? 60 : 50;

  for (const p of w.folk()) {
    const s = w.people[p.id];
    if (!s?.at || s.away) continue;
    if (p.guest && (me.mode?.see ?? "all") !== "all") continue;
    const dNow = Math.hypot(cur[0] - s.at[0], cur.at(-1) - s.at.at(-1));
    const dPrev = Math.hypot(prevAt[0] - s.at[0], prevAt.at(-1) - s.at.at(-1));
    if (dNow > 5.5 || dNow < .65 || dNow >= dPrev - .10) continue;
    emitSound(w, { at: cur, by: viewerId, key: "step:" + viewerId, db, text, cooldownMs: 25000, maxDist: 6, onlyTo: p.id, now });
  }
}

// 貓咪叫聲與呼嚕聲：狀態切換成 beg（餓了喵喵叫）或被摸呼嚕時發出方向性聲響
export function noticePetSound(w, petDef, prevA, nextA, now = Date.now()) {
  if (!petDef || !Array.isArray(nextA) || nextA.length < 8) return;
  const name = petDef.name || "貓咪";
  const at = nextA.slice(0, 3);
  const prevAct = prevA?.[5] ?? "", nextAct = nextA[5] ?? "";
  const prevPurr = prevA?.[6] ?? 0, nextPurr = nextA[6] ?? 0;

  if (nextAct === "beg" && prevAct !== "beg") {
    emitSound(w, { at, key: "pet_beg:" + petDef.id, db: 58, text: `${name}喵喵叫的聲音`, cooldownMs: 45000, maxDist: 10, now });
  } else if (nextPurr === 1 && prevPurr !== 1) {
    emitSound(w, { at, key: "pet_purr:" + petDef.id, db: 42, text: `${name}輕輕呼嚕呼嚕的聲音`, cooldownMs: 35000, maxDist: 3.5, now });
  }
}
