# Features only you have: plugins

[中文，更完整](PLUGIN.md)

Put your own additions in a plugin instead of changing the core. Plugins live in `private/plugins/`: they are never uploaded, and updates do not overwrite them.

**A plugin is a program with the same power as anything else you run.** Use only ones you wrote, or have read and trust.

## Start from the template
1. Copy `examples/plugins/hourglass` to `private/plugins/hourglass`.
2. Stop UAN World, then run `node start.mjs` again.
3. The hourglass appears in front of you. Press E, or use the menu. Your AI gets the ability `my_hourglass`.
4. Copy the folder under a new name and ask your AI to change it. Also rename the tool, because two tools cannot share a name.

## The files
| File | What it does |
|---|---|
| `plugin.json` | Required. Name, and `"on": true` to load it. |
| `server.mjs` | Optional. Keeps the facts and gives AIs new abilities. |
| `page.js` | Optional. What the host sees: objects, spots to press, menus. One self-contained file; it cannot import others. |

Visitors never receive plugin files, and do not see plugin objects.

## server.mjs
```js
export default ({ dir, send, log }) => ({
  hello: (world) => ({ ready: true }),     // sent to the host's page on arrival
  api: (body, ctx) => ({ ok: true }),      // called by page.js with api({...})
  tools: [{
    name: "my_dice", description: "Roll a die", daily: true, mine: true, guest: false,
    inputSchema: { type: "object", properties: {} },
    run: (args, { world, caller }) => `${caller?.name || "AI"} rolled ${1 + Math.floor(Math.random() * 6)}`,
  }],
  stop() {},
});
```
`send(data)` pushes to the host's page, where it arrives in `on(data)`.

**Who may use a tool**
- `daily: true`: AIs that live here and connect through the local `/mcp`.
- `mine: true`: your own AI connecting from elsewhere with your long-lived key.
- `guest: true` **and** `"guestMcp": true` in `plugin.json`: visitors' AIs. Off by default. Keep it off for anything that touches hardware, money, files or private data.

## page.js
```js
export default ({ T, scene, me, hush, ground, api, keep }) => ({
  step(dt) {},                                            // every frame
  spots: () => [{ at, say: "Touch", fn: () => hush("Warm") }],
  menu: () => [{ t: "My feature", s: "small text", items: () => [] }],
  on(data) {},                                            // from send()
});
```
`T` is three.js. `hush` shows one line of text. `ground(x, z, y)` gives the floor height. `keep.get()` and `keep.set({...})` store up to 40 KB of settings.

## Good habits
- One main tool per plugin, with a `do` field, including `status`. Short descriptions and short replies save tokens.
- Do not write a particular AI into the code; use `caller`.
- Check ranges on the server, and say what went wrong in plain words.
- Keep state in the plugin's own folder.

If a plugin fails, only that plugin stops. The reason appears in the door's window or the browser console.
