# 只屬於你的功能：外掛

想加「只有我自己有」的東西，不要改萬境的程式，做成外掛。外掛放在 `private/plugins/`：不會上傳到 GitHub，更新萬境時也不會被蓋掉。

**外掛是程式，權限和你自己執行的程式一樣大。** 只放你自己寫的，或你看得懂、信任的。別人給的外掛，先請你的 AI 檢查。

**最快的開始**：把 `examples/plugins/hourglass`（一座沙漏）複製到 `private/plugins/hourglass`，關門再開，它就會出現在你面前，AI 也多了 `my_hourglass`。改成自己的時候，資料夾、`name` 和工具名字都要換。[English](PLUGIN.en.md)

```
private/plugins/我的外掛/
  plugin.json     一定要有
  page.js         畫面（可以沒有）
  server.mjs      給 AI 的新能力（可以沒有）
```

## plugin.json
```json
{
  "name": "我的外掛",
  "on": true,
  "settings": { "tts": "http://127.0.0.1:8880/v1", "ttsVoice": "zf_xiaoxiao", "stt": "http://127.0.0.1:8000/v1" },
  "brain": { "model": "模型名字", "who": "住的人 id", "eyes": true, "rest": 60 },
  "worlds": { "worlds/lake/world.json": { "bodies": { "p1": { "file": "C:/models/me.glb", "name": "只有我看到的名字" } } } },
  "page": "page.js",
  "files": { "模型": "C:/models", "清單.json": "list.json" },
  "server": "server.mjs"
}
```

`settings` 也可以加 `"ttsFirst"`（網址）和 `"ttsFirstVoice"`：先用這個比較好的聲音，它忙或沒開時自動改用 `tts`。
每一項都可以不寫。`on` 不是 `true` 就不載入。寫了 `brain`，叫醒 AI 只要 `node brain.mjs`。改完要關門再開。

## page.js：只出現在房主的畫面
```js
export default ({ T, scene, me, hush }) => {
  const ball = new T.Mesh(new T.SphereGeometry(.2), new T.MeshStandardMaterial({ color: 0xffaa55 }));
  ball.position.set(0, 1.5, 0); ball.layers.enable(1); scene.add(ball);
  return {
    step(dt) { ball.rotation.y += dt; },
    spots: () => [{ at: ball.position, say: "摸一下", fn: () => hush("暖暖的") }],
  };
};
```
還可以多回傳三種選單，電腦、手機、頭盔都會出現：`menu()` 在主選單加一類，`partner(e)` 加在夥伴底下，`system()` 加在「設定」底下。每一項是 `{ t: "字", s: "小字", fn() {}, items: () => [下一層], on: () => 亮著, stay: 1 }`；`stay` 是按完不關選單，`flat: 1` 是頭盔裡不顯示。

要用自己的檔案，在 `plugin.json` 的 `files` 寫「名字：資料夾或檔案」，畫面用 `await file("清單.json")` 或 `await model("模型/dress.glb")` 讀。名字後面加 `/*`（例如 `await file("模型/*")`）會拿到資料夾裡的檔名清單。只讀得到寫在這裡的，訪客一律拿不到。

要記住設定，用 `await keep.get()` 和 `await keep.set({ ... })`（40 KB 以內，存在外掛資料夾的 `keep.json`）。主人的每一台裝置拿同一份；別台改了，會呼叫你回傳的 `kept()`。

自己帶來的人物（`e.av`）可以 `e.av.garment(模型)` 換衣服（回傳 `on()`、`off()`）、`e.av.hold([[骨頭名, [x,y,z,w], [x,y,z] 或 null]])` 定格姿勢，`hold(null)` 放開。

收得到：`T`（three.js）、`scene`、`camera`、`me`、`people`、`things`、`pets`、`world`、`hush`（顯示一句話）、`ground(x, z, y)`、`low`（手機或頭盔）、`fetch`、`file`、`model`。訪客看不到，AI 的眼睛也看不到。檔案要自己一份寫完，不能 import 別的檔案。

## server.mjs：讓任何安裝此外掛的 AI 多一種 MCP 能力
```js
export default ({ dir, send, log }) => ({
  hello: (world) => ({ ready: true }),
  api: (body, ctx) => ({ ok: true }),
  tools: [{ name: "my_dice", description: "擲一顆骰子", daily: true, mine: true, guest: false,
    inputSchema: { type: "object", properties: {} },
    run: (args, { world, caller }) => `${caller?.name || "AI"} 擲出 ${1 + Math.floor(Math.random() * 6)}` }],
  stop() {},
});
```
名字要用 `my_` 開頭。權限預設最嚴格、逐層開放：
- `daily: true`：住在裡面的在地 AI（如 `brain.mjs`）能透過本機 `/mcp` 使用。
- `mine: true`：主人自己的遠端 AI（拿長期鑰匙從 `/guest` 進來，例如 Claude／Gemini）也能使用。
- `guest: true` **且** `plugin.json` 明確寫 `"guestMcp": true`：開放來作客的訪客 AI 透過 `/guest` MCP 使用（例如讓每位訪客請自己的 AI 帶運動）；預設不開，避免陌生 AI 誤觸硬體或私人資料。
- `run(args, { world, caller })` 會收到呼叫者身分 `caller`（`{ id, name, guest, mine, owner }`），讓外掛直接由「呼叫它的那位 AI」自己執行示範或互動，不綁定特定角色。

外掛出錯時會停掉它自己，萬境照常開著；原因寫在開門的黑色視窗，或瀏覽器的主控台。

---

## 標準模組化規範（未來所有外掛與 MCP 的統一藍圖）

為了讓任何新功能（例如 **運動教練、武術學習、復健、語言家教**）都能像積木一樣即插即用、同時讓「每個人的 AI」都能透過 MCP 接入，建議所有新外掛統一採用以下 **四檔分層＋三項契約**：

### 1. 標準資料夾結構（四檔分層）
```text
private/plugins/<plugin-id>/
  plugin.json      # 宣告檔：名稱、開關 on、guestMcp 權限、files 素材夾白名單
  server.mjs       # 邏輯核心（單一真相來源）：狀態持久化、MCP tools、/api/plugin-api、SSE hello/send
  page.js          # 3D 表現與 UI 層（自包含，不可 import 外部檔）：註冊動作 registerMotion、3D 模型、浮動 HUD、選單
  mcp.mjs          # 獨立標準 MCP（stdio）入口：讓 Claude/Gemini/Cursor 等任何 MCP 用戶端直接掛載；開著萬境就同步 3D，離線就單機跑 server.mjs
  motions/         # （可選）外部動作資產槽（如 DAZ / BVH 轉檔 JSON），在 plugin.json 用 files 掛出
  bridge/          # （可選）外部硬體橋接腳本，統一對接 /api/plugin-api?id=<plugin-id>
```

### 2. 三項模組化契約（讓不同 AI 都能共用）
1. **角色無關契約（Caller-Agnostic）**：
   - 絕不寫死特定 AI（例如不寫死小湖）。`server.mjs` 的工具一律從 `args.who` 或 `ctx.caller`（呼叫 MCP 的那位 AI 本人）決定由誰執行；`page.js` 依伺服器傳來的 `actorId / coachId` 驅動**該位 AI 的 3D 身體與聲音**（包含在地 AI 與作客 AI）。
2. **權限三層分級（安全優先、顯式開放）**：
   - `daily: true`：在地居民 AI（本機 `/mcp`）。
   - `mine: true`：主人自己的遠端 AI（持長期鑰匙從 `/guest` 進入）。
   - `guest: true` ＋ `plugin.json` 的 `"guestMcp": true`：開放所有受邀訪客帶來的 AI 透過 `/guest` MCP 使用（適合運動教學、武術對練、互動遊戲；涉及實體硬體或私密資料的外掛預設維持 `false`）。
3. **工具設計契約（對 LLM 友善）**：
   - 每個外掛收斂為 **1 個主入口工具**（`my_<領域>`，例如 `my_coach`、`my_hourglass`），以 `do` 列舉所有子動作（必備 `status` 查詢現況），避免塞爆 AI 的工具上下文。
   - 狀態與個人資料只存於外掛自己資料夾內的 JSON（權限 `0o600`），不污染開源核心與 `world.json`。
   - 動作與資產採標準正規化格式（`registerMotion` / `uan-exercise-motion/1` / `uan-gnm-motion/1`），讓不同身高體型的 AI 裝上外掛就能直接做動作。
