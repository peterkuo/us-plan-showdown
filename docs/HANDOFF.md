# us-plan-showdown 接手紀錄

## 施工前查核與適用條件

- 查核日期：2026-12-25
- 適用規範：`webapp-kit` 共用規範（`AGENTS.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`、`docs/TASTE.md`）。
- 地區分類：**(A) 類硬法規／硬格式地區限定 App**，地區代碼 `US`（`data-region="US"`）。
- 語系與豁免：依 `languages.md` (A) 類豁免，產品 UI 僅提供 `en`（`en-US` 美式英文），非支援語系一律安全回退 `en`；`tools/directory-names.json` 仍提供完整 18 語系名稱。
- 分享按鈕（R053）：本工具屬帶參數試算／分享型，主頁頂部提供「Share」按鈕，將方案參數編碼至 URL `#` fragment（零上傳）。
- Beta 狀態：首版採 `v001 · Beta`（`version.js` 為 `v001`，介面顯示 `v001 · Beta by TaiOne`）。

## 預覽編號

- 當前版號：`v002`（顯示 `v002 · Beta`，2026-12-26 依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕）。

### v002 修繕摘要（依 `docs/REVIEW.md`）

1. **主頁極簡化與焦點校準**：移除頂部無用之 `#language` 下拉選單（維持 US-only `en-US` 與非支援 `?lang=` 安全回退）及 `.toolbar` 危險歸零鍵 `#resetBtn`；將 `#shareBtn` 降噪為低調外框次按鈕；將原藏於「？」彈窗的 `#age55Toggle` 移至主頁 `#irsCapBadge` 旁做成輕量膠囊切換鈕（`Age 55+ (+$1k)`）。
2. **預設黃金交叉與核心 Bug 修復**：重調 `calc.js` 之 `PRESETS.self`（交點約 `$3,216`）與 `PRESETS.family`（交點約 `$6,218`），首屏一打開即展示真實黃金交叉與 `Even $X.Xk` 標記且零 IRS 預設警告；修補雙交叉 SVG 標籤相近重疊避讓、開啟 `#` 分享連結後編輯自動清除過期 `location.hash` 防重整失憶、`switchTier` 改為全欄位比對避免覆寫使用者數值，以及清空輸入框即時以 `0` 重算消除 KPI 殘影。
3. **手機手感、文案防呆與 Top Layer Toast（R098/R100）**：補齊 `.chips button`、`.segmented button`、`input[type="range"]`、`.mini-btn`、`.toast button` 與 `.currency-wrap input` 至 `>= 44px`；修正 `Your coinsurance (%)`、`Employer HSA ($/yr)`、稅率州稅例外提示與負淨成本 `net HSA credit` 說明；新增手機編輯時吸底浮動勝負列 `#stickyVerdict`；`#toast` 升級 `popover="manual"`（R098）。

## 歷史版本

- 首版 `history/index.json` 為 `[]`，待後續改版時由 `tools/publish.mjs` 自動封存舊版。

## 正式站瀏覽統計

- 使用 `taione` 的 GoatCounter，限定正式站 `/us-plan-showdown/` 及其 `index.html`，排除本機、離線與 URL 參數／fragment。

## 共用測試清單與 GitHub 公開目錄

- `tools/directory-names.json` 已填齊 18 語系名稱並註明美國／US 地區。
- 公開清單標記為 `data-region="US"`，並帶 `Beta` 標記；透過 `publish-app.mjs us-plan-showdown --publish --queue` 投遞至 `webApps` 佇列等待公關批次回合同步。

## GitHub 儲存庫、分支、Pages 來源、正式網址

- 擁有者：`peterkuo`
- 儲存庫：`peterkuo/us-plan-showdown`（公開）
- 分支與來源：`main` 根目錄 (`/`)
- 正式網址：`https://peterkuo.github.io/us-plan-showdown/`

## 本機預覽、測試、建置及發布指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## 已測項目與結果、實機待測項目

- **v002 單元與架構檢查 (`node --test tools/verify.mjs`)**：19/19 PASS（含新增驗證 Self/Family 預設樣本具真實黃金交叉且零 IRS 警示、2026 IRS 試算、分段線性黃金交叉求解、超額 HSA 節稅上限警示、`#` URL 往返、US-only 回退、`offline.html` 單檔、SW 快取隔離、GoatCounter 隔離、18 語公開名稱、零孤兒控件）。
- **v002 靜態穩定檢查 (`stability-lint.mjs us-plan-showdown`)**：PASS（0 error, 0 warn；已消除 `toast-not-top-layer` 警告）。
- **v002 無頭瀏覽器 5 關混沌煙霧 (`stability-smoke.mjs us-plan-showdown`)**：PASS 5/5 gates（clean-load、corrupt-storage 自癒、3 視窗零水平溢位、offline-mode、rapid-clicks）。
- **實機待測項目**：iPhone/iPad Safari 與 Android Chrome 實機加入主畫面、直橫向手感與手機吸底勝負列體驗檢查。

## 已知限制與下一步

- 因本機 `gh` OAuth 憑證未含 `workflow` 權限，首版推送已自 Git 移除範本 `.github/workflows/verify.yml`（不影響本地 `node --test tools/verify.mjs` 與 Pages 運作）。
- 模型為 80/20 年度總花費曲線：採 IRS Rev. Proc. 2025-19（2026 年度）自付額與 HSA 上限，未細分單次門診定額 Co-pay 覆寫、HSA 投資複利或不同自付額類型（Embedded vs Aggregate Family Deductible）。
- 下一步：待使用者／實機檢視與 5 角色黑盒假人驗貨（Persona QA）後，再決定是否移除 `Beta` 標記升版發布。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。

## 2026-12-28 · v004 · 修繕交接

- 家庭與個人方案原先用整段中點判定勝負，未在保費曲線交點切開。先插入交點再統一圖表、推薦和差額，費用顯示至美分。驗家庭 6217／6218／6219／6400、個人 3216／3217、交點平手及單檔目錄連結。2026 限額依 https://www.irs.gov/pub/irs-drop/rp-25-19.pdf。阻擋雇主提撥超額並停用分享，個人提撥 143、支出 2528 兩方案同價，以美分比對。
- 保留 v003 歷史及原有語系，修復版僅本機提交。待獨立驗收通過後由發布員更新 Pages 與上架。
- verify 與回歸 22 項通過，strict lint 0 error / 0 warn，smoke 8/8。Edge 1280×800、390×844 觸控模擬與單檔截圖，2.1 內評 92 分，零 P0／P1。
- R105、R110、R099、R053、R203 通過。修改支出即見兩方案成本與差額。家庭交點 6217.8125，6218／6400 改推 PPO，個人同價與超額阻擋已複測，最後另驗手機提示與分享鍵邊界不重疊。
