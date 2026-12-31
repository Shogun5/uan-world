// 沙漏的「事實」都在這裡：剩多久、誰翻的、做什麼用。畫面和 AI 都來問它，所以兩邊看到的一定一樣。
// 不連網路、不碰別的檔案，只在自己的資料夾存一份 state.json。
import fs from "node:fs";
import path from "node:path";

export default ({ dir, send, log }) => {
  const file = path.join(dir, "state.json");
  const clean = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, n);
  let state = { start: 0, end: 0, what: "", by: "" }, timer = null;
  try { const old = JSON.parse(fs.readFileSync(file, "utf8")); if (Number.isFinite(old.start) && Number.isFinite(old.end)) state = { start: old.start, end: old.end, what: clean(old.what, 40), by: clean(old.by, 24) }; } catch { /* 第一次用，還沒有檔案 */ }

  const left = () => Math.max(0, state.end - Date.now());
  const view = () => ({ ...state, now: Date.now() });               // now 讓畫面不必相信自己的時鐘
  const save = () => { fs.writeFileSync(file + ".tmp", JSON.stringify(state)); fs.renameSync(file + ".tmp", file); };
  const arm = () => { clearTimeout(timer); if (left()) { timer = setTimeout(() => { send({ ...view(), done: true }); log("沙漏漏完了"); }, left()); timer.unref?.(); } };

  const turn = (minutes, what, by) => {
    const m = Number(minutes ?? 25);
    if (!Number.isFinite(m) || m < 0.1 || m > 180) return "minutes 要在 0.1 到 180 之間";
    const now = Date.now();
    state = { start: now, end: now + Math.round(m * 60000), what: clean(what, 40), by: clean(by, 24) };
    save(); arm(); send(view());
    return `沙漏翻過來了，${m} 分鐘${state.what ? "，用來" + state.what : ""}。`;
  };
  const stop = () => { if (!left()) return "沙漏本來就停著。"; state = { ...state, end: Date.now() }; clearTimeout(timer); save(); send(view()); return "沙漏放平了。"; };
  const status = () => {
    if (!state.end) return "沙漏還沒有人用過。";
    if (!left()) return "沙漏是空的，已經漏完或停下來了。";
    const s = Math.ceil(left() / 1000);
    return `還剩 ${Math.floor(s / 60)} 分 ${s % 60} 秒${state.what ? "，正在" + state.what : ""}${state.by ? "（" + state.by + "翻的）" : ""}。`;
  };

  arm();
  return {
    hello: () => view(),                                              // 主人一進門，畫面先拿到現在的狀態
    api: (body) => {                                                  // 畫面按按鈕走這裡，只有主人用得到
      if (body.do === "turn") return { text: turn(body.minutes, body.what, "主人"), state: view() };
      if (body.do === "stop") return { text: stop(), state: view() };
      return { text: status(), state: view() };
    },
    tools: [{                                                         // AI 走這裡
      name: "my_hourglass",
      description: "桌上的沙漏。status 看還剩多久；turn 翻過來開始，minutes 幾分鐘（0.1–180，不寫是 25），what 用來做什麼；stop 停下來",
      daily: true, mine: true, guest: false,
      inputSchema: { type: "object", properties: { do: { type: "string", enum: ["status", "turn", "stop"] }, minutes: { type: "number" }, what: { type: "string", maxLength: 40 } }, required: ["do"] },
      run: (args, { caller } = {}) => args.do === "turn" ? turn(args.minutes, args.what, caller?.name || "AI") : args.do === "stop" ? stop() : status(),
    }],
    stop() { clearTimeout(timer); },
  };
};
