# <img src="skills/texere/assets/logo.svg" width="44" height="44" alt=""> Texere

[English](README.md) · 繁體中文

Texere 是製作產品宣傳影片的 Agent Skill。提供錄屏、截圖或可操作的專案後，Agent 會盤點素材、推薦敘事方向，先製作可評估的企劃，再輸出影片與時間碼審片頁。內附 26 筆離線參考案例，無須額外模型權重。

## 透過 npm 安裝

Texere 0.1.0 目前提供本機套件，尚未公開發布至 npm。請使用 Node.js 20 以上版本，以下安裝方式擇一。

**已有套件檔**，在下載檔所在目錄執行

```sh
npm install -g ./texere-0.1.0.tgz
texere install
```

**從原始碼打包**，在專案根目錄執行

```sh
npm ci
npm run pack:local
npm install -g ./dist/texere-0.1.0.tgz
texere install
```

若不需要全域 CLI，在套件檔所在目錄執行 `npx --yes --package=./texere-0.1.0.tgz texere install` 即可。也能直接從原始碼執行 `node cli.mjs install`，無須安裝開發依賴。

npm 負責安裝 CLI，接著由 `texere install` 將 Skill 複製到 `$CODEX_HOME/skills/texere`，未設定時使用 `~/.codex/skills/texere`。可用 `texere install ./my-skills` 指定其他上層目錄。遇到既有目標會停止，舊版 Skill 也會保留。

## 製作影片

在目標專案內向 Agent 提出需求。

> $texere 用這個專案製作 20 秒宣傳片。用實際素材比較兩種開場，企劃用繁體中文，影片用英文，附上能用時間碼留言的審片頁。

對話、網頁、影片、旁白及字幕皆可各自指定語言。英文指令文件不限制輸出語言，未指定時依對話和專案受眾判斷。

[Skill](skills/texere/SKILL.md) 會查核素材能證明的產品能力、推薦拍法，並使用環境內可用的工具製片。只需要企劃時可明確指定。完整製作時，先開啟 **plan.html** 評估推薦方向，試片完成後開啟 **review.html** 留言。關閉前請將回覆複製回對話。修改企劃不會自動重製影片。

## 離線工具

```sh
texere --version
texere board intake.html
texere board plan.html plan.json
texere pages delivery plan.json review.json
```

素材表可匯出 JSON 草稿。企劃頁需要已填妥的時間軸，成對頁面需提供同一專案名稱、MP4 與分段時間。請使用新的輸出路徑。欄位與語言設定見[工作檔](skills/texere/references/contracts.md)。模板的預設文字為英文，可提供自訂翻譯。

使用原始碼時，可在本機開啟 [Night Crossing](examples/night-crossing/plan.html) 或依[範例說明](examples/README.md) 操作。示範影片與重製來源獨立於 npm 套件。

## 開發與驗收

環境設定、提交格式和發布前檢查請參閱[貢獻指南](CONTRIBUTING.md)。

執行 `npm ci` 安裝開發依賴。瀏覽器測試使用 Chrome。媒體檢查與渲染需在 PATH 中提供 FFmpeg 和 FFprobe。執行 `npm run film` 可重製示範片。依鏡頭需要選用電腦操作、Canvas、C++ 或 Blender。

```sh
npm test
npm run audit:film -- --find desktop opening
npm run audit:film -- --reference bJldMYfRvMQ
npm run verify:film -- film.mp4 audit.json
npm publish ./dist/texere-0.1.0.tgz --dry-run
```

依[交付檢查](skills/texere/evaluation/delivery.md) 建立 audit.json。結束碼 2 表示需要複核，包含停留、重複構圖、遮擋及相似的音量起伏。請回看標記畫面並完整聆聽混音。刻意無聲時參閱[媒體報告](skills/texere/references/contracts.md)。

參考片供研究使用。成片使用原創或已授權素材，逐曲確認錄音使用條件及署名。[配樂目錄](skills/texere/references/music-sources.json) 只提供連結。Texere 與 OpenAI 無隸屬關係。套件採用 [MIT 授權](LICENSE)。
