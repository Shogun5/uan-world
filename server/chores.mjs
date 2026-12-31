// 自主家務與「昨日未竟」任務帳本（AUT-01 精神）：只存在本機 private/tasks.json，訪客讀不到。
// 核心原則：先觀察再記錄、有操作再核對前後真實狀態、沒變就不報完成、主人回來安全暫停、隔日可接續。
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

function writeSafe(file, text) {
  const dir = path.dirname(file), tmp = file + ".tmp";
  fs.mkdirSync(dir, { recursive: true });
  try {
    fs.writeFileSync(tmp, text, { mode: 0o600 });
    fs.renameSync(tmp, file);
  } catch {
    try { fs.unlinkSync(tmp); } catch {}
    fs.writeFileSync(file, text, { mode: 0o600 });
  }
}

export function createChores(root) {
  const file = root ? path.join(root, "private", "tasks.json") : null;
  let db = null;
  const load = () => {
    if (db) return db;
    if (!file) return (db = { tasks: [] });
    try {
      const j = JSON.parse(fs.readFileSync(file, "utf8"));
      db = { tasks: Array.isArray(j?.tasks) ? j.tasks : [] };
    } catch {
      db = { tasks: [] };
    }
    return db;
  };
  const save = () => {
    if (!file || !db) return;
    if (db.tasks.length > 80) db.tasks = db.tasks.slice(-80);
    writeSafe(file, JSON.stringify(db, null, 2));
  };
  const find = (who, id) => load().tasks.find((t) => t.who === who && t.id === id);

  return {
    list(who, includeDone = false) {
      return load().tasks.filter((t) => t.who === who && (includeDone || t.status === "open" || t.status === "paused"));
    },
    plan(who, { title, target = "", observed = "", expected = "", snapshot = null }) {
      const L = load().tasks;
      const cleanTitle = String(title ?? "").trim().slice(0, 80);
      if (!cleanTitle) return { ok: false, text: "要寫清楚想做什麼（title）" };
      const cleanTarget = String(target ?? "").trim().slice(0, 60);
      const dup = L.find((t) => t.who === who && (t.status === "open" || t.status === "paused") && ((cleanTarget && t.target === cleanTarget) || t.title === cleanTitle));
      if (dup) return { ok: true, reused: true, task: dup, text: `這件事已經在清單裡（${dup.id}：${dup.title}，目前狀態：${dup.status}）` };
      const openCount = L.filter((t) => t.who === who && (t.status === "open" || t.status === "paused")).length;
      if (openCount >= 12) return { ok: false, text: "未完成的家務已經 12 件了，先處理或放下一件再記新的" };
      const now = new Date().toISOString();
      const task = {
        id: "ch_" + crypto.randomBytes(3).toString("hex"),
        who,
        title: cleanTitle,
        target: cleanTarget,
        observed: String(observed ?? "").trim().slice(0, 200),
        expected: String(expected ?? "").trim().slice(0, 160),
        last_step: "已觀察並記下",
        acted: false,
        status: "open",
        snapshot: snapshot ?? null,
        created_at: now,
        updated_at: now,
        verified_at: null,
        done_by: null
      };
      L.push(task);
      save();
      return { ok: true, task, text: `記下了（${task.id}）：${task.title}${task.target ? `（目標 ${task.target}）` : ""}。動手後記得用 verify 核對真實狀態。` };
    },
    step(who, id, note) {
      const t = find(who, id);
      if (!t) return { ok: false, text: "找不到這筆任務編號" };
      if (t.status === "done") return { ok: false, text: "這件事已經完成了" };
      t.status = "open";
      t.acted = true;
      t.last_step = String(note ?? "").trim().slice(0, 180) || "已執行一步";
      t.updated_at = new Date().toISOString();
      save();
      return { ok: true, task: t, text: `已更新進度（${t.id}）：${t.last_step}` };
    },
    verify(who, id, checkState, note = "") {
      const t = find(who, id);
      if (!t) return { ok: false, text: "找不到這筆任務編號" };
      const now = new Date().toISOString();
      if (checkState) {
        if (checkState.missing) {
          t.status = "blocked";
          t.last_step = "核對失敗：目標物已經不在現場";
          t.updated_at = now;
          save();
          return { ok: false, task: t, text: `核對未通過（${t.id}）：目標 ${t.target} 目前不在場上，不可報完成（已標記 blocked）。` };
        }
        if (checkState.changed === false) {
          t.updated_at = now;
          save();
          return { ok: false, task: t, text: `核對未通過（${t.id}）：${checkState.reason || "現場狀態和動手前沒有變化"}，還不能標記完成。` };
        }
        if (checkState.changed === true && !t.acted) {
          t.status = "done";
          t.done_by = "他人";
          t.verified_at = now;
          t.updated_at = now;
          t.last_step = "重新讀回時發現已由他人完成，不需重複動手";
          save();
          return { ok: true, task: t, text: `核對結果（${t.id}）：${checkState.reason || "狀態已由其他人完成"}，已結案註記「他人完成」，不需重做也不要當成自己做的。` };
        }
      }
      t.status = "done";
      t.done_by = "自己";
      t.verified_at = now;
      t.updated_at = now;
      if (note) t.last_step = String(note).trim().slice(0, 180);
      save();
      return { ok: true, task: t, text: `核對通過，已完成（${t.id}）：${t.title}${checkState?.reason ? "（" + checkState.reason + "）" : ""}` };
    },
    pause(who, why = "先暫停") {
      const L = load().tasks;
      let n = 0;
      const now = new Date().toISOString();
      for (const t of L) {
        if ((!who || t.who === who) && t.status === "open") {
          t.status = "paused";
          t.last_step = `${t.last_step}（${why}）`.slice(0, 180);
          t.updated_at = now;
          n++;
        }
      }
      if (n) save();
      return n;
    },
    drop(who, id, why = "") {
      const t = find(who, id);
      if (!t) return { ok: false, text: "找不到這筆任務編號" };
      t.status = "dropped";
      t.last_step = String(why || "先放下不做").slice(0, 180);
      t.updated_at = new Date().toISOString();
      save();
      return { ok: true, text: `已放下任務（${t.id}）：${t.title}` };
    },
    summary(who) {
      const open = this.list(who, false);
      if (!open.length) return "";
      return open.slice(-4).map((t) => `- [${t.id}] ${t.title}（${t.status === "paused" ? "暫停中" : "進行中"}，上次：${t.last_step}）`).join("\n");
    }
  };
}
