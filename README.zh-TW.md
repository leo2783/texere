# <img src="https://raw.githubusercontent.com/leo2783/texere/main/skills/texere/assets/logo.svg" width="44" height="44" alt=""> Texere

[English](./README.md) · 繁體中文 · [網站](https://leo2783.github.io/texere/?lang=zh) · [npm](https://www.npmjs.com/package/@texere-labs/skill) · [Releases](https://github.com/leo2783/texere/releases)

Texere 是一套製作產品宣傳片的 Agent Skill。提供專案、截圖或螢幕錄影，就能從分鏡企劃做到成片。素材還沒備齊時，也可以先找出缺少的鏡頭。

| 0.2.0 · Follow the Moon | 0.1.1 · Hear Every Layer | 0.1.0 · Night Crossing |
| --- | --- | --- |
| [![木星與軌道上的月球](https://raw.githubusercontent.com/leo2783/texere/main/examples/follow-the-moon/poster.jpg)](https://leo2783.github.io/texere/?lang=zh&film=0.2.0#films) | [![跳球、低音振膜與弦樂波形](https://raw.githubusercontent.com/leo2783/texere/main/examples/hear-every-layer/poster.jpg)](https://leo2783.github.io/texere/?lang=zh&film=0.1.1#films) | [![列車駛過高架橋](https://raw.githubusercontent.com/leo2783/texere/main/site/src/daylight.webp)](https://leo2783.github.io/texere/?lang=zh&film=0.1.0#films) |
| [▶ 播放 1:00](https://leo2783.github.io/texere/?lang=zh&film=0.2.0#films) · 從星圖全景到跟拍月球，看一則時間註記如何改變鏡頭。 | [▶ 播放 1:00](https://leo2783.github.io/texere/?lang=zh&film=0.1.1#films) · 從合成器截圖到分鏡，看撥奏、低音和弦樂如何合成一支動態作品。 | [▶ 播放 0:22](https://leo2783.github.io/texere/?lang=zh&film=0.1.0#films) · 跟著列車從白天駛入夜色。 |

## 快速開始

Texere 0.2.1 需要 Node.js 24.22.3 以上版本。選擇一個案例庫組合，在終端機執行對應指令，再選擇要安裝的 Agent。

| 參考影片 | 安裝指令 |
| --- | --- |
| [全部 57 支](https://www.npmjs.com/package/@texere-labs/skill) | `npx @texere-labs/skill install` |
| [OpenAI · 27 支](https://www.npmjs.com/package/@texere-labs/openai-skill) | `npx @texere-labs/openai-skill install` |
| [Anthropic · 30 支](https://www.npmjs.com/package/@texere-labs/anthropic-skill) | `npx @texere-labs/anthropic-skill install` |

案例庫和 Agent 可自由搭配。安裝時會下載同版本的核心與所選案例庫，之後可離線查詢。以下範例將 OpenAI 案例庫安裝到 Claude Code。

```sh
npx @texere-labs/openai-skill install --agent claude
```

可將 `--agent claude` 換成 `--agent codex` 或 `--agent all`。後者會安裝到所有偵測到的 Codex 和 Claude Code 目錄。其他 Agent 可指定目錄，例如 `npx @texere-labs/skill install ./skills`。舊指令 `npx texere install` 仍可使用。

## 使用範例

在 Agent 中選用 Texere。你可以只要補拍清單或分鏡，也可以直接製作成片。

**跟著月亮走 · 分鏡與改剪**

> 用這張星圖做一支 20 秒的宣傳片。先比較全景和跟拍月球兩種開場。選定後，讓我在審片頁標出要切換景別的時間。

**檢查素材**

> 看完這些截圖和錄影，哪些功能已經能講清楚？還缺哪幾個鏡頭？請按優先順序列出補拍清單。

**參考影片手法**

> 從離線案例找出 Anthropic 的 Claude Meetings 宣傳片。它怎麼讓人看懂討論結果變成計畫的過程？請用我的素材設計這段分鏡，列出還要補拍的畫面。

**比較開場**

> 用同一段錄影設計兩種開場，一種先看成果，一種從操作開始。把分鏡放在同一頁，等我選好再剪。

**製作宣傳片**

> 用這個專案做一支 20 秒的英文宣傳片。挑一個最能看出差異的功能，讓第一次看到產品的人也能看懂。保留操作音效，不加旁白。

## 成片與審片

需求已明確或已授權 AI 決定時，可直接製作。若你要求提案，或仍有重大選擇待確認，Texere 會先用 `plan.html` 展示分鏡、節奏與配樂安排。需要提案時會自動開啟提案頁。交付影片時會自動開啟 `review.html`，你可以在播放時標記要修改的片段，並把附有時間碼的留言複製回對話。

**將留言存入專案**　使用 0.1.1 以上版本產生的頁面時，在已安裝的 `texere` 目錄執行以下指令，將範例路徑換成產生的頁面所在的資料夾。開啟終端顯示的本機網址，送出的留言會寫入同目錄的 `plan.feedback.json` 或 `review.feedback.json`。直接開啟 HTML 時，留言只會留在原瀏覽器，切換前請先匯出。

```sh
node scripts/feedback.mjs /path/to/delivery
```

**檢視剪輯**　在同一個目錄執行 `node scripts/library.mjs story`，按敘事問題查找適合的手法。用 `node scripts/library.mjs shot` 查詢鏡頭選擇。逐幀分析需要 FFmpeg、FFprobe，以及已安裝 NumPy 和 opencv-python-headless 的 Python 3.10 以上版本。

```sh
node scripts/frames.mjs /path/to/film.mp4 --step 0.5
```

報告保留每個原始解碼幀，並加入相鄰幀的混合樣本供對照。混合樣本無法還原原片未拍到的動作。

**動效與節奏**　素材庫有 37 個入口。執行 `node scripts/library.mjs route regroup` 比較呈現分組的做法，再用 `node scripts/library.mjs use layout` 查參數調法與播放檢查。執行 `node scripts/rhythm.mjs study` 可查看 57 支 OpenAI 與 Anthropic 案例中已量測節奏的 5 段。用同一個鏡頭試剪持續慢動、每秒一次變化與短時間連續變化，保留最容易看清成果的版本。

[範例檔案](https://github.com/leo2783/texere/blob/main/examples/README.md) · [貢獻指南](https://github.com/leo2783/texere/blob/main/CONTRIBUTING.md) · [MIT 授權](https://github.com/leo2783/texere/blob/main/LICENSE)
