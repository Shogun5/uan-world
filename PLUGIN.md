# 只屬於你的功能：外掛

想加「只有我自己有」的東西，不要改萬境的程式，做成外掛。外掛放在 `private/plugins/`：不會上傳到 GitHub，更新萬境時也不會被蓋掉。

**外掛是程式，權限和你自己執行的程式一樣大。** 只放你自己寫的，或你看得懂、信任的。別人給的外掛，先請你的 AI 檢查。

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

要用自己的檔案，在 `plugin.json` 的 `files` 寫「名字：資料夾或檔案」，畫面用 `await file("清單.json")` 或 `await model("模型/dress.glb")` 讀。只讀得到寫在這裡的，訪客一律拿不到。

自己帶來的人物（`e.av`）可以 `e.av.garment(模型)` 換衣服（回傳 `on()`、`off()`）、`e.av.hold([[骨頭名, [x,y,z,w], [x,y,z] 或 null]])` 定格姿勢，`hold(null)` 放開。

收得到：`T`（three.js）、`scene`、`camera`、`me`、`people`、`things`、`pets`、`world`、`hush`（顯示一句話）、`ground(x, z, y)`、`low`（手機或頭盔）、`fetch`、`file`、`model`。訪客看不到，AI 的眼睛也看不到。檔案要自己一份寫完，不能 import 別的檔案。

## server.mjs：讓你的 AI 多一種能力
```js
export default ({ dir, log }) => ({
  tools: [{ name: "my_dice", description: "擲一顆骰子", daily: true,
    inputSchema: { type: "object", properties: {} },
    run: () => `擲出 ${1 + Math.floor(Math.random() * 6)}` }],
  stop() {},
});
```
名字要用 `my_` 開頭。`daily: true` 的，住在裡面的在地 AI 也能用。來作客的 AI 用不到。

外掛出錯時會停掉它自己，萬境照常開著；原因寫在開門的黑色視窗，或瀏覽器的主控台。
