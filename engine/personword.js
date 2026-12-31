// 做人物的提示詞：選好性別、體型、臉從哪裡來，組成一段可以整段複製給畫圖 AI 的話。
import { HAIR } from "./outfit.js"; export const SELF = "AI 自己決定";
export const PICK = {
  sex: { 女: "woman", 男: "man", "AI 自己決定": "" },
  build: { 一般: "average build", 纖細: "slim build", 結實: "fit, lightly muscular build", 豐滿: "full, curvy build", 壯碩: "large, broad, heavy build", "AI 自己決定": "" },
  face: { 我的自拍照: "self", 我選的照片: "photo", "AI 自己決定": "ai", 我用文字描述: "word" },
};
export function personPrompt({ sex = "女", build = "一般", face = "我的自拍照", height = "", hair = "", note = "" } = {}) {
  const S = PICK.sex[sex] ?? "", B = PICK.build[build] ?? "", F = PICK.face[face] ?? "self", mine = F === "self" || F === "photo", t = (v, n) => String(v ?? "").replace(/[`\r\n]+/g, " ").trim().slice(0, n), h = +height >= 120 && +height <= 220 ? Math.round(+height) : 0, one = `one real-looking adult ${S || "person"}${B ? ", " + B : ""}`, G = mine ? "Image 2" : "Image 1";
  const hairAI = !hair || hair === SELF, tallAI = !h;
  const ask = [mine ? "附圖 1 是本人的照片（本人同意使用），附圖 2 是姿勢輪廓。" : "附圖 1 是姿勢輪廓。", "人物一定是成年人。"];
  if (!S) ask.push("性別由你自己決定，選你覺得最像你的。"); if (!B) ask.push("體型由你自己決定，自然、健康就好。");
  if (F === "ai") ask.push("臉由你自己決定：想一想你希望別人看到什麼樣的你，設計一張原創、好看、自然的臉，不要像任何真實的人或有名的角色。先用兩三句話告訴我你選了什麼，再開始畫。"); if (F === "word") ask.push(`臉照這段描述，不要像任何真實的人或有名的角色：${t(note, 300) || "（在這裡寫臉的樣子）"}`);
  if (tallAI) ask.push(mine ? "身高由你自己決定：看照片裡的人估一個自然的成年人身高。" : "身高由你自己決定，選適合這個人的成年人身高（140 到 210 公分）。"); if (hairAI) ask.push(`髮型和髮色由你自己決定，髮型從這些裡面挑一個最適合的：${HAIR.join("、")}。`);
  const who = mine ? "the same adult person from image 1, same facial features" : one + (F === "word" ? ", matching the description above" : ", an original face you designed") + ", the same person in every image";
  return `請用我附的圖，依序幫我做 6 張圖。這些圖會拿去做成 3D 人物，所以要乾淨、對稱、光線平均。六張必須是同一個人。
${ask.join("\n")}

${mine ? "Image 1 is the person. " : ""}${G} is a pose guide only: copy its pose and framing${B || S ? " and rough body proportions" : ""}, not its flat color or outline.

【圖 1：臉部正面】最重要
Photorealistic front-facing head shot of ${who}. Looking straight into the camera, head perfectly level, not tilted or turned. Hair very short or tightly pulled back so the whole forehead, hairline and both ears are visible. Relaxed face, mouth closed, very slight smile, eyes open naturally. ${S === "man" ? "Clean groomed look: clear upper lash line, neat natural eyebrows, natural lips, clean shaven." : S === "woman" ? "Clean light makeup: thin defined upper eyeliner, natural lashes, neat soft brown eyebrows, soft rose lips." : "Clean groomed look: clear defined upper lash line, neat natural eyebrows, natural lip color, no beard."} Natural skin with fine texture, even skin tone on face and neck. Soft even frontal light, no hard shadows, no strong highlights, no colored light, no glow around the head. Plain light grey background. No glasses, no jewelry, no text. Square image, head and neck fill the frame, long-lens look with no wide-angle distortion.

【圖 2：全身正面】
Same person${B ? ", " + B : ""}, same face, hair very short or tightly pulled back, wearing a plain beige opaque skin-tight full body suit, standing in exactly the pose of the guide: facing the camera, both arms out to the sides pointing diagonally down at 45 degrees like the letter A, hands far from the hips, elbows straight, palms down, fingers together, legs straight and slightly apart, barefoot. Whole body from head to feet in frame, camera at waist height. Plain solid pale blue background, soft even light, no shadows.

【圖 3：全身左側】【圖 4：全身右側】【圖 5：全身背面】
Left side view / right side view / back view of the same person in picture 2 of this set. Same suit, same pose, arms still out and down at 45 degrees, standing upright, head to feet in frame. Plain solid pale blue background, soft even light, no shadows.

【圖 6：髮型參考】
Same person, front-facing head and shoulders, now with this hairstyle: ${hairAI ? "the hairstyle and hair color you chose from the list above" : t(hair, 80)}. Hair clearly separated from the background, plain light grey background, soft even light.

做完請自己檢查，不對就重做那一張：
1. 圖 1 額頭、髮際線、兩隻耳朵都看得到，左右亮度一樣，臉沒有歪。
2. 圖 2 到 5 手臂和身體之間看得到背景，頭到腳都在畫面裡。
3. 六張是同一個人、同一種身材。
把 6 張圖分開給我，不要拼在一起。最後單獨寫一行設定給我，照這個格式，把【】換成你決定的內容：
萬境設定：性別=【女或男】；身高=${h || "【公分，只寫數字】"}；髮型=${hairAI ? "【上面清單裡的名字】" : t(hair, 80)}；髮色=【#rrggbb】`; }
// 把 AI 回的那一行讀回來。貼一大段也可以，用最後一行寫對的；讀不懂的項目就不理它
export function readSet(text) { const o = {}; for (const m of String(text ?? "").slice(0, 20000).matchAll(/(性別|身高|髮型|髮色)\s*[=＝:：]\s*([^；;，,。\n]+)/g)) { const v = m[2].replace(/[`*【】\s]/g, ""); if (m[1] === "性別") { const s = /^(女|woman|female)/i.test(v) ? "女" : /^(男|man|male)/i.test(v) ? "男" : ""; if (s && !/或/.test(v)) o.sex = s; } else if (m[1] === "身高") { const n = parseFloat(v) * (parseFloat(v) < 3 ? 100 : 1); if (n >= 120 && n <= 220) o.height = Math.round(n); } else if (m[1] === "髮型") { if (HAIR.includes(v)) o.hair = v; } else if (/^#[0-9a-f]{6}$/i.test(v)) o.color = v.toLowerCase(); } return o; }
