# Texere 導演與獨立驗收研究

## 敘事術語如何改變剪輯

本節供維護者查證。專業概念見來源，症狀、對應拍法與試剪方法是為產品宣傳片設計的應用。概念可單獨使用，避免把戲劇片的片長、幕數或角色衝突移植為製作規格。

| 閱讀範圍 | 轉用方式 |
| --- | --- |
| Candace Rose《FADE IN》[劇本結構](https://pressbooks.palomar.edu/candacerose/chapter/chapter-3-screenplay-structure/)、[衝突與利害關係](https://pressbooks.palomar.edu/candacerose/chapter/chapter-8-conflict-obstacles-and-rising-stakes/)、[高潮與結局](https://pressbooks.palomar.edu/candacerose/chapter/chapter-9-climax-and-resolution/) | 用核心問題決定要證明什麼。拿初版替換終版，檢查使用者有何得失。轉折影響後續方向，高潮決定答案。 |
| David Bordwell《Poetics of Cinema》[Three Dimensions of Film Narrative，第 16 頁起](https://www.davidbordwell.net/books/poetics_03narrative.pdf#page=16) 對 Meir Sternberg 的討論 | 好奇追索過去，懸念指向未來，意外要求重新理解線索。比較不同揭露順序時，先指出觀眾當下有何根據。 |
| Todd Berliner [Planting and Payoff 研究，Style 53.1](https://people.uncw.edu/berlinert/research/documents/BerlinerExpecttheExpectedStyle53.1.pdf) 開篇與延遲回收段 | 早先細節改變後來的預期。分別試刪先前線索和後續回收，避免把重複露出直接當成回收。 |
| David Bordwell [The Hook](https://davidbordwell.net/essays/hook.php) 開篇、場景銜接與懸置因果 | 分別檢查相鄰鏡頭的聲畫連接、延後才出現的結果與整體結構。此處 hook 專指場景間的接續。 |
| [Columbia Film Language Glossary 的 Montage 條目](https://filmglossary.ccnmtl.columbia.edu/term/montage/) 與 [OpenALG《Film Appreciation》剪輯章](https://alg.manifoldapp.org/read/film-appreciation-2024/section/154c275b-0db0-45cb-a25e-d410e317a681) | 並置可產生新的推論。比較片容許對調順序。省略剪輯可刪去能推知的時段，須確認觀眾仍能辨認執行者與必要操作。 |
| Google [ABCDs Playbook，Action 的 Connection 段](https://www.thinkwithgoogle.com/_qs/documents/15987/ABCDs_PDFPlaybook_April2022_Final.pdf#page=23) | 在可信的使用情境下呈現利益，檢查行動呼籲是否得到前文支持。平台秒數建議只適用對應委託。 |

### 既有成片的試剪假設

觀察對象為 continuity-film/next。第 8 秒有可辨認的平面標誌，第 13 至 19 秒交代修改要求，第 20 秒回到同一構圖，之後用立體筆畫與粒子完成指定變化。這組起因和結果成立。第 46 秒後重新組回標誌，接著出現安裝指令。

尚待驗證的是觀眾能否辨認工具的價值。若要傳達修改可控，試把關鍵條件放到初稿之前，讓人先看出什麼要保留、什麼仍待完成。用同一要求分別檢視初稿和終稿，觀察少了哪一項會影響交付。若只想展示風格選擇，讓兩種成品各自在實際用途下成立，保留比較。以上是兩種不同的剪輯假設，沒有實做新版或觀眾測試。

從 Skill 目錄執行 `node scripts/library.mjs story` 查症狀，再以 `node scripts/library.mjs story stakes` 查一項。維護測試涵蓋中英文、安裝後讀取、鏡頭連結及可逆的比較順序。它們無法驗證真人感受。

## 為何只換特效仍然相似

過去的製作指令預先指定敘事和特效，舊版 story.mjs 又要求每部片都出現決策、結果、對照與下一步。提案頁若同時提供完整時間線、預覽片和可照拍的版面，生成時就可能直接沿用。這是根據程式與前次製作過程提出的假設。要區分這些原因，需固定產品事實、素材和任務，每次只改一個條件。

## 研究如何轉成可驗證的改動

| 來源與閱讀範圍 | 對 Texere 的應用 | 驗證方式 |
| --- | --- | --- |
| Jansson 與 Smith 的 [Design fixation](https://www.sciencedirect.com/science/article/pii/0142694X9190003F) 摘要，以及 Dow 等人的[平行原型研究](https://hci.stanford.edu/publications/2010/parallel-prototyping/ParallelPrototyping2010-final.pdf) | 先獨立構思再比較。只傳遞選定方向，保留完整提案供人編輯。這些是人類設計研究，不能直接推論模型行為。 | 下載 creative-brief.json，檢查沒有其他方案、分鏡與媒體。 |
| [Motion Graphics Director](https://github.com/RazorNub/motion-graphics-director-skill) 專案介紹與 [Motion Director](https://github.com/devton/motion-director/blob/main/SKILL.md) 工作流程 | 借用構思與實作分離、專案素材留在專案的原則。避免固定方案數、片長及預定美術風格。 | 同一證據重新命名會觸發 relabelled-proof。 |
| [Shot Director](https://github.com/AustinZ21/cinematic-skills/blob/main/skills/shot-director/SKILL.md) 與 Steven Katz 的 [Film Directing Shot by Shot](https://books.google.com/books/about/Film_Directing_Shot_by_Shot.html?id=r_GsugEACAAJ) 書介 | 先說明觀眾要看懂的關係，再決定機位、場面調度和何時停下。 | node skills/texere/scripts/library.mjs shot 列出問題。加上 id 只讀一項，換另一個題材比較拍法。 |
| Bruce Block 的 [The Visual Story](https://www.routledge.com/The-Visual-Story-Creating-the-Visual-Structure-of-Film-TV-and-Digital/Block/p/book/9780367499693) 與 Austin Shaw 的 [Design for Motion](https://www.routledge.com/Design-for-Motion-Fundamentals-and-Techniques-of-Motion-Design/Shaw/p/book/9781032598420) 出版社書介 | 分開設計視覺結構和提案材料。檢查空間、形狀、明暗、動勢與節奏如何支持意義改變。 | 遮住介面與效果名稱，請盲審者描述不同用途。只提到技法時仍要回看畫面。 |

## 獨立測試

在全新目錄安裝發行包。從專案根目錄執行 `node test/clean-input.mjs stage <新目錄>/input`。此測試固定提供公開產品事實及官方標誌，僅適用於 Texere 自身的獨立宣傳驗收。用 check 取代 stage 可驗證現有素材。不可把前輪作品、提案、音樂、缺陷、建議解法或本文件送入製作上下文。

單一製作代理不繼承對話，只取得任務、工作目錄與檔案權限。由同一代理自主完成提案、製作、靜音自評、修正與交付。自評不算盲審，未經要求不增加審查代理。維護者另將可重現的缺陷轉為通用測試，不將評語送回隔離環境。資料夾與指令隔離無法保證作業系統層級的隔離。
