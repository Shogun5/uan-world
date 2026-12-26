# 世界檔 `uan-world/1`

一個世界就是 `worlds/名字/world.json`，加上同資料夾的 `media/`。檔案裡只有資料，沒有程式，所以走進別人的世界不會執行對方寫的程式碼。寫錯時會用白話告訴你哪一格錯了。

座標：公尺。x 往東、y 往上、z 往南。`turn` 是度數：0 面向 +z，90 面向 +x。`at` 寫 `[x,z]` 會自動放在地上，寫 `[x,y,z]` 就是指定高度。

`origin:[x,z]`（可以不寫）：AI 說的 (0, 0) 在哪裡，通常寫家裡的客廳。AI 用 see、body、hand、look、put、world 看到和填的位置都從這裡算起。世界檔本身和畫面不變，直接改檔案的人照舊用原來的座標。

```json
{
  "format": "uan-world/1",
  "name": "世界的名字", "by": "誰蓋的", "about": "一兩句介紹", "license": "CC-BY-4.0",
  "cover": "cover.jpg",
  "spawn": { "at": [0, 8], "turn": 180 },
  "sky": { "time": "dusk", "cloud": 0.4, "haze": 0.1, "wind": 0.6 },
  "land": { "height": 1, "surface": "grass", "edge": "sea" },
  "things": [ { "id": "chair", "is": "椅子", "at": [1, 2], "turn": 90 } ],
  "people": [ { "id": "me", "name": "名字", "at": [0, 2], "turn": 0 } ],
  "places": [ { "name": "朋友家", "to": "https://…/" } ]
}
```

## 天空和土地
- `sky.time`：`dawn`、`day`、`dusk`、`night`，或 `real`（跟著 `home` 那裡真的太陽、月亮和星星走）。`weather` 寫 `real` 就跟著那裡真的天氣。`cloud`、`haze` 是 0–1，`wind` 是 0–2。
- `land.base: "lake"`：直接用現成的湖。不寫就自己捏：
  - `height` 地面高度（水面是 0）、`rough` 起伏、`size` 大小、`surface`：`grass`／`sand`／`snow`／`stone`、`edge`：`hills`／`sea`／`flat`、`mountains` 遠山（0–1，0 是沒有）
  - `hills:[{at,r,h}]` 小山、`waters:[{at,r,deep}]` 水池（r 可以是 `[長,寬]`）、`flats:[{at,size:[寬,深],y}]` 整平（蓋房子的地方一定要有）、`open:[{at,r}]` 不長樹的地方、`paths:[[[x,z],[x,z]…]]` 石板路
  - `trees:{broad,pine}`、`grass`、`reeds`、`rocks`、`lilies`：都是 0–1 的多寡；`boat:{at,turn}` 可以划的船
- `city:{"map":"city.json"}`：真實城市的樓房、道路、公園（用 `citymap.mjs`、`city.mjs` 做，看 [HALL.md](HALL.md)）。
- `talks:[{id,name,at:[x,地板y,z],size:[寬,高,深],door:[x,z],sign:[x,y,z]}]`：小討論室。裡面說的話只有裡面的人聽得到；第一個進去的人主持。
- `rooms:[{at:[x,地板y,z],size:[寬,高,深]}]`：告訴光「這裡是室內」，窗光和燈光會反射。房子都要寫。

## 東西 `things`
`id`、`name`、`about`、`is`（現成的或 makes 裡的）、`at`、`turn`、`scale`、`parts`、`mats:{"原材質":"新材質"}`、`can`、`loose`（會動、可以搬）、`weight` 公斤、`temp` 溫度（茶壺可以是熱的）、`file`（相框、螢幕放的檔案）。

現成的：
- 家具：椅子、凳子、沙發、長椅、懶骨頭、桌子、茶几、書桌、書架、衣櫃、床、地毯、抱枕、畫架、廚檯、浴缸
- 光和火：落地燈、吊燈、蠟燭、石燈籠、壁爐、營火。一個世界最多 64 盞，同時照亮的是離你最近的 16 盞
- 小東西：杯子、碗、書、花瓶、球、風鈴、信箱、相框、螢幕
- 戶外：鞦韆、帳篷、柵欄、石井、涼亭、雪人、門、任意門
- 植物：大樹、花叢、灌木、竹叢、盆栽、仙人掌
- 房子（先用 `flats` 把地整平）：小木屋、石屋、溫室。小木屋和石屋裡面約 4.8 × 3.7 公尺，地板比地面高 0.36；記得寫 `rooms`

不想從零開始：`new_world` 的 `from` 可以選 `snow` 雪原木屋、`oasis` 沙漠綠洲、`peak` 山頂石院、`garden` 花田小屋，檔案在 `starters/`。

**零件 `parts`**：`{shape, at, mat, turn, tilt:[前後,左右], color, name, round}`。`at` 是零件自己的中心，y 從東西的底部算。
- `box` `size:[寬,高,深]`　`ball` `r` 或 `size`　`cylinder` `r, h`（`r2` 上面的半徑、`sides`、`open`）　`cushion` `size` 軟墊
- `lathe` `profile:[[半徑,高]…]` 轉出碗、瓶、燈　`tube` `r, points:[[x,y,z]…]` 彎管　`slab` `outline:[[x,z]…], h` 任意形狀的板
- `wall` `size:[長,高,厚], holes:[{at:[左右,離地], size:[寬,高]}]` 有門窗洞的牆　`roof` `size:[寬,高,深], thick` 斜屋頂
- `text` `text, size:[寬,高], color`　`plant` `kind: leafy/bush/flower/tree/pine/bamboo, h, w, count`　`model` `file:"media/x.glb", size`

**能做的事 `can`**：`{do:"open",parts:["門板"],turn:95,around:[-0.43,0,0]}`（或 `move:[x,y,z]` 拉門）、`{do:"sit",at}`、`{do:"lie",at}`、`{do:"light",at,color,power,part}`、`{do:"sound",tone}`、`{do:"show",kind:"picture"/"video",at,size}`、`{do:"go"}` 任意門、`{do:"read",text}`、`{do:"wear"}` 衣櫃。

`{do:"lift",to:[x,y,z],say}` 電梯，`lift` 可以再加 `stops:[{name,to}]` 讓人選樓層。`{do:"depart",by:"metro"或"heli",at,seat}` 會開走的車，`{do:"links",by,at,size}` 大家留下的家的路線圖，`{do:"board",at,size}` 五子棋盤（要從房主的電腦開門才能一起下）。`{do:"steam",at,size}` 冒熱氣，`{do:"chime",at}` 風鈴（吊點當原點，照真的風速響）、`{do:"music",at}` 唱機（當場編的爵士，沒有版權問題）、`{do:"sing",at,size,turn,desk}` 卡拉OK螢幕（desk 是點歌的位置），`{do:"temple",at,censer,tube,papers}` 廟（博杯、香爐、籤筒、籤櫃的位置）。

**`makes`**：自己的做法，寫一次，用 `is` 叫很多次。
**水、火、熱**（要從房主的電腦開門才會動；只開靜態網頁時沒有）：`{do:"flow",at,rate,temp}` 會流水、`{do:"hold",at,size,leak,full}` 裝得住水（`full` 永遠有水；裝的不是水就寫 `of:"高山茶"`，顏色寫 `tint`）、`{do:"heat",at,r,temp,power}` 會發熱（和 `light` 寫在一起就是火）、`{do:"cool",at,size,temp}` 裡面是冷的。杯子、鍋子這種中間是空的 `lathe`，會自己算出能裝多少水。東西可以寫 `again`：吃完或燒掉後，幾小時後原處再有一份。人可以寫 `needs: true`，才會慢慢覺得渴和餓。
材質可以再寫 `burn`（幾度會著火）、`melt`、`cook: [超過幾度, 幾秒, "變成哪種材質"]`、`food: {fill, water, taste}`、`seen`（變了以後看起來怎樣）。沒有寫食譜：熟、焦、滾、結冰，都是溫度算出來的。

**`materials`**：`{"我的木頭":{"like":"橡木","color":"#8a5a3a","rough":0.5,"density":700,"soft":0.05,"grip":0.5,"bounce":0.3}}`。density 是每立方公尺幾公斤，其他 0–1。內建：橡木、淺木、胡桃木、黑木、木地板、木板、外牆板、灰泥、石頭、石板、紅磚、屋瓦、木瓦、棉麻布、毛線、草編、紙、陶、白瓷、黑鐵、黃銅、鋼、玻璃、葉子、竹子、橡膠、光。

## 住的人 `people`
`id`、`name`、`about`、`at`、`turn`、`do`（一開始的動作）、`touch:false`（不想被碰）、`look`（在頁面上按「調整樣子」捏好會自己存進來；衣服 `top`：長袍、束腰長袍…，頭髮 `hair`：長髮、丸子頭、短髮…）。
`model:"media/me.glb"` 換成自己的模型：Mixamo、VRM、Unreal 或 `skeleton/` 的骨頭名字都認得，DAZ Genesis 9 也可以（從 Blender 匯出 .glb）。`hide:["名稱"]` 藏起模型裡的某些部分，例如多帶的頭髮；`colors:{"名稱":"#8a3f24"}` 換顏色。名稱寫一部分就可以。**買來的模型多半不准給別人下載**：放進開著給人看的世界，等於把檔案傳給每個訪客，先看授權。

## 動作 `motions`
只寫手腳到哪裡，手肘、膝蓋會自己彎。以身高 1.6 公尺為準，x 左正右負、y 離地、z 往前。
```json
"motions": { "敬茶": { "about": "雙手捧茶", "hold": true, "keys": [
  { "t": 0, "left": [0.1,1.0,0.25], "right": [-0.1,1.0,0.25], "leftPalm": "in", "rightPalm": "in" },
  { "t": 1.2, "left": [0.06,1.15,0.45], "right": [-0.06,1.15,0.45], "leftPalm": "in", "rightPalm": "in", "chest": [12,0,0], "smile": 0.6 } ] } }
```
`loop` 重複、`hold` 停在最後。每一格可寫：`left right`（手腕）、`leftFoot rightFoot`、`leftElbow rightElbow leftKnee rightKnee`（往哪邊彎）、`hips` 位置、`body chest head` 角度 `[低頭,轉頭,歪頭]`、`leftPalm rightPalm`：up down in out front back、`leftPoint rightPoint` 手指方向、`fingers` 0 張開–1 握拳、`smile`、`shut` 閉眼。

## 認領與歡迎卡 `care`、`stalls`、`welcome`

- `care`：可以認領的盆栽 id，最多 60 個。`stalls`：可以認領的攤位 id，最多 40 個。大約一天要照顧一次，不會死；十天沒人照顧才會放開。
- `welcome`：第一次來的人看到的卡片，最多 6 個地方：`{ "name": "逛夜市", "say": "雞排、手搖飲", "at": [x, y, z], "turn": 0 }`。找動物的寫 `"pet": "cat1"`，不用寫 `at`。

## 動物 `pets`

貓可以加 `"coat"`：布偶、橘虎斑、黑貓、三花、灰虎斑、賓士、白貓；`"size"`：0.7 到 1.3。最多 8 隻。
`[{"id":"cat1","name":"奶酥","is":"貓","at":[x,高,z],"turn":60}]`。只寫牠在哪裡；要做什麼牠自己決定。

## 可以一起做的事
東西的 `can` 可以寫：`cast`（丟出去看哪一面，`with` 列出一起丟的東西）、`draw`（抽牌）、`read`（翻書）、`paint`（在上面畫）、`mirror`（照得出人）、`fish`（坐在這裡釣魚，`at` 位置、`deep` 前面的水深；要和 `sit` 一起寫，椅子面向水）、`grow`（可以種菜，`cols` 幾格、`gap` 每格多寬、`at` 土面的位置）。內建可用的東西：菜畦、澆水壺、釣魚椅、筊杯、銅錢、易經書、塔羅牌、畫布、大畫架、立鏡、原木長桌。

## 其他
- `home:{country:"TW",city:"花蓮縣",area:"吉安鄉",hello:"一句招呼"}`：世界地圖上的位置。國家用兩個字母的代碼；寫地址會被拒絕。
- `guests:{say,touch,pet,move,seen,voice,ai,self,links}`：訪客可以做什麼。整個 `guests` 沒寫就是全開；有寫的話，沒列到的項目就是不行（只有 `seen` 例外，寫 `false` 才關）。只有房主能在頁面上改。改世界、設定、私下對話和請人離開，永遠只有房主。
- `meet:"https://…/"`：你家門口的網址，開著的時候，從 GitHub 網站進來的人也能見到你。這一行會跟著檔案被複製：別人拿你的世界去改之前，要先刪掉，不然會連到你的電腦。只想讓人找得到你，不用寫它，把網址放上地圖就好。
- `worlds/index.json`：`home` 是一進網站看到的世界，`worlds` 是這個網站所有的世界，`maps` 可以放共用地圖名單的網址。

## 空氣和香味（給 AI 的感受）

- 材質的 `smell`：聞起來怎樣，例如 `"smell": "牛肉湯的香味"`。
- 東西的 `air`：這樣東西裡面的空氣，`{"at": [0,0,0], "size": [寬, 高, 深], "temp": 24, "under": true, "sound": "遠遠的有列車的聲音"}`。`under` 是地下，看不到天空、淋不到雨。
