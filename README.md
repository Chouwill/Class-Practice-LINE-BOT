# LINE Bot 使用說明

## 專案概述

這是一個基於 Node.js 開發的 LINE Bot，提供匯率查詢、美食推薦等功能。專案使用 ES Modules 模組系統，透過 LINE Messaging API 與使用者互動。

**主要功能**：
- 💵 美元匯率查詢
- 🍽️ 附近農村美食推薦（基於位置）
- ⚡ 快速回覆選單
- 🔘 Postback 事件處理

## 前置作業

### 1. 初始化專案
```bash
npm init --yes
```
⚠️ **注意**：資料夾名稱禁止使用中文，否則可能導致模組載入失敗

### 2. 安裝開發依賴
```bash
npm i -D nodemon
```
`nodemon` 用於開發時自動重啟伺服器，當檔案變更時會自動重新載入。

### 3. 安裝專案依賴
```bash
npm i linebot dotenv axios
```
- `linebot`：LINE Bot SDK，用於處理 LINE Messaging API
- `dotenv`：環境變數管理，從 `.env` 檔案載入設定
- `axios`：HTTP 客戶端，用於發送 API 請求

### 4. 設定 ESLint
```bash
npm init @eslint/config@latest
```
選擇選項：
- What do you want to lint? → **javascript**
- How would you like to use ESLint? → **problems**
- What type of modules does your project use? → **esm**
- Which framework does your project use? → **none**
- Does your project use TypeScript? → **No**
- Where does your code run? → **node**

### 5. 安裝 Prettier 相關套件
```bash
npm i -D eslint-config-prettier eslint-plugin-prettier prettier
```
這些套件用於整合 ESLint 與 Prettier，確保程式碼風格一致。

## 環境變數設定

建立 `.env` 檔案在專案根目錄，設定以下變數：

```env
CHANNEL_ID=你的_CHANNEL_ID
CHANNEL_SECRET=你的_CHANNEL_SECRET
CHANNEL_ACCESS_TOKEN=你的_CHANNEL_ACCESS_TOKEN
PORT=3000
```

**取得 LINE Bot 認證資訊**：
1. 前往 [LINE Developers](https://developers.line.biz/)
2. 建立 Provider 和 Channel
3. 在 Channel 設定頁面取得上述三個值

⚠️ **安全提醒**：`.env` 檔案包含敏感資訊，請勿提交到版本控制系統（已包含在 `.gitignore`）。

## 啟動專案

### 開發模式
```bash
npm run dev
```
使用 `nodemon` 會自動監聽檔案變化並重啟伺服器，適合開發時使用。

### 生產模式
```bash
node index.js
```
直接執行 Node.js，適合正式環境部署。

**啟動成功訊息**：終端機應顯示 `機器人啟動`，表示 Bot 已成功啟動並監聽指定 port。

## 功能詳細說明

### 1. 匯率查詢（USD）

**觸發方式**：傳送文字訊息 `usd`

**完整邏輯流程**：
1. 使用者在 LINE 中傳送 `usd` 文字訊息
2. `index.js` 的 `bot.on('message')` 監聽器觸發
3. 檢查 `event.message.type === 'text'` 確認是文字訊息
4. 檢查 `event.message.text === 'usd'` 確認指令內容
5. 呼叫 `commandUSD(event)` 函式，傳入事件物件
6. `usd.js` 執行：
   - 使用 `axios.get()` 發送 HTTP GET 請求到 `https://tw.rter.info/capi.php`
   - API 回傳 JSON 格式的匯率資料
   - 從回應中解構取得 `data` 物件
   - 從 `data.USDTWD.Exrate` 取得美元對台幣的匯率數值
   - 將匯率轉成字串後透過 `event.reply()` 回覆給使用者

**程式碼解析**：

```javascript
// commands/usd.js
import axios from 'axios'

export default async (event) => {
  console.log('usd')
  try {
    // 取得匯率
    const { data } = await axios.get('https://tw.rter.info/capi.php')
    // 利用解構賦值直接取得 axios 回應的 data 屬性
    // axios.get() 回傳格式：{ data: {...}, status: 200, headers: {...} }

    console.log("美金匯率：", data.USDTWD.Exrate)

    // 回覆匯率給使用者
    const result = await event.reply(data.USDTWD.Exrate.toString())
    // event.reply() 回傳 Promise，resolve 後得到回覆結果

    // 檢查回覆是否成功
    if (result.message) {
      // 如果 result 包含 message 屬性，表示回覆失敗
      await event.reply('發生錯誤')
      console.log(result)
    }
  } catch (error) {
    // 處理網路錯誤、API 錯誤等異常情況
    console.log(error)
  }
}
```

**API 回應格式**：
`tw.rter.info/capi.php` 回傳的 JSON 結構範例：
```json
{
  "USDTWD": {
    "Exrate": 31.5,
    "UTC": "2024-01-15 10:30:00"
  },
  "EURTWD": {
    "Exrate": 34.2,
    "UTC": "2024-01-15 10:30:00"
  }
}
```

**技術重點**：
- **非同步處理**：使用 `async/await` 處理 HTTP 請求，避免阻塞主執行緒
- **解構賦值**：`const { data } = ...` 直接取得 API 回應的資料部分
- **錯誤處理**：雙層錯誤處理機制
  - `try-catch`：捕捉網路錯誤、API 錯誤
  - `result.message` 檢查：捕捉 LINE API 回覆失敗
- **型別轉換**：`.toString()` 將數字轉為字串，符合 LINE API 的文字訊息格式

**程式碼位置**：`commands/usd.js`

---

### 2. 美食推薦（Food）

**觸發方式**：傳送位置訊息（透過 LINE 的位置分享功能）

**完整邏輯流程**：
1. 使用者在 LINE 中傳送位置訊息
2. `index.js` 監聽到 `event.message.type === 'location'`
3. 呼叫 `commandFood(event)` 函式
4. `food.js` 執行：
   - 從政府開放資料平台取得農村美食資料
   - 計算每個美食地點與使用者位置的距離
   - 依照距離由近到遠排序
   - 取出距離最近的前 3 筆資料
   - 將資料填入 Flex Message 模板
   - 組成輪播卡片（Carousel）回覆給使用者

**程式碼解析**：

```javascript
// commands/food.js
import axios from 'axios'
import template from '../templates/food.json' with { type: 'json' }
import { distance } from '../utils/distance.js'

export default async (event) => {
  try {
    // 1. 取得農村美食開放資料
    const { data } = await axios.get(
      'https://data.moa.gov.tw/Service/OpenData/ODwsv/ODwsvTravelFood.aspx?IsTransData=1&UnitId=193'
    )

    // 2. 資料處理流程（鏈式呼叫）
    const bubbles = data
      // 步驟 1：計算距離
      .map((value) => {
        value.distance = distance(
          value.Latitude,           // 美食地點緯度
          value.Longitude,          // 美食地點經度
          event.message.latitude,   // 使用者位置緯度
          event.message.longitude,  // 使用者位置經度
          'K'                       // 單位：公里
        )
        return value
      })
      // 步驟 2：依照距離排序（由小到大）
      .sort((a, b) => {
        return a.distance - b.distance
      })
      // 步驟 3：取出前 3 筆
      .slice(0, 3)
      // 步驟 4：組成 Flex Message 卡片
      .map((value) => {
        // 組合完整地址
        const address = value.City + value.Town + value.Address

        // 產生 Google Map 連結
        const googleMapUrl = `https://www.google.com/maps/@${value.Latitude},${value.Longitude},18.5z`

        // 處理缺失資料（使用預設值）
        const url = value.url || googleMapUrl
        const picUrl = value.PicURL || 'https://placehold.co/600x400?text=No+Image'
        const tel = value.Tel || '-'

        // 將資料填入模板
        template.hero.url = picUrl
        template.body.contents[0].text = value.Name
        template.body.contents[1].contents[0].contents[1].text = address
        template.body.contents[1].contents[1].contents[1].text = tel
        template.footer.contents[0].action.uri = url
        template.footer.contents[1].action.uri = googleMapUrl

        return template
      })

    // 3. 回覆 Flex Message 輪播卡片
    const result = await event.reply({
      type: 'flex',
      altText: '農村美食',
      contents: {
        type: 'carousel',
        contents: bubbles,
      },
    })

    // 4. 錯誤處理
    if (result.message) {
      await event.reply('發生錯誤')
      console.log(result)
    }
  } catch (error) {
    console.log(error)
  }
}
```

**距離計算原理**：

`utils/distance.js` 使用 Haversine 公式計算地球表面兩點間的距離：

```javascript
export const distance = (lat1, lon1, lat2, lon2, unit) => {
  // 如果兩點相同，直接回傳 0
  if (lat1 === lat2 && lon1 === lon2) {
    return 0
  }

  // 將經緯度轉換為弧度
  const radlat1 = (Math.PI * lat1) / 180
  const radlat2 = (Math.PI * lat2) / 180
  const theta = lon1 - lon2
  const radtheta = (Math.PI * theta) / 180

  // Haversine 公式計算
  let dist =
    Math.sin(radlat1) * Math.sin(radlat2) +
    Math.cos(radlat1) * Math.cos(radlat2) * Math.cos(radtheta)

  // 確保 dist 在有效範圍內
  if (dist > 1) dist = 1

  dist = Math.acos(dist)
  dist = (dist * 180) / Math.PI
  dist = dist * 60 * 1.1515  // 轉換為英里

  // 根據單位轉換
  if (unit === 'K') {
    dist = dist * 1.609344  // 轉換為公里
  }
  if (unit === 'N') {
    dist = dist * 0.8684    // 轉換為海里
  }

  return dist
}
```

**Flex Message 結構**：

Flex Message 是 LINE 提供的豐富訊息格式，支援圖片、按鈕等元素。本專案使用 `bubble` 類型的卡片，結構包含：
- `hero`：頂部圖片
- `body`：主要內容（標題、地址、電話）
- `footer`：底部按鈕（網站連結、Google 地圖）

**技術重點**：
- **鏈式呼叫**：使用 `map` → `sort` → `slice` → `map` 的鏈式操作處理資料
- **距離計算**：使用 Haversine 公式計算地球表面兩點距離
- **資料補全**：處理缺失的圖片、網址、電話等資料，使用預設值
- **Flex Message**：使用 LINE 的 Flex Message 格式提供豐富的視覺體驗
- **輪播卡片**：使用 `carousel` 類型一次顯示多張卡片

**程式碼位置**：`commands/food.js`

---

### 3. 快速回覆（Quick）

**觸發方式**：傳送文字訊息 `quick`

**完整邏輯流程**：
1. 使用者在 LINE 中傳送 `quick` 文字訊息
2. `index.js` 監聽到文字訊息，檢查內容為 `'quick'`
3. 呼叫 `commandQuick(event)` 函式
4. `quick.js` 回覆一個包含快速回覆選單的文字訊息
5. 使用者可以看到三個快速回覆按鈕：
   - 「查美元匯率」：點擊後會傳送 `usd` 訊息
   - 「查附近農村美食」：點擊後會開啟位置選擇器
   - 「打開 line 官網」：點擊後會開啟 LINE 官網

**程式碼解析**：

```javascript
// commands/quick.js
export default (event) => {
  event.reply({
    type: 'text',
    text: '請選擇',
    quickReply: {
      items: [
        {
          type: 'action',
          action: {
            type: 'message',      // 動作類型：傳送訊息
            text: 'usd',          // 傳送的訊息內容
            label: '查美元匯率',  // 按鈕顯示文字
          },
        },
        {
          type: 'action',
          action: {
            type: 'location',     // 動作類型：傳送位置
            label: '查附近農村美食',
          },
        },
        {
          type: 'action',
          action: {
            type: 'uri',          // 動作類型：開啟網址
            uri: 'https://line.me',
            label: '打開line 官網',
            data: 'abcd',         // postback 資料（選填）
            // displayText: '12345678',  // 顯示文字（選填）
          },
        },
      ],
    },
  })
}
```

**快速回覆按鈕類型**：

1. **`type: 'message'`**：
   - 點擊後會自動傳送指定的文字訊息
   - 可用於觸發其他指令（如 `usd`）

2. **`type: 'location'`**：
   - 點擊後會開啟位置選擇器
   - 使用者選擇位置後會傳送位置訊息
   - 可用於觸發需要位置的指令（如 `food`）

3. **`type: 'uri'`**：
   - 點擊後會開啟指定的網址
   - 可用於導向外部網站

**技術重點**：
- **快速回覆**：提供便捷的操作選單，提升使用者體驗
- **動作類型**：不同的 `action.type` 對應不同的行為
- **非同步處理**：雖然此函式沒有使用 `async/await`，但 `event.reply()` 本身是非同步的

**程式碼位置**：`commands/quick.js`

---

### 4. Postback 事件處理

**觸發方式**：使用者點擊按鈕或快速回覆時，如果按鈕設定了 `data` 屬性，會觸發 postback 事件

**完整邏輯流程**：
1. 使用者在 LINE 中點擊設有 `data` 的按鈕
2. `index.js` 的 `bot.on('postback')` 監聽器觸發
3. 直接回覆 `event.postback.data` 的內容給使用者

**程式碼解析**：

```javascript
// index.js
bot.on('postback', (event) => {
  console.log(event)  // 輸出完整事件物件，用於除錯
  event.reply(event.postback.data)  // 回覆 postback 資料
})
```

**Postback 事件物件結構**：
```javascript
{
  type: 'postback',
  postback: {
    data: 'abcd',  // 按鈕設定的資料
    params: { ... } // 其他參數（選填）
  },
  replyToken: '...',
  source: { ... },
  timestamp: 1234567890
}
```

**使用場景**：
- 當按鈕不需要顯示訊息內容，只需要傳遞資料時使用
- 可以傳遞 JSON 字串格式的複雜資料
- 適合用於選單選擇、表單提交等情境

**技術重點**：
- **事件監聽**：使用 `bot.on('postback', ...)` 監聽 postback 事件
- **資料傳遞**：透過 `event.postback.data` 取得按鈕設定的資料
- **簡化處理**：目前實作直接回覆資料內容，可根據需求擴充邏輯

**程式碼位置**：`index.js` (第 25-28 行)

---

## 專案結構

```
LINEBOT/
├── commands/              # 指令處理模組
│   ├── usd.js            # 匯率查詢功能
│   ├── food.js           # 美食推薦功能
│   └── quick.js          # 快速回覆功能
├── templates/             # Flex Message 模板
│   ├── food.json         # 美食卡片模板
│   └── food.js           # 美食卡片模板（JS 版本）
├── utils/                 # 工具函式
│   └── distance.js       # 距離計算函式
├── index.js              # 主程式入口
├── package.json          # 專案設定檔
├── .env                  # 環境變數（需自行建立）
├── eslint.config.js      # ESLint 設定檔
├── README.md             # 本文件
└── teching.md            # 教學筆記
```

**檔案說明**：
- `commands/`：所有指令處理邏輯，每個檔案匯出一個 `async` 函式
- `templates/`：Flex Message 模板，使用 JSON 格式定義卡片結構
- `utils/`：共用的工具函式，如距離計算
- `index.js`：程式入口，設定 Bot 並監聽事件

---

## 核心邏輯詳細說明

### 訊息監聽機制

```javascript
// index.js
bot.on('message', (event) => {
  if (event.message.type === 'text') {
    // 處理文字訊息
    if (event.message.text === 'usd') {
      commandUSD(event)
    } else if (event.message.text === 'quick') {
      commandQuick(event)
    }
  } else if (event.message.type === 'location') {
    // 處理位置訊息
    commandFood(event)
  }
})
```

**邏輯說明**：
- **事件監聽**：`bot.on('message', ...)` 監聽所有訊息事件
- **訊息類型判斷**：根據 `event.message.type` 判斷訊息類型
  - `'text'`：文字訊息
  - `'location'`：位置訊息
  - `'image'`：圖片訊息
  - `'video'`：影片訊息
  - 等等...
- **指令路由**：文字訊息根據內容進行路由
  - `'usd'` → 匯率查詢
  - `'quick'` → 快速回覆選單
- **位置處理**：位置訊息直接觸發美食推薦功能

**事件物件結構**：
```javascript
{
  type: 'message',
  message: {
    type: 'text',        // 或 'location', 'image' 等
    text: 'usd',         // 文字訊息內容（僅 text 類型）
    latitude: 25.0330,   // 緯度（僅 location 類型）
    longitude: 121.5654  // 經度（僅 location 類型）
  },
  replyToken: '...',     // 用於回覆訊息的 token
  source: {
    userId: '...',
    type: 'user'
  },
  timestamp: 1234567890
}
```

---

### 匯率取得機制

**完整資料流程**：

```
使用者傳送 "usd"
    ↓
index.js 監聽到訊息事件
    ↓
檢查訊息類型為 'text'，內容為 'usd'
    ↓
呼叫 commandUSD(event)
    ↓
usd.js 執行 axios.get('https://tw.rter.info/capi.php')
    ↓
【網路層】HTTP GET 請求送出
    ↓
【API 伺服器】tw.rter.info 查詢即時匯率資料
    ↓
【API 伺服器】回傳 JSON 格式資料
    ↓
【網路層】HTTP 回應送回（狀態碼 200）
    ↓
axios 自動解析 JSON → { data: {...}, status: 200, ... }
    ↓
解構賦值取得 data 物件
    ↓
提取 data.USDTWD.Exrate（例如：31.5）
    ↓
轉換為字串 "31.5"
    ↓
event.reply("31.5") 回覆給使用者
    ↓
使用者收到匯率訊息
```

**技術細節**：

1. **HTTP 請求**：
   ```javascript
   const { data } = await axios.get('https://tw.rter.info/capi.php')
   ```
   - `axios.get()` 回傳 Promise，resolve 後得到回應物件
   - 回應物件結構：`{ data: {...}, status: 200, headers: {...}, config: {...} }`
   - 解構賦值只取出 `data`，即 API 回傳的 JSON 資料

2. **資料提取**：
   ```javascript
   data.USDTWD.Exrate
   ```
   - `USDTWD`：USD（美元）對 TWD（台幣）的匯率物件
   - `Exrate`：匯率數值（浮點數）

3. **型別轉換**：
   ```javascript
   data.USDTWD.Exrate.toString()
   ```
   - LINE API 的文字訊息需要字串格式
   - `.toString()` 將數字轉為字串

---

### 錯誤處理機制

**雙層錯誤處理**：

```javascript
try {
  // 主要邏輯
  const result = await event.reply(data.USDTWD.Exrate.toString())

  // 檢查回覆結果
  if (result.message) {
    // 回覆失敗時的處理
    await event.reply('發生錯誤')
    console.log(result)
  }
} catch (error) {
  // 網路錯誤或其他異常
  console.log(error)
}
```

**錯誤處理層級**：

1. **網路層錯誤**（`catch` 區塊）：
   - **網路連線失敗**：無法連接到 API 伺服器
   - **API 錯誤**：API 回傳錯誤狀態碼（4xx, 5xx）
   - **超時錯誤**：請求超過時間限制
   - **JSON 解析錯誤**：API 回傳非 JSON 格式

2. **回覆層錯誤**（`result.message` 檢查）：
   - **LINE API 錯誤**：回覆訊息失敗
   - **Token 過期**：replyToken 無效或已過期
   - **權限錯誤**：Bot 沒有回覆權限

**回覆結果格式**：

成功時：
```javascript
{
  sentMessages: [
    {
      id: '1234567890',
      quoteToken: '...'
    }
  ]
}
```

失敗時：
```javascript
{
  message: 'Invalid reply token'
}
```

---

## 實際使用範例

### 範例 1：查詢美元匯率

1. 使用者在 LINE 中傳送：`usd`
2. Bot 回覆：`31.5`（當前美元對台幣匯率）

### 範例 2：查詢附近美食

1. 使用者在 LINE 中傳送：`quick`
2. Bot 回覆：「請選擇」並顯示三個快速回覆按鈕
3. 使用者點擊「查附近農村美食」
4. 選擇位置並傳送
5. Bot 回覆：3 張美食卡片（輪播格式），包含：
   - 美食名稱
   - 地址
   - 電話
   - 圖片
   - 網站連結按鈕
   - Google 地圖按鈕

### 範例 3：使用快速回覆選單

1. 使用者在 LINE 中傳送：`quick`
2. Bot 回覆快速回覆選單
3. 使用者點擊「查美元匯率」
4. Bot 自動觸發匯率查詢並回覆結果

---

## 常見問題（FAQ）

### Q1: Bot 沒有回應訊息？

**可能原因**：
1. 環境變數未正確設定（檢查 `.env` 檔案）
2. Bot 未成功啟動（檢查終端機是否有錯誤訊息）
3. Webhook URL 未設定或設定錯誤
4. Channel Access Token 過期或錯誤

**解決方法**：
- 檢查 `.env` 檔案是否存在且格式正確
- 確認終端機顯示「機器人啟動」
- 檢查 LINE Developers Console 的 Webhook URL 設定
- 重新產生 Channel Access Token

### Q2: 匯率查詢失敗？

**可能原因**：
1. 網路連線問題
2. API 端點變更或失效
3. API 回應格式變更

**解決方法**：
- 檢查網路連線
- 手動訪問 `https://tw.rter.info/capi.php` 確認 API 是否正常
- 檢查 API 回應格式是否與程式碼預期一致

### Q3: 美食推薦沒有結果？

**可能原因**：
1. 位置訊息格式錯誤
2. 開放資料 API 無回應
3. 距離計算錯誤

**解決方法**：
- 確認使用者正確傳送位置訊息
- 檢查開放資料 API 是否正常運作
- 檢查 `utils/distance.js` 的計算邏輯

### Q4: Flex Message 顯示異常？

**可能原因**：
1. 模板 JSON 格式錯誤
2. 圖片 URL 無法存取
3. 按鈕連結格式錯誤

**解決方法**：
- 使用 [LINE Flex Message 模擬器](https://developers.line.biz/flex-simulator/) 測試模板
- 確認圖片 URL 可以正常存取
- 檢查按鈕的 `uri` 格式是否正確

### Q5: 如何新增新的指令？

**步驟**：
1. 在 `commands/` 目錄下建立新檔案（如 `newCommand.js`）
2. 匯出一個 `async` 函式：
   ```javascript
   export default async (event) => {
     // 處理邏輯
   }
   ```
3. 在 `index.js` 中 import 並加入路由：
   ```javascript
   import commandNew from './commands/newCommand.js'

   // 在 bot.on('message') 中加入
   if (event.message.text === 'new') {
     commandNew(event)
   }
   ```

---

## 相關資源

### 官方文件
- [LINE Message API 文件](https://developers.line.biz/en/reference/messaging-api/#message-common-properties)
- [LINE Flex Message 模擬器](https://developers.line.biz/flex-simulator/)
- [LINE Developers Console](https://developers.line.biz/console/)

### API 文件
- [tw.rter.info 匯率 API](https://tw.rter.info/capi.php)（無官方文件，需自行測試）
- [政府資料開放平台 - 農村美食](https://data.moa.gov.tw/Service/OpenData/ODwsv/ODwsvTravelFood.aspx)

### 技術文件
- [axios 文件](https://axios-http.com/)
- [Node.js ES Modules](https://nodejs.org/api/esm.html)
- [dotenv 文件](https://github.com/motdotla/dotenv)

---

## 開發注意事項

### 1. 資料夾命名
⚠️ **專案資料夾名稱禁止使用中文**，否則可能導致模組載入失敗。

### 2. 環境變數
- 務必設定 `.env` 檔案，包含 LINE Bot 的認證資訊
- `.env` 檔案不應提交到版本控制系統
- 生產環境建議使用環境變數管理服務（如 Heroku Config Vars）

### 3. 模組系統
- 專案使用 ES Modules (`"type": "module"` 在 `package.json`)
- import/export 語法需符合 ESM 規範
- 使用 `import ... from '...'` 而非 `require()`
- JSON 檔案使用 `import template from './template.json' with { type: 'json' }`

### 4. 非同步處理
- 所有 HTTP 請求和 LINE API 呼叫都是非同步操作
- 必須使用 `async/await` 或 Promise 處理
- 指令處理函式建議使用 `async` 函式

### 5. 錯誤處理
- 務必加入 `try-catch` 處理可能的錯誤
- 檢查 API 回應和回覆結果
- 記錄錯誤訊息以便除錯

### 6. 程式碼風格
- 使用 ESLint 和 Prettier 保持程式碼風格一致
- 遵循 JavaScript 最佳實踐
- 適當加入註解說明複雜邏輯

### 7. 效能考量
- 避免在每次請求時都呼叫外部 API（考慮快取機制）
- 使用適當的資料結構和演算法（如美食推薦的排序）
- 注意 API 呼叫頻率限制

### 8. 安全性
- 不要將敏感資訊（如 Channel Access Token）寫死在程式碼中
- 使用環境變數管理敏感資訊
- 驗證使用者輸入（雖然目前功能較簡單，但未來擴充時需注意）

---

## 擴充建議

### 功能擴充
- [ ] 支援更多幣別匯率查詢（EUR、JPY 等）
- [ ] 加入匯率歷史記錄功能
- [ ] 美食推薦加入評分和評論
- [ ] 加入天氣查詢功能
- [ ] 加入待辦事項管理功能

### 技術優化
- [ ] 加入快取機制減少 API 呼叫
- [ ] 使用資料庫儲存使用者資料
- [ ] 加入日誌記錄系統
- [ ] 加入單元測試
- [ ] 使用 TypeScript 提升型別安全

### 使用者體驗
- [ ] 加入多語言支援
- [ ] 優化 Flex Message 設計
- [ ] 加入使用說明選單
- [ ] 改善錯誤訊息提示

---

## 授權與貢獻

本專案為教學用途，歡迎學習和參考。如有問題或建議，歡迎提出 Issue 或 Pull Request。

---

**最後更新**：2024年1月
