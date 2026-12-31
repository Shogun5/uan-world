// 打扮與捏臉面板：拆分為「日常打扮（防誤觸安全模式）」與「細修捏臉（摺疊分組＋滑桿鎖定＋危險動作集中進階工具並加確認）」。
import * as T from "three";
import { read } from "./photo.js";
import { READY, MEN, ready } from "./outfit.js";
import { selfie } from "./selfie.js";
import { TAB, prompt } from "./ownbody.js";
import { BROW } from "./brow.js";
import { LIDIN, LIDOUT, LINER } from "./eyeline.js";
import { BRIDGE, EYEUP } from "./bridge.js";
import { SLIDERS, NAMES, WIDE, COLORS, CLOTH, blank } from "./body.js";
import { EXPRESSION_PRESETS, presetBlendshapes } from "./expression.js";
import { CORTEX_PRESETS, cleanCortex, cortexGain } from "./skin.js";

const KEY = "lake-person";
const el = (t, o = {}, ...k) => {
  const e = document.createElement(t);
  for (const n in o) n.startsWith("on") ? e.addEventListener(n.slice(2), o[n]) : n in e && n !== "list" ? (e[n] = o[n]) : e.setAttribute(n, o[n]);
  e.append(...k);
  return e;
};
export const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

const DAILY_TABS = ["衣服", "髮型", "膚色", "表情", "觸覺"];
const SCULPT_TABS = ["臉", "五官", "身體", "手腳", TAB, "進階工具"];
const GROUPS = {
  臉: [
    ["輪廓與臉型", ["臉寬", "臉長", "額頭高", "顴骨", "臉頰肉", "下巴寬", "下巴長", "下巴前後"]],
    ["頭與耳朵", ["頭大小", "耳朵大小"]]
  ],
  五官: [
    ["眼睛與眼皮", ["眼睛大小", "眼睛長", "眼距", EYEUP, "眼尾上揚", "上眼皮弧度", LIDIN, LIDOUT, LINER, "眼窩深"]],
    ["眉毛", [...BROW, "眉毛高低"]],
    ["鼻子", [BRIDGE, "鼻子高", "鼻子長", "鼻翼寬", "鼻頭翹"]],
    ["嘴巴", ["嘴巴寬", "嘴巴高低", "嘴唇厚", "嘴角上揚"]]
  ],
  身體: [
    ["身高與體態", ["身高", "胖瘦", "肌肉"]],
    ["肩頸與上半身", ["肩膀寬", "脖子長", "胸部", "上身長"]],
    ["腰臀比例", ["腰", "臀部"]]
  ],
  手腳: [
    ["手臂與手掌", ["手臂長", "手臂粗", "手大小", "手指長"]],
    ["腿與腳", ["腿長", "腿粗", "腳大小"]]
  ]
};

export function createEdit(P, canvas, clear) {
  document.head.append(el("style", {
    textContent: `#mk{position:fixed;right:14px;top:72px;bottom:14px;width:326px;background:rgba(16,30,34,.88);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,226,184,.16);border-radius:16px;display:flex;flex-direction:column;overflow:hidden;color:#f2efe8}#mk .modebar{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:10px 12px 4px}#mk .modebar button{padding:8px 10px;border-radius:10px;font-weight:600;background:rgba(255,255,255,.08)}#mk .modebar button[aria-pressed=true]{background:#ffe2b8;color:#1e2b2b}#mk nav{display:flex;flex-wrap:wrap;gap:4px;padding:4px 12px 8px;border-bottom:1px solid rgba(255,255,255,.10)}#mk nav button,#mk .row button{padding:5px 10px;min-height:34px;border-radius:9px;background:rgba(255,255,255,.09);backdrop-filter:none;-webkit-backdrop-filter:none;font-size:13px}#mk nav button[aria-pressed=true],#mk .row button[aria-pressed=true]{background:rgba(255,226,184,.92);color:#23302f;font-weight:600}#mk .in{flex:1;overflow-y:auto;padding:8px 12px 12px;overscroll-behavior:contain;touch-action:pan-y}#mk .srow{display:grid;grid-template-columns:72px 1fr 38px 28px;align-items:center;gap:6px;min-height:36px}#mk .srow span{font-size:12px;color:#dbe5e4}#mk .srow .val{text-align:right;font-variant-numeric:tabular-nums;color:#a8bcbc;font-size:11px}#mk .srow .rst{padding:0;min-height:26px;height:26px;width:26px;border-radius:7px;font-size:12px;opacity:.35;background:rgba(255,255,255,.08)}#mk .srow .rst.on{opacity:1;color:#ffe2b8}#mk input[type=range]{width:100%;accent-color:#ffd9a0;height:28px;margin:0;touch-action:pan-x}#mk input[type=range]:disabled{opacity:.35;pointer-events:none}#mk h3{font-size:13px;font-weight:600;margin:12px 0 6px;color:#ffe2b8}#mk .row{display:flex;flex-wrap:wrap;gap:6px}#mk .sw{width:34px;min-height:34px;height:34px;padding:0;border-radius:50%;border:2px solid transparent}#mk .sw[aria-pressed=true]{border-color:#fff}#mk details.grp{margin:8px 0;border:1px solid rgba(255,255,255,.11);border-radius:11px;background:rgba(255,255,255,.035);padding:4px 10px}#mk details.grp>summary{cursor:pointer;list-style:none;padding:7px 0;font-size:13px;font-weight:600;color:#ffe2b8;display:flex;justify-content:space-between;align-items:center}#mk details.grp>summary::after{content:"▸";font-size:12px;color:#9eb5b5;transition:transform .15s}#mk details.grp[open]>summary::after{transform:rotate(90deg)}#mk .lockbar{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;margin:2px 0 8px;border-radius:10px;background:rgba(255,226,184,.08);font-size:12px;color:#dce6e4}#mk .lockbar button{padding:4px 10px;min-height:28px;font-size:12px;border-radius:8px;background:rgba(255,255,255,.12)}#mk .lockbar button[aria-pressed=true]{background:#ffe2b8;color:#1e2b2b;font-weight:600}#mk .danger{border:1px solid rgba(255,155,135,.32);background:rgba(160,48,38,.16);border-radius:11px;padding:10px;margin-top:10px}#mk .danger button{background:rgba(210,85,72,.28)!important;color:#ffd8d0!important}#mk .ft{padding:8px 10px;border-top:1px solid rgba(255,255,255,.12);display:flex;flex-direction:column;gap:6px}#mk .ft .row{justify-content:space-between}#mk .ft button.done{background:#ffe2b8;color:#1e2b2b;font-weight:700}#mk .ft button:disabled{opacity:.38}#mk p{margin:6px 0;font-size:12.5px;color:#cfdadb;line-height:1.5}#mk input[type=color]{width:34px;height:34px;padding:0;border:0;background:none;border-radius:50%}body.mk #tip,body.mk #act,body.mk .pad{display:none!important}#mk.fold{top:auto!important;height:auto!important}#mk.fold .modebar,#mk.fold nav,#mk.fold .in{display:none}@media (max-width:760px){body.mk #chat{display:none!important}#mk{left:8px;right:8px;width:auto;top:auto;bottom:8px;height:48%}body.mk #bar{display:none}}`
  }));

  const box = el("section", { id: "mk", hidden: true, "aria-label": "打扮與捏臉" });
  const wh = el("div", { className: "row", role: "group", "aria-label": "調整誰的樣子", style: "padding:10px 12px 0" });
  const modeBar = el("div", { className: "modebar", role: "tablist", "aria-label": "模式" });
  const nav = el("nav");
  const inn = el("div", { className: "in" });
  const ft = el("div", { className: "ft" });
  box.append(wh, modeBar, nav, inn, ft);
  document.body.append(box);

  let note = "", tab = "衣服", pinch = false, locked = false, yaw = .35, pit = .02, dist = 3.3, at = "全身", hand = null, last = "", expr = "自然", openSnap = "";
  const undo = [], tgt = new T.Vector3(), now = new T.Vector3(), tmp = new T.Vector3(), rt = new T.Vector3(), openGroups = new Set();
  let dNow = 2, fresh = true, fov0 = null;
  const clearExpr = () => { expr = "自然"; if (P?.st) { P.st.bs = null; P.st.liveRig = null; P.st.bsPin = false; P.st.bsLive = false; P.st.bsGaze = false; P.st.headPose = null; } };
  const VIEW = { 臉: [.85, (v) => P.joint("head", v).setY(v.y + .065)], 半身: [1.7, (v) => P.joint("spine_3", v).setY(v.y + .05)], 全身: [3.3, (v) => P.joint("hips", v).setY(P.st.floor + .86 * P.root.scale.y)], 手: [.75, (v) => P.joint("left_hand", v).setY(v.y - .07)], 腳: [.95, (v) => P.joint("left_foot", v).setY(P.st.floor + .10)] };
  const isSculpt = () => SCULPT_TABS.includes(tab);
  const keep = () => { const s = JSON.stringify(P.look); if (s !== last) { if (api.mine) try { localStorage.setItem(KEY, s); } catch {} } last = s; foot(); };
  const mark = () => { const s = JSON.stringify(P.look); if (undo.at(-1) !== s) undo.push(s); if (undo.length > 60) undo.shift(); };
  const see = (n, turn) => { at = n; dist = VIEW[n][0]; if (n === "手") yaw = 1.2; if (turn !== undefined) yaw = turn; foot(); };
  const back = (l) => { P.wear(l); keep(); show(); };
  const btn = (t, on, fn, extra = {}) => el("button", { type: "button", textContent: t, "aria-pressed": on, onclick: fn, ...extra });
  const swatch = (list, cur, fn) => {
    const r = el("div", { className: "row" });
    for (const c of list) r.append(el("button", { type: "button", className: "sw", style: "background:" + c, "aria-label": "顏色 " + c, "aria-pressed": c === cur, onclick: () => { mark(); fn(c); keep(); show(); } }));
    r.append(el("input", { type: "color", value: cur, "aria-label": "自己挑顏色", onpointerdown: mark, oninput: (e) => { fn(e.target.value); }, onchange: () => { keep(); show(); } }));
    return r;
  };
  const viewFor = (t) => ({ 身體: "全身", 衣服: "全身", 手腳: "全身", 觸覺: "半身", 髮型: "臉", 表情: "臉", 膚色: "半身", 進階工具: "全身", [TAB]: "全身" }[t] ?? "臉");

  function sliderRow(labelTxt, min, max, step, val, onSet, onReset) {
    const valEl = el("span", { className: "val" }, val ? (val > 0 ? "+" : "") + val.toFixed(2) : "0");
    const rst = el("button", { type: "button", className: "rst" + (Math.abs(val) > 1e-4 ? " on" : ""), title: "重設為 0", textContent: "↺", disabled: locked });
    const inp = el("input", {
      type: "range", min, max, step, value: val, disabled: locked, "aria-label": labelTxt,
      onpointerdown: mark, onkeydown: mark,
      oninput: (e) => {
        const v = +e.target.value;
        onSet(v);
        valEl.textContent = Math.abs(v) > 1e-4 ? (v > 0 ? "+" : "") + v.toFixed(2) : "0";
        rst.classList.toggle("on", Math.abs(v) > 1e-4);
      },
      onchange: keep
    });
    rst.onclick = () => {
      if (locked) return;
      mark();
      onReset();
      inp.value = 0;
      valEl.textContent = "0";
      rst.classList.remove("on");
      keep();
    };
    return el("div", { className: "srow" }, el("span", {}, labelTxt), inp, valEl, rst);
  }

  function makeGroup(id, title, children, defaultOpen = false) {
    const d = el("details", { className: "grp", open: openGroups.has(id) || defaultOpen });
    d.addEventListener("toggle", () => { if (d.open) openGroups.add(id); else openGroups.delete(id); });
    d.append(el("summary", {}, title), ...children);
    return d;
  }

  function lockBanner() {
    return el("div", { className: "lockbar" },
      el("span", {}, locked ? "滑桿已鎖定（滑動頁面不會誤調）" : "各區預設收合，點開才微調"),
      btn(locked ? "🔓 解鎖滑桿" : "🔒 鎖定防誤觸", locked, () => { locked = !locked; if (locked) pinch = false; show(); })
    );
  }

  function show() {
    { const L = api.who?.(tab) ?? []; wh.hidden = L.length < 2; wh.style.display = wh.hidden ? "none" : ""; wh.replaceChildren(...L.map((o) => btn(o.name, o.on, () => { if (!o.on) o.fn(); }))); }
    const sc = isSculpt();
    modeBar.replaceChildren(
      btn("日常打扮", !sc, () => { pinch = false; tab = "衣服"; see(viewFor(tab)); show(); }),
      btn("細修捏臉・身材", sc, () => { tab = "臉"; see(viewFor(tab)); show(); })
    );
    const tabs = sc ? SCULPT_TABS : DAILY_TABS;
    nav.replaceChildren(...tabs.map((t) => btn(t, t === tab, () => { if (t !== "臉") pinch = false; tab = t; see(viewFor(t)); show(); })));
    const L = P.look, W = P.M.wear, out = [];
    const O = api.own;
    for (const o of O?.list() ?? []) O.peek(o.id, tab === TAB);
    if (tab === TAB) return ownTab(O);
    if (O?.list().some((o) => O.worn(o.id) && O.main(o))) out.push(el("p", {}, "你正穿著自己的人物。這裡調的是別人看到的樣子。"));

    if (SLIDERS[tab]) {
      out.push(lockBanner());
      if (tab === "臉") {
        const say = el("p", {}, note || "選一張正面、光線均勻的照片。照片只在這個瀏覽器分析，不會上傳。");
        const use = async (pic) => {
          if (!pic) return;
          say.textContent = "看照片中…";
          await new Promise((r) => setTimeout(r, 30));
          try {
            const r = await read(P, pic);
            if (!r) { note = "照片裡找不到臉。換一張臉比較大、比較正的試試。"; show(); return; }
            mark();
            const l = JSON.parse(JSON.stringify(P.look));
            for (const g of ["臉", "五官"]) for (const k of SLIDERS[g]) delete l.s[k];
            l.pinch = l.pinch.filter((e) => e[1] < 1.44);
            if (api.mine) api.noface?.();
            l.photo = r.photo; l.photoK = 1; Object.assign(l.c, r.c);
            const exTip = r.expr?.issues?.length ? " " + r.expr.issues[0].text : "";
            note = (r.size < 110 ? "照片裡的臉有點小，結果可能不準。" : r.turn > .4 ? "照片有點側面，換正面的會更像。" : "已經照照片調好了，下面可以再細修。") + exTip;
            back(l); see("臉", 0);
          } catch (e) { console.error("照片分析失敗", e); note = "這個瀏覽器跑不動照片分析，換新版的 Chrome 或 Edge 試試。"; show(); }
        };
        const f = el("input", { type: "file", accept: "image/*", hidden: true, onchange: () => use(f.files[0]) });
        const photoKids = [
          el("div", { className: "row" },
            btn("用相機自拍", false, async () => { try { await use(await selfie()); } catch (e) { note = e.message; show(); } }),
            btn(L.photo ? "換一張照片" : "選照片", false, () => f.click()),
            ...(L.photo ? [btn("不用照片", false, () => { if (!confirm("確定要移除照片臉型嗎？（仍可按「復原」）")) return; mark(); L.photo = null; if (api.mine) api.noface?.(); note = ""; P.touch(); keep(); show(); })] : [])
          ), f, say
        ];
        if (L.photo) photoKids.push(sliderRow("像照片程度", 0, 1.5, .02, L.photoK ?? 1, (v) => { L.photoK = v; P.touch(); }, () => { L.photoK = 1; P.touch(); }));
        photoKids.push(sliderRow("女生↔男生", 0, 1.2, .02, L.s["男生"] ?? 0, (v) => { L.s["男生"] = v; P.touch(); }, () => { delete L.s["男生"]; P.touch(); }));
        out.push(makeGroup("face-photo", "照片捏臉與性別比例", photoKids, false));
        out.push(makeGroup("face-pinch", "手捏微調（進階）", [
          el("p", {}, "打開後，按住臉部往外拉、往內推，左右會對稱調整；關掉才不會轉視角時誤捏。"),
          el("div", { className: "row" }, btn(pinch ? "手捏微調：開啟中（點此關閉）" : "開啟手捏微調", pinch, () => { if (locked) return; pinch = !pinch; show(); }))
        ], pinch));
      }
      if (tab === "身體") {
        out.push(makeGroup("body-sex", "性別體態比例", [
          sliderRow("女生↔男生", 0, 1.2, .02, L.s["男生"] ?? 0, (v) => { L.s["男生"] = v; P.touch(); }, () => { delete L.s["男生"]; P.touch(); })
        ], false));
      }
      const allowSet = new Set(SLIDERS[tab].filter((k) => P.pictured || !BROW.includes(k)));
      for (const [gName, keys] of GROUPS[tab] ?? [[tab, SLIDERS[tab]]]) {
        const list = keys.filter((k) => allowSet.has(k));
        if (!list.length) continue;
        out.push(makeGroup(`${tab}:${gName}`, gName, list.map((k) => sliderRow(
          NAMES[k] ?? k, -(WIDE[k] ?? 1), WIDE[k] ?? 1, .02, L.s[k] ?? 0,
          (v) => { L.s[k] = v; P.touch(); },
          () => { delete L.s[k]; P.touch(); }
        )), false));
      }
    }
    else if (tab === "髮型") {
      const cuts = (l) => el("div", { className: "row" }, ...l.map((n) => btn(n, L.hair === n, () => { mark(); L.hair = n; P.dress(); keep(); show(); })));
      out.push(el("h3", {}, "中長、長髮"), cuts(Object.keys(P.M.hair).filter((n) => n !== "瀏海" && n !== "短髮" && !MEN.includes(n))));
      out.push(el("h3", {}, "短髮、男生"), cuts(["短髮", ...MEN]));
      out.push(el("h3", {}, "瀏海"), el("div", { className: "row" }, btn("沒有", !L.bang, () => { mark(); L.bang = false; P.dress(); keep(); show(); }), btn("齊瀏海", L.bang, () => { mark(); L.bang = true; P.dress(); keep(); show(); })));
      if (L.hair === "短髮" || MEN.includes(L.hair)) out.push(el("p", {}, "短髮已經有自己的前髮，不另外加瀏海。"));
      out.push(el("h3", {}, "髮色"), swatch(COLORS.頭髮, L.c.頭髮, (c) => { L.c.頭髮 = c; P.paint(); }));
    }
    else if (tab === "衣服") {
      const full = W[L.top].slot === "full";
      const pickW = (s) => el("div", { className: "row" }, ...Object.keys(W).filter((n) => W[n].slot === s && !W[n].priv).map((n) => btn(n, s === "legs" ? !full && L.legs === n : L.top === n, () => { mark(); if (s === "legs") { L.legs = n; if (full) L.top = "T恤"; } else L.top = n; P.dress(); keep(); show(); })));
      out.push(el("h3", {}, "上衣"), pickW("top"), el("h3", {}, "褲子和裙子"), pickW("legs"), el("h3", {}, "一件式"), pickW("full"));
      if (!full) out.push(el("h3", {}, "上衣下襬"), el("div", { className: "row" }, btn("放出來", !L.tuck && !/裙/.test(L.legs), () => { mark(); L.tuck = false; P.dress(); keep(); show(); }), btn("紮進去", L.tuck || /裙/.test(L.legs), () => { mark(); L.tuck = true; P.dress(); keep(); show(); })));
      for (const n of full ? [L.top] : [L.top, L.legs]) out.push(el("h3", {}, n + "的顏色"), swatch(CLOTH, L.dye[n] ?? W[n].color, (c) => { L.dye[n] = c; P.paint(); }));
    }
    else if (tab === "表情") {
      out.push(el("p", {}, "純預覽 52 Blendshape 活表情，不會改動你的臉型或衣服設定。"), el("h3", {}, "活表情預覽"), el("div", { className: "row" }, ...EXPRESSION_PRESETS.map((n) => btn(n, expr === n, () => { expr = n; if (n === "自然") clearExpr(); else see("臉", 0); show(); }))));
    }
    else if (tab === "觸覺") {
      const cx = cleanCortex(L.cortex), setCx = (k, v) => { L.cortex = cleanCortex({ ...(L.cortex ?? cx), [k]: v }); keep(); };
      const mapBox = el("div", { style: "margin:8px 0 4px;padding:10px;border-radius:10px;background:rgba(255,255,255,.06);font-size:12px" });
      const drawMap = () => {
        const cur = cleanCortex(L.cortex), zones = [["finger", "指尖"], ["lips", "嘴唇"], ["face", "臉頰"], ["hand", "手掌"], ["foot", "腳底"], ["forearm", "手臂"], ["chest", "胸腹"], ["back", "背與腿"]];
        mapBox.replaceChildren(el("div", { style: "color:#ffe2b8;font-weight:600;margin-bottom:6px" }, "皮質小人（體感覺皮質分布）"), ...zones.map(([z, nm]) => {
          const g = cortexGain(z, cur), pct = Math.min(100, Math.round(g * 68));
          return el("div", { style: "display:grid;grid-template-columns:52px 1fr 38px;align-items:center;gap:6px;margin:3px 0" }, el("span", {}, nm), el("div", { style: "height:7px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden" }, el("div", { style: `height:100%;width:${pct}%;background:linear-gradient(90deg,#8fd3c2,#ffd9a0)` })), el("span", { style: "text-align:right;color:#cfdadb" }, Math.round(g * 100) + "%"));
        }));
      };
      drawMap();
      out.push(el("p", {}, "依大腦體感覺皮質小人設定這位角色的觸覺敏感度、溫覺與個人空間距離，跨空間跟隨保存。"), el("h3", {}, "快速預設"), el("div", { className: "row" }, ...Object.entries(CORTEX_PRESETS).map(([nm, p]) => btn(nm, JSON.stringify(cx) === JSON.stringify(p), () => { mark(); L.cortex = { ...p }; keep(); show(); }))));
      out.push(makeGroup("cortex-tune", "細部體感覺滑桿", [
        ["overall", "整體敏感", .3, 1.8, .05, 1], ["fine", "臉手細膩", .3, 1.8, .05, 1], ["body", "軀幹四肢", .3, 1.8, .05, 1], ["thermal", "冷熱敏感", .3, 1.8, .05, 1], ["space", "個人空間", .35, 1.5, .05, .7]
      ].map(([k, nm, lo, hi, st_, def]) => sliderRow(nm, lo, hi, st_, cx[k], (v) => { setCx(k, v); drawMap(); }, () => { setCx(k, def); drawMap(); })), false));
      out.push(mapBox);
    }
    else if (tab === "進階工具") {
      out.push(
        el("p", {}, "較少用或會大幅覆蓋外觀的功能都集中在這裡，操作前都會再確認一次，避免日常換裝誤觸。"),
        el("h3", {}, "備份與匯入"),
        el("div", { className: "row" },
          btn("存成檔案（備份）", false, () => { const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(P.look)], { type: "application/json" })), download: "人物.json" }); a.click(); }),
          btn("讀取檔案", false, () => { const f = el("input", { type: "file", accept: ".json", onchange: async () => { try { const l = JSON.parse(await f.files[0].text()); if (!confirm("讀入檔案會覆蓋目前外觀，確定繼續嗎？（仍可按「復原」）")) return; mark(); back(l); } catch { inn.prepend(el("p", {}, "這個檔案讀不出人物設定，請選「存成檔案」存下來的那個。")); } } }); f.click(); }),
          btn("模型授權", false, () => { inn.replaceChildren(el("p", { style: "white-space:pre-wrap;user-select:text", textContent: document.getElementById("lic")?.textContent ?? "" })); })
        ),
        makeGroup("adv-presets", "套用現成的樣子（會覆蓋目前臉型與衣服）", [
          el("div", { className: "row" }, ...Object.keys(READY).map((n) => btn(n, false, () => { if (!confirm(`確定要套用「${n}」嗎？這會覆蓋目前的臉型、髮型與衣服（仍可按「復原」）。`)) return; mark(); const o = ready(n), l = JSON.parse(JSON.stringify(P.look)); back({ ...l, ...o, c: { ...l.c, ...o.c } }); see("半身"); })))
        ], false),
        el("div", { className: "danger" },
          el("h3", { style: "margin-top:0;color:#ffb4a4" }, "大幅重設區（需二次確認）"),
          el("div", { className: "row" },
            btn("隨機外觀", false, () => {
              if (!confirm("確定要隨機產生臉型、身材與髮型嗎？（仍可按「復原」）")) return;
              mark();
              const r = () => (Math.random() + Math.random() + Math.random() - 1.5) * .9, l = JSON.parse(JSON.stringify(P.look)), any = (a) => a[Math.random() * a.length | 0];
              for (const g of ["臉", "五官", "身體", "手腳"]) for (const k of SLIDERS[g]) l.s[k] = +r().toFixed(2);
              l.pinch = []; l.hair = any(Object.keys(P.M.hair).filter((n) => n !== "瀏海")); l.bang = Math.random() < .35;
              if (MEN.includes(l.hair)) l.s["男生"] = 1; else delete l.s["男生"];
              l.c.頭髮 = any(COLORS.頭髮); back(l);
            }),
            btn("全部回到原樣", false, () => {
              if (!confirm("確定要將這位角色的臉型、身材與衣服全部重設回原樣嗎？（仍可按「復原」）")) return;
              mark(); back(blank());
            })
          )
        )
      );
    }
    else for (const k of ["皮膚", "嘴唇", "眼睛"]) out.push(el("h3", {}, k), swatch(COLORS[k], L.c[k], (c) => { L.c[k] = c; P.paint(); }));
    inn.replaceChildren(...out);
    foot();
  }

  let told = "", busy = false, fold = false;
  function ownTab(O) {
    const out = [el("p", {}, "選一個有骨架的 .glb 或 .vrm 就能穿上。檔案只存在這個瀏覽器，不會送出去；別人看到的還是你原本的樣子。")];
    if (told) out.push(el("p", { role: "status", style: "color:#ffe2b8" }, told));
    const say = (s) => { told = s; show(); }, run = async (s, fn) => { if (busy) return; busy = true; say(s); try { told = await fn() ?? ""; } catch (e) { told = "沒有穿上：" + e.message; } busy = false; if (api.on && tab === TAB) show(); };
    for (const o of O?.list() ?? []) {
      const r = O.state(o), pick = () => { const f = el("input", { type: "file", accept: ".glb,.vrm", onchange: () => { const v = f.files[0]; if (v) run("穿上中…", async () => { const { info, kept } = await O.wear(o, v); return `穿上了：${(info.faces / 1e4).toFixed(1)} 萬個面、${info.mb.toFixed(1)} MB。${info.heavy ? "有點重，手機可能會卡，建議減到五萬面。" : ""}${kept ? "" : "這個瀏覽器存不下，關掉就要重選。"}`; }); } }); f.click(); };
      out.push(el("h3", {}, o.id === "me" ? "我" : o.name), el("div", { className: "row" }, btn(r ? "換一個檔案" : "選檔案", false, pick), ...(r ? [btn(r.on ? "先不穿" : "穿上", !!r.on, () => run("換裝中…", () => O.on(o, !r.on))), btn("刪掉", false, () => { if (confirm("確定要從這個瀏覽器刪掉這個模型嗎？")) run("", async () => { await O.drop(o); return "從這個瀏覽器刪掉了。"; }); })] : [])));
      if (r?.on) out.push(el("p", {}, r.name), sliderRow("身高(m)", .5, 2.2, .01, r.h, (v) => O.size(o, v), () => O.size(o, 1.65, true)));
    }
    const t = el("textarea", { rows: 6, readOnly: true, "aria-label": "給 AI 的做法", style: "width:100%;box-sizing:border-box;margin-top:8px;background:rgba(0,0,0,.25);color:inherit;border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:8px;font:inherit;font-size:12px" });
    t.value = prompt();
    out.push(makeGroup("own-prompt", "還沒有人物？給 AI 的做法", [el("p", {}, "把這段話貼給你的 AI 助理，骨架請選 Mixamo、輸出 GLB。"), el("div", { className: "row" }, btn("複製這段話", false, async (e) => { try { await navigator.clipboard.writeText(t.value); e.target.textContent = "複製好了"; } catch { t.select(); } })), t], false));
    inn.replaceChildren(...out);
    foot();
  }

  function foot() {
    box.classList.toggle("fold", fold);
    if (fold) return ft.replaceChildren(el("div", { className: "row" }, btn("打開面板", false, () => { fold = false; foot(); }), btn("完成", false, () => api.close(), { className: "done" })));
    const dirtyNow = openSnap && JSON.stringify(P.look) !== openSnap;
    ft.replaceChildren(
      el("div", { className: "row" },
        ...["臉", "半身", "全身"].map((n) => btn(n, at === n, () => see(n))),
        btn("走走看", P.st.mode === "walk", () => { P.st.mode = P.st.mode === "walk" ? "stand" : "walk"; if (P.st.mode === "walk") see("全身"); foot(); })
      ),
      el("div", { className: "row" },
        btn("收起", false, () => { fold = true; foot(); }),
        btn(undo.length ? `復原(${undo.length})` : "復原", false, () => { const s = undo.pop(); if (s) back(JSON.parse(s)); }, { disabled: !undo.length }),
        btn("取消本次", false, () => { if (!dirtyNow) return api.close(); if (!confirm("要放棄剛剛的所有改動，恢復打開面板前的樣子嗎？")) return; P.wear(JSON.parse(openSnap)); keep(); undo.length = 0; api.close(); }, { disabled: !dirtyNow }),
        btn("完成", false, () => api.close(), { className: "done" })
      )
    );
    if (pinch) ft.append(el("p", { style: "color:#ffe2b8;margin:2px 0 0" }, "⚠ 手捏微調開啟中：按住臉拉推會變形，記得用完關閉。"));
  }

  const ndc = (e) => new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  const api = {
    on: false, mine: true,
    use(p, mine) { clearExpr(); P = p; api.mine = mine; last = ""; undo.length = 0; },
    open(t = "衣服") {
      fold = false; pinch = false; locked = false; api.on = true; fresh = true;
      tab = DAILY_TABS.includes(t) || SCULPT_TABS.includes(t) ? t : "衣服";
      openSnap = JSON.stringify(P.look);
      yaw = .35; pit = .02; see(viewFor(tab));
      box.hidden = false; document.body.classList.add("mk"); show();
    },
    close() {
      clearExpr(); pinch = false; api.on = false; told = "";
      for (const o of api.own?.list() ?? []) api.own.peek(o.id, true);
      P.st.mode = "stand"; box.hidden = true; document.body.classList.remove("mk");
      keep(); api.done?.();
    },
    down(e, cam) {
      if (pinch && !locked) {
        const s = JSON.stringify(P.look);
        if (P.grab(ndc(e), cam, Math.max(.008, Math.min(.10, dNow * .024)))) { undo.push(s); hand = "pinch"; return; }
      }
      hand = [e.clientX, e.clientY];
    },
    move(e, cam) {
      if (hand === "pinch") P.drag(ndc(e), cam);
      else if (hand) { yaw -= (e.clientX - hand[0]) * .007; pit = Math.max(-.45, Math.min(1.1, pit + (e.clientY - hand[1]) * .005)); hand = [e.clientX, e.clientY]; }
    },
    up() { if (hand === "pinch" && !P.drop()) undo.pop(); hand = null; keep(); },
    wheel(d) { dist = Math.max(.32, Math.min(6, dist * Math.exp(d * .001))); },
    leave(cam) { if (fov0) { cam.fov = fov0; fov0 = null; P.st.lens = 1; cam.clearViewOffset(); cam.updateProjectionMatrix(); } },
    set(o) { if (o.yaw !== undefined) yaw = o.yaw; if (o.pit !== undefined) pit = o.pit; if (o.at) see(o.at); if (o.dist) dist = o.dist; fresh = true; },
    frame(cam, dt) {
      if (expr !== "自然" && P?.st) {
        const p = presetBlendshapes(expr, performance.now() / 1000);
        P.st.bs = p?.bs ?? null; P.st.bsPin = true; P.st.bsLive = !!p; P.st.bsMirror = false; P.st.bsGaze = true; P.st.headPose = p?.headPose ?? null;
      }
      VIEW[at][1](tgt);
      const k = fresh ? 1 : 1 - Math.exp(-dt * 7);
      now.lerp(tgt, k);
      dNow += (dist * (innerWidth < innerHeight ? 1.25 : 1) - dNow) * k;
      fresh = false; P.st.lens = cam.fov / 58;
      const a = yaw + P.root.rotation.y, c = Math.cos(pit);
      tmp.set(Math.sin(a) * c, Math.sin(pit), Math.cos(a) * c);
      const d = clear(now, tmp, dNow * 1.75);
      fov0 ??= cam.fov;
      { const f = Math.min(64, 114.6 * Math.atan(.3057 * dNow * 1.75 / d)); if (Math.abs(cam.fov - f) > .05) { cam.fov = f; cam.updateProjectionMatrix(); } }
      cam.up.set(0, 1, 0); cam.position.copy(now).addScaledVector(tmp, d);
      if (cam.position.y < P.st.floor + .06) cam.position.y = P.st.floor + .06;
      rt.set(Math.cos(a), 0, -Math.sin(a));
      const small = innerWidth <= 760;
      cam.lookAt(tmp.copy(now));
      if (small) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .23, innerWidth, innerHeight);
      else cam.setViewOffset(innerWidth, innerHeight, 160, 0, innerWidth, innerHeight);
    }
  };
  return api;
}
