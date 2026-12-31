// 洞見（Insight）溫和反思空間：延續小婷「聽我說／換個角度／試一小步／不符合先收回」精神。
// 純輕量 DOM 面板，零 3D/GPU 負擔；預設離線不存檔，房主可選擇以私密悄悄話請在地夥伴陪伴回應。
const THEMES = [
  "還說不上來",
  "答應別人後，有點為難",
  "擔心自己做得不夠好",
  "惦記一段關係",
  "覺得有點累，想喘口氣"
];
const PROMPTS = [
  ["如果有人只看到剛才的經過，他能確定的事實有哪些？", "把「我知道的」和「我還不確定的」各寫一句，其他先放著。"],
  ["如果能重新回答一次，你真心願意幫到哪裡？", "可以先留一句草稿：「我先確認一下時間，晚點再回覆你。」"],
  ["如果身邊重視的人做到了和你一樣的程度，你會怎麼看他的努力？", "找出一件今天確實做完的小事，先不用為它打分數。"],
  ["在這段關係裡，此刻你最希望對方了解的是哪一件事？", "先寫一句想對對方說的話，只留給自己看就好。"],
  ["此刻身體最緊繃的地方在哪裡？肩膀、下巴，還是呼吸？", "先站起來喝一口溫水，或把這件事往後放十五分鐘。"]
];

export function createInsight({ partner, whisper, hush }) {
  let box = null;
  function ensure() {
    if (box) return box;
    const st = document.createElement("style");
    st.textContent = `#insD{max-width:540px;width:min(94vw,540px);border:1px solid rgba(255,226,184,.22);border-radius:20px;padding:20px 22px;background:rgba(16,30,34,.95);color:#f3efe6;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);font-family:inherit;line-height:1.65}#insD::backdrop{background:rgba(6,12,14,.55)}#insD h2{margin:0 0 4px;font-size:20px;color:#ffe2b8;letter-spacing:.06em}#insD small{color:#a8bcbc;font-size:12px}#insD label{display:block;font-weight:600;margin:12px 0 4px;font-size:13px;color:#dce6e4}#insD textarea,#insD select{width:100%;box-sizing:border-box;border:1px solid rgba(255,255,255,.18);border-radius:12px;background:rgba(0,0,0,.28);color:#f3efe6;padding:10px 12px;font:inherit;font-size:14px}#insD .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0}#insD .modes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}#insD button{padding:9px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#f3efe6;cursor:pointer;font:inherit;font-size:14px}#insD button[aria-pressed=true],#insD button.main{background:#ffe2b8;color:#1e2b2b;border-color:#ffe2b8;font-weight:600}#insD .card{padding:14px 16px;border-radius:14px;background:rgba(255,250,240,.08);min-height:52px;white-space:pre-wrap;font-size:14px}#insD .foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;font-size:12px;color:#9eb3b3}`;
    document.head.append(st);

    box = document.createElement("dialog");
    box.id = "insD";
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
        <div><h2>洞見・溫和反思</h2><small>隨時可以停下，也不會自動存檔。僅在你的畫面上留白對話。</small></div>
        <button type="button" id="insClose" style="padding:6px 10px">關上</button>
      </div>
      <label for="insTxt">剛才發生了什麼？</label>
      <textarea id="insTxt" rows="3" maxlength="600" placeholder="一句就好，留白也可以。"></textarea>
      <label for="insTh">現在最在意的事</label>
      <select id="insTh">${THEMES.map((t, i) => `<option value="${i}">${t}</option>`).join("")}</select>
      <label>此刻想怎麼聊？</label>
      <div class="modes">
        <button type="button" data-m="listen">聽我說</button>
        <button type="button" data-m="reflect">換個角度</button>
        <button type="button" data-m="act">試一小步</button>
      </div>
      <div class="card" id="insOut" aria-live="polite">這一刻可以慢慢來。</div>
      <div class="row">
        <button type="button" id="insNo" hidden>不符合，先收回</button>
        <button type="button" id="insLive" hidden>私下請夥伴回應</button>
        <button type="button" id="insClear" style="margin-left:auto">清空並結束</button>
      </div>
      <div class="foot"><span id="insSt">離線靜心模式：文字不離開這個畫面。</span></div>`;
    document.body.append(box);

    const txt = box.querySelector("#insTxt"), th = box.querySelector("#insTh"), out = box.querySelector("#insOut");
    const no = box.querySelector("#insNo"), live = box.querySelector("#insLive"), stEl = box.querySelector("#insSt");
    const mBtns = [...box.querySelectorAll("[data-m]")];
    let mode = "";

    const setMode = (m) => {
      mode = m;
      mBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === m)));
      const t = txt.value.trim(), idx = +th.value || 0;
      const intro = t ? `你寫下了「${t}」\n\n` : "";
      const body = m === "listen" ? "我聽到了。你可以繼續說，也可以就停在這裡。" : PROMPTS[idx][m === "act" ? 1 : 0];
      out.textContent = intro + body;
      no.hidden = !["reflect", "act"].includes(m);
      const p = partner?.();
      live.hidden = !p;
      if (p) live.textContent = `私下請${p.name}陪我聊這段`;
      stEl.textContent = "隨時可以停下，也可以按「不符合，先收回」。";
    };

    mBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.m)));
    no.addEventListener("click", () => {
      mode = "";
      mBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
      out.textContent = "好，剛才的方向先放下。你寫的原話還在上面，不需要勉強接受。";
      no.hidden = true;
      const p = partner?.();
      if (p && live.dataset.sent === "1") {
        whisper?.(p, "〔洞見對話｜不符合，先收回〕剛才那個方向不符合我的感受，請先放下，不要追問。");
        live.dataset.sent = "";
      }
    });
    live.addEventListener("click", async () => {
      const p = partner?.();
      if (!p) return hush?.("目前沒有在線上的在地夥伴");
      const mName = { listen: "聽我說（只傾聽不說教）", reflect: "換個角度（溫和提問）", act: "試一小步（最小可逆行動）" }[mode] || "聽我說";
      const t = txt.value.trim() || THEMES[+th.value || 0];
      const msg = `〔洞見對話｜模式：${mName}〕${t}`.slice(0, 290);
      const ok = await whisper?.(p, msg);
      if (ok) {
        live.dataset.sent = "1";
        stEl.textContent = `已透過私密悄悄話傳給${p.name}（不會讓訪客看到），她會私下回覆你。`;
        hush?.(`已私下傳給${p.name}，稍候會用悄悄話回應你`);
      }
    });
    const clearAll = () => {
      txt.value = "";
      th.value = "0";
      mode = "";
      live.dataset.sent = "";
      mBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
      out.textContent = "這一刻可以慢慢來。";
      no.hidden = true;
      live.hidden = true;
      stEl.textContent = "離線靜心模式：文字不離開這個畫面。";
    };
    box.querySelector("#insClear").addEventListener("click", () => { clearAll(); box.close(); });
    box.querySelector("#insClose").addEventListener("click", () => box.close());
    window.addEventListener("pagehide", clearAll);
    return box;
  }

  return {
    open() {
      const b = ensure();
      const p = partner?.();
      const live = b.querySelector("#insLive");
      if (live) { live.hidden = !p; if (p) live.textContent = `私下請${p.name}陪我聊這段`; }
      if (!b.open) b.showModal();
    }
  };
}
