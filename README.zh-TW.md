# <img src="https://raw.githubusercontent.com/leo2783/texere/main/skills/texere/assets/logo.svg" width="44" height="44" alt=""> Texere

[English](https://github.com/leo2783/texere/blob/main/README.md) · 繁體中文 · [npm](https://www.npmjs.com/package/texere) · [Releases](https://github.com/leo2783/texere/releases)

Texere 是一套製作產品宣傳片的 Agent Skill。提供專案、截圖或螢幕錄影，就能從分鏡企劃做到成片。素材還沒備齊時，也可以先找出缺少的鏡頭。

![以 Texere 製作的 22 秒短片《Night Crossing》](https://raw.githubusercontent.com/leo2783/texere/main/examples/night-crossing/preview.webp)

## 快速開始

需要 Node.js 20 以上版本。在終端機執行以下指令，選擇要安裝 Texere 的 Agent。

```sh
npx texere install
```

<details>
<summary>指定 Agent 或自訂安裝目錄</summary>

| 安裝位置 | 指令 |
| --- | --- |
| Codex | `npx texere install --agent codex` |
| Claude Code | `npx texere install --agent claude` |
| 所有偵測到的位置 | `npx texere install --agent all` |
| 自訂目錄 | `npx texere install ./skills` |

</details>

## 使用範例

在 Agent 中選用 Texere。你可以只要補拍清單或分鏡，也可以直接製作成片。

**檢查素材**

> 看完這些截圖和錄影，哪些功能已經能講清楚？還缺哪幾個鏡頭？請按優先順序列出補拍清單。

**比較開場**

> 用同一段錄影設計兩種開場，一種先看成果，一種從操作開始。把分鏡放在同一頁，等我選好再剪。

**製作宣傳片**

> 用這個專案做一支 20 秒的英文宣傳片。挑一個最能看出差異的功能，讓第一次看到產品的人也能看懂。保留操作音效，不加旁白。

## 成片與審片

完整製作會交付影片和兩個可在瀏覽器開啟的頁面。`plan.html` 展示分鏡、節奏與配樂安排。`review.html` 可在播放時標記要修改的片段，並把附有時間碼的留言複製回對話。

[範例檔案](https://github.com/leo2783/texere/blob/main/examples/README.md) · [貢獻指南](https://github.com/leo2783/texere/blob/main/CONTRIBUTING.md) · [MIT 授權](https://github.com/leo2783/texere/blob/main/LICENSE)
