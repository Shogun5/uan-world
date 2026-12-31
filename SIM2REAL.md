# UAN World — Sim-to-Real 物理運動小腦與分身訓練教材（Apache-2.0）

這份文件是給想複製、延伸或研究 **「讓虛擬世界 AI 練出可遷移至實體人形機器人的運動能力」** 的開發者與同好所寫的標準流程與教材。

---

## 一、核心設計哲學：兩層式架構＋人機分軌

1. **System 2（大腦 / LLM）與 System 1（物理運動小腦）分離**
   - **大腦（LLM）** 只負責高階意圖、情感與語言（例如「端茶壺去客廳」、「把椅子搬到窗邊」）。
   - **運動小腦（System 1，純 CPU 剛體物理控制）** 負責 60Hz–1600Hz 關節力矩、重心平衡、踝／髖反射、雙手配重與觸覺夾持防滑。
2. **人機分軌原則（Human-AI Split）**
   - **人類玩家（手機／電腦／VR）**：完整保留直覺流暢的操作輔助，不因物理擬真而犧牲互動樂趣。
   - **AI 角色（在地居民與跨空間作客 AI）**：逐步拆除寫死動畫與磁吸外掛，改由跨空間跟隨「角色身分」的運動小腦驅動——活越久、練越多，動作越穩健自然。
3. **白天自然體驗 ＋ 夜間分身鞏固（Online + Offline Sim-to-Real）**
   - **白天生活（Online）**：AI 每次拿、放、倒、抬重物，都會依重量與力道自動累積日常經驗 `xp` 與手感。
   - **夜間／手動分身特訓（Offline Shadow Clone）**：純 CPU 剛體物理分身在獨立背景子行程中跑數百次域隨機化模擬，**0 LLM Token、0 GPU 佔用、完全不打斷本尊聊天與生活**，練完自動熱載入（Hot-Reload）。

---

## 二、物理環境規格（模擬真實人形機器人約束）

| 項目 | 規格（SI 單位） | 對應程式 |
| --- | --- | --- |
| 角色標準體重 | `66.0 kg`（雙足 18-DOF） | `server/walker.mjs`, `server/robot-sim.mjs` |
| 單手舉重上限 | `7.0 kg`（超過需雙手或改推） | `engine/physics.js`, `engine/hands.js` |
| 雙手搬運門檻 | `>= 1.5 kg` 自動切換雙手環抱＋軀幹後傾配重 | `engine/people.js`, `engine/body.js` |
| 合力搬重門檻 | 單人上限 `30 kg`（重沙發／餐桌需 2 人合力 `hand lift`） | `server/together.mjs`, `engine/physics.js` |
| 物理脫手（AI 限定） | 碰撞障礙、超載或持續應力超標即真實脫手掉落 | `engine/physics.js`, `engine/hands.js` |
| 倒水手腕穩度 | 小腦熟練度 `< 55%` 易濺灑；`>= 68%` 穩倒不灑 | `server/tools.mjs` (`hand pour`) |
| 觸覺自適應夾爪 | 依物品重量估測止滑力 × 握力安全係數（太輕滑落、太猛捏碎） | `server/grasp.mjs` |

---

## 三、四階段全課表分層訓練教材（粗動作 → 動作轉換 → 精細與人機協同 → 全身整合）

比照人類動作發展、物理治療生物力學與現代人形機器人 Whole-Body Loco-Manipulation 訓練架構，`night-train.mjs`（底層引擎 `server/robot-sim.mjs` ＋ `server/skills-sim.mjs`）涵蓋 4 大階段、並全面加入 **硬體現實鴻溝域隨機化（`14–18 ms` 伺服延遲、`±0.012 rad` IMU 雜訊、`0.90–1.08×` 機身質量與 `±2 cm` 質心偏移、液體晃動 Slosh）**，全程以 **只進不退（Monotonic Elitism）** 保護既有肌肉記憶：

### Stage 1 — 粗動作基礎（Gross Motor，`--stage gross`）
1. **坐穩平衡（`sit`，240Hz）**：前／左／右三向干擾恢復與手掌撐地減震。
2. **站穩反射（`stand`，1600Hz）**：高低摩擦地面（`μ = 0.65–0.90`）承受前後推擊＋`16ms` 伺服延遲與質量偏移。
3. **雙足步態（`walk`，1600Hz）**：木地板／滑磁磚／`2.5%` 緩坡＋`16ms` 延遲與質心偏移，採臨界阻尼足跟吸震與庫侖摩擦錐，擷取 24 幀高擺盪屈膝步態循環（`gait_loop_24`）。

### Stage 2 — 動作轉換與多向敏捷（Transitions & Agility，`--stage transition`）
4. **六項關鍵轉換與防跌恢復（`transition`，240Hz）**：
   - **坐到站（Sit-to-Stand）**：軀幹前傾把質心移入足底支撐面後伸膝起立。
   - **站到坐（Stand-to-Sit）**：離心煞車緩降，椅面著陸速度 `< 0.35 m/s`。
   - **強推跨步防跌反射（Push-Recovery Stepping）**：承受 `165N` 強推以 Capture-Point 跨步攔截重心不打滑。
   - **原地轉身、側步與急停（Yaw Turn / Sidestep / Decel）**：90° 轉向、側移與急停不側翻。
   - **上下 16cm 階梯與深蹲撿物（Stairs & Squat-to-Pick）**：抬腳越障裕度＋深蹲撿 `1.2kg` 重物。
   - **安全跌倒卸力與自主爬起（Safe Fall & Get-Up）**：收下巴屈肘控制頭撞速度 `< 1.8 m/s` 並四足撐起站立。

### Stage 3 — 精細操控與人機安全協同（Fine Motor & HRI，`--stage fine` / `--stage interact`）
5. **抓握與精準倒水（`grasp`，240Hz）**：脆杯觸覺夾持防捏碎、茶壺前臂旋前倒水、水壺穩腕輕放、雙手餐椅配重，以及 **`16ms` 延遲＋液體晃動（Slosh）** 倒水測試。
6. **雙手協同、推拉阻抗與人機安全退讓（`interact`，240Hz）**：
   - **雙手非對稱協同（Bimanual Asymmetric）**：左手穩扶輕杯＋右手倒茶。
   - **真人遞物交接（Human Handover）**：感測對方接穩卸載 `> 72%` 才鬆手，不提前摔落也不拉扯。
   - **推拉重物全身阻抗（Push / Pull）**：身體前傾＋腳底摩擦錐反推 `28kg` 餐椅／重門不自滑。
   - **人機碰撞安全退讓（Human-Safe Active Compliance）**：意外碰到真人 `25ms` 內降剛度退讓，峰值接觸力嚴格 `< 28N` 且不自倒。

### Stage 4 — 全身整合協同（Integrated Loco-Manipulation，`--stage combine`）
7. **邊走邊端全身協同（`combine`）**：將角色真實步態落地衝擊（`strideShock`）、液體晃動（Slosh）與 `14ms` 硬體延遲耦合進手腕控制器，測試「邊走邊端滿杯不灑」與「斜坡搬 `2kg` 不脫手」。

---

## 四、如何啟動與複製這套訓練流程

### 方式 1：指令列一鍵分身訓練（適合開發者、批次訓練或排程）
```bash
# 訓練所有在地居民與永久建檔的自有 AI（預設 24 輪深度課程）
node night-train.mjs

# 只針對指定角色訓練（例如小湖）
node night-train.mjs --who res:hu --rounds 30
```
執行完成後會自動產出：
- `private/gait.json`：跨空間角色肌肉記憶存檔
- `private/robot-policies/<character>.json`：標準 SI 單位可攜機器人策略檔
- `private/robot-policies/latest-report.md`：中文晨間訓練對照表
- `private/robot-policies/training-log.jsonl`：歷次訓練歷史紀錄

### 方式 2：世界內自動夜間排程 ＋ 選單一鍵特訓（不打斷本尊）
- 伺服器啟動後預設開啟 **夜間自動分身特訓**：每天 `02:00–05:00` 若屋內沒有真人互動，自動啟動背景子行程跑 `night-train.mjs --auto`，完成後熱載入到本尊。
- 房主也可隨時在選單 **`我與夥伴 → 分身動作特訓`** 點選「立即派分身特訓（不打斷聊天）」或開關夜間自動排程。

### 方式 3：讓 AI 在世界裡自主練習（MCP / Guest Tool）
AI 可直接呼叫 `gait` 工具自主訓練並匯出策略：
```json
{"do": "practice", "skill": "all"}
{"do": "export"}
```

---

## 五、SI 單位機器人策略匯出格式（`uan-robot-policy/1`）

匯出檔案位於 `private/robot-policies/<character>.json`（僅限本機，不對訪客開放），全部採用標準國際單位制（`m`、`kg`、`rad`、`N`、`N·m`、`Hz`）：

- `embodiment`：18-DOF 雙足構型、各關節最大力矩上限（`hip_pitch: 210 N·m`、`knee_pitch: 190 N·m`、`ankle_pitch: 130 N·m`、`shoulder_pitch: 38 N·m`、`elbow_pitch: 25 N·m`、`wrist_pitch: 8.5 N·m`）與夾爪最大夾持力（`95 N`）。
- `domain_randomization`：七大技能（`walk / stand / sit / transition / grasp / interact / combine`）的域隨機化通過率與 `sim2real_hardware_dr`（延遲／雜訊／質量／質心／液體晃動規格）。
- `controllers`：
  - `locomotion`：雙足 PD 剛度／阻尼、步頻週期 `stride_period_s`、步寬 `stance_width_m` 與 24 幀參考軌跡 `gait_loop_24`。
  - `balance_reflex`：踝策略增益 `ankle_cop_gain` 與髖策略增益 `hip_strategy_gain`。
  - `seated_balance`：坐姿三向干擾控制參數。
  - `transitions_and_agility`：坐站前傾角、離心煞車阻尼、跨步防跌 Capture-Point 增益、階梯足尖裕度與安全跌倒收保護係數。
  - `manipulation`：夾爪力度、肩／肘／腕阻抗參數（`Kp / Kd`）、前臂中立位增益與軀幹配重係數。
  - `human_robot_interaction`：雙手副手穩扶力、真人交接卸載釋放門檻、推拉前傾角與人機碰撞主動降剛度退讓係數（安全力上限 `28 N`）。
  - `whole_body_coordination`：四階段整合協同強健度。

未來接軌 **ROS 2 / MuJoCo / Isaac Lab / Unitree G1 / Figure** 等人形機器人平台時，只需撰寫一層輕量關節對應轉接器（Joint Retargeting Adapter）讀取 `uan-robot-policy/1`，即可將 AI 在萬境累積的「運動性格與平衡習慣」帶上實體機身。
