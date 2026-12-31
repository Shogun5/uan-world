// 背景分身特訓排程與控制（零阻塞主伺服器、零 LLM Token、不中斷本尊生活）
// - 預設開啟夜間自動特訓（02:00–05:00 且屋內無真人互動時，每天自動派子行程跑一次 night-train.mjs）
// - 也可由房主隨時一鍵觸發背景分身特訓，練完自動熱重載 gait 並廣播給所有連線畫面
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { gaitKey } from "./gait.mjs";

export function createTrainer({ root, gait, worlds, log = () => {} }) {
  const cfgFile = path.join(root, "private", "train-config.json");
  const script = path.join(root, "night-train.mjs");
  const loadCfg = () => {
    try { return { nightAuto: true, hourStart: 2, hourEnd: 5, lastAutoDate: "", ...JSON.parse(fs.readFileSync(cfgFile, "utf8")) }; }
    catch { return { nightAuto: true, hourStart: 2, hourEnd: 5, lastAutoDate: "" }; }
  };
  const cfg = loadCfg();
  const saveCfg = () => {
    try {
      fs.mkdirSync(path.dirname(cfgFile), { recursive: true });
      const data = JSON.stringify(cfg, null, 2), tmp = cfgFile + ".tmp";
      fs.writeFileSync(tmp, data, { mode: 0o600 });
      try { fs.renameSync(tmp, cfgFile); }
      catch { fs.writeFileSync(cfgFile, data, { mode: 0o600 }); try { fs.rmSync(tmp, { force: true }); } catch {} }
    } catch {}
  };

  let running = false, child = null, lastRun = null;

  const pushHotReload = () => {
    gait.reload();
    for (const w of worlds.all.values()) {
      for (const p of w.folk()) {
        if (p.guest && !p.mine) continue;
        const g_ = gait.of(gaitKey(p), false), L_ = gait.use(g_);
        w.gaitTell?.(p.id, { grasp: gait.skill(g_), ...(L_ ? { loop: L_ } : {}) });
        if (L_ && w.people[p.id]) w.people[p.id].own = g_.speed;
      }
    }
  };

  const start = ({ auto = false, who = "", rounds = auto ? 28 : 20 } = {}) => {
    if (running) return { ok: false, running: true, text: "分身正在背景特訓中，再幾秒就完成了（本尊照常生活不受影響）" };
    if (!fs.existsSync(script)) return { ok: false, running: false, text: "找不到 night-train.mjs" };
    running = true;
    const args = [script, "--rounds", String(rounds)];
    if (who) args.push("--who", who);
    if (auto) args.push("--auto");
    let out = "", err = "";
    try {
      child = spawn(process.execPath, args, { cwd: root, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    } catch (e) {
      running = false;
      return { ok: false, running: false, text: "啟動分身訓練失敗：" + e.message };
    }
    child.stdout?.on("data", (d) => { out += d; if (out.length > 16000) out = out.slice(-16000); });
    child.stderr?.on("data", (d) => { err += d; if (err.length > 4000) err = err.slice(-4000); });
    child.on("close", (code) => {
      running = false;
      child = null;
      if (code === 0) {
        pushHotReload();
        let parsed = null;
        try { parsed = JSON.parse(out.trim().split("\n").at(-1)); } catch {}
        lastRun = { ok: true, at: new Date().toISOString(), auto, totalMs: parsed?.totalMs ?? 0, results: parsed?.results ?? [] };
        if (auto) { cfg.lastAutoDate = new Date().toLocaleDateString("sv"); saveCfg(); }
        log(`Sim-to-Real 分身特訓完成（${auto ? "夜間自動" : "手動"}，${((lastRun.totalMs || 0) / 1000).toFixed(1)} 秒），已熱載入小腦並匯出機器人策略`);
      } else {
        lastRun = { ok: false, at: new Date().toISOString(), auto, error: (err || out).slice(0, 200) };
        log("Sim-to-Real 分身特訓未完成：" + lastRun.error);
      }
    });
    return { ok: true, running: true, text: "已派出物理分身在背景進行 Sim-to-Real 特訓（本尊照常生活，0 Token、不佔顯卡）" };
  };

  const hasActiveHuman = () => {
    const now = Date.now();
    for (const w of worlds.all.values()) {
      for (const p of w.pages.values()) {
        if (!p.eyes && p.ready && now - (p.seen ?? 0) < 60000) return true;
      }
    }
    return false;
  };

  // 每 10 分鐘檢查一次是否進入夜間空閒訓練時段（預設 02:00–05:00，每天自動跑一次）
  const timer = setInterval(() => {
    if (!cfg.nightAuto || running) return;
    const now = new Date(), hr = now.getHours(), today = now.toLocaleDateString("sv");
    if (hr < cfg.hourStart || hr >= cfg.hourEnd || cfg.lastAutoDate === today) return;
    if (hasActiveHuman()) return;
    start({ auto: true, rounds: 28 });
  }, 600000);
  timer.unref?.();

  return {
    start,
    setNightAuto(on) { cfg.nightAuto = !!on; saveCfg(); return cfg.nightAuto; },
    status() {
      const residents = [];
      const seen = new Set();
      for (const w of worlds.all.values()) {
        for (const p of w.built.world?.people ?? []) {
          const k = gaitKey(p);
          if (seen.has(k)) continue;
          seen.add(k);
          residents.push({ name: p.name || p.id, ...gait.summary(k, false) });
        }
      }
      if (!residents.length && gait.listKeys().includes("res:hu")) {
        residents.push({ name: "小湖", ...gait.summary("res:hu", false) });
      }
      return {
        running,
        nightAuto: cfg.nightAuto,
        window: `${String(cfg.hourStart).padStart(2, "0")}:00–${String(cfg.hourEnd).padStart(2, "0")}:00`,
        lastAutoDate: cfg.lastAutoDate,
        lastRun,
        residents
      };
    },
    stop() { clearInterval(timer); try { child?.kill(); } catch {} }
  };
}
