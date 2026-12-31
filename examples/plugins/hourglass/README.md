# 沙漏：外掛範本 / Hourglass: a plugin template

把這個資料夾複製到 `private/plugins/hourglass`，重開萬境。面前會出現一座沙漏，按 E 或用選單翻過來；AI 用 `my_hourglass`。
Copy this folder to `private/plugins/hourglass` and restart UAN World. Press E or use the menu to turn it; an AI uses `my_hourglass`.

- `plugin.json`：名字和開關 / name and switch
- `server.mjs`：剩多久、AI 的能力、存檔 / the facts, the AI's ability, saving
- `page.js`：樣子和選單 / looks and menus

不連網路，不需要金鑰，訪客的 AI 不能用。
No network, no keys, not available to visitors' AIs.

改成自己的：換資料夾名字、`plugin.json` 的 `name`、工具名字 `my_…`，再請你的 AI 改內容。寫法在 [PLUGIN.md](../../../PLUGIN.md)、[PLUGIN.en.md](../../../PLUGIN.en.md)。
To make your own: change the folder name, the `name` in `plugin.json` and the tool name `my_…`, then ask your AI to change the rest.
