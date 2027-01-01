# 提爾納諾的冬日｜原生網頁版（實驗）

直接用瀏覽器開 `index.html`（放在網站上時網址指到這個資料夾即可）。

## 資料夾
- `index.html`：只有畫面骨架，所有程式都在 js 資料夾。
- `css/game.css`：全部的畫面樣式。
- `data/story.js`：劇本（由 Ren'Py 的 dialogue.rpy 轉出來的）。
- `data/assets.js`：要預先載入的圖和音效清單。
- `js/`：程式，照編號順序載入（`boot.js` 一定要最後）。
  - `01_core.js` 縮放、共用工具、狀態
  - `02_audio.js` 聲音與音量設定
  - `03_tools.js` FPS 顯示、預先載入
  - `04_scene.js` 背景與立繪
  - `05_dialogue.js` 對話框、選項、略過、自動、快捷列
  - `06_fx.js` 閉眼、摔門、回想等特效
  - `07_story.js` 執行劇本、存檔、讀檔、返回
  - `08_menu.js` 主選單、設定、儲存、載入、歷史、關於
  - `boot.js` 開機
- `audio/`、`img/`、`font/`：素材。

新增 js 檔時，記得在 `index.html` 的 `<script>` 清單裡、`boot.js` 前面加上一行。
