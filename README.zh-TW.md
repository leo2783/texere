# <img src="skills/texere/assets/logo.svg" width="44" height="44" alt=""> Texere

[English](README.md) · 繁體中文

Texere 是一套製作產品宣傳片的 Agent Skill。提供專案、截圖或螢幕錄影，就能從分鏡企劃做到成片。素材還沒備齊時，也可以先找出缺少的鏡頭。

![以 Texere 製作的 22 秒短片《Night Crossing》](examples/night-crossing/preview.webp)

## 快速開始

使用 Node.js 20 以上版本，在 Texere 專案根目錄執行以下指令，然後選擇安裝位置。

```sh
npm run texere -- install
```

<details>
<summary>使用 npm 套件或指定安裝位置</summary>

若已有放在 `dist/` 的 npm 套件檔，請在專案根目錄執行以下指令。

```sh
npx ./dist/texere-0.1.0.tgz install
```

| 安裝位置 | 專案根目錄指令 |
| --- | --- |
| Codex | `npm run texere -- install --agent codex` |
| Claude Code | `npm run texere -- install --agent claude` |
| 所有偵測到的位置 | `npm run texere -- install --agent all` |
| 自訂目錄 | `npm run texere -- install ./skills` |

</details>

## 使用範例

在 Agent 中選用 Texere，從你手邊的素材開始。

**檢查素材**

> 看完這些截圖和錄影，哪些功能已經能講清楚？還缺哪幾個鏡頭？請按優先順序列出補拍清單。

**比較開場**

> 用同一段錄影設計兩種開場，一種先看成果，一種從操作開始。把分鏡放在同一頁，等我選好再剪。

**製作宣傳片**

> 用這個專案做一支 20 秒的英文宣傳片。挑一個最能看出差異的功能，讓第一次看到產品的人也能看懂。保留操作音效，不加旁白。

## 成片與審片

完整製作會交付影片和兩個可在瀏覽器開啟的頁面。`plan.html` 展示分鏡、節奏與配樂安排。`review.html` 可在播放時標記要修改的片段，並把附有時間碼的留言複製回對話。

[範例檔案](examples/README.md) · [貢獻指南](CONTRIBUTING.md) · [MIT 授權](LICENSE)
